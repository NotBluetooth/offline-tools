/* Route comparison and traveler preferences for the offline GTFS engine.
 * No external routing or timetable data is requested during a search. */
(function(root){
'use strict';
const G=typeof module!=='undefined'?require('./map-gtfs434.js'):root.OFFLINE_GTFS434;
const WALK={slow:0.85,normal:1.15,brisk:1.4};
function routeKey(r){
 return r.legs.map(l=>l.kind==='ride'?'r:'+l.trip+':'+l.from+':'+l.to:(l.kind||'x')+':'+l.from+':'+l.to).join('|');
}
function enrich(r){
 const walkingDistance=r.legs.reduce((n,l)=>n+((l.kind==='walk'||l.kind==='accessWalk')?Number(l.distance)||0:0),0);
 const walkingSeconds=r.legs.reduce((n,l)=>n+((l.kind==='walk'||l.kind==='accessWalk')?Number(l.arr-l.dep)||0:0),0);
 return {...r,walkingDistance,walkingSeconds,transferCount:Math.max(0,r.boardings-1),duration:r.arrival-r.departure};
}
function compare(a,b,priority){
 if(priority==='cheap'){
  if(a.fare==null)return 1;if(b.fare==null)return -1;
  return a.fare-b.fare||a.arrival-b.arrival||a.boardings-b.boardings;
 }
 if(priority==='fewest')return a.boardings-b.boardings||a.walkingSeconds-b.walkingSeconds||a.arrival-b.arrival;
 if(priority==='easy'){
  // Comfort is a transparent soft preference: fewer changes first, then less walking,
  // then earlier arrival. It never pretends to know crowding or seat availability.
  const sa=a.transferCount*900+a.walkingSeconds*1.5+a.duration*.15;
  const sb=b.transferCount*900+b.walkingSeconds*1.5+b.duration*.15;
  return sa-sb||a.arrival-b.arrival;
 }
 return a.arrival-b.arrival||a.boardings-b.boardings||a.walkingSeconds-b.walkingSeconds;
}
function search(graph,from,to,options={}){
 const requested=options.priority||'fast';
 if(!['fast','fewest','cheap','easy'].includes(requested))throw Error('優先条件が不正です');
 const maxWalk=Number.isFinite(Number(options.maxWalk))?Math.max(0,Number(options.maxWalk)):500;
 const walkSpeed=WALK[options.walkSpeed]||Number(options.walkSpeed)||WALK.normal;
 if(!(walkSpeed>=.4&&walkSpeed<=2.2))throw Error('歩く速さの設定が不正です');
 const baseFoot=graph.foot;
 const routedGraph=Object.create(graph);
 routedGraph.foot=function(stop){
  return baseFoot(stop).filter(e=>e.kind!=='walk'||(Number(e.distance)||0)<=maxWalk)
   .map(e=>(e.kind==='walk'||e.kind==='accessWalk')?{...e,sec:Math.max(1,Math.ceil((Number(e.distance)||0)/walkSpeed)+(e.kind==='walk'?60:0))}:e);
 };
 const candidates=new Map(),errors=[];
 for(const priority of ['fast','fewest','cheap']){
  try{
   const raw=G.search(routedGraph,from,to,{...options,priority});
   const r=enrich(raw),key=routeKey(r);
   if(!candidates.has(key))candidates.set(key,{...r,sourcePriority:priority,badges:[]});
  }catch(e){errors.push({priority,message:String(e.message||e)});}
 }
 if(!candidates.size){
  const preferred=errors.find(x=>x.priority===requested)||errors[0];
  throw Error(preferred?.message||'条件に一致する経路がありません');
 }
 const all=[...candidates.values()];
 if(requested==='cheap'&&!all.some(x=>x.fare!=null)){
  const failure=errors.find(x=>x.priority==='cheap');
  throw Error(failure?.message||'運賃が確認できる経路がありません。未知の運賃を0円として扱いません。');
 }
 const fastest=all.reduce((a,b)=>compare(a,b,'fast')<=0?a:b);
 const easiest=all.reduce((a,b)=>compare(a,b,'easy')<=0?a:b);
 const priced=all.filter(x=>x.fare!=null);
 const cheapest=priced.length?priced.reduce((a,b)=>compare(a,b,'cheap')<=0?a:b):null;
 for(const r of all){
  if(routeKey(r)===routeKey(fastest))r.badges.push('早');
  if(routeKey(r)===routeKey(easiest))r.badges.push('楽');
  if(cheapest&&routeKey(r)===routeKey(cheapest))r.badges.push('安');
 }
 const chosen=all.slice().sort((a,b)=>compare(a,b,requested))[0];
 const routes=[chosen,...all.filter(x=>routeKey(x)!==routeKey(chosen)).sort((a,b)=>compare(a,b,requested))];
 return {...chosen,routes:routes.slice(0,6),comparison:{candidateCount:all.length,unpricedCount:all.filter(x=>x.fare==null).length,unavailable:errors}};
}
const api={search,routeKey,enrich,compare,WALK};
if(root)root.OFFLINE_TRANSIT_OPTIMIZER437=api;
if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:null);
