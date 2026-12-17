# Ear course: unification audit (2026-12-17, read-only)

Scope: where Ear exercises and games keep their own loop, grader, feedback, rotation, content list, progress writer or a second copy of a shared function. Rules checked: CLAUDE.md "One shared engine per concern", memory unified-engines, no-two-layers, unified-debrief, content-registry. Pass rules and item ids (`topic:level`, choice keys, `ear-round-` session ids) are frozen: every "risk" below says whether a migration touches them.

Already unified (no action): the Ear lesson end is on the session frame (`src/ui/session/LessonDebrief.tsx`); Ear games end on `GameDebrief`; the Ear round's miss line uses the shared `roundMissText` (`src/engine/roundMiss.ts`); all topic items come from one generator (`TOPIC_GEN`, `src/engine/topicKit.ts`).

Ranked by learner-visible value. Effort S/M/L. "Frozen?" = would a faithful migration change a pass rule or an item id.

## 1. Chord-quality tables and names: 9+ copies, the same quality is labelled differently (M)
- Copies: `src/engine/topicsHarmony2.ts:340` (SEV, m7b5 = "Half-diminished (m7♭5)" at :344), `src/engine/theoryLessons.ts:96` (SEV, m7b5 = "ø7 (half-diminished)" at :100), `src/engine/topicsJazzEar.ts:35` (JQ, 23 qualities, m7b5 = "m7♭5" at :39), `src/engine/topics.ts:312`, `src/engine/topicsChordRead.ts:55`, `src/engine/topicsHarmony.ts:121` (Q), `src/engine/topicsHarmony3.ts:488` (DIA7), `src/engine/topicsInstrument.ts:757` and `:870`, `src/engine/topicsAdvGames.ts:37` (SEVENTH_Q), plus the extension voicings inline in `topicsHarmony.ts:18-70`.
- Learner-visible: the same chord is "Half-diminished (m7♭5)", "ø7 (half-diminished)" and "m7♭5" depending on the topic. Hebrew "חצי מוקטן" appears with and without the symbol.
- Shared engine: `vchord`/`Family` in `src/engine/voicing/chord.ts` plus ONE name table (symbol, EN, HE, `say` aliases) next to it. Topics read ints and names from it.
- Frozen?: choice keys (`dom7`, `7sus4`, `maj7s5`, `65`…) are stored in session records, so keep them as keys and change only the display names. No pass rule is touched. Risk low.
- None of the Ear topic files except `topicsReharmColor.ts` and `topicsTheoryPlay.ts` imports `src/engine/voicing/`.

## 2. Voicing Spy and the jazz-voicing ear items have their own voicing taxonomy and builders (M)
- `src/engine/topicsAdvGames.ts:24-84`: `VoicingKind` (closed/drop2/drop3/spread/shell/rootless/quartal/upper) and `voiceAs` build the stimuli; the answer is whatever the builder was asked for, never checked by a classifier. `VType` in `src/engine/voicing/classify.ts:10` is the same taxonomy with other ids (`close`, `shell-137`, `rootless-A/B`, `ust`, `so-what`).
- `src/engine/topicsJazzEar.ts:257-275`: `UST5` (II, bIII, bV, bVI, VI), `ustVoicing`, `rootless251` duplicate `UST_NAME` (`classify.ts:54`) and the rootless A/B forms. `topicsJazzEar.ts:637-652` `guideLine` has its own "seventh of a chord" rule (`:633`) next to `guideInts` (`voicing/chord.ts:66`). `src/engine/topicsVoiceLeadEar.ts:69` has its own `drop2` (`isDrop2` exists at `classify.ts:37`).
- Shared engine: `classifyVoicing`, `VTYPE_NAME`/`VTYPE_NAME_HE` (`voicing/lines.ts:18,27`) as the one name list; builders move next to the classifier.
- First step, cheap (S): a test `classifyVoicing(voiceAs(k, r, q)).type` agrees with `k` for every kind, root and quality. It would show today whether any Voicing Spy answer is wrong.
- Frozen?: `topic:level` ids and choice keys stay; stimuli pitches may change for the same seed (content, not ids). No pass rule. Risk low.

## 3. Two Ear area maps that disagree (M, high risk if skills move)
- `src/engine/snapshot.ts:103` `EAR_AREAS`: 7 areas (pitch, harmony, rhythm, memory, reading, expression, improv), used by progress charts (`earSnapshot.ts`, `areaColors.ts:33`).
- `src/engine/areaMap.ts:426` `EAR_AXIS_SKILLS`: 6 areas (melody, harmony, rhythm, reading, theory, improv), used by levels, promotion rounds and the placed tier. The area list is typed again in `src/engine/earLevel.ts:27` and `src/engine/earPlacedTier.ts:14`.
- Disagreement: `sequences`, `transpose`, `expression`, `dictation`, `theory`, `form`, `rhythm` land in different areas. This is the exact "area maps disagreed" failure recorded in content-registry.
- Shared engine: `areaMap.ts` as the only source; the chart view derives its groups from it.
- Frozen?: yes if skills move. Round eligibility sets E(t) are built per area (`earLevel.ts eligibleSet`), and stored ids exist (`ear:pitch` snapshot ids, `axisRows` area ids). Safe version: keep both id sets, generate one from the other through a single mapping table and a test that every skill has exactly one area in each. Do not move skills without an owner decision.

## 4. The Ear promotion round is not on the shared round runner (L, frozen rule)
- `src/engine/promotion.ts:96-99` `ROUND_PENDING['ear:*']`: "M6, Ear keeps earLevel.ts readiness + SPRT; its cooldown is retryWait". Ear is registered as kind `ear-sprt` (`:85`) but does not use `roundRun.ts`, `roundPlan.ts` or `src/ui/sessionRound.ts` (the other modules do).
- Own pieces: entry card `src/ui/EarRoundEntry.tsx` (App.tsx:5775, 6076), screen `src/ui/EarRound.tsx` (own `EarRoundEnd` at :33, App.tsx:5981), own record (`EarRound`, `earRoundRow`, `src/storage/axisRows.ts:171`), own housekeeping (`earWriters.ts earRoundHousekeeping`), own cooldown counted in calendar days (`earLevel.ts:509-511`, `cooldownDays = retryWait`), "Later hides until tomorrow" instead of the shared "next session" (`roundRun.ts` step 1, `roundPlan.ts` rule 8).
- Learner-visible: Ear's brief, Later and retry timing differ from every other course's round.
- Shared engine: `RoundBrief.tsx` / `roundRun.ts` / `roundPlan.ts` for the shell (brief, Later, one-per-session, end card). The SPRT items and decision stay Ear-specific content of the round kind.
- Frozen?: SPRT bounds, min 10 / max 30, readiness 0.9/0.8 and the retry rule must not change. Sessions-not-days (cooldown unit) is an owner-rule change, so ask first. Effort L.

## 5. Play It Back / Roots by Ear: own loop, own grader, own verdict (L)
- Loop: `src/ui/TakeShell.tsx` (3 lives, `TAKE_LIVES`/`TAKE_PASS` 70/`TAKES_PER_RUN` at `src/engine/instGames.ts:558-561`), items by `takeSeed` (own key rotation).
- Grader: `gradeSequence` (`instGames.ts:290`) with `alignPcs` (`:260`) and `timeWindow` (`:287`), not `src/engine/drills/analyze.ts`.
- Feedback: `HearPlay.tsx:93-99` builds a one-line "n right · n wrong note · n missed · in time %" itself instead of `TakeReview`/`missWhy` (never-bare-not-yet, diagnostic feedback).
- Progress writer: a separate item state per game, instrument and key (`src/engine/gameKeys.ts:24` `GAME_KEY_CLEAN = 70`, a second copy of `TAKE_PASS`).
- Shared engine: Drills take analysis + `TakeReview` + the Drills session frame.
- Frozen?: 70 % pass, lives and take counts are pass rules. Move the code, keep the numbers. Effort L; do after the piano take path is stable.

## 6. Three timing-window functions (S/M)
- `src/engine/instGames.ts:287` (ms, 80-160), `src/engine/sungWindows.ts:71` (seconds, beat/3, min 0.12), `src/engine/voiceGrade.ts:52`; the drill side lives in `src/engine/drills/grace.ts`. Same concern, four rules.
- Fix: one `onTimeWindow(bpm, profile)` with the existing constants as profile values.
- Frozen?: the numbers are pass rules: lift them as they are, with a test that pins today's outputs. Effort S-M.

## 7. Ear challenges in Licks (find the lick, sentence, transpose) (M)
- `src/ui/EarVocab.tsx:180` `FindPanel`: own count-in, own loop; `:128` own `SentenceDebrief`; `src/engine/earVocab.ts:158` own grader `gradeFind` (quarter-point penalty per wrong tap), `:166` own XP/rating events, `:179` `transposePlan` picks the key itself.
- Shared engine: the lick take path (`LickTrainer`) already ends on `ListDebrief`; find/sentence/transpose should enter that frame and the `TakeReview` marks, and the target key should come from `keySets`/`freshKeys`.
- Frozen?: item ids are lick ids (unchanged). Score formula in `gradeFind` is a rating input; pin it and move it. Effort M.

## 8. Key and variant rotation: none shared (M)
- A topic lesson is `n` independent random items (`topicKit.ts:92`, seed `Date.now()` at `src/ui/App.tsx:2115` and `src/engine/path.ts:2168`). Each generator picks its own root (`topicsHarmony.ts:~27` `50+rnd*7`, `topicsHarmony2.ts:~360` `50+rnd*8`, `topicsAdvGames.ts:103` `rnd*12`). Nothing balances answers or roots inside a set, so a 6-item set can repeat the same answer and root; there is no `keySets`/`freshKeys`/`takeStore` use anywhere in Ear.
- Shared engine: `src/engine/practice/keySets.ts` + `src/engine/tunes/fresh.ts` for roots; one "plan the set" step in `topicLesson` that stratifies answers and roots (the generator gets `answer`/`root` hints).
- Frozen?: ids stay (`${topic}-${i}`). Do NOT apply to promotion-round items (`earWriters.ts:125-126`, SPRT item draw is the frozen rule). Effort M.

## 9. Content descriptors: no registry for Ear yet (L, wait for the registry build)
- SPEC-CONTENT-REGISTRY is "not built". One Ear topic level is declared in: `TOPIC_GEN` (title, skill, levels, inline difficulty), `TOPIC_TAGS` (`src/engine/taxonomy.ts:164` and ~120 assignments across ~35 topic files), `EAR_TIER` (`src/content/earTier.ts`), `EAR_AXIS_SKILLS` (`areaMap.ts:426`), `snapshot.EAR_AREAS`, the path step catalogue (`path.ts`) and `pathBonus.ts:23-47` for Ear games.
- Fix: a conformance test now (every Ear topic level has tier, tags, area, difficulty), the registry later.
- Frozen?: no ids change. Effort S for the test, L for the registry.

## 10. Lesson loop for open Ear answers (S, note only)
- `src/ui/Lesson.tsx:1264` `FeedbackBanner` and `src/engine/coach.ts:64,135` (`retryCoach`/`revealCoach`) give feedback for choice items; open takes (sing `src/game/controller.ts:935`, sing-seq `:1111-1112`, rhythm-read `:1253-1280`) use the controller's own graders (`gradeRun`, `gradeSungWindows`, `gradeReading`). These are shared with the Voice course (same Lesson screen), so the split is against the instrument courses, not inside Ear. Low value until item 5 is done.
- Eight other callers build items straight from `genTopic` (`Exams.tsx:20`, `rush.ts:407`, `tournament.ts:43`, `tasteLessons.ts:31`, `basics.ts:158`, `placement.ts:22`, `adaptive.ts:146,212`). Same generator, so only item 8's set planning applies.

## Ear items that would benefit from the voicing engine
Answer tables vs `src/engine/voicing/tensions.ts`: the Ear tables do NOT duplicate `tensions.ts` itself. That file holds role rows per interval (chord/guide/available/altered/avoid/outside, `ROWS` at `:44`) with no names and no answer choices. What the Ear tables duplicate is `chord.ts` (quality → intervals, 9+ copies, item 1) and `classify.ts` (voicing types and upper-structure names, item 2). `tensions.ts` is an opportunity, not a duplicate: it could make distractors honest.
- `extensions` (`topicsHarmony.ts:18`): L1-L2 answers (7 / 9 / 13; ♭9 ♯9 ♯11 ♭13) can take their "sounds right on top" set from `rolesByInterval` for the dominant context, so a distractor is never a note the chord can carry (avoid-note distractors).
- `voicing-type` (Voicing Spy, `topicsAdvGames.ts:85`) and `voicings` (`topicsHarmony.ts:75`): check the answer with `classifyVoicing`; names from `VTYPE_NAME(_HE)`.
- `upper-rootless`, `jazz-changes`, `reharm-spot`, `guide-line` (`topicsJazzEar.ts:288,545,585,653`): quality ints, UST names and the guide-tone rule from `vchord`/`guideInts`.
- `seventh-chords`, `triads`, `chromatic-harmony` (`topicsHarmony2.ts:290,357,482`): quality table and names from the shared name table (item 1).
- `modes-ear` (`topicsJazzEar.ts:379`): verify the chord-scale answer against `chordScales` (`tensions.ts:152`) (not read in this audit; check before relying on it).
- `ct-degree`, `modern-color`, `func-color` (`topicsReharmColor.ts`) already import the voicing engine. Use them as the pattern.

## Suggested order
1. Item 2 consistency test and item 9 conformance test (S, no behaviour change, would find real errors).
2. Item 1 name table (learner-visible).
3. Item 3 area-map mapping table and test (no skill moves).
4. Item 6 timing windows lifted as-is, then items 7 and 5.
5. Item 4 only with an owner decision on the cooldown unit (days vs sessions).
6. Item 8 after the registry decision.

Not touched: any file in `src/`. No DB reads were needed.
