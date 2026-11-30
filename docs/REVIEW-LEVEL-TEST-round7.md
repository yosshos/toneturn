# Review round 7: SPEC-LEVEL-TEST v2.6 and SPEC-PLACEMENT v3.7 (2026-11-30)

Independent reviewer. Read: docs/SPEC-LEVEL-TEST.md (v2.6), docs/SPEC-PLACEMENT.md (v3.7),
docs/RELAY-LEVEL-TEST-TO-PM.md and the round 1–6 reviews.

Checked against:
- SPEC-PROGRESS-MODEL (PM:1011, :1016, :1862);
- SPEC-TEACHER-VIEW v32 (`f2ba6b37`). The working tree also holds an uncommitted **v32.1**, which changes A-LT-TV-3's
  carrier; it is cited where it matters;
- SPEC-SKILL-MAP §4.8 and SM:964;
- SPEC-HOLISTIC-2 §1.7a;
- SPEC-BADGES v13.3, SPEC-DAILY-ALLOCATION v16 and SPEC-SOCIAL v2.2 (no conflicting text: grep for `drillStart`,
  `pquick`, `placedBy`, `everTicked`);
- the code on HEAD (`redesign-v2`):
  - path.ts:985 (`sessionOf`), :1080–1128, :2004–2007;
  - progress.ts:789–872;
  - topicKit.ts:92–97;
  - voiceFit.ts:52–80;
  - Lesson.tsx:146–226;
  - resume.ts;
  - App.tsx:1351–1370, :1407–1410, :1957–1969, :2017–2019, :2544, :3383–3395, :3796–3797, :3808, :3883, :4139, :4735;
  - todayTech.ts:43–59, :116, :218, :247;
  - Drills.tsx:90–96, :476, :502, :505, :703, :811, :1114, :1186, :1246;
  - CoachTilt.tsx:34;
  - coach.ts:237–285;
  - levelTest.ts:761–767;
  - Path.tsx:204, :214;
  - Vocal.tsx:450;
  - topicsGaps.ts:40–70.

No scripts were written.

## Verdict: NOT CLEAN

There are no blockers. There are 2 major and 8 minor findings.

Every round-6 finding is fixed in the text. The two majors are:
- **The `step-<mode>-<stepId>-<ts36>` carrier puts colons into item and event ids.** `sessionOf` (path.ts:985) splits
  event ids on `:`, so every path-step session of every topic counts as one session. The repetition rule
  (`sessions ≥ 2`) then never passes from path practice alone. Round 6 said there was no such parser; that was wrong.
  TV v32.1 (working tree) has already changed the carrier, and LT and PL do not carry the change yet.
- **The `pquick` pass needs exactly 3 question items, but `fitLessonToRange` can drop sung questions.** A placed
  sight-singing step for a learner with a narrow range can then never pass a quick check, even with every answer
  right.

---

## Round-6 findings: status

| R6 | Status | Note |
|---|---|---|
| M1 | Fixed | `drillStartOf` / `hasStarts`. A grep of src for `drillStart` finds no direct reader outside §5.2's list (writers Drills.tsx:703 and Vocal.tsx:450, the type progress.ts:467, comments only). The gate trap is named. Small wording gaps remain (m1). |
| M2 | Fixed for `:mem` / `:timing` | The question-item filter matches `resultFromSession` (progress.ts:801, :820, :830). Topic question ids are `${topic}-${i}` (topicKit.ts:95), with no colon, so the suffix test is safe. A new gap is M2 below. |
| M3 | Fixed | LT §6.2, PL §9.5 steps 3–4, the relay and both fixtures agree. The rating rules read sub-skill evidence, and own answers serve only (a) and (b). |
| m1 | Fixed | `placedRecord` line 2 (`r.steps === 0 && isPrior(prev) && …` → `'keep'`); fixture extended. |
| m2 | Fixed for `areaFirstTier` | It is now computed (`lt-area-first-tier`). The arpeggios example survives in two other fixtures (m6). |
| m3 | Fixed | Both compaction rules are safe. I re-derived them: a later `max` with `next` ≥ dominates any fold through a `set` in between. The size claim is not shown (m4). |
| m4 | Fixed | `lower && v < cur` → `set`. |
| m5 | Fixed in the order | `practice → placed(pquick) → probe → quick → step`. The new slot key breaks two key parsers (m3). |
| m6 | Fixed | Scope limited to `stepSession`; one `placedBy` wording; TV claims reworded; the sums 48 and 62 are right. TV v32.1 now widens the scope (M1). |
| m7 | Fixed | The relay replaces PM:1862's clause (PM still holds the old text until the relay is applied). |
| m8 | Fixed | PL §9.3: `low` (the clamped `lo` rung) and `asked`. |

---

## Major

### M1. The step-session carrier puts `:` into every item and event id, and `sessionOf` collapses the sessions

- **Severity:** major. A topic step practised only through the path never gets its ✓ from the rating rules. HEAD
  gives one after 2 sessions.
- **Where:**
  - SPEC-LEVEL-TEST §6.2 (the carrier bullet, `stepOf`'s regex);
  - §14 A-LT-TV-3 (and its parity sample `step-pquick-topic:intervals-all:3-mi9xk2a1`);
  - fixtures `lt-step-session-id` and `pl-ear-own-answer-carrier`;
  - SPEC-PLACEMENT §9.5 step 2 (`step-pquick-<stepId>-<ts36>`);
  - path.ts:985, :1015, :1110.

**Problem.**
- Item ids are `` `${sessionId}:${q.id}` `` (progress.ts:801). Rating events take the item id unchanged
  (progress.ts:872).
- `subEvidence` counts sessions with `sessionOf = (id) => id.startsWith('g:') ? … : id.split(':')[0]` (path.ts:985,
  :1015).
- On HEAD session ids are `<ts36>-<rand>`, with no colon. Under the carrier, every event of
  `step-step-topic:intervals:2-mi9xk2a1` maps to the session `step-step-topic`. That is the same key for **every**
  step session of every topic. So the sessions of a sub-skill collapse to at most one per mode (`step-step-topic`,
  `step-probe-topic`, …), plus free-practice sessions.
- The repetition rule `ev.sessions < 2 → no ✓` (path.ts:1110) loses its `pl` waiver under PL §9.5 step 4, so it
  applies to every topic step. A learner who practises a step twice through the path, both in `step` mode, stays at
  one session. They never get the ✓ they would get on HEAD.
- Round 6 ("no client parser splits item or session ids on `:` (grep)") missed path.ts:985.
- **TV v32.1 (uncommitted working tree, §0.2 M1, §4.2.0, §8)** already fixes the carrier:
  `step-<mode>-<stepEnc>-<ts36>`, with `.` for `:`, `stepOf` regex `^step-(step|probe|quick|pquick)-([a-z0-9.-]+)-([0-9a-z]{6,10})$`
  plus decode, a guard that step ids never contain `.`, and fixture `tv-step-session-sessions-count`. It relays this
  to LT and PL.
- TV v32.1 also widens the scope to "sessions opened through `openGenerated` for a path step (topic, `lesson:` and
  check steps)". LT §6.2 / A-LT-TV-3 limit it to `stepSession` lessons (round 6 m6).
- So the canonical texts disagree on both the format and the scope.

**Fix.**
- Adopt TV v32.1's encoded form in LT §6.2, A-LT-TV-3, PL §9.5 step 2, the relay (PM §3A.8 line) and every sample id
  and fixture. `stepOf` decodes `.` → `:`.
- Add to `lt-step-session-id`: two `step`-mode path sessions of one step give `subEvidence(...).sessions === 2`.
- Pick one scope for the carrier and write it in both LT and TV:
  - either topic steps only (`stepSession`; checkpoints keep Lesson's own id);
  - or every `openGenerated` path-step session, checkpoints included. In that case say that `ownAnswered` /
    `quickPassed` entries for check ids are inert. `lesson:` steps open through `openLesson` (App.tsx:1957), not
    `openGenerated`, so they cannot carry it without a further change.

### M2. The `pquick` pass needs exactly 3 question items, but sung questions can be dropped before the session starts

- **Severity:** major. A learner with a narrow voice range on a placed sight-singing step answers every question of
  the quick check right and gets no ✓, every time the dropped question recurs.
- **Where:**
  - SPEC-LEVEL-TEST §6.2 order 3;
  - §14 A-LT-TV-2 (`quickPassed`: "exactly 3, all `correct`");
  - SPEC-PLACEMENT §9.5 step 2 ("there must be exactly 3 question items");
  - fixture `pl-ear-placed-then-practised`.

**Problem.**
- `stepSession(step, seed, 'quick')` asks `topicLesson` for 3 questions (path.ts:2006).
- LessonScreen then runs `fitLessonToRange` (Lesson.tsx:159), which **removes** every sung question that no octave
  shift can fit into `settings.voiceRange` (voiceFit.ts:52–79; all 3 are kept only when none fits).
- Placing Ear skills do have sung topics. `topicsGaps.ts` builds `sing-seq` sight-singing lines for skill `sight`
  (Sight-reading), with spans that grow by level. `topicsTime2.ts` and `topicsPitch2.ts` also emit `sing-seq`.
  Round 6's own fixture case ("a sung-sequence `pquick` 3 of 3") assumes placed sung steps exist.
- After a drop the row has 2 question items (`total` 2), so "exactly 3" can never hold for that session. The recap
  shows 2 of 2, and the step stays "Placed · answer to confirm".

**Fix.** Choose one:
- **(a)** Build the `pquick` lesson already fitted. At App.tsx:2017, apply `fitLessonToRange` and top up with new
  seeds (bounded, for example 8 tries) until 3 questions fit. If a topic cannot give 3 fitting questions, offer no
  quick check: the step leaves Placed through the normal rules.
- **(b)** Define the pass as "every question of the session answered and first-try right, with ≥ 2 question items
  equal to the row's `total`".

Either way, add to `pl-ear-placed-then-practised`: a narrow-range learner on a placed `sight` sing-seq step, with a
too-wide line in the draw, gets either a refilled 3-question check that passes, or (b) a 2-of-2 pass → `'tested'`.

---

## Minor

### m1. Wording gaps in the `drillStartOf` site list

- **Where:** SPEC-LEVEL-TEST §5.2 "One helper for every read".
- **Problem:**
  - **Drills.tsx:505 calls `priorTier(settings, ds)` directly**, not `matrixTierOf`. It is still covered, but it is
    listed under the wrong function.
  - **`ensureDayKey` / `todayTech` / `projectionInput` "take `starts: Starts` instead of
    `Pick<Settings, 'courseStart' | 'drillStart'>`".** `priorTier` still reads `courseStart`'s self-report
    (todayTech.ts:56), so a literal swap loses it.
  - **`Progress` is not in scope at some named sites.** Drills (props, Drills.tsx:434) and CoachTilt (it imports only
    `Settings`) have no `Progress` in scope. `drillStartOf(p)` / `hasStarts(p)` there need a new `starts` prop, which
    the spec does not name.
  - **The grep guard is untyped.** "no `.drillStart` read on a `Settings` value" cannot see types; it is a text guard.
- **Fix:**
  - the helpers take `Pick<Settings, 'courseStart'>` plus `starts: Starts`;
  - list Drills.tsx:505 under `priorTier`;
  - Drills and CoachTilt receive `starts` (and `hasStarts`) as props from App, which computes `drillStartOf(progress)`;
  - word the guard as "no `drillStart` token in src outside the §12 migration, the type declaration and
    `drillStartOf`".

### m2. Rule 4's "anything not proved starts at 1" is no longer written, which turns the coach's probe back on

- **Where:**
  - SPEC-LEVEL-TEST §2 rule 4 ("Anything not proved starts at 1 (first test only, §5.2)");
  - §5.2 `startOps` ("unmeasured families with no raise: no op");
  - coach.ts:269, :283–284;
  - levelTest.ts:761–767.
- **Problem:**
  - On HEAD, `testStart` gives **every** family of the instrument a start ≥ 1, and Drills.tsx:703 saves it. Then
    `coachBackground(...).from` is defined for every family, and the coach's placement probe
    (`bg.from === undefined`, coach.ts:284) never runs after a level test.
  - Under `startOps`, a first test writes nothing for an unmeasured family whose value is 1. The family is absent from
    `drillStartOf(p)`, so the coach probes it.
  - §5.2 still points rule 4 at itself, so the spec contradicts itself. A builder cannot tell which behaviour is
    meant.
- **Fix:** choose one.
  - Either: "on a test, a family absent from the row gets a `max` op with its `next` (1 included)", which keeps HEAD's
    behaviour.
  - Or drop the clause from rule 4 and state that untested families keep the coach's probe. Add the chosen case to
    `lt-retest-untested-family-kept`.

### m3. The new slot key `pathstep:<id>:pquick` breaks the two slot-key parsers

- **Where:** SPEC-LEVEL-TEST §6.2 ("its own slot key `pathstep:<id>:pquick`"); App.tsx:3388–3392, :3796–3797.
- **Problem:**
  - Both readers take the step id as `key.slice(9)`, which gives `<id>:pquick` and matches no step.
  - **`stepOpenNow`.** The closing screen's "✓ now" / "Keep practising now" (SPEC-PATH-TODAY-PRACTICE §3.1) never shows
    after a passed quick check, which is exactly when the step gets its ✓.
  - **`againGenerated`.** It falls through to `openGenerated(generated.def, …)`. "Again" then replays **the same three
    questions** under a non-step id, which is neither an own answer nor a check, instead of `openPathStep(…,
    'practice')`.
- **Fix:** state that both parsers strip a trailing `:pquick` (or store the step id on the slot), and add both cases
  to `lt-step-session-id`.

Also make the resume rule consistent:
- "A `pquick` always opens fresh: a new session id" conflicts with "a saved session is resumed only when its mode
  equals the mode being opened". The second allows a saved `pquick` to resume, from the tap or from the home / boot
  resume (`continueSession`, App.tsx:1407–1410).
- Say which one holds. Suggested: a saved `pquick` resumes with its id, and only `step` / `probe` / `quick` saves are
  never resumed by a quick check.

### m4. The `ax:all:starts` size claim is not shown for falling runs across instruments

- **Where:** SPEC-LEVEL-TEST §5.2 (compaction), `lt-ticked-rows-size` ("after 100 tests over every family, compacted,
  under 24 KB").
- **Problem:**
  - A strictly falling run of `max` ops cannot be compacted safely: a late `set` between two of them would fold
    differently. Its length is bounded only by the family's level count, up to about 30.
  - Each op is about 55 bytes as JSON with an ISO `at`. The row holds every family of every instrument and voice.
  - The fixture's input is not stated:
    - random re-tests give about H(100) ≈ 5 ops per family (about 170 families × (30 + 5 × 55) ≈ 50 KB for a
      five-instrument learner);
    - an adversarial falling sequence gives far more;
    - so the fixture can fail, or pass only by choice of data.
  - No real learner gets near this, so the effect is small. Over the limit, the row stops syncing (A-LT-SM-1).
- **Fix:** do one or more of the following.
  - Store `at` compactly (base-36 seconds) and the op as a tuple `[next, 0|1, at36]`.
  - Or shard the row per instrument (`ax:<inst>:starts`; the readers union them).
  - State the fixture's sequence (worst case: strictly falling per family down to level 1, every family of every
    instrument) and the bound it proves.

### m5. A teacher start after a `gone` record is always ignored, and the spec does not say so

- **Where:** SPEC-LEVEL-TEST §4.5 (`CLASS`: `gone` = test class), §4.5 teacher bullet ("never replaces a measured
  record"); TV v32 §4.2.2.
- **Problem:**
  - `isMeasured` excludes `gone`, yet `gone` beats a `teacher` record by class. A `gone` exists only where a prior was
    removed by a nothing-proven test (§4.4).
  - So whether a teacher can set a start in a gated area depends on whether the learner once had a `self` /
    `migrated` prior there. Without a prior, the same test writes no record, and the teacher start applies.
  - TV's wording ("measured") reads as if it applies.
- **Fix:** state the intended rule in §4.5 and the TV relay. Either "a `gone` counts as measured for teacher starts:
  ignored", or "a teacher start newer than a `gone` replaces it" (give `teacher` vs `gone` an explicit rule in
  `mergePlaced`). Add the case to `lt-teacher-start-prior`.

### m6. The arpeggios examples contradict SM's tiers

- **Where:**
  - SPEC-LEVEL-TEST §13 `lt-technique-sub-areas` ("a sub-area whose first tier is above the axis's (piano
    arpeggios)");
  - `lt-migrate-placed-tier` ("a start that proves piano arpeggios at or above T3");
  - §4.4 `into`.
- **Problem:** SM:964 proposes `arpeggios 1:r0 2:r1`, so the arpeggios sub-area's first tier is T0, the same as the
  Technique axis. Neither fixture case can be written as stated. This is the round-6 m2 hand-listing pattern, moved.
- **Fix:** compute the sub-area first tiers the way `areaFirstTier` is computed (pin them in `lt-area-first-tier`),
  and use a sub-area that is really above the axis's first tier (for example H2 §1.7a's line-jazz). Otherwise make
  `into` a no-op until such a sub-area exists.

### m7. SPEC-PLACEMENT §9.5 step 2 has a broken sentence; `pl-ear-retest-offer` omits `teacher`

- **Where:** SPEC-PLACEMENT §9.5 step 2 ("…which never count here; there must be exactly 3 question items returns
  `'tested'` with…"); §9.7 `pl-ear-retest-offer` ("a `gone` or `self` record never").
- **Fix:**
  - "…which never count here. There must be exactly 3 question items, all first-try right; the step then returns
    `'tested'` with…" (or (b) of M2);
  - add `teacher` to the never-offered list, as LT's `lt-retest-offer-gap` does.

### m8. Pending TV relay items are not named as a relay

- **Where:** SPEC-LEVEL-TEST §14 A-LT-TV-2 ("the v2.6 additions … are new for TV"), A-LT-TV-3 ("TV v32's
  `tech:<level>` example should go").
- **Problem:**
  - TV v32.1 (working tree) still lists only `testsDone`, `testsAt`, `earPlaced`, `quickPassed` (§0.2 Minor 5,
    §4.2 step 0b). `ownAnswered` and the question-item rule of `quickPassed` are not there.
  - The relay file covers PM only, so nothing tracks these TV lines.
- **Fix:**
  - add a short "To TV" list in §14 (or a RELAY-LEVEL-TEST-TO-TV note): `ownAnswered` (`'rebuilt'`, derived in
    step 0b's Kept list), `quickPassed`'s question-item filter, and the scope decision of M1;
  - once TV v32.1 lands, re-pin LT and PL to it.

---

## Missing guard tests (new)

- `lt-step-session-id`: two `step` sessions of one step → `subEvidence(...).sessions === 2`; ids carry no `:` (M1)
- `pl-ear-placed-then-practised`: a narrow-range placed sight-singing `pquick` with a too-wide line in the draw (M2)
- `lt-retest-untested-family-kept` (or `lt-first-test-default-start`): whether an untested family gets start 1 and no
  coach probe (m2)
- `lt-step-session-id`: after a passed `pquick`, `stepOpenNow` finds the step; "Again" opens `openPathStep(…,
  'practice')` (m3)
- `lt-ticked-rows-size`: the stated worst-case sequence for `ax:all:starts` (m4)
- `lt-teacher-start-prior`: a teacher start after a `gone` (m5)

## Checked and consistent (no finding)

- **The reader list (grep):** apart from m1's wording, it is complete.
  - Every `drillStart` token in src is listed in §5.2, is a writer named for §5.2's write (Drills.tsx:703,
    Vocal.tsx:450), or is the type (progress.ts:467) or a comment (coach.ts:241, ladderFacts.ts:178,
    voiceFamilies.ts:586, voiceLevelTest.ts:150).
  - The voice starts reach practice only through Path.tsx:204's `withLadderFacts` (ladderFacts.ts:180) and the
    summary (VoiceLevelTest.tsx:218).
- **Compaction:**
  - rule (1) and rule (2) never change `startsOf`, whatever ops arrive later;
  - the newest op is never dropped, so `drillStartAt` (the max op `at`) survives;
  - union then re-compaction is deterministic.
- **The `pquick` question filter:**
  - topic question ids carry no `:` (topicKit.ts:95);
  - skipped questions write no item (progress.ts:797), so a skip fails the pass, which is correct;
  - `rhythmByPerformance` keeps one question per question.
- **App.tsx:2017 order:**
  - ladder (`tech:`) steps return at `step.game === 'drills'` before `stepSession`, so only topic steps reach the
    `placed` → `pquick` branch;
  - "Again" (`openPathStep(…, 'practice')`) opens `step`.
- **The own-answer scope:**
  - LT §6.2 order 4, PL §9.5 steps 3–4, the relay and `pl-ear-placed-own-answer-per-step` / `lt-own-answer-scope`
    agree;
  - the rating rules are unchanged for unplaced steps;
  - `ownAnswered` is derived from rows (`'rebuilt'`), so it survives the 100-row trim.
- **Teacher prior:**
  - `isPrior` and `CLASS` put `teacher` with `migrated` / `self`;
  - `placedRecord`'s new line 2 keeps a teacher prior against skip-only evidence;
  - `retestDue` and `knownTierOf` treat it as a prior, as `earPriors` does;
  - the merge stays commutative for the class order (equal-`at` ties are improbable; `tieBreak` by `t` is enough for
    the shown value).
- **`placedRecord` m1 line:**
  - a clean check alone (steps 0) may raise a prior and never lowers it;
  - a measured record's lowering still needs ≥ 2 steps.
- **Arithmetic and server:**
  - 5 + 6 + 1 + 26 + 1 + 9 = 48 and the 40-character guard → 62, both ≤ 64;
  - no SQL in supabase/migrations parses `session_id` or item ids (`split_part` appears only on storage object
    names).
