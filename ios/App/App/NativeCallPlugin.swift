import AVFoundation
import Capacitor
import Foundation
import UIKit

/**
 * Cầu nối JS <-> CallKit (cùng tên `NativeCall` và cùng hàm dùng chung với plugin Android).
 *
 * Quy tắc chuyển hành động (answer / decline) cho JS để KHÔNG trùng, giống Android:
 *  - Plugin đang sống (WebView đã dựng): phát sự kiện "callAction" (retainUntilConsumed) và KHÔNG lưu.
 *  - App được PushKit đánh thức khi chưa có WebView: lưu UserDefaults, JS lấy bằng getPendingAction() (hết hạn sau 60 giây).
 *
 * Mọi việc với CallKitManager chạy trên main thread (Capacitor gọi plugin trên hàng đợi riêng).
 */
@objc(NativeCallPlugin)
public class NativeCallPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "NativeCallPlugin"
    public let jsName = "NativeCall"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "getPendingAction", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "configure", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "cancelCall", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "hasCall", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "getVoipToken", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setVoipEnabled", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "getCallLog", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "startCallService", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "stopCallService", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setSpeaker", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "getAudioOutputs", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setAudioOutput", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "requestBluetoothAccess", returnType: CAPPluginReturnPromise)
    ]

    /// Plugin đang sống (chỉ đọc/ghi trên main thread)
    static weak var live: NativeCallPlugin?

    public override func load() {
        super.load()
        NativeCallPlugin.live = self
    }

    /// App đang chạy → phát sự kiện; chưa có WebView → lưu chờ JS đọc. Gọi trên main thread.
    static func dispatchOrStore(_ info: NativeCallActionInfo) {
        if let plugin = live {
            plugin.notifyListeners("callAction", data: info.toJs(), retainUntilConsumed: true)
            return
        }
        NativeCallPendingStore.save(info)
    }

    func emitCallReported(callId: String) {
        notifyListeners("callReported", data: ["callId": callId])
    }

    func emitVoipToken(_ token: String) {
        notifyListeners("voipToken", data: ["token": token])
    }

    @objc func getPendingAction(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            call.resolve(NativeCallPendingStore.readAndClear()?.toJs() ?? ["action": "none"])
        }
    }

    /// Địa chỉ API (không gồm /api/v1) để Từ chối / hỏi trạng thái khi app tắt; không hợp lệ thì reject, không ghi gì
    @objc func configure(_ call: CAPPluginCall) {
        let apiBaseUrl = call.getString("apiBaseUrl", "")
        DispatchQueue.main.async {
            if CallKitManager.shared.saveApiBase(apiBaseUrl) {
                call.resolve()
            } else {
                call.reject("apiBaseUrl không hợp lệ")
            }
        }
    }

    /// JS tiếp quản cuộc gọi: kết thúc CallKit (không gửi từ chối)
    @objc func cancelCall(_ call: CAPPluginCall) {
        let callId = call.getString("callId", "")
        DispatchQueue.main.async {
            CallKitManager.shared.cancelFromJs(callId: callId)
            call.resolve()
        }
    }

    /// CallKit đang giữ (đổ chuông / đã nghe) cuộc gọi này chưa
    @objc func hasCall(_ call: CAPPluginCall) {
        let callId = call.getString("callId", "")
        DispatchQueue.main.async {
            call.resolve(["value": CallKitManager.shared.hasCall(callId: callId)])
        }
    }

    /// Token VoIP hiện tại (chuỗi hex); "" khi chưa có hoặc đang tắt
    @objc func getVoipToken(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            call.resolve(["token": CallKitManager.shared.voipToken ?? ""])
        }
    }

    @objc func setVoipEnabled(_ call: CAPPluginCall) {
        let enabled = call.getBool("enabled", true)
        DispatchQueue.main.async {
            CallKitManager.shared.setVoipEnabled(enabled)
            call.resolve()
        }
    }

    /// Nhật ký chẩn đoán 50 sự kiện gần nhất (không chứa token)
    @objc func getCallLog(_ call: CAPPluginCall) {
        call.resolve(["entries": NativeCallLog.shared.entries()])
    }

    /// Cuộc gọi bắt đầu (micro đã mở): giữ AVAudioSession đang bật để khóa màn hình / ra app khác vẫn nói được
    /// (cần UIBackgroundModes `audio`). KHÔNG tự đặt category/mode và KHÔNG đổi route loa ở đây: WebView (WebRTC) đã đặt
    /// `playAndRecord` khi mở micro, app đặt chồng lên làm mất tiếng trên iPhone (hồi quy từ 16/12). Loa ngoài do `setSpeaker` lo.
    /// Lỗi thì bỏ qua, cuộc gọi vẫn chạy như cũ.
    @objc func startCallService(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            let session = AVAudioSession.sharedInstance()
            var started = false
            do {
                try session.setActive(true)
                started = true
            } catch {
                NativeCallLog.shared.add("call_audio_start_failed", detail: error.localizedDescription)
            }
            call.resolve(["started": started])
        }
    }

    // MARK: - Thiết bị phát tiếng cuộc gọi (loa ngoài, loa trong, tai nghe Bluetooth / có dây...)
    // Mã thiết bị: "speaker", "receiver" (loa trong, chỉ iPhone), "wired" (tai nghe có dây / USB), "in:<uid>" (Bluetooth, xe...),
    // "out:<uid>" (đầu ra không có micro). Mọi hàm bên dưới chỉ chạy trên main thread.

    /// Thiết bị người dùng đã chọn; nil = để hệ thống tự chọn (vừa rút tai nghe, chưa chọn gì)
    private static var desiredOutput: String?

    /// Đang nghe thay đổi route của AVAudioSession (chỉ trong cuộc gọi)
    private static var routeObserver: NSObjectProtocol?

    /// Số lần tự áp lại lựa chọn sau mỗi lần người dùng chọn: WebView đặt lại liên tục thì thôi, không giành qua lại mãi
    private static var reapplyBudget = 3

    private static func outputKind(_ type: AVAudioSession.Port) -> String? {
        switch type {
        case .bluetoothHFP, .bluetoothA2DP, .bluetoothLE: return "bluetooth"
        case .headphones, .headsetMic, .usbAudio, .lineOut: return "wired"
        case .carAudio, .airPlay, .HDMI: return "other"
        default: return nil
        }
    }

    /// WebView tự đặt category khi mở micro, thường KHÔNG cho Bluetooth: bổ sung `allowBluetooth` để thấy và chọn được tai nghe.
    /// Giữ nguyên category và mode WebView đã đặt (chỉ thêm tùy chọn); chưa phải `playAndRecord` thì đặt kiểu cuộc gọi.
    private static func prepareSession() {
        let session = AVAudioSession.sharedInstance()
        let need: AVAudioSession.CategoryOptions = [.allowBluetooth, .allowBluetoothA2DP]
        do {
            if session.category != .playAndRecord {
                try session.setCategory(.playAndRecord, mode: .voiceChat, options: need)
                try session.setActive(true)
            } else if !session.categoryOptions.isSuperset(of: need) {
                try session.setCategory(.playAndRecord, mode: session.mode, options: session.categoryOptions.union(need))
            }
        } catch {
            NativeCallLog.shared.add("call_audio_prepare_failed", detail: error.localizedDescription)
        }
    }

    /// Danh sách thiết bị phát hiện có và thiết bị đang dùng (theo route thực tế của hệ thống)
    private static func audioOutputs() -> [[String: Any]] {
        let session = AVAudioSession.sharedInstance()
        let route = session.currentRoute.outputs
        var items: [[String: Any]] = []
        func add(_ id: String, _ kind: String, _ name: String, _ selected: Bool) {
            items.append(["id": id, "kind": kind, "name": name, "selected": selected])
        }
        if UIDevice.current.userInterfaceIdiom == .phone {
            add("receiver", "earpiece", "", route.contains { $0.portType == .builtInReceiver })
        }
        add("speaker", "speaker", "", route.contains { $0.portType == .builtInSpeaker })
        var names = Set<String>()
        var hasWired = false
        for port in session.availableInputs ?? [] {
            guard let kind = outputKind(port.portType) else { continue }
            if kind == "wired" {
                hasWired = true
            } else if names.insert(port.portName).inserted {
                add("in:" + port.uid, kind, port.portName, route.contains { outputKind($0.portType) == kind && ($0.uid == port.uid || $0.portName == port.portName) })
            }
        }
        for port in route {
            guard let kind = outputKind(port.portType) else { continue }
            if kind == "wired" {
                hasWired = true
            } else if names.insert(port.portName).inserted {
                add("out:" + port.uid, kind, port.portName, true)
            }
        }
        if hasWired {
            add("wired", "wired", "", route.contains { outputKind($0.portType) == "wired" })
        }
        return items
    }

    private static func emitOutputs() {
        live?.notifyListeners("audioOutputsChanged", data: ["outputs": audioOutputs()])
    }

    /// Chuyển tiếng sang thiết bị `id`; ghi route thực tế vào nhật ký để dò khi không đổi được
    private static func selectOutput(_ id: String) -> Bool {
        prepareSession()
        let session = AVAudioSession.sharedInstance()
        var applied = false
        do {
            switch id {
            case "speaker":
                try session.overrideOutputAudioPort(.speaker)
            case "receiver":
                // Mode `videoChat` / `default` do WebView đặt thì route mặc định là loa ngoài, `override(.none)` không đưa về loa trong
                // được; `voiceChat` mới mặc định ra loa trong (ốp tai).
                if session.mode != .voiceChat { try session.setMode(.voiceChat) }
                try session.overrideOutputAudioPort(.none)
                try session.setPreferredInput(session.availableInputs?.first { $0.portType == .builtInMic })
            case "wired":
                try session.overrideOutputAudioPort(.none)
                try session.setPreferredInput(session.availableInputs?.first { outputKind($0.portType) == "wired" })
            default:
                try session.overrideOutputAudioPort(.none)
                // "in:<uid>": chọn micro cùng thiết bị để hệ thống đưa cả tiếng ra thiết bị đó; "out:<uid>": bỏ chọn micro, hệ thống tự định tuyến
                var port: AVAudioSessionPortDescription?
                if id.hasPrefix("in:") {
                    let uid = String(id.dropFirst(3))
                    port = session.availableInputs?.first(where: { $0.uid == uid })
                }
                try session.setPreferredInput(port)
            }
            desiredOutput = id
            applied = true
        } catch {
            NativeCallLog.shared.add("call_output_failed", detail: "\(id) cat=\(session.category.rawValue): \(error.localizedDescription)")
        }
        let outputs = session.currentRoute.outputs.map { $0.portType.rawValue }.joined(separator: ",")
        NativeCallLog.shared.add("call_output", detail: "\(id.prefix(7)) \(applied ? "ok" : "fail") cat=\(session.category.rawValue) mode=\(session.mode.rawValue) out=\(outputs)")
        return applied
    }

    /// WebView đặt lại category khi phần tử phát tiếng bắt đầu / dừng, kéo route về mặc định: áp lại lựa chọn của người dùng.
    /// Cắm / rút tai nghe, kết nối Bluetooth: báo danh sách mới cho JS.
    private static func startRouteObserver() {
        guard NativeCallPlugin.routeObserver == nil else { return }
        NativeCallPlugin.routeObserver = NotificationCenter.default.addObserver(forName: AVAudioSession.routeChangeNotification, object: nil, queue: .main) { note in
            let raw = note.userInfo?[AVAudioSessionRouteChangeReasonKey] as? UInt ?? 0
            let reason = AVAudioSession.RouteChangeReason(rawValue: raw)
            if let desired = NativeCallPlugin.desiredOutput {
                let current = NativeCallPlugin.audioOutputs()
                let item = current.first { $0["id"] as? String == desired }
                if reason == .categoryChange, let item = item, item["selected"] as? Bool == false, NativeCallPlugin.reapplyBudget > 0 {
                    NativeCallPlugin.reapplyBudget -= 1
                    _ = NativeCallPlugin.selectOutput(desired)
                } else if reason == .oldDeviceUnavailable, item == nil {
                    NativeCallPlugin.desiredOutput = nil // thiết bị đã rút: để hệ thống chọn (thường là loa trong)
                }
            }
            NativeCallPlugin.emitOutputs()
        }
    }

    private static func stopRouteObserver() {
        if let observer = NativeCallPlugin.routeObserver { NotificationCenter.default.removeObserver(observer) }
        NativeCallPlugin.routeObserver = nil
        NativeCallPlugin.desiredOutput = nil
    }

    @objc func getAudioOutputs(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            NativeCallPlugin.prepareSession()
            NativeCallPlugin.startRouteObserver()
            call.resolve(["outputs": NativeCallPlugin.audioOutputs()])
        }
    }

    @objc func setAudioOutput(_ call: CAPPluginCall) {
        let id = call.getString("id", "")
        DispatchQueue.main.async {
            NativeCallPlugin.startRouteObserver()
            NativeCallPlugin.reapplyBudget = 3
            let applied = !id.isEmpty && NativeCallPlugin.selectOutput(id)
            // WebView có thể đặt lại route ngay sau khi tiếng bắt đầu phát: áp lại một lần nếu lựa chọn chưa vào
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.8) {
                // routeObserver = nil nghĩa là cuộc gọi đã kết thúc (stopCallService): không đụng audio session nữa
                guard NativeCallPlugin.routeObserver != nil, NativeCallPlugin.desiredOutput == id else { return }
                if NativeCallPlugin.audioOutputs().first(where: { $0["id"] as? String == id })?["selected"] as? Bool == false {
                    _ = NativeCallPlugin.selectOutput(id)
                }
            }
            call.resolve(["applied": applied])
        }
    }

    /// Bản cũ của JS: chỉ biết loa ngoài / loa trong
    @objc func setSpeaker(_ call: CAPPluginCall) {
        let enabled = call.getBool("enabled", true)
        DispatchQueue.main.async {
            NativeCallPlugin.startRouteObserver()
            call.resolve(["applied": NativeCallPlugin.selectOutput(enabled ? "speaker" : "receiver")])
        }
    }

    /// iOS không cần quyền riêng để dùng tai nghe Bluetooth trong cuộc gọi
    @objc func requestBluetoothAccess(_ call: CAPPluginCall) {
        call.resolve(["granted": true])
    }

    /// Cuộc gọi kết thúc: nhả AVAudioSession để nhạc / app khác của máy phát lại bình thường
    @objc func stopCallService(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            NativeCallPlugin.stopRouteObserver()
            do {
                try AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
            } catch {
                NativeCallLog.shared.add("call_audio_stop_failed", detail: error.localizedDescription)
            }
            call.resolve()
        }
    }
}
