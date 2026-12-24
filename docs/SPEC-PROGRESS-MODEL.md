# Progress model: one skill scale, effort apart, the Path as a level ladder (v12.19, 2026-12-21)

Doc status: canonical — levels, the skill scale, effort and XP, the Ear promotion round (§3.3, the only home of round rules), the Path as a level ladder, the progress screens (§6), AI payloads (§6.28), the one offer gate (§15: `canOffer`, the prerequisite graph and the selector registry, for every selection path), retired words and leftover guards (2026-11-30)

**Status.** v12.19 (2026-12-21): the selector `improv.random` (`randomChallenge`) is removed with Play-along's random challenge (SPEC-IMPROV-FOLD v1.3 §15.6: Play-along has no rules); the registry has 44 selectors. Spec only. v12.18: a final minor pass after the clean round 23 (docs/REVIEW-PROGRESS-MODEL-round23.md: CLEAN, 6 minor), nothing structural: the narrowed-level revisit rule made stateless (a spec, or a Harris option, is done per row or option by today's completion test over that row's or option's drills only; no stored field; "specs" and "options" used consistently); C4 folded into C28; C22 never applies to rows 1–3 picked edges, and a `level` tick never meets a musical edge; split-row variant (c) corrected (`-27` / `-28` closed, `-29`'s triads at target, the hub and coach serve `-29`); the three-key sub-case of `og-strengthen-gated` case 4 marked as still needing a test; citations Drills.tsx:1599 and `CoachSave` at coachRun.ts:20. Changelog §0.32. Spec only: no code changed, nothing committed. v12.17: review round 22 on §15 (docs/REVIEW-PROGRESS-MODEL-round22.md: NOT CLEAN, 1 major, 7 minor) fixed with the main session's decisions: an edge with a pick, checked without a key, is met only by its picked items closed in ≥ 2 keys, and `levelDone` never meets a picked edge (class H (2) points to the rule; fixtures with the major picks closed in 3 keys keep the minor row blocked, and a triads-only learner gets the 7ths in inversions; C28); C27 for gate.ts's level item (`group`, `specIdx`, `ctxOf`); C23 lists the Drills.tsx screen changes for a family-switching coach run (:1582, :1601, :1632, :2300, :2357) with a reload fixture; the hub and coach split-row learner has no `drillStart['k-cadlib']`; C26's rows and selector id done in 0.151.3 (`66b2b2e0`), `og-strengthen-gated` case 4 done, pathMastery.ts re-cited; a narrowed level is offered again for its blocked specs once their edges are met (fixture); `rowOfClass` (tonality.ts:193) for a spec's row. Changelog §0.31. Spec only: no code changed, nothing committed. v12.16: review round 21 on §15 (docs/REVIEW-PROGRESS-MODEL-round21.md: NOT CLEAN, 1 major, 6 minor) fixed with the reviewer's fixes: a `kind: 'level'` item carries `group`, and a level of a family with per-row edges is checked per spec on the spec's own row (blocked only when no spec is allowed, else served narrowed); C26 gains remaining item (3), the row of each `strengthen` drill, and is marked not done; split-row fixtures in `og-strengthen-gated` and `og-cadlib-first`; C23 says how the hub and coach ask for the row; the old wording in `drills.hub`, OG-2a and fixture (1) cleaned up; Harris levels served narrowed to their allowed options, redirecting only when none is; the coach puts keys at target on an earlier day first while serving a redirect source; `CoachState.origin` saved with the run, the return re-running the class H rule; citations plan.ts:228 and :374. Changelog §0.30. Spec only: no code changed, nothing committed. v12.15: review round 20 on §15 (docs/REVIEW-PROGRESS-MODEL-round20.md: NOT CLEAN, 1 major, 5 minor) fixed with the reviewer's fixes: a source of an unmet rows 1–3 edge on the redirect chain is not done until that edge is met (the coach's `solid` is weaker than closed); with no allowed next level the coach stays on the level and goes through its keys, as at a family's top step, then returns to the original family's level once the edge is met (fixtures `k-cadlib-27` → `-28` and `g-jazz-1` → `g-cadlib-11` across two days); class H (2) limited to the redirect with today's fallbacks kept; the redirect lands on the source level the edge names, and a redirect to another family starts a run there; the coach's warm-up step gated at OG-1; citations; C26 lists the missing `'strengthen'` selector id and the closed-and-due bypass that never calls `canOffer`. Changelog §0.29. Spec only: no code changed, nothing committed. v12.14: review round 19 on §15 (docs/REVIEW-PROGRESS-MODEL-round19.md: NOT CLEAN, 2 major, 3 minor) fixed with the reviewer's fixes: the hub and the coach keep today's `currentLevel` / `coachStart` (catalogue order, the coach's background, skilled and resume rules, placement) and change only when that level is blocked by an unmet rows 1–3 edge, when the blocking source's first allowed, not-done level in catalogue order is served; `offerRank` is a tie-break only, so `og-interim-floors` holds for every edge-free family; `drillStart` skips exactly as today, only edge sources are served below it (fixtures: placed at `k-cadlib` 12 and at `k-sharm` 21); C26 done in 0.151.2 (`d05360f9`) with only the `e4` field open, `strengthen`'s unit the drill; §15.8 re-based at 0.151.2; "done" = `levelDone` (hub) / `solid` (coach). Changelog §0.28. Spec only: no code changed, nothing committed. v12.13: review round 18 on §15 (docs/REVIEW-PROGRESS-MODEL-round18.md: NOT CLEAN, 2 major, 7 minor) fixed with the reviewer's fixes: `strengthen` serves closed, due items through E4 (i) and every other pick, Placed or tested steps included, through `'plan'` (C26, `og-strengthen-gated`, named in `og-cadlib-first`); the hub's and coach's current level is the first allowed not-done level in `offerRank` order, `drillStart` ignored for levels with an explicit edge, a rows 1–3 block serves the blocking source's current level in the same family or another, a done level never re-served (C23; `og-interim-floors` exception; `og-hub-source-family` extended; `og-cadlib-first` placed variant); an `e4` kind in the context and the verdict (C25); assertion 2 keeps E4 (iii)'s musical edges; C21 keeps non-due closed cells as listed cells decided on the full cell; C24 for the week coverage; the default-chain wording; §15.8 re-cited at 0.151.1 / 0.151.2; A-H2-9. Changelog §0.27. Spec only: no code changed, nothing committed. v12.12: review round 17 on §15 (docs/REVIEW-PROGRESS-MODEL-round17.md: NOT CLEAN, 2 major, 7 minor) fixed with the main session's decisions: a due review of a **closed** cell is always served whatever its edges (E4 (i)); edges block only items that are not closed (C5, C21, `og-closed-review`); until OG-1 has fully landed only `key.session`, `key.matrix` and the new daily workout enforce rows 1–3, and the hub and coach enforce them only together with serving the source family's entry level (C23, `og-hub-source-family`, the `g-jazz-4` taste fixture); every §15.4 selector classified in §15.2 (b); §15.8 re-based at 0.151.1 (C13 partial, C18 / C19 done, C7 records the chain switch, C11 open, C20–C23 new); strict `<` for `drillStart`; row 19 reconciled with the path rule; row 14 in the code's form. Changelog §0.26. Spec only: no code changed, nothing committed. v12.11: review round 16 on §15 (docs/REVIEW-PROGRESS-MODEL-round16.md: NOT CLEAN, 2 major, 7 minor) fixed with the main session's decisions: until OG-2b, drill selectors apply no playing-source edge (row 13 stays path-only, as today; only rows 1–3 are enforced there), with fixtures for a new drummer, a jazz-emphasis pianist reaching `voicings-2` and the Touch dose; the taste checked per catalogue pick (earlier picks met; labelled only for the tier ceiling or a rows 1–3 / `OWNER_MUSICAL` edge; synthetic picks never), with no-label fixtures for new guitar, drums and Ear learners and `g-jazz-4` ← `g-cadlib-13` added; the two-confirm walk with its fallback and lowest-tier OR choice; ticks with bits under `ax:all:tickb:8:<k>`; no `entered` for tastes; the 7-pair `OWNER_MUSICAL` v1 table; the legacy floor as the chain tier before OG-2b; citations. Changelog §0.25. Spec only: no code changed, nothing committed. v12.10: review round 15 on §15 (docs/REVIEW-PROGRESS-MODEL-round15.md: NOT CLEAN, 3 major, 10 minor) fixed with the main session's decisions: the taste and real-music E3 waiver applies only when the item's `'plan'` verdict fails, and their takes are credited as usual with no `entered`; playing-source musical edges other than the cadence, Harris and HS rows keep today's semantics in every selector until OG-2b, when a measured confirm take (E3) replaces them (DA's "never served" relayed); C18 (`daLearner` keeps each family's floor and never caps the Time and Touch doses) and C19 (`dose.sight` uses the real level id); `OWNER_MUSICAL` precedence, the confirm walk, lessons by their own replay, the default chain stated as a no-op in the matrix before OG-2b, keyIndex.ts re-cited at `bdfbb1b5`, `key.session` passed by `rungReady`'s caller, a 300-learner sample, the tick decode threshold. Changelog §0.24. Spec only: no code changed, nothing committed. v12.9: review round 14 on §15 (docs/REVIEW-PROGRESS-MODEL-round14.md: NOT CLEAN, 5 major, 17 minor) fixed with the main session's decisions: edges typed `musical` (own evidence; a level-ticked source is confirmed by a quick check, so the frontier never stalls) or `flow` (level-covered accepted); interim chain evidence (placement, `drillStart`, the legacy floor) for default-chain edges until OG-2b; `start.taste` / `start.real` registered as a labelled E3 sample, never credited (Q-OG-6); a settings-free matrix shape (32-entry cache) with re-measured costs on 0.151.0 and a PR matrix sample cut to 54 learners (≈ 35 s wall); the legacy `entered` stamp only where musical edges hold, and E4 (iii) never waives a musical edge; the code alignment with 0.151.0 and 17 required code changes (§15.8); relays to DA, TV, LT, PL, BADGES, SM and H2 (§14.1). Changelog §0.23. Spec only: no code changed, nothing committed. v12.8: review round 13 on §15 (docs/REVIEW-PROGRESS-MODEL-round13.md: NOT CLEAN, 7 major, 15 minor) fixed with the main session's decisions: a complete registry (44 selectors, a `.tsx`- and closure-wide oxc scan with no type clause, a runtime stamp and card backstop); prerequisite evidence only from the item itself (tick `src`, `'level'` ticks excluded from explicit edges; keyed edges on non-keyed steps); E4 for entered items (a stamped `entered` record) waiving (a) and (b) for measurement looks and Q17 cells; the gate filters and H2 / DA order; an OG-2a interim that keeps every legacy floor as a gate input; no gate on the teacher's device (a ceiling digest, teacher suggestions E2); a measured PR budget (300 stratified learners, ≈ 20–25 s wall, fail at 90 s; full generator nightly). Changelog §0.22. Spec only: no code changed, nothing committed. v12.7: **the one offer gate (§15), the owner's directive of 2026-11-30.** `canOffer(item, learner, ctx)` is the only function that decides whether any item is offered, from any selection path: (a) the content tier ≤ the area's ceiling (H2 §1.3's entry ceiling on instruments and voice, §3.2's working tier on Ear) with four stated exceptions (learner browse, teacher assignment, tests, items retained in rotation); (b) one prerequisite graph over every family in every course, met only by measured evidence, with a default chain for families without explicit edges; (c) easier first, challenge rising inside the ceiling. The 22 prerequisite and tier mechanisms of today are inventoried and folded into the graph (§15.3.2); 42 selectors are registered, with a static scan and a dev assertion (§15.4); the property test `offer-gate-property` runs every selector on generated learners at every level of every course and area (§15.6); the 0.150.4 `rungReady` patch becomes one caller of the gate (§15.5); amendment blocks A-DA-OG, A-TV-OG, A-LT-OG, A-BADGES-OG, A-SM-13 and A-H2-9 (§15.7); owner questions Q-OG-1…5 (§14.2). Changelog §0.21. Spec only: no code changed, nothing committed. v12.6: a final minor pass after the clean round 12, nothing structural: `AreaLevel.status` gains `'placed-only'` (no row promises a check for it); lick statuses defined on the star facts (new = exactly 0 stars); course-rise records (`area = '*'`) handled by every `LevelUp` reader; step 2b catches all of class 22 and ignores an out-of-range birth year; one placed-only definition; the time gate's whole-day rounding (effective bound ≤ 31 days); TV v32.4 / DA v16.5 re-pinned and a `LevelUp` row-size guard (§0.20). Changelogs: §0.20 (v12.5 → v12.6) down to §0.4. Spec only: no code changed, nothing committed. v12.5: review round 11 (0 blockers, 2 major, 8 minor) fixed with the main session's decisions: SOCIAL's A-SOC-PM-2 / -3 applied to §10.2 steps 2b and 6b with the full `toneturn_set_profile` SQL (M1); a placed-only area is one status, a content gap that blocks that area's levels and never the build, and it leaves the course majority until it has content (M2, m4); one clean A-DA-COV relay block (5 picks per area segment per session, the working tier **open** once its first unit is reached); the seal counts a ticked technique node; the time-gate bound and the marginal band are stated; `lickStatus` readers are mapped; the `LevelUp` row is defined (§0.19). Changelogs: §0.19 (v12.4 → v12.5) down to §0.4. Spec only: no code changed, nothing committed. v12.4: v12.3 with the main session's changed choice: **option (d), a posterior threshold of 0.8 for tiers with 5 or more eligible exercises**, together with the 180-day liveness horizon, re-measured at 40 000 learners per cell (§3.2, §3.3). Changelogs: §0.18 (v12.3 → v12.4) down to §0.4. Spec only: no code changed, nothing committed. v12.3: v12.2 plus the measured options (c) and (d) for the dense cells and the main session's choice rule, which neither qualified, so **(b) a 180-day liveness horizon with (a) stated exceptions** applies (§3.3); the LT v2.9–v2.11 / PL v3.10–v3.12 relay lines; `lickStatus(l, inst, items)` (BADGES relay); pins to TV v32.3, DA v16.4, BADGES v13.8, SOCIAL v2.6, LT v2.11 / PL v3.12. Changelogs: §0.17 (v12.2 → v12.3) down to §0.4. Spec only: no code changed, nothing committed. v12.2: v12.1 (`2369783f`) with a coverage rule chosen by measurement (least-covered-first on the working tier, never stopping), the working tier defined through §3.4's grouping (DA round 2 major 2), a placed-only status for tiers with no round-eligible exercise (DA round 3 minor 2), and the TV v32.2 relay (the cadence builder is a tool with no effort credit; the `perform`, `read:` and `clock:` sources are retired). **The dense liveness and time cells do not all hold under any coverage rule; the trade-off is in §3.3 and §14 for the main session.** Changelogs: §0.16 (v12.1 → v12.2) down to §0.4. Spec only: no code changed, nothing committed. v12.1: v12 (`420ffe70`) plus the fixes of review round 10 (docs/REVIEW-PROGRESS-MODEL-round10.md: NOT CLEAN; no blocker, major M1–M7, minor m1–m18) with the main session's decisions: the LT / PL relay applied in full (v2.7 / v3.8, which landed during this pass), A-DA-COV aimed at the next tier and stopping at coverage (re-measured with `gate15 GAPMODE=uc`), one seal rule, G1-j on planned migrations only, device-bound resume fixtures, the pre-release changelog behind a marker, and Month in review from the level-up log. Changelogs: §0.15 (v12 → v12.1) down to §0.4. Spec only: no code changed, nothing committed. v12: v11 (`319ba105`) plus the owner's **zoom-out decisions of 2026-11-30** (docs/ZOOMOUT-PLAN-2026-11-30.md; evidence in docs/AUDIT-ZOOMOUT-A-progress.md, -C-practice.md, -D-specs-infra.md): the progress screens P1–P8, the screens no spec owned (§6.19–§6.27), the measurement leftovers (§8.13), practice M1 and M4–M7 and M9, the Path closing rules (§5.1), the AI section (§6.28), the guard scope (§9), the migration order and SPEC-SOCIAL v2 as the owner of social bodies, and amendment blocks for the old specs. Changelogs: §0.14 (v11 → v12) down to §0.4. Spec only: no code changed, nothing committed. v11 answered review round 9: It answers review round 9 (docs/REVIEW-PROGRESS-MODEL-round9.md: NOT CLEAN; blockers B1–B2, major M1–M9, minor m1–m13) with the main session's decisions: the `EarTrial` store, absorbing shown passes and device-bound resumes, topic-level exercise counts with a coverage rule that DA serves, the contrast cap and offerable-day close in the harness (`gate15`), and rounds planned only inside Ear sessions. Changelogs: §0.13 (v10.1 → v11) down to §0.4. Spec only: no code changed, nothing committed.

**Verified against HEAD `1ac124b7`** (v12.5 = `497e4d1d`; TV v32.4 and DA v16.5 = `d381fe0a`; the round-12 review). The "no `src` change since `9285313b`" claim of older versions is stale (0.150.3, `1c82cbd4`, changed cloud.ts, courseStart.ts and version.ts); none of them is cited by line after courseStart.ts:154.
- Citations outside those three files were re-read on this HEAD where a review flagged them; the rest resolve as before.
- **Aligned versions:** DA **v16.5** (`d381fe0a`; it carries A-DA-COV, adopted verbatim from PM v12.5, M6, M9 and the game-step rule; PM §3.3 stays the sole owner of round rules, DA keeps the minutes). TV **v32.4** (`d381fe0a`; it carries A-TV-2 and the `LevelUp` row): **§4.2 is the canonical home of the shared data layer** (the `test` kind and test ids, the run lifecycle `endRun` / `detachRun`, companion XP rows, `mergeSynced` and `PROGRESS_FIELD_CLASS`, `streakDays`, `testsDone`). SPEC-BADGES **v13.8** (`579106f3`): its §10 owns the badge-specific steps of A-PM-3 and A-PM-9, and its **D18** the level-test XP. **SPEC-LEVEL-TEST v2.11 and SPEC-PLACEMENT v3.12** (`8a9fb91f`) own the level-test rules (start point, `placedTier`, re-tests, Placed steps, what a test writes). **PM copies neither; it points to them (§3A.8).** **SPEC-SOCIAL v2.6** owns the final body of every social server function (friends, league, week XP, class board, feed, `toneturn_practised_on`) and the social screens; PM §4, §6.13, §10.2 and §10.3 are deltas against it (SOCIAL §9.1 applied, v12).
- Round 2's m1 drift is corrected.
- Every `file:line` comes with its symbol or the quoted text.
- **The full inventory is in this document** (§8 and Appendix S). Nothing points to git history or a scratchpad (R11).

**Visual reference (owner-approved).** `docs/prototypes/progress-model.html`, 8 slides:

| Slide | Shows |
|---|---|
| 1 | Board: three questions |
| 2 | Progress |
| 3 | Path ladder |
| 4 | Skill map |
| 5 | End of a take |
| 6 | Level-up moment |
| 7 | Friend / teacher view |
| 8 | Board: what leaves |

**Inputs.**
- SPEC-HOLISTIC-2 v20 (H2); SPEC-SKILL-MAP v7 (SM); SPEC-DAILY-ALLOCATION v16.5 (DA); SPEC-TEACHER-VIEW v32.4 (TV); SPEC-LEVEL-TEST v2.11 (LT); SPEC-PLACEMENT v3.12 (PL); SPEC-SOCIAL v2.6 (SOCIAL); SPEC-EAR-INTELLIGENCE v2, the file **docs/SPEC-EAR-INTELLIGENCE.he.md** (EI; its "§4.6" is §4 item 6, m3).
- docs/RESEARCH-TOP-TIERS.md v13 (RT); docs/ANALYSIS-PATH-ROLE.md A+; docs/ANALYSIS-EAR-COURSE-OVERLAP.md (EO), model A.
- docs/AUDIT-FRESH-ITEMS.md R1–R5 and B.4 (AF; committed in `52e4f36b`, m3); docs/research/AUDIT-6-LEVELS-EAR-JAZZ-VOICE.md (A6).
- docs/ANALYSIS-BADGES.md and **docs/SPEC-BADGES.md v13.8** (`579106f3`; owner approved its 4 recommendations; its §10 amendments A-PM-1 … A-PM-9 are absorbed here).
- The live-DB census from review rounds 1 and 2.

---

## 0. Decisions

### 0.1 Owner decisions (2026-11-29, binding)

| # | Decision | Where |
|---|---|---|
| P1 | **One skill scale: Level 0–8 per skill-map area.** "First steps" (0), then "Level 1–8" / "רמה 1–8", with a grade hint per instrument. No "Grade" or "כיתה" names. A level rises by H8 and never falls. Current form appears on detail views only | §1, §2 |
| P2 | **Course level** = the highest level a strict majority of counted areas have reached | §2.3 |
| P3 | **Ear: Levels 0–8** by content and a promotion round | §3 |
| P4 | **Elo is internal only.** The Ear pollution is fixed | §2.6, §3A |
| P5 | **Effort = XP, streak, league, Momentum.** No league seeding from rating. Momentum promotions are level-ups. XP "Level N" is retired | §4 |
| P6 | **The Path is a level ladder:** level sections, "you are here" markers, ✓ = introduced, technique nodes show item status, stars 4–5 retired, the seal without 5★, A+ | §5 |
| P7 | **Retired:** pp–ff as a level (it stays only in Touch drills), the band words, Bronze–Diamond ranks and their +100 XP, "Your ear's degree", XP Level N. "almost" as an item status becomes "near" / "קרוב" | §7, §8 |
| P8 | **A level-up moment** in practice feedback | §6.11 |
| P9 | **SM D10 is binding on every screen**, through one `axisLabel()` | §2.7 |
| P10 | **Badges stay and grow**, now specified in **docs/SPEC-BADGES.md**. The owner approved: 70 badges, **no badge XP**, hidden firsts, persistence measured by steady weeks and hours | §6.12 |
| P11 | **First Ear open:** "Level N ready" plus a short check. Passing gives that level and every level below it. A level is never copied across courses | §3A.4 |
| P12 | Playing back by ear on an instrument counts for **fresh material only** | §3A.2 |
| P13 | Playing harmony from chord symbols counts toward **Theory** only | §3A.2 |
| P14 | **Instrument-geography steps leave the Ear course.** The intent stands. The routing is corrected to the facts (§3A.5): they go with the instrument they belong to, and the coordinator tells the owner about the correction | §3A.5 |

### 0.1a Owner zoom-out decisions (2026-11-30, binding; all accepted)

| # | Decision | Where |
|---|---|---|
| P1 | "When you practise best" shows **minutes only**, never accuracy | §6.19 |
| P2 | **One effort goal, in minutes**; XP stays on the league card | §4, §6.22 |
| P3 | Personal records come **only from SPEC-BADGES §4's strip**; `RecordsCard` is deleted | §6.20 |
| P4 | Month in review: **levels up, minutes, days, badges**; no rating, no accuracy | §6.21 |
| P5 | The tempo index becomes **"exercises at target tempo"**, a count that only rises | §6.3, §8.13 |
| P6 | The completion projection appears **only on the technique key page** | §6.3 |
| P7 | The Path section bar reads **"Level N · ≈ ABRSM M · k units left"**, no percentage | §6.6 |
| P8 | Session end: **level-up, then item closed or key filled, then the weekly goal**; a volume record is a small chip only | §6.24 |
| M1 | **Games never tick a Path step** (at most "introduced") and never count toward any level; the raw rating-event leaks are closed; writer-registry guard | §3A.1, §5.1, G8-m |
| M3 | Lick stars become the shared statuses plus "all 12 keys" | §5.1 |
| M4 | The coach / key-session probe is a **warm-up only** and never marks stages passed | §2.2, A-COACH |
| M5 | Momentum uses **effort words** plus "does not change your level" | §4 |
| M6 | A game block in an Ear session fills **balance minutes only**, plus at least one non-game Ear item | A-DA |
| M7 | **A hinted answer counts as practice** (XP, minutes) and **never toward the level** | §3.2 decision row |
| M9 | **Leave-out applies to modes and hardware only** (no mic, no singing); whole areas use pace or focus. Removed 2026-12-03 (owner): topics cannot be left out; only modes and hardware. | A-DA |
| M10 | The AI receives **levels, statuses, error tags and minutes only** | §6.28 |
| Z4 | Guard scope: src, supabase/functions, new migrations, sw-template.js, every i18n catalogue in every locale, the full what's-new history | §9 |
| Z6 | AI prompts and payloads get a PM section, with a prompt version in the answer cache | §6.28 |
| Z9 | Every Path step kind has a closing rule | §5.1 |
| Z10 | Screens no spec owned are specified in §6 | §6.19–§6.27 |

### 0.1b Owner directive (2026-11-30, binding)

| # | Decision | Where |
|---|---|---|
| OG | **Exercise order is a principle of the whole app.** A learner at Level 2 is never offered a Level-8 item, and no item comes before the prerequisites the learner has measurably met. One function, `canOffer`, decides for every selector; no per-screen patches | §15 |

### 0.2 Decisions this spec makes (UI and measurement; memory: ui-judgment)

| # | Decision |
|---|---|
| D1 | **Four progress words, one meaning each, in every locale (table D8):**<br>• **Level** (skill): "Level 3" / "רמה 3".<br>• **Stage** (a position in material: drill-family levels, vocal levels, game tiers, Encore challenge levels, teacher-assignable steps): "Stage 3 of 12" / "שלב 3 מתוך 12".<br>• **Round** (progress inside one game run: Rush, Flight, Name the tune…): "Round 2 of 5" / "סיבוב 2 מתוך 5". Hebrew uses **סיבוב**, not סבב, because סבב already means a chorus (a pass through the form) in the jazz lessons.<br>• **Step** (a numbered step of a **path unit**: "Unit 3 · step 4" / "יחידה 3 · צעד 4"). Hebrew uses **צעד**; שלב is reserved for Stage.<br>• **Counters with no noun** (R5): the session step counter, the practice-stage strip and numbered game instructions show only the count ("3 of 5" / "3 מתוך 5", "1 · the home note"), so they never collide with Step, Stage or Round.<br>• **Allowed other meanings, fixed by text:** the Level 0 name "First steps" / "צעדים ראשונים" (owner-approved) and the music term "step" / "צעד" (a scale or melodic step: "every step of the scale", "צעד בסולם", "צעדים וקפיצות"); **physical turning** "סיבוב" of a wrist, a key or around the circle of fifths (familyBass.ts:264, familyKeysGuitar.ts:243, firstSteps.ts:79, theoryFacts.ts:387; AL by text). **The turn ornament** (the real gruppetto) is **"גרופטו"**, as the app already writes it (written.ts:256, :266; ornaments.ts:30); other "turns" get their own words: an up-and-back contour is a **קשת** (arch), a change of direction is **שינוי כיוון**, and a 3-note neighbour figure is **צלילי שכן** (all native review; R3). None of them is סיבוב |
| D2 | **"First steps" units and families are renamed "Getting started" / "יוצאים לדרך".** Their milestone word becomes "under way" / "בדרך". **"First steps" / "צעדים ראשונים" is reserved for the Level 0 label** (`LEVEL_WORDS.first`, rendered by `levelLabel`); every other site is renamed (inventory §8.10a, guard G2-k). |
| D3 | Level 0 shows no grade hint. Bars are drawn at most 92 % wide below the top |
| D4 | Award and monthly-challenge tiers show as I · II · III · IV. No metal and no "Master" word appears in any name |
| D5 | **A Level 0 rise gives no level-up moment and no XP.** It is one SessionEnd line. SPEC-BADGES v2 shows its **per-area "First steps" badge** as a badge card (one card per session, no XP) |
| D6 | Hebrew copy uses the plural |
| D8 | **The term table, binding for every offered locale.** `LEVEL_TERMS` (levelLabel.ts) fixes one word per sense and locale, plus the **Degree** word (the scale degree) as a sixth column. The Level word must differ from the Stage, Round, Step and Degree words and must not contain or be contained in any of them (G9.1). **Every non-en / he word is flagged for native-speaker review before its locale ships** (R4):<br><br>`locale: Level · Stage · Round · Step · Place · Degree · Grade` (the seventh column is the **grade-hint word**, m11)<br>en: Level · Stage · Round · Step · Place · degree · Grade<br>he: רמה · שלב · סיבוב · צעד · מקום · דרגה · Grade (the board's word, in Latin inside `<bdi>`)<br>es: Nivel · Etapa · Ronda · Paso · Posición · grado · Grade (placeholder, native review)<br>pt (pt-BR): Nível · Etapa · Rodada · Passo · Posição · grau · Grade (placeholder, native review)<br>fr: Niveau · Palier · Manche · Étape · Place · degré · Grade (placeholder, native review)<br>**de: Level · Etappe · Runde · Schritt · Platz · Stufe · Grade** (the other locales' Grade word: native review; "Stufe" is the German scale-degree word, so it cannot be the Level word; "Level" is usual in German apps)<br>it: Livello · Tappa · **Round** · Passo · Posizione · grado · Grade (placeholder, native review) ("Turno" already means a turn / "a turno"; it.json uses "Round" 24×)<br>ja: レベル · ステージ · ラウンド · ステップ · 順位 · 度 · Grade (placeholder, native review)<br>ko: 레벨 · 스테이지 · 라운드 · 스텝 · 순위 · 도 · Grade (placeholder, native review)<br>**zh: Level · 阶段 · 回合 · 步骤 · 名次 · 级 · Grade (placeholder, native review)** (等级 / 级别 contain 级, the zh degree and exam-grade word; 水平 collides with 水平线, the staff lines; so zh uses the Latin "Level", as de does)<br><br>So in de the skill is "Level 3" and a drill's material is "Etappe 3 von 12"; "Stufe" keeps only the degree. The de entries that today use "Stufe" for an en "level" (236 values) are re-translated by class (App. S.4) |
| D7 | **Difficulty words:** "harder" / "easier", "קשה יותר" / "קל יותר" replace "level" in adaptive banter and difficulty pickers ("Choose topics and how hard") |

### 0.3 Not changed from v2

These were checked and found sound in round 2:
- the majority rule;
- `shownHW`;
- the R7 / R11 model;
- `AreaRec` and its size;
- the axis-id regex;
- `courseLevelOf`;
- the privacy row;
- `EAR_COURSE_SKILLS` = 21;
- the census;
- `stepLadder`;
- the moment and D6.

### 0.4 Changelog v2 → v3 (review round 2)

| Item | Fix | Where |
|---|---|---|
| R1 content "level" and other words | Re-scanned (Appendix S): **358 level-word lines in 121 files**, each classified (Stage / LEVEL_WORDS / difficulty / other meaning / retired / allowed). Puzzle medals, `aidsHint`, badge descriptions and "Diminished Mastery" are renamed. **G7 is case-insensitive and Hebrew-prefix aware.** G3 catches "N of M levels" and any level word outside `[data-level]` / `[data-stage]`. G2-c is case-insensitive, scoped to noun uses, with a board-name allowance | §8.7, §8.10, App. S, §9.3, §9.7 |
| R2 phase order | **Phase E (Ear levels) now runs before the screens.** An interim Ear state is specified anyway, and a phase-2 test renders Ear with no level source | §11, §3.6 |
| R3 pathMastery | Defined on the cap: strengthen eligibility by item status (technique leaves the queue only at `keys12`, so all 12 keys keep working); fade becomes `stale` on closed steps (re-queued, keeps ✓ and seal); `mastered` → `closed`; the `speed` need is deleted; G1-g covers literals 4 and 5 in any comparison | §5.2 |
| R4 round size | **A sequential round (SPRT), 10–30 items, about 16–20 on average.** Simulated pass rates: 8.9 % at q 0.5, 80 % at q 0.75. **After a fail, readiness must hold again on fresh trials, with a 3-day cooldown.** The cumulative harness target is false promotion < 10 % within 90 days at q 0.5, retries included | §3.3 |
| R5 grouping | A round at tier t draws only from exercises placed at t. Thin tiers group with their upper content-bearing neighbour, and a group pays its top tier **once**. A tier with no content of its own is never awarded separately | §3.4 |
| R6 legacy Ear | **Legacy evidence gives "Level N ready", never a level.** `basis: 'legacy'` and Ear provisional are removed | §10.1 |
| R7 the 7 steps | Facts corrected: `fret-chords` 6–7 and `fret-scales` 5 are bass content that duplicates `bass-shapes`, so they leave Ear and are **linked** to `bass-shapes` 1–3 by concept id and hidden. `string-notes` 1–4 is bowed-string content (`forPlays: ['strings']`), so it is **hidden** while no course offers strings. `inCourse` is fixed so an instrument-tagged or untagged instrument-geography step is never Ear. A guard is added | §3A.5, §9.8 |
| R8 H2 §1.14 | A-H2-4 now **states the widening**: H2 §1.14's "never write" sentence and its first guard are struck and replaced by the §3A.2 routes. G8-h is rewritten | §13, §9.8 |
| R9 E0 buildable | **Phase E0 = AF B.4** (`played` channel, shape-key `channelSeen`, seed high-water, `defaultChannel` rewrite, demo rule) plus the event channel. `ear-fresh` / `page-sight` are written only for novel takes, so **a transposed repeat is `ear-known`**. `drillEvents` gains `ch` at its three call sites | §3A.1, §11 |
| R10 guard false positives | Fixed with fixtures: the G2-e degree allowance; G2-h scoped to item-status contexts; metal decisions (puzzle medal renamed; frame colour, Wordle colour and gems allowed); typed label wrappers for G2-i; G4 Touch-family titles in `[data-touch]`; G1-f scoped (game `tierOfRating` → `eloToStage`); G7 step allowances | §9 |
| R11 inventory in doc | v1 §8.1–8.5 re-inlined with every correction; Appendix S holds the scan definitions **and the classified line lists** | §8, App. S |
| m1 | Drift fixed: generate.ts:6509–6510, Drills.tsx:2593, path.ts:1124, ladder.ts:185 | throughout |
| m2 | The rating readers are named | §10.2 |
| m3 | The constraint `toneturn_profiles_course_levels_shape` is altered; the cleaner drops `jazz` and `exam` and adds `drums` | §10.2 |
| m4 | Step 3 uses a jsonb predicate | §10.2 |
| m5 | Daily peers key on the existing `band` (same band, same day). The Ear ±1 filter is dropped | §10.2 |
| m6 | A seeded-cap mapping table, with a no-level rule | §3A.4 |
| m7 | Release holds under max(N at the last course level-up, N now) | §2.3 |
| m8 | `stageAFrozen` storage and merge; provisional compares against the shown level at the epoch | §2.2, §2.9 |
| m9 | `secured` stated truthfully, with n ≥ 5 required | §5.1 |
| m10 | The Ear hint is hidden everywhere until the reliability gate | §2.4 |
| m11 | The Ear seal rule | §5.3 |
| m12 | A-TV-1 extended: `almost` → `near` alias, the step reference, the teacher line governed by TV's privacy floor | §13, §4.4 |
| m13 | DA lag restricted to the counted set; lag 0 before the first take | §13 |
| m14 | Badge conflicts resolved, deferring to SPEC-BADGES | §6.12 |
| m15 | `LevelName` / `StageName` added | §2.1 |
| m16 | The G7 step allowance; stageC renamed | §9.7, §8.10 |
| m17 | `EAR_TIER` duplicate ids resolved | §3.4 |
| m18 | Seeded copy per source | §3A.4 |
| m19 | A course rise to Level 0 is silent | §2.8 |

### 0.32 Changelog v12.17 → v12.18 (final minor pass after the clean round 23)

| Item | Change | Where |
|---|---|---|
| m1 revisit | stateless: a spec is done per row, a Harris option per option, by today's completion test over that row's or option's drills only (`levelStars` ≥ 3 for the hub, 2 clean keys for the coach); no "was blocked" field; a level open on every row from the start needs each open row done (intended) | §15.2 "Rows for level items", C23, fixture (10) |
| m2 C4 | folded into C28 (`levelDone` only for an edge with no pick) | §15.8 |
| m3 C22 | playing-source edges other than rows 1–3 only; a `level` tick never meets a musical edge | §15.8 |
| m4 variant (c) | `-27` / `-28` closed on both rows in ≥ 2 keys, `-29`'s triads in inversions at target (not closed) in 3 keys: the hub and coach serve `-29`, nothing of `-1…26` | §15.6 |
| m5 test gap | `og-strengthen-gated` case 4 three-key: behaviour right, test still to write | §15.6 |
| m6 citations | Drills.tsx:1599 (`coachStart`); `CoachSave` at coachRun.ts:20 | §15.2 (b), C23 |

### 0.31 Changelog v12.16 → v12.17 (review round 22 on §15; main-session decisions)

| Item | Change | Where |
|---|---|---|
| M1 picked edges without a key | a picked edge, non-keyed, needs its picked items closed in ≥ 2 keys; `levelDone` only for an edge with no pick; class H (2) points to §15.3.1; split-row fixtures with the major picks closed in 3 keys (minor row stays blocked) and a triads-only learner (gets `-29`'s 7ths); C28 | §15.3.1, §15.2 (b), §15.6, §15.8 |
| Minors | (1) C27: gate.ts `kind: 'level'` gains `group` / `specIdx`, `ctxOf` passes row and kind; (2) C23: the Drills.tsx family-switch changes (:1582, :1601, :1632, :2300, :2357) and fixture (11); (3) the hub / coach split-row learner has no `drillStart['k-cadlib']` (or uses `k-cadlib-4`); (4)–(5) C26 (1) and (3) done in 0.151.3 (`66b2b2e0`), `og-strengthen-gated` case 4 done, pathMastery.ts re-cited (:243–270, :253, :258, :263); (6) a narrowed level is offered again for its blocked specs once their edges are met, fixture (10); (7) the spec's row is `rowOfClass(classifyOption(…).cls)` (tonality.ts:193) | §15 |

### 0.30 Changelog v12.15 → v12.16 (review round 21 on §15; the reviewer's fixes)

| Item | Change | Where |
|---|---|---|
| M1 rows | `kind: 'level'` carries `group` and `specIdx`; a level of a family with per-row edges is evaluated per spec on its own row (`rowAdmits(classifyOption(…))` or the cadence's `minor` flag; either row when a spec fits both); blocked only when no spec is allowed, else served narrowed; the redirect takes the first unmet edge of the first blocked spec; C26 (3) `strengthenGate`'s row (pathMastery.ts:249); C23 per-spec rows for the hub and coach; `og-strengthen-gated` (4) and `og-cadlib-first` split-row variant | §15.2, §15.2 (b) class H, §15.4, §15.6, §15.8 |
| Minors | `drills.hub`, OG-2a and fixture (1) use class H's wording (the source level the edge names; the plan.ts:236 fallback kept); Harris levels narrowed to their allowed options, redirecting only when none is (fixture (9)); the coach orders keys at target on an earlier day first while serving a redirect source (fixture (7)); `CoachState.origin` saved in `CoachSave`, the return re-running class H (fixture (8)); C26 marked not done; citations plan.ts:228, :374 | §15 |

### 0.29 Changelog v12.14 → v12.15 (review round 20 on §15; the reviewer's fixes)

| Item | Change | Where |
|---|---|---|
| M1 coach redirect | a source of an unmet rows 1–3 edge on the redirect chain is not done until the edge is met, even when `solid`; with no allowed next level the coach stays and goes through keys (coach.ts:664); after the edge is met it returns to the original family's level; `og-hub-source-family` (7) `k-cadlib-27` → `-28` and (8) `g-jazz-1` → `g-cadlib-11` across two days | §15.2 (b) class H, §15.4 `coach.start` / `coach.next`, §15.6, §15.8 C23 |
| Minors | class H (2) limited to the redirect, today's all-done fallbacks and `walk` / `resumeAt` kept; the redirect target is the source level named by the edge (recursing), and a coach redirect to another family starts a run there; the coach's warm-up side (coach.ts:275–281) gated at OG-1; citations (gate.ts :45 / :100 / :25, plan.ts :233 / :240 / :256 / :266 / :281 / :282 / :288); C23 built as a wrapper; C26 remaining: the `'strengthen'` selector id (pathMastery.ts:257) and the closed-and-due bypass (:254) through `canOffer` with `e4: 'due-closed'` | §15 |

### 0.28 Changelog v12.13 → v12.14 (review round 19 on §15; the reviewer's fixes)

| Item | Change | Where |
|---|---|---|
| M1 order | class H keeps today's `currentLevel` / `coachStart` (catalogue order, background, skilled, resume, placement); one change: a level blocked by an unmet rows 1–3 edge serves the blocking source's first allowed, not-done level in catalogue order (same family or another, recursing); `coach.next` = the next catalogue level the gate allows; `offerRank` a tie-break only (`orders: 'offerRank'` removed from the hub and coach rows); `og-interim-floors` holds for every edge-free family | §15.2 (b), (c), §15.4, §15.5, §15.8 C23 |
| M2 `drillStart` | skips exactly as today; only sources of an unmet rows 1–3 edge are served below the start; `og-hub-source-family` (4) placed at `k-cadlib` 12, (5) placed at `k-sharm` 21, (6) `scales-4` stays | §15.2 (b), §15.6 |
| Minors | C26 done in 0.151.2 (`d05360f9`), `e4` open; `strengthen` gated since 0.151.2, its unit the drill (per-drill closed / due = E4 (i)), out of class D's "none" and `og-interim-floors`' equality; §15.8 re-based at 0.151.2 (header, C5 :141–147 / :146, C6 :231–232, C21 :256 / :234 / :238, C24 :913 / :204, `strengthen` :219 / :265 / :228 / :243–261, App.tsx :3582 / :3676 / :3830); done = `levelDone` (hub, plan.ts:228) / `solid` (coach, coach.ts:224) | §15 |

### 0.27 Changelog v12.12 → v12.13 (review round 18 on §15; the reviewer's fixes)

| Item | Change | Where |
|---|---|---|
| M1 `strengthen` | closed, due items through E4 (i); every other pick (new keys, items of Placed / `tested` or level-ticked steps not closed on own takes) through `'plan'`; rows 1–3 from OG-1's hub change; named in `og-cadlib-first`; `og-strengthen-gated`; C26 | §15.2 (b) class D, §15.4, §15.6, §15.8 |
| M2 hub and coach | current level = first allowed not-done level in `offerRank` order; `drillStart` only for levels with no explicit edge; a rows 1–3 block serves the blocking source's current level, same family or another; a done level never re-served; `og-interim-floors` exception; `og-hub-source-family` (placed pianist → `k-cadlib-27`; `g-cadlib-11` done → `-12`); `og-cadlib-first` placed variant; C23 | §15.2 (b) class H, §15.4, §15.5, §15.6, §15.8 |
| Minors | `OfferCtx.e4` (required with `'retained'`) and the verdict's `'retained-due'` / `'retained-q17'` / `'retained'` (C25); assertion 2: E4 (iii) keeps musical edges; C21: non-due closed cells stay listed, closed decided on the full cell (0.151.2 partly done); C24: week coverage counts only gated rungs, `key.week` / `today.week` marked partly gated; default-chain wording (§15.3.1, OG-1 deltas); §15.8 re-cited (C2 :110, C3 :189, C4 :173–177, C6 :224 / :230, C11 :895 / :752); A-H2-9 due checks of closed items only | §15 |

### 0.26 Changelog v12.11 → v12.12 (review round 17 on §15; main-session decisions)

| Item | Change | Where |
|---|---|---|
| M1 closed reviews | E4 (i) = due measurements of **closed** items, always served whatever their edges; a not-closed item's due cold check follows its edges (not offered, so not due: no miss); C5 corrected to 0.151.1 and split; C21 (`keyMatrix` keeps due closed cells); `og-closed-review`; A-DA-OG reworded | §15.2 E4, §15.6, §15.7, §15.8 |
| M2 rows 1–3 scope | only `key.session`, `key.matrix` and the new daily workout (class K) enforce rows 1–3 until OG-1 has fully landed; hub and coach (class H) and other drill selectors (class D) apply no edge; rows 1–3 in hub and coach ship only with C23's source-family serving; `og-hub-source-family` (the "well" `g-jazz-4` guitarist) | §15.2 (b), §15.4, §15.5, §15.6, §15.8 |
| Minors | §15.8 re-based at 0.151.1 (C13 partial, C18 / C19 done, C7 the chain switch and its code comment, C11 open, C20 the `g-jazz-4` / `cadences-7` edges to build, C22 `tech:` sources in `conceptStepOf`); interim chain evidence (1) strict `<`; row 19 and §15.1 "Never evidence" reconciled with the path's playing-source rule; every §15.4 selector in one class of §15.2 (b) (46); row 14 in the code's form (no default chain in drill selectors until OG-2b) | §15 |

### 0.25 Changelog v12.10 → v12.11 (review round 16 on §15; main-session decisions)

| Item | Change | Where |
|---|---|---|
| M1 drill selectors | until OG-2b no playing-source musical edge applies in drill selectors (today's behaviour exactly; only rows 1–3 enforced there, the audit's drill `OWNER_MUSICAL` pairs too wait); the path keeps them as today; row 13's drill use moves to OG-2b with the confirm take; C18 restated ("never capped by a tier floor"); the legacy stamp reads only the edges the selectors apply; `og-playing-source` (new drummer non-empty, `voicings-2`, the Touch dose, `voicings-3` in progress) and `og-interim-floors` | §15.2 (b), §15.3.2 row 13, §15.5, §15.6, §15.8 C18, §15.1 |
| M2 taste per pick | each catalogue pick checked, earlier picks met; beyond only for the tier ceiling or a rows 1–3 / `OWNER_MUSICAL` edge; synthetic and non-catalogue picks never; the card labelled when any pick is beyond; `tierOf` / `areaOf` = the maximum; `g-jazz-4` ← `g-cadlib-13` (row 1); `og-taste-labelled` with no-label fixtures for new guitar, drums and Ear learners and the guitar "well" label | §15.2 E3, §15.3.2 row 1, §15.6 |
| Minors | the walk fixture needs two confirms; the walk prefers ticked or Placed sources (lowest tier on an OR edge) and falls back to the first unmet source in graph order, served as the ordinary next step; ticks with bits under the new prefix `ax:all:tickb:8:<k>` (no schema marker); `start.taste` / `start.real` never write `entered`; `OWNER_MUSICAL` v1 = 7 pairs (pathPrereq.ts:27, :32, :34 ×2, :101, :102, :109); the chain's tier before OG-2b is the legacy floor; `opensAt` :587 and §15.4's per-file line bases | §15 |

### 0.24 Changelog v12.9 → v12.10 (review round 15 on §15; main-session decisions)

| Item | Change | Where |
|---|---|---|
| M1 taste | the E3 waiver only when the `'plan'` verdict fails; takes credited (`ItemState`, `EarTrial`, XP, minutes, badges, own evidence), no `entered`; entry items stay offerable; "never re-offered" and "before any measured take" dropped (a waived item waits for the gate); the label only on waived items; `og-taste-labelled` rewritten with the keys "a bit" fixture; Q-OG-6 restated | §15.2 E3, §15.4, §15.6, §14.2 |
| M2 playing sources | until OG-2b, musical edges with a playing source (row 13, row-8 / row-12 playing sources) keep today's semantics (✓ or Placed source, `drillStart` above the source); rows 1–3 stay enforced; at OG-2b a measured confirm take (E3) replaces it; DA §3.6 / A+ "never served" relayed; `og-playing-source`; `og-interim-floors` extended | §15.2 (b), §15.5, §15.6, A-DA-OG, §14.1 |
| M3 code | C18 `daLearner` floors and the Time / Touch doses; C19 `dose.sight`'s level id | §15.8 |
| Minors | `OWNER_MUSICAL` precedence and default-chain exemption in `og-edge-class`; the deepest-source walk; lessons confirmed by their own replay, not `pquick`; the default chain a no-op in the matrix and hubs before OG-2b; `oc` in A-TV-OG; Q-OG-2's recommendation; keyIndex.ts re-cited at `bdfbb1b5`; C11 adds `'key.session'`; the PR sample sums to 300, and `da.dose` / `da.concept` / `review.dueClosed` probes kept out of the matrix cost; the tick decode threshold (≥ 10⁹) and pre-bits builds unsupported | §15 |

### 0.23 Changelog v12.8 → v12.9 (review round 14 on §15; main-session decisions; code 0.151.0)

| Item | Change | Where |
|---|---|---|
| M1 edge classes | every edge `musical` or `flow` by a mechanical rule (row, then source kind); flow edges accept level-covered (until OG-2b: the path's existing ✓); musical edges need own evidence, and a level-ticked or Placed musical source is served as a confirm check (`pquick` extended to level-ticked sources; technique sources served as the step); `og-flow-level`, `og-edge-class` | §15.1, §15.2 (b), §15.3.1, §15.6, A-DA-OG, A-LT-OG |
| M2 interim chain evidence | until OG-2b, default-chain edges also accept `drillStart`, `placedTier` and the legacy floor; retires per area at OG-2b; `og-interim-floors` adds the placed-at-T5 learner | §15.1, §15.3.2 row 14, §15.5 |
| M3 taste | `start.taste` (`tasteFor`), `start.real` (`realMusicFor`); E3 "A taste of what's ahead", once per course, never credited; `TASTES`, `REAL_MUSIC`, `JAZZ_TASTES`, `JAZZ_WELL`, `ALL_TASTES`, `CHALLENGES` in Trigger A; Q-OG-6 | §15.2 E3, §15.4, §14.2 |
| M4 shape | keyed by instrument, families, tier, rows; jazz, focus and block G licks as filters; `openUntil`, `pickAt`, `warmOf` kept in it; 32-entry cache; re-measured on 0.151.0 (piano warm median ≈ 0.75 s, p90 ≈ 2 s); PR matrix family on 18 learners per instrument (≈ 35 s wall), the rest of the PR sample unchanged; the full matrix run nightly (≈ 15 min wall) | §15.6 |
| M5 legacy stamp | `legacy` only when every musical edge is met at migration; E4 (iii) never waives a musical edge; `og-cadlib-first` learner has no cadence takes, plus a legacy variant | §15.1, §15.2 E4, §15.6 |
| Minors | `planned` registry entries; the real card components and `og-cards-assert`; Trigger A only on selection; glob exemptions and the count committed at OG-0; `todaysItems`; `SELECTORS` exist, `OFFER_EXEMPT` exist and trigger; `daily.sets` chips E1 and `BAND_TIER`; tick bits `yyyymmdd * 64 + srcBits` and `newlyTicked` upgrades; E4 (i) without `entered`; `entered` on the first `EarTrial`; the interim cap; `g-cadlib-13` ← `g-jazz-1` row-free and the "at least one source" rule; `pickAt`, `warmOf`, `plus2` floors and `minDiff` for path games only; the `oc` digest at 150–185 bytes, in the drop order and the disclosure; `og-level2-never-t8` by base; `pickProbes`' fallback in `'plan'`; the teacher drill's added forms in `'plan'`; OG-2a lands with OG-1; relays; `entered.by` widened; `og-path-own-evidence` on tiers ≤ 3 | §15 |
| Code | §15.8: the spec follows graph.ts / gate.ts where they are right; C1–C17 list what the code must change | §15.8 |

### 0.22 Changelog v12.7 → v12.8 (review round 13 on §15; main-session decisions)

| Item | Change | Where |
|---|---|---|
| M1 registry | + `repertoire.next` (`repGoal`, `repGoalFor`), `encore.featured` (`pickTodayPhrase`), `games.open` (the App.tsx:2895 `tierFor` closure), `games.social`, `lessons.next` (`nextLessonId`), `daily.sets` (`weeklyPuzzle`, `dailyPuzzle`, `dailySet`), `licks.inKey` (`freshInKey`), the studio's default level, `key.week`; the scan covers `src/**/*.{ts,tsx}`, every named binding, catalogue readers, pool-parameter selectors (by name + selection syntax) and picking callers, with no type clause; `assertOffered` and `assertShown` with `<OfferBrowse>` are the backstop | §15.4 |
| M2 own evidence | explicit edges only by the item's own evidence; the tick `src` (`'level'` excluded); keyed edges on non-keyed targets (≥ 2 keys, any, or the level's own closing rule); fixture `og-path-own-evidence` | §15.1, §15.2 (b), §15.3.1, §15.6, A-LT-OG |
| M3 E4 | E4 = entered items (stamped `entered`); measurement looks and Q17 cells waive (a) and (b) with no bound; continued practice bounded by the no-stacking cap | §15.1, §15.2, A-DA-OG, A-H2-9 |
| M4 order | the gate filters and keeps input order; H2 §1.7a's draw, DA's ties and the key session decide inside; `offerRank` only for selectors without a rule | §15.2 (c), A-DA-OG, A-H2-9 |
| M5 interim | OG-2a keeps every legacy floor (`opensAt`, `*_FROM_TIER`, `MINOR_FROM_TIER`, cross-rhythm, `styleRungTier`, `minDiff`, `minTier` / open Stage / `tierAllowed`) as the gate's (a); replacements only at OG-2b; `og-interim-floors` | §15.3.2, §15.5 |
| M6 teacher | no `canOffer` on the teacher's device; `offerCeil` in the student's digest; the "Beyond" tag only; "Needs first" on the student's side; suggestions E2; `focusSuggestions` under `teacher.today` | §15.7 A-TV-OG |
| M7 budget | shape once per instrument at T8, ceiling-independent; measured costs table; PR 300 stratified learners (≈ 55 s single-thread, ≈ 20–25 s wall, budget 60 s, fail at 90 s); nightly full grid (budget 30 min); `closedIndex` | §15.6 |
| Minors | `og-level2-never-t8` on `entryCeiling` + nothing ≥ T5; E4 by the second non-empty tier; E1 without app-chosen links; OG-0 parity rows and expected deltas (Harris `keys: 'same'` at OG-0); level-covered and `passedBy` wait for a level source; the default-chain window [t − 1, t]; `cadences-7` ← `cadences-3` \| `k-cadlib-27` (minor triads); shape / layout / in-item builders exempt, one id per function; SM's `ready` in the base; card-less pieces, `RepTier`, licks in Repertoire; coach start and climb on allowed levels; no explicit edge points up a tier; A-LT-OG wording; E2 vs SP §2.6, the Arcade cap, §15.2 (0), `keyWeekCoverage`, per-source key counting; guard phases | §15 |

### 0.21 Changelog v12.6 → v12.7 (the one offer gate; owner directive 2026-11-30)

| Item | Change | Where |
|---|---|---|
| Gate | `canOffer(item, learner, ctx)` in `src/engine/offer/gate.ts`: availability (unchanged), (a) tier ceiling per area, (b) prerequisites, (c) ordering; `offerFilter`, `offerSpecs`, `offerRank`; exceptions E1 browse, E2 teacher, E3 tests, E4 retained, each labelled | §15.1, §15.2 |
| Graph | One prerequisite graph (`offer/graph.ts`, `edges/*.ts`): AND of edges, OR inside an edge, key rules (same-or-transfer, any-2), conditional beginner edges, the default chain (nearest lower available level, at most one tier down, level-covered), explicit families, the `variant` edge for rubato then tempo; the guard `offer-gate-family-coverage` | §15.3 |
| Inventory | 22 prerequisite and tier mechanisms of HEAD `d64a34ad`, each mapped (cadence flow, Harris, HS, `rungReady`, `openKeyRungs` tiers, tier constants, `styleRungTier`, `STEP_PREREQ` / `FLOW_PREREQ`, `BEGINNER_PREREQ`, `GAME_PREREQ`, game Stages, `REP_STEP_PREREQ`, `LADDER_AFTER`, `ladderPrev` / `prevLevel` / `measuredPrev`, `passedBy`, intake `PREREQ`, `SUB_PREREQ`, `opens-later`, Placed steps, in-item stages, the free take, the jazz pack) | §15.3.2 |
| Registry | 42 selectors with file:line and call sites; `offer-gate-registry` (a static scan closed in both directions, plus `assertOffered` in dev and tests) | §15.4 |
| Migration | OG-0 (graph parity) → OG-1 (callers switch; `rungReady` → `offerSpecs`) → OG-2 (tier ceilings; the interim single tier until PM phase 1) → OG-3 (old tables deleted, G1-p); behaviour changes listed | §15.5 |
| Tests | `offer-gate-property` (generator, assertions, PR ≤ 90 s, nightly ≤ 25 min), `og-cadlib-first`, `og-level2-never-t8`, `offer-gate-tiers-complete`, `offer-gate-exceptions` | §15.6 |
| Amendments | A-DA-OG, A-TV-OG, A-LT-OG, A-BADGES-OG, A-SM-13, A-H2-9 | §15.7, §13 |
| Questions | Q-OG-1…5 | §14.2 |

### 0.20 Changelog v12.5 → v12.6 (final minor pass after clean round 12)

| Item | Change | Where |
|---|---|---|
| m1 status | `AreaLevel.status` gains `'placed-only'`; a §6.2 row that takes precedence over "placed (Ear)"; A-SM-12 (no "Next to work on", no solid radar) | §2.2, §6.2, §13 |
| m2 licks | new = fewer than 3 keys clean at the start tempo and none at target (exactly 0 stars); learning ≥ 1 star; near; closed | §5.1 |
| m3 course records | Area readers skip `area = '*'`; course readers read only `'*'` and render the course name; fixture `pm-levelup-course-record` | §2.8, §6.11, §6.18, §6.21 |
| m4 step 2b | Catches `data_exception or check_violation` (class 22); an out-of-range birth year is ignored before the main UPDATE; dry-run lines | §10.2 |
| m5 placed-only | One definition in §3.4 (with the no-placement case), cited by §2.3, §3.2, §9.10; "area", not "area or tier"; never offered a round below `placedTier` | §2.3, §3.2, §3.4, §9.10 |
| m6 rounding | The ± 1-day band is whole-day rounding; effective bound ≤ 31 days | §3.3 |
| m7 hygiene | TV v32.4, DA v16.5 (`d381fe0a`) re-pinned; closed relays removed; size guard `pm-levelup-row-size` | header, §2.8, §13, §14.1 |

### 0.19 Changelog v12.4 → v12.5 (review round 11; main-session decisions)

| Item | Change | Where |
|---|---|---|
| M1 SOCIAL | A-SOC-PM-3: `toneturn_set_profile` accepts a birth year only when the stored one is null or the new one is younger; full SQL; dry-run lines. A-SOC-PM-2: step 6b writes `toneturn_activity_kind_check`. SOCIAL §9.1a has no other PM amendment (A-SOC-PM-1 satisfied) | §10.2, §13 A-SOCIAL |
| M2 placed-only | One status: a placed-only area is a content gap; Ear-MAP-2 warns (blocks that area's levels) and never fails the build on it; `material-top` only for an area with a level; fixture `ear-map-2-improv`; status row | §3.4, §3.5, §9.10 |
| m1 relay | One clean A-DA-COV block for DA to adopt verbatim (working tier, open, least-covered first, never stopping, 5 picks per area segment per session, Improvisation has no working tier today); v11 relay deleted; §14.1 after §14 | §3.2, §3.3, §14.1 |
| m2 open | "Offerable" for a tier → **open** (first unit holding an eligible exercise reached; serves every exercise); the harness reads it the same way | §3.2 |
| m3 seal | A ticked technique node counts as done; G5 fixture | §5.3 |
| m4 majority | Placed-only areas leave N until they have round-eligible content; formula and example | §2.3 |
| m5 bounds | Time gate: population median ≤ 30 days; marginal band (29–31 days; liveness ± 0.3 points) with the marginal cells listed | §3.3 |
| m6 licks | `lickStatus` readers mapped: Path stars, "known" = 3 keys at target, displays, TV `leaveMeasured` (relay A-TV-2) | §5.1, §8.2, §14.1 |
| m7 LevelUp | Record `{ id, course, area, from, to, at, day }`, course id `<course>:*:<to>`, union by id with earliest `at`, never trimmed; A-SM-11 | §2.8, §13 |
| m8 | 7.06 % in the table, 7.1 % lifetime; harness wording; `pathstep:${tickKey(course, id)}:pquick`; G4 and `unseenChanges` in the archive scope; header HEAD | §3.3, §5.1, §8.11, header |

### 0.18 Changelog v12.3 → v12.4 (option (d), main-session decision)

| Item | Change | Where |
|---|---|---|
| Readiness threshold | P(q ≥ 0.70) ≥ **0.8 for tiers with ≥ 5 eligible exercises**; 0.9 stays for ≤ 4. Rationale: readiness, not the round, held back large tiers; 0.8 dominates 0.85; (c) rejected for subset-practice false promotion | §3.2, §3A.4, A-H2-7, G8, G5-th |
| Re-measure | 40 000 per cell. Dense liveness at 180 days: **27 / 32** (5 stated exceptions, all 3-choice, 86.4–89.8 %). |E| = 6 time gate: 162 / 216, **every dense cell holds**. False promotion ≤ 7.1 % (subset practice ≤ 0.34 %). Learning ≥ 94.0 % | §3.3 |
| Relay | None needed: no other spec quotes the 0.9 threshold | §14.1 |

### 0.17 Changelog v12.2 → v12.3 (dense-cell choice rule; LT v2.9–v2.11 relay; pins)

| Item | Change | Where |
|---|---|---|
| Options (c), (d) | Measured at 20 000 per cell on the dense liveness, time and learning cells and on every false-promotion gap cell, including new subset-practice cells. (c) unit-limited readiness: dense liveness 17 / 32, false promotion on subset practice 7.0 % (base 0.08 %). (d) 0.8: 22 / 32, dense |E| = 6 time all hold, false promotion ≤ 6.8 %. (d) 0.85: 19 / 32. Learning ≥ 94.1 % in all | §3.2 |
| Choice rule | Neither qualified (every dense liveness cell ≥ 90 %), so **(b) + (a)**: the liveness horizon is 180 days (dense 22 / 32 at 40 000; 10 stated exceptions at 83.9–89.9 %). The dense time failures are stated exceptions. §14's question is closed | §3.3, §14 |
| LT relay | v2.9–v2.11 / v3.10–v3.12: the structural `u<n>` unit scope (`game:u<n>:`, `review:u<n>`, `~u<n>p<k>`) with a two-way guard; FNV-1a over the tick key; tick-key save keys; post-render `newlyTicked` writes; `pquickCount` class `rebuilt`; the render seed from step id and `pquick` count; `testsDone[courseOfInstrument(…)]` | §5.1, §5.3, §2.2, §10.1 |
| BADGES relay | §5.1 names `lickStatus(l, inst, items)` in place of `lickStars` | §5.1 |
| Pins | TV v32.3, DA v16.4, BADGES v13.8, SOCIAL v2.6, LT v2.11 / PL v3.12 | header |

### 0.16 Changelog v12.1 → v12.2 (coverage rule by measurement; DA rounds 2–3; TV v32.2 relay)

| Item | Change | Where |
|---|---|---|
| Coverage rule | **Least-covered-first on the working tier, never stopping** (`bal`), chosen over stop-at-coverage (`uc`: liveness 1 / 48), bottleneck-first by effective trials (`kish`, 5 picks or a 40 % share: ties `bal`) and by lower bound (`lb`: collapses liveness). `bal` and `kish` reach the ceiling of equal practice | §3.2 |
| Working tier | The next tier or group above the level with content (§3.4 grouping); rules for a null level and a placed area; never a higher tier (DA round 2 major 2) | §3.2 |
| Figures | v11's `bal` figures (40 000 per cell) are restored, with dense / sparse splits: liveness 18 / 48 (dense 16 / 32); time |E| = 3 dense 95 / 96, |E| = 6 dense 82 / 96; learning ≥ 93.0 % | §3.3 |
| Trade-off | The dense failures are readiness speed at |E| = 6, not coverage; they go to the main session with measured options (180-day horizon: dense 23 / 32) | §3.3, §14 |
| No-content tiers | An area or tier with no round-eligible exercise is a content gap with a **placed-only status** (Improvisation T1–T3: `call-response` is two-choice); two-choice rounds rejected (unmeasured; two-choice evidence inflates readiness) | §3.4 |
| LT v2.8 / PL v3.9 relay, pins | `tickKey` for the durable ✓ (course-qualified unit-scoped ids, `~`); the `stepSession`-only session id with `[a-z0-9.~-]`; the render-time "Quick check" / "Practise" label; `testsDone` stops the coach probe and starts unplaced families at level 1. Re-pinned to TV v32.3, SOCIAL v2.4, LT v2.8 / PL v3.9; DA v16.3 / BADGES v13.6 are mid-pass, so PM keeps DA v16.1 / BADGES v13.4 | header, §2.2, §3A.8, §5.1 |
| TV v32.2 relay | The cadence builder is a tool with no effort credit; `perform` is a forbidden source; the `read:` / `clock:` fixtures move to `tv-perform-folded` | §3A.1 |
| Relay | A-DA-COV wording for DA (working tier, least-covered-first, never stopping) | §14.1 |

### 0.15 Changelog v12 → v12.1 (review round 10; main-session decisions)

| Item | Change | Where |
|---|---|---|
| M1 relay | Every line of docs/RELAY-LEVEL-TEST-TO-PM.md is applied, at **LT v2.7 / PL v3.8** (they landed during this pass): `areaFirstTier`; `drillStart` outcomes in `ax:<inst>:starts:4:<k>` read by `drillStartOf`; the `step-<mode>-<stepEnc>-<ts36>` id; the quick check passes on all of the row's `total` items (≥ 2); a topic step stays placed until ✓ **and** an own answer; `ownAnswered` class `rebuilt` (the settings-blob merger and `drillStartPending` dropped); the `pquick` quick-check ✓ and "Quick check" action; one ticked carrier `ax:all:ticked:8:<k>` and `ax:all:marks:8:<k>` (FNV-1a); placement rows gain `low` / `asked`; `quickPassed` class `rebuilt`. Re-pinned to LT v2.7 / PL v3.8, TV v32.1, DA v16.1, BADGES v13.4, SOCIAL v2.3 (the versions committed by the end of this pass) | §2.2, §3A.8, §5.1, §10.1, header |
| M2 coverage | A-DA-COV targets **current level + 1**, only when offerable, serving under-covered exercises until each meets n_e ≥ 6 on ≥ 2 days, then stopping (`GAPMODE=uc`). Time, learning, liveness and two-course cells re-run (652 cells, 40 000 each). Liveness now holds in 1 of 48 cells; 47 accepted exceptions at 52.8–88.2 %. Time gate: 134 / 216 cells hold at |E| = 3, 89 / 216 at |E| = 6. DA wording is an open relay | §3.2, §3.3, §14.1 |
| M3 seal | One seal rule in §5.3: every required step closed or done for the seal. A game step counts once introduced; bonus steps are excluded. §5.1, §5.2 and §5.3 use it. G5 fixture | §5.1, §5.3 |
| M4 G1-j | Planned migrations ≥ 20261231000000 only. The live 20261221 / 20261230 league files are out of scope, and SOCIAL S1 replaces their body | §9.1, §9 scope |
| M5 G8-i | The R5 fixture follows device-bound resume. "Unless already shown as a pass" is added to the warm and retry merge lines and to the Offered row | §3.3, §9.8 |
| M6 changelog | Pre-release entries sit in a marked `CHANGELOG_ARCHIVE` block. The extractor and the guards skip only that block; a guard checks it is never rendered | §8.11, §9 |
| M7 Month in review | Reads every `LevelUp` in `ax:<course>:log:level` for the month | §6.21 |
| Minors | m1 pins, DA re-pin, index rows. m2 SOCIAL pointers in §8.5 and §8.10; step 4 left to S1 from the live body. m3 AI cache: `promptVersion` in the hashed string, no schema change; prompt texts on the allow-list. m4 "הוצג"; one shared `notCounted` string. m5 G3-z patterns. m6 G3-bar allows the top level. m7 "XP is never a goal". m8 sticky `ItemState.targetAt`. m9 Home sheet only for due axes. m10 the k = 0 header. m11 Ear after-placement copy. m12 mock exams (R-exam), hand-map game cells, internal server keys, index.html and the manifest in scope. m13 harness simplifications stated, two-course figures updated. m14 `ts`, retention, legacy `cold`, merge-time `cold`. m15 content-gap summary. m16 sense-qualified retired words. m17 citations; §14.1 heading. m18 explicit source allow-list (relay) | throughout |

### 0.14 Changelog v11 → v12 (owner zoom-out decisions, 2026-11-30)

| Item | Change | Where |
|---|---|---|
| Decisions | §0.1a lists the owner's accepted zoom-out decisions: P1–P8, M1, M3–M7, M9, M10, Z4, Z6, Z9, Z10 | §0.1a |
| P1–P8 | "When you practise best": minutes only. One effort goal, in minutes. Records only from the BADGES §4 strip. Month in review: levels, minutes, days, badges. "Exercises at target tempo", a count that only rises. Projection on the technique key page only. Path bar "Level N · ≈ ABRSM M · k units left". Session-end order: level-up, then item or key, then weekly goal; volume is a chip | §4, §6.3, §6.6, §6.7, §6.9, §6.19–§6.24 |
| Unowned screens (Z10) | Activity tab, records, Month in review, the Today weekly card (host of the level line), Since your last lesson, session-end moments, PracticeDiary counters, Streak (no confetti), Home's measure sheet | §6.19–§6.27 |
| Measurement leftovers | §8.13 retires each one, with a guard: old domain names (12 sites, G1-n), rating differences (G2-l), the overall trend, plateau on rating (G1-o), "Recommended next" (G1-d), pooled accuracy (G2-m), best-day records (G5-idx), catalogue % and full bars (G3-bar), zeros (G3-z), bare שלב (G9.5, G7-he-bare) | §8.13, §9 |
| Practice | M1 source rule: games and tools never reach Path ✓, `subEvidence`, the frontier or `EarTrial`; writer-registry guard G8-m. M4 probe is a warm-up only. M5 effort-word Momentum. M7 hint decision row. M6 and M9 go to DA as A-DA | §2.2, §3.2, §3A.1, §4, §13 |
| Path closing (Z9) | Rules for lick (M3: shared statuses plus `keys12`), transcription, game ("introduced", never closed, done for the seal), bonus, repertoire and checkpoint steps | §5.1 |
| AI (Z6, M10) | §6.28: payload is levels, statuses, error tags and minutes; new terms only; `promptVersion` in the cache key | §6.28 |
| Guard scope (Z4) | src, sw-template.js, supabase/functions, new migrations, every catalogue in every locale, the glossary, the full rendered what's-new history. Per-locale retired lists filled. G2-j catalogue staleness defined. §8.11 corrected: old entries are no longer shown. A-I18N for GLOSSARY.md:87 | §8.11, §9, §13 |
| Server | PM main migration `20261231000000`; phase 7 last per SOCIAL's order. Step 6b drops `rank` from the activity CHECK. Step 7 leaves PM. Social bodies belong to SPEC-SOCIAL v2 (SOCIAL §9.1 applied) | §4, §6.13, §10.2, §10.3, A-SOCIAL |
| Old specs | Amendment blocks A-STATS, A-PC, A-TODAY, A-PATH, A-PR (extended), A-PS, A-CS, A-COACH, A-AI | §13 |
| Challenge rises | The exception cells keep difficulty rising (Elo working edge, Path opens by its own ✓, the tempo ladder). Harness check G5-ch | §3.3, §9.5 |

### 0.13 Changelog v10.1 → v11 (review round 9; main-session decisions)

| Item | Change | Where |
|---|---|---|
| B1 trial store | **`EarTrial`** in `ax:ear:log:trial:<area>:<t>` rows. Each trial records exercise, k, score, weight, aided, twoChoice, inRound, roundAnswer, cold, ch, ts and deviceId. Rows are unioned by id, sorted by ts, sharded at 24 KB and compacted. Retention: everything since the (area, t)'s last round, plus 400 older trials. Readiness reads only this store, never `withEvents`. Guards: `pm-ear-trial-fields`, `pm-ear-trial-survives-event-cap` (3 500 instrument events), `pm-ear-trial-shard`. Legacy proxy defined. A-SM-10 | §2.1, §3.2a, §10.1, §13 |
| B2 merge | **A shown pass is absorbing**: never reclassified as warm or retry, never revoked. A resume happens only on the starting device; other devices see that round as closed. Cooldown and retry come from the union of records. An offline first round inside another device's cooldown becomes a retry if not yet shown; a shown pass stands (accepted exception, fixture G8-i-c) | §3.3 round record, Abandoned, G8-i |
| M1 unit | An exercise is a **topic level** everywhere. §3.4 is recounted, with Theory and Improvisation rows; the largest real tier is |E| = 6. Time and learning gates run at |E| = 3 and 6 | §3.1, §3.4, §3.3 |
| M2 coverage | Every eligible exercise needs n ≥ 6 on ≥ 2 days, and **DA serves under-covered exercises first** (A-DA-COV, an open relay). Liveness gate (path-driven learner, ≥ 90 % within 120 days): holds in 18 of 48 cells; 30 accepted exceptions (65.5–89 %) | §3.2, §3.3, §13 |
| M3 contrast | A contrast is the exercise (topic level). The cold cap is 5 counted trials per exercise per 8 h, modelled in `gate15`, together with the offerable-day close (an abandon resumes on the next Ear day) | §3.2, §3.3 |
| M4 grouping | One rule: only tiers with |E| = 0 group. Single-exercise tiers are offered alone and reported as content gaps. "≥ half from hi" is deleted. Improvisation L1–L3 are offered alone; Sight-reading L4 is offered alone | §3.3, §3.4 |
| M5 G7 | The printed Step regex is `(?=\s*(?:of\b|[·:—–\/),.!?]|$))`, checked in node against every fixture | §9.7 |
| M6 G8-i | The away-8-days fixture now resumes (0 offerable days); the round closes only after 7 unblocked Ear sessions | §9.8 |
| M7 round rows | Sharded per area; finals older than 365 days are compacted to `{k, lastFailAt, lastPassAt}`; size test | §3.3, A-SM-10 |
| M8 | Rounds run only inside Ear sessions. Home may show a card that starts one. The "any course" claim is dropped | §3.3 Offered |
| M9 A-H2-7 | Rewritten to v11 (every eligible exercise, mean over all, exclusions, harmonic `n_eff`, the trial store) | §13 |
| Gates | `gate15`, 40 000 per cell, 992 cells: the 365-day gate holds everywhere (worst 7.0 %, gap 0.8); honest ≤ 0.14 %. Time-gate exceptions: 84 cells at |E| = 3 and 125 at |E| = 6, 6 of them with no median within 90 days | §3.3 |
| m1, m2 | `n_eff = min(Σ n_e / deff, |E|² / Σ (1 / K_e))`; only the mean p̄ is floored | §3.2 |
| m3 | The duplicate §3A.4 "Ear level test" line is removed | §3A.4 |
| m4 | The retry window is reset only by a pass at a tier ≥ the failed tier; warm records count for neither the cooldown nor the window | §3.3 |
| m5 | badges.ts:441 and audit7.ts:99 are added to §8.10a; G2-k matches `/צעדים\s+ה?ראשונים/` | §8.10a, §9.2 |
| m6 | Ear placed copy: "a short check confirms it", never "play" | §6.2 |
| m7 | "{n} stages closed" is hidden at 0 | §6.5 |
| m8 | Retry items are 17–28; P(ever ready) is 0–2.9 % | §3.2, §3.3 |
| m9 | G9.7 he takes up to 3 prefixes; the מדרג… and בהדרגה allowances stay | §9.9 |
| m10 | D8's seventh column now has a placeholder in every locale (native review) | D8 |
| m11 | Relays: A-LT-B-2, DA's PM pin, A-DA-COV | §13 |
| m12 | A take warms its primary skill's area only | §3.3 |
| m13 | path.ts:987 / :991 | §3A |
| Relay (LT v2.4 / PL v3.5) | Every updated PM line of docs/RELAY-LEVEL-TEST-TO-PM.md: the `mergePlaced` record with priors and `gone`; the Ear no-record rule; `ax:all:ticked`; the `stepLadder` order with `everTicked` and the quick-check ✓; frozen-unit rebuilds; the summary and re-test pointers; **§6.16 cites LT §4.6**, with "Not placed yet"; the §10.1 migration with field mergers and `migrated` priors; `rebuilt` field classes (A-LT-TV-2) | §2.2, §3.1, §3A.8, §5.1, §5.3, §6.15, §6.16, §10.1 |
| Spec library | `Doc status: canonical — …` line; SPECS-INDEX rows re-pinned to PM v11 | header, docs/SPECS-INDEX.md |

### 0.12 Changelog v10 → v10.1 (pointer pass before round 9)

| Item | Change | Where |
|---|---|---|
| Pins | TV v31.1 (`14f81d07`), SPEC-BADGES v13.2 (`0f4e9fb0`), SPEC-LEVEL-TEST v2.1 and SPEC-PLACEMENT v3.2 (`79191163`); HEAD `ece1bb33` | header, inputs, §3A.8, §10, §13 |
| D18 | PM is consistent: a finished level test pays 20 XP once per course per 30 days through a `test-xp` row (BADGES D18); the `test` row stays at 0 XP; PM adds no level-test XP, level-up or moment | §3A.8 |
| Relay | Every PM line of docs/RELAY-LEVEL-TEST-TO-PM.md: §1 Placed row, §2.2 Placed record, §2.6 `earPracticeTier`, §2.8 lower re-test, §3.1 Ear placement, §3A.4 `placementPriors`, §3A.8 level-test rules and voice row, §5.1 `placed` status, §5.3, §6.15 lower-start and re-test cards, §6.16 citations, §10.1 migration steps | as listed |
| G2-k | "Placed: First steps" (`placedLabel(0)`, §6.16) and the other Level 0 label renders are allowed | §9.2 |
| Open relays | The DA "daily unset" wording, BADGES P04 per course and SPEC-LEVEL-TEST's A-LT amendments are listed as open, not PM's | §13 |

### 0.11 Changelog v9 → v10 (review round 8; main-session decisions)

| Item | Change | Where |
|---|---|---|
| Ownership | **PM §3.3 is the only home of the round rules.** DA v15 points here and keeps the minutes | header, §3.3 |
| Cold rule | **Area-scoped.** No warm-up evidence in the round's own area in the past 8 h, nor earlier that local day. Warm-up evidence: that area's Ear-course takes, by-ear instrument takes that write Ear credit to it (§3A rows 2–6), and its level-test or placement takes. Another device's evidence makes a round `warm` at merge: it is discarded and does not count. A pending round opens the day's first session in any course. Two-course cost measured: median +3–6 days | §3.3 Offered |
| Item floor, clocks | No round on a day with fewer than **min(2, |E(t)|)** check-free eligible exercises. The 7-day close counts **offerable days** (the `offerableDays` field); item-blocked and carry-blocked days do not age it. The cooldown counts calendar days | §3.3 Offered, Abandoned, round record |
| Carried checks, waits, retry | An interrupted session's check pass becomes the first block of that course's next session, offered at that open. Waits are DA v15's measured bounds by load; "≤ 2 at 1×" is dropped. A retry is planned at 4.5 minutes | §3.3 |
| Abandon before item 5 | **Not free:** it counts as an abandon, so the next attempt is a resume and a second abandon is a fail | §3.3 Abandoned, G8-i |
| Time-gate exceptions | The sparse-schedule cells are **accepted exceptions: too few counted trials** (76 of 216 honest cells, medians 31–86 days, all with a median within 90 days) | §3.3 |
| R1 leftovers | A "First steps" site table (§8.10a): openers.ts ×7, the five *First.ts / voiceFamilies titles, badges.ts:439, improvRules.ts:165, the badges.ts milestone word. Targets "Getting started" / "יוצאים לדרך". New guard **G2-k**: "First steps" only as the Level 0 label. AiExplain.tsx:12–13 "almost" is fixed; G2-h now catches quoted status words in prose; ElementsGallery.tsx:49 is listed | D2, §8.10a, §9.2 |
| R2 eligible set | Readiness over **every round-eligible exercise** at the tier: each needs n ≥ 6 on ≥ 2 days, and the score is the plain mean over all of them. The round draws equally from all of them. "Available" is defined as E(t). Practised-subset cells are added: 0.0 % | §3.2, §3.3 |
| R3 round eligibility | `inRound` per `EAR_TIER` entry; written dictation is never in a round or in readiness. Floor min(2, |E|). Per-tier counts are listed, and |E| < 2 tiers (Melody L2, L4, L5; Harmony L0, L1; Rhythm L0, L3; sight-reading) are content gaps in Ear-MAP-2. Grouping applies only when |E| = 0 | §3.2, §3.4, §9.10 |
| R4 guards | G9.7 he pattern: "מדרג…" and "בהדרגה" are allowed by text; Roman-numeral and degree-digit en twins count as degree words; unpaired he strings are checked against the allow-list only. G7's Step lookahead is now `[·:—–/),.!?]`. G8-i: first round α 0.05, retry α 0.005 with ¾ truncation | §9.7, §9.8, §9.9 |
| R5 round record | Id `ear:<area>:<t>:<deviceId>:<startedAt>`. Status is a total order: passed > failed > closed > abandoned > open, and every field comes from the winning side. A same-day second first round is a retry. Its own `mergeAxisRow` branch, never trimmed. Fixtures added | §3.3, G8-i |
| R6 | Covered by the decisions above, including warm-up through Ear-credited instrument takes | §3.3 |
| Gates | `gate14`, 40 000 per cell, 692 cells. Worst 365-day false promotion is 6.9 % (gap 0.8); honest 0.16 %; single-exercise tier 3.3 %. Learning learner ≥ 92.9 % | §3.3 |
| m1 | Pins: DA v15 `95653a82`, TV v30 `d30e6fb6`, BADGES v13.1 `89afd4d0`; HEAD `5b7f8db9` | header |
| m2 | The stale v8 table inside the gate is removed | §3.3 |
| m3 | The missing sparse cell is in the exception list; the "quits at LLR < 0" wording now states the 5 cells with no median | §3.3 |
| m4, m5 | harrisLines.ts:62 is removed (phantom); "Quick Turns" → "Quick Neighbours" / "צלילי שכן מהירים" (moot if SPEC-BADGES replaces the file) | §6.17, S.3 |
| m6 | "קשת מלודית", not a bare קשת (bow / slur); "Tune set" / "סט רפרטואר", not a bare סט (set class). Native review | §1.1, §6.17, §8.10, S.3, G9.5 |
| m7 | The retry window is keyed per area since its last pass | §3.3 Retries |
| m8 | Check bias is stated and measured (0.15 %) | §3.3 Items |
| m9 | Per-locale retired words are folded into G9.6 | §9.9 |
| m10 | "≥ min(3, available)" is gone; E(t) is defined | §3.2 |
| m11 | `LEVEL_TERMS` gets a seventh column (grade-hint word) with values | D8 |
| m12 | The retry copy cites DA v15's 4.5-minute plan | §3.3 Copy |
| m13 | `deviceId` = install id; `localDay` = the starting device's `dayZone` day | §3.3 round record |
| Pointers | `flushTally` → the run lifecycle `endRun` / `detachRun` (TV v30) | §3A.8 |

### 0.10 Changelog v8 → v9 (review round 7; DA v12 and DA round-12 decisions; main-session decisions)

| Item | Change | Where |
|---|---|---|
| R1 readiness vs the round | **Readiness per exercise:** each exercise has its own record; an exercise is usable at n_e ≥ 6 on ≥ 2 days; ≥ 2 must be usable; the test uses the unweighted mean of their p̂ with a Kish-capped `n_eff`. The **round draws in equal shares** from the usable exercises. **Aided items are excluded** from readiness. Gap cells are added to the ship gate: practice q 0.55 / 0.6 / 0.8 against round q 0.5, plus uneven-exercise and good-day cells. **Minimal extra rule: stricter retries** (α 0.005 and ¾-bound truncation for any round within 365 days of a failed or closed round), chosen over the alternatives on the harness evidence. **`gate13`, 40 000 per cell, 568 cells:** the 365-day gate holds everywhere (worst: gap 0.8 at 6.8 %; honest 0.14 %); rising learner 92.6–100 %. Time gate on the **population median**: holds at ≥ 5 days a week with ≥ 10 a day; the sparse schedules are stated exceptions (31–81 days) | §3.2, §3.3 |
| R2 degree check | G9.7 is in fail mode for **he and de** only; the other locales run in report mode for native review (ja 度 and ko 도 are interval words). Fixtures added. The two he "graded" leftovers are inventoried: familyKeysGuitar.ts:80, familyBass.ts:333 | §9.9, §8.10 |
| R3 גרופטו | **גרופטו only for the real ornament** (7 lines). The arch becomes **קשת** (path.ts:1328, :1330); the change of direction **שינוי כיוון** (generate.ts:1829); the 3-note neighbour figure **צלילי שכן** (runCatcher.ts:33, gameTiers.ts:734). All are flagged for native review | D1, §1.1, §6.17, S.3 |
| R4 standards ladder | **"Set" / "סט" everywhere**: the lesson, the drill titles bassNiche2.ts:517–521 and badges.ts:885. G9.5's Step check is now a **classified list** plus G7's numbered patterns; "half step" / "חצי טון" never fire | §1.1, §8.10, §9.9, S.3 |
| R5 round record | A synced record per round, `{id, area, t, startedAt, deviceId, answered, score, llr, status, resumed, abandonCount, closedAt}`, merged per id: the most advanced status wins, and failed / closed / passed are final. A cross-device resume of an abandoned round counts as abandoned again. Two-device fixtures in G8-i | §3.3, G8-i |
| DA v12 | Cold rounds; round items only from exercises with no check due (H2:138); "Later" on a resumed round → a pick; picks open only under the cold rule; the 7-day close by date; wait ≤ 2 sessions at 1×; a **"Known from your playing"** node status (no XP, closed for the seal) | §3.3, §5.1, §5.3 |
| DA round 12 | **Cold rule by measured take**: no measured Ear-course take earlier that day, for rounds, picks, re-offers and every round card. **Exercise floor**: no round on a day with fewer than 2 ready exercises free of a due check. The "two declines → pick" good-day choice is measured: ≤ 0.18 % | §3.3 |
| m1 | Pins: TV v23 `2a5af9bd`, BADGES v13 `e4f321ad`, DA v12 `121ef08a`; HEAD `52e4f36b`; the src-unchanged claim is marked stale | header |
| m2 | §14: the 4-per-year cap is removed from Q1's note | §14 |
| m3 | AF is committed and named; EI is `SPEC-EAR-INTELLIGENCE.he.md`, "§4.6" = §4 item 6 | inputs, §2.4 |
| m4 | Time gate: the population median, honest P figures, "quits when losing" defined, the LLR < 0 policy reported | §3.3 |
| m5 | Voice fingerprint: relative to the first note | §3A.1 |
| m6 | What the fingerprint merges (direction, octave) and splits (family:level); shared lick banks keyed by material | §3A.1 |
| m7 | G7's Step lookahead accepts "," and "." | §9.7 |
| m8 | A-H2-4 qualifies H2 §1.14's third guard and keeps head-based sight-singing out of Ear | §13 A-H2 |
| m9 | Offer bound ≤ 2 sessions at 1× (DA v12) | §3.3 |
| m10 | One size figure (8 362 B) | §8.5 |
| m11 | `LEVEL_TERMS[loc].grade` is the grade-hint word; "Stufenleiter" (ladder) is a tier, not loudness | §9.9, S.4b |
| m12 | Twins are paired by object key | §9.7 |

### 0.9 Changelog v7 → v8 (review round 6; main-session decisions)

| Item | Change | Where |
|---|---|---|
| R1–R2 round redesign | **Dropped the 4-per-365-days cap and the lifetime α halving.** α is 0.05 for every round. Readiness is **P(q ≥ 0.70) ≥ 0.9**, and each failed or closed round is followed by a **growing cooldown of 3 · 2^(k − 1) days** per (area, tier), lifetime. Re-validated with a new vectorised model, `gate12`, 40 000 learners per cell, across guess rates 1/3, 1/4, 1/5 and open answers, every schedule and mix, all four policies, 1 095-day runs, and a rising learner. **Gate: max 365-day window ≤ 6.3 %** (3-choice, daily, carry-over); 3-choice items stay in readiness. **Learning learner: ≥ 99.7 % promoted** within 360 days. **Time gate:** holds except the stated sparse cell (median 35–37 days). **Lifetime** (information only): 3-choice 15.5–16.1 % at 3 years | §3.2, §3.3 |
| R3 fingerprint | The fingerprint is now **((pitch − tonicPc(key)) mod 12, onset − the first onset, duration)**, so register-folded transpositions collapse. G8-c uses the real `k-ear` 10 and `b-read` `nashville` items in keys 0 and 5 | §3A.1, G8-c |
| R4 one novelty rule | **A-SM-9** replaces SM v7's `patternIdOf` + seed freshness with §3A.1 | §13 A-SM |
| R5 G7 on catalogues | G7 reads catalogue **keys** only; locale values belong to G9. de fixture: "Level 3" passes | §9.7 |
| R6 de compounds, Degree purity | de matches `/stufe/i` as a word part. A new **G9.7 Degree purity** check is added. The de census is S.4b (662 values: degree 281, level 260 with 55 compounds, step 48, tier 18, stage 9, grade 15, rank 5, other 26) | §9.9, S.4b |
| R7 Step pattern | `\d+` and `[·:—–/)]` after the number. Fixtures: "Step 1: the home note" and "Step 12 of 20" | §9.7 |
| R8 סיבוב | All 112 lines classified: Round 91; the turn ornament → **"גרופטו"** (12, including the Run Catcher labels); rotation / cycle → מחזור (4); chorus → סבב (1); physical turning stays as an allowed meaning (4). New G7 rule and fixture (gameTiers.ts:734) | D1, §1.1, §6.17, S.3, §9.7 |
| R9 pairs | The Step / Stage / Tier pairs (App.tsx:3818, coach.ts:647, tempo steps, `LICK_STEPS`, the UI "Tier" sites, bassNiche2 "דרגה 1") and PracticeKeys.tsx:374 (LW) are inventoried. G9.5 gets a detection rule with a procedural-prose allow-list | §6.17, S.1, S.3, §9.9 |
| R10 A-H2-7 | It now cites §3.2 conditions 2–4: two-choice excluded, the `n_eff` cap, P(q ≥ 0.70), the cooldown | §13 A-H2 |
| Pointers | §3A.8 is now **pointers**: TV §4.2 (v20) for the shared data layer, SPEC-BADGES §10 (v10) for the badge steps. PM keeps only its own additions: E0 freshness, Ear credit, the round, the voice test. The §3A.1 row, phase E0, §10.1 and A-BADGES point the same way | §3A.1, §3A.8, §10.1, §11 E0, §13 |
| m1 | DA v11, TV v20, BADGES v10; HEAD `af1d0ba8` | header, inputs, §13 |
| m2 | courseStart.ts after :154 is cited by symbol (`PERSONAL_GOALS`, `REAL_MUSIC`, `LADDER`) | S.2, S.3 |
| m3 | Moot: no α halving | §3.3 |
| m4 | 2- and 3-year lifetime figures reported | §3.3 |
| m5 | The harness applies the stated losing-abandonment rule to random calls | §3.3 |
| m6 | `n_eff` cap: the third running sum, age by `at` after the merge, the same record as p̂ | §3.2 |
| m7 | G2-a2's he pattern has a right boundary; "במאסטרינג" fixture | §9.2 |
| m8 | Catalogue placeholders `{…}` are replaced by "⟨x⟩" | §9.7 |
| m9 | Path.tsx:678 is in S.3 | S.3 |
| m10 | `family:level:` is deliberate; onsets are taken relative to the first onset | §3A.1 |
| m11 | The fail copy also covers a learner in a cooldown | §3.3 |

### 0.8 Changelog v6 → v7 (main-session decisions after v6)

| Item | Change | Where |
|---|---|---|
| One-year figure | Option **(b)**: at most **4 rounds per (area, tier) in any 365 days**. With (b) alone, 360-day cells were still above 10 % (3 days a week: 10.5–11.3 %), so **(c) applies as well**: `n_eff` is capped at the Kish size of the recency weights (≈ 29). Re-simulated with `gate10`, 40 000 learners per cell. **360 days: 3.4–8.9 %** (the gate is now < 10 % at 360 days). **90 days: 0.3–3.3 %** over 108 cells. **q 0.75 time gate:** median ≤ 30 days for the honest policies. P(ever ready) is 13–54 % at 90 days. v6's owner question Q1 is removed (a measurement-integrity choice) | §3.2, §3.3, §14 |
| Time gate | Defined on the honest policies, accepted. The **known, reported exception** is random interruptions at 3 days a week, 5 a day, half two-choice: median 32 days, because with two-choice items excluded there are only 2.5 counted trials a session | §3.3 |
| A-PM-3, A-PM-9 | **Recopied word for word from SPEC-BADGES v7** (`605a3f6a`). This brings in steps 0–9 with 0b, 4b, 8b and 9b: test ids `testSessionId(course, complete, ts)` with the strict `\d{1,16}` regex and `regexp_match`; `onTestEnd` from unmount; legacy rows (a `placement` row counts for `ear`); `streakDays`. v6's step 10 and the `testRun` recovery are dropped, as in BADGES v7. The §3A.1 pointer row, phase E0 and A-BADGES were checked against it | §3A.1, §3A.8, §11 E0, §13 |
| Cross-references | TV **v17** (`b168425c`): `PROGRESS_FIELD_CLASS` (TV:112) classifies PM's new fields (§10.1); TV v16–v17 fixed the `{l?, u?, a}` shape and the Ear hint row, so those flags are closed. `toneturn_badge_facts` and `challengeMonth` belong to SPEC-BADGES; PM writes to neither | header, §10.1, §10.3, A-TV |

### 0.7 Changelog v5 → v6 (review round 5; main-session decisions)

| Item | Change | Where |
|---|---|---|
| R1 cumulative gate | **Two-choice items are excluded from readiness** (the 0.125 fallback is struck: it raised false readiness); **α₁ = 0.05**; retries halve α **over a lifetime per (area, tier)**, no 90-day reset; the gate covers **3, 5 and 7 days a week** with a one-year figure; the mechanism (raw-count `n_eff` over a ≈ 29-trial p̂) is stated. Re-simulated with `gate9`, 40 000 learners per cell: q 0.5, 90 days: ≤ 9.45 % in all 108 cells, at 3, 5 and 7 days a week. q 0.75 time gate: ≤ 30 days for the honest policies; one interruption cell is at 32 days. 360 days: 9.1–14.9 %, above 10 %, so it is reported to the owner. P(ever ready) 24–99 % | §3.2, §3.3 |
| R2 7-day loophole | A round open > 7 days **closes without a pass**, counts as a round for α_k, is a fail if LLR < 0, else is re-offered later as a new round. Only a round played to item 30 is truncated. The "ahead and away" policy is in the harness and G8-i | §3.3, G8-i |
| R3 novelty key | The shape key is **AF's note-shape fingerprint** of the generated notes (pitch relative to the lowest, onset, duration), not the item id: transpositions collapse, key-seeded melodies (`k-ear` 1–9, `g-ear`, `b-ear`, `b-read`, `b-posread`, `b-time` synco16) stay new. `time-fresh` is decided per item by the **onset fingerprint**: `k-rhythm` and the key-seeded `b-time` levels qualify, `d-time` never does. G8-c, G8-g (supply-asserting, from real items) and G8-k rewritten | §3A.1, §3A.2, G8 |
| R4 Hebrew סבב | All 103 non-changelog סבב lines classified: game round → **סיבוב** (17), rotation → **מחזור** (5), chorus (80) and canon (1) → AL. A סבב guard joins G7 | §6.17, S.3, §9.7 |
| R5 guard gaps | `LEVEL_TERMS` carries inflected match patterns, used by every G9 check (pt "níveis", it "livelli" fixtures); S.4 recounted (pt 49, es 24); G7's Step pattern sees "⟨x⟩" (Drills.tsx:2505, ItemHead.tsx:157) but not rush.ts:242; G4's preposition is case-insensitive, plus the bare pp / mp / mf / ff on game strings ("From f, after a count-in") | §9.4, §9.7, §9.9, S.4 |
| R6 DA | **DA v10, not v9, is the aligned version**. A-DA quotes DA v9 :315–317 as they stand and marks :316–317 not to be built; DA v10 carries resume / fail-on-losing / 7-day close / last-segment overrun / "2.7–3.8 minutes" | header, §13 A-DA |
| m1 | DA v10, TV v13 (`273d3a15`), BADGES v4 (`273d3a15`); HEAD `0a1a0514` | header, inputs |
| m2 | TV v13 still has `{l, a}` (TV:931) and the [S]-less Ear hint row (TV:1142); flagged back | A-TV |
| m3 | **A-PM-3 recopied from SPEC-BADGES v4 word for word** (steps 0b, 4b with App.tsx:4281–4283, 5 `onTestEnd`, 6 `resultMinutes`, 8b `practiceResults()` + B14) and **A-PM-9** added | §3A.8, §11 E0, §13 |
| m4 | Voice level test: no row (A-PM-3 step 5), but its sung items enter `channelSeen` | §3A.8 note |
| m5 | U4 (Step = path-unit step; Round = סיבוב) and U15 (de "Level"; Stufe only as the degree) | §12 |
| m6 | A-PM-7 / A-PM-8 bare section references read "SPEC-BADGES §6.2 / §1.1" (the only change to copied text) | §13 |
| m7 | §3.2 states the readiness mechanism | §3.2 |
| m8 | 95 % precision stated (40 000: ± 0.3 points; v5's 600: ± 2.4) | §3.3 |
| m9 | Answers inside any promotion round, completed or abandoned, never count toward readiness; the harness models it | §3.2, G8-i |
| — | Per-round SPRT rates and the time model re-run at α₁ 0.05 (40 000 runs): q 0.5 → 4.3–5.6 %, q 0.75 → 62.9–76.1 %; mean 2.7–3.8 min | §3.3 |

### 0.6 Changelog v4 → v5 (review round 4)

| Item | Change | Where |
|---|---|---|
| R1 abandoned rounds | An abandoned round keeps its LLR and items and **resumes** at the next Ear session. Abandoned **while losing** (≥ 5 answered, LLR < 0) or abandoned **again** after resuming = a fail (cooldown + fresh readiness). Open > 7 days → the truncation rule. Re-simulated with three quit policies | §3.3, G8-i, A-DA |
| R2 readiness formula | Guess correction on the **average** (per-trial q unfloored, only p̂ floored); trial weights (two-choice 0.25, aided 0.5, rows 4 / 6 0.5) are what n counts; the H2 difference is declared in A-H2-7 with its reason. **Retries** at a tier use α_k = 0.08 · 0.5^(k − 1): without it the two-choice-heavy cell reached 14.0 %. v5 harness: P(promoted, q 0.5) 2.7–9.5 %, **P(ever ready) 41–88 %** (the round is the real filter); q 0.75 promoted 94.3–99.8 %, median day 9–23 | §3.2, §3.3, A-H2-7 |
| R3 pp–ff stage names | The 7 game lines (gameTiers.ts:434 en + he, ChangesCrossword.tsx:22, :48, HearPlay.tsx:136, BhInTime.tsx:41, :72) → Stage 3 / 5 / 6; a pp–ff scan (69 raw hits) in S.0; G4 checks every string of gameTiers.ts, game blurbs and `L()` calls, with single p / f after a preposition; the real dynamics lessons are AL (m10) | §8.9, §9.4, S.0 |
| R4 locale terms | de Level = **"Level"** (Stufe = the degree); zh Level = **"Level"** (等级 / 级别 contain 级, 水平 collides with 水平线); it Round = **"Round"**; a sixth **Degree** column; G9.1 checks Level vs Degree and grade words; **G9.6** catalogue guard, classified in **S.4** (fr 41, es 25, pt 41, it 40, ja 4, ko 0, zh 23, de 236); every non-en / he word flagged for native review | D8, §9.9, S.4 |
| R5 Step | Step = a **path-unit step** (`unitStep`, "Unit 3 · step 4"); the session counter, practice-stage strip and game instructions are **noun-less** (`count`: "3 of 5" / "3 מתוך 5", "1 · …"); "First steps" and the scale step are allowed; G7's Step pattern needs a digit; G9.3 exempts `first` and AL | D1, §1.1, §2.5, §6.17, §9.7, §9.9 |
| R6 S.3 and false positives | S.3 gains game/content.ts:537–649, narration.ts:52, BeginnerShell.tsx:84, GuideToneRunner.tsx:49, the he twins, the path-step rows and the theory "step" AL; familyBass.ts:52, :205 are AL by text; G3 gets G7's AL allowance; interpolations become "⟨x⟩"; the three lift lines join AL (35); a fresh scan finds nothing else | S.1, S.3, §9.3, §9.7 |
| R7 novelty | `DrillSpec` has no seed, so every pool item is fixed material: fresh = **first exposure of its shape key** in `channelSeen` (sharded per family). `time-fresh` = first exposure with no demo, for time families whose pool items are distinct patterns (else row 6 is inactive). A seed high-water only after SM C6. G8-k / l use real catalogue item ids | §3A.1, §3A.2, G8 |
| R8 SPEC-BADGES | **v3 (`ce6091ba`) A-PM-1 … A-PM-8 absorbed word for word**: A-PM-3 steps 0–9 are §3A.8 and phase E0 (the `test` result kind, `TakeOpts.test`, `RatingEvent.test`, `App.take()` books nothing, `testResult`, ledger kind `test`, `practiceEvents()` + B13); A-PM-4 `levelsFamily`; A-PM-6 ids; A-PM-7 hidden L01; A-PM-8 `repertoireOf` → repertoire.ts | §3A.8, §6.12, §8.1, §11 E0, §13 |
| R9 A-DA | DA's own wording: re-offered at the next Ear session, minutes reserved from the segments, never from the review; overrun from or to the last segment within its floor and cap, the rest is time past T; the old "from F" text is withdrawn | §3.3, §13 A-DA |
| m1 | §8.5 constraint 512 → 16 384 | §8.5 |
| m2 | §2.1 word list: סיבוב and צעד; סבב is the chorus | §2.1 |
| m3 | DF 4 (not 5); phase 5 cites 197 ST lines; p90 = 30 only at q ≥ 0.5 (q 0.4: 20); 3–33 % reach item 30; mean 2.7–3.5 min; items capped at 11 s | S.0, §11, §3.3 |
| m4 | TV v11 everywhere; its Ear hint gate, `{l?, u?, a}` shape and `toneturn_my_classes` projection flagged / named | §10.3, A-TV |
| m5 | A-H2-8: H2:488 now points to PM §3; H2:489's difficulty weighting stays | A-H2 |
| m6 | A-SM-2 "בדרגה הזאת" → "ברמה הזאת"; A-SM-8 retires SM Q11 and rewords SM-ZERO-2 | A-SM |
| m7 | A-BADGES: Stage = index + 1; F10 / F18 `{level}` → Stage; challenge tiers I · II · III | §6.12, A-BADGES |
| m8 | "Gold Rush" → "Top Rush" | §6.12 |
| m9 | `played` "Played" / "נגינה", `time-fresh` "New rhythm" / "מקצב חדש"; ChannelTally and the channel card show them; assignChannel never assigns them | §2.7.1 |
| m10 | dynamics lessons AL for G4 | §8.9, §9.4 |
| m11 | "נפתחות בדרך" fixture | §9.3 |
| m12 | `bass-shapes`' `TOPIC_GEN` entries for fret-chords 6–7 / fret-scales 5 kept | §3A.5 |
| m13 | P(ever ready) reported per cell | §3.2, §3.3 |

### 0.5 Changelog v3 → v4 (review round 3)

| Item | Fix | Where |
|---|---|---|
| R1 bare "Level" | S.1 re-run with a **case-sensitive** id filter: 28 bare "Level" / "Levels" display strings, 10 of them missing before, are classified (Flight HUD → Round; LickTrainer, PeakHunter and the en twins → Stage; Mixer → Volume; Stats award category → retired). The Ear Index texts App.tsx:4332 and analysis/profile.ts:209 are added. **The in-app changelog is in scope** (the entries Arcade and Menu render) | App. S.1, §6.17, §6.18, §8.11 |
| R2 per-locale words | D1 / D8: Level, Stage, Round and Step get distinct words in all 10 locales. Hebrew Step = צעד (Drills.tsx:2505, StageStrip.tsx:32, topicsProgGames.ts:211–214, Workout.tsx:123 renamed); Hebrew Round = סיבוב (סבב keeps its chorus meaning). **G9** checks every catalogue | §0.2, §2.5, §9.9 |
| R3 guards on legitimate text | `LevelText` (`[data-level-word]`) carries un-numbered `LEVEL_WORDS` phrases, and G3 accepts it. G7 on catalogues allows **by text** (a `LEVEL_WORDS` en value or an AL text). **S.3** (stage / round / step scan) is classified. The Hebrew של rule has a right boundary. Each case has a fixture | §2.5, §9.3, §9.7, App. S.3 |
| R4 seeded round | A seeded round now needs §3.2 readiness (accuracy included) on carry-over plus own trials; the "≥ 20 trials" alternative is dropped. The cumulative gate includes the seeded path and retries | §3A.4, §3.3, G8-g |
| R5 round length | **One time model, matching DA v8:** quick-answer items only (≤ 12 s), 9 s mean, a 20 s brief. **Expected ≈ 3.0–3.3 min, p90 ≈ 4.8 min, max ≈ 5.8 min (30 items).** The copy everywhere: "about 3 minutes, at most about 6". A round at 30 items always decides (the truncation rule); an abandoned round is void. The minutes the owner was told (2–3) are honestly about 3, up to 6 | §3.3, §3A.4, A-DA, A-EI-1 |
| R6 carry-over routes | Row 6 is defined with a new **`time-fresh`** channel: a generated rhythm whose shape key is unseen and whose seed is above the high-water. Row 4 = `READ_FAMILIES` ∪ {`d-notation`, `d-indep` staff}, both added to `READ_FAMILIES` in E0. Row 3: the Vocal.tsx event builders (:1144–1150) get `ch` in E0, with a voice G8 case | §3A.1, §3A.2, G8 |
| R7 size | The constraint becomes **16384** bytes, measured against the reviewer's live `pg_column_size` (worst case the cleaner allows: 8 362). The cleaner trims to fit (stale `u`, redundant `p`, extra areas). `toneturn_set_profile` writes `course_levels` in its own guarded statement, so a bad payload never loses the other profile fields | §2.10, §10.2 |
| m1 | G2-c tests strings with each interpolation replaced by "0", plus bare `^grades?$` | §9.2 |
| m2 | G7 Hebrew: up to 3 prefix letters (ש, כש…) and the full suffix list | §9.7 |
| m3 | G2-e allows "בהדרגה" / "הדרגתי" (gradually) | §9.2 |
| m4 | Property test: `levelStars` and `masteryStars` ≤ 3 for every level | §9.1 |
| m5 | The readiness formula is written out, with H2 §1.6's effective-sample rule | §3.2 |
| m6 | Per-k harness targets (3, 4, 5 choices) | §3.3 |
| m7 | Melody: T7 has no content, so the round after L6 is L8; not `material-top` | §3.4 |
| m8 | A grouped round draws ≥ half its items from its top tier | §3.4 |
| m9 | SPEC-BADGES v2 (being written) restores a **per-area "First steps" badge**; D5 stays (badge card, no level-up moment, no XP). `LEVEL_WORDS.allAreas` added. Stage = game tier index + 1 | §6.12 |
| m10 | TV v8's **A-PM-TV-1** absorbed: the teacher always sees the effort line and `course_levels`, whatever `shareStats` says (owner-decided). TV:354's Ear hint is flagged back to TV | §4, §10.3, §13 |
| m11 | H2 §1.14's second guard is qualified, along with traceability rows 18.5-a/b | §13 |
| m12 | `toneturn_daily_peers(p_day, p_band)`; the caller passes its band (cloud/compete.ts:132); the old overload is dropped | §10.2 |
| m13 | `channelSeen` only for fixed material; generated items use the seed high-water only | §3A.1 |
| m14 | "level" = loudness is one class (OT → Loudness) everywhere, lesson prose included. measureText.ts:212 en is ST | App. S.1 |
| m15 | The changelog is in scope: the entries rendered (Arcade.tsx:222 `CHANGELOG.slice(0, 4)`, Menu.tsx:181 `slice(0, 1)`) must pass G2 / G7; older entries are never rendered | §8.11, §9 |
| m16 | en twins: mySong.ts:101, voice.ts:348, strings.ts:145 `timedHint` | §8.8 |
| m17 | The geography set is a closed list | §3A.5 |
| m18 | The Ear hint needs an [S] syllabus basis for the tier and the reliability gate; Ear never makes an exam-equivalence claim, so no linking study is needed for it | §2.4, A-EI-3 |
| m19 | Copy durations unified (R5) | throughout |

---

## 1. Definitions

| Concept | Question | Scale | Source | Shows | Never means |
|---|---|---|---|---|---|
| Area level | How good am I at this area? | First steps, Level 1–8 (voice ≤ 7); never falls | Instruments: `shownHW` over `axisRanks()` (SM §4.4). Ear: passed promotion rounds (§3) | Progress, SkillMap, Path markers, Today, moment, Friends, teacher, level test ("Placed") | effort, Elo, a percentage, current form |
| Course level | Where does the course stand? | the same | the majority rule (§2.3) | hero, Profile, Friends, teacher, feed | a rating, the best area, an average |
| Placed | Where do I start? | "Placed: Level N" (Level 0: "Placed: First steps") | `placedTier` (H2 §1.3), computed by SPEC-LEVEL-TEST §4 (instruments, voice) and SPEC-PLACEMENT §9.1 (Ear) | hollow marker, level-test results | a level reached |
| Current form | How am I playing lately? | "Current form: Level N" | H2 §1.7 (Stage B); Time and Improvisation forms; Ear EI §4.4 | detail views only | the level |
| Grade hint | In exam terms? | "≈ ABRSM 5" | §2.4 | small, beside a level | a grade or exam result |
| Stage | Where am I in this material? | "Stage 3 of 12"; games "Stage 1–6" | catalogue order, game tiers, Encore | hubs, games, Encore, assignments | a skill level |
| Item status | Where is this exercise? | new · learning · **near** · closed (+ keys12 · language · fingers) | `itemStatus` (itemStatus.ts:16); steps §5.1 | path nodes, matrix, item page | a level; a verdict |
| Take verdict | How did this take go? | clean · almost · not yet | analysers (diagnose/gate.ts:42) | end of a take | an item status |
| Path ✓ | Was this introduced? | ✓ | lesson, ✓ by evidence, test-out, §3A carry-over | concept nodes | mastery |
| Effort | Am I putting in the work? | XP, streak days, league (Root 3 5 ♭7 9 ♯11 13) + place, Momentum ring | §4 | Effort card and line | skill |
| Repertoire | What do I know? | "6 tunes · hardest ≈ ABRSM 4" | SM §7 | Progress, Profile | a level |
| Touch dynamics | How loud? | pp…ff | drills/touch.ts | Touch drills only | skill |
| Elo (internal) | How hard next? | ≈ 600–1600 | rating.ts | **nowhere** | anything on screen |

### 1.1 One word, one meaning

| Word | en / he | Only meaning | Retired meanings and their new words |
|---|---|---|---|
| Level | Level / רמה | the skill level | content position → Stage / שלב; difficulty → "how hard" / "קושי" (D7); XP level; "Overall level"; the drum level; "Privacy level" → Privacy / פרטיות; loudness → Loudness / עוצמה; quality tier → Quality setting / הגדרת איכות; "רמת דרישה" → קפדנות |
| Stage | Stage / שלב | a position in material | — |
| Round | Round / סיבוב | inside one game run | "Level up!" in Rush / Flight; Flight's HUD "Level" |
| Step | Step / צעד | a numbered step of a path unit | Hebrew "שלב" for steps; session-step counters (now noun-less) |
| (allowed) | "First steps" / "צעדים ראשונים"; "step" / "צעד" of a scale or melody; physical "סיבוב" (wrist, key, circle) | the Level 0 name; the music terms; physical turning | — |
| Turn (ornament) | "turn" / "גרופטו" | the gruppetto only | סיבוב; גרופטו for an arch, a change of direction or a neighbour figure |
| Arch, direction change, neighbour figure | "melodic arch" / **"קשת מלודית"** (never a bare "קשת", which is the bow and the slur); "change of direction" / "שינוי כיוון"; "neighbour note(s)" / "צלילי שכן" | melodic shapes (native review) | סיבוב, גרופטו, a bare קשת |
| Tune set (the bass standards ladder) | "Tune set" / **"סט רפרטואר"** (native review) | a named group of tunes in bassNiche2 | "Tier", Stage / שלב, דרגה; a bare "סט", which is the post-tonal **set class** (topicsEar.ts:200–217, theoryEar.ts:531–571, taxonomy.ts:45) |
| Place | Place / מקום | league or board position | "Rank" |
| Degree | degree / דרגה | the scale degree | ranks; "הדרגה ב…"; Encore "Grade" / "דרגה"; the setlist tiers → set / סט |
| near / almost | near / קרוב · Almost / כמעט | item status · take verdict | the status "Almost" |
| Master(ed) | — | not used | ranks, badge names, path "Mastered" → sealed / closed |
| Grade, metal names | only a board name inside a hint, or naming an exam board's own grade in lesson prose | — | every other use |

---

## 2. Data model and algorithms

### 2.1 Modules

| Module | Holds |
|---|---|
| `src/engine/axes.ts` (SM phase 1) | v7 axes, `AXIS_ALIAS`, `LEVEL_HOME`, `axisLabel()` |
| `src/engine/axisRank.ts` (SM 2b) | `axisRanks()` |
| `src/engine/progressModel.ts` | `areaLevels()`, `courseLevelOf()`, `levelUps()`, `AreaRec`, `courseTop()`, hint tables |
| `src/engine/levelLabel.ts` | `levelLabel()`, `levelHint()`, `placedLabel()`, `formLabel()`, `stageLabel()`, `roundLabel()`, **`LEVEL_WORDS`** (the only home of the progress words Level / רמה, Stage / שלב, Round / סיבוב and Step / צעד; סבב is the jazz chorus and is not a progress word) |
| `src/engine/earLevel.ts` | `EAR_TIER` (with `inRound` per topic level), the **`EarTrial` store** (§3.2a), `earReadiness()` (reads only that store), `promotionRound()` (SPRT), `earAreaLevels()` |
| `src/engine/earCredit.ts` | the §3A.2 table, `earTagsOf()`, `knows` |
| `src/engine/drills/novelty.ts` (phase E0, AF B.4) | `shapeKeyOf()` (the note-shape fingerprint), `onsetKeyOf()` (the onset fingerprint), `channelSeen` (first exposure per fingerprint), `isNovel()` |
| `src/engine/concepts.ts` | `CONCEPTS` |
| `src/ui/labels.ts` | `navLabel()`, `kindLabel()`, `topicLabel()`, `measureLabel()`, `channelLabel()`: typed wrappers for translated labels that are **not** area names (§2.7.1, G2-i) |
| `src/ui/LevelMark.tsx`, `src/ui/LevelName.tsx`, `src/ui/StageName.tsx`, `src/ui/RoundName.tsx`, `src/ui/StepName.tsx`, `src/ui/LevelText.tsx`, `src/ui/LevelUp.tsx`, `src/ui/AxisName.tsx` | the numeral disc; the `[data-level]`, `[data-stage]`, `[data-round]`, `[data-step]` and `[data-level-word]` text renderers; the moment; the area-name renderer |

### 2.2 Area level

```ts
export interface AreaLevel {
  course: CourseId; area: string; level: number | null; top: number;
  status: AxisStatus | 'ear-ready' | 'ear-round' | 'placed-only'; placed: number | null; provisional: boolean; // 'placed-only': §3.4 (v12.6)
  bar: { next: number; have: number; need: number; into: number; missing: string[] } | null;
  counted: boolean; basis: 'warm' | 'cold' | 'ear-round'; lastUp: string | null;
}
```

**Instruments.**
- **Stage A:** shown = max(`shownHW`, `axisRanks().rank`).
- **Stage B:** shown = max(`shownHW`, `stageAFrozen`, `axisRanks().rank`).
- **`stageAFrozen[axis]`** is written once per axis, at the device's first Stage B derivation, into `ax:<course>:store`. It equals that device's Stage A rank then. Merge: max. A second device crossing the epoch later with a lower Stage A rank cannot lower it. Since Stage A records are synced and sticky, the devices converge anyway (m8).
- **`shownAtEpoch[axis]`** = the shown level at that moment, stored the same way. §2.9 uses it.
- **Technique** ranks like every area (owner 2026-12-15: the 2nd-best sub-area rule was removed; D1 applies to it, SM §4.3).
- **Area level = the minimum over its required, shown sub-areas** (owner 2026-12-20, area-level-min-rule): one more condition of the one tier test (axisRank `TierChecks.subs`, wired in progressView `subMinChecks`): the area reaches t only when every sub-area required by t (first level in the learner's track, measurable on the input, a step at t) has its own level ≥ t; a required sub-area never touched counts as unmet. Practice stays per sub-area (a sub-area above its area keeps its own level for gates and the frontier); only the shown area level is held. The high-water and earned ranks never drop. The level test takes the minimum where it took the median (SPEC-LEVEL-TEST-ADAPTIVE §4.6, §6.1).
- **The bar** comes from SM §4.5: `into` ≤ 0.95, drawn ≤ 92 %, never backward. It may be full only at `top`.

**Ear:** §3.

**No level:** the SM §8.3 status lines. An area with no level never shows "0".

- **Placed:** `placed` = `placedTier` (SPEC-LEVEL-TEST §4.3–4.5; Ear SPEC-PLACEMENT §9.1), a per-area record `{ t, src, at, base?, into? }` or `{ gone }` in `ax:<course>:store` (SM §4.8 as amended by A-LT-SM-1), merged by `mergePlaced`. It is written only by a complete level test with at least one take, self-report, N1L or the migration; it snaps down only, so an area with nothing proven below `areaFirstTier` has no record; `migrated` and `self` are priors; an area the test did not measure keeps its record.

- **The coach and key-session probe (M4).** The quick "level check" at the start of a coach or key session (coach.ts:90–93, `PROBE_TAKES` :150; KEY-SESSION-2 §4.2; announced at Drills.tsx:2593) is a **warm-up**: it only picks the starting exercise. Its takes are ordinary practice takes counted by the normal Stage A rules, and it **never marks a stage passed** (A-COACH, §13). Its copy reads "A short warm-up picks where to start" / "חימום קצר בוחר מאיפה להתחיל", never "level check". After a finished level test (`testsDone[courseOfInstrument(ds.instrument)]`, Drills' own course) the probe stops for that course and an unplaced family starts at level 1; the self-report never lifts it (SPEC-LEVEL-TEST v2.8).

### 2.3 Course level (majority rule)

- **Counted areas** = the v7 axes minus Repertoire, `not-measured`, `opens-later`, a gated Improvisation and **a placed-only Ear area** (v12.5, round 11 m4; `status = 'placed-only'`, as defined in §3.4: an area with no level and no round-eligible tier at or above its placed tier, or anywhere in the area when it has no placement; today Ear Improvisation), **until it has round-eligible content**. `N` = the number counted; `lv(a)` = the shown level, or −1 when there is none.
- **Computed level:** the largest `L` with `#{lv ≥ L} > N/2`, both counted over the counted areas only (a placed-only area is in neither the count nor N). The strict majority is 5 of 8, 4 of 6, 3 of 4, 2 of 2, 5 of 9, 4 of 7, 3 of 5.
- **The high-water (R11, m7).** `courseHW` (`ax:<course>:store`, merge max) rises **only in an update in which some area's `shownHW` rose**, and only to a level that holds under **both** the current N and `N_last` (the N at the last course level-up, stored with `courseHW`).
  - So a style toggle or a device switch never raises it.
  - The next real area level-up releases a higher computed level only if that level is a majority under the larger of the two N values.
- **Fallback (M8):** practice but no majority shows "First steps". This is display only: no `courseHW` write, no moment. With no practice at all: "Your course level appears after your first exercises" / "רמת הקורס תופיע אחרי התרגילים הראשונים".
- **Bar:** `need = ⌊N/2⌋ + 1`; "To Level 3: 3 of the 5 areas needed are there" / "לרמה 3: ‏3 מתוך 5 התחומים הדרושים כבר שם".
- **"N of M areas"** counts the areas at or above the course level.
- **Voice:** top is Level 7.

| Area levels | N | Need | Course |
|---|---|---|---|
| 3 3 3 2 2 2 2 1 | 8 | 5 | 2 |
| 3 3 3 3 3 2 2 1 | 8 | 5 | 3 |
| 4 4 0 0 – – | 6 | 4 | 0 |
| 5 5 5 4 4 3 3 3 2 | 9 | 5 | 4 |
| Guitar, Improvisation gated: N 8 → 7, levels 3 3 3 3 2 2 2 | 7 | 4 | stays 2. At the next area level-up it becomes 3 only if 3 also holds for N = 8 (it does not: 4 of 8). It waits for a fifth area at Level 3 |
| Ear, Improvisation placed-only (no round-eligible content): N 6 → 5, levels 3 3 3 2 2 | 5 | 3 | 3; Improvisation re-enters N when a round-eligible tier exists at or above its placed tier (fixture `pm-course-placed-only`) |

### 2.4 Grade hint

The hint maps through RT §1.2: L1 ≈ 1, L2 ≈ 2–3, L3 ≈ 4, L4 ≈ 5, L5 ≈ 6, L6 ≈ 7, L7 ≈ 8, L8 = diploma or beyond. Level 0 has no hint.

| Course | Board | L1…L7 | L8 |
|---|---|---|---|
| Piano, guitar | ABRSM | ≈ ABRSM 1 · 2–3 · 4 · 5 · 6 · 7 · 8 | ≈ ABRSM Diploma |
| Bass, drums | RSL | ≈ RSL 1 … 8 | ≈ RSL 8+ |
| Voice | RSL Vocals | ≈ RSL 1 … 8 (L7 is the top) | — |
| Ear | ABRSM aural | "Covers the aural content of ABRSM N" / "מכסה את תוכן השמיעה של ABRSM N" | ≈ ABRSM 8+ aural |

- **The Ear hint is hidden everywhere** (rows, the moment's line, Path headers, friend and teacher chips) **until both hold** (A-EI-3, m18):
  1. the tier's `EAR_TIER` entries have a **[S] syllabus basis**, which backs the content claim "covers the aural content of";
  2. the EI §4 item 6 reliability gate (test-retest r ≥ 0.8) has passed.
- The Ear hint never claims exam equivalence ("≈ ABRSM 5"), so it needs no linking study (EI decision 2). Where no [S] basis exists (the [A] rows), the hint never shows.
- Every hint carries the tooltip "A rough guide, not a grade or exam result" / "הערכה גסה, לא ציון ולא תוצאת מבחן".

### 2.5 `levelLabel()` and `LEVEL_WORDS`

```ts
export const LEVEL_WORDS = {
  level: { en: 'Level {n}', he: 'רמה {n}' }, first: { en: 'First steps', he: 'צעדים ראשונים' },
  placed: { en: 'Placed: Level {n}', he: 'שיבוץ: רמה {n}' }, form: { en: 'Current form: Level {n}', he: 'הכושר הנוכחי: רמה {n}' },
  reached: { en: 'You reached Level {n}', he: 'עליתם לרמה {n}' }, ready: { en: 'Level {n} ready', he: 'רמה {n} מוכנה' },
  courseLevel: { en: 'course level', he: 'רמת הקורס' }, yourLevel: { en: 'your level', he: 'הרמה שלכם' },
  atYourLevel: { en: 'at your level', he: 'ברמה שלכם' }, findLevel: { en: 'Find my level', he: 'בדיקת רמה' },
  levelTest: { en: 'Level test', he: 'מבחן רמה' }, levelsOnly: { en: 'Levels only', he: 'רמות בלבד' },
  levelsActivity: { en: 'Levels and activity', he: 'רמות ופעילות' },
  stage: { en: 'Stage {n}', he: 'שלב {n}' }, stageOf: { en: 'Stage {n} of {m}', he: 'שלב {n} מתוך {m}' },
  stagesCount: { en: '{n} stages', he: '{n} שלבים' }, stagesOf: { en: '{a} of {b} stages', he: '{a} מתוך {b} שלבים' },
  stages: { en: 'Stages {a}–{b}', he: 'שלבים {a}–{b}' }, round: { en: 'Round {n}', he: 'סיבוב {n}' }, roundOf: { en: 'Round {n} of {m}', he: 'סיבוב {n} מתוך {m}' },
  roundUp: { en: 'Round up!', he: 'עליתם סיבוב!' }, step: { en: 'Step {n}', he: 'צעד {n}' },  // path steps only
  allAreas: { en: 'Every area at Level {n}', he: 'כל התחומים ברמה {n}' }, levelsFamily: { en: 'Levels', he: 'רמות' },  // A-PM-4
  count: { en: '{n} of {m}', he: '{n} מתוך {m}' },  // the noun-less counter (D1, R5)
  unitStep: { en: 'Unit {u} · step {n}', he: 'יחידה {u} · צעד {n}' },  // the path step (D1)
  notCounted: { en: 'Does not change your level', he: 'לא משפיע על הרמה' },
  levelIn: { en: 'Level in {course}', he: 'הרמה ב{course}' }, courseLater: { en: 'Your course level appears after your first exercises', he: 'רמת הקורס תופיע אחרי התרגילים הראשונים' },
  /* … every Level / Stage / Round phrase of §6 and Appendix S.1 (classes ST, LW), each exactly once */
} as const;
```

- `LevelName` renders `[data-level=n]`; `StageName` renders `[data-stage=n]`; `RoundName` and `StepName` render `[data-round=n]` and `[data-step=n]`. **`LevelText` renders an un-numbered `LEVEL_WORDS` phrase** ("Piano · course level", "Does not change your level", "Find my level") as `<span data-level-word="<key>">`. G3 accepts all five.
- **`LEVEL_TERMS`** (D8) holds the locale words. Every `LEVEL_WORDS` value is built from them, so a locale can never use one word for two senses. The catalogue entries for these keys are generated from `LEVEL_TERMS`, never hand-translated.
- **Phase 0 extracts and translates** every new key into the 8 catalogues (memory: i18n-status).

### 2.6 Elo stays internal

- `courseRating` → **`courseElo`** (rating.ts). It serves game openings and Ear adaptivity, and is never imported in `src/ui/`.
- `courseElo('ear')` reads `EAR_COURSE_SKILLS` (21 skills).
- **gameTiers.ts's own `tierOfRating` (:31) → `eloToStage`** (R10). Its uses at :1159, :1312 and :1366 are internal.
- These leave the UI: `overallRating`, `overallHistory`, `earIndex`, `earIndexHistory`, `peakOf`, `ratingChange`, `bandsReached`, `peaks.overall`, `Snapshot.level`.
- `band()` → `eloBand()`, internal only.
- **Internal Elo readers that stay:** `runLevelFor`, `earPracticeTier` (SPEC-PLACEMENT §9.4, which reads the Ear Elo for the re-test offer only), `modesLevelFor`, `recommendFor`, `puzzleBand`, `weakestSkill`, `recalibration`, `tierInfo` / `socialInfo`, `bandOfTier`. Their UI copy names Stages and "Suggested", never a level.
- `reportRating` stops; server rating reads return null (§10.2).

### 2.7 Area names: `axisLabel()` (SM D10, binding)

- `AxisName` renders `<bdi dir="ltr" lang="en" translate="no" data-axis="<course>:<axis>">`. ja / ko / zh show the local name with English beneath.
- The axis table has **no Hebrew name field**.
- The v7 names are used everywhere (SM §2).

#### 2.7.1 What is an area name

**An area name** is a label naming a v7 axis as an area of skill progress. That includes:
- progress rows, chips, radar axes, chart series and filters;
- Path markers, the moment's kicker, feed lines;
- teacher columns, level-test headers;
- the workout focus chip;
- a Practice-hub group defined by the axis map.

**Not area names.** These stay translated, through a typed wrapper from `src/ui/labels.ts` that the guard recognises (R10):

| Kind | Wrapper | Examples |
|---|---|---|
| Navigation | `navLabel(en, he)` | Sidebar.tsx:37–40; CommandPalette.tsx:22–25; Arcade.tsx hub tiles (:631–:843); Drills.tsx:225 hub `title`; Repertoire.tsx:208; continuePlace.ts:42–45 |
| Practice kind | `kindLabel(en, he)` | PracticeDiary.tsx:87–94; **PracticeDiary.tsx:44 tabs** ("Time" = the minutes tab); practiceLog.ts:12–14; Workout.tsx:146; practiceMethod.ts:160–179; Stats.tsx:160 award categories |
| Topic filter / lesson group | `topicLabel(en, he)` | Drills.tsx:986–998 `TOPIC_NAME` (`ear` relabelled "Ear exercises" / "תרגילי שמיעה"); Learned.tsx `areaNames` (strings.ts:651, :1585); PracticeKeys.tsx:52 `comping` (a key-page group) |
| Take measure | `measureLabel(en, he)` | KitRead.tsx:27, VoicingSprint.tsx:35, SingInterval.tsx:29, TranscribeCoach.tsx:36, Drills.tsx:1393 `GRADE_HE` |
| Channel | `channelLabel(ch)` | ProgressOverTime.tsx:327; assignChannel.ts:45; channelPlan.ts:179; Drills.tsx:3428. The en text becomes "Heard fresh" / "Read fresh" / "From memory" ("שמיעה חדשה" / "קריאה חדשה" / "מהזיכרון"). **The two new channels (m9):** `played` → "Played" / "נגינה" and `time-fresh` → "New rhythm" / "מקצב חדש". `ChannelTally` (channel.ts:36) and the ProgressOverTime channel card count and label both; assignChannel.ts:45 never assigns them (only `defaultChannel` derives them) |
| Insights section | `navLabel` | Insights.tsx:44 |

**Area-name sites converting to `AxisName`:**
- ProgressOverTime.tsx:331–332, :432–440, :508;
- Stats.tsx:283–292 (the area kinds), :446–466, :479–488;
- levelTest.ts:33–34;
- Workout.tsx:180 `focusName`;
- measureText.ts:183 `touchHead`.

### 2.8 Level-ups

- **A level-up** is a rise of an area's `shownHW` (a passed Ear round raises it), or a rise of `courseHW`. It is logged as one **`LevelUp`** record in **`ax:<course>:log:level`** (v12.5, round 11 m7; `toneturn_drill_items`, class `merge`; an addition to SM §4.8's row table, A-SM-11):
  - **record:** `LevelUp = { id, course, area, from, to, at, day }`: `area` = the axis id, or **`'*'`** for a course rise; `from` = the shown level before (−1 for none); `to` = the new level; `at` = the ISO time it was written; `day` = the learner's local date at `at` (Month in review and the Insights card bucket by `day`);
  - **id:** `<course>:<area>:<to>` for an area rise, **`<course>:*:<to>`** for a course rise (axis ids are `^[a-z]{2,16}$`, so `*` never collides). A measured jump writes one record for the top level, with `from` below it, and readers that need every level passed through (BADGES L02) expand `from + 1 … to`;
  - **merge:** union by id; on the same id the record with the **earliest `at`** wins whole; the merge is idempotent and order-free;
  - **retention:** **never trimmed**: the row is bounded by areas × 9 levels plus 9 course levels per course (well under SM's 24 KB row size), so SM's newest-200 cap for logs does not apply;
  - **readers:** the level-up moment (§6.11), Month in review (§6.21), the Insights card (§6.18), BADGES L01–L03 and L06. **Area and course records (v12.6, round 12 m3):** **area readers** (the §6.11 trigger, the §6.18 card, §6.21's "Moved up" rows, BADGES L01 / L02) skip `area = '*'`; **course readers** (§6.11's "Several" course line, §6.21's course line, BADGES L03 / L06 dates) read only `'*'` and render the **course name** ("Piano course level is now Level 3"), never `AxisName`. Fixture `pm-levelup-course-record`: a month with one area rise that lifts the course shows one "Moved up" row plus one course line, and no `AxisName('*')`;
  - **size guard `pm-levelup-row-size` (v12.6, round 12 m7):** the worst case (12 areas × 9 levels + 9 course levels, every field at its longest) serialises to ≤ 24 KB, the `ax:` row limit (about 13 KB today), as §3.2a does for the trial store.
  - After the epoch, a Stage B rank rising **below** the shown level is not a level-up.
- **Not level-ups:**
  - a change of `placedTier`, including a lower re-test (SPEC-LEVEL-TEST §5.1);
  - a Stage B confirmation;
  - the silent first derivation;
  - Ear readiness (including legacy readiness).
- **Rewards (D5, M9, m19):**
  - An area rise to Level ≥ 1: the moment and +100 XP.
  - An area rise to Level 0: a SessionEnd line only.
  - A course rise adds one line to the area moment that caused it. When that area rise is to Level 0, the course rise is a SessionEnd line too. A course rise earns no XP and counts **0** in Momentum.
- **Jumps:** a measured jump (several levels at once from passes or a passed Ear round) gives one moment for the top level. SPEC-BADGES awards the level badges passed through. **Placement never awards** (SPEC-BADGES rule).

### 2.8a A sub-area's level-up (owner 2026-12-23)

The owner learned the one étude Level 2 asks. Repertoire › Études reached Level 2, Repertoire itself still waited for a piece, and nothing was shown. A finished sub-area is an achievement of its own.

- **What:** a rise of a sub-area's level, as the row shows it (`AreaRow.subs`), in an area with two or more sub-areas. An area with one sub-area is said by its own level-up. Nothing here changes a level, a pass, a high-water or an area record.
- **Record:** the same `LevelUp` shape with `sub`, in its own log **`ax:<course>:log:sub`** (kind `subs`), id `<course>:<area>/<sub>:<to>`: once per sub-area and level, ever. It is written by the ONE session-end write (`axisSessionWrite` → `engine/subRise.ts`), so area readers (badges L01–L03, Month in review) never see it. The row exists from the first write, empty too.
- **Loud or quiet:** a level that was there is written with `quiet` and never shown.
  - First write after the update: only a rise whose evidence is from **2026-12-23** or later is loud (his étude gets its moment, no flood of old ones).
  - Later writes: a rise is loud when the evidence that made it is at most 14 days old and the write is not silent (a synced history, or content that moved, is no session's work). The level without that evidence comes from the same view over the records alone (`ProgressSources.evidenceBefore`).
- **Shown** (§6.11): at the next session end that hosts the area moment, also when the record was written as the app opened. `shown` is stored with the record and merged by "or", so no other device shows it again.
- **XP:** none. SPEC-XP X4 pays it once the XP switch is on.

### 2.9 Provisional

- `provisional` is true while the basis is `warm` (Stage A). It shows only as a small mark in the expanded row (SM §4.7, A-SM-7).
- After the epoch it is true while the Stage B rank < `shownAtEpoch` (m8).
- **Ear is never provisional:** every Ear level comes from a passed round (R6).

### 2.10 `AreaRec`

```ts
export interface AreaRec { l?: number; i?: number; p?: number; v?: 1; u?: string }
// course_levels v2: { [course]: { l?: number; u?: string; a: { [axis]: AreaRec } } }
```

- `v` is used for instrument areas only.
- Keys are v7 axis ids.
- **Size (R7), measured by round 3's reviewer on the live DB with `pg_column_size`** (binary jsonb is about 1.8× the text):

  | Payload | text bytes | `pg_column_size` |
  |---|---|---|
  | 6 courses × 8 areas, `{l,i,p,u}` | 2 596 | 4 762 |
  | 6 × 8, `{l,i,p}` | 1 780 | 3 802 |
  | 4 × 8, `{l,i,p,u}` | 1 731 | 3 178 |
  | the worst the cleaner allows: 6 × 12, every field | 4 216 | 8 362 |

  The constraint becomes **16 384 bytes**, about 2× the worst allowed payload. On top of that, the cleaner trims so its output always fits (§10.2 step 2), and the profile save is guarded (step 2b).

---

## 3. Ear levels

### 3.1 Model

- **`EAR_TIER`:** one audited content tier per Ear topic level (SM §4.1 `TierEntry`). The basis is `syllabus:`, `anchor:` or `owner:`; ratings are proposals only (Ear-MAP-1).
- **Exercises:** an Ear *exercise* = **one topic level** (`topic:level`, as H2 counts exercises). Every count in this spec (E(t), the item floor, §3.4's table, the harness) is in that unit (v11, M1).
- **Level:** the highest tier with a passed round. It never falls. **There is no other way to get an Ear level.**
- **Placement:** The Ear level test sets `placedTier`: the highest Ear tier whose anchor rating ≤ the area's set rating, for areas with a placing skill only, and no record below every anchor (SPEC-PLACEMENT §9.1); seeded by §3A.4 (SPEC-PLACEMENT §9.2).

### 3.2 Readiness

**Trials that count:**
- the cold first 5 trials **of a contrast** after ≥ 8 h (H2 §1.4) from Ear lessons, path topic steps and the workout's Ear blocks. **A contrast** (v11, M3) is the exercise (topic level) a trial belongs to: `ex = topic:level`. So at most 5 trials per exercise count per 8 hours; with |E(t)| exercises a learner can bank at most 5 · |E(t)| counted trials a sitting. H2 §1.4's "skill / contrast" reads as this key in Ear;
- shared concept steps (§3A.6);
- §3A.2 rows 2–4 and 6 at their weights.

**Trials that never count:** games, the level test, **every two-choice item (anywhere)**, **every aided item**, **every `inRound: false` exercise (written dictation, v10)**, **every answer given inside a promotion round, completed or abandoned (m9)**, and `-known`, `played` or after-a-demo takes.

**Decision rows (v12).**

| # | Rule | Why |
|---|---|---|
| R-hint | **A hinted answer counts as practice** (XP, minutes, the streak) **and never toward the level**: its `EarTrial` has `aided: true` and readiness never selects it; on the instrument a take after a hint or demo is `-known` (§3A.1). This replaces the 2026-11-14 rule "a hinted item counts as almost" (owner M7) | a level means unaided skill |
| R-game | **Games never count toward any level** (owner M1): no game, memory game, true / false, cadence builder, Perform tab, chart-player improvisation, licks "used" event or My song dictation writes an `EarTrial`, a Path ✓ or a `subEvidence` entry (§3A.1 source rule) | games are effort and fun, not measurement |
| R-exam | **Mock-exam answers** (`exam: true` lessons, Exams.tsx:27) are ordinary Ear trials under the same rules: an `EarTrial` when the item is `inRound`, unaided and cold; written-out parts are `inRound: false` (round 10 m12) | exam prep is Ear practice |

**3.2a The trial store (v11, B1).** Readiness reads **only** this store, never `ratingEvents` / `withEvents` (which keeps the newest 3 000 events across all courses and folds the rest into the Elo base, storage/progress.ts:198, engine/stats.ts:182).
- **`EarTrial`** = `{ id, area, t, ex /* topic:level */, k /* choices; 0 = open answer */, s /* score 0..1 */, v /* weight */, aided, twoChoice, inRound, roundAnswer, cold, ch, ts, deviceId }`. One is written for **every** Ear answer at a placed tier, from Ear lessons, path steps, workout blocks, §3A carry-over rows and rounds, with its flags set; the readiness test then **selects** `inRound && !aided && !twoChoice && !roundAnswer && cold` (the counted trials), so the exclusions are explicit fields, not missing rows.
- **Rows:** `ax:ear:log:trial:<area>:<t>`, union by `id`, sorted by `ts` (the recency rank a of condition 3 is the rank by `ts` after the merge). Sharded as SM §4.8 does (`…:<t>:<n>` when a row would pass **24 KB**) and compacted on write.
- **Retention (v12.1, round 10 m14):** **everything since the (area, t)'s last failed round** (condition 4's record), and when the last round there was `warm`, abandoned-then-resumed, or closed with LLR ≥ 0, everything since the failed round before it; beyond that, the newest **400 trials per exercise**. Growth while a learner never becomes ready is bounded the same way: per exercise only the newest 400 are kept, which drops only trials whose recency weight is below 10⁻¹² (half-life 10). **`cold` is re-evaluated at merge** from the merged `ts` order (the first 5 per exercise per 8 hours across all devices), so two offline devices cannot each bank 5.
- **Guards:** `pm-ear-trial-fields` (every readiness input comes from `EarTrial`; the type has every field above); `pm-ear-trial-survives-event-cap` (3 500 instrument events written after the Ear trials leave `earReadiness()` unchanged); `pm-ear-trial-shard` (a 30 000-trial history stays ≤ 24 KB per row).
- **Merge:** a new `mergeAxisRow` branch (SM §4.8, amendment A-SM-10): union by id, never trimmed below the retention rule.

**Ready at tier t when all hold:**
1. **Readiness over every round-eligible exercise (v10, R2–R3).** **The eligible set E(t)** = every exercise placed at tier t (or at the tiers of t's group, §3.4) whose `EAR_TIER` entry has **`inRound: true`**: a quick-answer format (§3.3 Items). Written dictation and other written-out formats (`staff-dictation`, `rhythm-build`, `two-part`, `bass-dictation`, `three-voice`, `one-hearing`, `grid-dictation`, `harmonic-dictation`, `jazz-dictation`; topicGroups.ts:12) are `inRound: false`: they are never in a round, **never in readiness**, and keep their path stars and skill evidence. "Available" means exactly E(t), practised or not. Each exercise e ∈ E(t) keeps its own record (its own recency order, weights and running sums, condition 3). **The tier is ready only when every e ∈ E(t) is usable** (its own weighted n_e ≥ 6 on ≥ 2 days), Σ n_e ≥ 20 on ≥ 3 days, and the test of condition 3 holds on **p̄ = the plain mean of p̂_e over all of E(t)**, with **`n_eff = min(Σ n_e / deff, |E|² / Σ (1 / K_e))`** (v11, m1: the effective size of a plain mean of |E| estimates, not Σ n_e). **The floor (m2):** each p̂_e is left unfloored; only the mean p̄ is clamped to [0, 1]. So the learner cannot choose which exercises the level means: an exercise never practised keeps the tier unready (round 8: 54–83 % promotion when only a chosen subset counted). The per-tier counts of E(t) are in §3.4. **The working tier (v12.2; DA round 2 major 2).** In an area with level L, the working tier is **the next tier or group above L that has content** in §3.4's sense (|E| ≥ 1 round-eligible exercise; tiers with |E| = 0 are grouped upward, so Melody Level 6 works toward L8, since T7 is empty). **A null level** (no level yet): the area's lowest tier with content (T0 where it exists; Theory and Improvisation start at their first content tier, never at a T0 that does not exist). **A placed area** (a `placedTier` p above L): the working tier is the content tier at or above p, so the first round confirms the placement; a lower re-test moves it down with p. An area with a level L and no content tier above it has no working tier; a **placed-only** area (§3.4: an area with no level and no round-eligible tier at or above its placed tier, or anywhere in the area when it has no placement) has none either. Coverage serves nothing there (today: Ear Improvisation). **Coverage (v12.2, chosen by measurement): least-covered-first on the working tier, never stopping.** Every eligible exercise of the working tier must reach n_e ≥ 6 on ≥ 2 days, and **DA serves it** (A-DA-COV): while the working tier is **open** and not yet ready, **the first 5 Ear-dose picks of each area segment in each Ear session go to its eligible exercises in ascending weighted n_e** (ties at random), whatever their coverage (with one Ear session a day this is the harness's 5 picks a day for the area; v12.5, round 11 m1). **Open (v12.5, round 11 m2; not "offerable", which keeps its §3.3 day meaning):** the working tier is open once **the first Path unit holding an exercise of E(t) is reached**; coverage then serves **every** exercise of E(t), including those in units not yet reached. The harness uses the same reading: `gate17.py` serves all of E from the first day, including the exercise the path never reaches (`GAPMODE=bal`); the other reading (every unit reached) is round 8's stall (0 % promoted); it serves only the working tier, **never a higher tier** (never T8 for a beginner). It stops when the tier is ready. This is `gate15`'s `GAPMODE=bal` on the working tier. **Why this rule:** the harness compared it with v12.1's stop-at-coverage (`uc`), with bottleneck-first by effective trials (`kish`, 5 picks and a 40 % share) and by lower bound (`lb`); `bal` and `kish` tie and reach the **ceiling**, the result of a learner who practises every exercise equally (the same 16 of 32 dense liveness cells hold under all picks balanced), `uc` falls to 1 of 48, and `lb` collapses liveness (it keeps feeding the exercise that looks weakest). So the remaining dense failures are the speed of readiness at |E| = 6, not coverage (§3.3). Without it a learner who only follows the path can stall for ever (round 8's practised-subset cells: 0 % promoted). **The threshold for large tiers (v12.4, option (d), main-session decision).** A tier with |E(t)| ≥ 5 needs P(q ≥ 0.70) ≥ **0.8** instead of 0.9. **Why:** with every one of 5–6 exercises required to be covered and averaged, the posterior narrows slowly, so readiness, not coverage, held back the dense learners (§3.2's coverage ceiling); the round still decides promotion at α 0.05 (retries α 0.005), so a looser readiness threshold lets learners reach the round sooner without loosening the test itself. Measured at 40 000 per cell: dense liveness at 180 days rises from 22 to **27 of 32**, **every dense |E| = 6 time cell holds** (v12.3: 82 of 96), and false promotion stays **≤ 7.1 %** (gap 0.8, 6 exercises; honest ≤ 0.01 %; subset practice ≤ 0.34 %), against 7.0 % before; learning ≥ 94.0 %. **Why 0.8 and not 0.85:** 0.85 measured worse on every gate it was meant to help (20 000 per cell, 120 days: dense liveness 19 of 32 against 22, 3 dense |E| = 6 time failures against 0) at the same false promotion (6.9 % against 6.8 %); 0.8 dominates it. **Rejected:** (c), a readiness set of the working unit's eligible exercises (at most 4) with the round drawing from the whole tier: dense liveness 17 of 32 at 120 days and **false promotion on subset practice 7.0 %** (against 0.08 %), because the round samples only part of what readiness skipped.
2. **Guess correction and weights:** as in condition 3: per trial `q_a = (s_a − g_a)/(1 − g_a)` **unfloored**; each exercise's p̂_e is unfloored too, and only the mean p̄ is clamped to [0, 1] (v11, m2). **Two-choice, aided, `inRound: false` and round-answer trials are excluded** (their `EarTrial` flags, §3.2a). §3A.2 rows 4 and 6 weigh 0.5.
3. **The readiness test (exact; R2; declared as amendment A-H2-7).** Over the trials at t since the last failed round at t (condition 4), newest first, with age a = 0, 1, 2, …:
   - each trial has a **guess rate** `g_a` (1/k; 0 for open answers) and a **trial weight** `v_a` (1; 0.5 for §3A.2 rows 4 and 6; two-choice and aided items are not in the record at all);
   - per-trial corrected score **without a floor**: `q_a = (s_a − g_a) / (1 − g_a)` (a wrong 4-choice answer gives −⅓);
   - recency weight `r_a = 0.5^(a / 10)` (half-life 10 trials);
   - `p̂ = clamp(Σ r_a · v_a · q_a / Σ r_a · v_a, 0, 1)` (**the guess correction is applied to the average; only p̂ is floored**);
   - **weighted** count `n = Σ v_a` (not the raw count), `m_d = n / distinct days`, `deff = max(1, 1 + (m_d − 1) · 0.15)`, `n_eff = n / deff`;
   - **cap (v7):** `n_eff ← min(n_eff, (Σ r_a v_a)² / Σ (r_a v_a)²)`, the Kish size of the recency weights. It needs a third running sum, Σ (r v)². **The age a is the trial's rank by `ts` after the sync merge**, and the cap uses **the same record as p̂** (trials at t since the last failed round) (m6);
   - posterior `Beta(1 + p̂ · n_eff, 1 + (1 − p̂) · n_eff)`;
   - **ready when P(q ≥ 0.70) ≥ 0.9, or ≥ 0.8 when the tier has 5 or more eligible exercises (|E(t)| ≥ 5; v12.4, option (d))** (v8, R1–R2: aligned with the SPRT's H₁ at 0.75 rather than 0.65), **with n ≥ 20 (weighted) on ≥ 3 distinct days.**

   **How this differs from H2 §1.6 (amendment A-H2-7):** H2 §1.6 applies the raw-count design effect to the recency-**discounted** counts; Ear uses a recency-weighted p̂ with n_eff from the **weighted raw** counts. Reason: the discounted record caps near 15 effective trials, so H2's reading would demand q ≈ 0.9 and fail the §3.3 time gate, while this reading meets both gates (§3.3 harness).

   **Readiness and the round (m13, m7, R1).** Readiness is a strong filter: over every eligible exercise, with the plain mean and the harmonic `n_eff`, a q 0.5 learner is ready at least once in **0–2.9 %** of cases in a year (v11, m8). **But readiness only sees practice.** When practice reads higher than the round tests (aided scores, other formats), readiness fires anyway, so **the round stays the real filter**: a first round at α 0.05, and stricter retries (§3.3) spaced by the growing cooldown.
4. **After a failed round at t:** only trials **newer than that round** count toward re-readiness at t (condition 1 and 3 again, per exercise), and **a growing cooldown** must pass: **3 · 2^(k − 1) days after the k-th failed or closed round at the same (area, tier)**, counted over the learner's lifetime (3, 6, 12, 24, 48, 96 … days; v8). k comes from the round records (§3.3). **The next round is a retry** (§3.3 Retries) while a failed or closed round lies within the past 365 days.

### 3.3 The promotion round (sequential; R4)

| Part | Rule |
|---|---|
| Offered (v10; PM owns, DA v15 points here) | **Cold rule (area-scoped).** A round, a pick, a re-offer or a resume may start only if there is **no warm-up evidence in the round's own area in the previous 8 hours, nor earlier that local day** (`dayZone`). Warm-up evidence is: (a) Ear-course takes in that area; (b) by-ear instrument takes that write Ear credit to that area (§3A.2 rows 2–6), which closes the warm-up route through Ear-credited instrument takes; (c) level-test or placement takes in that area, although they are not practice. Technique, and every other area, never warm it. **Across devices:** at merge, a round whose `startedAt` lies inside another device's warm-up window for that area is marked `warm` **unless its outcome was already shown as a pass**: it neither passes nor fails, its answers are discarded, and it does not count for the cooldown. **Item floor:** no round is offered on a day when fewer than **min(2, |E(t)|)** exercises of E(t) have no check due that day, so a tier with one eligible exercise can still be offered. **Waits:** the bounds in sessions are DA's measured ones, by load (DA v15 S1: normal ≤ 3 / 5 / 5, heavy ≤ 15 / 23 / 18 sessions; decline-once re-offer 4–5 normal, 11–17 heavy); v9's "≤ 2 at 1×" is dropped. **Where it runs (v11, M8):** a round is planned only **inside an Ear session** (DA v15 rule 2a: the session's first block on Ear). Home may show a card that **starts an Ear session**; it never runs a round inside another course's session. The area-scoped cold rule already protects coldness. **Which area a take warms (m12):** a take warms the area of its **primary** skill only; a secondary tag (a Melody item tagging a Harmony sub) warms nothing. **Two-course learners** (an instrument session before Ear on half the days): a learner whose round is cold on only half of the Ear days (`gate15`, `GAPMODE=bal`, 40 000 per cell) reaches a population median at q 0.75 of **≤ 25 days** (5 and 7 days a week, 10 and 20 a day), P(promoted in 90 days) ≥ 0.79, the rising learner ≥ 93.6 % promoted within 360 days, and gap-0.8 false promotion ≤ 6.9 % (round 10 m13). Never mid-block. The highest ready tier is offered |
| Items | Fresh generated items at t only (§3.4), **in equal shares from every exercise of E(t) that has no check due that day** (§3.2 condition 1; R2), interleaved, so a round never warms a cold check (H2:138). **Quick-answer formats only** (`inRound: true`): a choice of ≥ 3, placing one note, tapping ≤ 2 bars, naming one chord or cadence. No two-choice items, no written-out dictation. One hearing plus one replay, no hints. **Bias from the item rule (m8):** dropping exercises with a due check could tilt the round toward stronger exercises, because checks fall due sooner on weaker material; readiness's plain mean over all of E(t) bounds it, and the harness has a cell for it: a tier of 0.65 / 0.65 / 0.2 whose weak exercise has a check due on half the days gives ≤ 0.15 % false promotion, because the plain mean keeps the tier unready |
| Time model (one model, = DA v16.5) | 9 s mean per quick item, **each item capped at 11 s of answer time** (DA's 8–11 s), plus a 20 s brief. **First round:** mean ≈ 2.7 min (4-choice, q 0.5) to 3.8 min (3-choice, q 0.7–0.75); p90 ≈ 4.8 min (30 items) at q ≥ 0.5. **Retry** (§3.3 Retries): 17–28 items on average (17 at q 0.5, 24–28 at q ≥ 0.7), ≈ 3–4.5 min; planned at 4.5. **Max ≈ 5.8 min** (30 items at 11 s) for both, which the copy's "at most about 6" covers. DA plans a first round at 3 minutes and a retry at 4.5, and runs either to its decision |
| Decision (SPRT) | Per item, with guess rate g = 1/k (open answers g = 0, correct = aligned score ≥ 0.8): p₀ = g + (1 − g)·0.5 and p₁ = g + (1 − g)·0.75. The log-likelihood ratio is summed. **Pass** when it reaches ln((1 − β)/α), **fail** when it reaches ln(β/(1 − α)), with **α = 0.05 for a first round and 0.005 for a retry** (next rows) and β = 0.25. No decision before **10** items; a round played to **30** passes when the ratio ≥ ½·ln((1 − β)/α) (a retry: ¾·ln((1 − β)/α)), else fails |
| Simulated (40 000 runs per cell, first round, α₁ 0.05) | **4-choice:** q 0.4 → 0.8 %, 13.1 items · q 0.5 → **4.7 %**, 16.2 · q 0.6 → 18.5 %, 20.0 · q 0.7 → 49.9 %, 21.9 · q 0.75 → **69.4 %**, 21.4 · q 0.8 → 85.5 %, 19.7. **3-choice:** q 0.4 → 0.9 % · q 0.5 → 4.3 %, 16.8 · q 0.7 → 44.5 % · q 0.75 → 62.9 %, 23.1. **5-choice:** q 0.4 → 0.9 % · q 0.5 → 5.6 %, 15.5 · q 0.7 → 56.8 % · q 0.75 → 76.1 %, 20.5. **p90 of items = 30 for every cell at q ≥ 0.5** (q 0.4: 19–25); **2–41 % of rounds** reach item 30 (2.4 % at 5-choice q 0.4, up to 40.6 % at 3-choice q 0.7). A q 0.75 learner who fails a round passes a later one: the time gate below counts that. Open answers (g = 0) are simulated in the harness before ship |
| Retries (v9, R1; v10) | A **retry** is any round started within 365 days of a failed or closed round **in the same area, unless the area has since passed a round at a tier ≥ that failed tier** (v10 m7, v11 m4: a pass at a lower tier does not reset it). `warm` records count neither for the retry window nor for the cooldown. **Planned at 4.5 minutes** (a 5-minute block; DA v15 plans it so). It needs fresh readiness and the growing cooldown (§3.2 condition 4), and it is **stricter: α = 0.005, and a retry played to item 30 passes only at LLR ≥ ¾ · ln((1 − β)/α)**. A first round (none failed or closed in the past 365 days) is unchanged. Per retry, at q 0.5 it passes 0.2–0.4 %, at q 0.75 24–53 %, at q 0.8 42–77 % (3-choice … open answers; 200 000 runs); a retry takes 17–28 items on average (17 at q 0.5, 24–28 at q ≥ 0.7, 4-choice). **Why (round 7 R1):** practice can run easier than the round (aided scores, written dictation, other formats, favourite exercises); per-exercise readiness removes the uneven-exercise gap but not a uniform one, and the cooldown alone allows about 6.6 rounds a year, so a learner whose practice reads 0.8 while the round tests 0.5 was promoted 27–33 % of the time. The first round keeps its power, so most honest promotions are untouched. Harness: §3.3 gate |
| At 30 items | Only a round that **reaches item 30 in play** is decided by truncation: pass when the LLR ≥ ½ · ln((1 − β)/α), else a fail (§3.2 condition 4 applies). A closed or abandoned round is never truncated |
| Abandoned (R1, R2, v10) | Left before deciding (Back, a close, a crash or a call). **Every abandonment counts, at any item, item 1–4 included** (v10: no free early abandon, which closes the check-shifting route): the round keeps its LLR and answered items, its record becomes `abandoned`, and the next attempt is a **resume** with fresh items continuing the same SPRT. **A resume is allowed only on the device that started the round** (v11, B2); every other device sees an `abandoned` or `open` round of another device as **closed**, so one test never gets two chances. It is a **fail** (fresh readiness, the cooldown) when it is abandoned **while losing** (≥ 5 answered and LLR < 0) or when a **resumed** round is abandoned again. **Carried checks:** if a session ends during a round, the check pass planned for that session carries over as the **first block of that course's next session**, and counts as offered at that next open. **The 7-day close:** a round still open after **7 offerable days** closes without a pass. It counts as a closed round for the cooldown, is a fail (fresh readiness) if LLR < 0, and is otherwise re-offered after its cooldown as a new round. **An offerable day** is a local day on which an Ear session starts and neither the item floor nor a carried check blocks the round; days away from Ear are never blocked, but they are not offerable either, and **item-blocked and carry-blocked days do not age the close**. The cooldown counts calendar days. Its answers never count toward readiness |
| Pass | Level t and every level below it |
| Fail | No change, never "failed". The row reads "Level 3 ready · a short check comes back after more practice" / "רמה 3 · הבדיקה תחזור אחרי עוד תרגול". The next round follows §3.2 condition 4 (fresh readiness and the growing cooldown; m11: the same copy covers a learner waiting out a cooldown) |
| Skip, Later and picks | A declined round is re-offered on the next day the cold rule holds; never a miss. **"Later" on a resumed round:** after one "Later" it becomes a **pick**, and a pick opens only when the cold rule holds. The 7-day close still ends any open round (offerable days). **A learner who declines twice and picks a good day** cannot warm up (cold rule) and spends a round against the cooldown either way; the harness's good-day cell (round accuracy 0.05 above the practice-measured q 0.5) bounds it: at most **0.21 %** false promotion in 365 days at any guess rate (3, 5 and 7 days a week) |
| The round record (v11, B2, M7) | One synced record per round, **sharded per area: `ax:ear:log:round:<area>`** (`toneturn_drill_items`, class `merge`), merged by its own `mergeAxisRow` branch (A-SM-10). **Compaction:** final records older than 365 days fold into a per-(area, t) summary `{k, lastFailAt, lastPassAt}`, which is all the cooldown and the retry window need; a size test keeps each row ≤ 24 KB. **Id: `ear:<area>:<t>:<deviceId>:<startedAt>`.** **Fields:** `{id, area, t, deviceId, startedAt, localDay, answered, score, llr, status, resumed, abandonCount, offerableDays, warm, retry, shown, closedAt}`; `shown` is set when the outcome was shown to the learner (a pass with its moment and +100 XP, or a fail line). **Merge per id:** status passed > failed > closed > abandoned > open, and the winning side supplies every other field; `resumed`, `warm`, `retry` and `shown` are or-ed. **A shown pass is absorbing** (v11, B2): no merge marks it `warm` or `retry`, and none revokes it; the level and its XP stand (P1). Warmth and retry are judged only for outcomes **not yet shown**. **Across ids:** cooldown and retry are computed from the **union** of all devices' records. A first round that started offline inside another device's cooldown, or after another device's failed round it had not synced, becomes a **retry** at merge (α 0.005, the ¾ bound) if its outcome has not been shown; **if it was already shown as a pass, it stands** (an accepted exception, logged with fixture G8-i-c). A round started inside another device's warm window is `warm` unless already shown as a pass. Derived: k (failed and closed records), the retry window, "trials newer than that round" (`closedAt`), the 7-day close (`offerableDays`). `ready` is derived each session, not stored |
| Refresh round (A-EI-3) | After ≥ 60 days off, or when the EI range spans > 1 level, a refresh round at the current level is offered. Pass confirms; fail never lowers |
| Reliability (A-EI-3) | The Ear hint stays hidden until a test-retest r ≥ 0.8 is measured in phase E |
| Copy | **First round:** "A short check: about 3 minutes (at most about 6), no hints." / "בדיקה קצרה: בערך 3 דקות (לכל היותר כ־6), בלי רמזים." **Retry** (planned at 4.5 minutes, DA v15; m12): "A short check: about 5 minutes (at most about 6), no hints." / "בדיקה קצרה: בערך 5 דקות (לכל היותר כ־6), בלי רמזים." · fail: "Not this time. Keep practising and the check comes back." / "לא הפעם. ממשיכים לתרגל, והבדיקה תחזור." |

**Harness targets (phase E, ship gates):**
- **per round, per answer kind** (m6): the simulated rates above for k = 3, 4 and 5, ± 2 points each, and for open answers (g = 0);
- **the gate (v11): false promotion < 10 % in any 365-day window, in every cell.** Cells: guess rates 1/3, 1/4, 1/5 and open answers; 3, 5 and 7 days a week; 5, 10 and 20 a day; pure, two-choice-heavy and carry-over-heavy mixes; **|E| = 3 and |E| = 6** (the largest real tier, §3.4); practice-vs-round gaps (practice q 0.55, 0.6, 0.8 against round q 0.5); practised-subset cells; a single-exercise tier; check bias; uneven exercises; a good day; the two-course cold rule; and the policies. **New in `gate15` (v11, M3):** at most **5 counted trials per contrast (exercise) per day** (the cold cap); **DA's coverage service** (`GAPMODE=bal` on the working tier: one area, one Ear session a day, so the first 5 picks of the day are that area segment's first 5; they go to its least-covered eligible exercises until the tier is ready, A-DA-COV; v12.2's figures are `bal`, 40 000 per cell, `f15_all.jsonl`; v12.1's `uc` figures are withdrawn); "ahead and away" is now an abandon that resumes after 8 days away (the offerable-day close, M6); the harmonic `n_eff` (m1) and the mean-only floor (m2). **40 000 learners per cell, 992 cells:** **v12.4 re-measure of every |E| ≥ 5 cell at the 0.8 threshold (40 000 per cell):** gap 0.8 at |E| = 6 ≤ **7.1 %** (4-choice, 5 days a week, 20 a day, 7.06 % ± 0.25); honest |E| = 6 ≤ 0.01 %; practised subset ≤ 0.01 %; **subset practice** (4 of 6 exercises practised at q 0.75, the other 2 at q 0; also with practice at 0.9) ≤ **0.34 %**. |E| ≤ 4 cells are unchanged (their threshold is unchanged).

  | Cell (round q 0.5 unless stated) | Worst cell | False promotion in 365 days |
  |---|---|---|
  | honest, |E| = 3, all 108 schedules; |E| = 6 | 3-choice, 5 days a week, 5 a day, half two-choice | **0.14 %**; 0.0 % |
  | gap: practice q 0.55 / 0.6 | 3-choice, 7 days a week | 0.8 % / 3.8 % |
  | **gap: practice q 0.8** (|E| = 3 or 6, pure or carry-over, cold on half the days) | 4-choice, 5 days a week, 20 a day | **7.06 % ± 0.25** (v12.4) |
  | practised subset (4 or 6 eligible, 1–2 never reached by the path, q 0.1 there) | any | ≤ 0.3 % (coverage makes them practised; their low accuracy keeps the tier unready) |
  | single eligible exercise, honest / gap 0.8 | 3-choice, 7 days a week / 4-choice, 3 days a week | 2.9 % / 6.7 % |
  | check bias; uneven exercises; good day | 3-choice, 7 days a week | 0.14 %; 0.14 %; 0.26 % |
  | policies, honest / gap 0.8 | 3-choice losing / 4-choice ahead-and-away | 0.09 % / 6.6 % |

  **Without the retry rule** (cooldown only), the gap-0.8 cells reach 27–33 %; the alternatives tried in round 7 (a lower first-round α, a steeper cooldown, pooling failed-round answers) left them near or above 10 % or broke the learning and time gates.
- **lifetime (information, not gated):** 7 days a week, 20 a day, P(promoted by 3 years): honest q 0.5 at most **0.3 %**; **gap practice q 0.8, round q 0.5: 10.7–11.7 %**; within any one year at most 7.1 %.
- **report P(ever ready)** beside P(promoted) for every cell (m13): honest q 0.5, first 365 days: **0–2.9 %**.
- **time gate (v12.4, `bal`; |E| ≥ 5 at 0.8).** **Bound (v12.5, round 11 m5): a cell holds when its population median time to promotion is ≤ 30 days; medians are whole days, so with the ± 1-day rounding band below the effective bound is ≤ 31 days** (v12.6) (non-promoted learners count as beyond 90; P(promoted in 90 days) is reported beside it). **The population median**, at q 0.75, over 90 days, for **never quits** and **quits when losing** (leaves at item ≥ 6 once LLR ≤ 0.6 · ln(β/(1 − α)), a fail), at |E| = 3 and |E| = 6 with the cold cap and the coverage service. **|E| = 3: holds in 132 of 216 cells**, P(promoted in 90 days) 0.76–0.98 there; **in the dense cells (≥ 5 days a week and ≥ 10 a day) 95 of 96 hold**; the one dense failure is 5 days a week, 10 a day, half two-choice (median 31). **|E| = 6 (v12.4, threshold 0.8, 40 000 per cell): holds in 162 of 216**, P(promoted in 90 days) 0.76–0.99 there; **every dense cell holds** (96 of 96). **Sparse cells** (≤ 3 days a week or ≤ 5 a day) that fail are accepted exceptions (too few counted trials): |E| = 3 medians 31–79 days; |E| = 6 (v12.4) medians 31–81 days, every one within 90 days. **The one dense |E| = 3 failure** (5 days, 10 a day, half two-choice, median 31) is a stated exception; |E| = 3 tiers keep the 0.9 threshold. **Marginal cells (v12.5, round 11 m5):** the ± 1-day band is **whole-day rounding, not a confidence interval** (at 40 000 runs the median's standard error is about 0.1 day; v12.6, round 12 m6): a cell whose population median is 29–31 days is **marginal** and listed with its number, and the gate reads ≤ 31 as holding, so a re-seed cannot flip the published result; a cell at 32 or more fails or is a stated exception; the gate passes when every dense cell outside the band holds or is a stated exception. |E| = 6: **13 marginal** (11 at 29–30, 2 at 31), one dense: 3-choice, 5 days a week, 10 a day, half two-choice, quits when losing, median 30. |E| = 3: **17 marginal** (13 at 29–30, 4 at 31); dense: 3 cells at 29 and the one dense failure (median 31), which is therefore marginal. "Quits at LLR < 0 after item 5" is reported (4 cells at |E| = 3 with no median within 90 days, P ≥ 0.42). Single-exercise tiers: median 15–17 days.
- **learning-learner gate (≥ 90 % promoted within 360 days; q 0.5 → 0.8 over 180 days):** **holds**: 93.0–100 % at |E| = 3 (72 cells), **94.0–100 % at |E| = 6 under the 0.8 threshold** (24 cells, 40 000 each), 93.6–100 % for the two-course learner.
- **liveness gate (v12.4; option (d) with the 180-day horizon): a path-driven learner** (shares 0.5 / 0.3 / 0.1 / 0.05 / 0.05 / 0 over |E| = 6, one exercise never reached by the path, served only by A-DA-COV), q 0.75. **Bound: ≥ 90 % promoted within 180 days; marginal (v12.5, round 11 m5) = within ± 0.3 points of 90 % (the 95 % interval at 40 000 runs)**, listed with its number and not flipped by a re-seed. **Dense cells (≥ 5 days a week and ≥ 10 a day), 40 000 per cell: 27 of 32 at or above 90 % in this run**, population medians 9–29 days: **25 clear holds; 3 marginal**: 3-choice, 7 days, 10 a day, pure 90.26 %; 3-choice, 5 days, 20 a day, pure 90.28 %; 3-choice, 7 days, 20 a day, half two-choice 89.83 %. **4 stated exceptions below the band (all 3-choice):** 5 days, 10 a day, pure 89.2 %; 5 days, 10 a day, half two-choice 86.4 % (median 29); 5 days, 20 a day, half two-choice 88.1 %; 7 days, 10 a day, half two-choice 88.4 %. **Sparse cells** (≤ 3 days a week or ≤ 5 a day) are accepted exceptions (too few counted trials). Without A-DA-COV this learner is **never** promoted.
- **precision (m8):** 40 000 learners give ± 0.3 points at 95 % near 10 %.
- **What the harness simplifies (round 10 m13):** one area per learner with one Ear session a day, so DA's "first 5 picks of each area segment in each Ear session" is the harness's first 5 picks of the day (v12.5, m1); the cold cap counts **per day** (`CAP5`), not per 8 hours, which is conservative for the time gates (it allows fewer counted trials than the rule); no practice is modelled during a cooldown (round 8 found this immaterial); the 7-offerable-day close never fires, because a resume always happens on the next active day; cross-device rounds (the G8-i-c exception) and multi-tier coverage targeting are not modelled.
- **Challenge rises without rank (owner principle; v12).** In every exception cell above, formal promotion lags but **practice difficulty keeps rising**:
  - **within a tier**, item selection follows the internal Elo (`courseElo`, §2.6) and the working edge (SM): an answer streak at ≥ the target accuracy raises the served item difficulty at once, whatever the level shows;
  - **across tiers**, the Path opens the next units by their own steps' ✓, never by the area level, and readiness at t + 1 is counted as soon as t + 1's exercises are practised, so a learner can be ready, and offered a round, at a higher tier first (the highest ready tier is offered);
  - **on the instrument**, every clean take raises the tempo ladder (memory key-session-must-develop), and the strengthen queue serves new keys.

  **Harness check (G5-ch):** a learner whose level is held flat for 60 days while accuracy stays ≥ the target must see the served difficulty (the Elo target of the items served, or the ladder tempo) rise in every 14-day window; a learner held flat below the target sees it hold, never fall below the tier.

If a gate fails, the retry α halves (0.0025) and the harness re-runs; no trial weight is lowered as a fix (§3.2). Script: `measure/ear-gate.py` is written in phase E from the v11 scratch model `gate15` (vectorised; per-exercise records over every eligible exercise, 1–6 per tier; readiness only when every one is usable; the cold cap of 5 counted trials per exercise per day; DA's coverage service; equal-share rounds over those without a due check; the item floor min(2, |E|); a cold-day share; the cooldown; the retry rule; device-bound resumes with the offerable-day close (an abandon resumes on the next Ear day); all guess rates; the five policies; gap, subset, single-exercise, check-bias, uneven, good-day and path-driven cells; fixed and rising q; 90, 120, 365 and 1 095 days; the population median). Its full matrix is the ship gate.

### 3.4 Content per tier, and grouping (R5)

**Grouping.**
- A **content-bearing tier** has ≥ 1 exercise placed at it.
- A tier with **no round-eligible exercise** (|E(t)| = 0, only written dictation) is **grouped** with the next tier above it that has one (v10, R3). A tier with one eligible exercise is **not** grouped: it can be offered (the item floor is min(2, |E(t)|)), and Ear-MAP-2 reports it as a content gap.
- A round for a group lo…hi draws from the eligible exercises of the group (all of them sit at hi, since only tiers with |E| = 0 group). **Passing gives hi (the group's top content-bearing tier) once.** The area's next round is for the next tier or group above hi.
- Tiers inside a group are never awarded separately. A tier with no content is never awarded at all.
- **`material-top` and placed-only, one status each (v12.5, round 11 M2).** An area that **has a level** and no round-eligible tier above it is `material-top` (SM: "Top of the current material"). **Placed-only (the one definition; §2.3, §3.2, §3.5 and §9.10 cite it):** an area with no level and no round-eligible tier at or above its placed tier, or anywhere in the area when it has no placement (Improvisation below). It is never `material-top`, has `status = 'placed-only'`, and **is never offered a round at any tier, below `placedTier` included**: rounds start at the working tier, which it lacks. A tier with |E| = 0 and nothing above it is never awarded.
- **Ear-MAP-2 (v12.5)** reports every tier with |E(t)| < 2 as a **content gap**, and a **placed-only** area (the definition below) as a **placed-only content gap**: a warning that blocks that area's levels, **never the build**. It **fails** only on an `EAR_TIER` entry without `inRound`, or on a content-less tier being awarded (§9.10).

**Round-eligible counts per tier, in topic levels (v11, M1; `inRound` from `EAR_TIER`):**

| Area | |E(t)| by level 0 … 8 | Content gaps (|E| < 2) |
|---|---|---|
| Melody | 3 · **4** (`basics-samediff` 1–3, `sight-read` 2) · **1** · **3** (`figure-out` 1–2, `intervals-all` 2) · **1** · **1** · **3** (`intervals-all` 4, `compound-intervals` 1–2) · — (L7 no content) · 3 | L2, L4, L5 |
| Harmony | **1** · **1** · 2 · 2 · **3** (`seventh-chords` 1, `function-ear` 2–3) · **4** (`cadence-types` 1–2, `where-home`, `seventh-chords` 2) · **4** (`cadence-types` 3, `modulation` 1–3) · **6** (`cadence-types` 4–5, `chorale-rn` 3–4, `modulation` 4–5) · ≥ 3 | L0, L1 |
| Rhythm | **1** · 2 · **3** (`meter-feel` 1–2, `rhythm-errors` 1) · **1** · **3** (`meter-feel` 3, `tempo` 1–2) · (5–7: per the audit) · ≥ 2 | L0, L3 |
| Sight-reading | 1 per tier ([A] rows; L4 `sight-read` is offered alone) | every tier until a second topic exists |
| Theory | — · 2 · 1 · 3 · 3 · [A] · 1 · 2 · [A] | L2, L6 |
| Improvisation | — · **0** · **0** · **0** · — · (tier 5 content) · [A] 6–8 (`call-response` is two-choice, so not round-eligible) | L1–L3: placed-only until a ≥ 3-choice variant exists |

**The largest real |E(t)| is 6** (Harmony L7), so the time-gate and learning-learner matrices run at |E| = 3 and |E| = 6. The counts follow the tables below with written dictation removed; the audit (phase E) re-counts them in code. A quick-format variant of a dictation topic ("place one note", "which bar changed") would close a gap without changing the rule.

**Tables.**
- [S] marks syllabus rows (A6 §1.2); [A] marks app anchors. Mapping: G1 → T1, G2–3 → T2, G4 → T3, G5 → T4, G6 → T5, G7 → T6, G8 → T7, beyond → T8.
- Each topic level has exactly **one** tier (m17).

**Melody**

| L | Content | Exercises | Basis |
|---|---|---|---|
| 0 | High and low, the home note | `basics-highlow`, `key-notes`, `octave` | [A] |
| 1 | Same or different; spot a change and say where | `basics-samediff` 1–3, `sight-read` 2 (re-placed at the audit) | [S] ABRSM G1 C |
| 2 | Recall a short phrase; 3rds, 4th, 5th, octave up and down | `intervals-all` 1 (+ descending items: content fix), `staff-dictation` 1 | [S] G2–3 |
| 3 | A melody from memory, 4–5 notes; all 12 ascending | `staff-dictation` 2, `figure-out` 1–2, `intervals-all` 2 | [S] G4 |
| 4 | Longer recall; harmonic intervals | `staff-dictation` 3–4, `intervals-all` 3 | [S] G5 |
| 5 | The upper part of two | `two-part` 1–2, `two-voice` 1 | [S] G6 |
| 6 | The lower part; compound intervals | `two-part` 3–6, `intervals-all` 4, `compound-intervals` 1–2 | [S] G7 |
| 7 | The lowest of three: **no content yet**. T7 has no content, so it is never awarded; after L6 the next Melody round is **L8** (m7) | — | [S] G8 |
| 8 | Jazz and guide-tone lines; a chorus transcribed | `jazz-dictation`, `guide-line`, `jazz-phrase`, `interval-cells` | [A] owner basis |

**Harmony**

| L | Content | Exercises | Basis |
|---|---|---|---|
| 0 | Major or minor | `triads` 1, `lesson:major-minor` | [A] |
| 1 | Major and minor triads on the keys | `chord-read` 1 | [S] RCM L1 |
| 2 | + diminished and augmented; tonality | `triads` 2, `scale-types` 1 | [S] G3 |
| 3 | Root, 3rd or 5th; I, IV and V | `ct-degree` 1, `function-ear` 1 | [S] RCM L3 |
| 4 | The dominant 7th; I–IV–I and I–V–I | `seventh-chords` 1, `function-ear` 2–3, `grid-dictation` 1 | [S] RCM L5 |
| 5 | Perfect or imperfect; dim7; I–IV–V | `cadence-types` 1–2, `where-home`, `seventh-chords` 2, `harmonic-dictation` 1 | [S] G6 |
| 6 | Interrupted cadences; modulation to V, IV or the relative | `cadence-types` 3, `modulation` 1–3 | [S] G7 |
| 7 | Plagal; chords with inversions; modulations from minor | `cadence-types` 4–5, `harmonic-dictation` 3, `chorale-rn` 3–4, `modulation` 4–5 | [S] G8 |
| 8 | Cadential 6/4, 9ths, progressions; jazz harmony | `harmonic-dictation` 4–6, `grid-dictation` 3–8, `upper-rootless`, `extensions`, `jazz-changes` | [S] RCM L9–10; [A] |

Modes by ear (`scale-types` 2–5) enter with `owner:` basis, proposed at T4–T6.

**Rhythm**

| L | Content | Exercises | Basis |
|---|---|---|---|
| 0 | Keep the beat | `basics-beat` 1 | [S] Initial |
| 1 | Pulse with the strong beat; a rhythm change | `basics-beat` 2, `rhythm-memory` 1 | [S] G1 |
| 2 | 2, 3 or 4 time; which beat changed | `meter-feel` 1–2, `rhythm-errors` 1 | [S] G2–3 |
| 3 | Simple dictation; name the time | `rhythm-build`, `time-signatures` 2 | [S] G4 |
| 4 | 3/4 and 6/8; tempo changes | `meter-feel` 3, `tempo` 1–2 | [S] RCM L4 |
| 5–7 | Syncopation, mixed and odd meters: `time-signatures` 3 and `rhythm-memory` 2+ are placed at **one** tier each at the audit. Content-less tiers are skipped, so at most 2 levels come from this content | as said | [A] owner basis |
| 8 | Polyrhythm to 7:4, swing | the polyrhythm and swing topics | [A] |

**Sight-reading**

| L | Content | Basis |
|---|---|---|
| 0 | Treble clef | [A] `note-reading` level for the treble clef |
| 1 | Bass clef | [A] |
| 2 | Grand staff; reading rhythm in simple time | [A] `rhythm-read` |
| 3 | Ledger lines | [A] |
| 4 | Sight-singing 5–6 notes (`sight-read`; sung sight items via §3A row 3). **Single exercise:** offered alone (a content gap, v11 M4) until a second sight-singing topic exists | [S] G4–5 |
| 6 | Alto clef | [A], board check at the audit |
| 7 | Tenor clef | [A] |
| 8 | Transposing instruments | [A] `transposition` 2–3 |

Each `note-reading` level id gets exactly one of these tiers at the audit, anchored on the order at gameTiers.ts:143–148.

**Theory**

| L | Content | Basis |
|---|---|---|
| 1 | Note values; key signatures up to 2 | [A] `note-values`, `key-signatures` 1 |
| 2 | Up to 4; major scales | [A] `key-signatures` 2 |
| 3 | Up to 6; the relative minor; triads named | [A] `key-signatures` 3, `circle-fifths` 1–2 |
| 4 | Intervals named; binary, ternary, 12-bar | [S] G6 D (`voice-count` 4, `form` 1–2) |
| 5 | Modes and chord-scales; Roman numerals | [A] |
| 6 | Functions, secondary dominants | [A] `theory-facts` |
| 7 | Modulation means; song forms | [A] `modulation-means`, `song-form` |
| 8 | Jazz theory; the Harris terms (owner-verified only) | [A] |

Theory has no Level 0. It starts at Level 1 (M4).

**Improvisation**

Improvisation starts at Level 1. `call-response` has 4 levels in src, all **two-choice**, and PM places 3 of them at tiers 1, 2 and 3 [A]. **Two-choice items are never round-eligible** (§3.2), so **Improvisation T1–T3 have |E| = 0 today**. **Rule (v12.2; DA round 3 minor 2; wording v12.6), for any placed-only area (the definition above; a content-less tier inside a content-bearing area is grouped upward instead): it is a content gap.** No round is offered and no level is awarded there; the area shows its `placedTier` hollow ("Placed: Level N · a check needs new exercises" / "שיבוץ: רמה N · לבדיקה צריך תרגילים חדשים"), or "No level yet" without one; its practice still earns effort and Path ✓ by the step rules. This is the area's **one** status (never `material-top`). Ear-MAP-2 reports it as a **placed-only content gap**: a warning that blocks that area's levels, not the build (§9.10). Until it has round-eligible content it is not counted in the course majority (§2.3) and has no working tier (§3.2). A two-choice round with a stricter bound was rejected: the harness never measured two-choice rounds, and §3.2 excludes two-choice evidence because it inflates readiness (round 5). The content fix is a ≥ 3-choice or open variant of `call-response` ("which answer fits", or sing / play the answer). L5 is offered once tier 5 has content (the [S] ABRSM Jazz G5 4-bar answer); tiers 6–8 cover answers over changes [A]. Four passes of call-and-response can never give Level 4: there is no tier-4 content, and a group pays once.

**Content gaps:** see the counts table above (every tier with |E| < 2, plus Melody L7 with no content), and the content items: Rhythm L3 clap-back, descending intervals at L2, a second sight-singing topic.

### 3.5 Ear statuses

| State | en | he |
|---|---|---|
| ready | Level 3 ready · a short check is next | רמה 3 מוכנה · בדיקה קצרה בהמשך |
| seeded | From your piano / guitar / bass / drums / singing: Level 3 ready (§3A.4) | מהפסנתר / מהגיטרה / מהבס / מהתופים / מהשירה: רמה 3 מוכנה |
| after a fail | Level 3 · a short check comes back after more practice | רמה 3 · הבדיקה תחזור אחרי עוד תרגול |
| lapsed | Level 2 · last practised 5 weeks ago | רמה 2 · תרגול אחרון לפני 5 שבועות |
| placed-only (§3.4) | Placed: Level 3 · a check needs new exercises (no placement: No level yet) | שיבוץ: רמה 3 · לבדיקה צריך תרגילים חדשים |

### 3.6 Interim Ear state (if phase E slips; R2)

- Ear areas show the §2.2 "no level" status lines.
- Ear Path sections are labelled by unit only, in today's topic order, with no level headers.
- The Ear seal keeps today's checkpoint.
- `course_levels.ear` is omitted.
- No Ear moment, chips or radar levels are shown.
- **The phase-2 test renders the Ear course with no level source** and checks every screen in the render set (no "Level", no Elo, no crash).

---

## 3A. Ear evidence from other courses (model A) and the leak fixes

### 3A.1 Leaks and freshness (phase E0)

**L1, the unfiltered tags.** The w 0.5 tags (events.ts:46 `*-phrase`, :68 `d-ear`, :101 `quality2/3`) pass `subEvidence`'s `t.w >= 0.5` (`subEvidence` path.ts:987, the filter at :991). They can ✓ up to 172 Ear steps.

**L2, technique shares into Ear Elo.** `secondTag` (events.ts:39–101) writes about 45 played families into Ear skills.

**Freshness (AF B.4, now part of phase E0):**

| Change | Where |
|---|---|
| `Channel` gains **`'played'`** and **`'time-fresh'`** (row 6) | drills/channel.ts:8 |
| **Novelty = the key-relative fingerprint (AF "Shape"; R3 of rounds 5 and 6).** The shape key is **not** the item id: many generators seed their material by key (`genKeysEar`, generate.ts:3581, `rng(\`k-ear:${s.kind}:${key}:${op}\`)`; `g-ear` guitarEar.ts:114, :150; `b-ear` bassEar.ts:66; `b-read` bass.ts:1849, :2329; `b-posread` bass.ts:2518; `b-time` synco16 bass.ts:754; 27 `rng(\`…\`)` generators in src/engine/drills). And it is **not relative to the lowest note**, because generators fold each key into a fixed register (`voiceLead(pcs, prev, 55|52, 74|72)` progGrid.ts:448–451; `pitchIn` soloPiano.ts:55; `rootOf` bass.ts:73), so a transposed item comes out in another inversion. **`shapeKeyOf(drill)`** (novelty.ts) = `family:level:` + a hash of every sounded event of `drill.notes` (or `drill.listen.notes` for by-ear items) as **((pitch − tonicPc(s.key)) mod 12, onset − the item's first onset, duration)**, rounded to 1/24 beat and sorted; drum voices keep their GM note (they have no key). So a **true or register-folded transposition has the same fingerprint**, while a key-seeded new melody (`k-ear` 1–9, `g-ear`, `b-ear`, `b-read`, `b-posread`) has new degrees and stays fresh; a different lead-in or count-in never makes a repeat look new. **What it merges and splits (m6):** `mod 12` also merges register and direction (a 5th up and a 4th down, a unison and an octave, a 3rd and a 10th share a fingerprint), so a different interval item can read `ear-known`: conservative. `family:level:` does the opposite: the same material in two families or levels is fresh **once in each**, which is liberal; the shared lick banks (the `*-phrase` families) are therefore keyed by material, `phrase:<lickId>`, not by family. **Voice items (m5):** a `VocalItem` has no key; its `steps` are offsets from the first note (vocal.ts:702–710), so its fingerprint uses **(pitch − the first note) mod 12**, onset and duration. No seed and no generator change are needed. **In the TV / BADGES test-path text, "shape key" means this fingerprint.** `channelSeen` (fingerprint → last day, union) is stored in `ax:<course>:seen:<family>` rows, sharded by family (SM §4.8) | novelty.ts |
| **`READ_FAMILIES`** (channel.ts:17) gains `d-notation`, and `d-indep` items with `show: 'staff'` (row 4) | channel.ts |
| **`time-fresh`, decided per item (R3):** the **onset fingerprint** = the same hash over (onset − the item's first onset, duration) of the notes the learner **plays**, pitch dropped (drum voice kept). A take of a time family (row 6) is `time-fresh` when its onset fingerprint is not yet in `channelSeen` and no demo or listen-first preceded it. Which families qualify follows from the code, item by item: **`k-rhythm`** varies the played rhythm per item, so it earns `time-fresh`; **`b-time`** earns it only on its key-seeded rhythm levels (synco16, bass.ts:754), not on levels 4–7 that vary only the click; **`d-time`** 1–9 vary the click, not the played rhythm, so their onset fingerprints repeat and they never earn it. No family list is kept: the fingerprint decides | channel.ts, novelty.ts |
| **Level tests are not practice.** The shared data layer (the `test` kind, test ids, writers, time, `streakDays`, `testsDone`) is **SPEC-TEACHER-VIEW §4.2**; the badge-specific steps (`TakeOpts.test`, events, `App.take()`, `recordDrillNow`, selection, `practiceEvents()` / `practiceResults()`) are **SPEC-BADGES §10 A-PM-3**. PM adds only what §3A.8 lists | §3A.8 |
| **Voice events (row 3):** the event builders in Vocal.tsx:1144–1150 (and the memory items after :1150) write `ch`: `ear-fresh` for a sung item heard first whose melody is fresh (a note-shape fingerprint not yet in `channelSeen`, or a fixed melody on first exposure), `page-sight` for a first-sight `v-sight` / `v-quick` item, otherwise `ear-known` / `page-known`. Their Ear skills (`sight`, melody skills) follow §3A.2 row 3, so known sung repeats stop feeding Ear | ui/Vocal.tsx |
| `defaultChannel` (channel.ts:24–33) is rewritten. Returns `played` for derivable families (AF R1). Returns `ear-fresh` / `page-sight` **only** when the item's **note-shape fingerprint** is not in `channelSeen` (first exposure), no demo or listen-first preceded it (R5), and for fixed melodies on first exposure only (R3c); fixed charts become fresh again after ≥ 60 days (R3d). Otherwise `ear-known` / `page-known`. **A true transposition has the same fingerprint, so it is `ear-known`; a key-seeded new melody has a new one, so it is fresh** | channel.ts |
| `takeChannel` (channelPlan.ts:136); hear-and-continue → `played` (repMelody.ts:99, keyIndex.ts:464); lick by ear (LickTrainer.tsx:190); chart comp (Charts.tsx:551); counts, XP and stretch only for novel takes (channelPlan.ts:190–233, App.tsx:2109, :2150–2152, stretch.ts:104); snapshot minutes (snapshot.ts:264); coach demo → `-known` (Drills.tsx:2208) | as listed (AF B.4 rows) |
| **`RatingEvent.ch?: Channel`** is written at creation. `drillEvents(drill, m, at, sessionId, index, ch)` (events.ts:233) takes the take's channel from its three call sites: Drills.tsx:2261, :3359, :3424. `ear-fresh` / `page-sight` on an event **means novel**, so no separate flag is needed | events.ts, Drills.tsx |
| `subEvidence` (path.ts:980ff.) counts a non-primary tag only when `ch` is `ear-fresh` (Melody / Harmony / Rhythm subs) or `page-sight` (reading subs) | path.ts |
| `secondTag` → **`earTagsOf(drill, ch)`**. It writes Ear-course skills only for §3A.2 rows 2–4 and 6, on fresh takes, at the row's weight. Every other second tag goes to `instrument/<skill>` | earCredit.ts |

**The source rule (v12, owner M1).** Path ✓, `secured`, `subEvidence` (path.ts:987), `checkStep` (path.ts:1077–1110), the Ear frontier and every `EarTrial` read **only** lesson, topic and path-step answers and channelled drill events (`ear-fresh` / `page-sight` per §3A.2). These writers stay in the internal Elo and in effort (XP, minutes, streak, league, badges) and **never** reach those readers: `gameEvents` inside `recordGame2` (gameRating.ts:143–175), `recordGameRounds` (progress.ts:1004–1020), `recordTrueFalse` (progress.ts:1295), the chart player's improvisation (App.tsx:4975), licks "used" (App.tsx:4803, :4897) and My song's `dictation` / `sequences` events (mySong.ts:580). `practiceEvents()` gains a `source` filter with an **explicit allow-list** (round 10 m18): every event carries `src`, and only `src: 'lesson' | 'drill'` (a lesson, topic or path-step answer; a channelled drill event) passes; the raw writers tag `src: 'game' | 'tool' | 'chart' | 'lick-use' | 'mysong'`, and an event with no `src` passes nothing. `practiceEvents()` is BADGES-owned (A-PM-3, B13), so the filter is an open relay to BADGES and TV. **Guard G8-m (the writer registry):** every call site of `recordRatingEvents`, `recordGameRounds`, `recordTrueFalse`, `recordGame2`, `gameEvents` and `markPracticeDay` is listed in `tests/guards/writers.ts` with its `src`; an unlisted writer fails CI, and a fixture per source (`g:`, `improv:chart`, `g:mysong:`) asserts no Path ✓, no `EarTrial` and no frontier change. **TV v32.2 relay (v12.2; TV round 33 minor 6):** the **cadence builder** is a **tool with no effort credit** (TV §4.2.2: `opts.src = 'tool'`, no row, no XP, `tool` clock time, so it never reaches readiness, Path ✓ or effort); **Perform folds** into Time, Reading and Improvise (TV M2), so **`src: 'perform'` is a forbidden source**, and the `read:` and `clock:` events are absent after the fold (checked by `tv-perform-folded`, not by G8-m).

### 3A.2 The carry-over table (normative; EO §5)

Instrument evidence never gives an Ear level by itself. Only novel `ear-fresh` / `page-sight` takes count.

| # | Evidence | Ear area | Credit | Never |
|---|---|---|---|---|
| 1 | A shared concept step (§3A.6) | its own | ✓; its answers are Ear trials | — |
| 2 | By-ear playing, fresh (`k-ear`, `g-ear`, `b-ear`, `d-ear`, `k-phrase`, `g-phrase`, `b-phrase`) | Melody, Harmony, Rhythm by sub tag | readiness at full weight; ✓ at the tier; a seeded round once §3.2 readiness holds | repeats in a new key; after a demo; Harmony from a melody line |
| 3 | Sung, fresh (voice; `ch` from Vocal.tsx, §3A.1) | Melody (intervals, degrees); Sight-reading 4 (sight-singing) | full weight | vocal technique; known repeats |
| 4 | Sight-reading on the instrument, `page-sight` (**= `READ_FAMILIES`**: `k-read`, `g-reading`, `b-read`, `b-posread`, `b-up-read`, `d-read`, plus `d-notation` and `d-indep` staff items, added in E0) | Sight-reading tiers 0–3 (`notes`, `rhythm-reading`) | readiness at 0.5; ✓ up to the tier played | tiers 4+; `-known`; written scales |
| 5 | Playing from a symbol (harmony, voicing, Harris, walking, chart, form families) | Theory only | `knows` ✓ plus a seeded Theory round | any Melody, Harmony or Rhythm credit; any Elo |
| 6 | Time measured, **`time-fresh` only** (a time item whose onset fingerprint is unseen, §3A.1: in practice `k-rhythm` and the key-seeded `b-time` levels; `d-time` never qualifies) | Rhythm tapping topics | ✓ up to the instrument's Time level tier; `timing` at 0.5 on tapping subs | fixed rhythms; repeats; dictation, meter, swing by ear (their `meter` tags are removed) |
| 7 | Technique; improvisation families | none | none | everything |
| 8 | Instrument level | none directly | the seeded-round cap (§3A.4) | a level copied across |

### 3A.3 `knows` records

`knows:<conceptId>` = `{tier, at, src}`, written at a harmony or chart Stage A pass on a Theory-mapped concept. It is stored in `ax:ear:store` (union). It gives Theory ✓ and a seeded Theory round. Never Elo, never readiness.

### 3A.4 First Ear open and seeded rounds (P11)

**When.** At the first Ear open, and whenever new carry-over exists. An area with carry-over (rows 2–6) is offered a check **only when it meets §3.2 readiness at tier t** (accuracy included: P(q ≥ 0.70) ≥ 0.9 for a tier with ≤ 4 eligible exercises and ≥ 0.8 for ≥ 5, n ≥ 20 on ≥ 3 days, and no cooldown running), counting the carry-over at its row weights plus the area's own trials. There is no count-only trigger (R4).

**Copy.** One card per course:
- intro: "Your piano playing already counts here. A check of about 3 minutes (at most about 6) can start you higher." / "הנגינה בפסנתר כבר נחשבת כאן. בדיקה של כ־3 דקות (לכל היותר כ־6) יכולה להתחיל אתכם גבוה יותר.";
- one row per area: "<AxisName> · From your piano: Level 3 ready" / "<AxisName> · מהפסנתר: רמה 3 מוכנה". The source word follows the evidence (m18): piano, guitar, bass, drums, singing;
- buttons: "Check now" / "לבדוק עכשיו", "Later" / "אחר כך".

**The cap (row 8, m6).** t ≤ the related instrument area's shown level + 1. If the related area has no level, the cap is Level 1.

| Ear area | Related area |
|---|---|
| Melody, Harmony | that course's By ear (voice: Pitch) |
| Rhythm (by-ear rows) | By ear |
| Rhythm (row 6, `time-fresh`) | that course's Time (bass: Time & groove; drums: Grooves) |
| Sight-reading | that course's Sight-reading |
| Theory (row 5) | Harmony & voicings (bass: Lines & harmony; drums: none, cap 1) |

**Outcome.** Passing gives t and every level below it. Failing follows §3.2 condition 4. A level is never copied.


**The Ear level test** starts each area's anchor skill one rung below its seeded t's anchor rating (`placementPriors`; SPEC-PLACEMENT §9.2).

### 3A.5 The geography steps (P14, corrected to the facts; R7)

| Steps | What they are (topicsInstrument.ts) | Rule |
|---|---|---|
| `fret-chords` 6–7 | Bass content ("Bass: root, fifth, octave", "Bass: arpeggio shapes", :376–377). `levelPlays` is `[]` for them (:369), and the comment at :366–367 says they duplicate `bass-shapes` | **Leave Ear; no path.** Linked as `CONCEPTS` members of `bass-shapes` 1–2 |
| `fret-scales` 5 | Bass walking approach notes, "'bass-shapes' level 3" (:489); `levelPlays` `[]` (:491) | **Leave Ear; no path.** Linked to `bass-shapes` 3 |
| `string-notes` 1–4 | Bowed strings (`BOWED`, `forPlays: ['strings']`, first position, :265–283) | **Leave Ear. Hidden while no course offers strings** (a learner may pick "strings" in Intake, Intake.tsx:441, but no strings course exists) |
| `key-notes` 1–3 | keyboard map | stays in Ear, shared (`isKeysForAll`, courses.ts:194) |

**`inCourse` fix (courses.ts:190–206).** A step is an *instrument step* when any of these holds:
- its topic declares `forPlays` or `levelPlays`, even an empty or unmapped entry;
- its skill is `instrument`;
- its topic is in the **closed** instrument-geography set `INSTRUMENT_GEOGRAPHY` (m17): `fret-notes`, `string-notes`, `fret-intervals`, `fret-chords`, `fret-scales`, `bass-notes`, `bass-shapes`, `bass-intervals`, `bass-scales`, `key-notes`, `key-read`, `key-shapes`, `key-scales` (every `TOPIC_GEN` of topicsInstrument.ts except `play-back`). A new geography topic must be added to the set, or G8-d fails on it.

An instrument step belongs to the courses that `INSTR` maps from its plays, and **to no course** when nothing maps. It is **never** Ear, except for `isKeysForAll`. So an untagged or unmapped instrument-geography topic can never land in Ear again (G8-d).

**The generators stay (m12).** `bass-shapes` generates from `fret-chords` 6–7 and `fret-scales` 5 (topicsInstrument.ts:596, :608), so their `TOPIC_GEN` entries are kept; only their path membership changes.

**Migration.**
- Step ids are unchanged, so `facts.steps` keep their ✓.
- For a learner with ✓ on `fret-chords` 6–7 or `fret-scales` 5, the linked `bass-shapes` step shows ✓ through `CONCEPTS`.
- `string-notes` ✓ is kept but has no visible path.
- Ear units are rebuilt without these steps. A sealed unit stays sealed.
- Past rating events of these topics are refolded under `instrument/geography`, out of the Ear skills.
- The coordinator tells the owner about the routing correction. It is not a new owner question.

### 3A.6 Concept ids

`CONCEPTS` maps one conceptId to member step ids. Seeded from EO §2(a):
- `note-values` ↔ `drum-values`;
- `time-signatures` ↔ `d-count` 1 and 3;
- `note-reading` ↔ `key-read`;
- the Ear sight-singing steps ↔ `v-sight`;
- audiation;
- `fret-chords` 6–7 / `fret-scales` 5 ↔ `bass-shapes` 1–3 (§3A.5);
- the 11 ids already shared.

The audit completes the list to about 20, each entry with a reviewer and date (Ear-MAP-3). A ✓ on any member is a ✓ on all of them. Answers count once.

### 3A.7 Course-change checklist (Ear, Guitar, Bass)

| Item | Change |
|---|---|
| Course openers | Ear lists the carry-over. Guitar and Bass are unchanged (no step moves in) |
| Unit openers | Ear units without the 7 steps are rebuilt and their openers re-derived |
| Skill map / radar | The Ear radar on v7 axes |
| Level test | The Ear test with the seeded start; the 7 steps removed from Ear strands |
| Path | Level sections (§5) |
| Guards | G8 |

---

### 3A.8 Level tests: pointers, and what PM adds (v8; v10.1)

- **Level-test rules:** SPEC-LEVEL-TEST (instruments, voice) and SPEC-PLACEMENT §9 (Ear) are canonical: start point, `placedTier`, `drillStart` outcomes (`ax:<inst>:starts:4:<k>`), re-tests (2-tier gap, once per 30 days, `testsAt` / `lastTestXpAt` from rows), Placed steps and the `step-<mode>-<stepEnc>-<ts36>` session id (written only by a topic step's `stepSession` open, parsed by `[a-z0-9.~-]`; TV v32.2 §4.2.0), the durable ✓ (`ax:all:ticked:8:<k>`), what a test writes.
- **Level-test XP:** SPEC-BADGES v13.2 **D18**: a finished level test pays a fixed 20 XP, at most once per course in any 30 days, as its own XP-only `test-xp` row (session `testxp-<course>-<yyyymmdd>`, in `XP_ONLY_IDS` and TV's `reward` kind). The `test` row itself stays at 0 XP, and Ear catch-up and domain placements share the same window (`lastTestXpAt`). PM adds no level-test XP of its own: no level-up, moment or +100 comes from a test (§2.8).
- **The shared data layer:** SPEC-TEACHER-VIEW §4.2 (v32.4, `d381fe0a`) is canonical. That covers the `test` result kind and its SQL twin; the test ids `test-<course>-<c|a>-<ts>`, `testSessionId` and `testOf` / `toneturn_test_of`; the writers; time and minutes; the run lifecycle `endRun` / `detachRun`; companion XP rows; `mergeSynced` and `PROGRESS_FIELD_CLASS`; `streakDays`; and `testsDone`.
- **The badge-specific steps:** SPEC-BADGES §10 A-PM-3 and A-PM-9 (v13.8, `579106f3`) are canonical. That covers `TakeOpts.test`, `RatingEvent.test`, `App.take()` booking nothing, `recordDrillNow`, the five-answer day, selection, `practiceEvents()` (B13), `practiceResults()` (B14), the badge fixtures, and the synced fields badges read.
- **What PM itself adds** (and builds in phase E0):
  - **E0 freshness:** a test take writes its key-relative fingerprint (§3A.1) into `channelSeen`, so the item's next practice take is `-known`. `unseenIn` and the piano sight dose read `channelSeen`, not `takes`.
  - **Ear credit:** test events (`RatingEvent.test`) never reach `earTagsOf`, `subEvidence`, Ear readiness or the cold trials (§3.2, §3A). A Find my level answer is never an Ear cold trial. G8-a and G8-h cover it.
  - **The round:** a level test is never a promotion round. Its answers never count toward readiness, and its result sets only `placedTier` and the §3A.4 seeding.
  - **The voice level test (m4; v10.1):** VoiceLevelTest writes one `test` row at `onDone` when it had takes, and no `recordVocal` (SPEC-LEVEL-TEST §7; TV amendment A-LT-TV-1). Its sung items still enter **`channelSeen`** by their note-shape fingerprint (VoiceLevelTest.tsx, rendered at Vocal.tsx:446, runs `VocalSession` / `TimedSession` in test mode, which passes `test: true` to the novelty writer), so the next practice take of a tested melody is `ear-known`, never a row-3 `ear-fresh` trial. G8-j covers it.

## 4. Effort

- **XP "Level N" leaves:**
  - `level.ts` is deleted;
  - `LevelRing` and the `PlayerStrip` level line go (Arcade.tsx:132–170);
  - Recap `LevelBar` (Recap.tsx:416, called at :254) → `XpLine` "+35 XP · this week 240";
  - the keys `levelN` / `levelUp` / `levelXp` (strings.ts:20–22, :955–957) go.
- **League:** SPEC-SOCIAL v2 §3.2 owns `toneturn_league()` (placement at tier 1 for new players, names, the young and unknown-age rule) and §2.2 the Week XP. `firstTier` (league.ts:53) is deleted. The league card keeps its **per-course XP breakdown** (owner C7; SOCIAL §4.2). Daily peers: §10.2.
- **Momentum (owner M5):**
  - its two halves are named in effort words, **"Showing up"** / "מגיעים" and **"Work done"** / "עבודה שנעשתה", and the ring carries `LEVEL_WORDS.notCounted`, "Does not change your level" / "לא משפיע על הרמה" (one shared string, round 10 m4);
  - `promotions` = area level-ups of Level ≥ 1; `levelUpBonus` replaces `promotionBonus` (momentum.ts:162), +100 XP once per area and level;
  - `WeekGains.rating` (momentum.ts:22, :27, :30; storage/progress.ts:214) is removed; no "rating gained" or "rank promotion" term remains (A-PS).
- **One effort goal (owner P2):** the Today effort goal is **minutes** (DA's pace and TV's weekly target). The daily XP goal bar "12/30 XP" (TodayCards.tsx:152–160; `DAILY_GOAL_XP` Home.tsx:66) is deleted; **The effort goal is minutes; XP is never a goal** (XP still shows as effort: the league card, `XpLine`, §6.19's totals and History rows). Stretch bands and caps (SPEC-PRACTICE-SESSION §11.3) are unchanged effort rules.
- **Where effort shows (§4.4):**
  - The Effort card reads "Effort · this week" with `LEVEL_WORDS.notCounted` ("Does not change your level" / "לא משפיע על הרמה").
  - On the **friend** card the effort line shows **only when the server sends it** (SOCIAL §2.1 enforces "Share my stats"; the default is `'activity'` for 13+ and `'levels'` for young players or an unknown birth year).
  - **The teacher always sees** the effort line and `course_levels`, whatever `shareStats` says (TV A-PM-TV-1, owner-decided; m10).
---

## 5. The Path as a level ladder (A+)

### 5.0 Rules

| Rule | Detail |
|---|---|
| Sections | Levels 0…top. These replace `Section` (path.ts:114), `sectionOf` (:286) and `sections` (:271–272, :1752–1758). Header "Level 3 · ≈ ABRSM 4" (Ear: no hint until the gate) |
| Step placement | By content tier: `contentTierOf` (technique), `EAR_TIER` (Ear), the level a concept introduces (others) |
| Units | Inside one section |
| Markers | One per counted area at its level's section (slide 3); hollow at the placed section |
| Past sections | A section below the lowest counted area's level shows "done" / "הושלם", folded |
| Above | Fold into "Levels 5 to 8 · open on the way" |
| Concept nodes | "introduced" / "הוצג", or "concept" / "מושג" |
| Technique nodes | Derived (`unitStatus`): new · learning · near · closed |
| `rankHold` | Deleted |

### 5.1 Stars and step status

- `masteryStars` (path.ts:1940–1965) returns **0–3 plus `secured`**. Its `MASTER_STARS` and literal `4` returns go.
- **`secured`** (m9):
  - topic steps: ≥ 2 sessions ≥ 3 days apart, **and** ≥ 5 answers on the step's topic with EWMA accuracy ≥ 0.85, **and** no speed term. This replaces path.ts:1956–1961, whose `!ev || ev.n < 5` branch made it vacuous. It is a spaced-accuracy rule, not a cold test;
  - vocal steps: the next vocal stage is reached (path.ts:1948–1951).
  - **lick steps (M3):** the lick's own status, computed by **`lickStatus(l, inst, items)`** (replacing `lickStars`, licks.ts:601–610; SPEC-BADGES D08 and `lickClosedAt` read it), replaces its 0–5 stars (licks.ts:601–610, the `Stars` component's `of = 5` default, LickTrainer.tsx:104, and its lick calls): **new · learning · near · closed**, closed = a clean take at its target tempo in **≥ 3 keys** on ≥ 2 sessions ≥ 3 days apart, plus the **"all 12 keys"** mark (`keys12`) when every key is closed. `lickStatus` returns `{ status, keysAtTarget, keys12 }`. **The statuses on the star facts (v12.6, round 12 m2):** **new** = fewer than 3 keys clean at the start tempo and no key at target; **learning** = not new and fewer than 3 keys at target; **near** = ≥ 3 keys at target, the spacing not yet met; **closed** as above. **The star value is 0 exactly when the status is new**, and every learning lick has ≥ 1 star. **Every numeric reader of `lickStars` is mapped (v12.5, round 11 m6):** (a) **the Path step's stars** (LickTrainer.tsx:499, `onPathDone`) come from the status: new 0 · learning 2 when 1–2 keys are at target, else 1 (then ≥ 3 keys clean at the start tempo, by the definition of new) · near 3 (≥ 3 keys at target, the spacing not yet met) · closed 3 + `secured`, so `stepLadder`'s near at 3★ is unchanged; (b) **"known" / Use it** = `keysAtTarget ≥ 3` (`LICK_KNOWN_STARS` becomes `LICK_KNOWN_KEYS = 3`; readers `bookAfterTake` at LickTrainer.tsx:493 and `withKeyStars` at :837, renamed `withKnownKeys`); (c) **the displays** (`AbsorbFlow` :600, the lick row :606, the list :789) show the status word and "{k} of 12 keys", no stars; (d) **TV's `leaveMeasured` credit** (`stars > 0`) reads the mapped Path stars of (a), so it credits exactly when the status is not new (relay A-TV-2, §14.1). Listed in §8.2; The Path step is `secured` when the lick is closed; "all 12 keys" keeps it in the strengthen queue (all-12-keys) and feeds BADGES F09 / D01;
  - **transcription steps:** `secured` when the phrase is transcribed with ≥ 90 % of notes right on ≥ 2 sessions ≥ 3 days apart, the second on a fresh hearing (no demo that day);
  - **game steps (M1):** a game step is **never `secured` and never closed by play**. Played at its tier it shows **"introduced"** / "הוצג" (a ✓-less state); for the seal it counts by **the seal rule (§5.3)**, never toward the area level. DA §3.6's "game steps take their status from the game's tier" is replaced by this (A-DA);
  - **bonus steps:** excluded from the seal by **the seal rule (§5.3)**; their own type's closing rule applies (a bonus topic uses the topic rule);
  - **repertoire steps:** `secured` when the tune is in the SM §7 repertoire with a measured take at its stated tempo on ≥ 2 sessions ≥ 3 days apart;
  - **checkpoint steps:** closed only by the unit's promotion round (Ear, §5.3) or, on an instrument, by the checkpoint take passing the unit's tier measure (§5.3); never by stars.
- `stepLadder(opened, stars, secured, areaAtTier, placed, normal, everTicked)` (statusLadder.ts:149). **Order** (SPEC-LEVEL-TEST §6.2): (1) closed; (2) ✓ kept: a step in `everTicked`, read from `ax:all:ticked:8:<k>` by **`tickKey`** (catalogue ids course-free, so a bridge shares its ✓; unit-scoped ids, by the structural rule **"any `u<n>` segment"** (`check:u<n>`, `review:u<n>`, `game:u<n>:<game>`, practice ids `~u<n>p<k>`), course-qualified as `<course>/<stepId>`; a guard checks each id against its source in both directions; the shard hash is FNV-1a over the tick key), keeps its ✓, with "refresh" beside it on a slide or gap; (3) the Ear quick-check ✓: any **`pquick`** session of the step, meaning a quick check opened while it was placed, whose question items number the row's `total` (≥ 2, normally 3) and are all first-try right, read from synced rows (a failed check may be retried; no mark day is read); (4) **placed**; (5) the normal rules below. An Ear placement never gives a ✓ by itself (SPEC-PLACEMENT §9.5). The normal rules:
  - new when not opened;
  - learning when stars < 3;
  - **near** at 3★;
  - **closed** at 3★ with `secured`, or once the step's area level ≥ the step's tier;
  - **placed** (position 4 above): a step in `PathFacts.placedBy` while its normal state is below near (ladder), or, on a topic step, until the rating rules give ✓ **and** the step has an own answer; and no `pquick` pass. It is hollow, with the line "Placed · play / sing / answer to confirm" (Ear: "Placed · answer to confirm") and, on topic steps, the action **"Quick check"** (opened as `pquick`, App.tsx:2017), or **"Practise"** when no check can be built, decided at render with a seed from the step id and its `pquick` count (no day). **Save keys** are built from the tick key, `pathstep:${tickKey(course, id)}[:<mode>]` (e.g. `pathstep:keys/check:u3`), so a unit-scoped save never resumes in another course; a placed step's quick check resumes its own `pathstep:${tickKey(course, id)}:pquick` save (SPEC-LEVEL-TEST v2.10 §6.2). It is skipped by `nextStep` and `nextForBlock`, is not closed for the seal, and gives no XP. A miss or a failed check never makes it worse. Ladder placed steps derive from the starts rows (SPEC-LEVEL-TEST §6.1–6.2);
  - **"Known from your playing" / "מוכר מהנגינה שלך"** (v9; from DA v12): a concept node passed **by evidence** (a `knows` record, §3A.3, or §3A.2 carry-over at the step's tier) without being practised on the path. It gives **no XP** (stars and XP need the step's own takes), it is **closed for the seal** (§5.3) and for `nextStep`, and it shows its own status line; a later take on the step turns it into an ordinary step.
- `levelStars` (plan.ts:180–193) caps at 3; `LEVEL_MAX_STARS` (plan.ts:219) = 3.

### 5.2 pathMastery under the cap (R3)

| Reader | Rule |
|---|---|
| `decorateMastery` (pathMastery.ts:63–92) | `state: 'mastered'` → **`'done'` with `status: 'closed'`**. The silver fade becomes **`stale`**: a *closed* step whose recency (`keyMastery.recency`) < `FADE_BELOW` (≈ 30 days unplayed). It keeps its ✓ and its seal, shows a small "refresh" / "לרענון", and re-enters the strengthen queue |
| `strengthenDrills` (:216–228) | A technique step stays in the strengthen queue **until every key of its level is closed** (the `keys12` rung, `levelLadder`), or while it is `stale`. All 12 keys keep working (memory: all-12-keys) |
| `strengthenStep` (:231–240) | A topic step stays until `closed`, or while `stale` |
| `unitMastery` (:115–122) | §5.3 |
| `nearMastery` / `leadsTo` / `masteryLine` (:172–205) | count closed steps against the §5.3 seal; copy "One more step and unit {name} is sealed" / "עוד צעד אחד, ויחידה {name} נחתמת" |
| `missingFor` (:137–170) | Needs: `keys` ("2 more keys at the target tempo"), `checks` ("one more spaced session"), `concept`. **The `need: 'speed'` branch (:170) is deleted** |
| path.ts:1207, :1210 (`ms >= 5 ? 'mastered'`), :1234, :1971, :1973, :2081; workout2.ts:186; repLibrary.ts:318; App.tsx:1858, :3798; openers.ts:1052; Path.tsx:73–75, :118–120, :355, :433–437, :465, :470, :496, :666, :796 | `'mastered'` leaves `StepState` (path.ts:91). Readers test `'done'` and the step's status |
| Comments | App.tsx near :1848, badges.ts:1120, path.ts:139, :1204, stats.ts:61 are rewritten |

### 5.3 The seal (m11)

**The seal rule (v12.1, round 10 M3; the one definition, used by §5.1, §5.2 and here).** A unit seals when **every required step is closed or done for the seal**, and its checkpoint is passed. **Required** = every step of the unit except **bonus steps** (never required). **Done for the seal** = a **game step once introduced** (played at its tier, §5.1), a **Placed** step never (it must close by its own rules), a **"Known from your playing"** node, and a step in `everTicked`. `nearMastery`, `leadsTo`, `masteryLine` and `missingFor` (§5.2) count by this rule, so "one more step" never counts a bonus step or an introduced game step. **Technique nodes follow the same rule (v12.5, round 11 m3):** a technique node in `everTicked` counts as done even if it has slid to learning. G5 fixtures: a unit whose remaining steps are 1 introduced game step and 1 unplayed bonus step seals; an instrument unit whose only open step is a ticked technique node that slid to learning seals, and `nearMastery` / `missingFor` agree with the seal check.

- **Frozen-unit rebuilds** (the drift rebuild, the demote rebuild, P14) keep closed and ticked steps in their units. In projected units a ticked step reads as done.
- **When the durable ✓ is written** (SPEC-LEVEL-TEST v2.10): right after it is shown, by a post-render effect on every course's path view (`newlyTicked(course, …)`, one write per batch, none when nothing is new), by the session-end handler for the active course (before and after the result), and by the build's first-start seed for every course; never during render.

- **Instrument units:** every concept ✓, every other required step, **technique nodes included**, closed or done for the seal (the seal rule above; a ticked technique node counts as done), and the checkpoint passed. A Placed step is not closed. Persisted seals stay (SPEC-LEVEL-TEST §6.2).
- **Ear units:** every concept ✓, every required step closed or done for the seal (the seal rule above), and the checkpoint. **The checkpoint is the promotion round of the unit's main area** (the area holding most of its steps) **at the unit's section level.** If that area already holds that level or higher, the checkpoint is already met and the unit seals as soon as its steps are done.
- **Rewards:** "Unit sealed" / "היחידה נחתמה", +50 XP (effort). The seal badge belongs to SPEC-BADGES.

---

## 6. Screens (each follows its slide; area names via `AxisName`, levels via `LevelName` and `levelLabel`)

### 6.1 Overview (Stats.tsx `OverviewV2` :368): slide 2

- **Hero:** `LevelMark` 64; "Piano · course level" / "פסנתר · רמת הקורס"; the level name and hint; the bar; the §2.3 line.
- **Areas card:** §6.2, on every course, voice and Ear included.
- **Effort card:** §4.
- **Removed:**
  - the pp–ff chips and "points to" (:381–401);
  - `OverviewView`'s Ear Elo card (:500–526);
  - `EarChordCard` and `DomainTiles` (App.tsx:4358–4359).

### 6.2 Progress by area (AreaProgress.tsx): slide 2

**Rows:**
- `AxisName` + definition;
- the hint;
- `LevelName`;
- the bar;
- "Next: <exercise>";
- "2 of 3 exercises" / "2 מתוך 3 תרגילים".

Never "0 of N": "Next: Level 3 · 3 exercises" / "הבא: רמה 3 · 3 תרגילים".

| State | en | he |
|---|---|---|
| placed | Placed: Level 3 · confirmed as you play | שיבוץ: רמה 3 · מתאשר תוך כדי נגינה |
| placed (Ear, v11 m6) | Placed: Level 3 · a short check confirms it | שיבוץ: רמה 3 · בדיקה קצרה תאשר |
| **placed-only** (§3.4; v12.6, round 12 m1; **takes precedence over "placed (Ear)"**: a `placed-only` area never shows "a short check confirms it") | Placed: Level 3 · a check needs new exercises (no placement: No level yet) | שיבוץ: רמה 3 · לבדיקה צריך תרגילים חדשים |
| provisional (expanded only) | Provisional | זמני |
| top of material | Top of the current material (Level 5) | הגעתם לראש החומר הקיים (רמה 5) |
| opens later | Starts at Level 5 · opens after <AxisName> Level 4 | מתחיל ברמה 5 · נפתח אחרי <AxisName> רמה 4 |
| band ready | Level 5 ready · one take with the band confirms it | רמה 5 מוכנה · נגינה אחת עם הלהקה מאשרת |
| band not needed | No band take is needed at this level yet | ברמה הזאת עדיין לא צריך נגינה עם להקה |
| cold checks (Stage B) | More cold checks at this level | עוד בדיקות קרות ברמה הזאת |
| new exercise | A new exercise was added at this level | נוסף תרגיל חדש ברמה הזאת |
| current form (expanded; Stage B, and Time and Improvisation in Stage A too) | Current form: Level 2 | הכושר הנוכחי: רמה 2 |
| top | Level 8 · the top of the scale | רמה 8 · ראש הסולם |
| Ear ready (§3.5) | Level 3 ready · a short check is next | רמה 3 מוכנה · בדיקה קצרה בהמשך |

**Facts line:** "4 exercises · 2 passed · 1 near the target · ♩96" / "‏4 תרגילים · 2 עברו · 1 קרוב ליעד · ♩96".

**Stage A expanded row (M13):** facts, "What fed this area" and "Plays in". No current-form line, except Time and Improvisation.

Empty copy (:89): "After your first exercise, each area shows its level and the way to the next one here." / "אחרי התרגיל הראשון יופיעו כאן הרמה והדרך לרמה הבאה בכל תחום."

### 6.3 Over time (ProgressOverTime.tsx)

- Status ladder: learning → near → closed (:212, :219, :306, :370–377).
- **"Levels over time"** per area, including Ear, replaces "Level, by area" / "From the rating in each area" (:396–411, `Snapshot.level`).
- The "By ear and reading" card (:432–440) shows `AxisName` By ear and Sight-reading.
- Series (:331–332) and the Improvisation title (:508) use `AxisName`.
- Channels use `channelLabel`.
- **Tempo (owner P5):** the "Of target tempo" tile and the weekly deltas (progressSeries.ts:142–150, snapshot.ts:19, a median that falls when items close) become **"Exercises at target tempo: N"**, a count of items whose current form (median of the last 3 measured takes) is ≥ 95 % of target, which **only rises**: each item carries a sticky **`ItemState.targetAt`** (the first date its current form reached ≥ 95 % of target), synced in the drill items and **merged earliest**; the count is the number of items with `targetAt` set (`passLog`'s 60-entry window, ladder.ts:157, is never the source). The per-item ♩ trend stays on the item page.
- **Projection (owner P6):** `ProjectionCard` (ExtraCharts.tsx:135–226, Over time :528) leaves Progress; it appears **only on the technique key page**, labelled an estimate.
- **Word senses:** ProgressOverTime.tsx:304 "Moved up" / "עלו שלב" → "Moved up the ladder" / "עלו בסולם"; :372 "Exercises at each step" / "בכל שלב" → "at each status" / "בכל מצב" (G9.5 list).
- "▼ vs last week" tiles (:364) never headline a drop: a weekly delta shows only when positive.

### 6.4 CourseLevels and Profile: slide 7

- Chip: `LevelMark` 22 + "Piano · Level 2".
- aria (CourseLevels.tsx:28): "Your level in each course" / "הרמה בכל קורס".

### 6.5 Skill map: slide 4

- **Rings:** Levels 1…top; the rim is the top ring (Level 8; voice Level 7).
- **Value:** (level + min(into, 0.9)) / top, below the rim until the top level. This also caps the Ear radar, which today can reach 1.0 (Stats.tsx:446).
- **The dashed course ring:** light #b4530a, dark #ffd43b. Key: "Course level 2 · Rim = Level 8" / "רמת הקורס 2 · השפה = רמה 8".
- **Axes:** v7 axes for every course, Ear included (Melody, Harmony, Rhythm, Sight-reading, Theory, + Improvisation).
- **Hollow points:** placed, band-ready, provisional.
- **The list** under the radar: `AxisName` + `LevelName` per row.
- **SkillMap.tsx:83–93** (the per-section row facts) → `LEVEL_WORDS`:
  - "No stages in this course yet" / "עוד אין שלבים בקורס הזה";
  - "{n} stages closed" (hidden at 0, as §6.2 hides its zeros: no-discouraging-zeros, m7);
  - "{a} of {b} stages in progress";
  - "{n} stages · not started yet".
- **Removed:**
  - `EarChordCard` (:415–432);
  - the band and Elo row text (:191, :352);
  - `TrendDetail` (:206);
  - the Ear list grouped by Elo `DOMAINS` with `domainNames` and Elo-% bars (:168–181) and its "measure this area" buttons (:214): the list shows `AxisName` rows; measuring opens §6.27's sheet;
  - **"Recommended next" and "For your level"** from `weakestSkill` / `recommendFor` (:129–130, :202, :366) → **DA's `lag` choice** (A-DA); both functions leave the UI (G1-d).
- **My styles** (:60–99): Stage words per style, no bar that reaches 100 % (G3-bar).

### 6.6 Path: slide 3

- §5.
- **Copy:**

  | Item | en | he |
  |---|---|---|
  | Section header (owner P7) | Level 3 · ≈ ABRSM 4 · 3 units left | רמה 3 · ≈ ABRSM 4 · עוד 3 יחידות |
  | Section header, every unit sealed but the level not yet reached (k = 0) | Ear: "Level 3 · all units sealed · a short check is next"; instrument: "Level 3 · all units sealed · 2 exercises to Level 4" (never "0 units left") | "רמה 3 · כל היחידות נחתמו · בדיקה קצרה בהמשך" / "רמה 3 · כל היחידות נחתמו · עוד 2 תרגילים לרמה 4" |
  | Section bar | **no percentage**: the "{p}% known" bar (Path.tsx:51, :96, :556–561) is deleted | |
  | Path steps in he (Path.tsx:90, :94, :109, :116) | — | "צעדים", "חזרה לצעד שלי" (never שלבים) |
  | First section | First steps | צעדים ראשונים |
  | Marker | Here: … | כאן: … |
  | Folded sections | Levels 5 to 8 · open on the way | רמות 5 עד 8 · נפתחות בדרך |
  | Past section | done | הושלם |
  | Unit count | 3 left | נשארו 3 |
  | Node tags | new · learning · near · closed · introduced · concept | חדש · בלמידה · קרוב · נסגר · הוצג · מושג |
- **Retired:** `tx.section` (Path.tsx:50, :95), `SECTIONS` (:130), the later-sections block (:706–712).
- Path.tsx:52 / :97 "one level deeper" → "one stage deeper" / "שלב אחד עמוק יותר".
- "Mastered" and "נשלט" go (§5.2).

### 6.7 Today

- **The level line** "<AxisName> · 1 exercise to Level 3" / "<AxisName> · תרגיל אחד לרמה 3" has a **host card: the Today weekly card** (§6.22).
- **The effort goal** is minutes (owner P2, §4); the daily XP goal bar is deleted.
- League "Place 4" (TodayCards.tsx:166).

### 6.8 Recap and lesson end

- `XpLine`.
- `RatingCard` (Recap.tsx:10, :269; Lesson.tsx:233) is deleted.
- The moment, or one area line.
- `practiceNoRating` (strings.ts:451, :1385) → "Practice — not counted toward your level" / "תרגול — לא נספר לרמה".

### 6.9 SessionEnd

- **Order of the big moment (owner P8; §6.24):** a level-up; else an item closed or a key filled; else the weekly goal. A volume record ("fullest week") is a small chip only.
- Level 0 line: "<AxisName> · First steps reached".
- Course Level 0 line: "Piano course · First steps".
- "2 level-ups this week".

### 6.10 End of a take: slide 5

- Header chip "<AxisName> · Level 3".
- Verdicts unchanged.
- Level-ups are queued.

### 6.11 The level-up moment: slide 6

| Part | Rule |
|---|---|
| Trigger | An **area** `LevelUp` (`area ≠ '*'`) to Level ≥ 1 (§2.8); a course record (`'*'`) never triggers a moment of its own, it adds the "Several" course line. Shown at the end of a block or session, after a lesson, or after a save outside a session. Never during a take, a count-in or a coach run (`useCoachQuiet`) |
| Sub-area (§2.8a) | A sub-area's rise to Level ≥ 1 uses the same card. Kicker: the course. Title: "Repertoire › Études · Level 2" / "Repertoire › Études · רמה 2" (each name its own isolate, never one over the pair). In place of the standard and "Next" lines, one line with what the area still waits for, from the engine's own need (`subRise.ts` `areaLeft`: Repertoire's piece need, elsewhere the level bar's open cells): "One more Level 2 piece, and Repertoire is Level 2." / "עוד יצירה ברמה 2, ו־Repertoire ברמה 2." |
| One card a session | An area's rise leads and names its own sub-areas ("Also: Études · Level 2"); other sub-area rises are "Also: Harmony & voicings › Connecting chords · Level 3" lines. With no area rise the highest sub-area leads. A Level 0 rise stays a SessionEnd line |
| League move (SOCIAL §4.4) | A move up joins the shared host as a card or an "Also: {tier} league" line; a move down is never a card |
| Several | The highest first; "Also: <AxisName> · Level 3" / "וגם: <AxisName> · רמה 3"; a course line "Piano course level is now Level 3" / "רמת קורס הפסנתר עכשיו רמה 3" |
| Medal | `LevelMark` 168: paper sheets stack in, the numeral (lemon on a tangerine edge), a ring closes. ≤ 1.2 s; reduced motion is static. No confetti, no emoji |
| Text | Kicker "<AxisName> · Piano" / "<AxisName> · פסנתר"; title from `LEVEL_WORDS.reached`: "You reached Level 3" / "עליתם לרמה 3"; line "About the standard of ABRSM 4. Here is what it took:" / "בערך בגובה ABRSM 4. ככה זה נראה בנגינה:". The Ear line is hidden until the reliability gate |
| Facts | Three, from `rests` (exercise · ♩ or keys) |
| Next | "Next: Level 4 · <exercise>" / "הבא: רמה 4 · <…>" |
| Action | "Continue" / "המשך" |
| XP / Momentum | Written with the `LevelUp`, not when it is seen |
| Host | Shared with SPEC-BADGES's unlock card. One card per session; a level-up leads, and a badge becomes one line "Also: <badge>" |

### 6.12 Badges: defer to SPEC-BADGES (P10)

**The badge system stays.** Shelf, unlock card, sharing and engine are specified by **docs/SPEC-BADGES.md**, which supersedes ANALYSIS-BADGES and the badge rows of v1 and v2. This spec only:

1. **Removes the rank-based badges in the same phase as SPEC-BADGES lands its catalogue**, so the shelf never shrinks. The rank-based badges are:
   - `areaBadges` (badges.ts:195);
   - `SKILL_LEVELS` (:217–224, :287ff);
   - `grand-tour`, `renaissance`, `hall-of-fame` (:1146–1148);
   - `rankedAreas` (:1084);
   - achievements `area-level` / `overall` (achievements.ts:74, :102, :104);
   - the shelf's "Area ranks" (Badges.tsx:34, :40, :55–90).
2. **Fixes the vocabulary SPEC-BADGES must use:**
   - `levelLabel`, `stageLabel` and `AxisName`;
   - no metal, "Master" or "Grade" (G2);
   - tiers I–IV;
   - game badges at **Stage 3 · 5 · 6**, where **Stage = game tier index + 1** (pp = index 0 = Stage 1 … ff = index 5 = Stage 6; SPEC-BADGES G02's "index ≥ 2" is Stage 3). The older "Stage 4 / 5 / 6" mapping is withdrawn;
   - `LEVEL_WORDS.allAreas` ("Every area at Level {n}") and `levelsFamily` ("Levels" / "רמות") for SPEC-BADGES (A-PM-4);
   - badge ids are SPEC-BADGES's: `L01:<course>:<area>`, `L02:<course>:<area>:<n>`, `L03:<course>:<n>` (A-PM-6);
   - BADGES F10 / F18 render the vocal and scat `{level}` as a Stage (`stageLabel`), per D1 (m7);
   - tier numerals never pass IV (D4); a challenge has three tiers, so its card shows I · II · III (SPEC-BADGES §6, m7).
3. **Resolves the round-2 conflicts (m14):**

   | Conflict | Resolution |
   |---|---|
   | Level 0 | SPEC-BADGES v4 L01 "First steps" (per area), **hidden**. It gets a badge card only when it is the session's chosen card, or a name in that card's "Also" line; otherwise the §6.9 SessionEnd line carries it (A-PM-7). It is never a level-up moment and earns no XP (P10). D5 holds |
   | Placed levels and jumps | Badges never come from placement. A measured jump awards the badges for every level passed through. The two rules are consistent, because a jump comes from measured passes or a passed round |
   | Level-up XP | +100 stays with the level-up event, not the badge |
   | Game stages | SPEC-BADGES's Stage 3 · 5 · 6 governs |
4. **Renames these titles and descriptions.** Per A-PM-1 the table is **moot** for the generated families, which retire with badges.ts, gameBadges.ts and achievements.ts; it binds only a title that survives into SPEC-BADGES's catalogue:

   | From | To |
   |---|---|
   | "Gold Star", "Master Seal", "Golden Key" (badges.ts:313–322) | "North Star", "Wax Seal", "Skeleton Key" |
   | SUB_HONOURS desc `Master "…"` (:333) | `Secure "…": 85 % over at least 20 answers` |
   | "Diminished Mastery" (:583) | "Diminished, Inside Out" |
   | "Golden Ear", "Golden Throat", "Golden Fader", "Studio Golden Ears" (:184, :187, :190, :281) | "Clear Ear", "Open Throat", "Steady Fader", "Studio Ears" |
   | "Harmony Master", "Voice-Leading Master", "Master of Keys" (:596, :624, :657) | "Harmony Builder", "Voice-Leading Guide", "All-Keys Traveller" |
   | "Grade 8 Quick Study" (:671) | "Quick Study, Top Set" |
   | "Bass Riffs Through Grade 3 / 5" (:821) | "Bass Riffs, Sets 1–3 / 1–5" |
   | "Unit Mastered", "Five / Twenty Units Mastered" (:1122–1124) | "Unit Sealed", … |
   | `sub` "Mastered" / "נכבש!" (:37) | "Secured" / "מבוסס" |
   | "Golden Trio" (:1169), "season:gold-rush" art keys (art-badge.ts:175, BadgeArt.tsx:1818) | "Top Trio", `season:top-rush` |
   | "Every Bass Level", "reach level N of M", "pass k of its n levels", "Every capstone level", "Every bass level that covers…", "sight-singing level 5", "First Level" (:810, :842, :860, :873, :909, :934, :941, :1000, :1090) | Stage wording via `LEVEL_WORDS` |
   | "Gold Rush" / "הבהלה לזהב" / "Reach gold in a monthly challenge." (:1168, m8) | "Top Rush" / "הבהלה לפסגה" / "Reach tier IV in a monthly challenge." |
   | `TIER_TONE` (:1087), `levelTone` (:701), gameBadges.ts:74–77, `BIG_TONES` (socialRound.ts:76), BadgeUnlock.tsx:126 metal order | deleted: tiers are pips, no tone (A-PM-1) |

### 6.13 Community, Friends, Compare: slide 7

**SPEC-SOCIAL v2 owns these screens' data and copy** (friends list and card, league, feed, class board, duets, rooms; SOCIAL §3–§5). PM's deltas (SOCIAL §9.1, applied in v12):
- **Effort line:** only when the server sends it (SOCIAL §2.1).
- **Sort:** Week XP; levels-only friends listed below without a number.
- **Friend card:** host = `CompareSheet` (SOCIAL §4.3): course level, 3 pinned badges, the duet count; no per-area ranking across friends (`FriendsBoard` per-area ranking deleted, Compare.tsx:317).
- **Feed:** SOCIAL §3.4: course level rises only, `{course, level}` with no `area`; the phrase text "closed a phrase of their own in all 12 keys"; old pp–ff and `rank` rows render nothing.
- **Levels** on every social surface use `LevelName` and `AxisName`; no Elo, no rank, no metal.
- Copy changes kept from v11: Community.tsx:163 → "No news yet. Levels, badges, standards and streaks you and your friends reach show up here."; Community.tsx:449 → "same game at the same stage"; SettingsScreen.tsx:1493 → "(levels, badges, streaks)" / "(רמות, תגים, רצפים)".

### 6.14 Teacher view

- TV reads `course_levels` v2 and `axes` = `AreaRec` (A-TV-1).
- TeacherLoop.tsx:45–57 → "Topic stage" / "שלב בנושא", "Technique stage" / "שלב בטכניקה", "Stage" / "שלב".
- TeacherLoop.tsx:701 "Mastered this month" → "Closed this month" / "נסגר החודש".
- Classes.tsx:258, :274 (the rating column) and :500 ("רמת דרישה" → "קפדנות") change.

### 6.15 Onboarding and placement

| Situation | en | he |
|---|---|---|
| After placement | You start at Level 3 in <AxisName>. Your level is confirmed as you play. | אתם מתחילים ברמה 3 ב־<AxisName>. הרמה מתאשרת תוך כדי נגינה. |
| After placement (Ear, round 10 m11) | You start at Level 3 in <AxisName>. Short checks confirm your level. | אתם מתחילים ברמה 3 ב־<AxisName>. בדיקות קצרות מאשרות את הרמה. |
| Beginner | You start at First steps. | אתם מתחילים בצעדים ראשונים. |

- "Find my level", "Level test" and "at your level" come from `LEVEL_WORDS`. Placement never shows as a reached level.
- **The test summary** (v10.1, v11): its layout, its one-line kept / not-placed copy and the per-area confirm copy are SPEC-LEVEL-TEST §4.6 and §5.2; the **re-test cards** are SPEC-LEVEL-TEST §5.3 (instruments, voice) and SPEC-PLACEMENT §9.4 (Ear). Both use `LEVEL_WORDS` and `AxisName`. The summary header is "Your starting levels are set" / "רמות ההתחלה שלכם נקבעו" for every test, voice included.
- `coach.ts:510`, `:516` "Found your level: <title>" / "מצאנו את הרמה" → "Found your starting point: <title>" / "מצאנו נקודת התחלה: <title>".
- coachPhrases.ts:45 → "That's your starting point now." / "מכאן ממשיכים.".
- Drills.tsx:222, :236, :3211, :3224 ("Your technique level is set" / "רמת הטכניקה שלך נקבעה") → "Your starting levels are set" / "רמות ההתחלה שלכם נקבעו" (`LEVEL_WORDS`: placement is a skill level).
- Path.tsx:573 "sets your starting level in each technique family" → "…in each technique area".
- VoiceLevelTest.tsx:26 → "Every area starts at First steps — the right place to begin."; :27 'level {n}' → `stageLabel`.

### 6.16 Level test results

"<AxisName> · Placed: Level 3" / "<AxisName> · שיבוץ: רמה 3"; Level 0 reads **"Placed: First steps"** / "שיבוץ: צעדים ראשונים" (`placedLabel(0)`, built from `LEVEL_WORDS.placed` and `LEVEL_WORDS.first`, so G2-k allows it). A gated area with no record reads **"Not placed yet"** / "עוד לא שובץ". The copy is SPEC-LEVEL-TEST **§4.6** and SPEC-PLACEMENT §9.1 (§4.5 is the record and its merge; not SM §8.4, which A-LT-SM-2 replaces).

### 6.17 Stage, Round and difficulty words (D1, D7)

**Every line in Appendix S.1 class ST** becomes Stage / Round wording via `LEVEL_WORDS`. The visible ones, called out:
- SkillMap.tsx:83–93; ImprovLevelPage.tsx:57 ("Improvise · stage N"); ImprovStudio.tsx:59, :477, :716; PracticeKeys.tsx:406, :433; Highway.tsx:162, :172, :183, :185;
- voiceCourseText.ts:10, :11, :38, :41, :42;
- VoicingSprint.tsx:31, :45; WhichBrother.tsx:219; BhInTime.tsx:43, :65, :74, :96; CompCaller.tsx:56, :78;
- Rush.tsx:79 ("Start at round"), :95, :102, :106 (Round); Flight.tsx:192 (Round);
- GameBoard.tsx:21, :25; Games.tsx:47–48; TierChips.tsx:14–17; GrooveOff.tsx:29–30; GrooveTrainer.tsx:22–23 ("Stage test" / "מבחן שלב");
- strings.ts:395 / :1329 `tfHint` ("Choose topics and how hard", D7), :415 / :1349, :797, :845, :848, :861, :931, :1351, :1731, :1779, :1782, :1795, :1865;
- repertoire.ts:454 "Technique stage" / "שלב טכניקה";
- topicsWritten.ts:359 "Rhythm set R{r}" / "מקצבים, סט R{r}";
- Plans.tsx:18 "every topic and stage";
- partner/Depth.tsx:197, :236, :260;
- Arcade.tsx:763, :823, :831;
- Tools.tsx:104;
- Workout.tsx:64, :147;
- encore/Challenge.tsx:450, :715 (`data-level` → `data-stage`), :805, :863, :1133; LickShare.tsx:53; studio/shareCard.tsx:81;
- badges.ts (§6.12);
- quests.ts:70–71;
- game/content.ts:251 "everyone on your puzzle this week. Solved on the first try.";
- drumGames.ts:411 ("rise with each stage");
- ladder.ts:185 "Target tempo reached" / "טמפו היעד הושג";
- Drills.tsx:225, :1149, :1387, :1432, :3100;
- every lesson-prose line of class ST in content/mini (Appendix S.1).

**Added in v4 (R1, R3):**
- **Flight's HUD** (Flight.tsx:190 `lvl: 'Level'`, rendered at :693, :763; he :221 'שלב') → **Round** / **סיבוב** (`RoundName`); Flight.tsx:192 "Level up!" → "Round up!" / "עליתם סיבוב!".
- **LickTrainer.tsx:74** `lv: 'Level'` (every lick card, :630) → Stage / שלב.
- **PeakHunter.tsx:61** `level: 'Level'` (the game's picker; he :95) → Stage.
- **The en twins:** Drills.tsx:211, ImprovRules.tsx:14, ReharmSpot.tsx:59, TranscribeRace.tsx:48, TranscribeCoach.tsx:28 → Stage. strings.ts:417 `tfLevelLabel` → "How hard" / "קושי" (D7). TeacherLoop.tsx:46 → Stage.
- **Step and counters (D1, R5):** Drills.tsx:2505 "Step {n} of {m}" / "שלב {n} מתוך {m}" → `count` ("{n} of {m}" / "{n} מתוך {m}", no noun); StageStrip.tsx:32 aria and :36 → `count` and "{n} parts" / "{n} חלקים"; coachPhrases.ts:64 "Next stage." → "Next one." / "הבא בתור."; topicsProgGames.ts:211–214 "Step 1: …" / "שלב 1: …" → "1 · …" (no noun). **Path steps keep Step / צעד:** ItemHead.tsx:157 "Unit {n} · step {n}" → `unitStep`; Workout.tsx:39, :64, :123 "steps of Unit {n}" → he "צעדים"; CourseStart.tsx:436 "The next step of the course" / "הצעד הבא בקורס" and badges.ts:1122 "every step of a path unit" keep their text (path sense, no number).
- **Round:** NameTune.tsx:17, TuneUp.tsx:20 ("Continue — round {n} of {m}") → `roundOf`; the game "Round" labels (gamesText.ts:22, strings.ts:60, DrumGame.tsx:28–29, GrooveOff.tsx:38–39, ImprovStudio.tsx:68, NameGroove.tsx:23, NameTune.tsx:19, PeakHunter.tsx:66–76, PolyLock.tsx:27, :35, Rush.tsx:117, TuneUp.tsx:22) → `roundLabel`, with he "סיבוב".
- **Round, added in v5 (R6):** the quick-game prompts game/content.ts:537–649 ("Round {n}. Which note is …" / "סיבוב {n}. …", 36 en and 36 he lines) and game/narration.ts:52 → `round` (`RoundName`); BeginnerShell.tsx:84 (en "Continue · lap {n}" → "Continue · Round {n}"; he "להמשיך · סיבוב {n}") and GuideToneRunner.tsx:49 → `round`; the he twins PeakHunter.tsx:100, NameTune.tsx:38, TuneUp.tsx:50 → `roundOf` / `round`.
- **Hebrew סבב (R4):** every סבב that means a game round becomes **סיבוב** via `round` / `roundOf` / `roundLabel`, including the un-numbered ones: gamesText.ts:15 "זוכה בסבב" → "זוכה בסיבוב", :22; rudimentRush.ts:227 "הסבב הבא מהיר יותר" → "הסיבוב הבא…"; Arcade.tsx:648 "בכל סבב" → "בכל סיבוב"; BhInTime.tsx:77 "סבב חדש", :96 "סבב תרגול" → "סיבוב חדש", "סיבוב תרגול"; DrumGame.tsx:28, :29, :36 ("סבבים שעברו" → "סיבובים שעברו"), :42; GrooveOff.tsx:38, :39; ImprovStudio.tsx:75, :76 ("שלושה סבבים" → "שלושה סיבובים"), :80; Community.tsx:564 "הסבב החברתי" → "הסיבוב החברתי" (the social-round feature). **A rotation** becomes **מחזור**: ImprovStudio.tsx:71 and aiTilt.ts:104 "סבב סולמות" → "מחזור סולמות" (the RBI scale rotation, a named concept), badges.ts:1166 "Full Rotation" "סבב מלא" → "מחזור מלא", dimColours.ts:212, :296 "הסבב המלא" → "המחזור המלא". Native review confirms מחזור (D8). **סבב stays only for the jazz chorus** (and written.ts:113 "שיר סבב", the musical round / canon).
- **Hebrew סיבוב (v8, R8; split in v9, R3) and the Step / Stage / Tier pairs (R9):** as classified in S.3. **Only the real ornament is "גרופטו"** (runCatcher.ts:34 "Full turn", :36, licks.ts:202, generate.ts:4768 "triplet turns", gameTiers.ts:735: **6 lines**; harrisLines.ts:62 was a phantom, a comment, m4). **gameBadges.ts:46 "Quick Turns"** titles Run Catcher level 1, now "צלילי שכן", so it becomes "Quick Neighbours" / "צלילי שכן מהירים"; moot if SPEC-BADGES replaces gameBadges.ts (A-PM-1), m5. path.ts:1328, :1330 (up and back, an arch) → **"קשת מלודית"** ("עולה · יורדת · קשת מלודית"; m6); generate.ts:1829 ("turn on the octave", a Harris pivot) → **"שינוי כיוון באוקטבה"**; runCatcher.ts:33 ("Turn up" / "Turn down", 3-note neighbour figures) → **"צליל שכן מלמעלה / מלמטה"**, and the Run Catcher level 1 label gameTiers.ts:734 "3-note turns" → **"צלילי שכן"** (en "Neighbour notes"). All are native review. Rotation and cycle become מחזור, jazzEar.ts:358 becomes "כל סבב בצורה נקרא כורוס", App.tsx:3818 → "לצעד הבא", coach.ts:647 → "New stage: …", "tempo steps" → "tempo stages", and every UI "Tier" → Stage, **except the bass standards ladder, which is "Tune set" / "סט רפרטואר" everywhere** (R4; v10 m6).
- **Mixer.tsx:13** `vol: 'Level'` → "Volume" / "עוצמה" (OT; the hint "level, EQ and effects" → "volume, EQ and effects").
- **Stats.tsx:160** award category "Levels" / "רמות" → retired with the level awards (SPEC-BADGES).

**Difficulty (class DF):**
- strings.ts:611 / :1545 `placementLines` → "let's make it harder" / "בואו נקשה קצת", "Too easy? Skipping ahead." / "קל מדי? מדלגים קדימה.", "Two steps at once — you're on fire!" / "שתי קפיצות בבת אחת — אתם בוערים!", "That one was tough — let's try this one again." / "זה היה קשה — בואו ננסה שוב.";
- voice.ts:948 "and how hard" / "ורמת קושי" → "וקושי";
- firstStepsMore.ts:173 "at a level that feels slightly easy" → "with music that feels slightly easy" / "עם מוזיקה שמרגישה קצת קלה".

### 6.18 Insights

- The Ear Index card (Insights.tsx:35, :43, :68–70, :103–110), the number on the entry (App.tsx:4328) and **the entry's subtitle** (App.tsx:4332 "Ear Index, hand map, groove fingerprint, confusion map" / "מדד האוזן, …" → "Hand map, groove fingerprint, confusion map" / "מפת הידיים, טביעת הגרוב, מפת הבלבולים") go.
- **The insight card "Ear Index up {d} in four weeks" / "מדד האוזן עלה…"** (engine/analysis/profile.ts:209, `id: 'e:up'`) is deleted, along with its Ear Index series (:109). A replacement "Moved up: <AxisName> to Level 3" card reads the **area** records of `ax:ear:log:level` (`area ≠ '*'`, §2.8).
- An "Ear areas" card (`AxisName` + level) is added.
- PracticeDiary `ratingLine` (:103, :348) → "Flat for 3 weeks · <skill>" / "ללא שיפור 3 שבועות · <skill>", with no number.

---

- **The hand map** (profile.ts:41, Insights.tsx:73, :78): game key cells (`k-game-*`, gameKeys.ts:1–5) are **effort only**: they shade the map as "played" but never count as closed or toward any level (round 10 m12).
### 6.19 Activity tab (Stats `ActivityView` :548–570; v12, Z10)

| Part | Rule |
|---|---|
| Overall trend | `TrendDetail skill="overall"` (:562) is deleted |
| Totals (`TotalsTiles` :352–366) | **effort only**: minutes, practice days, XP. Pooled accuracy % and median speed are deleted (pooled over tiers, they fall when the learner moves up) |
| **"When you practise best"** (owner P1; `InsightsView` :800–886) | **minutes only**: "You practise most on Tuesday evenings" / "אתם מתרגלים הכי הרבה בשלישי בערב". Accuracy by time, weekday or input, "Sessions that went best" (accuracy × speed) and "Strongest / weakest" (`t.skillNames`, :840) are deleted |
| Insights "By area" (:880–883) | deleted (Elo `DOMAINS`) |
| History (`HistoryView` :890–960) | filters by `kindLabel`; the row's area by `AxisName` or nothing; per-session "+XP" and "first try / total" stay (effort) |
| Calendar (`ActivityCalendar` :676) | stays (effort; TV §4.2 owns the minutes) |

### 6.20 Personal records (owner P3)

The **only** records surface is SPEC-BADGES §4's strip on the Badges tab (longest streak, best week, fastest clean at ≥ 95 % of target, kit, game stage). `RecordsCard` (Stats.tsx:741–772, rendered :528 and :669) is deleted with its "Best accuracy day", "Fastest perfect lesson", "Longest run of right answers" and unrestricted "Fastest clean tempo". Overview links to the strip.

### 6.21 Month in review (owner P4; `MonthReviewSheet` / `shareMonth`, Stats.tsx:1154–1329; engine/stats.ts:844–858)

| Part | en | he |
|---|---|---|
| Levels up | "Moved up: <AxisName> to Level 3": **every `LevelUp` in `ax:<course>:log:level` (§2.8) whose date falls in the month; per area, the highest level reached that month** (v12.1, round 10 M7: `AreaRec.u` holds only the latest rise and is trimmed after 14 days). Fixture: two rises of one area in consecutive months each appear in their own month | "עליתם: <AxisName> לרמה 3" **Course records** (`area = '*'`, v12.6) give at most one line per course, "Piano course level is now Level 3" / "רמת קורס הפסנתר עכשיו רמה 3" (the highest that month), never a "Moved up" row (fixture `pm-levelup-course-record`) |
| Minutes and days | "620 minutes on 18 days" | "620 דקות ב־18 ימים" |
| Badges | the month's badges (SPEC-BADGES) | |

**Deleted:** "Best gains" (Elo deltas "▲ +43", :1171, :1288–1296), "Most practised" by Elo domain (:1170, :1285), month accuracy % (:1168). `monthReview().gains` is banned (G1-d). A month with no level-up shows minutes, days and badges only, never a zero. The sheet and the share image are in the §9.3 render set.

### 6.22 Today weekly card (`WeeklySummaryCard`, PlaceCharts.tsx:177–226; progressSeries.ts:282–318)

**The week in levels**, and the host of §6.7's level line. Order: (1) a level-up this week ("<AxisName> · Level 3 this week"); (2) the nearest promotion, "<AxisName> · 1 exercise to Level 3" (or, for Ear, "<AxisName> · Level 3 ready · a short check is next"); (3) the effort goal in minutes (owner P2). It **never headlines a drop**: "down from 40", "0 closed … against 3" and "62 % of target tempo, from 70 %" (progressSeries.ts:313–316) are deleted. With nothing yet this week it reads "This week starts with your first exercise" / "השבוע מתחיל בתרגיל הראשון", never "0 minutes on 0 practice days" (:310). SPEC-TODAY §2 and §3:34 are retired (A-TODAY).

### 6.23 Since your last lesson (SinceLesson.tsx; engine/sinceLesson.ts)

The screen a teacher reads after a lesson: (1) **levels moved up** since the lesson day ("<AxisName> · Level 2 → 3"); (2) items closed and keys filled; (3) minutes and practice days. No tempo index (P5's count instead), no "No change" (sinceLesson.ts:54): with nothing moved it shows only the effort line. "0 minutes · 0 practice days" (SinceLesson.tsx:28) is never shown: the card is hidden until the first practice after the lesson.

### 6.24 Session-end moments (owner P8; SessionEnd.tsx, sessionReward.ts)

The one big moment, in this order: **a level-up** (§6.11); else **an item closed or a key filled**; else **the weekly goal reached**. Volume records ("Your fullest week: 214 min", "fullest month", "longest session", "average session"; sessionReward.ts:21, :106–110, :233–239) are a **small chip** under it, never the big slot. The improvement graph shows **current form** (median of the last 3 measured takes), not `runningBest` (sessionReward.ts:140–158), which cannot fall.

### 6.25 PracticeDiary counters (PracticeDiary.tsx)

- "{n} takes · 0 clean" (:67, :428) → "{n} takes" (the clean part only when ≥ 1).
- "This week: 0 of 3 days" (:58, :310) → hidden until the first day; then "This week: 1 of 3 days".
- "Today: 0 min measured" (:60, :315) → hidden at 0.
- The skill-scope plateau (plateau.ts:3–4) no longer reads the Elo: a plateau is **"no item closed and no current-form rise in 14 days of practice"** on that area (§8.13).
- The "Slipping" card compares current form to **the item's own target**, not to "best before" (:100–101).

### 6.26 Streak (Streak.tsx)

No confetti: the 36-piece burst (:110, :180–186) is deleted; a milestone uses the paper motion (≤ 1.2 s, U10). The gems shop and frames stay as game-shop chrome (`frame-gold` is an id, §7). Copy never loss-framed: the service-worker fallback "Keep your streak alive — one short lesson." (sw-template.js:163) → "One short lesson today?" / "שיעור קצר היום?".

### 6.27 Home "measure one area" sheet (Home.tsx:184–226)

"Or measure one area:" lists **Ear axes by `AxisName`** (Melody, Harmony, Rhythm, Sight-reading, Theory), never the Elo `DOMAINS` (:206–218), **showing a row only when `earRetestDue` lists that axis** (SPEC-PLACEMENT §9.4's gated re-test: a 2-tier gap, once per 30 days), and starts that re-test; with no axis due, the sheet shows "No area is due for a check" and the full Find my level (round 10 m9). Instrument courses list their v7 axes and start SPEC-LEVEL-TEST's area section.

### 6.28 AI payloads and prompts (decision 6, owner M10)

| Rule | Detail |
|---|---|
| Payload | The AI receives **area levels, item statuses (new · learning · near · closed, `keys12`), error tags (SPEC-DIAGNOSTIC-FEEDBACK) and minutes only**. **Never:** internal ratings or their changes, the Ear Index text (analysis/profile.ts:209, sent by Recap.tsx:187–200 and Insights.tsx:401), "n/m mastered" counted on 5 stars (`nearMastery`, pathMastery.ts:192–203 → "units close to sealed", counted on closed steps), tier strings (`tier: 'T'+n`, Drills.tsx:74–77 → a Stage or nothing) |
| Prompts | supabase/functions/toneturn-ai uses **only the new terms**: "what moved up or closed" for "what improved or what is solid" (index.ts:49); "close to sealed" / "קרוב לחתימה" for "Close to mastery" (cloud/ai.ts:49); a hinted item "does not count toward your level" |
| Cache | The answer cache key gains **`promptVersion`** **inside the hashed string**: `sha(\`${kind}|${model}|${lang}|${naming}|${context}|${promptVersion}\`)` (toneturn-ai/index.ts:111), with **no schema change** (the table, from the live 20261201000000, is untouched; any schema change would need a migration ≥ 20261231000000). Bumping it at the PM release retires every answer written under the old prompts |
| Guards | `supabase/functions/**` is in the G2 / G7 scope (§9); `ai-payload-fields`: the profile digest's type has no rating, `earIndex`, `mastered` or `tier` field |
| Old spec | SPEC-AI.he :51, :244, :285 are amended (A-AI) |

## 7. Internal keys that stay

| Thing | Key | Display |
|---|---|---|
| Touch drills | `Dyn` | pp…ff inside `[data-touch]` |
| Drum notation | `dn-dyn` | pp…ff inside `[data-notation]` |
| Game tiers | 'pp'…'ff' in saves, boards, compete.ts; type `GameStageKey` (95 files) | Stage 1–6 |
| Daily bands | 'soft' / 'mid' / 'loud' | "Stages 1–2 · 3–4 · 5–6" |
| Encore phrase | `PHRASE_STAGES` 0–6 | Stage words |
| Groove-off | `stage` 1–6 | Stage |
| Verdict | 'almost' | "Almost" |
| Item status | 'almost' → 'near' (snapshot alias) | "near" |
| Path state | 'mastered' → removed (`status: 'closed'`) | — |
| Puzzle medal | `Medal` 'gold' / 'silver' (adaptive.ts:346, compete.ts:106, server) | "Solved first try" / "נפתר בניסיון הראשון", "Solved" / "נפתר" |
| Profile frame | `frame-gold` (streak.ts:13), `frameNames.gold` (strings.ts:656, :1590) | allowed: a cosmetic colour (G2-a allow-list) |

---

**Server keys that stay internal (v12.1, round 10 m12):** `puzzle_results.band` and its band-word CHECK (20261118000000:184), `shared_phrases.level` (1–5) and `grade` (0–20) (20261204000000:56, :64), and the phrase feed payload key `grade` (community.ts:126). They are never rendered; a render of the puzzle, phrase and feed screens with fixture rows shows no band word, level number or grade (G3).

## 8. Retirement inventory (all of it, in this document)

How to read it:
- **§8.1–§8.5** are v1's tables, re-inlined, with every correction applied.
- **§8.6–§8.10** are the later additions, given in full here.
- **Appendix S** holds the scan definitions and the classified line lists. In phase 0, the guards' report-mode output is committed as `docs/research/progress-model-baseline.md`; that file is the build's checklist and must match Appendix S.

**Size:** §8.1–8.5 ≈ 140 rows (≈ 270 symbols); §8.6–8.10 ≈ 200 rows; Appendix S.1 358 lines; S.2 categories 485 raw lines (most are code ids, verbs or scale degrees, classified by rule).

### 8.1 Engine

| File:line | Symbol | Action |
|---|---|---|
| courseSocial.ts:95–107 | `DYN`, `DynName`, `DYN_NAMES` | delete; games get `GameStageKey` |
| courseSocial.ts:109–118 | `CourseLevel` | → progressModel |
| courseSocial.ts:121 | `COURSE_SUB` | move to rating.ts, internal |
| courseSocial.ts:124 | `courseRating` | → `courseElo` |
| courseSocial.ts:146, :156 | `courseLevel`, `courseLevels` | delete → `courseLevelOf`, `courseLevelsPayload` |
| courseSocial.ts:178–200 | `friendsInCourse` pp–ff ranking | numeric |
| drills/tiers.ts:17–27, :37–41, :47–51, :54–57 | `T_TIER_NAME`, `courseDyn`, `tierOfRating`, `tTierLabel` | delete |
| drills/tiers.ts:33, :35 | `courseTopTier`, `barMayBeFull` | → progressModel |
| drills/tiers.ts:79 | `playerTier` | stays internal (G1-k) |
| gameTiers.ts:31 | `tierOfRating` (game) | → `eloToStage` |
| gameTiers.ts:1–3, :12, :17–22 | comment, `DynName` import, `DYN_NAMES` | → `GameStageKey`, `STAGE_KEYS` |
| gameTiers.ts:1359 | `BAND_NAMES` pp–ff | Stage words |
| sectionRank.ts (whole) | `SectionRank`, `sectionRanks`, `weekBestsOf`, `T_TIER_NAME` re-export | delete (`weekBestsOf` → progressModel) |
| rating.ts:232–239 | `Band`, `band` | → `eloBand` |
| rating.ts:261, :287–319 | `OVERALL_WEIGHT`, `OVERALL_PROVISIONAL`, `Overall`, `overallRating` | delete |
| rating.ts:321–340 | `overallHistory`, `peakOf` | delete |
| rating.ts:342–364 | `RatingChange`, `ratingChange`, `bandsReached` | delete |
| rating.ts:369, :375–410 | `EAR_SKILLS`, `earIndex`, `earIndexHistory` | → `EAR_COURSE_SKILLS`; delete the rest |
| ranks.ts:33–80 | `RankArea`, `RANK_AREAS`, `RankTier`, `RANK_TIERS`, `DIVISIONS`, `MASTER_DIV`, `DIV_BASE`, `DIV_STEP`, `MASTER_AT`, `HOLD_DAYS`, `TIER_NAME`, `AREA_NAME`, `AREA_ICON`, `divFloor`, `divisionFor`, `tierOfDiv`, `romanOfDiv`, `tierStart`, `rankLabel` | delete |
| ranks.ts:81–260 | `EVIDENCE` … `updateRanks` | delete |
| ranks.ts:261–352 | `mergeRanks` … `atYourLevel` | delete |
| ranks.ts:353–409 | the challenge functions | move to `challenges.ts`, keyed by axis |
| rankBadges.ts | `refreshRanksBadges` → `refreshBadges`; `techniqueOf` deleted; **`repertoireOf` (:16) moves to repertoire.ts before the file is deleted** (A-PM-8; SPEC-BADGES F13 / R01 / R02 read it there) | — |
| level.ts | whole file | delete |
| league.ts:53, :55–57 | `firstTier`, `CHORD_STEPS`, `chordTierForRating` | delete |
| momentum.ts:22, :27, :30, :161–162 | `rating`, `promotionBonus` | delete / → `levelUpBonus` |
| storage/progress.ts:214; sync.ts:30, :60 | rating gain; `mergeRanks`, `ranks` keep-list | delete |
| path.ts:91 | `StepState` `'mastered'` | delete |
| path.ts:114, :286, :271–272, :1752–1758 | `Section`, `sectionOf`, `sections` | → level sections |
| path.ts:1928–1965 | `MASTER_STARS`, literal 4 / 5 | delete (§5.1) |
| path.ts:1207, :1210, :1234, :1971, :1973, :2081 | `'mastered'` readers | §5.2 |
| pathMastery.ts:1–7, :22, :63–92, :115–122, :137–170, :172–205, :216–240, :310–319 | header, `FADE_BELOW`, decoration, `unitMastery`, `missingFor` (speed need), counts, strengthen, `rankHold` | §5.2; `rankHold` deleted |
| plan.ts:187–188, :219 | `levelStars` 4 / 5, `LEVEL_MAX_STARS` | cap 3 |
| ladderFacts.ts:124 | `TECH_MASTER_STARS` | delete |
| statusLadder.ts:24–31, :44, :141, :149–151 | `'almost'` rungs; `stepLadder` | → `'near'`; rewrite |
| itemStatus.ts:13–14, :19, :30–35 | `'almost'` | → `'near'` |
| snapshot.ts:39–40, :85–93, :97, :131, :299, :380 | `Snapshot.level`, `EAR_AREAS`, `'almost'` | → `earLevel`, axes.ts, `'near'` + alias |
| earSnapshot.ts:31; progressSeries.ts:156–210, :260 | `earLevels`, `almost`, `levelSeries` | → §3 levels, `near` |
| stretch.ts:111; workout2.ts:186; repLibrary.ts:318 | `'almost'`, `'mastered'` | → `'near'`, status |
| courseSections.ts:13–58 | `CourseSection.name`, `COURSE_SECTIONS` | → axes.ts |
| badges.ts | §6.12 rows | per SPEC-BADGES |
| achievements.ts:16, :74, :102, :104, :128 | `TierName` metals, `LEVEL_BANDS`, `area-level`, `overall`, `puzzle-gold` | I–IV; delete; "Solved first try" |
| stats.ts:203, :356, :663–680, :870 | `overallRating` readers, `percentile`, `AreaLevels`, `compareAreas`, `areaLevels` (Elo) | delete |
| socialRound.ts:5, :76, :92, :104–110, :141–147, :165–169 | `rank` kind, `BIG_TONES`, `LEVEL_ORDER`, `milestonePosts`, the level text, the phrase grade | §6.13 |
| encore/phrase.ts:574–583 | `RANKS`, `RANK_NAME` | → `PHRASE_STAGES` |
| grooveOff.ts:17, :27–58 | drum level `DynName` | → `stage` |
| analysis/profile.ts:109 | Ear Index | delete |
| events.ts:39–101, :233 | `secondTag`; `drillEvents` signature | → `earTagsOf`; + `ch` |
| channel.ts:8, :24–33 | `Channel`, `defaultChannel` | + `played`; novelty rule |
| courses.ts:190–206 | `inCourse` | §3A.5 |

### 8.2 UI

| File:line | Symbol | Action |
|---|---|---|
| Stats.tsx:8, :374–401 | `courseLevel`, `DYN` chips, `ov-dyn` | §6.1 |
| Stats.tsx:18, :500–526, :572–675 | band, `overallRating`, `ps-overall`, `StatsView` | delete |
| Stats.tsx:97–99, :145, :160–161, :185–192, :207, :220–232, :240–243, :283–292, :441–488 | `SX.overall`, `bestEver`, `better`, award cats, `SX.tiers` metals, `area-level` / `overall` / `vocal-ladder` / `mode-singer` / `puzzle-gold` texts, `TIER_GLYPH`, `areaLevel`, `KIND_NAME`, `courseAxes`, `RADAR_FAMILIES` | §6, §8.6, I–IV |
| AreaProgress.tsx:6, :19–23, :36–41, :89 | `T_TIER_NAME`, `rankName`, `ap-rank`, empty copy | §6.2 |
| SkillMap.tsx:9–10, :24–25, :83–93, :191, :206, :352, :415–432, :505 | Elo, band, `sectionRanks`, `rankName`, row facts, `TrendDetail`, `EarChordCard` | §6.5 |
| CourseLevels.tsx:4, :11–31 | `DynName`, `cl-dyn` | §6.4 |
| Friends.tsx:5, :16, :68–69, :200–241, :343–380, :389–394 | `RatingBadge`, rating sort, `fr-level`, demo | §6.13 |
| Compare.tsx:9–16, :41, :54–55, :67–68, :76–84, :235, :313–360 | `overallRating`, `RankCrest`, `divisionFor`, `CX` texts | §6.13 |
| Rating.tsx (whole); Online.tsx:8, :229, :297; Tournament.tsx:7, :190; Classes.tsx:258, :274 | rating badges and columns | delete |
| Trends.tsx:9, :179–300; Lesson.tsx:48, :233; Insights.tsx:14, :35, :43, :68–70, :103–110 | rating trends, `ratingChange`, Ear Index | delete |
| Recap.tsx:10, :254, :269, :416–431 | `RatingCard`, `LevelBar` | delete / `XpLine` |
| App.tsx:7, :1179–1223, :1713–1719 | `courseLevels` payload | `course_levels` v2 shape (§2.10) |
| App.tsx:53, :104, :144, :150, :244, :267, :530–540, :1789–1816, :4328, :4358–4359, :4564, :5499–5504 | Ear Index, `EarChordCard`, ranks refresh, `rankHold`, `reportRating`, the promotion bonus, `DomainTiles`, the recal copy, the tier toast | §2, §4, §6 |
| Arcade.tsx:19, :34–35, :132–170, :280–440, :763, :823, :831, :869 | XP level, rank tiles, hub words, puzzle medal | §4, §6 |
| Badges.tsx:6–18, :34, :40, :44–48, :55–90 | ranks, metal challenge tiers | SPEC-BADGES, I–IV |
| BadgeUnlock.tsx:9–14, :24–25, :126, :160–190 | the rank variant | delete (overlay kept) |
| BadgeArt.tsx:22; studio/StudioArt.tsx:101 | rank types, `RankShield` | delete (pips, A-PM-1) |
| Path.tsx:50, :52, :73–76, :95, :97, :118–120, :130, :355, :433–447, :465, :470, :496, :666, :706–712, :778, :796 | section words, mastered, rank-up, later sections | §5, §6.6 |
| Profile.tsx:425; TierChips.tsx; GameBoard.tsx; the 24 `dyn` sites (App.tsx:5499–5504, CaseShell.tsx:225, :269, Community.tsx:461, CompCaller.tsx:379, :466, Compete.tsx:163, DrumGame.tsx:184, :215, encore/bits.tsx:68, GameBoard.tsx:99, GrooveOff.tsx:156, :198, :229, :278, KitRead.tsx:243, ReharmSpot.tsx:278, RunCatcher.tsx:272, :333, SingInterval.tsx:300, TierChips.tsx:43, :83, :87, :110, :127, :135, TranscribeRace.tsx:350, VoicingSprint.tsx:276) | stage words | `StageName` |
| encore/bits.tsx:85–89; Encore.tsx:1005, :1147, :1463, :1489; Challenge.tsx:657, :764 | `DiffBadge`, sort, "Ranked by" | hint; Progress; Ordered by |
| Rush.tsx:79, :95, :102, :106; Flight.tsx:192 | levels | Round |
| ProgressOverTime.tsx:212, :219, :306, :327, :331–332, :370–377, :396–411, :432–440, :508; PracticeKeys.tsx:52, :250; PracticeDiary.tsx:44, :87–94, :103, :348 | `almost`, channels, area names, the Elo card, `ratingLine` | §6.3, §2.7.1 |
| Drills.tsx:176, :493 | `playerTier` (tolerance) | stays |
| Tools.tsx:92, :95, :104, :111 | vocal level, runs hint, path stage, modes star | Stage, Suggested |
| Compete.tsx:205–246 `LeagueMove`; Friends.tsx:238–239 lessons icon; Compare.tsx:317 `FriendsBoard` per-area ranking | league move, lessons count, per-area friend ranking | deleted (SOCIAL §9.1; the league move is SOCIAL §4.4's card) |
| Stats.tsx:741–772 `RecordsCard` | best-ever and best-day records | deleted (§6.20) |
| Stats.tsx:352–366 `TotalsTiles` accuracy and median speed; :562 overall `TrendDetail`; :800–886 Insights accuracy rows | pooled accuracy, Elo trend | deleted (§6.19) |
| Stats.tsx:1154–1329 Month review "Best gains", "Most practised", accuracy | Elo deltas | replaced (§6.21) |
| TodayCards.tsx:152–160 daily XP goal; Home.tsx:66 `DAILY_GOAL_XP` | a second effort goal | deleted (§4, owner P2) |
| ExtraCharts.tsx:135–226 `ProjectionCard` in Over time (:528) | completion forecast | moved to the technique key page only (§6.3, owner P6) |
| Streak.tsx:110, :180–186 confetti | celebration chrome | paper motion (§6.26) |
| LickTrainer.tsx:104 (`Stars`, `of = 5` default) and its lick calls; licks.ts:601–610 | the lick 5-star scale | the shared statuses plus `keys12` (§5.1, owner M3) |
| LickTrainer.tsx:499 `onPathDone(Math.min(3, … lickStars))` | Path stars from the 0–5 scale | the status mapping (a) of §5.1 |
| licks.ts:611 `LICK_KNOWN_STARS`; LickTrainer.tsx:493 `bookAfterTake`, :837 `withKeyStars` (practiceMethod.ts:224) | "known" at 3★ | `LICK_KNOWN_KEYS = 3` on `keysAtTarget`; `withKnownKeys` (§5.1 (b)) |
| LickTrainer.tsx:600 `AbsorbFlow stars`, :606, :789 | star displays | status word and "{k} of 12 keys" (§5.1 (c)) |

### 8.3 String keys (src/i18n/strings.ts)

| Keys | Action |
|---|---|
| `levelN`, `levelUp`, `levelXp` (:20–22, :955–957); `bands` (:163, :1097); `overallRating` (:392, :1326); `rating` (:164, :1098); `earChord`, `earChordHint` (:624–625, :1558–1559); `domainsHint` (:30); `trendsHint` (:1533); `bandReached` (:1384) | delete |
| `aidsHint` (:425, :1359) | → "Auto shows the key or the target note while a skill is new, then fades them out…" / "…כל עוד המיומנות חדשה, ואז מעלים אותם…" (no band word, no threshold) |
| `puzzleGold` (:154, :1088), `puzzleSilver` (:155), `gemsHint` (:442, :1376 "a gold puzzle") | → "Solved first try this week" / "נפתר בניסיון ראשון השבוע", "Solved this week" / "נפתר השבוע", "20 for a puzzle solved first try" / "20 על חידה שנפתרה בניסיון ראשון" |
| `practiceNoRating` (:451, :1385); `timedAuto`, `timedOn` (:1076–1077); :1079; `absoluteHint` (:1686) | → §6.8, "scoring" / "הניקוד", "לא נכלל ברמה" |
| `signInForBoard` (:936); `finalStandings` he (:1310); `peersDaily`, `peersPuzzle` (:773–774, :1707–1708) | "your place today"; "הטבלה הסופית"; "players in your group" / "שחקנים בקבוצה שלכם" |
| `modesByEarHint` (:819, :1753) "Your level is starred" | → "The suggested one is starred." / "המומלץ מסומן בכוכב." |
| `placementLines` (:611, :1545) | §6.17 DF |
| `tfHint` (:395, :1329), `tfLevelLabel` (:417, :1351) | "how hard" / Stage |
| vocal keys (:797, :845, :848, :861, :1731, :1779, :1782, :1795); `runsWorkshopHint` (:931, :1865) | Stage |
| :823, :1757 "Master: jazz modes up and down"; :1477 "מאסטרו" | "Jazz modes, up and down"; "מקצוענים" |
| `yourRank` (:933, :1867) | "You: place {r} · top {p}%" |

### 8.4 CSS classes

| Class | Files |
|---|---|
| `ov-chips`, `ov-chip`, `ov-next` | v2.css, progress-overview.css, studio-rest.css, studio.css |
| `cl-dyn` | v2.css:1630–1631, studio-rest.css:673 |
| `fr-level` (restyled for the numeral), `fr-sort` | v2.css, studio-rest.css, profile.css |
| `rating-badge`, `band-*`, `overall-band`, `ps-band`, `ps-overall` | features.css, stats.css, studio-rest.css |
| `ear-chord`, `in-entry-num` | features.css, drills.css, progress-overview.css |
| `level-ring`, `lr-bg`, `lr-fg`, `ps-line`, `recap-level`, `rl-badge` | arcade.css, studio.css, studio-rest.css |
| `rank-crest`, `dt-rank*`, `rank-shield` | arcade.css, badges.css, stats.css, studio-rest.css, studio-elements.css |
| `tier-bronze` … `tier-master`, `--tier-*` | badges.css, stats.css, features.css |
| `tone-gold` | arcade.css, mature.css, styles.css |
| `enc-dyn` | encore.css:38, :191 |
| **`.dyn`** (game stages; **none survives**) | tiers.css:3, :89; studio-games.css:300, :473 → `.stage` |
| `later-sections`, `ap-rank` | path.css, progress-overview.css |

### 8.5 Server (§10.2)

| Object | Action |
|---|---|
| `toneturn_clean_course_levels` (20261127:22–29) | v2 cleaner; drops `jazz` and `exam`, adds `drums` |
| `toneturn_profiles_course_levels_shape` (20261127:16–18; live: `pg_column_size(course_levels) <= 512`) | 512 → **16 384** (§2.10; the cleaner trims at 12 288; worst case 8 362 B as §2.10 measures it) |
| `course_levels` pp–ff values | wiped (jsonb predicate) |
| `toneturn_league()` (20261121:38–39) | tier 1 |
| `toneturn_daily_peers` (20261118:213–229) | `band` key |
| rating in `toneturn_friends`, `toneturn_room_state` (20261117:41–61), `toneturn_my_classes`, `toneturn_daily_peers` | null / removed |
| `toneturn_report_rating` (20261115:12), `toneturn_profiles.rating`, `rating_provisional`, `rating_peak`, `rating_at` | drop (phase 7) |
| `toneturn_activity` `rank` rows and non-integer `level` rows | delete |

**SOCIAL pointers (v12.1, round 10 m2):** the rows for `toneturn_league()` (the live body is 20261230000000, not 20261121:38–39), the rating in `toneturn_friends` / `toneturn_room_state` and the activity deletes are SOCIAL v2.6's: §3.2 (league), §3.1 (friends), §3.8 (rooms), §3.4 (feed).

### 8.6 Area names

| Site | Old | Action |
|---|---|---|
| courseSections.ts:26–57 | all names: Dynamics / דינמיקה, Reading / קריאה ×4, Rhythm & groove / ריתם וגרוב, Time & groove on drums, Styles & meters, Reading & ear, every Hebrew name | → axes.ts (no he names) |
| snapshot.ts:85–93 `EAR_AREAS` | Ear / שמיעה, Memory / זיכרון, Reading / קריאה, Expression / ביטוי | → the Ear axes in axes.ts |
| Stats.tsx:283–292 `KIND_NAME` | the area kinds (Technique, Improvisation, Repertoire, Ear and theory) | → `AxisName`; Games / Other become `kindLabel` |
| Stats.tsx:446–466 `courseAxes` | שמיעה, זיכרון, קריאה, ביטוי, נשימה (Breath), צבע (Shape), שירים (Songs), ג׳אז (Jazz) | delete |
| Stats.tsx:479–488 `RADAR_FAMILIES` | short names | delete |
| ProgressOverTime.tsx:331–332, :432–440, :508 | ternary Hebrew names; "By ear and reading"; "Reading" | → `AxisName` |
| ProgressOverTime.tsx:327 | channel names | → `channelLabel` |
| Arcade.tsx:366 | 'טכניקה' (rank tiles) | deleted with `DomainTiles` |
| ranks.ts:52–61 `AREA_NAME` | — | delete |
| levelTest.ts:33–34 | Comping / ליווי, Reading / קריאה | "Accompaniment", the Sight-reading header |
| Workout.tsx:180 `focusName` | Elo domains | → `AxisName` |
| measureText.ts:183 `touchHead` | Touch / מגע | → `AxisName` |
| Drills.tsx:995 | Ear / שמיעה (topic filter) | `topicLabel('Ear exercises', 'תרגילי שמיעה')` |
| Navigation, kind, topic, measure and channel sites (§2.7.1 table) | — | wrapped with `navLabel` / `kindLabel` / `topicLabel` / `measureLabel` / `channelLabel` |

### 8.7 Level words

The full classified list is **Appendix S.1**. Targets per class:

| Class | Target |
|---|---|
| ST | Stage / Round (§6.17) |
| LW | moved into `LEVEL_WORDS` (§2.5) |
| DF | difficulty words (D7) |
| OT | other words (§1.1) |
| RT | deleted with its feature |
| AL | allowed, with its reason (S.1 table) |

### 8.8 Elo displays

| Site | Action |
|---|---|
| `Snapshot.level` (snapshot.ts:39–40, :131, :299), `earLevels` (earSnapshot.ts:31), snapshotInputs.ts:32, `levelSeries` (progressSeries.ts:260) | → `Snapshot.earLevel: Record<axis, number>` from §3 levels |
| ProgressOverTime.tsx:396–411 "Level, by area" / "From the rating in each area" | → "Levels over time" |
| PracticeDiary.tsx:103, :348 `ratingLine` (Elo now / best from plateau.ts:111, :118) | → §6.18 |
| encore/bits.tsx:85–89 `DiffBadge` "Grade 7 · 1330"; Encore.tsx:1005, :1147, :1489; socialRound.ts:165–169; encore/EncoreRun.tsx:164 | → the hint, no number |
| Tools.tsx:95 (`runLevelFor` hint), :111 (`modesLevelFor` star) | "Starts at Stage {n}", "Suggested" |
| strings.ts keys | §8.3 |
| content/mini/mySong.ts:101 "דירוג ההכתבה" → "תרגול ההכתבה"; voice.ts:348 "בדירוג הזיכרון המלודי" → "במדידה של הזיכרון המלודי" | rewrite |
| Recap.tsx:10, :269 `RatingCard` | delete |
| ShareCards.tsx:65 "No ranking against others" | "No comparison with others" / "בלי השוואה לאחרים" |
| studioText.ts:42 `place: 'Rank {n}'` | "Place {n}" |
| `aidsHint` (strings.ts:425, :1359) | §8.3 |
| ShareCards.tsx:21 | "Moved up" / "עלו שלב" | "Items moved up" / "פריטים התקדמו" (SOCIAL §9.1) |

### 8.9 pp–ff

| Site | Action |
|---|---|
| gameTiers.ts:1359 `BAND_NAMES`; Tournament.tsx:128–131 | "Stages 1–2 · 3–4 · 5–6" / "שלבים 1–2 · 3–4 · 5–6"; aria "Stages" / "שלבים" |
| badges.ts:1087–1100 (`TIER_TONE`, `tier-first`, `tier-mf/f/ff`, `tierc:*`) | SPEC-BADGES (Stage 3 · 5 · 6) |
| gameBadges.ts:74–77 `TIERS` tones; :110 desc "clear mf" | the file is replaced by SPEC-BADGES (A-PM-1); any surviving text says "clear Stage 4" via `stageLabel` |
| socialRound.ts:92 `LEVEL_ORDER`; :104–110 | numeric |
| live `level` feed rows with pp–ff (4) and `rank` rows (2) | §10.2 step 6 |
| tiers.css:3, :89; studio-games.css:300, :473 `.dyn` | → `.stage` (no `.dyn` survives) |
| the 24 `dyn` render sites (§8.2) | `StageName` |
| comments documenting tiers as pp…ff (borderControl.ts:4–7, compCaller.ts:8–9, runCatcher.ts:6–8, reharmSpot.ts:5, gameTiers.ts:1–3) | "Stage 1–6" |
| **gameTiers.ts:434 `OPENS`** "Opens at mp" / "נפתח ב־mp" (every advanced game card, `minTier: 'mp'` :435) | "Opens at Stage 3" / "נפתח בשלב 3" via `stageLabel(tierIndex('mp') + 1)` (R3) |
| **ChangesCrossword.tsx:22, :48** "root, quality and, from mp, the bass" / "ומ־mp גם הבס" | "…and, from Stage 3, the bass" / "ומשלב 3 גם הבס" |
| **HearPlay.tsx:136** "From f, after a count-in …; ff climbs to bebop lines" / "מ־f — … ב־ff" | "From Stage 5 … Stage 6 climbs to bebop lines" / "משלב 5 … בשלב 6" |
| **BhInTime.tsx:41, :72** "from f a half step may lead into the next note" / "מ־f מותר חצי טון" | "from Stage 5 …" / "משלב 5 מותר חצי טון" |
| **Real dynamics lessons (m10):** ad.ts:315–549, glossary.ts:802–803, drumsCore.ts:120, :134, voice.ts:292, :757 | stay: AL by text (they teach dynamics, not stages); listed in `tests/guards/allow.ts` |
| drums.ts:951 "Three dynamics on cue (p, mf, f)" (a Touch level title) | stays; the Touch family cards (`control`, `k-pedal`, the `d-strokes` dynamics levels) render inside `[data-touch]` |

### 8.10 Grade, metal, Mastered, rank and degree words (display sites)

| Site | From | To |
|---|---|---|
| bassRiffFeel.ts:72, :143, :148–152; guitarFirst.ts:226, :269, :274–278 | "Grade N riff(s)" / "ריף לכיתה N" | "Riffs, set N: …" / "ריפים, סט N: …" |
| bass.ts:2893–2895, :3141–3143, :3162; upright.ts:25 | "(Grades 1–3)", "Grades 1–3 style" / "שלבים 1–3" | "(≈ RSL 1–3)"; upright "(≈ ABRSM 1–3)" |
| Badges.tsx:34, :40, :44–48 | "Area ranks", "Unranked" / "ללא דירוג", Bronze / Silver / Gold challenge tiers | delete; I · II · III |
| badges.ts titles | metal, Master, Grade, Mastered | §6.12 |
| pathMastery.ts:157, :162, :187–188 | "Mastered: …", "נשלט", "…נשלטת" | "Closed in every key at the target tempo." / "נסגר בכל הסולמות בטמפו היעד"; "Sealed" / "נחתמה" |
| Path.tsx:73–76, :118–120, :796; App.tsx:1863 | Mastered / נשלט / Rank up | "Sealed", "נחתמו {m}/{n}", "היחידה נחתמה"; `promo` deleted; "Unit {name} sealed" / "יחידה {name} נחתמה" |
| TeacherLoop.tsx:701 | "Mastered this month" / "נשלט החודש" | "Closed this month" / "נסגר החודש" |
| elementsText.ts:11 `toMaster` | — | delete |
| strings.ts:823, :1757; :1477 | "Master: jazz modes…"; "מאסטרו" | "Jazz modes, up and down" / "מודוסים של ג׳אז, למעלה ולמטה"; "מקצוענים" |
| AreaProgress.tsx:89; CourseLevels.tsx:28; Friends.tsx:352, :357; Stats.tsx:381, :383, :397 | "הדרגה…" | §6 |
| SM §2.1 Sight-reading he def | "בדרגות העליונות" | "בשלבים העליונים" (A-SM-2) |
| content/mini/stageC.ts:24 | "Above grade 8: …" / "מעבר לשלב 8: …" | "Beyond ≈ ABRSM 8: speed and playing outside" / "מעבר ל־≈ ABRSM 8: מהירות ונגינה בחוץ" |
| content/mini/stageC.ts:198, audit7.ts:60, firstStepsMore.ts:79, :191, scaleWork.ts:143, time2.ts:269, voice.ts:433, :641, :804, drumGames.ts:415, TeacherLoop.tsx:48, custom.ts:550, :1080 | "grade" as a verb ("I grade", "To grade"), or naming an exam board's own grade | allowed by G2-c's verb / board rule. audit7.ts:60 becomes "every ABRSM theory paper of grade one" so the board is named |
| socialRound.ts:166 | `grade ${g}` | the hint |
| Pieces.tsx:58 | "by grade", 'Grade' | "by difficulty", the hint |
| achievements.ts:128; Stats.tsx:207; Arcade.tsx:869; game/content.ts:251 | puzzle "gold" / "זהב" | §7 |
| ProgPuzzle.tsx:22–23 | "Gold: in the progression, another place" | allowed (G2-a): a Wordle-style colour cue. The en text becomes "Yellow: …", so no metal word shows |
| strings.ts:1370, :1376 | gems "יהלומים" | allowed: the gems currency |
| content/mini/bassNiche2.ts:16–62, engine/drills/bassNiche2.ts:517–521 (drill titles); badges.ts:885 | setlist "דרגה / דרגות", en "tier" | **"Tune set" / "סט רפרטואר"** in both languages and every site (v9 R4, v10 m6) |
| content/mini/familyKeysGuitar.ts:80 "graded classical pieces" → "יצירות קלאסיות לפי דרגות"; content/mini/familyBass.ts:333 "a graded study" → "ואטיוד לפי דרגות" (v9, R2) | grade in the Degree word | "לפי רמת קושי" / "בסדר עולה של קושי" (native review) |
| Encore.tsx:1463 | sort "דרגה" | "התקדמות" |
| SettingsScreen.tsx:283 | (scale-degree text) | allowed |
| measureText.ts:39, :49, :205 | "מדרגה" = a step (stairs) | allowed |
| i18n/elementsText.ts:11; partner/Depth.tsx:149; Insights.tsx:54 (`nearMastery` prop); paper/motion.ts:194; studio/StudioArt.tsx:123, :133 | "Master" | `toMaster` deleted; the rest are code ids or renamed with §5.2 |
| socialRound.ts:170 | "mastered a phrase" | SOCIAL §3.4's phrase text, "closed a phrase of their own in all 12 keys" (SOCIAL §9.1) |

### 8.10a "First steps" sites (D2, v10 R1)

| Site | Today | Target |
|---|---|---|
| content/openers.ts:155 (unit opener, `basics-highlow`) | "First steps" / "צעדים ראשונים" | "Getting started" / "יוצאים לדרך" |
| openers.ts:193, :245, :294, :343, :394 (family openers `k-first`, `g-first`, `b-first`, `d-first`, `v-first`) | the same | "Getting started" / "יוצאים לדרך" |
| openers.ts:599 | "First steps for the ear" / "צעדים ראשונים לאוזן" | "Getting started: the ear" / "יוצאים לדרך: האוזן" |
| engine/drills/keysFirst.ts:398; drills/guitarFirst.ts:246; drills/bassFirst.ts:136; drills/drumFirst.ts:143 | "First steps at the piano / on guitar / on bass / on drums" | "Getting started at the piano / on guitar / on bass / on drums" / "יוצאים לדרך בפסנתר / בגיטרה / בבס / בתופים" |
| engine/voiceFamilies.ts:565 (`v-first`) | "First steps" | "Getting started" / "יוצאים לדרך" |
| engine/badges.ts:439 (`k-first` title), :441 (`g-first` title, "First steps on guitar" / "צעדים ראשונים בגיטרה") | the family titles | as keysFirst.ts:398 / guitarFirst.ts:246 |
| content/mini/audit7.ts:99 | "The drone in the first steps helped" / "בצעדים הראשונים" | "in the first lessons" / "בשיעורים הראשונים" |
| engine/improvRules.ts:165 (`CHALLENGE_GROUPS.first`) | "First steps" | "Getting started" / "יוצאים לדרך" |
| engine/badges.ts:833, :900, :926, :956 (the milestone word "first steps") | "first steps" / "צעדים ראשונים" | "under way" / "בדרך" (D2), or replaced with the file by SPEC-BADGES (A-PM-1) |
| ui/AiExplain.tsx:12–13 `hintNote` | 'counts as "almost"' / 'נחשבת "כמעט"' | 'does not count toward your level' / 'לא נספרת לרמה' (G2-h) |
| ui/studio/ElementsGallery.tsx:49 (the `#elements` gallery) | 'דרגות' / 'Ranks' | goes with `RankCrest` (G1-a) |

The guard is G2-k (§9.2): "First steps" is allowed only as the Level 0 label.

### 8.11 The in-app changelog (m15)

`CHANGELOG` (version.ts) renders in Arcade (Arcade.tsx:182 head, :222 `CHANGELOG.slice(0, 4)`) and Menu (Menu.tsx:181 `slice(0, 1)`, and Menu.tsx:198–202 "All versions"). **Decision (v12; mechanism v12.1, round 10 M6): the pre-release entries stay in version.ts but are never shown and never extracted.** They sit between the markers `// @changelog-archive-start` and `// @changelog-archive-end` as `CHANGELOG_ARCHIVE`; `CHANGELOG` holds only the entries from the progress-model release on, and every renderer reads `CHANGELOG` only. **The extractor** (scripts/i18n-extract.mjs) skips the marked block, so its strings never reach i18n/source.json or a catalogue; G2-j (a) merge-prunes their existing catalogue entries as orphans. **The guards skip that marked block only** (G2, G4, G7, G9.6 and G2-j read every other line of version.ts; G4's all-`src` report mode skips it too, so an archived "climb to mf" is not reported). **Guard `changelog-archive-not-rendered`:** no file in `src/ui/**` imports `CHANGELOG_ARCHIVE`, **version.ts's own readers (`unseenChanges`, version.ts:2394, and every other export) read `CHANGELOG` only** (fixture: an archived entry newer than `lastSeen` is not in `unseenChanges`), and a render of Menu's "All versions" contains no archived entry. Fixture: an archived entry containing "Ear Index" passes; the same text in a `CHANGELOG` entry fails. The release entry is written in the new words; version.ts:29 "passed levels" → "passed stages".

### 8.12 English twins of renamed Hebrew (m16)

| Site | en today | en becomes |
|---|---|---|
| content/mini/mySong.ts:101 | "feeds your dictation rating" | "counts as dictation practice" |
| content/mini/voice.ts:348 | "melodic-memory rating … pitch rating" | "melodic-memory practice … pitch practice" |
| strings.ts:145 `timedHint` | "…speed changes the skill rating by 20% at most." | "…speed changes the score by 20 % at most." |

---

### 8.13 Measurement leftovers (v12; AUDIT-ZOOMOUT A §3–§4)

| Leftover | Sites | Fate | Guard |
|---|---|---|---|
| The old seven rating-domain area names (`DOMAINS`, `t.domainNames`: "Pitch & harmony", "Rhythm & time", "Memory & structure", …; he "גובה והרמוניה", "קצב וזמן", "זיכרון ומבנה", "קריאה ותיאוריה", "יצירה ויישום", "כלי וסאונד") | 12 sites: Home.tsx:206–218; SkillMap.tsx:168–181, :214; Stats.tsx:880–883 (Insights), :900–906, :933 (History), :1170, :1285 (Month review); Workout.tsx:203, :414, :749, :941; Intake.tsx:501; SettingsScreen.tsx:214; App.tsx:3998 (`WaitingAsk`) | each becomes an `AxisName` (Ear axes; SM's `DomainId → axis` map for `statsDays.byArea`, path priorities and `WaitingAsk`), a `topicLabel`, or is deleted (Insights "By area") | **G1-n**: no `src/ui/**` read of `t.domainNames` and no `DOMAINS` import (intake's internal mapper allowed by name); the six Hebrew names join G2-i |
| Rating differences ("▲ +43") | Month review :1171, :1288–1296 (`monthReview().gains`) | deleted (§6.21) | **G1-d** bans `monthReview().gains`; **G2-l**: no rendered `/[▲▼+−-]\s*\d+/` beside a skill or area name outside XP lines; the Elo sentinel also renders a difference |
| The overall rating trend chart | Stats.tsx:562 `TrendDetail skill="overall"` | deleted (§6.19) | G1-d (`TrendDetail` import) |
| plateau.ts on rating | plateau.ts:3–4 | a plateau = no item closed and no current-form rise in 14 practice days (§6.25) | **G1-o**: plateau.ts imports nothing from rating.ts |
| SkillMap's rating-driven "Recommended next" | SkillMap.tsx:129–130, :202, :366 (`weakestSkill`, `recommendFor`) | DA `lag` (§6.5, A-DA) | G1-d bans `weakestSkill`, `recommendFor`, `evidence` in `src/ui/**` |
| Pooled accuracy | TotalsTiles (Stats.tsx:352–366), Insights, Month review :1168 | deleted, or shown per Stage only | **G2-m**: no rendered "accuracy" / "דיוק" % outside a per-Stage or per-take context |
| Best-day records | `RecordsCard` (Stats.tsx:741–772), AreaProgress `bestOf` / `weekBests` (:34, :73–77), SessionEnd `runningBest` (sessionReward.ts:140–158), PracticeDiary "best before" (:100–101) | deleted or current form (§6.20, §6.24, §6.25); AreaProgress's ♩ is the current form, "new bests this week" deleted | **G5-idx**: closing an item never lowers any shown progress index; no `best*` field on a skill card |
| Catalogue % and full bars | Path "{p}% known" (Path.tsx:556–561); SkillMap "My styles" (:96); Learned's lessons bar (:54); TodayCards' repertoire goal (:79) | deleted, Stage words, or ≤ 92 % | **G3-bar**: no `role=progressbar` with `aria-valuenow=100` outside effort bars (XP, quests, minutes) and outside a level bar inside `[data-level=<top>]` (Level 8, voice Level 7, may be full, §2.2) |
| Reachable zeros | PracticeDiary :310, :315, :428; SinceLesson :28; placeSpark.ts:48 ("0 closed · +0"); progressSeries.ts:310, :315 | hidden or reworded (§6.22, §6.23, §6.25); PlaceSpark shows minutes only after the first, closed only when ≥ 1 | **G3-z**: a render fixture of a practised-but-nothing-closed week fails on `/\b0\s+(clean|closed|min|minutes|of|practice|days|takes)\b/` and the he twins `/(?<!\d)0\s+(נקי|נסגר|סגור|דק|מתוך|ימי|טייק)/`, matching every cited zero ("0 practice days", "השבוע: 0 מתוך 3 ימים", placeSpark.ts:48's "0 סגורים · +0 בחודש") |
| Bare Hebrew שלב / "עלו שלב" | Path.tsx:90, :94, :109, :116 (path steps → צעד); ProgressOverTime.tsx:304 ("עלו שלב" → "עלו בסולם"), :372 ("בכל שלב" → "בכל מצב"); ShareCards.tsx:21 ("Moved up / עלו שלב" → "Items moved up / פריטים התקדמו", SOCIAL) | renamed | **G9.5** list gains these lines; **G7-he-bare**: "עלו שלב" and a bare "שלב" / "שלבים" with no number in a render-set file must be on the S.3 list |
| The tempo index that falls on close | snapshot.ts:19; progressSeries.ts:142–150 | "exercises at target tempo" (P5, §6.3) | G5-idx |

## 9. Leftover guard (CI)

**Engine and scope.** AST rules parse with `rolldown/parseAst` (oxc, the parser scripts/i18n-extract.mjs uses). One helper, `tests/guards/ast.ts`, exposes:
- `importsOf(file)`: resolved specifier → imported names;
- `exportsOf(file)`;
- `stringsOf(file)`: StringLiteral, TemplateElement and JSXText, each with its context (object key, ternary branch, JSX attribute, call callee).

Render rules use react-dom/server, as tests/auditLeftovers.test.ts does.

- **`stringsOf` returns literal text only.** Template interpolations are removed (R1: `${level}` is code). Strings that are object keys, `className` / `data-*` / `key` / `id` attribute values, or match `^[a-z0-9:_./~-]+$` (ids) are skipped.
- **Scope (v12, decision Z4):** `src/**/*.{ts,tsx,css}`, **`src/sw-template.js`**, **`supabase/functions/**`** (the AI prompts and the server push copy: classPush.ts:110 "Topic level" → "Topic stage" / "שלב בנושא"; the streak reminder), **every planned migration** (dated ≥ `20261231000000`, the PM main migration, §10.2; the live migrations are out of scope), **every i18n catalogue in every locale** (`public/i18n/*.json` and `i18n/source.json`), **i18n/GLOSSARY.md**, and **the full rendered what's-new history** (§8.11: `CHANGELOG`, never the marked `CHANGELOG_ARCHIVE` block), **index.html** (its course list: the folded "jazz" at :17 is removed) and **the web manifest** (round 10 m12). `supabase/functions/**` prompt texts that need the word "level" ("Never invent scores, levels …", toneturn-ai/index.ts:43; the explain prompt's "at their level") are listed by text on the AL, since Deno code cannot import levelLabel.ts (round 10 m3). Excluded: `measure/sim/**`, comments, tests, docs other than the glossary, and the extractor's SKIP set (its dead `i18n/catalogs` entry is removed).

**Fixtures.** `tests/guards/fixtures/*` holds, for each rule:
- every false positive and false negative from rounds 1 and 2 as a case;
- every Appendix S.1 line of classes ST / LW / DF / OT / RT as a positive;
- every AL line as a negative.

**Modes.** Report mode from phase 0; per-rule fail mode as each phase lands.

### 9.1 G1: identifiers (import- / declaration-scoped)

| Rule | Check | Fixture negatives (must pass) |
|---|---|---|
| G1-a | No module exports, and no file imports, `RankTier`, `RANK_TIERS`, `RankArea`, `divisionFor`, `rankLabel`, `updateRanks`, `mergeRanks`, `refreshRanksBadges`, `RankShield`, `RankCrest`, `RankChange`, `rankHold`, `areaBoard`, `atYourLevel` | — |
| G1-b | No export or import of `DYN`, `DYN_NAMES`, `DynName`, `courseDyn`, `courseLevel`, `courseLevels` from courseSocial.ts / progressModel.ts | `courseLevelOf`; vocal.ts:1392 local `DYN` |
| G1-c | No `src/ui/**` import of `band` / `eloBand` / `Band` from rating.ts; no export of `sectionOf`, `SKILL_LEVELS`, `LEVEL_BANDS`, `bands` | DrillTake.tsx:355 local `band(i)`; BeginnerShell.tsx:219 `cfg.band(`; band copy (ImprovStudio.tsx:713, Tournament.tsx:128, DrillTake.tsx:1351); stretch.ts `TakeBand` |
| G1-d | No `src/ui/**` import of `overallRating`, `earIndex`, `earIndexHistory`, `overallHistory`, `ratingChange`, `peakOf`, `courseElo`, `domainValue`, `skillsValue`. **Sentinel render:** every Elo value in the fixture is a unique sentinel (1337, 1213, 987, 1471, 1009, …); none (± rounding) may appear in any rendered HTML | ♩, XP and years chosen not to collide |
| G1-e | No import from `engine/level`; the file does not exist | 15 local `levelOf` helpers |
| G1-f | No export or import of `T_TIER_NAME`, `tTierLabel`, `tierOfRating` **from drills/tiers.ts**, nor `sectionRanks`, `SectionRank`, `rankName` | gameTiers' `eloToStage` |
| G1-g | `MASTER_STARS` and `TECH_MASTER_STARS` are not exported; `LEVEL_MAX_STARS === 3`. In path.ts, pathMastery.ts, plan.ts, statusLadder.ts and ladderFacts.ts, no comparison or return with a numeric literal 4 or 5 whose other operand is an identifier matching `/stars?|^ms$|mstars/i`. `'mastered'` is absent from `StepState` | —  **Property test (m4):** for every level in the catalogue and every fixture item state, `levelStars(…) ≤ 3` and `masteryStars(…) ≤ 3` (this catches plan.ts:189–190's `return 5` / `return 4`, which follow a comparison on `n`) |
| G1-h | `ItemStatus` / `Rung` / `LadderStep` have no `'almost'` (a .d.ts type test); `STATUS_WORD.almost` is absent | verdict literals |
| G1-i | No export of `firstTier` (league.ts), `chordTierForRating`, `CHORD_STEPS`, `EarChordCard` | App.tsx:1533 local `firstTier` |
| G1-j | **Planned migrations only, dated ≥ `20261231000000`** (the PM main migration): no `p.rating` / `pr.rating` / `rating_at` read; no pp–ff whitelist. The live `20261221000000_toneturn_league_names.sql:42` and `20261230000000_toneturn_league_unknown_age.sql:38` read `p.rating` and are out of scope: they are immutable, and **SOCIAL S1 replaces the live league body later**, so phase 7's drop is safe (SOCIAL §6). Fixtures: the two live files pass (out of scope); a new planned file reading `p.rating` fails. G1-j also fails on a `display_name` read in a SOCIAL-owned body | live and earlier migrations |
| G1-k | Render-set files import none of `playerTier`, `matrixTierOf`, `priorTier`, `itemTier`, `tierOfNps` | Drills.tsx tolerance use |
| G1-l | Render: no text node matches `/\bT[0-8]\b/` | — |
| G1-m | `drillEvents` has a `ch` parameter, and Drills.tsx:2261, :3359, :3424 pass it (an AST call check) | — |
| **G1-n (v12)** | no `src/ui/**` read of `t.domainNames` and no `DOMAINS` import (the intake priority mapper is allowed by name) | §8.13 |
| **G1-o (v12)** | plateau.ts imports nothing from rating.ts | §8.13 |
| **G1-d (v12 additions)** | `monthReview().gains`, `weakestSkill`, `recommendFor`, `evidence`, `TrendDetail` are not imported in `src/ui/**` | §8.13 |

### 9.2 G2: words (string AST, case-insensitive unless stated)

| Rule | Forbidden | Allowed (each with a fixture) |
|---|---|---|
| G2-a metals | bronze, silver, gold(en), platinum, diamond; ארד, זהב, פלטינה, יהלום(ים) | "Horace Silver" (references.ts:93); `frameNames.gold` / `frame-gold` (cosmetic colour); gems "יהלומים" (currency) |
| G2-a2 master | master(s / ed / y), `/(?<![א-ת])(?:[ובכלמשה]){0,3}מאסטר(?:ים|ו)?(?![א-ת])/`, נשלט(ת / ו / ות), נכבש (right boundary added, m7) | "Mastering" / "במאסטרינג" (audio, sound.ts:153; he fixture: "במאסטרינג" does not match); "stride masters" (soloPiano.ts:151, people); "licks of the great masters" (Encore.tsx:256); `masters` as an id (improvRules.ts:227–272) |
| G2-b band words | the whole strings Beginner / Developing / Solid / Advanced and מתחילים / מתפתחים / יציבים / מתקדמים / מתפתח / יציב / מתקדם **only as values under the keys `beginner\|developing\|solid\|advanced`, or under `bands` / `section` / `SKILL_LEVELS`**; plus "below Solid" and `"יציבים"` in quotes anywhere | the "Start" button (openers.ts:523, :543, :1024; strings.ts:1304; App.tsx:4380; Drills.tsx:2619; MelodyPuzzle.tsx:65; RoadMap.tsx:56); "Advanced" titles (SettingsScreen.tsx:1479; generate.ts:6409; repertoire.ts:29; courseStart.ts `LADDER`); "steady" (Trends.tsx:22; topicsStageC.ts:247) |
| G2-c grade | Checked on each string **with every interpolation replaced by "0"** (so `grade ${g}` → "grade 0", `Grade ${n} riff` → "Grade 0 riff"), case-insensitive: `\bgrades?\s*\d`, `\bgrades?\s*(one\|two\|three\|four\|five\|six\|seven\|eight)\b`, `\b(above\|below\|through\|by\|per)\s+grade`, `כית(ה\|ות)\s*\d`, diploma, דיפלומה, and the **bare** string `^grades?$` (encore/bits.tsx:88, Pieces.tsx:58) (m1) | the verb ("I grade", "grades the", "Grade at least one thing", custom.ts:550, :1080); **"To grade" / "to grade" (TeacherLoop.tsx:48) passes by the text allowance, not by the pattern**; a string that also names a board (`ABRSM\|RSL\|RCM\|Trinity\|Bagrut\|בגרות`); the `levelHint` tables |
| G2-d | the old XP keys | — |
| G2-e degree | `[ובלמש]?ה?דרג(ה\|ות\|ת)` **in progress-screen files (the render-set files) and under rank keys**, unless the same string has a digit, "סולם" / "בסולם", "מדרגה", the "gradually" words "בהדרגה" / "הדרגתי" / "הדרגתית" (m3), or sits under `degrees`, `topicNames`, `skillNames`, `areaHints`, `barryLevelNames`, `midiHint`, `previewText`, `whichDegree`, `recReview`, the drone keys or the glossary | the scale-degree strings strings.ts:965, :998, :1039, :1093, :1108–1109, :1275, :1451, :1649, :1663, :1689, :1803, :1805, :1811, :1847, :1853–1858; badges.ts:226, :255, :638; Diagnostics.tsx:168; Drills.tsx:232; Flight.tsx:204, :206; MelodyPuzzle.tsx:63; TranscribeCoach.tsx:34; SettingsScreen.tsx:283; measureText.ts:39, :49, :205 |
| G2-f rank | rank(s / ed / ing), unranked, דירוג (any prefix) | `rank` ids and CSS (not strings); Intake.tsx `'rank'` step id |
| G2-g rating | "rating", "Ear Index", "Overall level", "מדד האוזן", "רמה כללית" | — |
| G2-h almost | "Almost" / "כמעט" **in item-status contexts** (`STATUS_WORD`, `RUNG_WORD`, ladder chips, `[data-status]`) **and, in v10, as a quoted status word in prose**: `/["“”]almost["“”]/i` and `/["“”״]כמעט["“”״]/` anywhere (R1b). Fixture: ui/AiExplain.tsx:12–13 `hintNote` ('counts as "almost"' / 'נחשבת "כמעט"') fails → 'A question you took a hint on does not count toward your level' / 'שאלה שנעזרתם בה ברמז לא נספרת לרמה' (a hinted item no longer counts in Ear readiness, §3.2) | the verdict "Almost" (kept by design) |
| **G2-k First steps (v10, R1a)** | a string matching `/first steps/i` or `/צעדים\s+ה?ראשונים/` (the definite form included, m5) outside `LEVEL_WORDS.first` as `levelLabel` / `placedLabel` render it ("First steps", "Placed: First steps", "You start at First steps", "Every area starts at First steps") and the §6.6 Level 0 section header | Fixtures: openers.ts:193 fails; `LEVEL_WORDS.first` and `placedLabel(0)` ("Placed: First steps", §6.16) pass; "first steps" lower-case in badges.ts:833 prose fails unless renamed |
| G2-i area names | a Hebrew v7 or retired area name (טכניקה, מגע, זמן, הרמוניה, ליווי, אלתור, משמיעה, קריאה, קריאה מהדף, רפרטואר, זמן וגרוב, קווים והרמוניה, רודימנטים, תיאום, גרובים, מעברים וצורה, גובה, מנגינה, קצב, תיאוריה, דינמיקה, ריתם וגרוב, זיכרון, ביטוי, שמיעה, נשימה, צבע, שירים, ג׳אז, סגנונות ומשקלים, קריאה ואוזן, תיאוריה כתובה) as a string literal in a render-set file **unless it is an argument of `navLabel` / `kindLabel` / `topicLabel` / `measureLabel` / `channelLabel`**. In catalogues, the axis-only keys are absent or map to themselves | the wrapper calls |
| G2-j | **catalogue staleness (defined, v12):** the test runs the extractor **in memory** over the scoped files, then a **merge-prune** of all 8 catalogues against that extract. It fails on (a) an **orphan key** (in a catalogue, not in the extract); (b) a key whose en text is unchanged but **whose sense changed** (the `LEVEL_WORDS` keys and every S.1 / S.3 / S.4 line, listed in `tests/guards/senseChanged.ts`, e.g. "Level {0}" now generated from `LEVEL_TERMS`); (c) a value carrying a word from the locale's **retired list** (G9.6); **a retired entry with a sense qualifier** (de Stufe, it grado: also the Degree word; fr classement: also league standings) is judged by G9.6 / G9.7's classes, never by plain substring | — |
| **G2-l (v12)** | a rendered rating difference: `/[▲▼]\s*[+−-]?\d+/` or `/[+−-]\d+/` beside a skill or area name, outside `XpLine` | §8.13 |
| **G2-m (v12)** | a rendered "accuracy" / "דיוק" percentage outside a per-Stage or per-take context | §8.13 |

### 9.3 G3: level-word renders

**Render set:**
- Overview, AreaProgressCard, SkillMap (instrument, Ear, and Ear with no level source), ProgressOverTime (instrument, Ear, read-only);
- CourseLevelsRow, CourseFriends, the friend card, Compare;
- Path, Today, Recap, SessionEnd, LevelUp, the badge shelf (`BadgeShelf`, `BadgeCard` and the records strip; A-PM-5), Insights, PracticeDiary;
- the Drills hub family card, PracticeKeys, Tools;
- Encore library, Challenge, ImprovStudio, ImprovLevelPage;
- a game result card, TierChips, GameBoard, GrooveOff, Tournament, Highway;
- the voice course page (voiceCourseText);
- the level-test results, the teacher student page;
- **v12:** the Activity tab (§6.19), Month in review and its share image (§6.21), the Today weekly card (§6.22), Since your last lesson (§6.23), SessionEnd's moments (§6.24), PracticeDiary (§6.25), the Streak sheet and celebration (§6.26), Home's measure sheet (§6.27); and from SOCIAL §9.1: FriendsScreen (all five tabs), the League card and the league move card, ActivityFeed (with fixture payloads, including old pp–ff and `rank` rows, which render nothing), DuelsSection, DuetsStrip, ClassBoardCard, ChallengeSheet, ShareCards.
- **G3-bar (v12):** no `role=progressbar` with `aria-valuenow=100` outside effort bars and outside a top-level bar (`[data-level=<top>]`). **G3-z (v12):** the zero fixture of §8.13.

**Rules:**
- **Un-numbered phrases (R3):** a text node equal to the rendered value of a `LEVEL_WORDS` key, inside a `[data-level-word=<key>]` element from `LevelText`, passes. Fixtures: "Piano · course level", "Does not change your level", "Find my level", "Level in Piano", "Practice — not counted toward your level", the Progress empty copy, "Your level is confirmed as you play", "Your course level appears after your first exercises".
- Any other text node with a level, stage, round or step word (G7's patterns), **or** matching `/\d+\s*(of|מתוך)\s*\d+\s*(levels?|stages?|רמות|שלבים)/i`, **or** `/(levels?|stages?|רמות|שלבים)\s*(closed|in progress|not started|נסגרו|בדרך)/i`, must sit inside `[data-level]` / `[data-stage]` from `LevelName` / `StageName` and equal its label.
- **Any** text node containing `/\blevels?\b/i`, the G7 Hebrew pattern or a stage / round / step number pattern, outside `[data-level]`, `[data-stage]`, `[data-round]`, `[data-step]` or `[data-level-word]`, fails, **unless its text is on G7's allow-list (S.1 / S.3 AL, by text; R6)**. Fixtures: voiceCourseText.ts:149 "הרמת הפזמון" (lift) passes; "הרמה 3" outside `LevelName` fails; "נפתחות בדרך" (§6.6, "opening along the way") passes the status pattern, which needs a level or stage word before "בדרך" (m11).

### 9.4 G4: pp–ff

- **CSS:** no `.dyn` selector anywhere; `dn-dyn` only.
- **Static:** no JSX child, `aria-label` or `title` holding a string matching `/^(pp|p|mp|mf|f|ff)$/` or `/\b(pp|mp|mf|ff)\b/`, except in the Touch renderers (the touch-goal view in Drills.tsx, DrillCreator.tsx's dynamics field) and DrumViews.tsx.
- **Static, every string (R3, R5.3):** in **every string** of gameTiers.ts, every game blurb (`tx.blurb` and the game text objects) and every `L()` call, no match of `/\b(?:[Aa]t|[Ff]rom|[Tt]o|[Uu]ntil|[Pp]ast|[Ii]n|[Oo]n)\s+(pp|p|mp|mf|f|ff)\b(?![#♯♭])/` (the **preposition is case-insensitive, the dynamic case-sensitive**: a capital F is a pitch), of the bare `/\b(pp|mp|mf|ff)\b/`, or of `/[בלמ]\s?־\s?(pp|p|mp|mf|f|ff)\b/`. Fixtures: "Opens at mp", "from f a half step", **"From f, after a count-in"** and "ff climbs to bebop lines" (both from the en HearPlay.tsx:136, R5.3), "מ־f", "ב־ff" (positives); "in F major", "to F" (negatives). **The same patterns run over all of `src` in report mode**; a hit passes only by AL text: the real dynamics lessons (ad.ts:315–549, glossary.ts:802–803, drumsCore.ts:120, :134, voice.ts:292, :757; m10). The v5 scan: 69 raw hits, of which the 7 game lines of §8.9 are stage names and the rest are pitch names or those lessons.
- **Render:** no pp–ff text outside `[data-touch]` / `[data-notation]` / an AL dynamics lesson; the game cards, the ChangesCrossword, HearPlay and BhInTime blurbs are in the render set. Touch-family level titles (drums.ts:951 and the `control`, `k-pedal`, `d-strokes` dynamics levels) render in `[data-touch]` (phase 5).

### 9.5 G5: model rules

- the §2.3 examples;
- `courseHW` never drops; the fallback writes nothing;
- voice cap 7; radar value below the rim; bars ≤ 92 %;
- after the epoch, a Stage B rise below the shown level writes no `LevelUp`, XP, Momentum or moment (R7);
- a Level 0 rise gives no moment and no XP (D5);
- one area level-up that lifts the course counts 1 in Momentum (M9).
- **G5-idx (v12):** closing an item never lowers a shown progress index ("exercises at target tempo", the Over time tiles, SinceLesson, the weekly card).
- **G5-ch (v12):** challenge rises without rank (§3.3).
- **G5-th (v12.4):** `earReadiness()` uses 0.9 for |E(t)| ≤ 4 and 0.8 for |E(t)| ≥ 5; fixtures at |E| = 4 (ready at P 0.85: no) and |E| = 5 (ready at P 0.85: yes).

Additions in v3:
- the m7 case (N 8 → 7 → a level-up of an unrelated area must not release Level 3);
- the m8 two-device epoch case;
- the R6 case: legacy readiness never creates a level.

### 9.6 G6: area names

- **Static:** only ui/AxisName.tsx reads the axis table's `name`. `COURSE_SECTIONS`, `EAR_AREAS`, `AREA_NAME` and `RADAR_FAMILIES` are gone (G1).
- **Render (he / en / de / ja), render set:**
  - every English v7 name sits in `[data-axis][translate="no"]`;
  - in he, no text node equals a Hebrew area name outside elements produced by the label wrappers (`data-label-kind`);
  - in de, "Time", "Harmony & voicings" and "Sight-reading" render in English;
  - in ja, a local first line plus English.

### 9.7 G7: level, stage, round and step words only in levelLabel.ts

`stringsOf()` over all of src, **plus the keys of `public/i18n/*.json`** (the keys are the en text; **locale values belong to G9**, because de and zh use the Latin "Level" by design, D8; R5) and **the `CHANGELOG` entries the app renders** (m15). Interpolations `${…}` and catalogue placeholders `{0}` / `{n}` are **replaced by the placeholder "⟨x⟩"** (R6, m8), so `Level ${n}` stays visible as "Level ⟨x⟩" while "a half step ${dir} the root" (rush.ts:242) cannot match a number pattern. Level, Stage and Round patterns accept a digit or "⟨x⟩"; the Step pattern needs a digit. A match fails unless: **Twins are paired by object key (m12):** an en and a he string are twins when they are the `en` / `he` values of one object, or the values of one key under sibling `en: {…}` / `he: {…}` objects (the `TX = { en: {…}, he: {…} }` tables, BeginnerShell.tsx:87–103, GuideToneRunner.tsx:47–65), or the two arguments of one `L()` / `t()` / `tt()` call. G7's סיבוב rule and G9.5 use these pairs; a he string with no twin is checked against the AL list only.
- the file is levelLabel.ts; or
- **the text** (not the line) is on the allow-list: a `LEVEL_WORDS` en / he value, or an S.1 AL text with its reason. Matching by text makes the same allowance work on catalogue keys, which have no line (R3).

**Patterns, each with fixtures:**
- **English level:** `/\blevels?\b/i`. Fixtures: a bare `'Level'` and `'Levels'` (positives, R1); "Find my level", "course level" and "Does not change your level" as `LEVEL_WORDS` (negatives); "wrist level" (an AL negative). **de fixture (R5):** de.json "Level 3" passes G7, which never reads locale values.
- **Hebrew level (m2):** `/(?<![א-ת])(?:[ובכלמשה]|כש|מש|וכש|שב|וב){0,3}רמ(?:ה|ות|ת|תו|תה|תם|תן|תנו|תך|תכם|תכן)(?![א-ת])/`. Fixtures: שברמה, וברמה, כשהרמה, רמתו, רמתה, רמתנו, רמתם (positives); "הרמת המרפק" (lifting, an AL negative).
- **Hebrew Stage outside levelLabel.ts:** `/(?<![א-ת])(?:[ובכלמשה]){0,3}שלב(?:ים|י)?\s*(?:\d|⟨x⟩)/` and `/(?<![א-ת])(?:[ובכלמשה]){0,3}שלב(?:ים)?\s+(?:מתוך|של)(?![א-ת])/`. The right boundary means "לפני השלב שלו" (familyBass.ts:164) is not a match. Fixtures: שלו, שלה, שלכם (negatives); "שלב 3 מתוך 12" outside levelLabel.ts (positive).
- **Hebrew Round outside levelLabel.ts:** `/(?<![א-ת])(?:[ובכלמשה]){0,3}סיבוב(?:ים)?\s*(?:\d|⟨x⟩|מתוך(?![א-ת]))/`. **Hebrew Step (R5.2):** `/(?<![א-ת])(?:[ובכלמשה]){0,3}צעד(?:ים)?\s*(?:\d|⟨x⟩)/` (fixture: ItemHead.tsx:157 "צעד ⟨x⟩"; "צעד בסולם", "צעדים ראשונים" never match). **Hebrew סבב (R4):** any he string with `/(?<![א-ת])(?:[ובכלמשה]){0,3}סבב(?:ים|י)?(?![א-ת])/` fails unless its text is on the **chorus / canon AL list** (S.3). Fixtures: gamesText.ts:15 "זוכה בסבב" (positive), content/mini/bassNiche.ts:21 "בסבב האחרון" (negative, chorus). **Hebrew סיבוב in another sense (R8):** a he string with `/(?<![א-ת])(?:[ובכלמשה]){0,3}סיבוב(?:ים|י)?(?![א-ת])/` whose en twin has no round / lap / rematch word must be on the AL list (physical turning) or be renamed (the turn ornament → "גרופטו", rotation and cycle → מחזור, chorus → סבב). Fixture: gameTiers.ts:734 "סיבובים של 3 צלילים" (en "3-note turns") fails as a Round.
- **English stage / round outside levelLabel.ts:** `/\b(stage|round)s?\s*(\d|⟨x⟩|of\b)/i`. **English step (R5.2, R7):** `/\bsteps?\s*(?:\d+|⟨x⟩)(?=\s*(?:of\b|[·:—–\/),.!?]|$))/i` and `/(?:\d|⟨x⟩)+\s+of\s+(?:\d|⟨x⟩)+\s+steps?/i`, so Drills.tsx:2505 "Step ⟨x⟩ of ⟨x⟩" and ItemHead.tsx:157 "step ⟨x⟩" are caught while rush.ts:242 "half step ⟨x⟩ the root" is not (fixtures: "Step 1: the home note", "Step 12 of 20", "Step 2, then …", "Step 2. Play it again", "Step 3!" and "Step 3?" positive (v11 M5: this is the printed pattern; checked in node against every fixture here: all nine positives match, rush.ts:242, "every step of the scale" and "First steps" do not; soulStyles.ts:319 "the bass steps 4–♯4–5" matches and passes only by its AL text); rush.ts:242 negative; R7) (R5: "every step of the scale" and "the bass steps 4–♯4–5" do not match the first because of the AL text; "First steps" has no digit).
- **The fresh v5 scan** with these patterns: en round 40 (game/content.ts 36, narration.ts:52, NameTune.tsx:17, PeakHunter.tsx:66, TuneUp.tsx:20), he round 42 (game/content.ts 36, narration.ts:52, BeginnerShell.tsx:84, GuideToneRunner.tsx:49, NameTune.tsx:38, PeakHunter.tsx:100, TuneUp.tsx:50), en step 13 (topicsProgGames.ts:211–214, soulStyles.ts:319 AL, and quests.ts quest ids such as `'steps2'`, id-skipped), he stage 28, en stage 1. Every hit is classified in S.3; none is new beyond the reviewer's list.
- **Classified exceptions** (App. S.3): game step instructions topicsProgGames.ts:211–214 become noun-less ("1 · …"); NameTune.tsx:17 and TuneUp.tsx:20 "Continue — round {n} of {m}" → `LEVEL_WORDS.roundOf`; Drills.tsx:2505 and StageStrip.tsx:32 → `count`; ItemHead.tsx:157 → `unitStep`; Workout.tsx:123 → "steps" / "צעדים"; measureText.ts:212 → Stage. **Text-allowed (AL) lines pass by text, exactly as S.1 AL does**: familyBass.ts:52, :205, the lift lines, the theory "step" lines and the S.3 prose rows (R6). **SM's internal "Stage A / Stage B" never appear in strings.**

### 9.8 G8: Ear credit, routing, the geography steps

| Rule | Check |
|---|---|
| G8-a | For every family and one drill per level: `earTagsOf(drill, 'page-known' \| 'ear-known' \| 'played')` writes **no** `EAR_COURSE_SKILLS`. For novel `'ear-fresh'` / `'page-sight'`, only rows 2–4 and 6 write, at their weights. **No row-5 or row-7 family ever writes an Ear skill** |
| G8-b | `subEvidence` builds no non-primary sub-evidence from events whose `ch` is not `ear-fresh` / `page-sight` |
| G8-c | `defaultChannel`, with **real items in keys 0 and 5** (R3): the `k-ear` 10 item (ii–V–I shells, `genKeysProgEar`, folded by `voiceLead`) has **equal fingerprints** in both keys → the second is `ear-known`; the `b-read` `nashville` chart (bass.ts:1918, roots folded by `rootOf`) has equal fingerprints → `page-known`; a `k-ear` 3 item in a second key (key-seeded, new degrees) → `ear-fresh`; derivable families → `played`; after a demo → `-known`; a level-test take writes `channelSeen`, so the next practice take of the same fingerprint is `-known` |
| G8-d | **For every step in `stepCatalogue()`: if its topic declares `forPlays` / `levelPlays`, its skill is `instrument`, or it is in the geography set, then `inCourse(step, 'ear')` is false, except for `isKeysForAll`.** `fret-chords:6–7`, `fret-scales:5` and `string-notes:1–4` are in no course's path. `key-notes:1–3` is in Ear. A fixture topic with `forPlays: ['winds']` lands in no course |
| G8-e | ✓ on `fret-chords` 6 shows ✓ on the linked `bass-shapes` step; Ear units are rebuilt; a sealed unit stays sealed |
| G8-f | `CONCEPTS` behaviour; Ear-MAP-3 |
| G8-g | First Ear open, **from real items** (R3): the fixture takes every real piano row-2 item at T3 from `stepCatalogue()` and the generators (`k-ear` levels at T3 over their keys and options, plus the `*-phrase` items at T3), keeps one first exposure per distinct fingerprint, and spreads them over ≥ 3 days. **The test first asserts the supply** (the count of distinct fingerprints; `k-ear` T3 `intervals` alone gives 9 over options 0–2 × keys [0, 5, 7]). With ≥ 20 at accuracy meeting §3.2 readiness and piano By ear at Level 2, a Level 3 round is offered (cap 2 + 1); the same history at q 0.5 is not. If the real supply is < 20, the test asserts that **no** round is offered from piano alone and the §3A.4 table records that seeded rounds at T3 need cross-family evidence. No Ear level exists before the round. Passing gives levels 0–3 **Thresholds in fixtures (v12.4):** every G8 readiness fixture on a tier with ≥ 5 eligible exercises uses P(q ≥ 0.70) ≥ **0.8**; tiers with ≤ 4 use 0.9 |
| **G8-h (rewritten, R8)** | A take of a row-5 or row-7 family, or any `-known` / `played` take, changes no Ear course skill, no Ear frontier and no Ear readiness. A fresh, novel take of a row-2, 3, 4 or 6 family changes **only** its row's skills, at its row's weight |
| G8-i | The round SPRT reproduces §3.3's simulated rates per k (± 2 points, 40 000 runs, fixed seed). After the k-th fail, no round is offered before 3 · 2^(k − 1) days and fresh readiness. **Abandonment:** a round left at item 4 is `abandoned`, and the next attempt is a resume; a second abandonment of it is a fail (v10: no free early abandon); a round left at item ≥ 5 with LLR < 0 is a fail; a resumed round left again is a fail; **a round left at LLR 1.2 after 5 items** is closed after 7 Ear sessions on unblocked days without a resume; **after 8 calendar days away from Ear it resumes** (0 offerable days, v11 M6), and a second abandonment is a fail. Only a round played to item 30 is truncated. **A first round uses α = 0.05; a retry uses α = 0.005 with the ¾ truncation** (fixture: a retry at q 0.5 reaching item 30 with LLR = 0.6 · ln((1 − β)/α) fails, and the same LLR passes a first round; v10 R4c). Round answers never enter readiness (m9) **Merge (v10, R5):** passed vs failed → passed, with the passed side's fields; failed vs closed → failed; a `closed` record never carries the other side's LLR; two first rounds of one area on one `localDay` on two devices → the later is a retry, **unless its outcome was already shown as a pass**; a round started inside another device's warm window → `warm`, discarded, k unchanged, **unless already shown as a pass**. **The 7-day close** counts offerable days only (fixture: 5 item-blocked days do not age it). **Merge (v11, B2):** (a) a pass shown on B that lies in A's warm window stays `passed` with its XP once; (b) a round abandoned on A and resumed on both A and B offline: only A's resume counts, B's attempt is a new round (a retry); (c) A fails on day 1 offline, B starts a first round on day 3 offline: at merge B's round is a retry if not yet shown, and stands if already shown as a pass (fixture **G8-i-c**, the accepted exception). **Two devices (R5, device-bound resume):** device A starts a round and abandons it at item 4 (record `abandoned`, `abandonCount` 1); device B, after sync, **cannot resume** A's abandoned round: it sees it as closed (k + 1, the cooldown starts), and B's next attempt is a new round, a retry. A `failed` record never merges back to `open`. A round passed on A and closed by date on B merges to `passed` |
| G8-j | **Voice (row 3):** a known repeat of a sung item (`ear-known`) changes no Ear skill; a fresh sung item at the same level changes its row-3 skills |
| G8-k | **Time (row 6), from real items:** a `k-rhythm` item's first take with no demo → `time-fresh`, writing `timing` at 0.5 on a tapping sub only; its repeat, or the same onset fingerprint in another key, → no Ear skill; **every `d-time` 1–9 item after the first of its level** (same played rhythm, other click) → no Ear skill; a `b-time` synco16 item in a new key (new rhythm) → `time-fresh`. The criterion is the onset fingerprint (§3A.1) |
| G8-l | **Reading (row 4):** a `d-notation` first-sight take is `page-sight`; a `b-posread` first-sight take writes `notes` / `rhythm-reading` at 0.5 at tiers 0–3 only; fixtures use real `d-notation` and `b-posread` catalogue item ids |

### 9.9 G9: one word per sense in every locale (`tests/levelTermsLocale.test.ts`; R2)

For each offered catalogue (`public/i18n/{de,es,fr,it,ja,ko,pt,zh}.json`) and for he (strings.ts and the inline he side):
1. **The term table holds:** `LEVEL_TERMS[loc]` has six distinct words (Level, Stage, Round, Step, Place, **Degree**), and no word contains another as a substring. **The Level word is also distinct from, and not a substring of, the locale's grade-hint word**: **`LEVEL_TERMS[loc].grade`, a seventh column** (m11): en "Grade", he "כיתה" is avoided, so he uses the board's own word, "Grade" in Latin inside `<bdi>` ("≈ ABRSM Grade 5"); de "Grade"; the other locales' word is native review. Fixtures: de Level = "Stufe" fails (it is the Degree word); zh Level = "等级" fails (contains 级, the Degree and grade word); de Stufe vs Etappe. **Each `LEVEL_TERMS` entry carries a match pattern with its inflections (R5.1)**, and every G9 check uses it, never the bare word: es `/\bnivel(?:es)?\b/i`, pt `/\bn[íi]ve(?:l|is)\b/i`, fr `/\bniveaux?\b/i`, it `/\blivell[oi]\b/i`, de `/\bLevels?\b/` (and the Degree word **`/stufe/i` as a word part**, so compounds such as "Stufentest", "Startstufe", "Bereichsstufen" count; R6), ja `/レベル/`, ko `/레벨/`, zh `/Level|等级|级别/`, he the G7 Hebrew pattern; the Stage, Round, Step and Degree words likewise carry plurals.
2. **Every catalogue value of a `LEVEL_WORDS` key** is generated from `LEVEL_TERMS` (the test regenerates it and compares).
3. **Sense purity:** a value whose en key belongs to a Stage / Round / Step key, or to an S.1 ST line, must not contain the locale's Level word. A value of a Level key or an S.1 LW line must not contain the locale's Stage, Round or Step word. **Exempt (R5):** `LEVEL_WORDS.first` ("First steps", "צעדים ראשונים", "Erste Schritte") and values of AL texts. Fixture: de `"7 levels" → "7 Stufen"` fails; `"7 Etappen"` passes. **Plural fixtures (R5.1):** pt "7 levels" → "7 níveis" and it "7 livelli" for a Stage key fail; pt "7 etapas", it "7 tappe" pass.
4. **Purge:** after the in-memory extract, no catalogue keeps a key whose en text was renamed in phase 5 (the old text is no longer extracted).
5. **he, Step and Stage pairs (R9; a classified list in v9, R4).** G9.5 does not detect a "Step class" by sense. It checks **the classified list**: every site in S.3's Step (path), Counter and Step / Stage / Tier rows, with the target word each row names (צעד for a path step, שלב for a Stage, noun-less for a counter, "סט רפרטואר" for the bass standards ladder), plus **any new string matching G7's numbered Step patterns** or the exact UI phrases `next step`, `steps of Unit`, `step one|two|three`. **"half step" / "חצי טון", "whole step", "by step" and the scale step never fire**, because they are not on the list and do not match those patterns. Procedural prose ("שלב אחר שלב", "שלב ראשון:", theoryEar.ts:576, :580, :797, :802, heads.ts:121–149, licks.ts:77, soloPiano.ts:93, soulNolaStyles.ts:118, :146) and pricing "Free tier" are AL. Fixtures: App.tsx:3818 "Next step" / "לשלב הבא" fails (→ "לצעד הבא"); bassNiche2.ts:517 "Tier 1" / "דרגה 1" fails (→ "Tune set 1" / "סט רפרטואר 1"); "a half step below" / "חצי טון מתחת" passes; Drills.tsx:2505, StageStrip.tsx:32, Workout.tsx:123, topicsProgGames.ts:211–214 as before.
6. **The Level word with no level in the en (R4).** For de, es, fr, it, ja, ko, pt and zh, a catalogue value that contains the locale's Level word (or, in de, the old "Stufe" for an en "level") while its en key contains no level word must carry a class in `tests/guards/levelWordCatalogue.ts` (App. S.4): **skill** → re-keyed to a `LEVEL_WORDS` phrase; **grade** → the grade-hint word; **degree** → the Degree word; **difficulty** → the difficulty word (D7); **loudness** → the volume word; **stage** → the Stage word; **other** → the word the en means (it "livelli" = layers). An unclassified hit fails. Fixtures: zh "你的耳朵等级" ("Your ear's degree", class degree → 级); pt "Vamos subir um nível" ("turn it up a notch", other); **pt "Níveis 2–3" (en "Grades 2–3", grade), "mais {1} níveis até Master" (en ranks, stage), "quatro níveis" (en tiers, stage)** (R5.1). **Retired words per locale (v10 m9; filled in v12, Z4):** `LEVEL_TERMS[loc].retired` holds each locale's retired metal, rank, master, rating, band, grade, almost and first-steps words, starting from AUDIT-ZOOMOUT D §3.2: **ko** 등급 (rating / grade / rank / tier), **zh** 已掌握, 大师 (master), 段位, 排名 (in the rating sense), 等级 (old Level), **fr** maîtrisé·e·s (closed), classement (rating), **de** Stufe (outside the degree sense, G9.7), Rang, Meister; **es** dominado, rango, clasificación; **pt** dominado, classificação, posto; **it** padroneggiato, grado (outside degree), classifica; **ja** 習得済み, ランク, 評価 (rating sense) (native review for every list); and a value that adds one where the en key has none is classified the same way. Fixture: fr "Tu maîtrises — un peu plus difficile maintenant." for en "You've got this — a bit harder now." (master) is flagged.
7. **Degree purity (v8, R6; scoped in v9, R2).** **Fail mode for he and de only**; report mode for es, pt, fr, it, ja, ko and zh, whose Degree words are flagged for native review (ja 度 and ko 도 are interval-number words and collide with 何度も, もう一度, 도미넌트, solfège "do" and the particle "also": 1 419 and 2 403 raw hits; zh 级 with 等级 and 级力度: 439). In fail mode, a catalogue value containing the locale's Degree word (de `/stufe/i` as a word part; he `/(?<![א-ת])(?:[ובכלשמה]){0,3}דרג(?:ה|ות|ת|תו|תה)(?![א-ת])/` (prefixes as in G7, m9: "שבדרגה", "מהדרגה", "ובהדרגה" match) with **"מדרג…" (stairs) and "בהדרגה" (gradually) on the AL by text ("הדרגתי" never matches)**, because the prefix ב + ה + דרגה cannot be told from "in the degree" by pattern alone (v10 R4a: the v9 pattern matched both) whose en twin has **no degree / scale-step word, Roman numeral (I … vii, with ° ø + and figures) or scale-degree digit (^1 … ^7, "the 4th")** must carry a class in `tests/guards/levelWordCatalogue.ts` (the S.4 classes plus **tier**, **rank** and **loudness**) and is re-translated by it. A short AL keeps the degree compounds ("Stufenfolge", "Stufenzahlen", "Tonstufe", "stufenweise") and "Dynamikstufen" (loudness steps). **Twins:** paired by object key as in §9.7 (m12); an unpaired he string (generate.ts:5505 `SW_DEG_HE`, game/content.ts:398, game/narration.ts:45, :49) is checked against the AL only. Fixtures: basics.ts:106 "יורדת במדרגות" passes (AL); rotationSheet.ts:295 'IV' / 'הדרגה הרביעית' passes (Roman numeral); topicsHarmony2.ts:427 'iv (minor four)' passes; "Stufentest" for a Level key fails; "Fünf Stufen von Stücken" (tier) fails, → Etappe; "Stufenleiter" (ladder) fails, → Etappe (m11); "stufenweise" passes; he familyKeysGuitar.ts:80 "לפי דרגות" (graded) fails; ja "4度" and ko "도미넌트" are reported, never failed; it "Un grado in ogni area" (en rank) is reported. The de census is in App. S.4b.

### 9.10 Content gates

- **Ear-MAP-1:** `EAR_TIER` basis.
- **Ear-MAP-2 (v12.5, round 11 M2):** **reports** every tier with |E(t)| < 2 as a content gap, and a **placed-only** area (§3.4's definition) as a **placed-only content gap** (a warning that blocks that area's levels, not the build); **fails** only on an `EAR_TIER` entry without `inRound`, or on a content-less tier being awarded; every topic level has one tier. Fixture `ear-map-2-improv`: today's Improvisation (T1–T3 `call-response`, two-choice; T4–T5 empty; T6–T8 two-choice) passes with a placed-only warning; the area renders "Placed: Level N · a check needs new exercises" (or "No level yet"), shows no `material-top`, and is outside N (§2.3).
- **Ear-MAP-3:** `CONCEPTS`.

### 9.11 G10: the offer gate (v12.7)

`offer-gate-registry`, `offer-gate-property`, `og-cadlib-first`, `og-path-own-evidence`, `og-flow-level`, `og-playing-source`, `og-closed-review`, `og-hub-source-family`, `og-strengthen-gated`, `og-edge-class`, `og-taste-labelled`, `og-cards-assert`, `og-level2-never-t8`, `og-interim-floors`, `offer-gate-family-coverage`, `offer-gate-graph-parity`, `offer-gate-tiers-complete`, `offer-gate-exceptions`, `og-layout-reads-graph` and G1-p are defined in **§15.6** (canonical there), each with the phase in which it enters fail mode (v12.8).

---

## 10. Migration

### 10.1 Local (no users, no notices)

1. **Instruments.**
   - Stage A records from `passLog` (SM M1–M4); `shownHW` is seeded with the Stage A rank; `provisional` = true for the warm basis (expanded row only).
   - At the epoch, `stageAFrozen` and `shownAtEpoch` are written (§2.2). Shown = max(`shownHW`, `stageAFrozen`, Stage B).
   - **`settings.drillStart` moves to the starts rows `ax:<inst>:starts:4:<k>`** as the families' base (max across devices), and every reader reads `drillStartOf(p)` (SPEC-LEVEL-TEST §5.2, §12 step 1); the settings-blob path and `drillStartPending` are dropped, and `mergeCloudSettings` gains only the `courseStart.*.retestOfferAt` max merger (§5.3). The `placedTier` seed is a prior with `into`, from starts > 1 of families with a rung of their own (§12 step 2). The `ax:all:marks:8:<k>` and `ax:all:ticked:8:<k>` rows (FNV-1a shard hash) are seeded at the build's first start (§12 step 3). HEAD's derived "✓ by test" ladder steps show as Placed.
   - A correction lowers `placedTier` only (N1L with `base`, or a lower re-test from ≥ 2 measured steps; a prior from any number). A Stage B rise below the shown level is not a level-up.
2. **Ear (R6).**
   - **The legacy proxy into the `EarTrial` store (v11, B1):** a legacy rating event becomes an `EarTrial` only when its skill and difficulty map to exactly one `EAR_TIER` topic level with a known k (the `ex` and `k` fields); its `aided`, `twoChoice` and `roundAnswer` flags are false, `cold` is §3.2's contrast rule (the first 5 per exercise per 8 hours), refolded without the removed Ear tags and the moved steps' events. Every other legacy event is dropped from readiness (it stays in the Elo base).
   - `earReadiness()` runs over it. **A ready area shows "Level N ready · a short check is next". No level is granted.**
   - The old Ear placement becomes a **`migrated` prior** per SPEC-PLACEMENT §9.6 (from the `set` events when the row has left `history`; `timing` skipped). Placement rows gain `low` and `asked`; marks come only from passed items and lower only from ≥ 2 answers (§9.5).
3. **Course:** computed. `courseHW` is seeded with `N_last` = the current N.
4. **Silence:** no level-ups, XP or posts at the first derivation.
5. **Dropped:** `Progress.ranks`, `peaks.overall`, promotion paid-bonus keys, `Snapshot.level`. The snapshot `almost` alias stays.

**`PROGRESS_FIELD_CLASS`** is defined in SPEC-TEACHER-VIEW §4.2 (v32.4). PM's additions fall under its existing classes: `ratingEvents` (now with `ch` and `test`) keeps its class; `ItemState.test` and **the `ax:<course>:*` rows**, which travel in `toneturn_drill_items` (SM §4.8), are drill items, class `merge` (round 6 checked this). They must sync, because SPEC-BADGES L01–L06 read the store and the LevelUp log (SPEC-BADGES A-PM-9). PM adds no other field. **Level-test fields:** `testsAt`, `lastTestXpAt`, `earPlaced`, `quickPassed`, `pquickCount` and `ownAnswered` are class `rebuilt` (derived from rows; TV amendment A-LT-TV-2). `everTicked`, the mark days and the start outcomes are not field classes: they are read from `ax:` rows (`ax:all:ticked:8:<k>`, `ax:all:marks:8:<k>`, `ax:<inst>:starts:4:<k>`; SM §4.8).

### 10.2 Server

New migration **`20261231000000_toneturn_progress_model.sql`** (v12, decision 5: `20261220000000` is taken by the live `toneturn_lesson_id_prefixes`, and SPEC-SOCIAL v2.1 renumbers every planned migration from `20261231000000`). **The order is SOCIAL §6's** (PM main, SOCIAL S0, TV phase 0, SOCIAL S1, BADGES, SOCIAL S3, then PM phase 7 **last**, per SOCIAL order); if SOCIAL's final table assigns PM main another version, SOCIAL's number wins. **Social bodies are SOCIAL's:** `toneturn_league()`, `toneturn_friends()`, `toneturn_room_state()`, the feed and `toneturn_practised_on` are written by SOCIAL S1 / S3; PM's steps below touch them only where SOCIAL says PM may apply a change first.

**Baseline (live, rounds 1–3):**
- 3 profiles; 1 with `course_levels`; 2 with a rating;
- 2 league rows;
- 2 `rank` and 4 `level` activity rows, all 4 non-integer;
- the constraint is `toneturn_profiles_course_levels_shape` (`jsonb_typeof = 'object' and pg_column_size(course_levels) <= 512`).

| Step | SQL intent |
|---|---|
| 1 | Census; it must match the baseline |
| 2 | `toneturn_clean_course_levels(p)` v2 (`{course: {l?, u?, a: {axis: AreaRec}}}`). Courses: ear, voice, keys, guitar, bass, **drums** (`jazz` and `exam` dropped). Voice ≤ 7; axis `^[a-z]{2,16}$`, ≤ 12 per course; `i` 0..0.95, `p` 0..8, `v` 1, `u` an ISO date. **The cleaner trims to fit:** if `pg_column_size` of its output exceeds 12 288, it drops `u` older than 14 days, then any `p` ≤ `l`, then areas without `l`, then `i`, until it fits. So its output is always under the constraint. **`alter table toneturn_profiles drop constraint toneturn_profiles_course_levels_shape; add constraint … check (jsonb_typeof(course_levels) = 'object' and pg_column_size(course_levels) <= 16384)`** |
| 2b | **The profile save cannot fail on `course_levels`, and a birth year can only stay or get younger** (v12.5, round 11 M1; SOCIAL A-SOC-PM-3). `toneturn_set_profile` (live 20261127:33–65) is rewritten as the SQL below: country, icon, colour, photo, privacy and birth year in its main UPDATE, where **`birth_year` is accepted only when the stored year is null or the new one is later (younger)**; an out-of-range `p_birth_year` (outside 1900 … the current year, the bound of `toneturn_admin_set_birth_year`) is **ignored before the main UPDATE** (v12.6, round 12 m4), so it can never fail the save; `course_levels` in a **separate** UPDATE inside `begin … exception when data_exception or check_violation then null; end` (all of class 22, which includes 22023, 22P02, 22003, 22007 and 22008), so a bad payload keeps the old `course_levels` and the rest of the profile still saves. The nickname block is the live one, unchanged |
| 3 | `update toneturn_profiles set course_levels = '{}' where exists (select 1 from jsonb_each(course_levels) e where jsonb_typeof(e.value) = 'string')` (expected: 1 row). A jsonb predicate, so the `AreaRec` key `"p"` is never hit (m4) |
| 4 | **Left to SOCIAL S1** (round 10 m2): `toneturn_league()`'s final body, including the new-player branch `t := 1` with no read of `p.rating`, is SOCIAL §3.2's, built from the **live 20261230000000 body** (names, unknown age = young, the profile join). PM's migration does not redefine it, so the live privacy fix is never reverted |
| 5 | `toneturn_daily_peers(p_day date, p_band text)` replaces the one-argument function (20261118:213–229), which is dropped (m12): **peers = the caller's `p_band` on the same day** (the `toneturn_daily_results.band` column). The ±100 rating window is removed. The client passes its band: `dailyPeers(day, band)` (cloud/compete.ts:129–132), with the band from `bandOfTier` as today (Tournament.tsx:55). `toneturn_daily_results` holds 0 rows, so there is no data risk |
| 6 | `delete from toneturn_activity where kind = 'rank' or (kind = 'level' and (payload->>'level') !~ '^[0-8]$')` (expected: 2 + 4) |
| 6b | **The activity CHECK** (20261203120000_toneturn_phrase_feed.sql:9–11) is rewritten **under the same constraint name, `toneturn_activity_kind_check`** (SOCIAL A-SOC-PM-2; no separately named activity constraint): `'rank'` is dropped and `kind <> 'level' or payload->>'level' ~ '^[0-8]$'` is added (decision 5), so an old client can write no new `rank` row. SOCIAL S1 drops and recreates that constraint with the final kind list and `toneturn_activity_payload_shape` |
| 7 | **Removed from PM (SOCIAL §9.1):** the rating nulls in `toneturn_friends` and `toneturn_room_state` are SOCIAL S1 / S3's; `toneturn_my_classes` is TV phase 0's |
| 8 | Phase 7, separate migration, **last in SOCIAL's order** (after SOCIAL S3): drop `toneturn_profiles.rating`, `rating_provisional`, `rating_peak`, `rating_at` and **`toneturn_report_rating`** (20261115:12; cloud/social.ts:185) |

**Step 2b, normative SQL** (passes SOCIAL's `social-profile-columns`):

```sql
create or replace function public.toneturn_set_profile(
  p_nickname text default null, p_country text default null, p_icon text default null, p_color text default null,
  p_photo boolean default null, p_privacy jsonb default null, p_birth_year int default null,
  p_course_levels jsonb default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  cur record;
  yr int := p_birth_year;
begin
  if me is null then raise exception 'not signed in'; end if;
  -- round 12 m4: an out-of-range year is ignored, so it never fails the rest of the save
  if yr is not null and (yr < 1900 or yr > extract(year from now())::int) then yr := null; end if;
  select nickname, nickname_changed_at into cur from public.toneturn_profiles where id = me;
  if p_nickname is not null and p_nickname is distinct from cur.nickname then
    if cur.nickname is not null and cur.nickname_changed_at > now() - interval '30 days' then
      raise exception 'nickname: once per 30 days';
    end if;
    if exists (select 1 from public.toneturn_profiles where lower(nickname) = lower(p_nickname) and id <> me) then
      raise exception 'nickname: taken';
    end if;
    update public.toneturn_profiles set nickname = p_nickname, display_name = p_nickname,
      nickname_changed_at = case when cur.nickname is null then null else now() end where id = me;
  end if;
  update public.toneturn_profiles set
    country = coalesce(nullif(p_country, ''), country),
    avatar_icon = coalesce(p_icon, avatar_icon),
    avatar_color = coalesce(p_color, avatar_color),
    avatar_photo = coalesce(p_photo, avatar_photo) and not public.toneturn_is_young(me),
    privacy = coalesce(p_privacy, privacy),
    -- A-SOC-PM-3: set once, or younger only; a null p_birth_year keeps the stored year
    birth_year = case when birth_year is null or yr > birth_year
                      then coalesce(yr, birth_year) else birth_year end
  where id = me;
  if p_country = '' then update public.toneturn_profiles set country = null where id = me; end if;
  if p_course_levels is not null then
    begin
      update public.toneturn_profiles
        set course_levels = public.toneturn_clean_course_levels(p_course_levels)
      where id = me;
    exception when data_exception or check_violation then
      null;  -- keep the old course_levels; the rest of the profile is saved
    end;
  end if;
end $$;
revoke execute on function public.toneturn_set_profile(text, text, text, text, boolean, jsonb, int, jsonb) from public, anon;
grant execute on function public.toneturn_set_profile(text, text, text, text, boolean, jsonb, int, jsonb) to authenticated;
```

**Dry run.**
1. Steps 1–6b in `begin; … rollback;`.
2. Check:
   - the census;
   - a v2 round-trip (`'{"keys":{"l":2,"a":{"technique":{"l":3,"i":0.42,"p":4}}}}'` keeps its shape, including `"p"`);
   - `'{"keys":"mf"}'` → `{}`;
   - league tier 1 for a fresh user;
   - the 6 activity rows;
   - `toneturn_daily_peers(day, 'mid')` returns same-band peers, and the one-argument overload is gone;
   - **the worst payload the cleaner allows** (6 courses × 12 areas, every field) is accepted and its stored size is ≤ 12 288;
   - a deliberately oversized payload (20 areas per course) is trimmed, not rejected;
   - a `toneturn_set_profile` call whose `course_levels` raises inside the cleaner still saves the country and the icon (step 2b);
   - **birth year (A-SOC-PM-3):** `set_profile(p_birth_year => 1990)` on a 2015 player keeps 2015; 2015 → 2016 is accepted; on a null year it stores 1990; a call without `p_birth_year` keeps the stored year; **`p_birth_year => 20150` is ignored and the icon still saves** (v12.6);
   - **class 22 (v12.6):** a payload with `"u": "2026-13-45"` (and one with `"i": "x"`) keeps the old `course_levels` and still saves the icon;
   - after step 6b, `pg_constraint` holds `toneturn_activity_kind_check` (with the `level` clause and no `'rank'`) and no other CHECK on `toneturn_activity.kind`.
3. Then apply.

### 10.3 Readers

| Reader | Check |
|---|---|
| Friends | SOCIAL §3.1 (v2 `.l` / `.a`; old rows show the update note) |
| Compare | `.a` |
| Teacher (TV v32.4) | `.l` (phases 0–1); `axes` = `AreaRec` keyed `<course>:<axis>`; `barHW` max on `i`. TV v32.4's class list (`toneturn_my_classes`, a projection of `.l` and `.u` per course plus `{l, i}` for the top two areas, ≤ 512 B a student, TV:223, :1096) reads `course_levels` v2, whose shape TV v32.3 writes as `{l?, u?, a}` |
| Leagues | SOCIAL §3.2 (tier 1 for new players) |
| Daily board | same `band`, same day |
| Feed | SOCIAL §3.4 (numeric `level` only, no `area`) |
| Privacy | SOCIAL §2.1 ("Share my stats", enforced on the server; default `'activity'` for 13+, `'levels'` for young players or an unknown birth year). **Teacher: always** the effort line and `course_levels` (TV A-PM-TV-1) |

---

## 11. Build phases (reordered; R2)

`npx tsc -b` before every commit. Spec-only review rounds before phases E and B.

| Phase | Content | Size | Tests |
|---|---|---|---|
| 0 | `levelLabel.ts` / `LEVEL_WORDS`, `LevelMark`, `LevelName`, `StageName`, `axisLabel` / `AxisName`, `ui/labels.ts`; guards G1–G8 in report mode with fixtures; **the committed baseline** (`docs/research/progress-model-baseline.md`); extract and translate | M | fixtures; label units |
| **E0** | **AF B.4 freshness** (`played`, `time-fresh`, key-relative fingerprints, `channelSeen` as first exposure per fingerprint, sharded per family; **no seed high-water until SM C6**; `defaultChannel`, the demo rule, the counts, the `channelLabel` texts); **`READ_FAMILIES` + `d-notation` / `d-indep` staff**; **`RatingEvent.ch`** with `drillEvents(…, ch)` at its 3 call sites **and the Vocal.tsx:1144–1150 event builders**; `subEvidence`, `earTagsOf`; **the test path as TV §4.2 and SPEC-BADGES §10 A-PM-3 specify it (built here, specified there), plus PM's §3A.8 additions**. Bug fixes, shipped first. Order: TV phase 0 and PM phase 0 → E0 → SPEC-BADGES B0 | M | G8-a, b, c, h, j, k, l; AF tests (`dose.test.ts`); **SPEC-BADGES B6 (a)–(e), B12, B13, B14**; the TV §4.2 and SPEC-BADGES §10 fixtures (TV v32.3 and BADGES v13.8 names) |
| 1 | progressModel over SM Stage A (`shownHW`, majority + `courseHW` evidence and `N_last`, `levelUps`, `AreaRec`) | M | G5 |
| **E** | **Ear levels:** the `EAR_TIER` audit, readiness, SPRT round, grouping, carry-over, `knows`, first Ear open, seeded level test, `inCourse` fix, the geography steps, `CONCEPTS`, the §3A.7 checklist | L | Ear-MAP-1/2/3, G8-d…g, i; harness gates (§3.3) |
| 2 | Progress screens, SkillMap, Over time (Ear levels from E), CourseLevels, Profile; deletions (sectionRank, rating cards, EarChord, Ear Index, XP level, `Snapshot.level`) | L | G1-d sentinel, G1-l, G3, G6; **Ear with no level source still renders**; a 320 × 720 shot |
| 3 | Momentum, league, the moment, SessionEnd, Recap, feed | M | moment and XP tests |
| 4 | Path ladder, `stepLadder`, the 3-star cap, pathMastery (§5.2), the seal (§5.3) | M | G1-g; the 12-key strengthen test (a technique step stays queued until `keys12`); stale re-queue |
| 5 | Stage / Round / difficulty words (Appendix S.1, 197 ST lines; S.3; the §8.9 game lines); `GameStageKey` (95 files); `data-touch` / `data-notation`; `.dyn` → `.stage`; `almost` → `near`; "Getting started"; grade titles; **merged with SPEC-BADGES B3 + B4 (A-PM-2), which land the catalogue and remove the rank badges in the same merge** | L | G2, G4, G7 in fail mode; save, board and band round-trips |
| 6 | Server migration (dry run, then apply); Friends, Compare, Online, Tournament, Classes | M | `course_levels` v2 round-trip |
| B | SM Stage B with A-SM-5 / A-SM-7 | M | R7 test |
| 7 | All guards fail; drop the rating columns and RPC; the UI audit | S | all |
| **OG** (v12.7, v12.8) | **The one offer gate**, phases OG-0, OG-1, OG-2a, OG-2b, OG-3 (§15.5). OG-0, OG-1 and OG-2a (the interim on every legacy floor) do not wait for any phase above; OG-2b's area ceilings follow phase 1 (instruments, voice) and phase E (Ear), area by area | M | §15.6 |

If phase E slips, phases 2–6 ship with the §3.6 interim. The phase-2 test covers it.

---

## 12. UI audit

**Who.** Two independent agents per round. They read this spec and the prototype only, and screenshot the running app (`scripts/shots.mjs`, `scripts/ui-sweep.mjs`).

**Matrix.** The §9.3 render-set screens, plus Ear first open, the seeded round, the round itself and the Ear interim, × he and en × 320, 390 and 1280 × light and dark. Plus de and ja at 390 light.

| # | Check |
|---|---|
| U1 | One scale: First steps / Level N (+ hint). No Elo, T-number or catalogue percentage |
| U2 | No retired word or mark (G2): no pp–ff outside Touch and notation, no Grade, no metal, no Mastered, no rank |
| U3 | No full bar below the top; bars ≤ 92 % |
| U4 | Word meanings, **checked in he, en, de and ja** (D8): Level = skill; Stage = material; Round = inside a run (he סיבוב, never סבב); **Step = a path-unit step** ("Unit 3 · step 4"); session counters have no noun; Place = league; near = status; Almost = verdict; current form only on detail |
| U5 | Area names: English v7 names in `<bdi>` (he / en / de), ja local + English, no Hebrew area name; wrapped labels as classified |
| U6 | The course level matches the majority rule; "N of M areas" is right |
| U7 | Effort apart; the friend effort line only when the server sends it (SOCIAL §2.1) |
| U8 | No discouraging zeros (also a guard now: G3-z) |
| U9 | `scripts/contrast.mjs` and `scripts/yellow.mjs` pass |
| U10 | Mature design: no emoji or confetti (Streak included, §6.26); the moment ≤ 1.2 s |
| U11 | Take screen and moment fit 320 × 720 |
| U12 | Matches its slide |
| U13 | The badge shelf and unlock card are present and populated (SPEC-BADGES) |
| U14 | Ear first open offers "Level N ready" only with carry-over, and never shows a level before a round |
| U15 | No level word except the skill level, in he, en, de and ja: "level" / "רמה" / **de "Level"** / "レベル" (including lesson text on the screens shot). In de, **"Stufe" appears only as the scale degree** |
| U16 | The Ear interim (§3.6) and the Ear hint hidden before the reliability gate |
| U17 | A technique step stays in the strengthen block until all 12 keys are closed |

**Pass.**
- Both agents report zero U1–U5, U13–U17 findings and zero U3 / U8 / U9 findings on every cell.
- At most 3 minor U10–U12 notes.
- Any U1–U5 finding gets a guard fixture before the next round.
- Rounds repeat until one passes.

---

## 13. Amendment blocks

**A-SM (SPEC-SKILL-MAP v7)**
- **A-SM-1 (§2.6; R2-S6, R3-S4):** Ear axes are ranked by §3 (round only). The Elo band words and the "current form, not a grade" caption are retired.
- **A-SM-2 (§4.5, §8.1, §8.3, §2.1):** row text uses `levelLabel` ("Level 3 · ≈ ABRSM 4", "placed: Level 3"…). Bars are drawn ≤ 92 %. The Sight-reading he definition reads "בשלבים העליונים". **SM's own "בדרגה הזאת" strings (SM:513, :754, :762, :763) read "ברמה הזאת"** (דרגה is the degree word; m6).
- **A-SM-8 (m6):** SM Q11 (an Ear rank needs a linking study; SM:885, :1057) is retired: the Ear level comes from §3's rounds, and the Ear hint is a content claim (A-EI-3). SM-ZERO-2's "placed: T…" (SM:829) reads "Placed: Level N" (`placedLabel`).
- **A-SM-9 (v8, R4): one novelty rule.** SM v7 §R3 "fresh" (SPEC-SKILL-MAP:613–618) defines the shape key as `patternIdOf` plus a seed, with a per-(family, level) `channelSeedHW` (§4.8), C6's shared `spec.seed` and `channelLog.shape`. It is replaced by this spec's §3A.1: (a) and (b) read "**first exposure of the §3A.1 key-relative fingerprint in `channelSeen`**"; `channelSeedHW` and `spec.seed` wait for C6 and are not used for freshness; `channelLog.shape` stores the fingerprint. SM's channel axes (an instrument's By ear and Sight-reading passes, "the reading-and-transfer pass test per tier over fresh attempts", SM:618) use the same rule, so one take is fresh or not for Ear and the instrument alike. SM's next version copies this.
- **A-SM-10 (v11, B1, M7): two new `ax:` rows.** SM §4.8's row table gains `ax:ear:log:trial:<area>:<t>` (the `EarTrial` store, §3.2a: union by id, sorted by `ts`, sharded at 24 KB, retention = since the last round + 400) and `ax:ear:log:round:<area>` (§3.3: one shard per area, finals older than 365 days compacted to `{k, lastFailAt, lastPassAt}`), each with its own `mergeAxisRow` branch, never trimmed below those rules.
- **A-SM-11 (v12.5, round 11 m7): `ax:<course>:log:level`.** SM §4.8's row table gains the `LevelUp` log (§2.8): union by id, earliest `at` wins, never trimmed (outside the newest-200 cap of the other logs).
- **A-SM-12 (v12.6, round 12 m1): `placed-only`.** An area with `status = 'placed-only'` (§3.4) is excluded from SM's "Next to work on" (SM:740) and from the radar's solid polygon, as `material-top` is.
- **A-SM-3 (§1):** one `axisLabel()`, rendered only by `AxisName` (`translate="no"`); no he name field; D10 on every screen in §2.7.
- **A-SM-4 (§4.4):** `areaLevels()` wraps `axisRanks()`; Ear `form-only` is retired.
- **A-SM-5 (§3.8 M5d):** shown = max(`shownHW`, `stageAFrozen`, Stage B). A correction lowers only `placedTier`.
- **A-SM-6 (§9):** SM-EAR-1…4 are replaced by Ear-MAP-1/2/3, G8 and §3.
- **A-SM-7 (§4.7):** the Stage A "provisional" mark is in the expanded row only. `stageAPoint` is frozen at the epoch (`stageAFrozen`, merge max). Level-ups follow `shownHW`.

**A-H2 (SPEC-HOLISTIC-2 v20)**
- **A-H2-1 (§1.10):** course DYN and "friend level = DYN" are retired; the majority rule replaces them.
- **A-H2-2:** T-scale names leave the UI ("Level N" + hint); "placed: T5" → "Placed: Level 5".
- **A-H2-3 (§1.13):** no Elo on the item page; the practice form is a ♩ trend.
- **A-H2-5 (§1.5):** readers use `areaLevels` / `courseLevelOf`; the Momentum rating term is removed.
- **A-H2-6 (§1.15):** migration per §10.1.
- **A-H2-7 (§1.6):** the Ear variant of the reading-and-transfer test is **this spec's §3.2, conditions 1–4, and §3.2a, by reference** (H2 cites it and does not restate it). In short (v11): readiness over **every** round-eligible exercise (topic level) at the tier, each usable at n_e ≥ 6 on ≥ 2 days; the **plain mean over all of E(t)**; written dictation (`inRound: false`), two-choice, aided and round answers excluded; `n_eff = min(Σ n_e / deff, |E|² / Σ (1 / K_e))`; ready at P(q ≥ 0.70) ≥ 0.9 for a tier with ≤ 4 eligible exercises and ≥ 0.8 for ≥ 5; trials only from the `EarTrial` store; the growing cooldown; stricter retries (§3.3).
- **A-H2-8 (m5):** H2:488 ("SPEC-EAR-INTELLIGENCE governs the Ear level itself") reads "SPEC-PROGRESS-MODEL §3 governs the Ear level". H2:489's "weighted by trial difficulty" stays: row 2's "full weight" means no carry-over discount, and H2's difficulty weighting applies on top.

**A-H2-4 (rewritten, R8).** The changes to H2 §1.14:
- **Struck:** "Other drill and lick events never write Ear course skills" and the first guard test ("a non-`*-ear` drill take changes no Ear course skill …").
- **Replaced by:** drill events write Ear course skills **only** through this spec's §3A.2 rows 2, 3, 4 and 6, and only on novel `ear-fresh` / `page-sight` takes:

  | Row | Families | Skills written | Weight / limits |
  |---|---|---|---|
  | 2 | `k-ear`, `g-ear`, `b-ear`, `d-ear` and the `*-phrase` families | their sub tags' Melody / Harmony / Rhythm skills | full weight (no carry-over discount; H2's difficulty weighting kept, A-H2-8) |
  | 3 | sung voice families | Melody, and sight for Sight-reading | full weight |
  | 4 | `READ_FAMILIES` (`k-read`, `g-reading`, `b-read`, `b-posread`, `b-up-read`, `d-read`) + `d-notation`, `d-indep` staff | `notes` and `rhythm-reading` | 0.5, tiers 0–3, `page-sight` only |
  | 6 | time items whose onset fingerprint is new (`k-rhythm`, key-seeded `b-time` levels) | `timing` on tapping subs | 0.5, `time-fresh` (first exposure) only |

- **So the whitelist is widened in families** (rows 3, 4, 6 and `*-phrase` are new) **and tightened in takes** (fresh and novel only, never `-known` or `played`).
- All other second tags go to `instrument/*`.
- **H2 §1.14's second guard** ("a `k-ear` take does change the Ear course skills") is qualified to "**a fresh, novel** `k-ear` take changes the Ear course skills; a `-known` or `played` one does not" (m11). The same qualification goes into H2's traceability rows **18.5-a and 18.5-b**.
- **H2 §1.14's third guard** ("theory and exam-prep evidence still moves the Ear level", H2:496) is **qualified** to "theory and exam-prep evidence counts toward Ear **readiness** (§3.2); the Ear level moves only through a promotion round (§3.1)".
- **H2 §1.14's "head-based sight-singing … never the Ear course skills"** (H2:492) **stands**: a head is a known tune, so its sung take is never fresh. §3A.2 row 3 credits only **generated** sung melodies and fixed melodies that are not heads, on first exposure (m8).
- The guards are this spec's G8-a, G8-h and G8-j…l. `EAR_COURSE_SKILLS` = 21 skills.

**A-DA (SPEC-DAILY-ALLOCATION v16.5, `d381fe0a`)**
- `lag(a)` reads `areaLevels()` **over the §2.3 counted set only**.
- `lag` = 0 until an area's first measured take (m13).
- Voice and Ear get lag.
- "rank" in DA = the area level.
- The focus chips use `AxisName`.
- **The DA Ear round block (v10).** DA v15 makes **PM §3.3 the sole owner of every promotion-round rule** (DA:72) and keeps only the minutes: a first round planned at 3 minutes, a retry at 4.5 (a 5-minute block), each run to its decision and never cut by the budget; overrun from or to the session's last segment within its floor and cap, the rest time past T; declined rounds re-offered with minutes from the segments, never from the review. Every rule (cold, item floor, clocks, waits, carried checks, abandonment, retries) lives in §3.3; DA restates none of them.

**A-TV (SPEC-TEACHER-VIEW v32.4, `d381fe0a`).** A-TV-1 is extended (m12, m10), and TV has absorbed it:
- `axes` = `AreaRec`, keyed `<course>:<axis>`, replacing `area[<course>:<section>]` for levels;
- `axes.level` → `l`, `into` → `i`, `barHW` = the max of `i` per (area, level);
- the "closed / almost" area-unit counts (TV:540) read `near` through the snapshot alias;
- TV's reference "PM §10.2 step 4" now points at **step 3**;
- the snapshot `level` field is removed (TV minor 7);
- "Moved up" reads `AreaRec.u`;
- TeacherLoop uses Stage words;
- **TV's A-PM-TV-1 (since v8) is adopted here:** the teacher always sees the effort line and `course_levels`, whatever `shareStats` says (owner-decided). PM §4.4 and §10.3 say so;
- **closed in TV (v16–v32.3):** the `course_levels` shape is `{l?, u?, a}` and the Ear hint row requires both an [S] basis and the reliability gate through `levelHint()`. **TV §4.2 is canonical for the shared data layer** (§3A.8), and PM cites it rather than copying it.

**A-PR (SPEC-PATH-ROLE / A+).** This spec removes `rankHold`, stars 4–5, the 5★ seal and the `'mastered'` state, and places units in level sections (§5). The A+ build (concept line, frozen-unit rebuild) stays with A+.

**A-EI (SPEC-EAR-INTELLIGENCE v2)**
- **A-EI-1:** §4.5's round is this spec's §3.3 SPRT: **about 3 minutes, at most about 6**, instead of EI's "2–3", because a reliable decision needs about 16–20 items (p90 = 30). E3 tunes §3.2–3.3.
- **A-EI-2:** owner decision 1 and §4.8 assumed five stars. P6 (later, owner) retires stars 4–5. The substance is kept: speed is never required (`secured` has no speed term), and achieved difficulty is now the Level. No new owner OK is needed.
- **A-EI-3:** the Ear hint shows only with an [S] syllabus basis for the tier **and** after §4.6's reliability gate (test-retest r ≥ 0.8). It is a content claim, never an exam-equivalence claim, so decision 2's linking study is not needed for it (m18). §4.5's "round when the range is too wide" is §3.3's refresh round.
- **A-EI-4:** §6's shared skill graph and the coach's ear question stay. Instrument evidence reaches Ear only through §3A.

**A-EO.** §3A specifies model A. The §5 table is normative. **P14's routing is corrected per §3A.5** (bass content linked to `bass-shapes`; bowed-string content hidden).

**A-BADGES (SPEC-BADGES v13.8, `579106f3`).** That spec governs badges, within §6.12's constraints. **Stage = game tier index + 1** (pp = index 0 = Stage 1). Its §10 amendments to this spec: A-PM-1, 2 and 4–8 are short PM-specific edits, kept below as SPEC-BADGES words them (with "SPEC-BADGES §6.2 / §1.1" for its bare section references, round 5 m6). **A-PM-3 and A-PM-9 are not copied (v8 decision): §3A.8 points to them and to TV §4.2.**

- **A-PM-1 (§6.12, checked against v3 and v4).**
  - Point 4's rename table and the `BadgeTone` (tone1…top) row are moot: the generated families retire, and SPEC-BADGES shows tiers as pips with no tone.
  - "The badge system stays" is implemented by SPEC-BADGES (`BadgeShelf`, `UnlockHost`, share). The files badges.ts, gameBadges.ts and achievements.ts are replaced.
- **A-PM-2 (§11 phase 5).** The badge part of phase 5 is SPEC-BADGES B3 + B4; phase 5 merges with them.
- **A-PM-3 (Level tests are not practice) and A-PM-9 (sync of the fields badges read):** see SPEC-BADGES §10 and SPEC-TEACHER-VIEW §4.2; PM's own additions are §3A.8.
- **A-PM-4 (§2.5).** `LEVEL_WORDS` gains `levelsFamily` ("Levels" / "רמות"). `allAreas` is already in PM v4 ("Every area at Level {n}"), and so is `first` ("First steps").
- **A-PM-5 (§9.3).** "The badge shelf" in the render set = `BadgeShelf`, `BadgeCard` and the records strip.
- **A-PM-6 (§6.12 ids).** Badge ids are SPEC-BADGES's: `L01:<course>:<area>` (First steps), `L02:<course>:<area>:<n>`, `L03:<course>:<n>`. They replace the placeholder `level:<course>:<area>:<n>` / `courselevel:<course>:<n>`.
- **A-PM-7 (D5 / §6.12 point 3).** "First skill" badge = SPEC-BADGES L01 "First steps", hidden. It gets a badge card when it is the session's chosen card, or a name in that card's "Also" line (SPEC-BADGES §6.2); otherwise the PM §6.9 SessionEnd line carries it.
- **A-PM-8 (§8.1 rankBadges row).** PM's deletion of `techniqueOf` stands. SPEC-BADGES does not use it: its item views parse `ItemState` themselves (SPEC-BADGES §1.1). `repertoireOf` (rankBadges.ts:16) moves to repertoire.ts before rankBadges.ts is deleted; SPEC-BADGES F13 / R01 / R02 read it there.


**A-I18N (i18n/GLOSSARY.md and SPEC-I18N; v12).** GLOSSARY.md:87 "level (rank) | … | Stufe | … | 等级" is replaced by D8's table (one row per sense: Level, Stage, Round, Step, Place, Degree, Grade, with de "Level", zh "Level"); the glossary is in G9's scan, and SPEC-I18N :53, :59 point to PM D8 instead of binding translators to the old row.

**A-STATS (SPEC-STATS; v12).** Superseded except the time-frame picker (§1's picker, S2, S3, S5, S6, S9, S11, S12, S17, S19, S22). Retired: §1's table, §2 (best in frame / best ever, ▲▼ level change), §3 (Map · Stats · Insights · History · Awards as specified), §4 (`bySkillR`, `peaks`), §5 (metal tiers, band levels), §6, S1, S4, S8, S10, S13–S16, S18, S20, S21, §9. Replaced by PM §6.1–§6.3, §6.19–§6.21 and SPEC-BADGES §4.

**A-PC (SPEC-PROGRESS-CHARTS; v12).** §1 (snapshot `tempo` and `level` semantics) → PM §6.3 (exercises at target tempo, Levels over time); §2 (the player's charts) → PM §6.3, §6.19; §5 (weekly feedback sentence) → PM §6.22; §7 (PlaceSpark: closed / minutes) → PM §8.13 (no zeros; closed only when ≥ 1). The teacher chart kit (§4) and privacy (§6) stand (TV).

**A-TODAY (SPEC-TODAY; v12).** Historical. §2 (what Today shows) and §3:34 ("area tiles, rank + bar") are replaced by PM §6.7 and §6.22; :31's player strip XP level is retired (PM §4).

**A-PATH (SPEC-PATH; v12).** Superseded: P13's band sections (:237), D5's "% known" banners (:255), "Mastered ★" (:139, :175), D2's Elo-domain area ranking (:252), the rating frontier (:84, :108) → PM §5 (level sections, P7 bar, closing rules) and DA §3.6.

**A-PR (SPEC-PATH-ROLE; extended v12).** In addition to v11's A-PR: §2, §4 and §8 (stars 4–5, 5★ mastered, the gold ring, silver refresh, "checkpoint raises the rank", :24 "never full below Master") are superseded by PM §5.1–§5.3; §1 stands.

**A-PS (SPEC-PRACTICE-SESSION §11; v12).** §11.1 :234 "Level: rating, rank, course dynamics" → the area level; §11.4 :292 "rating gained, a rank promotion" and :304 "+100 rank promotion" → `levelUpBonus` and effort-word Momentum (PM §4, owner M5); §11.5 :316 weak area "from the area ratings" → DA `lag`. Stretch bands and caps (§11.3) stand.

**A-CS (SPEC-COURSE-START; v12).** :156 "`special:first:<course>` … bronze" → SPEC-BADGES F01 (no metals); :59 "the ear level is reused (ratings are shared)" → PM §3A.4 (seeded rounds, never copied).

**A-COACH (SPEC-COACH-2 §3.1–3.2, SPEC-KEY-SESSION-2 §4.1–4.2; v12).** The self-report start follows SPEC-LEVEL-TEST §3.1 (only "well" moves the start, to T2); the probe is a warm-up that picks the starting exercise and never marks a stage passed (PM §2.2, owner M4).

**A-AI (SPEC-AI.he; v12).** :51 (per-skill rating and its 7-day change), :244 (Ear Index) and :285, :294 (hinted = "כמעט" for promotion) → PM §6.28 and §3.2 R-hint.

**A-DA (v12 additions, for DA to adopt; listed in the open relays):**
- **M6:** a game block in an Ear session fills **balance minutes only** and never serves readiness or the axis "fed" count; on such a day the planner still adds **at least one short non-game Ear item**;
- **M9:** leave-out applies to **modes and hardware only** (no mic, no singing); a whole area is never left out; it uses pace or focus;
- **game steps:** DA §3.6's game-step status is replaced by PM §5.1 ("introduced", never closed);
- **SkillMap's "Recommended next"** reads DA's `lag` choice.

**The offer gate (v12.7).** A-DA-OG, A-TV-OG, A-LT-OG (with PL), A-BADGES-OG, A-SM-13 and A-H2-9 are in **§15.7**: every selection those specs make passes `canOffer` (§15.2).

**A-SOCIAL (SPEC-SOCIAL v2.6; v12, v12.5).** SOCIAL §9.1 is applied. **§9.1a (v12.5, round 11 M1):** A-SOC-PM-1 (step 4 is left to SOCIAL S1, so PM never redefines `toneturn_league()`: satisfied), **A-SOC-PM-2** (step 6b writes `toneturn_activity_kind_check`) and **A-SOC-PM-3** (step 2b's younger-only `birth_year`, full SQL in §10.2); §9.1a holds no other PM amendment. **§9.1b:** §4 league bullets, §6.11 league move, §6.13, §8.2 (LeagueMove Compete.tsx:205–246, Friends.tsx:238–239 lessons icon and the `FriendsBoard` per-area ranking deleted), §8.5 (the league, friends, room and activity rows point to SOCIAL §3.1, §3.2, §3.4, §3.8), §8.8 (ShareCards.tsx:21), §8.10 (socialRound.ts:170 → SOCIAL §3.4's phrase text), §9.1 G1-j (planned migrations dated ≥ 20261231000000; fails on a `display_name` read in a SOCIAL-owned body), §9.3 render set, §10.2 (step 7 leaves PM), §10.3, §12 U7.

---

## 14. Owner questions

P1–P14 are decided. §3A.5's routing correction is reported to the owner by the coordinator; it is not a question. **Open since v12.7: Q-OG-1…5 (§14.2), the offer gate's owner questions.**

v6's Q1 (the one-year figure) is closed: v8 replaced the yearly cap and the α halving with the readiness threshold and the growing cooldown, and v9 adds per-exercise readiness, stricter retries and the gap cells (§3.2, §3.3). **The dense liveness and time cells are decided (v12.4):** option (d), 0.8 for tiers with ≥ 5 eligible exercises, with the 180-day liveness horizon; the 4 dense liveness cells below the marginal band (all 3-choice) are stated exceptions, and the marginal cells (3 liveness; the dense |E| = 3 time cell at median 31) are listed with their numbers (§3.3). No owner question is open.

### 14.2 Offer gate questions (v12.7; recommendations first, and §15 is written on them)

| # | Question | Recommendation |
|---|---|---|
| Q-OG-1 | **How far down does the default chain reach?** In a family without explicit edges, each level waits for the nearest lower available level within one tier below it (v12.8: in the window [t − 1, t]; the nearest lower one when the window is empty) (a learner placed at T5 meets one T4 level per family), or for the whole family below it | **One tier down** (§15.3.1), with the level-covered rule; the whole chain would make a placed learner replay every lower level |
| Q-OG-2 (**decided by the main session, v12.9**: musical edges own evidence with a confirm check; flow edges level-covered) | **May the area level meet an explicit (musical) prerequisite?** For example, Harmony at Level 3 measured on block 7ths: does it count as having played the plain ii–V–I? | **Musical edges need own evidence (with a confirm check); flow and default-chain edges are level-covered** (v12.9 decision; AUDIT-KEY-SESSION-FLOW #5 for the cadence flow) |
| Q-OG-3 | **Scales → arpeggios of the same kind: which key rule?** The arpeggio in a key after the scale in that key, or after the scale closed in any 2 keys | **This key or 2 other keys** (the cadence rule), so a learner who knows the scale in many keys is not held back in a new key |
| Q-OG-4 | **Musical edges that are not clearly standard** (only verified theory): (a) the modes from the root after the parent major scale in that key; (b) melodic minor after harmonic minor; (c) the blues scale before blues licks and blues improvisation levels | **Build none until confirmed.** The default chain and the owner-named edges (§15.3.2) already order these families internally |
| Q-OG-5 | **The learner's own lick book in Today** (block G puts every lick of the pool in every key at any tier, keyIndex.ts:602) | **Library licks get the ceiling and their lick-step edges** (shown with "Beyond your level" when opened from the library, E1); **phrases the learner captured from their own playing** (Encore) stay exempt as their own choice |

| Q-OG-6 | **The course-start taste and real-music cards** choose items from the self-report alone (guitar "well": drop-2 on a ii–V–I; jazz "well": tritone subs; keys "well": shells on a blues). Gate them like any item, or keep them as a designed first impression? | **Keep the waiver** (v12.10, main session): a taste or real-music item is offered in `'plan'` like any item; **only when that verdict fails** (a self-reported "well" above the flow) is it shown under E3 with "A taste of what's ahead" / "טעימה ממה שמחכה בהמשך". Its takes are credited as usual and stamp no `entered`, and it waits for the gate before any `'plan'` selector offers it again (§15.2 E3). Gating the waived items too would turn a "well" learner's first session into the flow's entry items |

### 14.1 Open relays between other specs (kept for tracking; not PM's to decide)

**Offer gate pointers (v12.9; to paste, PM does not edit those specs).** None of these specs mentions §15 yet. Each adds one pointer line in its selection section and adopts its amendment block from §15.7:
- **DA** (§3.6 Ready, §7, A-DA-COV): "Every pick passes PM §15's `canOffer`; DA orders inside the allowed set" + A-DA-OG.
- **TV** (§3.3 Suggestions, §3.4 Assign, §4.3 day budget and drop order, the disclosure text, `tv-disclosure-exact`, §4.2 writer registry for `entered` and the tick bits): A-TV-OG.
- **LT** (§2–§3, §5, §6.2 order 3, §6.3 tick rows and `newlyTicked`): A-LT-OG.
- **PL** (§9, the Ear level test as E3): A-LT-OG.
- **BADGES** (the "Start practising" link): A-BADGES-OG.
- **SM** (§4.4 entry, §4.5 `opens-later`, §6.2 H pick, SM-MAP-3): A-SM-13.
- **H2** (§1.3 entry, §1.7a draw and opening rule, SP §2.6 teacher forms): A-H2-9.
- **DA and A+ at OG-2b (v12.10):** DA §0 decision 4 / §3.6 and ANALYSIS-PATH-ROLE A+ "technique nodes are derived from practice and never served" read **"never served except as a confirm take"** (one 2-minute take, `STEP_MIN`, E3) for a playing source that blocks a musical edge (§15.2 (b)).

**Closed in v12.6:** DA's PM pin, A-DA-COV and the A-DA v12 additions (DA v16.5); A-TV-2 and the `LevelUp` row (TV v32.4). **Open to SM:** A-SM-11 (`ax:<course>:log:level`) and A-SM-12 (`placed-only`), §13 A-SM.

**To DA: A-DA-COV, final wording (v12.5, round 11 m1; supersedes the v11 and v12.2 relays). Closed: DA v16.5 adopts it verbatim; kept here as the text DA carries.** (Its placed-only clause reads with §3.4's one definition.)

> **Ear coverage (the rule is PM §3.2 condition 1's; DA serves it).**
> - **The working tier** of an Ear area is the next tier or group above its level that has round-eligible content (PM §3.4 grouping: tiers with |E| = 0 group upward, so Melody Level 6 works toward L8). With no level: the area's lowest content tier (Theory: its first content tier). With a `placedTier` p above the level: the content tier at or above p, so the first round confirms the placement. An area with no content tier above its level, or without a level at or above its placed tier, has **no working tier**, and coverage serves nothing there. **Today Ear Improvisation has no working tier**: every `call-response` item is two-choice, so the area is placed-only (PM §3.4).
> - **Open:** the working tier is open once the first Path unit holding one of its eligible exercises is reached; coverage then serves every eligible exercise of the tier, including those in units not yet reached.
> - **Least-covered first, never stopping until ready:** while the working tier is open and not ready, **the first 5 Ear-dose picks of each area segment in each Ear session** go to its eligible exercises in ascending weighted n_e (ties at random), whatever their coverage, after the round and the due checks; never to a higher tier. It stops when the tier is ready.
> - DA's condition "an under-covered area segment" / "an eligible exercise below coverage (… or below the tier's median Kish size)" becomes **"the area's working tier is open and not ready"**.
> - Fixtures: a Level 2 learner's coverage picks come from T3, never T8; Melody Level 6 works toward L8; a path-driven learner (one unit at a time, one exercise never reached by the path) becomes ready; Ear Improvisation with no level gets no coverage picks.

- **DA "daily unset" wording** (DA :115, :1348): TV v31.1 reads unset, 0 and 7 as daily and relays the wording to DA. PM reads no weekly target.
- **SPEC-BADGES P04 per course**: P04 is global today, and TV v31.1 relays a per-course version. PM's course levels are per course already; P04 reads badge days, not PM levels.
- **A-LT-TV-1, A-LT-B-1** (the voice test row, SPEC-LEVEL-TEST §7) and **A-LT-SM-1 / A-LT-SM-2** (the per-area `placedTier` record; SPEC-LEVEL-TEST §4 replaces SM §8.4) are SPEC-LEVEL-TEST's amendments to TV, BADGES and SM. PM points to them (§2.2, §3A.8, §6.16).
- **A-LT-B-2** (SPEC-LEVEL-TEST): BADGES D18's 30-day window reads synced rows (BADGES :1527), while LT and PL use the durable `lastTestXpAt` (`pl-ear-window-past-100-rows`). One reader should win; it is BADGES' and LT's to settle.
- **SPEC-SOCIAL migration order:** PM's migrations follow SOCIAL §6's order; SOCIAL v2.1 renumbers every planned migration from 20261231000000 (§10.2).
- **The readiness threshold (v12.4):** no other spec quotes PM's 0.9 (checked: DA v16.4, LT v2.11, PL v3.12, TV v32.3, BADGES v13.8, H2 v20), so no relay is needed; H2 gets the new rule through A-H2-7, which cites §3.2.
- **`practiceEvents()` source filter** (BADGES A-PM-3 / B13, TV §4.2): the explicit allow-list `src: 'lesson' | 'drill'` (§3A.1).

---

## 15. One offer gate (canonical; v12.18, owner directive 2026-11-30)

**Owner directive (2026-11-30, binding).** Exercise order is a principle of the whole app, not a patch. A learner at Level 2 is never offered a Level-8 item, and no item comes before the prerequisites the learner has measurably met. The trigger: the piano Today matrix offered `k-cadlib-3` (a tritone substitution in shells, timed) before the learner had a plain ii–V–I, because `openKeyRungs` (keyIndex.ts:557) gates only on the rung's tier (`opensAt`, :587), while `keyLadderPicks` (:883) also applies `cadPrereqOf` / `cadPrereqMet` (:685, :723). 0.150.4 patched `keyMatrix` (keyMatrix.ts:171–181) with `rungReady` (keyIndex.ts:751). The owner rejected that kind of patch: there is **one rule**, here.

**This section is canonical.** Every other spec that selects items points here and restates nothing (DA, TV, LT, PL, BADGES, SM, H2, KEY-SESSION-2, COACH-2, PRACTICE-SESSION, PHRASE-STUDIO, the course specs). Where another spec's selection text disagrees with §15, §15 wins (amendment blocks in §15.7).

**What §15 does not change.**
- It decides **what may be offered**, never what counts. A take on any item, offered or browsed, is measured and credited by the rules that already own it (§2, §3, §3A, SM, H2).
- It decides **which items are allowed**, never the order inside the allowed set: H2 §1.7a's weighted draw, DA's coverage and ties, and the key session's needs keep deciding there (§15.2 (c)).
- It adds no lock: anything the learner opens deliberately still opens (§15.2 E1; H2 §1.3 "manual choice is never limited").
- **v12.8 (review round 13):** M1–M7 and the 15 minor findings of docs/REVIEW-PROGRESS-MODEL-round13.md are applied with the main session's decisions (§0.22).
- **v12.9 (review round 14):** M1–M5 and the 17 minor findings of docs/REVIEW-PROGRESS-MODEL-round14.md are applied with the main session's decisions (§0.23): edges typed `musical` or `flow`; an interim chain source until OG-2b; the course-start taste as a labelled E3 sample; a settings-free matrix shape with measured costs; the legacy `entered` stamp only where musical edges hold.
- **v12.10 (review round 15):** M1–M3 and the 10 minor findings of docs/REVIEW-PROGRESS-MODEL-round15.md are applied with the main session's decisions (§0.24): the taste waiver only when the normal verdict fails, with its takes credited; playing-source musical edges keep today's semantics in drill selectors until OG-2b; C18 and C19. **Line citations of keyIndex.ts are at `bdfbb1b5` (0.151.0)**; other files are unchanged by 0.151.0 on the cited lines unless stated.
- **v12.11 (review round 16):** M1–M2 and the 7 minor findings of docs/REVIEW-PROGRESS-MODEL-round16.md are applied with the main session's decisions (§0.25): until OG-2b, drill selectors apply no playing-source edge (only rows 1–3); the taste is checked per pick.
- **v12.12 (review round 17):** M1–M2 and the 7 minor findings of docs/REVIEW-PROGRESS-MODEL-round17.md are applied with the main session's decisions (§0.26): a due review of a **closed** cell is always served, whatever its edges; until OG-1 has fully landed only `key.session`, `key.matrix` and the new daily workout enforce rows 1–3. §15.8 is re-based at 0.151.1.
- **v12.13 (review round 18):** M1–M2 and the 7 minor findings of docs/REVIEW-PROGRESS-MODEL-round18.md are applied with the reviewer's fixes (§0.27): `strengthen` gates every pick except closed, due items; the hub's and coach's current level is the first allowed not-done level, `drillStart` ignored for levels with an explicit edge; an `e4` kind in the context and the verdict.
- **v12.14 (review round 19):** M1–M2 and the 3 minor findings of docs/REVIEW-PROGRESS-MODEL-round19.md are applied with the reviewer's fixes (§0.28): the hub and the coach keep today's current level, catalogue order and `drillStart`, and change only when that level is blocked by an unmet rows 1–3 edge; `strengthen` is gated since 0.151.2; §15.8 re-based at 0.151.2.
- **v12.15 (review round 20):** the major and 5 minor findings of docs/REVIEW-PROGRESS-MODEL-round20.md are applied with the reviewer's fixes (§0.29): a source of an unmet edge on the redirect chain is not done until that edge is met, and the coach stays on it, going through keys; the redirect lands on the source level itself.
- **v12.16 (review round 21):** the major and 6 minor findings of docs/REVIEW-PROGRESS-MODEL-round21.md are applied with the reviewer's fixes (§0.30): a `kind: 'level'` item carries `group`, and a level of a family with per-row edges is checked per spec on the spec's own row.
- **v12.17 (review round 22):** the major and 7 minor findings of docs/REVIEW-PROGRESS-MODEL-round22.md are applied with the main session's decisions (§0.31): an edge with a pick, checked without a key, is met only by its picked items closed in ≥ 2 keys (`levelDone` never meets a picked edge); a narrowed level is offered again for its blocked specs once their edges are met.
- **v12.18 (final minor pass after the clean round 23):** the 6 minor notes of docs/REVIEW-PROGRESS-MODEL-round23.md, nothing structural (§0.32).
- **The gate is partly built** (0.151.0, `src/engine/offer/gate.ts`, `graph.ts`; OG-0 / OG-1 for `key.matrix`, `key.session`, `da.coverage`, `da.dose`, `da.concept`, `dose.sight`, `licks.today`). Where the code is right the spec now matches it; **every place the code must follow the spec is listed in §15.8**.

### 15.1 Terms

| Term | Meaning |
|---|---|
| **Item** | Anything a selector can put in front of the learner: a drill level or option, a key-ladder rung in a key (a matrix cell), a path step (lesson, topic level, technique node, game step, lick step, transcription step, repertoire step, checkpoint), an Ear exercise (`topic:level`), a game at a Stage, a lick (in a key), an improvisation level or challenge, a tune, a chart, a vocal level, a coach start level, a daily or weekly puzzle set |
| **Node** | The item's id in the prerequisite graph (§15.3), course-free and key-free: `tech:<levelId>`, `tech:<levelId>#<option>`, `topic:<t>:<l>`, `lesson:<id>`, `game:<id>`, `game:<id>@<stage>`, `licks:<course>:<n>`, `lick:<id>`, `transcribe:<course>:<n>`, `rep:<course>:<id>`, `vocal:<ref>`, `improv:<id>`. The `tech:` / `topic:` / `lesson:` / `vocal:` / `game:` forms are the ones path.ts and pathPrereq.ts already use |
| **Content tier** `tierOf(item)` | One function per item kind, no runtime guesswork: technique and other instrument levels → `contentTierOf(levelId, option?)` (SM §4.1); Ear exercises → `EAR_TIER` (§3.4); concept steps (lesson, topic in an instrument course) → the level the concept introduces (§5.0 step placement); vocal levels → SM §4.1's voice row; game Stages → `GAME_STAGE_TIER`; licks → `LICK_TIER`; improvisation levels and challenges → SM §4.6's content tier; tunes and charts → the SM §7 `card` tier, and **for a piece with `card: null` (SM §7 allows it) the course's lowest repertoire tier until the audit gives it one**; repertoire.ts's `RepTier` 1–4 (repertoire.ts:24) is a display grouping, mapped to T only through `REP_TIER_T` once audited, never guessed. `GAME_STAGE_TIER`, `LICK_TIER` and `REP_TIER_T` are audited tables with SM §4.1's basis rules (`syllabus:` / `anchor:` / `owner:`, reviewer, date; §15.5 OG-2b). A missing value fails `offer-gate-tiers-complete` (§15.6) once OG-2b starts |
| **Area** `areaOf(item)` | SM §3's primary axis of the item's family (after `LEVEL_HOME`); Ear exercises: the `EAR_TIER` area; concept steps: DA §3.6's charge table (the step's `LEVEL_HOME` axis); game Stages: `GAME_STEPS[game].skill` → its axis; **licks, tunes and charts: Repertoire** (SM D3 and §3: "tunes, licks and pieces leave rank", `k-keylick` in Repertoire); a by-ear lick step: By ear |
| **Ceiling** `ceilingOf(learner, area)` | The highest content tier the gate offers in that area (§15.2 (a)) |
| **Own evidence** (meets every edge) | Evidence written by **the source item itself**: `itemStatus(...) === 'closed'` from its own takes (itemStatus.ts:17); for a path step, 3★ + `secured` from the step's own takes (§5.1), a lesson pass, a passed `pquick`, a passed test-out, or a `knows` record (§3A.3, "Known from your playing"); an `everTicked` entry whose **`src` is not `'level'`** (below) |
| **Level-covered** (meets **flow** and default-chain edges; never a **musical** edge) | The source's area has a measured level ≥ the source's tier (the area level is hardest-items-beaten, §1). **A step closed only because its area level ≥ its tier** (§5.1 "closed once the step's area level ≥ the step's tier"; LT §6.2 order 1) is level-covered, never own evidence |
| **Interim chain evidence** (meets **default-chain** edges only, **until OG-2b**, area by area) | Until an area has a measured level (PM phase 1 / SM Stage A for instruments and voice, phase E for Ear), a default-chain edge into that area is also met by **placement and the level test**: (1) for a hub level, the source's level number is **below** the level-test start of its family: **source level < `drillStartOf(family)`** (strict, as the code's `lv.level < start`, dailyPlan.ts:168; `settings.drillStart`, read by `currentLevel`, plan.ts:233), so the start level itself is never assumed passed; (2) for any item, the area's `placedTier` (LT §4.5) ≥ the source's tier; (3) for a matrix rung, the source's legacy floor ≤ `matrixTierOf` (todayTech.ts:43), the same tier that opens it today. So a placed learner keeps every level the test gave. **It retires at OG-2b for each area** as its measured level lands, and level-covered (above) replaces it. It never meets an explicit edge |
| **Never evidence** | Self-report (`courseStart.report`), a Placed step (for explicit edges, **except playing-source edges on the path, which a Placed source meets until OG-2b**, §15.2 (b)), a tier alone, a game result, a level-test take, an Elo frontier (`passedBy`, path.ts:1290; kept as today's path behaviour until OG-2b, §15.3.2 row 15), and, for **explicit** edges, `placedTier`, `drillStart` and `priorTier` (todayTech.ts:54) |
| **The tick source** | Every durable ✓ (`ax:all:ticked:8:<k>`, written by `newlyTicked`, §5.3; LT §6.3) carries **its sources** among `own`, `test-out`, `pquick`, `knows`, `carry`, `level`: `level` when the step showed ✓ only through "area level ≥ step tier", `carry` for §3A.2 carry-over (own evidence: a measured take of that content in another course), the others as named. **Encoding:** the encoded ticks are written under a **new key prefix, `ax:all:tickb:8:<k>`** (same shards and hash as `ax:all:ticked:8:<k>`), each value **`yyyymmdd * 64 + srcBits`** (6 bits: own 1, test-out 2, pquick 4, knows 8, carry 16, level 32); **decode: a value ≥ 10⁹ carries bits** (`day = ⌊v / 64⌋`, `bits = v mod 64`; 20261130 × 64 + 63 = 1 296 712 383 < 2³¹), **a value < 10⁹ is a plain `yyyymmdd`** read as bits 0 and migrated; **merge: min(day), OR(bits)**. **Readers union both prefixes** (`ax:all:ticked:*` values as plain days with no bits, then migrated into `tickb` on the next write); **writers write only `ax:all:tickb:*`**. A build from before the bits unions only `ax:all:ticked:*`, so it never sees or rewrites an encoded value; it misses ticks written after the migration, which is accepted (no users). LT §6.3 and `lt-ticked-rows-size` are amended to the new prefix (A-LT-OG). **`newlyTicked` also emits a key whose source set grows** (not only keys missing from `everTicked`), so a later own pass on a `level` step upgrades it to own evidence (A-LT-OG). `lt-ticked-rows-size` is re-run (the value grows from 8 to at most 10 digits per key). **Migration (no users):** an entry without bits gets `own` when the step has its own result rows or closed items, else `level` |
| **Entered** | An item is entered when it carries **`entered = { by: SelectorId \| 'legacy', at: string }`**: on `ItemState` (merge: earliest `at` wins whole) for drill items and cells; on the step's tick or result record for path steps; **on the first `EarTrial` of an exercise** (§3.2a; a field of that trial) for Ear exercises. It is written on the **first take of an item served by a registered selector in mode `'plan'`, `'teacher'` or `'retained'`** (the run knows its `ctx.selector`; TV §4.2.1's run carries it). A take in mode `'browse'` or `'test'` writes no `entered`. **Q17 placed-tier cells** (DA §5.3) count as entered through the placement record itself. **`entered` bounds only E4 (iii)**; measurement looks (E4 (i)) never depend on it. **`start.taste` and `start.real` never write `entered`, in either mode** (a taste is a sample, not rotation; its takes are otherwise credited, §15.2 E3). **Migration (no users):** an item with `takes > 0` gets `entered = { by: 'legacy', at: first take }` **only when every musical edge **the item's selectors apply at migration** is met by own evidence** (before OG-2b, in drill selectors, that is rows 1–3 only; §15.2 (b)) (with its key rule) **and** its tier is ≤ the area's cap; an item played before 0.150.4 past its musical prerequisite (the owner's `k-cadlib-3` case) gets no stamp and returns through the gate once its source closes |
| **The cap before OG-2b** | `areas[a].cap` before the area's measured level exists = the legacy floor tier + 1 for key rungs (`matrixTierOf` + 1) and no bound elsewhere; the migration uses the same value. From OG-2b it is H2's no-stacking cap (§15.2 (a)) |
| **Selector** | A function, closure or component expression that chooses items to put in front of the learner without the learner naming the item (§15.4). Rendering a list the learner browses is not selection (E1) |

### 15.2 `canOffer(item, learner, ctx)`

**The only function** that decides whether an item is offered, from any selection path. Module: **`src/engine/offer/gate.ts`** (new). Pure, synchronous, memoised per learner snapshot. **It runs only on the learner's own device** (or in tests), never on a teacher's device (A-TV-OG).

```ts
export type OfferMode = 'plan' | 'browse' | 'teacher' | 'test' | 'retained';
export interface OfferCtx {
  selector: SelectorId;          // the registry id (§15.4); required, also in production
  mode: OfferMode;               // 'plan' for every app-chosen offer; the others are the exceptions below
  course: CourseId;
  day: string;                   // the learner's local day
  assignmentId?: string;         // mode 'teacher' only: the assignment record that names the item
  e4?: 'due-closed' | 'q17' | 'entered';  // mode 'retained' only, and required there: which E4 rule applies (§15.2 E4 (i), (ii), (iii)); 0.151.2's `closedDue?: boolean` (gate.ts:23) becomes this field (C25)
}
export type OfferItem =
  | { kind: 'rung'; inst: LadderInst; fam: string; levelId: string; option?: number; specIdx?: number; root: number; group: 'major' | 'minor'; variant?: 'free' | 'timed' }
  | { kind: 'level'; fam: string; levelId: string; option?: number; specIdx?: number; key?: number; group?: 'major' | 'minor'; variant?: 'free' | 'timed' }  // group: the spec's own row (v12.16)
  | { kind: 'step'; stepId: string }                       // a path step by its catalogue id (tickKey-compatible)
  | { kind: 'ear'; topic: string; level: number }
  | { kind: 'game'; game: string; stage: number }           // Stage = game tier index + 1 (A-BADGES)
  | { kind: 'lick'; id: string; key?: number }
  | { kind: 'tune' | 'chart'; ref: string }
  | { kind: 'vocal'; ref: number }
  | { kind: 'improv'; levelId: string }
  | { kind: 'set'; id: string; band: string }                // a daily / weekly shared set at a band
  | { kind: 'taste'; course: CourseId; id: string };         // a course-start taste or real-music card: checked per pick (§15.2 E3); tierOf / areaOf = the maximum over its catalogue picks
export interface OfferLearner {                          // built once per render: offerLearner(progress, settings, course)
  course: CourseId;
  areas: Record<string, { level: number | null; placed: number | null; ceiling: number; cap: number; status: AreaLevel['status'] }>;
  items: Record<string, ItemState>;
  ownTicked: ReadonlySet<string>;                        // tick keys with an own-evidence source (§15.1)
  levelTicked: ReadonlySet<string>;                      // tick keys whose only source is 'level' (flow and default-chain edges)
  interimChain: InterimChain | null;                     // §15.1 interim chain evidence per area; null for an area once OG-2b lands
  closedIndex: ReadonlyMap<NodeId, ReadonlySet<number>>; // node (+ pick) → keys closed: built once per snapshot, O(items)
  available: (n: NodeId) => boolean;                     // §15.2 (0)
  floors: LegacyFloors | null;                           // the OG-2a interim floors (§15.5); null once OG-2b lands
  memo: Map<string, OfferVerdict>;                       // replaces PrereqMemo (keyIndex.ts:735); also the dev stamps (§15.4)
}
export interface OfferVerdict {
  ok: boolean;                   // offer it (true also for an exception that waived a condition)
  tier: number; ceiling: number;
  beyond: boolean;               // tier > ceiling (the "beyond your level" label in E1–E3)
  unmet: PrereqEdge[];           // edges not met (the "needs {X} first" hint in E1 and E2, on the student's side)
  exception: 'browse' | 'teacher' | 'test' | 'retained-due' | 'retained-q17' | 'retained' | null;  // the E4 kind mirrored: 'retained-due' = (i), 'retained-q17' = (ii), 'retained' = (iii)
}
export function canOffer(item: OfferItem, learner: OfferLearner, ctx: OfferCtx): OfferVerdict;
export function offerFilter<T>(xs: readonly T[], toItem: (x: T) => OfferItem, learner: OfferLearner, ctx: OfferCtx): T[];  // keeps ok, in the INPUT order
export function offerSpecs(level: LevelDef, base: Omit<Extract<OfferItem, { kind: 'rung' }>, 'option' | 'specIdx'>, learner: OfferLearner, ctx: OfferCtx): LevelDef | null; // narrows options (the rungReady shape)
export function offerRank(item: OfferItem, learner: OfferLearner): OfferRank;  // a tie-break for selectors with no rule of their own (§15.2 (c))
```

**Rows for level items (v12.16).** A level item of a family with per-row edges (row 1's harmony flow carries `group: 'major' | 'minor'` with different picks, graph.ts:39–57; the cadence levels mix rows: `k-cadlib-1…26` include minor cadences such as `m-ii-v-i`, `m-turnaround`, `m-deceptive`, cadences.ts:37, :42, :48, and `-27…-29` carry both forms, cadenceLibrary.ts:117–119) is evaluated **per spec, on the spec's own row**: **the spec's row is `rowOfClass(classifyOption(fam, spec).cls)`** (tonality.ts:193: `'major'`, `'minor'` or `'both'`; cadence specs classify through their `minor` flag, tonality.ts:156; guard: topTiers.test.ts's 0-unresolved check), not `rowAdmitsSpec` (keyIndex.ts:531–534), which also admits every spec for view tags and blocks the C, R, G and H blocks, passed as `group` with `specIdx`. A spec that fits both rows passes when either row's edges are met. A level is **blocked** (class H (1)) only when **none** of its specs is allowed; otherwise it is served narrowed to its allowed specs (`offerSpecs`, as `rungReady`). **A level served narrowed is offered again for its blocked specs (Harris: options) once their edges are met** (main-session decision, v12.17), by a **stateless** rule (v12.18): **a spec counts as done per row, and a Harris option per option, by today's completion test applied to that row's or option's drills only**. So for a level with per-row or per-option edges, the hub's "done" is `levelDone` **and**, for every row (option) whose edges are met now, `levelStars` over that row's (option's) drills ≥ 3 (plan.ts:187–198, :228); the coach's "done" is `solid` with the same per-row (per-option) restriction (2 clean keys of that row's or option's drills, coach.ts:22, :224). **No "was blocked" field is stored.** Consequently a level whose rows (options) were all open from the start also needs each open row (option) done (intended: `k-cadlib-1` needs its minor specs too once the minor flow is met; `k-sharm-35` with every Harris scale closed needs options 9–12). A level item with no `group` is never asked for a per-row family (no AND of both rows).

**`ok` in mode `'plan'` = (0) ∧ (a) ∧ (b).** The conditions:

**(0) Availability (unchanged; owned elsewhere).** The node is available to this learner: in the course (`inCourse`), not hidden by `verifiedContent.ts`, not left out by mode or hardware (`eligible`, path.ts:925; DA §8; SM §4.4 `available`), in the style focus or core (SPEC-STYLE-FOCUS), not retired (`openUntil`, topLadder.ts:453). The gate reads these through `learner.available` and adds nothing.

**(a) Tier ceiling.** `tierOf(item) ≤ ceilingOf(learner, areaOf(item))`, where:

| Area kind | `ceilingOf` (from OG-2b; the interim is §15.5 OG-2a) |
|---|---|
| Instrument and voice areas | **H2 §1.3's entry ceiling** with **SM §4.4's base**: base = max(`placedTier`, `rankHW`, `ready`) (`ready` = the band-ready tier, SM §4.4 "Entry"); entry = the next non-empty tier above the base; + 2 once every available exercise at + 1 is passed, or by readiness entry (H2 §1.7a); **never above the second non-empty tier above the base** (the no-stacking cap, stored as `areas[a].cap`). Reference implementation: `entryCeiling` (src/engine/measure/sim/rank.ts:265), moved to `src/engine/measure/rank.ts` (SM §4.4), with `ready` added to its base. The H2 §1.7a opening rule applies: an area whose first non-empty tier is ≥ 2 above the learner's working edge has ceiling −1 until it opens; SM §4.5's `opens-later` (Chord-melody) is that rule. **The jazz early opening** (`jazzShift`, keyIndex.ts:554) is H2's + 2 restricted to `jazz` rungs ≤ T5: a jazz main style opens a `jazz` rung at most to the H2 ceiling, never past it |
| Ear areas | §3.2's **working tier** (its §3.4 group counts as one tier). Exercises below it are offerable (review, the strengthen queue). A **placed-only** area (§3.4): its `placedTier`, or its lowest content tier without a placement. `material-top`: the area's level |
| Repertoire | the course level (§2.3) + 1; with no course level, the course's lowest repertoire tier |
| No area (a navigation item, a tool) | not an item; never asked |

**Exceptions, each explicit and each labelled. No other exception exists; a selector that needs one adds a row here first.**

| # | Exception | `ctx.mode` | Waives | Bound | What the learner sees |
|---|---|---|---|---|---|
| E1 | **The learner chose the item**: a hub list, the key page's rung list, the Arcade's Stage picker (within its cap, below), the Repertoire library (`libraryFor`, repLibrary.ts:101), Study, the lick library, a search result, a "+ Add block" choice (`add`, workout2.ts:858), **a link another person sent** (a friend's challenge, an Encore share, a teacher's message). **A link the app chose is not E1**: it is its selector's offer in mode `'plan'`. No Today, Path, workout, dose, DA or coach selector lists `'browse'` in its `allowed` modes (§15.4) | `'browse'` | (a), (b) | none | **"Beyond your level" / "מעבר לרמה שלכם"** on an item with `beyond`; **"Needs {item} first" / "קודם: {item}"** for the first unmet edge (the source by name). Never a lock, never a confirm dialog. **The Arcade's existing Stage cap stays** (`tierAllowed`, gameTiers.ts:1168: up to the open Stage + 1; "Why a tier is locked", :1175): it is the games plan's own rule (GAMES_TIERS_PLAN §2.2), and E1 applies inside it |
| E2 | **A teacher's choice**: an assignment record (TV §3.4; `teacherToday` / `withTeacher`, workout2.ts:746, :769), a teacher's suggestion once the teacher taps it (TV §3.3), and a teacher's style-focus assignment (`focusSuggestions`, cloud/teacher.ts:183) | `'teacher'` with `assignmentId` | (a), (b) | none: **E2 wins over SP §2.6's "at most 2 tiers up"**, which keeps bounding only the forms the app generates for a teacher (A-H2-9) | The assignment as assigned; on the student's side, the "Needs {item} first" line when `unmet` is not empty (information only). The teacher's side: A-TV-OG |
| E3 | **Tests and the course-start taste**: the level test, re-tests, the Ear level test, the course-start **probe steps** (`pickProbes`; its fallback "the unit's current step", courseStart.ts:249–252, and `FirstWeekCard`'s picks are **not** E3: they go through `path.next` in `'plan'`), the path's test-out, the **confirm check** of a Placed or level-ticked source (§15.2 (b)), and **a course-start taste or real-music item whose `'plan'` verdict would fail** (`tasteFor`, `realMusicFor`; owner question Q-OG-6): they show or probe above by design | `'test'` | (a), (b) | the taste and real-music cards, **checked per pick**: each pick of the card's `run` that **names a catalogue item** (a drill level, a topic level, a vocal level) is evaluated as its own `OfferItem`, with **the card's earlier picks counted as met** (it is a ramp: Ear "new" `basics-highlow` 2 after `basics-highlow` 1). A pick is **beyond** only when its tier is above the ceiling or a **real musical edge** into it is unmet: rows 1–3 (cadence, Harris, HS) or an `OWNER_MUSICAL` pair. Default-chain, flow and other playing-source edges never make a pick beyond (and do not hold it back here). Picks that are not catalogue items (`melody`, `echoNote`, `echoPhrase`, `beat`, the synthetic `real:` levels such as `real:blues-roots`, `real:chart~tpl:…`, courseStart.ts:381–496, :578–610) are **never** beyond. **The card is shown under the E3 waiver, with its label, when any pick is beyond**; otherwise it is simply offered in `'plan'` (the entry tastes: `cadences-1`, `g-chords-2`, `b-time-1`, `d-rock-1`, Ear `basics-highlow` / `find-tonic`). The taste is the first session's card (once per course, as today); the real-music card is the sessions 1–6 card (once per course, as today). **Their takes are credited as any take** (`ItemState`, `EarTrial`, XP, minutes, badges, own evidence for edges) **but never stamp `entered`** (§15.1), so a taste item never enters E4 (iii) rotation through the taste; **a beyond pick is not re-offered by any `'plan'` selector until the gate allows it** | nothing new for tests; **only a card with a beyond pick** carries **"A taste of what's ahead" / "טעימה ממה שמחכה בהמשך"** |
| E4 | **Measurement and entered items**: (i) **a due measurement of a closed item**, whether or not it carries `entered`: FSRS reviews (`cellDue`, keyMatrix.ts:158), confirmation looks, guard probes and the check-pass looks of a cell the learner has **closed** (H2 §1.4, §1.7 step 6; DA §7), and `review.lesson`'s due questions; (ii) **Q17 placed-tier cells** (DA §5.3); (iii) **continued practice** of an **entered** item whose own status is learning or near (H2 §1.3 "items already in the rotation stay"), **including its due cold checks** | `'retained'` with **`e4`** = `'due-closed'` (i), `'q17'` (ii) or `'entered'` (iii); a `'retained'` call without `e4` throws | (i), (ii): (a) and (b): **a due review of a closed cell is always served, whatever its edges**; "closed" and "due" are decided by the caller on the **full** item (every drill of the cell, `needOf(ds0, …)` / `cellDue`, keyMatrix.ts:141–167), which the gate cannot rebuild, and **`assertOffered` checks in dev that an `e4: 'due-closed'` item is closed and due**; (iii): (a), flow and default-chain edges, **never a musical edge**: **edges block only items that are not closed** | (i), (ii): none (DA Q17's sample is performance-blind; a closed cell's review never depends on the gate); (iii): tier ≤ `areas[a].cap` (§15.1 "The cap before OG-2b", then H2's no-stacking cap). So a content audit that adds a musical edge pauses a not-closed item (its cold checks are not offered, so not due, H2 §1.6: no miss), while a closed item's reviews continue under (i) | nothing new |

**(b) Prerequisites.** Every edge into the item's node is met (§15.3). By the edge's class (§15.3.1):
- **musical edges** (an explicit edge of class `musical`) by the source's **own evidence** only (§15.1), with the edge's key rule;
- **flow edges** (an explicit edge of class `flow`: concept and lesson order) by own evidence **or** level-covered; **until OG-2b**, level-covered for a flow edge reads the path's existing ✓ (any tick source, as `conceptStepOf` does today, workout2.ts:1016);
- **default-chain edges** by own evidence, level-covered, or **interim chain evidence** until OG-2b (§15.1);
- an edge whose every source is unavailable to this learner (§15.2 (0)) is void: it never blocks (path.ts rule 7, "a prerequisite no course of this player can offer never blocks", kept).

**Playing-source musical edges until OG-2b (main-session decision, v12.11).** A musical edge whose source is a **playing item** (`tech:`, `vocal:`, `licks:`, `transcribe:`), other than the pre-existing cadence, Harris and HS edges (§15.3.2 rows 1–3), keeps **today's behaviour exactly** until OG-2b:
- **in drill selectors: not applied at all** until OG-2b (today no drill selector applies them); the OG-1 audit's new drill pairs in `OWNER_MUSICAL` wait for OG-2b as well;
- **in `buildPath` and the path selectors**: applied as today, met also when the source step is ✓ by any tick source or Placed (the path's `taken`, path.ts:1221 / :1382 parity). That covers row 13 (`tech:jazz-1` ← `tech:k-vl-3`, `voicings-2` / `k-lh-4` ← `arpeggios-7`, `control-11` ← `k-read-1`, `g-reading-1` ← `g-first-8`, `b-read-1` ← `b-first-8`, `d-jazz-1` ← `d-shuffle-1`) and the row-8 / row-12 entries with playing sources (`topic:drum-read:1` ← `tech:d-notation-2`, `tech:d-rock-2`; `topic:drum-style:1` ← `tech:d-jazz-1`, `tech:d-latin-1`; `licks:keys:1` ← `tech:jazz-1`; `rep:drums:*` ← `tech:d-*`). **Every selector of §15.4, by class (v12.12; main-session decision on rows 1–3):**

| Class | Selectors | Rows 1–3 (cadence, Harris, HS) | Playing-source musical edges (row 13, playing-source row 8 / 12 entries, drill `OWNER_MUSICAL` pairs) | Concept edges (flow, concept `OWNER_MUSICAL`) |
|---|---|---|---|---|
| **K: the key selectors and the new daily workout** | `key.session`, `key.matrix`, `key.week`, `today.tech`, `today.week`, `review.dueClosed` (inherits the matrix), `da.coverage`, `da.dose` | **enforced now** (`rungReady`, as since 0.150.4), **except partly for `key.week` and `today.week`**: their coverage counts still include ungated rungs (`keyWeekCoverage` and `keyLadderPicks`' `coverageOf`, keyIndex.ts:807–813, :913; `pickWeekKey` reads `tabDrills` ungated, :204) until C24 | none until OG-2b | — |
| **H: the hub and the coach** | `drills.hub`, `drills.inKey`, `drills.techQueue`, `key.tab`, `licks.inKey`, `coach.start`, `coach.next` | **none until OG-1 has fully landed** (today's behaviour). **Enforcing them here is an OG-1 change that ships only together with C23. The current level stays today's** (v12.14): the hub's `currentLevel` (the first not-done level in catalogue order from `drillStartOf`, plan.ts:233–237) and the coach's `coachStart` (its background `from`, the skilled `firstTogether`, the `walk` / `resumeAt` resume, then the first level that is not `solid`, coach.ts:266–273), with **one change**: **(1) when that level is blocked by an unmet rows 1–3 edge** (none of its specs allowed, each judged on its own row and options: §15.2 "Rows for level items"; a level with some allowed specs or options is **served narrowed** to them, `offerSpecs`), serve **the source level named by the first unmet edge of the first blocked spec, in graph order** (its first source, with its pick), **recursing while that level is itself blocked** by an unmet rows 1–3 edge: in the same family (a pianist placed at `drillStart['k-cadlib'] = 4`, levelTest.ts:123: `k-cadlib-4` waits for `-29`, `-29` for `-28`, `-28` for `-27`, so `k-cadlib-27`, then `-28`, then `-29`) or in another (`g-jazz-1` → `g-cadlib-12` → `g-cadlib-11`; a Harris level (`k-sharm-35`) is served **narrowed to its allowed options**, and redirects only when **no** option is allowed, then to the first blocked option's source in graph order (option 9 → `harris-1`, 10 → `scales-31`, 11 / 12 → `harris-26`), never the `harris` family's unrelated current level; `k-sharm-12/14/16/18`'s Harris edges are view-tagged (`tag: 'harris'`) and do not apply in the hub or the coach). **A coach run redirected to another family starts a run in the source family** (the coach's run is per family: `CoachState.family`, `steps = fam.levels`), and returns as in (3). **`drillStart` skips levels exactly as today**: the only levels served below the start are **sources of an unmet rows 1–3 edge** into the current level (the flow `k-cadlib-27…29`, a Harris scale, an HS chain); once the edge is met, the current level returns to today's level, which is ≥ `drillStart` (so a pianist placed at `k-cadlib` 12 with `k-cadlib-27…29` done gets `k-cadlib-12`, never `k-cadlib-1…11`; one placed at `k-sharm` 21 gets `k-sharm-21`, never `k-sharm-12`). **(2) the redirect never lands on a done level**, "done" being each selector's own completion test as today (`levelDone` for the hub, plan.ts:228; `solid` for the coach, `KEYS_TO_PROMOTE` = 2 clean keys at the start tempo, coach.ts:22, :224), **except that a level that is the source of an unmet rows 1–3 edge on the redirect chain is not done for this purpose until that edge is met**, whatever the selector's own test says (`solid` is far weaker than closed: 2 keys at the start tempo against 3 counted clean takes at ≥ 95 % of target on ≥ 2 days, in this key or 2 others, itemStatus.ts:18, ladder.ts:52–59); the coach keeps serving it until it closes in the keys the edge needs, and **while serving the source of an unmet edge it orders first the keys that reached target on an earlier day but are not yet closed** (one more day closes them; today `keysOf` puts start-tempo-clean keys last, coach.ts:231–235, and `nextKeyIdx` skips passed keys, :425–431), then new keys, until the edge's own non-keyed rule is met (§15.3.1 "For a non-keyed target": for a picked edge, its picked items closed in ≥ 2 keys). **Today's fallbacks stay outside the redirect**: `currentLevel`'s last level when every level is done (plan.ts:236), `coachStart`'s first not-solid level below `from` and then the last step (coach.ts:272–273), and the coach's `walk` / `resumeAt` (review cells are closed on purpose). **(3) `coach.next` promotes to the next level in catalogue order that the gate allows; when none is allowed, the coach stays on the current level and keeps going through its keys**, as at a family's top step today (coach.ts:664). **After a redirected source's edge is met, `coach.next` returns to the family the run started in, by running the class H rule again** (so a still-blocked original level redirects again to the next link of the chain), not to catalogue + 1 in the source family. **The origin is state:** `CoachState.origin?: { family: string }` is written when a redirect crosses families and **saved with the run** (`CoachSave`, coachRun.ts:20; restored through `resumedState`, coachRun.ts:89–95; restored by `resumedState`, Drills.tsx:1599, :2609), so a reload or a stopped run keeps the way back. `offerRank` stays a tie-break only (§15.2 (c)), so every family with no edge keeps exactly today's order | none until OG-2b | — |
| **D: other drill-type selectors** | `dose.sight`, `dose.ear`, `dose.drumStyle`, `workout.suggest`, `workout.game` (the classic workout), `improv.level`, `strengthen` (**gated since 0.151.2, `d05360f9`**: closed, due drills through E4 (i), every other drill through `'plan'` with rows 1–3; see its §15.4 row), `licks.today`, `licks.due`, `encore.featured`, `repertoire.next`, `repertoire.due`, `legacy.workout`, `ai.tilt`, `ai.coach` | none until OG-1 has fully landed, then as class H (rows 1–3 reach no reading, time, touch or styled level, so the doses are unchanged in practice); **except `strengthen`, which enforces rows 1–3 since 0.151.2** | none until OG-2b | — |
| **P: the path** | `path.next`, `path.game`, `lessons.next`, `da.concept`, `da.earPath` | as today (path-only waits) | as today on the path (✓ or Placed source; above) | enforced with the confirm route (below) |
| **E: exceptions** | `path.probe`, `path.testOut`, `level.test` (E3); `start.taste`, `start.real` (the per-pick rule, E3); `teacher.today` (E2); `review.lesson` (E4 / `'plan'`) | waived as their row says | waived as their row says | waived as their row says |
| **G: no musical playing edges** | `games.open`, `games.social`, `daily.sets` | — (row 10 game waits are `flow`) | — | flow, as today |

That is all 46. **At OG-2b** the playing-source interim is replaced, per area, by the edges in every selector plus a **measured confirm take** (E3): a blocked selector (`path.next`, `da.concept`, `drills.hub`, `coach.*`, `da.dose`) serves one short take of the source level at its target tempo (keyed: in this key or 2 others); passing it closes the source (`levelDone`, or the tick bit `pquick` on the path). That needs DA §3.6 and A+'s "technique nodes are never served" to read "never served except as a confirm take" (a relay, §14.1).

**Confirm, don't stall (concept sources).** When `path.next` or `da.concept` finds the next step blocked **only** by musical edges whose sources are `level`-ticked or Placed concept steps, it serves a **confirm check** (E3). **Which source (the walk):** start at the blocked step; at each node take its first unmet musical edge (graph order) and choose one source of it: **a level-ticked or Placed source first, and among several the lowest tier** (an OR edge's easiest reachable source); **when no source of that edge is level-ticked or Placed, take the first unmet source in graph order**. Continue from the chosen source while it has an unmet musical edge. Stop at the deepest chosen source whose own edges are all met: if it is level-ticked or Placed, **confirm it** (E3); if it is neither, **serve it as the ordinary next step** (`'plan'`, when it passes the gate), with no confirm. After each confirm the walk runs again. **Example:** `topic:extensions:1` ← `topic:seventh-chords:1` ← `topic:triads:1` (all `OWNER_MUSICAL`), both sources level-ticked: the first walk confirms `topic:triads:1`; `topic:seventh-chords:1` still carries only `level`, so the second walk confirms it; then `topic:extensions:1` is served: **two confirm checks**. The confirm by source kind:
- a **topic source**: a quick check in the `pquick` format (PM §5.1 / LT §6.2 order 3, "topic steps only", extended from "opened while placed" to **"opened while placed or level-ticked"**); a pass writes tick bits `pquick` (own evidence);
- a **lesson source** (only when `OWNER_MUSICAL` makes a lesson edge musical; lesson edges are otherwise `flow` and need no confirm): **the lesson's own replay**, LT's rule for lessons (no `pquick` for lessons); its pass writes `own`;
- a **playing source**: the interim above until OG-2b, then the measured confirm take.

**(c) Ordering: the gate filters, the planners order.** `offerFilter` returns the allowed items **in the order the selector gave them**. Inside the allowed set the owning rule decides, as before: **H2 §1.7a's weighted draw** of new exercises (weight 6 at the challenge point, 2 at the next tier, 0.5 below; the fixed-tempo rule; the no-easier rule), **DA's coverage order and its random ties** (A-DA-COV), the key session's needs and week coverage (`keyLadderPicks`), the Ear Elo item difficulty. The gate adds only what (b) already implies: an item is never allowed before its prerequisites, so a source comes before its target. **`offerRank(item) = [tier, depth, familyOrder, levelOrder, option]`** (depth = the longest chain of edges back to a root in the area; familyOrder = SM §3's catalogue order; levelOrder = `ladderOrder`, path.ts:851, or `LevelDef.level`) is **only a tie-break for selectors that have no ordering rule of their own** (a legacy list; **not** the hub's current level or the coach's start, which keep today's catalogue order and use `offerRank` only to break ties, v12.14), and those selectors name it in their `SelectorDef` (`orders: 'offerRank'`). **Challenge rises without rank (§3.3, G5-ch):** an item in progress keeps its own climb; nothing in §15 sends a learner back to an easier item.

**Rubato then tempo (an in-item edge).** For every item that rubato-then-tempo covers (the coach's free take, coach.ts:326 `skilledFree`, :354), the variant `timed` has an edge from the variant `free` of the same item, met by a recorded free take: **`ItemState.rubato.free > 0`** (types.ts:1192, written since 0.88), or the skilled-free route (`c.skilled` with `skilledFree`), which is measured. The coach asks `canOffer({ …, variant: 'timed' })` before its first timed take (it passes `freeOk` today, coach.ts:342).

**What a verdict is not.** `ok: false` in mode `'plan'` means "do not put it in front of the learner now". It never hides the item from browse (E1), never removes progress, never changes a status, and never writes anything.

### 15.3 The prerequisite graph

**One graph covers every family in every course.** Module: **`src/engine/offer/graph.ts`** (new), data in `src/engine/offer/edges/*.ts`. It replaces every prerequisite table in §15.3.2.

```ts
export type NodeId = string;
export interface EdgeFrom { node: NodeId; pick?: string }   // pick: a regex source on the spec kind (as graph.ts today)
export interface PrereqEdge {        // = graph.ts (0.151.0) plus `class`, `when` and the 'same' key rule
  to: NodeId;                          // the item that waits; a trailing `*` = every level of the family
  except?: NodeId[];                   // levels a `*` target leaves out
  from: EdgeFrom[];                    // any one of these meets the edge (OR); several edges into one node are AND
  kind: 'explicit' | 'default-chain' | 'variant';
  class: 'musical' | 'flow';           // §15.3.1 "Classes"; default-chain edges carry 'flow' for the record but follow their own evidence rule
  keys?: 'same' | 'same-or-transfer' | { any: number };  // keyed sources: §15.3.1 "Keys"
  group?: 'major' | 'minor';           // the edge holds on this row only
  appliesTo?: { options?: number[]; kind?: string; notKind?: string; tag?: string };  // the Harris / HS per-option edges
  when?: 'area-level-null-or-0';       // a conditional edge (BEGINNER_PREREQ)
  source: EdgeSource;                  // where it came from (§15.3.2), for the guard and the "Why?" line
  reason: string;                      // one line
}
export const PREREQ_EDGES: readonly PrereqEdge[];
export const FAMILY_ORDER_MODE: Record<FamilyId | `topic:${string}` | `measured:${string}` | `game:${string}` | `vocal:${string}`, 'default-chain' | 'explicit'>;
export function edgesInto(n: NodeId): readonly PrereqEdge[];
export function edgeMet(e: PrereqEdge, learner: OfferLearner, key?: number): boolean;
```

#### 15.3.1 Rules

- **AND of edges, OR inside an edge.** pathPrereq.ts lists (every listed prerequisite) become one edge each; `cadPrereqOf`'s returned array ("any one of which", keyIndex.ts:682) becomes one edge with several sources.
- **Classes (every edge has one; guard `og-edge-class`).**
  - **`musical`**: rows 1 (harmony flow), 2 (Harris), 3 (HS), 13 (`LADDER_AFTER` / `LADDER_WAITS`), 21 (the rubato variant), the owner-named edges below (substitutions, scale → arpeggio, triad → 7th → extension), and **every row 8, 12 or 16 entry whose source is a measured playing node** (`tech:`, `vocal:`, `licks:`, `transcribe:`), e.g. `licks:keys:1` ← `tech:jazz-1`, `rep:drums:shuffle` ← `tech:d-shuffle-2`, `vocal:2304` ← … (by its source kind);
  - **`flow`**: every row 8, 12 or 16 entry whose source is a concept (`lesson:`, `topic:`), e.g. `topic:harmonize:1` ← `topic:function-ear:1`, `topic:voicings:1` ← `lesson:inversions`, `topic:figured-bass:1` ← `topic:roman-numerals:1`; row 9 (`BEGINNER_PREREQ`), row 10 (games: a game never counts toward a level, so its waits are order only, whatever their source kind), row 17 (`SUB_PREREQ`);
  - **precedence:** (1) the **`OWNER_MUSICAL`** table (`edges/ownerMusical.ts`), always `musical`. **Its v1 contents** (the owner-named concept pairs already in pathPrereq.ts): `topic:seventh-chords:1` ← `topic:triads:1` (:27); `topic:extensions:1` ← `topic:seventh-chords:1` (:32); `topic:borrowed-ext:1` ← `topic:progressions:3` and ← `topic:seventh-chords:1` (:34, two edges); `topic:jazz-chains:1` ← `topic:jazz-changes:2` (:101); `topic:reharm-spot:1` ← `topic:jazz-changes:2` (:102); `topic:polychords:1` ← `topic:extensions:2` (:109): **7 pairs**. The OG-1 content audit appends the drill pairs (substitution levels, scale → arpeggio, triad → 7th → extension drills), each listed by (target, source) with its row in the audit doc; those drill pairs apply in drill selectors from OG-2b (§15.2 (b)); (2) the row; (3) the source kind. `kind: 'default-chain'` edges are exempt from the class rule (their own evidence rule applies). An OR edge whose sources are of both kinds is `musical`. So `og-edge-class` checks `OWNER_MUSICAL` first, then the row and source kind, and fails on a mismatch or a missing class.
- **Keys.** "The source closed in key k" = every item of the source (its `pick`) closed in k (`closedIndex`; `prereqEstablished`, keyIndex.ts:668, becomes this lookup and its "approximation" TODO, :657–667, is closed by this definition). **Each source of an edge is counted on its own**, as `cadPrereqMet` does (keyIndex.ts:723–732): an edge is met when **one** source meets the key rule by itself.
  - **For a keyed target** (a rung in key k, a lick in key k): `'same'`: the source is closed in k; `'same-or-transfer'` (the default for keyed edges): closed in k, or in `CAD_TRANSFER_KEYS` = 2 other keys (keyIndex.ts:721); `{ any: n }`: closed in n keys, any (`HS_PREREQ_KEYS` = 2, keyIndex.ts:640).
  - **For a non-keyed target** (a path step, a technique node, a level in a hub or the coach with no key chosen): a keyed edge is met when the source (its `pick`) is closed **in ≥ 2 keys, any**; **for an edge with no `pick`**, also when the source level's own closing rule holds (§5.1 for a ladder step: its level closed, `levelDone`, plan.ts:228). **An edge with a `pick`** (row 1's picked sources, row 3's `h16-chains`) **is met only when its picked items are closed in ≥ 2 keys, any**; **`levelDone` never meets a picked edge**, because it counts any 3 drills of the level at target (plan.ts:187–198, :228) and ignores the pick and its row (so 3 major drills of `k-cadlib-29` would otherwise open the minor row, and 3 triads-in-inversions drills would open the major `k-cadlib-*` edge without the 7ths). (graph.ts's `keyedMet` uses 1 key today: §15.8.)
  - **Row-free sources.** A source rung that exists on one row only counts for both rows when the edge lists it without `group` on the source (it is the same skill in that key). **Named case (minor 11):** `g-cadlib-13` (T4, both rows; topLadder.ts:272) ← `g-jazz-1` shells (T3, built on the major row) \| `g-cadlib-1` (T5). On the minor row `g-jazz-1`'s shells in key k count, as graph.ts already evaluates them (its `harmonyFlow` lists `g-jazz-1` for both groups), so a source at or below T4 exists on both rows.
- **Default chain (one for every family without explicit edges).** A family, topic, measured-step series, vocal program or game whose `FAMILY_ORDER_MODE` is `'default-chain'` gets, for each level lᵢ, an edge from **the nearest lower level lⱼ of the same series that is available to the learner and whose tier is in [tier(lᵢ) − 1, tier(lᵢ)]**; **when no level is in that window**, from the nearest lower available level of tier < tier(lᵢ). (dailyPlan.ts's `chainOf` today accepts a higher-tier predecessor and has no fallback: §15.8.) It is met by own evidence, level-covered, or, until OG-2b, interim chain evidence (§15.1). **Before OG-2b drill selectors apply no default chain** (row 14; `DEFAULT_CHAIN_OFF_UNTIL_OG2B`); **the path uses it with the legacy floors** as its tiers (`levelTier` as `daLearner` builds it, dailyPlan.ts:121–126: a rung's opening tier, else `styleRungTier`); from OG-2b the tiers are `contentTierOf` everywhere. Level order: `ladderOrder` for ladder steps, the topic's level number for topics, `MEASURED_STEP_LEVELS` order for licks / transcription, the Stage number for games. So a chain never makes an easier item wait for a harder one, never skips an unavailable level (path.ts:1304), and reaches at most one tier down when the family is dense (owner question Q-OG-1). Default-chain edges are level-covered (§15.2 (b)).
- **Explicit families.** A family whose level order is not its difficulty order (`NON_MONOTONE_FAMILIES`, path.ts:759: `g-ctx`, `k-montuno`, `k-indep`, …) or that carries explicit edges for some levels (`k-cadlib`, `g-cadlib`, `cadences`, `harris`, `k-sharm`, `g-harris`, `g-harm`, `g-jazz`) is `'explicit'`: every level either has an edge or is listed in `CHAIN_ROOTS` (an entry level with no prerequisite) with a reason. An explicit family may still use the default chain for some levels by listing them in `CHAIN_LEVELS`.
- **The guard** (`offer-gate-family-coverage`, §15.6):
  - every family in `families()` for every instrument (plan.ts:22), every topic with levels, every vocal program (`VOCAL_PROGRAMS`, path.ts:420), every game with Stages and every measured-step series has a `FAMILY_ORDER_MODE` entry;
  - every `'explicit'` family's levels are each the target of an edge or in `CHAIN_ROOTS`;
  - **no explicit edge points up a tier: at least one live source of every explicit edge has tier ≤ tier(target)** (one reachable source is enough to avoid a deadlock; sources above the target are allowed beside it). Else the content audit fixes a tier. So an Ear prerequisite always has a source at or below the working tier, A-DA-OG can serve it, and §3.2 condition 1 cannot deadlock. The one live case on HEAD, `g-cadlib-13`'s minor row, is closed by the row-free `g-jazz-1` source (above);
  - no cycle (a topological sort of `PREREQ_EDGES` plus the default chains succeeds); no edge points to a node that does not exist.
- **Path-only layout rules are not gates.** `EARLY_PREREQ_BELOW` (path.ts:574), `MAX_NEW_CONCEPTS` (:576), `GAP_STEPS` (:481), the bridge rule (`withBridges`, :589) and `pickLadder` (:1403) are **unit layout** in `buildPath` and stay there. They decide where a step is drawn, never whether it is offered; layout reads its waits only through `edgesInto` (guard `og-layout-reads-graph`, §15.6).

#### 15.3.2 Inventory: every prerequisite mechanism today, folded into the one graph

| # | Mechanism (file:line) | What it does today | In the graph | Parity at OG-0 |
|---|---|---|---|---|
| 1 | `cadPrereqOf` (keyIndex.ts:685) + `cadPrereqMet` (:723), `CAD_TRANSFER_KEYS` (:721) | The harmony flow on piano (`k-cadlib-27` → `-28` → `-29` → every other `k-cadlib` rung; `cadences-2` after `cadences-1` or `k-cadlib-27`) and guitar (`g-cadlib-11` → `-12` → shells `g-jazz-1`, `g-cadlib-1…3` → `-13` → `g-cadlib-4…10`), per row, met in this key or 2 other keys, per source | `edges/harmonyFlow.ts`: explicit, `keys: 'same-or-transfer'`, the picks as `pick` patterns (their `src` strings, keyIndex.ts:689), `source: 'cad'`. **New (minor 7): `cadences-7` (minor deceptive / plagal / Picardy, topLadder.ts:126) ← `cadences-3` \| `k-cadlib-27` with the minor-triads pick (`set:iivi-m-triads~`)**, the minor mirror of `cadences-2`'s edge. **New (v12.11): `g-jazz-4` (drop-2 voicings on a ii–V–I, the guitar "well" taste, courseStart.ts:421–423) ← `g-cadlib-13`** with the inversions pick, as the flow's other drop-2 levels (`g-cadlib-4…10`) wait for it; the audit confirms the level's options are drop-2 over ii–V–I. Families `k-cadlib`, `g-cadlib`, `g-jazz`, `cadences` are `'explicit'`. `g-cadlib-13`'s `g-jazz-1` source is row-free (§15.3.1). Class `musical` | parity (the `cadences-7` edge is an OG-1 delta) |
| 2 | `harrisPrereqOf` (:627), `H_SCALE_OF` (:621) | Harris harmonisation options (`k-sharm-12/14/16/18` options 9–12, `k-sharm-35`; `g-harris-2`, `-7`; `g-harm-9`'s `hl-d24`) wait for their 6th-diminished scale, **in this key only** | `edges/harris.ts`: explicit, `appliesTo` the option, `source: 'harris'`. **OG-0: `keys: 'same'`** (identical); **OG-1: `'same-or-transfer'`** (one key rule) | parity at OG-0; delta at OG-1 |
| 3 | `hsPrereqOf` (:641), `hsPrereqMet` (:651), `HS_PREREQ_KEYS` (:640) | SPEC-SCALE-SWITCHING §2.1: `harris-27` (dominant options after `harris-16`; its m6 twin also after `harris-18`), `harris-28` after `harris-27`'s `h16-chains`, `harris-29` after `harris-28` and `harris-25`, each in ≥ 2 keys, any | `edges/harris.ts`: explicit, `keys: { any: 2 }`, `source: 'hs'` | parity |
| 4 | `rungReady` (:751), 0.150.4 | Applies 1–3 for `keyLadderPicks` (its call :897) and `keyMatrix` (keyMatrix.ts:181) | **Becomes one caller of the gate** (§15.5): its body is `offerSpecs(b.lvl, …, ctx)`; the name may stay as a thin wrapper until OG-3 deletes it | — |
| 5 | `openKeyRungs` `opensAt` (keyIndex.ts:587): `r.min`, `openUntil` (topLadder.ts:453), `jazzShift` (keyIndex.ts:554) | The tier gate of every key rung, on **one** tier for all areas (`matrixTierOf`, todayTech.ts:43, which reads the core scale families only) | **OG-2a: kept as the interim floor** (§15.5). **OG-2b:** (a) per area; `r.min` is the rung's `contentTierOf` (SM §4.1 step 2); `openUntil` stays as availability (0); `jazzShift` is H2's + 2 | — |
| 6 | Tier constants: `LATER_MINS` (topLadder.ts:446), `AEOLIAN_FROM_TIER` / `MELODIC_FROM_TIER` / `MODES_FROM_TIER` (keyIndex.ts:363–370), `MINOR_FROM_TIER` (keyMatrix.ts:45), `CROSS_RHYTHM_FROM_TIER` (crossRhythm.ts:13, `canTrip` keyCoach.ts:698) | Open later rungs, the minor rows and the cross-rhythm variant from a tier | **OG-2a: each kept as the interim floor of its rung or variant.** OG-2b: content tiers in `TIER_OVERRIDE` (SM §4.1) read by (a); the `crossTrip` variant becomes an item variant with its tier | — |
| 7 | `styleRungTier` (keyIndex.ts:327), read by `styleRungs` (:342) and `drumStyleBlock` `candidates` (drumStyleBlock.ts:43–48) | Opens style rungs and drum styled grooves by a tier derived from the level number | **OG-2a: kept as the interim floor** (`styleRungTier(l) ≤ matrixTierOf`). **OG-2b:** replaced by `contentTierOf` through (a) (SM §4.1: "`styleRungTier` never sets a content tier"); afterwards it may only break ties of equal content tier | — |
| 8 | `STEP_PREREQ` = `OWN_STEP_PREREQ` (path.ts:486) ∪ `FLOW_PREREQ` (pathPrereq.ts:166: `EAR`, `JAZZ`, `INSTRUMENTS`, `VOICE_DRUMS`, `THEORY`) | Path step waits (concept before use) | `edges/flow.ts`: explicit, one edge per listed prerequisite, `source: 'flow'`; class by source kind (§15.3.1): concept sources `flow`, measured playing sources `musical` (graph.ts injects these through `ctx.steps` today, without a class: §15.8) | parity |
| 9 | `BEGINNER_PREREQ` (path.ts:524) | `lesson:degrees-135` after `lesson:basics-pitch` while the frontier < 900 | explicit, `source: 'beginner'`. **OG-0: the frontier test kept** (`when` reads the Elo frontier as today); **OG-2b: `when: 'area-level-null-or-0'`** | parity at OG-0; delta at OG-2b |
| 10 | `GAME_PREREQ` = `OWN_GAME_PREREQ` (path.ts:532) ∪ `FLOW_GAME_PREREQ` (pathPrereq.ts:203); `minDiff` in `GAME_STEPS` (path.ts:1820) | A game waits for the step that teaches its concept; `minDiff` keeps some games out of early units | Edges into `game:<id>` (Stage 1), `source: 'game'`. **`minDiff` kept as the interim floor** (OG-2a, against the unit's difficulty as today); OG-2b: Stage 1's `GAME_STAGE_TIER` entry, read by (a) | parity |
| 11 | `minTier` (gameTiers.ts:88, :1163), `tierInfo` open Stage from the game Elo (:1156), `socialInfo` (:1364) and `startTier` (:1185), `tierAllowed` (:1168) | The Stage a game opens at and how far up the learner may pick | Stages are nodes `game:<id>@<n>` in a default chain. **OG-2a: `minTier` and the open Stage kept as the interim floor and cap.** OG-2b: `tierInfo`'s Elo-based open Stage stays the within-ceiling challenge (H10), clamped by (a) through `GAME_STAGE_TIER`; the picker (`tierAllowed`) is E1 inside its cap | parity |
| 12 | `REP_STEP_PREREQ` (path.ts:560) = `REP_PREREQ` (pathPrereq.ts:244) + each tune's own topic levels (`repRefs`) | Repertoire steps wait for their concept | `edges/repertoire.ts`, explicit, `source: 'rep'` | parity |
| 13 | `LADDER_AFTER` (path.ts:479) = `tech:scales-1` ← `tech:k-first-3` + `LADDER_WAITS` (pathPrereq.ts:172) | Ladder levels wait for another family's level on the path | `edges/ladderWaits.ts`, explicit, class `musical`, `source: 'ladder-wait'`; **path only until OG-2b** (as today); **from OG-2b also in the key matrix and every drill selector**, with the measured confirm take (§15.2 (b)) | parity on the path; the drill-selector use is an OG-2b delta |
| 14 | `ladderPrev` (path.ts:1348), `prevLevel` (:1279), `measuredPrev` (:621) | The previous level of a family, of a topic, of a measured series, on the path (whole chain) | The **default chain** (§15.3.1): **on the path from OG-1** (the window replaces the whole chain); **in drill selectors not applied until OG-2b** (the code's form: `DEFAULT_CHAIN_OFF_UNTIL_OG2B` in `daLearner`, dailyPlan.ts:147, :178; equivalent in the matrix by construction, since a chain source's legacy-floor tier ≤ the target's ≤ `matrixTierOf`); from OG-2b everywhere, met also by interim chain evidence until each area's level lands | delta at OG-1 only for the path's window; in drill selectors from OG-2b |
| 15 | `passedBy` (path.ts:1290) | A prerequisite the Elo window passed by no longer blocks | **Kept until a level source exists** (OG-2b); then retired as a prerequisite route and replaced by level-covered (default-chain edges) and `knows` (own evidence) | parity until OG-2b |
| 16 | `PREREQ` (intake.ts:97) | Mini-lesson waits (`sing-home-five` ← `degrees-135`, …) | `edges/lessons.ts`, explicit, nodes `lesson:<id>`, `source: 'lesson'` | parity |
| 17 | `SUB_PREREQ` (scheduler.ts:30), read by `subPriorities` (scheduler.ts:87) and `buildPath`'s `baseOk` (path.ts:1312) | Sub-skill waits (`transpose/pitch` ← `degrees/diatonic`, …) | **OG-0: kept as sub-level edges** (`sub:<skill>/<sub>` nodes, identical semantics: "a sub no step can meet never blocks"); OG-1: expanded to edges between the first topic levels of each sub (`exerciseFor`, scheduler.ts:124), `source: 'sub'` | parity at OG-0; delta at OG-1 |
| 18 | SM `opens-later` (SM §4.5) and H2 §1.7a's area opening rule | Areas far above the learner stay closed | (a): `ceilingOf` returns −1 (OG-2b) | — |
| 19 | Placed steps skipped by `nextStep` / `nextForBlock` (§5.1; workout2.ts:946) and `placedIds` in `taken` (path.ts:1221) | A placed step counts as taken for layout | Layout keeps it. **For the gate a Placed step is not evidence.** **Explicit edges other than playing-source edges (from OG-1):** a successor whose explicit edge points to a Placed **concept** step is served only after that step's quick check passes (`pquick`, topic steps; a lesson by its own replay) or the step closes on its own takes; `path.next` then serves the **confirm of the blocking Placed step** first. **Playing-source edges** (a Placed `tech:` / `vocal:` / `licks:` / `transcribe:` source, e.g. `licks:keys:1` ← `tech:jazz-1`) follow §15.2 (b): met by the Placed source until OG-2b, then by the measured confirm take. **Default-chain edges (from OG-2b, when level-covered exists):** met when the area level covers the Placed step's tier; until then the path's current behaviour holds for them | parity until OG-1 |
| 20 | `keyCoach` stages (A-3 … A-8, B-3 … B-HT … B-6; `stagePassed`, stages.ts:280; AUDIT-KEY-SESSION-FLOW #1–#3), stages inside a vocal level, Encore tempo rungs inside a lick (`phraseRungs`, encore/phrase.ts:254), `melodyPuzzle.nextLevel` (:266), `playbackLevelAt` (instGames.ts:582), `randomTrio` (heroTrio.ts:66) | Steps or content **inside one item** | **Not offer gates**; they stay with their owners. A tier-gated variant (row 6's cross-rhythm) reads (a) | — |
| 21 | Free take before timed takes (0.150.4, rubato-then-tempo; coach.ts:342 `freeOk`, :326 `skilledFree`) | A new item starts untimed | The `variant` edge (§15.2), met by `ItemState.rubato.free > 0` | parity |
| 22 | `JAZZ_OPEN_AT` / `jazzStartWhy` (jazzFold.ts:30, :55), `isJazzStep` in `eligible` (path.ts:938) | Jazz content only with the jazz pack | Availability (0), unchanged | — |

**Musical edges the owner named, as data (verified: owner directive 2026-11-29 / 2026-11-30, AUDIT-KEY-SESSION-FLOW #5):**
- **Plain ii–V–I → inversions → voicings → substitutions and borrowed chords.** Rows 1 and 8 already hold it for `k-cadlib` and the Ear jazz topics (`topic:jazz-chains:1` ← `topic:jazz-changes:2`; `topic:reharm-spot:1` ← `topic:jazz-changes:2`; `topic:borrowed-ext:1` ← `topic:progressions:3`, `topic:seventh-chords:1`). **New (OG-1):** every substitution or borrowed-chord **drill** level (tritone substitution, backdoor, modal interchange; `k-reharm-*`, `k-cadlib` levels whose chart is a substitution, `g-cadlib` / `b-cadlib` substitution options) gets an edge from its instrument's plain-ii–V–I-in-7ths node (`k-cadlib-28`, `g-cadlib-12`) in the same row, `keys: 'same-or-transfer'`. The content audit lists each level it tags.
- **Scales → arpeggios of the same kind.** An arpeggio level gets an edge from the scale level of the same chord-scale kind on the same instrument. The audit pairs them (`scales` ↔ `arpeggios`, `g-scales` ↔ `g-arps`, `b-scale` ↔ `b-chord`). The key rule is owner question Q-OG-3.
- **Triads → 7ths → extensions.** Every 7th-chord level (arpeggio, voicing, Ear topic) gets an edge from the triad level of its family's kind; every extension level (9ths, 11ths, 13ths, upper structures) from the 7th level. Existing instances: `topic:seventh-chords:1` ← `topic:triads:1`, `topic:extensions:1` ← `topic:seventh-chords:1`, `tech:voicings-2` ← `tech:arpeggios-7`, `topic:polychords:1` ← `topic:extensions:2`.
- **Rubato → tempo.** The `variant` edge (§15.2).

**Musical edges that are not clearly standard: owner questions, not built (only verified theory):** Q-OG-3 and Q-OG-4 (§14.2).

### 15.4 The selector registry

**Module:** `src/engine/offer/registry.ts` (new):

```ts
export interface SelectorDef {
  id: SelectorId; file: string; fn: string;            // fn: the function, closure or component binding name
  picks: OfferItem['kind'][];
  allowed: OfferMode[];                                // 'plan' plus the exceptions it may use; never 'browse' for Today, Path, workout, dose, DA, coach
  planned?: true;                                      // not in src/ yet (to build, or outside the scan): the guard skips the existence check and fails once the binding appears without the gate
  inherits?: SelectorId;                               // gated upstream; this one re-asserts its output
  orders?: 'offerRank';                                // uses offerRank as its tie-break (§15.2 (c))
  probe: (l: GenLearner) => OfferItem[];               // §15.6
}
export const SELECTORS: readonly SelectorDef[];
export const OFFER_EXEMPT: readonly { file: string; fn: string; reason: 'shape' | 'layout' | 'in-item' | 'render' | 'grade' | 'data' | 'mock' | 'util' }[];
```

**Every selector below calls `canOffer` (through `offerFilter` / `offerSpecs`) before it returns, with its own `ctx.selector` id, or inherits a gated upstream and re-asserts.** The sites come from grepping src/ (**line bases:** keyIndex.ts, gate.ts, graph.ts, dailyPlan.ts and workout2.ts:1016 at `bdfbb1b5` / `5832afb5`, identical; every other file at `099e8c64`, unchanged on the cited lines) for the catalogue readers and pool producers listed in the guard below, and for functions, closures and component expressions that choose drills, levels, cells, steps, blocks, licks, lessons, tunes, puzzle sets or game Stages. Each function has exactly one id.

| Id | Selector (file:line) | Called from (file:line) | Picks | Allowed | Today → required |
|---|---|---|---|---|---|
| `key.session` | `keyLadderPicks` (drills/keyIndex.ts:883) → `keyLadder` :866, `keySessionLadder` (drills/stages.ts:454); its visit order `nextVisit` (drills/keyCoach.ts:561) inherits | App.tsx:3571; Drills.tsx:570, :866; PracticeKeys.tsx:367 | rungs, warm-up | plan, retained | (b) partial via `rungReady` (:897) → `offerSpecs` |
| `key.matrix` | `keyMatrix` (drills/keyMatrix.ts:171) | todayTech.ts:121, :224, :250; Drills.tsx:518; App.tsx:1585, :1590 | matrix cells | plan, retained | (b) partial via `rungReady` (:181) → `offerSpecs`; (a) per area at OG-2b |
| `key.week` | `keyWeekCoverage` (keyIndex.ts:809), `keyCeilings` (:848) | `keyLadderPicks` (`coverageOf`), key page | the open set the week must cover | plan | **partly gated**: count **only the gated set** (C24), or a week can never complete |
| `today.tech` | `todayTechPlan` (drills/todayPlan.ts:93) with `pickStyleCells` (:47); `todayTech` (ui/todayTech.ts:218); `thawPlan` (todayPlan.ts:215) | App Today; todayTech.ts:234 | plan cells | plan, retained (inherits `key.matrix`) | re-asserts; a frozen plan re-checks every kept cell on thaw (E4 (iii) for cells already started) |
| `today.week` | `pickWeekKey` (keyIndex.ts:203), `keptWeekKey` (todayTech.ts:64), `weekKeyFromMatrix` (todayPlan.ts:139) | Drills.tsx:921 | a key | plan | **partly gated**: chooses among keys whose cells pass the gate (C24; `pickWeekKey` reads `tabDrills` ungated today) |
| `key.tab` | `keySession` (keyIndex.ts:176), `tabDrills` (:160) | PracticeKeys.tsx:306 | drills of a facet tab | plan | none → `offerFilter` |
| `licks.inKey` | `freshInKey` (ui/PracticeKeys.tsx:539) | PracticeKeys.tsx:447 | "now improvise with {lick}" (guitar, bass) | plan | none → gate |
| `coach.start` | `coachStart` (drills/coach.ts:266), the probe (`PROBE_TAKES`, :150) | Drills.tsx:1599, :1613, :2630 | a family's start level | plan | class H (§15.2 (b)): no edges until OG-1 has fully landed; then **today's `coachStart`** (background, skilled and resume rules, placement), except that a start level blocked by an unmet rows 1–3 edge is replaced by the source level the edge names (recursing; another family starts a run there); a source of an unmet edge on that chain is not done until the edge is met, even when `solid`; **every probe step passes (a) and (b)** (a disallowed step is skipped, never probed; for `k-cadlib`, a fresh or a placed-at-4 learner with no cadence takes starts at `k-cadlib-27`); **the warm-up side is an offer too** (coach.ts:275–281 adds `fam.levels[step - 1]` in a clean key): it passes the gate, or the nearest allowed clean level below is used, or none is given; C23 |
| `coach.next` | `coachAfter` (coach.ts:437), `coachTake` (:342) → `ksStart` / `ksAfter` (drills/keyCoach.ts:585, :814) | Drills run | the next level in a family; timed vs free | plan, retained | class H: from OG-1's hub change **the next level is the next level in catalogue order that the gate allows**; with none allowed, **the coach stays on the current level, going through its keys** (as at the top step, coach.ts:664); after a redirected source's edge is met it **returns to the original family's level** (C23); `timed` asks the variant edge |
| `drills.hub` | `currentLevel` (drills/plan.ts:233), `activeFamilies` :240, `candidates` :256, `todayDrills` :266, `planWithFocus` :281, and its helper **`todaysItems`** (drills/ladder.ts:290, called at plan.ts:282, :288) | Drills.tsx:1114, :1334; channelPlan.ts:280 | a family's current level, today's drills | plan, retained | class H: none until OG-1's hub change, then **today's `currentLevel`** (catalogue order from `drillStart`), except that a level blocked by an unmet rows 1–3 edge (no spec allowed on its own row) is replaced by **the source level the edge names (recursing)**; a source of an unmet edge on the chain is not done until the edge is met; a level with some allowed specs is served narrowed; **today's all-done fallback (plan.ts:236) stays**; C23; the hub list itself is E1 at the screen |
| `drills.inKey` | `skillDrillsInKey` (plan.ts:374) | App.tsx:3938, :4790; Drills.tsx:1298 | drills of a family in a key | plan, retained | none → `offerFilter` |
| `drills.techQueue` | `techQueue` (ladderFacts.ts:195) | App.tsx:2035; repertoireDrills.ts:70 | keys of one level | plan, retained | keys only (the level is gated upstream); re-asserts |
| `dose.sight` | `sightDrill` (channelPlan.ts:277), `sightCheckDrill` :313, `sightForToday` :328 | Drills.tsx:476 | a sight-reading drill | plan, retained | none → gate (DA §7) |
| `dose.ear` | `earCheckDrill` (channelPlan.ts:304) | Drills.tsx:3282 | a by-ear drill | plan, retained | none → gate |
| `dose.drumStyle` | `drumStyleBlock` (drills/drumStyleBlock.ts:68; `candidates` :43) | App.tsx:3690 | styled grooves | plan, retained | `styleRungTier` → kept as the OG-2a floor, then (a) |
| `workout.suggest` | `suggestWorkout` (workout2.ts:226), `targetFocusBlocks` :639, `focusBlocks` :923, `preset` :871 | App.tsx:3042, :3367, :3368 | blocks and their targets | plan, retained | none → every block target that names an item passes the gate; DA's planner replaces it (`da.*`) |
| `workout.game` | `workoutGame` (workout2.ts:150) | workout2.ts:404, :460 | a game | plan | rotation by day → gate (Stage via `games.open`; `GAME_PREREQ`) |
| `improv.level` | `improvLevelToday` (workout2.ts:723) over `IMPROV_LEVELS` (charts.ts); **the studio's preselected level** (`useState(IMPROV_LEVELS[3].n)`, ImprovStudio.tsx:184) | App.tsx:4936; ImprovStudio | an improvisation level | plan, retained | none → gate; the default becomes the highest allowed level ≤ `improvLevelToday` |
| `path.next` | `nextIds` (path.ts:1993), `nextForBlock` (workout2.ts:946), `pendingChecks` (path.ts:1966) | Path.tsx:377; App.tsx:1997, :3504 | the next step | plan, retained, test (the Placed quick check) | skips Placed, follows layout → **gate**: the next step passes `canOffer`, else the quick check of its blocking Placed step (§15.3.2 row 19), else the next allowed step |
| `path.game` | `gameForArea` (path.ts:1894) | path.ts:1683–1689 | a unit game | plan | `ready` callback + `minDiff` → gate (`minDiff` kept as OG-2a floor) |
| `path.probe` | `pickProbes` (courseStart.ts:235) | course start; `FirstWeekCard` (CourseStart.tsx:639, App.tsx:4246) | steps to probe | test, plan | E3 for **probe steps** only; its fallback current step (courseStart.ts:249–252) and `FirstWeekCard`'s picks go through `path.next` in `'plan'` |
| `start.taste` | **`tasteFor(c, report, jazz)`** (courseStart.ts:492, over `TASTES` :385, `JAZZ_TASTES` :466, `JAZZ_WELL` :483) | App.tsx:2760, :2863, :4230, :4303; CourseStart.tsx:580 | the first session's taste | plan, test | `'plan'` first; **E3 "A taste of what's ahead" only when the `'plan'` verdict fails** (a self-reported "well" above the flow); credited, no `entered` (Q-OG-6) |
| `start.real` | **`realMusicFor(c, report)`** (courseStart.ts:610, over `REAL_MUSIC` :578) | App.tsx:2789, :4239 | the sessions 1–6 real-music card | plan, test | as `start.taste`: `'plan'` first, the E3 waiver only when that fails; once per course in sessions 1–6, as today |
| `path.testOut` | `testOutSession` (path.ts:2038), `checkpointSession` (:2010) | Path | test-out / checkpoint items | test | E3 |
| `lessons.next` | `nextLessonId` (ui/Home.tsx:87, `LESSON_ORDER`) | Home.tsx:110 (Home rendered at App.tsx:4040) | the next lesson | plan, retained | `LESSON_ORDER` → gate (intake `PREREQ` edges, the lesson's tier) |
| `strengthen` | `strengthenDrills` (pathMastery.ts:219), `strengthenStep` (:265) | App.tsx:3582 (`strengthenStep`), :3676, :3830 (the classic workout's strengthen block) | review drills, a step | retained, plan | **gated since 0.151.2** (`d05360f9`), **per row since 0.151.3** (`66b2b2e0`: `strengthenGate`, pathMastery.ts:243–270, splits each level by `rowAdmitsSpec` per row, :253, and calls `rungReady(…, 'strengthen')` per row, :263). **Its unit is the drill item** (a level drill in one key), so the per-drill test (`itemStatus` closed and `cellDue` ≤ today, pathMastery.ts:258) **is** the E4 (i) decision for it: a closed, due drill goes through E4 (i) (`e4: 'due-closed'`); **every other drill goes through `'plan'`** with rows 1–3 (`rungReady`): new keys of an opened level, and every drill of a Placed (`tested`) or level-ticked step not closed on its own takes (`strengthenDrills` takes every `doneState` step, `done` \| `mastered` \| `tested`, pathMastery.ts:38, :211–212). **Each drill is judged on its own row** (from its spec), as 0.151.3 does. Code: C26 (rows and the selector id done in 0.151.3; the `e4` path remains) |
| `review.lesson` | `reviewLesson` (adaptive.ts:274) | App.tsx:1476, :1480 | review questions | retained, plan | E4 (i) for due questions; anything else in `'plan'` (Ear exercises below the working tier pass (a) anyway) |
| `review.dueClosed` | `dueClosed` (todayPlan.ts:85) | `todayTechPlan` :99 | closed cells due | retained | E4 (i) |
| `legacy.workout` | `planWorkout` (workout.ts:69), `weakestSkills` :45, `recommendFor` (recommend.ts:47), `subPriorities` / `exerciseFor` (scheduler.ts:87, :124) | Extras.tsx:56; App.tsx:1673, :3455, :4672; SkillMap.tsx:202 | lessons, topics | plan | Elo windows + `SUB_PREREQ` → gate (or retire with SM's "Recommended next" → DA `lag`, §13 A-DA v12) |
| `daily.sets` | `weeklyPuzzle` (adaptive.ts:326; band from `puzzleBand`), `dailyPuzzle` (progPuzzle.ts:25), `dailySet` (tournament.ts:150) | App.tsx:1487; Asides.tsx:69; Tournament.tsx:58 (the band chips, :54–57) | a shared daily / weekly set at a band | plan, browse (the band chips) | the set is shared (one board per day), so items are not filtered per learner: **the gate picks the default band**: the highest band whose (area, tier) is allowed, through the audited table **`BAND_TIER`** (each `DailyBand` / puzzle `Band` → its `EAR_TIER` area and tier, SM §4.1 basis rules); the learner's chip choice is E1 |
| `games.open` | `tierFor` closure (App.tsx:2895–2901: `tierInfo` plus `forced` for a path step or a friend challenge); `tierInfo` (gameTiers.ts:1156) at Arcade.tsx:911 | every game run; the Arcade | the Stage a game opens at | plan, browse (Arcade picker; a friend's challenge link), retained | Elo → the opening Stage passes the gate (OG-2a: `minTier` and the open Stage as floor and cap); a path game step's `forced` Stage is `path.next`'s gated step; a friend challenge's forced Stage is E1 |
| `games.social` | `socialInfo` (gameTiers.ts:1364), `startTier` (:1185) | Tournament.tsx:224, :323 | the duel / ghost Stage | plan, browse (the Stage chips) | as `games.open` |
| `licks.today` | `todaysLick` (vocab.ts:192), `lickPool` (:56), `vocabPool` (:65) | App.tsx:2158; keyIndex.ts:603 (block G) | a lick of the day; block G licks in every key | plan, retained | none (block G: every lick of the pool, `min: 0`) → gate (`LICK_TIER`, the lick step edges); own captured phrases: Q-OG-5 |
| `licks.due` | `duePhrases` (encore/connect.ts:132), `nextLickKey` (licks.ts:614), `reviewKey` (licks.ts:721), `nextKey` (encore/phrase.ts:566) | Encore.tsx:210, :1446; EncoreToday.tsx:23 | due phrases, a key | retained, plan | E4 for phrases entered; a new phrase passes the gate |
| `encore.featured` | **`pickTodayPhrase`** (ui/encore/FeaturedToday.tsx:31) and `pickFeatured` (encore/community.ts:442) | FeaturedToday.tsx:62 (Today's featured card); `pickFeatured` only from cloud/challengesMock.ts:242 (a mock) | a friend's shared phrase, else the week's | plan | none → gate (the phrase's `LICK_TIER`); a phrase a friend sent the learner directly is E1 |
| `repertoire.next` | **`repGoal`** (repertoire.ts:410), **`repGoalFor`** (repStyleGoal.ts:29) | TodayCards.tsx:73; App.tsx:4237, :4241; Repertoire.tsx:111 | "Next repertoire goal · Next: {piece}" | plan | walks tier 1 → 4 with no level check → the next piece is the first allowed piece in its walk |
| `repertoire.due` | `repDueKey` (repLibrary.ts:345), `tuneLadderStatus` (tuneLadder.ts:88) | Repertoire, Today | a due piece; a tune step | retained, plan | E4 for pieces entered; a new tune step passes the gate. `libraryFor` (repLibrary.ts:101, Repertoire.tsx:112) is E1 |
| `teacher.today` | `teacherToday` / `withTeacher` (workout2.ts:746, :769); **`focusSuggestions`** (cloud/teacher.ts:183, student side) | App.tsx:2995, :3049, :1074 | assigned items; a teacher's style-focus suggestion | teacher | E2. **The forms the app adds to an assigned drill** ("forms of the same scale in the same key", App.tsx:1585–1593 over `keyMatrix`) are not the teacher's choice: they run in `'plan'` under `key.matrix` (gated), with SP §2.6's "at most 2 tiers up" from the assigned rung as their ceiling |
| `ai.tilt` | `proposeTilt` (aiTilt.ts:88), `tasterNudge` (:145) | CoachTilt.tsx:32–33 | an area share; a style taster | plan | shares are not items; a taster that opens an item passes the gate |
| `ai.coach` (planned) | the AI card / weekly answers (supabase/functions/toneturn-ai, outside the scan) | cloud/ai.ts | free text | plan | the model never links an item; any action button the client attaches resolves through `canOffer` |
| `da.concept` | DA §3.6 concept line: **built in 0.151.0 as `conceptStepOf`** (workout2.ts:1016) | Today | a concept step | plan, test (the confirm check) | gated in 0.151.0 for flow edges; needs the classes, the tick bits and the confirm route (§15.8) |
| `da.earPath` (planned) | DA §3.6 Ear segments' new-item slot | Today | Ear path steps | plan (inherits `path.next`) | re-asserts |
| `da.coverage` | the new daily workout's matrix picks (src/ui/dailyPlan.ts:210, 0.151.0) and, with phase E, the A-DA-COV Ear picks (§3.2, §14.1, planned) | Today; Ear sessions | cells; Ear exercises of the working tier | plan, retained | gated in 0.151.0; its `'retained'` uses "played" instead of `entered` (§15.8) |
| `da.dose` | DA's family dose, Touch dose, Time carrier, sight and ear doses, H block (SM §6.2), rotation slot, the Q17 placed-tier cells, the check pass: **the family dose is built** (dailyPlan.ts:242, 0.151.0), the rest planned | Today | drills, cells | plan, retained | → the gate; due checks, the check pass and Q17 cells are E4 (i)–(ii) |
| `level.test` | `nextStep` (drills/levelTest.ts:728); the Ear level test (SPEC-PLACEMENT, planned) | level test | steps above | test | E3 |

**46 selectors** (v12.9: + `start.taste`, `start.real`; five rows carry `planned`: `ai.coach`, `da.earPath`, and the planned parts of `da.coverage`, `da.dose` and `level.test`, which the guard checks for existence only once their bindings appear). v12.7's `key.open`, `path.build`, `rotation.scale` and `improv.challenge` move to `OFFER_EXEMPT` (they offer nothing themselves; minor 8): `openKeyRungs` (keyIndex.ts:557) and `matrixShape` (keyMatrix.ts:118) are **`shape`** (availability and tiers; the gate runs on their output); `buildPath` (path.ts:1189) with `pickLadder` (:1403) is **`layout`** (guard `og-layout-reads-graph`); `pickScale` (rotation.ts:351; its `tier` argument must be the area's ceiling) and `stepChallenge` (improvCoach.ts:22) are **`in-item`**. Also exempt: catalogue builders (`stepCatalogue`, `families`, `topRungs`, `ladderRungs`, `laterRungs`, `styleRungs` as data: `data`), item-internal generators (`playbackItem`, `voicingItem`, `walkChart`, `sightMelody`, `harmPlan`, `randomTrio`, …: `in-item`), analysers and graders (`*Analyze.ts`, `diagnose/**`: `grade`), `piece/coach.ts` `nextTask` (:282, a step inside a piece the learner chose: `in-item`), `featuredOf` (cloud/challengesMock.ts:237: `mock`), the level-test search internals, `measure/sim/**` and tests.

**Guard `offer-gate-registry` (CI).**
1. **Static scan** (`tests/guards/offerGate.test.ts`, on `tests/guards/ast.ts`, §9; oxc via `rolldown/parseAst`, **no type information is used**):
   - **Scope:** `src/**/*.{ts,tsx}` (except `measure/sim/**`), **every function declaration, function or arrow expression bound to a name** (`const` / `let`, object property, class method, a `useMemo` / `useState` initialiser inside a component), exported or not.
   - **Trigger A (catalogue readers that pick):** the body references, by import-resolved identifier, a catalogue accessor or pool producer: `families`, `familyById`, `CAT`, `GCAT`, `stepCatalogue`, `TOPICS`, `GAME_STEPS`, `REPERTOIRE`, `repertoireFor`, `IMPROV_LEVELS`, `LESSON_ORDER`, `EAR_TIER`, `LICKS`, `LICK_LIBRARY`, `lineLicks`, `lickPool`, `vocabPool`, `libraryFor`, `VOCAL_PROGRAMS`, `ladderRungs`, `laterRungs`, `topRungs`, `openKeyRungs`, `tierInfo`, `socialInfo`, **`TASTES`, `REAL_MUSIC`, `JAZZ_TASTES`, `JAZZ_WELL`, `ALL_TASTES`, `CHALLENGES`** (v12.9), **and** derives a value from it by a selection: `.filter(`, `.find(`, `.sort(`, `.slice(`, an index (`[i]`, `[0]`, a computed member), `Math.random` or a `seeded` / `rng` call. A plain read (render a whole list, count, look up by a given id) does not trigger.
   - **Trigger B (pool-parameter selectors):** a parameter whose **name** is in `POOL_NAMES` (`pool`, `cells`, `cands`, `candidates`, `licks`, `fams`, `levels`, `steps`, `blocks`, `entries`, `view`) **and** a body that selects from it syntactically: a call of `.filter(`, `.find(`, `.sort(`, `.slice(`, `.reduce(` or an index `[0]` on that parameter, or `Math.random` / a `seeded` / `rng` call.
   - **Trigger C (callers that pick):** a call of a registered selector whose result is indexed (`[0]`, `.find(`, `.filter(`) inside the same binding: the binding is a call site that picks, and must be listed as that selector's call site or be its own selector.
   - Each triggered binding must be in `SELECTORS` (as `fn` or a listed call site) or in `OFFER_EXEMPT` with a reason. **`SELECTORS` entries must exist** (unless `planned`), not necessarily trigger (some, like `proposeTilt`, `keptWeekKey`, `pickTodayPhrase`, `weeklyPuzzle`, `dailyPuzzle`, read no trigger name); **`OFFER_EXEMPT` entries must exist and still trigger** (a stale exemption fails). Each `SELECTORS` binding's body (or one registered helper it delegates to) calls `canOffer`, `offerFilter` or `offerSpecs`, or has `inherits` and calls `assertOffered`.
   - **Exemptions by file glob, with a reason**, keep the list workable: `src/engine/drills/*Analyze*.ts`, `src/engine/diagnose/**`, `src/audio/**`, `src/engine/measure/**` (`grade`), render-only component files that list a whole catalogue for browsing (`render`, each named), generator modules (`src/engine/drills/generate*.ts`, `*Drills.ts` item builders: `in-item`). **Expected size:** the scan is first run in report mode at OG-0; the exemption list (globs and names) and its count are committed with that run, and §15.4 records the count. A rough grep on HEAD finds the trigger names in about 213 files and the pool pattern about 309 times in 131 files, most of them inside the glob classes above.
   - **The honest limit:** an inline pick written directly in JSX (an expression with no named binding, such as `{list[0] && <Card …/>}`) is not seen by the scan; it is caught only by the runtime backstop (2).
2. **Runtime backstop** (dev and tests only; tree-shaken in production):
   - every selector returns through `assertOffered(selectorId, out, toItem, learner)`. `canOffer` stamps each verdict in the snapshot memo (`<selector>|<nodeKey>|<mode>`); `assertOffered` throws in dev and fails the test when an output item has no stamp in that snapshot, has `ok: false`, or used a mode its `allowed` list lacks;
   - **every item card component** calls `assertShown(item)`: `RepGoalCard` (TodayCards.tsx:70), `ExamPrepCard` (:38), `PitchMemoryCard` (:98), `FeaturedPhraseCard` (encore/FeaturedToday.tsx:42), `EncoreTodayCard` (encore/EncoreToday.tsx:20), `MissionCard` (Arcade.tsx:244), the game tiles of `PlayScreen` (Arcade.tsx:861), the step nodes of `PathView2` (Path.tsx:296), `CourseStartHero` (CourseStart.tsx:577), `FirstWeekCard` (:639), the real-music card (App.tsx:4239), and the plan-cell rows of Drills.tsx's Today technique list. It passes when a stamp for the item exists in the current snapshot, when the card renders inside an **`<OfferBrowse>`** context (E1 screens wrap their lists in it), or for a taste card with its E3 stamp. **A static check** (`og-cards-assert`) verifies each listed component calls `assertShown`, and the list is closed: a new component that renders an `OfferItem`-shaped prop must be added. This catches inline JSX picks.
   - In production no stamps are written and both functions return their input unchanged.
3. **Fixtures:** a fake selector reading `families()` without the gate fails (1); a `.tsx` closure taking `cells` and returning `cells[0]` without the gate fails (1); a selector that gates but returns a filtered-out item fails (2); a card rendering an unstamped item outside `<OfferBrowse>` fails (2); a selector removed from the code but left in `SELECTORS` fails (1).

### 15.5 Migration from today's scattered gates

| Phase | Content | Guards (fail mode unless stated) |
|---|---|---|
| **OG-0** | `offer/gate.ts`, `offer/graph.ts`, `offer/registry.ts`, `edges/*.ts` holding rows 1–3, 8–13, 15–17 of §15.3.2 **with today's semantics** (Harris `keys: 'same'`, `BEGINNER_PREREQ` on the Elo frontier, `SUB_PREREQ` as sub nodes, `passedBy` kept); `canOffer` with (0) and (b) only; (a) returns `ok`. No behaviour change | `offer-gate-graph-parity` (parity on rows 1, 2, 3, 8, 9, 10–13, 15, 16, 17; the expected deltas listed at OG-1 and OG-2b are not in it); `offer-gate-family-coverage` report mode |
| **OG-1** | **Callers switch:** `rungReady` → `offerSpecs` (keyIndex.ts:751; callers :883, keyMatrix.ts:181); `buildPath`'s `stepPrereqs` / `baseOk` / `prereqIdsOf` (path.ts:1265–1325) read `edgesInto`; `subPriorities` reads the graph; every §15.4 selector wraps its output in `offerFilter` + `assertOffered`; the tick source and `entered` records (§15.1) are written and migrated. **Expected deltas:** Harris → same-or-transfer (row 2); the default chain on the path's window (row 14); the `g-jazz-4` edge; sub edges expanded (row 17); the `cadences-7` edge and the audit's owner-named edges; row 19's explicit-edge branch | `offer-gate-registry`; `offer-gate-family-coverage` (with the no-upward-edge rule); `og-cadlib-first`; `og-path-own-evidence`; `offer-gate-exceptions`; `og-layout-reads-graph`; `keySessionFlow.test.ts` unchanged and green |
| **OG-2a (interim; lands together with OG-1, because callers switch at OG-1 and `learner.floors` must exist then)** | **(a) runs on the legacy floors, nothing is retired** (`learner.floors`): key rungs: `opensAt`'s `r.min − jazzShift ≤ matrixTierOf` (with `plus2` evaluated per selector as today: `keyLadderPicks` passes items, the matrix does not, keyIndex.ts:589–592) and `openUntil`; option narrowing by `pickAt(sp, t)` (topLadder.ts:221); the tier's warm-up from `warmOf(inst, minor, t)` (keyIndex.ts:397); the minor rows from `MINOR_FROM_TIER`; later rungs from `LATER_MINS` / `*_FROM_TIER`; the cross-rhythm variant from `CROSS_RHYTHM_FROM_TIER`; styled rungs and drum grooves: `styleRungTier(l) ≤ matrixTierOf`; **path games** (`gameForArea`): `minDiff` against the unit difficulty (`workoutGame`, workout2.ts:150, has no `minDiff` today and gets none); Arcade and social games: `minTier`, the open Stage and `tierAllowed`; everything else: no ceiling (as today). `openUntil`, `pickAt` and `warmOf` stay **inside the shape** (it is keyed by tier); style focus, jazz and block G licks become **filters after the shape** (§15.6) | `og-interim-floors` (a beginner drummer gets no styled groove above `styleRungTier` 0; a T5 pianist gets no cross-rhythm variant; a Time Level 3 pianist at core tier 3 with `k-rhythm` current level 13 gets that level in the Time dose (C18); drill selectors apply no row-13 edge, so the `jazz-1`, `voicings-2` and `control-11` sets equal today's; a path game with `minDiff` 1050 is not in a unit below it; every legacy floor gives the same set through the gate as before (class H and D selectors apply no edge before OG-1's hub change, so their sets equal today's; **`strengthen` is excluded**: it is gated since 0.151.2); **a learner placed at T5 by the level test, with no takes, gets the same hub current level, the same coach start and the same matrix rungs through the gate as before OG-1**, the default chain notwithstanding, **except where today's current level is blocked by an unmet rows 1–3 edge after OG-1's hub change**: then the source level the edge names is served, recursing (C23; `k-cadlib-27` for a placed-at-4 pianist; `og-cadlib-first`'s placed variant). Every family with no edge keeps exactly today's hub current level and coach start) |
| **OG-2b (with PM phase 1 / SM Stage A for instruments and voice, phase E for Ear)** | (a) switches to `ceilingOf` area by area, as each level source lands. **Only then** are the floors replaced: rows 5, 6, 7, 10 and 11's floors give way to `contentTierOf` / `TIER_OVERRIDE` / `GAME_STAGE_TIER`, after `og-interim-floors` shows each new tier is ≥ its old floor or the audit states the change. `passedBy` retires (row 15), `BEGINNER_PREREQ` reads the area level (row 9), row 19's default-chain branch switches on. `GAME_STAGE_TIER`, `LICK_TIER`, `REP_TIER_T` are audited | `offer-gate-tiers-complete`; `og-level2-never-t8`; `offer-gate-property` (its tier assertion per area from the day that area's level source lands; its prerequisite assertion from OG-1) |
| **OG-3** | Delete `cadPrereqOf`, `cadPrereqMet`, `harrisPrereqOf`, `hsPrereqOf`, `hsPrereqMet`, `prereqEstablished`, `rungReady`, `H_SCALE_OF`, `PrereqMemo` (keyIndex.ts:620–762); `FLOW_PREREQ`, `LADDER_WAITS`, `FLOW_GAME_PREREQ`, `REP_PREREQ` leave pathPrereq.ts (the file becomes `edges/flow.ts`); `OWN_STEP_PREREQ`, `BEGINNER_PREREQ`, `OWN_GAME_PREREQ`, `LADDER_AFTER`, `STEP_PREREQ`, `GAME_PREREQ`, `REP_STEP_PREREQ` leave path.ts; `SUB_PREREQ` and `PREREQ` (intake.ts:97) move to `edges/`; the legacy floors leave `learner.floors` | G1-p: no import of those names outside `src/engine/offer/` |

**The 0.150.4 patch, mapped.** `rungReady` (keyIndex.ts:751) is a correct but partial gate in the wrong place: it joined the two key selectors and left every other selector ungated. Under §15 it is **one caller of the gate**: OG-1 replaces its body with `offerSpecs(b.lvl, { kind: 'rung', inst, fam: b.rung.fam, levelId: b.rung.id, root, group }, learner, { selector: 'key.matrix' | 'key.session', mode: 'plan', … })`, and OG-3 deletes the name. Its fixture, "fresh, any key, T2–T8: the only cadence rung the session can serve is ii–V–I in root-position triads" (keySessionFlow.test.ts:130), runs over **every** selector in `og-cadlib-first` (§15.6).

**Behaviour changes, stated (no users, memory no-active-users), with the phase that brings each:**
- **OG-1 (with OG-2a):** a course-start taste or real-music item above the ceiling or past an unmet edge is shown as a labelled E3 sample, credited but not entered (Q-OG-6); a musical prerequisite on a **concept** source closed only by the level rule is confirmed once (a quick check) before its successor; playing-source musical edges other than rows 1–3 keep today's behaviour exactly (none in drill selectors; the path's as today); a placed learner confirms a Placed **concept** prerequisite step before a successor on an explicit edge is served (row 19); **the hub and the coach enforce rows 1–3, shipping only together with their source-family serving (C23)**: a guitarist who played the "well" `g-jazz-4` taste is served `g-cadlib-11` / `-12` in the hub, never an empty plan; a due review of a closed cell is served whatever its edges (E4 (i)); Harris option prerequisites accept the two-other-keys transfer (row 2); drill selectors apply no playing-source edge (row 13 stays path-only, as today); the default chain changes only the path's window; drill selectors apply no default-chain edge until OG-2b (row 14); the coach starts and climbs only on allowed levels; `cadences-7` waits for a plain minor cadence; every Today card, path step and game opening is gated.
- **OG-2b:** playing-source musical edges (row 13, the playing-source row-8 / row-12 entries, the audit's drill `OWNER_MUSICAL` pairs) apply in drill selectors too, with the measured confirm take (E3), per area; the default chain bites in the matrix and hubs as interim evidence retires; a Harmony, Comping or other non-technique rung opens on its own area's ceiling instead of the technique tier (a strong scale player with no Harmony evidence starts Harmony at its first tier, as H2 §1.3 already specifies); the legacy Elo `passedBy` no longer opens a step; the legacy floors give way to audited content tiers.
- **OG-2a changes nothing**: every existing floor stays as an input to the gate.

### 15.6 Tests

| Guard | Check | Fail mode from |
|---|---|---|
| **`offer-gate-property`** | below | OG-1 (prerequisites); OG-2b per area (tiers) |
| **`og-cadlib-first`** | On every selector that can return a `k-cadlib` / `g-cadlib` / `cadences` rung, any key, **both rows**, a Harmony ceiling (OG-2b) or a technique tier (OG-2a) of T2–T8, and a learner with **no cadence takes at all** (so no entered cadence item, E4 (iii)): the only cadence rung offered is the flow's entry (`k-cadlib-27`, `g-cadlib-11`; `cadences-1` / `cadences-3` at T0–T1). **The 0.150.4 trigger:** `k-cadlib-3` is never offered by `key.matrix`, `today.tech`, `key.session`, `coach.start`, `coach.next`, `drills.hub`, **`strengthen`** (from 0.151.2 for `strengthen`; from OG-1's hub change for the class H ones), `path.next` or `da.concept` before `k-cadlib-29` is closed in that key or in 2 other keys (any key, ≥ 2, for the path's non-keyed step). **Placed variant:** a pianist placed with `drillStart['k-cadlib'] = 4` and `tech:k-cadlib-*` steps `tested`, with no cadence takes, gets `k-cadlib-27` from the hub and the coach and no `k-cadlib-3` / `k-cadlib-4` from `strengthen`, the hub or the coach. **Split-row variant:** (a) **`strengthen`:** a placed pianist with `tech:k-cadlib-1` tested and `k-cadlib-27…29` major picks only closed in C gets major-cadence drills of `k-cadlib-1` in C and no minor-cadence drill; (b) **the hub and the coach:** a pianist with **no `drillStart['k-cadlib']`** (or one placed at 4, using `k-cadlib-4`, whose guide tones include `m-tritone-sub`, `m-plagal`, `m-flat-six-seven`) and `k-cadlib-27…29` **major picks closed in 3 keys** and no minor take gets major-cadence specs of `k-cadlib-1` (or `-4`) and **no minor-cadence spec, nor anything minor of `-28` / `-29`**: the minor row stays blocked (a picked edge is never met by `levelDone`); (c) a pianist with **`k-cadlib-27` and `-28` closed on both rows in ≥ 2 keys**, and of `-29` **only the triads in inversions at target (not closed)** in 3 keys: the hub and the coach serve **`k-cadlib-29`** (as a level, so its 7ths in inversions and its triads), and **nothing of `k-cadlib-1…26`**. All as `key.session` and `key.matrix` already decide. **Legacy variant:** a learner with a pre-0.150.4 `k-cadlib-3` at learning and no `k-cadlib-29` gets no `legacy` stamp at migration and no `k-cadlib-3` afterwards (§15.1 Entered; E4 (iii) never waives a musical edge) | OG-1 |
| **`og-path-own-evidence`** | A learner whose Harmony is Level 3 from block 7ths, with no `k-cadlib` take and every `k-cadlib` step **of tier ≤ 3** shown ✓ by the level rule (tick bits `level` only): the path, `nextForBlock` and `da.concept` never serve `tech:k-cadlib-1…26` (the cadence edges, rows 1–3, are enforced on own evidence from OG-1, and technique nodes are not served on the path); `key.matrix` / `key.session` / `coach.*` serve `k-cadlib-27`, the flow's entry; after `k-cadlib-27…29` close on own takes the rest may follow. Plus the concept walk: the `topic:extensions:1` learner of §15.2 (b) gets **exactly two confirm checks, `topic:triads:1` and then `topic:seventh-chords:1`**, before `topic:extensions:1` is served; and a learner with `topic:seventh-chords:1` level-ticked but `topic:triads:1` never shown is served `topic:triads:1` as the ordinary next step, with no confirm | OG-1 |
| **`og-flow-level`** | A learner at Ear Level 3 (or Harmony Level 3) whose flow sources (`topic:function-ear:1`, `topic:roman-numerals:1`, `lesson:inversions`, `topic:seventh-chords:1`) are ✓ by the level rule only: the next T4 concept step on a flow edge (`topic:harmonize:1`, `topic:figured-bass:1`, `topic:voicings:1`) is served **at once**; a step whose only blocker is a level-ticked **musical** source is served **after one confirm check** | OG-1 |
| **`og-edge-class`** | every edge has a class, and the class equals the mechanical rule of §15.3.1 | OG-1 |
| **`og-closed-review`** | a closed `k-cadlib-3` cell (closed before 0.150.4, no `k-cadlib-29`) with its FSRS review due is returned by `key.matrix`, `today.tech`, `review.dueClosed` and `da.coverage` (E4 (i)); the same cell at learning, with no `entered`, is not offered | OG-1 |
| **`og-hub-source-family`** | (1) a guitarist who played the "well" taste (`g-jazz-4`, credited, so `g-jazz` is the used family) has a **non-empty** hub plan: before OG-1's hub change it holds `g-jazz-1` (today's behaviour); after it, `g-cadlib-11` (the source level the chain names, C23) or an allowed `g-jazz` level, never an empty plan; (2) a pianist placed with `drillStart['k-cadlib'] = 4` and no cadence takes gets **`k-cadlib-27`** in the hub plan and as the coach start, never an empty `k-cadlib` and never `k-cadlib-4`; (3) a guitarist with `g-cadlib-11` done gets **`g-cadlib-12`**, not `-11` again; (4) **a pianist placed with `drillStart['k-cadlib'] = 12`** (levelTest.ts:130) and `k-cadlib-27…29` done gets **`k-cadlib-12`**, never `k-cadlib-1…11`; with `k-cadlib-27…29` not done, gets `k-cadlib-27` (the edge source) and no other level below 12; (5) **a pianist placed with `drillStart['k-sharm'] = 21`** (levelTest.ts:133) gets **`k-sharm-21`**, not `k-sharm-12`; (6) a pianist working on `scales-4` (not done) stays on `scales-4` (no reordering by tier; `scales-5` sits after it in catalogue order); (7) **across two days, `k-cadlib-27` → `-28`:** a pianist with `k-cadlib-27` `solid` but not closed (one session at the start tempo in 2 keys) **stays on `k-cadlib-27` in the middle of the session** (no promotion; the coach goes through its keys), and **the next day the coach start is again `k-cadlib-27`**, never empty, **and its first keys are day 1's keys at target** (one more day closes them); once `-27` closes (in the keys `-28`'s edge needs), the coach serves `-28`; after `-27…-29` close, the start is `k-cadlib-1`, or `drillStart` when there is one; (8) **across two days, `g-jazz-1` → `g-cadlib-11`:** a guitarist redirected from `g-jazz-1` starts a run in `g-cadlib` at `g-cadlib-11`; with `-11` `solid` but not closed, the next day's coach start is again `g-cadlib-11`; after `-11` closes the class H rule runs again from `g-jazz-1`, which is still blocked, so the run goes to `g-cadlib-12`; once `-12` closes, the coach returns to `g-jazz-1`; a reload in between keeps the way back (`CoachState.origin` saved with the run); (9) **a pianist at `k-sharm-35` with no Harris scale closed** gets `k-sharm-35` without options 9–12 (narrowed, not redirected); (10) **a narrowed level comes back:** that pianist, with `k-sharm-35`'s allowed options done, closes `harris-1` in 2 keys: the hub and the coach serve `k-sharm-35`'s option 9 again (not the next catalogue level), and the level is done only when option 9 is done too by its own drills (`levelStars` ≥ 3 over option 9's drills for the hub; 2 clean keys of them for the coach), with no stored state; (11) **a reload in the middle of a cross-family run** (`g-cadlib-11` reached from `g-jazz-1`) resumes `g-cadlib` drills, and the return lands on `g-jazz-1` (the screen's family follows `CoachState.family`, C23) | OG-1 |
| **`og-strengthen-gated`** | **from 0.151.2** (tests/strengthenGate.test.ts): a placed pianist with `tech:k-cadlib-3` `tested` and no `k-cadlib-29` gets **no** `k-cadlib-3` drill from `strengthenDrills`; a closed `k-cadlib-3` drill whose review is due is still served (E4 (i)); a closed one not due is not; **(4) split row:** a placed pianist with `k-cadlib-27…29` **major picks only** closed in C gets `k-cadlib-1` major-cadence drills in C and **no** minor-cadence drill (`m-ii-v-i`) of `k-cadlib-1` in C; **the same with the major picks closed in 3 keys: no minor-cadence drill in any key** | cases 1–3: 0.151.2; case 4 one-key: 0.151.3 (`66b2b2e0`, done, tests/strengthenGate.test.ts:67–89); **case 4 three-key: behaviour right (per-key, per-row `rungReady`, pathMastery.ts:259–265), test still to write** |
| **`og-taste-labelled`** | a `start.taste` / `start.real` card carries "A taste of what's ahead" **only** when one of its catalogue picks is beyond (the tier ceiling, or an unmet rows 1–3 / `OWNER_MUSICAL` edge, earlier picks counted as met); its takes write `ItemState` / `EarTrial` and XP as usual and **never `entered`**; a beyond pick is not offered by any `'plan'` selector until the gate allows it. **Fixtures:** brand-new learners on **guitar** (`g-chords-2`), **drums** (`d-rock-1`) and **Ear** (`basics-highlow` 1 → `find-tonic` 1 → `basics-highlow` 2) see **no** label; a **guitar "well"** learner with no cadence takes sees it (`g-jazz-4` ← `g-cadlib-13`, row 1); a synthetic `real:` pick is never labelled; a keys "a bit" learner who played the taste (`cadences-1`) is still offered `cadences-1` by `key.matrix` | OG-1 |
| **`og-playing-source`** | **until OG-2b, drill selectors:** a brand-new drummer who played the `d-rock-1` taste has a **non-empty** technique plan (`d-rock-1` in it; `d-first-5` is not required); a jazz-emphasis pianist with no `arpeggios` takes reaches `voicings-2` in the hub plan; the Touch dose keeps `control`'s current level (`control-11` included) with no `k-read-1` evidence; a `voicings-3` in progress before OG-1 stays in the plan. **Path:** a drummer at Level 3 with `tech:d-jazz-1` / `tech:d-latin-1` ✓ by level gets `topic:drum-style:1` (today's path semantics). **From OG-2b:** the drill-selector cases get the source family's item or `voicings-2` after at most one confirm take per source | OG-1 (interim part); OG-2b |
| **`og-cards-assert`** | §15.4 step 2's static card check | OG-1 |
| **`og-level2-never-t8`** | For each course and area, a learner whose **base** is 2 (max(`placedTier`, `rankHW`, `ready`) = 2; no band-ready above it): every item a selector returns in mode `'plan'` has tier ≤ `entryCeiling(...)` and ≤ the area's `cap` (the second non-empty tier above 2, including readiness entry and Ear's grouping; Melody Level 6 works toward L8), and **no item at T8 ever appears** | OG-2b, per area as its level source lands |
| **`og-interim-floors`** | §15.5 OG-2a | OG-2a |
| **`offer-gate-registry`** | §15.4 | OG-1 |
| **`offer-gate-family-coverage`** | §15.3.1, including "no explicit edge points up a tier" | OG-1 (report from OG-0) |
| **`offer-gate-graph-parity`** | §15.5 OG-0 | OG-0, removed at OG-3 |
| **`offer-gate-tiers-complete`** | every offerable item of every course has a `tierOf` and an `areaOf` (SM-MAP-3's rule extended to game Stages, licks, tunes, vocal levels, puzzle sets) | OG-2b |
| **`offer-gate-exceptions`** | E1–E4 only; a `'browse'` verdict with `beyond` renders the label; a `'teacher'` call without `assignmentId` throws; E4 (iii) never returns an item above the area's `cap` and never past an unmet musical edge; E4 (i) (due measurements of **closed** items) and (ii) are never filtered by (a) or (b); a `'retained'` call without `e4` throws; the verdict's `exception` names the E4 kind; no selector whose id starts with `today.`, `path.`, `workout.`, `dose.`, `da.` or `coach.` lists `'browse'` | OG-1 |
| **`og-layout-reads-graph`** | `buildPath` reads waits only through `edgesInto` (an import check: no import of the old tables in path.ts after OG-1) | OG-1 |
| **G1-p** | after OG-3, the deleted prerequisite names are imported nowhere outside `src/engine/offer/` | OG-3 |

**The property test `offer-gate-property`** (`tests/offerGate/*.property.test.ts`, one file per course so vitest's workers run them in parallel; generator in `tests/gen/learner.ts`):

- **Generated learners**, one cell per (course, area, L, placement):
  - **courses:** keys, guitar, bass, drums, voice, ear; **areas:** every v7 axis of the course (SM §2; Ear's 5 plus Improvisation);
  - **L:** null, 0 … top (voice to 7) for the **target area**; every other area at L + δ, δ uniform in {−2 … +2}, clipped;
  - **placement:** none, p = L, L + 1, L + 2 (clipped), and p = L − 1 (a lower re-test, E4);
  - **history, lazily from the seed:** only the items **the selectors under test can return** for this learner are generated (the shape's cells for the matrix family, the path's steps for the path family, …), each by its tier t against L: t ≤ L closed with probability 0.7, learning 0.2, untouched 0.1; t = L + 1 closed 0.15, learning 0.35; t ≥ L + 2 learning 0.05, closed 0.02 (E1 practice); keyed items closed in a random key set of size 0, 1, 2, 3 or 12; every prerequisite edge met or not independently (p 0.5), including the transfer cases; `entered` on the items the history marks as served in `'plan'`; Path facts: own ✓ on a random subset whose prerequisites hold, `'level'` ticks for steps at or below the area level, Placed steps from p, a `pquick` pass on half the Placed steps; Ear: `EarTrial` records so that the working tier is open / ready / unready, and the placed-only case;
  - **settings:** jazz main style on / off, a random style focus, MIDI / mic / no mic, leave-out of singing, classical emphasis, the day index 0–364, minutes 10 / 20 / 30.
- **Assertions,** for every item every selector returns (through its `probe`, in mode `'plan'` plus its allowed exception modes):
  1. **tier:** `tierOf(item) ≤ ceilingOf(learner, areaOf(item))` (OG-2a: the legacy floors), unless the verdict is E2 / E3, E4 (i)–(ii), or E4 (iii) with tier ≤ the area's `cap`;
  2. **prerequisites:** every edge into the item's node is met, with explicit edges met by own evidence only, unless the verdict is E2, E3 or E4 (i)–(ii) (`'retained-due'`, `'retained-q17'`); **for E4 (iii) (`'retained'`), every musical edge is met by own evidence**;
  3. **order kept:** `offerFilter`'s output is a subsequence of its input (the gate never reorders; §15.2 (c));
  4. **stamps:** `assertOffered` passes.
- **Measured costs, v12.8** (HEAD `099e8c64`, before 0.151.0; kept for comparison. The owner's development machine, one vitest worker, a scratch timing test deleted after use; a generated history touches 40 % of the instrument's matrix items, half of them closed):

  | Call | Piano | Guitar | Bass |
  |---|---|---|---|
  | `keyMatrix`, first call at T8 (the shape build) | 2.8–3.1 s | 3.4–4.4 s | 1.0–1.4 s |
  | `keyMatrix`, first call at T4 | 0.6–0.8 s | 0.17–0.23 s | 0.08–0.14 s |
  | `keyMatrix`, warm, empty items | 11–24 ms | 5–6 ms | 2–4 ms |
  | `keyMatrix`, warm, generated history (median / p90) | 298–372 / 321–579 ms | 136–170 / 140–198 ms | 6–7 / 9–13 ms |
  | `keyLadderPicks`, one key at T8 (median / max) | 4.8–6.6 / 15–28 ms | 3.1–3.8 / 4–7 ms | 2.3–3.4 / 4–5 ms |

  `buildPath` (the flow-walk base learner): Ear 286 ms cold / 25 ms warm; keys 87 / 29 ms; guitar 20 / 20 ms; voice 14 / 11 ms; drums 8 / 8 ms. The 3 456 piano cells cover 8 772 items. **The piano warm cost comes from the prerequisite checks**, which scan every `ItemState` once per prerequisite (`Object.values(items).some(…)`, keyIndex.ts:652, :726); `closedIndex` (§15.2) builds that index once per snapshot.
- **Measured costs, v12.9** (HEAD `83beafa3`, **0.151.0 with the gate in `keyMatrix` and `keyLadderPicks`**; same machine and method, two runs; the shape built with `jazz: true` and a 3-style focus, the superset a settings-free shape holds; the warm calls at a tier drawn per learner from T0–T8 against the cached shapes):

  | Call | Piano | Guitar | Bass |
  |---|---|---|---|
  | shape, cold, per tier T0 … T8 (ms) | 122–194, 124–185, 283–475, 590–857, 841–1 288, 872–1 489, 1 182–1 729, 1 434–2 171, 1 551–2 198 | 122–134, 46–55, 108–127, 159–199, 243–305, 290–365, 1 362–1 703, 2 350–3 623, 1 442–2 651 | 80–82, 75–88, 91–115, 96–115, 269–311, 125–160, 195–235, 465–672, 268–349 |
  | all 9 shapes, cold, summed | 7.0–10.6 s | 6.3–8.9 s | 1.7–2.1 s |
  | `keyMatrix`, warm, generated history (median / p90 / max) | 729–796 / 1 982–2 052 / 2 470–2 765 ms | 101–121 / 730–2 072 / 831–2 279 ms | 40–48 / 185–221 / 204–247 ms |
  | `keyLadderPicks`, one key at T8 (median / max) | 6.5–8.0 / 15–20 ms | 5.8–6.6 / 7–8 ms | 2.7–3.0 / 3–4 ms |

  **The warm cost grew with 0.151.0** (piano median ≈ 0.3 s → ≈ 0.75 s, p90 ≈ 2 s): every cell now runs `offerSpecs` → `edgeMet` → `closedIn` → `prereqEstablished`, which builds the source rung per key, and `touched` scans `Object.values(items)`. `closedIndex` (§15.2) is the fix (§15.8).
- **Shape and cache (M4):** the shape (`matrixShape`, keyMatrix.ts:118) is keyed by **instrument, families, tier and rows only** (today's key, keyMatrix.ts:124, also carries `jazzFirst`, the licks and the focus). It holds **every style's block-H rungs, every jazz rung, every option and the tier's warm-up candidates**; `openUntil`, `pickAt` and `warmOf` stay inside it (they depend on the tier only). Per learner, **cheap filters after the shape** apply the style focus (main / also / rest tags), the jazz main style (`jazzShift`'s early opening and the `jazz` rungs) and append block G's licks. The cache holds **32 shapes** (today 8, keyMatrix.ts:138: 3 instruments × 9 tiers = 27), so every learner of an instrument hits one of at most 9 cached shapes.
- **Sizes and CI budget:**
  - **PR (cut further, v12.9):** a **stratified sample of 300 learners** (404 cells: ear 6 × 10, keys 9 × 10, guitar 8 × 10, bass 6 × 10, drums 6 × 10, voice 6 × 9; proportional and rounded to sum to 300: ear 45, keys 67, guitar 59, bass 45, drums 45, voice 39), each run against every selector **except the matrix family**; **the matrix family** (`key.matrix`, `today.tech`, `today.week`, `key.week`, `da.coverage`, `review.dueClosed`, sharing one `keyMatrix` result per learner; `da.dose` and `da.concept` are probed through `daLearner` + `doseLevels` and `conceptStepOf` directly, never through `daPlan`, which builds the matrix first, dailyPlan.ts:204) **runs on 18 learners per instrument, 2 per tier T0–T8** (54 in all); `key.session` runs in 3 sampled keys per instrument learner. **Estimate from the v12.9 costs** (single worker; the warm mean taken as ≈ 1.0 s piano, ≈ 0.5 s guitar, ≈ 0.08 s bass, between median and p90): piano file ≈ 7–10.6 s shapes + 18 × 1.0 s + 67 × ≈ 0.07 s (`key.session` 3 keys, path, the rest) ≈ **30–34 s**; guitar ≈ 6.3–8.9 + 18 × 0.5 + 59 × 0.06 ≈ **19–22 s**; bass ≈ 2 + 1.5 + 3 ≈ **6–7 s**; ear, drums and voice together ≈ 130 × ≈ 0.05 s ≈ **7 s**; **≈ 62–70 s single-threaded, ≈ 35 s wall** (6 per-course files on 4 workers: the piano file is the critical path). **Budget: 60 s wall; the suite fails at 90 s.** The full 300-learner matrix run (≈ 67 × 1.0 + 59 × 0.5 ≈ 97 s for the matrix family alone) **does not fit**, so it moves to nightly. Once `closedIndex` lands (target piano warm ≤ 50 ms), the PR matrix sample returns to every learner of the stratified 300, re-measured before that change.
  - **Nightly:** the **full generator**, 2 learners per cell (≈ 404 cells × 5 placements × 2 ≈ 4 000 learners; piano ≈ 900, guitar ≈ 800), every selector, every key for `key.session`. Estimate from the v12.9 costs: piano ≈ 900 × 1.0 s ≈ 15 min, guitar ≈ 800 × 0.5 s ≈ 7 min, the rest ≈ 5 min: **≈ 27 min single-threaded, ≈ 15 min wall** on 4 workers (the piano file); **budget 30 min**.
  - Seeds are fixed (`seed = fnv1a(course|area|L|p|i)`); a failure prints the seed, the selector, the item, the unmet edge or the ceiling, and a shrunk learner (fewest closed items that still fail).
- **Fixed fixtures beside it:** `og-cadlib-first`, `og-path-own-evidence`, `og-level2-never-t8`, `og-interim-floors`, a Melody Level 6 Ear learner whose picks come from L8's group and never T7 (§3.4), Ear Improvisation (placed-only) offered nothing above its placed tier, a Chord-melody learner at Harmony & voicings T3 offered no Chord-melody item (row 18), a lower re-test learner keeping a T5 item in rotation (E4 (iii)) but offered no new T5 item, and a **closed** item whose prerequisite becomes unmet after a content audit still getting its due review (E4 (i); `og-closed-review`).

### 15.7 Amendment blocks (selection only; each spec points to §15)

**A-DA-OG (SPEC-DAILY-ALLOCATION v16.5).**
- **Every DA pick passes `canOffer`** (mode `'plan'`, selectors `da.concept`, `da.earPath`, `da.coverage`, `da.dose`): the concept line, the Ear segments' path steps, the A-DA-COV coverage picks, the family dose, the Touch dose, the Time carrier, the sight and ear doses, the H block picks, the rotation slot and the `game` block's game and Stage. DA §3.6's "Ready" condition "its prerequisites are met (`STEP_PREREQ` / `FLOW_PREREQ` / `LADDER_AFTER` / `BEGINNER_PREREQ`)" (DA :455) reads **"`canOffer(step).ok`"**.
- **The gate filters; DA orders.** Inside the allowed set DA's own rules decide exactly as before: the coverage order (ascending weighted n_e) with **its random ties**, the concept line's oldest-ready-first, the rotation. `offerRank` replaces nothing in DA.
- **The concept line confirms instead of stalling.** When the next concept step is blocked only by musical edges whose concept sources are `level`-ticked or Placed, `da.concept` serves the confirm check of the deepest such source (§15.2 (b)); flow edges accept level-covered, so a concept whose sources are ✓ by level is ready at once. Playing-source musical edges keep today's semantics until OG-2b. **At OG-2b, DA §3.6 "technique nodes … never served" reads "never served except as a confirm take"** (one 2-minute take, `STEP_MIN`), relayed in §14.1.
- **Coverage picks are already limited to the working tier** (A-DA-COV, §3.2); under §15 the working tier is their ceiling, and each picked exercise also needs its prerequisites ((b)). An eligible exercise whose prerequisite is unmet is skipped by the coverage pick, and **DA serves its prerequisite first** (the source node, by the same least-covered order); the source is never above the working tier, because no explicit edge points up a tier (§15.3.1), so §3.2 condition 1 cannot deadlock. Harness note: `gate17.py`'s coverage cells assume no prerequisite inside E(t); the Ear tiers' internal edges are listed by the OG-1 audit, and a cell with one internal edge is added to the §3.3 matrix before phase E ships.
- **Due measurements of closed cells (FSRS reviews, confirmation looks, the check-pass looks) and the Q17 placed-tier cells are E4 (i)–(ii)**: never blocked by (a) or (b), so a closed cell's review always runs and Q17's sample stays performance-blind. **A not-closed item's due cold check** follows its edges (E4 (iii)): when a musical edge is unmet it is not offered, so it is not due (H2 §1.6) and no miss is recorded.
- DA's H block pick (SM §6.2 "lowest unpassed `contentTierOf` within entry") keeps its rule; the gate supplies "within entry" through (a).

**A-TV-OG (SPEC-TEACHER-VIEW v32.4).**
- **No `canOffer` runs on the teacher's device.** The teacher never holds a student's `ItemState`, ticks or placements (`toneturn_drill_items_get` returns only the caller's own rows, migration 20261213000000:16–31).
- **The student's device writes its ceilings into its daily snapshot digest** in a compact form: **`oc: { [course]: number[] }`**, one small integer per counted area **in SM §2's axis order** (−1 for a closed area). **True size:** 41 counted areas over the 6 courses (keys 9, guitar 8, bass 6, drums 6, voice 6, Ear 6): about **150 bytes** of JSON with every course present, **185 bytes** at worst (every value −1); a learner in one or two courses writes 30–60 bytes. (v12.8's `{ "<course>:<axis>": n }` form would be 1–1.9 KB, as round 14 measured.) **TV §4.3:** a new day-budget row, and `oc` joins the **client drop order** right after "areas not touched today", because a heavy day is already at 8.2 KB against the 8 KB budget. **Disclosure:** TV's disclosure text gains one line, "the highest exercise level the app offers {name} in each area" / "רמת התרגיל הגבוהה ביותר שהאפליקציה מציעה ל{name} בכל תחום", and `tv-disclosure-exact` maps the new leaf `oc`. **What it reveals:** at most H2's ceiling, which is the area level and placement the teacher already sees (A-PM-TV-1) plus two facts derived from exercise detail: whether every exercise one tier up is passed (the + 2 opening) and the band-ready tier (`ready`). TV's privacy floor ("the + 2 line keeps only exercise detail") is stated against that: `oc` shows the resulting tier, never which exercises. It follows the same `can_read` and class rules as the rest of the snapshot.
- **The teacher's assign card** compares the item's static `tierOf` (catalogue data, the same on every device) with the digest's `oc` value for the item's area and shows **"Beyond {name}'s level"** / **"מעבר לרמה של {name}"** when it is higher. It shows **no prerequisite tag**: the "Needs {item} first" line appears on the **student's** side when the assignment arrives (E2, information only). Neither blocks.
- **A teacher's suggestion is E2.** TV §3.3's "Suggestions" (up to 3 prefilled assign cards, the builder in `engine/teacherInsights.ts`, **to build**) are built on the teacher's device from the digest; tapping one makes it the teacher's assignment (E2). The card carries the same "Beyond {name}'s level" tag from `oc`. `focusSuggestions` (cloud/teacher.ts:183, App.tsx:1074) is a **student-side** reader of the teacher's style-focus assignments and sits under `teacher.today` (E2), not under an app selector.
- TV §4.2's writer registry, kinds and session ids are unchanged; §15 adds the `entered` stamp on `ItemState` (a field of an existing synced row) and the tick `src` (A-LT-OG), both writer-registered there.

**A-LT-OG (SPEC-LEVEL-TEST v2.11; SPEC-PLACEMENT v3.12).**
- **The level test, re-tests, the Ear level test (PL), the course-start probes (`pickProbes`), the path's test-out and a Placed step's quick check are exception E3**: their searches probe above the ceiling and past unmet prerequisites by design (LT §2–§3, §5; PL §9).
- **The level test, re-tests and the course-start probes never satisfy a prerequisite**: they write `placedTier` (which moves the ceiling, §15.2 (a)) and Placed steps (not evidence, §15.3.2 row 19). **A passed test-out or `pquick` is a Path ✓ (§5.1) and does** (tick `src: 'test-out'` / `'pquick'`).
- **The durable ✓ records its sources** (§15.1 "The tick source"): LT §6.3's ticks move to the new prefix `ax:all:tickb:8:<k>` with values `yyyymmdd * 64 + srcBits`, merged min(day) / OR(bits); readers union `ax:all:ticked:*` (plain days) and `ax:all:tickb:*`, writers write only `tickb`; **`newlyTicked` also emits a key whose source set grows**, so a `level` step that later passes on its own takes (or its confirm check) is upgraded to `own` / `pquick`; LT §6.3's writer filter (`!everTickedOf(p).has(k)`) becomes "the key is new or its bits grew". A step that shows ✓ only through "area level ≥ step tier" (LT §6.2 order 1) carries `level` only, which meets flow and default-chain edges but never a musical edge. `lt-ticked-rows-size` is re-run; the change is registered with TV §4.2's writer registry. Migration as §15.1.
- **LT §6.2 order 3 (the quick check) extends** from "opened while placed" to **"opened while placed or level-ticked"** (the confirm check of §15.2 (b)).
- LT §5.1's lower re-test lowers the ceiling; entered items stay (E4).

**A-BADGES-OG (SPEC-BADGES v13.8).**
- **Badges select no items.** The only badge link is "Start practising" → Today (BADGES :1230), whose cards are gated selectors; any later "practise this" link resolves through `canOffer` in mode `'plan'`, or opens a browse list (E1) with its labels.
- Badge evidence is unchanged: a take on an item offered under E1–E4 counts for badges exactly as any take (§15 decides offering, never credit). D13's `supply()` stays catalogue-wide.

**A-SM-13 (SPEC-SKILL-MAP v7).**
- SM §6.2's H pick and §4.5's `opens-later` are instances of §15.2 (a). **The ceiling's base is SM §4.4's**: max(`placedTier`, `rankHW`, `ready`), so a band-ready learner is offered the band-capable exercise at the ready tier, as SM §4.4 "Entry" says.
- `styleRungTier` (keyIndex.ts:327) sets no content tier once OG-2b lands; until then it stays the interim floor for styled rungs and drum grooves (drumStyleBlock.ts:48; §15.5 OG-2a).
- SM-MAP-3 extends to game Stages, licks, tunes and puzzle sets (`offer-gate-tiers-complete`). Licks and tunes are Repertoire (SM D3), as §15.1's `areaOf` reads.

**A-H2-9 (SPEC-HOLISTIC-2 v20).**
- H2 §1.3's entry ceiling (with SM §4.4's `ready` in the base) and §1.7a's opening rule are the instrument ceiling `canOffer` reads (§15.2 (a)).
- **The gate filters; H2 orders.** Inside the allowed set, §1.7a's weighted draw of new exercises (6 / 2 / 0.5), the fixed-tempo rule and the no-easier rule decide exactly as before; §15's `offerRank` never reorders them, so the §9.1 slope and lag figures stand.
- "Manual choice is never limited" is E1. "Items already in the rotation stay" is E4 (iii), **bounded by the no-stacking cap** (the second non-empty tier above the base, not a numeric + 2), and "entered" is a stamped record (§15.1), not any `ItemState`. Due checks and probes of **closed** items are E4 (i). A not-closed item's due cold check is E4 (iii): when a musical edge is unmet it is not offered, so it is not due (H2 §1.6). A skipped due check is still a miss, and the gate never causes one.
- **Teacher-assigned forms:** SP §2.6's "at most 2 tiers up" keeps bounding the forms the app generates for a teacher; an item the teacher assigns is E2 and unbounded (the owner's directive names teacher assignment as an exception).

### 15.8 Code alignment (re-based v12.14 at 0.151.2, `d05360f9`; `DEFAULT_CHAIN_OFF_UNTIL_OG2B` committed since `c1399ec2`, dailyPlan.ts:147, :178; keyIndex.ts unchanged since `ef939338`; `src/engine/offer/gate.ts`, `graph.ts`, `src/ui/dailyPlan.ts`)

**Where the spec now follows the code (v12.9):** the edge shape (`from: EdgeFrom[]` with a per-source `pick` as a regex source; `to` with a trailing `*` and `except`; `group`; `appliesTo` with `options`, `kind`, `notKind`, `tag`), `TRANSFER_KEYS` = 2, `EXPLICIT_FAMILIES` (graph.ts, including `licks`), `edgesInto(n, ctx)` with the path's step prerequisites injected through `ctx.steps` (graph.ts does not import path.ts), the keyed test injected through `closedIn` / `touched` (no import of keyIndex: no cycle), `offerFilter` keeping the input order, `compareRank` for ties, `assertOffered` stamping through `learner.stamp`, and `g-jazz-1` as a row-free source of `g-cadlib-13`.

**Where the code must follow the spec** (for the fix pass and OG-1 / OG-2a; each with its section):

| # | Code (file:line) | Today | Required |
|---|---|---|---|
| C1 | `PrereqEdge` (graph.ts:13) | no `class`, no `when`, no `'same'` key rule; `EdgeSource` lacks `ladder-wait`, `game`, `rep`, `lesson`, `beginner`, `sub`, `variant` | add `class: 'musical' \| 'flow'`, `when`, `keys: 'same'`, the missing sources (§15.3); `og-edge-class` |
| C2 | `edgesInto` step injection (graph.ts:110) | every `ctx.steps` edge is `source: 'flow'`, no class | class by source kind (§15.3.1): `tech:` / `vocal:` / `licks:` / `transcribe:` sources `musical`, `lesson:` / `topic:` `flow` |
| C3 | `edgeMet` (graph.ts:189) | own evidence only, for every edge (the comment says "level-covered is not built"); non-tech sources read one `ticked` set | musical: own evidence (tick bits ≠ `level` only, `ownTicked`); flow: also `levelTicked` (and, until OG-2b, the path's existing ✓); default chain: also interim chain evidence (§15.1, §15.2 (b)) |
| C4 | `keyedMet` with no key (graph.ts:173–177) | closed in ≥ 1 key | **folded into C28** (v12.18) |
| C5 | `canOffer` `'retained'` (gate.ts:141–147) | since 0.151.2: `ok = available && (!!ctx.closedDue \|\| !unmet.some(e => e.kind === 'explicit'))` (gate.ts:146): a closed, due item passes (E4 (i)); any other `'retained'` item needs every explicit edge met, with no `entered` and no cap | split the branch: **E4 (i) / (ii), a due measurement of a closed item or a Q17 cell, waive (a) and (b)**; E4 (iii) needs `entered`, waives (a), flow and default-chain edges only (never musical), bounded by `areas[a].cap` (§15.2 E4). Being fixed in the code fix pass |
| C6 | `da.coverage`'s mode (dailyPlan.ts:232: `cell.need.s > 0 ? 'retained' : 'plan'`, plus `closedDue` since 0.151.2, :231) | "played" means retained; a closed, due cell passes `closedDue` | `'retained'` only for a due measurement (E4 (i)) or an `entered` learning / near item (E4 (iii)); write `entered` on the first served take (§15.1) |
| C7 | `chainOf` (dailyPlan.ts:143) | the nearest lower level if its tier ≥ t − 1 (a higher-tier predecessor accepted), else none; since 0.151.1 also met by `drillStart` (`lv.level < start`, :163–169); **the chain is switched off in `daLearner` until OG-2b** (`DEFAULT_CHAIN_OFF_UNTIL_OG2B`, :147, :178), as row 14 states. **Remove the constant at OG-2b**; its code comment must cite row 14 (drill selectors apply no default-chain edge until OG-2b) | the window [t − 1, t], then the nearest lower available level of tier < t (§15.3.1); its edge met also by interim chain evidence (`drillStart`, `placedTier`, the legacy floor) so placed learners keep their levels (M2) |
| C8 | `OfferLearner.ticked` (gate.ts:45); `conceptStepOf`'s `ticked` from step states (workout2.ts:1016) | one set; level-closed steps count for every edge | `ownTicked` / `levelTicked` from the tick bits (§15.1); `conceptStepOf` serves the confirm check when only level-ticked musical sources block (§15.2 (b)); its hard-coded `course: 'ear'` reads the active course |
| C9 | `offerRank` (gate.ts:100) | depth = the number of edges in; family order = the first character code | depth = the longest chain back to a root; family order = SM §3's catalogue order (§15.2 (c)); used only by selectors that declare `orders: 'offerRank'` |
| C10 | `areaOf` for licks (dailyPlan.ts:137, `cellAxis` :179) | `'improv'` | Repertoire (§15.1; SM D3, §3) |
| C11 (open) | `rungReady`'s learner (keyIndex.ts:756) and its selector id | no `chainOf`, no floors, no ceiling, no `available`, no stamps; `keyLadderPicks` calls `rungReady` without a selector (keyIndex.ts:895), so `key.session` verdicts are stamped as `key.matrix` (the default at :752) | build the learner once per snapshot through one `offerLearner(...)` used by every selector (§15.2); `available` from §15.2 (0); **`keyLadderPicks` passes `'key.session'`** |
| C12 | `matrixShape` key and cache (keyMatrix.ts:124, :138) | key carries `jazzFirst`, licks and focus; 8 entries | key = instrument, families, tier, rows; jazz, focus and block G licks as filters after the shape; 32 entries (§15.6) |
| C13 (partial) | the prerequisite scans (`touched`, keyIndex.ts:766; `prereqEstablished` per key) | 0.151.1's `closedIndexOf` (graph.ts:132) cleans the families once and shares the memo; `prereqEstablished` still builds the source rung per key | `closedIndex` built once per snapshot (§15.2), target piano warm `keyMatrix` ≤ 50 ms |
| C14 | `OfferItem` (gate.ts:25) | no `'set'`, no `'taste'` | add both (§15.2) |
| C15 | `tasteFor` / `realMusicFor` and their cards | unregistered | `start.taste` / `start.real`: `'plan'` first, E3 with the label only when `'plan'` fails; takes credited as today (App.tsx:2777–2781), no `entered` (§15.2 E3, §15.4; Q-OG-6) |
| C16 | `newlyTicked` and the tick rows (LT §6.3) | day only; new keys only | bits under the new prefix `ax:all:tickb:8:<k>`, readers of both prefixes, and upgrades (§15.1, A-LT-OG) |
| C17 | the registry, the static scan and `assertShown` | not built | §15.4 (OG-1) |
| C18 (**done** in 0.151.1: a non-rung level gets tier 0 and area `''`, so no ceiling, dailyPlan.ts:139–140) | `daLearner.tierOf` and the areas' ceiling | every non-rung `kind: 'level'` gets `styleRungTier(l)` = min(5, ⌊(level − 1) / 3⌋) against the matrix tier, so `doseLevels` (dailyPlan.ts:241–247) drops `k-rhythm` / `control` levels ≥ 13 for a core-tier-3 learner, and an empty list silently drops the owed Time or Touch dose (:256) | **keep each family's existing floor and never cap the Time and Touch doses**: until OG-2b a non-rung level has no ceiling except styled levels and drum grooves (OG-2a's list); the dose's current level is **never capped by a tier floor**, and no playing-source edge applies to it before OG-2b (row 13 is path-only until then, so `control-11` ← `k-read-1` does not touch the Touch dose) |
| C19 (**done** in 0.151.1: `sightItem` uses `sightLevelOf`, dailyPlan.ts:244, :362) | `dose.sight`'s gate item | `levelId: String(sight.drill.spec.kind ?? 'read')`: the node `tech:<kind>` does not exist, so the gate is a silent no-op | pass the reading level's real id (the sight drill's level, or the family's current level) |
| C20 (to build) | `harmonyFlow` (graph.ts:36) | no `g-jazz-4` or `cadences-7` edge | add `tech:g-jazz-4` ← `tech:g-cadlib-13` (inversions pick; also a non-keyed hub target, §15.3.1) and `tech:cadences-7` ← `cadences-3` \| `k-cadlib-27` (minor-triads pick `set:iivi-m-triads~`), both rows-1 musical edges (§15.3.2 row 1); `og-taste-labelled`'s "well" fixture depends on the first |
| C21 (partly done in 0.151.2) | `keyMatrix` (keyMatrix.ts:182–183 at 0.151.1: `rungReady` and `return []` before `needOf` at :190) | 0.151.1 dropped a closed cell before its `need.due` was read. **0.151.2** computes `need0` on the full cell and skips `rungReady` for a closed cell whose review is due (`closedDue`, keyMatrix.ts:183–185) | **a cell closed on its full drills (`needOf(ds0, …)`) is never removed by `rungReady`**: when due it is stamped `'retained'` / `e4: 'due-closed'` (E4 (i)); when not due it stays a **listed, non-offered** cell, so `matrixSummary` (keyMatrix.ts:256) and the key page count it as closed every day (`fillMinutes`, :234, stops at `s === 2`, :238; `matrixOrder` lists closed cells last); edges filter only cells that are not closed. Remaining: the non-due case; fixture `og-closed-review` |
| C22 | `edgeMet` for a non-keyed path target with a `tech:` source (graph.ts:189–195); `conceptStepOf`'s learner (workout2.ts:1016) | every `tech:` source goes to `keyedMet`, which `conceptStepOf`'s learner (no `closedIn` / `touched`) can never meet, and the `ticked` branch is skipped | a non-keyed path target's `tech:` source is also met by `ticked` (any tick source) and, until OG-2b, by a Placed source (§15.2 (b), the path bullet), **for playing-source edges other than rows 1–3 only**: rows 1–3 edges keep §15.3.1's picked rule and own evidence, and **a `level` tick never meets a musical edge**. No live effect today (`topic:drum-read:1`, `topic:drum-style:1` are drums, not a DA course) |
| C23 (OG-1, with the hub change) | `drills.hub` / `coach.*` (`currentLevel` / `activeFamilies` / `candidates`, plan.ts:233 / :240 / :256–262; coach.ts:266, :437); **built as a wrapper the class H selectors use, not inside `currentLevel`** (its other readers, `doseLevelsOf`, `channelPlan.ts`, `skillDrillsInKey`, must not inherit cross-family results) | no edges; `currentLevel(fam, items, order, start)` starts at `drillStart` (a placed pianist gets `k-cadlib-4`, levelTest.ts:123; `activeFamilies` counts a family with a start as used, plan.ts:240) | rows 1–3 enforced **only together with** the class H rule (§15.2 (b)): **today's `currentLevel` / `coachStart`**, except that a level blocked by an unmet rows 1–3 edge is replaced by the source level the edge names (recursing; a coach run in another family starts there); a source of an unmet edge on that chain is not done until the edge is met (even when `solid`), and the coach puts its keys at target on an earlier day first; **each spec is judged on its own row** (the hub and the coach ask `canOffer` per spec with `kind: 'level'`, `specIdx`, `group` from `rowOfClass(classifyOption(fam, spec).cls)` (tonality.ts:193; `'both'` passes when either row's edges are met); a level is blocked only when no spec is allowed, else served narrowed; Harris levels narrowed to their allowed options); `CoachState.origin` saved with the run, and the return re-runs the class H rule; **the screen follows the run's family** (Drills.tsx fixes it at mount, `const coach = saved0 ? saved0.fam : (fresh0 ?? coachIn)`, :1582, and passes that `FamilyDef` to `coachStart` / `coachTake` / `coachAfter`, :1599 (`coachStart`), :1601 (`coachTake`), :2300, :2357; it must become state that follows `CoachState.family`, and the run is saved under the origin's key `fam:<inst>:<origin family>`, :1632, coachRun.ts:21, with `fam` = the current family); done is stateless and per row (Harris: per option): a level is done for the hub when `levelDone` holds and every row (option) whose edges are met now has `levelStars` ≥ 3 over its own drills, for the coach when `solid` holds with the same per-row (per-option) restriction; no "was blocked" field; for non-keyed asks, a picked edge needs its picked items closed in ≥ 2 keys (never `levelDone`); the coach's warm-up side passes the gate; `drillStart` skips exactly as today, only edge sources are served below it; today's all-done fallbacks and `walk` / `resumeAt` stay; `coach.next` = the next catalogue level the gate allows, else stay on the level going through keys, then return to the original family's level; `offerRank` only for ties; fixtures `og-hub-source-family`, `og-cadlib-first` (placed variant), `og-interim-floors` |
| C24 | `keyWeekCoverage` (keyIndex.ts:807–813) and `keyLadderPicks`' `coverageOf(built, …)` (:913); `pickWeekKey` (:204) | count `openKeyRungs(...).built` with no `rungReady`, so block C's `owed` includes rungs the session cannot serve; `pickWeekKey` reads `tabDrills` ungated | count **only the rungs `rungReady` keeps** (the gated set); `pickWeekKey` chooses among keys whose cells pass the gate (§15.4 `key.week`, `today.week`) |
| C25 | `OfferCtx.closedDue?: boolean` (gate.ts:23, 0.151.2) and the `'retained'` branch (gate.ts:146–147) | a boolean; the verdict's `exception` is `'retained'` for every E4 kind | `e4: 'due-closed' \| 'q17' \| 'entered'`, required with `'retained'`; `exception` `'retained-due'` \| `'retained-q17'` \| `'retained'`; `assertOffered` checks in dev that a `'due-closed'` item is closed and due (§15.2) |
| C26 (gated in 0.151.2, `d05360f9`; rows and selector in 0.151.3, `66b2b2e0`) | `strengthenDrills` (pathMastery.ts:219) and `strengthenGate` (:228, :243–270); the classic workout's strengthen block (App.tsx:3676, :3830) | every pick through `rungReady(…, 'strengthen')` per row (`rowAdmitsSpec`, :253; :263); a closed drill with `cellDue` ≤ today passes whatever its edges (per drill, :258); tests/strengthenGate.test.ts | **done:** (1) the `'strengthen'` selector id (:263; `rungReady`'s selector type widened, keyIndex.ts:752); (3) the row of each drill (per-row split, :253). **Remaining:** (2) the closed, due bypass (:258) never calls `canOffer`, so nothing is stamped or asserted: send those drills through `canOffer` with `mode: 'retained'`, `e4: 'due-closed'` (C25) |
| C27 | gate.ts's `kind: 'level'` (gate.ts:27) and `ctxOf` (:106–110) | `kind: 'level'` has no `group` or `specIdx`; `ctxOf` passes `group`, `kind` (`specKind`) and `tag` only for rungs, so a level item gets both rows' edges ANDed (`edgesInto`'s `!ctx.group` branch, graph.ts:109) and drops every `appliesTo.kind` edge (`applies` returns false with no kind, graph.ts:118: `g-harm-9`'s `^hl-d24$`, :72; `harris-27`'s `^h24-m6chain$`, :76) | `kind: 'level'` gains `specIdx` and `group`; `ctxOf` passes `group` and the spec's kind (from `levelId` + `specIdx`) for level items as for rungs (§15.2 "Rows for level items") |
| C28 | `keyedMet` for a non-keyed target (graph.ts:173–177) | closed in ≥ 1 key, for any edge | closed in ≥ 2 keys, any (for a picked edge, its picked items); **for an edge with no `pick` only**, also the source level's own closing rule (`levelDone`); `levelDone` never meets a picked edge (§15.3.1 "For a non-keyed target"); replaces C4 |

---

## Appendix S. Scans and the classified inventory (re-run on HEAD 25776371)

### S.0 Scan definitions

**A rough literal scanner, used for the baseline.** The guards use the AST.
- **Strings:** `'…'`, `"…"` and `` `…` `` on one line. Lines starting with `//`, `*` or `/*` are skipped. `${…}` is stripped. Id-like strings are skipped by a **case-sensitive** filter (`^[a-z0-9:_./~-]+$` or hyphenated lowercase class lists), so a bare `'Level'` / `'Levels'` (capitalised: display text) is **kept**, while a bare lowercase `'level'` (an object key or id) is skipped (R1).
- **The in-app changelog** (`CHANGELOG.slice(0, 4)` of version.ts) is scanned too (m15).
- **Files:** `src/**/*.{ts,tsx}`, excluding `measure/sim`, `version.ts`, `dev/` and galleries.

| Scan | Pattern | Raw hits → after filters |
|---|---|---|
| S.1 level words | EN `/\blevels?\b/i`; HE `(?<![א-ת])[ובכלמש]?ה?רמ(ה\|ות\|ת\|תכם\|תך)(?![א-ת])` | 658 → 505 strings → **358 lines in 121 files** in v3; **v4: 368 lines in 124 files** (ST 197, LW 75, DF 4, OT 37, RT 22, AL 32 = 367 classified; v4's "DF 5" was a miscount, m3); **v5: AL 35** (+ the 3 lift lines, R6), after removing 14 tokenizer artefacts (strings inside JSDoc type comments and code expressions inside templates: Drills.tsx:1082, :1386, :1566; PracticeKeys.tsx:282; ImprovStudio.tsx:170; Charts.tsx:97, :237; DrillTake.tsx:784; Compete.tsx:79; scaleMatrix.ts:84; TranscribeCoach.tsx:144; topicsJazz.ts:44; topicsHarmony2.ts:381; topicsWritten.ts:844) |
| S.1 bare words (v4) | a bare `'Level'` / `'Levels'` string (case-sensitive) | 28 lines; 18 were already in S.1 through a twin on the line; **10 added** (Flight.tsx:190, LickTrainer.tsx:74, PeakHunter.tsx:61, Drills.tsx:211, ImprovRules.tsx:14, ReharmSpot.tsx:59, TranscribeRace.tsx:48, TranscribeCoach.tsx:28, strings.ts:417, TeacherLoop.tsx:46). Mixer.tsx:13 moves to OT |
| S.3 stage / round / step (v4) | EN `/\bstages?\b/i`, `/\b(rounds?\|steps?)\s*(\d\|of\b\|\{)/i`, bare `'Round'`; HE `[ובכלמשה]{0,3}שלב(ים\|י)?\s*(\d\|מתוך\|של)(?![א-ת])`, `[ובכלמשה]{0,3}סבב` | stage 13, step 23, round 150 (mostly SVG `strokeLinecap="round"` and the word "round" in prose), he stage 28, he סבב 104 (the jazz chorus). Classified in S.3 |
| S.2 pp–ff (v5, R3) | `/\b(at\|from\|to\|until\|past\|in\|on)\s+(pp\|p\|mp\|mf\|f\|ff)\b/` and `/[בלמ]\s?־\s?(pp\|p\|mp\|mf\|f\|ff)\b/` in strings | 69 raw → **7 stage lines** (gameTiers.ts:434 en + he, ChangesCrossword.tsx:22, :48, HearPlay.tsx:136, BhInTime.tsx:41, :72; §8.9); the rest are pitch names ("to F") and the real dynamics lessons (AL, m10) |
| S.4 catalogue Level word (v5, R4) | the locale's Level word in a value whose en key has no level word; de "Stufe" for an en "level" | App. S.4 |
| S.2 other words | grade (`\bgrades?\b`, כיתה N, diploma), metal, master, rank, band (whole-string), rating, degree (ui / i18n / badges only), almost (whole-string) | grade 50, metal 146, master 88, rank 79, band 62, rating 105, degree 50, almost 154 lines |

### S.1 Level words, classified

Classes: **ST** → Stage / Round; **LW** → `LEVEL_WORDS`; **DF** → difficulty; **OT** → other word; **RT** → deleted with its feature; **AL** → allowed.

**ST (197 lines)**
- `content/mini/bassNiche.ts`: 64
- `content/mini/bassNiche2.ts`: 75
- `content/mini/cadenceCharts.ts`: 40, 44
- `content/mini/drumsCore.ts`: 317, 319, 395, 423, 448
- `content/mini/drumsMore.ts`: 36
- `content/mini/familyBass.ts`: 43, 52, 74, 91, 157, 164, 205, 223, 289
- `content/mini/familyKeysGuitar.ts`: 136, 286
- `content/mini/firstSteps.ts`: 82
- `content/mini/firstStepsMore.ts`: 169, 177, 284
- `content/mini/guitar.ts`: 27
- `content/mini/harris2.ts`: 310
- `content/mini/instrument.ts`: 738
- `content/mini/instrumentCore.ts`: 221, 289
- `content/mini/jazz.ts`: 649, 783, 831, 1265, 1298
- `content/mini/licks.ts`: 60
- `content/mini/path.ts`: 1095, 1178
- `content/mini/progGames.ts`: 108
- `content/mini/reharmColor.ts`: 96, 473, 582
- `content/mini/rhythm.ts`: 725
- `content/mini/soloRules.ts`: 115, 141
- `content/mini/theoryEar.ts`: 485, 744, 1072
- `content/mini/theoryPlay.ts`: 262
- `content/mini/voice.ts`: 77, 163, 253, 428
- `content/mini/voiceCourse.ts`: 50, 77, 149, 174, 190, 219, 267
- `i18n/measureText.ts`: 212 ("The soft-at-speed level": a drill stage, m14)
- **bare strings (v4):** `ui/Flight.tsx`: 190 (→ **Round**), `ui/LickTrainer.tsx`: 74, `ui/PeakHunter.tsx`: 61, `ui/Drills.tsx`: 211, `ui/ImprovRules.tsx`: 14, `ui/ReharmSpot.tsx`: 59, `ui/TranscribeRace.tsx`: 48, `ui/TranscribeCoach.tsx`: 28, `ui/TeacherLoop.tsx`: 46; `i18n/strings.ts`: 417 (→ DF "How hard")
- `content/voiceCourseText.ts`: 10, 11, 38, 41, 42
- `engine/badges.ts`: 810, 842, 860, 873, 909, 934, 941, 1000, 1090
- `engine/drills/coach.ts`: 510, 516 (content start, §6.15)
- `engine/drills/ladder.ts`: 185
- `engine/drumGames.ts`: 411
- `engine/highway.ts`: 83
- `engine/quests.ts`: 70, 71
- `engine/repertoire.ts`: 454
- `engine/socialRound.ts`: 147 (feed level text, §6.13)
- `engine/topicsWritten.ts`: 359
- `game/content.ts`: 251
- `i18n/gamesText.ts`: 5, 6
- `i18n/strings.ts`: 395, 415, 797, 845, 848, 861, 931, 1329, 1349, 1351, 1731, 1779, 1782, 1795, 1865
- `partner/Depth.tsx`: 197, 236, 260
- `ui/Arcade.tsx`: 763, 823, 831
- `ui/BhInTime.tsx`: 43, 65, 74, 96
- `ui/CaseShell.tsx`: 73
- `ui/Charts.tsx`: 170, 171
- `ui/CommandPalette.tsx`: 67
- `ui/Community.tsx`: 449
- `ui/CompCaller.tsx`: 56, 78
- `ui/Drills.tsx`: 225, 1149, 1387, 1432, 3100
- `ui/Flight.tsx`: 192
- `ui/GameBoard.tsx`: 21, 25
- `ui/Games.tsx`: 47, 48
- `ui/GrooveOff.tsx`: 29, 30
- `ui/GrooveTrainer.tsx`: 22, 23
- `ui/Highway.tsx`: 162, 172, 183, 185
- `ui/ImprovLevelPage.tsx`: 57
- `ui/ImprovRules.tsx`: 15
- `ui/ImprovStudio.tsx`: 59, 477, 716
- `ui/KitRead.tsx`: 40
- `ui/LickShare.tsx`: 53
- `ui/MelodyPuzzle.tsx`: 61, 91
- `ui/Path.tsx`: 52, 97
- `ui/Plans.tsx`: 18
- `ui/PracticeKeys.tsx`: 406, 433
- `ui/ReharmSpot.tsx`: 90
- `ui/RunCatcher.tsx`: 51
- `ui/Rush.tsx`: 79, 95, 102, 106
- `ui/SettingsScreen.tsx`: 1493
- `ui/SingInterval.tsx`: 42
- `ui/SkillMap.tsx`: 83, 89, 92, 93
- `ui/Stats.tsx`: 160, 191, 192
- `ui/TeacherLoop.tsx`: 45, 56, 57
- `ui/TierChips.tsx`: 14, 15, 17
- `ui/Tools.tsx`: 104
- `ui/TranscribeRace.tsx`: 77
- `ui/VoiceLevelTest.tsx`: 26, 27
- `ui/VoicingSprint.tsx`: 31, 45
- `ui/WhichBrother.tsx`: 219
- `ui/Workout.tsx`: 64, 147
- `ui/encore/Challenge.tsx`: 450, 715, 805, 863, 1133
- `ui/studio/shareCard.tsx`: 81

**LW (75 lines in 26 files)**
- `content/mini/voice.ts`: 677
- `content/openers.ts`: 510, 515, 516
- `content/voiceCourseText.ts`: 61
- `engine/drills/coachPhrases.ts`: 45 (becomes a content-start phrase, §6.15)
- `engine/path.ts`: 1124
- `engine/pathNames.ts`: 238
- `game/content.ts`: 238
- `i18n/recordingsText.ts`: 23, 107
- `i18n/strings.ts`: 148, 186, 391, 473, 474, 546, 547, 555, 556, 573, 590, 879, 880, 1082, 1120, 1325, 1407, 1408, 1480, 1481, 1489, 1490, 1507, 1524, 1813, 1814
- `i18n/studioText.ts`: 21, 48
- `storage/resume.ts`: 79, 96
- `ui/App.tsx`: 3897
- `ui/CommandPalette.tsx`: 42
- `ui/Compare.tsx`: 54, 68 (68: the copy becomes "No friends yet." only)
- `ui/CourseLevels.tsx`: 28
- `ui/CourseStart.tsx`: 42, 437, 604, 623, 628
- `ui/Drills.tsx`: 222, 236, 2593, 3211, 3224
- `ui/DrumViews.tsx`: 660, 673
- `ui/ExtraCharts.tsx`: 167
- `ui/Friends.tsx`: 352, 357
- `ui/Onboarding.tsx`: 34, 49, 58, 73
- `ui/Path.tsx`: 62, 107, 573
- `ui/PracticeKeys.tsx`: 145, 211, 333
- `ui/SettingsScreen.tsx`: 149
- `ui/Stats.tsx`: 145
- `ui/VoiceLevelTest.tsx`: 17, 34

**DF (4 lines in 3 files)**
- `content/mini/firstStepsMore.ts`: 173
- `content/mini/voice.ts`: 948
- `i18n/strings.ts`: 611, 1545

**OT (37 lines)**
- **loudness, one class everywhere (m14):** `content/mini/drumsCore.ts`: 126, 136; `content/mini/instrumentCore.ts`: 424, 425; `content/mini/familyKeysGuitar.ts`: 60; `content/mini/voice.ts`: 755; `ui/SettingsScreen.tsx`: 1138 → "loudness" / "עוצמה"
- `ui/Mixer.tsx`: 13 ("Volume" / "עוצמה")
- `content/mini/skills.ts`: 108 ("which layer of the beat" / "באיזו שכבה של הפעמה")
- `content/mini/symmetry.ts`: 94 ("one layer up" / "שכבה אחת למעלה")
- `engine/drills/bassNiche.ts`: 77, 78 ("סטנדרט ג׳אז / פרוג")
- `engine/drills/generate.ts`: 6509, 6510 ("One dynamic" / "עוצמה אחת")
- `engine/gameBadges.ts`: 31 ("Two Dynamics")
- `i18n/measureText.ts`: 45, 47, 49, 50, 51, 125, 126, 209, 210, 213, 214 (loudness: "Loudness held", "No step between the loudnesses", "the loudness asks"; he "עוצמה" forms)
- `i18n/strings.ts`: 773, 774, 819, 1707, 1708, 1753 (§8.3)
- `ui/App.tsx`: 4564 (§8.7 recal copy)
- `ui/Classes.tsx`: 500 ("קפדנות")
- `ui/SettingsScreen.tsx`: 1455 ("Privacy" / "פרטיות")
- `ui/SoundQuality.tsx`: 229, 285 ("Quality setting" / "הגדרת איכות", "לכל הגדרה")

**RT (22 lines in 8 files)**
- `engine/achievements.ts`: 102, 104
- `engine/badges.ts`: 36, 296
- `i18n/strings.ts`: 20, 21, 955, 956, 1359, 1384
- `ui/Community.tsx`: 163
- `ui/Compare.tsx`: 41, 55, 67
- `ui/PracticeDiary.tsx`: 103
- `ui/ProgressOverTime.tsx`: 397
- `ui/Stats.tsx`: 97, 185, 187, 381, 383, 397

**AL (35 lines in v5)**, each with its reason (matched by text in G7 and G3):

| Lines | Reason |
|---|---|
| `content/glossary.ts`: 969 | audio level |
| `content/mini/basics.ts`: 160 | "level" = flat (contour) |
| `content/mini/familyBass.ts`: 294 | "הרמה" = lift |
| `content/mini/familyBass.ts`: 318 | the bow's string level |
| `content/mini/firstSteps.ts`: 46, 48, 55, 79, 180 | posture |
| `content/mini/firstStepsMore.ts`: 242 | lift |
| `content/mini/path.ts`: 1163 | lift |
| `content/mini/soloPiano.ts`: 199 | lift |
| `content/mini/sound.ts`: 39, 85, 126, 127, 150, 155 | audio |
| `content/mini/voice.ts`: 295, 296 | posture |
| `content/voiceCourseText.ts`: 149 | lift |
| `engine/badges.ts`: 658 | lift |
| `engine/drills/drumAnalyze.ts`: 639 | mic level |
| `engine/drills/keyMoveDrills.ts`: 76; `engine/keyMoves.ts`: 205 | pop lift |
| **v5 (R6):** `content/mini/keyMoves.ts`: 20; `content/mini/skills.ts`: 215 ("ההרמה הלידית"); `engine/drills/keyMoveDrills.ts`: 382 ("וההרמה הפופית") | lift |
| `engine/drills/pedal.ts`: 58 | pedal lift |
| `engine/topicsHarris2.ts`: 173 | raising a note |
| `engine/verifiedContent.ts`: 212 | a source note |
| `i18n/measureText.ts`: 80 | hand position |
| `i18n/strings.ts`: 780 | drone audio level |
| `ui/Diagnostics.tsx`: 277 | input level |
| `ui/SettingsScreen.tsx`: 754 | mixer (audio) level |

### S.3 Stage, Round and Step words, classified (v5; R5, R6)

| Hits | Class | Target |
|---|---|---|
| ui/StageStrip.tsx:32, :36 (practice-stage strip aria and count); engine/drills/coachPhrases.ts:64 ("Next stage."); ui/Drills.tsx:2505 (session step counter); engine/topicsProgGames.ts:211–214 ("Step 1: …") | Counter | `count` / noun-less (R5) |
| ui/ItemHead.tsx:157 ("Unit {n} · step {n}" / "יחידה · צעד"); ui/Workout.tsx:39, :64, :123 ("steps of Unit"); ui/CourseStart.tsx:436 ("The next step of the course"); engine/badges.ts:1122 ("every step of a path unit") | Step (path) | `unitStep`; he צעד; the un-numbered ones keep their text |
| ui/NameTune.tsx:17, :19; ui/TuneUp.tsx:20, :22; ui/PeakHunter.tsx:66, :69, :76; ui/PolyLock.tsx:27, :35; ui/DrumGame.tsx:28, :29; ui/GrooveOff.tsx:38, :39; ui/ImprovStudio.tsx:68; ui/NameGroove.tsx:23; ui/Rush.tsx:117; i18n/gamesText.ts:22; i18n/strings.ts:60; content/mini/voice.ts:861 ("+1 each round") | Round | `roundOf` / `roundLabel`; he סיבוב |
| **v5 (R6):** game/content.ts:537–649 (36 en + 36 he quick-game prompts "Round {n}. …" / "סיבוב {n}. …"); game/narration.ts:52; ui/BeginnerShell.tsx:84; ui/GuideToneRunner.tsx:49; the he twins ui/PeakHunter.tsx:100, ui/NameTune.tsx:38, ui/TuneUp.tsx:50 | Round | `round` / `roundOf`; he סיבוב |
| the ST lines of S.1 that say "level" for material; i18n/measureText.ts:212 | Stage | `stageOf` / `stageLabel`; he שלב |
| content/mini/familyBass.ts:52 ("השלב של…"), :205 ("הוא שלב של סבולת", prose: a stage of endurance) | AL | allowed **by text** (R6; "kept" is not a class) |
| theory "step" (a scale or melodic step): engine/theoryCore.ts:98, :134, :199, :318; content/mini/path.ts:784, :1264; engine/theoryEar.ts:955; engine/instrumentCore.ts:57; engine/jazzEar.ts:291; engine/verifiedContent.ts:148; engine/drills/soulStyles.ts:319 ("the bass steps 4–♯4–5"); he צעד in scale prose ("צעד בסולם", "צעדים וקפיצות", glossary "הצעד הקטן") | AL | allowed by text; the Step pattern needs a digit, so most never match (R5) |
| engine/rush.ts:242 ("a half step ${…} the root") | — | not a hit with the "⟨x⟩" placeholder (R6) |
| engine/drills/bass.ts:2893–2895, :3141–3143, :3162; engine/drills/upright.ts:25 ("שלבים 1–3" = grades) | renamed | "(≈ RSL 1–3)" / "(≈ ABRSM 1–3)" (§8.10) |
| content/mini/stageC.ts:24 ("מעבר לשלב 8") | renamed | §8.10 |
| content/mini/{instrument,path,sound,written}.ts prose "stage" (a stage in performance or in learning); content/heads.ts:78 "Long Way Round" (a tune title); SVG and CSS "round" (BadgeArt, Glyph, Logo, Splash, Paper, OverTimeCharts, ToniPaper …); he "סבב" = a chorus (bassNiche.ts, bassNiche2.ts, familyBass.ts:231, gig.ts …) | AL | allowed by text (G7 scans only number patterns for these words) |
| **Hebrew סבב (v6, R4), classified by sense (103 lines outside version.ts: 17 Round, 5 rotation, 1 canon, 80 chorus):** **Round** → סיבוב: i18n/gamesText.ts:15, :22; engine/rudimentRush.ts:227; ui/Arcade.tsx:648; ui/BhInTime.tsx:77, :96; ui/DrumGame.tsx:28, :29, :36, :42; ui/GrooveOff.tsx:38, :39; ui/ImprovStudio.tsx:75, :76, :80; ui/Community.tsx:564. **Rotation** → מחזור: ui/ImprovStudio.tsx:71; engine/aiTilt.ts:104; engine/badges.ts:1166; engine/drills/dimColours.ts:212, :296. **Chorus** (AL by text): content/mini/bassNiche.ts:21, :37, :41, :64, :120; bassNiche2.ts:16, :35, :62; familyBass.ts:231; gig.ts:143, :158, :184, :190; reharmColor.ts:604; stageC.ts:130; content/references.ts:80; engine/badges.ts:648; courseStart.ts `PERSONAL_GOALS`, `REAL_MUSIC` (13 lines; cited by symbol, m2); drills/bass.ts:1574, :2800, :2916, :2921; bassEar.ts:52, :59, :341; bassNiche.ts:347, :360, :814, :824, :952, :1125, :1135, :1148, :1218, :1219; bassNiche2.ts:63, :505; drumTop.ts:104, :105, :762, :769, :772; gigDrills.ts:359, :444; guitarAnalyze.ts:1205 ("from the first chorus to the last"); headDrills.ts:377, :378, :1104, :1161; improvCoach.ts:38, :67; improvRules.ts:67, :68, :70, :107, :108, :116, :222, :224, :245, :249; ruleCards.ts:515, :1032, :1115; tasteLessons.ts:113; topicsHarmony2.ts:724; ui/Charts.tsx:769; ui/CourseStart.tsx:704; ui/Drills.tsx:1393. **Canon** (AL): content/mini/written.ts:113 "שיר סבב". **Not rendered:** version.ts (11 lines, all below the first 4 changelog entries) | Round / rotation / AL | סיבוב; מחזור; kept by text |
| **Hebrew סיבוב (v8, R8), all 112 lines outside version.ts, by sense:** **Round** (91 lines: game/content.ts:535–649, game/narration.ts:52, the game labels, BeginnerShell.tsx and GuideToneRunner.tsx laps, socialRound.ts:43 and strings.ts:1216 rematch, strings.ts:994, :1287, :1690, :1825, Arcade.tsx:637, :661, MirrorGame.tsx:46, NameGroove.tsx:19, :23, NameTune.tsx:38, :40, PeakHunter.tsx:100, :103, :110, PolyLock.tsx:27, :35, Rush.tsx:74, :116–118, StaffRunner.tsx:46, TuneUp.tsx:50, :52, and lesson prose "each round": firstStepsMore.ts:334, guitar.ts:65, path.ts:208, :293, :612, :849, :854, rhythm.ts:356, voice.ts:859, :861, :915). **Turn, split by what the notes are (v9, R3):** ornament → **"גרופטו"** (5): runCatcher.ts:34, :36, licks.ts:202, generate.ts:4768, gameTiers.ts:735; gameBadges.ts:46 "Quick Turns" → "צלילי שכן מהירים" (m5); arch → **"קשת מלודית"** (2): path.ts:1328, :1330; change of direction → **"שינוי כיוון"** (1): generate.ts:1829; 3-note neighbour figure → **"צלילי שכן"** (2): runCatcher.ts:33, gameTiers.ts:734. **Rotation / cycle → מחזור** (4): bassNiche.ts:424, :1176 ("7/8 rotations"), latinStyles.ts:142, soloPiano.ts:205. **Chorus → סבב** (1): jazzEar.ts:358. **Physical turning** (AL, 4): familyBass.ts:264, familyKeysGuitar.ts:243, firstSteps.ts:79, theoryFacts.ts:387 | Round / ornament / arch / direction / neighbour / rotation / chorus / AL | סיבוב; גרופטו; קשת מלודית; שינוי כיוון; צלילי שכן; מחזור; סבב; kept |
| **Step / Stage / Tier pairs (v8, R9):** ui/App.tsx:3818 "Next step" / "לשלב הבא" (a path step) → he "לצעד הבא"; engine/drills/coach.ts:647 "New step: …" / "שלב חדש: …" (a family-level promotion) → en "New stage: …"; ui/Drills.tsx:2825, ui/encore/EncoreRun.tsx:196 "tempo steps" / "שלבי טמפו" and ui/encore/Encore.tsx:935 "{n} steps" / "שלבים" (ladder rungs) → en "tempo stages", "{n} stages"; engine/practiceMethod.ts:184 `LICK_STEPS` "opens the next step" / "השלב הבא" (rendered LickTrainer.tsx:850) → noun-less ("opens the next one" / "פותחים את הבא"); ui/HarrisWay.tsx:30, ui/ScaleRotation.tsx:29 `tier: 'Tier'` (he שלב), ui/Repertoire.tsx:239 "Tiers", engine/badges.ts:1107 "the Advanced tier" → **Stage / שלב** ("Tier" leaves the UI except pricing "Free tier", AL). **The bass standards ladder is the exception: "Tune set" / "סט רפרטואר" everywhere (v9 R4, v10 m6)**: the lesson bassNiche2.ts:16–62 ("Tier one is the blues…" → "Tune set 1 is the blues…" / "סט רפרטואר 1 …"), the drill titles bassNiche2.ts:517–521 ("Tier 1: blues and modal tunes" / "דרגה 1: …" → "Tune set 1: …" / "סט רפרטואר 1: …") and badges.ts:885 | Step / Stage | per row |
| ui/Path.tsx:678 "⟨x⟩ of ⟨x⟩ steps" / "⟨x⟩ מתוך ⟨x⟩ צעדים" (the sr-only path counter, m9) | Step (path) | `count` + "steps" via `unitStep`'s noun; correct sense |
| **S.1 addition (R9):** ui/PracticeKeys.tsx:374 "… each at your level" / "כל אחד ברמה שלכם" | LW | `LEVEL_WORDS.atYourLevel` |
| engine/diagnose/index.ts:68; engine/drills/keyCoach.ts:1439; ui/Drills.tsx:2421, :2424; ui/avatarSet.ts:135 | id / not progress | skipped |

### S.4 The Level word in the catalogues where the en has none (v5; R4)

Scan (v6, with the inflected patterns of G9.1): each catalogue value matching the locale's Level pattern (fr `niveaux?`, es `nivel(es)?`, pt `n[íi]ve(l|is)`, it `livell[oi]`, ja レベル, ko 레벨, zh 等级 / 级别 / 水平), whose en key has no "level" / "levels" in any case. Classified by the en key (G9.6). Under D8, zh's Level word becomes the Latin "Level", so the zh hits are re-translated by class too.

| Locale | Hits | skill | grade | stage | degree | difficulty | loudness | other |
|---|---|---|---|---|---|---|---|---|
| fr | 41 | 7 | 18 | 13 | 1 | 1 | — | 1 |
| es | 24 | 4 | 2 | 16 | 1 | 1 | — | — |
| pt | **49** (v5: 41; the 8 more are plural-only values such as "Níveis 2–3", "quatro níveis") | 1 | 17 | 28 | 1 | 1 | — | 1 |
| it | 40 (unchanged with plurals: the en side of every "livelli" value without "livello" has "levels") | 4 | 6 | 20 | 1 | 1 | 1 | 7 (mostly "layers" → livelli: OT) |
| ja | 4 | 3 | — | 1 | — | — | — | — |
| ko | 0 | — | — | — | — | — | — | — |
| zh | 23 | 2 | 4 | 12 | 1 | — | 1 | 3 (incl. 水平线 = the staff's horizontal line) |
| **de** | **236** (and 0 values with "Level" for an en key with no level) | values with "Stufe" for an en key with "level": all re-translated (Level / Etappe / the D7 difficulty word), since "Stufe" is now the Degree word only |

**Sense purity (G9.3) on values whose en has "level(s)":** fr 328, es 328, pt 324, it 328, ja 298, ko 284, zh 277 values are checked with the inflected patterns; pt has 97 and it 96 values with only the plural ("níveis" / "livelli"), which v5's singular match missed (R5.1). Each count is recomputed by G9 at build; the numbers here are informational. **The reviewer's pt 66** counted en keys with a capital "Level" as level-free; this scan matches the en word in any case.

Samples: "Your rating in each skill…" → fr "Ton niveau" (skill → `LEVEL_WORDS`); "Your ear's degree" → zh "你的耳朵等级" (degree → 级); "Solid. Let's turn it up a notch." → pt "nível", it "livello" (other → a non-level phrase); "Ratings next to names…" → it "Livelli" (rating → retired with Elo). **Each class is a translation task for phase 0's extract; every non-en / he term goes to native review (D8).**

### S.4b de "Stufe" by sense (v8, R6)

de.json values containing "stufe" anywhere (word part, any case): **662**. By the en key's sense:

| Sense of the en key | Values | Action |
|---|---|---|
| degree / scale step (degree, numeral, "scale step") | 281 | keep "Stufe" (the Degree word) |
| level | 260 (55 of them compounds: "Stufentest", "Stufencheck", "Startstufe", "Bereichsstufen", "Improvisationsstufen", "Gesangsstufen", "Ausdauerstufe" …) | → "Level" (skill) or "Etappe" (material), per S.4 |
| step (melodic: "by step" → "stufenweise", "steps and thirds") | 48 | keep (degree sense, AL by text) |
| tier | 18 ("Fünf Stufen von Stücken", "In Stufe drei …", the bassNiche2 ladder; "Free tier" → "Kostenlose Stufe") | → "Etappe"; "Free tier" → "Kostenlose Version" (pricing) |
| stage | 9 ("Nächste Stufe.", "Stufe {0} von {1}") | → "Etappe" |
| grade | 15 ("Über Stufe 8", "Bassriffs bis Stufe 3") | → the grade-hint word ("Grade 8", native review) |
| rank | 5 ("Bereichsstufen", "Neue Stufe!", "Höchste Stufe") | retired with ranks |
| other | 26: mostly "Dynamikstufen" (recorded dynamic layers), plus "Stufenleiter" (a ladder, en "ladder") | "Dynamikstufen": loudness, AL compound; **"Stufenleiter" is a tier sense → "Etappe"** (m11) |

The reviewer's counts (tier 17, stage 11, grade 17, rank 5) differ by key classification only; G9.7 classifies each value at build.

### S.2 Other words: raw scan lines and rules

**Grade (50 lines).**

| Lines | Rule |
|---|---|
| audit7.ts:60; firstStepsMore.ts:79, :191; scaleWork.ts:143; stageC.ts:24, :198; time2.ts:269; voice.ts:433, :641, :804; drumGames.ts:415; TeacherLoop.tsx:48; custom.ts:550, :1080 | verb or board uses: allowed. stageC.ts:24 is renamed (§8.10) |
| badges.ts:442, :671, :821 | renamed (§6.12) |
| bass.ts:2893–2895, :3141–3143, :3162; bassRiffFeel.ts:72, :143, :148–152; guitarFirst.ts:226, :269, :274–278; upright.ts:25 | renamed (§8.10) |
| tiers.ts:19–26 | deleted |
| socialRound.ts:166; Pieces.tsx:58; encore/bits.tsx:88 | the hint |

**Metal (146 lines).**

| Lines | Rule |
|---|---|
| badges.ts (77 lines: tone keys and titles), gameBadges.ts:75–77, ranks.ts:35–49, socialRound.ts:76, BadgeUnlock.tsx:126–127, Badges.tsx:45–47, achievements.ts:16, Stats.tsx:161 | → pips / I–IV / SPEC-BADGES |
| adaptive.ts:346–348, compete.ts:106, storage/progress.ts:1613–1614, achievements.ts:128, Stats.tsx:207, Arcade.tsx:869, Lesson.tsx:231, game/content.ts:251, strings.ts:154–155, :442, :774, :1088, :1376, :1708 | puzzle medal: keys stay, display → "Solved first try" (§7) |
| game/content.ts:949–1014 | tone `'gold'` → `'amber'` |
| streak.ts:13–14, strings.ts:656, :1590 | the frame colour: allowed |
| strings.ts:796–797, :1730–1731 | achievement hint metal words → I–IV |
| strings.ts:1370 | gems: allowed |
| references.ts:93 | a person: allowed |
| ProgPuzzle.tsx:22–23 | "Yellow" |
| BadgeArt.tsx:1818, :1824, :2020, :2163; paper/art-badge.ts:175 | art keys → `season:top-rush` |
| Workout.tsx:224 | a CSS hue var `--gold` → `--amber` |

**Master (88 lines).**

| Lines | Rule |
|---|---|
| path.ts:91, :1210, :1234, :1971, :1973, :2081; pathMastery.ts:33, :80, :126, :157, :162, :187–188, :200; workout2.ts:186; repLibrary.ts:318; App.tsx:1858, :1863, :3798; openers.ts:1052; Path.tsx:73–75, :118–120, :355, :433, :437, :465, :470, :496, :666, :796; Insights.tsx:54; paper/motion.ts:194; StudioArt.tsx:123, :133 | the `'mastered'` state or copy → §5.2 |
| badges.ts:37, :218, :223, :319, :333, :583, :596, :624, :657, :701, :943, :1038, :1122–1124, :1148; BadgeArt.tsx:1374, :1875; paper/art-badge.ts:170, :201 | → §6.12 / SPEC-BADGES |
| ranks.ts:35–36, :50, :71, :75; BadgeUnlock.tsx:126, :166; elementsText.ts:11 | deleted |
| strings.ts:823, :1477, :1757 | renamed (§8.3) |
| improvRules.ts:146, :227–272 (`masters` group id) | allowed (id) |
| soloPiano.ts:151 ("stride masters"), Encore.tsx:256 ("the great masters") | allowed (people) |
| partner/Depth.tsx:149 | renamed with §5.2 |
| TeacherLoop.tsx:51, :701 | "what you have closed" / §6.14 |
| socialRound.ts:76, :169 | → tones / the hint |

**Rank (79 lines).**

| Lines | Rule |
|---|---|
| socialRound.ts:5, :68, :104, :141; ranks.ts:77; rankBadges.ts:6; badges.ts:29, :1146; gameBadges.ts:11; storage/progress.ts:128; sync.ts:30; App.tsx:2, :150; Arcade.tsx:34, :286–287, :330–360; AreaProgress.tsx:41, :89; BadgeArt.tsx:22; BadgeUnlock.tsx:9, :14, :24–25, :166; Badges.tsx:18, :34, :40, :67, :93; Compare.tsx:16, :341, :347; Path.tsx:76; ProgressOverTime.tsx:397; StudioArt.tsx:7, :105 | deleted with ranks |
| strings.ts:30, :936, :1076, :1079, :1098, :1310, :1326, :1385, :1533, :1559, :1686; studioText.ts:42; mySong.ts:101; voice.ts:348; Community.tsx:163; SettingsScreen.tsx:1493; Encore.tsx:1124, :1444–1463; Challenge.tsx:657, :764 | renamed (§8.3, §8.10) |
| Compete.tsx:60; Friends.tsx:217, :366; Games.tsx:676; Online.tsx:226; Tournament.tsx:188, :502; Intake.tsx:31–32, :210, :554–572; StyleChips.tsx:22 | CSS classes or ids (`rank` = a place number or an Intake step): allowed, not strings shown |

**Band (62 lines).**

| Lines | Rule |
|---|---|
| openers.ts:523, :543, :1024; strings.ts:1304; App.tsx:4380; Drills.tsx:2619; MelodyPuzzle.tsx:65; RoadMap.tsx:56 | "Start": allowed |
| SettingsScreen.tsx:1479; generate.ts:698, :6101, :6409, :6605–6647; repertoire.ts:29; courseStart.ts `LADDER`; keyLicks.ts:204; keys12.ts:39; tierBounds.ts:73; tonality.ts:19; types.ts:11; topicsSkills.ts:56; analysis/model.ts:481, :491; basics.ts:151 | "Advanced" titles or ids: allowed |
| Trends.tsx:22; topicsStageC.ts:247 | "steady": allowed |
| rating.ts:232–237, :359; path.ts:114, :286, :783; Path.tsx:50, :95, :130; strings.ts:163, :1097; badges.ts:218–222, :349; courseSections.ts:26 | deleted / renamed |
| strings.ts:425, :1359 | `aidsHint` renamed |

**Rating (105 lines).** Plus the two Ear Index texts round 3 found (App.tsx:4332; engine/analysis/profile.ts:209), now in §6.18. The rest are mostly keys and ids (`rating` object fields in code strings, the server column name in cloud/*). The display sites are those in §8.3 and §8.8. G2-g checks text contexts only.

**Degree (50 lines).** See G2-e's allowance list. The non-degree sites are Arcade.tsx:287, AreaProgress.tsx:89, BadgeUnlock.tsx:24–25, :166, Community.tsx:163, CourseLevels.tsx:28, Friends.tsx:352, :357, SettingsScreen.tsx:1493, Stats.tsx:381, :383, :397, Encore.tsx:1463, encore/bits.tsx:88, badges.ts:206, :885, all renamed or deleted.

**Almost (154 lines).** Whole-string "almost" / "כמעט". These are item-status ids (itemStatus.ts, statusLadder.ts, snapshot.ts, progressSeries.ts, stretch.ts, ProgressOverTime.tsx, PracticeKeys.tsx) → `'near'`; take-verdict ids and labels (diagnose/*, analysers, Drills.tsx:3183, :3196, :3312, :3424, TakeReview.tsx:33) → kept; and prose. G2-h checks item-status contexts only.
