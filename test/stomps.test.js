import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Octaver, AutoWah} from '../src/core/stomp-core.js';
import {withExtras} from '../src/core/stompboxes.js';

const SR = 48000;
const sine = (hz, n, a = 0.3) => Float32Array.from({length: n}, (_, i) => a * Math.sin(2 * Math.PI * hz * i / SR));
const power = (x, hz) => {
  let re = 0, im = 0;
  for (let i = 0; i < x.length; i++) { re += x[i] * Math.cos(2 * Math.PI * hz * i / SR); im += x[i] * Math.sin(2 * Math.PI * hz * i / SR); }
  return Math.hypot(re, im) / x.length;
};

test('the octaver adds the note one octave down', () => {
  const o = new Octaver(SR), x = sine(220, SR), y = x.map(v => o.run(v, 1)).slice(SR / 2);
  assert.ok(power(y, 110) > 10 * power(x.slice(SR / 2), 110) + 0.02);
});
test('the auto-wah opens when the string is hit harder', () => {
  const soft = new AutoWah(SR), hard = new AutoWah(SR);
  for (const v of sine(220, 9600, 0.02)) soft.run(v, 0.5, 0.5);
  for (const v of sine(220, 9600, 0.4)) assert.ok(Number.isFinite(hard.run(v, 0.5, 0.5)));
  assert.ok(hard.hz > soft.hz * 2);
});
test('a sound saved before the new pedals gets them, all off, and keeps what it has', () => {
  const old = withExtras({id: 'a'});
  assert.equal(old.stomp.active, null);
  assert.ok(!old.rat.on && !old.tape.on);
  const kept = withExtras({stomp: {active: 'ds1', ds1: {pos: 1}}, rat: {on: true}});
  assert.equal(kept.stomp.ds1.pos, 1); assert.equal(kept.stomp.ds1.tone, 0.5);
  assert.equal(kept.rat.on, true); assert.equal(kept.rat.amount, 0.5);
});
