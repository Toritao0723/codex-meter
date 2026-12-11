#!/bin/zsh
set -euo pipefail
cd "$(dirname "$0")"
python3 install-gemini-bridge.py
print '\nNext: Chrome → chrome://extensions → Developer mode → Load unpacked.'
print 'Select the gemini-extension folder printed above, then open https://gemini.google.com/usage.'
print 'Keep the Usage tab open, and enable Gemini App in Meter’s Services menu.'
read '?Press Return to close. '
