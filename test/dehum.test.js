import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dehum} from '../src/core/dehum.js';
const SR = 44100;
function gainDb(hz) {
  const d = new Dehum(SR), x = Float32Array.from({length: SR * 4}, (_, i) => Math.sin(2 * Math.PI * hz * i / SR)), y = new Float32Array(x.length);
  d.process(x, y);
  const rms = a => Math.sqrt(a.subarray(SR * 2).reduce((s, v) => s + v * v, 0) / (a.length - SR * 2));
  return 20 * Math.log10(rms(y) / rms(x));
}
test('mains harmonics are removed', () => { for (const hz of [50, 100, 200, 1200, 2000, 4000]) assert.ok(gainDb(hz) < -20, `${hz}: ${gainDb(hz)}`); });
test('guitar notes pass', () => {
  for (const hz of [82.4, 110, 146.8, 246.9, 329.6, 659.3, 1318.5]) assert.ok(gainDb(hz) > -1, `${hz}: ${gainDb(hz)}`);
  assert.ok(gainDb(98) > -2.5);
});
