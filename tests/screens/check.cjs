// Screen check: opens the app in a phone-sized browser and walks the F1 checks.
const { chromium, devices } = require('playwright');
const { spawn } = require('node:child_process');
const path = require('node:path');

const root = path.join(__dirname, '..', '..');
const PORT = 8765;
const sizes = process.argv.includes('--all')
  ? [['phone', devices['Pixel 7']], ['computer', { viewport: { width: 1280, height: 800 } }]]
  : [['phone', devices['Pixel 7']]];

function fail(msg) { throw new Error(msg); }

(async () => {
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: root, stdio: 'ignore' });
  const browser = await chromium.launch();
  const errors = [];
  try {
    for (const [label, opts] of sizes) {
      const ctx = await browser.newContext(opts);
      const page = await ctx.newPage();
      page.on('pageerror', (e) => errors.push(`${label}: ${e.message}`));
      page.on('console', (m) => { if (m.type() === 'error') errors.push(`${label}: ${m.text()}`); });
      let ok = false;
      for (let i = 0; i < 50 && !ok; i++) {
        try { await page.goto(`http://127.0.0.1:${PORT}/`); ok = true; } catch { await new Promise((r) => setTimeout(r, 100)); }
      }
      // 1. Home shows Bubble wrap card, Calm, coming soon, and Settings button
      const card = page.locator('[data-module="bubble-wrap"]');
      await card.waitFor();
      const text = await card.innerText();
      if (!/Bubble wrap/.test(text) || !/Calm/.test(text) || !/Coming soon/i.test(text)) fail(`${label}: card text wrong: ${text}`);
      if (!(await page.getByLabel('Settings').isVisible())) fail(`${label}: no Settings button`);
      // No sideways scrolling
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      if (overflow) fail(`${label}: page scrolls sideways`);
      // 4. Filters
      await page.click('[data-filter="focus"]');
      if (await card.count()) fail(`${label}: focus filter still shows bubble wrap`);
      if (!/No focus modules yet/.test(await page.locator('#module-grid').innerText())) fail(`${label}: no empty message`);
      await page.click('[data-filter="calm"]');
      await card.waitFor();
      await page.click('[data-filter="all"]');
      await card.waitFor();
      // 2. Settings start on
      await page.getByLabel('Settings').click();
      await page.locator('#settings').waitFor();
      if (!(await page.isChecked('#set-sound')) || !(await page.isChecked('#set-vibration'))) fail(`${label}: settings not on by default`);
      await page.evaluate(() => { window.__buzz = []; navigator.vibrate = (p) => { window.__buzz.push(p); return true; }; });
      await page.click('#try-it');
      if ((await page.evaluate(() => window.__buzz.length)) !== 1) fail(`${label}: Try it did not buzz`);
      // 3. Vibration off is remembered after reload, and Try it no longer buzzes
      await page.click('#set-vibration');
      await page.reload();
      await page.locator('#settings').waitFor();
      if (await page.isChecked('#set-vibration')) fail(`${label}: vibration setting not remembered`);
      if (!(await page.isChecked('#set-sound'))) fail(`${label}: sound changed by itself`);
      await page.evaluate(() => { window.__buzz = []; navigator.vibrate = (p) => { window.__buzz.push(p); return true; }; });
      await page.click('#try-it');
      if ((await page.evaluate(() => window.__buzz.length)) !== 0) fail(`${label}: buzzed while vibration off`);
      // Back to home
      await page.getByLabel('Back').click();
      await card.waitFor();
      await ctx.close();
    }
    if (errors.length) fail(`page errors: ${errors.join(' | ')}`);
    console.log(`screen check passed (${sizes.map((s) => s[0]).join(', ')})`);
  } catch (e) {
    console.log(`screen check FAILED: ${e.message}`);
    process.exitCode = 1;
  } finally {
    await browser.close();
    server.kill();
  }
})();
