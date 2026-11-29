# Badges: 70 measured definitions, one shelf, one quiet moment (v3, 2026-11-29)

**Status.** v3. It answers review round 2 (docs/REVIEW-BADGES-round2.md: NOT CLEAN, blockers R1–R3, majors R4–R6, minor notes 1–18). Changelogs: §0.4 (v2 → v3) and §0.3 (v1 → v2). Spec only: no code was changed. v1 and v2 were committed by the coordinator (v2 = `62eb9477`); this v3 is not committed.

**Verified against HEAD `b8d069b7`** (branch `redesign-v2`).
- `git diff --stat fdef9de5 b8d069b7 -- src supabase` is empty, so every citation the round-1 and round-2 reviews confirmed stands.
- New citations were read on this HEAD and are given with their symbol.
- **Cross-spec basis:**
  - **SPEC-PROGRESS-MODEL v4** (`f49c0ee4`, "PM");
  - **SPEC-TEACHER-VIEW v10** (`3d3adee9`, "TV"), whose §4.2 kind table already carries the `test` kind this spec defines (§10 A-PM-3).

**Basis.**
- **docs/ANALYSIS-BADGES.md ("AB").** The owner approved all four recommendations on 2026-11-29:
  1. replace the generated badges with the 70 definitions, keeping the curated guitar / bass / voice specials;
  2. no badge XP;
  3. firsts hidden, milestones in "Next up" only once started;
  4. persistence by steady weeks and hours; streak badges 7 · 30 · 100 · 365 days; a hidden "Back at it".
- **PM v4**, used for:
  - D5 (a Level 0 rise gives no moment and no XP; "SPEC-BADGES v2 shows its per-area 'First steps' badge as a badge card");
  - §2.5 `levelLabel()` / `LEVEL_WORDS`, §2.7 `axisLabel()` / `<AxisName>`, §2.8 `LevelUp` (ids `<course>:<area>:<to>`);
  - §3A.1 phase E0 (freshness, `RatingEvent.ch`, `channelSeen`, `time-fresh`, row 4 `READ_FAMILIES` ∪ `d-notation` / `d-indep` staff items);
  - §8.1 (`techniqueOf` deleted with rankBadges.ts);
  - §6.11 the moment (a shared host, "one card per session");
  - §6.12 (defers to this spec);
  - §9 G-rules; `tests/guards/ast.ts` is PM phase 0's helper, which this spec's guards depend on.
- **TV v10**, used for:
  - §4.2's kind table (`resultKind`, the SQL twin `toneturn_result_kind`, `ledgerKindOf`);
  - the three progress operations (`updateProgress`, `mergeSynced`, `replaceProgress`) that replace `saveProgress`.
- **Owner principles (memory):**
  - mature, serious design with no emoji;
  - the Paper icon language;
  - readable contrast;
  - no discouraging zeros;
  - no bar shown full below the top;
  - only measured practice counts;
  - the novelty rule (AUDIT-FRESH-ITEMS R1–R5, built by PM E0);
  - everything connects;
  - no change notices or toasts (no users yet).

**Visual reference.** docs/prototypes/progress-model.html:
- slide 6 (`.lu`, `slideLevelUp` :571) for the card;
- slide 2 for "Next up" rows.

**Tokens.**
- src/studio.css: `--card`, `--st-tonal`, `--st-tonal-ink`, `--ink-dim`, `--radius`, `--shadow-s`, `--st-card-title`, `--st-body`, `--st-caption`;
- src/v2.css: `--lemon`, `--purple`, `--teal`, `--tangerine`, `--lilac`, `--sky`, `--pink`.

**Sections.**
- §0 Decisions
- §1 Catalogue
- §2 Engine
- §3 Retirement and guards
- §4 Records
- §5 Shelf
- §6 Unlock moment
- §7 Pacing
- §8 Fix list
- §9 Build phases
- §10 Amendments to PM v4 (A-PM-3 is the canonical test-take definition, also for TV)
- §11 Owner questions

---

## 0. Decisions

### 0.1 Owner decisions (2026-11-29, binding)

| # | Decision | Where |
|---|---|---|
| O1 | 70 definitions replace the generated badges; the curated guitar, bass and voice specials stay | §1, §3 |
| O2 | Badges pay no XP | §2.1 |
| O3 | Firsts hidden until earned; a milestone appears in "Next up" once started; Levels are previewed in the area rows | §1, §5 |
| O4 | Persistence: steady weeks and hours first; streak 7 · 30 · 100 · 365; a hidden "Back at it" | §1.3 P, F21 |
| O5 | **"New skills" badges** (owner's request, AB §0; AB §4 L family row 1, "an area's First steps (the 'new skill' moment)") | §1.3 L01 |

### 0.2 Decisions this spec makes (UI and measurement; memory: ui-judgment)

| # | Decision | Why |
|---|---|---|
| D1 | **One log, keyed per tier.** `progress.badges: Record<string, string>` keys look like `<def>[:<instance>]#<tier>` (singles carry no `#`), mapped to the ISO date earned. **The sync merge stays a pure union with the earliest date** (`mergeBadgeLog`, badges.ts:1272, unchanged). Keys outside the catalogue are kept but ignored at read. Retired keys are cleaned once, at migration | Idempotent. A client with an older catalogue never strips a newer definition's keys (R7) |
| D2 | **Earned = shown.** A badge is on the shelf the moment it is earned, with its true date. **Only the moment is paced:** at most one card per session; the rest go to the SessionEnd line and a "new" dot | Badges are information (AB §3). Withholding them is dishonest and engagement-contingent (R2) |
| D3 | **Retired ids are dropped. An old key maps to a new one only where the old rule implies the new rule** (§2.7) | No users. The mappings are honest (R6) |
| D4 | **Fine pitch and steady note get written records** (B0): fine pitch as the guess-corrected `progress.finePitch` (v3), steady note as `counts.steadySec` | The data is on the result / the vocal take |
| D5 | Resolved from the code: the chorus bar 0.9 (statusLadder.ts:140); walking lines `b-walk` / `b-up-walk` / `g-bass:walking`; the My song marker `my-song-<course>` + a new `lessons[id].share` | v1 §1.2, confirmed by the review |
| D6 | **A "First steps" badge per area** (L01), on the area's Level 0 `LevelUp`. Hidden; no level-up moment, no XP (PM D5); it gets a badge card when it is the session's chosen card | Restores O5 (R1) |
| D7 | Per-game stages (G02) live on game pages only: not on the shelf, no card, no feed, not in pacing | AB §4 G |
| D8 | **A level test is a `test` result kind, client and server.** Its takes are flagged per take and reach:<br>• no ladder field;<br>• no `App.take()` booking (take count, session tally, band time, plan credit, measured time);<br>• no visible event reader (all go through `practiceEvents()`);<br>• no practice day or streak day, client or server;<br>• no measured minutes.<br>The test ends in exactly one `test`-kind row. Canonical text: A-PM-3 (PM phase E0), adopted word for word by TV | R1 (round 2). It is a bug today, beyond badges |
| D9 | Plain names: ≤ 3 words and ≤ 22 characters. Composed names (L01–L04) use only `<AxisName>`, `levelLabel()` and `LEVEL_WORDS` | PM G3 / G6 / G7 |
| D10 | No metals, no "Master". A tier is shown as I · II · III · IV pips, never by colour alone | PM D4 |
| D11 | **The pacing unit is an event.** All badges earned in one evaluation from one `LevelUp` (a jump), or several tiers of one definition at once, count as 1. **AB's bands are applied to non-Level events.** Level events (L01–L03) are reported beside them, not inside them (§7.1) | Levels are 1:1 with measured progress (PM §2). Each level and each First steps is an owner-requested badge. The learner-visible cadence is held by D2's one card per session |
| D12 | **S02 League is accepted as an effort badge**, like the P family. B3 allows its XP-derived source by name | R8 |
| D13 | **Every tier is reachable.** Every tiered definition whose value is bounded by the catalogue has a `supply()`; its tiers are set per course at ≤ 0.6 × supply, and tiers above that are dropped on that course. Only P01–P05, S01–S05, E06, D04 (own phrases) and R03 (own uploaded pieces) may declare `'unbounded'`, by name. B11 fails otherwise | R4 (round 1), R2 (round 2) |
| D14 | **"By heart" is measured.** R03 counts a whole piece played clean from memory in a measured run. The hand-ticked memo checklist (practiceMethod.ts:259–272, device-local `tt.tuneMemo.v1`) never counts; it stays a study aid. D02 drops its piece rung. The count stays 70 | R3 (round 2) |
| D15 | **The card names up to two more of the session's badges** ("Also: …"). F04 and F05 (the owner's examples) rank with L01, ahead of the rest of F | R5 (round 2) |
| D16 | **Writes go through TV v10's operations:** the badge log is written by `updateProgress(f)`, never by a read-then-put. B0's writers live inside store functions that TV moves to `updateProgress` | m6 (round 2) |

### 0.3 Changelog v1 → v2 (review round 1)

| Item | Fix | Where |
|---|---|---|
| R1 new skill | L01 "First steps" per area restored; v1's "Every Area Open" removed; the card follows PM v3 D5 / §6.12 | §0.1 O5, D6, §1.3 L01, §6 |
| R2 release queue | Removed (queue, reserve, `badgeShown`, `releaseArrivals`). Earned = shown with the true date. Pacing is on the card. Recent, Next up and the pips read one log. Two devices: a card only for keys earned on this device in this session | D2, §2.1–§2.2, §5, §6 |
| R3 test takes | A per-take flag `TakeOpts.test` / `RatingEvent.test`. Ladder state is untouched, only `ItemState.test` is written; events, days, ledger and XP skip it. Moved into PM phase E0 (A-PM-3, buildable, file:line). B6(b) fixed: no F01 from a test | D8, §2.4, §10, §3.5 B6 / B12 |
| R4 pacing evidence | New model on real supply (fresh / sight shapes per course), Levels and First steps included, a placed persona, the spec's course lists. Reported as assumptions only. Per-course tiers from supply; B11 reachability guard; AB bands kept and applied to non-Level events with the rationale (D11) | §1.3, §7 |
| R5 voice sight | Voice removed from F06 / E02 until vocal takes carry a fresh flag | §1.3 |
| R6 migration | Map only where the old rule implies the new. `even-*` and `lick-10` dropped. A new counter `counts.evenCvTarget` replaces the stale `evenCv` min | §2.7, D5 row |
| R7 sync | Pure union; filter at read; one-time cleanup. `statsDays.am` merge is explicit (max per day, the loss documented) | D1, §1.3 P03, §2.1 |
| R8 guards | B2 applies to template text only (names in `data-name`), and L03 / F19 facts are reworded. B3 is enforced through a ctx-only API and a static import check; S02 is accepted by name (D12). B11 and B12 added | §3.5 |
| m1 F12 | via `lickItemId` (licks.ts:519), so line licks count | §1.3 |
| m2 F04 | piano families = `catalog()` ids (generate.ts), not hands alone (drum items are `RL`) | §1.3 |
| m3 F17 | the drum kind is `<level>:<name>`; d-prog in, d-song out | §1.3 |
| m4 T02 | the record must be ≥ 14 days after the first clean take, so it no longer repeats F03 | §1.3 |
| m5 C01 | steps at near / closed (PM §5.1); `pathFacts.tests` excluded | §1.3 |
| m6 E02 / E04 | E02 not offered on Ear; E04 becomes a precision badge (cents) with a day floor | §1.3 |
| m7 P03 | test and placement time leave the ledger's measured kinds (A-PM-3 step 5) | §10 |
| m8 cleanView | stated: it suppresses cards and the SessionEnd line, not the shelf | §6.2 |
| m9 release budget | moot (no queue) | — |
| m10 inventory | Menu.tsx:96, CommandPalette.tsx:33, practiceTime.ts:45, paper/art-core.ts:238, Compare.tsx:11, paper/art-badge.ts added | §3.3 |
| m11 K count | 11 instances | §1.3 K |
| m12 contrast | lemon, teal and sky sheets carry ink glyphs | §5.7 |
| m13 card title | 30 px, as slide 6 | §6.3 |
| m14 id format | A-PM-6 replaces PM's placeholder ids | §10 |
| m15 BadgeTone | A-PM-1 checked against PM v3 §6.12 point 4 | §10 |

### 0.4 Changelog v2 → v3 (review round 2)

| Item | Fix | Where |
|---|---|---|
| R1 test takes | A **`test` result kind** (client `resultKind` and SQL twin), matched before `technique` / `ear`. `App.take()` books nothing for a test take. The test ends in exactly one `technique-test` / `placement` row, hub-launched tests included. `practiceDays`, `addSessionStats`, `sessionsSince`, `markPracticeDay`, F01, B01 and the server streak skip kind `test`. `bookDrillTake` and the `xpCounted` tail book ledger kind `test`. One helper, **`practiceEvents(p)`**, plus guard G-EV against raw `ratingEvents` reads; every raw reader found on HEAD is listed and assigned. A-PM-3 rewritten as the canonical cross-spec text (PM E0; TV adopts) | D8, §2.4, §10 A-PM-3, §3.5 B6 / B12 / B13 |
| R2 supplies | `supply()` for C01, C02, C03 (voice reads the voice course's own topic steps) and B01, from real path counts per course. Per-course tiers ≤ 0.6 × supply. B01 tiers bounded by the fresh-only areas' supply (guitar and bass work, voice off until a voice sight source exists). B11 is strict, with a named `'unbounded'` list | D13, §1.2, §1.3, §3.5 B11 |
| R3 by heart | R03 = a clean whole-piece run from memory in the piece coach, measured. B0 adds a "From memory" run to the coach (score hidden), written to synced `progress.pieceMemory`. R03 is off the shelf until it lands. D02 drops `pieceLadder`. Count stays 70 | D14, §1.3 R03 / D02, §9 |
| R4 targets | T3 counts non-Level, non-F events (firsts are front-loaded by design; beyond the card they go to the shelf only). T4 applies to the non-placed personas. The "raise F08 / T02" lever is deleted. Only the acceptable misses are handed to B2 | §7 |
| R5 card | names up to 2 more ("Also: Hands together · Time · First steps"); F04 / F05 rank with L01 | D15, §6.2 |
| R6 precision | E04 = the best 7-day median of Pitch Memory error. E05 = a Wilson 95 % lower bound ≥ 0.75 over ≥ 20 trials on ≥ 2 days at a level | §1.3 E04 / E05 |
| m1 | `last`, `activeMs` added to A-PM-3's unchanged fields and B12; `test` merged in drillMerge.ts | §10, §3.5 |
| m2 | selection (`unseenIn` channelPlan.ts:263, piano dose :295) reads `channelSeen` / `test`, not `takes` | §10 A-PM-3 step 7 |
| m3 | V01 cumulative; migration re-derives it | §1.3 V01, §2.7 |
| m4 | D05 is earned anew (no seed): `history.cv` is not proven to be the same measure as `m.cv` | §1.3 D05, §2.7 |
| m5 | `techniqueOf` goes, as PM v4 §8.1 says; the badge views parse `ItemState` themselves | §3.1, A-PM-8 |
| m6 | `updateProgress` (D16) | §2.6 |
| m7 | TV drift noted for TV's next round (A-PM-3 has the full id list) | §10 |
| m8 | `achievements` route sites App.tsx:321, :343, :569; Arcade.tsx:108; Menu.tsx:17 | §3.3 |
| m9 | `tiersCleared` is gameTiers.ts:1296 and takes a `DynName` | §1.3 G01 |
| m10 | F11 / E03 are global (tx items carry no course) | §1.3 |
| m11 | L03 starts at n ≥ 1 | §1.3 |
| m12 | T03's above-target source stated (coach `over` mode) | §1.3 |
| m13 | P03 backfill from the 400-day ledger at migration | §2.7 |
| m14 | B3: the Proxy covers `instances`, `remains` and `supply` and runs over the B2 fixtures; the views' construction is tested apart; the `tests/guards/ast.ts` dependency is stated | §3.5 |
| m15 | the status line is corrected | header |
| m16 | the model file is to move into the repo at `scripts/badge-pacing-model.mjs` as a B2 deliverable (copying it now would touch the repo outside this spec) | §7.3 |
| m17 | PM v4 still lacks A-PM-1…8; listed as a precondition of E0 | §10 |
| m18 | F17 leaves out `d-brush` / `d-oddtempo` on purpose | §1.3 |

---

## 1. The catalogue as data

### 1.1 Shape (`src/engine/badgeCatalog.ts`, new)

```ts
export type BadgeFamily = 'F' | 'L' | 'P' | 'T' | 'D' | 'C' | 'B' | 'R' | 'E' | 'V' | 'G' | 'S' | 'K';
export interface BadgeDef {
  id: string;                         // 'F04', 'P02', 'K05' … unique (B4); the log key's first segment
  slug: string;                       // 'hands-together': share-file names and docs only
  family: BadgeFamily;
  courses: CourseId[] | 'all';
  hidden: boolean;                    // every F and L01
  tiers: number[] | Partial<Record<CourseId, number[]>> | null;   // per-course tiers where supply differs; null = single
  lowerBetter?: boolean;
  instances?: (c: BadgeCtx) => string[];
  value: (c: BadgeCtx, inst?: string) => { v: number; at?: string; fact: FactArgs } | null;
  supply?: (cat: CatalogueView, course: CourseId) => number | 'unbounded';   // B11
  remains?: (c: BadgeCtx, tier: number, inst?: string) => Remains | null;
  name: { en: string; he: string } | 'composed';
  fact: { en: string; he: string };   // template; dynamic names are FactArgs rendered in data-name (B2)
  feed: 'never' | 'tiers3+';
  effort?: true;                      // P family and S02 only (D12, B3)
  source: SourceLink;
}
```

- **`BadgeCtx` is the only input to `value`** (B3). It is built from `Progress`, `Settings` and the catalogues by `badgeCtx()` (§2.3), and exposes only the filtered views of §2.4. It has no field holding `Progress`, `Settings` or a storage type.
- **clean(st)**: the item has a clean practice take, i.e. `st.cleanBpm > 0` (types.ts:1173). From B0 test takes never touch `cleanBpm` (D8), so no subtraction is needed.
- **closed(st)**: `itemPass(st, 0, st.targetBpm).target` (ladder.ts:52) for an item with `targetBpm` (types.ts:1188).
- **Fresh / sight counts** read `st.channels['ear-fresh' | 'page-sight'].clean` (types.ts:1195), which **PM E0 makes novel-only** (shape key unseen, seed above the high-water, no demo; transposed repeats are known; PM §3A.1).
- **Practice days**: `practiceDays(p)` (progress.ts:1587). After A-PM-3 it skips every row of result kind `test` (`technique-test`, `placement`) in its history branch (:1589–1593), test events in its `g:` branch (:1595), and days that only a test's measured time marked.
- **Events**: always `practiceEvents(p)` (A-PM-3 step 8): no `set`, no `test`.
- **Items**: the badge views parse `ItemState` fields themselves (family, key, hands, kind by family shape). They never use `techniqueOf` / `cleanItemsOf`, which PM v4 §8.1 deletes.

**Fact templates.**
- Placeholders: `{item}` `{key}` `{bpm}` `{n}` `{course}` `{area}` `{date}` `{level}` `{lick}` `{tune}` `{piece}` `{unit}` `{topic}` `{friend}` `{phrase}`.
- Dynamic names (`{item}`, `{level}`, `{tune}`, `{piece}`, `{lick}`, `{phrase}`, `{unit}`, `{topic}`) render inside `<span data-name>`, and numbers inside `<bdi dir="ltr">`.

### 1.2 Verification notes (v1's, confirmed by the review, plus round-1 additions)

| Item | Finding on HEAD | Result |
|---|---|---|
| `RL`, `:contrary` | `itemIdOf` (generate.ts:395, motion :399); `scales:scale:0:RL:contrary:o2` (level 4, generate.ts:6120) | correct |
| drum ids | `${family}:${kind}:${option}` with `kind = ${level}:${name}` (drums.ts:114, :939), e.g. `d-rock:1:rock:0`; every drum item is `hands: 'RL'` (drums.ts:933) | the parser keeps `kind` as two segments; F04 never reads drums |
| piano families | `catalog()` (generate.ts) is the piano catalogue; `guitarCatalog()` (drills/guitar.ts) holds `g-` / `b-` / `d-` | F04 / F05 use `PIANO_FAMILIES = new Set(catalog().map((f) => f.id))` |
| licks | `lickItemId` (licks.ts:519): line licks (`src`) reuse the source drill's item id on piano; others are `lick:<id>:<inst>:<key>`. `LICKS` (licks.ts:187) has 39 entries | F12 / D08 go through `lickItemId` / `lickLadder` (statusLadder.ts:119) |
| ladders | `levelLadder` (statusLadder.ts:114), `lickLadder` (:119), `pieceLadder` (:132), `inMyLanguage` (vocab.ts:75) | readable, pure |
| fixed-seed voice sight | `SIGHT(1, 11, 72, 1050)` … (vocal.ts:1205–1211): fixed melodies | voice leaves F06 / E02 (R5) |
| level-test takes | full `applyTake` + `drillEvents` + XP (Drills.tsx:3358–3359, :3423–3424; ladder.ts:119; events.ts:233–238); no `set`, no test flag | A-PM-3 |
| history cap | `history` ≤ 200 entries (ladder.ts:166) | new `ItemState.firstClean` |
| `pitchCents`, `steadySec` | never written | B0: `steadySec`; fine pitch moves to `finePitch` (E05) |
| piece memory | the memo steps are hand-ticked (`toggleMemoStep`, practiceMethod.ts:259–272) in device-local `tt.tuneMemo.v1` (:279–281). The piece coach has "no memory or by-ear presentation" (Pieces.tsx:300 comment): every chunk is read from the score. Its whole-piece chunk is the `join` from bar 0 to the end (piece/coach.ts:291, :426) | R03 needs the new measured "From memory" run (D14) |
| Pitch Memory log | one entry per local day (`pitchMemory` replaces the day's entry, progress.ts:1194); `counts.pitchMemoryCents` is a min over single trials (:1209); the log is device-local in sync (sync.ts:68) | E04 = a 7-entry median, per device |
| tx items | `tx:L<n>` carries no instrument or course (badges.ts:719) | F11 / E03 are global |
| raw event readers | listed in A-PM-3 step 8 (`grep -rn "\.ratingEvents\b" src`) | `practiceEvents()` |

**Supply on HEAD** (scratchpad `badges/supply.ts`, `supply2.ts`, `supply3.ts`; the reviewer's `review2/cnt.ts` for the path; run with rolldown):

| Course | Fresh-ear shapes (`patternIdOf` over `D4_EAR_FAMILIES`) | Sight shapes (`READ_FAMILIES`) | 12-key technique levels | Standards / all pieces (`REPERTOIRE`) |
|---|---|---|---|---|
| keys | 51 (612 items) | 59 (708 items) + 1 seeded dose per practice day (channelPlan.ts `sightDrill`) | 733 | 22 / 36 |
| guitar | 54 (648) | 17 (193) | 367 | 14 / 23 |
| bass | 59 (686) | 42 (482) | 414 | 16 / 24 |
| drums | 29 | 42 | 0 | 8 / 13 |
| voice | — | — (R5) | — | 7 / 14 |
| ear | — | — | — | 7 / 12 |

**Drum sight.** PM v4 row 4 adds the `d-notation` (16 shapes) and `d-indep` staff items (≤ 27) to `d-read`'s 42. The drum tiers below use 42, the safe lower bound.

`LICKS` = 39 per instrument (piano, guitar, bass, voice; `LickInstrument`, licks.ts:19), plus own licks. `TX_LEVELS` = 12 (transcribe.ts:34). `IMPROV_LEVELS` = 14 (charts.ts:377). Verified course games: ear 30, keys 22, guitar 16, bass 12, drums 11, voice 9 (`COURSE_GAMES`, courseRows.ts:24).

**Path supply** (`buildPath(courseBase(c, 'student', [], jazz))`, all eligible steps, jazz pack off, which is the lower bound):

| Course | Eligible steps | Concept steps (kinds `topic` + `lesson`) | Topic steps | Units at the longest unit length (10, `unitLenOf`, path.ts:281) |
|---|---|---|---|---|
| ear | 475 | 466 (437 + 29) | 437 | 47 |
| keys | 456 | 51 (47 + 4) | 47 | 45 |
| guitar | 266 | 37 (33 + 4) | 33 | 26 |
| bass | 301 | 33 (30 + 3) | 30 | 30 |
| voice | 191 | 30 (20 + 10) | 20 | 19 |
| drums | 225 | 12 (12 + 0) | 12 | 22 |

**Full-week supply (B01).** A full week needs a novel take in each fresh-only area (By ear, Sight-reading), so the supply of full weeks is the smallest fresh supply among the course's fresh-only areas that have no seeded daily dose:

| Course | Full-week supply |
|---|---|
| keys | ear 51 (piano reading has a daily dose) |
| guitar | sight 17 |
| bass | sight 42 |
| drums | ear 29 |
| Ear | unbounded (cold trials) |
| voice | 0 today: the voice Sight-reading area has no fresh source (R5; SM C9 plans one), so B01 is off on voice until it exists |

### 1.3 The 70 definitions

#### F · Firsts (21; hidden; single; `feed: 'never'`)

| id | en / he | Courses | Trigger | Fact (en) |
|---|---|---|---|---|
| F01 | First Session / אימון ראשון | instance per course | `firstWinCourses(settings.courseStart)` includes c (courseStart.ts:565), or the first `LessonResult` with `course === c` (progress.ts:62, :79) that is not placement, XP-only or a log, or a finished `SessionRecord` of c (practiceSession.ts:17). **Rows of result kind `test` never count** (TV §4.2 kind table, A-PM-3), so a level test alone gives no F01 | "{course} · {date}" |
| F02 | Clean Take / ביצוע נקי | keys, guitar, bass, drums | some item of the course with clean(st) | "{item} · ♩{bpm} · {date}" |
| F03 | First Closed / נסגר ראשון | all (instance) | instruments: some closed(st); voice: `vocal.passed` non-empty (progress.ts:179); Ear: a step at closed (PM §5.1) | "{item} · {date}" |
| F04 | Hands Together / ידיים יחד | keys | an item with `PIANO_FAMILIES.has(st.family)`, `st.hands === 'RL'` (types.ts:1171) and clean(st) | "{item} · {key} · ♩{bpm} · {date}" |
| F05 | Contrary Motion / תנועה נגדית | keys | as F04, and `st.itemId.split(':')` includes `'contrary'` | "{item} · {key} · ♩{bpm} · {date}" |
| F06 | First Sight / מבט ראשון | keys, guitar, bass, drums | Σ `channels['page-sight'].clean` ≥ 1 | "{item} · {date}" |
| F07 | First by Ear / לראשונה בשמיעה | keys, guitar, bass, drums | Σ `channels['ear-fresh'].clean` ≥ 1 (`D4_EAR_FAMILIES`, channel.ts:15) | "{item} · {date}" |
| F08 | From Memory / מהזיכרון | keys, guitar, bass, drums | some `channels.unaided.clean` ≥ 1 (statusLadder.ts:86) | "{item} · {date}" |
| F09 | All Twelve Keys / בכל 12 הסולמות | keys, guitar, bass | a `levelLadder` lighting `keys12` with `keys === 12` | "{level} · {date}" |
| F10 | First Chorus / כורוס ראשון | keys, guitar, bass, voice | `settings.improvBest[l]` ≥ 0.9 (progress.ts:483); voice: a passed `v-scat` level (voiceFamilies.ts:556) | "{level} · {date}" |
| F11 | First Transcription / תמלול ראשון | **global** (one key; shown in keys, guitar, bass and ear, because `tx:L<n>` carries no course) | a clean `tx:L<n>` item (badges.ts:719 pattern) | "{level} · {date}" |
| F12 | First Lick / ליק ראשון | keys, guitar, bass, voice | some `LICKS` l and key k with clean(`items[lickItemId(l, inst, k)]`) (licks.ts:519) | "{lick} · {key} · {date}" |
| F13 | First Standard / סטנדרט ראשון | all (instance) | `repertoireOf(p)[c].standards` ≥ 1 (rankBadges.ts:16; repertoire.ts:361) | "{tune} · {date}" |
| F14 | First Barre / ברה ראשון | guitar | a clean `g-chords` item of kind `barre-check` | "{item} · {date}" |
| F15 | Bend in Tune / בנד מדויק | guitar | a clean `g-lead` item of kind `bend` / `prebend` (badges.ts:785) | "{item} · {date}" |
| F16 | Walking Line / קו מהלך | bass, guitar | a clean `b-walk` / `b-up-walk` item whose kind ≠ `two-feel`, or `g-bass` kind `walking` | "{item} · ♩{bpm} · {date}" |
| F17 | First Groove / גרוב ראשון | drums | a clean item of `d-rock`, `d-funk`, `d-shuffle`, `d-jazz`, `d-latin`, `d-mideast`, `d-prog`, or `d-first` with kind `5:rock`. `d-song` (form) is out. `d-brush` and `d-oddtempo` are left out on purpose: they come after a first groove, so the course-change checklist must not flag them | "{item} · ♩{bpm} · {date}" |
| F18 | Phrase in Tune / משפט מדויק | voice | a passed `v-pitch` / `v-songs` level (voiceFamilies.ts:537, :539) | "{level} · {date}" |
| F19 | First Dictation / הכתבה ראשונה | ear, voice | one session (event-id prefix) with ≥ 4 non-`set`, non-`test` events of skill `dictation`, ≥ 80 % correct | "{n} right · {date}" |
| F20 | Three Days Running / שלושה ימים ברצף | all | `longestStreak(practiceDays)` (stats.ts:697) ≥ 3 | "{date}" |
| F21 | Back at It / חוזרים לשגרה | all | a practice day d0 whose previous practice day is ≥ 8 days earlier, with another practice day in [d0 + 1, d0 + 6]; never the first-ever day | "After {n} days away · {date}" |

#### L · Levels (6; composed names except L05 / L06; never in "Next up"; +100 XP stays with the level-up event, PM §2.8)

| id | Name | Courses | Trigger | Tiers | Fact |
|---|---|---|---|---|---|
| L01 | **First steps:** `<AxisName> · LEVEL_WORDS.first` ("Technique · First steps" / "Technique · צעדים ראשונים"). Hidden | instance `<course>:<area>` | `LevelUp` id `<course>:<area>:0` in `ax:<course>:log:level` (PM §2.8). Also when a measured jump passes through Level 0. **Never from placement** (a `placedTier` change is not a LevelUp) | single | "{item} · {date}" (from `rests[0]`) |
| L02 | `<AxisName> · levelLabel(n)` | instance `<course>:<area>:<n>`, n = 1 … top | `LevelUp` `<course>:<area>:<n>`; a measured jump awards every level passed through | instance | "{item} · ♩{bpm} · {date}" (from `rests[0]`) |
| L03 | `<Course> · levelLabel(n)` | instance `<course>:<n>`, **n ≥ 1** (a course rise to Level 0 is L01's and PM's SessionEnd line) | `courseHW` rose to n (PM §2.3) | instance | "{k} areas there · {date}" / "‏{k} תחומים ברמה · {date}" |
| L04 | `LEVEL_WORDS.allAreas` with n = 1 ("Every area at Level 1", PM v4 §6.12) | instance per course | every counted area (PM §2.3) has level ≥ 1 | single | "{course} · {date}" |
| L05 | Area Peak / פסגת תחום | instance `<course>:<area>` | `AreaLevel.level === top` (8; voice 7) | single | "<AxisName> · {date}" |
| L06 | Two Courses / שני קורסים | all | `courseHW` ≥ 1 in 2 / 3 / 4 courses | I 2 · II 3 · III 4 | "{course}, {course} · {date}" |

#### P · Persistence (5; tiered; `effort: true`)

| id | en / he | Trigger | Tiers | Fact |
|---|---|---|---|---|
| P01 | Streak / רצף | `streakState(practiceDays, settings.purchases, today).best` (streak.ts:92; progress.ts:323) | 7 · 30 · 100 · 365 days | "{n} days · {date}" |
| P02 | Steady Weeks / שבועות יציבים | ISO weeks (`weekStart`, practiceTime.ts:309) with ≥ 3 practice days | 3 · 12 · 26 · 52 (AB's tier I 4 → 3: harness, §7.3) | "{n} weeks · {date}" |
| P03 | Hours Played / שעות נגינה | Σ `statsDays[d].am` / 60. New field `am`: minutes of `measuredMsOn(ledger, d)` (practiceTime.ts:296), which after A-PM-3 excludes kind `test`. It is mirrored on each `updateProgress` and **backfilled once at migration** from the device's 400-day ledger (`KEEP_DAYS`, practiceTime.ts:27). **Merge: `am: Math.max(x.am ?? 0, y.am ?? 0)`**, added explicitly to `mergeStatsDays` (stats.ts:441–466; the day object is otherwise picked by item count, :449). **Documented loss:** one day played on two devices counts the larger device only. The tiers are coarse, so this is accepted | 5 · 25 · 100 · 500 h | "{n} hours · {date}" |
| P04 | Full Sessions / אימונים מלאים | `sessions` (progress.ts:150) with `finished` and `activeMs` ≥ 0.8 × `plannedMin` × 60 000 (practiceSession.ts:17–31) | 30 · 90 · 200 · 365 | "{n} sessions · {date}" |
| P05 | Monthly Challenges / אתגרי החודש | months with a challenge tier ≥ 1 (`completedChallenges`, ranks.ts:401 → `engine/challenges.ts`, PM §6.13) | 1 · 4 · 8 · 12 | "{n} months · {date}" |

#### T · Tempo (5)

| id | en / he | Courses | Trigger | Tiers | Fact |
|---|---|---|---|---|---|
| T01 | At Target Tempo / בטמפו היעד | keys, guitar, bass, drums | closed items | 25 · 100 · 250 · 500 | "{n} exercises · {date}" |
| T02 | Tempo Climb / טיפוס בטמפו | keys, guitar, bass, drums | max over items of `cleanBpm / firstClean.bpm`, counting only items whose record day is **≥ 14 days after** `firstClean.at` (new `ItemState.firstClean`, B0) | ×1.5 · ×2 · ×2.5 | "{item} · ♩{from} → ♩{bpm} · {date}" |
| T03 | Beyond the Target / מעבר ליעד | keys, guitar, bass | closed items with `cleanBpm` ≥ 1.25 × `targetBpm`. **Source:** above-target takes come from the coach's `over` mode (coach.ts:143 `OVER_MAX` = 1.6, cap :357), entered past the last step of an item (:619–637). Every closable item can enter it, so supply = closable items (thousands per course, §1.2) | 1 · 10 · 50 · 150 | "{item} · ♩{bpm} · {date}" |
| T04 | Chord Changes / החלפות אקורדים | guitar | `changesPerMin` (badges.ts:771) | 30 · 45 · 60 a minute | "{n} a minute · {date}" |
| T05 | Rudiment Speed / מהירות רודימנטים | drums | `counts.rushBpm` (stats.ts:80; progress.ts:1206) | ♩100 · 120 · 140 (Rush rounds step up without a cap, rudimentRush.ts:170) | "♩{bpm} · {date}" |

#### D · Depth (8)

| id | en / he | Courses | Trigger | Tiers | Fact |
|---|---|---|---|---|---|
| D01 | Around the Keys / סביב הסולמות | keys, guitar, bass | levels lighting `keys12` with `keys === 12` (supply 733 / 367 / 414) | 3 · 10 · 30 · 60 | "{n} exercises in 12 keys · {date}" |
| D02 | In the Fingers / באצבעות | keys, guitar, bass, drums | units with the `fingers` rung from a measured unaided take (`memoryPassed`, statusLadder.ts:86): `levelLadder` and `lickLadder`. **`pieceLadder` is out** (its `memorised` flag is the hand-ticked memo checklist, D14). Supply = 12-key levels + licks (§1.2) | 1 · 5 · 20 · 50 | "{item} · from memory · {date}" |
| D03 | In My Language / בשפה שלי | keys, guitar, bass | licks with `inMyLanguage(settings.lickBook.uses, id)` (vocab.ts:75) | 1 · 5 · 12 · 20 (≤ 0.6 × 39) | "{lick} · {date}" |
| D04 | Your Phrase / המשפט שלכם | keys, guitar, bass | own `enc-` phrases with `phraseRank` ≥ 5 (encore/phrase.ts:592); supply = own phrases (unbounded) | 1 · 3 · 10 · 25 | "{phrase} · all keys · {date}" |
| D05 | Even Hands / ידיים אחידות | keys | **new `counts.evenCvTarget`** (min-merged, in `LOWER_BETTER`, stats.ts:82). Written only from clean piano `RL` practice takes at ≥ 95 % of `targetBpm` (progress.ts:1059 rule replaced; `m` gains `bpm`). `evenCv` is no longer read. **Earned anew:** nothing seeds it, because `ItemState.history[].cv` is not shown to be the same measure as the take's `m.cv` | ≤ 4 % · ≤ 3 % · ≤ 2 % (lowerBetter) | "{n} % apart · {item} · {date}" |
| D06 | Neck Positions / מצבים על הצוואר | guitar | value = the highest k such that: k ≥ 1, the 5 minor-pentatonic boxes clean in one key (badges.ts:791); k ≥ 2, also the 5 CAGED positions in one key (:794); k ≥ 3, both in 3 keys; k = 4, both in 6 keys | I–IV | "{key} · {date}" |
| D07 | Barre, Six Keys / ברה בשישה סולמות | guitar | the `g-barre` rule (badges.ts:799) | single | "{n} keys · {date}" |
| D08 | Lick Vocabulary / אוצר ליקים | keys, guitar, bass, voice | distinct `LICKS` with `lickLadder` base `closed` in ≥ 1 key | 5 · 12 · 20 (≤ 0.6 × 39) | "{n} licks · {date}" |

#### C · Path (3)

| id | en / he | Courses | Trigger | Tiers | Fact |
|---|---|---|---|---|---|
| C01 | Concepts Learned / מושגים במסלול | all (instance) | concept steps (path kinds `topic` and `lesson`) whose PM §5.1 status is `near` or `closed`. **`pathFacts.tests` (path.ts:136, jump-ahead "✓ by test") and `placementUnlocks` (progress.ts:113) never count**. `supply` = eligible concept steps of the course with the pack state off (§1.2) | ear 20 · 60 · 120 · 250; keys 10 · 20 · 30; guitar 8 · 15 · 22; bass 8 · 12 · 19; voice 5 · 10 · 18; drums 3 · 7 | "{n} concepts · {date}" |
| C02 | Units Sealed / יחידות חתומות | all (instance) | `settings.pathFacts.sealed` (path.ts:141) under PM §5.3. `supply` = ⌊eligible steps ÷ 10⌋ (the longest unit, `unitLenOf`, path.ts:281), pack state off | ear 3 · 10 · 25; keys 3 · 10 · 25; guitar 3 · 8 · 15; bass 3 · 8 · 15; voice 3 · 6 · 10; drums 3 · 8 · 12 | "{unit} · {date}" |
| C03 | Topics Secured / נושאים מבוססים | ear, voice | topic-levels at closed (3★ and secured, PM §5.1). **Ear reads the Ear course's topic steps** (437); **voice reads the voice course's own topic steps** (20), never the Ear course's | ear 5 · 20 · 60 · 150; voice 3 · 6 · 12 | "{topic} · {date}" |

#### B · Breadth (1)

| id | en / he | Courses | Trigger | Tiers | Fact |
|---|---|---|---|---|---|
| B01 | Full Week / שבוע מלא | keys, guitar, bass, drums, ear (instance per course); **not voice** until a voice sight source exists | ISO weeks in which every counted area of c got ≥ 1 measured practice take or answer. Area from SM `axes.ts`; days from `passLog` / `history` (items), `practiceEvents(p)` dates, `vocal.takes`, Ear cold trials; kind-`test` rows and test takes never count. Known channels don't count for the By ear / Sight-reading areas. `supply` = the full-week supply of §1.2 | keys 1 · 8 · 26; guitar 1 · 4 · 8; bass 1 · 8 · 20; drums 1 · 8 · 15; ear 1 · 8 · 26 · 52 | "Week of {date}" |

#### R · Pieces & songs (4; header "Pieces & songs" / "יצירות ושירים")

| id | en / he | Courses | Trigger | Tiers (per course, ≤ 0.6 × supply) | Fact |
|---|---|---|---|---|---|
| R01 | Standards / סטנדרטים | all (instance) | `repertoireOf(p)[c].standards` (repertoire.ts:394) | keys 3 · 6 · 12; guitar 3 · 5 · 8; bass 3 · 6 · 9; drums, voice, ear 2 · 4 | "{tune} · {date}" |
| R02 | Advanced Piece / יצירה מתקדמת | all (instance) | `repertoireOf(p)[c].advanced` ≥ 1 | single | "{piece} · {date}" |
| R03 | By Heart / בעל פה | keys (the piece coach is the piano's) | **A measured whole-piece run from memory** (D14): a clean take of the coach's whole-piece chunk (the `join` from bar 0 to the last bar, piece/coach.ts:291, :426) at ≥ the piece's target tempo, played with the score hidden through the new **"From memory" run** (B0), and recorded in the new synced `progress.pieceMemory: Record<pieceId, { at: string; bars: number; bpm: number }>` (merge: earliest `at`, max `bpm`). The memo checklist never counts. **Off the shelf until the run lands** (B7). `supply` = own uploaded pieces (`'unbounded'`, by name, D13) | 1 · 3 · 10 | "{piece} · {n} bars · {date}" |
| R04 | My Song / השיר שלי | all (instance) | `lessons['my-song-<c>'].share` ≥ 0.85 (new; `applyResult`, progress.ts:866), or voice: `vocal.passed` includes 1308 (voiceFamilies.ts:397) | single | "{tune} · {date}" |

#### E · Hearing & reading (6; header "Hearing & reading" / "שמיעה וקריאה בתווים")

| id | en / he | Courses | Trigger (novelty rule) | Tiers (per course) | Fact |
|---|---|---|---|---|---|
| E01 | Fresh Ears / אוזן רעננה | keys, guitar, bass, drums, ear | instruments: Σ `ear-fresh` clean (novel-only under PM E0). **Ear course:** correct cold trials (PM §3.2: the first 5 trials of a skill / contrast after ≥ 8 h), non-`set`, non-`test` | keys 5 · 15 · 30; guitar 5 · 15 · 30; bass 5 · 15 · 35; drums 5 · 10 · 17; **ear 100 · 500 · 1,500 · 4,000** (about 18 correct cold trials per 30 minutes) | "{n} fresh · {date}" |
| E02 | Read at Sight / קוראים ממבט ראשון | keys, guitar, bass, drums | Σ `page-sight` clean. **Not voice** (R5), **not Ear** (no Ear-course source) | keys 25 · 100 · 250 (59 shapes + 1 dose a practice day); guitar 3 · 6 · 10; bass 5 · 12 · 25; drums 5 · 12 · 25 | "{n} at sight · {date}" |
| E03 | Transcription / תמלול | **global** (one key; shown in keys, guitar, bass and ear) | max n of clean `tx:L<n>` (12 levels) | L2 · L4 · L6 · L8 | "{level} · {date}" |
| E04 | Pitch Memory / זיכרון גובה | ear, voice | **A sustained result:** the lowest median of `|cents|` over any 7 consecutive entries of `progress.pitchMemory` (one trial per local day, progress.ts:1194). This needs ≥ 7 logged days, so one lucky trial never earns it. The log is device-local in sync (sync.ts:68), so it is read per device; `counts.pitchMemoryCents` (the single-trial min) is no longer read | ≤ 30¢ · ≤ 20¢ · ≤ 10¢ (lowerBetter) | "{n}¢ over 7 days · {date}" |
| E05 | Fine Pitch / גובה עדין | ear, voice | **Guess-corrected:** per fine-pitch level L (topicsEar.ts:12–31, a 2-choice question), a new synced `progress.finePitch: Record<L, { n: number; k: number; days: string[] }>`. It is written in `applyResult` (progress.ts:866) from first-try items whose tag matches `^choice:fine-pitch:(\d):` (`questionTag`, lesson.ts:1991); placement and `test` rows are skipped. Merge: max `n` and `k` per level, union of days (cap 10). **A level counts when n ≥ 20, on ≥ 2 days, and the Wilson 95 % lower bound of k / n ≥ 0.75.** A pure guesser (p = 0.5) passes with probability < 0.1 %. Value = [50, 25, 10][L − 1]¢ for the highest such L. Replaces the v2 `counts.pitchCents` rule | ≤ 50¢ · ≤ 25¢ · ≤ 10¢ | "{n}¢ · {date}" |
| E06 | Weekly Puzzle / החידה השבועית | all | `progress.puzzles` entries with a medal (progress.ts:107) | 4 · 12 · 26 · 52 | "{n} puzzles · {date}" |

#### V · Voice (4)

| id | en / he | Trigger | Tiers | Fact |
|---|---|---|---|---|
| V01 | Singer's Path / דרך הזמר | **cumulative:** tier k needs the refs of milestones 1 … k all in `vocal.passed` (badges.ts:939–944): I [1303], II + [703, 1104, 405], III + [1405, 1503], IV + [1407, 1504, 307]. Passing III's refs alone gives nothing | I–IV | "{level} · {date}" (milestone names: Song singer · Musician singer · Jazz singer · Jazz artist / זמר שירים · זמר מוזיקאי · זמר ג׳אז · אמן ג׳אז) |
| V02 | Steady Note / צליל יציב | `counts.steadySec` ≥ 8, written in B0 in `recordVocal` (progress.ts:1315): max `m.duration` with `m.stability` ≤ 12 | single | "{n} s · {date}" |
| V03 | Octave in Tune / אוקטבה מדויקת | `vocal.best['v8-3']` ≥ 0.8 | single | "{date}" |
| V04 | Range Mapped / מנעד ממופה | `Object.keys(vocal.rangeMap).length` ≥ 5 | single | "{date}" |

#### G · Games (2)

| id | en / he | Courses | Trigger | Tiers | Fact |
|---|---|---|---|---|---|
| G01 | Course Games / משחקי הקורס | instance per course | `tiersCleared(gameTiers, COURSE_GAMES[c], t)` ≥ 3, with `t: DynName` = `'mp'` / `'f'` / `'ff'` for Stage 3 / 5 / 6 (gameTiers.ts:1296; `COURSE_GAMES`, courseRows.ts:24) | Stage 3 · 5 · 6 in 3 games (B11: each course lists ≥ 3 verified games) | "{n} games · {date}" |
| G02 | (none; `stageLabel(n)`) | per game | `gameClearedIndex` (gameBadges.ts:81) ≥ 2 / 4 / 5 | Stage 3 · 5 · 6 | game page only (D7) |

#### S · Together (5)

| id | en / he | Trigger | Tiers | Fact |
|---|---|---|---|---|
| S01 | Friends / חברים | max(`counts.friends`, the friends-list length) (achievements.ts:133 source) | 1 · 5 · 10 · 25 | "{n} friends · {date}" |
| S02 | League / ליגה | `settings.bestLeague` (progress.ts:333) ≥ 4 / 5 / 6 / 7 (league.ts:27–30). **Effort badge (D12)** | ♭7 · 9 · ♯11 · 13 | "{n} · {date}" |
| S03 | Assignments Done / משימות שהושלמו | new mirror `settings.assignDone` (id → day), written when `classesFromRaw` (classes.ts:92) returns a member assignment with `done` (classes.ts:136) and its channel met (`meetsChannel`, assignChannel.ts:25) | 1 · 10 · 30 · 100 | "{item} · {date}" |
| S04 | Between Lessons / בין השיעורים | new mirror `settings.classLessons` (lesson days); gaps in which ≥ 3 items became closed (the 3rd counted `passLog` day) | 1 · 5 · 15 · 40 | "{n} closed before {date}" |
| S05 | Shared and Learned / שיתוף שנלמד | `progress.granted` keys `^ded:.+:from$` (progress.ts:91–93; engine/encore/gifts.ts). The key's presence is read, never its XP | 1 · 5 · 15 | "{friend} · {phrase} · {date}" |

S03 and S04 are off the shelf until their mirrors land (B7).

#### K · Kept curated specials (outside the 70; ids unchanged; 6 definitions, **11 instances**)

| id | en / he | Trigger |
|---|---|---|
| `tech:g-vibrato` | Vibrato Range / טווח ויברטו | badges.ts:788 |
| `tech:g-jukebox` | Every Strum Pattern / כל תבניות הפריטה | badges.ts:807 |
| `tech:g-bassist` | Every Bass Shape / כל צורות הבס | badges.ts:810 |
| `tech:g-bass:exam-<board>` ×5 | "{board} Covered" / "{board} מכוסה". Fact: "Every bass stage for {board} closed — not an exam result" | badges.ts:853–862 |
| `tech:g-bass:summit-jazz`, `-prog` | Jazz Summit / פסגת הג׳אז; Prog Summit / פסגת הפרוג | badges.ts:864–876 |
| `tech:g-bass:setlist` | Set List / רשימת שירים | badges.ts:878–887 |

- **Triggers** keep their rules: stage reached via `familyLevel` (ladder.ts:359) and, for the three guitar specials, the clean-item rules at badges.ts:788 / :807 / :810. They are re-expressed over the badge item views (§1.1), not over `techniqueOf` / `cleanItemsOf`, which PM v4 deletes. After D8 they read only practice takes.
- **Display:** they show under D.
- **Voice:** voice's curated milestones are V01.

**Supply checks (B11) for the rest of the catalogue.**
- C01 / C02 / C03 / B01: §1.2.
- E01 / E02: fresh / sight shapes.
- R01: standards.
- D01 / F09: 12-key levels.
- D03 / D08: `LICKS`.
- G01: games per course.
- E03: `TX_LEVELS`.
- **`'unbounded'`**, by name only: P01–P05 (days and time), S01–S05 (social), E06 (weekly), D04 (own phrases), R03 (own pieces), T01 / T03 (thousands of closable items per course), T02 / T04 / T05 / D05 / E04 / E05 (measured quantities with no catalogue bound).

---

## 2. The engine

### 2.1 API (`src/engine/badgeEngine.ts`, new; pure)

```ts
export interface EarnedBadge { key: string; def: BadgeDef; inst?: string; tier: number; at: string; fact: FactArgs }
export interface NextUp { def: BadgeDef; inst?: string; tier: number; remains: Remains; into: number /* ≤ 0.92 */ }
export interface BadgeEval { earned: EarnedBadge[]; next: NextUp[]; records: BadgeRecords }
export function badgeCtx(p: Progress, s: Settings, now: Date): BadgeCtx;        // the only place Progress / Settings are read
export function evaluateBadges(progress: Progress, settings: Settings, now: Date): BadgeEval;   // = evaluate(badgeCtx(...))
export function badgeLogAfter(log: BadgeLog | undefined, ev: BadgeEval): { log: BadgeLog; newly: EarnedBadge[] };
export const readLog = (log: BadgeLog | undefined): Record<string, string>;     // catalogue keys only (filter at read)
```

- **Earned.** Every (def, instance, tier) whose threshold the value meets. `at` is the evidence date where the value exposes one (`passLog` / `history` day, LevelUp `at`, `completedAt`, the streak day); otherwise now.
- **Tier upgrades.** Every tier passed through gets its own key, with the same `at`. Together they are one pacing event (D11).
- **No XP.** The engine writes only `progress.badges`, so it never touches `xp`, `granted`, `paidBonuses` or `weekGains` (B8).
- **Idempotent and sync-safe.** `badgeLogAfter` only adds missing keys, keeping the earliest date. `mergeBadgeLog` (badges.ts:1272) is a pure union with the earliest date. Unknown keys survive the merge and are ignored by `readLog` (D1).

### 2.2 Earned = shown; pacing the moment (D2)

- **The shelf, Recent, Next up, the pips and the records all read `readLog(progress.badges)` plus `evaluateBadges`.** They are one source, so they never disagree. Recent orders by earned date.
- **Card candidates**, kept in device-local `sessionStorage` `toneturn.badgeCards`, are the keys `newly` added by this device's own `updateProgress` evaluation (§2.6) during the current practice session (or local day, outside a session).
  - Keys that arrive by sync are never carded; they get only the "new" dot.
  - So two devices never both card the same badge, and a badge's card never lands weeks after the practice it names.
- **The "new" dot** reads a device-local `localStorage` `toneturn.badgeSeen` (key → true), set when the shelf is opened. It is not synced.

### 2.3 Context (`badgeCtx`)

Built once per evaluation and memoised on the progress object's identity. It holds:
- items (practice-only after D8; `kind` parsed per family shape, §1.2);
- closed and clean;
- practice days and ISO weeks;
- area and course levels and the `LevelUp` log (PM §2.1–§2.8);
- ladders from `catalog()`, `guitarCatalog()`, `LICKS`, repLibrary and `settings.drillSettings.keyOrder`;
- `repertoireOf(p)` (rankBadges.ts:16; it moves to repertoire.ts when PM v4 deletes rankBadges.ts, A-PM-8);
- `progress.pieceMemory` (R03), `progress.finePitch` (E05), `progress.pitchMemory` (E04);
- events only through `practiceEvents(p)`; result rows only where `resultKind(row) !== 'test'`;
- `pathFacts` steps at near or closed;
- the Ear cold trials and secured topics (PM §3);
- vocal, counts, games, social and streak views.

It reads no Elo (PM §2.6). The `CatalogueView` given to `supply()` holds the drill catalogues, `LICKS`, `REPERTOIRE`, `COURSE_GAMES`, `TX_LEVELS` and `VOICE_FAMILIES`.

### 2.4 Exclusions

| Excluded | How |
|---|---|
| Placement | `ratingEvents` with `set` (rating.ts:50); history lessonId `placement`; `placementUnlocks`; `placedTier` changes (PM §2.8) |
| Level test | **One definition, A-PM-3:**<br>• Test takes are flagged per take. `applyTake` writes only `ItemState.test`; `App.take()` books nothing; the events carry `RatingEvent.test`; the ledger books kind `test`.<br>• The test ends in exactly one row of result kind `test` (`technique-test`, Ear `placement`).<br>• Readers see this only through `practiceEvents()` and `resultKind`, so no badge, practice day, streak day, session count or measured minute comes from a level test. |
| Jump-ahead tests | `pathFacts.tests` (path.ts:136) never count toward C01 |
| XP-only rows, logs | `isXpOnly` (xpOnly.ts:10); `isLog` (practiceLog.ts:24); ledger `offapp` / `tool` / `test` kinds (practiceTime.ts:296–303, :35) |
| Demo and Listen first | not takes (`lastSoundAt`, types.ts:1212); the next take is never fresh (`lookedAt` :1214; PM E0 demo rule) |
| Known material | E01, E02, F06 and F07 read novel-only channels (PM E0); voice sight is out (R5) |
| Own drills, hidden content | family `custom`, except the piece coach's `piece:` items, which only R03 reads through `pieceMemory`; levels not on show (`levelShown`, badges.ts:985) |
| Hand-ticked steps | the memo checklist (practiceMethod.ts:259–272) and any other self-report never count (D14) |

### 2.5 Next up

At most 3 rows, from the active course plus general.
- **Which rows:** non-hidden definitions whose next tier is started (value > 0 and above the previous tier). Never F, L01–L04 or G02.
- **Wording:** "2 more keys" / "עוד 2 סולמות", "3 more steady weeks" / "עוד 3 שבועות יציבים".
- **Bar:** `into` is clamped to 0.92.
- **Order:** by `into`, then family priority.

Every tiered def has a checked `supply()` or a named `'unbounded'` (B11), so a "Next up" row always has a reachable target.

### 2.6 Where it runs (D16)

- **When:** in the App effect that replaces App.tsx:1788–1817, after the write that changed progress resolves.
- **How:** inside `requestIdleCallback`, falling back to `setTimeout(…, 0)`. It never runs inside `take()` (App.tsx:2199), so a take's feedback never waits.
- **Writes:** one TV v10 operation:

  ```ts
  updateProgress((p) => {
    const r = badgeLogAfter(p.badges, evaluateBadges(p, settings, now));
    newly = r.newly;
    return r.log === p.badges ? p : { ...p, badges: r.log };
  })
  ```

  `newly` feeds the card candidates (§2.2). There is no `saveProgress` and no `patchProgress`. TV v10's `patchProgress = updateProgress` alias is not needed, so the badge writer is listed directly in `tv-update-progress-all-writers`.
- **B0's counter writers** (`pitchCents` is gone; `finePitch`, `lessons[id].share`, `steadySec`, `evenCvTarget`, `firstClean`, `statsDays.am`) sit inside `applyResult`, `recordVocal`, `recordDrillNow` and `applyTake`. Their store callers are TV's writers 2, 19 and 23, which run inside `updateProgress`.
- **Budget:** ≤ 15 ms for 3,000 items (ladders memoised on `drillItems` identity).

### 2.7 Migration (local; no users, no notices)

**1. Map only where the old rule implies the new rule (R6).** The old date is kept:

| Old | New | Why it implies |
|---|---|---|
| `special:first:<c>` | `F01:<c>` | a measured first session |
| `tech:clean-10` | `F02` | ≥ 1 clean take |
| `special:hat-trick` | `F20` | 3 consecutive days |
| `tech:lick-first` | `F12` | a clean `lick:` take |
| `tech:tx-first` | `F11` | the same rule |
| `tech:g-bend-tune` | `F15` | the same rule |
| `tech:g-barre` | `D07` | the same rule |
| `tech:g-five-boxes` | `D06#1` | the same condition |
| `tech:g-changes-30` / `-60` | `T04#1` / `T04#1 … #3` | the same rule |
| `special:rep:<c>:first-standard` | `F13:<c>` | the same rule |
| `special:rep:<c>:five-standards` | `R01:<c>` tiers whose threshold ≤ 5 | five standards learned |
| `special:rep:<c>:advanced` | `R02:<c>` | the same rule |
| `season:first` / `season:year` | `P05#1` / `P05#1 … #4` | 1 / 12 months completed |
| `special:fortnight` / `half-century` / `two-hundred` | `P01#1` / `#1–#2` / `#1–#3` | a consecutive run ≥ 14 / 50 / 200 days ≥ the `streakState.best` thresholds |
| the 11 K ids | unchanged | the same rules |

**Dropped and re-derived from data:**
- `tech:even-3` / `even-2` (the any-tempo rule, F10);
- `tech:lick-10` (clean takes ≠ closed);
- `tech:g-caged` (D06 tier II needs tier I's condition too);
- `tech:voice:milestone:*`: the old milestones were independent rules, while V01 is cumulative. A lone `jazz-singer` does not imply tiers I–II, so V01 is re-derived from `vocal.passed`, which is the same data;
- `special:unit-mastered*` (the seal rule changed, PM §5.3);
- every other key.

**2. Counters.**
- `counts.evenCv` is dropped from progress. `evenCvTarget` starts empty, so D05 is earned anew.
- `counts.pitchCents` and `counts.pitchMemoryCents` are no longer read: E05 and E04 use `finePitch` and the `pitchMemory` log.
- `progress.awards` (progress.ts:126) is dropped.
- **P03 backfill:** `statsDays[d].am` is filled once from the device's ledger, `measuredMsOn(ledger, d)` for each of its ≤ 400 kept days. That is the only migration write that reads storage, and it runs inside `updateProgress`.
- **Legacy level-test takes** (before A-PM-3) carry no flag and cannot be told apart. They stay as practice data. There are no users, and the owner's accounts re-derive.

**3. One-time cleanup.** `progress.badges` keeps only catalogue keys. A later union with a stale device may re-add retired keys; `readLog` ignores them (D1).

**4. The first derivation is silent** (as PM §10.1): no card, no SessionEnd line, no feed, no toast. `toneturn.badgeSeen` is set for every key earned then.

---

## 3. Retirement inventory and guards

All rows go in B4, in the same release as the shelf (B3), so the shelf never shrinks (PM §6.12 point 1).

### 3.1 Generated families (badges.ts; 1,784 badges on HEAD from `badgeCounts()`)

| Family | Count | file:line |
|---|---|---|
| Area titles | 48 | `AREA_TITLES` :182–192, `TIER_ICON` :193, `areaBadges` :195–214 |
| Skill levels | 108 | `SKILL_LEVELS` :219–224, `SKILL_TITLES` :254–282, `skillBadges` :286–309 |
| Sub-skills | 120 | `SUB_MASTERY` :313, `SUB_HONOURS` :314–323, `subBadges` :324–340 → C03 |
| Family levels | 946 | `PIANO_BADGE_FAMILIES` :349, `GUITAR_BADGE_FAMILIES` :350, `BADGE_FAMILIES` :351, `FAMILY_ICON` :468, `FAMILY_TITLES` :572–699, `familyLevelCount` :700, `levelTone` :701, generator :989–1004 → L02 |
| Around the Clock | 95 | `KEYS_FAMILIES` :353, :1005–1014 → F09 / D01 |
| Bass milestones | 141 (+ 8 K kept) | `FIRST_NAMES` :817–823, `bassBadges` :826–846 |
| Drum milestones | 78 | `drumBadges` :894–915 |
| Voice families | 74 (+ 4 → V01) | `voiceBadges` :920–938; `MILESTONES` :939–946 → V01 |
| Pianist's ear | 3 | `KEYS_EAR_ITEMS` :953, `keysEarBadges` :954–970 |
| Evenness, clean, tempo records | 8 | :1015–1065 |
| Guitar specials | 9 (3 K, 6 → F14 / F15 / D06 / D07 / T04) | `guitarSpecials` :773–812 |
| Licks / transcription | 5 | `lickBadges` :716–728 |
| Game tiers | 16 | `TIER_TONE` :1087, `COURSE_TIER_NAME` :1088, `tierBadges` :1089–1100 → G01 |
| Per-game | 96 | gameBadges.ts `GAME_BADGE_GAMES` :28–72, `TIERS` :74–78, `gameBadgeSeeds` :99–123, `gameBadgeCourse` :126–131 (`gameClearedIndex` :81 stays) |
| Repertoire, first session, units | 27 | `repBadges` :1103–1108, `firstBadges` :1111–1115, `unitMasteryBadges` :1121–1125 |
| Specials | 16 | `specialBadges` :1127–1149; `derived` dawn / night / weekend :172–174 |
| Seasons | 7 | `ss` :1153, `seasonBadges` :1162–1170 → P05 |
| Plumbing | — | `BadgeCat` / `BADGE_CATS` / `BADGE_CAT_NAME` :32–41, `BadgeInput` :44–85, `Badge.tone` :103, `AREA_COURSE` :1176, `badgeCourse` :1191–1223, `BADGES` :1227, `BADGE_BY_ID` :1231, `badgeCounts` :1232, `badgeStates` / `earnedBadges` / `badgeProgress` / `earnBadges` :1245–1271. **Kept:** `BadgeLog` :1243, `mergeBadgeLog` :1272 |
| rankBadges.ts | — | `badgeInputOf` :43, `refreshRanksBadges` :67, **`techniqueOf` :26** (deleted, as PM v4 §8.1 says; its Arcade.tsx:35 use is PM's), the whole file. `repertoireOf` :16 moves to repertoire.ts (A-PM-8) |

### 3.2 Awards (achievements.ts)

All 39 `RULES` (:90–140) go, together with their emoji icons (:92–139).

**Successors:**

| Old rule | Successor |
|---|---|
| `first-lesson` | F01 |
| `days` | P02 |
| `streak` | P01 |
| `units` | C02 |
| `fine-pitch` | E05 |
| `octave-leap` | V03 |
| `steady-8` | V02 |
| `range-map` | V04 |
| `puzzle-gold` | E06 |
| `league-*` | S02 |
| `friends` | S01 |
| `pitch-memory*` | E04 |
| the game rules | records (§4) |

**No successor:** `ten-lessons`, `all-lessons`, `steps-test`, `checkpoints`, `area-level`, `all-areas`, `overall`, `perfect-lesson`, `mode-ear`, `vocal-ladder`, `mode-singer`, `even-vibrato`, `first-tuneup`, `tuneup-5c`, `fretboard-all`, `eq-third`, `flight-100`, `duels-won`, `learned-*`.

**Also going:**
- `AwardCategory` :14–15
- `TierName` :16
- `LEVEL_BANDS` :74
- `tierNames` / `tierName` :144–148
- `earnAwards` :196
- `firstAwardsLine` :213
- `firstLaunchAwards` :218
- `mergeAwards` :225
- the `ProgressStats` type :50 (its importers move to `Progress`)

### 3.3 UI and other sites

| Site | Goes / changes |
|---|---|
| BadgeUnlock.tsx:22–30 `TX`, :33–37 `PARTICLES`, :65–67 auto-advance, :82–84 Toni, :150 counter, :154 metal note, :124–159 `BadgeUnlock`, :160–198 rank variant | replaced by `BadgeCard` in `ui/UnlockHost.tsx` (the PM §6.11 host) |
| Badges.tsx:32–52 `BX` (metals :44–48; "Area ranks" / "Unranked" :34, :40), :57–107 `RankCrest` / `AreaRanks`, :111–135 `ChallengeCard` (to challenges, tiers I · II · III, no :131 counter), :154–174 `shareBadge` (:168), :176–214 `BadgeTile` (:191, :194, :199), :222–313 `BadgesView` (:249, :274, :298), :315–320 | go |
| Stats.tsx:150–161, :176–218 `AWARD_TEXT` / `awardName` / `awardHint`, :220–230 `TierBadge`, :962–996 `AwardCard`, :998–1042 `AwardsView` (:1012), :1044–1069 `TrophyCase`, :1076 `TIER_HEX`, :1124 `shareAward` | go |
| Stats.tsx:329–334, :91 tab | → `<BadgeShelf>`; the tab is labelled "Badges" / "תגים" |
| Stats.tsx:1250, :1303–1309 | month review → "Badges this month" from `readLog` |
| Extras.tsx:155–… `AchievementsScreen`; strings.ts:795, :1729 `achievementsCount` | go |
| **The `achievements` route:**<br>• Menu.tsx:96 `['achievements', 'medal', t.achievementsTitle]` and Menu.tsx:17 (the `onNavigate` union);<br>• CommandPalette.tsx:33 `{ id: 'achievements', … }`;<br>• practiceTime.ts:45 (route list);<br>• App.tsx:321 (the `Route` union), :343 (the hash list), :569 (the redirect list), :5404 (the render);<br>• Arcade.tsx:108 (the `NavIcon` id type) | go. Menu and CommandPalette point to Progress → Badges |
| **paper/art-core.ts:238** `case 'achievements'` | goes with the route |
| **Compare.tsx:11** `import type { ProgressStats } from '../engine/achievements'` | → `Progress` |
| **paper/art-badge.ts** (the badge-only drawings and the glyph-key map, imported by BadgeArt.tsx:18) | retired; `BadgeDisc` uses the paper kit directly (§5.7). Drawings worth keeping (`count`, laurel) move into `paper/kit.ts` |
| App.tsx:1652–1677 award effect and toast; :1788–1817 badge effect, :1810 first-run toast; :1813–1814 `setUnlock` / `feedPost`; :4320 trophies `onPin`; :4360, :4364; :4985–4992 unlock render | → §2.6, §6 |
| BadgeArt.tsx:29–47 `METALS`, :1882–1901, :1927–1935 `FRAMES`, :1995 `PAPER_TIER`, :2163 `tierGlow`, retired `GLYPHS` keys | go (`BadgeDisc` replaces) |
| paper/Gallery.tsx:5, :275; studio/ElementsGallery.tsx:5, :33 | read `BADGE_DEFS` |
| socialRound.ts:75–78 `BIG_TONES` / `feedWorthyBadge`; :88; :136–139 | → `def.feed`, `readLog` |
| sync.ts:59 `mergeAwards` | goes; :61 `mergeBadgeLog` stays |
| Settings `awardsInit`, `trophies` (progress.ts:436); Progress `awards` (:126); counters `fretboardAll`, `eqThird`, `duelsWon`, `tempoRecords`, `evenCv`, `pitchCents` (stats.ts:55–82) and the `tempoRecords` / `evenCv` writers (progress.ts:1058–1059) | go |
| The memo checklist (practiceMethod.ts:259–281; Repertoire.tsx:292, :441) | stays as a study aid; no badge reads it (D14) |

**Tests.** 50 files import a retired module:

```
grep -rlE "engine/(badges|achievements|gameBadges|rankBadges)'|ui/(Badges|BadgeUnlock|BadgeArt)'" tests
```

- The per-family `FAMILY_TITLES` / `KEYS_FAMILIES` assertions are deleted.
- badges.test.ts and badgeArt.test.ts are rewritten.
- The course-change checklist item becomes: "check the F06 / F07 / F16 / F17 family lists and the per-course supply tiers (B11) when adding a family".

### 3.4 Alignment with PM v4 and TV v10

| PM v4 / TV v10 | This spec |
|---|---|
| PM §8.1 rankBadges row (`techniqueOf` deleted) | agreed (§3.1, A-PM-8) |
| TV §4.2 kind table, row `test` | the definition is A-PM-3; TV's row text matches it |
| TV §4.4 the three operations | D16, §2.6 |
| §6.12 point 1 (remove the rank badges in the same phase) | B3 + B4 ship together |
| §6.12 point 2 (vocabulary; game Stage 3 · 5 · 6) | met: G01 / G02 |
| §6.12 point 3 ("Level 0 'new skill' … appears as a badge card") | L01 + §6.2 |
| §6.12 point 4 (renames of the generated titles; `BadgeTone` tone1…top) | moot: those families retire, and tiers are pips, so no tone is needed (A-PM-1) |
| D5 | L01 earns no XP, no level-up moment |
| §2.8 jumps | L01 / L02 award every level passed through; placement never awards |
| §3A.1 E0 | gains the test-take flag (A-PM-3) |
| §8 / §9 G1, G2, G3, G6, G7 | apply unchanged; B1 reuses G2's lists |

### 3.5 Guards (`tests/badgesGuard.test.ts`; `tests/guards/ast.ts`)

| Rule | Check |
|---|---|
| **B1** no metals | no G2-a / G2-a2 word in any def name, fact template, remains, K name or the 8 catalogues; no import of `METALS` / `TIER_NAME` / tone types in `badge*.ts` / `Badge*.tsx` |
| **B2** no "x / y" | Render (he, en; 320 / 390) of `BadgeShelf`, `BadgeCard`, the records strip and the share text, **with every `[data-name]` subtree removed**: no text matches `/\d+\s*\/\s*\d+/` or `/\d+\s*(of\|מתוך)\s*\d+/`; no bar wider than 92 %. **Static:** the same patterns on every fact and remains template. Fixtures: "Snare reading in 2/4, 3/4 and 6/8" inside `data-name` passes; "4 / 645" fails |
| **B3** measured, enforced | **Depends on** PM phase 0's `tests/guards/ast.ts` (not on HEAD yet).<br>(1) **Static:** badgeCatalog.ts imports no module under `src/storage/` and no `Progress` / `Settings` type. `BadgeCtx` declares no field of type `Progress`, `Settings`, `unknown` or `any`.<br>(2) **Runtime:** every def's `value`, `instances`, `remains` and `supply` run on a ctx Proxy **over the B2 learner fixtures** (for branch coverage). The Proxy reports the fields touched, which must lie in `MEASURED_VIEWS`. `xp`, ratings, `statsHours` and `counts.{tempoRecords, drillClean, lessons, perfect, evenCv, pitchCents, pitchMemoryCents}` are not views. **Allowed only on `effort: true` defs:** `bestLeague` (S02), and the streak, hours and session views (P). S05 reads `granted` keys' presence through a `sharedLearned` view, never values.<br>(3) `value(emptyCtx)` is null or 0 for every def.<br>(4) **The views' construction** is tested apart in `badgeCtx.test.ts`. Each view has a fixture showing that placement rows, `test` rows and events, demo / Listen-first marks, known channels and hand-ticked memo steps never reach it. The Proxy shows *which* views a def reads; (4) shows the views are measured |
| **B4** unique | def ids, generated keys, K ids |
| **B5** names | plain ≤ 3 words and ≤ 22 characters (≤ 26 in the translated catalogues); composed names contain no string literal |
| **B6** never from placement or a test | **Fixtures:**<br>(a) placement only (Ear Find my level, a `placement` row);<br>(b1) a level test opened by `startTest`, ending in `onTestDone`;<br>(b2) a level test opened from the Drills hub, ending in `onBack`; both with clean, sight and fresh takes;<br>(c) a Show me / Listen first and nothing else.<br>**Asserts:**<br>• `earned` is empty for all four (no F01 from a test);<br>• after (b1) and (b2), `history` holds exactly one new row, whose `resultKind` is `test`;<br>• `practiceDays`, `measuredMsOn`, `takeCounts`, `sessionsSince`, `stats.days` and the server streak (through the SQL twin's fixture) are unchanged |
| **B7** hidden | no hidden def in `next`, "Next up" or any locked tile |
| **B8** no XP | the engine writes no `xp`, `granted`, `paidBonuses` or `weekGains` |
| **B9** no emoji | no emoji code point in the badge modules |
| **B10** idempotent, union | `badgeLogAfter` twice = once; `merge(a, b) = merge(b, a)`; earliest date wins; **unknown keys survive the merge** and `readLog` drops them |
| **B11** every tier reachable (strict) | **Every tiered def must declare `supply`**; a tiered def without one fails. For each course a def is offered on, every tier ≤ 0.6 × `supply(cat, course)`. `'unbounded'` is allowed only for the defs named in §1.3's supply list (P01–P05, S01–S05, E06, D04, R03, T01–T05, D05, E04, E05), checked against a literal allow-list in the test. **Path supplies** (C01, C02, C03) are computed by `buildPath(courseBase(c, 'student', [], 'off'))` in the test, as `review2/cnt.ts` does; B01's is the full-week supply of §1.2. Also: G01 has ≥ 3 verified games per offered course; V01 refs are verified levels; D01 / F09 only on courses with 12-key levels; B01 is not offered where any fresh-only counted area has supply 0 (voice today) |
| **B12** test takes stay out | **`applyTake(…, { test: true })`** leaves `cleanBpm`, `goalBpm`, `streak`, `fails`, `ewma`, `takes`, `history`, `passLog`, `channels`, `rubato`, `firstClean`, `vyN`, **`last` and `activeMs`** unchanged (ladder.ts:150, :152 write them today), and writes only `test` (plus E0's `channelSeen`). **`drillMerge.ts`** merges `test` (max per field, latest `at`, as `activeMs` at :77). `drillEvents(…, { test: true })` events carry `test: true`. **`App.take()` with a test take:** no `bumpTake` / `takeCounts`, no `noteTake` / `drillSession`, no band time (`saveRun … bandMs`), no `creditTodayTake`, and `recordDrill(st, evs, 0, m, { test: true })` only. `recordDrillNow` writes no `stats.days`, XP, counts, `withDrillGains` or `takeCounts`; `bookDrillTake` books ledger kind `test`. `practiceDays`, `withRatingGain`, `statsAfterEvents`, `addSessionStats`, `sessionsSince` and `markPracticeDay` ignore test events and rows. `measuredMsOn` excludes kind `test` |
| **B13** one event reader (G-EV) | **Static, AST:** no read of `.ratingEvents` in `src/ui/**`, `src/engine/**` or `src/storage/**`, except: `storage/progress.ts` (the writers' id dedupe and the trim, `ratingsOf`, `practiceEvents` itself), the Elo fold (`foldFromMemo` / `trimIntoBase` in stats.ts / rating.ts), and the placement-aware readers `catchup.ts` (reads `set`) and App.tsx `recalibration` (App.tsx:1693, :1698). Each exception carries a reason in `tests/guards/allow.ts`. Everything else reads `practiceEvents(p)` |

Report mode from B0; fail mode from B4.

---

## 4. Records strip

**Where:** Progress → Badges below "Earned", plus a two-record line on Profile. Records are not badges: no card, no pip, no feed.

| Record | en / he | From |
|---|---|---|
| Longest streak | Longest streak / הרצף הארוך ביותר: "{n} days" / "{n} ימים" | `streakState(...).best` |
| Best week | Best week / השבוע הטוב ביותר: "{h} h {m} min" | max(`sessionTotals.bestWeek.ms` (practiceSession.ts:38), the best ISO week of Σ `statsDays.am`) |
| Fastest clean | Fastest clean / הנקי המהיר ביותר: "{item}: ♩{bpm}", ≤ 3 | the 3 most-played families: max `cleanBpm` over items at ≥ 95 % of target (practice-only after D8) |
| Kit records | Kit records / שיאים במערכת | `levelRecord` (drumRecords.ts:19) ≤ 2; "Rudiment Rush: ♩{bpm}" (`counts.rushBpm`) |
| Right-answer run | Longest run of right answers / רצף התשובות הנכונות הארוך ביותר: "{n} in a row" | `records.run.n` (stats.ts:86) |
| Game | Furthest game stage / השלב הרחוק במשחק: "{item}: `stageLabel(n)`" | max `gameClearedIndex` |
| Echo chains | Longest echo chain / שרשרת ההד הארוכה: "{n} notes" | `progress.games` (progress.ts:101) |

A row shows only when its value exists and is ≥ 1. With no rows there is no strip.

---

## 5. The shelf (Progress → Badges, `ui/BadgeShelf.tsx`)

**Layout.** One column; cards on `--card` with `--radius` and `--shadow-s`; card titles `--st-card-title`. A course filter ("This course · {course}" / "All courses") uses the Badges.tsx:236–244 pattern.

### 5.1 Recent

"Recent" / "לאחרונה". The last 3 keys by **earned date** (true and consistent; D2). Each shows a 72 px disc, the name and the fact line, e.g. "C major · hands together · ♩72 · 3 Dec".

### 5.2 Next up

"Next up" / "הבאים בתור". At most 3 rows (§2.5).
- **Each row:** a 40 px outline disc, the name, `remains`, and a bar (`--st-tonal` track, `--st-tonal-ink` fill, ≤ 92 %).
- **Absent** when there is no row.
- **Consistent:** it reads the same log as the pips.

### 5.3 Earned by family

One card per family with an earned badge, ordered L, F, D, T, C, R, E, B, V, P, S, G:

| Family | Header en / he |
|---|---|
| L | `LEVEL_WORDS.levelsFamily` (Levels / רמות) |
| F | Firsts / ראשונים |
| D | Depth / עומק |
| T | Tempo / טמפו |
| C | Path / מסלול |
| R | Pieces & songs / יצירות ושירים |
| E | Hearing & reading / שמיעה וקריאה בתווים |
| B | Breadth / רוחב |
| V | Voice / קול |
| P | Persistence / התמדה |
| S | Together / ביחד |
| G | Games / משחקים |

- **Headers show a count only:** "8 badges" / "8 תגים"; "1 badge" / "תג אחד".
- **Tiles:** a 64 px disc, the name, pips (filled = earned, one outline = the next tier when it exists). The tier lives only in the disc's `aria-label` ("II of IV" / "II מתוך IV"), never in rendered text, and "דרגה" is never used (G2-e).
- **The Levels card groups by area:** First steps and then the highest level (`<AxisName> · <LevelName n>`); course levels first; the earlier levels are in the detail sheet.

### 5.4 Records

§4.

### 5.5 Empty state

"Your first badges come with your first exercises." / "התגים הראשונים מגיעים עם התרגילים הראשונים."

One small button: "Start practising" / "להתחיל לתרגל" → Today.

### 5.6 Links to sources

| Badge | Opens |
|---|---|
| F, T, D | the item page |
| L | the area row (PM §6.2) |
| C | the path node |
| R | repertoire / My song |
| E01 / E02 | Over time (channels) |
| E03 | the transcription coach |
| E04 / E05 | the Ear area |
| V | the vocal level |
| G01 | the course games |
| S | Friends / the class |
| P | Over time |
| K | the family hub |

The detail sheet shows the earned tiers with their dates, and the next tier's `remains` only.

### 5.7 The disc (`ui/BadgeDisc.tsx`)

- **Construction:** three stacked tonal sheets from `paper/kit.ts`, no outlines. One glyph per family plus a corner course tab.
- **Tier:** pips under the disc, never colour alone.
- **Sheet hues:**

  | Family | Hue |
  |---|---|
  | F | lemon |
  | L | purple |
  | P | teal |
  | T | tangerine |
  | D | lilac |
  | C | sky |
  | R | pink |
  | E | sky |
  | B | teal |
  | V | teal |
  | G | lilac |
  | S | pink |

- **Contrast:** the lemon (#ffd43b), teal (#12c9b4) and sky (#3ab8ff) sheets carry **ink glyphs** (`--ink-c` #1e1033), never white. There is no yellow-on-white and no pale yellow behind a glyph. `scripts/contrast.mjs` and `scripts/yellow.mjs` must pass.
- **Next up rows** use the outline state (`--line-strong` sheet, `--ink-dim` glyph).

### 5.8 Sharing

- **The card:** 1080 × 1080 through `shareCanvas` (Stats.tsx:1079, kept). It shows the disc, the name (700 64 px), the fact (40 px `#ddd3f5`), the date and course, the tier numeral, and the wordmark.
- **Never:** a metal, "unlocked!" or emoji.
- **File name:** `toneturn-badge-<slug>.png`.
- **Firsts are shareable by the learner.**

---

## 6. The unlock moment

### 6.1 Timing

**Shown:** at a block or session end, after a lesson's result, or on a non-practice route after a save.

**Never shown:**
- during a take, a count-in or a coach run (`useCoachQuiet`);
- while a practice run is active on drills, licks, vocal or game routes (fix F5).

### 6.2 One card per session

| Case | What shows |
|---|---|
| Budget | At most one card per practice session (`SessionRecord.id`); outside a session, at most one per local day |
| **Priority** (D15) | **L01 = F04 = F05** (the owner's named examples, ties broken by earned time) > the rest of F > D / T > C / R / E / B / V / K > P > S. G02 never gets a card |
| A level-up moment is due (PM §6.11) | It leads. Up to **two** of the session's badges, by priority, become its "Also" line: "Also: Hands together · Time · First steps" / "וגם: ידיים יחד · Time · צעדים ראשונים". Level badges are already its content |
| Otherwise | One `BadgeCard` for the highest candidate (§2.2). Its "Also" line names **up to two more** candidates by priority, e.g. card "Technique · First steps", line "Also: Hands together · Time · First steps". An "Also" name is plain text, one line at 320 px; a third name never squeezes in |
| The rest | The SessionEnd line "+2 badges on the shelf" / "‏2 תגים חדשים על המדף", plus the "new" dot. No toast. Beyond the card and its "Also" line, firsts go only to the shelf. That is the week-1 lever T3 relies on (§7.1) |
| `settings.cleanView` (App.tsx:1806) | Suppresses the card and the SessionEnd badge line. The shelf still updates |

### 6.3 The card (`BadgeCard` in `UnlockHost`)

Slide 6 (`.lu`, progress-model.html:218–230):

| Part | Value |
|---|---|
| Background | `#1a0d30` |
| Disc | `BadgeDisc` 120 px; the sheets stack in, ≤ 0.8 s (paper/motion.ts `playIcon`) |
| Kicker | "Badge · Piano" / "תג · פסנתר" (12 px, letter-spaced, `#c9bbef`) |
| Title | **700 30 px**, white |
| Fact | 14 px, `#ddd3f5`, ≤ 2 lines at 320 px |
| Tier | pips |
| Button | one "Continue" / "המשך": 52 px, `--lemon` with `#1e1033` ink |

**Never:** particles, auto-advance, Toni celebrating, confetti, emoji, metal words, "New badge!", "Nice!".

**Reduced motion:** a static disc and a 120 ms fade.

**Accessibility:** `role="dialog"`, `aria-modal`, `aria-labelledby`; `aria-live="polite"` with "{kicker}. {name}. {fact}"; focus on Continue; Esc closes; focus returns.

**Fit:** 320 × 720.

### 6.4 Combination with the level-up

The host and the budget are shared. A jump gives one moment and all its level badges.

### 6.5 The feed and privacy

**Posted** (as `badge`): P01–P05 at tiers III–IV and the K summits. Both only with sharing `'activity'` (PM §6.13 `canSeeActivity`) and under `effectivePrivacy(...).feed` (App.tsx:1712).

**Not posted:**
- Levels and the first standard (they already have `level` / `standard` rows, PM §6.13, socialRound.ts:111–114);
- firsts (private).

`activityText` (socialRound.ts:136): "earned a badge: {name}" / "קיבלו תג: {name}". Unknown keys render nothing.

---

## 7. Pacing

### 7.1 Targets (unit: an event, D11)

| Period | AB target (non-Level events) | Level events (L01–L03), reported |
|---|---|---|
| Week 1 | about 1 per practice day | First steps as areas start |
| Weeks 2–4 | about 2 a week | — |
| Months 2–3 | about 1 a week | Level 1s |
| Months 4–12 | 2–3 a month | — |
| Year 2 on | 1–2 a month | — |

**Targets the harness checks** (met by tuning thresholds, not by runtime rules; R2):

| # | Target |
|---|---|
| T1 | ≤ 1 card per session; cards a week ≤ practice days (hard, by construction) |
| T2 | non-Level medians within ±50 % of AB's targets per persona, for casual, regular and daily |
| T3 | **≤ 6 non-Level, non-F events in any week.** The F family (hidden, single and front-loaded by design: a dedicated learner's week 1 holds F01–F08 and F20) is outside T3. Its week-1 burst reaches the learner through the lever that exists, D2 / §6.2: one card a session naming up to three badges, and the rest on the shelf only |
| T4 | no week in weeks 1–6 without an event (any family) for **non-placed** learners practising ≥ 3 days, in ≥ 90 % of runs. The placed persona is exempt: its early weeks are measured jumps followed by a lull, and R2 lets such weeks stay empty |
| T5 | every tier reachable (B11), hard |

The old H3 / H4 (queue waits) are retired with the queue.

**Cards the learner sees in week 1:** at most one per session (T1). In the model that is about 1 a practice day for every persona, which is AB's "about 1 per practice day" as experienced.

**Why Levels are apart (D11):**
- Every Level badge and every First steps badge is an owner-requested badge that maps 1:1 to a measured `LevelUp` (PM §2.8). Its cadence belongs to the measurement model, not to badge tuning.
- Counting them inside AB's bands would force cutting owner-requested badges.
- What the learner experiences is still capped by T1.

### 7.2 The harness (`tests/badgePacing.test.ts`, B2): the only evidence

**Learners.** `tests/fixtures/badgeLearners.ts` builds real `Progress` + `Settings` per course (keys, guitar, bass, drums, voice, ear) × persona:

| Persona | Pattern |
|---|---|
| casual | 3 days, 15 min |
| regular | 5 days, 30 min |
| dedicated | 6–7 days, 60 min |
| returner | 4 days, 25 min, with a 3-week gap |
| daily | 7 days, 20 min |
| placed | regular, placed at Level 3; levels awarded only from measured jumps |

Each runs with 4 seeds, and each seed takes about half of the optional branches. Every learner also runs one level test in week 1 (B6), which must change nothing.

**Writers:**
- takes go through `applyTake` (ladder.ts:119), on items drawn from the real catalogue in path order, with PM E0 channels (so fresh and sight follow the real shape supply);
- results go through `applyResult` (progress.ts:866);
- sessions go through `withSessionRecord` (progress.ts:1420);
- Ear trials and LevelUps go through the PM modules.

**Run:** `evaluateBadges` after each practice day, then `badgeLogAfter`; the card choice is simulated per session. It asserts T1–T5.

**Fail modes:**
- T1 and T5: fail from B2.
- T3 and T4: fail from B4, with these accepted tolerances until real data exists:
  - T3 ≤ 7 for the dedicated persona;
  - T4 ≥ 80 % for casual.

  Both are named in §7.3.
- T2: a report (warning), because the AB bands are medians of a crude estimate.

The owner's two calibration accounts are checked by a local script, `scripts/badge-pacing-real.ts`, on exported JSON outside the repo. Ids never enter the repo.

### 7.3 Assumptions model (not evidence)

**The model.** v3: `C:\Users\user\AppData\Local\Temp\claude\c436aed9916024df\7d95a6bd-c8e4-46b3-b5db-c36d5288cc2e\scratchpad\badges\pacing3.mjs`; run it with `node pacing3.mjs --unreached --t3`. It is a self-contained Node file with no imports. **B2 copies it into the repo as `scripts/badge-pacing-model.mjs`** so later rounds can re-run it (m16; this spec round touches no repo file but itself).

v3 of the model:
- has no queue and counts events;
- includes First steps, Levels and a placed persona;
- uses the spec's course lists and per-course tiers;
- bounds by supply: fresh and sight shapes (§1.2), **concept steps, units, topic steps and full weeks (§1.2 path and full-week tables)**;
- uses assumed rates:
  - 0.4 new ear shapes and 0.3 sight shapes an hour, plus the piano daily dose;
  - 24 cold trials an hour for Ear;
  - concepts about 1 an hour on Ear and 1 per 3 h elsewhere;
- models areas opening one every 2 practice days;
- uses Level costs of 1.6 · L^1.75 area-hours.

Its numbers only show that the thresholds are plausible.

**Medians, 6 courses × 4 seeds:**

| Persona | Non-Level: week 1 per practice day | Weeks 2–4 a week | Months 2–3 a week | Months 4–12 a month | Year 2 a month | T3 max (non-Level, non-F) | Level events, year 1 | All events, week 1 per practice day | All, months 2–3 a week |
|---|---|---|---|---|---|---|---|---|---|
| casual | 1.0 | 1.0 | 0.9 | 2.3 | 0.8 | 4 | 20 | 2.0 | 1.2 |
| regular | 1.0 | 2.7 | 1.8 | 3.1 | 0.8 | 4 | 37 | 1.8 | 2.7 |
| dedicated | 1.67 | 3.7 | 2.4 | 2.6 | 0.8 | **7** | 61 | 2.5 | 4.0 |
| returner | 1.0 | 2.0 | 0.9 | 3.3 | 1.2 | 5 | 29 | 1.75 | 1.3 |
| daily | 0.86 | 2.3 | 1.9 | 3.2 | 0.9 | **7** (1 of 24 runs) | 35 | 1.57 | 2.9 |
| placed | 1.0 | 3.0 | 1.7 | 3.1 | 0.8 | 5 | 23 | 2.4 | 1.7 |

**Against T1–T5:**

| Target | Result | Status |
|---|---|---|
| T1 | ≤ 1 card a practice day by construction | met |
| T2 | casual, regular and daily within ±50 % except regular and daily months 2–3 (1.8–1.9 against about 1) and casual weeks 2–4 (1.0 against about 2) | **acceptable, handed to B2** (the round-2 review judged these real-threshold misses; levers: G01 / R04 / D02 tier I for months 2–3, P02 / P03 tier I for casual) |
| T3 | ≤ 6 for casual, regular, returner and placed; 7 for guitar-dedicated (all seeds; week 3 or 6, when several tier I's cross for a 7-hour-a-week learner) and for one keys-daily seed | **acceptable, handed to B2**, with a ≤ 7 tolerance for dedicated; lever: guitar T04 / D07 / K tier I. The model already moved T04 to 10 / 32 / 70 h and K to 52 h |
| T4 | non-placed: every run has an event in each of weeks 1–6, except casual in 4 of 24 runs (83 %) | **acceptable, handed to B2** (round-2 judgement), tolerance ≥ 80 % for casual; placed exempt |
| T5 | B11, by the §1.3 tiers | met |

The v2 lever "raise F08 / T02" is deleted: F08 is a single first, and T02 cannot fire in week 1.

**Long-horizon tiers** that no modelled persona reaches within 2 years (reachable by supply, slow by design): T01 IV, D01 IV, D02 IV, D04 IV, E06 IV, S01 III–IV.

---

## 8. Fix list (current bugs)

| # | Bug (HEAD) | Fix |
|---|---|---|
| F1 | "Contrary Motion" = `tech:scales:5` (badges.ts:573), while scales level 4 is contrary (generate.ts:6120): titles are indexed by position | retired; F05 reads the itemId |
| F2 | 26 of 98 families' title lists don't match their level counts; 201 shown levels have no badge. Examples: scales 7 / 36, harris 7 / 29, k-sharm 7 / 48, k-cadlib 7 / 29, k-lh 18 / 17, g-hlfast 5 / 4. Full list: scales, arpeggios, fingers, control, advanced, harris, jazz, voicings, accomp, k-sixdim, k-bebop, k-reharm, k-vl, k-keys, k-vocab, k-phrase, k-solo, k-tune, k-ctx, k-harrisline, k-lh, k-gig, k-cadlib, k-keylick, k-keyx, g-hlfast | retired (L02) |
| F3 | `pitchCents` is never written (achievements.ts:107) | replaced by `finePitch` (E05, B0) |
| F4 | `steadySec`, `fretboardAll`, `eqThird` and `duelsWon` are never written (stats.ts:68–75) | `steadySec`: B0 (V02); the rest dropped |
| F5 | the overlay opens between drill takes (App.tsx:4985–4987, effect :1817) | §6.1 |
| F6 | toasts (App.tsx:1810, :1665, :1673; achievements.ts:213) | removed |
| F7 | zeros and counters: Badges.tsx:84, :131, :199, :249, :274, :298; Stats.tsx:1012; Extras.tsx:166; strings.ts:795, :1729 | removed (B2) |
| F8 | metal words: Badges.tsx:44–48, :168, :191; BadgeUnlock.tsx:154; Stats.tsx:161 | removed (B1) |
| F9 | `tempoRecords` counts every rise of the ladder's goal (progress.ts:1058) | retired |
| F10 | `evenCv` takes any tempo (progress.ts:1059) and is a persistent min | `evenCvTarget` (D05); `evenCv` dropped |
| F11 | `cleanItemsOf` (badges.ts:743–756) misparses drum ids | parse by `ItemState` fields; drum `kind` = `<level>:<name>` |
| F12 | **A level test is recorded as practice.**<br>• Its takes write ladder state, events, XP and time (Drills.tsx:3358–3359, :3423–3424).<br>• `App.take()` books the take count, session tally, band time and plan credit (App.tsx:2199–2218, :5034–5035, :3240).<br>• `bookDrillTake` books ledger `technique` (storage/practice.ts:230–239).<br>• The result row `technique-test` (App.tsx:5078), or `technique` for a hub-launched test (:5055), makes a practice day, a streak day and a session (progress.ts:1568–1578, :1589–1593; courseStart.ts:197).<br>• Its sight and ear checks use up the items' fresh chance (channel.ts:25) and today's sight dose (channelPlan.ts:263, :295) | A-PM-3 (PM E0) |
| F17 | raw `ratingEvents` readers see placement-free but test-full events: quests (quests.ts:43, :65, via TodayCards.tsx:136), Path (Path.tsx:176), plateaus (PracticeDiary.tsx:667), SkillMap (:136, :206), Arcade (:310, :393), Compare (:78), Stats (:503, :553, :576), Extras (:64), App.tsx :576, :4083, :4617 | `practiceEvents()` + B13 (A-PM-3 step 8) |
| F18 | the memo checklist would have counted as "by heart" (Repertoire.tsx:292, :441 → `pieceLadder`) | D14 |
| F19 | E04 / E05 were luck-driven (a single-trial min; a 2-choice test at 8 items) | §1.3 E04 / E05 |
| F13 | `feedWorthyBadge` posts firsts (socialRound.ts:78) | `def.feed` |
| F14 | emoji in `RULES` (achievements.ts:92–139) | retired |
| F15 | the Hebrew-only weekend default (App.tsx:1795) | retired |
| F16 | voice sight levels are fixed melodies (vocal.ts:1205–1211) but would count as sight-reading | voice is out of F06 / E02 (R5) |

---

## 9. Build phases

- `npx tsc -b` before every commit.
- Spec-only review rounds until clean before B3.
- **Order:** TV phase 0 (`updateProgress`, `resultKind` with the `test` row and its SQL twin) and PM phase 0 (`LEVEL_WORDS`, `AxisName`, `tests/guards/ast.ts`) → **PM E0 with A-PM-3** → B0 …
- **Precondition (m17):** PM v4 absorbs A-PM-1 … A-PM-8 before E0 is built.

| Phase | Content | Tests |
|---|---|---|
| **(PM E0)** | freshness + **the `test` kind and test-take flag**, all of A-PM-3 steps 1–9 | **B6, B12, B13**; PM G8-a, b, c, h; TV `tv-kind-parity-sql` with `technique-test` and `placement` → `test` |
| **B0** | writers: `firstClean`, `statsDays.am` + its merge line + the ledger backfill, `lessons[id].share`, `finePitch` (`applyResult`), `steadySec` (`recordVocal`), `evenCvTarget` (+ `m.bpm`); the `assignDone` / `classLessons` mirrors stubbed; guards B1–B13 in report mode; extract and translate the strings (8 catalogues) | writer round-trips; merges (`am` max, `evenCvTarget` min, `finePitch` max / union); a fine-pitch fixture with 20 trials over 2 days at 18 right gives 25¢, and 8 of 8 in one lesson gives nothing |
| **B1** | `badgeCatalog.ts` (70 + K) with `supply()`, `badgeEngine.ts` (`badgeCtx`, `evaluateBadges`, `badgeLogAfter`, `readLog`), `badgeRecords.ts` | positive / negative per def (placement, test, demo, known-channel negatives); jumps; tiers passed through; B3 Proxy; B10; B11; ≤ 15 ms |
| **B2** | `badgeLearners.ts`, `badgePacing.test.ts`, `scripts/badge-pacing-real.ts`; the model copied to `scripts/badge-pacing-model.mjs` | T1–T5 per §7.2 fail modes |
| **B3** | `BadgeShelf`, `BadgeDisc`, records, `BadgeCard` in `UnlockHost`, SessionEnd line, share, App wiring (§2.6, §6); the LevelUp "Also" line with PM phase 3 | he / en × 320 / 390 / 1280 × light / dark; B2 and B7 renders; contrast.mjs + yellow.mjs; 320 × 720 |
| **B4** (with B3) | §3 deletions; migration §2.7; tests updated; guards → fail | migration fixture (implied maps only; `even-*` / `lick-10` re-derived); a stale device's union keeps unknown keys and `readLog` ignores them |
| **B5** | L01–L06 on PM phase 1 (LevelUp log) + phase 3 | a placed L3 learner's measured jump to L4 awards L01 and L02 1–4 (passed through) in one event, with no award at placement |
| **B6** | the feed with PM phase 6 | P III posts only with `'activity'`; F never; L not duplicated |
| **B7** | teacher mirrors; S03 / S04 on the shelf. **The piece coach's "From memory" run** (Pieces.tsx: a run of the whole-piece `join` chunk with the score hidden, graded like any chunk; on a clean pass at ≥ target it writes `progress.pieceMemory[pieceId]` through `updateProgress`); R03 on the shelf | class fixtures; a hidden-score clean whole-piece run writes `pieceMemory`, a shown-score run does not, and memo ticks never do |
| **UI audit** | PM §12 matrix for the shelf, card, records and share | as PM §12 |

**Everything connects:**

| Connection | How |
|---|---|
| Path | C01 / C02 link to path nodes |
| Map | L01–L03 = the area levels |
| XP | none (O2) |
| Leagues | S02 |
| Level test | one `test` row; excluded from earning and from practice data (A-PM-3) |
| Workout | P04; cards at session end |

---

## 10. Amendments to SPEC-PROGRESS-MODEL v4 (to apply there; not edited here)

**Precondition (m17):** PM v4 has none of these yet. E0 depends on A-PM-3, so PM v5 lists A-PM-1 … A-PM-8 before E0 is built.

- **A-PM-1 (§6.12, checked against v3 and v4).**
  - Point 4's rename table and the `BadgeTone` (tone1…top) row are moot: the generated families retire, and SPEC-BADGES shows tiers as pips with no tone.
  - "The badge system stays" is implemented by SPEC-BADGES (`BadgeShelf`, `UnlockHost`, share). The files badges.ts, gameBadges.ts and achievements.ts are replaced.
- **A-PM-2 (§11 phase 5).** The badge part of phase 5 is SPEC-BADGES B3 + B4; phase 5 merges with them.
- **A-PM-3: Level tests are not practice.** Canonical text, for PM §3A.1 and phase E0. **SPEC-TEACHER-VIEW §4.2 adopts steps 0 and 6 word for word** (its kind-table row `test` already points here). It is a bug fix and ships with E0. E0 already rewrites `defaultChannel` and extends `drillEvents` at the level-test call sites, so it is the right home.

  **0. The `test` result kind (client and server).**
  - `resultKind(sessionId, lessonId)` (TV engine/resultKind.ts) and its SQL twin `toneturn_result_kind(p_session, p_lesson)` return **`test`** for the lessons **`placement`** (the Ear level test / Find my level) and **`technique-test`** (the instrument level test). These are the only level-test result ids on HEAD (courseStart.ts:207 `levelTested`; App.tsx:5078). A future level test takes an id from this list and is added here first.
  - The rule is matched **after `reward` and before every other kind**, so a level test is never `technique`, `ear` or `games`, whatever its session id.
  - **A `test` row gives:** no practice day, no streak day (client `practiceDays` and the server streak alike), no session (`sessionsSince`, courseStart.ts:197), no `addSessionStats` (progress.ts:1568–1578), no measured minutes. Its ledger kind is `test`.
  - It still counts for `levelTested` (courseStart.ts:207) and for the level-test result screens.
  - `tv-kind-parity-sql` enumerates `placement` and `technique-test` and expects `test` for both.

  **1. `TakeOpts.test?: true`** (ladder.ts:21). `applyTake` (ladder.ts:119) with `test` returns the state with every ladder field unchanged: `cleanBpm`, `goalBpm`, `streak`, `fails`, `ewma`, `takes`, `last`, `activeMs`, `history`, `passLog`, `channels`, `rubato`, `firstClean`, `vyN`. Today :150 and :152 write `last` and `activeMs`.
  - It writes only `ItemState.test = { n, clean, sight, fresh, bestBpm, at }`. drillMerge.ts merges it as max per field, latest `at`, beside `activeMs` (:77).
  - It records the shape key in E0's **`channelSeen`**, so the item's next practice take is never fresh. The test used up the novelty honestly, and `takes` staying 0 cannot fake a first take.

  **2. Events.** Drills.tsx:3358 and :3423 pass `test: true` to `applyTake`. Drills.tsx:3359 and :3424 call `drillEvents(d, m, at, session, n, ch, { test: true })` (events.ts:233, the signature E0 extends with `ch`), which adds **`RatingEvent.test?: true`** (rating.ts:42). The Ear level test's answers carry `test: true` on their events the same way.

  **3. `App.take()` with a test take** (App.tsx:2199) books nothing:
  - no `bumpTake` / `takeCounts` (:2206);
  - no `noteTake` / `drillSession` (:2213);
  - no `saveRun(… bandMs)` (:2217);
  - no `creditTodayTake` (:5035, :3240);
  - no channel note.

  It calls only `store.recordDrill(st, evs, 0, m, { test: true })`. The take's flag reaches App through `onTake`'s `m` (`m.test`), set by the level test in Drills.tsx.

  **4. `recordDrillNow`** (progress.ts:1047–1068) with a test state writes:
  - no `stats.days`;
  - no XP (the level test passes `xp = 0` instead of `drillXp(m)`, Drills.tsx:3359, :3424);
  - no counts, no `withDrillGains`, no `takeCounts`.

  `bookDrillTake` (storage/practice.ts:230–239) books ledger kind **`test`** for it, not `technique`. Placement outputs (`placedTier`, start goals) come from the level test's own result path (Drills.tsx:700–704 `summary` → `drillStart`), not from takes.

  **5. One result row per test.**
  - The test writes exactly one row: `technique-test` for the instrument test, `placement` for the Ear test, with `firstTry` / `total` = its clean / total test takes, `xp` 0 and no `durationMs`.
  - A new `testResult(course, takes, clean)` writes it. It does not use `techResult` (App.tsx:2268), which would return `null` once step 3 stops the session tally.
  - **Both exits write it:** `onTestDone` (App.tsx:5078) and the hub-launched test's `onBack` (App.tsx:5055). Drills.tsx tells App that the run was a test (`TechLevelTest`, Drills.tsx:689), so `onBack` never writes a `technique` row of test takes.

  **6. Time.**
  - `KINDS` (practiceTime.ts:35) gains `'test'`, and the level-test screens set the clock kind `test`.
  - `bookResult` (storage/practice.ts:251) books a `test`-kind row's lap under `ledgerKindOf('test') = 'test'`. Its `xpCounted` tail branch (:262–268) books under that same kind, never under a hard-coded `technique`.
  - `measuredMsOn` (practiceTime.ts:300) excludes `test`, as it excludes `tool`. So `measuredDays` (:306) → `markPracticeDay` (progress.ts:1343) and SPEC-BADGES P03 never see test minutes.

  **7. Selection.** `unseenIn` (channelPlan.ts:263) and the piano sight dose (:295) read E0's `channelSeen` and `ItemState.test`, not `takes`. A tested item is not "unseen", so today's sight dose is never the test's sight item shown again as known.

  **8. One event reader: `practiceEvents(p)`** (storage/progress.ts) = `p.ratingEvents` without `set` and without `test`.
  - **Moving onto it:**
    - quests (`dailyQuests`, quests.ts:43, :65, via TodayCards.tsx:136);
    - Path (Path.tsx:176); PracticeDiary `plateausOf` (:667);
    - SkillMap (:136, :206); Arcade (:310, :393); Compare (:78); Extras (:64); Insights (:70, if it survives PM); Lesson (:233, if `RatingCard` survives PM);
    - Stats (:503, :553, :576);
    - App.tsx :576 (`recentBySkill`), :4083 (the nick prompt), :4617 (`foldSubs`);
    - `practiceDays`' `g:` branch (progress.ts:1595);
    - `withRatingGain` / `weekGains` (:205–214, Momentum);
    - `statsAfterEvents`; snapshots;
    - `earTagsOf`, `subEvidence`, Ear readiness and cold trials (§3.2, §3A);
    - SPEC-BADGES `badgeCtx`.
  - **Allowed raw readers**, each listed with its reason in `tests/guards/allow.ts`:
    - storage/progress.ts writers (id dedupe :207, :1021, :1063, :1213, :1285, :1297; trim :198; `ratingsOf` :192);
    - the internal Elo fold (`foldFromMemo` / `trimIntoBase`), which may keep test events for adaptivity because it is never visible;
    - the placement-aware `catchup.ts` (:36, which reads `set`) and App.tsx `recalibration` (:1693, :1698).
  - achievements.ts:168 and rankBadges.ts:49, :71 are deleted with their files.
  - **Guard G-EV** (SPEC-BADGES B13) fails on any other `.ratingEvents` read.

  **9. Tests.**
  - SPEC-BADGES B6 (both test exits: one `test` row; `practiceDays`, `measuredMsOn`, `takeCounts`, `sessionsSince`, `stats.days` and the server streak unchanged; no F01), B12 and B13;
  - G8: a level-test `ear-fresh` check writes no Ear skill;
  - TV `tv-kind-parity-sql` and `tv-server-streak-matches-client` with a `technique-test` row and a `placement` row.

  **For TV's next round (m7):** TV §8 should cite SPEC-BADGES v3 (it names v1 at TV:1077), and its kind-parity id list should name `technique-test`.

  This replaces v2's A-PM-3, which stopped at `applyTake` / `drillEvents`.
- **A-PM-4 (§2.5).** `LEVEL_WORDS` gains `levelsFamily` ("Levels" / "רמות"). `allAreas` is already in PM v4 ("Every area at Level {n}"), and so is `first` ("First steps").
- **A-PM-5 (§9.3).** "The badge shelf" in the render set = `BadgeShelf`, `BadgeCard` and the records strip.
- **A-PM-6 (§6.12 ids).** Badge ids are SPEC-BADGES's: `L01:<course>:<area>` (First steps), `L02:<course>:<area>:<n>`, `L03:<course>:<n>`. They replace the placeholder `level:<course>:<area>:<n>` / `courselevel:<course>:<n>`.
- **A-PM-7 (D5 / §6.12 point 3).** "First skill" badge = SPEC-BADGES L01 "First steps", hidden. It gets a badge card when it is the session's chosen card, or a name in that card's "Also" line (§6.2); otherwise the PM §6.9 SessionEnd line carries it.
- **A-PM-8 (§8.1 rankBadges row).** PM's deletion of `techniqueOf` stands. SPEC-BADGES does not use it: its item views parse `ItemState` themselves (§1.1). `repertoireOf` (rankBadges.ts:16) moves to repertoire.ts before rankBadges.ts is deleted; SPEC-BADGES F13 / R01 / R02 read it there.

---

## 11. Owner questions

**None.**
- **R1:** the owner asked for "new skills" (AB §0) and approved AB's L family, which had it, so L01 is restored without a question.
- **R3:** R03 keeps its place in the 70 through a measured run (D14), so O1's count holds and nothing has to be put to the owner.
- **The rest:** UI and measurement details (D1–D16), thresholds from supply (B11) and the harness (§7).
