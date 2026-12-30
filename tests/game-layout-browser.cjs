'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const portrait={width:390,height:844},landscape={width:844,height:390},small={width:320,height:568},shortLand={width:568,height:320};
const html=fs.readFileSync(path.join(root,'games.html'),'utf8');
const list=html.split('const games38=[')[1].split('];')[0];
const ids=[...list.matchAll(/\{id:'([^']+)',name:/g)].map(m=>m[1]);
assert.ok(ids.length>=25,'The full registry, not a hand-picked sample, must be checked');
async function gameLayoutBrowser(browser,origin){
 const failures=[];
 const ctx=await browser.newContext({viewport:portrait,isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block',reducedMotion:'reduce'});
 await ctx.addInitScript(()=>localStorage.setItem('offline391-metadata-auto','deny'));
 await ctx.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
 const p=await ctx.newPage();p.setDefaultTimeout(12000);
 let errors=[];p.on('pageerror',e=>errors.push(e.stack||e.message));
 const consent=async()=>{const d=p.locator('#bgmConsent55[open]');if(await d.count())await d.getByRole('button',{name:'BGMなしで続ける',exact:true}).click();await d.waitFor({state:'hidden'})};
 const rotate=async(v)=>{
  await p.setViewportSize(v);
  await p.waitForFunction(({width,height})=>parseInt(getComputedStyle(document.documentElement).getPropertyValue('--gv-width'))===width&&parseInt(getComputedStyle(document.documentElement).getPropertyValue('--gv-height'))===height,v);
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
 };
 const inside=(r,v)=>r&&r.width>0&&r.height>0&&r.x>=-2&&r.y>=-2&&r.x+r.width<=v.width+2&&r.y+r.height<=v.height+2;
 const surface=async(selector,v)=>{const loc=p.locator(selector).first();await loc.waitFor({state:'visible'});const r=await loc.boundingBox();assert.ok(inside(r,v),JSON.stringify({selector,v,r}));return loc};
 try{
  for(const id of ids){
   try{
    errors=[];await p.setViewportSize(portrait);
    await p.goto(origin+'/games.html?game='+id,{waitUntil:'domcontentloaded'});await consent();
    await p.locator('#start38').click();
    const host=id==='castlemerge'?'#castle-game-dialog[open]':'#play37:not([hidden])';
    await p.locator(host).waitFor();
    if(id==='dice')await p.locator('#actions37 button').filter({hasText:'D6'}).click();
    if(id==='coin')await p.locator('#actions37 button').filter({hasText:'投げる'}).click();
    if(id==='wolf')await p.locator('#actions37 button').filter({hasText:'役職を見る'}).click();
    await p.evaluate(selector=>{document.querySelector(selector).dataset.layoutProbe='keep';localStorage.setItem('offline-layout-regression-probe','retained')},host);
    for(const v of [portrait,landscape,small,shortLand,portrait]){
     await rotate(v);await surface(host,v);
     if(id!=='castlemerge'){
      const stage=p.locator('#stage37');
      if(id==='wolf')await surface('#msg37',v);
      else {await surface('#stage37',v);assert.ok(await stage.evaluate(e=>e.childElementCount>0),'game did not mount');}
      const shapes=await stage.evaluate(el=>[...el.querySelectorAll('canvas,.grid37,.sdk53-board,.mini436-moles')].filter(e=>e.getBoundingClientRect().width>0).map(e=>{const r=e.getBoundingClientRect();return {width:r.width,height:r.height,visible:r.bottom>0&&r.top<innerHeight,tag:e.tagName,cls:e.className}}));
      assert.ok(shapes.every(r=>r.width<=v.width+2&&r.height>0&&r.visible),JSON.stringify({id,v,shapes}));
      const action=p.locator('#actions37:not([hidden]) button:visible').first();if(await action.count()){await action.scrollIntoViewIfNeeded();assert.ok(inside(await action.boundingBox(),v),'action outside viewport')}
     }
     assert.equal(await p.locator(host).getAttribute('data-layout-probe'),'keep','rotation rebuilt the active game');
     assert.equal(await p.evaluate(()=>localStorage.getItem('offline-layout-regression-probe')),'retained','rotation changed storage');
    }
    assert.deepEqual(errors,[]);console.log('Live game portrait/landscape/compact/return: '+id+' passed');
   }catch(e){failures.push(id+': '+e.message);console.error(failures.at(-1))}
  }
  // Actual field match, not only title/practice. The crop wrapper is the visible world;
  // its canvas is intentionally larger and clipped to preserve sprite proportions.
  try{
   errors=[];await p.setViewportSize(portrait);await p.goto(origin+'/game.html',{waitUntil:'domcontentloaded'});await consent();
   await p.waitForFunction(()=>window.__starCoreBooted===true);
   await p.evaluate(()=>window.__fieldTrial.start({count:4,duration:300,legend:'none',cpuDifficulty:1}));
   await p.locator('#starGame.sc457-wide').waitFor({timeout:25000});
   const field=await p.evaluate(()=>window.__fieldTrial.inspect());
   assert.equal(field.phase,'field');
   for(const v of [portrait,landscape,small,shortLand,portrait]){
    await rotate(v);await p.waitForTimeout(400);await surface('#starGame',v);
    const world=await surface('#starGame.sc457-wide .sc457-field-viewport',v);
    const wr=await world.boundingBox();assert.ok(wr.width>=160&&wr.height>=64,JSON.stringify({v,wr}));
    const hud=await surface('.sc456-layer:not([hidden]) .sc456-hud',v);const hr=await hud.boundingBox();assert.ok(hr.y+hr.height<=wr.y+2,'HUD overlaps field');
    for(const el of await p.locator('#starGame .actions button:visible,#starGame .stickZone:visible').all()){
     const r=await el.boundingBox();assert.ok(inside(r,v),JSON.stringify({v,r}));
    }
    const current=await p.evaluate(()=>window.__fieldTrial.inspect());assert.equal(current.phase,field.phase);assert.ok(current.time<=field.time+1);
   }
   assert.deepEqual(errors,[]);console.log('Live STAR CORE Field Trial rotation: passed');
  }catch(e){failures.push('STAR CORE Field Trial: '+e.message);console.error(failures.at(-1))}
  assert.equal(failures.length,0,failures.join('\n'));
 }finally{await ctx.close()}
}
module.exports=gameLayoutBrowser;
