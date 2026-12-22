'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'..','game.html'),'utf8');
const line=prefix=>{const v=src.split('\n').find(l=>l.trimStart().startsWith(prefix));assert.ok(v,prefix);return v;};
const section=(start,end)=>{const i=src.indexOf(start),j=src.indexOf(end,i+1);assert.ok(i>=0&&j>i,start);return src.slice(i,j);};
function model(){
 const setup=`
 let ft={phase:'field',elapsed:0,actors:[],zone:0},p={},t=0;const TAU=Math.PI*2,clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),angleDelta=(a,b)=>b-a,chargeTime=()=>1;
 const FT_SWORDS={leo:{reach:1.2,atk:1.1}},ft458Metric=()=>1,ft03Stats=()=>({atk:2,reach:90,speed:218,max:12});let ftStats=ft03Stats;
 const ftApply=()=>{},sfx=()=>{},ftAnnounce=()=>{},ring=()=>{};
 `;
 const code=setup+section('const FT04_ITEMS=','const FT04_RULE_HINT=')+section('function ft04Use(','const ft04Collect=')+line('const ft04Stats=ftStats;')+section('function ft443RenderPose(','function ft04Critical(')+section('function motionPose(','function drawDirectionalRig(')+line('function sc445Range(')+`
 const actor=(id)=>({id,x:100,y:158,face:0,hp:12,max:12,zone:0,buffs:{},levels:{},pose:{}});
 const a=actor(0),b=actor(1);ft.actors=[a,b];
 function pose(actor,y){actor.y=y;p=ft443RenderPose(actor,90,ft.elapsed);return motionPose();}
 return {a,b,pose,stats:ftStats,use:ft04Use,range:sc445Range,pool:FT04_POOL,items:FT04_ITEMS,config:FT476_BIG,scale:ftBigScale476,
 local(y){p={...ft443RenderPose(a,90,0),y};delete p.ftBigScale476;return motionPose();},
 story(y){const old=ft;ft=null;p={...ft443RenderPose(a,90,0),y};const v=motionPose();ft=old;return v;},
 tick(dt){for(const a of ft.actors)for(const k in a.buffs||{})a.buffs[k]=Math.max(0,a.buffs[k]-dt);}
 };
 `;
 return new Function(code)();
}
test('field fighter scale stays constant at all coordinates, for player and rival; story depth remains',()=>{
 const m=model();
 for(const a of [m.a,m.b])for(const y of [158,250,334,510])assert.equal(m.pose(a,y).scale,1);
 for(const y of [158,510])assert.equal(m.local(y).scale,1);
 assert.notEqual(m.story(158).scale,m.story(510).scale);
});
test('green crate capsule grows actor and actual stats, refreshes without stacking, then expires',()=>{
 const m=model();assert.equal(m.items.big.name,'ビッグカプセル');assert.equal(m.pool.filter(k=>k==='big').length,1);
 for(const a of [m.a,m.b]){
  assert.equal(m.use(a,{kind:'big'}),true);assert.equal(a.buffs.big,18);
  assert.equal(m.pose(a,158).scale,1.4);assert.equal(m.pose(a,510).scale,1.4);
  assert.equal(m.stats(a).atk,2.5);assert.equal(m.stats(a).reach,117);assert.equal(m.stats(a).speed,218);
  assert.equal(m.range(a,{kind:'arc',r:100}).r,130);assert.equal(m.range(a,{kind:'lunge',r:100}).r,100);
 }
 assert.equal(m.local(334).scale,1.4);
 m.tick(8);m.use(m.a,{kind:'big'});assert.equal(m.a.buffs.big,18);assert.equal(m.stats(m.a).atk,2.5);
 m.tick(10);assert.equal(m.scale(m.b),1);assert.equal(m.stats(m.b).reach,90);assert.equal(m.scale(m.a),1.4);
 m.tick(8);assert.equal(m.scale(m.a),1);assert.equal(m.stats(m.a).atk,2);assert.equal(m.range(m.a,{kind:'arc',r:100}).r,100);
});
test('capsule does not stack with tank and is absent on KO; existing snapshot and reset paths retain buff state correctly',()=>{
 const m=model();m.use(m.a,{kind:'big'});m.a.death=3;assert.equal(m.scale(m.a),1);assert.equal(m.stats(m.a).atk,2);
 m.a.death=0;m.a.sword='gigan';assert.equal(m.scale(m.a),1);assert.equal(m.stats(m.a).reach,90);
 assert.match(line('function sc09PlainActor('),/'buffs'/);
 assert.match(line('function ft04ResetTemp('),/a\.buffs=\{\}/);
 assert.match(line('const ft04Death=ftDeath;'),/a\.buffs=\{\}/);
 assert.match(src,/for\(const k in a\.buffs\|\|\{\}\)a\.buffs\[k\]=Math\.max\(0,a\.buffs\[k\]-dt\)/);
});
