import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerModule, listModules, getModule, clearRegistry, resetAllCounts } from '../../js/registry.js';

test('the real module list includes bubble wrap as calm (core check)', async () => {
  clearRegistry();
  await import('../../modules/index.js');
  const ids = listModules().map((m) => m.id);
  assert.ok(ids.includes('bubble-wrap'));
  assert.equal(getModule('bubble-wrap').category, 'calm');
  assert.equal(listModules('focus').some((m) => m.id === 'bubble-wrap'), false);
  assert.ok(ids.includes('spinner'));
  assert.equal(getModule('spinner').category, 'calm');
  assert.equal(typeof getModule('spinner').resetCount, 'function');
});

test('filters show only matching modules', () => {
  clearRegistry();
  registerModule({ id: 'a', name: 'A', category: 'calm' });
  registerModule({ id: 'b', name: 'B', category: 'focus' });
  registerModule({ id: 'c', name: 'C', category: 'calm' });
  assert.deepEqual(listModules('calm').map((m) => m.id), ['a', 'c']);
  assert.deepEqual(listModules('focus').map((m) => m.id), ['b']);
  assert.equal(listModules('all').length, 3);
});

test('bad module definitions are refused', () => {
  clearRegistry();
  assert.throws(() => registerModule({ name: 'x', category: 'calm' }), /id/);
  assert.throws(() => registerModule({ id: 'x', category: 'calm' }), /name/);
  assert.throws(() => registerModule({ id: 'x', name: 'X', category: 'sleepy' }), /calm or focus/);
  registerModule({ id: 'x', name: 'X', category: 'calm' });
  assert.throws(() => registerModule({ id: 'x', name: 'X', category: 'calm' }), /twice/);
});

test('reset counters asks only modules that keep a count, and copes with none', () => {
  clearRegistry();
  assert.equal(resetAllCounts(), 0);
  const calls = [];
  registerModule({ id: 'a', name: 'A', category: 'calm', resetCount: () => calls.push('a') });
  registerModule({ id: 'b', name: 'B', category: 'focus' });
  registerModule({ id: 'c', name: 'C', category: 'calm', resetCount: () => calls.push('c') });
  assert.equal(resetAllCounts(), 2);
  assert.deepEqual(calls, ['a', 'c']);
});
