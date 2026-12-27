import {Octaver, AutoWah} from './stomp-core.js';

class Stomps extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return ['wah', 'sense', 'peak', 'octave'].map(name => ({name, defaultValue: 0, automationRate: 'k-rate'}));
  }
  octaver = new Octaver(sampleRate);
  auto = new AutoWah(sampleRate);
  process([input], [output], p) {
    const x = input[0], y = output[0];
    if (!x) return true;
    const wah = p.wah[0] > 0.5, mix = p.octave[0];
    for (let i = 0; i < x.length; i++) {
      let v = x[i];
      if (mix > 0.001) v = this.octaver.run(v, mix);
      if (wah) v = this.auto.run(v, p.sense[0], p.peak[0]);
      y[i] = v;
    }
    return true;
  }
}
registerProcessor('stomps', Stomps);
