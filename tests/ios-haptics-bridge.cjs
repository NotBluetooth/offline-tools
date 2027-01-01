'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

const source=fs.readFileSync(path.join(__dirname,'..','haptics-bridge.js'),'utf8');

function load(windowObject){
 const context={window:windowObject};
 context.globalThis=context;
 vm.runInNewContext(source,context);
 return windowObject.OfflineNativeHaptics;
}

test('native iOS bridge receives semantic haptic events',()=>{
 const events=[];
 const api=load({
  navigator:{},
  webkit:{messageHandlers:{offlineHaptics:{postMessage:value=>events.push(value)}}}
 });
 assert.equal(api.isNative(),true);
 assert.equal(api.supported(),true);
 assert.equal(api.play('reward'),true);
 assert.deepEqual(events,['reward']);
});

test('Android Web Vibration API remains supported as a fallback',()=>{
 const patterns=[];
 const api=load({navigator:{vibrate:value=>{patterns.push(value);return true}}});
 assert.equal(api.isNative(),false);
 assert.equal(api.supported(),true);
 assert.equal(api.play('stage'),true);
 assert.equal(JSON.stringify(patterns),JSON.stringify([[12,24,12]]));
});

test('unsupported browsers safely return false',()=>{
 const api=load({navigator:{}});
 assert.equal(api.isNative(),false);
 assert.equal(api.supported(),false);
 assert.equal(api.play('tap'),false);
});
