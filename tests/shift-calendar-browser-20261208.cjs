/* Shift calendar integration; local server, blocked external providers, real browser engines. */
const fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const assert = require('node:assert/strict'), pw = require('playwright');
const root = path.resolve(__dirname, '..'), engine = process.argv[2] || 'chromium';
const KEY = 'mt.shiftCalendar.v1';
const server = http.createServer((req, res) => {
  let f = path.resolve(root, '.' + new URL(req.url, 'http://localhost').pathname);
  if (!f.startsWith(root + path.sep) && f !== root) return res.writeHead(403).end();
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f)) return res.writeHead(404).end();
  res.setHeader('Content-Type', ({'.js':'application/javascript','.html':'text/html','.css':'text/css','.webp':'image/webp','.json':'application/json'})[path.extname(f)] || 'application/octet-stream');
  fs.createReadStream(f).pipe(res);
});
let browser;
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port;
  browser = await pw[engine].launch();
  const ctx = await browser.newContext({serviceWorkers:'block', acceptDownloads:true, viewport:{width:1280,height:900}, timezoneId:'America/Los_Angeles'});
  await ctx.route('**/*', route => new URL(route.request().url()).origin === base ? route.continue() : route.abort());
  await ctx.addInitScript(() => {
    // Mark the current release as seen so the What's new dialog does not cover the page.
    const get = Storage.prototype.getItem; Storage.prototype.getItem = function (k) { if (k === 'mt.lastSeenReleaseBuild' && window.__MARINE_TOOLS_RELEASE) return window.__MARINE_TOOLS_RELEASE.build || window.__MARINE_TOOLS_RELEASE.version; return get.call(this, k); };
    window.__beacons = []; navigator.sendBeacon = (...args) => { window.__beacons.push(args); return true; };
    window.alert = window.confirm = () => { throw new Error('Native dialog forbidden'); };
  });
  const page = await ctx.newPage(), errors = [], requests = [];
  page.on('pageerror', e => errors.push(e.message));
  async function open() {
    await page.goto(base + '/?page=shift-calendar');
    await page.waitForFunction(() => document.querySelector('#sc-add'));
    await page.evaluate(() => MT_I18N.ready);
    await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach(d => d.close()));
    // Warm the catalogue before measuring edits; reinstall spies after every reload.
    await page.evaluate(() => MT_I18N.set('nb'));await page.evaluate(() => MT_I18N.set('en'));
    await page.evaluate(() => {
      window.__analytics = [];
      if (window.MT_USAGE) for (const k of ['send','record']) MT_USAGE[k] = (...args) => window.__analytics.push(args);
    });
    requests.length=0;
  }
  const state = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)), KEY);
  const edit = async () => {
    if (!await page.locator('#sc-editor-details').evaluate(el=>el.open)) await page.locator('#sc-editor-details>summary').click();
  };
  const fill = async (selector, value) => {
    if (await page.locator(selector).evaluate(el=>!!el.closest('#sc-editor-details'))) await edit();
    await page.fill(selector,value);
  };
  const clickEditor = async selector => {await edit();await page.click(selector);};
  const save = () => clickEditor('#sc-save');
  await open();
  assert.equal(await page.locator('#mt-tool-group [data-page="shift-calendar"]').count(), 1, 'tools menu mount');
  assert.match(await page.locator('#shift-calendar').innerText(), /Planning aid – not an official hours or rest-hour record\./);
  assert.equal(await page.locator('#sc-empty').count(), 1);
  // corruptStorage: old and broken JSON remain backed up verbatim and page stays usable.
  for (const raw of ['garbage', '{"version":0,"rotations":[]}']) {
    await page.evaluate(({key, raw}) => localStorage.setItem(key, raw), {key:KEY, raw});
    await open(); assert.equal(await page.locator('#sc-empty').count(), 1);
    assert.equal(await page.evaluate(key => localStorage.getItem(key + '.corrupt'), KEY), raw);
  }
  // Count requests that could carry rotation data: anything with a body or a non-GET method. App background GETs (health, auth status, widgets) carry none; analytics beacons are spied separately.
  page.on('request', r => { if (r.method() !== 'GET' || r.postData()) requests.push(r.method() + ' ' + r.url()); });
  await page.selectOption('#sc-template', '28/28'); await page.click('#sc-add');
  assert.equal(await page.locator('#sc-editor-details').evaluate(el=>el.open),true,'new rotation opens editor');
  assert.deepEqual((await state()).rotations[0].blocks.map(b=>b.label),['On duty','Off']);
  await fill('#sc-start', '2027-01-04');
  await fill('#sc-hours-0', '11,5'); await save();
  let s = await state(); const firstId = s.active;
  assert.equal(s.rotations[0].startDate, '2027-01-04');
  assert.equal(s.rotations[0].blocks[0].hoursPerDay, 11.5);
  assert.equal(await page.locator('#sc-editor-details').evaluate(el=>el.open),false,'saved rotation collapses editor');
  assert.match(await page.locator('#sc-period').innerText(),/1 Jan 2027.*31 Jan 2027/,'UTC dates in a negative-offset browser timezone');
  assert.match(await page.locator('#sc-legend .sc-legend-start').innerText(),/4 Jan 2027/);
  assert.equal(await page.locator('[data-sc-date="2027-01-01"]').getAttribute('data-block'), '-1');
  assert.equal((await page.locator('[data-sc-date="2027-01-01"]').innerText()).trim(),'1');
  assert.ok(await page.locator('[data-sc-date="2027-01-01"]').isDisabled());
  assert.equal(await page.locator('[data-sc-date="2027-01-04"] span').innerText(), 'On duty');
  assert.equal(await page.locator('.sc-weekdays span').first().innerText(), 'Mon');
  assert.match(await page.locator('#sc-period-total').innerText(), /322/); // 28 × 11.5, hand calculation.
  assert.match(await page.locator('#sc-legend').innerText(), /On/);
  assert.match(await page.locator('#sc-legend').innerText(), /Before start/);
  await fill('#sc-hours-0', ''); await save();
  assert.equal(await page.locator('#sc-hours-0').getAttribute('aria-invalid'), 'true');
  assert.equal(await page.locator('#sc-editor-details').evaluate(el=>el.open),true,'invalid editor stays open');
  assert.ok(await page.locator('#sc-hours-0-error').innerText());
  assert.equal((await state()).rotations[0].blocks[0].hoursPerDay, 11.5, 'blank never overwrites hours');
  await fill('#sc-hours-0', '11,5');
  await fill('#sc-days-0', ''); await save();
  assert.equal(await page.locator('#sc-days-0').getAttribute('aria-invalid'), 'true');
  await fill('#sc-days-0', '28');
  await clickEditor('#sc-block-add'); await fill('#sc-label-2', 'Travel');
  await fill('#sc-days-2', '1'); await fill('#sc-hours-2', '4');
  await page.selectOption('#sc-colour-2', 'purple');
  assert.ok(await page.locator('#sc-colour-0 option').count() >= 6, 'fixed palette');
  await clickEditor('[data-sc-up="2"]'); await save();
  assert.equal((await state()).rotations[0].blocks[1].label, 'Travel');
  await clickEditor('[data-sc-down="1"]'); await clickEditor('[data-sc-remove-block="2"]'); await save();
  assert.equal((await state()).rotations[0].blocks.length, 2);
  await fill('#sc-title', 'Family rotation'); await save();
  assert.equal((await state()).rotations[0].title, 'Family rotation');
  await page.selectOption('#sc-template', '14/21'); await page.click('#sc-add');
  const secondId = (await state()).active;
  await page.selectOption('#sc-active', firstId);
  assert.deepEqual(requests,[],'creating and editing rotations sends no requests');
  assert.deepEqual(await page.evaluate(()=>window.__analytics),[],'creating and editing sends no analytics');
  await open(); s = await state();
  assert.equal(s.rotations.length, 2); assert.equal(s.active, firstId);
  assert.equal(await page.locator('#sc-editor-details').evaluate(el=>el.open),false,'existing rotation loads collapsed');
  await page.click('#sc-rename');assert.equal(await page.locator('#sc-editor-details').evaluate(el=>el.open),true);
  assert.equal(await page.evaluate(()=>document.activeElement.id),'sc-title');
  assert.equal(await page.locator('#sc-title').inputValue(), 'Family rotation');
  await page.click('#sc-duplicate'); s = await state();
  assert.equal(s.rotations.length, 3); assert.notEqual(s.active, firstId);
  await page.click('#sc-delete'); assert.equal((await state()).rotations.length, 3, 'delete requires inline confirmation');
  await page.click('#sc-cancel-delete'); assert.equal((await state()).rotations.length, 3);
  await page.click('#sc-delete'); await page.click('#sc-confirm-delete');
  assert.equal((await state()).rotations.length, 2);
  await page.selectOption('#sc-active', firstId);
  await page.click('[data-sc-date="2027-01-05"]');
  assert.match(await page.locator('#sc-override h2').innerText(),/5 Jan 2027/);
  await fill('#sc-override-label', 'Sick'); await fill('#sc-override-hours', '');
  await fill('#sc-override-note', 'Private note <img src=x onerror=alert(1)>');
  await page.click('#sc-override-save');
  assert.equal(await page.locator('#sc-override-hours').getAttribute('aria-invalid'), 'true');
  await fill('#sc-override-hours', '3,5'); await page.click('#sc-override-save');
  s = await state(); assert.deepEqual(s.rotations[0].overrides['2027-01-05'], {label:'Sick',hours:3.5,note:'Private note <img src=x onerror=alert(1)>'});
  assert.match(await page.locator('[data-sc-date="2027-01-05"]').innerText(), /Sick/);
  assert.match(await page.locator('#sc-period-total').innerText(), /314/); // 322 − 11.5 + 3.5.
  await page.click('[data-sc-date="2027-01-05"]');
  assert.equal(await page.locator('#sc-override-note').inputValue(), s.rotations[0].overrides['2027-01-05'].note);
  await page.click('#sc-override-close');
  await page.selectOption('#sc-months', '12'); assert.equal(await page.locator('.sc-output .sc-month').count(), 12);
  assert.equal(await page.locator('#sc-print-layout .sc-month').count(),12,'print includes all selected months');
  await page.selectOption('#sc-months', '1');
  // longLabels320: user strings stay literal; language changes preserve raw data and pending edits.
  const long = 'Maskinromsvaktrotasjonsplanleggingsoversikt';
  await fill('#sc-title', long); await fill('#sc-label-0', long); await save();
  const raw = JSON.stringify(await state());
  await fill('#sc-hours-0', ''); await page.locator('#sc-hours-0').focus();
  await page.setViewportSize({width:320,height:800});
  for (const locale of ['en','nb','en']) {
    await page.evaluate(locale => MT_I18N.set(locale), locale);
    assert.equal(await page.locator('#sc-hours-0').inputValue(), '', 'pending invalid edit retained');
    await page.waitForFunction(() => document.activeElement && document.activeElement.id === 'sc-hours-0', null, {timeout: 3000});
    assert.equal(JSON.stringify(await state()), raw, 'locale never writes rotation data');
    assert.equal(await page.locator('#sc-label-0').inputValue(), long);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), locale + ' page fits 320');
    assert.ok(await page.locator('#shift-calendar').evaluate(el => el.scrollWidth <= el.clientWidth), locale + ' tool fits 320');
    assert.ok(await page.locator('#sc-note').innerText().then(s => s === (locale === 'nb' ? 'Planleggingshjelp – ikke en offisiell timeliste eller hviletidsjournal.' : 'Planning aid – not an official hours or rest-hour record.')));
  }
  for (const width of [320,360,390]) for (const locale of ['en','nb']) {
    await page.setViewportSize({width,height:800}); await page.waitForFunction(w => innerWidth === w && matchMedia('(min-width:360px)').matches === (w >= 360), width);
    await page.evaluate(locale=>MT_I18N.set(locale),locale);
    assert.equal(await page.locator('#sc-save').innerText(),locale==='nb'?'Lagre turnus':'Save rotation');
    assert.equal(await page.locator('label[for="sc-pdf-style"]').innerText(),locale==='nb'?'PDF-stil':'PDF style');
    assert.equal(await page.locator('label[for="sc-pdf-company"]').innerText(),locale==='nb'?'Firmanavn (valgfritt)':'Company name (optional)');
    assert.deepEqual(await page.locator('#sc-pdf-style option').allTextContents(),locale==='nb'?['Klassisk','Årsoversikt','Sort/hvitt','Sidestolpe']:['Classic','Year overview','Black and white','Sidebar']);
    await page.selectOption('#sc-pdf-style','year');await page.fill('#sc-pdf-company','M'.repeat(60));
    for(const selector of ['#sc-pdf-style','#sc-pdf-company','#sc-pdf','#sc-pdf-company-hint','#sc-pdf-year-hint']) {
      assert.ok(await page.locator(selector).evaluate(el=>{const r=el.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&(el.tagName==='INPUT'||el.scrollWidth<=el.clientWidth);}),locale+' '+selector+' fits '+width);
    }
    assert.equal(await page.locator('#sc-editor-details>summary').innerText(),locale==='nb'?'Rediger turnus':'Edit rotation');
    assert.match(await page.locator('#sc-period').innerText(),locale==='nb'?/01\.01\.2027.*31\.01\.2027/:/1 Jan 2027.*31 Jan 2027/);
    await page.click('[data-sc-date="2027-01-05"]');
    assert.match(await page.locator('#sc-override h2').innerText(),locale==='nb'?/05\.01\.2027/:/5 Jan 2027/);
    await page.click('#sc-override-close');
    assert.equal(await page.locator('.sc-picker').evaluate(el=>el.nextElementSibling.className),'sc-calendar','calendar follows picker');
    const calendarBox=await page.locator('.sc-calendar').boundingBox(), editorBox=await page.locator('#sc-editor-details').boundingBox();
    assert.ok(editorBox.y>=calendarBox.y+calendarBox.height,'editor follows complete calendar');
    assert.ok(await page.locator('.sc-controls').evaluate(el=>!!(el.compareDocumentPosition(document.querySelector('#sc-legend'))&Node.DOCUMENT_POSITION_FOLLOWING)));
    assert.ok(await page.locator('#sc-legend').evaluate(el=>!!(el.compareDocumentPosition(document.querySelector('.sc-months'))&Node.DOCUMENT_POSITION_FOLLOWING)));
    // Count laid-out columns from field positions (Chromium reports fieldset grid tracks unresolved, e.g. 'minmax(0px, 1fr)').
    const columns=await page.locator('.sc-block').first().evaluate(el=>new Set([...el.children].filter(c=>c.tagName!=='LEGEND'&&!c.classList.contains('sc-actions')&&c.getBoundingClientRect().width>0).map(c=>Math.round(c.getBoundingClientRect().left))).size);
    assert.equal(columns,width>=360?2:1,'block fields use viewport-appropriate columns');
    const actionButtons=page.locator('.sc-block-actions').first().locator('button');
    assert.deepEqual(await actionButtons.evaluateAll(bs=>bs.map(b=>b.getAttribute('aria-label'))),locale==='nb'?['Flytt opp','Flytt ned','Fjern blokk']:['Move up','Move down','Remove block']);
    const boxes=await actionButtons.evaluateAll(bs=>bs.map(b=>{const r=b.getBoundingClientRect();return {top:r.top,width:r.width,height:r.height};}));
    assert.ok(boxes.every(b=>b.top===boxes[0].top && b.width===44 && b.height===44),'icon buttons stay on one row with touch targets');
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth),locale+' fits '+width);
    assert.ok(await page.locator('#shift-calendar').evaluate(el=>el.scrollWidth<=el.clientWidth),locale+' tool fits '+width);
  }
  await page.setViewportSize({width:320,height:800});
  await page.locator('#sc-editor-details>summary').click();
  await page.evaluate(()=>MT_I18N.set('en'));
  assert.equal(await page.locator('#sc-editor-details').evaluate(el=>el.open),false,'manual collapse survives language switch');
  await fill('#sc-hours-0', '11,5'); await save();
  await page.evaluate(() => MT_I18N.set('nb'));
  // All catalogues were warmed before measuring rotation edits.
  await fill('#sc-title', long + 'X'); await save();
  await page.selectOption('#sc-active', secondId); await page.selectOption('#sc-active', firstId);
  await page.waitForTimeout(250);
  assert.deepEqual(requests, [], 'editing sends no network requests');
  assert.deepEqual(await page.evaluate(() => window.__beacons), []);
  assert.deepEqual(await page.evaluate(() => window.__analytics), [], 'no rotation analytics');
  await page.evaluate(() => { window.__printed=0;window.print=()=>window.__printed++; });
  await fill('#sc-hours-0','');await page.locator('#sc-editor-details>summary').click();
  assert.equal(await page.locator('#sc-editor-details').evaluate(el=>el.open),false);
  await page.click('#sc-print');
  assert.equal(await page.evaluate(()=>window.__printed),0,'invalid pending data blocks export');
  assert.equal(await page.locator('#sc-editor-details').evaluate(el=>el.open),true,'export validation reopens hidden errors');
  await fill('#sc-hours-0','11,5');await save();
  await page.clock.setFixedTime(new Date('2026-12-08T12:00:00Z'));
  const calendarDownloads=[];
  await page.selectOption('#sc-pdf-style','classic');await page.fill('#sc-pdf-company','Ephemeral Sjø AS');
  for(const locale of ['en','nb']) {
    await page.evaluate(locale=>MT_I18N.set(locale),locale);
    const downloadPromise=page.waitForEvent('download');await page.click('#sc-ics');const download=await downloadPromise;
    assert.equal(download.suggestedFilename(),'marine-tools-shift-'+long.toLowerCase()+'x-2027-01.ics');
    const content=fs.readFileSync(await download.path(),'utf8');
    calendarDownloads.push(content);
    assert.ok(content.includes('BEGIN:VCALENDAR\r\n'));assert.ok(content.includes('SUMMARY:'+long));
    assert.ok(!content.includes('Private note'),'notes never exported');
    assert.equal(await page.locator('#sc-pdf').innerText(),locale==='nb'?'Last ned PDF':'Download PDF');
    const pdfPromise=page.waitForEvent('download');await page.click('#sc-pdf');const pdfDownload=await pdfPromise;
    assert.equal(pdfDownload.suggestedFilename(),'marine-tools-shift-'+long.toLowerCase()+'x-2027-01.pdf');
    const pdfBytes=fs.readFileSync(await pdfDownload.path());
    assert.equal(pdfBytes.subarray(0,4).toString(),'%PDF');assert.match(pdfBytes.toString('latin1'),/%%EOF\n$/);
    await page.waitForFunction(()=>/PDF (exported|eksportert)\./.test(document.querySelector('#sc-status').textContent));
    assert.match(pdfBytes.toString('latin1'),/\/Subtype \/Image.*\/DCTDecode/,'real canvas JPEG is embedded');
    assert.ok(pdfBytes.toString('latin1').includes('Ephemeral Sj\xf8 AS'),'company reaches real downloaded PDF');
    assert.equal(await page.locator('#sc-pdf-style').inputValue(),'classic');
    assert.equal(await page.locator('#sc-pdf-company').inputValue(),'Ephemeral Sjø AS');
    await page.click('#sc-print');
    await page.emulateMedia({media:'print'});
    const layout=page.locator('#sc-print-layout');
    assert.equal(await layout.locator('img[src="assets/logo-144.webp"]').count(),1);
    assert.match(await layout.innerText(),new RegExp(long));
    for(const selector of ['.sc-print-period','.sc-print-legend','.sc-print-total','.sc-print-note'])assert.ok((await layout.locator(selector).innerText()).trim());
    assert.match(await layout.locator('.sc-print-period').innerText(),locale==='nb'?/01\.01\.2027.*31\.01\.2027/:/1 Jan 2027.*31 Jan 2027/);
    assert.match(await layout.locator('.sc-print-legend').innerText(),locale==='nb'?/04\.01\.2027/:/4 Jan 2027/);
    assert.equal(await layout.locator('.sc-print-note').innerText(),locale==='nb'?'Planleggingshjelp – ikke en offisiell timeliste eller hviletidsjournal.':'Planning aid – not an official hours or rest-hour record.');
    assert.ok(await layout.evaluate(el=>el.scrollWidth<=el.clientWidth),'longLabels320 in print');
    assert.equal(await page.locator('.sc-editor').first().isVisible(),false,'print excludes editor');
    assert.equal(await page.locator('.sidebar').isVisible(),false,'print excludes navigation');
    assert.ok(await layout.isVisible(),'print layout visible');
    await page.emulateMedia({media:'screen'});
  }
  assert.equal(calendarDownloads[0],calendarDownloads[1],'language switching preserves calendar export bytes');
  for(const style of ['year','mono','sidebar']) {
    await page.selectOption('#sc-pdf-style',style);
    const pending=page.waitForEvent('download');await page.click('#sc-pdf');const file=await pending;
    const pdf=fs.readFileSync(await file.path()).toString('latin1');
    assert.equal([...pdf.matchAll(/\/Type \/Page\b/g)].length,1,style+' download page count');
    assert.ok(pdf.includes('Ephemeral Sj\xf8 AS'),style+' download company');
  }
  assert.ok(await page.evaluate(()=>Object.values(localStorage).every(v=>!v.includes('Ephemeral')&&!v.includes('pdfStyle'))),'export inputs never persist');
  // Inspect the actual mono canvas: white background and grayscale logo pixels.
  await page.selectOption('#sc-pdf-style','mono');
  await page.evaluate(()=>{
    const encode=HTMLCanvasElement.prototype.toBlob;
    window.__monoCanvas=null;
    HTMLCanvasElement.prototype.toBlob=function(...args){const pixels=this.getContext('2d').getImageData(0,0,this.width,this.height).data;window.__monoCanvas={corner:Array.from(pixels.slice(0,4)),gray:true};for(let i=0;i<pixels.length;i+=4)if(pixels[i]!==pixels[i+1]||pixels[i+1]!==pixels[i+2])window.__monoCanvas.gray=false;return encode.apply(this,args);};
  });
  const monoPending=page.waitForEvent('download');await page.click('#sc-pdf');await monoPending;
  assert.deepEqual(await page.evaluate(()=>window.__monoCanvas),{corner:[255,255,255,255],gray:true});
  assert.equal(await page.evaluate(()=>window.__printed),2,'print calls window.print');
  await page.evaluate(()=>{
    window.__nativeSaves=[];window.__downloadAnchors=0;
    const click=HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click=function(){if(this.hasAttribute('download'))window.__downloadAnchors++;return click.call(this);};
    window.MT_NATIVE_APP=true;
    window.MT_PLATFORM={
      saveBytes:async(name,bytes,mime)=>window.__nativeSaves.push({name,isBytes:bytes instanceof Uint8Array,head:Array.from(bytes.slice(0,4)),mime}),
      saveText:async(name,text,mime)=>window.__nativeSaves.push({name,text,mime})
    };
    MT_I18N.set('en');
  });
  assert.equal(await page.locator('#sc-print').count(),0,'native app has no Print button');
  await page.click('#sc-pdf');await page.waitForFunction(()=>window.__nativeSaves.length===1);
  await page.click('#sc-ics');await page.waitForFunction(()=>window.__nativeSaves.length===2);
  const native=await page.evaluate(()=>({saves:window.__nativeSaves,anchors:window.__downloadAnchors,links:document.querySelectorAll('a[download]').length}));
  assert.deepEqual(native.saves[0],{name:'marine-tools-shift-'+long.toLowerCase()+'x-2027-01.pdf',isBytes:true,head:[37,80,68,70],mime:'application/pdf'});
  assert.equal(native.saves[1].name,'marine-tools-shift-'+long.toLowerCase()+'x-2027-01.ics');assert.equal(native.saves[1].mime,'text/calendar');
  assert.equal(native.saves[1].text,calendarDownloads[0]);assert.equal(native.anchors,0);assert.equal(native.links,0);
  await page.waitForFunction(()=>document.querySelector('#sc-status').textContent==='Calendar exported.');
  await page.evaluate(()=>{delete window.MT_PLATFORM;delete window.MT_NATIVE_APP;MT_I18N.set('nb');});
  assert.deepEqual(await page.evaluate(() => window.__beacons), [], 'exports send no beacons');
  assert.deepEqual(await page.evaluate(() => window.__analytics), [], 'exports send no analytics');
  await edit();
  await page.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
  const axe = await page.evaluate(async () => (await axe.run(document.querySelector('#shift-calendar'))).violations.filter(v => ['serious','critical'].includes(v.impact)));
  assert.deepEqual(axe.map(v => ({id:v.id,nodes:v.nodes.map(n => n.target)})), [], 'axe serious/critical');
  await ctx.setOffline(true);await fill('#sc-title',long+' offline');await save();
  assert.equal((await state()).rotations[0].title,long+' offline','already-loaded planner works offline');
  await page.click('#sc-add');
  let created=await state();
  assert.deepEqual(created.rotations.find(r=>r.id===created.active).blocks.map(b=>b.label),['På jobb','Fri']);
  const beforeSwitch=JSON.stringify(created);
  await page.evaluate(()=>MT_I18N.set('en'));
  assert.equal(JSON.stringify(await state()),beforeSwitch,'language switch never rewrites Norwegian default labels');
  await page.click('#sc-duplicate');created=await state();
  assert.deepEqual(created.rotations.find(r=>r.id===created.active).blocks.map(b=>b.label),['På jobb','Fri']);
  await page.click('#sc-add');created=await state();
  assert.deepEqual(created.rotations.find(r=>r.id===created.active).blocks.map(b=>b.label),['On duty','Off']);
  // The custom form, its errors and the generated block editor fit a 320 px viewport.
  await page.setViewportSize({width:320,height:800});
  for (const locale of ['en','nb']) {
    const nb=locale==='nb', on=nb?'På jobb':'On duty', off=nb?'Fri':'Off';
    await page.evaluate(({locale,key})=>{
      MT_I18N.set(locale);localStorage.removeItem(key);
      __marineToolsShiftCalendar.render(document.querySelector('#shift-calendar'));
    },{locale,key:KEY});
    assert.equal(await page.locator('#sc-custom-pattern').count(),0);
    await page.selectOption('#sc-template','custom');
    assert.equal(await page.locator('#sc-template option[value="custom"]').innerText(),nb?'Egendefinert mønster':'Custom pattern');
    assert.equal(await page.locator('#sc-pattern').getAttribute('placeholder'),nb?'2/2 eller 1/1/1/3':'2/2 or 1/1/1/3');
    assert.equal(await page.locator('#sc-pattern-unit').inputValue(),'weeks');
    assert.equal(await page.locator('#sc-pattern-hours').inputValue(),'12');
    await page.fill('#sc-pattern','53/1');await page.click('#sc-add');
    assert.equal(await state(),null);
    assert.equal(await page.locator('#sc-pattern').getAttribute('aria-invalid'),'true');
    assert.equal(await page.locator('#sc-pattern').getAttribute('aria-describedby'),'sc-pattern-error');
    assert.equal(await page.locator('#sc-pattern-error').innerText(),nb?'Skriv 2–12 heltall fra 1 til 52, atskilt med / eller -.':'Enter 2–12 whole numbers from 1 to 52, separated by / or -.');
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth),locale+' custom error fits 320');
    assert.ok(await page.locator('#shift-calendar').evaluate(el=>el.scrollWidth<=el.clientWidth),locale+' custom form fits 320');
    await page.fill('#sc-pattern','1/1/1/3');await page.fill('#sc-pattern-hours','');await page.click('#sc-add');
    assert.equal(await page.locator('#sc-pattern-hours').getAttribute('aria-invalid'),'true');
    assert.equal(await state(),null,'blank custom hours do not create a rotation');
    await page.fill('#sc-pattern-hours','11,5');await page.click('#sc-add');
    assert.equal(await page.locator('#sc-editor-details').evaluate(el=>el.open),true);
    let r=(await state()).rotations[0];
    assert.equal(r.title,nb?'1/1/1/3 uker':'1/1/1/3 weeks');
    assert.deepEqual(r.blocks,[
      {label:on,days:7,hoursPerDay:11.5,colour:'blue'},
      {label:off,days:7,hoursPerDay:0,colour:'light'},
      {label:on,days:7,hoursPerDay:11.5,colour:'blue'},
      {label:off,days:21,hoursPerDay:0,colour:'light'}
    ]);
    assert.equal(await page.locator('.sc-block').count(),4);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth),locale+' custom editor fits 320');
    assert.ok(await page.locator('#shift-calendar').evaluate(el=>el.scrollWidth<=el.clientWidth),locale+' custom blocks fit 320');
    await fill('#sc-start','2027-01-04');await save();
    for (const [date,label] of [['2027-01-10',on],['2027-01-11',off],['2027-01-18',on],['2027-01-25',off]]) {
      assert.equal(await page.locator('[data-sc-date="'+date+'"] span').innerText(),label);
    }
    await page.selectOption('#sc-pattern-unit','days');await page.fill('#sc-pattern',' 2 - 2 ');await page.click('#sc-add');
    r=(await state()).rotations[1];
    assert.equal(r.title,nb?'2/2 dager':'2/2 days');
    assert.deepEqual(r.blocks.map(b=>b.days),[2,2]);
    await fill('#sc-start','2027-01-01');await save();
    assert.equal(await page.locator('[data-sc-date="2027-01-05"] span').innerText(),on);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth),locale+' days pattern fits 320');
    const customAxe=await page.evaluate(async()=> (await axe.run(document.querySelector('#shift-calendar'))).violations.filter(v=>['serious','critical'].includes(v.impact)).map(v=>v.id));
    assert.deepEqual(customAxe,[],locale+' custom pattern axe serious/critical');
  }
  assert.deepEqual(await page.evaluate(()=>window.__beacons),[],'custom patterns send no beacons');
  assert.deepEqual(await page.evaluate(()=>window.__analytics),[],'custom patterns send no analytics');
  assert.deepEqual(requests,[],'custom patterns send no rotation requests');
  assert.deepEqual(errors, [], 'no runtime errors');
  console.log('PASS shift-calendar-browser (' + engine + '): CRUD, custom patterns320 en/nb, validation, overrides, persistence, totals, corruptStorage, longLabels320 en/nb/print, PDF layout, ICS download, axe, privacy');
})().catch(e => { console.error(e); process.exitCode = 1; }).finally(async () => { await browser?.close(); await new Promise(r => server.close(r)); });
