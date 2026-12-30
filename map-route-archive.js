/* Reference walking candidates from already saved vector tiles. No network.
 * Display tiles are simplified: no original OSM node IDs or complete access data.
 * Never intersect arbitrary lines or bridge layer boundaries. */
(function(root){
'use strict';
const allowed=new Set(['footway','path','pedestrian','steps','living_street','residential','service','unclassified','tertiary','tertiary_link','secondary','secondary_link','primary','primary_link','track','road','minor','major','sidewalk','crossing']);
const denied=new Set(['no','private','customers','permit','destination','use_sidepath','discouraged']);
const yes=v=>v===true||v===1||['yes','true','1'].includes(v);
function road(f){
 if(f.type!==2||f.layer!=='streets')return false;
 const p=f.props||{},k=String(p.kind_detail||p.subclass||p.kind||p.highway||'');
 return allowed.has(k)&&!p.rail&&!p.railway&&!yes(p.area)&&!p.construction&&!denied.has(p.foot)&&(!denied.has(p.access)||['yes','designated','permissive'].includes(p.foot))&&!p.barrier;
}
function grade(p){return (yes(p.bridge)||p.brunnel==='bridge'?'bridge':yes(p.tunnel)||p.brunnel==='tunnel'?'tunnel':'ground')+':'+String(p.layer||p.level||0)}
function tilePosition(p,z){const n=2**z,lat=Math.max(-85.05112878,Math.min(85.05112878,p[1]))*Math.PI/180;return [(p[0]+180)/360*n,(1-Math.asinh(Math.tan(lat))/Math.PI)/2*n]}
function lonlat(x,y,z){const n=2**z;return [x/n*360-180,Math.atan(Math.sinh(Math.PI*(1-2*y/n)))*180/Math.PI]}
function tiles(h,a,b,padding=1000,maxTiles=96){
 const z=Math.min(h.max,15);if(z<13||z<h.min)throw Error('保存地図の縮尺が粗いため、道路候補を探索できません。');
 const x=tilePosition(a,z),y=tilePosition(b,z),n=2**z,delta=padding*n/(40075016*Math.max(.1,Math.cos((a[1]+b[1])*Math.PI/360))),lo=tilePosition([h.bounds[0],h.bounds[3]],z),hi=tilePosition([h.bounds[2],h.bounds[1]],z);
 const x0=Math.max(0,Math.floor(lo[0]),Math.floor(Math.min(x[0],y[0])-delta)),x1=Math.min(n-1,Math.floor(hi[0]),Math.floor(Math.max(x[0],y[0])+delta));
 const y0=Math.max(0,Math.floor(lo[1]),Math.floor(Math.min(x[1],y[1])-delta)),y1=Math.min(n-1,Math.floor(hi[1]),Math.floor(Math.max(x[1],y[1])+delta));
 if(x1<x0||y1<y0||((x1-x0+1)*(y1-y0+1)>maxTiles))throw Error('探索範囲が広すぎます。鉄道案内または短い区間に分けてください。');
 const out=[];for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++)out.push([z,i,j]);return out;
}
// Vector tiles have overlapping buffers. Clip each real segment to its own
// tile rectangle first, so a road crossing the seam has a common boundary
// vertex instead of two unrelated buffer endpoints.
function clipSegment(a,b,n){
 let t0=0,t1=1;const dx=b[0]-a[0],dy=b[1]-a[1];
 for(const [p,q] of [[-dx,a[0]],[dx,n-a[0]],[-dy,a[1]],[dy,n-a[1]]]){
  if(p===0){if(q<0)return null;continue}const r=q/p;if(p<0)t0=Math.max(t0,r);else t1=Math.min(t1,r);if(t0>t1)return null}
 const point=t=>[Math.max(0,Math.min(n,a[0]+t*dx)),Math.max(0,Math.min(n,a[1]+t*dy))];
 return [point(t0),point(t1)];
}
function builder(dist,maxEdges=300000){
 const coords=new Map(),adj=new Map(),seen=new Set();
 function addTile(z,x,y,features){
  for(const f of features||[]){if(!road(f)||!(f.extent>0))continue;const p=f.props||{},g=grade(p);
   const node=q=>{const px=x+q[0]/f.extent,py=y+q[1]/f.extent; // canonical across adjacent tile buffers
    const seam=q.some(v=>v<1e-7||Math.abs(v-f.extent)<1e-7),scale=seam?4096:65536;
    const id=g+'|'+Math.round(px*scale)*(65536/scale)+'|'+Math.round(py*scale)*(65536/scale);
    if(!coords.has(id))coords.set(id,lonlat(px,py,z));return id};
   const edge=(a,b,d)=>{if(a===b||!Number.isFinite(d)||d<=0)return;const k=a+'>'+b;if(seen.has(k))return;seen.add(k);if(seen.size>maxEdges)throw Error('道路候補が多すぎます。短い区間に分けてください。');if(!adj.has(a))adj.set(a,[]);adj.get(a).push([b,d])};
   for(const path of f.paths||[]){for(let i=1;i<path.length;i++){const clipped=clipSegment(path[i-1],path[i],f.extent);if(!clipped)continue;const a=node(clipped[0]),b=node(clipped[1]),d=dist(coords.get(a),coords.get(b));if(p['oneway:foot']!=='-1'&&p['foot:forward']!=='no')edge(a,b,d);if(!yes(p['oneway:foot'])&&p['foot:backward']!=='no')edge(b,a,d)}}
  }
 }
 return {addTile,graph:{coords,adj}};
}
async function search(records,a,b,{dist,route,cancel=()=>false,progress=()=>{}}){
 const covered=r=>[a,b].every(p=>p[0]>=r.archive.h.bounds[0]&&p[0]<=r.archive.h.bounds[2]&&p[1]>=r.archive.h.bounds[1]&&p[1]<=r.archive.h.bounds[3]);
 const candidates=records.filter(r=>!r.bundled&&covered(r)).sort((a,b)=>b.archive.h.max-a.archive.h.max);
 if(!candidates.length)throw Error('この区間を含む詳細地図が端末に保存されていません。');
 let last;
 for(const r of candidates){
  const archive=r.archive;
  // Try compact local corridor, then a wider detour. Read only verified, local tiles.
  for(const pad of [600,1800]){
   try{const jobs=tiles(archive.h,a,b,pad),build=builder(dist);let i=0;
    for(const [z,x,y] of jobs){if(cancel())throw Error('検索を中断しました');build.addTile(z,x,y,await archive.tile(z,x,y));progress(++i,jobs.length);if(i%4===0)await new Promise(resolve=>setTimeout(resolve,0))}
    if(cancel())throw Error('検索を中断しました');
    const res=route(a,b,build.graph,dist);
    return {...res,approximate:true,source:r.name,zoom:jobs[0][0]};
   }catch(e){if(cancel())throw Error('検索を中断しました');last=e}
  }
 }
 throw Error('保存地図の道路線から接続できる候補が見つかりません。'+(last?.message||''));
}
const api={road,grade,tiles,builder,search,tilePosition,lonlat,clipSegment};if(root)root.OFFLINE_ROUTE_ARCHIVE=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:null);
