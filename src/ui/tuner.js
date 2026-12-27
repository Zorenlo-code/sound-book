// The tuner page: it listens to the guitar before any effect and, unless asked otherwise, silences it meanwhile.
import {detectPitch, readPitch, noteName, TUNINGS} from '../core/tuner.js';
import dial from '../../assets/carnet/tune-dial.webp';
import needleRed from '../../assets/carnet/tune-needle-red.webp';
import needleGreen from '../../assets/carnet/tune-needle-green.webp';
import pivot from '../../assets/carnet/tune-pivot.webp';
import sheet from '../../assets/carnet/tune-sheet.webp';
import rougePick from '../../assets/carnet/tune-pick-rouge.webp';
import bleuPick from '../../assets/carnet/tune-pick-bleu.webp';
import jaunePick from '../../assets/carnet/tune-pick-jaune.webp';
import violetPick from '../../assets/carnet/tune-pick-violet.webp';
import orangePick from '../../assets/carnet/tune-pick-orange.webp';
import graphitePick from '../../assets/carnet/tune-pick-graphite.webp';
import vertPick from '../../assets/carnet/tune-pick-vert.webp';

const $ = id => document.getElementById(id);
const IN_TUNE = 2;   // cents
const SWEEP = 66.463 / 50;   // degrees of needle per cent on the drawn dial
const PICKS = [rougePick, bleuPick, jaunePick, violetPick, orangePick, graphitePick];   // lowest string first
const signed = c => c ? `${c > 0 ? '+' : '−'}${Math.abs(c)}¢` : '0¢';
const french = (midi, i) => noteName(midi).name + (i === 0 ? ' grave' : i === 5 ? ' aigu' : '');
const load = k => { try { return localStorage.getItem('sg.' + k); } catch { return null; } };
const save = (k, v) => { try { localStorage.setItem('sg.' + k, v); } catch { /* storage unavailable */ } };

// `guitar()` is the open input (or null); `quiet(on)` cuts the guitar from the amp.
export function createTuner({guitar, quiet, rate}) {
  let timer = null, recording = false, chosen = null, recent = [], heardAt = 0, buffer = null;
  const tuning = () => $('tuning').value;
  const open = () => document.body.dataset.view === 'accordeur';

  function strings() {
    $('strings').replaceChildren(...TUNINGS[tuning()].strings.map((midi, i) => {
      const {letter} = noteName(midi);
      const b = document.createElement('button');
      b.type = 'button'; b.dataset.string = i;
      b.setAttribute('aria-pressed', chosen === i);
      b.innerHTML = `<span class="pick"><img src="${PICKS[i]}" alt=""><img class="good" src="${vertPick}" alt="">${letter}</span><small>${french(midi, i)}</small>`;
      b.onclick = () => { chosen = chosen === i ? null : i; recent = []; strings(); rest(); };
      return b;
    }));
  }
  function rest() {
    $('tuner').dataset.state = 'idle';
    $('tune-note').textContent = '—';
    $('needle').style.rotate = '0deg';
    $('tune-advice').textContent = guitar() ? 'Joue une corde…' : 'Branchez d’abord la guitare';
    $('tune-cents').textContent = '—';
    $('tune-hz').textContent = '— Hz';
    for (const b of $('strings').children) b.classList.remove('heard');
    $('tune-plug').hidden = !!guitar();
  }
  function show(hz) {
    const r = readPitch(hz, tuning(), chosen), c = Math.round(r.cents);
    const state = Math.abs(r.cents) <= IN_TUNE ? 'good' : r.cents < 0 ? 'low' : 'high';
    $('tuner').dataset.state = state;
    const midi = TUNINGS[tuning()].strings[r.string];
    $('tune-note').replaceChildren(r.letter, Object.assign(document.createElement('small'), {textContent: Math.floor(midi / 12) - 1}));
    $('needle').style.rotate = Math.max(-50, Math.min(50, r.cents)) * SWEEP + 'deg';
    // With a chosen string, more than a semitone away means another string is being played.
    $('tune-advice').textContent = state === 'good' ? 'Bien accordée !' : chosen !== null && Math.abs(r.cents) > 100 ? `Joue la corde ${french(midi, r.string)}` : state === 'low' ? 'Un peu plus tendue !' : 'Un peu moins tendue !';
    $('tune-cents').textContent = signed(c);
    $('tune-hz').textContent = `${hz.toFixed(2).replace('.', ',')} Hz`;
    $('tune-plug').hidden = true;
    for (const b of $('strings').children) b.classList.toggle('heard', Number(b.dataset.string) === r.string);
  }
  function listen() {
    const live = guitar();
    if (!live) return rest();
    if ($('tune-advice').textContent === 'Branchez d’abord la guitare') rest();
    buffer ??= new Float32Array(live.pitch.fftSize);
    live.pitch.getFloatTimeDomainData(buffer);
    const hz = detectPitch(buffer, rate());
    const now = performance.now();
    if (hz) {
      // A jump of more than a semitone is a new note; otherwise the middle of the last readings steadies the needle.
      if (recent.length && Math.abs(Math.log2(hz / recent.at(-1))) > 1 / 12) recent = [];
      recent = [...recent.slice(-4), hz];
      heardAt = now;
      show([...recent].sort((a, b) => a - b)[recent.length >> 1]);
    } else if (heardAt && now - heardAt > 2000) { heardAt = 0; recent = []; rest(); }
  }
  function update() {
    // Never while a loop is being recorded: it would record silence.
    quiet(open() && $('tune-mute').checked && !recording);
    if (open() && !timer) { rest(); timer = setInterval(listen, 70); }
    else if (!open() && timer) { clearInterval(timer); timer = null; recent = []; heardAt = 0; }
  }

  $('tuner').style.setProperty('--sheet', `url(${sheet})`);
  for (const [id, url] of Object.entries({'dial-face': dial, 'needle-red': needleRed, 'needle-green': needleGreen, 'dial-pivot': pivot})) $(id).src = url;
  $('tuning').append(...Object.entries(TUNINGS).map(([value, t]) => Object.assign(document.createElement('option'), {value, textContent: t.label})));
  $('tuning').value = Object.hasOwn(TUNINGS, load('tuning')) ? load('tuning') : 'standard';
  $('tuning').onchange = () => { save('tuning', tuning()); chosen = null; recent = []; strings(); rest(); };
  $('tune-mute').onchange = update;
  $('tune-plug').onclick = () => $('start').click();
  strings(); rest();
  new MutationObserver(update).observe(document.body, {attributes: true, attributeFilter: ['data-view']});
  addEventListener('sg:status', e => { if (e.detail.recording !== recording) { recording = e.detail.recording; update(); } });
  return {update};
}
