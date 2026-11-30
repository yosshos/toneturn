# Review round 11: SPEC-LEVEL-TEST v2.10, SPEC-PLACEMENT v3.11 and the relay (2026-11-30)

Independent reviewer. I read the committed text at `579106f3` of docs/SPEC-LEVEL-TEST.md (v2.10), docs/SPEC-PLACEMENT.md
(v3.11) and docs/RELAY-LEVEL-TEST-TO-PM.md, the round-10 review, and the v2.9 → v2.10 diff.

Checked against:
- SPEC-TEACHER-VIEW v32.3: TV:85, :123, :1143–1160 (step 0b), :1280 (`syncProgress` downloads every row), :1298
  (`updateProgress`), :1443;
- SPEC-PROGRESS-MODEL v12.2 (PM:1039, as the relay header says);
- SPEC-SKILL-MAP §4.8 (`ax:` rows, stale-write guard);
- SPEC-BADGES, SPEC-DAILY-ALLOCATION and SPEC-SOCIAL: none of them mentions `pathstep`, `continueSession`, `everTicked`
  or `pquickCount`;
- the code on `redesign-v2`:
  - ui/App.tsx:561–572 (`pickCourse`), :1351–1366 (`openGenerated`), :1407–1410 (`continueSession`), :1457–1465 (boot
    resume), :1832, :1845, :1949–2022 (`openPathStep`), :2870–2910 (`notePathResult`), :3382–3394, :3795–3800;
  - ui/Path.tsx:156–228 (`pathInputFrom`, `usePathView`, `useMasteryView`), :346; ui/Drills.tsx:271–285
    (`drillSettingsOf`);
  - engine/courses.ts:398–415 (`switchCourse`); engine/path.ts:341–412 (`stepCatalogue`); engine/pathBonus.ts:173–195;
  - storage/resume.ts (all).

**Script.** One throwaway vitest file (`tests/zz-throwaway-r11.test.ts`) is now deleted. It walked 40 units of every
course (steady and placed models, explorer track) and built each course's path once more with `reviewDue: 3`. Results:
- **Guard direction 1:** no `stepCatalogue()` or `NEIGHBOUR_MOMENTS` id is `isUnitScoped` (0).
- **Guard direction 2:** every emitted id outside both sets is `isUnitScoped` (0 exceptions). The `lesson:`, `tech:`,
  `vocal:`, `rep:`, `licks:`, `transcribe:`, `bonus:` and `moment:` ids are all catalogue or moment ids, so the
  provenance guard passes on HEAD as written.
- `reviewDue: 3` emits `review:u1 … u3` in every course.
- No emitted id contains `/`, so a leading `<course>/` in a save key can't be confused with a step id.
- One `buildPath` on a fresh course input takes 27–95 ms in Node on this machine (ear is the slowest). The figures are
  used in m2.

## Verdict: CLEAN

There are no blockers and no majors, and 5 minor findings.

Every round-10 finding is fixed. The course-prefixed save keys close M1 for every path that can open a unit-scoped save:
the tap, the two slot-key parsers and `continueSession`. The provenance guard is implementable and passes on HEAD in
both directions. `pquickCount` is now well defined and never decreases, because `syncProgress` downloads every row
(TV:1280). The post-render effect can't loop: it only adds to a finite set, and a second run finds nothing new. The
minors are about cost, ordering and stale lines.

---

## Round-10 findings: status

| R10 | Status | Note |
|---|---|---|
| M1 | Fixed | §6.2: `pathstep:${tickKey(course, id)}[:<mode>]`. The checkpoint is `pathstep:keys/check:u3`, a practice step is `pathstep:keys/topic:…~u5p1:step`, and catalogue topic keys are unchanged and shared, as their ✓ is. Both parsers strip `:<mode>` and then `<course>/`, and a key from another course is "not on this path". `continueSession` switches course first. Unprefixed legacy saves are dropped. `lt-step-session-id` covers all of this, and the relay has the line. Not checked: game steps (they route to a screen) and `review:` (`openReview`). Neither writes a `pathstep:` save (App.tsx:1957–1960, :1996–2015), so neither needs a key. A switch through bare `switchCourse` is enough: `drillSettingsOf` already takes the instrument from `activeCourse` (Drills.tsx:274, :284). |
| m1 | Fixed | The guard follows the four-part fix. It passes on HEAD (Script). The CI time is m5. |
| m2 | Fixed | `pquickCount: Record<StepId, number>`, class `'rebuilt'`, counts distinct `pquick` session ids over all synced rows. It is in "To TV" item 1, §14 and the relay's derived row. The accepted offline repeat is stated. A nit is in m5. |
| m3 | Fixed, at a cost | There is a post-render effect plus a session-end build of every course. The cost and redundancy are m2. |
| m4 | Fixed | Relay: "over the tick key", `testsDone[courseOfInstrument(ds.instrument)]`, and the header lists the pending PM lines. PL §9.6 step 3 now says the rows are seeded. Two relay lines and one "To TV" item are still stale: m4. |

---

## Minor

### m1. Legacy-save drop: not in §12, and racing the boot resume

- **Where:**
  - SPEC-LEVEL-TEST §6.2, "Legacy saves" ("at the build's first start they are **dropped**");
  - §12 (Migration, items 1–5: no save step);
  - App.tsx:1457–1465 (the boot resume calls `continueSession(latestSession())` in an effect on `settingsReady`);
  - App.tsx:3776 (`latestAnything` for the home card).
- **Problem:**
  - After this build, no tap ever looks up an unprefixed unit-scoped key. The only way to reach one is `latestSession()`:
    the home card and the boot resume into `#/play`.
  - A legacy `pathstep:check:u3` reached that way has no course prefix. `continueSession` therefore resumes it in the
    active course, which is the M1 defect.
  - The drop is a one-time "first start" action that §12 doesn't list, and nothing orders it before the boot effect.
  - There is also a confusing clause: "resumed only when its `SavedSession` records a course". `SavedSession` has no
    course field (resume.ts:15–26), and the spec adds none.
- **Fix:**
  - Make the drop a standing filter, not a migration. `readAll` (resume.ts:44) skips any `pathstep:` save whose id,
    after stripping `:<mode>`, is `isUnitScoped` and has no `<course>/` prefix. This doesn't depend on order or a flag.
  - Delete the "records a course" clause.
  - Add one line to §12: "unprefixed unit-scoped `pathstep:` saves are never read (§6.2)".

### m2. The session-end build of every course costs two full builds per course, and the effect makes it redundant

- **Where:** SPEC-LEVEL-TEST §6.3 Writer, the session-end bullet ("building the view of **every course in
  `pathFactsBy` plus the active one** … then writes the ticks of the new views").
- **Problem:**
  - **Cost.** One `buildPath` takes about 30–95 ms in Node here, before `withLadderFacts` and `decorateMastery`. The
    active course's pre-result view can reuse App's memoised `pathView` (App.tsx:1832). Each other course still costs
    one build before the result and one after it.
  - For a learner in 4 courses, that is about 7 builds, or roughly 0.4–0.6 s here. On a mid-range phone it is likely
    1.5–2.5 s, on the main thread, at every session end, just as the recap opens.
  - **Redundancy.** The rule protects a ✓ "once shown". A non-active course's ✓ is shown only on that course's Path
    screen, and the new post-render effect writes it right after that render. Everything else that shows a ✓ (the
    recap's "✓ now" through App's `pathView`, Today) shows only the active course.
  - So the non-active pre-result build writes nothing the effect hasn't already written. The non-active post-result
    build writes ✓s nobody has seen yet. That is harmless, but the next render of that course does it for free.
  - The only gap is a ✓ derived but never rendered, and the first-start seed already covers those once.
- **Fix:**
  - The session-end handler writes only the **active** course, before the result (from the memoised `pathView` /
    `mview`) and after it.
  - Non-active courses are covered by the post-render effect and the first-start seed.
  - If the coordinator wants the every-course pass anyway, run it after the recap paints, through
    `requestIdleCallback` (or `setTimeout(…, 0)` as a fallback), never inside `notePathResult`.
  - Either way, change `lt-ever-ticked-written-on-result`'s Keys-bridge case to "the Keys path was rendered (so the
    effect wrote the ✓), then a lower Ear re-test: the ✓ is kept".

### m3. Post-render effect: dependencies, in-flight duplicates and the view's memo are unstated

- **Where:**
  - SPEC-LEVEL-TEST §6.3 Writer, "a post-render effect" ("Path's `useEffect` after each render … in one
    `updateProgress` when the list is non-empty");
  - Path.tsx:209–219 (`usePathView`'s memo dependencies hold no `axisRows`);
  - TV:1298 (`updateProgress` is async inside `drillLock`).
- **Problem:** there is no infinite loop: `everTicked` only grows and is finite. But as written:
  1. "After each render" reads as an effect with no dependency list. Path re-renders often (sheets, timers). While the
     first `updateProgress` is still waiting for the lock, each re-render queues the same write again, and each write
     puts the progress to IndexedDB and dirties the `ax:` rows for a push.
  2. `usePathView`'s memo doesn't depend on the ticked rows. A tick that arrives by sync from another device (§6.2
     order 2, "✓ kept") isn't shown until some other dependency changes. A lower re-test does change one
     (`ratingEvents.length`), so the main case works, but the dependence is accidental.
  3. Nothing says the effect's `f` must compute from the fresh `p` and return `p` unchanged when every key is already
     present. Without that, `updateProgress` writes (`next !== p`) and a new progress object re-renders for nothing.
- **Fix:** state the effect exactly:
  - `useEffect(…, [view, everTicked])`;
  - a `pending` ref of keys in flight, skipped until the write resolves;
  - `f = (p) => { const add = keys.filter((k) => !everTickedOf(p).has(k)); return add.length ? withTicks(p, add, today) : p; }`,
    then `setProgress(next)`.
  - Add the identity of the ticked rows (or `everTicked`) to `usePathView`'s memo dependencies.
  - Add to `lt-ever-ticked-written-on-result`: "ten re-renders while one write is in flight produce one write; a
    second render after the write produces none".

### m4. The every-course view inputs use the stale parked copy of the active course

- **Where:** SPEC-LEVEL-TEST §6.3 Writer, the session-end bullet and the first-start bullet; §12 step 3; courses.ts:405–408.
- **Problem:**
  - `switchCourse` parks the course it leaves in `pathFactsBy[from]`. It never deletes the entry of the course it
    loads, so `pathFactsBy` keeps a stale copy of the active course.
  - "Every course in `pathFactsBy` plus the active one", fed to the formula `pathFacts: s.pathFactsBy[c]`, can
    therefore build the active course from its stale facts.
  - Also, `pathInputFrom`'s `otherDone` (Path.tsx:185–187) for a non-active `c` reads that stale copy instead of the
    live `s.pathFacts`.
  - Small point: `pathInputFrom` already applies `withLadderFacts` (Path.tsx:204), so "then `withLadderFacts` and
    `decorateMastery`" applies it twice.
- **Fix:**
  - Write "for each `c ≠ activeCourse` in `pathFactsBy`:
    `pathInputFrom({ ...s, activeCourse: c, pathFacts: s.pathFactsBy[c], pathKeep: s.pathKeepBy?.[c], pathFactsBy: { ...s.pathFactsBy, [s.activeCourse]: s.pathFacts } }, p)`,
    then `buildPath` and `decorateMastery`; the active course uses the live view".
  - Apply the same wording to the first-start seed and §12 step 3. This matters even if m2 drops the session-end pass.

### m5. Stale lines and small nits

- **Where and fix:**
  - Relay, "Any ✓ once shown stays", second bullet: "It is written by the session-end handler from the pre-result
    progress, never in render, and the build's first start seeds it." It is missing the post-render effect (and, unless
    m2 is taken, the every-course session-end pass). Update it.
  - Relay, same section, first bullet: "a guard over every id `buildPath` emits pins it (rounds 8–9)". Write "a guard
    checks each id against its source in both directions (catalogue / moments vs unit generators; round 10)".
  - SPEC-LEVEL-TEST §14 "To TV" item 8: "the resume is by the per-mode save key `pathstep:<id>:<mode>`". TV's
    `tv-practice-step-resume` uses a practice id (`~u<n>p<k>`), whose key is now `pathstep:<course>/<id>:<mode>`.
    Write `pathstep:${tickKey(course, id)}:<mode>`.
  - §6.2 seed: `pquickCount[step.id]` is undefined before the first check, which gives the seed string
    `"…|undefined"`. Write `pquickCount[step.id] ?? 0`.
  - §6.3 guard: "About 40 s of CI" counted 2 models × 6 courses. The spec now also asks for explorer and pro tracks and a
    `reviewDue: 3` run, which is about twice that (12 walks took about 35 s here). State an explicit vitest timeout, or
    split the guard per course, so it doesn't hit the 5 s default.
  - Optional, product: the home card can now resume a save from another course, and `continueSession` switches course
    silently. Show the course's name on the card ("Keys · Checkpoint 3") so the switch isn't a surprise.

---

## Missing guard tests (new)

- `lt-step-session-id`: an unprefixed `pathstep:check:u3` save is never returned by `latestSession` / `loadSession`,
  including on the boot resume of the build's first start (m1).
- `lt-ever-ticked-written-on-result`: one write for many re-renders in flight, none after; a tick pulled from another
  device shows without any other change (m3); the non-active input uses the live active facts in `otherDone` (m4).

## Checked and consistent (no finding)

- **Parsers:**
  - `againGenerated` (App.tsx:3388) and `stepOpenNow` (:3796) are the only `pathstep:` readers.
  - `taste:` and `real:` keys (:3811–3813, :4296–4300) are separate prefixes.
  - No step id has `/`, and no step id ends in a mode word (the round-10 walk found none).
- **Shared catalogue saves:** a bridge topic step's half-done save resumes in the other course's tap. The questions are
  the same; the stars go to the tapping course's facts, and `otherDone` shares them (Path.tsx:185–187). This is
  intended and stated.
- **`continueSession` and credit:** a resumed save never sets `pendingStep` (App.tsx:1407–1410; HEAD behaviour, and the
  TV round-24 question). Switching course therefore only puts the row and its course right. It doesn't change any
  credit rule.
- **`pquickCount` determinism:** it is counted over the full server ∪ local row set (TV:1280, :1338), and an unsynced
  local row is applied once by `mergeSynced`'s `extra`. A fresh start (epoch bump) resets it to 0. That is acceptable,
  because the rows the earlier draws came from are gone too.
- **Loop safety of the effect:** a write adds keys, and the next `newlyTicked` drops them. A seal or rebuild started by a
  new ✓ can only add more ✓s, and the set is finite, so it settles.
- **Teacher view:** `PathView2` is rendered only for the learner's own path (App.tsx:4139), so the effect never writes
  a student's ✓ into a teacher's progress.
- **Sibling specs:** BADGES, DA, SOCIAL and SKILL-MAP don't reference save keys, `continueSession` or the ✓ writers.
  SKILL-MAP §4.8's union merge makes duplicate tick pushes idempotent.
