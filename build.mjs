import * as esbuild from 'esbuild';
import {readFileSync, writeFileSync, mkdirSync, copyFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import path from 'node:path';

const text = {
  name: 'text',
  setup(build) {
    build.onResolve({filter: /^(text|worklet):/}, a => {
      const [namespace, file] = a.path.split(':');
      return {path: path.resolve(a.resolveDir, file), namespace};
    });
    build.onLoad({filter: /.*/, namespace: 'text'}, a => ({contents: readFileSync(a.path, 'utf8'), loader: 'text'}));
    build.onLoad({filter: /.*/, namespace: 'worklet'}, async a => {
      const out = await esbuild.build({entryPoints: [a.path], bundle: true, format: 'iife', write: false});
      return {contents: out.outputFiles[0].text, loader: 'text'};
    });
  },
};
const out = await esbuild.build({
  entryPoints: ['src/ui/app.js'], bundle: true, jsx: 'automatic', define: {'process.env.NODE_ENV': '"production"'}, format: 'iife', write: false, minify: true, plugins: [text],
  loader: {'.nam': 'text', '.wav': 'binary', '.flac': 'binary', '.webp': 'dataurl', '.svg': 'dataurl', '.wasm': 'binary'}, logOverride: {'empty-import-meta': 'silent'}, charset: 'utf8',
});
const js = out.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const font = (family, weight, file, format) => `@font-face{font-family:'${family}';font-weight:${weight};src:url(data:font/${format};base64,${readFileSync(file).toString('base64')}) format('${format === 'ttf' ? 'truetype' : format}')}`;
const fonts = font('Manrope Variable', '200 900', 'node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2', 'woff2') + font('Caveat', 700, 'assets/carnet/caveat-bold.ttf', 'ttf');
const html = readFileSync('src/ui/index.html', 'utf8').replace('/*KIT*/', () => readFileSync('node_modules/@mantine/core/styles.css', 'utf8')).replace('/*FONTS*/', () => fonts).replace('/*APP*/', () => js)
  .replace('/*LOGO*/', () => 'data:image/webp;base64,' + readFileSync('assets/carnet/logo.webp').toString('base64'));
mkdirSync('dist', {recursive: true});
writeFileSync('dist/Studio Guitare.html', html);
console.log('dist/Studio Guitare.html', (html.length / 1e6).toFixed(1), 'Mo');

// The same app for a web address: installable on a PC or an Android phone, and usable without a connection once opened.
mkdirSync('dist/web', {recursive: true});
const web = html.replace('<title>', () => '<link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icon-192.png"><link rel="apple-touch-icon" href="apple-touch-icon.png"><title>')
  .replace('</body>', () => "<script>if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js')</script></body>");
if (!web.includes('manifest.webmanifest') || !web.includes("register('sw.js')")) throw new Error('web page: head or body not found');
writeFileSync('dist/web/index.html', web);
writeFileSync('dist/web/manifest.webmanifest', JSON.stringify({name: 'SoundBook', short_name: 'SoundBook', lang: 'fr',
  start_url: './', scope: './', display: 'standalone', background_color: '#4a3220', theme_color: '#ece5da',
  icons: [...[192, 512].map(s => ({src: `icon-${s}.png`, sizes: `${s}x${s}`, type: 'image/png', purpose: 'any'})),
    {src: 'icon-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable'}]}));
const ICONS = ['icon-192.png', 'icon-512.png', 'icon-maskable.png', 'apple-touch-icon.png'];
for (const f of ICONS) copyFileSync(`assets/web/${f}`, `dist/web/${f}`);
// Network first, so that a new version arrives; the kept copy answers when there is no connection.
const version = createHash('sha256').update(web).digest('hex').slice(0, 12);
writeFileSync('dist/web/sw.js', `const CACHE='carnet-${version}',FILES=['./','manifest.webmanifest','icon-192.png','icon-512.png','icon-maskable.png','apple-touch-icon.png'];
addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)));skipWaiting()});
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('carnet-')&&n!==CACHE).map(n=>caches.delete(n)))).then(()=>clients.claim())));
addEventListener('fetch',e=>{if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return;
e.respondWith(fetch(e.request).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match('./'))))});
`);
console.log('dist/web/ prête', version);
