// Shared settings: sound, vibration, theme and accent colour. Saved on this device only.
export const STORAGE_KEY = 'fidget.settings.v1';
// Settings that pick one of a list. The first in each list is the default.
export const CHOICES = Object.freeze({
  theme: Object.freeze(['dark', 'light', 'teal', 'midnight']),
  accent: Object.freeze(['teal', 'blue', 'green', 'yellow', 'orange', 'red', 'pink', 'purple']),
});
export const DEFAULTS = Object.freeze({ sound: true, vibration: true, theme: 'dark', accent: 'teal' });

function safeStorage(storage) {
  if (storage) return storage;
  try { return globalThis.localStorage ?? null; } catch { return null; }
}

function isValid(key, value) {
  return key in CHOICES ? CHOICES[key].includes(value) : typeof value === 'boolean';
}

function clean(saved) {
  const out = { ...DEFAULTS };
  for (const key of Object.keys(DEFAULTS)) {
    if (isValid(key, saved?.[key])) out[key] = saved[key];
  }
  return out;
}

export function loadSettings(storage) {
  const store = safeStorage(storage);
  let saved = {};
  try {
    const raw = store?.getItem(STORAGE_KEY);
    if (raw) saved = JSON.parse(raw) ?? {};
  } catch { saved = {}; }
  return clean(saved);
}

export function saveSettings(settings, storage) {
  const store = safeStorage(storage);
  const out = clean(settings);
  try { store?.setItem(STORAGE_KEY, JSON.stringify(out)); } catch { /* storage full or blocked */ }
  return out;
}

export function setSetting(key, value, storage) {
  if (!(key in DEFAULTS)) throw new Error(`Unknown setting: ${key}`);
  if (key in CHOICES && !CHOICES[key].includes(value)) throw new Error(`Unknown ${key}: ${value}`);
  const next = { ...loadSettings(storage), [key]: key in CHOICES ? value : Boolean(value) };
  return saveSettings(next, storage);
}
