/* Offline-first transit UI refinement. Reuses the existing GTFS router and IndexedDB store. */
(()=>{'use strict';
function enhance(){
 const section=document.getElementById('gtfs434'),detail=section?.querySelector(':scope > details');if(!detail||detail.dataset.transit436==='1')return;
 detail.dataset.transit436='1';detail.open=true;detail.classList.add('transit436');const summary=detail.querySelector(':scope > summary');if(summary)summary.textContent='乗換案内';
 const intro=[...detail.children].find(n=>n.tagName==='P'),fromLabel=document.getElementById('gtfsFrom434')?.closest('label');if(!fromLabel)return;
 const manage=document.createElement('details');manage.className='transit436-manage';const ms=document.createElement('summary');ms.textContent='時刻表データの管理・更新';manage.append(ms);const body=document.createElement('div');body.className='transit436-manage-body';manage.append(body);
 let before=true;for(const node of [...detail.children]){if(node===fromLabel)before=false;if(before&&node!==intro&&node!==summary)body.append(node);}
 if(intro){intro.classList.add('transit436-intro');const tag=document.createElement('span');tag.className='transit436-offline';tag.textContent='保存済み時刻表でオフライン検索';intro.append(document.createTextNode(' '),tag);intro.after(manage);}else detail.insertBefore(manage,fromLabel);
 const form=document.createElement('div');form.className='transit436-search';const find=document.getElementById('gtfsFind434'),result=document.getElementById('gtfsResults434');let active=false;
 for(const node of [...detail.children]){if(node===fromLabel)active=true;if(active&&node!==find&&node!==result)form.append(node);}
 detail.insertBefore(form,find);if(find){find.textContent='この条件で経路を検索';find.classList.add('transit436-find');}if(result)result.classList.add('transit436-results');
 const a=document.getElementById('gtfsFrom434'),b=document.getElementById('gtfsTo434');if(a){a.placeholder='例：東京';a.setAttribute('aria-label','出発駅・停留所');}if(b){b.placeholder='例：新宿';b.setAttribute('aria-label','到着駅・停留所');}
 const live=document.createElement('p');live.className='transit436-connectivity';live.setAttribute('role','status');const refresh=()=>{live.textContent=navigator.onLine?'オンライン：保存時刻表で検索できます。運行情報の更新は通信時のみ利用できます。':'オフライン：保存済み時刻表のみで検索します。遅延・運休の最新情報は反映されません。';};refresh();window.addEventListener('online',refresh);window.addEventListener('offline',refresh);form.append(live);
 const old=document.querySelector('#gtfs434 + .route details summary');if(old)old.textContent='鉄道ネットワーク参考（時刻表なし）';
 const style=document.createElement('style');style.textContent=`
 #gtfs434>.transit436{display:block}#gtfs434>.transit436>summary{font-size:1.15rem;font-weight:800;cursor:pointer;padding:14px 4px}
 #gtfs434 .transit436-intro{margin:8px 0 12px;color:var(--muted);font-size:.92rem}
 #gtfs434 .transit436-offline{display:inline-block;margin:4px 0;padding:4px 9px;border-radius:999px;background:var(--soft);color:var(--icon);font-size:.78rem;font-weight:750}
 #gtfs434 .transit436-manage{margin:12px 0;border:1px solid var(--line);border-radius:15px;background:var(--panel);overflow:hidden}
 #gtfs434 .transit436-manage>summary{padding:13px 15px;font-weight:750;cursor:pointer;min-height:48px}
 #gtfs434 .transit436-manage-body{padding:12px;border-top:1px solid var(--line)}
 #gtfs434 .transit436-search{display:grid;gap:11px;padding:15px;border:1px solid var(--line);border-radius:18px;background:var(--panel);box-shadow:var(--shadow)}
 #gtfs434 .transit436-search label{margin:0;font-weight:650}
 #gtfs434 .transit436-search input:not([type=checkbox]),#gtfs434 .transit436-search select{width:100%;margin-top:5px}
 #gtfs434 .transit436-search fieldset{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px 12px;margin:0;padding:12px;border:1px solid var(--line);border-radius:12px}
 #gtfs434 .transit436-search fieldset label{font-weight:500;font-size:.9rem}
 #gtfs434 .transit436-find{width:100%;min-height:52px;margin:12px 0;font-size:1rem;font-weight:800}
 #gtfs434 .transit436-connectivity{margin:0;padding:10px 12px;border-radius:12px;background:var(--soft);font-size:.82rem;color:var(--muted)}
 #gtfs434 .transit436-results{margin:12px 0;padding:0}
 #gtfs434 .transit436-results>p:first-child{padding:14px;border-radius:14px;background:var(--soft);font-weight:800;font-size:1.05rem;font-variant-numeric:tabular-nums}
 #gtfs434 .transit436-results ol{list-style:none;padding:0;margin:12px 0;border-left:3px solid var(--accent)}
 #gtfs434 .transit436-results li{position:relative;margin:0 0 10px 13px;padding:12px;border:1px solid var(--line);border-radius:12px;background:var(--panel);line-height:1.6}
 #gtfs434 .transit436-results li:before{content:'';position:absolute;left:-21px;top:18px;width:9px;height:9px;border-radius:50%;background:var(--accent);border:2px solid var(--bg)}
 #gtfs434 .transit436-results p{font-size:.88rem;color:var(--muted)}
 #gtfs434 .transit436-manage-body .row{display:flex;flex-wrap:wrap;gap:7px}#gtfs434 .transit436-manage-body button{min-height:42px}
 #gtfs434 .transit437-alternative{margin:9px 0;border:1px solid var(--line);border-radius:13px;background:var(--panel);overflow:hidden}\n #gtfs434 .transit437-alternative>summary{padding:12px 14px;cursor:pointer;font-weight:700;line-height:1.55}\n #gtfs434 .transit437-alternative ol{margin:0 12px 12px;padding-left:25px}\n #gtfs434 .transit437-alternative li{font-size:.88rem}\n #gtfs434 .transit437-alternative:focus-within{outline:2px solid var(--accent);outline-offset:2px}\n @media(max-width:380px){#gtfs434 .transit436-search{padding:11px}#gtfs434 .transit436-search fieldset{grid-template-columns:1fr}}
 @media(prefers-reduced-motion:reduce){#gtfs434 *{scroll-behavior:auto!important;transition:none!important}}
 `;document.head.append(style);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',enhance,{once:true});else enhance();
})();