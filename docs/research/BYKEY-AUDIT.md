# By-key audit 2026-12-18 (read-only; scratch tests deleted)

## Verdict
The key session is NOT at early-app depth. It is already built on sub-areas (keyIndex.ts keyLadderPicks:1264, pianoRungGate:703,
stages.ts keySessionLadder:545, keyCoach keySelect:934, practice/keyRound.ts). The real gaps are specific (below).

## 1. Candidate pool (key C, major row, sub-area gate = level, window gate-2..gate+1; "gated" = after rungReady/offer gate)
Pipeline: ladderRungs+laterRungs (keyIndex.ts:517,498) = area ladders (topLadder) + k-keylick licks (C) + PIANO_SUB_RUNGS (subRungs.ts: arpeggios L0-2, Solo E, Touch/Time D)
+ improv lines stages (F) + by-ear R; + block G lick pool + block H style rungs (styleRungs:389, major row only). One candidate per sub-area (keyIndex.ts:1330-1345).

| area/sub | L2 built->gated | L4 jazz built->gated | in session? |
|---|---|---|---|
| technique scales/arpeggios/fingers/hands | 13->9, 5->3, 4->4, 3->3 | 22->14, 9->4, 8->8, 4->4 | IN |
| touch dynamics/balance | 4->4, 3->3 | 7->7, 4->4 | one shared group "touchtime" (subGate.ts:rungSubOf) - STARVES (see 2) |
| touch articulation | major row 0 built (minor 2) | 2->2 | touchtime, no major-row rung at L2 |
| touch pedal | closed (first L4) | 5->5 | touchtime |
| time pulse/subdivision | 1->1, 1->1 | 1->1, 3->3 | touchtime; oddmeter closed (first L6) |
| harmony build/connect | 4->3, 8->2 | 22->16, 21->1 | IN (connect gated to 1-2 rungs: cadence flow edges) |
| comping | 7 built -> 0 gated | 7 -> 0 gated | OUT until Harmony prereq steps have a clean take (needsEdges.ts, closedBy); IN once seeded (4/10 sessions) |
| solo bass / lhharmony | 5->3, 7->2 | 9->2, 8->2 | IN |
| solo chordmelody | closed (L5) | 1 built -> 0 gated | OUT until Harmony prereq; IN once seeded |
| solo reharm (roundFree) | 0 built | 0 built | OUT ALWAYS: no rung exists (k-reharm/k-rbr/k-ctone absent from topLadder/subRungs/keyIndex/stages/freshSlot; only reharm-4/-8 as L8 mode views). SPEC-REHARM §11.1 "served in the day's key like the fresh slot" is not implemented |
| improv vocabulary / lines | 2->2, 1->1 | 13->13, 8->8 | IN (lines = closer, >=20 min) |
| byear melodic/transpose/harmonic, reading | block R / fresh | same | ONLY via the single fresh slot (freshSlot.ts, >=20 min, one kind a session: reading > playback > transpose); harmonic only when gate+1>=3 and major row |
| byear sing | credit only | | OUT (by design) |
| repertoire pieces/standards/memory | outside | outside | OUT (keyKind 'outside', no key rungs) |
Minor row: no block H (styles) at all (keyIndex.ts:~800 `if (!minor)`), so comping/bass/etc. thin out; bass 0 gated at L4 minor.

## 2. Selection and the simulation (real ladder + real coach, always-clean player, one key C, 10 days, gates frozen)
Balance mechanism that exists: key round (keyRound.ts) owes every key-based sub-area once per window (4-6 sessions) with a quota of short visits
(roundShort keyCoach.ts:1039); group=area gives one slot per sub-area (select.ts pickSet group rule); scale always opens; reading/lines closer at end.
Lead rotation (keyCoach.ts:1091) compares RUNG ids only (rungOf), never area; the sim did not pass keyLead so lead was always "first" (not simulated).

Sessions with the area, of 10:
| area | L2 (20 min) | L4 jazz (30 min) | L4 jazz, Harmony pre-passed |
|---|---|---|---|
| scales | 10 | 10 | 10 |
| lines (closer) | 10 | 10 | 10 |
| fingers | 5 | 5 | 4 |
| arpeggios | 5 | 4 | 4 |
| hands | 3 | 4 | 5 |
| build | 3 | 5 | 6 |
| connect | 3 | 5 | 3 |
| bass | 3 | 4 | 4 |
| lhharmony | 3 | 4 | 3 |
| vocabulary | 3 | 3 | 3 |
| comping | 0 | 0 | 4 |
| chordmelody | 0 | 0 | 4 |
| reharm | 0 | 0 | 0 |
| touchtime (dynamics/balance/artic/pedal/pulse/subdiv) | 1 | 0 | 0 |
| fresh: reading / melodic / transpose | 5 / 5 / 0 | 4 / 3 / 3 | 4 / 3 / 3 |
| harmonic by ear | 0 | 0 | 0 |
Reading: balance across key-based sub-areas works (each 3-6 of 10); technique is not dominant. But scales + lines are in every session
(fixed warm-up + closer), Touch/Time ~0, Reharm 0, Harmonic-by-ear 0, Repertoire 0.

## 3. Gates and variation
- Level gate: yes, pianoRungGate (keyIndex.ts:703) + subWindow (subGate.ts) per sub-area, review floor belowReview (:720). Respects first level.
- Offer gate + Harmony-prerequisite closing: yes, rungReady (keyIndex.ts:1098) -> offerSpecs/canOffer with needsEdges (offer/needsEdges.ts, met by ANY clean take of the Harmony step or its level closing). Works as designed; side effect: comping/chordmelody invisible until the specific Harmony steps are played, and key-session Harmony picks (1 per sub-area) are not steered to those prerequisite steps -> a learner can wait many sessions. Sim: never opened in 10 sessions unseeded.
- Variation: pickVariation only called inside coach.ts:2074 per visit of an item; the by-key session gets it (dynamics lens / lick / axes), but it varies how an item is played, it does not widen the pool.

## 4. Gaps vs the owner's wish + proposal
Gaps (ranked):
 G1 Reharm has no key rung at all (spec says it should).
 G2 Touch and Time are one shared candidate, no round quota (not key-based), so ~0-1 session in 10. Owner wants them in the rotation.
 G3 Comping / Chord melody locked behind unmet Harmony edges, not steered to (no "unlock" bias toward the prerequisite step).
 G4 Fresh slot carries Reading + By ear + Transpose as ONE item a session (>=20 min only); harmonic by ear and transpose rare; under 20 min none.
 G5 Minor row has no style block; articulation missing in the major row at L2; connect 1-2 rungs gated.
 G6 Lead rotation is rung-based, not area-based; scales+lines fixed every session (2 of 4-5 slots).
 G7 Repertoire (pieces/standards) and Ear exam have no by-key entry.
 G8 Daily workout todayPlan/keyMatrix excludes keyOnly rungs (keyMatrix.ts:169): Solo, Touch, Time, arpeggios L0-2 not in the workout's technique block.
Proposal (one engine, select.ts):
 P1 Add reharm to the pool: a keyOnly rung family (k-rbr/k-reharm steps by level, one per session as the fresh slot, rule x key), via PIANO_SUB_RUNGS block E + roundFree so it joins the fresh rotation as a 4th kind.
 P2 Make Touch/Time two round-owed groups (touch, time) instead of one 'touchtime'; extend isKeyBasedSub-like "owed" flag to free subs with a lighter quota (one per 2 rounds) so they cannot starve.
 P3 Selection score in keySelect: need (existing needOf) + area-balance term (area not played in last 2 sessions in this key + sub-area least practised across ALL keys, not only this key) + weakness; keep group rule one slot per sub-area, but replace the fixed scale+lines with scale as warm-up only and lines in the closer rotation (not in the 4-slot set).
 P4 Lead rotation by area: leadRotate compares area of last lead (store area with lastLead) so two consecutive leads never share an area unless the tempo-build/gate exceptions hold.
 P5 Unlock steering: when comping/chordmelody has 0 gated rungs, add bonus to the Harmony candidate that closes its closedBy edge (closedBy(stepId) from needs.ts), so the gate opens within a round.
 P6 Non-key-able: Repertoire pieces = a "piece of the day" line at session end (piece coach's next spot, or a piece in this key when one exists: pieces have their own key, so by-key only suggests a piece whose key = session key, else the due piece); By-ear (Ear course) not in by-key except the fresh slot; Standards = tune in this key via tunes engine as a closer alternative. Never forced into the key round (owner: pieces have their own key).
Risk: touching keySelect / pickSet changes goldens (daGolden-style key session tests: keySessionSubArea, keySession2.sim, keySessionFlow); pass rules unchanged (frozen). Do P1-P2 first (additive), P3-P5 behind one test per principle (area-sweep test: over 12 sessions every open key-able sub-area appears).
Regression test: extend tests/keySessionSubArea.test.ts walk() with a Level 2 and Level 4 jazz profile asserting every open sub-area (incl touch, time, reharm, comping once prerequisite passed) appears within 2 round windows; lead area never equals last lead area.

## Method notes / limits
- Sim: tests/keySessionSubArea.test.ts harness copy (keySessionLadder + coachStart/Take/After), always-clean player, key C major only, gates frozen at level, no keyLead stored, Harmony-seeded variant = every build/connect step clean in all keys. Real learners rise in gate over time and use 12 keys, so comping opens sooner than the unseeded sim shows. Files deleted after the run.
- DB not queried.
