# AUDIT: piano levels whose content tier is lower than the level before them (2026-12-19)

Follow-up of docs/AUDIT-RATING-TIER.md. 22 piano levels sat at a lower content tier than the level before them in the same family
(the ones the depth3 check (c) counted). The path orders a family by rating (`ladderOrder`), and the rating now follows the tier, so
the level number is only an id: a lower tier is offered earlier on the path, whatever its number. Nothing was renumbered (ids stay).

Verdicts: (a) the tier was wrong, now fixed; (b) the order is wrong; (c) deliberate, allow-listed in `tests/depth3.test.ts` (`TIER_DROP_OK`) with its reason.
No level needed (b): the path already places each level by tier, so a level that "belongs earlier" is already earlier; there is no
number-order consumer left that would hop topics (curriculumFlow passes unchanged).

Result: 22 drops = 1 fixed (a) + 21 deliberate (c). The depth3 cap is now 0: every drop must be listed with a reason, and a listed level that stops dropping fails as stale.

| Level | Tier vs previous | What it is | Verdict | Reason |
|---|---|---|---|---|
| k-nola-3 | T2 < T4 | stride through IV-#iv°7-I/5, octave bass | (a) tier T4 | same octave stride as k-nola-2 (T4, calibration G4) with more chords; the Appendix B rank r2 predates the calibration. Placed 1160 (NOLA_LEVEL_DIFF, tier-4 band, right after k-nola-2) |
| k-ear-8 | T4 < T8 | transpose a melody | (c) | the transposition strand (byear / transposition), after "harmonize a melody by ear" (RCM L10) |
| k-ear-17 | T1 < T8 | transpose three notes | (c) | the transposition ladder L1-L8 (AUDIT-BY-EAR 4.4) is its own strand after the playback levels |
| k-rbr-16 | T5 < T6 | insert a ii-V (rb-iiV) | (c) | each k-rbr step is one rule at the rule's own level (SPEC-REHARM 4); the number is the rule catalogue order |
| k-rbr-21 | T5 < T7 | passing diminished (rb-pdim) | (c) | same |
| k-rbr-25 | T5 < T7 | a new role on every chord (rb-rotate) | (c) | same |
| k-rbr-29 | T6 < T7 | backcycling (rb-backcycle) | (c) | same |
| k-rbr-34 | T8 < T9 | one colour for the phrase (rb-colour-fix) | (c) | same; the previous step (planing) is beyond Level 8 |
| k-rbr-35 | T6 < T8 | diminished for a dominant (rb-dimsub) | (c) | same |
| k-rbr-38 | T7 < T8 | free diatonic with one modulation (rb-free-mod) | (c) | same |
| k-rbr-44 | T4 < T9 | first inversions (rb-inv6) | (c) | the voice-leading strand (steps 44-52) starts again at L4 after the beyond-L8 sight step |
| k-rbr-47 | T5 < T6 | passing and auxiliary notes (rb-nct) | (c) | rule step of its own rule |
| k-rbr-52 | T4 < T8 | same function, another chord (rb-func-sub) | (c) | a rule appended last |
| k-nola-5 | T3 < T7 | stride, the bass walks on 3 | (c) | a stride variant appended after the tenths (k-nola-4, advanced, calibration G7+); tier of record Appendix B r3 left as is (no exact evidence to move it) |
| k-pedal-4 | T5 < T7 | pedal twice a bar, block chords | (c) | the SPEC-PEDAL ladder (levels 4-7, T5-T6) after the half-pedal repertoire step (calibration G7-8) |
| k-ctone-6 | T7 < T8 | the counter-line | (c) | owner decision (SPEC-HARMONIZE 4.3): L7, right before its rule rb-bass-chrom |
| k-keyx-2, -3, -5, -7 | T4<T5, T3<T4, T2<T3, T3<T5 | octave leaps, canon, ostinato, harmonic-minor canon and ostinato | (c) | a texture menu (broken octaves, leaps, canon, ostinato), not one ladder: each strand has its own tier from its by-key rung |
| k-keys-7 | T6 < T7 | one diminished, four keys | (c) | the common-diminished modulation strand (keys 7-12) starts at its rung home tier after the pivot-chord steps |
| k-odd-3 | T6 < T7 | 9/8 (2+2+2+3): shells | (c) | calibration: 9/8 is ABRSM G6, 7/8 is G7, so the 9/8 strand sits below the 7/8 one |

Open for the owner (not changed): `k-nola-4` (stride tenths) is T7 on a calibration marked "[unverified]" (G7+); if it is lower, k-nola-5 and k-pedal-4-like drops shrink. `k-keyx` is a menu rather than a ladder: a later split into strands would remove its four entries.
