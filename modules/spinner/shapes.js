// Spinner shapes (F10): the pictures, and the saved choice of shape and number of arms.
// Pictures are drawn on a 320 x 320 grid centred on the middle, in the accent colour with metal bearings.
export const LOOK_KEY = 'fidget.spinner.look.v1';
export const SHAPES = Object.freeze(['classic', 'blade', 'disc']);
export const SHAPE_NAMES = Object.freeze({ classic: 'Classic', blade: 'Blade', disc: 'Disc' });
export const ARM_CHOICES = Object.freeze([2, 3, 4, 5, 6]);
export const DEFAULT_LOOK = Object.freeze({ shape: 'classic', arms: 3 });

function store(storage) {
  if (storage) return storage;
  try { return globalThis.localStorage ?? null; } catch { return null; }
}

export function cleanLook(look) {
  return {
    shape: SHAPES.includes(look?.shape) ? look.shape : DEFAULT_LOOK.shape,
    arms: ARM_CHOICES.includes(look?.arms) ? look.arms : DEFAULT_LOOK.arms,
  };
}

export function loadLook(storage) {
  try { return cleanLook(JSON.parse(store(storage)?.getItem(LOOK_KEY) ?? 'null')); } catch { return { ...DEFAULT_LOOK }; }
}

export function saveLook(look, storage) {
  const clean = cleanLook(look);
  try { store(storage)?.setItem(LOOK_KEY, JSON.stringify(clean)); } catch { /* full or blocked */ }
  return clean;
}

const r1 = (n) => Math.round(n * 10) / 10;
// A point at distance r from the middle, turned a radians clockwise from straight up.
const pt = (r, a) => `${r1(r * Math.sin(a))} ${r1(-r * Math.cos(a))}`;
const RING = 98; // how far the outer bearings sit from the middle

// Largest round lobe that fits n arms without touching its neighbours.
export function lobeSize(arms) {
  const gap = 2 * RING * Math.sin(Math.PI / arms); // distance between neighbouring lobe centres
  const lobe = Math.min(45, gap / 2 - 5);
  return { lobe, bearing: Math.max(14, lobe - 19) };
}

function classic(n, id) {
  const { lobe, bearing } = lobeSize(n);
  const angles = Array.from({ length: n }, (_, i) => (360 / n) * i);
  const arm = (w, r) => angles.map((a) =>
    `<g transform="rotate(${a})"><rect x="${-w}" y="${-RING}" width="${w * 2}" height="${RING}"/><circle cy="${-RING}" r="${r1(r)}"/></g>`).join('');
  const bearings = angles.map((a) => `<circle transform="rotate(${a})" cy="${-RING}" r="${r1(bearing)}"/>`).join('');
  return `<g style="fill:var(--accent-edge)">${arm(26, lobe + 4)}<circle r="55"/></g>
    <g fill="url(#${id}a)">${arm(22, lobe)}<circle r="51"/></g>
    <g fill="url(#${id}s)">${arm(22, lobe)}<circle r="51"/></g>
    <g fill="url(#${id}m)" stroke="#444" stroke-width="2">${bearings}<circle r="34"/></g>`;
}

// Curved blades that sweep back, each with a small metal weight near its tip.
function blade(n, id) {
  const w = Math.min(0.5, (Math.PI / n) * 0.75); // half the blade's width at its root, in radians
  const sweep = 0.35;
  const one = (pad) => `M${pt(40, -w - pad / 40)} C${pt(95, -w * 0.9)} ${pt(132, sweep - 0.25)} ${pt(142 + pad, sweep)}
    C${pt(142 + pad, sweep + 0.22)} ${pt(114, sweep + 0.3)} ${pt(104, sweep + 0.12)}
    C${pt(85, w * 0.8)} ${pt(60, w + 0.1)} ${pt(40, w + pad / 40)}Z`;
  const angles = Array.from({ length: n }, (_, i) => (360 / n) * i);
  const blades = (pad) => angles.map((a) => `<path transform="rotate(${a})" d="${one(pad)}"/>`).join('');
  const weight = Math.min(17, 2 * 112 * Math.sin(Math.PI / n) / 2 - 8);
  const weights = angles.map((a) => `<circle transform="rotate(${a})" cx="${r1(106 * Math.sin(sweep * 0.55 + 0.06))}" cy="${r1(-106 * Math.cos(sweep * 0.55 + 0.06))}" r="${r1(weight)}"/>`).join('');
  return `<g style="fill:var(--accent-edge)">${blades(4)}<circle r="59"/></g>
    <g fill="url(#${id}a)">${blades(0)}<circle r="55"/></g>
    <g fill="url(#${id}s)">${blades(0)}<circle r="55"/></g>
    <g fill="url(#${id}m)" stroke="#444" stroke-width="2">${weights}<circle r="34"/></g>`;
}

// A solid round disc with the bearings set in a ring.
function disc(n, id) {
  const { bearing } = lobeSize(n);
  const b = Math.min(30, bearing + 4);
  const angles = Array.from({ length: n }, (_, i) => (360 / n) * i);
  const bearings = angles.map((a) => `<circle transform="rotate(${a})" cy="${-RING}" r="${r1(b)}"/>`).join('');
  const wells = angles.map((a) => `<circle transform="rotate(${a})" cy="${-RING}" r="${r1(b + 4)}"/>`).join('');
  return `<circle r="146" style="fill:var(--accent-edge)"/>
    <circle r="142" fill="url(#${id}a)"/><circle r="142" fill="url(#${id}s)"/>
    <circle r="124" fill="none" stroke="rgba(0,0,0,.18)" stroke-width="3"/>
    <g fill="rgba(0,0,0,.3)">${wells}</g>
    <g fill="url(#${id}m)" stroke="#444" stroke-width="2">${bearings}<circle r="34"/></g>`;
}

const DRAW = { classic, blade, disc };

// Each picture gets its own ids, so two on one page don't mix.
let pictures = 0;
export function spinnerSvg(look = DEFAULT_LOOK, className = '') {
  const { shape, arms } = cleanLook(look);
  const id = `sp${++pictures}`;
  return `<svg class="${className}" viewBox="-160 -160 320 320" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="${id}a" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" style="stop-color:var(--accent-2)"/><stop offset="1" style="stop-color:var(--accent-1)"/></linearGradient>
      <radialGradient id="${id}s" cx="35%" cy="25%" r="75%">
        <stop offset="0" stop-color="#fff" stop-opacity=".45"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/></radialGradient>
      <radialGradient id="${id}m" cx="35%" cy="30%">
        <stop offset="0" stop-color="#fafafa"/><stop offset=".6" stop-color="#a9a9a9"/><stop offset="1" stop-color="#5d5d5d"/></radialGradient>
    </defs>
    ${DRAW[shape](arms, id)}
    <circle r="16" fill="#d8d8d8" stroke="#777" stroke-width="2"/>
    <circle r="5" cx="-5" cy="-5" fill="#fff" opacity=".7"/>
  </svg>`;
}
