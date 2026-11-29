/* Visual results: independent numeric/geometry cases, accessible names, invalidation,
 * live Norwegian rendering and narrow layouts. Run with chromium, firefox or webkit. */
const fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const assert = require('node:assert/strict'), pw = require('playwright');
const root = path.resolve(__dirname, '..'), engine = process.argv[2] || 'chromium';
assert.ok(['chromium', 'firefox', 'webkit'].includes(engine), 'supported browser engine');
const server = http.createServer((req, res) => {
  let f = path.resolve(root, '.' + new URL(req.url, 'http://localhost').pathname);
  if (!f.startsWith(root + path.sep) && f !== root) return res.writeHead(403).end();
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f)) return res.writeHead(404).end();
  res.setHeader('Content-Type', ({ '.js': 'application/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp' })[path.extname(f)] || 'application/octet-stream');
  fs.createReadStream(f).pipe(res);
});
const tools = [
  // Tank: (8 + 6) / 20 = 0.70; final volume 14 m³, transfer 6/12 = 0.5 h.
  { kind: 'tank', page: 'fuel', button: 'calcTransfer', result: 'resTransfer', invalid: 'tankCap', defaults: { tankCap: '20', tankNow: '8', tankMove: '6', tankRate: '12' }, numbers: ['70.0'], nbNumbers: ['70,0'], nbWords: /Mottakertanken.*kapasiteten; stiplet linje/ },
  // List: tan(theta) = 50*10/(10000*1) = 0.05; theta = 2.862405226112° -> 2.86°.
  { kind: 'list', page: 'vessel-calcs', button: 'calcList', result: 'resList', invalid: 'listGm', defaults: { listMass: '50', listDist: '10', listDisp: '10000', listGm: '1' }, numbers: ['2.86'], nbNumbers: ['2,86'], nbWords: /Tverrsnitt.*slagsidevinkelen.*Siden avhenger/ },
  // UKC: h = 12+1.5 = 13.5 m; squat = 0.8*8²/100 = 0.512 m;
  // dynamic UKC = 13.5-10-0.512 = 2.988 m -> 2.99 m. Labels round squat to 0.51 m.
  { kind: 'ukc', page: 'vessel-calcs', button: 'calcUkc', result: 'resUkc', invalid: 'ukcDraft', defaults: { ukcDepth: '12', ukcTide: '1.5', ukcDraft: '10', ukcCb: '0.8', ukcSpeed: '8', ukcWaterway: 'open', ukcMin: '1' }, numbers: ['13.50', '10.00', '0.51', '2.99'], nbNumbers: ['13,50', '10,00', '0,51', '2,99'], nbWords: /I målestokk: vanndybde.*dypgang.*squat.*dynamisk UKC.*Skyggelagt bånd: minstekrav til UKC/ }
];
const near = (actual, expected, tolerance, message) => assert.ok(Number.isFinite(actual) && Math.abs(actual - expected) <= tolerance, `${message}: got ${actual}, expected ${expected} ± ${tolerance}`);
let browser;
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  browser = await pw[engine].launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' });
  // Mark the current release as seen so the release notice does not cover the calculators.
  const build = /build:'([^']+)'/.exec(fs.readFileSync(path.join(root, 'release-v860.js'), 'utf8'))[1];
  await ctx.addInitScript(b => localStorage.setItem('mt.lastSeenReleaseBuild', b), build);
  await ctx.route('https://api.marinetools.app/**', r => {
    const h = r.request().headers();
    return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': h.origin || '*', 'access-control-allow-credentials': 'true', 'access-control-allow-headers': h['access-control-request-headers'] || 'content-type', 'access-control-allow-methods': 'GET,POST,OPTIONS' }, body: '{}' });
  });
  const page = await ctx.newPage(), errors = [], failures = [];
  let passed = 0;
  page.on('pageerror', e => errors.push(e.message));
  // Continue independent scenarios after an assertion failure so a geometry defect
  // does not hide accessibility, translation or layout regressions in another tool.
  const check = async (name, fn) => {
    try { await fn(); passed++; }
    catch (e) { failures.push(name); console.error(`FAIL visual results (${engine}): ${name}: ${e.message}`); }
  };
  const figure = t => page.locator(`figure.calc-visual[data-for="${t.result}"]`);
  const calculate = async t => {
    // Page switches animate cards in; scroll first and let the layout settle before clicking.
    // The release notice can open after load; it is not part of this test.
    await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach(d => d.close()));
    const button = page.locator('#' + t.button);
    await button.scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    await button.click();
    await figure(t).waitFor({ state: 'visible' });
  };
  const open = t => page.evaluate(id => window.__marineToolsOpenPage(id), t.page);
  const reset = async t => {
    await open(t);
    for (const [id, value] of Object.entries(t.defaults)) {
      if (id === 'ukcWaterway') await page.selectOption('#' + id, value);
      else await page.fill('#' + id, value);
    }
    await calculate(t);
  };
  const overfill = async () => {
    await reset(tools[0]);
    await page.fill('#tankCap', '420'); await page.fill('#tankNow', '300'); await page.fill('#tankMove', '200');
    await calculate(tools[0]);
  };
  const structure = async t => {
    const f = figure(t);
    assert.equal(await page.locator(`.calc-visual[data-for="${t.result}"]`).count(), 1, 'exactly one visual for the result');
    assert.equal(await f.getAttribute('role'), 'img', 'figure has image semantics');
    assert.equal(await f.getAttribute('data-kind'), t.kind);
    const label = await f.getAttribute('aria-label');
    assert.ok(label && label.trim(), 'non-empty accessible name');
    assert.equal(await f.locator('figcaption').count(), 1);
    assert.equal(await f.locator('figcaption').getAttribute('aria-hidden'), 'true', 'caption does not duplicate the accessible name');
    assert.equal(await f.locator('figcaption').textContent(), label, 'visible caption matches the accessible name');
    assert.equal(await f.locator('svg').getAttribute('aria-hidden'), 'true', 'SVG internals hidden from accessibility tree');
    assert.equal(await f.locator('svg').getAttribute('focusable'), 'false');
    assert.ok(await f.evaluate((n, id) => n.previousElementSibling === document.getElementById(id) && n.nextElementSibling?.matches(`details.calc-work[data-for="${id}"]`), t.result), 'figure immediately follows result and precedes working');
    return label;
  };
  const checkTankHeight = async (fill, message) => {
    const dims = await figure(tools[0]).evaluate(n => ({ fill: Number(n.querySelector('.v-fill').getAttribute('height')), tank: Number(n.querySelector('.v-tank').getAttribute('height')) }));
    // Height is a fraction of the drawn tank height; 0.1 SVG unit rounding permits
    // less than 0.001 in the ratio. This intentionally detects a fixed-height bias.
    near(dims.fill / dims.tank, fill, 0.001, message);
  };
  await page.goto('http://127.0.0.1:' + server.address().port + '/?tool=tank-transfer');
  await page.waitForFunction(() => window.MT_I18N && window.__marineToolsOpenPage);
  await page.evaluate(() => window.MT_I18N.ready);
  await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach(d => d.close()));
  await page.evaluate(() => window.MT_I18N.set('en'));

  for (const t of tools) {
    await check(`${t.kind}: default structure and numbers`, async () => {
      await open(t);
      assert.equal(await figure(t).count(), 0, 'no figure before calculation');
      await calculate(t);
      const label = await structure(t);
      for (const number of t.numbers) assert.ok(label.includes(number), `accessible name contains ${number}`);
      assert.ok((await page.locator('#' + t.result + ' strong').textContent()).includes(t.numbers.at(-1)), 'accessible name includes the displayed primary result number');
      await calculate(t);
      await structure(t); // A second valid calculation must replace the figure.
    });
  }
  await check('tank: default proportional fill', async () => {
    await reset(tools[0]);
    assert.match(await figure(tools[0]).locator('.v-big').textContent(), /^70\.0 %$/);
    await checkTankHeight(0.7, '70% fill height / tank height');
  });
  await check('tank: overfill result and warning', async () => {
    await overfill();
    // (300+200)/420*100 = 119.047619... -> 119.0%; the drawing saturates at 100%.
    assert.match(await page.locator('#resTransfer strong').textContent(), /119\.0%/);
    assert.equal(await figure(tools[0]).locator('.v-fill.v-alert').count(), 1);
    assert.equal(await figure(tools[0]).locator('.v-alert-text').textContent(), '> 100 %');
    assert.ok((await structure(tools[0])).includes('119.0%'));
  });
  await check('tank: overfill saturates at full height', async () => {
    await overfill();
    await checkTankHeight(1, 'overfill height / tank height');
  });
  await check('list: true rotation angle', async () => {
    await reset(tools[1]);
    const transform = await figure(tools[1]).locator('g[transform]').getAttribute('transform');
    const angle = Number(/^rotate\(([-\d.]+)[ ,]/.exec(transform)?.[1]);
    const displayed = Number(/([\d.]+)°/.exec(await page.locator('#resList strong').textContent())[1]);
    near(displayed, 2.86, 0.005, 'hand-calculated displayed list');
    near(angle, displayed, 0.005, 'rotation agrees with displayed angle');
    near(angle, 2.862405226112, 0.0005, 'rotation agrees with hand calculation');
  });
  await check('ukc: depth and clearance drawn to scale', async () => {
    await reset(tools[2]);
    const ratio = await figure(tools[2]).evaluate(n => {
      const attr = (sel, name) => Number(n.querySelector(sel).getAttribute(name));
      const surface = attr('.v-water', 'y'), seabed = attr('.v-seabed', 'y');
      const keelSquat = attr('.v-squat', 'y') + attr('.v-squat', 'height');
      return (seabed - keelSquat) / (seabed - surface);
    });
    // Independent ratio = 2.988 / 13.5 = 0.221333333333; allow rounded SVG coordinates.
    near(ratio, 0.221333333333, 0.002, 'dynamic UKC / water depth');
  });
  await check('ukc: grounding warning', async () => {
    await reset(tools[2]);
    await page.fill('#ukcDepth', '9'); await page.fill('#ukcTide', '1.5'); await calculate(tools[2]);
    // 9+1.5-10-0.512 = -0.012 m -> -0.01 m: squat extends below the seabed.
    assert.match(await page.locator('#resUkc strong').textContent(), /^-0\.01 m/);
    assert.equal(await figure(tools[2]).locator('line.v-ukc.v-alert').count(), 1);
  });
  for (const t of tools) {
    await check(`${t.kind}: invalid result removes visual`, async () => {
      await reset(t);
      await page.fill('#' + t.invalid, ''); await page.click('#' + t.button);
      assert.equal(await figure(t).count(), 0, 'invalid calculation removes the preceding valid figure');
      await page.evaluate(() => window.MT_I18N.set('nb'));
      assert.equal(await figure(t).count(), 0, 'language switch cannot restore an invalid result');
      await page.evaluate(() => window.MT_I18N.set('en'));
    });
  }
  // Render all three in English, then switch live: no reload and no Calculate click.
  for (const t of tools) await reset(t);
  await page.setViewportSize({ width: 320, height: 800 });
  for (const locale of ['nb', 'en']) {
    await page.evaluate(locale => window.MT_I18N.set(locale), locale);
    for (const t of tools) {
      await check(`${t.kind}: ${locale} live label and 320 px`, async () => {
        await open(t);
        const label = await structure(t);
        for (const number of locale === 'nb' ? t.nbNumbers : t.numbers) assert.ok(label.includes(number), `label contains localized ${number}`);
        if (locale === 'nb') {
          assert.match(label, t.nbWords, 'Norwegian maritime terms');
          assert.doesNotMatch(label, /Receiving|filled|capacity|dashed|Cross-section|drawn|true list|The side|depends|weight|To scale|water depth|draft|dynamic|Shaded|required minimum|\d\.\d/, 'no English leftovers or decimal points');
          assert.doesNotMatch(await figure(t).locator('svg').textContent(), /\d\.\d/, 'SVG numbers also use decimal commas');
        } else {
          assert.match(label, /^(Receiving tank|Cross-section|To scale)/, 'English restored');
        }
        const fits = await figure(t).evaluate(n => {
          const r = n.getBoundingClientRect(), svg = n.querySelector('svg').getBoundingClientRect();
          return { page: document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1, figure: r.left >= 0 && r.right <= innerWidth + 1 && n.scrollWidth <= n.clientWidth + 1, svg: svg.left >= r.left && svg.right <= r.right && svg.right <= innerWidth + 1 };
        });
        assert.ok(fits.page, 'no horizontal page overflow at 320 px');
        assert.ok(fits.figure && fits.svg, 'figure and SVG fit inside the viewport');
      });
    }
  }
  await check('no page errors', async () => { assert.deepEqual(errors, []); });
  console.log(`visual results (${engine}): ${passed} passed, ${failures.length} failed`);
  if (failures.length) process.exitCode = 1;
})().catch(e => { console.error(e); process.exitCode = 1; }).finally(async () => {
  try { if (browser) await browser.close(); }
  finally { server.close(); }
});
