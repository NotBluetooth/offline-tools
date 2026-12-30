/* Local GTFS Schedule reader and timetable router. No service is inferred from map geometry. */
(function(root){
'use strict';
const F=typeof module!=='undefined'?require('./map-transit-fares435.js'):root.OFFLINE_TRANSIT_FARES435,R=typeof module!=='undefined'?require('./map-transit-rt435.js'):root.OFFLINE_TRANSIT_RT435;
const DAY=86400,MAX=96*1024*1024,required=['stops','routes','trips','stop_times'],allowed=new Set([...required,'calendar','calendar_dates','transfers','frequencies','agency','feed_info','pathways','levels',...F.names]);
function csv(text){
 const rows=[];let row=[],v='',quoted=false;text=text.replace(/^\uFEFF/,'');
 for(let i=0;i<=text.length;i++){const c=text[i]??'\n';if(quoted){if(c==='"'){if(text[i+1]==='"'){v+='"';i++;}else quoted=false;}else v+=c;continue;}
 if(c==='"'&&!v){quoted=true;continue;}if(c===','||c==='\n'||c==='\r'){row.push(v);v='';if(c!==','){if(row.some(Boolean))rows.push(row);row=[];if(c==='\r'&&text[i+1]==='\n')i++;}}else v+=c;}
 if(quoted)throw Error('CSVの引用符が閉じていません');const header=rows.shift()||[];if(!header.length||new Set(header).size!==header.length)throw Error('CSVヘッダー不正');
 return rows.map(r=>{if(r.length!==header.length)throw Error('CSV列数不一致');return Object.fromEntries(header.map((k,i)=>[k,r[i]]))});
}
function zip(bytes,inflate){
 const a=bytes instanceof Uint8Array?bytes:new Uint8Array(bytes),d=new DataView(a.buffer,a.byteOffset,a.byteLength),u16=i=>d.getUint16(i,true),u32=i=>d.getUint32(i,true);
 if(a.length>MAX||a.length<22)throw Error('ZIPは96MB以下にしてください');let end=-1;
 for(let i=a.length-22;i>=Math.max(0,a.length-65557);i--)if(u32(i)===0x06054b50&&i+22+u16(i+20)===a.length){end=i;break;}
 if(end<0||u16(end+4)||u16(end+6)||u16(end+8)!==u16(end+10))throw Error('単一ディスクの通常ZIPのみ対応');
 const count=u16(end+10),start=u32(end+16),size=u32(end+12);if(count>1000||start+size>end)throw Error('ZIP目録不正');
 let p=start,total=0;const files={};for(let i=0;i<count;i++){
 if(p+46>start+size||u32(p)!==0x02014b50)throw Error('ZIP目録不正');const method=u16(p+10),flags=u16(p+8),crc=u32(p+16),packed=u32(p+20),raw=u32(p+24),n=u16(p+28),extra=u16(p+30),comment=u16(p+32),off=u32(p+42);
 if(p+46+n+extra+comment>start+size)throw Error('ZIP目録範囲不正');const path=new TextDecoder().decode(a.subarray(p+46,p+46+n)),name=path.split('/').pop().replace(/\.txt$/,'');p+=46+n+extra+comment;
 if(!path.endsWith('.txt')||!allowed.has(name))continue;
 if(Object.hasOwn(files,name)||flags&1||![0,8].includes(method)||raw>MAX||total+raw>MAX||off+30>start||u32(off)!==0x04034b50)throw Error('ZIP内ファイル不正または展開上限超過');
 const begin=off+30+u16(off+26)+u16(off+28);if(begin+packed>start||method===0&&packed!==raw)throw Error('ZIPデータ範囲不正');
 const data=method===0?a.subarray(begin,begin+packed):inflate(a.subarray(begin,begin+packed),raw);
 if(data.length!==raw||crc32(data)!==crc)throw Error('ZIPのCRC・サイズが一致しません');total+=raw;files[name]=new TextDecoder('utf-8',{fatal:true}).decode(data);
 }return files;
}
let crcTable;function crc32(a){crcTable??=Array.from({length:256},(_,i)=>{let c=i;for(let j=0;j<8;j++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0});let c=0xffffffff;for(const x of a)c=crcTable[(c^x)&255]^(c>>>8);return (c^0xffffffff)>>>0;}
function inflateBounded(bytes,expected){const pako=root?.pako;if(!pako)throw Error('ZIP展開機能がありません');const inf=new pako.Inflate({raw:true,chunkSize:65536});let size=0;const out=new Uint8Array(expected);inf.onData=c=>{if(size+c.length>expected)throw Error('ZIP展開上限超過');out.set(c,size);size+=c.length};inf.push(bytes,true);if(inf.err||size!==expected)throw Error('ZIP展開失敗');return out;}
function clock(s){if(!/^\d{1,3}:\d{2}:\d{2}$/.test(s||''))return NaN;const [h,m,z]=s.split(':').map(Number);return m<60&&z<60&&h<72?h*3600+m*60+z:NaN;}
function mode(t){if(t===''||t==null)return 'other';t=Number(t);if(t===0||t===900||t>=901&&t<=906)return 'tram';if(t===1||t>=400&&t<700)return 'metro';if(t===2||t===12||t>=100&&t<200||t>=300&&t<400)return 'rail';if(t===3||t===11||t>=200&&t<300||t>=700&&t<900)return 'bus';if(t===4||t>=1000&&t<1100||t===1200)return 'ferry';if(t>=1100&&t<1200)return 'air';if([5,6,7].includes(t)||t>=1300&&t<1500)return 'cable';if(t>=1500&&t<1600)return 'taxi';return 'other';}
function unique(rows,key){const m=new Map();for(const r of rows){if(!r[key]||m.has(r[key]))throw Error(key+' が欠落または重複');m.set(r[key],r);}return m;}
function parse(files){
 for(const n of required)if(!files[n])throw Error(n+'.txt がありません');const t={};for(const n of allowed)t[n]=files[n]?csv(files[n]):[];
 const stops=unique(t.stops,'stop_id'),routes=unique(t.routes,'route_id'),trips=unique(t.trips,'trip_id'),calendar=unique(t.calendar,'service_id'),exceptions=new Map();
 if(t.agency.some(a=>a.agency_timezone&&a.agency_timezone!=='Asia/Tokyo'))throw Error('日本時間のGTFSのみ対応');
 for(const r of t.calendar_dates)exceptions.set(r.service_id+'|'+r.date,r.exception_type);
 for(const s of stops.values()){s.lat=Number(s.stop_lat);s.lng=Number(s.stop_lon);if(!s.stop_lat||!s.stop_lon||!Number.isFinite(s.lat)||!Number.isFinite(s.lng)||Math.abs(s.lat)>90||Math.abs(s.lng)>180)throw Error('停留所座標不正');}
 const times=new Map();for(const r of t.stop_times){if(!trips.has(r.trip_id)||!stops.has(r.stop_id))throw Error('stop_timesの参照不正');if(!times.has(r.trip_id))times.set(r.trip_id,[]);times.get(r.trip_id).push(r);}
 const frequencyByTrip=new Map(),exceptionServices=new Set(t.calendar_dates.map(x=>x.service_id));for(const f of t.frequencies){if(!frequencyByTrip.has(f.trip_id))frequencyByTrip.set(f.trip_id,[]);frequencyByTrip.get(f.trip_id).push(f);}let skipped=0;const services=[];
 for(const [id,trip] of trips){const r=routes.get(trip.route_id);if(!r)throw Error('tripの路線参照不正');const ts=(times.get(id)||[]).sort((a,b)=>Number(a.stop_sequence)-Number(b.stop_sequence)).map(s=>({stop:s.stop_id,rawStop:s.stop_id,sequence:Number(s.stop_sequence),arr:clock(s.arrival_time),dep:clock(s.departure_time),pickup:!s.pickup_type||s.pickup_type==='0',drop:!s.drop_off_type||s.drop_off_type==='0'}));
 if(ts.length<2||ts.some((s,i)=>!Number.isFinite(s.arr)||!Number.isFinite(s.dep)||s.arr>s.dep||i&&s.arr<ts[i-1].dep)||!calendar.has(trip.service_id)&&!exceptionServices.has(trip.service_id)){skipped++;continue;}
 services.push({id,routeId:r.route_id,agencyId:r.agency_id||t.agency[0]?.agency_id||'',networkId:r.network_id||'',sid:trip.service_id,name:r.route_long_name||r.route_short_name||r.route_id,headsign:trip.trip_headsign||'',mode:mode(r.route_type),times:ts,frequencies:frequencyByTrip.get(id)||[]});
 }
 if(!services.length)throw Error('時刻表付きの有効な便がありません');
 const label=t.agency.map(a=>a.agency_name).filter(Boolean).join('・')||'交通データ';
 return {label,stops:[...stops.values()],services,calendar:[...calendar.values()],exceptions:[...exceptions],transfers:t.transfers,pathways:t.pathways,levels:t.levels,fares:F.fareData(t),skipped};
}
function dateKey(d){return d.toISOString().slice(0,10).replace(/-/g,'');}
function active(cal,exc,id,d){const key=dateKey(d),ex=exc.get(id+'|'+key);if(ex)return ex==='1';const r=cal.get(id);return !!r&&r.start_date<=key&&key<=r.end_date&&r[['sunday','monday','tuesday','wednesday','thursday','friday','saturday'][d.getUTCDay()]]==='1';}
function model(feeds,{walk=null,maxWalk=500,access=null}={}){
 const stops=[],trips=[],edges=[],byKey=new Map(),groups=new Map(),pathwayStations=new Set(),banned=new Set(),cells=new Map(),walkCache=new Map();let skipped=0;
 for(const [n,f] of feeds.entries()){
 const policy=F.policy(f.fares),rt=R.index(f.rtSnapshot),key=s=>n+'|'+s,cal=new Map(f.calendar.map(x=>[x.service_id,x])),exc=new Map(f.exceptions);skipped+=f.skipped;
 for(const s of f.stops){const id=stops.length;byKey.set(key(s.stop_id),id);stops.push({id,name:s.stop_name||s.stop_id,p:[s.lng,s.lat],feed:n,agency:f.label,loc:s.location_type||'0',parent:s.parent_station||'',rawId:s.stop_id,zone:s.zone_id||''});edges.push([]);}
 for(const s of f.stops){const i=byKey.get(key(s.stop_id)),parent=s.parent_station?byKey.get(key(s.parent_station)):undefined;if(parent!==undefined){if(!groups.has(parent))groups.set(parent,[parent]);groups.get(parent).push(i);}}
 for(const t of f.services)trips.push({...t,cal,exc,times:t.times.map(s=>({...s,stop:byKey.get(key(s.stop))})),key:key(t.id),agency:f.label,policy,feed:n,rt});
 for(const t of f.transfers){const a=byKey.get(key(t.from_stop_id)),b=byKey.get(key(t.to_stop_id));if(a===undefined||b===undefined)continue;
 if(a===b){const sec=Number(t.min_transfer_time||120);stops[a].minTransfer=t.transfer_type==='3'||t.from_trip_id||t.to_trip_id||t.from_route_id||t.to_route_id?Infinity:Math.max(stops[a].minTransfer||120,Number.isFinite(sec)?sec:120);continue;}
 // Trip/route-specific transfer rules cannot be safely generalized.
 if(t.from_trip_id||t.to_trip_id||t.from_route_id||t.to_route_id){banned.add(a+'|'+b);continue;}
 if(t.transfer_type==='3'){banned.add(a+'|'+b);continue;}if(!['','0','1','2'].includes(t.transfer_type||''))continue;const sec=Number(t.min_transfer_time||180);if(Number.isFinite(sec)&&sec>=0)edges[a].push({to:b,sec:Math.max(1,sec),kind:'transfer'});}
 for(const p of f.pathways||[]){
  const a=byKey.get(key(p.from_stop_id)),b=byKey.get(key(p.to_stop_id));if(a===undefined||b===undefined||a===b)continue;
  const mode=Number(p.pathway_mode),length=Number(p.length),time=Number(p.traversal_time);
  if(!Number.isInteger(mode)||mode<1||mode>7)continue;
  const rootId=i=>stops[i].parent||stops[i].rawId;
  // The presence of an explicit station pathway suppresses a synthetic platform shortcut,
  // even when that particular pathway lacks enough data to estimate its duration.
  pathwayStations.add(stops[a].feed+'|'+rootId(a));pathwayStations.add(stops[b].feed+'|'+rootId(b));
  const speed=mode===2||mode===4||mode===5?.65:mode===3?1.4:1.15;
  const sec=Number.isFinite(time)&&time>=0?Math.max(1,Math.ceil(time)):Number.isFinite(length)&&length>=0?Math.max(1,Math.ceil(length/speed)):null;
  if(sec===null)continue;
  const edge={to:b,sec,kind:'pathway',pathwayMode:mode,estimated:!(Number.isFinite(time)&&time>=0),distance:Number.isFinite(length)&&length>=0?length:null,stairCount:Number(p.stair_count)||0,maxSlope:Number(p.max_slope)||0,minWidth:Number(p.min_width)||0};
  edges[a].push(edge);
  if(p.is_bidirectional==='1')edges[b].push({...edge,to:a});
 }
 }
 for(const [parent,g] of groups)if(!pathwayStations.has(stops[parent].feed+'|'+stops[parent].rawId))for(const a of g)for(const b of g)if(a!==b&&!edges[a].some(e=>e.to===b))edges[a].push({to:b,sec:180,kind:'transfer'});
 for(const s of stops){const x=Math.floor(s.p[0]*100),y=Math.floor(s.p[1]*100),k=x+'|'+y;if(!cells.has(k))cells.set(k,[]);cells.get(k).push(s);}
 function foot(a){if(walkCache.has(a))return walkCache.get(a);const s=stops[a],out=edges[a].filter(e=>!banned.has(a+'|'+e.to));if(walk){
 const x=Math.floor(s.p[0]*100),y=Math.floor(s.p[1]*100);
 for(let i=x-2;i<=x+2;i++)for(let j=y-1;j<=y+1;j++)for(const q of cells.get(i+'|'+j)||[]){if(q.id===a||banned.has(a+'|'+q.id)||out.some(e=>e.to===q.id))continue;
 const d=Math.hypot((s.p[0]-q.p[0])*111195*Math.cos(s.p[1]*Math.PI/180),(s.p[1]-q.p[1])*111195);if(d>maxWalk)continue;
 try{const r=walk(s.p,q.p);if(r&&r.distance<=maxWalk)out.push({to:q.id,sec:Math.max(1,Math.ceil(r.distance/1.15))+60,kind:'walk',distance:r.distance});}catch{}
 }}walkCache.set(a,out);return out;}
 // Optional map endpoints use only actual saved pedestrian geometry.
 if(access){
  if(!walk)throw Error('地図地点からの検索には経路用道路データが必要です');
  const n=stops.length,limit=2000,from=n,to=n+1,make=(name,p,id)=>({name,p,id,agency:'徒歩',loc:'0'});
  if(!Array.isArray(access.from)||!Array.isArray(access.to))throw Error('地図で出発地・目的地を選択してください');
  stops.push(make('出発地',access.from,from),make('目的地',access.to,to));
  const direct=(a,b)=>Math.hypot((a[0]-b[0])*111195*Math.cos(a[1]*Math.PI/180),(a[1]-b[1])*111195);
  const connect=(a,b,max)=>{if(direct(stops[a].p,stops[b].p)>max)return null;try{const r=walk(stops[a].p,stops[b].p);if(r&&r.distance<=max)return {to:b,kind:'accessWalk',sec:Math.max(1,Math.ceil(r.distance/1.15)),distance:r.distance};}catch{}return null;};
  const entry=[];for(let i=0;i<n;i++){const e=connect(from,i,limit);if(e)entry.push(e);}const directWalk=connect(from,to,limit);if(directWalk)entry.push(directWalk);
  const cache=new Map();
  return {stops,trips,skipped,from,to,foot(a){if(a===from)return entry;if(a===to)return [];if(!cache.has(a)){const out=foot(a).slice(),e=connect(a,to,limit);if(e)out.push(e);cache.set(a,out);}return cache.get(a);}};
 }
 return {stops,trips,foot,skipped};
}
function connections(g,date,start,horizon,modes){const cs=[];let unsupported=0;const base=new Date(date+'T00:00:00Z');if(!Number.isFinite(+base)||base.toISOString().slice(0,10)!==date)throw Error('出発日不正');
 for(let day=-2;day<=Math.ceil((start+horizon)/DAY);day++){const d=new Date(+base+day*DAY*1000);for(const t of g.trips){if(!modes.has(t.mode)||!active(t.cal,t.exc,t.sid,d))continue;
 let shifts=[0];if(t.frequencies.length){shifts=[];for(const f of t.frequencies){const a=clock(f.start_time),b=clock(f.end_time),h=Number(f.headway_secs);if(f.exact_times!=='1'||!Number.isFinite(a)||!Number.isFinite(b)||a>=b||!Number.isFinite(h)||h<30){unsupported++;continue;}for(let p=a;p<b;p+=h)shifts.push(p-t.times[0].dep);}}
 for(const [k,shift] of shifts.entries()){const offset=day*DAY+shift,trip=t.key+'|'+day+'|'+k,adjusted=R.apply(t,dateKey(d),shift,+d/1000-9*3600,t.rt);if(!adjusted)continue;const ts=adjusted.times;
 for(let i=1;i<ts.length;i++){const a=ts[i-1],b=ts[i],dep=a.dep+offset,arr=b.arr+offset;if(dep<start||arr>start+horizon)continue;cs.push({trip,i,from:a.stop,to:b.stop,dep,arr,pickup:a.pickup,drop:b.drop,name:t.name,headsign:t.headsign,mode:t.mode,agency:t.agency,source:t,live:adjusted.live});if(cs.length>1200000)throw Error('探索範囲の時刻表が大きすぎます。交通データを地域別に選択してください。');}
 }}}
 cs.sort((a,b)=>a.dep-b.dep||a.arr-b.arr||a.i-b.i);return {cs,unsupported};
}
function search(g,from,to,{date,time,priority='fast',modes=['rail','metro','tram','bus','ferry','air','cable','taxi','other'],horizon=DAY,maxBoardings=12}={}){
 if(!g.stops[from]||!g.stops[to]||from===to)throw Error('異なる出発・到着地点を選択してください');const start=clock(time?.length===5?time+':00':time);if(!Number.isFinite(start)||start>=DAY)throw Error('出発時刻不正');
 const {cs,unsupported}=connections(g,date,start,horizon,new Set(modes));if(priority==='cheap')return searchFare(g,from,to,cs,{start,horizon,maxBoardings,unsupported});const labels=Array.from({length:g.stops.length},()=>Array.from({length:maxBoardings+1},()=>[])),onboard=new Map();
 const queue=[];function add(stop,k,arr,ready,prev,leg){let old=labels[stop][k];if(old.some(l=>l.ready<=ready&&l.arr<=arr))return false;const l={stop,k,arr,ready,prev,leg};labels[stop][k]=old.filter(v=>!(ready<=v.ready&&arr<=v.arr));labels[stop][k].push(l);queue.push(l);return true;}
 function close(){for(let i=0;i<queue.length;i++){const l=queue[i];if(!labels[l.stop][l.k].includes(l))continue;for(const e of g.foot(l.stop)){const arr=l.arr+e.sec,ready=Math.max(arr,l.k?l.arr+120:arr);if(arr<=start+horizon)add(e.to,l.k,arr,ready,l,{kind:e.kind,from:l.stop,to:e.to,dep:l.arr,arr,distance:e.distance});}}queue.length=0;}
 add(from,0,start,start,null,null);close();
 for(const c of cs){let state=onboard.get(c.trip);if(!state){state=Array(maxBoardings+1);onboard.set(c.trip,state);}
 for(let k=1;k<=maxBoardings;k++){
 let p=state[k];const l=labels[c.from][k-1].find(v=>v.ready<=c.dep);if((!p||p.i!==c.i-1)&&c.pickup&&l)p={i:c.i-1,label:l};if(!p||p.i!==c.i-1)continue;
 const leg={...c,kind:'ride'},next={stop:c.to,k,arr:c.arr,ready:c.arr+(g.stops[c.to].minTransfer??120),prev:p.label,leg};state[k]={i:c.i,label:next};
 if(c.drop)add(c.to,k,c.arr,c.arr+(g.stops[c.to].minTransfer??120),p.label,leg);
 }close();}
 const options=labels[to].flat().sort((a,b)=>priority==='fewest'?a.k-b.k||a.arr-b.arr:a.arr-b.arr||a.k-b.k);
 if(!options.length)throw Error('選択したデータ・日時・交通手段では接続する便がありません。未収録の便は推測しません。');
 const best=options[0],legs=[];for(let p=best;p?.leg;p=p.prev)legs.push(p.leg);legs.reverse();const merged=[];for(const l of legs){const last=merged.at(-1);if(l.kind==='ride'&&last?.kind==='ride'&&last.trip===l.trip){last.to=l.to;last.arr=l.arr;}else merged.push({...l});}
 return {arrival:best.arr,departure:start,boardings:best.k,legs:merged,unsupported,skipped:g.skipped,fare:totalFare(g,merged),alternatives:options.map(o=>({arrival:o.arr,boardings:o.k}))};
}
function totalFare(g,legs){let cost=0;for(const l of legs){if(l.kind!=='ride')continue;const v=l.source?.policy?.price?.(l.source,g.stops[l.from],g.stops[l.to]);if(v==null)return null;cost+=v;}return cost/100;}
function searchFare(g,from,to,cs,{start,horizon,maxBoardings,unsupported}){
 const labels=Array.from({length:g.stops.length},()=>Array.from({length:maxBoardings+1},()=>[])),onboard=new Map(),queue=[];let count=0;
 function add(stop,k,arr,ready,cost,prev,leg){let old=labels[stop][k];if(old.some(l=>l.arr<=arr&&l.ready<=ready&&l.cost<=cost))return;const l={stop,k,arr,ready,cost,prev,leg};labels[stop][k]=old.filter(v=>!(arr<=v.arr&&ready<=v.ready&&cost<=v.cost));labels[stop][k].push(l);queue.push(l);if(++count>600000)throw Error('運賃探索上限に達しました。条件を絞ってください。');}
 function close(){for(let i=0;i<queue.length;i++){const l=queue[i];if(!labels[l.stop][l.k].includes(l))continue;for(const e of g.foot(l.stop)){const arr=l.arr+e.sec;if(arr<=start+horizon)add(e.to,l.k,arr,Math.max(arr,l.k?l.arr+120:arr),l.cost,l,{kind:e.kind,from:l.stop,to:e.to,dep:l.arr,arr,distance:e.distance});}}queue.length=0;}
 add(from,0,start,start,0,null,null);close();
 for(const c of cs){if(!c.source.policy?.supported)continue;let state=onboard.get(c.trip);if(!state){state=Array.from({length:maxBoardings+1},()=>new Map());onboard.set(c.trip,state);}
 for(let k=1;k<=maxBoardings;k++){const legs=state[k];for(const [o,p] of legs)if(p.i!==c.i-1)legs.delete(o);
 if(c.pickup){const possible=labels[c.from][k-1].filter(l=>l.ready<=c.dep).sort((a,b)=>a.cost-b.cost);const l=possible[0],old=legs.get(c.from);if(l&&(!old||l.cost<old.label.cost))legs.set(c.from,{i:c.i-1,label:l,dep:c.dep});}
 for(const [o,p] of legs){p.i=c.i;if(!c.drop)continue;const fee=c.source.policy.price(c.source,g.stops[o],g.stops[c.to]);if(fee==null)continue;const leg={...c,kind:'ride',from:o,dep:p.dep,price:fee/100};add(c.to,k,c.arr,c.arr+(g.stops[c.to].minTransfer??120),p.label.cost+fee,p.label,leg);}
 }close();}
 const options=labels[to].flat().sort((a,b)=>a.cost-b.cost||a.arr-b.arr||a.k-b.k);if(!options.length)throw Error('運賃が確認できる経路がありません。未知の運賃を0円として扱いません。');const best=options[0],legs=[];for(let p=best;p?.leg;p=p.prev)legs.push(p.leg);legs.reverse();return {arrival:best.arr,departure:start,boardings:best.k,legs,unsupported,skipped:g.skipped,fare:best.cost/100,knownFareOnly:true,alternatives:options.map(o=>({arrival:o.arr,boardings:o.k,fare:o.cost/100}))};
}
const api={csv,zip,parse,clock,mode,model,search,crc32,inflateBounded};if(root)root.OFFLINE_GTFS434=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:null);
