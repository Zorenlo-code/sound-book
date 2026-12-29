// The battle: the second double page of the pop-up book. On a darkened stage the guitarist plays a phrase,
// the player answers, and the whole thing can be kept as a vertical video or as sound alone.
import bookUrl from '../../assets/carnet/popup-card.webp';
import trussUrl from '../../assets/battle/truss.webp';
import left0 from '../../assets/battle/amp-left-0.webp';
import left1 from '../../assets/battle/amp-left-1.webp';
import left2 from '../../assets/battle/amp-left-2.webp';
import right0 from '../../assets/battle/amp-right-0.webp';
import right1 from '../../assets/battle/amp-right-1.webp';
import right2 from '../../assets/battle/amp-right-2.webp';
import crowd0 from '../../assets/battle/crowd-0.webp';
import crowd1 from '../../assets/battle/crowd-1.webp';
import crowd2 from '../../assets/battle/crowd-2.webp';
import crowd3 from '../../assets/battle/crowd-3.webp';
import meRest from '../../assets/battle/me-rest.webp';
import mePlay from '../../assets/battle/me-play.webp';
import meSolo from '../../assets/battle/me-solo.webp';
import meHard from '../../assets/battle/me-hard.webp';
import meFrame from '../../assets/battle/me-frame.webp';
import meTape from '../../assets/battle/me-tape.webp';
import tapeWide from '../../assets/carnet/button-tape-wide.webp';
import tapeNarrow from '../../assets/carnet/button-tape-narrow.webp';
import tapeGo from '../../assets/carnet/button-tape-go.webp';
import recorderWorklet from 'worklet:../core/recorder-worklet.js';
import {createActivity} from '../core/activity.js';
import {createCrowd, createTurn, turnAt, rise, INTRO, dusk, STYLES, panCrop} from '../core/battle.js';
import {mixTake, levelAt, videoType, videoName, isUniversal} from '../core/postcard.js';
import {encodeWav} from '../core/wav.js';
import {makeVoice} from './battlesound.js';

const LONGEST = 180;
const HINGE = 661; // where the two pages of the drawing meet
const still = matchMedia('(prefers-reduced-motion: reduce)');
const W = 1672, H = 941, CROP = {x: 286, w: 1100};
// Where the head goes on each drawing of the player (see the kit's Positions_tete.json).
const HEADS = [[431, 279, 5], [368, 308, -8], [515, 305, 6], [344, 348, -15]];
const el = (tag, props = {}, ...children) => { const e = Object.assign(document.createElement(tag), props); e.append(...children.filter(Boolean)); return e; };
const canvas = (w, h) => el('canvas', {width: Math.ceil(w), height: Math.ceil(h)});
const images = new Map();
const picture = url => {
  if (!images.has(url)) images.set(url, new Promise((done, failed) => { const i = new Image(); i.onload = () => done(i); i.onerror = failed; i.src = url; }));
  return images.get(url);
};
const narrow = matchMedia('(max-width:820px)');
const moduleUrl = source => 'data:text/javascript;charset=utf-8,' + encodeURIComponent(source);
const clamp = v => Math.min(1, Math.max(0, v)), mix = (a, b, u) => a + (b - a) * u;

// The white edge of a die-cut sticker around a drawing.
function sticker(image, r = 7) {
  const pad = r + 4, edge = canvas(image.width + pad * 2, image.height + pad * 2), g = edge.getContext('2d');
  for (let i = 0; i < 24; i++) g.drawImage(image, pad + Math.cos(i / 24 * 2 * Math.PI) * r, pad + Math.sin(i / 24 * 2 * Math.PI) * r);
  g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fcf6e8'; g.fillRect(0, 0, edge.width, edge.height);
  g.globalCompositeOperation = 'source-over'; g.drawImage(image, pad, pad);
  return edge;
}
// The four drawings of a guitarist, cut close and brought to the same scale.
// `mirror`: turned round, for those drawn facing the other way.
async function legendPoses(art, mirror = false) {
  const sheet = await picture(art.url);
  const cut = art.frames.map(f => {
    const c = canvas(f.w, f.h), g = c.getContext('2d', {willReadFrequently: true});
    g.drawImage(sheet, f.x, f.y, f.w, f.h, 0, 0, f.w, f.h);
    const data = g.getImageData(0, 0, c.width, c.height).data;
    let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0;
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++)
      if (data[(y * c.width + x) * 4 + 3] > 30) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    return {c, x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1};
  });
  const s = 375 / Math.max(...cut.map(p => p.h));
  return cut.map(p => {
    const small = canvas(p.w * s, p.h * s);
    const g = small.getContext('2d');
    if (mirror) { g.translate(small.width, 0); g.scale(-1, 1); }
    g.drawImage(p.c, p.x, p.y, p.w, p.h, 0, 0, small.width, small.height);
    return sticker(small);
  });
}
// The little frame that holds the selfie, 178 x 242, and the window seen through it.
const FACE = {w: 178, h: 242};
const WINDOW = {x: 0.063278 * FACE.w, y: 0.05581 * FACE.h, w: 0.871369 * FACE.w, h: 0.649083 * FACE.h};
// The size of the photo once it covers the window, and how much of it sticks out.
function cover(photo, crop) {
  const f = Math.max(WINDOW.w / photo.width, WINDOW.h / photo.height) * crop.zoom, w = photo.width * f, h = photo.height * f;
  return {w, h, overX: w - WINDOW.w, overY: h - WINDOW.h};
}
function faceOf(kit, photo, crop, head = canvas(FACE.w, FACE.h)) {
  const h = head.getContext('2d'), win = WINDOW;
  h.clearRect(0, 0, head.width, head.height);
  h.save(); h.scale(head.width / FACE.w, head.height / FACE.h);
  h.save(); h.beginPath(); h.rect(win.x, win.y, win.w, win.h); h.clip();
  h.fillStyle = '#dedad0'; h.fillRect(win.x, win.y, win.w, win.h);
  if (photo) {
    const size = cover(photo, crop);
    h.drawImage(photo, win.x - size.overX * crop.x, win.y - size.overY * crop.y, size.w, size.h);
  } else {
    h.fillStyle = '#6e695f'; h.font = '700 34px Caveat'; h.textAlign = 'center';
    h.fillText('Ton', 89, win.y + win.h / 2 - 4); h.fillText('selfie', 89, win.y + win.h / 2 + 30);
  }
  h.restore(); h.drawImage(kit.frame, 0, 0, FACE.w, FACE.h); h.restore();
  return head;
}
// The player: body, then the selfie behind its little frame on the shoulders, then the tape at the feet.
// Neither the photo nor anything written is ever mirrored.
function playerPoses(kit, photo, crop) {
  const head = faceOf(kit, photo, crop);
  return kit.bodies.map((body, i) => {
    const full = canvas(1040, 1100), g = full.getContext('2d'), [ax, ay, angle] = HEADS[i];
    g.drawImage(body, 200, 200, 640, 760);
    g.save(); g.translate(200 + ax, 200 + ay); g.rotate(angle * Math.PI / 180); g.drawImage(head, -89, -242 + 22); g.restore();
    g.drawImage(kit.tape, 200, 200, 640, 760);
    const small = canvas(1040 * 0.58, 1100 * 0.58);
    small.getContext('2d').drawImage(full, 0, 0, small.width, small.height);
    return sticker(small);
  });
}

async function loadStage() {
  const all = await Promise.all([bookUrl, trussUrl, left0, left1, left2, right0, right1, right2, crowd0, crowd1, crowd2, crowd3, meRest, mePlay, meSolo, meHard, meFrame, meTape].map(picture));
  await document.fonts.load('700 40px Caveat');
  const [book, truss] = all;
  const back = canvas(W, H), g = back.getContext('2d');
  g.drawImage(book, 0, 0, W, H);
  return {back, truss, left: all.slice(2, 5), right: all.slice(5, 8), crowd: all.slice(8, 12),
    kit: {bodies: all.slice(12, 16), frame: all[16], tape: all[17]},
    lit: canvas(W, H), night: canvas(W, H), flat: canvas(W, H), mask: canvas(W / 4, H / 4), out: canvas(W, H)};
}

// The stage with its light. `s`: {light (0 on him, 1 on the player), him, me, leftAmp, rightAmp, crowd, jump, artist, name}
function drawStage(scene, s) {
  const {flat, lit, night, mask, out} = scene;
  const g = flat.getContext('2d');
  // Each piece stands up from its foot, one after the other (`s.intro`: seconds since the book was opened).
  const t = s.intro ?? Infinity;
  const up = (piece, foot, draw) => {
    const k = Math.min(rise(t, ...INTRO[piece]), piece === 'truss' ? 1.04 : 2); // the truss has little headroom
    if (!k) return;
    g.save(); g.translate(0, foot); g.scale(1, k); g.translate(0, -foot); draw(); g.restore();
  };
  g.clearRect(0, 0, W, H);
  g.drawImage(scene.back, 0, HINGE, W, H - HINGE, 0, HINGE, W, H - HINGE);
  up('page', HINGE, () => {
    g.drawImage(scene.back, 0, 0, W, HINGE, 0, 0, W, HINGE);
    // Each name is written on the paper itself, above its player; a red pencil stroke under the one whose turn it is.
    g.font = '700 68px Caveat'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = '#2c2924';
    for (const [x, text, on] of [[640, s.artist, s.light < 0.5], [1040, s.name, s.light > 0.5]]) {
      // A long name is written smaller, to stay over its own player.
      g.font = '700 68px Caveat';
      const wide = g.measureText(text).width;
      if (wide > 360) g.font = `700 ${Math.floor(68 * 360 / wide)}px Caveat`;
      g.fillText(text, x, 356);
      if (!on) continue;
      const half = g.measureText(text).width / 2;
      g.strokeStyle = '#a64d37'; g.lineWidth = 6; g.lineCap = 'round';
      g.beginPath(); g.moveTo(x - half, 376); g.quadraticCurveTo(x, 366, x + half, 372); g.stroke();
    }
  });
  up('truss', 753, () => g.drawImage(scene.truss, 236, 36));
  const left = scene.left[s.leftAmp], right = scene.right[s.rightAmp];
  up('amps', 630, () => { g.drawImage(left, 335, 630 - left.height); g.drawImage(right, W - 335 - right.width, 630 - right.height); });
  const him = scene.him[s.him];
  up('him', 789, () => g.drawImage(him, 640 - him.width / 2, 789 - him.height));
  up('me', 776, () => g.drawImage(scene.me[s.me], 990 - 520 * 0.58 - 11, 776 - 935 * 0.58 - 11));
  const crowd = scene.crowd[s.crowd];
  up('crowd', 916, () => g.drawImage(crowd, (W - crowd.width) / 2, 916 - crowd.height - s.jump));
  // The lights come last.
  const lights = Math.min(1, rise(t, ...INTRO.lights));

  // Each guitarist has his own two spots, on his side of the truss; the middle one stays out. Each side's light
  // is as strong as its player's turn (both half lit between turns). Drawn small, which blurs the beams for nothing.
  const lamps = [0.186, 0.338, 0.497, 0.655, 0.805].map(f => 236 + 1200 * f), sy = 188; // where the lenses are
  const sides = [{spots: lamps.slice(0, 2), target: 640, on: 1 - s.light}, {spots: lamps.slice(3), target: 985, on: s.light}];
  const m = mask.getContext('2d');
  m.setTransform(1, 0, 0, 1, 0, 0); m.clearRect(0, 0, mask.width, mask.height);
  m.setTransform(0.25, 0, 0, 0.25, -1000, 0);
  m.shadowOffsetX = 1000; m.shadowBlur = 12; m.shadowColor = '#ffd47a'; m.fillStyle = '#000';
  for (const {spots, target, on} of sides) {
    m.globalAlpha = on;
    for (const x of spots) { m.beginPath(); m.moveTo(x - 24, sy); m.lineTo(x + 24, sy); m.lineTo(target + 170, 772); m.lineTo(target - 170, 772); m.fill(); }
    m.beginPath(); m.ellipse(target, 774, 170, 36, 0, 0, 7); m.fill();
  }
  m.globalAlpha = 1;

  const n = night.getContext('2d');
  n.globalCompositeOperation = 'copy'; n.drawImage(flat, 0, 0);
  const dark = dusk(t);
  n.globalCompositeOperation = 'multiply'; n.globalAlpha = dark; n.fillStyle = '#6e697a'; n.fillRect(0, 0, W, H); n.globalAlpha = 1;
  n.globalCompositeOperation = 'destination-in'; n.drawImage(flat, 0, 0);

  const l = lit.getContext('2d');
  l.globalCompositeOperation = 'copy'; l.drawImage(flat, 0, 0);
  l.globalCompositeOperation = 'source-atop'; l.globalAlpha = 0.2; l.drawImage(mask, 0, 0, W, H); l.globalAlpha = 1;
  // The lamps that are on glow.
  m.shadowColor = '#fffc';
  for (const {spots, on} of sides) {
    m.globalAlpha = on;
    for (const x of spots) { m.beginPath(); m.arc(x, sy - 12, 52, 0, 7); m.fill(); }
  }
  m.globalAlpha = 1;
  l.globalCompositeOperation = 'destination-in'; l.drawImage(mask, 0, 0, W, H);

  const o = out.getContext('2d');
  o.globalCompositeOperation = 'source-over';
  o.clearRect(0, 0, W, H);
  o.drawImage(night, 0, 0);
  o.globalAlpha = lights; o.drawImage(lit, 0, 0); o.globalAlpha = 1;
  return out;
}

// Turns what is heard into poses, shaking amps and a restless crowd.
function createLife() {
  let him = createActivity(), me = createActivity(), crowd = createCrowd(), step = 0, last = null;
  return {
    reset() { him = createActivity(); me = createActivity(); crowd = createCrowd(); step = 0; last = null; },
    // `side`: 'him', 'me', 'done' or null. `since`: seconds in this turn.
    feed(side, since, level, ms, threshold) {
      const dt = last === null ? 0 : Math.min(0.1, (ms - last) / 1000);
      last = ms;
      const who = side === 'me' ? me : him;
      who.threshold = side === 'me' ? threshold : 0.02;
      const heard = side === 'me' || side === 'him' ? level : 0;
      const {playing, fps, onset} = who.feed(heard, ms);
      step = playing ? step + dt * fps : 0;
      const pose = playing ? [1, 2, 3, 2][Math.floor(step / 2) % 4] : 0, shake = playing ? 1 + Math.floor(ms / 70) % 2 : 0;
      const {pose: arms, jump} = crowd.feed(side, heard, onset, ms);
      const slide = clamp(since / 0.6), eased = slide * slide * (3 - 2 * slide);
      return {
        light: side === 'me' ? eased : side === 'him' ? 1 - eased : 0.5,
        him: side === 'him' ? pose : side === 'done' ? 2 : 0, me: side === 'me' ? pose : side === 'done' ? 2 : 0,
        leftAmp: side === 'him' ? shake : 0, rightAmp: side === 'me' ? shake : 0,
        crowd: arms, jump,
      };
    },
  };
}

const ADDRESS = 'zorenlo-code.github.io/sound-book';
// The vertical picture of the video: the dark hall, the heading, and the stage cut to its middle.
function drawVideo(g, stage, artist) {
  g.fillStyle = '#110e12'; g.fillRect(0, 0, 1080, 1920);
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.fillStyle = '#f3ead6'; g.font = '700 92px Caveat'; g.fillText('La battle', 540, 340);
  g.font = '700 56px Caveat'; g.fillText(`avec ${artist}`, 540, 420);
  g.fillStyle = '#a79f91'; g.font = '700 38px Caveat'; g.fillText(ADDRESS, 540, 1650);
  g.drawImage(stage, CROP.x, 0, CROP.w, H, 0, 500, 1080, H * 1080 / CROP.w);
}

// `app`: the guitar (live, level, threshold, power), its audio nodes and the loop delay.
export function createBattle(root, app) {
  let scene = null, page = null, mode = 'idle', photo = null, take = null, video = null, recorder = null, bus = null, parts = null,
    session = 0, began = 0, log = [], voice = null, source = null, next = null, turn = null, abort = null, player = null,
    seed = Math.floor(Math.random() * 1e6), noise = [];
  const crop = {x: 0.5, y: 0.5, zoom: 1}, life = createLife();

  const stage = el('canvas', {className: 'pc-stage'});
  const button = (text, onclick, kind = '') => el('button', {type: 'button', className: 'pb-btn ' + kind, textContent: text, onclick});
  const name = el('input', {type: 'text', className: 'pc-caption', maxLength: 14, value: 'Moi'});
  name.setAttribute('aria-label', 'Mon nom sur la scène');
  const file = el('input', {type: 'file', accept: 'image/*', hidden: true});
  // Which sound each of the two plays through.
  const hisSound = el('select'), mySound = el('select');
  const hisLabel = el('span'), sounds = el('div', {className: 'pc-bar'}, el('label', {className: 'pc-what'}, hisLabel, hisSound), el('label', {className: 'pc-what'}, 'Mon son', mySound));
  let choices = [], back = () => {}, home = 'carte'; // `home`: the part of the app the battle was started from
  const selfie = button('Prendre un selfie', () => camera()), choose = button('Choisir une photo', () => file.click());
  const go = button('Commencer la battle', () => mode === 'idle' || mode === 'done' ? start() : finish(), 'rec');
  const hand = button('Passer la main', () => mode === 'me' && his());
  const listen = button('Réécouter', () => onListen());
  const make = button('Fabriquer la vidéo', () => onMake(), 'go');
  const save = button('Télécharger la vidéo', () => el('a', {href: video.url, download: video.name}).click(), 'go');
  const sound = button('Télécharger le son', () => saveSound());
  const clock = el('output', {className: 'pc-clock'});
  const message = el('p', {className: 'pc-message'});
  message.setAttribute('role', 'status');
  const reframe = button('Recadrer', () => openFrame());
  const zoom = el('input', {type: 'range', min: 1, max: 4, step: 0.01, value: 1});
  zoom.setAttribute('aria-label', 'Zoom sur la photo');
  const face = canvas(FACE.w * 2, FACE.h * 2);
  face.setAttribute('role', 'img');
  face.setAttribute('aria-label', 'Ta photo dans le polaroïd : glisse-la, ou utilise les flèches, pour la placer');
  face.tabIndex = 0;
  const framer = el('div', {className: 'pc-booth bt-framer', hidden: true},
    el('p', {textContent: 'Glisse ta photo pour la placer'}), face,
    el('label', {className: 'pc-zoom'}, 'Zoom', zoom),
    el('div', {}, button('C’est bon', () => closeFrame(), 'go')));
  const film = el('video', {className: 'pc-film', controls: true, playsInline: true, hidden: true});
  const lens = el('video', {autoplay: true, muted: true, playsInline: true});
  const shoot = button('Clic ! Prendre la photo', null, 'go'), cancel = button('Annuler', null);
  const booth = el('div', {className: 'pc-booth', hidden: true}, lens, el('div', {}, shoot, cancel));
  const title = el('h2');
  const leave = button('← Retour au livre', () => close());
  const view = el('div', {className: 'pc bt', hidden: true},
    el('header', {}, leave, title, el('span', {textContent: 'à toi, à lui'})),
    el('div', {className: 'pc-frame'}, stage, film),
    sounds,
    el('div', {className: 'pc-bar'}, name, selfie, choose, reframe, clock, go, hand, listen, make, save, sound), message, file, booth, framer);
  for (const [n, url] of [['--tape-wide', tapeWide], ['--tape-narrow', tapeNarrow], ['--tape-go', tapeGo]]) view.style.setProperty(n, `url(${url})`);
  root.append(view);

  const say = text => { message.textContent = text; };
  const time = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const elapsed = () => app.ctx().currentTime - began;
  const fighting = () => mode === 'him' || mode === 'me' || mode === 'wait';
  const artist = () => page.artist.split(' / ')[0];

  function refresh() {
    go.textContent = fighting() ? 'Terminer la battle' : take ? 'Nouvelle battle' : 'Commencer la battle';
    go.disabled = mode === 'render' || mode === 'closing' || !scene;
    hand.hidden = mode !== 'me';
    listen.hidden = make.hidden = sound.hidden = !take || mode === 'render' || fighting();
    listen.textContent = mode === 'listen' ? 'Stop' : 'Réécouter';
    if (video) make.hidden = true;
    save.hidden = !video || mode === 'render' || fighting();
    reframe.hidden = !photo;
    for (const c of [name, selfie, choose, reframe, hisSound, mySound]) c.disabled = mode === 'render';
    film.hidden = !video || mode !== 'done';
    stage.hidden = !film.hidden;
    if (!fighting() && mode !== 'listen') clock.textContent = take ? time(take.guitar.length / app.ctx().sampleRate) : '';
  }
  function outdated() {
    if (video) { URL.revokeObjectURL(video.url); video = null; film.removeAttribute('src'); film.load(); say('La scène a changé : refais la vidéo.'); }
    refresh();
  }
  const stateAt = moment => ({...moment, artist: artist(), name: name.value.trim() || 'Moi'});

  // The next phrase is made ahead of time, so that he answers at once.
  function prepare() {
    next = makeVoice(page.id, seed++, app.ctx().sampleRate, {sound: choices.find(s => s.id === hisSound.value), getFile: app.getFile});
    next.catch(() => {});
  }
  async function record() {
    const ctx = app.ctx();
    if (!recorder) {
      await ctx.audioWorklet.addModule(moduleUrl(recorderWorklet));
      recorder = new AudioWorkletNode(ctx, 'recorder', {numberOfInputs: 2, outputChannelCount: [1], channelCount: 1, channelCountMode: 'explicit'});
      const {engine, looper} = app.nodes();
      bus = new GainNode(ctx);
      engine.output.connect(recorder, 0, 0); looper.connect(recorder, 0, 1); bus.connect(recorder, 0, 1);
      recorder.connect(ctx.destination); // silent: it only has to be run
    }
    const mine = session;
    parts = {guitar: [], backing: []};
    recorder.port.onmessage = ({data}) => {
      if (data.done) return keep(mine);
      parts.guitar.push(data.guitar); parts.backing.push(data.backing);
    };
    recorder.port.postMessage('start');
  }
  async function start() {
    if (!app.live()) { say('Branche d’abord ta guitare : l’appli la prépare, puis appuie de nouveau.'); app.power(); return; }
    stopPlayer(); film.pause(); outdated(); take = null;
    const mine = ++session;
    mode = 'wait'; refresh();
    await app.ctx().resume();
    await record();
    if (mine !== session) return;
    began = app.ctx().currentTime; log = []; noise = []; life.reset();
    his();
  }
  async function his() {
    const mine = session;
    mode = 'wait'; say(`${artist()} cherche son idée…`); refresh();
    if (!next) prepare();
    let made;
    try { made = await next; } catch (e) { console.error(e); say('Sa phrase n’a pas pu être préparée.'); return finish(); }
    if (mine !== session) return;
    voice = made;
    source = new AudioBufferSourceNode(app.ctx(), {buffer: voice.buffer});
    source.connect(app.ctx().destination); source.connect(bus);
    voice.start = app.ctx().currentTime;
    source.start();
    log.push({at: elapsed(), side: 'him'});
    mode = 'him'; say(`${artist()} joue (${voice.sound}). Écoute…`); refresh();
    prepare();
  }
  function yourTurn() {
    // The quietest the guitar has been lately is its own noise.
    const quiet = [...noise].sort((a, b) => a - b)[Math.floor(noise.length / 10)] ?? 0;
    turn = createTurn({floor: quiet});
    log.push({at: elapsed(), side: 'me'});
    mode = 'me'; say('À toi ! Il reprend quand tu t’arrêtes.'); refresh();
  }
  function hush() {
    if (!source) return;
    source.stop(); source.disconnect(); source = null;
  }
  function finish() {
    if (!fighting()) return;
    hush();
    mode = 'closing'; refresh();
    recorder.port.postMessage('stop');
  }
  function keep(mine) {
    if (mine !== session) return;
    const join = list => { const out = new Float32Array(list.reduce((n, a) => n + a.length, 0)); let at = 0; for (const a of list) { out.set(a, at); at += a.length; } return out; };
    take = log.length ? {guitar: join(parts.guitar), backing: join(parts.backing), log} : null;
    mode = take ? 'done' : 'idle';
    life.reset();
    say(take ? 'Quelle battle ! Réécoute-la, puis garde-la en vidéo ou en son.' : '');
    refresh();
  }

  const mixed = () => mixTake(take.guitar, take.backing, app.latency(), true);
  function saveSound() {
    const url = URL.createObjectURL(new Blob([encodeWav([mixed()], app.ctx().sampleRate)], {type: 'audio/wav'}));
    el('a', {href: url, download: videoName(artist(), 'video/mp4').replace('carte-postale', 'battle').replace(/mp4$/, 'wav')}).click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  // What the stage looked like `t` seconds into the take.
  function replayAt(t) {
    const rate = app.ctx().sampleRate, now = turnAt(take.log, t);
    const level = now.side === 'me' ? levelAt(take.guitar, rate, t) : levelAt(take.backing, rate, t);
    return life.feed(now.side, t - now.at, level, t * 1000, app.threshold());
  }
  function stopPlayer() {
    if (!player) return;
    player.onended = null; player.stop(); player.disconnect(); player = null;
  }
  function onListen() {
    if (mode === 'listen') { stopPlayer(); mode = 'done'; return refresh(); }
    film.pause();
    const ctx = app.ctx(), data = mixed(), buffer = ctx.createBuffer(1, data.length, ctx.sampleRate);
    buffer.copyToChannel(data, 0);
    player = new AudioBufferSourceNode(ctx, {buffer});
    player.connect(ctx.destination);
    player.onended = () => { player = null; mode = 'done'; refresh(); };
    life.reset(); mode = 'listen'; refresh();
    began = ctx.currentTime; player.start();
  }
  async function onMake() {
    stopPlayer();
    const type = window.MediaRecorder ? videoType(t => MediaRecorder.isTypeSupported(t)) : '';
    if (!type) { say('Ce navigateur ne sait pas fabriquer de vidéo. Essaie avec Chrome à jour.'); return; }
    const mine = ++session, ctx = app.ctx();
    mode = 'render'; life.reset(); refresh();
    await ctx.resume();
    const k = narrow.matches ? 2 / 3 : 1, screen = canvas(1080 * k, 1920 * k), g = screen.getContext('2d');
    g.scale(k, k);
    const out = ctx.createMediaStreamDestination(), data = mixed(), buffer = ctx.createBuffer(1, data.length, ctx.sampleRate);
    buffer.copyToChannel(data, 0);
    const node = new AudioBufferSourceNode(ctx, {buffer});
    node.connect(out);
    drawVideo(g, drawStage(scene, stateAt(replayAt(0))), artist());
    const stream = new MediaStream([...screen.captureStream(30).getVideoTracks(), ...out.stream.getAudioTracks()]);
    const writer = new MediaRecorder(stream, {mimeType: type, videoBitsPerSecond: narrow.matches ? 3_000_000 : 5_000_000, audioBitsPerSecond: 128_000});
    const chunks = [], length = buffer.duration;
    let failed = '';
    writer.ondataavailable = e => e.data.size && chunks.push(e.data);
    writer.onstop = () => {
      stream.getTracks().forEach(t => t.stop()); node.disconnect(); abort = null;
      document.removeEventListener('visibilitychange', hidden);
      if (mine !== session) return;
      mode = 'done';
      if (failed || !chunks.length) { say(failed || 'La vidéo n’a pas pu être fabriquée. Réessaie.'); return refresh(); }
      const blob = new Blob(chunks, {type: type.split(';')[0]});
      video = {blob, name: videoName(artist(), type).replace('carte-postale', 'battle'), url: URL.createObjectURL(blob)};
      film.src = video.url;
      say(isUniversal(type) ? 'Ta vidéo est prête.' : 'Ta vidéo est prête, mais dans un format que certaines messageries ne lisent pas.');
      refresh();
    };
    const hidden = () => { if (document.hidden) { failed = 'La fabrication s’est arrêtée : garde l’appli à l’écran, puis recommence.'; abort(); } };
    abort = () => { if (writer.state !== 'inactive') writer.stop(); };
    document.addEventListener('visibilitychange', hidden);
    writer.start(1000);
    const from = ctx.currentTime + 0.05;
    node.start(from);
    const frame = () => {
      if (mine !== session || writer.state === 'inactive') return;
      const t = Math.max(0, ctx.currentTime - from), picture_ = drawStage(scene, stateAt(replayAt(t)));
      drawVideo(g, picture_, artist());
      show(picture_);
      say(`Fabrication de la vidéo… ${Math.min(100, Math.round(t / length * 100))} % (elle dure autant que la battle)`);
      if (t >= length + 0.2) writer.stop();
      else requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  // On a narrow screen only the middle of the stage, where the two play.
  function show(picture_) {
    const crop_ = narrow.matches ? CROP : {x: 0, w: W};
    if (stage.width !== crop_.w) { stage.width = crop_.w; stage.height = H; }
    stage.getContext('2d').clearRect(0, 0, stage.width, stage.height);
    stage.getContext('2d').drawImage(picture_, crop_.x, 0, crop_.w, H, 0, 0, crop_.w, H);
  }
  function tick(run) {
    if (view.hidden || run !== loop) return;
    if (!document.body.hasAttribute('data-choose') || document.body.dataset.view !== home) { close(true); return; } // left for another part of the app
    const now = performance.now();
    if (fighting()) {
      const t = elapsed();
      clock.textContent = time(t);
      if (t >= LONGEST) finish();
      else if (mode === 'me') { if (turn.feed(app.level(), app.threshold(), now)) his(); }
      else {
        noise.push(app.level()); if (noise.length > 600) noise.shift();
        // The amp and the echo go on dying away while the player already answers.
        if (mode === 'him' && app.ctx().currentTime - voice.start >= voice.seconds) yourTurn();
      }
    }
    if (mode !== 'render' && !stage.hidden) {
      let moment;
      if (mode === 'listen') { const t = elapsed(); clock.textContent = time(t); moment = replayAt(t); }
      else if (mode === 'him') moment = life.feed('him', elapsed() - log.at(-1).at, levelAt(voice.buffer.getChannelData(0), voice.buffer.sampleRate, app.ctx().currentTime - voice.start), now, 0);
      else if (mode === 'me') moment = life.feed('me', elapsed() - log.at(-1).at, app.level(), now, app.threshold());
      else moment = life.feed(mode === 'done' ? 'done' : null, 1, 0, now, 0);
      show(drawStage(scene, {...stateAt(moment), intro: (now - opening) / 1000}));
    }
    requestAnimationFrame(() => tick(run));
  }
  let loop = 0, opening = 0;

  // ---------- the photo ----------
  function use(image) {
    photo = image; Object.assign(crop, {x: 0.5, y: 0.5, zoom: 1});
    zoom.value = 1;
    if (scene) scene.me = playerPoses(scene.kit, photo, crop);
    outdated();
    openFrame();
  }
  // ---------- placing the photo in its frame ----------
  function openFrame() {
    if (!photo || !scene) return;
    faceOf(scene.kit, photo, crop, face);
    framer.hidden = false;
    face.focus({preventScroll: true});
  }
  function placed() {
    faceOf(scene.kit, photo, crop, face);
    scene.me = playerPoses(scene.kit, photo, crop);
    outdated();
  }
  function closeFrame() {
    framer.hidden = true;
    held.clear();
  }
  // Drag with one finger or the mouse; pinch with two, or use the wheel, to come closer.
  const held = new Map();
  let apart = 0;
  const gap = () => { const [a, b] = [...held.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
  const closer = z => { crop.zoom = Math.min(4, Math.max(1, z)); zoom.value = crop.zoom; placed(); };
  function drag(dx, dy) {
    const k = FACE.w / face.getBoundingClientRect().width, size = cover(photo, crop);
    panCrop(crop, dx * k, dy * k, size.overX, size.overY);
    placed();
  }
  face.addEventListener('pointerdown', e => {
    face.setPointerCapture(e.pointerId);
    held.set(e.pointerId, [e.clientX, e.clientY]);
    if (held.size === 2) apart = gap();
  });
  face.addEventListener('pointermove', e => {
    const was = held.get(e.pointerId);
    if (!was) return;
    held.set(e.pointerId, [e.clientX, e.clientY]);
    if (held.size === 1) drag(e.clientX - was[0], e.clientY - was[1]);
    else if (held.size === 2 && apart) { const now = gap(); closer(crop.zoom * now / apart); apart = now; }
  });
  for (const type of ['pointerup', 'pointercancel']) face.addEventListener(type, e => held.delete(e.pointerId));
  face.addEventListener('wheel', e => { e.preventDefault(); closer(crop.zoom * Math.exp(-e.deltaY / 500)); }, {passive: false});
  face.addEventListener('keydown', e => {
    const by = {ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, -8], ArrowDown: [0, 8]}[e.key];
    if (by) { e.preventDefault(); drag(...by); }
  });
  zoom.oninput = () => closer(Number(zoom.value));
  file.onchange = async () => {
    const chosen = file.files[0];
    file.value = '';
    if (!chosen) return;
    try {
      const full = await createImageBitmap(chosen, {imageOrientation: 'from-image'});
      const k = Math.min(1, 1200 / Math.max(full.width, full.height)), c = canvas(full.width * k, full.height * k);
      c.getContext('2d').drawImage(full, 0, 0, c.width, c.height);
      use(c);
    } catch { say('Cette image ne peut pas être lue. Essaie une photo JPEG ou PNG.'); }
  };
  let closeBooth = null;
  async function camera() {
    let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({video: {facingMode: 'user', width: {ideal: 1280}}}); }
    catch { say('La caméra n’est pas accessible. Autorise-la, ou utilise « Choisir une photo ».'); return; }
    const stop = () => { stream.getTracks().forEach(t => t.stop()); booth.hidden = true; lens.srcObject = null; closeBooth = null; };
    closeBooth = stop;
    if (view.hidden) return stop();
    lens.srcObject = stream; booth.hidden = false;
    cancel.onclick = stop;
    shoot.onclick = () => {
      if (!lens.videoWidth) return;
      // Mirrored, as it was seen.
      const c = canvas(lens.videoWidth, lens.videoHeight), g = c.getContext('2d');
      g.translate(c.width, 0); g.scale(-1, 1); g.drawImage(lens, 0, 0);
      stop(); use(c);
    };
  }
  name.oninput = outdated;
  // A phrase already made with his former sound is made again.
  hisSound.onchange = () => { next = null; if (app.live() && scene) prepare(); };
  const asMine = s => s.own ? {...s, page: page.id} : s;
  mySound.onchange = () => { const s = choices.find(c => c.id === mySound.value); if (s) app.select(asMine(s)); };
  function fill() {
    const options = list => list.map(s => el('option', {value: s.id, textContent: s.name}));
    const groups = () => [['Ses sons', choices.filter(s => !s.mine)], ['Mes sons', choices.filter(s => s.mine)]]
      .filter(([, list]) => list.length).map(([label, list]) => el('optgroup', {label}, ...options(list)));
    const kept = hisSound.value;
    hisLabel.textContent = `Son de ${artist()}`;
    hisSound.replaceChildren(el('option', {value: '', textContent: 'Au hasard parmi les siens'}), ...groups());
    hisSound.value = choices.some(s => s.id === kept) ? kept : '';
    mySound.replaceChildren(...groups());
    mySound.value = app.current().id;
  }

  async function open({page: p, art, onClose, from = 'carte'}) {
    home = from; leave.textContent = from === 'sons' ? '← Retour au guitariste' : '← Retour au livre';
    if (page?.id !== p.id) { take = null; hisSound.value = ''; }
    next = null; // the sounds may have been changed since
    page = p; title.textContent = `La battle : ${artist()}`;
    back = onClose;
    const kept = app.saved(), mineToo = new Set(kept.map(s => s.id));
    choices = [...app.sounds(p).filter(s => !mineToo.has(s.id)).map(s => ({...s, mine: !!s.own})), ...kept.map(s => ({...s, mine: true}))];
    fill();
    video && outdated(); say('');
    stage.getContext('2d').clearRect(0, 0, stage.width, stage.height);
    root.classList.add('posting'); view.hidden = false; mode = take ? 'done' : 'idle'; life.reset(); scene = null; refresh(); scrollTo({top: 0});
    const run = ++loop;
    const loaded = await loadStage();
    loaded.him = await legendPoses(art, STYLES[p.id].mirror);
    loaded.me = playerPoses(loaded.kit, photo, crop);
    if (run !== loop || view.hidden) return;
    scene = loaded; refresh();
    opening = performance.now() - (still.matches ? 60000 : 0);
    if (app.live() && !next) prepare();
    tick(run);
  }
  function close(left = false) {
    session++; loop++; abort?.(); closeBooth?.(); closeFrame(); stopPlayer(); hush(); film.pause();
    if (recorder) recorder.port.postMessage('stop');
    mode = 'idle'; view.hidden = true;
    root.classList.remove('posting');
    back(left);
  }
  addEventListener('sg:home', () => { if (!view.hidden) close(true); });
  return {open, close, get opened() { return !view.hidden; }};
}
