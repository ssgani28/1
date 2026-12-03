#!/usr/bin/env node
/**
 * Put an episode's soundtrack (voice clips, voice.mp3, music.mp3) on an already rendered MP4.
 * The video stream is copied, so this takes seconds instead of a full re-render.
 *
 *   node tools/mix.mjs episodes/002-how-ac-works                 # videos/002-how-ac-works.en.mp4 in place
 *   node tools/mix.mjs episodes/001-how-trains-turn --lang both
 *   node tools/mix.mjs episodes/002-how-ac-works --in out --out out
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { buildAudio } from './audio.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const opt = (name, def) => { const i = argv.indexOf('--' + name); return i >= 0 ? argv[i + 1] : def; };
const epArg = argv.find((a, i) => !a.startsWith('--') && !(i > 0 && argv[i - 1].startsWith('--')));
if (!epArg) { console.error('usage: node tools/mix.mjs <episode-folder> [--lang en|ta|both] [--in videos] [--out videos]'); process.exit(1); }
const epDir = path.resolve(process.cwd(), epArg);
const epName = path.basename(epDir);
const langs = opt('lang', 'en') === 'both' ? ['en', 'ta'] : [opt('lang', 'en')];
const inDir = path.resolve(process.cwd(), opt('in', path.join(ROOT, 'videos')));
const outDir = path.resolve(process.cwd(), opt('out', path.join(ROOT, 'videos')));
fs.mkdirSync(outDir, { recursive: true });

for (const lang of langs) {
  const src = path.join(inDir, `${epName}.${lang}.mp4`);
  if (!fs.existsSync(src)) { console.error(`missing ${src}: render it first (node tools/render.mjs ${epArg} --lang ${lang})`); process.exitCode = 1; continue; }
  const probe = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=duration', '-of', 'csv=p=0', src], { encoding: 'utf8' });
  const dur = parseFloat(probe.stdout);
  const audio = buildAudio(epDir, lang, 0, dur, 1);
  const dst = path.join(outDir, `${epName}.${lang}.mp4`);
  const tmp = dst.replace(/\.mp4$/, '.mixing.mp4');
  const args = ['-y', '-loglevel', 'error', '-i', src, ...audio.args];
  if (audio.filter) args.push('-filter_complex', audio.filter);
  args.push('-map', '0:v', '-map', audio.map, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-t', dur.toFixed(3), '-movflags', '+faststart', tmp);
  const r = spawnSync('ffmpeg', args, { stdio: 'inherit' });
  if (r.status !== 0) { console.error('ffmpeg failed'); process.exit(1); }
  fs.renameSync(tmp, dst);
  console.log(`[${lang}] ${audio.summary} → ${path.relative(process.cwd(), dst)}`);
}
