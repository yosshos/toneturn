# Zoom-out plan, 2026-11-30 (from audits A–D)

The source audits are docs/AUDIT-ZOOMOUT-A-progress.md, -B-community.md, -C-practice.md and -D-specs-infra.md.

## Technical decisions (mine, no owner input needed)
1. **Spec status.** Every docs/SPEC-*.md gets a `Doc status:` header, set to one of: canonical, partly superseded (§…), superseded by X, or historical. docs/SPECS-INDEX.md lists them all, and a guard test checks headers, the index and pinned versions. Old specs are kept, not deleted.
2. **SPEC-SOCIAL v2, the social data contract.** This new spec owns the final body of every social server function: toneturn_friends, league, week XP, class board, feed and practised_on. PM, TV and BADGES become deltas against it. It also fixes:
   - one week-XP definition, with a parity test;
   - server-side enforcement of "Share my stats";
   - the lessons-count contradiction.
3. **Privacy fix now (live bug).** The league uses the nickname function and honours "anonymous" and young-player mode.
4. **Guard scope.** The guards scan:
   - src/** and supabase/functions/**;
   - new migrations;
   - sw-template.js;
   - every i18n catalog in every locale, with a per-locale retired-word list (including ko 등급, zh 已掌握/大师, fr maîtrisé, de Stufe);
   - the server push copy;
   - the full what's-new history.

   The guards also cover the old seven area names, rating *differences*, a bare שלב (no number), catalogue-% bars and zeros. Raw rating-event writers are added to the writer-registry guard.
5. **Fixes:**
   - Rename the PM migration away from the 20261220000000 version collision.
   - Retire the activity `rank` CHECK.
   - Reconcile `toneturn_practised_on` (BADGES says drop it, TV rewrites it, the class reminders use it).
6. **AI.** The prompts and payloads get a spec section in PM covering:
   - a prompt version in the answer cache;
   - no Ear Index text and no "mastered on 5 stars";
   - new terms only.
7. **Self-report start.** Use the SPEC-LEVEL-TEST rule everywhere (COACH-2 and KEY-SESSION-2 are amended).
8. **Apply the pending amendments.** A-LT-TV-1/2 and A-LT-B-1/2 go into TV and BADGES. DA is re-pinned to PM.
9. **Path closing rules.** Every Path step kind gets one: lick, transcription, game, bonus, repertoire, checkpoint (PM §5.1).
10. **Specs for screens no spec owns:**
    - in PM §6: Activity tab, records, Month in review, Today weekly card, Since-last-lesson, session-end moments, PracticeDiary, Streak;
    - in TV §4.2: Perform, custom drills, Sing-along, the cadence builder and the write paths of the progression puzzle.

## Owner questions (recommendations in brackets)
Progress screens:
- P1 "When you practise best" card [minutes only, never accuracy]
- P2 Daily XP goal [one effort goal, in minutes; XP stays in the league]
- P3 Personal records [only the BADGES §4 strip]
- P4 Month in review [levels up, minutes, days, badges; no rating, no accuracy]
- P5 Tempo index [count of exercises at target tempo, which only rises]
- P6 Time-to-finish projection [only on the technique key page]
- P7 Path "% known" bar ["Level 3 · ≈ ABRSM 4 · 3 units left"]
- P8 Session end with no level-up [item closed or key filled, then the weekly goal, then volume as a small chip]

Community:
- C1 Default sharing with friends [XP and streak for 13+; levels only for young players]
- C2 Which week [the player's own week everywhere; the league stays on UTC Monday and says so]
- C3 Public profile card [course level, 3 pinned badges, duet count]
- C4 Ear Bingo [wire it as a class/room game that counts as Ear practice]
- C5 Class board [practice days, then clean takes; neighbours only; "hide me"]
- C6 Duet streak [a day counts when both partners' own streaks are alive]
- C7 League per-course XP breakdown [keep it]

Practice and measurement:
- M1 Games ticking Path steps [never; at most "introduced"; XP, league and badges stay]
- M2 Perform screen [fold its parts into Time, Reading and Improvise; remove the tab]
- M3 Lick stars [the shared statuses plus "all 12 keys"]
- M4 Coach quick level check [warm-up only; never marks stages passed]
- M5 Momentum "Progress" half [effort words, plus "does not change your level"]
- M6 Game block in an Ear session [balance minutes only, plus at least one short non-game Ear item]
- M7 Hinted answers [count as practice (XP, minutes), never toward the level]
- M8 Teacher sets a level [the teacher sets a placed start, never the level]
- M9 Leave-out [for modes and hardware only (no mic, no singing); whole areas use pace or focus]
- M10 AI and internal ratings [send levels, statuses, error tags and minutes only]

## Status
Owner accepted ALL on 2026-11-30.
Running: league privacy fix (code+migration), SPEC-SOCIAL v2, spec status headers + SPECS-INDEX.
Queued for the PM writer after v11: P1-P8, M1, M4-M7, M9, M10, AI section (decision 6), guard scope (4), Path closing rules (9), unowned screens in §6 (10), migration rename (5).
Queued for TV: A-LT-TV-1/2, Perform/custom/sing-along/cadence/puzzle writers (10), M2 Perform fold, M8 teacher placed start, Bingo kind (C4).
Queued for DA: re-pin PM, M6 game-block rule, M9 leave-out rule, coverage scheduling (PM r9 M1/M2).
Queued for BADGES: A-LT-B-1/2, P04 per course, records strip = only records (P3).
Queued for COACH-2 / KEY-SESSION-2: self-report = LEVEL-TEST rule; probe = warm-up only (M4).
