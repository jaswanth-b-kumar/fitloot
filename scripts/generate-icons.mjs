// Renders the app icons, splash and Play Store art from one SVG: `node scripts/generate-icons.mjs`.
// Uses headless Chrome (set CHROME to its path if it isn't in the default Windows location).
import { Buffer } from 'node:buffer';
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const CHROME = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const root = resolve(import.meta.dirname, '..');
const fonts = join(root, 'node_modules/@expo-google-fonts');

// Brand: Frost blue → mint, graphite steel. Mid-tone tile so it reads on light and dark wallpapers.
const defs = `
  <linearGradient id="tile" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#1F7BE0"/><stop offset="0.55" stop-color="#1A9FD0"/><stop offset="1" stop-color="#2FE3AE"/>
  </linearGradient>
  <radialGradient id="tileLight" cx="0.3" cy="0.15" r="0.8">
    <stop offset="0" stop-color="#fff" stop-opacity="0.35"/><stop offset="0.6" stop-color="#fff" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="steel" cx="0.36" cy="0.3" r="0.78" fx="0.32" fy="0.24">
    <stop offset="0" stop-color="#7C88A6"/><stop offset="0.35" stop-color="#3B4460"/>
    <stop offset="0.8" stop-color="#171C2C"/><stop offset="1" stop-color="#0B0E18"/>
  </radialGradient>
  <radialGradient id="rim" cx="0.42" cy="0.38" r="0.66">
    <stop offset="0.84" stop-color="#3DE6B8" stop-opacity="0"/><stop offset="0.97" stop-color="#3DE6B8" stop-opacity="0.6"/>
    <stop offset="1" stop-color="#3DE6B8" stop-opacity="0.2"/>
  </radialGradient>
  <linearGradient id="handle" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#8A96B3"/><stop offset="0.45" stop-color="#3B4460"/><stop offset="1" stop-color="#141826"/>
  </linearGradient>
  <linearGradient id="ring" x1="0" y1="1" x2="1" y2="0">
    <stop offset="0" stop-color="#5EA3FF"/><stop offset="1" stop-color="#3DE6B8"/>
  </linearGradient>
  <filter id="blur6" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6"/></filter>
  <filter id="blur18" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="18"/></filter>
  <filter id="blur30" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="30"/></filter>
  <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
    <feGaussianBlur stdDeviation="10" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
  </filter>
  <clipPath id="bodyClip"><ellipse cx="512" cy="590" rx="250" ry="240"/></clipPath>
  <clipPath id="base"><rect width="1024" height="808"/></clipPath>`;

// A 3D kettlebell centred in a 1024 box. `flat` gives the single-colour silhouette for themed icons.
function bell({ flat = false } = {}) {
  const handlePath = 'M 352 470 C 312 400, 300 262, 410 252 L 614 252 C 724 262, 712 400, 672 470';
  if (flat)
    return `<mask id="ringCut"><rect x="0" y="0" width="1024" height="1024" fill="#fff"/>
      <circle cx="512" cy="610" r="138" fill="none" stroke="#000" stroke-width="40"/>
      <path d="M 492 572 L 492 648 L 556 610 Z" fill="#000" stroke="#000" stroke-width="14" stroke-linejoin="round"/></mask>
    <g mask="url(#ringCut)">
      <path d="${handlePath}" fill="none" stroke="#fff" stroke-width="78" stroke-linecap="round"/>
      <ellipse cx="512" cy="590" rx="250" ry="240" fill="#fff" clip-path="url(#base)"/>
    </g>`;
  const R = 138;
  const C = 2 * Math.PI * R;
  return `
    <ellipse cx="520" cy="822" rx="240" ry="34" fill="#061024" opacity="0.45" filter="url(#blur18)"/>
    <path d="${handlePath}" fill="none" stroke="url(#handle)" stroke-width="78" stroke-linecap="round"/>
    <path d="M 326 410 C 306 350, 318 282, 410 276 L 600 276" fill="none" stroke="#fff" stroke-opacity="0.5" stroke-width="12" stroke-linecap="round" filter="url(#blur6)" transform="translate(0 -18)"/>
    <g clip-path="url(#base)"><ellipse cx="512" cy="590" rx="250" ry="240" fill="url(#steel)"/>
    <ellipse cx="512" cy="590" rx="250" ry="240" fill="url(#rim)"/></g>
    <g clip-path="url(#bodyClip)">
      <ellipse cx="420" cy="455" rx="120" ry="70" fill="#fff" opacity="0.28" transform="rotate(-32 420 455)" filter="url(#blur18)"/>
      <ellipse cx="405" cy="445" rx="38" ry="20" fill="#fff" opacity="0.85" transform="rotate(-32 405 445)" filter="url(#blur6)"/>
    </g>
    <circle cx="512" cy="612" r="${R}" fill="#0B0E18" opacity="0.35" filter="url(#blur6)"/>
    <circle cx="512" cy="610" r="${R}" fill="none" stroke="#fff" stroke-opacity="0.1" stroke-width="40"/>
    <circle cx="512" cy="610" r="${R}" fill="none" stroke="url(#ring)" stroke-width="40" stroke-linecap="round"
      stroke-dasharray="${C * 0.72} ${C}" transform="rotate(-90 512 610)" filter="url(#glow)"/>
    <circle cx="512" cy="610" r="${R}" fill="none" stroke="#fff" stroke-opacity="0.35" stroke-width="8" stroke-linecap="round"
      stroke-dasharray="${C * 0.72} ${C}" transform="rotate(-90 512 610) translate(-6 -6)" filter="url(#blur6)"/>
    <path d="M 492 572 L 492 648 L 556 610 Z" fill="#ECEFF6" stroke="#ECEFF6" stroke-width="14" stroke-linejoin="round"/>`;
}

const tile = (radius = 0) => `
  <rect width="1024" height="1024" rx="${radius}" fill="url(#tile)"/>
  <rect width="1024" height="1024" rx="${radius}" fill="url(#tileLight)"/>`;

// scale shrinks the bell about the centre (adaptive icons must keep artwork in the middle 66%).
const svg = (w, h, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs>${defs}</defs>${body}</svg>`;
const centred = (scale, inner) =>
  `<g transform="translate(512 512) scale(${scale}) translate(-512 -540)">${inner}</g>`;

const square = (inner) => svg(1024, 1024, inner);

const feature = svg(
  1024,
  500,
  `<rect width="1024" height="500" fill="url(#tile)"/><rect width="1024" height="500" fill="url(#tileLight)"/>
   <g transform="translate(600 -30) scale(0.48)">${bell()}</g>
   <text x="72" y="235" font-family="Barlow" font-weight="700" font-size="132" fill="#fff">FitLoot</text>
   <text x="76" y="300" font-family="Inter Tight" font-weight="600" font-size="34" fill="#fff" fill-opacity="0.92">Build it. Press start. Lift.</text>
   <text x="76" y="352" font-family="Inter Tight" font-weight="500" font-size="24" fill="#fff" fill-opacity="0.75">HIIT · Tabata · Strength sets · Excel import</text>`,
);

const outputs = [
  // [file, width, height, svg]
  ['assets/images/icon.png', 1024, 1024, square(tile() + centred(0.98, bell()))],
  ['assets/images/favicon.png', 48, 48, square(tile(224) + centred(0.98, bell()))],
  ['assets/images/android-icon-background.png', 1024, 1024, square(tile())],
  ['assets/images/android-icon-foreground.png', 1024, 1024, square(centred(0.7, bell()))],
  [
    'assets/images/android-icon-monochrome.png',
    1024,
    1024,
    square(centred(0.7, bell({ flat: true }))),
  ],
  ['assets/images/splash-icon.png', 512, 512, square(tile(224) + centred(0.98, bell()))],
  ['docs/play-store/icon-512.png', 512, 512, square(tile() + centred(0.98, bell()))],
  ['docs/play-store/feature-graphic.png', 1024, 500, feature],
];

// Drive Chrome over the DevTools protocol: `--screenshot` crops to a viewport smaller than the window
// and can't keep transparency reliably, while captureScreenshot with a clip is exact.
const work = mkdtempSync(join(tmpdir(), 'fitloot-icons-'));
const chrome = spawn(CHROME, [
  '--headless=new',
  '--disable-gpu',
  '--hide-scrollbars',
  '--remote-debugging-port=0',
  `--user-data-dir=${join(work, 'profile')}`,
  'about:blank',
]);
const port = await new Promise((done, fail) => {
  let log = '';
  chrome.stderr.on('data', (chunk) => {
    log += chunk;
    const match = /DevTools listening on ws:\/\/[^:]+:(\d+)\//.exec(log);
    if (match) done(match[1]);
  });
  chrome.on('exit', () => fail(new Error(`Chrome exited before DevTools started:\n${log}`)));
});
const [target] = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).filter(
  (t) => t.type === 'page',
);
const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((done) => socket.addEventListener('open', done, { once: true }));
let nextId = 0;
const pending = new Map();
const events = new Map();
socket.addEventListener('message', ({ data }) => {
  const msg = JSON.parse(data);
  if (msg.id) pending.get(msg.id)?.(msg);
  else events.get(msg.method)?.();
});
const send = (method, params = {}) =>
  new Promise((done, fail) => {
    const id = ++nextId;
    pending.set(id, (msg) => (msg.error ? fail(new Error(msg.error.message)) : done(msg.result)));
    socket.send(JSON.stringify({ id, method, params }));
  });

await send('Page.enable');
await send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
const fontFace = (family, file) =>
  `@font-face{font-family:'${family}';src:url('${pathToFileURL(join(fonts, file))}')}`;
for (const [file, w, h, markup] of outputs) {
  const page = join(work, `${outputs.findIndex((o) => o[0] === file)}.html`);
  writeFileSync(
    page,
    `<!doctype html><style>${fontFace('Barlow', 'barlow-condensed/700Bold/BarlowCondensed_700Bold.ttf')}
${fontFace('Inter Tight', 'inter-tight/600SemiBold/InterTight_600SemiBold.ttf')}
html,body{margin:0;background:transparent}svg{display:block;width:${w}px;height:${h}px}</style>${markup}`,
  );
  await send('Emulation.setDeviceMetricsOverride', {
    width: w,
    height: h,
    deviceScaleFactor: 1,
    mobile: false,
  });
  const loaded = new Promise((done) => events.set('Page.loadEventFired', done));
  await send('Page.navigate', { url: pathToFileURL(page).href });
  await loaded;
  await send('Runtime.evaluate', { expression: 'document.fonts.ready', awaitPromise: true });
  const { data } = await send('Page.captureScreenshot', {
    format: 'png',
    clip: { x: 0, y: 0, width: w, height: h, scale: 1 },
  });
  const out = join(root, file);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, Buffer.from(data, 'base64'));
  console.log(file);
}
socket.close();
chrome.kill();
