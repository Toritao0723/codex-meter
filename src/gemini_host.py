#!/usr/bin/python3
"""Native Messaging host: whitelist quota fields and write one user-private snapshot."""
import json
import os
from pathlib import Path
import struct
import sys
import time
from gemini import normalize


def save(data):
    # Use host receipt time, never trust the sender's clock.
    data = {k: data.get(k) for k in ('session', 'weekly')}
    data['observedAt'] = time.time() * 1000
    result = normalize(data)
    clean = {'observedAt': result['liveAt']}
    for w in result['windows']:
        clean[w['id']] = {k: w[k] for k in ('percentUsed', 'resetsAt')}
    directory = Path.home() / 'Library/Application Support/Codex Meter'
    directory.mkdir(parents=True, exist_ok=True, mode=0o700)
    temp = directory / ('gemini-usage.%d.tmp' % os.getpid())
    try:
        fd = os.open(str(temp), os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
        with os.fdopen(fd, 'w') as f:
            json.dump(clean, f, allow_nan=False)
        temp.replace(directory / 'gemini-usage.json')
    finally:
        temp.unlink(missing_ok=True)


def main():
    header = sys.stdin.buffer.read(4)
    if len(header) != 4:
        return
    size = struct.unpack('<I', header)[0]
    if size > 4096:
        return
    try:
        save(json.loads(sys.stdin.buffer.read(size)))
        reply = b'{"ok":true}'
    except Exception:
        reply = b'{"ok":false}'
    sys.stdout.buffer.write(struct.pack('<I', len(reply)) + reply)
    sys.stdout.buffer.flush()


if __name__ == '__main__':
    main()
