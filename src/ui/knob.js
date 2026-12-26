// Rotary control: drag up/down, scroll, arrow keys; double-click returns to the start value.
const el = (tag, className, text) => Object.assign(document.createElement(tag), {className, textContent: text ?? ''});

export function knob({label, value, min, max, step, onChange, format}) {
  const root = el('div', 'knob'), dial = el('div', 'dial'), cap = el('div', 'cap'), readout = el('output', '');
  const initial = value;
  const show = () => {
    const ratio = (value - min) / (max - min);
    cap.style.transform = `rotate(${-135 + ratio * 270}deg)`;
    readout.textContent = format ? format(value) : (ratio * 10).toFixed(1).replace('.', ',');
    dial.setAttribute('aria-valuenow', value);
    dial.setAttribute('aria-valuetext', readout.textContent);
  };
  const set = v => {
    const next = Math.min(max, Math.max(min, Math.round(v / step) * step));
    if (next !== value) { value = +next.toFixed(4); show(); onChange(value); }
  };
  Object.assign(dial, {tabIndex: 0});
  for (const [k, v] of [['role', 'slider'], ['aria-label', label], ['aria-valuemin', min], ['aria-valuemax', max]]) dial.setAttribute(k, v);
  dial.onpointerdown = e => {
    e.preventDefault(); dial.focus(); dial.setPointerCapture(e.pointerId);
    let y = e.clientY, v = value;
    dial.onpointermove = m => { v = Math.min(max, Math.max(min, v + (y - m.clientY) / 180 * (max - min) * (m.shiftKey ? 0.25 : 1))); y = m.clientY; set(v); };
    dial.onpointerup = dial.onpointercancel = () => dial.onpointermove = null;
  };
  dial.addEventListener('wheel', e => { e.preventDefault(); set(value - Math.sign(e.deltaY) * Math.max(step, (max - min) / 50)); }, {passive: false});
  dial.onkeydown = e => {
    const d = {ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1}[e.key];
    if (d) { e.preventDefault(); set(value + d * Math.max(step, (max - min) / 40)); }
  };
  dial.ondblclick = () => set(initial);
  dial.append(cap);
  root.append(dial, el('span', '', label), readout);
  show();
  return root;
}
