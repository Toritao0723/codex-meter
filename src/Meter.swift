// Codex adaptation of Claude Meter. Original UI © 2026 Bon Yeung.
import Cocoa
import WebKit
import ServiceManagement
import UserNotifications

let prefs = UserDefaults.standard

final class DragWebView: WKWebView {
    var dragAllowed = true
    var onMoved: (() -> Void)?
    var onRightClick: ((NSEvent) -> Void)?
    private var startMouse = NSPoint.zero, startOrigin = NSPoint.zero, moved = false

    override func acceptsFirstMouse(for event: NSEvent?) -> Bool { true }

    override func mouseDown(with e: NSEvent) {
        startMouse = NSEvent.mouseLocation
        startOrigin = window?.frame.origin ?? .zero
        moved = false
        dragAllowed = true
        super.mouseDown(with: e)
    }

    override func mouseDragged(with e: NSEvent) {
        let p = NSEvent.mouseLocation
        let dx = p.x - startMouse.x, dy = p.y - startMouse.y
        if dragAllowed && (moved || abs(dx) + abs(dy) > 3) {
            moved = true
            window?.setFrameOrigin(NSPoint(x: startOrigin.x + dx, y: startOrigin.y + dy))
        } else {
            super.mouseDragged(with: e)
        }
    }

    override func mouseUp(with e: NSEvent) {
        super.mouseUp(with: e)
        if moved { onMoved?() }
    }

    override func rightMouseDown(with e: NSEvent) { onRightClick?(e) }
}

final class AppDelegate: NSObject, NSApplicationDelegate, WKScriptMessageHandler, WKNavigationDelegate, UNUserNotificationCenterDelegate {
    var companion: SharedCompanion!
    var sharingWindow = false
    var panel: NSPanel!
    var web: DragWebView!
    var helper: Process?
    var input: Pipe?
    var output: Pipe?
    var timer: Timer?
    var lastPayload: [String: Any] = [:]
    var lastReceived = Date.distantPast
    var seenEvents = Set<String>()
    var celebrations: [[String: Any]] = []
    var activeCelebration: [String: Any]?
    var celebrateUntil = Date.distantPast
    var activityKey = ""
    var taskNav: [String: Any] = [:]
    var activityState = "idle"
    var sceneOffset = 0
    var theme: String {
        get { prefs.string(forKey: "theme") ?? "auto" }
        set { prefs.set(newValue, forKey: "theme"); push() }
    }
    var language: String {
        get { prefs.string(forKey: "language") ?? "zh" }
        set { prefs.set(newValue == "en" ? "en" : "zh", forKey: "language"); push() }
    }
    var mini: Bool {
        get { prefs.object(forKey: "mini") == nil || prefs.bool(forKey: "mini") }
        set { prefs.set(newValue, forKey: "mini"); push() }
    }
    var minimized: Bool {
        get { prefs.bool(forKey: "minimized") }
        set { prefs.set(newValue, forKey: "minimized"); push() }
    }
    var enabledProviders: [String] {
        let stored = prefs.stringArray(forKey: "enabledProviders")
        var defaults = ["codex"]
        let fm = FileManager.default
        if fm.fileExists(atPath: NSHomeDirectory() + "/Library/Application Support/Codex Meter/gemini-usage.json") {
            defaults.append("gemini")
        }
        let hasAgy = [NSHomeDirectory() + "/.local/bin/agy", "/opt/homebrew/bin/agy", "/usr/local/bin/agy"]
            .contains { fm.isExecutableFile(atPath: $0) }
            || fm.fileExists(atPath: NSHomeDirectory() + "/Library/Application Support/Codex Meter/antigravity-usage.json")
        if hasAgy { defaults.append("antigravity") }
        let enabled = (stored ?? defaults).filter { ["codex", "gemini", "antigravity"].contains($0) }
        return enabled.isEmpty ? ["codex"] : enabled
    }
    var notifications: Bool { prefs.object(forKey: "notifications") == nil || prefs.bool(forKey: "notifications") }

    func applicationDidFinishLaunching(_ notification: Notification) {
        let existing = NSRunningApplication.runningApplications(withBundleIdentifier: Bundle.main.bundleIdentifier ?? "local.tori.codex-meter")
        if existing.contains(where: { $0.processIdentifier != ProcessInfo.processInfo.processIdentifier }) { NSApp.terminate(nil); return }
        let config = WKWebViewConfiguration()
        config.userContentController.add(self, name: "meter")
        web = DragWebView(frame: NSRect(x: 0, y: 0, width: 360, height: 400), configuration: config)
        web.setValue(false, forKey: "drawsBackground")
        web.navigationDelegate = self
        web.onMoved = { [weak self] in self?.savePosition() }
        web.onRightClick = { [weak self] event in self?.showMenu(event) }
        panel = makePanel(size: NSSize(width: 360, height: 400))
        installGlass(in: panel, behind: web, cornerRadius: 22)
        let visible = NSScreen.main?.visibleFrame ?? NSRect(x: 0, y: 0, width: 1440, height: 900)
        let x = prefs.object(forKey: "x") == nil ? visible.maxX - 390 : prefs.double(forKey: "x")
        let y = prefs.object(forKey: "top") == nil ? visible.maxY - 30 : prefs.double(forKey: "top")
        panel.setFrameTopLeftPoint(NSPoint(x: min(max(x, visible.minX), visible.maxX - 360), y: min(max(y, visible.minY + 400), visible.maxY)))
        applyAppearance()
        let resources = Bundle.main.resourceURL!.appendingPathComponent("ui")
        web.loadFileURL(resources.appendingPathComponent("index.html"), allowingReadAccessTo: resources)
        companion = SharedCompanion(provider: "codex")
        companion.selected = prefs.string(forKey: "selectedProvider") ?? enabledProviders[0]
        push()
        UNUserNotificationCenter.current().delegate = self
        if notifications { requestNotifications() }
        startHelper()
        NSWorkspace.shared.notificationCenter.addObserver(self, selector: #selector(refreshNow), name: NSWorkspace.didWakeNotification, object: nil)
        timer = Timer.scheduledTimer(withTimeInterval: 1, repeats: true) { [weak self] _ in
            guard let self else { return }
            self.updateActivity(); self.push()
            if self.helper?.isRunning != true { self.startHelper() }
            if Date().timeIntervalSince(self.lastReceived) > 10 { self.lastPayload["live"] = false; self.lastPayload["taskProblem"] = "连接中，任务状态暂不可用"; self.push() }
        }
    }

    func makePanel(size: NSSize) -> NSPanel {
        let panel = NSPanel(contentRect: NSRect(origin: .zero, size: size), styleMask: [.borderless, .nonactivatingPanel], backing: .buffered, defer: false)
        panel.isFloatingPanel = true
        panel.level = .floating
        panel.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary]
        panel.backgroundColor = .clear
        panel.isOpaque = false
        panel.hasShadow = true
        panel.hidesOnDeactivate = false
        panel.becomesKeyOnlyIfNeeded = true
        return panel
    }

    // Native material blurs the desktop behind the window, including other apps.
    // The web content stays transparent and supplies only the text and pixel art.
    func installGlass(in panel: NSPanel, behind content: WKWebView, cornerRadius: CGFloat) {
        let container = NSView(frame: NSRect(origin: .zero, size: panel.frame.size))
        container.wantsLayer = true
        container.layer?.cornerRadius = cornerRadius
        container.layer?.masksToBounds = true
        let glass = NSVisualEffectView(frame: container.bounds)
        glass.material = .popover
        glass.blendingMode = .behindWindow
        glass.state = .active
        glass.autoresizingMask = [.width, .height]
        content.frame = container.bounds
        content.autoresizingMask = [.width, .height]
        container.addSubview(glass)
        container.addSubview(content)
        panel.contentView = container
    }

    func applyAppearance() {
        let appearance: NSAppearance? = theme == "dark" ? NSAppearance(named: .darkAqua)
            : theme == "light" ? NSAppearance(named: .aqua) : nil
        panel?.appearance = appearance
    }

    func startHelper() {
        if helper?.isRunning == true { return }
        let process = Process(), inp = Pipe(), out = Pipe()
        process.executableURL = URL(fileURLWithPath: "/usr/bin/python3")
        process.arguments = ["-u", Bundle.main.resourceURL!.appendingPathComponent("bridge.py").path]
        process.standardInput = inp
        process.standardOutput = out
        process.standardError = FileHandle.nullDevice
        var environment = ProcessInfo.processInfo.environment
        environment["PYTHONDONTWRITEBYTECODE"] = "1"
        environment["CODEX_METER_PROVIDERS"] = enabledProviders.joined(separator: ",")
        process.environment = environment
        do { try process.run() } catch { lastPayload["liveProblem"] = "无法启动本地监控"; push(); return }
        helper = process; input = inp; output = out
        DispatchQueue.global(qos: .utility).async { [weak self] in
            var buffer = Data()
            while true {
                let data = out.fileHandleForReading.availableData
                if data.isEmpty { break }
                buffer.append(data)
                while let end = buffer.firstIndex(of: 10) {
                    let line = Data(buffer[..<end])
                    buffer.removeSubrange(...end)
                    guard let value = try? JSONSerialization.jsonObject(with: line) as? [String: Any] else { continue }
                    DispatchQueue.main.async {
                        guard self?.helper === process else { return }
                        self?.receive(value)
                    }
                }
            }
        }
    }

    func receive(_ payload: [String: Any]) {
        lastReceived = Date()
        lastPayload = payload
        for event in payload["events"] as? [[String: Any]] ?? [] {
            guard let key = event["key"] as? String, !seenEvents.contains(key) else { continue }
            seenEvents.insert(key)
            let state = event["state"] as? String ?? "done"
            if state != "waiting" { celebrations.append(event) }
            notify(title: state == "waiting" ? "Codex 需要你回复" : state == "done" ? "Codex 本轮已完成" : state == "error" ? "Codex 任务出错" : "Codex 任务已中断", body: event["label"] as? String ?? "Codex", id: key)
        }
        if (payload["live"] as? Bool) == true {
            for window in payload["windows"] as? [[String: Any]] ?? [] {
                guard let used = window["percentUsed"] as? Double, let reset = window["resetsAt"] as? Double else { continue }
                let bucket = Int(reset / 60000)
                let threshold = used >= 100 ? 100 : used >= 90 ? 90 : used >= 80 ? 80 : 0
                guard threshold > 0 else { continue }
                let key = "alert.\(window["id"] as? String ?? "primary").\(bucket)"
                if prefs.integer(forKey: key) < threshold {
                    prefs.set(threshold, forKey: key)
                    let label = "\(window["label"] as? String ?? "额度")已用 \(Int(used))%，剩余 \(max(0, 100 - Int(used)))%"
                    celebrations.append(["state": "warning", "label": label])
                    notify(title: "Codex 用量提醒", body: label, id: key + ".\(threshold)")
                }
            }
        }
        updateActivity(); push()
    }

    func push() {
        applyAppearance()
        var payload = lastPayload
        payload["language"] = language; payload["theme"] = theme; payload["mini"] = mini; payload["minimized"] = minimized
        payload["taskNav"] = taskNav
        payload["activity"] = ["state": activityState]
        payload["sceneOffset"] = sceneOffset
        guard let companion else { return }
        let gemini = payload.removeValue(forKey: "gemini") as? [String: Any] ?? [:]
        let antigravity = payload.removeValue(forKey: "antigravity") as? [String: Any] ?? [:]
        let frame = companion.tick(payload, localPayloads: ["gemini": gemini, "antigravity": antigravity], enabledProviders: enabledProviders)
        if !frame.ownsWindow { panel.orderOut(nil); return }
        if !panel.isVisible { panel.orderFrontRegardless() }
        payload = frame.payload
        // Window size and language belong to the single visible window, not the selected account.
        if frame.providers.count > 1 && !sharingWindow { prefs.set(true, forKey: "mini") }
        sharingWindow = frame.providers.count > 1
        payload["theme"] = theme; payload["mini"] = mini
        payload["minimized"] = minimized
        payload["language"] = language; payload["lang"] = language
        payload["sceneOffset"] = sceneOffset
        guard let data = try? JSONSerialization.data(withJSONObject: payload), let json = String(data: data, encoding: .utf8) else { return }
        web.evaluateJavaScript("window.meter && window.meter.update(\(json))")
    }

    func updateActivity() {
        if Date() > celebrateUntil {
            activeCelebration = nil
            if !celebrations.isEmpty {
                let event = celebrations.removeFirst()
                activeCelebration = event
                // Completed turns have a longer scene; other alert types keep their existing duration.
                let duration: TimeInterval = (event["state"] as? String) == "done" ? 18 : 8
                celebrateUntil = Date().addingTimeInterval(duration)
            }
        }
        let tasks = Date().timeIntervalSince(lastReceived) < 10 ? lastPayload["tasks"] as? [[String: Any]] ?? [] : []
        let active = tasks.filter { ["working", "waiting"].contains($0["state"] as? String ?? "") }.sorted {
            let leftWaiting = $0["attention"] as? String != nil || $0["state"] as? String == "waiting"
            let rightWaiting = $1["attention"] as? String != nil || $1["state"] as? String == "waiting"
            if leftWaiting != rightWaiting { return leftWaiting }
            return ($0["id"] as? String ?? "") < ($1["id"] as? String ?? "")
        }
        let waiting = active.filter { $0["attention"] as? String != nil || $0["state"] as? String == "waiting" }
        let state = !waiting.isEmpty ? "waiting" : activeCelebration?["state"] as? String ?? (active.isEmpty ? "idle" : "working")
        var items: [[String: Any]] = active.map { task in
            var item: [String: Any] = ["id": task["id"] as? String ?? "", "title": task["title"] as? String ?? "Codex 任务", "state": task["state"] as? String ?? "unknown"]
            if let attention = task["attention"] as? String { item["attention"] = attention }
            return item
        }
        if let event = activeCelebration, !items.contains(where: { ($0["id"] as? String) == (event["threadId"] as? String) }) {
            items.append(["id": event["threadId"] as? String ?? "", "title": event["label"] as? String ?? "Codex", "state": event["state"] as? String ?? "done"])
        }
        let heading = !waiting.isEmpty ? "需要你回复 · \(waiting.count) 个任务" : !active.isEmpty ? "\(active.count) 个任务进行中" : state == "done" ? "任务本轮完成" : state == "warning" ? "额度提醒" : "任务提醒"
        let data: [String: Any] = ["state":state, "heading":heading, "items":items]
        guard let encoded = try? JSONSerialization.data(withJSONObject: data, options: [.sortedKeys]), let json = String(data: encoded, encoding: .utf8), json != activityKey else { return }
        activityKey = json
        activityState = state
        taskNav = data
        push()
    }

    func webView(_ view: WKWebView, didFinish navigation: WKNavigation!) { push(); activityKey = ""; updateActivity() }
    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let body = message.body as? [String: Any] else { return }
        handleMessage(body)
    }
    func handleMessage(_ body: [String: Any], forwarded: Bool = false) {
        guard let type = body["type"] as? String else { return }
        if companion?.selected != "codex", type == "openTask" { return }
        switch type {
        case "provider":
            if let value = body["value"] as? String, enabledProviders.contains(value) { companion?.selected = value; prefs.set(value, forKey: "selectedProvider"); push() }
        case "nodrag": web.dragAllowed = false
        case "sync":
            if companion?.selected == "gemini", let url = URL(string: "https://gemini.google.com/usage") { NSWorkspace.shared.open(url) }
            refreshLocal()
        case "language": language = body["value"] as? String ?? "zh"
        case "mini":
            prefs.set(false, forKey: "minimized")
            mini = body["value"] as? Bool ?? false
        case "minimized": minimized = body["value"] as? Bool ?? false
        case "petScene":
            sceneOffset = max(0, body["offset"] as? Int ?? 0)
            push()
        case "openTask":
            if let id = body["id"] as? String, UUID(uuidString: id) != nil, let url = URL(string: "codex://threads/\(id)") { NSWorkspace.shared.open(url) }
        case "size":
            guard let width = body["w"] as? Double, let height = body["h"] as? Double else { return }
            let old = panel.frame, visible = (panel.screen ?? NSScreen.main)?.visibleFrame ?? panel.frame
            let w = min(max(width, 120), visible.width), h = min(max(height, 60), visible.height)
            var frame = NSRect(x: old.midX > visible.midX ? old.maxX - w : old.minX, y: old.midY < visible.midY ? old.minY : old.maxY - h, width: w, height: h)
            frame.origin.x = min(max(frame.minX, visible.minX), visible.maxX - w)
            frame.origin.y = min(max(frame.minY, visible.minY), visible.maxY - h)
            panel.setFrame(frame, display: true); savePosition()
        default: break
        }
    }

    func savePosition() { prefs.set(panel.frame.minX, forKey: "x"); prefs.set(panel.frame.maxY, forKey: "top") }
    func item(_ title: String, _ action: Selector) -> NSMenuItem { let i = NSMenuItem(title: title, action: action, keyEquivalent: ""); i.target = self; return i }
    func showMenu(_ event: NSEvent) {
        let menu = NSMenu()
        let services = NSMenuItem(title: language == "en" ? "Services" : "显示服务", action: nil, keyEquivalent: "")
        let choices = NSMenu()
        for (title, key) in [("Codex", "codex"), ("Gemini App", "gemini"), ("Antigravity", "antigravity")] {
            let choice = item(title, #selector(toggleProvider(_:)))
            choice.representedObject = key
            choice.state = enabledProviders.contains(key) ? .on : .off
            choice.isEnabled = enabledProviders.count > 1 || !enabledProviders.contains(key)
            choices.addItem(choice)
        }
        services.submenu = choices
        menu.addItem(services)
        menu.addItem(item(language == "en" ? "Gemini setup guide…" : "Gemini 配置指南…", #selector(openGeminiGuide)))
        menu.addItem(.separator())
        menu.addItem(item("立即刷新额度", #selector(refreshNow)))
        let notify = item("任务完成与额度通知", #selector(toggleNotifications)); notify.state = notifications ? .on : .off; menu.addItem(notify)
        menu.addItem(item("测试提醒", #selector(testNotification)))
        let login = item("登录 Mac 时自动启动", #selector(toggleLogin)); login.state = SMAppService.mainApp.status == .enabled ? .on : .off; menu.addItem(login)
        menu.addItem(.separator())
        for (title, key) in [("深色", "dark"), ("浅色", "light"), ("跟随系统", "auto")] { let i = item(title, #selector(pickTheme(_:))); i.representedObject = key; i.state = theme == key ? .on : .off; menu.addItem(i) }
        let size = item("迷你模式", #selector(toggleMini)); size.state = mini ? .on : .off; menu.addItem(size)
        menu.addItem(item(minimized ? "恢复面板" : "最小化（仅小螃蟹）", #selector(toggleMinimized)))
        menu.addItem(.separator())
        menu.addItem(item("关于 Codex Meter", #selector(about)))
        menu.addItem(item("退出 Codex Meter", #selector(quit)))
        NSMenu.popUpContextMenu(menu, with: event, for: web)
    }
    @objc func toggleProvider(_ item: NSMenuItem) {
        guard let key = item.representedObject as? String else { return }
        var enabled = enabledProviders
        if enabled.contains(key) { if enabled.count > 1 { enabled.removeAll { $0 == key } } }
        else { enabled.append(key) }
        prefs.set(enabled, forKey: "enabledProviders")
        try? input?.fileHandleForWriting.close()
        helper?.terminate(); helper = nil
        lastPayload = [:]; taskNav = [:]; activityState = "idle"
        activeCelebration = nil; celebrations.removeAll()
        startHelper(); push()
    }
    @objc func openGeminiGuide() {
        if let url = URL(string: "https://github.com/Toritao0723/codex-meter/blob/main/GEMINI-SETUP.md") { NSWorkspace.shared.open(url) }
    }
    @objc func refreshNow() {
        refreshLocal()
    }
    func refreshLocal() {
        startHelper()
        if let input { try? input.fileHandleForWriting.write(contentsOf: Data("refresh\n".utf8)) }
    }
    @objc func pickTheme(_ item: NSMenuItem) { theme = item.representedObject as? String ?? "dark" }
    @objc func toggleMini() { prefs.set(false, forKey: "minimized"); mini.toggle() }
    @objc func toggleMinimized() { minimized.toggle() }
    @objc func quit() { NSApp.terminate(nil) }
    @objc func toggleNotifications() { prefs.set(!notifications, forKey: "notifications"); if notifications { requestNotifications() } }
    @objc func testNotification() {
        celebrations.append(["state": "done", "label": "测试提醒 · 小螃蟹已准备好"])
        notify(title: "Codex Meter 测试提醒", body: "小螃蟹已准备好。任务本轮完成时会这样提醒你。", id: "codex-meter-test")
        updateActivity()
    }
    func requestNotifications() {
        UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound]) { granted, error in
            prefs.set(granted, forKey: "notificationPermissionGranted")
            prefs.set(error?.localizedDescription ?? "", forKey: "notificationPermissionError")
        }
    }
    func notify(title: String, body: String, id: String) {
        guard notifications else { return }
        let content = UNMutableNotificationContent(); content.title = title; content.body = body; content.sound = .default
        UNUserNotificationCenter.current().add(UNNotificationRequest(identifier: id, content: content, trigger: nil)) { error in
            prefs.set(error?.localizedDescription ?? "submitted", forKey: "lastNotificationResult")
        }
    }
    func userNotificationCenter(_ center: UNUserNotificationCenter, willPresent notification: UNNotification, withCompletionHandler completionHandler: @escaping (UNNotificationPresentationOptions) -> Void) { completionHandler([.banner, .sound]) }
    @objc func toggleLogin() {
        do { if SMAppService.mainApp.status == .enabled { try SMAppService.mainApp.unregister() } else { try SMAppService.mainApp.register() }
            if SMAppService.mainApp.status == .requiresApproval { SMAppService.openSystemSettingsLoginItems() }
        } catch { NSAlert(error: error).runModal() }
    }
    @objc func about() {
        let alert = NSAlert(); alert.messageText = "Codex Meter · 小螃蟹桌面伴侣"
        alert.informativeText = "本地 Codex 适配版，非 OpenAI 官方产品。\n额度每 60 秒同步；任务每 2 秒检查。\n提醒阈值：已用 80%、90%、100%。\n完成指当前一轮响应结束，不保证整个项目已完成。\n计划步骤为已声明计划，不是项目完成百分比。\n\n不发起模型任务；不读取或复制 API key。\n任务只覆盖这台 Mac 的最近 60 个未归档主任务。"
        NSApp.activate(ignoringOtherApps: true); alert.runModal()
    }
    func applicationWillTerminate(_ notification: Notification) { companion?.stop(); timer?.invalidate(); try? input?.fileHandleForWriting.close(); helper?.terminate() }
}
let app = NSApplication.shared
let delegate = AppDelegate()
app.delegate = delegate
app.setActivationPolicy(.accessory)
app.run()
