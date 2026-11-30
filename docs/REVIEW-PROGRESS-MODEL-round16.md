# Review: SPEC-PROGRESS-MODEL v12.10, §15 "One offer gate" (round 16)

Reviewer: independent. Scope: §15 including §15.8, the changelog §0.24 and its pointers (§14.1, §14.2 Q-OG-2 / Q-OG-6). Checked against the code at HEAD `5832afb5` (src/ is identical to `bdfbb1b5`; no uncommitted changes under src/ were visible, and none were judged): `src/engine/offer/gate.ts`, `graph.ts`, `src/ui/dailyPlan.ts`, `drills/keyIndex.ts`, `drills/plan.ts`, `pathPrereq.ts`, `path.ts`, `courseStart.ts`. Also checked against SPEC-DAILY-ALLOCATION v16.5, SPEC-TEACHER-VIEW v32.4, SPEC-LEVEL-TEST v2.11, SPEC-PLACEMENT v3.12, SPEC-BADGES v13.8, SPEC-SKILL-MAP v7 and SPEC-SOCIAL v2.6.

## Verdict: NOT CLEAN (2 major, 7 minor)

Round 15's three majors are fixed as written, and so are its ten minors. Two problems remain, and both come from the new fixes:

1. **The playing-source interim does not keep today's semantics in the drill selectors.** Today the hubs, the doses and the matrix apply no row-13 edge at all. From OG-1 they apply it, and its interim routes (a ✓, a Placed step, or `drillStart` above the source) only help placed or path-ticked learners. Nothing serves an unmet playing source, so whole families drop out of the plan. One example is a new drummer after the course-start taste.
2. **The taste's `'plan'` verdict is undefined, and under the ordinary rules it fails for most "new" tastes.** So brand-new learners get "A taste of what's ahead" on their first session, which contradicts the spec's own examples (`g-chords-2`, `d-rock-1`).

---

## Round 15 findings: verification

| R15 | Status | Note |
|---|---|---|
| M1 taste terms | **Fixed as worded** | The waiver applies only when the `'plan'` verdict fails (E3, §15.4 `start.taste` / `start.real`, Q-OG-6). Takes are credited (`ItemState`, `EarTrial`, XP, minutes, badges, own evidence). Nothing is stamped `entered`. "Never re-offered" and "before any measured take" are gone. The new problems are major 2 and minor 4 |
| M2 playing sources | **Fixed for the cases it names; not fixed for unplaced learners** | §15.2 (b) "Playing-source musical edges until OG-2b": met by ✓ (any tick source), Placed, or `drillStartOf(sourceFamily)` > the source level. Rows 1–3 stay enforced. The confirm take comes at OG-2b, with relays to DA / A+ (§14.1). `og-playing-source` is present and `og-interim-floors` is extended. For learners who have not reached the source, see major 1 |
| M3 C18 / C19 | **Fixed** | Both rows are in §15.8, and they match dailyPlan.ts:126 / :133 / :221 / :241–247 / :256 at HEAD. The OG-2a fixture (a Time Level 3 pianist with `k-rhythm` current level 13) is added. C18's phrase "the dose's current level is always offerable" conflicts with row 13 (major 1) |
| m1 `OWNER_MUSICAL` precedence | **Fixed** | Order: table, then row, then source kind. Default-chain edges are exempt. `og-edge-class` is consistent. The table's contents are not enumerated (minor 5) |
| m2 the "first such source" walk | **Fixed, but the fixture is wrong** | The walk is defined and stops at the deepest source whose own edges are met. Its fixture count is wrong (minor 1), and it has no fallback (minor 2) |
| m3 lessons | **Fixed** | A lesson source is confirmed by its own replay and writes `own`. No `pquick` for lessons, which matches LT §6.2 order 3 ("topic steps only") |
| m4 default chain no-op | **Fixed in the text** | Row 14 and the OG-1 behaviour list say so. The claim depends on which tier the chain uses before OG-2b (minor 6) |
| m5 `oc` | **Fixed** | A-TV-OG uses `oc`. `offerCeil` survives only in the §0.22 changelog row, as history |
| m6 Q-OG-2 | **Fixed** | §14.2 now reads "musical edges own evidence with a confirm check; flow and default-chain edges level-covered" |
| m7 citations | **Fixed** | keyIndex.ts at HEAD: `styleRungTier` :327, `jazzShift` :554, `openKeyRungs` :557, `opensAt` :587, `harrisPrereqOf` :627, `HS_PREREQ_KEYS` :640, `hsPrereqOf` :641, `hsPrereqMet` :651, `prereqEstablished` :668, `cadPrereqOf` :685, `CAD_TRANSFER_KEYS` :721, `cadPrereqMet` :723, `PrereqMemo` :735, `rungReady` :751, `keyWeekCoverage` :809, `keyCeilings` :848, `keyLadder` :866, `keyLadderPicks` :883, its call :897. All correct. One leftover is in minor 7 |
| m8 C11 selector id | **Fixed** | `keyLadderPicks` passes `'key.session'` |
| m9 PR sample | **Fixed** | 45 + 67 + 59 + 45 + 45 + 39 = 300 (404 cells; proportional 44.6 / 66.8 / 59.4 / 44.6 / 44.6 / 40.1, with voice rounded down to make the total 300). `review.dueClosed` is in the matrix family. `da.dose` / `da.concept` are probed through `daLearner` + `doseLevels` / `conceptStepOf`, never through `daPlan` (dailyPlan.ts:203 calls `keyMatrix` first) |
| m10 tick decode | **Fixed for decoding; the marker cannot be built** | The ≥ 10⁹ threshold works: 20261130 × 64 + 63 = 1 296 712 383 < 2³¹, and a plain `yyyymmdd` is < 10⁹. The "schema marker" does not exist (minor 3) |

The registry still has 46 rows, as stated.

---

## Major

### 1. Playing-source musical edges stall drill-selector families for learners who have not reached the source (§15.2 (b) "Playing-source musical edges until OG-2b", §15.3.2 row 13, §15.5 OG-1 / OG-2a "changes nothing", §15.8 C18)

**Problem.**
- **The baseline is wrong.** §15.2 (b) says these edges "keep today's semantics in every selector until OG-2b". Today the row-13 waits (`LADDER_AFTER` / `LADDER_WAITS`, path.ts:479, pathPrereq.ts:172–199) exist **only in `buildPath`** (path.ts:1382, :1424). `drills.hub` (`candidates` / `currentLevel`, plan.ts:228–258), the doses and the matrix apply none of them. Row 13 itself says "from OG-1 also in the key matrix and every drill selector". So in those selectors the interim adds a gate that today does not exist. Its meeting routes (a ✓, Placed, or `drillStart` above the source) help only learners who were placed or have path ticks.
- **Nothing serves the unmet source.** §15.2 (c) says "the gate filters, the planners order". A-DA-OG's "serve its prerequisite first" covers only Ear coverage picks. The hub and the doses run `offerFilter` on the family's current level and drop it. The confirm take for playing sources arrives only at OG-2b.
- **Live cases at HEAD:**
  - **A new drummer after the taste.** `TASTES.drums.new` plays `d-rock-1` (courseStart.ts:436). `d-rock-1` waits for `tech:d-first-5` (pathPrereq.ts:195). The credited taste takes make `d-rock` the only "used" family (`activeFamilies`, plan.ts:236–238: `used.length` wins). Its current level `d-rock-1` is blocked, because `d-first-5` has no ✓, is not Placed and has no `drillStart`. The hub's technique plan is then **empty**. The default family list (`d-strokes`, `d-time`, `d-rock`, plan.ts:241) never contains `d-first`, so no planner closes the source.
  - **A new jazz-emphasis pianist.** The first families are `harris`, `voicings` and `k-ear` (plan.ts:245). `voicings-2` waits for `arpeggios-7` (pathPrereq.ts:180), and `arpeggios` is not active. So `voicings` leaves the hub plan after `voicings-1`. The same applies to `jazz-1` ← `k-vl-3` once `jazz` is used.
  - **The Touch dose.** `control-11` waits for `k-read-1` (pathPrereq.ts:177). C18 states "the dose's current level is always offerable", but the gate blocks it for a pianist with no `k-read-1` evidence. The two statements contradict each other. dailyPlan.ts's `doseLevels` keeps the lower levels, so the dose falls back below the current level. That breaks the no-easier rule (H2 §1.7a).
  - **Items already in progress.** A hub learner who practised `voicings-3` before OG-1 without `arpeggios-7` gets no `legacy` stamp (§15.1 Entered: musical edges must hold), and E4 (iii) never waives a musical edge. That in-progress work leaves every plan at OG-1, which is the opposite of "today's semantics".
- **The spec's own guards disagree.** OG-2a says "changes nothing" and `og-interim-floors` says "every legacy floor gives the same set through the gate as before". Neither holds for these learners. `og-playing-source` only tests the placed and ✓ cases.

**Fix (choose one, and state it in §15.2 (b), row 13, the OG-1 behaviour list and C18).**
- (a) **True parity until OG-2b.** In drill selectors (`drills.hub`, `drills.inKey`, `da.dose`, `da.coverage`, `key.*`, `today.*`, `coach.*`, `dose.*`), playing-source musical edges other than rows 1–3 are **not applied** until OG-2b (the OG-0 state). The path keeps them as today. Row 13's matrix and hub use moves to OG-2b, together with the confirm take.
- (b) **Serve the source.** Keep the edge, and add a selector rule: when a family's current level is blocked only by playing-source musical edges, the selector serves **the source's own family at its current level** in mode `'plan'` (as A-DA-OG's Ear coverage does), never a lower level of the blocked family. The source passes the gate itself, because no explicit edge points up a tier. Register this as a duty of `drills.hub`, `da.dose` and `coach.next`.

Either way, rewrite C18's "always offerable" as "never capped by a tier floor", and add fixtures:
- a new drummer who played the `d-rock-1` taste has a non-empty technique plan containing `d-first` or `d-rock-1`;
- a jazz-emphasis pianist at `voicings-2` with no `arpeggios` takes still gets voicings work or `arpeggios-7`;
- a pre-OG-1 `voicings-3` in progress is not lost (under (a)), or its source is served (under (b)).

### 2. The taste's `'plan'` verdict is undefined, and under the ordinary rules it fails for most "new" tastes (§15.2 E3, `OfferItem` `kind: 'taste'`, §15.1 `tierOf` / `areaOf`, §15.4 `start.taste` / `start.real`, §15.6 `og-taste-labelled`, §14.2 Q-OG-6)

**Problem.**
- **The item is not decomposed.** A `TasteDef` is not one item. Its `run` is one of:
  - several drill picks (drums "a bit": `d-rock-1`, then `d-fills-1`);
  - a ramp of Ear topic levels (Ear "new": `basics-highlow` 1, `find-tonic` 1, `basics-highlow` 2);
  - a `melody` (keys "new");
  - `echoNote` / `echoPhrase` / `beat` items (voice "new", jazz "new");
  - a vocal level (1303, 1304, 1510);
  - synthetic `real:` levels (`real:blues-roots`, `real:chart~tpl:…`, courseStart.ts:381–496, :578–610).

  §15.1 gives `kind: 'taste'` no `tierOf`, no `areaOf` and no node. So "the item's normal `'plan'` verdict" is unbuildable as written. The spec does not say whether the verdict is the AND over the picks, whether one failing pick labels the whole card, or what a pick with no catalogue node yields.
- **Under the ordinary gate, most "new" tastes fail.** For a learner with no history, no placement and no `drillStart`:
  - guitar "new" `g-chords-2` waits on its default chain from `g-chords-1`. The interim chain evidence (1) applies only to hub levels with a `drillStart`; (2) needs a placement; (3) applies only to matrix rungs. So the edge is unmet;
  - drums "new" `d-rock-1` waits on row 13 from `d-first-5` (pathPrereq.ts:195);
  - Ear "new" `basics-highlow` 2 waits on its chain from `basics-highlow` 1. The ramp's own earlier pick does not count before the session runs.

  All three get the "A taste of what's ahead" label on a beginner's first session. E3 names `g-chords-2` and `d-rock-1` as in-level entry items "simply offered in `'plan'`", and Q-OG-6 says the label is for "a self-reported 'well' above the flow". The spec contradicts itself, and `og-taste-labelled` cannot pass with both readings.

**Fix.**
- Define the taste's verdict in §15.2 E3: **evaluate each pick that names a catalogue node** (a drill level, a topic level, a vocal level) as its own `OfferItem`, with the taste's earlier picks counted as met (it is a ramp). Picks with no node (`melody`, `echoNote`, `echoPhrase`, `beat`, `real:*`) always pass.
- Decide which conditions make a pick "beyond": **(a) the tier ceiling, or an unmet explicit musical edge from rows 1–3 or `OWNER_MUSICAL`**. Default-chain edges and row-13 edges into a pick at the course's entry tier (T0–T1) do not label it. The card is labelled when any pick is beyond.
- Give `kind: 'taste'` its `tierOf` / `areaOf` as the maximum over the picks, for the label.
- Correct the examples, and add `og-taste-labelled` fixtures: a brand-new guitarist, drummer and Ear learner see **no** label; a guitar "well" learner (`g-jazz-4`) does.

---

## Minor

1. **`og-path-own-evidence`'s walk fixture miscounts (§15.6, §15.2 (b)).** For `topic:extensions:1` ← `topic:seventh-chords:1` ← `topic:triads:1`, both sources level-ticked, the walk first confirms `topic:triads:1`. `topic:extensions:1` is still blocked afterwards, because `topic:seventh-chords:1` carries only `level`. The next walk stops at `topic:seventh-chords:1`, whose edge is now met. That makes **two** confirm checks, not "exactly one … on `topic:triads:1`". **Fix:** "exactly two confirm checks, `topic:triads:1` and then `topic:seventh-chords:1`, before `topic:extensions:1` is served".
2. **The walk has no fallback and may pick the wrong OR source (§15.2 (b)).**
   - "Taking at each node the first unmet edge's first live source" can take an unplayed source of an OR edge when another source of the same edge is level-ticked.
   - The walk can also reach a source that is neither ticked nor Placed (for example `topic:seventh-chords:1` level-ticked while `topic:triads:1` was never shown). Then no source qualifies as "the deepest level-ticked or Placed source whose own edges are met".

   **Fix:** at each node take a level-ticked or Placed source first. When the walk meets an unticked, un-Placed source, serve that source as the ordinary next step (`'plan'`) if it passes the gate, and no confirm.
3. **There is no tick-row "schema marker" to bump (§15.1 "The tick source").** LT §6.3 defines the carrier only as `ax:all:ticked:8:<k>`, with readers that union "every `ax:all:ticked:*` row … whatever its modulus". It has no marker, and a pre-bits build cannot be told to stop writing. It keeps min-merging plain days over encoded values, which drops the bits. **Fix:** write the encoded values under a **new key prefix** that a pre-bits reader's `ax:all:ticked:*` union does not match (for example `ax:all:tickb:8:<k>`). New readers union both prefixes and migrate plain values. Amend LT §6.3 and `lt-ticked-rows-size` to match.
4. **`entered` for an in-level taste contradicts §15.1 (§15.1 Entered, §15.2 E3, `og-taste-labelled`).** §15.1 stamps `entered` on the first take served by any registered selector in mode `'plan'`. An in-level taste is served by `start.taste` in `'plan'`. E3 ("their takes … stamp no `entered`") and `og-taste-labelled` ("no `entered`", for any taste item) say it must not be stamped. **Fix:** add to §15.1: "`start.taste` and `start.real` never write `entered`, in either mode". Or limit the E3 sentence to waived items and make `og-taste-labelled` assert `entered` only for in-level picks.
5. **`OWNER_MUSICAL` has no enumerated contents (§15.3.1 precedence).** The precedence lists four pairs "such as". The owner bullets (§15.3.2) name more:
   - `topic:reharm-spot:1` ← `topic:jazz-changes:2`;
   - `topic:borrowed-ext:1` ← `topic:seventh-chords:1`;
   - `topic:polychords:1` ← `topic:extensions:2`;
   - `topic:seventh-chords:1` ← `topic:triads:1`.

   `og-edge-class` needs the exact table to be deterministic, and the learner-visible confirm checks depend on it. **Fix:** list the v1 table (the existing concept pairs from pathPrereq.ts:27, :32, :34, :101, :102, :109) in §15.3.2, and let the OG-1 audit append the drill pairs.
6. **The default-chain no-op claim depends on an unstated tier (§15.3.2 row 14, §15.3.1 "Default chain").** "A chain source has tier ≤ the target's tier ≤ `matrixTierOf`, so (3) always holds" is true only when the chain's tier **is** the legacy floor. §15.1's `tierOf` is `contentTierOf`, which is not complete until OG-2b (`offer-gate-tiers-complete`). Content tier and legacy floor are not monotone with each other: `LATER_MINS` rungs, topLadder.ts:446, open at floors that do not follow content order. **Fix:** state that before OG-2b the chain window and interim (3) both use the legacy floor (`levelTier` as `daLearner` builds it, dailyPlan.ts:120–123), so the claim holds by construction.
7. **Leftover citation drift.** The §15 preamble cites `opensAt` at keyIndex.ts:586; row 5 has the correct :587. §15.4's preamble says its sites come from grepping HEAD `099e8c64`, but its keyIndex.ts rows use `bdfbb1b5` lines. **Fix:** use :587, and state the per-file base in §15.4's preamble.

---

## Other checks that passed

- **E1–E4 table, modes and `allowed` lists:**
  - `path.next` and `da.concept` list `test` for the confirm check;
  - `start.taste` / `start.real` list `plan, test`;
  - no `today.` / `path.` / `workout.` / `dose.` / `da.` / `coach.` selector lists `browse`.
- **§15.8 C1–C19 against HEAD:**
  - C18's facts reproduce: `levelTier` falls back to `styleRungTier(l)` for non-rungs (dailyPlan.ts:122), and every area's ceiling is `opts.tier` (:126). `doseLevels` filters with the `'da.dose'` ctx (:241–247), and the dose flag is `timeLv.length > 0` (:256).
  - C19's facts reproduce: `levelId: String(sight.drill.spec.kind ?? 'read')` (:221).
- **SPEC-TEACHER-VIEW v32.4:** `oc` (size, drop order, disclosure) is unchanged since round 15 and consistent.
- **SPEC-LEVEL-TEST v2.11 / SPEC-PLACEMENT v3.12:** A-LT-OG's extension of order 3 to "placed or level-ticked" is unchanged. The lesson confirm now matches LT's lesson rule. The tick-row carrier needs minor 3.
- **SPEC-DAILY-ALLOCATION v16.5:** the A-DA-OG concept-line bullet and the OG-2b relay of "never served except as a confirm take" (§14.1) are consistent with DA §0 decision 4, Q18 and DA-CONCEPT-1. The DA "Ready" row (:455) is replaced by `canOffer(step).ok` as stated.
- **SPEC-BADGES v13.8:** taste takes are now credited, so first-session badges and "no discouraging zeros" hold. A-BADGES-OG is unchanged.
- **SPEC-SKILL-MAP v7:** A-SM-13 is unchanged.
- **SPEC-SOCIAL v2.6:** no new conflicts. Duels, duets, quests and nudges select no items, and friend links are E1.

No spec was edited and nothing was committed. No throwaway files were created.
