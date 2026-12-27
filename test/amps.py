# Every amp: loads, level on the DI guitar, treble content (tells if a capture includes a cabinet), chain delay.
import asyncio, pathlib, base64
from playwright.async_api import async_playwright
root = pathlib.Path(__file__).resolve().parent.parent
JS = '''async (b64) => {
  const bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
  const base = window.studio.complete({id: 'x', name: 'x', gate: -90, reverb: {type: 'spring', mix: 0}});
  const render = async (preset, make, seconds) => {
    const ctx = new OfflineAudioContext(1, 48000 * seconds, 48000);
    const engine = await window.studio.createEngine(ctx);
    engine.noise({hum: false});
    const warnings = await engine.apply(preset);
    const source = new AudioBufferSourceNode(ctx, {buffer: await make(ctx)});
    source.connect(engine.input); engine.output.connect(ctx.destination); source.start(0.5);
    return [(await ctx.startRendering()).getChannelData(0), warnings];
  };
  const di = ctx => ctx.decodeAudioData(bytes.slice().buffer);
  const noise = ctx => { const b = ctx.createBuffer(1, 48000, 48000), d = b.getChannelData(0); let s = 1;
    for (let i = 0; i < d.length; i++) d[i] = ((s = s * 48271 % 2147483647) / 1073741823.5 - 1) * 0.1; return b; };
  const click = ctx => { const b = ctx.createBuffer(1, 4800, 48000); b.getChannelData(0)[0] = 0.5; return b; };
  const power = (d, hz) => { let re = 0, im = 0, p = 0;
    for (let at = 30000; at + 1024 < 70000; at += 1024) { re = im = 0; for (let i = 0; i < 1024; i++) { const w = 2 * Math.PI * hz * i / 48000; re += d[at + i] * Math.cos(w); im += d[at + i] * Math.sin(w); } p += re * re + im * im; } return p; };
  const rows = [];
  for (const id of window.studio.amps.map(a => a.id)) {
    const [d, w] = await render({...base, amp: id, cab: 'none'}, di, 8);
    const [n] = await render({...base, amp: id, cab: 'none'}, noise, 2);
    const band = f => f.reduce((s, hz) => s + power(n, hz), 0);
    const rms = 10 * Math.log10(d.reduce((s, v) => s + v * v, 0) / d.length + 1e-12);
    const treble = 10 * Math.log10(band([8000, 9500, 11000, 13000]) / band([700, 1000, 1500, 2000]));
    const [c] = await render({...base, amp: id, cab: window.studio.amps.find(a => a.id === id).cab}, click, 1);
    const peak = c.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
    rows.push([id, +rms.toFixed(1), +treble.toFixed(1), c.findIndex(v => Math.abs(v) > peak * 0.1) - 24000, w.join(' ')]);
  }
  return rows;
}'''
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        page = await b.new_page()
        page.on('pageerror', lambda e: print('ERR', e))
        await page.goto((root / 'dist/Studio Guitare.html').as_uri())
        print('amp, level dB (no cab), treble vs mid dB, delay samples, warnings')
        for row in await page.evaluate(JS, base64.b64encode(pathlib.Path('/tmp/di.wav').read_bytes()).decode()): print(row)
        await b.close()
asyncio.run(main())
