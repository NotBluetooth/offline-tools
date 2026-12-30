/* OFFLINE 4.3.19 — Sudoku NEXUS. Deterministic model, unique puzzle generation, no network or external assets. */
(function(root){
'use strict';
const N=9,CELLS=81,FULL=0x3fe,DIFFICULTIES={easy:43,normal:37,hard:32};
const popcount=v=>{let n=0;while(v){v&=v-1;n++;}return n;};
const randIndex=(rng,max)=>Math.floor(Math.max(0,Math.min(.999999999,Number(rng())||0))*max);
function shuffle(values,rng){const out=values.slice();for(let i=out.length-1;i>0;i--){const j=randIndex(rng,i+1);[out[i],out[j]]=[out[j],out[i]];}return out;}
function boxOf(r,c){return Math.floor(r/3)*3+Math.floor(c/3);}
function candidateMask(grid,index){
 const r=Math.floor(index/9),c=index%9,b=boxOf(r,c);let used=0;
 for(let k=0;k<9;k++){const a=grid[r*9+k],d=grid[k*9+c],q=grid[Math.floor(b/3)*27+Math.floor(b%3)*3+Math.floor(k/3)*9+k%3];if(a)used|=1<<a;if(d)used|=1<<d;if(q)used|=1<<q;}
 return FULL&~used;
}
function validPartial(grid){
 if(!Array.isArray(grid)||grid.length!==81)return false;
 const rows=Array(9).fill(0),cols=Array(9).fill(0),boxes=Array(9).fill(0);
 for(let i=0;i<81;i++){const d=grid[i];if(!Number.isInteger(d)||d<0||d>9)return false;if(!d)continue;const r=Math.floor(i/9),c=i%9,b=boxOf(r,c),bit=1<<d;if((rows[r]&bit)||(cols[c]&bit)||(boxes[b]&bit))return false;rows[r]|=bit;cols[c]|=bit;boxes[b]|=bit;}
 return true;
}
function countSolutions(grid,limit=2){
 if(!validPartial(grid))return 0;
 const work=grid.slice(),rows=Array(9).fill(0),cols=Array(9).fill(0),boxes=Array(9).fill(0);
 for(let i=0;i<81;i++){const d=work[i];if(!d)continue;const r=Math.floor(i/9),c=i%9,b=boxOf(r,c),bit=1<<d;rows[r]|=bit;cols[c]|=bit;boxes[b]|=bit;}
 let count=0;
 function visit(){
  if(count>=limit)return;
  let best=-1,bestMask=0,bestCount=10;
  for(let i=0;i<81;i++)if(!work[i]){
   const r=Math.floor(i/9),c=i%9,b=boxOf(r,c),mask=FULL&~(rows[r]|cols[c]|boxes[b]),n=popcount(mask);
   if(n===0)return;
   if(n<bestCount){best=i;bestMask=mask;bestCount=n;if(n===1)break;}
  }
  if(best<0){count++;return;}
  const r=Math.floor(best/9),c=best%9,b=boxOf(r,c);
  for(let d=1;d<=9;d++){const bit=1<<d;if(!(bestMask&bit))continue;work[best]=d;rows[r]|=bit;cols[c]|=bit;boxes[b]|=bit;visit();work[best]=0;rows[r]^=bit;cols[c]^=bit;boxes[b]^=bit;if(count>=limit)return;}
 }
 visit();return count;
}
function makeSolution(rng){
 const bands=shuffle([0,1,2],rng),rows=[];
 for(const band of bands)for(const r of shuffle([0,1,2],rng))rows.push(band*3+r);
 const stacks=shuffle([0,1,2],rng),cols=[];
 for(const stack of stacks)for(const c of shuffle([0,1,2],rng))cols.push(stack*3+c);
 const nums=shuffle([1,2,3,4,5,6,7,8,9],rng);
 const pattern=(r,c)=>(3*(r%3)+Math.floor(r/3)+c)%9;
 return rows.flatMap(r=>cols.map(c=>nums[pattern(r,c)]));
}
function generatePuzzle(difficulty='normal',rng=Math.random){
 const solution=makeSolution(rng),puzzle=solution.slice(),target=DIFFICULTIES[difficulty]||DIFFICULTIES.normal;
 let clues=81;
 for(const index of shuffle(Array.from({length:81},(_,i)=>i),rng)){
  if(clues<=target)break;
  const old=puzzle[index];puzzle[index]=0;
  if(countSolutions(puzzle,2)===1)clues--;else puzzle[index]=old;
 }
 return {puzzle,solution,clues};
}
function validSaved(saved,difficulty){
 if(!saved||saved.version!==1||saved.difficulty!==difficulty||!validPartial(saved.puzzle)||(!Array.isArray(saved.values)||saved.values.length!==81||saved.values.some(v=>!Number.isInteger(v)||v<0||v>9)))return false;
 if(!Array.isArray(saved.solution)||saved.solution.length!==81||saved.solution.some(v=>!Number.isInteger(v)||v<1||v>9)||countSolutions(saved.solution,2)!==1)return false;
 if(!Array.isArray(saved.notes)||saved.notes.length!==81||saved.notes.some(v=>!Number.isInteger(v)||v<0||v>FULL))return false;
 for(let i=0;i<81;i++)if(saved.puzzle[i]&&saved.puzzle[i]!==saved.solution[i])return false;
 for(let i=0;i<81;i++)if(saved.puzzle[i]&&saved.values[i]!==saved.puzzle[i])return false;
 if(countSolutions(saved.puzzle,2)!==1)return false;
 return Number.isInteger(saved.mistakes)&&saved.mistakes>=0&&saved.mistakes<100000&&Number.isInteger(saved.hints)&&saved.hints>=0&&saved.hints<=3&&Number.isFinite(saved.elapsed)&&saved.elapsed>=0;
}
function createSudoku(cfg={},rng=Math.random){
 const difficulty=Object.hasOwn(DIFFICULTIES,cfg.difficulty)?cfg.difficulty:'normal';
 const resumed=validSaved(cfg.resume,difficulty),generated=resumed?null:generatePuzzle(difficulty,rng);
 const puzzle=(resumed?cfg.resume.puzzle:generated.puzzle).slice(),solution=(resumed?cfg.resume.solution:generated.solution).slice();
 const m={kind:'sudoku53',difficulty,puzzle,solution,values:(resumed?cfg.resume.values:puzzle).slice(),notes:(resumed?cfg.resume.notes:Array(81).fill(0)).slice(),mistakes:resumed?cfg.resume.mistakes:0,hints:resumed?cfg.resume.hints:0,elapsed:resumed?cfg.resume.elapsed:0,selected:resumed&&Number.isInteger(cfg.resume.selected)&&cfg.resume.selected>=0&&cfg.resume.selected<81?cfg.resume.selected:40,notesMode:false,paused:resumed&&cfg.resume.status==='play',status:resumed&&cfg.resume.status==='play'?'play':'ready',resumed,clues:resumed?puzzle.filter(Boolean).length:generated.clues};
 const given=puzzle.map(v=>v!==0),undoStack=[],redoStack=[];
 const snapshot=()=>({values:m.values.slice(),notes:m.notes.slice(),mistakes:m.mistakes,hints:m.hints});
 const restore=s=>{m.values=s.values.slice();m.notes=s.notes.slice();m.mistakes=s.mistakes;m.hints=s.hints;m.status='play';m.paused=false;};
 const push=()=>{undoStack.push(snapshot());if(undoStack.length>120)undoStack.shift();redoStack.length=0;};
 function peers(index){const r=Math.floor(index/9),c=index%9,b=boxOf(r,c),out=[];for(let i=0;i<81;i++)if(i!==index){const rr=Math.floor(i/9),cc=i%9;if(rr===r||cc===c||boxOf(rr,cc)===b)out.push(i);}return out;}
 function complete(){return m.values.every((v,i)=>v===solution[i]);}
 function finishCheck(){if(complete()){m.status='won';m.paused=false;return true;}return false;}
 m.start=()=>{if(m.status==='ready')m.status='play';return m.status==='play';};
 m.select=i=>{if(!Number.isInteger(i)||i<0||i>=81)return false;m.selected=i;return true;};
 m.moveSelection=(dr,dc)=>{const r=Math.floor(m.selected/9),c=m.selected%9;m.selected=Math.max(0,Math.min(8,r+dr))*9+Math.max(0,Math.min(8,c+dc));return m.selected;};
 m.setNotesMode=v=>{m.notesMode=typeof v==='boolean'?v:!m.notesMode;return m.notesMode;};
 m.enterDigit=d=>{
  if(!Number.isInteger(d)||d<1||d>9||m.status==='won'||m.paused)return false;
  const i=m.selected;if(given[i])return false;m.start();
  if(m.notesMode){push();m.notes[i]^=1<<d;return true;}
  if(m.values[i]===d)return false;
  push();m.values[i]=d;m.notes[i]=0;if(d!==solution[i])m.mistakes++;
  for(const peer of peers(i))m.notes[peer]&=~(1<<d);
  finishCheck();return true;
 };
 m.erase=()=>{
  if(m.status==='won'||m.paused)return false;const i=m.selected;if(given[i])return false;
  if(!m.values[i]&&!m.notes[i])return false;push();m.start();m.values[i]=0;m.notes[i]=0;return true;
 };
 m.autoNotes=()=>{
  if(m.status==='won'||m.paused)return false;
  push();m.start();
  for(let i=0;i<81;i++)m.notes[i]=m.values[i]?0:candidateMask(m.values,i);
  return true;
 };
 m.hint=()=>{
  if(m.status==='won'||m.paused||m.hints>=3)return false;
  let i=m.selected;if(given[i]||m.values[i]===solution[i])i=m.values.findIndex((v,j)=>!given[j]&&v!==solution[j]);
  if(i<0)i=m.values.findIndex((v,j)=>!given[j]&&!v);
  if(i<0)return false;
  push();m.start();m.values[i]=solution[i];m.notes[i]=0;m.hints++;m.selected=i;finishCheck();return true;
 };
 m.undo=()=>{if(!undoStack.length||m.paused)return false;redoStack.push(snapshot());restore(undoStack.pop());return true;};
 m.redo=()=>{if(!redoStack.length||m.paused)return false;undoStack.push(snapshot());restore(redoStack.pop());return true;};
 m.reset=()=>{m.values=puzzle.slice();m.notes=Array(81).fill(0);m.mistakes=0;m.hints=0;m.elapsed=0;m.status='ready';m.paused=false;m.notesMode=false;m.selected=40;undoStack.length=0;redoStack.length=0;return true;};
 m.step=dt=>{if(m.status!=='play'||m.paused||!Number.isFinite(dt)||dt<=0)return false;m.elapsed+=Math.min(1,dt);return true;};
 m.wrongCells=()=>m.values.map((v,i)=>v&&!given[i]&&v!==solution[i]?i:-1).filter(i=>i>=0);
 m.conflictCells=()=>{
  const bad=new Set(),units=[];
  for(let r=0;r<9;r++)units.push(Array.from({length:9},(_,c)=>r*9+c));
  for(let c=0;c<9;c++)units.push(Array.from({length:9},(_,r)=>r*9+c));
  for(let br=0;br<3;br++)for(let bc=0;bc<3;bc++){const a=[];for(let r=0;r<3;r++)for(let c=0;c<3;c++)a.push((br*3+r)*9+bc*3+c);units.push(a);}
  for(const unit of units){const seen=new Map();for(const i of unit){const d=m.values[i];if(!d)continue;if(!seen.has(d))seen.set(d,[]);seen.get(d).push(i);}for(const list of seen.values())if(list.length>1)for(const i of list)bad.add(i);}
  return [...bad];
 };
 m.candidates=i=>m.values[i]?0:candidateMask(m.values,i);
 m.isGiven=i=>!!given[i];
 m.isComplete=complete;
 m.serialize=()=>({version:1,difficulty:m.difficulty,puzzle:m.puzzle.slice(),solution:m.solution.slice(),values:m.values.slice(),notes:m.notes.slice(),mistakes:m.mistakes,hints:m.hints,elapsed:m.elapsed,selected:m.selected,status:m.status==='play'?'play':'ready'});
 Object.defineProperty(m,'remaining',{get:()=>m.values.filter(v=>!v).length});
 Object.defineProperty(m,'canUndo',{get:()=>undoStack.length>0});
 Object.defineProperty(m,'canRedo',{get:()=>redoStack.length>0});
 Object.defineProperty(m,'score',{get:()=>Math.max(0,1200-m.mistakes*60-m.hints*150-Math.floor(m.elapsed/10))});
 return m;
}
function mount(ctx){
 const cfg=ctx.gameCfg()||{},difficulty=Object.hasOwn(DIFFICULTIES,cfg.difficulty)?cfg.difficulty:'normal',saveKey='offline-sudoku53-save-v1';
 let token=ctx.setup('数独 NEXUS','1人用・オフライン','9×9の盤面を完成。候補メモ・取り消し・ヒント・途中保存に対応。');
 let saved=null;try{saved=JSON.parse(localStorage.getItem(saveKey)||'null');}catch{}
 let model=createSudoku({difficulty,resume:saved});
 const el=ctx.el,btn=ctx.btn,listen=ctx.listen,clean=ctx.clean,stage=ctx.stage,actions=ctx.actions,restart=ctx.restart;
 const root=el('section','','sdk53'),top=el('div','','sdk53-top'),stats=el('div','','sdk53-stats'),board=el('div','','sdk53-board'),tools=el('div','','sdk53-tools'),pad=el('div','','sdk53-pad'),message=el('p','','sdk53-message');
 const clock=el('strong','00:00','sdk53-clock'),mistakes=el('strong','0','sdk53-stat-value'),hints=el('strong','3','sdk53-stat-value'),remaining=el('strong','81','sdk53-stat-value');
 function stat(label,value){const box=el('div','','sdk53-stat');box.append(el('span',label),value);stats.append(box);}
 stat('時間',clock);stat('ミス',mistakes);stat('ヒント',hints);stat('空き',remaining);
 top.append(el('div','SUDOKU / NEXUS','sdk53-brand'),stats);
 board.setAttribute('role','grid');board.setAttribute('aria-label','数独 9×9 盤面');
 const cells=[];
 for(let i=0;i<81;i++){
  const cell=el('button','','sdk53-cell');cell.type='button';cell.dataset.index=String(i);cell.setAttribute('role','gridcell');
  const value=el('span','','sdk53-digit'),notes=el('span','','sdk53-notes');
  const noteSlots=[];for(let d=1;d<=9;d++){const n=el('i');n.textContent='';notes.append(n);noteSlots.push(n);}
  cell.append(value,notes);cell.addEventListener('click',()=>{model.select(i);render();});board.append(cell);cells.push({cell,value,notes,noteSlots});
 }
 const messageSet=t=>{message.textContent=t||'';ctx.say(t||'');};
 function formatTime(seconds){const s=Math.floor(seconds),m=Math.floor(s/60),r=s%60;return String(m).padStart(2,'0')+':'+String(r).padStart(2,'0');}
 function persist(){try{localStorage.setItem(saveKey,JSON.stringify(model.serialize()));return true;}catch{return false;}}
 let completed=false,lastSavedSecond=-1;
 function finish(){
  if(completed||model.status!=='won')return;completed=true;
  try{localStorage.removeItem(saveKey);}catch{}
  const score=model.score;messageSet('完成！ '+formatTime(model.elapsed)+' ／ '+model.mistakes+'ミス ／ '+model.hints+'ヒント');
  ctx.record('数独クリア・得点 '+score);ctx.sound('win');ctx.submitGameScore?.(token,score,true);
 }
 function render(){
  const selected=model.selected,sv=model.values[selected],sr=Math.floor(selected/9),sc=selected%9,sb=boxOf(sr,sc);
  const peers=new Set();for(let i=0;i<81;i++){const r=Math.floor(i/9),c=i%9;if(r===sr||c===sc||boxOf(r,c)===sb)peers.add(i);}
  const wrong=new Set(model.wrongCells()),conflicts=new Set(model.conflictCells());
  for(let i=0;i<81;i++){
   const q=cells[i],v=model.values[i],r=Math.floor(i/9),c=i%9,classes=['sdk53-cell'];
   if(model.isGiven(i))classes.push('is-given');if(i===selected)classes.push('is-selected');else if(peers.has(i))classes.push('is-peer');
   if(sv&&v===sv&&i!==selected)classes.push('is-same');if(wrong.has(i))classes.push('is-wrong');if(conflicts.has(i))classes.push('is-conflict');
   q.cell.className=classes.join(' ');q.cell.tabIndex=i===selected?0:-1;q.cell.setAttribute('aria-pressed',String(i===selected));
   q.value.textContent=v?String(v):'';
   q.notes.hidden=!!v;
   for(let d=1;d<=9;d++)q.noteSlots[d-1].textContent=(model.notes[i]&(1<<d))?String(d):'';
   let label='行'+(r+1)+'、列'+(c+1)+'、'+(model.isGiven(i)?'固定':'入力')+'、'+(v||'空欄');
   if(wrong.has(i))label+='、答えと不一致';if(conflicts.has(i))label+='、重複';
   q.cell.setAttribute('aria-label',label);
  }
  clock.textContent=formatTime(model.elapsed);mistakes.textContent=String(model.mistakes);hints.textContent=String(3-model.hints);remaining.textContent=String(model.remaining);
  pauseButton.textContent=model.paused?'再開':'一時停止';pauseButton.disabled=model.status==='ready'||model.status==='won';
  startButton.hidden=model.status!=='ready';notesButton.textContent=model.notesMode?'鉛筆 ON':'鉛筆 OFF';notesButton.setAttribute('aria-pressed',String(model.notesMode));
  undoButton.disabled=!model.canUndo;redoButton.disabled=!model.canRedo;
  hintButton.disabled=model.hints>=3||model.status==='won';for(const [d,b] of numberButtons)b.disabled=model.status==='won'||model.paused;
  if(model.status==='won')finish();
 }
 // History availability is exposed as read-only getters by the model.
 const startButton=btn('開始',()=>{model.start();messageSet('ゲーム開始。数字を選んで盤面を埋めよう。');persist();render();},actions,'sdk53-start');
 const pauseButton=btn('一時停止',()=>{if(model.status==='ready'||model.status==='won')return;model.paused=!model.paused;messageSet(model.paused?'一時停止中。再開すると時間計測が続きます。':'再開！');persist();render();},actions,'sdk53-pause');
 const notesButton=btn('鉛筆 OFF',()=>{model.setNotesMode();render();},tools,'sdk53-tool');
 const autoButton=btn('候補を自動入力',()=>{if(model.autoNotes()){messageSet('現在の盤面から候補を計算しました。');persist();render();}},tools,'sdk53-tool');
 const eraseButton=btn('消去',()=>{if(model.erase()){messageSet('選択マスを消去しました。');persist();render();}},tools,'sdk53-tool');
 const undoButton=btn('元に戻す',()=>{if(model.undo()){messageSet('ひとつ前の操作に戻しました。');persist();render();}},tools,'sdk53-tool');
 const redoButton=btn('やり直す',()=>{if(model.redo()){messageSet('操作をやり直しました。');persist();render();}},tools,'sdk53-tool');
 const hintButton=btn('ヒントを使う',()=>{if(model.hint()){messageSet('ヒントを1回使用しました。残り '+(3-model.hints)+' 回。');persist();render();}},tools,'sdk53-tool');
 const numberButtons=[];
 for(let d=1;d<=9;d++){const b=btn(String(d),()=>{if(model.enterDigit(d)){ctx.sound('select');persist();render();}},pad,'sdk53-number');numberButtons.push([d,b]);}
 const newButton=btn('新しい問題',()=>newPuzzle(),tools,'sdk53-new');
 const help=el('p','数字1〜9で入力。矢印で移動、Nで鉛筆、Backspaceで消去、Ctrl+Zで戻す。','sdk53-help');
 root.append(top,board,tools,pad,message,help);tools.append(notesButton,autoButton,eraseButton,undoButton,redoButton,hintButton,newButton);stage.append(root);
 function newPuzzle(){
  if(model.status==='play'||model.remaining<81){if(typeof confirm==='function'&&!confirm('現在の問題を終了して新しい問題を作りますか？'))return;}
  model=createSudoku({difficulty},Math.random);completed=false;messageSet('新しい問題を用意しました。');persist();render();
 }
 function actDigit(d){if(model.enterDigit(d)){ctx.sound('select');persist();render();}}
 function actErase(){if(model.erase()){persist();render();}}
 listen(document,'keydown',e=>{
  if(e.altKey||e.metaKey||e.target?.closest?.('input,textarea,select,[contenteditable="true"]')||model.status==='won')return;
  let handled=true;
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){if(e.shiftKey)model.redo();else model.undo();}
  else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='y')model.redo();
  else if(/^[1-9]$/.test(e.key))actDigit(Number(e.key));
  else if(e.key==='Backspace'||e.key==='Delete')actErase();
  else if(e.key==='ArrowUp')model.moveSelection(-1,0);
  else if(e.key==='ArrowDown')model.moveSelection(1,0);
  else if(e.key==='ArrowLeft')model.moveSelection(0,-1);
  else if(e.key==='ArrowRight')model.moveSelection(0,1);
  else if(e.key.toLowerCase()==='n')model.setNotesMode();
  else if(e.key.toLowerCase()==='h'){if(model.hint())persist();}
  else handled=false;
  if(handled){e.preventDefault();render();}
 });
 listen(document,'visibilitychange',()=>{if(document.hidden&&model.status==='play'&&!model.paused){model.paused=true;messageSet('画面を離れたため一時停止しました。');persist();render();}});
 restart(()=>{if(model.status==='play'||model.remaining<81){if(typeof confirm==='function'&&!confirm('この問題を最初からやり直しますか？'))return;}model.reset();completed=false;messageSet('同じ問題を最初から開始します。');persist();render();});
 let lastTick=Date.now();
 const timer=setInterval(()=>{
  const now=Date.now(),dt=Math.max(0,Math.min(1,(now-lastTick)/1000));lastTick=now;
  if(model.step(dt)){render();if(Math.floor(model.elapsed)%5===0&&Math.floor(model.elapsed)!==lastSavedSecond){lastSavedSecond=Math.floor(model.elapsed);persist();}}
 },500);
 clean.push(()=>clearInterval(timer));
 if(model.resumed){messageSet(model.paused?'保存した途中データを復元しました。再開を押してください。':'保存した途中データを復元しました。');}
 else messageSet('数字を入れると計測が始まります。');
 if(model.status==='play'&&!model.paused)messageSet('続きから再開中。');
 render();return model;
}
const api={createSudoku,generatePuzzle,countSolutions,validPartial,makeSolution,mount,DIFFICULTIES};
if(typeof module==='object'&&module.exports)module.exports=api;else root.OfflineSudoku53=api;
})(typeof globalThis==='undefined'?this:globalThis);
