// Pedals captured from real hardware (GPL v3 collection pelennor2170/NAM_models). A capture freezes the
// pedal's own dials, so each position is a separate file. `trim` levels them, measured by test/stomps.py.
export const CAPTURED = [
  {id: 'ts9', title: 'Ibanez TS9', card: 'vert', colour: 'ivory', positions: [['ts9a', 'classique', 2], ['ts9b', 'poussée', 2]]},
  {id: 'od808', title: 'Maxon OD808', card: 'moutarde', colour: 'ivory', positions: [['od808', '', 4]]},
  {id: 'sd1', title: 'Boss SD-1', card: 'kraft', colour: 'amber', positions: [['sd1', '', 4]]},
  {id: 'ds1', title: 'Boss DS-1', card: 'rose', colour: 'yellow', positions: [['ds1a', 'gain moyen', 1], ['ds1b', 'gain maxi', 0.5]]},
  {id: 'klon', title: 'Copie Klon', card: 'olive', colour: 'amber', positions: [['klona', 'gain moyen', 0.5], ['klonb', 'gain maxi', 2]]},
  {id: 'hm2', title: 'Boss HM-2', card: 'bleu', colour: 'pink', positions: [['hm2', '', 2]]},
];
export const capture = id => CAPTURED.find(c => c.id === id);

// Fresh settings of every pedal added on top of the first pedalboard: all off.
export const extraDefaults = () => ({
  stomp: {active: null, ...Object.fromEntries(CAPTURED.map(c => [c.id, {pos: 0, input: 0, tone: 0.5, level: 0}]))},
  rat: {on: false, amount: 0.5, tone: 0.5, level: 0},
  face: {on: false, amount: 0.6, level: 0},
  vibe: {on: false, rate: 1.8, depth: 0.7},
  octave: {on: false, mix: 0.5},
  auto: {on: false, sense: 0.5, peak: 0.5},
  tape: {on: false, time: 330, feedback: 0.4, mix: 0.3},
});
// Older sounds lack these pedals: fill them in, one level and two levels deep.
export function withExtras(preset) {
  const out = extraDefaults();
  for (const [key, value] of Object.entries(out)) {
    if (key !== 'stomp') out[key] = {...value, ...preset[key]};
    else {
      for (const c of CAPTURED) value[c.id] = {...value[c.id], ...preset.stomp?.[c.id]};
      value.active = preset.stomp?.active ?? null;
    }
  }
  return out;
}
