import { test } from 'node:test';
import assert from 'node:assert/strict';
import { twistSpeed, shakeSpeed, tiltPush, createMotion, TWIST_MIN, SHAKE_MIN, TILT_MIN } from '../../modules/spinner/motion.js';
import { createSpin, perMinute, MAX_SPEED } from '../../modules/spinner/spin.js';

const run = (spin, seconds) => { for (let i = 0; i < seconds * 60; i++) spin.step(1 / 60); };

test('twisting the phone: clockwise spins clockwise, faster twists spin faster, wobbles are ignored', () => {
  assert.equal(twistSpeed(TWIST_MIN - 1), 0);
  assert.equal(twistSpeed(-(TWIST_MIN - 1)), 0);
  assert.ok(twistSpeed(-300) > 0, 'clockwise twist (negative alpha) should spin clockwise');
  assert.ok(twistSpeed(300) < 0);
  const speeds = [-200, -500, -900, -1500].map(twistSpeed);
  for (let i = 1; i < speeds.length; i++) assert.ok(speeds[i] > speeds[i - 1]);
  assert.ok(perMinute(twistSpeed(-200)) < 150, `slow twist gives ${perMinute(twistSpeed(-200))} per minute`);
  assert.equal(twistSpeed(-1e6), MAX_SPEED);
  assert.equal(twistSpeed(NaN), 0);
});

test('shaking or flicking the phone: stronger is faster, gentle movement is ignored', () => {
  assert.equal(shakeSpeed(SHAKE_MIN - 0.5, 0), 0);
  assert.equal(shakeSpeed(3, 100), 0); // walking-type movement
  const s = [10, 20, 35].map((a) => shakeSpeed(a));
  assert.ok(s[0] > 0 && s[1] > s[0] && s[2] > s[1]);
  assert.ok(shakeSpeed(0, 1200) > shakeSpeed(0, 400));
  assert.ok(perMinute(shakeSpeed(10)) < 150, `gentle shake gives ${perMinute(shakeSpeed(10))} per minute`);
  assert.equal(shakeSpeed('junk', undefined), 0);
});

test('tilting: right pushes clockwise, left the other way, flat does nothing, and the push is gentle', () => {
  assert.equal(tiltPush(TILT_MIN - 1), 0);
  assert.ok(tiltPush(30) > 0 && tiltPush(-30) < 0);
  assert.ok(tiltPush(60) > tiltPush(30));
  assert.equal(tiltPush(500), tiltPush(90));
  const s = createSpin();
  const m = createMotion(s);
  assert.equal(m.tilt(30), true);
  run(s, 30);
  const steady = perMinute(s.speed);
  assert.ok(s.speed > 0 && steady < 200, `held at 30 degrees it turns at ${steady} per minute`);
  assert.equal(m.tilt(2), false); // back to flat: it coasts and stops
  run(s, 60);
  assert.equal(s.speed, 0);
  assert.equal(s.moving, false);
});

test('a twist sets the direction; the twist back straight after is ignored; a shake keeps the direction', () => {
  const s = createSpin();
  const m = createMotion(s);
  assert.equal(m.move({ alpha: -600 }, null, 1000), true);
  const after = s.speed;
  assert.ok(after > 0);
  assert.equal(m.move({ alpha: 700 }, null, 1200), false); // wrist coming back
  assert.equal(s.speed, after);
  assert.equal(m.move({ alpha: 900 }, null, 2000), true); // a real twist the other way, later
  assert.ok(s.speed < 0);
  s.stop();
  assert.equal(m.move({ alpha: 0, beta: 0, gamma: 0 }, { x: 0, y: 25, z: 0 }, 3000), true);
  assert.ok(s.speed > 0, 'a shake from still spins clockwise');
  s.stop(); s.push(-3);
  m.move(null, { x: 30, y: 0, z: 0 }, 4000);
  assert.ok(s.speed < -3, 'a shake keeps the way it was going');
  assert.equal(m.move(null, { x: 1, y: 1, z: 1 }, 5000), false); // holding the phone normally
  assert.equal(m.move(undefined, undefined, 6000), false);
});
