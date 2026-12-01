# Recording corpus: guide for the owner and testers

The app grades singing, guitar chords, note timing, piano by microphone and acoustic drums from the phone or laptop
microphone. Until now those graders were only tested on generated (synthetic) sounds. This corpus is a set of short,
hand-labelled real recordings that the test suite runs through the very same grading code, so we can see where the app
is wrong on real phones, rooms, instruments and voices, and catch it if a later change makes it worse.

You record short takes, label what was really played, and drop them in a folder. Nothing else is needed.

## 1. Minimum first batch

Start with this, then grow it:

- **Players:** 3 to 6 different people (different voices and hands matter more than many takes from one person).
- **Devices:** for each player, one phone (iPhone or Android) and one laptop built-in mic. Write the exact model down.
- **Rooms:** each device in a **quiet** room and a **noisy** room (fan, street through an open window, kitchen, or a TV
  playing music at talking level, about 55 to 65 dB(A)). Measure the level with any free sound-level app with the player
  silent, if you can.
- **Instruments:** whatever each player has: voice, acoustic or electric guitar (electric through an amp, heard by the
  mic), bass, piano or keyboard through its speakers, acoustic drums or a practice pad.

3 players x 2 devices x 2 rooms = 12 sessions. A session of 10 to 15 minutes per instrument gives about 8 to 12 cases.

## 2. What to record

Each take is short: **5 to 20 seconds**, with **about 1 second of silence before the first sound and after the last**.
One idea per take. Hold the device about where it would be while practising with the app (phone on a stand or table
40 to 100 cm away; laptop on the table or piano).

### Voice

| Case | What to do |
|---|---|
| sustained note | One comfortable note, held 3 seconds. Say which note in expected.json (check with a tuner or the piano first). |
| 5-note scale | Do re mi fa sol (for example C D E F G) up, about 1 second per note, small gap between notes. |
| short melody | A melody with known notes (the first phrase of a nursery tune you can notate), 1 note per beat at a slow tempo. |
| slightly flat | The sustained note sung on purpose a little low (about a quarter of a semitone). If a tuner app shows the cents while you sing, write the reading down. |
| slightly sharp | The same, a little high. |
| wrong note | A note a semitone or more away from the asked note (label what you really sang). |

### Guitar (acoustic and electric) and bass

The chord recognizer is tested on the open chords **C, A, G, E, D, Am, Em, Dm** and barre chords; the chord finder names
any root with the qualities major, minor, 7, maj7, m7, m7b5, dim7, sus2, sus4 and 5 (power chord).

| Case | What to do |
|---|---|
| each open chord, strummed | C, A, G, E, D, Am, Em, Dm: one take per chord, 2 to 4 slow down-strums with 2 seconds between strums (let it ring). |
| each open chord, arpeggiated | The same chords picked string by string, low to high, then let ring. |
| a 7th chord or two | G7, Am7, Cmaj7, Dsus4, E5 if the player knows them. |
| wrong chord | Play Am when the case asks for C (expected.json: `"chord": "Am", "target": "C"`). |
| ambiguous / muted | A strum with the strings half-muted, or a chord with two strings buzzing. Label `"expectUnsure": true` only if a guitarist agrees no chord can be named. |
| timing (guitar and bass) | Play single notes along with a click at 80 or 100 bpm, 8 to 16 notes. Play 2 or 3 notes on purpose a little early or late. Use headphones for the click so it is not in the recording, or put the click on a separate device far from the mic. |
| bass low notes | The open E (and low B on a 5-string) and notes up to the 5th fret, one per beat at 60 to 80 bpm. |

### Piano or keyboard by microphone

| Case | What to do |
|---|---|
| single notes | 4 to 8 single notes, one per second, middle register. |
| triads | C, F, G, Am triads, one per second (or one per beat at a slow click). |
| low and high | A few notes below C3 and above C6. |
| fast run | A scale as fast as you can (8 notes a second or more). The app should say it cannot judge the touch ("no claim") rather than guess. |
| legato vs staccato | A slow one-hand scale (about 2 notes a second) once smoothly connected and once short and detached. |

### Acoustic drums or practice pad

| Case | What to do |
|---|---|
| quarter notes | Snare or pad on a click at 80 to 100 bpm, 8 to 16 strokes, 2 or 3 on purpose early or late. |
| kit groove | Kick, snare and hi-hat, a simple rock beat, 2 bars at 90 bpm. |
| soft and loud | Alternate soft and loud strokes (ghost notes). |

## 3. Recording format

- **WAV, 44.1 kHz or 48 kHz, 16-bit or 24-bit (or 32-bit float), mono preferred.** Stereo is accepted (it is averaged
  to mono, as the browser does).
- **No processing:** no noise reduction, no "enhance", no normalising, no compression, no EQ. The app listens to the raw
  microphone, so the corpus must be raw too.
- **Keep each file under about 2 MB** (20 seconds of 48 kHz 16-bit mono is about 1.9 MB). Trim long silences; keep
  1 second at each end.

How to get a WAV:

- **Laptop:** record straight into Audacity (free). Set the project rate to 48000 Hz and the recording channels to 1
  (mono), record, trim, then File > Export > Export as WAV, "Signed 16-bit PCM". On Windows, switch off "audio
  enhancements" for the microphone in Sound settings if you can.
- **iPhone:** Voice Memos records M4A. Turn off "Enhance Recording" in the memo's options and set Settings > Voice Memos
  > Audio Quality to "Lossless". Send the memo to a computer, open it in Audacity (File > Import > Audio) and export as
  WAV as above. Do not use Audacity effects.
- **Android:** use a recorder app that offers a WAV / PCM format and turn off its noise reduction; or record M4A and
  convert in Audacity as above.

Rename the file after export: phone memo names can contain a place name.

## 4. Folder and naming

One folder per take:

```
tests/corpus/<instrument>/<case>/
  take.wav          the recording (any name ending in .wav; one per folder)
  expected.json     what really happened, what the app should say
  meta.json         who, where, what device
  labels.txt        optional: onset labels exported from Audacity
```

`<instrument>` is one of `voice`, `guitar`, `bass`, `piano`, `drums`. Name the case
`<player>-<device>-<room>-<what>`, lower case with dashes, for example `p02-iphone13-noisy-am-strum` or
`p01-macbookair-quiet-scale-flat`.

## 5. expected.json

Every case has a `kind`. Optional fields for any kind: `"comment"` (free text), and `"status": "known-fail"` with a
`"reason"` when the app is known to get this case wrong (the report shows it, but it does not break the test run until
it is fixed).

Times are milliseconds from the start of the file. In Audacity, select a region and read the start and end in the
"Selection" bar at the bottom (set it to "hh:mm:ss + milliseconds").

### Voice

```json
{
  "kind": "voice",
  "comment": "5-note scale, the 4th note a little flat",
  "tolCents": 15,
  "notes": [
    { "note": "C4", "startMs": 1000, "endMs": 1900 },
    { "note": "D4", "startMs": 2000, "endMs": 2900 },
    { "note": "E4", "startMs": 3000, "endMs": 3900 },
    { "note": "F4", "startMs": 4000, "endMs": 4900, "status": "flat", "cents": -40 },
    { "note": "G4", "startMs": 5000, "endMs": 5900, "status": "accurate" }
  ]
}
```

- `note`: a name like `C4`, `F#3`, `Bb2` (middle C = C4) or a MIDI number.
- `status`: what the app should say for that note: `accurate` (within 35 cents), `flat` / `sharp` (35 to 100 cents
  off), `wrong` (further), `unclear` (too short or unsteady). If you give neither `status` nor `cents`, `accurate` is
  expected.
- `cents`: the true deviation, only when you know it (a tuner reading). The app's reading must be within `tolCents`
  (default 15) of it.
- `octaveSensitive`: `true` only if the sung octave matters (default false, as in the app's sing games).

### Guitar chord

```json
{ "kind": "guitar-chord", "chord": "G", "strums": 3 }
```

```json
{ "kind": "guitar-chord", "comment": "asked for C, played Am", "chord": "Am", "target": "C" }
```

- `chord`: what was really played on every strum of the file: `C`, `Am`, `G7`, `F#m`, `Bbmaj7`, `Bm7b5`, `Bdim7`,
  `Dsus4`, `E5`, `C/E`.
- `target`: the chord the question asked for, if different (a wrong-chord take). The question grader must then say
  "wrong".
- `strums`: how many strums are in the file (optional, checks the strum splitter).
- `allowUnsure` (default `true`): "not sure, play again" is fine; naming a wrong chord never is. Set `false` for clear,
  clean takes that must be named.
- `expectUnsure`: `true` for muted or ambiguous strums: the app must not name a chord.
- `mode`: `open` (the chord finder), `closed` (the strum question), or `both` (default).

### Note timing (guitar, bass, pad, acoustic drums)

```json
{
  "kind": "onsets",
  "detector": "guitar",
  "labels": "labels.txt",
  "toleranceMs": 30,
  "comment": "100 bpm, notes 5 and 9 played early on purpose"
}
```

- `detector`: `guitar`, `bass`, `pad` (practice pad or a single drum) or `acoustic-drums` (a kit).
- `labels`: the onset labels file. In Audacity: zoom in, click exactly where each note's waveform starts, press Ctrl+B
  (Cmd+B on a Mac) and Enter to add a label; then File > Export > Export Labels, save as `labels.txt` in the case folder.
  Instead of a file you can list the times: `"onsetsMs": [1000, 1600, 2210]`.
- `toleranceMs` (default 30), `maxMissed` and `maxExtra` (default 0), `maxMeanAbsMs` (optional): how strict the check is.
  The report also prints the average signed error, so a constant delay shows up.

### Piano by microphone

```json
{
  "kind": "piano-mic",
  "bpm": 60,
  "beat0Ms": 1000,
  "events": [
    { "beat": 0, "pitches": ["C4", "E4", "G4"] },
    { "beat": 1, "pitches": ["F4", "A4", "C5"] },
    { "beat": 2, "pitches": ["G3", "B3", "D4"] }
  ],
  "notes": "all"
}
```

```json
{
  "kind": "piano-mic",
  "comment": "fast legato C major scale: the touch must be 'no claim'",
  "bpm": 120,
  "beat0Ms": 1000,
  "events": [
    { "beat": 0, "pitches": ["C4"] }, { "beat": 0.25, "pitches": ["D4"] }, { "beat": 0.5, "pitches": ["E4"] },
    { "beat": 0.75, "pitches": ["F4"] }, { "beat": 1, "pitches": ["G4"] }, { "beat": 1.25, "pitches": ["A4"] },
    { "beat": 1.5, "pitches": ["B4"] }, { "beat": 1.75, "pitches": ["C5"] }
  ],
  "touch": { "goal": "legato", "expect": "no-claim", "reason": "fast" }
}
```

- `beat0Ms`: where the first event is in the file; `bpm` 60 makes one beat one second.
- `events`: what should sound at each beat (one pitch = a single note, several = a chord). The app reads chords as
  pitch classes, not octaves.
- `notes`: `"all"` (every note found, nothing wrong or extra), or limits such as `{ "maxMissing": 1 }`, or
  `{ "minMissing": 1 }` when a note was deliberately left out.
- `touch`: the phone-mic touch check on a one-hand single-note line: `goal` `legato`, `staccato` or `cresc`; `expect`
  `measured` or `no-claim` (with an optional `reason`: `fast`, `few`, `quiet`).

## 6. meta.json

```json
{
  "instrument": "guitar",
  "instrumentDetail": "acoustic steel-string, light strings",
  "device": "iPhone 13",
  "mic": "built-in",
  "app": "Voice Memos, Lossless, Enhance off, converted in Audacity",
  "room": "noisy",
  "roomDb": 58,
  "noise": "fan",
  "distanceCm": 60,
  "player": "P02",
  "playerLevel": "intermediate",
  "date": "2026-12-05",
  "notes": "",
  "consent": { "recordedFor": "the-7th-sense-corpus", "by": "tester", "agreed": true }
}
```

Required: `instrument` (same as the folder), `device`, `mic`, `room` (`quiet` or `noisy`), `player`, `date`
(YYYY-MM-DD), `consent`. `voiceType` (for example `baritone`) helps for singers.

## 7. Privacy and consent

- **Anonymous player ids only** (`P01`, `P02`, ...). Keep the list of who is who outside the repository.
- **No speech** in the takes: no counting out loud, no talking before or after, no conversations in the background. For
  a noisy room use a fan, street, kitchen or music, not people talking.
- Every player agrees that the takes are kept in the project repository and used to test the app
  (`"consent": { ..., "agreed": true }`). A player can ask to have their takes removed at any time: delete their folders.
- Rename files so they carry no names or places.

## 8. Running the report

From the project folder:

```
npx vitest run tests/corpus.test.ts
```

Only some cases (PowerShell: `$env:CORPUS_FILTER='guitar/'; npx vitest run tests/corpus.test.ts`; bash:
`CORPUS_FILTER=guitar/ npx vitest run tests/corpus.test.ts`).

The summary prints in the console; the full report is written to `test-results/corpus-report.md` and
`test-results/corpus-report.json` (not committed). Each case gets:

- **PASS**: the app said what expected.json says.
- **FAIL**: it did not. The report lines marked with an x show what it heard. Either the label is wrong (check it), or
  the app is wrong: fix the grader, or mark the case `"status": "known-fail"` with a reason until it is fixed.
- **KNOWN-FAIL**: a known gap, still failing. Does not break the test run.
- **FIXED?**: a known-fail case now passes. Check it and remove the `known-fail` status.
- **INVALID**: a file is missing or malformed. The message names the file and the field.

A FAIL or INVALID case fails the test run, so a later change that makes a grader worse on real takes is caught.

The folders whose names start with `synthetic-` are generated placeholders (meta.json `"synthetic": true`, a
`synth.json` instead of a WAV). They only prove that the pipeline runs; they say nothing about real phones or players.
