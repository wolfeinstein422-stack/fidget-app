import '../modules/index.js';
import { listModules } from './registry.js';
import { loadSettings, setSetting } from './settings.js';
import { playClick, buzz } from './feedback.js';
import { createOdometer } from './odometer.js';

const FILTER_KEY = 'fidget.filter.v1';
const $ = (sel) => document.querySelector(sel);

function getFilter() {
  try { return localStorage.getItem(FILTER_KEY) || 'all'; } catch { return 'all'; }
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

function renderSettings() {
  const s = loadSettings();
  $('#set-sound').checked = s.sound;
  $('#set-vibration').checked = s.vibration;
}

function route() {
  const onSettings = location.hash === '#/settings';
  $('#home').hidden = onSettings;
  $('#settings').hidden = !onSettings;
  if (onSettings) renderSettings(); else renderHome();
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

const tries = createOdometer($('#try-count'), 4);
let tryCount = 0;
$('#try-it').addEventListener('click', () => {
  playClick();
  buzz('doubleTap');
  tries.set(++tryCount);
});
window.addEventListener('hashchange', route);
route();
