// The recorded hits: per drum, soft, accented, and a second take so that a beat never repeats exactly.
import rk0 from '../../assets/drums/rock-k0.wav';
import rk1 from '../../assets/drums/rock-k1.wav';
import rs0 from '../../assets/drums/rock-s0.wav';
import rs1 from '../../assets/drums/rock-s1.wav';
import rs2 from '../../assets/drums/rock-s2.wav';
import rh0 from '../../assets/drums/rock-h0.wav';
import rh1 from '../../assets/drums/rock-h1.wav';
import rh2 from '../../assets/drums/rock-h2.wav';
import jk0 from '../../assets/drums/jazz-k0.wav';
import jk1 from '../../assets/drums/jazz-k1.wav';
import js0 from '../../assets/drums/jazz-s0.wav';
import js1 from '../../assets/drums/jazz-s1.wav';
import js2 from '../../assets/drums/jazz-s2.wav';
import jh0 from '../../assets/drums/jazz-h0.wav';
import jh1 from '../../assets/drums/jazz-h1.wav';
import jh2 from '../../assets/drums/jazz-h2.wav';
import {pcm} from './drums.js';

const load = hits => Object.fromEntries(Object.entries(hits).map(([drum, list]) => [drum, list.map(pcm)]));
export const KITS = {
  rock: load({k: [rk0, rk1], s: [rs0, rs1, rs2], h: [rh0, rh1, rh2]}),
  jazz: load({k: [jk0, jk1], s: [js0, js1, js2], h: [jh0, jh1, jh2]}),
};
