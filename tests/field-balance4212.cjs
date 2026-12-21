'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const s=fs.readFileSync(path.join(__dirname,'..','game.html'),'utf8');
const i=s.indexOf('const FT37_CATALOG='),j=s.indexOf(' function ft37OccupiedZone(',i);
const {FT37_CATALOG,ft37Pick}=new Function(s.slice(i,j)+';return {FT37_CATALOG,ft37Pick}')();
test('six distinct activities, no repeats throughout one match, no forced fever',()=>{
 assert.deepEqual(FT37_CATALOG.map(q=>q.id),[0,2,3,14,26,27]);assert.equal(new Set(FT37_CATALOG.map(q=>q.activity)).size,6);
 let seed=123456;const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 for(let i=0;i<10000;i++){const used=[];let previous=-1;for(let j=0;j<6;j++){const id=ft37Pick(100,previous,used,true,rnd);assert.ok(!used.includes(id));assert.notEqual(id,previous);used.push(id);previous=id;}assert.equal(ft37Pick(100,previous,used,true,rnd),null);assert.notEqual(ft37Pick(100,14,[],false,rnd),14);}
 assert.equal(ft37Pick(29,-1,[],true,rnd),null);assert.ok([0,3].includes(ft37Pick(30,-1,[],true,rnd)));
 assert.ok(!s.includes('ftEvent(f.time<40?10:ftNextEvent())'));assert.ok(s.includes('ft.eventTime>0||!FT37_IDS.has(i)'));assert.ok(s.includes('const FT06_CAP={items:24,boxes:12,pads:6}'));
});
test('gold target flees rather than attacking and balance constants are applied',()=>{
 const i=s.indexOf(' function ft37GoldStep('),j=s.indexOf(' const ft37EnemyBase=',i);
 const gold=new Function('SC444','const ft436Active={combatModel444:{cells:new Uint8Array(200000)},bridges:[]},FT433_W=830,FT433_H=352,FT433_L=65,FT433_T=158,ft458Grid=()=>3;'+s.slice(s.indexOf('function ft433World('),s.indexOf('function ft433View('))+s.slice(s.indexOf('function ft458World('),s.indexOf('function ft458Local('))+'const TAU=Math.PI*2,clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),ft34Locked=()=>false,ft34Speed=()=>1;const segmentDist=()=>Infinity;'+s.slice(i,j)+';return ft37GoldStep')(require('../starcore-combat-model444.js'));
 const e={hp:10,x:480,y:335,born:0},z={id:4,obs:[]},a={id:0,zone:4,x:420,y:335};const before=Math.hypot(e.x-a.x,e.y-a.y);gold(e,z,[a],.1);assert.ok(Math.hypot(e.x-a.x,e.y-a.y)>before);assert.equal(e.phase,'idle');
 assert.ok(s.includes('cracker?.80:2.10'));assert.ok(s.includes('Math.max(0,8-stolen)'));assert.ok(s.includes('Math.ceil(a.levels[key]*.40)'));
});
