import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSettings, saveSettings, setSetting, STORAGE_KEY, DEFAULTS, CHOICES } from '../../js/settings.js';

function fakeStorage(initial = {}) {
  const data = { ...initial };
  return { getItem: (k) => (k in data ? data[k] : null), setItem: (k, v) => { data[k] = String(v); }, data };
}

test('sound and vibration are on by default', () => {
  assert.deepEqual(loadSettings(fakeStorage()), { sound: true, vibration: true, theme: 'dark', accent: 'teal' });
});

test('a changed setting is remembered', () => {
  const s = fakeStorage();
  setSetting('vibration', false, s);
  assert.deepEqual(loadSettings(s), { ...DEFAULTS, vibration: false });
  setSetting('sound', false, s);
  assert.deepEqual(loadSettings(s), { ...DEFAULTS, sound: false, vibration: false });
});

test('broken or odd saved data falls back to defaults', () => {
  assert.deepEqual(loadSettings(fakeStorage({ [STORAGE_KEY]: '{not json' })), DEFAULTS);
  assert.deepEqual(loadSettings(fakeStorage({ [STORAGE_KEY]: 'null' })), DEFAULTS);
  assert.deepEqual(loadSettings(fakeStorage({ [STORAGE_KEY]: '{"sound":"no","extra":1}' })), DEFAULTS);
});

test('storage that throws does not crash the app', () => {
  const bad = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } };
  assert.deepEqual(loadSettings(bad), DEFAULTS);
  assert.deepEqual(saveSettings({ sound: false }, bad), { ...DEFAULTS, sound: false });
});

test('unknown settings are refused', () => {
  assert.throws(() => setSetting('volume', 5, fakeStorage()), /Unknown setting/);
});

test('F9: every theme and colour can be picked and is remembered', () => {
  assert.deepEqual([...CHOICES.theme], ['dark', 'light', 'teal', 'midnight']);
  assert.equal(CHOICES.accent.length, 8);
  const s = fakeStorage();
  for (const theme of CHOICES.theme) {
    setSetting('theme', theme, s);
    assert.equal(loadSettings(s).theme, theme);
  }
  for (const accent of CHOICES.accent) {
    setSetting('accent', accent, s);
    assert.equal(loadSettings(s).accent, accent);
  }
  assert.equal(loadSettings(s).sound, true, 'picking colours leaves sound alone');
});

test('F9: unknown or broken theme and colour fall back to the defaults', () => {
  assert.throws(() => setSetting('theme', 'neon', fakeStorage()), /Unknown theme/);
  assert.throws(() => setSetting('accent', '#ff0000', fakeStorage()), /Unknown accent/);
  const odd = fakeStorage({ [STORAGE_KEY]: '{"theme":"neon","accent":7,"sound":false}' });
  assert.deepEqual(loadSettings(odd), { ...DEFAULTS, sound: false });
  // Older saved settings (before F9) keep working
  const old = fakeStorage({ [STORAGE_KEY]: '{"sound":true,"vibration":false}' });
  assert.deepEqual(loadSettings(old), { ...DEFAULTS, vibration: false });
});
