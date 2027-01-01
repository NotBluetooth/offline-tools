'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const rootPath=path.resolve(__dirname,'..');
const read=name=>fs.readFileSync(path.join(rootPath,name),'utf8');

function makeRuntime({supported=true,enabled=true,isEmergency=false,native=false}={}){
 const calls=[],listeners=[];
 const window={
  navigator:supported&&!native?{vibrate(pattern){calls.push(pattern);return true}}:{},
  webkit:native?{messageHandlers:{offlineHaptics:{postMessage(message){calls.push(message)}}}}:{}
 };
 const root={OfflineHaptics:null};
 const document={hidden:false,addEventListener(type,fn){listeners.push([type,fn])},querySelector(){return null}};
 const body={classList:{contains(){return isEmergency}}};
 const context={root,window,document,body,route:isEmergency?'home':'other',read:()=>({haptics:enabled})};
 const source=read('ui41.js');
 const start=source.indexOf('const hapticProfiles=');
 const end=source.indexOf('const timers=',start);
 assert.ok(start>=0&&end>start,'common haptics layer exists');
 vm.runInNewContext(source.slice(start,end),context);
 return {api:root.OfflineHaptics,calls,listeners,context};
}
function target({id='',toggle=false}={}){
 return {
  id,disabled:false,
  getAttribute(){return null},
  matches(selector){return toggle&&selector.includes('input[type="checkbox"]')},
  closest(){return null}
 };
}

test('settings default haptics on and expose a user test control',()=>{
 const app=read('app.js');
 assert.match(app,/defaults18=\{haptics:true,/);
 assert.match(app,/check\('haptics','スマホの振動を有効にする'\)/);
 assert.match(app,/id="testHaptics"/);
 assert.match(app,/closest\?\.\('#testHaptics'\)/);
 assert.match(app,/h\?\.supported\(\)/);
});

test('Android-style browser feedback uses guarded Vibration API and respects the setting',async()=>{
 const runtime=makeRuntime();
 assert.equal(runtime.api.supported(),true);
 assert.equal(runtime.api.enabled(),true);
 assert.equal(runtime.api.tap(target()),true);
 assert.deepEqual(runtime.calls,[8]);
 assert.equal(runtime.api.tap(target({toggle:true})),false,'global cooldown suppresses rapid repeat');
 await new Promise(resolve=>setTimeout(resolve,90));
 assert.equal(runtime.api.tap(target({toggle:true})),true);
 assert.deepEqual(runtime.calls,[8,12]);
 const off=makeRuntime({enabled:false});
 assert.equal(off.api.tap(target()),false);
 assert.deepEqual(off.calls,[]);
});

test('iOS native wrapper is detected without navigator.vibrate and receives haptic messages',async()=>{
 const runtime=makeRuntime({supported:false,native:true});
 assert.equal(runtime.api.supported(),true);
 assert.equal(runtime.api.enabled(),true);
 assert.equal(runtime.api.test(),true);
 assert.equal(runtime.calls.length,1);
 assert.equal(runtime.calls[0].type,'test');
 await new Promise(resolve=>setTimeout(resolve,90));
 assert.equal(runtime.api.tap(target()),true);
 assert.equal(runtime.calls.length,2);
 assert.equal(runtime.calls[1].type,'tap');
 const off=makeRuntime({enabled:false,native:true});
 assert.equal(off.api.test(),false);
 assert.deepEqual(off.calls,[]);
});

test('SOS activation and emergency mode never trigger vibration',()=>{
 const runtime=makeRuntime({native:true,supported:false});
 assert.equal(runtime.api.tap(target({id:'showSOS'})),false);
 assert.deepEqual(runtime.calls,[]);
 const emergency=makeRuntime({isEmergency:true,native:true,supported:false});
 assert.equal(emergency.api.tap(target()),false);
 assert.deepEqual(emergency.calls,[]);
});

test('unsupported browsers safely no-op without pretending to vibrate',()=>{
 const runtime=makeRuntime({supported:false});
 assert.equal(runtime.api.supported(),false);
 assert.equal(runtime.api.test(),false);
 assert.equal(runtime.api.tap(target()),false);
 assert.deepEqual(runtime.calls,[]);
});

test('STAR CORE routes combat event classes through native iOS or browser feedback',()=>{
 const ui=read('starcore-ux-feedback53.js');
 const shared=read('ui41.js');
 const combat=read('starcore-combat-feedback54.js');
 assert.equal(ui.includes('hapticUi'),false,'common controller owns UI haptics; avoid duplicate vibrations');
 assert.equal(ui.includes('navigator.vibrate'),false);
 assert.match(shared,/window\.webkit\?\.messageHandlers\?\.offlineHaptics/);
 assert.match(shared,/window\.navigator\?\.vibrate/);
 assert.match(combat,/impact:\{pattern:\d+,cooldown:\d+\}/);
 assert.match(combat,/mobility:\{pattern:\d+,cooldown:\d+\}/);
 assert.match(combat,/reward:\{pattern:\[[^\]]+\],cooldown:\d+\}/);
 assert.match(combat,/hapticFeedback\(kind,name\)/);
 assert.match(combat,/prefs\.haptics===false/);
 assert.match(combat,/root\.webkit\?\.messageHandlers\?\.offlineHaptics/);
 assert.match(combat,/root\.navigator\?\.vibrate/);
});

test('release version is synchronized across the updater and visible launchers',()=>{
 const index=read('index.html');
 const games=read('games.html');
 const update=read('update.js');
 assert.ok(index.includes('VERSION / 4.3.27'));
 assert.ok(games.includes('Ver.4.3.27'));
 assert.ok(update.includes("const CURRENT='4.3.27'"));
});

test('installer embeds the exact current updater and release version',()=>{
 const install=read('install.html');
 const update=read('update.js');
 assert.ok(install.includes(update.trim()));
 assert.ok(install.includes('更新ページの版：4.3.27（'));
});
