# Review: SPEC-SCALE-SWITCHING v4, round 4 (2026-11-29)

**Reviewer.** An independent, spec-only review. I worked read-only against `redesign-v2` at `798fddaf`. The working tree has uncommitted edits in six `src/ui` and `src` files (App.tsx +1 line, and others). Every citation I checked still sits at the stated line.

**Method.**
- I read v4 in full, together with round 3 and the §12 v3.1 and v4 entries.
- I re-ran every earlier probe: `sw2/rot.mjs`, `lrs.mjs`, `seam.mjs`, `ton.test.ts`, `r2.test.ts`, `sw3/lrs2.mjs`, `bass.mjs` and `mono.test.ts`. All give round 3's numbers. The spec header says the `sw3/` probes were re-run for v4; the brief says they were not. Either way the results are unchanged.
- I wrote new probes in the scratchpad folder `sw4/`, outside the repo:
  - `rot4.mjs`: the v4 rotation rules over 400 days. It models 1–2 keys a day, 3 rebuilds per key, sessions abandoned before visit 2, K mastered during its take, and two-device merges.
  - `spell.mjs`: the HS3 and HS1-twin letter-rule spelling in all 12 tonics.
  - `hs3.mjs` and `hs3line.mjs`: full HS3 and HS1-twin lines, 2 bars a chord on the minor 6th-dim scales, in 12 keys × 2 directions × 4 start tones.
  - `meas.mjs`: hesitation as the 2nd-largest delay, and the acc / chg verdicts.
  - `comfort.test.ts` (vitest against the repo): the `comfortKey` / `comfortOfId` round trip on real `itemIdOf` ids.

## Verdict: **NOT CLEAN**

Round 3's R1–R8 are resolved in substance, and the mechanics I was asked to simulate hold. Five of the six substantive issues sit in the new v3.1 Harris material or in v4's own wiring:
- the HS3 / HS1-twin spelling rule fails in half the keys (U1);
- the HS3 line construction contradicts its own test (U2);
- the T8 tier rests on a mis-mapped source (U3);
- one rotation hole is left (U4);
- the `vyN` increment sites overlap (U5).

The sixth, U6, is an older gap in how `vary` is encoded, which v4 did not touch. All six are local and none needs a redesign.

---

## Status of round 3

| Item | Status | Note |
|---|---|---|
| R1 rotation wiring | **Mostly resolved** (U4) | `rot4.mjs`: 0 empty visit-2s (guitar without C included), 0 changes across rebuilds before or after the take, two keys a day correct when the write is skipped for the second key. Merge rule (2) is deterministic. One hole: K mastered during its own take |
| R2 scoped assertion | **Resolved** | `mono.test.ts` re-run: 391 drops, all outside the four strands' new families. A1 is logged in §10.2 |
| R3 `comfortOfId` | **Resolved** | `comfort.test.ts`: 18 real ids (`harris-16`'s catalogue specs, h16 op 2–5, h24 op 0–5, `sw-cycle` at `pb4` with op absent / 0–3) all round-trip. Absent and `op0` share a key, as intended. Component order with `:pb4` is minor 14 |
| R4 `sib` in `gen()` | **Resolved** | The key `itemIdOf|tempo|vary??0|sib??''` (notes.ts:324 today `itemIdOf|tempo`) separates the siblings. The root-start sibling has a gap (U6) |
| R5 acc / chg | **Resolved** | `meas.mjs`: CH4 op 0 with one `no-ct` in 4 changes gives almost; 1 miss in 7 almost, 2 not; 2 in 11 almost, 3 not; SW5 op 0 with 1 miss in 5 almost. The `chg` denominator at real switches is minor 9 |
| R6 chord-scale set | **Resolved** | D4 and §3.3 say it plainly. Which `menuFor` entry is meant is minor 10 |
| R7 `vyN`, frozen drill | **Resolved as a rule**; the sites are wrong (U5) | Level test `drawVary(itemId, vyN, all sides)` ✓. Frozen drill ✓ ("Again" wording: minor 11) |
| R8 SW4 upward only | **Resolved** | `seam.mjs`: step, m3 (D♭ → E, G♭ → A) and tritone (D → A♭, E → B♭, A → E♭, B → F) partners all have ≤ 7 accidentals and none has a double accidental. N = 14 per interval ✓ |
| Minor 1–17 | **Folded** | Checked one by one. Bass bound 2k − 1 with W = 11–12 (`bass.mjs` re-run: 30,576 switches, 0 without a tell, tells by index 11). The SW5 wraps change 2 notes. `quartersDrill` at rubato.ts:67. Trace `v: 6` and the cast. "Diagnosed" stage takes. The F1 test is concrete |

**Simulated and confirmed.**
- **Hesitation as the 2nd-largest delay.** A wait at 2 of 7, 2 of 11 and 2 of 12 switches fires `switch-wait`; v3's 80th percentile gave 0 at 11–12. One stray onset gives 0. Jitter under the floor gives 0. Undefined when fewer than 2 switches or changes count (minor 8).
- **SW4 partners.** Upward only, N = 14, spelled as §3.6 says.
- **HS3 chord tones on the beats.** Stepping an 8-note m6-dim scale from a chord tone puts a chord tone on every beat, with 0 exceptions over all cases. The half step into each chord does not follow by itself (U2).
- **HS3 theory against BARRY-HARRIS-THEORY §3–§4.**
  - The four m6s (Dm6 F A♭ B, a minor-3rd cycle) and their rootless-9th identities are right.
  - All four minor 6th-dim scales share D♭° = {D♭ E G B♭} as their passing diminished (`hs3.mjs` prints the four dim sets: identical).
  - The descending order Bm6 A♭m6 Fm6 Dm6 is HS2 op 4 (E7 D♭7 B♭7 G7) thought as the important minors.
  - Dm6 → Cm6 works: A natural is in Cm6.
  - The V7-bass caveats are rightly set aside for a chain whose chords own their bars.
  - "Never inside one bar" matches §9 (BARRY-HARRIS-THEORY.md:158).

---

## Substantive issues

### U1. The HS3 and HS1-twin spelling rule overflows in 6 of 12 tonics, and §9 asserts it never does (SPEC:97, :636)

**What the rule gives.** HS3's note says the chain "is transposed and spelled by letter from the tonic; the same 7-accidental check applies". In C the four roots take letters tonic +1, +3, +5, +6 (D F A♭ B). Transposed by that rule (`spell.mjs`), the minor keys of the chord roots are:

| Tonic | Chain | Over 7 |
|---|---|---|
| C, D, E, G, A, B | e.g. D: Em6 Gm6 B♭m6 C♯m6 | none |
| D♭ | E♭m6 **G♭m6 (9♭) B𝄫m6** Cm6, and the Cm6 resolution = **D♭m6 (8♭)** | 3 |
| E♭ | Fm6 A♭m6 **C♭m6 (10♭)** Dm6 | 1 |
| F | Gm6 B♭m6 **D♭m6 (8♭)** Em6 | 1 |
| G♭ | A♭m6 **C♭m6 E𝄫m6** Fm6, and the resolution **G♭m6 (9♭)** | 3 |
| A♭ | B♭m6 **D♭m6 F♭m6** Gm6 | 2 |
| B♭ | Cm6 E♭m6 **G♭m6 (9♭)** Am6 | 1 |

**The HS1 twin.** The m6 on G♭7's 5th is **D♭m6** (D♭ minor, 8 flats) in every key (`spell.mjs`, second table), because HS1 spells its dominants by `keyName` (G♭7 … B7).

**Effect.** The §9 test "spelled by letter (A♭m6 in C), ≤ 7 accidentals in all 12 keys" fails as written, and no fallback is defined. §3.6 says "no fallback exists" for the pair rungs, which is true there but not here.

**Fix.**
- Spell each m6 chord, and the Cm6 resolution, by letter from the tonic **unless** the root's minor key would exceed 7 accidentals or need a double accidental. In that case use `keyName(root, true)` (`MINOR_NAMES`, generate.ts:95: C C♯ D E♭ E F F♯ G G♯ A B♭ B, never above 6).
- In C this keeps A♭m6. In D♭ it gives E♭m6 F♯m6 Am6 Cm6 → C♯m6 (or keep the D♭ tonic and name the resolution "D♭m6 (= C♯m6)", as the cycle seam does).
- Simpler alternative: `MINOR_NAMES` throughout. That gives G♯m6 in C, which is the owner's spelling, and it is what h17 already uses for m6 (`km`, generate.ts:3938).
- The HS1 twin then gets C♯m6 for G♭7.
- Rewrite the §9 row to assert the chosen rule.

### U2. "A half step into each chord, as h16" contradicts "each chord's notes in its minor 6th-dim scale" (SPEC:94, :636, :651)

**How h16 makes the approach.** Each span ends with a chord tone on beat 4, then a chromatic approach on its "and": `appr = tgt + 1 === q ? tgt − 1 : tgt + 1` (generate.ts:3954–3955). That note is chosen relative to the next chord only.

**What the probe shows** (`hs3line.mjs`; 384 spans per HS3 option and 1,152 for the twin, 12 keys × 2 directions × 4 start tones).

| Option | Spans where the scale's own last 8th is not a half step from the next chord, so an approach must be made | h16's approach note outside the current chord's scale |
|---|---|---|
| op 0 (desc → C6) | 138 (36 %) | 66 (17 %) |
| op 1 (desc → Cm6) | 105 (27 %) | 43 (11 %) |
| op 2 (asc → C6) | 151 (39 %) | 4 (1 %) |
| op 3 (asc → Cm6) | 128 (33 %) | 4 (1 %) |
| HS1 twin | 791 (69 %) | 389 (34 %) |

An approach outside the scale is neither "in its minor 6th-dim scale" nor D♭°. So built "as h16", the §9 assertions "each chord's notes in its minor 6th-dim scale" and "D♭° the only passing diminished in op 0–3" fail.

**A rule that always works (proved by `hs3.mjs`).**
- Every pitch class outside D♭° is a half step from a D♭° tone: C° tones lie a half step below one, and D° tones a half step above.
- The family's chord tones are exactly the complement of D♭°.
- So every next-chord tone has a neighbour in the current family scale, and this holds for all 48 HS3 pairs and all 144 twin pairs, the C6 and Cm6 resolutions included.

**Fix.** Define the span ending:
- The last 8th is a note **of the current chord's scale** a half step from a chord tone of the next chord.
- The target is that next-chord tone nearest the beat-4 note in the direction of travel. When the only in-scale approach lies on the other side, the line turns there.
- For HS3 the approach is then always a D♭° tone or a chord tone, which keeps the §9 test true.
- Alternatively keep h16's chromatic approach and change §9 to "every note in its scale except the approach 8th". Either way, say which, and state the target rule. P4's "reuses the same chain builder" does not decide it.

### U3. HS3's T8 rests on Track B's H-5, which is not the T scale, and on a caveat the next bullet sets aside (SPEC:94, :98)

**The source.** The note says "the doc places the full m6 family … only at the Harris way's top tier (H-5, BARRY-HARRIS-THEORY §4, line 76)".
- H-5 is tier 5 of Track B's own 1–5 scale (harrisTrack.ts:122–126, `HarrisTier`), not T8.
- Line 76 restricts Fm6 and Bm6 **as thought chords over V7**.
- SPEC:99 then says, correctly, that the V7-bass caveats do not apply to HS3.
- So the stated reason does not support the tier.

**Why it matters.** T8 is the Master tier (memory: top-tiers-decisions), and SPEC-SKILL-MAP's content-tier rank lets the tier set the rank a pass proves.
- Technically HS3 is no harder than HS2. An 8-note 6th-dim scale puts chord tones on the beats by itself, while HS2 (h16) needs the half-step rules over a 7-note scale (`ruleDown`, generate.ts:3949).
- A pass at h16's tempo range (`[2.33, 4]` nps, generate.ts:6353) would place a player at Master on `line-jazz`.

**Fix.** Put HS3 at **T7** beside HS2 (the planner prerequisite HS2 already keeps the order). Or record T8 under `owner:SW-T` with an owner-confirmed reason, not the H-5 one. If a T8 form is wanted, it is HS3 at a T8 speed rung, as SW6 does for the switch rungs.

### U4. The sticky block is lost when the K take masters K's last open rung (SPEC:488, :490)

**How it happens.**
- Rule (1) keeps today's block "if it is in `avail` for this key".
- For K, `avail` requires an open rung (`rungNeed` not `s = 2`).
- A K visit is one climb to the rung's target, so the take that reaches the target can close K's last open rung. `keyLadderPicks` also drops a rung passed today (`justPassed`, keyIndex.ts:752, used at :860).
- The next rebuild (resume, App.tsx:3509, Drills.tsx:559 / :853) fails rule (1) and moves to rule (3). Visit 2 becomes another block, the K visit just played disappears from the ladder, and a second rotation block is served that day.

**Probe** (`rot4.mjs`, 400 days): 12 such flips with K open half the days, 29 with K always open (15 % chance per K take of closing the last rung), 19 on guitar.

**Write condition.** The rule "the second key writes nothing" only works if the write site knows whether some block already carries today, which the visit-2 take cannot see unless it is told. The merge case has the same dependency.

**Fix.**
- In rule (1), a block stamped today stays available if it has **any** candidate rung, mastered or passed today included. That is, the open-rung test applies only in step (3).
- State the write as one condition: write `rotLast[b] = today` at the visit-2 take start **only if no block carries today**. This covers the two-key rule and needs no branch flag.
- Tests: K masters its last rung during the visit-2 take, then a rebuild keeps K as visit 2. And the write is skipped whenever any block carries today.

### U5. The `vyN` increment sites overlap, so some takes advance it twice (SPEC:298)

**The overlap.** §4.2 lists four sites: the stage branch (Drills.tsx:2253), the rubato-only path through `done` (:2240), `takes += 1` (ladder.ts:136), and `applyTake` at Drills.tsx:3150. But:
- the rubato-only path calls `done` (Drills.tsx:2022), which calls `applyTake` (:2095), which runs ladder.ts:136;
- the level test (:3150) and the other `applyTake` callers (:3215, LickTrainer.tsx:194, EncoreRun.tsx:114) all reach ladder.ts:136 too.

**Effect.** Implemented as listed, rubato-only and level-test takes advance `vyN` by 2. With even N (8, 14, 16, 28), a step of 2 visits only half of the permutation, so half the lines never come.

**Fix.**
- Use exactly two sites: inside `applyTake` beside `takes += 1` (covering timed, rubato-only, level-test, challenge, Licks and Encore takes), and at the stage branch after Drills.tsx:2253 (free and quarters stage takes, which never reach `applyTake`; rubato-only returns before it at :2240).
- Advance only for items whose kind draws a `vary`, so `vyN` does not appear on every item.
- Test: every take kind advances `vyN` by exactly 1.

### U6. `vary` has no defined encoding, its default is invalid on SW2, and the root-start sibling can equal the intended line (SPEC:295–296, :301, :573, :627)

**The gaps.**
- `vary` "encodes the start degree (0–6), the start direction and … the partner side", and absent means "degree 1, up, partner a 5th up".
- SW2 allows only degrees 3–6 (SPEC:188), so its default is not a legal line. The catalogue, planner, `classifyOption` and all-levels tests generate exactly that default.
- The CH rungs encode something else (the first chord's start tone × direction, SPEC:315).
- The root-start sibling is "a `vary` with degree 1 and the same direction". When the take's own draw is degree 1 (1 in 7 SW0 takes), the sibling **is** the intended line. `switch-root-start` then fits trivially, and §9's "the siblings … differ from each other and from the intended line" fails.

**Fix.**
- Define `vary` as an index into a per-kind ordered draw table, and give the tables: SW0 / SW1 / SW4 pairs / cycles / SW5 as degree × direction (× side); SW2 as degrees 3–6 × direction × side; CH as start tone × direction.
- Default 0 = the first entry (SW2: degree 3, up, 5th up).
- The root-start sibling = the entry with degree 1, the same direction and side.
- `switch-root-start` is not evaluated when the take's own degree is 1, and the distinctness test excludes that case.

---

## Minor notes

1. **HS prerequisites (SPEC:92, :94).** "`harris-10` (minor 6th-dim scale, generate.ts:6330)" is the m6 / diminished **block chords** level (`h10-minor6dim`). The scale is `harris-25` (`h1-linear` op 1, generate.ts:6366). For the HS1 twin, `harris-18` (the important minor through 6th-dim scales, `h18-sixfive`) is the natural predecessor.
2. **Stale lists.** D2 (SPEC:24) and §6.3 (:513) say "HS1–HS2". §10 P1 (:648) lists the `comfortKey` option for "switch families, `h16-chains`" only, without `h24-m6chain` or `comfortOfId`.
3. **Tonality order (SPEC:556).** `classifyOption` returns from `sp.minor` / `d.tonic.minor` and from `SCALE_NAME[sp.scale]` (`'six-dim-m'` → minor) **before** it reads `TONALITY_DECIDED` (tonality.ts:142, :152 vs :154–155). So `h24-m6chain` specs must carry neither `scale` nor `minor`, and the generator may set `tonic.minor` only for op 1 / 3; otherwise op 0 / 2 / 4 / 5 classify minor. The stated reason ("m6 would read `\bminor\b`") is also off: `m6` does not match `\bminor\b`, though "minor 6ths" in a title would.
4. **Level-test guards (SPEC:546).** tests/levelTestByDifficulty.test.ts does not order strands. It tests `testedLevelIds` and "every guitar / bass rung proves its own level". The guard that bites new rows is tests/levelTestPaths.test.ts (every step reachable, every tier a possible result). Also, the HS rows go after `k-hlfast-1` (T8), so `harris-28` (T7) would follow a T8 row.
5. **`LINES` position (SPEC:538).** "after the first ii–V–I line row": no `LINES` row is named that way (levelTest.ts:214–232). Name the row.
6. **"jazz focus only" (SPEC:539).** `LINES` is offered whenever emphasis ≠ classical (levelTest.ts:247), and "jazz focus" is a retired term (memory: style-focus). `k-changes-4` in `LINES` is then never placed for classical emphasis; say whether that is intended.
7. **Top of the family.** `harris-29` → `harris: 30` exceeds the top level and is capped by `testStart` (levelTest.ts:757–760), so a player who passes HS3 starts at HS3. State this, or place `harris: 29`.
8. **`hes` with fewer than 2 counted switches or changes** (a short chart, or mostly wrong switches) is undefined. Define it as 0, or as the single value.
9. **`chg` at real switches.** `no-ct` applies at every change, switch or not (SPEC:374), but `chg = right changes / changes`. Say whether a real switch's bar note counts in the `chg` denominator, since §9 tests "CH4 op 2: `no-ct` also at a real switch".
10. **`menuFor` returns a menu** (rotation.ts:305). Say which entry sets the pitch-class set on the written CH rungs: the first, min-0 entry, or the rotation's per-bar pick.
11. **"Again" (SPEC:299).** "Again" shows the line just played, yet the next take draws a new line. Say that the new line appears when the result screen is left, before Ready and the count-in (memory: brief-before-task), so the player never reads a line that changes under the count-in.
12. **`open` outside the key session.** Train, the path step and hands-free takes call `drawVary(…, open)`. Say which gate gives `open` there: `linkPrereqOf`, or all sides.
13. **`rotLast` storage.** It is synced (merged by `max`), but its home and its absent value ("never served", oldest) are not stated, nor is the write site (the key coach's visit-2 take start).
14. **Component order.** Fix the order of `:op<n>` and `:pb4` in both `comfortKey` and `comfortOfId`. My probe used `…:pb4:op<n>`; the round-trip test would catch a mismatch.
15. **The 8-note scales as single lines.** BARRY-HARRIS-THEORY §5 says the 6-dim scales are "first a chording tool" and the single-line default is the 7-note scale with the rules (lines 100–101). HS3 and the twin follow the app's own precedent (`harris-18`, `harris-25`). Cite it, so the line use does not read as unverified (memory: only-verified-theory).
16. **Trace versions.** From v6 on, `v` no longer tells whether a trace was diagnosed (v5 meant "a v4 trace with a diagnosis"); only `wv` / `wvN` do. No reader depends on this today (the only `v` reader is `t.v < 4`, evidence.ts:43). Note it in tendency.ts's comment.
17. **Header.** The evidence SHA is `061d9acc`, while the branch head is `798fddaf`. Since `src` has uncommitted local edits, say the citations were checked against the working tree.

---

## Verified as stated (no action)

- **Rotation.** `ROTATION` (stages.ts:412). The fall-through `find` (:476). `KeyLadderOpts` (keyIndex.ts:795). `per` (:846). `rungNeed` `s = 2` (:484). The rebuild sites App.tsx:3509, Drills.tsx:559 / :853 and PracticeKeys.tsx:367. `lrs.mjs` reproduces the §6.1 table exactly. `lrs2.mjs`: worst C/D/E gap 4 over 5,000 patterns.
- **Increments and traces.** `withStageTake` (rubato.ts:58) and the `oneFree` branch (Drills.tsx:2253). The rubato-only `done` (:2240). `takes += 1` (ladder.ts:136). `TakeTrace` `v: 1…5` (tendency.ts:133), with `takeTrace` writing 4 (:507). `withDiagTrace` writes `v: 5` (takeTraces.ts:80–83). `DiagTrace` `v: 5` (:88–98). `diagSite.ts:26` writes `v: 5`. No reader beyond `evidenceEligible`.
- **Diagnosis.** `gen()` key (diagnose/notes.ts:324). `noteMatcherScope` excludes swing and non-scale kinds (:264).
- **Ids.** `itemIdOf` writes `op<n>` only when an option is set, and no `vary` (generate.ts:393–407).
- **Harris.** `H16_ROOTS` [4,3,2,1] / [4,9,2,7] (generate.ts:3884–3887). `opOf(s, 1)` (:3942). The 1-bar `b0 = i * 4` (:3948). `six-dim-m` (:74). The harris levels end at 26 (:6368), so 27–29 are free. `h18-sixfive` and `sixLinePair` put the dim a half step under the m6 root (:3892–3901), consistent with HS3. The ladderAreas harris row (ladderAreas.ts:38). `TONALITY_DECIDED` keyed `${kind}:${option}` (tonality.ts:152). The h16 titles classify `major` and `rh-chains:1` `neutral` (`ton.test.ts` re-run).
- **Level test.** Strands at levelTest.ts:69, :75, :214, :319, :400. Placement from the highest passed row (:752).
- **Measures.** Base clean needs every note right outside the Harris relaxation (analyze.ts:1157–1159), so "clean implies `acc` = `chg` = 1" holds for the switch and CH rungs.

## Open questions

| # | My view |
|---|---|
| Q1–Q7 | Agree as written |
| New | U3's tier for HS3 (T7, or T8 with an owner reason) is the only point that may need the owner |
