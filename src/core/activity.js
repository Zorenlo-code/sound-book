// How fast is the guitarist playing? Fed with the input level, a few dozen times a second.
export function createActivity({threshold = 0.018, holdMs = 250, windowMs = 1500} = {}) {
  let armed = true, trough = 0, peak = 0, lastOnset = -Infinity, lastAbove = -Infinity, onsets = [];
  return {
    set threshold(v) { threshold = v; },
    feed(rms, now) {
      if (rms >= threshold * (now - lastAbove <= holdMs ? 0.6 : 1)) lastAbove = now;
      // A new note is a rise out of the previous dip.
      if (armed) {
        trough = Math.min(trough, rms);
        if (rms >= threshold && rms > trough * 1.3) { armed = false; peak = rms; lastOnset = now; onsets.push(now); }
      } else {
        peak = Math.max(peak, rms);
        if (rms < peak * 0.8 && now - lastOnset >= 60) { armed = true; trough = rms; }
      }
      onsets = onsets.filter(t => now - t <= windowMs);
      const playing = now - lastAbove <= holdMs;
      const rate = onsets.length / windowMs * 1000;
      // Animation frames per second: still when silent, faster with faster notes.
      return {playing, rate, onset: lastOnset === now, fps: playing ? Math.min(20, 5 + rate * 2) : 0};
    },
  };
}
