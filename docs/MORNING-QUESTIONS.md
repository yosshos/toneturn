# Questions for the owner (collected overnight, 2026-11-29 → 11-30)

Questions that come up overnight are added here, each with a recommended answer. Items that were decided without the owner are listed so the owner can see them.

## Decided overnight (FYI)
- **Level test XP (owner 2026-11-30):** a fixed 20 XP for finishing a level test, at most once per course every 30 days. It doesn't depend on the number of answers, and the test still doesn't count as a practice day or as minutes.

- If a level test is abandoned after at least one take, it is recorded as a test with `complete: false`. Only a completed test counts as "tested", so the course keeps offering the test.
- The teacher spec was simplified because there are no users: tabs running an old build reload, and writes from an old build that never received the reload message are lost.
- 2 concept steps per Ear area a day (Ear path pace at 20 min stays about the same as today).

- **Correction (my wording last night):** the pace names "3×" and "1×" don't mean "3 sessions a week" and "once a week". They say how often each area gets practice in a week. The **3×** pace is 5 sessions a week (e.g. piano 5 × 20 min); the **1×** pace is 3 sessions a week (piano 3 × 15). Your Time/Touch decision ("fewer doses at short paces") was applied to these paces: at 3× (5 sessions), one dose of Time and one of Touch; at 1× (3 sessions), they alternate.
- **Recommended minimum (your request):** measured as the 3× pace: 5 sessions a week of 15–20 minutes, depending on the course (piano 5 × 20). Your example said "5 × 30"; 30 minutes is piano's daily preset. The line appears in the pace picker, in Settings, and once a week in the weekly summary; never during a session, and it never blocks the learner's choice.
- Guitar pop: the measured paces were raised to 20 × 5 and 12 × 3.
- A learner who regularly stops sessions early is no longer covered by the ±20% balance promise (0.20 measured); it is reported separately, with a limit of 0.22.
- Promotion rounds: at most 4 rounds a year per area and level, to keep false promotion under 10% over a year.
- Dropped run recovery: a drill run or a test interrupted by a crash or close writes no result row. The streak and badges still agree (one shared streakDays function). An interrupted test is offered again.
- Canonical home for the shared data-layer mechanisms (flushTally, companion XP rows, test ids, merge field map, streakDays): SPEC-TEACHER-VIEW §4.2. SPEC-BADGES and SPEC-PROGRESS-MODEL point to it instead of copying it, so the three specs stop drifting.
- **Pace is per course.** Each course keeps its own sessions per week and minutes. Changing the pace changes your weekly streak target only from that week on; it does not re-score your past.
- **One week start everywhere.** The streak, weekly goals and practice plan all use your locale's week start (Sunday in Israel).
- **Promotion rounds are always "cold".** They are offered at the start of an Ear session, before any Ear practice that day. A declined round waits for the next session's start.
- **Promotion round, final design:** readiness requires 90% confidence that accuracy is at least 70%. After each failed round there is a growing cooldown: 3, 6, 12 … days. In simulation, someone who doesn't know the material is wrongly promoted in at most 6.3% of cases a year. Someone improving gradually is promoted at least 99.7% of the time within a year.
- **Hebrew wording (owner OK 2026-11-30):** the turn ornament becomes "גרופטו"; "סיבוב" stays for a game round.
- **Active-session state:** everything that belongs to one practice session is kept in a single object. Moving to a screen that isn't part of the session ends it (the result row is written, then the state is cleared). This replaces a long list of exit-by-exit rules that kept producing bugs.
- **Ear at the 1× pace is now 12 min × 3 a week** (was 10 × 3). Because the promotion round comes first in the session, 10-minute sessions left too little time for the quick checks.
- **Sparse practice means slower promotion (accepted):** a learner who practises 3 days a week with 5–10 answers a day gets promoted after a median of 31–81 days, against 5–30 days for regular practice. With few answers, the app can't be confident sooner. A retry after a failed round takes about 4–4.5 minutes.

## Open questions
1. **Ear daily: 25 minutes instead of 20?** A retried promotion round, after a failed one, takes about 4.5 minutes. At 20 minutes on a typical day it doesn't fit next to the reviews and checks. **Recommended: 25** (and Ear at the 1× pace becomes 15 × 3). The alternative is to stay at 20, so a retry sometimes waits an extra day.




# Morning 2026-12-01

## Done overnight
- 0.150.4 live: results upload after each session, local sign-out, account-scoped uploads; Today progressions wait for plain ii-V-I; a new item starts with a free-time take from its own tempo.
- All 6 revision specs CLEAN (TV 32.4, DA 16.5, SOCIAL 2.6, BADGES 13.8, LT 2.11, PM 12.6). Q-LINE decided: D08 stays on the 39 library licks.

## Questions
1. **Name of the "Technique" container.** It holds every instrument drill, but the Technique area is only 17-28% of it (voice 0%). **Recommended: "Drills / תרגילים"** for the container; keep "Technique" as the narrow skill-map area; voice "Vocal technique" becomes "Voice drills / תרגילי קול"; the workout key block becomes "Key work / עבודה בסולם". Alternative: per course "At the piano / ליד הפסנתר". Also: regroup the drills hub chips by the skill-map areas? **Recommended: yes.** Internal ids stay. Full audit: docs/ANALYSIS-TECHNIQUE-NAME.md.
2. **One offer gate (your principle, now PM §15).** Five questions, each with a recommendation:
   - Default chain for families with no declared prerequisite: each level waits for the level below, at most one tier down. **Recommended: yes.**
   - May an area level stand in for an explicit musical prerequisite (e.g. plain ii-V-I before a tritone sub)? **Recommended: no, the item itself must be measured.**
   - Scale before arpeggio of the same kind: in this key, or in 2 other keys. **Recommended: yes.**
   - Not clearly standard, so not built until you confirm: modes after the parent major scale; melodic minor after harmonic minor; blues scale before blues licks. **Your call.**
   - Licks in your own book: library licks obey the level ceiling; phrases you captured from your own playing are exempt. **Recommended: yes.**

## Live now: 0.151.2 (deployed overnight)
- **New daily workout** on piano, guitar and bass (Ear, Voice, Drums keep the classic one). Pace per course; each block picks only its own area; nothing twice; every pick goes through the offer gate (progressions wait for plain ii-V-I). Your placement is kept.
- **Start opens the teacher block** (it used to do nothing: drill assignments). Homework you passed leaves the plan.
- **Classic workout** is one switch away: Settings > Practice > Daily workout, or the link at the bottom of the pace sheet.
- Not yet in this slice: day-to-day rebalancing, the check pass, tilt.

## Overnight, after 0.151.2
- 0.151.3 live: the classic strengthen block gates minor progressions on the minor plain ii-V-i.
- Offer gate (PM §15) CLEAN after review round 23 (v12.18).
- Build started: TV phase 0 (shared result layer) pass 1 = 0.152.0, merged on the branch but **not deployed**, so this morning you practise on the tested 0.151.3. I will deploy 0.152.0 after your session. Corrected 2026-12-01 (owner): a level test pays its fixed 20 XP (D18) and keeps the streak; a practice-log entry keeps the streak and pays no XP (commit 278061f5).
- Seen, not fixed yet: a Hebrew style-taster card on the English Today.

# 2026-12-02: branches waiting for the owner's go (0.154.0 live)
Each is built and tested on its own branch. None is merged or deployed.
- `pm-e0`: Ear level writers, stored levels that never fall, level-up log, the Ear promotion round (card on Today), event source tags, Ear radar hidden until the first level. Open: sync of `ax:` rows (SM 2b), freshness channels, trial retention.
- `social-s1`: SOCIAL S1 + S3 client and migrations 20270103000000 (S1, apply after a dry run) and 20270105000000 (S3, only after the client deploy). Edge functions to redeploy: toneturn-streak-reminder, toneturn-account.
- `levtest`: LT v2.12 / PL v3.13 (re-test start, placedTier, summary screen, re-test offer, migration, Placed ladder steps, durable ticks). Open: Placed Ear steps with quick check, drillStartOf readers, test-only takes.
- `badges`: 70 measured badges (12 families), shelf, card, migration 20270104000000 (dry run first), old wall retired. Behaviour change: the rank-up moment and its +100 XP are gone with the old ranks.
- Next jobs: load speed phase 2 (lazy engine and content, cache buildPath/catalog), UI audit across all screens, then stabilisation.
