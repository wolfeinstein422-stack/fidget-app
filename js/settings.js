// Shared settings: sound and vibration. Saved on this device only.
export const STORAGE_KEY = 'fidget.settings.v1';
export const DEFAULTS = Object.freeze({ sound: true, vibration: true });

function safeStorage(storage) {
  if (storage) return storage;
  try { return globalThis.localStorage ?? null; } catch { return null; }
}

export function loadSettings(storage) {
  const store = safeStorage(storage);
  let saved = {};
  try {
    const raw = store?.getItem(STORAGE_KEY);
    if (raw) saved = JSON.parse(raw) ?? {};
  } catch { saved = {}; }
  const out = { ...DEFAULTS };
  for (const key of Object.keys(DEFAULTS)) {
    if (typeof saved[key] === 'boolean') out[key] = saved[key];
  }
  return out;
}

export function saveSettings(settings, storage) {
  const store = safeStorage(storage);
  const clean = { ...DEFAULTS };
  for (const key of Object.keys(DEFAULTS)) {
    if (typeof settings?.[key] === 'boolean') clean[key] = settings[key];
  }
  try { store?.setItem(STORAGE_KEY, JSON.stringify(clean)); } catch { /* storage full or blocked */ }
  return clean;
}

export function setSetting(key, value, storage) {
  if (!(key in DEFAULTS)) throw new Error(`Unknown setting: ${key}`);
  const next = { ...loadSettings(storage), [key]: Boolean(value) };
  return saveSettings(next, storage);
}
