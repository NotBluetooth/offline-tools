/* Heavy route computation stays off the browser UI thread. */
'use strict';
self.window=self;
importScripts('map-transit-fares435.js','map-transit-rt435.js','map-gtfs434.js','map-transit-optimizer437.js','map-route396.js');
const G=self.OFFLINE_GTFS434,O=self.OFFLINE_TRANSIT_OPTIMIZER437,R=self.OFFLINE_TRANSIT_RT435,W=self.OFFLINE_ROUTE396;
const dist=(a,b)=>{const rad=Math.PI/180,d=(b[1]-a[1])*rad,l=(b[0]-a[0])*rad,h=Math.sin(d/2)**2+Math.cos(a[1]*rad)*Math.cos(b[1]*rad)*Math.sin(l/2)**2;return 12742017.6*Math.asin(Math.sqrt(Math.min(1,Math.max(0,h))))};
function openDB(){return new Promise((resolve,reject)=>{const q=indexedDB.open('offline-transit-434',2);q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);});}
function get(db,store,id){return new Promise((resolve,reject)=>{const t=db.transaction(store,'readonly'),r=t.objectStore(store).get(id);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
async function compute(request){const db=await openDB(),data=[];let events=0;
 try{for(const id of request.ids){const pack=await get(db,'feeds',id);if(!pack)throw Error('選択された時刻表が保存されていません');events+=pack.data.services.reduce((n,t)=>n+t.times.length,0);if(events>1600000)throw Error('端末の検索上限を超えました。対象地域・事業者を絞ってください。');const live=await get(db,'rt',id);data.push({...pack.data,rtSnapshot:R.fresh(live)?live:null});}}finally{db.close();}
 const walk=request.graph?(a,b)=>W.route(a,b,request.graph,dist):null,m=G.model(data,{walk,maxWalk:request.options?.maxWalk??500,access:request.access||null}),find=([id,stop])=>m.stops.find(s=>s.feed===request.ids.indexOf(id)&&s.rawId===stop)?.id??-1;
 const res=O.search(m,request.access?m.from:find(request.from),request.access?m.to:find(request.to),request.options);
 const pack=r=>({...r,legs:r.legs.map(({source,from,to,...l})=>({...l,fromName:m.stops[from].name,toName:m.stops[to].name}))});
 return {...pack(res),routes:(res.routes||[res]).map(pack)};
}
self.onmessage=async e=>{try{self.postMessage({ok:true,result:await compute(e.data)});}catch(err){self.postMessage({ok:false,error:String(err?.message||err)});}};
