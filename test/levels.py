# Renders a DI guitar through every preset offline and prints level (dBFS).
import asyncio, pathlib, sys, base64, json
from playwright.async_api import async_playwright
root = pathlib.Path(__file__).resolve().parent.parent
JS = '''async ([b64, variants]) => {
  const bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
  const out = [];
  for (const [label, id, patch] of variants) {
    const ctx = new OfflineAudioContext(1, 48000 * 8, 48000);
    const engine = await window.studio.createEngine(ctx);
    const preset = {...window.studio.presets.find(p => p.id === id), ...patch};
    const warnings = await engine.apply(preset);
    const source = new AudioBufferSourceNode(ctx, {buffer: await ctx.decodeAudioData(bytes.slice().buffer)});
    source.connect(engine.input); engine.output.connect(ctx.destination); source.start();
    const d = (await ctx.startRendering()).getChannelData(0);
    let sum = 0, peak = 0; for (const v of d) { sum += v * v; peak = Math.max(peak, Math.abs(v)); }
    out.push([label, +(10 * Math.log10(sum / d.length + 1e-12)).toFixed(1), +peak.toFixed(3), warnings.join(' ')]);
  }
  return out;
}'''
async def main(variants):
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        page = await b.new_page()
        page.on('pageerror', lambda e: print('ERR', e))
        await page.goto((root / 'dist/Studio Guitare.html').as_uri())
        di = base64.b64encode(pathlib.Path('/tmp/di.wav').read_bytes()).decode()
        for row in await page.evaluate(JS, [di, variants]): print(row)
        await b.close()
ids = ['money', 'wall', 'love', 'door-solo', 'cob-verse', 'cob-chorus', 'cob-come', 'angus-bib', 'angus-highway', 'srv-pride', 'srv-flood', 'edge-streets', 'satch-surf', 'satch-clean', 'evh-eruption', 'evh-love', 'jimi-haze', 'jimi-machine', 'gd-basket', 'gd-idiot', 'gd-boulevard', 'ec-woman', 'ec-beano', 'ec-layla', 'off-play', 'off-esteem', 'off-far', 'lk-way', 'lk-fly', 'lk-american', 'th-theme', 'th-riff', 'th-tap', 'san-magic', 'san-europa', 'san-smooth', 'bm-rhapsody', 'bm-tie', 'bm-brighton', 'nb-funk', 'nb-dance', 'nb-words']
off = {'type':'off','rate':1,'depth':0.5}
asyncio.run(main(json.loads(sys.argv[1]) if len(sys.argv) > 1 else [[i, i, {}] for i in ids]))
