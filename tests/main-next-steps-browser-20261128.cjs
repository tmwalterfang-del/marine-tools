/* "Next steps" after a calculation: every mapped tool exists, the links appear only after a valid result,
 * open the right calculator, disappear again after an invalid result, are translated and fit at 320 px. */
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),pw=require('playwright');
const root=path.resolve(__dirname,'..'),engine=process.argv[2]||'chromium';
const server=http.createServer((req,res)=>{let f=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!f.startsWith(root+path.sep)&&f!==root)return res.writeHead(403).end();if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');if(!fs.existsSync(f))return res.writeHead(404).end();res.setHeader('Content-Type',({'.js':'application/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp'})[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res);});
let browser;
(async()=>{
 // Static: the map only names calculators that exist.
 const src=fs.readFileSync(path.join(root,'app.js'),'utf8');
 const titles=JSON.parse(/const STATIC_TOOL_INDEX=(\[.*?\]);/.exec(src)[1]).map(x=>x.title);
 const map=new Function('return '+/const NEXT_STEPS=(\{[\s\S]*?\n\});/.exec(src)[1])();
 for(const [k,v] of Object.entries(map)){assert.ok(titles.includes(k),'mapped tool exists: '+k);assert.ok(v.length>=2&&v.length<=3,'2–3 next steps for '+k);for(const t of v){assert.ok(titles.includes(t),k+' → '+t+' exists');assert.notEqual(t,k,'no self link: '+k)}}

 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
 browser=await pw[engine].launch();
 const ctx=await browser.newContext({viewport:{width:1280,height:900},serviceWorkers:'block'});
 await ctx.route('https://api.marinetools.app/**',r=>{const o=r.request().headers().origin||'*';r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':o,'access-control-allow-credentials':'true','access-control-allow-headers':r.request().headers()['access-control-request-headers']||'content-type','access-control-allow-methods':'GET,POST,OPTIONS'},body:'{}'})});
 const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const card=()=>page.locator('.tool-card[data-tool-title="Fuel ROB & endurance"]');
 const calc=async()=>{await card().locator('.calc-action').first().click();await page.waitForTimeout(300)};
 await page.goto(base+'/?tool=fuel-rob-and-endurance&example=1');await page.waitForTimeout(900);
 await page.evaluate(()=>document.getElementById('mtReleaseDialog')?.close?.());
 assert.equal(await card().locator('.tool-next-steps').count(),0,'no next steps before a result');
 await calc();
 const steps=card().locator('.tool-next-steps');
 assert.ok(await steps.isVisible(),'next steps shown after a valid result');
 assert.deepEqual(await steps.locator('.tool-next-link').evaluateAll(b=>b.map(x=>x.dataset.toolTarget)),map['Fuel ROB & endurance'],'links follow the map');
 assert.equal(await steps.evaluate(n=>document.getElementById(n.getAttribute('aria-labelledby'))?.textContent),'Next steps','named by its visible label');
 // An invalid result hides them again; a valid one brings them back.
 await page.fill('#rob','');await calc();assert.equal(await steps.isHidden(),true,'hidden after an invalid result');
 await page.fill('#rob','182');await calc();assert.ok(await steps.isVisible(),'back after a valid result');
 // Clicking opens the next calculator.
 await steps.locator('.tool-next-link').first().click();await page.waitForTimeout(700);
 const opened=await page.evaluate(()=>{const c=[...document.querySelectorAll('.tool-card')].find(x=>x.dataset.toolTitle==='Fuel consumption by speed');return !!c&&c.offsetParent!==null&&document.getElementById('fuel').classList.contains('active')});
 assert.ok(opened,'next step opens Fuel consumption by speed');
 assert.equal(await page.evaluate(()=>(JSON.parse(localStorage.getItem('mt.history')||'[]')).filter(h=>h.title==='Fuel consumption by speed').length),0,'opening a next step calculates nothing');
 // Norwegian and 320 px.
 await page.evaluate(()=>localStorage.setItem('mt.locale.v1',JSON.stringify('nb')));await page.setViewportSize({width:320,height:800});
 await page.goto(base+'/?tool=fuel-rob-and-endurance&example=1');await page.waitForTimeout(1300);
 await page.evaluate(()=>document.getElementById('mtReleaseDialog')?.close?.());await calc();
 assert.match(await card().locator('.tool-next-label').textContent(),/Neste steg/,'label translated');assert.match(await card().locator('.tool-next-steps').evaluate(n=>document.getElementById(n.getAttribute('aria-labelledby'))?.textContent||''),/Neste steg/,'accessible name follows the translation');
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1),'no horizontal scroll at 320 px');
 assert.deepEqual(errors,[],'no page errors');
 console.log(`next steps (${engine}): ${Object.keys(map).length} tools mapped, shown only after valid results, opens the next calculator, nb + 320 px OK`);
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{if(browser)await browser.close();server.close()});
