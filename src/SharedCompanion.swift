// Shared local window coordination for Tori's Codex / Gemini Meter.
// No credentials or conversation contents are exchanged. Files are user-private.
import Foundation
import Darwin

struct CompanionFrame {
    let ownsWindow: Bool
    let payload: [String: Any]
    let providers: [String]
}

final class SharedCompanion {
    let provider: String
    let directory: URL
    private var lockFD: Int32 = -1
    private(set) var ownsWindow = false
    var selected: String
    private let processID = ProcessInfo.processInfo.processIdentifier
    private let session = UUID().uuidString

    init(provider: String, directory: URL? = nil) {
        self.provider = provider
        self.selected = provider
        self.directory = directory ?? FileManager.default.homeDirectoryForCurrentUser
            .appendingPathComponent("Library/Application Support/Tori Meter/companion-v2", isDirectory: true)
        try? FileManager.default.createDirectory(at: self.directory, withIntermediateDirectories: true,
            attributes: [.posixPermissions: 0o700])
        lockFD = Darwin.open(self.directory.appendingPathComponent("window.lock").path, O_CREAT | O_RDWR, 0o600)
        if lockFD >= 0 { ownsWindow = flock(lockFD, LOCK_EX | LOCK_NB) == 0 }
    }

    private func write(_ value: [String: Any], name: String) {
        guard let data = try? JSONSerialization.data(withJSONObject: value) else { return }
        let url = directory.appendingPathComponent(name)
        try? data.write(to: url, options: .atomic)
        try? FileManager.default.setAttributes([.posixPermissions: 0o600], ofItemAtPath: url.path)
    }

    private func read(_ name: String) -> [String: Any]? {
        guard let data = try? Data(contentsOf: directory.appendingPathComponent(name)), data.count < 1_000_000,
              let value = try? JSONSerialization.jsonObject(with: data) as? [String: Any] else { return nil }
        return value
    }

    func tick(_ ownPayload: [String: Any], localPayloads: [String: [String: Any]] = [:], enabledProviders: [String] = ["codex", "gemini", "antigravity"], now: TimeInterval = Date().timeIntervalSince1970) -> CompanionFrame {
        write(["provider": provider, "pid": processID, "session": session, "at": now, "payload": ownPayload], name: provider + ".json")
        if !ownsWindow && lockFD >= 0 { ownsWindow = flock(lockFD, LOCK_EX | LOCK_NB) == 0 }
        // If local coordination is unavailable, retain a usable standalone window.
        if lockFD < 0 { ownsWindow = true }
        var values: [String: [String: Any]] = [provider: ownPayload]
        // Gemini and Antigravity are queried by this app; never read Claude's snapshots or commands.
        if let gemini = localPayloads["gemini"] { values["gemini"] = gemini }
        if let antigravity = localPayloads["antigravity"] { values["antigravity"] = antigravity }
        let configured = ["codex", "gemini", "antigravity"].filter { enabledProviders.contains($0) && values[$0] != nil }
        let providers = configured.isEmpty ? [provider] : configured
        if !providers.contains(selected) { selected = providers[0] }
        var payload = values[selected] ?? ownPayload
        payload["provider"] = selected
        payload["providers"] = providers
        return CompanionFrame(ownsWindow: ownsWindow, payload: payload, providers: providers)
    }

    func stop() {
        if read(provider + ".json")?["session"] as? String == session {
            try? FileManager.default.removeItem(at: directory.appendingPathComponent(provider + ".json"))
        }
        if lockFD >= 0 { flock(lockFD, LOCK_UN); Darwin.close(lockFD); lockFD = -1 }
        ownsWindow = false
    }
    deinit { stop() }
}
