const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),T=require('../map-transit433.js'),W=require('../map-route396.js');
const C=require('../map-rail-codec.js'),S=require('../map-station-codec.js');
test('actual national topology routes between stations on the same line and with transfers',()=>{
 const rows=S.decode(require('../map-stations-data.js')),rails=[];C.visit(Array.from({length:8},(_,i)=>require('../'+C.path(i))),r=>rails.push(...r));const g=T.build(rows,rails);
 assert.equal(g.connected,rows.length);
 const id=(n,l)=>rows.findIndex(r=>r.name===n&&r.line.includes(l));
 const direct=T.route(g,id('東京','東海道新幹線'),id('名古屋','東海道新幹線'));
 assert.equal(direct.transfers,0);assert.ok(direct.distance>300000&&direct.distance<380000);assert.equal(direct.legs[0].to,'名古屋');
 const change=T.route(g,id('東京','東海道新幹線'),id('岐阜','東海道線'));
 assert.ok(change.transfers>=1);assert.ok(change.legs.some(l=>l.kind==='rail'&&l.to==='岐阜'));assert.throws(()=>T.route(g,-1,1));
});
test('disjoint railway sections do not become guessed links; same-name distant stations do not transfer',()=>{
 const r=(name,lng,lat,line='A')=>({name,lng,lat,line,operator:'Rail',type:1});
 const g=T.build([r('同名',139,35),r('東',139.01,35),r('同名',140,36,'B'),r('西',140.01,36,'B')],[{line:'A',operator:'Rail',type:1,coordinates:[[139,35],[139.01,35]]},{line:'B',operator:'Rail',type:1,coordinates:[[140,36],[140.01,36]]}]);
 assert.throws(()=>T.route(g,0,2));assert.ok(T.route(g,0,1).distance>0);
});
test('road guide uses real stored geometry and detects route deviation',()=>{
 const points=[[139,35],[139,35.001],[139.001,35.001]];
 assert.match(W.guide(points,[139,35],T.meters).message,/右/);assert.match(W.guide(points,[140,35],T.meters).message,/離れ/);assert.match(W.guide(points,points.at(-1),T.meters).message,/到着/);
 const h=fs.readFileSync(require.resolve('../map39.html'),'utf8'),j=fs.readFileSync(require.resolve('../map39.js'),'utf8');assert.match(h,/id="route" disabled/);assert.match(j,/if\(!routeCoverage433\(\)\)throw/);
});
