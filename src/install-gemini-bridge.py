#!/usr/bin/env python3
"""Register the local native host after the user approves installing the extension."""
import json
from pathlib import Path
import shutil

source = Path(__file__).resolve().parent
state = Path.home() / 'Library/Application Support/Codex Meter'
state.mkdir(parents=True, exist_ok=True, mode=0o700)
extension = state / 'gemini-extension'
shutil.copytree(source / 'gemini-extension', extension, dirs_exist_ok=True)
host = state / 'gemini-host'
host.mkdir(exist_ok=True, mode=0o700)
for name in ('gemini.py', 'gemini_host.py'):
    shutil.copy2(source / name, host / name)
(host / 'gemini_host.py').chmod(0o700)
id = (extension / 'extension-id.txt').read_text().strip()
registration = Path.home() / 'Library/Application Support/Google/Chrome/NativeMessagingHosts'
registration.mkdir(parents=True, exist_ok=True)
manifest = registration / 'local.tori.gemini_meter.json'
manifest.write_text(json.dumps({'name':'local.tori.gemini_meter','description':'Read-only Gemini quota display bridge','path':str(host / 'gemini_host.py'),'type':'stdio','allowed_origins':['chrome-extension://' + id + '/']}, indent=2))
manifest.chmod(0o600)
print('Load unpacked extension from:', extension)
