// The tuner's ear (YIN pitch detection) and the tunings it knows.
const NAMES = ['Do', 'Do♯', 'Ré', 'Mi♭', 'Mi', 'Fa', 'Fa♯', 'Sol', 'Sol♯', 'La', 'Si♭', 'Si'];
const LETTERS = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'B♭', 'B'];
const STANDARD = [40, 45, 50, 55, 59, 64];   // MIDI numbers, lowest string first

export const TUNINGS = {
  standard: {label: 'Standard (Mi)', strings: STANDARD},
  eflat: {label: 'Un demi-ton plus bas (Mi♭)', strings: STANDARD.map(n => n - 1)},
  d: {label: 'Un ton plus bas (Ré)', strings: STANDARD.map(n => n - 2)},
  dropd: {label: 'Drop D', strings: [38, ...STANDARD.slice(1)]},
};
export const noteName = midi => ({name: NAMES[midi % 12], letter: LETTERS[midi % 12]});
export const frequency = midi => 440 * 2 ** ((midi - 69) / 12);

// Returns the fundamental in Hz, or null when there is no clear note.
export function detectPitch(samples, rate, {min = 60, max = 700, threshold = 0.12, floor = 0.003} = {}) {
  const longest = Math.min(Math.ceil(rate / min), samples.length >> 1), shortest = Math.floor(rate / max);
  const size = samples.length - longest;
  let power = 0;
  for (let i = 0; i < size; i++) power += samples[i] * samples[i];
  if (Math.sqrt(power / size) < floor) return null;
  const diff = new Float32Array(longest + 1);
  let sum = 0;
  diff[0] = 1;
  for (let lag = 1; lag <= longest; lag++) {
    let d = 0;
    for (let i = 0; i < size; i++) { const x = samples[i] - samples[i + lag]; d += x * x; }
    sum += d;
    diff[lag] = sum ? d * lag / sum : 1;
  }
  // The first dip that is deep enough: a later, deeper one would be an octave below.
  let lag = shortest;
  while (lag <= longest && diff[lag] >= threshold) lag++;
  if (lag > longest) return null;
  while (lag < longest && diff[lag + 1] < diff[lag]) lag++;
  const a = diff[lag - 1], b = diff[lag], c = diff[lag + 1] ?? b, bend = a - 2 * b + c;
  return rate / (lag + (bend ? (a - c) / (2 * bend) : 0));
}

// Which string of the tuning is meant (the nearest, unless one was chosen) and the distance in cents.
export function readPitch(hz, tuning, chosen = null) {
  const {strings} = TUNINGS[tuning] ?? TUNINGS.standard;
  const away = midi => 1200 * Math.log2(hz / frequency(midi));
  const string = chosen ?? strings.reduce((best, midi, i) => Math.abs(away(midi)) < Math.abs(away(strings[best])) ? i : best, 0);
  return {string, ...noteName(strings[string]), cents: away(strings[string])};
}
