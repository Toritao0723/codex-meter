# Codex + Gemini Meter source

See the [main README](../README.md) for downloads, service selection and build instructions, and [Gemini setup](../GEMINI-SETUP.md) for the optional Chrome bridge.

```sh
python3 -m unittest discover -p 'test_*.py'
node --test test_*.cjs
zsh build.sh
```

`zsh package.sh` builds the macOS Apple Silicon app and writes a public ZIP plus SHA-256 checksum to `../downloads/v1.8.0/`. Only app resources, bridge source, the optional setup command and instructions enter the ZIP. Personal quota files, local settings, `.build`, old apps and credentials are excluded.

The meter's **Services** menu supports any combination of Codex, Gemini App, and Antigravity (`agy`). `bridge.py` receives `CODEX_METER_PROVIDERS` from the app to start only selected observers. `antigravity.py` runs read-only `agy usage --json` locally; `gemini.py` reads validated display snapshots; `gemini_host.py` is the narrowly scoped Native Messaging writer; `gemini-extension/` contains the readable browser extension source.

Tests cover Codex quota/task observation, Gemini numeric validation, stale/missing data, sanitized private snapshots, Chinese/English parsing, provider switching and the original pixel animation. A native selection check can be run by concatenating `SharedCompanion.swift` and `test_companion.swift` into a temporary Swift file and running it with the Swift interpreter.

Original character and upstream source attribution: [UPSTREAM.md](UPSTREAM.md).
