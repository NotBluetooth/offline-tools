# OFFLINE iOS アプリ

Safari / iPhone版ChromeのWebページでは、ゲーム中の任意のタイミングでiPhoneの触覚エンジンを呼び出せません。このターゲットはWKWebViewを使うiOSアプリの土台で、Web側からの許可済みメッセージをUIKitの触覚フィードバックへ変換します。

## ビルド

macOSとXcodeが必要です。

```sh
brew install xcodegen
cd ios
xcodegen generate --spec project.yml
open OFFLINE.xcodeproj
```

Xcodeで `OFFLINE` ターゲットのSigning設定を選択し、利用するApple Developer Teamで署名してiPhoneにインストールします。署名設定や配布用証明書はリポジトリに含めません。

GitHub ActionsではiOS Simulator向けのビルド検証を行います。Simulatorのビルド成功は、実機の触覚動作確認や署名済みアプリの配布を意味しません。実機での最終確認が必要です。

## 動作

- 配信中のOFFLINEサイトをHTTPSで開き、既存のService Worker / オフライン保存を利用します。初回起動・初回保存には通信が必要です。
- Web側の `offline-settings-v18` の振動設定がOFFなら、UIとSTAR COREはメッセージを送信しません。
- ネイティブ側はメインフレームかつ許可したサイトのメッセージだけを受け付けます。
- UIKitの軽いタップ、選択、衝撃、成功、失敗フィードバックへ分類します。iPhoneの触覚はAndroidの任意時間の振動パターンとは異なります。
- SOS画面は既存どおり触覚フィードバックを送信しません。

サイトURLを変更する場合は、`project.yml` の `OFFLINEBaseURL` を正しいHTTPS URLに変更してください。
