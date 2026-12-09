"""Run with Python 3.11+ using only the standard library."""

import csv
import hashlib
import hmac
import io
import json
import mimetypes
import os
import re
import secrets
import sqlite3
import time
import unicodedata
from datetime import datetime, timezone
from http.cookies import CookieError, SimpleCookie
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener

from database import (
    ORDER_QUESTION_KEYS, QUESTION_KEYS, chat_messages, chat_transcript, connect, detail, initialize,
    insert_model_settings, list_groups, list_records, messages, now_ms, read_group_settings, read_model_settings,
)
from model_settings import (
    DEFAULT_REPLY_DELAY_MS, PROMPT_LIMIT, PROVIDER, PROVIDERS, REPLY_DELAYS_MS, default_settings, endpoint,
    model_default, provider_options, provider_ready, request_parameters, validate_settings,
)
from study import (
    CLOSINGS, COMMON_PROMPT, CONDITIONS, EARLY_CONFIRMATION_QUESTIONS, LATE_ORDER_PROMPT,
    LATE_ORDER_REPLIES, LEGACY_PROMPT_VERSION, OPENER, ORDER_PROMPT, ORDER_REPLIES, PARTIES,
    PREVIOUS_LATE_ORDER_PROMPT, PROMPT_VERSION, QUALTRICS_AGREEMENT_ITEMS,
)

ROOT = Path(__file__).resolve().parent
DB_PATH = Path(os.environ.get("STUDY_DB_PATH", ROOT / "private" / "study.sqlite3"))
RESEARCHER_PASSWORD = os.environ.get("RESEARCHER_PASSWORD")
AUTH_KEY = secrets.token_bytes(32)
AUTH_LIFETIME = 8 * 60 * 60
RESEARCH_COOKIE = "rider_researcher"
CHANNELS = ("web", "qualtrics_study", "qualtrics_chat")
INFO_CONDITIONS = ("opaque", "transparent")
SHARES = tuple(f"resp_{party}" for party in PARTIES)
MAX_BODY = 24_000
MAX_SETTINGS_BODY = 56_000
PAGE_SIZE = 25
ID = re.compile(r"[0-9a-f]{32}")
TOKEN = re.compile(r"[0-9a-f]{64}")
FILES = {
    "/": "index.html",
    "/index.html": "index.html",
    "/researcher": "researcher.html",
    "/researcher/": "researcher.html",
    "/app.mjs": "app.mjs",
    "/researcher.mjs": "researcher.mjs",
    "/researcher-copy.mjs": "researcher-copy.mjs",
    "/qualtrics-qsf.mjs": "qualtrics-qsf.mjs",
    "/styles.css": "styles.css",
    "/participant.css": "participant.css",
    "/noodles.jpg": "noodles.jpg",
    "/delivery-map.png": "delivery-map.png",
    "/researcher.css": "researcher.css",
    "/qualtrics.js": "qualtrics.js",
}

TRANSITIONS = {
    "enter": ("initial", "initial"),
    "open": ("initial", "reply"),
    "reply": ("reply", "choice"),
    "decide": ("choice", "survey"),
    "continue": ("survey", "survey"),
    "submit": ("survey", "complete"),
}
STAGES = ("initial", "reply", "choice", "survey", "complete")


class Problem(Exception):
    def __init__(self, status, code):
        self.status = status
        self.code = code


class NoRedirects(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def condition_labels():
    return {key: dict(zip(("zh", "en"), item["labels"])) for key, item in CONDITIONS.items()}


def auth_cookie_value(expires):
    data = str(expires)
    return data + "." + hmac.new(AUTH_KEY, data.encode(), "sha256").hexdigest()


def study_token_hash(value):
    if not TOKEN.fullmatch(value or ""):
        raise Problem(400, "invalid_token")
    return hashlib.sha256(value.encode()).hexdigest()


def qwen_language_matches(text, language):
    letters = [unicodedata.name(char, "") for char in text if char.isalpha()]
    if language == "zh":
        return bool(letters) and all(
            letter.startswith(("CJK UNIFIED IDEOGRAPH-", "CJK COMPATIBILITY IDEOGRAPH-"))
            or letter == "IDEOGRAPHIC ITERATION MARK"
            for letter in letters
        )
    return bool(letters) and all("LATIN" in letter.split() for letter in letters)


def model_reply(record, transcript, settings):
    condition = record["condition"]
    model = record["model_name"]
    language = "Simplified Chinese" if record["language"] == "zh" else "English"
    if settings:
        provider = settings["provider"]
        prompts = [settings["commonPrompt"], settings["prompts"][condition]]
        parameters = request_parameters(provider, model, settings["temperature"], settings["maxTokens"])
    else:
        provider = PROVIDER
        if model_default(provider) != model:
            raise Problem(502, "reply_unavailable")
        common = COMMON_PROMPT if record["prompt_version"] == LEGACY_PROMPT_VERSION else ORDER_PROMPT
        prompts = [common, CONDITIONS[condition]["prompt"]]
        parameters = request_parameters(provider, model, None, 160) if provider == "deepseek" else {}
    if not provider_ready(provider) or provider == "script":
        raise Problem(502, "reply_unavailable")
    url, key = endpoint(provider)
    if not settings and condition == "play_bid" and len(transcript) > 1:
        prompts.append("Continue or lightly echo the noodle-flight frame only if the customer engages with it.")
    if provider == "qwen":
        prompts.append(
            f"Reply only in {language}, even if the customer uses another language. "
            "Use the requested language for every word, including names, units, and acknowledgments."
        )
    else:
        prompts.append(f"Reply in {language}.")
    payload = {
        "model": model,
        "messages": [{"role": "system", "content": "\n".join(prompts)}, *transcript],
        **parameters,
    }
    headers = {"Content-Type": "application/json"}
    if key:
        headers["Authorization"] = f"Bearer {key}"
    try:
        # Leave time for one Qwen retry within the proxy's 35-second read timeout.
        for timeout in (18, 12) if provider == "qwen" else (18,):
            request = Request(url, data=json.dumps(payload).encode(), headers=headers)
            with build_opener(NoRedirects()).open(request, timeout=timeout) as response:
                answer = json.loads(response.read(524_288))["choices"][0]["message"]["content"]
            if not isinstance(answer, str) or not answer.strip() or len(answer) > 800:
                raise ValueError("Invalid model reply")
            if provider != "qwen" or qwen_language_matches(answer, record["language"]):
                return answer.strip()
            payload["messages"][0]["content"] += (
                "\nRegenerate the reply entirely in the requested language. Do not quote words from the other language."
            )
        raise ValueError("Qwen reply does not match the survey language")
    except (OSError, KeyError, IndexError, ValueError, TypeError) as error:
        raise Problem(502, "reply_unavailable") from error


def rider_reply(record, transcript, turn, settings):
    if record["reply_mode"] == "script":
        condition = record["condition"]
        version = record["prompt_version"]
        replies = {
            LEGACY_PROMPT_VERSION: CONDITIONS[condition]["replies"],
            "draft-2": ORDER_REPLIES[condition],
            PROMPT_VERSION: LATE_ORDER_REPLIES[condition],
        }[version]
        return replies[record["language"]][turn]
    return model_reply(record, transcript, settings)


def responsibility_order(session_id):
    return sorted(PARTIES, key=lambda party: hashlib.sha256((session_id + party).encode()).digest())


def bounded_integer(values, key, lower, upper):
    value = values.get(key)
    return type(value) is int and lower <= value <= upper


def validated_answers(record, answers):
    if not isinstance(answers, dict):
        raise Problem(400, "invalid_answers")
    if record["prompt_version"] == LEGACY_PROMPT_VERSION:
        if not all(bounded_integer(answers, key, 1, 7) for key in QUESTION_KEYS):
            raise Problem(400, "invalid_answers")
        comment = answers.get("comment", "")
        if not isinstance(comment, str) or len(comment) > 1000:
            raise Problem(400, "invalid_answers")
        return [*(answers[key] for key in QUESTION_KEYS), comment.strip()]

    if not all(bounded_integer(answers, key, 1, 7) for key in ORDER_QUESTION_KEYS):
        raise Problem(400, "invalid_answers")
    if not bounded_integer(answers, "complain", 0, 1) or not bounded_integer(answers, "rating", 1, 5):
        raise Problem(400, "invalid_answers")
    if not all(bounded_integer(answers, key, 0, 100) for key in SHARES) or sum(answers[key] for key in SHARES) != 100:
        raise Problem(400, "invalid_allocation")
    probe = answers.get("probe", "")
    if not isinstance(probe, str) or len(probe) > 1000:
        raise Problem(400, "invalid_answers")
    result = {key: answers[key] for key in ("complain", "rating", *SHARES, *ORDER_QUESTION_KEYS)}
    result["split_order"] = "|".join(responsibility_order(record["id"]))
    result["humanness_mean"] = (result["human1"] + result["human2"] + result["human3"] + 8 - result["human4_r"]) / 4
    result["probe"] = probe.strip()
    return result


def iso_time(value):
    return datetime.fromtimestamp(value / 1000, timezone.utc).isoformat(timespec="milliseconds") if value is not None else ""


def csv_text(value):
    value = value or ""
    if value.lstrip().startswith(("=", "+", "-", "@")) or value.startswith(("\t", "\r", "\n")):
        return "'" + value
    return value


def csv_download(records):
    output = io.StringIO(newline="")
    writer = csv.writer(output)
    writer.writerow([
        "session_id", "condition", "language", "channel", "is_demo", "stage",
        "reply_mode", "model_name", "prompt_version", "decision",
        "started_at_utc", "first_message_at_utc", "decision_at_utc", "completed_at_utc",
        "chat_elapsed_ms", "request_at_utc", "decision_latency_ms", "transcript_json",
        "settings_revision", "api_provider", "temperature", "max_output_tokens", "common_prompt", "condition_prompt",
        "reply_delay_ms", "group_id",
    ])
    for record in records:
        settings = record["model_settings"] or {}
        model_settings = settings if record["reply_mode"] == "model" else {}
        decision_at = record["decision_at"]
        request_at = record["request_at"]
        first_message_at = record["first_message_at"]
        elapsed = max(0, decision_at - first_message_at) if decision_at is not None and first_message_at is not None else ""
        writer.writerow([
            record["id"], record["condition"], record["language"], record["channel"], record["is_demo"],
            record["stage"], record["reply_mode"], csv_text(record["model_name"]), record["prompt_version"],
            record["decision"], iso_time(record["started_at"]),
            iso_time(first_message_at), iso_time(decision_at), iso_time(record["completed_at"]), elapsed,
            iso_time(request_at), max(0, decision_at - request_at) if decision_at is not None and request_at is not None else "",
            json.dumps(record["messages"], ensure_ascii=False),
            settings.get("revision"), settings.get("provider"), model_settings.get("temperature"),
            model_settings.get("maxTokens"), csv_text(model_settings.get("commonPrompt")),
            csv_text(model_settings.get("prompts", {}).get(record["condition"])),
            settings.get("replyDelayMs"), settings.get("groupId"),
        ])
    return output.getvalue().encode("utf-8-sig")


class Handler(BaseHTTPRequestHandler):
    server_version = "RiderStudy"

    def log_request(self, code="-", size="-"):
        if isinstance(code, int) and code >= 500:
            self.log_message("Request failed with status %s", code)

    def do_GET(self):
        self.dispatch()

    def do_HEAD(self):
        self.dispatch()

    def do_POST(self):
        self.dispatch()

    def dispatch(self):
        route = urlsplit(self.path)
        path = route.path
        try:
            if self.command in ("GET", "HEAD") and path in FILES:
                self.asset(path)
            elif self.command == "GET" and path == "/api/study/config":
                self.json({"opener": OPENER})
            elif self.command == "POST" and path == "/api/study/start":
                self.start()
            elif self.command == "GET" and path == "/api/study/session":
                with connect(DB_PATH) as db:
                    self.json(self.public_view(db, self.get_session(db)))
            elif self.command == "POST" and path == "/api/study/action":
                self.action()
            elif path.startswith("/api/researcher/"):
                self.researcher(path, parse_qs(route.query))
            else:
                raise Problem(404, "not_found")
        except Problem as error:
            self.json({"error": error.code}, error.status)
        except (BrokenPipeError, ConnectionResetError):
            pass
        except (OSError, sqlite3.Error):
            self.json({"error": "server_error"}, 500)

    def respond(self, status, content, mime, headers=()):
        self.send_response(status)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(content)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        for key, value in headers:
            self.send_header(key, value)
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(content)

    def json(self, data, status=200, headers=()):
        self.respond(status, json.dumps(data, ensure_ascii=False).encode(), "application/json; charset=utf-8", headers)

    def body(self, maximum=MAX_BODY):
        if self.headers.get_content_type() != "application/json":
            raise Problem(415, "expected_json")
        try:
            length = int(self.headers.get("Content-Length", ""))
            if not 0 < length <= maximum:
                self.close_connection = True
                raise Problem(413, "body_too_large")
            data = json.loads(self.rfile.read(length))
            if not isinstance(data, dict):
                raise ValueError("Expected object")
            return data
        except (ValueError, UnicodeError) as error:
            raise Problem(400, "invalid_json") from error

    def asset(self, path):
        filename = FILES[path]
        mime = "text/javascript" if filename.endswith(".mjs") else mimetypes.guess_type(filename)[0]
        headers = ()
        if path.startswith("/researcher"):
            headers = (("X-Frame-Options", "DENY"),)
        mime = mime or "application/octet-stream"
        if mime.startswith("text/"):
            mime += "; charset=utf-8"
        self.respond(200, (ROOT / filename).read_bytes(), mime, headers)

    def signed_in(self):
        cookie = SimpleCookie()
        try:
            cookie.load(self.headers.get("Cookie", ""))
            value = cookie[RESEARCH_COOKIE].value
            expires = int(value.split(".", 1)[0])
            return time.time() < expires and hmac.compare_digest(value, auth_cookie_value(expires))
        except (CookieError, KeyError, ValueError):
            return False

    def auth_header(self, log_in):
        max_age = AUTH_LIFETIME if log_in else 0
        value = auth_cookie_value(int(time.time()) + max_age) if log_in else ""
        secure = os.environ.get("SECURE_COOKIES") == "1" or self.headers.get("X-Forwarded-Proto") == "https"
        flag = "; Secure" if secure else ""
        return (("Set-Cookie", f"{RESEARCH_COOKIE}={value}; Path=/; HttpOnly; SameSite=Strict; Max-Age={max_age}{flag}"),)

    def get_session(self, db):
        token_hash = study_token_hash(self.headers.get("X-Study-Token"))
        record = db.execute("SELECT * FROM sessions WHERE token_hash = ?", (token_hash,)).fetchone()
        if record is None:
            raise Problem(404, "session_missing")
        return record

    def public_view(self, db, record):
        response = {
            "stage": record["stage"],
            "language": record["language"],
            "decision": record["decision"],
            "messages": chat_messages(db, record),
            "closingMessage": record["closing_message"],
        }
        if record["prompt_version"] != PROMPT_VERSION:
            legacy = record["prompt_version"] == LEGACY_PROMPT_VERSION
            response.update(
                legacy=legacy,
                info=record["info_condition"],
                chatEntered=legacy or record["chat_entered_at"] is not None or record["stage"] != "initial",
                surveyOpened=legacy or record["survey_opened_at"] is not None,
                responsibilityOrder=responsibility_order(record["id"]),
            )
        if record["channel"] != "web" and record["stage"] == "complete":
            response["transcript"] = chat_transcript(record, response["messages"])
            response["completion"] = {
                "type": "rider-chat:complete",
                "version": 1,
                "sessionId": record["id"],
                "condition": record["condition"],
                "language": record["language"],
                "decision": record["decision"],
                "replyMode": record["reply_mode"],
                "elapsedMs": max(0, record["decision_at"] - record["first_message_at"]),
            }
            if record["request_at"] is not None:
                response["completion"]["decisionLatencyMs"] = max(0, record["decision_at"] - record["request_at"])
            revision = record["settings_revision"]
            if revision is not None:
                settings = read_model_settings(db, revision)
                if settings["groupId"] is not None:
                    response["completion"]["groupId"] = settings["groupId"]
                delay = settings.get("replyDelayMs")
                if delay is not None:
                    response["completion"]["replyDelayMs"] = delay
        return response

    def start(self):
        data = self.body()
        token_hash = study_token_hash(self.headers.get("X-Study-Token"))
        language = data.get("language")
        channel = data.get("channel")
        group_id = data.get("groupId")
        if language not in ("zh", "en") or channel not in CHANNELS:
            raise Problem(400, "invalid_study_settings")
        if group_id is not None and (not isinstance(group_id, str) or not ID.fullmatch(group_id)):
            raise Problem(400, "invalid_group")
        demo = data.get("demoCondition")
        condition = data.get("condition") if channel != "web" else None
        if demo is not None and not self.signed_in():
            raise Problem(403, "researcher_required")
        if not all(value is None or isinstance(value, str) and value in CONDITIONS for value in (condition, demo)):
            raise Problem(400, "invalid_condition")
        condition = demo or condition or secrets.choice(tuple(CONDITIONS))
        request_message = EARLY_CONFIRMATION_QUESTIONS[condition][language]
        channel = "web" if channel == "web" else "qualtrics_chat"
        is_demo = demo is not None or channel == "web"
        with connect(DB_PATH, write=True) as db:
            settings = read_group_settings(db, group_id)
            if settings is None:
                raise Problem(404, "group_not_found")
            mode = "script" if settings["provider"] == "script" else "model"
            db.execute(
                """INSERT INTO sessions (id, token_hash, condition, language, channel, is_demo, stage,
                   reply_mode, model_name, prompt_version, consent_source, started_at, info_condition, chat_entered_at,
                   settings_revision, request_message)
                   VALUES (?, ?, ?, ?, ?, ?, 'initial', ?, ?, ?, ?, ?, ?, ?, ?, ?)
                   ON CONFLICT(token_hash) DO NOTHING""",
                (secrets.token_hex(16), token_hash, condition, language, channel, int(is_demo),
                 mode, settings["model"], PROMPT_VERSION, "external", now_ms(), "opaque",
                 now_ms(), settings["revision"], request_message),
            )
            record = self.get_session(db)
            if group_id is not None and record["settings_revision"] != settings["revision"]:
                raise Problem(409, "invalid_group")
            result = self.public_view(db, record)
        self.json(result)

    def action(self):
        data = self.body()
        action = data.get("action")
        if not isinstance(action, str) or action not in TRANSITIONS:
            raise Problem(400, "invalid_action")
        expected, next_stage = TRANSITIONS[action]
        with connect(DB_PATH) as db:
            record = self.get_session(db)
            if record["stage"] != expected:
                if STAGES.index(record["stage"]) > STAGES.index(expected):
                    self.json(self.public_view(db, record))
                    return
                raise Problem(409, "wrong_stage")
            history = messages(db, record["id"]) if action == "reply" else []
            revision = record["settings_revision"]
            settings = (
                read_model_settings(db, revision)
                if action in ("open", "reply") and revision is not None
                else None
            )

        answer_set = None
        reply = None
        user_text = None
        decision = None
        requested_at = now_ms()
        if action in ("open", "reply"):
            started = time.monotonic()
            user_text = OPENER[record["language"]] if action == "open" else data.get("text")
            if not isinstance(user_text, str) or not user_text.strip() or len(user_text) > 300:
                raise Problem(400, "invalid_message")
            user_text = user_text.strip()
            transcript = [{"role": item["role"], "content": item["content"]} for item in history]
            transcript.append({"role": "user", "content": user_text})
            reply = rider_reply(record, transcript, len(history) // 2, settings)
            if settings and (delay := settings.get("replyDelayMs", 0)):
                remaining = delay / 1000 - (time.monotonic() - started)
                if remaining > 0:
                    time.sleep(remaining)
        elif action == "decide":
            decision = data.get("decision")
            if decision not in ("agree", "decline"):
                raise Problem(400, "invalid_decision")
            if record["prompt_version"] == PROMPT_VERSION or record["channel"] == "qualtrics_chat":
                next_stage = "complete"
        elif action == "submit":
            answer_set = validated_answers(record, data.get("answers"))

        with connect(DB_PATH, write=True) as db:
            current = self.get_session(db)
            if current["stage"] == expected:
                self.advance(db, record, action, next_stage, user_text, reply, decision, answer_set, requested_at)
            result = self.public_view(db, self.get_session(db))
        self.json(result)

    def advance(self, db, record, action, next_stage, user_text, reply, decision, answers, requested_at):
        session_id = record["id"]
        timestamp = now_ms()
        if reply is not None:
            position = 0 if action == "open" else 2
            db.executemany(
                "INSERT INTO messages (session_id, position, role, content, created_at) VALUES (?, ?, ?, ?, ?)",
                ((session_id, position, "user", user_text, requested_at),
                 (session_id, position + 1, "assistant", reply, timestamp)),
            )
        if isinstance(answers, dict):
            db.execute("INSERT INTO order_questionnaires (session_id, answers_json) VALUES (?, ?)",
                       (session_id, json.dumps(answers, ensure_ascii=False)))
        elif answers is not None:
            db.execute(
                """INSERT INTO questionnaires (session_id, humor, playfulness, human_likeness, warmth,
                   trust, satisfaction, comment) VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
                (session_id, *answers),
            )
        legacy = record["prompt_version"] == LEGACY_PROMPT_VERSION
        closing = CLOSINGS[record["condition"]][record["language"]][decision == "agree"] if decision and not legacy else None
        db.execute(
            """UPDATE sessions SET stage = ?,
               first_message_at = COALESCE(?, first_message_at), decision = COALESCE(?, decision),
               decision_at = COALESCE(?, decision_at), completed_at = COALESCE(?, completed_at),
               chat_entered_at = COALESCE(chat_entered_at, ?), request_at = COALESCE(request_at, ?),
               survey_opened_at = COALESCE(survey_opened_at, ?), closing_message = COALESCE(closing_message, ?)
               WHERE id = ?""",
            (next_stage, requested_at if action == "open" else None, decision,
             timestamp if decision is not None else None, timestamp if next_stage == "complete" else None,
             timestamp if action in ("enter", "open") else None, timestamp if action == "reply" and not legacy else None,
             timestamp if action in ("continue", "submit") else None, closing, session_id),
        )

    def researcher(self, path, query):
        if self.command == "GET" and path == "/api/researcher/session":
            self.json({"authenticated": self.signed_in()})
            return
        if self.command == "POST" and path == "/api/researcher/login":
            password = self.body().get("password")
            if not isinstance(password, str) or not hmac.compare_digest(password.encode(), RESEARCHER_PASSWORD.encode()):
                raise Problem(401, "wrong_password")
            self.json({"authenticated": True}, headers=self.auth_header(True))
            return
        if not self.signed_in():
            raise Problem(401, "researcher_required")
        if self.command == "POST" and path == "/api/researcher/logout":
            self.body()
            self.json({"authenticated": False}, headers=self.auth_header(False))
        elif self.command == "GET" and path == "/api/researcher/config":
            with connect(DB_PATH) as db:
                settings = read_model_settings(db)
                groups = list_groups(db)
            self.json({
                "conditions": condition_labels(),
                "version": PROMPT_VERSION,
                "commonPrompt": settings["commonPrompt"],
                "prompts": settings["prompts"],
                "modelSettings": settings,
                "groups": groups,
                "providers": provider_options(),
                "promptLimit": PROMPT_LIMIT,
                "replyDelaysMs": REPLY_DELAYS_MS,
                "surveyItems": QUALTRICS_AGREEMENT_ITEMS,
            })
        elif self.command == "GET" and path == "/api/researcher/settings":
            group_id = query.get("group", [""])[0]
            if not ID.fullmatch(group_id):
                raise Problem(400, "invalid_group")
            with connect(DB_PATH) as db:
                settings = read_group_settings(db, group_id)
            if settings is None:
                raise Problem(404, "group_not_found")
            self.json(settings)
        elif self.command == "POST" and path == "/api/researcher/settings":
            self.save_settings()
        elif self.command == "GET" and path in ("/api/researcher/records", "/api/researcher/export"):
            self.records(path, query)
        elif self.command == "GET" and path.startswith("/api/researcher/records/"):
            session_id = path.rsplit("/", 1)[-1]
            if not ID.fullmatch(session_id):
                raise Problem(404, "not_found")
            with connect(DB_PATH) as db:
                record = db.execute("SELECT * FROM sessions WHERE id = ?", (session_id,)).fetchone()
                if record is None:
                    raise Problem(404, "not_found")
                self.json(detail(db, record))
        else:
            raise Problem(404, "not_found")

    def save_settings(self):
        data = self.body(MAX_SETTINGS_BODY)
        try:
            settings = validate_settings(data)
        except ValueError as error:
            raise Problem(400, str(error)) from error
        with connect(DB_PATH, write=True) as db:
            saved = insert_model_settings(db, settings)
        self.json(saved)

    def records(self, path, query):
        filters = {key: query.get(key, [""])[0] for key in ("condition", "status", "sample", "info", "version", "group")}
        if filters["condition"] and filters["condition"] not in CONDITIONS:
            raise Problem(400, "invalid_condition")
        if filters["info"] and filters["info"] not in INFO_CONDITIONS:
            raise Problem(400, "invalid_filter")
        if len(filters["version"]) > 100:
            raise Problem(400, "invalid_filter")
        if filters["group"] and not ID.fullmatch(filters["group"]):
            raise Problem(400, "invalid_filter")
        if filters["status"] not in ("", "complete", "active") or filters["sample"] not in ("", "live", "demo"):
            raise Problem(400, "invalid_filter")
        if path.endswith("/export"):
            with connect(DB_PATH) as db:
                rows, _ = list_records(db, filters)
                content = csv_download(detail(db, row) for row in rows)
            self.respond(200, content, "text/csv; charset=utf-8", (
                ("Content-Disposition", 'attachment; filename="rider-study-data.csv"'),
            ))
            return
        try:
            page = max(1, min(1_000_000, int(query.get("page", ["1"])[0])))
        except ValueError:
            raise Problem(400, "invalid_page") from None
        with connect(DB_PATH) as db:
            rows, counts = list_records(db, filters, PAGE_SIZE, (page - 1) * PAGE_SIZE)
        self.json({"rows": rows, "counts": counts, "page": page, "pageSize": PAGE_SIZE})


def main():
    global RESEARCHER_PASSWORD
    if PROVIDER not in PROVIDERS:
        raise SystemExit("LLM_PROVIDER must be one of: " + ", ".join(PROVIDERS))
    if not RESEARCHER_PASSWORD:
        RESEARCHER_PASSWORD = secrets.token_urlsafe(15)
        print(f"Temporary researcher password: {RESEARCHER_PASSWORD}", flush=True)
    initialize(DB_PATH)
    with connect(DB_PATH, write=True) as db:
        current = read_model_settings(db)
        if current is None:
            try:
                settings = validate_settings(default_settings())
            except ValueError as error:
                raise SystemExit("Check the initial LLM provider credentials, URL, and model in the server environment.") from error
            current = insert_model_settings(db, settings)
        else:
            previous = {key: value for key, value in current.items() if key not in ("revision", "groupId")}
            settings = previous.copy()
            settings.setdefault("replyDelayMs", DEFAULT_REPLY_DELAY_MS)
            if (
                current["commonPrompt"] == ORDER_PROMPT
                or " ".join(current["commonPrompt"].split()) in (PREVIOUS_LATE_ORDER_PROMPT, LATE_ORDER_PROMPT)
            ):
                settings["commonPrompt"] = LATE_ORDER_PROMPT
            if settings != previous:
                current = insert_model_settings(db, settings)
        if read_group_settings(db) is None:
            db.execute("UPDATE model_settings SET is_default = 1 WHERE revision = ?", (current["revision"],))
    host = os.environ.get("HOST", "0.0.0.0")
    port = int(os.environ.get("PORT", "3000"))
    with ThreadingHTTPServer((host, port), Handler) as server:
        print(f"Listening on http://{host}:{server.server_port}", flush=True)
        server.serve_forever()


if __name__ == "__main__":
    main()
