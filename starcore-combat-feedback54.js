/* STAR CORE 4.3.22 — canvas-local, HUD-safe event feedback.
   Draws only small rings inside the active game viewport. No global overlay,
   canvas-wide flash, extra game loop, external assets, network or audio. */
(function(root){
'use strict';
const doc=root.document,app=doc?.getElementById('starGame');
if(!doc||!app||app.dataset.sc54FeedbackReady==='1')return;
app.dataset.sc54FeedbackReady='1';
const reduced=typeof root.matchMedia==='function'?root.matchMedia('(prefers-reduced-motion: reduce)'):{matches:false,addEventListener(){}};
const bridge=root.__StarCoreUXBridge;
let disposed=false,layer=null,layerViewport=null;
const last=new Map(),active=new Set(),hapticLast=new Map();
let lastHapticAt=0;
const maxActive=4;
function effectsLevel(){
 try{
  const value=Number(bridge?.effectsLevel?.()??1);
  return Number.isFinite(value)?Math.max(0,Math.min(1,value)):1;
 }catch{return 0}
}
function motionAllowed(){return !disposed&&!doc.hidden&&!reduced.matches&&effectsLevel()>0;}
function category(name){
 if(!name||name==='ui')return null;
 if(/^(slash|hit|heavy|counter|spin|burst|kill|explode|bossfall|damage|prism|element|perfect|warning|terrain433|box433:)/.test(name))return 'impact';
 if(/^(jump|air|land|wave|dash|dodge|charge|burrow|emerge|burrow433|emerge433)$/.test(name))return 'mobility';
 if(/^(gem|pickup|crate|coin|coinScatter433|part433|scroll433|rankUp|rank433:|legendEquip433|legendBreak433|legendDrop433|item433:|gear433:)/.test(name))return 'reward';
 if(/^(guard|shield|shieldStart433|shieldBreak433|shieldEnd433|freeze433|thaw433|stun433|net433|capture433|rescue433|revive433|wingBuff433|buffEnd433|heal433|healBeam433|radar433|smoke433)$/.test(name))return 'defense';
 if(/^(clear|full|start|ready|lose|win|finish|resultBlast433|resultLaunch433|resultLand433|ko433|event433|score433)$/.test(name))return 'stage';
 return null;
}
function hapticFeedback(kind,name){
 if(!kind||doc.hidden)return;
 let prefs={};try{prefs=JSON.parse(root.localStorage?.getItem('offline-settings-v18')||'{}')}catch{return}
 if(prefs.haptics===false)return;
 const native=root.webkit?.messageHandlers?.offlineHaptics;
 const vibration=typeof root.navigator?.vibrate==='function';
 if(!native&& !vibration)return;
 const type=/^(lose|ko433)/.test(name)?'lose':kind;
 const profiles={
  impact:{pattern:15,cooldown:180},
  mobility:{pattern:8,cooldown:250},
  reward:{pattern:[10,22,10],cooldown:400},
  defense:{pattern:11,cooldown:280},
  stage:{pattern:[12,24,12],cooldown:700},
  lose:{pattern:[18,30,8],cooldown:800}
 };
 const profile=profiles[type];if(!profile)return;
 const now=Date.now();
 if(now-lastHapticAt<75||now-(hapticLast.get(type)||0)<profile.cooldown)return;
 try{
  if(native)native.postMessage({type});
  else if(root.navigator.vibrate(profile.pattern)===false)return;
  lastHapticAt=now;hapticLast.set(type,now);
 }catch{/* Unsupported haptics never affect the game loop. */}
}
function visible(el){
 if(!el?.isConnected)return false;
 const style=root.getComputedStyle?.(el),rect=el.getBoundingClientRect();
 return rect.width>0&&rect.height>0&&style?.display!=='none'&&style?.visibility!=='hidden';
}
function findCanvas(){
 const viewport=app.querySelector('.sc457-field-viewport');
 if(!visible(viewport))return null;
 const canvas=viewport.querySelector(':scope > canvas');
 return visible(canvas)?canvas:null;
}
function feedbackLayer(viewport){
 if(layer?.isConnected&&layerViewport===viewport)return layer;
 layer?.remove();
 layer=doc.createElement('div');
 layer.className='sc54-feedback-layer';
 layer.setAttribute('aria-hidden','true');
 viewport.append(layer);
 layerViewport=viewport;
 return layer;
}
function addPoint(canvas,kind,x,y,damage,level){
 const viewport=canvas.closest('.sc457-field-viewport');
 if(!viewport||!visible(viewport)||!visible(canvas))return;
 const rect=canvas.getBoundingClientRect();
 if(!rect.width||!rect.height)return;
 const host=feedbackLayer(viewport);
 const logicalW=Math.max(1,Number(canvas.width)||960),logicalH=Math.max(1,Number(canvas.height)||560);
 const pxW=canvas.offsetWidth||rect.width,pxH=canvas.offsetHeight||rect.height;
 const localX=canvas.offsetLeft||0,localY=canvas.offsetTop||0;
 const hasPosition=Number.isFinite(x)&&Number.isFinite(y);
 const logicalX=hasPosition?Math.max(0,Math.min(logicalW,x)):logicalW/2;
 const logicalY=hasPosition?Math.max(0,Math.min(logicalH,y)):logicalH/2;
 while(active.size>=maxActive){const oldest=active.values().next().value;if(!oldest)break;active.delete(oldest);oldest.remove();}
 const strong=level>=.75;
 const point=doc.createElement('span');
 point.className='sc54-feedback-point sc54-point-'+kind;
 point.style.left=(localX+logicalX/logicalW*pxW)+'px';
 point.style.top=(localY+logicalY/logicalH*pxH)+'px';
 point.style.setProperty('--sc54-point-size',Math.round((strong?42:30)+Math.min(14,Math.max(0,Number(damage)||0)))+'px');
 point.style.setProperty('--sc54-point-duration',strong?'360ms':'250ms');
 point.style.setProperty('--sc54-point-opacity',strong?'.72':'.46');
 point.style.setProperty('--sc54-point-scale',strong?'1.42':'1.2');
 point.addEventListener('animationend',()=>{active.delete(point);point.remove()},{once:true});
 point.addEventListener('animationcancel',()=>{active.delete(point);point.remove()},{once:true});
 host.append(point);active.add(point);
}
function onCue(event){
 if(!app.isConnected)return;
 const detail=event.detail||{},name=String(detail.name||''),kind=category(name);
 hapticFeedback(kind,name);
 if(!motionAllowed())return;
 // Unknown and positionless incidental sounds must not flood the game surface.
 if(!kind)return;
 const hasPosition=Number.isFinite(detail.x)&&Number.isFinite(detail.y);
 if(!hasPosition&&kind!=='stage')return;
 const gap=kind==='impact'?145:kind==='mobility'?230:kind==='reward'?260:kind==='defense'?240:420;
 const now=Date.now();if(now-(last.get(kind)||0)<gap)return;last.set(kind,now);
 const canvas=findCanvas();if(!canvas)return;
 addPoint(canvas,kind,detail.x,detail.y,detail.damage,effectsLevel());
}
root.addEventListener('starcore:cue',onCue);
function clear(){
 for(const node of active)node.remove();
 active.clear();
 if(layer){layer.remove();layer=null;layerViewport=null;}
}
function dispose(){if(disposed)return;disposed=true;root.removeEventListener('starcore:cue',onCue);clear();}
doc.addEventListener('visibilitychange',()=>{if(doc.hidden)clear()});
reduced.addEventListener?.('change',()=>{if(reduced.matches)clear()});
root.addEventListener('pagehide',dispose,{once:true});
root.StarCoreCombatFeedback54=Object.freeze({version:'4.3.22',refresh:()=>!!findCanvas(),dispose});
})(window);
