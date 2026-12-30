const {test}=require('node:test'),assert=require('node:assert/strict');
const G=require('../map-gtfs434.js'),O=require('../map-transit-optimizer437.js');
const day='2026-12-24';
const base={
 stops:'stop_id,stop_name,stop_lat,stop_lon\nA,出発,35,139\nB,中継,35,139.003\nC,空港,35,139.006\nD,到着,35,139.009\nE,駅,35,139.012\n',
 routes:'route_id,route_type,route_long_name\nr,2,鉄道\nb,3,バス\nf,4,船\na,1100,航空\ns,2,別鉄道\n',
 trips:'route_id,service_id,trip_id\nr,s,R\nb,s,B\nf,s,F\na,s,A\ns,s,SLOW\n',
 stop_times:'trip_id,arrival_time,departure_time,stop_id,stop_sequence,pickup_type,drop_off_type\nR,08:00:00,08:00:00,A,1,0,0\nR,08:10:00,08:10:00,B,2,0,0\nB,08:13:00,08:13:00,B,1,0,0\nB,08:30:00,08:30:00,C,2,0,0\nF,08:35:00,08:35:00,C,1,0,0\nF,08:45:00,08:45:00,E,2,0,0\nA,08:48:00,08:48:00,E,1,0,0\nA,09:00:00,09:00:00,D,2,0,0\nSLOW,08:01:00,08:01:00,A,1,0,0\nSLOW,12:00:00,12:00:00,D,2,0,0\n',
 calendar:'service_id,monday,tuesday,wednesday,thursday,friday,saturday,sunday,start_date,end_date\ns,1,1,1,1,1,1,1,20261201,20261231\n',
 fare_attributes:'fare_id,price,currency_type,transfers\nrail,500,JPY,0\nbus,200,JPY,0\nferry,300,JPY,0\nair,1000,JPY,0\nslow,400,JPY,0\n',
 fare_rules:'fare_id,route_id\nrail,r\nbus,b\nferry,f\nair,a\nslow,s\n'
};
const options={date:day,time:'07:59',horizon:6*3600};
test('station pathways are parsed as directed edges and prevent invented platform shortcuts',()=>{
 const input={stops:'stop_id,stop_name,stop_lat,stop_lon,location_type,parent_station\nS,駅,35,139,1,\nA,1番線,35,139,0,S\nB,2番線,35,139.001,0,S\n',
  routes:base.routes,trips:'route_id,service_id,trip_id\nr,s,X\n',
  stop_times:'trip_id,arrival_time,departure_time,stop_id,stop_sequence\nX,08:00:00,08:00:00,A,1\nX,08:05:00,08:05:00,B,2\n',
  calendar:base.calendar,
  pathways:'pathway_id,from_stop_id,to_stop_id,pathway_mode,is_bidirectional,length,traversal_time\np,A,B,1,0,40,45\n'};
 const parsed=G.parse(input),g=G.model([parsed]);
 assert.equal(parsed.pathways.length,1);
 const ab=g.foot(1).find(e=>e.to===2),ba=g.foot(2).find(e=>e.to===1);
 assert.equal(ab.kind,'pathway');assert.equal(ab.sec,45);assert.equal(ba,undefined);
});
test('pathway duration is estimated from length only when explicit traversal time is absent',()=>{
 const input={stops:'stop_id,stop_name,stop_lat,stop_lon,location_type,parent_station\nS,駅,35,139,1,\nA,1番線,35,139,0,S\nB,2番線,35,139.001,0,S\n',
  routes:base.routes,trips:'route_id,service_id,trip_id\nr,s,X\n',
  stop_times:'trip_id,arrival_time,departure_time,stop_id,stop_sequence\nX,08:00:00,08:00:00,A,1\nX,08:05:00,08:05:00,B,2\n',
  calendar:base.calendar,pathways:'pathway_id,from_stop_id,to_stop_id,pathway_mode,is_bidirectional,length,traversal_time\np,A,B,2,0,40,\n'};
 const g=G.model([G.parse(input)]),edge=g.foot(1).find(e=>e.to===2);
 assert.equal(edge.kind,'pathway');assert.equal(edge.estimated,true);assert.equal(edge.sec,62);
});
test('pathway with neither length nor traversal time is not assigned fabricated travel time',()=>{
 const input={stops:'stop_id,stop_name,stop_lat,stop_lon,location_type,parent_station\nS,駅,35,139,1,\nA,1番線,35,139,0,S\nB,2番線,35,139.001,0,S\n',
  routes:base.routes,trips:'route_id,service_id,trip_id\nr,s,X\n',
  stop_times:'trip_id,arrival_time,departure_time,stop_id,stop_sequence\nX,08:00:00,08:00:00,A,1\nX,08:05:00,08:05:00,B,2\n',
  calendar:base.calendar,pathways:'pathway_id,from_stop_id,to_stop_id,pathway_mode,is_bidirectional,length,traversal_time\np,A,B,5,0,,\n'};
 const g=G.model([G.parse(input)]);assert.equal(g.foot(1).some(e=>e.to===2),false);
});
test('candidate comparison returns real early, easy and cheap routes with transparent badges',()=>{
 const g=G.model([G.parse(base)]);
 const r=O.search(g,0,3,{...options,priority:'easy'});
 assert.ok(r.routes.length>=2);
 assert.ok(r.routes.some(x=>x.badges.includes('早')));
 assert.ok(r.routes.some(x=>x.badges.includes('楽')));
 assert.ok(r.routes.some(x=>x.badges.includes('安')));
 assert.equal(r.arrival,9*3600,'comfort ranking must not accept a three-hour detour just to avoid transfers');
 const cheap=O.search(g,0,3,{...options,priority:'cheap'});
 assert.equal(cheap.fare,400);
 assert.equal(cheap.legs[0].name,'別鉄道');
 const noFare=G.model([G.parse({...base,fare_attributes:'',fare_rules:''})]);
 assert.throws(()=>O.search(noFare,0,3,{...options,priority:'cheap'}),/運賃が確認/);
 const early=O.search(g,0,3,{...options,priority:'fast'});
 assert.equal(early.arrival,9*3600);
});
test('walk speed changes route time and maximum walking distance excludes long connections',()=>{
 const make=()=>({stops:[{},{}],trips:[],skipped:0,foot:()=>[{to:1,kind:'walk',distance:300,sec:999}]});
 const slow=O.search(make(),0,1,{...options,walkSpeed:'slow',maxWalk:500});
 const fast=O.search(make(),0,1,{...options,walkSpeed:'brisk',maxWalk:500});
 assert.ok(slow.arrival>fast.arrival);
 assert.throws(()=>O.search(make(),0,1,{...options,walkSpeed:'normal',maxWalk:200}),/接続する便/);
});
