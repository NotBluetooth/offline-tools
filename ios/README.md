# OFFLINE for iPhone

This is the native iOS host for the existing OFFLINE web app.

- The app opens the same HTTPS origin as the PWA and uses WKWebView's persistent website data store. Safari / Home Screen PWA storage is separate; existing local data is not automatically copied into this native app.
- JavaScript sends named haptic events through the `offlineHaptics` WebKit message handler.
- The Swift bridge maps taps, selections, rewards, impacts, and results to UIKit haptic feedback generators.

## Build

1. Open `ios/OFFLINE.xcodeproj` in Xcode on a Mac.
2. Choose the `OFFLINE` scheme and an iPhone target.
3. In Signing & Capabilities, select a development team for your own device.
4. Build and run.

The GitHub Actions workflow compiles the project for the iOS Simulator without signing. Installing on a physical iPhone requires Xcode signing with an Apple development team. This repository does not contain signing certificates or provisioning profiles.

The ordinary Safari / Home Screen PWA remains available and unchanged as a web app. iOS haptics from game events require this native WKWebView host; Safari does not expose the general Web Vibration API.
