import Foundation
import Darwin
let folder = FileManager.default.temporaryDirectory.appendingPathComponent("meter-test-" + UUID().uuidString)
defer { try? FileManager.default.removeItem(at: folder) }
let codex = SharedCompanion(provider: "codex", directory: folder)
let a: [String: Any] = ["windows": [["percentUsed": 25]], "taskNav": ["items": [["id": "codex-task"]]]]
let b: [String: Any] = ["windows": [["percentUsed": 3]], "taskNav": ["items": []]]
let peer: [String: Any] = ["provider":"claude", "pid":getpid(),"at":Date().timeIntervalSince1970,"payload":a]
try JSONSerialization.data(withJSONObject:peer).write(to:folder.appendingPathComponent("claude.json"))
var frame = codex.tick(a, localPayloads:["gemini":b])
assert(frame.ownsWindow && frame.providers == ["codex", "gemini"])
codex.selected = "gemini"
frame = codex.tick(a, localPayloads:["gemini":b])
assert(frame.payload["provider"] as? String == "gemini")
assert((frame.payload["windows"] as? [[String: Int]])?.first?["percentUsed"] == 3)
codex.selected = "claude"
frame = codex.tick(a, localPayloads:["gemini":b])
assert(frame.payload["provider"] as? String == "codex", "Claude must not enter the provider switch")
codex.stop()
print("PASS: local Gemini quota selection, Codex isolation, Claude unlink")

let solo = SharedCompanion(provider: "codex", directory: folder)
let geminiOnly = solo.tick(a, localPayloads:["gemini":b], enabledProviders:["gemini"])
assert(geminiOnly.providers == ["gemini"] && geminiOnly.payload["provider"] as? String == "gemini")
let codexOnly = solo.tick(a, localPayloads:["gemini":b], enabledProviders:["codex"])
assert(codexOnly.providers == ["codex"] && codexOnly.payload["provider"] as? String == "codex")
let c: [String: Any] = ["windows": [["percentUsed": 92]], "taskNav": ["items": []]]
solo.selected = "antigravity"
let trio = solo.tick(a, localPayloads:["gemini":b, "antigravity":c], enabledProviders:["codex", "gemini", "antigravity"])
assert(trio.providers == ["codex", "gemini", "antigravity"] && trio.payload["provider"] as? String == "antigravity")
assert((trio.payload["windows"] as? [[String: Int]])?.first?["percentUsed"] == 92)
solo.stop()
print("PASS: Codex-only, Gemini-only, Antigravity and multi-service configurations")
