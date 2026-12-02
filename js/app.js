import '../modules/index.js';
import { listModules, getModule, resetAllCounts } from './registry.js';
import { loadSettings, setSetting } from './settings.js';
import { playClick, buzz } from './feedback.js';
import { createOdometer } from './odometer.js';

const FILTER_KEY = 'fidget.filter.v1';
// Phone's top bar colour for each theme
const BAR_COLOURS = { dark: '#2a2622', light: '#e8e1d6', teal: '#183b38', midnight: '#151d38' };
const $ = (sel) => document.querySelector(sel);

function getFilter() {
  try { const f = localStorage.getItem(FILTER_KEY); return ['all', 'calm', 'focus'].includes(f) ? f : 'all'; } catch { return 'all'; }
}
function setFilter(f) {
  try { localStorage.setItem(FILTER_KEY, f); } catch { /* ignore */ }
}

function shake(el) {
  el.classList.remove('shake');
  void el.offsetWidth; // restart the animation
  el.classList.add('shake');
}

function renderHome() {
  const filter = getFilter();
  document.querySelectorAll('[data-filter]').forEach((b) => {
    b.setAttribute('aria-pressed', String(b.dataset.filter === filter));
  });
  const grid = $('#module-grid');
  grid.replaceChildren();
  const mods = listModules(filter);
  if (mods.length === 0) {
    const p = document.createElement('p');
    p.className = 'empty';
    p.textContent = `No ${filter} modules yet.`;
    grid.append(p);
    return;
  }
  for (const m of mods) {
    const card = document.createElement('button');
    card.className = 'card press';
    card.dataset.module = m.id;
    if (!m.ready) card.dataset.soon = 'true';
    card.innerHTML = `<span class="card-preview" aria-hidden="true"></span>
      <span class="card-name"></span>
      <span class="card-foot"><span class="tag tag-${m.category}"></span>
      ${m.ready ? '' : '<span class="soon">Coming soon</span>'}</span>`;
    const pv = card.querySelector('.card-preview');
    if (m.preview) pv.innerHTML = m.preview; else pv.textContent = m.icon;
    card.querySelector('.card-name').textContent = m.name;
    card.querySelector('.tag').textContent = m.category === 'calm' ? 'Calm' : 'Focus';
    card.addEventListener('click', () => {
      if (m.ready && m.open) { buzz('tap'); location.hash = `#/m/${m.id}`; return; }
      buzz('nudge');
      shake(card);
    });
    grid.append(card);
  }
}

// F9: theme and accent colour, put on the whole page and marked in Settings.
function applyLook(s = loadSettings()) {
  document.documentElement.dataset.theme = s.theme;
  document.documentElement.dataset.accent = s.accent;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BAR_COLOURS[s.theme]);
  document.querySelectorAll('[data-theme-pick]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.themePick === s.theme)));
  document.querySelectorAll('[data-accent-pick]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.accentPick === s.accent)));
}

function renderSettings() {
  $('#reset-confirm').hidden = true;
  $('#reset-counters').hidden = false;
  $('#reset-done').textContent = '';
  const s = loadSettings();
  $('#set-sound').checked = s.sound;
  $('#set-vibration').checked = s.vibration;
  applyLook(s);
}

// Opening a module: the frame gives it an empty area and a back button.
let closeModule = null;
function openModule(mod) {
  $('#module-title').textContent = mod.name;
  const body = $('#module-body');
  body.replaceChildren();
  body.dataset.open = mod.id;
  const close = mod.open({ body });
  closeModule = typeof close === 'function' ? close : null;
}

function route() {
  if (closeModule) { closeModule(); closeModule = null; }
  const match = location.hash.match(/^#\/m\/([\w-]+)$/);
  const mod = match ? getModule(match[1]) : null;
  const onModule = Boolean(mod?.ready && mod.open);
  const onSettings = location.hash === '#/settings';
  $('#home').hidden = onSettings || onModule;
  $('#settings').hidden = !onSettings;
  $('#module').hidden = !onModule;
  if (!onModule) { $('#module-body').replaceChildren(); delete $('#module-body').dataset.open; }
  if (onModule) openModule(mod); else if (onSettings) renderSettings(); else renderHome();
}

document.querySelectorAll('[data-filter]').forEach((b) => {
  b.addEventListener('click', () => { buzz('tick'); setFilter(b.dataset.filter); renderHome(); });
});
function onSwitch(key) {
  return (e) => {
    setSetting(key, e.target.checked);
    playClick(e.target.checked ? 1.1 : 0.8);
    buzz('tap');
  };
}
$('#set-sound').addEventListener('change', onSwitch('sound'));
$('#set-vibration').addEventListener('change', onSwitch('vibration'));
for (const [attr, key] of [['themePick', 'theme'], ['accentPick', 'accent']]) {
  document.querySelectorAll(`[data-${key}-pick]`).forEach((b) => b.addEventListener('click', () => {
    applyLook(setSetting(key, b.dataset[attr]));
    playClick(1.05);
    buzz('tick');
  }));
}

const tries = createOdometer($('#try-count'), 4);
let tryCount = 0;
$('#try-it').addEventListener('click', () => {
  playClick();
  buzz('doubleTap');
  tries.set(++tryCount);
});
// Reset counters: ask first, then reset every module's count.
$('#reset-counters').addEventListener('click', () => {
  buzz('tap');
  $('#reset-done').textContent = '';
  $('#reset-counters').hidden = true;
  $('#reset-confirm').hidden = false;
  $('#reset-cancel').focus();
});
$('#reset-cancel').addEventListener('click', () => {
  buzz('tick');
  $('#reset-confirm').hidden = true;
  $('#reset-counters').hidden = false;
  $('#reset-counters').focus();
});
$('#reset-yes').addEventListener('click', () => {
  resetAllCounts();
  playClick(0.7);
  buzz('thud');
  $('#reset-confirm').hidden = true;
  $('#reset-counters').hidden = false;
  $('#reset-done').textContent = 'Counters reset to 0.';
  $('#reset-counters').focus();
});
window.addEventListener('hashchange', route);
applyLook();
route();
