// Screen check: opens the app in a phone-sized browser and walks the F1, F7, F2, F8, F9, F3, F10, F11 and F13 checks.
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
      // F8 addition: the module's own Reset, next to its counter, asks first
      const tap = (loc) => (opts.hasTouch ? loc.tap() : loc.click());
      for (const i of [0, 1, 2]) await tap(bubbles.nth(i));
      if ((await counter()) !== '3') fail(`${label}: counter not 3 before module reset`);
      const miniReset = page.locator('.bw-count').getByRole('button', { name: 'Reset Bubble wrap counter' });
      if (!(await miniReset.isVisible())) fail(`${label}: no Reset next to the Popped counter`);
      const tools = await page.evaluate(() => { const r = document.querySelector('.bw-tools').getBoundingClientRect(); return { h: r.height, side: document.documentElement.scrollWidth > innerWidth, out: document.querySelector('.bw-new').getBoundingClientRect().right > Math.min(r.right, innerWidth) + 1 }; });
      if (tools.h > 60 || tools.side || tools.out) fail(`${label}: counter row does not fit on one line ${JSON.stringify(tools)}`);
      const ask = page.locator('#module-body .confirm-float');
      if (await ask.isVisible()) fail(`${label}: module reset question showing before asked`);
      const frameBefore = await page.locator('.bw-frame').boundingBox();
      await buzzes();
      await tap(miniReset);
      if (!(await ask.isVisible()) || !/Bubble wrap.*can't be undone/.test(await ask.innerText())) fail(`${label}: no module reset question`);
      const frameAfter = await page.locator('.bw-frame').boundingBox();
      if (Math.abs(frameAfter.y - frameBefore.y) > 1) fail(`${label}: the sheet jumped when the question opened`);
      await tap(ask.getByRole('button', { name: 'Cancel' }));
      if (await ask.isVisible()) fail(`${label}: Cancel did not close the module question`);
      if ((await counter()) !== '3' || (await saved()) !== 3) fail(`${label}: Cancel changed the module count`);
      await tap(miniReset);
      await tap(ask.getByRole('button', { name: 'Reset' }));
      if (await ask.isVisible()) fail(`${label}: module question still open after Reset`);
      if ((await counter()) !== '0' || (await saved()) !== 0) fail(`${label}: module Reset did not set Popped to 0`);
      if ((await page.locator('.bw-bubble.popped').count()) !== 3) fail(`${label}: module Reset changed the sheet`);
      await page.reload();
      await sheet.waitFor();
      if ((await counter()) !== '0') fail(`${label}: Popped not 0 after module reset and reopening`);
      await tap(bubbles.nth(5));
      if ((await counter()) !== '1') fail(`${label}: counting did not restart after module reset`);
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
    // F9 Theme and colour, phone size (and computer with --all)
    for (const [label, opts] of sizes) {
      const ctx = await browser.newContext(opts);
      const page = await ctx.newPage();
      page.on('pageerror', (e) => errors.push(`${label} F9: ${e.message}`));
      page.on('console', (m) => { if (m.type() === 'error') errors.push(`${label} F9: ${m.text()}`); });
      await page.goto(`http://127.0.0.1:${PORT}/#/settings`);
      await page.locator('#settings').waitFor();
      const themeBtns = page.locator('[data-theme-pick]');
      const dots = page.locator('[data-accent-pick]');
      if ((await themeBtns.count()) !== 4 || (await dots.count()) !== 8) fail(`${label}: Settings should show 4 themes and 8 colours`);
      if ((await page.locator('[data-theme-pick="dark"]').getAttribute('aria-pressed')) !== 'true') fail(`${label}: Dark is not picked at first`);
      // Contrast of text on every theme (4.5 is the usual "easy to read" level)
      const contrast = (pairs) => page.evaluate((pairs) => {
        const cs = getComputedStyle(document.documentElement);
        const hex = (v) => { let h = cs.getPropertyValue(v).trim().replace('#', ''); if (h.length === 3) h = [...h].map((c) => c + c).join(''); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255); };
        const lum = (v) => { const [r, g, b] = hex(v).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
        return pairs.map(([a, b]) => { const x = lum(a), y = lum(b); return [a, b, (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)]; });
      }, pairs);
      const themePairs = [['--ink-light', '--bench-1'], ['--ink-light', '--bench-2'], ['--muted-light', '--bench-1'], ['--muted-light', '--bench-2'],
        ['--ink-light', '--panel-1'], ['--ink-light', '--panel-2'], ['--muted-light', '--panel-1'], ['--muted-light', '--panel-2'],
        ['--btn-ink', '--btn-1'], ['--btn-ink', '--btn-2']];
      const bars = new Set();
      for (const theme of ['light', 'teal', 'midnight', 'dark']) {
        await page.click(`[data-theme-pick="${theme}"]`);
        if ((await page.evaluate(() => document.documentElement.dataset.theme)) !== theme) fail(`${label}: theme ${theme} not put on`);
        if ((await page.locator(`[data-theme-pick="${theme}"]`).getAttribute('aria-pressed')) !== 'true') fail(`${label}: ${theme} not marked as picked`);
        for (const [a, b, r] of await contrast(themePairs)) if (r < 4.5) fail(`${label}: ${theme} theme: ${a} on ${b} hard to read (${r.toFixed(2)})`);
        bars.add(await page.locator('meta[name="theme-color"]').getAttribute('content'));
        for (const hash of ['#/', '#/m/bubble-wrap', '#/settings']) {
          await page.goto(`http://127.0.0.1:${PORT}/${hash}`);
          await page.locator(hash === '#/' ? '[data-module]' : hash === '#/settings' ? '#settings' : '.bw-sheet').first().waitFor();
          if ((await page.evaluate(() => document.documentElement.dataset.theme)) !== theme) fail(`${label}: ${theme} theme missing on ${hash}`);
          if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)) fail(`${label}: ${theme} ${hash} scrolls sideways`);
        }
      }
      if (bars.size !== 4) fail(`${label}: phone top bar colour does not follow the theme`);
      // Each colour changes buttons, switches and bubbles straight away, with readable button text
      const looks = new Set();
      for (const accent of ['blue', 'green', 'yellow', 'orange', 'red', 'pink', 'purple', 'teal']) {
        await page.click(`[data-accent-pick="${accent}"]`);
        if ((await page.evaluate(() => document.documentElement.dataset.accent)) !== accent) fail(`${label}: colour ${accent} not put on`);
        for (const [a, b, r] of await contrast([['--accent-ink', '--accent-1'], ['--accent-ink', '--accent-2']])) if (r < 4.5) fail(`${label}: ${accent}: ${a} on ${b} hard to read (${r.toFixed(2)})`);
        const look = await page.evaluate(() => [getComputedStyle(document.querySelector('#try-it')).backgroundImage,
          getComputedStyle(document.querySelector('#set-sound')).backgroundImage].join('|'));
        looks.add(look);
      }
      if (looks.size !== 8) fail(`${label}: not every colour changes the buttons and switches (${looks.size} looks)`);
      // Remembered after reopening, and bubbles take the colour
      await page.click('[data-theme-pick="midnight"]');
      await page.click('[data-accent-pick="pink"]');
      await page.goto(`http://127.0.0.1:${PORT}/#/m/bubble-wrap`);
      await page.reload();
      await page.locator('.bw-sheet').waitFor();
      const kept = await page.evaluate(() => [document.documentElement.dataset.theme, document.documentElement.dataset.accent].join(','));
      if (kept !== 'midnight,pink') fail(`${label}: choices not remembered (${kept})`);
      const bubble = await page.evaluate(() => getComputedStyle(document.querySelector('.bw-bubble')).backgroundImage);
      if (!/220, 115, 165/.test(bubble)) fail(`${label}: bubbles do not take the pink colour`);
      if (process.argv.includes('--shots') && label === 'phone') {
        const dir = process.argv[process.argv.indexOf('--shots') + 1];
        for (const [theme, accent] of [['light', 'blue'], ['teal', 'orange'], ['midnight', 'pink'], ['dark', 'yellow']]) {
          await page.evaluate(([t, a]) => localStorage.setItem('fidget.settings.v1', JSON.stringify({ sound: true, vibration: true, theme: t, accent: a })), [theme, accent]);
          for (const hash of ['#/', '#/settings', '#/m/bubble-wrap']) {
            await page.goto(`http://127.0.0.1:${PORT}/${hash}`);
            await page.reload();
            await page.waitForTimeout(300);
            if (hash === '#/m/bubble-wrap') for (const i of [3, 4, 10]) await page.locator('.bw-bubble').nth(i).click();
            await page.waitForTimeout(300);
            await page.screenshot({ path: `${dir}/${theme}-${hash.replace(/\W/g, '') || 'home'}.png`, fullPage: hash === '#/settings' });
          }
        }
      }
      await ctx.close();
    }
    // Bug 2026-12-02: when the bubble wrap's own style file arrives late (slow phone or network),
    // the sheet was laid out too small (only a few rows in the middle). It must still fill the frame.
    {
      const sc = await browser.newContext({ ...devices['Pixel 7'] });
      await sc.route('**/bubble-wrap.css', async (r) => { await new Promise((ok) => setTimeout(ok, 400)); await r.continue(); });
      const sp = await sc.newPage();
      await sp.goto(`http://127.0.0.1:${PORT}/#/m/bubble-wrap`);
      await sp.locator('.bw-sheet').waitFor();
      await sp.waitForFunction(() => getComputedStyle(document.querySelector('.bw-frame')).flexGrow === '1');
      await sp.waitForTimeout(100);
      const fill = await sp.evaluate(() => {
        const f = document.querySelector('.bw-frame').getBoundingClientRect(), s = document.querySelector('.bw-sheet').getBoundingClientRect();
        return s.height / f.height;
      });
      if (fill < 0.8) fail(`slow style file: sheet only fills ${Math.round(fill * 100)}% of the frame`);
      await sc.close();
    }
    // Bug 2026-12-02 (review): turning the phone after a pop left the old-size sheet spilling off the screen.
    // The sheet must shrink to fit, the page must not scroll, and a tap must still pop the bubble under it.
    {
      const sc = await browser.newContext({ ...devices['Pixel 7'] });
      const sp = await sc.newPage();
      await sp.goto(`http://127.0.0.1:${PORT}/#/m/bubble-wrap`);
      await sp.locator('.bw-sheet').waitFor();
      await sp.locator('.bw-bubble').nth(0).tap();
      const vp = sp.viewportSize();
      await sp.setViewportSize({ width: vp.height, height: vp.width });
      await sp.waitForTimeout(500);
      const fit = await sp.evaluate(() => {
        const f = document.querySelector('.bw-frame').getBoundingClientRect(), s = document.querySelector('.bw-sheet').getBoundingClientRect();
        return { inside: s.top >= f.top - 1 && s.bottom <= f.bottom + 1 && s.left >= f.left - 1 && s.right <= f.right + 1,
          scrolls: document.documentElement.scrollHeight > innerHeight + 1 || document.documentElement.scrollWidth > innerWidth };
      });
      if (!fit.inside || fit.scrolls) fail(`turned phone: sheet does not fit the screen ${JSON.stringify(fit)}`);
      if ((await sp.locator('.bw-bubble.popped').count()) !== 1) fail('turned phone: popped bubble lost');
      const target = sp.locator('.bw-bubble').nth(7);
      await target.tap();
      if (!(await target.evaluate((el) => el.classList.contains('popped')))) fail('turned phone: tapping a bubble pops a different one');
      await sc.close();
    }
    // Bug 2026-12-02 (review): an odd saved filter showed an empty home screen.
    {
      const sc = await browser.newContext({ ...devices['Pixel 7'] });
      await sc.addInitScript(() => { try { localStorage.setItem('fidget.filter.v1', 'xyz'); } catch {} });
      const sp = await sc.newPage();
      await sp.goto(`http://127.0.0.1:${PORT}/`);
      await sp.locator('#module-grid').waitFor();
      if (!(await sp.locator('[data-module="bubble-wrap"]').count())) fail('odd saved filter: home screen shows no modules');
      if ((await sp.locator('[data-filter="all"]').getAttribute('aria-pressed')) !== 'true') fail('odd saved filter: All not selected');
      await sc.close();
    }
    // F3 Fidget spinner, phone size (and computer with --all)
    for (const [label, opts] of sizes) {
      const ctx = await browser.newContext(opts);
      await ctx.addInitScript(() => { window.__buzz = []; navigator.vibrate = (p) => { window.__buzz.push(p); return true; }; });
      const page = await ctx.newPage();
      const buzzes = () => page.evaluate(() => window.__buzz.splice(0));
      page.on('pageerror', (e) => errors.push(`${label} F3: ${e.message}`));
      page.on('console', (m) => { if (m.type() === 'error') errors.push(`${label} F3: ${m.text()}`); });
      await page.goto(`http://127.0.0.1:${PORT}/`);
      const card = page.locator('[data-module="spinner"]');
      await card.waitFor();
      if (!/Fidget spinner/.test(await card.innerText()) || !/Calm/.test(await card.innerText())) fail(`${label}: no Calm Fidget spinner card`);
      if ((await card.locator('svg.pv-spinner').count()) !== 1) fail(`${label}: spinner picture missing on its card`);
      await card.click();
      const stage = page.locator('.sp-stage');
      await stage.waitFor();
      const rpm = async () => Number(await page.locator('.sp-rpm').innerText());
      const turns = async () => Number(await page.locator('.sp-odo').getAttribute('aria-label'));
      const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('fidget.spinner.v1') ?? '{"turns":0}').turns);
      const centre = async () => { const r = await page.locator('.sp-spinner').boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2, r.width / 2]; };
      // Drag around the top of the spinner, left to right (clockwise). ms: pause between finger moves.
      // arc: how far round the finger goes (a hard flick sweeps half a turn quickly).
      const flick = async (ms, steps = 6, arc = 0.5) => {
        const [x, y, r] = await centre();
        await page.mouse.move(x - r * 0.7, y - r * 0.7);
        await page.mouse.down();
        for (let i = 1; i <= steps; i++) {
          const a = -Math.PI * 0.75 + (i / steps) * Math.PI * arc;
          await page.mouse.move(x + Math.cos(a) * r, y + Math.sin(a) * r);
          if (ms) await page.waitForTimeout(ms);
        }
        await page.mouse.up();
      };
      const lay = await page.evaluate(() => {
        const st = document.querySelector('.sp-stage').getBoundingClientRect(), sp = document.querySelector('.sp-spinner').getBoundingClientRect();
        return { inside: sp.top >= st.top - 1 && sp.bottom <= st.bottom + 1 && sp.left >= st.left - 1 && sp.right <= st.right + 1,
          big: sp.width >= Math.min(st.width * 0.8, st.height * 0.8, 500), side: document.documentElement.scrollWidth > innerWidth,
          tools: document.querySelector('.sp-tools').getBoundingClientRect().height };
      });
      if (!lay.inside || !lay.big || lay.side || lay.tools > 70) fail(`${label}: spinner screen layout ${JSON.stringify(lay)}`);
      if ((await rpm()) !== 0 || (await turns()) !== 0) fail(`${label}: spinner not still at 0 when opened`);
      // 1. A hard flick spins fast; it keeps going on its own and slows down
      await flick(0, 5, 1);
      await page.waitForTimeout(300);
      const fast = await rpm();
      if (fast < 300) fail(`${label}: hard flick only reached ${fast} per minute`);
      await page.waitForTimeout(1500);
      const later = await rpm();
      if (!(later > 0 && later < fast)) fail(`${label}: spinner did not coast and slow down (${fast} then ${later})`);
      if ((await turns()) < 5) fail(`${label}: Turns did not count up (${await turns()})`);
      const blur = await page.evaluate(() => Number(getComputedStyle(document.querySelector('.sp-blur')).opacity));
      if (!(blur > 0)) fail(`${label}: no speed blur while fast`);
      // Fast: no nonstop buzzing
      await buzzes();
      await page.waitForTimeout(500);
      if ((await buzzes()).length) fail(`${label}: phone buzzes while the spinner is fast`);
      // Press and hold brakes it to a stop
      const [cx, cy, cr] = await centre();
      await page.mouse.move(cx + cr * 0.6, cy);
      await page.mouse.down();
      await page.waitForTimeout(2500);
      const held = await rpm();
      await page.mouse.up();
      if (held !== 0) fail(`${label}: pressing and holding did not stop it (${held} per minute)`);
      await page.waitForTimeout(400);
      if ((await rpm()) !== 0) fail(`${label}: spinner started again after a still finger let go`);
      const counted = await turns();
      if ((await saved()) !== counted) fail(`${label}: Turns not saved (${await saved()} saved, ${counted} shown)`);
      // 2. A gentle flick spins slower than a hard one
      await flick(60, 8);
      await page.waitForTimeout(800);
      const slow = await rpm();
      if (!(slow > 0 && slow < fast / 2)) fail(`${label}: gentle flick not slower (${slow} vs ${fast})`);
      // Turning slowly (a push from the keyboard is always the same speed): light ticks you can feel
      await stage.focus();
      await page.keyboard.press('Escape');
      await buzzes();
      await page.keyboard.press(' ');
      await page.waitForTimeout(1000);
      if (!(await buzzes()).includes(8)) fail(`${label}: no light ticks while turning slowly (${await rpm()} per minute)`);
      // Keyboard: Space gives it a push, Escape stops it
      await stage.focus();
      await page.keyboard.press('Escape');
      await page.keyboard.press(' ');
      await page.waitForTimeout(300);
      if ((await rpm()) < 30) fail(`${label}: Space did not spin it`);
      await page.keyboard.press('Escape');
      await page.waitForTimeout(300);
      if ((await rpm()) !== 0) fail(`${label}: Escape did not stop it`);
      // 3. Remembered after reopening; its own Reset asks first and sets 0
      const kept = await turns();
      await page.reload();
      await stage.waitFor();
      if ((await turns()) !== kept || kept === 0) fail(`${label}: Turns not remembered after reopening (${await turns()} vs ${kept})`);
      const miniReset = page.locator('.sp-count').getByRole('button', { name: 'Reset Fidget spinner counter' });
      await miniReset.click();
      const ask = page.locator('#module-body .confirm-float');
      if (!/Fidget spinner.*can't be undone/.test(await ask.innerText())) fail(`${label}: no spinner reset question`);
      await ask.getByRole('button', { name: 'Reset' }).click();
      if ((await turns()) !== 0 || (await saved()) !== 0) fail(`${label}: spinner Reset did not set Turns to 0`);
      // Settings: vibration off means no ticks; Reset counters clears Turns too
      await stage.focus();
      await page.keyboard.press(' ');
      await page.waitForTimeout(1500);
      await page.keyboard.press('Escape');
      await page.waitForTimeout(300);
      if ((await saved()) < 1) fail(`${label}: Turns not saved before Settings reset`);
      await page.goto(`http://127.0.0.1:${PORT}/#/settings`);
      await page.locator('#settings').waitFor();
      await page.click('#reset-counters');
      await page.click('#reset-yes');
      if ((await saved()) !== 0) fail(`${label}: Settings Reset counters did not reset the spinner`);
      await page.evaluate(() => localStorage.setItem('fidget.settings.v1', JSON.stringify({ sound: false, vibration: false, theme: 'dark', accent: 'yellow' })));
      await page.goto(`http://127.0.0.1:${PORT}/#/m/spinner`);
      await page.reload();
      await stage.waitFor();
      if ((await turns()) !== 0) fail(`${label}: Turns not 0 after Settings reset`);
      await stage.focus();
      await buzzes();
      await page.keyboard.press(' ');
      await page.waitForTimeout(1000);
      const offBuzz = (await buzzes()).filter((p) => p === 8);
      if (offBuzz.length) fail(`${label}: spinner ticks with vibration off`);
      // 4. Arms use the accent colour
      const arm = await page.evaluate(() => getComputedStyle(document.querySelector('.sp-rotor stop')).stopColor);
      const want = await page.evaluate(() => { const d = document.createElement('div'); d.style.color = getComputedStyle(document.documentElement).getPropertyValue('--accent-2'); document.body.append(d); const c = getComputedStyle(d).color; d.remove(); return c; });
      if (arm !== want) fail(`${label}: spinner arms not in the accent colour (${arm} vs ${want})`);
      // F10 Shapes: the Shape panel picks 3 shapes and 2 to 6 arms, straight away, remembered
      const shapeBtn = page.locator('.sp-shape-btn');
      const panel = page.locator('.sp-panel');
      if (!(await shapeBtn.isVisible()) || (await panel.isVisible())) fail(`${label}: Shape button missing or panel open at first`);
      if ((await page.evaluate(() => [document.querySelector('.sp-stage').dataset.shape, document.querySelector('.sp-stage').dataset.arms].join())) !== 'classic,3') fail(`${label}: spinner does not start as Classic with 3 arms`);
      await shapeBtn.click();
      if (!(await panel.isVisible())) fail(`${label}: Shape did not open the panel`);
      const pfit = await page.evaluate(() => { const r = document.querySelector('.sp-panel').getBoundingClientRect(); return { bottom: r.bottom <= innerHeight + 1, top: r.top >= 0, side: document.documentElement.scrollWidth > innerWidth, shapeBtn: document.querySelector('.sp-shape-btn').getBoundingClientRect().bottom < r.top }; });
      if (!pfit.bottom || !pfit.top || pfit.side || !pfit.shapeBtn) fail(`${label}: Shape panel does not fit ${JSON.stringify(pfit)}`);
      for (const shape of ['classic', 'blade', 'disc']) {
        await panel.locator(`[data-shape="${shape}"]`).click();
        for (const n of [2, 3, 4, 5, 6]) {
          await panel.locator(`[data-arms="${n}"]`).click();
          const got = await page.evaluate(() => { const st = document.querySelector('.sp-stage'); const sv = document.querySelector('.sp-rotor svg'); const b = sv.getBBox(); return { look: `${st.dataset.shape},${st.dataset.arms}`, inside: b.x >= -160 && b.y >= -160 && b.x + b.width <= 160 && b.y + b.height <= 160 }; });
          if (got.look !== `${shape},${n}` || !got.inside) fail(`${label}: ${shape} with ${n} arms not shown right ${JSON.stringify(got)}`);
          if ((await panel.locator('[aria-pressed="true"]').count()) !== 4) fail(`${label}: picked shape, arms, colour and finish not marked (one each)`);
        }
      }
      await panel.locator('[data-shape="disc"]').click();
      await panel.locator('[data-arms="5"]').click();
      await panel.getByRole('button', { name: 'Done' }).click();
      if (await panel.isVisible()) fail(`${label}: Done did not close the Shape panel`);
      // Changing while it spins swaps the shape without stopping it
      await stage.focus();
      await page.keyboard.press(' ');
      await page.keyboard.press(' ');
      await shapeBtn.click();
      await panel.locator('[data-shape="blade"]').click();
      await panel.locator('[data-arms="6"]').click();
      await page.waitForTimeout(300);
      if ((await rpm()) < 60) fail(`${label}: changing shape stopped the spinner (${await rpm()} per minute)`);
      // Touching the tray (the part the panel doesn't cover) puts the panel away
      const tray = await stage.boundingBox();
      await page.mouse.click(tray.x + 30, tray.y + 30);
      if (await panel.isVisible()) fail(`${label}: touching the spinner did not close the Shape panel`);
      await page.reload();
      await stage.waitFor();
      if ((await page.evaluate(() => [document.querySelector('.sp-stage').dataset.shape, document.querySelector('.sp-stage').dataset.arms].join())) !== 'blade,6') fail(`${label}: shape and arms not remembered`);
      // F11 Colours and finishes: 11 colours, 4 finishes, straight away, remembered; blur takes the colour
      if ((await shapeBtn.innerText()).trim() !== 'Style') fail(`${label}: panel button not renamed Style`);
      await shapeBtn.click();
      if ((await panel.locator('[data-colour]').count()) !== 11 || (await panel.locator('[data-finish]').count()) !== 4) fail(`${label}: Style panel should show 11 colours and 4 finishes`);
      const colourOf = () => page.evaluate(() => {
        const toRgb = (v) => { const d = document.createElement('i'); d.style.color = v; document.body.append(d); const c = getComputedStyle(d).color; d.remove(); return c; };
        const sv = document.querySelector('.sp-rotor svg');
        return { arm: getComputedStyle(sv.querySelector('stop')).stopColor, accent: toRgb(getComputedStyle(document.documentElement).getPropertyValue('--accent-2')),
          colour: sv.dataset.spColour, finish: sv.dataset.spFinish, blur: getComputedStyle(document.querySelector('.sp-blur')).backgroundImage };
      });
      const lights = { teal: 'rgb(68, 120, 110)', blue: 'rgb(70, 115, 179)', yellow: 'rgb(235, 197, 77)', black: 'rgb(72, 72, 78)', silver: 'rgb(227, 230, 234)' };
      for (const [colour, rgbLight] of Object.entries(lights)) {
        await panel.locator(`[data-colour="${colour}"]`).click();
        const c = await colourOf();
        if (c.colour !== colour || c.arm !== rgbLight) fail(`${label}: colour ${colour} not on the spinner ${JSON.stringify(c)}`);
      }
      await panel.locator('[data-colour="silver"]').click();
      if (!/200, 205, 212/.test((await colourOf()).blur)) fail(`${label}: speed blur does not take the spinner's colour`);
      await panel.locator('[data-colour="match"]').click();
      const m = await colourOf();
      if (m.arm !== m.accent) fail(`${label}: Match app does not use the accent colour ${JSON.stringify(m)}`);
      for (const finish of ['matte', 'metal', 'rainbow', 'glossy']) {
        await panel.locator(`[data-finish="${finish}"]`).click();
        if ((await colourOf()).finish !== finish) fail(`${label}: finish ${finish} not on the spinner`);
      }
      const pfit2 = await page.evaluate(() => { const r = document.querySelector('.sp-panel').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight + 1 && document.documentElement.scrollWidth <= innerWidth; });
      if (!pfit2) fail(`${label}: Style panel does not fit with colours and finishes`);
      // Changing colour while it spins keeps it spinning; the choice is remembered
      await panel.getByRole('button', { name: 'Done' }).scrollIntoViewIfNeeded();
      await panel.getByRole('button', { name: 'Done' }).click();
      await stage.focus();
      await page.keyboard.press(' ');
      await page.keyboard.press(' ');
      await shapeBtn.click();
      await panel.locator('[data-colour="purple"]').click();
      await panel.locator('[data-finish="rainbow"]').click();
      await page.waitForTimeout(300);
      if ((await rpm()) < 60) fail(`${label}: changing colour stopped the spinner`);
      await page.reload();
      await stage.waitFor();
      const kept2 = await colourOf();
      if (kept2.colour !== 'purple' || kept2.finish !== 'rainbow') fail(`${label}: colour and finish not remembered ${JSON.stringify(kept2)}`);
      // F13 Motion: off at first; on, a twist of the phone spins it, tilting keeps it going; off again, nothing
      await stage.focus();
      await page.keyboard.press('Escape');
      const motionBtn = panel.locator('.sp-motion');
      const phoneMoves = (alpha, accel = 0) => page.evaluate(([a, g]) => dispatchEvent(new DeviceMotionEvent('devicemotion',
        { rotationRate: { alpha: a, beta: 0, gamma: 0 }, acceleration: { x: g, y: 0, z: 0 }, interval: 16 })), [alpha, accel]);
      const phoneTilts = (gamma) => page.evaluate((g) => dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: 0, beta: 20, gamma: g })), gamma);
      await shapeBtn.click();
      if ((await motionBtn.getAttribute('aria-pressed')) !== 'false') fail(`${label}: Motion not off at first`);
      await phoneMoves(-900);
      await page.waitForTimeout(300);
      if ((await rpm()) !== 0) fail(`${label}: moving the phone spun it with Motion off`);
      await motionBtn.click();
      // Switching on may first ask the browser for permission, so give it a moment
      await page.waitForFunction(() => document.querySelector('.sp-motion').getAttribute('aria-pressed') === 'true', null, { timeout: 2000 }).catch(() => {});
      if ((await motionBtn.getAttribute('aria-pressed')) !== 'true' || !/On/.test(await motionBtn.innerText())) fail(`${label}: Motion did not switch on`);
      await panel.getByRole('button', { name: 'Done' }).click();
      await phoneMoves(-250);
      await page.waitForTimeout(300);
      const slowTwist = await rpm();
      await stage.focus(); await page.keyboard.press('Escape');
      await phoneMoves(-1400);
      await page.waitForTimeout(300);
      const fastTwist = await rpm();
      if (!(slowTwist > 0 && fastTwist > slowTwist * 2)) fail(`${label}: twist speed not set by how fast you twist (${slowTwist} then ${fastTwist})`);
      await stage.focus(); await page.keyboard.press('Escape');
      await phoneMoves(0, 25);
      await page.waitForTimeout(300);
      if ((await rpm()) <= 0) fail(`${label}: shaking the phone did not spin it`);
      await stage.focus(); await page.keyboard.press('Escape');
      await phoneTilts(40);
      await page.waitForTimeout(2500);
      const tilted = await rpm();
      if (tilted <= 0) fail(`${label}: holding the phone tilted did not turn it`);
      await phoneTilts(0);
      await page.reload();
      await stage.waitFor();
      if ((await page.evaluate(() => document.querySelector('.sp-stage').dataset.motion)) !== 'true') fail(`${label}: Motion choice not remembered`);
      await shapeBtn.click();
      await motionBtn.click();
      await page.waitForFunction(() => document.querySelector('.sp-motion').getAttribute('aria-pressed') === 'false', null, { timeout: 2000 }).catch(() => {});
      await panel.getByRole('button', { name: 'Done' }).click();
      await phoneMoves(-1400);
      await phoneTilts(40);
      await page.waitForTimeout(500);
      if ((await rpm()) !== 0) fail(`${label}: phone still moves the spinner after Motion was switched off`);
      if (process.argv.includes('--shots') && label === 'phone') {
        const dir = process.argv[process.argv.indexOf('--shots') + 1];
        await shapeBtn.click();
        await panel.locator('[data-shape="classic"]').click();
        await panel.locator('[data-arms="5"]').click();
        await page.screenshot({ path: `${dir}/spinner-panel.png` });
        await panel.getByRole('button', { name: 'Done' }).click();
        for (const [shape, n, colour, finish] of [['blade', 3, 'red', 'metal'], ['disc', 4, 'black', 'rainbow'], ['classic', 6, 'silver', 'metal'], ['classic', 3, 'blue', 'matte']]) {
          await page.evaluate((l) => localStorage.setItem('fidget.spinner.look.v1', JSON.stringify(l)), { shape, arms: n, colour, finish });
          await page.reload();
          await stage.waitFor();
          await page.screenshot({ path: `${dir}/spinner-${shape}-${n}-${colour}-${finish}.png` });
        }
      }
      // Turning the phone: the spinner still fits
      if (label === 'phone') {
        const vp = page.viewportSize();
        await page.setViewportSize({ width: vp.height, height: vp.width });
        await page.waitForTimeout(300);
        const turned = await page.evaluate(() => {
          const st = document.querySelector('.sp-stage').getBoundingClientRect(), sp = document.querySelector('.sp-spinner').getBoundingClientRect();
          return { inside: sp.top >= st.top - 1 && sp.bottom <= st.bottom + 1 && sp.left >= st.left - 1 && sp.right <= st.right + 1, h: sp.height };
        });
        if (!turned.inside || turned.h < 120) fail(`${label}: turned phone: spinner does not fit ${JSON.stringify(turned)}`);
        await page.setViewportSize(vp);
      }
      if (process.argv.includes('--shots') && label === 'phone') {
        const dir = process.argv[process.argv.indexOf('--shots') + 1];
        for (const [theme, accent] of [['dark', 'teal'], ['light', 'blue'], ['midnight', 'pink'], ['teal', 'orange']]) {
          await page.evaluate(([t, a]) => localStorage.setItem('fidget.settings.v1', JSON.stringify({ sound: false, vibration: true, theme: t, accent: a })), [theme, accent]);
          await page.reload();
          await stage.waitFor();
          await page.waitForTimeout(200);
          await page.screenshot({ path: `${dir}/spinner-${theme}.png` });
        }
        await flick(0, 5, 1);
        await page.waitForTimeout(200);
        await page.screenshot({ path: `${dir}/spinner-fast.png` });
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
