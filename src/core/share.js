// A sound sent to someone else: its settings, packed in a link. What comes back is rebuilt field by field.
import {complete} from './presets.js';
import {AMPS} from './amps.js';
import {CAPTURED} from './stompboxes.js';
import {PAGES, MODULES, PEDALS, BOXES, EXTRAS} from './notebook.js';

export const HOME = 'https://zorenlo-code.github.io/sound-book/';
const base = () => complete({id: '', name: ''});
const isObject = v => v !== null && typeof v === 'object' && !Array.isArray(v);

// Numbers never leave the range of their dials: a loud surprise could hurt ears or speakers.
const ranges = (() => {
  const out = {trim: [-24, 14], loCut: [20, 500]};
  const flat = (o, prefix = '', into = {}) => {
    for (const [k, v] of Object.entries(o)) if (isObject(v)) flat(v, prefix + k + '.', into); else into[prefix + k] = v;
    return into;
  };
  const knobs = [...MODULES, ...PEDALS, ...BOXES, ...EXTRAS, ...PAGES.flatMap(p => p.modules)].flatMap(m => m.knobs);
  for (const k of knobs) for (const end of [k.min, k.max]) {
    const probe = base(), before = flat(probe);
    // A value no dial writes, so that the field this one writes is seen to change.
    k.write(probe, end);
    for (const [path, v] of Object.entries(flat(probe))) if (typeof v === 'number' && (v !== before[path])) {
      const r = out[path] ??= [v, v];
      r[0] = Math.min(r[0], v); r[1] = Math.max(r[1], v);
    }
  }
  // The end of a dial that equals the default changes nothing above: keep the default inside.
  for (const [path, v] of Object.entries(flat(base()))) if (out[path]) out[path] = [Math.min(out[path][0], v), Math.max(out[path][1], v)];
  for (const c of CAPTURED) out[`stomp.${c.id}.pos`] = [0, c.positions.length - 1];
  return out;
})();

const choices = {'drive.type': ['off', 'overdrive', 'distortion', 'fuzz'], 'mod.type': ['off', 'chorus', 'phaser', 'flanger', 'tremolo'],
  'reverb.type': ['room', 'hall', 'spring', 'plate']};
const META = ['id', 'name', 'song', 'pickup', 'page', 'hint', 'own'];

function difference(value, ref) {
  const out = {};
  // A setting the defaults lack (the modulation's mix) travels too, when the sound has it.
  for (const k of new Set([...Object.keys(ref), ...Object.keys(value ?? {})])) {
    const v = ref[k];
    if (isObject(v)) { const d = difference(value?.[k] ?? v, v); if (Object.keys(d).length) out[k] = d; }
    else if (value?.[k] !== undefined && value[k] !== v && ['number', 'boolean', 'string'].includes(typeof value[k]) && (v !== undefined || k === 'mix')) out[k] = value[k];
  }
  return out;
}
const settings = preset => {
  const out = difference(complete(preset), base());
  for (const k of META) delete out[k];
  return out;
};
export const sameSound = (a, b) => a.page === b.page && !!a.own === !!b.own && JSON.stringify(settings(a)) === JSON.stringify(settings(b));

const toCode = text => btoa(String.fromCharCode(...new TextEncoder().encode(text))).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
const fromCode = code => new TextDecoder().decode(Uint8Array.from(atob(code.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0)));

export const encodeSound = preset => toCode(JSON.stringify({v: 1, n: preset.name, p: preset.page, m: preset.pickup || undefined, h: preset.hint || undefined, o: preset.own ? 1 : undefined, s: settings(preset)}));
export const shareLink = preset => HOME + '#son=' + encodeSound(preset);

function rebuild(template, given, path, cabs) {
  const out = {};
  for (const [k, def] of Object.entries(template)) {
    const at = path + k, v = isObject(given) && Object.hasOwn(given, k) ? given[k] : undefined;
    if (isObject(def)) out[k] = rebuild(def, v, at + '.', cabs);
    else if (typeof def === 'number') out[k] = Number.isFinite(v) && ranges[at] ? Math.min(ranges[at][1], Math.max(ranges[at][0], v)) : def;
    else if (typeof def === 'boolean') out[k] = typeof v === 'boolean' ? v : def;
    else if (at === 'stomp.active') out[k] = CAPTURED.some(c => c.id === v) ? v : null;
    else if (at === 'amp') out[k] = v === 'none' || AMPS.some(a => a.id === v) ? v : def;
    else if (at === 'cab') out[k] = cabs.includes(v) ? v : def;
    else out[k] = choices[at]?.includes(v) ? v : def;
    if (at.endsWith('.pos') && at.startsWith('stomp.')) out[k] = Math.round(out[k]);
  }
  return out;
}

// Reads a link, a message holding a link, or the bare code. `cabs` are the cabinets this app has.
export function decodeSound(text, {cabs}) {
  const refuse = () => new Error('Ce texte ne contient pas un son.');
  const input = String(text).trim();
  if (!input || input.length > 8000) throw refuse();
  const code = input.match(/[#?&]?son=([A-Za-z0-9_-]+)/)?.[1] ?? (/^[A-Za-z0-9_-]+$/.test(input) ? input : null);
  let data;
  try { data = JSON.parse(fromCode(code)); } catch { throw refuse(); }
  if (!isObject(data) || data.v !== 1 || !isObject(data.s)) throw refuse();
  const words = (v, max) => typeof v === 'string' ? v.slice(0, max) : '';
  const given = data.s;
  const preset = rebuild(base(), given, '', cabs);
  // Without this setting the modulation keeps the app's own blend.
  if (Number.isFinite(given.mod?.mix)) preset.mod.mix = Math.min(1, Math.max(0, given.mod.mix));
  Object.assign(preset, {id: '', name: words(data.n, 60).trim() || 'Son reçu', song: 'son partagé', pickup: words(data.m, 20), hint: words(data.h, 120),
    page: PAGES.some(p => p.id === data.p) ? data.p : 'money'});
  if (data.o === 1) preset.own = true;
  const missing = [];
  if (given.amp !== undefined && given.amp !== preset.amp) missing.push('ampli');
  if (given.cab !== undefined && given.cab !== preset.cab) missing.push('baffle');
  return {preset, missing};
}
