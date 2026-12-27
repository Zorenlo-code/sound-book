// Transport and 6-track looper, sample accurate. Pure: runs in the worklet and in node.
export const TRACKS = 6;
const MAX_SECONDS = 300;
const mod = (a, n) => ((a % n) + n) % n;

// How loud a track is at a point of the loop, from its fade in and fade out (in seconds).
export function fade(t, at, length, sr) {
  const rise = t.fadeIn ? at / (t.fadeIn * sr) : 1, fall = t.fadeOut ? (length - 1 - at) / (t.fadeOut * sr) : 1;
  return Math.min(1, rise, fall);
}

export class LooperCore {
  constructor(sampleRate) {
    this.sr = sampleRate;
    this.bpm = 90; this.bars = 4; this.latency = 0; this.click = true;
    this.drums = null; this.drumGain = 0.7;
    this.clock = 0; this.pos = 0; this.length = 0;
    this.state = 'stopped';
    this.rec = null;
    this.events = [];
    this.tracks = Array.from({length: TRACKS}, () => ({data: null, prev: undefined, gain: 1, mute: false, solo: false, fadeIn: 0, fadeOut: 0}));
  }
  get beat() { return Math.round(this.sr * 60 / this.bpm); }
  get bar() { return this.beat * 4; }

  config({bpm, bars, latency, click, drumGain}) {
    const locked = this.length > 0 || this.rec !== null;
    if (bpm !== undefined && !locked) this.bpm = bpm;
    if (bars !== undefined && !locked) this.bars = bars;
    if (latency !== undefined) this.latency = Math.max(0, Math.round(latency));
    if (click !== undefined) this.click = click;
    if (drumGain !== undefined) this.drumGain = drumGain;
  }
  setDrums(buffer) { this.drums = buffer; }
  track(i, {gain, mute, solo, fadeIn, fadeOut}) {
    const t = this.tracks[i];
    if (fadeIn !== undefined) t.fadeIn = fadeIn;
    if (fadeOut !== undefined) t.fadeOut = fadeOut;
    if (gain !== undefined) t.gain = gain;
    if (mute !== undefined) t.mute = mute;
    if (solo !== undefined) t.solo = solo;
  }

  play() { if (this.state === 'stopped') { this.pos = 0; this.state = 'playing'; } }
  stop() {
    if (this.rec) {
      // A first take has no length yet: drop it. A layer is kept (and can be undone).
      if (!this.length) this.#abort(); else this.#finish();
    }
    this.state = 'stopped';
  }

  record(i) {
    if (this.rec) return;
    const t = this.tracks[i];
    if (!this.length) {
      const fixed = this.bars > 0 ? this.bars * this.bar : 0;
      this.rec = {index: i, first: true, start: 0, end: fixed || Infinity, buf: new Float32Array(fixed || this.bar * 4), wrote: false};
      this.pos = -this.bar;
      this.state = 'countin';
      return;
    }
    if (this.state === 'stopped') { this.pos = -this.bar; this.state = 'countin'; }
    const now = Math.max(0, this.pos - this.latency);
    const start = Math.ceil(now / this.length) * this.length;
    this.rec = {index: i, first: false, start, end: start + this.length, before: t.data, wrote: false};
    t.data = t.data ? t.data.slice() : new Float32Array(this.length);
    if (this.state === 'playing') this.state = this.pos - this.latency >= start ? 'recording' : 'armed';
  }

  stopRecord() {
    const r = this.rec;
    if (!r) return;
    const heard = this.pos - this.latency;
    if (!r.wrote) { this.#abort(); return; }
    if (!r.first) { this.#finish(); return; }
    const length = Math.max(1, Math.round((heard - r.start) / this.bar)) * this.bar;
    r.end = Math.min(length, r.end);
    if (heard >= r.end) this.#finish();
  }

  undo(i) {
    const t = this.tracks[i];
    if (this.rec || t.prev === undefined) return;
    if (t.prev === null) this.clear(i);
    else { [t.data, t.prev] = [t.prev, t.data]; this.events.push({type: 'take', index: i}); }
  }
  // Silence a zone of a track, given as parts of the loop (0 to 1). Short ramps avoid a click at the edges.
  erase(i, from, to) {
    const t = this.tracks[i];
    if (this.rec || !t.data) return;
    const n = t.data.length, a = Math.max(0, Math.round(from * n)), b = Math.min(n, Math.round(to * n));
    if (b <= a) return;
    const data = t.data.slice(), ramp = Math.max(1, Math.round(this.sr * 0.005));
    for (let k = a; k < b; k++) {
      const head = a > 0 ? 1 - (k - a) / ramp : 0, tail = b < n ? 1 - (b - 1 - k) / ramp : 0;
      data[k] *= Math.max(0, head, tail);
    }
    t.prev = t.data; t.data = data;
    this.events.push({type: 'take', index: i});
  }
  clear(i) {
    if (this.rec?.index === i) this.#abort();
    Object.assign(this.tracks[i], {data: null, prev: undefined, fadeIn: 0, fadeOut: 0});
    // Nothing left to loop: stop, rather than leave the click and drums running.
    if (!this.rec && this.tracks.every(t => !t.data)) { this.length = 0; this.state = 'stopped'; }
    this.events.push({type: 'take', index: i});
  }
  load(list) {
    this.stop();
    this.length = 0;
    for (const t of this.tracks) Object.assign(t, {data: null, prev: undefined, gain: 1, mute: false, solo: false, fadeIn: 0, fadeOut: 0});
    for (const {index, data, gain = 1, mute = false, solo = false, fadeIn = 0, fadeOut = 0} of list) {
      this.length ||= data.length;
      const fitted = new Float32Array(this.length);
      fitted.set(data.subarray(0, this.length));
      Object.assign(this.tracks[index], {data: fitted, gain, mute, solo, fadeIn, fadeOut});
    }
  }

  #abort() {
    const r = this.rec, t = this.tracks[r.index];
    if (!r.first) t.data = r.before;
    this.rec = null;
    if (!this.length) this.state = 'stopped';
    else if (this.state !== 'stopped') this.state = 'playing';
  }
  #finish() {
    const r = this.rec, t = this.tracks[r.index];
    if (r.first) {
      this.length = r.end;
      const data = new Float32Array(r.end);
      data.set(r.buf.subarray(0, Math.min(r.end, r.buf.length)));
      t.data = data; t.prev = null;
    } else t.prev = r.before;
    this.rec = null;
    this.state = 'playing';
    this.events.push({type: 'take', index: r.index});
  }

  #write(x) {
    const r = this.rec, at = this.pos - this.latency;
    if (at < r.start || this.pos < 0) return;
    r.wrote = true;
    this.state = 'recording';
    if (r.first) {
      const k = at - r.start;
      if (k >= r.buf.length) {
        const bigger = new Float32Array(Math.min(r.buf.length * 2, this.sr * MAX_SECONDS));
        bigger.set(r.buf); r.buf = bigger;
        if (k >= r.buf.length) { r.end = Math.floor(r.buf.length / this.bar) * this.bar; return this.#finish(); }
      }
      r.buf[k] = x;
    } else this.tracks[r.index].data[at % this.length] += x;
    if (at + 1 >= r.end) this.#finish();
  }

  #backing() {
    let y = 0;
    if (this.drums) y += this.drums[mod(this.pos, this.drums.length)] * this.drumGain;
    if (this.click) {
      // A knock on wood, as from a mechanical metronome: two low partials that die away at once.
      const k = mod(this.pos, this.beat);
      if (k < this.sr * 0.06) {
        const first = mod(this.pos, this.bar) < this.beat, s = k / this.sr, hz = first ? 1050 : 820;
        const env = Math.min(1, s / 0.0015) * Math.exp(-s / 0.011);
        y += (first ? 0.36 : 0.26) * env * (Math.sin(2 * Math.PI * hz * s) + 0.35 * Math.sin(2 * Math.PI * hz * 1.58 * s));
      }
    }
    return y;
  }

  process(input, output) {
    const anySolo = this.tracks.some(t => t.solo);
    for (let n = 0; n < output.length; n++) {
      this.clock++;
      let y = 0;
      if (this.state !== 'stopped') {
        y = this.#backing();
        if (this.length && this.pos >= 0) {
          const at = this.pos % this.length;
          for (const t of this.tracks)
            if (t.data && !t.mute && (!anySolo || t.solo)) y += t.data[at] * t.gain * fade(t, at, this.length, this.sr);
        }
        if (this.rec) this.#write(input ? input[n] : 0);
        this.pos++;
        if (this.state === 'countin' && this.pos >= 0) this.state = this.rec?.first ? 'recording' : 'armed';
      }
      output[n] = y;
    }
  }
}
