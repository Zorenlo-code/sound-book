// The front page: one torn paper per guitarist, who plays a solo while pointed at. A click opens that guitarist's sounds.
import knopfler from '../../assets/carnet/solo-mark-knopfler.webp';
import gilmour from '../../assets/carnet/solo-david-gilmour.webp';
import vai from '../../assets/carnet/solo-steve-vai.webp';
import knopflerStill from '../../assets/carnet/still-mark-knopfler.webp';
import gilmourStill from '../../assets/carnet/still-david-gilmour.webp';
import vaiStill from '../../assets/carnet/still-steve-vai.webp';
import slash from '../../assets/carnet/solo-slash.webp';
import slashStill from '../../assets/carnet/still-slash.webp';

// Keyed by the notebook page id.
const SOLOS = {money: [knopfler, knopflerStill], gilmour: [gilmour, gilmourStill], vai: [vai, vaiStill], slash: [slash, slashStill]};
const el = (tag, props = {}, ...children) => { const e = Object.assign(document.createElement(tag), props); e.append(...children); return e; };

export function renderChooser(root, pages, onPick) {
  root.replaceChildren(el('h1', {textContent: 'Les sons'}), el('div', {className: 'cards'}, ...pages.filter(p => SOLOS[p.id]).map(p => {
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
