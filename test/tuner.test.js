import test from 'node:test';
import assert from 'node:assert/strict';
import {detectPitch, readPitch, TUNINGS} from '../src/core/tuner.js';

const RATE = 48000;
// A plucked-string-like wave: the harmonics can be louder than the fundamental.
const wave = (hz, parts = [1, 0.6, 0.4, 0.2], amp = 0.2, n = 4096) =>
  Float32Array.from({length: n}, (_, i) => amp * parts.reduce((s, a, k) => s + a * Math.sin(2 * Math.PI * hz * (k + 1) * i / RATE + k), 0));
const cents = (a, b) => 1200 * Math.log2(a / b);

test('finds every open string, standard and detuned, within 2 cents', () => {
  for (const t of Object.values(TUNINGS)) for (const midi of t.strings) {
    const hz = 440 * 2 ** ((midi - 69) / 12);
    for (const off of [-30, 0, 30]) {
      const played = hz * 2 ** (off / 1200), found = detectPitch(wave(played), RATE);
      assert.ok(found && Math.abs(cents(found, played)) < 2, `${t.label} ${midi} ${off}: ${found} for ${played}`);
    }
  }
});

test('a weak fundamental is not mistaken for its octave', () => {
  const found = detectPitch(wave(82.41, [0.25, 1, 0.5, 0.3]), RATE);
  assert.ok(Math.abs(cents(found, 82.41)) < 3, String(found));
});

test('silence and noise give nothing', () => {
  assert.equal(detectPitch(new Float32Array(4096), RATE), null);
  let seed = 1;
  const noise = Float32Array.from({length: 4096}, () => { seed = seed * 16807 % 2147483647; return (seed / 2147483647 - 0.5) * 0.3; });
  assert.equal(detectPitch(noise, RATE), null);
});

test('names the nearest string and says how far it is', () => {
  const r = readPitch(110 * 2 ** (-12 / 1200), 'standard');
  assert.deepEqual([r.string, r.name, r.letter, Math.round(r.cents)], [1, 'La', 'A', -12]);
  const flat = readPitch(77.78, 'eflat');
  assert.deepEqual([flat.string, flat.name], [0, 'Mi♭']);
  assert.ok(Math.abs(flat.cents) < 1);
});

test('a chosen string stays chosen, however far the note is', () => {
  const r = readPitch(98, 'standard', 1);
  assert.equal(r.string, 1);
  assert.ok(r.cents < -150);
});
