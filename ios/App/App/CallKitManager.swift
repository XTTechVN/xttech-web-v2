import AVFoundation
import CallKit
import CryptoKit
import Foundation
import PushKit
import UIKit

/// Hành động cuộc gọi chuyển cho JS (cùng dạng `NativeCallAction` ở `src/types/native-call.ts`)
struct NativeCallActionInfo {
    let action: String
    let callId: String
    let conversationId: Int?
    let video: Bool
    let fromName: String

    func toJs() -> [String: Any] {
        var data: [String: Any] = ["action": action, "callId": callId, "video": video]
        if let conversationId = conversationId { data["conversationId"] = conversationId }
        if !fromName.isEmpty { data["fromName"] = fromName }
        return data
    }
}

/// Hành động chờ JS đọc khi app chưa có WebView (giống SharedPreferences của Android). Chỉ dùng trên main thread.
enum NativeCallPendingStore {
    private static let ttl: TimeInterval = 60

    private enum Key {
        static let action = "xt_call_pending_action"
        static let callId = "xt_call_pending_call_id"
        static let conversationId = "xt_call_pending_conversation_id"
        static let video = "xt_call_pending_video"
        static let fromName = "xt_call_pending_from_name"
        static let savedAt = "xt_call_pending_saved_at"
    }

    static func save(_ info: NativeCallActionInfo) {
        let defaults = UserDefaults.standard
        defaults.set(info.action, forKey: Key.action)
        defaults.set(info.callId, forKey: Key.callId)
        if let conversationId = info.conversationId {
            defaults.set(conversationId, forKey: Key.conversationId)
        } else {
            defaults.removeObject(forKey: Key.conversationId)
        }
        defaults.set(info.video, forKey: Key.video)
        defaults.set(info.fromName, forKey: Key.fromName)
        defaults.set(Date().timeIntervalSince1970, forKey: Key.savedAt)
    }

    /// Đọc rồi xóa; nil nếu không có hoặc đã quá 60 giây
    static func readAndClear() -> NativeCallActionInfo? {
        let defaults = UserDefaults.standard
        guard let action = defaults.string(forKey: Key.action) else { return nil }
        let savedAt = defaults.double(forKey: Key.savedAt)
        var info: NativeCallActionInfo?
        if Date().timeIntervalSince1970 - savedAt <= ttl {
            info = NativeCallActionInfo(
                action: action,
                callId: defaults.string(forKey: Key.callId) ?? "",
                conversationId: defaults.object(forKey: Key.conversationId) as? Int,
                video: defaults.bool(forKey: Key.video),
                fromName: defaults.string(forKey: Key.fromName) ?? ""
            )
        }
        clear()
        return info
    }

    static func clearIfMatches(callId: String) {
        guard !callId.isEmpty, UserDefaults.standard.string(forKey: Key.callId) == callId else { return }
        clear()
    }

    private static func clear() {
        let defaults = UserDefaults.standard
        [Key.action, Key.callId, Key.conversationId, Key.video, Key.fromName, Key.savedAt].forEach {
            defaults.removeObject(forKey: $0)
        }
    }
}

/// Nhật ký chẩn đoán: 50 sự kiện cuộc gọi gần nhất (không có Mac để xem log native). Không bao giờ ghi token / body.
final class NativeCallLog {
    static let shared = NativeCallLog()

    private let key = "xt_call_log"
    private let limit = 50
    private let lock = NSLock()

    /// `callId` chỉ giữ 8 ký tự đầu; `detail` chỉ là mã HTTP / mã lỗi / lý do
    func add(_ event: String, callId: String? = nil, detail: String? = nil) {
        let now = Int(Date().timeIntervalSince1970 * 1000)
        let shortId = callId.map { String($0.prefix(8)) } ?? ""
        lock.lock()
        defer { lock.unlock() }
        var entries = UserDefaults.standard.array(forKey: key) as? [[String: Any]] ?? []
        // Gộp sự kiện lặp liên tiếp (hỏi trạng thái mỗi 2 giây) thành một dòng có đếm
        if var last = entries.last,
           last["event"] as? String == event,
           (last["callId"] as? String ?? "") == shortId,
           last["detail"] as? String == detail {
            last["at"] = now
            last["count"] = (last["count"] as? Int ?? 1) + 1
            entries[entries.count - 1] = last
        } else {
            var entry: [String: Any] = ["at": now, "event": event]
            if !shortId.isEmpty { entry["callId"] = shortId }
            if let detail = detail { entry["detail"] = detail }
            entries.append(entry)
            if entries.count > limit { entries.removeFirst(entries.count - limit) }
        }
        UserDefaults.standard.set(entries, forKey: key)
        NSLog("[CallKit] %@ %@ %@", event, shortId, detail ?? "")
    }

    func entries() -> [[String: Any]] {
        lock.lock()
        defer { lock.unlock() }
        return UserDefaults.standard.array(forKey: key) as? [[String: Any]] ?? []
    }
}

/// Không theo chuyển hướng (giống `setInstanceFollowRedirects(false)` ở Android): mã 3xx coi như lỗi tạm
private final class NoRedirectDelegate: NSObject, URLSessionTaskDelegate {
    func urlSession(
        _ session: URLSession,
        task: URLSessionTask,
        willPerformHTTPRedirection response: HTTPURLResponse,
        newRequest request: URLRequest,
        completionHandler: @escaping (URLRequest?) -> Void
    ) {
        completionHandler(nil)
    }
}

/**
 * Cuộc gọi đến trên iOS: PushKit (VoIP push) + CallKit.
 *
 * Luật của Apple: MỌI VoIP push nhận được phải báo CallKit ngay (kể cả thiếu dữ liệu / hết hạn / đã kết thúc:
 * báo rồi kết thúc luôn), không thì iOS giết app và ngừng giao VoIP push.
 *
 * Quy tắc kết thúc (mục 4.2 kế hoạch): CHỈ `CXEndCallAction` khi cuộc gọi CHƯA được nghe mới gửi `/calls/decline`.
 * Mọi kết thúc khác (JS `cancelCall`, hỏi trạng thái, hết hạn) dùng `reportCall(with:endedAt:reason:)`, không sinh
 * `CXEndCallAction`, nên không bao giờ từ chối nhầm cuộc gọi người dùng đang nghe.
 *
 * Mọi trạng thái chỉ đọc/ghi trên main thread (PushKit queue .main, CXProvider delegate queue nil = main).
 */
final class CallKitManager: NSObject {
    static let shared = CallKitManager()

    private enum DefaultsKey {
        static let voipEnabled = "xt_voip_enabled"
        static let apiBase = "xt_call_api_base_url"
    }

    private static let statusPath = "/api/v1/chat/calls/status"
    private static let declinePath = "/api/v1/chat/calls/decline"
    private static let requestTimeout: TimeInterval = 4
    private static let pollInterval: TimeInterval = 2
    /// Không có expiresAt: đổ chuông 45 giây; expiresAt xa hơn 120 giây (đồng hồ lệch): co về 60 giây (như Android)
    private static let defaultRing: TimeInterval = 45
    private static let maxRing: TimeInterval = 120
    private static let fallbackRing: TimeInterval = 60
    /// Nhớ callId vừa kết thúc bấy lâu: push đến muộn thì báo rồi kết thúc ngay
    private static let endedMemory: TimeInterval = 120
    private static let maxApiBaseLength = 200
    /// Namespace UUID v5 riêng của app. KHÔNG đổi: cùng callId phải ra cùng UUID giữa các phiên bản app.
    private static let uuidNamespace: [UInt8] = [
        0x6F, 0x3B, 0x2C, 0x1E, 0x8A, 0x4D, 0x4E, 0x7B,
        0x9C, 0x21, 0x5D, 0x0A, 0x7E, 0x6B, 0x3F, 0x48
    ]

    private final class ActiveCall {
        let uuid: UUID
        let callId: String
        let conversationId: Int?
        let video: Bool
        let fromName: String
        let declineToken: String
        let expiresAt: Date
        var answered = false
        var statusInFlight = false
        var expiryTimer: Timer?

        init(uuid: UUID, callId: String, conversationId: Int?, video: Bool, fromName: String, declineToken: String, expiresAt: Date) {
            self.uuid = uuid
            self.callId = callId
            self.conversationId = conversationId
            self.video = video
            self.fromName = fromName
            self.declineToken = declineToken
            self.expiresAt = expiresAt
        }

        func actionInfo(_ action: String) -> NativeCallActionInfo {
            NativeCallActionInfo(action: action, callId: callId, conversationId: conversationId, video: video, fromName: fromName)
        }
    }

    private let provider: CXProvider
    private var registry: PKPushRegistry?
    private var calls: [UUID: ActiveCall] = [:]
    private var recentlyEnded: [String: Date] = [:]
    private var pollTimer: Timer?
    private var endRingingTask: (() -> Void)?

    private lazy var session: URLSession = {
        let config = URLSessionConfiguration.ephemeral
        config.timeoutIntervalForRequest = CallKitManager.requestTimeout
        config.timeoutIntervalForResource = CallKitManager.requestTimeout + 2
        config.waitsForConnectivity = false
        config.httpShouldSetCookies = false
        config.httpCookieAcceptPolicy = .never
        config.requestCachePolicy = .reloadIgnoringLocalCacheData
        config.urlCache = nil
        return URLSession(configuration: config, delegate: NoRedirectDelegate(), delegateQueue: nil)
    }()

    private override init() {
        provider = CXProvider(configuration: CallKitManager.makeConfiguration())
        super.init()
        provider.setDelegate(self, queue: nil)
    }

    /// Tên hiển thị trên màn hình cuộc gọi: iOS tự lấy CFBundleDisplayName / CFBundleName (init() không nhận tên)
    private static func makeConfiguration() -> CXProviderConfiguration {
        let configuration = CXProviderConfiguration()
        configuration.supportsVideo = true
        configuration.maximumCallGroups = 1
        configuration.maximumCallsPerCallGroup = 1
        configuration.supportedHandleTypes = [.generic]
        configuration.includesCallsInRecents = true
        if let icon = UIImage(named: "CallKitIcon")?.pngData() {
            configuration.iconTemplateImageData = icon
        }
        return configuration
    }

    // MARK: - Khởi động (AppDelegate.didFinishLaunching, trước `return true`)

    func start() {
        guard registry == nil else { return }
        let registry = PKPushRegistry(queue: .main)
        registry.delegate = self
        registry.desiredPushTypes = CallKitManager.pushTypes(enabled: isVoipEnabled)
        self.registry = registry
        NativeCallLog.shared.add("start", detail: isVoipEnabled ? "voip_on" : "voip_off")
    }

    // MARK: - Dùng từ NativeCallPlugin (luôn gọi trên main thread)

    private static func pushTypes(enabled: Bool) -> Set<PKPushType> {
        enabled ? [PKPushType.voIP] : []
    }

    private var isVoipEnabled: Bool {
        UserDefaults.standard.object(forKey: DefaultsKey.voipEnabled) as? Bool ?? true
    }

    /// Đăng xuất / phiên hết hạn: tắt PushKit để máy thôi nhận cuộc gọi; đăng nhập lại thì bật. Lưu cho lần khởi động sau.
    func setVoipEnabled(_ enabled: Bool) {
        UserDefaults.standard.set(enabled, forKey: DefaultsKey.voipEnabled)
        registry?.desiredPushTypes = CallKitManager.pushTypes(enabled: enabled)
        NativeCallLog.shared.add(enabled ? "voip_on" : "voip_off")
    }

    var voipToken: String? {
        guard isVoipEnabled, let data = registry?.pushToken(for: .voIP) else { return nil }
        return CallKitManager.hex(data)
    }

    func hasCall(callId: String) -> Bool {
        !callId.isEmpty && calls[CallKitManager.uuid(for: callId)] != nil
    }

    /// JS tiếp quản (đã hiện / nghe / kết thúc trong app): kết thúc CallKit KHÔNG gửi từ chối
    func cancelFromJs(callId: String) {
        guard !callId.isEmpty else { return }
        NativeCallPendingStore.clearIfMatches(callId: callId)
        pruneEnded()
        let uuid = CallKitManager.uuid(for: callId)
        guard let call = calls[uuid] else {
            // Push chưa tới: nhớ lại để push đến muộn không reo nữa
            recentlyEnded[callId] = Date()
            return
        }
        let expired = call.expiresAt.timeIntervalSinceNow <= 0
        finishCall(uuid, reason: expired ? .unanswered : .answeredElsewhere, event: "js_cancel")
    }

    /// Lưu địa chỉ API đã chuẩn hóa; false nếu không hợp lệ (không ghi gì)
    func saveApiBase(_ raw: String?) -> Bool {
        guard let normalized = CallKitManager.normalizeApiBase(raw) else { return false }
        UserDefaults.standard.set(normalized, forKey: DefaultsKey.apiBase)
        return true
    }

    private var apiBase: String? {
        if let saved = CallKitManager.normalizeApiBase(UserDefaults.standard.string(forKey: DefaultsKey.apiBase)) {
            return saved
        }
        return CallKitManager.normalizeApiBase(Bundle.main.object(forInfoDictionaryKey: "XTCallApiBaseUrl") as? String)
    }

    // MARK: - Nhận VoIP push

    private func handleIncoming(_ payload: [AnyHashable: Any], completion: @escaping () -> Void) {
        pruneEnded()
        let type = CallKitManager.text(payload["type"])
        let callId = CallKitManager.text(payload["callId"])
        let fromId = CallKitManager.text(payload["fromId"])
        let fromName = CallKitManager.text(payload["fromName"])
        let declineToken = CallKitManager.text(payload["declineToken"])
        let conversationId = Int(CallKitManager.text(payload["conversationId"]))
        let videoText = CallKitManager.text(payload["video"]).lowercased()
        let video = videoText == "1" || videoText == "true"
        let expiresAt = CallKitManager.effectiveExpiry(CallKitManager.text(payload["expiresAt"]))

        // Push không dùng được vẫn PHẢI báo CallKit, rồi kết thúc ngay (UUID ngẫu nhiên: không đụng cuộc đang reo)
        let endNow: CXCallEndedReason?
        let endEvent: String
        if type != "call" || callId.isEmpty {
            endNow = .failed
            endEvent = "push_invalid"
        } else if recentlyEnded[callId] != nil {
            endNow = .remoteEnded
            endEvent = "push_already_ended"
        } else if expiresAt.timeIntervalSinceNow <= 0 {
            endNow = .unanswered
            endEvent = "push_expired"
        } else {
            endNow = nil
            endEvent = ""
        }

        let uuid = endNow == nil ? CallKitManager.uuid(for: callId) : UUID()
        let update = CXCallUpdate()
        update.remoteHandle = CXHandle(type: .generic, value: fromId.isEmpty ? "xttech" : fromId)
        update.localizedCallerName = fromName.isEmpty ? nil : fromName
        update.hasVideo = video
        update.supportsHolding = false
        update.supportsGrouping = false
        update.supportsUngrouping = false
        update.supportsDTMF = false
        NativeCallLog.shared.add("push", callId: callId, detail: endNow == nil ? nil : endEvent)

        provider.reportNewIncomingCall(with: uuid, update: update) { error in
            DispatchQueue.main.async {
                defer { completion() }
                if let error = error {
                    // Trùng UUID (push lặp của cuộc đang reo), Không làm phiền, chặn số...: iOS đã xử lý, giữ nguyên trạng thái
                    NativeCallLog.shared.add("report_failed", callId: callId, detail: String((error as NSError).code))
                    return
                }
                if let reason = endNow {
                    self.provider.reportCall(with: uuid, endedAt: nil, reason: reason)
                    NativeCallLog.shared.add(endEvent, callId: callId)
                    return
                }
                self.trackReportedCall(ActiveCall(
                    uuid: uuid,
                    callId: callId,
                    conversationId: conversationId,
                    video: video,
                    fromName: fromName,
                    declineToken: declineToken,
                    expiresAt: expiresAt
                ))
            }
        }
    }

    private func trackReportedCall(_ call: ActiveCall) {
        // JS đã tiếp quản trong lúc chờ CallKit báo xong
        if recentlyEnded[call.callId] != nil {
            provider.reportCall(with: call.uuid, endedAt: nil, reason: .answeredElsewhere)
            NativeCallLog.shared.add("ended_before_tracked", callId: call.callId)
            return
        }
        calls[call.uuid] = call
        let uuid = call.uuid
        let timer = Timer(timeInterval: max(0.5, call.expiresAt.timeIntervalSinceNow), repeats: false) { [weak self] _ in
            self?.expire(uuid)
        }
        RunLoop.main.add(timer, forMode: .common)
        call.expiryTimer = timer
        NativeCallLog.shared.add("reported", callId: call.callId, detail: apiBase == nil ? "no_api_base" : nil)

        if endRingingTask == nil {
            // Xin thêm thời gian chạy nền để vẫn hỏi trạng thái khi app được PushKit đánh thức lúc khóa máy
            endRingingTask = CallKitManager.beginBackgroundTask("XTTechCallRinging")
        }
        startPolling()
        pollStatus()
        NativeCallPlugin.live?.emitCallReported(callId: call.callId)
    }

    private func expire(_ uuid: UUID) {
        guard let call = calls[uuid] else { return }
        finishCall(uuid, reason: call.answered ? .remoteEnded : .unanswered, event: "expired")
    }

    /// Dọn trạng thái một cuộc gọi; `reason` nil = CallKit đã tự kết thúc (CXEndCallAction)
    private func finishCall(_ uuid: UUID, reason: CXCallEndedReason?, event: String) {
        guard let call = calls.removeValue(forKey: uuid) else { return }
        call.expiryTimer?.invalidate()
        call.expiryTimer = nil
        recentlyEnded[call.callId] = Date()
        if let reason = reason {
            provider.reportCall(with: uuid, endedAt: nil, reason: reason)
        }
        NativeCallLog.shared.add(event, callId: call.callId)
        stopIfIdle()
    }

    private func stopIfIdle() {
        guard calls.isEmpty else { return }
        pollTimer?.invalidate()
        pollTimer = nil
        endRingingTask?()
        endRingingTask = nil
    }

    private func pruneEnded() {
        let now = Date()
        recentlyEnded = recentlyEnded.filter { now.timeIntervalSince($0.value) < CallKitManager.endedMemory }
    }

    // MARK: - Hỏi trạng thái mỗi 2 giây (cả sau khi nghe, tới khi JS tiếp quản hoặc hết hạn)

    private func startPolling() {
        guard pollTimer == nil else { return }
        let timer = Timer(timeInterval: CallKitManager.pollInterval, repeats: true) { [weak self] _ in
            self?.pollStatus()
        }
        RunLoop.main.add(timer, forMode: .common)
        pollTimer = timer
    }

    private func pollStatus() {
        for call in calls.values where !call.statusInFlight && !call.declineToken.isEmpty {
            let uuid = call.uuid
            let started = post(path: CallKitManager.statusPath, callId: call.callId, token: call.declineToken) { [weak self] status, data, errorCode in
                self?.handleStatus(uuid: uuid, status: status, data: data, errorCode: errorCode)
            }
            call.statusInFlight = started
        }
    }

    /// 200 `ringing:false` hoặc 400 = kết thúc; 429 / 5xx / mất mạng / timeout = giữ chuông, hỏi lại lần sau
    private func handleStatus(uuid: UUID, status: Int?, data: Data?, errorCode: Int?) {
        guard let call = calls[uuid] else { return }
        call.statusInFlight = false
        switch status {
        case .some(200):
            guard let data = data,
                  let json = (try? JSONSerialization.jsonObject(with: data)) as? [String: Any],
                  let ringing = json["ringing"] as? Bool else {
                NativeCallLog.shared.add("status_bad_body", callId: call.callId)
                return
            }
            if ringing {
                NativeCallLog.shared.add("status_ringing", callId: call.callId)
            } else {
                finishCall(uuid, reason: .remoteEnded, event: "status_ended")
            }
        case .some(400):
            finishCall(uuid, reason: .remoteEnded, event: "status_invalid")
        default:
            NativeCallLog.shared.add("status_retry", callId: call.callId, detail: CallKitManager.failureDetail(status, errorCode))
        }
    }

    // MARK: - Từ chối (CXEndCallAction khi chưa nghe) — như CallActionReceiver của Android

    private func sendDecline(_ call: ActiveCall) {
        let info = call.actionInfo("decline")
        let endTask = CallKitManager.beginBackgroundTask("XTTechCallDecline")
        var started = false
        if !call.declineToken.isEmpty {
            started = post(path: CallKitManager.declinePath, callId: call.callId, token: call.declineToken) { status, _, errorCode in
                // 2xx hoặc 400 (mã sai / hết hạn, không thử lại) = xong; còn lại để JS báo "reject" khi mở app
                if let status = status, (200..<300).contains(status) || status == 400 {
                    NativeCallLog.shared.add("decline_sent", callId: info.callId, detail: String(status))
                } else {
                    NativeCallLog.shared.add("decline_deferred", callId: info.callId, detail: CallKitManager.failureDetail(status, errorCode))
                    NativeCallPlugin.dispatchOrStore(info)
                }
                endTask()
            }
        }
        if !started {
            NativeCallLog.shared.add("decline_deferred", callId: info.callId, detail: "no_token_or_api")
            NativeCallPlugin.dispatchOrStore(info)
            endTask()
        }
    }

    // MARK: - Mạng

    /// POST {apiBase}{path} body {callId, token}; completion chạy trên main. false = không gửi được (thiếu địa chỉ API)
    private func post(path: String, callId: String, token: String, completion: @escaping (Int?, Data?, Int?) -> Void) -> Bool {
        guard let base = apiBase,
              let url = URL(string: base + path),
              let body = try? JSONSerialization.data(withJSONObject: ["callId": callId, "token": token]) else { return false }
        var request = URLRequest(url: url)
        request.httpMethod = "POST"
        request.httpBody = body
        request.timeoutInterval = CallKitManager.requestTimeout
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.setValue("application/json", forHTTPHeaderField: "Accept")
        session.dataTask(with: request) { data, response, error in
            let status = (response as? HTTPURLResponse)?.statusCode
            let errorCode = (error as NSError?)?.code
            DispatchQueue.main.async { completion(status, data, errorCode) }
        }.resume()
        return true
    }

    // MARK: - Tiện ích

    private static func failureDetail(_ status: Int?, _ errorCode: Int?) -> String {
        if let status = status { return "http_\(status)" }
        return "net_\(errorCode ?? 0)"
    }

    private static func text(_ value: Any?) -> String {
        if let string = value as? String { return string.trimmingCharacters(in: .whitespacesAndNewlines) }
        if let number = value as? NSNumber { return number.stringValue }
        return ""
    }

    /// expiresAt (ms epoch, chuỗi); thiếu → 45 giây; xa hơn 120 giây → 60 giây. Có thể đã qua (push đến muộn).
    private static func effectiveExpiry(_ raw: String) -> Date {
        let now = Date()
        guard let ms = Double(raw), ms > 0 else { return now.addingTimeInterval(defaultRing) }
        let expiresAt = Date(timeIntervalSince1970: ms / 1000)
        if expiresAt.timeIntervalSince(now) > maxRing { return now.addingTimeInterval(fallbackRing) }
        return expiresAt
    }

    private static func hex(_ data: Data) -> String {
        data.map { String(format: "%02x", $0) }.joined()
    }

    /// UUID v5 (SHA-1) cố định theo callId: push, JS và hỏi trạng thái cùng chỉ một cuộc gọi
    static func uuid(for callId: String) -> UUID {
        var input = Data(uuidNamespace)
        input.append(contentsOf: Array(callId.utf8))
        var bytes = Array(Insecure.SHA1.hash(data: input))
        bytes[6] = (bytes[6] & 0x0F) | 0x50
        bytes[8] = (bytes[8] & 0x3F) | 0x80
        return UUID(uuid: (
            bytes[0], bytes[1], bytes[2], bytes[3], bytes[4], bytes[5], bytes[6], bytes[7],
            bytes[8], bytes[9], bytes[10], bytes[11], bytes[12], bytes[13], bytes[14], bytes[15]
        ))
    }

    /// Như `normalizeApiBase` của Android: http(s), không khoảng trắng, không user/query/fragment, bỏ "/" cuối
    static func normalizeApiBase(_ raw: String?) -> String? {
        guard var value = raw?.trimmingCharacters(in: .whitespacesAndNewlines) else { return nil }
        while value.hasSuffix("/") { value.removeLast() }
        guard !value.isEmpty, value.count <= maxApiBaseLength else { return nil }
        let lower = value.lowercased()
        guard lower.hasPrefix("https://") || lower.hasPrefix("http://") else { return nil }
        guard value.rangeOfCharacter(from: .whitespacesAndNewlines) == nil else { return nil }
        guard let components = URLComponents(string: value),
              let host = components.host, !host.isEmpty,
              components.user == nil, components.password == nil,
              components.query == nil, components.fragment == nil else { return nil }
        return value
    }

    /// Xin thời gian chạy nền; trả hàm kết thúc (gọi nhiều lần an toàn). Chỉ dùng trên main thread.
    private static func beginBackgroundTask(_ name: String) -> () -> Void {
        var taskId: UIBackgroundTaskIdentifier = .invalid
        let end: () -> Void = {
            guard taskId != .invalid else { return }
            UIApplication.shared.endBackgroundTask(taskId)
            taskId = .invalid
        }
        taskId = UIApplication.shared.beginBackgroundTask(withName: name) {
            end()
        }
        return end
    }
}

// MARK: - PushKit

extension CallKitManager: PKPushRegistryDelegate {
    func pushRegistry(_ registry: PKPushRegistry, didUpdate pushCredentials: PKPushCredentials, for type: PKPushType) {
        guard type == .voIP else { return }
        let token = CallKitManager.hex(pushCredentials.token)
        NativeCallLog.shared.add("token_updated")
        NativeCallPlugin.live?.emitVoipToken(token)
    }

    func pushRegistry(_ registry: PKPushRegistry, didInvalidatePushTokenFor type: PKPushType) {
        NativeCallLog.shared.add("token_invalidated")
    }

    func pushRegistry(
        _ registry: PKPushRegistry,
        didReceiveIncomingPushWith payload: PKPushPayload,
        for type: PKPushType,
        completion: @escaping () -> Void
    ) {
        // desiredPushTypes chỉ có .voIP; mọi push VoIP đều đi qua handleIncoming (luôn báo CallKit)
        handleIncoming(payload.dictionaryPayload, completion: completion)
    }
}

// MARK: - CallKit

extension CallKitManager: CXProviderDelegate {
    func providerDidReset(_ provider: CXProvider) {
        NativeCallLog.shared.add("provider_reset")
        calls.values.forEach { $0.expiryTimer?.invalidate() }
        calls.removeAll()
        stopIfIdle()
    }

    func provider(_ provider: CXProvider, perform action: CXAnswerCallAction) {
        guard let call = calls[action.callUUID] else {
            action.fail()
            return
        }
        action.fulfill()
        call.answered = true
        NativeCallLog.shared.add("answered", callId: call.callId)
        // Tiếp tục hỏi trạng thái tới khi JS cancelCall hoặc hết hạn (người gọi cúp trước khi mở khóa)
        NativeCallPlugin.dispatchOrStore(call.actionInfo("answer"))
    }

    func provider(_ provider: CXProvider, perform action: CXEndCallAction) {
        action.fulfill()
        // Còn trong `calls` nghĩa là JS CHƯA tiếp quản (JS tiếp quản thì cancelCall đã gỡ cuộc này). Kể cả đã bấm Nghe trên
        // CallKit mà chưa vào app: phải hủy hành động "answer" đang chờ (không thì mở app lại tự nghe cuộc vừa tắt) và báo
        // từ chối để người gọi ngừng đổ chuông. Máy chủ bỏ qua nếu cuộc gọi đã được nhận (claim_finish require_ringing).
        guard let call = calls[action.callUUID] else { return }
        NativeCallPendingStore.clearIfMatches(callId: call.callId)
        finishCall(action.callUUID, reason: nil, event: call.answered ? "ended_before_app" : "declined")
        sendDecline(call)
    }

    func provider(_ provider: CXProvider, didActivate audioSession: AVAudioSession) {
        // WebView (WebRTC) tự lo AVAudioSession; chỉ ghi nhật ký để dò lỗi tiếng
        NativeCallLog.shared.add("audio_activated")
    }

    func provider(_ provider: CXProvider, didDeactivate audioSession: AVAudioSession) {
        NativeCallLog.shared.add("audio_deactivated")
    }
}
