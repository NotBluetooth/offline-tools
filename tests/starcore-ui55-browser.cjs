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
      await page.locator('#starGame .screen:not([hidden]) .panel').waitFor({state:'visible',timeout:10000});\n      await page.waitForFunction(()=>[...document.querySelectorAll('#starGame .screen:not([hidden]) .stagecards')].some(x=>x.querySelectorAll('.stagecard').length===16),{timeout:10000}).catch(()=>{});
      const menu=await page.evaluate(()=>{
        const root=document.querySelector('#starGame'),screens=[...root.querySelectorAll('.screen:not([hidden])')],screen=screens.find(x=>x.querySelector('.stagecards'))||screens[0],panel=screen?.querySelector('.panel'),canvas=root.querySelector('.sc457-field-viewport>canvas');
        const r=screen?.getBoundingClientRect(),p=panel?.getBoundingClientRect(),c=canvas.getBoundingClientRect(),st=screen&&getComputedStyle(screen),v=getComputedStyle(root.querySelector('.sc457-field-viewport'));
        return {touch:root.classList.contains('touchMode'),screens:screens.map(x=>({class:x.className,text:x.querySelector('.panel')?.innerText?.slice(0,160),cards:x.querySelectorAll('.stagecard').length})),screenPosition:st?.position,screenZ:Number(st?.zIndex),screen:r?{x:r.x,y:r.y,w:r.width,h:r.height}:null,panel:p?{x:p.x,y:p.y,w:p.width,h:p.height,scroll:p.height<panel.scrollHeight}:null,viewportDisplay:v.display,canvas:{x:c.x,y:c.y,w:c.width,h:c.height},size:{w:innerWidth,h:innerHeight},stageCards:panel?.querySelectorAll('.stagecard').length||0};
      });
      assert.equal(menu.stageCards,16,'all sixteen stages should be present: '+JSON.stringify(menu.screens));
      assert.ok(menu.canvas.w>0&&menu.canvas.h>0,JSON.stringify(menu));
      if(c.mobile){
        assert.equal(menu.screenPosition,'fixed','touch menu must use the full device viewport');
        assert.ok(Math.abs(menu.screen.x)<=1&&Math.abs(menu.screen.y)<=1,JSON.stringify(menu));
        assert.ok(menu.screen.w>=c.w-1&&menu.screen.h>=c.h-1,JSON.stringify(menu));
        assert.ok(menu.panel.x>=0&&menu.panel.y>=0&&menu.panel.x+menu.panel.w<=c.w+1&&menu.panel.y+menu.panel.h<=c.h+1,JSON.stringify(menu));
      }
      await page.screenshot({path:path.join(root,'starcore-ui55-menu-'+c.w+'x'+c.h+'.png'),fullPage:false});
      const practice=page.locator('#starGame button[data-mobile="practice"]');
      await practice.scrollIntoViewIfNeeded();
      await practice.click();
      await page.waitForFunction(()=>document.querySelector('#starGame .screen')?.hidden===true,{timeout:10000});
      const play=await page.evaluate(()=>{
        const root=document.querySelector('#starGame'),screen=root.querySelector('.screen'),canvas=root.querySelector('.sc457-field-viewport>canvas'),view=root.querySelector('.sc457-field-viewport'),foot=root.querySelector('.foot'),actions=root.querySelector('.actions');
        const c=canvas.getBoundingClientRect(),a=actions.getBoundingClientRect(),buttons=[...actions.querySelectorAll('button[data-key]')].filter(x=>getComputedStyle(x).display!=='none').map(x=>{const r=x.getBoundingClientRect();return {w:r.width,h:r.height,x:r.x,y:r.y}});
        const inter=(x,y)=>Math.max(0,Math.min(x.right,y.right)-Math.max(x.left,y.left))*Math.max(0,Math.min(x.bottom,y.bottom)-Math.max(x.top,y.top));
        return {hidden:screen.hidden,screenDisplay:getComputedStyle(screen).display,canvas:{x:c.x,y:c.y,w:c.width,h:c.height,right:c.right,bottom:c.bottom},viewportDisplay:getComputedStyle(view).display,actions:{x:a.x,y:a.y,w:a.width,h:a.height},buttons,overlap:inter(c,a),foot:{x:foot.getBoundingClientRect().x,y:foot.getBoundingClientRect().y,w:foot.getBoundingClientRect().width,h:foot.getBoundingClientRect().height},status:window.__starCoreFrameStatus?.()};
      });
      assert.equal(play.hidden,true,'menu must leave the play surface unobstructed');
      assert.equal(play.screenDisplay,'none','hidden menu must not paint over gameplay');
      assert.ok(play.canvas.w>=100&&play.canvas.h>=60,JSON.stringify(play));
      assert.equal(play.viewportDisplay,'block','normal canvas viewport should not be a flex formatting context');
      if(c.mobile){
        assert.ok(play.buttons.length>=2,JSON.stringify(play));
        assert.ok(play.buttons.every(b=>b.w>=46&&b.h>=46),JSON.stringify(play));
        assert.ok(play.overlap<4,JSON.stringify(play));
        assert.ok(play.buttons.every(b=>b.x>=-1&&b.y>=-1&&b.x+b.w<=c.w+2&&b.y+b.h<=c.h+2),JSON.stringify(play));
      }
      assert.equal(errors.length,0,errors.join('\n'));
      await page.screenshot({path:path.join(root,'starcore-ui55-play-'+c.w+'x'+c.h+'.png'),fullPage:false});
      console.log(JSON.stringify({viewport:c.w+'x'+c.h,mobile:c.mobile,menu,play,checks:'pass'}));
      await context.close();
    }
  }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
