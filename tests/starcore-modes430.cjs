'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),M=require('../starcore-modes430.js');
const seed=n=>()=>{n=(n*1664525+1013904223)>>>0;return n/4294967296;};
function run(m,seconds,inputs){for(let i=0;i<Math.ceil(seconds/.05)&&!m.result;i++)M.step(m,.05,inputs);return m;}
const set=(a,x,y,z=0)=>Object.assign(a,{x,y,z,vz:0});
function empty(event,opts={}){const m=M.create({mode:'deluxe',event,humans:4,random:seed(12),...opts});m.obs=[];return m;}
test('all 10 real event rule sets resolve for singles and 2v2 with CPU scoring',()=>{
 for(const e of M.EVENTS)for(const team of [false,true]){const m=M.create({mode:'deluxe',event:e.id,team,random:seed(23),difficulty:3,jobs:['drill','wing','beam','healer']});m.actors.forEach(a=>a.human=false);run(m,e.time+2);assert.ok(m.result,e.id);assert.ok(m.result.winners.length,e.id);assert.ok(m.scores.some(n=>n>0),e.id+' objective score');assert.ok(m.actors.every(a=>Number.isFinite(a.x)&&Number.isFinite(a.y)),e.id);assert.ok(m.result.winners.every(i=>m.scoreIds.includes(i)));}
});
test('objective rules: carry, kart pressure, panel ownership, race checkpoint and area scoring',()=>{
 let m=empty('basket');set(m.actors[0],m.items[0].x,m.items[0].y);M.step(m,.05);assert.equal(m.actors[0].carrying,0);set(m.actors[0],m.goals[0].x,m.goals[0].y);M.step(m,.05);assert.equal(m.scores[0],1);
 m=empty('treasure');set(m.actors[0],m.items[0].x,m.items[0].y);M.step(m,.05);set(m.actors[0],m.goals[0].x,m.goals[0].y);M.step(m,.05);assert.equal(m.scores[0],3);
 m=empty('cart',{team:true});m.cart.x=150;set(m.actors[0],150,280);set(m.actors[2],160,280);M.step(m,.05);assert.equal(m.scores[0],3);
 m=empty('panels');let p=m.panels[0];set(m.actors[0],p.x+20,p.y+20);run(m,.5);assert.equal(p.owner,0);assert.equal(m.scores[0],1);
 m=empty('race');set(m.actors[0],m.checkpoints[0].x,m.checkpoints[0].y);M.step(m,.05);assert.equal(m.actors[0].checkpoint,1);
 m=empty('area');set(m.actors[0],480,280);run(m,1);assert.ok(m.scores[0]>.8);
});
test('police capture, rescue, both win conditions, player can select either faction',()=>{
 const m=M.create({mode:'police',humans:4,policeRole:'thief'});m.obs=[];const [thief,cop,ally,cop2]=m.actors;assert.equal(thief.team,1);set(cop,100,100);set(thief,120,100);M.step(m,.05);assert.ok(thief.caught);set(cop,900,500);set(cop2,900,150);set(ally,m.jail.x,m.jail.y);run(m,1.1);assert.equal(thief.caught,false);set(cop,130,100);set(cop2,500,90);set(thief,130,100);set(ally,500,90);thief.safe=ally.safe=0;M.step(m,.05);assert.deepEqual(m.result.winners,[0]);
 const n=M.create({mode:'police',humans:4});n.time=.01;M.step(n,.05);assert.deepEqual(n.result.winners,[1]);
});
test('seven jobs each have five functional attack modes, projectiles and airborne damage',()=>{
 for(const job of Object.keys(M.JOBS))for(const mode of ['normal','heavy','dash','air','airheavy']){const m=empty('basket',{jobs:[job,'sword','sword','sword']});const a=m.actors[0],t=m.actors[1];set(a,400,280,mode.startsWith('air')?40:0);set(t,455,280);a.face=0;assert.ok(M.attack(m,a,mode),job+mode);run(m,.6);assert.ok(t.hp<t.max,job+' '+mode+' did not hit');assert.ok(a.lastAttack===mode);}
});
test('sword area shields teammates, blocks repeatedly, can be broken and reactivated after penalty',()=>{
 const m=empty('basket',{team:true,jobs:['sword','hammer','wing','beam']});const [a,b,ally]=m.actors;set(a,400,280);set(ally,430,280);set(b,470,280);assert.ok(M.support(m,a));assert.equal(M.hurt(m,ally,20,b),0);assert.equal(ally.hp,ally.max);assert.equal(a.shieldHP,18);M.hurt(m,ally,30,b);assert.equal(a.shield,0);assert.ok(a.breakTime>0);assert.ok(ally.hp<ally.max);assert.equal(M.support(m,a),false);run(m,2.5);assert.ok(M.support(m,a));run(m,1.9);assert.ok(M.support(m,a));
});
test('parasol front contact and projectile clash, wing duration/nonstacking, beam healing, healer revival',()=>{
 let m=empty('basket',{team:true,jobs:['parasol','beam','wing','healer']});const [a,e,ally]=m.actors;set(a,400,280);set(e,455,280);a.face=0;run(m,.8,[{attack:true}]);assert.ok(a.guard);assert.ok(e.hp<e.max);assert.equal(M.hurt(m,a,10,e),0);set(e,350,280);assert.ok(M.hurt(m,a,10,e)>0);run(m,.1,[{}]);assert.equal(a.guard,false);
 m=empty('basket',{team:true,jobs:['wing','beam','beam','healer']});set(m.actors[0],400,280);set(m.actors[2],460,280);assert.ok(M.support(m,m.actors[0]));assert.equal(m.actors[2].buff,6);const scale=m.actors[2].buff;assert.equal(M.support(m,m.actors[0]),false);assert.equal(m.actors[2].buff,scale);run(m,6.1);assert.equal(m.actors[2].buff,0);
 m=empty('basket',{team:true,jobs:['beam','sword','healer','sword']});const [beam,,heal]=m.actors;set(beam,400,280);set(heal,480,280);heal.hp=30;beam.face=0;assert.ok(M.support(m,beam));run(m,.3);assert.ok(heal.hp>30);beam.hp=30;assert.ok(M.support(m,heal));assert.ok(beam.hp>=64);
 m=M.create({mode:'hunters',humans:4,jobs:['healer','sword','wing','beam']});m.obs=[];set(m.actors[0],100,100);set(m.actors[1],120,100);m.actors[1].hp=0;m.actors[1].down=8;assert.ok(M.support(m,m.actors[0]));assert.equal(m.actors[1].down,0);assert.ok(m.actors[1].hp>0);
});
test('drill destroys only fragile obstacles, burrow expires and movement obeys height',()=>{
 const m=M.create({mode:'deluxe',event:'race',humans:4,jobs:['drill','wing','sword','beam']});const a=m.actors[0],frag=m.obs.find(b=>b.fragile),fixed=m.obs.find(b=>!b.fragile);set(a,frag.x-30,frag.y+frag.h/2);a.face=0;M.attack(m,a,'heavy');assert.ok(frag.dead);assert.equal(fixed.dead,false);assert.ok(M.support(m,a));assert.equal(a.burrow,4);run(m,4.1);assert.equal(a.burrow,0);set(a,fixed.x-15,fixed.y+25);const x=a.x;M.travel(m,a,30,0);assert.equal(a.x,x);a.z=100;M.travel(m,a,30,0);assert.ok(a.x>x);
});
test('three hunter bosses have separate patterns, win/loss/rank/reward and isolated progression',()=>{
 assert.equal(new Set(M.BOSSES.map(b=>b.pattern.join(','))).size,3);
 for(const b of M.BOSSES){const m=M.create({mode:'hunters',boss:b.id,humans:4,levels:{sword:5}});assert.ok(m.actors[0].max>M.JOBS.sword.hp);run(m,3);assert.ok(m.boss.phase>0);m.boss.hp=0;M.step(m,.05);assert.equal(m.result.rank,'S');assert.ok(m.result.reward>0);}
 const failed=M.create({mode:'hunters',humans:4});failed.actors.forEach(a=>{a.hp=0;a.down=10;});M.step(failed,.05);assert.equal(failed.result.reward,0);assert.deepEqual(failed.result.winners,[]);
 const arena=empty('basket',{levels:{sword:5}});assert.equal(arena.actors[0].max,M.JOBS.sword.hp);assert.equal(arena.actors[0].level,0);
});
test('tournament points, pause, replay, integration and offline asset declarations',()=>{
 const total={0:0,1:0,2:0,3:0};M.tournamentPoints(total,{scores:[4,2,2,0]});assert.deepEqual(total,{0:5,1:3,2:3,3:1});
 const m=M.create({event:'basket',humans:4});m.paused=true;M.step(m,.05);assert.equal(m.t,0);m.paused=false;M.step(m,.05);assert.ok(m.t>0);const replay=M.create(m.config);assert.equal(replay.t,0);assert.deepEqual(replay.scores,[0,0,0,0]);
 const html=fs.readFileSync(require.resolve('../game.html'),'utf8');assert.ok(html.includes('StarCoreModes430UI.open'));assert.ok(html.includes('parasolIntercept430'));assert.ok(html.includes('w.shield430Held'));
 const manifest=require('../version.json');for(const f of ['starcore-modes430.js','starcore-modes430-ui.js']){assert.ok(manifest.files.includes('./'+f));new vm.Script(fs.readFileSync(require.resolve('../'+f),'utf8'));}
});
test('actual Field Trial parasol shield activates on held input, ticks contact and intercepts only the front and proper altitude',()=>{
 const html=fs.readFileSync(require.resolve('../game.html'),'utf8'),i=html.indexOf('function parasolGuard430('),j=html.indexOf('function parasolPaint430(',i);assert.ok(i>=0&&j>i);
 const part=html.slice(i,j),contact=html.slice(html.indexOf('function contact468('),html.indexOf('function edge468('));
 const api=new Function(`
 let ft={phase:'field',zone:0,actors:[],elapsed:1,projectiles34:[],gearShots445:[]},p={x:200,y:300,face:0,jumpZ:0,gearHold445:{kind:'gearParasol',at:0}},state='play',cinematic=null,shots=[],hits=0,attacks=0;
 const a={id:0,zone:0,x:200,y:300,face:0,weapon34:{kind:'gearParasol',until:20}},e={id:1,zone:0,x:246,y:300,r:10,hp:20};ft.actors=[a,e];
 const sc445Now=()=>ft.elapsed,sc445Weapon=a=>a?.weapon34,sc445Pos=a=>a===ft.actors[0]?p:a,sc445AirHeight=()=>0,sc445TargetHeight=()=>0,ft458Metric=()=>1,sc445Playing=()=>true,ft34Targets=()=>[e],sc445Targets=()=>[e],sc445Zone=a=>a.zone,sc445Clear=()=>true,sc445Power=()=>2,sc445Damage=(a,e,n)=>{e.hp-=n;hits++;},sfx=()=>{},dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),clamp=(n,l,h)=>Math.min(h,Math.max(l,n));
 let sc445Attack=()=>++attacks,sc445Tick=()=>0,sc445Block=()=>false,ft34ProjectileTick=()=>{},sc445ProjectileStep=()=>{},update=()=>{};
 const ft34ArcHeight=()=>120;
 `+contact+part+`
 return {a,e,p,ft,tick:()=>sc445Tick(a),guard:()=>!!parasolGuard430(a),block:(x,y)=>sc445Block(a,x,y),intercept:(q,dt)=>parasolIntercept430([q],dt),release:()=>{p.gearHold445=null;return sc445Attack(a,'heavy',0)},hits:()=>hits,attacks:()=>attacks};
 `)();
 api.tick();assert.ok(api.guard());assert.equal(api.hits(),1);assert.ok(api.block(250,300));assert.equal(api.block(150,300),false);
 const front={x:300,y:300,vx:-450,vy:0,life:1,zone:0,owner:1,r:8};api.intercept(front,.08);assert.equal(front.life,0);
 const behind={x:150,y:300,vx:50,vy:0,life:1,zone:0,owner:1,r:8};api.intercept(behind,.08);assert.equal(behind.life,1);
 const high={...front,kind:'cracker',flight:2,h:150,life:1};api.intercept(high,.08);assert.equal(high.life,1);
 api.ft.elapsed+=.3;api.tick();assert.equal(api.hits(),2);assert.equal(api.release(),false);assert.equal(api.attacks(),0);assert.equal(api.guard(),false);
});
test('actual UI navigation: every mode starts, pauses, resumes, finishes, replays and returns; series permits job changes',()=>{
 class El{constructor(tag){this.tagName=tag.toUpperCase();this.children=[];this.style={};this._html='';this.textContent='';}append(...xs){for(const x of xs){x.parent=this;this.children.push(x);}}set innerHTML(v){this._html=v;this.children=[];}get innerHTML(){return this._html;}setAttribute(){}remove(){if(this.parent)this.parent.children=this.parent.children.filter(x=>x!==this);}getContext(){return new Proxy({},{get:(o,k)=>o[k]||(()=>{}),set:(o,k,v)=>(o[k]=v,true)});}}
 const body=new El('body'),doc={body,createElement:t=>new El(t)},store={'existing-story-save':'stage15','existing-field-save':'best987'},listeners={},win={StarCoreModes430:{...M,create:c=>{current=M.create(c);return current;}},addEventListener:(k,v)=>listeners[k]=v,removeEventListener:k=>delete listeners[k]};
 let current,raf,clock=0,closed=false;
 const context={window:win,document:doc,localStorage:{getItem:k=>store[k],setItem:(k,v)=>store[k]=v},navigator:{getGamepads:()=>[]},performance:{now:()=>clock},requestAnimationFrame:f=>(raf=f,1),cancelAnimationFrame:()=>{raf=null;}};
 vm.runInNewContext(fs.readFileSync(require.resolve('../starcore-modes430-ui.js'),'utf8'),context);
 const nodes=(e=body)=>[e,...e.children.flatMap(c=>nodes(c))],button=(text,e=body)=>{const n=nodes(e).find(x=>x.tagName==='BUTTON'&&x.textContent===text);assert.ok(n,text);n.onclick();},card=name=>{const h=nodes().find(n=>n.tagName==='H2'&&n.textContent===name);assert.ok(h,name);return h.parent;},frame=()=>{assert.ok(raf);const f=raf;clock+=16;f(clock);};
 win.StarCoreModes430UI.open(()=>closed=true);
 for(const [name,id] of [['ドロケイ','police'],['バトルデラックス','deluxe'],['ハンターズ','hunters']]){
  button('選択',card(name));button('開始');assert.equal(current.mode,id);frame();button('一時停止');assert.equal(current.paused,true);button('再開');assert.equal(current.paused,false);M.finish(current,[0],'test');frame();button('再戦');assert.equal(current.result,null);frame();button('一時停止');button('モード選択');assert.ok(card('ドロケイ'));
 }
 button('選択',card('バトルデラックス'));const select=nodes().find(x=>x.tagName==='SELECT'&&x.parent.textContent==='競技');assert.ok(select);select.value='series';select.onchange();button('開始');assert.equal(current.event,'basket');M.finish(current,[0],'test');frame();button('次の競技・ジョブ変更');assert.ok(nodes().some(x=>x.textContent==='次の競技｜ジョブ変更'));button('開始');assert.equal(current.event,'cart');button('一時停止');button('モード選択');button('← スターコアに戻る');assert.ok(closed);assert.equal(store['existing-story-save'],'stage15');assert.equal(store['existing-field-save'],'best987');assert.ok(store['starcore-430-hunter-progress-v1']);
});
test('roofs are solid landing surfaces, jumpable and safe to walk off; CPU navigates around walls',()=>{
 const m=empty('basket'),a=m.actors[0];m.obs=[{x:400,y:200,w:100,h:100,height:75,fragile:false,dead:false}];
 set(a,450,250,125);a.vz=-150;run(m,.7);assert.equal(a.z,75);assert.equal(M.surface(m,a),75);
 M.step(m,.05,[{jump:true}]);assert.ok(a.z>75);run(m,2);assert.equal(a.z,75);run(m,.9,[{x:1}]);assert.ok(a.x>510);assert.equal(a.z,0);
 set(a,350,250);const q=M.route(m,a,{x:550,y:250});assert.notEqual(q.y,250);assert.ok(q.x<400||q.y<200||q.y>300);
 const drill=empty('basket',{jobs:['drill','sword','wing','beam']});drill.obs=[{x:400,y:200,w:100,h:100,height:42,fragile:true,dead:false}];set(drill.actors[0],450,250);drill.actors[0].burrow=.01;M.step(drill,.05);assert.ok(drill.actors[0].x<=385||drill.actors[0].x>=515||drill.actors[0].y<=185||drill.actors[0].y>=315);
});
test('new parasol deflects incoming shots only from front and comparable elevation',()=>{
 const make=(z,x=500,angle=Math.PI)=>{const m=empty('basket',{jobs:['parasol','beam','wing','healer']});const [a,b]=m.actors;set(a,400,280);set(b,x,280,z);a.face=0;b.face=angle;a.guard=true;a.hold=.5;a.wasAttack=true;return {m,a,b};};
 let {m,a,b}=make(0);M.attack(m,b,'normal');run(m,.15,[{attack:true}]);assert.equal(a.hp,a.max);assert.equal(m.shots.length,0);
 ({m,a,b}=make(100));M.attack(m,b,'normal');run(m,.1,[{attack:true}]);assert.ok(m.shots.length>0);
 ({m,a,b}=make(0,300,0));M.attack(m,b,'normal');run(m,.25,[{attack:true}]);assert.ok(a.hp<a.max);
});
test('hunters CPU plays all three bosses from start to real result across difficulties',()=>{
 for(const b of M.BOSSES)for(const difficulty of [1,2,3]){const m=M.create({mode:'hunters',boss:b.id,difficulty,random:seed(23),jobs:['sword','hammer','parasol','healer']});m.actors.forEach(a=>a.human=false);run(m,122);assert.ok(m.result,b.id);assert.ok(m.boss.phase>2);assert.ok(m.actors.some(a=>a.lastAttack));if(m.result.winners.length)assert.ok(m.result.reward>0);else assert.equal(m.result.reward,0);}
});
test('external engine can advance objectives and time without simulating actor movement or boss attacks',()=>{
 const m=empty('basket');const a=m.actors[0];set(a,m.items[0].x,m.items[0].y);a.human=false;
 M.advanceRules(m,.05);assert.equal(a.carrying,0);set(a,m.goals[0].x,m.goals[0].y);const before=[a.x,a.y,a.hp];M.advanceRules(m,.05);assert.equal(m.scores[0],1);assert.deepEqual([a.x,a.y,a.hp],before);assert.equal(m.shots.length,0);
 m.time=.01;M.advanceRules(m,.05);assert.deepEqual(m.result.winners,[0]);const t=m.t;M.advanceRules(m,.05);assert.equal(m.t,t);
 const h=M.create({mode:'hunters',humans:4});const phase=h.boss.phase;for(let i=0;i<60;i++)M.advanceRules(h,.05);assert.equal(h.boss.phase,phase);h.boss.hp=0;M.advanceRules(h,.05);assert.equal(h.result.reason,'討伐成功');
});
