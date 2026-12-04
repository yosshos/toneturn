# Specs index

Doc status: canonical — the map of every docs/SPEC-*.md and who owns what (2026-12-01)

**How to use.** Check this index before you build anything from a spec. The canonical owners are listed first: for a topic, follow the spec named in "Owner topics" of a canonical row. A **partly superseded** spec may be followed except for the sections its `Doc status:` line names; read those in the new home first. A **superseded** or **historical** spec is reasoning and history only: never build from it. Every spec carries a `Doc status:` line under its title, and `tests/specsIndex.test.ts` checks that line, this table and the pinned versions. When a spec's header version changes, the guard fails until its row here and every row that pins it are re-checked and re-pinned. That failure is the signal to re-read the dependents. "Pins" are the versions of the specs a row's status was judged against.

Counts: 28 canonical, 30 partly superseded, 5 superseded, 5 historical (68 specs).

## Who owns what

- **Levels, the skill scale, effort and XP, the Path as a level ladder, retired words and the leftover guards:** SPEC-PROGRESS-MODEL.
- **Badges and the records strip:** SPEC-BADGES.
- **Shared progress mechanisms and the server progress functions:** SPEC-TEACHER-VIEW §4.2–§4.3.
- **Social server functions (friends, league, week XP, class board, feed, practised_on):** SPEC-SOCIAL v2.6.
- **The daily split and the balance ledger:** SPEC-DAILY-ALLOCATION.
- **Level tests:** SPEC-LEVEL-TEST (instruments and voice) and SPEC-PLACEMENT (Ear).
- **Skill-map axes:** SPEC-SKILL-MAP. **Feedback lines:** SPEC-DIAGNOSTIC-FEEDBACK. **The climb:** SPEC-CLIMB-SYNC.
- **AI payloads and prompts:** SPEC-PROGRESS-MODEL §6.28 (ZOOMOUT-PLAN decision 6); SPEC-AI.he for structure only.
- **What may be offered, in what order (the one offer gate):** SPEC-PROGRESS-MODEL §15 (canonical for every selector: Today, the key session, workouts, the path, the coach, doses, games, licks, repertoire, teacher suggestions, AI actions; DA, TV, LT, PL and BADGES point to it).

## Index

| File | Status | Version | Owner topics | Superseded by | Pins |
|---|---|---|---|---|---|
| `SPEC-PROGRESS-MODEL.md` | canonical | v12.18 | levels, the skill scale, effort/XP, Path as a level ladder, the one offer gate (§15: `canOffer`, prerequisite graph, selector registry), retirement inventory, leftover guards, migration | — | `SPEC-BADGES.md` v13.9; `SPEC-TEACHER-VIEW.md` v32.5; `SPEC-LEVEL-TEST.md` v2.12; `SPEC-PLACEMENT.md` v3.13; `SPEC-SKILL-MAP.md` v7; `SPEC-DAILY-ALLOCATION.md` v16.6 |
| `SPEC-BADGES.md` | canonical | v13.9 | badges (70 definitions), records strip, unlock moment | — | `SPEC-PROGRESS-MODEL.md` v12.18; `SPEC-TEACHER-VIEW.md` v32.5; `SPEC-LEVEL-TEST.md` v2.12; `SPEC-PLACEMENT.md` v3.13; `SPEC-SOCIAL.md` v2.7 |
| `SPEC-TEACHER-VIEW.md` | canonical | v32.5 | shared progress mechanisms (§4.2: result kinds, session-id grammar, streak, session run, writer registry, unowned writers), teacher view, server progress functions (§4.3) | — | `SPEC-PROGRESS-MODEL.md` v12.18; `SPEC-BADGES.md` v13.9; `SPEC-LEVEL-TEST.md` v2.12; `SPEC-PLACEMENT.md` v3.13; `SPEC-SOCIAL.md` v2.7 |
| `SPEC-DAILY-ALLOCATION.md` | canonical | v16.6 | daily allocation: time split by axis, balance ledger, workout and session hosting | — | `SPEC-PROGRESS-MODEL.md` v12.18; `SPEC-TEACHER-VIEW.md` v32.5; `SPEC-BADGES.md` v13.9; `SPEC-LEVEL-TEST.md` v2.12; `SPEC-PLACEMENT.md` v3.13; `SPEC-SOCIAL.md` v2.7; `SPEC-SKILL-MAP.md` v7; `SPEC-SCALE-SWITCHING.md` v6.1 |
| `SPEC-LEVEL-TEST.md` | canonical | v2.12 | instrument and voice level-test rules (search, start point, result, re-tests) | — | `SPEC-PROGRESS-MODEL.md` v12.18; `SPEC-PLACEMENT.md` v3.13; `SPEC-TEACHER-VIEW.md` v32.5; `SPEC-BADGES.md` v13.9 |
| `SPEC-PLACEMENT.md` | canonical | v3.13 | Ear level test (Find my level), Ear placedTier and seeding | — | `SPEC-PROGRESS-MODEL.md` v12.18; `SPEC-LEVEL-TEST.md` v2.12; `SPEC-TEACHER-VIEW.md` v32.5 |
| `SPEC-SKILL-MAP.md` | canonical | v7 | skill-map axes, Time measure, Repertoire beside rank | — | `SPEC-PROGRESS-MODEL.md` v12.18 |
| `SPEC-DIAGNOSTIC-FEEDBACK.md` | canonical | v12.4 | diagnostic feedback lines | — | `SPEC-PROGRESS-MODEL.md` v12.18 |
| `SPEC-SOCIAL.md` | canonical | v2.7 | social data contract: friends, league, week XP, class board, feed, practised_on, duets, rooms, Bingo, profile card | — | `SPEC-PROGRESS-MODEL.md` v12.18; `SPEC-BADGES.md` v13.9; `SPEC-TEACHER-VIEW.md` v32.5 |
| `SPEC-AI.md` | canonical | — | key mastery AI notes | — | `SPEC-PROGRESS-MODEL.md` v12.18 |
| `SPEC-CLASS-NOTIFICATIONS.he.md` | canonical | v2 | class notifications (teacher, student, parent) | — | `SPEC-TEACHER-VIEW.md` v32.5 |
| `SPEC-SUNG-TIME.he.md` | canonical | — | timing in sung exercises (window grading, pitchless click and blanking, srun tempo ladder, sung-line staff) | — | — |
| `SPEC-VOICE-2.he.md` | canonical | v9 | voice course: 7th axis Expression & control, voice axes and content tiers, voice DA source (`vocalSource`), voice offer learner, level unlock, versioned voice starts (`ax:voice2:starts`), voice coach feedback, new voice content 2401–2455; amends SM §2.5/§3.0/§3.5 and DA §3.3, §4.2 rule 8 | — | `SPEC-SUNG-TIME.he.md`; `SPEC-SKILL-MAP.md` v7; `SPEC-DAILY-ALLOCATION.md` v16.6; `SPEC-PROGRESS-MODEL.md` v12.18; `SPEC-LEVEL-TEST.md` v2.12 |
| `SPEC-SAX.he.md` | canonical | v6 | sax course, draft 6 after review round 5 (not for build): registered through the course registry (R1 names: `InstrumentDef.mono`, `CourseEntry`, `piece` 'sax-alto'/'sax-tenor'; gate = R3 `wiringGaps` empty; build order R3 → R1 → mono layer → sax; server migration for 'sax' incl. the level-test session regex and its client twin `SESSION_COURSES`); shared octave stage first (score-informed octave robustness from an SNR sweep up to each profile's `maxHz`, sounding-pitch reference, `noteOctave` → offset/state/f0Sure/reason incl. 'no-sub', `octavePolicy` strict/phrase/free; voice holds move to 'phrase' by owner decision, upward flips only, 21 affected kinds incl. PHONATION's, versioned, closed golden list, frozen transitive closure kept until the mono analyzeTake gate), generic monophonic profile (`MonoProfile`, per-profile voiced gates, filtered envelope tap with `envAt0`), `monoNotes` with DP alignment and `analyzeTake`/`analyzeTouch` mono mode (no piano velocity/release factors; drift, tongued swing, trills and leaps kept; Harris lenience by family role), sax axes and content tiers (classical Sound T6–T7 without altissimo), the sax speed bench, written-pitch space, `saxSource` for the daily plan, sax measurement limits | — | `SPEC-VOICE-2.he.md` v9; `SPEC-SUNG-TIME.he.md`; `SPEC-SKILL-MAP.md` v7; `SPEC-DAILY-ALLOCATION.md` v16.6; `SPEC-PROGRESS-MODEL.md` v12.18; `SPEC-LEVEL-TEST.md` v2.12 |
| `SPEC-VOICE-PHONATION.he.md` | canonical | v4 | voice phonation, draft 4 after review round 3, aligned to SAX v5 (not for build): on-device spectral/phonation analyser (`src/engine/mono/spectral.ts`, LPC formants with per-vowel f0 bands from the highest k-cluster, `f0Sure` reported only, hum, trill rate on SAX G20's `envTrack` envelope), calibration inside each vowel's band A (`vowelCal`, per-vowel `live`), mic approval by track label (take credit only), shadow mode (`PHONATION_LIVE`) with Wilson-bound exit, `trillGrade` with continuity from the envelope (hysteresis, block-time holes; trill intonation weight 0; PCM-validated), trill levels as a non-path warm-up (`sovt-trill-grader` claim) until validated, hum and straw levels on the path on existing graders, no Expression credit from shadow passes, open-ended range glides (`voiceRanges`, synced with push-back), families v-sovt (Range) and v-vowel (Expression), levels 2501–2508 and 2511–2518; amends V2 §4.1, the V2 §4.2 pacing rule, (for v-vowel only) the V2 §3.2 AGC rule, and SAX 7.2.1's closed list after approval | — | `SPEC-VOICE-2.he.md` v9; `SPEC-SUNG-TIME.he.md`; `SPEC-SAX.he.md` v5; `SPEC-SKILL-MAP.md` v7; `SPEC-DAILY-ALLOCATION.md` v16.6; `SPEC-PROGRESS-MODEL.md` v12.18 |
| `SPEC-COURSE-REGISTRY.he.md` | canonical | v3 | course and instrument registry, draft 3 after review round 2 (not for build): one registry (`COURSE_DEFS` of `CourseEntry`, `INSTRUMENT_DEFS` of `InstrumentDef`, `CourseMode`; primitives and ids, `import type` only) that defines and classifies courses and instruments; `familyOwner({family})` with per-classifier legacy views (incl. game title/verified, item-id `itemCourse` for lick:/tx:, per-course `drillPrefix`) that keep today's answers byte for byte; eight named KNOWN_GAPS sized in R3 (`gBassAsGuitar`, `voiceAsKeysInSnapshot`, `voiceAsPianoInHub`, `unownedAsKeys`, `transcribeAsPianoEvenness`, `voiceGameTitle`, `voiceGameVerified`, `lickItemByIdSegment`), fixed one by one in step 13 with the two owner-visible voice-game gaps first; the local unions derived from membership flags (`as const satisfies`, `Equals` per union, rows checked against data); modes inside a course (organ in keys, upright in bass via `modeOf(c, bassTuningOf(s))`, track gate `unfrettedBass` kept separate; fretless display an owner question); one-way ratchets (per-file equality with a committed `{patterns, ceilings}` json; a raise needs review); server lists each with a declared expectation, the server dropping the drums level named as a gap with a dry-run migration step 13b and an owner question; `ui/courseView.ts` for App.tsx course decisions proved by a per-course `courseTour` e2e recorded at step 0; monophonic courses through `MonoProfile` (SAX §7); classical as a style by `styleOfLevel`; zero-change migration proved by `registryGolden` (9 JSON parts), `daGolden`, the full vitest run and the course e2e specs; rename list for SAX in appendix B (adopted by SAX v5) | — | `SPEC-SAX.he.md` v5; `SPEC-DAILY-ALLOCATION.md` v16.6; `SPEC-SKILL-MAP.md` v7; `SPEC-LEVEL-TEST.md` v2.12; `SPEC-PROGRESS-MODEL.md` v12.18; `SPEC-VOICE-2.he.md` v9 |
| `SPEC-DRUM-CHARTS.he.md` | canonical | v3 | drum chart reading, draft 3 after review round 2 (not for build): new family `d-chart` (`d-chart-1`…`d-chart-12`, reading section, MIDI only, each level rated above its prerequisites with `LADDER_WAITS` rows; recommended entry H′: non-swing pro levels 8–10 before the big-band pair 11–12, owner question O12); written-chart model (`WrittenChart`, `unroll`, `routes`, `anchorsOf`) built by its own `compileChart` path that never sets the expected-note measures (swing, pocket, swell, arc, landing, tempo ratio) and replaces them with hit-stream measures; chart mode of `DrumScore` with no live road map (`RoadMapStrip` and `DrumRoadMap` off; existing d-song 5 leak noted); figures, set-ups and fills judged against a velocity-floored majority baseline of the learner's own groove, with measured groove-only and false-fail rates per style; style fit and navigation in shadow until checked on the owner's kit; a fresh chart per take through `DrillSpec.chartTake`; level-test row between d-read-5 and d-read-7; `band.figures` stab layer | — | `SPEC-PROGRESS-MODEL.md` v12.18; `SPEC-DAILY-ALLOCATION.md` v16.6; `SPEC-LEVEL-TEST.md` v2.12; `SPEC-SKILL-MAP.md` v7; `SPEC-BADGES.md` v13.9; `SPEC-DIAGNOSTIC-FEEDBACK.md` v12.4 |
| `SPEC-FINGERING.md` | canonical | v28 | fingering training | — | `SPEC-PROGRESS-MODEL.md` v12.18 |
| `SPEC-I18N.md` | canonical | — | screen languages, translation pipeline | — | `SPEC-PROGRESS-MODEL.md` v12.18 |
| `SPEC-IA-2.md` | canonical | — | navigation, sound menu | — | — |
| `SPEC-INPUT-SOURCE.md` | canonical | v1 | which input a take listens to | — | — |
| `SPEC-JAZZ-NEIGHBOURS.md` | canonical | — | jazz-neighbour style content | — | — |
| `SPEC-LICKS-IN-IMPROV.md` | canonical | — | licks used in improvisation | — | `SPEC-PROGRESS-MODEL.md` v12.18 |
| `SPEC-PIECE.md` | canonical | — | piece coach | — | — |
| `SPEC-PRACTICE-IA-3.md` | canonical | — | Practice page structure | — | `SPEC-PROGRESS-MODEL.md` v12.18 |
| `SPEC-PRACTICE-KEYS.md` | canonical | — | practice by topic and by key taxonomy | — | `SPEC-PROGRESS-MODEL.md` v12.18 |
| `SPEC-RBI-ROTATION.md` | canonical | — | rule-based improv scale rotation | — | — |
| `SPEC-SCALE-SWITCHING.md` | canonical | v6.1 | scale and position switching ladder | — | `SPEC-DAILY-ALLOCATION.md` v16.6 |
| `SPEC-AI.he.md` | partly superseded | — | AI coach, explain, hints (structure) | PM §6.28 | `SPEC-PROGRESS-MODEL.md` v12.18 |
| `SPEC-CLIMB-SYNC.md` | partly superseded | — | the smart climb, challenge take, drill-history sync | PM §6.17 (copy only) | `SPEC-PROGRESS-MODEL.md` v12.18 |
| `SPEC-COACH-2.md` | partly superseded | — | §5 timing tolerance, §6 Practice screen | KEY-SESSION-2; LT §3.1; PM §2.5 | `SPEC-LEVEL-TEST.md` v2.12; `SPEC-PROGRESS-MODEL.md` v12.18 |
| `SPEC-COURSE-START.md` | partly superseded | — | the first session and taste lessons | PM §3A.4, §13 A-CS; BADGES; LT; PL; JAZZ-FOLD | `SPEC-PROGRESS-MODEL.md` v12.18; `SPEC-BADGES.md` v13.9; `SPEC-LEVEL-TEST.md` v2.12; `SPEC-PLACEMENT.md` v3.13 |
| `SPEC-COURSES.md` | partly superseded | — | separate courses, course membership | PM §2.3, §5.0; PL; LT; JAZZ-FOLD | `SPEC-PROGRESS-MODEL.md` v12.18; `SPEC-PLACEMENT.md` v3.13; `SPEC-LEVEL-TEST.md` v2.12 |
| `SPEC-DAILY-WORKOUT.md` | partly superseded | v2 | key × exercise matrix, language in the key | DA §3, §9 | `SPEC-DAILY-ALLOCATION.md` v16.6 |
| `SPEC-DESKTOP.md` | partly superseded | — | desktop / wide layout | PM §6.18 (one line) | `SPEC-PROGRESS-MODEL.md` v12.18 |
| `SPEC-EAR-AND-READING.md` | partly superseded | — | by-ear and from-the-page channels | SM §5.3; LT; PM §3A.1 | `SPEC-SKILL-MAP.md` v7; `SPEC-LEVEL-TEST.md` v2.12; `SPEC-PROGRESS-MODEL.md` v12.18 |
| `SPEC-EAR-INTELLIGENCE.he.md` | partly superseded | v2 | Ear course content and pedagogy (§2, §5–§7) | PM §3, §13 A-EI | `SPEC-PROGRESS-MODEL.md` v12.18 |
| `SPEC-GUITAR-TECHNIQUE.md` | partly superseded | — | guitar and bass drill catalogue and metrics | LT §9; DA §3.6; BADGES; PM §2.5 | `SPEC-LEVEL-TEST.md` v2.12; `SPEC-DAILY-ALLOCATION.md` v16.6; `SPEC-BADGES.md` v13.9; `SPEC-PROGRESS-MODEL.md` v12.18 |
| `SPEC-HOLISTIC-2.md` | partly superseded | v20 | cold evidence and rank by passed exercises (§1.4–§1.9), real music, validation | PM §13 A-H2; DA App. D | `SPEC-PROGRESS-MODEL.md` v12.18; `SPEC-DAILY-ALLOCATION.md` v16.6 |
| `SPEC-JAZZ-FOLD.md` | partly superseded | — | the Jazz course fold and its migration | STYLE-FOCUS; PM §2.3 | `SPEC-PROGRESS-MODEL.md` v12.18 |
| `SPEC-KEY-SESSION-2.md` | partly superseded | — | the ladder inside every exercise | LT §3.1; CLIMB-SYNC §1 | `SPEC-LEVEL-TEST.md` v2.12 |
| `SPEC-KEY-SESSION.md` | partly superseded | — | what a key session holds (content A–F) | KEY-SESSION-2; CLIMB-SYNC | — |
| `SPEC-LICKS-TRANSCRIPTION.md` | partly superseded | — | lick trainer and transcription coach engines | PM §5.1; BADGES | `SPEC-PROGRESS-MODEL.md` v12.18; `SPEC-BADGES.md` v13.9 |
| `SPEC-MY-SONG.md` | partly superseded | — | My song storage, analysis and measuring | PM §3A.1; SM §7 | `SPEC-PROGRESS-MODEL.md` v12.18; `SPEC-SKILL-MAP.md` v7 |
| `SPEC-PATH-ROLE.md` | partly superseded | — | one job for each part (§1) | PM §5, §13 A-PR; DA §3.6 | `SPEC-PROGRESS-MODEL.md` v12.18; `SPEC-DAILY-ALLOCATION.md` v16.6 |
| `SPEC-PATH-TODAY-PRACTICE.md` | partly superseded | — | item page and path / Today / Practice links | PM §5.1; DA §3; TV | `SPEC-PROGRESS-MODEL.md` v12.18; `SPEC-DAILY-ALLOCATION.md` v16.6; `SPEC-TEACHER-VIEW.md` v32.5 |
| `SPEC-PHRASE-STUDIO.md` | partly superseded | — | phrase studio (Encore): capture, plan, recordings, challenges | PM §2, §4, §6.17; BADGES | `SPEC-PROGRESS-MODEL.md` v12.18; `SPEC-BADGES.md` v13.9 |
| `SPEC-PRACTICE-INTELLIGENCE.he.md` | partly superseded | v3 | piano practice intelligence (P1–P6) | PM §2.4 (copy) | `SPEC-PROGRESS-MODEL.md` v12.18 |
| `SPEC-PRACTICE-SESSION.md` | partly superseded | — | time-first session card, stretch bands, anti-farming | DA; PM §4, §5.1, §13 A-PS | `SPEC-DAILY-ALLOCATION.md` v16.6; `SPEC-PROGRESS-MODEL.md` v12.18 |
| `SPEC-PROGRESS-CHARTS.md` | partly superseded | — | teacher chart kit (§4), privacy (§6) | PM §6.3, §6.22, §8.13, §13 A-PC; DA; TV | `SPEC-PROGRESS-MODEL.md` v12.18; `SPEC-DAILY-ALLOCATION.md` v16.6; `SPEC-TEACHER-VIEW.md` v32.5 |
| `SPEC-REDESIGN.md` | partly superseded | v2 | v2 design language | PM §2.5, §8.9 (one line) | `SPEC-PROGRESS-MODEL.md` v12.18 |
| `SPEC-REPERTOIRE.md` | partly superseded | — | repertoire tiers and goal | BADGES; SM §7 | `SPEC-BADGES.md` v13.9; `SPEC-SKILL-MAP.md` v7 |
| `SPEC-SPIRAL-PRACTICE.md` | partly superseded | v6 | interleaved key sessions, slots and angles | H2 §1.7; PM §2.2 | `SPEC-HOLISTIC-2.md` v20; `SPEC-PROGRESS-MODEL.md` v12.18 |
| `SPEC-STATS.md` | partly superseded | — | time-frame picker | PM §1, §6.1–§6.3, §6.19–§6.21, §13 A-STATS; BADGES §4 | `SPEC-PROGRESS-MODEL.md` v12.18; `SPEC-BADGES.md` v13.9 |
| `SPEC-STYLE-FOCUS.md` | partly superseded | — | style focus (main + up to 2), style taster | DA §8 (one line) | `SPEC-DAILY-ALLOCATION.md` v16.6 |
| `SPEC-TEACHER-CLASS.he.md` | partly superseded | v2 | teacher studio, lessons, cooperative peers | TV §4.3, §10 | `SPEC-TEACHER-VIEW.md` v32.5 |
| `SPEC-TECHNIQUE.md` | partly superseded | — | piano drill catalogue, metrics, tempo ladder | PM §2.2, §8.9; BADGES; DA §3.6 | `SPEC-PROGRESS-MODEL.md` v12.18; `SPEC-BADGES.md` v13.9; `SPEC-DAILY-ALLOCATION.md` v16.6 |
| `SPEC-WEEK-PLAN-TILT.md` | partly superseded | — | teacher weekly plan, new player window | DA §8; TV | `SPEC-DAILY-ALLOCATION.md` v16.6; `SPEC-TEACHER-VIEW.md` v32.5 |
| `SPEC-0.39.md` | superseded | — | — | PM §1–§2; BADGES; PL; LT | `SPEC-PROGRESS-MODEL.md` v12.18; `SPEC-BADGES.md` v13.9; `SPEC-PLACEMENT.md` v3.13; `SPEC-LEVEL-TEST.md` v2.12 |
| `SPEC-COACH.md` | superseded | — | — | COACH-2 → KEY-SESSION-2 → CLIMB-SYNC | — |
| `SPEC-COURSE-SECTIONS.md` | superseded | — | — | SM; PM §8.1 | `SPEC-SKILL-MAP.md` v7; `SPEC-PROGRESS-MODEL.md` v12.18 |
| `SPEC-PATH.md` | superseded | — | — | PM §5, §6.6, §13 A-PATH; DA §3.6 | `SPEC-PROGRESS-MODEL.md` v12.18; `SPEC-DAILY-ALLOCATION.md` v16.6 |
| `SPEC-WORKOUT.md` | superseded | — | — | PRACTICE-SESSION → DA §3, §9.5 | `SPEC-DAILY-ALLOCATION.md` v16.6 |
| `SPEC-0.38.md` | historical | — | — | SM; PM §6.17 | `SPEC-SKILL-MAP.md` v7; `SPEC-PROGRESS-MODEL.md` v12.18 |
| `SPEC-0.48.md` | historical | — | — | TV | `SPEC-TEACHER-VIEW.md` v32.5 |
| `SPEC-P-S.he.md` | historical | — | — | PM §4; SOCIAL | `SPEC-PROGRESS-MODEL.md` v12.18 |
| `SPEC-PARTNER-PITCH.md` | historical | — | — | — | — |
| `SPEC-TODAY.md` | historical | — | — | PM §6.7, §6.22, §13 A-TODAY; DA §10 | `SPEC-PROGRESS-MODEL.md` v12.18; `SPEC-DAILY-ALLOCATION.md` v16.6 |

**Stale pins inside spec bodies (known, queued).** SPEC-SCALE-SWITCHING pins DA v2, and SPEC-SPIRAL-PRACTICE §22 pins SPEC-HOLISTIC-2 v14. The Pins column above is what this index checked against, not what those bodies say.

**Pending status lines.** The seven rows marked "status line pending" are being edited by other writers. They get their `Doc status:` line when those edits land, and each one then leaves the allow-list in `tests/specsIndex.test.ts`.
