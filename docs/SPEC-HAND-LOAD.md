# SPEC-HAND-LOAD v0.2 (2026-12-24): load per hand from what was played, and the cause of a drop (load / theory / reading / technique at speed / accident / unclear), one engine for every module

Doc status: draft — v0.2: owner approved on 2026-12-24 (a) the learning balance between the hands, built now without counting takes, (b) the load and the cause of a drop measured silently first, about 15 sessions, (c) smaller tempo steps at once for octaves, tremolo and held fingers only; §11 says what is built and how; acting on load (§4, §5.1) and the recovery test's scheduling are not built. The core idea is tested on the one account that has data (§6): new material is the biggest cause of misses, the hint for load is weak (2026-12-24)

## תקציר בעברית

- ספירת טייקים היא מדד רדוד. שלושה טייקים ב־60 של דו מז'ור לא מעייפים יד. במקום זה האפליקציה תחשב עומס לכל יד מהצלילים שהוא ניגן בפועל: כמה מהר ביחס לשיא הנקי של אותה יד באותו סוג דמות, כמה חזק ביחס לנורמה שלו, פתיחת יד, אוקטבות, אצבעות מוחזקות וצלילים חוזרים. העומס יורד במנוחה או כשהיד השנייה עובדת.
- כשיש נפילה בטייק, האפליקציה תבדוק מה הסיבה: עומס (גדל עם הזמן ומתאושש אחרי מנוחה), חוסר הבנה בתיאוריה (אותו צליל או אותה דרגה, מהטייק הראשון בחומר חדש), קריאה (עצירה לפני צלילים חדשים, לפי רמת הקריאה שלו), טכניקה במהירות (נשבר תמיד באותו מקום, רק במהירות, גם ביד רעננה), מקרה (טעות בודדת אחרי טייקים נקיים), או "לא ברור". "לא ברור" הוא תשובה מותרת, והיא ברירת המחדל כשאין מספיק ראיות.
- לפי הסיבה: עומס, החלפת יד או תרגיל וקצב שלא עולה; תיאוריה, צעד הסבר ולא ירידת קצב; קריאה, חומר קל יותר; טכניקה, תיקון המקום האיטי; מקרה, ניסיון חוזר.
- האפליקציה לא יודעת אם כואב, ולכן אף משפט לא מדבר על כאב או פציעה. רק "היד הימנית עבדה הרבה, נסה שמאל או הפסקה קצרה".
- הנתונים: חשבון אחד בלבד (שלך), 1,123 טייקים ב־30 סשנים. התוצאות הן רמז, לא הוכחה. הוצעה תקופת צל של 4 שבועות כמו באיזון הידיים.

## 0. The owner's demand (2026-12-24)

- A count of takes is shallow ("three takes at 60 of C major do not tire my hand"). The app has advanced measurement and the player's background. It must tell apart a drop inside a take caused by (a) load on the hand, (b) not knowing the theory (never did such an exercise), (c) weak reading.
- One general engine for every module (drills, key session, by topic, daily workout and its blocks, licks, pieces, Encore, level tests). An exception only with a stated reason (section 5.8).
- Known case: in a played workout the technique block gave 19 right-hand takes in a row and a lick block 18. Nothing in the engine noticed, because the only hand alternation is `handFirst` in hand-split stages (keyCoach.ts).

## 1. What exists today (the layers this replaces)

| Where | Rule today | Problem |
|---|---|---|
| `src/engine/tempo/step.ts` `FATIGUE_CLEANS = 3`, `FATIGUE_MISSES = 3` (lines 92-94, 226-229) | after 3 clean takes in the visit, 3 misses in a row with a falling share right gives a "rest" hold | counts takes; cause unknown; same-item only; ignores the hand |
| `src/engine/piece/coach.ts` ~line 887 | last 9 takes in 3 blocks of 3, each block's accuracy 2 points worse than the last gives `rest` | counts takes; accuracy only; pieces only |
| `src/engine/challenge.ts` ~line 1018 | passes the `rest` flag on | consumer only |
| `keyCoach.ts` `handSplitSpeed`, `handFirst` (lines 330-390) | hand alternation by "fewer takes on this item", only in hand-split stages | no load; no alternation for any other stage, lick or block |
| research row X4 and the Tension row (`docs/research/PIANO-ORDER-FABLE-2026-12-23.md` lines 256, 625) | `risk = high` material: at most 4 takes in a row and 4 minutes a session (5 from Level 6), step up halved, no challenge take; "fatigue signature: evenness worse while velocity creeps up, two such takes end the block" | a spec only (nothing in `select.ts` reads `risk`); counts takes and minutes; this spec replaces it with a load multiplier |
| `SPEC-HAND-BALANCE` 4.1 | the weaker hand gets up to 2:1 takes | a share of takes, with no load limit |
| `SPEC-VARIATION-LOAD` | load of the variation layer: how many new things at once (cognitive), not the hand | stays; this spec is the physical side; see 5.6 |

What a take stores today (`TakeMetrics`, `types.ts` 1206+; `takeLog` per item; `toneturn_take_details.d`): bpm, nps, accuracy, wrong, missing, timing mean / SD, `cvR`, `cvL`, `handsMean`, `chordSpread`, `velSD`, `velMean`, `kot`, `kdr`, `hesitations`, `glitches`, `perNote` (not uploaded), `errors` by kind and bar, `stopped`, `touchLine`, `ioiCv`. A per-note log (`NoteLog`, `tendency.ts`: hand, written pitch, played minus written, onset residual, velocity, release, finger, class) exists only for MIDI keys takes, is capped at 120 notes, and is uploaded only for the calibration accounts. For every other user the server has no per-note data at all. Section 7.1 adds a compact per-take hand summary so the model can run, and be checked, everywhere.

## 2. Load per hand

### 2.1 Idea

Each hand has a load state. Every note that hand plays adds effort. Effort decays with time, fast when that hand rests. The state is compared with that hand's own capacity, learned from that player. A slow scale at a speed far under the hand's best, in an easy key, adds almost nothing. A fast double-octave passage at the hand's best speed adds a lot.

### 2.2 Formula

For hand h, note i played at time t_i (seconds):

    w_i = r_i * f_i * s_i * o_i * k_i * q_i

    E_h(t) = sum over notes i of h with t_i <= t of  w_i * ( a * exp(-(t - t_i) / TAU_FAST) + (1 - a) * exp(-(t - t_i) / TAU_SLOW) )

    load_h(t) = E_h(t) / CAP_h

A note that belongs to a chord or a held figure is one note event for the hand. The two-component decay stands for fast recovery (minutes) and slow recovery (tens of minutes). Pure play of the other hand adds nothing to E_h; both hands working add to both.

| Factor | Definition | Missing input |
|---|---|---|
| r_i rate | `(nps_local / best_h,g)^RATE_EXP`, floor `RATE_FLOOR`, cap `RATE_CAP`. nps_local = 1 / the inter-onset interval of hand h's line around note i (median of 5). best_h,g = hand h's own best clean nps for the figure class g (scale, arpeggio, repeated note, octave, trill, chord, lick, reading), from the item reach (`passLog`, `credit.entryCounts`) | no history for (h, g): use the instrument tier's nominal nps (the speed scale used by `tempoBand`); r is then marked `prior` |
| f_i force | `(vel_i / VEL_NORM_h)^FORCE_EXP`, floor 0.6, cap 1.6. VEL_NORM_h = that hand's median velocity over its clean takes (a rolling median, 200 notes) | no velocity (mic, some keyboards): f = 1 |
| s_i stretch | `1 + STRETCH_K * max(0, span_i - 9)` where span_i = semitones between the lowest and highest key held or played inside the figure window (one octave = 12). Source of the span: the notation (written) and played pitches | written span only on a mic |
| o_i octave and wide chord | `OCT_W` for a note played as part of an octave or a chord wider than a 9th; 1 otherwise | from notation |
| k_i held fingers | `1 + HELD_K * h_i` where h_i = number of keys of this hand still held (overlap, `NoteLog.o` positive; written durations when not measured) while another finger plays | written durations on a mic |
| q_i repeated key | `REP_W` if the same key was played again within `REP_GAP_MS` | from onsets |

Unit: w_i = 1 is "a note at the hand's own best clean rate for that figure, normal force, small span". CAP_h is expressed in the same unit as seconds of that standard play.

### 2.3 Constants

None of these has a published value. The literature gives direction only (section 8). Every constant below is a guess with a calibration plan (2.5); this is stated plainly so no figure is read as a fact.

| Constant | Value | Status |
|---|---|---|
| RATE_EXP | 2 (effort grows faster than speed) | **guess**; direction supported by force-velocity relations in general (judgement) |
| RATE_FLOOR / RATE_CAP | 0.15 / 1.3 | **guess** |
| FORCE_EXP | 1 | **guess** |
| STRETCH_K | 0.04 per semitone over 9 | **guess** |
| OCT_W | 1.25 | **guess** |
| HELD_K | 0.2 per held finger | **guess** |
| REP_W / REP_GAP_MS | 1.3 / 250 | **guess** |
| a (fast share) | 0.6 | **guess** |
| TAU_FAST / TAU_SLOW | 90 s / 15 min | **guess**; the first echoes the minutes-scale forearm recovery seen in fatigue studies, the second the "rest within a session" idea (judgement) |
| CAP_h prior CAP0 | 240 standard-seconds | **guess**; learned per hand (2.4) |
| Risk multiplier on w | octaves, double 3rds and 6ths, tremolo, repeated chords, 10ths, held-finger figures: 1.5 (so `OCT_W` and `HELD_K` need not be double counted: the multiplier applies only to the class tag `risk = high`, and those figures use r, s, o, k as normal) | **guess** (keeps the intent of the Tension row without its counts) |

### 2.4 Capacity per hand, and the new player

CAP_h is a number per hand, learned. Evidence: a take that is a load drop (section 3 says so, with enough confidence) gives a point "this hand failed at load_h(start of take) = L". A clean take at the same material at load L gives a point "survived at L". CAP_h is the load level at which the survival rate for already-passed material falls under 50 %, estimated with shrinkage to CAP0: `CAP_h = (n * CAP_hat + N0 * CAP0) / (n + N0)`, N0 = 8 (**guess**), n = number of informative takes. The same shrinkage form as the learner-rate plan (`learning-rate-plan`). Never goes below 0.5 * CAP0 or above 2 * CAP0.

New player (no history):
- r from the tier prior, flagged `prior`; CAP_h = CAP0; `confidence = low`.
- With `confidence = low` the engine never stops a block and never blocks a climb on load alone. It may suggest ("your right hand has worked a lot; left hand next?") at load >= LOAD_SUGGEST_LOW = 1.3. The hard actions of 5.1 need `confidence >= medium`: at least 2 clean takes with a measured best for that (h, g), and at least 1 session of data.
- The first takes of a figure class give no `best_h,g`; they feed it. Until then r = prior.

Microphone: onset times only (no velocity, no overlap, pitch from the follower). f = 1, k from the written notes, `confidence` capped at medium; thresholds of 5.1 are 25 % higher (LOAD_MIC_FACTOR = 1.25, **guess**) because the model is blunter.

No velocity but MIDI (a keyboard that sends a fixed velocity): detected when `velSD = 0` over a take; f = 1 as above.

Drums, guitar, bass, voice: the model is the same with the instrument profile naming the limbs (hand pair, or a single "voice" / "picking hand" limb), see 5.8.

### 2.5 Calibration plan

1. Shadow 4 weeks (the same period as HAND-BALANCE 5): compute load per hand at the start and end of every take and store it (7.1). No action. Show it only in a debug line for the owner.
2. At the end of shadow: for each (hand, figure class) compare load at take start against the take's error share with the figure's tempo ratio held fixed. Fit RATE_EXP, TAU_FAST and CAP by maximum likelihood on the owner's data (`account-switching`); report with confidence intervals; where the interval spans zero effect, the constant stays a guess and the action stays soft.
3. Held-out check: the model predicts "drop expected" with a precision of at least 70 % on a 20 % hold-out of sessions, or the hard actions stay off.
4. Beta users after launch refine CAP_h per hand only.

## 3. The cause of a drop

### 3.1 What is a drop

A "drop" is a take that is not clean, or whose measured quality fell, where the same material (same item id, or same figure class and tempo within 5 %) had been clean or nearly clean (`almost`) before in the learner's history, or where the second half of the take is clearly worse than the first (section 3.2, F1b). A first-ever take that fails is not "a drop from something": it is evidence about new material (theory, reading, technique), see F2.

### 3.2 Features

Per take, per hand, from `TakeMetrics`, `errors`, the stored per-note summary and the history:

| Feature | Definition |
|---|---|
| F1a load slope | across the takes of the current visit, the error share (or `1 - takeQuality`) regressed on load_h at the take start; positive slope with at least 3 takes |
| F1b inside-take decay | error share in the second half minus the first half; and timing SD of the second half over the first |
| F1c recovery | after a rest of at least `REST_MIN_S` (= 120 s, **guess**) or after the other hand worked at least 60 s, the first take at the same tempo is at least `RECOVERY_GAIN` (half) better in error share |
| F1d signature | evenness (`ioiCv`, `touchLine.dev`) worse while `velMean` rises across consecutive takes (the research-row signature, "judgement", the study in section 8 found key velocity and timing changes under exhausting repetition) |
| F2a first exposure | the figure class (family x kind) or the concept id has fewer than 2 prior takes by this learner |
| F2b same note | the same pitch or scale degree is wrong in at least 2 takes, and in the first take of the material; independent of load_h and of tempo ratio |
| F2c tempo independence | the errors remain at a tempo under 0.7 of the hand's best for similar figures |
| F3a pause before new notes | on reading items: onset gaps over 1.6 x the median IOI that fall before the first occurrence of a pitch outside the learner's known reading set (`readingTier`, `readingRank`) |
| F3b reading level | the item's reading tier above the learner's credited reading tier, or an item with salted fresh content |
| F3c timing not notes | the notes are right and the hesitations are the fault |
| F4a place-locked | the errors fall on the same bar or the same note class (thumb crossing `u`, `o`, boundary `c`, leap `l`) in at least 2 takes (Jaccard of the error positions at least 0.5 over takes of the same length) |
| F4b speed-gated | the place breaks at r (tempo ratio) of at least 0.9 and not at 0.7 or under |
| F4c fresh | load_h at the start under 0.3 |
| F5 accident | one isolated error (at most 1 wrong or missing note, or a stopped take with no earlier error) between clean takes, no repeat in the next take, load under 0.6 |

### 3.3 Decision rule

Each cause gets an evidence score in [0, 1] from the features it owns, as a weighted share of its features that fire (weights 1 for the defining ones, 0.5 for supporting ones):

| Cause | Defining (weight 1) | Supporting (0.5) | Excluded by |
|---|---|---|---|
| load | F1a, F1c (when tested), F1d | F1b; load_h at take start at least 0.8 | F2a on this take; F4c with F4a |
| theory | F2a, F2b | F2c | F1c clean after rest on the same note |
| reading | F3a, F3b | F3c; no wrong-pitch pattern | a read-free item |
| technique at speed | F4a, F4b | F4c | F2a |
| accident | F5 | none | any repeat of the error |

Decision, in order:
1. If the take has no usable evidence (fewer than the minimum takes of 3.4) the answer is `unclear`.
2. The top score must be at least `CAUSE_MIN = 0.6` and at least `CAUSE_MARGIN = 0.25` above the second; otherwise `unclear`. (Both **guess**.)
3. `unclear` is stored as such (never rounded to the likeliest cause), and the coach uses the current behaviour (miss grade by severity, `step.ts`) for it.

Minimums: load needs at least 3 takes of the visit by that hand (a growth claim), others need 2 takes except F2a (the first take can already say "new material, check theory", with a score under CAUSE_MIN, which makes it `unclear` by the rule, but the coach still treats a first-ever take as "no drop yet", 4).

### 3.4 What each cause looks like against the owner's examples

- "Three takes at 60 in C major": load_h about 0.05 against a typical CAP, F1a cannot fire (needs a growing slope), no `load`. Any miss is F2 / F4 / F5 / unclear.
- "He never did a 7th-chord arpeggio in F# and misses the same note in take 1 and 2": F2a + F2b, load low: `theory`.
- "A reading exercise, he reads at tier 2, item is tier 3": F3a + F3b: `reading`.
- "Take 8 of 19 right-hand takes, errors rise and the same thing is clean after the left-hand block": F1a, F1c: `load`.

## 4. What the coach does for each cause

| Cause | Tempo | Next take | Selection |
|---|---|---|---|
| load | holds (like the `rest` hold today: no drop, no step up); a clean take at load over the climb limit also holds | recovery test (below) | switch hand, or exercise class, or a short break; weaker hand's extra share is paused for this visit |
| theory | holds, no drop | an untimed explanation / slow rubato step of the same material; one `Show me` | queue the ear / theory item of the concept for a later session; the take still counts as evidence for the pass rule as it does today |
| reading | holds, no drop | the same figure at a lower reading tier, or the notes written out one tier easier | reading practice item at the credited tier; no tempo reaction |
| technique at speed | the usual miss step (the existing `spot` rule: stay on the bar) | spot practice on the locked place at 0.7 of the tempo, then the join | suggest fingering check (existing) |
| accident | holds | the same take again | none |
| unclear | the current miss grade by severity | the current behaviour | none |

Recovery test (cause `load` suspected, score between 0.4 and CAUSE_MIN, or to confirm a stop): the coach gives work for the other hand or an unrelated exercise class for REST_MIN_S (120 s), then one return take of the same item at the same tempo (never harder). If the return take's error share is at most half of the before value: load confirmed (posterior up, CAP_h evidence point). If it is not better: load rejected for this event, and the cause is re-scored with F1 removed (usually technique or theory). Today the data has no such pair (section 6, D), so this test is also the way to collect the evidence. A refusal of the test ("continue anyway", `practice-intelligence-decisions`) is always possible and is stored.

Wording (screen text): short, plain, no medical word, no discouraging zero. Examples, EN: "Right hand has worked a lot. Try the left hand, or rest a minute." HE: "היד הימנית עבדה הרבה. נסה את השמאלית, או נוח דקה." The app cannot measure pain. It never says "pain", "injury", "strain", "tension", "tendon" or gives a health warning, and the spec forbids a text test that finds those words (a sweep, 7.3). If the player says an exercise hurts, that is outside the app: the text there is "Stop if it hurts" only if the owner decides it, see section 9.

## 5. What it changes

### 5.1 Switching and climbing

Thresholds in units of load_h (CAP_h = 1):

| Constant | Value | Meaning |
|---|---|---|
| LOAD_SUGGEST | 0.8 | the coach prefers another hand or class for the next take when one is available (soft) |
| LOAD_NOCLIMB | 1.0 | no tempo step up after a clean take (the take still counts) |
| LOAD_SWITCH | 1.2 | switch is the default; staying needs "continue anyway" |
| LOAD_STOP | 1.5 | the block ends early and hands over (5.5) |
| (all **guess**; shadow first) | | |

`risk = high` figures use thresholds multiplied by 0.75, and the challenge take is off at load 0.6 or above. These replace the "4 takes in a row, 4 minutes" rule.

### 5.2 Protection for risky material

Octaves, double 3rds and 6ths, tremolo, repeated chords, 10ths, long held fingers: `risk = high` (carried by the content tag the research row asked for). Their w has the 1.5 multiplier (2.3), their thresholds are 25 % tighter (5.1), the challenge take is off in the upper half of the load range, and the step up after a clean take is halved (as in the Tension row). A beginner with `confidence = low` gets the multiplier but no hard stop (2.4); the first time the material appears there is a slow rubato pass.

### 5.3 Interleaving for learning

Interleaving (rotating exercises) helps retention and transfer even though it hurts early performance (summary in section 8). The engine uses the load only for choosing WHICH interleaved item comes next: among the items the plan allows, it prefers one whose hand is under LOAD_SUGGEST. It never reduces variety below the plan and never replaces an interleaved plan by long same-hand blocks. A drop that is `load` is not treated as a failure of interleaving. The "is the first take of a mixed session worse" effect is not load (E_h is near 0 at session start): it is F2 or warm-up, which the owner's data supports (section 6).

### 5.4 The weaker hand's extra share

HAND-BALANCE gives the weaker hand up to 2:1 of the takes. That is the target; load is the limit: the share is delivered in pieces across the visit, between periods when that hand rests, and capped when load_h reaches LOAD_SUGGEST. If the cap binds, the missing share carries to the next visit (so the weaker hand is not given a continuous run of 19 takes). The weaker-hand rule and the load rule never fight: load wins.

### 5.5 One-hand figures, licks of one hand by nature, pieces, block time

- One-hand figures (trill, tremolo, repeated chords, held notes; HAND-BALANCE exceptions) and licks that belong to the right hand: there is no other-hand version, so "switch hand" is not available. The coach switches the exercise class (to one whose w is lower, or the other hand's content) or ends the block. It never forces a left-hand form that does not exist.
- Pieces: a piece take feeds E for both hands (one or both, from the written parts of the chunk; hands-together adds to both). The `piece/coach.ts` rest rule is replaced by the same load check; chunk practice may continue with the other hand's part separately only when the score has a separable part; otherwise the next chunk or a break.
- Block time: a workout block has a time budget; reaching LOAD_STOP ends it early, the minutes actually used are booked once (as the 0.264 change did) and the unused minutes move to the next block (never lost, never counted as practised). A block that is short on load but out of time simply ends.

### 5.6 Relation to SPEC-VARIATION-LOAD

SPEC-VARIATION-LOAD limits how many new things (variations) are added at once: cognitive load, unrelated to a hand. HAND-LOAD limits physical effort per hand. They are two inputs to the one selection (`select.ts`): an item must pass both. A cause `theory` verdict raises the variation load of that concept (the learner has just shown the concept is not known).

### 5.7 Stopped takes

A take stopped by Pause (`stopped-takes`) is saved and adds its notes to E_h like any take. Three stops after errors are one not-clean take; this spec adds nothing to that, except that stops at high load are counted as load evidence (F1a), not as dodging.

### 5.8 Exceptions (each with a reason)

- Voice: one limb. "Switch hand" becomes "switch to a different range or to rest", the model is vocal effort per minute; no data and no calibration yet, so the engine stays in `suggest` mode for voice only.
- Drums: the limb pair is hands, with feet separate; same formula per limb, e-kit velocity exists.
- Ear, theory, games: no limb, no load.
- Level test and promotion round: the load model never changes what a test asks (pass rules frozen); a load drop in a round is recorded and the round's own retry rule decides.

## 6. Test of the core idea on real data (2026-12-24, read-only)

Script: `scripts/analysis/handLoadData.py` (SELECT only, aggregates, no ids printed; needs the token from `.env.local`).

### 6.1 What data exists

| Source | Rows | What is in it |
|---|---|---|
| `toneturn_take_details` | 1,123 takes: 860 piece, 251 drill (107 of them `scales`), 12 sung | one user (the owner), 3 Dec to 23 Dec 2026; 19 days; 30 sessions (gap of 2 h or more); verdict, tempo, accuracy, duration, wrong / missing, sd, hesitations, error bars. No per-note data. No hand-by-hand load fields |
| `toneturn_calib_traces` | 403 traces, 246 of them with the per-note log | one user, 27 Nov to 22 Dec; 11,772 notes (R 6,777, L 4,995); hand, written pitch, played minus written, onset residual, velocity, release, class |
| `toneturn_drill_items` | 164 items | item state (not used for this check) |
| per-note data for any other user | none | the server stores it only for calibration accounts |

All results come from one user id (each table holds exactly one). They are a probe of whether the idea has any signal, not a validation.

### 6.2 Results

A. How often a drop happens (drills). Of 251 drill takes, 116 (46 %) were not clean (`not` or `almost`). After a clean take, the next take of the same item was not clean in 21 of 79 cases (27 %). Pieces: 213 of 860 takes (25 %) were `not`.

B. Can the patterns be separated. Using only what is stored, a crude rule (first take of an item id; tempo over 1.05 of own best clean; decayed load of at least 150 s; else unclear) labels the 116 non-clean drill takes as: new material 89, high decayed load 12, speed beyond own best 7, unclear 8. So by far the most misses are first takes of new items (45 % clean on first takes against 70 % later; 161 vs 90 takes). The labelled `load` cases are 12. Reading: 16 takes of the reading family, 8 not clean: too few to say. Technique-at-one-place: 18 pairs of error takes of the same item and length; 44 % of the pairs share an error position against 28 % expected by chance (random placement of the same number of errors): a lean in the expected direction, far too few pairs to separate it from chance.

C. Does load show. With a 10-minute-decay proxy (play seconds by hand, pieces count for both hands), the not-clean share by load bin is 33 %, 27 %, 25 % (bins 0-60, 60-180, 180-400 s; 61, 162, 28 takes): no rise, because low load means "first takes of a session / new items". Restricting to takes at 95 % or more of the item's own best clean tempo (the frontier): clean 25 of 28 (89 %) at load under 150 s against 16 of 32 (50 %) at 150 s or more (Fisher two-sided p about 0.002). Below 95 % of best: 10 of 15 against 12 of 15 (no effect). This is one cut out of about eight I looked at, on one person, and the load proxy is crude: treat it as a hint that load shows near the frontier, not as proof. Pieces: the not-clean share falls with active playing time (29 % at 0-2 min, 23 % at 2-10, 18 % at 10-20 min); the coach picks easier chunks as a session goes, so this says nothing against load. Fatigue signature (timing SD up and mean velocity up across takes): 12 runs of 6 or more takes with per-note data; slopes have mixed signs, only 2 of 12 have both up (runs of 7 and 6 takes). No signature found.

D. Inside a take. For 205 logged takes of at least 24 notes: errors in the first half 1.7 %, second half 5.3 %. In the 62 non-clean ones: second half worse in 22, first half worse in 7, equal in 33. Most are scales: the second half is the descent, which is harder on its own (a confound), so this is not a load signal.

E. Does playing return after the other hand worked. 0 cases in the data: no non-clean single-hand take followed by the other hand then a return take. After a non-clean single-hand take, an immediate retry of the same item was clean in 14 of 28. After a non-clean take of any kind, the next take of the same item at a gap of 5 to 60 minutes: 5 cases (3 clean). The recovery test cannot be evaluated with this data. Also: the longest run of single-hand drill takes in the data is 16 in a row (right hand); the longest run of any one item kind is 31 takes (hands together).

### 6.3 What this means

1. "New material" is the dominant source of misses (89 of 116 non-clean drill takes). This supports the owner's point that theory and unfamiliarity must be a separate cause, and it means a load rule built only on take counts would mislabel most drops.
2. There is a weak hint that load matters near the frontier, and no evidence on the fatigue signature, same-place errors (18 pairs), reading (16 takes) or recovery (0 pairs).
3. Everything in sections 2 to 5 therefore starts in shadow, and the recovery test must run in practice to produce the missing evidence.

## 7. Fit

### 7.1 Data to store (no migration; jsonb)

Per take, in `TakeMetrics` and `toneturn_take_details.d` (compact):
- `hl`: `{ R: [notes, effortUnits, endLoad], L: [...], c: 'full' | 'partial' | 'written' }`, load at start and end per hand.
- `h2`: error share first half / second half per hand.
- `fx`: per figure class played, count and mean rate ratio.
- For reading items: pauses before new pitches (`rp`) and a count of new pitches.
These are about 60 bytes a take. The calibration-account per-note log stays as is.

### 7.2 Files

New: `src/engine/handLoad.ts` (pure: effort of a take, decay, load, CAP shrinkage), `src/engine/diagnose/dropCause.ts` (features, scores, decision), `docs/SPEC-HAND-LOAD.md`.
Changed: `engine/tempo/step.ts` (replace `FATIGUE_*` and the `rest` branch by a load hold from `handLoad`), `engine/piece/coach.ts` (remove the last-9 rest rule), `engine/challenge.ts` (consumer), `engine/drills/keyCoach.ts` and `coach.ts` (hand and class choice from load; `handFirst` becomes one input, not the only alternation), `engine/drills/select.ts` (load as a selection filter next to the variation load), `engine/drills/types.ts` (`hl`, `h2`, `fx`), `engine/diagnose/missWhy.ts` (one more line source: the cause, `unclear` says nothing), the workout frame (block hand-over), the practice screen's pause message.
Deleted in the same change (no two layers; grep proof in the report): `FATIGUE_CLEANS`, `FATIGUE_MISSES`, `rest` event in `piece/coach.ts`, `rest` flag path in `challenge.ts`, the research-row counts if ever implemented.

### 7.3 Tests

- Unit: effort of a note stream (rate, force, stretch, octave, held, repeat); decay; rest and other-hand rest; CAP shrinkage; no velocity and mic variants; new player (prior, low confidence, no hard action).
- Decision table: synthetic takes for each cause (the examples of 3.4), margin and minimum-takes rules, `unclear` when evidence is thin.
- Replays: 19 RH takes in a row (stops climbing, switches), 3 takes at 60 in C major (never fires), recovery test pass and fail.
- Sweeps: the engine set (practiceNoStall, keySession2.sim, ownTempoSweep, notYetAndZeroSweep, achievementSweep, areaTierSweep, progressSweep, measureSim) plus a new `handLoadSweep` over every module (drills, key session, by topic, workout, licks, pieces): no module has a same-hand run above the load limit for a player of any tier; a text sweep for the forbidden medical words; the principle sweep that pass rules are unchanged.
- Simulation: a learner with a hidden fatigue process and hidden theory gaps; the classifier's confusion matrix (target: false `load` on new-material takes under 5 %, `unclear` allowed to be large at first).

## 8. Evidence and judgement

Evidence (found by search; general terms only):
- Goubault et al., Scientific Reports 2021, "Exhausting repetitive piano tasks lead to local forearm manifestation of muscle fatigue and negatively affect musical parameters" ([PMC8047012](https://pmc.ncbi.nlm.nih.gov/articles/PMC8047012)): exhausting repetition showed forearm fatigue (more in extensors), lower key velocity in both excerpts and changed note timing in the chord excerpt only: the effect depends on the figure, which is why the model has figure classes.
- Goubault et al., Scientific Reports 2023 ([s41598-023-42408-3](https://www.nature.com/articles/s41598-023-42408-3.pdf)): expert pianists of similar background develop fatigue at different rates: why CAP_h is learned per hand per player, not fixed.
- Contextual interference: interleaved practice hinders early performance and supports retention and transfer (several sources, e.g. [PMC11237090](https://pmc.ncbi.nlm.nih.gov/articles/PMC11237090/), [PMC6557302](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC6557302/)); my search did not find a study that tests it against within-session fatigue directly.
- Earlier in this project: fatigue fades within minutes to hours and retention tests wait for it (Schmidt and Lee; Kantak and Winstein 2012; `sessions-not-days`). Taubman-school tension claims are a teaching tradition, not a controlled study (research file line 897).

Judgement (not evidence): the rate exponent, every weight, both time constants, the capacity prior and all thresholds; that load shows as a falling clean share near the frontier; the decision margins.

Not claimed: any medical effect. The score is "how much this hand has worked, against what it usually manages", not a health measure.

## 9. Open decisions for the owner (each with a recommendation)

1. Start in shadow for 4 weeks (load computed and stored, shown only as a debug line, no action), then soft suggestions, then hard stops. Recommendation: yes, the same period as HAND-BALANCE, because the data today cannot set any constant.
2. Allow `unclear` as an answer and the existing behaviour for it. Recommendation: yes.
3. A line like "Stop if it hurts" on the screen. Recommendation: no, the app cannot measure pain and a medical line is a claim; use the load wording only. If you want a safety line, one general line in the Terms, not in practice.
4. Pause the weaker hand's extra share when load is high (load wins). Recommendation: yes.
5. Include a one-time recovery test as a normal part of practice (other hand 2 minutes, then return). Recommendation: yes, it is the only way to get the missing evidence and it costs 2 minutes.
6. Voice: suggest-only until its own calibration. Recommendation: yes.
7. Should the owner's "tens of takes in a row on one hand" be a hard stop from the first release? Recommendation: no; soft in the first release (LOAD_SUGGEST only), hard after shadow results.

## 10. Risks

- All constants are guesses; the only data is one player. The hint in 6.2 C may be a coincidence of the frontier (drills nearer the limit are also harder for reasons unrelated to load).
- `new material` is easily mis-called load if exposure counts are wrong (a familiar figure in a new key is not new theory); the exposure unit is the figure class, not the key, and this needs a test.
- The load drop may be partly caused by the cure: the coach switches exercise when failing, which looks like recovery. The recovery test is designed against exactly this (same item, same tempo, return take).
- Per-note data exists only for calibration accounts: for every other player the model runs on the compact summary (7.1) and written notation, which is blunter.

## 11. As built (2026-12-24)

### 11.1 The balance between the hands (acts)

One rule for every module: `src/engine/practice/handTurn.ts`. In one visit of an exercise the working hand's turn ends when

1. it reached its target (with the stretch past it), or its limit for today (the coach's own notions: the plateau, 3 misses that park a spot, the key session's "your best for now"), or
2. it used its share of the TIME. A hand that climbs clean without end meets neither target nor limit; its share is what leaves the other hand its turn. The share is a turn of `HAND_TURN_MS` practice time, or the hand's fair part of what the exercise has left when that is less (a two-minute block gives each hand one).

Then the other hand's form of the same exercise goes on where that hand left it, or at its own start (free take, warm-up, measuring take). An exercise of one hand by nature gives way to another exercise after its part of the block. No count of takes anywhere.

| Constant | Value | Source |
|---|---|---|
| `HAND_TURN_MS` | 2 min of practice time | **guess**; the time the key session gives a short visit (`SHORT_VISIT_MS`) and this spec's `REST_MIN_S` |
| `WEAK_HAND_SHARE` | 2 : 1 | owner 2026-12-21 (Chang §II.20) |
| `HAND_GAP_ON` / `HAND_GAP_FULL` | 0.10 / 0.30 | **guess** (SPEC-HAND-BALANCE §3.4), read on this exercise's two items only |
| one retry | 1 take | coordinator 2026-12-24: a turn does not end on a first miss, the hand plays it again once; then it ends whatever that take was (a hand never clean kept a 3-minute block to itself) |
| `LIMIT_BACK` | 1 | **guess**: a hand at its limit is tried once more after the other hand's turn |
| `TAKE_IDLE_MS` / `EVEN_MS` | 15 s / 10 s | **guess**: what a take may count past its music; two times that are even |

None was set from the logs: until 0.265 a paused take was not kept (about half of the owner's takes, mostly the failing ones), so the old data leans to clean takes.

`src/engine/drills/eachHand.ts` finds the other hand's form when the level lists one hand only (broken 3rds, triads and 7ths of the harmonised scale; catalogue items at the same tier or lower). Such a twin is served for the balance: the level's pass, order, need and minutes read the level's own items.

Where the rule is read: `drills/coach.ts` (the workout's blocks, licks, one exercise's climb, By topic, a homework), `drills/keyCoach.ts` (the key session's hand-split stages; it replaces the take count of `handFirst`), `piece/stages.ts` (hands-separate passes).

In the key session a hand whose turn ends at its target leaves the thinner click (up to three takes) for its next turn, after the other hand's climb; the climb past the target is cut there.

What a stop (Pause) does here: nothing. Its notes count in the silent load only; the hands' turns read the takes the coach gets.

Exceptions, with the reason: a teacher's "exactly this" (the teacher set the order); a one-hand exercise By topic (the learner chose it: its keys rotate, the exercise stays); First steps and note reading (each hand has a lesson of its own); improvisation stages and licks (the right hand's by nature: another exercise, not a left-hand form); other instruments (both hands work in every exercise).

### 11.2 Smaller steps (acts)

`tempo/step.ts` `SMALL_STEP` = 0.5 (**guess**, §5.2) on the step up of the kinds in `src/engine/handRisk.ts`: octaves (solid, broken, rotation), tremolo, held fingers. The grid's least step and the way back to a tempo already played clean stay, so a clean take always climbs.

### 11.3 The silent measurement (acts on nothing)

`src/engine/handLoad.ts` (§2), `src/engine/diagnose/dropCause.ts` (§3), `src/storage/handLoadLog.ts` (the look-back of the tab, and the record). Each take's detail row gets `d.hl`; a stopped take adds its notes and calls no cause. Differences from §2 and §7.1: effort is weighed by the time each stroke fills (so the unit is really seconds); `CAP_h` stays at the prior until the acting stage; the prior for a hand's best is the item's own target; `fx` is one figure per take (`g`, `rr`). MIDI piano only: a microphone take makes no record yet.

`scripts/analysis/handLoadReport.py` reads it back. It counts only rows that hold `hl`: that field exists only in versions after 0.265, which keep paused takes.

### 11.4 Not built

Acting on load (§4, §5.1, §5.5), the `FATIGUE_*` counts' removal (they go when load acts), the recovery test's scheduling (the hands' turns now give such pairs by themselves: a miss, the other hand, the same tempo again), voice and drums.
