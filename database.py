"""SQLite persistence for sessions, chat turns and questionnaire responses."""

import json
import secrets
import sqlite3
import time
from contextlib import closing, contextmanager

from study import ORDER_QUESTIONS, QUESTIONS

SCHEMA = """
CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    token_hash TEXT NOT NULL UNIQUE,
    condition TEXT NOT NULL CHECK (condition IN ('algorithm', 'human_no_play', 'play_bid')),
    language TEXT NOT NULL CHECK (language IN ('zh', 'en')),
    channel TEXT NOT NULL CHECK (channel IN ('web', 'qualtrics_study', 'qualtrics_chat')),
    is_demo INTEGER NOT NULL CHECK (is_demo IN (0, 1)),
    stage TEXT NOT NULL CHECK (stage IN ('initial', 'reply', 'choice', 'survey', 'complete')),
    reply_mode TEXT NOT NULL CHECK (reply_mode IN ('script', 'model')),
    model_name TEXT,
    prompt_version TEXT NOT NULL,
    consent_source TEXT NOT NULL CHECK (consent_source IN ('in_app', 'external')),
    started_at INTEGER NOT NULL,
    first_message_at INTEGER,
    decision_at INTEGER,
    completed_at INTEGER,
    decision TEXT CHECK (decision IN ('agree', 'decline'))
);

CREATE TABLE IF NOT EXISTS messages (
    session_id TEXT NOT NULL REFERENCES sessions(id),
    position INTEGER NOT NULL CHECK (position BETWEEN 0 AND 3),
    role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
    content TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    PRIMARY KEY (session_id, position)
);

CREATE TABLE IF NOT EXISTS questionnaires (
    session_id TEXT PRIMARY KEY REFERENCES sessions(id),
    humor INTEGER NOT NULL CHECK (humor BETWEEN 1 AND 7),
    playfulness INTEGER NOT NULL CHECK (playfulness BETWEEN 1 AND 7),
    human_likeness INTEGER NOT NULL CHECK (human_likeness BETWEEN 1 AND 7),
    warmth INTEGER NOT NULL CHECK (warmth BETWEEN 1 AND 7),
    trust INTEGER NOT NULL CHECK (trust BETWEEN 1 AND 7),
    satisfaction INTEGER NOT NULL CHECK (satisfaction BETWEEN 1 AND 7),
    comment TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS order_questionnaires (
    session_id TEXT PRIMARY KEY REFERENCES sessions(id),
    answers_json TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS model_settings (
    revision INTEGER PRIMARY KEY,
    settings_json TEXT NOT NULL,
    group_id TEXT,
    is_default INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS sessions_recent ON sessions(started_at DESC, id DESC);
"""

QUESTION_KEYS = tuple(key for key, *_ in QUESTIONS)
ORDER_QUESTION_KEYS = tuple(key for key, *_ in ORDER_QUESTIONS)
SESSION_ADDITIONS = {
    "info_condition": "TEXT NOT NULL DEFAULT 'opaque' CHECK(info_condition IN ('opaque', 'transparent'))",
    "chat_entered_at": "INTEGER",
    "request_at": "INTEGER",
    "request_message": "TEXT",
    "survey_opened_at": "INTEGER",
    "closing_message": "TEXT",
    "settings_revision": "INTEGER REFERENCES model_settings(revision)",
}


def now_ms():
    return time.time_ns() // 1_000_000


@contextmanager
def connect(path, write=False):
    db = sqlite3.connect(path, timeout=10)
    db.row_factory = sqlite3.Row
    try:
        db.execute("PRAGMA foreign_keys = ON")
        db.execute("BEGIN IMMEDIATE" if write else "BEGIN")
        yield db
        db.commit()
    finally:
        db.close()


def initialize(path):
    path.parent.mkdir(parents=True, exist_ok=True)
    with closing(sqlite3.connect(path)) as db:
        db.execute("PRAGMA journal_mode = WAL")
        db.executescript(SCHEMA)
        with db:
            db.execute("BEGIN IMMEDIATE")
            columns = {row[1] for row in db.execute("PRAGMA table_info(sessions)")}
            for column, definition in SESSION_ADDITIONS.items():
                if column not in columns:
                    db.execute(f"ALTER TABLE sessions ADD COLUMN {column} {definition}")
            columns = {row[1] for row in db.execute("PRAGMA table_info(model_settings)")}
            if "group_id" not in columns:
                db.execute("ALTER TABLE model_settings ADD COLUMN group_id TEXT")
            if "is_default" not in columns:
                db.execute("ALTER TABLE model_settings ADD COLUMN is_default INTEGER NOT NULL DEFAULT 0")
            db.execute("UPDATE model_settings SET group_id = lower(hex(randomblob(16))) WHERE group_id IS NULL")
            db.execute("CREATE UNIQUE INDEX IF NOT EXISTS model_settings_group ON model_settings(group_id)")
            db.execute("CREATE UNIQUE INDEX IF NOT EXISTS model_settings_default ON model_settings(is_default) WHERE is_default = 1")
    path.chmod(0o600)


def messages(db, session_id):
    return [dict(row) for row in db.execute(
        "SELECT role, content, created_at FROM messages WHERE session_id = ? ORDER BY position",
        (session_id,),
    )]


def chat_messages(db, record):
    turns = messages(db, record["id"])
    if record["request_message"] and record["request_at"] is not None:
        turns.append({
            "role": "assistant",
            "content": record["request_message"],
            "created_at": record["request_at"],
        })
    return turns


def model_settings_row(row):
    if row is None:
        return None
    return {**json.loads(row["settings_json"]), "revision": row["revision"], "groupId": row["group_id"]}


def read_model_settings(db, revision=None):
    if revision is None:
        row = db.execute("SELECT * FROM model_settings ORDER BY revision DESC LIMIT 1").fetchone()
    else:
        row = db.execute("SELECT * FROM model_settings WHERE revision = ?", (revision,)).fetchone()
    return model_settings_row(row)


def read_group_settings(db, group_id=None):
    if group_id is None:
        row = db.execute("SELECT * FROM model_settings WHERE is_default = 1").fetchone()
    else:
        row = db.execute("SELECT * FROM model_settings WHERE group_id = ?", (group_id,)).fetchone()
    return model_settings_row(row)


def list_groups(db):
    return [dict(row) for row in db.execute("SELECT revision, group_id AS groupId FROM model_settings ORDER BY revision DESC")]


def insert_model_settings(db, settings):
    group_id = secrets.token_hex(16)
    result = db.execute("INSERT INTO model_settings (settings_json, group_id) VALUES (?, ?)",
                        (json.dumps(settings, ensure_ascii=False), group_id))
    return {**settings, "revision": result.lastrowid, "groupId": group_id}


def chat_transcript(record, turns):
    transcript = list(turns)
    if record["request_at"] is not None:
        transcript.append({"role": "system", "event": "early_confirmation_requested", "created_at": record["request_at"]})
    if record["closing_message"]:
        closed_at = record["decision_at"]
        if record["decision"] == "agree":
            transcript.append({"role": "system", "event": "marked_delivered_early", "created_at": closed_at})
        transcript.append({"role": "assistant", "content": record["closing_message"], "created_at": closed_at})
        transcript.append({"role": "system", "event": "order_arrived", "created_at": closed_at})
    return transcript


def detail(db, record):
    result = dict(record)
    result.pop("token_hash", None)
    revision = record["settings_revision"]
    result["model_settings"] = read_model_settings(db, revision) if revision is not None else None
    result["group_id"] = (result["model_settings"] or {}).get("groupId")
    result["messages"] = chat_transcript(record, chat_messages(db, record))
    return result


def list_records(db, filters, limit=None, offset=0):
    terms = []
    values = []
    if filters.get("condition"):
        terms.append("condition = ?")
        values.append(filters["condition"])
    if filters.get("info"):
        terms.append("info_condition = ?")
        values.append(filters["info"])
    if filters.get("version"):
        terms.append("prompt_version = ?")
        values.append(filters["version"])
    if filters.get("group"):
        terms.append("settings_revision = (SELECT revision FROM model_settings WHERE group_id = ?)")
        values.append(filters["group"])
    if filters.get("status") == "complete":
        terms.append("stage = 'complete'")
    elif filters.get("status") == "active":
        terms.append("stage <> 'complete'")
    if filters.get("sample") in ("demo", "live"):
        terms.append("is_demo = ?")
        values.append(int(filters["sample"] == "demo"))
    where = " WHERE " + " AND ".join(terms) if terms else ""
    aggregates = {
        "total": 0, "completed": 0, "agreed": 0, "declined": 0,
        "conditions": {},
    }
    for row in db.execute(
        """SELECT condition, COUNT(*) AS total, SUM(stage = 'complete') AS completed,
           SUM(decision IS 'agree') AS agreed, SUM(decision IS 'decline') AS declined
           FROM sessions""" + where + " GROUP BY condition", values
    ):
        aggregates["conditions"][row["condition"]] = row["total"]
        for key in ("total", "completed", "agreed", "declined"):
            aggregates[key] += row[key]
    query = """
        SELECT id, condition, language, channel, is_demo, stage, reply_mode, model_name,
               prompt_version, consent_source, decision, started_at, first_message_at,
               decision_at, completed_at, info_condition, request_at, request_message,
               closing_message, settings_revision,
               (SELECT group_id FROM model_settings WHERE revision = sessions.settings_revision) AS group_id
        FROM sessions
    """ + where + " ORDER BY started_at DESC, id DESC"
    if limit is not None:
        query += " LIMIT ? OFFSET ?"
        values.extend((limit, offset))
    return [dict(row) for row in db.execute(query, values)], aggregates
