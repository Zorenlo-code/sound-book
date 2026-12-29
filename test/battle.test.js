import test from 'node:test';
import assert from 'node:assert/strict';
import {STYLES, phrase, renderPhrase, createCrowd, createTurn, noteName, turnAt, pitchAt, rise, INTRO, dusk, panCrop} from '../src/core/battle.js';
import {lick} from '../src/core/licks.js';
import {PAGES} from '../src/core/notebook.js';
import {BUILTINS} from '../src/core/presets.js';

const style = STYLES.clapton;
const GUITARISTS = PAGES.map(p => p.id);

test('every guitarist of the notebook has his own style, played with his own sounds', () => {
  assert.deepEqual(Object.keys(STYLES).sort(), [...GUITARISTS].sort());
  for (const [id, s] of Object.entries(STYLES)) {
    assert.ok(s.ask.length >= 4 && s.answer.length >= 4, id);
    for (const sound of s.sounds) assert.equal(BUILTINS.find(p => p.id === sound)?.page, id, `${id}: ${sound}`);
  }
  assert.equal(new Set(Object.values(STYLES).map(s => [...s.ask, ...s.answer].join())).size, GUITARISTS.length);
});
test('every written lick can be read, stays in its scale and on the neck, and answers come home', () => {
  for (const [id, s] of Object.entries(STYLES)) {
    const inScale = step => s.scale.includes((step % 12 + 12) % 12);
    for (const line of [...s.ask, ...s.answer]) for (const {step, chord, beats, how} of lick(line)) {
      assert.ok(beats > 0, `${id}: ${line}`);
      if (step === null) continue;
      const heard = step + (how.r ? 0 : how.b ?? 0);
      // Outside the scale: only the blues « curl » of a half-step bend, and the low seventh.
      assert.ok(inScale(heard) || how.b === 1 || step === -2 || step === -1, `${id}: ${step} in « ${line} »`);
      const top = s.root + step + Math.max(0, ...chord);
      assert.ok(s.root + step >= 40 && top <= 88, `${id}: ${s.root + step}..${top}`);
    }
    for (const line of s.answer) { const {step, how} = lick(line).at(-1); assert.equal(((step + (how.b ?? 0)) % 12 + 12) % 12, 0, `${id}: ${line}`); }
  }
});
test('a phrase is a question then an answer, one note after another, of playable length', () => {
  for (const [id, s] of Object.entries(STYLES)) for (let seed = 1; seed < 150; seed++) {
    const {notes, seconds} = phrase(s, seed);
    assert.ok(seconds >= 3.5 && seconds <= 16, `${id}, seed ${seed}: ${seconds} s`);
    notes.forEach((n, i) => { if (i) assert.ok(n.at >= notes[i - 1].at + notes[i - 1].dur - 1e-9); });
  }
});
test('the bar dives late in the note, and never before', () => {
  const n = {bend: 0, vib: 0, dive: 7, dur: 1};
  assert.equal(pitchAt(n, 0.2), 0);
  assert.ok(Math.abs(pitchAt(n, 0.99) + 7) < 0.1);
});
test('a chord sounds all its notes at once, and a muted one stops short', () => {
  const rate = 8000, tone = hz => Float32Array.from({length: rate * 2}, (_, i) => Math.sin(2 * Math.PI * hz * i / rate) * 0.3);
  const bank = [{midi: 57, data: tone(220), rate}], note = extra => ({notes: [{midi: 57, at: 0, dur: 1, vel: 1, ...extra}], seconds: 1.2});
  const power = (out, hz) => { let re = 0, im = 0; for (let i = 0; i < rate / 2; i++) { re += out[i] * Math.cos(2 * Math.PI * hz * i / rate); im += out[i] * Math.sin(2 * Math.PI * hz * i / rate); } return Math.hypot(re, im); };
  const single = renderPhrase(note({}), bank, rate), chord = renderPhrase(note({chord: [12]}), bank, rate);
  assert.ok(power(chord, 440) > 20 * power(single, 440));
  const muted = renderPhrase(note({mute: true}), bank, rate);
  assert.ok(Math.max(...muted.subarray(rate * 0.6, rate * 0.7).map(Math.abs)) < 0.02);
});
test('a bend starts on the fretted note and reaches the target; vibrato never goes under it', () => {
  const n = {bend: 2, dur: 1, vib: 0, release: false};
  assert.equal(pitchAt(n, 0), 0);
  assert.equal(pitchAt(n, 0.6), 2);
  assert.ok(pitchAt({...n, release: true}, 0.99) < 0.01);
  for (let t = 0; t < 2; t += 0.01) assert.ok(pitchAt({bend: 0, vib: 0.5, dur: 2}, t) >= 0);
});
test('a slurred note goes on with the same string instead of being picked again', () => {
  const rate = 8000, decay = Float32Array.from({length: rate * 3}, (_, i) => Math.sin(2 * Math.PI * 220 * i / rate) * Math.exp(-3 * i / rate));
  const note = (midi, at, slur) => ({midi, at, dur: 0.5, vel: 1, slur});
  const loud = (out, a) => Math.max(...out.subarray(Math.round(a * rate), Math.round((a + 0.1) * rate)).map(Math.abs));
  const bank = [{midi: 57, data: decay, rate}];
  const picked = renderPhrase({notes: [note(57, 0, false), note(57, 0.5, false)], seconds: 1.2}, bank, rate);
  const slurred = renderPhrase({notes: [note(57, 0, false), note(57, 0.5, true)], seconds: 1.2}, bank, rate);
  assert.ok(loud(picked, 0.52) > 2 * loud(slurred, 0.52));
});
test('the same seed gives the same phrase, another seed another one', () => {
  assert.deepEqual(phrase(style, 4), phrase(style, 4));
  assert.notDeepEqual(phrase(style, 4).notes, phrase(style, 5).notes);
});
test('rendering uses the nearest recorded note, retuned, and stays within full scale', () => {
  const rate = 8000, tone = hz => Float32Array.from({length: rate * 2}, (_, i) => Math.sin(2 * Math.PI * hz * i / rate) * 0.9);
  const bank = [{midi: 57, data: tone(220), rate}];
  const out = renderPhrase({notes: [{midi: 69, at: 0, dur: 1, vel: 1, bend: 0, vib: 0}], seconds: 1.2}, bank, rate);
  assert.equal(out.length, Math.round(1.2 * rate));
  let crossings = 0;
  for (let i = 1; i < rate; i++) if (out[i - 1] < 0 && out[i] >= 0) crossings++;
  assert.ok(Math.abs(crossings - 440) <= 3, `${crossings} Hz`);
  assert.ok(out.every(v => Math.abs(v) <= 1));
  assert.ok(Math.abs(out.at(-1)) < 1e-3, 'ends in silence');
});
test('the turn is over only after the player has played and then stopped', () => {
  const turn = createTurn({silenceMs: 2000});
  for (let t = 0; t < 10000; t += 20) assert.equal(turn.feed(0, 0.02, t), false, 'leaves time to think');
  for (let t = 10000; t < 12000; t += 20) assert.equal(turn.feed(0.1, 0.02, t), false);
  for (let t = 12000; t < 13900; t += 20) assert.equal(turn.feed(0.001, 0.02, t), false, 'a short breath is not the end');
  assert.equal(turn.feed(0.001, 0.02, 14100), true);
});
test('a click shorter than a note does not count as an answer', () => {
  const turn = createTurn({silenceMs: 2000});
  turn.feed(0.2, 0.02, 0);
  for (let t = 20; t < 8000; t += 20) assert.equal(turn.feed(0, 0.02, t), false);
});
test('note names, for the sample files', () => assert.equal(noteName('C#3'), 49));
test('whose side it was at each moment of a battle, for the video', () => {
  const log = [{at: 0, side: 'him'}, {at: 5, side: 'me'}, {at: 11, side: 'him'}];
  assert.deepEqual(turnAt(log, 2), {side: 'him', at: 0, index: 0});
  assert.deepEqual(turnAt(log, 5), {side: 'me', at: 5, index: 1});
  assert.equal(turnAt(log, 30).index, 2);
});

test('a piece of the stage lies flat, springs a little past upright, then stands', () => {
  assert.equal(rise(0, 0.5, 1), 0);
  assert.equal(rise(0.5, 0.5, 1), 0);
  assert.ok(rise(0.7, 0.5, 1) > 0 && rise(0.7, 0.5, 1) < 1);
  assert.ok(Math.max(...Array.from({length: 100}, (_, i) => rise(0.5 + i / 100, 0.5, 1))) > 1.02);
  assert.equal(rise(1.5, 0.5, 1), 1);
  assert.equal(rise(Infinity, 0.5, 1), 1);
});

test('the pop-up opens from the back page to the lights, within three seconds', () => {
  const order = ['page', 'truss', 'amps', 'him', 'me', 'crowd', 'lights'];
  const starts = order.map(k => INTRO[k][0]);
  assert.deepEqual(starts, [...starts].sort((a, b) => a - b));
  assert.ok(Math.max(...order.map(k => INTRO[k][0] + INTRO[k][1])) <= 3);
});

test('the hall darkens little by little, never at once', () => {
  assert.equal(dusk(0), 0);
  assert.equal(dusk(Infinity), 1);
  for (let t = 0.1; t <= 2.2; t += 0.1) {
    assert.ok(dusk(t) > dusk(t - 0.1));
    assert.ok(dusk(t) - dusk(t - 0.1) < 0.1);
  }
});

test('dragging the photo moves it with the finger, never past its edges', () => {
  const crop = {x: 0.5, y: 0.5, zoom: 1};
  panCrop(crop, 30, 0, 300, 0);
  assert.ok(Math.abs(crop.x - 0.4) < 1e-9, 'pulled to the right, it shows more of its left side');
  assert.equal(crop.y, 0.5, 'nothing to move where the photo only just fits');
  panCrop(crop, 1000, -1000, 300, 300);
  assert.deepEqual([crop.x, crop.y], [0, 1]);
});

const seeds = Array.from({length: 200}, (_, i) => i + 1);
test('his playing never leaves a hole: each note lasts until the next one', () => {
  for (const [id, s] of Object.entries(STYLES)) for (const seed of seeds) {
    const {notes, seconds} = phrase(s, seed);
    assert.ok(notes[0].at < 0.15, `${id}: starts late`);
    notes.forEach((n, i) => {
      assert.ok(n.dur <= 2.2, `${id}, seed ${seed}: a note of ${n.dur.toFixed(1)} s dies away before its end`);
      const next = i + 1 < notes.length ? notes[i + 1].at : seconds;
      assert.ok(next - (n.at + n.dur) <= 0.25, `${id}, seed ${seed}: hole of ${(next - n.at - n.dur).toFixed(2)} s`);
    });
  }
});
test('he improvises: from one time to the next, another theme', () => {
  for (const [id, s] of Object.entries(STYLES)) {
    const all = seeds.map(seed => phrase(s, seed).notes.map(n => n.midi));
    assert.ok(new Set(all.map(String)).size >= 195, `${id}: phrases repeat`);
    assert.ok(new Set(all.map(m => String(m.slice(0, 5)))).size >= 80, `${id}: it often starts the same way`);
  }
});
test('what he improvises stays in his scale and on the neck, and comes home', () => {
  for (const [id, s] of Object.entries(STYLES)) for (const seed of seeds) {
    const {notes} = phrase(s, seed), pc = midi => ((midi - s.root) % 12 + 12) % 12;
    for (const n of notes) {
      assert.ok(s.scale.includes(pc(n.midi + (n.release ? 0 : n.bend))) || n.bend === 1, `${id}, seed ${seed}: ${n.midi - s.root} bend ${n.bend}`);
      assert.ok(n.midi >= 40 && n.midi + Math.max(0, ...n.chord ?? []) <= 88, `${id}: ${n.midi}`);
    }
    const last = notes.at(-1);
    assert.equal(pc(last.midi + last.bend), 0, `${id}, seed ${seed}: does not end on the root`);
  }
});

// A player's level, frame by frame: `shape(ms)`; returns when the turn ended.
const ends = (turn, shape, until = 30000) => { for (let t = 0; t < until; t += 20) if (turn.feed(shape(t), 0.018, t)) return t; return null; };
test('he takes over even when the pickups hum louder than the threshold', () => {
  const at = ends(createTurn({floor: 0.03}), t => t > 1000 && t < 4000 ? 0.15 + 0.05 * (t % 300 < 40) : 0.03);
  assert.ok(at > 4000 && at < 6500, `${at}`);
});
test('he hears a player who plays softly', () => {
  const at = ends(createTurn({floor: 0.001}), t => t > 1000 && t < 4000 ? 0.012 : 0.001);
  assert.ok(at > 4000 && at < 6500, `${at}`);
});
test('a last note left ringing does not hold him back', () => {
  const at = ends(createTurn({floor: 0.001}), t => t < 1000 ? 0.001 : t < 3000 ? 0.15 : 0.15 * Math.exp(-(t - 3000) / 4000));
  assert.ok(at > 4000 && at < 8000, `${at}`);
});
test('he does not cut a player who keeps picking', () => {
  assert.equal(ends(createTurn({floor: 0.001}), t => 0.15 * Math.exp(-(t % 600) / 500)), null);
});
test('if he hears nothing at all, he ends up playing anyway', () => {
  const at = ends(createTurn({floor: 0.001}), () => 0.001);
  assert.ok(at >= 14000 && at <= 16000, `${at}`);
});

test('a string is picked again before it dies: no long run of slurs, none after a muted note', () => {
  for (const [id, s] of Object.entries(STYLES)) for (const seed of seeds) {
    const {notes} = phrase(s, seed);
    let picked = notes[0];
    notes.forEach((n, i) => {
      if (!i || !n.slur) { picked = n; return; }
      assert.ok(!picked.mute, `${id}, seed ${seed}: slur after a muted note`);
      assert.ok(n.at + n.dur - picked.at <= 1.5, `${id}, seed ${seed}: one pick for ${(n.at + n.dur - picked.at).toFixed(1)} s`);
    });
  }
});

// ---------- the crowd ----------
const gig = (crowd, side, level, seconds, every, from = 0) => {
  const seen = [];
  for (let ms = from; ms < from + seconds * 1000; ms += 20)
    seen.push(crowd.feed(side, level, every > 0 && (ms - from) % every === 0, ms));
  return seen;
};
const changes = seen => seen.filter((s, i) => i && s.pose !== seen[i - 1].pose).length;

test('crowd: still in silence', () => {
  const seen = gig(createCrowd(), null, 0, 2, 0);
  assert.ok(seen.every(s => s.pose === 0 && s.jump === 0));
});
test('crowd: moves with each note, whether he plays loud or the guitar is weak', () => {
  for (const level of [0.2, 0.012]) {
    const seen = gig(createCrowd(), 'me', level, 4, 400);
    assert.ok(changes(seen) >= 8, `level ${level}: ${changes(seen)} changes of pose`);
    assert.ok(Math.max(...seen.map(s => s.jump)) > 22, `level ${level}: hardly jumps`);
    assert.ok(seen.some(s => s.pose === 2), `level ${level}: never all arms up`);
  }
});
test('crowd: jumps less on soft notes after loud ones, and calms down afterwards', () => {
  const crowd = createCrowd();
  const loud = gig(crowd, 'me', 0.2, 2, 400), soft = gig(crowd, 'me', 0.04, 2, 400, 2000);
  assert.ok(Math.max(...soft.slice(20).map(s => s.jump)) < Math.max(...loud.map(s => s.jump)) * 0.75);
  assert.ok(soft.slice(20).every(s => s.pose !== 2), 'arms all up on soft notes');
  const after = gig(crowd, null, 0, 2, 0, 4000);
  assert.deepEqual(after.at(-1), {pose: 0, jump: 0});
});
test('crowd: does not flicker on very fast playing', () => {
  assert.ok(changes(gig(createCrowd(), 'him', 0.2, 2, 60)) <= 11);
});
test('crowd: cheers when the battle is over', () => {
  const seen = gig(createCrowd(), 'done', 0, 3, 0);
  assert.ok(changes(seen) >= 5 && seen.some(s => s.pose === 2));
});
