// Sound and vibration for every module. Always checks Settings first.
import { loadSettings } from './settings.js';

// Named vibration "feels" shared by every module (idea from lochie/web-haptics, MIT).
export const FEELS = Object.freeze({
  tick: 8,             // lightest: filter buttons, small UI
  tap: 15,             // a normal press
  doubleTap: [15, 60, 15],
  thud: 35,            // something heavy landing
  nudge: [30, 40, 12], // "not yet" / can't do that
});

export function feelPattern(feel) {
  if (typeof feel === 'number' || Array.isArray(feel)) return feel;
  if (!(feel in FEELS)) throw new Error(`Unknown feel: ${feel}`);
  return FEELS[feel];
}

let ctx = null;
function audio() {
  const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!AC) return null;
  if (!ctx) ctx = new AC();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

// A short, soft click made by code (no sound files). pitch 1 = normal.
export function playClick(pitch = 1) {
  if (!loadSettings().sound) return false;
  const ac = audio();
  if (!ac) return false;
  const t = ac.currentTime;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(1800 * pitch, t);
  osc.frequency.exponentialRampToValueAtTime(400 * pitch, t + 0.04);
  gain.gain.setValueAtTime(0.25, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
  osc.connect(gain).connect(ac.destination);
  osc.start(t);
  osc.stop(t + 0.07);
  return true;
}

export function buzz(feel = 'tap') {
  const pattern = feelPattern(feel);
  if (!loadSettings().vibration) return false;
  if (typeof navigator === 'undefined' || !navigator.vibrate) return false;
  return navigator.vibrate(pattern);
}
