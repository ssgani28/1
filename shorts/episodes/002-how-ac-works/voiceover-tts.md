# Voiceover for text-to-speech — Episode 002 (Indian English)

Good en-IN voices to try: Google Cloud TTS `en-IN-Neural2-A` (female) / `en-IN-Neural2-B` (male),
Azure `en-IN-NeerjaNeural` / `en-IN-PrabhatNeural`, or ElevenLabs with an Indian English voice.
Speaking rate ≈ 1.05–1.1 so each line fits its slot.

**Automatic:** the same lines are in `voice-lines.json`. Run `node tools/voice.mjs episodes/002-how-ac-works`
then `node tools/mix.mjs episodes/002-how-ac-works` (Google Cloud TTS key needed, see the README).
The options below are for other TTS services or your own recording.

## Option A — one clip per line (recommended, auto-synced)

Save each clip into `episodes/002-how-ac-works/voice/` with the file name shown.
The number at the start of the name is the start time in seconds. `npm run render` places each clip exactly there.

| File name | Slot | Text |
|---|---|---|
| `00.2-hook-a.mp3` | 0.2–2.6 s | Ever wondered how an air conditioner makes your room cool? |
| `02.6-hook-b.mp3` | 2.6–5.0 s | Surprisingly, it doesn't actually create cold air! |
| `05.2-components-a.mp3` | 5.2–8.3 s | An air conditioner uses four main components: |
| `08.3-components-b.mp3` | 8.3–12.9 s | the evaporator, compressor, condenser, and expansion valve. |
| `13.1-evaporator-a.mp3` | 13.1–16.2 s | First, warm room air passes over the cold evaporator coil. |
| `16.2-evaporator-b.mp3` | 16.2–19.6 s | The refrigerant absorbs heat from the air, |
| `19.6-evaporator-c.mp3` | 19.6–22.9 s | sending cooler air back into your room. |
| `23.1-compressor-a.mp3` | 23.1–27.2 s | Next, the compressor squeezes the refrigerant vapour, |
| `27.2-compressor-b.mp3` | 27.2–31.9 s | increasing its pressure and temperature. |
| `32.1-condenser-a.mp3` | 32.1–36.6 s | The hot refrigerant releases its heat through the outdoor condenser coil, |
| `36.6-condenser-b.mp3` | 36.6–41.9 s | and the outdoor fan pushes that heat outside. |
| `42.1-valve-a.mp3` | 42.1–45.6 s | Then, the expansion valve reduces the refrigerant pressure, |
| `45.6-valve-b.mp3` | 45.6–48.9 s | preparing it to absorb heat again. |
| `49.1-cycle-a.mp3` | 49.1–52.4 s | And the cycle repeats continuously, |
| `52.4-cycle-b.mp3` | 52.4–55.3 s | transferring heat from inside your room to the outside. |
| `55.3-cycle-c.mp3` | 55.3–57.0 s | That's how your AC keeps you cool! |

## Option B — one continuous track (SSML)

Paste into any SSML-capable TTS (Google / Azure). The breaks pad each line out to its slot.
Save the result as `episodes/002-how-ac-works/voice.mp3`. Nudge a `<break>` if a line drifts.

```xml
<speak>
  <prosody rate="105%">
    <break time="200ms"/>
    Ever wondered how an air conditioner makes your room <emphasis>cool</emphasis>?
    <break time="250ms"/>
    Surprisingly, it doesn't actually <emphasis>create</emphasis> cold air!
    <break time="500ms"/>
    An air conditioner uses four main components:
    <break time="600ms"/>
    the evaporator, <break time="200ms"/> compressor, <break time="200ms"/> condenser, <break time="200ms"/> and expansion valve.
    <break time="1200ms"/>
    First, warm room air passes over the cold evaporator coil.
    <break time="500ms"/>
    The refrigerant <emphasis>absorbs heat</emphasis> from the air,
    <break time="700ms"/>
    sending cooler air back into your room.
    <break time="1200ms"/>
    Next, the compressor <emphasis>squeezes</emphasis> the refrigerant vapour,
    <break time="900ms"/>
    increasing its pressure and temperature.
    <break time="2200ms"/>
    The hot refrigerant releases its heat through the outdoor condenser coil,
    <break time="700ms"/>
    and the outdoor fan pushes that heat <emphasis>outside</emphasis>.
    <break time="2400ms"/>
    Then, the expansion valve reduces the refrigerant pressure,
    <break time="600ms"/>
    preparing it to absorb heat again.
    <break time="1000ms"/>
    And the cycle repeats continuously,
    <break time="500ms"/>
    transferring heat from inside your room to the outside.
    <break time="300ms"/>
    That's how your AC keeps you cool!
  </prosody>
</speak>
```

## Plain script (for recording your own voice)

> Ever wondered how an air conditioner makes your room cool? Surprisingly, it doesn't actually create cold air!
> An air conditioner uses four main components: the evaporator, compressor, condenser and expansion valve.
> First, warm room air passes over the cold evaporator coil. The refrigerant absorbs heat from the air, sending cooler air back into your room.
> Next, the compressor squeezes the refrigerant vapour, increasing its pressure and temperature.
> The hot refrigerant releases its heat through the outdoor condenser coil, and the outdoor fan pushes that heat outside.
> Then, the expansion valve reduces the refrigerant pressure, preparing it to absorb heat again.
> And the cycle repeats continuously, transferring heat from inside your room to the outside. That's how your AC keeps you cool!
