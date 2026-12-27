// Approximations "inspired by", tuned on the bundled captures. Levels matched by test/levels.py.
import {extraDefaults, withExtras} from './stompboxes.js';
import {heroes} from './heroes.js';

const P = (id, name, song, pickup, o) => ({
  id, name, song, pickup, page: 'money',
  amp: 'jcm', cab: 'celestion', inputDb: 0, gate: -65, comp: 0,
  drive: {type: 'off', amount: 0.4, level: 0, tone: 0.5}, eq: {bass: 0, mid: 0, treble: 0},
  mod: {type: 'off', rate: 1, depth: 0.5}, delay: {on: false, time: 380, feedback: 0.3, mix: 0.25},
  reverb: {type: 'spring', mix: 0.12, on: true, decay: 4}, compLevel: 0, wah: {on: false, pos: 0.5}, volume: 0, fuzz: {on: false, amount: 0.5, tone: 0.5, level: 0}, hiCut: 20000, loCut: 20, trim: 0, ...extraDefaults(), ...o,
});

// A wah left still is a resonant band-pass; 0 = heel down, 1 = toe down.
export const wahHz = pos => 400 * (2200 / 400) ** pos;

export const BUILTINS = [
  P('money', 'Money for Nothing', 'wah fixe nasale sur un crunch britannique', 'Chevalet', {amp: 'jcm', inputDb: 2, wah: {on: true, pos: 0.5}, drive: {type: 'overdrive', amount: 0.17, level: 6, tone: 0.5}, eq: {bass: 0, mid: 3.5, treble: 3.5}, reverb: {type: 'room', mix: 0.22, on: true, decay: 0.5}, volume: 6}),
  ...gilmour(),
  // Steve Vai: a singing lead, much sustain and middle, a pedal pushing a British amp.
  P('love', 'For the Love of God', 'Passion and Warfare, 1990', 'Manche', {page: 'vai', amp: 'jcm', cab: 'celestion', inputDb: 9, gate: -60,
    wah: {on: false, pos: 0.6}, drive: {type: 'overdrive', amount: 0.22, level: 8, tone: 0.45}, eq: {bass: -2.4, mid: 4.8, treble: 2.4},
    loCut: 90, hiCut: 5800, mod: {type: 'chorus', rate: 0.8, depth: 0.25, mix: 0.18}, delay: {on: true, time: 450, feedback: 0.38, mix: 0.27},
    reverb: {type: 'hall', mix: 0.22, on: true, decay: 2.8}, trim: 1.4,
    hint: 'Micro manche pour le thème, chevalet pour la fin'}),
  ...slash(),
  ...heroes(P),
];

// Slash, three scenes on one Marshall. Clock positions of the dials become the notebook's 0-10 (13 h = 6).
function slash() {
  const S = (id, name, pickup, hint, o) => P(id, name, 'Knockin\u2019 on Heaven\u2019s Door', pickup,
    {page: 'slash', amp: 'jcm', cab: 'celestion', loCut: 70, hiCut: 7000, hint: hint + ' \u00b7 accordage en Mi\u266d', mod: {type: 'off', rate: 0.6, depth: 0.5, mix: 0.35}, ...o});
  const marshall = {bass: -2.4, mid: 4.8, treble: 2.4};
  return [
    S('door-intro', 'Intro claire', 'Manche', 'Micro interm\u00e9diaire ou manche', {inputDb: -12, gate: -70, compOn: true, comp: 0.25, hiCut: 9000, trim: 4.5,
      eq: {bass: 0, mid: 0, treble: 2.4}, mod: {type: 'chorus', rate: 0.6, depth: 0.5, mix: 0.35}, reverb: {type: 'hall', mix: 0.2, on: true, decay: 2.4}}),
    S('door-chorus', 'Refrains', 'Chevalet', 'Micro chevalet', {inputDb: 3.6, gate: -62, eq: marshall, trim: 1.5,
      reverb: {type: 'plate', mix: 0.12, on: true, decay: 1.2}}),
    S('door-solo', 'Solos', 'Manche', '1er solo : manche, tonalit\u00e9 7. 2e : chevalet, 10', {inputDb: 9, gate: -60, eq: marshall, trim: 2.3,
      drive: {type: 'overdrive', amount: 0.2, level: 3, tone: 0.5}, delay: {on: true, time: 400, feedback: 0.35, mix: 0.2},
      reverb: {type: 'hall', mix: 0.18, on: true, decay: 2.6}}),
  ];
}

// David Gilmour: one very clean amp with headroom, all the grit from the pedals in front of it.
function gilmour() {
  const base = {page: 'gilmour', amp: 'twin', cab: 'celestion', compOn: true, comp: 0.35, hiCut: 6000};
  const G = (id, name, song, pickup, hint, o) => P(id, name, song, pickup, {...base, hint, ...o});
  const neck = 'Micro manche, pour des notes rondes et chantantes', bridge = 'Micro chevalet, tonalité un peu baissée';
  return [
    G('shine', 'Shine On Clean', 'Shine On You Crazy Diamond, Breathe', 'Manche', neck,
      {mod: {type: 'chorus', rate: 0.6, depth: 0.35}, delay: {on: true, time: 390, feedback: 0.35, mix: 0.25}, reverb: {type: 'hall', mix: 0.3, on: true, decay: 3.2}, volume: 0, trim: 5.4}),
    G('wall', 'Wall Crunch', 'Another Brick in the Wall, Money', 'Chevalet', bridge,
      {inputDb: 2, drive: {type: 'overdrive', amount: 0.42, level: 3, tone: 0.5}, delay: {on: true, time: 300, feedback: 0.2, mix: 0.13}, reverb: {type: 'room', mix: 0.12, on: true, decay: 0.9}, volume: 0, trim: -11.3}),
    G('time', 'Time Fuzz', 'Time, Sorrow', 'Chevalet', bridge,
      {fuzz: {on: true, amount: 0.6, tone: 0.5, level: -2}, eq: {bass: 0, mid: 4, treble: 0}, hiCut: 3800, delay: {on: true, time: 420, feedback: 0.3, mix: 0.22}, reverb: {type: 'hall', mix: 0.18, on: true, decay: 2.2}, volume: 0, trim: -13.7}),
    G('numb', 'Numb Lead', 'Comfortably Numb, High Hopes', 'Manche', neck,
      {fuzz: {on: true, amount: 0.5, tone: 0.5, level: -2}, drive: {type: 'overdrive', amount: 0.18, level: 2, tone: 0.45}, eq: {bass: 0, mid: 2, treble: 0}, hiCut: 3800,
        mod: {type: 'flanger', rate: 0.15, depth: 0.55}, delay: {on: true, time: 440, feedback: 0.38, mix: 0.28}, reverb: {type: 'hall', mix: 0.28, on: true, decay: 3}, volume: 0, trim: -18.6}),
  ];
}

// One's own sound, from nothing: a clean amp and every pedal off. `page` only says which paper is behind it.
export const blank = page => complete({id: 'mine', name: 'Mon son', song: 'votre son', pickup: '', own: true, page,
  amp: 'twin', cab: 'eminence', reverb: {type: 'room', mix: 0.15, on: false, decay: 1}, trim: 3.5});

// Saved presets may be older or partial: fill the gaps.
export function complete(preset) {
  const base = P(preset.id, preset.name, preset.song || '', preset.pickup || '', {});
  const out = {...base, ...preset};
  for (const key of ['drive', 'eq', 'mod', 'delay', 'reverb', 'wah', 'fuzz']) out[key] = {...base[key], ...preset[key]};
  // Older sounds had no switch for the compressor: it was on when turned up.
  out.compOn = preset.compOn ?? out.comp > 0;
  Object.assign(out, withExtras(preset));
  return out;
}
