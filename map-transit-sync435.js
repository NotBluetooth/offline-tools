/* Public GTFS catalog synchronization. Explicit user-initiated or opted-in,
 * known Wi-Fi only. No unlicensed redistribution or imaginary timetables. */
(function(root){
'use strict';
const BASE='https://api.gtfs-data.jp/v2/',PREFS=Array.from({length:47},(_,i)=>String(i+1).padStart(2,'0')),MAX=96*1024*1024;
const key=f=>'official:'+f.organization_id+'|'+f.feed_id;
function collect(value,rows=[],depth=0){if(depth>6||!value||typeof value!=='object')return rows;if(Array.isArray(value)){for(const x of value)collect(x,rows,depth+1);return rows;}if(typeof value.organization_id==='string'&&typeof value.feed_id==='string'){if(value.organization_id&&value.feed_id)rows.push(value);return rows;}for(const name of ['body','feeds','items','data','results','organizations'])if(value[name])collect(value[name],rows,depth+1);return rows;}
function catalogURL(pref){if(!PREFS.includes(pref))throw Error('都道府県コード不正');return BASE+'feeds?pref='+pref;}
function zipURL(f){return BASE+'organizations/'+encodeURIComponent(f.organization_id)+'/feeds/'+encodeURIComponent(f.feed_id)+'/files/feed.zip?rid=current';}
function dateCoverage(data){const dates=(data.calendar||[]).flatMap(x=>[x.start_date,x.end_date]).concat((data.exceptions||[]).filter(x=>x[1]==='1').map(x=>x[0].split('|').at(-1))).filter(x=>/^\d{8}$/.test(x)).sort();return {start:dates[0]||'',end:dates.at(-1)||''};}
function meta(pack){return {id:pack.id,name:pack.name,source:pack.source||'',license:pack.license||'',savedAt:pack.savedAt||0,bytes:pack.bytes||0,agency:pack.data.label,services:pack.data.services.length,skipped:pack.data.skipped||0,coverage:dateCoverage(pack.data),prefs:pack.prefs||[],rt:pack.rt||'',stops:pack.data.stops.map(s=>({id:s.stop_id,name:s.stop_name||s.stop_id,p:[s.lng,s.lat]}))};}
function normalize(f,pref){return {organization_id:f.organization_id,feed_id:f.feed_id,name:f.feed_name||f.organization_name||f.feed_id,license:f.feed_license||'',prefs:[pref],rt:realtimeURL(f)};}
function realtimeURL(f){const candidates=[];function walk(x,d=0){if(!x||d>5||typeof x!=='object')return;for(const [k,v] of Object.entries(x)){if(typeof v==='string'&&(/trip.?update/i.test(k)||/trip.?updates?\.pb(?:[?#]|$)/i.test(v)||/trip.?update/i.test(String(x.type||x.feed_type||''))&&/url/i.test(k)))candidates.push(v);else if(v&&typeof v==='object')walk(v,d+1);}}walk(f.real_time);for(const url of candidates){try{const u=new URL(url);if(u.protocol==='https:'&&!u.username&&!u.password)return u.href;}catch{}}return '';}
function usable(old,now=Date.now(),refreshDays=7){const today=new Date(now+9*3600000).toISOString().slice(0,10).replace(/-/g,'');return !!old?.savedAt&&now-old.savedAt<refreshDays*86400000&&old.coverage?.end>=today;}
function summary(state,known=[],now=Date.now()){const today=new Date(now+9*3600000).toISOString().slice(0,10).replace(/-/g,''),saved=new Map(known.map(x=>[x.id,x])),ids=Object.keys(state?.feeds||{}),done=ids.filter(id=>state.completed?.[id]&&saved.has(id)).length,expired=ids.filter(id=>saved.has(id)&&!(saved.get(id).coverage?.end>=today)).length,prefs=PREFS.filter(p=>state?.prefs?.[p]==='done').length,errors=Object.keys(state?.errors||{}).length;return {prefs,done,total:ids.length,errors,expired,saved:known.length,complete:prefs===PREFS.length&&done===ids.length&&errors===0&&expired===0&&ids.length>0};}
function newState(){return {schema:1,prefs:{},feeds:{},completed:{},errors:{},started:Date.now(),finished:0};}
async function run({state=newState(),get,parse,save,known,touch=async()=>{},checkpoint,notify=()=>{},signal,wait=ms=>new Promise(r=>setTimeout(r,ms)),refreshDays=7,now=()=>Date.now(),prefCodes=PREFS}){
 if(state.schema!==1)throw Error('同期記録の形式が不正です');
 const stop=()=>{if(signal?.aborted)throw Error('同期を中断しました。保存済みデータは維持します。');};
 const pause=async()=>{stop();await wait(300);stop();};
 for(const pref of prefCodes){stop();if(state.prefs[pref]==='done')continue;notify({phase:'catalog',pref,state});try{const raw=await get(catalogURL(pref),5*1024*1024,signal),doc=JSON.parse(new TextDecoder().decode(raw));if(doc.code!==undefined&&Number(doc.code)!==200)throw Error('公開一覧の応答エラー');const hasList=Array.isArray(doc)||Array.isArray(doc.body)||['feeds','items','data','results','organizations'].some(k=>Array.isArray(doc[k])||Array.isArray(doc.body?.[k]));const rows=collect(doc);if(!rows.length&&!hasList)throw Error('公開一覧の形式が不明です');if(rows.length>10000)throw Error('公開一覧の上限超過');
 for(const row of rows){const f=normalize(row,pref),id=key(f),old=state.feeds[id];state.feeds[id]=old?{...old,...f,prefs:[...new Set([...old.prefs,pref])]}:f;}
 state.prefs[pref]='done';delete state.errors['pref:'+pref];}catch(e){stop();state.errors['pref:'+pref]=String(e.message||e);}await checkpoint(state);await pause();}
 const entries=Object.entries(state.feeds);
 for(const [i,[id,f]] of entries.entries()){stop();const old=await known(id);if(state.completed[id]&&usable(old,now(),refreshDays)){await touch(id,f);continue;}delete state.completed[id];notify({phase:'feed',index:i+1,total:entries.length,name:f.name,state});try{
 if(usable(old,now(),refreshDays)){await touch(id,f);state.completed[id]='current';delete state.errors[id];await checkpoint(state);continue;}
 const source=zipURL(f),bytes=await get(source,MAX,signal);stop();const data=await parse(bytes);stop();await save({id,name:f.name,data,source,license:f.license,prefs:f.prefs,rt:f.rt,savedAt:now(),bytes:bytes.length});state.completed[id]='saved';delete state.errors[id];
 }catch(e){stop();state.errors[id]=String(e.message||e);if(/quota|容量不足|storage/i.test(state.errors[id])){await checkpoint(state);throw Error('保存容量不足。空き容量を確保して再開してください。');}}
 await checkpoint(state);await pause();}
 state.finished=now();await checkpoint(state);return state;
}
const api={PREFS,key,collect,catalogURL,zipURL,meta,dateCoverage,newState,run,summary,usable,realtimeURL,normalize};if(root)root.OFFLINE_TRANSIT_SYNC435=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:null);
