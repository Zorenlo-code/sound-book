// Two pedals that need to follow the note itself: an octaver and an auto-wah. No lookahead, so no added delay.
export class Octaver {
  // A flip-flop divider, as in the classic analogue octave pedals: one note at a time.
  constructor(rate) { this.k = 1 - Math.exp(-2 * Math.PI * 400 / rate); this.a = 0; this.b = 0; this.env = 0; this.armed = false; this.sign = 1; this.out = 0; }
  run(x, mix) {
    this.a += (x - this.a) * this.k; this.b += (this.a - this.b) * this.k;
    const level = Math.abs(this.b);
    this.env += (level - this.env) * (level > this.env ? 0.01 : 0.0008);
    // A crossing counts only after the wave has been clearly below zero, so harmonics do not retrigger it.
    if (this.b < -0.3 * this.env) this.armed = true;
    else if (this.armed && this.b > 0.3 * this.env) { this.armed = false; this.sign = -this.sign; }
    this.out += (this.sign * this.env - this.out) * this.k;
    return x * (1 - mix * 0.5) + this.out * mix * 1.6;
  }
}
export class AutoWah {
  // A resonant filter that opens as the string is hit harder.
  constructor(rate) { this.rate = rate; this.env = 0; this.low = 0; this.band = 0; this.hz = 300; }
  run(x, sensitivity, resonance) {
    const level = Math.abs(x);
    this.env += (level - this.env) * (level > this.env ? 0.004 : 0.0004);
    this.hz = 300 + 2200 * Math.min(1, this.env * (3 + sensitivity * 40));
    const f = 2 * Math.sin(Math.PI * this.hz / this.rate), damp = 0.45 - resonance * 0.35;
    this.low += f * this.band;
    this.band += f * (x - this.low - damp * this.band);
    return this.band * (0.6 + damp) * 2;
  }
}
