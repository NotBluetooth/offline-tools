import SwiftUI

@main
struct OFFLINEApp: App {
    var body: some Scene {
        WindowGroup {
            OfflineWebView()
                .ignoresSafeArea()
        }
    }
}
