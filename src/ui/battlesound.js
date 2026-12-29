// His phrases: made up in his manner, played with recorded notes through his own amp and pedals, ahead of time.
import nE2 from '../../assets/notes/E2.flac';
import nF2 from '../../assets/notes/F2.flac';
import nA2 from '../../assets/notes/A2.flac';
import nC3 from '../../assets/notes/C3.flac';
import nD3 from '../../assets/notes/D3.flac';
import nE3 from '../../assets/notes/E3.flac';
import nG3 from '../../assets/notes/G3.flac';
import nB3 from '../../assets/notes/B3.flac';
import nCs4 from '../../assets/notes/C#4.flac';
import nE4 from '../../assets/notes/E4.flac';
import nG4 from '../../assets/notes/G4.flac';
import nB4 from '../../assets/notes/B4.flac';
import nC5 from '../../assets/notes/C5.flac';
import nD5 from '../../assets/notes/D5.flac';
import nF5 from '../../assets/notes/F5.flac';
import nGs5 from '../../assets/notes/G#5.flac';
import nAs5 from '../../assets/notes/A#5.flac';
import {createEngine} from './engine.js';
import {BUILTINS, complete} from '../core/presets.js';
import {STYLES, noteName, phrase, renderPhrase} from '../core/battle.js';

const NOTES = {'E2': nE2, 'F2': nF2, 'A2': nA2, 'C3': nC3, 'D3': nD3, 'E3': nE3, 'G3': nG3, 'B3': nB3, 'C#4': nCs4, 'E4': nE4, 'G4': nG4, 'B4': nB4, 'C5': nC5, 'D5': nD5, 'F5': nF5, 'G#5': nGs5, 'A#5': nAs5};
let bank = null;
async function loadBank(ctx) {
  bank ??= Promise.all(Object.entries(NOTES).map(async ([name, bytes]) => {
    const audio = await ctx.decodeAudioData(bytes.slice().buffer);
    return {midi: noteName(name), data: audio.getChannelData(0), rate: audio.sampleRate};
  }));
  return bank;
}

export const canBattle = id => id in STYLES;

// An AudioBuffer of one phrase by this guitarist, amplified. `seed` picks the phrase and which of his sounds plays it.
// `sound`: the preset to play through; without one the seed picks among his own.
export async function makeVoice(id, seed, rate, {amp = true, sound = null, getFile} = {}) {
  const style = STYLES[id], made = phrase(style, seed);
  const preset = complete(sound ?? BUILTINS.find(p => p.id === style.sounds[seed % style.sounds.length]));
  // Room after the last note for the amp, echo and reverb to die away.
  const ctx = new OfflineAudioContext(1, Math.ceil((made.seconds + (style.tail ?? 0.9)) * rate), rate);
  const [notes, engine] = await Promise.all([loadBank(ctx), createEngine(ctx, getFile)]);
  // Studio recordings have no mains hum to remove.
  engine.noise({hum: false});
  await engine.apply(preset);
  const dry = renderPhrase(made, notes, rate);
  const buffer = ctx.createBuffer(1, dry.length, rate);
  // As loud as a guitar plugged into the interface.
  buffer.copyToChannel(dry.map(v => v * 0.4), 0);
  const source = new AudioBufferSourceNode(ctx, {buffer});
  if (amp) { source.connect(engine.input); engine.output.connect(ctx.destination); }
  else source.connect(ctx.destination);
  source.start();
  const out = await ctx.startRendering(), data = out.getChannelData(0);
  // Every guitarist about as loud as the next, clean or saturated, without ever clipping.
  let peak = 0, sum = 0, heard = 0;
  for (const v of data) { const a = Math.abs(v); if (a > peak) peak = a; if (a > 0.005) { sum += v * v; heard++; } }
  const k = peak > 0 ? Math.min(0.85 / peak, 0.14 / Math.sqrt(sum / heard || 1)) : 0;
  const fade = Math.round(rate * 0.3);
  for (let i = 0; i < data.length; i++) data[i] *= k * Math.min(1, (data.length - i) / fade);
  return {buffer: out, notes: made.notes, seconds: made.seconds, sound: preset.name};
}
