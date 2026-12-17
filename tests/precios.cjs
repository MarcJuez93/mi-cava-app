// Run with Playwright Chromium available: node tests/precios.cjs
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
(async () => {
 const mime = {'index.html':'text/html','sw.js':'application/javascript','manifest.webmanifest':'application/manifest+json','icon-192.png':'image/png','icon-512.png':'image/png'};
 const server = http.createServer((req,res)=>{
   const name = new URL(req.url,'http://localhost').pathname.slice(1)||'index.html';
   if (!Object.hasOwn(mime,name)){res.writeHead(404).end();return;}
   res.setHeader('Content-Type',mime[name]);fs.createReadStream(path.join(__dirname,'..',name)).pipe(res);
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 let browser;
 try {
   browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--no-proxy-server']});
   const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
   const base='http://127.0.0.1:'+server.address().port;
   const requests = [];
   await context.route('**/*', r=>{if(new URL(r.request().url()).origin===base)return r.continue();requests.push(r.request().url());return r.abort();});
   const page=await context.newPage(), errors=[];
   page.on('pageerror', e=>errors.push(e.message));
   await page.clock.setFixedTime(new Date('2026-12-16T15:00:00Z'));
   const field=id=>page.locator('#'+id);
   const click=id=>field(id).click();
   const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('mi-cava-v1')));
   const add=async grape=>{
     await click('photoAdd');
     await field('photoText').fill('Bodega Ficticia\n2023\n'+grape+'\nNeuquén');
     await click('photoMatch');
     assert.equal(await field('photoGrape').inputValue(),grape);
     await field('photoRegion').fill('Neuquén');
     await click('photoNew');
   };
   await page.goto(base);
   await add('MALBEC');await add('CABERNET FRANC');await add('ANCELLOTTA / MALBEC');
   const wines=(await saved()).wines;
   assert.equal(wines.length,3);assert.equal(new Set(wines.map(w=>w.id)).size,3);
   await page.locator('button[data-quote-wine="'+wines[0].id+'"]').click();
   await field('quoteRetailer').fill('Vinoteca ficticia');
   await field('quoteUrl').fill('https://example.com/vino');
   await field('quoteArs').fill('12345.67');
   await field('quoteVintage').fill('2024');
   const submit=()=>page.locator('#quoteForm button[type=submit]').click();
   await submit();
   assert.match(await field('quoteError').textContent(),/coincidir/);
   await field('quoteVintage').fill('2023');
   await submit();
   let state=await saved();
   assert.equal(state.quotes.length,1);
   assert.equal(state.quotes[0].wineId,wines[0].id);
   assert.equal(state.quotes[0].ars,12345.67);
   assert.equal(state.quotes[0].ml,750);
   assert.equal(state.wines[0].cost,wines[0].cost);
   assert.equal(state.wines[0].replacement,wines[0].replacement);
   assert.match(await field('quoteHistory').textContent(),/Vinoteca ficticia/);
   await page.reload();
   await page.locator('button[data-quote-wine="'+wines[1].id+'"]').click();
   assert.match(await field('quoteHistory').textContent(),/no hay precios/);
   const check=await page.evaluate(s=>{
     const clean=validate(s);
     const invalid=validate({...s,quotes:[{...s.quotes[0],url:'javascript:void(0)'}]});
     const legacy={...s};delete legacy.quotes;
     return [clean.quotes.length,invalid.quotes.length,validate(legacy).quotes.length];
   },state);
   assert.deepEqual(check,[1,0,0]);
   assert.deepEqual(errors,[]);
   assert.deepEqual(requests,[]);
   console.log('Precios: formulario móvil, añada exacta, persistencia y respaldo OK');
 } finally {await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
