/* One viewport measurement for the game pages. CSS coordinates only; no game state. */
(function(root){
'use strict';
function measure(iw,ih,cw,ch,v,editing=false){
 const valid=(n)=>Number.isFinite(n)&&n>0;
 let w=valid(iw)?iw:cw,h=valid(ih)?ih:ch;
 if(!valid(w)||!valid(h))return null;
 const agrees=(a,b)=>valid(a)&&valid(b)&&(a>b)===(w>h);
 if(agrees(cw,ch)&&Math.abs(cw-w)<50){w=Math.min(w,cw);h=Math.min(h,ch);}
 if(!editing&&v&&Math.abs((v.scale||1)-1)<.025&&agrees(v.width,v.height)&&Math.abs(v.width-w)<50){
  w=Math.min(w,v.width);h=Math.min(h,v.height);
 }
 return {width:Math.max(1,Math.floor(w)),height:Math.max(1,Math.floor(h))};
}
if(typeof module==='object'&&module.exports){module.exports={measure};return;}
const doc=root.document,html=doc.documentElement;
function read(){return measure(root.innerWidth,root.innerHeight,html.clientWidth,html.clientHeight,root.visualViewport,
 !!doc.activeElement?.matches('textarea,input:not([type=button]):not([type=checkbox]):not([type=radio]):not([type=range]),[contenteditable=true]'));}
let raf=0,timers=[],last='';
function refresh(){
 raf=0;const p=read();if(!p)return;
 const key=p.width+':'+p.height;if(key===last)return;last=key;
 html.style.setProperty('--gv-width',p.width+'px');html.style.setProperty('--gv-height',p.height+'px');
 html.dataset.gvLayout=p.width>p.height?'landscape':'portrait';
 if(typeof root.Event==='function')root.dispatchEvent(new root.Event('game-viewport-change'));
}
function schedule(){
 if(!raf)raf=root.requestAnimationFrame(refresh);
 timers.forEach(clearTimeout);timers=[80,250,600].map(n=>setTimeout(refresh,n));
}
root.OfflineGameViewport=Object.freeze({read,refresh});
for(const e of ['resize','orientationchange','pageshow','focus'])root.addEventListener(e,schedule,{passive:true});
root.visualViewport?.addEventListener('resize',schedule,{passive:true});
root.screen?.orientation?.addEventListener?.('change',schedule);
doc.addEventListener('focusout',schedule);doc.addEventListener('visibilitychange',()=>{if(!doc.hidden)schedule();});
refresh();schedule();
})(typeof window==='undefined'?globalThis:window);
