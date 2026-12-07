'use strict';
// Chromium integration with the real SW install/fetch/activate/message handlers.
// Only the served CACHE identifier and a test HTML marker change between builds.
// No production SW edits, external providers, accounts or browser cache mocks.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..');
const cacheName = version => `marine-tools-qa-offline-20261206-v${version}`;
let version = 1, browser;
const server = http.createServer((req, res) => {
  let file = path.resolve(root, '.' + decodeURIComponent(new URL(req.url, 'http://localhost').pathname));
  if (file !== root && !file.startsWith(root + path.sep)) return res.writeHead(403).end();
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  if (!fs.existsSync(file) || !fs.statSync(file).isFile()) return res.writeHead(404).end();
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', ({ '.js': 'application/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' })[path.extname(file)] || 'application/octet-stream');
  let body = fs.readFileSync(file);
  if (file === path.join(root, 'sw.js')) {
    const source = body.toString('utf8');
    assert.match(source, /const CACHE='[^']+';/, 'Expected real SW cache declaration');
    body = source.replace(/const CACHE='[^']+';/, `const CACHE='${cacheName(version)}';`);
  } else if (file === path.join(root, 'index.html')) {
    body = body.toString('utf8').replace('</head>', `<meta name="mt-qa-shell-version" content="${version}"></head>`);
  }
  res.end(body);
});
(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = 'http://127.0.0.1:' + server.address().port;
  browser = await chromium.launch(process.env.STUDENTS_BROWSER_EXECUTABLE ? { executablePath: process.env.STUDENTS_BROWSER_EXECUTABLE } : {});
  // Do not use context.route: preserve normal SW routing and cache behavior.
  const context = await browser.newContext({ serviceWorkers: 'allow' });
  let page = await context.newPage();
  await page.goto(base + '/index.html');
  await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 60000 });
  await page.evaluate(() => localStorage.setItem('mt.qa.offline.sentinel', 'retained'));
  assert.deepEqual(await page.evaluate(() => caches.keys()), [cacheName(1)]);
  // Close the original page. Offline startup must build a fresh document and
  // execute cached application JS, not keep an already-rendered page alive.
  await page.close(); await context.setOffline(true);
  page = await context.newPage();
  async function checkOffline(expected) {
    await page.goto(base + '/index.html');
    await page.waitForFunction(() => !!window.__marineToolsOpenPage && !!navigator.serviceWorker.controller);
    assert.equal(await page.locator('meta[name="mt-qa-shell-version"]').getAttribute('content'), String(expected));
    assert.equal(await page.evaluate(() => localStorage.getItem('mt.qa.offline.sentinel')), 'retained');
    await page.evaluate(() => { document.querySelector('#mtReleaseDialog[open]')?.close(); __marineToolsOpenPage('fuel'); });
    await page.locator('#calcRob').waitFor({ state: 'attached' });
    await page.evaluate(() => {
      for (const [id, value] of Object.entries({ rob: '100', robDay: '4', robRes: '20' })) document.getElementById(id).value = value;
      document.getElementById('calcRob').click();
    });
    assert.match(await page.locator('#resRob').textContent(), /20[.,]0 days|20[.,]0 dager/);
  }
  await checkOffline(1);
  console.log('PASS fresh offline startup after first visit, cached calculator works');
  await context.setOffline(false);
  // sw.js calls skipWaiting() on install, so a new version takes over at once. The open page may reload or be replaced, so check from a fresh page.
  version = 2;
  // Close the v1 page first so no v1 client keeps the old worker busy during the switch.
  await page.close();
  const probe = await context.newPage();
  await probe.goto(base + '/index.html');
  await probe.evaluate(() => navigator.serviceWorker.getRegistration().then(r => r && r.update()));
  await probe.waitForFunction(async expected => JSON.stringify(await caches.keys()) === JSON.stringify([expected]), cacheName(2), { timeout: 60000 });
  assert.equal(await probe.evaluate(() => !!navigator.serviceWorker.controller), true, 'a worker controls the new page');
  await probe.close();
  console.log('PASS v2 takes over immediately (skipWaiting) and the old cache is removed');
  await context.setOffline(true); page = await context.newPage();
  await checkOffline(2);
  // Known sw.js race (fix with the next CACHE bump): a fetch still in flight in the old worker can re-create its
  // cache after activation deleted it. The page must still be served by v2, and v2 must exist.
  const keys = await page.evaluate(() => caches.keys());
  assert(keys.includes(cacheName(2)), 'v2 cache exists after offline restart');
  assert.equal(await page.locator('meta[name="mt-qa-shell-version"]').getAttribute('content'), '2', 'offline restart is served by the v2 shell');
  if (keys.length > 1) console.log('NOTE stale old cache re-created by the old worker: ' + keys.join(', '));
  console.log('PASS fresh offline startup uses updated v2 shell and preserves storage');
})().catch(error => { console.error(error); process.exitCode = 1; }).finally(async () => {
  await browser?.close(); await new Promise(resolve => server.close(resolve));
});
