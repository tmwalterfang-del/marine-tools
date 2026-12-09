/* Browser validation of the staged public package, not native-device acceptance. */
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),pw=require('playwright'),{execFileSync}=require('node:child_process');
const engine=process.argv[2]||'chromium',root=path.resolve('app-dist'),out=path.resolve('qa-education-'+engine,'app');let browser,server,page,checks=0,upgradeWorker=false;const errors=[],external=[];function ok(v,m){assert.ok(v,m);checks++}
(async()=>{
 execFileSync(process.execPath,['scripts/stage-app.mjs']);fs.mkdirSync(out,{recursive:true});server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost'),f=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return res.writeHead(404).end();res.setHeader('Content-Type',({'.js':'application/javascript','.html':'text/html','.css':'text/css','.png':'image/png','.webmanifest':'application/manifest+json'})[path.extname(f)]||'application/octet-stream');res.end(upgradeWorker&&u.pathname==='/sw.js'?fs.readFileSync(f,'utf8').replace(/const CACHE=[^;]+;/,"const CACHE='marine-tools-app-preview-0.2.0-0000000000000000';"):fs.readFileSync(f))});await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
 browser=await pw[engine].launch(process.env.MT_QA_BROWSER_PATH?{executablePath:process.env.MT_QA_BROWSER_PATH}:{});const context=await browser.newContext({viewport:{width:1440,height:900}});await context.addInitScript(()=>{Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async t=>window.__qaClipboard=t}});Object.defineProperty(navigator,'share',{configurable:true,value:undefined})});page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(!r.url().startsWith(base)&&!r.url().startsWith('data:')&&!r.url().startsWith('blob:'))external.push(r.url())});await page.goto(base+'/index.html');await page.waitForFunction(()=>!!window.MT_APP_NAV);ok(await page.locator('body').textContent().then(t=>t.includes('live AIS/weather disabled')),'Prototype explicitly identified');
 await page.locator('#mtReleaseDialog[open] #mtReleaseDone').click();
 // Fresh app entries in both languages, without supporter globals or activation state.
 const excluded=['support'];
 // The unchanged privacy notice describes website providers and stored supporter codes.
 const upsell=/become a supporter|bli støttespiller|early[ -]access|tidlig tilgang|førtilgang|support marine tools|støtt marine tools|supporter themes|temaer for støttespillere|Setups · Supporter/i;
 const purchase=/polar\.sh|buymeacoffee/i;
 for(const locale of ['en','nb']){
  const accessContext=await browser.newContext({viewport:{width:320,height:740}}),accessPage=await accessContext.newPage();
  const accessErrors=[],consoleErrors=[];
  accessPage.on('pageerror',e=>accessErrors.push(e.message));
  accessPage.on('console',m=>{if(m.type()==='error')consoleErrors.push(m.text())});
  await accessContext.addInitScript(lang=>{
   localStorage.setItem('mt.locale.v1',JSON.stringify(lang));
   // Restored part entries and existing access records must survive presentation changes.
   localStorage.setItem('mt.favorites',JSON.stringify([{title:'Ship library',page:'ships'}]));
   localStorage.setItem('mt.recent',JSON.stringify([{title:'Challenges',page:'challenges',time:Date.now()}]));
   localStorage.setItem('mt-supporter-v1','{"test":"retained"}');
  },locale);
  async function assertNoAccess(label){
   ok(!upsell.test(await accessPage.locator('body').innerText()),label+' has no English/Norwegian upsell');
   ok(await accessPage.evaluate(()=>!window.MT_SUPPORTER&&!window.MT_EARLY_ACCESS&&!window.MT_EARLY_PARTS),label+' works without website access globals');
   ok(await accessPage.locator('#mt-supporter-key,.mt-supporter-themes,.mt-presets a[href="?page=support"]').count()===0,label+' has no activation, locked themes or setups upsell');
   const targets=await accessPage.locator('a[href],[data-go],[data-page]').evaluateAll(nodes=>nodes.map(n=>({href:n.getAttribute('href'),page:n.dataset.go||n.dataset.page})));
   ok(targets.every(t=>!purchase.test(t.href||'')&&!excluded.includes(t.page)&&!excluded.includes(new URL(t.href||'',base).searchParams.get('page'))),label+' has no purchase or support targets');
  }
  for(const route of ['home','support']){
   await accessPage.goto(base+'/index.html?page='+route);
   await accessPage.waitForFunction(lang=>!!window.MT_APP_NAV&&window.MT_I18N?.locale===lang,locale);
   await accessPage.locator('#mtReleaseDialog[open]').waitFor();
   await assertNoAccess(locale+'/'+route+'/release');
   // Include collapsed older release entries, not only visible current-release copy.
   ok(!upsell.test(await accessPage.locator('#mtReleaseDialog').textContent()),locale+'/'+route+' release history has no upsell');
   await accessPage.locator('#mtReleaseDone').click();
   ok(await accessPage.evaluate(()=>MT_APP_NAV.current==='home'&&document.querySelector('#home').classList.contains('active')&&new URL(location.href).searchParams.get('page')==='home'),locale+'/'+route+' resolves to home');
   await assertNoAccess(locale+'/'+route+'/home');
   await accessPage.evaluate(()=>localStorage.removeItem('mt.lastSeenReleaseBuild'));
  }
  for(const route of excluded){
   await accessPage.goto(base+'/index.html?page='+route);
   await accessPage.waitForFunction(()=>window.MT_APP_NAV?.current==='home');
   await assertNoAccess(locale+'/'+route+'/direct');
  }
  // The preceding reload has no seen-release key: auto-open is delayed by 650 ms.
  // A one-time isVisible() check races that timer (especially with nb in WebKit).
  await accessPage.locator('#mtReleaseDialog[open] #mtReleaseDone').click();
  await accessPage.waitForFunction(()=>!document.getElementById('mtReleaseDialog').open);
  await accessPage.locator('#mobileMenu').click();
  ok(await accessPage.locator('#sidebar [data-page="shift-calendar"]').isVisible(),locale+' calendar is reachable in the app menu at 320 px');
  await accessPage.locator('#sidebar [data-page="shift-calendar"]').click();
  await accessPage.waitForFunction(()=>MT_APP_NAV.current==='shift-calendar'&&document.getElementById('shift-calendar').classList.contains('active'));
  ok(await accessPage.locator('#sc-add').isVisible(),locale+' app menu opens the shift calendar');
  // Regulations & ECA stays on the website in the app: the menu hands the URL to the platform.
  await accessPage.evaluate(()=>{window.__mtOpened=[];window.MT_PLATFORM.openUrl=async u=>{window.__mtOpened.push(u)}});
  await accessPage.locator('#mobileMenu').click();
  ok(await accessPage.locator('#sidebar [data-page="regulatory"]').isVisible(),locale+' Regulations stays visible in the app menu');
  await accessPage.locator('#sidebar [data-page="regulatory"]').click();
  ok(JSON.stringify(await accessPage.evaluate(()=>window.__mtOpened))===JSON.stringify(['https://www.marinetools.app/regulatory.html'])&&await accessPage.evaluate(()=>MT_APP_NAV.current)==='shift-calendar',locale+' Regulations opens the website externally and the app stays put');
  for(const [route,file,content] of [['glossary-view','glossary.html','#g-list .g-term']]){
   await accessPage.locator('#mobileMenu').click();
   const item=accessPage.locator('#sidebar [data-page="'+route+'"]');
   ok(await item.isVisible(),locale+' '+route+' is reachable in the app menu at 320 px');
   await item.click();
   await accessPage.waitForFunction(({route,file,content,locale})=>{
    const frame=document.querySelector('#'+route+'.active iframe'),doc=frame?.contentDocument;
    return window.MT_APP_NAV.current===route&&doc?.readyState==='complete'&&
     doc.location.origin===location.origin&&doc.location.pathname.endsWith('/'+file)&&
     new URL(doc.location.href).searchParams.get('embed')==='1'&&doc.documentElement.lang===locale&&
     doc.documentElement.classList.contains('mt-reference-embed')&&!!doc.querySelector(content);
   },{route,file,content,locale});
   ok(await accessPage.locator('#'+route+' iframe').isVisible(),locale+' app menu loads '+file+' as a same-origin embedded document');
   ok(await accessPage.locator('#'+route+' iframe').evaluate(frame=>frame.contentDocument.documentElement.scrollWidth<=frame.clientWidth+2),locale+' '+route+' document fits 320 px');
   ok(await accessPage.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),locale+' '+route+' shell fits 320 px');
   await assertNoAccess(locale+'/'+route);
  }
  for(const route of ['fuel','vessel-calcs','engineering','electrical','quick','shift-calendar','profile','settings','contact','about','privacy']){
   await accessPage.evaluate(id=>__marineToolsOpenPage(id),route);
   await assertNoAccess(locale+'/'+route);
  }
  ok(await accessPage.evaluate(()=>JSON.parse(localStorage.getItem('mt.favorites')).some(x=>x.page==='ships')&&JSON.parse(localStorage.getItem('mt.recent')).some(x=>x.page==='challenges')&&JSON.parse(localStorage.getItem('mt-supporter-v1')).test==='retained'),locale+' hidden website records survive');
  const backup=await accessPage.evaluate(()=>{
   __marineToolsOpenPage('home');
   document.getElementById('homePinTool').value='generator-load-margin';
   document.querySelector('[data-home-action="pin-selected"]').click();
   __marineToolsOpenPage('settings');
   const save=MT_PLATFORM.saveText;let captured;
   MT_PLATFORM.saveText=async(name,text)=>{captured=JSON.parse(text)};
   try{document.getElementById('exportData').click();return captured}finally{MT_PLATFORM.saveText=save}
  });
  ok(backup.favorites.some(x=>x.page==='ships')&&backup.favorites.some(x=>x.page==='engineering')&&backup.recent.some(x=>x.page==='challenges'),locale+' pinning and backup retain hidden website records');
  ok(accessErrors.length===0,locale+' direct entries have no page errors: '+accessErrors.join('; '));
  ok(consoleErrors.length===0,locale+' direct entries have no console errors: '+consoleErrors.join('; '));
  await accessContext.close();
 }
 // Only this endpoint may use the production origin. All scenarios run in each
 // language, with dates fixed independently from the machine running the suite.
 for(const locale of ['en','nb'])for(const mode of ['upcoming','forbidden','html','network','http','offline']){
  // WebKit: Playwright cannot intercept requests from a page controlled by a service worker, so the mocked API
  // would be bypassed. Block the worker there; Chromium and Firefox keep it (cache assertions still run).
  const freeContext=await browser.newContext({viewport:{width:320,height:740},...(engine==='webkit'?{serviceWorkers:'block'}:{})}),freePage=await freeContext.newPage(),requests=[];
  await freeContext.addInitScript(lang=>localStorage.setItem('mt.locale.v1',JSON.stringify(lang)),locale);
  await freePage.clock.setFixedTime(new Date(mode==='upcoming'?'2027-01-01T12:00:00Z':'2027-02-02T12:00:00Z'));
  const future='2028-03-15T12:00:00Z',marker='MT_FREE_HTML_MEMORY_ONLY_42';
  await freeContext.route('https://api.marinetools.app/api/supporter/content/*',async route=>{
   const request=route.request();requests.push({url:request.url(),headers:await request.allHeaders()});
   const headers={'access-control-allow-origin':'*','cache-control':'private, no-store'};
   if(mode==='network')return route.abort('internetdisconnected');
   if(mode==='forbidden')return route.fulfill({status:403,headers,contentType:'application/json',body:JSON.stringify({code:'supporter_only',freeFrom:future})});
   if(mode==='http')return route.fulfill({status:503,headers,body:'Unavailable'});
   return route.fulfill({status:200,headers,contentType:'text/html',body:`<!doctype html><html><head><style>body{overflow-wrap:anywhere}</style></head><body><h1>${marker}</h1><button id="frame-test" onclick="this.textContent='Clicked'">Run</button><script>localStorage.setItem('part-html','${marker}');sessionStorage.setItem('part-html','${marker}');document.body.dataset.ran=localStorage.getItem('part-html');try{parent.localStorage.setItem('part-escape','${marker}')}catch{};try{caches.open('part-cache').then(c=>c.put('/part-html',new Response('${marker}'))).catch(()=>{})}catch{}</script></body></html>`});
  });
  await freePage.goto(base+'/index.html');await freePage.waitForFunction(lang=>window.MT_APP_NAV&&MT_I18N?.locale===lang,locale);
  await freePage.locator('#mtReleaseDialog[open] #mtReleaseDone').click();
  const snapshot=()=>freePage.evaluate(async()=>({storage:{...localStorage},cache:await Promise.all((await caches.keys()).sort().map(async key=>({key,urls:(await(await caches.open(key)).keys()).map(r=>r.url)})))}));
  // Let the shell finish installation so cache comparisons include only content work.
  if(engine!=='webkit')await freePage.evaluate(()=>navigator.serviceWorker.ready);
  const before=await snapshot();
  ok(await freePage.locator('#home .home-reference-card[data-app-part]').count()===15,locale+'/'+mode+' restores every original home part card');
  ok(await freePage.locator('#mtReleaseEarlyParts [data-app-part]').count()===16,locale+'/'+mode+' release list includes the complete catalogue, including setups');
  ok(!upsell.test(await freePage.locator('#home').innerText()),locale+'/'+mode+' home cards have neutral copy');
  if(mode==='upcoming'){
   ok(await freePage.locator('#home .home-reference-card[data-app-part][aria-disabled="true"]').count()===15,locale+' all upcoming cards show date states');
   ok(await freePage.locator('#homeShortcuts a[data-app-part="ships"]').count()===1,locale+' active-vessel shortcut has availability');
   await freePage.evaluate(()=>__marineToolsOpenPage('profile'));
   ok(await freePage.locator('#profile a[data-app-part="ships"][aria-disabled="true"]').count()===1,locale+' profile link has availability');
  }else{
   ok(await freePage.locator('#home .home-reference-card[data-app-part][aria-disabled="false"]').count()===15,locale+' all released cards open their parts');
  }
  if(mode==='offline')await freeContext.setOffline(true);
  await freePage.evaluate(()=>__marineToolsOpenPage('challenges'));
  const status=freePage.locator('#challenges [data-app-part-status]');
  if(mode==='upcoming'||mode==='forbidden'){
   const iso=mode==='forbidden'?future:'2027-01-29';
   const expected=(locale==='nb'?'Kommer ':'Coming ')+await freePage.evaluate(({locale,iso})=>new Intl.DateTimeFormat(locale==='nb'?'nb-NO':'en-GB',{dateStyle:'long'}).format(new Date(iso)),{locale,iso});
   await status.filter({hasText:expected}).waitFor();ok((await status.innerText())===expected,locale+'/'+mode+' uses the correct localized date');
   ok(await freePage.locator('#challenges iframe').count()===0,locale+'/'+mode+' has no player before the free date');
   ok(!upsell.test(await freePage.locator('body').innerText()),locale+'/'+mode+' has no upsell');
   ok(requests.length===(mode==='upcoming'?0:1),locale+'/'+mode+' only checks the server when the catalogue date has passed');
   ok((await freePage.locator('#sidebar [data-app-part="challenges"]').innerText()).includes(expected),locale+'/'+mode+' sidebar matches availability');
   await freePage.evaluate(()=>__marineToolsOpenPage('home'));
   await freePage.locator('#mtWhatsNew').dispatchEvent('click'); // sidebar is closed at 320 px
   ok((await freePage.locator('#mtReleaseEarlyParts [data-app-part="challenges"]').innerText()).includes(expected),locale+'/'+mode+' release list matches availability');
  }else if(mode==='html'){
   const frame=freePage.frameLocator('#challenges iframe');
   await frame.locator('body[data-ran="'+marker+'"]').waitFor();
   ok((await frame.locator('h1').innerText())===marker,locale+' API HTML scripts run inside the player');
   await frame.locator('#frame-test').click();ok(await frame.locator('#frame-test').innerText()==='Clicked',locale+' sandboxed inline controls work');
   ok(await freePage.locator('#challenges iframe').getAttribute('sandbox')==='allow-scripts',locale+' frame has no parent-origin, download or navigation privileges');
   await freePage.evaluate(()=>__marineToolsOpenPage('home'));ok(await freePage.locator('.mt-app-part-player').count()===0,locale+' leaving destroys the player');
   await freePage.evaluate(()=>__marineToolsOpenPage('challenges'));await frame.locator('h1').waitFor();ok(requests.length===2,locale+' reopening fetches a fresh memory-only copy');
   await freePage.evaluate(()=>MT_I18N.set(MT_I18N.locale==='en'?'nb':'en'));await freePage.waitForFunction(()=>!!document.querySelector('#challenges iframe'));
   ok(new URL(requests.at(-1).url).searchParams.get('lang')===(locale==='en'?'nb':'en'),'Player refetches in the current app language');
  }else{
   await status.filter({hasText:locale==='nb'?'Krever internettforbindelse':'Needs an internet connection'}).waitFor();
   ok(await freePage.locator('#challenges iframe').count()===0,locale+'/'+mode+' failures keep content absent');
   await freePage.evaluate(()=>__marineToolsOpenPage('home'));await freePage.evaluate(()=>__marineToolsOpenPage('challenges'));
   await status.filter({hasText:locale==='nb'?'Krever internettforbindelse':'Needs an internet connection'}).waitFor();
   if(mode==='offline'){
    ok(requests.length===0,locale+' offline device does not attempt a fetch');await freeContext.setOffline(false);
    await freePage.evaluate(()=>__marineToolsOpenPage('home'));await freePage.evaluate(()=>__marineToolsOpenPage('challenges'));
    await freePage.frameLocator('#challenges iframe').locator('h1').waitFor();ok(requests.length===1,locale+' reconnecting retries on the next open');
   }else ok(requests.length===2,locale+'/'+mode+' retries on next open');
  }
  const after=await snapshot();
  ok(requests.every(r=>!Object.keys(r.headers).some(k=>k.toLowerCase()==='authorization')),locale+'/'+mode+' never sends Authorization');
  ok(requests.every(r=>new URL(r.url).pathname==='/api/supporter/content/challenges'),locale+'/'+mode+' uses only the free-content endpoint');
  if(requests.length)ok(new URL(requests[0].url).searchParams.get('lang')===locale,locale+'/'+mode+' requests the app language');
  ok(!JSON.stringify(after.storage).includes(marker)&&!after.storage['part-html']&&!after.storage['part-escape'],locale+'/'+mode+' stores no HTML or frame storage in localStorage');
  ok(Object.entries(before.storage).filter(([k])=>/ship-library|presets|supporter/.test(k)).every(([k,v])=>after.storage[k]===v),locale+'/'+mode+' preserves existing user data');
  ok(JSON.stringify(after.cache)===JSON.stringify(before.cache),locale+'/'+mode+' does not write content to Cache Storage');
  ok(await freePage.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),locale+'/'+mode+' fits 320 px');
  await freeContext.close();
 }
 await page.evaluate(()=>__marineToolsOpenPage('vessel-calcs'));await page.locator('#calcAirDraft').click();ok(/3[.,]20 m remaining clearance/.test(await page.locator('#resAirDraft').textContent()),'Independent clearance: 25 - 0.8 - 20 - 1 = 3.20 m');
 await page.evaluate(()=>__marineToolsOpenPage('electrical'));await page.locator('#calc3p').click();ok((await page.locator('#res3p').textContent()).includes((Math.sqrt(3)*400*143*.85/1000).toFixed(1)+' kW'),'Independent three-phase power reference');
 await page.locator('#mt-app-back').click();await page.waitForFunction(()=>MT_APP_NAV.current==='vessel-calcs');ok(await page.locator('#calcAirDraft').isVisible(),'App back returns to previous tool');
 await page.goForward();await page.waitForFunction(()=>MT_APP_NAV.current==='electrical');ok(await page.locator('#calc3p').isVisible(),'Forward restores electrical navigation');
 await page.locator('#mt-app-back').click();await page.waitForFunction(()=>MT_APP_NAV.current==='vessel-calcs');ok(await page.locator('#calcAirDraft').isVisible(),'Back still works after forward');
 await page.locator('#resAirDraft').locator('xpath=ancestor::*[contains(@class,"tool-card")][1]').locator('.copy-result').click();await page.waitForFunction(()=>window.__qaClipboard?.includes('3.20'));ok(true,'Copy reaches platform adapter');
 await page.evaluate(()=>__marineToolsOpenPage('settings'));await page.evaluate(()=>localStorage.setItem('mt-student-learning-v2',JSON.stringify({version:1,completed:['backup-test']})));const download=page.waitForEvent('download');await page.locator('#exportData').click();const file=await download;const saved=path.join(out,'app-backup.json');await file.saveAs(saved);ok(JSON.parse(fs.readFileSync(saved)).format==='Marine Tools local backup','Actual backup file export through adapter');ok(JSON.parse(fs.readFileSync(saved)).extraLocal.educationRecords['mt-student-learning-v2'].includes('backup-test'),'Education data included in backup');await page.evaluate(()=>localStorage.removeItem('mt-student-learning-v2'));page.once('dialog',d=>d.accept());await page.locator('#importDataFile').setInputFiles(saved);await page.waitForFunction(()=>localStorage.getItem('mt-student-learning-v2')?.includes('backup-test'));ok(true,'Education data restored from backup');
 await page.evaluate(()=>__marineToolsOpenPage('privacy'));ok((await page.locator('#privacy').textContent()).includes('Nothing is sent until you agree in the app'),'App privacy matches consent-based telemetry');ok(!(await page.locator('#privacy').textContent()).includes('Usage analytics can be disabled'),'Website analytics policy is replaced in candidate');
 await page.evaluate(()=>__marineToolsOpenPage('vessel-calcs'));await page.locator('#airMargin').fill('1.5');await page.locator('#airMargin').dispatchEvent('change');await page.evaluate(()=>MT_APP_DRAFTS.flush());await page.reload();await page.waitForFunction(()=>!!window.MT_APP_NAV);await page.waitForFunction(()=>document.querySelector('#airMargin')?.value==='1.5');ok(await page.locator('#airMargin').inputValue()==='1.5','Raw app input survives reopening');await page.locator('#airMargin').fill('1');await page.locator('#airMargin').dispatchEvent('change');await page.evaluate(()=>MT_APP_DRAFTS.flush());
 const phoneLayoutChecks=await require('./app-phone-layout-20261027.cjs')(page,out);checks+=phoneLayoutChecks;
 await page.setViewportSize({width:1440,height:900});
 await page.evaluate(async()=>{await navigator.serviceWorker.ready;if(!navigator.serviceWorker.controller)await new Promise(r=>navigator.serviceWorker.addEventListener('controllerchange',r,{once:true}))});
 const cached=await page.evaluate(async()=>{const keys=await caches.keys();return (await Promise.all(keys.map(async k=>(await(await caches.open(k)).keys()).map(r=>r.url)))).flat()});ok(cached.some(u=>u.endsWith('/index.html')),'Public PWA shell cached');ok(cached.some(u=>u.endsWith('/students/index.html')),'Education included in offline cache');
 ok(await page.evaluate(async()=>(await caches.keys()).some(k=>k.startsWith('marine-tools-app-preview-'+window.MT_APP_CONFIG.version+'-')&&/[a-f0-9]{16}$/.test(k))),'Offline package cache is versioned by asset contents');
 // Regulations & ECA is not part of app 0.6.1 (it stays on the website).
 // (glossary/regulatory.css is the Glossary's own stylesheet and stays.)
 ok(!cached.some(u=>/\/regulatory\/|\/regulatory(?:-links)?\.(?:html|js)$/.test(new URL(u).pathname)),'No regulatory map assets in the PWA precache');
 upgradeWorker=true;await page.evaluate(async()=>{localStorage.setItem('mt.app.qa.upgrade','retained');const r=await navigator.serviceWorker.getRegistration();await r.update()});await page.locator('#mt-app-update').waitFor({state:'visible'});await page.evaluate(()=>window.__beforeWorkerUpdate=true);await page.locator('#mt-app-update').click();await page.waitForFunction(()=>!window.__beforeWorkerUpdate&&!!window.MT_APP_NAV);ok(await page.evaluate(()=>localStorage.getItem('mt.app.qa.upgrade'))==='retained','User-applied worker update preserves local work');
 // A stopped server proves the cache works without relying on emulated network state.
 server.closeAllConnections();await new Promise(r=>server.close(r));server=null;await page.evaluate(()=>window.__beforeOfflineNavigation=true);let offlineNavigationError='';await page.goto(base+'/index.html?offline-check=1').catch(e=>{offlineNavigationError=e.message});await page.waitForFunction(()=>window.MT_APP_PREVIEW&&!window.__beforeOfflineNavigation&&!!window.MT_APP_NAV&&document.readyState==='complete');await page.evaluate(()=>__marineToolsOpenPage('vessel-calcs'));await page.locator('#calcAirDraft').click();ok(/3[.,]20 m remaining clearance/.test(await page.locator('#resAirDraft').textContent()),'Fresh offline navigation retains working calculator');
 await context.setOffline(true);await page.setViewportSize({width:390,height:844});ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'Mobile package fits screen');await page.screenshot({path:path.join(out,'offline-mobile.png'),fullPage:true,animations:'disabled'});
 ok(!external.some(u=>/api\.marinetools\.app|cloudflareinsights|google-analytics|offline-app\.invalid/.test(u)),'CSP prevents production/live network requests');ok(errors.length===0,'No package runtime exceptions: '+errors.join('; '));fs.writeFileSync(path.join(out,'results.json'),JSON.stringify({status:'PASS',engine,checks,errors,offlineNavigationError,externalRequests:external},null,2));console.log(JSON.stringify({status:'PASS',engine,checks}));
})().catch(async e=>{console.error(e);if(page){try{const d=await page.evaluate(async()=>({url:location.href,draft:localStorage.getItem('mt.app.tool-drafts.v1'),air:document.querySelector('#airMargin')?.value,ready:document.readyState,title:document.title,body:document.body?.innerText.slice(0,3000),scripts:[...document.scripts].map(s=>s.src),app:!!window.MT_APP_PREVIEW,api:typeof window.__marineToolsOpenPage,caches:await caches.keys()}));console.error(JSON.stringify(d));fs.writeFileSync(path.join(out,'failure.json'),JSON.stringify({error:e.message,errors,diagnostics:d},null,2));await page.screenshot({path:path.join(out,'failure.png'),fullPage:true,animations:'disabled'})}catch{}}process.exitCode=1}).finally(async()=>{await browser?.close();server?.close()});
