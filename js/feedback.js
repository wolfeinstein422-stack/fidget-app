// Sound and vibration for every module. Always checks Settings first.
import { loadSettings } from './settings.js';

let ctx = null;
function audio() {
  const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!AC) return null;
  if (!ctx) ctx = new AC();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

// A short, soft click made by code (no sound files).
export function playClick() {
  if (!loadSettings().sound) return false;
  const ac = audio();
  if (!ac) return false;
  const t = ac.currentTime;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(1800, t);
  osc.frequency.exponentialRampToValueAtTime(400, t + 0.04);
  gain.gain.setValueAtTime(0.25, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
  osc.connect(gain).connect(ac.destination);
  osc.start(t);
  osc.stop(t + 0.07);
  return true;
}

export function buzz(pattern = 25) {
  if (!loadSettings().vibration) return false;
  if (typeof navigator === 'undefined' || !navigator.vibrate) return false;
  return navigator.vibrate(pattern);
}
