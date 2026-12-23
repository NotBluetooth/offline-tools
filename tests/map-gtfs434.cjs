const {test}=require('node:test'),assert=require('node:assert/strict'),G=require('../map-gtfs434.js'),zlib=require('node:zlib');
const files={
 stops:'stop_id,stop_name,stop_lat,stop_lon\nA,出発,35,139\nB,港,35,139.003\nC,空港,35,139.006\nD,到着,35,139.009\nE,駅,35,139.012\n',
 routes:'route_id,route_type,route_long_name\nr,2,鉄道\nb,3,バス\nf,4,船\na,1100,航空\n',
 trips:'route_id,service_id,trip_id\nr,s,R\nb,s,B\nf,s,F\na,s,A\nr,s,SLOW\n',
 stop_times:'trip_id,arrival_time,departure_time,stop_id,stop_sequence,pickup_type,drop_off_type\nR,08:00:00,08:00:00,A,1,0,0\nR,08:10:00,08:10:00,B,2,0,0\nB,08:13:00,08:13:00,B,1,0,0\nB,08:30:00,08:30:00,C,2,0,0\nF,08:35:00,08:35:00,C,1,0,0\nF,08:45:00,08:45:00,E,2,0,0\nA,08:48:00,08:48:00,E,1,0,0\nA,09:00:00,09:00:00,D,2,0,0\nSLOW,08:01:00,08:01:00,A,1,0,0\nSLOW,12:00:00,12:00:00,D,2,0,0\n',
 calendar:'service_id,monday,tuesday,wednesday,thursday,friday,saturday,sunday,start_date,end_date\ns,1,1,1,1,1,1,1,20261201,20261231\n',
 calendar_dates:'service_id,date,exception_type\ns,20261225,2\n'
};
const opt={date:'2026-12-24',time:'07:59',horizon:6*3600};
test('rail, bus, ferry, air are optimized together; minimum boardings and mode restrictions',()=>{
 const g=G.model([G.parse(files)]),res=G.search(g,0,3,opt);
 assert.equal(res.arrival,9*3600);assert.deepEqual(res.legs.map(x=>x.mode),['rail','bus','ferry','air']);
 assert.equal(G.search(g,0,3,{...opt,priority:'fewest'}).arrival,12*3600);
 assert.equal(G.search(g,0,3,{...opt,modes:['rail','bus','ferry']}).arrival,12*3600);
 assert.throws(()=>G.search(g,0,3,{...opt,date:'2026-12-25'}),/接続する便/);
 assert.throws(()=>G.search(g,0,3,{...opt,date:'2026-12-32'}));
});
test('overnight services, pickup/dropoff and through rides',()=>{
 const f={...files,trips:'route_id,service_id,trip_id\nr,s,X\n',stop_times:'trip_id,arrival_time,departure_time,stop_id,stop_sequence,pickup_type,drop_off_type\nX,24:05:00,24:05:00,A,1,0,0\nX,24:10:00,24:10:00,B,2,1,1\nX,24:15:00,24:15:00,D,3,0,0\n'};
 const g=G.model([G.parse(f)]);
 const r=G.search(g,0,3,{date:'2026-12-25',time:'00:00'});assert.equal(r.arrival,900);assert.equal(r.legs.length,1);assert.equal(r.boardings,1);
 assert.throws(()=>G.search(g,1,3,{date:'2026-12-25',time:'00:00'}));assert.throws(()=>G.search(g,0,1,{date:'2026-12-25',time:'00:00'}));
});
test('cross-feed walking requires actual road path; map endpoints and pure walking',()=>{
 const a=G.parse({...files,trips:'route_id,service_id,trip_id\nr,s,R\n',stop_times:files.stop_times.split('\n').filter((x,i)=>i===0||x.startsWith('R,')).join('\n')});
 const b=G.parse({...files,trips:'route_id,service_id,trip_id\nb,s,B\n',stop_times:files.stop_times.split('\n').filter((x,i)=>i===0||x.startsWith('B,')).join('\n')});
 assert.throws(()=>G.search(G.model([a,b]),0,7,opt));
 const walk=(a,b)=>a[0]===b[0]?{distance:0}:null,g=G.model([a,b],{walk});const r=G.search(g,0,7,opt);assert.equal(r.arrival,8*3600+30*60);assert.ok(r.legs.some(l=>l.kind==='walk'));
 const access=G.model([G.parse(files)],{walk,access:{from:[139,35],to:[139.009,35]}});assert.equal(G.search(access,access.from,access.to,opt).arrival,9*3600+1); // arrival includes the final walk, not the onward boarding buffer
});
test('explicit frequency only; no fabricated departure for non-exact frequency',()=>{
 const f={...files,trips:'route_id,service_id,trip_id\nr,s,R\n',stop_times:files.stop_times.split('\n').filter((x,i)=>i===0||x.startsWith('R,')).join('\n'),frequencies:'trip_id,start_time,end_time,headway_secs,exact_times\nR,09:00:00,10:00:00,600,1\n'};
 const r=G.search(G.model([G.parse(f)]),0,1,{...opt,time:'09:01'});assert.equal(r.arrival,9*3600+20*60);
 f.frequencies=f.frequencies.replace(',1\n',',0\n');assert.throws(()=>G.search(G.model([G.parse(f)]),0,1,opt));
});
test('ZIP reader, CRC validation, CSV embedded quotes',()=>{
 const raw=Buffer.from(files.stops),packed=zlib.deflateRawSync(raw),name=Buffer.from('stops.txt'),h=Buffer.alloc(30),c=Buffer.alloc(46),e=Buffer.alloc(22),crc=G.crc32(raw);
 h.writeUInt32LE(0x04034b50);h.writeUInt16LE(8,8);h.writeUInt32LE(crc,14);h.writeUInt32LE(packed.length,18);h.writeUInt32LE(raw.length,22);h.writeUInt16LE(name.length,26);
 c.writeUInt32LE(0x02014b50);c.writeUInt16LE(8,10);c.writeUInt32LE(crc,16);c.writeUInt32LE(packed.length,20);c.writeUInt32LE(raw.length,24);c.writeUInt16LE(name.length,28);
 e.writeUInt32LE(0x06054b50);e.writeUInt16LE(1,8);e.writeUInt16LE(1,10);e.writeUInt32LE(c.length+name.length,12);e.writeUInt32LE(h.length+name.length+packed.length,16);
 const bytes=Buffer.concat([h,name,packed,c,name,e]);assert.equal(G.zip(bytes,(b,n)=>zlib.inflateRawSync(b,{maxOutputLength:n})).stops,files.stops);
 assert.throws(()=>G.zip(bytes,()=>Buffer.alloc(raw.length)),/CRC/);assert.deepEqual(G.csv('a,b\r\n"x,y","z""z"\r\n'),[{a:'x,y',b:'z"z'}]);
});
