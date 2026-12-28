/* Executes the actual game.html script and simulation under a deterministic DOM/canvas shim.
   Not a replacement for visual/audio, device or Service Worker tests. */
const fs=require('fs'),vm=require('vm'),path=require('path');process.chdir(path.resolve(__dirname,'..'));
const noop=()=>{},proxy=(o={})=>new Proxy(o,{get:(a,k)=>k in a?a[k]:noop,set:(a,k,v)=>(a[k]=v,true)});
const ctx=proxy({canvas:null,getTransform:()=>({a:1,b:0,c:0,d:1,e:0,f:0}),measureText:s=>({width:String(s).length*9}),createLinearGradient:()=>proxy(),createRadialGradient:()=>proxy(),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4),width:w,height:h}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4),width:w,height:h}),isPointInPath:()=>false});

class El {
 constructor(tag='div'){this.tagName=tag.toUpperCase();this.style=proxy();this.dataset={};this.children=[];this.classList=proxy({contains:()=>false});this.value='';this.hidden=false;this.width=960;this.height=560;this.clientWidth=960;this.clientHeight=560;this.scrollHeight=0;this.textContent='';this.id='';this._html='';this.checked=false;this._attrs={};this.nodeType=1;}
 get innerHTML(){return this._html}set innerHTML(s){this._html=s;this.children=[];}
 querySelector(s){if(!this._map)this._map=new Map();if(!this._map.has(s))this._map.set(s,new El(s.includes('canvas')?'canvas':'div'));return this._map.get(s);}
 querySelectorAll(s){return [];} append(...xs){this.children.push(...xs);}appendChild(x){this.append(x);return x;}remove(){}removeChild(){}replaceChildren(...xs){this.children=xs;}insertBefore(x){this.children.push(x);return x;}setAttribute(k,v){this._attrs[k]=v;}getAttribute(k){return this._attrs[k]??null;}removeAttribute(k){delete this._attrs[k];}hasAttribute(k){return k in this._attrs;}addEventListener(){}removeEventListener(){}getContext(){return ctx;}getBoundingClientRect(){return {x:0,y:0,left:0,top:0,right:960,bottom:560,width:960,height:560};}focus(){}click(){}matches(){return false;}closest(){return null;}contains(){return false;}cloneNode(){return new El(this.tagName);} scrollTo(){}setPointerCapture(){}releasePointerCapture(){}hasPointerCapture(){return false;}
}
const doc=new El('document');doc.createElement=t=>new El(t);doc.getElementById=k=>doc.querySelector('#'+k);doc.documentElement=new El('html');doc.body=new El('body');doc.head=new El('head');doc.readyState='complete';doc.visibilityState='visible';doc.fonts={ready:Promise.resolve()};doc.createTextNode=t=>({textContent:t});doc.createElementNS=(ns,t)=>new El(t);
let rng=731;const math=Object.create(Math);math.random=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296;};
const store=new Map();const box={console,document:doc,navigator:{userAgent:'Node test',getGamepads:()=>[],maxTouchPoints:0},localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)},sessionStorage:{getItem:()=>null,setItem:noop},location:{search:'',protocol:'http:',href:'http://localhost/game.html',origin:'http://localhost',pathname:'/game.html'},history:proxy(),performance:{now:()=>0},screen:{width:960,height:560,orientation:{type:'landscape-primary',addEventListener:noop}},innerWidth:960,innerHeight:560,devicePixelRatio:1,URL,URLSearchParams,TextDecoder,TextEncoder,Uint8Array,Uint32Array,Uint8ClampedArray,ArrayBuffer,DataView,atob,btoa,Intl,Date,Math:math,Promise,Map,Set,WeakMap,Image:class{constructor(){this.width=0;this.height=0;this.complete=false;}},Option:class extends El{constructor(text,value){super('option');this.textContent=text;this.value=value;}},HTMLElement:El,HTMLCanvasElement:El,Element:El,DOMMatrix:class{},ResizeObserver:class{observe(){} disconnect(){}},MutationObserver:class{observe(){}disconnect(){}},requestAnimationFrame:()=>1,cancelAnimationFrame:noop,setTimeout:()=>1,clearTimeout:noop,setInterval:()=>1,clearInterval:noop,addEventListener:noop,removeEventListener:noop,matchMedia:()=>({matches:false,addListener:noop,addEventListener:noop,removeEventListener:noop}),getComputedStyle:()=>proxy({getPropertyValue:()=>'',fontSize:'16px'}),fetch:()=>Promise.reject(new Error('offline')),alert:noop,confirm:()=>false,crypto:require('crypto').webcrypto};
box.window=box;box.self=box;box.globalThis=box;const c=vm.createContext(box);
const html=fs.readFileSync('game.html','utf8'), scripts=[...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)];
for(const [_,attrs,code] of scripts){const src=attrs.match(/src="([^"]+)"/);if(src){if(src[1].startsWith('motion-')||['game-bgm52.js','lobby.js','friend34.js','award-effects72.js','offline-trophies.js','trophy-collection.js','match-config.js'].includes(src[1]))continue;try{vm.runInContext(fs.readFileSync(src[1],'utf8'),c,{filename:src[1]});}catch(e){console.error(src[1],e.message);throw e;}}else if(code.length>100000){const inject=`window.__native431Test={edge444:ft433Edge,bad486:badPickup486,repair486:repairFleet486,berthEscape486:berthEscape486,exit486:ft40Exit,steer486:cpuSteer486,route487,landClear487,waterClear487,routeWaypoint487,sail487:sailCpu486,rangedChoice487,fire487:ft34Fire,direction487:ft40Direction,cpuSteer486,skip486:cpuResetGoal486,clearHull486:clearHull439,boatClear486:boatClear486,boatWater486:boatWater486,steerBoat486:steerBoat486,boatOf486:boatOf439,speed486:ftStats,syncFleet486:syncFleet439,bombLaunch485:launchBomb448,bombTick485:bombStep448,addHazard485:addHazard432,missileLaunch485:ft31Launch,missileTick485:ft31MissileTick,tankAttack485:ft08ImpactNow,missileBlast485:ft31Blast,fieldKey485:fieldEnemyKey485,fieldClamp485:fieldClamp485,statusMove485:ft34UpdateStatus,launch485:launch466,worldClear484:sc445Clear,targets484:fieldTargets484,artShots484:tickArtShots483,rebase484:fieldRebase484,view484:fieldView484,render484:fieldRenderList484,cross484:ft433Cross,artStart484:scArtStart,artState484:()=>scArt,artTick484:scArtTick,waveTick484:updateSwordWaves,resolve444:resolveTerrain,cover444:coverHeight475,rivalTick444:ftRivalTick,move444:ft458Move,height444:groundWorld474,withHeight444:(fn,run)=>{const saved=groundWorld474;try{groundWorld474=fn;return run();}finally{groundWorld474=saved;}},rivalMove444:(a,dx,dy,dt)=>{const saved=ftInput;try{ftInput=q=>q===a?{x:dx,y:dy,attack:false,dash:false}:saved(q);ftRivalTick(a,dt);}finally{ftInput=saved;}},save443:saveField443,resume443:resumeField443,read443:readSave443,wear443:wearFleet443,range443:boatRange443,expire443:expireSupplies443,stamp443:expiryStamp443,pose443:motionPose,beam443:()=>C445.kits.gearBeam,shots443:()=>sc445Shots(),mapList:()=>window.__fieldTrial.availableMaps(),complete:(a,k)=>ft29Equip(a,k,true),world:ft458World,local:ft458Local,wet:wet439,board:board439,fleetMove:fleetMove439,launch:launch442,wheelWater:wheelWater442,rivalJump:(a)=>{const saved=ft05Think;try{ft05Think=()=>({dx:0,dy:0,attackNow:false,dashNow:true});ftRivalTick(a,1/60);}finally{ft05Think=saved;}},firstWet:firstWet440,drownTick:drownTick440,mapFrame:mapFrame440,respawn:ftRespawn,ground:ground474,green:(f)=>green439(f,true),finishField:()=>ft04Finish('field'),finishResult:()=>ft04Finish('result'),spawns:ft431Spawns,place:placeWorld439,actorskin:()=>FT04_SKINS,pickupCommit:(a,k)=>ft07Commit(a,{q:{kind:k}}),pickup:sc459Pickup,rivalArt:startRivalArt483,rivalArtTick:tickRivalArt483,geometry:gearGeometry483,weaponContact:weaponContact483,weaponPose:weaponPose483,gearHeld:(a)=>heldPose483(a,sc445Weapon(a),sc445Now()),formVec:vec447,wheelSpeed:wheelSpeed483,formSpecial:(a)=>special465(a,a.form447,sc445Pos(a),sc445Now()),formJump:wheelJump483,allowed:ft05ItemAllowed,use:ft04Use,onlineStart:startOnline481,onlineSnapshot:sc09Snapshot,onlineAccept:acceptOnline481,onlineEncode:onlineEncode481,onlinePeers:()=>ftPeers,onlineActions:()=>remoteActions481(ft),onlineGuest:(q,s)=>{const old=ftGuest,host=ft;try{ft=null;q.ctx=g;q.snap=s;q.received=performance.now();ftGuest=q;return sc09GuestRender(q);}finally{ftGuest=old;ft=host;}},onlineSend:sc09Send,region:()=>ft436Active,air:()=>airSlash(),jump:()=>jump(false,true),athletics:dt=>updateAthletics(dt),waves:()=>swordWaves,attack:(h)=>attack(h),dismiss:dismiss432,form:equip447,element:ft34EquipElement,elementHit:ft34ElementHit,gearEquip:(a,k)=>sc445Equip(a,k,ft.elapsed),resolve:(a)=>resolveTerrain(a,17),move:(a,dx,dy)=>playerCombatMove(a,dx,dy,17),trail:trailForm432,hazards:()=>ft.hazards432,hazardTick:tickHazards432,slap:slap432,possess:possess447,possessMob:possessMob433,ghostMob:ghostMob433,contact:contact447,ghostTick:ghostTick433,event:i=>ftEvent(i),spawnAt:(z,boss)=>ft31SpawnAt(z,boss),formAction:(a)=>action462(a,a.form447,sc445Pos(a),sc445Now()),formTick:a=>tickForm441(a,a.form447,sc445Pos(a),sc445Now()),formPaths:formPaths441,wingAngles:(face)=>{const saved=g.rotate,angles=[];try{g.rotate=x=>angles.push(x);wingRig441({moving:false},face,1);return angles;}finally{g.rotate=saved;}},box:sc445Box,crateSound:()=>{const saved=[osc,noise,allowSfx,sound,sfxVolume],out=[];try{osc=(...args)=>out.push(["osc",...args]);noise=(...args)=>out.push(["noise",...args]);allowSfx=()=>true;sound=true;sfxVolume=1;const results={};for(const k of ["wood","red","green","rare","fake"]){out.length=0;crateCue441(k,480);results[k]=JSON.stringify(out);}sound=false;out.length=0;crateCue441("wood",480);return {results,muted:out.length};}finally{[osc,noise,allowSfx,sound,sfxVolume]=saved;}},charge:()=>chargeTime(),stats:ftStats,flightVel:scFlightVelocity,cancel:cancelSword432,startArena431,startMode431,mode:()=>ft,player:()=>p,actors:()=>ft.actors,enemies:()=>enemies,setState:s=>state=s,getState:()=>state,tick:dt=>ftTick(dt),update:dt=>update(dt),draw:()=>draw(),support:a=>arenaSupport431(a),ability:a=>modeAbility431(a),tunnel:a=>modeTunnel431(a),think:(a,z,dt)=>ft05Think(a,z,ftStats(a),dt),supply:()=>supply432(ft),legend:(a,k)=>ft29Equip(a,k,false),shatter:(a,z,angle,reach,all)=>ft29Shatter(a,z,angle,reach,all),gearEvent:(a,w,e)=>sc445Event(a,w,e),projectile:dt=>sc445ProjectileStep(dt),cueTest:()=>{const saved=[osc,noise,audioReady,allowSfx,sound,sfxVolume],out=[];try{osc=(...args)=>out.push(args);noise=(...args)=>out.push(args);audioReady=()=>true;allowSfx=()=>true;sound=true;sfxVolume=1;const results={};for(const name of Object.keys(cues433)){out.length=0;sfx(name,{x:480});results[name]=JSON.stringify(out);}sound=false;out.length=0;sfx("legendBreak433");return {results,muted:out.length};}finally{[osc,noise,audioReady,allowSfx,sound,sfxVolume]=saved;}},status:k=>ft29Status(k),scrolls:()=>scrolls432(),unlock:id=>unlockScroll432(id),fall:(a,v)=>fall470(a,10,v),mobReward:(a,e)=>ftMobReward(a,e),final:rule=>ftFinal(rule),gear:(a,mode,angle)=>sc445Attack(a,mode,angle),gearTick:a=>sc445Tick(a),netTick:dt=>ft34ProjectileTick(dt),break:(a,ev,angle)=>sc445Break(a,ev,angle),press:k=>press(k),release:k=>release(k),enter:(...args)=>ftEnter(...args),damage:(a,n,by)=>ftDamage(a,n,by),hit:(e,n)=>hit(e,n),mob:(a,e,n)=>ft08DamageMob(a,e,n),kill:(a,by)=>ftDeath(a,by),finish:()=>arenaFinish431(ft.arena431),sync:dt=>arenaSync431(ft.arena431,dt),title:()=>title(),pause:()=>pause(),ftStart,ftFinal,spawn:()=>ftSpawnMob(4,true,true)};`;let pos=code.lastIndexOf('})();');const patched=code.slice(0,pos)+inject+code.slice(pos);vm.runInContext(patched,c,{filename:'game.html'});}else if(!attrs.includes('sc-orientation')&&!attrs.includes('sc-boot'))vm.runInContext(code,c,{filename:'inline'});}
const t=box.__native431Test;
const {test}=require('node:test'),assert=require('node:assert/strict'),M=box.StarCoreModes430;
const base={mode:'deluxe',event:'basket',jobs:['sword','hammer','wing','healer'],humans:1,difficulty:2};
const play=(config=base)=>{t.startArena431(config);const f=t.mode();f.intro=null;return f;};
const updates=n=>{for(let i=0;i<n;i++)t.update(1/30);};
const at=(a,x,y)=>{a.x=x;a.y=y;a.air=0;a.inv=0;if(!a.id)Object.assign(t.player(),{x,y,jumpZ:0,jumpV:0,inv:0});};
test('actual native engine boots and every Deluxe event starts, simulates, draws, finishes, and replays',()=>{
 assert.equal(box.__starCoreBooted,true);
 for(const e of M.EVENTS)for(const team of [false,true]){
  const f=play({...base,event:e.id,team});assert.equal(f.phase,'final');assert.equal(f.arena431.m.event,e.id);assert.equal(f.zones[4].items.length,0);assert.equal(f.zones[4].boxes.length,0);
  const expiry=f.actors[1].weapon34.until;updates(180);assert.equal(f.actors[1].weapon34.until,expiry,'permanent job expiry must not reset every frame');assert.ok(f.arena431.m.t>0,e.id);
  assert.ok(f.actors.every(a=>Number.isFinite(a.x+a.y+a.hp)),e.id);t.draw();if(!f.arena431.m.result){f.arena431.m.time=.01;updates(1);}
  assert.ok(f.arena431.m.result,e.id);assert.equal(f.phase,'result');t.draw();t.title();
 }
 const f=play();t.pause();assert.equal(t.getState(),'pause');t.title();assert.notEqual(t.mode(),f);
});
test('native team combat and sword shield, wing buff, healer recovery, permanent gear and drill damage',()=>{
 let f=play({...base,team:true});let [a,b,c,d]=f.actors;at(a,400,300);at(b,442,300);at(c,420,305);at(d,800,450);
 const hp=c.hp;t.damage(c,2,0);assert.equal(c.hp,hp);assert.ok(t.support(a));t.damage(c,2,1);assert.equal(c.hp,hp);assert.equal(f.arena431.m.actors[0].shieldHP,18);t.damage(c,3,1);assert.ok(f.arena431.m.actors[0].breakTime>0);assert.ok(c.hp<hp);
 assert.ok(t.support(c));assert.equal(f.arena431.m.actors[0].buff,6);assert.equal(t.support(c),false);
 f=play({...base,team:true,jobs:['healer','beam','drill','hammer']});[a,b,c,d]=f.actors;at(a,400,300);at(c,440,302);c.hp=3;assert.ok(t.support(a));assert.ok(c.hp>6);
 // Native gear projectile persists across frames, its expiry must stay identical.
 at(b,450,300);at(a,610,300);f.zones[4].obs=[];assert.ok(t.gear(b,'dash',0));updates(10);assert.ok(f.gearShots445.some(s=>s.owner===1)||a.hp<a.max);
 const fixed={x:c.x+30,y:c.y,r:15,arenaFragile431:false},fragile={x:c.x+36,y:c.y+12,r:15,arenaFragile431:true};f.zones[4].obs=[fixed,fragile];t.break(c,{kind:'burst',r:120,break:true},0);assert.ok(f.zones[4].obs.includes(fixed));
});
test('three native hunter bosses, rewards, team reviving and complete defeat',()=>{
 const key='starcore-430-hunter-progress-v1';store.set(key,JSON.stringify({funds:12,levels:{beam:2},records:{old:7}}));
 for(const boss of ['sentinel','prism','storm']){
  const f=play({...base,mode:'hunters',boss,jobs:['healer','drill','parasol','beam'],levels:{beam:2}});assert.ok(f.arena431.boss.arenaBoss431);assert.equal(f.actors[3].max,10);
  const a=f.actors[0],b=f.actors[1];at(a,400,300);at(b,430,300);t.kill(b);assert.equal(b.death,999);assert.ok(t.support(a));updates(1);assert.equal(b.death,0);
  updates(120);t.draw();t.mob(f.actors[2],f.arena431.boss,10000);updates(1);assert.ok(f.arena431.m.result?.rank);assert.equal(f.phase,'result');t.title();
 }
 assert.ok(JSON.parse(store.get(key)).funds>12);assert.equal(JSON.parse(store.get(key)).records.old,7);assert.equal(JSON.parse(store.get(key)).levels.beam,2);
 const f=play({...base,mode:'hunters',boss:'sentinel'});for(const a of f.actors)t.kill(a);updates(1);assert.equal(f.arena431.m.result.reason,'全員戦闘不能');
});
test('actual native chase and war on all maps, 8–16 actors, tunnel and tag freeze, net capture, results',()=>{
 const maps=['castle431','factory431','forest431','island431'];
 for(const mapId of maps)for(const mode of ['police','tag']){
  t.startMode431({mode431:mode,count:mapId==='island431'?16:8,duration:300,mapId,side:'police',rule:'death',cpuDifficulty:3,locals:0});const f=t.mode(),r=f.mode431;f.intro=null;
  assert.equal(f.zones.length,25);assert.ok(f.actors.length>=8);assert.equal(f.map436,mapId);
  if(mode==='police'){
   const a=f.actors[0],b=f.actors.find(v=>v.team431!==a.team431);b.zone=a.zone;b.local=true;at(a,380,320);at(b,445,320);t.player().face=0;f.zones[a.zone].obs=[];b.inv=0;
   assert.ok(t.ability(a));assert.ok(f.projectiles34.some(q=>q.kind==='net431'));for(let i=0;i<20&&!b.caught431;i++)t.netTick(.02);assert.ok(b.caught431,'net capture uses real shared projectile collision');
  }else{const a=f.actors[r.tagger],b=f.actors.find(v=>v.id!==r.tagger);b.zone=a.zone;at(a,380,320);at(b,387,320);f.zones[a.zone].obs=[];box.StarCoreRules431.step(r,f.actors,.03,{contact:()=>true,freeze:()=>{},thaw:()=>{}});assert.ok(f.actors[r.tagger].freeze431>r.elapsed);}
  updates(30);if(!r.result){r.time=.01;updates(1);}assert.ok(r.result);assert.equal(f.phase,'result');t.draw();t.title();
 }
 t.startMode431({mode431:'war',count:12,duration:360,mapId:'sekigahara431',side:'west',rule:'death',cpuDifficulty:4});const f=t.mode(),r=f.mode431;f.intro=null;assert.equal(f.map436,'sekigahara431');assert.equal(f.actors[0].team431,1);updates(60);t.draw();r.time=.01;updates(1);assert.ok(r.result);t.title();
});
test('actual Field Trial final spawns a single boss and cannot spawn the next one',()=>{
 t.ftStart({final:true,rule:'boss',count:4,locals:0});const f=t.mode();f.intro=null;assert.ok(f.singleBoss431);assert.equal(t.enemies().filter(e=>e.type==='boss'&&e.hp>0).length,1);assert.equal(t.spawn(),null);t.mob(f.actors[1],f.singleBoss431,10000);assert.ok(f.finishSeq||f.phase==='result');const scores=f.actors.map(a=>a.damage);updates(150);assert.deepEqual(f.actors.map(a=>a.damage),scores);
});
test('factory terrain has moving platforms and timed underground routes with locked controls',()=>{
 t.startMode431({mode431:'tag',count:8,duration:300,mapId:'factory431',rule:'death',cpuDifficulty:2});const f=t.mode(),r=f.mode431;f.intro=null;
 assert.ok(r.motionProps.some(d=>d.kind==='platform'));assert.ok(r.motionProps.some(d=>d.kind==='door'));
 const platform=r.motionProps.find(d=>d.kind==='platform'),x=platform.ref.x;
 const route=r.tunnels[0],a=f.actors[0];t.enter(route.a.zone,route.a.x,route.a.y);at(a,route.a.x,route.a.y);
 assert.ok(t.tunnel(a));assert.ok(box.StarCoreRules431.locked(a,r.elapsed));t.press('KeyC');assert.equal(t.player().jumpV,0);
 updates(12);assert.equal(a.zone,route.a.zone);updates(35);assert.equal(a.zone,route.b.zone);assert.ok(!a.tunnelTarget431);assert.notEqual(platform.ref.x,x);assert.ok(!t.tunnel(a));t.title();
});
test('field stock replenishes slowly, natural upgrades spawn, and a KO drops at most one mob reward',()=>{
 t.ftStart({duration:300,legend:'none',cpuDifficulty:'world'});const f=t.mode();f.intro=null;const z=f.zones[f.zone];const a=f.actors[0];
 for(const q of f.zones){q.boxes=[];q.items=[];}f.elapsed=3;t.supply();assert.ok(z.items.some(q=>q.natural432));assert.equal(f.zones.flatMap(q=>q.boxes).length,0);
 f.elapsed=30;t.supply();const boxes=f.zones.flatMap(q=>q.boxes);assert.ok(boxes.length>0);assert.ok(boxes.some(q=>q.type==='red'));t.supply();assert.equal(f.zones.flatMap(q=>q.boxes).length,boxes.length);
 const n=z.items.length;t.mobReward(a,{ftMob:true,ftZone:z.id,x:a.x,y:a.y,type:'boss'});assert.ok(z.items.length-n<=1);
 a.levels.flight=50;assert.ok(t.fall(a,-200)>-200);t.title();
});
test('native legend drop lasts, Gigantes initializes, coalition legendary equipment survives KO, contested CPU fights',()=>{
 t.ftStart({duration:300,legend:'none',cpuDifficulty:'world'});let f=t.mode();f.intro=null;let a=f.actors[1];t.legend(a,'leo');a.inv=0;const zone=f.zones[a.zone];t.kill(a,0);assert.equal(t.status('leo'),'ground');assert.ok(zone.items.some(q=>q.sword==='leo'&&q.expires432>f.elapsed));t.title();
 t.ftStart({final:true,rule:'gigan',count:4});f=t.mode();f.intro=null;assert.equal(f.rule,'gigan');assert.ok(f.actors[f.gigan].sword==='gigan');a=f.actors.find(a=>a.id!==f.gigan);t.legend(a,'hydra');a.inv=0;t.kill(a,f.gigan);assert.equal(a.sword,'hydra');t.title();
 t.ftStart({final:true,rule:'hill',count:4,cpuDifficulty:'world'});f=t.mode();f.intro=null;let [p,a1,a2]=f.actors;for(const [i,v] of [p,a1,a2].entries()){v.zone=4;at(v,480+i*4,335);v.cd=0;v.inv=0;v.protection=0;}f.zones[4].obs=[];const r=t.think(a1,f.zones[4],.033);assert.ok(r.attackNow||r.dashNow||Math.hypot(r.dx,r.dy)>.1);t.title();
});
test('story scroll storage does not replace prior saves; duplicate pickup grants nothing',()=>{
 const before=store.get('starcore-430-hunter-progress-v1');const n=t.scrolls().length;assert.ok(t.unlock('meteor'));assert.equal(t.scrolls().length,n+1);assert.equal(t.unlock('meteor'),false);assert.equal(store.get('starcore-430-hunter-progress-v1'),before);
});

test('landed legends can be shattered before the 25 second expiry, not during the landing grace period or through walls',()=>{
 t.ftStart({final:true,rule:'death',count:4});const f=t.mode(),z=f.zones[4],a=f.actors[1],b=f.actors[2];f.intro=null;z.obs=[];at(a,480,320);t.legend(a,'leo');a.inv=0;t.kill(a,0);const q=z.items.find(q=>q.sword==='leo');assert.ok(q);at(b,q.x-55,q.y);assert.equal(t.shatter(b,z,0,100),0);f.elapsed+=.7;z.obs=[{x:q.x-27,y:q.y,r:15}];assert.equal(t.shatter(b,z,0,100),0);z.obs=[];assert.ok(t.shatter(b,z,0,100));assert.equal(t.status('leo'),'lost');assert.ok(!z.items.some(q=>q.sword==='leo'));t.title();
});
test('semantic sound cues dispatch distinct synth signatures and obey mute',()=>{
 const {results,muted}=t.cueTest();assert.ok(Object.keys(results).length>=50);assert.equal(new Set(Object.values(results)).size,Object.keys(results).length);assert.equal(muted,0);for(const name of ['legendBreak433','freeze433','thaw433','shieldBreak433','gear433:gearBeam','scroll433'])assert.ok(results[name]&&results[name]!=='[]');
});

test('national and nine distinct enlarged regional atlases start on dry land',()=>{
 const maps=box.StarCoreFieldAtlas439;
 assert.equal(maps.length,10);assert.equal(t.mapList()[0].id,'national439');
 for(const map of maps){assert.ok(map.mask.includes('0')&&map.mask.includes('f')&&map.land.length>0);t.ftStart({duration:300,legend:'none',mapId:map.id});const f=t.mode();f.intro=null;assert.equal(f.map436,map.id);assert.ok(f.actors.every(a=>!f.zones[a.zone].sea458));assert.equal(f.zones.length,1024);assert.equal(t.region().grid,32);assert.equal(f.zones.flatMap(z=>z.boxes).filter(b=>b.type==='green'&&!b.dead).length,3);assert.ok(f.boats439.length>0,map.id+' boats');t.title();}
});
test('sword cancel, aerial pulses, ability dismissal and form elemental immunity',()=>{
 t.ftStart({final:true,rule:'death',count:4});const f=t.mode(),a=f.actors[0],b=f.actors[1],p=t.player();f.intro=null;f.zones[4].obs=[];at(a,450,330);at(b,510,330);
 p.atk=.22;p.tapWindow=.35;p.dc=0;assert.ok(t.cancel(a));assert.equal(p.atk,0);assert.ok(p.dash>0);
 p.dash=p.dc=p.atk=0;p.jumpZ=60;p.jumpV=100;assert.ok(t.air());const before=t.waves().length;for(let i=0;i<25&&p.jumpStrike;i++)t.athletics(.03);assert.equal(t.waves().length-before,1);
 p.dash=p.dc=p.atk=0;p.jumpZ=p.jumpV=0;t.element(a,'fire');assert.ok(t.gearEquip(a,'gearBeam'));assert.ok(t.dismiss(a));assert.equal(a.weapon34,null);assert.equal(a.element34,'fire');assert.ok(t.dismiss(a));assert.equal(a.element34,null);
 t.element(a,'fire');assert.ok(t.form(b,'jelly'));t.elementHit(a,b);assert.ok(!(b.status34?.burn>f.elapsed));assert.ok(t.form(a,'jelly'));t.elementHit(a,b);assert.ok(!(b.status34?.burn>f.elapsed));
 at(a,430,330);at(b,470,330);f.zones[4].obs=[{x:450,y:330,r:20}];t.move(p,60,0,17);assert.equal(p.x,490);
 f.zones[4].obs=[];at(a,430,330);t.trail(a);assert.ok(t.hazards().some(h=>h.kind==='gel'));t.title();
});
test('Leo mobility, default fire and embers; Hydra has long reach, slow charge and no wave',()=>{
 t.ftStart({final:true,rule:'death',count:4});const f=t.mode(),a=f.actors[0],b=f.actors[1],p=t.player();f.intro=null;f.zones[4].obs=[];at(a,450,330);at(b,510,330);
 t.legend(a,'leo');const leo=t.stats(a);assert.ok(t.charge()>=1.35);assert.ok(t.jump());assert.ok(p.jumpV>310);assert.ok(t.flightVel('leo',-100,.1)<t.flightVel(null,-100,.1));p.jumpZ=p.jumpV=0;t.trail(a);assert.ok(t.hazards().some(q=>q.kind==='ember'));t.elementHit(a,b);assert.ok(b.status34.burn>f.elapsed);
 t.legend(a,'hydra');const hydra=t.stats(a);assert.ok(hydra.atk>leo.atk&&hydra.reach>leo.reach&&hydra.speed<leo.speed);assert.ok(t.charge()>=2.15);p.atk=p.dash=0;const n=t.waves().length;t.attack(true);assert.equal(p.legendCharge432?.kind,'hydra');assert.equal(t.waves().length,n);t.title();
});

test('possessed actor has short slap, jelly bomb hits and gel trail slows',()=>{
 t.ftStart({mapId:'region-kanto432',duration:300,legend:'none'});const f=t.mode(),[a,b,c,d]=f.actors,z=f.zones[f.zone];f.intro=null;
 for(const x of [a,b,c,d]){x.zone=f.zone;x.inv=0;x.protection=0;}z.obs=[];at(a,390,330);at(b,440,330);at(c,470,330);at(d,680,330);b.face=0;
 assert.ok(t.form(a,'ghost'));assert.ok(t.possess(a,b));const hp=c.hp,far=d.hp;assert.ok(t.slap(a,b));assert.ok(c.hp<hp);assert.equal(d.hp,far);assert.equal(t.slap(a,b),false);
 assert.ok(t.dismiss(a));at(a,430,330);at(c,495,330);t.player().face=0;assert.ok(t.form(a,'jelly'));a.form447.tap=true;t.formAction(a);assert.ok(t.hazards().some(q=>q.kind==='bomb'));const life=c.hp;
 f.elapsed+=.2;t.hazardTick(.2);assert.ok(c.hp<life);assert.ok(c.gel447>f.elapsed);t.title();
});

test('ghost directly controls a native grunt and boss, slaps, takes damage and releases',()=>{
 t.ftStart({mapId:'region-kanto432',duration:300,legend:'none'});let f=t.mode();f.intro=null;const a=f.actors[0],p=t.player(),land=t.region().zones.find(q=>q.spawnPoints458.some(v=>v.x>300&&v.x<500&&v.y>245&&v.y<420));const zid=t.region().zones.indexOf(land),loc=land.spawnPoints458.find(v=>v.x>300&&v.x<500&&v.y>245&&v.y<420);t.enter(zid,loc.x,loc.y);const z=f.zones[f.zone];z.obs=[];for(const r of f.actors.slice(1))r.local=true;
 for(const boss of [false,true]){
  const b=t.spawnAt(z,boss);assert.ok(b);assert.ok(loc);for(const e of t.enemies())if(e!==b&&!e.ftActor)e.born=10;Object.assign(b,loc,{born:0});at(a,b.x,b.y);p.vx=p.vy=0;assert.ok(t.form(a,'ghost'));if(!boss)t.contact(a);else assert.ok(t.possessMob(a,b));assert.equal(t.ghostMob(a),b);assert.equal(b.ghostOwner433,0);
  const point={x:p.x,y:p.y};t.press('ArrowRight');updates(12);t.release('ArrowRight');assert.equal(b.x,p.x);assert.equal(b.y,p.y);assert.ok(Math.hypot(p.x-point.x,p.y-point.y)>0);
  const victim=t.spawnAt(z,false);victim.born=0;victim.x=p.x+30;victim.y=p.y;p.face=0;a.face=0;victim.hp=100;const before=victim.hp;t.press('KeyZ');t.ghostTick(a);t.release('KeyZ');assert.ok(victim.hp<before,JSON.stringify({p:{x:p.x,y:p.y,face:p.face,air:p.jumpZ},b:{x:b.x,y:b.y},v:{x:victim.x,y:victim.y,hp:victim.hp,born:victim.born,zone:victim.ftZone},form:a.form447&&{next:a.form447.next,tap:a.form447.tap},zone:a.zone,elapsed:f.elapsed}));
  const hp=b.hp,own=a.hp;a.inv=0;p.inv=0;t.damage(a,.5,1);assert.ok(b.hp<hp);assert.equal(a.hp,own);
  assert.ok(t.dismiss(a));assert.equal(b.ghostOwner433,undefined);assert.equal(t.ghostMob(a),undefined);assert.ok(b.hp>0);
 }
 t.title();
});
test('field trial all event types remain finite under simulation and drawing',()=>{
 t.ftStart({mapId:'region-kanto432',duration:300,legend:'none',cpuDifficulty:'world'});const f=t.mode();f.intro=null;
 for(let i=0;i<=36;i++){f.eventTime=0;f.eventClock=100;t.event(i);updates(4);t.draw();assert.ok(f.actors.every(a=>Number.isFinite(a.x+a.y+a.hp)),'event '+i);}
 updates(180);t.draw();f.time=.01;updates(2);assert.ok(f.phase==='final'||f.phase==='result');t.draw();t.title();
});

test('aerial sword emits at most one projectile per jump and only at full HP',()=>{
 t.ftStart({final:true,rule:'death',count:4});const f=t.mode(),p=t.player(),a=f.actors[0];f.intro=null;f.zones[4].obs=[];at(a,450,330);
 p.hp=p.maxhp-.5;p.jumpZ=100;p.jumpV=120;assert.ok(t.air());let n=t.waves().length;for(let i=0;i<22&&p.jumpStrike;i++)t.athletics(.03);assert.equal(t.waves().length,n);
 p.jumpZ=p.jumpV=0;p.jumpStrike=false;t.athletics(.01);p.hp=p.maxhp;p.jumpZ=100;p.jumpV=120;assert.ok(t.air());for(let i=0;i<16;i++)t.athletics(.02);assert.equal(t.waves().length,n+1);
 p.jumpStrike=false;p.jumpZ=100;p.jumpV=80;assert.ok(t.air());for(let i=0;i<16;i++)t.athletics(.02);assert.equal(t.waves().length,n+1);
 p.jumpStrike=false;p.jumpZ=p.jumpV=0;t.athletics(.02);p.jumpZ=100;p.jumpV=120;assert.ok(t.air());for(let i=0;i<20;i++)t.athletics(.02);assert.equal(t.waves().length,n+2);t.title();
});

test('all six native online modes start with a remote actor, exchange encoded state and render guest scenes',()=>{
 const configs=[{mode:'field'},{mode:'police',count:16,mapId:'factory431'},{mode:'tag',count:8,mapId:'forest431'},{mode:'war',count:8},...M.EVENTS.map(e=>({mode:'deluxe',event:e.id,team:true})),{mode:'hunters',boss:'sentinel'}];
 for(const conf of configs){
  const payloads=[],peer={slot:1,pc:{close(){}},dc:{readyState:'open',bufferedAmount:0,send:s=>payloads.push(s)},input:{x:0,y:0,attack:false,dash:false}};
  t.onlinePeers().set(1,peer);t.onlineStart({...conf,job:'sword'});const f=t.mode();
  assert.equal(f.opts.network,true,conf.mode);assert.ok(f.actors[1].remote,conf.mode);
  assert.ok(t.onlineAccept(peer,{type:'input',seq:1,x:5,y:-4,job:'healer',jump:1,support:1,view:{x:160,y:10,zoom:1.2}}));
  assert.equal(peer.input.x,1);assert.equal(peer.input.y,-1);assert.equal(t.onlineAccept(peer,{type:'input',seq:1,x:0,y:0}),false);t.onlineActions();
  if(f.arena431){assert.equal(f.actors[1].job431,'healer',conf.event||conf.mode);assert.equal(f.opts.cpuDifficulty,5);}
  f.intro=null;f.actors[1].inv=0;
  assert.ok(t.onlineAccept(peer,{type:'input',x:0,y:0,job:'healer',jump:2,support:2}));t.onlineActions();
  assert.equal(peer.pending481.jump,false);assert.equal(peer.pending481.support,false);
  t.onlineAccept(peer,{type:'input',x:0,y:0,jump:1,support:1});assert.equal(peer.pending481.jump,false);
  updates(2);const snap=t.onlineSnapshot(1);assert.equal(snap.slot,1);assert.ok(snap.onlineId481);
  if(f.arena431)assert.equal(snap.arena431.m.actors[1].job,'healer');if(f.mode431)assert.equal(snap.mode431.mode,conf.mode);
  if(conf.mode==='police'){const me=f.actors[1],enemy=f.actors.find(a=>a.team431!==me.team431);enemy.caps431.stealth=f.mode431.elapsed+10;enemy.zone=(me.zone+1)%f.zones.length;const concealed=t.onlineSnapshot(1).actors[enemy.id];assert.equal(concealed.hidden481,true);assert.equal(concealed.zone,-1);assert.equal(concealed.x,0);}
  t.onlineSend(peer);assert.ok(payloads.length,conf.event||conf.mode);const packet=JSON.parse(payloads.at(-1));assert.ok(packet.room);assert.equal(packet.slot,1);
  const q={};t.onlineGuest(q,packet);
  if(f.mode431||f.arena431){const result={...packet,phase:'result',winners:[1]};t.onlineGuest(q,result);}
  t.title();t.onlinePeers().clear();
 }
});

test('world CPU prioritizes available healing while ordinary CPU settings remain distinct',()=>{
 t.ftStart({count:4,duration:300,cpuDifficulty:'world'});const f=t.mode(),a=f.actors[1];f.intro=null;
 // Start from an actual dry corridor, independent of prior tests' RNG or a coastal spawn.
 const region=t.region();let source=null,z=null;
 for(const candidate of [f.zones[a.zone],...f.zones]){const q=region.zones[candidate.id].spawnPoints458.find(q=>q.x<780&&!t.firstWet(t.world(candidate.id,q),t.world(candidate.id,{x:q.x+60,y:q.y})));if(q){source=q;z=candidate;break;}}
 assert.ok(source&&z,'dry healing path');t.place(a,a,...t.world(z.id,source));
 for(const b of f.actors)if(b!==a)b.zone=(a.zone+1)%f.zones.length;
 Object.assign(a,{hp:a.max*.25,inv:0,protection:0,x:source.x,y:source.y});z.obs=[];z.items=[{kind:'heal',x:source.x+60,y:source.y}];const v=t.think(a,z,1/30);
 assert.equal(a.aiMode,'recover');assert.ok(v.dx>0);assert.equal(v.attackNow,false);t.title();
});

test('physical weapon sweep hits only its travelled path, paints enemies and leaves readable confirmed reactions',()=>{
 t.ftStart({final:true,rule:'death',count:4});const f=t.mode(),[a,b,c,d]=f.actors;f.intro=null;f.zones[4].obs=[];
 at(a,400,330);at(b,466,330);at(c,400,245);at(d,320,330);for(const v of [a,b,c,d])v.protection=0;
 assert.ok(t.gearEquip(a,'gearSpear'));const hp=b.hp,side=c.hp,back=d.hp;assert.ok(t.gear(a,'normal',0));
 for(let i=0;i<24;i++){f.elapsed+=1/60;t.gearTick(a);t.draw();}
 assert.ok(b.hp<hp,'spear tip hit');assert.equal(c.hp,side,'side did not intersect');assert.equal(d.hp,back,'behind did not intersect');assert.ok(b.impact483?.damage>0);
 assert.ok(t.gearEquip(a,'gearArtist'));at(a,400,330);at(b,462,330);b.protection=0;const before=b.hp;assert.ok(t.gear(a,'normal',0));for(let i=0;i<30;i++){f.elapsed+=1/60;t.gearTick(a);}
 assert.ok(b.hp<before);assert.equal(b.paint483.colors.length,3);assert.ok(b.paint483.until>f.elapsed);const snap=t.onlineSnapshot(1);assert.deepEqual(snap.actors[1].paint483.colors,b.paint483.colors);t.draw();t.title();
});
test('all eleven elemental weapon combinations alter actual timing, events and finisher behaviour',()=>{
 t.ftStart({final:true,rule:'death',count:4});const f=t.mode(),[a,b]=f.actors;f.intro=null;f.zones[4].obs=[];const names=new Set();
 for(const key of ['fire','ice','thunder','wind','water','stone','blast','blade','leaf','light','shadow']){
   at(a,400,330);at(b,465,330);b.hp=b.max;b.death=0;b.protection=0;t.element(a,key);assert.equal(a.element34,key);assert.ok(t.gearEquip(a,'gearHammer'));assert.ok(t.gear(a,'heavy',0));
   const w=a.weapon34;assert.equal(w.action.element483,key);assert.ok(w.action.events.some(e=>e.kind==='elementFinish483'&&e.element483===key));names.add(w.action.name);
   for(let i=0;i<90;i++){f.elapsed+=1/60;t.gearTick(a);t.projectile(1/60);}
   assert.ok(Number.isFinite(b.hp));t.draw();
 }
 assert.equal(names.size,11);t.title();
});
test('rolling forms have no attack abilities, wheel stops and boosts then slows, and legend dismissal is blocked',()=>{
 t.ftStart({final:true,rule:'death',count:4});const f=t.mode(),[a,b]=f.actors,p=t.player();f.intro=null;at(a,400,330);at(b,470,330);
 for(const k of ['steelBall','wheel','ball']){assert.ok(t.form(a,k));a.form447.tap=true;a.form447.intent465=f.elapsed+1;t.formAction(a);assert.equal(a.form447.cast,undefined);assert.equal(t.formSpecial(a),false);assert.equal(a.form447.special,null);}
 assert.ok(t.form(a,'wheel'));const w=a.form447;w.heading=0;const stop=t.formVec(a,0,0,true);assert.equal(Math.hypot(...stop),0);f.elapsed+=.1;const fast=Math.hypot(...t.formVec(a,1,0,true));f.elapsed+=2;const normal=Math.hypot(...t.formVec(a,1,0,true));assert.ok(fast>normal*1.8);assert.ok(t.formJump(a));assert.ok(p.jumpV>0);
 t.dismiss(a);p.jumpZ=p.jumpV=0;t.legend(a,'leo');assert.equal(t.dismiss(a),false);for(let i=0;i<3;i++){t.press('KeyX');t.release('KeyX');f.elapsed+=.08;}assert.equal(a.sword,'leo');t.title();
});
test('ghost rejects accidental replacement, retains its own form after a possession lease, and attacks while transformed',()=>{
 t.ftStart({mapId:'region-kanto432',duration:300,legend:'none'});const f=t.mode(),a=f.actors[0],b=f.actors[1],p=t.player();f.intro=null;b.zone=a.zone;const z=f.zones[a.zone];z.obs=[];const src=t.region().zones[a.zone].spawnPoints458;const q=src.find(q=>q.x<=855&&!t.firstWet(t.world(a.zone,q),t.world(a.zone,{x:q.x+24,y:q.y})));assert.ok(q,'a dry 24-unit possession path');at(a,q.x,q.y);at(b,q.x+24,q.y);p.face=a.face=0;
 assert.ok(t.form(a,'ghost'));const end=a.form447.until;assert.equal(t.allowed(a,{kind:'gearHammer'}),false);assert.equal(t.use(a,{kind:'gearHammer'}),false);assert.equal(a.form447.kind,'ghost');
 assert.ok(t.possess(a,b));const pair=f.ghost447[0];assert.equal(a.form447.until,end);pair.until=f.elapsed+.05;f.elapsed+=.1;updates(1);assert.equal(a.form447.kind,'ghost');assert.equal(a.form447.until,end);
 a.form447.repossess483=f.elapsed+10;b.inv=0;b.protection=0;b.zone=a.zone;at(a,q.x,q.y);at(b,q.x+24,q.y);p.face=a.face=0;a.form447.next=0;a.form447.tap=true;const hp=b.hp;t.formAction(a);assert.ok(b.hp<hp);t.title();
});

test('rival and remote elemental swords run unique native art plans, not a shared generic hit cone',()=>{
 t.ftStart({final:true,rule:'death',count:4});const f=t.mode(),[a,b]=f.actors;f.intro=null;f.zones[4].obs=[];const names=new Set(),patterns=new Set();
 for(const key of ['fire','ice','thunder','wind','water','stone','blast','blade','leaf','light','shadow']){
  at(b,400,330);at(a,457,330);b.face=0;b.cd=0;b.art483=null;a.hp=a.max;a.death=0;a.inv=0;a.protection=0;t.element(b,key);
  assert.ok(t.rivalArt(b,f.zones[4],key));names.add(b.art483.name);patterns.add(JSON.stringify(b.art483.events.map(e=>e.type)));
  for(let i=0;i<90;i++){f.elapsed+=1/60;t.rivalArtTick(b,1/60);}
  assert.ok(Number.isFinite(a.hp));t.draw();
 }
 assert.equal(names.size,11);assert.ok(patterns.size>=5);t.title();
});

test('actual growth awards always display specific Japanese ability names including multi-pickups, cap and online snapshot',()=>{
 t.ftStart({duration:300,count:2,legend:'none'});const f=t.mode(),a=f.actors[0];f.intro=null;f.eventTime=0;f.elapsed=10;
 const kinds={flight:'飛行',speed:'最高速',accel:'加速',attack:'アタック',dash:'リカバリー',star:'集中力',hp:'HPアップ',drain:'ドレイン',defense:'防御',turn:'旋回',charge:'チャージ'};
 for(const [k,name] of Object.entries(kinds)){f.elapsed+=2.3;a.levels[k]=0;t.pickupCommit(a,k);assert.equal(t.pickup(a,f.elapsed,true)[0].text,name+'入手');}
 f.elapsed+=3;a.levels.flight=0;a.levels.defense=0;f.event=4;f.eventTime=1;t.pickupCommit(a,'flight');f.eventTime=0;assert.match(t.pickup(a,f.elapsed,true)[0].text,/飛行入手 ×2/);t.pickupCommit(a,'defense');assert.deepEqual(Array.from(t.pickup(a,f.elapsed,true),v=>v.text),['防御入手','飛行入手 ×2']);
 a.levels.flight=50;const n=a.pickCombo.count;t.pickupCommit(a,'flight');assert.equal(a.pickCombo.count,n);assert.equal(t.onlineSnapshot(0).actors[0].pickCombo.lines[0].text,'防御入手');t.title();
});

test('Leo weak combo rolls vertically once and cuts only at landing; no rear or side splash',()=>{
 t.ftStart({final:true,rule:'death',count:4});const f=t.mode(),[a,b,c,d]=f.actors,p=t.player(),z=f.zones[4];f.intro=null;z.obs=[];z.boxes=[];
 for(const q of f.actors){q.zone=4;q.protection=0;q.inv=0;at(q,780,420);}
 at(a,400,330);assert.ok(t.legend(a,'leo'));p.face=a.face=0;
 for(let i=0;i<3;i++){p.atk=0;p.face=0;t.attack(false);assert.equal(a.clawPose432.step,i);assert.equal(p.jumpZ,0);f.elapsed+=.24;}
 assert.equal(p.cutStyle.kind,'cross');
 const locate=(q,x,y)=>{at(q,x,y);const e=t.enemies().find(v=>v.ftActor===q.id);assert.ok(e);Object.assign(e,{x,y,hp:q.hp,born:0});};
 locate(b,452,330);locate(c,400,410);locate(d,333,330);
 p.atk=0;p.face=0;const hp=[b.hp,c.hp,d.hp],waves=t.waves().length;
 t.attack(false);const roll=p.leoFinish438;assert.ok(roll);assert.equal(roll.progress,0);assert.equal(p.jumpV,235);assert.equal(p.jumpGuard444,0);assert.equal(t.air(),false);assert.equal(b.hp,hp[0]);
 let height=0,last=0,frames=0;
 while(p.leoFinish438&&frames++<60){t.athletics(1/60);f.elapsed+=1/60;height=Math.max(height,p.jumpZ);assert.ok(roll.progress>=last);last=roll.progress;if(p.leoFinish438){assert.equal(b.hp,hp[0]);if(frames===10)t.draw();}}
 assert.ok(height>10&&height<35);assert.equal(roll.progress,1);assert.equal(p.jumpZ,0);assert.equal(p.jumpV,0);assert.ok(b.hp<hp[0]);assert.equal(c.hp,hp[1]);assert.equal(d.hp,hp[2]);assert.equal(t.waves().length,waves);
 const after=b.hp;t.athletics(.05);assert.equal(b.hp,after,'landing cannot hit a second time');
 // A dodge during the roll cancels the hit and preserves the legend.
 p.atk=p.dc=p.dash=0;locate(b,452,330);a.clawStep432=3;a.clawUntil432=f.elapsed+1.2;p.face=0;t.attack(false);assert.ok(p.leoFinish438);assert.ok(t.cancel(a));assert.equal(p.leoFinish438,null);
 for(let i=0;i<40;i++)t.athletics(1/60);assert.equal(b.hp,after);assert.equal(a.sword,'leo');t.title();
});

test('Field Trial 4.3.10: normal national four; sixteen unique, dry spawns, three replenishing green crates and buff effects',()=>{
 t.ftStart({legend:'none'});let f=t.mode();assert.equal(f.map436,'national439');assert.equal(f.actors.length,4);t.title();
 t.ftStart({mapId:'region-shikoku432',count:16,duration:300,legend:'none',cpuDifficulty:'world'});f=t.mode();f.intro=null;
 assert.equal(f.map436,'region-shikoku432');assert.deepEqual(Array.from(t.region().prefectures439).sort(),['愛媛県','徳島県','高知県','香川県'].sort());
 assert.equal(f.actors.length,16);assert.equal(new Set(f.actors.map(a=>a.skin.ui)).size,16);assert.equal(t.actorskin().length,18);
 assert.ok(f.actors.every(a=>!t.wet(...t.world(a.zone,a))));
 const greens=f.zones.flatMap(z=>z.boxes).filter(b=>b.type==='green'&&!b.dead);assert.equal(greens.length,3);greens[0].dead=true;t.green(f);assert.equal(f.zones.flatMap(z=>z.boxes).filter(b=>b.type==='green'&&!b.dead).length,3);
 const a=f.actors[0],speed=t.stats(a).speed,atk=t.stats(a).atk,charge=t.charge();assert.equal(t.use(a,{kind:'turbo439'}),true);assert.ok(t.stats(a).speed>speed);assert.equal(t.use(a,{kind:'weak439'}),true);assert.ok(t.stats(a).atk<atk);assert.equal(t.use(a,{kind:'jam439'}),true);assert.ok(t.charge()>charge);
 updates(20);t.draw();assert.ok(f.actors.every(a=>Number.isFinite(a.x+a.y+a.hp)));t.title();
});
test('Field Trial fleet: four maximum per port, two seats, driver motion, sea restriction, independent jump',()=>{
 t.ftStart({mapId:'region-kanto432',count:4,legend:'none'});const f=t.mode();f.intro=null;
 assert.ok(f.boats439.length);assert.ok(f.ports439.every(p=>p.count>=1&&p.count<=4));assert.ok(f.boats439.every(b=>t.wet(b.x,b.y)&&!t.wet(...b.dock)));
 const b=f.boats439[0],[a,c,d]=f.actors;
 // Exercise the same movement function used by the field tick, not only the seat API.
 const land=b.dock,dir=[b.x-land[0],b.y-land[1]],len=Math.hypot(...dir),u=dir.map(v=>v/len);
 const shore=[b.x-u[0]*59,b.y-u[1]*59];const attempt=[b.x-u[0]*40,b.y-u[1]*40];
 t.place(a,t.player(),...shore);assert.ok(t.fleetMove(a,t.player(),shore,attempt,true));assert.equal(a.boat439,b.id);
 assert.ok(t.board(c,c,b));assert.ok(!t.board(d,d,b));assert.equal(b.seats.filter(v=>v!==null).length,2);assert.equal(t.ground(a.zone,t.player()),12);
 let origin=[b.x,b.y],start=t.world(a.zone,a),end=[start[0]+u[0]*16,start[1]+u[1]*16];t.fleetMove(a,t.player(),start,end,true);assert.ok(Math.hypot(b.x-origin[0],b.y-origin[1])>0);
 origin=[b.x,b.y];start=t.world(a.zone,a);t.player().jumpZ=20;t.player().jumpV=200;t.fleetMove(a,t.player(),start,[start[0]+u[0]*6,start[1]+u[1]*6],false);assert.equal(a.boat439,null);assert.deepEqual([b.x,b.y],origin);assert.ok(a.seaJump439);assert.equal(b.seats.filter(v=>v!==null).length,1);
 t.player().jumpZ=t.player().jumpV=0;start=t.world(a.zone,a);t.fleetMove(a,t.player(),start,[b.x,b.y],true);assert.equal(a.boat439,b.id);
 t.place(d,d,land[0],land[1]);t.fleetMove(d,d,land,[b.x,b.y],true);assert.equal(d.boat439??null,null);assert.ok(!t.wet(...t.world(d.zone,d)));assert.ok(!d.drown440);t.title();
});
test('Field Trial sixteen players: legendary assembly, field-to-final, all finalists and rank cutscene stay valid',()=>{
 t.ftStart({mapId:'region-shikoku432',duration:60,count:16,legend:'none',rule:'death'});let f=t.mode();f.intro=null;f.readyToFinish=true;const a=f.actors[0];
 assert.ok(t.complete(a,'leo'));assert.ok(f.reveal);t.draw();for(let i=0;i<100;i++){t.update(1/30);if(i%8===0)t.draw();}
 f.eventZone=200;f.eventTime=10;f.meteors=[{zone:200}];f.time=.01;for(let i=0;i<95;i++){t.update(1/30);if(i%8===0)t.draw();}
 assert.equal(f.phase,'final');assert.equal(f.actors.length,16);assert.ok(f.actors.every(a=>Number.isFinite(a.x+a.y)&&a.y>=158&&a.y<=510));assert.equal(f.eventZone,null);f.intro=null;
 for(const c of f.actors)c.kills=c.id;f.time=.01;t.update(.03);assert.ok(f.rank431);assert.equal(f.rank431.rank,16);for(let i=0;i<140;i++){t.update(1/30);if(i%8===0)t.draw();}assert.equal(f.phase,'result');t.title();
});
test('Field Trial fifteen remote peers plus host encode, simulate and render slot 15',()=>{
 const peers=t.onlinePeers();for(let i=1;i<16;i++)peers.set(i,{slot:i,dc:{readyState:'open',bufferedAmount:0,send(){}},pc:{close(){}},input:{x:0,y:0,attack:false,dash:false}});
 try{t.onlineStart({mode:'field',mapId:'region-shikoku432',count:16,duration:300});const f=t.mode();assert.equal(f.actors.length,16);assert.equal(f.actors.filter(a=>a.remote).length,15);assert.equal(f.map436,'region-shikoku432');f.intro=null;updates(4);const snap=t.onlineSnapshot(15);assert.equal(snap.actors.length,16);assert.equal(snap.slot,15);assert.ok(t.onlineEncode(snap));t.onlineGuest({},snap);t.title();}finally{peers.clear();}
});

test('Field Trial 4.3.10: physical size, national island insets, local minimap and drowning vs airborne crossing',()=>{
 t.ftStart({mapId:'national439',count:4,legend:'none'});let f=t.mode();f.intro=null;
 const m=t.region(),a=f.actors[0],p=t.player();console.log('fleet national:',f.baseFleet442,'->',f.boats439.length,'ports:',f.ports439.length);assert.ok(f.boats439.length>=f.baseFleet442*2,'expanded national ports');assert.deepEqual(Array.from(m.world),[26560,11264]);assert.equal(m.geoFrames440.length,3);
 const full=t.mapFrame(m,a,true),local=t.mapFrame(m,a,false);assert.equal(full.w,26560);assert.equal(local.w,3320);assert.equal(local.h,1408);
 // Use the real national atlas coastline; find a narrow open-water crossing away from ships.
 const [w,h]=m.world;let gap=null;
 for(let y=80;y<h-80&&!gap;y+=31)for(let x=80;x<w-170&&!gap;x+=31){
  if(t.wet(x,y)||!t.wet(x+16,y)||f.boats439.some(b=>Math.hypot(b.x-x,b.y-y)<200))continue;
  for(let d=28;d<=122;d+=4)if(!t.wet(x+d,y)&&!t.wet(x+d+12,y)){gap=[[x,y],[x+16,y],[x+d,y]];break;}
 }
 assert.ok(gap,'actual short channel');const [shore,water,opposite]=gap;
 t.place(a,p,...shore);p.jumpZ=90;p.jumpV=80;assert.ok(t.fleetMove(a,p,shore,water,false));assert.ok(a.seaJump439&&!a.drown440);
 assert.ok(t.fleetMove(a,p,water,opposite,false));assert.ok(!a.drown440&&!a.seaJump439&&!t.wet(...t.world(a.zone,a)));
 t.place(a,p,...shore);p.jumpZ=p.jumpV=0;assert.ok(t.fleetMove(a,p,shore,water,true));assert.ok(!a.drown440);assert.ok(!t.wet(...t.world(a.zone,a)));
 t.place(a,p,...shore);p.jumpZ=30;p.jumpV=80;t.fleetMove(a,p,shore,water,false);p.jumpZ=p.jumpV=0;const landing=t.world(a.zone,a);t.fleetMove(a,p,landing,landing,true);assert.ok(a.swim443&&!a.drown440);
 const before=a.hp;f.elapsed+=2;t.drownTick(f);assert.equal(a.hp,before);t.jump();assert.equal(p.jumpZ,0);for(let i=0;i<20&&a.swim443;i++){const from=t.world(a.zone,a);t.fleetMove(a,p,from,[shore[0]-10,shore[1]],true);}assert.ok(!a.swim443&&!a.death&&!t.wet(...t.world(a.zone,a)),'return to dry land by swimming');
 // Too-short jump: fall into the same channel rather than returning to shore.
 t.place(a,p,...shore);p.jumpZ=30;p.jumpV=80;t.fleetMove(a,p,shore,water,false);p.jumpZ=p.jumpV=0;t.fleetMove(a,p,water,water,true);assert.ok(a.swim443);t.title();
});

test('live frame land-to-land jump and swim recovery',()=>{
 t.ftStart({mapId:'national439',count:1,legend:'none'});const f=t.mode();f.intro=null;let a=f.actors[0],p=t.player(),m=t.region();
 // Isolate health loss from drowning, not combat: travelling across the
 // newly fixed district seams otherwise spawns enemies in first-visit zones.
 f.spawnClock=f.eventClock=1e9;f.eventTime=0;f.gimmicks440=[];f.boats439=[];
 for(const z of f.zones){z.obs=[];z.items=[];z.boxes=[];z.mobs=[];z.visited=true;}t.enemies().splice(0);
 let gap=null;for(let y=80;y<m.world[1]-80&&!gap;y+=29)for(let x=80;x<m.world[0]-170&&!gap;x+=29){if(t.wet(x,y)||!t.wet(x+16,y)||t.wet(x-10,y))continue;for(let d=28;d<=84;d+=4)if(!t.wet(x+d,y)&&!t.firstWet([x+d,y],[x+d+80,y])){gap=[[x,y],[x+16,y],[x+d,y]];break;}}assert.ok(gap,'short channel and dry landing runway');
 t.place(a,p,...gap[0]);p.hp=p.maxhp;p.inv=0;
 t.jump();t.press('ArrowRight');let sawWet=false;for(let i=0;i<90;i++){t.update(1/60);sawWet||=t.wet(...t.world(a.zone,a));if(!t.wet(...t.world(a.zone,a))&&t.world(a.zone,a)[0]>=gap[2][0])break;}t.release('ArrowRight');assert.ok(sawWet,'jump crosses water');assert.ok(!a.drown440&&!a.death&&!t.wet(...t.world(a.zone,a)),'lands on opposite shore');
 t.place(a,p,...gap[0]);p.jumpZ=p.jumpV=0;t.press('ArrowRight');for(let i=0;i<30;i++)t.update(1/60);t.release('ArrowRight');assert.ok(!a.drown440&&!t.wet(...t.world(a.zone,a)),'walking meets the shoreline wall');
 t.place(a,p,...gap[0]);p.jumpZ=24;p.jumpV=80;t.fleetMove(a,p,gap[0],gap[1],false);let shoreWater=t.world(a.zone,a);p.jumpZ=p.jumpV=0;t.fleetMove(a,p,shoreWater,shoreWater,true);assert.ok(a.swim443,'jump landing in water starts swimming');const health=a.hp;for(let i=0;i<60;i++)t.update(1/60);assert.ok(!a.death);assert.ok(!t.enemies().some(e=>e.hp>0),'no enemy damage during the swimming-only health check');assert.equal(a.hp,health);t.press('ArrowRight');for(let i=0;i<180&&a.swim443;i++)t.update(1/60);t.release('ArrowRight');assert.ok(!a.death&&!a.swim443&&!t.wet(...t.world(a.zone,a)),'live swim recovery on dry land');t.title();
});

test('4.3.11 wing feathers and needle extend over time with actual crate collisions and neutral hit reactions',()=>{
 t.ftStart({final:true,rule:'death',count:4});const f=t.mode(),[a,b,c,d]=f.actors,p=t.player(),z=f.zones[4];f.intro=null;z.obs=[];
 for(const v of [a,b,c,d]){v.protection=0;v.inv=0;}
 at(a,400,330);at(b,518,330);at(c,400,105);at(d,190,330);p.face=a.face=0;
 const box=(id,x,y,type='wood')=>({id,x,y,r:15,type,dead:false,loot:{target:true}});
 const front=box(1,470,330),side=box(2,400,235),rear=box(3,305,330);z.boxes=[front,side,rear];
 assert.ok(t.form(a,'wing'));a.form447.next=0;a.form447.tap=true;const hp=b.hp;t.formAction(a);const cast=a.form447.cast;
 assert.equal(cast.kind441,'wing');assert.notEqual(t.wingAngles(0)[0],t.wingAngles(Math.PI/2)[0]);assert.equal(t.formPaths(cast,f.elapsed).length,0);assert.equal(front.dead,false);
 for(let i=0;i<35;i++){f.elapsed+=1/60;t.formTick(a);if(i%5===0)t.draw();}
 assert.ok(front.dead,'feather actually travels into box');assert.equal(side.dead,false);assert.equal(rear.dead,false);assert.ok(b.hp<hp,'feather hit');assert.equal(b.impact483.element441,null);assert.ok(b.impact483.damage>0);
 assert.equal(f.gearFx445.filter(q=>q.shape==='crateBreak441'&&q.x===front.x&&q.y===front.y).length,1);
 assert.ok(t.form(a,'needle'));a.form447.next=0;a.form447.tap=true;t.formAction(a);const nc=a.form447.cast;assert.equal(nc.kind441,'needle');
 assert.ok(t.formPaths(nc,nc.at+.27).some(q=>Math.hypot(q.x2-q.x1,q.y2-q.y1)>90));
 for(let i=0;i<42;i++){f.elapsed+=1/60;t.formTick(a);if(i%5===0)t.draw();}
 assert.ok(side.dead&&rear.dead,'radial needles break actual nearby boxes');
 const audio=t.crateSound();assert.equal(new Set(Object.values(audio.results)).size,5);assert.equal(audio.muted,0);t.title();
});
test('4.3.11 elemental weapon finisher also breaks containers and does not break off-path boxes',()=>{
 t.ftStart({final:true,rule:'death',count:4});const f=t.mode(),[a,b,c,d]=f.actors,p=t.player(),z=f.zones[4];f.intro=null;z.obs=[];
 at(a,400,330);at(b,700,400);at(c,700,450);at(d,700,290);p.face=a.face=0;
 const front={id:1,x:495,y:330,r:14,type:'green',dead:false,loot:{target:true}},side={id:2,x:400,y:210,r:14,type:'wood',dead:false,loot:{target:true}};z.boxes=[front,side];
 t.element(a,'thunder');assert.ok(t.gearEquip(a,'gearSpear'));t.gearEvent(a,a.weapon34,{kind:'elementFinish483',element483:'thunder',power:.6,angle:0});
 assert.ok(front.dead);assert.equal(side.dead,false);assert.equal(f.gearFx445.filter(q=>q.shape==='crateBreak441').length,1);t.draw();t.title();
});

test('4.3.12 coast wall, one-shot jump assistance, wheel driving/stopping and expiry; expanded fleets',()=>{
 t.ftStart({mapId:'region-shikoku432',count:4,legend:'none'});const f=t.mode(),a=f.actors[0],p=t.player(),m=t.region();f.intro=null;
 console.log('fleet Shikoku:',f.baseFleet442,'->',f.boats439.length,'ports:',f.ports439.length);
 assert.ok(f.boats439.length>=f.baseFleet442*2,'substantially more boats than previous layout');
 assert.ok(f.ports439.every(p=>p.count>=1&&p.count<=4));
 assert.ok(f.boats439.every(b=>t.wet(b.x,b.y)&&!t.wet(...b.dock)));
 assert.ok(f.boats439.every((b,i)=>f.boats439.slice(i+1).every(c=>Math.hypot(c.x-b.x,c.y-b.y)>=100-1e-5)));
 let gap=null;
 for(let y=80;y<m.world[1]-80&&!gap;y+=31)for(let x=80;x<m.world[0]-170&&!gap;x+=31){
  if(t.wet(x,y)||!t.wet(x+18,y)||f.boats439.some(b=>Math.hypot(b.x-x,b.y-y)<200))continue;
  if(t.wet(x+35,y)&&t.wet(x+50,y)){gap=[[x,y],[x+18,y],[x+35,y],[x+50,y]];break;}
 }
 assert.ok(gap,'real coast');const [land,water,water2,water3]=gap;
 t.place(a,p,...land);p.jumpZ=p.jumpV=0;t.fleetMove(a,p,land,water,true);assert.ok(!a.drown440&&!t.wet(...t.world(a.zone,a)));
 t.place(a,p,...land);p.jumpZ=30;p.jumpV=90;t.fleetMove(a,p,land,water,false);assert.equal(p.jumpV,162);assert.ok(a.seaAssist442);
 let from=t.world(a.zone,a);t.fleetMove(a,p,from,water2,false);assert.equal(p.jumpV,162,'no repeated boost');
 p.jumpZ=p.jumpV=0;from=t.world(a.zone,a);t.fleetMove(a,p,from,from,true);assert.ok(a.swim443);
 // Reset through a fresh match state; wheel is amphibious but only while the form is active.
 a.swim443=null;a.drown440=null;a.seaJump439=null;a.seaAssist442=false;t.place(a,p,...land);assert.ok(t.form(a,'wheel'));
 t.fleetMove(a,p,land,water,true);assert.ok(!a.drown440&&a.waterWheel442?.move&&t.wet(...t.world(a.zone,a)));const hp=a.hp;
 from=t.world(a.zone,a);t.fleetMove(a,p,from,water3,true);assert.ok(a.waterWheel442?.move);t.draw();
 from=t.world(a.zone,a);t.fleetMove(a,p,from,from,true);assert.equal(a.waterWheel442.move,false);f.elapsed+=.6;t.drownTick(f);assert.equal(a.hp,hp);t.draw();
 const snap=t.onlineSnapshot(0);assert.ok(snap.actors[0].waterWheel442);t.onlineGuest({},snap);
 assert.ok(t.formJump(a));assert.ok(p.jumpV>0);t.fleetMove(a,p,from,from,false);assert.equal(a.waterWheel442,null);
 p.jumpZ=p.jumpV=0;t.fleetMove(a,p,from,from,true);assert.ok(a.waterWheel442);
 a.form447.until=f.elapsed-.01;t.fleetMove(a,p,from,from,true);assert.ok(a.swim443,'expired form returns to swimming');
 t.title();
});
test('4.3.12 Dragoon high takeoff for host and rivals, not for ordinary swords',()=>{
 t.ftStart({final:true,rule:'death',count:4});const f=t.mode(),a=f.actors[0],p=t.player(),b=f.actors[1];f.intro=null;
 assert.ok(t.launch({sword:'drag'},430)>=1020);assert.equal(t.launch({sword:'leo'},430),430);assert.equal(t.launch({sword:null},430),430);
 assert.ok(t.complete(a,'drag'));f.reveal=null;assert.equal(a.sword,'drag');p.jumpZ=p.jumpV=0;
 assert.ok(t.jump());assert.ok(p.jumpV>=1020);let peak=0;for(let i=0;i<90;i++){t.athletics(1/60);peak=Math.max(peak,p.jumpZ);}
 assert.ok(peak>390,'high vertical jump '+peak);
 assert.ok(t.launch({sword:'drag',form447:{kind:'wheel',until:f.elapsed+10}},430)===430);
 assert.ok(t.complete(b,'drag'));f.reveal=null;b.air=b.jv=b.jumpCD=0;b.local=b.remote=false;t.rivalJump(b);assert.ok(b.air>0&&b.jv>900,'CPU gets same high launch');
 b.air=b.jv=b.jumpCD=0;b.remote=true;f.opts.network=true;const peers=t.onlinePeers();peers.set(1,{slot:1,dc:{readyState:'open',bufferedAmount:0,send(){}},pc:{close(){}},input:{x:0,y:0,attack:false,dash:false},at:0,pending481:{jump:true}});
 try{t.onlineActions();assert.ok(b.jv>=1020&&b.air>0,'online jump gets high launch');}finally{peers.clear();}
 t.title();
});

test('4.3.13 crafted jump phases, boat wear and swim recovery, supply lifetime and offline resume',()=>{
 t.ftStart({mapId:'national439',count:4,legend:'none'});let f=t.mode(),a=f.actors[0],p=t.player();f.intro=null;
 p.jumpZ=12;p.jumpV=430;const rise=t.pose443().jump443;assert.ok(rise.take>0&&rise.rise>.9&&rise.sy>1);
 p.jumpZ=100;p.jumpV=0;const apex=t.pose443().jump443;assert.ok(apex.apex>.9&&apex.sx>1);
 p.jumpV=-430;const fall=t.pose443().jump443;assert.ok(fall.fall>.9&&fall.foot(1).fwd>rise.foot(1).fwd);
 p.jumpZ=p.jumpV=0;p.anim.land=.18;assert.ok(t.pose443().jump443.land>0);p.anim.land=0;
 const b=f.boats439[0];assert.ok(t.range443()>6000&&t.range443()<8000);t.place(a,p,...b.dock);assert.ok(t.board(a,p,b));assert.ok(a.board443&&b.launched443===f.elapsed);
 b.travel443=t.range443()*.51;t.wear443(f);assert.ok(b.durability443<.5&&b.durability443>.4);
 b.travel443=t.range443();t.wear443(f);assert.ok(b.sinking443!=null);f.elapsed+=1.5;t.wear443(f);assert.ok(!f.boats439.includes(b)&&a.swim443&&!a.death);
 const z=f.zones.find(z=>!z.sea458),item={id:999999,kind:'speed',x:250,y:300},crate={id:999998,type:'wood',r:22,x:300,y:300};z.items.push(item);z.boxes.push(crate);t.stamp443(item,'items',f.elapsed);t.stamp443(crate,'boxes',f.elapsed);assert.ok(crate.expire443>item.expire443);
 f.elapsed=crate.expire443+.01;t.expire443(f);assert.ok(item.dead&&crate.dead&&item.expired443&&crate.expired443);
 a.levels.speed=7;a.coins=14;f.time=177;assert.ok(t.save443(),'local save');const slot=t.read443();assert.ok(slot&&slot.f.time===177&&slot.actors[0].coins===14);console.log('saved chars',store.get('starcore-field-save-4313').length);t.title();assert.ok(t.resume443(),'resume actual offline game');f=t.mode();a=f.actors[0];p=t.player();assert.equal(f.time,177);assert.equal(a.coins,14);assert.equal(a.levels.speed,7);assert.ok(a.swim443);assert.equal(f.boats439.some(q=>q.id===b.id),false);assert.ok(!f.zones[z.id].items.some(q=>q.id===item.id));t.draw();t.title();store.delete('starcore-field-save-4313');
});
test('4.3.13 beam uses longer, wider, real multi-stage projectiles',()=>{
 t.ftStart({final:true,rule:'death',count:2});const f=t.mode(),a=f.actors[0],p=t.player();f.intro=null;f.zones[4].obs=[];at(a,250,330);const kit=t.beam443();assert.ok(kit.heavy.events.length===4&&kit.air.events.length===5&&kit.heavy.events.at(-1).r===480&&kit.heavy.events.at(-1).radius===44);
 assert.ok(t.gearEquip(a,'gearBeam'));t.gearEvent(a,a.weapon34,{...kit.heavy.events.at(-1),angle:0,mode:'heavy'});const s=t.shots443().at(-1);assert.equal(s.ev.r,480);assert.equal(s.ev.radius,44);assert.ok(s.ev.pierce);t.draw();t.title();
});

test('4.3.14 real atlas: all four dry district seams are traversable; swimming crosses water seams',()=>{
 t.ftStart({mapId:'national439',count:2,legend:'none'});const f=t.mode(),m=t.region(),a=f.actors[0],b=f.actors[1],p=t.player();f.intro=null;f.boats439=[];
 for(const z of f.zones){z.obs=[];z.items=[];z.boxes=[];z.mobs=[];}t.enemies().splice(0);
 const [w,h]=m.world,wet=t.wet;let ns=null,ew=null,sea=null;
 for(let y=352;y<h-100&&(!ns||!sea);y+=352)for(let x=130;x<w-130&&(!ns||!sea);x+=61){
  if(!ns&&!t.firstWet([x,y-105],[x,y+105]))ns=[x,y];
  if(!sea&&[-105,-75,-45,-15,0,15,45,75,105].every(d=>wet(x,y+d)))sea=[x,y];
 }
 for(let x=830;x<w-100&&!ew;x+=830)for(let y=150;y<h-150&&!ew;y+=47)if(!t.firstWet([x-105,y],[x+105,y]))ew=[x,y];
 assert.ok(ns&&ew&&sea,'real dry and water district seams');
 function travel(start,key,axis,sign,boundary,swim=false){
  a.swim443=null;a.seaJump439=null;t.place(a,p,...start);p.jumpZ=p.jumpV=p.dash=0;
  if(swim)t.fleetMove(a,p,start,start,true);
  const before=a.zone;assert.equal(!!a.swim443,swim);
  t.press(key);for(let i=0;i<120;i++){t.update(1/60);if(sign*(t.world(a.zone,a)[axis]-boundary)>25)break;}t.release(key);
  const pos=t.world(a.zone,a);assert.ok(sign*(pos[axis]-boundary)>20,key+' crossed seam: '+pos);assert.notEqual(a.zone,before,key+' changes district');assert.equal(!!a.swim443,swim);
 }
 travel([ns[0],ns[1]+25],'ArrowUp',1,-1,ns[1]);
 travel([ns[0],ns[1]-25],'ArrowDown',1,1,ns[1]);
 travel([ew[0]+25,ew[1]],'ArrowLeft',0,-1,ew[0]);
 travel([ew[0]-25,ew[1]],'ArrowRight',0,1,ew[0]);
 travel([sea[0],sea[1]+25],'ArrowUp',1,-1,sea[1],true);
 travel([sea[0],sea[1]-25],'ArrowDown',1,1,sea[1],true);
 // Locally controlled / online rival motion uses the same corrected edge.
 for(const remote of [false,true]){
  b.local=!remote;b.remote=remote;b.air=b.jv=0;b.swim443=null;let start=[ns[0],ns[1]+18];t.place(b,b,...start);const before=b.zone;
  for(let i=0;i<90;i++){t.rivalMove444(b,0,-1,1/60);if(t.world(b.zone,b)[1]<ns[1]-15)break;}
  assert.ok(t.world(b.zone,b)[1]<ns[1]-10&&b.zone!==before,remote?'remote north seam':'local north seam');
 }
 // CPU swimmers also cross open-water boundaries toward a rescue target.
 b.local=b.remote=false;b.air=b.jv=0;b.swim443=null;t.place(b,b,sea[0],sea[1]+18);t.fleetMove(b,b,[sea[0],sea[1]+18],[sea[0],sea[1]+18],true);
 b.swim443.target=[sea[0],sea[1]-80];b.swim443.next=f.elapsed+20;const prior=b.zone;
 for(let i=0;i<120;i++){t.rivalTick444(b,1/60);if(t.world(b.zone,b)[1]<sea[1]-15)break;}
 assert.ok(b.swim443&&b.zone!==prior&&t.world(b.zone,b)[1]<sea[1]-10,'CPU swimmer crosses water seam');
 t.draw();t.title();
});
test('4.3.14 continuous land elevation never becomes an invisible wall',()=>{
 t.ftStart({mapId:'national439',count:2,legend:'none'});const f=t.mode(),a=f.actors[0],p=t.player();f.intro=null;f.boats439=[];
 const m=t.region();let start=null;
 for(let y=190;y<m.world[1]-190&&!start;y+=117)for(let x=150;x<m.world[0]-150&&!start;x+=97)if(!t.firstWet([x,y],[x+32,y])&&Math.floor(x/830)===Math.floor((x+32)/830))start=[x,y];
 assert.ok(start,'dry simulation corridor');t.place(a,p,...start);f.zones[a.zone].obs=[];t.enemies().splice(0);p.jumpZ=p.jumpV=0;
 const step=6,base=start[0],g=t.height444;
 t.withHeight444((map,x,y)=>Math.max(0,Math.min(175,20+(x-base)*12)),()=>{
   const old={x:a.x,y:a.y,zone:a.zone,boat458:false};p.x+=step;t.move444(a,p,old,true);assert.equal(t.world(a.zone,a)[0],base+step);assert.equal(p.jumpZ,0,'steep continuous uphill is walkable');
   const next={x:a.x,y:a.y,zone:a.zone,boat458:false};p.x-=step;t.move444(a,p,next,true);assert.equal(t.world(a.zone,a)[0],base);assert.equal(p.jumpZ,0,'downhill remains grounded');
   p.jumpZ=15;p.jumpV=-40;const air={x:a.x,y:a.y,zone:a.zone,boat458:false};p.x+=step;t.move444(a,p,air,false);assert.equal(t.world(a.zone,a)[0],base+step);assert.equal(p.jumpZ,0);assert.equal(p.jumpV,0,'land on a rising slope rather than hit a wall');
 });
 // A real physical structure still blocks grounded actors, but can be
 // passed over when jumping above its actual roof height.
 const zone=f.zones[a.zone],building={kind:'house',field433:true,x:p.x+22,y:p.y,r:24};zone.obs=[building];
 p.jumpZ=p.jumpV=0;p.x=building.x-10;p.y=building.y;t.resolve444(p,17,p.x-8,p.y);
 assert.ok(Math.hypot(p.x-building.x,p.y-building.y)>=41,'real building retains its collision');
 p.jumpZ=t.cover444(building)+5;p.x=building.x;p.y=building.y;t.resolve444(p,17,p.x-8,p.y);
 assert.equal(p.x,building.x,'jump above real structure remains possible');
 t.title();
});

test('4.3.14 field seam: beam, attribute projectile, melee, crate and actual cover use world coordinates',()=>{
 const f0=t.ftStart({mapId:'national439',count:2,legend:'none'}),f=t.mode(),a=f.actors[0],b=f.actors[1],p=t.player(),m=t.region();f.intro=null;f.boats439=[];
 for(const z of f.zones){z.obs=[];z.boxes=[];z.items=[];z.mobs=[];z.visited=true;}t.enemies().splice(0);
 let cross=null;for(let y=200;y<m.world[1]-200&&!cross;y+=57)for(let x=830;x<m.world[0]-830&&!cross;x+=830)if(!t.firstWet([x-140,y],[x+140,y]))cross=[x,y];
 assert.ok(cross,'dry east/west seam');
 t.withHeight444(()=>0,()=>{
  t.place(a,p,cross[0]-28,cross[1]);t.place(b,b,cross[0]+80,cross[1]);const z0=a.zone,z1=b.zone;assert.notEqual(z0,z1);
  b.hp=b.max;b.inv=b.protection=b.air=0;p.jumpZ=p.jumpV=0;p.face=0;
  const target=t.view484(b,z1,z0);assert.equal(Math.round(target.x-p.x),108);
  const crate={id:994848,type:'wood',...t.local(z1,cross[0]+34,cross[1]),r:18};f.zones[z1].boxes.push(crate);
  assert.ok(t.gearEquip(a,'gearBeam'));const ev=t.beam443().heavy.events.at(-1);t.gearEvent(a,a.weapon34,{...ev,angle:0,mode:'heavy'});
  const shot=t.shots443().at(-1);assert.ok(shot);
  for(let i=0;i<60&&b.hp===b.max;i++)t.projectile(1/60);
  assert.ok(b.hp<b.max,'beam damages actor beyond storage boundary');assert.ok(crate.dead,'beam breaks crate across boundary');
  const before=t.world(shot.zone,shot);t.place(a,p,cross[0]+4,cross[1]);t.projectile(0);assert.equal(shot.zone,a.zone);assert.deepEqual(t.world(shot.zone,shot),before,'live beam position remains continuous when shooter crosses');
  // Real building blocks the same geometric line across the boundary.
  t.place(a,p,cross[0]-28,cross[1]);const house={kind:'house',r:20,...t.local(z1,cross[0]+14,cross[1])};f.zones[z1].obs.push(house);
  const dest=t.view484(b,z1,z0);assert.equal(t.worldClear484(p,dest,z0),false);f.zones[z1].obs=[];
  // Attribute projectile created by an off-screen actor hits across the seam.
  b.hp=b.max;b.inv=b.protection=0;f.elementShots483=[{owner:a.id,zone:z0,x:p.x,y:p.y,key:'blade',height:0,angle:0,speed:320,remaining:245,range:245,power:1,seen:new Set()}];
  for(let i=0;i<60&&b.hp===b.max;i++)t.artShots484(f,1/60);
  assert.ok(b.hp<b.max,'attribute projectile deals cross-seam damage');
  // Ordinary sword collision also reaches the next tile, without changing its actor's position.
  a.weapon34=null;a.element34=null;a.elementUntil34=0;p.atk=p.dash=p.spinTime=p.heavyLock=0;b.hp=b.max;b.inv=b.protection=0;t.place(b,b,cross[0]+13,cross[1]);p.face=0;
  t.attack(false);assert.ok(b.hp<b.max,'normal sword reaches across seam');assert.ok(Math.abs(t.world(b.zone,b)[0]-(cross[0]+13))<2);
 });
 t.draw();t.title();
});

function clear485(){
 t.ftStart({mapId:'national439',count:2,legend:'none'});const f=t.mode(),m=t.region(),[a,b]=f.actors,p=t.player();f.intro=null;f.boats439=[];
 for(const z of f.zones){z.obs=[];z.boxes=[];z.items=[];z.mobs=[];z.visited=true;}t.enemies().splice(0);
 const frame=m.frame472||{x:0,y:0,w:m.world[0],h:m.world[1]};
 const inside=(x,y,pad=180)=>x-pad>frame.x&&y-pad>frame.y&&x+pad<frame.x+frame.w&&y+pad<frame.y+frame.h;
 return {f,m,a,b,p,inside};
}
test('4.3.15 diagonal crossing preserves full world motion and real adjacent cover',()=>{
 const {f,m,a,b,p,inside}=clear485();let corner=null;
 for(let y=352;y<m.world[1]-352&&!corner;y+=352)for(let x=830;x<m.world[0]-830&&!corner;x+=830)if(inside(x,y)&&!t.firstWet([x-45,y-45],[x+45,y+45])&&!t.firstWet([x-45,y+45],[x+45,y-45]))corner=[x,y];
 assert.ok(corner,'dry four-tile junction');const [x,y]=corner;
 t.withHeight444(()=>0,()=>{
  t.place(a,p,x-8,y-8);p.jumpZ=p.jumpV=0;const old=a.zone;t.move(p,24,24);
  const [wx,wy]=t.world(a.zone,p);assert.ok(Math.abs(wx-x-16)<.15&&Math.abs(wy-y-16)<.15,JSON.stringify({wx,wy,x,y}));assert.notEqual(a.zone,old);
  t.place(b,b,x-8,y-8);b.local=true;b.remote=false;b.air=b.jv=0;const prior=b.zone;
  for(let i=0;i<10;i++)t.rivalMove444(b,1,1,1/60);
  const pos=t.world(b.zone,b);assert.ok(pos[0]>x&&pos[1]>y&&b.zone!==prior,JSON.stringify(pos));
  t.place(a,p,x-24,y+15);const q=t.local(a.zone,x+24,y+15);const right=f.zones[a.zone+1];right.obs=[{kind:'house',r:20,...t.local(right.id,x+24,y+15)}];
  p.jumpZ=p.jumpV=0;t.move(p,70,0);assert.ok(t.world(a.zone,p)[0]<x+5,'actual neighboring cover still blocks');
  right.obs=[];t.place(a,p,x-20,y+15);t.place(b,b,x-8,y+15);b.inv=b.protection=0;b.status34={};t.launch485(a,b,0,2,true);
  assert.ok(b.status34.flyUntil>f.elapsed,'knockback is not cancelled at storage boundary');for(let i=0;i<12;i++){f.elapsed+=1/60;t.statusMove485(b,b.zone,1/60);}
  assert.ok(t.world(b.zone,b)[0]>x+12,'knockback crosses into the next tile');
 });
 t.draw();t.title();
});
test('4.3.15 bombs, persistent hazards and homing missiles survive a district crossing',()=>{
 const {f,m,a,b,p,inside}=clear485();let seam=null;
 for(let y=200;y<m.world[1]-200&&!seam;y+=57)for(let x=830;x<m.world[0]-830&&!seam;x+=830)if(inside(x,y)&&!t.firstWet([x-170,y],[x+170,y]))seam=[x,y];
 assert.ok(seam);const [x,y]=seam;
 t.withHeight444(()=>0,()=>{
  t.place(a,p,x-30,y);t.place(b,b,x+100,y);const z0=a.zone,z1=b.zone;p.jumpZ=p.jumpV=p.face=0;a.face=0;b.hp=b.max;b.inv=b.protection=b.air=0;a.bomb448=1;
  assert.ok(t.bombLaunch485(a,0));const bomb=f.bombs448.at(-1),dest=t.world(bomb.zone,bomb);assert.ok(dest[0]>x+60,JSON.stringify(dest));
  const crate={id:996485,type:'wood',r:18,...t.local(z1,x+85,y)};f.zones[z1].boxes.push(crate);
  t.place(a,p,x+4,y);const shown=t.render484(f,[bomb],a.zone)[0];assert.deepEqual(t.world(shown.zone,shown),dest);assert.equal(t.world(shown.zone,{x:shown.x0,y:shown.y0})[0],x-30);
  f.elapsed=bomb.at+3;t.bombTick485();assert.ok(b.hp<b.max,'bomb damages across storage seam');assert.ok(crate.dead,'bomb breaks neighboring crate');
  b.hp=b.max;b.inv=b.protection=0;t.place(a,p,x-12,y);t.place(b,b,x+60,y);
  const second={id:996486,type:'wood',r:18,...t.local(z1,x+27,y)};f.zones[z1].boxes.push(second);t.addHazard485(a,'bomb',p.x,p.y,0);assert.ok(t.hazards().length);
  t.place(a,p,x+8,y);f.elapsed+=.025;t.hazardTick(.025);assert.ok(t.hazards().length,'hazard survives owner crossing');f.elapsed+=.18;t.hazardTick(.18);assert.ok(b.hp<b.max,'hazard damages neighboring actor');assert.ok(second.dead,'hazard breaks neighboring crate');
  b.hp=b.max;b.inv=b.protection=0;t.place(a,p,x-115,y);t.place(b,b,x+108,y);p.face=a.face=0;t.complete(a,'gigan');assert.equal(a.sword,'gigan');t.missileLaunch485(a);
  let crossed=false;for(let i=0;i<180&&b.hp===b.max;i++){t.missileTick485(1/60);crossed ||= f.missiles31.some(v=>t.world(v.zone,v)[0]>x);}
  assert.ok(crossed,'missile travels beyond internal seam');assert.ok(b.hp<b.max,'homing missile hits on neighboring tile');
 });
 t.draw();t.title();
});
test('4.3.15 possessed native body moves across districts without premature release',()=>{
 const {f,m,a,p,inside}=clear485();let seam=null;
 for(let y=200;y<m.world[1]-200&&!seam;y+=57)for(let x=830;x<m.world[0]-830&&!seam;x+=830)if(inside(x,y)&&!t.firstWet([x-140,y],[x+140,y]))seam=[x,y];
 assert.ok(seam);const [x,y]=seam;
 t.withHeight444(()=>0,()=>{
  t.place(a,p,x-12,y);const z0=a.zone,z1=z0+1,body=t.spawnAt(f.zones[z1],false);assert.ok(body);Object.assign(body,t.local(z1,x+8,y),{born:0});assert.ok(t.form(a,'ghost'));
  assert.ok(t.possessMob(a,t.view484(body,z1,z0)));assert.equal(a.zone,z1);assert.equal(t.ghostMob(a),body);
  t.place(a,p,x-6,y);t.ghostTick(a);assert.equal(a.zone,z0);assert.equal(t.ghostMob(a),body);assert.equal(a.form447.kind,'ghost');assert.equal(body.ghostOwner433,a.id);
  assert.ok(t.enemies().includes(body));assert.ok(!f.zones[z1].mobs.includes(body));assert.equal(body.x,p.x);assert.equal(body.y,p.y);
 });
 t.draw();t.title();
});

test('4.3.16 all national berths have a departure corridor and real helm input moves boats',()=>{
 t.ftStart({mapId:'national439',count:4,legend:'none',cpuDifficulty:'world'});const f=t.mode(),[a,b,c,d]=f.actors,p=t.player();f.intro=null;f.spawnClock=f.eventClock=1e9;
 for(const v of [b,c,d])v.local=true;
 const boats=f.boats439;assert.ok(boats.length>=150,'retain a large fleet');assert.ok(boats.every(v=>t.berthEscape486(v.x,v.y,v.face,boats,v)!==null),'every berth has a real clear outbound corridor');
 for(const boat of boats.slice(0,15)){
  for(const ship of boats)ship.seats=[null,null];a.boat439=null;a.swim443=null;a.safeLand439=null;p.jumpZ=p.jumpV=p.vx=p.vy=0;
  t.place(a,p,...boat.dock);assert.ok(t.board(a,p,boat));
  const origin=[boat.x,boat.y],an=Math.atan2(boat.y-boat.dock[1],boat.x-boat.dock[0]),dx=Math.cos(an),dy=Math.sin(an),keys=[...(Math.abs(dx)>.35?[dx>0?'ArrowRight':'ArrowLeft']:[]),...(Math.abs(dy)>.35?[dy>0?'ArrowDown':'ArrowUp']:[])];
  for(const k of keys)t.press(k);updates(20);for(const k of keys)t.release(k);
  assert.ok(Math.hypot(boat.x-origin[0],boat.y-origin[1])>12,JSON.stringify({id:boat.id,origin,now:[boat.x,boat.y],seat:a.boat439}));
 }
 t.title();
});
test('4.3.16 human second seat can take CPU helm and CPU captain sails with real input',()=>{
 t.ftStart({mapId:'region-kanto432',count:4,legend:'none',cpuDifficulty:'world'});const f=t.mode(),[a,b,c,d]=f.actors,p=t.player();f.intro=null;f.spawnClock=f.eventClock=1e9;
 const boat=f.boats439[0];t.place(b,b,...boat.dock);b.local=b.remote=false;assert.ok(t.board(b,b,boat));t.place(a,p,...boat.dock);assert.ok(t.board(a,p,boat));assert.equal(boat.seats[0],a.id,'human takes helm from CPU');
 const origin=[boat.x,boat.y],dir=t.berthEscape486(boat.x,boat.y,boat.face,f.boats439,boat);assert.notEqual(dir,null);
 for(let i=0;i<12;i++){const start=t.world(a.zone,a),end=[start[0]+Math.cos(dir)*5,start[1]+Math.sin(dir)*5];t.fleetMove(a,p,start,end,true);f.elapsed+=1/30;}
 assert.ok(Math.hypot(boat.x-origin[0],boat.y-origin[1])>20);t.syncFleet486(f);assert.equal(b.boat439,boat.id);
 const start=t.world(a.zone,a);p.jumpZ=20;p.jumpV=200;t.fleetMove(a,p,start,[start[0]+5,start[1]],false);assert.equal(a.boat439,null);assert.equal(boat.seats.find(v=>v!==null),b.id);
 const old=[boat.x,boat.y];for(let i=0;i<60&&b.boat439===boat.id;i++){f.elapsed+=1/30;t.rivalTick444(b,1/30);}
 assert.ok(Math.hypot(boat.x-old[0],boat.y-old[1])>20||b.boat439==null,'CPU captain progresses or legitimately disembarks');t.draw();t.title();
});
test('4.3.16 world CPU crosses dry seams, gathers real upgrades and attacks reachable rivals',()=>{
 const {f,m,a,b,p,inside}=clear485();f.opts.cpuDifficulty='world';let seam=null;
 for(let y=200;y<m.world[1]-200&&!seam;y+=57)for(let x=830;x<m.world[0]-830&&!seam;x+=830)if(inside(x,y)&&!t.firstWet([x-135,y],[x+135,y]))seam=[x,y];
 assert.ok(seam);const [x,y]=seam;t.withHeight444(()=>0,()=>{
  t.place(a,p,x-120,y+70);t.place(b,b,x-35,y);b.local=b.remote=false;b.air=b.jv=0;b.hp=b.max;b.inv=b.protection=0;
  const before=b.zone,z1=before+1,z=f.zones[z1],loot={id:9916486,kind:'attack',...t.local(z1,x+75,y),r:14};z.items.push(loot);
  const bad={id:9916487,kind:'anchor439',...t.local(before,x-10,y+10),r:14};f.zones[before].items.push(bad);assert.ok(t.bad486(bad));assert.equal(t.allowed(b,bad),true,'CPU is not immune to bad items');
  const old=b.levels.attack;for(let i=0;i<270&&b.levels.attack===old;i++){f.elapsed+=1/30;t.rivalTick444(b,1/30);}
  assert.notEqual(b.zone,before,'CPU visits the adjacent district without teleporting');assert.ok(b.levels.attack>old||loot.dead,'CPU actually gathers upgrade');
  t.place(a,p,x+33,y);t.place(b,b,x+18,y);p.inv=p.dash=p.spinTime=0;a.inv=a.protection=0;a.hp=a.max;p.hp=a.hp;b.ai473=null;b.cd=0;b.aiEvade=0;b.wind43=null;b.hp=b.max;
  const v=t.think(b,f.zones[b.zone],1/30);assert.ok(v.attackNow,'world CPU recognizes a real opening');
  const hp=a.hp;for(let i=0;i<100;i++){f.elapsed+=1/30;t.rivalTick444(b,1/30);p.inv=Math.max(0,p.inv-1/30);a.inv=Math.max(0,a.inv-1/30);if(a.hp<hp)break;}
  assert.ok(a.hp<hp,'CPU lands an actual attack, no damage shortcut');
 });t.title();
});

test('4.3.17 CPU plans a real detour around building cover and then reaches the target',()=>{
 const {f,m,a,b,p,inside}=clear485();f.opts.cpuDifficulty='world';let center=null;
 for(let y=350;y<m.world[1]-350&&!center;y+=96)for(let x=350;x<m.world[0]-350&&!center;x+=96){
  if(!inside(x,y,240))continue;
  if([-110,-55,0,55,110].every(d=>!t.firstWet([x-205,y+d],[x+205,y+d])))center=[x,y];
 }
 assert.ok(center,'find a naturally dry rectangular area');const [x,y]=center;
 t.withHeight444(()=>0,()=>{
  t.place(b,b,x-155,y);t.place(a,p,x+155,y);b.local=b.remote=false;b.air=b.jv=0;
  for(const dy of [-52,0,52]){const id=Math.floor(x/830)+Math.floor((y+dy)/352)*32;f.zones[id].obs.push({kind:'house',r:30,...t.local(id,x,y+dy)});}
  const start={x:x-155,y},goal={x:x+155,y},zone=b.zone,clear=(u,v)=>t.landClear487(b,zone,u,v);
  assert.equal(clear(start,goal),false,'physical wall obstructs direct motion');
  const route=t.route487(start,goal,38,clear,138,440);assert.ok(route.length>=2);assert.ok(route.some(q=>Math.abs(q.y-y)>90),'detour goes past the wall end');
  let prev=start;for(const q of route){assert.ok(clear(prev,q),'every planned segment is traversable');prev=q;}
  assert.ok(Math.hypot(prev.x-goal.x,prev.y-goal.y)<2);
  for(let i=0;i<420;i++){
   const off=t.world(b.zone,b),q={x:b.x+goal.x-off[0],y:b.y+goal.y-off[1]},[dx,dy]=t.direction487(b,q,f.zones[b.zone]);
   b.local=true;t.rivalMove444(b,dx,dy,1/60);b.local=false;f.elapsed+=1/60;
   if(Math.hypot(...t.world(b.zone,b).map((v,j)=>v-[goal.x,goal.y][j]))<25)break;
  }
  const end=t.world(b.zone,b);assert.ok(Math.hypot(end[0]-goal.x,end[1]-goal.y)<35,JSON.stringify({start,goal,end}));
 });t.title();
});

test('4.3.17 boat route avoids another real hull and seats stay synchronized before the next frame',()=>{
 const {f,m,a,b,p,inside}=clear485();let center=null;
 for(let y=352;y<m.world[1]-352&&!center;y+=352)for(let x=350;x<m.world[0]-350&&!center;x+=166){
  if(!inside(x,y,250))continue;
  if([-155,-75,0,75,155].every(dx=>[-110,0,110].every(dy=>t.boatWater486(x+dx,y+dy,0)&&t.boatWater486(x+dx,y+dy,Math.PI/2))))center=[x,y];
 }
 assert.ok(center,'open water along a district boundary');const [x,y]=center;
 const make=(id,xx,yy)=>({id,x:xx,y:yy,face:0,seats:[null,null],home:[xx,yy],dock:[xx,yy],moored:false,travel443:0});
 const ship=make(100,x-160,y),block=make(101,x,y);f.boats439=[ship,block];
 const start={x:ship.x,y:ship.y},goal={x:x+160,y},clear=(u,v)=>t.waterClear487(ship,[block],u,v);
 assert.equal(clear(start,goal),false);const path=t.route487(start,goal,54,clear,142,520);
 assert.ok(path.length>1,'boat navigates collision footprint');let prev=start;for(const q of path){assert.ok(clear(prev,q));prev=q;}assert.ok(Math.hypot(prev.x-goal.x,prev.y-goal.y)<2);
 t.place(a,p,ship.x,ship.y);t.place(b,b,ship.x,ship.y);b.local=true;assert.ok(t.board(a,p,ship));assert.ok(t.board(b,b,ship));
 const check=()=>{for(const [i,v] of [a,b].entries()){const pos=t.world(v.zone,v),offset=i===0?13:-22;assert.ok(Math.hypot(pos[0]-(ship.x+Math.cos(ship.face)*offset),pos[1]-(ship.y+Math.sin(ship.face)*offset))<.1,'rider position reflects current deck during helm update');}};
 check();for(const q of path){for(let i=0;i<100&&Math.hypot(ship.x-q.x,ship.y-q.y)>9;i++){const pos=t.world(a.zone,a),an=Math.atan2(q.y-ship.y,q.x-ship.x);t.fleetMove(a,p,pos,[pos[0]+Math.cos(an)*5,pos[1]+Math.sin(an)*5],true);f.elapsed+=1/60;check();}}
 assert.ok(Math.hypot(ship.x-goal.x,ship.y-goal.y)<45);assert.equal(b.boat439,ship.id);
 const pos=t.world(b.zone,b);b.air=20;b.jv=200;t.fleetMove(b,b,pos,[pos[0]+4,pos[1]],false);assert.equal(b.boat439,null);
 const airborne=t.world(b.zone,b),s0=t.world(a.zone,a);t.fleetMove(a,p,s0,[s0[0]+4,s0[1]],true);assert.deepEqual(t.world(b.zone,b),airborne,'jumped passenger no longer follows deck');t.title();
});

test('4.3.17 high-tier CPU fires the legal long-range beam technique across districts',()=>{
 const {f,m,a,b,p,inside}=clear485();f.opts.cpuDifficulty='world';let seam=null;
 for(let y=250;y<m.world[1]-250&&!seam;y+=64)for(let x=830;x<m.world[0]-830&&!seam;x+=830)if(inside(x,y,240)&&!t.firstWet([x-235,y],[x+235,y]))seam=[x,y];
 assert.ok(seam);const [x,y]=seam;t.withHeight444(()=>0,()=>{
  t.place(b,b,x-190,y);t.place(a,p,x+200,y);b.local=b.remote=false;b.air=b.jv=0;b.cd=b.inv=b.protection=0;b.hp=b.max;a.inv=a.protection=p.inv=0;a.hp=a.max;p.hp=a.hp;
  assert.ok(t.gearEquip(b,'gearBeam'));const choice=t.rangedChoice487(b,f.zones[b.zone],b.weapon34);assert.ok(choice,'actual projectile reaches a target beyond normal attack radius');assert.ok(['heavy','dashheavy'].includes(choice.mode),JSON.stringify(choice));
  const decision=t.think(b,f.zones[b.zone],1/30);assert.ok(decision.attackNow&&b.fire487,'CPU chooses the firing opportunity independently of local district plan');
  const hp=a.hp;assert.ok(t.fire487(b,0));assert.ok(b.weapon34.action);for(let i=0;i<160&&a.hp===hp;i++){f.elapsed+=1/60;t.gearTick(b);t.projectile(1/60);}
  assert.ok(a.hp<hp,'real beam projectile damages target, not a CPU shortcut');
 });t.title();
});
