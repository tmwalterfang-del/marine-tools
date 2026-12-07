'use strict';
// CI preload: NODE_OPTIONS="--require ./tests/lib/trace-on-failure-20261206.cjs".
// Stage traces BEFORE tests close their contexts/browsers; publish only on
// failure. An exit listener cannot await Playwright, so it only copies files.
if (process.env.PW_TRACE_DIR) {
  const fs = require('node:fs');
  const os = require('node:os');
  const path = require('node:path');
  const pw = require('playwright');
  const target = path.resolve(process.env.PW_TRACE_DIR);
  const staging = fs.mkdtempSync(path.join(os.tmpdir(), 'mt-pw-trace-'));
  const contexts = new Map(), browsers = new WeakSet();
  const prefix = `${path.basename(process.argv[1] || 'node').replace(/[^a-zA-Z0-9_-]/g, '-')}-${process.pid}`;
  const originalExit = process.exit.bind(process);
  let sequence = 0, failed = false, exiting;
  function warn(error) { console.error('[trace-on-failure]', error.message); }
  async function track(context) {
    if (contexts.has(context)) return context;
    const record = { file: path.join(staging, `${prefix}-${++sequence}.zip`) };
    contexts.set(context, record);
    record.started = context.tracing.start({ screenshots: true, snapshots: true }).catch(error => { record.unavailable = true; warn(error); });
    const close = context.close.bind(context);
    context.close = async (...args) => { await stop(context); return close(...args); };
    await record.started;
    return context;
  }
  async function stop(context) {
    const record = contexts.get(context);
    if (!record) return;
    if (!record.stopped) record.stopped = (async () => {
      await record.started;
      if (!record.unavailable) await context.tracing.stop({ path: record.file }).catch(warn);
    })();
    await record.stopped;
  }
  function wrap(browser) {
    if (browsers.has(browser)) return browser;
    browsers.add(browser);
    const newContext = browser.newContext.bind(browser), newPage = browser.newPage.bind(browser), close = browser.close.bind(browser);
    browser.newContext = async (...args) => track(await newContext(...args));
    browser.newPage = async (...args) => {
      const page = await newPage(...args);
      await track(page.context());
      return page;
    };
    browser.close = async (...args) => {
      await Promise.all([...contexts.keys()].filter(c => c.browser() === browser).map(stop));
      return close(...args);
    };
    return browser;
  }
  for (const type of [pw.chromium, pw.firefox, pw.webkit]) {
    for (const method of ['launch', 'connect', 'connectOverCDP']) {
      if (typeof type[method] !== 'function') continue;
      const original = type[method].bind(type);
      type[method] = async (...args) => wrap(await original(...args));
    }
    const persistent = type.launchPersistentContext.bind(type);
    type.launchPersistentContext = async (...args) => track(await persistent(...args));
  }
  const flush = () => Promise.all([...contexts.keys()].map(stop));
  function publish() {
    fs.mkdirSync(target, { recursive: true });
    for (const file of fs.readdirSync(staging)) {
      fs.copyFileSync(path.join(staging, file), path.join(target, file));
    }
  }
  // Explicit process.exit also needs asynchronous tracing to finish first.
  process.exit = code => {
    if (code !== undefined) process.exitCode = code;
    if (!exiting) exiting = flush().catch(warn).finally(() => originalExit(process.exitCode || 0));
  };
  process.on('uncaughtException', error => {
    failed = true;
    console.error(error);
    // Preserve other installed exception handlers; default to a failing exit.
    if (process.listenerCount('uncaughtException') === 1) process.exit(1);
    else void flush().catch(warn);
  });
  process.on('beforeExit', () => { void flush().catch(warn); });
  process.on('exit', code => {
    try { if (failed || code !== 0) publish(); }
    catch (error) { warn(error); }
    finally { fs.rmSync(staging, { recursive: true, force: true }); }
  });
}
