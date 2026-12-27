// guitar -> gate/comp -> wah -> fuzz -> drive -> NAM amp -> cab IR -> high cut -> EQ -> modulation -> delay -> reverb -> volume
import {NamEngine, IrNode} from 'neural-amp-modeler-wasm';
import wasm from '../../assets/nam-engine.wasm';
import namWorklet from 'text:../../assets/nam-worklet.js';
import dynamicsWorklet from 'worklet:../core/dynamics-worklet.js';
import stompWorklet from 'worklet:../core/stomp-worklet.js';
import {capture} from '../core/stompboxes.js';
import jcm900 from '../../assets/models/jcm900.nam';
import ac15 from '../../assets/models/ac15.nam';
import peavey5150 from '../../assets/models/peavey5150.nam';
import jsx from '../../assets/models/jsx.nam';
import shirley from '../../assets/models/shirley.nam';
import ts9a from '../../assets/models/ts9a.nam';
import ts9b from '../../assets/models/ts9b.nam';
import od808 from '../../assets/models/od808.nam';
import sd1 from '../../assets/models/sd1.nam';
import ds1a from '../../assets/models/ds1a.nam';
import ds1b from '../../assets/models/ds1b.nam';
import klona from '../../assets/models/klona.nam';
import klonb from '../../assets/models/klonb.nam';
import hm2 from '../../assets/models/hm2.nam';
import jcm from '../../assets/models/jcm.nam';
import deluxe from '../../assets/models/deluxe-a2.nam';
import ac10 from '../../assets/models/ac10.nam';
import dumble from '../../assets/models/dumble.nam';
import jc from '../../assets/models/jc.nam';
import evh from '../../assets/models/5153.nam';
import jcm2000 from '../../assets/models/jcm2000.nam';
import jvm from '../../assets/models/jvm.nam';
import twin from '../../assets/models/twin.nam';
import mesa4 from '../../assets/models/mesa4.nam';
import engl from '../../assets/models/engl.nam';
import orange from '../../assets/models/orange.nam';
import laney from '../../assets/models/laney.nam';
import mig50 from '../../assets/models/mig50.nam';
import {ampById} from '../core/amps.js';
import celestion from '../../assets/irs/celestion.wav';
import eminence from '../../assets/irs/eminence.wav';
import mesa from '../../assets/irs/mesa.wav';
import plate from '../../assets/irs/plate.wav';
import spring from '../../assets/irs/spring.wav';
import {wahHz} from '../core/presets.js';

const MODELS = {jcm, 'deluxe-a2': deluxe, ac10, dumble, jc, '5153': evh, jcm2000, jvm, twin, mesa4, engl, orange, laney, mig50, jcm900, ac15, peavey5150, jsx, shirley};
const BOXES = {ts9a, ts9b, od808, sd1, ds1a, ds1b, klona, klonb, hm2};
export const CABS = {celestion: ['Celestion', celestion], eminence: ['Eminence', eminence], mesa: ['Mesa', mesa]};
const REVERBS = {spring, plate};

// A page opened from disk has no origin: blob: worklets are refused there, data: ones load.
export const moduleUrl = source => 'data:text/javascript;charset=utf-8,' + encodeURIComponent(source);
const gainOf = db => 10 ** (db / 20);

// The NAM package loads two files by URL; a single HTML page serves them from memory.
async function attachNam(ctx) {
  const realFetch = window.fetch, add = ctx.audioWorklet.addModule;
  const workletUrl = moduleUrl(namWorklet);
  window.fetch = url => String(url).endsWith('nam-engine.wasm') ? Promise.resolve(new Response(wasm.slice())) : realFetch(url);
  ctx.audioWorklet.addModule = url => add.call(ctx.audioWorklet, String(url).endsWith('nam-worklet.js') ? workletUrl : url);
  try { return await NamEngine.attach(ctx, {assetBaseUrl: 'https://studio.invalid/'}); }
  finally { window.fetch = realFetch; ctx.audioWorklet.addModule = add; }
}

function curve(type, amount) {
  // RAT: an op-amp pushed into hard clipping. Fuzz Face: two germanium stages, lopsided.
  if (type === 'rat') return Float32Array.from({length: 4096}, (_, i) => Math.max(-0.45, Math.min(0.45, (i / 4095 * 2 - 1) * (4 + amount * amount * 300))));
  if (type === 'face') return Float32Array.from({length: 4096}, (_, i) => {
    const x = (i / 4095 * 2 - 1) * (3 + amount * 60);
    return x >= 0 ? 0.5 * Math.tanh(x) : 0.3 * Math.tanh(x * 0.6);
  });
  // The sustaining, symmetrical clipping of a Big Muff style fuzz.
  if (type === 'muff') return Float32Array.from({length: 2048}, (_, i) => Math.tanh((2 + amount * 80) * (i / 2047 * 2 - 1)) * 0.5);
  const c = new Float32Array(2048), k = 1 + amount * (type === 'overdrive' ? 12 : type === 'distortion' ? 40 : 90);
  for (let i = 0; i < c.length; i++) {
    const x = i / (c.length - 1) * 2 - 1;
    if (type === 'overdrive') c[i] = Math.tanh(k * x) / Math.tanh(k) * 0.7;
    else if (type === 'distortion') c[i] = Math.max(-0.6, Math.min(0.6, k * x * 0.35));
    else c[i] = x >= 0 ? (1 - Math.exp(-k * x)) * 0.6 : -(1 - Math.exp(k * x * 0.55)) * 0.45;
  }
  return c;
}

// A short room, computed so that its decay can be turned: early reflections then a noise tail.
function roomIr(ctx, decay, predelay = 0.012) {
  const rate = ctx.sampleRate, out = ctx.createBuffer(2, Math.ceil(rate * Math.min(decay, 4)), rate);
  let seed = 7;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647 * 2 - 1;
  for (let c = 0; c < 2; c++) {
    const data = out.getChannelData(c);
    for (let i = Math.round(rate * predelay); i < data.length; i++) data[i] = random() * Math.exp(-6.9 * i / rate / decay) * 0.09;
    for (const [ms, a] of [[4, 0.6], [7, -0.45], [11, 0.38], [17, -0.3], [23, 0.22]]) data[Math.round(rate * (ms + c * 0.7) / 1000)] += a * 0.7;
  }
  return out;
}
// Shortens a recorded tail; at 4 s the recording is left as it is.
function shorten(ctx, ir, decay) {
  if (decay >= 4) return ir;
  const out = ctx.createBuffer(ir.numberOfChannels, ir.length, ir.sampleRate);
  for (let c = 0; c < ir.numberOfChannels; c++) out.copyToChannel(ir.getChannelData(c).map((v, i) => v * Math.exp(-6.9 * i / ir.sampleRate / decay)), c);
  return out;
}

// An impulse response often opens with silence, which would be heard as delay.
function trimStart(ctx, ir) {
  const first = ir.getChannelData(0), peak = first.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
  const start = first.findIndex(v => Math.abs(v) > peak * 0.05);
  if (start <= 0) return ir;
  const out = ctx.createBuffer(ir.numberOfChannels, ir.length - start, ir.sampleRate);
  for (let c = 0; c < ir.numberOfChannels; c++) out.copyToChannel(ir.getChannelData(c).subarray(start), c);
  return out;
}

export async function createEngine(ctx, getFile = async () => null) {
  await ctx.audioWorklet.addModule(moduleUrl(dynamicsWorklet));
  await ctx.audioWorklet.addModule(moduleUrl(stompWorklet));
  const nam = await attachNam(ctx);
  const gain = (v = 1) => new GainNode(ctx, {gain: v});
  const filter = (type, frequency, o = {}) => new BiquadFilterNode(ctx, {type, frequency, ...o});
  const chain = (...nodes) => nodes.reduce((a, b) => (a.connect(b), b));

  const input = gain();
  const dynamics = new AudioWorkletNode(ctx, 'dynamics', {channelCount: 1, channelCountMode: 'explicit', outputChannelCount: [1]});

  const driveIn = gain(), shaper = new WaveShaperNode(ctx, {oversample: 'none'});
  const tight = filter('highpass', 20), smooth = filter('lowpass', 18000), driveOut = gain();

  const compOut = gain();
  const fuzzIn = gain(), fuzz = new WaveShaperNode(ctx, {oversample: '2x'}), fuzzTone = filter('lowpass', 18000), fuzzOut = gain();
  const hiCut = filter('lowpass', 20000), loCut = filter('highpass', 20);
  const wahBand = filter('bandpass', 938, {Q: 2.5}), wahWet = gain(0), wahDry = gain();

  const stomps = new AudioWorkletNode(ctx, 'stomps', {channelCount: 1, channelCountMode: 'explicit', outputChannelCount: [1]});
  const faceIn = gain(), face = new WaveShaperNode(ctx, {oversample: '2x'}), faceTone = filter('lowpass', 20000), faceOut = gain();
  const ratTight = filter('highpass', 10), rat = new WaveShaperNode(ctx, {oversample: '4x'}), ratTone = filter('lowpass', 20000), ratOut = gain();
  // One captured pedal at a time, in front of the amp; `boxDry` carries the sound when none is on.
  const box = await nam.createNode(), boxDry = gain(), boxIn = gain(0), boxTone = filter('highshelf', 2200), boxOut = gain(0);

  // Uni-Vibe: four staggered all-pass stages swept by a lopsided oscillator, half dry, half wet.
  const vibeIn = gain(), vibeOut = gain(), vibeDry = gain(), vibeWet = gain(0), vibeDepth = gain(0);
  const vibeLfo = new OscillatorNode(ctx, {frequency: 1.8});
  vibeLfo.setPeriodicWave(ctx.createPeriodicWave(new Float32Array([0, 0, 0, 0]), new Float32Array([0, 1, 0.35, 0.1])));
  const vibeStages = [120, 450, 1100, 3200].map(f => filter('allpass', f, {Q: 0.5}));
  vibeLfo.connect(vibeDepth); vibeStages.forEach(s => vibeDepth.connect(s.detune)); vibeLfo.start();
  chain(vibeIn, vibeDry, vibeOut); chain(vibeIn, ...vibeStages, vibeWet, vibeOut);

  // Tape echo: each repeat loses highs and lows, saturates a little, and the tape wavers.
  const tapeIn = gain(), tapeOut = gain(), tape = new DelayNode(ctx, {maxDelayTime: 1.2}), tapeHigh = filter('lowpass', 2600), tapeLow = filter('highpass', 160);
  const tapeSat = new WaveShaperNode(ctx), tapeBack = gain(0), tapeMix = gain(0), wow = new OscillatorNode(ctx, {frequency: 0.7}), wowDepth = gain(0.0012);
  tapeSat.curve = Float32Array.from({length: 1024}, (_, i) => Math.tanh(i / 1023 * 2 - 1));
  wow.connect(wowDepth).connect(tape.delayTime); wow.start();
  tapeIn.connect(tapeOut); chain(tapeIn, tape, tapeLow, tapeHigh, tapeSat, tapeBack, tape); chain(tapeSat, tapeMix, tapeOut);

  const amp = await nam.createNode();
  const cab = new IrNode(ctx);
  const low = filter('lowshelf', 180), mid = filter('peaking', 750, {Q: 0.8}), high = filter('highshelf', 3200);

  const modIn = gain(), modOut = gain(), modDry = gain(), modWet = gain(0), trem = gain();
  const lfo = new OscillatorNode(ctx, {frequency: 1}), chorus = new DelayNode(ctx, {delayTime: 0.014});
  const chorusDepth = gain(0), phaserDepth = gain(0), tremDepth = gain(0);
  const stages = [350, 700, 1400, 2800].map(f => filter('allpass', f, {Q: 0.6}));
  lfo.connect(chorusDepth).connect(chorus.delayTime);
  lfo.connect(phaserDepth); stages.forEach(s => phaserDepth.connect(s.detune));
  lfo.connect(tremDepth).connect(trem.gain);
  lfo.start();
  chain(modIn, trem, modDry, modOut);
  chain(modIn, chorus, modWet); chain(modIn, ...stages);
  // Flanger: a very short moving delay fed back into itself.
  const flanger = new DelayNode(ctx, {delayTime: 0.005}), flangerBack = gain(0.6), flangerDepth = gain(0), flangerSend = gain(0);
  lfo.connect(flangerDepth).connect(flanger.delayTime);
  chain(modIn, flanger, flangerSend, modWet); chain(flanger, flangerBack, flanger);
  const chorusSend = gain(0), phaserSend = gain(0);
  chorus.disconnect(); chain(chorus, chorusSend, modWet); chain(stages.at(-1), phaserSend, modWet);
  modWet.connect(modOut);

  const delayIn = gain(), delayOut = gain(), delay = new DelayNode(ctx, {maxDelayTime: 2});
  const feedback = gain(0), tone = filter('lowpass', 3500), delayMix = gain(0);
  delayIn.connect(delayOut); chain(delayIn, delay, tone, feedback, delay); chain(tone, delayMix, delayOut);

  const reverb = new IrNode(ctx), volume = gain();
  const limiter = new WaveShaperNode(ctx);
  limiter.curve = Float32Array.from({length: 2048}, (_, i) => {
    const x = i / 2047 * 2 - 1, a = Math.abs(x);
    return a < 0.8 ? x : Math.sign(x) * (0.8 + 0.19 * Math.tanh((a - 0.8) / 0.19));
  });

  chain(input, dynamics, stomps, compOut, wahDry, fuzzIn);
  chain(compOut, wahBand, wahWet, fuzzIn);
  chain(fuzzIn, fuzz, fuzzTone, fuzzOut, faceIn, face, faceTone, faceOut, ratTight, rat, ratTone, ratOut, driveIn);
  chain(driveIn, tight, shaper, smooth, driveOut, boxDry, amp, cab.input);
  chain(driveOut, boxIn, box, boxTone, boxOut, amp);
  chain(cab.output, loCut, hiCut, low, mid, high, vibeIn);
  chain(vibeOut, modIn);
  chain(modOut, delayIn);
  chain(delayOut, tapeIn);
  chain(tapeOut, reverb.input);
  chain(reverb.output, volume, limiter);

  const decoded = new Map();
  async function buffer(key, bytes) {
    if (!decoded.has(key)) decoded.set(key, await ctx.decodeAudioData(bytes.slice().buffer));
    return decoded.get(key);
  }

  let loadedBox = null, loadedAmp = null, loadedCab = null, loadedReverb = null, queue = Promise.resolve();
  async function swap(p, warnings) {
    if (p.amp !== loadedAmp) {
      const json = MODELS[p.amp] ?? (p.amp === 'none' ? null : await getFile(p.amp));
      try {
        if (json) await amp.loadModel(typeof json === 'string' ? json : new TextDecoder().decode(json));
        else { await amp.unloadModel(); if (p.amp !== 'none') warnings.push('Ampli introuvable : son sans ampli.'); }
        loadedAmp = p.amp;
      } catch (e) { loadedAmp = null; await amp.unloadModel(); warnings.push('Fichier d’ampli illisible : ' + e.message); }
    }
    const wanted = boxFile(p);
    if (wanted !== loadedBox) {
      try {
        if (wanted) await box.loadModel(BOXES[wanted]);
        else await box.unloadModel();
        loadedBox = wanted;
      } catch (e) { loadedBox = null; await box.unloadModel(); warnings.push('Pédale illisible : ' + e.message); }
    }
    if (p.cab !== loadedCab) {
      try {
        const bytes = CABS[p.cab]?.[1] ?? (p.cab === 'none' ? null : await getFile(p.cab));
        if (!bytes && p.cab !== 'none') warnings.push('Baffle introuvable : son sans baffle.');
        cab.load(bytes ? trimStart(ctx, await buffer(p.cab, new Uint8Array(bytes))) : null);
        loadedCab = p.cab;
      } catch { warnings.push('Fichier de baffle illisible.'); }
    }
    const key = p.reverb.type + p.reverb.decay;
    if (key !== loadedReverb) {
      const ir = p.reverb.type === 'room' ? roomIr(ctx, p.reverb.decay) : p.reverb.type === 'hall' ? roomIr(ctx, p.reverb.decay, 0.035) : shorten(ctx, await buffer(p.reverb.type, REVERBS[p.reverb.type]), p.reverb.decay);
      reverb.load(ir, {mix: p.reverb.on ? p.reverb.mix : 0});
      loadedReverb = key;
    }
  }

  const boxFile = p => capture(p.stomp.active)?.positions[p.stomp[p.stomp.active].pos]?.[0] ?? null;
  let noise = {hum: true, floorDb: null}, last = null;
  function set(p) {
    last = p;
    const at = (param, v) => param.setTargetAtTime(v, ctx.currentTime, 0.015);
    at(input.gain, gainOf(p.inputDb));
    // A measured noise floor (stored without the preset's input gain) raises the gate above it.
    at(dynamics.parameters.get('gate'), noise.floorDb === null || p.gate <= -90 ? p.gate : Math.max(p.gate, noise.floorDb + p.inputDb + 5));
    at(dynamics.parameters.get('hum'), noise.hum ? 1 : 0);
    at(dynamics.parameters.get('comp'), p.compOn ? p.comp : 0);
    at(compOut.gain, p.compOn ? gainOf(p.compLevel) : 1);
    at(wahBand.frequency, wahHz(p.wah.pos));
    at(wahWet.gain, p.wah.on ? 2 : 0);
    at(wahDry.gain, p.wah.on ? 0.15 : 1);
    const f = p.fuzz;
    fuzz.curve = f.on ? curve('muff', f.amount) : null;
    at(fuzzTone.frequency, f.on ? 1500 * 5 ** f.tone : 18000);
    at(fuzzOut.gain, f.on ? gainOf(f.level) : 1);
    at(stomps.parameters.get('wah'), p.auto.on ? 1 : 0);
    at(stomps.parameters.get('sense'), p.auto.sense);
    at(stomps.parameters.get('peak'), p.auto.peak);
    at(stomps.parameters.get('octave'), p.octave.on ? p.octave.mix : 0);
    face.curve = p.face.on ? curve('face', p.face.amount) : null;
    at(faceTone.frequency, p.face.on ? 5200 : 20000);
    at(faceOut.gain, p.face.on ? gainOf(p.face.level - 2) : 1);
    rat.curve = p.rat.on ? curve('rat', p.rat.amount) : null;
    at(ratTight.frequency, p.rat.on ? 90 : 10);
    at(ratTone.frequency, p.rat.on ? 900 * 9 ** p.rat.tone : 20000);
    at(ratOut.gain, p.rat.on ? gainOf(p.rat.level - 4) : 1);
    // The capture is heard only once its file is the one loaded.
    const file = boxFile(p), heard = file !== null && file === loadedBox, dial = heard ? p.stomp[p.stomp.active] : null;
    at(boxDry.gain, heard ? 0 : 1);
    at(boxIn.gain, heard ? gainOf(dial.input) : 0);
    at(boxTone.gain, heard ? (dial.tone - 0.5) * 16 : 0);
    at(boxOut.gain, heard ? gainOf(dial.level + capture(p.stomp.active).positions[dial.pos][2]) : 0);
    at(vibeLfo.frequency, p.vibe.rate);
    at(vibeDepth.gain, p.vibe.on ? 1800 * p.vibe.depth : 0);
    at(vibeDry.gain, p.vibe.on ? 0.6 : 1);
    at(vibeWet.gain, p.vibe.on ? 0.6 : 0);
    at(tape.delayTime, p.tape.time / 1000);
    at(tapeBack.gain, p.tape.on ? p.tape.feedback : 0);
    at(tapeMix.gain, p.tape.on ? p.tape.mix : 0);
    at(loCut.frequency, p.loCut);
    at(hiCut.frequency, Math.min(p.hiCut, ctx.sampleRate / 2));
    const d = p.drive, on = d.type !== 'off';
    shaper.curve = on ? curve(d.type, d.amount) : null;
    at(tight.frequency, d.type === 'overdrive' ? 180 : d.type === 'distortion' ? 90 : 20);
    at(smooth.frequency, on ? 6500 * 4 ** (d.tone - 0.5) : 18000);
    at(driveOut.gain, on ? gainOf(d.level) : 1);
    at(low.gain, p.eq.bass); at(mid.gain, p.eq.mid); at(high.gain, p.eq.treble);
    const m = p.mod;
    at(lfo.frequency, m.type === 'tremolo' ? m.rate * 4 : m.rate);
    at(chorusDepth.gain, m.type === 'chorus' ? 0.004 * m.depth : 0);
    at(chorusSend.gain, m.type === 'chorus' ? 1 : 0);
    at(phaserDepth.gain, m.type === 'phaser' ? 1400 * m.depth : 0);
    at(phaserSend.gain, m.type === 'phaser' ? 1 : 0);
    at(flangerDepth.gain, m.type === 'flanger' ? 0.002 * m.depth : 0);
    at(flangerSend.gain, m.type === 'flanger' ? 1 : 0);
    at(tremDepth.gain, m.type === 'tremolo' ? 0.45 * m.depth : 0);
    at(trem.gain, m.type === 'tremolo' ? 1 - 0.45 * m.depth : 1);
    // The dry sound gives way as the effect is mixed in: 0.7 and 0.7 by default.
    const wet = m.mix ?? 0.7;
    at(modDry.gain, ['chorus', 'phaser', 'flanger'].includes(m.type) ? 1 - wet * 3 / 7 : 1);
    at(modWet.gain, wet);
    at(delay.delayTime, p.delay.time / 1000);
    at(feedback.gain, p.delay.on ? p.delay.feedback : 0);
    at(delayMix.gain, p.delay.on ? p.delay.mix : 0);
    if (loadedReverb) reverb.setMix(p.reverb.on ? p.reverb.mix : 0);
    at(volume.gain, gainOf(p.volume + p.trim + (ampById(p.amp)?.trim ?? 0)));
  }

  return {
    input, output: limiter,
    noise(settings) { noise = {...noise, ...settings}; if (last) set(last); },
    measureNoise() {
      return new Promise(resolve => {
        dynamics.port.onmessage = ({data}) => resolve(20 * Math.log10(data + 1e-9) - (last?.inputDb ?? 0));
        dynamics.port.postMessage('learn');
      });
    },
    // Calls are queued so that quick preset clicks cannot load two models at once.
    apply(preset) {
      const p = structuredClone(preset), warnings = [];
      set(p);
      return (queue = queue.then(() => swap(p, warnings)).then(() => { set(p); return warnings; }));
    },
  };
}
