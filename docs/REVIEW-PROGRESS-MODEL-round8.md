# Review: SPEC-PROGRESS-MODEL v9, round 8

**Reviewer.** Independent. I read the spec cold on `0f350769` (PM v9), the latest PM commit on `redesign-v2`. HEAD includes 0.150.3. Since PM v9 was committed, TV v28 (`54d5ea84`), TV v29 (`d900b112`) and DA v15 (`95653a82`) have landed.

**Method.**
- **Scans.** I wrote my own scanner (`pm8rev/scan.py`). It reads string literals and JSX text in `src/**/*.{ts,tsx}`. It skips comments, tests, `measure/sim`, `version.ts` and id-shaped strings. It runs 27 patterns: the retired words in en and he, G7's level / stage / round / step patterns, the G9.7 he pattern, and the four new Hebrew words קשת, שינוי כיוון, צלילי שכן and סט.
  - Each hit is matched (±1 line) against every `file:line` and every "`file`: n, m" list in the spec (`pm8rev/cites.py`: 4 072 cited lines in 328 files).
  - `pm8rev/loc.py` scans the 8 catalogues for retired words whose en key has none.
  - `pm8rev/pat.mjs` runs the §9 patterns, exactly as written, on real strings.
- **Simulation.** `pm8rev/sim.py` is my own vectorised model of §3.2–§3.3. It is not a port of gate13. It differs in five ways:
  - the readiness threshold comes from a numerically integrated Beta table;
  - rounds interleave round-robin over the usable exercises (gate13 draws iid at the mean);
  - practice can continue during a cooldown;
  - the number of usable exercises required (`NEED`) can be set;
  - a tier can hold any number of exercises.
- **Gate13's output.** I re-read gate13.py and f13_all.jsonl (568 cells) and re-derived every figure §3.3 quotes.

**Verdict: NOT CLEAN.** There are 6 blockers and 13 minor notes. Round 7's R1, R3 and R5 are fixed for what they named. R2 and R4 are fixed in substance, but the v9 guard text has new defects (R4 here). m7 and m9 are not fixed.

---

## Blockers (ranked)

### R1. Leftovers that would ship, with no inventory line and no guard to catch them

**(a) D2's "First steps" units and families: the whole rename is uninventoried.** D2 renames "First steps" units and families to "Getting started" / "יוצאים לדרך" (milestone word "under way" / "בדרך"). The spec has no site list for it: §11 phase 5 says only "Getting started". The live sites are:

| Site | Text today |
|---|---|
| content/openers.ts:155 (unit opener, `basics-highlow`) | "First steps" / "צעדים ראשונים" |
| openers.ts:193, :245, :294, :343, :394 (family openers `k-first`, `g-first`, `b-first`, `d-first`, `v-first`) | the same |
| openers.ts:599 | "First steps for the ear" / "צעדים ראשונים לאוזן" |
| engine/drills/keysFirst.ts:398 | 'First steps at the piano' / 'צעדים ראשונים בפסנתר' (family title) |
| drills/guitarFirst.ts:246, drills/bassFirst.ts:136, drills/drumFirst.ts:143 | family titles |
| engine/voiceFamilies.ts:565 | `v-first` title |
| engine/badges.ts:439 | 'First steps at the piano' |
| engine/improvRules.ts:165 | `CHALLENGE_GROUPS.first` |
| badges.ts:833, :900, :926, :956 | the milestone word "first steps" (SPEC-BADGES may replace these; say so) |

**No guard can find them.** "First steps" is the allowed Level 0 text: it is `LEVEL_WORDS.first`, exempt in G7, G9.3 and G9.4. So a family card that reads "First steps" beside "Level 0 · First steps" passes CI. That is exactly the collision D2 exists to remove.

**(b) The retired item status "almost", in UI copy.** ui/AiExplain.tsx:12–13 `hintNote`:
- en: 'A question you took a hint on counts as "almost".'
- he: 'שאלה שנעזרתם בה ברמז נחשבת "כמעט".'

P7 retires "almost" as a status in favour of "near" / "קרוב". G2-h fires only in item-status contexts (`STATUS_WORD`, rung chips, `[data-status]`), and this is a prose string, so the string ships. The line is cited nowhere.

Also note:
- **ui/studio/ElementsGallery.tsx:49**, `'דרגות' : 'Ranks'` (the `#elements` gallery, main.tsx:69), is uninventoried. G1-a's `RankCrest` import ban forces it out, so it doesn't ship; list it anyway.

**Checked and complete:**
- every he level line (187) and every he Stage, Round, Step, סבב and סיבוב line;
- every en level line with a space (the 8 not cited are `className` strings);
- G2-c grade (34 en, 19 he), rank (32 en, 20 he), master (37 en, 22 he), metals and rating.

The only metal or rating hits not cited by line are:
- badges.ts:184 / :187 / :190 / :281 and :1168–1169, which §6.12 covers by text;
- `className` strings;
- the strings.ts keys of §8.3;
- Rating.tsx (deleted whole).

**Fix:**
- Add a D2 table to §8.10 (or S.3) with the sites above and their targets.
- Add a guard rule: a "First steps" / "צעדים ראשונים" string outside `LEVEL_WORDS.first` and the §6.6 Level 0 section header fails. It is a unit or family name. Add fixtures for openers.ts:193 (fails) and `LEVEL_WORDS.first` (passes).
- Inventory AiExplain.tsx:12–13 (→ 'counts as "near"' / 'נחשבת "קרוב"', or reword it, since in Ear readiness a hinted item now does not count at all). Extend G2-h to quoted status words: `["“]almost["”]` and `"כמעט"` anywhere.

### R2. Per-exercise readiness covers only the exercises the learner chooses, so "not ready until the others are too" is false. The harness also tests a different rule from the spec's

**The two rules differ:**
- **The spec (§3.2 condition 1):** a tier is ready when "at least 2 exercises are usable (≥ min(3, available) when 3 are available)". The round draws "in equal shares from the ready exercises".
- **gate13 (`ok = (nu >= 2)`) with E = 3:** readiness requires only **2** usable, where the spec text requires 3.
- **"Available" is defined nowhere:** it could mean placed at t, unlocked, or round-eligible.
- **Many tiers have more than 3 exercises:** Melody L6 has 7, Harmony L5 has 5, Harmony L7 has 7, Harmony L8 has 10 or more, Melody L8 has 4.
- **So the learner chooses which exercises the round tests.** An exercise that is never practised is never usable, never in p̄, and never in the round.

**Measured** (my model; 20 000 learners; 4-choice, 7 days a week, 20 a day unless stated; practice q = round q per exercise, so there is no practice/round gap at all):

| Tier | Practised (q) | Never practised (q) | Tier mean q | Rule | Promoted in 365 days |
|---|---|---|---|---|---|
| 3 exercises | 2 at 0.65 | 1 at 0.2 | 0.50 | NEED 2 (gate13) | **54.5 %** (median among the promoted: 248 days) |
| 3 exercises | 2 at 0.7 (3-choice, 5 days a week, 10 a day) | 1 at 0.1 | 0.50 | NEED 2 | **74.2 %** |
| 3 exercises | same | same | 0.50 | NEED 3 (spec text) | 0 % |
| 4 exercises | 3 at 0.7 | 1 at 0.1 | 0.55 | NEED 3 | **83.2 %**, population median 37 days |
| 4 exercises | 3 at 0.6 | 1 at 0.2 | 0.50 | NEED 3 | **13.3 %** |
| 5 exercises | 3 at 0.7 | 2 at 0.1 | 0.46 | NEED 3 | **82.9 %** |

- The retry rule doesn't help here, because the round really is passed at q 0.7. It is only the *tier* that is not.
- The spec's uneven-exercise cell (0.85 / 0.35 / 0.35 at shares 60 / 20 / 20) practises **all three**, so it can't see this. I reproduce it at 0.11 %.
- **The owner's rule is that a level means the skill.** A Harmony Level 7 earned on 3 of the tier's 7 exercises does not mean the tier.

**Fix:**
1. The round draws equal shares from **every round-eligible exercise placed at the tier or group** (R3), practised or not. "Fresh generated items" exist for each.
2. Readiness requires **every** round-eligible exercise at t to be usable. Alternatively, it requires a stated share (for example ⌈⅔⌉) and puts the unpractised ones in the round anyway.
3. Define "available".
4. Make gate13's `nu` rule the spec's.
5. Add "practised subset" cells to the ship gate: 4 and 5 exercises, with 1–2 never practised at q 0.1–0.2.

### R3. Which exercises may appear in a round is undefined, and several Ear tiers have fewer than 2 that can. The exercise floor then never opens them

**The rules:**
- §3.3 Items allows only "quick-answer formats … no long dictation (a melody or progression written out counts toward readiness, never in a round)".
- Readiness counts those exercises as usable. The round must draw "equal shares from the ready exercises". The exercise floor needs ≥ 2.

**The code:** topicGroups.ts:12 defines the "Written dictation" group as `staff-dictation`, `rhythm-build`, `two-part`, `bass-dictation`, `three-voice` and `one-hearing`. `grid-dictation` and `harmonic-dictation` write out progressions.

**Against the §3.4 tables:**

| Tier | Exercises | Round-eligible |
|---|---|---|
| Melody L2 | `intervals-all` 1, `staff-dictation` 1 | **1** |
| Melody L4 | `staff-dictation` 3–4, `intervals-all` 3 | **1** |
| Melody L5 | `two-part` 1–2, `two-voice` 1 | **1** |
| Rhythm L3 | `rhythm-build`, `time-signatures` 2 | **1** |
| Harmony L4, L5, L7, L8 | each includes `grid-dictation` / `harmonic-dictation` | the equal-share draw is not over the ready set |

**So, built as written, either:**
- those levels can never be offered (the floor needs 2), or
- the round tests one exercise while p̄ averaged in the dictation exercises, which the spec itself says read higher. That reopens round 7's R1 gap, and the ship gate's gap cells are the only thing bounding it.

Ear-MAP-2 checks "≥ 2 exercises" per group, not ≥ 2 round-eligible exercises. DA v14 (§14, :1721) asked PM to "count the real per-tier supply"; v9 does not.

**Fix:**
- Add an `inRound: boolean` per exercise in `EAR_TIER`.
- Readiness condition 1, the exercise floor, the equal-share draw and Ear-MAP-2 all count round-eligible exercises only. Dictation evidence may gate readiness, but it is not in p̄.
- Regroup the tiers above (or add a quick format, for example "place one note" or "which bar changed" variants of the dictation topics), and state the per-tier count in §3.4.

### R4. Guard text contradicts its own fixtures, and one fixture contradicts §3.3 (`pm8rev/pat.mjs`)

**(a) G9.7, he arm (fail mode).**
- The pattern `/(?<![א-ת])(?:[ובכלמשה]){0,3}דרג(?:ה|ות|ת|תו|תה)(?![א-ת])/` **matches "מדרגות" (מ + דרגות) and "בהדרגה" (בה + דרגה)**, while the spec says "so 'מדרגות' and 'בהדרגה' never match".
- My scan finds 390 he strings that match. **56 have no degree, step or interval word on the en side of the line.**
- **False positives that fail in fail mode:**
  - content/mini/basics.ts:106 "יורדת במדרגות" (stairs);
  - the AL'd measureText.ts:39, :205 "בהדרגה" pass only by text;
  - correct degree lines whose en is a Roman numeral: engine/rotationSheet.ts:295–298 ('IV' / 'הדרגה הרביעית'); topicsHarmony2.ts:427 ('iv (minor four)').
- **Undefined:** inline he with no twin, which G9.7, unlike G7, has no pairing rule for: drills/generate.ts:5505 `SW_DEG_HE`; game/content.ts:398; game/narration.ts:45, :49.

**(b) G7 Step.**
- The pattern's lookahead is still `(?=\s*(?:of\b|[·:—–/)]|$))`. **"Step 2, then …" and "Step 2. Play it again" do not match**, yet §9.7 lists both as positive fixtures.
- §0.10 m7 says "G7's Step lookahead accepts ',' and '.'", but the pattern was not changed.
- Also "Step 3!" / "Step 3?" do not match.

**(c) G8-i** still says **"Every round uses α = 0.05"**. §3.3 v9 uses α 0.005 and the ¾ truncation for retries, so this fixture fails a correct build.

**Fix:**
- G9.7 he: exclude `מ` before `דרג` and the `בה` + `דרגה` gradual form by explicit negative lookahead, or match `(?<![א-ת])(?:[ובכלש]|ה|וה|בה|לה|שה)?דרג(?:ה|ות|ת|תו|תה)(?![א-ת])` and AL "מדרג" / "בהדרגה" by text.
- Treat a Roman numeral or scale-degree digit on the en side as a degree word.
- State G9.7's twin rule (use m12's pairing; an unpaired he line is checked against AL only).
- Add fixtures for basics.ts:106 and rotationSheet.ts:295.
- G7: `[·:—–/),.!?]`.
- G8-i: "a first round uses α 0.05; a retry α 0.005 with ¾ truncation", with a retry fixture.

### R5. The round record's merge is not a total order: passed, failed and closed conflict, the id collides across devices, and fields mix sides

§3.3 "The round record" orders status as `open < abandoned < {passed, failed, closed}`, with all three final, and gives no order among them.

**(a) Two finals conflict.** A round can be abandoned on A and resumed offline on both A and B. Then:
- A passes and B abandons again (→ failed), or B fails outright;
- or A passes on day 6 offline while B closes it by date on day 8.

The merge has no rule. G8-i asserts "passed on A and closed by date on B merges to `passed`", and nothing in §3.3 says why. A passed-vs-failed merge is unspecified:
- if failed wins, the learner keeps a level (levels never fall) that the record says was failed, and k rises;
- if passed wins, A's failure vanishes.

**(b) Fields mix sides.** `llr` and `score` come from the side with the larger `answered`, but `status` comes from precedence. A merged `closed` record can carry the other side's LLR, so "a fail if its LLR < 0" (fresh readiness or not) depends on merge order. `deviceId` has no merge rule.

**(c) The id collides.** The id is `ear:<area>:<t>:<localDay>`, so two rounds started the same day on two offline devices share an id. Each device's cold rule holds locally, and PM has no cross-device warmth rule (DA v14 S4 has one). The two attempts merge into one record: one outcome is lost, and the learner gets two first-round chances for one.

**Fix:**
- Order the finals by time: the final with the **earliest `closedAt` wins**. `passed` wins only if its `closedAt` ≤ the close deadline. Equal times go failed > closed > passed.
- Take every numeric field from the winning side.
- Make the id `ear:<area>:<t>:<startedAt ms>:<deviceId>`, or keep it and add: a second same-day start on another device is refused after sync and counts as a warm start.
- Add cross-device warmth (an Ear take on any device makes the day warm).
- Add G8-i fixtures for passed vs failed, the field mixing, and the same-day collision.
- Name the row's merge as a `mergeAxisRow` branch (SM §4.8), never trimmed. k is lifetime, and `:log:` rows otherwise keep only the newest 200.

### R6. §3.3 contradicts DA v14 and leaves DA v15's hand-over unowned: the cold rule, the clocks, the wait bound and carried checks

DA v14 (`4c37cf53`, committed **before** PM v9) asked PM to write these rules (DA:1360–1365, S1, S4). DA v15 (`95653a82`) then removed every restated round rule and made "PM §3.3 the sole owner" (DA v15 :72, :404, :1736). PM v9 says otherwise:

| Rule | PM v9 §3.3 | DA v14 / v15 |
|---|---|---|
| Cold | "no measured **Ear-course** take earlier that **day**" | v14: no measured **Ear-evidence take, any course** (§3A included), in the **previous 8 h** or earlier that `dayZone` day, with a merge rule for another device's take. v15: **area-scoped**: own-area Ear evidence, own-area by-ear instrument takes, own-area level-test takes |
| 7-day close and cooldown | "the 7-day close by date (`startedAt`)"; the cooldown in days | v14: item-blocked days age neither clock. v15: the 7-day close **skips item-blocked and carry-blocked days**; the cooldown counts calendar days; days away are never blocked |
| Wait bound | "at most **2 sessions** at 1× (DA v12 measures ≤ 2)" | v14 withdrew that claim. Under the item rule: normal ≤ 3 / 5 / 5, heavy ≤ 15 / 23 / 18 sessions |
| Carried checks after an interrupted round, the retry block | not stated | v15: PM owns them. The retry is planned at 4.5 min (a 5-minute block) |

- **Not cosmetic.** PM's narrower cold rule lets a learner warm up through Ear-credited instrument takes (§3A.2 rows 2–4) or a late-evening Ear take, then take a round. That is the +0.05 lift that doubles the pass rate (4.75 % → 9.88 %, DA :1723), and it is the one effect the good-day cell's 0.18 % assumes away.
- **The clocks.** Skipping item-blocked days needs a per-record count of offerable days. The record (R5) has no such field.

**Fix:**
- Write DA v15's list into §3.3 as PM rules: the cold definition (area-scoped, 8 h plus `dayZone`, cross-device), the item floor, the clocks with their record field, waits as DA measures them, carried checks, and the 4.5-minute retry.
- Re-pin DA v15, TV v29 and BADGES v13.1.

---

## Minor notes

- **m1. Pins are stale at the spec's own commit.** The header says DA v12, TV v23, BADGES v13 and HEAD `52e4f36b`. But DA v14 (04:39), TV v27 (04:33) and BADGES v13.1 (`89afd4d0`, 03:25) were all committed before PM v9 (04:43). This recurs from round 7 m1.
- **m2. A stale v8 table sits inside the v9 gate.** §3.3 lines 561–568 still give v8's honest figures: 3-choice 7 days a week **6.3 %**, "worst cell … 6.26 %", policies 5.7 % / 5.1 % / 4.2 %. The v9 table above them gives honest **0.14 %**. A builder reading "± 2 points" against the wrong table writes a wrong ship gate. Delete it or label it "v8, history".
- **m3. The time gate is stated not quite honestly**, though I accept the exceptions:
  - gate13's 73 honest cells with a population median > 30 match the stated exception list except one: 3-choice, 5 days a week, 10 a day, half two-choice, quits when losing (31 days). That cell is neither in "holds" (which excludes half two-choice) nor in the list.
  - The "quits at LLR < 0" sentence says "medians up to 88 days and P ≥ 0.41". Four cells (3 days a week) have **no median within 90 days**: P 0.41–0.49.
  - Everything else is as stated: the worst honest median is 81 days (P 0.52), and P(90 days) is 0.76–0.98 in the holding cells.
- **m4. A phantom citation in the ornament list.** §6.17 counts harrisLines.ts:62 as a real-ornament "גרופטו" line. harrisLines.ts has no "turn" and no סיבוב (line 62 is a comment). So the list has 6 lines, not 7.
- **m5. "Quick Turns" (gameBadges.ts:46)** is the title for Run Catcher level 1, which is now "צלילי שכן". Its גרופטו target contradicts the R3 split (moot if SPEC-BADGES replaces the file; say so).
- **m6. The new Hebrew words collide with existing senses.**
  - **קשת** already means the bow (≈ 45 lines: familyBass.ts:306–321, bass.ts:3133–3143, levelTest.ts:53 "Bowing" / "קשת"), the slur and tie ("קשת לגטו", "קשת חיבור": ad.ts:554, time2.ts:203, theoryFacts.ts:229), and the phrase arc (improvRules.ts:113, :220). The run-shape "עולה · יורדת · קשת" (path.ts:1330) will read as "slur". Prefer "קשת מלודית" (as improvRules.ts:113 "בצורת קשת") for native review.
  - **סט** already means a post-tonal set class (topicsEar.ts:200–217, theoryEar.ts:531–571, taxonomy.ts:45). Acceptable for a different object, but state it in §1.1.
- **m7. Several tiers can each give a first round.** Retries are keyed per (area, tier). A learner whose practice reads high can be ready at tiers t, t + 1 and t + 2 at once, and gets a first round at α 0.05 at each. The harness models one tier. This is bounded because q falls with tier, but state it, or key the 365-day retry window per area.
- **m8. The item rule biases the round.** "Only from exercises with no check due" removes the exercises whose checks fall due, and checks fall due sooner on weaker material. So the round over-represents strong exercises. Readiness's mean bounds this, but state it, or measure it as a cell.
- **m9. Locale leftovers with no en counterpart** have no guard: G2's lists are en / he only.
  - Example: fr "Tu maîtrises — un peu plus difficile maintenant." for en "You've got this — a bit harder now." My scan finds no metal or rank word added this way in de / es / pt / it / zh. I did not review fr / ja / ko rating-like words, whose hits are noise ("note", 評価).
  - Fold a per-locale retired-word list into G9.6.
- **m10. "≥ min(3, available)" is H2's superseded phrase.** H2 v13 removed exactly this phrase (H2:11). Re-using it invites the same misreading.
- **m11. G9.1's seventh column has no values.** It names `LEVEL_TERMS[loc].grade`, but the D8 table lists six columns and no grade word per locale. Add the column (en Grade, de Grade, the others for native review).
- **m12. Retry copy and time model.** Copy "about 5 minutes" against "≈ 4–4.5 min" is consistent with DA's 4.5-minute plan (a 5-minute block). Cite DA v15 there.
- **m13. The round record's `deviceId` and its local-day basis** (whose `localDay` when two devices are in different time zones) are undefined. They are folded into R5's fix.

---

## Round 7 status

| Item | Status |
|---|---|
| R1 gate gap | **Fixed for the uniform gap.** I reproduce gate13 independently (round-robin rounds, practice through the cooldown changes nothing):<br>• gap 0.8, 4-choice 7 days a week 10 a day: 7.0 % (spec 6.84);<br>• 5-choice: 6.4 %;<br>• gap 1.0, 5-choice: 6.3 % (the ceiling: about 6.7 rounds a year × first α plus 5 strict retries);<br>• open answers: 5.9 %;<br>• "quits when losing" at gap 0.8: 6.4 %;<br>• honest q 0.5: 0.04 %;<br>• good day: 0.17 %;<br>• uneven exercises: 0.11 %;<br>• 1 095 days at gap 0.8: 11.0 % (spec 10.6–11.9).<br>**Rising learner: 92.2 %** (spec 92.6), carry-over 91.8 %, NEED 3: 92.5 %, 3 days a week 5 a day half two-choice: 95.2 %.<br>**New hole: R2 (practised subset), R3 (round eligibility)** |
| R2 G9.7 outside de | **Fixed in scope** (fail mode for he and de only). **The he arm is broken (R4a)** |
| R3 גרופטו | **Fixed** (the split is right on the lines). Phantom harrisLines.ts:62 (m4); "Quick Turns" (m5); קשת collides (m6) |
| R4 G9.5 / standards ladder | **Fixed.** "Set" / "סט" in §8.10, S.3, G9.5's fixture and §1.1; the classified list is decidable |
| R5 round record | **Defined**, but the merge is not a total order and the id collides (R5 here) |
| m1 pins | **Recurs** (m1) |
| m2 §14 | Fixed |
| m3 AF / EI | Fixed: both are tracked; EI is named |
| m4 time gate | Fixed in method (population median, policies defined); two wording gaps (m3 here) |
| m5 voice fingerprint, m6 merges / splits | Fixed |
| m7 G7 `,` `.` | **Not fixed**: the changelog says so, but the pattern was not changed (R4b) |
| m8 A-H2-4 | Fixed |
| m9 DA asks | **Superseded and still open:** PM states DA v12's "≤ 2 sessions" after DA v14 withdrew it (R6) |
| m10 size | Fixed (8 362 B everywhere) |
| m11 grade word | Defined as a seventh column; values missing (m11 here). "Stufenleiter" is classified (S.4b) |
| m12 twin pairing | Fixed for G7 and G9.5; G9.7 lacks it (R4a) |

**Checked and sound:**
- **Gate figures.** gate13's figures as quoted: honest worst 0.14 %, gap 0.55 / 0.6 / 0.8 at 0.97 / 4.03 / 6.84 %, carry-over gap 6.73 %, policies at gap 0.8 6.12 %, P(ever ready) 0–3.3 %, rising learner 92.6 %, lifetime 10.6–11.9 %.
- **Time gate.** The honest time-gate cells hold at ≥ 5 days a week and ≥ 10 a day. My model: 3-choice 7 days 20 a day: median 12; 4-choice 5 days 10 a day: 18; 3-choice 3 days 20 a day: 28. Requiring 3 usable exercises instead of 2 costs nothing in these cells.
- **Pointers.** TV v27 / v28 §4.2 contains every symbol §3A.8 points to: `PROGRESS_FIELD_CLASS`, `mergeSynced`, `flushTally` / `writeTally`, companion rows, `streakDays`, `testsDone`. BADGES v13.1 §10 is unchanged for A-PM-3 / A-PM-9.
- **G4, G2-a2 and G7's stage / round / he patterns** behave as §9 says on the fixtures (pat.mjs). There is no "round of …" prose in src.

## Verdict

**NOT CLEAN.** There are 6 blockers:
- **R1:** D2's "First steps" sites and AiExplain's "almost" ship unguarded.
- **R2:** readiness and the round cover a learner-chosen subset of the tier (54–83 % promotion at a tier mean of 0.46–0.55), and the harness's `NEED` differs from the spec's.
- **R3:** round eligibility is undefined; four tiers have one eligible exercise.
- **R4:** G9.7 he, G7 Step and G8-i contradict their own fixtures or §3.3.
- **R5:** the round-record merge is not a total order, and the id collides.
- **R6:** §3.3 vs DA v14 / v15: the cold rule, the clocks, the waits, carried checks.

The scripts and outputs are in the scratchpad folder `pm8rev/`: `scan.py`, `cites.py`, `hits.json`, `show.py`, `deg.py`, `loc.py`, `pat.mjs`, `sim.py`, `gap.txt`, `time.txt`, `adv.txt`.
