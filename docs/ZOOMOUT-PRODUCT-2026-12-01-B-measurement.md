# Zoom-out B: measurement, adaptivity and progress. Is the product finished? (2026-12-01)

**Question (owner, 2026-12-01).** "Before we declare the product finished and only needing tests for tweaking: are we there? Check deeply." This audit takes the measurement, adaptivity and progress angle.

**Method.** Read-only. I checked the code on `redesign-v2` at HEAD `89c50bb4`, the revision specs (PM v12.18, DA v16.6, TV v32.5, LT v2.12, PL v3.13, BADGES v13.9, DF v12.4, HOLISTIC-2 v20, SKILL-MAP, FINGERING v28, INPUT-SOURCE v1), docs/research/MEASUREMENT-AUDIT.md, the AUDIT-HOLISTIC-* and AUDIT-ZOOMOUT-A…D reports and MORNING-QUESTIONS. I changed no code.

**Legend.**
- **LIVE** = deployed (0.151.3).
- **BUILT** = merged on the branch but not deployed (0.152.0 = TV phase 0 pass 1).
- **SPEC** = specified (clean review) but not in the code.
- Sizes follow the repo's scale, in agent-days including tests: S ≤ ½, M 1–2, L 3–5, XL > 5.

## 1. Verdict

**No, not yet.** The **measuring layer** is unusually deep and honest. MIDI touch, drums, voice and the guided mic paths are near "finished, tune with tests". The **adaptive layer** works on today's rules: key session, coach, new daily workout slice 1 and an offer gate on the main selection paths.

What is not finished is the **progress and evidence layer** that turns those measurements into a level the learner can trust. The approved model is not in the code:
- Level 0–8 and SKILL-MAP Stage A (`axisRank.ts` does not exist yet);
- the Ear promotion round;
- cold-evidence ranks (HOLISTIC-2 step 1 / SM Stage B);
- the 70 measured badges;
- the revised level test.

Learners still see Elo, pp–ff, `sectionRank` and three area taxonomies (AUDIT-ZOOMOUT-A).

**Nothing in the measuring layer has been validated against real players or teachers:**
- the audio graders are tested on synthetic signals only;
- the level thresholds are tuned on simulated learners with assumed parameters;
- the only real traces come from one player (the owner) on one keyboard.

"Only tests and tweaking" is true for the graders. It is **not** true for levels, placement or daily balance.

## 2. What is LIVE (the measuring and adapting layer)

| Area | What is live | Where | Quality / risk |
|---|---|---|---|
| MIDI piano | Note-on/off and velocity timestamps, pedal CC64/CC67, live marks, a "why" line, a review sheet; touch engine G1–G15 (dynamics shape per hand, accents and their positions, articulation per hand, swing vs the phrase or the tempo band, trills, late leaps, melody over accompaniment, subito, una corda, pedal per change); a velocity calibration with p/mf/f checks | `drills/analyze.ts`, `touch.ts`, `velCal.ts`, `pedal.ts` | Strong. Release velocity and aftertouch are skipped on purpose |
| Piano by mic | Guided by the score: chroma per expected chord, YIN on single notes; relative p/f, cresc shape, legato vs staccato; an explicit "no claim" when the mic can't tell | `pianoMic.ts`, `micTouch.ts` | Honest limits. Pitch classes only inside chords; fast runs merge |
| Guitar (mic / MIDI guitar) | Onsets, pitch frames, bends, vibrato, chord-change gaps, palm mute, ring check; a closed-set chord recognizer with a margin ("play again", never a guess); tuner; MIDI guitar channels | `guitarAnalyze.ts`, `chordRecognize.ts`, `midiGuitar.ts` | Polyphony works only against a known candidate set. MIDI-guitar pitch bend is dropped at input |
| Bass (mic) | Odd/even evenness, loudness SD, note lengths and release accuracy, kick lock, ghosts, swing, slap class, drift | `bassAnalyze.ts` | Good |
| Drums (e-kit MIDI) | Per-limb timing, voice map, velocity bands, accents, ghosts, flams and drags, hat openness, chokes, swing, pocket, endurance drift, polyrhythm | `drumAnalyze.ts` and others | The reference implementation |
| Drums (acoustic, mic) | 8-band templates from a 4-hit-per-drum calibration, NNLS split, an UNSURE mark (an unsure take is never counted) | `drumAcoustic.ts` | Best effort, limited to 2–4 voices |
| Voice | YIN f0 with AGC, echo cancellation and noise suppression off; 60 ¢ pass; loose timing grade; messa, scoop, brightness (soft); voice range | `sing.ts`, `voiceGrade.ts`, `vocal.ts` | Good. No noisy-room guard beyond confidence and the input check |
| Input integrity | Pre-take input check and in-take watchdog; INPUT-SOURCE status (the take stops when a known keyboard is missing; no input = technical failure) | `inputCheck.ts`, `speech/inputSource.ts` | Good |
| Latency | Play-along calibration per input; device delay split from the player's habit; output-timestamp clock | `latency.ts`, `LatencyCalibrate.tsx`, `piano.ts` heardAt | **Optional.** An uncalibrated mic defaults to 70 ms (`inputLatency`, `beginnerCapture.ts:101`) |
| Diagnostic feedback | Phases 0, 1a and 1b′: an exact-match fast path ("you played contrary, credited to that exercise") | `engine/diagnose/*`, `DiagLine.tsx` | Phase 1c (void and credit) waits for HOLISTIC-2 step 1 |
| Long-term model | Per-finger/leap timing findings as hypotheses with confidence; tendency traces (per-note trace v3); profile digest to the AI | `analysis/model.ts`, `profile.ts`, `drills/tendency.ts` | Traces upload only from calibration accounts (`calibUpload.ts`) |
| Adaptivity | Key session (rise on every clean take, never the same take twice); coach with ceiling and plateau; FSRS for licks and key cells; game tiers; Ear Elo frontier | `keyCoach.ts`, `coach.ts`, `fsrs.ts`, `rating.ts` | Works. Passes rest on warm EWMA/`passLog` (≥ 0.95 × target), i.e. warm-peak evidence |
| Daily allocation | DA slice 1: new daily workout on piano, guitar and bass; pace per course; one area per block; offer gate on every pick | `dailyAllocation.ts`, `workout2.ts`, `dailyPlan.ts` | No day-to-day rebalancing, check pass or tilt yet |
| Offer gate (PM §15) | Partial (OG-0/1/2a-like): progressions wait for plain ii-V-I; minor rows | `offer/gate.ts`, `graph.ts`; used by keyIndex, workout2, pathMastery, DA | 5 owner questions open (MORNING Q2); OG-2b area ceilings wait for PM phase 1/E |
| Level test / placement | Instrument level test (0.80 rules), Ear Find my level 3.0 | `drills/levelTest.ts`, `placement.ts` | The LT v2.12 / PL v3.13 rules are not built |
| Progress display | Elo bands, pp–ff `DYN`, `sectionRank`, XP level, ~1,500 generated badges, weekly league, streak | `rating.ts`, `courseSocial.ts`, `badges.ts` | **All slated for retirement by PM.** This is the two-layer state the owner fears |
| AI coach | Edge function `toneturn-ai`, `cloud/ai.ts`, profile digest with confidence | | Payload still follows SPEC-AI §2 (ratings). PM §6.28 payload not built |

## 3. Specified, not built

| Spec / part | What it adds to "measures you correctly and adapts" | State | Size |
|---|---|---|---|
| TV phase 0 (shared result layer) | One result-row path, run lifecycle, test kind, streakDays. Foundation for the rest | pass 1 BUILT (0.152.0, not deployed); further passes SPEC | M (remaining) |
| PM phase 0 + E0 | Label units, leftover guards in report mode, freshness/channel fixes, `RatingEvent.ch`, the test path | SPEC | M + M |
| SKILL-MAP Stage A + PM phase 1 | `axisRanks()` content-tier rank from sticky warm passes (marked provisional), `shownHW`, `levelUps`: **the Level 0–8 source** | SPEC (`axisRank.ts` absent) | M–L |
| PM phases 2–5, 7 | Progress screens, SkillMap, Over time, Momentum/league/moment, Path ladder, word sweep; guards to fail mode | SPEC | L + M + M + L + S |
| PM phase E: Ear levels | Readiness gate, promotion round (90 % confidence of ≥ 70 %, growing cooldown), seeded test, `CONCEPTS` | SPEC (no promotion code) | L |
| PM phase 6 + OG-2b/3 | Server `course_levels` v2; area ceilings in the offer gate | SPEC | M + M |
| BADGES B0–B4 | 70 measured badges, one records strip, no badge XP | SPEC | M–L |
| LT v2.12 / PL v3.13 | Start one step below what is known, median `placedTier`, hollow Placed, re-test rule, no silent lowering | SPEC | M |
| DA slices 2+ | Balance ledger across days, check pass, tilt, Ear minutes, game-block rule | SPEC | L |
| HOLISTIC-2 step 1 = SM Stage B | Cold takes, V1 item pass, rank by passed exercises with tier guard (P ≥ 0.9, sequential), current form, 2-up-1-down cold staircase, skip log, break table | SPEC; reference code only in `engine/measure/sim` (not wired) | XL |
| DF phase 1c | Void/credit for every case outside the fast path | Waits for H2 step 1 | M |
| FINGERING v28 | Per-cell fingering coach, hold cap, teacher flag | Only F1 (per-note log) built | L |
| Learning rate / spiral returns | Per-learner pacing (4 rates, shrinkage); SP §3 return visits | Research done, owner questions pending; not built | M + L |
| HOLISTIC-2 §9.2–9.6 validation | Reliability gate (≥ 0.7 levels), shadow mode, teacher agreement study (PI §3.5), latency injection tests 0/8/15/25 ms | Not started (only the §9.1 harness exists) | M (tooling) + owner/people time |
| PM §6.28 AI payload | AI gets levels and patterns, no ratings | SPEC | S–M |

**Rough remaining build to the approved model (excluding H2 Stage B, fingering and learning rate):** about 25–30 agent-days plus review rounds.

## 4. Top gaps, ranked by impact on "measures you correctly and adapts"

| # | Gap | Why it matters | Blocks launch? | Fix / size |
|---|---|---|---|---|
| 1 | **The level the learner sees is not the approved one.** No Level 0–8, no `axisRanks`, Elo/pp–ff/`sectionRank` and three taxonomies still on screen; "1 exercise to Level 3" has no source | The learner can't trust or understand their level, which is the core of "#1 in measurement". Two layers live together | **Yes** | TV0 → PM0/E0 → Stage A + PM1 → PM2–5, 7 with B0–B4. L–XL total |
| 2 | **No validation against reality.** Audio graders tested on synthetic signals only (e.g. `tests/chordRecognize.test.ts` uses `pluckSamples`); no recorded-audio corpus in the repo; level thresholds tuned on simulated learners with assumed day/cell SDs; calibration traces = one player on one keyboard; no teacher agreement study; no reliability gate | False misses or passes on other phones, rooms, instruments and voices go unseen. The claim "measures you correctly" is unproven | **Yes for the mic paths** (a small corpus); no for the full study | (a) A real-take corpus: 3–6 players × phone/laptop × quiet/noisy room × piano/guitar/voice/acoustic drums, with hand labels, run as regression tests (M + people time). (b) A teacher agreement study on ~200 takes before any absolute claim (owner task). (c) Latency injection tests (S) |
| 3 | **Latency calibration is optional; the mic default is 70 ms** | Phone mic round-trips vary widely (iOS vs Android, Bluetooth output). An uncalibrated new user gets systematic early/late misses and early-bias "habits" | **Yes** (cheap) | A one-time play-along (or tap) before the first timed mic/MIDI take per device; refuse implausible values; Bluetooth warning. S–M |
| 4 | **Passes and ranks rest on warm-peak evidence** (EWMA, `passLog`, best-ever records); cold model only in the sim | Over-states level after warm-up. Plateau and demotion logic can't be honest. DF 1c and fingering wait for it | No, **if** Stage A shows "provisional" as SM specifies | H2 step 1 / SM Stage B. XL; ship after launch with shadow mode (H2 §9.3) |
| 5 | **Daily balance is one day deep** (DA slice 1: no ledger, check pass or tilt) | "Adapts" is weak across days: an area skipped on Monday isn't owed on Tuesday | **Yes** (owner: Today must be the complete answer) | DA slice 2. L |
| 6 | **Placement rules are the old ones** (LT/PL revisions not built) | First impression; over- or under-placement drives everything downstream | Recommended yes | M |
| 7 | **Ear level** still comes from Elo / Ear Index; the promotion round is not built | Ear is a headline course; its level can't drop or rise honestly | No (PM §3.6 interim allowed) | Phase E. L |
| 8 | **Offer gate incomplete**: 5 owner questions open, no area ceilings | Content can be offered above the learner on paths not yet gated | Partly: answer the 5 questions, finish OG-2a everywhere | M |
| 9 | **Missing measurements, mostly honest "no claim"** (§5) | Tone, time feel and phrasing are where teachers spend time | No, but the app must **say** what it does not measure (R3 "tone/posture stated as unmeasured" is still missing) | Copy S; measures later |
| 10 | **Data for the AI coach**: payload still rating-based; per-note traces leave the device only for calibration accounts; no cross-device dedupe of "cold" takes | The AI may speak the retired language; long-term error patterns stay per device | AI payload: yes, with PM phase 2 | PM §6.28 S–M; trace sync policy (privacy decision) |

## 5. Missing measurements (what a teacher hears that the app doesn't)

| Dimension | MIDI | Mic | Note |
|---|---|---|---|
| Dynamics / touch | Measured (relative to the calibrated span) | Relative only (≥ 5–6 dB steps); no absolute pp…ff | Honest |
| Articulation | Per hand, legato overlap rule | Legato vs detached only, ≥ 250 ms apart, below C6 | Honest |
| Swing / time feel | Swing ratio vs the phrase or tempo band; drift | Bass, drums: yes; guitar/voice: onset only | **Missing:** micro-timing as style (lay-back/push per beat) on piano and guitar; only the drum "pocket" |
| Tone quality | n/a | Brightness change soft only; no guitar buzz/muting, no vocal breathiness (HNR unreliable on phones) | Not measured, and not said on screen |
| Voice-leading quality | Rule grade of the chosen voicings (`voiceLeadAnalyze.ts`) | Pitch classes only | OK for drills; open comping unjudged |
| Phrasing / improvisation | Phrase length, arcs, motifs, development (`improvPhrasing.ts`) | Same, from pitch frames | Descriptive, not validated against teachers (H2 says hint-only until labelled) |
| Guitar polyphony | n/a | Closed set only; open strumming patterns graded by onset and ring check | Fine for the curriculum; not "listen to anything" |
| Posture / injury | — | — | Unmeasurable; H2 §15 briefs only |

## 6. Which items block launch

1. Deploy 0.152.0 and finish **TV phase 0**.
2. **PM phases 0–5 and 7 on SM Stage A**, with **BADGES B0–B4**: one level language, provisional marks, guards in fail mode. Ear can ship on the §3.6 interim.
3. **Mandatory latency calibration** for timed takes, plus injection tests.
4. **A real-take regression corpus** for the mic graders (piano-mic, guitar chords, voice, acoustic drums) in quiet and noisy rooms, with any threshold fixes it shows.
5. **DA slice 2** (cross-day balance).
6. **LT/PL revised placement**.
7. **Answer the 5 offer-gate questions** and gate every remaining selection path.
8. **The AI payload aligned to PM §6.28**, and a one-line "not measured: tone, posture" where relevant.

**After launch (with real users):**
- HOLISTIC-2 step 1 / SM Stage B in shadow mode first;
- the reliability gate;
- the teacher agreement study;
- Ear phase E, if not done before;
- DF 1c, the fingering coach, the learning rate and the spiral returns;
- refits of ρ, the staircase steps and the Elo/need weights from the traces.
