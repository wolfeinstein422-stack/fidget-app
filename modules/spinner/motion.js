// F13: spin the spinner by moving the phone. Logic only, so it can be tested without a phone.
// The phone tells us (Chrome on Android, "devicemotion" and "deviceorientation"):
// - how fast it is turning, in degrees a second (rotationRate: alpha = twisting flat like a
//   steering wheel, beta and gamma = flicking it forwards/back or sideways);
// - how hard it is being moved, in m/s² (acceleration, without gravity);
// - how far it is tilted left or right, in degrees (gamma, from deviceorientation).
import { flickSpeed } from './spin.js';

const DEG = Math.PI / 180;
export const TWIST_MIN = 60;      // degrees a second: slower twists are ignored (hand wobble)
export const SHAKE_MIN = 6;       // m/s²: gentler movement is ignored (walking, holding)
const SHAKE_GAIN = 0.8;
export const FLICK_MIN = 120;     // degrees a second for a forwards/sideways flick of the phone
const FLICK_GAIN = 1 / 60;
export const TILT_MIN = 8;        // degrees: flatter than this counts as flat
const TILT_GAIN = 1.5;            // push at a 90 degree tilt, radians a second, every second
const COOLDOWN_MS = 400;          // after a twist, ignore the twist back the other way for this long

// Twisting the phone clockwise (as you look at the screen) spins the spinner clockwise.
// The phone reports clockwise as a negative alpha. Returns the speed to throw it at (0 = none).
export function twistSpeed(alpha) {
  const a = Number(alpha) || 0;
  if (Math.abs(a) < TWIST_MIN) return 0;
  return flickSpeed(-a * DEG);
}

// A shake, or a flick of the phone forwards or sideways: no clear direction, so only a strength.
// Returns the speed (0 or more) to throw it at in the way it's already going.
export function shakeSpeed(accel, flickRate = 0) {
  const fromShake = Math.max(0, (Number(accel) || 0) - SHAKE_MIN) * SHAKE_GAIN;
  const fromFlick = Math.max(0, (Number(flickRate) || 0) - FLICK_MIN) * FLICK_GAIN;
  return Math.abs(flickSpeed(Math.max(fromShake, fromFlick)));
}

// Holding the phone tilted right pushes the spinner clockwise; left, the other way.
export function tiltPush(gamma) {
  const g = Math.max(-90, Math.min(90, Number(gamma) || 0));
  if (Math.abs(g) < TILT_MIN) return 0;
  return TILT_GAIN * Math.sin(g * DEG);
}

// Joins the phone's readings to a spinner. Each method returns true when the spinner was changed.
export function createMotion(spin) {
  let lastTwist = 0, lastTwistAt = -Infinity;
  return {
    // One "devicemotion" reading: rate = { alpha, beta, gamma } in degrees a second; accel = { x, y, z }.
    move(rate, accel, now) {
      let changed = false;
      const twist = twistSpeed(rate?.alpha);
      const backSoon = twist && Math.sign(twist) !== Math.sign(lastTwist) && now - lastTwistAt < COOLDOWN_MS;
      if (twist && !backSoon && spin.fling(twist)) { changed = true; lastTwist = twist; lastTwistAt = now; }
      else if (twist && Math.sign(twist) === Math.sign(lastTwist)) lastTwistAt = now;
      const strength = Math.hypot(Number(accel?.x) || 0, Number(accel?.y) || 0, Number(accel?.z) || 0);
      const flick = Math.hypot(Number(rate?.beta) || 0, Number(rate?.gamma) || 0);
      const shake = shakeSpeed(strength, flick);
      if (shake && spin.fling((Math.sign(spin.speed) || 1) * shake)) changed = true;
      return changed;
    },
    // One "deviceorientation" reading: gamma = left/right tilt in degrees.
    tilt(gamma) {
      const p = tiltPush(gamma);
      spin.setPush(p);
      return p !== 0;
    },
    stop() { spin.setPush(0); },
  };
}
