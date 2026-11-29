# Review: SPEC-DIAGNOSTIC-FEEDBACK v5, round 5 (2026-11-29)

This is an independent review of the spec alone. It was checked against `redesign-v2` at 0808ad3d, with SPEC-HOLISTIC-2 v18 on disk (the v19 10 % gate taken as given).

## Verdict: NOT CLEAN

v5 fixes round 4's N1, N2 and N3 and nine of its ten minor notes. Three new issues block CLEAN, and each has a small fix:
- **S1:** the author's flagged voids-only assumption is false at the server.
- **S2:** in ear families and the level test's ear section, a void excuses the skill being measured or replays the heard material.
- **S3:** credit from a rubato-stage take is undefined, and can be written at the ladder's tempo instead of the played one.

---

## Round 4 check

| # | Status |
|---|---|
| N1 | **Fixed.** V12 and B8 now match the code. `briefOpen` is `brief.open && !untimed`. `autoGo` handles the compact return (`DrillTake.tsx:857`). `briefAuto` handles the open brief in a flowing run (`:859`), and it reads only the `briefAutoMs` prop, so a per-brief flag is needed. Adding `&& !brief?.noAuto` to `briefAuto` leaves `autoGo` false (the brief is open). The page then waits on `useAnyNote` with `BRIEF_ARM_MS` (`:884`). The false claim that "Phase 0 is consistent" is gone. Two small gaps are in minor notes 1 and 2. |
| N2 | **Fixed.** `defaultChannel` takes `looked`, `takeChannel` passes it through, and `channelOf` passes it on both branches. D4 makes reading families, would-be fresh takes and the level test's reading section always G. The `onHeard` citation is dropped. Gaps: the ear section (S2) and a lost `lookedAt` on one branch (minor note 3). |
| N3 | **Fixed.** Only clean re-grades are written, never after "Slower", capped at 60, with `unionLog` keyed on `at\|bpm` (`drillMerge.ts:16-25`). No anchors or planner clocks are touched. There is one measurement reader, inside the normal-take path, plus two display readers. The allow-list must also name the type declaration (minor note 6). |
| Minor 1, 3–10 | Fixed: 14-day per take; `recordVoid` with no state; no `activeMs`; `BandReason` `'void'`; `voided ?? []`; the retake as `'normal'`; `per` defined on both paths; `end: timeUp`. |
| Minor 2 | **Inconsistent** (minor note 4). |
| Minor 5 | **Fixed in intent, but the flagged assumption fails** (S1). |

The worked numbers re-derive:
- A-5 → A-6: e = 17.78/29 = 0.613; G2 0.20; G3 0.429 / 0.307; G5 0.153.
- A-2 → A-3: G5 0.125.
- Key rotation: 0.157 / 0.315 / 0.225.
- Slot sums: 20 for the HT 2-octave scale and 12 for the HT arpeggio.

---

## Substantive issues

### S1. A voids-only session recorded with `total: 0` becomes a 0 % session on the server and after a rebuild
**Locally, the assumption holds.** `applyResult` and its readers guard `total > 0`: `stats.ts:1504`, `practiceTime.ts:240`, `path.ts:1975`, `bestSessions` (which needs `total ≥ 5`), and `bookResult`'s `Math.max(1, total)`.

**The cloud breaks it:**
- **The row is clamped.** `rowCounts` (`cloud.ts:89-95`) sets `total = max(1, …)` and `first_try = round(0 · 1) = 0`. The DB requires `total between 1 and 50` and `xp <= total * 20` (init migration l.21; scoring migration l.4). So the server stores a **0-of-1 first-try session**: exactly the drop in the teacher's first-try share that §5.3 says voids must not cause.
- **The rebuild brings it back.** `rebuildProgress` (`sync.ts:36`) re-applies the server rows. The local history then gains a `total: 1, firstTry: 0` session, and `counts.lessons` / `statsDays.sessions` go up (`stats.ts:395-399`).
- **Measured minutes grow.** `toneturn_week_measure` counts `floor(sum(total)/3)` as measured minutes (social migration l.38-45), so each voids-only row adds a phantom answered item to the friend quest.
- **XP can be clipped.** On mixed sessions too, void XP rides on `xp ≤ total·20` with `total = takes`. A session of few takes and many voids is clipped on the server. Because `xpCounted` is cleared on rebuild, that XP is lost from the league and from a rebuilt total.
- **Nothing carries the void count.** `LessonResult` has no voids field and `toRow` would drop one, so "the void count is passed separately on the completion" has nowhere to go.

**Fix.** Carry void XP on its own XP-only result, following the existing Momentum precedent (`progress.ts:1064-1075`, `BONUS_RESULT_ID`):
- **The technique result** gets `total = takes` and `firstTry = clean`, recorded only when `takes > 0` (as today).
- **The void XP** goes on its own result, `lessonId: VOID_RESULT_ID`: `total = max(1, ceil(voidXp/20))`, `firstTry: 0`, `xpCounted: true`.
- **Register the ID as XP-only:** add it to `xpOnly` (`progress.ts:43`) and `XP_ONLY_RESULTS` (`stats.ts:371`).
- **Keep it out of the measures:** exclude it, and the existing XP-only IDs, from `toneturn_week_measure` and from the teacher's first-try share. That needs a migration, which falls under the owner's blanket DB OK; dry-run it.
- **Keep the void count local:** store it in `drillSession` and the trace only.
- **Update `diag-void-sinks`:** a voids-only session makes no technique row; the server row passes `rowCounts` unchanged; the teacher share and the week measure are unchanged by voids; a rebuild keeps every void XP point.

### S2. Ear families and the level test's ear section can void on the measured skill, and the re-offer replays the phrase
D4 covers reading families, would-be fresh channels and the level test's **reading** section. Three gaps remain:
- **Coach runs of ear families are never fresh.** With `pres.byEar`, `takeChannel` always returns `'ear-known'` (`channelPlan.ts:136`). So in `k-ear` / `k-phrase` / `g-ear` / `b-ear` / `d-ear` takes (`EAR_FAMILIES`, `channel.ts:12`), the `key` V\* (the previous item's key), `relative` and `previous-item` cases can void.
  - In a hear-it-and-play-it item, playing the previous item's key **is** the ear error being measured.
  - D3(1) fails: a learner with the skill plays the key they hear.
  - So the void excuses a measured miss, holds the ladder, and skips the due check.
- **The level test's ear section re-offers.** Its ear section (`levelTest.ts:255`, `:392`, `:529`, `:638`; k-ear, k-phrase and the other ear rungs at fixed keys) records `defaultChannel(d, stt)` (`Drills.tsx:2934`). That is `ear-known` once the learner has practised the item, which is the normal case on a retaken test. A void there re-offers the step (R9). The **same phrase is heard a second time** and graded as placement: the leak round 4 closed for reading.
- **The channel checks are covered only implicitly.** They hard-code `ear-fresh` / `page-sight` (`Drills.tsx:2998`), so D4 applies only if the builder reads the call-site channel. State that explicitly.

**Fix.** Extend D4 to three settings:
- **Ear families:** in `EAR_FAMILIES`, and in drills with `show: 'none'` plus `listen`/`phrase` (the `defaultChannel` ear rule), every **pitch-content** case is G: `key`, `relative`, `mode`, `scale-type`, `previous-item`, `lick-key` except transpose-by-ear, `sung-*`, `read-*`. Hand and octave-count cases may stay V.
- **Level test:** in its ear section and the channel checks, **every** case is G.
- **Channel source:** D4 reads the channel the call site records (`channelOf`, the level-test strand's `defaultChannel`, the checks' fixed channel).

Then add rows to `diag-no-easy-void` and `diag-level-retry`: a previous-key playback in `k-ear` (coach, `ear-known`) is graded; a level-test ear step never voids.

### S3. Credit from rubato-stage takes is undefined, and R6(a) would use the ladder tempo for a free-time take
`stageDone()` is a void call site (§5.3), and R6(i) does not exclude stage takes. In the free stage, `playBpm = bpm`, the ladder's current tempo (`Drills.tsx:2030`), because a `RubatoTake` has no pulse. R6(a) then re-grades the free-time onsets at `playBpm` and writes `{ bpm: wholeBpm(playBpm·per/npb) }`. That is an entry at the intended item's working tempo, from a take played without a pulse. The same goes for `rubatoOnly` items, which route through `done({ ...m, bpm })` (`:2047`).

Usually the re-grade fails on timing and nothing is written. But the outcome depends on how `analyzeTake` treats untimed onsets, so a builder has to guess. The quarters stage (♩60, `per = 1`) is harmless but pointless.

**Fix.**
- Add to R6(i): never credit a take from the free or quarters stage, a `rubatoOnly` item, or any untimed take (`drill.untimed`).
- State that the sideLog `bpm` comes from the take's played tempo (`m.bpm` of a timed take), never from `bpm` / `playBpm` state.
- Add the free-stage and `rubatoOnly` voids to `diag-credit-never`.

---

## Minor notes
1. **`reopen(kind)` state.** `needsBrief` returns false for a kind already in `seen` (`taskBrief.ts:72-75`). So `reopen` must force `open: true` past `seen`, and `noAuto` must come from the gate's state, cleared by `onReady` (the take starting). Say so, so the flag never sticks to later briefs of the kind.
2. **The level-test re-offer.** `step()` sets `auto = (s.at === st.at)` (`Drills.tsx:2926`). A void re-offer would count in straight after the 2 s line, with no brief. Under the owner rule (only the brief reopened after a void waits), state whether R9's re-offer reopens the brief with `noAuto`. Recommended: yes, since a second void is a recorded miss.
3. **`channelOf` drops a persisted `lookedAt` on the `pres` branch.** It passes `st: st0.takes ? st0 : undefined` (`Drills.tsx:1755`), so `!st?.lookedAt` is lost for a state that has no takes. Pass `looked || !!st0.lookedAt`. The effect is small, since D4 keeps voids off fresh takes.
4. **R3 in Phase 1b vs 1c.** 1b writes `toCell`'s sounding through `markSound`. Yet R3 says a line-stage case writes `toCell` to the trace only, because up to 10 % of fires are false, and in 1b every case is at the line stage. `fgDay.sounded` already feeds `interimCold` (`fingering/cold.ts:22`; `Drills.tsx:1886`). Make 1b mark only the intended cell, and send `toCell` to the trace.
5. **`cellLastTake` skips `!st.takes`** (`cold.ts:14`). A state with no takes that carries `lastSoundAt` (stage-only states exist) is then ignored. When reading `max(last, lastSoundAt)`, drop the `takes` filter for `lastSoundAt`.
6. **The `diag-credit-side` allow-list** must also list the `ItemState` type (`types.ts`). `portable` / `stable` serialise generically, so they need no entry. The §R6(d) "not seen" table is incomplete: it misses `App.tsx:2139,5017`, `encore/assign.ts:358`, `encore/community.ts:320` and `stepChannel.ts:26`. This is harmless, since credit never writes `passLog`, but call the table illustrative.
7. **The "Slower" check in R6(b)** must compare against the **intended** item's `goalBpm`, in the intended item's units (the tempo the take was offered at).
8. **R9 wording.** "An almost after a void is a first almost" holds only if the step had no earlier almost (`retried`). Say "the void does not change `retried`".
9. **The generic coach void at `timeUp`** returns the diagnosis line with `end: true`, but no `summary(…)`. Wrap it the way the normal path does (`coach.ts:455`).
10. **The looked mark from `markSound`.** §6.1 says `markSound` writes `lookedAt`, but the mark is set only by voids and Show me / Listen. A graded + line take must not set it unless Show me was used.
11. **The cap counter lives in `fgDay`,** which is per device. Two devices can each allow 3 voids. Accept this, or say so.

## Answers to the brief
- **Can every guard test be met?** Yes on every path, once the S1 fix replaces the voids-only row and `diag-void-sinks` checks the server row. Minor note 4 affects `diag-sounding`'s 1b row.
- **Gaming or leaks:**
  - ear-family voids excuse a measured ear error, and the level-test ear re-offer is a second hearing (S2);
  - a possible side entry from a rubato take (S3);
  - teacher share and week-measure pollution from a voids-only row (S1).
  - Void-picking stays bounded by the 14-day rule and the harness.
- **Legitimate loss:** void XP clipped or lost in a cloud rebuild (S1). Nothing else.
- **Buildable without guessing:** after S1–S3 and minor notes 1, 2 and 4, yes.
