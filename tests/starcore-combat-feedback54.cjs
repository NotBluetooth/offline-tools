'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const read=name=>fs.readFileSync(path.join(root,name),'utf8');

test('main STAR CORE forwards every real sound cue to the visual feedback layer before the mute guard',()=>{
 const game=read('game.html'),start=game.lastIndexOf('sfx=function(name,o={})');
 assert.ok(start>=0,'final sound wrapper exists');
 const dispatch=game.indexOf("window.dispatchEvent(new CustomEvent('starcore:cue'",start);
 const cueLookup=game.indexOf('const cue=cues433[name]',start);
 assert.ok(dispatch>start&&cueLookup>dispatch,'visual events must fire before final cue lookup and mute checks');
 assert.ok(game.includes('<link rel="stylesheet" href="starcore-combat-feedback54.css">'));
 assert.ok(game.includes('<script src="starcore-combat-feedback54.js"></script>'));
 assert.ok(game.indexOf('src="starcore-ux-feedback53.js"')<game.indexOf('src="starcore-combat-feedback54.js"'));
 assert.ok([...game.matchAll(/\bsfx\s*\(/g)].length>=150,'the shared hook must cover the existing combat, stage and reward cue calls');
});

test('combat feedback stays inside the gameplay viewport and respects display strength',()=>{
 const js=read('starcore-combat-feedback54.js'),css=read('starcore-combat-feedback54.css');
 for(const key of ['starcore:cue','impact','mobility','reward','defense','stage','sc54-feedback-layer','animationend','animationcancel','maxActive','visibilitychange','pagehide','prefers-reduced-motion','bridge?.effectsLevel','sc457-field-viewport'])
  assert.ok(js.includes(key),key);
 for(const key of ['sc54-point-impact','sc54-point-mobility','sc54-point-reward','sc54-point-defense','sc54-point-stage','z-index:2','contain:paint','pointer-events:none'])
  assert.ok(css.includes(key),key);
 assert.ok(css.includes('@media(prefers-reduced-motion:reduce)'));
 assert.match(js,/const maxActive=4/,'feedback elements stay strictly bounded');
 assert.match(js,/Math\.max\(0,Math\.min\(1,value\)\)/,'weak/strong intensity is clamped and respected');
 assert.match(js,/return null;/,'unknown sounds do not fall through to a visual category');
 assert.doesNotMatch(js,/position:\s*fixed|2147482000/,'no viewport-wide overlay or extreme z-index');
 assert.match(js,/return null;\n\}/,'unknown sounds fall through to no effect');
 assert.doesNotMatch(css,/position:\s*fixed|z-index:\s*2147482|brightness\(/,'no full-screen top layer or canvas-wide brightness flash');
 assert.doesNotMatch(js,/requestAnimationFrame|setInterval|setTimeout/,'event feedback must not add a game loop or timer');
 assert.doesNotMatch(js,/https?:\/\//,'no external requests or assets');
});
test('Frontline and Turbo Rally feedback no longer bleach the entire gameplay canvas',()=>{
 const css=read('starcore-arcade437.css');
 assert.ok(css.includes('scarc-impact')&&css.includes('scarc-finish'));
 assert.match(css,/box-shadow/);
 assert.doesNotMatch(css,/@keyframes scarc-(?:pause|impact|ko|heal|pulse|spawn|upgrade|lane|intro|countdown|start|drift|boost|shield|pickup|rank|finish)\{[^}]*filter:/,'gameplay feedback must not wash out the full canvas');
});
test('all generated feedback cue names already exist in the offline sound bank',()=>{
 const sound=read('motion-sound.js'),game=read('game.html');
 const motionNames=['start','countdown','go','pause','resume','confirm','tab','rankUp','goal45','success','toggleOn','move','wind','hit','win','draw','lose'];
 for(const name of motionNames)assert.ok(new RegExp("\\b"+name+"\\s*:").test(sound),'missing offline synthesized cue '+name);
 const nativeNames=['slash','hit','heavy','counter','spin','burst','kill','explode','bossfall','damage','prism','element','perfect','clear','full','jump','air','land','wave','dash','dodge','charge','burrow433','emerge433','gem','pickup','crate','coin','coinScatter433','part433','scroll433','legendEquip433','legendBreak433','legendDrop433','item433','gear433','guard','shieldStart433','shieldBreak433','shieldEnd433','freeze433','thaw433','stun433','net433','capture433','rescue433','revive433','wingBuff433','buffEnd433','heal433','healBeam433','radar433','smoke433','start','ready','lose','win','finish','resultBlast433','resultLaunch433','resultLand433','ko433','event433','score433','warning','opponent','terrain433','box433'];
 for(const name of nativeNames)assert.ok(game.includes(name),'missing main-game cue '+name);
});

test('Frontline and Turbo Rally react to actual battle and race state changes without extra simulation loops',()=>{
 const arcade=read('starcore-arcade437.js'),css=read('starcore-arcade437.css');
 for(const key of ['function eventFeedback()','new WeakSet()',"e.kind==='hit'","e.kind==='heal'","e.kind==='ko'","s.fx","function setLane(","function spawnRole(","function upgradeSupply(","function corePulse()","function fireItem()",'previousCountdown','previousDrift','previousItem','previousShield','previousSlow',"kind:'collision'",'lastCollision','cue(\'stage\',400)','s.result.rank','ctx.clean.push'])
  assert.ok(arcade.includes(key),key);
 for(const key of ['scarc-impact','scarc-heal','scarc-ko','scarc-pulse','scarc-countdown','scarc-drift','scarc-boost','scarc-shield','scarc-pickup','scarc-rank','scarc-finish'])
  assert.ok(css.includes(key),key);
 assert.ok(css.includes('prefers-reduced-motion:reduce'));
 assert.ok(arcade.includes("ctx.sound(paused?'pause':'resume')"));
 assert.ok(arcade.includes("cue(s.result.rank===1?'win':'lose',0)"));
});

test('the feedback layer leaves the original canvas combat and audio models intact',()=>{
 const game=read('game.html'),rig=read('starcore-rig.js'),models=read('starcore-modes430.js'),sound=read('motion-sound.js');
 assert.ok(game.includes('window.StarCoreRig'));
 assert.ok(rig.includes('function draw('));
 assert.ok(models.includes('const JOBS='));
 assert.ok(sound.includes('Original synthesized sound library'));
 assert.ok(game.includes("window.__StarCoreUXBridge=Object.freeze"));
});


test('spin-off sound cues are authored in the same offline sound bank',()=>{
 const arcade=read('starcore-arcade437.js'),sound=read('motion-sound.js');
 const names=['pause','resume','confirm','tab','rankUp','stage','goal45','win','draw','lose','start','countdown','go','wind','move','hit','success','toggleOn'];
 for(const name of names)assert.ok(new RegExp("\\b"+name+"\\s*:").test(sound),'missing spin-off sound '+name);
 for(const name of ["cue('start'","cue('countdown'","cue('go'","cue('rankUp'","cue('goal45'","cue('toggleOn'","cue(s.result.rank===1?'win':'lose',0)"])
  assert.ok(arcade.includes(name),name);
});


test('STAR CORE boot scripts compile and the stage-menu route stays separate from the UX bridge',()=>{
 const game=read('game.html'),blocks=[...game.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)];
 let parsed=0;
 for(let i=0;i<blocks.length;i++)if(blocks[i][1].trim()){new vm.Script(blocks[i][1],{filename:'game.html:inline-'+i});parsed++;}
 assert.ok(blocks.length>=40&&parsed>=4,'all non-empty inline scripts should be included in the syntax pass');
 assert.ok(game.includes("else if(FT437_CUSTOM.some(m=>m.id===new URLSearchParams(location.search).get('stage')))ftMenu();window.__StarCoreUXBridge=Object.freeze"),'stage routing must finish before exposing the UX bridge');
 assert.ok(!game.includes('new URLSearcwindow.__StarCoreUXBridge'),'the old broken insertion must not return');
});
