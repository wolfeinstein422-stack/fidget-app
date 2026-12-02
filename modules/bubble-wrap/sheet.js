// Bubble wrap logic with no screen code, so it can be tested on its own.
// Numbers you may want to tweak live at the top.
export const STORAGE_KEY = 'fidget.bubble-wrap.v1';
export const TARGET_SIZE = 56;   // roughly how wide a bubble is, in screen pixels
export const MAX_BUBBLES = 400;  // keeps very big screens quick
const ROW_STEP = 0.88;           // rows overlap a little, like real bubble wrap
const MIN_SIZE = 24;             // never smaller than a fingertip can hit

function store(storage) {
  if (storage) return storage;
  try { return globalThis.localStorage ?? null; } catch { return null; }
}

export function loadCount(storage) {
  try {
    const saved = JSON.parse(store(storage)?.getItem(STORAGE_KEY) ?? 'null');
    const n = saved?.popped;
    return Number.isInteger(n) && n >= 0 ? n : 0;
  } catch { return 0; }
}

export function saveCount(n, storage) {
  const clean = Number.isInteger(n) && n >= 0 ? n : 0;
  try { store(storage)?.setItem(STORAGE_KEY, JSON.stringify({ popped: clean })); } catch { /* full or blocked */ }
  return clean;
}

// How many bubbles fit in a width x height area. Odd rows are shifted half a bubble.
export function layoutFor(width, height, target = TARGET_SIZE) {
  const w = Math.max(0, Number(width) || 0);
  const h = Math.max(0, Number(height) || 0);
  const fit = (t) => {
    const cols = Math.max(3, Math.floor(w / t - 0.5));
    const size = Math.max(MIN_SIZE, w / (cols + 0.5));
    const rows = Math.max(3, Math.floor((h - size) / (size * ROW_STEP)) + 1);
    return { cols, rows, size };
  };
  let L = fit(target);
  for (let t = target; L.cols * L.rows > MAX_BUBBLES && L.cols > 3; ) L = fit((t *= 1.1));
  const rows = Math.min(L.rows, Math.floor(MAX_BUBBLES / L.cols)); // very tall, thin areas
  return { cols: L.cols, rows, size: L.size, count: L.cols * rows };
}

// Top-left corner of bubble i.
export function bubblePos(i, layout) {
  const r = Math.floor(i / layout.cols);
  const c = i % layout.cols;
  return { x: c * layout.size + (r % 2 ? layout.size / 2 : 0), y: r * layout.size * ROW_STEP };
}

// Which bubble is under the point (x, y)? -1 if none.
export function bubbleAt(x, y, layout) {
  const { cols, rows, size } = layout;
  const radius = size * 0.48;
  const guess = Math.floor(y / (size * ROW_STEP));
  for (let r = guess - 1; r <= guess + 1; r++) {
    if (r < 0 || r >= rows) continue;
    const shift = r % 2 ? size / 2 : 0;
    const c = Math.floor((x - shift) / size);
    for (const cc of [c - 1, c, c + 1]) {
      if (cc < 0 || cc >= cols) continue;
      const cx = cc * size + shift + size / 2;
      const cy = r * size * ROW_STEP + size / 2;
      if ((x - cx) ** 2 + (y - cy) ** 2 <= radius ** 2) return r * cols + cc;
    }
  }
  return -1;
}

// Points along a finger's path, so a fast swipe doesn't jump over bubbles.
export function pointsBetween(a, b, step) {
  const dist = Math.hypot(b.x - a.x, b.y - a.y);
  const n = Math.max(1, Math.ceil(dist / Math.max(1, step)));
  const out = [];
  for (let i = 1; i <= n; i++) out.push({ x: a.x + ((b.x - a.x) * i) / n, y: a.y + ((b.y - a.y) * i) / n });
  return out;
}

// One sheet: which bubbles are popped. pop() returns true only the first time.
export function createSheet(count) {
  const popped = new Set();
  return {
    count,
    pop(i) {
      if (!Number.isInteger(i) || i < 0 || i >= count || popped.has(i)) return false;
      popped.add(i);
      return true;
    },
    isPopped: (i) => popped.has(i),
    get left() { return count - popped.size; },
    get done() { return popped.size === count; },
  };
}

// The torn-open look of a popped bubble (style C, picked by the owner 2026-12-02):
// a jagged rip across the top and a curled edge. rand() gives 0..1; the whole
// tear is turned to a random angle so every popped bubble looks different.
export function tearSvg(rand = Math.random) {
  const between = (a, b) => a + rand() * (b - a);
  const base = between(34, 44);
  const pts = [];
  for (let x = 18; x <= 82; x += between(6, 10)) pts.push(`${x.toFixed(1)},${(base + between(-7, 7)).toFixed(1)}`);
  pts.push(`82,${base.toFixed(1)}`);
  const rip = pts.join(' ');
  const turn = Number(between(0, 360).toFixed(1)); // tenths of a degree, so two tears almost never match
  const b = base.toFixed(1);
  return {
    turn,
    markup: `<svg viewBox="0 0 100 100" aria-hidden="true" style="transform: rotate(${turn}deg)">`
      + '<circle cx="50" cy="50" r="44" fill="none" stroke="rgba(230,242,246,.55)" stroke-width="4"/>'
      + `<polygon points="18,${b} ${rip} 70,20 50,12 30,20" fill="rgba(25,40,48,.55)"/>`
      + `<polyline points="${rip}" fill="none" stroke="rgba(255,255,255,.85)" stroke-width="2" stroke-linejoin="miter"/>`
      + `<path d="M30,${(base + 2).toFixed(1)} Q50,${(base + 16).toFixed(1)} 70,${(base + 2).toFixed(1)}" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="2"/>`
      + '</svg>',
  };
}
