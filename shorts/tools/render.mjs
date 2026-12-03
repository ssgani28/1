#!/usr/bin/env node
/**
 * Render an episode page to a 1080x1920 MP4 for YouTube Shorts.
 *
 *   node tools/render.mjs episodes/001-how-trains-turn            # English, 30 fps
 *   node tools/render.mjs episodes/001-how-trains-turn --lang ta  # Tamil captions
 *   node tools/render.mjs episodes/001-how-trains-turn --lang both
 *   node tools/render.mjs episodes/001-how-trains-turn --stills 0,6,12,20   # PNG checks only
 *   node tools/render.mjs episodes/001-how-trains-turn --from 10 --to 14    # quick partial clip
 *
 * Audio (optional), in the episode folder — see tools/audio.mjs:
 *   voice/13.1-xx.m4a …   one clip per line (made by tools/voice.mjs); voice.ta/ for Tamil
 *   voice.mp3             one continuous narration track from 0 s (voice.ta.mp3 for Tamil)
 *   music.mp3             background music, looped and kept under the voice
 * Without audio a silent track is added (some apps reject video with no audio stream).
 * To change only the audio of a finished video, use tools/mix.mjs (no re-render).
 *
 * The page's CDN imports (three.js) and Google Fonts are served from node_modules,
 * so rendering works offline and always uses the pinned versions.
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { buildAudio } from './audio.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const NM = path.join(ROOT, 'node_modules');
const require = createRequire(import.meta.url);

// ---------- args ----------
const argv = process.argv.slice(2);
const opt = (name, def) => { const i = argv.indexOf('--' + name); return i >= 0 ? argv[i + 1] : def; };
const epArg = argv.find((a, i) => !a.startsWith('--') && !(i > 0 && argv[i - 1].startsWith('--')));
if (!epArg) {
  console.error('usage: node tools/render.mjs <episode-folder> [--lang en|ta|both] [--fps 30] [--crf 18] [--stills 0,5,10] [--from s] [--to s] [--out dir]');
  process.exit(1);
}
const epDir = path.resolve(process.cwd(), epArg);
if (!fs.existsSync(path.join(epDir, 'index.html'))) { console.error('No index.html in ' + epDir); process.exit(1); }
const epName = path.basename(epDir);
const langs = opt('lang', 'en') === 'both' ? ['en', 'ta'] : [opt('lang', 'en')];
const fps = Number(opt('fps', 30));
const crf = String(opt('crf', 18));
const stills = opt('stills') ? opt('stills').split(',').map(Number) : null;
const outDir = path.resolve(process.cwd(), opt('out', path.join(ROOT, 'out')));
fs.mkdirSync(outDir, { recursive: true });

// ---------- local server: the shorts folder + fonts from node_modules ----------
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.woff': 'font/woff', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg' };
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  const file = url.startsWith('/__fonts/') ? path.join(NM, '@fontsource', url.slice(9)) : path.join(ROOT, url);
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Access-Control-Allow-Origin': '*' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;

/** Google Fonts css2 URL → equivalent @fontsource CSS served locally */
function localFontCss(gUrl) {
  const u = new URL(gUrl);
  let css = '';
  for (const fam of u.searchParams.getAll('family')) {
    const [name, spec] = fam.split(':');
    const slug = name.trim().toLowerCase().replace(/\s+/g, '-');
    const weights = spec && spec.includes('@') ? spec.split('@')[1].split(';') : ['400'];
    for (const w of weights) {
      const f = path.join(NM, '@fontsource', slug, `${w}.css`);
      if (fs.existsSync(f)) css += fs.readFileSync(f, 'utf8').replace(/url\(\.\/files\//g, `url(${base}/__fonts/${slug}/files/`);
      else console.warn(`  ! font ${name} ${w} not installed (npm i @fontsource/${slug})`);
    }
  }
  return css;
}

// ---------- browser ----------
const { chromium } = require('playwright');
const browser = await chromium.launch({ args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });

async function openPage(lang, t) {
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => console.error('  page error:', e.message));
  page.on('console', (m) => { if (m.type() === 'error') console.error('  console:', m.text()); });
  // CDN packages → node_modules (e.g. https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js)
  await page.route(/^https:\/\/(cdn\.jsdelivr\.net\/npm|unpkg\.com)\//, (route) => {
    const m = route.request().url().match(/\/(?:npm\/)?((?:@[^/]+\/)?[^/@]+)@([^/]+)\/(.*)$/);
    const file = m && path.join(NM, m[1], m[3].split('?')[0]);
    if (file && fs.existsSync(file)) {
      const installed = JSON.parse(fs.readFileSync(path.join(NM, m[1], 'package.json'), 'utf8')).version;
      if (installed !== m[2]) console.warn(`  ! page asks for ${m[1]}@${m[2]}, using installed ${installed}`);
      return route.fulfill({ status: 200, contentType: 'text/javascript', headers: { 'Access-Control-Allow-Origin': '*' }, body: fs.readFileSync(file) });
    }
    return route.continue();
  });
  await page.route(/^https:\/\/fonts\.googleapis\.com\//, (route) => route.fulfill({ status: 200, contentType: 'text/css', body: localFontCss(route.request().url()) }));
  await page.route(/^https:\/\/fonts\.gstatic\.com\//, (route) => route.abort());
  const rel = path.relative(ROOT, epDir).split(path.sep).join('/');
  await page.goto(`${base}/${rel}/index.html?render&lang=${lang}${t != null ? '&t=' + t : ''}`);
  await page.waitForFunction(() => window.__shorts && window.__shorts.ready);
  const info = await page.evaluate(() => window.__shorts.ready);
  return { page, info };
}

const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

for (const lang of langs) {
  if (stills) {
    const { page } = await openPage(lang);
    for (const t of stills) {
      await page.evaluate((t) => window.__shorts.seek(t), t);
      const f = path.join(outDir, `${epName}.${lang}.t${String(t).replace('.', '_')}.png`);
      await page.screenshot({ path: f });
      console.log('still →', path.relative(process.cwd(), f));
    }
    await page.close();
    continue;
  }

  const { page, info } = await openPage(lang);
  const from = Number(opt('from', 0));
  const to = Math.min(Number(opt('to', info.duration)), info.duration);
  const total = Math.round((to - from) * fps);
  const partial = from > 0 || to < info.duration;
  const outFile = path.join(outDir, `${epName}.${lang}${partial ? `.${from}-${to}` : ''}.mp4`);

  const args = ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-'];
  const dur = (to - from).toFixed(3);
  const audio = buildAudio(epDir, lang, from, to, 1);
  args.push(...audio.args);
  const filter = audio.filter, amap = audio.map;
  console.log(`audio: ${audio.summary}`);
  if (filter) args.push('-filter_complex', filter);
  args.push('-map', '0:v', '-map', amap, '-t', dur,
    '-c:v', 'libx264', '-preset', 'medium', '-crf', crf, '-pix_fmt', 'yuv420p', '-r', String(fps),
    '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-movflags', '+faststart', outFile);

  const ff = spawn('ffmpeg', args, { stdio: ['pipe', 'inherit', 'inherit'] });
  const ffDone = new Promise((res, rej) => ff.on('close', (c) => (c === 0 ? res() : rej(new Error('ffmpeg exited ' + c)))));
  const started = Date.now();
  console.log(`rendering ${epName} [${lang}] ${total} frames @ ${fps} fps → ${path.relative(process.cwd(), outFile)}`);
  for (let i = 0; i < total; i++) {
    const t = from + i / fps;
    await page.evaluate((t) => window.__shorts.seek(t), t);
    const buf = await page.screenshot({ type: 'jpeg', quality: 95 });
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    if (i % fps === 0 || i === total - 1) {
      const el = (Date.now() - started) / 1000, eta = (el / (i + 1)) * (total - i - 1);
      process.stdout.write(`\r  frame ${i + 1}/${total}  ${fmt(el)} elapsed, ~${fmt(eta)} left   `);
    }
  }
  ff.stdin.end();
  await ffDone;
  await page.close();
  console.log(`\n  done → ${outFile}`);
}

await browser.close();
server.close();
