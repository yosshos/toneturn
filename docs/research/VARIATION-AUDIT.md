# Variation engine audit, 2026-12-18 (read-only, code + grep, no tests run)
Paths under C:\Users\user\Documents\Projects\ToneTurn\src\engine unless noted.

## 1. Where it lives: one core, three side selectors
CORE (shared): drills/variation.ts pickVariation:251 (+ pickConstraints:216, axisScore:206), table drills/variationAxes.ts VARIATION_AXES:55, axesFor:370, axisUse:481, axisWeak:509; armed in drills/coach.ts varyArm:2010 (key session via keyCoach AND the rotation/By topic AND list runs: one call site). Improv constraints go through the SAME pickVariation (share:'improv', variation.ts:262; coach.ts:2053 stageCtx). Good: that part is one engine.
WHICH-SLOT selection (what to practise): select.ts needOf:71 / pickSet:87 / pickBudget:208 / nextVisit:268, used by keyCoach.keySelect:1015 (By key), coach.armSpiral:520 (By topic keys), coach.armKeySpiral:578 (list runs), dailyAllocation.pickCells:357 (daily workout), piece/bps.ts:1383 and ui/dailyPlan.ts:478. One function, but it ranks by need (mastery gap, staleness, week coverage, due), never by axis variety.
DUPLICATES / side selectors:
 a. harmony/variant.ts pickStep:113 (chart player, ui/ChartTake.tsx:156): seeded random, 1/3 newest step else a lower open step. No use, no weakness. openSteps:95 returns only V0 for improv (so no harmonic variety in improv).
 b. piece/pieceVariants.ts:384: own lexicographic ranker (weak, subW, usedHere, usedAll) over the same axisWeak/axisUse inputs. Same signals, different formula than variation.ts:206.
 c. keyCoach.leadRotate:1091 (lead rule): key session only; By topic, daily workout, list runs have no lead rotation.
 d. diagnose/*, earLevel.coveragePicks:709 (least-covered first, random ties), Voice (voiceEar.sessionEarItem seed): their own pickers; Ear is least-covered-first, not weakness-weighted.
 e. Level test (drills/levelTest.ts): fixed strands, one take per step; only the key varies by design. No engine.

## 2. Axes today (table has 40 rows; "built" = transform exists)
Built for Drills via axesFor/exprCandidates: dynamics, touch (staccato/pedal lengths), feel (swing, click, slow), register 8va/8vb (regDir:283, scales/lines only), rhythm dotted (scale single-line parallel only, :381), hand-split (splitsFor:356, from the sub-area's own level, splitFrom), colour (only set:w4-(v|iiv)-(iii|vi), s9 only, :292,385), licks (keyLicks, k-sharm hl-3b/ta/7a only). Improv only: 33 constraints (interval-set, skip-step, density, note-pool, target, space, sequence, register, dynamics, time-feel, texture, dyads, inversions, duties).
HELD (listed, no transform): order, hands, inversion (Drills), hand-interval, texture (Drills), comp-rhythm, canon, polyrhythm, approach, ornaments, passing-chords, voicing, top-voice, lead-direction, substitution, decoration, pedal, hidden-notes, start-degree, silent-bar, vanishing-click. NOT AN AXIS AT ALL: extension/tension (only V1 "extensions" in harmony/variant.ts for the chart player), major vs minor (a spec flag per level, MINOR_FROM_TIER keyMatrix:52, not rotated by variation), drop2/drop3 (separate levels), tempo band (tempo engine, not the selector), key and scale/mode (they rotate by SLOT selection: by-topic keys via armSpiral; scale options = separate ladder rungs with pick:optIs(n), topLadder.ts:177).

## 3. Selection rule
Variation pick (variation.ts:206): score = use/maxUse + success; lowest first; use = takes over all keys (axisUse), success = channel clean share / ax verdicts / con marks (axisWeak). Variety: never the previous mark (:266), never same combo twice (:216 avoid), straight at least 1 visit in 3 ((h>>>8)%3 :286), first visit straight, VARY_GAP 4 plain takes, session must meet lick+dynamics once. Unknown success counts 0 = "weakest", so an untried axis beats a measured-weak one (intentional-looking, undocumented).
Open-level gate: axes open by own sub-area level (W per sub-area coach.ts:2040-2056; split from splitFrom; improv constraints from c.from..to; licks need the prior lick step); the base item passed canOffer, the variation item itself is NOT re-run through canOffer (offer/gate.ts:223): relies on the base. Slot selection (needOf) uses cleanBpm/target gap, days since, week count, due; NOT error rate by category, not comfort; subGate window gate+1 / gate-2 (practice/subGate.ts).
WHERE NOT: pickStep (a), pieceVariants (b, own formula), Ear (random ties), Voice, level test (by design), games (fixed).

## 4. Coverage per surface
- Key session (By key): slots by needOf + lead rotation + round quota (keyRound) + varyArm = full engine. Rotates exercises, rungs, scale options (as rungs), licks; NOT voicing/extension as axes.
- By topic (row = one step across keys): key rotation (armSpiral) + varyArm. Full.
- Daily workout: cells via pickBudget (needOf + week key bonus 0.25); the block then runs the coach in list-run mode (armKeySpiral) so varyArm applies if the item is acquired; no lead rotation, no axis choice at plan time.
- Path / practice session frame: path node opens a drill/game; variation only inside the coach.
- Piece coach: separate (b) for learned-piece variants; spot-fix is not the axes.
- Licks: via licks axis in k-sharm arpeggio stages only (3rds/triads/7ths); k-keylick levels also rungs.
- Improv: same engine (good), but shadow until 2027-01-08 (constraints never change a verdict).
- Harmony / Comping / Solo-piano steps (k-sharm, k-cadlib, voicings, k-comp, k-tex, k-lh): get dynamics/touch/feel, hand-split (where splitChords exists), colour on 4 sets only. Voicing, extension, rhythm pattern, LH role are SEPARATE LEVELS or fixed per spec (cadenceLibrary.ts:63-142, generate.ts:2902), so they rotate only when pickSet happens to pick a different rung, never as a "same step, other realisation".
- Ear / Voice: own pickers; no shared axes.
- Level test: breadth-first; varies key and which strand step only.

## 5. Scope
(a) one step with variation: EXISTS (By topic row, TopicTree onRow, ui/TopicTree.tsx:161 -> startFamily; varyArm active).
(b) sub-area across its open steps: NOT as a user action. Only the key session's round gives each sub-area a visit per key (keyRound.ts, one slot per sub-area subGate group), and the By topic tree has no "practise this sub-area" button (tree rows only; subTree.ts has the rows and levels already). Needs: a run source = subTree sub-area's open rows (subWindow + canOffer) fed to armKeySpiral (list run on the key axis), a key policy (current key or rotating), and the quota/need logic of select.ts.
(c) whole area: not available; same mechanism with area -> sub-areas (round-robin by group, like keyCoach `group`).

## 6. Gaps vs the owner's Harmony / Comping / Solo wish
1. Harmony: no axis rotating voicing variant (shell/rootless A,B/drop2/drop3/quartal/upper structure) x extension (9,11,13 separately and combined) x major/minor within the open level. Each voicing is its own level; extension and major/minor are fixed in the spec; only dynamics/touch/feel/split/s9 colour vary.
2. Comping: comp-rhythm axis is held (NO_TRANSFORM, variationAxes.ts:69) although the transform is trivial: chartKind(ref, voicing, rhythm) already carries the rhythm (chartDrills.ts:226,233) and axisDrill's 'colour' case (:465) is the exact template. RHYTHMS (chartDrills.ts:37) list exists.
3. Progressions growing in Harmony as they open: ladder steps open one by one (k-cadlib-1..42) and sets are fixed per level; no "pool of open progressions" that the picker draws from; colour axis only on w4-v-iii/vi.
4. Solo piano LH roles: k-lh / k-tex / k-comp are separate levels; no rotation of LH role over the same chord chart (stride/Alberti/shell/walking) as an axis.
5. Variety is gated by acquired item + clean take + 2 in 3 visits + gap 4: in a 15 min session an item may never reach a variation. For Harmony/Comping the take count per session is the binding limit, not the axis list.
6. pickStep (chart player) ignores use and weakness: it can give the same V-step repeatedly to a learner weak at it.

## Proposal (one engine, axes registry, selection = variety x weakness x open level, scope = step/sub-area/area)
P1 [S] Unify selectors: make pieceVariants and harmony/variant.pickStep call one `rankAxes(candidates, use, weak, prev)` extracted from variation.ts:206 (documented unknown-success rule). Remove the (b) formula and (a) random. Sweep test: picks favour least used + weakest, never same twice.
P2 [S-M] Comp-rhythm axis: axisDrill 'comprhy' case swapping the CompRhythm in chartKind; axesFor offers rhythms open at the sub-area level (Comping area gate). Hand-split already exists.
P3 [M] Voicing x extension x mode as axis "realisation" for chart/harmony items: registry row per axis with {id, domain(item) -> values, openAt(level)->values, transform(drill, value)}. The table VARIATION_AXES already is the registry; make `built` rows carry transform + openAt so axesFor is a loop (today hand-written if-chain at variationAxes.ts:370-388). Extension values only from verified theory (memory only-verified-theory; V1 extension map in harmony/variant.ts:179 is the source). Major/minor as a candidate key-axis when both are open (MINOR_FROM_TIER).
P4 [M] Progression pool: a level's progression sets as a candidate list (set:<id>), drawn by the same rank, growing as levels open (offer gate). Colour axis generalised from the 4 sets.
P5 [M] Scope runs: sub-area / area run = candidate generator over subTree rows (subWindow + canOffer) -> armKeySpiral (list run) with `group` = sub-area so pickSet balances; UI = a "Practise this sub-area / area" action in TopicTree, and Daily workout block uses the same generator. Add lead rotation to list runs (move leadRotate out of keyCoach into select.ts).
P6 [L, later] Solo LH-roles axis (needs content decisions); Ear/Voice onto the registry.
Risk: variation items get own ids (`:x-`, `:reg-`, `:split-`) so ladders/pass rules stay frozen; each new axis needs axisUse/axisWeak id parsing (variationAxes.ts:481-549) and an axisGrade verdict, or its weakness stays unknown (counts 0 = favoured). Do P1 before P2-P3. Owner decisions needed: extension list per level, whether a realisation take may ever count toward a pass (today never).
