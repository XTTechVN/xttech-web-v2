import Capacitor
import Foundation
import ObjectiveC
import UIKit

/**
 * Bàn phím trong màn chat và rung nhẹ khi gửi tin (chỉ iOS; JS: `src/utils/native-keyboard.ts`).
 *
 * Mặc định iOS cuộn cả trang lên khi chạm ô nhập, web đo lại rồi mới kéo xuống nên màn hình vọt lên rồi tụt. Ở chế độ `chat`
 * plugin giữ trang đứng yên và báo trước chiều cao còn lại cùng thời gian chạy của bàn phím để web tự co khung chat cùng nhịp.
 *
 * Không dùng `@capacitor/keyboard`: plugin đó gỡ hẳn phần xử lý bàn phím của WKWebView cho toàn app, các form khác bị ảnh hưởng.
 */
@objc(NativeKeyboardPlugin)
public class NativeKeyboardPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "NativeKeyboardPlugin"
    public let jsName = "NativeKeyboard"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "setMode", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "tap", returnType: CAPPluginReturnPromise)
    ]

    /// Bàn phím che ít hơn mức này (bàn phím rời, thanh công cụ iPad) thì coi như không có
    private static let minKeyboardOverlap: CGFloat = 80

    // Mọi thuộc tính bên dưới chỉ đọc/ghi trên main thread
    private static var accessoryBarHidden = false
    private static var accessoryHookInstalled = false
    private var keyboardObserver: NSObjectProtocol?
    private var offsetObservation: NSKeyValueObservation?
    private var isRestoringOffset = false
    private lazy var haptic = UIImpactFeedbackGenerator(style: .light)

    deinit {
        if let observer = keyboardObserver { NotificationCenter.default.removeObserver(observer) }
    }

    /// `chat`: giữ trang đứng yên, ẩn thanh mũi tên / dấu tích, báo chiều cao. `form`: chỉ báo chiều cao, iOS tự cuộn tới ô nhập
    /// (hộp thoại mở trên màn chat). `off`: trả mọi thứ về mặc định.
    @objc func setMode(_ call: CAPPluginCall) {
        let mode = call.getString("mode", "off")
        DispatchQueue.main.async {
            let isChat = mode == "chat"
            NativeKeyboardPlugin.installAccessoryHook()
            NativeKeyboardPlugin.accessoryBarHidden = isChat
            self.setPageLocked(isChat)
            self.setObserving(mode != "off")
            if isChat { self.haptic.prepare() }
            call.resolve()
        }
    }

    /// Rung nhẹ như gõ phím
    @objc func tap(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            self.haptic.impactOccurred()
            self.haptic.prepare()
            call.resolve()
        }
    }

    // MARK: - Chiều cao còn lại

    private func setObserving(_ on: Bool) {
        if !on {
            if let observer = keyboardObserver { NotificationCenter.default.removeObserver(observer) }
            keyboardObserver = nil
            return
        }
        guard keyboardObserver == nil else { return }
        // Bắn cả khi mở, đóng và đổi cỡ (thanh gợi ý, bàn phím emoji)
        keyboardObserver = NotificationCenter.default.addObserver(
            forName: UIResponder.keyboardWillChangeFrameNotification, object: nil, queue: .main
        ) { [weak self] note in
            self?.reportFrame(note)
        }
    }

    private func reportFrame(_ note: Notification) {
        guard let webView = bridge?.webView, let window = webView.window,
              let endFrame = (note.userInfo?[UIResponder.keyboardFrameEndUserInfoKey] as? NSValue)?.cgRectValue else { return }
        let duration = (note.userInfo?[UIResponder.keyboardAnimationDurationUserInfoKey] as? NSNumber)?.doubleValue ?? 0.25
        let keyboard = webView.convert(endFrame, from: window.screen.coordinateSpace)
        var data: [String: Any] = ["durationMs": Int(duration * 1000)]
        if webView.bounds.maxY - keyboard.minY > NativeKeyboardPlugin.minKeyboardOverlap {
            // Trang bắt đầu dưới vùng an toàn phía trên (contentInset 'always')
            data["visibleHeight"] = Double(keyboard.minY - webView.scrollView.adjustedContentInset.top)
        }
        notifyListeners("frame", data: data)
    }

    // MARK: - Giữ trang đứng yên

    private func setPageLocked(_ locked: Bool) {
        guard locked else {
            offsetObservation = nil
            return
        }
        guard offsetObservation == nil, let scrollView = bridge?.webView?.scrollView else { return }
        offsetObservation = scrollView.observe(\.contentOffset, options: [.initial, .new]) { [weak self] view, _ in
            guard let self = self, !self.isRestoringOffset else { return }
            let rest = CGPoint(x: -view.adjustedContentInset.left, y: -view.adjustedContentInset.top)
            guard abs(view.contentOffset.x - rest.x) > 0.5 || abs(view.contentOffset.y - rest.y) > 0.5 else { return }
            self.isRestoringOffset = true
            view.contentOffset = rest
            self.isRestoringOffset = false
        }
    }

    // MARK: - Thanh mũi tên / dấu tích phía trên bàn phím

    /// WKWebView không có cách công khai để ẩn thanh này: thay `inputAccessoryView` của view nội dung (giống `@capacitor/keyboard`).
    /// Ngoài chế độ `chat` vẫn trả thanh gốc, vì bàn phím số ở các form cần nút dấu tích để đóng.
    private static func installAccessoryHook() {
        guard !accessoryHookInstalled else { return }
        accessoryHookInstalled = true
        let selector = #selector(getter: UIResponder.inputAccessoryView)
        guard let contentClass = NSClassFromString(["WK", "Content", "View"].joined()),
              let method = class_getInstanceMethod(contentClass, selector) else { return }
        typealias Getter = @convention(c) (AnyObject, Selector) -> UIView?
        let original = unsafeBitCast(method_getImplementation(method), to: Getter.self)
        let replacement: @convention(block) (AnyObject) -> UIView? = { view in
            NativeKeyboardPlugin.accessoryBarHidden ? nil : original(view, selector)
        }
        class_replaceMethod(contentClass, selector, imp_implementationWithBlock(replacement), method_getTypeEncoding(method))
    }
}
