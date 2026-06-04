"""
Monitor CC Switch quota/rate-limit status and send "继续" to the current Codex
window after the official reset time plus a safety delay.

This script does not create keys, rotate accounts, bypass quotas, or print
secrets. It only reads a local status endpoint or log file and uses Windows UI
automation to continue the current Codex window after quota reset.

Install:
  python -m pip install requests pywinauto pyperclip

Examples:
  $env:CCSWITCH_STATUS_URL="http://127.0.0.1:4000/status"
  python .\tools\codex_quota_continue_monitor.py

  $env:CCSWITCH_LOG_FILE="C:\path\to\cc-switch.log"
  python .\tools\codex_quota_continue_monitor.py
"""

import json
import os
import re
import time
from functools import partial
from datetime import datetime, timedelta, timezone

import requests

print = partial(print, flush=True)

STATE_FILE = os.path.expanduser(r"~\.codex_quota_continue_state.json")

CC_SWITCH_STATUS_URL = os.getenv("CCSWITCH_STATUS_URL", "http://127.0.0.1:4000/status")
CC_SWITCH_LOG_FILE = os.getenv("CCSWITCH_LOG_FILE", "")
POLL_SECONDS = int(os.getenv("POLL_SECONDS", "30"))
RESET_DELAY_SECONDS = int(os.getenv("RESET_DELAY_SECONDS", "120"))

CODEX_WINDOW_RE = os.getenv("CODEX_WINDOW_RE", r".*Codex.*")
CONTINUE_TEXT = os.getenv("CONTINUE_TEXT", "继续")
SELF_TEST = os.getenv("SELF_TEST", "").lower() in ("1", "true", "yes")


def load_state():
    if not os.path.exists(STATE_FILE):
        return {}
    try:
        with open(STATE_FILE, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return {}


def save_state(state):
    with open(STATE_FILE, "w", encoding="utf-8") as f:
        json.dump(state, f, ensure_ascii=False, indent=2)


def parse_time(value):
    if not value:
        return None

    if isinstance(value, (int, float)):
        if value > 10_000_000_000:
            value = value / 1000
        return datetime.fromtimestamp(value, tz=timezone.utc)

    s = str(value).strip()
    if not s:
        return None

    try:
        if s.endswith("Z"):
            s = s[:-1] + "+00:00"
        return datetime.fromisoformat(s).astimezone(timezone.utc)
    except Exception:
        pass

    try:
        n = float(s)
        if n > 10_000_000_000:
            n = n / 1000
        return datetime.fromtimestamp(n, tz=timezone.utc)
    except Exception:
        return None


def find_reset_from_json(data):
    if not isinstance(data, dict):
        return None, ""

    remaining = data.get("remaining", data.get("quota_remaining", data.get("requests_remaining")))
    exhausted = False
    try:
        exhausted = remaining is not None and int(remaining) <= 0
    except Exception:
        pass

    status_text = " ".join([
        str(data.get("status", "")),
        str(data.get("state", "")),
        str(data.get("message", "")),
        str(data.get("error", "")),
    ]).lower()

    if any(token in status_text for token in ["quota", "rate limit", "rate_limit", "exhausted", "429"]):
        exhausted = True

    reset_keys = [
        "reset_at",
        "resetAt",
        "resets_at",
        "quota_reset_at",
        "rateLimitReset",
        "x-ratelimit-reset",
    ]
    reset_at = None
    for key in reset_keys:
        reset_at = parse_time(data.get(key))
        if reset_at:
            break

    retry_after = data.get("retry_after", data.get("retryAfter", data.get("retry_after_seconds")))
    if not reset_at and retry_after is not None:
        try:
            reset_at = datetime.now(timezone.utc) + timedelta(seconds=float(retry_after))
        except Exception:
            pass

    if exhausted and reset_at:
        return reset_at, "json-status"
    return None, ""


def read_cc_switch_status():
    try:
        headers = {}
        token = os.getenv("CCSWITCH_TOKEN", "")
        if token:
            headers["Authorization"] = f"Bearer {token}"

        response = requests.get(CC_SWITCH_STATUS_URL, headers=headers, timeout=5)
        try:
            data = response.json()
        except Exception:
            return None, "non-json status: HTTP %s" % response.status_code
        return data, "HTTP %s" % response.status_code
    except Exception as exc:
        return None, str(exc)


def read_log_tail(path, max_bytes=120_000):
    if not path or not os.path.exists(path):
        return ""

    with open(path, "rb") as f:
        f.seek(0, os.SEEK_END)
        size = f.tell()
        f.seek(max(0, size - max_bytes), os.SEEK_SET)
        return f.read().decode("utf-8", errors="replace")


def find_reset_from_logs(text):
    if not text:
        return None, ""

    lower = text.lower()
    if not any(token in lower for token in ["quota", "rate limit", "rate_limit", "429", "exhausted"]):
        return None, ""

    patterns = [
        r"reset[_\s-]?at[=: ]+([0-9T:\-+Z\. ]{16,40})",
        r"rate[_\s-]?limit[_\s-]?reset[=: ]+([0-9T:\-+Z\. ]{10,40})",
        r"retry[_\s-]?after[=: ]+([0-9]+)",
    ]

    for pattern in patterns:
        matches = re.findall(pattern, text, flags=re.I)
        if not matches:
            continue

        raw = matches[-1].strip()
        if "retry" in pattern:
            reset_at = datetime.now(timezone.utc) + timedelta(seconds=int(raw))
        else:
            reset_at = parse_time(raw)

        if reset_at:
            return reset_at, "log-tail"

    return None, ""


def send_continue_to_codex():
    from pywinauto import Desktop
    from pywinauto.keyboard import send_keys
    import pyperclip

    pattern = re.compile(CODEX_WINDOW_RE, re.I)
    candidates = []

    for window in Desktop(backend="uia").windows():
        try:
            title = window.window_text()
        except Exception:
            title = ""
        if title and pattern.match(title):
            candidates.append(window)

    if not candidates:
        raise RuntimeError("No Codex window matched: %s" % CODEX_WINDOW_RE)

    win = candidates[0]
    win.set_focus()
    time.sleep(0.5)

    pyperclip.copy(CONTINUE_TEXT)
    send_keys("^v")
    time.sleep(0.2)
    send_keys("{ENTER}")


def schedule_once(reset_at, source):
    due = reset_at + timedelta(seconds=RESET_DELAY_SECONDS)
    due_key = due.isoformat()

    state = load_state()
    if state.get("last_due_key") == due_key:
        print("[skip] already handled reset window: %s" % due_key)
        return

    state.update({
        "last_due_key": due_key,
        "source": source,
        "created_at": datetime.now(timezone.utc).isoformat(),
    })
    save_state(state)

    wait_seconds = max(0, (due - datetime.now(timezone.utc)).total_seconds())
    print("[schedule] quota reset source: %s" % source)
    print("[schedule] reset_at: %s" % reset_at.isoformat())
    print("[schedule] send_at:  %s" % due.isoformat())
    print("[schedule] waiting %ss before sending %r" % (int(wait_seconds), CONTINUE_TEXT))

    time.sleep(wait_seconds)

    print("[send] focusing Codex and sending message...")
    send_continue_to_codex()
    print("[done] sent %r" % CONTINUE_TEXT)


def main():
    print("[start] Codex quota continue monitor")
    print("[config] status_url=%s" % CC_SWITCH_STATUS_URL)
    print("[config] log_file=%s" % (CC_SWITCH_LOG_FILE or "-"))
    print("[config] poll_seconds=%s" % POLL_SECONDS)
    print("[config] delay_after_reset_seconds=%s" % RESET_DELAY_SECONDS)
    print("[config] codex_window_re=%s" % CODEX_WINDOW_RE)
    print("[config] continue_text=%r" % CONTINUE_TEXT)

    if SELF_TEST:
        json_reset, json_source = find_reset_from_json({"status": "quota exhausted", "retry_after": 1})
        log_reset, log_source = find_reset_from_logs("429 rate_limit retry_after=1")
        print("[self-test] json_parser=%s source=%s" % ("OK" if json_reset else "FAIL", json_source or "-"))
        print("[self-test] log_parser=%s source=%s" % ("OK" if log_reset else "FAIL", log_source or "-"))
        try:
            from pywinauto import Desktop
            pattern = re.compile(CODEX_WINDOW_RE, re.I)
            matches = []
            for window in Desktop(backend="uia").windows():
                try:
                    title = window.window_text()
                except Exception:
                    title = ""
                if title and pattern.match(title):
                    matches.append(title)
            print("[self-test] codex_windows=%s" % len(matches))
            for title in matches[:5]:
                print("[self-test] window=%r" % title)
        except Exception as exc:
            print("[self-test] window_scan_error=%s" % exc)
        return

    while True:
        data, note = read_cc_switch_status()
        reset_at, source = find_reset_from_json(data)

        if not reset_at and CC_SWITCH_LOG_FILE:
            reset_at, source = find_reset_from_logs(read_log_tail(CC_SWITCH_LOG_FILE))

        if reset_at:
            schedule_once(reset_at, source)
        else:
            print("[poll] no exhausted quota detected: %s" % note)

        time.sleep(POLL_SECONDS)


if __name__ == "__main__":
    main()
