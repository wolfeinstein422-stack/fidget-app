// Fidget spinner logic with no screen code, so it can be tested on its own.
// Numbers you may want to tweak live at the top. Angles are in radians, speeds in radians per second.
export const STORAGE_KEY = 'fidget.spinner.v1';
export const ARMS = 3;
const TURN = Math.PI * 2;

export const MAX_SPEED = TURN * 25;  // 25 turns a second (1,500 per minute) at most
// Slowing down, like a real bearing: a small steady drag plus a part that grows with speed.
// With these, a flick at top speed coasts for about a minute; a gentle one for a few seconds.
export const DRAG_STEADY = 0.33;     // radians per second, every second
export const DRAG_SPEED = 0.05;      // fraction of the speed lost every second
const STOPPED = 0.05;                // slower than this counts as stopped
// A finger on the spinner: still = it brakes; moving = the spinner is dragged along.
const BRAKE = 5;                     // how hard a still finger brakes
const GRIP = 15;                     // how closely a moving finger drags the spinner
const FINGER_STILL = 0.3;            // finger turning slower than this counts as still
// Letting go: a mild flick keeps about the finger's own speed; harder flicks throw it
// faster and faster (a hard flick turns the finger about 4 turns a second and reaches top speed).
// Was 2.5x for every flick, which made even mild flicks very fast on a phone (fixed 2026-12-02).
const FLICK_BOOST = 2;
const FLICK_HARD = 20;
const MIN_FLICK = 0.5;
// How far back to look when measuring how fast the finger turns, and when it counts as stopped.
const SAMPLE_MS = 100;
const STALE_MS = 70;

function store(storage) {
  if (storage) return storage;
  try { return globalThis.localStorage ?? null; } catch { return null; }
}

export function loadTurns(storage) {
  try {
    const n = JSON.parse(store(storage)?.getItem(STORAGE_KEY) ?? 'null')?.turns;
    return Number.isInteger(n) && n >= 0 ? n : 0;
  } catch { return 0; }
}

export function saveTurns(n, storage) {
  const clean = Number.isInteger(n) && n >= 0 ? n : 0;
  try { store(storage)?.setItem(STORAGE_KEY, JSON.stringify({ turns: clean })); } catch { /* full or blocked */ }
  return clean;
}

const clampSpeed = (w) => Math.max(-MAX_SPEED, Math.min(MAX_SPEED, Number.isFinite(w) ? w : 0));

// The smallest difference between two angles, from -half a turn to +half a turn.
export function angleDiff(a, b) {
  let d = (a - b) % TURN;
  if (d > Math.PI) d -= TURN;
  if (d <= -Math.PI) d += TURN;
  return d;
}

// How fast the finger is turning around the middle, from recent samples [{t (ms), a (radians, unwrapped)}].
export function fingerSpeed(samples, now) {
  if (!samples?.length) return 0;
  const last = samples[samples.length - 1];
  if (now - last.t > STALE_MS) return 0; // finger stopped before this moment
  const recent = samples.filter((s) => last.t - s.t <= SAMPLE_MS);
  const first = recent[0];
  const dt = (last.t - first.t) / 1000;
  return dt >= 0.01 ? (last.a - first.a) / dt : 0;
}

// The spinner's speed after a flick at this finger speed.
export function flickSpeed(finger) {
  const f = Number.isFinite(finger) ? finger : 0;
  return clampSpeed(f * (1 + FLICK_BOOST * (f / FLICK_HARD) ** 2));
}

export function createSpin(arms = ARMS) {
  let angle = 0;
  let speed = 0;
  let held = false;
  let finger = 0;
  let push = 0;
  let travelled = 0; // total angle turned, either way, not yet counted as whole turns
  let armStep = TURN / arms;

  return {
    get angle() { return angle; },
    get speed() { return speed; },
    get held() { return held; },
    get moving() { return held || speed !== 0 || push !== 0; },
    hold() { held = true; finger = 0; },
    drag(fingerSpeedNow) { finger = Number.isFinite(fingerSpeedNow) ? fingerSpeedNow : 0; },
    // Let go. A flick that is faster than the spinner (or the other way) sets its new speed.
    letGo(fingerSpeedNow = 0) {
      held = false;
      finger = 0;
      this.fling(flickSpeed(fingerSpeedNow));
    },
    // Throw it at this speed (a flick, or moving the phone): only if that's faster, or the other way.
    // Returns true when the speed changed.
    fling(throwSpeed) {
      const t = clampSpeed(throwSpeed);
      if (Math.abs(t) < MIN_FLICK) return false;
      if (Math.sign(t) !== Math.sign(speed) || Math.abs(t) > Math.abs(speed)) { speed = t; return true; }
      return false;
    },
    // A steady push (radians per second, every second), from holding the phone tilted (F13). 0 = none.
    setPush(by) { push = Number.isFinite(by) ? by : 0; },
    push(by) { speed = clampSpeed(speed + by); },
    stop() { speed = 0; },
    // A different number of arms (F10): only changes how many clicks a turn makes.
    setArms(n) { if (Number.isInteger(n) && n > 0) armStep = TURN / n; },
    // Move time on by dt seconds. Returns how many whole turns and arm passes happened.
    step(dt) {
      const t = Math.max(0, Math.min(0.05, Number(dt) || 0)); // a long pause (hidden app) counts as a short one
      if (held) {
        const pull = Math.abs(finger) > FINGER_STILL ? GRIP : BRAKE;
        speed += (finger - speed) * (1 - Math.exp(-pull * t));
      }
      speed += push * t;
      const drag = (DRAG_STEADY + DRAG_SPEED * Math.abs(speed)) * t;
      speed = Math.sign(speed) * Math.max(0, Math.abs(speed) - drag);
      if (!held && !push && Math.abs(speed) < STOPPED) speed = 0;
      speed = clampSpeed(speed);
      const before = Math.floor(angle / armStep);
      angle += speed * t;
      const passes = Math.abs(Math.floor(angle / armStep) - before);
      if (Math.abs(angle) > TURN * 1e6) angle %= TURN; // keep the number small on very long sessions
      travelled += Math.abs(speed * t);
      const turns = Math.floor(travelled / TURN);
      travelled -= turns * TURN;
      return { turns, passes };
    },
  };
}

export const turnsPerSecond = (speed) => Math.abs(speed) / TURN;
export const perMinute = (speed) => Math.round(turnsPerSecond(speed) * 60);

// What you hear and feel at a speed (turns a second): separate clicks and ticks when slow,
// a quiet whir instead when fast, so the phone never buzzes nonstop. One click per arm.
export function feelFor(tps, arms = ARMS) {
  const s = Math.abs(Number(tps) || 0);
  const perSecond = s * (Number(arms) > 0 ? arms : ARMS);
  return {
    click: s > 0 && perSecond <= 10.5, // up to about 10 clicks a second
    tick: s > 0 && perSecond <= 7.5,   // vibration: up to about 7 ticks a second
    whir: Math.max(0, Math.min(1, (s - 2) / 10)), // 0 = silent, 1 = loudest (still quiet)
  };
}

// How blurred the arms look at a speed (turns a second): 0 = sharp, 1 = a see-through disc.
export function blurFor(tps) {
  return Math.max(0, Math.min(1, (Math.abs(Number(tps) || 0) - 4) / 10));
}
