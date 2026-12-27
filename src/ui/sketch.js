// The sound drawn in pencil on the guitarist only: notes on each attack, and one mark per effect that is on.
// Everything is clipped to his own corner of the page, so nothing covers a paper.
const INK = '#3c3a33', RED = '#b4523f';

export function createSketch({under, over, guitar, sound, shown}) {
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const back = under.getContext('2d'), front = over.getContext('2d');
  let notes = [], rings = [], echoes = [], lastRing = 0, lastEcho = 0, dirty = false;

  const size = canvas => {
    const k = Math.min(1.5, devicePixelRatio || 1), w = Math.round(innerWidth * k), h = Math.round(innerHeight * k);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    canvas.getContext('2d').setTransform(k, 0, 0, k, 0, 0);
  };
  // Where a canvas's drawing really sits, inside its box (object-fit: contain).
  const fitted = canvas => {
    const r = canvas.getBoundingClientRect(), k = Math.min(r.width / canvas.width, r.height / canvas.height);
    const w = canvas.width * k, h = canvas.height * k;
    return {x: r.x + (r.width - w) / 2, y: r.y + (r.height - h) / 2, w, h};
  };
  const wipe = () => {
    for (const g of [back, front]) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, g.canvas.width, g.canvas.height); g.restore(); }
  };
  const rest = () => { wipe(); notes = []; rings = []; echoes = []; guitar.style.translate = ''; dirty = false; };
  const stroke = (g, colour, width, alpha) => { g.strokeStyle = colour; g.fillStyle = colour; g.lineWidth = width; g.lineCap = 'round'; g.lineJoin = 'round'; g.globalAlpha = Math.max(0, alpha); };

  // A hand-drawn quaver, or a pair of them.
  function note(g, n, age) {
    const t = age / n.life, x = n.x + n.vx * age + Math.sin(age * 3 + n.phase) * 9, y = n.y + n.vy * age, s = n.size;
    g.save(); g.translate(x, y); g.rotate(Math.sin(age * 2 + n.phase) * 0.2);
    stroke(g, n.colour, Math.max(1.4, s * 0.11), Math.min(1, t * 8) * (1 - t * t));
    const head = hx => { g.beginPath(); g.ellipse(hx, 0, s * 0.3, s * 0.22, -0.4, 0, 7); g.fill(); g.beginPath(); g.moveTo(hx + s * 0.27, -s * 0.05); g.lineTo(hx + s * 0.31, -s); g.stroke(); };
    head(0);
    if (n.pair) { head(s * 0.75); g.beginPath(); g.moveTo(s * 0.31, -s); g.lineTo(s * 1.06, -s * 1.1); g.lineWidth *= 2; g.stroke(); }
    else { g.beginPath(); g.moveTo(s * 0.31, -s); g.quadraticCurveTo(s * 0.8, -s * 0.75, s * 0.62, -s * 0.35); g.stroke(); }
    g.restore();
  }
  function wobbly(g, x, y, r, seed) {
    g.beginPath();
    for (let i = 0; i <= 44; i++) {
      const a = i / 42 * Math.PI * 2 + seed, rr = r + Math.sin(a * 5 + seed * 7) * 2.5 + Math.sin(a * 11) * 1.2;
      g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.82);
    }
    g.stroke();
  }
  // His corner: his own box, stopped short of the hint above and of the first paper beside him.
  function corner() {
    const r = guitar.getBoundingClientRect();
    let left = r.x, top = r.y - r.height * 0.15, right = r.right + r.width * 0.15, bottom = Math.min(innerHeight, r.bottom + 6);
    // On a phone he stands in front of the papers, so they do not push his corner back.
    const papers = getComputedStyle(guitar).position === 'fixed' ? [] : document.querySelectorAll('#stage .module, #about, #notebook, #cover');
    for (const paper of papers) {
      const b = paper.getBoundingClientRect();
      if (b.bottom <= top || b.y >= bottom || b.right <= left || b.x >= right) continue;
      if (b.x > r.x + r.width / 2) right = Math.min(right, b.x - 3);
      else if (b.y < r.y + r.height / 2) top = Math.max(top, b.bottom + 2);
    }
    return {x: left, y: top, w: Math.max(0, right - left), h: Math.max(0, bottom - top)};
  }

  // Called every frame with what the input does.
  function draw({level, playing, onset, now}) {
    if (still.matches || !shown()) { if (dirty) rest(); return; }
    // Nothing to show: leave the sheets blank and cost nothing.
    if (!playing && !onset && !notes.length && !rings.length && !echoes.length) { if (dirty) rest(); return; }
    size(under); size(over); wipe(); dirty = true;
    const p = sound(), box = fitted(guitar), area = corner();
    for (const g of [back, front]) { g.save(); g.beginPath(); g.rect(area.x, area.y, area.w, area.h); g.clip(); }
    const loud = Math.min(1, level / 0.25);
    if (onset) {
      const n = loud > 0.55 ? 2 : 1;
      for (let i = 0; i < n; i++) notes.push({born: now, life: 1.5 + Math.random() * 0.6, x: box.x + box.w * 0.6, y: box.y + box.h * 0.38,
        vx: -35 + Math.random() * 55, vy: -(30 + Math.random() * 40), size: 11 + loud * 12, phase: Math.random() * 6,
        pair: Math.random() < 0.3, colour: Math.random() < 0.25 ? RED : INK});
      if (p.reverb.on && now - lastRing > 350) { lastRing = now; rings.push({born: now, life: Math.min(2.6, 0.5 + p.reverb.decay), x: box.x + box.w / 2, y: box.y + box.h * 0.55, seed: Math.random() * 6, strength: 0.3 + p.reverb.mix * 1.6}); }
      // The echo answers at the delay's own time, each repeat fainter and further.
      if (p.delay.on && now - lastEcho > p.delay.time * 0.9) {
        lastEcho = now;
        for (let k = 1; k <= 3; k++) echoes.push({at: now + k * p.delay.time, k, alpha: (0.16 + p.delay.mix) * (0.35 + p.delay.feedback) ** (k - 1)});
      }
    }
    notes = notes.filter(n => now - n.born < n.life * 1000).slice(-40);
    rings = rings.filter(r => now - r.born < r.life * 1000);
    echoes = echoes.filter(e => now - e.at < 320);
    for (const r of rings) {
      const t = (now - r.born) / (r.life * 1000);
      stroke(back, INK, 1.6, (1 - t) * Math.min(0.65, r.strength));
      wobbly(back, r.x, r.y, box.w * (0.18 + t * (0.2 + r.life * 0.08)), r.seed);
    }
    for (const e of echoes) {
      if (now < e.at) continue;
      // In front of him, pale and brief.
      front.globalAlpha = Math.min(0.34, e.alpha) * (1 - (now - e.at) / 320);
      front.drawImage(guitar, box.x + e.k * box.w * 0.08, box.y, box.w, box.h);
    }
    if (playing && p.mod.type !== 'off') {
      // Chorus: the drawing doubles and sways at the chorus's own rate.
      const sway = Math.sin(now / 1000 * p.mod.rate * Math.PI * 2);
      back.globalAlpha = 0.14 + (p.mod.mix ?? 0.4) * 0.45;
      for (const side of [-1, 1]) back.drawImage(guitar, box.x + side * (7 + sway * 5), box.y, box.w, box.h);
    }
    // Grit: the drawing trembles and gets scratched; less for an amp merely pushed.
    const grit = p.fuzz.on || p.drive.type !== 'off' ? 1 : p.inputDb >= 3 ? 0.5 : 0;
    if (playing && grit) {
      guitar.style.translate = `${(Math.random() - 0.5) * 3 * grit}px ${(Math.random() - 0.5) * 2.4 * grit}px`;
      stroke(front, INK, 2.2, 0.8);
      for (let i = 0; i < Math.round((7 + loud * 12) * grit); i++) {
        const a = Math.PI * (0.55 + Math.random() * 1.6), rx = box.w * 0.4, ry = box.h * 0.49;
        const x = box.x + box.w / 2 + Math.cos(a) * rx, y = box.y + box.h / 2 + Math.sin(a) * ry, len = 8 + Math.random() * 14;
        front.beginPath(); front.moveTo(x, y); front.lineTo(x + Math.cos(a) * len * 0.5 + 3, y + Math.sin(a) * len - 2); front.lineTo(x + Math.cos(a) * len + 1, y + Math.sin(a) * len * 0.6 + 4); front.stroke();
      }
    } else guitar.style.translate = '';
    for (const n of notes) if (now >= n.born) note(front, n, (now - n.born) / 1000);
    back.restore(); front.restore();
  }
  return {draw};
}
