import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FEELS, feelPattern, createWhir, playClick } from '../../js/feedback.js';
import { digitsFor } from '../../js/odometer.js';

test('named vibration feels exist and are short', () => {
  for (const name of ['tick', 'tap', 'doubleTap', 'thud', 'nudge']) {
    const p = [].concat(feelPattern(name));
    assert.ok(p.every((n) => Number.isInteger(n) && n > 0 && n <= 100), name);
  }
  assert.equal(feelPattern(20), 20);
  assert.deepEqual(feelPattern([5, 5]), [5, 5]);
  assert.throws(() => feelPattern('earthquake'), /Unknown feel/);
  assert.ok(Object.isFrozen(FEELS));
});

test('odometer digits: normal, zero padding and extremes', () => {
  assert.deepEqual(digitsFor(128, 4), [0, 1, 2, 8]);
  assert.deepEqual(digitsFor(0, 3), [0, 0, 0]);
  assert.deepEqual(digitsFor(-5, 2), [0, 0]);
  assert.deepEqual(digitsFor('junk', 2), [0, 0]);
  assert.deepEqual(digitsFor(12345, 4), [9, 9, 9, 9]); // stops at the top instead of wrapping
  assert.deepEqual(digitsFor(3.9, 2), [0, 3]);
});

test('the spinner whir and quiet clicks are safe where sound is not available', () => {
  const w = createWhir();
  assert.equal(w.set(1, 2), false);
  assert.equal(w.set(0), false);
  w.stop(); w.stop();
  assert.equal(playClick(1, 0.4), false);
});
