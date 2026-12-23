const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');const h=fs.readFileSync(require.resolve('../games.html'),'utf8');
test('game menu opens even when ended match pause button has no effect',()=>{
 const src=h.slice(h.indexOf('const gameMenu76='),h.indexOf('const full69Button='));
 let handler;const details={open:false,querySelector:()=>({addEventListener:(_,f)=>handler=f})},p={textContent:'一時停止',disabled:false,click(){if(details.open&&ctx.menuPaused())details.open=false;}},actions={querySelector:()=>p,replaceChildren(){}};const ctx=new Function('$',src+';return {menuPaused:()=>menuPaused76};')(id=>id==='gameMenu76'?details:actions);
 handler({preventDefault(){}});assert.equal(details.open,true);assert.equal(ctx.menuPaused(),false);
 handler({preventDefault(){}});assert.equal(details.open,false);
 p.click=()=>{p.textContent='再開'};handler({preventDefault(){}});assert.equal(details.open,true);assert.equal(ctx.menuPaused(),true);
 p.click=()=>{p.textContent='一時停止'};handler({preventDefault(){}});assert.equal(details.open,false);assert.equal(p.textContent,'一時停止');
});
