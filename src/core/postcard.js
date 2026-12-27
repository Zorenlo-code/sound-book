// The sound postcard: what of a take is heard, how loud it is at each moment, and which video the browser can write.

// `backing` (loops, drums, click) reaches the guitar track late by the whole round trip: the player heard it
// after the output delay, and what was played came back after the input delay.
export function mixTake(guitar, backing, latency, withBacking) {
  const out = new Float32Array(guitar.length);
  for (let i = 0; i < out.length; i++) {
    const v = guitar[i] + (withBacking && i >= latency ? backing[i - latency] || 0 : 0);
    const a = Math.abs(v);
    out[i] = a < 0.8 ? v : Math.sign(v) * (0.8 + 0.19 * Math.tanh((a - 0.8) / 0.19));
  }
  return out;
}

export function levelAt(samples, rate, seconds, size = 2048) {
  const end = Math.min(samples.length, Math.max(0, Math.round(seconds * rate))), start = Math.max(0, end - size);
  if (end <= start) return 0;
  let sum = 0;
  for (let i = start; i < end; i++) sum += samples[i] * samples[i];
  return Math.sqrt(sum / (end - start));
}

// H.264 with AAC is what messaging apps take; a bare 'video/mp4' may hold VP9, which many do not, so it comes last.
export const VIDEO_TYPES = ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4;codecs=avc1.42E01F,opus', 'video/webm;codecs=vp9,opus', 'video/webm', 'video/mp4'];
export const isUniversal = type => type.includes('avc1') && type.includes('mp4a');
export const videoType = supported => VIDEO_TYPES.find(supported) ?? '';
export const videoName = (artist, type) => `carte-postale-${artist.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}.${type.startsWith('video/mp4') ? 'mp4' : 'webm'}`;

// Breaks a message into lines that fit, at most `max` of them. `width` measures a piece of text.
export function wrapText(text, width, room, max = 4) {
  const lines = [];
  for (const paragraph of text.split('\n')) {
    let line = '';
    for (let word of paragraph.split(/\s+/).filter(Boolean)) {
      const next = line ? line + ' ' + word : word;
      if (width(next) <= room) { line = next; continue; }
      if (line) lines.push(line);
      // A word longer than a line is cut.
      while (width(word) > room && word.length > 1) {
        let n = word.length - 1;
        while (n > 1 && width(word.slice(0, n)) > room) n--;
        lines.push(word.slice(0, n));
        word = word.slice(n);
      }
      line = word;
    }
    if (line) lines.push(line);
  }
  return lines.slice(0, max);
}
