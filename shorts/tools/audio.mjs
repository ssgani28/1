/**
 * Soundtrack for an episode: shared by render.mjs (frames → MP4) and mix.mjs (new audio on an existing MP4).
 *
 * Looks in the episode folder for:
 *   voice/<seconds>[-name].m4a|mp3|wav   one clip per line, placed at <seconds>   (English)
 *   voice.<lang>/…                       same, for another language (e.g. voice.ta/)
 *   voice.mp3 / voice.<lang>.mp3         one continuous narration track from 0 s
 *   music.mp3                            looped under the voice
 * Clips in voice/ are only used for English, so a Tamil video never gets the English voice.
 */
import fs from 'node:fs';
import path from 'node:path';

const EXTS = ['.m4a', '.mp3', '.wav', '.aac'];
const isAudio = (f) => EXTS.includes(path.extname(f).toLowerCase());

const candidates = (name, lang) => (lang === 'en' ? [`${name}.${lang}`, name] : [`${name}.${lang}`]);

export function findAudio(epDir, name, lang) {
  for (const n of candidates(name, lang)) for (const ext of EXTS) {
    const f = path.join(epDir, n + ext);
    if (fs.existsSync(f)) return f;
  }
  return null;
}

export function findCues(epDir, lang) {
  const dir = candidates('voice', lang).map((d) => path.join(epDir, d)).find((d) => fs.existsSync(d) && fs.statSync(d).isDirectory());
  if (!dir) return [];
  return fs.readdirSync(dir).filter((f) => /^\d+(\.\d+)?/.test(f) && isAudio(f))
    .map((f) => ({ file: path.join(dir, f), at: parseFloat(f) })).sort((a, b) => a.at - b.at);
}

/**
 * ffmpeg input args + filter graph for the soundtrack between `from` and `to` seconds.
 * `firstIndex` is the ffmpeg input index the first audio input will get.
 * Returns { args, filter, map, summary }. With no audio files it returns a silent track.
 */
export function buildAudio(epDir, lang, from, to, firstIndex = 1) {
  const voice = findAudio(epDir, 'voice', lang), music = findAudio(epDir, 'music', lang);
  const cues = findCues(epDir, lang).filter((c) => c.at >= from && c.at < to);
  const dur = to - from;
  const args = [], parts = [], ins = [];
  let idx = firstIndex;
  if (voice) { args.push('-ss', String(from), '-i', voice); parts.push(`[${idx}:a]aresample=48000,apad[v]`); ins.push('[v]'); idx++; }
  cues.forEach((c, i) => {
    const ms = Math.round((c.at - from) * 1000);
    args.push('-i', c.file); parts.push(`[${idx}:a]aresample=48000,adelay=${ms}:all=1,apad[c${i}]`); ins.push(`[c${i}]`); idx++;
  });
  const hasVoice = !!(voice || cues.length);
  if (music) { args.push('-ss', String(from), '-stream_loop', '-1', '-i', music); parts.push(`[${idx}:a]aresample=48000,volume=${hasVoice ? 0.16 : 0.6}[m]`); ins.push('[m]'); idx++; }

  if (!ins.length) return { args: ['-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo'], filter: null, map: `${firstIndex}:a`, summary: 'silent' };

  let chain = `${ins.join('')}amix=inputs=${ins.length}:normalize=0`;
  if (hasVoice) chain += ',loudnorm=I=-15:TP=-1.5:LRA=11,aresample=48000'; // Shorts-friendly loudness
  const fade = Math.min(0.6, dur / 4);
  chain += `,atrim=0:${dur.toFixed(3)},afade=t=out:st=${(dur - fade).toFixed(3)}:d=${fade.toFixed(3)},aformat=sample_fmts=fltp:channel_layouts=stereo[a]`;
  const summary = [voice && path.basename(voice), cues.length && `${cues.length} voice clips (${path.basename(path.dirname(cues[0].file))}/)`, music && path.basename(music)].filter(Boolean).join(' + ');
  return { args, filter: [...parts, chain].join(';'), map: '[a]', summary };
}
