// Keeps the guitar (input 0) and the backing (input 1) of a take, side by side, while told to.
class Recorder extends AudioWorkletProcessor {
  constructor() {
    super();
    this.on = false; this.fill = 0; this.new();
    this.port.onmessage = ({data}) => {
      if (data === 'start') { this.on = true; this.new(); }
      else { this.on = false; this.send(); this.port.postMessage({done: true}); }
    };
  }
  new() { this.a = new Float32Array(4096); this.b = new Float32Array(4096); this.fill = 0; }
  send() {
    if (!this.fill) return;
    const guitar = this.a.slice(0, this.fill), backing = this.b.slice(0, this.fill);
    this.port.postMessage({guitar, backing}, [guitar.buffer, backing.buffer]);
    this.new();
  }
  process([a, b]) {
    if (!this.on) return true;
    const frames = a[0]?.length || b[0]?.length || 128;
    if (this.fill + frames > 4096) this.send();
    if (a[0]) this.a.set(a[0], this.fill);
    if (b[0]) this.b.set(b[0], this.fill);
    this.fill += frames;
    if (this.fill >= 4096) this.send();
    return true;
  }
}
registerProcessor('recorder', Recorder);
