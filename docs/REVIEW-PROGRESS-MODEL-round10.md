# Review: SPEC-PROGRESS-MODEL v12, round 10

**Reviewer.** Independent. I read PM v12 (`420ffe70`, HEAD of `redesign-v2`) cold, against:
- TV v31.1 §4.2 / §4.2.1;
- BADGES v13.2 (§4 records strip, D18);
- DA v15;
- LT v2.5 and PL v3.6 (`44a2ce1c`), with docs/RELAY-LEVEL-TEST-TO-PM.md;
- SOCIAL v2.1 (§6 migrations, §7 guards, §9.1 amendments to PM);
- SM v7 and SPECS-INDEX;
- ZOOMOUT-PLAN-2026-11-30 and audits A, C and D;
- the code: src/engine, src/ui, src/i18n, scripts/i18n-extract.mjs, supabase/functions and supabase/migrations.

## Verdict: NOT CLEAN

There are 0 blockers, 7 major findings and 18 minor ones.
- **Round 9:** every blocker and major is fixed in the rule. One stale fixture survives in G8-i (M5). Round 9's m6 is only half fixed (m11).
- **Zoom-out:** every owner decision has a home in PM. Four have defects:
  - the coverage relay serves the wrong tier (M2);
  - the seal contradicts the new game and bonus step rules (M3);
  - the guard scope collides with the kept changelog history (M6);
  - the SOCIAL G1-j amendment is claimed but not applied (M4).
- **LT v2.5 / PL v3.6:** these landed one commit before PM v12, and their relay was not applied (M1).

**Method.**
- **Simulation.** I copied `gate15.py` to a temp folder and reran 5 cells at N = 8 000 with `RETRY=a0.005 RTF=0.75`, under both coverage modes.
- **Tallies.** I re-tallied all 992 rows of `f15_all.jsonl`: G, G6, L6, A, A6, B*, S*, E*, H*, Gcold, Hcold and Bcold.
- **Regexes.** I ran the §9.7 Step regex and the §8.13 G3-z regex, exactly as printed, in node.
- **Code.** I grepped the cited lines, the live migrations (for `p.rating`), the AI function's cache key, and i18n/source.json (for changelog text).
- All throwaway scripts are deleted.

---

## Major

### M1. The LT v2.5 / PL v3.6 relay is not applied, so PM states rules that the canonical specs dropped (header, Inputs, §3A.8, §5.1, §10.1)

**What happened.** LT v2.5 and PL v3.6 (`44a2ce1c`) landed before PM v12 (`420ffe70`). docs/RELAY-LEVEL-TEST-TO-PM.md is titled "v2.5 / v3.6 → PM (pending)". PM v12 still pins v2.4 / v3.5 (`5539de2d`), in its header :9, its Inputs :28 and its §0.13 relay row :189. Its text contradicts the canonical specs in four places:

| PM text | What LT v2.5 / PL v3.6 says |
|---|---|
| §10.1 step 1 (:1862): "`drillStartAt` and `drillStartPending` start empty, and `mergeCloudSettings` gains field mergers for `drillStart` / `drillStartAt` (last writer wins, pending outcomes replayed)" | LT v2.5 M1: `drillStart` moves to the synced **`ax:all:starts`** row as per-family outcomes. "The settings-blob path and `drillStartPending` are dropped" (LT:34, §5.2) |
| §5.1 `stepLadder` order (3) (:1011): "the Ear quick-check ✓ (the first quick check after the step's mark day, 3 of 3)" | LT v2.5 M3 / PL §9.5: any **`pquick`** session with 3 first-try right answers, read from synced rows. A failed check may be retried. "Mark days read by no rule" |
| §3A.8 (:954), §5.1 (:1011), §10.1 (:1862, :1872): `ax:all:ticked`, `ax:all:marks` | LT v2.5 M4 / m3: one carrier, **`ax:all:ticked:8:<k>`** and `ax:all:marks:8:<k>`, with an FNV-1a shard hash |
| §5.1 placed bullet; §10.1 field classes | relay lines 83–86 (the "Quick check" action, `pquick`, ladder placed steps from `ax:all:starts`) and line 100 (`quickPassed` class `rebuilt`; start outcomes read from `ax:` rows) |

A builder who follows PM writes the settings-blob merger that LT just removed. That merger is last-writer-wins, the very data-loss pattern LT round 5 M1 fixed.

**Fix.**
- Apply RELAY-LEVEL-TEST-TO-PM.md lines 73–100 verbatim.
- Re-pin to LT v2.5 / PL v3.6 (`44a2ce1c`) in the header, Inputs, §3A.8 and §0.14.
- Mark the relay doc applied.

### M2. A-DA-COV serves "the area's highest not-yet-ready tier": read literally, that is the top tier. Its stop condition is vacuous, and the harness ran a different rule (§3.2 condition 1, §14 A-DA-COV, §3.3 harness)

**(a) The wrong tier.** The rule says: "while an area's **highest** not-yet-ready tier has an exercise below that coverage …, the first 5 Ear-dose picks of each Ear session go to that tier's least-covered eligible exercises".
- For a Level 2 learner, every tier from 3 to 8 is not yet ready. So the highest one is T8, or the area's top content tier.
- DA, built as written, would open every Ear session with five Harmony L8 or Melody L8 jazz items for a beginner.
- The harness models a single tier, so it never exposes this. The "challenge rises" text (§3.3) makes things worse: it says a higher tier can become ready first, but never names which tier coverage serves.

**(b) The condition is vacuous.** "…or below the tier's median Kish size": with |E| ≥ 2 and unequal sizes, some exercise is always below the median. So the rule never switches off until the tier is ready. That may be intended, but then it should say "always".

**(c) The figures depend on an unstated mode.** gate15 has two coverage modes:
- `GAPMODE=uc`: serve under-covered exercises until each is usable, then stop;
- `GAPMODE=bal`: always serve the least weighted n first.

My reruns at N = 8 000:

| Cell | Spec (`f15`) | `uc` | `bal` |
|---|---|---|---|
| L6, 3-choice, 3 days a week, 10 a day, half two-choice (the worst liveness cell) | 65.5 % | **52.7 %** | 64.5 % |
| G6, 4-choice, 5 days a week, 10 a day, pure | P 0.848, population median 25 | 0.846, 28 | 0.840, 28 |

So the published liveness figures were produced with `bal`. A DA built from the text's "until coverage" reading lands at about 53 % in the worst cell.

**Fix.**
1. Define the target tier: "the lowest tier above the area's level that has an eligible exercise open on the Path (its unit reached); if the learner is already ready there, the next one".
2. State the service: "while that tier is not ready, the first 5 Ear-dose picks of each Ear session go to its eligible exercises in ascending weighted n_e (ties at random)". This is gate15 `bal`.
3. Drop the median-Kish clause.
4. Name `GAPMODE=bal` in §3.3's harness paragraph and in `measure/ear-gate.py`.
5. Add a DA fixture: a Level 2 learner's coverage picks come from T3, never T8.

### M3. The seal contradicts the new step-kind rules (§5.1 vs §5.3)

**What §5.1 now says (v12, Z9):**
- a game step is "never `secured` and never closed by play … it counts as **done for the seal** once introduced";
- bonus steps are "never required for the seal".

**What §5.3 still says:**
- instrument units: "every concept ✓, every technique node closed, **every other step closed**, and the checkpoint";
- Ear units: "**every step closed**".

Built from §5.3, a unit with a game step can never seal, and a bonus step blocks the seal. Built from §5.1, both seal. `nearMastery` / `missingFor` (§5.2) count closed steps against the seal, so their "one more step" copy is wrong for these units too.

**Fix.** In §5.3, write: "every other step closed, **except** game steps (done once introduced, §5.1) and bonus steps (never required)", for both instrument and Ear units. Then add a G5 fixture: a unit whose remaining steps are 1 introduced game step and 1 unplayed bonus step seals.

### M4. G1-j still scans "migrations dated ≥ 20261220", and live migrations it cannot change fail it (§9.1 G1-j; A-SOCIAL claims the fix)

**The rule.** G1-j (:1726): "Migrations dated ≥ 20261220: no `p.rating` / `pr.rating` / `rating_at` read".

**The live files fail it:**
- `20261221000000_toneturn_league_names.sql:42`: `select p.rating into r from public.toneturn_profiles p where p.id = me;`
- `20261230000000_toneturn_league_unknown_age.sql:38`: the same.

Both are live and immutable, so the guard fails on day one.

**The claim.** SOCIAL §9.1 asks for "migrations dated ≥ 20261231". A-SOCIAL (:2091) says "§9.1 G1-j (scope "migrations dated ≥ the PM main migration") … is applied", but the G1-j row is unchanged. §9 scope (:1704) already says "every new migration (dated ≥ the PM main migration)", so the two lines now disagree.

**Fix.** Change G1-j to "migrations dated ≥ `20261231000000` (the PM main migration)". Add a fixture: the two live league files are out of scope, and a new file reading `p.rating` fails. Note that S1 (`20270103000000`) replaces the live league body, so phase 7's drop is safe (SOCIAL §6 row 7).

### M5. G8-i still holds a two-device fixture that contradicts device-bound resumes, and the warm and retry merge lines lack the "unless shown" qualifier (§9.8 G8-i; §3.3 Offered)

**The resume fixture.** G8-i's "**Two devices (R5):**" fixture reads: "device A starts a round and abandons it at item 4 …; device B syncs, **resumes it**, and abandons it again → the merged record is `failed`".

v11 B2 (§3.3 Abandoned) says the opposite: "A resume is allowed only on the device that started the round; every other device sees an `abandoned` or `open` round of another device as **closed**". The same G8-i cell's own fixture (b) agrees with the rule: "only A's resume counts, B's attempt is a new round". A correct build fails the R5 fixture.

**The warm and retry lines.** G8-i's v10 merge lines ("two first rounds … on one `localDay` … → the later is a retry"; "a round started inside another device's warm window → `warm`, discarded, k unchanged") and the §3.3 Offered row's cross-device sentence (:660) are unqualified. The round-record row and fixture (a) say a **shown pass** is absorbing.

**Fix.**
1. Rewrite the R5 fixture: "B, after sync, cannot resume A's abandoned round; it sees it as closed (k + 1), and B's attempt is a new round, a retry".
2. Add "unless its outcome was already shown as a pass" to both v10 merge lines and to the Offered row's cross-device sentence.

### M6. The guard scope collides with the changelog history that §8.11 keeps in version.ts (§8.11, §9 scope, G2-j, G9)

**What §8.11 decides (v12).** The pre-release `CHANGELOG` entries "stay in version.ts as developer history and are never rendered", and "G2 and G7 scan every rendered entry".

**What the scope says.** The §9 scope is `src/**/*.{ts,tsx,css}`, which includes version.ts, plus "every i18n catalogue in every locale".

**What the extractor does.** scripts/i18n-extract.mjs walks all of `src` (its SKIP has no version.ts entry), so the old entries are in the catalogues. Checked: i18n/source.json holds "Ear Index: one number for your ear, built from the hardest items you beat, with its history" (version.ts:1671). Audit D also counted rank ×7, rating ×5, grade ×10, דרגה ×17 and דירוג ×7.

**The result.** As written, the following fail on text that is never shown:
- G2-f / G2-g on version.ts strings;
- G7 on catalogue keys;
- G2-j (c) and G9.6 on locale values.

The spec never says how version.ts or the extract is exempted.

**Fix.**
- Move the pre-release entries to `CHANGELOG_ARCHIVE` in a file outside the extractor's walk (or add it to SKIP), and exclude that file from the §9 scope by name.
- Merge-prune their catalogue entries in G2-j (a) as orphans.
- Add a fixture: an archived entry containing "Ear Index" passes, and the same text in a post-release entry fails.

### M7. Month in review reads level rises from `AreaRec.u`, which holds only the latest rise per area, so past months lose them (§6.21)

**The rule.** §6.21: "Moved up: <AxisName> to Level 3" comes "from `AreaRec.u` in the month".

**Why that loses data.**
- `AreaRec.u` is one date per area, the last rise (§2.10).
- If an area rises in November and again in December, November's review, and the November share image opened later, no longer shows the November rise.
- The server cleaner also drops `u` older than 14 days when it trims (§10.2 step 2).

**The right source exists.** The level-up log `ax:<course>:log:level` (§2.8) holds every rise with its id `<course>:<area>:<to>`, and §6.18's Insights card already reads it.

**Fix.** "Levels up: every `LevelUp` in `ax:<course>:log:level` whose date falls in the month; per area, the highest level reached that month". Add a fixture: two rises of one area in consecutive months each appear in their own month.

---

## Minor

**m1. Stale pins.**
- The header (:9) and Inputs name "SPEC-SOCIAL v2". The live spec is v2.1, and §10.2 already cites v2.1.
- §14 (:2105) says "DA's next version re-pins PM **v11**"; it should be v12.
- SPECS-INDEX :18 and :46 still say "PM AI section (pending)", although §6.28 now exists.

**m2. A-SOCIAL is claimed but not fully applied.**
- §8.5 still points `toneturn_league()` at 20261121:38–39, and the rating rows were not repointed to SOCIAL §3.1 / §3.2 / §3.4 / §3.8 (SOCIAL §9.1 §8.5 row).
- §8.10 has no socialRound.ts:170 row ("mastered a phrase" → SOCIAL §3.4's phrase text).
- §10.2 step 4 should say it starts from the **live 20261230 body** (names, unknown age = young, profile join), or leave the league to S1. A `create or replace` written from the 20261121 body would revert the live privacy fix until S1 lands.

**m3. AI cache and prompt scope (§6.28).**
- "A column in `toneturn_ai_cache`, 20261201000000" is wrong:
  - 20261201000000 is the live migration that created the table;
  - the key is `sha(\`${kind}|${model}|${lang}|${naming}|${context}\`)` (toneturn-ai/index.ts:111), so `promptVersion` only needs to go into the hashed string, with no column;
  - any schema change must be a migration ≥ 20261231 (SOCIAL `social-migration-versions-grow`).
- Bringing `supabase/functions/**` into G7 scope makes prompt text hit `/\blevels?\b/i` ("Never invent scores, levels …", index.ts:43; "at their level", the explain prompt). Deno code cannot import levelLabel.ts, so list these texts as AL.

**m4. Hebrew copy splits.**
- "introduced" is "הוכר" in §5.1 (game steps) but "הוצג" in §5.0 and §6.6 node tags.
- Momentum's ring (§4) is "לא משנה את הרמה", while `LEVEL_WORDS.notCounted` is "לא משפיע על הרמה". G3 requires the `[data-level-word]` text to equal the `LEVEL_WORDS` value, so pick one.

**m5. G3-z misses cited zeros.** Run in node, the §8.13 patterns do not match:
- "0 practice days" (§6.22, progressSeries.ts:310);
- he "השבוע: 0 מתוך 3 ימים" (PracticeDiary weekNow);
- placeSpark.ts:48's actual Hebrew "0 סגורים · +0 בחודש" (the code says סגורים, not נסגר).

Extend the patterns:
- en: `(clean|closed|min|minutes|of|practice|days|takes)`;
- he: `(נקי|נסגר|סגור|דק|מתוך|ימי|טייק)`.

**m6. G3-bar vs the top bar.** §2.2 says the bar "may be full only at `top`", but G3-bar forbids `aria-valuenow=100` outside effort bars. A Level 8 row fails. Exempt bars inside `[data-level=<top>]`.

**m7. "XP shows only on the league card and in `XpLine`" (§4, P2)** contradicts §6.19's Totals tile (XP) and the History rows' "+XP". Reword to "the effort goal is minutes; XP is never a goal".

**m8. "Exercises at target tempo" only rises, but no state is defined (§6.3).** A count that keeps an item once reached needs a sticky per-item mark, synced and merged earliest (for example `ItemState.targetAt`). Today `passLog` keeps 60 entries (ladder.ts:157). Name the field and its merge.

**m9. §6.27's Home sheet "starts the per-axis test (SPEC-PLACEMENT §9.4)".** PL §9.4 is the gated re-test card (2-tier gap, once per 30 days). No on-demand per-axis entry exists in PL. Either show the sheet's rows only when `earRetestDue` lists the axis, or relay an on-demand entry, and its 30-day window, to PL.

**m10. The Path header "Level 3 · ≈ ABRSM 4 · k units left" (P7) can read "0 units left".** That happens when every unit is sealed but the level is not reached (an Ear round pending, or an instrument level waiting on passes). Specify the k = 0 text, for example "all units sealed · a short check is next" (Ear).

**m11. Round 9's m6 is half fixed.** §6.15's after-placement copy "Your level is confirmed as you play" / "מתאשרת תוך כדי נגינה" has no Ear variant. PL `pl-ear-copy` forbids "play" for Ear.

**m12. Audit items with no home.**
- Mock-exam (`exam: true`) answers: trials or not (audit C M11).
- Game key cells in the hand map (audit C L3).
- Internal keys not listed in §7: `puzzle_results.band` and its band-word CHECK, `shared_phrases.level` / `grade`, and the phrase payload `grade` (audit D S3, S4).
- index.html (the folded "jazz" course, :17) and the manifest are outside the Z4 guard scope (audit D I9, N7).

**m13. Harness vs rule.**
- The rule's cold cap is 5 per exercise per **8 h**. gate15's `CAP5` counts per **day**. That is conservative for time, but say so.
- The §3.3 Offered row's two-course figures are gate14's: gap 6.7 %, and population median "14–25 days against 11–21". gate15 gives `Bcold` up to **6.85 %** and population medians ≤ 25 days (P ≥ 0.79). Update them.
- gate15 lets no learner practise during a cooldown (`act = … & (d >= next_ok)`). Round 8 called this immaterial; state it as unmodelled.
- The 7-offerable-day close never fires in the model, because a resume always happens on the next active day.

**m14. `EarTrial` details (§3.2a, §10.1).**
- Condition 3 ranks by "`at`"; the store field is `ts`.
- The legacy proxy's `cold` is "first-per-skill-per-day", not §3.2's contrast rule (first 5 per exercise per 8 h).
- The retention claim "nothing readiness reads is ever dropped" is false when the last round at (area, t) was warm, abandoned or closed with LLR ≥ 0: readiness still reads trials from before it, and the 400 cap is per (area, t), not per exercise.
- Growth since the last round is unbounded for a learner who never becomes ready.
- `cold` is set per device, so two offline devices can each bank 5 per exercise per 8 h.

**m15. The §3.4 "Content gaps" summary line** lists 5 gaps. The table lists Melody L2, L4, L5, L7; Harmony L0, L1; Rhythm L0, L3; Theory L2, L6; Improvisation L1–L4; and every Sight-reading tier. Make the summary point to the table.

**m16. G2-j (c)'s flat retired-word check meets sense-dependent entries:**
- de Stufe, which is the Degree word;
- it grado, also the Degree word;
- fr classement, which is also league standings.

State that a retired entry carrying a sense qualifier is judged by G9.6 / G9.7's classes, never by plain substring.

**m17. Citations and structure.**
- `runningBest` is sessionReward.ts:140–158, not "SessionEnd (:139–158)" (§8.13 and §6.24).
- LickTrainer.tsx:104 is the `Stars` definition (`of = 5` default), not its call.
- §14 lists open relays after "No owner question is open". Move them under a heading of their own.

**m18. The source rule is default-allow (§3A.1, G8-m).** "Only **untagged** lesson and channelled drill events pass", so a new writer that forgets `src` passes.
- Make the allow-list explicit (`src: 'lesson' | 'drill'`). G8-m's registry already enumerates the call sites.
- `practiceEvents()` is BADGES-owned (A-PM-3, B13). Adding a `source` filter is a change to BADGES / TV, so add it to the open relays.

---

## Round 9 status

| Item | Status |
|---|---|
| B1 trial store | **Fixed:** `EarTrial` with every field, its rows, shards, the guards, A-SM-10 and the legacy proxy. Details in m14 |
| B2 round merge | **Fixed in the rule:** a shown pass is absorbing, resumes are device-bound, cooldown and retry come from the union. The stale R5 fixture and missing qualifiers are M5 |
| M1 unit | **Fixed.** Spot-checked the recount (Melody L1 = 4, L3 = 3, L6 = 3; Harmony L4 = 3, L5 = 4, L7 = 6; Rhythm L2 = 3; Theory L1–L7): all match the tables with dictation removed |
| M2 coverage | **Fixed in intent.** The rule's target tier and mode are wrong (M2) |
| M3 contrast | **Fixed:** the contrast = exercise, and the cap is modelled (per day, m13) |
| M4 grouping | **Fixed:** one rule. Summary list in m15 |
| M5 G7 Step | **Fixed:** all 9 positives match in node; rush.ts:242, "every step of the scale" and "First steps" do not; "the bass steps 4–♯4–5" matches and passes by AL as stated |
| M6 G8-i away | **Fixed** |
| M7 round rows | **Fixed** (per-area shards, 365-day compaction) |
| M8 any-course card | **Fixed** (Ear sessions only) |
| M9 A-H2-7 | **Fixed** |
| m1, m2 | **Fixed** in the spec and in gate15 (:199, :202) |
| m3, m4, m5, m7–m10, m12, m13 | **Fixed** |
| m6 | **Half fixed** (m11) |
| m11 relays | Listed. DA's re-pin target is stale (m1) |

## Zoom-out decisions

| Decision | PM home | Status |
|---|---|---|
| P1 when you practise best | §6.19 | done |
| P2 one goal in minutes | §4, §6.7, §6.22 | done; wording in m7 |
| P3 records | §6.20 | done; matches BADGES §4 |
| P4 Month in review | §6.21 | data source wrong (M7) |
| P5 target-tempo count | §6.3, G5-idx | storage undefined (m8) |
| P6 projection | §6.3 | done |
| P7 Path bar | §6.6 | done; k = 0 case (m10) |
| P8 session end | §6.9, §6.24 | done |
| M1 games | §3.2 R-game, §3A.1, G8-m | done; default-allow (m18) |
| M3 licks | §5.1 | done |
| M4 probe | §2.2, A-COACH | done |
| M5 Momentum | §4 | done; Hebrew split (m4) |
| M6, M9 | A-DA relays | done (DA's to adopt) |
| M7 hints | §3.2 R-hint | done |
| M10, Z6 AI | §6.28 | cache wording (m3) |
| Z4 guard scope | §9 | changelog collision (M6); index.html (m12); G1-j (M4) |
| Z9 closing rules | §5.1 | seal contradiction (M3) |
| Z10 unowned screens | §6.19–§6.27 | done; Home sheet entry (m9) |
| Decision 5: migration rename and rank CHECK | §10.2, step 6b | done |
| Audit A G-A1 … G-A12 | §8.13 and §6 | each has a fate and a guard (G1-n, G1-o, G1-d, G2-l, G2-m, G3-bar, G3-z, G5-idx, G7-he-bare); G3-z gaps in m5 |
| Audit C H1–H4, M2–M4, M7 | §3A.1, §5.1, A-DA, A-COACH, §4 | done; M11 and L3 open (m12) |
| Audit D A1–A7, I1–I10, S1, S2, N1–N4 | §6.28, §9, §10.2, §8.11, §6.26 | done; S3 / S4 / I9 open (m12) |

## Gate spot-checks (gate15 as written, `RETRY=a0.005 RTF=0.75`, N = 8 000)

| Cell | Spec (`f15`, 40 000) | Mine |
|---|---|---|
| gap 0.8, 4-choice, 5 days a week, 20 a day | 6.96 % | 6.79 % ± 0.55 |
| honest worst (3-choice, 5 days a week, 5 a day, half two-choice) | 0.14 % | 0.15 % ± 0.08 |
| G6, 4-choice, 5 days a week, 10 a day | P 0.848, population median 25 | 0.846, 28 (`uc`); 0.840, 28 (`bal`); the median crosses a weekend boundary |
| G6, 3-choice, 3 days a week, 5 a day, half two-choice (no median) | P 0.443 | 0.439 |
| L6 worst (3-choice, 3 days a week, 10 a day, half two-choice) | 65.5 % | **52.7 % (`uc`)**, 64.5 % (`bal`) |

**Tallies from `f15_all.jsonl`.** They reproduce every published count:
- G: 132 of 216 cells hold, P 0.76–0.98; the exceptions have medians of 31–79 days; 4 lose5 cells have no median.
- G6: 91 of 216 hold; 6 cells have no median, P 0.43–0.48.
- L6: 18 of 48 hold; the rest are at 65.5–88.9 %.
- A ≤ 0.14 % (P(ever ready) ≤ 2.9 %); A6 0 %; S1 ≤ 2.9 %; S4u 0.3 %.
- H ≥ 93.0 %, H6 ≥ 94.6 %, Hcold ≥ 93.6 %; Gcold P ≥ 0.79, population median ≤ 25.

**What the model implements:**
- readiness over every exercise (`usable.all`) with the harmonic `n_eff` and a mean-only floor;
- the cold cap, **per day per exercise** (`CAP5`);
- the coverage service (published results use `GAPMODE=bal`, M2);
- the real tier sizes (|E| = 1, 3, 4 and 6 cells present: 28, 616, 12 and 336 cells);
- the item floor min(2, |E|);
- the first and retry α with the ¾ truncation;
- the growing cooldown with a fresh record;
- resume-on-next-active-day, which stands in for the offerable-day close.

**What it does not model:**
- the 8-hour (rather than daily) cap window;
- practice during a cooldown;
- the 7-offerable-day close itself;
- multi-tier coverage targeting (M2);
- cross-device rounds (the G8-i-c exception).
