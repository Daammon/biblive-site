// Renders the site's brand images from the app's brand sources (decision D-083: the "Sprout" icon and the
// Playfair wordmark with a gold leaf), so the site never drifts from the app:
//   docs/favicon.ico, apple-touch-icon.png, icon-192.png, icon-512.png   <- apps/mobile/assets/brand/src/icon.svg
//   docs/img/wordmark-light.png, wordmark-dark.png (cropped to the ink)  <- apps/mobile/assets/brand/src/wordmark.html
//   docs/img/og-es.png, og-en.png (social preview)                       <- the two above + src/og.html
// favicon.svg and the inline logo come from build.mjs, which carries a copy of icon.svg.
// Needs Chrome (BROWSER_BIN) and the network (Google Fonts for the wordmark). Run: node src/brand.mjs
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { crc32, deflateSync, inflateSync } from 'node:zlib';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const APP = resolve(process.env.APP_REPO ?? join(ROOT, '..', 'dailybible'));
const SRC = join(APP, 'apps/mobile/assets/brand/src');
const OUT = join(ROOT, 'docs');
const browser = [process.env.BROWSER_BIN, 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/chromium', '/usr/bin/google-chrome'].find((p) => p && existsSync(p));
if (!existsSync(join(SRC, 'icon.svg'))) throw new Error(`brand sources not found in ${SRC}; set APP_REPO`);
if (!browser) throw new Error('Chrome not found; set BROWSER_BIN');

const profile = mkdtempSync(join(tmpdir(), 'brand-'));
const shot = (url, file, w, h, transparent) => {
  execFileSync(browser, ['--headless', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--allow-file-access-from-files',
    `--user-data-dir=${profile}`, '--force-device-scale-factor=1', `--window-size=${w},${h}`, '--virtual-time-budget=5000',
    `--screenshot=${file}`, ...(transparent ? ['--default-background-color=00000000'] : []), url], { stdio: 'ignore', timeout: 60000 });
  return readFileSync(file);
};

// ---- minimal PNG (8-bit RGBA, non-interlaced) read and write, for cropping ----
function readPng(buf) {
  let p = 8, w, h, type, idat = [];
  while (p < buf.length) {
    const len = buf.readUInt32BE(p), kind = buf.toString('latin1', p + 4, p + 8), data = buf.subarray(p + 8, p + 8 + len);
    if (kind === 'IHDR') [w, h, type] = [data.readUInt32BE(0), data.readUInt32BE(4), data[9]];
    if (kind === 'IDAT') idat.push(data);
    p += 12 + len;
  }
  if (type !== 6) throw new Error('expected an RGBA PNG');
  const raw = inflateSync(Buffer.concat(idat)), stride = w * 4, px = Buffer.alloc(h * stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], row = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let x = 0; x < stride; x++) {
      const a = x >= 4 ? px[y * stride + x - 4] : 0, b = y ? px[(y - 1) * stride + x] : 0, c = x >= 4 && y ? px[(y - 1) * stride + x - 4] : 0;
      const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c);
      const pred = [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][f];
      px[y * stride + x] = (row[x] + pred) & 255;
    }
  }
  return { w, h, px };
}
function writePng({ w, h, px }) {
  const chunk = (kind, data) => {
    const body = Buffer.concat([Buffer.from(kind, 'latin1'), data]), out = Buffer.alloc(12 + data.length);
    out.writeUInt32BE(data.length, 0); body.copy(out, 4); out.writeUInt32BE(crc32(body), 8 + data.length);
    return out;
  };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr.set([8, 6, 0, 0, 0], 8);
  const raw = Buffer.alloc(h * (w * 4 + 1));
  for (let y = 0; y < h; y++) px.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
// Headless Chrome will not shrink its window below about 500 px, so small icons are drawn in the corner of a
// larger window and cut out.
function cropRect(png, s) {
  const { w, px } = readPng(png), out = Buffer.alloc(s * s * 4);
  for (let y = 0; y < s; y++) px.copy(out, y * s * 4, y * w * 4, (y * w + s) * 4);
  return writePng({ w: s, h: s, px: out });
}
function cropToInk(png, pad = 2) {
  const { w, h, px } = readPng(png);
  let l = w, r = -1, t = h, b = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (px[(y * w + x) * 4 + 3] > 8) { l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y); }
  [l, t, r, b] = [Math.max(0, l - pad), Math.max(0, t - pad), Math.min(w - 1, r + pad), Math.min(h - 1, b + pad)];
  const cw = r - l + 1, ch = b - t + 1, out = Buffer.alloc(cw * ch * 4);
  for (let y = 0; y < ch; y++) px.copy(out, y * cw * 4, ((t + y) * w + l) * 4, ((t + y) * w + r + 1) * 4);
  return { png: writePng({ w: cw, h: ch, px: out }), w: cw, h: ch };
}

try {
  const tmp = (n) => join(profile, n);
  const svg = readFileSync(join(SRC, 'icon.svg'), 'utf8').replace(/<!--[\s\S]*?-->/g, '');
  const icon = (s) => {
    const page = tmp(`icon-${s}.html`);
    writeFileSync(page, `<!doctype html><style>html,body{margin:0;background:transparent}div{width:${s}px;height:${s}px}svg{display:block}</style><div>${svg}</div>`);
    return cropRect(shot(pathToFileURL(page).href, tmp(`icon-${s}.png`), 640, 640, true), s);
  };
  for (const [size, name] of [[180, 'apple-touch-icon.png'], [192, 'icon-192.png'], [512, 'icon-512.png']]) writeFileSync(join(OUT, name), icon(size));
  // favicon.ico: PNG images in an ICO container (16, 32, 48).
  const ico = [16, 32, 48].map(icon);
  const head = Buffer.alloc(6 + 16 * ico.length);
  head.writeUInt16LE(1, 2); head.writeUInt16LE(ico.length, 4);
  let offset = head.length;
  ico.forEach((png, i) => {
    const s = [16, 32, 48][i], e = 6 + 16 * i;
    head[e] = s; head[e + 1] = s; head.writeUInt16LE(1, e + 4); head.writeUInt16LE(32, e + 6);
    head.writeUInt32LE(png.length, e + 8); head.writeUInt32LE(offset, e + 12); offset += png.length;
  });
  writeFileSync(join(OUT, 'favicon.ico'), Buffer.concat([head, ...ico]));

  const sizes = {};
  for (const mode of ['light', 'dark']) {
    const raw = shot(`${pathToFileURL(join(SRC, 'wordmark.html')).href}#${mode},600x200`, tmp(`wm-${mode}.png`), 600, 200, true);
    const c = cropToInk(raw);
    writeFileSync(join(OUT, 'img', `wordmark-${mode}.png`), c.png);
    sizes[mode] = [c.w, c.h];
  }
  writeFileSync(join(ROOT, 'src', 'wordmark.json'), JSON.stringify({ light: sizes.light, dark: sizes.dark }) + '\n');

  const og = readFileSync(join(ROOT, 'src', 'og.html'), 'utf8')
    .replace('<!--ICON-->', svg)
    .replaceAll('{{root}}', pathToFileURL(ROOT).href);
  for (const [lang, tagline] of [['es', 'La Biblia, palabra por palabra, un pasaje cada día.'], ['en', 'The Bible, word for word, one passage every day.']]) {
    const page = tmp(`og-${lang}.html`);
    writeFileSync(page, og.replace('{{tagline}}', tagline));
    writeFileSync(join(OUT, 'img', `og-${lang}.png`), shot(pathToFileURL(page).href, tmp(`og-${lang}.png`), 1200, 630));
  }
  console.log('brand ok', sizes);
} finally {
  rmSync(profile, { recursive: true, force: true });
}
