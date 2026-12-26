'use strict';
// Real-device-size rotation, without navigation/reload. Test layout and state, not just CSS presence.
const assert=require('node:assert/strict');
const PORTRAIT={width:390,height:844},LANDSCAPE={width:844,height:390};
module.exports=async function orientation437(browser,origin){
 const ctx=await browser.newContext({viewport:PORTRAIT,isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block',reducedMotion:'reduce'});
 await ctx.addInitScript(()=>localStorage.setItem('offline391-metadata-auto','deny'));
 await ctx.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
 const p=await ctx.newPage();
 p.setDefaultTimeout(12000);
 const consent=async()=>{const d=p.locator('#bgmConsent55[open]');if(await d.count())await d.getByRole('button',{name:'BGMなしで続ける',exact:true}).click();await d.waitFor({state:'hidden'})};
 const rotate=async(v)=>{await p.setViewportSize(v);await p.waitForFunction(land=>matchMedia('(orientation: landscape)').matches===land,v.width>v.height);await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))};
 const inspect=async(selector)=>{
  const loc=p.locator(selector).first();await loc.waitFor({state:'visible'});
  const b=await loc.boundingBox(),w=p.viewportSize().width;
  assert.ok(b&&b.width>0&&b.height>0&&b.x>=-2&&b.x+b.width<=w+2,JSON.stringify({url:p.url(),selector,w,b}));
  const doc=await p.evaluate(()=>({w:innerWidth,scroll:document.documentElement.scrollWidth}));
  assert.ok(doc.scroll<=w+2,JSON.stringify({url:p.url(),selector,...doc}));
 };
 const go=async(url)=>{await p.setViewportSize(PORTRAIT);await p.goto(origin+'/'+url,{waitUntil:'domcontentloaded'});await consent();await p.evaluate(()=>{window.__rotation437='retained'})};
 const cycle=async(url,selector)=>{
  await go(url);await inspect(selector);await rotate(LANDSCAPE);await inspect(selector);await rotate(PORTRAIT);await inspect(selector);
  assert.equal(await p.evaluate(()=>window.__rotation437),'retained');console.log('Rotate '+url+': pass');
 };
 try {
  await go('index.html');await inspect('.at-studio');await p.locator('[data-at-tile="tools"]').click();await inspect('#olDialog[open]');const title=await p.locator('#olDialogTitle').textContent();
  await rotate(LANDSCAPE);await inspect('#olDialog[open]');assert.equal(await p.locator('#olDialogTitle').textContent(),title);
  await p.locator('#olDialog .ol-close').click();await inspect('.at-studio');await rotate(PORTRAIT);await inspect('.at-studio');
  assert.equal(await p.evaluate(()=>window.__rotation437),'retained');console.log('Rotate home and open sheet: pass');
  await go('tools.html#qr');await p.locator('#qrText').fill('OFFLINE rotation 437');await p.locator('#qrMake').click();await inspect('#qrCanvas');
  await rotate(LANDSCAPE);await inspect('#qrCanvas');assert.equal(await p.locator('#qrText').inputValue(),'OFFLINE rotation 437');
  const grid=await p.locator('#qr').evaluate(e=>getComputedStyle(e).display);assert.equal(grid,'grid');
  await rotate(PORTRAIT);await inspect('#qrCanvas');assert.equal(await p.locator('#qrText').inputValue(),'OFFLINE rotation 437');
  await p.locator('[data-tab=roulette]').click();await inspect('#wheel');await rotate(LANDSCAPE);await inspect('#wheel');assert.equal(await p.locator('#roulette').evaluate(e=>getComputedStyle(e).display),'grid');console.log('Rotate QR and roulette with state: pass');
  await go('games.html?game=snake');await inspect('#gamehome38');await rotate(LANDSCAPE);await inspect('#gamehome38');await p.locator('#start38').click();await inspect('.mini436-canvas');
  const marker=await p.locator('.mini436-canvas').evaluate(c=>{c.dataset.rotationTest='same';return [c.width,c.height]});
  await rotate(PORTRAIT);await inspect('.mini436-canvas');assert.deepEqual(await p.locator('.mini436-canvas').evaluate(c=>[c.width,c.height]),marker);assert.equal(await p.locator('.mini436-canvas').getAttribute('data-rotation-test'),'same');console.log('Rotate game title and live surface: pass');
  // Non-game pages and less frequently used standalone pages.
  const failures=[];
  for(const [url,sel] of [
   ['games.html','#nav37'],['connect.html','body>section'],['vault40.html','main'],['profile.html','main'],['ranking.html','main'],
   ['trophies.html','main'],['privacy.html','h1'],['versus.html','body'],['theater.html','main'],['theater-download.html','main'],
   ['theater-online.html','main'],['theater-yt-prep.html','main'],['install.html','main'],['update.html','body'],['field-map-preview.html','.workspace']
  ]){try{await cycle(url,sel)}catch(e){failures.push(url+': '+e.message);console.error('Rotation failure '+url+': '+e.message)}}
  try {await go('map39.html');await inspect('#map');await rotate(LANDSCAPE);await inspect('#map');
  const layout=await p.evaluate(()=>{const m=document.querySelector('#map').getBoundingClientRect(),s=document.querySelector('#searchbox').getBoundingClientRect();return {m:m.right,s:s.left,cols:getComputedStyle(document.querySelector('main')).gridTemplateColumns}});
  assert.ok(layout.m<=layout.s+2,JSON.stringify(layout));await p.locator('#full394').click();await p.locator('body.mapFull394').waitFor();await inspect('#map');await rotate(PORTRAIT);await inspect('#map');await p.locator('#full394').click();await p.locator('body:not(.mapFull394)').waitFor();await inspect('#map');console.log('Rotate map and fullscreen: pass');}catch(e){failures.push('map39.html: '+e.message);console.error('Rotation failure map39.html: '+e.message)}
  try {await go('game.html');await p.waitForFunction(()=>window.__starCoreBooted===true,{timeout:20000});await inspect('#starGame');
  await rotate(LANDSCAPE);await p.waitForFunction(()=>document.documentElement.dataset.scLayout==='landscape');await inspect('#starGame');
  await rotate(PORTRAIT);await p.waitForFunction(()=>document.documentElement.dataset.scLayout==='portrait');await inspect('#starGame');assert.equal(await p.evaluate(()=>window.__rotation437),'retained');console.log('Rotate STAR CORE: pass');}catch(e){failures.push('game.html: '+e.message);console.error('Rotation failure game.html: '+e.message)}
  assert.equal(failures.length,0,failures.join('\n'));
 } finally{await ctx.close()}
};
