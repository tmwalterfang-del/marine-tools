/* Public shell only. The API serves a tiny synthetic document, never the private Ship library source. */
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),pw=require('playwright');
const root=path.resolve(__dirname,'..'),engine=process.argv[2]||'chromium',API='https://api.marinetools.app',CONTENT=API+'/api/supporter/content/ships';
const NOW=Date.parse('2026-12-05T12:00:00Z'),EXP=NOW+6*864e5,KEY='MARINETOOLS-TEST-0000-0000-0000-000000000001';
const PASS=Buffer.from(JSON.stringify({v:1,exp:EXP})).toString('base64url')+'.mock-signature',STORAGE='mt-supporter-v1';
const PROFILE={name:'Test vessel',loa:80.5,draft:4,serviceSpeed:8,fuelDay:4,maxHs:3,maxWind:30,maxCurrent:2,minUKC:1,cpaAlert:1,corridor:5};
const ACTIVE_PROFILE={...PROFILE,name:'Activated vessel B',serviceSpeed:12,fuelDay:6};
const BUNDLE=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Fake library</title><style>*{box-sizing:border-box}body{margin:0;padding:12px;overflow-wrap:anywhere}button{max-width:100%;white-space:normal}</style><h2></h2><button id="fake-save">Save test marker</button><button id="fake-activate">Activate vessel B</button><script>const nb=JSON.parse(localStorage.getItem('mt.locale.v1')||'"en"')==='nb';document.documentElement.lang=nb?'nb':'en';document.querySelector('h2').textContent=nb?'Skipsbibliotek':'Ship library';window.seenProfile=localStorage.getItem('mt.profile');document.getElementById('fake-save').onclick=()=>localStorage.setItem('mt-ship-library-v1',JSON.stringify({v:1,ships:[]}));document.getElementById('fake-activate').onclick=()=>localStorage.setItem('mt.profile',JSON.stringify(${JSON.stringify(ACTIVE_PROFILE)}));document.documentElement.dataset.ready='true';</script></html>`;
const server=http.createServer((req,res)=>{
 let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
 if(file!==root&&!file.startsWith(root+path.sep))return res.writeHead(403).end();
 if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,'index.html');
 if(!fs.existsSync(file)||!fs.statSync(file).isFile())return res.writeHead(404).end();
 res.setHeader('Content-Type',({'.js':'application/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp'})[path.extname(file)]||'application/octet-stream');fs.createReadStream(file).pipe(res);
});
let browser,releaseRequest;
(async()=>{
 assert.ok(['chromium','firefox','webkit'].includes(engine),'supported browser argument');
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const base='http://127.0.0.1:'+server.address().port;
 browser=await pw[engine].launch();const context=await browser.newContext({viewport:{width:1280,height:900},serviceWorkers:'block'}),page=await context.newPage();
 const errors=[],requests=[],leaks=[];let mode='locked',pendingStarted;
 page.on('pageerror',error=>errors.push(error.message));page.on('request',r=>{if(r.url().includes(PASS)||r.url().includes(KEY))leaks.push(r.url())});
 await page.clock.install({time:new Date(NOW)});
 await page.route('**/*',async route=>{
  const request=route.request(),url=new URL(request.url());if(url.origin===base)return route.continue();if(url.origin!==API)return route.abort();
  const headers={'access-control-allow-origin':base,'access-control-allow-methods':'GET,POST,OPTIONS','access-control-allow-headers':'content-type,authorization','cache-control':'private, no-store'};
  if(request.method()==='OPTIONS')return route.fulfill({status:204,headers});
  if(url.pathname!=='/api/supporter/content/ships')return route.fulfill({status:200,headers,contentType:'application/json',body:'{}'});
  requests.push({url:request.url(),method:request.method(),headers:await request.allHeaders()});const selected=mode;
  if(selected==='network')return route.abort('failed');
  if(selected==='pending')await new Promise(resolve=>{releaseRequest=resolve;pendingStarted?.()});
  const status=selected==='locked'?403:selected==='unavailable'?503:200;
  try{await route.fulfill({status,headers,contentType:status===200?'text/html':'application/json',body:status===200?BUNDLE:JSON.stringify({code:status===403?'supporter_only':'not_available',freeFrom:'2027-02-01T00:00:00Z'})})}catch(error){if(selected!=='pending')throw error}
 });
 await page.addInitScript(profile=>{
  if(window!==window.top)return;
  localStorage.setItem('mt.lastSeenReleaseBuild','20261205-v8-17-0');localStorage.setItem('mt.settings',JSON.stringify({usageAnalytics:false}));
  if(!localStorage.getItem('mt.profile'))localStorage.setItem('mt.profile',JSON.stringify(profile));
  window.contentFetches=[];window.cspViolations=[];
  document.addEventListener('securitypolicyviolation',event=>window.cspViolations.push(event.violatedDirective+' '+event.blockedURI));
  const original=window.fetch;window.fetch=function(url,init){if(String(url).includes('/api/supporter/content/'))window.contentFetches.push({url:String(url),credentials:init?.credentials,cache:init?.cache,redirect:init?.redirect});return original.apply(this,arguments)};
 },PROFILE);
 const ready=async()=>{await page.waitForFunction(()=>!!window.MT_SUPPORTER&&!!window.MT_EARLY_ACCESS);await page.evaluate(()=>window.MT_I18N.ready);await page.evaluate(()=>document.getElementById('mtReleaseDialog')?.close())};
 const settled=()=>page.waitForFunction(()=>document.getElementById('ships')?.getAttribute('aria-busy')==='false');
 const visit=async()=>{await page.goto(base+'/?page=ships');await ready();await settled()};
 const setStored=value=>page.evaluate(([key,value])=>{if(value)localStorage.setItem(key,JSON.stringify(value));else localStorage.removeItem(key);window.dispatchEvent(new StorageEvent('storage',{key}))},[STORAGE,value]);
 const fresh={key:KEY,pass:PASS,expires:new Date(EXP).toISOString()};
 const playing=async()=>{await settled();await page.frameLocator('#ships iframe').locator('html[data-ready="true"]').waitFor();assert.equal(await page.locator('#ships iframe').count(),1);assert.equal(await page.locator('[data-ships-teaser]').isVisible(),false)};
 const fits=async locale=>{
  await page.evaluate(locale=>window.MT_I18N.set(locale),locale);await page.setViewportSize({width:320,height:800});
  const overflow=await page.evaluate(()=>{
   const section=document.getElementById('ships'),card=section.querySelector('[data-ships-teaser]'),frame=section.querySelector('iframe');
   return [document.documentElement,section,card,frame].filter(el=>el&&!el.hidden).filter(el=>{const box=el.getBoundingClientRect();return el.scrollWidth>el.clientWidth+1||box.left<-1||box.right>innerWidth+1}).map(el=>el.id||el.tagName);
  });assert.deepEqual(overflow,[],'Ship library fits 320 px in '+locale);
  if(await page.locator('#ships iframe').count())assert.ok(await page.evaluate(()=>{const d=document.querySelector('#ships iframe').contentDocument;return d.documentElement.scrollWidth<=d.documentElement.clientWidth+1}),'fake bundle fits its narrow frame');
 };
 await page.goto(base+'/');await ready();assert.equal(requests.length,0,'home never fetches private content');assert.equal(await page.locator('#ships > *').count(),0,'lazy mounting');
 assert.equal(await page.locator('#home .home-reference-card[href="?page=ships"]').textContent().then(t=>t.includes('Ship library (early access)')),true);
 await page.goto(base+'/?page=profile');await ready();assert.equal(await page.locator('#saveProfile').isEnabled(),true,'free profile remains usable');assert.equal(await page.locator('#profile a[href="?page=ships"]').count(),1);
 await page.click('#profile a[href="?page=ships"]');await ready();await settled();
 assert.equal(await page.locator('#ships.active h1').textContent(),'Ship library');assert.equal(await page.locator('[data-ships-teaser]').isVisible(),true);assert.equal(await page.locator('#ships iframe').count(),0);
 assert.match(await page.textContent('[data-ships-availability]'),/free for everyone from 1 February 2027/);assert.match(await page.getAttribute('[data-ships-buy]','href'),/^https:\/\/buy\.polar\.sh\//);assert.equal(requests.at(-1).headers.authorization,undefined);
 await fits('nb');assert.equal(await page.textContent('#ships h1'),'Skipsbibliotek');assert.match(await page.textContent('[data-ships-availability]'),/gratis for alle fra 1\. februar 2027/);assert.match(await page.textContent('[data-ships-teaser]'),/Lagre fartøyprofiler/);await fits('en');
 mode='pending';const pending=new Promise(resolve=>{pendingStarted=resolve});await setStored(fresh);await pending;assert.equal(await page.getAttribute('#ships','aria-busy'),'true');assert.match(await page.textContent('[data-ships-status]'),/Loading Ship library/);releaseRequest();releaseRequest=null;await playing();
 assert.equal(requests.at(-1).url,CONTENT+'?lang=en');assert.equal(requests.at(-1).headers.authorization,'Bearer '+PASS);assert.equal(requests.at(-1).headers.cookie,undefined);
 assert.deepEqual(await page.evaluate(()=>window.contentFetches.at(-1)),{url:CONTENT+'?lang=en',credentials:'omit',cache:'no-store',redirect:'error'});
 assert.equal(await page.getAttribute('#ships iframe','src'),null);assert.equal(await page.getAttribute('#ships iframe','title'),'Ship library and vessel reports');
 assert.deepEqual(await page.evaluate(()=>JSON.parse(document.querySelector('#ships iframe').contentWindow.seenProfile)),PROFILE,'same-origin frame sees the current app profile');
 await page.frameLocator('#ships iframe').locator('#fake-save').evaluate(b=>b.click());assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('mt-ship-library-v1'))),{v:1,ships:[]});
 // Activation in the same-origin srcdoc must reach parent state and the Settings download.
 await page.evaluate(()=>{window.__marineToolsOpenPage('profile');window.__marineToolsOpenPage('ships')});
 await page.frameLocator('#ships iframe').locator('#fake-activate').click();
 await page.locator('.top-actions [data-go="settings"]').click();
 const [backupDownload]=await Promise.all([page.waitForEvent('download'),page.click('#exportData')]);
 const chunks=[];for await(const chunk of await backupDownload.createReadStream())chunks.push(chunk);
 assert.deepEqual(JSON.parse(Buffer.concat(chunks).toString()).profile,ACTIVE_PROFILE,'backup exports the activated profile');
 await page.evaluate(()=>window.__marineToolsOpenPage('profile'));assert.equal(await page.inputValue('#pName'),ACTIVE_PROFILE.name,'cached Profile refreshes after activation');
 await page.evaluate(()=>window.__marineToolsOpenPage('ships'));
 await page.evaluate(()=>{window.originalFrame=document.querySelector('#ships iframe')});await fits('nb');assert.equal(await page.getAttribute('#ships iframe','title'),'Skipsbibliotek og fartøyrapporter');assert.ok(await page.evaluate(()=>window.originalFrame===document.querySelector('#ships iframe')),'locale switch keeps the frame');
 mode='success';await visit();await playing();assert.equal(requests.at(-1).url,CONTENT+'?lang=nb');assert.equal(await page.frameLocator('#ships iframe').locator('h2').textContent(),'Skipsbibliotek');await fits('en');await fits('nb');
 mode='locked';await setStored(null);await settled();assert.equal(await page.locator('#ships iframe').count(),0,'pass removal removes content');
 // The displayed date is metadata; even a later local clock cannot unlock a 403 response.
 await page.clock.setFixedTime(new Date('2027-02-02T00:00:00Z'));await visit();assert.equal(await page.locator('#ships iframe').count(),0);assert.equal(await page.locator('[data-ships-teaser]').isVisible(),true);
 mode='success';await visit();await playing();assert.equal(requests.at(-1).headers.authorization,undefined);assert.match(await page.textContent('[data-ships-status]'),/nå gratis for alle/,'server may open anonymous access after freeFrom');
 mode='unavailable';await visit();assert.match(await page.textContent('[data-ships-status]'),/ikke tilgjengelig ennå/);assert.equal(await page.locator('[data-ships-retry]').isVisible(),true);
 mode='success';await page.click('[data-ships-retry]');await playing();
 mode='network';await visit();assert.match(await page.textContent('[data-ships-status]'),/Kontroller tilkoblingen/);
 assert.deepEqual(await page.evaluate(()=>window.cspViolations),[]);assert.deepEqual(errors,[]);assert.deepEqual(leaks,[]);
 assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('mt.profile'))),ACTIVE_PROFILE,'access changes preserve the activated profile');
 assert.ok(await page.evaluate(()=>!Object.values(localStorage).some(value=>value.includes('<!doctype html>'))),'bundle is never persisted');
 const cached=await page.evaluate(async()=>{const names=await caches.keys();return (await Promise.all(names.map(async name=>(await (await caches.open(name)).keys()).map(request=>request.url)))).flat()});assert.ok(!cached.some(url=>url.includes('/api/supporter/content/ships')));
 console.log(`Ship library (${engine}): teaser, server freeFrom, srcdoc, shared storage, activated profile backup, nb, 320 px and no cached content passed`);
})().catch(error=>{console.error(error);process.exitCode=1}).finally(async()=>{releaseRequest?.();if(browser)await browser.close();server.close()});
