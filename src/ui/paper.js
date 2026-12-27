// The paper controls: dial, cap and pointer drawings stacked, with a hidden range input on top.
import scale from '../../assets/carnet/scale-270.webp';
import pointer from '../../assets/carnet/pointer.webp';
import amber from '../../assets/carnet/cap-amber.webp';
import blue from '../../assets/carnet/cap-blue.webp';
import green from '../../assets/carnet/cap-green.webp';
import ivory from '../../assets/carnet/cap-ivory.webp';
import pink from '../../assets/carnet/cap-pink.webp';
import yellow from '../../assets/carnet/cap-yellow.webp';
import footUp from '../../assets/carnet/foot-up.svg';
import footDown from '../../assets/carnet/foot-down.svg';
import ledOn from '../../assets/carnet/led-on.svg';
import ledOff from '../../assets/carnet/led-off.svg';

const CAPS = {amber, blue, green, ivory, pink, yellow};
const el = (tag, props = {}, ...children) => { const e = Object.assign(document.createElement(tag), props); e.append(...children); return e; };
const img = src => el('img', {src, alt: '', draggable: false});
const format = (v, unit) => new Intl.NumberFormat('fr-FR', {maximumFractionDigits: 1}).format(v) + (unit ? ' ' + unit : '');

function knob(module, k, preset, original, enabled, onChange) {
  const id = `${module.id}-${k.id}`;
  const turn = el('div', {className: 'knob-turn'}, img(CAPS[module.colour]), img(pointer));
  const input = el('input', {id, type: 'range', min: k.min, max: k.max, step: k.step, value: k.read(preset), disabled: !enabled});
  input.setAttribute('aria-label', `${module.title} – ${k.label}`);
  const output = el('output', {htmlFor: id});
  const paint = () => {
    const v = Number(input.value);
    turn.style.transform = `rotate(${-135 + (v - k.min) / (k.max - k.min) * 270}deg)`;
    output.textContent = format(v, k.unit);
    input.setAttribute('aria-valuetext', output.textContent);
  };
  const set = v => {
    const before = input.value;
    input.value = v;
    if (input.value === before) return;
    k.write(preset, Number(input.value)); paint(); onChange();
  };
  input.oninput = () => { k.write(preset, Number(input.value)); paint(); onChange(); };
  // Drag up or right to raise, Shift for fine steps.
  input.onpointerdown = e => {
    if (input.disabled || e.button !== 0) return;
    e.preventDefault(); input.focus(); input.setPointerCapture(e.pointerId);
    let x = e.clientX, y = e.clientY, v = Number(input.value);
    input.onpointermove = m => {
      v = Math.min(k.max, Math.max(k.min, v + ((y - m.clientY) + (m.clientX - x) * 0.5) * (k.max - k.min) / (m.shiftKey ? 800 : 180)));
      x = m.clientX; y = m.clientY; set(v);
    };
    input.onpointerup = input.onpointercancel = input.onlostpointercapture = () => input.onpointermove = null;
  };
  input.addEventListener('wheel', e => {
    if (input.disabled) return;
    e.preventDefault(); set(Number(input.value) - Math.sign(e.deltaY) * Math.max(k.step, (k.max - k.min) / 50));
  }, {passive: false});
  input.ondblclick = () => set(k.read(original));
  paint();
  return el('div', {className: 'knob'}, el('label', {htmlFor: id, textContent: k.label}),
    el('div', {className: 'knob-control'}, img(scale), turn, input), output);
}

function footswitch(m, on, preset, onToggle) {
  const foot = el('button', {className: 'foot', type: 'button', title: (on ? 'Couper ' : 'Activer ') + m.title, onclick: () => { m.toggle(preset); onToggle(); }}, img(on ? footDown : footUp));
  foot.setAttribute('role', 'switch'); foot.setAttribute('aria-checked', String(on)); foot.setAttribute('aria-label', 'Activer ou couper ' + m.title);
  return foot;
}
const lamp = on => Object.assign(img(on ? ledOn : ledOff), {className: 'led'});

// The cardboard of each effect on a guitarist's page, and the cap that goes with it, as on the pedalboard.
const CARDS = {wah: ['rose', 'pink'], fuzz: ['olive', 'yellow'], overdrive: ['moutarde', 'amber'], chorus: ['bleu', 'blue'],
  modulation: ['bleu', 'blue'], delay: ['vert', 'green'], reverb: ['kraft', 'ivory'], compressor: ['rose', 'pink'], gate: ['olive', 'yellow']};

// A pedal: lamp, dials, its name on a strip of tape and a footswitch, on a torn cardboard sheet.
function pedal(m, on, {preset, original, extra, onChange, onToggle}) {
  const parts = [lamp(on), el('div', {className: 'knobs'}, ...m.knobs.map(k => knob(m, k, preset, original, on, onChange))),
    extra ?? '', el('h3', {textContent: m.title})];
  if (m.toggle) parts.push(footswitch(m, on, preset, onToggle));
  const section = el('section', {className: `pedal ${m.card}` + (on ? ' on' : ' is-off')}, ...parts);
  section.dataset.module = m.id;
  return section;
}

// `notes` and `extras` let the app add text or menus to a module.
export function renderModules(root, {modules, preset, original, notes = {}, extras = {}, onChange, onToggle}) {
  root.replaceChildren(...modules.map(m => {
    const on = m.on(preset);
    const head = el('div', {className: 'module-head'}, el('h2', {textContent: m.title}));
    if (m.card) return pedal(m, on, {preset, original, extra: extras[m.id], onChange, onToggle});
    // An effect that can be cut is a cardboard pedal; what is always on (the amp) stays a sheet of paper.
    const [card, colour] = m.toggle ? CARDS[m.id] ?? [m.stageCard, m.colour] : [];
    const shown = card ? {...m, colour: m.id === 'compressor' && modules.some(x => x.id === 'wah') ? 'yellow' : colour} : m;
    const note = extras[m.id] ?? el('p', {className: 'note', textContent: notes[m.id] ?? m.note});
    const knobs = el('div', {className: 'knobs'}, ...m.knobs.map(k => knob(shown, k, preset, original, on, onChange)));
    if (card) head.prepend(lamp(on));
    const tone = m.id === 'compressor' && shown.colour === 'yellow' ? 'olive' : card;
    const section = el('section', {className: `module ${m.id} ` + (card ? `stomp ${tone}` : 'paper') + (on ? '' : ' is-off')},
      head, note, knobs, ...(card ? [footswitch(m, on, preset, onToggle)] : []));
    section.dataset.module = m.id;
    return section;
  }));
}
