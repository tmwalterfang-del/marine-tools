/* Run: node tests/safety-learning-browser-20261206.cjs chromium|firefox|webkit.
 * Public static page, no genuine pass, provider, device or screen-reader acceptance. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {start}=require('./lib/supporter-ui-20261205.cjs');
const engine=process.argv[2]||'chromium';let test;
const root=path.resolve(__dirname,'..');
(async()=>{
 test=await start(engine);const {page,visit,locale,fits}=test;
 const keyboard=async selector=>{const el=page.locator(selector);await el.focus();await el.press('Enter')};
 const feedback=()=>page.locator('#safetyChoiceFeedback').innerText();
 await visit('safety');
 assert.equal(await page.locator('#safety h1').innerText(),'Safety learning');
 assert.equal(await page.evaluate(()=>localStorage.getItem('mt-supporter-v1')),null);
 assert.equal(await page.evaluate(()=>window.MT_EARLY_PARTS.some(p=>p.id==='safety')),false,'never registered as early access');
 assert.equal(await page.locator('#safety iframe,#safety .mt-early-badge').count(),0);
 assert.equal(test.requests.length,0,'no supporter-content request');
 assert.equal(await page.locator('#safety [role="status"][aria-live="polite"]').count(),2);
 for(const localeId of ['en','nb']){
  await locale(localeId);await keyboard('#safetyRestart');
  assert.equal(await page.locator('#safety h1').innerText(),localeId==='nb'?'Sikkerhetslæring':'Safety learning');
  for(let i=0;i<7;i++){
   // Tab from the first option reaches the second; Enter exercises the reconsider branch.
   await page.locator('[data-safety-choice="0"]').focus();await page.keyboard.press('Tab');
   assert.equal(await page.evaluate(()=>document.activeElement.dataset.safetyChoice),'1');
   await page.keyboard.press('Enter');
   assert.match(await feedback(),/MSC\.581\(110\)/,'source beside every explanation');
   if(i===6){assert.match(await feedback(),localeId==='nb'?/IKKE gå inn selv/:/Do NOT enter yourself/);assert.match(await feedback(),localeId==='nb'?/Slå alarm/:/Raise the alarm/);assert.match(await feedback(),/6\.7\.4, 8\.5, 11\.1–11\.2/)}
   await keyboard('#safetyContinue');
   assert.equal(await page.locator('[data-safety-choice]').count(),2,'reconsider stays in this situation');
   await keyboard('[data-safety-choice="0"]');
   if(i===2)assert.match(await feedback(),/10 min/);
   if(i===3){const text=await feedback();assert.match(text,localeId==='nb'?/20,9/:/20\.9/);assert.match(text,localeId==='nb'?/0,5/:/0\.5/);assert.match(text,/1 %/);assert.match(text,/50 %/);assert.match(text,/7\.4\.1–7\.4\.4, 7\.5/)}
   await fits('#safety,#safety fieldset,#safety button');
   await keyboard('#safetyContinue');
  }
  assert(await page.locator('#safetyEnd').isVisible());
  await keyboard('#safetyRestart');assert(await page.locator('#safetyPrompt').evaluate(el=>el===document.activeElement));
 }
 await locale('en');
 // Watch reflection uses native keyboard controls and comma-aware numeric parsing.
 await page.evaluate(()=>{
  window.safetyWrites=[];window.safetyNetwork=[];
  for(const method of ['setItem','removeItem','clear']){const original=Storage.prototype[method];Storage.prototype[method]=function(...args){if(this===localStorage)window.safetyWrites.push({method,args});return original.apply(this,args)}}
  const originalFetch=window.fetch;window.fetch=function(...args){window.safetyNetwork.push(String(args[0]));return originalFetch.apply(this,args)};
  const originalBeacon=navigator.sendBeacon.bind(navigator);navigator.sendBeacon=function(url,data){window.safetyNetwork.push(String(url));return originalBeacon(url,data)};
 });
 const storage=()=>page.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort()));const before=await storage();
 await keyboard('#safetyReflect');assert.match(await page.locator('#safetyReflectionFeedback').innerText(),/blank is not zero/);
 assert.equal(await page.locator('#safetySleep').inputValue(),'');
 const enter=async(id,value)=>{const el=page.locator('#'+id);await el.focus();await el.press('ControlOrMeta+A');await el.pressSequentially(value)};
 const fill=async values=>{for(const [id,value] of Object.entries(values))await enter(id,value)};
 await fill({safetySleep:'8,5',safetyRest24:'10',safetyRest7:'77',safetyPeriods:'2',safetyLongest:'6',safetySince:'14'});
 await page.locator('#safetySigns').focus();await page.keyboard.press('Home');await page.keyboard.press('ArrowDown');await page.keyboard.press('Tab');
 assert.equal(await page.locator('#safetyReflect').evaluate(el=>el===document.activeElement),true);await page.keyboard.press('Enter');
 assert.match(await page.locator('#safetyReflectionFeedback').innerText(),/8\.5 h/);
 assert.match(await page.locator('#safetyReflectionFeedback').innerText(),/numbers alone cannot tell/,'boundary values never give a fit verdict');
 await enter('safetyRest24','9,5');await enter('safetySince','14,5');await keyboard('#safetyReflect');
 assert.match(await page.locator('#safetyReflectionFeedback').innerText(),/differs from one or more reference/);
 await enter('safetyPeriods','1,5');await keyboard('#safetyReflect');assert.equal(await page.locator('#safetyPeriods').getAttribute('aria-invalid'),'true');
 await enter('safetyPeriods','2');await enter('safetySleep','-1');await keyboard('#safetyReflect');assert.equal(await page.locator('#safetySleep').getAttribute('aria-invalid'),'true');
 await enter('safetySleep','not a number');await keyboard('#safetyReflect');assert.equal(await page.locator('#safetySleep').getAttribute('aria-invalid'),'true');
 await enter('safetySleep','8,5');await enter('safetyLongest','11');await keyboard('#safetyReflect');assert.match(await page.locator('#safetyReflectionFeedback').innerText(),/longest period cannot exceed/);
 await enter('safetyLongest','6');await keyboard('#safetyReflect');
 assert.equal(await storage(),before,'reflection preserves all existing storage');
 assert.deepEqual(await page.evaluate(()=>window.safetyWrites),[],'no localStorage mutation, even with identical values');
 assert.deepEqual(await page.evaluate(()=>window.safetyNetwork),[],'no reflection fetch or beacon');
 await locale('nb');assert.equal(await page.locator('#safetySleep').inputValue(),'8,5','switching language preserves raw answers');
 await keyboard('#safetyReflect');assert.match(await page.locator('#safetyReflectionFeedback').innerText(),/Søvn du husker: 8,5 t/);
 assert.match(await page.locator('#safetyWatchTitle').innerText(),/Vaktklar/);
 assert.match(await page.locator('#safetyRestTitle').innerText(),/Hviletid/);
 assert.match(await page.locator('#safety .safety-reference').innerText(),/10 t.*24 t.*77 t/);
 await page.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
 for(const lang of ['en','nb']){
  await locale(lang);
  assert.match(await page.locator('#safetyReflectionFeedback').innerText(),lang==='nb'?/Søvn du husker: 8,5 t/:/Sleep you recalled: 8\.5 h/,'existing feedback follows language without resubmitting');
  for(const theme of ['dark','bridge','contrast']){
   await page.evaluate(theme=>document.documentElement.dataset.theme=theme,theme);
   await fits('#safety,#safety .panel,#safety input,#safety select,#safety button');
   const audit=await page.evaluate(()=>axe.run("#safety",{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}}));
   assert.deepEqual(audit.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target),why:v.nodes[0]&&v.nodes[0].failureSummary})),[],lang+' '+theme+' accessibility');
  }
 }
 await page.emulateMedia({contrast:'more'});await fits('#safety');await page.emulateMedia({contrast:'no-preference'});
 await keyboard('#safetyClear');assert.equal(await page.locator('#safetySleep').inputValue(),'');assert.equal(await page.locator('#safetyReflectionFeedback').innerText(),'');
 await enter('safetySleep','7,5');await visit('safety');assert.equal(await page.locator('#safetySleep').inputValue(),'','reload discards reflection');
 await visit('home');assert.equal(await page.locator('#home a[href="?page=safety"]').count(),1);
 await locale('nb');await page.locator('#globalSearch').fill('Sikkerhetslæring');
 await page.locator('#searchResults [data-go="safety"]').waitFor();await keyboard('#searchResults [data-go="safety"]');assert(await page.locator('#safety.active').isVisible());
 assert.equal(test.requests.length,0);assert.deepEqual(test.errors,[]);
 // No new loaded file and no service-worker/release churn for this static page.
 {const offline=fs.readFileSync(path.join(root,'sw.js'),'utf8')+fs.readFileSync(path.join(root,'workspace-offline-20261030.js'),'utf8');for(const name of ['app.js','language-main-20261031.js','global-polish-v862.css'])assert(offline.includes(name),name+' is available offline');}
 console.log(`Safety learning (${engine}): free route, 7 keyboard branches in en/nb, cited collapse warning, private comma-aware reflection, reload/reset, search, 320 px and dark/bridge/contrast + axe passed`);
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{await test?.close()});
