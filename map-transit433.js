/* Offline railway topology guide, based on bundled MLIT N02 2024 line/station data.
 * This is not a timetable, service-status, fare or accessibility database. */
(function(root){
'use strict';
const norm=s=>String(s||'').normalize('NFKC').trim().replace(/駅$/,'').toLowerCase(),key=r=>JSON.stringify([r.operator,r.line,r.type]);
const meters=(a,b)=>Math.hypot((a[0]-b[0])*111195*Math.cos((a[1]+b[1])*Math.PI/360),(a[1]-b[1])*111195);
const pointKey=p=>p.map(v=>Math.round(v*1e5)).join(',');
function nearest(p,section){
 let best=null,total=0;
 for(let i=1;i<section.length;i++){
  const a=section[i-1],b=section[i],len=meters(a,b),c=Math.cos(p[1]*Math.PI/180),x=(a[0]-p[0])*c,y=a[1]-p[1],dx=(b[0]-a[0])*c,dy=b[1]-a[1],n=dx*dx+dy*dy,t=n?Math.max(0,Math.min(1,-(x*dx+y*dy)/n)):0;
  const d=meters(p,[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);if(!best||d<best.d)best={d,offset:total+len*t};total+=len;
 }return best&&{...best,total};
}
function build(stations,sections){
 const adj=[],stationRows=stations.map((r,id)=>({...r,id,p:[r.lng,r.lat]})),groups=new Map(),names=new Map(),vertices=new Map();
 const node=()=>{adj.push([]);return adj.length-1;};
 for(const s of stationRows){node();const k=key(s);if(!groups.has(k))groups.set(k,{stations:[],sections:[]});groups.get(k).stations.push(s);const n=norm(s.name);if(!names.has(n))names.set(n,[]);names.get(n).push(s);}
 for(const r of sections){const g=groups.get(key(r));if(!g||r.coordinates.length<2)continue;const p=r.coordinates,b=[Infinity,Infinity,-Infinity,-Infinity];let length=0;
  for(let i=0;i<p.length;i++){const [x,y]=p[i];b[0]=Math.min(b[0],x);b[1]=Math.min(b[1],y);b[2]=Math.max(b[2],x);b[3]=Math.max(b[3],y);if(i)length+=meters(p[i-1],p[i]);}
  if(length>0)g.sections.push({p,b,length,stops:[]});
 }
 const edge=(a,b,d,kind,line)=>{if(a===b||!Number.isFinite(d))return;const weight=kind==='transfer'?480+d/1.15:d/12.5;adj[a].push({to:b,d,weight,kind,line});adj[b].push({to:a,d,weight,kind,line});};
 let connected=0;
 for(const [k,g] of groups){
  const line=JSON.parse(k).slice(0,2).join(' / ');
  const vertex=p=>{const id=k+'|'+pointKey(p);if(!vertices.has(id))vertices.set(id,node());return vertices.get(id)};
  for(const s of g.stations){let best=null;const p=s.p,candidates=[];
   for(const sec of g.sections){const b=sec.b;if(p[0]<b[0]-.009||p[0]>b[2]+.009||p[1]<b[1]-.005||p[1]>b[3]+.005)continue;const q=nearest(p,sec.p);if(q&&q.d<=500){candidates.push({sec,...q});if(!best||q.d<best.d)best=q;}}
   if(best){connected++;for(const q of candidates)if(q.d<=best.d+35)q.sec.stops.push({id:s.id,offset:q.offset});}
  }
  for(const sec of g.sections){const stops=[{id:vertex(sec.p[0]),offset:0},...sec.stops,{id:vertex(sec.p.at(-1)),offset:sec.length}].sort((a,b)=>a.offset-b.offset);for(let i=1;i<stops.length;i++)edge(stops[i-1].id,stops[i].id,Math.max(0,stops[i].offset-stops[i-1].offset),'rail',line);}
 }
 // Only connect records of the same station name within a local transfer radius.
 for(const arr of names.values())for(let i=0;i<arr.length;i++)for(let j=i+1;j<arr.length;j++){const a=arr[i],b=arr[j],d=meters(a.p,b.p);if(d<=650&&adj[a.id].length&&adj[b.id].length)edge(a.id,b.id,d,'transfer','');}
 return {adj,stations:stationRows,connected};
}
class Heap{constructor(){this.a=[]}push(v){let i=this.a.length;this.a.push(v);while(i){const p=(i-1)>>1;if(this.a[p][0]<=v[0])break;this.a[i]=this.a[p];i=p;}this.a[i]=v}pop(){const a=this.a,first=a[0],v=a.pop();if(a.length){let i=0;while(i*2+1<a.length){let j=i*2+1;if(j+1<a.length&&a[j+1][0]<a[j][0])j++;if(a[j][0]>=v[0])break;a[i]=a[j];i=j}a[i]=v}return first}}
function route(g,from,to){return routeAny(g,[from],[to]);}
function routeAny(g,fromIds,toIds){
 const sources=new Set(fromIds.filter(id=>g.stations[id])),targets=new Set(toIds.filter(id=>g.stations[id]));
 if(!sources.size||!targets.size||[...sources].some(id=>targets.has(id)))throw Error('異なる出発駅・到着駅を選択してください。');
 const costs=new Float64Array(g.adj.length);costs.fill(Infinity);const prev=new Map(),heap=new Heap();for(const id of sources){costs[id]=0;heap.push([0,id])}let to=null;
 while(heap.a.length){const [d,u]=heap.pop();if(d!==costs[u])continue;if(targets.has(u)){to=u;break;}for(const e of g.adj[u]){const c=d+e.weight;if(c>=costs[e.to])continue;costs[e.to]=c;prev.set(e.to,{...e,from:u});heap.push([c,e.to]);}}
 if(to===null)throw Error('収録鉄道線形から接続できる経路が見つかりません。未収録区間は推測しません。');
 const path=[];let from=to;while(!sources.has(from)){const e=prev.get(from);if(!e)throw Error('経路復元に失敗しました');path.push(e);from=e.from;}path.reverse();
 const legs=[];let current=null;for(const e of path){if(e.kind==='transfer'){if(current){legs.push(current);current=null;}legs.push({kind:'transfer',from:g.stations[e.from]?.name,to:g.stations[e.to]?.name,distance:e.d});continue;}
  if(!current||current.line!==e.line){if(current)legs.push(current);current={kind:'rail',line:e.line,from:g.stations[e.from]?.name||'',to:'',distance:0,stops:[]};}
  current.distance+=e.d;if(g.stations[e.to]){current.to=g.stations[e.to].name;if(!current.stops.includes(current.to))current.stops.push(current.to);}
 }if(current)legs.push(current);
 return {legs,distance:legs.reduce((n,l)=>n+l.distance,0),transfers:legs.filter(l=>l.kind==='transfer').length,from,to};
}
// Group the same station name within the existing transfer radius. A distinct
// station of the same name in another region is still a separate choice.
function stationGroups(stations,matches){
 const groups=[];for(const i of matches){const r=stations[i],p=[r.lng,r.lat];let group=groups.find(g=>norm(g.name)===norm(r.name)&&g.ids.some(j=>meters(p,[stations[j].lng,stations[j].lat])<=650));if(!group){group={name:r.name,ids:[],p,lines:new Set()};groups.push(group)}group.ids.push(i);group.lines.add(r.operator+'・'+r.line);}
 return groups;
}
function setup(doc=root.document,endpoints=()=>({})){
 const $=id=>doc.getElementById(id),out=$('transitStatus433');if(!out)return;
 let rows=null,model=null;
 function stations(){return rows??=root.OFFLINE_STATION_CODEC.decode(root.OFFLINE_STATIONS_PACK);}
 function show(select,groups){select.replaceChildren();for(const g of groups.slice(0,80)){const o=doc.createElement('option');o.value=g.ids.join(',');o.textContent=g.name+'駅 ／ '+[...g.lines].slice(0,3).join('・')+(g.lines.size>3?' ほか':'')+' ('+g.p[1].toFixed(2)+', '+g.p[0].toFixed(2)+')';select.append(o)}if(!groups.length){const o=doc.createElement('option');o.value='';o.textContent='一致する駅なし';select.append(o)}}
 function choose(input,select){const q=norm(input.value);select.replaceChildren();if(!q)return;const all=stations(),matches=all.map((r,i)=>({r,i})).filter(({r})=>norm(r.name).includes(q)).sort((a,b)=>Number(norm(b.r.name)===q)-Number(norm(a.r.name)===q));show(select,stationGroups(all,matches.map(x=>x.i)));}
 for(const side of ['From','To']){const input=$('transit'+side+'433'),select=$('transit'+side+'Select433');input.addEventListener('input',()=>{try{choose(input,select)}catch(e){out.textContent=e.message}});}
 const map=$('transitMap433');if(map)map.onclick=()=>{try{const {from,to}=endpoints();if(!from||!to)throw Error('地図で出発地と目的地を指定してください。');for(const [side,p] of [['From',from],['To',to]]){const all=stations(),near=all.map((r,i)=>({i,d:meters(p,[r.lng,r.lat])})).filter(x=>x.d<=3000).sort((a,b)=>a.d-b.d);const groups=stationGroups(all,near.map(x=>x.i));if(!groups.length)throw Error('3km以内に収録駅がありません。駅名で検索してください。');$('transit'+side+'433').value=groups[0].name;show($('transit'+side+'Select433'),groups.slice(0,15));}out.textContent='地図地点に近い駅を候補表示しました。駅までの徒歩経路は別途確認してください。';}catch(e){out.textContent=e.message}};
 const btn=$('transitFind433');btn.onclick=async()=>{if(btn.disabled)return;btn.disabled=true;out.textContent='保存済み鉄道路線から探索中…';try{await new Promise(r=>setTimeout(r,25));const a=$('transitFromSelect433').value,b=$('transitToSelect433').value;if(a===''||b==='')throw Error('出発駅と到着駅を検索し、駅を選んでください。');
  if(!model){const sec=[];root.OFFLINE_RAIL_CODEC.visit(root.OFFLINE_RAIL_PACKS,rs=>sec.push(...rs));model=build(stations(),sec);}
  const result=routeAny(model,a.split(',').map(Number),b.split(',').map(Number));out.replaceChildren();const p=doc.createElement('p');p.textContent='鉄道線形による参考経路：乗換 '+result.transfers+'回 ／ 線形距離 約'+(result.distance/1000).toFixed(1)+'km';out.append(p);
  const list=doc.createElement('ol');for(const leg of result.legs){const li=doc.createElement('li');li.textContent=leg.kind==='transfer'?'乗換：'+leg.from+'駅（駅間 約'+Math.round(leg.distance)+'m）':leg.line+'：'+(leg.from?leg.from+'駅 → ':'')+(leg.to?leg.to+'駅':'線路接続点')+' （約'+(leg.distance/1000).toFixed(1)+'km）';list.append(li);}out.append(list);
 }catch(e){out.textContent=e.message;}finally{btn.disabled=false;}};
}
const api={build,route,routeAny,stationGroups,meters,setup};if(root)root.OFFLINE_TRANSIT433=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:null);
