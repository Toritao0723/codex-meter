"""Gemini App usage display snapshot from the local browser bridge, never credentials."""
import json
import math
import time
from pathlib import Path

PATH = Path.home() / 'Library/Application Support/Codex Meter/gemini-usage.json'


class QuotaUnavailable(RuntimeError):
    pass


def unavailable(problem='打开 Gemini 用量页面以同步额度'):
    return {'windows': [], 'live': False, 'liveAt': None, 'liveProblem': problem,
            'tasks': [], 'taskNav': {'items': []}, 'activity': {'state': 'idle'}}


def normalize(data, now=None):
    now = time.time() if now is None else now
    at = data.get('observedAt')
    if isinstance(at, bool) or not isinstance(at, (int, float)) or not math.isfinite(at) or not 0 <= now * 1000 - at < 86400000:
        raise QuotaUnavailable('打开 Gemini 用量页面以同步额度')
    windows = []
    for key, label in [('session', '当前用量'), ('weekly', '每周额度')]:
        w = data.get(key) or {}
        used = w.get('percentUsed')
        if isinstance(used, bool) or not isinstance(used, (int, float)) or not math.isfinite(used) or not 0 <= used <= 100:
            continue
        reset = w.get('resetsAt')
        if isinstance(reset, bool) or not isinstance(reset, (int, float)) or not math.isfinite(reset) or not now * 1000 < reset < (now + 8 * 86400) * 1000:
            reset = None
        windows.append({'id': key, 'label': label, 'known': True, 'idle': False,
                        'percentUsed': used, 'resetsAt': reset})
    if not windows or windows[0]['id'] != 'session':
        raise QuotaUnavailable('打开 Gemini 用量页面以同步额度')
    result = unavailable()
    fresh = now * 1000 - at < 180000
    result.update(windows=windows, liveAt=at, live=fresh, liveProblem='' if fresh else '打开 Gemini 用量页面以同步额度')
    return result


def read_quota():
    try:
        raw = PATH.read_bytes()
        if len(raw) > 4096:
            raise ValueError()
        return normalize(json.loads(raw))
    except (OSError, ValueError, TypeError, AttributeError):
        raise QuotaUnavailable('打开 Gemini 用量页面以同步额度') from None
