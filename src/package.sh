#!/bin/zsh
set -euo pipefail
cd "$(dirname "$0")"
zsh build.sh
BUILD_DIR="${CODEX_METER_BUILD_DIR:-/private/tmp/codex-meter-build}"
STAGE="$(mktemp -d "$BUILD_DIR/public-package.XXXXXX")"
mkdir -p ../downloads/v1.7.0
ditto --norsrc --noextattr "$BUILD_DIR/Codex Meter.app" "$STAGE/Codex Meter.app"
cp gemini.py gemini_host.py install-gemini-bridge.py 'Setup Gemini.command' "$STAGE/"
cp ../GEMINI-SETUP.md "$STAGE/README.md"
ditto --norsrc --noextattr gemini-extension "$STAGE/gemini-extension"
ditto -c -k --norsrc --noextattr "$STAGE" ../downloads/v1.7.0/Codex-Gemini-Meter-macOS-arm64.zip
cd ../downloads/v1.7.0
shasum -a 256 Codex-Gemini-Meter-macOS-arm64.zip > SHA256SUMS.txt
