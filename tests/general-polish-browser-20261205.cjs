/* Run in CI with chromium|firefox|webkit. Live services are simulated; no device or screen-reader acceptance is claimed. */
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),pw=require('playwright');
const root=path.resolve(__dirname,'..'),engine=process.argv[2]||'chromium';
assert(['chromium','firefox','webkit'].includes(engine));
const server=http.createServer((req,res)=>{
 let f=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(f!==root&&!f.startsWith(root+path.sep))return res.writeHead(403).end();
 if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');if(!fs.existsSync(f))return res.writeHead(404).end();
 res.setHeader('Content-Type',({'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp'})[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res);
});
let browser;
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
 browser=await pw[engine].launch();const ctx=await browser.newContext({viewport:{width:1280,height:900},serviceWorkers:'block'});
 // The What's new dialog auto-opens 650 ms after load and steals focus on slow CI runners; report the current release as already seen.
 await ctx.addInitScript(()=>{const get=Storage.prototype.getItem;Storage.prototype.getItem=function(k){if(k==='mt.lastSeenReleaseBuild'){const r=window.__MARINE_TOOLS_RELEASE;if(r)return r.build||r.version}return get.call(this,k)}});
 await ctx.route('https://api.marinetools.app/**',r=>r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':r.request().headers().origin||'*','access-control-allow-credentials':'true','access-control-allow-headers':'content-type','access-control-allow-methods':'GET,POST,OPTIONS'},body:'{}'}));
 const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 const visit=async(query='')=>{await page.goto(base+'/'+query);await page.waitForFunction(()=>!!window.MT_I18N&&document.querySelector('#homeShortcuts'));await page.evaluate(async()=>{await window.MT_I18N.ready;document.getElementById('mtReleaseDialog')?.close?.()})};
 const goHome=async()=>{await page.evaluate(()=>window.__marineToolsOpenPage('home'));await page.locator('#home.active').waitFor()};
 const keyboardClick=async locator=>{await locator.focus();await locator.press('Enter')};
 const favorites=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('mt.favorites')||'[]'));
 const fits=async(label)=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1),label);
 await visit();assert.equal(await page.evaluate(()=>localStorage.getItem('mt.favorites')),null,'clean default does not invent stored favourites');
 assert(await page.locator('#homeShortcuts').isVisible(),'shortcuts available without a supporter pass');
 assert(await page.locator('#homeShortcuts [data-home-action="pin"]').count()>0,'helpful default suggestions');

 // Valid results expose three relevant destinations; invalid input removes the navigation again.
 for(const [slug,title] of [['fuel-rob-and-endurance','Fuel ROB & endurance'],['tank-transfer','Tank transfer'],['three-phase-power','Three-phase power'],['gm-with-free-surface-correction','GM with free-surface correction']]){
  await visit('?tool='+slug);const card=page.locator('.tool-card').filter({has:page.locator('h3',{hasText:title})}).first();
  assert.equal(await card.locator('.tool-next-steps').count(),0,'not shown before calculating: '+title);
  await card.locator('.calc-action').first().evaluate(b=>b.click());const steps=card.locator('.tool-next-steps');await steps.waitFor({state:'visible'});
  assert.equal(await steps.locator('a,button').count(),3,'Learn, Practise and Related');
  assert.match(await steps.locator('.tool-next-learn').getAttribute('href'),/^students\/interactive.html#[a-z0-9-]+$/);
  assert.match(await steps.locator('.tool-next-practice').getAttribute('href'),/^students\/#practice-chapter-\d+$/);
  for(const href of await steps.locator('a').evaluateAll(as=>as.map(a=>a.getAttribute('href'))))assert((await ctx.request.get(base+'/'+href.split('#')[0])).ok(),'linked page exists: '+href);
  const target=await steps.locator('button').getAttribute('data-tool-target');await steps.locator('button').evaluate(b=>b.click());
  await page.waitForFunction(t=>[...document.querySelectorAll('.page.active .tool-card')].some(c=>c.dataset.toolTitle===t),target);
 }
 await visit('?tool=fuel-rob-and-endurance');await page.$eval('#calcRob',b=>b.click());await page.fill('#rob','');await page.$eval('#calcRob',b=>b.click());assert(await page.locator('[data-tool-title="Fuel ROB & endurance"] .tool-next-steps').isHidden());

 // Both inputs share groups, keyboard selection, Escape dismissal, and direct formula access.
 await visit();
 for(const [inputId,boxId] of [['homeToolSearch','homeToolResults'],['globalSearch','searchResults']]){
  const input=page.locator('#'+inputId),box=page.locator('#'+boxId);await input.fill('pump');
  assert.deepEqual(await box.locator('.search-group-title').allTextContents(),['Tools','Learn','Glossary']);
  assert(await box.getByText('Pump & system curves',{exact:true}).isVisible());
  await input.press('ArrowDown');const first=await input.getAttribute('aria-activedescendant');assert(first);assert.equal(await page.locator('#'+first).getAttribute('aria-selected'),'true');
  await input.press('ArrowDown');assert.notEqual(await input.getAttribute('aria-activedescendant'),first);await input.press('ArrowUp');assert.equal(await input.getAttribute('aria-activedescendant'),first);
  await input.press('Escape');assert(await box.isHidden());assert.equal(await input.getAttribute('aria-expanded'),'false');assert.equal(await input.getAttribute('aria-activedescendant'),null);
  await input.fill('battery runtime');await box.getByRole('option').filter({hasText:/battery/i}).first().waitFor();const activeIsBattery=()=>input.evaluate(el=>{const id=el.getAttribute('aria-activedescendant'),opt=id&&document.getElementById(id);return !!opt&&/battery/i.test(opt.textContent)});for(let i=0;i<12&&!(await activeIsBattery());i++)await input.press('ArrowDown');assert(await activeIsBattery(),'keyboard reaches the battery result; options: '+JSON.stringify(await box.getByRole('option').allInnerTexts()));await input.press('Enter');await page.locator('#electrical.active').waitFor();assert(await box.isHidden());await goHome();
 }
 // At automation speed the tool opened by the previous Enter can still take focus from the search box; retype until the result shows.
 const powerRef=page.locator('#searchResults [data-search-reference="power-factor-correction"]');
 // CI showed the result become visible, then unstable and hidden again before the click landed; retry the whole type-and-click.
 let clicked=false;for(let attempt=0;attempt<6&&!clicked;attempt++){await page.waitForTimeout(attempt?400:0);await page.focus('#globalSearch');await page.fill('#globalSearch','');await page.type('#globalSearch','power factor');clicked=await powerRef.click({timeout:4000}).then(()=>true,()=>false)}
 assert(clicked,"power-factor reference result could be clicked");
 await page.locator('[data-tool-title="Power factor correction"] .search-formula-reference[open]').waitFor({state:'visible',timeout:5000}).catch(()=>{});
 assert(await page.locator('[data-tool-title="Power factor correction"] .search-formula-reference[open]').isVisible(),'reference opens without a calculation');
 // openTool focuses/scrolls the card on a short timer; let it settle so it cannot blur the next search box.
 await page.waitForTimeout(800);
 await visit();await page.fill('#homeToolSearch','BOP');assert.equal(await page.locator('.home-search-glossary').getAttribute('href'),'glossary.html?q=BOP');await page.press('#homeToolSearch','Enter');await page.waitForURL('**/#glossary-view?q=BOP');assert.equal(await page.locator('#glossary-view iframe').getAttribute('src'),base+'/glossary.html?embed=1&q=BOP');

 // Keyboard pin, reorder and unpin persist using the original favourite format.
 await visit();await keyboardClick(page.locator('#homeShortcuts [data-home-action="pin"]').first());assert.equal((await favorites()).length,1);
 await page.selectOption('#homePinTool','battery-runtime');await keyboardClick(page.locator('[data-home-action="pin-selected"]'));assert.equal((await favorites()).length,2);
 await page.evaluate(()=>{const f=JSON.parse(localStorage.getItem('mt.favorites'));f[1].customNote='Keep this field';localStorage.setItem('mt.favorites',JSON.stringify(f))});
 await visit();await keyboardClick(page.locator('[data-home-action="up"][data-title="Battery runtime"]'));assert.equal((await favorites())[0].title,'Battery runtime');assert.equal((await favorites())[0].customNote,'Keep this field');
 assert.equal(await page.locator('[data-home-action="down"][data-title="Battery runtime"]').evaluate(n=>n===document.activeElement),true,'focus survives reorder');
 await visit();assert.equal((await favorites())[0].title,'Battery runtime','order survives reload');
 await keyboardClick(page.locator('[data-home-action="unpin"][data-title="Battery runtime"]').first());assert.equal((await favorites()).length,1);
 await visit();assert.equal((await favorites()).some(x=>x.title==='Battery runtime'),false,'unpin survives reload');
 const beforeHide=await favorites();await keyboardClick(page.locator('[data-home-action="hide"]'));await visit();assert(await page.locator('#homeShortcutsShow').isVisible(),'hidden preference survives reload');assert.deepEqual(await favorites(),beforeHide,'hiding does not clear favourites');
 assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('mt-home-layout-v1'))),{hidden:true},'new key contains layout preferences only');
 await keyboardClick(page.locator('#homeShortcutsShow'));await visit();assert(await page.locator('#homeShortcutsTitle').isVisible());
 const vessel='PrivateVesselNameWithNoSpacesToCheckWrapping_Ægir <North> & South';
 await page.evaluate(name=>{localStorage.setItem('mt.profile',JSON.stringify({name}));localStorage.setItem('mt.recent',JSON.stringify([{title:'Compass / gyro correction',page:'quick',time:new Date().toISOString()}]))},vessel);await visit();
 assert.equal(await page.locator('.home-shortcuts-vessel [data-user-content]').textContent(),vessel);assert(await page.locator('#homeShortcuts .tool-link[data-tool-target="Compass / gyro correction"]').isVisible());
 assert.equal(await page.locator('.home-shortcuts-vessel a[data-go="profile"]').getAttribute('href'),'?page=profile');assert.equal(await page.locator('.home-shortcuts-vessel a[data-go="ships"]').getAttribute('href'),'?page=ships');

 // Norwegian terms, translated controls and narrow layout in both languages, including expanded results.
 await page.setViewportSize({width:320,height:800});
 for(const locale of ['en','nb']){
  await page.evaluate(locale=>window.MT_I18N.set(locale),locale);await goHome();await fits(locale+' home at 320 px');
  assert.equal(await page.locator('.home-shortcuts-vessel [data-user-content]').textContent(),vessel,'user-written vessel name preserved');
  await page.fill('#homeToolSearch',locale==='nb'?'fribord':'freeboard');assert(await page.locator('#homeToolResults [aria-labelledby$="Glossary"] button').count()>0);await fits(locale+' search at 320 px');await page.press('#homeToolSearch','Escape');
  if(locale==='nb'){
   assert.match(await page.locator('#homeShortcutsTitle').textContent(),/Dine snarveier/);
   await page.fill('#homeToolSearch','stabilitet');assert(await page.locator('#homeToolResults [aria-labelledby$="Learn"] button').count()>0);
   await page.fill('#homeToolSearch','spenningsfall');assert(await page.locator('#homeToolResults [data-tool-target="Voltage drop"]').count()>0);await page.press('#homeToolSearch','Escape');
  }
  await page.evaluate(()=>window.__marineToolsOpenPage('fuel'));await page.click('#calcRob');const steps=page.locator('[data-tool-title="Fuel ROB & endurance"] .tool-next-steps');assert(await steps.isVisible());if(locale==='nb')assert.match(await steps.locator('.tool-next-learn').textContent(),/Lær/);await fits(locale+' next steps at 320 px');
 }
 await goHome();await page.fill('#homeToolSearch','pumpe');await page.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
 // Let hover/focus transitions finish so contrast is measured on settled colours; report nodes on failure.
 await page.mouse.move(0,0);await page.waitForTimeout(400);
 const violations=await page.evaluate(async()=>{const r=await axe.run({include:[['#homeShortcuts'],['.home-tool-search'],['.searchbox']]},{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}});return r.violations.flatMap(x=>x.nodes.map(n=>x.id+' '+n.target.join(' ')+' '+(n.any[0]?.message||'')))});assert.deepEqual(violations,[],'shortcuts and search automated accessibility checks');
 assert.deepEqual(errors,[],'no browser errors');console.log(`PASS general polish (${engine}): next steps, grouped keyboard search, nb, persistent shortcuts, 320 px and automated accessibility`);
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{if(browser)await browser.close();server.close()});
