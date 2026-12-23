/* Star Core 4.3: independent offline arena rules. No Field Trial progression is reused. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.StarCoreModes430=api;})(typeof globalThis==='object'?globalThis:this,function(){
'use strict';
const W=960,H=560,TAU=Math.PI*2,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),angle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x),unit=(x,y)=>{const d=Math.hypot(x,y);return d>1?[x/d,y/d]:[x,y]},dot=(a,b)=>Math.cos(a-b);
const move=(name,shape,r,dmg,cd,more={})=>({name,shape,r,dmg,cd,...more});
const JOBS={
 sword:{name:'ソード',color:'#7edcff',speed:218,hp:100,help:'全方向のシールドエリアで味方も防御',support:'shield',moves:{normal:move('連続斬り','arc',76,12,.32,{hits:2}),heavy:move('回転斬り','circle',105,24,.8),dash:move('突進斬り','arc',110,18,.56,{lunge:66}),air:move('空中回転斬り','circle',91,17,.54),airheavy:move('急降下斬り','circle',106,25,.85,{dive:true})}},
 hammer:{name:'ハンマー',color:'#ffb16a',speed:188,hp:120,help:'防御崩しで味方の攻撃を支援',support:'break',moves:{normal:move('連続叩きつけ','arc',79,17,.48,{hits:2,stagger:.8}),heavy:move('溜め回転攻撃','circle',116,35,1.15,{stagger:1.8,push:70}),dash:move('衝撃波','shot',175,22,.85,{width:23,push:45}),air:move('空中叩きつけ','circle',103,28,.9,{dive:true,stagger:1}),airheavy:move('大地震撃','circle',140,37,1.25,{dive:true,stagger:2})}},
 parasol:{name:'パラソル',color:'#ffd3e7',speed:215,hp:96,help:'攻撃長押しで前方攻撃・相殺、空中滑空',support:'guard',moves:{normal:move('傘旋撃','arc',82,14,.37),heavy:move('パラソルシールド','arc',80,5,.26),dash:move('傘突き','line',119,18,.55,{lunge:54,width:27}),air:move('滑空斬り','arc',95,17,.48),airheavy:move('急降下傘撃','circle',91,23,.8,{dive:true})}},
 wing:{name:'ウィング',color:'#b5f5a3',speed:238,hp:86,help:'周囲の味方の攻撃・移動速度を6秒強化',support:'wind',moves:{normal:move('翼連斬','arc',83,11,.3,{hits:2}),heavy:move('往復する羽根','shot',230,20,.76,{returning:true,width:15}),dash:move('羽根射撃','shot',185,15,.4,{spread:3,width:10}),air:move('上昇巻き込み','circle',95,18,.56,{rise:65}),aircombo:move('空中羽根連射','shot',210,18,.52,{spread:3,width:12}),airheavy:move('高速急降下・旋風','circle',128,27,.92,{dive:true,lunge:76})}},
 beam:{name:'ビーム',color:'#bcb1ff',speed:205,hp:92,help:'敵にダメージ、味方に小回復の光線',support:'beamHeal',moves:{normal:move('光弾連射','shot',208,8,.30,{hits:3,width:10}),combo:move('ビームウィップ','arc',106,18,.42),heavy:move('貫通レーザー','line',280,31,.9,{width:19}),dash:move('反射光弾','shot',320,18,.65,{bounce:2,width:12}),air:move('空中拡散ビーム','shot',210,13,.48,{spread:3,width:12}),airheavy:move('光波衝撃','circle',117,23,.83)}},
 drill:{name:'ドリル',color:'#f5c599',speed:216,hp:105,help:'地中移動4秒、脆い地形を破壊し通路を作る',support:'burrow',moves:{normal:move('連続穿孔','line',91,12,.36,{hits:2,width:24,break:true}),heavy:move('地中奇襲・上昇','circle',116,27,.85,{rise:55,break:true}),dash:move('高速ドリル突進','line',145,23,.67,{lunge:82,width:27,break:true}),air:move('空中水平ドリル','line',150,22,.62,{lunge:90,width:25,break:true}),airheavy:move('垂直ドリル・着地衝撃','circle',132,32,.95,{dive:true,break:true})}},
 healer:{name:'ヒーラー',color:'#ffb6c9',speed:208,hp:94,help:'広範囲の回復・状態解除・倒れた味方の蘇生',support:'heal',moves:{normal:move('魔力弾','shot',180,13,.38,{width:12}),heavy:move('魔力衝撃波','circle',108,22,.77),dash:move('追撃魔力弾','shot',210,16,.55,{spread:2,width:13}),air:move('空中魔力弾','shot',195,16,.5,{width:15}),airheavy:move('浄化光輪','circle',126,22,.83)}}
};
const EVENTS=[
 ['basket','コアバスケット','コアを拾い、自陣のゴールに運搬。',75],
 ['cart','トロッコ争奪','近くにいる人数でトロッコを押し、拠点へ届ける。',65],
 ['panels','パネル陣取り','パネルに乗って塗り替え、終了時の所有数で競う。',60],
 ['tower','タワー攻防','相手の塔を攻撃し、自陣の塔を守る。',80],
 ['relay','爆弾リレー','爆弾を相手に渡し、爆発を避けて生存点を得る。',65],
 ['treasure','お宝運搬','重い宝を拾い、減速を乗り越えて運搬する。',80],
 ['fall','落下サバイバル','崩落する床から逃げ、生存時間を競う。',60],
 ['area','エリア争奪','移動するエリアを単独で占領し続ける。',65],
 ['guardian','ガーディアン討伐競争','中立ガーディアンに与えたダメージを競う。',70],
 ['race','障害物競走','順番にチェックポイントを通過して周回する。',75]
].map(([id,name,rule,time])=>({id,name,rule,time}));
const BOSSES=[
 {id:'sentinel',name:'鉄壁の番人',hp:1750,pattern:['charge','sweep','slam'],weak:'突進後に装甲が開く',color:'#ffa36e'},
 {id:'prism',name:'光晶の魔導核',hp:1460,pattern:['beam','orbs','pulse'],weak:'レーザー後に中核が露出',color:'#c5a8ff'},
 {id:'storm',name:'嵐の飛竜',hp:1590,pattern:['dive','wind','orbs'],weak:'急降下の着地後に弱点が露出',color:'#8fe3c3'}
];
const rect=(x,y,w,h,fragile=false,height=42)=>({x,y,w,h,fragile,height,hp:fragile?45:Infinity,dead:false});
function terrain(id){
 const sets={
 police:[rect(230,125,134,74,false,75),rect(610,335,134,76,false,75),rect(444,156,74,95,true),rect(444,340,74,74,true)],
 basket:[rect(450,124,60,105),rect(450,342,60,105)],cart:[rect(320,140,90,85,true),rect(550,350,90,85,true)],
 panels:[rect(110,230,55,76),rect(795,255,55,76)],tower:[rect(370,115,65,120,true),rect(525,325,65,120,true)],
 relay:[rect(230,215,82,110),rect(648,240,82,110)],treasure:[rect(310,100,78,170,true),rect(572,295,78,160,true)],
 fall:[],area:[rect(185,128,72,96),rect(703,336,72,96)],guardian:[rect(130,210,70,104,true),rect(760,210,70,104,true)],
 race:[rect(220,190,55,155,true),rect(420,340,85,70),rect(650,190,55,155,true)],
 hunters:[rect(215,175,66,76,true),rect(679,340,66,76,true)]
 };return sets[id]||[];
}
const COLORS=['#59b8ff','#ff808a','#f9d16b','#a0e4a7'];
const spawnPoints=[[115,185],[845,375],[115,375],[845,185]];
const inside=(a,b,pad=0)=>a.x>b.x-pad&&a.x<b.x+b.w+pad&&a.y>b.y-pad&&a.y<b.y+b.h+pad;
function segPoint(a,b,p){const dx=b.x-a.x,dy=b.y-a.y,d=dx*dx+dy*dy,t=clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/(d||1),0,1);return Math.hypot(p.x-a.x-dx*t,p.y-a.y-dy*t);}
function shapeHit(origin,face,m,t){const d=dist(origin,t),r=t.r||17;if(m.shape==='circle')return d<=m.r+r;if(m.shape==='line'){const end={x:origin.x+Math.cos(face)*m.r,y:origin.y+Math.sin(face)*m.r};return segPoint(origin,end,t)<=r+(m.width||15);}return d<=m.r+r&&(d<r||dot(angle(origin,t),face)>.0);}
function create(config={}){
 const mode=config.mode||'deluxe',event=mode==='police'?'police':mode==='hunters'?'hunters':EVENTS.some(e=>e.id===config.event)?config.event:'basket',team=mode!=='deluxe'||!!config.team,humans=clamp(config.humans||1,1,4),difficulty=clamp(config.difficulty||1,1,3);
 const m={mode,event,team,humans,difficulty,t:0,time:mode==='police'?85:mode==='hunters'?120:EVENTS.find(e=>e.id===event).time,actors:[],obs:terrain(event),effects:[],shots:[],items:[],scores:[0,0,0,0],result:null,paused:false,config:{...config},rng:config.random||Math.random,notice:'',noticeTime:0,progress:null};
 const jobs=config.jobs||[];
 for(let i=0;i<4;i++){const job=JOBS[jobs[i]]?jobs[i]:Object.keys(JOBS)[i],d=JOBS[job],teamId=mode==='hunters'?0:team?(i+(mode==='police'&&config.policeRole==='thief'?1:0))%2:i,[x,y]=spawnPoints[i],lv=mode==='hunters'?clamp(config.levels?.[job]||0,0,5):0;m.actors.push({id:i,team:teamId,job,x,y,z:0,vz:0,face:i%2?Math.PI:0,hp:d.hp+lv*4,max:d.hp+lv*4,level:lv,r:17,cd:0,down:0,respawn:0,stagger:0,buff:0,shield:0,shieldHP:0,breakTime:0,guard:false,guardNext:0,burrow:0,supportCD:0,dash:0,hold:0,wasAttack:false,wasMob:false,wasJump:false,wasSupport:false,carrying:null,caught:false,safe:0,lap:0,checkpoint:0,score:0,aiAt:0,ai:{},human:i<humans});}
 const scoreIds=mode==='hunters'?[0]:team?[0,1]:[0,1,2,3];m.scoreIds=scoreIds;
 const goalPlaces=team?[[85,280],[875,280]]:[[85,150],[875,410],[85,410],[875,150]];m.goals=goalPlaces.map(([x,y],id)=>({id,x,y,r:45}));
 if(event==='police'){m.jail={x:480,y:90,r:47};m.rescue=[0,0,0,0];for(const a of m.actors){a.x=a.team===0?260+a.id*70:700+a.id*35;a.y=a.team===0?185:400;}}
 if(event==='basket'||event==='treasure'){m.items=Array.from({length:event==='basket'?5:2},(_,i)=>({id:i,x:400+i*40,y:245+(i%2)*70,carrier:null,ready:0,kind:event}));}
 if(event==='cart')m.cart={x:480,y:280,r:38,progress:0,target:0,checkpoints:[[145,280],[815,280],[480,110],[480,450]].slice(0,scoreIds.length)};
 if(event==='panels')m.panels=Array.from({length:24},(_,i)=>({x:200+(i%6)*110,y:105+Math.floor(i/6)*115,w:90,h:82,owner:-1,hold:0}));
 if(event==='tower')m.towers=m.goals.map(q=>({...q,hp:125,max:125,team:q.id,r:38}));
 if(event==='relay')m.bomb={carrier:0,left:8,lock:.8};
 if(event==='fall'){for(const a of m.actors){a.x=a.id%2?725:230;a.y=a.id<2?135:470;}}
 if(event==='fall')m.tiles=Array.from({length:24},(_,i)=>({x:165+i%6*105,y:80+Math.floor(i/6)*112,w:104,h:110,gone:false,warning:false,collapse:8+(i*11%24)*1.6}));
 if(event==='area')m.area={x:480,y:280,r:98};
 if(event==='guardian'||event==='hunters'){const d=event==='guardian'?BOSSES[0]:BOSSES.find(b=>b.id===config.boss)||BOSSES[0];m.boss={...d,kindId:d.id,team:-1,id:99,x:480,y:280,r:43,hp:event==='guardian'?340:d.hp,max:event==='guardian'?340:d.hp,stagger:0,weak:0,phase:0,attackAt:2,telegraph:null};}
 if(event==='race')m.checkpoints=[{x:770,y:100},{x:830,y:440},{x:480,y:450},{x:120,y:440},{x:120,y:100},{x:480,y:110}];
 if(config.tutorial)m.lesson={step:0,origin:{x:m.actors[0].x,y:m.actors[0].y},done:false};
 return m;
}
const live=a=>!a.caught&&!a.down&&!a.respawn&&a.hp>0;
function tell(m,text){m.notice=text;m.noticeTime=2;}
function fx(m,a,shape,r,color,extra={}){m.effects.push({x:a.x,y:a.y,z:a.z||0,angle:a.face||0,shape,r,color,life:.29,max:.29,...extra});}
function addScore(m,id,n){if(m.scoreIds.includes(id))m.scores[id]+=n;}
function drop(m,a){if(a.carrying==null)return;const q=m.items.find(q=>q.id===a.carrying);if(q){q.carrier=null;q.x=a.x;q.y=a.y;q.ready=m.t+.8;}a.carrying=null;}
function capture(m,a){if(a.caught)return;a.caught=true;a.hp=a.max;a.x=m.jail.x;a.y=m.jail.y;a.z=a.vz=0;a.guard=false;a.shield=0;a.burrow=0;drop(m,a);tell(m,'泥棒 '+(a.id+1)+' を確保！');}
function revive(m,a){a.down=0;a.respawn=0;a.hp=Math.ceil(a.max*.45);a.safe=1.4;fx(m,a,'circle',42,'#a5ffb7');}
function defeat(m,a,by){drop(m,a);a.shield=0;a.guard=false;a.burrow=0;a.z=a.vz=0;a.wasAttack=false;a.hold=0;if(m.event==='police'&&a.team===1){capture(m,a);return;}if(m.event==='fall'){a.down=999;return;}if(m.event==='hunters'){a.down=10;a.hp=0;return;}a.respawn=2.5;if(by&&by.team!==a.team&&m.event==='tower')addScore(m,by.team,2);}
function shieldOwner(m,target,from){return m.actors.find(a=>live(a)&&a.team===target.team&&a.shield>0&&a.shieldHP>0&&dist(a,target)<96&&Math.abs((a.z||0)-(target.z||0))<65);}
function hurt(m,target,n,from,meta={}){
 if(target===m.boss){if(target.hp<=0)return 0;const damage=n*(target.weak>0?1.65:m.event==='guardian'?1:target.kindId==='sentinel'?.48:target.kindId==='prism'?.74:.64);const actual=Math.min(target.hp,damage);target.hp-=actual;if(from&&m.event==='guardian')addScore(m,from.team,actual);if(meta.stagger)target.stagger=Math.max(target.stagger,meta.stagger*.45);return actual;}
 if(target.hp<=0||!live(target)||target.safe>0||target.burrow>0&&!meta.break)return 0;
 if(from&&from.team===target.team&&!meta.friendly)return 0;
 const holder=shieldOwner(m,target,from);if(holder){holder.shieldHP-=n;fx(m,holder,'circle',96,'#94ddff');if(holder.shieldHP<=0){holder.shield=0;holder.breakTime=2.4;holder.stagger=.6;tell(m,'シールドブレイク！');n=Math.max(0,-holder.shieldHP);holder.shieldHP=0;}else return 0;}
 if(target.guard&&from&&dot(angle(target,from),target.face)>.18&&dist(target,from)<105&&!meta.unblockable){fx(m,target,'arc',81,'#ffd5f0');return 0;}
 if(target.stagger>0)n*=1.15;
 const damage=Math.min(target.hp,n);target.hp-=damage;if(meta.stagger)target.stagger=Math.max(target.stagger,meta.stagger);if(meta.push&&from){const f=angle(from,target);travel(m,target,Math.cos(f)*meta.push,Math.sin(f)*meta.push);}
 if(damage>0)fx(m,target,'hit',19,'#fff0bf');if(target.hp<=0)defeat(m,target,from);return damage;
}
function travel(m,a,dx,dy){const z=a.z||0;for(const [axis,d] of [['x',dx],['y',dy]]){const old=a[axis];a[axis]=clamp(old+d,28,axis==='x'?932:532);if(m.obs.some(b=>{if(b.dead||!inside(a,b,14)||z>=b.height-.01||a.burrow>0&&b.fragile)return false;const center=axis==='x'?b.x+b.w/2:b.y+b.h/2;const prior={...a,[axis]:old};return !inside(prior,b,14)||Math.abs(a[axis]-center)<Math.abs(old-center);}))a[axis]=old;}}
// A roof is a physical landing surface, not a change in the character's scale.
function emerge(m,a){for(const b of m.obs){if(b.dead||!b.fragile||!inside(a,b,14))continue;const options=[{x:b.x-15,y:a.y},{x:b.x+b.w+15,y:a.y},{x:a.x,y:b.y-15},{x:a.x,y:b.y+b.h+15}].filter(q=>q.x>=28&&q.x<=932&&q.y>=28&&q.y<=532&&!m.obs.some(o=>!o.dead&&inside(q,o,14)));options.sort((x,y)=>dist(a,x)-dist(a,y));if(options.length)Object.assign(a,options[0]);}}
function surface(m,a){return a.burrow>0?0:m.obs.reduce((z,b)=>!b.dead&&inside(a,b)&&a.z>=b.height-.02?Math.max(z,b.height):z,0);}
function route(m,a,target){
 const blocked=m.obs.filter(b=>!b.dead&&a.z<b.height&&!(a.burrow>0&&b.fragile));
 const points=[{x:a.x,y:a.y},target];
 for(const b of blocked)for(const x of [b.x-22,b.x+b.w+22])for(const y of [b.y-22,b.y+b.h+22])if(x>=28&&x<=932&&y>=28&&y<=532&&!blocked.some(q=>inside({x,y},q,14)))points.push({x,y});
 const clear=(p,q)=>{const n=Math.ceil(dist(p,q)/8);for(let i=1;i<=n;i++){const x=p.x+(q.x-p.x)*i/n,y=p.y+(q.y-p.y)*i/n;if(blocked.some(b=>inside({x,y},b,15)))return false;}return true;};
 const cost=points.map(()=>Infinity),previous=points.map(()=>-1),used=new Set();cost[0]=0;
 for(let i=0;i<points.length;i++){let j=-1;for(let k=0;k<points.length;k++)if(!used.has(k)&&(j<0||cost[k]<cost[j]))j=k;if(j<0||!Number.isFinite(cost[j])||j===1)break;used.add(j);for(let k=1;k<points.length;k++)if(!used.has(k)&&clear(points[j],points[k])){const c=cost[j]+dist(points[j],points[k]);if(c<cost[k]){cost[k]=c;previous[k]=j;}}}
 if(previous[1]<0){const candidates=points.slice(2).filter((p,i)=>Number.isFinite(cost[i+2]));candidates.sort((p,q)=>dist(p,target)+dist(a,p)*.3-dist(q,target)-dist(a,q)*.3);return candidates[0]||target;}let k=1;while(previous[k]>0)k=previous[k];return points[k];
}
function clearPath(m,a,b){const top=Math.min(a.z||0,b.z||0),d=dist(a,b),n=Math.ceil(d/14);for(let i=1;i<n;i++){const q={x:a.x+(b.x-a.x)*i/n,y:a.y+(b.y-a.y)*i/n};if(m.obs.some(o=>!o.dead&&top<o.height&&inside(q,o)))return false;}return true;}
function obstacleHit(m,a,face,move){if(!move.break)return;for(const b of m.obs){if(b.dead||!b.fragile)continue;const q={x:b.x+b.w/2,y:b.y+b.h/2,r:Math.min(b.w,b.h)/2};if(shapeHit(a,face,move,q)){b.hp-=move.dmg*1.8;if(b.hp<=0){b.dead=true;fx(m,q,'circle',45,'#e9c585');tell(m,'障害物を破壊！');}}}}
function targets(m,a){return m.actors.filter(b=>b!==a&&b.team!==a.team&&live(b)).concat(m.boss&&m.boss.hp>0?[m.boss]:[]);}
function heal(m,a,t,n,rev=false){if(t.team!==a.team)return;if(t.down>0&&t.down<999){if(rev)revive(m,t);return;}if(live(t)){t.hp=Math.min(t.max,t.hp+n);if(rev){t.stagger=0;t.breakTime=Math.max(0,t.breakTime-.65);}fx(m,t,'circle',30,'#a9ffbb');}}
function launchShot(m,a,face,move,damage,healing=0){const spread=move.spread||1;for(let i=0;i<spread;i++){const ang=face+(i-(spread-1)/2)*.19;m.shots.push({owner:a.id,team:a.team,x:a.x,y:a.y,z:a.z||0,angle:ang,speed:500,remaining:move.r,damage:damage/spread,width:move.width||11,bounce:move.bounce||0,returning:!!move.returning,back:false,seen:new Set(),healing,color:JOBS[a.job].color});}}
function attack(m,a,kind='normal'){
 if(!live(a)||a.cd>0||a.breakTime>1.7)return false;const job=JOBS[a.job];a.combo430=(a.combo430||0)+1;const mv=(a.combo430%3===0&&kind==='normal'?job.moves.combo:a.combo430%3===0&&kind==='air'?job.moves.aircombo:null)||job.moves[kind]||job.moves.normal;
 a.cd=mv.cd;const power=(a.buff>0?1.22:1)*(1+a.level*.035),damage=mv.dmg*power;if(mv.lunge)travel(m,a,Math.cos(a.face)*mv.lunge,Math.sin(a.face)*mv.lunge);if(mv.rise){a.z=Math.max(a.z||0,mv.rise);a.vz=170;}if(mv.dive){a.z=0;a.vz=0;}
 if(mv.shape==='shot'){for(let i=0;i<(mv.hits||1);i++)launchShot(m,a,a.face+(i-((mv.hits||1)-1)/2)*.07,mv,damage/(mv.hits||1));}
 else {fx(m,a,mv.shape,mv.r,job.color,{width:mv.width});for(const t of targets(m,a)){if(Math.abs((a.z||0)-(t.z||0))>85||!shapeHit(a,a.face,mv,t)||!clearPath(m,a,t))continue;for(let i=0;i<(mv.hits||1);i++)hurt(m,t,damage/(mv.hits||1),a,mv);}obstacleHit(m,a,a.face,mv);
  if(m.event==='tower')for(const t of m.towers)if(t.team!==a.team&&t.hp>0&&shapeHit(a,a.face,mv,t)&&clearPath(m,a,t)){const n=Math.min(t.hp,damage);t.hp-=n;addScore(m,a.team,n);if(t.hp<=0){addScore(m,a.team,30);tell(m,'タワー破壊！');}}
 }
 if(m.event==='police'&&a.team===0)for(const t of m.actors)if(t.team===1&&live(t)&&Math.abs(a.z-t.z)<43&&shapeHit(a,a.face,mv,t)&&dist(a,t)<40&&t.safe<=0&&t.burrow<=0&&clearPath(m,a,t))capture(m,t);
 a.lastAttack=kind;return true;
}
function support(m,a){if(!live(a)||a.supportCD>0)return false;const type=JOBS[a.job].support;
 if(type==='shield'){if(a.breakTime>0||a.shield>0)return false;a.shield=1.8;a.shieldHP=38;return true;}
 if(type==='guard'){a.guard=true;a.guardNext=0;return true;}
 if(type==='wind'){a.supportCD=10;for(const b of m.actors)if(b.team===a.team&&live(b)&&dist(a,b)<=175)b.buff=Math.max(b.buff,6);fx(m,a,'circle',175,'#b4ffcb');return true;}
 if(type==='beamHeal'){a.supportCD=4.5;launchShot(m,a,a.face,{r:250,width:18},14,16);return true;}
 if(type==='heal'){a.supportCD=7;for(const b of m.actors)if(b.team===a.team&&dist(a,b)<=160)heal(m,a,b,34,true);fx(m,a,'circle',160,'#a9ffc5');return true;}
 if(type==='burrow'){a.supportCD=8;a.burrow=4;a.z=a.vz=0;fx(m,a,'circle',45,'#eac69c');return true;}
 if(type==='break'){a.supportCD=6;for(const b of targets(m,a))if(dist(a,b)<=108){b.stagger=2;hurt(m,b,10,a,{push:30,stagger:2});}fx(m,a,'circle',108,'#ffb169');return true;}
 return false;
}
function guardTick(m,a,dt){if(!a.guard)return;a.guardNext-=dt;if(a.guardNext>0)return;a.guardNext=.26;const mv=JOBS.parasol.moves.heavy;fx(m,a,'arc',mv.r,JOBS.parasol.color);for(const t of targets(m,a))if(shapeHit(a,a.face,mv,t)&&Math.abs((t.z||0)-a.z)<60&&clearPath(m,a,t))hurt(m,t,mv.dmg,a);}
function projectiles(m,dt){for(const s of m.shots){if(s.remaining<=0)continue;const a=s.owner===99?m.boss:m.actors[s.owner],old={x:s.x,y:s.y},d=Math.min(s.remaining,s.speed*dt);s.x+=Math.cos(s.angle)*d;s.y+=Math.sin(s.angle)*d;s.remaining-=d;
  let blocked=false;const wall=s.x<24||s.x>W-24||s.y<24||s.y>H-24;if(wall){if(s.bounce>0){if(s.x<24||s.x>W-24)s.angle=Math.PI-s.angle;else s.angle=-s.angle;s.bounce--;s.x=clamp(s.x,24,W-24);s.y=clamp(s.y,24,H-24);}else{s.remaining=0;blocked=true;}}
  if(m.obs.some(b=>!b.dead&&s.z<b.height&&Array.from({length:Math.max(1,Math.ceil(d/8))},(_,i)=>({x:old.x+(s.x-old.x)*(i+1)/Math.max(1,Math.ceil(d/8)),y:old.y+(s.y-old.y)*(i+1)/Math.max(1,Math.ceil(d/8))})).some(q=>inside(q,b)))){s.remaining=0;blocked=true;}
  for(const t of m.actors){if(t.team===s.team||!live(t)||!t.guard||Math.abs(t.z-s.z)>60||dot(angle(t,old),t.face)<.18||segPoint(old,s,t)>82+s.width)continue;s.remaining=0;blocked=true;fx(m,t,'arc',81,'#ffd5f0');break;}
  if(blocked){s.returning=false;continue;}
  for(const t of m.actors.concat(m.boss?[m.boss]:[])){if(t===a||s.seen.has(t.id)||t.hp<=0||Math.abs((t.z||0)-s.z)>70||segPoint(old,s,t)>(t.r||17)+s.width)continue;if(t.team===s.team){if(s.healing){heal(m,a,t,s.healing);s.seen.add(t.id);s.remaining=0;break;}continue;}s.seen.add(t.id);hurt(m,t,s.damage,a);if(!s.returning){s.remaining=0;break;}}
  if(m.event==='tower')for(const t of m.towers)if(t.team!==s.team&&t.hp>0&&segPoint(old,s,t)<=t.r+s.width){const n=Math.min(t.hp,s.damage);t.hp-=n;addScore(m,s.team,n);if(!t.hp)addScore(m,s.team,30);s.remaining=0;break;}
  if(s.remaining<=0&&s.returning&&!s.back){s.back=true;s.remaining=dist(s,a)+20;s.angle=angle(s,a);s.seen.clear();}else if(s.back)s.angle=angle(s,a);
 }m.shots=m.shots.filter(s=>s.remaining>0);}
function objective(m,a){const nearest=arr=>arr.slice().sort((b,c)=>dist(a,b)-dist(a,c))[0],enemies=targets(m,a);
 switch(m.event){
 case 'police':if(a.team===0)return nearest(m.actors.filter(b=>b.team===1&&live(b)))||m.jail;{const allies=m.actors.filter(b=>b.team===1&&b.caught);if(allies.length&&m.actors.filter(b=>b.team===0&&live(b)).every(b=>dist(b,m.jail)>96))return m.jail;const hunters=m.actors.filter(b=>b.team===0&&live(b));if(hunters.length){const candidates=[[90,80],[880,80],[90,480],[880,480],[480,115],[480,470],[200,280],[760,280]].map(([x,y])=>({x,y}));const score=q=>Math.min(...hunters.map(p=>dist(q,p)))-dist(a,q)*.32-(dist(a,q)<65?100:0);return candidates.sort((b,c)=>score(c)-score(b))[0];}break;}
 case 'basket':case 'treasure':return a.carrying!=null?m.goals[a.team]:nearest(m.items.filter(x=>x.carrier==null&&x.ready<=m.t))||nearest(m.actors.filter(b=>b.team!==a.team&&b.carrying!=null));
 case 'cart':return m.cart;
 case 'panels':return nearest(m.panels.filter(p=>p.owner!==a.team).map(p=>({x:p.x+p.w/2,y:p.y+p.h/2})));
 case 'tower':return nearest(m.towers.filter(t=>t.team!==a.team&&t.hp>0));
 case 'relay':if(m.bomb.carrier===a.id)return nearest(enemies);{const p=m.actors[m.bomb.carrier],f=angle(p,a);return {x:clamp(a.x+Math.cos(f)*180,40,920),y:clamp(a.y+Math.sin(f)*180,40,520)};}
 case 'fall':return nearest(m.tiles.filter(t=>!t.gone&&!t.warning).map(t=>({x:t.x+t.w/2,y:t.y+t.h/2})));
 case 'area':return m.area;
 case 'guardian':return m.boss;
 case 'race':return m.checkpoints[a.checkpoint];
 case 'hunters':{const ally=nearest(m.actors.filter(b=>b.team===a.team&&(b.down&&b.down<999||b.hp<b.max*.52)&&b!==a));if(ally&&(a.job==='healer'||a.job==='beam'||ally.down&&ally.down<999))return ally;return m.boss;}
 }return nearest(enemies)||{x:480,y:280};}
function cpu(m,a){if(m.t<a.aiAt)return a.ai;const target=objective(m,a)||{x:480,y:280},foe=targets(m,a).sort((b,c)=>dist(a,b)-dist(a,c))[0],d=dist(a,target),j=JOBS[a.job],r=m.rng;let dx=target.x-a.x,dy=target.y-a.y;
 const threat=m.boss?.telegraph,evading=!!(threat&&threat.at-m.t<.75&&shapeHit(threat,threat.angle,threat,a)&&m.difficulty>1);if(evading){const f=threat.shape==='line'?threat.angle+Math.PI/2:angle(threat,a);dx=Math.cos(f)*150;dy=Math.sin(f)*150;}
 const block=m.obs.find(b=>!b.dead&&inside({x:a.x+Math.cos(Math.atan2(dy,dx))*40,y:a.y+Math.sin(Math.atan2(dy,dx))*40},b,18));
 let jump=false,skill=false;if(!evading&&m.difficulty>1&&a.job!=='wing'&&a.job!=='parasol'&&a.job!=='drill'&&!clearPath(m,a,target)){const q=route(m,a,target);dx=q.x-a.x;dy=q.y-a.y;}if(block&&!evading){if(a.job==='drill'&&block.fragile)skill=true;else if(a.job==='wing'||a.job==='parasol')jump=true;else{const q=route(m,a,target);dx=q.x-a.x;dy=q.y-a.y;}}
 const ally=m.actors.find(b=>b!==a&&b.team===a.team&&dist(a,b)<160&&(b.hp<b.max*.65||b.down&&b.down<999));
 if(a.job==='healer'||a.job==='beam')skill||=!!ally;else if(a.job==='wing')skill||=m.actors.some(b=>b.team===a.team&&b!==a&&live(b)&&b.buff<1&&dist(a,b)<175);else if(a.job==='sword')skill||=!!threat&&threat.at-m.t<.7&&m.actors.some(b=>b.team===a.team&&live(b)&&dist(a,b)<96&&shapeHit(threat,threat.angle,threat,b));else if(a.job==='hammer')skill||=!!foe&&dist(a,foe)<100;else if(a.job==='drill')skill||=!!foe&&dist(a,foe)<125;
 const attackRange=j.moves.normal.r,attack=!!foe&&dist(a,foe)<attackRange+26&&m.event!=='race'&&!(m.event==='police'&&a.team===1&&dist(a,foe)>46);
 const tower=m.event==='tower'&&target.hp>0&&target.team!==a.team&&d<j.moves.normal.r+35;
 const useAttack=!evading&&(attack||tower||!!(block?.fragile&&a.job==='drill'));
 if(skill&&ally&&a.job==='beam')a.face=angle(a,ally);
 if(useAttack&&foe&&m.event!=='tower'&&m.event!=='race'){a.face=angle(a,foe);if(m.mode==='hunters'&&!evading&&dist(a,foe)<attackRange*.75){dx=0;dy=0;}}
 if(m.event==='cart'&&d<30||m.event==='area'&&d<30||m.event==='panels'&&d<12||m.event==='hunters'&&target.down&&d<45){dx=0;dy=0;}
 const [x,y]=unit(dx/60,dy/60);a.aiAt=m.t+[.25,.16,.095][m.difficulty-1]+r()*.08;
 a.ai={x,y,attack:useAttack&&(a.job==='parasol'||r()<.78),mobility:!a.wasMob&&(evading||!!foe&&dist(a,foe)<70&&(a.job==='sword'||r()<.14)),jump:!a.wasJump&&(jump||useAttack&&a.job==='wing'&&r()<.4),support:skill&&!a.wasSupport,aim:skill&&ally&&a.job==='beam'?angle(a,ally):tower?angle(a,target):useAttack&&foe&&m.event!=='tower'?angle(a,foe):undefined};return a.ai;
}
function inputActor(m,a,input,dt){if(!live(a))return;const j=JOBS[a.job],v=input||{},[x,y]=unit(+v.x||0,+v.y||0),mag=Math.hypot(x,y);
 if(mag>.05)a.face=Math.atan2(y,x);if(Number.isFinite(v.aim))a.face=v.aim;
 if(v.mobility&&!a.wasMob){if(a.job==='sword')support(m,a);else if(a.dash<=0){a.dash=.19;a.safe=Math.max(a.safe,.19);}}
 const ground=surface(m,a);if(v.jump&&!a.wasJump&&a.z<=ground+1&&a.burrow<=0){a.vz=a.job==='wing'?460:350;a.z=ground+1;}
 if(v.support&&!a.wasSupport)support(m,a);
 if(a.job==='wing'&&v.jump&&a.z>1)a.vz=Math.max(a.vz,-32);
 if(a.z>ground||a.vz>0){a.vz-=dt*(a.job==='parasol'&&a.vz<0?260:660);const next=clamp(a.z+a.vz*dt,0,Math.max(130,ground+130));a.z=Math.max(ground,next);if(a.z<=ground)a.vz=0;}else if(a.z===ground)a.vz=0;
 const speed=j.speed*(a.buff>0?1.23:1)*(a.carrying!=null?m.event==='treasure'?.60:.83:1)*(a.stagger>0?.73:1)*(a.burrow>0?1.22:1)*(a.z>0&&a.job==='wing'?1.28:a.z>0&&a.job==='parasol'?1.18:1);
 travel(m,a,x*speed*dt+(a.dash>0?Math.cos(a.face)*380*dt:0),y*speed*dt+(a.dash>0?Math.sin(a.face)*380*dt:0));
 if(v.attack){a.hold+=dt;if(a.job==='parasol'&&a.hold>=.28){a.guard=true;}else if(!a.wasAttack&&a.cd<=0&&a.human===false&&a.job!=='parasol')attack(m,a,a.z>16?'air':mag>.55?'dash':'normal');}
 if(!v.attack&&a.wasAttack){const wasGuard=a.guard;a.guard=false;if(!wasGuard)attack(m,a,a.z>16?(a.hold>.4?'airheavy':'air'):a.hold>.4?'heavy':mag>.55?'dash':'normal');a.hold=0;}
 if(a.guard&&!v.attack&&!v.support&&a.job==='parasol')a.guard=false;
 guardTick(m,a,dt);a.wasAttack=!!v.attack;a.wasMob=!!v.mobility;a.wasJump=!!v.jump;a.wasSupport=!!v.support;
}
function bossTick(m,dt){const b=m.boss;if(!b||b.hp<=0)return;b.weak=Math.max(0,b.weak-dt);b.stagger=Math.max(0,b.stagger-dt);
 if(b.telegraph&&m.t>=b.telegraph.at){const q=b.telegraph;b.telegraph=null;fx(m,q,q.shape,q.r,b.color,{width:q.width,angle:q.angle});if(q.kind==='orbs'){const count=m.difficulty===3?12:m.difficulty===2?10:8;for(let i=0;i<count;i++)m.shots.push({owner:99,team:-1,x:b.x,y:b.y,z:0,angle:q.angle+TAU*i/count,speed:230,remaining:500,damage:19,width:13,bounce:0,returning:false,back:false,seen:new Set(),healing:0,color:b.color});}else for(const a of m.actors)if(live(a)&&shapeHit(q,q.angle,q,a)&&a.z<80)hurt(m,a,q.dmg,{x:q.x,y:q.y,team:-1},{push:35});if(['charge','dive','beam'].includes(q.kind)){b.weak=[3,2.1,1.3][m.difficulty-1];if(q.kind!=='beam'){b.x=clamp(b.x+Math.cos(q.angle)*90,75,885);b.y=clamp(b.y+Math.sin(q.angle)*90,75,485);}}b.attackAt=m.t+[1.9,1.25,.65][m.difficulty-1]+(b.stagger>0?.35:0);return;}
 if(!b.telegraph&&m.t>=b.attackAt){const a=m.actors.filter(live).sort((a,c)=>dist(b,a)-dist(b,c))[0];if(!a)return;let kind=b.pattern[b.phase++%b.pattern.length];if(m.difficulty>1&&b.hp<b.max*.55&&b.phase%3===0)kind=b.kindId==='prism'?'beam':'pulse';if(m.difficulty===3&&b.phase%4===0)kind=b.kindId==='sentinel'?'slam':b.kindId==='storm'?'wind':'orbs';const face=angle(b,a),shape=['beam','charge','wind'].includes(kind)?'line':kind==='sweep'?'arc':'circle',r=kind==='beam'?330:kind==='charge'?240:kind==='wind'?240:kind==='orbs'?150:kind==='pulse'?190:135;
 b.telegraph={kind,x:kind==='dive'?a.x:b.x,y:kind==='dive'?a.y:b.y,angle:face,shape,r,width:kind==='beam'?35:45,dmg:kind==='beam'?28:kind==='charge'?30:kind==='dive'?31:22,at:m.t+[1.1,.92,.52][m.difficulty-1]};}
}
function rules(m,dt){const A=m.actors.filter(live);
 if(m.event==='police'){for(const a of A.filter(a=>a.team===0))for(const b of A.filter(b=>b.team===1&&!b.caught))if(dist(a,b)<36&&Math.abs(a.z-b.z)<35&&b.burrow<=0&&b.safe<=0&&clearPath(m,a,b))capture(m,b);for(const a of A.filter(a=>a.team===1)){if(dist(a,m.jail)<58&&a.z<35&&m.actors.some(b=>b.team===1&&b.caught)){m.rescue[a.id]+=dt;if(m.rescue[a.id]>=1){for(const b of m.actors.filter(b=>b.team===1&&b.caught)){b.caught=false;b.safe=1.5;b.x=m.jail.x+45;b.y=m.jail.y+50;}m.rescue[a.id]=0;tell(m,'仲間を救出！');}}else m.rescue[a.id]=0;}if(m.actors.filter(a=>a.team===1).every(a=>a.caught))finish(m,[0],'全員確保');}
 if(m.event==='basket'||m.event==='treasure')for(const q of m.items){if(q.carrier!=null){const a=m.actors[q.carrier];q.x=a.x;q.y=a.y;if(dist(a,m.goals[a.team])<48&&a.z<35){addScore(m,a.team,m.event==='treasure'?3:1);a.carrying=null;q.carrier=null;q.x=430+m.rng()*100;q.y=180+m.rng()*200;q.ready=m.t+1;fx(m,a,'circle',48,'#fff9af');}}else if(q.ready<=m.t){const a=A.find(a=>a.carrying==null&&dist(a,q)<35&&a.z<40);if(a){q.carrier=a.id;a.carrying=q.id;}}}
 if(m.event==='cart'){const q=m.cart,near=A.filter(a=>dist(a,q)<80&&a.z<35),counts=m.scoreIds.map(i=>near.filter(a=>a.team===i).length),max=Math.max(...counts),win=counts.indexOf(max);if(max>0&&counts.filter(n=>n===max).length===1){const d=q.checkpoints[win],f=angle(q,{x:d[0],y:d[1]});q.x+=Math.cos(f)*dt*65;q.y+=Math.sin(f)*dt*65;if(dist(q,{x:d[0],y:d[1]})<24){addScore(m,m.scoreIds[win],3);q.x=480;q.y=280;}else addScore(m,m.scoreIds[win],dt*.25);}}
 if(m.event==='panels'){for(const q of m.panels){const teams=[...new Set(A.filter(a=>a.z<28&&inside(a,q)).map(a=>a.team))];if(teams.length===1){if(q.contender!==teams[0])q.hold=0;q.contender=teams[0];q.hold+=dt;if(q.hold>.35)q.owner=teams[0];}else q.hold=0;}for(const i of m.scoreIds)m.scores[i]=m.panels.filter(q=>q.owner===i).length;}
 if(m.event==='relay'){const b=m.bomb;if(!live(m.actors[b.carrier])&&A.length){b.carrier=A[Math.floor(m.rng()*A.length)].id;b.lock=.75;}const a=m.actors[b.carrier];b.left-=dt;b.lock=Math.max(0,b.lock-dt);const target=A.find(t=>t.team!==a.team&&dist(t,a)<36&&Math.abs(t.z-a.z)<35);if(target&&b.lock===0){b.carrier=target.id;b.lock=.75;}if(b.left<=0){for(const i of m.scoreIds)if(i!==m.actors[b.carrier].team)addScore(m,i,1);const holder=m.actors[b.carrier];fx(m,holder,'circle',100,'#ffac64');hurt(m,holder,30,{team:-1,x:holder.x,y:holder.y});const available=A.filter(t=>t.id!==holder.id&&live(t));b.carrier=available.length?available[Math.floor(m.rng()*available.length)].id:(holder.id+1)%4;b.left=8;b.lock=1;}}
 if(m.event==='fall'){for(const q of m.tiles){q.warning=m.t>q.collapse-2;q.gone=m.t>=q.collapse;}for(const a of A){if(a.z<4&&!m.tiles.some(q=>!q.gone&&inside(a,q))){a.hp=0;defeat(m,a);continue;}addScore(m,a.team,dt);}if(m.scoreIds.filter(i=>A.some(a=>a.team===i&&live(a))).length<=1&&m.t>2){const ids=m.scoreIds.filter(i=>A.some(a=>a.team===i&&live(a)));if(ids.length)finish(m,ids,'最後の生存');}}
 if(m.event==='area'){const q=m.area;q.x=480+Math.sin(m.t*.13)*225;q.y=280+Math.sin(m.t*.21)*105;const ids=[...new Set(A.filter(a=>dist(a,q)<q.r&&a.z<40).map(a=>a.team))];if(ids.length===1)addScore(m,ids[0],dt);}
 if(m.event==='race'){for(const a of A){const q=m.checkpoints[a.checkpoint];if(dist(a,q)<42){a.checkpoint++;addScore(m,a.team,1);if(a.checkpoint>=m.checkpoints.length){a.checkpoint=0;a.lap++;addScore(m,a.team,3);}}}}
 if(m.boss&&m.boss.hp<=0){if(m.event==='hunters')finish(m,[0],'討伐成功');else {m.boss.hp=m.boss.max;m.boss.weak=0;m.boss.attackAt=m.t+2;}}
 if(m.event==='hunters'){for(const a of m.actors.filter(a=>a.down>0&&a.down<999)){const b=A.find(b=>dist(a,b)<40);if(b){a.reviveProgress=(a.reviveProgress||0)+dt;if(a.reviveProgress>=2.1){revive(m,a);a.reviveProgress=0;}}else a.reviveProgress=0;}if(!A.length)finish(m,[],'全員戦闘不能');}
}
function finish(m,winners,reason){if(m.result)return;if(!winners){const max=Math.max(...m.scoreIds.map(i=>m.scores[i]));winners=m.scoreIds.filter(i=>Math.abs(m.scores[i]-max)<.001);}
 const success=m.mode==='hunters'&&winners.includes(0),rank=success?(m.t<[35,35,45][m.difficulty-1]?'S':m.t<[65,70,80][m.difficulty-1]?'A':'B'):null;m.result={winners,reason,time:m.t,scores:m.scores.slice(),rank,reward:success?(rank==='S'?120:rank==='A'?90:60)*m.difficulty:0};}
// Rule-only entry point: the shared StarCore engine can supply actor positions,
 // damage and boss state without running this module's legacy movement/attack AI.
function advanceClock(m,dt){dt=clamp(dt,0,.05);m.t+=dt;m.time=Math.max(0,m.time-dt);m.noticeTime=Math.max(0,m.noticeTime-dt);return dt;}
function settleTime(m){if(m.time<=0&&!m.result){if(m.event==='police')finish(m,[1],'逃走成功');else if(m.event==='hunters')finish(m,[],'時間切れ');else finish(m,null,'競技終了');}}
function advanceRules(m,dt){if(m.result||m.paused)return;dt=advanceClock(m,dt);rules(m,dt);m.effects=m.effects.filter(e=>(e.life-=dt)>0);settleTime(m);}
function step(m,dt,inputs=[]){if(m.result||m.paused)return;dt=advanceClock(m,dt);
 for(const a of m.actors){const wasBurrow=a.burrow>0;for(const k of ['cd','stagger','buff','shield','breakTime','burrow','supportCD','dash','safe'])a[k]=Math.max(0,a[k]-dt);if(wasBurrow&&a.burrow===0)emerge(m,a);if(a.respawn>0){a.respawn=Math.max(0,a.respawn-dt);if(a.respawn===0){a.hp=a.max;a.safe=1;[a.x,a.y]=spawnPoints[a.id];}}if(a.down>0&&a.down<999){a.down=Math.max(.01,a.down-dt);if(a.down<=.02&&m.event==='hunters')a.down=999;}if(a.caught)continue;inputActor(m,a,a.human?inputs[a.id]||{}:m.lesson&&!m.lesson.done&&m.lesson.step<4?{}:cpu(m,a),dt);}
 projectiles(m,dt);if(!m.lesson||m.lesson.done||m.lesson.step>=4){bossTick(m,dt);rules(m,dt);}
 if(m.lesson&&!m.lesson.done){const a=m.actors[0],l=m.lesson;if(l.step===0&&dist(a,l.origin)>40)l.step++;if(l.step===1&&a.lastAttack)l.step++;if(l.step===2&&a.z>35)l.step++;if(l.step===3&&(a.supportCD>0||a.shield>0||a.guard))l.step++;if(l.step>=4){l.objectiveAt??=m.t;const progressed=m.event==='police'?(a.team===0?m.actors.some(b=>b.caught):m.t-l.objectiveAt>8):m.event==='hunters'?m.boss.hp<m.boss.max:m.scores[a.team]>0;if(progressed){l.done=true;tell(m,'操作練習完了！');}}if(!l.done)m.time=Math.max(m.time,60);}
 m.effects=m.effects.filter(e=>(e.life-=dt)>0);settleTime(m);}
function tournamentPoints(total,result){const ids=Object.keys(total).map(Number),ranks=ids.slice().sort((a,b)=>result.scores[b]-result.scores[a]);for(const id of ids){const place=ranks.findIndex(i=>result.scores[i]===result.scores[id]);total[id]+=([5,3,2,1][place]||0);}return total;}
return {W,H,JOBS,EVENTS,BOSSES,COLORS,create,step,advanceRules,defeat,drop,revive,attack,support,hurt,shapeHit,live,finish,tournamentPoints,travel,objective,surface,route};
});
