#!/bin/zsh
set -euo pipefail
cd "$(dirname "$0")"
zsh build.sh
BUILD_DIR="${CODEX_METER_BUILD_DIR:-/private/tmp/codex-meter-build}"
STAGE="$(mktemp -d "$BUILD_DIR/public-package.XXXXXX")"
mkdir -p ../downloads/v1.8.0
ditto --norsrc --noextattr "$BUILD_DIR/Codex Meter.app" "$STAGE/Codex Meter.app"
cp gemini.py gemini_host.py antigravity.py install-gemini-bridge.py 'Setup Gemini.command' "$STAGE/"
cp ../GEMINI-SETUP.md "$STAGE/README.md"
# Copy contents rather than Finder provenance metadata, which may be protected
# on a fresh checkout. The extension contains regular files only.
python3 - "$STAGE/gemini-extension" <<'PY'
from pathlib import Path
import shutil
import sys

target = Path(sys.argv[1])
target.mkdir()
for source in Path('gemini-extension').iterdir():
    if source.is_file():
        shutil.copyfile(source, target / source.name)
PY
ditto -c -k --norsrc --noextattr "$STAGE" ../downloads/v1.8.0/Codex-Gemini-Meter-macOS-arm64.zip
cd ../downloads/v1.8.0
shasum -a 256 Codex-Gemini-Meter-macOS-arm64.zip > SHA256SUMS.txt
