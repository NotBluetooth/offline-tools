/* STAR CORE 4.3.20 — event-linked visual feedback for the existing combat audio events.
   No extra game loop, external assets, network calls or audio playback. */
(function(root){
'use strict';
const doc=root.document,app=doc?.getElementById('starGame');
if(!doc||!app||app.dataset.sc54FeedbackReady==='1')return;
app.dataset.sc54FeedbackReady='1';
const reduced=typeof root.matchMedia==='function'?root.matchMedia('(prefers-reduced-motion: reduce)'):{matches:false,addEventListener(){}};
const bridge=root.__StarCoreUXBridge;
const motionAllowed=()=>{if(disposed||doc.hidden||reduced.matches)return false;try{return typeof bridge?.effectsLevel!=='function'||Number(bridge.effectsLevel())>0}catch{return false}};
const last=new Map(),active=new Set();let layer=null;
const maxActive=10;
function category(name){
 if(!name||name==='ui')return null;
 if(/^(slash|hit|heavy|counter|spin|burst|kill|explode|bossfall|damage|prism|element|perfect)$/.test(name))return 'impact';
 if(/^(jump|air|land|wave|dash|dodge|charge|burrow|emerge|burrow433|emerge433)$/.test(name))return 'mobility';
 if(/^(gem|pickup|crate|coin|coinScatter433|part433|scroll433|rankUp|rank433:|legendEquip433|legendBreak433|legendDrop433|item433:|gear433:)/.test(name))return 'reward';
 if(/^(guard|shield|shieldStart433|shieldBreak433|shieldEnd433|freeze433|thaw433|stun433|net433|capture433|rescue433|revive433|wingBuff433|buffEnd433|heal433|healBeam433|radar433|smoke433)$/.test(name))return 'defense';
 if(/^(clear|full|start|ready|lose|win|finish|resultBlast433|resultLaunch433|resultLand433|ko433|event433|score433)$/.test(name))return 'stage';
 if(/^(warning|vs|opponent|terrain433|box433:)/.test(name))return 'impact';
 return 'reward';
}
function findCanvas(){for(const canvas of app.querySelectorAll('canvas')){const rect=canvas.getBoundingClientRect();if(rect.width>0&&rect.height>0)return canvas;}return null;}
function feedbackLayer(){
 if(layer?.isConnected)return layer;
 layer=doc.createElement('div');layer.className='sc54-feedback-layer';layer.setAttribute('aria-hidden','true');doc.body.append(layer);return layer;
}
function canvasPulse(canvas,kind){
 const cls='sc54-canvas-'+kind;
 canvas.classList.remove(cls);void canvas.offsetWidth;canvas.classList.add(cls);
}
function addPoint(canvas,kind,x,y,damage){
 const rect=canvas.getBoundingClientRect();if(!rect.width||!rect.height)return;
 const host=feedbackLayer(),box=app.getBoundingClientRect();
 host.style.left=Math.max(0,box.left)+'px';host.style.top=Math.max(0,box.top)+'px';
 host.style.width=Math.max(0,Math.min(root.innerWidth,box.right)-Math.max(0,box.left))+'px';
 host.style.height=Math.max(0,Math.min(root.innerHeight,box.bottom)-Math.max(0,box.top))+'px';
 host.style.clipPath='inset(0)';
 while(active.size>=maxActive){const oldest=active.values().next().value;if(!oldest)break;active.delete(oldest);oldest.remove();}
 const point=doc.createElement('span');point.className='sc54-feedback-point sc54-point-'+kind;
 const logicalW=Math.max(1,Number(canvas.width)||960),logicalH=Math.max(1,Number(canvas.height)||560);
 const logicalX=Number.isFinite(x)?Math.max(0,Math.min(logicalW,x)):logicalW/2,logicalY=Number.isFinite(y)?Math.max(0,Math.min(logicalH,y)):logicalH/2;
 point.style.left=(rect.left-box.left+logicalX/logicalW*rect.width)+'px';
 point.style.top=(rect.top-box.top+logicalY/logicalH*rect.height)+'px';
 point.style.setProperty('--sc54-point-size',String(48+Math.min(30,Math.max(0,Number(damage)||0)))+'px');
 point.addEventListener('animationend',()=>{active.delete(point);point.remove()},{once:true});
 point.addEventListener('animationcancel',()=>{active.delete(point);point.remove()},{once:true});
 host.append(point);active.add(point);
}
function onCue(event){
 if(!motionAllowed()||!app.isConnected)return;
 const detail=event.detail||{},name=String(detail.name||''),kind=category(name);if(!kind)return;
 const now=Date.now(),gap=kind==='impact'?65:kind==='mobility'?95:kind==='reward'?115:kind==='defense'?120:180;
 if(now-(last.get(kind)||0)<gap)return;last.set(kind,now);
 const canvas=findCanvas();if(!canvas?.isConnected)return;
 canvasPulse(canvas,kind);
 addPoint(canvas,kind,detail.x,detail.y,detail.damage);
}
let disposed=false;
root.addEventListener('starcore:cue',onCue);
function clear(){for(const node of active)node.remove();active.clear();if(layer){layer.remove();layer=null;}for(const c of app.querySelectorAll('[class*="sc54-canvas-"]'))for(const name of [...c.classList])if(name.startsWith('sc54-canvas-'))c.classList.remove(name);}
doc.addEventListener('visibilitychange',()=>{if(doc.hidden)clear()});
reduced.addEventListener?.('change',()=>{if(reduced.matches)clear()});
function dispose(){if(disposed)return;disposed=true;root.removeEventListener('starcore:cue',onCue);clear();}
root.addEventListener('pagehide',dispose,{once:true});
root.StarCoreCombatFeedback54=Object.freeze({version:'4.3.20',refresh:()=>{if(motionAllowed())feedbackLayer()},dispose});
})(window);
