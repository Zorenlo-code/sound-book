// The pop-up notebook of « Carte postale »: closed, it lies flat; open, one page per guitarist that stands up,
// plays along with the guitar, and turns to the next. A second way through the same sounds.
import card from '../../assets/carnet/popup-card.webp';
import cardTall from '../../assets/carnet/popup-card-tall.webp';
import angusFriend from '../../assets/carnet/popup-doodle-angus.webp';
import gilmourFriend from '../../assets/carnet/popup-doodle-brick.webp';
import claptonFriend from '../../assets/carnet/popup-doodle-clapton.webp';
import cobainFriend from '../../assets/carnet/popup-doodle-cobain.webp';
import slashFriend from '../../assets/carnet/popup-doodle-door.webp';
import edgeFriend from '../../assets/carnet/popup-doodle-edge.webp';
import vaiFriend from '../../assets/carnet/popup-doodle-god.webp';
import greendayFriend from '../../assets/carnet/popup-doodle-greenday.webp';
import hendrixFriend from '../../assets/carnet/popup-doodle-hendrix.webp';
import kravitzFriend from '../../assets/carnet/popup-doodle-kravitz.webp';
import nunoFriend from '../../assets/carnet/popup-doodle-nuno.webp';
import mayFriend from '../../assets/carnet/popup-doodle-may.webp';
import santanaFriend from '../../assets/carnet/popup-doodle-santana.webp';
import hensonFriend from '../../assets/carnet/popup-doodle-henson.webp';
import moneyFriend from '../../assets/carnet/popup-doodle-money.webp';
import offspringFriend from '../../assets/carnet/popup-doodle-offspring.webp';
import satrianiFriend from '../../assets/carnet/popup-doodle-satriani.webp';
import srvFriend from '../../assets/carnet/popup-doodle-srv.webp';
import vanhalenFriend from '../../assets/carnet/popup-doodle-vanhalen.webp';
import flap from '../../assets/carnet/menu-flap.webp';
import tapeWide from '../../assets/carnet/button-tape-wide.webp';
import tapeNarrow from '../../assets/carnet/button-tape-narrow.webp';
import tapeGo from '../../assets/carnet/button-tape-go.webp';
import bookShut from '../../assets/carnet/popup-closed.webp';
import bookHalf from '../../assets/carnet/popup-half.webp';
import {createActivity} from '../core/activity.js';
import {sprite} from './guitarist.js';
import {createPostcard} from './postcard.js';
import {createBattle} from './battle.js';
import {canBattle} from './battlesound.js';

const el = (tag, props = {}, ...children) => { const e = Object.assign(document.createElement(tag), props); e.append(...children.filter(Boolean)); return e; };
// Each page's own little character, drawn straight on the back page.
const FRIENDS = {nuno: nunoFriend, may: mayFriend, santana: santanaFriend, henson: hensonFriend, angus: angusFriend, gilmour: gilmourFriend, clapton: claptonFriend, cobain: cobainFriend, slash: slashFriend, edge: edgeFriend, vai: vaiFriend, greenday: greendayFriend, hendrix: hendrixFriend, kravitz: kravitzFriend, money: moneyFriend, offspring: offspringFriend, satriani: satrianiFriend, srv: srvFriend, vanhalen: vanhalenFriend};
const BOARDS = ['moutarde', 'bleu', 'vert', 'rose', 'olive'];
const narrow = matchMedia('(max-width:820px)'), still = matchMedia('(prefers-reduced-motion: reduce)');
const wait = ms => new Promise(done => setTimeout(done, still.matches ? 0 : ms));

// `app` gives the pages, their drawings and sounds, and the guitar.
export function createPopbook(root, app) {
  const {pages} = app;
  let at = 0, opened = false, turning = false, wanted = null;
  const art = () => app.art[pages[at].id];

  // The closed notebook: seen when it opens, or after « Refermer » (a click reopens it).
  const closed = el('button', {type: 'button', className: 'pb-closed', title: 'Ouvrir le pop-up'}, el('img', {src: bookShut, alt: ''}));
  closed.setAttribute('aria-label', 'Ouvrir le livre pop-up des guitaristes');

  const lid = el('div', {className: 'pb-lid'}), leaf = el('div', {className: 'pb-lid pb-leaf', hidden: true});
  const floor = el('img', {className: 'pb-card pb-floor', alt: ''});
  const pieces = el('div', {className: 'pb-pieces'}), notes = el('div', {className: 'pb-notes'});
  const canvas = el('canvas', {width: 620, height: 760});
  const figure = sprite(canvas);
  const pop = (name, delay, child) => { const e = el('div', {className: `pb-pop pb-${name}`}, child); e.style.setProperty('--d', delay + 's'); return e; };
  pieces.append(pop('hero', 0.28, canvas));
  const tray = el('div', {className: 'pb-tray'});
  // The shadow is cast by the whole book, from a parent that nothing clips.
  const base = el('div', {className: 'pb-base'}, floor, lid, leaf);
  const shell = (name, src) => el('img', {className: `pb-shell pb-${name}`, src, alt: '', hidden: true});
  const shut = shell('shut', bookShut), half = shell('half', bookHalf);
  const book = el('div', {className: 'pb-book'}, base, pieces, notes, tray, shut, half);

  const button = (text, onclick, kind = '') => el('button', {type: 'button', className: 'pb-btn ' + kind, textContent: text, onclick});
  const plug = button('Brancher ma guitare', () => app.power(), 'go');
  const postcard = createPostcard(root, app);
  const send = button('Créer ma carte postale', () => postcard.open({page: pages[at], index: at, art: art().guitar, doodle: FRIENDS[pages[at].id], chosen: soundOf(at)}), 'go');
  const battle = createBattle(root, app);
  const duel = button('La battle', () => battle.open({page: pages[at], art: art().guitar, onClose: () => { if (!opened) return; lid.replaceChildren(...backdrop(at, soundOf(at))); fillTray(); }}), 'go');
  const bar = el('div', {className: 'pb-bar'},
    button('← Page', () => turnTo(at - 1)), plug, duel, send, button('Refermer', () => fold()), button('Page →', () => turnTo(at + 1)));
  const names = pages.map((p, i) => el('button', {type: 'button', textContent: p.artist, onclick: () => turnTo(i)}));
  const list = el('nav', {className: 'pb-list'}, el('h2', {textContent: 'Guitaristes'}), el('div', {}, ...names));
  list.setAttribute('aria-label', 'Choisir un guitariste');
  list.style.setProperty('--flap', `url(${flap})`); // the wide tape of the unfolded menu
  const main = el('div', {className: 'pb-main'}, book, bar);
  for (const [name, url] of [['--tape-wide', tapeWide], ['--tape-narrow', tapeNarrow], ['--tape-go', tapeGo]]) bar.style.setProperty(name, `url(${url})`);
  const view = el('div', {className: 'pb', hidden: true}, main, list);
  // On a phone the cards go under the book, where a finger can reach them.
  const place = () => narrow.matches ? main.insertBefore(tray, bar) : book.append(tray);
  root.append(el('h1', {className: 'pb-head', textContent: 'Ma carte pop-up sonore'}), closed, view);

  const picture = () => el('img', {className: 'pb-card', src: narrow.matches ? cardTall : card, alt: ''});
  function backdrop(i, sound) {
    const p = pages[i];
    return [picture(),
      el('div', {className: `pb-panel ${BOARDS[i % BOARDS.length]}`}),
      el('img', {className: 'pb-doodle', src: FRIENDS[p.id], alt: ''}),
      el('div', {className: 'pb-title'}, el('h3', {textContent: p.artist}), el('strong', {textContent: sound.name}), el('small', {textContent: sound.song || p.title}))];
  }
  // The sound of this page that is playing, or the one last played on it.
  const soundOf = i => app.current().page === pages[i].id ? app.current() : app.last(pages[i]);

  function fillTray() {
    const p = pages[at], sound = soundOf(at);
    const cards = app.sounds(p).map((s, i) => {
      const b = el('button', {type: 'button', className: `pb-sound ${BOARDS[(i + 2) % BOARDS.length]}` + (s.id === sound.id ? ' sel' : ''), 
        onclick: () => { const taken = s.own ? {...s, page: p.id} : s; app.select(taken); lid.replaceChildren(...backdrop(at, taken)); fillTray(); }},
        // The paper carries the shadow on its own, so that Chrome never redraws the name through a filter.
        el('i', {className: 'pb-paper'}), el('span', {textContent: s.name}));
      b.setAttribute('aria-pressed', s.id === sound.id);
      return b;
    });
    tray.replaceChildren(el('div', {className: 'pb-sounds'}, ...cards));
  }
  function dress() {
    const p = pages[at], sound = soundOf(at);
    if (app.current().id !== sound.id) app.select(sound);
    place();
    lid.replaceChildren(...backdrop(at, sound));
    floor.src = narrow.matches ? cardTall : card;
    figure.load(art().guitar);
    duel.hidden = !canBattle(p.id);
    canvas.setAttribute('aria-label', `${p.artist} dessiné, qui joue avec vous`);
    fillTray();
    names.forEach((n, i) => { n.classList.toggle('sel', i === at); n.setAttribute('aria-current', i === at); });
    // The list scrolls inside itself: scrolling the page would move the book away.
    const rail = list.lastChild, n = names[at];
    rail.scrollTo({top: n.offsetTop - rail.clientHeight / 2, left: n.offsetLeft - rail.clientWidth / 2 + n.offsetWidth / 2, behavior: still.matches ? 'auto' : 'smooth'});
  }

  async function turnTo(i) {
    i = (i + pages.length) % pages.length;
    if (turning) { wanted = i; return; }
    if (i === at) return;
    turning = true;
    book.classList.remove('up');
    await wait(420);
    at = i;
    leaf.replaceChildren(...backdrop(at, soundOf(at)));
    leaf.hidden = false;
    if (!still.matches) await leaf.animate([{transform: 'rotateX(-92deg)'}, {transform: 'rotateX(0deg)'}], {duration: 750, easing: 'cubic-bezier(.45,0,.25,1)'}).finished;
    dress();
    leaf.hidden = true;
    book.classList.add('up');
    turning = false;
    if (wanted !== null) { const next = wanted; wanted = null; turnTo(next); }
  }

  // From the closed notebook to the open pages and back, through the half-open drawing.
  // `run` changes whenever the book is closed at once, so that a move under way gives up.
  let run = 0;
  const move = (e, frames, duration) => e.animate(frames, {duration, easing: 'cubic-bezier(.4,0,.25,1)', fill: 'both'}).finished.catch(() => {}); // cancelled when the book is closed at once
  const FLAT = {transform: 'none', opacity: 1}, lifted = {transform: 'scaleY(1.3)', opacity: 0}, low = {transform: 'scaleY(.55)', opacity: 0};
  const lidAt = angle => ({transform: `perspective(2200px) rotateX(${angle}deg)`});
  function rest() {
    for (const e of [shut, half, lid]) e.getAnimations().forEach(a => a.cancel());
    shut.hidden = half.hidden = true;
    view.classList.remove('moving');
    book.classList.remove('shell');
    turning = false;
    wanted = null;
  }
  function hold() {
    turning = true; // no page turns while the cover moves
    view.classList.add('moving');
    book.classList.add('shell');
  }

  async function open() {
    if (opened) return;
    opened = true;
    const mine = ++run, shown = pages.findIndex(p => p.id === app.current().page);
    at = Math.max(0, shown);
    root.classList.add('popped');
    view.hidden = false;
    book.classList.remove('up');
    book.classList.add('open');
    dress();
    scrollTo({top: 0});
    requestAnimationFrame(tick);
    if (!still.matches) {
      hold();
      shut.hidden = false;
      await wait(350); // long enough to see the closed notebook
      if (mine !== run) return;
      half.hidden = false;
      await Promise.all([move(shut, [FLAT, lifted], 340), move(half, [low, FLAT], 340)]);
      await wait(110);
      if (mine !== run) return;
      book.classList.remove('shell');
      await Promise.all([move(lid, [lidAt(-52), lidAt(0)], 560), move(half, [FLAT, {opacity: 0}], 260)]);
      if (mine !== run) return;
      rest();
    }
    book.classList.add('up');
  }
  async function fold() {
    if (!opened || turning) return;
    const mine = run;
    if (!still.matches) {
      book.classList.remove('up');
      hold();
      book.classList.remove('shell');
      await wait(380);
      if (mine !== run) return;
      half.hidden = false;
      await Promise.all([move(lid, [lidAt(0), lidAt(-52)], 420), move(half, [{opacity: 0}, {opacity: 0, offset: 0.6}, FLAT], 420)]);
      if (mine !== run) return;
      book.classList.add('shell');
      shut.hidden = false;
      await Promise.all([move(half, [FLAT, low], 320), move(shut, [lifted, FLAT], 320)]);
      await wait(350);
      if (mine !== run) return;
    }
    close();
  }
  function close() {
    opened = false;
    run++;
    rest();
    root.classList.remove('popped');
    view.hidden = true;
    book.classList.remove('up', 'open');
    closed.focus({preventScroll: true});
  }
  closed.onclick = open;
  narrow.addEventListener('change', () => opened && dress());
  addEventListener('keydown', e => {
    if (!opened || document.body.dataset.view !== 'carte' || postcard.opened || battle.opened || e.target.closest?.('input,select,textarea')) return;
    if (e.key === 'ArrowRight') turnTo(at + 1);
    else if (e.key === 'ArrowLeft') turnTo(at - 1);
    else if (e.key === 'Escape') fold();
  });
  let from = null;
  book.addEventListener('pointerdown', e => { from = e.clientX; });
  book.addEventListener('pointerup', e => { if (from !== null && Math.abs(e.clientX - from) > 60) turnTo(at + (e.clientX < from ? 1 : -1)); from = null; });

  // He plays when the guitar is heard, faster with faster notes; the little character trembles and notes fly out.
  const activity = createActivity();
  let step = 0, last = performance.now(), flying = 0;
  function tick(now) {
    if (!opened) return;
    if (document.body.hasAttribute('data-choose')) {
      activity.threshold = app.threshold();
      const {playing, fps, onset} = activity.feed(app.level(), now);
      step = playing ? step + Math.min(100, now - last) / 1000 * fps : 0;
      figure.draw(playing ? [1, 2, 3, 2][Math.floor(step) % 4] : 0);
      book.classList.toggle('playing', playing);
      plug.hidden = app.live();
      if (onset && !still.matches && now - flying > 140) {
        flying = now;
        const note = el('span', {textContent: '♪♫♩♬'[Math.floor(Math.random() * 4)]});
        note.style.cssText = `left:${38 + Math.random() * 26}%;top:${34 + Math.random() * 14}%;--x:${Math.random() * 24 - 9}cqw;--y:${-8 - Math.random() * 12}cqw;--r:${Math.random() * 60 - 30}deg`;
        notes.append(note);
        setTimeout(() => note.remove(), 1700);
      }
    }
    last = now;
    requestAnimationFrame(tick);
  }
  // The battle started from the guitarist's own page: it takes the whole screen, and leads back there.
  function fight(page, onClose) {
    root.classList.add('dueling');
    battle.open({page, art: app.art[page.id].guitar, from: 'sons', onClose: left => { root.classList.remove('dueling'); onClose(left); }});
  }
  return {open, close, fight, get opened() { return opened; }};
}
