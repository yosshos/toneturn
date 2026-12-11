# SPEC — Practice by sub-area: By topic as the full tree, By key across every sub-area, one Practice tile set (v1, 2026-12-11)

Doc status: canonical — proposal v1 for owner review (piano first, generic for ear, voice, guitar, drums, bass): By topic as the full area → sub-area → exercise → step tree, By key rotating across every key-based sub-area in a key round with an improvisation closer, one Practice tile set (Licks and Improvise into Drills, Encore a tool); not built. Reads with docs/PIANO-SUBAREAS.md v2, SPEC-SESSION-FRAME v2, SPEC-CONTENT-REGISTRY v1, SPEC-SPIRAL-PRACTICE, SPEC-PRACTICE-KEYS, SPEC-PRACTICE-IA-3; mockup docs/mock-practice-by-subarea.html (2026-12-11)

## תקציר בעברית

1. **היום.** במצב "לפי סולם" הסשן מגיע ל־325 מתוך 807 **שלבי התרגיל** (40%). מתוך 140 צירופים של **תת־תחום** × **דרגה** שיש בהם תוכן, הסשן לא נוגע ב־71. 46 מהם בתתי־תחומים שתלויים בסולם.
2. **תתי־תחומים שהסשן לא מגיע אליהם בכלל:** כל Touch (דינמיקה, איזון חלקי, ארטיקולציה, פדל), Time · pulse ו־subdivision, Solo piano · melody with chords, By ear · transposition. Improvisation · lines מופיע רק מדרגה 5.
3. **"לפי נושא" מציג את כל 807 שלבי התרגיל, אבל לפי משפחות** תחת 9 צ׳יפים ישנים. כ־185 שלבי תרגיל (23%) יושבים תחת צ׳יפ של תחום אחר. ל־Solo piano אין צ׳יפ בכלל.
4. **הצעה ל"לפי נושא":** עץ אחד: תחום → תת־תחום → תרגיל → שלב תרגיל. 21 תתי־תחומים (בלי Repertoire), 110 שורות תרגיל, וכל אחד מ־797 שלבי התרגיל מופיע פעם אחת עם הדרגה והסולמות שלו. העץ המלא בנספח.
5. **הצעה ל"לפי סולם":** סשן בסולם אחד בוחר משבצות **לפי תת־תחום**, בדרגה של הלומד באותו תת־תחום. "סבב סולם" הוא כמה סשנים ברצף באותו סולם, עד שכל תת־תחום שתלוי בסולם קיבל ביקור אחד. בדרך כלל 3–4 סשנים.
6. **הסשן לא נעשה אינסופי.** האורך נשאר לפי הדקות. יש 2–4 משבצות מתחלפות, ותרגיל חדש אחד לכל היותר בסשן. Touch ו־Time נכנסים כ**וריאציה** (דרישה נוספת על אותו תרגיל, למשל "קליק רק על 2 ו־4"): אחת לסשן, בלי משבצת נוספת.
7. **זיכרון ההישגים נשאר אחד.** הטמפו לא מתאפס במעבר בין "לפי סולם" ל"לפי נושא", כמו היום.
8. **אלתור בסולם:** משבצת סיום של 3–5 דקות, "לנגן על זה". בדרגות 0–1 זה רחפן (צליל קבוע ברקע) ופנטטוניקה. אחר כך ii–V–I בסולם (במינור iiø–V–i), ומדרגה 6 גם בלוז וצורות. לבלוז בדרגות 2–5 חסרים 2 **שלבי תרגיל**. היא נחשבת ל־Improvisation · lines.
9. **לא תלויים בסולם:** Sight-reading, By ear · play back, Repertoire, ואלתור על הרמוניה שלא נראתה מראש. הם לא נכנסים לסבב הסולם. מקומם ב"לפי נושא" ובאימון היומי.
10. **מסך Practice:** אני ממליץ לאחד. "תרגילים" נהיה המקום היחיד לכל מה שנמדד, כולל ליקים ואלתור. אריח Encore עובר לפס הכלים, כי הוא נשאר כלי ללכידת פראזה, והפראזות שלו מופיעות ב־Improvisation · vocabulary. אריח Improvise נכנס לתוך Improvisation. נשארים Repertoire, Drills, Games, Lessons ו־Progression of the day.
11. **באג שמצאתי:** 65 שלבי תרגיל בסשן נפתחים שתי דרגות או יותר לפני הדרגה של התוכן שלהם, למשל `k-odd-2` (דרגה 4) נפתח כבר למתחיל. הסיבה: הסשן פותח לפי דרגת הטכניקה, לא לפי התת־תחום.
12. **עבודה:** 10 חלקים, כ־85–130 שעות עבודה של סוכן. יש 10 שאלות, ולכל אחת ברירת מחדל. סוקר חיצוני מצא 12 חורים, וכולם תוקנו.

---

## 0. Terms

| Term | Meaning |
|---|---|
| **Level** (L0–L8; Hebrew דרגה) | the 0–8 rank. Nothing else is called a level here. |
| **Area / sub-area** (Hebrew תחום / תת־תחום) | the approved list (PIANO-SUBAREAS §1). Names stay **English in every UI language**. |
| **Drill step** (Hebrew שלב תרגיל) | one level of a family, e.g. `arpeggios-4`. It belongs to exactly one sub-area. |
| **Exercise** | new UI word: the steps of one family **inside one sub-area**, e.g. "Approach licks through the scale" inside Improvisation · vocabulary. It is a row in the By topic tree. A family that splits over 5 sub-areas (`k-sharm`) gives 5 exercises. |
| **Key-based sub-area** | one whose steps are learned per key and whose evidence counts per key (PIANO-SUBAREAS "key-based areas"). |
| **Rung** | a step built for one key inside the key session (`openKeyRungs`, `keyIndex.ts:668`). |
| **Slot** | one place in a session's rotating set (`select.ts`, 2–4 by minutes). |
| **Key round** | new: consecutive sessions in one key until every open key-based sub-area has had one visit in that key (§3.3). |
| **Variant** | a step played with one added Touch or Time demand (VAR v1). It credits only that demand's sub-area. |
| **Closer** | new: the session's last 3–5 minutes, improvising in the key (§3.5). |

## 1. Coverage today (measured)

**Probe.** A throwaway vitest file on this branch, deleted and not committed. It read:
- the appendix of PIANO-SUBAREAS (807 steps → sub-area, level, keys);
- `shownFamilies({instrument:'piano'})` (By topic);
- `keyFacet` over every generated drill (the key page);
- `ladderRungs` + `laterRungs` + `styleRungs` at tiers 0–8 (what the key session can serve);
- `openKeyRungs` in C major and C minor at each tier (what opens when).

All 807 steps are shown in By topic. No shown step is missing from the appendix.

### 1.1 Per sub-area

"Session" = the step can be a rung of the By key session. "Key page" = it is on a key's browse page (`KeyPage`), which lists but does not rotate. "Chips today" = the By topic chip its family sits under today (`drillAreaOf`, `src/ui/drillAreas.ts`).

| Sub-area | Steps | in 12 keys | Levels with steps | Session: steps | Session: levels served | Session: levels missing | Key page | Chips today |
|---|---:|---:|---|---:|---|---|---:|---|
| Technique · scales | 102 | 100 | L0–L8 | 40 | L0–L7 | L8 | 102 | technique 88, harmony 8, improv 5, comping 1 |
| Technique · arpeggios | 21 | 21 | L0, L2–L8 | 15 | L3, L4, L6, L7 | L0, L2, L5, L8 | 21 | technique 21 |
| Technique · fingers | 36 | 34 | L0–L8 | 20 | L1–L7 | L0, L8 | 30 | technique 36 |
| Technique · hands | 14 | 12 | L2–L8 | 11 | L2–L4, L6–L8 | L5 | 4 | technique 14 |
| Touch · dynamics | 7 | 7 | L2–L5 | **0** | — | L2–L5 | 7 | tone 7 |
| Touch · balance | 5 | 5 | L3, L4 | 3 | L3 | L4 | 3 | tone 3, technique 2 |
| Touch · articulation | 3 | 3 | L0, L1, L6 | **0** | — | L0, L1, L6 | 3 | tone 3 |
| Touch · pedal | 4 | 4 | L2, L4, L5 | **0** | — | L2, L4, L5 | 4 | tone 4 |
| Time · pulse | 2 | 2 | L2, L8 | **0** | — | L2, L8 | 2 | improv 2 |
| Time · subdivision | 6 | 6 | L2, L4–L6 | **0** | — | L2, L4–L6 | 0 | time 6 |
| Time · odd meters | 8 | 8 | L3–L8 | 4 | L4, L5, L7, L8 | L3, L6 | 7 | time 8 |
| Harmony · building | 76 | 76 | L0–L8 | 43 | L0, L1, L3–L8 | L2 | 76 | harmony 72, improv 3, technique 1 |
| Harmony · connecting | 144 | 144 | L0, L2–L8 | 62 | all | — | 144 | harmony 126, repertoire 12, improv 6 |
| Comping | 93 | 93 | L2–L8 | 39 | all | — | 93 | comping 70, repertoire 11, harmony 6, improv 5, technique 1 |
| Solo piano · left hand | 43 | 43 | L0–L8 | 8 | L2–L6 | L0, L1, L7, L8 | 43 | comping 37, harmony 5, repertoire 1 |
| Solo piano · melody with chords | 39 | 39 | L2–L8 | **0** | — | L2–L8 | 39 | comping 19, harmony 14, repertoire 4, improv 2 |
| Improvisation · vocabulary | 35 | 35 | L2–L8 | 27 | L3–L8 | L2 | 35 | repertoire 20, improv 12, harmony 3 |
| Improvisation · lines | 116 | 116 | L0–L8 | 52 | L5–L8 | **L0–L4** | 116 | improv 104, harmony 7, repertoire 5 |
| By ear · play back | 23 | 23 | L0–L8 | 1 | L4 | 8 levels | 23 | byear 23 |
| By ear · transposition | 1 | 1 | L4 | **0** | — | L4 | 1 | byear 1 |
| Sight-reading | 19 | 19 | L0–L8 | 0 | — | all (key-free, by design) | 17 | reading 15, technique 2, tone 2 |
| Repertoire · pieces | 10 | 1 | L0–L7 | 0 | — | out of scope | 9 | repertoire 9, technique 1 |
| **Total** | **807** | **792** | **140 cells** | **325 (40 %)** | **69 cells** | **71 cells** | **779** | |

(Repertoire · memory has no drill steps; it is a run mode of pieces.)

### 1.2 The gaps, as numbers

- **By key, steps:** 325 of 807 steps can be served (40 %). Without the key-free sub-areas (reading 19, play back 23, pieces 10) it is 324 of 755 (43 %).
- **By key, sub-area × level cells:** 140 cells hold steps. The session serves 69 and misses 71 (2 of the 46 below, pedal L2 and odd meters L3, are below their sub-area's first level and count toward no rank, so **44** matter for rank):
  - 25 are key-free by design (reading 9, play back 8, pieces 8);
  - **46 are key-based gaps.** 19 are Touch and Time (dynamics 4, balance 1, articulation 3, pedal 3, pulse 2, subdivision 4, odd meters 2). 27 are elsewhere: melody with chords 7, lines 5, left hand 4, arpeggios 4, fingers 2, scales 1, hands 1, building 1, vocabulary 1, transposition 1.
- **By key, whole sub-areas never served:** 7 of the 18 key-based sub-areas (dynamics, articulation, pedal, pulse, subdivision, melody with chords, transposition).
- **By topic:** every step is reachable, but by family under 9 old chips. About **185 steps (23 %)** sit under another area's chip: all of Solo piano (82, there is no Solo chip), 23 of vocabulary, 23 of comping, 18 of connecting, and 14 of scales, among others. The Repertoire chip holds `k-tune`, `k-gig`, `k-pop` and `k-keylick` (62 steps), and none of them is Repertoire any more.
- **Gating bug in the session.** A rung opens at the learner's **technique tier** (`openKeyRungs` `opensAt`, `rung.min`), not at the learner's level in the rung's own sub-area. **65 of 325 session steps open 2 or more levels below their content level.** Examples:
  - style rungs open by their index in the family (`styleRungTier`, `keyIndex.ts:420`): `k-odd-2` (content L4) and `k-souljazz-3` (L4) open at T0, and `k-organ-9` (L8) opens at T2;
  - `k-keylick-1…20` open at T0–T6 against content L3–L8.
  
  One rung opens late: `k-montuno-19`, at T5 against content L2.

### 1.3 Which sub-areas are key-based

| Kind | Sub-areas | Why |
|---|---|---|
| **Key-based, its own steps** | Technique: scales, arpeggios, fingers, hands · Harmony: building, connecting · Comping · Solo piano: left hand, melody with chords · Improvisation: vocabulary, lines (over changes in a known key) · Time · odd meters · By ear · transposition ("hear it in C, play it in A♭": the target key *is* the key) | 792 of 807 steps exist in 12 keys; the skill is fluency in each key |
| **Key-based through variants** | Touch: dynamics, balance, articulation, pedal · Time: pulse, subdivision | the demand rides on key material. Their native steps are few (2–7 each), and variants carry them (PIANO-SUBAREAS §4) |
| **Key-free** | Sight-reading · By ear · play back · Repertoire (pieces, memory) · Improvisation over unseen changes (fresh charts) | the evidence is first contact or a whole piece. Running them through 12 keys adds nothing, and fresh items must stay fresh (VAR §3) |

`k-first` steps with 1 key (4 at L0) stay in By topic only.

## 2. By topic: one tree, every step reachable

### 2.1 Shape

**Area → sub-area → exercise → drill step.** There are 10 areas, and 21 sub-areas without Repertoire. The exercises are 110 rows, plus 3 non-step rows (§2.3). The steps are 797 (807 minus the 10 Repertoire steps, which stay in Repertoire).

- **Area chips** replace the 9 family chips. They are Technique, Touch, Time, Harmony, Comping, Solo piano, Improvisation, By ear and Sight-reading. All is the default chip, and Mine (the drill creator) is the last. The names stay English in every locale.
- **The sub-area list** is a heading per sub-area. It shows the sub-area's level and readiness, and it lists the sub-area's exercises.
- **An exercise row** shows the family title, the level range (`L3–L8`, Hebrew `דרגה 3–8`) and the keys (`12 keys` / `no key` / `C only`). It carries the readiness bar and one state, per SESSION-FRAME §5A.2. Tapping it starts the topic coach at the learner's step, as `famCard` does today. A small icon opens the step list.
- **The step list** shows each step with its title, level and keys, and the step's own readiness. Steps above the learner's level are **shown and playable, never locked** (style-focus: no locks). They are tagged "above your level".
- **Order:** sub-areas in the PIANO-SUBAREAS §1 order. Exercises are ordered by their lowest level, then by family menu order.

### 2.2 The pure model (generic)

```ts
// src/engine/practice/subTree.ts (new, pure)
export interface TreeStep { id: string; level: number; keys: number | 'free'; title: T2 }
export interface TreeExercise { id: string /* `${family}@${sub}` */; family: string; title: T2; lo: number; hi: number; keys: number | 'free'; steps: TreeStep[] }
export interface TreeSub { id: SubAreaId; area: AreaId; keyBased: 'own' | 'variant' | 'free'; exercises: TreeExercise[]; extra: ('licks' | 'phrases' | 'studio')[] }
export function subTree(course: CourseId, shown: FamilyDef[]): TreeSub[];   // reads STEP_SUB (PIANO-SUBAREAS §6) only
```

- **Guard test** (`tests/subTree.test.ts`): every shown step except Repertoire appears exactly once, and no exercise is empty. The 807 − 10 = 797 count is pinned for piano.
- **Registry fit.** With SPEC-CONTENT-REGISTRY C1/C2, `STEP_SUB` becomes the `sub` field of each step's descriptor, and the tree is one more derived view.

### 2.3 Rows that are not drill steps (they join the tree, so "all exercises" is true)

| Sub-area | Row | Opens | Today it lives in |
|---|---|---|---|
| Improvisation · vocabulary | **Licks** (the library, `engine/licks.ts` `LICKS`, by level) | `LickTrainer` | the Drills hub's separate "Licks" group (`Drills.tsx:1507`) |
| Improvisation · vocabulary | **My phrases** (captured in Encore) | `EncoreRun` (every key) | the Encore tile |
| Improvisation · lines | **Over a band**: Phrasing, Vary it, Trading 4s, rule cards | `ImprovStudio` | the Improvise tile |

### 2.4 The full tree

The tree is generated from the probe, and it is the **Appendix**. Each family row lists its steps as `n Lx Nk`:
- `n` is the step number;
- `Lx` is the step's level;
- `Nk` is how many keys it has, `12k` meaning all 12.

## 3. By key: one key, every key-based sub-area, a bounded session

### 3.1 What stays

- **One achievement memory** (`achievement.ts`). The item ids carry the key, so a take counts the same from By key, By topic, the workout and the level test. The start is a notch under the last clean tempo (`RETURN_SHARE`), and **tempo never resets on switching**. Nothing about storage changes.
- **One spiral planner** (`spiral.ts`, key axis). A new slot is blocked until 2 clean takes (`ACQUIRE_CLEAN`), visits last 3 takes (`VISIT_TAKES`), and a return comes back a notch under where it left off.
- **One selection function** (`select.ts`): need, at most 1 brand-new element a session (`SELECT_NEW_MAX`), and the slots set by the minutes (`sessionSlots`: under 20 min → 2, under 40 → 3, else 4).
- **The warm-up scale** opens every session, and the **closing return** to the scale's speed stage stays.

### 3.2 What changes: candidates come per sub-area, at the learner's level in it

Today the session pulls rungs from content blocks (A, S, B, C, D, E, F, G, H, K, R) with fixed quotas (`per` in `keyLadderPicks`, `keyIndex.ts:1127`), gated by one technique tier. Proposed:

1. **Gate by sub-area level.** A step opens in the session when its content level is at most the learner's **gate level** in its sub-area + 1 (the "ready" tier, `owner-answers-2026-12-09`). It stays offered for review while its content level is at least the gate level − 2.
   - This replaces `rung.min` and `styleRungTier` for gating. Teaching order inside a sub-area stays the ladder order. It fixes the 65 early rungs (§1.2).
   - **Gate level** = the sub-area's own level when it has evidence. Otherwise it is seeded one step under the learner's **area** level, or the level-test placement, whichever is higher, so a strong player placed high is never served L0 (red team #2).
   - A sub-area **below its first level** (vocabulary, melody with chords, subdivision and transposition start at L2; odd meters and pedal at L4) opens its first step once the area level reaches first level − 1. A level of 0 there never shuts the sub-area forever (red team #1).
   - **The player's own captured licks stay exempt** from the gate, as today (`keyIndex.ts:704`).
2. **One candidate per key-based sub-area.** Each open key-based sub-area offers one step in this key as its candidate. The step is the most needed by `needOf` (weights unchanged), after the week-shortage order inside the sub-area: an acquired step short of its 2 visits this week comes first, so the week floor holds (red team #8).
   - The style focus (main / also / rest, today's `tierRank`) is kept as a `bonus` on the comping and left-hand candidates.
   - The spine stays a special case: the warm-up scale and the harmonised 3rds / triads / 7ths are the scales and building candidates while they are not acquired in this key.
   - **Lookup.** The sub-area of a rung is read from `STEP_SUB[rung.id]` (the step id), never from the built `key-<root>-…` level id (`keyIndex.ts:687`). Block G licks (`fam: 'licks'`) and Encore phrases map to Improvisation · vocabulary by rule (red team #6).
3. **Pick the set across sub-areas.** `pickSet` chooses the 2–4 slots from those candidates, with one added need term, the **key-round coverage**: a sub-area not yet visited in this key in the current round gains +0.25. That is less than "due for a measuring take" (+0.35), so finishing beats spreading.
4. **No two slots from one sub-area** in a session, unless fewer than `slots` sub-areas are open (a beginner at L0 has 7).

### 3.3 The key round: "every sub-area in every key" without an endless session

- **Definition.** A key round in key K is open from the first session in K until every open key-based sub-area (own steps) has had ≥ 1 visit in K. Then a new round starts.
- **Derived, not stored.** It comes from item states: the latest `last` per (key K, sub-area), compared with the round start (the first session in K after the previous round closed). The round start is the one new field, `keyRound[K] = startedAt`, in the drills settings that sync. That is one number per key.
- **Expected length.** The figures below assume the open sub-areas from the probe, 2–4 slots plus the warm-up scale, and steps the learner has **already acquired in another key**. Such a step is not "brand-new" (the achievement memory carries across keys, `CARRY_KEYS`), so `SELECT_NEW_MAX` does not slow the round.

| Learner | Open key-based sub-areas (own steps) | Slots (30 min) | Sessions per key round |
|---|---:|---:|---:|
| L0–L1 | 7 (scales, arpeggios, fingers, building, connecting, left hand, lines) | 2 (beginner) + scale + closer | 3 |
| L3 | 13 (+ hands, comping, melody with chords, vocabulary, odd meters, transposition) | 3 + scale + closer | 4 |
| L5+ | 13 | 4 + scale + closer | 3 |

  - The scale counts as the scales visit and the closer (§3.5) as the lines visit, so after a round's first session only the slots add new sub-areas.
  - **First key ever.** When every step is new everywhere, at most 1 new element a session and `ACQUIRE_CLEAN` slow the first round. An L0 learner needs about 5–7 sessions, an L3 learner about 8. That is the right pace for first exposure (SPIRAL D1), and the harness checks it (§3.8 a).
- **What fills a chip.** A visit is `VISIT_TAKES` takes on the sub-area's step in K, or its acquisition (2 clean takes). A single take in a 3-minute session fills nothing (red team #12).
- **A stale round restarts.** A round with no session in K for 14 days starts again (a forgetting trigger, which is where calendar time is allowed). A returner after 3 months starts a fresh round.
- **Weekly floor kept.** `SELECT_WEEK` (every open element twice a week) is kept for elements already acquired in K. The key round adds breadth across sub-areas, and the week floor keeps depth.
- **Not endless:**
  - the session's length is the minutes the learner chose, as today;
  - slots are capped at 4;
  - there is at most 1 new element a session;
  - a round that cannot close in 6 sessions in K (rare: a sub-area with no step at the learner's level) drops that sub-area from the round and logs it as a content gap.

### 3.4 Touch and Time in the key: variants, one per session

- **Variants only.** Touch (dynamics, balance, articulation, pedal) and Time (pulse, subdivision) enter as a **variant on a slot already in the set**, never as an extra slot. Examples: the arpeggio visit with "crescendo up, diminuendo down", or the comping visit with "click on 2 and 4".
- **Which base.** A variant goes only on a base that fits it (PIANO-SUBAREAS §4 musical-fit table). Examples: never pedal on a scale, never staccato on a voice-leading drill.
- **One per session.** VAR §4 allows one variant item per round. The variant's sub-area is chosen by the same coverage term, so over a round each Touch / Time sub-area at the learner's level gets its turn in K.
- **Native steps.** Touch and Time steps that exist in 12 keys (`k-odd`, `k-pedal`, `control` dynamics) are ordinary candidates of their sub-area. They fill their chip only when the input can measure them. On the microphone, dynamics, balance and pedal are "not measured" (PIANO_AUDIT A2, `pianoMicHiddenLevels`): they are left out of the round, never counted as a content gap (red team #10).
- **Variant takes.** A variant take is stored under the variant's own item id (VAR v1), never under the base item. It moves neither the base item's tempo nor its `cleanBpm`, and it fills only the variant's sub-area chip (red team #9).
- **Dependency.** This needs VAR v1 built. Until then (Q9), only the native steps take part.

### 3.5 Improvisation in the key: the closer

**What it is.** The last 3–5 minutes of a session of ≥ 20 min, before the closing scale return. It applies what the session just played, in K:

| Learner level in Improvisation · lines | Closer in key K (major / minor) | Generator today | Grading today |
|---|---|---|---|
| L0–L1 | improvise over a K drone: play, rest, answer | `k-impro-1` (L0), `k-impro-2` (L1) | `k-impro` analysis |
| L2–L3 | ii–V–I guide tones in K; drone in the mode; call and response between the hands | `jazz-1` (L2), `k-impro-3…7` (L2–L3), `harris-2…5` (L2–L3) | guide-tone and chord-tone rules |
| L4–L5 | improvise over ii–V–I in K (minor: iiø–V–i): guide tones, approach notes, Harris rules, the session's lick inside it | `k-solo-1` (L4), `harris-7` (L4), `k-solo-2/3` (L5), `k-vocab-4/5` (L4–L5) | rule analysis (`improvRules`) |
| L6–L8 | blues and forms in K, the brothers, enclosures, triad pairs, a tune section whose home key is K | `jazz-6/7`, `k-ctx`, `k-solo-4+`, `k-tpair`, `k-tune` (L6–L8) | as above |

**Content gap.** There is **no blues lines step below L6** (`jazz-6` is L6). A "12-bar blues in K" closer at L2–L5 needs 2 new steps (L2 and L4) in the `jazz` blues kinds. They go to PIANO-SUBAREAS §5 (lines) and are not assumed here (red team #3).

**How it works:**
- It is a **step of Improvisation · lines** at the learner's level in that sub-area. Its takes go into the same achievement memory, and it counts as the lines visit in K for the key round.
- **The lick used.** When the session had a vocabulary slot, the closer's brief names that lick ("use approach lick 2 into the V"). This is the bridge from vocabulary to lines, using the existing `UseIt` (`LickTrainer.tsx`) and `lickImprovChart` (`engine/lickImprov.ts`).
- **Short sessions.** Under 20 min, the closer is an ordinary lines candidate, with no reserved time.
- **No double lines.** When the closer is on, lines is not offered as a slot in the same session (red team #11).
- **Fresh charts stay out.** A take over an *unseen* chart is key-free (§1.3) and stays in By topic and the workout.
- **No new music.** All four rows reuse generators that exist, and the progressions are formulas, not compositions (no-claude-composed-music).

### 3.6 Key-free sub-areas and By key

- **Sight-reading and Repertoire** never enter the key session.
- **By ear · play back** keeps block R (call and response in the key). It is an optional candidate at most once per round, and it is **credited to play back, not counted per key**.
- **By ear · transposition** is key-based: "hear it in C, play it in K". It joins as a normal candidate once its steps exist (PIANO-SUBAREAS §5: 6 new steps).

### 3.7 ENTRY / EXIT (SESSION-FRAME)

ENTRY gains one block under the chart, the **key round**: one chip per open key-based sub-area in K. Each chip is in one of three states:
- done this round (filled);
- today (outlined);
- waiting (hairline).

The chips use the same fill-and-pattern language as the unit map, never hue alone. Names stay English. EXIT marks the chips that the session filled. Nothing else in the frame changes.

### 3.8 Proof before done (harness)

A simulation over 4 learner profiles (L0, L3, L5, L8 by sub-area, with uneven profiles too) × 30 sessions:

| Test | Pass condition |
|---|---|
| (a) key round | every key round closes in ≤ 5 sessions (≤ 6 for L0) |
| (b) no starving | no open key-based sub-area goes > 2 rounds without a visit |
| (c) session length | the session never exceeds its minutes + 2 |
| (d) tempo carry-over | for an item played in By topic, then in By key, the start tempo = `reachedBpm` × `RETURN_SHARE` |
| (e) gating | no step opens above sub-area level + 1 |

The challenge must still rise when the rank lags (challenge-rises-without-rank). The owner's own key log is replayed through the new picker (piece-coach-no-stall rule, applied to keys).

## 4. Practice screen: one tile set

### 4.1 Today (keys)

| Group | Today | Problem |
|---|---|---|
| **Play** | Repertoire, Improvise | Improvise (`ImprovStudio`: phrasing, vary it, trading 4s) is Improvisation · lines practice outside the tree |
| **Train** | Drills ("By exercise or by key · licks included"), Encore (the `licks` row's card), Games | licks sit in a separate group inside Drills (`Drills.tsx:1507`); Encore is both capture and the 12-key run of a phrase |
| **Study** | Lessons, Progression of the day | — |
| **Tools strip** | Metronome, Chord builder, Slow down, All tools | — |

The Classical library sits inside Repertoire (`classicalTab`), and Exams shows only with exam prep. Neither changes here.

### 4.2 Recommended (unify)

| Group | Tiles | What changes |
|---|---|---|
| **Play** | **Repertoire** (pieces, library, charts, My song: unchanged) | Improvise leaves this group |
| **Train** | **Drills**: "By key · By topic · every exercise but pieces" · **Games** | Drills holds licks (vocabulary), My phrases and the Over-a-band studio (lines) as rows of the tree. The Licks group in the hub is removed |
| **Study** | Lessons · Progression of the day | — |
| **Tools strip** | **Encore** (capture a phrase), Metronome, Chord builder, All tools | Encore becomes a tool, with the mic icon first in the strip. Slow down moves into All tools (Q1) |

**Ear.** In the piano course, By ear (play back, transposition) is a pair of sub-areas inside Drills. The Ear course keeps its own Practice until its turn (§6).

**Old addresses** land in the new places, rewritten in place so Back never lands on the old one (as `legacyPracticeHash` does):
- `#/improv` opens Drills › By topic › Improvisation › Over a band;
- the Encore address opens the Encore tool;
- the Licks group anchor opens Improvisation · vocabulary.

The palette keeps the old names as aliases ("Licks", "ליקים", "Improvise", "אלתור").

### 4.3 Why unify, and the cost of each

| | **Unify (recommended)** | **Separate (keep tiles, add the tree inside Drills)** |
|---|---|---|
| One place per material | yes. A lick is reachable only from vocabulary (and the key session) | no. A lick is reachable from Drills › Licks, vocabulary, and the Encore tile, which is three entrances (no-two-layers) |
| "By topic lists ALL exercises" | true | false: the Improvise studio and the licks library would sit outside the tree |
| Progress reads the same | the sub-area row's readiness = what the area rank counts | the tiles show different numbers for the same skill |
| Learner effort | 3 tiles + tools; one more tap to reach licks (Drills › Improvisation) | 5 tiles; licks one tap closer |
| Build cost | about 8–12 h on top of the tree: nav registry, courseRows for keys, guitar and bass, redirects, palette aliases, navSync and e2e, screenshots | about 2–3 h on top of the tree (the tree only) |
| Risk | old muscle memory ("where are my licks?") is covered by the aliases and a one-time "Licks moved to Drills › Improvisation" note | lasting duplication: every later spec has to say which entrance counts |

**Encore stays a tool, not a tile.** Capture is a utility you open at any moment: at the piano, from a recording, or from the Encore button on a take. Practising the captured phrase is vocabulary practice, and it happens in the tree and in the key session (block G already plays the player's own licks in the key).

## 5. Mockup

The mockup is `docs/mock-practice-by-subarea.html`, with phone (390 px) and desktop (1280 px) views in English and Hebrew. Its tokens come from `src/studio.css` / `src/studio-chrome.css` (c2 tiles, rows, tabs, the one accent).

| Screen | Phone | Desktop |
|---|---|---|
| Practice after the change | 1 | a 3-column tile grid |
| Drills › By topic: area chips, sub-area headings, exercise rows (level range, keys, readiness) | 2 | two panes: the tree, and the sub-area page |
| By topic › Improvisation · vocabulary (with Licks and My phrases rows) | 3 | the right pane of the two panes |
| By key, A♭ major ENTRY: today's slots by sub-area, the variant tag, the closer, key-round chips | 4 | two panes: the plan, and the key round |

The screenshots are in `ia-shots/` in the session scratchpad (not committed).

## 6. Generic: the other courses (owner order)

The same three pieces apply to every course. Only the tables differ:
- the sub-area tree from `STEP_SUB`;
- the key round over key-based sub-areas;
- the one tile set.

| Course | Key-based sub-areas | By key | By topic | Notes |
|---|---|---|---|---|
| **Ear** (next) | degree hearing, function in a key, sung degrees | **"By tonal centre"**: a session in one key's degrees (the same key round, the candidates from `TOPIC_GEN` topics that take a key) | the tree from the Ear sub-areas over topic levels | most Ear topics are key-free; By key is optional and offered only when ≥ 3 key-based sub-areas exist |
| **Voice** | sung scales, arpeggios, intervals in a key, songs in a key | a session in one key, within the voice range (`voiceRange`) | the tree | Touch becomes Expression & control (voice-2 decisions) |
| **Guitar** | as piano, plus positions | as piano. Positions rotate inside the key (CAGED) | the tree | the `g-` facet table is already there (`FAMILY_FACETS`) |
| **Drums** | none | **none**: By topic only (as today: `drums` hides the switch) | the tree | "by key" has no meaning; a later "by feel" axis is out of scope. Its Improvise tile (fills, solos, trading fours) folds in only once drums has an Improvisation sub-area; until then it stays |
| **Bass** | as piano (lines, walking, grooves in a key) | as piano | the tree | standards rotate by offset (`BASS_STD`) |

## 7. Build chunks (agent-hours; ranges are honest, past estimates ran 4–7× long)

| # | Chunk | Depends on | Estimate |
|---|---|---|---|
| B0 | `STEP_SUB` + sub-area ids (PIANO-SUBAREAS §6). It is listed here only as the prerequisite and is owned by that spec | — | (8–12 h, there) |
| B1 | `subTree` pure model + guard test (797 steps, each once) | B0 | 3–5 h |
| B2 | By topic UI: area chips, sub-area headings, exercise rows with the SF tile (readiness, one state), the step list, the "above your level" tag; Licks group → vocabulary; he + en screenshots, textFit sweep | B1, SF chunk 3 | 10–16 h |
| B3 | Key session: sub-area gating with the gate-level seed (fix the 65 early rungs), one candidate per sub-area, the coverage term, `keyRound` start; remove the block quotas. **Every caller moves together:** `keyMatrix.ts` (rank and coverage), `stages.ts` `keySessionLadder`, `offer/registry.ts`, `PracticeKeys.tsx`. The device-local `rotLast` stamps (`storage/keyRotLast.ts`) fold into `keyRound` and are deleted (no two layers) | B0 | 14–20 h |
| B3a | Rungs for the families the session cannot build today (482 steps). Melody with chords, left hand L0–L1 / L7–L8, the lines L0–L4 steps, transposition and the native Touch steps become `LadderRung` rows built from `STEP_SUB`, each checked in one key and in all 12 | B0 | 10–16 h |
| B4 | Harness §3.8 (4 profiles × 30 sessions, tests a–e) + replay of the owner's key log | B3 | 6–10 h |
| B5 | Closer: the 4 closer rows in K, wired to the existing generators and graders; the lick named in its brief | B3 | 10–16 h |
| B6 | Touch / Time variants in the key session (one per session, fit table) | B3, VAR v1 built | 6–10 h |
| B7 | Practice tiles (unify): navRegistry / courseRows for keys, guitar, bass; Encore to tools; redirects; palette aliases; navSync, e2e; screenshots | B2 | 8–12 h |
| B8 | SF ENTRY / EXIT key-round chips | B3, SF chunk 3 | 3–5 h |
| B9 | Review round (1 code round, lean-review) + sweep tests per principle (every activity kind) | all | 6–10 h |
| | **Total (B1–B9 with B3a)** | | **≈ 76–120 h**; with B0, **≈ 85–130 h** |

**Order:** B1 → B2 (By topic is visible and cheap), with B3 → B3a → B4 in parallel, then B5, B7, B8, B6 (B6 waits for VAR), and B9 last. Max 3 heavy jobs at a time.

## 8. Open questions for the owner (each with my default)

| # | Question | My default |
|---|---|---|
| Q1 | Encore moves to the tools strip, and Slow down moves into All tools. OK? | Yes |
| Q2 | Does the Improvise tile fold into Drills › Improvisation (as "Over a band")? | Yes |
| Q3 | A key round = every key-based sub-area once in that key, over about 3–4 sessions. Or every session touches all of them (sessions of 60+ min)? | The round (3–4 sessions) |
| Q4 | The improvisation closer: on by default in sessions of ≥ 20 min, 3–5 min long? | Yes, 4 min |
| Q5 | Gate key-session steps by the learner's level in **that sub-area** (approach licks then open at vocabulary L2+, later than today's T0)? | Yes, with lick 1 re-tiered to L2 (PIANO-SUBAREAS §5) |
| Q6 | Sight-reading in By key (a reading item in K's key signature, not counted per key)? | No: By topic and the workout only |
| Q7 | By ear · play back in By key (call and response in K, at most once per round)? | Yes, optional, credited to play back only |
| Q8 | In By topic, show steps above the learner's level? | Yes, all shown and playable, tagged "above your level", never locked |
| Q9 | Before VAR v1 is built, do Touch / Time in By key wait, or do the native steps run alone? | Native steps only until VAR v1 |
| Q10 | Retire the old Repertoire chip in Drills (`k-tune`, `k-gig`, `k-pop`, `k-keylick` go to their sub-areas)? | Yes: it follows the approved mapping |

## 9. Completeness check (spec-check)

**Step 0, the resolution gate.** This spec changes no threshold or pass rule. It changes which steps a session offers, and when. The learner-facing deltas:
- the 65 early rungs stop being offered 2–6 levels too soon;
- 7 sub-areas the key session never served get practice in every key;
- the cost is ≈ 85–130 agent-hours (§7).

The safety nets are the spaced review and the promotion round, which still decide levels. Nothing here changes how a take is scored. `churn.py` is not in this worktree; run it before B3 is built.

| # | Item | Answer |
|---|---|---|
| 1–5 | Evidence, pass rule, memory, tier mapping, ready → round → level | **Unchanged.** Every take goes through the one engine (`applyTake`, `itemPass`, `creditOf`, `promote()`). This spec only selects. Variants use VAR v1's own ids (§3.4). |
| 6 | Challenge rises while rank lags | gate level + 1 plus the stretch climb (unchanged); harness §3.8 |
| 7 | Courses | §6: all six named; drums has no By key, by design |
| 8 | Modules | key session and By topic: changed. Workout drill blocks: the same picker on the key axis, which inherits the sub-area gate. Licks and Encore: rows in vocabulary (§2.3). Piece coach, level test, rounds, My song, games: untouched |
| 9 | Inputs | the mic filter on Touch (§3.4); "not measured", never guessed |
| 10 | Day 1 | 7 open sub-areas and a 2-slot session. The By topic tree shows every row (no zeros: SF no-discouraging-zeros, "New" state) |
| 11 | Returner | a round restarts after 14 days; the tempo carries from the achievement memory |
| 12 | Strong player | gate level seeded from area level or placement (§3.2) |
| 13 | Teacher | n/a: a teacher's assignment ("exactly this", SPIRAL D4) bypasses the picker as today |
| 14 | Reload / device | `keyRound` syncs with the drills settings; the spiral state is saved with the run as today |
| 15 | Gaming | a chip needs a full visit or an acquisition (§3.3); tiny sessions fill nothing |
| 16 | Wrongly held back | gate seeding and first-level rule (§3.2); mic exclusions (§3.4) |
| 17 | Constants | +0.25 coverage term, 6-session round drop and 14-day restart are **guesses**; calibrate in harness B4 and from the first real-user rounds |
| 18–19a | Display | the mockup has 4 phone screens at 390 px and 3 desktop frames at 1280 px, en and he, with real family titles and the longest sub-area names, reviewed for overflow and RTL. A 320 px pass belongs to B2 |
| 20 | No two layers | deleted: the Drills Licks group, the Improvise tile (keys), the Encore tile, the block quotas `per`, `rotLast`, the old area chips and `REPERTOIRE` set in `drillAreas.ts` |
| 21 | Amendments | below |
| 22 | Owner principles | one engine two axes, no locks, licks into Drills, Encore stays, timing cue, no Claude-composed music, sessions not days (except the forgetting restart), area names English |

**Red team.** One round, with a fresh agent that had only the spec and the code. It found 12 findings: 3 blockers, 7 major and 2 minor. All 12 are fixed in this version (marked "red team #n"), and 0 blockers remain. The adversarial simulation (§2 of the checklist) belongs to B4: it needs the built picker, because a copy of it would test nothing.

## 10. Amendments to other specs (when approved)

- **SPEC-PRACTICE-IA-3 / navRegistry** (`PRACTICE_GROUPS`): the keys rows lose `licks` and `improv` (§4.2).
- **SPEC-SESSION-FRAME §5A**: By topic rows become exercise rows; the key round block joins ENTRY (§3.7).
- **SPEC-PRACTICE-KEYS / SPEC-KEY-SESSION**: the block quotas give way to sub-area candidates (§3.2).
- **PIANO-SUBAREAS §5**: + 2 blues lines steps (L2, L4) for the closer.

---

## Appendix: the By topic tree (piano, generated, 797 steps + 3 non-step rows)

**Format.** Each line is one **exercise**, the steps of one family inside one sub-area:
- the family title and its id;
- the number of steps;
- each step as `n Lx Nk`, where `n` is the step number in the family, `Lx` the level, and `Nk` the keys (`12k` = all 12).

It was generated from the probe over PIANO-SUBAREAS v2's appendix, ordered by lowest level. Repertoire · pieces is listed for completeness and is **not** in By topic. The non-step rows (§2.3) are Licks and My phrases under vocabulary, and Over a band under lines.

### Technique

**Technique · scales** (102 steps, L0–L8)

- First steps at the piano (`k-first`, 2): `3` L0 1k · `4` L0 1k
- Scale harmonization and borrowing (`k-sharm`, 8): `3` L0 12k · `4` L0 12k · `1` L2 12k · `2` L2 12k · `5` L3 12k · `6` L3 12k · `45` L3 12k · `46` L3 12k
- Scales (`scales`, 40): `1` L0 12k · `2` L0 12k · `3` L1 12k · `17` L1 12k · `4` L2 12k · `5` L2 12k · `6` L2 12k · `7` L2 12k · `15` L2 12k · `16` L2 12k · `18` L2 12k · `28` L2 12k · `37` L2 12k · `11` L3 12k · `20` L3 12k · `29` L3 12k · `8` L4 12k · `13` L4 12k · `19` L4 12k · `21` L4 12k · `22` L4 12k · `9` L5 12k · `24` L5 12k · `26` L5 12k · `35` L5 12k · `10` L6 12k · `14` L6 12k · `31` L6 12k · `32` L6 12k · `33` L6 12k · `36` L6 12k · `38` L6 12k · `12` L7 12k · `39` L7 12k · `40` L7 12k · `23` L8 12k · `25` L8 12k · `27` L8 12k · `30` L8 12k · `34` L8 12k
- Barry Harris (`harris`, 3): `25` L2 12k · `1` L5 12k · `26` L6 12k
- Switching scales (`k-switch`, 7): `1` L2 12k · `2` L3 12k · `3` L3 12k · `4` L4 12k · `5` L4 12k · `6` L5 12k · `7` L6 12k
- Finger independence (`fingers`, 2): `7` L3 12k · `8` L4 12k
- Jazz lines (`jazz`, 2): `3` L3 12k · `5` L5 12k
- Modes on a root (`k-modes`, 11): `3` L5 12k · `1` L8 12k · `2` L8 12k · `4` L8 12k · `5` L8 12k · `6` L8 12k · `7` L8 12k · `8` L8 12k · `9` L8 12k · `10` L8 12k · `11` L8 12k
- Gospel piano (`k-gospel`, 1): `12` L6 12k
- Melodic & harmonic minor modes, symmetric scales (`k-mmhm`, 26): `1` L8 12k · `2` L8 12k · `3` L8 12k · `4` L8 12k · `5` L8 12k · `6` L8 12k · `7` L8 12k · `8` L8 12k · `9` L8 12k · `10` L8 12k · `11` L8 12k · `12` L8 12k · `13` L8 12k · `14` L8 12k · `15` L8 12k · `16` L8 12k · `17` L8 12k · `18` L8 12k · `19` L8 12k · `20` L8 12k · `21` L8 12k · `22` L8 12k · `23` L8 12k · `24` L8 12k · `25` L8 12k · `26` L8 12k

**Technique · arpeggios** (21 steps, L0–L8)

- Arpeggios (`arpeggios`, 21): `1` L0 12k · `4` L2 12k · `5` L2 12k · `7` L2 12k · `3` L3 12k · `8` L3 12k · `10` L3 12k · `11` L3 12k · `2` L4 12k · `6` L4 12k · `9` L4 12k · `12` L4 12k · `15` L4 12k · `16` L4 12k · `20` L4 12k · `21` L4 12k · `14` L5 12k · `17` L6 12k · `18` L6 12k · `19` L7 12k · `13` L8 12k

**Technique · fingers** (36 steps, L0–L8)

- Finger independence (`fingers`, 16): `1` L0 12k · `2` L0 12k · `3` L1 12k · `4` L2 12k · `5` L2 12k · `6` L2 12k · `15` L2 12k · `16` L4 12k · `9` L5 12k · `17` L5 12k · `10` L6 12k · `11` L6 12k · `18` L6 12k · `12` L7 12k · `13` L7 12k · `14` L8 12k
- First steps at the piano (`k-first`, 4): `1` L0 1k · `2` L0 1k · `5` L0 12k · `6` L0 12k
- Hand independence (`k-indep`, 5): `1` L1 12k · `9` L1 12k · `3` L2 12k · `10` L2 12k · `2` L3 12k
- More in the key: octaves, leaps, canon, ostinato (`k-keyx`, 4): `1` L3 12k · `4` L3 12k · `6` L3 12k · `2` L4 12k
- Advanced (`advanced`, 7): `1` L5 12k · `9` L5 12k · `4` L6 12k · `5` L6 12k · `3` L7 12k · `8` L7 12k · `10` L7 12k

**Technique · hands** (14 steps, L2–L8)

- More in the key: octaves, leaps, canon, ostinato (`k-keyx`, 4): `5` L2 12k · `3` L3 12k · `7` L3 12k · `8` L7 12k
- Hand independence (`k-indep`, 6): `6` L3 12k · `11` L3 12k · `4` L4 12k · `5` L5 12k · `8` L6 12k · `13` L8 12k
- Advanced (`advanced`, 4): `2` L4 1k · `6` L7 12k · `7` L8 11k · `11` L8 12k


### Touch

**Touch · dynamics** (7 steps, L2–L5)

- Control (`control`, 7): `3` L2 12k · `4` L2 12k · `5` L2 12k · `13` L3 12k · `14` L3 12k · `15` L4 12k · `16` L5 12k

**Touch · balance** (5 steps, L3–L4)

- Control (`control`, 3): `6` L3 12k · `8` L3 12k · `7` L4 12k
- Hand independence (`k-indep`, 2): `7` L3 12k · `12` L3 12k

**Touch · articulation** (3 steps, L0–L6)

- Control (`control`, 3): `1` L0 12k · `2` L1 12k · `9` L6 12k

**Touch · pedal** (4 steps, L2–L5)

- Control (`control`, 1): `10` L2 12k
- Pedalling (`k-pedal`, 3): `1` L2 12k · `2` L4 12k · `3` L5 12k


### Time

**Time · pulse** (2 steps, L2–L8)

- Bebop vocabulary (`k-vocab`, 2): `1` L2 12k · `10` L8 12k

**Time · subdivision** (6 steps, L2–L6)

- Rhythm & meter (`k-rhythm`, 6): `1` L2 12k · `3` L2 12k · `2` L4 12k · `5` L4 12k · `6` L5 12k · `7` L6 12k

**Time · odd meters** (8 steps, L3–L8)

- Rhythm & meter (`k-rhythm`, 1): `4` L3 12k
- Odd meters in jazz: 7/8 and 9/8 (`k-odd`, 7): `1` L4 12k · `2` L4 12k · `3` L5 12k · `4` L6 12k · `5` L6 12k · `6` L7 12k · `7` L8 12k


### Harmony

**Harmony · building** (76 steps, L0–L8)

- Scale harmonization and borrowing (`k-sharm`, 40): `7` L0 12k · `8` L0 12k · `11` L1 12k · `12` L1 12k · `9` L3 12k · `10` L3 12k · `57` L3 12k · `58` L3 12k · `13` L4 12k · `14` L4 12k · `43` L4 12k · `44` L4 12k · `53` L4 12k · `54` L4 12k · `15` L5 12k · `16` L5 12k · `47` L5 12k · `48` L5 12k · `49` L5 12k · `50` L5 12k · `51` L5 12k · `52` L5 12k · `59` L5 12k · `62` L5 12k · `17` L6 12k · `18` L6 12k · `35` L6 12k · `55` L6 12k · `56` L6 12k · `60` L6 12k · `61` L6 12k · `63` L6 12k · `64` L6 12k · `33` L7 12k · `34` L7 12k · `36` L7 12k · `40` L7 12k · `41` L7 12k · `26` L8 12k · `39` L8 12k
- First steps at the piano (`k-first`, 1): `10` L1 12k
- One note, many chords (`k-ctone`, 5): `1` L2 12k · `2` L4 12k · `3` L6 12k · `4` L7 12k · `7` L8 12k
- LH voicings and changes (`voicings`, 7): `2` L2 12k · `3` L2 12k · `4` L3 12k · `7` L5 12k · `8` L6 12k · `9` L6 12k · `16` L8 12k
- Jazz piano harmony (`k-reharm`, 5): `1` L3 12k · `3` L5 12k · `8` L8 12k · `10` L8 12k · `22` L8 12k
- Jazz lines (`jazz`, 1): `4` L4 12k
- Barry Harris (`harris`, 2): `9` L5 12k · `10` L5 12k
- Colours of the diminished (`k-dimcol`, 7): `1` L5 12k · `2` L6 12k · `3` L7 12k · `4` L7 12k · `5` L8 12k · `6` L8 12k · `7` L8 12k
- Barry Harris harmony (`k-sixdim`, 6): `1` L6 12k · `4` L7 12k · `6` L8 12k · `7` L8 12k · `13` L8 12k · `14` L8 12k
- Theory you play (`k-theory`, 2): `2` L7 12k · `3` L8 12k

**Harmony · connecting** (144 steps, L0–L8)

- Cadences (`cadences`, 16): `1` L0 12k · `3` L0 12k · `11` L0 12k · `2` L2 12k · `6` L2 12k · `7` L2 12k · `8` L2 12k · `4` L4 12k · `14` L4 12k · `9` L5 12k · `10` L5 12k · `15` L5 12k · `5` L6 12k · `12` L6 12k · `16` L6 12k · `13` L7 12k
- Cadence charts (`k-cadlib`, 37): `27` L2 12k · `1` L3 12k · `2` L3 12k · `3` L3 12k · `28` L3 12k · `29` L3 12k · `6` L4 12k · `10` L5 12k · `30` L5 12k · `31` L5 12k · `33` L5 12k · `4` L6 12k · `5` L6 12k · `14` L6 12k · `23` L6 12k · `24` L6 12k · `26` L6 12k · `34` L6 12k · `36` L6 12k · `37` L6 12k · `39` L6 12k · `40` L6 12k · `8` L7 12k · `17` L7 12k · `18` L7 12k · `20` L7 12k · `21` L7 12k · `32` L7 12k · `35` L7 12k · `38` L7 12k · `41` L7 12k · `9` L8 12k · `12` L8 12k · `15` L8 12k · `16` L8 12k · `22` L8 12k · `25` L8 12k
- Voice leading (`k-vl`, 8): `1` L2 12k · `2` L2 12k · `3` L2 12k · `4` L3 12k · `5` L4 12k · `6` L5 12k · `7` L6 12k · `8` L6 12k
- LH voicings and changes (`voicings`, 7): `1` L2 12k · `5` L4 12k · `6` L4 12k · `13` L4 12k · `10` L7 12k · `12` L8 12k · `15` L8 12k
- Jazz piano harmony (`k-reharm`, 15): `11` L3 12k · `2` L4 12k · `12` L6 12k · `23` L6 12k · `6` L7 12k · `13` L7 12k · `14` L7 12k · `24` L7 12k · `4` L8 12k · `9` L8 12k · `15` L8 12k · `16` L8 12k · `17` L8 12k · `19` L8 12k · `20` L8 12k
- On the bandstand (`k-gig`, 8): `1` L5 12k · `3` L6 12k · `5` L7 12k · `7` L7 12k · `9` L8 12k · `10` L8 12k · `11` L8 12k · `12` L8 12k
- Chromatic mediants (`k-mediant`, 8): `1` L5 12k · `2` L5 12k · `3` L6 12k · `4` L7 12k · `5` L8 12k · `6` L8 12k · `7` L8 12k · `8` L8 12k
- Barry Harris (`harris`, 1): `13` L6 12k
- Key changes (`k-keys`, 12): `1` L6 12k · `2` L6 12k · `3` L6 12k · `4` L6 12k · `7` L6 12k · `5` L7 12k · `6` L7 12k · `8` L7 12k · `9` L8 12k · `10` L8 12k · `11` L8 12k · `12` L8 12k
- Scale harmonization and borrowing (`k-sharm`, 12): `19` L6 12k · `20` L6 12k · `21` L7 12k · `22` L7 12k · `23` L7 12k · `24` L7 12k · `25` L7 12k · `37` L7 12k · `38` L7 12k · `31` L8 12k · `32` L8 12k · `42` L8 12k
- Barry Harris harmony (`k-sixdim`, 8): `2` L6 12k · `3` L6 12k · `5` L8 12k · `8` L8 12k · `9` L8 12k · `10` L8 12k · `11` L8 12k · `12` L8 12k
- Triad pairs (`k-tpair`, 2): `17` L7 12k · `18` L8 12k
- One note, many chords (`k-ctone`, 2): `5` L8 12k · `6` L8 12k
- Jazz in context (`k-ctx`, 3): `7` L8 12k · `11` L8 12k · `12` L8 12k
- Theory you play (`k-theory`, 1): `5` L8 12k
- Tunes: comp the head (`k-tune`, 4): `7` L8 12k · `8` L8 12k · `9` L8 12k · `10` L8 12k


### Comping

**Comping** (93 steps, L2–L8)

- Bossa and samba comping (`k-brazil`, 14): `1` L2 12k · `2` L2 12k · `3` L2 12k · `4` L2 12k · `5` L3 12k · `6` L3 12k · `7` L3 12k · `8` L4 12k · `9` L4 12k · `10` L5 12k · `11` L5 12k · `12` L6 12k · `13` L6 12k · `14` L7 12k
- First steps at the piano (`k-first`, 1): `11` L2 12k
- Gospel piano (`k-gospel`, 13): `1` L2 12k · `2` L2 12k · `3` L2 12k · `4` L2 12k · `5` L3 12k · `6` L3 12k · `7` L4 12k · `8` L4 12k · `9` L5 12k · `10` L5 12k · `11` L6 12k · `13` L7 12k · `14` L7 12k
- Montuno, cha-cha, mambo, bolero (`k-montuno`, 20): `1` L2 12k · `2` L2 12k · `19` L2 12k · `3` L3 12k · `4` L3 12k · `13` L3 12k · `5` L4 12k · `6` L4 12k · `14` L4 12k · `20` L4 12k · `7` L5 12k · `15` L5 12k · `8` L6 12k · `9` L6 12k · `16` L6 12k · `10` L7 12k · `11` L7 12k · `12` L7 12k · `17` L7 12k · `18` L8 12k
- Pop accompaniment (`k-pop`, 6): `1` L2 12k · `2` L2 12k · `3` L3 12k · `4` L3 12k · `5` L4 12k · `6` L5 12k
- Soul-jazz comping (`k-souljazz`, 7): `1` L2 12k · `2` L3 12k · `3` L4 12k · `4` L4 12k · `5` L5 12k · `6` L6 12k · `7` L6 12k
- Comping vocabulary (`k-comp`, 5): `1` L3 12k · `2` L3 12k · `6` L4 12k · `7` L5 12k · `8` L8 12k
- LH voicings and changes (`voicings`, 3): `11` L3 12k · `14` L4 12k · `17` L7 12k
- Barry Harris lines (`k-harrisline`, 2): `8` L5 12k · `9` L6 12k
- Organ comping (`k-organ`, 11): `1` L5 12k · `2` L6 12k · `3` L7 12k · `4` L8 12k · `5` L8 12k · `6` L8 12k · `7` L8 12k · `8` L8 12k · `9` L8 12k · `10` L8 12k · `11` L8 12k
- Jazz piano harmony (`k-reharm`, 2): `5` L6 12k · `21` L8 12k
- Tunes: comp the head (`k-tune`, 5): `1` L6 12k · `2` L6 12k · `3` L6 12k · `4` L7 12k · `5` L7 12k
- Jazz in context (`k-ctx`, 2): `3` L7 12k · `13` L8 12k
- Scale harmonization and borrowing (`k-sharm`, 1): `30` L8 12k
- Triad pairs (`k-tpair`, 1): `12` L8 12k


### Solo piano

**Solo piano · left hand** (43 steps, L0–L8)

- Solo left hand (`k-lh`, 11): `1` L0 12k · `2` L1 12k · `3` L1 12k · `4` L2 12k · `5` L2 12k · `6` L2 12k · `7` L3 12k · `8` L3 12k · `9` L4 12k · `10` L6 12k · `17` L8 12k
- Accompaniment (`accomp`, 17): `1` L1 12k · `2` L2 12k · `3` L2 12k · `4` L2 12k · `5` L3 12k · `6` L4 12k · `7` L4 12k · `8` L5 12k · `9` L6 12k · `10` L6 12k · `11` L7 12k · `12` L8 12k · `13` L8 12k · `14` L8 12k · `15` L8 12k · `16` L8 12k · `17` L8 12k
- Stride and boogie-woogie (`k-nola`, 9): `1` L2 12k · `2` L2 12k · `3` L2 12k · `4` L3 12k · `5` L3 12k · `6` L4 12k · `7` L4 12k · `8` L5 12k · `9` L6 12k
- Cadence charts (`k-cadlib`, 4): `7` L5 12k · `11` L8 12k · `13` L8 12k · `19` L8 12k
- On the bandstand (`k-gig`, 1): `2` L6 12k
- Jazz piano harmony (`k-reharm`, 1): `7` L8 12k

**Solo piano · melody with chords** (39 steps, L2–L8)

- Solo textures (`k-tex`, 18): `1` L2 12k · `2` L3 12k · `3` L4 12k · `4` L4 12k · `5` L5 12k · `6` L6 12k · `7` L7 12k · `8` L7 12k · `9` L7 12k · `10` L8 12k · `12` L8 12k · `13` L8 12k · `14` L8 12k · `15` L8 12k · `16` L8 12k · `17` L8 12k · `19` L8 12k · `20` L8 12k
- Harmonise a melody (`k-harm`, 13): `13` L5 12k · `1` L6 12k · `2` L6 12k · `3` L7 12k · `4` L7 12k · `9` L7 12k · `5` L8 12k · `6` L8 12k · `7` L8 12k · `8` L8 12k · `10` L8 12k · `11` L8 12k · `12` L8 12k
- On the bandstand (`k-gig`, 3): `4` L6 12k · `6` L7 12k · `8` L7 12k
- Jazz lines (`jazz`, 1): `8` L7 12k
- Accompaniment (`accomp`, 1): `18` L8 12k
- Jazz piano harmony (`k-reharm`, 1): `18` L8 12k
- Triad pairs (`k-tpair`, 1): `10` L8 12k
- Tunes: comp the head (`k-tune`, 1): `6` L8 12k


### Improvisation

**Improvisation · vocabulary** (35 steps, L2–L8)

- Jazz lines (`jazz`, 3): `2` L2 12k · `9` L8 12k · `10` L8 12k
- Approach licks through the scale (`k-keylick`, 20): `1` L3 12k · `2` L4 12k · `3` L4 12k · `4` L5 12k · `5` L5 12k · `6` L6 12k · `7` L6 12k · `8` L6 12k · `9` L7 12k · `10` L7 12k · `11` L8 12k · `12` L8 12k · `13` L8 12k · `14` L8 12k · `15` L8 12k · `16` L8 12k · `17` L8 12k · `18` L8 12k · `19` L8 12k · `20` L8 12k
- Theory you play (`k-theory`, 3): `8` L4 12k · `9` L5 12k · `10` L6 12k
- Bebop lines (`k-bebop`, 8): `1` L5 12k · `2` L5 12k · `3` L5 12k · `4` L6 12k · `5` L6 12k · `6` L7 12k · `9` L8 12k · `10` L8 12k
- Solo by the rules (`k-solo`, 1): `9` L8 12k

**Improvisation · lines** (116 steps, L0–L8)

- Improv habits (`k-impro`, 7): `1` L0 12k · `2` L1 12k · `3` L2 12k · `4` L2 12k · `5` L2 12k · `6` L3 12k · `7` L3 12k
- Barry Harris (`harris`, 23): `2` L2 12k · `3` L3 12k · `4` L3 12k · `5` L3 12k · `7` L4 12k · `6` L5 12k · `8` L5 12k · `11` L5 12k · `12` L6 12k · `14` L6 12k · `15` L7 12k · `19` L7 12k · `20` L7 12k · `16` L8 12k · `17` L8 12k · `18` L8 12k · `21` L8 12k · `22` L8 12k · `23` L8 12k · `24` L8 12k · `27` L8 12k · `28` L8 12k · `29` L8 12k
- Jazz lines (`jazz`, 3): `1` L2 12k · `6` L6 12k · `7` L6 12k
- Bebop vocabulary (`k-vocab`, 8): `2` L2 12k · `3` L3 12k · `4` L4 12k · `5` L5 12k · `6` L6 12k · `7` L6 12k · `8` L7 12k · `9` L8 12k
- Solo by the rules (`k-solo`, 12): `1` L4 12k · `2` L5 12k · `3` L5 12k · `4` L6 12k · `5` L7 12k · `6` L7 12k · `7` L8 12k · `8` L8 12k · `10` L8 12k · `11` L8 12k · `12` L8 12k · `13` L8 12k
- Barry Harris lines (`k-harrisline`, 22): `2` L5 12k · `3` L5 12k · `4` L5 12k · `6` L5 12k · `7` L5 12k · `10` L6 12k · `11` L6 12k · `12` L6 12k · `13` L6 12k · `14` L6 12k · `15` L6 12k · `16` L6 12k · `33` L6 12k · `18` L7 12k · `19` L7 12k · `20` L7 12k · `21` L7 12k · `25` L7 12k · `28` L8 12k · `30` L8 12k · `34` L8 12k · `35` L8 12k
- Triad pairs (`k-tpair`, 14): `1` L5 12k · `2` L6 12k · `3` L7 12k · `4` L7 12k · `5` L7 12k · `6` L8 12k · `7` L8 12k · `8` L8 12k · `9` L8 12k · `11` L8 12k · `13` L8 12k · `14` L8 12k · `15` L8 12k · `16` L8 12k
- Jazz in context (`k-ctx`, 8): `1` L6 12k · `2` L6 12k · `4` L7 12k · `5` L8 12k · `6` L8 12k · `8` L8 12k · `9` L8 12k · `10` L8 12k
- Scale harmonization and borrowing (`k-sharm`, 3): `28` L6 12k · `27` L8 12k · `29` L8 12k
- Theory you play (`k-theory`, 4): `1` L6 12k · `4` L8 12k · `6` L8 12k · `7` L8 12k
- Tunes: comp the head (`k-tune`, 5): `11` L6 12k · `12` L7 12k · `13` L7 12k · `14` L8 12k · `15` L8 12k
- Bebop lines (`k-bebop`, 3): `7` L7 12k · `8` L8 12k · `11` L8 12k
- Harris lines at tempo (`k-hlfast`, 4): `1` L8 12k · `2` L8 12k · `3` L8 12k · `4` L8 12k


### By ear

**By ear · play back** (23 steps, L0–L8)

- Pianist's ear (`k-ear`, 15): `1` L0 12k · `2` L0 12k · `3` L1 12k · `4` L2 12k · `5` L2 12k · `6` L2 12k · `7` L3 12k · `9` L5 12k · `10` L6 12k · `11` L6 12k · `12` L7 12k · `13` L8 12k · `14` L8 12k · `15` L8 12k · `16` L8 12k
- Phrases by ear (`k-phrase`, 8): `1` L4 12k · `2` L5 12k · `3` L6 12k · `4` L7 12k · `5` L8 12k · `6` L8 12k · `7` L8 12k · `8` L8 12k

**By ear · transposition** (1 steps, L4–L4)

- Pianist's ear (`k-ear`, 1): `8` L4 12k


### Sight-reading

**Sight-reading** (19 steps, L0–L8)

- Control (`control`, 2): `11` L0 12k · `12` L2 12k
- First steps at the piano (`k-first`, 2): `7` L0 12k · `8` L1 12k
- Sight-reading (`k-read`, 15): `1` L1 12k · `2` L1 12k · `3` L2 12k · `4` L2 12k · `5` L3 12k · `6` L3 12k · `7` L4 12k · `8` L5 12k · `9` L6 12k · `10` L6 12k · `11` L7 12k · `12` L8 12k · `13` L8 12k · `14` L8 12k · `15` L8 12k


### Repertoire

**Repertoire · pieces** (10 steps, L0–L7)

- Classical pieces (`k-classic`, 9): `1` L0 1k · `2` L1 1k · `3` L2 1k · `4` L2 1k · `5` L3 1k · `6` L4 1k · `7` L5 1k · `8` L6 1k · `9` L7 1k
- First steps at the piano (`k-first`, 1): `9` L1 12k

