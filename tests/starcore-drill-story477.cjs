'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'..','game.html'),'utf8');
const line=prefix=>{const v=src.split('\n').find(l=>l.trimStart().startsWith(prefix));assert.ok(v,prefix);return v;};
const section=(start,end)=>{const i=src.indexOf(start),j=src.indexOf(end,i+1);assert.ok(i>=0&&j>i,start);return src.slice(i,j);};
function drillModel(field){
 // Fresh weapon registry: use the production scheduler, drill definition and wrappers.
 const filename=require.resolve('../starcore-copy-gear445.js');delete require.cache[filename];const C445=require(filename);
 const code=`
 const FORM447={};let now=0,zone=0,ft=${field?'{}':'null'},p={x:100,y:300},a=p,hits=0;
 const sc445Now=()=>now,sc445Zone=()=>zone,sc445Pos=a=>a,sc445Playing=()=>true,sc445Range=(a,e)=>e;
 const ring=()=>{},sparks=()=>{},sfx=()=>{};
 function sc445Weapon(a){return C445.get(ft?a.weapon34:a.copy445,now);}
 function sc445Equip(a,k,now){const w=C445.equip(k,now);if(!w)return false;if(ft)a.weapon34=w;else a.copy445=w;return true;}
 function sc445Event(a,w,ev){if(ev.kind==='burst')hits++;}
 function sc445Attack(a,mode,angle){const w=sc445Weapon(a);return !!(w&&C445.start(w,now,mode,angle,zone));}
 `+section('const form447Ids=','// Reach, startup multiplier')+line('function bur447(')+line('const eq447=')+line('const event447=')+line('const attackGear447=')+`
 return {a,now:()=>now,equip:k=>sc445Equip(a,k,now),start:()=>sc445Attack(a,'normal',0),get:()=>sc445Weapon(a),bur:()=>bur447(a),hits:()=>hits,
 tick(dt){now+=dt;const w=sc445Weapon(a);if(w)for(const ev of C445.due(w,now,zone))sc445Event(a,w,ev);},changeZone(){zone++;}};
 `;
 return new Function('C445',code)(C445);
}
test('Drill supports repeated bursts for exactly 35 seconds in story and Field Trial',()=>{
 for(const field of [false,true]){
  const m=drillModel(field);assert.ok(m.equip('gearDrill'));const w=m.get();
  assert.equal(w.uses,-1);assert.equal(w.until,35);
  assert.ok(m.start());m.tick(.1);assert.ok(m.bur());assert.equal(m.start(),false);
  m.tick(1);assert.equal(m.hits(),1);assert.equal(m.bur(),false);assert.equal(m.get(),w);
  m.tick(.2);assert.ok(m.start());m.tick(1.2);assert.equal(m.hits(),2);assert.equal(m.get(),w);
  assert.equal(w.until,35);assert.equal(w.uses,-1);
  m.tick(32);assert.equal(m.start(),false,'cannot extend limit to finish a late attack');assert.equal(w.until,35);
  m.tick(1);assert.equal(m.get(),null);assert.equal(m.bur(),false);assert.equal(m.start(),false);
 }
});
test('Drill stops burrowing on room change or weapon replacement without losing the timer',()=>{
 for(const field of [false,true]){
  const m=drillModel(field);m.equip('gearDrill');m.start();m.tick(.1);assert.equal(m.bur(),true);
  const w=m.get();m.changeZone();assert.equal(m.bur(),false);m.tick(1.2);assert.equal(m.hits(),0);assert.equal(m.get(),w);
  assert.ok(m.start());m.tick(.1);assert.equal(m.bur(),true);m.equip('gearHammer');assert.equal(m.bur(),false);assert.equal(m.a.drill447,0);
 }
});
function roomModel(kind,direction,u,jumpZ=0,jumpV=0,fallT=0,until=30,field=false,boss=false){
 const code=`
 let p={jumpZ,jumpV,fallT,form447:kind?{kind,until}:null},ft=field?{}:null,played=10,storyTime=3,marching=true,round=0,scrollCam=0,scrollCamY=0,entered=null;
 let particles=[],rings=[],texts=[],debris=[],slashes=[],ghost=[],dust=[],shockFlashes=[],streaks=[],prisms=[],prismLabels=[],powerItems=[],roadCrates=[],terrain,roadProps=[[],[]],arenaTime=1,linesFx=[],shots=[],swordWaves=[],gems=[],flying=[],clearT=1;
 let updateRush;const routeDir=()=>direction,sc445Now=()=>played,roadU=()=>geoUV(direction,p).u,bossRound=()=>boss?1:2,enterBoss=()=>entered='boss',launchGroup=()=>entered='arena',resetAthletics=()=>{p.jumpZ=p.jumpV=p.fallT=0;},resolveTerrain=()=>{},clampPlayer=()=>{};
 `+line('function geoVertical(');
 const pieces=['function geoXY(','function geoUV(','function geoTravelDelta(','function f447(','function storyHover477(','updateRush=function(dt){storyTime='].map(line);
 return new Function('kind','direction','u','jumpZ','jumpV','fallT','until','field','boss',code+'\n'+pieces.join('\n')+`
 Object.assign(p,geoXY(direction,u,300));const oldForm=p.form447;
 const result=updateRush(.1);return {result,entered,round,marching,form:p.form447,oldForm,jumpZ:p.jumpZ,jumpV:p.jumpV};`)(kind,direction,u,jumpZ,jumpV,fallT,until,field,boss);
}
test('Wing and Ball enter the next enemy room or boss while still transformed in all directions',()=>{
 for(const kind of ['wing','ball'])for(const d of ['left','right','up','down']){
  const u=d==='up'||d==='down'?536:600;
  assert.equal(roomModel(kind,d,u-1,48,0).result,false);
  for(const boss of [false,true]){
   const m=roomModel(kind,d,u,48,0,0,30,false,boss);
   assert.equal(m.result,true);assert.equal(m.entered,boss?'boss':'arena');assert.equal(m.round,1);assert.equal(m.marching,false);
   assert.equal(m.form,m.oldForm);assert.equal(m.form.until,30);assert.equal(m.jumpZ,0);
  }
 }
});
test('Ordinary jumps, expired forms, and falling cannot bypass the entrance; grounded forms still enter',()=>{
 for(const kind of [null,'steelBall','wheel','jelly','ghost','needle']){
  assert.equal(roomModel(kind,'right',600,0).result,true);
  assert.equal(roomModel(kind,'right',600,24).result,false);
 }
 assert.equal(roomModel('wing','right',600,48,0,1).result,false);
 assert.equal(roomModel('wing','right',600,48,0,0,9).result,false);
 assert.equal(roomModel('wing','right',600,48,0,0,30,true).result,false);
});
