'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=name=>fs.readFileSync(path.join(root,name),'utf8');

test('iOS wrapper builds a WKWebView and registers the haptics message handler',()=>{
 const swift=read('ios/Sources/OfflineApp.swift');
 assert.match(swift,/WKWebViewConfiguration/);
 assert.match(swift,/controller\.add\(context\.coordinator, name: "offlineHaptics"\)/);
 assert.match(swift,/WKScriptMessageHandler/);
 assert.match(swift,/message\.frameInfo\.isMainFrame/);
 assert.match(swift,/message\.frameInfo\.securityOrigin\.host/);
 assert.match(swift,/runJavaScriptAlertPanelWithMessage/);
 assert.match(swift,/runJavaScriptConfirmPanelWithMessage/);
 assert.match(swift,/runJavaScriptTextInputPanelWithPrompt/);
});

test('native haptics accept only the documented event set and map to UIKit feedback',()=>{
 const swift=read('ios/Sources/OfflineApp.swift');
 for(const type of ['tap','toggle','test','impact','mobility','reward','defense','stage','lose']){
  assert.ok(swift.includes('"'+type+'"'),type+' event is accepted');
 }
 assert.match(swift,/UIImpactFeedbackGenerator/);
 assert.match(swift,/UISelectionFeedbackGenerator/);
 assert.match(swift,/UINotificationFeedbackGenerator/);
 assert.match(swift,/applicationState == \.active/);
});

test('the native project pins the trusted HTTPS site and declares location permission text',()=>{
 const project=read('ios/project.yml');
 assert.match(project,/OFFLINEBaseURL: https:\/\/notbluetooth\.github\.io\/offline-tools\//);
 assert.match(project,/NSLocationWhenInUseUsageDescription/);
 assert.match(project,/IPHONEOS_DEPLOYMENT_TARGET: "16\.0"/);
});
