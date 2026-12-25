import UIKit
import WebKit
import Capacitor

/// Capacitor 6+ không còn tự quét plugin nội bộ của app (chỉ đọc `packageClassList` của plugin npm).
/// Plugin viết trực tiếp trong app phải được đăng ký thủ công tại đây, nếu không JS sẽ báo "not implemented on ios".
class MainViewController: CAPBridgeViewController {
    /// Giữ tham chiếu mạnh: `WKWebView.navigationDelegate` chỉ là weak
    private var webViewErrorGuard: WebViewErrorGuard?
    /// Theo dõi URL WebView (cập nhật cả khi JS pushState) để tắt vuốt quay lại ở trang gốc
    private var urlObservation: NSKeyValueObservation?

    /// Trang gốc của app (trùng server.url của Capacitor): vuốt quay lại ở đây không làm gì (iOS không cho app tự thoát)
    private static let rootPath = "/app/dashboard"

    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(NativeTrackingPlugin())
        bridge?.registerPluginInstance(NativeCallPlugin())
        bridge?.registerPluginInstance(NativeMediaPlugin())
        bridge?.registerPluginInstance(NativeFilePlugin())
        bridge?.registerPluginInstance(NativeKeyboardPlugin())
        installWebViewErrorGuard()
        // Vuốt từ mép trái/phải để quay lại/đi tới trong lịch sử WebView (mặc định WKWebView tắt), trừ ở trang gốc
        urlObservation = webView?.observe(\.url, options: [.initial, .new]) { webView, _ in
            webView.allowsBackForwardNavigationGestures = !MainViewController.isRootPage(webView.url)
        }
    }

    private static func isRootPage(_ url: URL?) -> Bool {
        guard var path = url?.path else { return false }
        while path.count > 1 && path.hasSuffix("/") { path.removeLast() }
        return path == rootPath
    }

    /// Thay delegate điều hướng của Capacitor bằng proxy có lọc lỗi (xem `WebViewErrorGuard`)
    private func installWebViewErrorGuard() {
        guard let webView = webView,
              let capacitorDelegate = webView.navigationDelegate,
              let config = bridge?.config else { return }

        let errorGuard = WebViewErrorGuard(
            original: capacitorDelegate,
            serverURL: config.serverURL,
            errorPageURL: config.errorPathURL
        )
        webViewErrorGuard = errorGuard
        webView.navigationDelegate = errorGuard
    }
}
