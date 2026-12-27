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
import nuno from '../../assets/carnet/solo-nuno.webp';
import may from '../../assets/carnet/solo-may.webp';
import santana from '../../assets/carnet/solo-santana.webp';
import kravitzStill from '../../assets/carnet/still-kravitz.webp';
import nunoStill from '../../assets/carnet/still-nuno.webp';
import mayStill from '../../assets/carnet/still-may.webp';
import santanaStill from '../../assets/carnet/still-santana.webp';
import henson from '../../assets/carnet/solo-henson.webp';
import hensonStill from '../../assets/carnet/still-henson.webp';
import offspring from '../../assets/carnet/solo-offspring.webp';
import offspringStill from '../../assets/carnet/still-offspring.webp';
import claptonStill from '../../assets/carnet/still-clapton.webp';

import moneyTag from '../../assets/carnet/tag-money.webp';
import gilmourTag from '../../assets/carnet/tag-gilmour.webp';
import vaiTag from '../../assets/carnet/tag-vai.webp';
import slashTag from '../../assets/carnet/tag-slash.webp';
import greendayTag from '../../assets/carnet/tag-greenday.webp';
import cobainTag from '../../assets/carnet/tag-cobain.webp';
import angusTag from '../../assets/carnet/tag-angus.webp';
import srvTag from '../../assets/carnet/tag-srv.webp';
import edgeTag from '../../assets/carnet/tag-edge.webp';
import satrianiTag from '../../assets/carnet/tag-satriani.webp';
import vanhalenTag from '../../assets/carnet/tag-vanhalen.webp';
import hendrixTag from '../../assets/carnet/tag-hendrix.webp';
import claptonTag from '../../assets/carnet/tag-clapton.webp';
import offspringTag from '../../assets/carnet/tag-offspring.webp';
import kravitzTag from '../../assets/carnet/tag-kravitz.webp';
import nunoTag from '../../assets/carnet/tag-nuno.webp';
import mayTag from '../../assets/carnet/tag-may.webp';
import santanaTag from '../../assets/carnet/tag-santana.webp';
import hensonTag from '../../assets/carnet/tag-henson.webp';
// The torn cardboard of each name, in its own colour (drawn by tools/make_tags.py).
const TAGS = {money: moneyTag, gilmour: gilmourTag, vai: vaiTag, slash: slashTag, greenday: greendayTag, cobain: cobainTag, angus: angusTag, srv: srvTag, edge: edgeTag, satriani: satrianiTag, vanhalen: vanhalenTag, hendrix: hendrixTag, clapton: claptonTag, offspring: offspringTag, kravitz: kravitzTag, henson: hensonTag, santana: santanaTag, may: mayTag, nuno: nunoTag};
// Keyed by the notebook page id.
const SOLOS = {money: [knopfler, knopflerStill], gilmour: [gilmour, gilmourStill], vai: [vai, vaiStill], slash: [slash, slashStill], greenday: [greenday, greendayStill],
  cobain: [cobain, cobainStill], angus: [angus, angusStill], srv: [srv, srvStill], edge: [edge, edgeStill], satriani: [satriani, satrianiStill], vanhalen: [vanhalen, vanhalenStill], hendrix: [hendrix, hendrixStill], clapton: [clapton, claptonStill], offspring: [offspring, offspringStill], kravitz: [kravitz, kravitzStill], henson: [henson, hensonStill], santana: [santana, santanaStill], may: [may, mayStill], nuno: [nuno, nunoStill]};
const el = (tag, props = {}, ...children) => { const e = Object.assign(document.createElement(tag), props); e.append(...children); return e; };

// the colour of each cardboard label (as in tools/make_tags.py): it washes over the sheet when pointed at
const TINTS = {money: '#e9c46c', gilmour: '#a0bece', vai: '#baa8cd', slash: '#da9280', greenday: '#accc84', cobain: '#c4bca0', angus: '#e8a096', srv: '#deb07a', edge: '#92c2ba', satriani: '#b2bce0', vanhalen: '#f0ac70', hendrix: '#d6a0be', clapton: '#cab08a', offspring: '#eed082', kravitz: '#beccb4', henson: '#d6d48a', santana: '#e29660', may: '#ce96a4', nuno: '#96bea0'};
export function renderChooser(root, pages, onPick) {
  root.replaceChildren(el('h1', {textContent: 'Les sons'}), el('div', {className: 'cards'}, ...pages.map(p => {
    const [playing, still] = SOLOS[p.id];
    // The drawing rests until it is pointed at (or reached with the keyboard). Less motion asked for: it stays at rest.
    const drawing = el('img', {src: still, alt: '', draggable: false});
    const tag = el('span', {className: 'tag'}, el('strong', {textContent: p.artist}), el('small', {textContent: p.title}));
    tag.style.setProperty('--tag', `url(${TAGS[p.id]})`);
    const sheet = el('span', {className: 'sheet'}, drawing);
    sheet.style.setProperty('--tint', TINTS[p.id]);
    sheet.style.setProperty('--sheet', `url(${still})`); // the wash follows the torn outline of the sheet
    const card = el('button', {type: 'button', className: 'card', onclick: () => onPick(p)}, sheet, tag);
    const play = on => { const src = on && !matchMedia('(prefers-reduced-motion: reduce)').matches ? playing : still; if (drawing.getAttribute('src') !== src) drawing.src = src; };
    card.onpointerenter = card.onfocus = () => play(true);
    card.onpointerleave = card.onpointercancel = card.onblur = () => play(false);
    card.dataset.pick = p.id;
    return card;
  })));
}
