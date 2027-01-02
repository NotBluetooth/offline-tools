/* OFFLINE 4.1 UI controller. Never delays actions or starts network requests. */
(()=>{'use strict';
const root=document.documentElement,body=document.body,nav=window.navigator,$=id=>document.getElementById(id);
const pages={'index.html':'home','':'home','tools.html':'tools','map39.html':'map','vault40.html':'vault','games.html':'games','versus.html':'versus','game.html':'star','connect.html':'connect','privacy.html':'privacy','update.html':'update','install.html':'install'};
const route=pages[location.pathname.split('/').pop()]||'other',key='offline-ui41-style',reduce=matchMedia('(prefers-reduced-motion: reduce)');
const read=(k,f)=>{try{return JSON.parse(localStorage.getItem(k)||'null')??f}catch{return f}};
const stored=k=>{try{return localStorage.getItem(k)}catch{return null}};
let style=stored(key)==='calm'?'calm':'rich';
root.classList.add('ui41');root.dataset.ui41Page=route;
function motionMode(motion,low,reduced,choice,hidden,emergency){return motion==='off'||reduced||hidden||emergency?'off':low||choice==='calm'?'calm':'rich'}

const hapticProfiles=Object.freeze({
 tap:{pattern:8,cooldown:110},
 toggle:{pattern:12,cooldown:160},
 test:{pattern:22,cooldown:0}
});
const iosNativeSwitchHaptics=(()=>{
 const ua=nav?.userAgent||'';
 const version=ua.match(/CPU iPhone OS (\d+)[_.]/i);
 return /iPhone/i.test(ua)&&/AppleWebKit/i.test(ua)&&(!version||Number(version[1])>=18);
})();
let lastNativeHapticAt=0,lastNativeHapticTarget=null;
if(iosNativeSwitchHaptics){
 root.classList.add('ui41-ios-haptics');
 const nativeStyle=document.createElement('style');
 nativeStyle.textContent=`
 .ui41-ios-haptic-host{position:relative!important}
 .ui41-ios-haptic-proxy{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;max-width:none!important;margin:0!important;padding:0!important;opacity:0!important;z-index:2147483647!important;pointer-events:auto!important;cursor:pointer!important;touch-action:auto!important}
 html.ui41-ios-haptics .prefrow input[type="checkbox"][switch]{width:42px!important;height:26px!important;max-width:none!important}
 `;
 document.head?.append(nativeStyle);
}
let lastHapticAt=0;
const hapticGroups=new Map();
function hapticsEnabled(){const p=read('offline-settings-v18',{});return p.haptics!==false}
function hapticsSupported(){return typeof nav?.vibrate==='function'||iosNativeSwitchHaptics}
function hapticsBlocked(target){
 if(emergency())return true;
 if(!target)return false;
 return target.id==='showSOS'||!!target.closest?.('[data-haptic="off"],[data-haptic="none"],.emergency,.desk-urgent,.desk-urgent-shortcut,#deskSkipMotion,.desk-page-skip');
}
function triggerHaptic(kind='tap',target=null){
 const profile=hapticProfiles[kind];
 if(!profile||!hapticsEnabled()||typeof nav?.vibrate!=='function'||document.hidden||hapticsBlocked(target))return false;
 const now=Date.now();
 if(now-lastHapticAt<80||now-(hapticGroups.get(kind)||0)<profile.cooldown)return false;
 try{
  const accepted=nav.vibrate(profile.pattern);
  if(accepted===false)return false;
  lastHapticAt=now;hapticGroups.set(kind,now);return true;
 }catch{return false}
}
function tapHaptic(target){
 if(!target||target.disabled||target.getAttribute('aria-disabled')==='true'||hapticsBlocked(target))return false;
 const toggle=target.matches('input[type="checkbox"],input[type="radio"],select,[role="switch"]');
 return triggerHaptic(toggle?'toggle':'tap',target);
}
window.OfflineHaptics=Object.freeze({
 supported:hapticsSupported,
 enabled:hapticsEnabled,
 test:()=>iosNativeSwitchHaptics?(hapticsEnabled()&&lastNativeHapticTarget===$('testHaptics')&&Date.now()-lastNativeHapticAt<1500):triggerHaptic('test'),
 tap:tapHaptic
});
document.addEventListener('pointerdown',event=>{
 if(event.button!==0)return;
 const target=event.target instanceof Element?event.target.closest('button,a[href],input[type="checkbox"],input[type="radio"],select,[role="button"],[role="switch"]'):null;
 if(target)tapHaptic(target);
},{capture:true,passive:true});
document.addEventListener('click',event=>{
 if(event.detail!==0)return;
 const target=event.target instanceof Element?event.target.closest('button,a[href],input[type="checkbox"],input[type="radio"],select,[role="button"],[role="switch"]'):null;
 if(target)tapHaptic(target);
},{capture:true,passive:true});

function emergency(){return route==='home'&&(body.classList.contains('emergency33')||document.querySelector('#deskStage[data-zone="6"]')||typeof page==='string'&&typeof emergency19!=='undefined'&&emergency19.has(page))}
const nativeHapticInputs=new WeakMap(),nativeHapticHosts=new Set();
const nativeControlSelector='button,a.action,a.tile,a.game-link';
const nativePreferenceSelector='input[type="checkbox"][data-pref],input[type="checkbox"][data-opt19]';
function nativeHapticBlocked(target){
 if(emergency()||!target||target.id==='showSOS')return true;
 if(target.closest?.('[data-haptic="none"],.emergency,.desk-urgent,.desk-urgent-shortcut,#deskSkipMotion,.desk-page-skip'))return true;
 return target.id!=='testHaptics'&&!!target.closest?.('[data-haptic="off"]');
}
function nativeHapticEligible(target){
 if(!iosNativeSwitchHaptics||!hapticsEnabled()||!target?.isConnected||!target.matches?.(nativeControlSelector))return false;
 if(target.matches(':disabled')||target.getAttribute('aria-disabled')==='true'||nativeHapticBlocked(target))return false;
 if(target.matches('a[href]')){
  if(target.hasAttribute('download')||(target.target&&target.target!=='_self'))return false;
  try{if(new URL(target.href,location.href).origin!==location.origin)return false}catch{return false}
  if(getComputedStyle(target).display==='inline')return false;
 }
 if(target.querySelector('button,a[href],input:not(.ui41-ios-haptic-proxy),select,textarea,[role="button"],[role="switch"]'))return false;
 return true;
}
function removeNativeHapticProxy(target){
 const record=nativeHapticInputs.get(target);
 if(record){record.input.remove();if(record.hostClass)target.classList.remove('ui41-ios-haptic-host');nativeHapticInputs.delete(target)}
 nativeHapticHosts.delete(target);
}
function installNativeHapticProxy(target){
 if(nativeHapticInputs.has(target)||!nativeHapticEligible(target))return;
 const input=document.createElement('input');
 input.type='checkbox';input.setAttribute('switch','');input.className='ui41-ios-haptic-proxy';
 input.tabIndex=-1;input.setAttribute('aria-hidden','true');input.autocomplete='off';
 const hostClass=getComputedStyle(target).position==='static';
 if(hostClass)target.classList.add('ui41-ios-haptic-host');
 input.addEventListener('click',event=>event.stopPropagation());
 input.addEventListener('change',event=>{
  event.stopPropagation();
  lastNativeHapticAt=Date.now();lastNativeHapticTarget=target;
  if(target.isConnected&&!target.matches(':disabled')&&target.getAttribute('aria-disabled')!=='true')target.click();
  input.blur();
 });
 target.append(input);
 nativeHapticInputs.set(target,{input,hostClass});nativeHapticHosts.add(target);
}
function syncNativeHapticControls(scope=document){
 if(!iosNativeSwitchHaptics)return;
 const node=scope?.nodeType===1||scope?.nodeType===9?scope:document,enabled=hapticsEnabled();
 for(const target of [...nativeHapticHosts])if(!target.isConnected||!enabled||!nativeHapticEligible(target))removeNativeHapticProxy(target);
 const prefs=[];
 if(node.matches?.(nativePreferenceSelector))prefs.push(node);
 for(const input of node.querySelectorAll?.(nativePreferenceSelector)||[])prefs.push(input);
 for(const input of prefs){if(enabled)input.setAttribute('switch','');else input.removeAttribute('switch')}
 if(!enabled)return;
 const controls=[];
 if(node.matches?.(nativeControlSelector))controls.push(node);
 for(const target of node.querySelectorAll?.(nativeControlSelector)||[])controls.push(target);
 for(const target of controls)installNativeHapticProxy(target);
}
const nativeHapticObserver=new MutationObserver(records=>{
 for(const record of records){
  if(record.type==='attributes'){syncNativeHapticControls(record.target);continue}
  for(const node of record.addedNodes)if(node.nodeType===1)syncNativeHapticControls(node);
 }
});
nativeHapticObserver.observe(body,{childList:true,subtree:true,attributes:true,attributeFilter:['disabled','aria-disabled','data-haptic','class']});
function sync(){const opt=read('offline19-options',{}),pref=read('offline-settings-v18',{}),intensity=Number(stored('offline-motion-intensity')??100),motion=intensity===0?'off':root.dataset.motion19||opt.motion,low=stored('offline19-power')==='low'||opt.power==='low'||intensity>0&&intensity<=25;root.dataset.ui41Motion=motionMode(motion,low,reduce.matches,style,document.hidden,!!emergency());const colors={mint:'#12695d',blue:'#245d9b',purple:'#6b439e',orange:'#a24b22'};root.style.setProperty('--ui-action',colors[opt.accent]||'#235840');root.dataset.ui41Theme=pref.theme==='dark'||pref.theme==='light'?pref.theme:'auto';const control=$('ui41Style');if(control)control.value=style;syncNativeHapticControls(document)}
const timers=new WeakMap(),activeEffects=new Set(),classes=['ui41-tap','ui41-in','ui41-result','ui41-button-tap','ui41-paper-in'];
function clearEffect(el){const state=timers.get(el);if(state){clearTimeout(state.timer);cancelAnimationFrame(state.frame);timers.delete(el)}activeEffects.delete(el);for(const c of classes)el.classList.remove(c)}
function animate(el,cls,ms=520){
 if(!el?.isConnected||root.dataset.ui41Motion!=='rich'||emergency()||document.hidden)return;
 const repeated=timers.has(el);clearEffect(el);
 const state={timer:0,frame:0};timers.set(el,state);activeEffects.add(el);
 const play=()=>{if(timers.get(el)!==state)return;if(!el.isConnected||document.hidden||root.dataset.ui41Motion!=='rich'||emergency()){clearEffect(el);return}el.classList.add(cls);state.timer=setTimeout(()=>clearEffect(el),ms)};
 if(repeated)state.frame=requestAnimationFrame(()=>{state.frame=requestAnimationFrame(play)});else play();
}
function clearInactiveEffects(){if(document.hidden||root.dataset.ui41Motion!=='rich'||emergency())for(const el of [...activeEffects])clearEffect(el)}
function create(tag,txt){const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;return n}
function settings(){const d=$('deskAccess32');if(!d||$('ui41Style'))return;const label=create('label');label.className='ui41-mode';label.append(create('span','遊び心の演出'));const select=create('select');select.id='ui41Style';for(const [value,text] of [['rich','豊か（カード・スタンプ・紙の演出）'],['calm','控えめ（短い演出）']]){const o=create('option',text);o.value=value;select.append(o)}select.value=style;select.addEventListener('change',()=>{style=select.value==='calm'?'calm':'rich';try{localStorage.setItem(key,style)}catch{}sync()});label.append(select);d.append(label)}
function syncTabs(){if(route!=='tools')return;for(const b of document.querySelectorAll('nav button[data-tab]')){const section=$(b.dataset.tab);if(section)b.setAttribute('aria-pressed',String(!section.hidden))}}
function homeRefresh(){sync();settings();window.OfflineMotionScenes?.desk($('deskStage'));if(window.OfflineMenu420)window.OfflineMenu420.home($('deskStage'));else window.OfflineJuice?.desk($('deskStage'));window.OfflineMotionScenes?.settings($('deskAccess32'))}
function observe(id,fn,options={childList:true}){const e=$(id);if(e)new MutationObserver(fn).observe(e,options)}
function appear(e){if(e&&!e.hidden)animate(e,route==='tools'||route==='vault'?'ui41-paper-in':'ui41-in',320)}
// Observe only selected containers; no global animation of GPS readings or gameplay boards.
if(route==='home'){
 let scheduled=false;
 const refresh=()=>{if(scheduled)return;scheduled=true;requestAnimationFrame(()=>{scheduled=false;homeRefresh()})};
 observe('home',changes=>{if(changes.some(m=>m.target===$('home')))refresh();else if(changes.some(m=>m.target.id==='deskResults')){const r=$('deskResults');if(r?.childElementCount){if(window.OfflineMenu420)window.OfflineMenu420.filter(r);else appear(r)}}},{childList:true,subtree:true});
 new MutationObserver(sync).observe(root,{attributes:true,attributeFilter:['data-motion19','data-theme','data-zoom19']});
 new MutationObserver(sync).observe(body,{attributes:true,attributeFilter:['class']});
 homeRefresh();
}
if(route==='tools'){
 syncTabs();for(const id of ['qr','image','video','roulette'])observe(id,()=>{syncTabs();appear($(id))},{attributes:true,attributeFilter:['hidden']});
}
if(route==='games')observe('gamehome38',()=>appear($('gamehome38')),{attributes:true,attributeFilter:['hidden']});
if(route==='vault'){
 for(const id of ['editor','preview'])observe(id,()=>appear($(id)),{attributes:true,attributeFilter:['hidden']});
 observe('results',()=>{const out=$('results');if(out?.childElementCount)appear(out)});
}
if(route==='map'){observe('manager',()=>appear($('manager')),{attributes:true,attributeFilter:['hidden']});observe('results',()=>{const out=$('results');if(out?.childElementCount)appear(out)});}
// Only explicit result updates trigger feedback, never errors or live sensor output.
const statusIds=route==='tools'?['qrStatus','imageStatus','videoStatus','winner']:route==='vault'?['status']:route==='connect'?['result']:[];
for(const id of statusIds)observe(id,()=>{const e=$(id),t=e?.textContent.trim()||'';if(id==='winner'&&t||/^(資料を端末内に保存しました|資料を削除しました|書き出しを開始しました|コピーしました|生成しました|変換完了|保存しました|完了|作成しました)/.test(t))animate(e,'ui41-result')},{childList:true,characterData:true,subtree:true});
document.addEventListener('click',e=>{const raw=e.target instanceof Element?e.target:null;const t=raw?(raw.matches('.ui41-ios-haptic-proxy')?raw.parentElement:raw.closest('button,a,input[type=checkbox]')):null;if(!t||t.disabled||t.getAttribute('aria-disabled')==='true'||emergency()||t.closest('.desk-urgent,.desk-urgent-shortcut,#deskSkipMotion,.desk-page-skip'))return;if(t.matches('.desk-choice,.tile,.game-link,input[type=checkbox]')&&(route==='home'||route==='vault'||route==='tools'))animate(t,'ui41-tap');else if(route==='tools'&&t.matches('nav button,section button')||route==='vault'&&t.matches('button')||route==='games'&&t.closest('#nav37,#gamehome38')||route==='map'&&t.closest('#searchbox,#mapLaunch395,#manager')||route==='versus'&&t.closest('#lobby'))animate(t,'ui41-button-tap',260)},{capture:true,passive:true});
window.addEventListener('offline-motion-intensity-change',sync);document.addEventListener('change',()=>sync(),{passive:true});
document.addEventListener('visibilitychange',()=>{sync();clearInactiveEffects()});window.addEventListener('pageshow',()=>{sync();if(route==='home')homeRefresh();syncTabs()});window.addEventListener('storage',e=>{if(e.key===key)style=stored(key)==='calm'?'calm':'rich';sync()});reduce.addEventListener?.('change',()=>{sync();clearInactiveEffects()});window.addEventListener('pagehide',()=>{for(const el of [...activeEffects])clearEffect(el)});sync();
if(window.__OFFLINE_UI41_TEST__)window.__offlineUI41={motionMode,hapticProfiles,hapticsEnabled,hapticsSupported,triggerHaptic,iosNativeSwitchHaptics,nativeHapticEligible,installNativeHapticProxy,syncNativeHapticControls};
})();
