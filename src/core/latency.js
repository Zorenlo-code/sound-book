// Median distance between what the player strummed and the nearest click, in samples.
export function tapLatency(taps, beat, origin) {
  if (!taps.length) return null;
  const off = taps.map(t => t - origin - Math.round((t - origin) / beat) * beat).sort((a, b) => a - b);
  const m = off.length >> 1;
  return Math.round(off.length % 2 ? off[m] : (off[m - 1] + off[m]) / 2);
}
