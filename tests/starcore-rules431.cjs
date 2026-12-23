'use strict';
const { test }=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),R=require('../starcore-rules431.js');
const actors=(count=8)=>Array.from({length:count},(_,id)=>({id,x:100+id*140,y:280,zone:4,hp:12,death:0}));
function fx(){return {contact:()=>true,capture:a=>a.death=999,rescue:a=>a.death=0,freeze:()=>{},thaw:()=>{},stun:()=>{},shield:()=>{},item:()=>{}};}
test('tag: random initial tagger, three seconds of freeze, no damage, no jail, time loser',()=>{
 const a=actors(),r=R.create('tag',a,{duration:10},()=>0),f=fx();a[1].x=a[0].x+10;R.step(r,a,.01,f);assert.equal(r.tagger,1);assert.equal(a[1].freeze431-r.elapsed,3);assert.equal(R.locked(a[1],r.elapsed),true);assert.equal(R.item(r,a[1],'speed',a,f),false);assert.equal(a[1].hp,12);a[0].x=5000;R.step(r,a,2.8,f);assert.equal(r.tagger,1);R.step(r,a,.21,f);assert.equal(R.locked(a[1],r.elapsed),false);R.step(r,a,8,f);assert.equal(r.result.loser,1);assert.equal(r.result.winners.length,7);
});
test('police: can capture, rescue collaboratively, immunity, stun, both outcomes and side swaps',()=>{
 const a=actors(),r=R.create('police',a,{duration:9,swap:true},()=>.1),f=fx();r.jail={zone:4,x:1400,y:280};a[1].x=a[0].x+5;R.step(r,a,.05,f);assert.ok(a[1].caught431);for(const id of [3,5])a[id].x=1400;R.step(r,a,1.3,f);assert.ok(!a[1].caught431);assert.ok(a[1].grace431>r.elapsed);a[5].x=a[2].x+5;assert.ok(R.hit(r,a[5],a[2],f));assert.ok(R.locked(a[2],r.elapsed));R.step(r,a,9,f);assert.equal(r.result.team,1);
 const b=actors(),s=R.create('police',b,{round:2,swap:true,totals:r.totals},()=>0);s.jail=r.jail;assert.notEqual(a[0].team431,b[0].team431);for(const p of b.filter(p=>p.team431===1)){p.caught431=true;p.death=999;}R.step(s,b,.05,f);assert.equal(s.result.team,0);assert.equal(s.totals[1],2);
});
test('capsule exclusivity, one-hit shield, real banana and decoy records, role key',()=>{
 const a=actors(),r=R.create('police',a,{},()=>0),f=fx();r.jail={zone:4,x:1400,y:280};R.item(r,a[1],'big',a,f);assert.ok(a[1].caps431.big);R.item(r,a[1],'mini',a,f);assert.equal(a[1].caps431.big,0);R.item(r,a[1],'shield',a,f);a[1].x=a[0].x+10;R.step(r,a,.05,f);assert.equal(a[1].caught431,false);assert.equal(a[1].caps431.shield,0);R.item(r,a[0],'key',a,f);assert.ok(r.jail.keyUntil>r.elapsed);R.item(r,a[0],'decoy',a,f);assert.equal(r.decoys.length,1);R.item(r,a[1],'banana',a,f);assert.equal(r.items.length,1);
});
test('war requires sustained enemy base occupation; defenders prevent capture',()=>{
 const a=actors(),r=R.create('war',a,{duration:60},()=>0),f=fx();r.bases=[{team:0,zone:4,x:500,y:300,hold:0},{team:1,zone:4,x:1400,y:300,hold:0}];for(const p of a){p.zone=8;}a[1].zone=a[0].zone=4;a[1].x=a[0].x=500;a[1].y=a[0].y=300;R.step(r,a,20,f);assert.equal(r.bases[0].hold,0);a[0].zone=8;R.step(r,a,18,f);assert.equal(r.result.team,1);assert.equal(r.result.reason,'敵本陣制圧');
});
test('Sekigahara real offline map passes existing validator and expanded compiler; no downloaded assets',()=>{
 const m=require('../starcore-mode-maps431.js')[0],C=require('../field-stage-workshop.js'),S=require('../starcore-combat-model444.js');C.validate(m);assert.ok(m.cities.some(c=>c.name==='関ケ原町'));assert.ok(m.stations.length>0);const x=S.compileExpanded(m);assert.equal(x.zones.length,25);assert.deepEqual(x.world,[4150,1760]);assert.ok(x.zones.some(z=>z.spawnPoints458.length>0));
});
test('actual Field Trial coin scatter conserves count, prevents excessive multi-hit loss and returns pickupable items',()=>{
 const html=fs.readFileSync(require.resolve('../game.html'),'utf8'),part=html.slice(html.indexOf('function finalCoin431('),html.indexOf('const damage431=ftDamage;'));
 const api=new Function(`
 const z={id:4,items:[],obs:[]},ft={phase:'final',rule:'coin',elapsed:5,zone:4,zones:{4:z}},a={x:480,y:330,zone:4,coins:6,score:6,id:0,face:0};
 const TAU=Math.PI*2,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),ft431Clear=(q,obs,r)=>obs.every(o=>Math.hypot(q.x-o.x,q.y-o.y)>=r+o.r),ft431FreePoint=()=>({x:120,y:220}),ftItem=(z,kind,x,y,extra)=>z.items.push({kind,x,y,...extra}),ring=()=>{},sparks=()=>{},sfx=()=>{};
 `+part+`return {a,z,ft,hit:()=>finalCoin431(a)};`)();
 assert.equal(api.hit(),4);assert.equal(api.a.coins,2);assert.equal(api.a.score,2);assert.equal(api.z.items.length,4);assert.equal(api.hit(),0);api.ft.elapsed+=1;assert.equal(api.hit(),2);assert.equal(api.z.items.length,6);assert.equal(api.a.coins,0);assert.ok(api.z.items.every(q=>q.kind==='coin'&&q.scatter.ready<q.scatter.ownerReady&&q.x>=78&&q.x<=882));
});
test('original inline engine integration: one boss spawn, coin combat, native rules, no new render loop',()=>{
 const html=fs.readFileSync(require.resolve('../game.html'),'utf8');for(const m of html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi))if(m[1].trim())new vm.Script(m[1]);
 assert.ok(html.includes("if(z.id===4){wave=1+Math.floor(Math.random()*TOTAL)"));assert.ok(html.includes('e===f.singleBoss431'));assert.ok(html.includes('if(ft?.phase===\'final\'&&ft.rule===\'boss\')return []'));assert.ok(html.includes('R431.step(r,f.actors,dt,modeFx431())'));assert.ok(html.includes('ft40Direction(a,q,z)'));assert.ok(html.includes('ftStart(opts);const f=ft'));assert.ok(!fs.readFileSync(require.resolve('../starcore-rules431.js'),'utf8').includes('requestAnimationFrame'));
});
