# Shorts Studio — 3D explainer Shorts from HTML

Each video is one HTML page with a Three.js scene, animated purely as a function of time.
The same page works three ways:

| Use | How |
|---|---|
| **Preview / edit** | Double-click `dist/<episode>.html` (or `episodes/<episode>/index.html`) in Chrome / Edge. Controls: Restart, ⏮/⏭ scene, Play/Pause, scene list, scrubber, Lang, Guides (YouTube safe zones). Keys: Space, ←/→, `[` `]`, R, L, G. |
| **Screen-record** | Click **⏺ Record mode** (or add `?record` to the URL). The UI hides, the page waits 1 s, then plays once from start to end. Make the window tall, or press F11. |
| **Render a perfect MP4** | `npm run render -- episodes/<episode>` steps frame by frame (no dropped frames) and writes `out/<episode>.en.mp4` at 1080 × 1920, 30 fps, H.264 + AAC. |

## Setup (once)

```bash
cd shorts
npm install                # three.js + fonts, used for offline rendering
# needs Node 18+, ffmpeg, and Playwright's Chromium (npx playwright install chromium)
```

## Commands

```bash
npm run render -- episodes/002-how-ac-works                 # English MP4
npm run render -- episodes/001-how-trains-turn --lang ta    # Tamil captions
npm run render -- episodes/001-how-trains-turn --lang both
npm run render -- episodes/002-how-ac-works --from 23 --to 32       # one scene, quick check
npm run render -- episodes/002-how-ac-works --stills 5,18,29,45     # PNG frames to review
node tools/bundle.mjs episodes/002-how-ac-works             # single-file HTML → dist/
node tools/voice.mjs episodes/001-how-trains-turn --lang both       # TTS voiceover clips (Google Cloud TTS)
node tools/mix.mjs episodes/001-how-trains-turn --lang both         # put the audio on videos/*.mp4 (seconds)
```

## Adding a voiceover

**Text-to-speech (automatic).** Each episode has `voice-lines.json`: the spoken lines with their caption slots
(`en`, and `ta` for Tamil). Then:

```bash
node tools/voice.mjs episodes/<episode> --lang both   # Google Cloud TTS → voice/ and voice.ta/ clips
node tools/mix.mjs episodes/<episode> --lang both     # new soundtrack on videos/<episode>.<lang>.mp4, no re-render
```

`voice.mjs` starts each clip on its caption, speeds a clip up slightly (max 1.25×) only if it would run into the
next caption, and prints a timing table so you can shorten any line that still doesn't fit. Default voices are
`en-IN-Chirp3-HD-Charon` and `ta-IN-Chirp3-HD-Charon`; change them per episode with `"voice"` in the JSON or `--voice`,
and list the options with `node tools/voice.mjs --voices en-IN`.
The API key comes from a network secret in the Claude Code cloud environment (host `texttospeech.googleapis.com`,
header `X-Goog-Api-Key`), or from the `GOOGLE_TTS_API_KEY` environment variable on your own computer.

**Your own recording.** Put audio in the episode folder and run `mix.mjs` (or render again):

- `voice/<start-seconds>-<anything>.m4a|mp3|wav`: one clip per line. For example, `voice/13.1-evaporator.mp3` starts at 13.1 s.
  `voice.ta/` is the same for Tamil. Clips in `voice/` are only used for the English video.
- or `voice.mp3`: one continuous track (`voice.ta.mp3` for Tamil).
- `music.mp3` (optional): looped under the voice at low volume.

The mix is loudness-normalised to about −15 LUFS, which suits Shorts.

## Episodes

| # | Topic | Length | Languages |
|---|---|---|---|
| 001 | How do trains turn without a steering wheel? (coned wheels) | 41 s | EN, TA |
| 002 | How does an AC actually work? (vapour-compression cycle) | 60 s | EN |

Rendered videos are in `videos/`. `CALENDAR.md` has topics for the next 30 days.

## How an episode is built

```
engine/brand.js     channel handle, accent colour, default outro   ← edit once
engine/shorts.js    runtime: 9:16 stage, timeline, captions, 3D-anchored labels, controls
engine/shorts.css   look of captions, labels, chips, outro
episodes/NNN-slug/index.html   the episode: scene setup() + update(t) + captions + labels
tools/render.mjs    Playwright → JPEG frames → ffmpeg
tools/voice.mjs     voice-lines.json → Google TTS clips timed to the captions
tools/mix.mjs       soundtrack onto a finished MP4 (video stream copied)
tools/audio.mjs     shared soundtrack builder (voice clips, voice.mp3, music.mp3, loudness)
tools/bundle.mjs    inline engine → single HTML file
```

`Shorts.run({...})` takes:

- `duration`, `hook` (title), `chapters` (chips on screen), `scenes` (navigation list)
- `captions: [{ at, to, en, ta }]`. Wrap words in `*stars*` to highlight them.
- `labels: [{ at, to, anchor, offset, text, sub, tone }]`. `anchor` returns a 3D point; the label follows it.
- `setup(ctx)` builds the scene once; `update(t, ctx)` positions everything for time `t`.
  **Never use `Date.now()`, `Math.random()` or CSS animations.** Use `Shorts.rand(seed)` and `t`, so every render is identical.

Safe zones: keep captions and labels between y ≈ 450 and 1480 px, and away from the right 150 px.
The YouTube title, channel row and buttons cover the rest. Press **G** in preview to see the zones.

## Daily routine (1 Short a day)

1. Pick today's topic from `CALENDAR.md`.
2. In Claude Code: `/new-short <topic>`. Claude writes the episode, renders stills, fixes the
   framing and renders the MP4.
3. Voice: `node tools/voice.mjs episodes/<episode> --lang both`, then `node tools/mix.mjs episodes/<episode> --lang both`
   (or record your own clips into `voice/`).
4. Upload as a Short with the title, description and hashtags from `narration.md`. Schedule it in YouTube Studio.
