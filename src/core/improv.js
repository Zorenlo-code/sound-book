// A guitarist improvising: a theme invented on the spot (or borrowed from one of his licks), turned over, then
// answered and brought home. Every note lasts until the next one, so the line never stops.
import {lick} from './licks.js';

const CELL = {'T': 1 / 3, 'L': 2 / 3};
const cells = text => text.split('|').map(c => c.trim().split(' ').map(b => CELL[b] ?? Number(b)));

// His habits. `slow` / `fast` rhythm cells (each one or two beats); how often he leaps, bends, shakes, slides,
// slurs, mutes or plays a chord; the part of the neck he lives in (semitones above the root).
const M = (rhythm, habits) => ({cells: cells(rhythm), leap: 0.18, bend: 0.1, vib: 0.6, slide: 0.08, slur: 0.15, mute: 0, chord: 0, shapes: [[7]], range: [-2, 17], ...habits});
export const MANNERS = {
  clapton: M('L T|L T L T|1 .5 .5|.5 .5|T T T|1.5 .5|2', {bend: 0.2, slur: 0.2}),
  money: M('.5 .25 .25|.25 .25 .5|.5 .5|.75 .25|.25 .25 .25 .25|1 .5 .5', {mute: 0.3, chord: 0.12, shapes: [[5]], bend: 0.07, vib: 0.3}),
  gilmour: M('2|1.5 .5|1 1|.5 .5|1|.5 .5 1', {bend: 0.3, vib: 0.85, slide: 0.12, range: [0, 17]}),
  vai: M('.25 .25 .25 .25|.5 .25 .25|1 .5 .5|2|T T T|.5 1.5', {slur: 0.5, leap: 0.25, range: [0, 24], vib: 0.8, slide: 0.15}),
  slash: M('.5 .5|1 .5 .5|T T T|.5 .25 .25|1.5 .5|2', {bend: 0.2, vib: 0.75, range: [0, 19]}),
  greenday: M('.5 .5|.5 .5 .5 .5|1.5 .5|1 1|.5 .5 1', {chord: 0.6, mute: 0.35, shapes: [[7], [7, 12]], range: [0, 12], bend: 0.02, slur: 0.05, vib: 0.2}),
  cobain: M('.5 .5|1 .5 .5|1.5 .5|.5 .5 1|1 1', {chord: 0.55, mute: 0.25, shapes: [[7], [7, 12]], range: [0, 15], bend: 0.08, leap: 0.3, slur: 0.05}),
  angus: M('.5 .5|1 .5 .5|.25 .25 .25 .25|.75 .25|1.5 .5', {chord: 0.3, shapes: [[7], [7, 12], [5]], bend: 0.2, range: [-7, 17], mute: 0.1, vib: 0.7}),
  srv: M('L T|L T L T|T T T|L T 1|1 .5 .5', {chord: 0.18, shapes: [[7], [4]], bend: 0.18, vib: 0.8, mute: 0.08}),
  edge: M('.75 .75 .5|.75 .25 .5 .5|.5 .5|.75 .25', {leap: 0.6, bend: 0, vib: 0.2, slur: 0, chord: 0.1, shapes: [[7]], range: [-7, 19]}),
  satriani: M('.25 .25 .25 .25|.5 .5|1 .5 .5|2|.5 .25 .25 1', {slur: 0.55, slide: 0.14, range: [0, 21]}),
  vanhalen: M('T T T|T T T T T T|.25 .25 .25 .25|.5 .5|1.5 .5', {slur: 0.6, leap: 0.35, bend: 0.12, range: [0, 26], vib: 0.7}),
  hendrix: M('.5 .25 .25|.5 .5|1 .5 .5|.25 .25 .5 1|1.5 .5', {chord: 0.3, shapes: [[5], [7], [4, 10, 15]], bend: 0.2, slur: 0.3, range: [0, 19], vib: 0.8}),
  offspring: M('.5 .5|.5 .5 .5 .5|1 1|.5 .5 1|1.5 .5', {chord: 0.4, mute: 0.3, shapes: [[7], [7, 12]], range: [0, 17], bend: 0.04, vib: 0.3}),
  kravitz: M('.5 .25 .25|.5 .5|.75 .25 .5 .5|.25 .25 .5|1 .5 .5', {chord: 0.25, mute: 0.2, shapes: [[7]], bend: 0.12, range: [-2, 15]}),
  henson: M('.25 .25 .25 .25|.5 .25 .25|T T T|.5 .5|1.5 .5', {leap: 0.5, slur: 0.4, slide: 0.12, mute: 0.12, vib: 0.35, bend: 0.03, range: [0, 27]}),
  santana: M('.5 .5|1.5 .5|.75 .25 .5 .5|2|1 .5 .5', {bend: 0.14, vib: 0.85, slur: 0.2, range: [-2, 19]}),
  may: M('.5 .5|1 1|1.5 .5|2|T T T|.5 .5 1', {chord: 0.12, shapes: [[4], [7]], bend: 0.16, vib: 0.85, slide: 0.12, range: [0, 19]}),
  nuno: M('.25 .25 .25 .25|.5 .25 .25|.25 .25 .5|.5 .5|T T T|1.5 .5', {mute: 0.3, chord: 0.18, slur: 0.35, leap: 0.3, bend: 0.1, range: [0, 24]}),
};

export function improvise(id, style, r, beat) {
  const manner = MANNERS[id];
  const pick = list => list[Math.floor(r() * list.length)], chance = p => r() < p;
  const whole = x => ((x % 12) + 12) % 12;
  // The frets of his scale, from low to high: moving by one index is moving by one step of the scale.
  const [low, high] = manner.range;
  const frets = [];
  for (let s = low; s <= Math.min(high, 88 - style.root - 15); s++) if (style.scale.includes(whole(s))) frets.push(s);
  const clamp = i => i < 0 ? -i : i >= frets.length ? 2 * (frets.length - 1) - i : i;
  const near = (from, ok) => { for (let d = 0; d < frets.length; d++) for (const i of chance(0.5) ? [from + d, from - d] : [from - d, from + d]) if (frets[i] !== undefined && ok(whole(frets[i]))) return i; return from; };
  const restful = pc => pc === 0 || pc === 7 || pc === 3 || pc === 4;
  const move = () => chance(manner.leap) ? (chance(0.5) ? 1 : -1) * pick([2, 3, 4]) : pick([-2, -1, -1, 1, 1, 0]);

  // A rhythm that lasts `beats`, in his cells.
  const rhythm = beats => {
    const out = [];
    for (let left = beats; left > 0.01;) {
      const fits = manner.cells.filter(c => c.reduce((a, b) => a + b, 0) <= left + 0.01);
      const cell = fits.length ? pick(fits) : [left];
      out.push(...cell); left -= cell.reduce((a, b) => a + b, 0);
    }
    return out;
  };
  // A line walking from one place, as `durations` say. `lean` pulls it up or down.
  const walk = (from, durations, lean = 0) => {
    let at = from;
    return durations.map((beats, i) => {
      if (i) at = clamp(at + move() + (lean && chance(0.45) ? lean : 0));
      if (beats >= 1) at = near(at, restful);
      return {i: at, beats};
    });
  };
  const home = () => near(Math.floor(r() * frets.length), restful);
  // The theme: invented, or a few notes remembered from one of his licks.
  const borrowed = () => {
    const notes = lick(pick([...style.ask, ...style.answer])).filter(n => n.step !== null);
    const from = Math.floor(r() * Math.max(1, notes.length - 4)), shift = pick([-2, -1, 0, 1, 2]);
    return notes.slice(from, from + 3 + Math.floor(r() * 3)).map(n => ({i: clamp(near(frets.indexOf(n.step) < 0 ? home() : frets.indexOf(n.step), () => true) + shift), beats: Math.min(1, n.beats)}));
  };
  const theme = chance(0.3) ? borrowed() : walk(home(), rhythm(beat > 0.55 ? 2 : pick([2, 4])));
  const turned = pick([
    () => theme.map(n => ({...n, i: clamp(n.i + pick([1, 2]))})),            // up the scale
    () => theme.map(n => ({...n, i: clamp(n.i - pick([1, 2]))})),            // down the scale
    () => theme.map(n => ({...n, i: clamp(2 * theme[0].i - n.i)})),          // upside down
    () => walk(theme[0].i, theme.map(n => n.beats)),                         // same rhythm, other notes
    () => theme.map((n, k) => k < theme.length / 2 ? n : {...n, i: clamp(n.i + pick([-3, -2, 2, 3]))}), // other ending
  ])();

  // About eight to ten seconds: question (theme, theme turned over, a climb to a held note), answer (theme again,
  // a run down, home).
  const total = Math.max(10, Math.round((7 + r() * 3.5) / beat));
  const lengthOf = list => list.reduce((a, n) => a + n.beats, 0);
  const held = Math.max(1, Math.min(Math.floor(1.6 / beat), pick([1, 1.5, 2, 3])));
  const room = total - lengthOf(theme) * 2 - lengthOf(turned) - held * 2;
  const end = list => list.at(-1).i;
  const question = [...theme, ...turned];
  if (room > 0.9) question.push(...walk(clamp(end(turned) + move()), rhythm(Math.floor(room / 2)), 1));
  question.push({i: near(end(question), pc => pc === 7 || pc === 3 || pc === 4 || pc === 2), beats: held, cadence: true});
  const answer = chance(0.7) ? theme.map(n => ({...n})) : theme.map(n => ({...n, i: clamp(n.i + pick([-2, 2, 3]))}));
  const left = total - lengthOf(question) - lengthOf(answer) - held;
  if (left > 0.4) answer.push(...walk(clamp(end(answer) + move()), rhythm(Math.round(left * 2) / 2), pick([-1, -1, 1])));
  answer.push({i: near(end(answer), pc => pc === 0), beats: held, cadence: true, home: true});

  const notes = [...question, ...answer];
  return notes.map((n, k) => {
    const step = frets[n.i], long = n.beats * beat >= 0.5;
    const before = k ? frets[notes[k - 1].i] : null;
    const how = {};
    let fret = step, chord;
    // A bend: fretted lower, pushed up to the note he means.
    const under = [2, 1].find(b => style.scale.includes(whole(step - b)) && step - b >= low);
    if (under && !n.home && n.beats * beat >= 0.3 && chance(manner.bend)) { how.b = under; fret = step - under; if (long && !n.cadence && chance(0.3)) how.r = true; }
    if (how.r) { how.b = under; fret = step; if (!style.scale.includes(whole(fret + under))) delete how.r, delete how.b; }
    if (!how.b && chance(manner.chord * (n.beats >= 0.5 ? 1 : 0.4)) && fret <= 17) chord = pick(manner.shapes);
    if (long && (n.cadence || chance(manner.vib))) how.v = true;
    if (!how.b && !chord && before !== null && Math.abs(step - before) <= 4 && step !== before && chance(manner.slur)) how.s = true;
    else if (!how.b && chance(manner.slide)) how.g = true;
    // Muted notes are the short ones: a held note has to sing.
    if (!how.b && !how.s && n.beats <= 0.5 && beat <= 0.75 && chance(manner.mute)) how.m = true;
    return {step: fret, chord, beats: n.beats, how};
  });
}
