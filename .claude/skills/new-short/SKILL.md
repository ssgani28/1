---
name: new-short
description: Create a new 3D animated YouTube Short episode in shorts/episodes and render it to MP4. Use when the user asks for a new Short, a new episode, today's video, or names a "how does X work" topic.
---

# New Short episode

Build one vertical (1080×1920) 3D explainer with the engine in `shorts/engine/`, then render it.

## 1. Plan (write it down before coding)
- Topic from the user, or the next unchecked row in `shorts/CALENDAR.md`.
- Story arc: **problem → myth / naive fix → the real trick → result**, 35–60 s, 6–8 beats.
- For each beat write: time range, one caption line (≤ 12 words), what moves, the camera shot.
- Check the physics. Never show something wrong for the sake of a nice visual. If you exaggerate
  something (a taper, a gap), label it "exaggerated".

## 2. Write the episode
- Copy the newest episode folder to `shorts/episodes/NNN-slug/` and keep its `<head>` (fonts, importmap, engine scripts).
- `Shorts.run({...})` with `duration`, `hook`, `chapters` (or `chapterMode: 'current'` when there are more than 4),
  `scenes`, `captions` (`*word*` highlights), `labels` (anchor functions → world points), `setup(ctx)`, `update(t, ctx)`.
- Everything must be a pure function of `t`: no `Math.random()` (use `Shorts.rand(seed)`), no `Date.now()`,
  no CSS transitions. Use `Shorts.keys / prog / win / ease` for motion. Camera = keyframes `[t, pos, look, fov]`.
- Look: dark studio, PBR materials from `ctx.mat`, `RoomEnvironment` reflections, glow (`ctx.mat.glow`) only for
  flows, forces and highlights. Prefer real shapes (LatheGeometry, ExtrudeGeometry, TubeGeometry along paths) over plain boxes.
- Add Tamil (`ta`) captions too if the channel is bilingual (see `engine/brand.js`).
- Write `voice-lines.json` next to `index.html`: `{ "en": { "lines": [{ "at", "to", "text" }] }, "ta": {…} }`, one spoken
  line per caption slot (merge slots that are too short to say). Write numbers the way they should be spoken.
  For Tamil, write English words in Tamil script (ட்ரெயின், ஸ்டீயரிங் வீல்) so the ta-IN voice pronounces them naturally.
  Aim for ≤ 3 words per second of slot.

## 3. Review frames, then fix
```bash
cd shorts && npm install   # first time only
node tools/render.mjs episodes/NNN-slug --stills 1,5,10,15,20,25,30 --out /tmp/stills
```
Look at every still. Check that the subject is framed between the title (top ~450 px) and the captions (y ≈ 1170–1450 px),
that labels don't overlap captions or each other, that nothing important is cut off, and that the text reads well.
Repeat until clean.

## 4. Voice, render and deliver
```bash
node tools/voice.mjs episodes/NNN-slug --lang both     # Google TTS clips; fix any line the table flags ⚠, re-run
node tools/render.mjs episodes/NNN-slug --lang en      # or --lang both (picks up voice/ and voice.ta/)
node tools/bundle.mjs episodes/NNN-slug                # single-file HTML in dist/
cp out/NNN-slug.en.mp4 videos/
```
Write `episodes/NNN-slug/narration.md` (timed script, YouTube title, description, hashtags).
To change only the audio of a finished video: `node tools/mix.mjs episodes/NNN-slug --lang both` (seconds, no re-render).
Check the audio landed: `ffmpeg -i videos/NNN-slug.en.mp4 -af silencedetect=n=-40dB:d=0.4 -f null -` should show speech
starting near each caption. Send the MP4 to the user, tick the row in `CALENDAR.md`, commit and push.
