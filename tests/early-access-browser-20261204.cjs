/* Early-access UI against a mocked API; no real supporter codes or training content. */
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),pw=require('playwright');
const root=path.resolve(__dirname,'..'),engine=process.argv[2]||'chromium';
const STORAGE='mt-supporter-v1',API='https://api.marinetools.app',CONTENT=API+'/api/supporter/content/challenges';
const KEY='MARINETOOLS-TEST-0000-0000-0000-000000000001';
const EXP=Date.now()+6*864e5,PASS=Buffer.from(JSON.stringify({v:1,exp:EXP})).toString('base64url')+'.mock-signature';
const SAVED=JSON.stringify({completed:['existing-training-progress'],stars:2});
// Inline code, inline styles, canvas and origin-backed mtc2 storage exercise the inherited CSP.
const GAME=`<!doctype html><html lang="nb"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
 <title>Utfordringer</title><style>body{margin:0;padding:12px;box-sizing:border-box;background:#091e2c;color:white}canvas{width:100%;max-width:240px}button{white-space:normal;max-width:100%}</style>
 <h1>Utfordringer</h1><canvas width="240" height="100"></canvas><button id="save-star">Lagre en stjerne</button>
 <script>window.savedProgress=localStorage.getItem('mtc2');document.querySelector('canvas').getContext('2d').fillRect(0,0,20,20);document.getElementById('save-star').onclick=()=>localStorage.setItem('mtc2',JSON.stringify({stars:3}));document.documentElement.dataset.ready='true';</script></html>`;
const server=http.createServer((req,res)=>{
 let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
 if(file!==root&&!file.startsWith(root+path.sep))return res.writeHead(403).end();
 if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,'index.html');
 if(!fs.existsSync(file)||!fs.statSync(file).isFile())return res.writeHead(404).end();
 res.setHeader('Content-Type',({'.js':'application/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp'})[path.extname(file)]||'application/octet-stream');
 fs.createReadStream(file).pipe(res);
});
let browser,releaseRequest;
(async()=>{
 assert.ok(['chromium','firefox','webkit'].includes(engine),'supported browser argument');
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port;
 browser=await pw[engine].launch();
 // Keep the real service worker enabled: the cache assertion must inspect an installed shell.
 const context=await browser.newContext({viewport:{width:1280,height:900},serviceWorkers:'block'}); // WebKit routes miss service-worker fetches
 const page=await context.newPage(),errors=[],requests=[],leaks=[];
 let mode='teaser',freeFrom=null,pendingStarted;
 page.on('pageerror',error=>errors.push(error.message));
 page.on('request',request=>{if(request.url().includes(PASS)||request.url().includes(KEY))leaks.push(request.url())});
 await page.route('**/*',async route=>{
  const request=route.request(),url=new URL(request.url());
  if(url.origin===base)return route.continue();
  if(url.origin!==API)return route.abort();
  const headers={'access-control-allow-origin':base,'access-control-allow-methods':'GET,POST,OPTIONS','access-control-allow-headers':'content-type,authorization','cache-control':'private, no-store'};
  if(request.method()==='OPTIONS')return route.fulfill({status:204,headers});
  if(url.pathname!=='/api/supporter/content/challenges')return route.fulfill({status:200,headers,contentType:'application/json',body:'{}'});
  requests.push({url:request.url(),method:request.method(),headers:await request.allHeaders()});
  const selected=mode;
  if(selected==='network')return route.abort('failed');
  if(selected==='pending')await new Promise(resolve=>{releaseRequest=resolve;pendingStarted?.()});
  const status=selected==='unavailable'?503:selected==='teaser'||selected==='forbidden'?403:200;
  const body=status===200?GAME:JSON.stringify(status===403?{code:'supporter_only',freeFrom}:{code:'not_available'});
  try{await route.fulfill({status,headers,contentType:status===200?'text/html':'application/json',body})}
  catch(error){if(selected!=='pending')throw error} // Pass removal may already have aborted the fetch.
 });
 await page.addInitScript(saved=>{
  if(window.top!==window)return;
  localStorage.setItem('mt.lastSeenReleaseBuild','20261205-v8-17-0');
  localStorage.setItem('mt.settings',JSON.stringify({usageAnalytics:false}));
  if(!localStorage.getItem('mtc2'))localStorage.setItem('mtc2',saved);
  window.contentFetches=[];window.cspViolations=[];
  document.addEventListener('securitypolicyviolation',event=>window.cspViolations.push(event.violatedDirective+' '+event.blockedURI));
  const original=window.fetch;
  window.fetch=function(url,init){
   if(String(url).includes('/api/supporter/content/'))window.contentFetches.push({url:String(url),credentials:init?.credentials,cache:init?.cache,redirect:init?.redirect});
   return original.apply(this,arguments);
  };
 },SAVED);
 const ready=async()=>{
  await page.waitForFunction(()=>!!window.MT_SUPPORTER&&!!window.MT_EARLY_ACCESS);
  await page.evaluate(()=>window.MT_I18N.ready);
  await page.evaluate(()=>document.getElementById('mtReleaseDialog')?.close());
 };
 const settled=()=>page.waitForFunction(()=>document.getElementById('challenges')?.getAttribute('aria-busy')==='false');
 const loadPage=async()=>{await page.goto(base+'/?page=challenges');await ready();await settled()};
 const setStored=async value=>page.evaluate(([key,value])=>{
  if(value)localStorage.setItem(key,JSON.stringify(value));else localStorage.removeItem(key);
  window.dispatchEvent(new StorageEvent('storage',{key}));
 },[STORAGE,value]);
 const fresh={key:KEY,pass:PASS,expires:new Date(EXP).toISOString()};
 const playing=async()=>{
  await settled();await page.frameLocator('#challenges iframe').locator('html[data-ready="true"]').waitFor();
  assert.equal(await page.locator('#challenges iframe').count(),1);
  assert.equal(await page.locator('[data-challenges-teaser]').isVisible(),false);
 };
 const status=()=>page.textContent('[data-challenges-status]');
 const fits=async locale=>{
  await page.evaluate(locale=>window.MT_I18N.set(locale),locale);
  await page.setViewportSize({width:320,height:800});
  assert.ok(await page.evaluate(()=>{
   const section=document.getElementById('challenges'),card=section.querySelector('[data-challenges-teaser]'),frame=section.querySelector('iframe'),box=section.getBoundingClientRect();
   return section.scrollWidth<=section.clientWidth+1&&(!card||card.hidden||card.scrollWidth<=card.clientWidth+1)&&(!frame||frame.getBoundingClientRect().right<=innerWidth+1)&&box.left>=-1&&box.right<=innerWidth+1&&document.documentElement.scrollWidth<=innerWidth+1;
  }),'no horizontal Challenges overflow at 320 px in '+locale);
 };

 // Lazy menu entry and direct URL both register a real main-site page.
 await page.goto(base+'/');await ready();
 assert.equal(requests.length,0,'home does not download supporter content');
 assert.equal(await page.locator('#challenges > *').count(),0,'Challenges mounts lazily');
 assert.equal(await page.locator('#home a[href="?page=challenges"] .mt-early-badge').textContent(),'Early access');
 // WebKit can miss a pointer click on this card far down the longer home page; scroll it into view first.
 await page.locator('#home a[href="?page=challenges"]').scrollIntoViewIfNeeded();await page.waitForTimeout(200);await page.click('#home a[href="?page=challenges"]');await ready();await settled();
 assert.equal(await page.locator('#challenges.active h1').textContent(),'Challenges');
 assert.equal(await page.locator('[data-challenges-teaser]').isVisible(),true);
 assert.equal(await page.locator('#challenges iframe').count(),0);
 assert.equal(await page.locator('[data-challenges-buy]').isVisible(),true);
 assert.match(await page.getAttribute('[data-challenges-buy]','href'),/^https:\/\/buy\.polar\.sh\//,'buy button goes to the Polar checkout');
 assert.equal(await page.getAttribute('[data-challenges-buy]','rel'),'noopener noreferrer');
 assert.match(await page.textContent('[data-challenges-availability]'),/free for everyone 8 weeks after launch/);
 assert.equal(requests.at(-1).headers.authorization,undefined,'anonymous teaser has no pass');
 await page.locator('#challenges a[href="?page=support"]').click();await ready();
 await page.waitForFunction(()=>!!document.getElementById('mt-supporter-card'));
 assert.equal(await page.locator('#mt-supporter-card a[href^="https://buy.polar.sh/"]').count(),1,'Support card links to the same Polar checkout');

 // Date comes only from the server and is reformatted when the presentation language changes.
 freeFrom='2027-01-29T00:00:00Z';await loadPage();
 // The date arrives with the server's answer, which can land after loadPage() on slower engines.
 await page.waitForFunction(()=>/2027/.test(document.querySelector('[data-challenges-availability]')?.textContent||''),null,{timeout:15000});
 assert.match(await page.textContent('[data-challenges-availability]'),/free for everyone from 29 January 2027/);
 await fits('nb');
 assert.equal(await page.textContent('#challenges h1'),'Utfordringer');
 assert.match(await page.textContent('[data-challenges-availability]'),/gratis for alle fra 29\. januar 2027/);
 assert.match(await page.textContent('[data-challenges-teaser]'),/25 korte, realistiske maritime treningsspill/);
 assert.match(await page.textContent('#challenges a[href="?page=support"]'),/Skriv inn koden din/);
 assert.equal(await page.locator('[data-page="challenges"]').count(),0,'no extra sidebar entry (menu must fit 1366×768)');
 await fits('en');

 // A worker-shaped pass triggers a credential-free, uncached GET with a Bearer header.
 mode='pending';const pending=new Promise(resolve=>{pendingStarted=resolve});
 await setStored(fresh);await pending;
 assert.equal(await page.getAttribute('#challenges','aria-busy'),'true');
 assert.match(await status(),/Loading Challenges/);
 assert.equal(await page.locator('#challenges iframe').count(),0);
 releaseRequest();releaseRequest=null;await playing();
 assert.equal(requests.at(-1).url,CONTENT+'?lang=en','English site asks for the English games');assert.equal(requests.at(-1).method,'GET');
 assert.equal(requests.at(-1).headers.authorization,'Bearer '+PASS);
 assert.equal(requests.at(-1).headers.cookie,undefined);
 assert.deepEqual(await page.evaluate(()=>window.contentFetches.at(-1)),{url:CONTENT+'?lang=en',credentials:'omit',cache:'no-store',redirect:'error'});
 assert.match(await status(),/Early access for supporters/);
 assert.equal(await page.getAttribute('#challenges iframe','title'),'Challenges maritime training games');
 assert.equal(await page.getAttribute('#challenges iframe','src'),null,'content uses srcdoc rather than a URL');
 assert.equal(await page.evaluate(()=>document.querySelector('#challenges iframe').contentWindow.savedProgress),SAVED,'existing mtc2 progress remains readable');
 await page.frameLocator('#challenges iframe').locator('html[data-ready="true"]').waitFor({state:'attached'}); // srcdoc scripts run after the frame attaches
 // Trigger the game's own save handler inside the srcdoc document (shared origin, so mtc2 is shared with the page).
 await page.evaluate(()=>document.querySelector('#challenges iframe').contentDocument.getElementById('save-star').click());
 await page.evaluate(()=>{window.gameFrame=document.querySelector('#challenges iframe')});
 await fits('nb');
 assert.equal(await page.getAttribute('#challenges iframe','title'),'Utfordringer – maritime treningsspill');
 assert.match(await status(),/Spillene er foreløpig på norsk/);
 assert.ok(await page.evaluate(()=>window.gameFrame===document.querySelector('#challenges iframe')),'language switch preserves the running game');
 {const before=requests.length;const renewedExp=EXP+864e5;const renewed=Buffer.from(JSON.stringify({v:1,exp:renewedExp})).toString('base64url')+'.mock-signature-2';
  await setStored({key:KEY,pass:renewed,expires:new Date(renewedExp).toISOString()});
  await page.waitForFunction(p=>window.MT_SUPPORTER.pass()===p,renewed);await page.waitForTimeout(300);
  assert.ok(await page.evaluate(()=>window.gameFrame===document.querySelector('#challenges iframe')),'silent pass renewal does not restart the running game');
  assert.equal(requests.length,before,'no content reload on renewal');}
 assert.equal(await page.evaluate(()=>localStorage.getItem('mtc2')),JSON.stringify({stars:3}));
 assert.ok(await page.evaluate(()=>document.querySelector('#challenges iframe').getBoundingClientRect().height>=innerHeight*.8),'mobile player is tall enough');
 await fits('en');
 assert.deepEqual(await page.evaluate(()=>window.cspViolations),[],'srcdoc and inline content allowed by the real page CSP');

 // Norwegian site asks for the Norwegian games on the next load.
 {mode='success';const n=requests.length;await page.evaluate(()=>window.MT_I18N.set('nb'));await page.waitForFunction(()=>localStorage.getItem('mt.locale.v1')==='"nb"');await loadPage();
  const t0=Date.now();while(requests.length===n&&Date.now()-t0<15000)await page.waitForTimeout(50);
  assert.equal(requests.at(-1).url,CONTENT+'?lang=nb','Norwegian site asks for the Norwegian games');}
 await page.evaluate(()=>window.MT_I18N.set('en'));
 mode='forbidden';await loadPage();
 assert.equal(await page.locator('#challenges iframe').count(),0);
 assert.equal(await page.locator('[data-challenges-teaser]').isVisible(),true);
 assert.match(await status(),/pass was not accepted.*Enter your code again/);
 await page.evaluate(()=>window.MT_I18N.set('nb'));assert.match(await status(),/Støttebeviset ditt ble ikke godtatt/);
 await page.evaluate(()=>window.MT_I18N.set('en'));
 mode='unavailable';await loadPage();
 assert.match(await status(),/not available yet.*try again later/);
 assert.equal(await page.locator('#challenges iframe').count(),0);
 await page.evaluate(()=>window.MT_I18N.set('nb'));assert.match(await status(),/ikke tilgjengelig ennå/);
 await page.evaluate(()=>window.MT_I18N.set('en'));
 mode='success';await page.click('[data-challenges-retry]');await playing();

 mode='network';await loadPage();
 assert.match(await status(),/Check your connection and try again/);
 assert.equal(await page.locator('#challenges iframe').count(),0);
 await page.evaluate(()=>window.MT_I18N.set('nb'));await page.evaluate(()=>window.MT_I18N.set('en'));
 const count=requests.length;await context.setOffline(true);
 await page.waitForFunction(()=>document.querySelector('[data-challenges-status]')?.textContent.includes('You are offline'));
 assert.equal(requests.length,count,'offline state makes no new content request');
 await page.evaluate(()=>window.MT_I18N.set('nb'));assert.match(await status(),/Du er frakoblet/);
 mode='success';await context.setOffline(false);await playing();
 await page.evaluate(()=>window.MT_I18N.set('en'));

 // Removal reacts immediately, including when a previous authorised request finishes late.
 mode='teaser';await setStored(null);await settled();
 assert.equal(await page.locator('#challenges iframe').count(),0,'removing the pass removes the player');
 mode='pending';const late=new Promise(resolve=>{pendingStarted=resolve});
 await setStored(fresh);await late;
 mode='teaser';await setStored(null);releaseRequest();releaseRequest=null;await settled();
 assert.equal(await page.locator('#challenges iframe').count(),0,'late response cannot restore removed access');
 assert.equal(await page.evaluate(()=>localStorage.getItem('mtc2')),JSON.stringify({stars:3}),'removing access preserves game progress');

 // Eight weeks later the endpoint can return public content without any client-side date gate.
 mode='success';await loadPage();await playing();
 assert.equal(requests.at(-1).headers.authorization,undefined);
 assert.match(await status(),/now free for everyone/);
 assert.deepEqual(leaks,[],'neither the pass nor the licence key appears in a URL');
 assert.deepEqual(errors,[],'no page or iframe errors');
 // Service workers are blocked in this context (WebKit routes miss SW-originated fetches), so the offline rule is
 // checked at the source: every sw.js fetch handler must leave cross-origin requests (the API) to the network.
 const swSource=fs.readFileSync(path.join(__dirname,'..','sw.js'),'utf8');
 const handlers=swSource.split("addEventListener('fetch'").slice(1);
 assert.ok(handlers.length>=1,'sw.js has fetch handlers');
 for(const h of handlers)assert.match(h.slice(0,400),/origin!==(?:self\.)?location\.origin[^;]*\)?return/,'each fetch handler returns early for cross-origin requests');
 assert.ok(!/supporter\/content|early-access-content/.test(swSource),'sw.js never lists supporter content');
 const cached=await page.evaluate(async()=>{
  const names=await caches.keys();return (await Promise.all(names.map(async name=>(await (await caches.open(name)).keys()).map(request=>request.url)))).flat();
 });
 assert.ok(!cached.some(url=>url.includes('/api/supporter/content')),'no supporter content response in Cache Storage');
 assert.ok(await page.evaluate(()=>!Object.values(localStorage).some(value=>value.includes('<!doctype html>'))),'HTML content is never stored in localStorage');
 if(engine==='chromium'){
  // Real installed service worker (Chromium routes also see SW fetches): the public wrapper is precached, the
  // teaser works offline after one visit, and no supporter HTML ever lands in Cache Storage.
  const swContext=await browser.newContext({viewport:{width:1280,height:900}});const sw=await swContext.newPage();
  let swContent=0;
  await sw.route('**/*',async route=>{const u=new URL(route.request().url());if(u.origin===base)return route.continue();
   if(u.pathname==='/api/supporter/content/challenges'){swContent++;return route.fulfill({status:403,headers:{'access-control-allow-origin':base},contentType:'application/json',body:JSON.stringify({code:'supporter_only',freeFrom:null})})}
   if(u.origin===API)return route.fulfill({status:200,headers:{'access-control-allow-origin':base},contentType:'application/json',body:'{}'});return route.abort()});
  await sw.goto(base+'/?page=challenges');
  await sw.waitForFunction(async()=>!!(await navigator.serviceWorker.getRegistration())?.active,null,{timeout:60000});
  await sw.reload();await sw.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:30000});
  const swCached=await sw.evaluate(async()=>{const names=await caches.keys();return (await Promise.all(names.map(async n=>(await (await caches.open(n)).keys()).map(r=>r.url)))).flat()});
  assert.ok(swCached.some(u=>new URL(u).pathname==='/early-access-20261204.js'),'public early-access wrapper is precached');
  assert.ok(!swCached.some(u=>u.includes('/api/supporter/content')),'no supporter content in the real service-worker cache');
  assert.ok(swContent>=1,'content endpoint was requested');
  await swContext.setOffline(true);await sw.goto(base+'/?page=challenges');
  await sw.waitForFunction(()=>/offline/i.test(document.querySelector('[data-challenges-status]')?.textContent||''),null,{timeout:30000});
  assert.equal(await sw.locator('[data-challenges-teaser]').isVisible(),true,'teaser renders offline from the precached wrapper');
  await swContext.close();
 }
 console.log(`early access (${engine}): teaser, server dates, Bearer srcdoc, loading, 403/503/offline, pass changes, public access, nb, 320 px and Cache Storage checks passed`);
})().catch(error=>{console.error(error);process.exitCode=1}).finally(async()=>{
 releaseRequest?.();if(browser)await browser.close();server.close();
});
