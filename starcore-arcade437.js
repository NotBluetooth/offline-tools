/* Original Star Core spin-offs. Reuses the existing directional StarCoreRig. */
(function(root){
'use strict';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), TAU=2*Math.PI, rnd=(rng,n)=>Math.floor(rng()*n);
const ROLES=[
 {name:'ソード',cost:65,hp:104,attack:20,reach:46,speed:46,interval:.74,palette:0},
 {name:'ハンマー',cost:110,hp:240,attack:45,reach:43,speed:23,interval:1.35,palette:1},
 {name:'ビーム',cost:100,hp:77,attack:19,reach:143,speed:32,interval:.86,palette:3},
 {name:'ウィング',cost:85,hp:69,attack:13,reach:40,speed:77,interval:.45,palette:2},
 {name:'ヒーラー',cost:130,hp:90,attack:12,reach:100,speed:30,interval:1.25,palette:0,heal:25}
];
const DIFF={'very-easy':.74,easy:.86,normal:1,hard:1.12,'very-hard':1.24,world:1.37};
const STAGES=[{name:'星の草原',hp:620,time:105,rate:1,colors:['#386b65','#244d55']},{name:'黄昏の工廠',hp:850,time:120,rate:1.16,colors:['#866853','#403f5c']},{name:'星晶要塞',hp:1120,time:140,rate:1.3,colors:['#54486c','#242e54']}];
function battleEngine(level=0,difficulty='normal',rng=Math.random){
 const stage=STAGES[clamp(level|0,0,2)], diff=DIFF[difficulty]||1;
 const s={stage,diff,time:0,energy:[150,130],hp:[stage.hp,Math.round(stage.hp*diff)],maxHp:[stage.hp,Math.round(stage.hp*diff)],units:[],cool:[0,0,0,0,0],cpuCool:[0,0,0,0,0],level:[1,1],pulse:0,aiWait:.6,kills:0,result:null,fx:[],lane:0};
 const cap=()=>240+(s.level[0]-1)*80;
 function spawn(team,id,lane){const r=ROLES[id],cool=team?s.cpuCool:s.cool;if(!r||s.result||!(lane===0||lane===1)||cool[id]>0||s.energy[team]<r.cost||s.units.filter(u=>u.team===team).length>=22)return false;
  s.energy[team]-=r.cost;cool[id]=Math.max(.8,r.cost/70);s.units.push({team,id,lane,x:team?818:82,hp:r.hp,max:r.hp,atk:0,flash:0,walk:0,phase:rnd(rng,60)});return true}
 s.spawn=(id,lane=s.lane)=>spawn(0,id,lane);
 s.upgrade=()=>{const cost=115+s.level[0]*45;if(s.result||s.level[0]>=4||s.energy[0]<cost)return false;s.energy[0]-=cost;s.level[0]++;return true};
 s.burst=()=>{if(s.result||s.pulse<100)return false;s.pulse=0;for(const u of s.units)if(u.team===1){u.hp-=48;u.flash=.18} s.fx.push({x:450,lane:0,life:.6,kind:'pulse'},{x:450,lane:1,life:.6,kind:'pulse'});return true};
 s.step=dt=>{if(s.result)return;dt=clamp(dt,0,.05);s.time+=dt;s.energy[0]=Math.min(cap(),s.energy[0]+dt*(18+5*(s.level[0]-1)));s.energy[1]=Math.min(400,s.energy[1]+dt*19*stage.rate*diff);s.pulse=Math.min(100,s.pulse+dt*4.7);for(const arr of [s.cool,s.cpuCool])for(let i=0;i<arr.length;i++)arr[i]=Math.max(0,arr[i]-dt);
  s.aiWait-=dt;if(s.aiWait<=0){const threat=[0,1].map(l=>s.units.filter(u=>u.lane===l&&u.team===0).reduce((a,u)=>a+u.hp*(1+u.x/900),0)-s.units.filter(u=>u.lane===l&&u.team===1).reduce((a,u)=>a+u.hp,0));const lane=threat[0]===threat[1]?rnd(rng,2):threat[0]>threat[1]?0:1;
   const allies=s.units.filter(u=>u.lane===lane&&u.team===1),enemies=s.units.filter(u=>u.lane===lane&&u.team===0);const candidates=[...ROLES.keys()].filter(i=>s.cpuCool[i]<=0&&s.energy[1]>=ROLES[i].cost);if(candidates.length){const scores=candidates.map(i=>[i,(i===1&&enemies.length>1?4:0)+(i===2&&allies.some(u=>u.id===1)?4:0)+(i===4&&allies.some(u=>u.hp<u.max*.6)?5:0)+(i===3&&threat[1-lane]<0?2:0)+rng()*3]);scores.sort((a,b)=>b[1]-a[1]);spawn(1,scores[0][0],lane)}s.aiWait=(.65+rng()*.72)/diff;}
  for(const u of s.units){if(u.hp<=0)continue;const r=ROLES[u.id],dir=u.team?-1:1;u.atk=Math.max(0,u.atk-dt);u.flash=Math.max(0,u.flash-dt);let front=s.units.filter(v=>v.team!==u.team&&v.lane===u.lane&&v.hp>0&&dir*(v.x-u.x)>=-12).sort((a,b)=>Math.abs(a.x-u.x)-Math.abs(b.x-u.x))[0];const base=u.team?52:848,dist=front?Math.abs(front.x-u.x):Math.abs(base-u.x);let target=front&&dist<=r.reach?front:null;const heal=r.heal&&s.units.filter(v=>v!==u&&v.team===u.team&&v.lane===u.lane&&v.hp>0&&v.hp<v.max-7&&Math.abs(v.x-u.x)<r.reach).sort((a,b)=>a.hp/a.max-b.hp/b.max)[0];
   if(heal&&u.atk<=0){heal.hp=Math.min(heal.max,heal.hp+r.heal);u.atk=r.interval;s.fx.push({x:heal.x,lane:u.lane,life:.38,kind:'heal'})}else if(target||(!front&&dist<=r.reach)){if(u.atk<=0){u.atk=r.interval;const damage=r.attack*(u.team?diff:1);if(target){target.hp-=damage;target.flash=.18;s.fx.push({x:target.x,lane:u.lane,life:.22,kind:'hit'});if(u.id===1)for(const v of s.units)if(v!==target&&v.team!==u.team&&v.lane===u.lane&&Math.abs(v.x-target.x)<45){v.hp-=damage*.42;v.flash=.13}}else{s.hp[1-u.team]-=damage;s.fx.push({x:base,lane:u.lane,life:.25,kind:'hit'})}}}
   else {const friend=s.units.some(v=>v!==u&&v.team===u.team&&v.lane===u.lane&&v.hp>0&&dir*(v.x-u.x)>0&&dir*(v.x-u.x)<25);if(!friend){u.x=clamp(u.x+dir*r.speed*dt,52,848);u.walk+=dt*r.speed*.19}}
  }
  for(const u of s.units)if(u.hp<=0){if(u.team){s.kills++;s.energy[0]=Math.min(cap(),s.energy[0]+14);s.pulse=Math.min(100,s.pulse+5)}s.fx.push({x:u.x,lane:u.lane,life:.4,kind:'ko'})}s.units=s.units.filter(u=>u.hp>0);
  for(const e of s.fx)e.life-=dt;s.fx=s.fx.filter(e=>e.life>0);
  if(s.hp[0]<=0||s.hp[1]<=0||s.time>=stage.time){const a=Math.max(0,s.hp[0])/s.maxHp[0],b=Math.max(0,s.hp[1])/s.maxHp[1];s.result=a===b?'draw':a>b?'win':'lose'}
 };return s
}
const TRACKS=[
 {name:'星原サーキット',grass:'#477b64',road:'#455664',points:[[0,0],[310,-20],[500,95],[460,320],[190,360],[-90,270],[-160,120]]},
 {name:'クリスタル渓谷',grass:'#7b5c67',road:'#555368',points:[[0,0],[250,-65],[410,10],[480,210],[270,280],[160,155],[-40,340],[-190,190],[-120,55]]},
 {name:'天港スカイウェイ',grass:'#365c84',road:'#3e4b63',points:[[0,0],[210,-125],[450,-90],[530,100],[420,235],[190,180],[100,345],[-120,300],[-230,120]]}
];
function makeTrack(index){
 const def=TRACKS[clamp(index|0,0,2)],p=def.points,pts=[];let len=0;
 for(let i=0;i<p.length;i++){const a=p[(i+p.length-1)%p.length],b=p[i],c=p[(i+1)%p.length],d=p[(i+2)%p.length];for(let j=0;j<30;j++){let t=j/30,t2=t*t,t3=t*t2;let xy=[0,1].map(k=>.5*((2*b[k])+(-a[k]+c[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t2+(-a[k]+3*b[k]-3*c[k]+d[k])*t3));if(pts.length)len+=Math.hypot(xy[0]-pts.at(-1).x,xy[1]-pts.at(-1).y);pts.push({x:xy[0],y:xy[1],s:len})}}
 len+=Math.hypot(pts[0].x-pts.at(-1).x,pts[0].y-pts.at(-1).y);pts.push({...pts[0],s:len});
 function point(s,lane=0){s=((s%len)+len)%len;let lo=0,hi=pts.length-1;while(hi-lo>1){let m=(lo+hi)>>1;if(pts[m].s<=s)lo=m;else hi=m}const a=pts[lo],b=pts[hi],q=(s-a.s)/(b.s-a.s),yaw=Math.atan2(b.y-a.y,b.x-a.x);return {x:a.x+(b.x-a.x)*q-Math.sin(yaw)*lane,y:a.y+(b.y-a.y)*q+Math.cos(yaw)*lane,yaw}}
 const scenery=[];for(let i=0;i<155;i++){const x=-320+((i*1427)%1050),y=-230+((i*2179)%810);if(pts.every(v=>(v.x-x)**2+(v.y-y)**2>85**2))scenery.push({x,y,r:5+i%13,k:i%3})}
 return {...def,pts,len,point,scenery}
}
const ITEMS=['ターボセル','磁気パルス','防護フィールド'];
function raceEngine(index=0,difficulty='normal',rng=Math.random,laps=3,palette=0){
 const track=makeTrack(index),limit=laps*track.len,diff=DIFF[difficulty]||1,s={track,laps,limit,time:0,countdown:3,racers:[],result:null,fx:[],lastCollision:-Infinity,pads:Array.from({length:6},(_,i)=>({s:track.len*(i+.54)/6,lane:i%2?21:-21})),control:{steer:0,drift:false},finished:[]};
 for(let i=0;i<8;i++)s.racers.push({id:i,palette:i?i%4:palette,name:i?'CPU '+i:'あなた',s:-i*22-8,lane:(i%2?1:-1)*16,v:0,boost:0,slow:0,shield:0,drift:0,item:null,lastPad:'',finish:null,personality:rng(),ai:0,drifting:false});
 const player=s.racers[0];s.player=player;
 function use(r){if(r.item===null||r.finish!==null||s.countdown>0||s.result)return false;const item=r.item;r.item=null;if(item===0)r.boost=Math.max(r.boost,2.4);if(item===2)r.shield=4.5;if(item===1){let hit=0;for(const other of s.racers)if(other!==r&&other.finish===null&&Math.abs(other.s-r.s)<150&&other.shield<=0){other.slow=Math.max(other.slow,1.45);hit++}r.boost=Math.max(r.boost,hit?.45:.75);s.fx.push({s:r.s,life:.5})}return true}
 s.use=()=>use(player);s.rank=()=>[...s.racers].sort((a,b)=>a.finish!==null&&b.finish!==null?a.finish-b.finish:a.finish!==null?-1:b.finish!==null?1:b.s-a.s);
 s.step=dt=>{if(s.result)return;dt=clamp(dt,0,.05);if(s.countdown>0){s.countdown=Math.max(0,s.countdown-dt);return}s.time+=dt;
 for(const r of s.racers){if(r.finish!==null)continue;r.boost=Math.max(0,r.boost-dt);r.slow=Math.max(0,r.slow-dt);r.shield=Math.max(0,r.shield-dt);
 const pos=track.point(r.s),ahead=track.point(r.s+40),bend=Math.atan2(Math.sin(ahead.yaw-pos.yaw),Math.cos(ahead.yaw-pos.yaw));let steer,drift;
 if(!r.id){steer=s.control.steer;drift=s.control.drift}else{r.ai-=dt;if(r.ai<=0){r.ai=.25+rng()*.65;const mod=((r.s%track.len)+track.len)%track.len,pad=s.pads.find(p=>p.s>=mod&&p.s-mod<125);r.target=pad&&r.item===null?pad.lane:Math.sin(r.s/190+r.personality*TAU)*29;if(r.item!==null&&(r.item!==1||s.racers.some(q=>q!==r&&Math.abs(q.s-r.s)<120))&&rng()<.65)use(r)}steer=clamp(((r.target||0)-r.lane)/22+bend*1.2,-1,1);drift=Math.abs(bend)>.32&&Math.abs(steer)>.15&&rng()<.8}
 if(drift&&Math.abs(steer)>.12&&r.v>30){r.drift=Math.min(2.1,r.drift+dt);r.drifting=true}else{if(r.drifting&&r.drift>.45)r.boost=Math.max(r.boost,Math.min(1.9,r.drift*.85));r.drift=0;r.drifting=false}
 r.lane=clamp(r.lane+(steer*(drift?91:67)-bend*r.v*.92)*dt,-79,79);
 const cpuPace=clamp(.85+diff*.13+(r.personality-.5)*.14,.75,1.14);
 let speed=(r.id?155*cpuPace:159)*(r.boost?1.42:1)*(r.slow?.55:1)*(Math.abs(r.lane)>51?.55:1)*(drift?.88:1);r.v+=(speed-r.v)*Math.min(1,dt*2.25);const previous=r.s;r.s+=r.v*dt;
 for(const [i,p] of s.pads.entries()){const lap=Math.floor(r.s/track.len),absolute=lap*track.len+p.s,key=lap+':'+i;if(Math.abs(r.s-absolute)<14&&Math.abs(r.lane-p.lane)<24&&r.item===null&&r.lastPad!==key){r.item=rnd(rng,ITEMS.length);r.lastPad=key}}
 if(r.s>=limit){r.finish=s.time-dt+dt*clamp((limit-previous)/Math.max(.0001,r.s-previous),0,1);r.s=limit;s.finished.push(r.id)}
 }
 for(let i=0;i<s.racers.length;i++)for(let j=i+1;j<s.racers.length;j++){const a=s.racers[i],b=s.racers[j];if(a.finish!==null||b.finish!==null)continue;if(Math.abs(a.s-b.s)<16&&Math.abs(a.lane-b.lane)<15){const sign=a.lane===b.lane?(i%2?1:-1):Math.sign(a.lane-b.lane);a.lane=clamp(a.lane+sign*21*dt,-79,79);b.lane=clamp(b.lane-sign*21*dt,-79,79);if((a.id===0||b.id===0)&&s.time-s.lastCollision>.65){s.lastCollision=s.time;s.fx.push({s:s.player.s,life:.32,kind:'collision'})}a.v*=.997;b.v*=.997}}
 for(const e of s.fx)e.life-=dt;s.fx=s.fx.filter(e=>e.life>0);if(player.finish!==null)s.result={rank:s.rank().findIndex(x=>x===player)+1,time:player.finish}
 };return s
}
/* Shared drawing adapter passes complete pose to the actual production rig. */
function rig(g,x,y,yaw,scale,palette,t,walk=0,hit=0,attack=0){const model=root.StarCoreRig;if(!model?.draw)throw Error('STAR CORE model unavailable');model.draw(g,{x,y,ftPalette:model.skins[palette%model.skins.length],jumpZ:0,anim:{},ready:false,inv:0,spinTime:0},{yaw,fx:Math.cos(yaw),fy:Math.sin(yaw),m:walk?1:0,run:walk?.6:0,gait:walk,q:0,sw:0,progress:0,hit,land:0,dash:0,burstQ:0,spin:0,sx:1,sy:1,z:24,lean:0,ox:0,oy:0,scale,fightAttack:attack},t,t,1,()=>({}),null)}
function node(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e}
function canvasUI(ctx,name,tag,hint){const token=ctx.setup(name,tag,hint),shell=node('section','scarc-shell scarc-enter'),hud=node('div','scarc-hud'),canvas=node('canvas','scarc-canvas'),controls=node('div','scarc-controls'),status=node('p','scarc-status');canvas.width=900;canvas.height=510;canvas.setAttribute('aria-label',name+'のゲーム画面');canvas.tabIndex=0;status.setAttribute('role','status');shell.append(hud,canvas,controls,status);ctx.stage.append(shell);return {token,shell,hud,canvas,g:canvas.getContext('2d'),controls,status}}
function loop(ctx,ui,step,draw){let paused=false,raf=0,last=0,done=false;const pause=ctx.btn('一時停止',()=>{paused=!paused;pause.textContent=paused?'再開':'一時停止';last=0;try{ctx.sound(paused?'pause':'resume')}catch{};ui.canvas.classList.remove('scarc-pause');void ui.canvas.offsetWidth;ui.canvas.classList.add('scarc-pause')});function tick(now){if(done||!ctx.live(ui.token))return;const dt=last?Math.min(.05,(now-last)/1000):0;last=now;if(!paused&&!document.hidden)step(dt);draw();raf=requestAnimationFrame(tick)}raf=requestAnimationFrame(tick);ctx.clean.push(()=>{done=true;cancelAnimationFrame(raf)});return ()=>paused}
function button(parent,label,fn){const b=node('button','scarc-button',label);b.type='button';b.addEventListener('click',fn);parent.append(b);return b}
function bar(g,x,y,w,h,v,c){g.fillStyle='#102033';g.fillRect(x,y,w,h);g.fillStyle=c;g.fillRect(x,y,w*clamp(v,0,1),h);g.strokeStyle='#b4c6ce55';g.strokeRect(x,y,w,h)}
function txt(g,t,x,y,color='#e7f5fa',size=18){g.fillStyle=color;g.font='700 '+size+'px system-ui';g.textAlign='center';g.fillText(t,x,y)}
function roleMark(g,x,y,id,team){g.save();g.translate(x,y);g.fillStyle=team?'#461d36':'#143d47';g.strokeStyle=team?'#ffc3c8':'#b4f6ef';g.lineWidth=1.5;g.beginPath();g.arc(0,0,9,0,TAU);g.fill();g.stroke();g.strokeStyle='#fff1cc';g.lineWidth=2;g.lineCap='round';g.beginPath();if(id===0){g.moveTo(-4,5);g.lineTo(5,-5);g.moveTo(-5,-1);g.lineTo(1,5)}else if(id===1){g.moveTo(-4,5);g.lineTo(2,-1);g.stroke();g.fillStyle='#ffe5ac';g.fillRect(-3,-6,10,5)}else if(id===2){g.moveTo(-5,2);g.lineTo(5,-2);g.moveTo(-5,-2);g.lineTo(5,-5);g.moveTo(-4,5);g.lineTo(4,3)}else if(id===3){g.moveTo(0,4);g.quadraticCurveTo(-8,0,-6,-5);g.lineTo(0,0);g.lineTo(6,-5);g.quadraticCurveTo(8,0,0,4)}else{g.moveTo(-5,0);g.lineTo(5,0);g.moveTo(0,-5);g.lineTo(0,5)}g.stroke();g.restore()}
function base(g,x,team,hp){g.save();g.translate(x,0);g.fillStyle=team?'#683e50':'#34556b';g.fillRect(-28,102,56,335);g.fillStyle=team?'#d37b86':'#80d9e5';for(let y=103;y<430;y+=41)g.fillRect(-29,y,58,9);g.fillStyle='#182b3b';g.fillRect(-19,145,38,249);g.strokeStyle=team?'#ffc2b3':'#b6f4ff';g.lineWidth=3;g.strokeRect(-19,145,38,249);g.fillStyle=team?'#eaa5ac':'#93e1ef';g.beginPath();g.moveTo(0,195);g.lineTo(15,251);g.lineTo(0,307);g.lineTo(-15,251);g.closePath();g.fill();bar(g,-30,84,60,9,hp,team?'#f88a91':'#71e3c0');g.restore()}
function battleMount(ctx){
 const cfg=ctx.gameCfg(),idx=Number(cfg.battleStage)||0,s=battleEngine(idx,cfg.difficulty),ui=canvasUI(ctx,'スターコア：フロントライン',s.stage.name,'レーンを選び、ジョブ部隊を召集して敵拠点を攻略。'),g=ui.g;
 const soundAt=new Map(),cue=(name,gap=110)=>{const now=Date.now();if(now-(soundAt.get(name)||0)<gap)return;soundAt.set(name,now);try{ctx.sound(name)}catch{}};
 const visual=name=>{const cls='scarc-'+name;ui.canvas.classList.remove(cls);void ui.canvas.offsetWidth;ui.canvas.classList.add(cls)};
 let isPaused=()=>false,announced=false,lastHud=-1,fxSeen=new WeakSet();const y=l=>l?365:198;
 function setLane(lane){if(isPaused()||s.result||lane===s.lane)return;s.lane=lane;cue('tab',90);visual('lane');}
 function spawnRole(id){if(isPaused()||!s.spawn(id))return false;cue('confirm',95);visual('spawn');ctx.record(ROLES[id].name+' 出撃');return true;}
 function upgradeSupply(){if(isPaused()||!s.upgrade())return false;cue('rankUp',250);visual('upgrade');return true;}
 function corePulse(){if(isPaused()||!s.burst())return false;cue('goal45',260);visual('pulse');ctx.record('コアパルス発動');return true;}
 const laneBtns=[button(ui.controls,'上ルート',()=>setLane(0)),button(ui.controls,'下ルート',()=>setLane(1))];
 const roleBtns=ROLES.map((r,i)=>button(ui.controls,r.name+' '+r.cost,()=>spawnRole(i)));
 const upgrade=button(ui.controls,'供給強化',upgradeSupply),burst=button(ui.controls,'コアパルス',corePulse);
 function eventFeedback(){
  for(const e of s.fx){if(!e||typeof e!=='object'||fxSeen.has(e))continue;fxSeen.add(e);
   if(e.kind==='hit'){cue('hit',115);visual('impact');}
   else if(e.kind==='heal'){cue('success',230);visual('heal');}
   else if(e.kind==='ko'){cue('lose',300);visual('ko');}
   else if(e.kind==='pulse'){visual('pulse');}
  }
 }
 function draw(){const grad=g.createLinearGradient(0,0,900,510);grad.addColorStop(0,s.stage.colors[0]);grad.addColorStop(1,s.stage.colors[1]);g.fillStyle=grad;g.fillRect(0,0,900,510);for(let i=0;i<17;i++){g.fillStyle='#d5edde13';g.fillRect(i*60,65,31,410)}for(let l=0;l<2;l++){g.fillStyle=l===s.lane?'#b9e1d13b':'#172b3c55';g.fillRect(70,y(l)-52,760,97);g.strokeStyle='#a8cfd750';g.setLineDash([9,14]);g.beginPath();g.moveTo(84,y(l)+32);g.lineTo(816,y(l)+32);g.stroke();g.setLineDash([])}base(g,48,0,s.hp[0]/s.maxHp[0]);base(g,852,1,s.hp[1]/s.maxHp[1]);bar(g,30,35,325,17,s.hp[0]/s.maxHp[0],'#76e6ba');bar(g,545,35,325,17,s.hp[1]/s.maxHp[1],'#fb8296');txt(g,'味方 '+Math.ceil(Math.max(0,s.hp[0])),191,27);txt(g,'敵 '+Math.ceil(Math.max(0,s.hp[1])),709,27);txt(g,Math.ceil(Math.max(0,s.stage.time-s.time))+'秒',450,38,'#fff5c8',25);
 for(const u of s.units){const r=ROLES[u.id],yy=y(u.lane)+((u.phase%3)-1)*13,attack=u.atk>r.interval*.78?.7:0;rig(g,u.x,yy,u.team?Math.PI:0,u.id===1?1.03:.82,u.team?(r.palette+1)%4:r.palette,s.time,u.walk,u.flash,attack);bar(g,u.x-19,yy-51,38,5,u.hp/u.max,u.team?'#ff8b9a':'#8ff4c5');roleMark(g,u.x,yy+13,u.id,u.team)}
 for(const e of s.fx){g.save();g.globalAlpha=Math.min(1,e.life*3);g.strokeStyle=e.kind==='heal'?'#a5ffd0':e.kind==='pulse'?'#9ae7ff':'#ffe4a8';g.lineWidth=4;g.beginPath();g.arc(e.x,y(e.lane)-12,Math.max(6,(.63-e.life)*(e.kind==='pulse'?650:55)),0,TAU);g.stroke();g.restore()}
 if(s.result){g.fillStyle='#091421df';g.fillRect(0,0,900,510);txt(g,s.result==='win'?'作戦成功！':s.result==='draw'?'引き分け':'作戦失敗',450,221,'#fff4c2',48);txt(g,'撃破 '+s.kills+' 体',450,277,'#cce8f0',25)}}
 isPaused=loop(ctx,ui,dt=>{s.step(dt);eventFeedback();if(Math.floor(s.time*10)!==lastHud){lastHud=Math.floor(s.time*10);ui.hud.textContent='エネルギー '+Math.floor(s.energy[0])+'　供給 Lv.'+s.level[0]+'　パルス '+Math.floor(s.pulse)+'%';laneBtns.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===s.lane)));roleBtns.forEach((b,i)=>{b.disabled=!!s.result||s.cool[i]>0||s.energy[0]<ROLES[i].cost});upgrade.disabled=!!s.result||s.level[0]>=4||s.energy[0]<115+s.level[0]*45;burst.disabled=!!s.result||s.pulse<100}
  if(s.result&&!announced){announced=true;ui.status.textContent=s.result==='win'?'勝利！ 次は別の戦場にも挑戦しよう。':s.result==='draw'?'互角の戦いでした。':'敗北。ジョブや出撃ルートを見直そう。';ctx.say(ui.status.textContent);cue(s.result==='win'?'win':s.result==='draw'?'draw':'lose',0);visual('finish');ctx.submitGameScore?.(ui.token,s.kills*100+Math.round(Math.max(0,s.hp[0]))+(s.result==='win'?1000:0),s.result==='win') }},draw);
 cue('start',500);visual('intro');
 ctx.listen(window,'keydown',e=>{if(isPaused()||e.repeat||e.target.closest?.('button,input,select'))return;if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();setLane(e.key==='ArrowDown'?1:0)}if(/^[1-5]$/.test(e.key)){e.preventDefault();spawnRole(Number(e.key)-1)}if(e.code==='Space'){e.preventDefault();corePulse()}});
 ctx.restart(()=>battleMount(ctx));ui.canvas.focus();draw();return s
}
function kart(g,r,pos,t){g.save();g.translate(pos.x,pos.y);g.rotate(pos.yaw);g.fillStyle='#121c29';for(const x of [-11,12])for(const y of [-13,9])g.fillRect(x-4,y,9,5);g.fillStyle=['#81cfe1','#e68f99','#a9d67a','#bc9ce7'][r.palette%4];g.beginPath();g.roundRect(-15,-12,30,24,8);g.fill();g.fillStyle='#253e55';g.fillRect(-17,-8,5,16);g.fillStyle='#ffdf9a';g.fillRect(11,-8,4,16);if(r.boost>0){g.fillStyle='#ffcb6b';g.beginPath();g.moveTo(-17,-5);g.lineTo(-34-Math.sin(t*22)*5,0);g.lineTo(-17,5);g.fill()}g.restore();rig(g,pos.x,pos.y,pos.yaw,.39,r.palette,t,0,r.slow?.1:0);if(r.shield>0){g.strokeStyle='#99eeff';g.lineWidth=2;g.beginPath();g.arc(pos.x,pos.y,23,0,TAU);g.stroke()}if(r.id===0){g.strokeStyle='#fff';g.lineWidth=2;g.beginPath();g.arc(pos.x,pos.y,26,0,TAU);g.stroke()}}
function raceMount(ctx){
 const cfg=ctx.gameCfg(),s=raceEngine(Number(cfg.course)||0,cfg.difficulty,Math.random,Number(cfg.laps)||3,Number(cfg.driver)||0),ui=canvasUI(ctx,'スターコア：ターボラリー',s.track.name,'自動アクセル。左右で走行ラインを調整、ドリフトでターボを貯める。'),g=ui.g;
 const soundAt=new Map(),cue=(name,gap=110)=>{const now=Date.now();if(now-(soundAt.get(name)||0)<gap)return;soundAt.set(name,now);try{ctx.sound(name)}catch{}};
 const visual=name=>{const cls='scarc-'+name;ui.canvas.classList.remove(cls);void ui.canvas.offsetWidth;ui.canvas.classList.add(cls)};
 let isPaused=()=>false,announced=false,pointers=new Map(),keys=new Set(),lastCountdown=3,wasDrifting=false,lastBoost=0,lastShield=0,lastSlow=0,lastItem=null,lastRank=8,lastLap=1;const seenRaceFx=new WeakSet();
 const left=button(ui.controls,'◀ 左',()=>{}),right=button(ui.controls,'右 ▶',()=>{}),drift=button(ui.controls,'ドリフト',()=>{}),item=button(ui.controls,'アイテム',()=>fireItem());
 // Capture the item before the engine consumes it so each power has a distinct cue.
 function fireItem(){if(isPaused()||s.player.item===null)return false;const id=s.player.item;if(!s.use())return false;cue(id===0?'go':id===1?'goal45':'toggleOn',170);visual(id===0?'boost':id===1?'pulse':'shield');return true}
 function sync(){const v=[...pointers.values()];s.control.steer=Number(keys.has('ArrowRight')||keys.has('KeyD')||v.includes('right'))-Number(keys.has('ArrowLeft')||keys.has('KeyA')||v.includes('left'));s.control.drift=keys.has('ShiftLeft')||keys.has('ShiftRight')||v.includes('drift')}
 for(const [b,kind] of [[left,'left'],[right,'right'],[drift,'drift']]){ctx.listen(b,'pointerdown',e=>{e.preventDefault();pointers.set(e.pointerId,kind);b.setPointerCapture?.(e.pointerId);sync();cue(kind==='drift'?'wind':'move',240);if(kind==='drift')visual('drift')});for(const ev of ['pointerup','pointercancel','lostpointercapture'])ctx.listen(b,ev,e=>{pointers.delete(e.pointerId);sync()})}
 ctx.listen(window,'keydown',e=>{if(e.target.closest?.('input,select')||!['ArrowLeft','ArrowRight','KeyA','KeyD','ShiftLeft','ShiftRight','Space','KeyX'].includes(e.code))return;e.preventDefault();const fresh=!keys.has(e.code);keys.add(e.code);if(fresh&&!isPaused()){if(e.code==='Space'||e.code==='KeyX')fireItem();else cue(e.code.startsWith('Shift')?'wind':'move',240);}sync()});ctx.listen(window,'keyup',e=>{keys.delete(e.code);sync()});const clear=()=>{keys.clear();pointers.clear();sync()};ctx.listen(window,'blur',clear);ctx.listen(window,'orientationchange',clear);ctx.listen(window,'game-viewport-change',clear);ctx.listen(document,'visibilitychange',clear);ctx.clean.push(clear);
 function path(g,track){g.beginPath();track.pts.forEach((p,i)=>i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y));g.closePath()}
 function draw(){const t=s.track,p=s.player,cam=t.point(p.s,p.lane);g.fillStyle=t.grass;g.fillRect(0,0,900,510);g.save();g.translate(450,330);g.rotate(-cam.yaw-Math.PI/2);g.scale(1.55,1.55);g.translate(-cam.x,-cam.y);g.lineJoin='round';g.lineCap='round';for(const d of t.scenery){g.fillStyle=['#233d4c40','#e8edba33','#102e3b30'][d.k];g.beginPath();g.ellipse(d.x,d.y,d.r,d.r*.65,0,0,TAU);g.fill();g.fillStyle=['#a5c3a32c','#fff1c044','#c8dce12e'][d.k];g.beginPath();g.ellipse(d.x-2,d.y-3,d.r*.72,d.r*.5,0,0,TAU);g.fill()}path(g,t);g.strokeStyle='#253944';g.lineWidth=123;g.stroke();path(g,t);g.strokeStyle='#b9d1c4';g.lineWidth=111;g.stroke();path(g,t);g.strokeStyle=t.road;g.lineWidth=101;g.stroke();path(g,t);g.strokeStyle='#a6c4ce66';g.lineWidth=2;g.setLineDash([12,17]);g.stroke();g.setLineDash([]);
 for(let i=-1;i<=1;i++){const p=t.point(0,i*24);g.save();g.translate(p.x,p.y);g.rotate(p.yaw);g.fillStyle=i===0?'#dce8e7':'#8db3bf';g.fillRect(-4,-12,8,24);g.restore()}for(const pad of s.pads){const v=t.point(pad.s,pad.lane);g.save();g.translate(v.x,v.y);g.rotate(v.yaw);g.fillStyle='#90e6ed';g.strokeStyle='#fff2b6';g.lineWidth=2;g.beginPath();g.roundRect(-8,-12,16,24,4);g.fill();g.stroke();g.restore()}
 for(const r of s.racers.slice().sort((a,b)=>a.id===0?1:b.id===0?-1:0)){const pos=t.point(r.s,r.lane);kart(g,r,pos,s.time)}for(const e of s.fx){const v=t.point(e.s);g.globalAlpha=e.life*2;g.strokeStyle='#b4f4ff';g.lineWidth=3;g.beginPath();g.arc(v.x,v.y,20+(0.5-e.life)*140,0,TAU);g.stroke();g.globalAlpha=1}g.restore();
 g.fillStyle='#14253bdb';g.fillRect(18,14,218,99);txt(g,(s.rank().findIndex(r=>r.id===0)+1)+' / 8 位',127,48,'#fff3c3',30);txt(g,'LAP '+clamp(Math.floor(Math.max(0,p.s)/t.len)+1,1,s.laps)+' / '+s.laps,127,75);txt(g,Math.round(p.v*1.25)+' km/h',127,98,'#bee9f1',16);
 g.save();g.translate(710,31);g.scale(.24,.24);const minX=Math.min(...t.pts.map(v=>v.x)),minY=Math.min(...t.pts.map(v=>v.y));g.translate(-minX,-minY);path(g,t);g.strokeStyle='#dae6e5';g.lineWidth=15;g.stroke();for(const r of s.racers){const v=t.point(r.s,r.lane);g.fillStyle=r.id?'#ff9a91':'#fff0a4';g.beginPath();g.arc(v.x,v.y,r.id?10:16,0,TAU);g.fill()}g.restore();
 if(s.countdown>0){txt(g,String(Math.ceil(s.countdown)),450,238,'#fff3b8',88)}if(p.drifting){txt(g,'DRIFT  '+Math.floor(p.drift/2.1*100)+'%',450,463,'#ffe49a',22)}else if(p.boost>0)txt(g,'TURBO!',450,463,'#fff3bc',26);
 if(s.result){g.fillStyle='#091421e8';g.fillRect(0,0,900,510);txt(g,'FINISH',450,175,'#9be8ef',34);txt(g,s.result.rank+' 位',450,253,'#fff4c2',68);txt(g,s.result.time.toFixed(2)+' 秒',450,308,'#e2f0ff',28)}}
 let hudLast='';isPaused=loop(ctx,ui,dt=>{
  const previousCountdown=s.countdown,previousItem=s.player.item,previousDrift=s.player.drifting,previousBoost=s.player.boost,previousShield=s.player.shield,previousSlow=s.player.slow,previousRank=s.rank().findIndex(r=>r.id===0);
  s.step(dt);
  for(const fx of s.fx){if(fx?.kind==='collision'&&!seenRaceFx.has(fx)){seenRaceFx.add(fx);cue('hit',260);visual('impact')}}
  const lap=Math.min(s.laps,Math.max(1,Math.floor((s.player.s+8)/s.track.len)+1));if(lap>lastLap){lastLap=lap;cue('stage',400);visual('rank')}
  const count=Math.ceil(s.countdown);
  if(count>0&&count<lastCountdown){cue('countdown',420);visual('countdown')}
  if(previousCountdown>0&&s.countdown===0){cue('go',240);visual('start')}
  if(!previousDrift&&s.player.drifting){cue('wind',380);visual('drift')}
  if(previousDrift&&!s.player.drifting&&s.player.boost>0){cue('rankUp',220);visual('boost')}
  if(previousItem===null&&s.player.item!==null){cue('success',230);visual('pickup')}
  if(previousBoost<=0&&s.player.boost>0&&!previousDrift){cue('go',220);visual('boost')}
  if(previousShield<=0&&s.player.shield>0){cue('toggleOn',220);visual('shield')}
  if(previousSlow<=0&&s.player.slow>0){cue('hit',160);visual('impact')}
  const rank=s.rank().findIndex(r=>r.id===0);if(rank>=0&&previousRank>=0&&rank<previousRank){cue('rankUp',420);visual('rank')}
  lastCountdown=count;wasDrifting=s.player.drifting;lastBoost=s.player.boost;lastShield=s.player.shield;lastSlow=s.player.slow;lastItem=s.player.item;lastRank=rank;
  const h='アイテム：'+(s.player.item===null?'なし':ITEMS[s.player.item])+'　タイム '+s.time.toFixed(1)+' 秒';if(h!==hudLast){ui.hud.textContent=h;hudLast=h}item.disabled=s.player.item===null||!!s.result;
  if(s.result&&!announced){announced=true;ui.status.textContent=s.result.rank+'位でゴール！';ctx.say(ui.status.textContent);cue(s.result.rank===1?'win':'lose',0);visual('finish');ctx.submitGameScore?.(ui.token,Math.max(0,Math.round((9-s.result.rank)*10000-s.result.time*20)),s.result.rank===1)}
 },draw);cue('start',500);visual('intro');ctx.restart(()=>raceMount(ctx));ui.canvas.focus();draw();return s
}
const api={ROLES,STAGES,TRACKS,ITEMS,battleEngine,makeTrack,raceEngine,battleMount,raceMount};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.OfflineStarCoreArcade437=api;
})(typeof window!=='undefined'?window:globalThis);
