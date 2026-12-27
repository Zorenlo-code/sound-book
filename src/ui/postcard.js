// The sound postcard: the open book with the guitarist and a polaroid of the player, filmed on a canvas from a take
// of up to 30 seconds. What is on screen is drawn by the same code as the video.
import cardWide from '../../assets/carnet/popup-card.webp';
import cardTall from '../../assets/carnet/popup-card-tall.webp';
import polaroidUrl from '../../assets/carnet/postcard-polaroid.webp';
import paperTall from '../../assets/carnet/page-home-tall.webp';
import maskingTape from '../../assets/carnet/masking-tape.webp';
import kraft from '../../assets/carnet/card-kraft.webp';
import rose from '../../assets/carnet/card-rose.webp';
import olive from '../../assets/carnet/card-olive.webp';
import moutarde from '../../assets/carnet/card-moutarde.webp';
import bleu from '../../assets/carnet/card-bleu.webp';
import vert from '../../assets/carnet/card-vert.webp';
import tapeWide from '../../assets/carnet/button-tape-wide.webp';
import tapeNarrow from '../../assets/carnet/button-tape-narrow.webp';
import tapeGo from '../../assets/carnet/button-tape-go.webp';
import recorderWorklet from 'worklet:../core/recorder-worklet.js';
import {createActivity} from '../core/activity.js';
import {mixTake, levelAt, videoType, videoName, isUniversal, wrapText} from '../core/postcard.js';

const SECONDS = 30;
const INK = '#302f29', DIM = '#6b6b5c', RED = '#a8432f';
const el = (tag, props = {}, ...children) => { const e = Object.assign(document.createElement(tag), props); e.append(...children.filter(Boolean)); return e; };
const images = new Map();
const picture = url => {
  if (!images.has(url)) images.set(url, new Promise((done, failed) => { const i = new Image(); i.onload = () => done(i); i.onerror = failed; i.src = url; }));
  return images.get(url);
};
const narrow = matchMedia('(max-width:820px)'), still = matchMedia('(prefers-reduced-motion: reduce)');
const moduleUrl = source => 'data:text/javascript;charset=utf-8,' + encodeURIComponent(source);

// Where each thing stands, in the pixels of the open card.
const LAYOUT = {
  wide: {w: 1672, h: 941, title: [209, 170, 1], panel: [481, 282, 501, 375], doodle: [1085, 232, 300, 352], hero: [555, 295, 380, 515],
    polaroid: [322, 500, 253], sign: [1306, 862], note: 62},
  tall: {w: 1000, h: 941, title: [170, 160, 1.12], panel: [235, 330, 395, 380], doodle: [642, 305, 225, 275], hero: [360, 300, 355, 530],
    polaroid: [105, 505, 270], sign: [745, 868], note: 60},
};
const BOARDS = [moutarde, bleu, vert, rose, olive];

// The white edge of a die-cut sticker, baked into each pose once.
function sticker(sheet, f) {
  const pad = 34, c = el('canvas', {width: f.w + pad * 2, height: f.h + pad * 2}), g = c.getContext('2d');
  g.filter = 'drop-shadow(4px 0 0 #fbf5e8) drop-shadow(-4px 0 0 #fbf5e8) drop-shadow(0 -4px 0 #fbf5e8) drop-shadow(0 3px 0 #fbf5e8) drop-shadow(10px 8px 9px #3a241255)';
  g.drawImage(sheet, f.x, f.y, f.w, f.h, pad, pad, f.w, f.h);
  return c;
}

async function loadScene(page, index, art, doodle) {
  const [wide, tall, polaroid, panel, tape, friend, sheet] = await Promise.all(
    [cardWide, cardTall, polaroidUrl, BOARDS[index % BOARDS.length], maskingTape, doodle, art.url].map(picture));
  await document.fonts.load('700 40px Caveat');
  return {page, wide, tall, polaroid, panel, tape, friend, poses: art.frames.map(f => sticker(sheet, f))};
}

const shadow = (g, blur, x, y, color = '#3a241255') => { g.shadowColor = color; g.shadowBlur = blur; g.shadowOffsetX = x; g.shadowOffsetY = y; };

// The heading of the page, or the player's own words in its place: first line large. The heading has its colours; the player's words are all black.
const HEADING = [[78, INK, 0], [45, RED, 54], [32, DIM, 38]];
function writeHeading(g, k, paragraphs, room, wrap) {
  let y = 0, count = 0;
  paragraphs.forEach((paragraph, i) => {
    const [size, color, gap] = HEADING[Math.min(i, 2)];
    g.fillStyle = wrap ? INK : color; g.font = `700 ${Math.round(size * k)}px Caveat`;
    for (const line of wrap ? wrapText(paragraph, t => g.measureText(t).width, room) : [paragraph]) {
      if (count >= 4) return;
      if (count++) y += (i ? gap || 38 : 70) * k;
      g.fillText(line, 0, y, room);
    }
  });
}

// What never moves during a take (the card, its writing, the coloured cardboard) is drawn once and kept.
function still_(scene, layout, sound, words) {
  const key = [layout, sound.name, sound.song, words].join('|');
  if (scene.kept?.key === key) return scene.kept.canvas;
  const L = LAYOUT[layout], {page} = scene, canvas = el('canvas', {width: L.w + 80, height: L.h + 80}), g = canvas.getContext('2d');
  g.translate(40, 40);
  g.save(); shadow(g, 34, 6, 18); g.drawImage(layout === 'wide' ? scene.wide : scene.tall, 0, 0, L.w, L.h); g.restore();

  const [tx, ty, k] = L.title;
  g.save(); g.translate(tx, ty); g.rotate(-0.04); g.textBaseline = 'alphabetic';
  writeHeading(g, k, words ? words.split('\n') : [page.artist, sound.name, sound.song || page.title], L.w * (words ? 0.55 : 0.5), !!words);
  g.restore();

  const [px, py, pw, ph] = L.panel;
  g.save(); g.translate(px + pw / 2, py + ph / 2); g.rotate(-0.05);
  shadow(g, 10, 6, 8); g.drawImage(scene.panel, -pw / 2, -ph / 2, pw, ph); shadow(g, 0, 0, 0, 'transparent');
  g.drawImage(scene.tape, -pw * 0.14, -ph / 2 - 18, pw * 0.34, 48); g.restore();
  scene.kept = {key, canvas};
  return canvas;
}

// Draws the open book at the size of its layout. `state`: {pose, sway, shake, notes, photo, crop, caption, sound}
function drawCard(g, scene, layout, state) {
  const L = LAYOUT[layout];
  g.drawImage(still_(scene, layout, state.sound, state.words), -40, -40);

  const [dx, dy, dw, dh] = L.doodle, f = Math.min(dw / scene.friend.width, dh / scene.friend.height);
  g.save(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.9;
  g.drawImage(scene.friend, dx + (dw - scene.friend.width * f) / 2 + state.shake, dy + dh - scene.friend.height * f, scene.friend.width * f, scene.friend.height * f);
  g.restore();

  const [hx, hy, hw, hh] = L.hero, pose = scene.poses[state.pose] ?? scene.poses[0];
  const s = Math.min(hw / Math.max(...scene.poses.map(p => p.width)), hh / Math.max(...scene.poses.map(p => p.height)));
  g.save();
  const floor = g.createRadialGradient(0, 0, 0, 0, 0, hw * 0.42);
  floor.addColorStop(0, '#3a241266'); floor.addColorStop(1, '#3a241200');
  g.translate(hx + hw / 2, hy + hh - 6); g.scale(1, 0.14); g.fillStyle = floor; g.beginPath(); g.arc(0, 0, hw * 0.42, 0, 7); g.fill();
  g.restore();
  g.save(); g.drawImage(pose, hx + (hw - pose.width * s) / 2, hy + hh - pose.height * s, pose.width * s, pose.height * s); g.restore();

  drawPolaroid(g, scene, L.polaroid, state);

  const [sx, sy] = L.sign;
  g.save(); g.translate(sx, sy); g.rotate(-0.035); g.textAlign = 'center'; g.fillStyle = '#5b554a'; g.font = '700 42px Caveat';
  g.fillText('Carnet de son', 0, 0);
  g.strokeStyle = '#c4573f'; g.lineWidth = 3; g.beginPath(); g.moveTo(-105, 12); g.quadraticCurveTo(0, 6, 108, 7); g.stroke(); g.restore();

  g.save(); g.font = `700 ${L.note}px Caveat`; g.fillStyle = '#8d2f1f'; g.textAlign = 'center';
  for (const n of state.notes) {
    const t = n.age / 1.6;
    g.globalAlpha = Math.max(0, Math.min(1, t * 6, (1 - t) * 2));
    g.fillText(n.sign, hx + hw * n.x + n.dx * t * 130, hy + hh * 0.3 - t * 190);
  }
  g.restore();
}

// The frame is 600 × 822; its window is where the photo shows. It swings on the tape at its foot.
const FRAME = {w: 600, h: 822, x: 30, y: 38, pw: 539, ph: 544};
function polaroidFace(scene, {photo, crop, caption}) {
  const key = [caption, crop.x, crop.y, crop.zoom].join('|');
  if (scene.face?.key === key && scene.face.photo === photo) return scene.face.canvas;
  const canvas = el('canvas', {width: FRAME.w + 60, height: FRAME.h + 60}), g = canvas.getContext('2d');
  g.translate(30, 30);
  g.save(); shadow(g, 16 , 6, 10); g.fillStyle = '#efe6d2'; g.fillRect(24, 24, FRAME.w - 48, 724); g.restore();
  g.save(); g.beginPath(); g.rect(FRAME.x, FRAME.y, FRAME.pw, FRAME.ph); g.clip();
  g.fillStyle = '#d9d0bd'; g.fillRect(FRAME.x, FRAME.y, FRAME.pw, FRAME.ph);
  if (photo) {
    const f = Math.max(FRAME.pw / photo.width, FRAME.ph / photo.height) * crop.zoom, w = photo.width * f, h = photo.height * f;
    g.drawImage(photo, FRAME.x + (FRAME.pw - w) * crop.x, FRAME.y + (FRAME.ph - h) * crop.y, w, h);
  } else {
    g.fillStyle = DIM; g.textAlign = 'center'; g.font = '700 64px Caveat';
    g.fillText('ta photo ici', FRAME.x + FRAME.pw / 2, FRAME.y + FRAME.ph / 2 + 16);
  }
  g.restore();
  g.drawImage(scene.polaroid, 0, 0, FRAME.w, FRAME.h);
  g.fillStyle = INK; g.textAlign = 'center'; g.font = '700 66px Caveat';
  g.fillText(caption, FRAME.w / 2, 686, FRAME.pw);
  scene.face = {key, photo, canvas};
  return canvas;
}
function drawPolaroid(g, scene, [x, y, width], state) {
  const k = width / FRAME.w, {sway} = state;
  g.save();
  g.translate(x + width / 2, y + FRAME.h * k * 0.95);
  g.rotate(-0.045 + sway.angle);
  g.translate(-width / 2, -FRAME.h * k * 0.95 - sway.lift);
  g.scale(k, k);
  g.drawImage(polaroidFace(scene, state), -30, -30);
  g.restore();
}

// The vertical picture of the video: paper, headings, and the tall card in the middle.
const ADDRESS = 'zorenlo-code.github.io/sound-book';
function videoBack(paper, width, height) {
  const canvas = el('canvas', {width, height}), g = canvas.getContext('2d');
  g.scale(width / 1080, height / 1920);
  g.drawImage(paper, 0, 0, 1080, 1920);
  g.textAlign = 'center';
  g.fillStyle = INK; g.font = '700 74px Caveat'; g.fillText('Ma carte pop-up sonore', 540, 300);
  g.fillStyle = DIM; g.font = '700 38px Caveat'; g.fillText(ADDRESS, 540, 1650);
  return canvas;
}
function drawVideo(g, scene, back, state) {
  g.drawImage(back, 0, 0, 1080, 1920);
  g.save(); g.translate(10, 420); g.scale(1.06, 1.06); drawCard(g, scene, 'tall', state); g.restore();
}

// Turns the level heard at each moment into the pose, the swing of the polaroid and the flying notes.
function createLife() {
  let activity = createActivity(), step = 0, last = null, loud = 0, flying = -1, notes = [];
  return {
    reset() { activity = createActivity(); step = 0; last = null; loud = 0; flying = -1; notes = []; },
    feed(level, ms, threshold, calm) {
      activity.threshold = threshold;
      const {playing, fps, onset} = activity.feed(level, ms), dt = last === null ? 0 : Math.min(0.1, (ms - last) / 1000);
      last = ms;
      step = playing ? step + dt * fps : 0;
      // How loud it is, rising fast and falling slowly, so that the polaroid swings and settles.
      const aim = playing ? Math.min(1, level / 0.16) : 0;
      loud += (aim - loud) * Math.min(1, dt * (aim > loud ? 14 : 3));
      if (onset && !calm && ms - flying > 260) {
        flying = ms;
        const n = Math.floor(ms / 7);
        notes.push({born: ms, sign: '♪♫♩♬'[n % 4], x: 0.55 + (n % 9) / 25, dx: ((n % 13) - 4) / 8});
      }
      notes = notes.filter(n => ms - n.born < 1600);
      return {
        pose: playing ? [1, 2, 3, 2][Math.floor(step) % 4] : 0,
        sway: calm ? {angle: 0, lift: 0} : {angle: Math.sin(ms / 110) * loud * 0.035, lift: loud * 7 * Math.abs(Math.sin(ms / 170))},
        shake: playing && !calm ? Math.sin(ms / 25) * 3 : 0,
        notes: notes.map(n => ({...n, age: (ms - n.born) / 1000})),
      };
    },
  };
}

// `app`: page art and doodles, the guitar (live, level, threshold, power), its audio nodes and the loop delay.
export function createPostcard(root, app) {
  let scene = null, mode = 'idle', photo = null, take = null, mixed = null, video = null, player = null, recorder = null, parts = null,
    began = 0, sound = null, session = 0, abort = null;
  const crop = {x: 0.5, y: 0.5, zoom: 1}, life = createLife();

  const stage = el('canvas', {className: 'pc-stage'});
  const button = (text, onclick, kind = '') => el('button', {type: 'button', className: 'pb-btn ' + kind, textContent: text, onclick});
  const selfie = button('Ajouter mon selfie', () => choice.hidden = !choice.hidden);
  const file = el('input', {type: 'file', accept: 'image/*', hidden: true});
  const caption = el('input', {type: 'text', className: 'pc-caption', maxLength: 28});
  caption.setAttribute('aria-label', 'Légende du polaroïd');
  const words = el('textarea', {className: 'pc-words', maxLength: 90, rows: 3});
  words.setAttribute('aria-label', 'Mon texte, à la place du titre de la carte');
  const clock = el('output', {className: 'pc-clock'});
  const record = button('Enregistrer 30 s', () => onRecord(), 'rec');
  const listen = button('Réécouter', () => onListen());
  const make = button('Fabriquer la carte', () => onMake(), 'go');
  const share = button('Partager la vidéo', () => onShare());
  const save = button('Télécharger', () => download());
  const zoom = el('input', {type: 'range', min: 1, max: 3, step: 0.01, value: 1});
  zoom.setAttribute('aria-label', 'Zoom sur la photo');
  const framing = el('label', {className: 'pc-zoom', hidden: true}, 'Recadrer : glisse la photo', zoom);
  const what = el('select', {}, el('option', {value: 'all', textContent: 'Tout ce que j’entends'}), el('option', {value: 'guitar', textContent: 'La guitare seule'}));
  const heard = el('label', {className: 'pc-what'}, 'Son', what);
  const choice = el('div', {className: 'pc-choice', hidden: true},
    button('Prendre un selfie', () => camera()), button('Choisir une photo', () => { choice.hidden = true; file.click(); }));
  const message = el('p', {className: 'pc-message'});
  message.setAttribute('role', 'status');
  const film = el('video', {className: 'pc-film', controls: true, playsInline: true, hidden: true});
  const lens = el('video', {autoplay: true, muted: true, playsInline: true});
  const shoot = button('Clic ! Prendre la photo', null, 'go'), cancel = button('Annuler', null);
  const booth = el('div', {className: 'pc-booth', hidden: true}, lens, el('div', {}, shoot, cancel));
  const count = el('div', {className: 'pc-count', hidden: true});
  const view = el('div', {className: 'pc', hidden: true},
    el('header', {}, button('← Retour au livre', () => close()), el('h2', {textContent: 'Ma carte pop-up sonore'}), el('span', {textContent: '30 secondes'})),
    el('div', {className: 'pc-frame'}, stage, film, count), framing, choice, words,
    el('div', {className: 'pc-bar'}, selfie, caption, heard, clock, record, listen, make, share, save), message, file, booth);
  for (const [name, url] of [['--tape-wide', tapeWide], ['--tape-narrow', tapeNarrow], ['--tape-go', tapeGo]]) view.style.setProperty(name, `url(${url})`);
  root.append(view);

  const say = text => { message.textContent = text; };
  const time = s => `00:${String(Math.floor(s)).padStart(2, '0')}`;
  const elapsed = () => app.ctx().currentTime - began;

  function refresh() {
    const busy = mode === 'count' || mode === 'record' || mode === 'render', length = take ? take.guitar.length / app.ctx().sampleRate : 0;
    record.textContent = mode === 'record' ? 'Arrêter' : mode === 'count' ? 'Annuler' : take ? 'Recommencer' : 'Enregistrer 30 s';
    record.disabled = mode === 'render';
    listen.textContent = mode === 'listen' ? 'Stop' : 'Réécouter';
    listen.hidden = !take || busy;
    make.hidden = !take || busy || !!video;
    share.disabled = !video;
    save.hidden = !video;
    for (const c of [selfie, caption, words, what, zoom]) c.disabled = mode === 'render';
    what.disabled = busy;
    film.hidden = !video || mode !== 'idle';
    stage.hidden = !film.hidden;
    framing.hidden = !photo || !film.hidden;
    if (mode === 'idle') clock.textContent = `${time(length)} / ${time(SECONDS)}`;
  }
  // The video shows what was chosen when it was made: any change means making it again.
  function outdated() {
    if (!video) return;
    URL.revokeObjectURL(video.url); video = null; film.removeAttribute('src'); film.load();
    say('La carte a changé : refais-la avec « Fabriquer la carte ».');
    refresh();
  }

  const stateAt = moment => ({...moment, photo, crop, caption: caption.value, words: words.value.trim(), sound});
  function paint(moment) {
    if (!scene) return;
    const layout = narrow.matches ? 'tall' : 'wide', L = LAYOUT[layout], margin = 40;
    if (stage.width !== L.w + margin * 2) { stage.width = L.w + margin * 2; stage.height = L.h + margin * 2; }
    const g = stage.getContext('2d');
    g.clearRect(0, 0, stage.width, stage.height);
    g.save(); g.translate(margin, margin); drawCard(g, scene, layout, stateAt(moment)); g.restore();
  }
  function tick() {
    if (view.hidden) return;
    if (!document.body.hasAttribute('data-choose') || document.body.dataset.view !== 'carte') { close(); return; } // left for another part of the app
    if (mode === 'record') {
      const t = elapsed();
      clock.textContent = `${time(Math.min(SECONDS, t))} / ${time(SECONDS)}`;
      if (t >= SECONDS) finish();
    }
    if (mode === 'listen') clock.textContent = `${time(elapsed())} / ${time(take.guitar.length / app.ctx().sampleRate)}`;
    if (mode !== 'render' && !stage.hidden) {
      const replay = mode === 'listen', level = replay ? levelAt(take.guitar, app.ctx().sampleRate, elapsed()) : app.level();
      paint(life.feed(level, performance.now(), app.threshold(), still.matches));
    }
    requestAnimationFrame(tick);
  }

  function stopPlayer() {
    if (!player) return;
    player.onended = null; player.stop(); player.disconnect(); player = null;
  }
  async function onRecord() {
    if (mode === 'record') return finish();
    if (mode === 'count') { session++; count.hidden = true; mode = 'idle'; return refresh(); }
    if (!app.live()) { say('Branche d’abord ta guitare : l’appli la prépare, puis appuie de nouveau.'); app.power(); return; }
    stopPlayer(); film.pause(); outdated(); take = null; say('');
    const mine = ++session, ctx = app.ctx();
    mode = 'count'; refresh();
    if (!recorder) {
      await ctx.audioWorklet.addModule(moduleUrl(recorderWorklet));
      recorder = new AudioWorkletNode(ctx, 'recorder', {numberOfInputs: 2, outputChannelCount: [1], channelCount: 1, channelCountMode: 'explicit'});
      const {engine, looper} = app.nodes();
      engine.output.connect(recorder, 0, 0); looper.connect(recorder, 0, 1);
      recorder.connect(ctx.destination); // silent: it only has to be run
    }
    for (const n of [3, 2, 1]) {
      if (mine !== session) return;
      count.textContent = n; count.hidden = false;
      await new Promise(done => setTimeout(done, 800));
    }
    if (mine !== session) return;
    count.hidden = true;
    parts = {guitar: [], backing: []};
    recorder.port.onmessage = ({data}) => {
      if (data.done) return keep(mine);
      parts.guitar.push(data.guitar); parts.backing.push(data.backing);
    };
    recorder.port.postMessage('start');
    began = ctx.currentTime; mode = 'record'; life.reset(); refresh();
  }
  function finish() {
    if (mode !== 'record') return;
    mode = 'closing';
    recorder.port.postMessage('stop');
  }
  function keep(mine) {
    if (mine !== session) return;
    const join = list => { const out = new Float32Array(list.reduce((n, a) => n + a.length, 0)); let at = 0; for (const a of list) { out.set(a, at); at += a.length; } return out.subarray(0, SECONDS * app.ctx().sampleRate); };
    const guitar = join(parts.guitar);
    mode = 'idle';
    if (guitar.length < app.ctx().sampleRate) { say('Prise trop courte : joue au moins une seconde.'); return refresh(); }
    take = {guitar, backing: join(parts.backing)};
    say(guitar.some(v => Math.abs(v) > 0.01) ? 'Réécoute ta prise, puis fabrique la carte.' : 'Je n’ai presque rien entendu : vérifie le volume de la guitare et recommence.');
    refresh();
  }
  function source() {
    const ctx = app.ctx();
    mixed = mixTake(take.guitar, take.backing, app.latency(), what.value === 'all');
    const buffer = ctx.createBuffer(1, mixed.length, ctx.sampleRate);
    buffer.copyToChannel(mixed, 0);
    return new AudioBufferSourceNode(ctx, {buffer});
  }
  function onListen() {
    if (mode === 'listen') { stopPlayer(); mode = 'idle'; return refresh(); }
    film.pause();
    player = source(); player.connect(app.ctx().destination);
    player.onended = () => { player = null; mode = 'idle'; refresh(); };
    life.reset(); mode = 'listen'; refresh();
    began = app.ctx().currentTime; player.start();
  }

  async function onMake() {
    stopPlayer();
    const type = window.MediaRecorder ? videoType(t => MediaRecorder.isTypeSupported(t)) : '';
    if (!type) { say('Ce navigateur ne sait pas fabriquer de vidéo. Essaie avec Chrome à jour.'); return; }
    const mine = ++session, ctx = app.ctx();
    mode = 'render'; life.reset(); refresh();
    await ctx.resume();
    const paper = await picture(paperTall);
    // A smaller picture on a phone, which draws and encodes at once.
    const k = narrow.matches ? 2 / 3 : 1, canvas = el('canvas', {width: 1080 * k, height: 1920 * k}), g = canvas.getContext('2d');
    g.scale(k, k);
    const back = videoBack(paper, canvas.width, canvas.height);
    const out = ctx.createMediaStreamDestination(), node = source();
    node.connect(out);
    drawVideo(g, scene, back, stateAt(life.feed(0, 0, app.threshold(), false)));
    const stream = new MediaStream([...canvas.captureStream(30).getVideoTracks(), ...out.stream.getAudioTracks()]);
    const writer = new MediaRecorder(stream, {mimeType: type, videoBitsPerSecond: narrow.matches ? 3_000_000 : 5_000_000, audioBitsPerSecond: 128_000});
    const chunks = [], length = mixed.length / ctx.sampleRate;
    let failed = '';
    writer.ondataavailable = e => e.data.size && chunks.push(e.data);
    writer.onstop = () => {
      stream.getTracks().forEach(t => t.stop()); node.disconnect(); abort = null;
      document.removeEventListener('visibilitychange', hidden);
      if (mine !== session) return;
      mode = 'idle';
      if (failed || !chunks.length) { say(failed || 'La vidéo n’a pas pu être fabriquée. Réessaie.'); return refresh(); }
      const blob = new Blob(chunks, {type: type.split(';')[0]});
      video = {blob, name: videoName(scene.page.artist, type), url: URL.createObjectURL(blob)};
      film.src = video.url;
      say(isUniversal(type) ? 'Ta carte est prête.' : 'Ta carte est prête, mais dans un format que certaines messageries ne lisent pas.');
      refresh();
    };
    const hidden = () => { if (document.hidden) { failed = 'La fabrication s’est arrêtée : garde l’appli à l’écran, puis recommence.'; abort(); } };
    abort = () => { if (writer.state !== 'inactive') writer.stop(); };
    document.addEventListener('visibilitychange', hidden);
    writer.start(1000);
    const start = ctx.currentTime + 0.05;
    node.start(start);
    const frame = () => {
      if (mine !== session || writer.state === 'inactive') return;
      const t = Math.max(0, ctx.currentTime - start);
      drawVideo(g, scene, back, stateAt(life.feed(levelAt(take.guitar, ctx.sampleRate, t), t * 1000, app.threshold(), false)));
      stage.getContext('2d').clearRect(0, 0, stage.width, stage.height);
      const fit = Math.min(stage.width / canvas.width, stage.height / canvas.height);
      stage.getContext('2d').drawImage(canvas, (stage.width - canvas.width * fit) / 2, 0, canvas.width * fit, canvas.height * fit);
      say(`Fabrication de la carte… ${Math.min(100, Math.round(t / length * 100))} %`);
      if (t >= length + 0.2) writer.stop();
      else requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  function download() {
    el('a', {href: video.url, download: video.name}).click();
  }
  async function onShare() {
    const shared = new File([video.blob], video.name, {type: video.blob.type});
    if (navigator.canShare?.({files: [shared]})) {
      try { await navigator.share({files: [shared], title: 'Ma carte pop-up sonore'}); return; }
      catch (e) { if (e.name === 'AbortError') return; }
    }
    download();
    say('Le partage direct n’est pas possible ici : la vidéo est téléchargée, envoie-la depuis tes fichiers.');
  }

  // ---------- the photo ----------
  function use(image) {
    photo = image; Object.assign(crop, {x: 0.5, y: 0.5, zoom: 1}); zoom.value = 1;
    selfie.textContent = 'Changer de photo';
    outdated(); refresh();
  }
  file.onchange = async () => {
    const chosen = file.files[0];
    file.value = '';
    if (!chosen) return;
    try {
      // Applies the rotation noted by the camera, and keeps a size that draws quickly.
      const full = await createImageBitmap(chosen, {imageOrientation: 'from-image'});
      const k = Math.min(1, 1600 / Math.max(full.width, full.height)), c = el('canvas', {width: Math.round(full.width * k), height: Math.round(full.height * k)});
      c.getContext('2d').drawImage(full, 0, 0, c.width, c.height);
      use(c);
    } catch { say('Cette image ne peut pas être lue. Essaie une photo JPEG ou PNG.'); }
  };
  async function camera() {
    choice.hidden = true;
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
      const c = el('canvas', {width: lens.videoWidth, height: lens.videoHeight}), g = c.getContext('2d');
      g.translate(c.width, 0); g.scale(-1, 1); g.drawImage(lens, 0, 0);
      stop(); use(c);
    };
  }
  let closeBooth = null;
  zoom.oninput = () => { crop.zoom = Number(zoom.value); outdated(); };
  let held = null;
  const clamp = v => Math.min(1, Math.max(0, v));
  stage.addEventListener('pointerdown', e => { if (photo && mode !== 'render') { held = [e.clientX, e.clientY]; stage.setPointerCapture(e.pointerId); } });
  stage.addEventListener('pointermove', e => {
    if (!held) return;
    const reach = stage.clientWidth * 0.12;
    crop.x = clamp(crop.x - (e.clientX - held[0]) / reach / 2); crop.y = clamp(crop.y - (e.clientY - held[1]) / reach / 2);
    held = [e.clientX, e.clientY]; outdated();
  });
  stage.addEventListener('pointerup', () => { held = null; });
  stage.addEventListener('pointercancel', () => { held = null; });
  caption.oninput = outdated;
  words.oninput = outdated;
  what.onchange = () => { if (mode === 'listen') onListen(); outdated(); };

  async function open({page, index, art, doodle, chosen}) {
    sound = chosen;
    const fresh = scene?.page.id !== page.id;
    if (fresh) { take = null; scene = null; words.value = ''; caption.value = `Moi & ${page.artist.split(' / ')[0]}`; }
    words.placeholder = `Mon texte à la place de :\n${page.artist} · ${chosen.name}`;
    outdated(); say('');
    root.classList.add('posting'); view.hidden = false; mode = 'idle'; life.reset(); refresh(); scrollTo({top: 0});
    const loaded = await loadScene(page, index, art, doodle);
    scene = loaded;
    requestAnimationFrame(tick);
  }
  function close() {
    session++; abort?.(); closeBooth?.(); stopPlayer(); film.pause();
    if (recorder) recorder.port.postMessage('stop');
    mode = 'idle'; count.hidden = true; choice.hidden = true; view.hidden = true;
    root.classList.remove('posting');
  }
  addEventListener('sg:home', () => { if (!view.hidden) close(); });
  return {open, close, get opened() { return !view.hidden; }};
}
