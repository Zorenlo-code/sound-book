// The drawn guitarist strums faster as the notes get faster. The little drawing of each page is part of its background.
import {createActivity} from '../core/activity.js';

const PLAYING = [1, 2, 3, 2];

// A canvas showing one pose of a sprite sheet at a time, standing on its bottom edge.
export function sprite(canvas) {
  const g = canvas.getContext('2d');
  let image = null, frames = [], shown = -1;
  const draw = i => {
    if (!image || (i === shown) || !frames[i]) return;
    const f = frames[i], k = Math.min(canvas.width / Math.max(...frames.map(r => r.w)), canvas.height / Math.max(...frames.map(r => r.h)));
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.drawImage(image, f.x, f.y, f.w, f.h, (canvas.width - f.w * k) / 2, canvas.height - f.h * k, f.w * k, f.h * k);
    shown = i; canvas.dataset.frame = i;
  };
  return {
    draw,
    load(source) {
      image = null; shown = -1; g.clearRect(0, 0, canvas.width, canvas.height);
      canvas.hidden = !source;
      if (!source) return;
      const next = new Image();
      this.source = source.url;
      next.onload = () => { if (this.source !== source.url) return; image = next; frames = source.frames; draw(0); };
      next.src = source.url;
    },
  };
}

// `watch` sees every frame.
export function createCharacters(guitarCanvas, readLevel, watch = () => {}) {
  const activity = createActivity();
  const guitar = sprite(guitarCanvas);
  let step = 0, last = performance.now();
  function tick(now) {
    const level = readLevel();
    const {playing, fps, onset} = activity.feed(level, now);
    // A phase that accumulates lets the speed change without jumps.
    step = playing ? step + Math.min(100, now - last) / 1000 * fps : 0;
    last = now;
    guitarCanvas.dataset.fps = fps.toFixed(1);
    guitar.draw(playing ? PLAYING[Math.floor(step) % PLAYING.length] : 0);
    watch({level, playing, onset, now});
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
  return {
    set threshold(v) { activity.threshold = v; },
    show(cast) { guitar.load(cast.guitar); },
  };
}
