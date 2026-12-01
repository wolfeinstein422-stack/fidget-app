import '../modules/index.js';
import { listModules } from './registry.js';
import { loadSettings, setSetting } from './settings.js';
import { playClick, buzz } from './feedback.js';

const FILTER_KEY = 'fidget.filter.v1';
const $ = (sel) => document.querySelector(sel);

function getFilter() {
  try { return localStorage.getItem(FILTER_KEY) || 'all'; } catch { return 'all'; }
}
function setFilter(f) {
  try { localStorage.setItem(FILTER_KEY, f); } catch { /* ignore */ }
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
    card.className = 'card';
    card.dataset.module = m.id;
    card.disabled = !m.ready;
    card.innerHTML = `<span class="card-icon" aria-hidden="true"></span>
      <span class="card-name"></span>
      <span class="tag tag-${m.category}"></span>
      ${m.ready ? '' : '<span class="soon">Coming soon</span>'}`;
    card.querySelector('.card-icon').textContent = m.icon;
    card.querySelector('.card-name').textContent = m.name;
    card.querySelector('.tag').textContent = m.category === 'calm' ? 'Calm' : 'Focus';
    if (m.ready && m.open) card.addEventListener('click', () => { location.hash = `#/m/${m.id}`; });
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
  b.addEventListener('click', () => { setFilter(b.dataset.filter); renderHome(); });
});
$('#set-sound').addEventListener('change', (e) => setSetting('sound', e.target.checked));
$('#set-vibration').addEventListener('change', (e) => setSetting('vibration', e.target.checked));
$('#try-it').addEventListener('click', () => { playClick(); buzz(40); });
window.addEventListener('hashchange', route);
route();
