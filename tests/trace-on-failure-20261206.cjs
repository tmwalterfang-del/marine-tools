'use strict';
// Exercise real Playwright in isolated tiny processes, including contexts that
// close before the eventual failing exit code is known. No application server.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'mt-trace-check-'));
const helper = path.join(__dirname, 'lib/trace-on-failure-20261206.cjs');
const root = path.resolve(__dirname, '..');
const cases = [
  ['pass', 'context', 'await browser.close();', 0, true],
  ['failure-after-close', 'context', 'await browser.close(); process.exitCode = 1;', 1, true],
  ['uncaught', 'page', 'setImmediate(() => { throw Error("deliberate trace self-check"); });', 1, true],
  ['explicit-exit', 'page', 'process.exit(2);', 2, true],
  ['disabled', 'context', 'await browser.close(); process.exitCode = 1;', 1, false]
];
try {
  for (const [name, api, ending, status, enabled] of cases) {
    const dir = path.join(temp, name);
    const env = { ...process.env, NODE_OPTIONS: `--require "${helper.replace(/\\/g, '/')}"` };
    if (enabled) env.PW_TRACE_DIR = dir; else delete env.PW_TRACE_DIR;
    const source = `
      const { chromium } = require('playwright');
      (async () => {
        const browser = await chromium.launch(process.env.STUDENTS_BROWSER_EXECUTABLE ? { executablePath: process.env.STUDENTS_BROWSER_EXECUTABLE } : {});
        const page = ${api === 'page' ? 'await browser.newPage()' : 'await (await browser.newContext()).newPage()'};
        await page.setContent('<button>trace self-check</button>');
        await page.click('button');
        ${ending}
      })().catch(error => { console.error(error); process.exit(3); });`;
    const child = spawnSync(process.execPath, ['-e', source], { cwd: root, env, encoding: 'utf8', timeout: 45000 });
    assert.ifError(child.error);
    assert.equal(child.status, status, name + ': ' + child.stderr);
    const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith('.zip')) : [];
    if (enabled && status !== 0) {
      assert.equal(files.length, 1, name + ': one context trace');
      const zip = fs.readFileSync(path.join(dir, files[0]));
      assert.equal(zip.readUInt32LE(0), 0x04034b50, name + ': valid ZIP header');
      assert(zip.includes(Buffer.from('trace.trace')), name + ': trace events present');
    } else assert.deepEqual(files, [], name + ': no published traces');
    console.log('PASS trace-on-failure ' + name);
  }
} finally { fs.rmSync(temp, { recursive: true, force: true }); }
