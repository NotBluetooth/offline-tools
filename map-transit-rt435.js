/* Bounded GTFS Realtime protobuf reader: full snapshots, scheduled TripUpdates,
 * cancellation, explicit stop delay/time and skipped stops. */
(function(root){
'use strict';
const MAX=16*1024*1024,dec=new TextDecoder('utf-8',{fatal:true});
function fields(bytes){if(bytes.length>MAX)throw Error('運行情報の上限超過');let i=0,out=new Map(),n=0;
 function varint(){let v=0n;for(let k=0;k<10;k++){if(i>=bytes.length)throw Error('protobuf途中データ');const b=bytes[i++];v|=BigInt(b&127)<<BigInt(7*k);if(!(b&128))return v;}throw Error('protobuf整数不正');}
 while(i<bytes.length){if(++n>2000000)throw Error('protobuf項目数上限');const key=Number(varint()),id=key>>>3,wire=key&7;if(!id)throw Error('protobuf項目不正');let value;
 if(wire===0)value=varint();else if(wire===2){const len=Number(varint());if(!Number.isSafeInteger(len)||len<0||i+len>bytes.length)throw Error('protobuf長さ不正');value=bytes.subarray(i,i+len);i+=len;}else if(wire===1||wire===5){i+=wire===1?8:4;if(i>bytes.length)throw Error('protobuf途中データ');continue;}else throw Error('protobuf形式未対応');
 if(!out.has(id))out.set(id,[]);out.get(id).push(value);}
 return out;
}
const first=(m,k)=>m.get(k)?.[0],number=(m,k)=>typeof first(m,k)==='bigint'?Number(first(m,k)):undefined,signed=(m,k)=>typeof first(m,k)==='bigint'?Number(BigInt.asIntN(32,first(m,k))):undefined,str=(m,k)=>first(m,k) instanceof Uint8Array?dec.decode(first(m,k)):'';
function event(bytes){if(!bytes)return null;const m=fields(bytes);return {delay:signed(m,1),time:number(m,2)};}
function read(input){const bytes=input instanceof Uint8Array?input:new Uint8Array(input),m=fields(bytes),h=first(m,1);if(!h)throw Error('GTFS-RTヘッダーがありません');const hdr=fields(h);if((number(hdr,2)||0)!==0)throw Error('差分GTFS-RTは未対応');const timestamp=number(hdr,3);if(!timestamp||!str(hdr,1))throw Error('GTFS-RT更新時刻不明');
 const updates=[],alerts=[];let unsupported=0;
 for(const raw of m.get(2)||[]){const entity=fields(raw);if(number(entity,2))continue;const b=first(entity,3);if(first(entity,5)){alerts.push({id:str(entity,1)});}if(!b)continue;const u=fields(b),t=first(u,1);if(!t)continue;const d=fields(t),id=str(d,1),date=str(d,3),rel=number(d,4)||0;if(!id||![0,3,7].includes(rel)){unsupported++;continue;}
 const stops=[];for(const x of u.get(2)||[]){const s=fields(x);stops.push({sequence:number(s,1),id:str(s,4),rel:number(s,5)||0,arr:event(first(s,2)),dep:event(first(s,3))});}
 updates.push({id,date,start:str(d,2),rel,stops,delay:signed(u,5),timestamp:number(u,4)||timestamp});}
 return {timestamp,updates,alerts,unsupported};
}
function fresh(snapshot,now=Date.now()){return !!snapshot&&Number.isFinite(snapshot.timestamp)&&now/1000-snapshot.timestamp<=300&&snapshot.timestamp<=now/1000+60;}
function index(snapshot,now=Date.now()){const out=new Map();if(!fresh(snapshot,now))return out;for(const u of snapshot.updates){if(!fresh({timestamp:u.timestamp},now))continue;const k=u.id+'|'+u.date;if(!out.has(k))out.set(k,[]);out.get(k).push(u);}return out;}
function apply(t,dayKey,shift,serviceUnix,idx){if(!idx?.size)return {times:t.times,live:false};const candidates=idx.get(t.id+'|'+dayKey)||[];const firstDep=t.times[0].dep+shift;
 const exact=candidates.filter(u=>!u.start&&!t.frequencies.length||u.start&&parseClock(u.start)===firstDep);if(exact.length!==1)return {times:t.times,live:false};const u=exact[0];if(u.rel===3||u.rel===7)return null;
 let delay=u.delay||0;const times=[];for(const s of t.times){const x=u.stops.find(x=>x.sequence!==undefined?x.sequence===s.sequence:x.id===s.rawStop);let pickup=s.pickup,drop=s.drop,arr=s.arr+delay,dep=s.dep+delay;if(x){
 if(x.rel===1){pickup=drop=false;}else if(x.rel===2){delay=0;arr=s.arr;dep=s.dep;}else if(x.rel===0){const da=x.arr?.time!==undefined?x.arr.time-serviceUnix-shift-s.arr:x.arr?.delay;const dd=x.dep?.time!==undefined?x.dep.time-serviceUnix-shift-s.dep:x.dep?.delay;if(da!==undefined||dd!==undefined){arr=s.arr+(da??dd);dep=s.dep+(dd??da);delay=dd??da;}else {delay=0;arr=s.arr;dep=s.dep;}}}
 if(!Number.isFinite(arr)||!Number.isFinite(dep)||arr>dep||times.length&&arr<times.at(-1).dep)return {times:t.times,live:false,invalid:true};times.push({...s,arr,dep,pickup,drop});}
 return {times,live:true};
}
function parseClock(s){const m=/^(\d{1,3}):(\d{2}):(\d{2})$/.exec(s||'');return m?Number(m[1])*3600+Number(m[2])*60+Number(m[3]):NaN;}
const api={fields,read,fresh,index,apply};if(root)root.OFFLINE_TRANSIT_RT435=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:null);
