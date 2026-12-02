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

// A short, soft click made by code (no sound files). pitch 1 = normal; volume 1 = normal.
export function playClick(pitch = 1, volume = 1) {
  if (!loadSettings().sound) return false;
  const ac = audio();
  if (!ac) return false;
  const t = ac.currentTime;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(1800 * pitch, t);
  osc.frequency.exponentialRampToValueAtTime(400 * pitch, t + 0.04);
  gain.gain.setValueAtTime(0.25 * Math.max(0.01, Math.min(1, volume)), t);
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

// A bubble-wrap pop made by code: a short burst of noise plus a tiny low thump.
// pitch 1 = normal; vary it a little so every pop sounds slightly different.
let noise = null;
export function playPop(pitch = 1) {
  if (!loadSettings().sound) return false;
  const ac = audio();
  if (!ac) return false;
  if (!noise) {
    noise = ac.createBuffer(1, Math.floor(ac.sampleRate * 0.06), ac.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
  }
  const t = ac.currentTime;
  const src = ac.createBufferSource();
  src.buffer = noise;
  const band = ac.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.value = 1400 * pitch;
  band.Q.value = 0.9;
  const g1 = ac.createGain();
  g1.gain.setValueAtTime(0.9, t);
  g1.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
  src.connect(band).connect(g1).connect(ac.destination);
  src.start(t);
  const osc = ac.createOscillator();
  const g2 = ac.createGain();
  osc.frequency.setValueAtTime(220 * pitch, t);
  osc.frequency.exponentialRampToValueAtTime(70, t + 0.04);
  g2.gain.setValueAtTime(0.35, t);
  g2.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
  osc.connect(g2).connect(ac.destination);
  osc.start(t);
  osc.stop(t + 0.05);
  return true;
}

// A quiet, steady whir (like a fast spinner's bearing), made by code from soft noise.
// set(level, pitch): level 0 = silent, 1 = loudest (still quiet). Checks the Sound setting
// every time, so switching sound off silences it. stop(): silence it and free it.
export function createWhir() {
  let nodes = null;
  function start(ac) {
    const buf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = ac.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const band = ac.createBiquadFilter();
    band.type = 'bandpass';
    band.Q.value = 1.2;
    const gain = ac.createGain();
    gain.gain.value = 0;
    src.connect(band).connect(gain).connect(ac.destination);
    src.start();
    return { ac, src, band, gain };
  }
  return {
    set(level, pitch = 1) {
      const want = loadSettings().sound ? Math.max(0, Math.min(1, Number(level) || 0)) : 0;
      if (!nodes) {
        if (want === 0) return false;
        const ac = audio();
        if (!ac) return false;
        nodes = start(ac);
      }
      const t = nodes.ac.currentTime;
      nodes.gain.gain.setTargetAtTime(want * 0.08, t, 0.08);
      nodes.band.frequency.setTargetAtTime(500 * Math.max(0.5, Math.min(3, pitch)), t, 0.1);
      return want > 0;
    },
    stop() {
      if (!nodes) return;
      const { ac, src, gain } = nodes;
      nodes = null;
      gain.gain.setTargetAtTime(0, ac.currentTime, 0.03);
      try { src.stop(ac.currentTime + 0.2); } catch { /* already stopped */ }
    },
  };
}
