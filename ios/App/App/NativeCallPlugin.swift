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
    /// `playAndRecord` khi mở micro, app đặt chồng lên làm mất tiếng trên iPhone (hồi quy từ 16/12). Chọn loa do JS lo.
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

    // MARK: - Thiết bị phát tiếng cuộc gọi
    // Tiếng cuộc gọi do WebKit phát ở tiến trình riêng, có AVAudioSession riêng: đổi route ở app không có tác dụng.
    // JS tự chọn loa bằng `setSinkId` (`use-ios-audio-output.ts`). Ba hàm dưới chỉ giữ tên cho bản JS cũ, KHÔNG đụng audio session.

    @objc func getAudioOutputs(_ call: CAPPluginCall) {
        call.resolve(["outputs": [[String: Any]]()])
    }

    @objc func setAudioOutput(_ call: CAPPluginCall) {
        call.resolve(["applied": false])
    }

    @objc func setSpeaker(_ call: CAPPluginCall) {
        call.resolve(["applied": false])
    }

    /// iOS không cần quyền riêng để dùng tai nghe Bluetooth trong cuộc gọi
    @objc func requestBluetoothAccess(_ call: CAPPluginCall) {
        call.resolve(["granted": true])
    }

    /// Cuộc gọi kết thúc: nhả AVAudioSession để nhạc / app khác của máy phát lại bình thường
    @objc func stopCallService(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            do {
                try AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
            } catch {
                NativeCallLog.shared.add("call_audio_stop_failed", detail: error.localizedDescription)
            }
            call.resolve()
        }
    }
}
