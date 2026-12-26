// Synthesised kit on a 16-step grid. x = hit.
export const PATTERNS = {
  'Rock':   {k: 'x.......x.x.....', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.'},
  'Pop':    {k: 'x......xx.......', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.'},
  'Funk':   {k: 'x..x..x...x..x..', s: '....x..x.x..x...', h: 'xxxxxxxxxxxxxxxx'},
  'Blues':  {k: 'x.......x.......', s: '....x.......x...', h: 'x..xx..xx..xx..x'},
  'Metal':  {k: 'x.xxx.x.x.xxx.x.', s: '....x.......x...', h: 'x...x...x...x...'},
  'Ballade':{k: 'x.........x.....', s: '........x.......', h: 'x...x...x...x...'},
};

export function renderBar(name, sr, bpm) {
  const beat = Math.round(sr * 60 / bpm), out = new Float32Array(beat * 4);
  let seed = 1;
  const noise = () => ((seed = (seed * 48271) % 2147483647) / 1073741823.5) - 1;
  const hit = (at, seconds, fn) => {
    const n = Math.floor(seconds * sr);
    for (let i = 0; i < n; i++) out[(at + i) % out.length] += fn(i / sr, 1 - i / n);
  };
  const voices = {
    k: at => { let ph = 0; hit(at, 0.25, (t, e) => { ph += (50 + 100 * Math.exp(-t * 30)) / sr; return 0.8 * e * e * Math.sin(2 * Math.PI * ph); }); },
    s: at => hit(at, 0.18, (t, e) => e * e * e * (0.45 * noise() + 0.25 * Math.sin(2 * Math.PI * 190 * t))),
    h: at => { let last = 0; hit(at, 0.05, (t, e) => { const x = noise(), y = x - last; last = x; return 0.12 * e * e * y; }); },
  };
  for (const [voice, steps] of Object.entries(PATTERNS[name]))
    [...steps].forEach((c, i) => { if (c === 'x') voices[voice](Math.round(i * out.length / 16)); });
  for (let i = 0; i < out.length; i++) out[i] = Math.max(-1, Math.min(1, out[i]));
  return out;
}
