// Narrow notches on every multiple of the mains frequency. No added latency.
export class Dehum {
  constructor(sampleRate, mains = 50, width = 3, top = 5000) {
    this.stages = [];
    for (let f = mains; f <= top; f += mains) {
      const w = 2 * Math.PI * f / sampleRate, beta = Math.tan(Math.PI * width / sampleRate), g = 1 / (1 + beta);
      this.stages.push({g, c: -2 * g * Math.cos(w), a2: 2 * g - 1, z1: 0, z2: 0});
    }
  }
  process(input, output) {
    output.set(input);
    for (const s of this.stages)
      for (let i = 0; i < output.length; i++) {
        const x = output[i], y = s.g * x + s.z1;
        s.z1 = s.c * x - s.c * y + s.z2;
        s.z2 = s.g * x - s.a2 * y;
        output[i] = y;
      }
  }
}
