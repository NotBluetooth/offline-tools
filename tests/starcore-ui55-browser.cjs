'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright-core');
const root=path.resolve(__dirname,'..');
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.png':'image/png','.mp3':'audio/mpeg','.bin':'application/octet-stream'};
const server=http.createServer((req,res)=>{
  const url=new URL(req.url,'http://127.0.0.1');
  const target=path.resolve(root,'.'+(url.pathname==='/'?'/game.html':url.pathname));
  if(!target.startsWith(root+path.sep)||!fs.existsSync(target)||!fs.statSync(target).isFile()){
    res.writeHead(404);res.end();return;
  }
  res.writeHead(200,{'Content-Type':mime[path.extname(target)]||'application/octet-stream'});
  fs.createReadStream(target).pipe(res);
});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const origin='http://127.0.0.1:'+server.address().port;
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']});
  try{
    const cases=[
      {w:320,h:568,mobile:true},
      {w:390,h:844,mobile:true},
      {w:844,h:390,mobile:true},
      {w:1280,h:800,mobile:false}
    ];
    for(const c of cases){
      const context=await browser.newContext({
        viewport:{width:c.w,height:c.h},deviceScaleFactor:1,isMobile:c.mobile,
        hasTouch:c.mobile,reducedMotion:'reduce',serviceWorkers:'block'
      });
      await context.route('**/*',route=>route.request().url().startsWith(origin+'/')?route.continue():route.abort());
      const page=await context.newPage(),errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.goto(origin+'/game.html',{waitUntil:'domcontentloaded'});
      await page.waitForFunction(()=>window.__starCoreBooted===true,{timeout:20000});

      // Startup is the wooden command desk, not the chapter grid.
      const desk=page.locator('#starGame .screen.sc09-desk:not([hidden])');
      await desk.waitFor({state:'visible',timeout:10000});
      const deskInfo=await page.evaluate(()=>{
        const root=document.querySelector('#starGame'),screen=root.querySelector('.screen.sc09-desk:not([hidden])'),panel=screen.querySelector('.panel');
        const r=screen.getBoundingClientRect(),p=panel.getBoundingClientRect(),style=getComputedStyle(screen);
        const cards=[...screen.querySelectorAll('.sc09-card')].map(b=>{const q=b.getBoundingClientRect();return {key:b.dataset.desk,x:q.x,y:q.y,w:q.width,h:q.height};});
        return {touch:root.classList.contains('touchMode'),position:style.position,screen:{x:r.x,y:r.y,w:r.width,h:r.height},panel:{x:p.x,y:p.y,w:p.width,h:p.height},cards,bodyScrollWidth:document.documentElement.scrollWidth,width:innerWidth,height:innerHeight};
      });
      assert.deepEqual(deskInfo.cards.map(x=>x.key).sort(),['online','sound','story','trial'],JSON.stringify(deskInfo));
      assert.ok(deskInfo.cards.every(x=>x.w>=44&&x.h>=44&&x.x>=-1&&x.y>=-1&&x.x+x.w<=c.w+2&&x.y+x.h<=c.h+2),JSON.stringify(deskInfo));
      if(c.mobile){
        assert.equal(deskInfo.position,'absolute','wooden command desk must share the rotated game root coordinate system');
        assert.ok(Math.abs(deskInfo.screen.x)<=1&&Math.abs(deskInfo.screen.y)<=1,JSON.stringify(deskInfo));
        assert.ok(deskInfo.screen.w>=c.w-1&&deskInfo.screen.h>=c.h-1,JSON.stringify(deskInfo));
      }
      // Manual portrait -> landscape rotation must rotate the overlay with #starGame.
      if(c.mobile&&c.w<c.h){
        const rotateButton=page.locator('#starGame .sc-rotate-controls button').first();
        await rotateButton.waitFor({state:'visible',timeout:5000});
        await rotateButton.evaluate(el=>el.click());
        await page.waitForFunction(()=>document.documentElement.dataset.scRotated==='1',{timeout:5000});
        await page.waitForTimeout(120);
        const rotatedDesk=await page.evaluate(()=>{
          const root=document.querySelector('#starGame'),screen=root.querySelector('.screen.sc09-desk:not([hidden])'),r=screen.getBoundingClientRect(),s=getComputedStyle(screen);
          const rr=root.getBoundingClientRect();
          return {position:s.position,screen:{x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom},root:{x:rr.x,y:rr.y,w:rr.width,h:rr.height},size:{w:innerWidth,h:innerHeight}};
        });
        assert.equal(rotatedDesk.position,'absolute',JSON.stringify(rotatedDesk));
        assert.ok(rotatedDesk.screen.x>=-1&&rotatedDesk.screen.y>=-1&&rotatedDesk.screen.right<=c.w+1&&rotatedDesk.screen.bottom<=c.h+1,JSON.stringify(rotatedDesk));
        assert.ok(Math.abs(rotatedDesk.screen.w-c.w)<=2&&Math.abs(rotatedDesk.screen.h-c.h)<=2,JSON.stringify(rotatedDesk));
        assert.ok(Math.abs(rotatedDesk.root.x)<=1&&Math.abs(rotatedDesk.root.y)<=1&&Math.abs(rotatedDesk.root.w-c.w)<=2&&Math.abs(rotatedDesk.root.h-c.h)<=2,JSON.stringify(rotatedDesk));
        await rotateButton.evaluate(el=>el.click());
        await page.waitForFunction(()=>document.documentElement.dataset.scRotated!=='1',{timeout:5000});
        await page.waitForTimeout(120);
      }
      await page.screenshot({path:path.join(root,'starcore-ui55-desk-'+c.w+'x'+c.h+'.png')});

      // The first visit may show the optional BGM terms dialog. Choose the
      // non-download path so the UI test does not accept terms or fetch assets.
      const consent=page.locator('#bgmConsent55');
      if(await consent.count() && await consent.evaluate(d=>d.open)){
        await consent.getByRole('button',{name:'BGMなしで続ける'}).click();
        await consent.waitFor({state:'hidden',timeout:5000});
      }

      // Follow the actual navigation path: command desk -> STORY -> 16-stage selection.
      await page.locator('#starGame .screen.sc09-desk [data-desk="story"]').click();
      await page.waitForFunction(()=>[...document.querySelectorAll('#starGame .screen:not([hidden]) .stagecards')].some(x=>x.querySelectorAll('.stagecard').length===16),{timeout:12000});
      const menu=await page.evaluate(()=>{
        const root=document.querySelector('#starGame'),screen=[...root.querySelectorAll('.screen:not([hidden])')].find(x=>x.querySelector('.stagecards')),panel=screen.querySelector('.panel'),canvas=root.querySelector('.sc457-field-viewport>canvas'),r=screen.getBoundingClientRect(),p=panel.getBoundingClientRect(),c=canvas.getBoundingClientRect(),s=getComputedStyle(screen),v=getComputedStyle(root.querySelector('.sc457-field-viewport'));
        const cards=[...panel.querySelectorAll('.stagecard')].map(x=>{const q=x.getBoundingClientRect();return {w:q.width,h:q.height,x:q.x,y:q.y,right:q.right,bottom:q.bottom};});
        return {touch:root.classList.contains('touchMode'),screenPosition:s.position,screen:{x:r.x,y:r.y,w:r.width,h:r.height},panel:{x:p.x,y:p.y,w:p.width,h:p.height,scroll:p.height<panel.scrollHeight},viewportDisplay:v.display,canvas:{x:c.x,y:c.y,w:c.width,h:c.height},size:{w:innerWidth,h:innerHeight},stageCards:cards.length,cards};
      });
      assert.equal(menu.stageCards,16,JSON.stringify(menu));
      assert.ok(menu.canvas.w>0&&menu.canvas.h>0,JSON.stringify(menu));
      if(c.mobile){
        assert.equal(menu.screenPosition,'absolute','story menu must share the rotated game root coordinate system');
        assert.ok(Math.abs(menu.screen.x)<=1&&Math.abs(menu.screen.y)<=1,JSON.stringify(menu));
        assert.ok(menu.screen.w>=c.w-1&&menu.screen.h>=c.h-1,JSON.stringify(menu));
        assert.ok(menu.panel.x>=0&&menu.panel.y>=0&&menu.panel.x+menu.panel.w<=c.w+1&&menu.panel.y+menu.panel.h<=c.h+1,JSON.stringify(menu));
        assert.ok(menu.cards.every(x=>x.w>=44&&x.h>=40),JSON.stringify(menu));
      }
      // Repeat the rotation check on a content-heavy menu whose panel must remain scrollable.
      if(c.mobile&&c.w<c.h){
        const rotateButton=page.locator('#starGame .sc-rotate-controls button').first();
        await rotateButton.evaluate(el=>el.click());
        await page.waitForFunction(()=>document.documentElement.dataset.scRotated==='1',{timeout:5000});
        await page.waitForTimeout(120);
        const rotatedMenu=await page.evaluate(()=>{
          const root=document.querySelector('#starGame'),screen=[...root.querySelectorAll('.screen:not([hidden])')].find(x=>x.querySelector('.stagecards')),panel=screen.querySelector('.panel'),r=screen.getBoundingClientRect(),p=panel.getBoundingClientRect();
          return {position:getComputedStyle(screen).position,screen:{x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom},panel:{x:p.x,y:p.y,w:p.width,h:p.height,right:p.right,bottom:p.bottom},size:{w:innerWidth,h:innerHeight}};
        });
        assert.equal(rotatedMenu.position,'absolute',JSON.stringify(rotatedMenu));
        assert.ok(rotatedMenu.screen.x>=-1&&rotatedMenu.screen.y>=-1&&rotatedMenu.screen.right<=c.w+1&&rotatedMenu.screen.bottom<=c.h+1,JSON.stringify(rotatedMenu));
        assert.ok(Math.abs(rotatedMenu.screen.w-c.w)<=2&&Math.abs(rotatedMenu.screen.h-c.h)<=2,JSON.stringify(rotatedMenu));
        assert.ok(rotatedMenu.panel.x>=rotatedMenu.screen.x-1&&rotatedMenu.panel.y>=rotatedMenu.screen.y-1&&rotatedMenu.panel.right<=rotatedMenu.screen.right+1&&rotatedMenu.panel.bottom<=rotatedMenu.screen.bottom+1,JSON.stringify(rotatedMenu));
        await rotateButton.evaluate(el=>el.click());
        await page.waitForFunction(()=>document.documentElement.dataset.scRotated!=='1',{timeout:5000});
        await page.waitForTimeout(120);
      }
      await page.screenshot({path:path.join(root,'starcore-ui55-story-'+c.w+'x'+c.h+'.png')});

      // Enter gameplay through the built-in practice button and inspect real hit targets.
      const practice=page.locator('#starGame button[data-mobile="practice"]');
      await practice.scrollIntoViewIfNeeded();
      await practice.click();
      await page.waitForFunction(()=>document.querySelector('#starGame .screen')?.hidden===true,{timeout:10000});
      const play=await page.evaluate(()=>{
        const root=document.querySelector('#starGame'),screen=root.querySelector('.screen'),canvas=root.querySelector('.sc457-field-viewport>canvas'),view=root.querySelector('.sc457-field-viewport'),foot=root.querySelector('.foot'),actions=root.querySelector('.actions');
        const c=canvas.getBoundingClientRect(),a=actions.getBoundingClientRect();
        const buttons=[...actions.querySelectorAll('button[data-key]')].filter(x=>getComputedStyle(x).display!=='none'&&getComputedStyle(x).visibility!=='hidden').map(x=>{const r=x.getBoundingClientRect();return {w:r.width,h:r.height,x:r.x,y:r.y,right:r.right,bottom:r.bottom};});
        const overlap=(x,y)=>Math.max(0,Math.min(x.right,y.right)-Math.max(x.left,y.left))*Math.max(0,Math.min(x.bottom,y.bottom)-Math.max(x.top,y.top));
        return {hidden:screen.hidden,screenDisplay:getComputedStyle(screen).display,canvas:{x:c.x,y:c.y,w:c.width,h:c.height,right:c.right,bottom:c.bottom},viewportDisplay:getComputedStyle(view).display,actions:{x:a.x,y:a.y,w:a.width,h:a.height,right:a.right,bottom:a.bottom},buttons,overlap:overlap(c,a),frameStatus:window.__starCoreFrameStatus?.()};
      });
      assert.equal(play.hidden,true,'menu must leave the play surface unobstructed');
      assert.equal(play.screenDisplay,'none','hidden menu must not paint over gameplay');
      assert.ok(play.canvas.w>=100&&play.canvas.h>=60,JSON.stringify(play));
      assert.equal(play.viewportDisplay,'block','normal canvas viewport should not be a flex formatting context');
      if(c.mobile){
        assert.ok(play.buttons.length>=2,JSON.stringify(play));
        assert.ok(play.buttons.every(b=>b.w>=46&&b.h>=46),JSON.stringify(play));
        assert.ok(play.buttons.every(b=>b.x>=-1&&b.y>=-1&&b.right<=c.w+2&&b.bottom<=c.h+2),JSON.stringify(play));
      }
      assert.equal(errors.length,0,errors.join('\n'));
      await page.screenshot({path:path.join(root,'starcore-ui55-play-'+c.w+'x'+c.h+'.png')});
      console.log(JSON.stringify({viewport:c.w+'x'+c.h,mobile:c.mobile,desk:deskInfo,story:{cards:menu.stageCards,screenPosition:menu.screenPosition,panel:menu.panel},play,checks:'pass'}));
      await context.close();
    }
  }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
