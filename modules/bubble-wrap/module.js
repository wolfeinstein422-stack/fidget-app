import { registerModule } from '../../js/registry.js';
import { playPop, playClick, buzz } from '../../js/feedback.js';
import { createOdometer } from '../../js/odometer.js';
import { addResetButton } from '../../js/reset-button.js';
import { loadCount, saveCount, layoutFor, bubblePos, bubbleAt, pointsBetween, createSheet, tearSvg } from './sheet.js';

// This module's own look (glossy bubbles, popped wrinkles).
// cssReady: the sheet's size depends on this file, so the sheet is laid out again once it arrives.
let cssLoaded = true;
let cssReady = Promise.resolve();
if (typeof document !== 'undefined') {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = new URL('./bubble-wrap.css', import.meta.url).href;
  cssLoaded = false;
  cssReady = new Promise((done) => { link.onload = done; link.onerror = done; }).then(() => { cssLoaded = true; });
  document.head.append(link);
}

function open({ body }) {
  body.innerHTML = `
    <div class="bw-tools">
      <span class="bw-count"><span class="bw-ctr"><small>Popped</small> <span class="bw-odo"></span></span></span>
      <button class="bw-new press" type="button">New sheet</button>
    </div>
    <div class="bw-frame">
      <div class="bw-sheet" role="group" aria-label="Sheet of bubbles"></div>
    </div>`;
  const frame = body.querySelector('.bw-frame');
  const sheetEl = body.querySelector('.bw-sheet');
  const odo = createOdometer(body.querySelector('.bw-odo'), 6);
  let total = loadCount();
  odo.set(total);
  addResetButton(body.querySelector('.bw-count'), {
    host: body, name: 'Bubble wrap',
    onReset: () => { total = 0; saveCount(0); odo.set(0); },
  });

  let layout = null;
  let sheet = null;
  let bubbles = [];
  let scale = 1; // below 1 when a started sheet is shrunk to fit after the phone turns

  function build() {
    const { width, height } = frame.getBoundingClientRect();
    layout = layoutFor(width - 16, height - 16); // 8px plastic edge all round
    sheet = createSheet(layout.count);
    sheetEl.style.width = `${layout.cols * layout.size + layout.size / 2}px`;
    sheetEl.style.height = `${(layout.rows - 1) * layout.size * 0.88 + layout.size}px`;
    sheetEl.style.setProperty('--bw-size', `${layout.size}px`);
    scale = 1;
    sheetEl.style.transform = '';
    sheetEl.style.margin = '';
    bubbles = [];
    const frag = document.createDocumentFragment();
    for (let i = 0; i < layout.count; i++) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'bw-bubble';
      b.tabIndex = -1;
      b.setAttribute('aria-label', 'Bubble');
      const p = bubblePos(i, layout);
      b.style.left = `${p.x}px`;
      b.style.top = `${p.y}px`;
      b.dataset.i = String(i);
      frag.append(b);
      bubbles.push(b);
    }
    if (bubbles[0]) bubbles[0].tabIndex = 0; // keyboard: Tab to the sheet, arrows to move
    sheetEl.replaceChildren(frag);
  }

  function pop(i) {
    if (!sheet.pop(i)) return;
    const b = bubbles[i];
    b.classList.add('popped');
    b.setAttribute('aria-label', 'Popped bubble');
    b.insertAdjacentHTML('beforeend', tearSvg().markup); // torn open, at a random angle
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const flash = document.createElement('span');
      flash.className = 'bw-flash';
      flash.addEventListener('animationend', () => flash.remove());
      b.append(flash);
    }
    playPop(0.85 + Math.random() * 0.3);
    buzz('tap');
    total += 1;
    saveCount(total);
    odo.set(total);
    if (sheet.done) freshSheet();
  }

  // Every bubble popped: swap in a new sheet straight away. A finger that is still
  // sliding keeps popping on the new sheet, because it is the same sheet area.
  function freshSheet() {
    const hadFocus = sheetEl.contains(document.activeElement);
    buzz('doubleTap');
    build();
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      sheetEl.classList.remove('bw-fresh');
      void sheetEl.offsetWidth; // restart the slide-in
      sheetEl.classList.add('bw-fresh');
    }
    if (hadFocus) bubbles[0].focus();
  }

  // Shrink a started sheet to fit its frame (keeps its popped bubbles). The negative margin
  // makes the shrunk sheet take up only its shrunk size, so nothing spills off the screen.
  function fit() {
    const w = sheetEl.offsetWidth, h = sheetEl.offsetHeight;
    scale = Math.min(1, (frame.clientWidth - 16) / w, (frame.clientHeight - 16) / h);
    sheetEl.style.transform = scale < 1 ? `scale(${scale})` : '';
    sheetEl.style.margin = scale < 1 ? `${(-h * (1 - scale)) / 2}px ${(-w * (1 - scale)) / 2}px` : '';
  }

  function local(e) {
    const r = sheetEl.getBoundingClientRect();
    return { x: (e.clientX - r.left) / scale, y: (e.clientY - r.top) / scale };
  }
  function popAt(pt) { const i = bubbleAt(pt.x, pt.y, layout); if (i >= 0) pop(i); }

  // Touch and mouse: press pops one bubble, sliding pops every bubble on the way.
  const fingers = new Map();
  sheetEl.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return;
    e.preventDefault();
    try { sheetEl.setPointerCapture(e.pointerId); } catch { /* fine without */ }
    const pt = local(e);
    fingers.set(e.pointerId, pt);
    popAt(pt);
  });
  sheetEl.addEventListener('pointermove', (e) => {
    const last = fingers.get(e.pointerId);
    if (!last) return;
    const pt = local(e);
    for (const p of pointsBetween(last, pt, layout.size / 4)) popAt(p);
    fingers.set(e.pointerId, pt);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    sheetEl.addEventListener(type, (e) => fingers.delete(e.pointerId));
  }

  // Keyboard: Enter or Space pops, arrow keys move between bubbles.
  sheetEl.addEventListener('click', (e) => {
    if (e.detail !== 0) return; // real taps and clicks were handled by pointerdown
    const b = e.target.closest('.bw-bubble');
    if (b) pop(Number(b.dataset.i));
  });
  sheetEl.addEventListener('keydown', (e) => {
    const moves = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -layout.cols, ArrowDown: layout.cols };
    if (!(e.key in moves)) return;
    const from = Number(document.activeElement?.dataset?.i ?? 0);
    const to = Math.min(layout.count - 1, Math.max(0, from + moves[e.key]));
    e.preventDefault();
    bubbles[from].tabIndex = -1;
    bubbles[to].tabIndex = 0;
    bubbles[to].focus();
  });

  body.querySelectorAll('.bw-new').forEach((btn) => btn.addEventListener('click', () => {
    playClick(0.7);
    buzz('thud');
    build();
  }));

  // Turning the phone: rebuild a sheet that hasn't been touched yet; shrink a started one to fit.
  let resizeTimer = 0;
  const onResize = () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { if (sheet.left === sheet.count) build(); else fit(); }, 200);
  };
  window.addEventListener('resize', onResize);

  build();
  let closed = false;
  // Style file still on its way (slow phone or network): lay out again when it arrives,
  // as long as nothing has been popped on this sheet yet.
  if (!cssLoaded) cssReady.then(() => { if (!closed && sheet.left === sheet.count) build(); });
  return () => { closed = true; clearTimeout(resizeTimer); window.removeEventListener('resize', onResize); };
}

registerModule({
  id: 'bubble-wrap',
  name: 'Bubble wrap',
  category: 'calm',
  // Small picture for the home card: a sheet of glossy bubbles.
  preview: `<span class="pv-bubbles">${'<i></i>'.repeat(12)}</span>`,
  ready: true,
  open,
  resetCount: () => saveCount(0),
});
