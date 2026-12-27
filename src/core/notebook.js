import {CAPTURED} from './stompboxes.js';
// The pages of the notebook, their paper modules and how each knob maps onto a sound preset.
const round = (v, d = 2) => +v.toFixed(d);
// knob(id, label, min, max, step, unit, read, write)
const knob = (id, label, min, max, step, unit, read, write) => ({id, label, min, max, step, unit, read, write});
const scaled = (id, label, key, sub, factor, max = 100, step = 1, unit = '%', min = 0) =>
  knob(id, label, min, max, step, unit, p => round((sub ? p[key][sub] : p[key]) * factor), (p, v) => { if (sub) p[key][sub] = v / factor; else p[key] = v / factor; });
// Front-panel 0–10 dials over a range in decibels.
const dial = (id, label, key, sub, lo, hi) => knob(id, label, 0, 10, 0.1, '',
  p => round(((sub ? p[key][sub] : p[key]) - lo) / (hi - lo) * 10, 1),
  (p, v) => { const db = round(lo + v / 10 * (hi - lo), 3); if (sub) p[key][sub] = db; else p[key] = db; });

const driveOn = p => p.drive.type !== 'off';
export const MODULES = [
  {id: 'wah', title: 'Wah fixe', note: 'Position du filtre', colour: 'blue', on: p => p.wah.on, toggle: p => { p.wah.on = !p.wah.on; },
    knobs: [scaled('position', 'Position', 'wah', 'pos', 100)]},
  {id: 'overdrive', title: 'Overdrive', note: 'Drive léger, niveau poussé', colour: 'amber', on: driveOn,
    toggle: p => { if (driveOn(p)) { p.drive.last = p.drive.type; p.drive.type = 'off'; } else p.drive.type = p.drive.last || 'overdrive'; },
    knobs: [scaled('drive', 'Drive', 'drive', 'amount', 100), scaled('tone', 'Tone', 'drive', 'tone', 100),
      knob('level', 'Level', 0, 100, 1, '%', p => Math.round((p.drive.level + 18) / 30 * 100), (p, v) => { p.drive.level = round(v / 100 * 30 - 18, 3); })]},
  {id: 'amp', title: 'Ampli', note: '', colour: 'ivory', on: () => true, toggle: null,
    knobs: [dial('gain', 'Gain', 'inputDb', null, -18, 18), dial('bass', 'Basses', 'eq', 'bass', -12, 12), dial('mid', 'Médiums', 'eq', 'mid', -12, 12),
      dial('treble', 'Aigus', 'eq', 'treble', -12, 12), dial('volume', 'Volume', 'volume', null, -18, 18)]},
  {id: 'reverb', title: 'Réverbe', note: 'Pièce courte', colour: 'blue', on: p => p.reverb.on, toggle: p => { p.reverb.on = !p.reverb.on; },
    knobs: [scaled('mix', 'Mix', 'reverb', 'mix', 100), knob('decay', 'Decay', 0.2, 4, 0.1, 's', p => p.reverb.decay, (p, v) => { p.reverb.decay = round(v, 1); })]},
  {id: 'chorus', title: 'Chorus', note: 'Ampleur', colour: 'green', on: p => p.mod.type === 'chorus', toggle: p => { p.mod.type = p.mod.type === 'chorus' ? 'off' : 'chorus'; },
    knobs: [knob('rate', 'Rate', 0.1, 8, 0.1, 'Hz', p => round(p.mod.rate, 1), (p, v) => { p.mod.rate = v; }), scaled('depth', 'Depth', 'mod', 'depth', 100)]},
  {id: 'delay', title: 'Écho', note: 'Répétitions', colour: 'pink', on: p => p.delay.on, toggle: p => { p.delay.on = !p.delay.on; },
    knobs: [scaled('mix', 'Mix', 'delay', 'mix', 100, 80), knob('time', 'Time', 20, 1000, 5, 'ms', p => p.delay.time, (p, v) => { p.delay.time = v; }),
      scaled('feedback', 'Feedback', 'delay', 'feedback', 100, 85)]},
  {id: 'fuzz', title: 'Fuzz', note: 'Big Muff', colour: 'green', on: p => p.fuzz.on, toggle: p => { p.fuzz.on = !p.fuzz.on; },
    knobs: [scaled('sustain', 'Sustain', 'fuzz', 'amount', 100), scaled('tone', 'Tone', 'fuzz', 'tone', 100),
      knob('level', 'Level', 0, 100, 1, '%', p => Math.round((p.fuzz.level + 18) / 30 * 100), (p, v) => { p.fuzz.level = round(v / 100 * 30 - 18, 3); })]},
  {id: 'modulation', title: 'Modulation', note: '', colour: 'blue', on: p => p.mod.type !== 'off',
    toggle: p => { if (p.mod.type === 'off') p.mod.type = p.mod.last || 'chorus'; else { p.mod.last = p.mod.type; p.mod.type = 'off'; } },
    knobs: [knob('rate', 'Rate', 0.05, 8, 0.05, 'Hz', p => round(p.mod.rate), (p, v) => { p.mod.rate = v; }), scaled('depth', 'Depth', 'mod', 'depth', 100)]},
  {id: 'gate', title: 'Noise gate', note: 'Coupe le souffle', colour: 'yellow', on: p => p.gate > -90,
    toggle: p => { if (p.gate > -90) { p.gateLast = p.gate; p.gate = -90; } else p.gate = p.gateLast ?? -60; },
    knobs: [knob('threshold', 'Seuil', -90, -35, 1, 'dB', p => p.gate, (p, v) => { p.gate = v; })]},
  {id: 'compressor', title: 'Compresseur', note: 'Tenue des notes', colour: 'yellow', on: p => p.compOn, toggle: p => { p.compOn = !p.compOn; if (p.compOn && !p.comp) p.comp = 0.25; },
    knobs: [scaled('sustain', 'Sustain', 'comp', null, 100),
      knob('level', 'Level', 0, 100, 1, '%', p => Math.round(p.compLevel / 24 * 100 + 50), (p, v) => { p.compLevel = round((v - 50) / 100 * 24, 3); })]},
];

// Above this, the cabinet is cut: tames a fuzz that would otherwise sound like a bee.
const highCut = knob('hicut', 'Coupure', 2.5, 20, 0.1, 'kHz', p => round(p.hiCut / 1000, 1), (p, v) => { p.hiCut = Math.round(v * 1000); });
const module = id => MODULES.find(m => m.id === id);
const amp = module('amp');

export const PAGES = [
  {id: 'money', title: 'Money for Nothing', artist: 'Mark Knopfler', sound: 'money', notes: {},
    modules: ['wah', 'overdrive', 'amp', 'reverb', 'chorus', 'delay', 'compressor'].map(module)},
  {id: 'gilmour', title: 'Another Brick in the Wall', artist: 'David Gilmour', sound: 'wall',
    notes: {overdrive: 'Transparent, il lisse le grain', compressor: 'En tête de chaîne', amp: ''},
    modules: [module('fuzz'), module('overdrive'), {...amp, knobs: [...amp.knobs, highCut]}, module('compressor'), module('modulation'), module('delay'), module('reverb')]},
  {id: 'vai', title: 'For the Love of God', artist: 'Steve Vai', sound: 'love',
    notes: {wah: 'En option, position fixe', overdrive: 'Gain bas, niveau haut', reverb: ''},
    modules: [module('wah'), module('overdrive'), {...amp, knobs: [...amp.knobs, highCut]}, module('gate'),
      {...module('chorus'), note: 'Très léger', knobs: [...module('chorus').knobs, scaled('mix', 'Mix', 'mod', 'mix', 100)]},
      module('delay'), module('reverb')]},
  // Slash: the same British amp for the three parts of the song, the pedals change around it.
  {id: 'slash', title: 'Knockin\u2019 on Heaven\u2019s Door', artist: 'Slash', sound: 'door-intro', notes: {compressor: 'Pour l\u2019arp\u00e8ge', overdrive: 'Boost des solos', reverb: ''},
    modules: [module('compressor'), module('overdrive'), {...amp, knobs: [...amp.knobs, highCut]},
      {...module('chorus'), note: 'Sur le son clair seulement', knobs: [...module('chorus').knobs, scaled('mix', 'Mix', 'mod', 'mix', 100)]},
      module('delay'), module('reverb')]},
  // Green Day: the name is drawn on the page; the papers are placed by rows.
  {id: 'greenday', title: 'Basket Case', artist: 'Billie Joe Armstrong', sound: 'gd-basket', notes: {modulation: 'Trémolo de Boulevard'},
    rows: [[module('gate'), amp], [module('modulation'), module('delay'), module('reverb')]], modules: [module('gate'), {...amp, knobs: [...amp.knobs, highCut]}, module('modulation'), module('delay'), module('reverb')]},
];

// The pedalboard: every pedal of the chain, whatever the page. 'card' is the colour of its cardboard.
const level = knob('level', 'Niveau', -18, 12, 0.5, 'dB', p => p.fuzz.level, (p, v) => { p.fuzz.level = v; });
const pedal = (id, card, colour, extra) => ({...module(id), id: 'p-' + id, card, colour, ...extra});
export const PEDALS = [
  {id: 'p-input', title: 'Entrée', card: 'kraft', colour: 'ivory', on: () => true, toggle: null,
    knobs: [{...module('gate').knobs[0], label: 'Porte', min: -90},
      knob('comp', 'Compression', 0, 100, 5, '%', p => Math.round(p.comp * 100), (p, v) => { p.comp = v / 100; p.compOn = v > 0; })]},
  pedal('wah', 'rose', 'pink'),
  pedal('fuzz', 'olive', 'yellow', {knobs: [...module('fuzz').knobs.slice(0, 2), level]}),
  pedal('overdrive', 'moutarde', 'amber', {title: 'Saturation',
    knobs: [module('overdrive').knobs[0], {...level, read: p => p.drive.level, write: (p, v) => { p.drive.level = v; }}]}),
  pedal('modulation', 'bleu', 'blue', {knobs: [{...module('modulation').knobs[0], label: 'Vitesse'}, {...module('modulation').knobs[1], label: 'Profondeur'}]}),
  pedal('delay', 'vert', 'green', {knobs: [{...module('delay').knobs[1], label: 'Temps'}, {...module('delay').knobs[2], label: 'Répétitions'},
    {...module('delay').knobs[0], label: 'Niveau'}]}),
];

// Captured pedals: one at a time, so switching one on releases the others.
const boxKnob = (box, id, label, min, max, step, unit, read, write) => knob(id, label, min, max, step, unit, p => read(p.stomp[box]), (p, v) => write(p.stomp[box], v));
export const BOXES = CAPTURED.map(c => ({id: 'b-' + c.id, box: c.id, title: c.title, card: c.card, colour: c.colour,
  on: p => p.stomp.active === c.id, toggle: p => { p.stomp.active = p.stomp.active === c.id ? null : c.id; },
  knobs: [boxKnob(c.id, 'input', 'Attaque', -12, 12, 0.5, 'dB', s => s.input, (s, v) => { s.input = v; }),
    boxKnob(c.id, 'tone', 'Tonalité', 0, 100, 1, '%', s => Math.round(s.tone * 100), (s, v) => { s.tone = v / 100; }),
    boxKnob(c.id, 'level', 'Niveau', -18, 12, 0.5, 'dB', s => s.level, (s, v) => { s.level = v; })]}));

// Pedals computed by the app, "inspired by" the classics.
const percent = (key, sub, label, max = 100) => knob(sub, label, 0, max, 1, '%', p => Math.round(p[key][sub] * 100), (p, v) => { p[key][sub] = v / 100; });
const trim = key => knob('level', 'Niveau', -18, 12, 0.5, 'dB', p => p[key].level, (p, v) => { p[key].level = v; });
const effect = (key, title, card, colour, knobs) => ({id: 'x-' + key, title, card, colour, on: p => p[key].on, toggle: p => { p[key].on = !p[key].on; }, knobs});
export const EXTRAS = [
  effect('rat', 'Distorsion RAT', 'kraft', 'ivory', [percent('rat', 'amount', 'Drive'), percent('rat', 'tone', 'Tone'), trim('rat')]),
  effect('face', 'Fuzz Face', 'rose', 'pink', [percent('face', 'amount', 'Fuzz'), trim('face')]),
  effect('vibe', 'Uni-Vibe', 'bleu', 'blue', [knob('rate', 'Vitesse', 0.3, 8, 0.1, 'Hz', p => p.vibe.rate, (p, v) => { p.vibe.rate = v; }), percent('vibe', 'depth', 'Profondeur')]),
  effect('octave', 'Octaveur', 'olive', 'yellow', [percent('octave', 'mix', 'Octave grave')]),
  effect('auto', 'Auto-wah', 'moutarde', 'amber', [percent('auto', 'sense', 'Sensibilité'), percent('auto', 'peak', 'Résonance')]),
  effect('tape', 'Écho à bande', 'vert', 'green', [knob('time', 'Temps', 60, 900, 5, 'ms', p => p.tape.time, (p, v) => { p.tape.time = v; }),
    percent('tape', 'feedback', 'Répétitions', 85), percent('tape', 'mix', 'Niveau')]),
];

// The guitarists whose drawings are still to come share one layout: `rows` lists the papers of each row,
// the upper one with the amp, the lower one leaving the left corner for the drawing.
const all = [...MODULES, {...amp, knobs: [...amp.knobs, highCut]}];
const onStage = p => ({...p, id: 's-' + p.id, stageCard: p.card, card: undefined});
const byId = id => id === 'amp' ? all.at(-1) : MODULES.find(m => m.id === id) ?? onStage([...BOXES, ...EXTRAS].find(m => m.id === id));
const hero = (id, artist, title, sound, upper, lower) => ({id, artist, title, sound, notes: {reverb: '', overdrive: '', wah: 'En option', compressor: ''},
  rows: [upper.map(byId), lower.map(byId)], modules: [...upper, ...lower].map(byId)});
PAGES.push(
  hero('cobain', 'Kurt Cobain', 'Smells Like Teen Spirit', 'cob-verse', ['b-ds1', 'amp'], ['chorus', 'reverb']),
  hero('angus', 'Angus Young', 'Back in Black', 'angus-bib', ['gate', 'amp'], ['reverb']),
  hero('srv', 'Stevie Ray Vaughan', 'Pride and Joy', 'srv-pride', ['b-ts9', 'amp'], ['wah', 'reverb']),
  hero('edge', 'The Edge', 'Where the Streets Have No Name', 'edge-streets', ['compressor', 'amp'], ['delay', 'reverb']),
  hero('satriani', 'Joe Satriani', 'Surfing with the Alien', 'satch-surf', ['b-ds1', 'amp'], ['chorus', 'delay', 'reverb']),
  hero('vanhalen', 'Eddie Van Halen', 'Eruption', 'evh-eruption', ['modulation', 'amp'], ['x-tape', 'reverb']),
  hero('hendrix', 'Jimi Hendrix', 'Purple Haze', 'jimi-haze', ['x-face', 'amp'], ['wah', 'x-vibe', 'reverb']),
  hero('clapton', 'Eric Clapton', 'Sunshine of Your Love', 'ec-woman', ['gate', 'amp'], ['reverb']),
  hero('offspring', 'Noodles', 'Come Out and Play', 'off-play', ['gate', 'amp'], ['b-ts9', 'reverb']),
  hero('kravitz', 'Lenny Kravitz', 'Are You Gonna Go My Way', 'lk-way', ['gate', 'amp'], ['reverb']),
  hero('henson', 'Tim Henson', 'Impassion', 'th-theme', ['gate', 'amp'], ['b-ts9', 'delay', 'reverb']),
  hero('santana', 'Carlos Santana', 'Black Magic Woman', 'san-magic', ['gate', 'amp'], ['b-ts9', 'delay', 'reverb']),
  hero('may', 'Brian May', 'Bohemian Rhapsody', 'bm-rhapsody', ['gate', 'amp'], ['b-ts9', 'delay', 'reverb']),
  hero('nuno', 'Nuno Bettencourt', 'Get the Funk Out', 'nb-funk', ['gate', 'amp'], ['b-ts9', 'modulation', 'reverb']),
);
