'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const s=fs.readFileSync(path.join(__dirname,'../game.html'),'utf8');
const part=(a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)+a.length));
const {sc480Layout:L,sc480CameraView:C}=new Function(part('function sc480Layout(','const sc480Preferences=')+';return {sc480Layout,sc480CameraView}')();
const cases=[[390,844,6,6,50,190],[320,568,6,6,48,145],[430,932,6,6,48,195],[844,390,122,150,10,10],[932,430,140,155,10,10],[568,320,95,120,5,5],[1024,768,130,155,10,10],[1440,876,6,6,48,76]];
for(const [w,h,l,r,t,b] of cases){
 for(const hud of [16,18,20])for(const notification of [18,20,22]){
  const q=L(w,h,l,r,t,b,hud,notification);
  assert.ok(q,`valid geometry ${w}x${h} font ${hud}/${notification}`);
  assert.ok(q.w===w-l-r&&q.x===l&&q.bottom<=h-b);
  assert.ok(q.y>=q.eventY+q.event&&q.y>=q.noticeY+q.noticeH);
  assert.ok(q.eventY>=q.hudY+q.head);
  assert.ok(q.noticeX>=l&&q.noticeX+q.noticeW<=w-r);
  assert.ok(q.canvasW>=q.w-1e-8&&q.canvasH*382/560>=q.h-1e-8);
  assert.ok(Math.abs(q.canvasW/q.canvasH-960/560)<1e-8,'never stretch the world');
  assert.ok(Math.abs(q.canvasLeft+q.canvasW/2-q.w/2)<1e-8);
  assert.ok(Math.abs(q.canvasTop+339*q.scale-q.h/2)<1e-8);
  for(const zoom of [.8,1,1.2]){
   const a={x:2075,y:880},v=C(a,5,.86,null,0,0,q,zoom);
   assert.ok(v.scale>0&&v.visibleW>0&&v.visibleH>0);
   const old=.86*Math.max(.45,Math.min((960-2*q.cropX)/960,(382-2*q.cropY)/382))*zoom;
   assert.ok(v.scale>=old*1.34-1e-8,'camera must zoom in at every screen aspect ratio');
   assert.ok(Math.abs(v.visibleX-v.x-q.cropX/v.scale)<1e-8);
   assert.ok(Math.abs(v.visibleY-v.y-q.cropY/v.scale)<1e-8);
   assert.ok(Math.abs((a.x-v.x)*v.scale-480)<1e-8);
   assert.ok(Math.abs((a.y-v.y)*v.scale-191)<1e-8);
   for(const edge of [{x:0,y:0},{x:4150,y:1760}]){
    const z=C(edge,5,.86,null,0,0,q,zoom);
    assert.ok(Number.isFinite(z.x+z.y+z.width+z.height));
    assert.ok((edge.x-z.x)*z.scale>=q.cropX-1e-7&&(edge.x-z.x)*z.scale<=960-q.cropX+1e-7);
    assert.ok((edge.y-z.y)*z.scale>=q.cropY-1e-7&&(edge.y-z.y)*z.scale<=382-q.cropY+1e-7);
   }
  }
 }
}
const portrait=L(...cases[0]);assert.ok(portrait.h>2.4*portrait.w*382/960,'use previously wasted portrait area');
assert.ok(L(...cases[3]).eventW<L(...cases[3]).w,'wide screens put event and notifications side by side');
const source=part('function sc480ResetNotice(','function sc480Notice(');
const queue=new Function('let sc480Match,sc480Queue,sc480Seen,sc480History,sc480Current;'+source+';return {reset:sc480ResetNotice,add:sc480Enqueue,advance:sc480Advance,history:()=>sc480History,queue:()=>sc480Queue};')();
queue.reset({});queue.add('a','任務達成！','#fff',0);queue.add('a','任務達成！','#fff',0);queue.add('b','アイテム入手','#fff',0);assert.equal(queue.history().length,2);
assert.equal(queue.advance(0).text,'任務達成！');assert.equal(queue.advance(1).text,'任務達成！');assert.equal(queue.advance(3).text,'アイテム入手');assert.equal(queue.advance(6),null);
for(let i=0;i<70;i++)queue.add('k'+i,'通知'+i,'#fff',7);assert.equal(queue.queue().length,16);assert.equal(queue.history().length,50);
queue.reset({});assert.equal(queue.queue().length,0);assert.equal(queue.history().length,0);
assert.ok(s.includes("n.notice.hidden=field480||"));assert.ok(s.includes("(!field480&&wide&&notice?.text)"));
console.log('Field Trial responsive viewport, camera scale, readable notification lane and queue: 72 layouts / 216 cameras passed');

const label=new Function(part('function sc484PickupLabelLayout(','function ft06PickDraw(')+';return sc484PickupLabelLayout')();
for(const [w,h,l,r,t,b] of cases){
 const q=L(w,h,l,r,t,b);
 for(const point of [{x:0,labelY:148},{x:480,labelY:339},{x:960,labelY:530}]){
  const v=label(point,q,2);
  assert.ok(v.font*q.scale>=16,'pickup text is at least 16 CSS pixels');
  assert.ok(v.x-v.width/2>=q.cropX-1e-8&&v.x+v.width/2<=960-q.cropX+1e-8);
  assert.ok(v.y-v.step-v.font>=148+q.cropY-1e-8&&v.y<=530-q.cropY+1e-8);
 }
}


// A very high jump follows the player without zooming out or reducing the HUD font.
for(const geo of cases.map(args=>L(...args))){
 const a={x:2075,y:880},ground=20,air=450,q=C(a,5,.86,null,ground+air,ground,geo,1),low=C(a,5,.86,null,ground,ground,geo,1);
 assert.equal(q.scale,low.scale);
 const y=(a.y-ground-air-q.y)*q.scale;assert.ok(y>=geo.cropY-1e-7&&y<=382-geo.cropY+1e-7,'high airborne character remains inside viewport');
}
