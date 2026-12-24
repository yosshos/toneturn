# SPEC-FOCUS-NOTES v1.1: a take is clean only when the notes the exercise exists for are clean too

Doc status: canonical — the key notes of every exercise type: which notes they are, how they are judged and how a miss is said (2026-12-23)

Owner decisions of 2026-12-23; v1.1 the same day: the late key note (§1), the long chord and the mode inside a progression (§4). Survey: docs/research/FOCUS-NOTES-SURVEY-2026-12-23.md. It adds one condition to SPEC-TAKE-VERDICT §2 and no number.

## 1. The rule
- **Clean** = the whole take at 95 % and its key notes at the same 95 %. Up to 19 key notes: all of them right. From 20: one may be missed; from 40: two.
- **Each kind of key note is judged by itself** (owner 2026-12-24): the scale's telling notes, the borrowed voices, the colours a symbol names and the new key's notes each have their own total and the same rule. A missed borrowed voice never uses what the scale's notes allow. A note of two kinds counts in both. The take is clean only when every kind is, and the line names the kind that was missed.
- **A missed key note alone gives "almost", never "not".** It reaches the verdict only as a fault of `verdictOf`. It never raises a verdict. Stored passes, item ids and the 95 % bar do not change.
- **A key note is what separates what was asked from its plain version.** An exercise type declares what it asks, as data (`verdict/keyTable.ts`). Shared detectors find the notes, in every key and on every instrument. One reader counts them, one builder names them (`verdict/keyNotes.ts`). No exercise has code of its own.
- A key note counts as missed when it was left out, when another key was played, or when it came only after a wrong key. **A right key note played late is an ordinary timing error, not a missed key note** (owner decision 2026-12-23): it counts in the take's 95 % and its time. Another octave is right wherever the exercise accepts it. Enharmonics are the same sound.

## 2. What can be asked

| Ask | The key notes |
|---|---|
| `switch` | the tell of each scale switch: the first note where the new scale and the old one differ |
| `scale` | a named mode or non-plain scale: the notes its plain version has not. Plain version: the parallel major or natural minor; for a dominant mode, Mixolydian; for an added-note scale, the scale the note was added to; for a Locrian variant, Locrian. Major, natural minor, chromatic and pentatonics have none |
| `newKey` | from a key change on, the new key's notes that the old key has not |
| `borrowed` | a borrowed voice and its return |
| `colour` | the colours the chord symbol names (♭9 9 ♯9 11 ♯11 ♭13 13), where they are part of a chord of three notes or more. A plain G7 names none; a G13 names the 13 |
| `colourLine` | the same, in a line that spells the chord: an arpeggio, a triad pair |
| `pair` | a triad pair's voicing: the named triad on top (one per chord) |
| `grace` | the grace notes, where the exercise is about them |
| `improv` | §4 |

The name comes from the task itself: the exercise's title ("C Lydian", "over Cm7 (dorian)", "G7♯9♭13") or its chord chart. A generator that asks for several scales or keys in turn lists them (`Drill.asks`, `Drill.keyPath`).

**The four Harris scales** (owner 2026-12-24). Who plays C major in an exercise on C 6th-diminished and forgets the A♭ did not play the exercise: not clean, whatever the rest. It holds for every figure on these scales: lines, thirds, triads, chords, borrowed voices, both hands.

- 6th-diminished: the ♭6 (A♭).
- Minor 6th-diminished: both sixths, A♭ and A. Melodic minor has no A♭ and harmonic minor no A; until a drill knows which one it stands beside, both are told.
- Dominant 7th-diminished: A♭ and B. 7♭5-diminished: F, G♭, A♭ and B (Lydian dominant has the G♭ and no F).
- An exercise that moves from chord to chord is on each chord's own scale (Dm6: D minor 6th-diminished).
- In an improvisation one telling note is enough (§4), so there the minor 6th-diminished is told by its A♭ only: the A is Cm6's own note.
- A half step that only leads into a note is not marked: in Barry's chromatic scale only the notes on the beats are the scale's.
- Not on a Harris scale, so without a telling note: pivots on one chord (C6, C°7 too: four notes, no A♭), the chords of the brothers and of the minor 6ths, the lines by the half-step rules.
- Held by tests/harrisTelling.test.ts over every drill and key. The table below was counted before this rule.

## 3. Where it applies
Written exercises of piano, guitar and bass, in time and in free time, by the table below. Beyond them:

| Takes | In? | How |
|---|---|---|
| Free comping over a chart | in | a named extension that never sounds over its chord is a missed key note; the voicing is free |
| Voice: scales up and down, blues runs | in | a missed telling note keeps the take under its level's own pass, and the level is not passed on it |
| Scale rotation in the improvisation studio | in | §4, on the block's "clean" |
| Voice: single tones, songs, scat, harmony lines, sight | out | the sung note is the whole item, or no mode is named |
| Games | out | points and lives, no verdict (their own round) |
| My song | out | the target is the learner's own recording |
| Transcription and phrases by ear | out | every note is compared; no mode or colour is asked for |
| Licks, pieces and their passages | out | owner |
| Drums, rhythm, touch, sight reading | out | they are not about which notes |

## 4. Improvisation
**Where.** Wherever a mode is named by the task (the modal vamps and tunes) or shown on the sheet (Level 5 and up, and the studio's rotation). Harris stages have no modes, and a chord-tones-only rule shows none: out. The other silent measures stay silent until their review.

**Modal or functional** (owner 2026-12-23), declared in the one table (`MODAL_TASKS` in verdict/keyTable.ts), by stage, exercise kind or tune:
- **Modal:** one mode over a held chord, a vamp or a modal tune. Its telling note is played. Today: stages 1a, 3c, 4e, 8b (by its tunes), ladder chart 1, the Dorian drone, and the library's seven modal tunes and vamps.
- **Functional:** everything else. A mode there only colours a chord of a progression (Dorian on ii, Phrygian on iii), so its telling note need not be played. A miss is only the note that contradicts it, played in its place: B♭ in D Dorian.
- Written exercises are not touched by this: their notes contain the telling note, so it is played.

**What contradicts a mode** (both kinds): the plain note the mode replaces (§2: the parallel plain scale's), unless
- it is a note of the chord sounding, or of the next chord, an eighth early; or
- it leads by a half step, within a beat, into a note of the chord or the mode's own telling note (B♭ A over Dm7); or
- it opens an enclosure of one: the next note lies on the other side, both within a whole step of it, each a beat or less from the next (B♭ G♯ A).

A plain note that is held longer than a beat, that moves on as a scale step (B♭ G F) or that ends the line contradicts the mode.

**The spans**
- A chord held under one mode is one span, over as many bars as it lasts. In a modal task, so is a vamp whose chords share one scale (Dm7 G7 is D Dorian).
- **A long chord is asked once in every 8 bars** (owner). What is left over is asked for on its own from 4 bars; under 4 bars it joins the 8 before it. 8 bars or less: once. 11 bars: once; 12: twice (8 + 4); 16: twice; 19: twice (8 + 11).
- 75 % of the spans keep the mode. This is the measure that was shown and not judged before. A span with no notes is not counted.
- One of several telling notes is enough (altered).
- A mode whose telling notes are all the chord's own asks for nothing (Mixolydian over its dominant or its sus chord). In a progression, neither does an added-note scale (bebop dominant): it replaces no note.

Colours written in a chord symbol are not improvisation modes and stay as in §2: ♯9 asked and ♮9 played is a miss.

## 5. The words
One line, on the result strip: the first key note missed, whose it is and where. With more than one, "2 of 7".
- "B♭ of F major missed, bar 3" · "♯9 of C7♯9 missing, bar 3" · "Lydian asked: ♯4 (F♯) not heard in bars 3–4".
- A mode contradicted: "D Dorian: ♭6 (B♭) instead of 6 (B) in bar 3", with the bars it was played in. This leads when both happened.
- In a stage take a second sentence says what to do: "Play it at least once in every 8 bars" (a long chord), "Play it at least once over each of these chords", or "Play B there, or lead B♭ by a half step into a note of the chord".
- Hebrew: the note, the chord and the mode's name are each in an isolate of their own.
- A scale switch keeps its fuller line, which also says how it was missed ("Bar 3: you stayed in C (B). F major has B♭").
- The key note leads the line when the take is "almost" and no other measure is over its limit. Nothing new is shown before a take.

## 6. What it replaced
The strict grace note that rewrote a verdict (timed and free), the line of the borrowed voice, the line "chord tones missed on n beats", the switch and chord-change factors, and the triad-pair factor that could give "not" on its own (now "almost").

## 7. Done means
`tests/keyNotes.test.ts`: every family of every course has a row with a reason, and a new one without a row fails; every kind with key notes has them in all 12 keys; key notes never raise a verdict and alone never give "not"; a second mechanism fails.

### Measured 2026-12-24 (v1.1)

- The 810 recorded improvisation takes (every stage, two keys, five kinds of take): clean / almost / not was 129 / 72 / 609 before the rule, 90 / 111 / 609 in v1.0, and is 129 / 72 / 609 now, take by take the same as before the rule. v1.0 failed 39 takes only for a telling note not heard over a progression. In this set every take the rule faults was already not clean, so it does not show the rule at work; tests/keyNotes.test.ts does.
- Takes to pass in a simulation (a learner who starts by missing half the key notes; how fast he learns is assumed, not measured), mean before / after the rule: scale switch 15.5 / 26.2, Lydian two octaves 34.2 / 39.3, 6th-diminished 11.0 / 11.0, altered V 24.6 / 27.0, borrowed voice 29.4 / 31.5.

## 8. The table (verdict/keyTable.ts)

Kinds and items with key notes, of all (one key each, 2026-12-23). The table in the code is the source.

| Course | Families in | Kinds with key notes | Items with key notes |
|---|---|---|---|
| Piano | 34 of 57 | 290 of 1201 | 1165 of 4483 |
| Guitar | 24 of 45 | 109 of 562 | 396 of 2445 |
| Bass | 7 of 49 | 28 of 433 | 93 of 1259 |
| Drums | 0 of 29 | 0 of 229 | 0 of 717 |

### Piano

| Family | Items with key notes | Asks | Why |
|---|---|---|---|
| scales | 127 of 181 | scale | names a mode or a non-plain scale: the notes its plain version has not |
| fingers | 2 of 86 | grace | finger exercises: evenness; the one about grace notes asks for them |
| advanced | 6 of 40 | scale | double notes and octaves: names a mode or a non-plain scale: the notes its plain version has not |
| harris | 18 of 85 | scale | the 6th-diminished scale and its chords: the added note |
| k-sixdim | 7 of 34 | borrowed, colour | chords borrowed from the diminished, and the dominant 7♭9 it makes |
| voicings | 15 of 52 | colour, scale | chords from symbols: the colours and extensions the symbol names; a named mode |
| k-reharm | 17 of 55 | colour, scale | chords from symbols: the colours and extensions the symbol names; a named mode |
| k-theory | 14 of 34 | colourLine, scale | pentatonics and triad pairs that spell a named colour or mode |
| jazz | 16 of 46 | scale, grace | the jazz scales and the 6th-diminished block chords |
| accomp | 4 of 97 | colour | chords from symbols: the colours and extensions the symbol names |
| k-ear | 2 of 66 | colour | by ear; only the exercise that names altered dominants |
| k-vl | 1 of 34 | colour | chords from symbols: the colours and extensions the symbol names |
| k-keys | 42 of 48 | colour, newKey | a key change: the new key’s notes, and the ♭9 the symbol names |
| k-indep | 2 of 45 | scale | held notes and two voices over a named scale: names a mode or a non-plain scale: the notes its plain version has not |
| k-sharm | 277 of 357 | scale, colour, borrowed | a named mode through the harmony, the borrowed voices, the named extensions |
| k-tune | 59 of 489 | colour | chords from symbols: the colours and extensions the symbol names |
| k-ctx | 3 of 39 | colour | chords from symbols: the colours and extensions the symbol names; the lines are out |
| k-ctone | 4 of 13 | colour | the held note as a named extension |
| k-organ | 1 of 11 | colour, grace | organ comping: touch; the one about grace notes asks for them |
| k-tpair | 46 of 51 | colourLine, scale, pair | triad pairs over a named mode or colour, the named triad on top |
| k-dimcol | 16 of 36 | colour | the colours of the diminished: the note raised |
| k-keylick | 110 of 224 | scale | names a mode or a non-plain scale: the notes its plain version has not |
| k-keyx | 9 of 20 | scale | names a mode or a non-plain scale: the notes its plain version has not |
| k-comp | 2 of 26 | colour | chords from symbols: the colours and extensions the symbol names |
| k-impro | 0 of 11 (by its modes) | improv | drone and play-and-rest improvisation; the mode where the task names it |
| k-istage | 0 of 81 (by its modes) | improv | improvisation: the mode the task names or the sheet shows over a chord |
| k-brazil | 1 of 31 | colour | chords from symbols: the colours and extensions the symbol names |
| k-gospel | 4 of 21 | colour, grace | chords from symbols: the colours and extensions the symbol names |
| k-souljazz | 1 of 8 | colour | chords from symbols: the colours and extensions the symbol names |
| k-gig | 8 of 29 | colour | chords from symbols: the colours and extensions the symbol names |
| k-modes | 36 of 49 | scale | names a mode or a non-plain scale: the notes its plain version has not |
| k-mmhm | 194 of 194 | scale | names a mode or a non-plain scale: the notes its plain version has not |
| k-switch | 26 of 29 | switch | a scale switch: its tell notes |
| k-cadlib | 95 of 418 | colour | chords from symbols: the colours and extensions the symbol names |

Out:
- k-first: first steps: the few written notes are the exercise.
- arpeggios, cadences, k-mediant: plain chords and their inversions: ordinary chord notes stay on the 95 %.
- control: touch and articulation: own measures.
- k-bebop, k-vocab, k-harrisline, k-hlfast: a written line with chord tones on the beats: they are over half of it (owner: out).
- k-rhythm: time and rhythm: own measures.
- k-phrase: by ear, no mode or colour is named; under 20 notes.
- k-harm: a melody and its voicings: they hold the chord tones, not the colours of the chart.
- k-solo: improvised by rule cards; no mode is named or shown.
- k-rbr: the unit is a decision (SPEC-TAKE-VERDICT §5): the rule itself is what is graded.
- k-lh, k-tex, k-pop, k-montuno, k-nola, k-odd: the figure, the chords or the pattern as written are most of the notes; nothing beyond the plain version is named.
- k-read: reading at sight: its own bar (SPEC-TAKE-VERDICT §5).
- k-pedal: the pedal: own measure.
- k-classic: written pieces: their passages and marks (owner: pieces are out).

### Guitar

| Family | Items with key notes | Asks | Why |
|---|---|---|---|
| g-picking | 1 of 35 | scale | technique: evenness, fingering and speed have their own measures; names a mode or a non-plain scale: the notes its plain version has not |
| g-scales | 35 of 88 | scale | names a mode or a non-plain scale: the notes its plain version has not |
| g-arps | 15 of 61 | colourLine | arpeggios of a chord that names a colour; the plain ones have none |
| g-flamenco | 2 of 10 | scale | names a mode or a non-plain scale: the notes its plain version has not |
| g-theory | 15 of 24 | colourLine, scale | voicings, upper structures and triad pairs over a named mode or colour |
| g-harris | 8 of 58 | scale, borrowed | the 6th-diminished scale and its chords, the borrowed voices |
| g-harm | 191 of 221 | scale, colour, borrowed | a named mode through the harmony, the borrowed voices, the named extensions |
| g-ctone | 4 of 12 | colour | the held note as a named extension |
| g-color | 3 of 21 | colour, scale | chords from symbols: the colours and extensions the symbol names; a named mode |
| g-tpair | 15 of 20 | colourLine, scale | triad pairs over a named mode or colour |
| g-ear | 2 of 31 | colour | by ear; only the exercise that names altered dominants |
| g-prog | 8 of 30 | scale | names a mode or a non-plain scale: the notes its plain version has not |
| g-keys | 42 of 52 | colour, newKey | a key change: the new key’s notes, and the ♭9 the symbol names |
| g-cadlib | 21 of 152 | colour | chords from symbols: the colours and extensions the symbol names |
| g-cmel | 3 of 297 | colour | chords from symbols: the colours and extensions the symbol names |
| g-tune | 1 of 459 | colour | chords from symbols: the colours and extensions the symbol names |
| g-ctx | 3 of 36 | colour | chords from symbols: the colours and extensions the symbol names; the lines are out |
| g-gig | 5 of 26 | colour | chords from symbols: the colours and extensions the symbol names |
| g-brazil | 8 of 22 | colour | chords from symbols: the colours and extensions the symbol names |
| g-soul | 4 of 7 | colour | chords from symbols: the colours and extensions the symbol names |
| g-speed | 1 of 17 | scale | technique: evenness, fingering and speed have their own measures; names a mode or a non-plain scale: the notes its plain version has not |
| g-fusion | 3 of 10 | colourLine, scale | a named scale or an altered triad pair at speed |
| g-cmarr | 3 of 165 | colour | chords from symbols: the colours and extensions the symbol names |
| g-bass | 3 of 23 | scale | names a mode or a non-plain scale: the notes its plain version has not |

Out:
- g-first: first steps: the few written notes are the exercise.
- g-riff, g-fingerstyle, g-meter, g-guajeo: the figure, the chords or the pattern as written are most of the notes; nothing beyond the plain version is named.
- g-fretting, g-legato, g-lead: technique: evenness, fingering and speed have their own measures.
- g-chords, g-vl: plain chords and their inversions: ordinary chord notes stay on the 95 %.
- g-rhythm: time and rhythm: own measures.
- g-jazz, g-jblues, g-harrisline, g-impro, g-bebop, g-solojazz, g-hlfast: a written line with chord tones on the beats: they are over half of it (owner: out).
- g-reading: reading at sight: its own bar (SPEC-TAKE-VERDICT §5).
- g-phrase: by ear, no mode or colour is named; under 20 notes.
- g-solo: improvised by rule cards; no mode is named or shown.

### Bass

| Family | Items with key notes | Asks | Why |
|---|---|---|---|
| b-chord | 9 of 40 | colourLine, scale | arpeggios of a chord that names a colour or runs through a named scale; the plain ones have none |
| b-scale | 28 of 43 | scale | names a mode or a non-plain scale: the notes its plain version has not |
| b-impro | 7 of 34 | colourLine, scale | solo lines over a named mode or altered dominant; the other lines are out |
| b-barry | 2 of 17 | scale | the 6th-diminished scales: the added note |
| b-keys | 38 of 48 | newKey | a key change: the new key’s notes |
| b-tpair | 8 of 11 | colourLine, scale | triad pairs over a named mode or colour |
| b-prog | 1 of 12 | scale | names a mode or a non-plain scale: the notes its plain version has not |

Out:
- b-first: first steps: the few written notes are the exercise.
- b-pluck, b-styles, b-latin, b-soul, b-nola, b-ext, b-odd, b-slap, b-riff: the figure, the chords or the pattern as written are most of the notes; nothing beyond the plain version is named.
- b-time, b-pocket, b-poly: time and rhythm: own measures.
- b-fret, b-legato, b-pick, b-up-pos, b-up-arco, b-up-pizz: technique: evenness, fingering and speed have their own measures.
- b-ear: by ear, no mode or colour is named; the colours by ear are under 20 notes.
- b-length: note lengths: own measure.
- b-read, b-posread, b-up-read: reading at sight: its own bar (SPEC-TAKE-VERDICT §5).
- b-ghost: touch and articulation: own measures.
- b-walk, b-swing, b-jform, b-std, b-cadlib, b-bebop, b-tune, b-ctx, b-gig, b-harrisline, b-hlfast, b-feel, b-up-walk: a written line with chord tones on the beats: they are over half of it (owner: out).
- b-phrase: by ear, no mode or colour is named; under 20 notes.
- b-solo: improvised by rule cards; no mode is named or shown.
- b-counter: plain chords and their inversions: ordinary chord notes stay on the 95 %.
- b-up-scales: plain scales and arpeggios.

### Drums


Out:
- d-first, d-strokes, d-rolls, d-diddles, d-time, d-rock, d-fills, d-read, d-funk, d-shuffle, d-indep, d-mideast, d-feet, d-ear, d-jazz, d-latin, d-song, d-prog, d-count, d-notation, d-form, d-pas, d-stick, d-synco, d-chapin, d-linear, d-brush, d-oddtempo, d-trade: drums: which voice and when, own measures per class (accent, ghost, flam, landing).
