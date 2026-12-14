# Gemini App → Codex Meter: setup / 配置

Choose **Codex**, **Gemini App**, or both from the meter's right-click **显示服务 / Services** menu. New installations start with Codex only. The last enabled service cannot be switched off. Gemini-only mode does not query Codex or observe Codex tasks.

右键 Meter → **显示服务**，选择只显示 Codex、只显示 Gemini，或同时显示。Gemini 使用你自己的 Google 账号，其他用户的配置和数据不会带进来。

## Requirements / 需要什么

- macOS 13+, Apple Silicon, system Python 3 / Apple Command Line Tools.
- Google Chrome signed into your own Gemini account.
- The official [Gemini Usage page](https://gemini.google.com/usage) must show current and weekly allowance. Account/plan availability is determined by Google.
- No Antigravity, Gemini API key, copied cookies or exported login token.

The displayed allowance belongs to **Gemini App Pro/Ultra**, not Gemini API or Antigravity. It is a remaining percentage of compute allowance, not a raw remaining-token balance.

## Install the optional bridge / 安装可选连接

1. Download and unzip the [current app bundle](https://github.com/Toritao0723/codex-meter/raw/refs/heads/main/downloads/v1.7.3/Codex-Gemini-Meter-macOS-arm64.zip). Copy **Codex Meter.app** to `~/Applications` and open it.
2. In the unzipped folder, double-click **Setup Gemini.command**. Read the output; this installs a local Native Messaging host and copies the extension to your own Library folder. If running from a source checkout, use `python3 src/install-gemini-bridge.py` instead.
3. In Chrome, enter `chrome://extensions` in the address bar. Enable **Developer mode**, click **Load unpacked**, and select:

   ```text
   ~/Library/Application Support/Codex Meter/gemini-extension
   ```

   In the macOS folder picker, press **⌘⇧G**, paste this path, press Return, then **Select**. Select the folder itself, not `manifest.json`.
4. Open [Gemini Usage](https://gemini.google.com/usage) in your intended account, and press **⌘R**. Leave this tab open.
5. Right-click the meter → **显示服务 / Services** → enable **Gemini App**. If both services are enabled, click **Codex ⇄** to switch to **Gemini ⇄**.

中文操作：解压下载包 → 运行 **Setup Gemini.command** → Chrome 扩展页开启开发者模式 →“加载已解压的扩展程序”→ 选上面的文件夹 → 打开并刷新 Gemini 用量页 → 在 Meter 中启用 Gemini。

Do not use **Pack extension**. The extension is installed locally, not published in the Chrome Web Store. Review its source and grant its permissions only if you want this connection. If your Mac cannot open the ad-hoc signed app, build from source; this guide does not require disabling macOS security protections.

## Updates and privacy / 更新与隐私

The extension reads only **used percentages and reset times** from quota sections on the Usage page. It sends these display values to a native host on the same Mac. The host validates numbers, discards unrelated fields and writes a private local snapshot with mode `0600`.

- It does not read chats, cookies, passwords or OAuth tokens.
- It does not upload data to GitHub, the author or any other website.
- Permissions: Gemini website access, Native Messaging, and alarms. Scripts only process `/usage` and `/u/0/usage`; other Gemini routes are ignored.
- It refreshes one open Usage tab every minute. Keep only the intended account's Usage tab open. Secondary `/u/1/...` accounts are not supported, to avoid mixing accounts.
- Meter rereads the local snapshot every two seconds. Without a fresh snapshot for three minutes, the old number is marked **Not live / 待同步**.
- Switching Gemini off in Meter hides it and stops Meter reading the snapshot. To stop browser refreshes too, close the Usage tab or disable/remove the extension.
- Supported percentage labels: Chinese and English. Chinese date/time and English time-only or simple relative reset formats are parsed; unsupported formats show an unknown countdown.

This is a webpage display adapter, not an official Google quota API. If Google changes the layout, the parser may need an update. Missing data is never displayed as 100% remaining.

## Troubleshooting / 排错

**No Gemini option?** Check you installed v1.7.0 or later, then use the right-click Services menu.

**Shows `--` or Disconnected?** Confirm the extension is enabled, run Setup Gemini again if needed, then refresh the signed-in Usage page. After reloading the extension, also reload the Usage page. Check the extension's toolbar title: `connected` means the native host accepted the latest snapshot. Other account routes or missing quota sections cannot be synced.

**Shows Not live?** Keep the Usage tab and Chrome open. Check that the Usage page actually loaded and was not signed out or suspended. Cached data is not fresh just because a tab is open.

**Codex not installed?** Enable Gemini first, then disable Codex. Codex is optional in Gemini-only mode.

**Usage differs from the Gemini API dashboard?** They are separate quota systems. This version reads Gemini App Usage only.

## Remove / 卸载

Remove **Gemini → Codex Meter** from Chrome's Extensions page. Turn Gemini off in Meter's Services menu. To remove only bridge files, delete these exact items in your own user account:

```text
~/Library/Application Support/Google/Chrome/NativeMessagingHosts/local.tori.gemini_meter.json
~/Library/Application Support/Codex Meter/gemini-extension/
~/Library/Application Support/Codex Meter/gemini-host/
~/Library/Application Support/Codex Meter/gemini-usage.json
```

Other Codex Meter data and Codex/Gemini account logins are unaffected. The original Claude project and its data are also unaffected.
