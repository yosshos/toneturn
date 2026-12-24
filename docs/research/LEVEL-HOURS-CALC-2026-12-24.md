# Hours per level by calculation, no learner simulated (2026-12-24)

The owner's method: an ideal pianist who plays every take right the first time; count the takes from each exercise's opening tempo to its target, times their real length, times exercises, sub-areas and keys. No error model.

**Inputs:** every piano step from the app's generator (`docs/research/ledger/export-steps.ts`: beats, opening and target tempo, hands, keys), the required keys per level, the app's own climb (`upNps`, quality 1), one count-in bar, 4.5 s between takes (measured in the played run of 12-24).
**First key:** 2 takes in free time, the climb, then two later sessions of a warm-up and a check. **Every further key:** opens at 85 % of the target (`CARRY_KEYS`), climbs, three clean takes at the target. Hands count apart where the exercise has them apart. Touch and Time once, without keys. Repertoire is not in it.

Jazz, hours of pure playing:

| Level | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|---|
| Today's rule: every key with one exercise | 2 | 3 | 5 | 6 | 10 | 10 | 14 | 14 | 14 |
| Every exercise in every key | 12 | 11 | 35 | 51 | 86 | 130 | 303 | 313 | 589 |
| Every exercise, whole in one key, a check in the others | 12 | 9 | 27 | 36 | 57 | 79 | 189 | 192 | 354 |

Classical, every exercise in every key: 12, 9, 26, 30, 49, 47, 61, 37, 95. With an ordinary clean take (quality 0.5) about 25-30 % more.

**Where the volume comes from: the forms, not the exercises.** Jazz, Level 0-8: exercises 32, 37, 87, 92, 92, 120, 160, 145, 240; forms (each hand, one and two octaves, parallel, contrary, each of 33 tunes) 109, 102, 232, 289, 299, 441, 748, 704, 1376. Every exercise in every key with ONE form a key (the forms rotate over the keys), hours, scaled from the average form: 4, 4, 13, 16, 27, 36, 65, 64, 103. Nothing is dropped: every exercise, every key, every form somewhere.

**Heaviest at Level 6, jazz:** Comping 80, Lines 56, Connecting 38, Scales 29, Building 27. At Level 8: Harmonize 127, Lines 114, Chord melody 76, Scales 67 (Harmonize not checked by hand).

**Limits:** a lower bound, a real learner needs several times more; the major / minor split per exercise is approximated; free exercises count by their written length.
