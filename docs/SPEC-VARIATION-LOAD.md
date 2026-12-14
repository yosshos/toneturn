# SPEC — Combination load: how many axes a take may stack, set by the learner's own area levels, with tempo as the central axis (v1, 2026-12-14)

Doc status: draft — v1 for owner review: the combination-load model of the one variation engine (per-axis load from the level of the sub-area the axis credits, a learned interaction cost, material difficulty as its own load), the count cap from the research ceiling table, a per-combination tempo record (start, climb, ceiling, mastered), the tempo ratio as the learned load signal, a two-sided tempo challenge with slow tempo as a Time axis (floors ♩60 → ♩40, under the 1.8 s synchronisation limit), focus through By topic only, migration off item-tier stacking; docs only, 4 owner questions open (2026-12-14)

Docs only. This spec changes no app code.

**Why (owner, 2026-12-14; memory `combination-load`).**
- A take that stacks axes (for example 2 improvisation rules × 2 dynamics axes × 1 time axis) is harder than each axis alone, even when each axis sits at Level 2. Level dependence must cover combinations, not only single sub-areas.
- **Independence:** a learner must be able to advance in one axis on its own. For example, Technique is high and Repertoire is below L5, but the learner wants to progress in dynamics.
- **Today's flaw:** the stack size comes from the **item's** tier (variation.ts:271). A strong-technique, weak-touch learner gets 3 stacked axes on a hard scale. A strong-touch learner on easy scales gets none.
- **Tempo is the central axis** (owner correction, the same day). D major, 2 octaves, hands together, clean at ♩120 with no dynamics does not mean ♩120 with a crescendo while staccato turns to legato. Adding an axis makes a new exercise with its own tempo, which starts slow and climbs.
- **Slow is a challenge too** (owner addition, the same day). The tempo challenge goes down as well as up (§9).
- **No new place to choose skills** (owner correction). Focusing on an axis happens through By topic, which already exists (§7).

**Legend.**
- [V-web] checked on the web (in the research note named).
- [V-repo] verified in a repo doc or in code (named).
- [A] owner decision.
- [I] app choice, no published source.
- **guess**: a number with a calibration plan (§14, item 17).
- [E] / [J] in §9: evidence vs judgement from `docs/RESEARCH-SLOW-TEMPO-2026-12-14.md`.

**Reads with:**
- SPEC-VARIATIONS v2 (VAR): the 10 axes, slots, pair matrix and per-axis verdict. This spec replaces its §3.2 count table and the "Axes per take, by level" table of §2.10.
- SPEC-VARIATION-STEPS v1 (VS): the step-down and its one counter, the improvisation axes, time feel.
- `docs/RESEARCH-CONCURRENT-AXES-2026-12-14.md` (RCA): the evidence and the ceiling table.
- SPEC-AREA-MEASURE v1.3 (AM): ranks, working level, evidence kinds.
- SPEC-PRACTICE-LOOP (PL): the one tempo engine, the challenge, invariants I4, I18 and I25.
- SPEC-PRACTICE-BY-SUBAREA v2 (PBS): By topic.

## תקציר בעברית

- **עומס של צירוף.** כל ציר (דינמיקה, ארטיקולציה, סווינג, חוק אימפרוביזציה וכו') מוסיף עומס. העומס נקבע לפי הרמה של הלומד בתת־התחום שהציר מזכה, לא לפי הרמה של התרגיל. כל ציר נוסף באותו ניגון מוסיף גם עלות חיבור. גם הקושי של החומר עצמו נכנס לעומס.
- **כמה צירים בבת אחת.** התקרה היא טבלת המחקר, לפי הרמה החלשה מבין התחומים של הצירים בניגון: עד 3, ועד 4 בטופ; פחות כשיש חוק אימפרוביזציה. בכל ניגון יש לכל היותר ציר חדש אחד, והשאר צירים שכבר נשלטים.
- **הטמפו הוא הציר המרכזי.** צירוף חדש הוא תרגיל חדש עם רשומת טמפו משלו. הוא מתחיל לאט (בדוגמה: ♩120 בלי צירים → ♩56 עם קרשנדו ומעבר לגאטו), עולה מהר עד הטמפו הצפוי, והתקרה שלו היא הטמפו של הבסיס. היחס בין הטמפו של הצירוף לטמפו של הבסיס הוא המדד הנלמד של העומס.
- **בלי בוחר מטרות חדש.** מיקוד ב־Touch או ב־Time נעשה דרך "לפי נושא": תת־תחום של Touch מגיש צירי הבעה על חומר נוח.
- **גם איטי זה אתגר.** האתגר של מנוע הטמפו הולך לשני הכיוונים: ציר "איטי ויציב" מזכה את Time, ולעולם לא מוריד את רשומת המהירות.
- **ראיה.** "יכולת צירוף" נמדדת קודם בצל בלבד, כי כללי המעבר קפואים. זאת שאלה לבעלים.

---

## 0. Summary

1. **Opening by the learner's area level, not the item's.** An axis value opens when the learner's **working level** in the sub-area that the axis credits reaches the value's opening level (VAR §2.10's level column, re-read this way). The working level is `max(shown, ready)`, as AM §2.7's offer gate uses it. Material scope conditions ("hands together", "on scales") still read the material (§2).
2. **Load is measured in tempo.** A combination's load is how much it is expected to slow the learner down, against the same material with no axis: L(S) = −ln ρ̂(S), with ρ̂ the expected tempo ratio. Each axis adds its own cost, every extra axis adds an interaction cost, and the material adds its own cost (μ, how far its base sits below the base's target) (§3).
3. **Two limits per take** (§4):
   - **the count cap K**, from the research table, indexed by the **weakest** credited area among the take's axes (fewer with an improvisation rule);
   - **the load budget B**: the expected start of the combination must stay musically useful, i.e. μ + L(S) ≤ B.

   On top of both: **at most one new axis per take**; the others must be mastered. This also makes time-feel axes enter one at a time.
4. **Per-combination tempo record** (§5). Every combination is its own item (VAR §8.1 already gives it a sorted-suffix id), so its tempo history is separate from the base's.
   - **Start:** `COMBO_START` × ρ̂(S) × the base's clean tempo. The owner's example starts at ♩56.
   - **Climb:** fast up to the expected tempo, which serves as a prior best; the normal engine step above it.
   - **Ceiling:** the base's clean tempo.
   - **Mastered:** clean at the ceiling in 2 sessions.
   - **Untimed first:** only for an axis value the learner has never played anywhere, as `rubato-then-tempo` asks.
5. **The learned signal is the tempo ratio** ρ = the combination's settled tempo ÷ the base's (§6). Per-axis ratios come from single-axis combinations, and the interaction cost from multi-axis residuals. All are shrunk toward level-based priors. The per-axis success share (VAR §5.1) stays the signal for the selector's "weakest first" and for the step-down.
6. **One selector fills the budget** (§8):
   - the least-used and weakest axis first;
   - the step-down removes one axis (VS's lowest measured success, ties broken by the largest load);
   - a clean streak's challenge adds tempo first, and **adds one axis** once the combination is at its ceiling.
7. **The tempo challenge is two-sided** (§9). A slow-steady take is a Time axis (`slow`, opened by Time · pulse), and the challenge may point down. A slow take never lowers any fast record. Floors ♩60 (L3) → ♩40 (L6–8; ♩36 on ballads at L7–8), never past a 1.7 s beat (Repp's 1.8 s limit). Credit: Pulse for onset error and drift, Subdivision for the required 8ths (§9.6).
8. **Focus is By topic** (§7). A Touch or Time sub-area session serves that sub-area's axes as the one new axis, on **comfortable** base material (μ = 0). No new screen, so no mockup. This conflicts with VAR Q1 (the "Expression" sheet), which this spec asks to withdraw.
9. **Evidence:** VAR §5.2 is unchanged (one cell entry per met axis). "Combination capacity" is logged in **shadow** only, because the pass rules are frozen (Q2).
10. **Migration:** `VaryCtx.tier` stacking, the `level`-based room in `pickConstraints`, and `VARY_SHARE` / `varyNps` / `varyFirst` are replaced by `comboRoom` and `comboStart` in one new pure file, `src/engine/drills/load.ts`. No two layers (§11).

**Resolution gate (spec-check step 0).** `churn.py 7`, run 2026-12-14, says DIMINISHING RETURNS on the re-opened record constants (RECORD_MIN, RECORD_SHARE). This spec touches neither, nor any pass rule.
- **Learner-facing delta:**
  - A variation take now starts at about 0.35–0.75 of the base tempo (`COMBO_START` 0.8 × ρ̂ 0.45–0.92) instead of 0.85. A 2-axis take on ♩120 starts at ♩56 instead of ♩102.
  - It reaches its ceiling in about 5–8 clean takes over 2–3 sessions instead of being played near the base tempo.
  - The stack size follows the learner's Touch, Time and Improvisation levels, not the item's tier.
  - It changes which takes come and how fast they are, in roughly 1 take in 3 visits (the variation share).
- **Cost:** about 20 agent-hours and about 12 test files (§12).
- **Safety net:** variation takes never pass the base (frozen). A wrong budget changes only which practice take comes and how fast; it never changes a level. Every constant is a **guess** with a shadow calibration plan, not an intuition-tuned rule change.

---

## 1. The code today (redesign-v2 at c8fd3b36f)

| What | Where | Problem |
|---|---|---|
| Drills stack size | variation.ts:271 `room = tier ≥ 6 ? 2 : tier ≥ 4 ? 1 : 0` | From the item's tier. A weak-touch learner on a hard scale gets 3 axes; a strong-touch learner on an easy scale gets 1. |
| What may stack | variation.ts:272–278 | Only `feel` / `reg` stack on a lens. VAR §4 already replaces this with one `stack()` routine. |
| Improvisation stack size | variation.ts:207 `room` from `ctx.level` (the stage level): +1 from L4, +2 from L6 | The stage's level, not the learner's Improvisation level. RCA says rule + 1 from L3. |
| The caller | coach.ts:1997 `tier: stageG ? stageG.level : itemTier(pd)`; `axesFor(pd, ctier, …)` (coach.ts:1993) | One call site feeds both. |
| First speed of a variation | tempoRule.ts:55–57 `VARY_SHARE = 0.85`, `varyNps`; variation.ts:297 `varyFirst`; coach.ts:2003 | A flat 85 % of the straight take, whatever the number or kind of axes. This is the owner's ♩120 complaint. It also breaks memory `tempo-step-inputs` (a flat %). |
| A variation's own tempo history | item id per suffix (VAR §8.1; today variationAxes.ts:95 `axisVarSuffix`, applied in stack order) | It exists, but suffix order is the stack order today. VAR §8.1 sorts it, and this spec needs the sorted form. |
| Use and weakness | variationAxes.ts:405 `axisUse`, :434 `axisWeak` | No tempo ratio and no interaction cost anywhere. |
| Area levels | axisRank.ts:187 `axisRankStageA`, :336 `instrumentAreaLevel`; subAreas.ts:64 `SUB_AREAS` | The sub-area working level exists (AM §2.7), but variation.ts never reads it. |
| Workout focus | workout2.ts:959 `FOCUS_PRESET` (instrument, pitch, time, reading, voice) | There is a `time` focus and no `touch` focus. By this spec, no new focus is added (§7). |

---

## 2. Opening an axis: by the credited sub-area's level

**Rule.** A value v of axis a is a candidate when **all** of these hold:
1. **Level:** `W(sub(a)) ≥ open(v)`.
   - `sub(a)` is the sub-area the axis credits (VAR §5.3 table, VS §8 for improvisation axes).
   - `W(s)` is the learner's working level in s: `max(shownLevel(s), readyLevel(s))` (AM §2.7).
   - `open(v)` is the value's level in VAR §2.10.
2. **Material scope:** the value's scope condition reads the **material**, not the learner. Examples: "staccato on scales hands together" needs a hands-together scale base; "hairpin over a whole scale hands together" needs one; `heavy` swing needs a slow-tempo base. VAR §7 validity per material is unchanged.
3. **Measurable** on this input, at this tempo (VAR §4 item 1).
4. **The base is acquired** (`varyEligible`, unchanged).

**Which sub-area each axis reads** (no second table: `expr.ts` rows name the sub-area, VAR §5.3):

| Axes | Sub-area → area |
|---|---|
| `loud`, `loud-shape`, `accent` | Touch · dynamics |
| `artic`, `artic-shape` | Touch · articulation |
| `balance` | Touch · balance |
| `pedal` | Touch · pedal |
| `swing` | Time · subdivision |
| `click`, `place` | Time · pulse |
| `slow` (§9) | Time · pulse for the opening and the load; its credit is split by measure (§9.6) |
| improvisation constraints (all of VS Part B) | Improvisation · lines |
| `licks` | Improvisation · vocabulary |
| `register`, `rhythm`, `colour`, `hand-split` | the base's primary area (`LEVEL_HOME`, SM §3.0), e.g. Technique · scales; their opening stays as today (content-tier scope: `SPLIT_FROM_TIER`, variationAxes.ts:229) |

**`open(v)` is the value's row in VAR §2.10, never the sub-area's gating level** (`SUB_AREAS.first`). They happen to agree for pedal (VAR's `pedal legato` opens L4, and the sub-area first gates at L4), but they are different numbers. Below a sub-area's first gating level, `W` is its ready level, which may be 0. So `pedal legato` is never offered to a learner whose Touch · pedal working level is below 4, whatever the item's tier.

**Not measured** (the mic, AM §2.8): a Touch axis is never a candidate on the mic (unchanged). Its `W` is not read.

**Why the learner's level and not the item's.** The item's tier says how hard the **notes** are. That is already in the load as the material term μ (§3.3). The axis's demand is a skill of its own area (Touch, Time, Improvisation). Reading it from the item tier is the flaw the owner named.

---

## 3. Load

### 3.1 The unit: expected tempo cost

The load of a take is how much slower the learner is expected to play the same notes because of what was added:

- ρ̂(S) is the expected ratio: the combination S's settled clean tempo ÷ the base's clean tempo (in notes per second, same key, same hands).
- **L(S) = −ln ρ̂(S)**, so loads add.

Tempo is the unit because it is the app's one continuous, already-measured difficulty signal (the one tempo engine, memory `unified-engines`). A combination the learner can play at 90 % of the base tempo is light; one at 50 % is heavy. This makes "load" a number the engine can observe on every learner (§6), not a guess.

### 3.2 Per-axis load and the interaction cost

ρ̂(S) = Π_{a∈S} ρ̂_a × γ̂^(k−1), where k = |S|. So:

L(S) = Σ_{a∈S} c_a + (k − 1) · c_int, with c_a = −ln ρ̂_a and c_int = −ln γ̂.

**The per-axis prior** comes from the learner's level in the axis's sub-area, as the gap g = W(sub(a)) − open(v) (§2):

| Gap g | Prior ρ_a | c_a | Meaning |
|---|---|---|---|
| 0 (the value just opened for this learner) | 0.75 | 0.29 | a frontier value |
| 1 | 0.82 | 0.20 | |
| 2 | 0.88 | 0.13 | |
| ≥ 3 | 0.92 | 0.08 | well inside the learner's level |
| a **mastered** value (§5.4), with no settled single yet | 0.92 | 0.08 | |

All five numbers are **guesses** (calibration in §14.17). Their shape follows RCA: expertise "chunks" an element and frees capacity (Cowan 2001; Sweller 2010 [RCA 3]). Their size is set so that §4.3's mapping reproduces the research table.

**The interaction prior** is γ = 0.85 per extra axis (c_int = 0.16), a **guess**. RCA 7 says the interaction cost is real but unmeasured for music constraints and must be learned from our own data (Cocchini et al. 2017: expertise does not raise the dual-task ceiling). So γ has a prior that does not depend on level, and the per-learner value is learned (§6).

**A start level that comes with a shape counts as one axis** (VAR §3.2). The pair costs one c_a, that of the shape value.

### 3.3 The material's load (material difficulty is its own axis)

μ(m) = max(0, −ln (base clean nps ÷ base target nps)).

- The base is the plain item the combination varies, in this key and these hands. Its clean tempo is `reachedBpm(achieved(items, d))`; its target is `itemTargetBpm(d)`.
- **A base clean at its target** costs μ = 0. It is comfortable material.
- **A base clean at 70 % of its target** costs μ = 0.36. The learner is still working on the notes, so less room is left for expression.
- **Why this form:** it is the same tempo unit, it is measured on every acquired item, and it needs no new table. A hard scale played well is comfortable. An easy scale still slow is not.

**Total load** of a take = μ(m) + L(S).

---

## 4. The budget

### 4.1 The count cap K (the research table, by the weakest area)

k ≤ K(W_min), where W_min = min over the take's axes of W(sub(a)).

| W_min | K, no improvisation rule | With an improvisation rule (the rule plus …) | Source |
|---|---|---|---|
| 0 | 1 | the rule only | RCA table, judgement |
| 1–2 | 1 | the rule only | RCA; Trinity Initial–G2 [V-web] |
| 3 | 2 | rule + 1 | RCA; Trinity G3 and ABRSM sight-reading [V-web]; the rule column is judgement |
| 4–5 | 3 | rule + 1 | RCA; Trinity G4 [V-web] |
| 6–7 | 3 | rule + 2 | RCA; Trinity G7 [V-web] |
| 8 | 4 | rule + 2 | RCA, judgement (Cowan ~4, Chaffin automation) |

- The owner approved this ceiling on 2026-12-14 [A].
- At L8 the table says "3–4". The cap is 4; the budget (§4.2) decides whether a learner gets the 4th.
- **With an improvisation rule:** W_min includes Improvisation · lines. Everything beyond the main rule counts toward "+1 / +2": a second rule, or a dynamics or time axis.
- **Weakest area, not strongest.** A Time L5, Touch L2 learner may take one axis (Touch's K) in any take that includes a Touch axis. Swing plus a mastered click thinning (both Time) may stack to 3. This is how a strong area advances alone without dragging a weak one (owner's independence point).
- **Evidence opens it:** K rises with the weakest area's working level, which rises with evidence, and the working level includes ready (AM §2.7). So the cap has an evidence exit (memory `heart-of-the-app`).

### 4.2 The load budget B

**Rule:** μ(m) + L(S) ≤ B, with B = −ln `RHO_FLOOR` and `RHO_FLOOR` = 0.45 (B ≈ 0.80, **guess**).

In words: the combination is offered only if its expected settled tempo is at least 45 % of the base's tempo. Two reasons:
- Below that ratio, the take no longer practises the same motion at a musical speed. On a ♩120 scale, 45 % is ♩54, about the bottom of the owner's ♩50–60 hint.
- It also caps the climb: from ♩54 to ♩120 is about 6–8 notches of the engine. That is about the longest climb a variation should need inside one cycle of the spiral.

A **musical floor** applies as well (tempoRule.ts:291 `musicalFloor`), with one fork:
- s0 ≥ the floor: start at s0.
- s0 < the floor ≤ the expected tempo e (§5.2): start at the floor.
- e < the floor: the combination is **not offered on this base**. The selector tries the next combination or base. It is never "untimed instead": untimed is only the first-contact rule (§5.1).

### 4.3 The one-new rule

A take holds **at most one new axis value**. Every other value in it must be **mastered** (§5.4). This is RCA's second rule [judgement]: "A new axis enters alone, or only alongside axes the learner has already mastered."
- It also gives RCA's time-feel rule: two new time-feel axes never come together.
- **New** means never mastered by this learner in any combination on any base. Mastery is credited per value (§5.4).

### 4.4 Mapping to the research table (worked, priors only)

Base at target (μ = 0). One new value at gap 0 (c = 0.29); each mastered value c = 0.08; c_int = 0.16.

| k | Load | ρ̂ | Within B = 0.80? |
|---|---|---|---|
| 1 (new) | 0.29 | 0.75 | yes |
| 2 (new + 1 mastered) | 0.29 + 0.08 + 0.16 = 0.53 | 0.59 | yes |
| 3 (new + 2 mastered) | 0.29 + 0.16 + 0.32 = 0.77 | 0.46 | yes, just |
| 4 (new + 3 mastered) | 0.29 + 0.24 + 0.48 = 1.01 | 0.36 | **no**, on priors |

- **With priors only, the budget allows 3**, and K allows 4 only at L8. The 4th comes only when the learner's learned costs are lower. Example: mastered c 0.04, c_int 0.10 → 0.29 + 0.12 + 0.30 = 0.71 ✓. This is the "3–4 at the top" of RCA: the 4th is earned from data, never given.
- **A base still at 70 % of its target** (μ = 0.36): new + 1 mastered = 0.89 > 0.80 ✗. Only the single new axis (0.65 ✓) fits. Hard material leaves less room for expression. This is the fix for today's flaw.

### 4.5 The three learners (owner's examples)

| Learner | Material served | What the take holds |
|---|---|---|
| Strong Technique (L6), weak Touch (L1), on a hard scale clean at 75 % of target | the hard scale (μ = 0.29) | K(W_min = 1) = 1: one Touch value opened at L0–L1 (`p` / `f`, `beat-1`). Today: 3 axes. |
| Strong Touch (L6), weak Technique (L2), easy scale at target | easy material (μ = 0) | K = 3 if all its axes are Touch; one new Touch value plus up to 2 mastered (§4.4). Today: 0 stacking. |
| Technique L6, Repertoire < L5, wants dynamics | By topic → Touch · dynamics (§7): comfortable bases (μ = 0) | the dynamics value as the new axis; mastered axes fill the budget. Repertoire's level plays no part: it is not an axis's sub-area. |

---

## 5. Tempo: every combination is its own exercise

### 5.1 Start

The combination S on base b (one item, VAR §8.1 sorted id):

**s0 = max(floor, `COMBO_START` × ρ̂(S) × v_b)**, where:
- `COMBO_START` = 0.8 (**guess**);
- v_b is the base's clean tempo (§5.3's ceiling), in nps. It is converted from the drill's own ♩ as `varyFirst` does today: ♩ × `notesPerBeat` ÷ 60;
- floor = `musicalFloor` of the base (tempoRule.ts:291), else `MIN_BPM`;
- the result is snapped to the Maelzel grid (`MAELZEL`, tempoRule.ts:22) as the engine does.

**Owner's example.** D major, 2 octaves, hands together, clean at ♩120 (v_b = 120 at target, so μ = 0). Crescendo over the whole line (`loud-shape`, learner already mastered: ρ̂ 0.90 learned), plus staccato turning to legato (`artic-shape` `to-legato`, opens L5, the learner's articulation working level is 5: g = 0, ρ 0.75):
- ρ̂ = 0.90 × 0.75 × 0.85 = 0.574;
- s0 = 0.8 × 0.574 × 120 = 55 → **♩56**;
- the expected settled tempo is ♩69;
- the ceiling is ♩120.

This is inside the owner's ♩50–60 hint, and it follows from the learner's evidence rather than a flat number (memory `tempo-step-inputs`).

**Why 0.8 below the expectation:** the expectation is the settled tempo, so the first take should sit under it. 0.8 is the engine's existing warm share (`WARM_SHARE`, tempoRule.ts:60) and is reused as the reason [I]; it stays a separate named constant so either can move alone.

**Re-entry.** A combination with **its own** clean record starts by the engine's own rule (`startBpm`: `RETURN_SHARE` × its own last clean tempo), capped by the ceiling (§5.3).

**Sibling pooling must not leak (red team, verified in code).**
- `achieved()` (achievement.ts:91) pools every item with the same `comfortOfId` as `keyLast` / `otherLast`.
- A variation drill keeps its base's spec, so a brand-new combination would read the base's tempo as `reachedBpm`, and `startBpm` would open it at 0.9 × the base. That is the ♩102 flaw again.
- The reverse leak also exists: a combination's slow clean take can become the base's `keyLast`.
- **Fix (chunk C3):** `achieved()` skips ids carrying an `:x-` suffix (VAR §8.1) unless `d` is that very id, and a variation id pools nothing but its own record. `comboStart` decides the start of a combination with no own record; `startBpm` is used only for re-entry.

**Untimed first (memory `rubato-then-tempo`).** The first take of a combination is **untimed** (graded on the notes and the new axis only) when all three hold:
- the new value has **never** been played by this learner on any base (first contact with the motion);
- it is measurable without a pulse: `loud`, `loud-shape`, `accent`, `balance`, `artic`, `artic-shape` or `pedal`. Never `swing`, `click`, `place` or `slow`, which need a pulse;
- the base allows free time (`freeOk`). Band, form and groove material skip rubato (owner exception 2026-11-19).

Otherwise the first take is timed at s0. A base's notes are already found (the base is acquired), so the rubato rule's purpose, finding the notes before time pressure, applies only to the new motion. One untimed take, clean, moves to s0 timed. An untimed take never writes the combination's tempo record.

### 5.2 Climb (the one tempo engine)

- Clean takes climb by the one engine's step (`stepCap(nps)` and the learner's learning rate, PL P3). Every step reads the speed, the material and the learner (memory `tempo-step-inputs`).
- **Faster than a fresh item:** the expected settled tempo e = ρ̂(S) × v_b is the combination's **prior best**. Below e, a clean take climbs up to 2 engine steps (each still capped by `stepCap`; **guess**). Above e, the normal step applies.
  - It is a new input of the one step function (`prior?: number`), not written into `ownBest`: `ownBest` also feeds `climbCap` and the stretch, and a prior must never act as a record.
  - **Why:** the base's clean tempo is strong evidence for the notes; only the added demand is unknown.
  - The rule lives in the one step function, never in a variation-only path.
- **A miss never raises the tempo** (PL I4; `missCap`, achievement.ts:148). The frozen drop (`missBpm`) applies to the combination's own record.
- **The prior best is never a pass**, never a history row and never a `cleanBpm`. It only shapes the step.

### 5.3 Ceiling

**The combination's ceiling is the base's best clean tempo over its last 2 sessions** (not its last clean take, which would drop after one bad base take): `min(climbCap(items, S, target), v_b)`. It is frozen at the start of each session, so it does not move while the combination climbs.
- It never goes above the base. A combination faster than its plain base would mean the base's record is stale, so the next straight take of the base refreshes it.
- When the base rises, the ceiling rises with it.
- **The challenge stretch above the ceiling** (`STRETCH` 1.1) does not apply to combinations. Their challenge is an added axis (§8.3) or a slow take (§9).

### 5.4 Mastered

A combination S is **mastered** when it is clean at ≥ 0.95 × its ceiling (**guess**) in 2 sessions (≥ 2 h apart, `COLD_GAP_H`; memory `sessions-not-days`).
- The ceiling is the base's own clean tempo, with no floor tied to the base's target. Otherwise a learner whose bases are below target (weak technique) could never master a value and never stack. The material's difficulty is already in μ.
- 2 sessions is a **guess**. It is the smallest count that is not a single lucky take. The 0.95 margin absorbs Maelzel snapping.
- An axis **value** is mastered for the learner when any combination holding it is mastered. Only mastered values may join a new one (§4.3).
- **"Mastered" is not a pass.** It moves no level, no rank and no `cleanBpm` of the base. It is an internal flag of the selector (`ItemState.ax[axis].mastered`, beside VAR §5.1's `[ok, n]`). The pass rules stay frozen.
- **Strong learner exit (memory `heart-of-the-app`):** a learner placed high whose first take of a single-axis combination is already clean at the ceiling is mastered after the second session. No climb is forced on him.

---

## 6. The learned load: tempo ratio first, success alongside

### 6.1 Settled ratios

A combination's ratio is read only when it has **settled**, i.e. its tempo is no longer simply climbing:
- **(a) the edge:** during the climb, the last clean tempo before the first miss at a higher tempo. That is an uncensored reading of where the combination stops being easy.
- **(b) plateau:** the engine's existing plateau or limit marker on the item, or 3 sessions without a new clean best (**guess**).
- **(c) at ceiling with no miss on the way:** right-censored. The ratio is only known to be ≥ the ceiling ÷ v_b, which is 1. It raises an estimate with **half weight** and never lowers it. Without it, a strong learner's estimates could never move up, and the 4th axis at L8 would never open. With full weight, every mastered value would drift to cost 0. The half weight is a **guess**.

**ρ_obs(S)** = the clean nps of S at (a) or (b) ÷ the base's clean nps at the same time, same key and hands.

### 6.2 Estimates per learner (shrinkage)

- **Per axis value a**, from settled single-axis combinations, over all bases:
  ln ρ̂_a = (n0 · ln ρ_prior(g) + Σ ln ρ_obs) ÷ (n0 + n), with n0 = 3 (**guess**).
- **Interaction**, from settled combinations with k ≥ 2:
  - each gives a residual per extra axis, r_S = (ln ρ_obs(S) − Σ ln ρ̂_a) ÷ (k − 1);
  - ln γ̂ = (n0 · ln 0.85 + Σ r_S) ÷ (n0 + m);
  - γ̂ is clamped to [0.6, 1.0]: a combination is never easier than its parts, and never more than about twice as costly per axis [I].
- **One γ̂ per learner in v1**, not per axis pair: the pairs would be too sparse. The shadow log records the pair, so the 2027-01-08 review can see whether pairs differ (§10).
- **Censored observations** (6.1 c) update an estimate only when they raise it, at half weight.
- **Decay:** an observation counts at weight 1 when it is fresh and is halved after 60 days without practice of that axis (AM §1.2 forgetting horizon, reused) [I].

**Not a second scorer.** ρ̂, γ̂ and `mastered` feed only `comboRoom`, `comboStart` and the shadow log. They never feed credit, a cell, a rank or a level.

### 6.3 Success alongside, with a different job

The per-axis success share (VAR §5.1 `ax[axis] = [ok, n]`, read by `axisWeak`) is **not** a load input. It has two jobs:
- the selector's order: weakest first (`axisScore`);
- the step-down's choice of axis (VS §2.3).

**Why two signals.** Success at a fixed tempo is confounded by the tempo the engine chose. The engine lowers the tempo until the take is clean, so success converges to about the target share by design. The ratio is what the engine had to give up to get there: the true interaction cost (coordinator's insight, adopted).

---

## 7. Focus through By topic (no new place to choose)

**Owner rule 2026-12-14:** there is no new place to choose which skills to develop. Focus happens through By topic, which already exists (PBS §2).

**A By topic session on a Touch or Time sub-area** (the learner taps an exercise row of Touch · dynamics, for example) runs the topic coach, as today. Three things change:
1. **Its native steps stay** (`control`, `k-pedal`, `k-rhythm`, `k-odd`; PBS §2.4).
2. **Between them, the coach also serves the sub-area's axes on comfortable material** (`share: 'focus'` in `VaryCtx`):
   - **The base:** an acquired item of the learner's at its target (μ = 0), in the learner's Technique sub-areas, by least recent use. The material is held easy, so the difficulty sits in the expression.
   - **The new axis** is a value of the focused sub-area, chosen by the selector's order. **The fillers** are mastered values only, within K and B.
   - **The share:** like an improvisation round (variation.ts `share: 'improv'`), two varied visits in three; the plain take keeps the base fresh.
3. **Credit:** unchanged (VAR §5.2). Each met axis credits its own sub-area cell.

**A Time focus in the daily workout** (`FOCUS_PRESET.time`, workout2.ts:959) already exists. Its blocks run the same coach with `share: 'focus'` on the Time sub-areas. No Touch preset is added, because that would be a new place to choose.

**Conflict with VAR Q1 (noted for the owner).**
- VAR §6.4 proposes an "Expression" sheet in free practice: one row per axis, where the learner sets values. That is a new place to choose which skills to develop.
- **This spec recommends withdrawing VAR Q1's default (yes → no).** Deliberate practice of a known weakness goes through By topic's Touch sub-area, and a teacher's assignment stays the teacher's path.
- Owner question Q1 asks for the confirmation.

**No screen changes:** the By topic rows, the coach and the take screen are as they are, so no mockup is needed. The take's one-line label (VAR §6.2) names the combination. At build, screenshots of a focus take (en / he, 390 / 1280) go with chunk C5.

---

## 8. Selection: the one selector fills the budget

### 8.1 Filling

`pickVariation` / `pickConstraints` keep their gates (VAR §4 item 4): eligibility, first visit straight, `VARY_GAP`, two in three, never the same combination twice in a row. Their stacking becomes **one routine**: `stack(ordered, room, fits, avoid)`, per VAR §4.2, with `room` from `comboRoom`:

```ts
// src/engine/drills/load.ts (new, pure)
export interface LoadIn {
  W: Partial<Record<SubAreaId, number>>;         // working level per sub-area (AM §2.7)
  est: LearnerLoad;                              // ρ̂_a per value, γ̂ (§6.2)
  mastered: ReadonlySet<string>;                 // mastered values (§5.4)
  base: { cleanNps: number; targetNps: number; floorNps: number };
}
export function axisCost(v: AxisValue, i: LoadIn): number;           // c_a (§3.2)
export function comboLoad(S: AxisValue[], i: LoadIn): number;        // μ + Σ c_a + (k − 1) c_int
export function comboRoom(S: AxisValue[], next: AxisValue, i: LoadIn): boolean; // K, B, one-new, VAR fits
export function comboStart(S: AxisValue[], i: LoadIn, firstContact: boolean): { untimed: true } | { nps: number };
export function comboCeil(i: LoadIn): number;
```

**Order** (unchanged formula, VAR §4.3): the least used, then the weakest (per-axis success). The main value is the first in that order that fits **alone**. Fillers are then added in that order while `comboRoom` holds.

**A take may stay single.** A frontier value at a high load fills the budget alone. The selector never adds an axis just because K allows it.

### 8.2 Step-down (VS §2.3, approved)

- The frozen tempo drop on the combination's own record comes first, as VS §2.2.
- At the trigger, **one** axis comes off: the one with the lowest measured success on this combination (VS rule [A]).
- **Tie order (amended):** the largest load contribution first, c_a + c_int (usually the new value). This replaces VS's "the axis added last" [I]. Then the lower `axisWeak`, then the hash.
- **The easier take** is S minus that axis, at a tempo no higher than the one the frozen drop asked (VS §2.4). Its own record is not consulted for a higher start, because an easier take never climbs.

### 8.3 Challenge (streak → challenge adds one)

**One order for every unit (plain item or combination)** when the challenge policy (PL P3) calls a challenge on a clean streak. It is the only order; §9.1 refers here.
1. **Below its ceiling:** tempo up, as for any item (the tempo axis is central). For a plain item, the ceiling is `climbCap` with its stretch.
2. **At its ceiling, and §9.1's down conditions hold:** a slow take (§9).
3. **At its ceiling otherwise:** add one axis, the selector's next value that `comboRoom` accepts. That makes a new combination, which starts by §5.1. It is a challenge take: graded, never costing anything (PL).
4. **Nothing fits:**
   - a slow take where §9.3 allows one;
   - else, for a combination, the challenge passes to its **base** (a tempo-up challenge on the plain item, whose stretch raises the combination's ceiling in turn);
   - else, for a plain item, today's stretch challenge.

   So a challenge always exists while any of the base's tempo, an axis or a slow interval can still rise.

**Challenge rises without rank** (memory `challenge-rises-without-rank`): K and B read the working level, which includes ready, and the learned costs fall with practice. So the served load rises with true ability while the shown rank is flat. Sim L5 proves it.

---

## 9. Slow tempo as a challenge (owner addition 2026-12-14)

**Owner:** a very slow tempo is a challenge too. So far the engine treated speed as the only tempo challenge.

**Source:** `docs/RESEARCH-SLOW-TEMPO-2026-12-14.md` (RST).
- **[E]** marks evidence from that note (its source named).
- **[J]** marks its judgement, or mine. A [J] number is a **guess** with the §14.17 calibration plan.

### 9.1 The tempo challenge is two-sided

- The one tempo engine's challenge (PL P3) gets a **direction**: `up` (as today) or `down`.
- **Down** means a take at the `slow` axis's next interval below the learner's slow best, kept steady (§9.2).

**When down is chosen [J]:**
- the unit is at its fast ceiling, and the material and level allow a slow take (§9.3);
- and one of these holds:
  - the up-challenge was missed twice this session;
  - the learner's Time · pulse working level is below their Technique working level;
  - Time · pulse is the By topic focus (§7).

Otherwise, at the ceiling, §8.3 step 3 (add an axis) comes first, and slow is §8.3 step 4's fallback. §8.3 holds the one order.


**Why both directions.**
- **[E]** Timing variability grows with the beat interval: roughly in proportion (Weber) from 250 to 2000 ms, and faster than that beyond 2 s (Madison 2001, Getty 1975, via Repp 2005).
- **[E]** Above about 1.8 s, prediction breaks down (Repp 2005 §2; Repp 2006: a lower rate limit of about 0.56 Hz).
- **[E]** Drum writers find an even feel often harder slow (opinion: MusicRadar, Soundbrenner).
- So a steady slow take trains internal pulse, a different skill from speed. **[E]** Chang treats a slow clean run as proof a piece is learned.

### 9.2 The `slow` axis

- **A Time axis:** `slow`, slot `time`. It opens and is loaded by **Time · pulse**. Its credit is split by measure (§9.6).
- **Its value** is a target beat interval (IBI, seconds per beat), from the grid of §9.3. It is not a share of the fast tempo.
- **It stacks** under K and B like any axis, and it counts as the take's tempo. A take holding `slow` has no fast-tempo target.
- **Its load** cannot be a tempo ratio, because the take is slow by design. So c_slow uses the §3.2 gap prior: g = W(Time · pulse) − the level at which that interval opens (§9.3). In v1 it is **not learned**, which keeps one unit. Its success share is logged in shadow for the 2027-01-08 review [J].
- **Its tempo is fixed:** a combination holding `slow` plays at the `slow` value's tempo, not at s0. §5.1–§5.3 do not apply, and other axes add no slowdown on top.
- **Its record:** the slow item (and a slow + Touch combination) keeps its own fixed-tempo record (§9.6).
  - **Mastered:** clean at that interval in 2 sessions, the same 2-session rule as §5.4. A Touch value mastered in a slow combination counts as mastered.
- **Step-down:** a miss counts in the slow unit's own run (VS §3). The frozen drop's analogue is one grid step faster. At the trigger, VS §2.3 removes one axis; `slow` is removed last.
- **One hard thing at a time** (§4.3 and §9.5): a new, slower interval is the take's one new value.

### 9.3 The slow floor per level

The level is the learner's working level in **Time · pulse** (§2).

| W (Time · pulse) | Slowest ♩ offered | Beat interval | Subdivision | Basis |
|---|---|---|---|---|
| 0–2 | none: no `slow` axis and no down challenge | — | slow takes are a learning aid only (the engine's own slow starts) | [J] RST |
| 3 | ♩60 | 1.0 s | — | [J] RST; inside the preferred-to-felt beat range, 500 ms – 1.5 s [E] London |
| 4–5 | ♩50 | 1.2 s | shown and measured from ♩50 (§9.4) | [J] RST; subdivision [E] Repp 2005 citing Repp 2003b |
| 6 | ♩40 | 1.5 s | 8ths shown and measured | [J] RST; 1.5 s is the felt-beat limit [E] London |
| 7–8 | ♩40; ballad material ♩36–40 | ≤ 1.7 s | required (played or measured as felt 8ths) | [J] RST; kept under the 1.8 s synchronisation limit [E] Repp 2005 |

**The grid** between the start and the floor: Maelzel steps (`MAELZEL`, tempoRule.ts:22) at ♩72, 66, 60, 56, 50, 46, 40. ♩36 (IBI 1.67 s) is one extra value for ballad material at L7–8 only. It is below `MAELZEL`'s first entry and above `MIN_BPM` 30. A clean take opens the next one down. A miss holds the interval and never moves the fast record (§9.6) [J].

**Never beyond 1.8 s** [E Repp 2005, Fraisse's 200–1800 ms range]: no slow take has an IBI above 1.7 s. That keeps a margin from the point where the player can only react to the click.

**Material scope [J]:**
- the material must have a steady note value the learner can subdivide: scales, arpeggios, chord progressions, ballad comping;
- never free-time items, rubato-only items or items with tempo maps;
- `thinnable`-style material only: constant meter (coach.ts:241).

**Subdivision [E]:** subdivision lowers variability unless the subdivided interval falls under 200–250 ms (Repp 2005), and "the beats of slow music are usually subdivided".
- At ♩50 and below the take shows the 8th subdivision (the staff's beat marks).
- It also measures subdivision evenness (§9.4).
- At ♩40 the subdivided interval is 750 ms, well above 250 ms, so the subdivision helps.

### 9.4 What is measured (MIDI; on the mic, onsets only)

| Measure | Definition | Clean | Basis |
|---|---|---|---|
| Onset error relative to the beat | median \|onset − click\| ÷ IBI | the item's onset window at ♩120 (IBI 0.5 s), scaled by IBI ÷ 0.5 s (Weber), capped at IBI 1.7 s | scaling [E] Repp 2005 (Weber growth); the reference window is the existing one [V-repo]; the scaling factor is [J] |
| Reaction taps | share of onsets 100–200 ms **after** the click | under 30 % of onsets (**guess**). Above it, the take is not clean and the line names it: "You waited for the click: feel the 8ths and play with it" / "חיכית לקליק: הרגישו את השמיניות ונגנו יחד איתו" | the 100–200 ms late peak [E] Bååth 2016 (secondary); the 30 % cut is [J] |
| Evenness | CV of inter-onset intervals on equal note values, the subdivision included from ♩50 | the existing steadiness limit (`STEADY`), relative | [J] reuse |
| Drift | `tempoDrift` (touch.ts:576) over click-free bars, in % of IBI | the existing `driftOk` limit, relative | [J] RST |
| Sustain gaps | gaps between legato notes (`lengthsOf`, touch.ts:482) | measured and named in feedback, not part of clean unless an `artic` axis asks for it | [J] RST |

**Notes on the measures:**
- There is no new grader: these are existing measures with relative windows (one engine).
- On the mic, onsets are measured: onset error, reactions, evenness and drift. Sustain gaps are not measured.

### 9.5 With sparse clicks and the load budget

**One hard thing at a time** [J, RST; consistent with the one-new rule §4.3]. A take makes **either** the interval slower **or** the click thinner, never both at once.

The sequence RST gives:
1. ♩40 with every beat clicked;
2. then the click on 2 and 4 (`24`) at ♩60;
3. then `24` at ♩50;
4. then `24` at ♩40.

Each step is a new value that enters alone.
- **[E]** "The longer the time between clicks, the more challenging" (Miller 2009, *Premier Guitar*: at ♩48, the click as 2&4 or once a bar).
- **[E]** Placement is a matter of school (Berklee faculty split between 2&4 and 1&3). The jazz order `24` before `13` stays as coach.ts:234 has it.

**Hard limits:**
- **Never a click on 1 only (`one`), nor `gap`, at ♩40 or slower** (6 s between clicks) [J, RST].
- **The gap between two clicks is at most 3 s** in a slow take: `24` at ♩40 is the largest allowed [J].

**Other pairs:**
- **`slow` + `place`:** ✗ in v1. The time-feel baseline (VS §10.2) is measured at the session's tempo, not at a slow one [I].
- **`slow` + a Touch axis:** ✓, for example a slow crescendo or a slow legato. It counts toward K and B as usual.

### 9.6 It never lowers the fast record

A slow take is its own item (`:x-slow-<bpm>` suffix, the VAR §8.1 form). It writes **nothing** to the base's or any combination's fast records:
- not `cleanBpm`, `ownBest`, `failsAt` / `missCap`;
- not the staircase or the run counter of the fast unit;
- not the challenge's `recent`.

A missed slow take does not drop the fast tempo. Its own record is the **slow best** (the slowest clean ♩), which climbs **down** the §9.3 grid.

**Credit (coordinator's decision 2026-12-14):** each measure credits only its own sub-area, one cell entry per met measure (the VAR §5.2 rule):

| Measure (§9.4) | Credits |
|---|---|
| Onset error relative to the beat, reaction taps, drift across click-free bars | Time · **Pulse** (opens L0) |
| Evenness of the required 8th subdivision (♩50 and below) | Time · **Subdivision** (opens L2; below its first level a cell entry as practice, VAR §5.3) |
| Legato or sustain gaps at the slow tempo | Touch · **Articulation**, only when an `artic` axis is active in the take; otherwise nothing |

- It credits no new sub-area, nothing in Odd meters, and nothing in Repertoire or From memory.
- It is never a rank pass of the base (frozen).
- RST found no exam that tests slow-tempo control, so it stays practice and cell evidence, not a gate. These are challenge settings, not pass rules.

---

## 10. Evidence: what a combination take proves

- **Unchanged (VAR §5.2):** one cell entry per **met** axis in its own sub-area. Nothing for a missed or unmeasured axis. Never a pass of the base.
- **Proposed context, shadow only:** the take log entry (`takeLog`, AM §3.6) gains `{k, load, rho, combo}`.
  - From that log the app computes, per area, a **combination capacity**: the highest load and the highest k handled clean at the ceiling in 2 sessions.
  - It is **shown nowhere** and moves no level until the owner decides (Q2).
- **Why shadow first:**
  - It is a new kind of level evidence, and the pass rules and level semantics are frozen (memory `pass-rule-freeze`).
  - Its constants are guesses.
  - The 2027-01-08 review (memory `shadow-review-2027-01-08`) can compare it with the shown levels on the owner's two calibration accounts.
- **What it may become** (owner question, not decided): at L6–8, a Touch or Time "ready" could also require one clean combination at k ≥ 2 within the area. Trinity G7's "a gradient with an articulation" is a combined demand [RCA 1].

---

## 11. Effects on modules, and migration (no two layers)

### 11.1 Modules

| Module | Effect |
|---|---|
| Key session (By key), By topic, family coach | the selector with `comboRoom` and `comboStart`; By topic Touch / Time gets `share: 'focus'` (§7) |
| Daily workout | its blocks run the same coaches, so the same rule; the Time focus preset uses `share: 'focus'`; no new preset |
| Lists (Drills hands-free, Licks, Encore) | their lens / axis takes use `comboStart` and the ceiling; k is 1 in lists (no stacking in a list) [I] |
| Improvisation stages | rules + axes under K's improvisation column, read from **Improvisation · lines W**, not the stage level. The tempo record of a constraint item: start by §5.1 with the stage's clean tempo as v_b and the stage's low tempo as the floor; the ceiling is the stage's clean tempo. Rule verdicts stay shadow (VS §8), so the tempo moves on the stage verdict only. Step-down: a rule not kept counts as a miss (VS Q2, approved). |
| Piece coach, My song | the score's marks are the material, as written. No variation axes, **no new tempo record**. The marks' difficulty is inside the piece's own tempo record. The step-down's ornaments-off is VS's, unchanged. |
| Level test, placement, promotion rounds, cold checks | no combinations; the load model never runs; nothing is stacked (VS §2.7). A Touch or Time test item plays as written. Combination capacity is not tested (§10, Q2). |
| Games | n/a: no takes |

### 11.2 Courses

| Course | Applies |
|---|---|
| Keys | all |
| Guitar | Time axes (`swing`, `click`, `slow`); no Touch area, so W for a Touch value does not exist and the value is not offered (VAR §5.3) |
| Bass | Time & groove axes (`swing`, `click`, `place`, `slow`); W reads the bass Time & groove level |
| Drums | `loud`, `loud-shape`, `accent` → Rudiments W; Time axes → Grooves W |
| Voice | n/a in v1 (no voice variation axis, VAR §5.3) |
| Ear | n/a (no takes) |

### 11.3 Migration: code sites (all replaced in one chunk; none kept beside the new path)

| Site | Today | After |
|---|---|---|
| variation.ts:207 | `room` from `ctx.level` (stage level) | `comboRoom` |
| variation.ts:271–279 | `room` from `ctx.tier`; feel / reg only | VAR `stack()` with `comboRoom` |
| variation.ts `VaryCtx.tier`, `VaryCtx.level` (as a stack input) | item tier, stage level | deleted as stack inputs; `level` stays for constraint parameters (`conParams`); new `load: LoadIn` |
| coach.ts:1997 | `tier: stageG ? stageG.level : itemTier(pd)` | `load: loadIn(items, profile, pd)` |
| tempoRule.ts:55–57 | `VARY_SHARE`, `varyNps` | deleted; `comboStart` |
| variation.ts:297 | `varyFirst` | calls `comboStart` / `startBpm` (re-entry), capped by `comboCeil` |
| variationAxes.ts:40 | the `stack` comment "tier 4 two, tier 6 three" | the comment points to load.ts |
| VAR §2.10 last table, §3.2 | axes per take by item tier | replaced by §4 (amendment) |

**Grep guard** (sim L9): `VARY_SHARE`, `varyNps`, `ctx.tier` and any `>= 4 ? 1` room literal in variation.ts are gone.

---

## 12. Tests and sims (with the real functions)

| # | File | Proves |
|---|---|---|
| L1 | `tests/loadModel.test.ts` | `axisCost`, `comboLoad`, `comboRoom`: the §4.4 table from priors; the owner's example gives ♩56; constants are read from load.ts, never hardcoded (spec-check step 0) |
| L2 | `tests/loadIndependence.test.ts` | Strong Touch / weak Technique gets expression stacks on easy material; the reverse gets at most 1 Touch axis on hard material; neither depends on the item tier |
| L3 | `tests/loadBudget.sweep.test.ts` | Over 400 simulated learners × 30 sessions, every module: no take exceeds K or B; never two new values in one take; never two new time-feel values; **positive:** an L8 learner with learned costs (mastered c 0.04, γ̂ 0.90) is served 4-axis takes, and the binding limit (K or B) is logged |
| L4 | `tests/loadLearn.sim.test.ts` | Synthetic learners with a known true γ ∈ {0.7, 0.85, 0.95} and per-axis ratios: γ̂ converges within ±0.05 in ≤ 40 settled combinations; censoring never lowers an estimate |
| L5 | `tests/loadChallengeRises.test.ts` | A learner held at the same shown level for 60 days with clean takes: the served load or tempo rises in every 14-day window (AM §2.7 sweep, extended) |
| L6 | `tests/comboTempo.sim.test.ts` | A combination's climb: a fresh combination never reads the base or a sibling as its start (the pooling fix of §5.1), and the base never reads a combination; untimed first only on first contact and pulse-free axes; then s0 (or the floor fork of §4.2); at or below the prior best in ≤ 3 clean takes; the ceiling = the base; mastered after 2 sessions at the ceiling; the strong learner is mastered in session 2 |
| L7 | extend `tests/practiceNoStall.test.ts` | I4 on combinations: no tempo rise after a miss, in any module (`missCap` on the combination id); transfer from the base: a base re-clean at a higher tempo raises the ceiling and the next start |
| L8 | `tests/slowChallenge.test.ts` | §9: a slow take writes nothing to fast records; a slow miss never drops the fast tempo; the direction rule (§8.3's one order); the credit split of §9.6 (Pulse, Subdivision, Articulation only with `artic`); the floor per level (♩60 / 50 / 40 / 36), never an IBI above 1.7 s; one hard thing at a time (never slower and thinner together); never `one` or `gap` at ♩40; reaction taps make a take not clean |
| L9 | `tests/loadOneLayer.test.ts` | grep guard §11.3 |
| L10 | extend `tests/variationSweep.test.ts`, `tests/improvConstraintSweep.test.ts` | the existing variety rules still hold (least used, weakest, never twice in a row); improvisation rule + 1 from Improvisation · lines W 3 |
| L11 | extend `tests/principle*` | By topic Touch focus serves μ = 0 bases; no new focus preset or picker exists |

**Adversarial simulation (spec-check §2).**
- **Lucky-sloppy learner** at p = 0.3 / 0.5 / 0.7 on stacked combinations: the base's pass rates are unchanged within noise (variation takes never pass). "Mastered" (2 sessions at the ceiling) is reached at p = 0.3 in ≤ 10 % of combinations: a gate on the flag that opens stacking.
- **Memoriser:** n/a for levels (no pass). For stacking, mastery needs 2 sessions, and a memorised base gives the same notes, which is the point. Expression is measured per take.
- **Returner after 2 weeks / 3 months:** the per-axis estimates decay toward the priors after 60 days (§6.2), so the start is lower and the climb is fast by the prior best.
- **Strong learner:** no slower than today. Sim L6: a learner clean at the ceiling on the first take is mastered in session 2.
- **Gaming:** missing on purpose to get easier takes gains nothing (VS S5). Playing combinations slowly forever is impossible, because the challenge raises the tempo. Farming slow takes credits only Time · pulse cells, capped as cells are (VAR §9).

---

## 13. Build chunks

| Chunk | Content | Hours | Tests |
|---|---|---|---|
| C1 | load.ts: `axisCost`, `comboLoad`, `comboRoom`, priors; `loadIn` from AM working levels | 4 | L1, L2 |
| C2 | Selector: `stack()` with `comboRoom` (after VAR X-chunk `stack()`); delete the tier / level rooms | 3 | L3, L9, L10 |
| C3 | Tempo: `comboStart`, `comboCeil`, the prior-best step in the one engine, untimed first contact; delete `VARY_SHARE` / `varyNps` | 4 | L6, L7 |
| C4 | Learning: settled ratios, shrinkage, γ̂, decay; `ax[axis].mastered`; shadow log fields | 4 | L4, L5 |
| C5 | By topic `share: 'focus'`, workout Time focus; screenshots en / he 390 / 1280 | 2 | L11 |
| C6 | Slow axis and the two-sided challenge | 3 | L8 |

About 20 hours. Order: after VAR's selector chunk and VS B1 (the one run counter), since all three touch variation.ts and the coach (one engine owner at a time, memory `process-2026-12-07`).

---

## 14. spec-check answers (checklist §1)

1. **Evidence unit and clean:** a take. Clean is VAR §5.1 (every measured axis met, notes and time clean); the slow axis's clean is §9.4 (relative onset window, reaction share, evenness, drift).
2. **Pass rule:** unchanged and frozen. "Mastered" (2 sessions ≥ 2 h apart at the ceiling) is a selector flag, not a pass.
3. **Memory vs skill:** a combination repeats the base's notes on purpose. The axis is measured afresh on each take. No level credit comes from it (cells only, capped, VAR §9).
4. **Take → tier → level:** unchanged (`creditOf`, `axisRankStageA`, `promote()`). Only shadow fields are added (§10).
5. **Ready → round → level:** unchanged. Combination capacity in shadow (Q2).
6. **Challenge keeps rising:** §8.3 and sim L5.
7. **Courses:** §11.2.
8. **Modules:** §11.1.
9. **Inputs:** MIDI, all. Mic: Time axes and `slow` (onsets) only; Touch axes are not candidates, so they are never shown as "not measured". None: no takes.
10. **Beginner, day 1:** K = 1, μ = 0 on the first acquired items. The first variation is one value (for example `p`), and its first take is untimed (first contact). Nothing new on screen. No zeros.
11. **Returner:** §12 (decay toward the priors; owed step-down returns per VS).
12. **Strong player placed high:** his working levels open the values at once; the cap still follows RCA; mastery comes in session 2 (L6).
13. **Teacher view:** a teacher's "!" turns variation off (unchanged). The session log shows the combination label (VAR) and, in a teacher row, its tempo ÷ the base's ("at 60 % of the plain tempo") [I].
14. **Offline, reload, device switch:** estimates and `mastered` live on `ItemState` (synced). A combination's tempo is its own item's state (VAR §8.1). The session's selector memory is saved as today (memory `never-lose-progress`).
15. **Gaming:** §12.
16. **Wrongly held back:**
    - Risk: the weakest-area K holds back a learner with one weak area. The exit is that area's working level, which includes ready.
    - Risk: a strict `RHO_FLOOR` hides combinations. Mitigation: learned costs fall with practice, and the shadow review checks how often B, not K, was the binding limit.
    - A mic learner never meets Touch axes (unchanged).
17. **Constants:**
    - [A]: the RCA ceiling table, one new at a time, 1 axis off.
    - Reused: `WARM_SHARE` 0.8 as the reason for `COMBO_START`, `MASTERED_SHARE`, `COLD_GAP_H`, `stepCap`, the 60-day horizon.
    - **Guess:** the ρ priors by gap (0.75 / 0.82 / 0.88 / 0.92), γ 0.85, n0 3, `RHO_FLOOR` 0.45, `COMBO_START` 0.8, 2 steps under the prior best, 2 sessions for mastered, 3 sessions for a plateau, the γ clamp, the 2-notch slow + click rule, the [J] numbers of §9 (floors, the 30 % reaction cut, the 3 s click gap, the Weber scaling factor).
    - **Calibration plan:** the shadow log until 2027-01-08 on the owner's two calibration accounts (memory `calibration-accounts`): settled ratios per axis and per k; the share of takes where B, not K, was binding; the start-to-settle distance (a good `COMBO_START` puts the first take clean ≥ 80 % of the time); γ̂ per learner. Re-tune only from that data (memory `pass-rule-freeze`).
18. **Screenshots:** no display change except the take's existing label. C5 takes en / he 390 / 1280 screenshots of a By topic focus take with the longest combination label.
19. **Fits one screen:** unchanged screen.
    - 19a: the screenshots use 3 stacked values and ♩208.
20. **No two layers:** §11.3 and L9.
21. **Amendments:** §15; the SPECS-INDEX row is added.
22. **Owner principles checked:**
    - `combination-load`, `orthogonal-expression-axes`, `step-down-after-misses`, `challenge-rises-without-rank`;
    - `pass-rule-freeze`, `heart-of-the-app`, `unified-engines`, `rubato-then-tempo`, `tempo-step-inputs`;
    - `sessions-not-days`, `shadow-review-2027-01-08`, `never-lose-progress`, `no-discouraging-zeros`, `sparse-click-proposal`;
    - `improv-constraint-variety`, `spiral-one-engine-two-axes`.

**Red team (spec-check §3), round 1:** §16.

---

## 15. Amendments to other specs

- **SPEC-VARIATIONS v2:**
  - §2.10: the "L" of an opening is the learner's working level in the credited sub-area, not the item's. Scope words stay material conditions.
  - The table "Axes per take, by level" and §3.2 are replaced by this spec's §4. The gradient limits of §3.2 (at most one gradient at k = 2; two only with ≥ 16 notes per direction) stay as `fits` rules.
  - Q1: recommend withdrawing the "Expression" sheet (§7).
- **SPEC-VARIATION-STEPS v1:**
  - §2.3 tie order: the largest load contribution replaces "the axis added last" (§8.2).
  - §13: the stack size comes from `comboRoom`, not the stage level.
- **SPEC-PRACTICE-LOOP:** the challenge gains a direction (`up` / `down`, §9.1) and the "add one axis at ceiling" branch (§8.3). New invariants:
  - **I28:** no take exceeds K or B;
  - **I29:** a slow take writes nothing to fast records.
- **SPEC-AREA-MEASURE v1.3 §3.6:** `takeLog` gains the shadow fields `{k, load, rho, combo}`.
- **SPEC-PRACTICE-BY-SUBAREA v2 §2 / §3.7:** a By topic Touch or Time session serves the focused axes on comfortable bases (§7).
- **SPECS-INDEX:** a new row.

---

## 16. Red-team findings (round 1, 2026-12-14)

One fresh-context round (12 findings). All applied:

| # | Finding | Fix |
|---|---|---|
| 1 | Blocker: the ceiling censors ρ at 1, so every learner drifts to cost 0 | §6.1: edge reading (a) added; censored readings at half weight, raise only |
| 2 | Blocker: sibling pooling in `achieved()` gives a fresh combination the base's tempo (verified: a variation drill keeps its base's spec) | §5.1: pooling fix in both directions; the prior is a new step input, not `ownBest` (§5.2); sim L6 |
| 3 | Major: a moving ceiling and the 0.85 × target floor make mastery unreachable for weak-technique learners | §5.3: ceiling = best of the last 2 sessions, frozen per session; §5.4: 0.95 × the ceiling, no target floor |
| 4 | Major: start range stated three ways; floor fork undefined | §0, Q4 to 35–75 %; §4.2 fork defined |
| 5 | Major: §8.3 and §9.1 order conflict | §8.3 holds the one order; §9.1 refers to it |
| 6 | Major: `slow` does not fit the ratio model | §9.2: fixed tempo, own record and mastery, c_slow not learned in v1, step-down path |
| 7 | Major: the challenge stalls when nothing fits | §8.3 step 4: slow, then the base's tempo, then the stretch |
| 8 | Minor: ♩36 is not on `MAELZEL` | §9.3 corrected |
| 9 | Minor: K = 4 had no positive test | L3 extended |
| 10 | Minor: ♩ vs nps | §5.1 states the conversion |
| 11 | Minor: `open(v)` vs the sub-area gate | §2 clarified |
| 12 | Minor: second scorer risk | §6.2: the estimates feed only the selector and the start |

No blocker is left. A second round was not run (hard stop); the owner questions do not depend on it.

---

## 17. Owner questions (each with a default)

1. **No "Expression" sheet.** Your rule today ("no new place to choose skills") conflicts with SPEC-VARIATIONS Q1, the free-practice sheet. Focus on Touch goes through By topic's Touch sub-areas. **Default: withdraw the sheet.**
2. **Combination capacity as level evidence?** For example, Touch Level 6 would also need one clean take with 2 axes at once. **Default: measure in the background only (shown nowhere) until the 2027-01-08 review, then decide with data.**
3. **The count follows the weakest area in the take.** Touch Level 2 + Time Level 5: a take with a Touch axis holds 1 axis, and a Time-only take may hold 3. **Default: yes.**
4. **A new combination starts at about 35–75 % of the plain tempo, from the learner's own data** (one added axis: about 60 %; your example with two axes: ♩120 → ♩56). It climbs fast back toward its expected tempo, never goes above the plain tempo, and opens the next axis once clean at that tempo in 2 sessions. **Default: yes.**
