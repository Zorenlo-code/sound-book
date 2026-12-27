// The front page: one torn paper per guitarist, who plays a solo while pointed at. A click opens that guitarist's sounds.
import knopfler from '../../assets/carnet/solo-mark-knopfler.webp';
import gilmour from '../../assets/carnet/solo-david-gilmour.webp';
import vai from '../../assets/carnet/solo-steve-vai.webp';
import knopflerStill from '../../assets/carnet/still-mark-knopfler.webp';
import gilmourStill from '../../assets/carnet/still-david-gilmour.webp';
import vaiStill from '../../assets/carnet/still-steve-vai.webp';
import slash from '../../assets/carnet/solo-slash.webp';
import slashStill from '../../assets/carnet/still-slash.webp';
import greenday from '../../assets/carnet/solo-greenday.webp';
import greendayStill from '../../assets/carnet/still-greenday.webp';
import cobain from '../../assets/carnet/solo-cobain.webp';
import cobainStill from '../../assets/carnet/still-cobain.webp';
import angus from '../../assets/carnet/solo-angus.webp';
import angusStill from '../../assets/carnet/still-angus.webp';
import srv from '../../assets/carnet/solo-srv.webp';
import srvStill from '../../assets/carnet/still-srv.webp';
import edge from '../../assets/carnet/solo-edge.webp';
import edgeStill from '../../assets/carnet/still-edge.webp';
import satriani from '../../assets/carnet/solo-satriani.webp';
import satrianiStill from '../../assets/carnet/still-satriani.webp';
import vanhalen from '../../assets/carnet/solo-vanhalen.webp';
import vanhalenStill from '../../assets/carnet/still-vanhalen.webp';
import hendrix from '../../assets/carnet/solo-hendrix.webp';
import hendrixStill from '../../assets/carnet/still-hendrix.webp';

import clapton from '../../assets/carnet/solo-clapton.webp';
import kravitz from '../../assets/carnet/solo-kravitz.webp';
import kravitzStill from '../../assets/carnet/still-kravitz.webp';
import offspring from '../../assets/carnet/solo-offspring.webp';
import offspringStill from '../../assets/carnet/still-offspring.webp';
import claptonStill from '../../assets/carnet/still-clapton.webp';

// Keyed by the notebook page id.
const SOLOS = {money: [knopfler, knopflerStill], gilmour: [gilmour, gilmourStill], vai: [vai, vaiStill], slash: [slash, slashStill], greenday: [greenday, greendayStill],
  cobain: [cobain, cobainStill], angus: [angus, angusStill], srv: [srv, srvStill], edge: [edge, edgeStill], satriani: [satriani, satrianiStill], vanhalen: [vanhalen, vanhalenStill], hendrix: [hendrix, hendrixStill], clapton: [clapton, claptonStill], offspring: [offspring, offspringStill], kravitz: [kravitz, kravitzStill]};
const el = (tag, props = {}, ...children) => { const e = Object.assign(document.createElement(tag), props); e.append(...children); return e; };

export function renderChooser(root, pages, onPick) {
  root.replaceChildren(el('h1', {textContent: 'Les sons'}), el('div', {className: 'cards'}, ...pages.map(p => {
    const [playing, still] = SOLOS[p.id];
    // The drawing rests until it is pointed at (or reached with the keyboard). Less motion asked for: it stays at rest.
    const drawing = el('img', {src: still, alt: '', draggable: false});
    const card = el('button', {type: 'button', className: 'card', onclick: () => onPick(p)},
      drawing, el('span', {className: 'tag'}, el('strong', {textContent: p.artist}), el('small', {textContent: p.title})));
    const play = on => { const src = on && !matchMedia('(prefers-reduced-motion: reduce)').matches ? playing : still; if (drawing.getAttribute('src') !== src) drawing.src = src; };
    card.onpointerenter = card.onfocus = () => play(true);
    card.onpointerleave = card.onpointercancel = card.onblur = () => play(false);
    card.dataset.pick = p.id;
    return card;
  })));
}
