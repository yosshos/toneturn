# SPEC-EXERCISE-GLYPHS v0.1 (2026-12-22): the exercise signature, 3–4 glyphs that say what to play

Doc status: draft — v0.1: first draft from the owner's request of 2026-12-22 (he skips the text and looks at the marks); spec and mockup only, no app code; 6 owner questions with defaults (§12) (2026-12-22)

## תקציר בעברית

בכל תרגיל פסנתר תופיע "חתימה": הסולם בטקסט גדול, ומתחתיו עד 4 סימנים בסדר קבוע: **סוג התרגיל · ידיים ותנועה · וריאציה · טווח**. צבע רק לידיים (שמאל סגול, ימין טורקיז, כמו בדיאגרמת הקלידים); כל השאר נבדל בצורה. שורת טקסט קצרה נשארת, ולחיצה על "?" פותחת מקרא. יד שמאל תמיד משמאל, גם בעברית. הסימנים נגזרים מנתוני התרגיל (לא נכתבים ידנית), וכל כלי מקבל רישום משלו: סימן משותף כמו "סולם" זהה בגיטרה. מוקאפ: `glyphs-v1.html`.

## 1. The grammar

A signature is: **the key** (large text, as today's run header) + **up to 4 glyphs in fixed slots, in a fixed order** + **one short text line**.

| Slot | Says | Colour | Always present |
|---|---|---|---|
| 1 TYPE | what kind of material | ink | yes |
| 2 HANDS + MOTION | which hand(s), and how two hands move | the hand tones `--kd-lh` #6d28d9 (left), `--kd-rh` #0f766e (right); a resting hand is a dashed grey outline | yes |
| 3 VARIATION | the one change that alters what the fingers do | ink | when one applies |
| 4 RANGE | octaves | ink, the number drawn inside | when the spec has `octaves` |

- An empty slot collapses (no placeholder). Slot order follows reading direction (start → end), so in Hebrew TYPE is rightmost.
- The glyph set is a new set in the LineIcon style: 24 × 24 grid, stroke 1.8, round caps, `currentColor`; noteheads are the app's −20° tilted ellipse. LineIcon.tsx says exercises never use chrome icons. So this set lives in its own registry, `ExerciseGlyph`, and never mixes with LineIcon (Q1).
- The short text line is the signature spelled out ("Scale · hands together, parallel · 2 octaves"). It keeps the facts glyphs cannot hold: the scale quality, the inversion number, the progression (`<bdi>ii–V–I</bdi>`), the voicing name, the style and the tune.

## 2. Inventory (derived from the registry by a script)

Source: `catalog()` filtered by `instrumentOf(f.id) === 'piano'`, every `LevelDef.specs` template, each generated once (`generate`). That gives **4,454 specs, 1,197 kinds and 70 families**. The script is in the scratchpad (`glyphs/classify.py` over `glyph-inv.json`, written by a temporary vitest walk). The build turns it into `tests/exerciseSignature.test.ts` (§10).

**TYPE** (from the family, with 7 kind or title exceptions):

| Value | Specs | Families (main) | Glyph |
|---|---|---|---|
| melody (harmonised melody, piece) | 1083 | k-tune, k-harm, k-tex, k-classic, k-gig | quaver |
| scale | 859 | scales, k-modes, k-mmhm, k-switch, control, jazz `jscale`, k-sharm `hl` | staircase |
| progression | 823 | k-cadlib, cadences, k-vl, k-keys, k-reharm, k-rbr, harris, k-sharm | two stacks + arrow |
| line (lick, bebop, Harris line) | 520 | k-keylick, k-harrisline, k-hlfast, k-bebop, k-vocab, k-ctx, k-theory, k-phrase, jazz | wave + end note |
| comping | 196 | k-comp, k-montuno, k-brazil, k-pop, k-gospel, k-organ, k-souljazz, voicings `comp` | stack + hits |
| chord, voicing | 178 | voicings, k-dimcol, k-sixdim, k-tpair, k-ctone, k-mediant, arpeggios `blocked` | stack on a stem |
| finger | 161 | fingers, k-first, k-indep | 5 dots, one lifted |
| left-hand pattern | 139 | accomp, k-lh, k-nola | low note, high stack (stride) |
| improvise | 122 | k-istage, k-solo, k-impro | wave + spark |
| arpeggio | 97 | arpeggios `arp`, `broken` | dots joined by leaps |
| rhythm | 78 | k-rhythm, k-odd, advanced `poly`, k-indep "against" | beamed pair |
| by ear | 66 | k-ear | ear |
| sight-reading | 59 | k-read | staff + note |
| octaves, double notes | 52 | advanced, k-keyx | two joined pairs |
| pedal | 21 | k-pedal | Ped. bracket |

**HANDS + MOTION** (`part` ?? `hands`, then `motion`): both hands in different roles 1823 · right 1064 · left 993 · parallel 411 · a 3rd / 6th / 10th apart 77 (26 / 26 / 25) · contrary 76 · formula 6 · left + top note 4. "Parallel" is any two-hand scale, arpeggio, finger or octave item with no `motion`. "Roles" covers every other two-hand item.

**VARIATION** (spec fields; voicing type, ornaments and approach come from the title, §11 G1). Counts are for any occurrence, then for the one shown under the §3 order:

| Value | Any | Shown | Glyph or text |
|---|---|---|---|
| swing | 763 | 345 | glyph: long and short bounce |
| drop 2 / drop 3 | 433 | 429 | glyph: the top note dropped |
| shells | 214 | 210 | glyph: two notes, open middle |
| enclosure | 202 | 202 | glyph: two dots close in on the target |
| with the band | 180 | 87 | glyph: drum |
| inversion | 157 | 156 | glyph: stack + turn arrow; the number goes in the text line |
| rootless | 148 | 145 | glyph: stack, dashed root crossed out |
| approach notes | 144 | 144 | glyph: grace dot curving into the target |
| guide tones | 141 | 116 | glyph: two smooth lines |
| two-hand voicing | 83 | 81 | glyph: stack split by a dashed line |
| trill, ornament | 44 | 42 | glyph: zigzag |
| pedal marks | 24 | 24 | glyph: the TYPE pedal bracket |
| staccato | 21 | 21 | glyph: note + dot under it |
| one even dynamic (p, mf, f, pp, ff) | 19 | 19 | glyph: italic *mp*; the real mark goes in the text line |
| crescendo, diminuendo | 15 | 15 | glyph: hairpin |
| legato | 12 | 12 | glyph: slur |
| dotted rhythm, portato, rubato, accents, terraced | 4, 3, 3, 2, 2 | — | **text only** (under 5 specs each) |

**RANGE**: none 3955 · 2 octaves 251 · 1 octave 161 · 4 octaves 57 · 3 octaves 30.

**Text only, never a glyph:** the key and its quality (major, harmonic minor, 18 scale types), voicing names other than the 5 above, the progression, the style, the tune and its bars, tempo, level, the hand split numbers (1+3, 2+2), the clave side.

The result is 230 distinct glyph rows over 1,197 kinds. The largest group is "progression · both hands, roles", with 115 kinds that the text line tells apart.

## 3. More than 4 apply

1. TYPE and HANDS are never dropped.
2. VARIATION shows one value, the first that applies in this order. The order puts what changes the notes first, then the touch, then the feel: enclosure, approach, inversion, rootless, shells, drop, two-hand, guide tones, ornament, staccato, legato, portato, accents, crescendo, terraced, even dynamic, dotted, pedal, rubato, swing, band.
3. When RANGE is empty and a second variation applies, it takes slot 4 (335 specs have two variations, 32 have three). That keeps 4 glyphs at most.
4. Everything else goes in the text line. Nothing is shown twice.
5. A take-level variation (an axis from `variationAxes.ts` chosen for this take: register, rhythm, hand split, licks, colour, route) replaces slot 3 for that take only. The item's own variation moves to the text line.

## 4. Accessibility

- The group has `role="img"` and an `aria-label` that is the text line in full. Each `svg` is `aria-hidden`.
- Colour-blind safe: a hand is read by its **position** (left hand at the left), its **thumb side** and the **dashed resting hand**, never by colour alone. Contrary and parallel differ by line angle, not by colour.
- Sizes: 40 px glyph in a 52 px tile on the take screen. At widths under 360 px it is 34 px in a 46 px tile: 4 tiles + "?" = 254 px, inside 288 px at 320 (mockup screen 11–12, no overflow). Lists use 24 px with no tile.
- Contrast: ink #1e1033 on #f5f0fc; the hand tones pass 4.5:1 on #f5f0fc.
- The "?" tile is a 52 px button ("What the marks mean" / "מה הסימנים"). It opens a bottom sheet that lists this exercise's glyphs with their names and slots. The full sheet is in Settings · Help. This is the legend rule from CLAUDE.md.
- No glyph moves; nothing animates.

## 5. RTL

- The slots follow reading direction; **the inside of every glyph never mirrors** (`direction="ltr"`, no `scaleX(-1)`). The left hand stays left, staircases rise left to right as the keyboard does, and the range bar keeps its number upright.
- The key is a `<bdi>`, and so are progressions, bar ranges and tempos in the text line. No isolate holds a list.

## 6. One registry seam per instrument

```ts
// src/ui/exerciseGlyphs/registry.ts (build)
type SlotId = 'type' | 'hands' | 'variation' | 'range';
interface GlyphDef { id: string; slot: SlotId; svg: string; name: T2 }       // svg = inner 24 × 24 markup
interface SigRegistry { glyphs: Record<string, GlyphDef>; signature(d: Drill): SigValue[] }
export const SHARED: Record<string, GlyphDef>;   // scale, arpeggio, chord, progression, line, improv, rhythm,
                                                 // reading, ear, melody, comping, and every VARIATION and RANGE glyph
export const SIG: Record<Instrument, SigRegistry>; // piano now; guitar, bass, drums, voice add their own
```

- A shared id draws the same everywhere: guitar "scale" is the piano staircase.
- An instrument adds only its own ids. Piano has the hands, pedal and finger glyphs. Guitar would add a picking hand, a string set and a position. Drums would add limbs and a sticking. Voice would add breath and a vowel. An id may not be redefined.
- `signature(d)` reads `d.spec` (+ `d.asked`), the family table and the generated drill. It never parses titles once §11 G1 is built.

## 7. Where it appears

| Surface | Size | What |
|---|---|---|
| Take screen (run header, Drills.tsx) | 40 | under the key, above the tempo line; "?" at the end |
| Item rows (the step sheet's list, Drills rows) | 24 | under the item title, text line below |
| Level test probe | 40 | same header; the probe does not hide what to play |
| Daily workout (the handoff card and the take) | 24 / 40 | as the list / as the take |
| Path | — | the node keeps its Paper family glyph (path-step-symbols). The step sheet rows show the 24 px signature. |
| Brief (gate) page | 40 | with the "?" legend open once, the first time a glyph appears |

## 8. Mockup

`glyphs-v1.html` is in the scratchpad `mockups/` folder, with 12 screens (Hebrew and English): the take screen, the legend sheet, the item list, 14 real exercises, the full glyph sheet at 40 and 24, and the take screen at 320. **Differences from the app:** the staff is a placeholder, not the real Staff renderer. The run header is a reconstruction of the live one (the back row, the key, the tempo line and Pause), not a capture.

## 9. Glyph review (24 px, 2 rounds)

Round 1 fixed four things. Chord noteheads merged into a blob, so they became spaced dots. Staccato read as a dotted note, so the dot moved under the head. Swing read as the letter "m", so it became two bounces, long and short. The hands were too small, so they became larger mittens and a single hand is drawn 1.3× bigger. Accent, dotted rhythm and rubato became text only. Round 2 fixed the legend's background exercise. **Still weak at 24 px:** the hands with motion lines (they read at 40; at 24 the thumbs vanish), shells next to two-hand, drop, finger next to left-hand pattern, and the 3 / 6 / 10 digit inside "apart".

## 10. Coverage test plan (`tests/exerciseSignature.test.ts`)

1. Every piano spec of `catalog()` gets a signature with a TYPE and a HANDS glyph, and no unknown family (today 0 unknown).
2. No signature has more than 4 glyphs. A glyph id appears once per signature.
3. **Uniqueness:** two different items share an identical signature *and* text line only when they differ in nothing but key or tempo. The test compares the signature with the text line, the key removed, against the item id with `key` and `tempo` removed. The glyphs alone are expected to repeat (230 rows over 1,197 kinds); that is what the text line is for.
4. Every glyph id has a name in en and he, and every id on screen is in the legend sheet.
5. Shared ids are equal across instruments (one `svg` string).
6. A snapshot of the per-value counts (§2), so a new family without a TYPE fails.
7. Screenshots: 1 Hebrew + 1 English per surface at 390, and the take at 320.

## 11. Gaps found

- **G1:** voicing type, approach and enclosure, ornaments and guide tones are known only from titles. The build adds a `sig` field to SpecTemplate or the family table for those 7 values (one field, read by the shared path). It does not parse titles.
- **G2:** "roles" (1823) hides what each hand does. If the owner wants it, slot 2 could show the left hand's job (bass, shell, comp) as a small mark on the left mitten (Q4).
- **G3:** `motion` is unset on two-hand items outside scales and arpeggios. "Parallel" is inferred from the TYPE.

## 12. Owner questions (defaults applied)

1. A third icon set (`ExerciseGlyph`), apart from the chrome LineIcons and the Paper family glyphs. **Default: yes, line style.**
2. Swing as a variation glyph (763 specs). **Default: yes, lowest in the order, so voicings show first.**
3. The text line stays under the glyphs on the take screen. **Default: yes, one line; it may be hidden in the item list later.**
4. Show each hand's job on "roles" items. **Default: no, not now; the text line says it.**
5. Mittens for hands (not a handprint or the letters L / R). **Default: mittens, thumbs inward.**
6. The first time a glyph appears, the brief page opens the legend once. **Default: yes.**

## Owner 2026-12-22: monochrome

All glyphs use one theme ink (currentColor), hands included (no colour overload). This replaces every hand-colour rule above: hands read by shape, position and fill (playing = solid, resting = full-size dashed). Piano is judged on a wide screen first (56px on the take screen, never under 48).

## Owner 2026-12-22: final set approved (overrides every drawing rule above)

- The library is `design/exercise-glyphs/` (44 glyphs, `registry.json`): the ONE source for exercise glyphs in EVERY course. Built as one registry in the app; no screen or course draws its own.
- Hand drawing = which hand plays. Keyboard = how two hands relate (parallel, contrary, roles). Finger exercise = keyboard with five dots, one raised. "Hands separately" has no glyph (the single hand says it).
- The signature comes from the generator's `sig` field (AUDIT-UNIFY-FINAL W12), never from titles.
- Shown on: take screen, drill lists, level-test probe, daily workout, by key, by topic. Wide screen first (56 px). A short text line stays; a tap opens the legend.
- Other courses reuse the shared ids (`courses: all`) and add their own glyphs to the same registry.

## Built 2026-12-22

- Registry: `node scripts/exercise-glyphs.mjs` writes `src/engine/registry/exerciseGlyphs.gen.ts` from `design/exercise-glyphs/`. A course adds a drawing and a row, then runs it.
- `Drill.sig`: written once, in `src/engine/registry/exerciseSig.ts` (`withSig`, called by `generate()`, the lick and phrase builders and the exercise creator). It reads the family, the kind, the option, the rule cards and the notes; never a title. A new kind adds a row.
- A take adds its own to its item (`takeSig`): free time, a voicing route, another register, staccato, swing.
- Screen: `ExerciseSignature` (`src/ui/kit/signature.tsx`), the only component that draws an exercise glyph. A tap opens the legend.
- Sizes: before the take 56 px in tiles of 72; while it plays 48 px in a 52 px line; list rows 36 px from 1024 px wide, 28 px under it; a phone 40 px (28 px under 700 px of height).
- The formula pattern is parallel, then contrary: it shows both hand glyphs (the one drill with two).
- A tune's left-hand or two-hand voicings (roots, shells, rootless, drop 2, reharmonized) show Progression, not Melody.
- Text only: the key and its quality, the progression, voicings other than the glyph set, dynamics, portato, ornaments, dotted rhythms, the clave, tempo and level.
- Tests: `tests/exerciseSig.test.ts`, `e2e/exerciseSignature.spec.ts`.
