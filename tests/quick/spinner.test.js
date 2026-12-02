import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSpin, flickSpeed, fingerSpeed, angleDiff, feelFor, blurFor, loadTurns, saveTurns, perMinute,
  MAX_SPEED, STORAGE_KEY } from '../../modules/spinner/spin.js';

const TURN = Math.PI * 2;
function fakeStorage(start = {}) {
  const data = { ...start };
  return { getItem: (k) => (k in data ? data[k] : null), setItem: (k, v) => { data[k] = String(v); }, data };
}
// Let it coast at 60 frames a second; returns seconds until it stops and whole turns counted.
function coast(spin, limit = 300) {
  let t = 0, turns = 0;
  while (spin.speed !== 0 && t < limit) { turns += spin.step(1 / 60).turns; t += 1 / 60; }
  return { t, turns };
}

test('a hard flick coasts about a minute, a gentle one a few seconds, and both stop by themselves', () => {
  const hard = createSpin();
  hard.letGo(100);
  assert.equal(hard.speed, MAX_SPEED);
  const h = coast(hard);
  assert.ok(h.t > 45 && h.t < 75, `hard flick stopped after ${h.t.toFixed(1)}s`);
  assert.ok(h.turns > 250, `only ${h.turns} turns`);
  const gentle = createSpin();
  gentle.letGo(2);
  const g = coast(gentle);
  assert.ok(g.t > 2 && g.t < 20, `gentle flick stopped after ${g.t.toFixed(1)}s`);
  assert.ok(g.t < h.t / 3);
  assert.equal(gentle.moving, false);
});

// Bug 2026-12-02 (owner, on their phone): even a mild flick made it spin very fast.
// A mild flick turns the finger about one turn a second (6 radians a second) or less.
test('a mild flick spins it slowly, and only a hard flick reaches top speed', () => {
  for (const finger of [2, 4, 6]) {
    const perMin = perMinute(flickSpeed(finger));
    assert.ok(perMin <= 120, `mild flick (${finger}) spins at ${perMin} per minute`);
  }
  assert.ok(perMinute(flickSpeed(15)) <= 400, `medium flick spins at ${perMinute(flickSpeed(15))} per minute`);
  assert.equal(flickSpeed(30), MAX_SPEED);
});

test('harder flicks spin faster, either way round, never past the top speed', () => {
  const speeds = [1, 3, 8, 15, 30].map(flickSpeed);
  for (let i = 1; i < speeds.length; i++) assert.ok(speeds[i] >= speeds[i - 1]);
  assert.equal(flickSpeed(-8), -flickSpeed(8));
  assert.equal(flickSpeed(1e9), MAX_SPEED);
  assert.equal(flickSpeed(NaN), 0);
  const s = createSpin();
  s.push(1e9);
  assert.equal(s.speed, MAX_SPEED);
});

test('a still finger brakes it to a stop; a moving finger drags it along', () => {
  const s = createSpin();
  s.letGo(30);
  s.hold();
  s.drag(0);
  for (let i = 0; i < 120; i++) s.step(1 / 60); // two seconds
  assert.ok(Math.abs(s.speed) < 0.5, `still spinning at ${s.speed}`);
  s.letGo(0); // lifting a still finger doesn't throw it
  coast(s);
  assert.equal(s.speed, 0);
  s.hold();
  s.drag(10);
  for (let i = 0; i < 30; i++) s.step(1 / 60);
  assert.ok(s.speed > 8 && s.speed <= 10, `dragged to ${s.speed}`);
});

test('letting go: a weaker flick the same way keeps its speed, a flick the other way reverses it', () => {
  const s = createSpin();
  s.letGo(20);
  const fast = s.speed;
  s.hold(); s.letGo(1);
  assert.equal(s.speed, fast);
  s.hold(); s.letGo(-5);
  assert.equal(s.speed, flickSpeed(-5));
});

test('turns and arm passes are counted, and a long pause counts as a short one', () => {
  const s = createSpin(3);
  s.push(TURN); // one turn a second
  let turns = 0, passes = 0;
  for (let i = 0; i < 60; i++) { const r = s.step(1 / 60); turns += r.turns; passes += r.passes; }
  assert.equal(turns, 0); // slows a little, so just under one turn in the first second
  assert.equal(passes, 2);
  const r = s.step(3600); // app hidden for an hour
  assert.ok(r.turns <= 1);
  const back = createSpin(3);
  back.push(-TURN * 2);
  let p = 0; for (let i = 0; i < 60; i++) p += back.step(1 / 60).passes;
  assert.ok(p >= 5, `turning backwards counted ${p} passes`);
});

test('finger speed comes from the last moments, and is 0 once the finger stops', () => {
  const samples = [{ t: 0, a: 0 }, { t: 50, a: 0.5 }, { t: 100, a: 1 }];
  assert.ok(Math.abs(fingerSpeed(samples, 110) - 10) < 1e-9);
  assert.equal(fingerSpeed(samples, 300), 0);
  assert.equal(fingerSpeed([], 0), 0);
  assert.equal(fingerSpeed([{ t: 0, a: 0 }], 5), 0);
  assert.ok(Math.abs(angleDiff(0.1, TURN - 0.1) - 0.2) < 1e-9); // across the top it doesn't jump a whole turn
  assert.ok(Math.abs(angleDiff(TURN - 0.1, 0.1) + 0.2) < 1e-9);
});

test('slow: clicks and ticks; fast: a whir and no buzzing; blur only when fast', () => {
  assert.deepEqual(feelFor(0), { click: false, tick: false, whir: 0 });
  assert.equal(feelFor(1).tick, true);
  assert.equal(feelFor(1).whir, 0);
  assert.equal(feelFor(10).tick, false);
  assert.equal(feelFor(10).click, false);
  assert.ok(feelFor(10).whir > 0.5);
  assert.equal(feelFor(100).whir, 1);
  assert.equal(blurFor(1), 0);
  assert.equal(blurFor(-30), 1);
  assert.equal(perMinute(TURN), 60);
});

test('turns are remembered, and bad saved data starts at 0', () => {
  const st = fakeStorage();
  assert.equal(loadTurns(st), 0);
  saveTurns(1234, st);
  assert.equal(loadTurns(st), 1234);
  for (const junk of ['{', '{"turns":-3}', '{"turns":"7"}', '{"turns":2.5}', 'null']) {
    assert.equal(loadTurns(fakeStorage({ [STORAGE_KEY]: junk })), 0, junk);
  }
  assert.equal(saveTurns(-1, st), 0);
  assert.equal(loadTurns({ getItem() { throw new Error('blocked'); } }), 0);
});
