// 16-bit PCM WAV from one Float32Array per channel.
export function encodeWav(channels, sampleRate) {
  const n = channels[0].length, c = channels.length, size = n * c * 2;
  const bytes = new Uint8Array(44 + size), v = new DataView(bytes.buffer);
  const tag = (at, s) => [...s].forEach((ch, i) => bytes[at + i] = ch.charCodeAt(0));
  tag(0, 'RIFF'); v.setUint32(4, 36 + size, true); tag(8, 'WAVE'); tag(12, 'fmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, c, true);
  v.setUint32(24, sampleRate, true); v.setUint32(28, sampleRate * c * 2, true);
  v.setUint16(32, c * 2, true); v.setUint16(34, 16, true); tag(36, 'data'); v.setUint32(40, size, true);
  let at = 44;
  for (let i = 0; i < n; i++)
    for (const ch of channels) { v.setInt16(at, Math.round(Math.max(-1, Math.min(1, ch[i])) * 32767), true); at += 2; }
  return bytes;
}
