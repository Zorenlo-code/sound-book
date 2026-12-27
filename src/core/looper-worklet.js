import {LooperCore} from './looper-core.js';
import {tapLatency} from './latency.js';

class Looper extends AudioWorkletProcessor {
  constructor() {
    super();
    this.core = new LooperCore(sampleRate);
    this.cal = null; this.since = 0;
    this.port.onmessage = ({data: {cmd, args = []}}) => {
      if (cmd === 'calibrate') {
        if (this.core.tracks.some(t => t.data)) return this.port.postMessage({type: 'calibrated', samples: null, reason: 'tracks'});
        const before = {click: this.core.click, drums: this.core.drums};
        this.core.stop(); this.core.click = true; this.core.drums = null; this.core.play();
        this.cal = {taps: [], quiet: 0, before};
      } else if (cmd === 'export') {
        this.core.tracks.forEach((_, i) => this.sendTake(i));
      } else {
        if (cmd === 'stop') this.endCalibration(false);
        this.core[cmd](...args);
      }
      this.status();
    };
  }
  sendTake(index) {
    const data = this.core.tracks[index].data?.slice() ?? null;
    this.port.postMessage({type: 'take', index, data}, data ? [data.buffer] : []);
  }
  endCalibration(report) {
    if (!this.cal) return;
    const {taps, before} = this.cal;
    this.cal = null;
    this.core.click = before.click; this.core.drums = before.drums;
    if (report) {
      this.core.stop();
      this.port.postMessage({type: 'calibrated', samples: taps.length >= 4 ? tapLatency(taps, this.core.beat, 0) : null});
    }
  }
  listen(x) {
    const c = this.cal, first = this.core.pos - x.length;
    for (let i = 0; i < x.length; i++) {
      if (c.quiet > 0) c.quiet--;
      else if (Math.abs(x[i]) > 0.08) {
        if (first + i > this.core.beat * 0.5) c.taps.push(first + i);
        c.quiet = Math.round(this.core.beat * 0.6);
      }
    }
    if (this.core.pos > this.core.beat * 9.5) this.endCalibration(true);
  }
  status() {
    const c = this.core;
    this.port.postMessage({type: 'status', state: c.state, pos: c.pos, length: c.length, beat: c.beat, bpm: c.bpm,
      rec: c.rec?.index ?? null, calibrating: !!this.cal,
      has: c.tracks.map(t => !!t.data), undo: c.tracks.map(t => t.prev !== undefined)});
  }
  process([input], [output]) {
    const x = input[0] ?? new Float32Array(output[0].length);
    this.core.process(x, output[0]);
    if (this.cal) this.listen(x);
    for (let c = 1; c < output.length; c++) output[c].set(output[0]);
    const events = this.core.events.splice(0);
    for (const e of events) this.sendTake(e.index);
    // Tell the page about every 2048 samples, whatever the size of the packets.
    this.since += output[0].length;
    if (events.length || this.since >= 2048) { this.since = 0; this.status(); }
    return true;
  }
}
registerProcessor('looper', Looper);
