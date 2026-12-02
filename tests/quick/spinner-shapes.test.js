import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SHAPES, ARM_CHOICES, DEFAULT_LOOK, LOOK_KEY, cleanLook, loadLook, saveLook, lobeSize, spinnerSvg }
  from '../../modules/spinner/shapes.js';
import { createSpin, feelFor } from '../../modules/spinner/spin.js';

function fakeStorage(start = {}) {
  const data = { ...start };
  return { getItem: (k) => (k in data ? data[k] : null), setItem: (k, v) => { data[k] = String(v); }, data };
}

test('3 shapes and 2 to 6 arms; the choice is remembered and odd saved data falls back to Classic, 3 arms', () => {
  assert.deepEqual([...SHAPES], ['classic', 'blade', 'disc']);
  assert.deepEqual([...ARM_CHOICES], [2, 3, 4, 5, 6]);
  const st = fakeStorage();
  assert.deepEqual(loadLook(st), DEFAULT_LOOK);
  saveLook({ shape: 'blade', arms: 6 }, st);
  assert.deepEqual(loadLook(st), { shape: 'blade', arms: 6 });
  for (const junk of ['{', 'null', '{"shape":"star","arms":3}', '{"shape":"disc","arms":7}', '{"shape":"disc","arms":"4"}', '{"arms":1}']) {
    const l = loadLook(fakeStorage({ [LOOK_KEY]: junk }));
    assert.ok(SHAPES.includes(l.shape) && ARM_CHOICES.includes(l.arms), junk);
  }
  assert.deepEqual(cleanLook({ shape: 'disc', arms: 7 }), { shape: 'disc', arms: 3 });
  assert.deepEqual(loadLook({ getItem() { throw new Error('blocked'); } }), DEFAULT_LOOK);
});

test('every shape draws the right number of arms for 2 to 6, and lobes never overlap', () => {
  for (const n of ARM_CHOICES) {
    const { lobe, bearing } = lobeSize(n);
    const gap = 2 * 98 * Math.sin(Math.PI / n);
    assert.ok(2 * (lobe + 4) <= gap + 0.01, `${n} arms: lobes overlap`);
    assert.ok(bearing >= 14 && bearing < lobe, `${n} arms: bearing size ${bearing}`);
    for (const shape of SHAPES) {
      const svg = spinnerSvg({ shape, arms: n });
      const turns = svg.match(/transform="rotate\(/g)?.length ?? 0;
      assert.ok(turns >= n * 2 && turns % n === 0, `${shape} with ${n} arms draws ${turns} turned parts`);
      assert.ok(!/NaN|undefined/.test(svg), `${shape} ${n}: bad numbers in the picture`);
    }
  }
  const a = spinnerSvg(), b = spinnerSvg();
  assert.notEqual(a.match(/id="(sp\d+)a"/)[1], b.match(/id="(sp\d+)a"/)[1]); // two pictures don't share colours by id
});

test('more arms give more clicks per turn, but the phone still never buzzes nonstop', () => {
  const passes = (arms) => { const s = createSpin(arms); s.push(Math.PI * 2); let p = 0; for (let i = 0; i < 120; i++) p += s.step(1 / 60).passes; return p; };
  assert.ok(passes(6) > passes(3) && passes(3) > passes(2));
  const s = createSpin(3);
  s.setArms(6);
  s.setArms(0); // ignored
  s.push(Math.PI * 2);
  let p = 0; for (let i = 0; i < 60; i++) p += s.step(1 / 60).passes;
  assert.ok(p >= 5, `setArms(6) gave ${p} passes in a turn`);
  for (const arms of ARM_CHOICES) {
    for (const tps of [0.5, 1, 2, 3, 5, 10]) {
      const f = feelFor(tps, arms);
      if (f.tick) assert.ok(tps * arms <= 7.5, `${arms} arms at ${tps}: too many buzzes`);
      if (f.click) assert.ok(tps * arms <= 10.5, `${arms} arms at ${tps}: too many clicks`);
    }
  }
  assert.equal(feelFor(1, 6).tick, true);
  assert.equal(feelFor(2, 6).tick, false);
  assert.equal(feelFor(2, 2).tick, true);
});
