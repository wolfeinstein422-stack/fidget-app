// Screen check: opens the app in a phone-sized browser and walks the F1, F7 and F2 checks.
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
      await ctx.addInitScript(() => { window.__buzz = []; navigator.vibrate = (p) => { window.__buzz.push(p); return true; }; });
      const page = await ctx.newPage();
      const buzzes = () => page.evaluate(() => window.__buzz.splice(0));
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
      if (!/Bubble wrap/.test(text) || !/Calm/.test(text) || /Coming soon/i.test(text)) fail(`${label}: card text wrong: ${text}`);
      if (!(await page.getByLabel('Settings').isVisible())) fail(`${label}: no Settings button`);
      // Style C: dark workbench, bubble picture on the card
      const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundImage);
      if (!/radial-gradient/.test(bg)) fail(`${label}: workbench background missing`);
      if ((await card.locator('.pv-bubbles i').count()) !== 12) fail(`${label}: bubble picture missing`);
      // Coming-soon card: nudge + shake (a made-up test module, since bubble wrap is now ready)
      await page.evaluate(async () => {
        const r = await import('/js/registry.js');
        r.registerModule({ id: 'test-soon', name: 'Test soon', category: 'calm' });
      });
      await page.click('[data-filter="calm"]');
      const soon = page.locator('[data-module="test-soon"]');
      if (!/Coming soon/i.test(await soon.innerText())) fail(`${label}: test card not marked coming soon`);
      await buzzes();
      await soon.click();
      if (!(await soon.evaluate((el) => el.classList.contains('shake')))) fail(`${label}: card did not shake`);
      if (JSON.stringify(await buzzes()) !== '[[30,40,12]]') fail(`${label}: card did not nudge`);
      if (!(await page.locator('#home').isVisible())) fail(`${label}: coming-soon card opened something`);
      // No sideways scrolling
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      if (overflow) fail(`${label}: page scrolls sideways`);
      // 4. Filters
      await page.click('[data-filter="focus"]');
      if (JSON.stringify(await buzzes()) !== '[8]') fail(`${label}: filter did not tick`);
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
      await buzzes();
      await page.click('#try-it');
      if ((await buzzes()).length !== 1) fail(`${label}: Try it did not buzz`);
      await page.waitForFunction(() => document.querySelector('#try-count').dataset.value === '1');
      // 3. Vibration off is remembered after reload, and Try it no longer buzzes
      await page.click('#set-vibration');
      await page.reload();
      await page.locator('#settings').waitFor();
      if (await page.isChecked('#set-vibration')) fail(`${label}: vibration setting not remembered`);
      if (!(await page.isChecked('#set-sound'))) fail(`${label}: sound changed by itself`);
      await buzzes();
      await page.click('#try-it');
      if ((await buzzes()).length !== 0) fail(`${label}: buzzed while vibration off`);
      // Switch with sound: flipping it buzzes? vibration is off now, so no buzz
      await page.click('#set-sound');
      if ((await buzzes()).length !== 0) fail(`${label}: switch buzzed while vibration off`);
      await page.click('#set-sound');
      // Back to home
      await page.locator('#settings').getByLabel('Back').click();
      await card.waitFor();
      await ctx.close();
    }
    // F2 Bubble wrap, in a fresh browser for each size (sound and vibration on)
    for (const [label, opts] of sizes) {
      const ctx = await browser.newContext(opts);
      await ctx.addInitScript(() => { window.__buzz = []; navigator.vibrate = (p) => { window.__buzz.push(p); return true; }; });
      const page = await ctx.newPage();
      const buzzes = () => page.evaluate(() => window.__buzz.splice(0));
      page.on('pageerror', (e) => errors.push(`${label} F2: ${e.message}`));
      page.on('console', (m) => { if (m.type() === 'error') errors.push(`${label} F2: ${m.text()}`); });
      await page.goto(`http://127.0.0.1:${PORT}/`);
      // 1. Card opens a full-screen sheet with a back button
      await page.locator('[data-module="bubble-wrap"]').click();
      const sheet = page.locator('.bw-sheet');
      await sheet.waitFor();
      const back = page.locator('#module').getByLabel('Back to home');
      if (!(await back.isVisible())) fail(`${label}: no back button on bubble wrap`);
      const bubbles = page.locator('.bw-bubble');
      const n = await bubbles.count();
      if (n < 30) fail(`${label}: only ${n} bubbles`);
      const fit = await page.evaluate(() => {
        const r = document.querySelector('.bw-frame').getBoundingClientRect();
        return { bottomGap: innerHeight - r.bottom, sideScroll: document.documentElement.scrollWidth > innerWidth,
          downScroll: document.documentElement.scrollHeight > innerHeight + 1, width: r.width };
      });
      if (fit.bottomGap > 40 || fit.downScroll || fit.sideScroll) fail(`${label}: sheet does not fit the screen ${JSON.stringify(fit)}`);
      const counter = () => page.locator('.bw-odo').getAttribute('data-value');
      // 2. Tap pops one: popped look, buzz, no re-pop
      await buzzes();
      const first = bubbles.nth(0);
      if (opts.hasTouch) await first.tap(); else await first.click();
      if (!(await first.evaluate((el) => el.classList.contains('popped')))) fail(`${label}: tapped bubble did not pop`);
      if (JSON.stringify(await buzzes()) !== '[15]') fail(`${label}: pop did not buzz once`);
      if ((await first.locator('svg').count()) !== 1) fail(`${label}: popped bubble has no torn look`);
      if ((await counter()) !== '1') fail(`${label}: counter not 1 after a pop`);
      if (opts.hasTouch) await first.tap(); else await first.click();
      if ((await counter()) !== '1' || (await buzzes()).length) fail(`${label}: popped bubble popped again`);
      if ((await page.locator('.bw-bubble.popped').count()) !== 1) fail(`${label}: a tap popped more than one`);
      // 5. Sliding along row 2 pops every bubble on it, even when the finger moves fast
      const cols = await page.evaluate(() => { const t = [...document.querySelectorAll('.bw-bubble')].map((b) => b.offsetTop); return t.filter((y) => y === t[0]).length; });
      const box = async (i) => bubbles.nth(i).boundingBox();
      const a = await box(cols * 2), b = await box(cols * 3 - 1);
      await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
      await page.mouse.down();
      await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 2 });
      await page.mouse.up();
      const row = await page.evaluate((c) => [...document.querySelectorAll('.bw-bubble')].slice(c * 2, c * 3).every((el) => el.classList.contains('popped')), cols);
      if (!row) fail(`${label}: sliding did not pop the whole row`);
      if ((await counter()) !== String(1 + cols)) fail(`${label}: counter ${await counter()} after slide, wanted ${1 + cols}`);
      const turns = await page.evaluate(() => new Set([...document.querySelectorAll('.bw-bubble.popped svg')].map((el) => el.style.transform)).size);
      if (turns < cols) fail(`${label}: tears are not at different angles (${turns} angles for ${1 + cols} pops)`);
      // Moving the mouse without pressing pops nothing
      const c3 = await box(cols * 4);
      await page.mouse.move(c3.x + c3.width / 2, c3.y + c3.height / 2);
      if ((await counter()) !== String(1 + cols)) fail(`${label}: hovering popped a bubble`);
      // 3. Counter remembered after reopening the app
      await page.reload();
      await sheet.waitFor();
      await page.waitForFunction((v) => document.querySelector('.bw-odo').dataset.value === v, String(1 + cols));
      // 4. New sheet: fresh bubbles, counter kept
      if (opts.hasTouch) await page.locator('.bw-tools .bw-new').tap(); else await page.locator('.bw-tools .bw-new').click();
      if (await page.locator('.bw-bubble.popped').count()) fail(`${label}: New sheet kept popped bubbles`);
      if ((await counter()) !== String(1 + cols)) fail(`${label}: New sheet reset the counter`);
      // Pop everything by sliding: the last pop swaps in a fresh sheet at once, no question,
      // and the same finger keeps popping on the new sheet without lifting.
      const rows = Math.ceil(n / cols);
      const centre = (bx) => [bx.x + bx.width / 2, bx.y + bx.height / 2];
      for (let r = 0; r < rows - 1; r++) {
        const s0 = await box(r * cols), s1 = await box(r * cols + cols - 1);
        await page.mouse.move(...centre(s0));
        await page.mouse.down();
        await page.mouse.move(...centre(s1), { steps: 3 });
        await page.mouse.up();
      }
      if ((await page.locator('.bw-bubble:not(.popped)').count()) !== n - (rows - 1) * cols) fail(`${label}: row slides missed some bubbles`);
      const lastStart = centre(await box((rows - 1) * cols)), lastEnd = centre(await box(n - 1));
      await page.mouse.move(...lastStart);
      await page.mouse.down();
      await page.mouse.move(...lastEnd, { steps: 3 }); // pops the last bubbles: new sheet
      if ((await bubbles.count()) !== n) fail(`${label}: new sheet has a different size`);
      // At most the bubble right under the finger pops on the new sheet
      const freshPopped = await page.locator('.bw-bubble.popped').count();
      if (freshPopped > 1) fail(`${label}: new sheet came with ${freshPopped} popped bubbles`);
      if ((await counter()) !== String(1 + cols + n + freshPopped)) fail(`${label}: counter ${await counter()} after full sheet, wanted ${1 + cols + n + freshPopped}`);
      if (await page.locator('.bw-done').count()) fail(`${label}: still asks before a new sheet`);
      await page.mouse.move(...lastStart, { steps: 3 }); // same finger, still down, slides back
      await page.mouse.up();
      const onNew = await page.locator('.bw-bubble.popped').count();
      if (onNew < 2) fail(`${label}: sliding did not carry on popping the new sheet (${onNew})`);
      if ((await counter()) !== String(1 + cols + n + onNew)) fail(`${label}: counter wrong on new sheet`);
      await page.locator('.bw-tools .bw-new').click();
      if (await page.locator('.bw-bubble.popped').count()) fail(`${label}: New sheet button not fresh`);
      // Settings still rule: vibration off means pops don't buzz
      await page.evaluate(() => localStorage.setItem('fidget.settings.v1', JSON.stringify({ sound: true, vibration: false })));
      await buzzes();
      await bubbles.nth(0).click();
      if ((await buzzes()).length) fail(`${label}: pop buzzed with vibration off`);
      // F8 Reset counters: Cancel keeps the count, Reset sets it to 0 and it stays 0
      const before = await counter();
      await page.goto(`http://127.0.0.1:${PORT}/#/settings`);
      await page.locator('#settings').waitFor();
      if (await page.locator('#reset-confirm').isVisible()) fail(`${label}: reset question showing before asked`);
      await page.click('#reset-counters');
      if (!/can't be undone/.test(await page.locator('#reset-confirm').innerText())) fail(`${label}: no reset question`);
      await page.click('#reset-cancel');
      if (await page.locator('#reset-confirm').isVisible()) fail(`${label}: Cancel did not close the question`);
      const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('fidget.bubble-wrap.v1')).popped);
      if (String(await saved()) !== before) fail(`${label}: Cancel changed the count`);
      await page.click('#reset-counters');
      await page.click('#reset-yes');
      if ((await saved()) !== 0) fail(`${label}: Reset did not set the count to 0`);
      if (!/reset to 0/.test(await page.locator('#reset-done').innerText())) fail(`${label}: no reset message`);
      await page.goto(`http://127.0.0.1:${PORT}/#/m/bubble-wrap`);
      await sheet.waitFor();
      if ((await counter()) !== '0') fail(`${label}: Popped not 0 after reset`);
      // Back goes home
      await back.click();
      await page.locator('#home').waitFor();
      if (await page.locator('#module').isVisible()) fail(`${label}: bubble wrap still showing after Back`);
      if (process.argv.includes('--shots') && label === 'phone') {
        const dir = process.argv[process.argv.indexOf('--shots') + 1];
        await page.goto(`http://127.0.0.1:${PORT}/#/m/bubble-wrap`);
        await sheet.waitFor();
        for (const i of [3, 4, 10, 11, 12, 20]) await bubbles.nth(i).click();
        await page.waitForTimeout(400);
        await page.screenshot({ path: `${dir}/bubble-wrap.png` });
      }
      await ctx.close();
    }
    // Reduced motion: no transitions
    const rctx = await browser.newContext({ ...devices['Pixel 7'], reducedMotion: 'reduce' });
    const rp = await rctx.newPage();
    await rp.goto(`http://127.0.0.1:${PORT}/`);
    await rp.locator('[data-module="bubble-wrap"]').waitFor();
    const dur = await rp.evaluate(() => getComputedStyle(document.querySelector('.card')).transitionDuration);
    if (!/^0s/.test(dur)) fail(`reduced motion still animates (${dur})`);
    await rp.locator('[data-module="bubble-wrap"]').click();
    await rp.locator('.bw-bubble').first().click();
    const anim = await rp.evaluate(() => getComputedStyle(document.querySelector('.bw-bubble.popped')).animationName);
    if (anim !== 'none') fail(`reduced motion: pop still animates (${anim})`);
    if (await rp.locator('.bw-flash').count()) fail('reduced motion: pop still flashes');
    if (process.argv.includes('--shots')) {
      const dir = process.argv[process.argv.indexOf('--shots') + 1];
      for (const [name, hash] of [['home', '#/'], ['settings', '#/settings']]) {
        const sc = await browser.newContext({ ...devices['Pixel 7'] });
        const sp = await sc.newPage();
        await sp.goto(`http://127.0.0.1:${PORT}/${hash}`);
        await sp.waitForTimeout(50);
        if (name === 'settings') { for (let i = 0; i < 3; i++) await sp.click('#try-it'); await sp.waitForTimeout(600); }
        else await sp.locator('[data-module]').first().waitFor();
        await sp.screenshot({ path: `${dir}/${name}.png` });
        await sc.close();
      }
    }
    await rctx.close();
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
