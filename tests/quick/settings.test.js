import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSettings, saveSettings, setSetting, STORAGE_KEY, DEFAULTS } from '../../js/settings.js';

function fakeStorage(initial = {}) {
  const data = { ...initial };
  return { getItem: (k) => (k in data ? data[k] : null), setItem: (k, v) => { data[k] = String(v); }, data };
}

test('sound and vibration are on by default', () => {
  assert.deepEqual(loadSettings(fakeStorage()), { sound: true, vibration: true });
});

test('a changed setting is remembered', () => {
  const s = fakeStorage();
  setSetting('vibration', false, s);
  assert.deepEqual(loadSettings(s), { sound: true, vibration: false });
  setSetting('sound', false, s);
  assert.deepEqual(loadSettings(s), { sound: false, vibration: false });
});

test('broken or odd saved data falls back to defaults', () => {
  assert.deepEqual(loadSettings(fakeStorage({ [STORAGE_KEY]: '{not json' })), DEFAULTS);
  assert.deepEqual(loadSettings(fakeStorage({ [STORAGE_KEY]: 'null' })), DEFAULTS);
  assert.deepEqual(loadSettings(fakeStorage({ [STORAGE_KEY]: '{"sound":"no","extra":1}' })), DEFAULTS);
});

test('storage that throws does not crash the app', () => {
  const bad = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } };
  assert.deepEqual(loadSettings(bad), DEFAULTS);
  assert.deepEqual(saveSettings({ sound: false }, bad), { sound: false, vibration: true });
});

test('unknown settings are refused', () => {
  assert.throws(() => setSetting('volume', 5, fakeStorage()), /Unknown setting/);
});
