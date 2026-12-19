"""Read-only Antigravity CLI (`agy usage --json`) quota reader. Never reads credentials."""
import datetime as dt
import json
import math
import os
from pathlib import Path
import shutil
import subprocess
import time

STATE = Path.home() / 'Library/Application Support/Codex Meter'
PATH = STATE / 'antigravity-usage.json'


class QuotaUnavailable(RuntimeError):
    """Safe user-facing failure; never persist raw CLI output or credentials."""


def unavailable(problem='正在连接 Antigravity'):
    return {'windows': [], 'live': False, 'liveAt': None, 'liveProblem': problem,
            'tasks': [], 'taskNav': {'items': []}, 'activity': {'state': 'idle'}}


def find_binary(home=None, which=shutil.which):
    base = Path(home) if home is not None else Path.home()
    candidates = [
        base / '.local/bin/agy',
        Path('/opt/homebrew/bin/agy'),
        Path('/usr/local/bin/agy'),
    ]
    on_path = which('agy') if which else None
    if on_path:
        candidates.append(Path(on_path))
    return next((str(p) for p in candidates if p.is_file() and os.access(p, os.X_OK)), None)


def parse_iso_ms(value):
    if not isinstance(value, str) or not value.strip():
        return None
    try:
        parsed = dt.datetime.fromisoformat(value.strip().replace('Z', '+00:00'))
        if parsed.tzinfo is None:
            parsed = parsed.replace(tzinfo=dt.timezone.utc)
        ts = parsed.timestamp()
        return int(round(ts * 1000)) if math.isfinite(ts) and ts > 0 else None
    except ValueError:
        return None


def _pick_gemini_group(groups):
    for group in groups:
        if not isinstance(group, dict):
            continue
        name = str(group.get('name') or '').lower()
        buckets = group.get('buckets') if isinstance(group.get('buckets'), list) else []
        if 'gemini' in name or any(isinstance(b, dict) and str(b.get('id') or '').lower().startswith('gemini') for b in buckets):
            return group
    return next((g for g in groups if isinstance(g, dict)), None)


def normalize_usage(payload, now=None):
    now = time.time() if now is None else now
    if not isinstance(payload, dict):
        raise QuotaUnavailable('Antigravity 暂未返回额度，将自动重试')
    status = payload.get('status')
    if status and str(status).upper() != 'SUCCESS':
        raise QuotaUnavailable('Antigravity 额度连接失败，将自动重试')
    groups = ((payload.get('command') or {}).get('data') or {}).get('groups')
    if not isinstance(groups, list) or not groups:
        raise QuotaUnavailable('Antigravity 暂未返回额度，将自动重试')
    group = _pick_gemini_group(groups)
    buckets = group.get('buckets') if isinstance(group, dict) and isinstance(group.get('buckets'), list) else []

    windows = []
    for bucket in buckets:
        if not isinstance(bucket, dict):
            continue
        remaining = bucket.get('remaining_fraction')
        if isinstance(remaining, bool) or not isinstance(remaining, (int, float)) or not math.isfinite(remaining) or not 0 <= remaining <= 1:
            continue
        used = round(min(100.0, max(0.0, (1.0 - float(remaining)) * 100.0)), 2)
        window = str(bucket.get('window') or '').lower()
        bucket_id = str(bucket.get('id') or '').lower()
        if window == '5h' or '5h' in bucket_id:
            win_id, minutes, label = 'session', 300, '5 小时额度'
        elif window == 'weekly' or 'weekly' in bucket_id:
            win_id, minutes, label = 'weekly', 10080, '每周额度'
        else:
            win_id, minutes, label = bucket_id or 'primary', None, str(bucket.get('name') or '账户额度')
        reset_ms = parse_iso_ms(bucket.get('reset_time'))
        starts_ms = (reset_ms - minutes * 60 * 1000) if (reset_ms and minutes) else None
        windows.append({
            'id': win_id,
            'known': True,
            'idle': False,
            'label': label,
            'percentUsed': used,
            'minutes': minutes,
            'startsAt': starts_ms,
            'resetsAt': reset_ms,
        })

    if not windows:
        raise QuotaUnavailable('Antigravity 暂未返回额度，将自动重试')

    order = {'session': 0, 'weekly': 1}
    windows.sort(key=lambda w: (order.get(w['id'], 2), w['minutes'] or 0))
    result = unavailable('')
    result.update(windows=windows, liveAt=now * 1000, live=True, liveProblem='')
    return result


def _parse_json_output(text):
    raw = (text or '').strip()
    if not raw:
        raise ValueError('empty')
    try:
        return json.loads(raw)
    except ValueError:
        start = raw.find('{')
        if start < 0:
            raise
        return json.loads(raw[start:])


def fetch_quota(binary=None, runner=subprocess.run, now=None):
    exe = binary or find_binary()
    if not exe:
        raise QuotaUnavailable('找不到 agy CLI，请先安装 Antigravity CLI')
    try:
        proc = runner(
            [exe, 'usage', '--json'],
            capture_output=True,
            text=True,
            stdin=subprocess.DEVNULL,
            timeout=25,
        )
    except subprocess.TimeoutExpired:
        raise QuotaUnavailable('Antigravity 额度查询超时，将自动重试') from None
    except OSError:
        raise QuotaUnavailable('找不到 agy CLI，请先安装 Antigravity CLI') from None

    combined = f'{proc.stdout or ""}\n{proc.stderr or ""}'.lower()
    if any(word in combined for word in ('please sign in', 'not signed in', 'sign in', 'unauthorized', 'login required')):
        if proc.returncode != 0 or '"status":"SUCCESS"' not in (proc.stdout or ''):
            raise QuotaUnavailable('Antigravity 登录已失效，请运行 agy login')

    if proc.returncode != 0:
        raise QuotaUnavailable('Antigravity 额度连接失败，将自动重试')

    try:
        payload = _parse_json_output(proc.stdout)
    except ValueError:
        raise QuotaUnavailable('Antigravity 额度连接失败，将自动重试') from None

    return normalize_usage(payload, now=now)


def load_cached(path=None):
    target = Path(path) if path is not None else Path.home() / 'Library/Application Support/Codex Meter/antigravity-usage.json'
    try:
        data = json.loads(target.read_text())
        if isinstance(data, dict) and isinstance(data.get('windows'), list):
            result = unavailable('正在连接 Antigravity')
            result.update(windows=data['windows'], liveAt=data.get('liveAt'), live=False)
            return result
    except (OSError, ValueError, TypeError):
        pass
    return unavailable('正在连接 Antigravity')


def save_cached(data, path=None):
    target = Path(path) if path is not None else Path.home() / 'Library/Application Support/Codex Meter/antigravity-usage.json'
    target.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
    os.chmod(target.parent, 0o700)
    clean = {
        'windows': data.get('windows') or [],
        'liveAt': data.get('liveAt'),
    }
    tmp = target.with_name(f'.{target.name}.{os.getpid()}.tmp')
    tmp.write_text(json.dumps(clean))
    os.chmod(tmp, 0o600)
    tmp.replace(target)
