#!/usr/bin/env node
/**
 * Make an episode's voiceover with Google Cloud Text-to-Speech, one clip per line,
 * timed to the captions.
 *
 *   node tools/voice.mjs episodes/002-how-ac-works                  # English → voice/
 *   node tools/voice.mjs episodes/001-how-trains-turn --lang both   # + Tamil → voice.ta/
 *   node tools/voice.mjs episodes/002-how-ac-works --voice en-IN-Chirp3-HD-Kore --rate 1.05
 *   node tools/voice.mjs --voices en-IN                              # list the voices for a language
 *
 * Then put the audio on the video:  node tools/mix.mjs episodes/<ep> --lang both   (seconds)
 * or render from scratch:            node tools/render.mjs episodes/<ep>
 *
 * Lines come from episodes/<ep>/voice-lines.json: { "en": { "voice"?, "rate"?, "lines": [{ "at", "to", "text" }] } }.
 * Each clip starts on its caption, or just after the previous clip if that one ran long.
 * If a clip would run more than 0.35 s into the next caption it is sped up (pitch kept), at most 1.25×;
 * the table printed at the end shows the timing, so you can shorten a line that still doesn't fit.
 *
 * API key: in a Claude Code cloud session the network proxy adds it (network secret for
 * texttospeech.googleapis.com, header X-Goog-Api-Key). Elsewhere set GOOGLE_TTS_API_KEY.
 * Synthesised audio is cached in out/voice-cache/, so re-runs only call the API for changed lines.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CACHE = path.join(ROOT, 'out', 'voice-cache');
const API = 'https://texttospeech.googleapis.com/v1/';

// Default voices. Chirp 3 HD voices are Google's most natural ones.
const DEFAULTS = {
  en: { languageCode: 'en-IN', voice: 'en-IN-Chirp3-HD-Charon', rate: 1.0 },
  ta: { languageCode: 'ta-IN', voice: 'ta-IN-Chirp3-HD-Charon', rate: 1.0 },
};
const GAP = 0.12;        // minimum silence between clips (s)
const SPILL = 0.35;      // how far a clip may run into the next caption before it is sped up (s)
const MAX_TEMPO = 1.25;

const argv = process.argv.slice(2);
const opt = (name, def) => { const i = argv.indexOf('--' + name); return i >= 0 ? argv[i + 1] : def; };

function api(method, urlPath, body) {
  const args = ['-sS', '-X', method, API + urlPath, '-H', 'Content-Type: application/json; charset=utf-8', '-w', '\n%{http_code}', '--max-time', '60'];
  if (process.env.GOOGLE_TTS_API_KEY) args.push('-H', `X-Goog-Api-Key: ${process.env.GOOGLE_TTS_API_KEY}`);
  if (body) args.push('--data-binary', '@-');
  const r = spawnSync('curl', args, { input: body ? JSON.stringify(body) : undefined, encoding: 'utf8', maxBuffer: 256 << 20 });
  const out = r.stdout || '';
  const nl = out.lastIndexOf('\n');
  const code = Number(out.slice(nl + 1));
  const text = out.slice(0, nl);
  if (code !== 200) {
    let msg = text;
    try { msg = JSON.parse(text).error.message; } catch {}
    throw new Error(`Text-to-Speech API ${code || 'request failed'}: ${(msg || r.stderr || '').trim().slice(0, 500)}`);
  }
  return JSON.parse(text);
}

const ff = (args) => {
  const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', ...args], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error('ffmpeg: ' + r.stderr);
};
const duration = (f) => parseFloat(spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], { encoding: 'utf8' }).stdout);

if (argv.includes('--voices')) {
  const lang = opt('voices', 'en-IN');
  const { voices = [] } = api('GET', `voices?languageCode=${encodeURIComponent(lang)}`);
  for (const v of voices.sort((a, b) => a.name.localeCompare(b.name))) console.log(`${v.name.padEnd(32)} ${v.ssmlGender.toLowerCase().padEnd(7)} ${v.naturalSampleRateHertz} Hz`);
  process.exit(0);
}

const epArg = argv.find((a, i) => !a.startsWith('--') && !(i > 0 && argv[i - 1].startsWith('--')));
if (!epArg) { console.error('usage: node tools/voice.mjs <episode-folder> [--lang en|ta|both] [--voice NAME] [--rate 1.0]   |   --voices en-IN'); process.exit(1); }
const epDir = path.resolve(process.cwd(), epArg);
const spec = JSON.parse(fs.readFileSync(path.join(epDir, 'voice-lines.json'), 'utf8'));
const langs = opt('lang', 'en') === 'both' ? Object.keys(spec).filter((k) => !k.startsWith('_')) : [opt('lang', 'en')];
fs.mkdirSync(CACHE, { recursive: true });

function synth(text, cfg) {
  const key = crypto.createHash('sha1').update(JSON.stringify([text, cfg.languageCode, cfg.voice, cfg.rate])).digest('hex').slice(0, 16);
  const raw = path.join(CACHE, `${key}.wav`), trimmed = path.join(CACHE, `${key}.trim.wav`);
  if (!fs.existsSync(raw)) {
    const audioConfig = { audioEncoding: 'LINEAR16', sampleRateHertz: 48000 };
    if (cfg.rate !== 1) audioConfig.speakingRate = cfg.rate;
    const res = api('POST', 'text:synthesize', { input: { text }, voice: { languageCode: cfg.languageCode, name: cfg.voice }, audioConfig });
    fs.writeFileSync(raw, Buffer.from(res.audioContent, 'base64'));
  }
  if (!fs.existsSync(trimmed)) {
    // cut the silence the API leaves at both ends, so the voice lands exactly on the caption
    const cut = 'silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.02';
    ff(['-i', raw, '-af', `${cut},areverse,${cut},areverse`, '-ac', '1', '-ar', '48000', trimmed]);
  }
  return trimmed;
}

for (const lang of langs) {
  const block = spec[lang];
  if (!block) { console.error(`no "${lang}" lines in voice-lines.json`); process.exitCode = 1; continue; }
  const cfg = { ...DEFAULTS[lang], ...(block.voice && { voice: block.voice }), ...(block.rate && { rate: block.rate }) };
  if (opt('voice')) cfg.voice = opt('voice');
  if (opt('rate')) cfg.rate = Number(opt('rate'));
  cfg.languageCode = cfg.voice.split('-').slice(0, 2).join('-');
  const lines = block.lines;
  const outDir = path.join(epDir, lang === 'en' ? 'voice' : `voice.${lang}`);
  fs.mkdirSync(outDir, { recursive: true });
  for (const f of fs.readdirSync(outDir)) if (/\.(m4a|mp3|wav|aac)$/i.test(f)) fs.unlinkSync(path.join(outDir, f));

  console.log(`\n[${lang}] ${cfg.voice}  rate ${cfg.rate}  → ${path.relative(process.cwd(), outDir)}/`);
  console.log('  slot          start   length  speed  text');
  let prevEnd = -Infinity, worst = 0;
  lines.forEach((ln, i) => {
    const clip = synth(ln.text, cfg);
    const natural = duration(clip);
    const start = Math.max(ln.at, prevEnd + GAP);
    const limit = i < lines.length - 1 ? lines[i + 1].at + SPILL : ln.to + SPILL;
    let tempo = 1;
    if (start + natural > limit) tempo = Math.min(MAX_TEMPO, natural / Math.max(0.2, limit - start));
    const len = natural / tempo;
    prevEnd = start + len;
    const over = prevEnd - limit;
    worst = Math.max(worst, over);
    const name = `${start.toFixed(2).padStart(5, '0')}-${String(i + 1).padStart(2, '0')}.m4a`;
    const fadeOut = Math.max(0, len - 0.04).toFixed(3);
    ff(['-i', clip, '-af', `${tempo !== 1 ? `atempo=${tempo.toFixed(4)},` : ''}afade=t=in:d=0.01,afade=t=out:st=${fadeOut}:d=0.04`, '-c:a', 'aac', '-b:a', '128k', '-ar', '48000', '-ac', '1', path.join(outDir, name)]);
    const flag = over > 0.01 ? `  ⚠ ${over.toFixed(2)} s too long — shorten this line` : start - ln.at > 0.25 ? `  (+${(start - ln.at).toFixed(2)} s late)` : '';
    console.log(`  ${ln.at.toFixed(1).padStart(4)}–${ln.to.toFixed(1).padEnd(5)}  ${start.toFixed(2).padStart(6)}  ${len.toFixed(2).padStart(5)} s  ${tempo.toFixed(2)}×  ${ln.text}${flag}`);
  });
  if (worst > 0.01) process.exitCode = 2;
}
