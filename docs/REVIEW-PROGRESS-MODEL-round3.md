# Review: SPEC-PROGRESS-MODEL v3, round 3

**Reviewer.** Independent. I read the spec cold on HEAD `e1253a59` (branch `redesign-v2`). No `src/` or `supabase/` file has changed since v3's base. I also checked:
- the code;
- the public/i18n catalogues;
- the live DB, with read-only catalog and aggregate queries only;
- SM v7, H2 v20, DA v7, TV v8 (working tree), SPEC-BADGES v1, EI, AUDIT-FRESH-ITEMS and round 2.

**Method.**
- **Leftover scan.** I wrote my own literal scanner, following the rules of S.0, over `src/**/*.{ts,tsx}` and the catalogues. It finds 391 level-word lines in 126 files. Every one of the 358 lines Appendix S.1 lists is a real hit, so nothing is stale. 33 hits are unclassified: 23 are artefacts or class lists, and **10 are real** (R1). I also ran scans for grade, metal, master, rank, rating, band and stage / round, and diffed each against every `file:line` the spec cites.
- **Guard regexes.** I ran each one over the real strings.
- **SPRT.** I re-simulated it with 40 000 runs per cell. I also ran a 90-day learner simulation with readiness, cooldown, fresh trials after a fail, and the seeded path.
- **DB.** Catalog queries for the constraints and functions; the census; `pg_column_size` of payload literals.

**Verdict: NOT CLEAN.** There are 7 blockers.
- The model core is sound: the majority rule, `courseHW` / `N_last`, the epoch, and the R3 strengthen redesign.
- The leftover inventory still has a systematic hole, and it has no word discipline outside en / he.
- Two guards fail on the spec's own copy.
- The seeded round bypasses readiness.
- The round does not fit DA's block.
- Three carry-over routes are not wired.
- The new size constraint rejects realistic payloads.

---

## Blockers (ranked)

### R1. The level scan drops every bare "Level" string, so Appendix S is not complete

**Evidence.** S.0 skips id-like strings (`^[a-z0-9:_./~-]+$`). The output behaves as if that filter ran case-insensitively: no single-word "Level" / "Levels" string appears in S.1. My case-sensitive run finds 10 such lines.

**Lines missing from App. S and from §6.17 / §8, all shown on screen:**

| Line | Text | Where it shows |
|---|---|---|
| `ui/Flight.tsx:190` | `lvl: 'Level'` | rendered in the run HUD (:693, :763) as "Level 3". The he twin :221 is `'שלב'`, but D1 makes a position inside a run a **Round / סבב** |
| `ui/LickTrainer.tsx:74` | `lv: 'Level'` | "Level N" on every lick card (:630). The he is already `'שלב'` |
| `ui/PeakHunter.tsx:61` | `level: 'Level'` | the game's level picker (he :95 `'שלב'`) |

**Missing from App. S, but the twin or key is cited elsewhere:**
- en twins of ST lines: `ui/Drills.tsx:211` (he :225 is ST), `ui/ImprovRules.tsx:14` (:15), `ui/ReharmSpot.tsx:59` (:90), `ui/TranscribeRace.tsx:48` (:77), `ui/TranscribeCoach.tsx:28`;
- `i18n/strings.ts:417` `tfLevelLabel` (in §8.3, not S.1);
- `ui/TeacherLoop.tsx:46` (inside §6.14's :45–57 range, not S.1).

**Two more rating leftovers, uncited:**
- `ui/App.tsx:4332`: the Insights entry subtitle "Ear Index, hand map, …" / "מדד האוזן, …". §6.18 removes only the number at :4328.
- `engine/analysis/profile.ts:209`: the insight card "Ear Index up {d} in four weeks" / "מדד האוזן עלה…". §8.1 cites :109, which is the field's comment.

**Why it blocks.** §8 and §9 make Appendix S the build checklist ("must match Appendix S"). As written, the phase-0 baseline will not match, and in three places a visible "Level" has no target.

**Fix.**
1. Re-run S.1 with the id filter case-sensitive.
2. Classify the 10 lines: Flight → Round / סבב (en and he); LickTrainer, PeakHunter and the en twins → Stage.
3. Add App.tsx:4332 and profile.ts:209 to §6.18 / §8.8.
4. Add a fixture: a bare `'Level'` string is a G7 positive.

### R2. "One word, one meaning" holds only in en; he collides, and the 6 other catalogues have no rule or guard

**Hebrew.** D1 makes Stage = **שלב**. The app already uses שלב for **Step**:
- `ui/Drills.tsx:2505`: the session step counter "Step {n} of {m}" / "שלב {n} מתוך {m}";
- `topicsProgGames.ts:211–214` ("Step 1" / "שלב 1", allow-listed in §9.7).

So in Hebrew, "שלב 2 מתוך 5" (a session step) and "שלב 3 מתוך 12" (a content Stage) look the same. That fails U4.

**The other locales.** The catalogues map en source → translation. Today:
- de translates both the skill "Level" and the content "7 levels" as **Stufe / Stufen** (`"Level" → "Stufe"`, `"7 levels" → "7 Stufen"`);
- the natural de word for "Stage" is also "Stufe";
- fr uses "Niveau" for both; ja uses "レベル".
- de alone has 336 keys that hold "level".

§2.5 says only "extract and translate". Nothing requires the Level, Stage, Round and Step words to differ per locale. G7 and G3 test en / he patterns only, so a de screen can show "Stufe 3" for the skill and "Stufe 3 von 12" for the material, and every guard passes. The owner's concern ("no leftovers", one meaning) is unguarded in 6 of 8 shipped languages (memory: languages-plan, i18n-status).

**Fix.**
1. Add a per-locale term table to `LEVEL_WORDS` (Level / Stage / Round / Step / Place), with distinct words fixed by the spec. For example, he Step = "צעד", which the spec already uses in "עוד צעד אחד". For de, pick distinct words, such as Level → "Level" and Stage → "Stufe", or Level → "Stufe" and Stage → "Etappe".
2. Add a catalogue guard (G2-j or a new G9):
   - every catalogue value of a Stage key avoids the locale's Level word, and the reverse;
   - the old level-word translations of renamed keys are purged.
3. Add de and ja cells to U4 / U15.

### R3. G3 and G7 fail on legitimate text, including the spec's own copy

**G3 (§9.3).** Its rule is that any text node holding `\blevels?\b` or רמה must sit inside `[data-level]` / `[data-stage]` and equal its label. `LevelName` renders `[data-level=n]`, a numbered level. These `LEVEL_WORDS` phrases from the spec carry no n, yet appear in the render set:
- "Piano · course level" (§6.1 hero);
- "Does not change your level" (§4 Effort card);
- "Find my level" (Path.tsx:62, Stats.tsx:145);
- "Level in Piano" (§6.13);
- "Practice — not counted toward your level" (§6.8, Recap);
- the Progress empty copy (§6.2);
- "Your level is confirmed as you play" (§6.15);
- "Your course level appears after your first exercises" (§2.3).

Each one fails G3 as written.

**G7 over the catalogues.** §9 puts `public/i18n/*.json` in scope. But the AL allowance is by (file, line, text), and catalogue keys have no line. Every key holding an AL text (audio level, mixer level, posture) or a `LEVEL_WORDS` phrase fails.

**G7's stage / round rules have no inventory.** S.0 has no stage / round scan, so the baseline cannot list their hits. My scan finds hits that would fail G7 in fail mode with no class:
- `ui/StageStrip.tsx:32` (aria "Stage {n} of {m}" / "שלב … מתוך");
- `ui/Drills.tsx:2505` (Step, R2);
- `ui/NameTune.tsx:17` and `ui/TuneUp.tsx:20` ("Continue — round {n} of {m}": a legitimate Round, outside levelLabel.ts);
- `ui/Workout.tsx:123` ("{c} מתוך {o} שלבים של יחידה");
- `i18n/measureText.ts:212` (prose "השלב של שקט…").

**A Hebrew false positive.** `[ובכלמש]?ה?שלב(ים)?\s+(מתוך|של)` has no right boundary. "של" matches the start of שלו / שלה / שלכם, so familyBass.ts:164 ("לפני השלב שלו") matches.

**Fix.**
1. Add `LevelText` (`<span data-level-word="<key>">`) for un-numbered `LEVEL_WORDS` phrases. G3 accepts a text node equal to the rendered value of its key.
2. G7 on catalogues: a key passes when it equals the en value of a `LEVEL_WORDS` key or an AL text. Allow-list by text, not by line.
3. Add an **S.3 stage / round scan** and classify its hits. Add `LEVEL_WORDS.roundOf` and `stepOf`.
4. Write the Hebrew rule as `(מתוך|של)(?![א-ת])`, with fixtures for שלו, שלה and שלכם.

### R4. The seeded round has no accuracy condition, so the false-promotion gate fails for every learner with carry-over

**The trigger.** §3A.4 offers a check for rows 2–3 when the area "has ≥ 20 trials on ≥ 3 days at t". That is an *alternative* to §3.2 readiness, with no accuracy term. G8-g codifies it: "a pianist with ≥ 20 fresh `k-ear` trials … is offered a Level 3 round". It never mentions accuracy.

**What it does at q 0.5.**
- The first round passes **9.1 %** of the time (my SPRT reproduction: q 0.5 → 9.1 %).
- After a fail, §3.2 condition 4 applies. My 90-day learner simulation gives a further **2.9–6.5 %** (5–20 counting trials a day, ρ 0.1–0.3, 3 days a week).
- Cumulative: 1 − 0.909 × 0.955 ≈ **13 % > 10 %**.
- Passing gives t and every level below it, so a lucky pass jumps up to cap + 1 levels at once.

The §3.3 gate names "retries included" but not the seeded path.

**Fix.**
- Drop the alternative trigger: a seeded round needs §3.2 readiness, on carry-over plus own trials.
- Put the seeded path into the cumulative harness gate, and into G8-g with an accuracy condition.

### R5. The round does not fit DA v7's block, and a cut-off round is undefined

**What PM v3 says.** A sequential round of 10–30 items. My runs give means of 15.8 items at q 0.5, 20.1 at q 0.7 and 19.3 at q 0.75; 4-choice medians 12–20; a 30-item maximum. PM puts this at "about 2.5–3.5 minutes", which is about 9–10 s per item.

**What DA v7 says** (unchanged; it adopts PM v2):
- "10 items at the ready tier (≈ 2.5 min of 15-s answers + a brief), **3 minutes**" (DA:277, :298);
- the ledger closes the round at "its clock, ≤ 3 … (10 answers, **or ran to its budget**)" (DA:590);
- its fixed-cost model reserves 3 (DA:143–144).

**The gap.**
- At DA's own 15 s per answer, the mean round is **4–5 min**, and the 30-item tail is **7.5 min**.
- Melody T3+ (dictation, figure-out), two-part and harmonic dictation take far longer per item.
- A round "ran to its budget" stops before the SPRT decides, and no rule says what an undecided round means.
- A-DA's one line ("follows §3.3 (SPRT, 10–30 items)") does not change DA's minutes, ledger or fixed cost.
- The copy disagrees with itself: §3.3 "about 2–3 minutes"; the §3.3 simulation "2.5–3.5"; §3A.4 "about 3 minutes"; A-EI-1 "2–3".

**Fix.**
1. Give a per-item time model per exercise kind, and the round's expected and 90th-percentile minutes per area.
2. Amend DA: reserve the round's p90 minutes (or cap it), and define truncation. For example, the LLR persists and the round resumes next session; no decision while it is open.
3. Make one minute figure for the copy.

### R6. Three §3A.2 carry-over routes cannot fire, or bypass the freshness fix

§3A.2 says only novel `ear-fresh` / `page-sight` takes count. A-H2-4 and G8-a / G8-h say rows 2, 3, 4 and 6 write Ear skills. Against the code:

- **Row 6 (time families) is dead.**
  - `k-rhythm`, `b-time`, `d-time`, … are in neither `EAR_FAMILIES` nor `READ_FAMILIES` (channel.ts:11–17).
  - `defaultChannel` returns `page-known` for them today (channel.ts:31). The §3A.1 rewrite returns `played` for derivable families.
  - So they never carry `ear-fresh` / `page-sight`. Row 6, its §3A.4 cap row ("Rhythm (row 6) → Time") and A-H2-4 row 6 never write.
- **Row 4's families do not match the code's reading set.**
  - `d-notation` and `d-indep` (row 4) are not in `READ_FAMILIES`, so they are never `page-sight`.
  - `b-posread` and `b-up-read` *are* in `READ_FAMILIES` (channel.ts:17) but are missing from row 4.
- **Row 3 (sung) is outside phase E0.**
  - Voice events are built in `ui/Vocal.tsx:1146–1150`. They carry primary skills (`sight` / `singing` / `technique`), not via `drillEvents` or `secondTag`, and they have no `ch`.
  - E0 adds `ch` only at the three Drills.tsx call sites (G1-m), and G8-a enumerates drill families only.
  - So known repeats of sung items keep feeding Ear skills. This is the L2 leak class through another door, and §3.2 cannot tell fresh from known for them.

**Fix.**
- Row 6: either define its channel (e.g. a generated rhythm above the seed high-water → a new `time-fresh` channel that row 6 accepts), or drop the row and its cap entry.
- Row 4: set its family list = `READ_FAMILIES` ∪ {the drum staff families}, and add those to `READ_FAMILIES`.
- Row 3: add `ch` to the Vocal.tsx event builders in E0, plus a G8 case for voice.

### R7. The new 4096-byte constraint rejects a realistic payload, and the failure takes the whole profile save with it

**The constraint.** It measures `pg_column_size` (binary jsonb). §2.10 estimates text size ("≤ ≈ 3.4 KB of text for 6 courses"). Measured on the live DB with literals:

| Payload (v2 shape) | text bytes | `pg_column_size` |
|---|---|---|
| 6 courses × 8 areas, `{l,i,p,u}` | 2 596 | **4 762** |
| 6 × 8, `{l,i,p}` | 1 780 | 3 802 |
| 4 × 8, `{l,i,p,u}` | 1 731 | 3 178 |
| the cleaner's own limit: 6 × 12, all fields | 4 216 | **8 362** |

**What happens.** `toneturn_set_profile` writes `course_levels = toneturn_clean_course_levels(p_course_levels)` in the **same UPDATE** as country, icon, privacy and birth year. A rejected `course_levels` raises, and the user's other profile edits are lost too. The dry run tests only a one-area payload.

**Fix.**
- Make the cleaner guarantee its output fits. For example, drop `u` older than 14 days, then `p`, then trim areas; or raise the limit to 16 KB.
- Add a dry-run case with the worst payload the cleaner allows (6 × 12, every field).

---

## Minor notes

**m1. G2-c misses interpolated and bare "Grade".**
- `stringsOf` strips `${…}`, so `grade ${g}` (socialRound.ts:166), `Grade ${n} riff` (bassRiffFeel.ts:72, guitarFirst.ts:226) and the bare labels 'Grade' (encore/bits.tsx:88, Pieces.tsx:58) no longer match `grades?\s*\d`. Round 2 flagged the socialRound case, and it is still uncaught.
- Add `\bgrades?\b` on strings that held an interpolation, and bare `^grades?$`.
- `\bto\s+grade` flags the verb "To grade" / "to grade" (TeacherLoop.tsx:48). That is fine only through the line allowance; say so.

**m2. G7 Hebrew misses some forms.** It allows one prefix letter only, and a short suffix list. "שברמה", "וברמה", "כשהרמה", "רמתו", "רמתה", "רמתנו" and "רמתם" all pass. No current hits; add fixtures.

**m3. G2-e matches "gradually".** `ה?דרג(ה|ות|ת)` matches "בהדרגה" and "הדרגתי". No render-set hit today, but strings.ts, measureText.ts and ad.ts use them. Add the allowance.

**m4. G1-g misses levelStars' literal returns.** In plan.ts:189–190, `return 5` / `return 4` follow a comparison on `n` (not a stars identifier), so G1-g does not see them. Add a property test: `levelStars`, `masteryStars` ≤ 3.

**m5. State the readiness formula.**
- §3.2's "recency-discounted posterior (half-life 10, the day-cluster design effect)" can be read as a Beta on the *discounted* counts. Their total weight is ≤ 14.9.
- Read that way, P(q ≥ 0.65) ≥ 0.9 needs recent accuracy ≥ 0.90 / 0.95 / 0.98 at a design effect of 1 / 1.5 / 1.9 (q ≥ 0.87 / 0.93 / 0.97). My sim then gives a q 0.75 learner only 5.6 % levelled within 90 days, so the median-time gate fails.
- With H2 §1.6's rule ("n_eff from the raw counts applied to the discounted counts"), the gates pass: false promotion at q 0.5 is 2.9–6.5 %, and the median time at q 0.75 is 13–25 days.
- Write the formula into §3.2.

**m6. State per-k harness targets.** The stated rates are 4-choice. 3-choice gives q 0.75 → 76.3 % (outside ± 2 of 80), and 5-choice gives q 0.5 → 7.0 %. "± 2 points on real item mixes" fails for 3-choice-heavy areas.

**m7. Melody's top is misstated.** §3.4 says "Melody is `material-top` at 6", but T8 has content. By the grouping rule, the next round after 6 is T8.

**m8. Upward grouping lets lower-tier items carry a round that awards the top tier.**
- Improvisation: group {3, 5} gives L5 with call-response 3 in the mix.
- Sight-reading: group {4, 6} gives L6 (alto clef) with sight-singing items.
- Require ≥ half the items from hi, or a per-exercise floor.

**m9. SPEC-BADGES alignment.**
- There is no "first skill" L-family badge: L02 starts at n = 1, and L01 needs every area. Yet D5 and the §6.12 m14 table cite one.
- BADGES uses `LEVEL_WORDS.allAreas`, which §2.5 lacks.
- "Stage n = game tier index n" is ambiguous. BADGES G02 uses index ≥ 2 for Stage 3, so Stage = index + 1.

**m10. Absorb TV v8.**
- TV v8 adds **A-PM-TV-1**: the teacher's effort line and `course_levels` ignore `shareStats`. PM v3 §4.4 still cites "TV N9" and §10.3 says "Teachers follow TV's floor". Write "teacher: always" into the privacy row.
- TV:354 shows the Ear hint without PM's hidden-until-the-gate rule. Flag it back to TV.

**m11. H2 §1.14's second guard needs the same treatment.** A-H2-4 strikes the first guard only. The second, "a `k-ear` take does change the Ear course skills", is now false for `-known` / `played` takes. Qualify it ("a fresh, novel `k-ear` take"), along with traceability rows 18.5-a/b.

**m12. Daily peers need the caller's band.** `toneturn_daily_peers(p_day)` has no band argument. "Same band" needs the caller's band, so add `p_band` (cloud/compete.ts:132) and drop the old overload. `toneturn_daily_results` has 0 rows, so there is no data risk.

**m13. `channelSeen` grows without bound.** It keys every generated item's seed in a synced `ax:` row. Generated items need only the seed high-water; keep `channelSeen` for fixed material.

**m14. One meaning, two classes.**
- AL keeps "level" = loudness in lesson prose: drumsCore.ts:126, :136; instrumentCore.ts:424–425; familyKeysGuitar.ts:60; SettingsScreen.tsx:1138.
- OT renames the same meaning to "Loudness" in measureText.ts.
- U15 would flag the AL lines on any shot. Pick one class.
- measureText.ts:212 en, "The soft-at-speed level", is a drill level (its he is already "השלב"), so it is ST, not OT.

**m15. The changelog is excluded without a reason.** version.ts is out of scope, but `CHANGELOG` renders in Menu and Arcade ("how your rating moved", "Level", metals). Either allow it with the reason "release history", or trim it.

**m16. en twins of renamed he text.** mySong.ts:101 ("feeds your dictation rating") and voice.ts:348 ("melodic-memory rating … pitch rating"): §8.8 renames only the he. Also strings.ts:145 `timedHint` en.

**m17. The geography set is open.** §3A.5 lists "`fret-*`, `string-notes`, `key-notes`, `bass-shapes`, …". G8-d needs a closed list.

**m18. Reliability is not a linking study.** A-EI-3 gates the Ear hint on test-retest r ≥ 0.8. SM §2.6 and EI decision 2 defer grade claims to a *linking study*. The hint is content-based ("covers the aural content of"); say which evidence the gate needs.

**m19. Copy durations.** See R5.

---

## Round 2 status

| Item | Status |
|---|---|
| R1 content "level" / other words | **Partly.**<br>• Every R1 site listed in round 2 is classified.<br>• G7 is case-insensitive and prefix-aware.<br>• The scan misses bare "Level" (R1 here).<br>• No discipline outside en / he (R2).<br>• G3 fails on legitimate phrases (R3).<br>• socialRound `grade ${g}` is still uncaught (m1) |
| R2 phase order | Fixed (E before 2; §3.6 interim; phase-2 test) |
| R3 pathMastery | Fixed:<br>• strengthen leaves only at `keys12` (plan.ts `levelStars` 5 = all keys, statusLadder `keys12` rung exists);<br>• `stale` on closed;<br>• the speed need is gone.<br>One guard gap (m4) |
| R4 round size | Rates reproduce: q 0.5 9.1 %, q 0.75 80.0 %. The plain-path cumulative gate passes under H2's n_eff (m5). **The seeded path breaks it (R4); the block length conflicts with DA (R5)** |
| R5 grouping | Fixed in rule (pay once, no content-less award). m7 and m8 remain |
| R6 legacy | Fixed |
| R7 the 7 steps | Facts confirmed in code:<br>• `fret-chords` :366–377 with `levelPlays` `[]`;<br>• `fret-scales` :489–491;<br>• `string-notes` `BOWED`, `forPlays: ['strings']`;<br>• `INSTR` has no `strings`;<br>• `bass-shapes` levels 1–3 = root / fifth / octave, arpeggios, walking approach.<br>The `inCourse` rule is safe: every `skill: 'instrument'` topic and every game step declares `forPlays`, except `string-notes`, so nothing else leaves Ear. m17 remains |
| R8 H2 §1.14 | Fixed for the first guard; m11 for the second. Rows 3, 4 and 6 are not wired (R6) |
| R9 E0 buildable | Mostly:<br>• `drillEvents` (events.ts:233) and its three call sites match;<br>• `patternIdOf` (channelPlan.ts:58) drops only the key, so a transposed repeat is `ear-known`;<br>• channel.ts:8 and :24–33 match.<br>The vocal producer is missing (R6); m13 remains |
| R10 guard false positives | The listed cases are fixed. New ones: R3, m3 |
| R11 inventory in doc | Fixed in form. Incomplete in content (R1, R3 stage scan) |
| m1 drift | Fixed. Spot-checked 24 v3 cites; all resolve |
| m2 | Fixed. The live rating readers are exactly `toneturn_daily_peers`, `_friends`, `_league`, `_my_classes`, `_report_rating` and `_room_state` |
| m3 | Fixed. The constraint is exactly as quoted. The live cleaner still lists `jazz` / `exam` with pp–ff. New size issue: R7 |
| m4 | Fixed. Live: 1 profile, 3 string values → step 3 hits 1 row |
| m5 | Partly. `band` exists on `toneturn_daily_results`; the RPC signature does not carry it (m12) |
| m6, m7, m8, m9, m11, m15–m19 | Fixed |
| m10 | Fixed in PM; TV not yet (m10 here) |
| m12 | Fixed in PM; superseded by TV v8's A-PM-TV-1 (m10 here) |
| m13 | Fixed |
| m14 | Partly: the "first skill" badge does not exist in SPEC-BADGES (m9 here) |

**Checked and sound:**
- the §2.3 examples, including the m7 guitar case;
- the census: 3 profiles, 1 with `course_levels`, 2 with rating, 2 league rows, 2 rank rows, 4 non-integer level rows;
- step 6 deletes exactly 2 + 4 rows (no null `level` payloads);
- the `toneturn_league` new-player branch reads `p.rating` (step 4 is needed);
- `toneturn_set_profile` is the only other `course_levels` writer;
- the S.1 classified lines (all 358 are real hits; the AL / LW / RT / OT classes read correctly apart from m14);
- the grade, metal, master, rank and band scans: every display hit cited.
