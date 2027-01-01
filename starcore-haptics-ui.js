(function(root){
 'use strict';
 const key='offline-settings-v18';
 const host=document.querySelector('#starGame .utility');
 if(!host||host.querySelector('.sc-haptics-entry'))return;
 const style=document.createElement('style');
 style.textContent='#starGame .sc-haptics-entry{position:relative;display:inline-flex;align-items:center;visibility:visible}#starGame .sc-haptics-open{min-height:34px;padding:5px 8px;border:1px solid #54728c;border-radius:8px;background:#172b3e;color:#f2f8ff;font:inherit;font-size:11px}#starGame .sc-haptics-panel{position:absolute;z-index:30;top:calc(100% + 8px);right:0;width:min(270px,calc(100vw - 24px));display:grid;gap:10px;padding:12px;border:1px solid #54728c;border-radius:12px;background:#101e32;color:#f2f8ff;box-shadow:0 8px 24px #0009;text-align:left}#starGame .sc-haptics-panel[hidden]{display:none!important}#starGame .sc-haptics-panel label{display:flex;align-items:center;gap:9px;font-size:13px}#starGame .sc-haptics-panel input{width:20px;height:20px}#starGame .sc-haptics-panel button{min-height:38px;border:1px solid #54728c;border-radius:8px;background:#23465b;color:#fff;font:inherit}#starGame .sc-haptics-panel p{margin:0;color:#b8cfdf;font-size:12px;line-height:1.5}#starGame.touchMode[data-mode="menu"] .utility .sc-haptics-entry{visibility:visible}';
 document.head.append(style);
 function readPrefs(){
  try{const value=JSON.parse(root.localStorage.getItem(key)||'{}');return value&&typeof value==='object'?value:{}}catch{return {}}
 }
 function savePrefs(value){
  try{root.localStorage.setItem(key,JSON.stringify(value));return true}catch{return false}
 }
 const entry=document.createElement('div');
 entry.className='sc-haptics-entry';
 entry.innerHTML='<button type="button" class="sc-haptics-open" aria-expanded="false" aria-controls="scHapticsPanel">📳 振動</button><div class="sc-haptics-panel" id="scHapticsPanel" hidden><label class="sc-haptics-toggle"><input id="scHapticsEnabled" type="checkbox"> 振動フィードバックを有効にする</label><button type="button" id="scHapticsTest" data-haptic="off">振動を試す</button><p id="scHapticsStatus" role="status" aria-live="polite">振動は対応する端末で動作します。</p></div>';
 host.append(entry);
 const open=entry.querySelector('.sc-haptics-open');
 const panel=entry.querySelector('.sc-haptics-panel');
 const toggle=entry.querySelector('#scHapticsEnabled');
 const test=entry.querySelector('#scHapticsTest');
 const status=entry.querySelector('#scHapticsStatus');
 function enabled(){return readPrefs().haptics!==false}
 function refresh(){
  const on=enabled();
  toggle.checked=on;
  open.textContent=on?'📳 振動 ON':'📴 振動 OFF';
  open.setAttribute('aria-pressed',String(on));
 }
 function statusForUnsupported(){
  const ios=/iPad|iPhone|iPod/.test(root.navigator?.userAgent||'');
  return ios?'iPhoneのSafari／ホーム画面版では任意の振動に非対応です。iPhoneネイティブ版で利用できます。':'このブラウザーは端末振動に対応していません。';
 }
 open.addEventListener('click',()=>{
  panel.hidden=!panel.hidden;
  open.setAttribute('aria-expanded',String(!panel.hidden));
 });
 toggle.addEventListener('change',()=>{
  const prefs=readPrefs();prefs.haptics=toggle.checked;
  if(!savePrefs(prefs)){status.textContent='設定を保存できませんでした。';refresh();return}
  refresh();
  if(toggle.checked&&root.OfflineNativeHaptics?.supported?.())root.OfflineNativeHaptics.play('toggle');
  status.textContent=toggle.checked?'振動を有効にしました。':'振動を無効にしました。';
 });
 test.addEventListener('click',()=>{
  if(!enabled()){status.textContent='先に振動をONにしてください。';return}
  if(!root.OfflineNativeHaptics?.supported?.()){status.textContent=statusForUnsupported();return}
  status.textContent=root.OfflineNativeHaptics.play('test')?'テスト振動を送信しました。':'端末が振動を受け付けませんでした。';
 });
 let lastTapAt=0;
 document.addEventListener('pointerdown',event=>{
  const target=event.target instanceof Element?event.target.closest('#starGame button'):null;
  if(!target||target.disabled||target.dataset.haptic==='off'||!enabled()||!root.OfflineNativeHaptics?.supported?.())return;
  const now=Date.now();if(now-lastTapAt<110)return;lastTapAt=now;
  root.OfflineNativeHaptics.play('tap',8);
 },{capture:true,passive:true});
 refresh();
})(typeof window!=='undefined'?window:globalThis);
