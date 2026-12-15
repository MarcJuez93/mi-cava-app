// Run: node tests/smoke.cjs (requires Playwright and Chromium installed).
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..');
const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg==';
(async () => {
 const mime = {'index.html':'text/html','sw.js':'application/javascript','manifest.webmanifest':'application/manifest+json','icon-192.png':'image/png','icon-512.png':'image/png'};
 const server = http.createServer((req,res)=>{
   const name = req.url === '/' ? 'index.html' : req.url.slice(1);
   if (!Object.hasOwn(mime,name)){res.writeHead(404).end();return;}
   res.setHeader('Content-Type',mime[name]);fs.createReadStream(path.join(root,name)).pipe(res);
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 let browser;
 try {
   browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--no-proxy-server']});
   const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,acceptDownloads:true});
   const base='http://127.0.0.1:'+server.address().port;
   const forbidden = [];
   await context.route('**/*', route=>{const url=new URL(route.request().url()); if(url.origin===base)return route.continue(); forbidden.push(url.hostname);return route.abort();});
   const page=await context.newPage();
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   const click=id=>page.locator('#'+id).click();
   const fill=(id,value)=>page.locator('#'+id).fill(value);
   const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('mi-cava-v1')));
   const loadFile=()=>page.locator('#photoFile').setInputFiles({name:'prueba.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});
   const closePhoto=()=>click('photoCancel');
   await page.goto(base);
   assert(await page.locator('#inventory').isVisible());
   assert(!(await page.locator('#cloudLogin').isVisible()));
   await click('photoAdd');await fill('photoText','Prueba Andina\n2022\nMALBEC\nMENDOZA');await click('photoMatch');
   assert.equal(await page.locator('#photoName').inputValue(),'Prueba Andina');
   assert.equal(await page.locator('#photoVintage').inputValue(),'2022');
   await fill('photoName','Prueba Andina Reserva');
   await loadFile();await page.locator('#photoLocal').waitFor({state:'visible'});
   assert.equal(await page.locator('#photoName').inputValue(),'Prueba Andina Reserva');
   await fill('photoQty','3');await click('photoNew');
   assert.equal((await saved()).wines[0].qty,3);
   await click('photoAdd');await fill('photoText','Prueba Andina Reserva\n2021\nMALBEC');await click('photoMatch');
   assert.equal(await page.locator('#photoCandidates').inputValue(),'');
   await click('photoNew');assert.equal((await saved()).wines.length,2);
   await click('photoConsume');await fill('photoText','Prueba Andina Reserva\n2022');await click('photoUse');
   await fill('score','92');await fill('tasteNotes','Primera cata');await page.locator('#tasteForm button[type=submit]').click();
   await click('photoConsume');await fill('photoText','Prueba Andina Reserva\n2022');await click('photoUse');
   await fill('score','94');await page.locator('#tasteForm button[type=submit]').click();
   let s=await saved();assert.equal(s.wines.find(x=>x.vintage===2022).qty,1);assert.equal(s.tastings.length,2);
   await page.locator('[data-tab=calendar]').click();assert.match(await page.locator('#tastePicks').innerText(),/93\/100/);
   await page.locator('[data-tab=inventory]').click();
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);
   const d=page.waitForEvent('download');await click('backup');const download=await d;const json=JSON.parse(await fs.promises.readFile(await download.path(),'utf8'));assert.deepEqual(json,s);
   await click('photoAdd');await loadFile();await page.locator('#photoLocal').waitFor({state:'visible'});await closePhoto();
   await page.locator('[data-tab=settings]').click();
   page.once('dialog', d=>d.accept());
   await page.locator('#file').setInputFiles({name:'empty.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({...s,wines:[],tastings:[]}))});
   await page.locator('#restoreImport').waitFor({state:'visible'});assert.equal((await saved()).wines.length,0);
   page.once('dialog', d=>d.accept());await click('restoreImport');assert.deepEqual(await saved(),s);
   await page.reload();assert.deepEqual(await saved(),s);
   await page.evaluate(async()=>{await navigator.serviceWorker.ready});
   await context.setOffline(true);await page.reload();
   assert.equal((await saved()).wines.length,2);assert(await page.locator('#inventory').isVisible());
   assert.deepEqual(errors,[]);assert.deepEqual(forbidden,[]);
   console.log('PASS: mobile UI, photo preview and manual saving without account, vintage discrimination, consumption/history, recommendations, JSON export, import/undo, persistence, offline reload, zero external requests.');
 } finally {await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
