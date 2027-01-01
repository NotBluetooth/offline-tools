import UIKit
import WebKit

final class HapticsBridge: NSObject, WKScriptMessageHandler {
    func userContentController(
        _ userContentController: WKUserContentController,
        didReceive message: WKScriptMessage
    ) {
        guard let event = message.body as? String else { return }
        DispatchQueue.main.async {
            Self.play(event)
        }
    }

    private static func play(_ event: String) {
        switch event {
        case "tap", "mobility":
            impact(.light)
        case "toggle":
            UISelectionFeedbackGenerator().selectionChanged()
        case "test", "impact", "defense":
            impact(.medium)
        case "strong":
            impact(.heavy)
        case "reward", "stage", "success":
            notification(.success)
        case "lose", "error":
            notification(.error)
        case "warning":
            notification(.warning)
        default:
            break
        }
    }

    private static func impact(_ style: UIImpactFeedbackGenerator.FeedbackStyle) {
        let generator = UIImpactFeedbackGenerator(style: style)
        generator.prepare()
        generator.impactOccurred()
    }

    private static func notification(_ type: UINotificationFeedbackGenerator.FeedbackType) {
        let generator = UINotificationFeedbackGenerator()
        generator.prepare()
        generator.notificationOccurred(type)
    }
}
