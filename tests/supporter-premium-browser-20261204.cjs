/* Premium presentation with synthetic signed-pass-shaped data and mocked services only. */
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),pw=require('playwright');
const root=path.resolve(__dirname,'..'),engine=process.argv[2]||'chromium';
const API='https://api.marinetools.app',STORAGE='mt-supporter-v1',THEME='mt-supporter-theme-v1';
const KEY='MARINETOOLS-TEST-PREMIUM-00000001';
const pass=exp=>Buffer.from(JSON.stringify({v:1,exp})).toString('base64url')+'.mock-signature';
const saved=exp=>({key:KEY,pass:pass(exp),expires:new Date(exp).toISOString()});
const server=http.createServer((req,res)=>{
 let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
 if(file!==root&&!file.startsWith(root+path.sep))return res.writeHead(403).end();
 if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,'index.html');
 if(!fs.existsSync(file)||!fs.statSync(file).isFile())return res.writeHead(404).end();
 res.setHeader('Content-Type',({'.js':'application/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp'})[path.extname(file)]||'application/octet-stream');
 fs.createReadStream(file).pipe(res);
});
let browser;
(async()=>{
 assert.ok(['chromium','firefox','webkit'].includes(engine),'supported browser argument');
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port;
 browser=await pw[engine].launch();
 const context=await browser.newContext({viewport:{width:1280,height:900},serviceWorkers:'block'});
 const page=await context.newPage(),errors=[];
 let mode='success',activationCount=0;
 page.on('pageerror',error=>errors.push(error.message));
 // Keep the eight-week window deterministic even when CI runs after the public launch date.
 await page.clock.install({time:new Date('2026-12-04T12:00:00Z')});
 await page.route('**/*',async route=>{
  const request=route.request(),url=new URL(request.url());
  if(url.origin===base)return route.continue();
  if(url.origin!==API)return route.abort();
  const headers={'access-control-allow-origin':base,'access-control-allow-methods':'GET,POST,OPTIONS','access-control-allow-headers':'content-type,authorization'};
  if(request.method()==='OPTIONS')return route.fulfill({status:204,headers});
  if(url.pathname==='/api/supporter/activate'){
   activationCount++;assert.deepEqual(request.postDataJSON(),{key:KEY});
   const exp=await page.evaluate(()=>Date.now()+7*864e5);
   return route.fulfill({status:mode==='success'?200:503,headers,contentType:'application/json',body:JSON.stringify(mode==='success'?{supporter:true,pass:pass(exp),expires:new Date(exp).toISOString()}:{code:'unavailable'})});
  }
  if(url.pathname==='/api/supporter/content/challenges')return route.fulfill({status:403,headers,contentType:'application/json',body:JSON.stringify({code:'supporter_only',freeFrom:'2027-01-29'})});
  return route.fulfill({status:200,headers,contentType:'application/json',body:'{}'});
 });
 await page.addInitScript(()=>{
  localStorage.setItem('mt.lastSeenReleaseBuild','20261208-v8-19-0');
  localStorage.setItem('mt.settings',JSON.stringify({usageAnalytics:false}));
 });
 const ready=async()=>{
  await page.waitForFunction(()=>!!window.MT_SUPPORTER&&!!document.getElementById('setSupporterTheme'));
  await page.evaluate(()=>window.MT_I18N.ready);
 };
 const settle=async(sel,text)=>page.waitForFunction(([sel,text])=>document.querySelector(sel)?.textContent===text,[sel,text],{timeout:5000}).catch(()=>{});
 const visit=async id=>{await page.evaluate(id=>window.__marineToolsOpenPage(id),id);await page.waitForFunction(id=>document.getElementById(id)?.classList.contains('active'),id)};
 const setStored=value=>page.evaluate(([key,value])=>{
  if(value)localStorage.setItem(key,JSON.stringify(value));else localStorage.removeItem(key);
  window.dispatchEvent(new StorageEvent('storage',{key}));
 },[STORAGE,value]);
 const theme=()=>page.getAttribute('html','data-theme');
 const storedTheme=()=>page.evaluate(key=>localStorage.getItem(key),THEME);
 const openNews=async()=>{await page.evaluate(()=>document.getElementById('mtWhatsNew').click());await page.waitForFunction(()=>document.getElementById('mtReleaseDialog').open)};
 const closeNews=()=>page.evaluate(()=>document.getElementById('mtReleaseDialog').close());
 const fresh=async()=>saved(await page.evaluate(()=>Date.now()+7*864e5));
 const fits=async(label,selector)=>{
  const overflow=await page.evaluate(selector=>{
   const nodes=[document.documentElement,document.querySelector('.topbar'),document.querySelector(selector)];
   return nodes.filter(Boolean).filter(el=>{const box=el.getBoundingClientRect();return el.scrollWidth>el.clientWidth+1||box.left<-1||box.right>innerWidth+1}).map(el=>el.id||el.className||el.tagName);
  },selector);
  assert.deepEqual(overflow,[],label+' fits at 320 px');
 };

 await page.goto(base+'/?page=settings');await ready();
 assert.equal(await page.locator('#mt-supporter-chip').isVisible(),false,'no free-user chip');
 assert.equal(await page.locator('#setSupporterTheme').isDisabled(),true,'themes are locked');
 assert.equal(await page.locator('#supporterThemeLock').isVisible(),true);
 assert.equal(await page.getAttribute('#supporterThemeLock a','href'),'?page=support');
 await openNews();
 assert.equal(await page.textContent('#mtEarlyPartsTitle'),'Coming for everyone');assert.equal(await page.locator('.mt-release-parts-list').getAttribute('open'),null,'tool list starts collapsed for visitors');assert.match(await page.textContent('.mt-release-parts-count'),/^\d+ tools with supporter early access/);
 assert.match(await page.textContent('#mtReleaseEarlyParts'),/25 short maritime training games/);
 for(const [id,title,summary] of [['stability','Stability Lab','GZ curve, weight shifts and free surface, step by step'],['workbench','Formula Workbench','Pick what to solve for and follow the units step by step'],['switchboard','Switchboard Trainer','Single-line diagram, synchronising, blackout recovery and shore power'],['notebook','Study Notebook','Your own notes linked to tools, calculations and formulas'],['decisions','Decision Trainer','What do you do now? Branching cases for engine room, electrical and bridge'],['sketch','Sketch Workshop','Draw simple system sketches with marine symbols and export them']]){
  assert.equal(await page.textContent(`[data-early-part="${id}"] strong`),title);
  assert.equal(await page.textContent(`[data-early-part="${id}"] p:not([data-no-translate])`),summary);
  assert.match(await page.textContent(`[data-early-part="${id}"]`),/1 February 2027/);
 }
 assert.match(await page.textContent('#mtReleaseEarlyParts'),/Free for everyone from 29 January 2027/);
 assert.equal(await page.getAttribute('.mt-early-support-link','href'),'?page=support');
 assert.equal(await page.locator('[data-early-part] a').count(),0);
 await closeNews();
 // Both free display modes still work before activation.
 await page.click('#themeToggle');assert.equal(await theme(),'bridge');
 await page.click('#themeToggle');assert.equal(await theme(),'');

 // A seeded pass is shaped like the worker's {v:1,exp}.sig and does not create a thank-you.
 await setStored(await fresh());
 await page.waitForFunction(()=>!document.getElementById('setSupporterTheme').disabled);
 assert.equal(activationCount,0,'a fresh pass does not renew');
 assert.equal(await page.locator('#mt-supporter-chip').isVisible(),true);
 assert.equal(await page.textContent('#mt-supporter-chip'),'Supporter');
 assert.equal(await page.getAttribute('#mt-supporter-chip','href'),'?page=support');
 assert.equal(await page.locator('#supporterThemeLock').isVisible(),false);
 assert.equal(await page.evaluate(()=>getComputedStyle(document.getElementById('mt-supporter-chip')).borderTopColor),'rgb(212, 175, 55)','gold chip');
 await openNews();assert.equal(await page.textContent('#mtEarlyPartsTitle'),'Your head start');assert.notEqual(await page.locator('.mt-release-parts-list').getAttribute('open'),null,'tool list open for supporters');
 assert.equal(await page.getAttribute('[data-early-part="challenges"] a','href'),'?page=challenges');
 assert.equal(await page.textContent('[data-early-part="challenges"] a'),'Open');
 for(const id of ['stability','workbench','switchboard','notebook','decisions','sketch'])assert.equal(await page.getAttribute(`[data-early-part="${id}"] a`,'href'),'?page='+id);
 assert.match(await page.textContent('#mtReleaseEarlyParts'),/29 January 2027/);await closeNews();
 await visit('support');
 assert.equal(await page.locator('#mt-supporter-thanks').count(),0,'restoring a pass is silent');
 assert.equal(await page.evaluate(()=>getComputedStyle(document.getElementById('mt-supporter-card')).borderTopColor),'rgb(212, 175, 55)','active card has gold border');

 await visit('settings');const backgrounds=[];
 for(const id of ['teak-brass','polar-night','deep-sea']){
  await page.selectOption('#setSupporterTheme',id);assert.equal(await theme(),id);
  assert.equal(await storedTheme(),JSON.stringify(id));
  assert.equal(await page.evaluate(()=>localStorage.getItem('mt.theme')),'"dark"','normal preference keeps its format');
  backgrounds.push(await page.evaluate(()=>getComputedStyle(document.body).backgroundColor));
  await page.reload();await ready();
  assert.equal(await theme(),id,'theme survives reload');
  assert.equal(await page.inputValue('#setSupporterTheme'),id);
 }
 assert.equal(new Set(backgrounds).size,3,'each palette has a different visible background');
 await page.click('#themeToggle');assert.equal(await theme(),'bridge','bridge overrides the colour palette');
 assert.equal(await storedTheme(),'"deep-sea"');
 await page.click('#themeToggle');assert.equal(await theme(),'deep-sea','toggle returns to saved supporter palette');
 await page.selectOption('#setSupporterTheme','');assert.equal(await theme(),'','normal dark can be selected');
 await page.selectOption('#setSupporterTheme','deep-sea');

 // Expiry while the page remains open falls back without deleting the saved palette.
 await visit('support');mode='unavailable';await setStored(saved(await page.evaluate(()=>Date.now()+1500)));
 await page.waitForFunction(()=>document.getElementById('mt-supporter-card').getAttribute('aria-busy')==='false');
 await page.clock.fastForward(2500);
 await page.waitForFunction(()=>!window.MT_SUPPORTER.isSupporter());
 await visit('settings');
 assert.equal(await theme(),'');assert.equal(await storedTheme(),'"deep-sea"');
 assert.equal(await page.locator('#mt-supporter-chip').isVisible(),false);
 assert.equal(await page.locator('#setSupporterTheme').isDisabled(),true);
 await page.click('#themeToggle');assert.equal(await theme(),'bridge','bridge remains free after expiry');
 await page.reload();await ready();assert.equal(await theme(),'bridge','normal bridge preference survives expiry/reload');
 assert.equal(await storedTheme(),'"deep-sea"');
 await page.click('#themeToggle');assert.equal(await theme(),'');
 await openNews();assert.equal(await page.textContent('#mtEarlyPartsTitle'),'Coming for everyone');await closeNews();

 // A successful manual activation creates one dismissible panel; renewal never creates one.
 await visit('support');mode='success';
 await page.fill('#mt-supporter-key',KEY);await page.click('[data-supporter-activate]');
 await page.waitForFunction(()=>document.getElementById('mt-supporter-card').getAttribute('aria-busy')==='false');
 assert.equal(await page.locator('#mt-supporter-thanks').count(),1);
 assert.match(await page.textContent('#mt-supporter-thanks-title'),/Thank you for supporting Marine Tools/);
 assert.match(await page.textContent('#mt-supporter-thanks'),/25 short maritime training games/);
 assert.deepEqual(await page.locator('#mt-supporter-thanks a').allTextContents(),['Open Challenges','Open Ship library','Open Saved setups','Open Formula sheets','Open Exam training','Open Voyage scenarios','Open Tank sandbox','Open Performance Lab','Open Fault trainer','Open System Explorer','Open Stability Lab','Open Formula Workbench','Open Switchboard Trainer','Open Study Notebook','Open Decision Trainer','Open Sketch Workshop']);
 assert.deepEqual(await page.locator('#mt-supporter-thanks a').evaluateAll(as=>as.map(a=>a.getAttribute('href'))),['?page=challenges','?page=ships','?page=fuel','?page=formulas','?page=exam','?page=scenarios','?page=tanks','?page=performance','?page=faults','?page=systems','?page=stability','?page=workbench','?page=switchboard','?page=notebook','?page=decisions','?page=sketch']);
 assert.equal(await theme(),'deep-sea','reactivation restores saved palette');
 // Translate the actual activation panel and all new presentation surfaces, including small layouts.
 await page.setViewportSize({width:320,height:800});
 for(const locale of ['nb','en']){
  await page.evaluate(locale=>window.MT_I18N.set(locale),locale);
  assert.equal(await page.textContent('#mt-supporter-chip'),locale==='nb'?'Støttespiller':'Supporter');
  assert.equal(await page.textContent('#mt-supporter-thanks-title'),locale==='nb'?'Takk for at du støtter Marine Tools':'Thank you for supporting Marine Tools');
  assert.deepEqual(await page.locator('#mt-supporter-thanks a').allTextContents(),locale==='nb'?['Åpne Utfordringer','Åpne skipsbiblioteket','Åpne lagrede oppsett','Åpne formelark','Åpne eksamenstrening','Åpne reisescenarioer','Åpne tanksandkassen','Åpne ytelseslaben','Åpne feilsøkingstreneren','Åpne systemutforskeren','Åpne stabilitetslaben','Åpne formelverkstedet','Åpne tavletreneren','Åpne studienotatboken','Åpne beslutningstreneren','Åpne skisseverkstedet']:['Open Challenges','Open Ship library','Open Saved setups','Open Formula sheets','Open Exam training','Open Voyage scenarios','Open Tank sandbox','Open Performance Lab','Open Fault trainer','Open System Explorer','Open Stability Lab','Open Formula Workbench','Open Switchboard Trainer','Open Study Notebook','Open Decision Trainer','Open Sketch Workshop']);
  await fits('support '+locale,'#support');
  await visit('settings');await settle('.mt-supporter-themes legend',locale==='nb'?'Temaer for støttespillere':'Supporter themes');
  assert.equal(await page.textContent('.mt-supporter-themes legend'),locale==='nb'?'Temaer for støttespillere':'Supporter themes');
  assert.equal(await page.textContent('#setSupporterTheme option[value="teak-brass"]'),locale==='nb'?'Teak og messing':'Teak & brass');
  assert.equal(await page.textContent('#setSupporterTheme option[value="polar-night"]'),locale==='nb'?'Polarnatt':'Polar night');
  assert.equal(await page.textContent('#setSupporterTheme option[value="deep-sea"]'),locale==='nb'?'Dyphav':'Deep sea');
  await fits('settings '+locale,'#settings');
  await openNews();await settle('#mtEarlyPartsTitle',locale==='nb'?'Ditt forsprang':'Your head start');
  assert.equal(await page.textContent('#mtEarlyPartsTitle'),locale==='nb'?'Ditt forsprang':'Your head start');
  for(const [id,title,summary] of locale==='nb'?[['stability','Stabilitetslab','GZ-kurve, vektflytting og fri overflate, steg for steg'],['workbench','Formelverksted','Velg hva du løser for, og følg enhetene steg for steg'],['switchboard','Tavletrener','Enlinjeskjema, synkronisering, black-out og landstrøm'],['notebook','Studienotatbok','Egne notater koblet til verktøy, utregninger og formler'],['decisions','Beslutningstrener','Hva gjør du nå? Situasjoner med valg for maskin, elektro og bro'],['sketch','Skisseverksted','Tegn enkle systemskisser med maritime symboler og eksporter dem']]:[['stability','Stability Lab','GZ curve, weight shifts and free surface, step by step'],['workbench','Formula Workbench','Pick what to solve for and follow the units step by step'],['switchboard','Switchboard Trainer','Single-line diagram, synchronising, blackout recovery and shore power'],['notebook','Study Notebook','Your own notes linked to tools, calculations and formulas'],['decisions','Decision Trainer','What do you do now? Branching cases for engine room, electrical and bridge'],['sketch','Sketch Workshop','Draw simple system sketches with marine symbols and export them']]){
   assert.equal(await page.textContent(`[data-early-part="${id}"] strong`),title);
   assert.equal(await page.textContent(`[data-early-part="${id}"] p:not([data-no-translate])`),summary);
   assert.equal(await page.getAttribute(`[data-early-part="${id}"] a`,'href'),'?page='+id);
  }
  assert.match(await page.textContent('#mtReleaseEarlyParts'),locale==='nb'?/Gratis for alle fra 29\. januar 2027/:/Free for everyone from 29 January 2027/);
  await fits('news '+locale,'#mtReleaseDialog');await closeNews();await visit('support');
 }
 await page.click('#mt-supporter-thanks button');
 assert.equal(await page.locator('#mt-supporter-thanks').count(),0);
 const before=activationCount;await setStored(saved(await page.evaluate(()=>Date.now()+864e5)));
 await page.waitForFunction(()=>document.getElementById('mt-supporter-card').getAttribute('aria-busy')==='false');
 assert.equal(activationCount,before+1,'near-expiry pass renews silently');
 assert.equal(await page.locator('#mt-supporter-thanks').count(),0,'silent renewal does not show thank-you');
 await page.reload();await ready();await visit('support');
 assert.equal(await page.locator('#mt-supporter-thanks').count(),0,'thank-you does not repeat after reload');
 // Each later manual activation has its own thank-you, even with the same code.
 await page.fill('#mt-supporter-key',KEY);await page.click('[data-supporter-activate]');
 await page.waitForFunction(()=>!!document.getElementById('mt-supporter-thanks'));
 assert.equal(await page.locator('#mt-supporter-thanks').count(),1);
 await page.click('#mt-supporter-thanks button');

 await setStored(null);await visit('settings');
 for(const locale of ['en','nb']){
  await page.evaluate(locale=>window.MT_I18N.set(locale),locale);
  assert.equal(await page.locator('#setSupporterTheme').isDisabled(),true);
  assert.equal(await page.textContent('#supporterThemeLock a'),locale==='nb'?'Støttespiller':'Supporter');
  await fits('locked settings '+locale,'#settings');await openNews();
  assert.equal(await page.textContent('#mtEarlyPartsTitle'),locale==='nb'?'Kommer for alle':'Coming for everyone');
  assert.equal(await page.textContent('.mt-early-support-link'),locale==='nb'?'Få tidlig tilgang':'Get early access');
  await fits('free news '+locale,'#mtReleaseDialog');await closeNews();
 }
 // Challenges opens first; Ship library keeps its own later early-access date.
 await page.clock.fastForward(57*864e5);await openNews();
 assert.equal(await page.getAttribute('[data-early-part="challenges"] a','href'),'?page=challenges');
 assert.equal(await page.locator('[data-early-part="ships"] a').count(),0);
 assert.equal(await page.textContent('#mtEarlyPartsTitle'),'Kommer for alle');
 assert.match(await page.textContent('[data-early-part="ships"]'),/1\. februar 2027/);await closeNews();
 // Once both dates have passed, both parts are ordinary public links.
 await page.clock.fastForward(3*864e5);await openNews();
 assert.equal(await page.locator('#mtEarlyPartsTitle').count(),0);
 assert.equal(await page.textContent('#mtAvailablePartsTitle'),'Tilgjengelig nå');
 assert.equal(await page.getAttribute('[data-early-part="challenges"] a','href'),'?page=challenges');
 assert.equal(await page.getAttribute('[data-early-part="ships"] a','href'),'?page=ships');
 for(const id of ['stability','workbench','switchboard','notebook','decisions','sketch'])assert.equal(await page.getAttribute(`[data-early-part="${id}"] a`,'href'),'?page='+id);
 assert.equal(await page.locator('#mtReleaseEarlyParts .mt-early-badge, #mtReleaseEarlyParts .mt-early-support-link').count(),0);
 assert.ok(!/Gratis for alle fra/.test(await page.textContent('#mtReleaseEarlyParts')));
 assert.deepEqual(errors,[],'no page errors');
 console.log(`supporter premium (${engine}): early-access dates, badge, palettes/reload/expiry, manual thanks vs renewal, free bridge, nb and 320 px passed`);
})().catch(error=>{console.error(error);process.exitCode=1}).finally(async()=>{if(browser)await browser.close();server.close()});
