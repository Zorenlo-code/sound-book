# Renders the user's recording through the app, without and with noise reduction.
import asyncio, pathlib, sys, base64
from playwright.async_api import async_playwright
root = pathlib.Path(__file__).resolve().parent.parent
JS = '''async ([b64, presetId, patch, noise]) => {
  const bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
  const ctx = new OfflineAudioContext(1, 470400, 44100);
  const engine = await window.studio.createEngine(ctx);
  engine.noise(noise);
  await engine.apply(window.studio.complete({...window.studio.presets.find(p => p.id === presetId), ...patch}));
  const source = new AudioBufferSourceNode(ctx, {buffer: await ctx.decodeAudioData(bytes.buffer)});
  source.connect(engine.input); engine.output.connect(ctx.destination); source.start();
  return Array.from((await ctx.startRendering()).getChannelData(0));
}'''
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        page = await b.new_page()
        page.on('pageerror', lambda e: print('ERR', e))
        await page.goto((root / 'dist/Studio Guitare.html').as_uri())
        wav = base64.b64encode(pathlib.Path(sys.argv[1]).read_bytes()).decode()
        import numpy as np
        from scipy.io import wavfile
        db = lambda s: round(float(20 * np.log10(np.sqrt((s ** 2).mean()) + 1e-9)), 1)
        dry = {'amp': 'none', 'cab': 'none', 'drive': {'type': 'off'}, 'reverb': {'type': 'spring', 'mix': 0}, 'volume': 0, 'inputDb': 0, 'comp': 0, 'eq': {'bass': 0, 'mid': 0, 'treble': 0}}
        for label, pid, patch in [('direct', 'money', dry), ('Money', 'money', {})]:
            for mode, noise in [('avant', {'hum': False, 'floorDb': None}), ('après', {'hum': True, 'floorDb': -32.3})]:
                y = np.array(await page.evaluate(JS, [wav, pid, patch, noise]), dtype='float32')
                print(label, mode, 'silence', db(y[22050:198450]), 'dB | jeu', db(y[220500:]), 'dB')
                if label == 'direct': wavfile.write(f'/tmp/{mode}.wav', 44100, (np.clip(y, -1, 1) * 32767).astype('int16'))
        a, c = wavfile.read('/tmp/avant.wav')[1], wavfile.read('/tmp/après.wav')[1]
        wavfile.write('/mnt/user-data/outputs/avant puis apres.wav', 44100, np.concatenate([a, np.zeros(44100, 'int16'), c]))
        await b.close()
asyncio.run(main())
