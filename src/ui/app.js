import {openGuitar} from './input.js';
import {createTuner} from './tuner.js';
import looperWorklet from 'worklet:../core/looper-worklet.js';
import {fade} from '../core/looper-core.js';
import {createEngine, moduleUrl, CABS} from './engine.js';
import {AMPS, ampById} from '../core/amps.js';
import {encodeSound, decodeSound, shareLink, sameSound} from '../core/share.js';
import {BUILTINS, complete, blank} from '../core/presets.js';
import {PATTERNS, renderBar} from '../core/drums.js';
import {KITS} from '../core/kits.js';
import {encodeWav} from '../core/wav.js';
import * as store from './store.js';
import './nav.jsx';
import {renderModules} from './paper.js';
import {createCharacters} from './guitarist.js';
import {createSketch} from './sketch.js';
import {PAGES, PEDALS, BOXES, EXTRAS} from '../core/notebook.js';
import {capture} from '../core/stompboxes.js';
import pageBrick from '../../assets/carnet/page-brick.webp';
import pageBrickFrame from '../../assets/carnet/page-brick-frame.webp';
import gilmourSprite from '../../assets/carnet/guitarist-gilmour.webp';
import {turnPage, isTurning} from './turn.js';
import {renderChooser} from './chooser.js';
import {createPopbook} from './popbook.js';
import {canBattle} from './battlesound.js';
import {makeVoice} from './battlesound.js';
import pageHome from '../../assets/carnet/page-home.webp';
import pageHomeTall from '../../assets/carnet/page-home-tall.webp';
import pageHomeFrame from '../../assets/carnet/page-home-frame.webp';
import pageHomeTallFrame from '../../assets/carnet/page-home-tall-frame.webp';
import pageGod from '../../assets/carnet/page-god.webp';
import pageGodFrame from '../../assets/carnet/page-god-frame.webp';
import vaiSprite from '../../assets/carnet/guitarist-vai.webp';
import pageKravitz from '../../assets/carnet/page-kravitz.webp';
import pageNuno from '../../assets/carnet/page-nuno.webp';
import pageMay from '../../assets/carnet/page-may.webp';
import pageSantana from '../../assets/carnet/page-santana.webp';
import pageHenson from '../../assets/carnet/page-henson.webp';
import pageKravitzFrame from '../../assets/carnet/page-kravitz-frame.webp';
import pageNunoFrame from '../../assets/carnet/page-nuno-frame.webp';
import pageMayFrame from '../../assets/carnet/page-may-frame.webp';
import pageSantanaFrame from '../../assets/carnet/page-santana-frame.webp';
import pageHensonFrame from '../../assets/carnet/page-henson-frame.webp';
import kravitzSprite from '../../assets/carnet/guitarist-kravitz.webp';
import nunoSprite from '../../assets/carnet/guitarist-nuno.webp';
import maySprite from '../../assets/carnet/guitarist-may.webp';
import santanaSprite from '../../assets/carnet/guitarist-santana.webp';
import hensonSprite from '../../assets/carnet/guitarist-henson.webp';
import pageOffspring from '../../assets/carnet/page-offspring.webp';
import pageOffspringFrame from '../../assets/carnet/page-offspring-frame.webp';
import offspringSprite from '../../assets/carnet/guitarist-offspring.webp';
import pageClapton from '../../assets/carnet/page-clapton.webp';
import pageClaptonFrame from '../../assets/carnet/page-clapton-frame.webp';
import claptonSprite from '../../assets/carnet/guitarist-clapton.webp';
import pageGreenday from '../../assets/carnet/page-greenday.webp';
import pageGreendayFrame from '../../assets/carnet/page-greenday-frame.webp';
import greendaySprite from '../../assets/carnet/guitarist-greenday.webp';
import pageCobain from '../../assets/carnet/page-cobain.webp';
import pageCobainFrame from '../../assets/carnet/page-cobain-frame.webp';
import cobainSprite from '../../assets/carnet/guitarist-cobain.webp';
import pageAngus from '../../assets/carnet/page-angus.webp';
import pageAngusFrame from '../../assets/carnet/page-angus-frame.webp';
import angusSprite from '../../assets/carnet/guitarist-angus.webp';
import pageSrv from '../../assets/carnet/page-srv.webp';
import pageSrvFrame from '../../assets/carnet/page-srv-frame.webp';
import srvSprite from '../../assets/carnet/guitarist-srv.webp';
import pageEdge from '../../assets/carnet/page-edge.webp';
import pageEdgeFrame from '../../assets/carnet/page-edge-frame.webp';
import edgeSprite from '../../assets/carnet/guitarist-edge.webp';
import pageSatriani from '../../assets/carnet/page-satriani.webp';
import pageSatrianiFrame from '../../assets/carnet/page-satriani-frame.webp';
import satrianiSprite from '../../assets/carnet/guitarist-satriani.webp';
import pageVanhalen from '../../assets/carnet/page-vanhalen.webp';
import pageVanhalenFrame from '../../assets/carnet/page-vanhalen-frame.webp';
import vanhalenSprite from '../../assets/carnet/guitarist-vanhalen.webp';
import pageHendrix from '../../assets/carnet/page-hendrix.webp';
import pageHendrixFrame from '../../assets/carnet/page-hendrix-frame.webp';
import hendrixSprite from '../../assets/carnet/guitarist-hendrix.webp';
import pageDoor from '../../assets/carnet/page-door.webp';
import pageDoorFrame from '../../assets/carnet/page-door-frame.webp';
import slashSprite from '../../assets/carnet/guitarist-slash.webp';
import pageMoney from '../../assets/carnet/page-money.webp';
import pageMoneyFrame from '../../assets/carnet/page-money-frame.webp';
import knopflerSprite from '../../assets/carnet/guitarist-knopfler.webp';
import paperTexture from '../../assets/carnet/paper.webp';
import tape from '../../assets/carnet/masking-tape.webp';
import kraftCard from '../../assets/carnet/card-kraft.webp';
import roseCard from '../../assets/carnet/card-rose.webp';
import oliveCard from '../../assets/carnet/card-olive.webp';
import moutardeCard from '../../assets/carnet/card-moutarde.webp';
import bleuCard from '../../assets/carnet/card-bleu.webp';
import vertCard from '../../assets/carnet/card-vert.webp';

const $ = id => document.getElementById(id);
const frames = list => list.map(([x, y, w, h]) => ({x, y, w, h}));
// The drawings of each page.
const ART = {
  money: {background: pageMoney, frame: pageMoneyFrame, guitar: {url: knopflerSprite, frames: frames([[0, 0, 477, 594], [481, 0, 477, 576], [0, 598, 477, 583], [481, 598, 477, 549]])}},
  gilmour: {background: pageBrick, frame: pageBrickFrame, guitar: {url: gilmourSprite, frames: frames([[0, 0, 470, 581], [474, 0, 470, 549], [0, 585, 470, 572], [474, 585, 470, 546]])}},
  vai: {background: pageGod, frame: pageGodFrame, guitar: {url: vaiSprite, frames: frames([[167, 8, 412, 588], [760, 30, 433, 566], [75, 636, 481, 597], [743, 687, 472, 544]])}},
  slash: {background: pageDoor, frame: pageDoorFrame, guitar: {url: slashSprite, frames: frames([[160, 5, 383, 600], [750, 22, 407, 582], [70, 627, 476, 610], [741, 677, 452, 559]])}},
  cobain: {background: pageCobain, frame: pageCobainFrame, guitar: {url: cobainSprite, frames: frames([[75, 9, 409, 610], [637, 34, 406, 584], [100, 639, 410, 604], [625, 702, 439, 539]])}},
  angus: {background: pageAngus, frame: pageAngusFrame, guitar: {url: angusSprite, frames: frames([[163, 15, 399, 607], [730, 39, 431, 583], [91, 642, 453, 603], [654, 689, 515, 553]])}},
  srv: {background: pageSrv, frame: pageSrvFrame, guitar: {url: srvSprite, frames: frames([[115, 0, 452, 616], [714, 20, 465, 595], [80, 635, 480, 615], [695, 667, 487, 581]])}},
  edge: {background: pageEdge, frame: pageEdgeFrame, guitar: {url: edgeSprite, frames: frames([[121, 13, 428, 606], [709, 32, 450, 588], [104, 646, 420, 596], [715, 690, 467, 551]])}},
  satriani: {background: pageSatriani, frame: pageSatrianiFrame, guitar: {url: satrianiSprite, frames: frames([[154, 17, 417, 590], [736, 50, 438, 557], [103, 651, 445, 587], [711, 689, 483, 546]])}},
  vanhalen: {background: pageVanhalen, frame: pageVanhalenFrame, guitar: {url: vanhalenSprite, frames: frames([[138, 3, 413, 613], [727, 27, 451, 590], [49, 641, 472, 605], [708, 654, 495, 590]])}},
  hendrix: {background: pageHendrix, frame: pageHendrixFrame, guitar: {url: hendrixSprite, frames: frames([[104, 0, 388, 615], [671, 16, 391, 599], [83, 630, 453, 614], [670, 661, 435, 583]])}},
  clapton: {background: pageClapton, frame: pageClaptonFrame, guitar: {url: claptonSprite, frames: frames([[143, 1, 409, 612], [722, 28, 436, 585], [106, 636, 428, 597], [725, 668, 453, 565]])}},
  kravitz: {background: pageKravitz, frame: pageKravitzFrame, guitar: {url: kravitzSprite, frames: frames([[115, 0, 443, 617], [727, 21, 424, 596], [49, 637, 466, 599], [700, 653, 485, 583]])}},
  henson: {background: pageHenson, frame: pageHensonFrame, guitar: {url: hensonSprite, frames: frames([[139, 8, 396, 608], [728, 25, 432, 592], [116, 638, 408, 593], [739, 665, 438, 565]])}},
  santana: {background: pageSantana, frame: pageSantanaFrame, guitar: {url: santanaSprite, frames: frames([[136, 6, 413, 607], [718, 28, 433, 585], [106, 646, 422, 583], [718, 668, 450, 563]])}},
  may: {background: pageMay, frame: pageMayFrame, guitar: {url: maySprite, frames: frames([[141, 7, 405, 600], [721, 15, 424, 594], [99, 630, 423, 593], [725, 655, 442, 569]])}},
  nuno: {background: pageNuno, frame: pageNunoFrame, guitar: {url: nunoSprite, frames: frames([[135, 9, 401, 611], [726, 12, 425, 609], [95, 636, 410, 603], [708, 645, 464, 594]])}},
  offspring: {background: pageOffspring, frame: pageOffspringFrame, guitar: {url: offspringSprite, frames: frames([[139, 0, 384, 614], [717, 8, 440, 606], [95, 621, 436, 614], [710, 660, 468, 574]])}},
  greenday: {background: pageGreenday, frame: pageGreendayFrame, guitar: {url: greendaySprite, frames: frames([[151, 3, 415, 617], [739, 25, 426, 594], [83, 643, 477, 595], [724, 700, 469, 537]])}},
};
const HK = /hughes|kettner|tubemeister|grandmeister|\bh ?& ?k\b/i;
const el = (tag, props = {}, ...children) => { const e = Object.assign(document.createElement(tag), props); e.append(...children); return e; };
const local = {
  get: k => { try { return localStorage.getItem('sg.' + k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem('sg.' + k, v); } catch {} },
};
let ctx, engine, looper, live, meterTimer;
let saved = [], files = [], current = structuredClone(complete(BUILTINS[0]));
let status = {state: 'stopped', pos: 0, length: 0, beat: 1, has: Array(6).fill(false), undo: Array(6).fill(false), rec: null};
const tracks = Array.from({length: 6}, () => ({data: null, gain: 1, mute: false, solo: false, sound: '', fadeIn: 0, fadeOut: 0}));
let selected = 0, msgTimer, takeWaiters = [];

function say(text, ms = 5000) {
  $('msg').textContent = text; $('msg').style.display = 'block';
  clearTimeout(msgTimer); msgTimer = setTimeout(() => $('msg').style.display = 'none', ms);
}
const send = (cmd, ...args) => looper?.port.postMessage({cmd, args});

// ---------- audio ----------
async function start() {
  $('start').disabled = true;
  try {
    // The captures were made at 48 kHz.
    ctx ??= new AudioContext({latencyHint: 0, sampleRate: 48000, ...(small() ? {renderSizeHint: 64} : {})});
    await ctx.resume();
    if (!engine) {
      engine = await createEngine(ctx, async id => (await store.get('files', id))?.data ?? null);
      await ctx.audioWorklet.addModule(moduleUrl(looperWorklet));
      looper = new AudioWorkletNode(ctx, 'looper', {outputChannelCount: [2], channelCount: 1, channelCountMode: 'explicit'});
      looper.port.onmessage = onLooper;
      engine.output.connect(ctx.destination);
      engine.output.connect(looper);
      looper.connect(ctx.destination);
    }
    await openInput(local.get('input'));
    await listDevices();
    // An iRig first, otherwise any guitar interface that names itself as USB.
    const guitarIn = list => list.find(o => /irig/i.test(o.text)) ?? list.find(o => /usb|interface/i.test(o.text));
    const irig = guitarIn([...$('in').options]);
    if (irig && !local.get('input')) { $('in').value = irig.value; await openInput(irig.value); }
    await listDevices();
    const irigOut = guitarIn([...$('out').options]);
    const output = local.get('output') ?? irigOut?.value;
    if (output) await setOutput(output);
    const floor = local.get('noise');
    engine.noise({hum: $('hum').checked, floorDb: floor === null ? null : Number(floor)});
    pushSettings();
    await applyPreset();
    document.body.classList.remove('locked');
    $('start').textContent = 'Guitare branchée ✓';
    keepAwake();
    navigator.mediaDevices.ondevicechange = listDevices;
    showLatency();
  } catch (e) {
    console.error(e);
    $('start').disabled = false;
    say(e.name === 'NotAllowedError' ? 'Chrome n’a pas accès au micro : cliquez sur l’icône à gauche de l’adresse et autorisez-le, puis réessayez.' : 'Impossible de démarrer : ' + e.message, 15000);
  }
}
// While tuning, the guitar is taken off the amp (loops keep playing).
let quieted = false;
function quiet(on) {
  if (!live || on === quieted) return;
  quieted = on;
  if (on) live.output.disconnect(engine.input); else live.output.connect(engine.input);
}
async function openInput(deviceId) {
  live?.close();
  live = await openGuitar(ctx, {deviceId, channel: Number($('channel').value),
    onEnded: () => { say('Interface débranchée. Rebranchez-la puis cliquez sur « Rebrancher ».', 15000); $('start').disabled = false; $('start').textContent = 'Rebrancher'; }});
  live.output.connect(engine.input);
  quieted = false;
  tuner.update();
  live.setGainDb(Number($('ingain').value));
  clearInterval(meterTimer);
  const buf = new Float32Array(live.meter.fftSize);
  meterTimer = setInterval(() => {
    live.meter.getFloatTimeDomainData(buf);
    const peak = buf.reduce((m, v) => Math.max(m, Math.abs(v)), 0), bar = $('meter').firstElementChild;
    bar.style.width = Math.min(100, Math.max(0, (20 * Math.log10(peak + 1e-6) + 60) / 60 * 100)) + '%';
    bar.style.background = peak > 0.97 ? 'var(--red)' : 'var(--green)';
  }, 60);
}
// A phone that goes to sleep cuts the sound: keep its screen on while the guitar is connected.
async function keepAwake() {
  if (!navigator.wakeLock || document.visibilityState !== 'visible') return;
  try { await navigator.wakeLock.request('screen'); } catch { /* refused, for instance on low battery */ }
}
document.addEventListener('visibilitychange', () => { if (ctx && live) keepAwake(); });
async function listDevices() {
  const devices = await navigator.mediaDevices.enumerateDevices();
  for (const [select, kind, chosen] of [['in', 'audioinput', live?.deviceId], ['out', 'audiooutput', local.get('output')]]) {
    $(select).replaceChildren(...devices.filter(d => d.kind === kind).map((d, i) => el('option', {value: d.deviceId, textContent: d.label || `Appareil ${i + 1}`})));
    if (chosen && [...$(select).options].some(o => o.value === chosen)) $(select).value = chosen;
  }
}
// Android cannot choose the output from a page: the sound follows what is plugged in.
if (!('setSinkId' in AudioContext.prototype)) {
  $('out').closest('label').hidden = true;
  $('device-help').textContent = 'La sortie est choisie par l’appareil : branchez le casque sur l’interface.';
}
if (/Android/i.test(navigator.userAgent)) $('device-help').textContent += ' Sur Android, le délai dépend beaucoup du téléphone : un casque filaire est nécessaire (pas de Bluetooth).';
async function setOutput(id) {
  if (!ctx.setSinkId) return;
  try { await ctx.setSinkId(id === 'default' ? '' : id); $('out').value = id; } catch { say('Sortie indisponible.'); }
}
// Chrome can work in packets of 64 samples instead of 128. Phones start without: heavy amps may crackle there.
const canSmall = typeof AudioContext === 'function' && 'renderQuantumSize' in AudioContext.prototype;
const small = () => canSmall && (local.get('small') ?? (/Android|iPhone|iPad/i.test(navigator.userAgent) ? 'off' : 'on')) === 'on';
const estimate = () => Math.round(((ctx.baseLatency || 0) + (ctx.outputLatency || 0) + (live?.latency || 0)) * ctx.sampleRate);
function latencySamples() { return Number(local.get('latency') ?? estimate()); }
function showLatency() {
  const ms = n => Math.round(n / ctx.sampleRate * 1000);
  $('latency').textContent = `Délai estimé ${ms(estimate())} ms` + (ctx.renderQuantumSize ? ` · paquets de ${ctx.renderQuantumSize}` : '') + (local.get('latency') ? ` · boucles calées à ${ms(latencySamples())} ms` : '');
}
function drumsBuffer() { return $('drums').value ? renderBar($('drums').value, ctx.sampleRate, Number($('bpm').value), KITS) : null; }
function pushSettings() {
  send('config', {bpm: Number($('bpm').value), bars: Number($('bars').value), latency: latencySamples(), click: $('click').checked, drumGain: Number($('drumgain').value)});
  if (!status.length) send('setDrums', drumsBuffer());
  else send('setDrums', $('drums').value ? renderBar($('drums').value, ctx.sampleRate, status.bpm, KITS) : null);
}

// ---------- sounds ----------
const allPresets = () => [...BUILTINS, ...saved];
const pageOf = preset => PAGES.find(p => p.id === preset.page) ?? PAGES[0];
const builtin = id => BUILTINS.find(p => p.id === id);
const lastSound = {};
let shownPage = null, characters = null;
// Pages that have no layout of their own in the stylesheet: the name is drawn on the page, the papers are placed by rows.
function placeRows(page) {
  page.rows.forEach((row, r) => {
    const weights = row.map(m => Math.max(2, m.knobs.length + (m.id === 'amp' ? 0.5 : 0)));
    const gap = 1.8, from = r ? 19 : 0, room = (r ? 81 : 98.3) - gap * (row.length - 1);
    // Few small papers on the lower row are not stretched across the whole page.
    const unit = Math.min(room / weights.reduce((a, b) => a + b), r ? 8.5 : Infinity);
    let x = from;
    row.forEach((m, i) => {
      const e = document.querySelector(`#modules [data-module="${m.id}"]`), w = weights[i] * unit;
      for (const [name, value] of [['--x', x + '%'], ['--w', w + '%'], ['--y', r ? '54%' : '8%'], ['--h', r ? '36%' : '42%']]) e.style.setProperty(name, value);
      e.classList.add('auto');
      x += w + gap;
    });
  });
}
function showPage(page) {
  if (shownPage === page.id) return;
  shownPage = page.id;
  document.body.dataset.page = page.id;
  $('battle').hidden = !canBattle(page.id);
  document.documentElement.style.setProperty('--page', `url(${ART[page.id].background})`);
  document.documentElement.style.setProperty('--page-frame', `url(${ART[page.id].frame})`);
  characters.show(ART[page.id]);
  document.body.toggleAttribute('data-rows', !!page.rows);
  $('guitarist').setAttribute('aria-label', `${page.artist} dessiné, qui joue avec vous`);
  $('page').setAttribute('aria-label', `SoundBook : ${page.title}, ${page.artist}`);
  local.set('page', page.id);
}
async function applyPreset() {
  renderMine();
  renderFresh();
  if (!engine) return;
  for (const w of await engine.apply(current)) say(w);
}
function choose(preset) {
  const swap = () => {
    document.body.removeAttribute('data-choose');
    current = structuredClone(complete(preset));
    renderSounds();
    applyPreset();
  };
  const front = document.body.hasAttribute('data-choose');
  if (shownPage && (front || isTurning() || pageOf(preset).id !== shownPage)) { if (matchMedia('(max-width:820px)').matches) scrollTo({top: 0}); turnPage(swap); } else swap();
}
const signed = v => (v > 0 ? '+' : '') + String(Math.round(v * 10) / 10).replace('.', ',') + ' dB';
function renderGallery() {
  const card = (id, brand, model, skin) => {
    const b = el('button', {className: `ampcard skin-${skin}` + (current.amp === id ? ' on' : ''), title: `${brand} ${model}`},
      
      el('strong', {textContent: brand}), el('small', {textContent: model}));
    b.dataset.amp = id;
    return b;
  };
  const cards = AMPS.map(a => {
    const b = card(a.id, a.brand, a.model, a.skin);
    b.onclick = () => { current.amp = a.id; current.cab = a.cab; renderSounds(); applyPreset(); };
    return b;
  });
  const mine = files.filter(f => f.kind === 'nam').map(f => {
    const b = card(f.id, 'Mon ampli', f.name, 'graphite');
    b.onclick = () => { current.amp = f.id; renderSounds(); applyPreset(); };
    return b;
  });
  const owned = files.find(f => f.kind === 'nam' && HK.test(f.name));
  const hkCard = owned ? [] : [card('hk', 'Hughes & Kettner', 'à charger (.nam)', 'graphite')];
  for (const b of hkCard) b.onclick = () => { say('Choisissez votre fichier .nam Hughes & Kettner (gratuit sur tone3000.com).', 8000); $('namfile').click(); };
  const add = el('button', {className: 'ampcard add', onclick: () => $('namfile').click()},
    el('strong', {textContent: '+ Ajouter'}), el('small', {textContent: 'une autre capture (.nam)'}));
  const scroll = $('gallery').scrollLeft;
  $('gallery').replaceChildren(...cards, ...hkCard, ...mine, add);
  $('gallery').scrollLeft = scroll;
}
// The stored version of the sound being edited: what "Revenir" and a double-click go back to.
const stored = () => allPresets().find(p => p.id === current.id) ?? (current.own ? blank(current.page) : builtin(pageOf(current).sound));
const original = () => complete(stored());
function ampPicks() {
  const select = (label, value, options, onPick) => {
    const e = el('select', {onchange: () => onPick(e.value)}, ...options.map(([v, textContent]) => el('option', {value: v, textContent, selected: v === value})));
    e.setAttribute('aria-label', label);
    return e;
  };
  const mine = kind => files.filter(f => f.kind === kind).map(f => [f.id, f.name]);
  return el('div', {className: 'picks'},
    select('Ampli', current.amp, [...AMPS.map(a => [a.id, `${a.brand} ${a.model}`]), ...mine('nam'), ['none', 'Sans ampli']],
      v => { current.amp = v; current.cab = ampById(v)?.cab ?? current.cab; renderSounds(); applyPreset(); }),
    select('Baffle', current.cab, [...Object.entries(CABS).map(([v, [name]]) => [v, 'Baffle ' + name]), ...mine('ir'), ['none', 'Sans baffle']],
      v => { current.cab = v; applyPreset(); }));
}
function modulationPick() {
  const e = el('select', {onchange: () => { current.mod.type = e.value; renderSounds(); applyPreset(); }},
    ...[['off', 'Coupée'], ['chorus', 'Chorus'], ['phaser', 'Phaser'], ['flanger', 'Flanger'], ['tremolo', 'Trémolo']].map(([value, textContent]) => el('option', {value, textContent, selected: value === current.mod.type})));
  e.setAttribute('aria-label', 'Type de modulation');
  return el('div', {className: 'picks'}, e);
}
// The position of a captured pedal that has several, chosen from a menu.
function positionPick(module) {
  const e = el('select', {onchange: () => { current.stomp[module.box].pos = Number(e.value); applyPreset(); }},
    ...capture(module.box).positions.map(([, textContent], i) => el('option', {value: i, textContent, selected: i === current.stomp[module.box].pos})));
  e.setAttribute('aria-label', 'Position de ' + module.title);
  return el('div', {className: 'picks'}, e);
}
function renderPage() {
  const rooms = {room: 'Pièce courte', hall: 'Grande salle', spring: 'Ressort', plate: 'Plaque'}, page = pageOf(current);
  renderModules($('modules'), {modules: page.modules, preset: current, original: original(), notes: {...page.notes, reverb: rooms[current.reverb.type]},
    extras: {amp: ampPicks(), modulation: modulationPick(),
      ...Object.fromEntries(page.modules.filter(m => m.box && capture(m.box).positions.length > 1).map(m => [m.id, positionPick(m)]))},
    onChange: () => { applyPreset(); renderPedals(); }, onToggle: () => { renderSounds(); applyPreset(); }});
  if (page.rows) placeRows(page);
}
function renderSounds() {
  const page = pageOf(current);
  // One's own sound belongs to no guitarist: it must not take the place of one of theirs.
  lastSound[current.own ? 'mine' : page.id] = current;
  document.body.toggleAttribute('data-own', !!current.own);
  renderFresh();
  showPage(page);
  $('presets').replaceChildren(...allPresets().filter(p => !p.own && pageOf(p) === page).map(p => el('button', {textContent: p.name, className: p.id === current.id ? 'on' : '', onclick: () => choose(p)})));
  $('about').textContent = current.hint || (current.pickup ? `Micro ${current.pickup.toLowerCase()}, tonalité à fond` : 'Tonalité à fond');
  $('delpreset').disabled = !saved.some(p => p.id === current.id);
  renderPage();
  renderGallery();
  renderPedals();
  // Also lists the saved sounds as soon as they are read, before anything has been chosen.
  renderMine();
}
// The pedalboard shares the notebook's dials; each footswitch turns its pedal on and off.
function renderPedals() {
  const menu = (label, obj, options) => {
    const e = el('select', {onchange: () => { obj.type = e.value; renderSounds(); applyPreset(); }},
      ...options.map(([value, textContent]) => el('option', {value, textContent, selected: value === obj.type})));
    e.setAttribute('aria-label', label);
    return el('div', {className: 'picks'}, e);
  };
  renderModules($('pedals'), {modules: PEDALS, preset: current, original: original(),
    extras: {'p-overdrive': menu('Type de saturation', current.drive, [['off', 'coupée'], ['overdrive', 'overdrive'], ['distortion', 'distorsion'], ['fuzz', 'fuzz']]),
      'p-modulation': menu('Type de modulation', current.mod, [['off', 'coupée'], ['chorus', 'chorus'], ['phaser', 'phaser'], ['flanger', 'flanger'], ['tremolo', 'trémolo']])},
    onChange: () => { applyPreset(); renderPage(); }, onToggle: () => { renderSounds(); applyPreset(); }});
  // A captured pedal with several positions gets a menu to pick one.
  const positions = Object.fromEntries(BOXES.filter(b => capture(b.box).positions.length > 1).map(b => [b.id, positionPick(b)]));
  for (const [root, modules] of [['captured', BOXES], ['extras', EXTRAS]])
    renderModules($(root), {modules, preset: current, original: original(), extras: positions,
      onChange: applyPreset, onToggle: () => { renderSounds(); applyPreset(); }});
}
async function saveCurrent() {
  if (!saved.some(p => p.id === current.id)) return savePreset();
  await store.put('presets', structuredClone(current));
  saved = await store.all('presets');
  renderSounds();
  say(`« ${current.name} » enregistré.`);
}
async function savePreset() {
  const name = prompt('Nom de votre son :', current.name)?.trim();
  if (name) await saveAs(name);
}
async function saveAs(name) {
  const existing = saved.find(p => p.name === name && !!p.own === !!current.own && (p.own || pageOf(p) === pageOf(current)));
  const preset = {...structuredClone(current), id: existing?.id ?? 'user-' + Date.now(), name, song: 'votre son'};
  // Once kept, the draft is no longer one.
  if (current.own) delete lastSound.mine;
  await store.put('presets', preset);
  saved = await store.all('presets');
  choose(preset);
  say(`« ${name} » enregistré.`);
}

// ---------- the pedalboard's own notebook: name, keep, share and receive a sound ----------
let shownMine = null;
function renderMine() {
  const page = pageOf(current), kept = saved.some(p => p.id === current.id);
  // The name field follows the sound, but not while another is being typed for it.
  if (shownMine !== current) { shownMine = current; $('mine-name').value = current.id === 'mine' ? '' : current.name; $('share-box').hidden = true; }
  $('mine-state').textContent = (current.own ? 'Ton propre son. ' : `Guitariste : ${page.artist}. `) + (sameSound(current, original()) ? (kept ? 'Son enregistré.' : current.own ? 'Tout est encore à zéro.' : 'Son d’origine.') : 'Modifié, pas encore enregistré.');
  $('mine-list').replaceChildren(...saved.map(p => el('button', {type: 'button', className: p.id === current.id ? 'on' : '',
    textContent: `${p.name} · ${p.own ? 'à moi' : pageOf(p).artist}`, onclick: () => choose(p)})));
  $('mine-none').hidden = saved.length > 0;
  $('mine-del').hidden = !kept;
}
// The head of the pedalboard: says whose sound the pedals are setting, and starts one from nothing.
const draft = () => { const d = lastSound.mine; return d?.id === 'mine' && !sameSound(d, blank(d.page)) ? d : null; };
function renderFresh() {
  const kept = draft();
  $('sound-now').textContent = current.own ? `Tu règles ton son : « ${current.name} »` : `Tu règles « ${current.name} » (${pageOf(current).artist})`;
  $('new-sound').textContent = current.own ? 'Tout remettre à zéro' : 'Créer mon son de zéro';
  $('draft').hidden = !kept || kept === current;
}
function startSound() {
  if (draft() && !confirm('Effacer le son que tu as commencé et repartir de zéro ?')) return;
  choose(blank(shownPage ?? current.page));
}
function share() {
  const name = $('mine-name').value.trim() || current.name;
  const sound = {...current, name}, link = shareLink(sound);
  $('share-box').hidden = false;
  $('share-link').value = link;
  $('share-note').textContent = !ampById(sound.amp) && sound.amp !== 'none' || !CABS[sound.cab] && sound.cab !== 'none'
    ? 'Ton ampli ou baffle chargé depuis un fichier n’est pas compris dans le lien.' : 'Le lien contient tous les réglages. Envoie-le par message ou par mail.';
  $('share-send').hidden = !navigator.share;
  $('share-send').onclick = () => navigator.share({title: `SoundBook : ${name}`, url: link}).catch(() => {});
}
async function copyLink() {
  const field = $('share-link');
  field.select();
  try { await navigator.clipboard.writeText(field.value); } catch { if (!document.execCommand('copy')) return say('Copie impossible : sélectionne le lien et copie-le.'); }
  say('Lien copié.');
}
// A sound from someone else is added beside one's own, never over them.
async function receive(text) {
  const {preset, missing} = decodeSound(text, {cabs: [...Object.keys(CABS), 'none']});
  const twin = saved.find(p => sameSound(p, preset) && (p.name === preset.name || p.name.startsWith(preset.name + ' (')));
  if (twin) { choose(twin); return say(`« ${twin.name} » est déjà dans tes sons.`); }
  let name = preset.name;
  for (let n = 2; saved.some(p => p.name === name); n++) name = `${preset.name} (${n})`;
  const sound = {...preset, name, id: 'user-' + Date.now()};
  await store.put('presets', sound);
  saved = await store.all('presets');
  choose(sound);
  say(`« ${name} » ajouté à tes sons` + (missing.length ? ` (sans son ${missing.join(' ni son ')} d’origine, non compris dans le lien).` : '.'), 6000);
}
// A link opened in the browser offers its sound, then leaves the address clean.
async function receiveFromAddress() {
  if (!location.hash.startsWith('#son=')) return;
  const text = location.hash;
  history.replaceState(null, '', location.pathname + location.search);
  try {
    const {preset} = decodeSound(text, {cabs: [...Object.keys(CABS), 'none']});
    if (confirm(`Ajouter le son « ${preset.name} » qu’on t’a envoyé ?`)) await receive(text);
  } catch (e) { say(e.message); }
}
async function importFile(input, kind, key) {
  const file = input.files[0];
  input.value = '';
  if (!file) return;
  const entry = {id: `${kind}-${file.name}`, kind, name: file.name.replace(/\.\w+$/, ''), data: new Uint8Array(await file.arrayBuffer())};
  await store.put('files', entry);
  files = await store.all('files');
  current[key] = entry.id;
  renderSounds();
  await applyPreset();
}

// ---------- looper ----------
function onLooper({data: m}) {
  if (m.type === 'take') {
    const t = tracks[m.index];
    t.data = m.data;
    if (!m.data) { t.fadeIn = t.fadeOut = 0; if (zone?.track === m.index) zone = null; }
    drawWave(m.index);
    takeWaiters.shift()?.();
  } else if (m.type === 'status') {
    const before = status;
    status = m;
    // Name the sound each take was played with.
    if (m.rec !== null && before.rec !== m.rec) tracks[m.rec].sound = current.name;
    if (before.has.join() !== m.has.join() || before.rec !== m.rec || before.undo.join() !== m.undo.join() || !!before.length !== !!m.length || before.state !== m.state) renderTracks();
    renderTransport();
  } else if (m.type === 'calibrated') {
    if (m.samples === null) say(m.reason === 'tracks' ? 'Effacez les pistes avant de caler le délai.' : 'Pas assez de coups entendus. Montez le niveau et réessayez.', 8000);
    else {
      local.set('latency', Math.max(0, m.samples));
      pushSettings(); showLatency();
      say(`Délai calé : ${Math.round(Math.max(0, m.samples) / ctx.sampleRate * 1000)} ms.`);
    }
  }
}
function renderTransport() {
  const {state, pos, beat, length, rec, calibrating} = status;
  let text = '—';
  if (calibrating) text = 'Jouez…';
  else if (state === 'countin') text = 'Prêt… ' + (Math.floor((pos + beat * 4) / beat) + 1);
  else if (state !== 'stopped') {
    const at = length && pos >= 0 ? pos % length : Math.max(0, pos);
    text = `${Math.floor(at / beat / 4) + 1} · ${Math.floor(at / beat) % 4 + 1}`;
  }
  $('count').textContent = text;
  $('count').style.color = rec !== null && state === 'recording' ? 'var(--red)' : 'var(--ink)';
  $('rec').classList.toggle('on', rec !== null);
  $('play').classList.toggle('on', state !== 'stopped' && rec === null);
  $('bpm').disabled = $('bars').disabled = !!length || rec !== null;
  tracks.forEach((_, i) => drawWave(i));
  dispatchEvent(new CustomEvent('sg:status', {detail: {count: text, recording: rec !== null, running: state !== 'stopped', filled: tracks.filter(t => t.hasData ?? t.filled ?? t.length).length}}));
}
// Erasing takes two taps on the same button: no browser dialog, which would freeze the page until answered.
let armed = null, armTimer;
function twice(key, erase) {
  clearTimeout(armTimer);
  const again = armed === key;
  armed = again ? null : key;
  if (again) erase(); else armTimer = setTimeout(() => { armed = null; renderTracks(); }, 4000);
  renderTracks();
}
function renderTracks() {
  $('newsong').textContent = armed === 'all' ? 'Tout effacer ?' : 'Tout effacer';
  $('tracks').replaceChildren(...tracks.map((t, i) => {
    const toggle = (key, label, title) => el('button', {textContent: label, title, className: t[key] ? 'on' : '', onclick: () => { t[key] = !t[key]; send('track', i, {[key]: t[key]}); renderTracks(); }});
    const canvas = el('canvas', {id: 'wave' + i, width: 600, height: 56, title: 'Glissez pour choisir une partie à effacer'});
    pickZone(canvas, i);
    return el('div', {className: 'track' + (i === selected ? ' sel' : '')},
      el('div', {className: 'name', onclick: () => select(i)}, `Piste ${i + 1}`, el('small', {textContent: status.rec === i ? '● en cours' : status.has[i] ? t.sound : 'vide'})),
      canvas,
      el('div', {className: 'row'},
        el('input', {type: 'range', min: 0, max: 1.5, step: 0.05, value: t.gain, title: 'Volume', oninput: e => { t.gain = Number(e.target.value); send('track', i, {gain: t.gain}); }}),
        toggle('mute', 'Muet'), toggle('solo', 'Solo'),
        el('button', {textContent: '↶', title: 'Annuler la dernière prise ou le dernier effacement (Z)', disabled: !status.undo[i], onclick: () => send('undo', i)}),
        el('button', {textContent: armed === i ? 'Effacer ?' : '🗑', title: 'Effacer la piste', className: armed === i ? 'on' : '', disabled: !status.has[i] && status.rec !== i,
          onclick: () => twice(i, () => send('clear', i))})),
      status.has[i] && t.data ? retouch(t, i) : '');
  }));
  tracks.forEach((_, i) => drawWave(i));
}
// The part of a track chosen with the finger or the mouse, in parts of the loop (0 to 1).
let zone = null;
function pickZone(canvas, i) {
  let from = null;
  const at = e => { const r = canvas.getBoundingClientRect(); return Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)); };
  const reach = e => {
    const to = at(e);
    zone = Math.abs(to - from) > 0.008 ? {track: i, from: Math.min(from, to), to: Math.max(from, to)} : null;
    tracks.forEach((_, k) => drawWave(k));
    showZone();
  };
  canvas.onpointerdown = e => { if (!tracks[i].data) return select(i); from = at(e); canvas.setPointerCapture(e.pointerId); };
  canvas.onpointermove = e => { if (from !== null) reach(e); };
  canvas.onpointerup = e => { if (from === null) return; reach(e); from = null; select(i); };
  canvas.onpointercancel = () => { from = null; };
}
const seconds = v => v.toLocaleString('fr-BE', {maximumFractionDigits: 1}) + ' s';
function showZone() {
  tracks.forEach((t, i) => {
    const button = $('erase' + i);
    if (!button) return;
    const here = zone?.track === i;
    button.disabled = !here || status.rec !== null;
    button.textContent = here ? `Effacer la partie choisie (${seconds((zone.to - zone.from) * t.data.length / ctx.sampleRate)})` : 'Effacer la partie choisie';
  });
}
// Under a recorded track: erase the chosen part, and fade its start and end.
function retouch(t, i) {
  const most = Math.min(8, t.data.length / ctx.sampleRate / 2);
  const fader = (key, label) => {
    const value = el('b', {textContent: seconds(t[key])});
    return el('label', {}, label, el('input', {type: 'range', min: 0, max: most.toFixed(1), step: 0.1, value: t[key], oninput: e => {
      t[key] = Number(e.target.value); value.textContent = seconds(t[key]); send('track', i, {[key]: t[key]}); drawWave(i);
    }}), value);
  };
  const erase = el('button', {id: 'erase' + i, onclick: () => { send('erase', i, zone.from, zone.to); zone = null; showZone(); }});
  setTimeout(showZone);
  return el('div', {className: 'retouch'}, erase, fader('fadeIn', 'Fondu au début'), fader('fadeOut', 'Fondu à la fin'));
}
function drawWave(i) {
  const canvas = $('wave' + i);
  if (!canvas) return;
  const g = canvas.getContext('2d'), {width: w, height: h} = canvas, data = tracks[i].data;
  g.clearRect(0, 0, w, h);
  if (data) {
    g.fillStyle = tracks[i].mute ? '#a9a494' : '#c4573f';
    const step = data.length / w, t = tracks[i];
    for (let x = 0; x < w; x++) {
      let peak = 0;
      for (let k = Math.floor(x * step); k < (x + 1) * step; k += 16) peak = Math.max(peak, Math.abs(data[k] || 0));
      const y = Math.max(1, Math.min(1, peak * 1.6) * h * fade(t, Math.floor(x * step), data.length, ctx.sampleRate));
      g.fillRect(x, (h - y) / 2, 1, y);
    }
  }
  if (data && (tracks[i].fadeIn || tracks[i].fadeOut)) {
    const sr = ctx.sampleRate, t = tracks[i];
    g.strokeStyle = '#302f2999'; g.lineWidth = 1.5; g.beginPath();
    for (let x = 0; x <= w; x += 2) g.lineTo(x, h - 1 - (h - 2) * Math.max(0, fade(t, Math.min(data.length - 1, x / w * data.length), data.length, sr)));
    g.stroke();
  }
  if (data && zone?.track === i) {
    g.fillStyle = '#302f2933';
    g.fillRect(zone.from * w, 0, (zone.to - zone.from) * w, h);
  }
  if (status.length && status.state !== 'stopped' && status.pos >= 0) {
    g.fillStyle = '#302f29';
    g.fillRect((status.pos % status.length) / status.length * w, 0, 2, h);
  }
}
function select(i) { selected = i; renderTracks(); }
const record = () => status.rec !== null ? send('stopRecord') : (pushSettings(), send('record', selected));

// ---------- songs ----------
async function listSongs(choice) {
  const songs = (await store.all('songs')).sort((a, b) => a.id.localeCompare(b.id));
  $('songs').replaceChildren(...songs.map(s => el('option', {value: s.id, textContent: s.id})));
  if (choice) $('songs').value = choice;
}
async function saveSong() {
  const id = $('songname').value.trim();
  if (!id) return say('Donnez un nom au morceau.');
  if (!tracks.some(t => t.data)) return say('Aucune piste enregistrée.');
  if (await store.get('songs', id) && !confirm(`Remplacer « ${id} » ?`)) return;
  await store.put('songs', {id, bpm: status.bpm, bars: Number($('bars').value), drums: $('drums').value, rate: ctx.sampleRate,
    tracks: tracks.flatMap((t, index) => t.data ? [{index, data: t.data, gain: t.gain, mute: t.mute, solo: t.solo, sound: t.sound, fadeIn: t.fadeIn, fadeOut: t.fadeOut}] : [])});
  await listSongs(id);
  say(`« ${id} » sauvegardé.`);
}
async function resample(data, from) {
  if (from === ctx.sampleRate) return data;
  const off = new OfflineAudioContext(1, Math.round(data.length * ctx.sampleRate / from), ctx.sampleRate);
  const buffer = off.createBuffer(1, data.length, from);
  buffer.copyToChannel(data, 0);
  const source = new AudioBufferSourceNode(off, {buffer});
  source.connect(off.destination); source.start();
  return (await off.startRendering()).getChannelData(0);
}
function resetTracks(list = []) {
  tracks.forEach((t, i) => Object.assign(t, {data: null, gain: 1, mute: false, solo: false, sound: '', fadeIn: 0, fadeOut: 0}, list.find(x => x.index === i)));
  zone = null;
  renderTracks();
}
async function openSong() {
  const song = $('songs').value && await store.get('songs', $('songs').value);
  if (!song) return;
  if (tracks.some(t => t.data) && !confirm('Remplacer les pistes actuelles ?')) return;
  const list = await Promise.all(song.tracks.map(async t => ({...t, data: await resample(t.data, song.rate)})));
  send('load', []);
  send('config', {bpm: song.bpm, bars: song.bars});
  $('bpm').value = song.bpm; $('bars').value = song.bars; $('drums').value = song.drums;
  send('setDrums', drumsBuffer());
  send('load', list);
  resetTracks(list);
  $('songname').value = song.id;
}
function download(name, channels) {
  const a = el('a', {href: URL.createObjectURL(new Blob([encodeWav(channels, ctx.sampleRate)], {type: 'audio/wav'})), download: name});
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
function exportWav(separate) {
  const name = $('songname').value.trim() || 'morceau', used = tracks.flatMap((t, i) => t.data ? [{...t, i}] : []);
  if (!used.length) return say('Aucune piste à exporter.');
  const faded = t => t.data.map((v, k) => v * fade(t, k, t.data.length, ctx.sampleRate));
  if (separate) return used.forEach(t => download(`${name} - piste ${t.i + 1}.wav`, [faded(t)]));
  const solo = used.some(t => t.solo), mix = new Float32Array(used[0].data.length);
  for (const t of used) if (!t.mute && (!solo || t.solo)) faded(t).forEach((v, k) => mix[k] += v * t.gain);
  download(`${name}.wav`, [mix]);
}

// ---------- wiring ----------
$('start').onclick = start;
$('small').checked = small();
$('small-box').hidden = !canSmall;
$('small').onchange = () => {
  local.set('small', $('small').checked ? 'on' : 'off');
  // The packet size is chosen when the sound starts: a fresh start takes it up.
  if (ctx && confirm('Recharger la page pour appliquer ? Les réglages de pédales et les boucles non enregistrés seront perdus.')) location.reload();
  else if (ctx) say('Ce sera pris en compte au prochain chargement de la page.');
};
$('in').onchange = async e => { local.set('input', e.target.value); await openInput(e.target.value); showLatency(); };
$('channel').onchange = () => openInput($('in').value);
$('out').onchange = e => { local.set('output', e.target.value); setOutput(e.target.value); };
$('hum').checked = local.get('hum') !== 'off';
$('hum').onchange = () => { local.set('hum', $('hum').checked ? 'on' : 'off'); engine?.noise({hum: $('hum').checked}); };
$('noise').onclick = async () => {
  if (!engine) return;
  if (!confirm('Branchez la guitare, volume à fond, et ne touchez pas les cordes (main posée dessus). La mesure dure 3 secondes après OK.')) return;
  $('noise').disabled = true;
  say('Silence, je mesure…', 3500);
  const floorDb = await engine.measureNoise();
  $('noise').disabled = false;
  if (floorDb > -18) return say('Trop de son pendant la mesure : étouffez les cordes et recommencez.', 8000);
  local.set('noise', floorDb.toFixed(1));
  engine.noise({floorDb});
  setSensitivity();
  say('Bruit mesuré : la porte de bruit est réglée juste au-dessus.');
};
$('ingain').oninput = e => live?.setGainDb(Number(e.target.value));
$('mine-save').onclick = () => { const name = $('mine-name').value.trim(); if (name) saveAs(name); else { say('Donne un nom à ton son.'); $('mine-name').focus(); } };
$('mine-share').onclick = share;
$('new-sound').onclick = startSound;
$('draft').onclick = () => choose(lastSound.mine);
// The sheet starts out beside the pedals on a computer, and folded away on a phone.
const phone = matchMedia('(max-width:820px),(pointer:coarse) and (max-height:540px)');
const showMine = open => { $('mine-dock').classList.toggle('open', open); $('mine-toggle').setAttribute('aria-expanded', String(open)); };
showMine(!phone.matches && local.get('mine') !== 'shut');
phone.addEventListener('change', () => showMine(!phone.matches && local.get('mine') !== 'shut'));
$('mine-toggle').onclick = () => {
  const open = !$('mine-dock').classList.contains('open');
  showMine(open);
  if (!phone.matches) local.set('mine', open ? 'open' : 'shut');
};
$('share-copy').onclick = copyLink;
$('mine-add').onclick = async () => { try { await receive($('mine-paste').value); $('mine-paste').value = ''; } catch (e) { say(e.message); } };
addEventListener('hashchange', receiveFromAddress);
$('save').onclick = saveCurrent;
$('saveas').onclick = savePreset;
$('revert').onclick = () => choose(stored());
async function removeCurrent() {
  if (!confirm(`Supprimer « ${current.name} » ?`)) return;
  await store.del('presets', current.id);
  saved = await store.all('presets');
  // Back to where it came from: nothing for one's own sound, the guitarist's for the others.
  choose(current.own ? blank(current.page) : builtin(pageOf(current).sound));
}
$('delpreset').onclick = removeCurrent;
$('mine-del').onclick = removeCurrent;
$('namfile').onchange = e => importFile(e.target, 'nam', 'amp');
$('irfile').onchange = e => importFile(e.target, 'ir', 'cab');
$('rec').onclick = record;
$('play').onclick = () => { pushSettings(); send('play'); };
$('stop').onclick = () => send('stop');
for (const id of ['bpm', 'bars', 'drums', 'click', 'drumgain']) $(id).onchange = () => {
  if (id === 'bpm') $('bpm').value = Math.min(220, Math.max(40, Number($('bpm').value) || 90));
  pushSettings();
};
$('calibrate').onclick = () => {
  if (confirm('Étouffez les cordes avec la main gauche. Au clic sur OK, grattez un coup sec sur chaque « bip » pendant 8 temps.')) { pushSettings(); send('calibrate'); }
};
$('savesong').onclick = saveSong;
$('opensong').onclick = openSong;
$('delsong').onclick = async () => { const id = $('songs').value; if (id && confirm(`Supprimer « ${id} » ?`)) { await store.del('songs', id); await listSongs(); } };
$('exportmix').onclick = () => exportWav(false);
$('exporttracks').onclick = () => exportWav(true);
$('newsong').onclick = () => twice('all', () => { send('stop'); send('load', []); resetTracks(); $('songname').value = ''; });
addEventListener('keydown', e => {
  if (!engine || e.defaultPrevented || e.metaKey || e.ctrlKey || e.target.matches('input:not([type=range]):not([type=checkbox]), select, textarea')) return;
  const key = e.key.toLowerCase();
  if (key === ' ') { e.preventDefault(); status.state === 'stopped' ? $('play').click() : send('stop'); }
  else if (key === 'r') record();
  else if (key === 'z') send('undo', selected);
  else if (key === 'escape') send('stop');
  else if ('123456'.includes(key)) select(Number(key) - 1);
});
addEventListener('beforeunload', e => { if (tracks.some(t => t.data)) e.preventDefault(); });

$('drums').append(...Object.keys(PATTERNS).map(n => el('option', {value: n, textContent: n})));
for (const [name, url] of [['--texture', paperTexture], ['--tape', tape], ['--home', pageHome], ['--home-tall', pageHomeTall], ['--home-frame', pageHomeFrame], ['--home-tall-frame', pageHomeTallFrame], ['--card-kraft', kraftCard], ['--card-rose', roseCard], ['--card-olive', oliveCard], ['--card-moutarde', moutardeCard], ['--card-bleu', bleuCard], ['--card-vert', vertCard]]) document.documentElement.style.setProperty(name, `url(${url})`);
// The guitarist listens to the guitar itself, before any echo or reverb.
const heard = new Float32Array(1024);
const sketch = createSketch({under: $('sketch-under'), over: $('sketch-over'), guitar: $('guitarist'), sound: () => current,
  shown: () => Object.hasOwn(ART, shownPage) && document.body.dataset.view === 'sons' && !document.body.hasAttribute('data-choose') && !isTurning()});
function inputLevel() {
  if (!live) return 0;
  live.meter.getFloatTimeDomainData(heard);
  return Math.sqrt(heard.reduce((sum, v) => sum + v * v, 0) / heard.length);
}
characters = createCharacters($('guitarist'), inputLevel, frame => sketch.draw(frame));
let sensitivity = 0.018;
// Never below the measured pickup noise, so that it does not set the drawing off.
function setSensitivity() {
  const floor = local.get('noise');
  sensitivity = Math.max(Number($('threshold').value), floor === null ? 0 : 3 * 10 ** (Number(floor) / 20));
  characters.threshold = sensitivity;
}
$('threshold').value = local.get('anim') ?? 0.018;
$('threshold').oninput = () => { local.set('anim', $('threshold').value); setSensitivity(); };
setSensitivity();
// Reopen the notebook at the page last used.
const opened = PAGES.find(p => p.id === local.get('page'));
if (opened) current = structuredClone(complete(builtin(opened.sound)));
renderSounds(); renderTracks(); listSongs();
const tuner = createTuner({guitar: () => live, quiet, rate: () => ctx.sampleRate});
// From a guitarist's page: the battle takes the screen over, and hands the page back on leaving.
$('battle').onclick = () => {
  const page = PAGES.find(p => p.id === shownPage);
  document.body.setAttribute('data-choose', '');
  popbook.fight(page, left => {
    // « Les sons » and « Carte pop-up » have their own front page; everywhere else gets its usual one back.
    if (left && ['sons', 'carte'].includes(document.body.dataset.view)) return;
    document.body.removeAttribute('data-choose');
    scrollTo({top: 0});
  });
};
// « Les sons » in the menu leads to the front page.
addEventListener('sg:home', () => document.body.hasAttribute('data-choose') ? popbook.close() : turnPage(() => { document.body.dataset.view = 'sons'; document.body.setAttribute('data-choose', ''); scrollTo({top: 0}); }));
// « Carte postale » has the front page's paper, with the pop-up notebook alone on it: it opens by itself.
addEventListener('sg:carte', () => { document.body.dataset.view = 'carte'; document.body.setAttribute('data-choose', ''); scrollTo({top: 0}); popbook.open(); });
const lastOf = page => lastSound[page.id] ?? builtin(page.sound);
renderChooser($('choose'), PAGES, p => choose(lastOf(p)));
const popbook = createPopbook($('choose'), {pages: PAGES, art: ART, current: () => current, last: p => complete(lastOf(p)),
  // One's own sounds can go with any guitarist, on a postcard for instance.
  sounds: page => [...allPresets().filter(p => p.own || pageOf(p) === page), ...(draft() ? [draft()] : [])].map(complete),
  select: preset => { current = structuredClone(complete(preset)); renderSounds(); applyPreset(); },
  // Every sound the player has saved, whichever guitarist it was started from.
  saved: () => saved.map(complete),
  getFile: async id => (await store.get('files', id))?.data ?? null,
  level: inputLevel, threshold: () => sensitivity, live: () => !!live, power: () => $('start').click(),
  ctx: () => ctx, nodes: () => ({engine, looper}), latency: latencySamples});
Promise.all([store.all('presets'), store.all('files')]).then(([p, f]) => { saved = p; files = f; renderSounds(); receiveFromAddress(); });
// Used by test/levels.py to render sounds offline.
window.studio = {makeVoice, createEngine, presets: BUILTINS, amps: AMPS, complete, nodes: () => ({ctx, engine, live, tracks})};

// The opening page stays long enough to be seen once the app is ready; a touch passes it at once.
const splash = $('splash'), pass = () => splash.classList.add('gone');
splash.onclick = pass;
setTimeout(pass, 1800);
