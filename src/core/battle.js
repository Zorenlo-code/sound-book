// The battle: phrases made up in a guitarist's manner, played from single recorded notes, and whose turn it is.

import {STYLES, lick} from './licks.js';
export {STYLES};

export function noteName(name) {
  const [, letter, sharp, octave] = /^([A-G])(#?)(-?\d)$/.exec(name);
  return {C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11}[letter] + (sharp ? 1 : 0) + (Number(octave) + 1) * 12;
}

const random = seed => () => { seed = seed + 0x6d2b79f5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// A question and its answer, both picked among his licks.
export function phrase(style, seed) {
  const r = random(seed), pick = list => list[Math.floor(r() * list.length)];
  const beat = 60 / (style.bpm[0] + r() * (style.bpm[1] - style.bpm[0]));
  const notes = [];
  let at = 0.15;
  for (const line of [pick(style.ask), pick(style.answer)]) {
    for (const {step, chord, beats, how} of lick(line)) {
      const dur = beats * beat;
      // No player is exactly on time, nor picks every note alike.
      if (step !== null) notes.push({midi: style.root + step, chord, at: at + (r() - 0.5) * 0.02, dur, vel: 0.7 + r() * 0.3,
        bend: how.b ?? 0, release: !!how.r, vib: how.v ? style.vibrato.depth * (0.75 + r() * 0.5) : 0, hz: style.vibrato.hz,
        slur: !!how.s, slide: !!how.g, mute: !!how.m, dive: how.d ?? 0});
      at += dur;
    }
    at += beat * 0.5;
  }
  notes.forEach((n, i) => { if (i + 1 < notes.length) n.dur = Math.min(n.dur, notes[i + 1].at - n.at); });
  return {notes, seconds: at + 0.6};
}

// How far above its fretted pitch a note is, `t` seconds after its start.
export function pitchAt(n, t) {
  const ramp = (from, length) => { const x = Math.min(1, Math.max(0, (t - from) / length)); return x * x * (3 - 2 * x); };
  const slide = n.slide ? -2 * (1 - ramp(0, 0.09)) : 0;
  const bend = n.bend ? n.bend * (ramp(0.05, 0.22) - (n.release ? ramp(n.dur * 0.55, 0.2) : 0)) : 0;
  // A finger shaking a string can only raise its pitch.
  const from = n.bend ? 0.4 : 0.22;
  const vib = n.vib ? n.vib * ramp(from, 0.35) * (1 - Math.cos(2 * Math.PI * (n.hz ?? 5.2) * Math.max(0, t - from))) / 2 : 0;
  // The bar pushed down, late in the note.
  const dive = n.dive ? n.dive * ramp(n.dur * 0.35, n.dur * 0.6) : 0;
  return slide + bend + vib - dive;
}

// `bank`: [{midi, data, rate}], one recording per note. The nearest one is retuned by reading it faster or slower.
export function renderPhrase({notes, seconds}, bank, rate) {
  const out = new Float32Array(Math.round(seconds * rate));
  // Slurred notes go on with the string that was picked before them.
  const strings = [];
  for (const n of notes) {
    const last = strings.at(-1), before = last?.at(-1);
    if (n.slur && before && n.at - (before.at + before.dur) < 0.05) last.push(n);
    else strings.push([n]);
  }
  strings.forEach((string, i) => {
    const first = string[0];
    // A chord is the same stroke on several strings, one just after the other.
    [0, ...first.chord ?? []].forEach((above, tone) => {
      const from = bank.reduce((a, b) => Math.abs(b.midi - first.midi - above) < Math.abs(a.midi - first.midi - above) ? b : a);
      const start = Math.max(0, Math.round((first.at + tone * 0.008) * rate)), release = Math.round(0.04 * rate);
      // A string rings until the next pick takes over; the last one dies away.
      const end = Math.round((string.at(-1).at + string.at(-1).dur) * rate);
      const stop = i + 1 < strings.length ? Math.min(Math.round(strings[i + 1][0].at * rate), end + release) : out.length;
      const length = Math.min(out.length, stop) - start;
      let read = 0, which = 0, pitch = first.midi + above;
      for (let j = 0; j < length; j++) {
        const now = first.at + j / rate;
        while (which + 1 < string.length && string[which + 1].at <= now) which++;
        const n = string[which];
        const aim = n.midi + above + pitchAt(n, now - n.at);
        // A finger landing on a fret takes a few milliseconds.
        pitch = which ? pitch + (aim - pitch) * Math.min(1, 200 / rate) : aim;
        const k = Math.floor(read);
        if (k + 1 >= from.data.length) break;
        const v = from.data[k] + (from.data[k + 1] - from.data[k]) * (read - k);
        const fade = Math.min(1, j / (0.002 * rate), (length - 1 - j) / release);
        // The side of the hand on the strings stops them short.
        out[start + j] += v * first.vel * fade * (first.mute ? 1.3 * Math.exp(-14 * j / rate) : 1);
        read += 2 ** ((pitch - from.midi) / 12) * from.rate / rate;
      }
    });
  });
  const peak = out.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
  if (peak > 0.9) for (let i = 0; i < out.length; i++) out[i] *= 0.9 / peak;
  return out;
}

// True once the player has really played and then been silent long enough.
export function createTurn({silenceMs = 2200, leastMs = 250} = {}) {
  let heard = 0, lastLoud = null, last = null;
  return {
    feed(level, threshold, now) {
      if (level >= threshold) { if (last !== null) heard += Math.min(50, now - last); lastLoud = now; }
      last = now;
      return heard >= leastMs && now - lastLoud >= silenceMs;
    },
  };
}

// `log`: [{at (seconds), side: 'him' | 'me'}] in order.
export function turnAt(log, seconds) {
  let index = 0;
  while (index + 1 < log.length && log[index + 1].at <= seconds) index++;
  return {side: log[index].side, at: log[index].at, index};
}

// The stage opens like a pop-up book: when each piece starts rising and how long it takes, in seconds.
export const INTRO = {dusk: [0, 2.2], page: [0.1, 0.7], truss: [0.55, 0.7], amps: [0.95, 0.5], him: [1.2, 0.55], me: [1.35, 0.55], crowd: [1.55, 0.5], lights: [2.1, 0.6]};
// How upright a piece is `t` seconds after opening: 0 flat, 1 standing, a little past 1 as it springs.
export function rise(t, delay, duration) {
  const u = (t - delay) / duration;
  if (u <= 0) return 0;
  if (u >= 1) return 1;
  const v = u - 1;
  return 1 + 2.7 * v * v * v + 1.7 * v * v;
}
// The light of the hall going down: 0 lit, 1 dark, slow to start and slow to settle.
export function dusk(t) {
  const u = Math.min(1, Math.max(0, (t - INTRO.dusk[0]) / INTRO.dusk[1]));
  return u * u * (3 - 2 * u);
}

// The photo dragged by (dx, dy) under its window. `overX`, `overY`: how much of it sticks out; `crop.x`, `crop.y`
// say which part is shown, 0 to 1.
export function panCrop(crop, dx, dy, overX, overY) {
  const move = (at, d, over) => over > 0.5 ? Math.min(1, Math.max(0, at - d / over)) : at;
  crop.x = move(crop.x, dx, overX);
  crop.y = move(crop.y, dy, overY);
}
