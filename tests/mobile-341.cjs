// Run with Playwright Chromium available: node tests/mobile-341.cjs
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
   await field('grapeFilter').selectOption('grape:malbec');
   assert.equal(await page.locator('#rows tr').count(),1);
   assert.match(await page.locator('#rows tr').innerText(),/MALBEC/);
   await field('search').fill('neuquen');
   assert.equal(await page.locator('#rows tr').count(),1);
   await page.locator('#rows tr [data-act=edit]').click();
   await field('planned').fill('2026-12-16');
   await page.locator('#wineForm button[type=submit]').click();
   await page.locator('[data-tab=calendar]').click();
   assert.match(await field('openToday').innerText(),/La agendaste para hoy/i);
   await page.getByRole('button',{name:'Registrar apertura',exact:true}).click();
   assert.match(await field('tasteName').innerText(),/MALBEC/);
   await page.locator('#tasteForm button[type=submit]').click();
   const recorded=await saved();
   assert.equal(recorded.tastings[0].wineId,wines[0].id);
   assert.deepEqual(recorded.wines.map(w=>w.qty),[0,1,1]);
   assert.match(await field('openToday').innerText(),/No tenés aperturas previstas/);
   await page.locator('[data-tab=inventory]').click();
   await field('filter').selectOption('zero');
   assert.equal(await page.locator('#rows tr').count(),1);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);
   await page.locator('[data-tab=tastings]').click();
   page.once('dialog', dialog=>dialog.accept());
   await page.getByRole('button',{name:'Deshacer apertura',exact:true}).click();
   const reverted=await saved();
   assert.deepEqual(reverted.wines.map(w=>w.qty),[1,1,1]);
   assert.equal(reverted.wines[0].planned,'2026-12-16');
   assert.equal(reverted.tastings.length,0);
   assert.equal(await page.locator('[data-undo-opening]').count(),0);
   await page.evaluate(async()=>{await navigator.serviceWorker.ready});
   await context.setOffline(true);await page.reload();
   assert.deepEqual(await saved(),reverted);
   assert.deepEqual(requests,[]);assert.deepEqual(errors,[]);
   console.log('PASS: mobile-sized Chromium flow, same-label variants, exact filter, planned opening, stock/history/undo, responsive width and offline reload. No external requests.');
 } finally {await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
