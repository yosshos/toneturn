# Review: SPEC-DIAGNOSTIC-FEEDBACK v10, round 10 (2026-11-29)

This is an independent review of the uncommitted spec v10. It was checked against `redesign-v2` at 5a023861. Between 5a023861 and the spec's stated e10abf47, `src/` differs only in `version.ts`. **During the review, HEAD moved to 00df6e35**, a merge of "Progress data: real session time, no bonus flood …". That merge touches `practice.ts`, `progress.ts`, `stats.ts`, `App.tsx`, `Stats.tsx` and `PracticeDiary.tsx`. Its effect on the spec is covered under minor notes 5–7. The live DB was queried read-only for function security, ACLs, table grants, RLS and the digest-link count. Nothing was edited.

## Verdict: NOT CLEAN

One substantive issue remains, with a one-sentence fix. Every round-9 finding is resolved (table below). The spec has no leftovers from earlier versions. The worked examples recompute correctly from `genScale`. Appendix A's ACL statement is right.

---

## Round 9 check

| # | Status |
|---|---|
| S1 (time writers) | **Resolved, option (a).** V15 (l.35), §5.3 (l.359-360) and `diag-void-sinks` (l.601) now claim only that the void handler writes no row, no XP and no take counts. Time-based accounting is declared unchanged and is not asserted. No body line still says "not a practice day": a grep finds it only in the v9/v7 change-log entries. The workout `noteWorkoutResult` path needs a new row (`App.tsx:2583-2596`: `done` null → `pendingStep = null`), so a voids-only run cannot credit an old row. |
| Minor 1 (`recordVoid` vs `markSound`) | Resolved (l.282, l.354 item 2, l.361). The `spec` param is gone. |
| Minor 2 (second level-test void) | Resolved in substance (l.332). The wording has a small double-path ambiguity: minor note 2. |
| Minor 3 (Encore stages) | Resolved (l.318). |
| Minor 4 (citations) | Resolved. Every `Drills.tsx` line in the table matches HEAD: `takeDrill` :2034, `noHear` :2042, `rubatoOnly` :1956, `liveOn` :2050, `step()` auto :2933, strand :2942-2943, checks :3005, `channelOf` :1755. Both `coach.ts` files are now spelled out in full. |
| Minor 5 (level-test `markSound`) | Resolved (l.335). |
| Minor 6 (Appendix A readers) | Resolved (l.677-679). Readers added since then: minor note 7. |
| Minor 7 (ACLs) | Resolved (l.658-661). Confirmed live (see the security section). |

Spot-checked and still correct:
- **The A-5 → A-6 numbers.** Recomputed from `generate.ts:575-605`: e = 17.31/29 ≈ 0.597. A precise take gives D(c\*) ≈ 0.034 and D(I) ≈ 0.61. RH alone gives 0.466.
- **`specSwitch` / `enterAnnounce`.** These are the Phase 0 code (`keyCoach.ts:668`, `:764-770`).
- **V12 matches the code.** A compact return has `open: false` (`TaskBrief.tsx:70-71`), so `autoGo` (`DrillTake.tsx:857`) auto-counts-in. The Phase 0 commit message says a return gets "no auto count-in", but the code agrees with V12, not with that message.
- **`ks.visitTakes`.** It is only incremented and reset, never read (`keyCoach.ts:405`, `:600`, `:752`). So `c0'` = `c0` + `visitTakes` is behaviourally the same as `c0`.

---

## Substantive issue

### S1. The take's tempo in `done()` is not the click tempo in the key session. R6's re-grade, and any beat-based matcher, would read the wrong value.

**The spec.** R6(a) (l.289) defines "`playedBpm = m.bpm` of a timed take (the run-time click tempo; `analyzeTake` returns the bpm it was given, `analyze.ts:1219`)". The re-grade is `analyzeTake(subDrill(sibling, per), playedBpm, notes)`, then converted with `wholeBpm(playedBpm · per / notesPerBeat(sibling))`. §3.3's `rhythm.ts` measures "median IOI ÷ beat" on `takeDrill` (l.110, l.176), but the spec never names the beat's tempo source.

**The code.** `analyzeTake` does return the bpm it was given (`ksPlay.bpm`, the click tempo, through `DrillTake bpm={playBpm}`). But the coach call site **overwrites it before `done()` sees it**:

```tsx
// src/ui/Drills.tsx:2332
onDone={(m, p) => (setBeat(-1), done(ksPlay ? { ...m, bpm } : m, p))}
```

In the key session, `bpm` is the item's tempo in **the item's own units** (`keyCoach.ts:631`: `bpm: wholeBpm(nps*60/notesPerBeat(drill))`, `play: { per: ks.per, bpm: ks.bpm }`). Inside `done()`, therefore, `m.bpm` is the click tempo only when `ks.per === notesPerBeat(drill)`. `Drills.tsx:1919` shows the code knows this (`kq = playBpm / bpm`).

**The effect.** This is in the owner's own path, the key session.
- **R6 credit is silently dead whenever `per ≠ notesPerBeat`.** Take the spec's own `diag-credit-units` case: ♩116 quarters on an eighths item. `done()` sees `m.bpm = 58`. The re-grade runs `analyzeTake(subDrill(sibling, 1), 58, notes played at ♩116)`. Every onset falls off the grid, so the verdict is never `clean` and no `sideLog` entry is written. If a re-grade did pass, the conversion `58 · 1 / 2 = 29` would halve the credited tempo. With `per > npb` (16ths on an eighths item), it would double it.
- **A beat-based matcher would produce false voids.** If `rhythm.ts` takes its beat from `m.bpm` in `done()`, a correctly played quarter-note key-session take is measured at 2 notes per (wrong) beat. That is the "2× while a click sounds" subdivision case (l.176), and `subdivision-faster` is **V** (l.245). So any failed take of that kind (G1) would be voided: no miss, no tempo drop. That is a void excusing the measured skill. Calibration would probably catch it as false fires, but the spec should not lead the build there.
- `diag-credit-units` would not catch this if it is written as a unit test of `credit.ts` that is handed 116.

**Fix (one sentence in R6(a) and §3.1 Inputs).**
- Define **`clickBpm = ksPlay ? ksPlay.bpm : m.bpm`**, or pass the raw `m.bpm` into `done()` alongside the overwritten one. It is the tempo of `takeDrill`'s beat. Every matcher's beat and R6's re-grade and conversion use it.
- "Slower" (R6(b)) keeps the intended item's units, i.e. the `bpm` that `done()` already uses for `applyTake`'s `slower` (`Drills.tsx:1914`).
- Add a `diag-credit-units` row that runs through `done()` in a key session with `ks.per ≠ notesPerBeat(drill)`.
- Add a `diag-no-easy-void` row: a correctly subdivided quarter-note key-session take that failed for evenness is never `subdivision-*`.

---

## Minor notes (trivially fixable in the build)

1. **Played notes and frames are dropped at three call sites.** Name the plumbing in §3.1.
   - The level test's `done(m)` gets no notes: `ProbeTake … onDone={(m) => done(m)}`, `Drills.tsx:3045`, although `ProbeTake` receives `played` at :3062.
   - Pieces' `onTake(m)` gets none either (`Pieces.tsx:292`, wired at :386 as `onDone={(m) => onTake(m)}`).
   - The raw `hz` frames that `sung-interval` and guitar-on-mic need are not in `TakeMetrics`. They live inside `DrillTake`.
   - Also, §3.3's `voice.ts` cites `octaveOff`. The existing helper is `octaveOffset` (`src/engine/feedback.ts:41`).
2. **R9: one path for the second void.** l.330-331 has `recordTake(s, 'void')` return the miss state for a second void. l.332 routes the second void through the strand's normal path, `applyTake` + `onTake`, then `step('not')`. But `step` itself calls `recordTake(st, 'not')` (`Drills.tsx:2930`), which yields the same state. Say that the second void is handed to the normal `done()` path as a `not` verdict, and that `recordTake(s, 'void')` is called only for a first void (its second branch is then a defensive alias). Otherwise a build could count the take twice.
3. **The `useBriefGate` row (l.372) is stale since Phase 0.** `prop` now uses `briefStateOf` (`taskBrief.ts:112-115`), not `needsBrief`, and `taskBrief.ts:72-75` now points at `taskKindOf`'s comment. The retake after a void has the *same* kind as `last`, so `briefStateOf` returns `'none'` (not "seen"). `forceOpen` must override `prev === next` as well as `seen`. Reword the rationale and fix the citation.
4. **§1 / §7 citations from before Phase 0.**
   - F1's A-6 is now `stages.ts:302`, and its brief already says "in parallel".
   - F2's `itemSwitch` / `nextStage` are now `keyCoach.ts:657` / `:764`.
   - F3's `generate.ts:807` no longer holds the title.
   - §7.2's note still holds: the Phase 0 comments cite "§8 / §8.1" (`coachPhrases.ts:17`, `taskBrief.ts:147`, `Drills.tsx:1829`).

   Mark §1 as the pre-Phase 0 state, or refresh it.
5. **The status line** says HEAD e10abf47. HEAD is now 00df6e35. Re-anchor the citations that the merge moved: `progress.ts` 1507/1524/1348 → 1512/1529/1350; `stats.ts` `historyRows` → :768; `Stats.tsx` 781-786/858 → ~813-818/890.
6. **Appendix A.2 `bookResult` is already built.** `progress.ts:1350` now skips `bookResult` for XP-only ids (00df6e35). Mark it done, or drop it. The time-based accounting under V15 is still unchanged by that merge. Note one point: a void never calls `bookDrillTake`, so its playing time stays pending and lands in the next normal take's lap and in the new `run` accumulator (`practice.ts:236-238`, `takeRun`). Under option (a) that is the intended behaviour, so `diag-void-sinks` should not "fix" it.
7. **Appendix A: another reader and a third registry.**
   - `journalDays` (`src/engine/journal.ts:64-67`, Practice Diary `PracticeDiary.tsx:539`) pushes every history row as a diary session, so `momentum-bonus` / `challenge-learned` rows show as sessions. Skip XP-only ids there.
   - The merge added a third copy of the XP-only set (`src/engine/resultMinutes.ts:13`, both ids) beside `xpOnly` (`progress.ts:43`) and `XP_ONLY_RESULTS` (`stats.ts:371`, still only `'momentum-bonus'`). Export one shared set and use it in all three.

## Loopholes

Apart from S1's beat-source false void, no void path excuses the measured skill beyond what earlier rounds accepted:
- D4 holds every ear, memory, reading and fresh-channel case at G.
- R7 grades the 4th diagnosed take per item per day.
- The 14-day rule turns repeat void skips into warm-first misses.
- Credit writes only `sideLog`, read only inside the normal-take path.
- Voids earn no XP.

The time writers credit screen time with or without a take, so voiding adds nothing a noodler would not already get.

---

## Separate: `toneturn_digest` security (pre-existing, not the spec's fault)

**Facts (migration + live DB, read-only).**
- `toneturn_digest(p_token text)` is **SECURITY DEFINER**, `stable`, with `search_path = ''` (`20261125000000_toneturn_teacher_loop.sql:178-179`).
- Live ACL: `{=X, postgres, anon, authenticated, service_role}`. PUBLIC is never revoked, and anon is granted explicitly (l.221).
- It reads `toneturn_digest_links` by exact token match and returns null for an unknown token. Otherwise it returns **one student's** display name, streak, 7-day session/XP/day counts, submission minutes, mastered skills and the last 3 teacher comments.
- The token is 18 random bytes, base64url (144 bits; `toneturn_digest_link_create`, l.163).
- `toneturn_digest_links` has RLS on, no policies, and no grants to anon or authenticated (live `relacl`: postgres and service_role only). No client can list tokens.
- The link carries the token in the URL **fragment** (`#/digest/<token>`, `App.tsx:452`), so it is not sent to the server, logs or referrers.
- The helper it calls, `toneturn_streak(uuid, text)`, is not anon-callable (live ACL: postgres and service_role).
- There are **0 digest links** today.

**Assessment.** This is **not a vulnerability.** Anonymous access returns only the data of whoever's token is presented, which is the intended parent-link design. Enumerating 144-bit tokens is infeasible. The definer rights are needed because the caller is anonymous. Appendix A's statement "PUBLIC + anon (intended, token access)" is accurate.

**Optional hardening (low priority; do it with the A.1 migration or separately):**
1. `revoke all on function public.toneturn_digest(text) from public;` followed by `grant execute … to anon, authenticated;`. This changes nothing functionally. It brings the function in line with every other function in the file and stops PUBLIC grants from being copied forward. If it is done inside A.1, update A.1's "ACLs unchanged" assertion for the digest to the new `{anon, authenticated}` set.
2. Store `sha256(token)` instead of the plaintext token, and compare hashes, so that a DB or backup read does not yield working parent links.
3. Optionally, an expiry or last-used stamp on links (a student can already revoke).
4. Add a guard, `if p_token is null or length(p_token) < 20 then return null`. It is cheap, though the exact-match lookup is already safe.

Swept in passing (live): the other anon/PUBLIC-executable SECURITY DEFINER functions are either trigger functions (`*_push_on_*`, `*_enroll_on_*`, `toneturn_phrase_studio_guard`), which cannot be called through RPC, or intentionally public readers (`toneturn_phrase_public`, `toneturn_phrase_audio_path`, `toneturn_clip_readable`, `toneturn_pricing`). Nothing further was flagged in this review's scope.
