# SPEC — Combination load: how many axes a take may stack, set by the learner's own area levels, with tempo as the central axis (v1.1, 2026-12-14)

Doc status: draft — v1.1 for owner review (v1.1 adds §18, the one piano compatibility matrix of 25 sub-areas and 15 axes with its conflicts and code differences, data in docs/piano-depth/matrix.json, and §19, the depth sections' amendments): the combination-load model of the one variation engine (per-axis load from the level of the sub-area the axis credits, a learned interaction cost, material difficulty as its own load), the count cap from the research ceiling table, a per-combination tempo record (start, climb, ceiling, mastered), the tempo ratio as the learned load signal, a two-sided tempo challenge with slow tempo as a Time axis (floors ♩60 → ♩40, under the 1.8 s synchronisation limit), focus through By topic only, migration off item-tier stacking; docs only, 4 owner questions open (2026-12-14)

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

---

## 18. The piano compatibility matrix (v1.1, 2026-12-14)

**What it is.** Every piano sub-area (25) and every variation axis (15) against every other: 780 cells, one reconciled value each. The six depth sections each carry a pairwise table:
- `piano-depth/A-technique-harmony.md` §8 (A);
- `piano-depth/B-touch.md` §B5 (B);
- `SPEC-TIME-DEPTH.md` §4 (T);
- `piano-depth/D-comping-solo-improv.md` §D6 (D);
- `piano-depth/E-ear-reading-repertoire.md` §9 (E);
- `SPEC-PEDAL.md` §6.3–6.4 (P).

This section is the spec of record for the pairs. The section tables keep the reasoning. The same data is in `docs/piano-depth/matrix.json`, in a shape a builder loads into `src/engine/drills/load.ts` (§8, not built yet).

### 18.1 How to read it

**Rows and columns.**
- **Axes (15):** `loud`, `loud-shape`, `accent`, `artic`, `artic-shape`, `balance·ax`, `pedal·ax`, `swing`, `click`, `place`, `slow`, `hand-split`, `licks`, `constraints` (the improvisation rule cards, VS §9–§10; inside the group `conFits` decides), `reg-rhy-col` (register, rhythm, colour: VAR §3.3's "other axes").
- **Sub-areas (25):** scales, arpeggios, fingers, hands; build, connect; dynamics, articulation, balance, pedal; pulse, subdivision, oddmeter; comping; lefthand, melodychords; lines, vocabulary; melodic, harmonic, transpose, sing; reading; pieces, memory.
- `·ax` marks the axis where an axis and a sub-area share a name.

**Symbols.**
- **✓** combines in one take.
- **✗** never (the reason is in §18.6 and the JSON).
- **△n** from Level n: the later of the row's floor and the value's opening (VAR §2.10, VL §2: the learner's level in the credited sub-area).
- **◇** only on the named material or values; **◇n** the same, from Level n.
- **m / mn** one item, and the other side is its material: it credits one side only (the JSON's `credit`), never both (LBC §2.1, §4.9).
- **l** link: no shared take. It is a content or drill link, with one STEP_SUB row each.
- **p** prerequisite: needed before, never in the same record.
- **●** the axis is the sub-area's own.
- **~** a Touch sub-area: read the cells of its own axes.
- **b / bn** built into the item as written marks or its own timing; credits the row only.
- **v / vn** a piece variant on a learned piece only; credits Touch or Time (LBC §6, owner).
- **⊕** one take credits both by design (or the named one).
- **—** not applicable.
- **\*** the sections disagreed (§18.5).

**Load.** Every ✓, △ and ◇ cell costs VL §3.2's prior by the gap: c = 0.29 / 0.20 / 0.13 / 0.08 for g = 0 / 1 / 2 / ≥ 3 or a mastered value, plus c_int = 0.16 per extra axis. These are **guesses**, learned per learner (§6). No pair has a measured cost. The JSON writes `"prior"` for these cells, and a number or a rule only where one is known:
- comp-and-solo 0.18 (L6) / 0.13 (L7);
- quick study 0.06 / 0.14 / 0.18 / 0.21 (L1 / L3 / L4 / L5);
- unseen chart 0.12 to 0.32 (L2 to L8).

These are the app's own design ratios (D §D6.3), named priors in `namedPriors`, compared in shadow against the learned ρ̂. Further rules:
- `slow` takes c_slow by the gap prior and fixes the tempo (§9.2). A slow record never folds into a fast one (§9.5).
- A start level that comes with a shape is one axis (one c_a).
- ✗, m, l, p, b and — cells carry no load.
- Cells flagged `watch` are where the sims look for a learned γ above the prior: `pedal` × `loud-shape`, `loud-shape` × `balance`, `loud-shape` × `artic-shape`, `artic` × `balance`, cross-accents × `swing`, and `balance` × hands (sim H4).

**Rules the grid does not repeat.** Every ✓ stays subject to:
- K by the weakest area (§4.1), the budget B (§4.2) and the one-new rule (§4.3);
- VAR's value-level rules (cresc never from f, and so on) and material rules (VAR §7, B §B1.1a span table).

`hand-split` counts toward K and B, never toward k_req (A §6.3; `countsInKreq: false` in the JSON).

**Owner rules that decided cells.**
- Time feel (`place`) is a general variation axis, not an improvisation feature (owner 2026-12-14, superseding VS Q4's "improvisation only until the 2027-01-08 review"). It opens from L4 by the learner's Time · pulse level on every material the matrix allows (matrix v1.2: scales, arpeggios, fingers, build, connect, comping, left hand, melody with chords △4; hands items stay ✗). Measured against the learner's own on-beat baseline (VS §10.2, one shared implementation), window ±30 ms around the target offset (approved).
- Piece variants credit Touch or Time only (LBC, owner 2026-12-14). So no variant credits a group D sub-area.
- Fingering is never graded (E X6).

**The swing floor.** ♩60: the owner decided this on 2026-12-14 (LBC Q4; SPEC-PIANO-DEPTH Q21).

### 18.2 Axes × axes

| | loud | loud-shape | accent | artic | artic-shape | balance·ax | pedal·ax | swing | click | place | slow | hand-split | licks | constraints | reg-rhy-col |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| **loud** | — | ◇ | ✓ | ✓ | ✓ | ✗ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ◇2 | ✓ |
| **loud-shape** | ◇ | — | ✓ | ✓ | △7* | △5 | ✓ | ✓ | ✓ | ✓ | ◇ | ✓ | ◇ | ◇3 | ✓ |
| **accent** | ✓ | ✓ | — | ✓ | ✓ | ✗ | ◇ | ◇ | ✓ | ✗ | ✓ | ◇ | ◇* | ◇4 | ◇ |
| **artic** | ✓ | ✓ | ✓ | — | ✗ | ✓ | ◇ | ✓ | ✓ | ✓ | ✓ | ◇ | ◇4* | ✗ | ✓ |
| **artic-shape** | ✓ | △7* | ✓ | ✗ | — | △6* | ◇6 | △6 | ✓ | ✓ | △6 | △6 | ✗ | ✗ | ◇ |
| **balance·ax** | ✗ | △5 | ✗ | ✓ | △6* | — | ✓ | ✓ | ✓ | ✗ | ✓ | ✗ | ✗ | ✗* | ✓ |
| **pedal·ax** | ✓ | ✓ | ◇ | ◇ | ◇6 | ✓ | — | ✗ | ◇ | ✗ | ✓ | ✗ | ✗ | ✗ | ✓ |
| **swing** | ✓ | ✓ | ◇ | ✓ | △6 | ✓ | ✗ | — | ✓ | ✓ | ◇* | ◇ | ◇ | ✓ | ◇ |
| **click** | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ◇ | ✓ | — | ✗ | ◇ | ✓ | ✓ | ◇ | ✓ |
| **place** | ✓ | ✓ | ✗ | ✓ | ✓ | ✗ | ✗ | ✓ | ✗ | — | ✗ | ✗ | ✗ | ✗ | ✗ |
| **slow** | ✓ | ◇ | ✓ | ✓ | △6 | ✓ | ✓ | ◇* | ◇ | ✗ | — | ✓ | ✗* | ✗* | ✓ |
| **hand-split** | ✓ | ✓ | ◇ | ◇ | △6 | ✗ | ✗ | ◇ | ✓ | ✗ | ✓ | — | ✗ | ✗ | ◇ |
| **licks** | ✓ | ◇ | ◇* | ◇4* | ✗ | ✗ | ✗ | ◇ | ✓ | ✗ | ✗* | ✗ | — | △2 | ◇ |
| **constraints** | ◇2 | ◇3 | ◇4 | ✗ | ✗ | ✗* | ✗ | ✓ | ◇ | ✗ | ✗* | ✗ | △2 | — | ◇ |
| **reg-rhy-col** | ✓ | ✓ | ◇ | ✓ | ◇ | ✓ | ✓ | ◇ | ✓ | ✗ | ✓ | ◇ | ◇ | ◇ | — |

### 18.3 Sub-areas × axes

| | loud | loud-shape | accent | artic | artic-shape | balance·ax | pedal·ax | swing | click | place | slow | hand-split | licks | constraints | reg-rhy-col |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| **scales** | △0 | △1 | △0 | △0 | △5 | △1 | ✗ | ◇1* | ✓ | △4 | ✓ | ✗ | ◇ | l | ✓ |
| **arpeggios** | △0 | △1 | △1* | △4 | △5 | △3 | △4 | ◇ | ✓ | △4 | ✓ | △8 | ✗ | l | ✓ |
| **fingers** | △0 | △1 | ◇0 | ◇0 | ◇5* | △1 | ✗ | ◇ | ✓ | △4 | ✓ | ✗ | ✗ | l | ✓ |
| **hands** | ◇ | △5* | ◇ | ◇ | ✗* | △1 | ◇4 | ◇ | ◇* | ✗ | ✓ | ✗ | ✗ | l | ✓ |
| **build** | ◇* | ◇* | ✗* | ◇* | ✗* | ◇3 | ◇4 | ✗ | ✓ | △4 | ✓ | △3 | ✗ | l | ◇ |
| **connect** | ✓ | △2* | ◇ | ◇ | ✗* | △3 | △4 | ◇ | ✓ | △4 | ✓ | △3 | △4 | l | ◇ |
| **dynamics** | ● | ● | ● | ~ | ~ | ~ | ~ | ~ | ~ | ~ | ~ | ~ | ~ | ~ | ~ |
| **articulation** | ~ | ~ | ~ | ● | ● | ~ | ~ | ~ | ~ | ~ | ~ | ~ | ~ | ~ | ~ |
| **balance** | ~ | ~ | ~ | ~ | ~ | ● | ~ | ~ | ~ | ~ | ~ | ~ | ~ | ~ | ~ |
| **pedal** | ~ | ~ | ~ | ~ | ~ | ~ | ● | ~ | ~ | ~ | ~ | ~ | ~ | ~ | ~ |
| **pulse** | ◇ | ◇ | ✗ | ✓ | △6 | ✗ | ✗ | ✗ | ● | ● | ● | — | ✗ | ✗ | ✗ |
| **subdivision** | ✓ | ✓ | ✗* | ✓ | ✗* | ◇* | ✗ | ● | ◇ | ✗ | △4 | — | ✗ | ✗ | ✗ |
| **oddmeter** | ✓ | ✓ | ✗* | ✓ | ✗* | △6 | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | △8 | ✗ |
| **comping** | ✓ | △4* | ✗ | △4* | ✗ | △3 | △4 | ◇ | ✓ | △4 | △3* | △7* | △6 | △6 | ✓ |
| **lefthand** | ✓ | △2* | △2* | ◇ | ✗* | ◇ | △4 | ◇* | ✓ | △4 | △3 | ✗ | — | ◇ | ✓ |
| **melodychords** | ✓ | △2* | ✗ | △4 | ✗* | △2* | △4 | ◇ | ✓ | △4 | ✓ | ✗ | ◇ | l | ✓ |
| **lines** | △2 | △3 | △4 | ✗ | ✗ | ✗* | ✗ | ✓ | △3* | △4 | ✗* | ✗ | △2 | ● | ◇ |
| **vocabulary** | ✓ | ◇ | ◇* | ◇ | ✗ | ✗ | ✗ | ◇ | ✓ | ✗ | ✗* | ✗ | ● | △2 | ◇ |
| **melodic** | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | b4 | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ |
| **harmonic** | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ |
| **transpose** | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | b5 | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ |
| **sing** | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | b4 | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ |
| **reading** | b4 | b4 | b4 | b3* | ✗ | b8+ | b6 | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ |
| **pieces** | v | v1 | v0 | v | ✗ | v1 | v4 | v1* | v | v4* | v | ✗ | ✗ | ✗ | ✗ |
| **memory** | b4 | b4 | b4 | b4 | ✗ | b6 | b4 | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ |

### 18.4 Sub-areas × sub-areas

| | scales | arpeggios | fingers | hands | build | connect | dynamics | articulation | balance | pedal | pulse | subdivision | oddmeter | comping | lefthand | melodychords | lines | vocabulary | melodic | harmonic | transpose | sing | reading | pieces | memory |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| **scales** | — | ✗ | l | l | l | ✗ | ~ | ~ | ~ | ~ | m* | m3* | m6* | ✗ | ✗ | ✗ | m | m | m0 | ✗ | m0 | m0 | m | l | ✗ |
| **arpeggios** | ✗ | — | ✗ | ✗ | l | ✗ | ~ | ~ | ~ | ~ | m* | m* | ✗* | ✗ | m* | ✗ | m3 | m4* | m2 | ✗ | m3 | m2 | m3 | l | ✗ |
| **fingers** | l | ✗ | — | l | ✗ | ✗ | ~ | ~ | ~ | ~ | m* | m* | ✗ | ✗ | ✗ | m* | ✗* | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | l* | ✗ |
| **hands** | l | ✗ | l | — | ✗ | ✗ | ~ | ~ | ~ | ~ | m4* | ✗ | ✗ | ✗* | l* | l* | m | m4* | m8 | b3 | b3 | ✗ | b2 | l | ✗ |
| **build** | l | l | ✗ | ✗ | — | l | ~ | ~ | ~ | ~ | m* | ✗ | m6* | p | p | p | m4 | ✗ | m4 | m3 | m3 | m4 | m3* | ✗ | ✗ |
| **connect** | ✗ | ✗ | ✗ | ✗ | l | — | ~ | ~ | ~ | ~ | m* | ✗* | m6* | m | m | l* | m | m4 | ✗ | m3 | m4 | m5 | m5 | ✗ | ✗ |
| **dynamics** | ~ | ~ | ~ | ~ | ~ | ~ | — | ~ | ~ | ~ | ~ | ~ | ~ | ~ | ~ | ~ | ~ | ~ | ~ | ~ | ~ | ~ | ~ | ~ | ~ |
| **articulation** | ~ | ~ | ~ | ~ | ~ | ~ | ~ | — | ~ | ~ | ~ | ~ | ~ | ~ | ~ | ~ | ~ | ~ | ~ | ~ | ~ | ~ | ~ | ~ | ~ |
| **balance** | ~ | ~ | ~ | ~ | ~ | ~ | ~ | ~ | — | ~ | ~ | ~ | ~ | ~ | ~ | ~ | ~ | ~ | ~ | ~ | ~ | ~ | ~ | ~ | ~ |
| **pedal** | ~ | ~ | ~ | ~ | ~ | ~ | ~ | ~ | ~ | — | ~ | ~ | ~ | ~ | ~ | ~ | ~ | ~ | ~ | ~ | ~ | ~ | ~ | ~ | ~ |
| **pulse** | m* | m* | m* | m4* | m* | m* | ~ | ~ | ~ | ~ | — | ⊕ | ✗ | m | m | m | m | m | b* | b* | b* | b* | b | v | b |
| **subdivision** | m3* | m* | m* | ✗ | ✗ | ✗* | ~ | ~ | ~ | ~ | ⊕ | — | ✗ | m | m | m | ✗* | m | b | ✗ | b | b | b2 | v | b |
| **oddmeter** | m6* | ✗* | ✗ | ✗ | m6* | m6* | ~ | ~ | ~ | ~ | ✗ | ✗ | — | m6* | ✗* | ✗* | △8 | ✗ | ✗ | ✗ | ✗ | ✗ | b6 | ✗ | b |
| **comping** | ✗ | ✗ | ✗ | ✗* | p | m | ~ | ~ | ~ | ~ | m | m | m6* | — | ✗ | ✗ | △6 | △6 | ✗ | m5 | m6 | m5 | △5* | ✗* | ✗ |
| **lefthand** | ✗ | m* | ✗ | l* | p | m | ~ | ~ | ~ | ~ | m | m | ✗* | ✗ | — | ⊕ | ⊕ | ⊕ | ✗ | m6 | ✗ | m6 | △5* | l* | ✗ |
| **melodychords** | ✗ | ✗ | m* | l* | p | l* | ~ | ~ | ~ | ~ | m | m | ✗* | ✗ | ⊕ | — | ⊕ | ◇ | ✗ | m7 | ✗ | ✗ | △5* | l* | ✗ |
| **lines** | m | m3 | ✗* | m | m4 | m | ~ | ~ | ~ | ~ | m | ✗* | △8 | △6 | ⊕ | ⊕ | — | △2 | m4 | ✗ | m5 | m4 | △1* | ✗* | ✗ |
| **vocabulary** | m | m4* | ✗ | m4* | ✗ | m4 | ~ | ~ | ~ | ~ | m | m | ✗ | △6 | ⊕ | ◇ | △2 | — | m6 | ✗ | m7 | m6 | ✗ | ✗ | ✗ |
| **melodic** | m0 | m2 | ✗ | m8 | m4 | ✗ | ~ | ~ | ~ | ~ | b* | b | ✗ | ✗ | ✗ | ✗ | m4 | m6 | — | m8 | ⊕ | ⊕ | ✗ | ✗ | ✗ |
| **harmonic** | ✗ | ✗ | ✗ | b3 | m3 | m3 | ~ | ~ | ~ | ~ | b* | ✗ | ✗ | m5 | m6 | m7 | ✗ | ✗ | m8 | — | ⊕ | △3 | ✗ | ✗ | ✗ |
| **transpose** | m0 | m3 | ✗ | b3 | m3 | m4 | ~ | ~ | ~ | ~ | b* | b | ✗ | m6 | ✗ | ✗ | m5 | m7 | ⊕ | ⊕ | — | △1 | ✗ | ✗ | ✗ |
| **sing** | m0 | m2 | ✗ | ✗ | m4 | m5 | ~ | ~ | ~ | ~ | b* | b | ✗ | m5 | m6 | ✗ | m4 | m6 | ⊕ | △3 | △1 | — | ✗ | ✗ | ✗ |
| **reading** | m | m3 | ✗ | b2 | m3* | m5 | ~ | ~ | ~ | ~ | b | b2 | b6 | △5* | △5* | △5* | △1* | ✗ | ✗ | ✗ | ✗ | ✗ | — | ⊕ | ✗ |
| **pieces** | l | l | l* | l | ✗ | ✗ | ~ | ~ | ~ | ~ | v | v | ✗ | ✗* | l* | l* | ✗* | ✗ | ✗ | ✗ | ✗ | ✗ | ⊕ | — | ⊕ |
| **memory** | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ~ | ~ | ~ | ~ | b | b | b | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ⊕ | — |

### 18.5 Cross-section conflicts

94 pairs where the sections (or a section and VAR / the owner's rules) disagree: **61 substantive** (the reconciled value differs from one source) and 33 wording only (the same credit rule said two ways, or one level of precision). The stricter value is taken [I] unless an owner rule decides. Each is marked `*` in the grids.

| # | Pair | Sources say | Reconciled | Kind |
|---|---|---|---|---|
| 1 | loud-shape × artic-shape | VAR§3.3: >=T6; A§8.1: △L6; B§B5.1: △L7 | △L7 | substantive |
| 2 | accent × licks | VAR§3.3: never with beat-position values; B§B5.3: ✓; D§D6.2: △ offbeats L3 [I] | non-beat values only | substantive |
| 3 | artic × licks | B§B5.3: ✓; D§D6.2: legato ✓, staccato △L4 | staccato from L4 | substantive |
| 4 | artic-shape × balance·ax | VAR§3.3: ✓; B§B5.1: △L6 | △L6 | substantive |
| 5 | balance·ax × constraints | B§B5.3: ✗; D§D6.2: △ rh-over on comp-and-solo 6e / 7f [I, not built] | ✗ | substantive |
| 6 | swing × slow | T§4.2: graded >= ♩60 (LBC §6.3); VAR§2.8: never under ♩90 | >= ♩60 (owner decision, LBC Q4; was: the stricter VAR floor holds until the owner decides) | substantive |
| 7 | slow × licks | T§4.4: ✗ v1; D§D6.2: vocabulary × slow ✓ from L3 | ✗ v1 | substantive |
| 8 | slow × constraints | T§4.5: ✗ v1; D§D6.2: lines × slow ✓ ballad stages 6f / 8c; S(L) as practice | ✗ v1 (the ballad stages keep their own stage tempo; that is not the slow axis) | substantive |
| 9 | scales × place | A§8.2: △L4; T§4.4: ✓ MIDI; VS (owner): improvisation only until 2027-01-08 | △L4 (owner 2026-12-14: a general axis now) | substantive |
| 10 | arpeggios × place | A§8.2: △L4; T§4.4: ✓ MIDI; VS (owner): improvisation only until 2027-01-08 | △L4 (owner 2026-12-14: a general axis now) | substantive |
| 11 | fingers × place | A§8.2: △L4; T§4.4: ✓ MIDI; VS (owner): improvisation only until 2027-01-08 | △L4 (owner 2026-12-14: a general axis now) | substantive |
| 12 | build × place | A§8.2: △L4; T§4.4: ✓ MIDI; VS (owner): improvisation only until 2027-01-08 | △L4 (owner 2026-12-14: a general axis now) | substantive |
| 13 | connect × place | A§8.2: △L4; T§4.4: ✓ MIDI; VS (owner): improvisation only until 2027-01-08 | △L4 (owner 2026-12-14: a general axis now) | substantive |
| 14 | scales × swing | A§8.2: ♩90–260; T§4.4: ♩60–260 (LBC §6.3 [I]) | ♩60–260 (owner, LBC Q4) | substantive |
| 15 | arpeggios × accent | A§8.1: ✓ as scales (L0); B§B5.3: ✓ L1 | △L1 | substantive |
| 16 | fingers × artic-shape | A§8.1: △L5; B§B5.3: ✗ five-finger; Hanon △L5 | Hanon only, L5 | substantive |
| 17 | hands × loud-shape | A§8.1: △L5 (shape per hand); B§B5.3: ✓ | △L5 | substantive |
| 18 | hands × artic-shape | A§8.1: △L6 [I]; B§B5.3: ✗ [I] | ✗ | substantive |
| 19 | hands × click | A§8.2: △ steady 4/4 only; T§4.4: ✓ | ◇ steady 4/4 only | wording |
| 20 | build × loud | A§8.1: ✓; B§B5.3: ✗ as an R3 partner (build is recall); practice ✓ | practice only, credits Touch | substantive |
| 21 | build × loud-shape | A§8.1: ✓ (>= 6 chords); B§B5.3: ✗ as an R3 partner (build is recall); practice ✓ | practice only, credits Touch | substantive |
| 22 | build × accent | A§8.1: turn-top / -bottom; B§B5.3: ✗ | ✗ | substantive |
| 23 | build × artic | A§8.1: ✓ staccato chords; B§B5.3: ✗ | practice only, credits Touch | substantive |
| 24 | build × artic-shape | A§8.1: △L5; B§B5.3: ✗ | ✗ | substantive |
| 25 | connect × loud-shape | A§8.1: ✓ (a cadence swell); B§B5.3: ✓ L2 | △L2 | wording |
| 26 | connect × artic-shape | A§8.1: △L5; B§B5.3: ✗ [I] | ✗ | substantive |
| 27 | subdivision × accent | B§B5.2: ✗ beat-position; group-first ✓; T§4.3: ✗ | ✗ | substantive |
| 28 | subdivision × artic-shape | B§B5.2: ✗ [I]; T§4.3: △T6 | ✗ | substantive |
| 29 | subdivision × balance·ax | B§B5.2: ✓; T§4.3: △ S4.1 / S6.3 only | ◇ S4.1 / S6.3 only | wording |
| 30 | oddmeter × accent | B§B5.2: △L6 group-first only; T§4.3: ✗ (the grouping is the content) | ✗ | substantive |
| 31 | oddmeter × artic-shape | B§B5.2: ✗ [I]; T§4.3: △T6 | ✗ | substantive |
| 32 | comping × loud-shape | D§D6.2: ✓ >= 6 attacks; B§B5.3: △L4 [I] | △L4 | substantive |
| 33 | comping × artic | D§D6.2: △L4; B§B5.3: ✓ [I] | △L4 | substantive |
| 34 | comping × place | D§D6.2: ✗ v1; T§4.4: ✓ (the pocket) | △L4 (owner 2026-12-14: a general axis now) | substantive |
| 35 | comping × slow | D§D6.2: △L3; T§4.4: ✓ ballad comping | △L3 | wording |
| 36 | comping × hand-split | A§8.3: △L3 on comping chord items; D§D6.2: △L7 two-hand voicings | △L7 | substantive |
| 37 | lefthand × loud-shape | D§D6.2: ✓; B§B5.3: ✓ L2 | △L2 | wording |
| 38 | lefthand × accent | D§D6.2: beat-1 L0, every-2 L1, group-first L2; B§B5.3: △L2 metric values [I] | △L2 | substantive |
| 39 | lefthand × artic-shape | D§D6.2: △L5 broken >= 16 notes; B§B5.3: ✗ [I] | ✗ | substantive |
| 40 | lefthand × swing | D§D6.2: boogie 8ths only; T§4.4: ✓ stride / walking 8ths | boogie 8ths only | substantive |
| 41 | lefthand × place | D§D6.2: ✗ v1; T§4.4: ✓ | △L4 (owner 2026-12-14: a general axis now) | substantive |
| 42 | melodychords × loud-shape | D§D6.2: ✓; arch △L4; B§B5.3: ✓ L2 | △L2; arch L4 | wording |
| 43 | melodychords × artic-shape | D§D6.2: △L5 melody line; B§B5.3: ✗ [I] | ✗ | substantive |
| 44 | melodychords × balance·ax | D§D6.2: rh-over L1, lh-over L3; B§B5.3: rh-over L2 | rh-over L2, lh-over L3 | substantive |
| 45 | melodychords × place | D§D6.2: ✗ v1; T§4.4: △ melody notes only [I] | △L4 (owner 2026-12-14: a general axis now) | substantive |
| 46 | lines × balance·ax | B§B5.3: ✗; D§D6.2: △ rh-over comp-and-solo [I] | ✗ | substantive |
| 47 | lines × click | D§D6.2: ✓ from L3; T§4.4: ✓ | △L3 | wording |
| 48 | lines × slow | D§D6.2: ✓ ballad stages; S(L) as practice; T§4.4: ✗ v1 | ✗ v1 | substantive |
| 49 | vocabulary × accent | B§B5.3: ✓; D§D6.2: △ offbeats L3 [I]; VAR§3.3: licks never with beat-position values | non-beat values only | substantive |
| 50 | vocabulary × slow | D§D6.2: ✓ from L3; T§4.4: ✗ v1 | ✗ v1 | substantive |
| 51 | reading × artic | SRL Q9 (approved): L3; LBC R5 (approved): L4; E§9.2: △L3 | △L3 (E Q1 default keeps both approved rules) (not between two sections: between two approved specs; E Q1) | wording |
| 52 | pieces × swing | E§9.2: △L1 v, >= ♩60; T§4.4: V-swing on swing tunes (LBC §6.3, ♩60); VAR§2.8: ♩90 | >= ♩60 (owner, LBC Q4) | substantive |
| 53 | scales × pulse | A§8.2: ✗ one take (Pulse items are their own material); T§4.4: ✓ Pulse steps on this material | mat → Pulse only (both keep one credit per take) | wording |
| 54 | arpeggios × pulse | A§8.2: ✗ one take (Pulse items are their own material); T§4.4: ✓ Pulse steps on this material | mat → Pulse only (both keep one credit per take) | wording |
| 55 | fingers × pulse | A§8.2: ✗ one take (Pulse items are their own material); T§4.4: ✓ Pulse steps on this material | mat → Pulse only (both keep one credit per take) | wording |
| 56 | build × pulse | A§8.2: ✗ one take (Pulse items are their own material); T§4.4: ✓ Pulse steps on this material | mat → Pulse only (both keep one credit per take) | wording |
| 57 | connect × pulse | A§8.2: ✗ one take (Pulse items are their own material); T§4.4: ✓ Pulse steps on this material | mat → Pulse only (both keep one credit per take) | wording |
| 58 | hands × pulse | A§8.2: ✗ one take; T§4.4: △4 steady HT | mat L4 → Pulse only | wording |
| 59 | scales × subdivision | A§8.2: △L3 scales-11 credits Scales; T§4.4: ✓ cells on scales credit Subdivision | one STEP_SUB row each (credit direction) | substantive |
| 60 | arpeggios × subdivision | A§8.2: ✗; T§4.4: ✓ | mat → Subdivision only | wording |
| 61 | fingers × subdivision | A§8.2: ✗; T§4.4: ✓ | mat → Subdivision only | wording |
| 62 | connect × subdivision | A§8.2: △ comping-rhythm forms; T§4.4: ✗ | ✗ | substantive |
| 63 | scales × oddmeter | A§8.2: ✗ (meter is content); T§4.4: ✓ O6.1, O8.1 | mat L6 → Odd meters only | wording |
| 64 | arpeggios × oddmeter | A§8.2: ✗ (meter is content); T§4.4: △ [I] | ✗ | substantive |
| 65 | build × oddmeter | A§8.2: ✗ (meter is content); T§4.4: ✓ shells | mat L6 → Odd meters only | wording |
| 66 | connect × oddmeter | A§8.2: ✗ (meter is content); T§4.4: ✓ | mat L6 → Odd meters only | wording |
| 67 | hands × comping | A§8.3: △L5 (credits Comping or Lines); D§D6.2: ✗ (hand-split from L7 only) | ✗ for Hands credit | wording |
| 68 | arpeggios × lefthand | A§8.3: ✗; D§D6.2: material (credits Left hand) | mat → Left hand | wording |
| 69 | hands × lefthand | A§8.3: LH patterns under a RH credit Hands; D§D6.2: hand independence counted in Left hand (material from L1) | one row each; never both (credit direction) | substantive |
| 70 | fingers × melodychords | A§8.3: ✗; D§D6.2: material | mat → Melody with chords | wording |
| 71 | hands × melodychords | A§8.3: △L4 k-indep-4 credits Hands; D§D6.2: material, credits Melody with chords | one row each (credit direction) | substantive |
| 72 | connect × melodychords | A§8.3: k-vl-8 credits Connect; D§D6.2: material, counted in Melody with chords | one row each (credit direction) | substantive |
| 73 | fingers × lines | A§8.3: link (interval-set steps on five-finger pools); D§D6.2: ✗ | ✗ | wording |
| 74 | arpeggios × vocabulary | A§8.3: ✗; D§D6.2: material L4 | mat → Vocabulary | wording |
| 75 | hands × vocabulary | A§8.3: ✗; D§D6.2: △L4 LH shells under a lick | mat L4 → Vocabulary | wording |
| 76 | build × reading | A§8.3: link: chord-symbol reading k-first-10 L1; E§9.3: △L3 m | △L3 (the reading credit) | substantive |
| 77 | fingers × pieces | A§8.3: link; E§9.3: ✗ X6 | link, no credit | wording |
| 78 | lines × subdivision | D§D6.2: ✗ until a VS entry; T§4.4: ✓ swing | ✗ as a sub-area demand; the swing axis stays ✓ | wording |
| 79 | comping × oddmeter | D§D6.2: △L6, ✗ today (gap); T§4.4: ✓ (k-odd) | mat L6 → Odd meters only | substantive |
| 80 | lefthand × oddmeter | D§D6.2: △L6, gap; T§4.4: ✗ | ✗ until content exists | wording |
| 81 | melodychords × oddmeter | D§D6.2: △L6, gap; T§4.4: ✗ | ✗ until content exists | wording |
| 82 | melodic × pulse | E§9.2: ✓b; T§4.4: ✗ (no Time demand) | b: credits the by-ear sub-area only | wording |
| 83 | harmonic × pulse | E§9.2: ✓b; T§4.4: ✗ (no Time demand) | b: credits the by-ear sub-area only | wording |
| 84 | transpose × pulse | E§9.2: ✓b; T§4.4: ✗ (no Time demand) | b: credits the by-ear sub-area only | wording |
| 85 | sing × pulse | E§9.2: ✓b; T§4.4: ✗ (no Time demand) | b: credits the by-ear sub-area only | wording |
| 86 | comping × reading | D§D6.2: △L5, credits comping (never Reading); E§9.3: △L5 m, credits Reading | one row each; never both (credit direction) | substantive |
| 87 | lefthand × reading | D§D6.2: △L5, credits lefthand (never Reading); E§9.3: △L5 m, credits Reading | one row each; never both (credit direction) | substantive |
| 88 | melodychords × reading | D§D6.2: △L5, credits melodychords (never Reading); E§9.3: △L5 m, credits Reading | one row each; never both (credit direction) | substantive |
| 89 | lines × reading | D§D6.2: △L1–L5 quick study, credits Lines; E§9.3: ✗ X7 | △L1, Lines credit only (credit direction) | substantive |
| 90 | comping × pieces | D§D6.2: △ comping chorus via Perform the standard; E§9.3: ✗ X7 | ✗ | substantive |
| 91 | lefthand × pieces | D§D6.2: ✓ PD pieces carry the LH; V-LH variant; E§9.3: ✗ X7 (link only); LBC line 18 (owner): variants credit Touch or Time only | link, no credit; V-LH not offered | substantive |
| 92 | melodychords × pieces | D§D6.2: ✓ PD heads via piece coach; E§9.3: ✗ X7 | link; Repertoire credit only | substantive |
| 93 | lines × pieces | D§D6.2: △L5 a standard's solo chorus; E§9.3: ✗ X7 | ✗ | substantive |
| 94 | pieces × place | E§9.2, T§4.4: ✗ X10 / X11; owner 2026-12-14: ahead / behind the beat on pieces in a feel | △L4, a piece variant only (V-behind), on a piece played in a feel; credits Time · pulse (matrix v1.3) | substantive |

### 18.6 Conditions per cell (◇, △, m, b, v, ⊕, l, p and ✗ reasons)

One line per row; the JSON carries the same text in `only` / `why`, plus `rule` where a code predicate exists (`eighthPairs`, `thinnable`, `changes>=4`, `improv:dyn`).

- **loud** — **loud-shape** ◇: one axis: a start level that comes with a shape · **balance·ax** ✗: levelOf pools both hands (touch.ts:379); a level fails one hand's band · **constraints** ◇2: on improvisation the loud value is the constraint dyn-p / dyn-f (MIDI + velocity calibration); one per slot (conFits)
- **loud-shape** — **accent** ✓: shape fit skips accents; cross-accents from L7 · **artic-shape** △7: two gradients, >= 16 notes each way · **balance·ax** △5: a shape per hand, the balance held · **slow** ◇: >= 6 notes; span cap <= 2 bars at L0–4 at ♩40 (seconds cap) · **licks** ◇: over >= 6 notes · **constraints** ◇3: as the constraint dyn-cresc per phrase
- **accent** — **balance·ax** ✗: one emphasis slot · **pedal·ax** ◇: not with half (a half change under an accent clouds it) [I] · **swing** ◇: offbeats, beats-24 natural; every-3 / 332 / every-5 and cross-accents from L5 (two rhythmic layers) · **place** ✗: accents move onsets early; the placement mean is biased [I] · **hand-split** ◇: turn-top / turn-bottom only; beat-position values never · **licks** ◇: non-beat values only (group-first, turn-top / -bottom); never a beat-position value, offbeats included · **constraints** ◇4: only as the constraint dyn-accent-off; beat-position values never · **reg-rhy-col** ◇: register, rhythm, colour never with a beat-position value (beat-1, beats-13/24, beat-4, offbeats, cross-accents)
- **artic** — **artic-shape** ✗: one length slot · **balance·ax** ✓: split + rh-over is a classic texture · **pedal·ax** ◇: dry only (natural: dry makes length measurable); every pedal-down value ✗ (the pedal hides note-off) · **slow** ✓: sustain gaps credit Articulation only with artic active · **hand-split** ◇: legato / staccato; split never (both re-assign the hands) · **licks** ◇4: legato from the lick's opening; staccato from L4 · **constraints** ✗: v1: no improvisation constraint for length; ghost notes [U]
- **artic-shape** — **pedal·ax** ◇6: dry only, from L6; pedal-down ✗ · **licks** ✗: licks too short for a gradient (VAR §2.5 length) · **constraints** ✗: v1: no constraint · **reg-rhy-col** ◇: register, colour; never rhythm (irregular values make the length trend a rhythm artefact) [I]
- **balance·ax** — **place** ✗: as accent: the placement mean is biased · **hand-split** ✗: both re-assign the hands · **licks** ✗: a lick is one line in one hand · **constraints** ✗: VS leaves voicing out; the comp-and-solo rh-over form is not built [I]
- **pedal·ax** — **swing** ✗: no pedal on swung lines in v2 [I] · **click** ◇: harmonic × one / gap ✗ below L7 (two find-it-yourself demands) [I] · **place** ✗: placement reads onsets the pedal catch is graded against · **slow** ✓: fewer changes a second; ms windows make a slow change easier [I] · **hand-split** ✗: the bass hand defines the change · **licks** ✗: v1: improvisation material has no fixed changes to grade [I] · **constraints** ✗: v1 [I]; proposal: from L6 on ballad stages 6f / 8c against the chart's known changes (D §9) · **reg-rhy-col** ✓: material rules first: never on a line with no harmony change
- **swing** — **click** ✓: 24 is the natural pair · **place** ✓: only on-beat notes are read (VS §10.3) · **slow** ◇: graded swing only >= ♩60 (owner, LBC Q4; the matrix swing floor); slower ballad tempi are feel, not graded · **hand-split** ◇: comping-rhythm forms only (block chords have no 8th pairs) · **licks** ◇: never when the lick level carries its own feel · **constraints** ✓: on swing stages; heavy <= ♩120 · **reg-rhy-col** ◇: register, colour ✓ (feel + register stack in code); rhythm ✗ (both rewrite the 8th pairs) [I]
- **click** — **place** ✗: allowed only when the click is the baseline's click · **slow** ◇: one hard thing at a time; never one / gap at <= ♩40; <= 3 s between clicks · **constraints** ◇: time-feel only with the baseline's click; every other constraint ✓
- **place** — **slow** ✗: the baseline is taken at the session tempo · **hand-split** ✗: other axes never share a take with place · **licks** ✗: licks move beat positions · **constraints** ✗: place IS the time-feel constraint; every other rule ✗ with it (beat-position rule) · **reg-rhy-col** ✗: a dotted rhythm or another register moves the notes the placement mean reads
- **slow** — **licks** ✗: v1: the backing sets the tempo [I] · **constraints** ✗: v1: the backing sets the tempo [I]
- **hand-split** — **licks** ✗: licks are line material; splitChords returns null · **constraints** ✗: splitChords returns null on improvisation · **reg-rhy-col** ◇: colour ✓ on progressions; register and rhythm need single lines (no shared material)
- **licks** — **constraints** △2: use-lick cards from L2, duty-lick from L5 · **reg-rhy-col** ◇: register ✓; rhythm and colour ✗ (the lick fixes both) [I]
- **constraints** — **reg-rhy-col** ◇: in improvisation register and rhythm-on-one-note are constraints themselves: one per slot (conFits)
- **scales** — **loud-shape** △1: one way >= 6 notes; a hairpin over a whole scale HT from L7 (T7-T p.118) · **accent** △0: beat-1 at L0; cross-accents from L7 · **artic** △0: legato L0; staccato one hand L4 (T4-T); HT L6 (A6-T p.39) · **artic-shape** △5: one hand L5, HT L6 · **balance·ax** △1: HT only, rh-over / lh-over; never with loud · **pedal·ax** ✗: no harmony change (VAR §2.7) · **swing** ◇1: 8th-pair lines, ♩90–260 · **place** ✗: time feel is improvisation-only until the 2027-01-08 review (owner); then △L4 MIDI · **hand-split** ✗: no block chords · **licks** ◇: on the k-sharm shapes only; never with beat-position values · **constraints** l: note-pool = the scale; interval-set; sequence (credit Lines) · **reg-rhy-col** ✓: register on single lines; dotted rhythm on parallel single-line scales · **arpeggios** ✗: one take, one base; the DIAG redirect scale ↔ arpeggio exists · **fingers** l: fingers-7 Hanon 39–43 is filed under Scales · **hands** l: k-keyx-5 scale over an ostinato (credits Hands) · **build** l: k-sharm-3/4 broken 3rds (Scales) ↔ k-sharm-7/8 triads (Build) · **pulse** m: a Time item on this material: credits the Time sub-area only, never the material's pass (VAR §5.3) · **subdivision** m3: rhythm cells on scales credit Subdivision; scales-11 (rhythm variants) stays a Scales row; never both · **oddmeter** m6: O6.1, O8.1: odd-meter items on scale material credit Odd meters only · **comping** ✗: different material; they meet only by sharing a key in By key · **lines** m: the chord scale (RBI rotation tier, colour L4) and note-pool, counted in Lines · **vocabulary** m: 1-2-3-5 patterns, bebop scale; licks on k-sharm shapes · **melodic** m0: the material inside the by-ear item; credits melodic only · **harmonic** ✗: X5 · **transpose** m0: the material inside the by-ear item; credits transpose only · **sing** m0: the material inside the by-ear item; credits sing only · **reading** m: scale fragments in passages; no Technique credit (X4) · **pieces** l: figure tags → drills (REP §2.9); no credit from a piece run · **memory** ✗: X12 (fingers X6)
- **arpeggios** — **loud-shape** △1: broken chords >= 2 octaves; never a 1-octave arpeggio (4 notes); whole arpeggio HT from L7 · **accent** △1: cross-accents on triplet arpeggios from L4 · **artic** △4: staccato one hand L4, HT L6 · **artic-shape** △5: >= 9 notes a way (3 octaves) · **balance·ax** △3: HT only · **pedal·ax** △4: HT broken chords with >= 4 harmony changes; never a one-chord run · **swing** ◇: in 8ths, ♩90–260 · **place** ✗: time feel is improvisation-only until the 2027-01-08 review (owner); then △L4 MIDI · **hand-split** △8: the blocked form of arpeggios-13 only · **licks** ✗: no lick shapes on arpeggio items · **constraints** l: note-pool chord tones; the arpeggio texture constraint (credit Lines) · **reg-rhy-col** ✓: register on single lines · **build** l: arpeggiated 7ths (k-sharm-11/12, Build) vs arpeggios-7: one STEP_SUB row each, counted once · **pulse** m: a Time item on this material: credits the Time sub-area only, never the material's pass (VAR §5.3) · **subdivision** m: a Time item on this material: credits the Time sub-area only, never the material's pass (VAR §5.3) · **oddmeter** ✗: no transform; T marks it [I] · **comping** ✗: different material; they meet only by sharing a key in By key · **lefthand** m: Alberti and broken 10ths are arpeggio shapes, counted in Left hand · **lines** m3: the arpeggio constraint · **vocabulary** m4: broken 7ths in licks · **melodic** m2: the material inside the by-ear item; credits melodic only · **harmonic** ✗: X5 · **transpose** m3: the material inside the by-ear item; credits transpose only · **sing** m2: the material inside the by-ear item; credits sing only · **reading** m3: broken chords · **pieces** l: figure tags → drills (REP §2.9); no credit from a piece run · **memory** ✗: X12 (fingers X6)
- **fingers** — **loud-shape** △1: >= 6 notes · **accent** ◇0: group-first, every-2 / every-4 (Hanon groups); never on trills · **artic** ◇0: five-finger figures; never on trills · **artic-shape** ◇5: Hanon only (five-finger is < 9 notes a way) · **balance·ax** △1: HT forms only · **pedal·ax** ✗: finger legato is the skill · **swing** ◇: 8th figures only; never trills or 16ths · **place** ✗: time feel is improvisation-only until the 2027-01-08 review (owner); then △L4 MIDI · **hand-split** ✗: no block chords · **constraints** l: interval-set steps on five-finger pools at L0–1 (credit Lines) · **hands** l: k-indep splits between Fingers (one hand) and Hands (two) · **pulse** m: a Time item on this material: credits the Time sub-area only, never the material's pass (VAR §5.3) · **subdivision** m: a Time item on this material: credits the Time sub-area only, never the material's pass (VAR §5.3) · **comping** ✗: different material; they meet only by sharing a key in By key · **melodychords** m: finger legato in the top voice (locked hands, drop 2), counted once in Melody with chords · **lines** ✗: interval-set on five-finger pools is a Lines rule, not a Fingers credit · **vocabulary** ✗: fingering is not measured (X6); bebop fingering is advice only · **melodic** ✗: X6 · **harmonic** ✗: X6 · **transpose** ✗: X6 · **sing** ✗: X2 · **reading** ✗: X6 · **pieces** l: figure tags (five-finger, trills, repeated notes …) → drills; no credit: fingering is not graded (X6) · **memory** ✗: X12 (fingers X6)
- **hands** — **loud** ◇: one level for both hands; never on ind-dyn (its own per-hand levels); never with balance · **loud-shape** △5: a shape per hand with the balance held · **accent** ◇: on ostinato items; never on canon or polyrhythm (ind-poly) · **artic** ◇: on same-touch items; never on ind-touch / k-indep-6, -8, -11 (they set a touch per hand); split never · **artic-shape** ✗: no source for a length gradient on independence items [I] · **balance·ax** △1: rh-over natural; ind-dyn is balance's own step; T8-S different dynamics per hand = the L8 pair · **pedal·ax** ◇4: k-indep-4 only (melody over an ostinato with >= 4 changes) [I] · **swing** ◇: 8th ostinato items; never polyrhythm · **click** ◇: steady 4/4 items only; never polyrhythm or canon · **place** ✗: two rhythms: no single placement mean [I] · **slow** ✓: practice; slow cross-rhythm is harder [I] · **constraints** l: a lines stage over an LH pattern (credit Lines) · **pulse** m4: steady HT only, never cross-rhythm; a Time item on this material: credits the Time sub-area only, never the material's pass (VAR §5.3) · **subdivision** ✗: 3:2 / 4:3 is Subdivision content (k-rhythm-2); Hands owns the coordination stages; never both · **comping** ✗: the LH comps while the RH plays is a Comping or Lines take; it never credits Hands · **lefthand** l: one STEP_SUB row each: k-keyx-5, k-indep-4, k-indep-13 credit Hands; the LH-pattern items credit Left hand; no take credits both · **melodychords** l: k-indep-4 credits Hands; melody and chords in one hand credits Melody with chords; one row each · **lines** m: every stage has its LH part (W7) from L0 · **vocabulary** m4: LH shells under a lick · **melodic** m8: the material inside the by-ear item; credits melodic only · **harmonic** b3: the material inside the by-ear item; credits harmonic only · **transpose** b3: the material inside the by-ear item; credits transpose only · **sing** ✗: X2 · **reading** b2: hands together (A2-S) · **pieces** l: figure tags → drills (REP §2.9); no credit from a piece run · **memory** ✗: X12 (fingers X6)
- **build** — **loud** ◇: practice only: credits the Touch sub-area, never Build's k (build is recall, LBC §4.9) · **loud-shape** ◇: practice only: credits the Touch sub-area, never Build's k (build is recall, LBC §4.9); >= 6 chords · **accent** ✗: build is recall (LBC §4.9); turn-top / -bottom only as connect material · **artic** ◇: practice only: credits the Touch sub-area, never Build's k (build is recall, LBC §4.9); staccato chords · **artic-shape** ✗: build is recall; no length line on chord streams · **balance·ax** ◇3: top as practice; credits Touch, never Build's k (double count, LBC §4.9) · **pedal·ax** ◇4: >= 4 changes; credits Pedal only · **swing** ✗: block chords have no 8th pairs · **place** ✗: time feel is improvisation-only until the 2027-01-08 review (owner); then △L4 MIDI · **hand-split** △3: home of the axis (SPLIT_FROM_TIER 3); counts in K and B, never in k_req · **constraints** l: texture block, colour (credit Lines) · **reg-rhy-col** ◇: colour on progressions · **connect** l: a progression is built chords connected; Connect owns every step that moves between chords · **pulse** m: a Time item on this material: credits the Time sub-area only, never the material's pass (VAR §5.3) · **oddmeter** m6: k-odd shells credit Odd meters only · **comping** p: voicings are built before they are comped; counted once, in Comping · **lefthand** p: shells; k-sharm-62 (shells / rootless in the LH) credits Build · **melodychords** p: k-sharm-9 block triads with the melody on top credits Build · **lines** m4: block-triads L4, inversions L5, block-7ths L6, dyads · **melodic** m4: the material inside the by-ear item; credits melodic only · **harmonic** m3: the material inside the by-ear item; credits harmonic only · **transpose** m3: the material inside the by-ear item; credits transpose only · **sing** m4: the material inside the by-ear item; credits sing only · **reading** m3: 2-note chords L3, 4-part L5, 3 a hand L8; chord-symbol reading (k-first-10) credits Build · **pieces** ✗: no figure tag yet (A §11 item 5 adds the link); a fixed text gives no credit (X7) · **memory** ✗: X12 (fingers X6)
- **connect** — **loud-shape** △2: >= 6 chord onsets a direction (a cadence swell) · **accent** ◇: turn-top / turn-bottom only · **artic** ◇: staccato chords; never with a pedal-down value · **artic-shape** ✗: chord streams have no single length line [I] · **balance·ax** △3: top; an R3 partner from L4 (LBC §4.9) · **pedal·ax** △4: legato L4, harmonic L6, half over a pedal point L7: the natural partner · **swing** ◇: comping-rhythm forms only · **click** ✓: 24 the natural pair with swing · **place** ✗: time feel is improvisation-only until the 2027-01-08 review (owner); then △L4 MIDI · **slow** ✓: ballad progressions at the Pulse floor · **hand-split** △3: home of the axis · **licks** △4: licks on ii–V shapes (credits Vocabulary) · **constraints** l: guide tones → target; sequence through the chords (credit Lines) · **reg-rhy-col** ◇: colour (V7/iii, V7/vi) · **pulse** m: a Time item on this material: credits the Time sub-area only, never the material's pass (VAR §5.3) · **subdivision** ✗: comping rhythms belong to Comping · **oddmeter** m6: k-odd progressions credit Odd meters only · **comping** m: voice leading between comp chords is Connect's concept, counted in Comping · **lefthand** m: walking through changes and ballad LH progressions (k-lh) credit Left hand · **melodychords** l: k-vl-8 harmonise a melody (L6) credits Connect; voicing motion under a head credits Melody with chords; one row each · **lines** m: guide-tone targets; sequence through the chords · **vocabulary** m4: licks over ii–V · **melodic** ✗: X5 · **harmonic** m3: the material inside the by-ear item; credits harmonic only · **transpose** m4: the material inside the by-ear item; credits transpose only · **sing** m5: the material inside the by-ear item; credits sing only · **reading** m5: LH chords I / IV / V; chorale texture L8 · **pieces** ✗: no figure tag yet (A §11 item 5 adds the link); a fixed text gives no credit (X7) · **memory** ✗: X12 (fingers X6)
- **dynamics** — **artic** ~: read the rows of its own axes: loud, loud-shape, accent · **artic-shape** ~: read the rows of its own axes: loud, loud-shape, accent · **balance·ax** ~: read the rows of its own axes: loud, loud-shape, accent · **pedal·ax** ~: read the rows of its own axes: loud, loud-shape, accent · **swing** ~: read the rows of its own axes: loud, loud-shape, accent · **click** ~: read the rows of its own axes: loud, loud-shape, accent · **place** ~: read the rows of its own axes: loud, loud-shape, accent · **slow** ~: read the rows of its own axes: loud, loud-shape, accent · **hand-split** ~: read the rows of its own axes: loud, loud-shape, accent · **licks** ~: read the rows of its own axes: loud, loud-shape, accent · **constraints** ~: read the rows of its own axes: loud, loud-shape, accent · **reg-rhy-col** ~: read the rows of its own axes: loud, loud-shape, accent · **scales** ~: a Touch axis (loud, loud-shape, accent) on the other sub-area's items: read the sub-area × axis rows · **arpeggios** ~: a Touch axis (loud, loud-shape, accent) on the other sub-area's items: read the sub-area × axis rows · **fingers** ~: a Touch axis (loud, loud-shape, accent) on the other sub-area's items: read the sub-area × axis rows · **hands** ~: a Touch axis (loud, loud-shape, accent) on the other sub-area's items: read the sub-area × axis rows · **build** ~: a Touch axis (loud, loud-shape, accent) on the other sub-area's items: read the sub-area × axis rows · **connect** ~: a Touch axis (loud, loud-shape, accent) on the other sub-area's items: read the sub-area × axis rows · **articulation** ~: a Touch axis (loud, loud-shape, accent) on the other sub-area's items: read the sub-area × axis rows · **balance** ~: a Touch axis (loud, loud-shape, accent) on the other sub-area's items: read the sub-area × axis rows · **pedal** ~: a Touch axis (loud, loud-shape, accent) on the other sub-area's items: read the sub-area × axis rows · **pulse** ~: a Touch axis (loud, loud-shape, accent) on the other sub-area's items: read the sub-area × axis rows · **subdivision** ~: a Touch axis (loud, loud-shape, accent) on the other sub-area's items: read the sub-area × axis rows · **oddmeter** ~: a Touch axis (loud, loud-shape, accent) on the other sub-area's items: read the sub-area × axis rows · **comping** ~: a Touch axis (loud, loud-shape, accent) on the other sub-area's items: read the sub-area × axis rows · **lefthand** ~: a Touch axis (loud, loud-shape, accent) on the other sub-area's items: read the sub-area × axis rows · **melodychords** ~: a Touch axis (loud, loud-shape, accent) on the other sub-area's items: read the sub-area × axis rows · **lines** ~: a Touch axis (loud, loud-shape, accent) on the other sub-area's items: read the sub-area × axis rows · **vocabulary** ~: a Touch axis (loud, loud-shape, accent) on the other sub-area's items: read the sub-area × axis rows · **melodic** ~: a Touch axis (loud, loud-shape, accent) on the other sub-area's items: read the sub-area × axis rows · **harmonic** ~: a Touch axis (loud, loud-shape, accent) on the other sub-area's items: read the sub-area × axis rows · **transpose** ~: a Touch axis (loud, loud-shape, accent) on the other sub-area's items: read the sub-area × axis rows · **sing** ~: a Touch axis (loud, loud-shape, accent) on the other sub-area's items: read the sub-area × axis rows · **reading** ~: a Touch axis (loud, loud-shape, accent) on the other sub-area's items: read the sub-area × axis rows · **pieces** ~: a Touch axis (loud, loud-shape, accent) on the other sub-area's items: read the sub-area × axis rows · **memory** ~: a Touch axis (loud, loud-shape, accent) on the other sub-area's items: read the sub-area × axis rows
- **articulation** — **loud** ~: read the rows of its own axes: artic, artic-shape · **loud-shape** ~: read the rows of its own axes: artic, artic-shape · **accent** ~: read the rows of its own axes: artic, artic-shape · **balance·ax** ~: read the rows of its own axes: artic, artic-shape · **pedal·ax** ~: read the rows of its own axes: artic, artic-shape · **swing** ~: read the rows of its own axes: artic, artic-shape · **click** ~: read the rows of its own axes: artic, artic-shape · **place** ~: read the rows of its own axes: artic, artic-shape · **slow** ~: read the rows of its own axes: artic, artic-shape · **hand-split** ~: read the rows of its own axes: artic, artic-shape · **licks** ~: read the rows of its own axes: artic, artic-shape · **constraints** ~: read the rows of its own axes: artic, artic-shape · **reg-rhy-col** ~: read the rows of its own axes: artic, artic-shape · **scales** ~: a Touch axis (artic, artic-shape) on the other sub-area's items: read the sub-area × axis rows · **arpeggios** ~: a Touch axis (artic, artic-shape) on the other sub-area's items: read the sub-area × axis rows · **fingers** ~: a Touch axis (artic, artic-shape) on the other sub-area's items: read the sub-area × axis rows · **hands** ~: a Touch axis (artic, artic-shape) on the other sub-area's items: read the sub-area × axis rows · **build** ~: a Touch axis (artic, artic-shape) on the other sub-area's items: read the sub-area × axis rows · **connect** ~: a Touch axis (artic, artic-shape) on the other sub-area's items: read the sub-area × axis rows · **balance** ~: a Touch axis (artic, artic-shape) on the other sub-area's items: read the sub-area × axis rows · **pedal** ~: a Touch axis (artic, artic-shape) on the other sub-area's items: read the sub-area × axis rows · **pulse** ~: a Touch axis (artic, artic-shape) on the other sub-area's items: read the sub-area × axis rows · **subdivision** ~: a Touch axis (artic, artic-shape) on the other sub-area's items: read the sub-area × axis rows · **oddmeter** ~: a Touch axis (artic, artic-shape) on the other sub-area's items: read the sub-area × axis rows · **comping** ~: a Touch axis (artic, artic-shape) on the other sub-area's items: read the sub-area × axis rows · **lefthand** ~: a Touch axis (artic, artic-shape) on the other sub-area's items: read the sub-area × axis rows · **melodychords** ~: a Touch axis (artic, artic-shape) on the other sub-area's items: read the sub-area × axis rows · **lines** ~: a Touch axis (artic, artic-shape) on the other sub-area's items: read the sub-area × axis rows · **vocabulary** ~: a Touch axis (artic, artic-shape) on the other sub-area's items: read the sub-area × axis rows · **melodic** ~: a Touch axis (artic, artic-shape) on the other sub-area's items: read the sub-area × axis rows · **harmonic** ~: a Touch axis (artic, artic-shape) on the other sub-area's items: read the sub-area × axis rows · **transpose** ~: a Touch axis (artic, artic-shape) on the other sub-area's items: read the sub-area × axis rows · **sing** ~: a Touch axis (artic, artic-shape) on the other sub-area's items: read the sub-area × axis rows · **reading** ~: a Touch axis (artic, artic-shape) on the other sub-area's items: read the sub-area × axis rows · **pieces** ~: a Touch axis (artic, artic-shape) on the other sub-area's items: read the sub-area × axis rows · **memory** ~: a Touch axis (artic, artic-shape) on the other sub-area's items: read the sub-area × axis rows
- **balance** — **loud** ~: read the rows of its own axes: balance · **loud-shape** ~: read the rows of its own axes: balance · **accent** ~: read the rows of its own axes: balance · **artic** ~: read the rows of its own axes: balance · **artic-shape** ~: read the rows of its own axes: balance · **pedal·ax** ~: read the rows of its own axes: balance · **swing** ~: read the rows of its own axes: balance · **click** ~: read the rows of its own axes: balance · **place** ~: read the rows of its own axes: balance · **slow** ~: read the rows of its own axes: balance · **hand-split** ~: read the rows of its own axes: balance · **licks** ~: read the rows of its own axes: balance · **constraints** ~: read the rows of its own axes: balance · **reg-rhy-col** ~: read the rows of its own axes: balance · **scales** ~: a Touch axis (balance) on the other sub-area's items: read the sub-area × axis rows · **arpeggios** ~: a Touch axis (balance) on the other sub-area's items: read the sub-area × axis rows · **fingers** ~: a Touch axis (balance) on the other sub-area's items: read the sub-area × axis rows · **hands** ~: a Touch axis (balance) on the other sub-area's items: read the sub-area × axis rows · **build** ~: a Touch axis (balance) on the other sub-area's items: read the sub-area × axis rows · **connect** ~: a Touch axis (balance) on the other sub-area's items: read the sub-area × axis rows · **pedal** ~: a Touch axis (balance) on the other sub-area's items: read the sub-area × axis rows · **pulse** ~: a Touch axis (balance) on the other sub-area's items: read the sub-area × axis rows · **subdivision** ~: a Touch axis (balance) on the other sub-area's items: read the sub-area × axis rows · **oddmeter** ~: a Touch axis (balance) on the other sub-area's items: read the sub-area × axis rows · **comping** ~: a Touch axis (balance) on the other sub-area's items: read the sub-area × axis rows · **lefthand** ~: a Touch axis (balance) on the other sub-area's items: read the sub-area × axis rows · **melodychords** ~: a Touch axis (balance) on the other sub-area's items: read the sub-area × axis rows · **lines** ~: a Touch axis (balance) on the other sub-area's items: read the sub-area × axis rows · **vocabulary** ~: a Touch axis (balance) on the other sub-area's items: read the sub-area × axis rows · **melodic** ~: a Touch axis (balance) on the other sub-area's items: read the sub-area × axis rows · **harmonic** ~: a Touch axis (balance) on the other sub-area's items: read the sub-area × axis rows · **transpose** ~: a Touch axis (balance) on the other sub-area's items: read the sub-area × axis rows · **sing** ~: a Touch axis (balance) on the other sub-area's items: read the sub-area × axis rows · **reading** ~: a Touch axis (balance) on the other sub-area's items: read the sub-area × axis rows · **pieces** ~: a Touch axis (balance) on the other sub-area's items: read the sub-area × axis rows · **memory** ~: a Touch axis (balance) on the other sub-area's items: read the sub-area × axis rows
- **pedal** — **loud** ~: read the rows of its own axes: pedal · **loud-shape** ~: read the rows of its own axes: pedal · **accent** ~: read the rows of its own axes: pedal · **artic** ~: read the rows of its own axes: pedal · **artic-shape** ~: read the rows of its own axes: pedal · **balance·ax** ~: read the rows of its own axes: pedal · **swing** ~: read the rows of its own axes: pedal · **click** ~: read the rows of its own axes: pedal · **place** ~: read the rows of its own axes: pedal · **slow** ~: read the rows of its own axes: pedal · **hand-split** ~: read the rows of its own axes: pedal · **licks** ~: read the rows of its own axes: pedal · **constraints** ~: read the rows of its own axes: pedal · **reg-rhy-col** ~: read the rows of its own axes: pedal · **scales** ~: a Touch axis (pedal) on the other sub-area's items: read the sub-area × axis rows · **arpeggios** ~: a Touch axis (pedal) on the other sub-area's items: read the sub-area × axis rows · **fingers** ~: a Touch axis (pedal) on the other sub-area's items: read the sub-area × axis rows · **hands** ~: a Touch axis (pedal) on the other sub-area's items: read the sub-area × axis rows · **build** ~: a Touch axis (pedal) on the other sub-area's items: read the sub-area × axis rows · **connect** ~: a Touch axis (pedal) on the other sub-area's items: read the sub-area × axis rows · **pulse** ~: a Touch axis (pedal) on the other sub-area's items: read the sub-area × axis rows · **subdivision** ~: a Touch axis (pedal) on the other sub-area's items: read the sub-area × axis rows · **oddmeter** ~: a Touch axis (pedal) on the other sub-area's items: read the sub-area × axis rows · **comping** ~: a Touch axis (pedal) on the other sub-area's items: read the sub-area × axis rows · **lefthand** ~: a Touch axis (pedal) on the other sub-area's items: read the sub-area × axis rows · **melodychords** ~: a Touch axis (pedal) on the other sub-area's items: read the sub-area × axis rows · **lines** ~: a Touch axis (pedal) on the other sub-area's items: read the sub-area × axis rows · **vocabulary** ~: a Touch axis (pedal) on the other sub-area's items: read the sub-area × axis rows · **melodic** ~: a Touch axis (pedal) on the other sub-area's items: read the sub-area × axis rows · **harmonic** ~: a Touch axis (pedal) on the other sub-area's items: read the sub-area × axis rows · **transpose** ~: a Touch axis (pedal) on the other sub-area's items: read the sub-area × axis rows · **sing** ~: a Touch axis (pedal) on the other sub-area's items: read the sub-area × axis rows · **reading** ~: a Touch axis (pedal) on the other sub-area's items: read the sub-area × axis rows · **pieces** ~: a Touch axis (pedal) on the other sub-area's items: read the sub-area × axis rows · **memory** ~: a Touch axis (pedal) on the other sub-area's items: read the sub-area × axis rows
- **pulse** — **loud** ◇: not on tap-along · **loud-shape** ◇: not on tap-along · **accent** ✗: the rhythm is the content · **balance·ax** ✗: single line or tap · **pedal·ax** ✗: time-family items carry no pedal · **swing** ✗: k-vocab-1 / -10 are vocabulary items, so swing rides there · **place** ●: place rides on other material and credits Pulse · **hand-split** —: no chords · **licks** ✗: vocabulary items · **constraints** ✗: Pulse items are not improvisation stages · **reg-rhy-col** ✗: time-family items: the rhythm is the content · **subdivision** ⊕: k-vocab-1 credits both (click 24 + swing ratio); a slow take credits Subdivision from ♩50 · **oddmeter** ✗: an odd-meter item credits only Odd meters
- **subdivision** — **accent** ✗: the rhythm is the content · **artic-shape** ✗: irregular note values make the length trend a rhythm artefact [I] · **balance·ax** ◇: S4.1 / S6.3 two-hand broken chords only · **pedal·ax** ✗: single-line or cross-hand cells · **swing** ●: never on 16ths, triplets or tuplets (measureSwing needs 8th pairs) · **click** ◇: thinnable only: never 6/8, 9/8, 12/8, 3/8, 2/2 or tempo maps · **slow** △4: 8ths measured · **constraints** ✗: no subdivision constraint until a VS entry exists · **reg-rhy-col** ✗: the rhythm is the content · **oddmeter** ✗: no thinning, no swing on odd meters
- **oddmeter** — **loud-shape** ✓: span counted in the meter's bars · **accent** ✗: the grouping accent is the content · **artic-shape** ✗: irregular groups [I] · **balance·ax** △6: shells (k-odd chords) · **pedal·ax** ✗: fast changes on group boundaries [I] · **click** ✗: not thinnable · **slow** ✗: no slow floor in Odd meters · **licks** ✗: no odd-meter licks · **constraints** △8: 5/4 stage 8d (Trinity G8); other odd meters not specified
- **comping** — **loud** ✓: one level, both hands · **loud-shape** △4: over >= 6 chord attacks; a chorus-long shape in words · **accent** ✗: the comp rhythm is itself the emphasis pattern · **artic** △4: short stabs vs held chords (r per chord, MIDI) · **artic-shape** ✗: no source for a length gradient over stabs [I] · **balance·ax** △3: top; rh-over only in comp-and-solo 6e / 7f · **pedal·ax** △4: straight and ballad comping; never on swing · **swing** ◇: patterns with 8th pairs on >= 3 beats (montuno, gospel shuffle); never Charleston-type · **click** ✓: steady 4/4; 24 the natural pair · **place** ✗: v1: time feel is improvisation-only (VS Q4, owner) · **slow** △3: S(L); a ballad take at the slow floor may be 1 of 3 records at L7–8 · **hand-split** △7: 1+3, 2+2, 3+1 on two-hand voicings · **licks** △6: inside a comp-and-solo take (via lines), within the cap · **constraints** △6: comp-and-solo 6e / 7f · **reg-rhy-col** ✓: material rules first · **pulse** m: timed material; credits Pulse only through click / slow / place · **subdivision** m: the item's rhythm; credits Subdivision only through swing · **oddmeter** m6: k-odd items with comp chords credit Odd meters; no odd-meter comp content in Comping (gap) · **lefthand** ✗: band role vs solo-piano role: the LH does one job · **melodychords** ✗: a head with its own chords is solo piano · **lines** △6: comp-and-solo 6e (shells) / 7f (rootless); the LH part also writes a Comping record (D Q2 default) · **vocabulary** △6: a lick inside a comp-and-solo take, within the cap · **melodic** ✗: X5 · **harmonic** m5: material inside the by-ear item; credits harmonic only (never comping, X7) · **transpose** m6: material inside the by-ear item; credits transpose only (never comping, X7) · **sing** m5: material inside the by-ear item; credits sing only (never comping, X7) · **reading** △5: one STEP_SUB row each: an unseen chart / lead sheet item of comping credits comping; a lead-sheet reading passage credits Reading; no take credits both · **pieces** ✗: X7: a fixed classical text; standards are REP §2.11, out of scope · **memory** ✗: X12
- **lefthand** — **accent** △2: metric values on Alberti / waltz / stride (beat-1, every-2, group-first) · **artic** ◇: legato Alberti; staccato (stride) from L4; never with the pedal on · **artic-shape** ✗: [I] · **balance·ax** ◇: rh-over only when the item has an RH part; never LH alone · **pedal·ax** △4: Alberti, waltz and the ballad lane (legato, harmonic, half over pedal points); never stride, boogie, walking · **swing** ◇: boogie 8ths only; never walking quarters or stride · **click** ✓: 24 on stride (the backbeat) · **place** ✗: v1: time feel is improvisation-only (VS Q4, owner) · **slow** △3: walking slow from L3; ballad lane ♩36 floor at L7–8 · **hand-split** ✗: the pattern fixes each hand · **licks** —: licks ride on the RH line (lines) · **constraints** ◇: the stage's LH part under a lines stage (credits Lines) · **pulse** m: timed material; credits Pulse only through click / slow / place · **subdivision** m: the item's rhythm; credits Subdivision only through swing · **oddmeter** ✗: no content (gap) · **melodychords** ⊕: that is solo piano: the LH pattern under the head (Melody with chords credits; the LH pattern is its scope) · **lines** ⊕: the stage's LH part; the ballad lane in 6f / 8c · **vocabulary** ⊕: via lines · **melodic** ✗: X5 · **harmonic** m6: material inside the by-ear item; credits harmonic only (never lefthand, X7) · **transpose** ✗: X5 · **sing** m6: material inside the by-ear item; credits sing only (never lefthand, X7) · **reading** △5: one STEP_SUB row each: an unseen chart / lead sheet item of lefthand credits lefthand; a lead-sheet reading passage credits Reading; no take credits both · **pieces** l: PD pieces with stride / ragtime / Alberti LH link to the drills (k-nola); no credit (X7); V-LH not offered (variants credit Touch / Time only, owner) · **memory** ✗: X12
- **melodychords** — **loud** ✓: whole texture · **loud-shape** △2: phrase arch from L4 · **accent** ✗: one emphasis slot: the balance is this texture's emphasis; the melody's rhythm is content · **artic** △4: split (legato melody, detached chords) · **artic-shape** ✗: [I] · **balance·ax** △2: rh-over L2 (the R3 axis); lh-over L3 · **pedal·ax** △4: legato, dry L4; harmonic L6; never on swing tunes · **swing** ◇: where the melody has 8th pairs · **place** ✗: v1: time feel is improvisation-only (VS Q4, owner) · **slow** ✓: ballads · **hand-split** ✗: the melody hand is fixed · **licks** ◇: fills in the melody's rests may use the learner's licks [I] · **constraints** l: head → solo → head (Perform the standard) · **pulse** m: timed material; credits Pulse only through click / slow / place · **subdivision** m: the item's rhythm; credits Subdivision only through swing · **oddmeter** ✗: no content (gap) · **lines** ⊕: head → solo → head (Perform the standard, per-part credit); k-tune-11…15 embellish then solo (L7) · **vocabulary** ◇: fills in the melody's rests may use the learner's licks [I] · **melodic** ✗: X5 · **harmonic** m7: material inside the by-ear item; credits harmonic only (never melodychords, X7) · **transpose** ✗: X5 · **sing** ✗: X5 · **reading** △5: one STEP_SUB row each: an unseen chart / lead sheet item of melodychords credits melodychords; a lead-sheet reading passage credits Reading; no take credits both · **pieces** l: PD heads through the piece coach credit Repertoire; their variants (V-bal, V-ped, V-swing) credit Touch / Time; never Melody with chords · **memory** ✗: X12
- **lines** — **loud** △2: as dyn-p / dyn-f; MIDI + velocity calibration · **loud-shape** △3: as dyn-cresc per phrase · **accent** △4: dyn-accent-off only; beat-tied patterns never · **artic** ✗: v1: not in the improvisation pack · **artic-shape** ✗: v1 · **balance·ax** ✗: VS leaves voicing out · **pedal·ax** ✗: v1 [I]; proposal L6 ballad stages · **swing** ✓: swing stages (feel kept); heavy <= ♩120 · **click** △3: 24; k-vocab-10 · **place** △4: = tf-behind / tf-ahead / tf-centre; MIDI, session baseline, <= ♩220 · **slow** ✗: v1: the backing sets the tempo [I]; the ballad stages 6f / 8c keep their own stage tempo · **licks** △2: use-lick L2, duty-lick L5 · **reg-rhy-col** ◇: as constraints (register, rhythm on one note) · **pulse** m: timed material; credits Pulse only through click / slow / place · **subdivision** ✗: a triplet / double-time constraint is named but not specified: ✗ until a VS entry (swing still rides as an axis) · **oddmeter** △8: stage 8d in 5/4 (Trinity G8); other odd meters not specified · **vocabulary** △2: use-lick cards L2, duty-lick L5 · **melodic** m4: material inside the by-ear item; credits melodic only (never lines, X7) · **harmonic** ✗: X7 · **transpose** m5: material inside the by-ear item; credits transpose only (never lines, X7) · **sing** m4: material inside the by-ear item; credits sing only (never lines, X7) · **reading** △1: quick study (read the given bars, then continue) credits Lines only; never Reading (X7) · **pieces** ✗: X7: invented lines cannot be graded against a fixed text · **memory** ✗: X12
- **vocabulary** — **loud-shape** ◇: over >= 6 notes · **accent** ◇: non-beat values only (group-first); beat-position values never · **artic** ◇: legato; staccato from L4 · **artic-shape** ✗: licks too short · **balance·ax** ✗: one hand · **pedal·ax** ✗: no harmony change to pedal · **swing** ◇: never when the lick level carries its own feel · **place** ✗: licks move beat positions · **slow** ✗: v1 [I] · **constraints** △2: use-lick cards inside a lines stage · **reg-rhy-col** ◇: register · **pulse** m: timed material; credits Pulse only through click / slow / place · **subdivision** m: the item's rhythm; credits Subdivision only through swing · **oddmeter** ✗: no odd-meter licks · **melodic** m6: material inside the by-ear item; credits melodic only (never vocabulary, X7) · **harmonic** ✗: X7 · **transpose** m7: material inside the by-ear item; credits transpose only (never vocabulary, X7) · **sing** m6: material inside the by-ear item; credits sing only (never vocabulary, X7) · **reading** ✗: X4: licks are learned, not read at sight · **pieces** ✗: no transcribed solos · **memory** ✗: X12
- **melodic** — **loud** ✗: X1: no expression axis on a by-ear item · **loud-shape** ✗: X1: no expression axis on a by-ear item · **accent** ✗: X1: no expression axis on a by-ear item · **artic** ✗: X1: no expression axis on a by-ear item · **artic-shape** ✗: X1: no expression axis on a by-ear item · **balance·ax** ✗: X1: no expression axis on a by-ear item · **pedal·ax** ✗: X1: no expression axis on a by-ear item · **swing** b4: jazz option, built into the item · **click** ✗: X8: the full click is required (timing cue always) · **place** ✗: X10 · **slow** ✗: X9: the slow record is Time-only · **hand-split** ✗: k-ear: any voicing answers · **licks** ✗: X7 · **constraints** ✗: X7 · **reg-rhy-col** ✗: by-ear items are never varied · **pulse** b: built into the item (stages b, c on the click); credits melodic only, never Pulse · **subdivision** b: the rhythm row; credits melodic only · **oddmeter** ✗: X5 · **harmonic** m8: lowest of 3 parts · **transpose** ⊕: transpose rows use melodic material one level down · **sing** ⊕: the sing-first pair: one item · **reading** ✗: X4 · **pieces** ✗: X4 · **memory** ✗: X4
- **harmonic** — **loud** ✗: X1: no expression axis on a by-ear item · **loud-shape** ✗: X1: no expression axis on a by-ear item · **accent** ✗: X1: no expression axis on a by-ear item · **artic** ✗: X1: no expression axis on a by-ear item · **artic-shape** ✗: X1: no expression axis on a by-ear item · **balance·ax** ✗: X1: no expression axis on a by-ear item · **pedal·ax** ✗: X1: no expression axis on a by-ear item · **swing** ✗: X5: no 8ths · **click** ✗: X8: the full click is required (timing cue always) · **place** ✗: X10 · **slow** ✗: X9: the slow record is Time-only · **hand-split** ✗: k-ear: any voicing answers · **licks** ✗: X7 · **constraints** ✗: X7 · **reg-rhy-col** ✗: by-ear items are never varied · **pulse** b: built into the item (stages b, c on the click); credits harmonic only, never Pulse · **subdivision** ✗: X5: one chord a bar · **oddmeter** ✗: X5 · **transpose** ⊕: progression rows · **sing** △3: bass, guide tones · **reading** ✗: X4 · **pieces** ✗: X4 · **memory** ✗: X4
- **transpose** — **loud** ✗: X1: no expression axis on a by-ear item · **loud-shape** ✗: X1: no expression axis on a by-ear item · **accent** ✗: X1: no expression axis on a by-ear item · **artic** ✗: X1: no expression axis on a by-ear item · **artic-shape** ✗: X1: no expression axis on a by-ear item · **balance·ax** ✗: X1: no expression axis on a by-ear item · **pedal·ax** ✗: X1: no expression axis on a by-ear item · **swing** b5: melodic L4 material · **click** ✗: X8: the full click is required (timing cue always) · **place** ✗: X10 · **slow** ✗: X9: the slow record is Time-only · **hand-split** ✗: k-ear: any voicing answers · **licks** ✗: X7 · **constraints** ✗: X7 · **reg-rhy-col** ✗: by-ear items are never varied · **pulse** b: built into the item (stages b, c on the click); credits transpose only, never Pulse · **subdivision** b: the rhythm row; credits transpose only · **oddmeter** ✗: X5 · **sing** △1: sing, then transpose · **reading** ✗: X4 · **pieces** ✗: a transposed piece is a breadth mark only (REP §2.8) · **memory** ✗: X4
- **sing** — **loud** ✗: X2: a voice has no keyboard touch · **loud-shape** ✗: X2: a voice has no keyboard touch · **accent** ✗: X2: a voice has no keyboard touch · **artic** ✗: X2: a voice has no keyboard touch · **artic-shape** ✗: X2: a voice has no keyboard touch · **balance·ax** ✗: X2: a voice has no keyboard touch · **pedal·ax** ✗: X2: a voice has no keyboard touch · **swing** b4: jazz lines · **click** ✗: X8: the full click is required (timing cue always) · **place** ✗: X10 · **slow** ✗: X9: the slow record is Time-only · **hand-split** ✗: k-ear: any voicing answers · **licks** ✗: X7 · **constraints** ✗: X7 · **reg-rhy-col** ✗: by-ear items are never varied · **pulse** b: built into the item (stages b, c on the click); credits sing only, never Pulse · **subdivision** b: the rhythm row; credits sing only · **oddmeter** ✗: X5 · **reading** ✗: sight-singing is Ear / voice reading · **pieces** ✗: X4 · **memory** ✗: X4
- **reading** — **loud** b4: written marks only, built into the item's grade; reading is never varied (VAR §7); shown L0–3 · **loud-shape** b4: hairpins; shown L1–3 · **accent** b4: shown L1–3 · **artic** b3: staccato and slurs; shown L0–2 (E Q1 default) · **artic-shape** ✗: X5: no standard printed mark · **balance·ax** b8+: RH / LH dynamics beyond L8 (Trinity G8) · **pedal·ax** b6: pedal device; never with staccato in the same span (X3) · **swing** ✗: X5: board passages are straight · **click** ✗: X8 · **place** ✗: X10 · **slow** ✗: X9; stage a is untimed instead · **licks** ✗: X4 · **constraints** ✗: X7 · **pulse** b: timing is in Reading's own clean rule · **subdivision** b2: ties L2, 16ths L3, syncopation L5, triplets L6 · **oddmeter** b6: 5/8 9/8 5/4; 7/x L7 · **pieces** ⊕: read it first: a stat, first contact · **memory** ✗: opposite channels
- **pieces** — **loud** v: written levels judged from L4; variants on a learned piece credit Touch · **loud-shape** v1: V-cresc4, V-echo (L1 / L2 by value); V-arch L4 · **accent** v0: V-acc; V-sfz L4 · **artic** v: V-stac, V-leg; V-split L4; never in held-pedal bars or with V-ped (X3) · **artic-shape** ✗: X11: not in the variant catalogue; the composer's articulation is the piece · **balance·ax** v1: V-bal: rh-over L1, lh-over L3 · **pedal·ax** v4: V-ped, V-dry L4; V-half L7 (continuous pedal) · **swing** v1: V-swing / V-straight on swing tunes only, >= ♩90 (matrix floor) · **click** v: V-click (24), thinnable steady 4/4 only · **place** v4: V-behind: ahead / behind the beat on a learned piece played in a feel (swing, straight-8 pop or jazz; strict timing, never classical rubato); target 40 ms behind, ±30 ms; credits Time · pulse (owner 2026-12-14) · **slow** v: V-slow; credits Pulse; not on tempo maps, fermatas or rubato-only pieces · **hand-split** ✗: never alters a performance (VAR §7 rule 1) · **licks** ✗: X7 · **constraints** ✗: X7 · **reg-rhy-col** ✗: X11 · **pulse** v: V-click, V-slow on a learned piece credit Pulse · **subdivision** v: V-swing / V-straight on swing tunes · **oddmeter** ✗: X11: a written meter is the piece; Repertoire credits a piece in an odd meter · **memory** ⊕: memory is a run mode of a learned piece
- **memory** — **loud** b4: as written; part of the run's clean rule · **loud-shape** b4: as written; part of the run's clean rule · **accent** b4: as written; part of the run's clean rule · **artic** b4: as written; part of the run's clean rule · **artic-shape** ✗: X12 · **balance·ax** b6: voicing where tagged · **pedal·ax** b4: written pedal; device · **swing** ✗: X12: a memory run is the piece as written · **click** ✗: X12: a memory run is the piece as written · **place** ✗: X12: a memory run is the piece as written · **slow** ✗: X12: a memory run is the piece as written · **hand-split** ✗: X12: a memory run is the piece as written · **licks** ✗: X12: a memory run is the piece as written · **constraints** ✗: X12: a memory run is the piece as written · **reg-rhy-col** ✗: X12: a memory run is the piece as written · **pulse** b: the run's own timing; credits Repertoire · memory · **subdivision** b: the run's own timing; credits Repertoire · memory · **oddmeter** b: the run's own timing; credits Repertoire · memory

### 18.7 The matrix against the code (redesign-v2 at 0a29598f0)

`src/engine/drills/load.ts` does not exist yet (§8 and §11.3 plan it), and neither does VAR's `fits` / `expr.ts`. The code's combination rules live in `variation.ts` and `variationAxes.ts`. The differences:

| # | Code today | Matrix | Builder action |
|---|---|---|---|
| C1 | No pairwise table for Touch or Time axes. Touch exists only as five lenses on the main axis (`keyIndex.ts:322`: cresc, accent4, even-p, even-f, staccato), so no two Touch values ever share a take | 105 axis pairs, 375 sub-area × axis cells | load `cells` into `fits`; the lenses become values of `loud`, `loud-shape`, `accent`, `artic` (VAR §2) |
| C2 | Stack room from the **item tier** (`variation.ts:275`: tier ≥ 4 one more, ≥ 6 two); only `feel` and `register` stack on a lens / feel / register take | K by the weakest area, B, one new (§4); any ✓ pair may stack | replaced by `comboRoom` (§11.3); the pairs the code stacks today (lens × feel, lens × register, feel × register) are all ✓, ◇ or △ in the matrix, so no current take becomes illegal |
| C3 | `hand-split` from tier 3 on **every** plain block-chord item (`SPLIT_FROM_TIER`, `variationAxes.ts:306, 378`), written comping chord items included | build / connect △3; comping △7 (D, stricter than A's L3); arpeggios △8 blocked form only; hands, fingers, scales, lefthand, melodychords ✗ | gate the split by the base's sub-area as well as the tier |
| C4 | `hand-split` never stacks with another axis (the code's stack list is feel / register only) | ✓ with `loud`, `loud-shape`, `click`, `slow`; ◇ with `accent`, `artic`, `swing`, `reg-rhy-col` | stricter in code: allowed by the matrix, not required |
| C5 | `feel` (swing) on `FEEL_FAMILIES` single lines of straight 8ths, with **no tempo floor** (`swingBand` has none, LBC M16) | ♩90–260 on 8th-pair material; also arpeggios in 8ths, 8th ostinato hands items, comping / boogie / melody 8th-pair forms (◇) | add the ♩90 floor; widening the families waits for VAR chunk X1 |
| C6 | `place` exists only as the improvisation constraint `time-feel` (`conInputOk`: MIDI, a baseline this session, ≤ ♩220) | the same: `place` ✓ on `lines` from L4, ✗ elsewhere until 2027-01-08 | none; A's △L4 and T's ✓ on technique material wait for the review |
| C7 | `pedal` is held (`built: false`, `variationAxes.ts:79`) | 25 pedal cells | spec only until SPEC-PEDAL is built |
| C8 | `conFits` (`variationAxes.ts:202`) is the only pairwise table: constraint × constraint | `constraints` is one group in the matrix; `conFits` stays the in-group rule; the matrix adds constraint × Touch (only through the `dyn-*` cards, MIDI + velocity calibration, as `conInputOk`) and × Time (`swing` ✓, `click` ◇, `place` = `time-feel`, `slow` ✗ v1) | none for the in-group rules; the constraint stack moves from the stage level (`variation.ts:137`: 2 from L4, 3 from L6) to K / B, with D Q1's "one rule at L1–2" |
| C9 | `rhythm` (dotted) is built but never stacks with `feel` | `swing` × `reg-rhy-col` ◇: rhythm ✗ [I] | agrees |
| C10 | The `licks` axis (`k-keylick`) may be swung by `feelOk` when its spec is straight | `swing` × `licks` ◇: never when the lick level carries its own feel | agrees (`d.spec.swing` already blocks a swung level) |

## 19. Amendments applied in v1.1 (from the six depth sections, 2026-12-14)

- **§18** (D §9, B §B5, A §8, E §9, T §4, P §6.3): the one matrix, the conflicts and the code differences. The D §D6.3 design ratios become the named priors `comp-solo-*`, `quick-study-*` and `unseen-chart-*` in `matrix.json`.
- **§2** (A §11.3): `hand-split`'s prior reads the gap of the **base's** sub-area, because the axis has no sub-area of its own to measure. It counts in K and B, never in k_req.
- **§4.3** (B §B9): the in-level gate. The new value of a track is its first unmastered value (B §B0.2). Mastered values are free and interleave by score. Whether the order is a hard gate is B Q1, whose default is "hard for the new value only".
- **§9.4** (T §13): T1 replaces "drift: `tempoDrift` over click-free bars" with the bar-drift slope, in shadow only. The frozen whole-take drift stays the verdict.
