'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),A=require('../mini-arcade436.js');
const seeded=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const opposite={up:'down',down:'up',left:'right',right:'left'};
test('snake grows, gives bonus fruit points, prevents reversing, detects walls and wraps',()=>{
 const m=A.snakeModel({speed:'normal'},seeded(1));assert.ok(!m.body.includes(m.fruit));assert.equal(m.turn('left'),false);m.fruit=m.body[0]+1;m.start();m.step(.16);assert.equal(m.body.length,5);assert.equal(m.score,10);assert.ok(!m.body.includes(m.fruit));
 m.fruit=m.body[0]+1;m.gold=true;m.step(.16);assert.equal(m.score,40);assert.equal(m.body.length,6);
 assert.ok(m.turn('up'));assert.equal(m.turn('down'),false);assert.ok(m.turn('left'));m.step(.16);assert.equal(m.dir,'up');m.step(.16);assert.equal(m.dir,'left');
 const a=A.snakeModel({mode:'classic'},seeded(2));a.start();a.body=[a.n*8+a.n-1,a.n*8+a.n-2];a.step(.18);assert.equal(a.status,'lost');
 const b=A.snakeModel({mode:'wrap'},seeded(2));b.start();b.body=[b.n*8+b.n-1,b.n*8+b.n-2];b.fruit=0;b.step(.18);assert.equal(b.body[0],b.n*8);assert.equal(b.status,'play');
 const c=A.snakeModel({},seeded(3));c.start();c.body=[40,39,21,22,23];c.turn('up');c.step(.16);assert.equal(c.status,'lost','head into body');const d=A.snakeModel({},seeded(4));d.start();d.body=[40,39,21,22];d.fruit=0;d.turn('up');d.step(.16);assert.equal(d.body[0],22);assert.equal(d.status,'play','you may enter a departing tail tile');
});
test('glider impulse, gravity, circle contact, one scoring event per gate and clear',()=>{
 const a=A.gliderModel({difficulty:'normal'},seeded(4));assert.equal(a.status,'ready');const y=a.y;a.start();a.step(.1);assert.ok(a.y<y);assert.ok(a.vy>-251);a.y=440;a.vy=220;a.step(.1);assert.equal(a.status,'lost');
 const b=A.gliderModel({mode:'stage'},seeded(7));b.start();b.gates=[{id:0,x:30,w:54,center:238,gap:155,drift:0,phase:0,star:false,passed:false}];b.y=238;b.vy=0;b.step(.09);assert.equal(b.passed,1);assert.equal(b.score,10);b.step(.03);assert.equal(b.score,10);
 b.passed=19;b.gates=[{id:1,x:30,w:54,center:238,gap:155,drift:0,phase:0,star:false,passed:false}];b.y=238;b.vy=0;b.step(.09);assert.equal(b.status,'won');assert.equal(b.passed,20);
 const c=A.gliderModel({},seeded(2));c.start();c.gates=[{id:0,x:90,w:54,center:238,gap:155,drift:0,phase:0,star:false,passed:false}];c.y=100;c.vy=0;c.step(.02);assert.equal(c.status,'lost');
 const d=A.gliderModel({},seeded(2));d.start();d.gates=[{id:0,x:64,w:54,center:238,gap:155,drift:0,phase:0,star:true,passed:false}];d.y=238;d.vy=0;d.step(.02);assert.equal(d.stars,1);assert.equal(d.score,5);d.step(.02);assert.equal(d.score,5);
});
test('generated maze borders closed, every corridor reachable, distinct layouts, no illegal movement',()=>{
 const layouts=new Set();for(const n of [15,17])for(let seed=1;seed<=40;seed++){
  const wall=A.makeMaze(n,seeded(seed));assert.equal(wall.length,n*n);for(let i=0;i<n;i++){assert.ok(wall[i]&&wall[(n-1)*n+i]&&wall[i*n]&&wall[i*n+n-1]);}
  const seen=new Set([n+1]),q=[n+1];for(let i=0;i<q.length;i++)for(const j of [q[i]-1,q[i]+1,q[i]-n,q[i]+n])if(!wall[j]&&!seen.has(j)){seen.add(j);q.push(j);}assert.equal(seen.size,wall.filter(v=>!v).length);layouts.add(wall.map(Number).join(''));
 }
 assert.ok(layouts.size>70);const m=A.mazeModel({},seeded(13));m.start();m.turn('up');m.step(.16);assert.equal(m.player.cell,m.n+1);assert.ok(!m.walls[m.player.cell]);const legal=m.neighbors(m.player.cell)[0];m.turn(legal[0]);m.step(.16);assert.equal(m.player.cell,legal[1]);assert.equal(m.score,10);
});
test('maze collects energy, loses lives, preserves collected crystals and clears all stages',()=>{
 const m=A.mazeModel({difficulty:'easy',mode:'stage'},seeded(2));m.start();m.drones=[];m.grace=0;
 const [dir,cell]=m.neighbors(m.player.cell)[0];m.energy.add(cell);m.turn(dir);m.step(.15);assert.equal(m.player.cell,cell);assert.equal(m.score,50);assert.ok(m.pulse>0);assert.ok(!m.crystals.has(cell));
 m.drones=[{id:0,cell,spawn:m.n+1,dir:null,sleep:0}];m.player.dir=null;m.player.want=null;m.step(.14);assert.equal(m.score,150);assert.ok(m.drones[0].sleep>0);
 m.pulse=0;m.grace=0;m.drones[0].sleep=0;m.drones[0].cell=m.player.cell;m.player.dir=null;m.player.want=null;m.step(.15);assert.equal(m.lives,2);assert.ok(!m.crystals.has(cell));assert.equal(m.player.cell,m.n+1);
 for(let i=1;i<=3;i++){m.drones=[];m.crystals=new Set([m.player.cell]);m.player.dir=null;m.player.want=null;m.step(.14);m.step(.01);if(i<3)assert.equal(m.stage,i+1);}assert.equal(m.status,'won');assert.equal(m.stage,3);
});
test('moles can only be hit once, decoys penalize, timer ends, no stale hits',()=>{
 const m=A.moleModel({difficulty:'hard',mode:'short'},seeded(3));assert.equal(m.hit(0),false);m.start();
 m.holes.fill(null);m.holes[1]={kind:'gold',until:1};assert.ok(m.hit(1));assert.equal(m.score,35);assert.equal(m.hits,1);assert.equal(m.hit(1),false);assert.equal(m.score,35);
 m.holes[2]={kind:'mole',until:1};m.hit(2);m.holes[3]={kind:'mole',until:1};m.hit(3);assert.equal(m.score,57);assert.equal(m.bestCombo,2);
 m.holes[3]={kind:'decoy',until:1};assert.equal(m.hit(3),false);assert.equal(m.score,42);assert.equal(m.combo,0);
 m.holes[5]={kind:'mole',until:.05};m.step(.1);assert.equal(m.holes[5],null);
 for(let i=0;i<35;i++)m.step(1);assert.equal(m.status,'won');assert.equal(m.time,30);assert.ok(m.holes.every(x=>!x));assert.equal(m.hit(3),false);
 const longer=A.moleModel({mode:'long'},seeded(4));longer.start();for(let i=0;i<59;i++)longer.step(1);assert.equal(longer.status,'play');longer.step(1);assert.equal(longer.status,'won');
});
test('all mini-games wired into title menus, searchable launcher, distinct local rankings, offline manifest',()=>{
 const root=path.resolve(__dirname,'..'),html=fs.readFileSync(path.join(root,'games.html'),'utf8'),v=JSON.parse(fs.readFileSync(path.join(root,'version.json'),'utf8')),launcher=require('../home-launcher.js'),design=require('../design50.js');
 assert.ok(html.includes('src="mini-arcade436.js"'));assert.ok(v.files.includes('./mini-arcade436.js'));
 const old=launcher.normalize({pages:[['disaster','settings','mine']],seen:['disaster','settings','mine','hoshiken']});
 const rank=html.slice(html.indexOf('function rankSpec('),html.indexOf('function award42('));const spec=new Function(rank+';return rankSpec')();
 for(const id of Object.keys(A.NAMES)){assert.ok(html.includes("id:'"+id+"'"));assert.ok(html.includes("startMini436('"+id+"')"));assert.equal(launcher.C[id][4],id);assert.ok(old.pages.some(row=>row.includes(id)));assert.equal(design.matches(id,A.NAMES[id],'action',''),true);assert.equal(spec({id,name:A.NAMES[id],fields:[{key:'mode',values:[['stage','ステージ']]}]},{mode:'stage'}).group,id+'-mode-stage');}
 assert.ok(design.matches('glider',A.NAMES.glider,'action','フラッピーバード'));assert.ok(design.matches('maze',A.NAMES.maze,'action','パックマン'));
});
test('each game mounts actual controls, starts, pauses, renders, cleans animation loops and submits the final score',()=>{
 const old={document:global.document,requestAnimationFrame:global.requestAnimationFrame,cancelAnimationFrame:global.cancelAnimationFrame};let scheduled=new Map(),seq=0;
 const noop=()=>{},g=new Proxy({createLinearGradient:()=>({addColorStop:noop}),roundRect:noop},{get:(o,k)=>o[k]||noop,set:(o,k,v)=>(o[k]=v,true)});
 class E{constructor(tag,text='',cls=''){this.tagName=tag;this.textContent=text;this.className=cls;this.children=[];this.dataset={};this.hidden=false;this.disabled=false;this.classList={add:noop};this.attrs={};this.listeners={};}append(...a){this.children.push(...a);}setAttribute(k,v){this.attrs[k]=v;}getContext(){return g;}addEventListener(k,f){this.listeners[k]=f;}click(){if(!this.disabled)this.onclick?.();}}
 global.document=new E('document');global.document.hidden=false;global.requestAnimationFrame=f=>{let id=++seq;scheduled.set(id,f);return id;};global.cancelAnimationFrame=id=>scheduled.delete(id);
 try{for(const kind of Object.keys(A.NAMES)){
  const stage=new E('stage'),actions=new E('actions'),clean=[],scores=[],callbacks=[],all=[];let reported='';
  const ctx={gameCfg:()=>({mode:'short'}),setup:()=>7,el:(...a)=>new E(...a),btn:(label,fn,parent=actions,cls='')=>{const b=new E('button',label,cls);b.onclick=fn;parent.append(b);all.push(b);return b;},listen:(n,k,f)=>{n.addEventListener(k,f);},stage,actions,clean,say:t=>reported=t,sound:noop,record:noop,live:()=>true,restart:f=>callbacks.push(f),audioScene392:noop,submitGameScore:(...a)=>scores.push(a)};
  const m=A.mount(kind,ctx),start=all.find(b=>b.textContent==='スタート'),pause=all.find(b=>b.textContent==='一時停止');assert.ok(start&&pause);start.click();assert.equal(m.status,'play');assert.equal(start.hidden,true);pause.click();assert.equal(pause.textContent,'再開');pause.click();assert.equal(pause.textContent,'一時停止');
  if(kind==='mole'){assert.equal(all.filter(b=>b.className==='mini436-hole').length,9);}else if(kind==='glider'){assert.ok(all.some(b=>b.textContent.includes('羽ばたく')));}else assert.equal(all.filter(b=>b.dataset.dir).length,4);
  m.score=123;m.status='won';const current=[...scheduled.values()];scheduled.clear();for(const f of current)f(1000);assert.deepEqual(scores,[[7,123,true]]);assert.match(reported,/123/);assert.ok(pause.disabled);assert.equal(scheduled.size,0);clean.forEach(f=>f());assert.equal(scheduled.size,0);
 }}finally{Object.assign(global,old);}
});
