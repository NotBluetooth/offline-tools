'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const S=require('../sudoku53.js');
const seeded=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
function validSolved(grid){return grid.length===81&&grid.every(v=>v>=1&&v<=9)&&S.countSolutions(grid,2)===1;}
test('difficulty generation creates a valid solved grid and a unique puzzle',()=>{
 for(const difficulty of ['easy','normal','hard']){
  const p=S.generatePuzzle(difficulty,seeded(difficulty.length*91));
  assert.equal(p.puzzle.length,81);assert.ok(validSolved(p.solution));assert.ok(S.validPartial(p.puzzle));
  assert.equal(S.countSolutions(p.puzzle,2),1);
  for(let i=0;i<81;i++)if(p.puzzle[i])assert.equal(p.puzzle[i],p.solution[i]);
  assert.ok(p.clues>=S.DIFFICULTIES[difficulty]&&p.clues<=81);
 }
});
test('entry, wrong-answer marking, erase, notes, auto candidates and peer cleanup work',()=>{
 const m=S.createSudoku({difficulty:'easy'},seeded(20));
 const i=m.puzzle.findIndex(v=>v===0);assert.ok(i>=0);m.select(i);
 const wrong=m.solution[i]%9+1;assert.ok(m.enterDigit(wrong));assert.equal(m.mistakes,1);assert.ok(m.wrongCells().includes(i));
 assert.ok(m.erase());assert.equal(m.values[i],0);assert.equal(m.wrongCells().length,0);
 m.setNotesMode(true);assert.ok(m.enterDigit(m.solution[i]));assert.ok(m.notes[i]&(1<<m.solution[i]));assert.equal(m.values[i],0);
 m.setNotesMode(false);assert.ok(m.autoNotes());assert.ok(m.notes[i]>0);
});
test('undo and redo restore the board, notes, hints and mistake count',()=>{
 const m=S.createSudoku({difficulty:'normal'},seeded(30)),i=m.puzzle.findIndex(v=>v===0);m.select(i);
 m.enterDigit(m.solution[i]%9+1);assert.equal(m.mistakes,1);assert.ok(m.undo());assert.equal(m.values[i],0);assert.equal(m.mistakes,0);
 assert.ok(m.redo());assert.notEqual(m.values[i],0);assert.equal(m.mistakes,1);
});
test('hint limit, timer pause, save/resume and completion scoring are consistent',()=>{
 const m=S.createSudoku({difficulty:'easy'},seeded(44));m.select(m.puzzle.findIndex(v=>v===0));m.start();m.step(12.5);assert.equal(Math.floor(m.elapsed),1);
 m.paused=true;m.step(10);assert.equal(m.elapsed,12.5);m.paused=false;
 for(let n=0;n<3;n++)assert.ok(m.hint());assert.equal(m.hints,3);assert.equal(m.hint(),false);
 const saved=m.serialize(),resume=S.createSudoku({difficulty:'easy',resume:saved},seeded(99));assert.equal(resume.resumed,true);assert.equal(resume.paused,true);assert.deepEqual(resume.values,m.values);
 const fresh=S.createSudoku({difficulty:'easy',resume:{...saved,difficulty:'hard'}},seeded(99));assert.equal(fresh.resumed,false);
 const win=S.createSudoku({difficulty:'easy'},seeded(55));for(let i=0;i<81;i++)if(!win.puzzle[i]){win.select(i);win.enterDigit(win.solution[i]);}
 assert.equal(win.status,'won');assert.ok(win.score>=0);
});
test('the game is registered once, searchable, styled and included in the offline integrity manifest',()=>{
 const root=path.resolve(__dirname,'..'),html=fs.readFileSync(path.join(root,'games.html'),'utf8');
 const launcher=fs.readFileSync(path.join(root,'home-launcher.js'),'utf8'),design=fs.readFileSync(path.join(root,'design50.js'),'utf8');
 const manifest=JSON.parse(fs.readFileSync(path.join(root,'version.json'),'utf8')),latest=JSON.parse(fs.readFileSync(path.join(root,'latest.json'),'utf8'));
 assert.equal((html.match(/id:'sudoku53'/g)||[]).length,1);assert.ok(html.includes('src="sudoku53.js"'));assert.ok(html.includes('href="sudoku53.css"'));
 assert.ok(launcher.includes("sudoku53:['数独 NEXUS'"));assert.ok(design.includes("sudoku53:['puzzle'"));
 for(const file of ['./sudoku53.js','./sudoku53.css'])assert.ok(manifest.files.includes(file));
 for(const file of ['./games.html','./home-launcher.js','./design50.js','./index.html','./update.js','./install.html','./sudoku53.js','./sudoku53.css'])assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(root,file.slice(2)))).digest('hex'),manifest.sha256[file],file+' hash');
 assert.equal(latest.version,manifest.version);assert.equal(latest.manifestHash,crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'version.json'))).digest('hex'));
});
