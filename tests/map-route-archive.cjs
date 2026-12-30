'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const A=require('../map-route-archive.js'),W=require('../map-route396.js'),T=require('../map-transit433.js');
const dist=T.meters,z=13,x=7275,y=3228,extent=4096;
const f=(paths,props={},layer='streets')=>({layer,type:2,extent,paths,props:{kind:'residential',...props}});
const at=(u,v)=>A.lonlat(x+u/extent,y+v/extent,z);
test('saved tiles form a local road graph across a tile boundary, with no fetch',async()=>{
 const a=at(3900,1000),b=at(4300,1000),mock={name:'saved compact map',archive:{h:{min:0,max:z,bounds:[130,25,150,45]},tile:async(zz,xx,yy)=>{assert.equal(zz,z);if(yy!==y)return null;if(xx===x)return [f([[[3800,1000],[4200,1000]]])];if(xx===x+1)return [f([[[-100,1000],[300,1000]]])];return null}}};
 const result=await A.search([mock],a,b,{dist,route:W.route});assert.ok(result.approximate);assert.equal(result.zoom,13);assert.ok(result.distance>100&&result.distance<1000);assert.ok(result.snapStart<1&&result.snapEnd<1);
});
test('crossing lines without shared nodes and grade-separated roads are not connected',()=>{
 const g=A.builder(dist);g.addTile(z,x,y,[f([[[100,100],[300,100]]]),f([[[200,0],[200,200]]]),f([[[300,100],[400,100]]],{bridge:true})]);
 assert.throws(()=>W.route(at(110,100),at(200,190),g.graph,dist));
 assert.throws(()=>W.route(at(110,100),at(390,100),g.graph,dist));
});
test('excludes known denied roads, rail, motorway and nonlines, preserves foot direction',()=>{
 for(const p of [{kind:'motorway'},{kind:'trunk'},{foot:'no'},{access:'private'},{rail:true},{kind:'minor',kind_detail:'motorway'},{kind:'cycleway'}])assert.equal(A.road(f([[[0,0],[1,1]]],p)),false);
 const g=A.builder(dist);g.addTile(z,x,y,[f([[[100,100],[900,100]]],{'oneway:foot':'yes'})]);
 assert.ok(W.route(at(120,100),at(880,100),g.graph,dist).distance>0);
 assert.throws(()=>W.route(at(880,100),at(120,100),g.graph,dist));
});
test('missing and coarse maps cannot fabricate routes; cancellation stops reads',async()=>{
 const a=at(100,100),b=at(900,100);await assert.rejects(A.search([],a,b,{dist,route:W.route}),/保存/);
 let called=0;const mock={name:'map',archive:{h:{min:0,max:12,bounds:[130,25,150,45]},tile:async()=>{called++;return []}}};
 await assert.rejects(A.search([mock],a,b,{dist,route:W.route}),/縮尺/);assert.equal(called,0);
 mock.archive.h.max=13;await assert.rejects(A.search([mock],a,b,{dist,route:W.route,cancel:()=>true}),/中断/);assert.equal(called,0);
});
test('station group route can board the correct line without an artificial initial transfer',()=>{
 const s=(name,lng,line)=>({name,lng,lat:35,line,operator:'R',type:1});
 const rows=[s('始発',139,'A'),s('始発',139,'B'),s('終点',139.02,'B'),s('始発',140,'A')];
 const rails=[{line:'A',operator:'R',type:1,coordinates:[[139,35],[139.01,35]]},{line:'B',operator:'R',type:1,coordinates:[[139,35],[139.02,35]]}];
 const g=T.build(rows,rails),groups=T.stationGroups(rows,[0,1,3]);assert.equal(groups.length,2);assert.deepEqual(groups[0].ids,[0,1]);
 const r=T.routeAny(g,groups[0].ids,[2]);assert.equal(r.from,1);assert.equal(r.transfers,0);assert.equal(r.legs[0].to,'終点');
});
test('actual bundled Asakusa vector archive can be routed locally',async()=>{
 const fs=require('node:fs'),vm=require('node:vm'),D=require('../map-detail393.js');global.pako=require('../map-inflate393.js');
 const sandbox={window:{}};vm.runInNewContext(fs.readFileSync(require.resolve('../map-pilot-tokyo.js'),'utf8'),sandbox);
 const p=sandbox.window.OFFLINE_PILOT_DATA[0],archive=await new D.Archive(new Blob([Buffer.from(p.base64,'base64')])).init();
 const r=await A.search([{name:p.name,archive}],[139.791,35.708],[139.794,35.709],{dist,route:W.route});
 assert.ok(r.distance>300&&r.distance<800);assert.ok(r.points.length>=8);assert.ok(r.snapStart<10&&r.snapEnd<10);
});
