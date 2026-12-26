/* OFFLINE: four self-contained original arcade games. No external assets or network. */
(function(root){
'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),pick=(list,rng)=>list[Math.min(list.length-1,Math.floor(rng()*list.length))];
const DIR={up:[0,-1],right:[1,0],down:[0,1],left:[-1,0]},directions=Object.keys(DIR);
const opposite=(a,b)=>a&&b&&DIR[a][0]+DIR[b][0]===0&&DIR[a][1]+DIR[b][1]===0;
const level=v=>({easy:0,normal:1,hard:2}[v]??1);
function snakeModel(cfg={},rng=Math.random){
 const n=cfg.board==='large'?22:18,wrap=cfg.mode==='wrap',speed=[.21,.155,.105][level(cfg.speed)],mid=Math.floor(n/2);
 const m={kind:'snake',n,wrap,status:'ready',score:0,eaten:0,body:[mid*n+5,mid*n+4,mid*n+3,mid*n+2],dir:'right',queue:[],fruit:-1,gold:false,time:0,acc:0,event:null};
 function spawn(){const occupied=new Set(m.body),free=Array.from({length:n*n},(_,i)=>i).filter(i=>!occupied.has(i));if(!free.length){m.status='won';m.fruit=-1;return;}m.fruit=pick(free,rng);m.gold=(m.eaten+1)%6===0;}
 m.start=()=>{if(m.status==='ready')m.status='play';};
 m.turn=d=>{if(!DIR[d]||!['ready','play'].includes(m.status))return false;const last=m.queue.at(-1)||m.dir;if(d===last||opposite(d,last)||m.queue.length>=2)return false;m.queue.push(d);m.start();return true;};
 function tick(){
  if(m.queue.length)m.dir=m.queue.shift();const [dx,dy]=DIR[m.dir],head=m.body[0];let x=head%n+dx,y=Math.floor(head/n)+dy;
  if(wrap){x=(x+n)%n;y=(y+n)%n;}else if(x<0||y<0||x>=n||y>=n){m.status='lost';return;}
  const next=y*n+x,grow=next===m.fruit;if(m.body.slice(0,grow?undefined:-1).includes(next)){m.status='lost';return;}
  m.body.unshift(next);if(grow){m.eaten++;m.score+=m.gold?30:10;m.event=m.gold?'bonus':'collect';spawn();}else m.body.pop();
 }
 m.step=dt=>{if(m.status!=='play'||!Number.isFinite(dt)||dt<=0)return;dt=Math.min(dt,1);m.time+=dt;m.acc+=dt;let interval=Math.max(.065,speed-m.eaten*.002);while(m.acc+1e-9>=interval&&m.status==='play'){m.acc-=interval;tick();interval=Math.max(.065,speed-m.eaten*.002);}};
 spawn();return m;
}
function gliderModel(cfg={},rng=Math.random){
 const tier=level(cfg.difficulty),W=360,H=480,Y0=22,Y1=452,x=91,r=12,goal=cfg.mode==='stage'?20:Infinity;
 const m={kind:'glider',W,H,x,y:238,vy:0,r,time:0,score:0,passed:0,stars:0,gates:[],status:'ready',event:null,goal};
 const gap=[178,155,134][tier];let center=240,nextId=0;
 function gate(pos){center=clamp(center+(rng()-.5)*[135,167,182][tier],Y0+gap/2+12,Y1-gap/2-12);const range=Math.max(0,Math.min(center-Y0-gap/2,Y1-center-gap/2));return {id:nextId++,x:pos,w:54,center,gap,drift:tier===2?Math.min(13,range):0,phase:rng()*6.28,passed:false,star:true};}
 function actual(q){return q.center+Math.sin(m.time*1.65+q.phase)*q.drift;}
 m.gateCenter=actual;m.gates.push(gate(420));
 m.flap=()=>{if(!['ready','play'].includes(m.status))return false;m.status='play';m.vy=-[247,251,258][tier];m.event='flap';return true;};m.start=m.flap;
 function intersects(q){const c=actual(q),left=q.x,right=q.x+q.w;const dx=m.x-clamp(m.x,left,right);if(Math.abs(dx)>=r)return false;if(m.y<c-q.gap/2){const dy=m.y-clamp(m.y,Y0,c-q.gap/2);return dx*dx+dy*dy<r*r;}if(m.y>c+q.gap/2){const dy=m.y-clamp(m.y,c+q.gap/2,Y1);return dx*dx+dy*dy<r*r;}return Math.abs(m.y-(c-q.gap/2))<Math.sqrt(r*r-dx*dx)||Math.abs(m.y-(c+q.gap/2))<Math.sqrt(r*r-dx*dx);}
 function tick(dt){m.time+=dt;const v=[119,135,151][tier]+Math.min(55,m.passed*1.6);m.vy+=670*dt;m.y+=m.vy*dt;if(m.y-r<Y0||m.y+r>Y1){m.status='lost';return;}
  for(const q of m.gates){q.x-=v*dt;if(intersects(q)){m.status='lost';return;}if(q.star&&Math.hypot(m.x-q.x-q.w/2,m.y-actual(q))<r+10){q.star=false;m.stars++;m.score+=5;m.event='bonus';}if(!q.passed&&q.x+q.w<m.x-r){q.passed=true;m.passed++;m.score+=10;m.event='collect';if(m.passed>=goal){m.status='won';return;}}}
  m.gates=m.gates.filter(q=>q.x+q.w> -20);const last=m.gates.at(-1);if(!last||last.x<W-75)m.gates.push(gate(last?last.x+[215,202,190][tier]:W+65));
 }
 m.step=dt=>{if(m.status!=='play'||!Number.isFinite(dt)||dt<=0)return;dt=Math.min(dt,1);while(dt>1e-8&&m.status==='play'){const d=Math.min(dt,1/120);tick(d);dt-=d;}};
 return m;
}
function makeMaze(n=15,rng=Math.random){
 const walls=Array(n*n).fill(true),start=n+1,stack=[start];walls[start]=false;
 while(stack.length){const i=stack.at(-1),x=i%n,y=Math.floor(i/n),choices=[];
  for(const [dx,dy] of Object.values(DIR)){const nx=x+dx*2,ny=y+dy*2,k=ny*n+nx;if(nx>0&&nx<n-1&&ny>0&&ny<n-1&&walls[k])choices.push([k,(y+dy)*n+x+dx]);}
  if(!choices.length){stack.pop();continue;}const [k,between]=pick(choices,rng);walls[k]=walls[between]=false;stack.push(k);
 }
 const loops=[];for(let y=1;y<n-1;y++)for(let x=1;x<n-1;x++){const i=y*n+x;if(walls[i]&&((!walls[i-1]&&!walls[i+1]&&walls[i-n]&&walls[i+n])||(!walls[i-n]&&!walls[i+n]&&walls[i-1]&&walls[i+1])))loops.push(i);}
 for(let j=0;j<Math.floor(n*1.1)&&loops.length;j++){const i=pick(loops,rng);walls[i]=false;loops.splice(loops.indexOf(i),1);}return walls;
}
function mazeModel(cfg={},rng=Math.random){
 const tier=level(cfg.difficulty),n=cfg.mode==='endless'?17:15,goal=cfg.mode==='endless'?Infinity:3;
 const m={kind:'maze',n,goal,stage:0,score:0,lives:3,status:'ready',time:0,grace:0,pulse:0,player:null,drones:[],walls:[],crystals:new Set(),energy:new Set(),event:null,playerAcc:0,droneAcc:0};
 function next(i,d){const [dx,dy]=DIR[d],x=i%n+dx,y=Math.floor(i/n)+dy,k=y*n+x;return x>=0&&x<n&&y>=0&&y<n&&!m.walls[k]?k:null;}
 const neighbors=i=>directions.map(d=>[d,next(i,d)]).filter(v=>v[1]!=null);
 function distances(target){const a=Array(n*n).fill(Infinity),q=[target];a[target]=0;for(let i=0;i<q.length;i++)for(const [,k] of neighbors(q[i]))if(a[k]===Infinity){a[k]=a[q[i]]+1;q.push(k);}return a;}
 function resetPositions(){m.player={cell:n+1,dir:null,want:null};m.drones.forEach(d=>{d.cell=d.spawn;d.dir=null;d.sleep=0;});m.grace=2.1;m.pulse=0;m.playerAcc=m.droneAcc=0;}
 function stage(){m.stage++;m.walls=makeMaze(n,rng);const spawns=[(n-2)*n+n-2,n+n-2,(n-2)*n+1];const num=Math.min(3,tier===0?2:3);m.drones=spawns.slice(0,num).map((spawn,id)=>({id,spawn,cell:spawn,dir:null,sleep:0}));m.crystals=new Set(m.walls.map((v,i)=>v?-1:i).filter(i=>i>=0&&i!==n+1));m.energy=new Set(spawns);resetPositions();}
 m.start=()=>{if(m.status==='ready')m.status='play';};m.turn=d=>{if(!DIR[d]||!['ready','play'].includes(m.status))return false;m.player.want=d;m.start();return true;};m.neighbors=neighbors;m.distances=distances;
 function contact(){if(m.grace>0)return false;for(const d of m.drones){if(d.sleep>0||d.cell!==m.player.cell)continue;if(m.pulse>0){m.score+=100;d.cell=d.spawn;d.sleep=1.7;d.dir=null;m.event='bonus';}else{m.lives--;m.event='hurt';if(m.lives<=0)m.status='lost';else resetPositions();return true;}}return false;}
 function playerTick(){const p=m.player,d=p.want&&next(p.cell,p.want)!=null?p.want:p.dir;if(d&&next(p.cell,d)!=null){p.dir=d;p.cell=next(p.cell,d);}if(m.crystals.delete(p.cell)){m.score+=10;m.event='collect';}if(m.energy.delete(p.cell)){m.pulse=[7,6,5][tier];m.score+=40;m.event='bonus';}if(contact()||m.status!=='play')return;if(!m.crystals.size){m.score+=300;if(m.stage>=goal)m.status='won';else{stage();m.event='stage';}}}
 function droneTick(){for(const d of m.drones){if(d.sleep>0)continue;let choices=neighbors(d.cell);if(!choices.length)continue;const nonback=choices.filter(([dir])=>!opposite(dir,d.dir));if(nonback.length)choices=nonback;let target=m.player.cell;
   if(d.id===1&&!m.pulse){const direction=m.player.dir||m.player.want;for(let i=0;i<3&&direction;i++){const k=next(target,direction);if(k==null)break;target=k;}}
   if(d.id===2&&!m.pulse&&Math.floor(m.time/4)%2===0)target=d.spawn;
   const dist=distances(m.pulse>0?m.player.cell:target);choices.sort((a,b)=>(m.pulse>0?-1:1)*(dist[a[1]]-dist[b[1]]));const v=(tier===0&&!m.pulse&&rng()<.23)?pick(choices,rng):choices[0];d.dir=v[0];d.cell=v[1];if(contact())return;
 }}
 m.step=dt=>{if(m.status!=='play'||!Number.isFinite(dt)||dt<=0)return;dt=Math.min(dt,1);while(dt>1e-8&&m.status==='play'){const d=Math.min(dt,.025);dt-=d;m.time+=d;m.grace=Math.max(0,m.grace-d);m.pulse=Math.max(0,m.pulse-d);for(const v of m.drones)v.sleep=Math.max(0,v.sleep-d);m.playerAcc+=d;m.droneAcc+=d;
  if(contact())continue;
  if(m.playerAcc>=.135){m.playerAcc-=.135;playerTick();}
  const interval=(m.pulse>0?.30:[.26,.20,.158][tier])-Math.min(.035,(m.stage-1)*.004);
  if(m.status==='play'&&m.droneAcc>=interval){m.droneAcc-=interval;droneTick();}
 }};stage();return m;
}
function moleModel(cfg={},rng=Math.random){
 const tier=level(cfg.difficulty),duration=cfg.mode==='long'?60:30;
 const m={kind:'mole',duration,time:0,score:0,hits:0,misses:0,combo:0,bestCombo:0,status:'ready',holes:Array(9).fill(null),acc:0,last:-1,event:null};
 function spawn(){const free=m.holes.map((v,i)=>v?-1:i).filter(i=>i>=0&&i!==m.last);if(!free.length)return;const i=pick(free,rng),r=rng(),kind=r<.12?'gold':r<.12+[.08,.14,.20][tier]?'decoy':'mole';m.holes[i]={kind,until:m.time+[1.30,1.03,.78][tier],born:m.time};m.last=i;}
 m.start=()=>{if(m.status==='ready'){m.status='play';spawn();}};
 m.hit=i=>{if(m.status!=='play'||!Number.isInteger(i)||i<0||i>=9)return false;const q=m.holes[i];if(!q||q.until<=m.time){m.combo=0;m.misses++;m.event='miss';return false;}m.holes[i]=null;
  if(q.kind==='decoy'){m.score=Math.max(0,m.score-15);m.combo=0;m.misses++;m.event='miss';return false;}
  m.hits++;m.combo++;m.bestCombo=Math.max(m.bestCombo,m.combo);m.score+=(q.kind==='gold'?35:10)+Math.min(10,(m.combo-1)*2);m.event=q.kind==='gold'?'bonus':'collect';return true;
 };
 m.step=dt=>{if(m.status!=='play'||!Number.isFinite(dt)||dt<=0)return;dt=Math.min(dt,1);m.time=Math.min(duration,m.time+dt);for(let i=0;i<9;i++){const q=m.holes[i];if(q&&q.until<=m.time){if(q.kind!=='decoy')m.combo=0;m.holes[i]=null;}}
  if(m.time>=duration){m.status='won';m.holes.fill(null);return;}
  const interval=[.76,.56,.38][tier];m.acc+=dt;while(m.acc>=interval){m.acc-=interval;if(m.holes.filter(Boolean).length<[1,2,3][tier])spawn();}
 };return m;
}
const MODELS={snake:snakeModel,glider:gliderModel,maze:mazeModel,mole:moleModel};
const NAMES={snake:'スネーク',glider:'スカイグライダー',maze:'クリスタル迷路',mole:'モグラ叩き'};
const HELP={snake:'エサを集めて成長。方向キー・WASD・スワイプで移動。自分の体にぶつからないように！',glider:'画面タップ・スペースで上昇。浮遊岩の間を通り、光の星を集めよう。',maze:'クリスタルを回収しながら追跡ドローンから逃げよう。青いエネルギーで一時反撃。スワイプ・方向キー対応。',mole:'モグラをタップ、または数字キー1〜9。金色は高得点、赤いカカシは減点！'};
function circle(g,x,y,r,color){g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=color;g.fill();}
function round(g,x,y,w,h,r,color){g.beginPath();if(g.roundRect)g.roundRect(x,y,w,h,r);else g.rect(x,y,w,h);g.fillStyle=color;g.fill();}
function text(g,v,x,y,size=16,color='#fff',align='center'){g.font='bold '+size+'px system-ui,sans-serif';g.fillStyle=color;g.textAlign=align;g.fillText(v,x,y);}
function diamond(g,x,y,r,col){g.fillStyle=col;g.beginPath();g.moveTo(x,y-r);g.lineTo(x+r,y);g.lineTo(x,y+r);g.lineTo(x-r,y);g.closePath();g.fill();}
function snakeDraw(g,m,W,H){
 const d=W/m.n;g.fillStyle='#173c36';g.fillRect(0,0,W,H);for(let y=0;y<m.n;y++)for(let x=0;x<m.n;x++)if((x+y)%2===0){g.fillStyle='#21473d';g.fillRect(x*d,y*d,d,d);}
 if(m.fruit>=0){const x=(m.fruit%m.n+.5)*d,y=(Math.floor(m.fruit/m.n)+.5)*d;circle(g,x,y,d*.34,m.gold?'#ffcf61':'#ec7777');circle(g,x-d*.1,y-d*.09,d*.09,'#fff4d2');g.strokeStyle='#a5dc87';g.lineWidth=2;g.beginPath();g.moveTo(x,y-d*.28);g.lineTo(x+d*.15,y-d*.43);g.stroke();}
 for(let i=m.body.length-1;i>=0;i--){const q=m.body[i],x=q%m.n*d,y=Math.floor(q/m.n)*d;round(g,x+1,y+1,d-2,d-2,d*.22,i===0?'#b5f288':i%2?'#64c989':'#78d99a');if(i){const other=m.body[i-1],dx=other%m.n-q%m.n,dy=Math.floor(other/m.n)-Math.floor(q/m.n);if(Math.abs(dx)+Math.abs(dy)===1){g.fillStyle='#78d99a';g.fillRect(x+d*.5+Math.min(0,dx*d*.55)-3,y+d*.5+Math.min(0,dy*d*.55)-3,Math.abs(dx*d*.55)+6,Math.abs(dy*d*.55)+6);}}}
 const q=m.body[0],x=(q%m.n+.5)*d,y=(Math.floor(q/m.n)+.5)*d,[dx,dy]=DIR[m.dir];for(const s of [-1,1])circle(g,x+dx*d*.2-dy*s*d*.17,y+dy*d*.2+dx*s*d*.17,Math.max(1.6,d*.075),'#163b32');
}
function gliderDraw(g,m,W,H){
 const grad=g.createLinearGradient(0,0,0,H);grad.addColorStop(0,'#193956');grad.addColorStop(.63,'#497b95');grad.addColorStop(1,'#b0cfce');g.fillStyle=grad;g.fillRect(0,0,W,H);
 for(let i=0;i<9;i++){let x=((i*91+90-m.time*(8+i%3*3))%460+460)%460-50,y=58+(i*83)%320;g.globalAlpha=.23;circle(g,x,y,20+i%3*5,'#e7f2e8');circle(g,x+22,y+4,16,'#e7f2e8');g.globalAlpha=1;}
 g.fillStyle='#213b4a';g.fillRect(0,0,W,22);g.fillRect(0,452,W,28);for(const q of m.gates){const c=m.gateCenter(q),top=c-q.gap/2,bot=c+q.gap/2;for(const [y,h,end] of [[22,top-22,top],[bot,452-bot,bot]]){if(h<=0)continue;g.fillStyle='#554f6c';g.fillRect(q.x,y,q.w,h);g.fillStyle='#766f87';g.fillRect(q.x+5,y+3,q.w-14,Math.max(0,h-6));g.fillStyle='#c9af82';g.fillRect(q.x,end===top?end-7:end,q.w,7);for(let j=0;j<h-16;j+=24){g.fillStyle='#988b97';g.fillRect(q.x+12,y+9+j,5,13);}}if(q.star){diamond(g,q.x+q.w/2,c,10,'#ffe59a');diamond(g,q.x+q.w/2,c,4,'#fff9dc');}}
 g.save();g.translate(m.x,m.y);g.rotate(clamp(m.vy*.0018,-.53,.75));g.fillStyle='#e9eddb';g.beginPath();g.moveTo(19,0);g.lineTo(-18,-14);g.lineTo(-6,1);g.lineTo(-19,11);g.closePath();g.fill();diamond(g,0,0,9,'#ed9061');circle(g,6,-2,4,'#223f51');g.restore();
}
function mazeDraw(g,m,W,H){
 const d=W/m.n;g.fillStyle='#171d36';g.fillRect(0,0,W,H);for(let i=0;i<m.walls.length;i++){const x=i%m.n*d,y=Math.floor(i/m.n)*d;if(m.walls[i]){round(g,x+1,y+1,d-2,d-2,4,'#344969');g.fillStyle='#568086';g.fillRect(x+3,y+3,d-6,2);}else if(m.crystals.has(i)){diamond(g,x+d/2,y+d/2,m.energy.has(i)?d*.30:d*.14,m.energy.has(i)?'#8be9ff':'#f1cf8a');}}
 const xy=i=>[(i%m.n+.5)*d,(Math.floor(i/m.n)+.5)*d];for(const e of m.drones){const [x,y]=xy(e.cell),col=m.pulse>0?'#79abcf':['#e68c7d','#bca0eb','#e8b46e'][e.id];g.globalAlpha=e.sleep>0?.4:1;round(g,x-d*.34,y-d*.32,d*.68,d*.64,6,col);circle(g,x-d*.13,y-1,d*.08,'#2a2940');circle(g,x+d*.13,y-1,d*.08,'#2a2940');g.fillStyle='#ede4cf';g.fillRect(x-d*.11,y-d*.42,d*.22,d*.11);g.globalAlpha=1;}
 const [x,y]=xy(m.player.cell);if(m.pulse>0){circle(g,x,y,d*.46,'#418caa');}g.globalAlpha=m.grace>0?.72:1;round(g,x-d*.34,y-d*.32,d*.68,d*.64,6,'#a6edbc');round(g,x-d*.21,y-d*.17,d*.42,d*.27,3,'#243b54');circle(g,x-d*.09,y-d*.04,d*.045,'#dcf7dd');circle(g,x+d*.09,y-d*.04,d*.045,'#dcf7dd');g.globalAlpha=1;
}
function mount(kind,ctx){
 const cfg=ctx.gameCfg(),m=MODELS[kind](cfg),token=ctx.setup(NAMES[kind],cfg.mode==='practice'?'練習':'1人用・オフライン',HELP[kind]),{stage,actions,el,btn,listen,clean,say,sound,record,live,restart}=ctx;
 const wrap=el('div','','mini436'),stats=el('div','','mini436-stats'),board=el('div','','mini436-board');wrap.append(stats,board);stage.append(wrap);
 const vals=Array.from({length:3},()=>{const v=el('strong','—'),box=el('div');box.append(v);stats.append(box);return v;});
 const start=btn('スタート',()=>begin(),actions,'mini436-primary'),pause=btn('一時停止',()=>toggle(),actions);restart(()=>mount(kind,ctx));
 let paused=false,finished=false,raf=0,last=null,prevStatus=m.status,canvas,g,holes=[],gesture=null;
 const sync=(i,value)=>{if(vals[i].textContent!==value)vals[i].textContent=value;};
 function hud(){sync(0,'得点 '+m.score);if(kind==='snake'){sync(1,'長さ '+m.body.length);sync(2,'エサ '+m.eaten);}else if(kind==='glider'){sync(1,'通過 '+m.passed+(Number.isFinite(m.goal)?'/'+m.goal:''));sync(2,'星 '+m.stars);}else if(kind==='maze'){sync(1,'残機 '+m.lives+' / '+m.stage+'面');sync(2,'残り '+m.crystals.size+(m.pulse>0?' ⚡':''));}else{sync(1,'残り '+Math.ceil(m.duration-m.time)+'秒');sync(2,m.combo+'連続');}}
 function begin(){if(paused||finished||m.status!=='ready')return;m.start();say('スタート！');start.hidden=true;sound('start');}
 function toggle(){if(finished||m.status==='ready')return;paused=!paused;pause.textContent=paused?'再開':'一時停止';last=null;gesture=null;ctx.audioScene392?.(paused?'pause':'play',paused?'pause':'resume');say(paused?'一時停止中':'再開！');}
 function command(d){if(paused||finished||!live(token))return;if(kind==='glider'){if(m.status==='ready'){begin();return;}m.flap();}else if(kind==='snake'||kind==='maze'){if(m.status==='ready')begin();m.turn(d);}}
 function hit(i){if(paused||finished||m.status!=='play')return;m.hit(i);paint();consume();}
 function consume(){if(!m.event)return;const ev=m.event;m.event=null;if(ev==='flap'){sound('move');return;}if(ev==='collect'||ev==='bonus'){sound(ev==='bonus'?'goal45':'select');}else if(ev==='stage'){sound('win');record(m.stage+'面に進出！');}else if(ev==='hurt'||ev==='miss'){sound('hit');if(ev==='hurt')record('残機 '+m.lives);}}
 function finish(){if(finished)return;finished=true;pause.disabled=true;start.hidden=true;const success=m.status==='won';say((kind==='mole'?'タイムアップ！':success?'クリア！':'ゲーム終了')+'　得点 '+m.score);record('最終得点 '+m.score);ctx.submitGameScore?.(token,m.score,success);sound(success?'win':'lose');}
 function paint(){hud();if(kind==='mole'){for(let i=0;i<9;i++){const q=m.holes[i],kind=q?.kind||'empty',b=holes[i];if(b.dataset.target!==kind){b.dataset.target=kind;b.setAttribute('aria-label',(i+1)+'番 '+({mole:'モグラ',gold:'金色のモグラ',decoy:'カカシ',empty:'空の穴'}[kind]));}b.disabled=finished||paused||m.status!=='play';}return;}
  if(kind==='snake')snakeDraw(g,m,canvas.width,canvas.height);else if(kind==='glider')gliderDraw(g,m,360,480);else mazeDraw(g,m,canvas.width,canvas.height);
  if(m.status!=='play'||paused){g.fillStyle='#0a182dd8';g.fillRect(12,canvas.height/2-35,canvas.width-24,70);text(g,paused?'一時停止':m.status==='ready'?'スタート！':m.status==='won'?'CLEAR!':'GAME OVER',canvas.width/2,canvas.height/2+7,24,'#fff4db');}
 }
 if(kind==='mole'){board.classList.add('mini436-moles');for(let i=0;i<9;i++){const b=btn('',()=>hit(i),board,'mini436-hole');b.dataset.target='empty';const hole=el('span','','mini436-tunnel'),face=el('span','','mini436-moleface');face.append(el('i','','eye first'),el('i','','eye second'),el('i','','nose'));b.append(hole,face,el('span',String(i+1),'mini436-key'));holes.push(b);}}
 else{canvas=el('canvas','','mini436-canvas');canvas.width=360;canvas.height=kind==='glider'?480:360;g=canvas.getContext('2d');canvas.setAttribute('aria-label',NAMES[kind]+' '+HELP[kind]);board.append(canvas);listen(canvas,'pointerdown',e=>{e.preventDefault();if(kind==='glider'){command();return;}gesture={x:e.clientX,y:e.clientY,id:e.pointerId};try{canvas.setPointerCapture(e.pointerId);}catch{}});
  listen(canvas,'pointermove',e=>{if(!gesture||e.pointerId!==gesture.id)return;const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;if(Math.max(Math.abs(dx),Math.abs(dy))<16)return;command(Math.abs(dx)>Math.abs(dy)?dx>0?'right':'left':dy>0?'down':'up');gesture.x=e.clientX;gesture.y=e.clientY;});
  listen(canvas,'pointerup',e=>{if(gesture&&e.pointerId===gesture.id){const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;if(Math.max(Math.abs(dx),Math.abs(dy))>=16)command(Math.abs(dx)>Math.abs(dy)?dx>0?'right':'left':dy>0?'down':'up');}gesture=null;});for(const type of ['pointercancel','lostpointercapture'])listen(canvas,type,()=>{gesture=null;});
  if(kind==='glider')btn('↑ 羽ばたく',()=>command(),actions,'mini436-primary');
  else{const pad=el('div','','mini436-pad');for(const [d,label] of [['up','↑'],['left','←'],['down','↓'],['right','→']]){const b=btn(label,()=>command(d),pad);b.dataset.dir=d;b.setAttribute('aria-label',({up:'上',left:'左',down:'下',right:'右'})[d]);}actions.append(pad);}
 }
 const keys={ArrowUp:'up',KeyW:'up',ArrowLeft:'left',KeyA:'left',ArrowDown:'down',KeyS:'down',ArrowRight:'right',KeyD:'right'};
 listen(document,'keydown',e=>{if(e.altKey||e.ctrlKey||e.metaKey||e.target?.closest?.('input,textarea,select'))return;const code=e.code;if(kind==='mole'&&/^(Digit|Numpad)[1-9]$/.test(code)){e.preventDefault();if(!e.repeat)hit(+code.at(-1)-1);}else if(kind==='glider'&&['Space','ArrowUp','KeyW'].includes(code)){e.preventDefault();if(!e.repeat)command();}else if((kind==='snake'||kind==='maze')&&keys[code]){e.preventDefault();if(!e.repeat)command(keys[code]);}else if(code==='Space'&&m.status==='ready'){e.preventDefault();begin();}});
 listen(document,'visibilitychange',()=>{last=null;gesture=null;if(document.hidden&&m.status==='play'&&!paused)toggle();});
 function frame(t){if(!live(token))return;const dt=last==null?0:Math.min(.10,Math.max(0,(t-last)/1000));last=t;if(!paused&&!document.hidden&&m.status==='play')m.step(dt);if(m.status!==prevStatus){if(m.status==='lost'||m.status==='won')finish();prevStatus=m.status;}consume();paint();if(!finished)raf=requestAnimationFrame(frame);}
 clean.push(()=>cancelAnimationFrame(raf));say('スタートを押すと開始します。');paint();raf=requestAnimationFrame(frame);return m;
}
const api={snakeModel,gliderModel,makeMaze,mazeModel,moleModel,mount,NAMES};if(typeof module==='object'&&module.exports)module.exports=api;else root.OfflineMini436=api;
})(typeof globalThis==='undefined'?this:globalThis);
