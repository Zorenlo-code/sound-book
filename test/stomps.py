# Every added amp and pedal on a DI guitar: loads, level against the reference, and render speed (times real time).
import asyncio, pathlib, base64
from playwright.async_api import async_playwright
root = pathlib.Path(__file__).resolve().parent.parent
JS = '''async (b64) => {
  const bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
  const s = window.studio;
  const base = s.complete({id: 'x', name: 'x', gate: -90, reverb: {type: 'spring', mix: 0, on: false, decay: 1}});
  const render = async patch => {
    const ctx = new OfflineAudioContext(1, 48000 * 8, 48000);
    const engine = await s.createEngine(ctx);
    engine.noise({hum: false});
    const warnings = await engine.apply(s.complete({...base, ...patch}));
    const source = new AudioBufferSourceNode(ctx, {buffer: await ctx.decodeAudioData(bytes.slice().buffer)});
    source.connect(engine.input); engine.output.connect(ctx.destination); source.start();
    const t = performance.now();
    const d = (await ctx.startRendering()).getChannelData(0);
    const speed = 8000 / (performance.now() - t);
    let sum = 0, peak = 0, bad = 0; for (const v of d) { if (!Number.isFinite(v)) bad++; sum += v * v; peak = Math.max(peak, Math.abs(v)); }
    return {db: +(10 * Math.log10(sum / d.length + 1e-12)).toFixed(1), peak: +peak.toFixed(2), speed: +speed.toFixed(1), bad, warnings: warnings.join(' ')};
  };
  const rows = [];
  for (const a of s.amps) rows.push(['amp ' + a.id, await render({amp: a.id, cab: a.cab})]);
  const off = {active: null};
  for (const [id, n] of [['ts9', 2], ['od808', 1], ['sd1', 1], ['ds1', 2], ['klon', 2], ['hm2', 1]])
    for (let pos = 0; pos < n; pos++) rows.push([`box ${id} ${pos}`, await render({stomp: {active: id, [id]: {pos}}})]);
  for (const [label, patch] of [['rat', {rat: {on: true}}], ['face', {face: {on: true}}], ['vibe', {vibe: {on: true}}], ['octave', {octave: {on: true}}],
    ['auto', {auto: {on: true}}], ['tape', {tape: {on: true}}]]) rows.push([label, await render(patch)]);
  return rows;
}'''
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        page = await b.new_page()
        page.on('pageerror', lambda e: print('ERR', e))
        await page.goto((root / 'dist/Studio Guitare.html').as_uri())
        for row in await page.evaluate(JS, base64.b64encode(pathlib.Path('/tmp/di.wav').read_bytes()).decode()): print(row)
        await b.close()
asyncio.run(main())
