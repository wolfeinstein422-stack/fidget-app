// Spinner shapes (F10): the pictures, and the saved choice of shape and number of arms.
// Pictures are drawn on a 320 x 320 grid centred on the middle, in the accent colour with metal bearings.
export const LOOK_KEY = 'fidget.spinner.look.v1';
export const SHAPES = Object.freeze(['classic', 'blade', 'disc']);
export const SHAPE_NAMES = Object.freeze({ classic: 'Classic', blade: 'Blade', disc: 'Disc' });
export const ARM_CHOICES = Object.freeze([2, 3, 4, 5, 6]);
// F11 colours: "match" follows the app's accent colour; the rest are the 8 app colours plus Black and Silver.
// Each is [light, dark, edge, "r, g, b" for the speed blur].
export const COLOURS = Object.freeze({
  match: null,
  teal: ['#44786e', '#2f5a52', '#1b3631', '95, 160, 158'],
  blue: ['#4673b3', '#2d5795', '#152b50', '105, 145, 210'],
  green: ['#4a7f3e', '#366a2b', '#1a3812', '115, 170, 100'],
  yellow: ['#ebc54d', '#d4a52a', '#6e5208', '220, 185, 70'],
  orange: ['#eb8b45', '#d06c25', '#6b300a', '230, 140, 80'],
  red: ['#c04a42', '#a3332d', '#561512', '215, 105, 100'],
  pink: ['#b84f80', '#a3386a', '#561735', '220, 115, 165'],
  purple: ['#7759ae', '#5b4292', '#2c1d52', '155, 125, 215'],
  black: ['#48484e', '#26262a', '#0a0a0c', '70, 70, 78'],
  silver: ['#e3e6ea', '#a9aeb5', '#5c6066', '200, 205, 212'],
});
export const COLOUR_NAMES = Object.freeze({ match: 'Match app', teal: 'Teal', blue: 'Blue', green: 'Green', yellow: 'Yellow',
  orange: 'Orange', red: 'Red', pink: 'Pink', purple: 'Purple', black: 'Black', silver: 'Silver' });
export const FINISHES = Object.freeze(['glossy', 'matte', 'metal', 'rainbow']);
export const FINISH_NAMES = Object.freeze({ glossy: 'Glossy', matte: 'Matte', metal: 'Metal', rainbow: 'Rainbow' });
// motion (F13): spin by moving the phone; off until switched on.
export const DEFAULT_LOOK = Object.freeze({ shape: 'classic', arms: 3, colour: 'match', finish: 'glossy', motion: false });

// The CSS colour settings for a colour ('' for "match", so the app's accent colour shows through).
export function colourVars(colour) {
  const c = COLOURS[colour];
  return c ? `--sp-2:${c[0]};--sp-1:${c[1]};--sp-edge:${c[2]};--sp-rgb:${c[3]};` : '';
}

function store(storage) {
  if (storage) return storage;
  try { return globalThis.localStorage ?? null; } catch { return null; }
}

export function cleanLook(look) {
  return {
    shape: SHAPES.includes(look?.shape) ? look.shape : DEFAULT_LOOK.shape,
    arms: ARM_CHOICES.includes(look?.arms) ? look.arms : DEFAULT_LOOK.arms,
    colour: Object.hasOwn(COLOURS, look?.colour ?? '') ? look.colour : DEFAULT_LOOK.colour,
    finish: FINISHES.includes(look?.finish) ? look.finish : DEFAULT_LOOK.finish,
    motion: look?.motion === true,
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

function classic(n, paint) {
  const { lobe, bearing } = lobeSize(n);
  const angles = Array.from({ length: n }, (_, i) => (360 / n) * i);
  const arm = (w, r) => angles.map((a) =>
    `<g transform="rotate(${a})"><rect x="${-w}" y="${-RING}" width="${w * 2}" height="${RING}"/><circle cy="${-RING}" r="${r1(r)}"/></g>`).join('');
  const bearings = angles.map((a) => `<circle transform="rotate(${a})" cy="${-RING}" r="${r1(bearing)}"/>`).join('');
  return `<g style="fill:${EDGE}">${arm(26, lobe + 4)}<circle r="55"/></g>
    ${paint(`${arm(22, lobe)}<circle r="51"/>`)}
    <g fill="url(#ID-m)" stroke="#444" stroke-width="2">${bearings}<circle r="34"/></g>`;
}

// Curved blades that sweep back, each with a small metal weight near its tip.
function blade(n, paint) {
  const w = Math.min(0.5, (Math.PI / n) * 0.75); // half the blade's width at its root, in radians
  const sweep = 0.35;
  const one = (pad) => `M${pt(40, -w - pad / 40)} C${pt(95, -w * 0.9)} ${pt(132, sweep - 0.25)} ${pt(142 + pad, sweep)}
    C${pt(142 + pad, sweep + 0.22)} ${pt(114, sweep + 0.3)} ${pt(104, sweep + 0.12)}
    C${pt(85, w * 0.8)} ${pt(60, w + 0.1)} ${pt(40, w + pad / 40)}Z`;
  const angles = Array.from({ length: n }, (_, i) => (360 / n) * i);
  const blades = (pad) => angles.map((a) => `<path transform="rotate(${a})" d="${one(pad)}"/>`).join('');
  const weight = Math.min(17, 2 * 112 * Math.sin(Math.PI / n) / 2 - 8);
  const weights = angles.map((a) => `<circle transform="rotate(${a})" cx="${r1(106 * Math.sin(sweep * 0.55 + 0.06))}" cy="${r1(-106 * Math.cos(sweep * 0.55 + 0.06))}" r="${r1(weight)}"/>`).join('');
  return `<g style="fill:${EDGE}">${blades(4)}<circle r="59"/></g>
    ${paint(`${blades(0)}<circle r="55"/>`)}
    <g fill="url(#ID-m)" stroke="#444" stroke-width="2">${weights}<circle r="34"/></g>`;
}

// A solid round disc with the bearings set in a ring.
function disc(n, paint) {
  const { bearing } = lobeSize(n);
  const b = Math.min(30, bearing + 4);
  const angles = Array.from({ length: n }, (_, i) => (360 / n) * i);
  const bearings = angles.map((a) => `<circle transform="rotate(${a})" cy="${-RING}" r="${r1(b)}"/>`).join('');
  const wells = angles.map((a) => `<circle transform="rotate(${a})" cy="${-RING}" r="${r1(b + 4)}"/>`).join('');
  return `<circle r="146" style="fill:${EDGE}"/>
    ${paint('<circle r="142"/>')}
    <circle r="124" fill="none" stroke="rgba(0,0,0,.18)" stroke-width="3"/>
    <g fill="rgba(0,0,0,.3)">${wells}</g>
    <g fill="url(#ID-m)" stroke="#444" stroke-width="2">${bearings}<circle r="34"/></g>`;
}

const DRAW = { classic, blade, disc };

const EDGE = 'var(--sp-edge, var(--accent-edge))';
// How shiny each finish is (the white highlight), and an extra layer on top for Metal and Rainbow.
const SHINE = { glossy: 1, matte: 0.2, metal: 0.8, rainbow: 0.7 };
const OVERLAY = { metal: 'b', rainbow: 'r' };

// Each picture gets its own ids, so two on one page don't mix.
let pictures = 0;
export function spinnerSvg(look = DEFAULT_LOOK, className = '') {
  const { shape, arms, colour, finish } = cleanLook(look);
  const id = `sp${++pictures}`;
  const paint = (body) => `<g fill="url(#${id}-a)">${body}</g>`
    + (OVERLAY[finish] ? `<g fill="url(#${id}-${OVERLAY[finish]})">${body}</g>` : '')
    + `<g fill="url(#${id}-s)" opacity="${SHINE[finish]}">${body}</g>`;
  const matte = finish === 'matte';
  return `<svg class="${className}" viewBox="-160 -160 320 320" aria-hidden="true" focusable="false"
    style="${colourVars(colour)}" data-sp-colour="${colour}" data-sp-finish="${finish}">
    <defs>
      <linearGradient id="${id}-a" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" style="stop-color:var(--sp-2, var(--accent-2))"/><stop offset="${matte ? 1.4 : 1}" style="stop-color:var(--sp-1, var(--accent-1))"/></linearGradient>
      <radialGradient id="${id}-s" cx="35%" cy="25%" r="75%">
        <stop offset="0" stop-color="#fff" stop-opacity=".45"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/></radialGradient>
      <linearGradient id="${id}-b" x1="0" y1="0" x2=".05" y2=".015" spreadMethod="reflect">
        <stop offset="0" stop-color="#fff" stop-opacity=".2"/><stop offset=".35" stop-color="#000" stop-opacity=".08"/>
        <stop offset=".7" stop-color="#fff" stop-opacity=".14"/><stop offset="1" stop-color="#000" stop-opacity=".12"/></linearGradient>
      <linearGradient id="${id}-r" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#7b2ff7" stop-opacity=".75"/><stop offset=".25" stop-color="#2f80ed" stop-opacity=".7"/>
        <stop offset=".45" stop-color="#12c2a9" stop-opacity=".65"/><stop offset=".65" stop-color="#f2c94c" stop-opacity=".7"/>
        <stop offset=".85" stop-color="#f2547d" stop-opacity=".7"/><stop offset="1" stop-color="#7b2ff7" stop-opacity=".75"/></linearGradient>
      <radialGradient id="${id}-m" cx="35%" cy="30%">
        <stop offset="0" stop-color="#fafafa"/><stop offset=".6" stop-color="#a9a9a9"/><stop offset="1" stop-color="#5d5d5d"/></radialGradient>
    </defs>
    ${DRAW[shape](arms, paint).replaceAll('ID-', `${id}-`)}
    <circle r="16" fill="#d8d8d8" stroke="#777" stroke-width="2"/>
    <circle r="5" cx="-5" cy="-5" fill="#fff" opacity=".7"/>
  </svg>`;
}
