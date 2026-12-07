'use strict';
// Accented NB catalogue values expanded ~40% BEFORE the locale runtime reads
// them. Stable IDs, inputs and user data are untouched. Real layout in each PW
// engine; no CSS repairs or accepted-overflow baseline in this regression test.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const pw = require('playwright');
const root = path.resolve(__dirname, '..'), engine = process.argv[2] || 'chromium';
function pseudo(text) {
  const accents = { a: 'á', e: 'é', i: 'í', o: 'ó', u: 'ú', t: 'ŧ', h: 'ĥ', n: 'ñ', s: 'š', T: 'Ť', S: 'Š' };
  const accented = text.replace(/\{\d+\}|[aeiouthnsTS]/g, c => accents[c] || c);
  let padding = Math.max(0, Math.ceil(text.length * 1.4) - accented.length - 2), suffix = '';
  while (padding > 0) { const n = Math.min(6, padding - 1); suffix += ' ' + 'ŧ'.repeat(Math.max(0, n)); padding -= n + 1; }
  return '[' + accented + suffix + ']';
}
const server = http.createServer((req, res) => {
  let file = path.resolve(root, '.' + decodeURIComponent(new URL(req.url, 'http://localhost').pathname));
  if (file !== root && !file.startsWith(root + path.sep)) return res.writeHead(403).end();
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  if (!fs.existsSync(file) || !fs.statSync(file).isFile()) return res.writeHead(404).end();
  res.setHeader('Content-Type', ({ '.js': 'application/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.json': 'application/json' })[path.extname(file)] || 'application/octet-stream');
  let body = fs.readFileSync(file);
  if (/^language-.*\.js$/.test(path.basename(file))) {
    body = body.toString('utf8') + '\n;(' + function(expand) {
      for (const data of Object.values(window.MT_LOCALE_CATALOGUES || {})) {
        if (data.__pseudo) continue;
        data.__pseudo = true;
        for (const [key, value] of Object.entries(data.strings || {})) if (typeof value === 'string') data.strings[key] = expand(value);
        for (const item of data.templates || []) item.nb = expand(item.nb);
      }
    }.toString() + ')(' + pseudo.toString() + ');';
  } else if (path.basename(file) === 'release-v860.js') {
    // Seed the current build before What's new initializes. Its automatic
    // timer must not cover the other layout views; open it explicitly below.
    body = body.toString('utf8') + '\n;localStorage.setItem("mt.lastSeenReleaseBuild", window.__MARINE_TOOLS_RELEASE.build || window.__MARINE_TOOLS_RELEASE.version);';
  }
  res.end(body);
});
let browser;
(async () => {
  assert(pw[engine], 'Unknown browser: ' + engine);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = 'http://127.0.0.1:' + server.address().port;
  browser = await pw[engine].launch(engine === 'chromium' && process.env.STUDENTS_BROWSER_EXECUTABLE ? { executablePath: process.env.STUDENTS_BROWSER_EXECUTABLE } : {});
  const context = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 320, height: 800 } });
  await context.route('**/*', route => new URL(route.request().url()).origin === base ? route.continue() : route.abort());
  const page = await context.newPage(), failures = [], errors = [];
  page.on('pageerror', error => errors.push(error.message));
  async function visit(id) {
    await page.goto(base + '/?page=' + id);
    await page.waitForFunction(() => !!window.MT_I18N && !!window.__marineToolsOpenPage);
    await page.evaluate(async () => { await MT_I18N.ready; await MT_I18N.set('nb'); document.querySelector('#mtReleaseDialog[open]')?.close(); });
    assert.equal(await page.evaluate(() => MT_I18N.locale), 'nb');
    await page.locator('#' + id).waitFor({ state: 'visible' });
  }
  async function inspect(label, selector) {
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const report = await page.evaluate(selector => {
      const scope = document.querySelector(selector);
      if (!scope) throw Error('Missing scope ' + selector);
      const visible = el => { const r = el.getBoundingClientRect(), style = getComputedStyle(el); return r.width > 0 && r.height > 0 && style.visibility !== 'hidden' && style.display !== 'none'; };
      const describe = el => ({ tag: el.tagName, id: el.id, class: el.className, text: el.textContent.trim().slice(0, 130), clientWidth: el.clientWidth, scrollWidth: el.scrollWidth, left: Math.round(el.getBoundingClientRect().left), right: Math.round(el.getBoundingClientRect().right) });
      const controls = [...scope.querySelectorAll('button,label')].filter(visible);
      const clipped = controls.filter(el => el.scrollWidth > el.clientWidth).map(describe);
      const width = document.documentElement.clientWidth, scroll = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth);
      const outside = [...document.body.querySelectorAll('*')].filter(visible).filter(el => { const r = el.getBoundingClientRect(); return r.left < -1 || r.right > width + 1; }).slice(0, 15).map(describe);
      const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
      let translated = 0, node;
      while ((node = walker.nextNode())) if (visible(node.parentElement) && node.nodeValue.includes('[') && /[ŧéáñš]/u.test(node.nodeValue)) translated++;
      return { width, scroll, clipped, outside, controls: controls.length, translated };
    }, selector);
    assert(report.translated > 0, label + ': pseudo translation must actually be rendered');
    assert(report.controls > 0, label + ': visible controls must be inspected');
    if (report.scroll > report.width || report.clipped.length) failures.push({ view: label, ...report });
    console.log(`${report.scroll > report.width || report.clipped.length ? 'FAIL' : 'PASS'} ${label}: ${report.translated} pseudo text nodes, ${report.controls} controls`);
  }
  await visit('home'); await inspect('Home', 'body');
  const tools = [
    ['fuel', 'Fuel ROB & endurance'], ['fuel', 'Fuel temperature correction'],
    ['navigation', 'Current-corrected ETA'], ['vessel-calcs', 'GM with free-surface correction'],
    ['electrical', 'Three-phase power'], ['engineering', 'Hydraulic power']
  ];
  for (const [id, title] of tools) {
    await visit(id);
    // Exercise the same delegated tool navigation as the home shortcuts.
    await page.evaluate(({ id, title }) => {
      const trigger = document.createElement('button');
      trigger.dataset.go = id; trigger.dataset.toolTarget = title;
      document.body.append(trigger); trigger.click(); trigger.remove();
    }, { id, title });
    const target = page.locator(`[data-tool-title="${title}"]`).first();
    await target.waitFor({ state: 'visible' });
    await target.locator('input').first().waitFor({ state: 'visible' });
    // Inspect the whole visible page as well as the expanded target controls.
    await inspect(title, '#' + id);
  }
  await visit('safety'); await inspect('Safety learning', '#safety');
  await visit('support'); await page.locator('#mt-supporter-card').waitFor(); await inspect('Supporter', '#support');
  await page.locator('#mtWhatsNew').evaluate(button => button.click());
  await page.locator('#mtReleaseDialog[open]').waitFor();
  await inspect("What's new dialog", '#mtReleaseDialog');
  assert.deepEqual(errors, [], 'Browser script errors');
  assert.deepEqual(failures, [], 'Pseudo-locale layout offenders:\n' + JSON.stringify(failures, null, 2));
  console.log(JSON.stringify({ status: 'PASS', engine, width: 320, views: 10 }));
})().catch(error => { console.error(error); process.exitCode = 1; }).finally(async () => {
  await browser?.close(); await new Promise(resolve => server.close(resolve));
});
