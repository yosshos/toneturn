# Audit: Solo piano, Comping, their dependencies, and the style focus (2026-12-15)

Doc status: draft — factual audit for the owner, no decisions; input to SPEC-TRACKS and then SPEC-SOLO-PIANO (2026-12-15)

Read-only, from `redesign-v2` at 61cf5e6d1 (0.210.0 plus the touch-from-pieces merge). No app code was changed.

**Scope.** This file is the factual base for two later specs:
- **SPEC-TRACKS** comes first. It decides how a learner's styles shape the areas.
- **SPEC-SOLO-PIANO** comes after it.

This file decides nothing. Where the owner's definitions of 2026-12-15 meet the code, it reports the mismatch and names the open question.

**The owner's definitions it is measured against** (memory `owner-answers-2026-12-15`, "Solo piano vs comping vs improv"):
- **Improv:** the right hand plays a line; the left hand rests or doubles it.
- **Comping:** a left-hand bass under right-hand voicings, or two-hand voicings. The bass line, the voicings and the rhythm each grow more complex with level.
- **Solo piano:** the left hand takes a harmonic role (root, bass or voicings) while the right hand plays the melody or improvises. It is measured by two-role independence.
- **The chain:** Harmony + Time → Comping → Solo (the left-hand role); Improv / Repertoire → Solo (the right-hand role).

**Owner correction (2026-12-15):** style and tracks are open. Left-hand roles differ by style:
- classical: Alberti, waltz bass and similar;
- jazz: shells, rootless voicings, stride and similar.

Nothing below assumes a style rule.

**How the data was read:**
- `catalog()` was dumped with each step's `STEP_SUB`, `contentTier` and spec kinds/hands, and `styleOfLevel` was read for every step.
- `HEADS`, `SONGBOOK`, the piano `LIBRARY` and `STANDARD_ENTRIES` were counted.
- All of this was done in throwaway vitest files, which are deleted.
- Tiers are content tiers: 0–8, and 9 means beyond Level 8.

---

## 0. Findings in one screen

1. **Today, Solo is two sub-areas.**
   - `lefthand`: gates from L0, 43 steps.
   - `melodychords`: gates from L2, 38 steps.
   - Families are containers only (`subAreas.ts:15-17`). The area of a step is `SUB_AREA[STEP_SUB[id]].area`.
   - `areaMap.ts:180-183` maps the families `accomp`, `k-lh`, `k-tex` and `k-nola` to `solo`. Steps from 7 further families (`k-harm`, `jazz`, `k-tune`, `k-tpair`, `k-gig`, `k-reharm`, `k-cadlib`) also land in Solo through `STEP_SUB`.
2. **42 of the 43 `lefthand` steps have no melody and no right-hand line.** They practise the left hand alone: bass, shells, stride, boogie, walking. The one exception is `accomp-16`, whose right hand improvises.
3. **Of the 38 `melodychords` steps:**
   - 3 have no melody: `k-gig-4/6/8`, ballad voicings;
   - 1 is a line doubled by the left hand, which is Improv by the owner's definition: `jazz-8`, locked hands;
   - 1 is a melody with no left hand: `k-harm-1`.
4. **Applying the rule "no melody → Comping"** (not applied here) would leave:
   - Solo L0 and L1 with no drill step;
   - Solo L2 and L3 with 1 step each.
   - Comping would gain L0–L1 content, which it has never had.
   - See §1.3.
5. **Comping against the owner's definition (§2):**
   - 53 of 93 steps match it, and 5 more need a closer look.
   - Many are one-hand voicings or figures with no bass (band comping): LH-only shells or rootless voicings, RH-only montuno or ponchando, RH-only upbeat hits.
   - 2 steps are Solo by definition: `voicings-17` (LH comps, RH improvises) and `k-pop-6` (an app-written RH tune over LH root–5th).
   - The area's own description (`areaMap.ts:81`) does not mention a bass.
6. **The improvisation stage ladder (Improv area) grades a left-hand harmonic role from L0** (`stageLadder.ts:20-40`, `stageGen.ts:10`, `stageGen.ts:293`): root, then 5th, then shells, then rootless. By the owner's definition, those 50+ `k-istage` steps, `k-solo-11/12` and `k-bebop-7/11` are two-role (Solo-type) material, filed under Improv.
7. **Dependencies (§3):**
   - Nothing at area level ties Comping to Harmony or Time, or Solo to Comping or Improv.
   - The offer gate's ceiling is per area (`gate.ts:94`), and the explicit edges are item to item (`graph.ts:151`).
   - The one cross-area link is a fixed table: "the solo LH lags the comping area by two levels" (`stageLadder.ts:29-40`). It is not read from the learner's Comping level.
   - `lefthand` gates from L0 inside Solo while `comping` gates from L2. So today the LH role is required **before** Comping, which reverses the chain.
8. **Style (§4):**
   - Almost every jazz family in Solo and Comping is untagged: `styleOfLevel` returns null, which means "core". Core content gets weight 1 for every learner and is never style-weighted (`styleFocus.ts:149-151`).
   - `k-comp` is the one jazz-tagged family, so it is weighted.
   - Classical LH patterns exist only in `accomp-1` (Alberti), part of `accomp-10`, and `control-7` (melody over Alberti, filed in Touch · balance).
   - The style choice changes gates in exactly one place: comping is required from L2, or from L5 in a classical focus (`subAreas.ts:87`).
   - Two weighting systems coexist: 60/30/10 by style (`styleFocus.ts:114`) and 70/30 by style group for area shares (`dailyAllocation.ts:171-186`).

---

## 1. Every step filed under Solo today

### 1.1 By family

| Family | Steps in Solo (sub-area) | Tiers | Melody or RH line? | LH role | Content style (what it is) | Code style tag (`styleOfLevel`) | By the owner's rule |
|---|---|---|---|---|---|---|---|
| `accomp` (1–15, 17) | `lefthand` | 1–8 | no, LH alone (`accomp-6` is a two-hand bossa / montuno comp figure) | Alberti; walking; stride single / octave / 10ths / broken / walk; boogie; pop LH; bossa / montuno | mixed: Alberti = classical; pop-lh = pop; boogie = New Orleans; bossa / montuno = Brazil / Afro-Cuban; stride, walking = jazz | null (core) except `accomp-5` neworleans and `accomp-6` brazil; family `style: 'jazz'` is the legacy emphasis field, ignored (`styles.ts:145`) | → Comping |
| `accomp-16` | `lefthand` | 8 | **RH improvises** (free above `freeAbove`, graded by rule cards: `analyze.ts:421-426`, `generate.ts:1085`) | stride | jazz | null | stays Solo (and should move sub-area: it is melody/line + LH, not LH alone) |
| `accomp-18` | `melodychords` | 8 | **yes**, a written RH guide-tone melody (`generate.ts:5874-5883`) | stride | jazz | null | stays Solo |
| `k-lh` (1–10, 17) | `lefthand` | 0–8 | no, all `hands: 'L'` | bass register, six places, two-note shells, A/B bass shells, rolled bass, shell stride, strong-beat shells, walking 10ths, stride-style comping (Siskind, `soloPianoDrills.ts:1-13`) | jazz | null (core) | → Comping |
| `k-nola` (1–9) | `lefthand` | 2–7 | no, LH alone (charts `~comp`, boogie) | stride, boogie, with drums (`k-nola-9`) | New Orleans | neworleans | → Comping |
| `k-cadlib-7, 11, 13, 19` | `lefthand` | 5–8 | no | walking bass, stride 10ths through cadences | jazz | null | → Comping |
| `k-gig-2` | `lefthand` | 6 | no | LH 10ths under a ballad chart | jazz | null | → Comping |
| `k-reharm-7` | `lefthand` | 8 | no: its title says "Solo piano", but the RH plays the harmony (`generate.ts:5734-5736`; listed in `RH_FREE`, "no melody on top": `generate.ts:6166-6168`) | walking bass, 10ths, two-feel | jazz | null | → Comping |
| `k-tex` (1–10, 12–17, 19, 20) | `melodychords` | 2–8 | **yes**, every step is a PD head's melody (`soloPianoDrills.ts:21-22`, `servedHeads`) | bass notes → two-note shells → bass shells → call and response → shell stride → RH notes under the melody → bass in 2 with RH shuttle / drape → closed position, no bass → So What → stride under the head → shared hands → ballad styles → four-voice → arrangement | jazz | null | stays Solo |
| `k-harm-2…13` | `melodychords` | 5–8 | **yes**, a head harmonised under its melody (shells, close, drop 2/3, 6-dim, shared hands, borrowing, triads) | the lowest voice(s) of a two-hand voicing | jazz (Harris 6-dim in 9, 10) | null | stays Solo (two-hand voicing under a melody, the chord-melody form) |
| `k-harm-1` | `melodychords` | 6 | melody alone, `hands: 'R'` | none | jazz | null | **neither**: one role. Open: Repertoire, Solo warm-up or Improv |
| `k-tune-6` | `melodychords` | 8 | **yes**, melody + drop-2 comp (`headDrills.ts:401`, `:571`) | shells under the head | jazz | null | stays Solo |
| `k-tpair-10` | `melodychords` | 8 | **yes**, a melody on top of its triad | block chord | jazz | null | stays Solo (the LH doubling was not checked) |
| `jazz-8` | `melodychords` | 7 | a 6-dim **scale line** in block chords; the **LH doubles the melody** an octave below (`generate.ts:3643-3655`) | doubling | jazz (Shearing / Harris) | null | **→ Improv** (the owner's rule: LH doubles) |
| `k-gig-4` | `melodychords` | 6 | no: RH four-note voicings over the root | root | jazz | null | → Comping |
| `k-gig-6, 8` | `melodychords` | 7 | no: LH 10ths + RH four notes, "no melody on top" (`generate.ts:6168`, `:6177`) | 10ths | jazz | null | → Comping |

**Solo-type material filed elsewhere** (by the owner's definition; listed, not proposed for moves here):
- **Comping area:**
  - `voicings-17` (L7): LH comps (rootless or shell), RH improvises (`chartDrills.ts:821`, `:842`).
  - `k-pop-6` (L5): an RH tune over LH root–5th halves. The tune is generated by the app ("a tune of our own", `keysPop.ts:185-186`), which also conflicts with the owner's rule against Claude-composed music.
- **Improv area:**
  - every stage with an LH role: 60 of the 63 stages in `STAGES` (58 with a chord role, 2 with the quick studies' bass line, 3 with `lh: 'none'`) (`stageLadder.ts:63`, `:129` onward);
  - `k-solo-11/12` (comp and solo);
  - `k-bebop-7` (shells and a line) and `k-bebop-11` (rootless cells under a bebop line);
  - `k-tune-11…15` (embellish the head over the LH: melody + LH);
  - `k-tpair-3/7`.
- **Touch · balance:** `control-7`, "Melody over Alberti bass" (`generate.ts:7449`), and `control-28…30` (a five-finger figure over an LH accompaniment). This is the only classical melody-plus-accompaniment drill material, and none of it is in Solo.

### 1.2 Per level today (steps by content tier)

| Tier | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|---|
| `lefthand` (Solo) | 1 | 3 | 5 | 4 | 8 | 3 | 6 | 2 | 11 |
| `melodychords` (Solo) | 0 | 0 | 1 | 1 | 2 | 2 | 4 | 9 | 19 |
| **Solo total** | 1 | 3 | 6 | 5 | 10 | 5 | 10 | 11 | 30 |
| `comping` (Comping) | 0 | 0 | 15 | 14 | 13 | 11 | 14 | 12 | 14 |

`KNOWN_EMPTY` (`subAreaLevels.ts:46`) lists no `lefthand`, `melodychords` or `comping` cell. Every gating cell holds content today.

### 1.3 If the owner's rule were applied (counted only; nothing moved)

These are the moves of §1.1, plus `voicings-17` and `k-pop-6` into Solo (§2). `accomp-16` stays in Solo, and `jazz-8` leaves for Improv.

| Tier | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|---|
| Solo | **0** | **0** | 1 | 1 | 2 | 3 | 3 | 7 | 20 |
| Comping | 1 | 3 | 20 | 18 | 21 | 13 | 21 | 15 | 24 |

**Empty levels:**
- Solo L0 and L1 would hold no drill step. Today they hold `k-lh-1`, `accomp-1`, `k-lh-2` and `k-lh-3`, all left hand alone.
- Solo L2–L4 would hold 1–2 steps each, all from `k-tex`, which is jazz.
- No Comping level would be empty. Comping L0–L1 would get content for the first time, but `comping` gates only from L2 (L5 in a classical focus).

**What could fill Solo L0–L3** (owner 2026-12-15: written melody-plus-accompaniment pieces count up to L3):
- **The piano library:**
  - L0: 16 pieces, 15 études;
  - L1: 9 pieces, 30 études;
  - L2: 12 pieces, 35 études;
  - L3: 19 pieces, 27 études.
  - All are classical.
  - No library field marks a texture as melody-plus-accompaniment. The `melacc` score feature (`pieceDifficulty.ts:55`) measures a melody over an accompaniment **in one hand**, which is not the same thing.
- **PD melodies for lead-sheet realisation:**
  - `HEADS` has 7 served melodies: 5 PD folk and 2 PD 1920s songs. The other 9 heads are chords-only.
  - `SONGBOOK` has 47 PD songs at songbook levels 1–5; 19 pass `folkFits`.
  - None of the 45 `STANDARD_ENTRIES` carries a melody: chords only, by design.
- **PD jazz piano pieces in the library:** 24 rags and stride pieces (Joplin, Turpin, Confrey, Johnson) at L4–L8. These are written melody-plus-LH-stride pieces, and L4 is the lowest.

---

## 2. Comping against the owner's definition

**The definition again:**
- (a) a left-hand bass under right-hand voicings, or (b) two-hand voicings;
- the bass line, the voicings and the rhythm each grow with level.

**The current Comping area:**
- one sub-area, `comping`, 93 steps;
- gates from L2, or L5 in a classical focus (`subAreas.ts:87`);
- R3 `combo` from L4 (`levelReq.ts:390`) and the `band` condition (SPEC-SKILL-MAP §3.1).

**Verdict per family:**

| Family (style tag) | Steps (tier) | What the hands do | Matches? | What it is instead |
|---|---|---|---|---|
| `k-first-11` (core; pop content) | 11 (2) | LH root, RH triad | yes (a) | — |
| `voicings` (core; jazz) | 11 (3), 14 (4) | LH-only comping rhythms / LH rootless or shells on standards, `hands: 'L'`, no RH (`chartDrills.ts:410-430`: `rh: []`) | **no** | one-hand voicings, no bass (band comping: the bass player has the root) |
| `voicings-17` (core; jazz) | 17 (7) | LH comps, RH improvises | **no** | Solo-type (LH harmonic role + RH improvisation) |
| `k-reharm-5, 21` (core; jazz) | 5 (6), 21 (8) | modal comping over a pedal; side-slip comping, both hands | yes (b) | — |
| `k-sharm-30` (core) | 30 (8) | both hands through a turnaround / jazz blues | yes (b) | — |
| `k-tune-1…5` (core; jazz) | 1–3 (6), 4–5 (7) | roots / guide tones / shells / rootless / drop 2 through a head's changes, both hands, no melody (`headDrills.ts:401-402`) | yes (a / b) | — |
| `k-ctx-3` (core) | 3 (7) | LH-only rootless | **no** | one-hand voicings, no bass |
| `k-ctx-13` (core) | 13 (8) | ballad comping in two hands | yes (b) | — |
| `k-harrisline-8, 9` (core) | 8 (5), 9 (6) | RH-only upbeat / "ands" hits | **no** | one-hand rhythm figure, no bass |
| `k-organ-1…11` (soul) | 5–8 | LH organ bass (half notes, then walking) + RH pad / stabs / held notes | yes (a) | — |
| `k-tpair-12` (core) | 12 (8) | chart comped with pair triads, both hands | yes (b) | — |
| `k-comp-1, 2, 6, 7, 8` (**jazz**) | 3, 3, 4, 5, 8 | LH-only Charleston, lead-ins, two-bar patterns, free comping, waltz (`hands: 'L'`) | **no** | one-hand voicings, no bass |
| `k-pop-1…5` (pop) | 2–4 | block / broken / ballad / rock / reggae, both hands | yes (a) | — |
| `k-pop-6` (pop) | 6 (5) | app-written RH tune + LH root–5th | **no** | Solo-type (melody + LH); the melody is app-composed |
| `k-brazil-1, 10` (brazil) | 1 (2), 10 (5) | LH bass alone (bossa root–5th, samba surdo) | partly | bass role alone, no voicings (a rung of the bass axis) |
| `k-brazil-2…9, 11…14` (brazil) | 2–7 | LH bass + RH comp figure, with drums from 13 | yes (a) | — |
| `k-montuno-1…5, 10, 12…14` (afrocuban) | 2–7 | RH-only ponchando / montuno / songo / cha-cha block chords | **no** | one-hand figure, no bass (the tumbao belongs to the bass player) |
| `k-montuno-6, 8, 15, 17` (afrocuban) | 4–7 | hands together, **the LH doubles the montuno line** | **no** | two-hand doubled figure, no bass |
| `k-montuno-7, 9, 11, 16, 18` (afrocuban) | 5–8 | anticipated / band versions, both hands | partly (check: doubled figure or bass) | — |
| `k-montuno-19` (afrocuban) | 2 | bolero LH bass on 1 and 3 alone | partly | bass role alone |
| `k-montuno-20` (afrocuban) | 4 | bolero chord broken over the bass | yes (a) | — |
| `k-gospel-1…11, 13, 14` (soul) | 2–7 | both hands: plagal, inversions, walk-ups, 12/8 | yes (a / b) | — |
| `k-souljazz-1, 2, 4, 5` (soul) | 2–5 | LH-only guide tones / drop 2 in Charleston (chart `~comp/L`) | **no** | one-hand voicings, no bass |
| `k-souljazz-3, 6` (soul) | 4, 6 | `walk-lh`: LH walking bass alone (`chartDrills.ts:740-757`, no RH) | partly | bass role alone, no voicings |
| `k-souljazz-7` (soul) | 6 | shuffle with the band, LH | **no** | one hand with the band |

**Counts (93 steps):** 53 match (a) or (b); 28 do not (one hand with no bass, or a doubled figure); 5 hold the bass role alone; 2 are Solo-type; 5 `k-montuno` band steps need a closer look at their LH.

**Growth by level, against "bass, voicings and rhythm each grow":**
- **Bass line:**
  - In the current `comping` sub-area, it grows only inside style families: k-brazil surdo, k-organ half notes → walking, k-souljazz `walk-lh`.
  - The jazz bass-line ladder (walking, 10ths, stride) sits in Solo · `lefthand` (`accomp-2/8`, `k-lh-10`, `k-cadlib-7/13`).
  - So the jazz Comping area has no bass progression of its own.
- **Voicings:** there are progressions across families (`voicings`, `k-tune-1…5`: roots → guide tones → shells → rootless → drop 2), but nothing guarantees that Comping L(t) uses the voicings that Harmony teaches at L(t) (§3).
- **Rhythm:** `k-comp` and the chart rhythms (Charleston, reverse, anticipations, Red Garland) are LH-only. The improvisation stages carry their own LH rhythm ladder (`stageLadder.ts:40`: whole → half → Charleston → Charleston + push → pool), described as lagging Comping by two levels. No Comping-side table matches it.
- **One-hand comping:** "one-hand voicings with a bass player present" is the normal jazz-combo texture. It fits the owner's standards rule ("a comp chorus over bass and drums"). Whether it counts as Comping is an **open question** (§5, Q2).

---

## 3. The dependency chain as encoded today

### 3.1 Mechanisms that exist

| Mechanism | Where | Level of detail | Cross-area? |
|---|---|---|---|
| Offer ceiling = max(level, shownHW, rankHW, ready, placed − 1) + 1, **per area** | `gate.ts:94` (`areaCeiling`), `offerAreaOf` `:97` | area tier | no: each area reads only its own row |
| Explicit prerequisite edges | `graph.ts:151` (`harmonyFlow`, `harris`, `switching`, `ownerEdges`, `subEdges`, `canonEdges`) | item → item, keyed | **yes, item level only**; see 3.2 |
| Default chain inside a family | `graph.ts:157-158`, PM §15.3.1 | item → item, same family | no |
| R3 `combo`: from L4 one mastered combination item (base + Touch/Time axes held in the same take) | `levelReq.ts:349-363`, `:386-394`; COMBO_FROM 4 (`:31`) | per tier, the area's own sub-areas | concurrency inside one take, **not a level of another area** |
| `band` condition (Comping, Time) | `axisRank.ts:54-57`, SM §4.4 | per tier | no |
| `opensLater` (whole area waits) | `axisRank.ts:93`, `:214` | whole area | intended for chord-melody (SM §4.5); **no caller sets it** (grep: no assignment in `src/`) |
| Sub-area first levels by focus | `subAreas.ts:223` (`firstLevelOf`), `gatingSubs` `:251` | per sub-area | no |
| The improvisation LH ladder "lags the comping area by two levels" | `stageLadder.ts:29-40` | a fixed table by stage level | **nominal**: never reads the learner's Comping level |

### 3.2 Item edges that cross areas (the only real dependencies)

- **`k-cadlib-*`:** waits for `k-cadlib-29` (the ii–V–I in inversions) unless excepted (`graph.ts:88`). This covers `k-cadlib-7/11/13/19`, the four walking / stride steps filed in Solo · `lefthand`. It is a Harmony → (LH role) edge on 4 steps.
- **`subEdges`:** every item whose content holds substitution material waits for the plain ii–V–I (`graph.ts:151` `subEdges()`, `offer/subSpecs.ts`). This reaches some reharm and tune items in Comping and Solo.
- **No edge** points into `k-comp`, `voicings-11/14/17`, `k-tune-1…5`, `k-lh`, `k-tex`, `accomp`, `k-nola`, `k-brazil`, `k-gospel`, `k-organ` or `k-souljazz` from Harmony or Time. `EXPLICIT_FAMILIES` (`graph.ts:157`) lists only `k-montuno` and `k-indep` among the piano comping and solo families, and for in-family order only.

### 3.3 Per level: does Comping t require Harmony t and Time t?

| t | Comping gates? | Harmony ≥ t required? | Time ≥ t required? | What is required instead |
|---|---|---|---|---|
| 0–1 | no (`comping` first L2) | — | — | — |
| 2–3 | yes | **no** | **no** | its own items; `band` from T2 |
| 4–7 | yes | **no** | **no** | + R3: one combination take on a comping base of tier ≥ t − 2 holding 1 other axis (`K_REQ`, `levelReq.ts:29`) |
| 8 | yes | **no** | **no** | + R3 with 2 axes from 2 slots |

The same holds for Solo t. Nothing reads Comping, Improv or Repertoire levels.

### 3.4 Gaps, reversals and cycles

1. **Missing: Harmony → Comping and Time → Comping.** At every level, the area ceiling is the area's own.
2. **Missing: Comping → Solo and Improv/Repertoire → Solo.** The same holds at every level.
3. **Reversed:**
   - The LH role (`lefthand`) is filed in Solo and gates from L0, while `comping` gates from L2.
   - A learner is required to show the Solo-side LH role two levels before any Comping.
   - The owner's chain has Comping first.
4. **Double-measured:** the improvisation stages grade an LH voicing role, so a stage take measures Comping-type material inside Improv. Two consequences:
   - The LH voicing is graded in two areas.
   - Under the owner's chain (Improv → Solo's RH role), Improv's own level would already contain the LH role that Solo is meant to read from Comping.
5. **Potential cycle (in the owner's draft, not in code):** "Solo t opens on Repertoire ≥ t" combined with "a standard is learned = melody + comping" (SPEC-STANDARDS-LIBRARY v1.2 §12 item 2). For a jazz-only learner, the steps run in a circle:
   - Repertoire (standards) t needs a head with LH comping at t, which is Solo-type material at t;
   - that material opens only when Solo t is open;
   - Solo t opens only when Repertoire ≥ t, or Improv ≥ t.
   - So Improv is the only way out. To be settled in SPEC-SOLO-PIANO.
6. **Writable in today's machinery** (for the later spec, not a proposal):
   - a per-tier opening can be expressed in two places:
     - as the offer ceiling: clamp the area's `ceiling` in `offerAreaOf`;
     - as a rank condition: a new `AxisCondition` beside `combo` and `slow`, with a `TierCheck { source, met }` (`axisRank.ts:57-68`).
   - `opensLater` is whole-area only.

---

## 4. The style focus today

**The model (SPEC-STYLE-FOCUS §1–§4; `styleFocus.ts`):**
- `styleFocus[course] = { main, also[≤ 2] }` (`MAX_ALSO = 2`, `:20`).
- The default is `{ main: 'jazz', also: [] }` (`:23`).
- Every style is open from day one: focus changes weight, not access (§2).

**Where it acts:**

| Mechanism | Where | What it does |
|---|---|---|
| `STYLE_SHARES` 60 / 30 / 10 (main / also / rest) | `styleFocus.ts:114`, `styleWeight` `:149-160` | weights **style-tagged** content in the daily workout's style block, licks, improvisation band style, repertoire tab. `styleWeight(null) = 1`: untagged ("core") content is never weighted |
| `pathStyleRank` | `styleFocus.ts:268` | path order: null **or `jazz`** = core (rank 0), main 1, also 2, rest −1 (not pushed) |
| DA area shares by **style group** (jazz / classical / pop), blended 70 % main group + 30 % mean of the other groups | `areaMap.ts:377` (`DA_SHARES.keys`), `dailyAllocation.ts:27-30` (`styleGroupOf`), `:171-186` (`axesOf`) | the minutes per area: Comping 14 / 2 / 20, Solo 6 / 6 / 8, Improv 20 / 0 / 10, Repertoire 0 / 25 / 0 (jazz / classical / pop) |
| `firstClassical` | `subAreas.ts:49`, `:87`, `firstLevelOf` `:223` | **the only gate that depends on style**: comping required from L2, or L5 in a classical focus. No other sub-area has a classical (or jazz) first level |
| Repertoire level by style (owner 2026-12-15, STANDARDS §12 item 1, item 3) | spec only, not built | standards = a Repertoire sub-area for jazz learners, classical pieces for classical learners. The owner has since reopened this for SPEC-TRACKS |
| Style taster / exposure | `styleFocus.ts:394-444` | offers an unchosen style every 14 days |
| Readers | `dailyAllocation.ts`, `drills/todayPlan.ts`, `path.ts`, `ladderFacts.ts`, `practice/subGate.ts`, `practice/levelBar.ts`, `practice/keyState.ts`, `piece/whatNext.ts`, `repStyleGoal.ts`, `vocab.ts`, `aiTilt.ts`, `drills/drumStyleBlock.ts`, and UI (`Drills`, `ByKey`, `Path`, `Pieces`, `ImprovStudio`, `LickTrainer`, `SettingsScreen`, `StyleTaster`, …) | — |

**Facts that matter for SPEC-TRACKS:**
1. **Jazz is "core" twice over.** Untagged families are core, and `pathStyleRank` also treats `jazz` as core. That covers `accomp`, `k-lh`, `k-tex`, `k-harm`, `voicings`, `k-tune`, `k-cadlib` and `k-gig`. A classical-only learner is still served them with weight 1, and is **gated** on them:
   - `lefthand` from L0;
   - `melodychords` from L2, which holds only `k-tex-1` (a jazz texture) at L2;
   - Improv `lines` from L0 (`subAreas.ts:91`), with no classical first level.
2. **Tagging is inconsistent:**
   - `k-comp` is tagged `jazz` (weighted), while `voicings` and `k-lh` (also jazz) are core (unweighted).
   - The legacy `FamilyDef.style` values `both` / `jazz` / `classical` are ignored (`styles.ts:145`).
3. **Classical LH material is thin:**
   - `accomp-1` (Alberti, L1) and part of `accomp-10`, inside a jazz-flagged family;
   - `control-7` (melody over Alberti) in Touch.
   - No waltz-bass, broken-chord or march-bass LH ladder exists.
4. **Two weighting systems:** 60/30/10 over styles (content inside a block) and 70/30 over style groups (area minutes). They are not the same split.
5. **Gates and shares disagree for classical:**
   - The DA classical share of Improv is 0 %.
   - But Improv `lines` gates from L0 in every focus.
   - Comping's classical share is 2 %, and it gates from L5.

---

## 5. Measures that already exist (for a later independence signal)

These measures exist today. None of them is a two-role independence signal yet.

| Measure | Where | Per hand? |
|---|---|---|
| Onset deviation per onset (a chord = one onset, keyed `hand:beat`), then SD and the worst onset | `analyze.ts:812-823`; `DrillResult.timingSD` `types.ts:1129` | keyed by hand, but the SD is **pooled** over both hands |
| IOI evenness (CV of IOI errors) per hand | `analyze.ts:833-869`; `cvR` / `cvL` `types.ts:1143-1144` | yes |
| Hesitations: IOI ratio > 1.5 → a `gap` mark per note | `analyze.ts:846-856`, `:1123-1127` | ratio per hand; the count is pooled |
| Hands together: mean signed and mean absolute RH − LH Δ at shared onsets | `analyze.ts:871-884`; `handsMean` / `handsAbs` `types.ts:1146-1147`; factor `:1189-1199` | across hands |
| Improvised RH notes in an LH-comps-RH-improvises take (`freeAbove`), graded by rule cards | `analyze.ts:421-453`, `:487` | RH only |
| Free LH comping check (density, wrong hits per bar) | `soloPiano.ts:497` (`freeCompCheck`) | LH |
| Score features: hands' onset divergence, contour (contrary / oblique), cross-rhythm | `pieceDifficulty.ts:57-60`, `:192`, `:214-223` | material, not performance |
| Tempo-arc κ feature `hands` (onset divergence in the densest window) | `tempoArc.ts:27`, `:245-275` | material |
| Cross-rhythm served only from T7 | `crossRhythm.ts:13` | material |
| Improv continuation gap (window start → first note) | `stageMeasure.ts:160`, `:566-575` | RH line only |
| Stage LH graded by chord sets | `stageGen.ts:10`, `:293` | LH |

**Not measured today:**
- LH timing in windows of different RH density;
- LH dropped onsets while the RH is active;
- per-hand onset SD.

The SD would be a small split of `analyze.ts:812-821`.

---

## 6. Sources for a later left-hand ladder (checked this session)

| Source | What it shows | Verified? |
|---|---|---|
| Open Studio, "Solo Piano Basics: Medium Tempo" (openstudiojazz.com/courses/solo-piano-basics-medium-tempo/, fetched 2026-12-15) | Lesson order: Two-Note Shells → Three-Note Shells → Left-Hand Shuttle → Left Hand Bass – Right Hand Chords (each with workout and etude) | **verified** (order only; no app levels) |
| Open Studio, "Solo Piano Basics: Ballads" | Stride ballads → shared-hands fundamentals → repeated-quarter ballads → stop-start rubato | from `docs/research/SISKIND-SOLO-PIANO.md` A0 (fetched 2026-11-15); not re-fetched |
| Siskind, *Playing Solo Jazz Piano* (2nd ed. 2024) | Stride Ch. 1–4, stride-style comping 5–6, bass lines 7, thickened line 8, shared hands 9–16 | from the research doc (product page + free Ch. A/B PDFs, 2026-11-15) |
| ABRSM Jazz Piano Grades 1–5 | Improvisation sections offer "a simple LH vamp" with RH guide notes (pianodao.com/2026/01/30/abrsm-jazz-piano-solos/, a review, fetched 2026-12-15) | secondary only; the ABRSM syllabus text itself was not reached |
| LCME Jazz Piano technical requirements (lcme.uwl.ac.uk PDF, fetched 2026-12-15) | Scales and chords per grade (e.g. Grade 8 "Chords and voicing"); no left-hand comping or solo ladder | verified; not usable as an LH ladder |

No source sets app levels. Any level numbers given to these orders are a proposal.

---

## 7. Open questions for the owner (each with a default)

1. **The `lefthand` sub-area** (42 LH-alone steps): move all of them to Comping as a "left-hand role" sub-area, under the same id? *Default: yes, after SPEC-TRACKS.* Two knock-on effects:
   - Comping would gate from L0;
   - the DA shares move with it.
2. **One-hand comping with no bass** (LH-only shells or rootless, RH-only montuno, hit figures and doubled montuno lines: 28 steps): does it count as Comping, as "band comping" over a bass player, as the owner's standards rule implies? *Default: yes, as a third form beside (a) and (b).*
3. **Bass-alone steps** (`walk-lh`, bossa / bolero / surdo LH, 5 steps): keep them in Comping as the bass rung? *Default: yes.*
4. **Improvisation stages with an LH role** (60 stages): the LH grade either credits Comping, or the stage's LH becomes "rests or doubles". *Default: the RH rules keep crediting Improv; the LH grade stops counting in Improv. Decide in SPEC-SOLO-PIANO.*
5. **`jazz-8` (locked hands):** move to Improv? *Default: yes (the LH doubles).*
6. **`k-harm-1` (the melody alone):** *Default: stays as the first step of the k-harm ladder, with no independence credit.*
7. **`k-pop-6`:** it is Solo-type and its melody is app-generated. *Default: replace the tune with a songbook PD melody, then file it as Solo.*
8. **Solo L0–L1, which would be empty:** fill from written pieces, which needs a texture tag in the library, or from new classical and jazz LH-under-melody drills? *Default: written pieces, and their style follows SPEC-TRACKS.*
9. **Style tags:** tag the jazz "core" families (`accomp`, `k-lh`, `k-tex`, `k-harm`, `voicings`, `k-tune`, `k-gig`, `k-cadlib`) as `jazz`, so that a style choice can filter them? *Default: decide in SPEC-TRACKS; nothing changes before then.*
