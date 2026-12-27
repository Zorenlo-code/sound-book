// Transport and 6-track looper, sample accurate. Pure: runs in the worklet and in node.
export const TRACKS = 6;
const MAX_SECONDS = 300;
const mod = (a, n) => ((a % n) + n) % n;

export class LooperCore {
  constructor(sampleRate) {
    this.sr = sampleRate;
    this.bpm = 90; this.bars = 4; this.latency = 0; this.click = true;
    this.drums = null; this.drumGain = 0.7;
    this.clock = 0; this.pos = 0; this.length = 0;
    this.state = 'stopped';
    this.rec = null;
    this.events = [];
    this.tracks = Array.from({length: TRACKS}, () => ({data: null, prev: undefined, gain: 1, mute: false, solo: false}));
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
  track(i, {gain, mute, solo}) {
    const t = this.tracks[i];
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
  clear(i) {
    if (this.rec?.index === i) this.#abort();
    this.tracks[i].data = null; this.tracks[i].prev = undefined;
    // Nothing left to loop: stop, rather than leave the click and drums running.
    if (!this.rec && this.tracks.every(t => !t.data)) { this.length = 0; this.state = 'stopped'; }
    this.events.push({type: 'take', index: i});
  }
  load(list) {
    this.stop();
    this.length = 0;
    for (const t of this.tracks) Object.assign(t, {data: null, prev: undefined, gain: 1, mute: false, solo: false});
    for (const {index, data, gain = 1, mute = false, solo = false} of list) {
      this.length ||= data.length;
      const fitted = new Float32Array(this.length);
      fitted.set(data.subarray(0, this.length));
      Object.assign(this.tracks[index], {data: fitted, gain, mute, solo});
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
      const k = mod(this.pos, this.beat), dur = this.sr * 0.03;
      if (k < dur) {
        const hz = mod(this.pos, this.bar) < this.beat ? 0.22 : 0.15;
        y += 0.3 * (1 - k / dur) * Math.cos(2 * Math.PI * hz * k);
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
            if (t.data && !t.mute && (!anySolo || t.solo)) y += t.data[at] * t.gain;
        }
        if (this.rec) this.#write(input ? input[n] : 0);
        this.pos++;
        if (this.state === 'countin' && this.pos >= 0) this.state = this.rec?.first ? 'recording' : 'armed';
      }
      output[n] = y;
    }
  }
}
