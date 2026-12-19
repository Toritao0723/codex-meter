# Codex + Gemini + Antigravity Meter

A floating macOS pixel companion for **Codex**, **Gemini App**, **Antigravity (`agy`)**, or any combination. Choose your services, see remaining quota and reset times, and keep the crab on your desktop.

**[Download v1.8.0 for Apple Silicon](downloads/v1.8.0/Codex-Gemini-Meter-macOS-arm64.zip)** · **[中文 / English setup](GEMINI-SETUP.md)** · [SHA-256](downloads/v1.8.0/SHA256SUMS.txt)

### Christmas celebration / 圣诞特别版

![A close-up of the cosmic Christmas tree and crab celebration](media/christmas-celebration.gif)

Full panel with demo data / 完整面板示意（演示数据）：

<img src="media/christmas-panel.png" alt="Codex Meter's Christmas celebration with an orbiting solar-system tree and a crab throwing colorful confetti" width="352">

When a Codex response turn finishes, planets orbit a starry Christmas tree over a Tori Patterns cosmic character landscape as the crab jumps and cheers amid confetti and fireworks. The celebration lasts longer and appears in all three panel sizes; macOS Reduce Motion keeps it still. The animation is drawn locally: it makes no model calls and uses no Codex or Gemini tokens, though drawing uses some CPU/GPU and battery. Gemini App quota viewing does not detect Gemini task completion.

Codex 本轮回复完成时，小螃蟹会在星际圣诞树旁跳跃欢呼，伴随撒花和烟花。树顶是太阳，行星沿树身轨道旋转；完整、紧凑和小螃蟹模式都能看到。开启 macOS「减少动态效果」时显示静态画面。动画在本机绘制，不调用模型、不消耗 Codex 或 Gemini token；绘制时仍会使用一些电脑的处理资源和电量。Gemini App 模式显示用量，不检测 Gemini 任务完成状态。

![Seven scenes, one companion](scene-overview.png)

## Choose what you use

Right-click the meter → **显示服务 / Services**:

| Selection | What you need | What the meter shows |
| --- | --- | --- |
| Codex only (default) | Your own signed-in Codex desktop app or supported bundled CLI | Live account quota, resets and local task activity |
| Gemini App | Your own signed-in Gemini Pro/Ultra Usage page + optional Chrome bridge | Current and weekly Gemini App allowance |
| Antigravity | Signed-in Antigravity CLI (`agy login`) — no Chrome extension required | 5-hour and weekly Antigravity Gemini model allowance (`agy usage --json`) |
| Multiple services | Any combination above | Click **Codex ⇄ / Gemini ⇄ / AGY ⇄** to cycle; quotas are never added together |

At least one service stays enabled. Turning Codex off stops Codex quota requests and local task observation. Gemini App and Antigravity modes display quota only and do not infer chat/task activity. Each person configures their own account locally; nothing is shared with the repository author.

只用 Codex 无须安装浏览器扩展；使用 Antigravity 只需本地安装并登录 `agy` CLI（无需浏览器扩展）；只用 Gemini App 或 Antigravity 也无需安装 Codex。右键选择“显示服务”；同时启用多项时，点击额度旁的名称切换。

## Install

macOS 13+, Apple Silicon, and Apple Command Line Tools / system Python 3 are required. Intel is not verified. The download uses local ad-hoc signing and is not Apple-notarized; if macOS cannot open it, build from the source below rather than disabling system security settings.

1. Unzip the download and copy **Codex Meter.app** to `~/Applications`.
2. Open the app. Codex is the default service.
3. For Gemini, follow **[Gemini setup](GEMINI-SETUP.md)** and enable **Gemini App** in the right-click Services menu. The download includes **Setup Gemini.command** and the browser bridge source.

Settings, window position, dark/light theme, Chinese/English controls, three display sizes and the original pixel scenes are preserved. The desktop artwork is based on [Bon Yeung's Claude Meter](UPSTREAM.md); this version no longer connects to Claude Meter. [The separate Claude project](https://github.com/Toritao0723/claude-meter) remains available.

## How Gemini sync works

The Chrome extension reads only percentages and reset times rendered on [Gemini's official Usage page](https://gemini.google.com/usage). It passes those display fields to a local native host on the same Mac. Keep this tab open in Chrome; it reloads every minute. After three minutes without a fresh snapshot, Meter marks the cached quota **Not live**.

This is **Gemini App subscription compute allowance**, not a remaining-token count, Gemini API quota or Antigravity quota. No Antigravity installation, API key, copied cookies or OAuth-token export is needed. The bridge supports the default Google account (`/usage` or `/u/0/usage`); choose the intended account in the browser. Gemini may change its page layout, so future parser updates may be needed. Unsupported reset formats show an unknown countdown.

No chats, account identifiers or credentials are sent to the native host. No quota data is uploaded to GitHub or an author-operated server. The extension uses only Gemini website access, Native Messaging and a one-minute alarm. Uninstall and troubleshooting are documented in the setup guide.

## Build and checks

```sh
git clone https://github.com/Toritao0723/codex-meter.git
cd codex-meter/src
python3 -m unittest discover -p 'test_*.py'
node --test test_*.cjs
zsh build.sh
```

Output: `/private/tmp/codex-meter-build/Codex Meter.app`. Quit the old meter and copy the app into `~/Applications`; your local settings remain. `zsh package.sh` creates the public app and optional Gemini setup bundle with checksums, without user caches or credentials.

Codex and Gemini access only their own local sources. Provider coordination uses private files under `~/Library/Application Support/Tori Meter/companion-v2/`, independent of Claude Meter. The Gemini display cache and browser bridge live under `~/Library/Application Support/Codex Meter/`.

Source attribution is retained in [UPSTREAM.md](UPSTREAM.md) and [src/UPSTREAM.md](src/UPSTREAM.md). This update does not add or change upstream licensing terms. This is an independent project, not affiliated with OpenAI, Google or Anthropic.

## Earlier versions

Older downloads below do not include Gemini or the Services selector.

### Earlier downloads

## Codex Meter v1.5.2 — download / restore

- [macOS Apple Silicon app](Codex-Meter-v1.5.2-macOS-arm64.zip) — the installed app snapshot.
- [Complete source, app and artwork backup](Codex-Meter-v1.5.2-complete-backup.zip) — original folder structure, build scripts, tests, source credits and all previews.
- [Git history bundle](Codex-Meter-v1.5.2-backup.bundle) — all local commits, branches and the `v1.5.2` tag; source commit `de97283f2f120a075fd085eeb87eb64ba035ebe1`.
- [Version manifest](v1.5.2-manifest.json) · [SHA-256 checksums](SHA256SUMS-v1.5.2.txt) · [Full usage notes](SOURCE-README-v1.5.2.md).

The historical archive and bundle have separate histories. Current buildable source now lives in `src/`; the archives below are retained for rollback.

### Existing Mac installation

Quit Codex Meter, unzip the app archive, and place `Codex Meter.app` in `~/Applications/`. Open it after signing in to the official Codex app on that Mac. macOS 13+, Apple Silicon and Apple Command Line Tools / Python 3 are required. The app uses local ad-hoc signing and is not Apple-notarized; new machines may need to build it locally. Intel is not verified.

### Build from source

Unzip the complete backup and enter `Codex-Meter-v1.5.2`. Install Apple Command Line Tools if needed, then run:

```sh
xcode-select --install  # only if Command Line Tools are not already installed
python3 -m unittest -v test_bridge.py
./build.sh
mkdir -p "$HOME/Applications"
ditto --norsrc --noextattr "/private/tmp/codex-meter-build/Codex Meter.app" "$HOME/Applications/Codex Meter.app"
open "$HOME/Applications/Codex Meter.app"
```

JavaScript checks, if Node.js is installed: `node --test test_task_nav.cjs test_pet.cjs test_language.cjs`.

Restore the Git repository using:

```sh
git clone Codex-Meter-v1.5.2-backup.bundle codex-meter-source
cd codex-meter-source
git checkout v1.5.2
```

## New in v1.5.2

White `codex` identity in all sizes, aligned compact-panel labels, improved artwork spacing, and a persistent Chinese / English panel toggle beside Refresh in the full panel. Native menus and notifications remain Chinese. The scene artwork previews below were created for v1.5.1 and remain unchanged.

Previous v1.5.1 archives and checksums are retained.

## Seven matching scenes in v1.5.2

| Deep work | Cooking ideas | In the flow |
|---|---|---|
| ![Typing in a forest](scene-typing.png) | ![Cooking in warm hills](scene-cooking.png) | ![Tennis on green slopes](scene-tennis.png) |

| A new perspective | Above the clouds | Take your time |
|---|---|---|
| ![Photography in the dunes](scene-photo.png) | ![Flying through character mountains](scene-flight.png) | ![Waiting at a moonlit lake](scene-music.png) |

[![Celebrate a finished turn](scene-done.png)](scene-done.png)

All eight PNGs are 1280 × 720. They contain artwork only, with no personal task titles or account usage. [Video outline and Chinese / English X post drafts](LAUNCH-DRAFT.md) are ready for the next editing session.

## What the Codex version does today

- Reads real Codex account quota windows and reset times; quota percentage is not an API balance or a remaining-token count.
- Shows one selected task at a time, with arrows for navigation and reply-needed prompts.
- Five working activities, music while waiting, confetti when a turn finishes.
- Full, compact and pet-only modes; native macOS glass with light / dark appearance.
- Reads local state and the official read-only quota endpoint. Monitoring and cached scenery do not call a model.

Completion means the current response turn ended, not that the whole project is finished. Permission approval popups cannot all be detected reliably. Only recent, unarchived tasks with local logs on this Mac are covered. The Codex app monitors Codex; the separate [Claude app has its own public repository](https://github.com/Toritao0723/claude-meter).

## Credits and earlier backup

Based on [Bon Yeung’s Claude-Meter](https://github.com/bonyuiux/Claude-Meter). Original UI and pixel character © 2026 Bon Yeung; original documentation and attribution remain in [UPSTREAM.md](UPSTREAM.md) and source comments. Character landscapes adapt [Tori Patterns Photo Lab](https://patterns.toritao.com/#/photo), with visual inspiration from [Claude FM](https://www.youtube.com/watch?v=tRsQsTMvPNg). Unofficial, not an OpenAI or Anthropic product.

The [v1.3.0 complete backup](Codex-Meter-v1.3.0-complete-backup.zip), [app](Codex-Meter-v1.3.0-macOS-arm64.zip) and [bundle](Codex-Meter-v1.3.0-backup.bundle) remain available. Backups exclude API keys, login credentials, task logs, usage caches and personal app preferences.
