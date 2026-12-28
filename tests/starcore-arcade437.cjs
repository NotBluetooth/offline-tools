'use strict';
const assert=require('node:assert/strict');
const {ROLES,STAGES,TRACKS,battleEngine,makeTrack,raceEngine}=require('../starcore-arcade437.js');
const rng=()=>.45;
for(let stage=0;stage<STAGES.length;stage++){
 const b=battleEngine(stage,'normal',rng);
 assert(b.spawn(0,0));assert(!b.spawn(0,0));assert(!b.spawn(9,0));assert(!b.spawn(1,3));
 assert.equal(b.units[0].hp,ROLES[0].hp);assert.equal(b.energy[0],85);
 for(let i=0;i<4000&&!b.result;i++){if(i%24===0)b.spawn(i%5,(i>>2)%2);if(i%90===0)b.upgrade();if(i%100===0)b.burst();b.step(.05)}
 assert(['win','lose','draw'].includes(b.result));assert(b.kills>0);assert(b.units.every(u=>Number.isFinite(u.hp)&&u.hp>0));assert(b.energy[0]>=0);
}
const b=battleEngine(0,'normal',rng);b.pulse=100;b.units.push({team:1,id:0,x:450,lane:0,hp:50,max:104});assert(b.burst());assert.equal(b.units[0].hp,2);assert.equal(b.pulse,0);
for(let i=0;i<TRACKS.length;i++){
 const t=makeTrack(i);assert(t.len>1200);assert(Math.hypot(t.point(0).x-t.point(t.len).x,t.point(0).y-t.point(t.len).y)<1e-6);
 const r=raceEngine(i,'normal',rng,1,3);assert.equal(r.racers.length,8);assert.equal(r.player.palette,3);assert(!r.use());r.step(.05);assert.equal(r.player.s,-8);
 r.countdown=0;r.player.item=0;assert(r.use());assert(r.player.boost>0);
 r.player.item=2;assert(r.use());assert(r.player.shield>0);
 r.player.item=1;r.racers[1].s=r.player.s;assert(r.use());assert(r.racers[1].slow>0);
 for(let j=0;j<2200&&!r.result;j++){const p=r.player,cur=t.point(p.s),ahead=t.point(p.s+40),bend=Math.atan2(Math.sin(ahead.yaw-cur.yaw),Math.cos(ahead.yaw-cur.yaw));r.control.steer=Math.max(-1,Math.min(1,-p.lane/25+bend*1.5));r.control.drift=Math.abs(bend)>.20;if(p.item!==null)r.use();r.step(.05)}
 assert(r.result, 'race must finish');assert(r.result.rank>=1&&r.result.rank<=8);assert(r.result.time>0);
 console.log(t.name,r.result);
}
console.log('Battle and race simulation OK');
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../castle-merge-port.js'),'utf8');
const begin=src.lastIndexOf('})(function createEngine');
assert(begin>=0);
const castleFactory=vm.runInNewContext('('+src.slice(begin+3).trim().replace(/\);$/,'')+')');
const c=castleFactory(()=>0);assert.equal(c.names.at(-1),'姫路城');
c.balls.push(c.make(0,150,420),c.make(0,159,420));c.step();assert.equal(c.balls.length,1);assert.equal(c.balls[0].t,1);assert.equal(c.score,1);
c.balls=[c.make(10,160,370),c.make(10,170,370)];c.step();assert.equal(c.balls.length,0);
const launcher=require('../home-launcher.js'),design=require('../design50.js');
let old=launcher.normalize(null);let ids=['castlemerge','starfrontline','starrally'];
old.pages=old.pages.map(p=>p.filter(k=>!ids.includes(k)));old.seen=old.seen.filter(k=>!ids.includes(k));
const updated=launcher.normalize(old);
for(const k of ids)assert(updated.pages.flat().includes(k));
assert(design.matches('castlemerge','築城の陣','puzzle','城'));
assert(design.matches('starfrontline','フロントライン','action','拠点'));
assert(design.matches('starrally','ターボラリー','action','レース'));
console.log('Castle port physics, launcher migration and genre search OK');
