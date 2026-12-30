'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=name=>fs.readFileSync(path.join(root,name),'utf8');

test('STAR CORE loads the feedback layer after the game and motion core',()=>{
 const html=read('game.html');
 assert.ok(html.includes('href="starcore-ux-feedback53.css"'));
 assert.ok(html.includes('src="starcore-ux-feedback53.js"'));
 assert.ok(html.includes('window.__StarCoreUXBridge'));
 assert.ok(html.indexOf('src="motion-juice.js"')<html.indexOf('src="starcore-ux-feedback53.js"'));
});

test('the UI layer animates menu panels, option cards, stage changes and controls without a frame loop',()=>{
 const js=read('starcore-ux-feedback53.js'),css=read('starcore-ux-feedback53.css');
 for(const feature of ['MutationObserver','pointerdown','event.detail===0','sc53-ux-panel-enter','sc53-ux-enter-item','sc53-ux-stage-enter','sc53-ux-tap','bridge.playUi'])
  assert.ok(js.includes(feature),feature);
 assert.ok(!/requestAnimationFrame|setInterval|setTimeout/.test(js),'UI effects must not add persistent frame/timer work');
 assert.match(css,/@keyframes sc53-panel-enter/);
 assert.match(css,/@keyframes sc53-button-tap/);
 assert.match(css,/@media\s*\(prefers-reduced-motion:\s*reduce\)/);
});

test('every statically named STAR CORE sound cue is routed to an existing sample or authored cue',()=>{
 const game=read('game.html');
 const start=game.indexOf('function sfx(name,o={})'),end=game.indexOf('// Live charge layer',start);
 assert.ok(start>=0&&end>start);
 const base=game.slice(start,end);
 const cases=new Set([...base.matchAll(/case\s+'([^']+)'/g)].map(m=>m[1]));
 const cueStart=game.indexOf('const cues433='),cueEnd=game.indexOf('}); const baseSfx433',cueStart);
 assert.ok(cueStart>=0&&cueEnd>cueStart);
 const cueBlock=game.slice(cueStart,cueEnd);
 const cues=new Set([...cueBlock.matchAll(/(?:'([^']+)'|([A-Za-z_$][\w$]*))\s*:/g)].map(m=>m[1]||m[2]));
 const used=new Set([...game.matchAll(/\bsfx\(\s*'([^']+)'/g)].map(m=>m[1]));
 const missing=[...used].filter(name=>
  !cases.has(name)&&!cues.has(name)&&name!=='warning'&&
  !['gear433:','item433:'].some(prefix=>name===prefix||[...cues].some(key=>key.startsWith(prefix)))
 );
 assert.deepEqual(missing,[]);
 assert.ok(cases.has('dash'),'dash sound must be connected to an existing dodge sample');
});

test('generic UI feedback does not intercept combat controls or override reduced-motion settings',()=>{
 const js=read('starcore-ux-feedback53.js'),game=read('game.html');
 assert.ok(js.includes('[data-key]'));
 assert.ok(js.includes('.actions,.stickZone,.pad,.ft-guest-pad'));
 assert.ok(js.includes('reduced.matches'));
 assert.ok(game.includes("case 'dash':samplePlay('dodge'"));
});
