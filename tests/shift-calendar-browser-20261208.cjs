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
  const ctx = await browser.newContext({serviceWorkers:'block', acceptDownloads:true, viewport:{width:1280,height:900}});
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
  const save = () => page.locator('#sc-save').click();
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
  // Count anything that could carry rotation data: non-GET, API/analytics or other origins. Same-origin static GETs (lazy images) are harmless.
  page.on('request', r => { const u = new URL(r.url()); if (r.method() !== 'GET' || u.origin !== new URL(page.url()).origin || u.pathname.startsWith('/api/') || u.search.length > 1 && !/\.(?:js|css)$/.test(u.pathname)) requests.push(r.method() + ' ' + r.url()); });
  await page.selectOption('#sc-template', '28/28'); await page.click('#sc-add');
  await page.fill('#sc-start', '2027-01-04');
  await page.fill('#sc-hours-0', '11,5'); await save();
  let s = await state(); const firstId = s.active;
  assert.equal(s.rotations[0].startDate, '2027-01-04');
  assert.equal(s.rotations[0].blocks[0].hoursPerDay, 11.5);
  assert.equal(await page.locator('[data-sc-date="2027-01-01"]').getAttribute('data-block'), '-1');
  assert.match(await page.locator('[data-sc-date="2027-01-04"]').innerText(), /On/);
  assert.equal(await page.locator('.sc-weekdays span').first().innerText(), 'Mon');
  assert.match(await page.locator('#sc-period-total').innerText(), /322/); // 28 × 11.5, hand calculation.
  assert.match(await page.locator('#sc-legend').innerText(), /On/);
  await page.fill('#sc-hours-0', ''); await save();
  assert.equal(await page.locator('#sc-hours-0').getAttribute('aria-invalid'), 'true');
  assert.ok(await page.locator('#sc-hours-0-error').innerText());
  assert.equal((await state()).rotations[0].blocks[0].hoursPerDay, 11.5, 'blank never overwrites hours');
  await page.fill('#sc-hours-0', '11,5');
  await page.fill('#sc-days-0', ''); await save();
  assert.equal(await page.locator('#sc-days-0').getAttribute('aria-invalid'), 'true');
  await page.fill('#sc-days-0', '28');
  await page.click('#sc-block-add'); await page.fill('#sc-label-2', 'Travel');
  await page.fill('#sc-days-2', '1'); await page.fill('#sc-hours-2', '4');
  await page.selectOption('#sc-colour-2', 'purple');
  assert.ok(await page.locator('#sc-colour-0 option').count() >= 6, 'fixed palette');
  await page.click('[data-sc-up="2"]'); await save();
  assert.equal((await state()).rotations[0].blocks[1].label, 'Travel');
  await page.click('[data-sc-down="1"]'); await page.click('[data-sc-remove-block="2"]'); await save();
  assert.equal((await state()).rotations[0].blocks.length, 2);
  await page.fill('#sc-title', 'Family rotation'); await save();
  assert.equal((await state()).rotations[0].title, 'Family rotation');
  await page.selectOption('#sc-template', '14/21'); await page.click('#sc-add');
  const secondId = (await state()).active;
  await page.selectOption('#sc-active', firstId);
  assert.deepEqual(requests,[],'creating and editing rotations sends no requests');
  assert.deepEqual(await page.evaluate(()=>window.__analytics),[],'creating and editing sends no analytics');
  await open(); s = await state();
  assert.equal(s.rotations.length, 2); assert.equal(s.active, firstId);
  assert.equal(await page.locator('#sc-title').inputValue(), 'Family rotation');
  await page.click('#sc-duplicate'); s = await state();
  assert.equal(s.rotations.length, 3); assert.notEqual(s.active, firstId);
  await page.click('#sc-delete'); assert.equal((await state()).rotations.length, 3, 'delete requires inline confirmation');
  await page.click('#sc-cancel-delete'); assert.equal((await state()).rotations.length, 3);
  await page.click('#sc-delete'); await page.click('#sc-confirm-delete');
  assert.equal((await state()).rotations.length, 2);
  await page.selectOption('#sc-active', firstId);
  await page.click('[data-sc-date="2027-01-05"]');
  await page.fill('#sc-override-label', 'Sick'); await page.fill('#sc-override-hours', '');
  await page.fill('#sc-override-note', 'Private note <img src=x onerror=alert(1)>');
  await page.click('#sc-override-save');
  assert.equal(await page.locator('#sc-override-hours').getAttribute('aria-invalid'), 'true');
  await page.fill('#sc-override-hours', '3,5'); await page.click('#sc-override-save');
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
  await page.fill('#sc-title', long); await page.fill('#sc-label-0', long); await save();
  const raw = JSON.stringify(await state());
  await page.fill('#sc-hours-0', ''); await page.locator('#sc-hours-0').focus();
  await page.setViewportSize({width:320,height:800});
  for (const locale of ['en','nb','en']) {
    await page.evaluate(locale => MT_I18N.set(locale), locale);
    assert.equal(await page.locator('#sc-hours-0').inputValue(), '', 'pending invalid edit retained');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'sc-hours-0');
    assert.equal(JSON.stringify(await state()), raw, 'locale never writes rotation data');
    assert.equal(await page.locator('#sc-label-0').inputValue(), long);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), locale + ' page fits 320');
    assert.ok(await page.locator('#shift-calendar').evaluate(el => el.scrollWidth <= el.clientWidth), locale + ' tool fits 320');
    assert.ok(await page.locator('#sc-note').innerText().then(s => s === (locale === 'nb' ? 'Planleggingshjelp – ikke en offisiell timeliste eller hviletidsjournal.' : 'Planning aid – not an official hours or rest-hour record.')));
  }
  await page.fill('#sc-hours-0', '11,5'); await save();
  await page.evaluate(() => MT_I18N.set('nb'));
  // All catalogues were warmed before measuring rotation edits.
  await page.fill('#sc-title', long + 'X'); await save();
  await page.selectOption('#sc-active', secondId); await page.selectOption('#sc-active', firstId);
  await page.waitForTimeout(250);
  assert.deepEqual(requests, [], 'editing sends no network requests');
  assert.deepEqual(await page.evaluate(() => window.__beacons), []);
  assert.deepEqual(await page.evaluate(() => window.__analytics), [], 'no rotation analytics');
  await page.evaluate(() => { window.__printed=0;window.print=()=>window.__printed++; });
  await page.fill('#sc-hours-0','');await page.click('#sc-print');
  assert.equal(await page.evaluate(()=>window.__printed),0,'invalid pending data blocks export');
  await page.fill('#sc-hours-0','11,5');await save();
  await page.clock.setFixedTime(new Date('2026-12-08T12:00:00Z'));
  const calendarDownloads=[];
  for(const locale of ['en','nb']) {
    await page.evaluate(locale=>MT_I18N.set(locale),locale);
    const downloadPromise=page.waitForEvent('download');await page.click('#sc-ics');const download=await downloadPromise;
    assert.equal(download.suggestedFilename(),'marine-tools-shift-'+long.toLowerCase()+'x.ics');
    const content=fs.readFileSync(await download.path(),'utf8');
    calendarDownloads.push(content);
    assert.ok(content.includes('BEGIN:VCALENDAR\r\n'));assert.ok(content.includes('SUMMARY:'+long));
    assert.ok(!content.includes('Private note'),'notes never exported');
    await page.click('#sc-print');
    await page.emulateMedia({media:'print'});
    const layout=page.locator('#sc-print-layout');
    assert.equal(await layout.locator('img[src="assets/logo-144.webp"]').count(),1);
    assert.match(await layout.innerText(),new RegExp(long));
    for(const selector of ['.sc-print-period','.sc-print-legend','.sc-print-total','.sc-print-note'])assert.ok((await layout.locator(selector).innerText()).trim());
    assert.match(await layout.locator('.sc-print-period').innerText(),/2027-01-01.*2027-01-31/);
    assert.equal(await layout.locator('.sc-print-note').innerText(),locale==='nb'?'Planleggingshjelp – ikke en offisiell timeliste eller hviletidsjournal.':'Planning aid – not an official hours or rest-hour record.');
    assert.ok(await layout.evaluate(el=>el.scrollWidth<=el.clientWidth),'longLabels320 in print');
    assert.equal(await page.locator('.sc-editor').first().isVisible(),false,'print excludes editor');
    assert.equal(await page.locator('.sidebar').isVisible(),false,'print excludes navigation');
    assert.ok(await layout.isVisible(),'print layout visible');
    await page.emulateMedia({media:'screen'});
  }
  assert.equal(calendarDownloads[0],calendarDownloads[1],'language switching preserves calendar export bytes');
  assert.equal(await page.evaluate(()=>window.__printed),2,'print calls window.print');
  assert.deepEqual(await page.evaluate(() => window.__beacons), [], 'exports send no beacons');
  assert.deepEqual(await page.evaluate(() => window.__analytics), [], 'exports send no analytics');
  await page.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
  const axe = await page.evaluate(async () => (await axe.run(document.querySelector('#shift-calendar'))).violations.filter(v => ['serious','critical'].includes(v.impact)));
  assert.deepEqual(axe.map(v => ({id:v.id,nodes:v.nodes.map(n => n.target)})), [], 'axe serious/critical');
  await ctx.setOffline(true);await page.fill('#sc-title',long+' offline');await save();
  assert.equal((await state()).rotations[0].title,long+' offline','already-loaded planner works offline');
  assert.deepEqual(errors, [], 'no runtime errors');
  console.log('PASS shift-calendar-browser (' + engine + '): CRUD, validation, overrides, persistence, totals, corruptStorage, longLabels320 en/nb/print, PDF layout, ICS download, axe, privacy');
})().catch(e => { console.error(e); process.exitCode = 1; }).finally(async () => { await browser?.close(); await new Promise(r => server.close(r)); });
