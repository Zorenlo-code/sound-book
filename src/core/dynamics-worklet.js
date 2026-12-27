// Mains filter, noise gate, compressor: no lookahead, so no added latency.
import {Dehum} from './dehum.js';

class Dynamics extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [{name: 'gate', defaultValue: -65, automationRate: 'k-rate'}, {name: 'comp', defaultValue: 0, automationRate: 'k-rate'}, {name: 'hum', defaultValue: 1, automationRate: 'k-rate'}];
  }
  env = 0; open = 0; learn = null;
  dehum = new Dehum(sampleRate);
  clean = new Float32Array(128);
  constructor() {
    super();
    // Listen to the guitar at rest and report how loud its noise gets.
    this.port.onmessage = () => this.learn = {left: sampleRate * 3, skip: sampleRate / 2, max: 0};
  }
  process([input], [output], p) {
    const y = output[0];
    if (!input[0]) return true;
    let x = input[0];
    // The browser may hand over fewer than 128 samples at a time.
    if (this.clean.length !== x.length) this.clean = new Float32Array(x.length);
    // The filter always runs, so switching it on is click-free.
    this.dehum.process(x, this.clean);
    if (p.hum[0] > 0.5) x = this.clean;
    const gate = p.gate[0] <= -90 ? 0 : 10 ** (p.gate[0] / 20), comp = p.comp[0];
    const threshold = 10 ** (-28 / 20), slope = comp * 0.75, makeup = 1 + comp * 1.5;
    for (let i = 0; i < x.length; i++) {
      const a = Math.abs(x[i]);
      this.env += (a - this.env) * (a > this.env ? 0.02 : 0.0006);
      if (this.learn) {
        if (this.learn.skip > 0) this.learn.skip--;
        else this.learn.max = Math.max(this.learn.max, this.env);
        if (--this.learn.left <= 0) { this.port.postMessage(this.learn.max); this.learn = null; }
      }
      const target = this.env > gate ? 1 : this.env < gate * 0.6 ? 0 : this.open > 0.5 ? 1 : 0;
      this.open += (target - this.open) * (target > this.open ? 0.02 : 0.0008);
      const g = comp && this.env > threshold ? (threshold / this.env) ** slope : 1;
      y[i] = x[i] * this.open * g * makeup;
    }
    return true;
  }
}
registerProcessor('dynamics', Dynamics);
