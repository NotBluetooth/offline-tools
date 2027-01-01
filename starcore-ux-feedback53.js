/* STAR CORE 4.3.19 — complete menu/input feedback. Event-driven only; no extra game loop or network. */
(function(root){
'use strict';
const doc=root.document,app=doc?.getElementById('starGame'),bridge=root.__StarCoreUXBridge;
if(!doc||!app||!bridge||app.dataset.sc53UxReady==='1')return;
app.dataset.sc53UxReady='1';
const reduced=typeof root.matchMedia==='function'?root.matchMedia('(prefers-reduced-motion: reduce)'):{matches:false,addEventListener(){}};
const lastFeedback=new WeakMap();
let lastPanel=null,lastFirst=null,lastMode=app.dataset.mode||'';
let observer=null,modeObserver=null,disposed=false,lastHapticAt=0;
const motionAllowed=()=>{
 if(disposed||doc.hidden||reduced.matches)return false;
 try{return typeof bridge.effectsLevel!=='function'||Number(bridge.effectsLevel())>0}catch{return false}
};
function playUi(){try{bridge.playUi?.()}catch{/* Sound failure must never interrupt a control. */}}
function hapticUi(){
 if(disposed||doc.hidden||typeof root.navigator?.vibrate!=='function')return;
 let prefs={};try{prefs=JSON.parse(root.localStorage?.getItem('offline-settings-v18')||'{}')}catch{return}
 if(prefs.haptics===false)return;
 const now=Date.now();if(now-lastHapticAt<65)return;
 try{if(root.navigator.vibrate(9)!==false)lastHapticAt=now}catch{/* Haptics are optional and must never interrupt gameplay. */}
}
function gameplayControl(button){
 return button.matches('[data-key],[data-ui="sound"],[data-act^="listen-"]')||
  !!button.closest('.actions,.stickZone,.pad,.ft-guest-pad,.ft-guest-toolbar,[data-sc53-no-ux]');
}
function uiControl(button){
 return !!button.closest('.panel,.utility')||
  button.matches('[data-mobile="config"],[data-music],.touchConfig');
}
function pulse(button){
 if(!motionAllowed()||!button?.isConnected)return;
 button.classList.remove('sc53-ux-tap');
 void button.offsetWidth;
 button.classList.add('sc53-ux-tap');
}
function feedback(button){
 if(!button||button.disabled||gameplayControl(button)||!uiControl(button))return;
 const now=Date.now(),previous=lastFeedback.get(button)||0;
 if(now-previous<145)return;
 lastFeedback.set(button,now);
 if(!button.matches('[data-haptic="off"]'))hapticUi();
 playUi();
 pulse(button);
}
app.addEventListener('pointerdown',event=>{
 if(event.button!==0)return;
 const button=event.target?.closest?.('button');
 if(button)feedback(button);
},true);
app.addEventListener('click',event=>{
 const button=event.target?.closest?.('button');
 // detail === 0 covers keyboard, screen-reader and programmatic activation.
 if(button&&event.detail===0)feedback(button);
},true);
app.addEventListener('change',event=>{
 const control=event.target;
 if(!control?.matches?.('select,input[type="range"]')||!control.closest('.panel,.utility'))return;
 if(control.matches('[data-sc53-no-ux]'))return;
 playUi();
 if(motionAllowed()){
  control.classList.remove('sc53-ux-change');
  void control.offsetWidth;
  control.classList.add('sc53-ux-change');
 }
},true);
function animatePanel(){
 if(disposed)return;
 const screen=app.querySelector('.screen'),panel=screen?.querySelector('.panel');
 if(!panel)return;
 const first=panel.firstElementChild;
 if(panel===lastPanel&&first===lastFirst)return;
 lastPanel=panel;lastFirst=first;
 if(!motionAllowed())return;
 panel.classList.remove('sc53-ux-panel-enter');
 void panel.offsetWidth;
 panel.classList.add('sc53-ux-panel-enter');
 const items=[...panel.querySelectorAll('.eyebrow,h1,h2,.panel > p,.choices,.stagecards,.stagecard,.selectfooter,.ft-form,.ft-guest-pad')].slice(0,18);
 items.forEach((node,index)=>{
  node.classList.remove('sc53-ux-enter-item');
  node.style.setProperty('--sc53-ux-delay',Math.min(index,9)*32+'ms');
  node.classList.add('sc53-ux-enter-item');
 });
 const buttons=[...panel.querySelectorAll('button')].slice(0,20);
 buttons.forEach((node,index)=>{
  node.classList.remove('sc53-ux-enter-item');
  node.style.setProperty('--sc53-ux-delay',Math.min(index,10)*24+'ms');
  node.classList.add('sc53-ux-enter-item');
 });
}
function modeChanged(){
 const mode=app.dataset.mode||'';
 if(mode===lastMode)return;
 lastMode=mode;
 if(!motionAllowed())return;
 const stage=app.querySelector('.stage');
 if(!stage)return;
 stage.classList.remove('sc53-ux-stage-enter');
 void stage.offsetWidth;
 stage.classList.add('sc53-ux-stage-enter');
}
const screen=app.querySelector('.screen');
if(typeof root.MutationObserver==='function'&&screen){
 observer=new root.MutationObserver(animatePanel);
 observer.observe(screen,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});
 modeObserver=new root.MutationObserver(modeChanged);
 modeObserver.observe(app,{attributes:true,attributeFilter:['data-mode']});
}
function clearVisualState(){
 app.querySelectorAll('.sc53-ux-tap,.sc53-ux-change,.sc53-ux-panel-enter,.sc53-ux-enter-item,.sc53-ux-stage-enter').forEach(node=>{
  node.classList.remove('sc53-ux-tap','sc53-ux-change','sc53-ux-panel-enter','sc53-ux-enter-item','sc53-ux-stage-enter');
  node.style.removeProperty('--sc53-ux-delay');
 });
}
function dispose(){
 if(disposed)return;
 disposed=true;
 observer?.disconnect();modeObserver?.disconnect();
 clearVisualState();
}
doc.addEventListener('visibilitychange',()=>{if(doc.hidden)clearVisualState();});
root.addEventListener('pagehide',dispose,{once:true});
reduced.addEventListener?.('change',()=>{if(reduced.matches)clearVisualState();});
animatePanel();
root.StarCoreUXFeedback=Object.freeze({version:'4.3.19',refresh:animatePanel,dispose});
})(window);
