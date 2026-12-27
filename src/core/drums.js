// Recorded drum hits on a 16-step grid. x = hit.
export const PATTERNS = {
  'Rock':   {kit: 'rock', k: 'x.......x.x.....', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.'},
  'Pop':    {kit: 'rock', k: 'x......xx.......', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.'},
  'Funk':   {kit: 'jazz', k: 'x..x..x...x..x..', s: '....x..x.x..x...', h: 'xxxxxxxxxxxxxxxx'},
  'Blues':  {kit: 'jazz', k: 'x.......x.......', s: '....x.......x...', h: 'x..xx..xx..xx..x'},
  'Metal':  {kit: 'rock', k: 'x.xxx.x.x.xxx.x.', s: '....x.......x...', h: 'x...x...x...x...'},
  'Ballade':{kit: 'jazz', k: 'x.........x.....', s: '........x.......', h: 'x...x...x...x...'},
};

// The kits are 16-bit mono WAV files with a plain 44-byte header, recorded at 48 kHz.
export const RECORDED_AT = 48000;
export function pcm(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset + 44, bytes.byteLength - 44);
  return Float32Array.from({length: view.byteLength >> 1}, (_, i) => view.getInt16(i * 2, true) / 32768);
}

// One bar of a pattern. Hits on a beat are accented; the others alternate between two soft takes.
// A tail that runs past the bar line comes back at its start, so the bar loops without a gap.
export function renderBar(name, sr, bpm, kits) {
  const beat = Math.round(sr * 60 / bpm), out = new Float32Array(beat * 4);
  const {kit, ...voices} = PATTERNS[name], step = RECORDED_AT / sr;
  for (const [voice, steps] of Object.entries(voices)) {
    const takes = kits[kit][voice];
    let soft = 0;
    [...steps].forEach((c, i) => {
      if (c !== 'x') return;
      const x = i % 4 === 0 || voice === 's' && i % 4 !== 2 ? takes[1] : soft++ % 2 ? takes[2] ?? takes[0] : takes[0];
      const at = Math.round(i * out.length / 16);
      for (let n = 0, k = 0; k < x.length - 1; n++, k = n * step) {
        const j = Math.floor(k);
        out[(at + n) % out.length] += x[j] + (x[j + 1] - x[j]) * (k - j);
      }
    });
  }
  for (let i = 0; i < out.length; i++) out[i] = Math.max(-1, Math.min(1, out[i]));
  return out;
}
