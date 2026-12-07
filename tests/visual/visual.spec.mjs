/*
 * Linux Chromium pixel comparisons at 320 x 800, in en and nb.
 * Run inside mcr.microsoft.com/playwright:v1.65.1-noble, from tests/visual:
 *   npm install --no-audit --no-fund --package-lock=false
 *   npm test
 * Generate baselines with the workflow_dispatch-only "Update visual baselines"
 * workflow on this branch. Download its visual-baselines-linux artifact and copy
 * visual.spec.mjs-snapshots/ into tests/visual/, review the PNGs, then commit them.
 * Local Linux generation uses: npm test -- --update-snapshots=all
 * Never generate/commit Windows or macOS baselines; font rendering differs.
 * Compare CI skips until visual.spec.mjs-snapshots/ exists. Once it exists,
 * missing images fail too. Failure artifacts contain the HTML report and diffs.
 *
 * Home, fuel, safety and supporter use full-page screenshots. Stability captures
 * the complete GM/free-surface calculator card, with its default inputs.
 * Each test has fresh storage, a fixed date (before scheduled feature unlocks),
 * local assets only, simulated unavailable APIs, no service worker, and masked
 * clocks/live timestamps. Language is applied through MT_I18N.set, fonts and
 * images finish loading before capture. This is no live-provider, real-account,
 * physical-device or screen-reader acceptance.
 */
import { test, expect } from '@playwright/test';

test.skip(process.platform !== 'linux', 'Visual baselines are generated and compared on Linux only.');

const pages = [
  { name: 'home', route: 'home', ready: '#homeShortcuts' },
  { name: 'fuel', route: 'fuel', ready: '#calcRob' },
  {
    name: 'stability-gm',
    route: 'vessel-calcs',
    ready: '#calcFsGm',
    card: '[data-tool-title="GM with free-surface correction"]',
  },
  { name: 'safety', route: 'safety', ready: '#safetyPrompt' },
  { name: 'supporter', route: 'support', ready: '#mt-supporter-key' },
];

test.beforeEach(async ({ page, baseURL }) => {
  // Fixed Date without pausing timers, animation frames or the app's idle work.
  await page.clock.setFixedTime(new Date('2026-12-07T12:00:00Z'));
  await page.addInitScript(() => {
    // Same current-release getter as general-polish-browser-20261205.cjs:
    // the release global is populated after this init script runs.
    const get = Storage.prototype.getItem;
    Storage.prototype.getItem = function (key) {
      if (key === 'mt.lastSeenReleaseBuild') {
        const release = window.__MARINE_TOOLS_RELEASE;
        if (release) return release.build || release.version;
      }
      return get.call(this, key);
    };
    localStorage.setItem('mt.settings', JSON.stringify({ usageAnalytics: false }));
  });
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.origin === baseURL) return route.continue();
    if (url.origin === 'https://api.marinetools.app') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        headers: { 'access-control-allow-origin': baseURL },
        body: '{}',
      });
    }
    // Includes third-party widgets, remote fonts and live providers.
    return route.abort();
  });
});

for (const locale of ['en', 'nb']) {
  for (const target of pages) {
    test(`${target.name} ${locale}`, async ({ page }) => {
      await page.goto(`/?page=${target.route}`);
      await expect(page.locator(`#${target.route}.active`)).toBeVisible();
      await expect(page.locator(target.ready)).toBeVisible();
      await page.waitForFunction(() => !!window.MT_I18N);
      await page.evaluate(async language => {
        await window.MT_I18N.ready;
        await window.MT_I18N.set(language);
        await document.fonts.ready;
        await Promise.all([...document.images].map(image => image.decode().catch(() => {})));
      }, locale);
      await expect(page.locator('html')).toHaveAttribute('lang', locale);
      // glossary-hints.js decorates each card once, from whatever text it has at that moment,
      // which races with the language switch. Rebuild the term chips from the final text and
      // wait for its 120 ms debounced scan, so the chips do not depend on timing.
      await page.evaluate(() => {
        document.querySelectorAll('.tool-card[data-mt-terms]').forEach(card => {
          card.querySelectorAll('.tool-terms').forEach(row => row.remove());
          card.removeAttribute('data-mt-terms');
        });
      });
      await page.waitForFunction(() => document.querySelectorAll('.tool-card:not([data-mt-terms])').length === 0);
      await page.waitForTimeout(300); // let a late scan triggered by the decoration itself settle
      await expect(page.locator('#mtReleaseDialog')).not.toBeVisible();
      // Idle health probes update the shared shell; await their settled mock state.
      await expect(page.locator('#apiText')).toHaveText(
        locale === 'nb' ? 'Sanntidsdata er utilgjengelige' : 'Live data unavailable',
      );
      const mask = [page.locator('#utcClock, #riDataAge, #wxStatus, time[datetime]')];
      if (target.card) {
        // Clip a full-page capture to the card from the top of the document, so the sticky
        // top bar can never be painted over a scrolled-to card.
        await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
        const clip = await page.locator(target.card).boundingBox();
        await expect(page).toHaveScreenshot(`${target.name}-${locale}.png`, { fullPage: true, clip, mask });
      } else {
        await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
        await expect(page).toHaveScreenshot(`${target.name}-${locale}.png`, { fullPage: true, mask });
      }
    });
  }
}
