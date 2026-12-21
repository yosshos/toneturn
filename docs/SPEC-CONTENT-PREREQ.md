# SPEC-CONTENT-PREREQ v0.2 (2026-12-21): one "learned" engine for content prerequisites, the improvisation level test, and faster key coverage for reading and by ear

Doc status: draft — v0.2: owner decisions A, B, C of 2026-12-21, all approved; this spec turns them into a build; v0.2 closes red-team round 1, §13; piano first (2026-12-21)

## תקציר בעברית

**ההחלטות (2026-12-21, כולן אושרו):**
- **א. מנוע "נלמד" אחד** לכל תנאי קדם של תוכן: כללי אלתור, ליקים, תנאי הקדם של השמיעה (EAR_PREREQ) ותנאי ההרמוניה של הליווי. סדר המקורות: רמה ממוקמת (מבחן רמה: כל מה שברמה הממוקמת ומתחתיה נחשב ידוע) ← ראיה מאימון (טייק נקי) ← טייק שעמד בכלל (הטייק עצמו הוא הבדיקה, אין בדיקה מוקדמת). לא חוסמים נגן מתקדם; חוסמים רק פער ברור. מה שנעול אומר למה ("נפתח ברמה 6") ומציע "מבחן רמה באלתור". ליקים מהספרייה מוצגים עם "ללמוד את הליק (כדקה)", לא באפור; ליק נכנס לבחירה אחרי טייק נקי אחד או בדיקה קצרה.
- **ב. מבחן רמה באלתור** על מנוע החיפוש הקיים (כמו ניחוש מספר). כל בדיקה היא שלב אלתור פשוט עם כלל אחד של אותה רמה; טמפו עולה רק כדי להכריע מקרה גבולי. מיקום ב-Lines פותח את הכללים עד אותה רמה; מיקום ב-Vocabulary פותח ליקים מהספרייה עד אותה רמה (זמינים, לא "שלי").
- **ג. קריאה ונגינה משמיעה:** כל הסולמות נשארים מכוסים, אבל מהר יותר. בדיקות סולם קצרות (2–4 תיבות) בהרבה סולמות בכל סשן מוכיחות שליטה בסולם; קטעים באורך מלא (האורך הוא חלק מהרמה, לא מקצרים) בסולמות מדגם מוכיחים את מיומנות הרמה. כלל המעבר עצמו קפוא. סולם שנכשל שוב ושוב נכנס לאימון גם אם המדגם עבר. שמיעה מלודית והרמונית יכולות לחלוק סשן.
- **קר:** הטייק הראשון של כל סולם בסשן נחשב קר לאותו סולם (כבר היום: "קר" נמדד לכל פריט, כלומר לכל סולם). הנימוק והכיול ב-§C.3.

**הסימולציה (פונקציות אמיתיות, 50 לומדים לכל פרופיל):**

| מה | היום | חדש |
|---|---|---|
| קריאה L4→L5 (9 סולמות), לומד טוב (p=0.85), סשנים חציון (p90) | 21 (25) | 7 (11) |
| שמיעה הרמונית (10 סולמות) | 24 (28) | 8 (11) |
| שמיעה מלודית (18 סולמות) | 38 (39) | 12 (14) |
| לומד רשלני p=0.3 מגיע למוכנות | אף פעם | אף פעם |
| מבחן אלתור: נגן ג'אז אמיתי ברמה 7 | — | ממוקם 7 (חציון), 4–6 טייקים, 42 מתוך 43 כללים פתוחים (אחד מסתיים ברמה 5) |
| מבחן אלתור: רשלני p=0.3 (באמת רמה 2) ממוקם 3+ מעל | — | 14% |

## 0. The rule in one paragraph

One predicate, `known(ref, learner)`, answers "may this learner use this content now?" for every content prerequisite in the app: an improvisation rule card, a lick in the picker, a by-ear step's prerequisite (EAR_PREREQ), and a Comping or Solo step's Harmony prerequisite (`needs`). It reads three sources in order: the **placed level** of the content's sub-area (a level test or placement: everything at or below it is known), then **practice evidence** (the sub-area's practice level, or a clean take of the thing itself), then **the take that met it** (for a rule: the take is the check; nothing is checked before the learner picks it). It closes only a clear gap: content above the learner's known level in its sub-area. A closed thing always says why and offers the improvisation level test (B), which is the existing adaptive bisection engine over the `lines` and `vocabulary` units. Separately (C), reading and by-ear key coverage moves from "a full-length pass in every key" to "a short key probe item passed in every key + the full-length level item passed in sampled keys", under the frozen pass rule.

## 1. Today (verified 2026-12-21)

| Concern | Where | What it does | Problem |
|---|---|---|---|
| Rule cards open | `variationAxes.ts:273-285` `constraintsFor`: `g.level < c.from` | by the stage's content level | a placed L7 player on a low stage sees only low rules; no "why" for closed ones |
| Texture rules | `variationAxes.ts:278` `acquired`; `Drills.tsx:2858` and `coach.ts:2112` call `varyAcquired` (`variation.ts:547`) | 2 clean this session, or a clean take on an earlier **local day** | counts days (breaks the sessions-not-days rule); ignores placement |
| Lick pool | `vocab.ts:61-80` `playedLicks` / `lickPool` | any take at all (`takes > 0`) | a sloppy single take enters; library licks not yet played are invisible in the picker |
| By-ear prerequisites | `freshSlot.ts:104-148` `EAR_PREREQ`, `condMet` | `@scale` acquired, Harmony step passed, by-ear step played clean | placement never counts: a placed L6 player cannot reach k-ear-10 without playing voicings-3 |
| Harmony prerequisites | `needs.ts` `needPassed`, `closedBy`; `offer/graph.ts:301-312` `edgeMet` 'needs' | a clean take or the level closing | placement never counts: the jazz pro's Comping steps are closed until he plays the shells step |
| Improv in the level test | `testUnits.ts` `pianoUnits`; `subAreas.ts:147-148, 422-423` | `lines` and `vocabulary` are O units of the jazz track, default anchors over their families | no improvisation-only entry (instrument tests are whole-course only, ADAPTIVE §2.3); rule cards never probed |
| Stage tiers | `stageLadder.ts:260` `STAGE_PLACEMENT` (3 entries) | the other 60 stages take the index placement | **verified, no bug:** all 63 stages' `contentTier` equals their declared `level` (sim, §7). The in-scope fix is a pin test so an append can never drift |
| Reading / by-ear ready | `keyState.ts:357-380` `keyGatedReady`, `keyCoverage`; `progressView.ts:861-907` `readingRow` | a full-length stage-c pass (frozen `itemPass`) in **every** key of K(L) | about 21 sessions L4→L5 reading, 24–38 by ear (sim §7); the round samples 2–3 keys (`keyState.ts:454` `roundKeys`) |
| Cold | `measureSession.ts:1-4`, `ladder.ts:134` `coldTake` | per item: the first take of the item in a session ≥ `COLD_GAP_H` after its own last take | a reading / by-ear item is step × key, so cold is already per key |

## A. One "learned" engine

### A.1 The predicate

New file `src/engine/known.ts` (pure, no UI). It replaces every local check listed in §9.

```ts
export type ContentRef =
  | { kind: 'rule'; id: ConId }                  // a CONSTRAINTS row: sub-area 'lines', level c.from
  | { kind: 'lick'; id: string }                 // a library lick, a line lick (`ln-*`, via its source step item in any key) or an
                                                 // approach cell (via its k-keylick items): sub-area 'vocabulary', level lickTierOf(id); own licks: always known
  | { kind: 'step'; id: string; key?: number }   // a drill step: its STEP_SUB sub-area, level contentTier(id)
  | { kind: 'scale'; root: number; minor: boolean }; // '@scale' of EAR_PREREQ: sub-area 'scales'
export type KnownBy = 'placed' | 'practice' | 'take' | 'own';
export interface Known {
  known: boolean;
  by?: KnownBy;
  /** Closed only: the level of its sub-area at which it opens, and the scope of the level test that can open it. */
  opensAt?: number;
  test?: Scope;            // levelTest/types.ts Scope: { kind: 'area', areas: ['improv'] } for rules and licks
}
export function known(ref: ContentRef, l: KnownLearner): Known;
```

`KnownLearner` is built once per items snapshot (like `closedSteps`) from: the sub-area levels (`placedTier` from the axis store and the level-test result, `practice` level from the same store as `TestCtx.practice`), the items (clean takes), and the learner's own lick book.

**A lick's level.** `Lick.level` (1–5, `licks.ts:55`) is the lick book's own scale, never compared with a sub-area level. `lickTierOf(id)` = the `contentTier` of the lick's `k-keylick` step when it has one (the reader `keyIndex.ts:620` already uses), else `LICK_LEVEL_TIER[lick.level]`, a five-row data table filled in the build from the vocabulary stages that first use licks of that level (each row with its stage as the reason; a sweep pins it).

**Sources, in order (first that holds wins, its name goes in `by`):**

1. **placed**: the placed level of the ref's sub-area ≥ the ref's level. For `scale`: the `scales` sub-area's placed level L with **the call's own key** in `keySet('scales', L, form)` (per key, never "any key": a placed melodic-L5 player opens k-ear-31 only in keys whose scale is known). Everything at or below the placed level counts as known (owner A). `known` reads the sub-area's **latest** level-test result, not the stored max (`progressSources.ts:198` keeps `placedTier` as a max merge for the level display; `known` reads the test result record itself). A new, lower result is an explicit learner event, so content it closes again is no flicker. Retakes follow the existing re-test rules (SPEC-LEVEL-TEST v2 re-tests, ADAPTIVE §5.4); a retake can never keep the better of two results for content. A placement older than `KNOWN_FRESH_DAYS` (28, `run.ts:39`) still counts: forgetting is handled by practice and the re-test flag, never by a clock.
2. **practice**: (a) the sub-area's practice level ≥ the ref's level, or (b) the thing itself played clean: a rule card met on a take (its `:con-<id>` variation item has a clean take), a lick with one clean take or the quick check (A.3), a step with a clean take or its level closed (today's `needPassed`), a scale acquired (today's `acquired`: 2 clean working takes, or passed).
3. **take**: for a rule only. An open-by-level rule is never pre-checked; the take that uses it is graded by its card (`stageMeasure`), and a met take becomes source 2(b) for next time.
4. **own**: the learner's own licks (Encore's Send, Vocabulary's own) are known at once and recognised in playing (IMPROV-FOLD §14.6, unchanged).

**Closed = a clear gap only**: the ref's level is above `max(placed, practice level)` of its sub-area. Nothing else closes content: no missing scale exercise, no missing shells take, no missing lick, when the level says the learner is there.

### A.2 Where each consumer reads it

| Consumer | Today | New |
|---|---|---|
| Rule picker (`pickableRules`, the learner's choice) | `c.from ≤ stage level` | the same `constraintsFor` filter with ONE change: the `from` test reads `max(stage level, known level of lines)`; the `to` test (block-triads ends at L5), the Harris / colour-span / lick-pool / split / given-bars filters and `conInputOk` stay on the stage as today. A placed L7 player may pick L7 rules on any stage where they fit. Rules failing only the `from` test are listed closed (A.4) |
| Engine rotation (`constraintsFor` via `variationAxes.ts:447`, coach) | stage level | **unchanged** (combination load stays the stage's: SPEC-VARIATION-LOAD) |
| Texture rules' `acquired` on an improvisation stage (`k-istage` only) | `varyAcquired` (local days) | `acquiredOf(st, sessionClean, now, l)` reading the **plain stage item's own** `ItemState`: 2 clean this session, or a clean take in an **earlier session** (`sessionKeyOf(st)`, ≥ `COLD_GAP_H`), or the stage's level ≤ the placed / practice level of its sub-area |
| Coach variations of every other family (`coach.ts:2112-2113`, technique, guitar, bass) | `varyAcquired` + `stageG ? strict \|\| e.clean >= 1` | **rule kept** (play the plain item first: "never block reading the chart first" in reverse would arm axes on a never-played step); only its local-day test becomes the session test. The `e.clean >= 1` clause stays |
| "A lick every N bars" lick list, and every other `lickPool` / `vocabPool` reader (`dailyPlan.ts:392`, `drillWarm.ts:54`, `App.tsx:3060`, the key-session ladders via `keySessionLadder` at `App.tsx:5532` and `Drills.tsx:1085, 1190, 1282, 1697`, `KeyPage`) | `lickPool` (any take) | licks with `known` = practice / own, plus library licks with `known` = placed (shown "available", not "mine"); others at or below the known vocabulary level shown with "Learn this lick (~1 min)" |
| EAR_PREREQ `condMet` | acquired / passed / played clean | `known(...)` of each alternative (placed counts) |
| `needs` edges (`edgeMet` 'needs', `needPassed`, `closedBy`) | clean take or level closed | `known({kind:'step'})`: placed and practice level count too |

### A.3 Licks: the quick check

- A library lick at or below the known vocabulary level that is not yet practised shows **"Learn this lick (~1 min)"** (never greyed). The flow: hear it once, see it, then up to `QUICK_CHECK_TAKES` (2) takes in one key at the lick's start tempo through the one take path (`applyDrillTake`, item `lick:<id>:<instrument>:<key>`). One clean take = known (source 2b). A miss on both: "Not yet: 2 notes off in bar 2. Again later" (never a bare not-yet, the measured vs target line).
- A lick also becomes known after one clean practice take anywhere (Vocabulary, key session, Encore).
- This replaces "played at all" (stricter: a clean take, not any take) for every pool reader (A.2 row). A lick with takes but no clean take is not lost: it stays on its Vocabulary page as "in progress" and its own lick ladder keeps offering it; the key-session ladders and the daily plan read the known pool (sweep: `dailyPlan` lick counts before and after on the calibration accounts, listed in the build report). Line licks and approach cells are known by a clean take of their source items (the readers `playedLicks` uses today, with `clean` instead of `takes > 0`). The lick's own status ("closed" in a key, `closedKeys`) is unchanged.
- Placement: a placed vocabulary level opens library licks up to it as **available** (usable in the picker, counted when played: `findUses`), not "mine": "mine" stays the learner's book (`book.mine`).

### A.4 The closed line and the test offer

- The rule picker sheet lists the open rules (today) and, under them, one closed group: **"Opens at level N"** for the next closed level only, with its rule names (at most two, then "and N more", `stepNames` style), and one button **"Improvisation level test"**. Further levels: one line "More at higher levels". One screen, no scroll (the sheet keeps today's height).
- The test button shows **only where the improvisation test can run**: the learner has the jazz track (`lines` and `vocabulary` are O units of the jazz track, `subAreas.ts:422-423`; `testUnits.ts` emits them only then). Without it the closed line shows the level only. A closed lick shows the same line. A closed by-ear step or Comping step shows its "opens at level N" line and the **existing whole-course** "Level test" entry; no new area scope is added for By ear, Harmony or Comping in this spec. `known(...).test` is set only for refs in the improv area.
- Lists of names use `stepNames` (each name keeps its own isolate; no isolate holds the list). "Rules met" and the key grid get legends (symbol-legend rule).
- **Mockup first** (`docs/mock-content-prereq.html`): the closed group in the picker, the lick's "Learn this lick" card and the quick-check take. Nothing is built before the owner approves it.

Copy (EN / HE; numbers outside isolates, area names in their own `<bdi>`):

| Key | EN | HE |
|---|---|---|
| closed.level | Opens at level {n} | נפתח ברמה {n} |
| closed.more | More at higher levels | עוד ברמות גבוהות יותר |
| closed.test | Improvisation level test | מבחן רמה באלתור |
| lick.learn | Learn this lick (~1 min) | ללמוד את הליק (כדקה) |
| lick.available | From your level test | ממבחן הרמה |
| known.placed (teacher view) | Known from the level test | ידוע ממבחן הרמה |

## B. The improvisation level test

### B.1 Scope and entry

- The existing engine (`levelTest/run.ts`, `game.ts`, `probe.ts`) with `scope = { kind: 'area', areas: ['improv'] }` on the piano, **jazz track only** (the `lines` and `vocabulary` units exist only there; a classical-only learner is never offered it). ADAPTIVE §2.3 already defines the area scope; instruments get their first area entry here.
- Entries: the closed line (A.4), the Drills › Improvisation hub row "Find my improvisation level", and the course-start offer for a learner who picked the jazz track. Hierarchy (ADAPTIVE §2.2) unchanged: `lines` before `vocabulary`; a prerequisite unit outside the scope with no level is tested first only when an edge requires it (none today: k-istage has no `needs` rows).
- Start (ADAPTIVE §4.1, unchanged): the known level when fresh, one below when stale, else the self level, else 0. The bracket then moves up by growing jumps and bisects (the owner's "guess a number").

### B.2 The probe: a plain stage plus one rule of that level

- The probe at level L of `lines` is the **plain stage** at L (`plainStageDrill`, the least practised stage of L, `pickStep`) under **one rule card whose `from` = L** that the probe can score: its `min` (variationAxes `Constraint.min`) is absent or reachable in one probe take (`min ≤ PROBE_RULE_MIN_MAX`, 4, **guess**; `reg-top`, `reg-low`, `pool-ct`, `pool-37`, `lh-line` and the hands rules at 8 are never the probe's rule), and it passes the stage's own filters (`constraintsFor`) and `conInputOk`; least practised first (`rankAxes`); at a level with none, the highest `from` < L not asked in this test, else no rule. One take, several measures (ADAPTIVE §3.4).
- The stage's grade decides the bracket (frozen stage pass, `stageMeasure`). The rule card's measure is logged as source 3 evidence. **Until the shadow review (2027-01-08), the rule's measure never moves the bracket** (variationAxes.ts header: "in shadow … the constraint never changes a verdict"); the result screen shows "Rules met: 4 of 5", counting only **scored** rules (an unscored card is neither met nor missed, and never logged as source 2b); with none met the line is omitted (no zero).
- The stage take's verdict maps to the game's `Outcome` through the adapter the whole-course test already uses for `lines` probes (`levelTestWrite.ts` / the test runner in `Drills.tsx`; the build verifies and reuses it, never a second mapping). After the review, if the owner lifts the shadow, the probe is clean only when both pass (one constant, `TEST_RULE_GATES = false`).
- **Borderline (owner B):** the confirmation (ADAPTIVE §4.2 item 6) re-asks the same stage and the same rule **one tempo step up** (the stage's own ladder step, `tempo` band of the stage) instead of another anchor. Rising tempo is used only here.
- `vocabulary`: the probe is the vocabulary stage at L; its lick duty uses the library licks at or below L (the test may use licks not yet practised: a probe is a take, not a pick).

### B.3 What the result opens

- Placed `lines` = L: rules with `from ≤ L` are known (`by: 'placed'`) and pickable wherever the stage's filters allow (A.2: at L7, 42 of the 43 cards, `block-triads` ends at L5), and stages up to L are offered by the gates as any placement does.
- Placed `vocabulary` = L: library licks with `lickTierOf(id) ≤ L` are available in the picker (A.3).
- The texture rules' `acquired` holds for stages at or below L (A.2).
- Mic: the stage takes are graded as today (MIDI and mic where the unit is not `micBlind`); dynamics and time-feel rules need MIDI (`conInputOk`) and are never chosen as the probe's rule on a mic take.

### B.4 STAGE_PLACEMENT

Verified (sim §7): every stage's `contentTier` equals its declared `level`, so the level test and the gates read the right tier. Fix in scope: a pin in `tests/improvStages.test.ts` ("every stage: `contentTier(stageStepId(i)) === STAGES[i].level` and `STEP_SUB[stageStepId(i)] === STAGES[i].sub`"), so an appended stage that shifts the index placement fails a test instead of drifting silently. No data change.

## C. Reading and by-ear keys: short key probes + full-length level items

### C.1 Two evidence units, one frozen pass rule

| Unit | Item id | Content | Proves | Pass |
|---|---|---|---|---|
| **Key probe** | kind slot `kp`: `<family>:kp:<key>:<hands>` (the item grammar `family:kind:key:hands:option`, `exerciseGroup.ts:17-35`); its own `READ_LEVEL` row per level and its own record prefix `<PREFIX>kp:`; one per key of K(L), per sub-area | 2–4 bars (`KEY_PROBE_BARS`), fresh every take, the level's features at the low end of its length band; by ear: a 2–4-bar call | key fluency: key signature, keyboard geography, the key's tonal map | the frozen `itemPass`, **normal path only** (`PassRules { margin: false, retain: false }`): a 2-bar take is far easier to play at 1.2× and a retained sibling would cover a whole fingering group in one sitting, so the one-session paths are off for probes (sim §7: no slower than with them) |
| **Level item** | key slot `kf`: `<family>:<kind>:kf:<hands>`; its pass record is written with `key: null` and `keyFree: true` at the `freshItemEvidence` home (`progressView.ts:825-847`, which today always writes the drill's key) | full length (the level's length, never shortened), fresh every take, **in a sampled key** | the level skill (length, density, rhythm, hands) | the frozen `itemPass` |

- **Ready**: every key of K_R(L) / K_E(L) covered by a key-probe pass at level ≥ L (`keyCoverage` reads only `kp:` records for fresh sub-areas), **and** the level item passed at L (an explicit check added to `keyGatedReady` for fresh sub-areas), **and** the axis rank as today. **Probe passes never feed the rank:** they are excluded from `axisRankStageA`'s exercises and passes and from `readyAtOf`; the rank and `readyAt` read the level items (and the pool) only. The promotion round is unchanged: 2–3 keys (`roundKeys`), one fresh full-length take each, cold.
- The sampled key of a level-item take: the stalest key of K(L), keys new at this level first (`KEY_NEW_FIRST`), never the key of the previous take. Each take's key is logged on the take only; the record has `key: null`, so `recsOf` / `keyLastAt` / `roundKeys` and the retention groups (`exerciseOf`, `fingeringGroupOf`) never see it (tests 8a–8c).
- A key-probe take outside K(L) banks as an extra key (as today).

### C.2 A key the learner keeps failing

A key whose last `RECORD_WINDOW` (6) checks of either unit in that key (probes, or level-item takes in that key) have a clean share under `RECORD_SHARE` (2/3) after at least `RECORD_MIN` (3) of them is a **weak key**: the selector puts it first among probe keys and as the next sampled key, even when its probe passed and even when the level item passed. It never blocks ready by itself (the round still samples it with the staleness weight). Reused frozen constants, no new numbers.

### C.3 Is the first take of each key in a session cold for that key? Yes.

- **Today:** cold is per item (`measureSession.ts:1-4`: "Cold = the first take of an exercise in a session, ≥ COLD_GAP_H after that exercise's last take"; `ladder.ts:134` `coldTake` reads the item's own `lastQual`). A reading or by-ear item is step × key, so the first take in E♭ is cold for E♭ even after a take in C five minutes earlier.
- **Kept, with the reason:** a key probe measures what is specific to the key (its signature, its black-key geography, its tonal map), and a take in another key does not rehearse that. The general reading skill does warm up across keys, and that is why the **level item is key-free**: its cold check is only its first take of the session, whatever the key.
- **Calibration (guess flag on the transfer):** neighbour keys (one accidental apart) may share part of the warm-up. Shadow check on the two calibration accounts and the first real users: the clean share of a key probe when it is the session's first reading take vs a later one. If the later ones are more than 10 points better (`COLD_TRANSFER_PP`, **guess**), only a probe among the session's first `n` reading takes counts as the key's check.
- Independent checks (`INDEP`: 8 h quiet, 20 h apart) are unchanged: two sessions in one day give one independent check, so practising twice a day does not halve the time.

### C.4 One session

- The selector (the one workout engine: reading slot / by-ear slot) plays: the weak keys and the due keys as **key probes**, up to `PROBE_KEYS_MAX` keys (9, **guess**: about 4–5 minutes at ~15 s a probe with its count-in), 1 probe per key (its cold check) and 3 (`PASS_TAKES`) in a key whose one-session path is open (retention from a passed sibling in its group, `exerciseGroup.ts`), then **the level item**: `LEVEL_TAKES_SESSION` (3, **guess**) full-length takes in sampled keys.
- Melody and harmony by ear may share a session: each keeps its own key set and items; one by-ear slot alternates the two, the weaker sub-area first.
- Length stays the level's: only the probe is short; the level item and the round are full length.

### C.5 Sessions to level, L4 → L5 (sim, §7)

| Sub-area (keys required at L5) | Learner | Today median (p90) | New median (p90) | New: ready in ≤ 10 sessions |
|---|---|---|---|---|
| Reading (9) | p = 0.85 | 21 (25) | 7 (11) | 88% |
| Reading | p = 0.7 | 26 (32) | 11 (16) | 36% |
| Harmony by ear (10) | p = 0.85 | 24 (28) | 8 (11) | 90% |
| Melody by ear (18) | p = 0.85 | 38 (39) | 12 (14) | 16% |
| any | p = 0.3 | never in 40 | never in 40 (reading: 1 of 50 at 39) | 0% |

- New column = probes on the normal path only (v0.2). The numbers are **for ordering, not promises**: an idealised schedule (§7). Target 6–10: met at the median for reading and harmony; melody by ear (18 keys) is at 12, because 18 keys at 9 a session touch each key every other session. The harness counts a session for an item only with 3 of its own takes (it does not model the app's practice stamps, `measureSession.ts` `SESSION_MIN_TAKES` via `r`), so the sim plays 3 probes per key; in the app 1 probe per key suffices and 18 keys fit one session (~5 min), which would bring melody to about reading's 7–8. Confirm on the calibration accounts (open question 3).
- The investigator's estimate for today (about 18 reading, 20–36 by ear) agrees with the sim's 21 and 24–38.

## 2. Module × area table

| Module | A: learned engine | B: improv level test | C: key probes |
|---|---|---|---|
| Key session (by key) | picker, licks, needs, EAR_PREREQ via `known` | entry from closed lines | the session key's probe + level item in the reading / by-ear slot |
| By topic | same | same | probes across keys (the topic run already meets many keys) |
| Daily workout (sub-area blocks) | same | course-start offer | reading / by-ear blocks run C.4 |
| Licks / Vocabulary | quick check, available vs mine | vocabulary unit | n/a (no reading key gate) |
| Encore | a clean Encore take makes a lick known | n/a | n/a |
| Piece coach | n/a (pieces have no content prerequisite) | n/a | a piece's first read stays key-free pool evidence (today) |
| Level test | placement is source 1 | the engine itself | reading / by-ear units probed as today (full length, fresh) |
| Promotion rounds | n/a | n/a | unchanged (2–3 keys, full length) |
| My song | n/a | n/a | n/a |
| Games | n/a (games never tick Path) | n/a | n/a |
| Improvise take (Drills › Improvisation, a tune's Improvise role) | picker A.2, closed line A.4 | entry | n/a |

**Courses:** piano (all of A, B, C). Ear course: A's EAR_PREREQ is the piano's by-ear steps; the Ear course's own skills have no content prerequisite and no key gate (n/a). Guitar, bass: the improvisation stage ladder and the sub-area key sets exist only on piano (`hasKeySets`), so B and C apply when their tables land (data only); A applies to their licks now (the lick pool is shared). Voice: n/a (no rule picker, no key gate). Drums: n/a (no keys, no licks in the pool).

**Inputs:** MIDI: everything. Mic: key probes and level items as today's reading / by-ear mic grading; rule cards needing velocity or time feel are never offered on a mic take (`conInputOk`). None: "not measured" as today, never a guessed level.

## 3. Learner journeys

- **Beginner, day 1:** no placement, nothing practised. Rule picker: the L0–L1 rules of the stage (5 cards: steps, chord-tone pool, three notes, one-note rhythm, a rest bar), below them "Opens at level 2: two rule names and 9 more" (11 cards open at L2) with the test button (a beginner can ignore it). Licks: "A lick every N bars" is off at L0–L1 by level (duty-lick from L5), so no lick line. Reading: the L0 key set (C, D minor), one probe each, no zero anywhere ("Keys: C ✓" appears only after a pass; before that the bar shows the two keys to play, with the legend).
- **Jazz pro, day 1 (must reach rule-based improvisation in one test):** opens Improvisation (jazz track), sees L0 stages and the closed line, taps "Improvisation level test". Sim: start at self level 5 → median 4 takes (p90 5), placed L7 (exact 60%, ±1 96%); with no self level, 6 takes (p90 7), ±1 82%. Result: `lines` L7 → all rules with `from ≤ 7` known (42 of the 43 cards are pickable where the stage allows; `block-triads` ends at L5), texture rules acquired on stages ≤ L7, stages up to L7 offered; `vocabulary` placed → library licks up to it available with "Learn this lick" for the rest. Harmony prerequisites of Comping (shells) are met by his Harmony placement when he takes the whole-course test; without it, the closed Comping steps show the Harmony test button, never a wall.
- **Returner after 2 weeks:** placement and practice levels unchanged (fresh, < 28 days); keys "fading" per FSRS as today; the selector puts due keys first as probes. **After 3 months:** the known level is stale: the test starts one level below (ADAPTIVE §4.1); content stays open (placement never closes content); the warm-up engine (SPEC-WARMUP) and the weak-key rule bring back what slipped.
- **Teacher view:** each rule / lick / step shows its source ("from the level test", "practised") and the key grid shows probe passes and weak keys (C.2); no new screen.
- **Offline, reload, device switch:** `known` is derived on read from synced items and the axis store (no new stored state); the level test is resumable after any unit (ADAPTIVE §5.4); the quick check is one take in the one take path (a reload replays the salted call, AUDIT-BY-EAR G1).

## 4. Spec-check checklist (answered)

**Step 0 (resolution gate).** `churn.py 7`: "diminishing returns likely". The three numbers:
- C: learner delta about 14 sessions reading and 17–27 sessions by ear at L4→L5 (≈ 2–4 weeks of daily practice); cost ≈ 12–16 agent-hours, test files ≈ 8 (keyState, sightReadingLadder, freshItemPass, freshRound, readingRow, progressSweep, areaTierSweep, keySession2.sim); safety net: the promotion round (full length, 2–3 keys, cold) stays. The evidence is the owner's decision plus sims, not real data: built because the owner decided; the two guesses are flagged with a calibration plan.
- A: delta: a placed player's content opens on day 1 instead of after N clean takes; cost ≈ 6–8 h; safety net: the take itself (a rule or lick not really known fails its own measure and credits nothing).
- B: delta: one 10–15-minute test instead of climbing L0→L7 stage by stage; cost ≈ 6–8 h (the engine exists); safety net: practice ≥ 2 levels from placement flags a re-test (ADAPTIVE §5.4).

1. **Evidence unit and clean:** A: a clean take (the item's own verdict) or the quick check's clean take. B: the stage grade per probe (frozen stage pass); the rule logged. C: the key-probe item and the key-free level item, each graded by the one grader, clean = today's clean.
2. **Pass rule:** frozen `itemPass` (sessions ≥ `COLD_GAP_H`, never days) for both C units; A's acquired moves from local days to sessions (fixes a sessions-not-days violation).
3. **Memory vs skill:** fresh content every take (salted, AUDIT-BY-EAR G1) for probes and level items; level test probes the least practised step (sim: a memoriser's drilled step probed 0 of 50 times); a lick is memorisable by nature and that is its point (known = can play it).
4. **One engine:** `itemPass` → `creditOf` → `axisRankStageA` → `promote()` unchanged; the key gate stays `keyGatedReady`; no second scorer.
5. **Ready → round → level:** C.1; retry wait and decay unchanged (SPEC-PROMOTION-ROUND).
6. **Challenge keeps rising:** the level item is always at the level's full length; probes move with K(L) as the level rises.
7. **Courses:** §2.
8. **Modules:** §2 table.
9. **Inputs:** §2.
10–14. **Journeys:** §3.
15. **Gaming:** probe farming: probes pass only by the normal 2-session path (margin and retention off), one cold check per key per session, independent checks 20 h apart; probe passes never feed the rank; retaking the level test never keeps the better result for content (A.1); a sloppy p = 0.3 reader never gets ready in 40 sessions (sim); lucky placement: p = 0.3 over-placed by 3+ levels in 14% (gate ≤ 40%); short probes cannot replace length (the level item and the round are full length); quick-check luck on a lick: p = 0.3 enters 58% (A sim) but it is access, not credit (the lick's uses and status are measured on their own).
16. **Wrongly held back:** placement opens content; texture `acquired` by placement; Harmony `needs` by placement; a mic learner never gets a velocity rule as a probe.
17. **Constants:** §5.
18–19a. **Display:** A.4 needs a mockup, then ≥ 1 Hebrew + 1 English screenshot at 390 px (320 for the picker sheet), long rule names ("Dyads in mixed intervals", "Lick every 4 bars"), longest lick names, 18-key grids; nothing breaks mid-word.
20. **No two layers:** §9.
21. **Amendments:** §8; SPECS-INDEX row added.
22. **Owner principles:** heart-of-the-app (never hold back an advanced player), sessions-not-days, pass-rule-freeze, all-12-keys (coverage kept), never-bare-not-yet (the quick check's miss line), no discouraging zeros, unified engines, exercise fits one screen, level-test rules (one take per step, miss moves on).

## 5. Constants

| Constant | Value | Reason |
|---|---|---|
| `KNOWN_FRESH_DAYS` | 28 | existing (ADAPTIVE §4.1); used only to start the test, never to close content |
| `QUICK_CHECK_TAKES` | 2 | **guess**: one retry for a slip; access only. Calibrate: share of quick-check passers whose next lick take is clean (target ≥ 70%) |
| `KEY_PROBE_BARS` | 2–4 | owner 2026-12-21 |
| `PROBE_KEYS_MAX` | 9 | **guess**: ~4–5 min of probes at ~15 s; calibrate on the calibration accounts' probe durations |
| `LEVEL_TAKES_SESSION` | 3 | **guess** (= `PASS_TAKES`, so one-session paths can fire); calibrate with the sim + accounts |
| `KEY_NEW_FIRST` | true | the keys new at a level are the ones least shown by earlier levels |
| `COLD_TRANSFER_PP` | 10 | **guess**; C.3 calibration |
| `TEST_RULE_GATES` | false | the constraint shadow (until the 2027-01-08 review) |
| `PROBE_RULE_MIN_MAX` | 4 | **guess**: a probe take of one chorus reliably holds 4 items of a card; calibrate on the shadow log (share of probe rules left unscored, target < 10%) |
| `LICK_LEVEL_TIER` | 5 rows | **data, blocks step 1's lick part**: filled by a content agent from the vocabulary stages that first use each lick level, each row with its stage as the reason, pinned by a sweep; until it exists, placement opens no library lick (licks still open by a clean take or the quick check) |
| Weak key | `RECORD_WINDOW` 6, `RECORD_SHARE` 2/3, `RECORD_MIN` 3 | frozen pass constants reused |

Tests reference the constants, never their values.

## 6. Risks I checked and how the spec closes them

- **A placed level is wrong (too high):** content opens, but every take is still graded; practice ≥ 2 levels below the placement flags a re-test (ADAPTIVE §5.4). Content never closes again after it opened (no flicker); the gates' levels follow the measured level.
- **Key-free level item vs the key gate:** key-free records already cover no key (`keyState.ts` `counts`: `p.key !== null`), so the item cannot fill the key bar; only probes do.
- **Probes are easier than the level:** the probe is only the key's evidence; the level's difficulty is carried by the level item and the round (both full length).
- **Rule cards in shadow:** the test never moves a level on a rule's measure until the review (B.2).

## 7. Simulation (spec-check §2), real functions

Scratch test `tests/contentPrereq.tmp.test.ts` (not committed), 50 learners a profile, one process, ~35 s. Functions: `levelTest/game.ts` (`newGame`, `nextMove`, `recordOutcome`), `levelTest/probe.ts` `pickStep`, `practice/keyState.ts` `requiredKeys`, the app's `itemPass` through the harness's LIVE tracker (`measure/sim/itemPass.ts` `ItemPassTracker`), `exerciseGroup.ts` `fingeringGroupOf` (retention groups), `CONSTRAINTS`, `STAGES` + `contentTier`, `vocab.ts` `lickPool`.

**B, improvisation level test (`lines`, L0–L8):**

| Profile | Median placed | Exact | ±1 | ≥ truth + 3 | Takes median (p90) | Cards with `from` ≤ placed (median; before `to` and the stage filters) |
|---|---|---|---|---|---|---|
| Beginner (true L1, start 0) | 1 | 66% | 94% | 0% | 4 (5) | 5 |
| Jazz pro (true L7, self level 5) | 7 | 60% | 96% | 0% | 4 (5) | 43 |
| Jazz pro (true L7, no self level) | 7 | 44% | 82% | 0% | 6 (7) | 43 |
| Returner (was L5, now L4, start L4) | 4 | 76% | 100% | 0% | 3 (4) | 33 |
| Lucky-sloppy p = 0.3 (true L2) | 2 | 56% | 74% | 14% | 3 (6) | 16 |
| Lucky-sloppy p = 0.5 (true L2) | 3 | 36% | 54% | 34% | 4 (6) | 23 |
| Lucky-sloppy p = 0.7 (true L2) | 8 | 10% | 18% | 74% | 4 (7) | 43 |

- Gate p = 0.3: over-placed in 14% (≤ 40% ✓). p = 0.7 above L2 plays like a strong player (clean 70% at every level), so its high placement is correct, not a hole. Memoriser: the drilled step was probed 0 of 50 times. Stage tiers: 63 stages, 0 whose content tier differs from the declared level.
- Outcome model (assumption): at or below the true level clean 0.85 / near 0.05 / almost 0.07 / miss 0.03; one above clean 0.2 / near 0.05 / almost 0.35; two or more above clean 0.03. The borderline confirmation is the same level a little harder (decision B's tempo step).

**A, lick entry:** today `lickPool` admits a lick after one take whatever its verdict (100% for p = 0). New quick check (1 clean in ≤ 2 takes): p = 0 → 0%, 0.3 → 58%, 0.5 → 84%, 0.7 → 92%, 0.9 → 100%. Access only (no credit), so the level gates do not apply; the false-negative cost (holding back a real player) is the one that matters, and p ≥ 0.7 enters in ≥ 92%.

**C, sessions to ready L4 → L5:** §C.5 (full table in the sim output: p = 0.5 reaches ready in 25–37 sessions new, 34–37+ today; p = 0.3 never in 40 sessions, both). Schedule assumptions (idealised; for ordering only): one session a day at 18:00; today 2 keys × 3 full takes a session (the by-key slot plus a topic run; the real round samples 2–3 keys and a topic run can touch more); new: every key up to 9 a session × 3 probes + 3 level-item takes in sampled keys; v0.2 column: probes with `margin` and `retain` off (`PassRules`), through the app's `itemPass`.

## 8. Amendments to other specs (when approved)

- **SPEC-LEVEL-TEST-ADAPTIVE §2.3:** instruments gain the area scope, first entry: the improvisation test (B.1). **§3.4 / §3.5:** a `lines` probe carries one rule card of its level (B.2); the rule's measure is logged, never moves the bracket while `TEST_RULE_GATES` is false. **§4.2 item 6:** for `lines` and `vocabulary`, the confirmation is the same stage and rule one tempo step up. **§6.5 What the test feeds:** placement feeds `known` (A.1 source 1).
- **SPEC-IMPROV-FOLD §2.1:** the picker opens rules up to `max(stage level, known lines level)`; the closed group and the test button (A.4); "A lick every N bars" lists known + available licks and "Learn this lick" (A.3) instead of "shown off, with the reason".
- **SPEC-LICKS-IN-IMPROV §1:** the pool = licks known by `known` (a clean take or the quick check, own licks), plus available (placed); "played at all" is withdrawn.
- **SPEC-SIGHT-READING-LADDER §3.4:** ready = key-probe items in every key of K_R(L) + the key-free level item + the axis rank (C.1); the "Cost of the coverage (flag, Q3)" paragraph and its alternative are replaced by C.5. **§3.1:** the item gains the key-probe kind. **§9.2:** the same for K_E and K_T.
- **AUDIT-BY-EAR §4.8, §4.9:** melodic and harmonic by ear use C (probes = 2–4-bar calls); the two may share a session (C.4).
- **SPEC-LH-FOUNDATIONS §7, §14.2:** a Harmony prerequisite is met also by the placed or practice level of its sub-area (`known`).
- **SPECS-INDEX:** row added (draft v0.1).

## 9. No two layers: what gets deleted (grep proof in the build report)

- `Drills.tsx:2858` `ruleOpts` (`varyAcquired` on the stage) → `acquiredOf` in `known.ts` (improvisation stages only).
- `vocab.ts` `playedLicks` and the "played at all" comment → `known`; `lickPool` / `vocabPool` read `known`. `grep -n "takes > 0" src/engine/vocab.ts` = 0.
- `freshSlot.ts` `condMet`'s own acquired / passed / playedClean branches → `known`. `EAR_PREREQ` data stays.
- `needs.ts` `needPassed` → `known({kind:'step'})`; `offer/graph.ts` `edgeMet` 'needs' branch calls the same. One rule, three readers.
- `Drills.tsx` `ruleOpts` local computation → one call to `known`'s learner.
- Fresh sub-areas' full-length per-key coverage path: the key gate reads probe items; the "Cost of the coverage" fallback in SIGHT-READING-LADDER §3.4 deleted.
- `drills/keyIndex.ts:1150` (`keyLearner.cleanTake`, the edge reader) and `keyIndex.ts:1366` (its own `met = cleanTake || levelDone`), and `Drills.tsx:4043` (`needLevel` → `needPassed`): repointed to `known`. `grep -rn "needPassed\|cleanTake?.(\`tech:" src` lists only `known.ts` and the graph's learner adapter.
- Reversed decisions, said aloud: `offer/graph.ts:298-303` "no edge is met by an area level (not built)" and SPEC-LH-FOUNDATIONS (owner 2026-12-18) "a clean take of the Harmony step opens it" become "a clean take, the level closing, **or the placed / practice level of its sub-area**" (owner decision A, 2026-12-21).
- `varyAcquired` is not deleted (coach variations keep its rule, A.2) but its local-day test becomes the session test; `grep -n "localDayOf" src/engine/drills/variation.ts` shows no use inside it.
- Nothing deleted in `STAGE_PLACEMENT` (verified correct); a pin test added.

## 10. Tests (acceptance)

1. `known`: placed > practice > take order; a placed L7 `lines` learner knows every rule with `from ≤ 7`; an L1 learner does not see an L7 rule as open; own licks, line licks and approach cells resolve; a lower retake closes again; a placed melodic-L5 learner opens `k-ear-31` only in keys whose scale is known.
2. Sessions, not days: `acquiredOf` true after a clean take 2 h earlier, false 1 h earlier; no `localDayOf` in `known.ts`.
3. Picker: a placed L7 player on an L2 stage may pick `alt-all`; the engine rotation on that stage never draws it.
4. Closed line: the next closed level and the test button on every closed surface; no scroll at 320 px.
5. Quick check: one clean in ≤ `QUICK_CHECK_TAKES` → known; a miss line names the measured vs target.
6. Level test: `lines` probe = plain stage + one rule with `from` = L; `TEST_RULE_GATES` false → a rule miss never moves the bracket; borderline confirmation = same rule, next tempo step.
7. Stage pin: every stage `contentTier === level`.
8. Key gate: (a) a `kf` record has `key: null` and is skipped by `recsOf` and `keyLastAt`; (b) `roundKeys` never draws from it; (c) `retentionFor` / `fingeringGroupOf` ignore it; (d) probe passes fill keys but never reach `axisRankStageA` or `readyAtOf`; (e) ready needs keys + the level item; (f) a probe never passes by margin or retention.
9. Weak key: a key with share < 2/3 over ≥ 3 checks is first in the probe order and the next sample, never a blocker.
10. Sim gates (the scratch sim turned into `tests/contentPrereqSim.test.ts`): p = 0.3 never ready in 40 sessions; reading p = 0.85 median ≤ 10; level test p = 0.3 over-placement ≤ 40%.
11. Engine sweep set (CLAUDE.md): practiceNoStall, keySession2.sim, ownTempoSweep, notYetAndZeroSweep, achievementSweep, areaTierSweep, progressSweep, measureSim.

## 11. Build order

0. `LICK_LEVEL_TIER` data (content agent, ≈ 1 h) — blocks only the placement-opens-licks part.
1. `known.ts` + consumers (A.1, A.2) + deletions; tests 1–3 (≈ 5 h).
2. Mockup A.4 / A.3 → owner → closed line, quick check (≈ 3 h after approval).
3. Improvisation test scope, probe with a rule, confirmation step, stage pin (B; ≈ 6 h).
4. Key probes + key-free level item + weak key + selector (C; ≈ 10–12 h), then the sim gate test.

## 12. Open questions for the owner (each with my default)

1. **The rule's result in the level test, before the 2027-01-08 shadow review.** Default: logged and shown ("Rules met: 4 of 5"), never moves the placement; after the review, one constant makes it count.
2. **The learner's own pick of rules on an easy stage.** Default: a placed L7 player may pick any rule up to L7 on any stage (his choice); the engine's own rotation keeps the stage's level, so the load stays right when he does not choose.
3. **Melody by ear has 18 keys at L5.** Default: up to 9 keys of probes a session (about 4–5 minutes), so about 11 sessions to L5 in the sim; if the calibration accounts show one probe per key is enough (the app's session stamps), all 18 a session, about 7.

## 13. Red-team round 1 (fresh-context agent, 2026-12-21): 4 blockers, 7 should, 4 minor, all closed

| # | Severity | Hole | Closed in |
|---|---|---|---|
| 1 | BLOCKER | `freshItemEvidence` always writes the drill's key, so a "key-free" item would fill a key | C.1: `kf` key slot, record `key: null` + `keyFree`, tests 8a–8c |
| 2 | BLOCKER | `<step>:kp:<key>` broke the item grammar; probes would feed the rank and `readyAt` | C.1: `kp` kind slot, own READ_LEVEL row and prefix; probes excluded from rank and `readyAtOf`; level item checked explicitly |
| 3 | BLOCKER | margin / retention would pass short probes in one sitting across a fingering group | C.1: probes on the normal path only; sim re-run (reading 7 (11), harmony 8 (11), melody 12 (14)) |
| 4 | BLOCKER | the improv test has no units for a classical-only learner; by-ear / Harmony buttons had no scope | B.1, A.4: jazz track only; other closed surfaces keep the whole-course test entry |
| 5 | SHOULD | "43 of 43" ignored `to` and the stage filters | A.2, B.3: one change to `constraintsFor` (the `from` test), 42 of 43 at L7 |
| 6 | SHOULD | placement-based `acquired` would arm coach axes on never-played technique steps | A.2: improvisation stages only; coach rule kept, days → sessions |
| 7 | SHOULD | line licks, approach cells and nine other pool readers were missed | A.1, A.2, A.3 |
| 8 | SHOULD | `keyIndex.ts:1150, 1366`, `Drills.tsx:4043` and the graph's "no area level" decision missed | §9 |
| 9 | SHOULD | placement is a max merge: a lucky test is permanent, retakes farm it | A.1: `known` reads the latest result; retakes never keep the better one |
| 10 | SHOULD | rule `min` leaves probe rules unscored; no outcome adapter named | B.2: `PROBE_RULE_MIN_MAX`, scored-only count, reuse the existing adapter |
| 11 | SHOULD | `LICK_LEVEL_TIER` undefined | §5, §11 step 0: data blocks the placement-opens-licks part |
| 12 | SHOULD | `@scale` by placement could open a by-ear call in a key whose scale is unknown | A.1: per call key; test 1 |
| 13–15 | MINOR | sim tagged idealised; stage pin adds the sub-area; `acquiredOf` reads the stage item's own state; `stepNames` for lists and legends | §7, B.4, A.2, A.4 |

