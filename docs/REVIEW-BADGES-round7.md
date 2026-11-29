# Review: SPEC-BADGES v7, round 7 (independent)

**Reviewed:** docs/SPEC-BADGES.md at `605a3f6a` (branch `redesign-v2`). Two uncommitted code changes count as part of HEAD:
- the paged results download in src/cloud/cloud.ts (`RESULT_PAGE` 500, `.order('completed_at').order('session_id').range(…)`);
- `DRILL_PREFIX.keys = !/^(g|b|d|v)-/` in src/engine/courseStart.ts:157.

**Cross-spec basis:** SPEC-TEACHER-VIEW v17 (`b168425c`), SPEC-PROGRESS-MODEL v6 (`05b7e98b`, the working copy equals HEAD), SPEC-DAILY-ALLOCATION v10 (`99e0ee33`), docs/REVIEW-BADGES-round6.md.

**Treated as decided, not as findings:**
- step 10, the `testRun` recovery and their losses (D19);
- the test-id rules (`testOf` / `toneturn_test_of`, `\d{1,16}`, `regexp_match`, `testSessionId(course, complete, ts)`, the unmount writer, Ear always `ear`, voice via `drillStart`, legacy rows);
- one `streakDays`, one `challengeMonth`, TV v17 canonical for the parser and the field map;
- TV round 17: `flushTally()` writes the row when the route leaves a take screen; the test course is `courseOfInstrument(ds.instrument)`; XP over a row's cap goes into a companion reward row.

**What I re-ran or checked myself:**
- **Pacing model.** `node scripts/badge-pacing-model.mjs --unreached --t3` reproduces every §7.3 number:
  - T3 max 4 / 4 / 7 / 5 / 7 / 5;
  - T4: casual 4 of 24, placed 16 of 24;
  - the same long-horizon list (T01 IV, D01 IV, D02 IV, D04 IV, E06 IV, S01 III–IV).
- **Live DB.** Read-only catalog and aggregate queries only:
  - `toneturn_badge_facts` does not exist yet (expected);
  - `toneturn_lesson_results` checks are unchanged: `total` 1..50, `xp ≤ 20 × total`, `session_id` 4..64, `items` ≤ 50, unique `(user_id, session_id)`. `test-guitar-a-<13 digits>` is 27 characters, so it fits;
  - the id formats on the server are 10 legacy `tech-<ts>` rows and 1 `placement` row. There are no `test-` rows yet;
  - `toneturn_streak` still unions all `lesson_results` days (test, log and XP-only rows included), `toneturn_daily_results` and `toneturn_streak_days` (freeze / repair). Changing it is TV's job, and it is expected before the build.
- **Code paths read:**
  - challenges: `challengeFor` / `challengeProgress` / `completedChallenges` (ranks.ts:379–409); `addItems` / `countedItem` / `statsAfterResult` / `statsAfterEvents` (stats.ts:314–418);
  - the five `statsAfterEvents` writers (progress.ts:1025, :1066, :1219, :1289, :1305) and every UI caller of `recordRatingEvents`, `recordGame2`, `recordGameRounds` and `recordTrueFalse`;
  - `applyResult` (progress.ts:866–908, including `history: … .slice(-100)` at :897); `applyGameRun` (:919–948: a game row has no `items`); `techResult` (App.tsx:2268–2275: `items: []`);
  - `practiceDays` / `streakOf` / `gemsOf` (progress.ts:1587–1619); `rebuildProgress` (sync.ts:34–80); TV v17's `mergeSynced` steps 1–4;
  - the level test: Drills.tsx:685–707 (the test view, header back, `onDone`) and `TechLevelTest` / `SectionLevelTest` (:3197–3434); App's Drills render (App.tsx:4995–5100, its `key`, `onTake` wrapper, `onBack` and `onTestDone`); `drillsNonce` bumps (:1548, :3560); src/main.tsx:72 (no `StrictMode`);
  - `levelTested` / `sessionsSince` / `firstWinCourses` (courseStart.ts:150–210, :567).

**Verdict: NOT CLEAN.** There are 2 blockers (R1, R2) and 12 minor notes. Both blockers come from the two sources v7 newly relies on for P05 and the challenge card. One is the `badgeFacts` cache, which only a pull ever fills. The other is `practiceResults(p)`, which holds only the last 100 rows.

**What v7 fixed:**
- **Step 10 and `testRun` are gone everywhere:** D19, step 5, 9b, §9 E0 "steps 0–9", the adoption list and B6 (b3) with `tv-test-reload-no-row`. No dangling reference is left.
- **`challengeMonth`** is one function behind P05, the card (Badges.tsx:112) and `completedChallenges` (ranks.ts:399). `chalOwn` is bumped at all five `statsAfterEvents` writers, which I verified are the only five (grep).
- **The mirror does not double-count.** None of the five writers' events also reaches a row's `items`:
  - `techResult` rows carry `items: []`;
  - game rows written by `applyGameRun` carry no `items`;
  - lessons write rows only;
  - rating events are never uploaded.
  
  So row answers plus Σ `chal:*` count each answer once, which matches HEAD's `statsDays.byArea`.
- **The `onTestEnd` unmount rule holds on every in-app exit** (point 3 below).
- **The card-evidence model never cards a merge** (point 4 below).
- **Round 6 minors 1, 2, 6–13** are fixed, and 3, 4, 5 and 14 are moot (§4).

---

## 1. Blockers

### R1. The `badgeFacts` cache only changes on a pull: signed-out learners never earn the fact badges, the challenge card loses every non-row answer, and no fact badge can ever card

**Evidence**
- **What the spec says.**
  - §2.3: "The client cache `progress.badgeFacts` is filled by a paged pull **after** `mergeSynced` on each sync. It is classified `'replace'` … Local writers queue `toneturn_badge_facts_put` calls."
  - Nothing writes the local value into the cache at write time.
  - The table is written only through the RPC, and like every `toneturn_*` RPC it needs `auth.uid()`.
- **Signed out (the app runs without an account: App.tsx:507, :533, :592, :729, … return early on `!user`).**
  - No put is ever sent, and no pull ever fills the cache.
  - So these never move: V01–V04, T05, G01, E04, D05, R03, the voice branches of F03 / F10 / F18 / R04, and the `chal:*` part of P05.
  - **The visible challenge card regresses against HEAD.** Today it counts game rounds, drill takes, lick uses and True-or-false answers locally through `statsDays.byArea`. Under v7 it reads `challengeMonth`, whose local-event part comes only from the pulled `chal:<month>:<device>` rows. A signed-out learner's card shows lesson answers only.
- **Signed in.**
  - A game, drill or lick answer reaches the card only after the queued put lands *and* a later sync's pull runs. Offline, it never does. The card visibly lags the screen the learner just played.
  - **Evidence never matches.** The value of every fact-based def rises only in the evaluation that follows a pull. §2.2 makes every merge path, the `badgeFacts` pull included, run with `origin: 'sync'`, and a sync evaluation never makes candidates.
    - So the `fact:<key>@<at>` evidence ids (§2.2), which "each local `badge_facts_put` adds", can never be matched in a `'local'` evaluation.
    - So P05's "the `chal:<month>:<device>` fact of this device's bump that crossed", V02, T05, G01 and R03 **can never get a card**. That contradicts §2.2 and §6.2, which rank V and R for the card.
- **A replace can go backwards.** `'replace'` on pull also drops a put that is still queued: the server copy lacks it, so the cache value falls until the retry lands and a later pull runs. A `max` / `min` fact can then go down on screen.

**Fix**
- **Write locally first.** Every local writer applies its fact to `progress.badgeFacts` inside its own `updateProgress` section, with the same prefix rule as the server (`first` / `max` / `min`, earliest `at` on a tie). Then it queues the put.
  - The local evaluation then sees the new value, and the `fact:` evidence id matches.
  - For a signed-out device the cache is the whole store. On the first sign-in, a first-fill put sends the cache, as §2.7 point 2 already does for the old counters.
- **Merge the pull.** The pull merges the server rows into the cache by the same rule. It never replaces, so a queued put is never lost. Classify the field `'merge'` (a `mergeBadgeFacts` with the prefix rules) in TV's `PROGRESS_FIELD_CLASS` instead of `'replace'`. This is a one-line flag for TV v18.
- **Own key.** `challengeMonth` uses max(cache `chal:<month>:<thisDevice>`, `toneturn.chalOwn[month]`) for this device's own key, so the card is current even before the write section resolves.
- **Fixtures:**
  - `badges-facts-signed-out`: signed out, a `vocal:1303` pass and a game month. V01 I is earned, and the challenge card counts the game answers;
  - `badges-facts-local-card`: signed in, a Rush round crossing ♩100. T05 I is a card candidate in the same session, before any sync;
  - `badges-facts-queued-put`: offline put, then a pull without it. The cache value does not drop.

### R2. `practiceResults(p)` holds at most 100 rows, so P05's row answers fall as rows age out, and F01's row branch depends on the window

**Evidence**
- **The cap.** `applyResult` keeps `history: [...p.history, r].slice(-100)` (progress.ts:897). TV v17 keeps `history` in the rebuilt class at the same cap. Its `tv-merge-synced-over-100` exists *because* the history is short, and `mergeSynced` folds the full row set into aggregates. `practiceResults(p)` is `p.history` filtered (A-PM-3 step 8b), so it can never hold more than 100 rows.
- **P05 and the card.** P05's row answers are "`countedItem` items of `practiceResults(p)` rows (every device holds them after the paged download)". That is not true past 100 rows.
  - Rows are written by every lesson, technique segment, tiered game run with XP, bonus and log. A regular or dedicated learner passes 100 rows inside a month.
  - From then on, **the oldest lesson answers of the current month drop out of `challengeMonth`**, so the challenge card's value **goes down** as the learner keeps practising.
  - HEAD's card reads the `statsDays.byArea` aggregate, which never shrinks. So this is a visible regression, and it can also take a month below tier I that the learner had reached.
  - `chalwon:<month>` is folded "the month after", when the early rows are already gone. A month can therefore be folded low, or never folded.
- **F01** ("the first row of `practiceResults(p)` with `rowCourse(r) === c`"). After 100 newer rows, a course whose practice is older has no row in the window.
  - A fresh device (or any device after `mergeSynced`) then derives F01:c only from `firstWinCourses`, which excludes `legacy` courses (courseStart.ts:567).
  - Its date becomes the oldest row still in the window rather than the true first session. That breaks B10's "same keys with the same dates" whenever the two devices' windows differ, for example one before its first sync.
- **`streakDays` text.** §1.1 says the function reads "every row of `practiceResults(p)` … over the full paged row set". In fact the older row days reach it only through `stats.days`, which `addSessionStats` rebuilds from every row and TV `mergeSynced` 3b unions.
  - The behaviour is right: TV's `tv-merge-synced-other-device` checks "A's streak covers B's days after 100 newer local rows".
  - But the text is wrong, and §1.1 / B10 call `stats.days` only "local marks". It is also where every row day older than the window lives.

**Fix**
- **A rebuilt aggregate for P05.** Add `progress.resultAreas: Record<month, Partial<Record<DomainId, number>>>`. `applyResult` writes it beside `resultDays`: the correct `countedItem` items of rows whose kind is not `test`, `self` or `reward`, keyed by the local month of `completedAt`.
  - Classify it `'rebuilt'` in TV's field map (a flag to TV), so `mergeSynced` builds it from the full row set.
  - `challengeMonth` reads it instead of iterating `practiceResults(p)`. The card then never shrinks, and every device agrees.
- **F01.** Read a rebuilt `progress.firstRow: Record<CourseId, { at; id }>` (the earliest non-test practice row per `rowCourse`, written in `applyResult`). Alternatively drop F01's row branch and state that legacy courses need `firstWinCourses`.
- **`streakDays`.** Restate §1.1: row days come from the rows in the window **and** from `stats.days`, which holds every applied row's day (rebuilt, unioned by TV 3b) plus the local marks. B10's exemption stays as written.
- **Fixtures:**
  - `badges-p05-over-100`: 150 lesson rows in one month, correct answers in the challenge area. `challengeMonth` equals the sum over all 150, on a fresh device too, and the card value never decreases within the month;
  - `badges-f01-old-course`: a guitar session, then 120 keys rows. F01:guitar keeps its date on a fresh device.

---

## 2. Minor notes

1. **Stale header.**
   - "v7 is in the working tree": it is committed (`605a3f6a`).
   - "Verified against HEAD `dc769188`": that is fine for the code, but say `605a3f6a`.
2. **Paging.** The working tree uses **offset** paging (`.range(from, from + 499)` over `completed_at, session_id`). The header still says keyset paging is "asked for".
   - Offset paging is acceptable. A row inserted behind the cursor makes the boundary row arrive twice, which `mergeResults` dedupes by `sessionId` (sync.ts:8–14). The inserted row arrives at the next sync.
   - A server delete during paging can skip one row until the next sync.
   - State the form that is actually built.
3. **`chalOwn` bumps only the deduped events.** Each writer must bump from its own deduped set:
   - `fresh` in `recordGameRounds` (:1021), `recordDrillNow` (:1063), `recordRatingEvents` (:1285) and `recordTrueFalse` (:1297);
   - the filtered `evs` in `recordGame2` (:1213).
   
   Otherwise a retried write, or a staleWrite replay, bumps twice. The bump also runs only after `kv.set` / `putProgress` resolves. Two tabs doing a read-modify-write on one `localStorage` counter can lose a bump, which is under-count only; accept it in one line.
4. **The App `onTake` wrapper (App.tsx:5034–5049)** runs before `take()`. Step 3 names only its `creditTodayTake` (:5035). It also feeds:
   - the assignment tally (`asg.tally = tallyTake(…)`, which reaches S03 and the teacher's done);
   - the checkpoint (`ct.clean.add`);
   - the taste (`tasteTake`).
   
   A hub-launched test inside an `assign`, `check` or `taste` Drills session would credit them. Add "the wrapper skips all four for `m.test`", or state that the hub's test button (Drills.tsx:856) is unreachable while `drillFrom.current` is set.
5. **How to build the unmount writer.** It is correct for every exit:
   - Done (Drills.tsx:3404 → `onDone` → `onTestDone` / `setView`);
   - the header back (:688, which now only navigates);
   - a route change from the menu, bottom bar or Android back;
   - a Drills remount through `drillsNonce` (App.tsx:1548, :3560, both user-started navigations);
   - Skip at the intro, which is 0 takes, so no row.
   
   HEAD renders without `StrictMode` (main.tsx:72). If one is added, the dev double mount's first cleanup sees 0 takes and writes nothing. State the build shape:
   - takes, clean, the `complete` flag and the `onTestEnd` prop are held in refs;
   - one empty-deps effect does the cleanup (deps on the counts would write a row per take);
   - `complete` is set inside `TechLevelTest`'s `onDone` wrapper before it calls the parent;
   - the course is `courseOfInstrument(ds.instrument)` captured at mount (TV round 17, decided).
6. **`chalwon:<month>` keeps its first tier.** The `first` rule keeps the first fold's `v`, so a later push from a device that was offline cannot raise a closed month's tier once the `chal:` rows are pruned. P05 counts months at tier ≥ 1, so P05 is not affected, but `completedChallenges`' per-month tier is. Use `max` on `v` (earliest `at` on a tie), or state it.
7. **B3 against F20 / F21.** B3(2) allows "the streak, hours and session views" only on `effort: true` defs, and B3(5) bans `stats`. F20 and F21 (family F, not effort) read `streakDays`, which reads `stats.days`, so the guard fails on the catalogue as written. Allow the streak view for F20 and F21 by name, as S02 is allowed.
8. **D19 and `flushTally`.** D19's "In-app exits still write their rows: technique exits through `techResult`" should cite TV round 17's `flushTally()`, which writes on route leave and replaces the bare tally resets. Then the two specs name one writer.
9. **Companion reward rows.** TV round 17 puts capped-over XP into a companion `reward` row. BADGES already excludes `reward` from `practiceResults`, `resultDays`, `streakDays` and the new `resultAreas` (R2). Add one line saying so, and that the companion row carries no `items` or `durationMs`, so P03 / P05 never count it.
10. **`levelTested` reads the 100-row history** (courseStart.ts:207). After 100 newer rows, Ear has no `drillStart` branch, so a finished Ear test falls out and Find my level is offered again. HEAD does the same, so this is not a badge blocker. Flag it to TV next to R2's aggregate, for example a rebuilt `testsDone[course]`.
11. **Cross-spec pins.** They are consistent in content:
    - TV v17 pins BADGES v6. v7's only new surface is `challengeMonth` / `chalOwn`, which TV does not own, plus the R1 field-class flag;
    - PM v6 §3A.8 still holds v4's A-PM-3 (`onTestEnd({takes, clean})` from `onDone` and the header back, `practiceDays`, old fixture names). §9's precondition covers this, so the build is blocked until PM v7 copies it;
    - DA v10 pins BADGES v4, and its "Measured take" is compatible. Its `practiceDays` is the days-per-week setting, as v7's header says.
12. **Server streak.** `toneturn_streak` still counts test, log and XP-only rows. B6's "server streak unchanged" needs TV's SQL twin change in phase 0. That is already in TV, and this note only confirms the live function is unchanged.

---

## 3. Checklist answers

**1. A-PM-3 steps 0–9: a test counted as practice, or practice counted twice.**
- Row side (0, 0b, 5, 6, 8b): clean.
- Take side (1–4):
  - clean, except the App `onTake` wrapper's assignment, checkpoint and taste credits (m4);
  - test takes add no XP, so nothing goes into `openTakeXp`, and the test row has `xp` 0.
- No double counting: `techResult` has `items: []`, game rows have no `items`, and the `chal` mirror counts only local events.

**2. `challengeMonth`.**
- It unifies the three readers by construction.
- The mirror is double-count free (m3: count the deduped events).
- It is not correct as specified: the local part is invisible until a pull (R1), and the row part is capped at 100 rows (R2).

**3. `onTestEnd` on unmount.** Correct for every in-app exit, the Drills remount and Skip. There is no StrictMode on HEAD, and it would be harmless if added. Reload and close write nothing, which D19 accepts. The build details are in m5.

**4. Card evidence.**
- Nothing pulled or merged enters `badgeEvidence`.
- Every merge path is `'sync'`, and an evaluation with any merge since the last one is `'sync'`.
- `day:<d>` is appended only by the local write that first puts today into `streakDays`.
- So a merge never makes a card.
- The opposite defect: no fact-based badge can ever card (R1).

**5. `toneturn_badge_facts` and B1–B14.**
- The table design (select-only RLS, prefix map, exact colon-less keys, cap with updates allowed, bounds, cutoff, fresh-start delete) holds.
- The cache class must become `'merge'` with local writes (R1).
- The guards hold, except B3 against F20 / F21 (m7).

**6. Pacing.** The run reproduces §7.3 exactly. Every tier is reachable by supply. R1 and R2 make P05 slower, not unreachable, and their fixes restore HEAD's supply.

**7. Consistency.** TV v17, PM v6 and DA v10 have no content conflict with v7 beyond the R1 field-class flag, the R2 aggregates and PM's pending recopy (m11).

**8. Round 6.**

| Item | Status |
|---|---|
| R1 step 10 | Dropped by decision (D19); no residue in the text |
| R2 P05 vs card | One function and all five writers: fixed. The new sources break the card in two other ways (R1, R2 here) |
| R3 `testRun` lock | Dropped by decision |
| §2 cross-spec | TV v17 aligned; PM recopy pending (precondition); DA pins only |
| m1 three local inputs | Fixed (§1.1, B10) |
| m2 evidence ids | Fixed (`row:` for P03 / P04, `fact:` / `row:` for P05, the `'sync'` rule). The P05 `fact:` id cannot match yet (R1) |
| m3, m4, m5, m14 | Moot (step 10 gone) |
| m6 `techOf` | Fixed |
| m7 `badge_facts` details | Fixed |
| m8 fresh-start streak days | Stated |
| m9 `complete` | Stated |
| m10 bounds | Fixed |
| m11 paging residue | Stated, but the built form is offset (m2 here) |
| m12 stale text | Fixed, apart from the header line (m1 here) |
| m13 settings re-score | Stated |
| m15 pacing | Holds |

**Owner examples.** All six are still covered:
- persistence: P02, P03, P01, F21;
- a topic: C03, C01;
- a tempo rise: T02, T03;
- a new skill: L01;
- first hands together: F04;
- first contrary motion: F05.

## 4. To be clean

- **R1.** Local writers update `progress.badgeFacts` by the prefix rule inside their section. The pull merges and never replaces (TV field class `'merge'`). `challengeMonth` takes max(cache, `chalOwn`) for its own key. Add the three fixtures.
- **R2.** Add a rebuilt `resultAreas` per month and area for `challengeMonth`, and a rebuilt first row per course for F01 (or drop that branch). Restate `streakDays`' row source. Add the two fixtures.
- The minor notes can ride along.

**Verdict: NOT CLEAN.**
