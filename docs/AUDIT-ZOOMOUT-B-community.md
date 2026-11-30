# Zoom-out audit B: Community and social (2026-11-30)

**Scope.**
- Screens: Community (`FriendsScreen`, Friends.tsx), its tabs (Friends, Activity, League, Duels, Class) and Compare.
- Components: Compete, Duets, LeagueBadge, Online, Rating, ShareCards, LickShare, Classes (student and teacher side), ClassCharts / TeacherProgress, ClassBell, BingoHost / BingoCard, RoomQr, Profile, TeacherLoop.
- The engine and cloud code behind them: courseSocial.ts, socialRound.ts, league.ts, gameTiers.ts (`socialInfo`, `tierSeed`), cloud/social.ts, cloud/community.ts and cloud/compete.ts.
- The SQL and edge functions behind them.

**Baseline.** Specs: SPEC-PROGRESS-MODEL (PM) v10.1, SPEC-BADGES v13.2, SPEC-TEACHER-VIEW (TV) v31.1, SPEC-DAILY-ALLOCATION (DA) v15, SPEC-LEVEL-TEST v2.1 and SPEC-SKILL-MAP. Code: branch redesign-v2 at HEAD 01eacf35. Read only: no code, spec or memory was changed.

---

## 1. Verdict

The owner's suspicion is confirmed. The teacher side is covered in depth. TV v31.1 re-specifies every teacher RPC field by field, with parity and disclosure tests, and it moves the class board and the friend quest to measured minutes.

The student side of Community is covered only as a vocabulary swap. PM §6.13 and §8 replace the words and marks (pp–ff, `RatingBadge`, `RankCrest`, "rank" feed rows), but no spec owns the data contracts behind the screen:
- `toneturn_friends()` is rewritten by three specs that disagree;
- the league RPC is touched only for new-player placement;
- the feed table's CHECK still admits retired kinds;
- the "Share my stats" privacy rule, on which both PM and TV build the friend/teacher split, exists only in the client. The server never receives it, and the client compares against a field the server never sends.

"This week's XP" has four definitions across the student and teacher sides. The class board still ranks by minutes, against the approved SPEC-TEACHER-CLASS. The league shows strangers the Google `display_name`. The league move keeps confetti, which PM forbids for the level-up.

Most Community tabs are missing from PM's render set (§9.3) and UI matrix (§12), so the guards would let these leftovers through. If the revision ships as specified, Community would be the "second layer" the owner fears: new words on top of old data rules.

---

## 2. Coverage table

Legend:
- **F**: the new specs fully specify the replacement.
- **P**: partly.
- **N**: not at all.
- **—**: nothing old to replace.

| Screen / feature | Governing spec after the revision | Old language today: data | Design | Pedagogy / motivation | Measurement (client vs server) | Replacement |
|---|---|---|---|---|---|---|
| Friends weekly board (Community → Friends, "All friends") | PM §6.13 "Sort: XP only"; §8.2 Friends.tsx rows | `sortBy` 'xp' \| 'rating' (Friends.tsx:68), `RatingBadge` per row (:241), rating as the value (:228); `lessons_done` count (:239) | clean (icons, no emoji) | ranks friends by raw weekly XP; a volume board with no effort/skill separation note | `week_xp` = calendar week in the **viewer's** zone (20261219:169); `streak` = server `toneturn_streak` (:177); rating served to **non-friends** too (:183) | **P**: rating removal F; lessons count contradictory (gap G4); privacy N (G1) |
| Course friends ("Friends in Piano") | PM §6.13, §10.3 | pp–ff ranking (`friendsInCourse`, courseSocial.ts:178–193); "הדרגה ב…" (Friends.tsx:352, :357) | clean | ranks friends by course level (owner-approved, per course) | client reads `course_levels` strings; v2 `.l` after PM | **F** (words, sort); privacy N (G1) |
| Compare / FriendsBoard / CompareSheet | PM §6.13, §8.2 Compare.tsx | `overallRating`, `RankCrest`, `divisionFor`, "Overall level" (Compare.tsx:9–16, :41, :214, :358) | — | per-area board crowns a skill ranking | reads `r.share`, `r.areas`, `xp_30/90/365` (Compare.tsx:24–34), **none of which `toneturn_friends` returns** (20261219:151–155) | **P**: words F; the data source for `.a` and `share` N |
| Friend card (PM's "LevelMark 48 … Cheer / Challenge") | PM §6.13 | — (does not exist today) | — | — | needs `course_levels.a` + `share` per friend | **P**: no screen named; it is unclear whether it replaces CompareSheet |
| Activity feed (ActivityFeed, socialRound.ts) | PM §6.13 Feed; BADGES §6.5 | `rank` posts (socialRound.ts:101, :143–146), pp–ff `LEVEL_ORDER` (:92, :108), "grade" (:166), **"mastered a phrase"** (:170); copy "ranks" (Community.tsx:163) | clean | posts measured milestones (good) | the DB CHECK still allows `'rank'` (20261203120000:10–11); `toneturn_post_activity` validates no payload (20261130120000:438–455) | **P**: client F; server N (G3) |
| League card + LeagueMove (Compete.tsx) | PM P5, §4 (placement only); TV §4.3 (teacher field) | placement from Elo (20261121:38–39), `firstTier`, `CHORD_STEPS` (league.ts:53–57) | **confetti + Toni** in LeagueMove (Compete.tsx:228–235) | effort ladder (by design) | `toneturn_week_xp` = **UTC Monday**, all XP (20261118:19–22); members named by **`display_name`** (20261121:54) | **P**: placement F; names, week, celebration N (G2, G5, G8) |
| Per-course XP line on the league card | none (memory leagues-per-course) | — | clean | — | client `history` in league bounds (CourseLevels.tsx:39–42) vs server `week_xp` | **N** (G5) |
| Duels (DuelsSection) | PM §8.2 (the `dyn` site Compete.tsx:163) | `seedTier` pp–ff chip; default `tier = 'pp'` (Compete.tsx:79; Friends.tsx:336) | `'…'` glyph button | — | tier from course Elo (`socialInfo`, gameTiers.ts:1364–1370), kept internal by PM §2.6 | **F** for the render; DB column comments still say pp–ff (20261128:17–18) |
| Duet streaks (Duets.tsx) | SPEC-SOCIAL §3 only; TV §8 (adds a `practised_on` reader) | — | clean | daily "both practised" rule | uses `toneturn_practised_on`; the personal streak follows DA's weekly target and rest days | **N**: not reconciled with DA (G9) |
| Nudges | SPEC-SOCIAL §4; TV §8 | — | push texts clean (socialPush.ts:64–95) | — | `practised_on` | **—** / P |
| Friend quest | SPEC-SOCIAL §9; TV §4.3 (moves `quest_view` to measured minutes) | — | clean | co-op; "150 clean answers" is a volume count | today items ÷ 3 (20261219:10–19); UTC Monday week | **P**: minutes F (TV); the clean metric not reviewed |
| Class board (ClassBoardCard, Community.tsx:487–557) | TV §4.1 board row, §4.3 | — | clean | **ranked by minutes** (20261216:408), top 5/8 rows (Community.tsx:517) | TV re-specifies `{minutes, clean, days}` | **P**: data F; ranking and "relative view / hide me" N (G6) |
| Challenge links (BeatMyScore, ChallengeSheet) | PM §8.2 (`dyn` site Community.tsx:461) | tier chip pp–ff; "same level" copy (:449) | "✓" | game score | tier int on server | **F** |
| Online rooms (Online.tsx) | PM §6.13, §8.2 | `RatingBadge` (Online.tsx:229, :297), `TierChips` pp default (:53) | clean | — | `toneturn_room_state` serves rating (20261117:60–61) to strangers | **F** (PM §10.2 step 7) |
| Rating.tsx | PM §8.2 ("whole: delete") | whole file | — | — | — | **F** |
| ShareCards (weekly share image) | PM §8.8 (only :65) | "Moved up / עלו שלב" (ShareCards.tsx:21) uses the Stage word for ladder rungs | mature (flat, no emoji) | own progress only (good) | tiles from ProgressOverTime | **P** (G10) |
| LickShare | PM App. S.1 (LickShare.tsx:53) | "Level {lick.level}" = content difficulty (LickShare.tsx:53) | clean | — | — | **F** |
| Profile (ProfileCard, public line) | PM §6.4 | `CourseLevelsRow` from Elo / pp–ff (Profile.tsx:425) | clean | — | "Your name on boards and with friends" (Profile.tsx:457) is **false for the league** | **P**: chip F; the public profile card (SPEC-SOCIAL §8: "3 pinned badges, area ranks") N (Q4) |
| Teacher roster (Classes.tsx:249–285) | TV §1.4 V1, §3.1, §4.1 | rating column, lessons, SKILLS %, exact dates | — | — | rolling 7-day `week_xp` (20261219:113); TV aligns it with friends | **F** |
| TeacherLoop, TeacherProgress, ClassCharts | TV §3, §8; PM §6.14 | "Topic level", "Technique level", "Mastered this month", "what you have mastered" (TeacherLoop.tsx:45–57, parentHint) | — | — | TV D4–D8 | **F** in src; **N in the edge function** (G7) |
| ClassBell, class push | SPEC-CLASS-NOTIFICATIONS | edge function `KIND.topic` "Topic level / רמה בנושא" (supabase/functions/_shared/classPush.ts:110) | clean | — | — | **N** (G7) |
| Bingo (BingoHost / BingoCard) | none | — | clean | — | **imported nowhere** (no importer in src/) | **N**: a dead feature (Q5) |
| RoomQr | — | — | — | — | — | **—** |

---

## 3. Gaps, ranked by severity

### Blockers (the "two layers" risk, or a privacy fault)

**G1. "Share my stats" is enforced nowhere, and the specs assume it works.**
- **What the specs assume.** PM §4 (:884), §6.13 (:1124), §10.3 (:1717) and TV §4.1 (:936, A-PM-TV-1 :1688) build the friend/teacher split on `canSeeActivity(share)`.
- **What the client does.**
  - `shareStats` is a local setting (storage/progress.ts:434).
  - Friends.tsx passes the *viewer's own* value (:270, :273).
  - FriendsBoard filters on `r.share` (Compare.tsx:317), but `FriendStats.share` is never served: `toneturn_friends()` has no `share` column (20261219:151–155). No migration mentions `shareStats`.
  - `canSeeActivity(undefined)` returns true (stats.ts:887), so every friend's XP and streak always show.
- **What the server does.** It returns `week_xp`, `streak`, `lessons_done` and `course_levels` to every friend, whatever they chose.
- **Consequences.**
  - The owner's "teacher always sees" exception is moot: today *everyone* always sees.
  - Once the setting is served, PM §6.13's "Sort: XP only" weekly board would be empty under the default `'levels'` (only "me" visible). This is an internal PM contradiction.
- **Not covered by** any spec's server steps (PM §10.2 has no step for it).

**G2. The league shows strangers the Google name, ignores "anonymous on boards", and has no young-player filter.**
- `toneturn_league()` builds members from `p.display_name` (20261121:54). It does not use `toneturn_public_name` (20261130120000:29–32) or the `onBoards` privacy that the phrase board honours (20261204: `toneturn_phrase_board`).
- SPEC-SOCIAL §8 ("nickname everywhere") and §2 ("Show me on leaderboards and leagues") are violated. Profile.tsx:457 promises otherwise.
- PM touches this RPC only at step 4 (placement) and TV only reads `toneturn_leagues`, so neither would fix it.

**G3. Three specs rewrite `toneturn_friends()` with conflicting bodies.**
- PM §10.2 step 7: rating → `null`.
- TV §4.2/§4.3:
  - :1131 says `lessons_done` excludes `test`;
  - :1405 extends the XP-only list;
  - :1407 adds the reported streak;
  - but TV §4.1 (:1023) and §9 (:1709) say the lessons count is **dropped**.
- BADGES §2.3 (:806–834) recreates it with "the body of 20261219000000 unchanged" plus `since`. That keeps `p.rating` and the old streak and lessons logic. Whichever migration lands last silently reverts the others.
- G1-j (PM §9.1) would flag BADGES' `p.rating` read, but only after the conflict has been written. There is no single owner of the function.

**G4. The lessons count is contradictory.**
- TV names it an exception and drops it from `toneturn_friends` (:1023, :1709).
- TV elsewhere (:1131) and BADGES m6 (:232) keep it, with `test` excluded.
- Friends.tsx:239 shows it to friends (book icon).
- PM is silent. The teacher would see less than a friend, against TV's own floor rule.

### Major

**G5. "This week's XP" has four definitions on the student and teacher sides (contrary to TV §4.2 "one definition").**

| Where | Definition | Source |
|---|---|---|
| Friends board | viewer-zone calendar week | 20261219:169 |
| League | UTC Monday | `toneturn_week_xp`, 20261118:19–22; league 20261121:11 |
| League card's per-course line | client `history` in the league bounds | CourseLevels.tsx:39–42 |
| Teacher roster today | rolling 7 days | 20261219:113 |

- TV aligns the teacher with the friends' list (:1396) but leaves the league, which the teacher also sees as "league", on UTC.
- The friend quest is on the UTC Monday week and the class board on the teacher's week (TV :591).
- One student can show three different "this week" XP numbers on one screen (League tab vs Friends tab).

**G6. The class board ranks by minutes and shows the top rows only.**
- Today: `order by minutes desc` (20261216:408); Community.tsx:517 shows the top 5 (8 for the teacher).
- SPEC-TEACHER-CLASS §6.1 row 9, §6.5 (:373, "no ranking by minutes only") and owner Q8 (:456, approved) call for an effort board with a relative view (neighbours only) and "hide me".
- TV re-specifies the board's *data* but not its ordering or view. The default-off part was built (20261216:15).

**G7. Old words on the server side, outside every guard.**
- supabase/functions/_shared/classPush.ts:110 sends "Topic level / רמה בנושא" in assignment pushes; PM §6.14 renames only TeacherLoop.tsx.
- DB column comments document pp–ff tiers (20261128:17–18).
- PM §9's scope is `src/**` plus `public/i18n`. Its only server rule, G1-j, covers new migrations' `rating` reads and pp–ff whitelists. It does not cover:
  - edge-function strings;
  - live functions that no later migration redefines;
  - CHECK constraints such as `toneturn_activity_kind_check` (G3 of §2's table).

**G8. The league move breaks PM's mature-moment rule and its single-host rule.**
- PM §6.11 says "No confetti, no emoji" and one card per session, shared with the badge unlock (:1063–1071; U10 :1765).
- LeagueMove is a separate overlay with confetti, the mascot and a chord (Compete.tsx:205–246). No spec mentions it.

**G9. Community is mostly outside PM's render set and UI audit.**
- G3's render set (:1556–1563) has CourseFriends, the friend card, Compare and Tournament.
- It does not have the weekly board, the League tab or LeagueMove, the Activity feed (whose text is built at runtime from server payloads), Duels, Duets, the Class tab or the challenge sheet.
- The §12 matrix is "the §9.3 render-set screens", so those tabs are never screenshotted.

### Minor

- **G10. ShareCards "Moved up / עלו שלב"** (ShareCards.tsx:21) counts ladder rungs with the Stage word. After PM, "moved up" means a level-up. Only :65 is in PM §8.8.
- **G11. Duet streak vs personal streak.** The duet streak counts a day only when both practised (Duets.tsx:10). The personal streak follows DA's weekly target, rest days and freezes. A user in weekly mode keeps their own streak but breaks the duet on a rest day. No spec reconciles them.
- **G12. Feed posting policy.**
  - BADGES §6.5 posts badges only under share `'activity'`.
  - PM §6.13 gives level posts no privacy rule and does not say which `LevelUp`s post: area, course, or both.
  - "mastered a phrase" (socialRound.ts:170) is caught by G2-a2 but is not listed in PM §8.10.
- **G13. The friend card in PM §6.13 has no host screen.** Today the per-friend view is CompareSheet, so the build will have to guess.
- **G14. Bingo is dead code.** BingoHost and BingoCard have no importer. They are outside "everything connects" and outside every spec.
- **G15. Stale memory.** The leagues-per-course memory still says "Rank (pp…ff) per course". It is not a spec, but agents read it.

---

## 4. Recommended fixes (and which spec each belongs in)

| # | Fix | Spec |
|---|---|---|
| R1 | **A "social data contract" section.** It becomes the single owner of `toneturn_friends`, `toneturn_league`, `toneturn_friends_activity` / `post_activity`, `duets_view` and `quest_view`. It gives one final body per function, and PM, TV and BADGES become deltas against it in a stated order (PM step 7 → TV phase 0 → BADGES `since`). It adds a parity test like `tv-teacher-fields-sql-parity` for the friend fields | new **SPEC-SOCIAL v2 §5** (or TV §4.3 if the owner prefers one data spec); PM §10.2 and BADGES §2.3 point to it |
| R2 | **Serve and enforce `shareStats` on the server.** Sync it to `toneturn_profiles.privacy.share`. In `toneturn_friends`, null `week_xp` / `streak` / `lessons_done` when it is not `'activity'`, and null `course_levels` when it is `'nothing'`; the teacher RPCs ignore it, per R1. The client reads the friend's value, not the viewer's. Decide what the weekly XP board shows under the default (Q1) | PM §4.4 / §6.13 + the R1 section |
| R3 | **League privacy:** members named via `toneturn_public_name` + `onBoards` anonymous; young players are shown as "Player" (or join young-only cohorts); blocked players are hidden | the R1 section; SPEC-SOCIAL §2 amended |
| R4 | **One "week XP" definition** (Q2), used by the league, the friends board, the per-course line and the teacher line; stated in TV §4.2 and the R1 section. Add a test that one fixture student yields the same week XP from `toneturn_league`, `toneturn_friends` and `my_classes` | TV §4.2 + R1 |
| R5 | **Lessons count:** pick one rule (drop it everywhere, as TV §4.1 says, is recommended). Remove the TV :1131 and BADGES m6 text, and the Friends.tsx:239 icon | TV §4.2, BADGES §2.3, PM §6.13 |
| R6 | **Feed on the server:** a new CHECK without `'rank'`; `post_activity` validates `level` payloads as `{course, area?, level: 0..8}`, `phrase` without `grade`, and `badge` ids from the new catalogue. PM also states which LevelUps post and under which share value | PM §10.2 (new step 6b), §6.13; BADGES §6.5 |
| R7 | **Class board view:** an effort ordering (days, then clean, then minutes, or no ordering at all), a relative window, and "hide me", as SPEC-TEACHER-CLASS Q8 approved | TV §4.3 (board) or SPEC-TEACHER-CLASS §6.1 row 9 marked "built per TV" |
| R8 | **League moment:** fold LeagueMove into PM §6.11's shared host (a line such as "Also: Ninth league"), with no confetti; or give it its own row with the same U10 rules | PM §6.11 / §6.13 |
| R9 | **Guard scope:** add `supabase/functions/**` to G2 and G7; add a "live DB function" scan (pg_get_functiondef over `toneturn_%`) for `rating` and pp–ff after phase 7; add the activity CHECK to the dry-run census; fix the classPush.ts:110 string and the DB column comments | PM §9 (G1-j extension), §10.2 dry run |
| R10 | **Render set and UI matrix:** add FriendsScreen (all five tabs), LeagueCard + LeagueMove, ActivityFeed (with fixture payloads, including old pp–ff and `rank` rows), DuelsSection, DuetsStrip, ClassBoardCard, ChallengeSheet and ShareCards | PM §9.3, §12 |
| R11 | **Name the friend-card host** (CompareSheet becomes the friend card, or a new sheet) and list the Friends.tsx / Compare.tsx elements it replaces | PM §6.13 |
| R12 | **Retire or amend the old specs:** SPEC-SOCIAL §4b (rank, "Gold III", the rank crest card, emoji texts), §8 (the "profile card: area ranks", the quest "150 XP together", the emoji nudge texts), §9 Activity ("pp … ff", "rank tier", "gold and up") and §2 (emoji reactions); SPEC-TEACHER-CLASS §1.1–§1.2 inventory lines (rating, XP) marked historical, §3 principle 2 already amended by TV §10, §6.1 row 9 per R7. SPEC-CLASS-NOTIFICATIONS has no conflict except the push string in R9 | SPEC-SOCIAL, SPEC-TEACHER-CLASS.he |
| R13 | ShareCards "Moved up" → "Items moved up" / "פריטים התקדמו" (no Stage word); "mastered a phrase" → "closed a phrase of their own in all 12 keys" | PM §8.8 / §8.10 |
| R14 | Duet streak: state whether it follows each partner's DA target (a day counts when both are alive) or stays daily, and label it | SPEC-SOCIAL v2 §3 + DA |
| R15 | Update the leagues-per-course memory to "course level 0–8" (main session) | memory |

---

## 5. Product questions for the owner

1. **What do friends see under the default "levels only" sharing?** PM hides friends' XP and streak by default, but the Community front page is a weekly XP board.
   - **Recommendation:** keep the board, and make sharing XP and streak with friends the default (`'activity'` for 13+, `'levels'` for young players). Leagues already show XP to strangers, so hiding it from friends protects little and empties the main tab.
2. **Which week is "this week"?** The league uses UTC Monday, the friends' list the viewer's local week, the class board the teacher's week.
   - **Recommendation:** every personal and friend number uses the player's own week start in their zone, as the streak does under DA. The league stays UTC Monday, because a cohort needs one end, and its card says "ends Sunday 23:59 UTC" while showing league XP only. The friends board then never shows a league number.
3. **Should the league use nicknames and honour "anonymous", like every other board?** **Recommendation:** yes, at once, with no spec round needed (a privacy fix). Young players appear as "Player" with their icon.
4. **A public profile card** (SPEC-SOCIAL §8: picture, flag, pinned badges, levels, duet count)?
   - **Recommendation:** yes, as PM's friend card: the course level, three pinned badges from the new shelf, and the duet count. No area ranking across friends.
5. **Ear Bingo is built but connected nowhere.**
   - **Recommendation:** wire it as a class / room game whose results count as Ear practice (everything connects), or delete it before launch. It should not linger.
6. **Class board ordering.** **Recommendation:** order by practice days, then clean takes (never by minutes alone), show only the student's neighbours, and add "hide me". This is what SPEC-TEACHER-CLASS Q8 approved.
7. **The duet streak under a weekly target.** **Recommendation:** a duet day counts when both partners' own streaks are alive that day, so rest days don't break a duet, and the label says "kept together".
