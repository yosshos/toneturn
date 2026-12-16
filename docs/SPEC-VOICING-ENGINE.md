# SPEC — The voicing engine: recognise the voicing played and judge it in its musical context (v0.1, 2026-12-16)

Doc status: draft — v0.2 (owner 2026-12-17): Q1–Q6 approved as recommended; Q3 is for FREE roles only (written items stay exact: a written voicing played differently is wrong, the engine names what was played); Q5 refined: defining tones by quality, the 6th may replace the 7th on major and minor tonic chords, never on a dominant; v0.1 for owner review: one engine in `src/engine/voicing/` for every left-hand and comping role (tensions in context, voicing type and implied root, a time model of voicing events inside a chord span with re-voicing and approach chords, verdict classes, he/en lines); replaces the four separate chord graders, their tables and the two `autoScale` copies; pass rules frozen, every verdict change listed as owner questions Q1–Q6; docs only (2026-12-16)

Docs only. This spec changes no app code. Code references are verified on commit `e8197b9f7` (0.215.0).

## תקציר בעברית

- **המטרה (בעלים):** בליווי ובכל תפקיד של יד שמאל המנוע מזהה את הפריסה שנוגנה ושופט אותה מוזיקלית. טנשן נכון בהקשר הוא נכון. החלפת פריסה באמצע תיבה, או אקורד מעבר שנפתר לאקורד הבא, הם נכונים. התנגשות אמיתית היא טעות, והמנוע אומר מה התנגש עם מה.
- **היום:** ארבעה בודקים נפרדים, כל אחד עם טבלה משלו. הם סותרים זה את זה. למשל ‏⁨♭9⁩ על ‏⁨V7⁩ שנפתר למינור נפסל בתרגילי הצ׳ארט ובליווי החופשי, אבל מתקבל בהרמוניזציה. ו־‏⁨F⁩ מעל ‏⁨Cmaj7⁩ (צליל להימנע ממנו) מתקבל היום בתרגילי הצ׳ארט, כי טבלת הסולמות שם כוללת אותו.
- **מה נבנה:** מנוע אחד: טנשנים לפי הקשר, זיהוי סוג הפריסה (שלד, בלי שורש ‏⁨A⁩ ו־‏⁨B⁩, דרופ 2 ו־3, קוורטלי, ‏⁨sus⁩, טריאדה עליונה), מודל זמן, סוגי פסיקה ושורת משוב אחת עם ״למה?״. הטבלאות הישנות נמחקות.
- **כללי המעבר קפואים.** כל שינוי בפסיקה מופיע כשאלה לבעלים (Q1–Q6), עם המלצה. מזהי ‏0.214 של הידיים המשותפות לא נוגעים בהם.

## 0. Summary and decisions

| # | Decision | Where |
|---|---|---|
| D1 | One module, `src/engine/voicing/`, owns chord reading, tensions in context, voicing types, the time model and the verdict for every role that sounds chords: Comping, every Solo piano LH sub-area, chart drills, improv-stage LH, head drills, free comping, voice leading, shared hands, harmonize and reharm cells, and guitar comping. | §3 |
| D2 | `tensionsOf(chord, ctx)` gives each of the 12 pitch classes a role: `chord`, `guide`, `available`, `altered`, `avoid` or `outside`. `approach` is a time role given by the timeline, never by the table. With an **unknown** context the table equals today's most tolerant table (`MELODY_OK` and its friends) exactly, so reharm and hold-the-note verdicts do not move. | §4 |
| D3 | `chordScales(chord, ctx)` is the one chord-scale list. Its first entry is today's `autoScale`, bit for bit; both `autoScale` copies are deleted. | §4.4 |
| D4 | `classifyVoicing(pitches, chord?)` reports the type (shell, guide, rootless A / B, two-hand A / B, close, drop 2, drop 3, quartal, So What, sus, upper-structure triad by name, spread, tritone sub, cluster) and the implied root. | §5 |
| D5 | Time model: voicing events (onsets within 80 ms) inside chord spans; re-voicing; approach chords and resolving suspensions in the last beat; anticipation; the chord is judged by all its voicings. | §6 |
| D6 | Verdict classes: `avoid`, `outside` and `contradiction` are wrong and named; `available` and `altered` are colour and never wrong; no guide tone in a span is `missing`. Written-voicing drills keep their demand; the engine reports the type played. | §7 |
| D7 | The verdict feeds the existing per-note `ok[]` / `wrong` inputs of the one scorer. No second scorer, no threshold changes. | §7.3 |
| D8 | Feedback: one line (he + en) from the one diagnostic catalogue, plus a Why? expander and marks with a legend. The marks need an approved mockup before they are built. | §8 |
| D9 | Every verdict that would change is an owner question (Q1–Q6, §9). Until each one is answered, its rule ships behind its own flag, **off**, in shadow (both verdicts logged). | §9, §12 |
| D10 | `sharedFrozen.ts` (the 0.214 shared-hands ids) is not touched. Shared-hands drills keep Siskind's palette as their demand. | §9 Q3 |

## 1. Today (code audit)

### 1.1 The graders and their tables

| Layer | Where | What it accepts |
|---|---|---|
| Chord-set mode | `drills/analyze.ts:287-317` | A chord is right when every played pc in its window is in `allowed` and every pc of `required` is played. |
| — chart drills | `drills/chartDrills.ts:743-749` (`allowOf`) | `required` = the written voicing; `allowed` = chord tones + the whole `autoScale` scale + the written pcs. |
| — improv-stage LH | `improv/stageGen.ts:375-377` | `required` = the written LH voicing; `allowed` = required + chord tones (no tensions beyond the written ones). |
| — head drills | `drills/headDrills.ts:287, 294` | `allowed = required` (nothing extra). |
| — melody add-ons | `colorDrills.ts:541`, `ctxDrills.ts:508`, `gigDrills.ts:528`, `generate.ts:5215, 5916` | Each adds the melody pc to `allowed` by hand. |
| Harmony grade | `drills/harmonyGrade.ts:67-95` | `allowed` = chord pcs + root + 5th + bass; any other pc is "foreign" (0 allowed, 1 on the mic). |
| Free comping | `soloPiano.ts:497-533` (`freeCompCheck`, `inChord`) | 1 3 5 7 9; 13 on maj7 / 7 / 6; 11 on minor. Rejects ♭9 ♯9 ♯11 ♭13, and 13 on m7. |
| Shared hands | `soloPiano.ts:556-585` (`sharedRules`, `sharedPalette`); `drills/voiceLead.ts:250-262` | Siskind's palette: 3 5 7 9, 13 on maj / dom, 11 on minor; no minor 9ths. |
| Voice-leading drills | `drills/voiceLead.ts:228-299` (`classify`) | The written type's pcs only (`typePcs`); shape checks (close / drop 2 / drop 3 / spread). |
| Reharm | `reharmRules.ts:30-49` (`RB_Q.ok`), `:57` `rbHolds`, `:75` `readRuleChord`, `:1039` `ustRead`, avoid lines `:1116`, `:1135-1139`, `:1149` | The only tolerant reader. Names the avoid note. Has no context (no next chord, no key function). |
| Melody fit | `theoryPlay.ts:186-194` (`MELODY_OK`), `commonTone.ts:159` (`holdsNote`) | Dominant: every tension but ♮11 and ♮7, in every context. |
| Chord naming | `commonTone.ts:174` (`identifyChord`), `chordFinder.ts:44` (`identifyChord`, exact set) | Two readers with the same name and different rules. |
| Chord-scale | `ruleCards.ts:108` and `improvRules.ts:326` (`autoScale`, identical copies) | Used by `chartDrills.ts:437, 744`, `chartCells.ts:152`, `band.ts:65`, `improvRules.ts:402`, `phraseOrg.ts`. |

### 1.2 Time

- Chord-set mode takes the notes within `w = min(½ beat, half the gap to each neighbour chord)` of the written onset (`analyze.ts:300-302`). A note struck later in the bar is outside every window, so it is an extra, and an extra is wrong.
- Free comping clusters onsets within 70 ms into one hit (`freeCompAnalyze.ts`, `compHitsOfTake`).
- Harmony grade uses one window per chord, from 160 ms before its beat to 90 ms before the next (`harmonyGrade.ts`, `windowMs`).

### 1.3 Contradictions found (each is a learner-visible bug today)

| Played | Chart drills | Free comp | Shared | Harmony grade | Reharm / MELODY_OK |
|---|---|---|---|---|---|
| ♭9 on G7 → Cm | wrong (mixolydian) | wrong | wrong | wrong (foreign) | right |
| ♭13 on G7 → Cm | wrong | wrong | wrong | wrong | right |
| ♯11 on D♭7 → C (tritone sub) | wrong | wrong | wrong | wrong | right |
| 13 on Dm7 | right (dorian) | wrong | wrong | wrong | right |
| **♮11 (F) on Cmaj7** | **right (ionian)** | wrong | wrong | wrong | wrong (avoid) |
| **♮11 (C) on G7, not sus** | **right (mixolydian)** | wrong | wrong | wrong | wrong (avoid) |
| A later re-voicing of the same chord | wrong (extra) | right | — | ignored | — |

The bold rows are too loose: the chart drills accept an avoid note because the whole `autoScale` scale is allowed. The other rows are too strict.

## 2. Definitions

- **Chord span.** The time a chord symbol is in force: from its onset to the next chord's onset.
- **Voicing event.** Notes of the judged hand(s) whose onsets fall within `CLUSTER_MS` (80 ms) of the event's first onset. Its **sounding set** is the event's notes plus the notes of the same hand(s) still held from before (key down; the sustain pedal is ignored).
- **Role.** `written`: the drill shows a voicing and asks for it (chart drills, head drills, stage LH, voice leading, shared hands). `free`: the player chooses the voicing (free comping, comp-by-ear, improv-stage free LH, guitar free comping).
- **Rhythm.** `written-rhythm`: the drill fixes when to strike. `free-rhythm`: the player chooses.
- **Guide tones.** The 3rd and the 7th. A sus chord's 4th stands for its 3rd; a 6 chord's 6th stands for its 7th; a triad has only the 3rd.
- **Function of a dominant.** `functional`: the next chord's root is a 5th below (V → I) or a half step below (tritone sub). `backdoor`: ♭VII7 → I. `static`: anything else (the blues I7 and IV7, a vamp, the last chord, no next chord).
- **Target.** The next chord of a functional dominant: `major` (maj7, 6, 7, major triad) or `minor` (m7, m6, m(maj7), m7♭5, minor triad).

## 3. Architecture

```
src/engine/voicing/
  chord.ts      VChord, parse from the one chart parser (charts.ts parseChart) and from GChord / SChord / RbChord / CtQ
  tensions.ts   tensionsOf, chordScales, the context derivation (function, target, key degree)
  read.ts       readChord: the one chord reader (folds commonTone.identifyChord, chordFinder.identifyChord, readRuleChord)
  classify.ts   classifyVoicing: type + implied root (folds ustRead and voiceLead's shape tests)
  timeline.ts   events, spans, assignment, approach, re-voice
  judge.ts      judgeSpan / judgeTake: verdicts per event and per span
  lines.ts      case ids for the one diagnostic catalogue (diagnose/lines.ts) — no strings of its own
  index.ts
```

All pure. No storage, no UI. One `VChord`:

```ts
type Family = 'maj' | 'dom' | 'min' | 'hdim' | 'dim' | 'sus' | 'aug' | 'majAug' | 'minMaj';
interface VChord {
  root: number;            // pc
  family: Family;
  ints: number[];          // the core intervals (triad or 7th chord), from the symbol
  written: number[];       // tensions written in the symbol (9, ♭9, ♯11 …), as intervals
  bass?: number;           // slash bass pc
  triad?: boolean;         // a bare triad symbol
}
interface VCtx {
  key?: { tonic: number; minor: boolean };
  next?: VChord;           // the chord after this span, if any
  melody?: number[];       // written melody pcs sounding in the span (head drills, charts with melody)
  role: 'written' | 'free';
  rhythm: 'written' | 'free';
  style: 'jazz' | 'classical';
  input: 'midi' | 'mic';
}
```

## 4. Tensions in context

### 4.1 `tensionsOf(chord, ctx): Role[12]`

```ts
type Role = 'chord' | 'guide' | 'available' | 'altered' | 'avoid' | 'outside';
```

How the table is built:

1. **Chord tones** (`chord`, `guide`) from `ints`. Written tensions in the symbol are `chord` for that span.
2. **The context's scales**: `chordScales(chord, ctx)` (§4.4). A pc in any of them is a candidate tension.
3. **Avoid** (Berklee / Nettles & Graf definition, the one `reharmRules` already uses): a scale tone a half step above a chord tone. Exceptions: the ♭9 of a dominant; the ♭13 of a functional dominant (the altered dominant has no 5th of its own); the 4th of a sus chord (a chord tone).
4. **Available** for a scale tone in the context's first (default) scale; **altered** for a tension found only in the context's other scales (§4.3).
5. **Outside** for every other pc.

### 4.2 The table by family (intervals above the root)

Legend: C chord tone, G guide, A available, Al altered (colour), X avoid, O outside.

| Family / context | ♭9 | 9 | ♯9/♭3 | 3 | 11 | ♯11/♭5 | 5 | ♭13/♯5 | 13 | ♭7 | 7 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| maj7, 6 | O | A | O | G | **X** | A (lydian) | C | O | A (C on 6) | O | G (A on 6) |
| dom, functional → minor (V/ii, V/iii, V/vi, V→i) | **A** (default) | Al | Al (default colour on V/iii, V/vi) | G | **X** | Al | C | **A** (default) | Al | G | O |
| dom, functional → major (V/IV, V/V, V→I) | Al ★Q2 | **A** | Al ★Q2 | G | **X** | Al | C | Al ★Q2 | **A** | G | O |
| dom, tritone sub (♭II7 → I) | Al | A | Al | G | **X** | **A** (lydian dominant) | C | Al | A | G | O |
| dom, backdoor (♭VII7 → I) | Al ★ | A | Al ★ | G | **X** | **A** (the tonic's 3rd) | C | Al ★ | A | G | O |
| dom, static (blues I7 / IV7, vamp, unknown) | Al ★ | A | Al (blues ♭3) | G | **X** | Al | C | Al ★ | A | G | O |
| m7 (dorian; ii) | **X** | A | G | O | A | O | C | **X** | A | G | O |
| m6, m(maj7) | O | A | G | O | A | O | C | **X** | C / A | O | A / G |
| m7♭5 | **X** | A | G | O | A | C | O | A | O | G | O |
| dim7 | O | A | G | O | A | C | O | A | C | O | A |
| 7sus4, 9sus4 | O (C if written) | A | O | **X** ★ | G (the 4th) | O | C | O | A | G | O |
| maj7♯5 | O | A | O | G | O | A | O | C | O | O | G |
| major triad (jazz) | as maj7, 6 | | | | | | | | | | |
| major / minor triad (classical) | O | A (9 only) | — | G | O | O | C | O | O | O | O |

★ = the cell differs from today in some grader, or rests on a choice the owner makes (§9). Bold = the default colour or the named avoid note.

Notes on the cells:
- **The dominant's tensions into a target** follow the owner's rule of 2026-12-08 (memory `dominant-tensions-2026-12-08`): into a minor target ♭9 ♭13 by default, ♯9 optional on V/iii and V/vi; into a major target 9 13; backdoor and tritone sub = lydian dominant (♯11). The table marks the default colour `available`; the other altered tensions are `altered` (colour, never wrong) when Q2 is accepted.
- **V7/ii**: the sources split (9 + ♭13, or ♭9 + ♯9). The default stays ♭9 ♭13 (owner 2026-12-08); 9 is `altered` there, never wrong.
- **m7 on iii and vi** with a known key: ♭9 on iii (phrygian) and ♭13 on vi (aeolian) are avoid notes by step 3. The 9 on iii and the 13 on iii are non-diatonic but in dorian; they stay `available` (today's MELODY_OK), and Why names them as "outside the key". The owner's Q8 of 2026-12-07 (Em7 rootless in C uses the 11, not F♯) is a written-voicing choice and is unchanged.
- **Sus**: the ♮3 over a sus chord is an avoid note, except when it is the resolution of the 4th (a suspension, §6.4) or the voicing has the 3rd below the 4th as a written "11 chord" (no such item exists today).
- **Unknown context** (no next chord, no key; for example hold-the-note and reharm cells): each family's union over its contexts. §10 T1 tests that this union equals `MELODY_OK`, `RB_Q.ok` and `holdsNote` exactly, so those verdicts cannot move.

### 4.3 Default vs other scales

`chordScales` returns the default scale first and the other scales the context allows after it:
- dom functional → minor: mixolydian ♭9 ♭13 (phrygian dominant), then altered, half-whole diminished, mixolydian;
- dom functional → major: mixolydian, then altered, half-whole diminished, lydian dominant, mixolydian ♭9 ♭13;
- dom tritone sub, backdoor: lydian dominant, then mixolydian, altered;
- dom static: mixolydian, then lydian dominant, half-whole diminished, blues;
- maj7: ionian minus the avoid 11 for chord use (the scale itself keeps the 4th for lines), then lydian;
- m7: dorian, then (by key degree) aeolian on vi, phrygian on iii;
- the rest as `autoScale` today.

### 4.4 `chordScales` replaces `autoScale`

- `chordScales(chord, {})[0]` equals `autoScale(iv)` for every interval list (§10 T2 runs every `iv` the catalogue produces). Callers that want one scale (`band.ts:65`, `chartCells.ts:152`, `improvRules.ts:402`, `phraseOrg.ts`, `chartDrills.ts:437`) take `[0]`. Both `autoScale` copies are deleted.
- `chartDrills.ts:744` stops allowing the whole scale; it calls `tensionsOf` and allows `chord | guide | available | altered` (Q1, Q2).

## 5. `classifyVoicing(pitches, chord?)`

```ts
type VType =
  | 'shell-13' | 'shell-17' | 'shell-137' | 'shell-173' | 'guide'
  | 'rootless-A' | 'rootless-B' | 'two-hand-A' | 'two-hand-B'
  | 'close' | 'drop2' | 'drop3' | 'quartal' | 'so-what' | 'sus'
  | 'ust' | 'spread' | 'tritone-sub' | 'cluster' | 'other';
interface VRead { type: VType; root: number; inversion?: number; ust?: { triadRoot: number; name: string }; confidence: number }
```

- **With a chord** (every graded role): the root is the chord's root. The type is read against it:
  - shells: 1–3, 1–7, 1–3–7, 1–7–3 (Bud Powell shells); guide: 3–7 or 7–3 alone;
  - rootless A = 3rd at the bottom (3–5–7–9; on a dominant 3–13–7–9), B = 7th at the bottom (7–9–3–5; on a dominant 7–9–3–13) (owner Q5, 2026-12-07; minor 7th shapes as decided that day);
  - two-hand A = LH 3–7 / RH 9–5–1; B = LH 7–3 / RH 13–9–5 (same source);
  - close / drop 2 / drop 3: the existing `isClose`, `isDrop2`, `isDrop3` tests of `voiceLead.ts` move here, with the inversion;
  - quartal: ≥3 notes stacked in perfect 4ths (diatonic quartal accepted, owner Q6 2026-12-07); So What: 4–4–4–M3;
  - sus: the 4th, no 3rd, with the 7th; 9sus4 read as the ♭VII triad over the root (F/G);
  - upper-structure triad: the 3–7 tritone at the bottom and a major or minor triad above that is not the chord's own (folds `ustRead`, `reharmRules.ts:1039`). Named by the triad's degree above the dominant's root: II (9 ♯11 13), ♭III (♯9 5 ♭7), ♭V (♭5 ♭7 ♭9), ♭VI (♭13 1 ♯9), VI (13 ♭9 3);
  - spread: a bass root (or root–7th) and three or more notes above, span over an octave;
  - tritone sub: on a functional dominant, the sounding set reads as a shell or rootless voicing of the dominant a tritone away (D♭7 over G7). It is colour by the table; the type only names it;
  - cluster: three or more notes within a whole step of each other; other: none of the above.
- **Without a chord** (naming only, for example ChordBuilder): `readChord` ranks implied roots by the guide-tone tritone and the bass, and returns the best with a confidence. Ambiguous readings (E G B♭ D = Em7♭5 or C9 rootless) return both; the caller's chord decides.
- `readChord` with `exact: true` is today's `chordFinder.identifyChord` (exact pc set, named chord). Both `identifyChord`s are deleted and their callers moved (§11).
- **Mic input:** the mic gives pitch classes, not voices. The type is "not measured" on the mic; the verdict uses the pcs only, with today's fuzzy tolerance (§7.2).

## 6. The time model

### 6.1 Events

- `CLUSTER_MS = 80` (the owner's brief; today's free-comp 70 ms, plus a margin for rolled chords on MIDI — **guess**, calibrated in shadow §12). One onset cluster is one event.
- Guitar: a strum is one event, clustered by the guitar's own strum window (`guitarAnalyze.ts:264`), never by `CLUSTER_MS`.
- A rolled voicing slower than 80 ms becomes several events. Each event's new notes are judged on their own, and the type is read from the sounding set after the last of them, so a slow roll is still recognised as one voicing.

### 6.2 Assigning an event to a span

1. The span that contains the event's onset is the first candidate.
2. **Anticipation:** an event in the last ½ beat (a swung 8th; today's free-comp 0.4–0.6 beat rule) before a change is also a candidate for the next chord.
3. **Late:** an event up to ⅛ beat after a change is also a candidate for the previous chord (**guess**; the timing grade still measures it as late).
4. The candidate whose `tensionsOf` explains more of the event's notes wins; a tie goes to the containing span.

### 6.3 Re-voicing

Any number of events inside one span. Each is judged against the span's chord. In a free-rhythm role a re-voicing is right when its notes are right. In a written-rhythm role an extra event is still an extra hit (the rhythm is the lesson), but the line names it (Q4).

### 6.4 Approach chords, passing chords and suspensions

An event E in the span of chord X is an **approach** to the next chord Y when all of these hold:
- E's onset is in the last beat of X's span;
- the next event E′ is in Y's span, within ¼ beat of Y's onset (**guess**), and E′ is right for Y;
- E relates to E′ in one of these ways:
  - **chromatic:** every voice of E moves by a half step to E′ (planing from a half step above or below);
  - **diatonic:** E is E′'s shape moved by one step of the key's scale (parallel diatonic planing);
  - **dominant of Y** (Q4): E reads as V7 of Y, its tritone sub, or the leading-tone dim7 of Y.
- X's span also has at least one event before E that is right for X (the chord was actually sounded). A span of 1 beat or less has no approach.

At most one approach event per span. An event that fails any condition is judged against X as usual.

**Approach notes and suspensions.** One note of an event that is `avoid` or `outside` for its chord is an `approach` note when, within one beat, it moves by a half or whole step to a chord tone of the same chord (a suspension such as 4→3 over sus or ♮11→3; an appoggiatura), or, in the last beat, to a chord tone of the next chord. In the classical style these are the passing and neighbour tones of the written texture and already pass; nothing changes there.

### 6.5 The chord is judged by its voicings

A span's verdict is built from all its events (§7.2). The required guide tones (free roles) are read from the union of the span's events and the bass. The type reported for the span is the type of the event that sounds longest.

## 7. Verdicts

### 7.1 Per note

| Class | From | Wrong? | Named in the line |
|---|---|---|---|
| chord, guide | table | no | — |
| available | table | no | (Why only) |
| altered | table | no (colour) | (Why only) |
| approach | timeline | no | (Why only) |
| avoid | table | **yes** | the note, the chord, the chord tone it sits a half step above |
| outside | table | **yes** | the note and the chord |
| contradiction | §7.2 | **yes** | the two notes |

### 7.2 Per event and per span

- **Contradiction** (Q6): two versions of one degree sound together — ♮9 with ♭9 or ♯9; 13 with ♭13; ♮5 with ♭5 when the chord's 5th is written altered — inside the voicing, or between the voicing and the sounding **written** melody (`ctx.melody`; a right hand the player improvises is never the reference, its passing notes are not checked against the comp). No chord-scale contains both. The comp note is blamed, never the written melody.
- **Missing** (free roles whose demand is a chord, Q5): the span's events do not hold the chord's defining tones by quality (owner 2026-12-17): **maj / maj7 / 6** = the 3rd + (the 7th or the 6th) — Cmaj7 as E–A–D (3–6–9) is complete; **m7 / m6 / m(maj7)** on a tonic = the ♭3 + (the ♭7, the 6th or the 7th); **m7 as ii** = the ♭3 + the ♭7 (the 6th alone reads as the V7's 9th: colour, still complete when the ♭3 is there); **dominant 7** = the 3rd + the ♭7 (the 6th cannot replace the ♭7: that is a 6 chord, not a dominant); **7sus / 9sus** = the 4th + the ♭7; **m7♭5** = the ♭5 + (the ♭3 or the ♭7); **triad** = the 3rd; **named voicing types the classifier recognises keep their own demand** — So What / quartal on a minor chord (4ths stack of the Dorian, no 3rd needed, e.g. E–A–D–G–B on Dm7) and upper-structure triads over the guide tones; or the event has fewer than 2 pcs (a single note is not a voicing). Bass roles (the Solo piano Bass sub-area, stride's bass beats, a walking line) are not chords: their single notes are judged by the bass rule (the root or the written bass, approach notes per §6.4), and in stride the span's union (bass + the chords on 2 and 4) supplies the guide tones.
- **Written demand** (written roles): `required` stays the written voicing's pcs, read from the events assigned to the written onset (as today's window does); the written type (`voiceLead.classify` shape) stays the demand. A different type played is reported ("You played Rootless B. This one is Rootless A."), through the diagnostic variant matcher (SPEC-DIAGNOSTIC-FEEDBACK §3); it never passes the item.
- **Extras in written roles:** colour notes (`available`, `altered`) beside the full written voicing are not wrong (Q3). Today `headDrills` and `stageGen` reject them.
- **Mic:** pcs only; the foreign allowance stays 1 per chord (`harmonyGrade` `fuzzy`).

### 7.3 Into the one scorer

The engine returns, per played note, `ok` / `wrong` and a class, and per chord `correct` — exactly the inputs `analyze.ts` (chord-set mode), `freeCompCheck` (`wrongHits`), `gradeHarmony` (`foreign`, `colour`) and `voiceLead.classify` (`kind`) compute today. The thresholds, the pass rules and `TakeMetrics` do not change. Only which notes are wrong changes, and only per the answered questions.

## 8. Feedback

### 8.1 Lines (in the one catalogue, `diagnose/lines.ts`; form of SPEC-DIAGNOSTIC-FEEDBACK §6.1)

One line, en ≤ 12 words, the type first, then what clashed and how to fix it (the never-a-bare-not-yet rule). Latin runs isolated in Hebrew; no isolate holds a list.

| Case | en | he |
|---|---|---|
| vx-avoid | Rootless B. F over Cmaj7 clashes with the 3rd. | ‏⁨Rootless B⁩. ‏⁨F⁩ מעל ‏⁨Cmaj7⁩ מתנגש עם הטרצה. |
| vx-avoid (fix, Why) | Use F♯ (♯11) or the 5th instead. | במקום זה: ‏⁨F♯⁩ (‏⁨♯11⁩) או הקווינטה. |
| vx-outside | Drop 2. D♭ is not in Cmaj7. | ‏⁨Drop 2⁩. ‏⁨D♭⁩ לא שייך ל־‏⁨Cmaj7⁩. |
| vx-contradiction | A over G7 clashes with the melody's A♭. | ‏⁨A⁩ מעל ‏⁨G7⁩ מתנגש עם ‏⁨A♭⁩ של המנגינה. |
| vx-missing | Bar 3, Dm7: no 3rd or 7th. | תיבה 3, ‏⁨Dm7⁩: אין טרצה ואין ספטימה. |
| vx-thin | Bar 3: one note. Play at least the 3rd and 7th. | תיבה 3: צליל אחד. נגנו לפחות טרצה וספטימה. |
| vx-type (written) | You played Rootless B. This one is Rootless A. | ניגנתם ‏⁨Rootless B⁩. כאן — ‏⁨Rootless A⁩. |
| vx-extra-hit (written rhythm) | Extra hit on beat 3. This rhythm has one. | מכה נוספת בפעמה 3. בקצב הזה יש אחת. |

Type names in Hebrew use the app's existing words: שלד (shell), בלי שורש (rootless), דרופ 2 / דרופ 3, קוורטלי. The table writes the Latin forms where the app shows them today; the builder takes the glossary form (`content/glossary.ts`).

A clean take shows no new line. Colour is shown only in Why and in the marks.

### 8.2 Why? expander

For the first wrong chord of the take: the voicing type and its notes by degree ("Rootless B: 7–9–3–5"), the rule in one sentence ("The 11 sits a half step above the 3rd: an avoid note."), the fix, and a replay of the chord with the clash marked. For a colour the learner used well, Why says it once ("♭9 ♭13 on G7: the usual colour into C minor.").

### 8.3 Marks and legend

Per note on the staff / keyboard of the take detail: chord tone, colour, approach, clash. Every set of marks has its legend. **This is a display change**: it needs a mockup approved by the owner before Phase 5, and Hebrew and English screenshots at 390 and 1280 px when built. v0.1 does not draw it.

## 9. Owner questions (pass rules are frozen; each change is the owner's decision)

Every question changes which notes are wrong. Looser means more clean takes; stricter means fewer. Each answer flips one flag after a shadow replay (§12).

1. **Q1 (stricter). Avoid notes in chart drills.** The chart drills accept ♮11 over maj7, over a non-sus dominant and over a major triad, because the whole scale is allowed (`chartDrills.ts:744`). Every other grader rejects them. **Recommended: reject them (named avoid note).**
2. **Q2 (looser). Altered colour on functional dominants.** ♭9 ♯9 ♯11 ♭13 on a dominant that resolves (V→I, secondary dominants, tritone sub) are colour in every role, into a minor target (the default colour, owner 2026-12-08) **and into a major target**. On static and backdoor dominants they stay as tolerant as today (MELODY_OK), and Why notes they are unusual. **Recommended: yes.** The major-target case rests on jazz practice (the altered dominant into a major I); the owner's 12-08 rule sets the default colour, not the limit.
3. **Q3 (looser). Available tensions the narrow tables reject.** 13 on m7, ♯11 on maj7, 9 on m7♭5 and the altered tensions of Q2 become colour in FREE roles only (free comping `freeCompCheck`, Solo LH from chord symbols, the harmony grade of free takes). **Owner 2026-12-17: written items stay exact** — an extra tension beside a written voicing (head drills, stage LH, Harmony steps) is wrong; the line names what was played. The shared-hands drills keep Siskind's palette as their demand (it is the lesson); the line says "colour, but this drill uses Siskind's palette". **Recommended: yes, palette kept.**
4. **Q4 (looser). Time.** In free-rhythm roles: re-voicing inside a span, approach chords in the last beat (chromatic, diatonic planing and the next chord's dominant, tritone sub or leading-tone dim7), resolving suspensions, and a cluster of 80 ms instead of 70. In written-rhythm drills an extra hit stays a miss, now named. **Recommended: yes, including the next chord's dominant.**
5. **Q5 (stricter). A voicing needs its defining tones.** In free roles, a span without the chord's defining tones by quality (§7.2: the 3rd + the 7th or the 6th on major and minor tonics; the 3rd + ♭7 on dominants; the 4th + ♭7 on sus; So What / quartal minor and upper structures by type), or a single note, is "missing". **Owner 2026-12-17: yes, with the 6th replacing the 7th on major and minor tonic chords.**
6. **Q6 (stricter, new). Contradictions.** Two versions of one degree sounding together (♮9 with ♭9, 13 with ♭13), within the voicing or against the melody, are a clash. No grader checks this today. **Recommended: yes.**

Not asked, because nothing changes: the reharm and hold-the-note verdicts (unknown context = today's table, T1); the written demand of every written drill; the 0.214 shared-hands ids (`sharedFrozen.ts`); the thresholds.

## 10. Tests

| Id | File | What |
|---|---|---|
| T1 | `tests/voicing/tensions.test.ts` | Table-driven: every family × context × 12 pcs against §4.2. Unknown context: for each quality and interval, `chord / guide / available / altered` ⇔ `MELODY_OK` (and `RB_Q.ok`, `holdsNote`) today — the deleted tables become fixtures in the test. Rows: G7→Cm (♭9 ♭13 default), G7→C (9 13), A7→Dm (V/ii), E7→Am (♯9 colour), D♭7→C and B♭7→C (♯11), Cmaj7 (F avoid), Dm7 (G and B available), Em7 in C (F avoid), Bø (C avoid), G7sus4 (B avoid unless resolving), C°7 (whole-step tensions). All 12 keys. |
| T2 | `tests/voicing/chordScales.test.ts` | `chordScales(c, {})[0] === autoScale(iv)` for every `iv` the catalogue produces (the old function kept as a fixture in the test). |
| T3 | `tests/voicing/classify.test.ts` | Rootless A vs B for maj7, m7 and dom7 in all 12 keys; two-hand A / B; shells (4 kinds); close, drop 2, drop 3 in every inversion; quartal and So What; sus and 9sus4 as F/G; the five named upper structures; spread; tritone sub over G7; the Em7♭5 / C9 ambiguity resolved by the chord. |
| T4 | `tests/voicing/timeline.test.ts` | 80 ms clusters; a slow roll read as one voicing; two voicings of Cmaj7 in one bar (free: right; written rhythm: extra hit, named); a chromatic approach (D♭m7 → Cm7) and diatonic planing (Em7 shape → Dm7) in the last beat; a passing dim7; a 4→3 suspension; an anticipation in the last 8th; a late change (⅛ beat); an approach in a 1-beat span refused; an approach with no X sounded refused; a later-struck avoid note still wrong. |
| T5 | `tests/voicing/judge.test.ts` | Each verdict class and its line case; colour never wrong; missing guide; contradiction with the melody (the comp blamed); mic pcs-only path and its fuzzy allowance. |
| T6 | `tests/voicing/writtenRegression.test.ts` | Every catalogue item with `chordSets` (and every voice-leading item through `classify`): a take that plays exactly the written notes is clean under the engine and gets the same `TakeMetrics` as today. |
| T7 | `tests/voicing/flags.test.ts` | With every Q-flag off, the engine's verdicts equal today's on the existing grader tests (`chartDrills`, `drills`, `ctxDrills`, `gigDrills`, `harris2`, `canonWave2/3`, `dimColours`, `handSplit`, `auditScales`, free-comp and harmony-grade tests). Each flag then changes only the cells its question names. |
| T8 | `tests/sharedFrozen.test.ts` | Unchanged, must pass. |
| S1 | `tests/voicing/adversarySim.test.ts` | Random notes: 10,000 seeded takes of 3–5-note clusters at random times over random charts (ii–V–I, blues, rhythm changes, a minor ii–V–i): **0 passes**. All 12 pcs at once: never passes. A drone (one voicing held through the chart): never passes a chart with a functional dominant. Colour spam (every pc but the avoid notes, on every beat): fails on missing-guide or contradiction where present. Approach farming (an approach chord in every beat): no more than one per span counts. One chord late throughout: fails. A genuine comper (rootless A/B alternating, altered dominants, re-voicings, approach chords): passes ≥ 0.95. |

Run the related files in UTC and local time (`TZ=UTC`). The constants are read from the module, never hard-coded in the tests.

## 11. Wiring and build order

### 11.1 Wiring per grader

| Grader | Change | Flag / Q |
|---|---|---|
| `analyze.ts:287-317` chord-set mode | the ±½-beat window becomes the timeline (§6); `allowed` becomes `tensionsOf` + the written `required`; the melody add-ons (`colorDrills.ts:541`, `ctxDrills.ts:508`, `gigDrills.ts:528`, `generate.ts:5215, 5916`) become `ctx.melody` | Q1–Q6 |
| `chartDrills.ts:743-749` `allowOf` | deleted; `ChartEv.allowed` filled from `tensionsOf` | Q1, Q2 |
| `stageGen.ts:375-377`, `headDrills.ts:287, 294` | `allowed` from `tensionsOf` (colour extras) | Q3 |
| `takeSpots.ts:140, 263` | reads the engine's per-note class instead of `allowed` / `required` | — |
| `harmonyGrade.ts:67-95` | `allowed` and `foreign` from `tensionsOf`; windows from the timeline | Q2, Q3 |
| `soloPiano.ts:497-533` `freeCompCheck`, `freeCompAnalyze.ts` | `inChord` deleted → `judgeEvent`; hits from `timeline` (80 ms); anticipation rule unchanged | Q2–Q5 |
| `soloPiano.ts:556-585`, `voiceLead.ts:250-262` shared hands | palette stays the demand; the four Siskind rules unchanged; the type reported | — |
| `voiceLead.ts:228-299` `classify` | shape tests move to `classifyVoicing`; `typePcs` stays the demand; `wrongPcs` gets the class | Q3 (extras) |
| `reharmRules.ts` `RB_Q.ok`, `rbHolds`, `readRuleChord`, `ustRead` | `ok` columns deleted → `tensionsOf(…, unknown)`; readers fold into `read.ts` / `classify.ts` | none (T1) |
| `theoryPlay.ts:186-194` `MELODY_OK`, `holdsMelody`; `commonTone.ts:159, 174` | deleted → `tensionsOf`, `readChord` | none (T1) |
| `chordFinder.ts:44` `identifyChord` | → `readChord({ exact: true })` (ChordBuilder, strum frames) | none |
| `ruleCards.ts:108`, `improvRules.ts:326` `autoScale` | deleted → `chordScales()[0]` | none (T2) |
| guitar comping (`guitarAnalyze.ts:209` `normalizeGuitarTake`, then the chord-set mode) | the strum clusters (its own strum window) are the events; then the same engine; mic → pcs only | Q2–Q5 |

### 11.2 Build order (one engine owner at a time)

1. **Phase 1, tables, no verdict change:** `chord.ts`, `tensions.ts`, `chordScales`; delete both `autoScale` copies, `MELODY_OK`, `RB_Q.ok`, `holdsNote`. T1, T2.
2. **Phase 2, readers, no verdict change:** `read.ts`, `classify.ts`; delete both `identifyChord`s and `ustRead`. T3.
3. **Phase 3, judge in shadow:** `judge.ts` wired into every grader of §11.1 with every flag off; the new verdict is logged beside the old one in the take detail. T5, T6, T7.
4. **Phase 4, timeline in shadow:** `timeline.ts` replaces the windows, flags off. T4, S1.
5. **Shadow replay (§12)**, then one commit per answered question that flips its flag.
6. **Phase 5, lines, Why and marks:** catalogue cases; marks after the owner approves the mockup; screenshots.
7. **Phase 6:** guitar comping wiring.

## 12. Calibration and the resolution gate

- `churn.py 7` (2026-12-16): no constant re-tuned twice; 9 of 804 commits re-opened a rule; verdict "diminishing returns likely". This spec is a new engine asked for by the owner, not a re-tune, but each flag is still a rule change, so each one waits for data.
- **Shadow replay:** before a flag flips, replay the owner's recorded comping and LH takes (the calibration accounts, take-detail rows that keep the notes) under both verdicts, and give the owner the table: takes whose verdict changes, by question, and the learner-facing delta (takes and sessions to the next tempo step).
- **Cost (estimate):** about 6 agent phases; about 14 test files touched (§10, T7's list).
- **Safety net:** the per-note verdict feeds the frozen pass rule; promotion rounds and the cold-session rule still catch lucky passes. S1 is the guard against loosening too far.
- Constants: `CLUSTER_MS = 80` (owner brief), anticipation ½ beat (today's rule), late ⅛ beat (**guess**), approach resolution ¼ beat and one beat (**guess**), minimum 2 pcs per event (Q5). All exported from `voicing/timeline.ts`.

## 13. Spec checklist (spec-check §1)

1–6. **Measurement:** the evidence unit stays the take; pass rules, tiers, `creditOf` and `promote()` unchanged; only per-note correctness changes, per Q1–Q6. Challenge: n/a (no tempo or level rule here).
7. **Courses:** keys (all LH roles and comping); guitar (comping, mic pcs only); bass: n/a in v0.1 (walking lines are single notes; the approach rule in §6.4 is ready for a later bass pass); voice, drums, ear: n/a (no chords played).
8. **Modules:** key session, By topic, daily workout blocks, level test (Solo piano and Comping sections), rounds, the chart player's hard-bar coach (its "missed voicing" fault reads the engine): all through the graders of §11.1. My song, licks, games: n/a, except ChordBuilder naming (exact mode, unchanged).
9. **Inputs:** MIDI full; mic pcs only, type "not measured"; none: n/a.
10–14. **Journeys:** beginner roles are written (shells, guide tones), so nothing changes for them but clearer lines; a strong player is no longer marked wrong for altered colour (Q2, Q3); teacher view shows the same line in take detail; no state, so offline and reload are unaffected.
15. **Gaming:** S1 (random, drone, colour spam, approach farming, late). By design, any cluster of non-avoid chord-scale notes with a guide tone is a voicing.
16. **Held back wrongly:** rolled chords (sounding set), mic (pcs only, fuzzy 1), a melody note dipping below the split (the analyze "own" rule keeps it the melody's), the sustain pedal (ignored).
17. **Constants:** §12.
18–19a. **Display:** marks need a mockup and screenshots (§8.3).
20. **No two layers:** deleted — `autoScale` ×2, `MELODY_OK`, `holdsMelody`, `holdsNote`, `RB_Q.ok`, `rbHolds`, `commonTone.identifyChord`, `chordFinder.identifyChord`, `ustRead`, `freeCompCheck.inChord`, `chartDrills.allowOf`, the per-drill melody add-ons. A guard test greps that none comes back.
21. **Amendments:** §14.
22. **Owner principles checked:** dominant tensions (12-08), canon piano decisions (12-07: A/B shapes, quartal, iii 11), only verified theory, diagnostic feedback, never a bare not-yet, compact feedback, symbol legend, pass rule frozen, one engine, no two layers.

## 14. Amendments to other specs

- **SPEC-DIAGNOSTIC-FEEDBACK v12.5 §6.2:** the `vx-*` cases of §8.1 join the catalogue; the voicing type is a candidate variant for the matcher.
- **SPEC-SOLO-PIANO v0.6:** every LH sub-area (Bass, LH harmony, Harmonize, Chord melody) and Comping is graded through this engine.
- **SPEC-HARMONIZE / SPEC-REHARM:** the `RB_Q.ok` columns and `MELODY_OK` are replaced by `tensionsOf` with an unknown context (no verdict change).
- **SPEC-CHART-PLAYER v1.1:** the "missed voicing" hard-bar fault reads the engine's span verdict.
- **SPEC-VARIATIONS:** the dominant-colour axis takes its default colour from `chordScales` (§4.3).

## 15. Self-review

**Round 1 (holes, adversarial learner) — fixed in v0.1:**
- Approach farming: one approach per span, only in the last beat, the chord must sound first, no approach in a 1-beat span (§6.4).
- Single-note "voicings" passed the guide rule; added the 2-pc minimum (§7.2, Q5).
- The unknown context could have moved reharm verdicts; it is defined as the union and pinned to today's tables (T1).
- Siskind's shared-hands palette would have been loosened by Q3; it stays the drill's demand (D10).
- The mic cannot read voice order; the type is "not measured" there (§5).

**Round 2 — fixed in v0.1:**
- A rolled chord split into events would have lost its type; the type now reads the sounding set (§6.1).
- A written comping rhythm would have been loosened by re-voicing; extra hits stay misses in written-rhythm drills (§6.3, Q4).
- `chordScales` could have changed the improvisation rule cards that read `autoScale`; `[0]` is pinned to it (T2).
- Q5 would have marked the Bass sub-area's single bass notes and stride's bass beats as missing; Q5 now applies only to roles whose demand is a chord, and stride reads its span union (§7.2).
- The contradiction rule could have fired on the learner's own improvised RH line; it reads only the written melody (§7.2).
- Written drills could have lost track of which event carries the written voicing once re-voicing is allowed; `required` is read from the events at the written onset (§7.2).
- Open, for the owner: Q1–Q6. Unverified and kept out of the defaults: ♭9 / ♭13 on non-functional dominants (stay tolerant, named only in Why); the V7/ii split (default ♭9 ♭13 kept).

## Change log

- v0.1 (2026-12-16): first draft for owner review.
