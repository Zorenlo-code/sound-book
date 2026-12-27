import {test} from 'node:test';
import assert from 'node:assert/strict';
import {LooperCore} from '../src/core/looper-core.js';
import {encodeWav} from '../src/core/wav.js';
import {tapLatency} from '../src/core/latency.js';
import {PATTERNS, renderBar, pcm} from '../src/core/drums.js';
import {readFileSync} from 'node:fs';

const SR = 800, BPM = 120; // 400 samples per beat, 1600 per bar
const BAR = 1600;
function run(core, n, input = () => 0) {
  const out = new Float32Array(n), base = core.clock;
  for (let i = 0; i < n; i += 128) {
    const len = Math.min(128, n - i);
    const a = new Float32Array(len).map((_, k) => input(base + i + k));
    const o = new Float32Array(len); core.process(a, o); out.set(o, i);
  }
  return out;
}
const make = (opts = {}) => { const c = new LooperCore(SR); c.config({bpm: BPM, bars: 1, latency: 0, click: false, ...opts}); return c; };

test('count-in of one bar, then records exactly the chosen bars', () => {
  const c = make(); c.record(0);
  run(c, BAR); assert.equal(c.state, 'recording');
  run(c, BAR, () => 0.5);
  assert.equal(c.state, 'playing'); assert.equal(c.length, BAR);
  assert.ok(c.tracks[0].data.every(v => v === 0.5));
});
test('latency: a note played on what is heard lands on the beat', () => {
  const c = make({latency: 100}); c.record(0);
  run(c, BAR * 2 + 200, t => (t === BAR + 400 + 100 ? 1 : 0));
  assert.equal(c.tracks[0].data[400], 1);
});
test('free length is rounded to whole bars', () => {
  const c = make({bars: 0}); c.record(0);
  run(c, BAR); run(c, BAR * 2 - 60, () => 0.1); c.stopRecord(); run(c, 200, () => 0.1);
  assert.equal(c.length, BAR * 2); assert.equal(c.state, 'playing');
});
test('cancel during count-in leaves nothing', () => {
  const c = make(); c.record(0); run(c, 100); c.stopRecord();
  assert.equal(c.state, 'stopped'); assert.equal(c.length, 0); assert.equal(c.tracks[0].data, null);
});
test('overdub adds a layer and undo removes it', () => {
  const c = make(); c.record(0); run(c, BAR * 2, () => 0.25);
  c.record(0); run(c, BAR * 2 + 10, () => 0.25);
  assert.equal(c.state, 'playing'); assert.equal(c.tracks[0].data[800], 0.5);
  c.undo(0); assert.equal(c.tracks[0].data[800], 0.25);
});
test('stopping transport mid-overdub keeps the earlier take undoable', () => {
  const c = make(); c.record(0); run(c, BAR * 2, () => 0.25);
  c.record(0); run(c, BAR, () => 0.25); c.stop(); c.undo(0);
  assert.ok(c.tracks[0].data.every(v => v === 0.25));
});
test('mute and solo', () => {
  const c = make();
  c.load([{index: 0, data: new Float32Array(BAR).fill(0.1)}, {index: 1, data: new Float32Array(BAR).fill(0.2)}]);
  c.play(); assert.ok(Math.abs(run(c, 128)[0] - 0.3) < 1e-6);
  c.track(0, {mute: true}); assert.ok(Math.abs(run(c, 128)[0] - 0.2) < 1e-6);
  c.track(0, {mute: false, solo: true}); assert.ok(Math.abs(run(c, 128)[0] - 0.1) < 1e-6);
});
test('tempo is locked once a track exists', () => {
  const c = make(); c.record(0); run(c, BAR * 2);
  c.config({bpm: 90}); assert.equal(c.bpm, BPM);
  c.clear(0); assert.equal(c.length, 0); c.config({bpm: 90}); assert.equal(c.bpm, 90);
});
test('click and drums are heard but never recorded', () => {
  const c = make({click: true}); c.record(0);
  const out = run(c, BAR * 2);
  assert.ok(out.some(v => v !== 0)); assert.ok(c.tracks[0].data.every(v => v === 0));
});
test('wav header and samples', () => {
  const b = new DataView(encodeWav([Float32Array.from([0, 1, -1, 2])], 48000).buffer);
  assert.equal(b.getUint32(24, true), 48000); assert.equal(b.getUint16(22, true), 1);
  assert.equal(b.getUint32(40, true), 8); assert.equal(b.getInt16(46, true), 32767); assert.equal(b.getInt16(50, true), 32767);
});
test('tap latency is the median offset to the nearest beat', () => {
  assert.equal(tapLatency([1210, 1612, 2008], 400, 0), 10);
  assert.equal(tapLatency([410, 812], 400, 0), 11);
  assert.equal(tapLatency([], 400, 0), null);
});
const hit = name => pcm(readFileSync(new URL(`../assets/drums/${name}.wav`, import.meta.url)));
const KITS = Object.fromEntries(['rock', 'jazz'].map(kit => [kit, Object.fromEntries(Object.entries({k: 2, s: 3, h: 3})
  .map(([drum, n]) => [drum, Array.from({length: n}, (_, i) => hit(`${kit}-${drum}${i}`))]))]));

test('each drum pattern renders one bar of sound', () => {
  for (const name of Object.keys(PATTERNS)) {
    const bar = renderBar(name, 8000, 120, KITS);
    assert.equal(bar.length, 16000);
    assert.ok(bar.some(v => Math.abs(v) > 0.1), name);
    assert.ok(bar.every(v => Math.abs(v) <= 1), name);
  }
});

test('wah: off by default, parked position maps to a frequency', async () => {
  const {complete, wahHz} = await import('../src/core/presets.js');
  assert.deepEqual(complete({id: 'x', name: 'x'}).wah, {on: false, pos: 0.5});
  assert.equal(Math.round(wahHz(0)), 400);
  assert.equal(Math.round(wahHz(0.5)), 938);
  assert.equal(Math.round(wahHz(1)), 2200);
});

const play = async (perSecond, seconds = 3) => {
  const {createActivity} = await import('../src/core/activity.js');
  const a = createActivity(); let out;
  for (let t = 0; t < seconds * 1000; t += 16) out = a.feed(0.02 + 0.2 * Math.exp(-(t % (1000 / perSecond)) / 60), t);
  return {out, a};
};
test('the guitarist moves faster when the notes come faster', async () => {
  const slow = (await play(2)).out, fast = (await play(8)).out;
  assert.ok(slow.playing && fast.playing);
  assert.ok(Math.abs(slow.rate - 2) < 0.8, 'slow ' + slow.rate);
  assert.ok(Math.abs(fast.rate - 8) < 1.5, 'fast ' + fast.rate);
  assert.ok(fast.fps > slow.fps + 6);
});
test('the guitarist stops when the notes stop', async () => {
  const {a} = await play(4);
  assert.equal(a.feed(0.001, 3400).fps, 0);
});
test('notebook knobs read and write the preset', async () => {
  const {MODULES} = await import('../src/core/notebook.js');
  const {BUILTINS, complete} = await import('../src/core/presets.js');
  const p = complete(structuredClone(BUILTINS[0]));
  for (const m of MODULES) for (const k of m.knobs) {
    const v = k.read(p);
    assert.ok(v >= k.min && v <= k.max, `${m.id}.${k.id}=${v}`);
    k.write(p, k.max); assert.equal(k.read(p), k.max, `${m.id}.${k.id}`);
    k.write(p, v); assert.equal(k.read(p), v, `${m.id}.${k.id}`);
  }
  for (const m of MODULES.filter(m => m.toggle)) { const was = m.on(p); m.toggle(p); assert.equal(m.on(p), !was, m.id); m.toggle(p); assert.equal(m.on(p), was, m.id); }
});

test('each page of the notebook has its sounds, within reach of its knobs', async () => {
  const {PAGES} = await import('../src/core/notebook.js');
  const {BUILTINS, complete} = await import('../src/core/presets.js');
  assert.deepEqual(BUILTINS.filter(p => p.page === 'gilmour').map(p => p.name), ['Shine On Clean', 'Wall Crunch', 'Time Fuzz', 'Numb Lead']);
  for (const preset of BUILTINS) {
    const page = PAGES.find(p => p.id === preset.page), p = complete(structuredClone(preset));
    for (const m of page.modules) for (const k of m.knobs) assert.ok(k.read(p) >= k.min && k.read(p) <= k.max, `${preset.id} ${m.id}.${k.id}=${k.read(p)}`);
  }
  assert.deepEqual(BUILTINS.filter(p => p.page === 'slash').map(p => [p.name, p.amp, p.mod.type, p.delay.on]),
    [['Intro claire', 'jcm', 'chorus', false], ['Refrains', 'jcm', 'off', false], ['Solos', 'jcm', 'off', true]]);
  for (const page of PAGES) assert.equal(BUILTINS.find(p => p.id === page.sound).page, page.id);
  assert.equal(complete({id: 'user-1', name: 'ancien'}).page, 'money');
});
test('the gate switch turns the gate off and brings its threshold back', async () => {
  const {PAGES} = await import('../src/core/notebook.js');
  const {BUILTINS, complete} = await import('../src/core/presets.js');
  const p = complete(structuredClone(BUILTINS.find(x => x.id === 'love'))), gate = PAGES.find(x => x.id === 'vai').modules.find(m => m.id === 'gate');
  gate.toggle(p); assert.equal(p.gate, -90); assert.equal(gate.on(p), false);
  gate.toggle(p); assert.equal(p.gate, -60);
});

test('each new note is reported once', async () => {
  const {createActivity} = await import('../src/core/activity.js');
  const a = createActivity();
  assert.deepEqual([[0, 0], [0.2, 20], [0.2, 40], [0.05, 120], [0.2, 140]].map(([v, t]) => a.feed(v, t).onset), [false, true, false, false, true]);
});

test('erasing the last track stops the transport and unlocks the tempo', () => {
  const c = make();
  c.record(0); run(c, BAR * 2);
  c.clear(0);
  assert.equal(c.state, 'stopped'); assert.equal(c.length, 0);
});

test('erasing another track during a take keeps the take going', () => {
  const c = make();
  c.record(0); run(c, BAR * 2);
  c.record(1); run(c, BAR * 2);
  c.record(1); run(c, BAR / 2);
  c.clear(0);
  assert.equal(c.tracks[0].data, null); assert.equal(c.rec.index, 1); assert.notEqual(c.state, 'stopped');
});

test('erasing the track being recorded cancels the take', () => {
  const c = make();
  c.record(0); run(c, BAR * 2);
  c.record(0); run(c, BAR);
  c.clear(0);
  assert.equal(c.rec, null); assert.equal(c.tracks[0].data, null); assert.equal(c.state, 'stopped');
});

const loaded = (opts) => { const c = make(opts); const data = new Float32Array(SR).fill(0.5); c.load([{index: 0, data}]); return c; };
const played = c => { const out = new Float32Array(SR); c.play(); c.process(null, out); return out; };

test('erasing a zone of a track silences it, keeps the rest, and can be undone', () => {
  const c = loaded();
  c.erase(0, 0.25, 0.5);
  const d = c.tracks[0].data;
  assert.equal(d[SR * 0.375], 0);
  assert.equal(d[SR * 0.2], 0.5);
  assert.equal(d[SR * 0.75], 0.5);
  assert.ok(d[SR * 0.25] > 0.4, 'the edge is a short ramp, not a step');
  assert.equal(d[SR * 0.25 + 4], 0);
  assert.deepEqual(c.events.at(-1), {type: 'take', index: 0});
  c.undo(0);
  assert.equal(c.tracks[0].data[SR * 0.375], 0.5);
});

test('erasing from the very start leaves nothing at the start', () => {
  const c = loaded();
  c.erase(0, 0, 0.5);
  assert.equal(c.tracks[0].data[0], 0);
});

test('fades lower the start and the end of a track without changing what was recorded', () => {
  const c = loaded();
  c.track(0, {fadeIn: 0.2, fadeOut: 0.4});
  const out = played(c);
  assert.equal(out[0], 0);
  assert.ok(Math.abs(out[SR * 0.1] - 0.25) < 0.01);
  assert.ok(Math.abs(out[SR * 0.4] - 0.5) < 0.001);
  assert.ok(Math.abs(out[SR * 0.8] - 0.25) < 0.01);
  assert.ok(out[SR - 1] < 0.001);
  assert.equal(c.tracks[0].data[0], 0.5);
});

test('a song keeps its fades, and clearing a track forgets them', () => {
  const c = make();
  c.load([{index: 0, data: new Float32Array(SR).fill(0.5), fadeIn: 1, fadeOut: 2}]);
  assert.equal(c.tracks[0].fadeIn, 1);
  assert.equal(c.tracks[0].fadeOut, 2);
  c.clear(0);
  assert.equal(c.tracks[0].fadeIn, 0);
  assert.equal(c.tracks[0].fadeOut, 0);
});

test('the metronome is a soft knock: low pitched, short, stronger on the first beat', () => {
  const c = new LooperCore(48000);
  c.config({bpm: 120, bars: 1, click: true});
  const out = new Float32Array(48000);
  c.play(); c.process(null, out);
  const tick = from => out.slice(from, from + 4800);
  for (const t of [tick(0), tick(24000)]) {
    let crossings = 0;
    for (let k = 1; k < 960; k++) if ((t[k] > 0) !== (t[k - 1] > 0)) crossings++;
    assert.ok(crossings / 2 / 0.02 < 2000, 'under 2 kHz');
    assert.ok(Math.abs(t[0]) < 0.05, 'no hard attack');
    assert.ok(Math.max(...t.slice(3000).map(Math.abs)) < 0.01, 'dies away quickly');
  }
  assert.ok(Math.max(...tick(0)) > Math.max(...tick(24000)));
});
