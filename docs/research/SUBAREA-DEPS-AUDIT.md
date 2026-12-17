# Sub-area plans and dependencies (piano) - audit 2026-12-18

Read-only. Sources: subAreas.ts (STEP_SUB, 27 sub-areas), subAreaLevels.ts, needs.ts / needs.gen.ts, offer/{graph,gate,needsEdges,canonEdges,ownerEdges,subSpecs}.ts, SPEC-HARMONY-ORDER, SPEC-LH-FOUNDATIONS. A scratch vitest dumped steps by sub-area and `edgesInto` for ~70 steps; it was deleted.

## 1. How order works today (the one mechanism)

- Order inside a sub-area = content tier, then rating (`stepsOfSub`). Nothing else. The offer ceiling is per AREA (family-primary area, `areaCeiling`), not per sub-area, so Harmony build and connect rise together.
- All explicit edges are one list, `PREREQ_EDGES` (graph.ts), read by every selector: cadence flow, Harris, switching, owner edges (scale to arpeggio, parent scale to mode, blues), content scan (anything with substitution material waits for the plain ii-V-I), canon waves 1-6 (Harmony voicing chain), and `needs` (Comping/Solo wait for Harmony steps, generated into needs.gen.ts).
- Hard vs soft already exists: `class: 'musical'` edges (source in ROWS_1_3, incl. `needs`) are enforced everywhere and never waived, even for an item already in rotation (gate.ts E4 iii); `class: 'flow'` edges and the default chain are waivable. `needs` edges are met by any clean take or the level closing (never held by keys). So "hard / soft" is two values of a field that exists; "soft" today means flow = waivable, not "advisory only".
- `needs.gen.ts` has rows ONLY for Comping and Solo steps (k-tex, k-montuno, accomp, k-gospel, k-brazil, k-harm, k-lh ...). Only Harmony teachers close a step; a `pattern:` feature (a Solo LH-alone step, or e.g. k-read-1 / k-ear-5 as teacher of a bass x beats pattern) is listed on the "Needs:" line but never closes.

## 2. Per area: plan exists? order sound? edges

Plan = tier order of steps per sub-area (exists everywhere; gaps are KNOWN_EMPTY).

- **Technique** (scales, arpeggios, fingers, hands). Plan yes, sound. Edges explicit: scale before triad arpeggio, parent scale before mode, natural minor before harmonic/melodic (guitar/bass only), blues scale before blues licks, Harris chain (harris-1 -> harris-26 -> scales-38/39/40), arpeggio inversions chain, switching ladder. Missing/soft: arpeggios-4 (dominant 7th, L6) and arpeggios-7 (maj7/m7, L4) have no edge to the 7th-chord Harmony steps (voicings-2 L2, k-sharm-11 L4); fine by tier, the learner may play the arpeggio of a chord not yet spelled. Soft.
- **Touch** (dynamics, balance, articulation, pedal). Plan yes; owner is right: no real edges. Gaps in the plan (balance L5-8, articulation L1-3 empty) are content, not order. One soft link: pedal (k-pedal-2.. "change with the harmony") reads chord changes, nothing taught gates it; k-pedal-6/7 (no marks) fine. No edge needed.
- **Time** (pulse, subdivision, oddmeter). Plan yes, sound. No inbound edges; outbound missing (see 3). oddmeter k-odd-3 "shells on every group" (L6) uses shells (Harmony L1): fine by tier.
- **Harmony** (build, connect). See section 4: plan exists but the order is NOT sound today; this is what SPEC-HARMONY-ORDER fixes.
- **Comping** (comping, from L2). Edges: needs-from-Harmony present for every step the reader covers (qualities, voicings, ext, comp rhythm). Missing: nothing structural on the Harmony side; the 14 ordering violations are in SPEC-HARMONY-ORDER 4.2. Time edge missing (section 3).
- **Solo piano** (bass, lhharmony, reharm, chordmelody). needs-from-Harmony present for LH steps. Owner's belief "Solo has no dependencies" is wrong for lhharmony and chordmelody (they use Harmony voicings: 42 k-tex, 12 k-harm rows in needs.gen) but right that they do not need Touch. Missing: reharm (k-rbr-*, k-ctone, k-tune-7..10) has NO edges and no `needs` rows; it uses harmonic functions (secondary dominant k-rbr-13 L5, tritone sub k-rbr-17 L6, Neapolitan k-rbr-49 L7, upper structures k-rbr-37 L8) that Harmony teaches in connect (k-cadlib-30 L5, k-cadlib-36 L6, cadences-12 L6, jazz-4). The substitution scan gives k-rbr-17 the plain-ii-V-I edge only when the scan flags its content; k-rbr-13/-16/-49 show `edges=` empty.
- **Improvisation** (lines, vocabulary). Edges: blues scale before blues improv/licks; substitution content waits for plain ii-V-I; Harris lines after Harris scale where listed. Missing: k-istage-* (lines stages) have no needs rows and no edges although their LH role climbs shell L3 -> rootless -> quartal and Charleston from L5 (stageLadder LH ladder), i.e. they play Harmony voicings and the comp rhythm (taught k-sharm-65 L1, voicings-18 L2, k-sharm-66 L2). Checked: k-istage-18 (first ii-V-I, L3), k-istage-23 (L4): no edges. Also vocabulary k-keylick-19/-20 (modes from the root, melodic minor, L8) and k-bebop-3 (altered lines, L5) have no edge to the scale steps (scales-19.., jazz-5 chord scales L5, k-mmhm altered L8). Altered scale (k-mmhm-6) is L8, altered lines L5: B before A by 3 levels.
- **By ear** (melodic, harmonic, transpose; sing credit). Plan yes. Edges none. Missing: harmonic steps name voicings/chords (k-ear-10 "ii-V-I by ear as shells" L6, k-ear-11 rootless L6, k-ear-13 tritone subs and backdoor L8, k-ear-14 altered/UST L8) with no link to the Harmony step that teaches the sound. By tier all are later; soft.
- **Reading** (reading). Plan yes (k-first-7/-8 clefs, k-read-1..15). No edges anywhere. Harmony is "learned from the staff" (LF D1); k-read-6 (accidentals, sharp/flat keys) is L3 while Harmony all-key steps start L0-1; k-read-8 (LH chords under melody) L5 while Harmony 3-4 note chords from L1. Not gated; the learner can show notes. Soft at most.
- **Repertoire** (pieces, standards, memory). Pieces from L0 need clefs (k-first-7). Standards need ii-V-I etc. No edges. Soft.

## 3. Cross-area dependencies, with step pairs (offered B before A today)

All verified as "no edge" with `edgesInto` unless noted.

1. Harmony build -> Harmony connect: k-cadlib-28 (ii7-V7-Imaj7, connect L3) has only the edge from k-cadlib-27. It plays 7th chords; voicings-2 (7th chords L2) / k-sharm-65 are build steps with no edge into it. A learner placed in connect can be offered B first. Hard (it literally plays 7th chords from the staff).
2. Harmony build -> build: voicings-18 (rootless, L2) has no edge from voicings-2 (7th chords, same level) or from shells/9/13 (SPEC 1.2 #1; SPEC moves it to L3). k-reharm-1 (altered dominants, L3) and jazz-4 (UST, L4) have no edge from 7ths/9ths or So What (SPEC #2, #5). k-sharm-67 (6/9 and 4ths, L3) before natural 11 (SPEC #4). Hard for the features inside, via HO1.
3. connect -> build: k-cadlib-42 (drop 2 ii-V-I, L4) before k-sharm-15 (drop 2 up the scale, L5). The canon edge k-cadlib-10 -> k-sharm-15 exists for k-cadlib-10, not for -42. SPEC re-rates to make -42 the drop-2 teacher.
4. Harmony -> Comping/Solo LH: present and enforced (k-brazil-6 waits voicings-18, k-sharm-65, cadences-1, k-sharm-66; k-lh-5/-6 wait k-sharm-65). Covered by the reader; 14 residual violations in SPEC 4.2.
5. Harmony -> Solo reharm: MISSING. k-rbr-13 (secondary dominant, L5), k-rbr-16 (insert a ii-V, L5), k-rbr-49 (Neapolitan, L7), k-rbr-37 (upper structures, L8), k-ctone-4 (tensions, L7): no edge, no needs. Example: k-rbr-13 offered with k-cadlib-30 (V7 to every degree, L5) never played.
6. Harmony -> Improvisation: MISSING for k-istage-* and k-bebop-* (see section 2). Example: k-istage-18 first ii-V-I (L3) with k-cadlib-27/28 not played; Charleston LH at k-istage L5 with k-sharm-66 not played.
7. Technique scales -> Improvisation: MISSING except blues. Example: k-bebop-3 altered lines L5 vs altered scale k-mmhm-6 L8; k-keylick-19 modes from the root L8 vs scales-19.. L3-5 (fine by tier; the altered pair is the real inversion). jazz-5 "chord scales" (technique L5) vs k-istage dorian/Lydian modal tunes L3 (k-istage-17, scales-19 dorian L3, Lydian scales-22 L4): Lydian vamp before the Lydian scale.
8. Time -> Comping: MISSING. Comping rhythms (k-brazil-6 anticipated changes L3, k-montuno-3 clave figure L3, k-brazil-12 chords a 16th before the beat L6) vs Time subdivision (k-rhythm-11 syncopation and dotted 8th+16th, L5; k-rhythm-12 triplet/8th L6). The only rhythm teacher in NEEDS is `rhythm:comp` = k-sharm-66 (Harmony). Soft: the comping step teaches its own figure with count-in; Time's cell is a measurement skill.
9. Time -> Improvisation/Solo: soft; swing 8ths (k-vocab-1, pulse L2) before swing improvisation (k-istage-24 three feels L4). Fine by tier.
10. Reading -> anything from the staff: MISSING, soft (see Reading above). k-harm-13 already lists k-read-1 on its Needs line as a `pattern:` feature (shown, not closing): the mechanism already carries it.
11. Ear <-> Harmony: both ways; By ear harmonic steps need the Harmony sound (soft, ear trains hearing it); Harmony needs no ear. Present today: none. k-harm-13 lists k-ear-5 (pattern feature, soft).
12. Technique -> Harmony: k-sharm-* are in family k-sharm but homed Harmony; the Harris chain edges (harris-1 -> k-sharm-4/6/8/..) are an explicit Technique->Harmony edge, present.
13. Technique/Touch -> Repertoire: none, soft, nothing to gate.

## 4. Harmony: what is taught per level, and the order

Two sub-areas only: build (53 steps) and connect (~100 steps), both from L0, ranked together.

| Level | build | connect |
|---|---|---|
| L0 | triads arpeggiated (k-sharm-7/8) | I-IV-V-I, minor cadence |
| L1 | block chords, tenths, LH shells (k-first-10, k-sharm-65/71) | triads to nearest inversion |
| L2 | 7th chords, shells ii-V-I, rootless A/B ii-V-I (!), shells+Charleston | all keys, half cadences, smooth triads, guide tones, plain ii-V-I |
| L3 | altered dominants (!), block triads, 6/9 and 4ths | borrowed iv, close 7ths, shells ii-V family, ii7-V7-Imaj7, inversions |
| L4 | rootless minor, UST (!), 7ths on every degree, triad inversions, open triads, shells | ii6, plagal/deceptive, rootless ii-V family, drop 2 ii-V-I, circle |
| L5 | drop 2/3, 9ths, 7th inversions, quartal 3, rootless on every degree | Phrygian half, inverted V7, secondary dominants, mediants |
| L6-8 | drop 2&4, two-hand, 9th blocks, 6th-dim, elevator, colours | Neapolitan/augmented 6th, tritone ii-V, backdoor, 6th-dim chains, keys, charts |

Soundness: wrong or unsupported today (matches SPEC 1.2): 6th chords have no early step; rootless (L2) before block 7ths/9ths and before sus/9/13 teach; altered (L3) and UST (L4) before 7ths on every degree, 9ths and So What; #11 (k-sharm-67 L3) before natural 11; drop 2 before locked hands; 7th inversions after drop 2. These are all feature-order problems the spec's `teaches` tags + HO1 repair. The inter-sub-area order build -> connect is not covered by the spec (it argues feature by feature); that is item 1 above.

Does it check against verified theory? The proposed order (triads, 6ths, 7ths/shells, sus, 9/13, rootless, close/drop, altered, quartal/11, #11, UST) follows Levine JPB chapter order and Berklee Harmony 2 as the spec cites; one point flagged: m6 at the 6th stage rests on a secondary source (Harris via Rees). I did not re-verify sources.

## 5. Can SPEC-HARMONY-ORDER's mechanism carry all of it? Yes, with three extensions

The mechanism is `teaches` tags -> feature vocabulary -> generated NEEDS -> `needsEdges()` -> PREREQ_EDGES. Nothing in it is Harmony-specific except (a) the table is generated only for Comping/Solo rows, (b) `harmonyNeedsOf` closes only Harmony teachers and drops `pattern:` features, (c) the feature vocabulary is voicing/quality/ext/rhythm.
Extensions (same table, same graph, no second mechanism):
1. Generate rows for every step with a reader, not only Comping/Solo: Harmony (HO1, the intra-Harmony edges incl. connect after build), Improvisation stages (their LH role and rhythm are already data in stageLadder), reharm (rule -> function features), By ear harmonic.
2. Widen the vocabulary: `fn:*` (secondary dominant, tritone sub, Neapolitan, aug6), `scale:*` (modes, altered, Lydian; teacher = Technique scale step), `meter/rhythm:*` (syncopation, anticipation; teacher = Time step), `read:*` (clef, accidentals; teacher = a Reading step).
3. Add a per-edge strength field: `strength: 'hard' | 'soft'` on the tag/feature (default by the rule below). The graph already has hard (musical) vs waivable (flow); add the third case "advisory": shown on Needs line and used as ranking ("offer the two together"), never filters. This is exactly the SPEC D4 colour<->scale soft link, so the field serves both.

## 6. Rule: hard vs soft (proposal)

- Hard (musical, closes the step): the step's own items literally play or read material (a chord quality, voicing, extension, comp rhythm, scale, function) that another step teaches, and the learner cannot do the step without it. Met by any clean take of the teacher or the teacher's level closing (existing `needs` semantics: an advanced player pays one take, never held by keys).
- Soft (offer together, rank, show on the Needs line): the dependency is context or presentation (clef/accidental reading under shown notes, hearing a sound, a rhythm figure the step teaches itself with count-in, a scale whose notes the step supplies).
- None: Touch, Time (inbound), Technique fingers/hands, Repertoire memory.
- Per edge, not per sub-area pair (a sub-area pair is hard for some steps, soft for others: Harmony->Comping is hard on voicings, soft on comp rhythm).

## 7. The graph over all 27 sub-areas (edges are step-level; this is the sub-area projection)

Legend: H hard, S soft, E explicit today, M missing today, E* explicit today but incomplete. Row depends on column (row = the one that waits). Blank = none.

| waits \ needs | scales | arpeg | fingers | hands | dyn | bal | artic | pedal | pulse | subdiv | odd | build | connect | comping | bass | lhharm | reharm | chordmel | vocab | lines | melodic | harmonic | transp | reading | pieces | standards |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| scales | - | | | | | | | | | | | | | | | | | | | | | | | | | |
| arpeggios | H E | | | | | | | | | | | | | | | | | | | | | | | | | |
| fingers/hands | | | | | | | | | | | | | | | | | | | | | | | | | | |
| touch (all) | | | | | | | | | | | | | | | | | | | | | | | | | | |
| pedal | | | | | | | | | | | | S M | S M | | | | | | | | | | | | | |
| pulse/subdiv | | | | | | | | | | | | | | | | | | | | | | | | | | |
| odd meters | | | | | | | | | | S M | | | | | | | | | | | | | | | | |
| build | S M | | | | | | | | | | | H M (intra) | | | | | | | | | | | | S M | | |
| connect | | | | | | | | | | | | H M (7th/voicing steps) | H E* (cadence flow, canon) | | | | | | | | | | | S M | | |
| comping | | | | | | | | | | S M | | H E | H E | | | | | | | | | | | | | |
| bass | | | | | | | | | | | | H E (pattern, soft) | | | | | | | | | | | | | | |
| lh harmony | | | | | | | | | | S M | | H E | H E* | | S E (pattern) | | | | | | | | | | | |
| reharm | | | | | | | | | | | | H M | H M (functions) | | | S M | | | | | | | | | | |
| chord melody | | | | | | | | | | | | H E | H E | | S E (pattern) | S E (pattern) | | | | | | | | S M | | |
| vocabulary | H E* (blues only) | | | | | | | | | | | | S M | | | | | | | | | | | | | |
| lines | H M (altered/modal) | | | | | | | | | S M | | H M (LH role: shells, rootless) | H M (ii-V-I) | | | S M | | | | | | | | | | |
| melodic ear | | | | | | | | | | | | | | | | | | | | | | | | | | |
| harmonic ear | | | | | | | | | | | | S M | S M | | | | | | | | | | | | | |
| transpose | | | | | | | | | | | | | | | | | | | | | S M | | | | | |
| reading | S M (clefs, keys) | | | | | | | | | | | | | | | | | | | | | | | | | |
| pieces | | | | | | | | | | | | | | | | | | | | | | | | S M | | |
| standards | | | | | | | | | | | | | | | | | | | | | | | | | | |

Hard missing set (what to build): intra-Harmony (build->build HO1, build->connect), Harmony->reharm, Harmony->Improvisation lines (LH role + ii-V-I forms), Technique scale->Improvisation (altered/modal only). Everything else missing is soft.

## 8. One mechanism for both kinds? Yes

Same-area and cross-area edges are the same object: (step B uses feature F; step A teaches F). Today's three generators (hand-written canon/owner edges, content scan for substitutions, features reader for NEEDS) all end in `PREREQ_EDGES`; a fourth (this proposal) should too. Nothing must differ except:
- Cross-instrument or cross-engine teachers (guitar/bass) use the existing `available` void rule.
- The ceiling is per area, so a same-area edge can never be implied by level the way a cross-area one is; edges carry it all, the sub-area never does. Do not add a sub-area ceiling (that would be the second layer).
- Hard edges inside Harmony between voicings at the same level need rating order (existing `before(tier, rating)` in LF8), not just tier.

Risks: more hard edges tighten offers for advanced/placed learners (mitigated by the any-clean-take and level-closing rule); every new feature needs one teacher (HO2 style test); reharm and improv readers do not exist yet (a function reader for k-rbr is a rule table, not a note reader). Regression tests: a generated-table test per area (like LF8) that fails when a tagged step is offered before its teacher in a simulated fresh learner; plus a sweep that no hard-edge cycle exists.
