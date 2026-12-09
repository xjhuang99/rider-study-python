"""Server-side model providers and editable study settings."""

import os
import re
from urllib.parse import urlsplit

from study import CONDITIONS, LATE_ORDER_PROMPT

PROVIDER = os.environ.get("LLM_PROVIDER", "custom" if os.environ.get("LLM_CHAT_URL") else "script")
PROVIDERS = {
    "script": ("预设话术", None, None, None),
    "deepseek": ("DeepSeek", "https://api.deepseek.com/chat/completions", "deepseek-v4-flash", "DEEPSEEK_API_KEY"),
    "qwen": ("Qwen / 通义千问", None, "qwen-plus", "DASHSCOPE_API_KEY"),
    "openai": ("OpenAI / GPT", "https://api.openai.com/v1/chat/completions", "gpt-5.4-mini", "OPENAI_API_KEY"),
    "custom": ("自定义兼容 API", None, None, "LLM_API_KEY"),
}
DASHSCOPE_SHARED_HOSTS = {
    "cn-beijing": "dashscope.aliyuncs.com",
    "ap-southeast-1": "dashscope-intl.aliyuncs.com",
    "cn-hongkong": "cn-hongkong.dashscope.aliyuncs.com",
    "us-east-1": "dashscope-us.aliyuncs.com",
}
DASHSCOPE_REGIONS = (*DASHSCOPE_SHARED_HOSTS, "ap-northeast-1", "eu-central-1")
HOST_LABEL = re.compile(r"[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?")
MODEL_ID = re.compile(r"[A-Za-z0-9][A-Za-z0-9_.:/-]{0,159}")
PROMPT_LIMIT = 3000
REPLY_DELAYS_MS = (1000, 2000, 3000, 5000)
DEFAULT_REPLY_DELAY_MS = REPLY_DELAYS_MS[0]


def model_default(provider):
    default = PROVIDERS[provider][2]
    if provider != "script" and (provider == PROVIDER or (provider == "custom" and PROVIDER == "script")):
        return os.environ.get("LLM_MODEL", default)
    return default


def qwen_url():
    region = os.environ.get("DASHSCOPE_REGION", "cn-beijing")
    workspace = os.environ.get("DASHSCOPE_WORKSPACE_ID")
    if region not in DASHSCOPE_REGIONS:
        return None
    if workspace:
        if not HOST_LABEL.fullmatch(workspace):
            return None
        host = f"{workspace}.{region}.maas.aliyuncs.com"
    else:
        host = DASHSCOPE_SHARED_HOSTS.get(region)
    return f"https://{host}/compatible-mode/v1/chat/completions" if host else None


def endpoint(provider):
    _, url, _, key_name = PROVIDERS[provider]
    if provider == "custom":
        url = os.environ.get("LLM_CHAT_URL")
    elif provider == "qwen":
        url = qwen_url()
    key = os.environ.get(key_name) if key_name else None
    return url, key


def provider_ready(provider):
    if provider == "script":
        return True
    url, key = endpoint(provider)
    if not url:
        return False
    try:
        parsed = urlsplit(url)
        valid = parsed.scheme in ("http", "https") and parsed.hostname and not parsed.username
    except ValueError:
        return False
    return bool(valid and (key or provider == "custom"))


def provider_options():
    return {
        key: {"label": value[0], "defaultModel": model_default(key), "ready": provider_ready(key), "keyVariable": value[3]}
        for key, value in PROVIDERS.items()
    }


def default_settings():
    return {
        "provider": PROVIDER,
        "model": model_default(PROVIDER),
        "temperature": None,
        "maxTokens": 160,
        "replyDelayMs": DEFAULT_REPLY_DELAY_MS,
        "commonPrompt": LATE_ORDER_PROMPT,
        "prompts": {key: value["prompt"] for key, value in CONDITIONS.items()},
    }


def validate_settings(data):
    provider = data.get("provider")
    if not isinstance(provider, str) or provider not in PROVIDERS:
        raise ValueError("invalid_model_settings")
    if not provider_ready(provider):
        raise ValueError("provider_unavailable")
    model = data.get("model")
    if provider == "script":
        model = None
    elif not isinstance(model, str) or not MODEL_ID.fullmatch(model):
        raise ValueError("invalid_model_settings")
    temperature = data.get("temperature")
    if temperature is not None and (type(temperature) not in (int, float) or not 0 <= temperature <= 2):
        raise ValueError("invalid_model_settings")
    max_tokens = data.get("maxTokens")
    if type(max_tokens) is not int or not 16 <= max_tokens <= 1024:
        raise ValueError("invalid_model_settings")
    delay = data.get("replyDelayMs", DEFAULT_REPLY_DELAY_MS)
    if type(delay) is not int or delay not in REPLY_DELAYS_MS:
        raise ValueError("invalid_model_settings")
    common = data.get("commonPrompt")
    prompts = data.get("prompts")
    if not isinstance(prompts, dict) or prompts.keys() != CONDITIONS.keys():
        raise ValueError("invalid_model_settings")
    if not all(isinstance(text, str) and text.strip() and len(text) <= PROMPT_LIMIT for text in [common, *prompts.values()]):
        raise ValueError("invalid_model_settings")
    try:
        for text in [common, *prompts.values()]:
            text.encode("utf-8")
    except UnicodeEncodeError:
        raise ValueError("invalid_model_settings") from None
    return {
        "provider": provider,
        "model": model,
        "temperature": temperature,
        "maxTokens": max_tokens,
        "replyDelayMs": delay,
        "commonPrompt": common.strip(),
        "prompts": {key: value.strip() for key, value in prompts.items()},
    }


def request_parameters(provider, model, temperature, max_tokens):
    parameters = {}
    if provider == "deepseek":
        parameters["thinking"] = {"type": "disabled"}
    if provider == "openai":
        parameters["max_completion_tokens"] = max_tokens
        if temperature is not None and re.match(r"gpt-5\.[1-9][0-9]*(?:-|$)", model):
            parameters["reasoning_effort"] = "none"
    else:
        parameters["max_tokens"] = max_tokens
    if temperature is not None:
        parameters["temperature"] = temperature
    return parameters
