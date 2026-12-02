import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tearSvg, loadCount, saveCount, layoutFor, bubblePos, bubbleAt, pointsBetween, createSheet, MAX_BUBBLES, STORAGE_KEY }
  from '../../modules/bubble-wrap/sheet.js';

function fakeStorage(start = {}) {
  const data = { ...start };
  return { getItem: (k) => (k in data ? data[k] : null), setItem: (k, v) => { data[k] = String(v); }, data };
}

test('a bubble pops once only, and the sheet knows when all are popped', () => {
  const s = createSheet(3);
  assert.equal(s.pop(1), true);
  assert.equal(s.pop(1), false); // no re-pop
  assert.equal(s.isPopped(1), true);
  assert.equal(s.pop(-1), false);
  assert.equal(s.pop(3), false);
  assert.equal(s.pop(1.5), false);
  assert.equal(s.done, false);
  s.pop(0); s.pop(2);
  assert.equal(s.left, 0);
  assert.equal(s.done, true);
});

test('popped count is remembered, and bad saved data starts at 0', () => {
  const st = fakeStorage();
  assert.equal(loadCount(st), 0);
  saveCount(42, st);
  assert.equal(loadCount(st), 42);
  for (const junk of ['{', '{"popped":-3}', '{"popped":"7"}', '{"popped":2.5}', 'null']) {
    assert.equal(loadCount(fakeStorage({ [STORAGE_KEY]: junk })), 0, junk);
  }
  const broken = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('full'); } };
  assert.equal(loadCount(broken), 0);
  assert.doesNotThrow(() => saveCount(5, broken));
});

test('sheet fills a phone screen, stays small on tiny areas and capped on huge ones', () => {
  const phone = layoutFor(380, 640);
  assert.ok(phone.cols >= 6 && phone.rows >= 10, JSON.stringify(phone));
  // the last bubble fits inside the area
  const last = bubblePos(phone.count - 1, phone);
  assert.ok(last.x + phone.size <= 380 + 0.01 && last.y + phone.size <= 640 + 0.01);
  const tiny = layoutFor(0, 0);
  assert.ok(tiny.cols >= 3 && tiny.rows >= 3);
  const huge = layoutFor(4000, 3000);
  assert.ok(huge.count <= MAX_BUBBLES && huge.count > MAX_BUBBLES / 2);
  assert.ok(layoutFor(10, 100000).count <= MAX_BUBBLES);
  assert.ok(layoutFor('junk', NaN).count >= 9);
});

test('finding the bubble under a finger', () => {
  const L = layoutFor(380, 640);
  for (const i of [0, L.cols, L.cols + 1, L.count - 1]) {
    const p = bubblePos(i, L);
    assert.equal(bubbleAt(p.x + L.size / 2, p.y + L.size / 2, L), i);
  }
  assert.equal(bubbleAt(-50, -50, L), -1);
  assert.equal(bubbleAt(1, 1, L), -1); // corner gap between bubbles
});

test('a fast slide is filled in so it pops every bubble on the way', () => {
  const L = layoutFor(380, 640);
  const y = L.size / 2; // along the first row
  const hit = new Set();
  for (const p of pointsBetween({ x: L.size / 2, y }, { x: (L.cols - 0.5) * L.size, y }, L.size / 4)) {
    const i = bubbleAt(p.x, p.y, L);
    if (i >= 0) hit.add(i);
  }
  assert.equal(hit.size, L.cols);
  assert.equal(pointsBetween({ x: 0, y: 0 }, { x: 0, y: 0 }, 10).length, 1);
});

test('torn look: random angle each time, and stays inside the bubble picture', () => {
  const seq = (vals) => { let i = 0; return () => vals[i++ % vals.length]; };
  const low = tearSvg(seq([0])), high = tearSvg(seq([0.999]));
  assert.notEqual(low.turn, high.turn);
  for (const t of [low, high, tearSvg()]) {
    assert.ok(t.turn >= 0 && t.turn <= 360);
    assert.match(t.markup, new RegExp(`rotate\\(${t.turn}deg\\)`));
    const nums = [...t.markup.matchAll(/points="([^"]+)"/g)].flatMap((m) => m[1].split(/[ ,]/).map(Number));
    assert.ok(nums.length > 10 && nums.every((n) => n >= 0 && n <= 100), 'points inside 0..100');
  }
});
