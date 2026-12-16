# Skill map: axes ranked by content, Time on its own measure, Repertoire beside rank (v7.2, 2026-12-16)
Doc status: canonical — v7.2 (2026-12-16) files the Solo piano axis as four sub-areas by the LH's role and moves the harmonize families from Harmony to Solo piano (SPEC-SOLO-PIANO v0.6 §10; text only, the code follows its build list); v7.1 (2026-12-15) re-files four §3.6 rows by SPEC-SOLO-PIANO v0.4 §1.3; owns the skill-map axes; read with SPEC-PROGRESS-MODEL §13 A-SM-1…9, which win where they differ (2026-11-30)

**Inputs.** docs/AUDIT-SKILL-MAP.md, docs/RESEARCH-SKILL-TAXONOMY.md, docs/RESEARCH-SKILL-TERMS-I18N.md, SPEC-HOLISTIC-2 v19 §1 (v20 direction: REVIEW-HOLISTIC-round20, N1L adopted as H21), RESEARCH-TOP-TIERS v13, docs/REVIEW-SKILL-MAP-round1.md, -round2.md, -round3.md, -round4.md (all not clean), docs/AUDIT-FRESH-ITEMS.md (novelty rule R1–R5) and docs/SPEC-DAILY-ALLOCATION.md v1 (DA: the daily time split, under review). v7 aligns §5.3 and §6 with the two new documents (§0.6). File:line references were checked against `redesign-v2` at 061d9acc (0.149.1) on 2026-11-29. The workout numbers in §6.2 come from running the real `suggestWorkout` (workout2.ts:226) over 10–45 minutes × reviews due, in a throw-away script.

**What is built today, and what this spec builds on.**
- SPEC-HOLISTIC-2 step 1 is **not** built. `passedAt`, `cellPass`, `rankHW`, cold flags, counting cold checks and the tier guard exist only in the harness (`src/engine/measure/sim/`). The app has the warm level pass `itemPass` (ladder.ts:41: 3 clean takes at ≥ 95 % of a target on ≥ 2 days, from `ItemState.passLog`, which keeps 60 entries, ladder.ts:157–158).
- 0.148.0 already scopes the channel counts to the course (`channelCounts` / `channelProfile` take `families`, channel.ts:46, :61) and draws the Ear and Voice radars from `courseAxes` (Stats.tsx:441, SkillMap.tsx:126).
- The spec ships in two stages behind one API (§4.7): **Stage A** ranks by content tier from sticky warm pass records, without the guard; **Stage B** switches to cold passes and the guard. Stage B depends on the SPEC-HOLISTIC-2 amendment in Appendix A (including §1.15: a migration, not a wipe, because real users will exist) and a harness re-run (A.7).
- **Nothing ships before its source exists.** The band condition waives itself at any tier with no band-capable exercise (§4.4); feeders that need new content are listed as content work (§6.4).

---

## 0. Decisions and changes

### 0.1 Owner decisions (2026-11-29, binding)

| # | Decision | Where |
|---|---|---|
| D1 | Every axis is ranked by **content tier**, not speed (Technique too since owner 2026-12-15: no 2nd-best sub-area rule; a gating sub-area with no pass blocks the area level, SPEC-REHARM D1) | §4 |
| D2 | Piano Comping splits into **Comping** and **Solo piano**; guitar gets **Chord-melody** | §2, §3 |
| D3 | Tunes, licks and pieces leave rank; a **Repertoire** list sits beside it | §7 |
| D4 | **Time** has its own measure, never a share of other axes | §5.1 |
| D5 | Guitar and bass scales sit under **Technique** | §3 |
| D6 | Improvisation is fed by the workout's improvisation block; line rungs open before T5. Rank comes only from rule-checked lines and unseen material; the block score shows as **current form** | §4.6, §6 |
| D7 | A short **Sight-reading / By ear** dose joins the daily workout (now hosted by SPEC-DAILY-ALLOCATION) | §6, DA §7 |
| D8 | "Dynamics" becomes **Touch**: piano over MIDI only; over the mic "not measured" | §5.2 |
| D9 | Research refinements: Theory its own Ear axis (Memory, Expression folded); "with the band" a condition (≥ 1 band take per tier on Comping and Time from T2); guitar "Rhythm & groove" → Comping + its own Time; transcription tops By ear; quick study a Sight-reading tier type; voice gains Sight-reading and Improvisation (scat); drums keep time inside Grooves; no ranked axis for style, composition, expression | §2, §3 |
| D10 | **Axis-name policy per locale:** en, he, es, pt-BR, fr, de, it show the English name; ja and ko the local name with the English term as a small second line; zh the native Chinese term, English second. Each list in one script. RTL wraps English names in `<bdi>`. Definitions and all other copy translated | §1 |
| D11 | "Reading" is renamed **Sight-reading** everywhere | §1, §2 |
| D12 | The translated one-line **definition is always visible next to the name** | §8 |
| D13 | **Multi-axis model:** one PRIMARY axis per family (content counts there only); secondary measures by design (Time, Touch, By ear, Sight-reading); no secondary Comping | §3.0 |
| H21 (N1L) | (SPEC-HOLISTIC-2, 2026-11-29) the **non-tempo** over-placement correction needs ≥ 24 attempts on ≥ 8 offered days; tempo areas keep §1.3's tempo-area rule | §3.8 M5 |
| Q4 | `b-harrisline` stays under bass Improvisation | §3.3 |
| R2-S1 | a Technique nps rung passes at `rungTargetNps(t)`; `b-chord`, `g-harm-1` count at their home content tier on their axis | §4.3 |
| R2-S2 | no pretended feeders; the H block picks by content tier; a band source per exercise or a waiver; a band step in Stage A | §4.4, §6.2 |
| R2-S6 | Ear axes show **current form**, no T-number; rank waits for a linking study | §2.6 |
| R3-S1 | the band source is decided per exercise from the catalogue; the condition is waived at a tier with no band-capable exercise, and said so; the band is logged only when heard; no blocking before a source exists; a true "ready" state | §4.4, §5.1, §8.3 |
| R3-S2 | RESEARCH-TOP-TIERS §1.3: jazz-tagged material is core for every learner; the feeder table follows from it; non-jazz `g-rhythm` levels tagged | §6.2 |
| R3-S4 | Ear current form is difficulty-aware (Elo band word), never full, never a T-number; a lapsed learner sees their last form with its date | §2.6 |
| R3-S6 | the Stage B epoch is a migration, not a wipe; the Stage A point stays provisional until cold data confirms or corrects it | §3.8 M5, A.8 |
| D14 | **Novelty:** predictable, theory-derivable material (scales, arpeggios, standard patterns, any item whose notes follow from its name / key) earns **no** By ear or Sight-reading credit in any presentation; only novel material counts (new melodies, harmonies, voicings; progressions not practised or not practised for long) | §3.0, §5.3, §6.2 |
| R4-S1 | band condition bounded to tier t's own range; entry from max(`rankHW`, `ready`); per-device route; a speaker device never lifts `rankHW` for others; `bandCapable(time cell) = false` | §4.4 |
| R4-S2 | one keyless secondary pool per tier; `takeId` on all logs | §3.0 |
| R4-S3 | a named carrier with merge rules for the synced stores | §4.8 |
| R4-S4 | `voicings-17` shell options T7, anchored to `k-bebop-7` | §4.2 |
| D15 | (owner, 2026-11-29) the daily workout covers every axis by percentages at a learner-chosen pace; **SPEC-DAILY-ALLOCATION owns the time split**; this spec states each axis's constraints | §6 |

### 0.2 What changed from v1 (round-1 review)

Round 1 (S1–S10, 20 minor notes, Q10) was answered in v2; round 2 confirmed most of it. Its open parts are in §0.3.

### 0.3 What changed from v2 / v3 (round-2 review)

v4 answered round 2 (Technique rungs, H block, slot, thinned takes, `contentTierOf`, Ear, zeros at the epoch, Appendix A, level-test headers). Round 3 confirmed most of it; its open parts are in §0.4.

### 0.4 What changed from v4 (round 3 and the multi-axis clarification)

v5 added the multi-axis model (§3.0) and answered round 3 (band per exercise, H pick pool, real-workout slot, Ear Elo-band form, comping anchors, §1.15 migration, sticky records, referential gate). Round 4 confirmed most of it; its open parts are in §0.5.

### 0.5 What changed from v5 (round 4 and the novelty decision)

| Item | v6 answer |
|---|---|
| Novelty (D14) | derivable material earns no By ear or Sight-reading credit in any presentation; every channel feeder classified; channel credit only for novel content; the slot draws only novel items; the k-sharm hear-and-continue secondary is removed (§3.0, §5.3, §6.2). The exact novelty rule and the recency window are **pending docs/AUDIT-FRESH-ITEMS.md** (not landed yet) |
| S1 band | condition bounded to tier t's own range R; entry from max(`rankHW`, `ready`); `route` per device in `AxisRankInput`; a route-only waiver never lifts `rankHW`; `bandCapable(time cell) = false`; `g-guajeo-9`, `g-soul-6` added; `voicings-11` / `k-reharm-5` have no chart (§4.4) |
| S2 secondary pool | one keyless secondary pool exercise per tier on a channel axis, counted only with a primary-family attempt at that tier; `takeId` on every log; SM-MULTI-5 (§3.0, §5) |
| S3 storage | carrier named: reserved `ax:` rows in the existing synced drill-item table (`toneturn_drill_items`), no server migration; merge rules (union for records, max for high-waters, logs by `takeId`); `rebuildProgress` keep-list; SM-PASS-2 (§4.8) |
| S4 | `voicings-17` shell options T7, anchored to `k-bebop-7` (rung T7); `voicings-17` = 2 tier groups; profiles re-derived (§4.1, §4.2, §9) |
| Minor 1–17 | Appendix F |

### 0.6 What changed from v6 (AUDIT-FRESH-ITEMS and SPEC-DAILY-ALLOCATION)

| Item | v7 answer |
|---|---|
| Novelty | §5.3 now states AUDIT-FRESH-ITEMS R1–R5: the `played` channel (counts toward no profile, mix, XP or minutes); fresh = new shape key **and** new seed; fixed melodies fresh on first exposure only; fixed charts fresh again after ≥ 60 days (a judgement, not sourced); a heard demo forfeits fresh credit; transposed repeats never fresh. The feeder table carries the audit's supply numbers. Q14 resolved; Q16 added |
| C5 / C6 | re-scoped per AUDIT A.2: guitar / bass reading already generates; missing are a salt in `sightDrill` and the chart / progression generator; C6 = one shared `spec.seed` in `itemIdOf`, separate from `option` |
| §6 | now a reference to SPEC-DAILY-ALLOCATION: per-axis feeder constraints, the H block, line rungs, content work; "fed N days a week" derived from the preset; the v6 slot, its table and fallback withdrawn; Q13 resolved |
| Tests | SM-FLOW-1 / -2 aligned with DA-COV-1…5 and DA-FLOW-1; SM-NOVEL-1…3 restated on R1–R5 |

## 1. Label model (data-driven naming)

```ts
// src/engine/axes.ts
type UiLocale = 'en' | 'he' | 'es' | 'pt-BR' | 'fr' | 'de' | 'it' | 'ja' | 'ko' | 'zh';
interface AxisLabel {
  name: string;                                          // English, e.g. 'Comping'
  localName?: Partial<Record<'ja' | 'ko' | 'zh', string>>;
  def: Partial<Record<UiLocale, string>>;                // en and he required
}
function axisLabelFor(l: AxisLabel, loc: UiLocale): { main: string; sub?: string; def: string; isolate: boolean };
```

| Rule | Behaviour |
|---|---|
| en, he, es, pt-BR, fr, de, it | `main = name`, no `sub` |
| ja, ko, zh | `main = localName[loc]`, `sub = name`. **All or none per locale:** a locale ships local labels only when every axis of every course has one (test SM-LBL-2); otherwise that locale shows `name` everywhere, so a list never mixes scripts |
| `def` | `def[loc] ?? def.en` |
| RTL | `isolate = true`: the name in `<bdi dir="ltr">` (pattern at SkillMap.tsx:524); inside `def`, every Latin-script run (letters, digits, ♭ ♯, `-`, `/`) is wrapped in `<bdi>` by the renderer (e.g. "voicings", "drop 2", "stride") |
| Where | skill map list and radar (§8.1), Progress "by area" (§8.2), every `areaLabel` caller (Stats.tsx:285; TodayCards.tsx:193, ClassCharts.tsx:78–117, ProgressOverTime), promotion lines, level-test headers (§8.4) |
| ja / ko / zh values | proposed glossary in docs/RESEARCH-SKILL-TERMS-I18N.md (term table), reviewed by a native speaker before those locales ship; this spec fixes the structure and en / he |

---

## 2. Final axes per course

**Measurement kinds** (one rank unit per row; accuracy and timing are pass rules inside a tier):
- **speed rung** = an nps rung of a scale / arpeggio row on the instrument's own bench (`topRungs` / `rungTiers`, topLadder.ts:433, :453; passing at `rungTargetNps`, §4.3; benches in stages.ts:67–78; bass rungs only at the RSL steps T2, T3, T5, T8, `steps`). This is Technique's "speed tier"; rungs inside content axes (`b-chord`, `g-harm-1`) count only at their home tier there. `itemTier` / `tierOfNps` never rank (the bass bands are tolerance only, tierBounds.ts:14–19; drums have no nps table, `drillInst` tierBounds.ts:58);
- **content tier** = `contentTierOf` (§4.1); the item passes at its catalogue target (fixed tempo for fixed-tempo areas; tempo a sub-band for lines and walking, RESEARCH-TOP-TIERS §1.4);
- **timing statistics** = onset SD and IOI CV against `tierTiming` of the take's own tolerance tier (§5.1);
- **channel accuracy** = clean share of fresh sight / first-ear attempts under the reading-and-transfer pass test (SPEC-HOLISTIC-2 §1.6).

### 2.1 Piano / keys: 9 axes + Repertoire

| id | Name | def en | def he | Rank by | Pass rule | Data source |
|---|---|---|---|---|---|---|
| `technique` | Technique | Scales, arpeggios, fingers and both hands, at speed | סולמות, ארפג׳יו, אצבעות ושתי ידיים, במהירות | speed rungs + content tier of the other technique levels | level pass at the catalogue target, full click only (§4.3) | §3.1 |
| `touch` | Touch | Loud and soft, balance, articulation, the top voice, pedal | חזק וחלש, איזון, ארטיקולציה, הבלטת הקול העליון, פדל | content tier | touch goals met; MIDI only (§5.2) | `control`, `k-pedal`, lens cells |
| `time` | Time | Steady pulse and subdivision, with less and less click | דופק וחלוקה יציבים, עם פחות ופחות קליק | content tier | timing statistics; band take from T2 (§5.1) | time families + time cells |
| `harmony` | Harmony & voicings | Building and connecting chords: shells to rootless, drop 2, 6th-diminished | בניית אקורדים וחיבורם: משלדים ועד rootless, drop 2 ו־6th-diminished | content tier, fixed tempo | chord accuracy | §3.1 |
| `comping` | Comping | Voicings in rhythm behind a melody or a soloist | voicings בקצב, מאחורי מנגינה או סולן | content tier | chord accuracy + placement; `freeCompCheck` (soloPiano.ts:497) on free levels; band take from T2 | §3.1 |
| `solo` | Solo piano | Both hands alone: a bass line, left-hand chords, harmonizing a melody, chord melody | שתי הידיים לבד: קו בס, אקורדים ביד שמאל, הרמוניזציה של מנגינה, מנגינה באקורדים | content tier | accuracy + both hands' timing | §3.1 |
| `improv` | Improvisation | Lines over changes, by rules and on unseen changes | קווים על מהלכי אקורדים, לפי כללים ועל מהלכים חדשים | content tier of rule-checked line exercises + block transfer passes (§4.6) | rule checks | §3.1, `improvLog` |
| `byear` | By ear | Hear a phrase and play it back, up to transcribing a chorus | לשמוע משפט ולנגן אותו, עד תמלול של כורוס | content tier | channel accuracy, this course | `k-ear`, `k-phrase`, block R salted call, the ear dose (DA §7) |
| `reading` | Sight-reading | Play new music from the page at first sight; quick study at the top | לנגן מהדף מוזיקה שלא ראיתם; לימוד מהיר בדרגות העליונות | content tier (quick study = a tier type, `k-read-10`, `-15`) | channel accuracy, this course | `k-read`, control-11/12, the sight dose (DA §7) |
| `repertoire` | Repertoire | Tunes, pieces and licks you learned and keep up | שירים, יצירות וליקים שלמדתם ושומרים עליהם | none (§7) | — | §7 |

### 2.2 Guitar: 8 axes + Repertoire

| id | Name | def en | def he | Rank by | Pass rule | Data source |
|---|---|---|---|---|---|---|
| `technique` | Technique | Fretting, picking, legato, scales and arpeggios, at speed | לחיצה, פריטה, לגאטו, סולמות וארפג׳יו, במהירות | speed rungs (guitar bench) + content tier | as piano | §3.2 |
| `time` | Time | Steady pulse, subdivision, meters and riffs in time | דופק יציב, חלוקה, משקלים וריפים בזמן | content tier | timing statistics; band take from T2 | `g-meter`, `g-riff`, `g-prog` + time cells |
| `harmony` | Harmony & voicings | Chords, drop 2 / drop 3, voice leading, 6th-diminished on the neck | אקורדים, drop 2 / drop 3, הובלת קולות, 6th-diminished על הצוואר | content tier, fixed tempo | chord accuracy | §3.2 |
| `comping` | Comping | Rhythm guitar: voicings in rhythm behind a melody or a soloist | גיטרת ליווי: voicings בקצב, מאחורי מנגינה או סולן | content tier | accuracy + placement; band take from T2 | §3.2 |
| `chordmelody` | Chord-melody | Melody and chords together on one guitar | מנגינה ואקורדים יחד על גיטרה אחת | content tier (starts at T5: `g-cmel-1`, `-2` at G6) | accuracy + timing | `g-cmel`, `g-cmarr`, `g-solojazz` (`g-solojazz` sits in guitar Harmony T8 in RESEARCH-TOP-TIERS §4.2: a departure, listed for the harness re-run) |
| `improv` | Improvisation | as piano | as piano | as piano | rule checks | §3.2 |
| `byear` | By ear | as piano | as piano | content tier | this course | `g-ear`, `g-phrase` |
| `reading` | Sight-reading | Play new music from the page, in positions | לנגן מהדף מוזיקה שלא ראיתם, לפי פוזיציות | content tier | this course | `g-reading` |
| `repertoire` | Repertoire | as piano | as piano | — | — | §7 |

### 2.3 Bass: 6 axes + Repertoire

| id | Name | def en | def he | Rank by | Pass rule | Data source |
|---|---|---|---|---|---|---|
| `technique` | Technique | Plucking, fretting, scales, shifting, slap | פריטה, לחיצה, סולמות, מעברי פוזיציה, סלאפ | RSL material tier + speed rungs at T2 / T3 / T5 / T8 (RESEARCH-TOP-TIERS §2.3) | as piano | §3.3 |
| `time` | Time & groove | The pocket: steady time, feels and styles | הכיס: זמן יציב, תחושות וסגנונות | content tier | timing statistics (`pocketShare`, `barDrift`, `ioiDrift`, bassAnalyze.ts:132–195); band take from T2 | groove families + time cells |
| `lines` | Lines & harmony | Chord tones, walking lines and the form | צלילי אקורד, בס מהלך והצורה | content tier; tempo a sub-band | note accuracy on the beats | §3.3 |
| `improv` | Improvisation | Fills, solos and lines over changes | מעברים, סולו וקווים על מהלכי אקורדים | as piano | rule checks | §3.3 |
| `byear` | By ear | Hear a bass line or phrase and play it back | לשמוע קו בס או משפט ולנגן אותו | content tier | this course | `b-ear`, `b-phrase` |
| `reading` | Sight-reading | Play new lines and charts at first sight | לנגן קווים וצ׳ארטים שלא ראיתם | content tier | this course | `b-read`, `b-posread`, `b-up-read` |
| `repertoire` | Repertoire | as piano | as piano | — | — | §7 |

### 2.4 Drums: 6 axes (+ Repertoire when a source exists)

| id | Name | def en | def he | Rank by | Pass rule | Data source |
|---|---|---|---|---|---|---|
| `technique` | Rudiments | Strokes, rolls, rudiment families, brushes | מכות, גלגולים, משפחות רודימנטים, מברשות | rudiment-family content tier (§4.2); tempo orders levels inside a tier, never the tier | accuracy + evenness at the catalogue target | §3.4 |
| `coord` | Coordination | Four limbs, each with its own part | ארבע גפיים, כל אחת בתפקיד שלה | content tier | accuracy + timing | §3.4 |
| `grooves` | Grooves | Grooves, feels, styles and meters, in steady time | גרובים, תחושות, סגנונות ומשקלים, בזמן יציב | content tier | timing statistics (time folded in, D9) | §3.4 |
| `form` | Fills & form | Fills and set-ups that land on the form | מעברים והכנות שנוחתים על הצורה | content tier | placement against the form (drum landings) | §3.4 |
| `byear` | By ear | Hear a groove or a fill and play it back | לשמוע גרוב או מעבר ולנגן אותו | content tier | this course | `d-ear` |
| `reading` | Sight-reading | Rhythms and charts at first sight | קצבים וצ׳ארטים ממבט ראשון | content tier | this course | `d-read`, `d-notation` |

Drums have no Repertoire source today (`d-song` is form practice); the Repertoire line is hidden on drums until one exists (never "0").

### 2.5 Voice: 6 axes + Repertoire

| id | Name | def en | def he | Rank by | Pass rule | Data source |
|---|---|---|---|---|---|---|
| `pitch` | Pitch | Singing in tune: melodies, intervals, lines | שירה מדויקת: מנגינות, מרווחים, קווים | voice tier (§4.1) | the level's cents band per tier: T0–2 60 ¢, T3–4 45 ¢, T5+ 30 ¢ (SPEC-HOLISTIC-2 §1.7) | `progress.vocal` (progress.ts:167–182) |
| `time` | Time | Placing sung notes on the pulse | למקם את הצלילים על הדופק | voice tier | loose timing grade (`m.timing`); **no band condition yet** (no band source) | `v-time` + sung takes |
| `range` | Range & agility | Your comfortable range, breath, leaps and runs (never extremes) | המנעד הנוח שלכם, נשימה, קפיצות וריצות (בלי קצוות) | voice tier | pitch accuracy at the range or speed | §3.5 |
| `harmony` | Harmony | Holding your part against other voices | להחזיק את הקול שלכם מול קולות אחרים | voice tier | pitch accuracy against the part | `v-harmony`, `v-part` |
| `reading` | Sight-reading | Singing new music from the page | לשיר מהדף מוזיקה שלא ראיתם | voice tier | channel accuracy | `v-sight`, `v-quick`; fed by `sessionSightItem` in the strengthen block (DA §7) |
| `improv` | Improvisation | Scat over changes | סקאט על מהלכי אקורדים | voice tier | chord-tone checks of the scat grader (`scatChart`, voiceGrade.ts:542) for the `guide`, `landing`, `approach`, `tensions` modes; `motif` and `scale` levels feed form only; `trade` levels are coverage | `v-scat`, `v-scat2`, `v-impro`, `v-jazz1` |
| `repertoire` | Repertoire | Songs you learned and keep up | שירים שלמדתם ושומרים עליהם | — | — | §7 |

Voice top tier is T7 (Q11; tiers.ts:33).

### 2.6 Ear & theory: 5 axes (+ Improvisation)

Ear keeps Elo per skill (rating.ts), and SPEC-EAR-INTELLIGENCE governs the Ear level. The owner deferred grade claims from Ear data to a linking study (ear decision 2). So **an Ear axis has no rank, no T-number and no bar.** It shows **current form**: the band word of the confidence-weighted Elo of its skills (`band`, rating.ts:233), which tracks difficulty because the Elo update weighs item difficulty.

| Elo (`skillsValue`) | Form word en / he | Radar value |
|---|---|---|
| < 900 | Beginner / מתחילים | (r − 600) / 1000, clamped to 0.05 … **0.95** |
| 900–1099 | Developing / מתפתחים | same |
| 1100–1299 | Solid / יציבים | same |
| ≥ 1300 | Advanced / מתקדמים | same, never above 0.95 |

| State | Row en | Row he |
|---|---|---|
| never answered on the axis's skills | Not started yet · plays in: <feeder> | עוד לא התחלתם · מתאמנים בזה ב: <feeder> |
| answered, < 8 answers ever | Started · N answers so far | התחלתם · N תשובות עד עכשיו |
| answers in the last 30 days | Current form: Developing · 82 % right in the last 30 days · hardest: <topic> | הכושר הנוכחי: מתפתחים · 82 % נכונות ב־30 הימים האחרונים · הקשה ביותר: <topic> |
| no answers in the last 30 days (lapsed) | Current form: Developing · last practised 5 weeks ago | הכושר הנוכחי: מתפתחים · תרגול אחרון לפני 5 שבועות |

The radar caption reads "current form, not a grade" / "כושר נוכחי, לא ציון". The words reuse the path section labels (Path.tsx:50, :95). Rank waits for the linking study and SPEC-EAR-INTELLIGENCE's level (Q11).

| id | Name | def en | def he | Skills (rating.ts:25) |
|---|---|---|---|---|
| `melody` | Melody | Degrees, intervals, melodic dictation and memory | דרגות, מרווחים, הכתבה מלודית וזיכרון | degrees, intervals, pitch, dictation, sequences, transpose, expression |
| `harmony` | Harmony | Chord qualities, inversions, cadences, progressions, modes | סוגי אקורדים, היפוכים, קדנצות, מהלכים, מודוסים | chords, cadences, modes |
| `rhythm` | Rhythm | Rhythm dictation, tapping, tempo and meter | הכתבה קצבית, הקשה, טמפו ומשקל | rhythm-dictation, timing, tempo, meter, rhythm |
| `reading` | Sight-reading | Notes on the staff, sight-singing, reading rhythms | תווים על החמשה, שירה מהדף, קריאת קצבים | notes, sight, rhythm-reading |
| `theory` | Theory | Spelling, keys, functions and form | איות, סולמות, פונקציות וצורה | theory, form |
| `improv` | Improvisation | Answering and improvising over changes | לענות ולאלתר על מהלכי אקורדים | improv |

**Excluded on purpose:** `absolute` (ear decision 7), `instrument`, `timbre`, `singing`, `technique`, `agility`. SM-EAR-2 checks every skill in `SKILLS`. This replaces `EAR_AREAS` (snapshot.ts:85).

**Improvisation gate.** Improvisation on Voice, Ear and classical-focus instruments is shown when a style with improvisation is the main or an "also" style, or once a scored take exists (display only; no locks). **Comping is never gated**: every piano and guitar style has a core Comping feeder (§6.1).

## 3. Family → axis mapping (one PRIMARY axis per family; secondary measures by design)

Counts were checked over `catalog()` + `guitarCatalog()` (177) and the voice programmes (28).

### 3.0 Primary axis, secondary measures and novelty (D13, D14)

**One PRIMARY axis per family; secondary measures by design.** A family's content tier counts toward rank only on its primary axis. A take of any family can also feed secondary axes through what it measures:

| Secondary measure | Fed by | Counts as | Counts toward |
|---|---|---|---|
| **Time** | any timed take (`takeLog`, §5.1) | a **time cell** (keyless: click condition × subdivision) for takes with a thinned click, no click, drums only or the band; every timed take for the every-take form | Time rank (cells, up to T3) and Time form |
| **Touch** | MIDI takes with a touch goal: lens takes (§5.2) and takes whose goal grades dynamics or the top voice | a **touch cell** (lens × host tier capped at T3) | Touch rank |
| **By ear** | a fresh `ear-fresh` take of a **novel** item (R1, R3) of a non-By-ear family | an attempt in the tier's **secondary pool** | By ear rank |
| **Sight-reading** | a fresh `page-sight` take of a **novel** item of a non-Sight-reading family (a chart or head at sight, fresh by R3d: ≥ 60 days since its last take) | an attempt in the tier's **secondary pool** | Sight-reading rank |

**Novelty (D14; AUDIT-FRESH-ITEMS R1–R5, §5.3).** Derivable material (technique families, hear-and-continue, guided demos, anything fully named by key + type) records under the **`played`** channel and earns **no** By ear or Sight-reading credit, no weekly-mix share, no channel XP and no channel minutes, in whatever presentation. It still counts as content on its primary axis and still feeds Time and Touch. A novel take earns channel credit only when fresh: a new shape key and a new seed; fixed melodies on first exposure only; fixed charts again after ≥ 60 days; never after a heard demo; never as a transposed repeat.

**The counting rule (no take counted twice):**
1. Every log entry carries a `takeId` (`<at>|<itemId>`); a take counts **at most once per axis** (deduplicated on `takeId`).
2. As **content**, a take counts only on its family's primary axis (through the exercise's pass).
3. As a **secondary measure**, a take counts only through a keyless cell or the secondary pool. On a channel axis, the secondary pool is **one exercise per tier**, `"<axis>:secondary@t"`, keyless for the §1.7 key rule, and it counts toward breadth **only when the tier also has an attempt from a primary family of the axis**. It never becomes another family exercise, never adds keys, and adds nothing on the primary axis.
4. A take of a primary family of the same kind (time families on Time, `control` on Touch, `k-read` on Sight-reading, `k-ear` / `k-phrase` on By ear) counts as content there, never also as its own secondary cell or pool attempt.
5. "What fed this axis" (§8.1) names the exercise and the measure.

**Transfer forms are primary content, not secondary measures** (A.1b): learn-a-tune chord steps comped at transfer and accompanying a singer → Comping (bass: Lines & harmony); unseen generated licks at sight and unseen improvisation-block takes → Improvisation; a chart or unseen head at sight → Sight-reading. They are exercises of their own transfer families (one exercise per family per tier), listed in SM-MAP-1. Secondary Comping is not used (owner). Repertoire and coverage families feed Time (timing only) and nothing else.

### 3.1 Piano (54)

| Primary axis | Families | Secondary measures |
|---|---|---|
| Technique (9) | k-first, scales, arpeggios, fingers, advanced, k-indep, k-modes, k-mmhm, k-keyx | Time (thinned / band takes), Touch (lens takes, MIDI) |
| Touch (2) | control, k-pedal | Time |
| Time (2) | k-rhythm, k-odd | — |
| Harmony & voicings (13) | cadences, voicings, k-vl, k-theory, k-keys, k-sharm, k-harm, k-sixdim, k-reharm, k-ctone, k-mediant, k-cadlib, k-dimcol | Time (their R-block hear-and-continue takes are derivable: no By ear credit, D14) |
| Comping (6) | k-comp, k-brazil, k-montuno, k-gospel, k-souljazz, k-organ | Time (incl. band takes) |
| Solo piano (4) | accomp, k-lh, k-tex, k-nola | Time; Touch (top-voice goals, MIDI) |

**v7.2 (SPEC-SOLO-PIANO v0.6 §10, owner 2026-12-16).** Solo piano has four sub-areas by the LH's role: Bass, LH harmony, Harmonize a given melody, Chord melody. The family rows above stay as containers (a family never decides a sub-area; `STEP_SUB` does). What changes on the axis:
- **To Solo piano from Harmony & voicings:** `k-rbr` (all steps), `k-ctone` (all), `k-harm-2…13`, and the moved reharm steps `k-reharm-4, 16, 18, 23, 24`, `k-theory-5`; from Repertoire: `k-tune-7…10` (Harmonize). Harmony keeps building and connecting chords without a melody.
- **`jazz-8`** (locked hands) is Solo piano · Chord melody (the §3.6 row below), not Improvisation.
- **Secondary measures:** a mixed LH pattern (stride, waltz, oom-pah) credits Bass and LH harmony by component inside the one axis; independence I1–I4 is the axis's own measure, shadow until 2027-01-08.
| Improvisation (10) | harris, jazz, k-bebop, k-vocab, k-harrisline, k-hlfast, k-ctx, k-solo, k-impro, k-tpair | Time |
| By ear (2) | k-ear, k-phrase | Time |
| Sight-reading (1) | k-read | Time |
| Repertoire (5) | k-tune, k-gig, k-pop, k-classic, k-keylick | Time |

### 3.2 Guitar (44)

| Primary axis | Families | Secondary measures |
|---|---|---|
| Technique (10) | g-first, g-fretting, g-picking, g-legato, g-lead, g-speed, g-fingerstyle, g-flamenco, g-scales, g-arps | Time |
| Time (3) | g-meter, g-riff, g-prog | — |
| Harmony & voicings (10) | g-chords, g-vl, g-harm, g-theory, g-keys, g-harris, g-ctone, g-color, g-cadlib, g-jazz | Time |
| Comping (5) | g-rhythm, g-jblues, g-brazil, g-guajeo, g-soul | Time (incl. band takes) |
| Chord-melody (3) | g-cmel, g-cmarr, g-solojazz | Time |
| Improvisation (8) | g-impro, g-bebop, g-harrisline, g-hlfast, g-tpair, g-ctx, g-solo, g-fusion | Time |
| By ear (2) | g-ear, g-phrase | Time |
| Sight-reading (1) | g-reading | Time |
| Repertoire (2) | g-tune, g-gig | Time |

Guitar has no Touch axis (touch stays inside Technique, RESEARCH-SKILL-TAXONOMY §6).

### 3.3 Bass (50)

| Primary axis | Families | Secondary measures |
|---|---|---|
| Technique (14) | b-first, b-pluck, b-fret, b-length, b-legato, b-ext, b-pick, b-slap, g-bass, b-up-pos, b-up-arco, b-up-pizz, b-scale, b-up-scales | Time |
| Time & groove (13) | b-time, b-pocket, b-ghost, b-feel, b-swing, b-styles, b-latin, b-soul, b-nola, b-riff, b-odd, b-prog, b-poly | — |
| Lines & harmony (9) | b-chord, b-walk, b-barry, b-keys, b-counter, b-jform, b-std, b-cadlib, b-up-walk | Time (incl. band takes) |
| Improvisation (7) | b-impro, b-bebop, b-harrisline, b-hlfast, b-tpair, b-ctx, b-solo | Time |
| By ear (2) | b-ear, b-phrase | Time |
| Sight-reading (3) | b-read, b-posread, b-up-read | Time |
| Repertoire (2) | b-tune, b-gig | Time |

- `b-chord` stays in **Lines & harmony**: its rows count at their home content tier there; their nps steps (`b-chord-4`…`-7`, `-11`…`-13`) are not exercises (§4.3). Bass Technique has no arpeggio sub-area (A.1).
- `b-up-*` and `b-ext` are `available` only with an upright or extended-range bass (as `ladderFamiliesFor` filters, ladderFacts.ts:55).
- `b-harrisline` sits in Improvisation (owner decision Q4).

### 3.4 Drums (29)

| Primary axis | Families | Secondary measures |
|---|---|---|
| Rudiments (7) | d-first, d-strokes, d-rolls, d-diddles, d-pas, d-stick, d-brush (`d-brush` unavailable on an e-kit) | — (time is inside Grooves) |
| Coordination (3) | d-indep, d-feet, d-chapin | — |
| Grooves (12) | d-time, d-rock, d-funk, d-shuffle, d-jazz, d-linear, d-latin, d-mideast, d-prog, d-count, d-oddtempo, d-synco | — |
| Fills & form (3) | d-fills, d-form, d-song | — |
| By ear (1) | d-ear | — |
| Sight-reading (2) | d-read, d-notation | — |
| Coverage only (1) | d-trade | — |

Drums keep time inside Grooves (D9), so no drum family feeds a separate Time axis. `LEVEL_HOME` moves `d-first-5` → Grooves, `d-first-7` → Sight-reading, `d-stick-6` → Coordination (§3.6).

### 3.5 Voice (28)

Follows RESEARCH-TOP-TIERS §6.2, with two departures by owner decision (D9): Sight-reading and Improvisation are voice axes.

| Primary axis | Families | Secondary measures |
|---|---|---|
| Pitch (7) | v-first, v-pitch, v-scale, v-ear, v-barry, v-arp2, v-leaps | Time (sung timing) |
| Time (1) | v-time | — |
| Range & agility (5) | v-range, v-breath, v-vib, v-agility, v-runs | Time |
| Harmony (2) | v-harmony, v-part | Time |
| Sight-reading (2) | v-sight, v-quick | Time |
| Improvisation (4) | v-scat, v-scat2, v-impro, v-jazz1 (trading-four levels coverage) | Time |
| Repertoire (4) | v-songs, v-standards, v-style, v-pop | Time |
| Coverage only (3) | v-inflect, v-dyn, **v-top** (voiceTop.ts:13: vocal health, never extremes) | — |

**Departure, owner-visible:** RESEARCH-TOP-TIERS §6.2 put the scat landing levels in Harmony. Under D9 they are Improvisation, so Voice Harmony is `v-harmony` + `v-part` (thin at T0–T5). It stays its own axis (the graded skill is pitch against a sounding other part; SPEC-HOLISTIC-2 §1.10 lists it); content work C7 thickens it.

### 3.6 Level membership moves

Levels whose content belongs to another axis move to another family **for axis, listing, snapshot and level-test purposes only**. Level ids and item ids are unchanged (`itemIdOf` starts with `spec.family`, generate.ts:394). `LEVEL_HOME: Record<levelId, FamilyId>` in axes.ts, with an item-id index of the moved levels' items for `areaOf` (round 1 found no item id shared outside `advanced` and `accomp`).

| Level | Code title | From → to | Axis |
|---|---|---|---|
| control-11, control-12 | Sight-reading: five-finger melodies / wider range | control → k-read | Sight-reading |
| voicings-11 | Comping rhythms: Charleston, reverse, anticipations, Red Garland (generate.ts:6416) | voicings → k-comp | Solo piano (Solo piano · `lefthand` since SPEC-SOLO-PIANO v0.4 §1.3: LH-only) |
| voicings-14 | Comping rhythms on standards (generate.ts:6419) | voicings → k-comp | Solo piano (Solo piano · `lefthand` since SPEC-SOLO-PIANO v0.4 §1.3: LH-only) |
| voicings-17 | Left hand comps, right hand improvises (generate.ts:6422) | voicings → k-comp | Solo piano (`melodychords` since SPEC-SOLO-PIANO v0.4 §1.3: an LH under an RH line) |
| k-reharm-5 | Modal comping over a pedal (generate.ts:6436) | k-reharm → k-comp | Comping |
| k-reharm-7 | Solo piano: walking bass, 10ths, two-feel (generate.ts:6438) | k-reharm → k-tex | Comping (since SPEC-SOLO-PIANO v0.4 §1.3: walking bass + RH voicings, no melody) |
| harris-9, -10, -13 | 6th-dim / minor 6th-dim block chords; diminished moves | harris → k-sixdim | Harmony & voicings |
| jazz-8 | Locked hands (Shearing block chords) | jazz → k-tex | Solo piano |
| d-first-5 | a basic rock beat (drumFirst.ts:5) | d-first → d-rock | Grooves |
| d-first-7 | snare reading in 2/4, 3/4, 6/8 (drumFirst.ts:7) | d-first → d-read | Sight-reading |
| d-stick-6 | stickings around the kit | d-stick → d-chapin | Coordination |

`voicings-15` (drop 2, drop 3 and block chords on standards, generate.ts:6420) stays in Harmony. **Accepted kind-level overlaps** (inside one level): `k-tpair` close / spread / block / comp kinds, `g-tpair` shapes / comp, the `k-cadlib` and `g-jazz` comp-rhythm chart kinds, `k-ctx` comp items, `k-solo-11/-12`. `voicings-17`'s six options fall into two tier groups (T7, T8), counted as two exercises (§4.2).

### 3.7 Old → new axes

| Course | Old section (courseSections.ts:24–58) | New axis | Note |
|---|---|---|---|
| keys | technique | technique | − k-keylick (Repertoire) |
| keys | tone "Dynamics" | **touch** | − k-classic (Repertoire), − control-11/12 (Sight-reading) |
| keys | time | time | own measure |
| keys | harmony | harmony | − voicings-11/17, k-reharm-5/7; + harris-9/10/13 |
| keys | comping | **comping**, **solo**, repertoire | k-tune, k-gig, k-pop → Repertoire |
| keys | improv, byear, reading | improv, byear, reading | reading → Sight-reading |
| guitar | technique + improv (g-scales, g-arps) | technique | D5 |
| guitar | harmony | harmony, **chordmelody** | |
| guitar | rhythm | **comping**, **time**, repertoire | g-tune, g-gig → Repertoire |
| bass | lines (b-scale, b-up-scales) | technique | D5 |
| bass | lines (b-tune) | repertoire | |
| bass | groove | time ("Time & groove") | b-gig → Repertoire |
| drums | groove + styles | **grooves** | d-synco from reading |
| drums | form (d-trade) | coverage | |
| drums | reading "Reading & ear" | reading, **byear** | |
| voice, ear | Elo domains / `EAR_AREAS` | §2.5, §2.6 | |

### 3.8 Migration (no rank drops to nothing; no-discouraging-zeros)

| Rule | What happens |
|---|---|
| M1 ids | `AXIS_ALIAS`: `keys:tone → keys:touch`, `guitar:rhythm → guitar:comping`, `drums:groove`, `drums:styles → drums:grooves`, `ear:pitch`, `ear:memory`, `ear:expression → ear:melody` (the old id is `ear:pitch`, snapshot.ts:86). `areaOf` (snapshot.ts:183–188) writes new keys; charts read old snapshot keys through the alias. Old `keys:comping` and `guitar:rhythm` snapshots also held Solo piano / tunes / time: the chart marks the line "before <date>: included …" (one footnote); the same footnote marks `ear:reading` (theory and dictation moved out) and `ear:rhythm` (`rhythm-reading` moved out, rhythm memory in) |
| M2 rank | Stage A rank is derived from the existing level passes by the §4.4 rule; `axisRankHW` stores it and it never falls in Stage A |
| M3 legacy placement | only where the derived rank is none **and** a predecessor section had tier ≥ 0: `placedTier` = the highest t with ≥ 2 distinct passed exercises at tiers ≥ t (keys waived), capped at the predecessor's old tier. Predecessors: technique, touch ← tone, time, harmony, comping ← comping, solo ← keys comping, improv, byear, reading; guitar comping / time ← rhythm, chordmelody ← harmony; bass time ← groove, lines ← lines; drums grooves ← groove / styles. Fewer than 2 passed exercises: no placement, status `started` |
| M4 started | `started` reads legacy evidence too: any item of the axis with `takes > 0`; Improvisation: any `settings.improvBest` entry; By ear / Sight-reading: `ItemState.channels` ear-fresh / page-sight counts; Time: any timed take (`ewma.cv` set). Until the new logs hold 8 takes, Time shows "Measuring steady time: N timed takes so far" with N seeded from the legacy timed takes, or "… · from your next timed take" when N = 0 (§5.1) |
| M5 Stage B epoch | a **migration, not a wipe** (A.8): rank and `rankHW` reset; the sticky Stage A pass records, the logs and `stageAPoint` are kept. (a) **Axis with a Stage A rank r:** `placedTier` = max(lowest non-empty tier, r − 1); the **placement probe** may raise it to r (5 cold checks at tier r on ≥ 3 exercises where available, on ≥ 3 distinct days, first cold take of the day, within 21 days; ≥ 4 of 5 clean). The probe's error rates are measured in the harness before Stage B (A.7: a learner with true cold p 0.4 at tier r passes ≤ 10 %, binomially 8.7 %; **power**: a learner truly at r with cold p 0.7 passes only ≈ 52.8 %, at 0.6 ≈ 33.7 %, so the probe sets **entry only** and never moves the display). (b) **Axis with no Stage A rank:** no `placedTier`; the regular path; status `started` by M4. (c) Wrong placements are corrected by SPEC-HOLISTIC-2 §1.3: **N1L (H21) on non-tempo axes**, the tempo-area rule on Technique. (d) **Display, never a drop on placement:** the radar keeps the Stage A point, hollow and marked "provisional", with the Stage A tier and "provisional" in the row (the entry tier r − 1 stays internal), until cold data **confirms** it (Stage B rank ≥ the point) or **corrects** it (the N1L / tempo-area correction fires at that tier, or the posterior slump rule reads below it). The posterior form is drawn beside it, never instead of it |

## 4. Content tiers and rank in the app

### 4.1 `contentTierOf` (one function, no runtime guesswork)

```ts
contentTierOf(levelId, option?) =
  TIER_OVERRIDE[levelId (+ ':' + option)]      // 1. explicit overrides, each with a reason
  ?? rungTier(levelId, option)                  // 2. key-ladder rung home tier (topRungs topLadder.ts:433 / rungTiers :453)
  ?? AUDITED_TIERS[family][level (+ option)]    // 3. the per-family audited table (Appendix B)
  // no step 4: a level or option missing from all three fails SM-MAP-3
interface TierEntry { tier: number; basis: 'rung' | `syllabus:${string}` | `anchor:${string}` | 'owner'; reviewer: string; date: string; proposal?: { kind: 'rating' | 'grade'; tier: number } }
```

| Rule | Detail |
|---|---|
| Overrides first | the RESEARCH-TOP-TIERS §1.2(4) overrides (Harris order, catalogue floor, never-ladder list, voice cap) and the content anchors below are in `TIER_OVERRIDE`; they win over rungs and the table |
| Options without a rung | an option of a laddered level that no rung picks is not covered by step 2: it needs a table entry (Appendix B lists the uncovered levels and options; round 2 counted them in `scales`, `arpeggios`, `k-sharm`, `g-harm`, `g-cadlib`, `b-cadlib`, `b-tpair`, `g-tpair`, `g-scales`, `b-scale`) |
| No style-rung tiers | `styleRungTier` (keyIndex.ts:326) never sets a content tier and never picks H candidates; at most it orders candidates of equal content tier |
| **The audit gate (referential)** | a table entry passes only with `basis` ∈ {`rung`, `syllabus:<ref>`, `anchor:<id>`, `owner:<decisionId>`}, where `anchor:` must resolve to the anchor table below, `syllabus:` to the closed `SYLLABUS_REFS` table (board + grade + document section), and `owner:` to a decision listed with an owner sign-off date in docs/AUDIT-CONTENT-TIERS.md; plus a named `reviewer` and a `date`. A path-rating or guitar-grade value may be stored only as `proposal`; it can never be the basis. **SM-MAP-4 is a CI test that blocks the phase 2b merge** while any ranked-axis level lacks a passing entry |
| Saturation check | SM-MAP-6 **derives each level's proposal itself** (path rating / guitar grade from the catalogue, whatever the entry stores), orders levels by level number within the family, and fires on a run of ≥ 4 consecutive entries equal to their proposals **or at a constant offset from them**, whatever the basis, unless the run carries a reason id in the audit doc; no whole family sits at T8 from ratings. The anchor table and the audit doc's owner-decision list change only in commits the owner signs off |
| Bass | the RSL grade where the material first appears (RESEARCH-TOP-TIERS §1.2 step 2, §2.3 tables) comes before any rating proposal |
| Single values | every entry is one tier (ranges in proposals are resolved by the audit) |
| Voice | the RESEARCH-TOP-TIERS §6.2 tier per vocal level (`voiceTop` by its named RSL grade; cap T7), each entered with `syllabus:` or `owner` basis |
| Drums | the RESEARCH-TOP-TIERS §6.3 placements (T7 / T8 lists) plus a rudiment-order check for T0–T6 (§4.2) |
| Sight-reading | Stage A: the table; Stage B: reading-complexity quantiles (SPEC-HOLISTIC-2 §1.2) |

**Content anchors** (from audited ladder placements):

| Kind | Anchor | Tier | Source |
|---|---|---|---|
| voicing | shells / guide tones over cadences (piano) | T3 | `k-cadlib-1`, `-2` (RESEARCH-TOP-TIERS §4.1) |
| voicing | rootless voicings over ii–V–I | T4 | `k-cadlib-6` (rung T4, topLadder.ts:141) |
| voicing | blues shells and guide tones (guitar) | T2 | `g-jblues-2`, `-3` (§4.2) |
| voicing | block 7ths, triad inversions | T4 | `k-sharm-13`, `-43` |
| voicing | drop 2, 9ths on every degree | T5 | `k-sharm-15`, `-47` |
| voicing | the 6th-diminished harmonisation | T6 | `k-sharm-12` Harris options |
| rhythm | Charleston, four to the bar | T2 | `g-jblues-4` |
| rhythm | the comping-rhythm set (reverse, anticipations, Red Garland) | T3 | `g-jazz-1` (G4) |
| rhythm | upbeats on 2+ and 4+ | T5 | `k-harrisline-8` |
| progression | plain ii–V–I, blues | T2 | `k-cadlib-27` (R2), `g-cadlib-11` (0.149.0), `g-jblues` |
| progression | rhythm changes | T6 | `b-walk-10` (rung T6, topLadder.ts:426) |
| progression | Coltrane changes | T8 | `k-harrisline-30` (rung T8: the outlines of Giant Steps) |
| task | comping a turnaround / jazz blues with the substitutions | T8 | `k-sharm-30` |
| task | shell comping under a line (LH shells, RH line) | T7 | `k-bebop-7` "Both hands: shells and a line" (rung T7, topLadder.ts:196; generate.ts:6532) |
| task | rootless comping while soloing (LH rootless voicings under an RH line) | T8 | RESEARCH-TOP-TIERS §4.1 T8 "comping while soloing" (no tempo in the definition) |

**Comping tier rule:** tier = max(voicing, rhythm, progression, task anchors that apply). **Tempo is a sub-band inside the tier** (RESEARCH-TOP-TIERS §1.1), never a tier step. Content with no anchor (free comping by rule) is an audit item with an `owner` basis. Levels whose options differ by `kind` (`voicings-17`, `cv` specs, generate.ts:5726) are keyed in `TIER_OVERRIDE` by spec index.

### 4.2 Values set by this spec (entered with `anchor:` or `owner` basis at the audit)

| Level(s) | Proposal | Tier | Basis |
|---|---|---|---|
| k-comp-1 Charleston on 3 | r T5 | T3 | anchor: rhythm set + shells |
| k-comp-2 lead-ins | r T5 | T3 | anchor: rhythm set |
| k-comp-6 two-bar patterns | r T7 | T4 | anchors: rhythm set; rootless (T4) |
| k-comp-7 free comping by rule | r T8 | T5 | owner (Q1) |
| voicings-11 comping rhythms | r T8 | T3 | anchor: rhythm set |
| voicings-14 comping rhythms on standards (rootless and shells in the rhythm set, five standards; generate.ts:6419) | r T8 | T4 | anchors: rootless T4, rhythm set T3 (moved to Comping, §3.6) |
| **voicings-17** (generate.ts:6422), keyed by spec index (its options differ by `kind`): | r T8 | | two tier groups = two exercises |
| · shell blues (Charleston), shell rhythm changes (Garland) | | **T7** | anchor: task "shell comping under a line" (`k-bebop-7`, rung T7, topLadder.ts:196) |
| · rootless ii–V–I, rootless Autumn Leaves, rootless Bird blues, guide tones on Giant Steps | | **T8** | anchors: "rootless comping while soloing"; Coltrane changes |
| k-reharm-5 modal comping (4ths over a pedal) | r T6 | T6 | audit (no anchor) |
| voicings-13 rootless A / B through the progressions (Harmony) | r T8 | T4 | anchor: rootless (T4) |
| k-odd-1…7 | r T4–T8 | 1–2 T4, 3 T5, 4–5 T6, 6 T7, 7 T8 | audit |
| accomp-5, -6 | r T3, T4 | T3, T4 | audit |
| **Drums (RESEARCH-TOP-TIERS §6.3)** | | `d-pas-6`, `-7`, `-10`, `-11` T7; `d-stick-1`, `-2` T7; `d-stick-3`, `-4`, `-5` T8; `d-chapin-1`–`-3` T7, `-4`–`-6` T8; `d-stick-6` T8 (Coordination); `d-synco-1`, `-2`, `d-linear-1`, `d-oddtempo-1` T7, `d-synco-3`–`6`, `d-linear-2`–`5`, `d-oddtempo-2`–`5` T8 | syllabus: RSL / §6.3 |
| Drums T0–T6 | rating | single values in Appendix B; check: no rudiment level below a simpler family; `d-strokes` and `d-rolls-8`, `-9` take the tier of the rudiment they apply to | audit |

### 4.3 Technique (speed) on every instrument

| Part | Rule |
|---|---|
| Exercises | each nps rung of a Technique scale / arpeggio row is one exercise at its tier (`rungTiers`, topLadder.ts:453; bass at its home tier and the RSL steps T2, T3, T5, T8). Other Technique levels are exercises at `contentTierOf` |
| Rung pass | home tier: `itemPass(st, start, itemTargetBpm(d)).target` (ladder.ts:41; plan.ts:175). Rung at tier t above home: `itemPass(st, start, rungBpm(d, t)).target`, where **`rungBpm(d, t) = wholeBpm((rungTargetNps(t, inst, factor) × 60) / notesPerBeat(d), itemTargetBpm(d))`** (the conversion keyCoach.ts:690 uses; `wholeBpm` ladder.ts:61; `rungTargetNps` stages.ts:97; `factor` tierBounds.ts:53–55), on the cell's main item |
| Rungs inside content axes | `b-chord` rows and `g-harm-1` count once at their home content tier on their own axis; their nps steps are not exercises anywhere |
| Full click only | `passLog` entries carry a tag: `click` (thinned, none, drums, band) and `lens` (§5.2). Path stars, the matrix, snapshots and plateau read every entry as today. **Only full-click, lens-free entries count toward a rank pass.** Entries written before the tag (thinning since 0.145.7) carry none and **count as full click** |
| **Sticky pass record** | when a rank pass first holds, `stageAPass[course]` stores `{exerciseId, tier, key, at, src}` (synced). Rank, `entryCeiling`, the H pick ("lowest unpassed"), the bar's `have` and the expanded row read the records, never a re-derivation from the 60-entry `passLog`, so a passed exercise never reverts (voice evidence, §4.4, is stored the same way) |
| Rank | **owner 2026-12-15: like every area.** The 2nd-best sub-area rule is gone. Technique ranks by the one tier test over all its exercises, and D1 applies: every gating sub-area with content at the level must have its pass (a sub-area with no pass blocks the level). The sub-areas are in A.1. **Pass by average, one rule in all areas (owner 2026-12-15):** A sub-area counts as **passed at a level** when (a) every item in it has passed (the item pass rule, unchanged), or (b) the sub-area's average score at that level is >= 90 and no item in it is below 80. The score is the scale the level views draw: an item's best clean tempo as a share of its target, 0-100 (itemStatus `tempoShare`). One function (`src/engine/passByAverage.ts`) serves every area and course; an exercise of the sub-area at that level with no played item counts as an item at 0. |
| Bar | names the sub-area that holds the rank back: "Independence: 1 of 3 exercises" / "Independence: 1 מתוך 3 תרגילים"; the expanded row lists each sub-area's rank. When the path shows ✓ but the only clean takes were thinned: "one more take with the full click" / "עוד נגינה אחת עם קליק מלא" |
| Not read | `playerTier` (tiers.ts:79), `itemTier` (tiers.ts:63) |

### 4.4 API (new `src/engine/axisRank.ts`)

The pure helpers move from the harness to `src/engine/measure/` (`rank.ts`, `currentForm.ts`, `readingPass.ts`, `stats.ts`); `measure/sim/` re-exports them.

```ts
export interface AxisRankInput {
  course: CourseId;
  items: Record<string, ItemState>;
  vocal?: VocalProgress; ratings?: Ratings; ratingEvents?: RatingEvent[];
  legacy: { improvBest?: Record<string, number> };
  axis: AxisRows;              // the synced ax: rows (§4.8): sticky passes, high-waters, logs
  route: { band: boolean };    // THIS device: MIDI or headphones (settings.headphones is a device setting, progress.ts:357, :540)
  input: 'midi' | 'mic';
  instrument: { upright?: boolean; extended?: boolean; ekit?: boolean; mic?: boolean };
  focus?: StyleFocus;
  passes?: PassRecord[]; checks?: CountingCheck[]; // Stage B
  now: number;
}
export type AxisStatus = 'not-started' | 'started' | 'ranked' | 'band-ready' | 'material-top' | 'opens-later' | 'not-measured' | 'form-only';
export interface AxisRank {
  id: string; status: AxisStatus;
  rank: number | null;          // = max(rankHW, derived with every rule met)
  shownRank: number | null;     // rank, or the route-waived tier on a speaker device (marked "without the band")
  ready: number | null; placed: number | null; top: number;
  bar: { next: number | null; have: number; need: number; missing: ('exercise' | 'key' | 'checks' | 'band' | 'full-click')[]; into: number; subArea?: string } | null;
  form: { tier: number | null; word?: string; kind: 'posterior' | 'every-take' | 'block' | 'elo-band' | 'refresh' | 'new-input' | 'unmeasured'; lastAt?: string } | null;
  bandWaived: 'no-source' | 'route' | null;
  fedBy: { takeId: string; exerciseId: string; measure: 'content' | 'time-cell' | 'touch-cell' | 'ear-pool' | 'sight-pool' }[];
  provisional: boolean;
}
export function axisExercises(course: CourseId, axis: string, ctx: { focus?: StyleFocus; input?: 'midi' | 'mic'; instrument?: AxisRankInput['instrument'] }): Exercise[];
export function bandCapable(ex: Exercise): boolean;   // a charted drill that carries or is offered with the band; false for every time cell
export function axisRanks(inp: AxisRankInput): AxisRank[];
```

| Piece | Rule |
|---|---|
| Exercise | `exerciseId` = family (after `LEVEL_HOME`) + level (+ option or spec-index group where tiers differ, + nps rung) without key, hand or generator seed. `available` = false for needs-MIDI on a mic learner, style-only outside the focus (jazz-tagged material is core), region-denied, `d-brush` on an e-kit, `b-up-*` / `b-ext` without the instrument; every voice exercise without a mic |
| Stage A pass | §4.3 / the level pass, written as a sticky record (§4.8); voice: in `vocal.passed` and ≥ 2 takes on ≥ 2 days within the tier's cents band and the grader's pass, read when the level passes and stored in the record; channel axes: the reading-and-transfer pass test per tier over **novel** attempts (§5.3); Repertoire families never pass |
| Derivation | Stage A: `deriveRank(ex, passes, entryCeiling(…), RANK_FIX)` (rank.ts:325, :265, :376) with the band step; Stage B: `RANK_GUARDED` (rank.ts:165) with `checks` and the band step |
| **Entry** | `entryCeiling` is computed from max(`rankHW`, `ready`), so a `band-ready` learner is offered the band-capable exercise at the ready tier |
| **Band step** (Comping and Time) | at a tier t ≥ 2 that passes the §1.7 test, let R = tier t's own range (`rankRange`, rank.ts:291ff., under the current entry ceiling; t … t when above it). If an available **band-capable** exercise sits **inside R**, rank t also needs ≥ 1 passing take **with the band heard** on an exercise inside R. Otherwise the condition is waived at t (`bandWaived = 'no-source'`). Time cells are never band-capable (the band cell is evidence, never a source). When t passes everything but the band take: `band-ready`, `ready = t` |
| **Route** | if this device has no band route (`route.band` false) **and** the synced `takeLog` holds no take with the band or drums heard in the last 60 days, the band condition is waived **for display only**: `shownRank` = that tier with "measured without the band", `bandWaived = 'route'`. A route-only waiver **never lifts `rankHW`** (which syncs to other devices); only a derivation with the condition met or source-waived does |
| High-water | `updateRankHW` (rank.ts:385) → the `ax:` store row (§4.8) |
| Ear | status `form-only`, `form.kind = 'elo-band'` (§2.6) |

**Band capability in the catalogue today** (round-3 / round-4 catalogue scans: band / chart per level):

| Course × axis | Band-capable exercises today | Consequence |
|---|---|---|
| Bass Time & groove | most groove levels: `b-pocket-2`…`-8`, all of `b-feel`, `b-swing`, `b-styles`, `b-latin`, `b-odd`, `b-prog`, `b-poly`, and `b-time-1`, `-8`, `-10` (drums + chart → band, bass.ts:308) | the condition applies at tiers whose range holds one |
| Piano Comping | styled `k-montuno-11` (T7), `-16` (T6), `-18` (T8), `k-souljazz-7` (T6). Core: `k-comp-*` and `voicings-17` have charts and no band; `voicings-11` and `k-reharm-5` have **no chart** (0 of 48, 0 of 24 drills) | jazz-only learner: waived at every tier until P5 builds band variants of `k-comp-*`, `voicings-14`, `voicings-17`. Afro-Cuban / soul learner: applies only at T6–T8 (where those levels sit in R); T2–T5 waived |
| Piano Time | `k-rhythm` no chart; `k-odd` charts, no band | waived until `k-odd` band variants (P5) |
| Guitar Comping | styled **`g-guajeo-9`, `g-soul-6`** (G5 → T4); core `g-jblues-1`…`-4` charts, no band; `g-rhythm` no charts | Afro-Cuban / soul learner: applies at T4; everyone else waived until C3 |
| Guitar Time | `g-prog-3` only (prog-styled) | waived for non-prog learners until C8 |
| Voice Time, Drums | — | no band condition |

### 4.5 Bar to next, and the end states

| Rule | Detail |
|---|---|
| Text, have ≥ 1 | from the live derivation at the next non-empty tier, with §1.7 grouping: "2 of 3 exercises" + one missing piece: "a second key is needed" / "more cold checks at this tier" (Stage B) / "one more take with the full click" |
| Text, have = 0 | never "0 of N": "Next: T3 · 3 exercises" / "הבא: T3 · 3 תרגילים" |
| `band-ready` | "T5 ready · one take with the band confirms it" / "T5 מוכן · נגינה אחת עם הלהקה מאשרת"; radar: a hollow point at the ready tier; never "Started" |
| Band waived | the expanded row says once: "No band take is needed at this tier yet" / "בדרגה הזאת עדיין לא צריך נגינה עם להקה"; on a speaker route: "Measured without the band (speaker): connect headphones or MIDI to add band takes" / "נמדד בלי להקה (רמקול): חברו אוזניות או MIDI כדי להוסיף נגינה עם להקה" |
| `into` | (have + keysOk + guardOk + bandOk) / (need + conditions that apply), ≤ 0.95; not drawn when have = 0 |
| Never backward | `barHW[course:axis:next]` keeps the highest `into`; it resets only when rank rises. "A new exercise was added at this tier" when availability grows |
| `material-top` | rank = the axis's highest non-empty available tier, below the course top: "Top of the current material (T5)" / "הגעתם לראש החומר הקיים (T5)"; no bar; a cap mark; never "next to work on" |
| `opens-later` | Chord-melody only, while its lowest tier (**T5**, `g-cmel-1`, `-2` at G6) is above the learner's Harmony & voicings rank (or placement) + 1, i.e. while Harmony & voicings is at T3 or below; it opens at Harmony & voicings T4. Row: "Starts at T5 · opens after Harmony & voicings T4" / "מתחיל ב־T5 · נפתח אחרי Harmony & voicings T4" |
| Full bar | only at the course top tier (`barMayBeFull`, tiers.ts:35) |

### 4.6 Improvisation: rank sources and current form (D6)

| Source | Counts for | Rule |
|---|---|---|
| Rule-checked line exercises (Harris, bebop, triad-pair line rungs; `k-solo` / `g-solo` / `b-solo`; `k-impro`; `g-impro`; `b-impro`; `jazz`; `k-vocab` devices) | rank | level pass with the rule checks (`chordToneOnBeats`, `rules`); served daily in the key session's block F (§6.3) |
| Improvisation-block takes on **unseen** material: the first take of a level in a key not played at that level before | rank, transfer form | reading-and-transfer pass test per block tier; clean = every card passes (`TakeMetrics.improv[]`, types.ts:937) and score ≥ 0.6; a tier pass = one exercise ("improv-block"); alone never rank; slow with the key of the week (≈ 1 fresh take per level per week) |
| All block takes in a level | current form, `kind: 'block'` | the highest block tier whose median score over its last ≤ 10 takes in 30 days is ≥ 0.8 (the 80 % "almost" mark of statusLadder.ts:137, applied there to the best score) |
| Block takes outside a level; licks, Encore, trading 4s, the story ladder | form only with a level set; else coverage / Repertoire | never rank |

**Block tiers** (Q1), aligned with the anchors (`jazz-1` guide tones ii–V–I T2; rhythm changes T6; Coltrane changes T8):

| Level n (charts.ts:377) | 1 vamp, 2 two chords | 3 blues, 4 ii–V–I | 5 minor ii–V–i, 6 turnaround | 7 tritone subs, 8 extensions, 10 backdoor | 11 ii–V–Is in whole steps | 9 rhythm changes, 12 altered chain | 13 Coltrane changes, 14 Coltrane at tempo |
|---|---|---|---|---|---|---|---|
| T | T1 | T2 | T3 | T4 | T5 | T6 | T8 (14 is a tempo sub-band of 13: one tier) |

`improvLog[course]` (§4.8), capped 200, `{takeId, at, day, level, key, score, cardsPass, fresh, src}`. `onImprov` (App.tsx:4952) gains the block's key; the entry is written beside `improvBest` (App.tsx:4964).

### 4.7 Stages

| | Stage A (this build) | Stage B (after Appendix A and the harness re-run) |
|---|---|---|
| Pass | warm `itemPass` / voice / channel rules (§4.4) | `passedAt` (V1) / `cellPass` |
| Guard | off (`RANK_FIX`) | `RANK_GUARDED` (W1, P ≥ 0.9, sequential correction) |
| Current form | every-take (Time) and block (Improvisation) lines; others none | the Phase A posterior (`stepCurrentForm`, currentForm.ts:108) on every ranked axis; Time and Improvisation keep their lines beside it |
| Rank at the switch | — | reset at the epoch; placement per M5 |
| `basis` | `'warm'`, shown as a small "provisional" mark in the expanded row | `'cold'` |

---

### 4.8 Storage and sync of the axis stores

**Where today's data syncs** (checked in the code): lesson results are unioned and `Progress` is rebuilt from them (`rebuildProgress`, sync.ts:35), which keeps only an explicit list of local fields; drill items sync per item through `toneturn_drill_items` rows (migrations 20261211, 20261212, 20261213; cloud/drillSync.ts; client merge storage/drillMerge.ts:70, `passLog` unioned at :81); settings travel as one row (cloud.ts:152) merged last-writer-wins per key (`mergeCloudSettings`, progress.ts:548). Settings would lose records; a plain `Progress` field would be dropped by the rebuild.

**Carrier: reserved `ax:` rows in the drill-item table.** The table stores any JSON object up to 32 KB per row, scoped by user and epoch, with the stale-write guard of 20261212 (a push built on an unseen row version is refused, pulled, merged, pushed again). The server does not check the state's shape, so **no server migration is needed**. Locally the rows live in a new `Progress.axisRows: Record<rowId, AxisRow>`, added to `rebuildProgress`'s keep-list (sync.ts:42–74: `axisRows: local.axisRows`), and drillSync pushes / pulls ids starting with `ax:` through `mergeAxisRow` (new storage/axisMerge.ts) instead of `mergeItem`.

| Row id | Holds | Merge |
|---|---|---|
| `ax:<course>:store` | `rankHW`, `barHW`, `stageAPoint` (per axis), `channelSeedHW` (per family:level), `placedTier` `{epoch, values}` | `rankHW`, `barHW`, `stageAPoint`, `channelSeedHW`: **max** per key; `placedTier`: the latest epoch's values |
| `ax:<course>:pass:<axis>[:<shard>]` | sticky pass records `{exerciseId, tier, key, at, src}` | **union** by (exerciseId, key), keeping the earliest `at`; sharded by a hash of `exerciseId` when a row would pass 24 KB |
| `ax:<course>:log:take`, `:log:channel`, `:log:improv` | the logs (§5.1, §5.3, §4.6), compact field encoding | **union by `takeId`**, sorted by `at`, newest 200 kept |

- Merging is idempotent and order-free (union / max), so neither push order lowers a high-water and a stale device's push loses nothing (SM-PASS-2).
- The fresh-start epoch (`PROGRESS_EPOCH`) scopes these rows like drill items; A.8 keeps them across the SPEC-SKILL-MAP Stage B epoch (which is not a fresh start).
- Size: about 1–6 rows per course plus pass shards; each ≤ 24 KB. A test checks the encoded sizes.
- The improvisation block keeps writing `improvBest` in Settings for the studio; the axis model reads `ax:` rows only.

## 5. Measures that are not "level passed"

### 5.1 Time (D4)

**Data model.** `takeLog[course]` (carrier and merge: §4.8), capped 200 per course, one entry per timed take (not rubato or untimed, ≥ 8 notes, comparable input):

```ts
interface TakeLogEntry {
  takeId: string;           // `${at}|${itemId}`, shared by passLog / takeLog / channelLog
  at: string; day: string; family: string; level: string; key: number | null; src: 'midi' | 'mic';
  click: 'all' | '13' | '24' | 'and' | 'one' | 'fade' | 'gap' | 'none' | 'drums' | 'band'; // Drill.click (types.ts:424) + none / drums-only / band
  sub: 'q' | '8' | 't' | '16';
  tol: number;              // itemToleranceTier(d, bpm) (tiers.ts:70)
  sd: number | null; cv: number | null;
  driftOk: boolean | null;  // bass / guitar sparse-click verdict (guitarAnalyze.ts:559); piano |to − from| / from ≤ tierTiming(tol).cv (TouchReport.drift, types.ts:887)
  swingOk: boolean | null;
  clean: boolean;
  band: boolean;            // HEARD: (drill.band) && (useMidi || drumsOk) — the route DrillTake.tsx:850 uses to play it; never Drill.band alone
  lens?: string; touchOk?: boolean;
}
```

`click` is `'band'` when the band was heard, `'drums'` when only drums were heard (a groove with drums and no chart, a drum style), and the drill's own click otherwise. The same `click` (and `lens`) is written on the item's `passLog` entry.

| Part | Rule |
|---|---|
| Time exercises | (a) time families (primary): piano `k-rhythm`, `k-odd`; guitar `g-meter`, `g-riff`, `g-prog`; bass Time & groove families; voice `v-time`, by `contentTierOf`. (b) **time cells** (secondary, §3.0), keyless: click condition × subdivision |
| Time-cell tiers (Q2) | `13`, `24`, `and`, `one` → T2; `gap`, `fade`, `none`, `drums`, `band` → T3; `all` is not a cell. No thinning order sets a tier. Cap T3 |
| Cell scoring | a take counts for a cell at tier t only when its `tol` ≥ t |
| Pass | `clean` and sd ≤ `tierTiming(tol).sd`, cv ≤ `tierTiming(tol).cv` (tierBounds.ts:43), `driftOk` / `swingOk` not false; a cell passes with ≥ 3 such takes on ≥ 2 days (sticky record) |
| Band condition | §4.4 band step |
| Current form | over the last ≤ 30 entries in 30 days: the highest t such that ≥ 8 entries on ≥ 2 days have `tol` ≥ t and ≥ 2/3 of those pass at their own `tol`: "Steady time in every take: T3". Before 8 entries: "Measuring steady time: N timed takes so far", N seeded from the legacy timed takes (items with `ewma.cv`, their `takes` summed); with N = 0: "Measuring steady time · from your next timed take" / "מודדים זמן יציב · מהנגינה המתוזמנת הבאה" |

### 5.2 Touch (D8)

| Part | Rule |
|---|---|
| Exercises | control levels (not 11/12), k-pedal levels, and **lens cells**: a take with a touch lens (`withLens`, keyIndex.ts:248: crescendo, accents, even p, even f, staccato) logged in `takeLog` with `lens` (the coach keeps the item id, so only the log sees it); exercise = lens × min(the host's content tier, T3) |
| Pass | `touchOk` = the take's touch goals met (TouchReport lines, `bandHit`, `pedal.pass`); 3 takes on 2 days |
| Input | a mic take is not comparable (SPEC-INPUT-SOURCE R5). Mic input and no MIDI pass: status `not-measured`, "Not measured with the microphone (MIDI only)", no radar point. MIDI rank stays after a switch, "measured on MIDI" |

### 5.3 By ear and Sight-reading: the novelty rule (docs/AUDIT-FRESH-ITEMS.md R1–R5)

| Rule | Content |
|---|---|
| **R1 classes** | each drill gets `novelty: 'derivable' \| 'novel'` from its family and kind (one table beside `READ_FAMILIES`, channel.ts:14). **Derivable:** every technique family (scales, arpeggios, `k-sharm`, `k-keylick`, `voicings` patterns, comping and rhythm patterns), hear-and-continue, the guided demo of any item, any item fully named by key + type. **Novel:** generated melodies (`k-read`, `g-reading`, the `b-read` melody kinds, `*-phrase`, generated `v-sight`), generated progressions and voicing charts, `k-ear` / `g-ear` / `b-ear` / `d-ear` / `d-read` / `d-notation`, unseen charts |
| **R2 the `played` channel** | a derivable take records under a new channel, `played` (presented on the page, by ear or from memory, for variety). `played` is **not** in `channelCounts` / `channelProfile` (channel.ts:46, :61), not in the ear or page share of the weekly mix (`noteChannelWeek`), gets no `channelXp` weak bonus and no `weakerChannel` stretch, and is not in the snapshot's ear / page minutes. It counts only as content on its primary axis (and feeds Time / Touch) |
| **R3 fresh** | a novel take is fresh only when all hold: (a) its **shape key** (the item id without the key, `patternIdOf`, channelPlan.ts:57, plus the seed) was never taken: **a transposed repeat is not fresh**; (b) for generated items, the seed is above the per-(family, level) high-water `channelSeedHW` (§4.8); (c) a **fixed melody** (voice songs, licks, imported tunes, fixed sight lists) is fresh on its **first exposure only**, ever; (d) a **fixed chart or progression** (standards, chart comping) is fresh again after **≥ 60 days** without a take on it. The 60 days is the audit's **judgement, not a sourced figure**; it is tunable |
| **R4 beginners** | no beginner exception: a written scale never earns Sight-reading credit; real reading at T0 comes from the generated five-finger `k-read-1` |
| **R5 a heard demo forfeits fresh credit** | any take preceded by a demo or listen of the same notes is `-known` (the coach demo before a reading-family first take, Drills.tsx:2208, channel.ts:30, is guarded) |
| Seeds | **C6: one shared `spec.seed`**, part of `itemIdOf` (generate.ts:393) and mixed into every `rng` / `seeded` call, **separate from `option`** (on guitar `option === 1` picks the string set, guitar.ts:2134, so moving `option` is unsafe). Seeds are monotonic: day index × 10 + position, one range per source (dose 0–4, block R 5–7, others 8–9) |
| Log | `channelLog[course]` (§4.8): `{takeId, at, day, family, level, shape, seed, key, tier, clean, src}`; `played` takes are not logged here |
| Pass | reading-and-transfer pass test per tier over fresh attempts (P(p ≥ 0.6) ≥ 0.95, ≥ 8 attempts on ≥ 3 days); exercise unit one per family per tier plus the secondary pool (§3.0). The test fails at 7 of 8 clean (Beta(8, 2): 0.93); at 1 dose a day a tier needs ≈ 1.5–2 weeks with nearly all attempts clean, ≈ 3 weeks at 80 % clean |
| Top tiers | By ear T6–T8: longer phrases → a chorus → guided transcription (own audio). Quick study (`k-read-10`, `-15`, `v-quick`): a timed look, one take |

**Feeders by class** (AUDIT-FRESH-ITEMS A.1, B.1):

| Feeder | Class | Fresh supply today |
|---|---|---|
| technique runs and key-session rungs, shown or played first | derivable → `played` | — |
| block R hear-and-continue on `k-sharm` (keyIndex.ts:464) | derivable → `played`; leaves block R (DA §7) | — |
| block R call and response (`*-phrase-1`, keyIndex.ts:461–462) | novel, but only 1–2 items per key (they return about weekly) | needs a salted call (G3) |
| `k-read` | novel; G-item in the path, **salted daily** in `sightDrill` | ∞ (365 of 365 days unique) |
| `g-reading` | novel, G-item, not salted | runs out: dose null from day 1 at reading level 2, day 37 at level 4, day 121 at level 7 |
| `b-read` melody kinds, `b-posread`, `b-up-read` | novel, G-item | runs out at day 24 / 50 / 122 (start levels 2 / 4 / 7) |
| `b-read` 6, 7, 8, 10, 11, 12 (charts, Nashville, roadmap, quick study) | fixed progression transposed: fresh once per shape | 4–12 shapes |
| `d-read`, `d-notation` | novel, G-item, 3–4 items per level (`d-read-5` throws when salted) | runs out at day 4–23 |
| `k-phrase`, `g-phrase`, `b-phrase` 1, 2, 5, 7, 8 | novel, 24–36 distinct per level | finite, low repeat risk |
| `*-phrase` 3, 4, 6; `k-ear` 10–11; `g-ear` 1, 9, 10, 11; `b-ear` 2, 8, 14, 16, 19, 21, 22; `d-ear` | novel, but small shape pools: fresh once per shape (R3a) | small |
| `v-sight` L1–L6 | novel, G-salt (`sessionSightItem`, every runner swaps it in) | ∞ |
| `v-sight` 1902–1904, `v-quick` | fixed melodies: fresh on first exposure only (R3c) | 3–4 each |
| lick by ear (LickTrainer.tsx:190) | fixed lick: fresh once per shape, not per key | — |
| chart comp by ear (Charts.tsx:551) | fixed chart: fresh again after ≥ 60 days (R3d) | — |
| chart / head at sight (transfer families) | fixed chart: R3d | — |

## 6. Daily flow: what each axis needs from docs/SPEC-DAILY-ALLOCATION.md

**The time split belongs to SPEC-DAILY-ALLOCATION (v1, under review).** It owns:
- pace presets (every skill daily, 3× a week, once a week, custom);
- axis segments with floors (3 min content, 2 min channel, 2 min Ear-course);
- the edge share (15 %);
- combos (DA §3.4);
- the minimum session (10 active minutes) and the minimum weekly frequency (3 days per axis);
- the per-day coverage row.

This section keeps only each axis's **constraints**: which feeders may serve it, novel-only, the band and full-click conditions, the twice-a-week rung coverage, the content work and the "no pretended feeder" rule. **Any "fed N days a week" figure is derived from the learner's preset by DA** (DA §4.1, §6): daily from piano 25, guitar 20 (25 with Chord-melody), bass 20, drums 20, voice 20 (15 without Improvisation), Ear 15 minutes; below that, every coverable axis ≥ 3× a week at 10 minutes on 7 days (≥ 2× on 5). The v6 slot rule, its share table and its every-other-day fallback are withdrawn; DA §7 hosts sight and ear doses (both daily on the daily pace from the daily-from length, rotated below it, DA Q8).

### 6.1 Feeder constraints per axis

| Axis | Feeders allowed (the only takes that feed it) | Constraint |
|---|---|---|
| Technique | key-session A / B / D rows, technique runs | **full-click** takes only for rank (§4.3); twice-a-week rung coverage (`WEEK_VISITS` = 2, keyIndex.ts:710; `keyWeekCoverage`, :740) holds whatever `per` DA sets |
| Touch | `control`, `k-pedal` (primary); lens and top-voice takes on MIDI (cells, combos K2, K4) | MIDI only; once rank reaches T3 the primary families are owed ≥ 2 doses a week (DA §3.4) |
| Time | time families (primary); time cells from thinned / no-click / drums / band takes (combos K1, K3, K5, G1, G2, B1, B2, V1) | cells cap at T3; the **band condition** (§4.4) |
| Harmony & voicings | S / E rows; Harmony families | — |
| Comping | **H1 pick** when DA puts Comping in today (`per.H` from the segments, DA §7) | the pick pool rules below; the band condition |
| Solo piano, Chord-melody | **H2 pick** when DA puts the axis in today | Chord-melody only when open (§4.5) |
| Improvisation | block F line rungs (inside keys, §6.3); the improvisation block when DA's Improvisation segment is ≥ 4 min (DA §7) | rank from rule-checked lines and unseen block takes only (§4.6); classical focus: gated |
| By ear | primary families (`k-ear`, `k-phrase`, …); block R salted call; the ear dose | **novel only** (R1–R5); no minutes without fresh supply (DA §10.1 rule 1) |
| Sight-reading | primary families; the sight dose (`sightDrill`); voice `sessionSightItem` in strengthen | **novel only**; no minutes without fresh supply |
| Lines & harmony, Time & groove (bass) | walking rows; groove exercises | band condition on Time & groove |
| Drum axes | keys block (Rudiments, Coordination), groove block (Grooves), a form / fill exercise (Fills & form) | — |
| Voice axes | the strengthen and path blocks; the vocal warm-up (≥ 20 min, mic) counts to Range (DA §7) | mic required (Q15) |

**No pretended feeder.** An axis is promised only where its feeder exists today, its measure can record on the current input, and (channel axes) fresh supply ≥ 1 (DA §10.1). Missing feeders are content work (§6.4), never filler.

### 6.2 The H block

| Rule | Detail |
|---|---|
| Size | `per.H` (keyIndex.ts:846) = 1 when Comping is in today's segments, 2 when Solo piano / Chord-melody / a Time family also is (DA §7). Today H holds only styled rungs, on major rows (`if (!minor)`, keyIndex.ts:604) |
| Pick pool, not coverage rows | only the day's picks are built as rungs; `coverageOf` / `keyWeekCoverage` ignore the rest of the pool |
| Pick | the axis's keyable exercise with the lowest unpassed `contentTierOf` within entry (≤ max(placed, rankHW, ready) + 1, + 2 by SPEC-HOLISTIC-2 §1.3), from the core families (untagged and **jazz-tagged**, RESEARCH-TOP-TIERS §1.3) plus styled families in focus; `styleRungTier` only breaks ties; the two lowest unpassed exercises alternate |
| Minor rows | H runs on both rows; on a minor row the pick needs a minor-row option (`rowAdmits(classifyOption(fam, spec).cls, 'minor')`, tonality.ts:115, :182); with none, the H slot goes to the next axis DA scheduled in H |
| Band variant | from T2, every second H1 visit offers the band variant of a charted pick (P5); its takes count as `band` only when heard |

**Comping feeders, from the rule:**

| Course | Core (every style) | Styled, when in focus |
|---|---|---|
| Piano | `k-comp` (jazz-tagged = core) + the moved `voicings-11`, `voicings-14`, `voicings-17`, `k-reharm-5` | `k-brazil`, `k-montuno`, `k-souljazz`, `k-gospel`, `k-organ` |
| Guitar | `g-jblues` + core `g-rhythm` levels 1, 2, 5, 8 | `g-brazil`, `g-guajeo`, `g-soul`; `g-rhythm-3` (country), `-4` (reggae), `-6` (Brazil), `-7` (metal), `-9` (soul) |
| Bass (no Comping) | H1 = a Time & groove family exercise at the working edge | styled grooves in focus |

Tagging in styles.ts `STYLE_OF_LEVEL` as listed; `g-rhythm-10`, `-11` leave the H1 pool; the styles.ts:84–87 comment follows RESEARCH-TOP-TIERS §1.3. Core piano comping is T3–T4, then T5–T8 (`k-comp-7`, `k-reharm-5`, `voicings-17`); guitar core comping reaches T3 with no chart above T2 (band waived there, §4.4).

### 6.3 Line rungs before T5 (D6)

Piano and guitar line-jazz hold no rung below T5 today (counts 0,0,0,0,0,12,13,12,23 and 0,0,0,0,0,5,5,8,14). New block-F rungs from existing rule-checked levels, at their proposed tiers (Appendix B, audit pending), in keys the level runs in:

| Instrument | T0–T1 | T2 | T3 | T4 |
|---|---|---|---|---|
| Piano | k-impro-1 (T0), -2 (T1) | k-impro-3…5, jazz-1, jazz-2, k-vocab-1, -2 | k-impro-6, -7, jazz-3, k-vocab-3 | jazz-4, k-vocab-4, k-solo-1 |
| Guitar | — | g-impro-1, -2 | g-impro-3 | — |
| Bass | — | b-impro-1, -2 | b-impro-3, -4 | b-impro-5 |

### 6.4 Content work this spec depends on (separate items)

Aligned with AUDIT-FRESH-ITEMS A.2 / Part C and DA §10.3 (their names in brackets):

| Id | Content | For | Size |
|---|---|---|---|
| C1 | piano jazz comping density T3–T8, with charts | piano Comping density, band variants | M |
| C2 | piano pop accompaniment and New Orleans comping levels | style density | M |
| C3 | guitar jazz comping levels with charts above T2 | guitar Comping above T2 and its band | M |
| C4 | band on the remaining bass groove levels (most already have it) | bass Time & groove | S |
| C5 | **re-scoped:** `g-reading` and the `b-read` melody kinds already generate per item (guitar.ts:2136; bass.ts `genRead`); what is missing is (a) a **salt** in `sightDrill` for guitar, bass and drums, kept at `cur − 1` instead of walking down through `unseenIn` [G2, S–M; fix the `d-read-5` throw], and (b) the **chart / progression generator** for `b-read` 6–12 and the progression ear levels [G-prog, M–L] | Sight-reading supply; By ear progressions | S–M + M–L |
| C6 | **one shared `spec.seed`** in `itemIdOf`, mixed into every `rng` / `seeded` call, separate from `option` [G1] | all salting | S–M |
| C7 | voice harmony items (thin T0–T5) | Voice Harmony | M |
| C8 | charted guitar time levels | guitar Time band above T3 | S |
| C9 | ear supply: a **salted `*-phrase-1` call** in block R [G3, S]; widen `ph-bebop` / `ph-alt` (S–M); seeded tonic / key finding for `g-ear` 1 / 9, `b-ear` 2 (S); seeded `b-ear` 19–21 via `makeRiff` (S); voice: `sightMelody` chromatic L6–7 (S–M), a lead-sheet / quick-study melody generator for 1903, 1904, `v-quick` (M), a species generator for `v-part` (M) | By ear and voice Sight-reading supply | S–M each |
| P5 | band variants of charted Comping and time levels (`k-comp-*`, `voicings-14`, `voicings-17`, `k-odd`) | piano Comping / Time band | M |

## 7. Repertoire (beside rank, D3)

| Part | Spec |
|---|---|
| Data | derived per course: `RepItem { id; kind: 'tune' \| 'piece' \| 'lick' \| 'song' \| 'solo'; title; card: number \| null; state: 'learning' \| 'learned' \| 'kept' \| 'refresh'; last: string }` |
| Sources | Repertoire families (§3), the lick book and Encore, piece-coach pieces, learn-a-tune heads, voice songs, learned transcribed solos |
| `card` (the "hardest" tier) | heads: the head difficulty card (SPEC-HOLISTIC-2 §8.2); drill-family tunes and licks: the level's audited display tier (Repertoire families are in the tier audit for display only, never rank); pieces without either: no card, and the headline leaves "hardest" out |
| `learned` | pieces / heads: the cold memory step; drill-family tunes and licks: `levelStars` ≥ `LEVEL_DONE_STARS` = 3 (plan.ts:181, :221) |
| `kept` / `refresh` | learned and not overdue (piece FSRS; drill tunes: a clean take within 60 days) / overdue |
| Headline | "Repertoire: N pieces, hardest T4" / "רפרטואר: N יצירות, הקשה ביותר T4"; else "Repertoire: N learning"; else "Repertoire · plays in: tune of the week" — never "0" |
| Feeds | Momentum and goals; never rank (A.6) |

## 8. UI

### 8.1 Skill-map tab (SkillMap.tsx `CourseSectionsMap`, :440)

| Element | Spec |
|---|---|
| Radar | one axis per ranked axis. Solid polygon = rank ((rank + 1 + into) / (top + 1)); dashed = current form. Hollow points: `placedTier`, `band-ready`. **After the Stage B epoch**, while an axis is provisional (M5d), its Stage A point is drawn on the **dashed** polygon and the row shows the **Stage A tier** with "provisional"; the entry tier (r − 1) stays internal. Only an axis with nothing at all draws a gap marker. `material-top`: a cap mark; `opens-later`, `not-measured`: a hollow marker. Ear: the Elo-band value ≤ 0.95 with the caption "current form, not a grade" |
| Labels at 320 px | 11 px; names over 12 characters wrap at "&" or a space (two lines max); viewBox padding 44 px |
| Under the radar | the Repertoire line; "Next to work on: <axis>" = the lowest-ranked shown axis with a daily feeder (never `material-top`, `opens-later`, `not-measured`, a gated axis) |
| Rows | name (`<bdi>` in RTL) · definition beside it · rank ("T3 · Grade 4"; on a speaker device a route-waived tier with "measured without the band") · bar + one-line reason · form chip · "provisional". Expand: "What fed this axis" (the last 3 `fedBy` entries), families, "Plays in: …", sub-area ranks (Technique), "Practice" |

### 8.2 Progress "by area" (AreaProgress.tsx:66)

Rows with the same `def` (D12), rank and bar; the 4 axes practised most this week first, then "All areas ›"; the Repertoire line last.

### 8.3 Status lines

| Status | en | he |
|---|---|---|
| never practised | Not started yet · plays in: <feeder> | עוד לא התחלתם · מתאמנים בזה ב: <feeder> |
| started (practised, nothing passed yet) | Started · first exercise in progress | התחלתם · התרגיל הראשון בדרך |
| bar | 2 of 3 exercises | 2 מתוך 3 תרגילים |
| band-ready | T5 ready · one take with the band confirms it | T5 מוכן · נגינה אחת עם הלהקה מאשרת |
| band waived | No band take is needed at this tier yet | בדרגה הזאת עדיין לא צריך נגינה עם להקה |
| speaker route | Measured without the band (speaker) | נמדד בלי להקה (רמקול) |
| full click | one more take with the full click | עוד נגינה אחת עם קליק מלא |
| voice, no mic | Not measured without a microphone | לא נמדד בלי מיקרופון |
| bar, nothing passed yet | Next: T3 · 3 exercises | הבא: T3 · 3 תרגילים |
| provisional | Provisional | זמני |
| epoch, before Stage B data | placed: T3 · provisional | שיבוץ: T3 · זמני |
| missing key | a second key is needed | צריך סולם שני |
| guard (B) | more cold checks at this tier | עוד בדיקות קרות בדרגה הזאת |
| added | a new exercise was added at this tier | נוסף תרגיל חדש בדרגה הזאת |
| placed | placed: T3 | שיבוץ: T3 |
| form | Current form: T2 | הכושר הנוכחי: T2 |
| Time form | Steady time in every take: T3 | זמן יציב בכל נגינה: T3 |
| Time measuring | Measuring steady time: N timed takes so far (N ≥ 1) / … · from your next timed take | מודדים זמן יציב: N נגינות מתוזמנות עד עכשיו / … · מהנגינה המתוזמנת הבאה |
| material-top | Top of the current material (T5) | הגעתם לראש החומר הקיים (T5) |
| opens-later | Starts at T5 · opens after Harmony & voicings T4 | מתחיל ב־T5 · נפתח אחרי Harmony & voicings T4 |
| Touch on mic | Not measured with the microphone (MIDI only) | לא נמדד במיקרופון (רק MIDI) |
| refresh | Refresh | לרענון |

### 8.4 Today, path and the level test

- `areaLabel` (Stats.tsx:285) becomes the one label function (axes + `AXIS_ALIAS`); promotion line "<bdi>Comping</bdi> · T3 reached" / "<bdi>Comping</bdi> · הגעתם ל־T3".
- **Level-test headers:** a strand's header is its dominant **ranked** axis when ≥ 60 % of its rungs that map to a ranked axis (family map + `LEVEL_HOME`; Repertoire and coverage rungs are not counted) map to one axis; it is shown by the §1 policy with the strand title as a translated sub-title. Otherwise the strand title alone. Results on HEAD (round-2 count):

| Strand | Rungs by axis | Header |
|---|---|---|
| piano `comp` | Comping 7, Solo piano 6, Harmony 2 (+ Repertoire 1, not counted) | 7 / 15 = 47 %: strand title; en title becomes "Accompaniment" ("Comping" is an axis name) |
| guitar `rhythm` | Comping 9, Time 5 | 64 %: **Comping** |
| guitar `jazz` | mixed (Comping, Harmony, Improvisation) | strand title; en "Jazz comping" becomes **"Jazz guitar"** / he "גיטרת ג׳אז" (name clash, as "Accompaniment") |
| bass `fills-bass` | Improvisation 4 of 4 | **Improvisation** |
| bass `chords` | Lines & harmony | **Lines & harmony** (bass has no Harmony axis) |
| classical style strand | Repertoire only | no ranked rung: strand title |

- **Placement per axis:** each rung proven clean in the test is an exercise of its level's axis. `placedTier(axis)` = the highest t with ≥ 2 distinct proven exercises at tiers ≥ t; one proven exercise alone places nothing (SPEC-HOLISTIC-2 §1.3 snapping applies). The per-family start levels (`Rung.places`, levelTest.ts:18) are unchanged. Repertoire rungs place nothing. SM-LT-1 checks headers and placement.

## 9. Tests

| Id | Rule |
|---|---|
| SM-MAP-1 | every family (177 + 28 voice) has exactly one primary axis, Repertoire or coverage |
| SM-MAP-2 | `LEVEL_HOME` applies to axis, listing, `areaOf`, the channel rule and level-test placement; item ids unchanged |
| SM-MAP-3 | every level and option of every ranked axis resolves in `contentTierOf` |
| SM-MAP-4 | **CI, blocks phase 2b:** every entry's `basis` resolves: `anchor:<id>` to the anchor table, `syllabus:<ref>` to the closed `SYLLABUS_REFS` table (board + grade + document section), `owner:<decisionId>` to a decision listed with an owner sign-off date in docs/AUDIT-CONTENT-TIERS.md; `reviewer` and `date` set; never `rating` / `grade` |
| SM-MAP-5 | the rhythm-set anchor (T3) gives one tier to `voicings-11`, `k-comp-1`, `g-jazz-1`; the rootless anchor (T4) to `k-cadlib-6`, `voicings-13`; no tier from `styleRungTier` |
| SM-MAP-6 | derives proposals itself, orders by level number, fires on ≥ 4 consecutive entries equal to or at a constant offset from their proposals, whatever the basis, unless a reason id is recorded; no family wholly at T8 from ratings |
| SM-LBL-1, -2 | labels and `<bdi>`; a locale with a missing `localName` shows English names everywhere |
| SM-MULTI-1 | every exercise has exactly one primary axis; content passes count only there |
| SM-MULTI-2 | a secondary contribution (time cell, touch cell, pool attempt) never adds a content exercise, breadth or a key on any axis; a take counts at most once per axis (`takeId`) |
| SM-MULTI-3 | each declared secondary measure moves its axis: a thinned `voicings-11` take creates a Time cell entry; a lens take a Touch cell entry; a novel chart-at-sight take a Sight-reading pool attempt |
| SM-MULTI-5 | R-block attempts from 3 Harmony families at one tier give **no** By ear credit (derivable) and, if novel, at most one pool exercise; a pool exercise counts only with a primary-family attempt at the tier; a primary time-family take never also writes its own cell |
| SM-MULTI-4 | "What fed this axis" names the exercise and the measure |
| SM-RANK-1 | no non-technique axis reads `itemTier` |
| SM-RANK-2 | the SPEC-HOLISTIC-2 §1.7 guard cases pass through `axisRanks` |
| SM-RANK-3 | within Stage A rank never falls; at the epoch M5 applies |
| SM-PASS-1 | a sticky pass survives 60 later thinned entries; untagged legacy entries count as full click; voice evidence survives `vocal.takes` roll-over |
| SM-PASS-2 | two devices (drill-sync test backend, drillSync.ts `setDrillSyncBackend`) with disjoint passes merge to the union; neither push order lowers `rankHW`, `barHW` or `stageAPoint`; logs union by `takeId`; a stale device's push loses nothing; `rebuildProgress` keeps `axisRows` |
| SM-BAND-1 | band step bounded to R: an Afro-Cuban-focus pianist with T2–T3 passes and no band take ranks T2 / T3 (the band levels sit at T6–T8, outside R); applies where a band-capable exercise sits in R; `band-ready` with entry from max(`rankHW`, `ready`); time cells never band-capable; `band` logged only when heard; a route-only waiver shows "measured without the band" and never lifts `rankHW`; jazz-only piano Comping is never blocked before P5 |
| SM-TECH-1 | no bass or drums level ranks above its rung / table tier; `b-pluck-2` → T0; `b-scale-1` at its home target → a T0 exercise |
| SM-TECH-2 | tagged entries (thinned, none, drums, band, lens) stay in `passLog` and never count in a rank pass |
| SM-TECH-3 | no nps step above home yields an exercise on a non-Technique axis; a Technique rung at T5 passes only at `rungBpm(d, 5)` |
| SM-BAR-1, -2 | `into` ≤ 0.95; never backward; one missing piece; never "0 of N"; end states without a bar; Technique bar names the sub-area |
| SM-GUARD-1 | Stage B: three passes in two keys with a 4 / 12 clean record give no rank |
| SM-IMP-1, -2 | a daily block player with no line pass: `started`, block form, no rank; block transfer passes count one exercise; clean needs every card and score ≥ 0.6 |
| SM-TIME-1, -2 | cell tiers incl. `drums` → T3; counted only at tiers ≤ `tol`; every-take form needs 8 entries; "Measuring steady time" never reads 0 |
| SM-TOUCH-1 | mic only → `not-measured`, no radar point |
| SM-CH-1…3 | course scope; every novel channel exercise produces fresh entries; seeds (`spec.seed`, per-source ranges) stay fresh after the log rolls over; fresh supply per tier reported against AUDIT-FRESH-ITEMS A.1 |
| SM-NOVEL-1 | R1 / R2: a derivable take (scale, arpeggio, `k-sharm`, hear-and-continue, a demo-guided item) records `played` and never enters `channelCounts`, `channelProfile`, the weekly mix's ear / page share, `channelXp`, `weakerChannel` or the snapshot channel minutes |
| SM-NOVEL-2 | R3 / R5: a transposed repeat of a taken shape is not fresh; a generated item is fresh only above the seed high-water; a fixed melody only on first exposure; a fixed chart again after ≥ 60 days; any take after a heard demo is `-known` |
| SM-NOVEL-3 | channel segments get minutes only with fresh supply (DA-NOVEL-1); guitar, bass and drums channel axes show "no new material today" until C5 (G2) and C6 (G1) land |
| SM-VOICE-1 | voice pass needs the cents band on ≥ 2 takes on ≥ 2 days; `v-top` and scat `motif` / `scale` / `trade` never rank; no mic → Sight-reading `not-measured` |
| SM-EAR-1…3 | own axes on the radar; every skill mapped or excluded; untested → "Not started yet"; no T-number |
| SM-EAR-4 | the Ear radar value never exceeds 0.95; a learner with no answers for 30+ days reads "last practised <date>", never "Not started" or "0 answers this week"; the form word follows the Elo band (harder correct answers raise it) |
| SM-H-1 | H picks: pool only (two rungs built), both rows (minor filter via `rowAdmits(classifyOption())`), core incl. jazz-tagged, `g-rhythm-3/-4/-6/-7/-9` only in their style's focus, `-10`, `-11` never; `keyWeekCoverage` holds |
| SM-MIG-1 | old snapshot keys (incl. `ear:pitch`) chart under new ids with the footnotes; M3 never seeds from one exercise; legacy evidence makes an axis `started` |
| SM-ZERO-1 | no row reads "0 of N", "0 %", "0 pieces", "0 takes" or "0 answers" after any practice |
| SM-ZERO-2 | after the epoch every axis with a Stage A rank keeps a hollow provisional point and "placed: T…", until Stage B data confirms or corrects it (M5d) |
| SM-REP-1 | Repertoire never passes; 3-star drill tunes count as learned; "N learning"; no "hardest" without a card |
| SM-LT-1 | strand headers by the 60 % ranked-axis rule; per-axis placement needs 2 proven exercises |
| SM-FLOW-1 | **runs in the DA harness** (`tests/dailyAllocation.sim.test.ts`): DA-COV-1…5 hold with this spec's feeders and constraints (§6.1): every coverable axis is fed (DA §10.1 `minTakes`) on the cadence the chosen preset promises; channel axes only given fresh supply; Touch only on MIDI; voice only with a mic |
| SM-FLOW-2 | with the `per` values DA sets from the segments (DA §7): every open rung keeps two visits a week (`keyWeekCoverage`); full-click technique counting takes ≥ 80 % of today's baseline at equal Technique minutes (DA-FLOW-1) |

**Profiles** (`tests/skillMapProfiles.test.ts`, real catalogue, Stage A; each expectation is computed by the §4.4 rule on `contentTierOf` and compared with the value below):

| Id | Profile, focus and availability | Today | Expected (and why) |
|---|---|---|---|
| SM-PROF-1 | every level of cadences, voicings, k-cadlib, k-sixdim, k-reharm passed in 12 keys; **jazz main, no "also" styles** (styled Comping unavailable; `k-comp` core); no band takes | Harmony T2, bar 0 % | **Harmony T8** (≥ 3 rung exercises at T8). **Comping T8**: exercises `voicings-11` (T3), `voicings-14` (T4), `k-reharm-5` (T6), `voicings-17` shells (T7) and rootless / Giant Steps (T8). T8 holds one available exercise, so its range groups down to T7–T8 (need 2: the T8 and T7 groups) with one pass at T8; no band-capable exercise in R → waived. **With soul as an "also" style** (`k-organ` T8, `k-gospel-13/-14` T7 and `k-souljazz-7` T6 available): T8 and T7 need 3 passes and have 2; T6 has 3 passes at ≥ T6 (T6, T7, T8) but `k-souljazz-7` (band-capable, T6) sits in R and there is no band take → **`band-ready` at T6, rank T4** (at T4: `voicings-14` plus the T6–T8 passes; no band-capable exercise in R) |
| SM-PROF-2 | `k-comp`, `k-brazil`, `k-souljazz`, `k-montuno` mastered with band takes; **main Brazil, also Afro-Cuban and soul** | Comping T3, bar 0 % | **T7** with the Appendix B proposals: ≥ 3 passes at ≥ T7 (`k-montuno-10`, `-11`, `-12`, `-17`, `-18`, `k-brazil-14`); T8 has one pass among several available, no grouping; band step at T7: `k-montuno-11` (band-capable, in R) passed with the band |
| SM-PROF-3 | first 3 levels of b-walk and b-harrisline at ♩120, 2 keys | Improvisation Diploma | **Improvisation T6**; **Lines & harmony T0** |
| SM-PROF-4 | owner-like piano key-session player, jazz focus: T0–T1 rungs clean, T2 at 90 %, T3 at 70 %, in C, E♭, D, G, B♭; 20 min with reviews due on 4 days | Harmony T5, Improvisation and Reading not started, Time borrowed | Harmony ≤ T1; Technique ≤ T1 (2nd-best sub-area); Improvisation `started` (line rungs daily, block form on 3 days); Time "Measuring …" (seeded N) then its form; By ear and Sight-reading `started` within the first week of the DA doses (fresh supply exists on piano) |

## 10. Phased build plan

| Phase | Content | Files | Size |
|---|---|---|---|
| 1 | Axis model, primary + secondary map, labels, `LEVEL_HOME` + item index, `AXIS_ALIAS` (incl. `ear:pitch`), strand headers; `g-rhythm` tags; SM-MAP-1/2, SM-LBL, SM-MULTI-1 | new `src/engine/axes.ts`; courseSections.ts, snapshot.ts, styles.ts, Stats.tsx, levelTest.ts, App.tsx:1, :2116, :2150, :4321, :4351–4352, :5106; the 8 tests named in round 2 | M (~500) |
| 2a | Tier audit with the referential gate (anchors, `SYLLABUS_REFS`, owner decisions in docs/AUDIT-CONTENT-TIERS.md); SM-MAP-3…6 | new `src/engine/contentTier.ts`; docs/AUDIT-CONTENT-TIERS.md | L (data) |
| 2b | Pure helpers to `measure/`; `axisRank.ts` Stage A with sticky pass records and the bounded band step; the `ax:` rows and their merge (§4.8); `passLog` tags; Technique rungs at `rungBpm`; M1–M4; SM-RANK, SM-PASS-1/2, SM-BAND, SM-TECH, SM-BAR, SM-MIG, SM-PROF. Merge blocked by SM-MAP-4 | axisRank.ts; measure/*.ts; new storage/axisMerge.ts; cloud/drillSync.ts (the `ax:` namespace), storage/drillDirty.ts, storage/sync.ts (`rebuildProgress` keep-list), storage/progress.ts (`axisRows`); ladder.ts; sectionRank.ts (removed) | L (~800) |
| 3 | `takeLog` (heard band, `drums`), Time, Touch, `channelLog` with monotonic seeds, voice sight logging, secondary-measure routing; row-size check (each `ax:` row ≤ 24 KB, §4.8); SM-TIME, SM-TOUCH, SM-CH, SM-VOICE, SM-MULTI-2…4 | channel.ts, channelPlan.ts, take-save paths, DrillTake.tsx (heard flag), vocal runner, storage | M (~500) |
| 4 | Improvisation: `improvLog`, block tiers and form, transfer passes; line rungs T0–T4; SM-IMP | charts.ts, App.tsx:4952–4964, topLadder.ts, keyIndex.ts | M (~350) |
| 5 | Feeders for SPEC-DAILY-ALLOCATION: H pick pool (both rows) with `per.H` from DA's segments, band variants (P5), lens take, the salted block-R call, the `played` channel and shape-key freshness (AUDIT B.4), voice strengthen items; the time split itself is DA's build; SM-FLOW-1/2 (in the DA harness), SM-H-1, SM-NOVEL | workout2.ts, keyIndex.ts:604, :846, keyCoach.ts, drills/drumStyleBlock.ts, todayPlan, vocal block, App.tsx block runner | M (~550) |
| 6 | UI: radar points, rows with definitions and "what fed this axis", end states, `band-ready`, Ear form, AreaProgress, Repertoire, level-test headers; SM-ZERO, SM-REP, SM-LT, SM-EAR-3/4 | SkillMap.tsx, AreaProgress.tsx, new Repertoire.tsx, Stats.tsx, Drills.tsx, i18n | L (~650) |
| 7 | **Stage B**, after Appendix A (incl. A.8) is approved and A.7 passes: cold passes, guard, posterior form, M5 probe, the display rule; SM-GUARD | axisRank.ts, measure/sim | M (~250) |
| C1–C9, P5 | Content work (§6.4); each removes a waiver or thin spot | catalogue | S–M each |

Each phase: `npx tsc -b` before commit, its tests green, independent spec-only review for phases 2a, 2b and 4, and the course-change checklist. **The band condition never blocks before a source exists**: it is inert in 2b and becomes active per tier as band-capable exercises appear (bass today; piano / guitar with P5, C3, C8).

## 11. Dependencies

| Dependency | Needed by | State |
|---|---|---|
| SPEC-HOLISTIC-2 step 1 (cold flags, `passedAt`, `cellPass`, guard record, posterior) | Stage B | not built |
| **SPEC-HOLISTIC-2 amendment (Appendix A)**, written against v19 for v20 (H21) | Stage B | to be approved by the owner |
| **Harness re-run on the axis catalogues, incl. the M5 probe and the band condition (A.7)** | Stage B | after the amendment |
| Tier audit (phase 2a, CI gate) | Stage A | to be done |
| Content work C1–C7 | the gated feeders | separate items |
| A linking study for Ear | an Ear rank | not planned (Q11) |

## 12. Open questions

| # | Question | Recommendation |
|---|---|---|
| Q1 | Block tiers (§4.6) and free comping T5 have no syllabus anchor | Accept as `owner:` entries; review after 4 weeks of logs |
| Q2 | Time-cell tiers incl. `drums` T3, scored at the take's tolerance tier; `bandCapable(cell) = false` | Accept |
| Q3 | Voice Harmony thin (§3.5) | Keep separate; C7 |
| Q4 | `b-harrisline` in bass Improvisation | **Decided (owner, 2026-11-29)** |
| Q5 | Kind-level overlaps; `voicings-17` as two tier groups; `voicings-14` moved | Accept |
| Q6 | Stage A on warm passes without the guard | Accept with the referential, hardened CI gate |
| Q7 | Lens takes as Touch cells; the daily lens take is a new feature | Yes |
| Q8 | Classical focus: no Improvisation feeder | Accept (gated); Comping is fed for every style |
| Q9 | Drums Technique shown as "Rudiments" | Yes |
| Q10 | Placement at the epoch | Stage A rank − 1 for entry; the probe may raise it; the display keeps the Stage A tier provisional until cold data confirms or corrects it |
| Q11 | An Ear rank needs a linking study | Keep the Elo-band current form |
| Q12 | Density of core Comping and the band waivers | C3 → P5 → C1 |
| ~~Q13~~ | Improvisation block on 20-minute review days | **Resolved by SPEC-DAILY-ALLOCATION §7**: the block's weight is the Improvisation segment; below 4 min Improvisation is hosted by an F line rung inside keys, so it is fed whenever DA schedules it |
| ~~Q14~~ | Novelty rule and recency window | **Resolved by AUDIT-FRESH-ITEMS R1–R5** (§5.3) |
| Q15 | Voice course without a mic | State that the voice course needs a mic for ranks |
| Q16 | The 60-day window for fixed charts (R3d) is a judgement, not sourced | Accept 60 days; retune from the logs |

## Appendix A. SPEC-HOLISTIC-2 amendment (for the measurement work)

Written against SPEC-HOLISTIC-2 v19, to land with v20 (H21 = N1L, owner 2026-11-29: the non-tempo correction needs ≥ 24 cold attempts on ≥ 8 offered days with a clean share < 30 %).

**A.1 §1.10 area table, replaced:** "The areas per instrument are the ranked skill-map axes of SPEC-SKILL-MAP §2. Technique has sub-areas, and ranks like every area (owner 2026-12-15: the 2nd-best sub-area rule was removed; D1 applies to it). Ear areas are not ranked (SPEC-EAR-INTELLIGENCE)."

| Instrument | Areas (axes) | Technique sub-areas (every Technique family) | Old areas |
|---|---|---|---|
| Piano | Technique, Touch, Time, Harmony & voicings, Comping, Solo piano, Improvisation, By ear, Sight-reading | **scales**: k-first, scales, k-modes, k-mmhm, scale rungs of k-keyx; **arpeggios**: arpeggios, arpeggio rungs of k-keyx; **independence**: fingers, advanced, k-indep, other k-keyx rungs (the rung's ladder area wins, ladderAreas.ts) | harmony/voicing → Harmony & voicings; line-jazz → Improvisation; reading → Sight-reading; rhythm/time → Time |
| Guitar | Technique, Time, Harmony & voicings, Comping, Chord-melody, Improvisation, By ear, Sight-reading | **scales**: g-first, g-scales; **arpeggios**: g-arps, sweep / tap rungs of g-speed; **picking hand**: g-picking, g-fingerstyle, g-flamenco, other g-speed rungs; **fretting hand**: g-fretting, g-legato, g-lead | as piano |
| Bass | Technique, Time & groove, Lines & harmony, Improvisation, By ear, Sight-reading | **scales**: b-first, b-scale, b-up-scales; **plucking hand**: b-pluck, b-pick, b-slap, g-bass, b-up-pizz, b-up-arco; **fretting hand**: b-fret, b-length, b-legato, b-ext, b-up-pos | scales → Technique scales; arpeggios/chord tones and walking → Lines & harmony; groove → Time & groove |
| Drums | Rudiments, Coordination, Grooves, Fills & form, By ear, Sight-reading | one sub-area: all Rudiments families | rudiments → Rudiments; coordination → Coordination; grooves/styles → Grooves; reading → Sight-reading |
| Voice | Pitch, Time, Range & agility, Harmony, Sight-reading, Improvisation | — | pitch, time, range/agility, harmony kept; + Sight-reading, Improvisation |

**A.1b §1.10 family table, remapped row by row:**

| v19 row | v19 area | New |
|---|---|---|
| Learn-a-tune steps (transfer forms) | line or harmony area, by step | chord steps (comping the changes at transfer) → **Comping** (bass: Lines & harmony); a new melody key from memory → **coverage** + `repertoire-memory` (tunes left rank, D3); an unseen head at sight → **Sight-reading**. Voice: pitch (melody), time (placement) unchanged |
| Accompanying a singer (transfer forms) | harmony/voicing | **Comping** |
| Pop levels (transfer forms) | harmony/voicing | **coverage** (`k-pop` is Repertoire, and Repertoire never passes) |
| Bass transfer evidence | melody / lick at sight → scales; roots, guide tones, walking at sight, chart at sight → walking/groove | melody / lick at sight → **Sight-reading**; roots, guide tones, walking at sight, chart at sight → **Lines & harmony** |
| Drums transfer evidence | kicks and set-ups → grooves/styles; head or chart at sight → reading | kicks and set-ups inside the form → **Fills & form**; head or chart at sight → **Sight-reading** |
| Drum balance and soloist work | grooves/styles | **Grooves** |
| Groove Match | game | game (unchanged) |
| Jazz reading ladder | reading | **Sight-reading** |
| Capstones, composition; voice registration, text, diction; story ladder; free improvisation; trading 4s | coverage | coverage (unchanged) |
| Listening lab, Ear capstones | `repertoire-memory` | unchanged |
| PD repertoire, piece-coach pieces; licks, Encore phrases, repertoire drills | coverage | **Repertoire** (never rank) |
| Unseen rule-generated licks at sight | line-jazz | **Improvisation** (transfer form) |
| — (new) | — | improvisation-block takes on unseen material → **Improvisation** (transfer form, one exercise per family) |

**A.2 §1.2 content tier:**
- "`contentTier` is SPEC-SKILL-MAP's `contentTierOf` (overrides → key-ladder rung home tier → audited table with a non-rating basis); `styleRungTier` never sets a content tier."
- **The "Rhythm / time" row is replaced:** "Time: time families by `contentTierOf`; time cells (keyless) by click condition — 1&3, 2&4, 'and', 1 only → T2; gap, fade, none, band-only → T3; capped at T3 — scored only at tiers ≤ the take's own tolerance tier; pass = clean, onset SD and IOI CV within `tierTiming` of that tolerance tier, drift and swing not failed."
- **The Voice row** gains: "Sight-reading: channel area (reading-and-transfer pass test). Improvisation: rule checks of the scat grader (guide / landing / approach / tensions modes)."
- New rows: Comping, Solo piano, Chord-melody, Touch (fixed-tempo content tier; pass on accuracy and placement; Touch MIDI only), By ear (channel area). Technique rungs inside content axes (`b-chord`, `g-harm-1`) count at their home tier on their axis.

**A.3 §1.4:** "Thinned-click, no-click and band takes are never technique counting takes; they stay in the item's pass log, tagged, and are Time evidence."

**A.4 §1.6 / §1.7:** time cells and lens cells are `cellPass` cells (keyless, secondary measures: they never add content exercises or breadth); **step 5b, the band condition**: on Comping and Time, rank t ≥ 2 needs ≥ 1 passing take with the band **heard** on an exercise at a tier ≥ t **when an available band-capable exercise exists at a tier ≥ t**; otherwise, and on a route that cannot play the band, it is waived at t; improvisation-block unseen takes are a transfer form. Passes are sticky records.

**A.4b §1.10, the memorised-material paragraph:** only its "Only transfer forms feed level" sentence is amended (the rest of v19 :428 stays: the non-transfer learn-a-tune steps, `k-pop` and `k-accomp-voice` on a played head go to coverage and `repertoire-memory`; the licks clause; the guard-tests sentence). New sentence: "Only transfer forms feed level: a chart at sight and an unseen head at sight (Sight-reading, novel by the recency window), an unseen rule-generated lick at sight and an unseen improvisation-block take (Improvisation), chord steps of learn-a-tune comped at transfer and accompanying a singer **at transfer** (Comping); **a new key from memory (learn-a-tune step 8) is coverage and `repertoire-memory`** (D3)."

**A.4c §1.6 reading and transfer (novelty, D14):** "An attempt of a derivable item is never a reading, ear or transfer attempt, in any presentation (AUDIT-FRESH-ITEMS R1, R2: the `played` channel). A novel attempt counts only when fresh (R3): a new shape key and a new seed; a fixed melody on first exposure; a fixed chart again after ≥ 60 days (a judgement, not sourced); never after a heard demo (R5)."

**A.5 §1.16 governance:** "SPEC-SKILL-MAP owns the area list, the family → area map, `LEVEL_HOME` and the labels; a change there is a §1.10 change and needs the §9.1 harness re-run." The guard test "every family × instrument resolves to an existing area, or to coverage" reads the axis map and A.1b.

**A.6 §1.10 Repertoire, amended:** "Repertoire counts tunes and pieces completed to the cold memory step **and** drill-family tunes and licks whose level is done (3 stars), kept up by piece FSRS or a clean take within 60 days; it shows 'N learning' while none is learned; it never feeds rank."

**A.7 §9.1 harness re-run (the Stage B gate):**

| Item | Measure | Target |
|---|---|---|
| Per axis catalogue (rung tiers + `contentTierOf`; keyless for time cells, rudiments, voice) | primary honesty over the ability sweep; stalls ≥ 42 days; median days per tier; catalogue rule (≥ 3 exercises per non-empty tier, floor 2) with thin tiers listed | the §9.1 targets, or an owner-accepted exception per axis |
| Line-jazz and walking under N1L | the v19 harness scored line-jazz and bass walking as tempo areas; under D1 they rank by content and take N1L (non-tempo) | re-scored as non-tempo areas; N1L false-correction and + 2 correction rates reported |
| Band condition | days per tier at **every tier** T2–T8 on Comping and Time, with the condition bounded to R, with the band-capable exercises as they exist and at the §6.1 frequency (every second H1 visit), plus the waived tiers listed | no stall ≥ 42 days at any tier; no tier capped by a missing source (waivers listed) |
| M5 placement probe (5 cold checks at Stage A rank r, ≥ 4 clean, ≥ 3 days, within 21 days), with day and cell random effects | P(probe passes \| true cold p 0.4 at r) — false pass | ≤ 10 % (binomial 8.7 %) |
| M5 probe **power** | P(probe passes \| truly at r, cold p 0.6 / 0.7 / 0.85); the share of learners placed below their Stage A rank; with the display rule (M5d), the share whose provisional point is later **corrected** downward, and the days until cold data confirms or corrects | reported; owner-accepted target for the corrected share (binomial power 33.7 / 52.8 / 83.5 %) |
| M5 | false over-placement rate (placed above true ability by ≥ 1) after the probe; hopeless days (offered p < 0.35) in the first 30 days, under N1L (non-tempo) and the tempo rule (Technique) | over-placement ≤ 10 %; hopeless days ≤ 35 % (the §1.7a appropriateness bar) |

**Stage B of SPEC-SKILL-MAP may not ship until A.7 is met or the owner accepts each listed exception.**

**A.8 §1.15 data model and migration, amended:** "The Stage B epoch of SPEC-SKILL-MAP is a **migration, not a wipe**: it resets `rankHW` and rank only. The sticky Stage A pass records, `takeLog`, `channelLog`, `improvLog`, the `placedTier` inputs and `stageAPoint` are kept, and M5 runs on them. A fresh-start epoch (memory: fresh-start-round) is used only while there are no real users."

## Appendix B. Content-tier proposals for the audit (phase 2a)

Format: `level:tier`; **R** = key-ladder rung home tier (enters with basis `rung`), **r** = path-rating proposal, **G** = guitar grade proposal, **s** = styled level. **Every r / G value is a proposal only (`proposal` field); it can never pass the gate (§4.1). The audit enters each level with a `syllabus:`, `anchor:` or `owner` basis, a reviewer and a date, splits saturated runs (SM-MAP-6) and resolves ranges to single values.** Bass entries are looked up by RSL grade first (RESEARCH-TOP-TIERS §2.3). §4.2 values override.

| Axis | Family: proposals |
|---|---|
| **Levels and options with no rung** (round 2) | scales 1:r0 2:r0 3:r1 5–7:r2 9:r5 12:r7 15–16:r2 20:r3 23, 25, 27, 30, 34:r8 (+ the uncovered options of laddered levels) · arpeggios 1:r0 2:r1 4–5, 7, 9:r2 13:r8 14:r5 · k-sharm 1–2:r2 and the uncovered options of `-3` … `-48` · g-harm `-2`…`-9`, `-14`…`-16` uncovered options · g-cadlib `-1`, `-4`, `-9` · b-cadlib `-1`, `-3` · b-tpair `-1`, `-2` · g-tpair `-1` · g-scales `-7` · b-scale `-11` (r8). **Rule for the audit:** an uncovered option starts from its level's lowest rung tier as the proposal; the audit sets it |
| Harmony note | `voicings-13` (rootless A / B through the progressions): **T4** by the rootless anchor (§4.2), not its r8 proposal |
| Drums (single values, §4.2) | §6.3 placements as in §4.2; `d-stick-6` → Coordination T8; T0–T6 single proposals as listed below, checked against the rudiment order |
| Piano Technique | k-first 1–7:r0 8–10:r1 11:r2 · fingers 1–2:r0 3:r1 4–6:r2 7:r3 8:R4 9:r5 10:R6 11:r6 12:r7 13:R7 14:r8 15:R2 16:R4 17:R5 18:R6 · advanced 2:r4 5:r6 7:r8 (rest R) · k-indep 2:r3 5:r5 (rest R) · k-modes 3:R5, rest r8 · k-mmhm 1–26:r8 · k-keyx all R (1:3 2:4 3–4:3 5:2 6–7:3 8:7) |
| Piano Touch | control 1:r0 2:r1 3–5:r2 6:r3 7:r4 8:R3 9:r6 10:r2 13–14:r3 15:r4 16:r5 · k-pedal 1:r2 2:r4 3:r5 |
| Piano Time | k-rhythm 1:r2 2:r4 3:r2 4:r3 5:r4 6:r5 7:r6 · k-odd (jazz-tagged = core) per §4.2 |
| Piano Harmony | cadences 1:R0 2:R2 3:R0 4:r2 5:r6 6:r2 7:R2 · voicings 1–3:r2 4:r3 5–6:r4 7:r5 8–9:r6 10:r7 12–16:r8 · k-vl 1–3:r2 4:r3 5:r4 6:r5 7–8:r6 · k-theory 1:r6 2:r7 3–7:r8 · k-keys 1–4:r6 5–7:r7 8–12:r8 · k-harm 1–2:r6 3–4:r7 5–8:r8 9:r7 10–12:r8 13:r5 · k-sixdim 1–2:r6 3–4:r7 5–13:r8 (+ harris-9/10/13 r5–r6) · k-reharm 1:r3 2:r4 3:r5 4:R8 6:r7 8:R8 9–10:r8 11:r3 12:r6 13–14:r7 15–22:r8 23:r6 24:r7 · k-ctone 1:r2 2:r4 3:r6 4:r7 5–7:r8 · k-mediant 1–2:r5 3:r6 4:r7 5–8:r8 · k-cadlib rungs R2–R8, 4–5:r6 7–8:r7 9–16, 19, 25:r8 · k-dimcol 1:R5 2:r6 3–4:r7 5–7:r8 |
| Piano Comping | k-comp per §4.2 · k-brazil 1–4:r2 5–7:r3 8–9:r4 10–11:r5 12–13:r6 14:r7 (s) · k-montuno 1–2:r2 3–4:r3 5–6:r4 7:r5 8–9:r6 10–12:r7 13:r3 14:r4 15:r5 16:r6 17:r7 18:r8 19:r2 20:r4 (s) · k-gospel 1–4:r2 5–6:r3 7–8:r4 9–10:r5 11–12:r6 13–14:r7 (s) · k-souljazz 1:r2 2:r3 3–4:r4 5:r5 6–7:r6 (s) · k-organ 1:r5 2:r6 3:r7 4–11:r8 · moved: voicings-11, -17, k-reharm-5 (§4.2) |
| Piano Solo piano | accomp 1:r1 2–4:r2 5:r3 6–7:r4 8:r5 9–10:r6 11:r7 12–18:r8 · k-lh 1:r0 2–3:r1 19:r1 4–6:r2 7–8:r3 9:r4 10:r6 17:r8 · k-tex 1:r2 2:r3 3–4:r4 5:r5 6:r6 7–9:r7 10–20:r8 · k-nola 1–3:r2 4–5:r3 6–7:r4 8:r5 9:r6 (s) · moved: k-reharm-7 r8, jazz-8 r7 |
| Piano Improvisation | harris 2:r2 3–5:r3 7:r4 8:r5 11:r5 12:r6 14:r6 25:r2 (rest R) · jazz 1–2:r2 3:r3 4:r4 5:r5 6–7:r6 9–10:r8 · k-bebop 8, 10:r8 (rest R) · k-vocab 1–2:r2 3:r3 4:r4 5:r5 6–7:r6 8:r7 9–10:r8 · k-ctx 1–2:r6 3–4:r7 5–13:r8 · k-solo 1:r4 2–3:r5 4:r6 5–6:r7 7–13:r8 · k-impro 1:r0 2:r1 3–5:r2 6–7:r3 · k-tpair 6–10, 12–13, 15–16:r8 (rest R) |
| Piano By ear / Sight-reading | k-ear 1–2:r0 3:r1 4–6:r2 7:r3 8:r4 9:r5 10–11:r6 12:r7 13–16:r8 · k-phrase 1:r4 2:r5 3:r6 4:r7 5–8:r8 · k-read 1–2:r1 3–4:r2 5–6:r3 7:r4 8:r5 9–10:r6 11:r7 12–15:r8 · control-11:r0, -12:r2 |
| Guitar | g-first 1–6:G0 7–8:G1 · g-fretting, g-picking, g-legato: R, with grade levels g-picking 5:G6 6:G7 7:G5 8–9:G8, g-legato 6:G7 8:G8 · g-lead 1–2:G2 3:G3 4:G4 5:G3 6:G4 7–8:G5 9:G6 10:G7 11:G5 · g-fingerstyle 1:G1 2–3:G2 4:G3 5:G4 6:G7 · g-flamenco 1:G2 2:G3 3–4:G5 5:G6 · g-speed R8 · g-meter 1:G1 2–3:G2 4:G3 5:G4 6:G5 · g-riff 1:G1 2–3:G2 4:G3 5:G4 · g-prog 1:G4 2:G5 3–4:G6 5:G7 6:G5 7:G7 8:G8 · g-chords 1:G0 2:G1 3–5:G2 6:G3 7:G4 · g-jazz 1:R3 2:G4 3–4:G5 5:R5 6:G6 7:G7 8:G5 9:G6 10–11:G7 12:G8 13:G6 · g-theory 1–2:G7 3:G8 4:G7 5–6:G8 7:G6 · g-ctone 1–2:G5 3:G6 4–5:G7 6:G8 · g-color 1–2:G4 3:G5 4–7:G6 8–11:G7 12:G8 13:G4 14–16:G5 · g-keys 1:G5 2–7:G6 8–12:G7 · g-rhythm 1:G0 2:G1 3–4:G2 5–7:G4 8:G3 9:G5 10–11:G4 · g-jblues 1:G1 2–4:R2 · g-brazil 1–4:G2 5–6:G3 7–9:G4 10–11:G5 (s) · g-guajeo 1–2:G2 3–4:G3 5–6:G4 7–9:G5 (s) · g-soul 1:G3 2–4:G4 5–6:G5 (s) · g-cmel 1–2:G6 3–4:G7 5–9:G8 · g-cmarr 1–5:G8 · g-solojazz 1–3:R8 4:G8 · g-impro 1–2:G2 3:G4 4:G5 5:G6 6:G7 7:G8 · g-bebop 1:G2 2–3:G4 4–5:G5 6:R5 7–8:G6 9–12:G7 · g-ctx 1–2:G5 3–7:G6 8:G8 9–11:G7 · g-solo 1–2:G5 3–5:G6 6–7:G7 8–10:G8 · g-fusion R8 · g-ear 1:G1 2:G2 3:G3 4:G2 5–6:G3 7:G6 8:G5 9:G4 10–13:G8 · g-phrase 1–2:G5 3–4:G6 5–6:G7 7–8:G8 · g-reading 1:G1 2–3:G2 4:G3 5–6:G4 7:G5 8:G6 (G → T by RESEARCH-TOP-TIERS §1.2: G0 T0, G1 T1, G2–3 T2, G4 T3, G5 T4, G6 T5, G7 T6, G8 T7, ≥ G9 T8) |
| Bass | b-first 1–5:r0 6–8:r1 · b-pluck 1–2:r0 3:r1 8:r4 9:r5 12:r7 (rest R) · b-fret R · b-length 1:r0 2:r1 3–5:r2 6:r3 7:r4 · b-legato 1:R0 2:R1 3:r3 4:r4 5:r5 6–7:r6 · b-ext 1–2:r6 3:r7 4–9:r8 · b-pick 1–3:r2 4:r3 5:r4 6:r5 7–8:r6 9:r7 10:r8 · b-slap 1:r3 2:r4 3:r5 4–5:r6 6:r7 7–8:r8 · g-bass 1–2:r0 3:r1 4–6:r2 · b-up-pos 1–2:r0 3:r1 4–6:r2 · b-up-arco 1–2:r0 3:r1 4–6:r2 7:r3 8:r4 9:r5 · b-up-pizz 1–2:r0 3:r1 4:r2 · b-up-scales 1–2:r0 3:r1 4–6:r2 7:r3 8:r4 9:r5 10:r6 · b-time 1–2:r0 3:r1 4–6:r2 7:r3 8:r4 9:r5 10–11:r6 12:r7 13:r8 · b-pocket 1–2:r0 3:r1 4–6:r2 7:r3 8:r4 · b-ghost 1–3:r2 4:r3 5:r4 6:r5 · b-feel 1–2:r5 3–4:r7 5:r8 · b-swing 1–2:r6 3:r7 4–7:r8 · b-styles 1:r1 2–4:r2 5:r3 6–7:r4 8:r5 9:r6 10:r4 11:r7 12–14:r8 15:r2 16:r5 17:r7 · b-latin 1:r7 2–9:r8 · b-soul 1:r3 2:r4 3:r5 4–5:r6 6:r7 (s) · b-nola 1–2:r2 3:r3 4:r4 5:r5 (s) · b-riff 1:r1 2–3:r2 4:r3 5:r4 · b-odd 1:r6 2:r7 3–8:r8 · b-prog 1–8:r8 · b-poly 1–7:r8 · b-walk R, with 9:r5 11:r6 12–13:r7 14–15, 17–18:r8 · b-keys 1–4:r6 5–7:r7 8–12:r8 · b-counter 1–2:r3 3:r4 4:r5 5:r6 6–7:r7 8–10:r8 · b-jform 1–7:r8 · b-std 1–2:R7 3:R4 4:r8 5:R8 · b-up-walk 1–2:r0 3:r1 4–6:r2 7:r3 8:r4 9:r5 · b-impro 1–2:r2 3–4:r3 5:r4 6–7:r5 8–9:r6 10:r7 11–18:r8 · b-bebop 1:r3 2:r4 3:r5 4–5:r6 6:r7 7:r8 · b-ctx 1–2:r6 3:r7 4–7:r8 · b-solo 1:r5 2–3:r6 4:r7 5–8:r8 · b-ear 1:r0 2–3:r1 4–6:r2 7–8:r3 9–10:r4 11–12:r5 13–14:r6 15–16:r7 17–23:r8 24:r7 · b-phrase 1:r4 2:r5 3:r6 4:r7 5–8:r8 · b-read 1:r1 2–4:r2 5:r3 6:r4 7:r5 8–9:r6 10:r7 11–13:r8 · b-posread 1–2:r2 3:r3 4:r4 5:r5 6:r6 · b-up-read 1–2:r0 3:r1 4–6:r2 |
| Drums | d-first 1–4, 6, 8:r0–r2 (1–5:r0 6:r1 8:r2; 5 → Grooves, 7 → Sight-reading) · d-strokes 1:r0 2:r1 3–4:r2 5–6:r3 7:r4 8:r5 · d-rolls 1:r1 2–3:r2 4:r3 5–6:r4 7:r5 8:r6 9–10:r7 · d-diddles 1:r1 2–3:r2 4:r4 5:r2 6:r3 7:r4 8:r6 9:r5 10:r3 · d-pas 2–3:r3 4:r5 (6, 7, 10, 11 T7 by §6.3; 1, 5, 8, 9, 12 audit) · d-stick 1–2 T7, 3–5 T8 (§6.3) · d-brush 1:r7 2–4:r8 (unavailable on an e-kit) · d-indep 1:r1 2–3:r2 4–5:r3 6:r4 7:r5 8:r6 · d-feet 1–3:r2 4:r3 5:r4 6–7:r6 8:r7 · d-chapin 1:r7 2–6:r8 (RESEARCH-TOP-TIERS §6.3: 2–3 → T7) · d-time, d-rock 1–2:r0 3:r1 4–6:r2 7:r3 8:r4 9:r5 · d-funk 1–2:r2 3–4:r3 5:r4 6:r5 7–8:r6 9:r7 · d-shuffle 1–2:r2 3–4:r3 5:r4 6:r5 7:r6 8:r7 · d-jazz 1–2:r2 3:r3 4:r4 5:r5 6–7:r6 8:r7 9–12:r8 · d-latin 1:r2 2–3:r3 4:r4 5:r5 6:r6 7:r7 · d-mideast 1–2:r2 3:r3 4–5:r4 6:r5 7:r6 8:r7 9:r8 · d-prog 1:r6 2–4:r7 5–11:r8 · d-count 1–2:r2 3:r5 4:r3 5:r4 · d-linear, d-synco, d-oddtempo per RESEARCH-TOP-TIERS §6.3 (T7 / T8) · d-fills 1–3:r2 4:r3 5–6:r4 7:r5 8–9:r6 · d-form 1–2:r2 3:r3 4–5:r4 · d-song 1:r2 2:r3 3:r4 4–5:r5 6:r6 7:r7 8:r8 · d-ear 1–2:r1 3–4:r2 5–6:r3 7:r4 8:r5 · d-read 1–3:r2 4:r3 5–6:r4 7:r5 8:r6 9:r7 10:r8 11:r6 · d-notation 1–2:r1 3–4:r2 5:r3 |
| Voice | the RESEARCH-TOP-TIERS §6.2 tiers per level (path rating via `stepCatalogue`; `voiceTop` RSL grades; cap T7); counts per axis are recomputed in the audit |

---

## Appendix C. Round-1 minor notes

Section numbers in Appendices C–F refer to the version each was written against (v2–v6); §6 was restructured in v7.

| # | Fix |
|---|---|
| 1 | rank.ts lines: `deriveRank` :325, `entryCeiling` :265, `RANK_FIX` :376, `RANK_GUARDED` :165, `updateRankHW` :385 (§4.4) |
| 2 | channel.ts functions at :46, :61 (header) |
| 3 | `readingPassed` is in `measure/sim/readingPass.ts`, moving to `measure/` (§4.4) |
| 4 | `src/engine/drills/guitar.ts:74` (§4.1) |
| 5 | improvisation share 24 % (§6.4) |
| 6 | §6.3 tiers recomputed: k-impro-1 T0, b-impro-3 T3, -5 T4, -6 T5 (now out of the T0–T4 list) |
| 7 | voicings-15 stays in Harmony (§3.6) |
| 8 | item-id index for `LEVEL_HOME` (§3.6) |
| 9 | alias history footnote; `b-tune → Repertoire` listed (§3.7, §3.8 M1) |
| 10 | drums Repertoire hidden until a source exists (§2.4) |
| 11 | `b-harrisline` stays in Improvisation: Q4, decided by the owner 2026-11-29 |
| 12 | Ear exclusion list + SM-EAR-2 (§2.6) |
| 13 | `localName` all or none per locale + SM-LBL-2 (§1) |
| 14 | Latin runs in he definitions wrapped in `<bdi>` (§1) |
| 15 | AreaProgress uses the same `def` (§8.2) |
| 16 | radar label rule at 320 px (§8.1) |
| 17 | `improvLog` key, slow fresh supply, takes outside a level, clean rule (§4.6) |
| 18 | Technique uses `itemPass` at the catalogue target, like every axis (§4.3) |
| 19 | bar text from the live derivation with grouping; "a new exercise was added" when availability grows (§4.5) |
| 20 | Phase 1 file list includes the App.tsx callers and the 8 tests (§10) |

---

## Appendix D. Round-2 minor notes

| # | Fix |
|---|---|
| 1 | citations: coach.ts `ThinClick` :115, ladders :116–117; snapshot.ts `EAR_AREAS` :85, `areaOf` :183–188; topLadder.ts `topRungs` :433, `rungTiers` :453; statusLadder.ts:137's 80 % applies to the best score (§4.6 says so); `engine/drills/drumStyleBlock.ts` |
| 2 | level-test facts and headers from HEAD; ranked axes only; guitar "Jazz comping" → "Jazz guitar" (§8.4) |
| 3 | `TakeLogEntry.click` covers `'and'` and `'fade'` (types.ts:424); `'none'` tiered T3; piano drift threshold (§5.1) |
| 4 | Repertoire "learned" = `LEVEL_DONE_STARS` = 3 (plan.ts:221), not `TECH_DONE_STARS` (§7) |
| 5 | `d-first-5` → Grooves, `d-first-7` → Sight-reading (§3.6) |
| 6 | `available` excludes `b-up-*` / `b-ext` without the instrument, `d-brush` on an e-kit (§3.3, §4.4) |
| 7 | Ear Melody excludes `absolute` (§2.6) |
| 8 | N1L only on non-tempo axes; Technique uses §1.3's tempo-area rule (§3.8 M5) |
| 9 | guitar / bass sight supply has no generator: unseen items only, generator as content work C5; `sightDrill` gains a salt (§5.3, §6.5) |
| 10 | `opens-later` is used by Chord-melody only (§4.5) |
| 11 | ~~Technique ranks by the 2nd-best sub-area in Stage A too (§4.3)~~ - removed, owner 2026-12-15: Technique ranks like every area |
| 12 | logs live in `ax:` rows (§4.8, superseding the v4 "progress blob"), caps 200 each, each row ≤ 24 KB |
| 13 | voice scat chord-tone checks exist (`scatChart`, voiceGrade.ts:542) for guide / landing / approach / tensions; `motif`, `scale` feed form only, `trade` is coverage (§2.5) |

---

## Appendix E. Round-3 minor notes and Q-notes

| # | Fix |
|---|---|
| 1 | `rungBpm(d, t) = wholeBpm((rungTargetNps(t, inst, factor) × 60) / notesPerBeat(d), itemTargetBpm(d))` (keyCoach.ts:690, ladder.ts:61) (§4.3) |
| 2 | SM-TECH-3: "no nps step above home yields an exercise on a non-Technique axis" (§9) |
| 3 | "Measuring steady time" seeded from legacy timed takes, else "from your next timed take"; "0 takes" in SM-ZERO-1 (§5.1, §9) |
| 4 | Technique bar names the sub-area; the expanded row lists sub-area ranks (§4.3) |
| 5 | Chord-melody starts at T5 (`g-cmel-1`, `-2` G6); `g-solojazz` departure listed for the harness (§2.2, §4.5) |
| 6 | channel exercise unit = one per family per tier; piano Sight-reading ranks via two tiers, ≈ 3–4 weeks at ~7 attempts a week (§5.3) |
| 7 | piano sight seeds are new items; `exerciseId` strips the seed; `earCheckDrill`'s salt picks unseen catalogue items (§4.4, §5.3) |
| 8 | voice pass evidence stored in the sticky record (§4.4) |
| 9 | `WEEK_VISITS` keyIndex.ts:710; `per.H` :846; `freeCompCheck` engine/soloPiano.ts:497 |
| 10 | SM-MAP-5 names the rhythm-set anchor (§9) |
| 11 | block 14 shares block 13's tier (tempo sub-band); rhythm changes T6 in the block, walking and comping anchors (§4.6, §4.1) |
| 12 | Repertoire `card` sources named; no "hardest" without one (§7) |
| 13 | hosts: sessions with a keys block, except rung / item foci (one exercise by choice); mode foci have no keys block (§6.2) |
| 14 | lens takes tagged (`lens`) in `passLog`, filtered from rank passes; the daily lens take is a phase-5 feature (§4.3, §6.4) |
| 15 | bass H1 = a Time & groove family exercise at the working edge (§6.1) |
| 16 | monotonic seeds with a per-level high-water survive the log roll-over (§5.3) |
| Q1 | block 14 merged into 13's tier; `voicings-17` tiered per option; no tempo-defined anchor |
| Q2 | `click: 'drums'` added; `band` = heard |
| Q5 | `voicings-17` = three tier groups in v5; two (T7, T8) since v6 |
| Q6 | referential gate |
| Q7 | the daily lens take is new (phase 5); lens takes are tagged in `passLog` |
| Q8 | Comping fed for every style; only Improvisation gated for classical |
| Q10 | A.8 (§1.15), probe power row, no-drop display rule |
| Q11 | Elo-band form, ≤ 0.95, lapsed state, no "0 this week" |
| Q12 | re-framed: C3 with charts first, then P5, then C1; C4 mostly done |

---

## Appendix F. Round-4 minor notes

| # | Fix |
|---|---|
| 1 | `opens-later`: lowest tier T5; open at Harmony & voicings T4 (closed while it is T3 or below); §4.5 and §8.3 agree |
| 2 | transfer forms are primary content of their transfer families (§3.0, A.1b), not secondary measures; Repertoire / coverage feed Time only |
| 3 | `voicings-14` moved to Comping (T4: rootless + rhythm set); a P5 candidate (§3.6, §4.2, Q12) |
| 4 | minor-row H filter uses `rowAdmits(classifyOption(…))` (tonality.ts:115, :182); H2 takes the next rota item when H1 takes its own (§6.1) |
| 5 | `g-rhythm-4` → `reggae`, `-7` → `metal`, `-3` → `country` (§6.1, SM-H-1) |
| 6 | guitar core comping reaches T3 (§6.1, Q12) |
| 7 | the slot reads **total** keys minutes (T12 no-review days: 6 + 6 = 12); voice strengthen block 5–16 min (§6.2) |
| 8 | Ear: `skillsValue` returns a normalised v; the band word uses r = 600 + 1000 · v; precedence: fewer than 8 answers ever → "Started"; "hardest: <topic>" = the topic of the highest-difficulty correct answer in the last 30 days (rating events) |
| 9 | A.4b amends only the "Only transfer forms" sentence; the rest of v19 :428 stays; "accompanying a singer" only at transfer |
| 10 | the epoch row shows the Stage A tier with "provisional" (entry tier internal); the Stage A point is drawn on the dashed polygon (§3.8 M5d, §8.1) |
| 11 | SM-MAP-6 derives proposals itself, orders by level number, catches constant offsets; owner-list and anchor changes need an owner-signed commit (§4.1) |
| 12 | `voicings-17` keyed by spec index in `TIER_OVERRIDE` (options differ by `kind`, generate.ts:5726) |
| 13 | styles.ts:84–87 comment updated in phase 1; Appendix B no longer marks `k-odd` styled |
| 14 | line-jazz and bass walking re-scored as non-tempo (N1L) areas in A.7 |
| 15 | without a mic every voice axis shows "Not measured without a microphone" (Q15) |
| 16 | the channel pass test fails at 7 / 8 clean; the pace estimate assumes nearly all attempts clean (§5.3) |
| 17 | channel seeds have one position range per source: slot 0–4, R block 5–7, others 8–9 (§5.3) |
