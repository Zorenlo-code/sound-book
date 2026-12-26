// Turning a notebook page: the pasted papers peel off and fall, the new ones are stuck down, then the knobs are set.
const PIECES = '#stage .module, #about, #notebook, #cover, #choose h1, #choose .card';
const shown = e => e.getClientRects().length > 0;
const pieces = () => [...document.querySelectorAll(PIECES)].filter(shown);
const still = matchMedia('(prefers-reduced-motion: reduce)');
let run = 0, running = false;
export const isTurning = () => running;

const tape = (piece, frames, options) => piece.animate(frames, {...options, pseudoElement: '::after'});

export async function turnPage(swap) {
  const mine = ++run;
  if (still.matches || ![...document.querySelectorAll('#page, #choose')].some(shown)) { running = false; swap(); return; }
  running = true;
  document.getAnimations().filter(a => a.id === 'turn').forEach(a => a.cancel());
  const tag = a => { a.id = 'turn'; return a; };

  const leaving = pieces().flatMap((piece, i) => {
    const side = i % 2 ? 1 : -1, delay = i * 45;
    return [
      tag(tape(piece, [{translate: '0 0', opacity: 1}, {translate: `${side * 14}px -30px`, opacity: 0}], {duration: 200, delay, fill: 'forwards'})),
      tag(piece.animate([
        {translate: '0 0', rotate: '0deg', scale: 1, opacity: 1},
        {translate: '0 -16px', rotate: `${side * 4}deg`, scale: 1.05, opacity: 1, offset: 0.3},
        {translate: `${side * 120}px ${innerHeight}px`, rotate: `${side * 32}deg`, scale: 0.92, opacity: 0},
      ], {duration: 520, delay, easing: 'cubic-bezier(.5,0,.8,.4)', fill: 'forwards'})),
    ];
  });
  await Promise.allSettled(leaving.map(a => a.finished));
  if (mine !== run) return; // another page was asked for meanwhile

  // The old sheet fades over the new one, so that the drawing does not change in one jump.
  const sheet = document.createElement('div');
  sheet.className = 'old-sheet';
  const {backgroundImage, backgroundSize, backgroundRepeat} = getComputedStyle(document.body);
  Object.assign(sheet.style, {backgroundImage, backgroundSize, backgroundRepeat});
  document.body.append(sheet);
  swap();
  leaving.forEach(a => a.cancel());
  sheet.animate([{opacity: 1}, {opacity: 0}], {duration: 450, fill: 'forwards'}).finished.then(() => sheet.remove(), () => sheet.remove());
  for (const drawing of document.querySelectorAll('#guitarist, #sidekick')) tag(drawing.animate([{opacity: 0}, {opacity: 1}], {duration: 500, fill: 'backwards'}));

  const arriving = pieces().flatMap((piece, i) => {
    const side = i % 2 ? 1 : -1, delay = 120 + i * 75;
    const paper = tag(piece.animate([
      {translate: `${side * 90}px -70vh`, rotate: `${side * 18}deg`, scale: 1.25, opacity: 0},
      {opacity: 1, offset: 0.3},
      {translate: '0 6px', rotate: `${-side * 1.5}deg`, scale: 0.97, offset: 0.78},
      {translate: '0 0', rotate: '0deg', scale: 1, opacity: 1},
    ], {duration: 560, delay, easing: 'cubic-bezier(.3,.6,.3,1)', fill: 'backwards'}));
    const stick = tag(tape(piece, [{opacity: 0, scale: 1.7, translate: '0 -18px'}, {opacity: 1, scale: 1, translate: '0 0'}],
      {duration: 180, delay: delay + 500, fill: 'backwards'}));
    // Each knob starts at its stop and is turned up to its setting.
    const knobs = [...piece.querySelectorAll('.knob-turn')].map((knob, k) => tag(knob.animate(
      [{transform: 'rotate(-135deg)'}, {transform: knob.style.transform}],
      {duration: 650, delay: delay + 520 + k * 70, easing: 'cubic-bezier(.35,1.35,.45,1)', fill: 'backwards'})));
    return [paper, stick, ...knobs];
  });
  await Promise.allSettled(arriving.map(a => a.finished));
  if (mine === run) running = false;
}
