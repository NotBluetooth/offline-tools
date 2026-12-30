const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8'),S=require('../map-transit-sync435.js');
test('all ten standalone entry manifests resolve locally with distinct identity and valid PNG icons',()=>{
 const listing=read('app-hub.html'),files=JSON.parse(read('version.json')).files,ids=new Set(),starts=new Set();
 for(const name of ['map','measure','safety','tools','games','star','media','vault','player','manage']){
  const file='app-'+name+'.webmanifest',m=JSON.parse(read(file)),start=m.start_url.slice(2),icon=m.icons[0].src;
  assert.equal(m.display,'standalone');assert.equal(m.scope,'./');assert.ok(!ids.has(m.id));assert.ok(!starts.has(start));ids.add(m.id);starts.add(start);
  assert.ok(read(start).includes('href="'+file+'"'));assert.ok(read(start).includes('href="'+icon+'"'));assert.ok(listing.includes('href="'+start+'"'));
  const png=fs.readFileSync(path.join(root,icon));assert.equal(png.readUInt32BE(16),512);assert.equal(png.readUInt32BE(20),512);
  for(const p of [file,start,icon,'app-suite.css','app-hub.html'])assert.ok(files.includes('./'+p),p);
 }
 const launcher=read('home-launcher.js');assert.ok(launcher.includes('appSuiteLink()'));assert.ok(launcher.includes("location.search).get('tool')"));
 for(const page of ['app-measure.html','app-safety.html','app-tools.html','app-manage.html','app-player.html'])for(const [,file] of read(page).matchAll(/href="([^"#?]+)(?:[^"]*)"/g))assert.ok(fs.existsSync(path.join(root,file)),file);
});
test('national summary never counts deleted or expired timetable as complete',()=>{
 const state=S.newState();for(const p of S.PREFS)state.prefs[p]='done';state.feeds.a={};state.completed.a='saved';
 assert.equal(S.summary(state,[]).complete,false);
 assert.equal(S.summary(state,[{id:'a',coverage:{end:'20000101'}}]).expired,1);
 assert.equal(S.summary(state,[{id:'a',coverage:{end:'20991231'}}]).complete,true);
});
function fixture({current=null,fail=false,online=true,consent=true}={}){
 const src=read('map-detail393.js').split(' async function saveAtlas(')[1].split(' if(download)download.onclick=')[0];
 const calls=[],states=[],messages=[],ctx={largeController:null,input:{disabled:false},onlineAvailable:true,navigator:{onLine:online,connection:{type:'wifi'}},confirm:()=>consent,AbortController,controls(){},cancel:{},window:{addEventListener(){},removeEventListener(){},OFFLINE_RASTER395:{useVector(){}},OFFLINE_WAIT:{start(){return{update(){},finish(...x){calls.push(x)}}}}},largeAdapter:{getActive:async()=>current,stats:async()=>({stored:573505015})},compact:{isKnown:()=>true,install:async()=>{calls.push('map');}},compactMeta:{},options:()=>({}),lib:{open:async()=>({})},register(){},activate(){},update(){},bar:null,setState:(...x)=>states.push(x),set:x=>messages.push(x),navAPI:()=>({save:async({signal,allowed})=>{assert.ok(signal);assert.ok(allowed());calls.push('gtfs');if(fail)throw Error('test failure');return {complete:true}}}),showNav(){},navText:()=>'',refreshNav:async()=>{},$(){return {scrollIntoView(){}}},topSave:{}};
 const fn=vm.runInNewContext('(async function saveAtlas('+src+')',ctx);return{fn,calls,states,messages,ctx};
}
test('one operation saves map first, then public timetable; existing map does not download again',async()=>{
 let x=fixture();await x.fn({navigation:true});assert.deepEqual(x.calls.slice(0,2),['map','gtfs']);assert.equal(x.states.at(-1)[0],'ready');assert.equal(x.ctx.largeController,null);
 x=fixture({current:{datasetVersion:'existing'}});await x.fn({navigation:true,keepMap:true});assert.equal(x.calls[0],'gtfs');assert.ok(!x.calls.includes('map'));
});
test('partial timetable failure keeps already saved map available; offline/declined operation does nothing',async()=>{
 let x=fixture({fail:true});await x.fn({navigation:true});assert.equal(x.states.at(-1)[0],'ready');assert.match(x.messages.at(-1),/地図は保存済み/);
 for(const options of [{online:false},{consent:false}]){x=fixture(options);await x.fn({navigation:true});assert.deepEqual(x.calls,[]);}
});
