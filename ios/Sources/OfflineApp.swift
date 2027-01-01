import SwiftUI
import UIKit
import WebKit

@main
struct OfflineApp: App {
    var body: some Scene {
        WindowGroup {
            OfflineWebContainer()
        }
    }
}

private enum OfflineConfiguration {
    static var baseURL: URL {
        let configured = Bundle.main.object(forInfoDictionaryKey: "OFFLINEBaseURL") as? String
        guard
            let configured,
            let url = URL(string: configured),
            url.scheme == "https",
            url.host != nil
        else {
            return URL(string: "https://notbluetooth.github.io/offline-tools/")!
        }
        return url
    }
}

struct OfflineWebContainer: UIViewRepresentable {
    func makeCoordinator() -> OfflineWebCoordinator {
        OfflineWebCoordinator(baseURL: OfflineConfiguration.baseURL)
    }

    func makeUIView(context: Context) -> WKWebView {
        let controller = WKUserContentController()
        controller.add(context.coordinator, name: "offlineHaptics")

        let configuration = WKWebViewConfiguration()
        configuration.userContentController = controller
        configuration.allowsInlineMediaPlayback = true

        let webView = WKWebView(frame: .zero, configuration: configuration)
        webView.navigationDelegate = context.coordinator
        webView.uiDelegate = context.coordinator
        webView.allowsBackForwardNavigationGestures = true
        webView.scrollView.contentInsetAdjustmentBehavior = .automatic
        context.coordinator.webView = webView
        webView.load(URLRequest(
            url: OfflineConfiguration.baseURL,
            cachePolicy: .useProtocolCachePolicy,
            timeoutInterval: 30
        ))
        return webView
    }

    func updateUIView(_ uiView: WKWebView, context: Context) {
        // The web app manages its own navigation and state; no SwiftUI props need syncing.
    }

    static func dismantleUIView(_ webView: WKWebView, coordinator: OfflineWebCoordinator) {
        webView.configuration.userContentController.removeScriptMessageHandler(forName: "offlineHaptics")
        webView.navigationDelegate = nil
        webView.uiDelegate = nil
        coordinator.webView = nil
    }
}

@MainActor
final class OfflineWebCoordinator: NSObject, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler {
    private let baseURL: URL
    weak var webView: WKWebView?
    private var lastHapticAt: TimeInterval = 0

    init(baseURL: URL) {
        self.baseURL = baseURL
        super.init()
    }

    private func isTrustedAppURL(_ url: URL) -> Bool {
        guard
            url.scheme?.lowercased() == "https",
            url.host?.lowercased() == baseURL.host?.lowercased()
        else {
            return false
        }
        return url.path == baseURL.path || url.path.hasPrefix(baseURL.path)
    }

    func webView(
        _ webView: WKWebView,
        decidePolicyFor navigationAction: WKNavigationAction,
        decisionHandler: @escaping (WKNavigationActionPolicy) -> Void
    ) {
        guard let url = navigationAction.request.url else {
            decisionHandler(.cancel)
            return
        }

        if isTrustedAppURL(url) {
            decisionHandler(.allow)
            return
        }

        if ["https", "http", "mailto", "tel"].contains(url.scheme?.lowercased() ?? "") {
            UIApplication.shared.open(url)
        }
        decisionHandler(.cancel)
    }

    func webView(
        _ webView: WKWebView,
        createWebViewWith configuration: WKWebViewConfiguration,
        for navigationAction: WKNavigationAction,
        windowFeatures: WKWindowFeatures
    ) -> WKWebView? {
        guard let url = navigationAction.request.url else { return nil }
        if isTrustedAppURL(url) {
            webView.load(URLRequest(url: url))
        } else if ["https", "http", "mailto", "tel"].contains(url.scheme?.lowercased() ?? "") {
            UIApplication.shared.open(url)
        }
        return nil
    }

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard
            message.name == "offlineHaptics",
            message.frameInfo.isMainFrame,
            message.frameInfo.securityOrigin.protocol == "https",
            message.frameInfo.securityOrigin.host.lowercased() == baseURL.host?.lowercased(),
            let payload = message.body as? [String: Any],
            let type = payload["type"] as? String,
            ["tap", "toggle", "test", "impact", "mobility", "reward", "defense", "stage", "lose"].contains(type)
        else {
            return
        }

        playHaptic(type)
    }

    private func playHaptic(_ type: String) {
        guard UIApplication.shared.applicationState == .active else { return }

        let now = ProcessInfo.processInfo.systemUptime
        guard now - lastHapticAt >= 0.055 else { return }
        lastHapticAt = now

        switch type {
        case "tap":
            let generator = UIImpactFeedbackGenerator(style: .light)
            generator.prepare()
            generator.impactOccurred(intensity: 0.38)
        case "toggle":
            let generator = UISelectionFeedbackGenerator()
            generator.prepare()
            generator.selectionChanged()
        case "test", "reward", "stage":
            let generator = UINotificationFeedbackGenerator()
            generator.prepare()
            generator.notificationOccurred(.success)
        case "impact":
            let generator = UIImpactFeedbackGenerator(style: .medium)
            generator.prepare()
            generator.impactOccurred(intensity: 0.72)
        case "mobility":
            let generator = UIImpactFeedbackGenerator(style: .soft)
            generator.prepare()
            generator.impactOccurred(intensity: 0.42)
        case "defense":
            let generator = UIImpactFeedbackGenerator(style: .rigid)
            generator.prepare()
            generator.impactOccurred(intensity: 0.58)
        case "lose":
            let generator = UINotificationFeedbackGenerator()
            generator.prepare()
            generator.notificationOccurred(.error)
        default:
            break
        }
    }
}
