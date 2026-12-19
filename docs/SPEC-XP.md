# SPEC-XP v0.2 (2026-12-19): one XP formula for every take, and one bonus table

Doc status: draft — one XP formula for every take in every module (5 × time × difficulty × result, floor 5), questions and games folded in as sets, the repeat rule, one bonus table replacing the Momentum, Encore, unit, test and puzzle bonuses; calibrated on the owner's last 14 days; red-team round 1 applied (v0.2: one take writer for every module, rate ceiling, league thresholds, permanent bonus keys, scale tag); 6 owner questions open (2026-12-19)

**Owner direction (2026-12-19).** One XP formula for every take in every module, replacing today's calculators. The owner proposed: XP = 5 × time × difficulty × result, rounded, never below 5 after real playing. Time is the real playing seconds ÷ 30, from ×1 to ×4. Difficulty is the learner-relative band (×1 / ×1.5 / ×2). Result is clean ×1.5, almost ×1.2, not yet ×1. The daily repeat rule stays. The owner also asked for **bonus XP events**, designed after comparing apps that give XP for learning.

**What this spec decides.**
- §1 gives the formula and its exact inputs.
- §2 folds questions and games into the same formula.
- §3 gives one bonus table, with the research behind it.
- §5 is the calibration on the owner's real takes.
- §6 covers league fairness.
- §7–§14 answer the spec-check list.
- §16 holds the questions for the owner.

---

## 1. The formula

```
XP(take) = max(5, round(5 × T × D × R)) × repeat     (rounded once, at the end; never below 5 after real playing)
```

### 1.1 Real playing (who gets anything at all)

A take is **real playing** when all four hold:
- it was graded (it has a verdict);
- it reached its end; a take stopped with "left before the end" is not real playing;
- at least 4 notes or hits were graded;
- the material is not flagged `trivial`. Encore already has this flag (`difficulty.ts` `d.f.trivial`, 6 notes or fewer). Drills and My song sections set it for material under 4 notes;
- it has at least 3 creditable playing seconds (§1.2).

A take that is not real playing:
- earns no XP;
- does not move the repeat counter (`bumpTake`);
- shows no XP part on its line, only the take's own line ("Stopped early" and so on), so there is never a "0 XP". It still counts toward the streak by the streak row rule; the owner decided that on 2026-12-01.

**Accuracy gate.** A real take with less than half of its notes right (`acc < 0.5`) earns only the floor, 5 XP. T and D are not applied to it. This closes the "long, sloppy stretch take" loophole (§8, F2).

### 1.2 T: time

`T = clamp(s / 30, T_MIN, 4)`. Here `s` is the take's **creditable playing seconds**:
- **What counts:** only the play part of `takeActiveMs` (`activeTime.ts:34`), from the first expected note to the stop. `takeActiveMs` today returns play plus setup. The build splits it into `{ play, setup }`, and XP reads `play` only. Takes with no measured start (untimed takes, the synthesised e2e take) use the model length, as today.
- **What does not count:** the count-in, the setup between takes, loading, and the feedback screen. Gaps with no input are capped at `IDLE_MS` (15 s), as the W3 rule already does.
- **Wait mode** (the piece coach waits for each note): the same idle cap, so waiting on a hard chord does not pay.
- **Slow-tempo cap:** `s ≤` the length of the take's notes at **half the item's working tempo** (its clean best, or its start tempo when it has none). Playing at a crawl cannot multiply XP (§8, F4).
  - The rubato and untimed stages are the method, not a crawl. For them the cap is 1.5 s per graded note (**guess**).
- `T_MIN` = **0.5** recommended. The owner proposed 1. See Q1 and the numbers in §5.3.
- The ceiling of 4 (2 minutes) is the owner's. A 3-minute full run earns ×4, like a 2-minute one. This is anti-farming, because long sloppy runs are the cheapest XP. It also matches the piece coach, whose full runs are rare.

### 1.3 D: difficulty relative to the learner

There is **one band function**: the existing `takeBand` (`stretch.ts`), first rule wins. Its three outputs get new factors:

| Band | Today's factor (§11.3) | New D |
|---|---|---|
| Stretch | 1.5 | **2** |
| Work | 1 | **1.5** |
| Comfort | 0.3 | **1** |

**Where the band's "item vs learner" comparison comes from.** The owner asked for the same comparison the tempo engine and level placement use. Today `takeBand` mixes two kinds of rule:
- **tempo rules** against the item's own clean best: record, push, slow;
- **tier rules**: tierUp, tierDown.

The tier rules read `drills/tiers.ts` `itemTier` (a notes-per-second tier) against `matrixTierOf`, which the level engine does not use.

**Change (one source):** `tierUp` / `tierDown` read the take's **content tier**, the one promotion reads:
- `contentTierOf(take.levelId)` with `TIER_OVERRIDE` / `IN_TIER_OFFSET` (`tierOverride.ts`, `inTierOffset.ts`);
- compared against the learner's **level in that sub-area**, as `promote()` computes it.

So placement, the tempo engine and XP compare the same two numbers. The tempo rules stay as they are; they are the tempo engine's own comparison.

**This changes `takeBand` itself** (red team R5). Two things move with it:
- the band minutes (§11.6 `bandMs`) and the take line;
- the calibration: §5 could not apply the tier rules, so the shadow period (§9) re-measures the band mix before the switch.

**Encore** has a tempo ladder but no level id. Its tier rule reads the phrase's content difficulty instead: `D0` against the learner's instrument rating, as an Elo expected score with the thresholds below. The tempo rules apply as for drills.

**Items without a tempo** use the Elo expected score `p = expected(learnerRating(skill), item.difficulty)` (`rating.ts:102`). These are answers, games, transcription and Ear items:
- `p ≥ 0.95` → comfort;
- `p < 0.6` → stretch;
- otherwise → work.

These two thresholds are today's `answerFactor` thresholds, approved in §11.3, moved here unchanged. They are the same Elo numbers placement seeds from.

**Folded into D (deleted as separate factors):**
- **Weaker channel** (`channelXp`, up to ×1.5): already a stretch reason in `takeBand` (`weakChannel`). The multiplier goes.
- **Memory +2** (`MEMORY_XP`) and **by ear +2** (`byEarXp`): a clean take from memory or by ear in a channel not yet closed is a `weakChannel` stretch. The fixed +2 goes.
- **Area tilt** ×1.2 / ×0.8 (`areaTilt`, `answerStretchFactor`): the weaker area is already a stretch reason (`weakArea`). The tilt goes.

### 1.4 R: result

| Verdict | R |
|---|---|
| clean | **1.5** |
| almost | **1.2** |
| not yet | **1** |

Mapping from other result kinds:

| Source | Mapping |
|---|---|
| Level test `near` | clean (as today, `levelTest/run.ts:222`) |
| My song and transcription stars (0–3) | 3 → clean, 2 → almost, 0–1 → not yet |
| A take with an aid (`q.aid`, `AID_XP_FACTOR` 0.8) | one result step lower (clean → almost: 1.2 / 1.5 = 0.8, today's exact factor). `AID_XP_FACTOR` is deleted |
| A question set | §2.1 |
| A game run | §2.2 |

### 1.5 Repeat: the daily repeat rule (anti-farming)

The take's place today on its **repeat key** is `n` (`bumpTake`, local day, the same counter as today). Two devices merge `takeCounts` **by the larger count per key**. Today `mergeRewards` lets the local copy win (`progress.ts:2288`), which resets the counter on a second device.

| n | repeat |
|---|---|
| 1–6 | full: `max(5, round(raw))` |
| 7–15 | half: `max(5, round(raw / 2))` |
| 16+ | the floor: 5 |

This is today's `dailyRepeatFactor`. One change, from the owner: after 15 takes the take earns the floor of 5, not 0.

**Repeat key** (one function, `repeatKey(take)`):

| Module | Key |
|---|---|
| Drills, licks, key session, daily workout, by-topic | the item id (`ItemState.itemId`, as today) |
| Piece coach | **piece × passage**, keyed by the passage's first bar, so a passage that grows keeps its count. The coach keeps a learner on trouble bars by design (piece spot-fix rule). See Q2 |
| Encore | the phrase's **fingerprint** (`encore/difficulty.ts` `fingerprint`). A transposed or re-tempoed duplicate shares one count. This replaces the `novelty` factor |
| My song | song × section |
| Questions | lesson or topic id × set |
| Games | game × tier |

### 1.6 Level-test takes

Level-test takes earn the same formula. The owner decided on 2026-12-18 that a test's answers earn the per-take XP of any practice, as the code comment in `storage/progress.ts:1184` records. Two inputs are fixed:
- **D = work** (×1.5), because the test chooses the material and the band is not the learner's choice;
- **the normal repeat rule**, keyed by item, so a re-take on the same day earns less.

The fixed finish bonus is X13 (§3).

### 1.7 Worked values (D work, R clean, `T_MIN` 0.5)

| Take | s | T | XP |
|---|---|---|---|
| a short scale | 7 s | 0.5 | max(5, 5.6) → **6** |
| a passage | 20 s | 0.67 | 7.5 → **8** |
| an exercise | 30 s | 1 | 11.25 → **11** |
| a page | 60 s | 2 | **23** |
| a full run | 2 min or more | 4 | **45** |
| largest possible take | 2 min, stretch, clean | 4 | 5 × 4 × 2 × 1.5 = **60** (`MAX_TAKE_XP`) |

### 1.8 The inputs and the one writer (red team R1, R2)

Every module books every real take through **one writer**, `bookTake(x: XpTake)`. This is today's `App.take()`, generalised, and it calls `xp.ts`. The take's XP is computed at take time and kept with the take, in `openTakeXp` (never lose progress).

Session rows then carry `xpCounted: true`, as drill rows already do. **The piece coach, My song, Voice and Improvisation stop booking XP at session end.** The piece row's `xpOfChannel(min(30, 2·clean))`, My song's `sessionResult` XP, and Voice's `min(20·items, …)` are deleted (§11).

`XpTake` fields and where each module gets them:

| Field | Drills, licks, key session, workout | Piece coach | Encore | My song | Voice, Sing Your Line | Improvisation | Questions, games |
|---|---|---|---|---|---|---|---|
| `playMs` | `takePlaying` / `takeActiveMs.play` | the take's `dur` (already in `take_details`), idle-capped | `takePlaying` (extend to Encore) | `takePlaying` (extend) | `takePlaying` (extend) | `takePlaying` (extend) | set or run active ms (`InputLog.activeSince`) |
| `verdict` | `TakeMetrics.verdict` | the take's verdict | verdict | stars → R (§1.4) | verdict | verdict | set or run rule (§2) |
| `acc` | `TakeMetrics` notes right ÷ graded | `acc` | `acc` | `score` | pitch hit share | `acc` | n/a |
| `graded` notes | `m.n` | `notes` / `played` | phrase notes | section notes | sung notes | notes | answers |
| `ended` | not stopped | `why ≠ left before the end` | not stopped | not stopped | not stopped | not stopped | set complete |
| `trivial` | under 4 notes | no | `d.f.trivial` | under 4 notes | no | no | no |
| band input | `takeBand` (§1.3) | `takeBand` on piece × passage | `takeBand` + `D0` tier rule | tempo vs own best (`takeBand` tempo rules); no tier rule | Elo (pitch items) or `takeBand` (timed items) | rule-card drills: `takeBand`; free improvisation: Elo on the rule's difficulty | Elo |
| repeat key | §1.5 | §1.5 | §1.5 | §1.5 | item | item | §1.5 |

`TakeM` (`App.tsx:3040`) gains `playMs`, `acc`, `graded`, `ended` and `trivial`. Callers stop passing a precomputed `xp` argument.

### 1.9 The rate ceiling (red team R6)

A take's XP is at most `RATE_CAP × w`, where `w` is the wall seconds from the end of the previous booked take (or the session's start) to the end of this take, this take included, capped at 120. On the owner's shortest clean passages (3.5 s plus a 4 s gap) the ceiling is 5.6, so a stretch take there earns 5 instead of 8. `RATE_CAP` = 0.75 XP per second, which is 45 a minute, about 2× the honest rate (**guess**).

**The floor yields to this ceiling.** That is the one exception to "never below 5", and it binds only when real takes come faster than about one every 7 s. The case is hands-free loops of 2–3 s takes, which would otherwise pay up to 80 XP a minute.

The owner's own takes are never cut by it: a 7 s take with an 8 s gap is capped at 11 XP and earns 6–8.

---

## 2. Questions and games: folded in, not a second scale

The owner asked: "questions without playing keep a small separate scale (justify or fold in)". **Recommendation: fold in.** A per-answer floor of 5 would pay 5 every ~4 seconds of tapping, about 75 XP a minute, roughly 3.5× an honest playing minute (§5). The fix is the unit, not a second formula.

### 2.1 A question set is one take

- **The unit:** 5 consecutive answers in one lesson or topic. A lesson's last partial set counts when it has at least 3 answers.
- **s:** the set's active seconds, from each prompt to its answer.
- **D:** the band of the set's mean Elo expected score (§1.3).
- **R:**
  - clean: at least 90% right, first try;
  - almost: at least 70% right;
  - otherwise not yet.
- **Real playing for a set:** at least 3 answers given, and none skipped. A skipped item earns nothing (`xpFor`, today).
- **Deleted:**
  - `xpPerCorrect` as an XP amount: 10 per lesson and 5 per review. It stays as a lesson flag "pays XP" (0 = no XP, as in `adaptive.ts:354`);
  - `xpFor`'s per-answer XP and its speed bonus (`SCORING.xp`). Speed now shows up as fewer seconds; the pace goal stays a fluency measure (`fluency.ts`) with no XP;
  - `answerXp`, `answerFactor`, `answerStretchFactor`.
- **Example:** 10 answers in 45 s, work, 9/10 right → 2 sets × max(5, round(5 × 0.75 × 1.5 × 1.5)) = 2 × 8 = **16 XP**. Today's base is 10 per answer: 90 or more XP.

### 2.2 A game run is one take

- **s:** the run's active seconds.
- **D:** the band of the run's tier against the learner's game rating (`gameRating.ts`, expected score).
- **R:**
  - clean: the tier's clear rule met (`clearsRun`);
  - almost: at least 70% of the clear target;
  - otherwise not yet.
- **Repeat key:** game × tier.
- **Deleted:**
  - `gameXp`, `GAME_XP_MAX` (25) and `GAME_XP_DAY` (100 a day), with `gameXpLeft`. Time is real now, so a run cannot pay more than its minutes, and the repeat rule stops grinding one game. See Q5.
- **Puzzle:** the weekly puzzle's flat `PUZZLE_XP` moves to the bonus table (X14).
- **Social games** (rooms, duels, Bingo) still pay their XP by the formula. Bingo is one set per 5 marks; `BINGO_XP_PER_MARK` is deleted.

### 2.3 Transcription and improvisation

- **Transcription:** one take per phrase attempt, with s = active seconds. Stars map to R (§1.4). `phraseXp` is deleted.
- **Improvisation:** every improvisation take is a take. `usesXp` and `VARIETY_XP` (+2 per lick used) are deleted. Variety stays a feedback line and a badge, not XP.

### 2.4 Practice log

The practice log pays 0 XP (owner 2026-12-01, unchanged). It is not real playing.

---

## 3. Bonus XP events

### 3.1 What other learning apps document

The table was collected on 2026-12-19. Status labels:
- VERIFIED: an official page that was read in full;
- OFFICIAL-SNIPPET: an official page seen only as a search excerpt;
- FAN: a fan or third-party source;
- UNVERIFIED: nothing found.

| App | Base XP or points | Bonus events | Anti-farming | League | Sources |
|---|---|---|---|---|---|
| **Duolingo** | 5 XP to review a finished lesson, 40 for a Legendary lesson, 20 for Match Madness stage 1 (VERIFIED, blog 2025-12-16). Per-lesson base: fan figures conflict (10–25 + combo; FAN) | Finishing a unit gives a 15-min 2× XP boost (FAN). Chest boosts (THIRD-PARTY). Boosts carry across courses (OFFICIAL-SNIPPET) | 2024: main-path lessons pay more than practice or review. Monthly challenges moved from XP to quests because of end-of-month farming. Extras count at half weight in "learning well" (VERIFIED, 2024-06-13) | Weekly, 10 tiers, grouped by similar habits and time zone. All courses' XP counts. Illegitimate XP is removed (VERIFIED, 2023-05-03) | blog.duolingo.com/ways-to-practice-in-duolingo/ · blog.duolingo.com/time-spent-learning-well/ · blog.duolingo.com/duolingo-leagues-leaderboards/ · duolingo.fandom.com/wiki/XP (FAN) |
| **Melodics** | XP every time you play, replays included. Better timing gives more XP (VERIFIED) | Bonus XP for the daily goal, and a weekly bonus. Amounts not published (VERIFIED) | **No daily or weekly cap.** The XP rank ("Stardom") is openly effort. Skill is 15 separate Stages (VERIFIED) | none documented | support.melodics.com/en/articles/15091901-xp-and-stardom · …/15091765-understanding-your-progress-in-melodics |
| **Simply Piano** | Up to 3 stars per song. XP on kids' profiles only: some lessons pay more, and higher scores level up faster (VERIFIED, no numbers) | A level-up unlocks a musical reward. Weekly challenges with star milestones (VERIFIED) | A star level needs N stars before you continue (VERIFIED) | none | piano-help.hellosimply.com/en/articles/15913867 · …/7943591 · …/12175788 · …/15496066 (weekly streak, 2 freezes, +1 per 5 weeks) |
| **Simply Sing** | XP by accuracy and timing, from songs and warm-ups (VERIFIED) | "Level Up" courses (VERIFIED) | — | none | sing-help.hellosimply.com/en/articles/12616622 |
| **Yousician** | 1 silver to 3 gold stars per song part, by correct notes and timing (OFFICIAL-SNIPPET) | Weekly Challenge leaderboards (OFFICIAL-SNIPPET) | — | per-song boards; weekly challenge | support.yousician.com/hc/en-us/articles/208014795 |
| **Fender Play** | No XP found (UNVERIFIED) | Streak: +1 per local day with a session. Practising at least once every 7 days keeps it (OFFICIAL-SNIPPET) | — | none | play-support.fender.com/hc/en-us/articles/44539045857179 |
| **Flowkey** | No XP or points found; progress shows as a percent circle (THIRD-PARTY; absence UNVERIFIED) | — | — | none | hub.yamaha.com/?p=41160 |
| **Skoove** | No XP found (UNVERIFIED) | — | — | none | skoove.com (marketing page) |

**What we take from this, and what we don't:**
1. **Repeats pay less** (Duolingo 5 vs 40). This is our repeat rule plus the comfort band.
2. **Accuracy and timing raise XP** (Melodics, Simply Sing, Yousician stars). This is R.
3. **Daily and weekly goal bonuses** (Melodics). These are X10 and X11.
4. **Level-up rewards** (Simply Piano). These are X4–X6.
5. **XP is effort, and skill is separate** (Melodics: Stardom vs Stages). This is already PM §4, "Does not change your level". It is also why the worst-case farm in §8 is bounded by real minutes rather than blocked.
6. **Not adopted:** timed 2×/3× XP boosts and chests (Duolingo). They reward timing tricks over practice, distort a weekly league, and are the "UX trap" pattern a third-party review describes. Our existing Momentum +10% boost goes for the same reason (Q5).
7. **No music app documents a weekly league.** Ours follows Duolingo's: one league for all courses, with a per-course breakdown (owner 2026-11-09).

### 3.2 The bonus table (one table, one payer)

Every event is paid **once per idempotency key**, with a **weekly limit per kind**. This is today's `payBonuses` mechanism (`momentum.ts`), moved into `xp.ts`.
- **Permanent keys** (X1–X8, X13): kept in the unbounded `granted` map. `paidBonuses` (`KEEP_PAID` 800, pruned) keeps only the weekly counts, so a once-ever key can never be paid twice after pruning (red team R8).
- **Overflow:** an event over its weekly limit waits for the next week; it is never dropped.
- **Cascade:** one take can close a cell, a group and a level at once (X1 + X3 + X4 + X5 + X6, up to 1,025). This is allowed. It is rare, and each part is a real milestone.
- Bonus rows are `reward` rows. They count in week XP and League XP, never toward the streak (TV §4.2).
- **Badges still pay no XP** (BADGES O2). A bonus is an XP event, never a badge.
- Amounts are in "take units": a typical take is 6–11 XP, and an honest practice minute is about 22 XP (§5).

| # | Event | XP | Key / limit | Replaces |
|---|---|---|---|---|
| X1 | **Key passed:** an exercise, lick or phrase passes its pass rule in a key (a cell closes; the frozen pass rule, unchanged) | 25 | item × key, once ever; 10 a week; an Encore phrase only above `trivial` and in the work or stretch band | `cellBonus` 20; Encore `keyBonus` 3·base/√n |
| X2 | **All 12 keys** of one exercise, lick or phrase (`keys12`) | 150 | item, once ever; 2 a week (red team R11) | Encore `completionBonus` 6·base |
| X3 | **Group finished:** every exercise of a sub-area level closed in one key ("key filled"), or a Path unit sealed (§5.3 seal) | 100 | group, once ever; 4 a week | `keyBonus` 50; `UNIT_MASTERY_XP` 50 |
| X4 | **Sub-area level-up** (Level ≥ 1; a Level 0 rise pays nothing, PM D5). Only practice and promotion rounds pay it: a placement-seeded level (`axisWrite` `seeded`) pays nothing, because the level test pays X13 | 150 | sub-area × level, once ever; 3 a week, any overflow paid the next week | new |
| X5 | **Area level-up** (same seeded rule) | 250 | the existing `levelup:<id>` key (`axisWrite.ts:195`), so nothing is paid twice after a rebuild; 2 a week, overflow next week | `levelUpBonus` / `LEVEL_UP_XP` 100 (today paid through `recordBonusXp` with no server row: from now on it writes a reward row, so the league counts it) |
| X6 | **Course level-up** | 500 | course × level (× mode for bass, COURSE-REGISTRY §5.6), once ever | new |
| X7 | **Piece learned:** one clean whole run at the target tempo (owner 2026-12-13). **Fully learned**, with ornaments: +100 more (owner 2026-12-13, two marks) | 250 (+100) | piece (× mode), once each | new |
| X8 | **Staying with it:** the same element practised (an element is an exercise level with all its keys, a lick, a piece, an Encore phrase or a My song) on 3, 7 and 14 local days in a row. A day counts when it has 5 active minutes or one clean take on the element: the per-piece day rule of SPEC-SESSION-SUMMARY §9, made general. Calendar days are allowed here because this is a streak (spec-check item 2) | 20 / 50 / 100 | element × run × rung; 5 a week | new (generalises the P06 day run; badges stay XP-free) |
| X9 | *(dropped in v0.2, red team R16: a record take is already a stretch take, ×2)* | — | — | `record` 5 deleted |
| X10 | **Session at its planned length**, only when the plan is at least 15 minutes (red team R10; the minimum setting is 5) | 25 | day × course; 7 a week | `session` 10 |
| X11 | **Weekly goal** (days and minutes), only when the weekly minutes goal is at least 60 | 250 | week | `weekGoal` 100 |
| X12 | **Four full weeks** (same 60-minute rule) | 500 | per 4-week run | `fourWeeks` 200 |
| X13 | **Level test finished** | 50 | course, once in any 30 days (BADGES D18 rule, amount raised) | `TEST_XP` 20 |
| X14 | **Weekly puzzle** | 50 | week | `PUZZLE_XP` 20 |
| X15 | **Social gifts:** Encore sharer, dedication. Paid through the bonus payer as reward rows; today's dedication path writes no row (`App.tsx:1672`) | 10 / 50 | as today | `SHARER_BONUS_XP` 5, `DEDICATION_XP` 20 |

**Scale reason.** Take XP grows about 5.5× (§5). Bonuses grow 2–2.5×, so a bonus stays a moment and practice minutes stay most of the league number. The target is 10–25% of a week's XP (§6). Every amount is a **guess** with the calibration plan in §9.

**Bonus moments.** No new celebration screen. Level-ups and piece-learned already have moments: the badge-layer card queue and `pieceCele`. Their card adds an XP chip, "+150 XP". X1, X3 and X8 appear as one line each in the session end's XP block (§10). X10–X14 appear in the session end, or as a Today line when paid off-session.

---

## 4. Coverage

### 4.1 Courses

Every course uses the same formula. Only the inputs to `takeBand` / `expected` differ.

| Course | Takes | D source | Notes |
|---|---|---|---|
| Keys (piano) | drills, licks, pieces, Encore, My song, improv, Sing Your Line, level test | tempo band + content tier vs sub-area level | — |
| Guitar, bass | same set | same | Bass electric and upright: the level-up bonus is per mode (COURSE-REGISTRY §5.6) |
| Drums | drills, grooves, charts, games | tempo band; tier via `grooveTier` content tier | MIDI kit only (owner's e-kit) |
| Voice | sung items, srun ladder, vowels | tempo band for timed items, Elo for pitch items | Mic only. An item the mic can't judge is "not measured": no take, no XP, no guessed level |
| Ear | questions, games, sung Ear items | Elo (§1.3) | Questions fold into sets (§2.1) |

### 4.2 Modules × what pays

| Module | Unit | s | D | Repeat key | Bonus events |
|---|---|---|---|---|---|
| Key session (by key) | take | play part | band | item | X1–X5, X9 |
| By topic | take | play part | band | item | X1–X5, X9 |
| Daily workout, all blocks | take | play part | band | item | X1–X5, X9, X10 |
| Licks | take | play part | band | item | X1, X2, X9 |
| Encore | take | play part | band; content via `D0` vs rating | fingerprint | X1, X2 |
| Piece coach | take | play part (wait mode idle-capped) | band | piece × passage | X7, X8, X9 |
| Level test | take | play part | work, fixed | none | X13 |
| Promotion rounds | take | play part | band | item | X4–X6 when the round promotes |
| My song | take | play part | band; tempo vs own best | song × section | X8 |
| Games | run | run active | Elo vs game rating | game × tier | — |
| Lessons, Ear topics | set of 5 answers | active | Elo | lesson × set | X3 (unit seal) |
| Transcription | attempt | active | Elo | phrase | — |
| Improvisation, Sing Your Line | take | play part | band | item | — |
| Practice log | — | — | — | — | none (0 XP) |

### 4.3 Inputs

| Input | Rule |
|---|---|
| **MIDI** | full measurement |
| **Mic** | full measurement where the mic grades the take. A mic "not measured" take earns nothing and shows "not measured" (spec-check 9). Mic learners get stricter verdicts, so R costs at most a third (1 vs 1.5). D and T are unaffected (§8, H1) |
| **None** (touch: answers, games) | sets and runs (§2) |

---

## 5. Calibration on real data

### 5.1 Method (read-only)

- **Source:** `toneturn_take_details` (one row per take: verdict, tempo, `d.dur` in ms = the take's played length, `d.chunk`, `d.target`) and `toneturn_lesson_results` (the XP actually paid, per session row, plus the `momentum-bonus` rows). Last 14 days.
- **Owner's account:** only one of the 3 profiles has takes in the last 60 days. It is identified by aggregate shape only, as hash prefix `fe4623`, zone Asia/Jerusalem. No ids are printed.
- **"Today" column:** the XP actually paid, from the lesson rows. Take rows and bonus rows are shown apart.
- **Proposal columns:** recomputed per take from `take_details`.
- **Approximated:**
  - The band is not stored. It was rebuilt per take from a running clean best and previous clean tempo per repeat key, using `takeBand`'s tempo rules: record, push, first clean, closed, slow. The tier, channel, due and easy-run rules were not available. 71% of the owner's takes come out **stretch**, mostly the "push" rule (§5.4).
  - "Real playing" used `dur ≥ 1.5 s`. Stops and "left before the end" are 15 takes and could not be separated.
  - `s = d.dur`, without the slow-tempo cap.
  - The accuracy gate was not applied.
- **Columns:**
  - A = the owner's proposal (`T_MIN` 1, piece repeat key = passage);
  - B = recommended (`T_MIN` 0.5, passage);
  - B-piece = B with the repeat key = the whole piece (Q2).

### 5.2 XP per day, today vs proposed

| Day (2026-12) | Takes | Playing min | Session min | Today, takes | Today, bonus | **B (rec.)** | A (T≥1) | B-piece |
|---|---|---|---|---|---|---|---|---|
| 06 | 34 | 10.1 | 20 | 113 | 0 | **356** | 508 | 270 |
| 07 | 38 | 11.4 | 19 | 47 | 0 | **355** | 469 | 258 |
| 08 | 23 | 11.9 | 17 | 25 | 0 | **259** | 316 | 206 |
| 09 | 98 | 29.1 | 41 | 177 | 5 | **961** | 1356 | 626 |
| 10 | 79 | 19.2 | 33 | 149 | 0 | **818** | 1220 | 502 |
| 11 | 27 | 9.7 | 17 | 97 | 25 | **333** | 468 | 268 |
| 12 | 24 | 10.4 | 16 | 67 | 100 | **369** | 490 | 271 |
| 13 | 91 | 26.1 | 44 | 217 | 25 | **994** | 1391 | 701 |
| 14 | 14 | 7.0 | 10 | **8** | 0 | **182** | 232 | 182 |
| 15 | 27 | 4.4 | 12 | 61 | 0 | **228** | 375 | 144 |
| 17 | 19 | 2.2 | 5 | 23 | 0 | **108** | 186 | 90 |
| 18 | 75 | 20.6 | 29 | 52 | 0 | **708** | 1003 | 464 |
| **14 days** | **549** | **162** | **263** | **1,036** | **155** | **5,671** | **8,014** | **3,982** |

**Takes in the period:** 76 drill takes (median 10.3 s) and 473 piece-coach takes (median 7.3 s; 121 clean takes under 5 s are short passages).

**Outcome mix** (clean / almost / not yet):
- drills 56 / 9 / 11;
- pieces 364 / 0 / 109.

### 5.3 XP per minute, by module (the fairness test inside one learner)

| | Today | B | A |
|---|---|---|---|
| Drills, XP per playing minute | **23** (389 XP / 16.9 min) | **35.1** | 57.5 |
| Piece coach, XP per playing minute | **4.5** (647 / 145 min) | **35.0** | 48.5 |
| All, per session minute | 3.9 | **21.6** | 30.5 |

**What the numbers show:**
- **Today a drill minute pays 5× a piece minute.** The piece coach pays `min(30, 2 × clean)` per session (`App.tsx:6766`). On 12-14, 10 minutes of piece work earned 8 XP. Under B, a minute is a minute: 35.0 vs 35.1.
- **A (T ≥ 1) over-pays short takes.** At an 8 s gap between takes, a 7 s clean work take earns 44 XP per wall-minute, while a 60 s take earns 19. Under B the two are 24 and 19.
- **The cost of B:** on very short takes the band matters less. A 10 s take earns 5 / 6 / 8 for comfort / work / stretch, against 8 / 11 / 15 under A. See Q1.

### 5.4 Calibration notes

- **Scale:** B is about 5.5× today's take XP. Bonuses scale 2–2.5×.
- **Stretch is the norm with today's band.** 71% of the owner's takes are stretch: an item being climbed is "at or above the previous clean tempo" on most takes. So D = 2 is the usual factor, and the comfort/stretch spread mostly separates closed items from items being climbed. The push rule is reported, not changed. Re-tuning the tempo engine's tempo rules is a separate decision (spec-check step 0). Only the tier rules' source changes (§1.3), and the shadow period re-measures the mix.
- **The repeat rule barely binds** with passage keys: 80 of 469 piece takes were the 7th–15th of a day, 3 were the 16th or later. With whole-piece keys, 30% of the owner's XP is cut (B vs B-piece), all of it from coach-directed passage work.

---

## 6. League fairness

League XP = week XP in the UTC week (SOCIAL §2.3, unchanged). The league remains **one across courses** with a per-course breakdown (owner 2026-11-09). The new formula changes what one minute is worth.

**Model:** B at the observed 21.6 XP per session minute, plus bonuses at the table's amounts. The bonus counts are **guesses**: a beginner levels up about twice a month per sub-area, an advanced player rarely.

| Learner (one week) | Minutes | Take XP | Bonuses | Week XP | Bonus share |
|---|---|---|---|---|---|
| Beginner, 15 min × 5 days | 75 | 1,620 | X10 5×25 + X11 250 + X4 2×150 + X1 8×25 = 875 | **2,495** | 35% |
| Advanced, 15 min × 5 days | 75 | 1,620 | X10 125 + X11 250 + X1 3×25 = 450 | **2,070** | 22% |
| Short sessions, 10 min × 7 days | 70 | 1,510 | X10 175 + X11 250 = 425 | **1,935** | 22% |
| Long sessions, 45 min × 2 days (goal 5 days: no X11) | 90 | 1,945 | X10 50 = 50 | **1,995** | 3% |
| Piece-only learner, 15 min × 5 | 75 | 1,620 (today: ≈ 340) | X10 125 + X11 250 + X8 70 = 445 | **2,065** | 22% |
| Minimum goals, 5 min × 3 days (red team R10) | 15 | 325 | none (X10 needs a 15-min plan, X11 a 60-min week) | **325** | 0% |

**Reading:**
- **Level does not decide XP.** D is relative, so a beginner's stretch take and a master's stretch take earn the same. The remaining gap is level-up bonuses, which come faster at low levels: 425 XP a week here, about 20 minutes of practice. The weekly limits (X4 3, X5 2) bound it. Duolingo has the same gap for new learners (unit bonuses).
- **Short vs long sessions:** per minute they are equal. The daily learner gains the week goal (250, about 12 minutes' worth). Consistency is rewarded moderately, not overwhelmingly.
- **Module choice no longer decides XP.** Today a drill-heavy week out-earns a piece-heavy week of the same minutes about 5:1. Under B they are equal.
- **Cohorts** (30, SOCIAL §3.2) are unchanged. The league keeps ranking effort.
- **Promotion thresholds must scale** (red team R4). `LADDER.minXp` (`league.ts:28–29`, the twin of the server's `toneturn_league_move`) asks 500 XP to promote out of tier 5 and 900 out of tier 6. On the new scale those numbers take less than an hour of play. They become **2,500** and **5,000** (about ×5.5, rounded; **guess**). That is about 2 and 4 hours of practice a week. The change goes in the same migration as §12, with the client twin updated.

**The switch week.** League XP must not mix two scales in one week.
- The new formula starts at **00:00 UTC on a Monday**. Old rows keep their XP, with no back-conversion.
- **Every new row carries a scale tag:** a new nullable column `xp_v smallint`, set to 2 by the new client (migration, dry run first).
- League XP and week XP for the switch week **sum only rows with `xp_v = 2`**. This covers players whose local week straddles the UTC Monday, and old cached clients that still write old-scale rows. Those clients also get the existing update prompt.
- Week XP and the teacher roster show the new scale from that week on (Q6).

---

## 7. Learner journeys

- **Beginner, day 1.** The first take of a new item:
  - if clean, it is a `firstClean` stretch: 20 s → round(5 × 0.67 × 2 × 1.5) = **10 XP**;
  - if not yet, it still earns ≥ 5. Every real take earns at least 5, so there are no zeros after real playing (owner rule).
  - The session end reads "+85 XP · this week 85", never "0 XP".
  - Questions-only day 1 (Ear): sets of 5 answers earn ≥ 5 each.
- **Returner after 2 weeks.**
  - Items are due, so the `due` reason gives work (×1.5), not comfort.
  - X8 runs restart.
  - A lower week XP is shown as "this week N", with no comparison line.
- **Returner after 3 months.**
  - Same as after 2 weeks.
  - The league tier drops one from tier 5 up (SOCIAL §3.2, unchanged).
  - No XP is lost; XP is never spent or decayed.
- **Strong player placed high.**
  - D is relative to the placed sub-area level, so their at-level takes are work or stretch, not comfort.
  - Placed items they already play cleanly at target are closed items: comfort (×1).
  - The level test pays per take (work) plus X13.
- **Teacher view.** The roster shows `week_xp` (TV §9.2) on the new scale from the switch Monday. Its comparison column is relative within the class, so one scale change for everyone is fair. No new teacher surface.
- **Offline, reload, device switch.**
  - Take XP is computed and booked per take by the one writer `bookTake` (§1.8), and stored with the take (`openTakeXp`). Before, pieces, My song, Voice and Improvisation booked at session end.
  - The repeat counter `takeCounts` is synced and merged by the larger count per key (§1.5).
  - Bonus idempotency keys (`paidBonuses`, `KEEP_PAID`) prevent double payment across devices.
  - Never-lose-progress holds: a reload mid-session keeps the booked takes.

---

## 8. Adversarial

**Farming**, per wall-minute, with an 8 s gap between takes. The honest reference is 21.6 XP per session minute (owner data).

| # | Strategy | Result under this spec | XP/min |
|---|---|---|---|
| F1 | Repeat a closed 10 s item (comfort, clean) | 5 per take, the floor | ≈ 17 |
| F2 | Long sloppy takes on stretch material, under 50% right | accuracy gate: floor only, 5 per 2 min | ≈ 2.3 |
| F3 | Many tiny takes, including hands-free loops | needs ≥ 4 graded notes, ≥ 3 s, non-trivial material, end reached; then the rate ceiling (§1.9) | ≤ 45, only while playing non-stop |
| F4 | Play slowly to stretch the seconds | slow → comfort (×1), and s is capped at half the working tempo | ≤ honest |
| F5 | Rotate 3 easy items to dodge the repeat rule | each pays comfort; total bounded by minutes | ≈ 17 |
| F6 | Tap through easy questions | sets of 5, comfort, floor per set | ≈ 15 |
| F7 | Grind one game | repeat key game × tier; time-based | ≤ honest |
| F8 | Re-take the level test | X13 once per course in 30 days; test takes earn work with no repeat rule, but a test is long and placement-gated | ≤ honest |
| F9 | Capture trivial or duplicate Encore phrases | `trivial` = not real playing; transposed duplicates share a fingerprint repeat key | 0 to ≤ honest |
| F10 | Leave the screen running | no input → no playing seconds (`IDLE_MS`) | 0 |
| F11 | Multi-device double booking | server row bound `xp ≤ MAX_TAKE_XP × total` (§12); bonus keys idempotent (permanent keys in `granted`); `takeCounts` merged by max | — |
| F14 | Self-set minimum goals for the goal bonuses | X10 needs a plan of at least 15 min; X11 and X12 need at least 60 min a week | — |
| F15 | Encore: capture a 7-note pattern and pass 12 keys | X1 needs work or stretch band material; X2 is limited to 2 a week; the fingerprint repeat key | bounded |
| F12 | Change the device zone to reset `takeCounts` | possible, once a day; bounded by F1 (the floor) | ≈ 17 |
| F13 | Lucky clean take | R 1.5 vs 1 on one take; no level effect (XP never moves a level) | — |

**The worst-case farm is bounded by real playing time.** Repetition farms (F1, F5, F6) earn about 80% of honest practice per minute. The fastest legal loop (F3) is capped at about 2× honest by the rate ceiling. XP measures effort, not skill (PM §4; the Melodics model), so this bound is the design goal. Blocking all of it would punish real repetition.

**Wrongly held back:**

| # | Case | Answer |
|---|---|---|
| H1 | Mic learner | stricter verdicts cost at most R 1 vs 1.5; T and D unchanged; "not measured" pays nothing and says so |
| H2 | Coach-directed repetition | passage repeat key (Q2) |
| H3 | Slow method stages (rubato, slow) | they are work, not comfort (`slowStage`); untimed cap 1.5 s per note |
| H4 | A learner whose band data is missing (`playerTier` −1) | tier rules skipped as today; tempo rules decide; default work |
| H5 | Long full runs over 2 min | T caps at 4. Owner's ceiling, kept. X7 pays the piece milestone |

**Adversarial simulation (skill step 2):** n/a for levels and tempo. XP moves neither (PM §4); the farming table above is the simulation for XP. Badges read no XP except S02's league tier (BADGES D12), which is an effort badge by design.

---

## 9. Constants

| Constant | Value | Reason |
|---|---|---|
| Base | 5 | owner |
| Floor | 5 | owner ("minimum 5") |
| T unit | 30 s | owner |
| T ceiling | 4 | owner |
| `T_MIN` | 0.5 | **guess**; §5.3 data; Q1 |
| D | 1 / 1.5 / 2 | owner |
| R | 1 / 1.2 / 1.5 | owner |
| Repeat 6 / 15 | — | approved §11.3 (2026-11-24); floor after 15: owner |
| Elo band 0.95 / 0.6 | — | approved §11.3 `answerFactor` |
| Accuracy gate | 0.5 | **guess** |
| Real-playing minimum | 4 notes | **guess**; the `creditOf` time-cell uses 8 notes, while 4 keeps short Ear-sung items |
| Untimed cap | 1.5 s per note | **guess** |
| Slow cap | ½ working tempo | **guess**; matches `PIECE_SLOW_SHARE` 0.4 to `SLOW_SHARE` 0.9 range |
| Question set | 5 answers, partial ≥ 3 | **guess** |
| Set R | 90% / 70% | **guess**; 90% sits just above the Ear secured EWMA 0.85, 70% matches the game "almost" |
| `MAX_TAKE_XP` | 60 | derived: 5 × 4 × 2 × 1.5 |
| Bonus amounts and limits X1–X15 | — | **guess**; scale reason §3.2 |
| Real-playing seconds | 3 s | **guess**; keeps the owner's short passages (median 3.5 s for the shortest clean ones) |
| `RATE_CAP` | 0.75 XP/s | **guess**; about 2× honest |
| League `minXp` | 2,500 / 5,000 | **guess**; ×5.5 of 500 / 900 |
| Goal-bonus minimums | 15 min plan, 60 min a week | **guess**; the defaults |
| Gems goal day | the day's minutes goal met | follows PM P2 (minutes are the goal) |

**Calibration plan:**
1. **Shadow.** For 2 weeks before the switch, the client computes the new XP beside the old one and stores it in `take_details.d.xp2`, with no display. That gives real T, D and R, which §5 had to approximate.
2. **The owner's calibration accounts** (memory: calibration-accounts) run a scripted week: drills-only, pieces-only, Ear-only, games-only.
   - **Gate:** each module's XP per session minute is within ±25% of the mean;
   - **Gate:** the bonus share of a week is 10–35%.
3. **Review** on the existing 2027-01-08 shadow review date (memory). After that, the constants freeze (pass-rule-freeze spirit): change only from real data.

---

## 10. Display

- **After a take** (one line; replaces `bandLine`):
  - en: "+15 XP · Stretch". he: "<bdi>+15 XP</bdi> · מתיחה".
  - Comfort keeps the stretch hint: "+8 XP · Comfort zone: try ♩96" / "<bdi>+8 XP</bdi> · אזור נוחות: נסו <bdi>♩96</bdi>".
  - Work: "+11 XP · Work" / "עבודה".
  - The "×1.5" factor text leaves the line; it was the old factor.
- **"Why?" expander** (compact-feedback rule): one row per factor, each a word plus a value:
  - en: "Time 45 s ×1.5 · Stretch ×2 · Clean ×1.5 · 8th take today: half".
  - he: "זמן <bdi>45 s</bdi> <bdi>×1.5</bdi> · מתיחה <bdi>×2</bdi> · נקי <bdi>×1.5</bdi> · חזרה 8 היום: חצי".
  - Each isolate holds one value, never a list.
  - It is a list of words, so no marks or legend are needed.
- **Floor case:** "+5 XP" with no factors. Why?: "Under half the notes right: the minimum" / "פחות מחצי מהצלילים נכונים: המינימום". Never "0 XP" after real playing.
- **Session end** (`SessionEnd` / `XpLine`, SESSION-FRAME (its line "XP stays on `SessionEnd`")):
  - "+350 XP · this week 2,100", then one row per bonus: "+150 XP · Level 3 · Scales" / "<bdi>+150 XP</bdi> · רמה 3 · סולמות".
  - It uses רמה for level, never דרגה. English area names go in `<bdi>`.
- **League card:** unchanged layout. Numbers are about 5× larger from the switch week. A one-time line in the switch week: "XP now counts minutes played" / "ה־XP סופר עכשיו דקות נגינה".
- **Screenshots at build** (spec-check 18–19a): Hebrew and English, at 390 and 320 px:
  - the take line (stretch, comfort with ♩, the floor);
  - Why? open;
  - session end with 3 bonus rows and a long area name ("Comping · Shell voicings");
  - the league card with 5-digit XP;
  - Data: 4-digit week XP, 3-digit take XP. The line must not wrap mid-word inside the drill screen, where an exercise must fit one screen.
- **Components:** only the design kit's existing text line, the `Why?` expander and `XpLine`. No new component.

---

## 11. No two layers: the delete list

`src/engine/xp.ts` becomes the **only** XP source:
- `takeXp(x: XpTake): { xp, T, D, R, repeat, band, floor }`;
- `setXp`, `runXp`;
- `difficultyBand`, a thin router: `takeBand` for tempo items, Elo for the rest;
- `repeatKey`;
- `BONUS`, `WEEKLY_LIMIT`, `payBonuses` (moved from `momentum.ts`);
- `MAX_TAKE_XP`.

**Deleted:**

| Where | What goes |
|---|---|
| `drills/events.ts:249` | `drillXp` |
| `licks.ts:672, :681` | `lickXp`, `byEarXp` |
| `encore/difficulty.ts:513–556` | `baseXp`, `takeXp`, `keyBonus`, `completionBonus`, `dailyCap`, `capXp`, the `novelty` factor in XP (the fingerprint stays, as the repeat key), `xpPreview` amounts (reworded to the X1/X2 bonuses) |
| `gameTiers.ts:48–49, :1367, :1381` | `GAME_XP_MAX`, `GAME_XP_DAY`, `gameXp`, `gameXpLeft` |
| `mySong.ts:536, :549` | `takeXp` and the 40 cap |
| `transcribe.ts:414` | `phraseXp` |
| `stretch.ts` | `BAND_FACTOR` as XP (the band names stay), `stretchXp`, `answerXp`, `answerFactor` (its thresholds move to `difficultyBand`), `dailyRepeatFactor` (moved into `xp.ts` with the floor) |
| `areaStretch.ts` | `answerStretchFactor`, `areaTilt`, `AREA_TILT` as XP factors |
| `scoring.ts:191` | `xpFor`, `SCORING.xp` |
| `session.ts:137–158` | `itemXp`, `stretchBase` |
| `channelPlan.ts:227–240` | `MEMORY_XP`, `channelXp` |
| `vocab.ts:128, :139` | `VARIETY_XP`, `usesXp` |
| `levelTest/run.ts:222` | `takeXp` |
| `aids.ts:15` | `AID_XP_FACTOR` |
| `bingo.ts:261` | `BINGO_XP_PER_MARK` |
| `momentum.ts` | `BONUS_XP`, `WEEKLY_LIMIT`, `payBonuses`, `boostFor`, `BOOST`, `BOOST_AT` (Momentum's score and ring stay) |
| `pathMastery.ts:407` | `UNIT_MASTERY_XP` |
| `progressModel.ts:334` | `LEVEL_UP_XP` |
| `storage/progress.ts:1289, :2392` | `PUZZLE_XP`, `TEST_XP` |
| `encore/sharerBonus.ts:9`, `encore/gifts.ts:103` | `SHARER_BONUS_XP`, `DEDICATION_XP` (into X15) |
| `App.tsx` | `xpOfChannel` (`:3034`); the piece `min(30, cleanReps * 2)` (`:6766`, `:6771`); `stretchXp` + `MEMORY_XP` in `take()` (`:3135–3136`) |
| `Drills.tsx:3871, :3877` | `Math.max(1, Math.floor(drillXp(m) / 2))` |
| `practiceLog.ts` | `logXp`: kept as the constant 0 rule, moved into `xp.ts` as "log = 0" |
| `Vocal.tsx:1333`, `VoiceTimed.tsx:206`, `VoiceLevelTest` `summary.xp` | `min(20·items, round(Σscore·10) + (passed ? 10 : 0))` and its kin (red team R3) |
| `rotationSheet.ts:294`, `App.tsx:6973`, `:7002` | `ImprovTake.xp` |
| `EarVocab` `onFound(evs, xp)`, `LicksFound`, Charts `onUses`, `App.tsx:3021` (`improv-vocab`) | their XP arguments |
| `session.ts:210`, `:216` | the `itemXp` calls; every `xpPerCorrect` amount (38 uses) becomes the "pays XP" flag |
| `momentum.ts` `momentumLine` | the "+10% stretch XP next week" text, reworded to the ring's own words |
| `CourseStart.tsx:414` `xpGoalOfMinutes`, `Settings.dailyGoal` (`progress.ts:449`) | the old XP daily goal (PM P2 already moved the goal to minutes) |
| `storage/progress.ts:2460` `goalDays` (`xpByDay ≥ 30`) | a gems goal day becomes "the day's minutes goal met"; 30 XP is 1.5 minutes on the new scale |

**Grep proof** (the build report must show it empty outside `xp.ts` and tests):
`grep -rnE "drillXp|lickXp|byEarXp|stretchXp|answerXp|answerFactor|channelXp|MEMORY_XP|gameXp|GAME_XP|phraseXp|usesXp|VARIETY_XP|xpFor\(|BONUS_XP|boostFor|UNIT_MASTERY_XP|LEVEL_UP_XP|PUZZLE_XP|TEST_XP|AID_XP_FACTOR|BINGO_XP|completionBonus|dailyCap\(|capXp\(|xpPerCorrect: [1-9]|xpGoalOfMinutes|xpOfChannel" src`, plus a structural check in `oneXpSource`: no `xp:` property may be set from arithmetic (`xp:\s*Math\.` or `xp:\s*\d`) outside `xp.ts`, the row writers that copy `xp.ts` results, and tests.

**Tests touched:** 27 test files name an XP calculator or constant (counted with grep on 2026-12-19), including `stretch`, `momentum`, `encoreDifficulty`, `gameTiers`, `scoring`, `vocab` and `licksEveryTake`. They move to `tests/xp.test.ts`, which references the constants and never hardcodes values (spec-check step 0, rule 4). A new guard, `oneXpSource`, fails on any of the grep names above.

---

## 12. Server

- **Row bound.** The server refuses a row over `xp ≤ 20 × total` (TV §4.2.1, `XP_PER_ITEM` 20). A session of long takes would exceed that (up to 60 per take). The migration changes the CHECK and the client twin to `xp ≤ MAX_TAKE_XP × total` (60). Run it as a dry run first (`begin; … rollback;`), and land it before the client release.
  - Bonus rows: X6 at 500 needs `total ≥ 9`. Bonus rows already use the `xp-carry` shape: `total = ceil(xp / 60)`.
  - `XP_CARRY_LIVE` can stay off once the bound is 60, because a normal session fits.
- **All row writers** use `total ≥ ceil(xp / 60)`, capped at 50, so one row carries up to 3,000 XP. That covers the `rep-*` rows (`REP_ROW_XP_CAP` 200 → 600), game rows, and a bonus cascade. The first client release that writes new-scale rows must come after the migration.
- **`xp_v smallint`** on `toneturn_lesson_results` (§6, the switch week).
- **League thresholds:** `toneturn_league_move` `minXp` 500 / 900 → 2,500 / 5,000 (§6).
- **League, week XP, `toneturn_league()`:** they sum `xp`, and only `xp_v = 2` rows in the switch week.
- **`toneturn_take_details.d.xp2`** (shadow, §9): client-written, no schema change (it is jsonb).

---

## 13. Amendments to existing specs

| Spec | Change |
|---|---|
| SPEC-PRACTICE-SESSION §11.3 | band factors 1.5 / 1 / 0.3 → D 2 / 1.5 / 1; the cap → the repeat rule with the floor; lessons → sets (§2.1); "the same rule everywhere" now holds. **§11.4:** the bonus table → SPEC-XP §3; the +10% boost deleted (Q5). Momentum's score and ring stay |
| SPEC-PROGRESS-MODEL §4 Effort | XP amounts point to SPEC-XP. `levelUpBonus` +100 → X5 250, plus X4 and X6. "XP is never a goal" and "Does not change your level" unchanged |
| SPEC-BADGES | **O2 unchanged:** badges pay no XP. D18 level-test XP 20 → X13 50 (same once-per-30-days rule); D18's "the test row stays xp 0" is replaced: the test row carries its takes' formula XP (owner 2026-12-18). L family header "+100 XP stays with the level-up event" → "the level-up XP (SPEC-XP X4–X6) stays with the event". P06 Steady Piece stays a badge; X8 pays the day run separately. S02 (league tier) unchanged |
| SPEC-SOCIAL §2.2–§2.3, §3.2 | definitions unchanged; the switch week sums only `xp_v = 2` rows. §3.2: `toneturn_league_move` `minXp` 500 / 900 → 2,500 / 5,000 (client twin `league.ts`). The row bound 20 → 60 (with TV) |
| SPEC-TEACHER-VIEW §4.2.1 | `XP_PER_ITEM` 20 → `MAX_TAKE_XP` 60. The roster `week_xp` changes scale at the switch week |
| SPEC-LEVEL-TEST-ADAPTIVE | resolves the v0.4 text "no per-take XP" (§300) against the owner's 2026-12-18 decision 2 (per-take XP, as built): test takes earn the formula at D = work with no repeat rule; 20 XP → X13 50 |
| SPEC-SESSION-SUMMARY.he §XP | the piece XP = the sum of its takes' formula XP (no `min(30, 2·clean)`). The per-piece day streak also feeds X8 |
| SPEC-EAR-AND-READING §5 | channel XP multiplier and memory +2 deleted; the weaker channel stays a stretch reason in the band |
| SPEC-PHRASE-STUDIO §10.5, §10.7 | Encore XP, key and completion bonuses → SPEC-XP (X1, X2). The fingerprint stays, as the repeat key |
| SPEC-MY-SONG | `takeXp` and the 40 cap → SPEC-XP |
| SPEC-SESSION-FRAME (its line "XP stays on `SessionEnd`") | `XpLine` gains bonus rows (§10) |
| Streak rule (owner 2026-12-01) | unchanged: every row but `reward`; the log earns 0 XP; the level test makes a streak day |
| Leagues per course (owner 2026-11-09) | unchanged: one league, per-course breakdown |
| SPEC-PRACTICE-SESSION §11.6 | the band minutes follow the changed `takeBand` tier source (§1.3) |
| Gems (streak shop) | a goal day = the day's minutes goal met, no longer 30 XP |
| SPEC-DAILY-ALLOCATION | n/a: its goal is minutes, never XP (PM P2) |

---

## 14. Spec-check answers

**Step 0, the resolution gate:**
- **Learner-facing delta:** none on levels, tempo or days, because XP moves neither. Displayed XP grows about 5.5×. A piece minute is worth about 8× more relative to today, a drill minute about 1.5×.
- **Cost:** about 1.5 builder days (10–12 agent hours: the one take writer touches the piece coach, My song, Voice and Improvisation), 27 or more test files, 1 migration (row bound, `xp_v`, league thresholds).
- **Safety net:** yes. XP is effort only and changes no level. Errors are cosmetic plus league order, and the shadow review on 2027-01-08 catches them.
- `churn.py 7`: no constant was re-tuned twice. Its "diminishing returns" verdict concerns other rules; this is a new owner-directed rule, not a re-tune.

**Checklist:**

| # | Item | Answer |
|---|---|---|
| 1 | Evidence unit and clean | a graded take, a set of 5 answers or a game run (§1.1, §2). Clean is the module's own verdict, unchanged |
| 2 | Pass rule | n/a: XP passes nothing. X8 uses calendar days because it is a streak |
| 3 | Memory vs skill | the repeat key and the comfort band. Freshness decay is n/a (XP is effort) |
| 4 | Tier mapping | D through `takeBand` with the content tier vs the sub-area level (§1.3). No second scorer |
| 5 | Ready, round, level | n/a for XP. X4–X6 pay on the level engine's events |
| 6 | Challenge keeps rising | stretch pays the most, so XP pulls toward challenge |
| 7 | Every course | §4.1 |
| 8 | Every module | §4.2 |
| 9 | Every input | §4.3 |
| 10 | Day 1 | §7 |
| 11 | Returner | §7 |
| 12 | Strong player | §7 |
| 13 | Teacher | §7 |
| 14 | Offline and reload | §7 |
| 15 | Gaming | §8 F1–F13 |
| 16 | Wrongly held back | §8 H1–H5 |
| 17 | Constants | §9 |
| 18 | Screenshots | §10 |
| 19 | Fits one screen | §10 |
| 19a | Long data | §10 |
| 20 | No two layers | §11 |
| 21 | Amendments | §13 |
| 22 | Owner principles checked | everything-connects (every activity pays); no discouraging zeros; streak rule; leagues per course; badges pay no XP; pass rule frozen (untouched); unified engines (one band, one formula); sessions-not-days (X8 is a streak); owner-practice-throttle (shadow computing is cheap) |

---

## 15. Build order (after the owner's answers)

1. **Migration, dry run:** the row bound becomes 60; `xp_v` is added; the league `minXp` becomes 2,500 / 5,000 (applied at the switch).
2. **`xp.ts`** and its tests, with the constants referenced, never hardcoded.
3. **Shadow:** `d.xp2` on every take, for 2 weeks.
4. **Switch Monday:**
   - every caller uses `xp.ts`;
   - the delete list goes;
   - the guard `oneXpSource` turns on;
   - the screenshots are taken.
5. **2027-01-08 review**, then the constants freeze.

---

## 15a. Red-team log

**Round 1** (fresh-context reviewer, 2026-12-19): 4 blockers, 11 majors, 10 minors. All are applied in v0.2:

| Finding | Where it is fixed |
|---|---|
| R1–R2: the inputs were missing at take time; four modules booked XP at session end | §1.8, the one writer |
| R3: XP writers missing from the delete list | §11 |
| R4: league promotion thresholds | §6, §12, §13 |
| R5: the `takeBand` change was not stated | §1.3 |
| R6: micro-take loops | §1.1, §1.9 |
| R7: the floor after 15 takes | bounded by §1.9; no separate cap |
| R8: permanent bonus keys | §3.2 |
| R9: level-up keys, seeded levels, overflow | X4, X5 |
| R10: goal-bonus farm | X10–X12, §6 |
| R11: Encore bonuses | X1, X2 |
| R12: gems | §11, §13 |
| R13: the switch week, and old clients | `xp_v`, §6 |
| R14: `takeCounts` merge | §1.5 |
| R15: row bounds | §12 |
| R16: X9 double count | X9 dropped |
| R17: Momentum line | §11 |
| R18: D18 text | §13 |
| R19: test re-takes | §1.6 |
| R20: non-real takes | §1.1 |
| R21: passage key | §1.5 |
| R22: modules without a ladder | §1.8 table |
| R23: element undefined | X8 |
| R24: X15 rows | X15 |
| R25: the XP daily-goal setting | §11 |

A second round runs before build, after the owner's answers.

## 16. Questions for the owner

1. **Short takes.** With a ×1 minimum, a 7-second take earns as much as a 30-second one, so short drills pay about 1.6× per minute. With a ×0.5 minimum, drills and pieces pay the same per minute (35 vs 35 on your own takes). The cost: on short takes, effort counts a little less. A speed ceiling of 45 XP a minute applies as well, against loops of very short takes. **Recommended: ×0.5, with the ceiling.**
2. **How repeats are counted in a piece.** Should repeats count per passage or per whole piece? Per whole piece, the coach's normal passage work hits the cap: 30% less XP on your own 14 days. **Recommended: per passage.**
3. **Questions and games.** Should they join the same formula, as "a set of 5 answers = one take", or keep a small separate scale? A separate scale with a minimum of 5 per answer would pay about 3.5× more per minute than playing. **Recommended: join the formula as sets.**
4. **Bonus amounts:**
   - key passed 25, all 12 keys 150, group finished 100;
   - level-up 150 for a sub-area, 250 for an area, 500 for the course;
   - piece learned 250, +100 with ornaments;
   - staying with an element 3 / 7 / 14 days: 20 / 50 / 100;
   - weekly goal 250.

   **Recommended: approve as listed;** they are re-checked on 2027-01-08.
5. **Delete two extra layers:** the +10% XP boost after a strong Momentum week, and the 100-a-day cap on games. Time now limits both. **Recommended: delete both;** the Momentum ring stays.
6. **When to switch.** **Recommended:**
   - start on a Monday at 00:00 UTC, so no league week mixes old and new XP;
   - old XP stays as it is;
   - first two weeks of hidden parallel computing to calibrate.

## Owner decision (2026-12-19)

Approved: the formula, the bonus table and all six recommended defaults (Q1 half unit + 45/min ceiling; Q2 per passage; Q3 questions and games join as sets of 5; Q4 bonus amounts, re-checked 2027-01-08; Q5 delete the Momentum +10% and the games 100/day cap; Q6 Monday 00:00 UTC switch, old XP kept, two weeks shadow first).
