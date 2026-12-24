# SPEC-WORKOUT-PICKER v0.1 (2026-12-20): a picker inside the daily workout's Repertoire block

Doc status: canonical — v0.1 approved by the owner (direction, §11 defaults and the mockup `docs/mockups/workout-picker.html`, §12 frames 'chipsall' and 'chipsjazz', plus the minutes sheet); built on redesign-v2 (2026-12-20)

Docs only. Code read on `redesign-v2` (commit `2b92955e2`): `src/ui/dailyPlan.ts` 427-439 (the repertoire host), `src/ui/App.tsx` 4307-4322 (`curPiece`), 5442-5455 (the improv block's run), 3361-3376 (`openTuneRole`), `src/storage/pieceStore.ts` 187 (`currentLibraryPiece`), `src/engine/repLadder.ts` (the shelf), `src/ui/Workout.tsx` 224-330, 825-870 (plan rows), SPEC-REPERTOIRE-READING §6.1 + the 2026-12-19 amendment, SPEC-ETUDES §13-14, SPEC-STANDARDS-LIBRARY §13-14.

## תקציר בעברית

- **הבעיה:** כשבלוק הרפרטואר באימון של היום ריק (אין יצירה בלמידה), הוא פותח את מסך היצירות הכללי. הלומד צריך לבחור לבד, בלי לדעת מה חסר לו לרמה הבאה.
- **ההחלטה (אושרה 20.12):** בבלוק ריק נפתח גיליון קטן עם שלוש הצעות ברמה של הלומד, מאותו מנוע "מה חסר לרמה הבאה" שכבר מזין את דף הרפרטואר.
- **שלושה סוגים:** יצירה קלאסית, אטיוד (לשונית באותו גיליון), ובמסלול ג׳אז סטנדרט עם תפקיד (<bdi>Comp</bdi>, <bdi>Improvise</bdi>, <bdi>Solo piano</bdi>).
- **בוחרים פעם אחת:** הבחירה נשארת בלמידה עד שהיצירה נלמדה (או השיר נספר) או עד שהלומד מחליף. אחר כך הבלוק נפתח ישר, והשורה מראה את השם וקישור "להחליף".
- **מה לא משתנה:** כללי המעבר, הרמות והמדידה. בחירה אינה טייק ואינה נותנת XP.
- **מה חדש בקוד:** רק הגיליון, שורת משנה בשורת הרפרטואר, ושדה אחד קטן לשיר "בלמידה" במסלול ג׳אז. מנוע ההצעות קיים.

## 0. Summary

**Owner direction (2026-12-20):** when the Repertoire block of the daily workout has nothing in progress, the block shows a small picker of three suggestions at the learner's level, from the same "what is still missing for the next level" engine (`repLadder.ts`). A missing étude kind gives an étude picker; the jazz track gives a standards picker plus a Role. Choosing once sets the item in progress; the next time the block opens directly.

What this spec adds, in one list:

| # | Decision | Section |
|---|---|---|
| D1 | (Amended 2026-12-24, owner: at Level 0, on every piano track, a block with nothing in progress opens on one easy song in the level's keys, the melody in one hand first — `engine/easySongs.ts` — and the picker is one tap away under Change.) The picker appears only when the Repertoire block has no item in progress. It never replaces or reorders an item already under way. | §3.1 |
| D2 | Its three suggestions are the shelf engine's picks (`shelfOf`, `pickLimit` 3), read for the sub-area that holds the Repertoire level (Pieces, Études, or Standards on the jazz track); the other sub-area is one tab away. | §3.2, §4 |
| D3 | Every suggestion carries the same "Fills it" line the library shows. Nothing is hidden or locked; a pick that fills nothing is never offered while a pick that fills something exists. | §3.3 |
| D4 | One primary button, "Choose and start"; the first suggestion is preselected. | §3.3 |
| D5 | The choice is stored as the Repertoire item "in progress" with the stores that exist (the piece store; the tune take store) and lasts until learned, counted, or changed. | §5 |
| D6 | The jazz Role is chosen in the same sheet; the Role that closes the need is preselected, all three stay choosable. | §3.4 |
| D7 | The sheet is a bottom sheet at 390 and a centred dialog at 1280: one component, two shells. | §3.6 |
| D8 | Choosing is not a take: no XP, no rating, no level change, no pass rule touched. | §7 |
| D9 | A teacher-assigned item beats the picker (the block opens on it, as `assigned` pieces do today). | §5.4 |
| D10 | No new engine: the picker reads `shelfOf` / `pieceNeedOf` and the existing "start a piece" and "practise a Role" actions. | §4 |

## 1. What exists today (verified)

1. **The block.** The Repertoire share of the plan is host `'repertoire'` (`areaMap.ts:405`); `segmentTarget` returns `{ kind: 'improv', mode: 'repertoire', piece? }` (`dailyPlan.ts:434-439`). `piece` is `c.currentPiece` when the gate (`canOffer`) allows it.
2. **`currentPiece`** is `currentLibraryPiece(ps)?.id` (`App.tsx:4322`): the library piece practised most recently and not yet learned (`pieceStore.ts:187`). It is set only by playing a piece; nothing chooses it.
3. **Empty block.** With no `piece`, the run does `go('pieces')` (`App.tsx:5455`): the general Pieces screen. The learner meets a list with no guidance from the day's plan. The row on Today has no second line (`subOf` returns nothing for a repertoire block, `Workout.tsx:302`).
4. **Jazz.** `curPiece` is a classical library piece; a jazz-only learner has none, so the block opens the same Pieces screen. **A standard has no hook in the daily plan today.** A Role take is started from the tune page (`openTuneRole`, `App.tsx:3361`: `planRoleTake` + `beginRun`, saved to the tune take store).
5. **The need engine exists for pieces and études.** `shelfOf` returns `picks` (3), each with its `fills` (`level`, `key`, a character class, `period`, an étude kind). `progressView.ts:1238/1321` already calls it with `REP_RULE` and `etudeRule`. **For standards there is a rank rule (`axisRank` conditions `character`, `directions`; sub-area `standards`, `subAreas.ts:169`) but no `shelfOf` rule and no `Fill` member for "improvised right hand" or a form kind** (`repLadder.ts` `Fill` type). That is the one engine gap (§4.3).

## 2. Who sees it

- **Piano, classical track:** Pieces and Études tabs.
- **Piano, jazz track:** the Standards list with the Role row. A learner on both tracks gets the tabs Pieces, Études and Standards, in that order, opened on the sub-area that holds the level (§3.2).
- **Guitar and bass:** the same block (`repertoire` area exists, `areaMap.ts` 383, 303-304) with their own libraries; v0.1 specifies the piano rows and the engine is instrument-neutral (`instrumentOf` filter as the library has). **Not verified:** that the guitar and bass libraries expose `shelfOf` picks; the build checks it (§12 item 1) and ships piano first if not.
- **Other courses** (ear, voice, drums): no Repertoire block, nothing changes. Voice has a `repertoire` area (`areaMap.ts` 386) with songs; out of scope (Q8).

## 3. The picker (from the mockup)

### 3.1 When

- The Repertoire block is planned and `currentPiece` is null **and** no tune is in progress (§5.2) **and** nothing is assigned (D9).
- **Where it shows:** (a) Today's row: a second line in the accent, "Choose what to play" with a chevron; tapping the row opens the sheet. (b) The run: pressing Start walks the plan; when the run reaches the block it opens the same sheet instead of the Pieces screen. Nothing dead-ends.
- **Closing without choosing** (X, scrim, back): returns to the plan with the block still pending. Start / Continue then names the next block, as for any block the learner has not reached (verify which skip rule exists at build; the default is "pending, not skipped, its minutes stay").
- **Only a first choice.** Once an item is in progress the sheet never shows by itself. "Change" (§3.5) reopens it.

### 3.2 Which sub-area it opens on

One rule, the one the Repertoire row already uses (SPEC-REPERTOIRE-READING 2026-12-19 amendment §2.6): the sub-area that **holds the level** is the lower of Pieces and Études once the étude catalogue is complete, else Pieces. A tie opens Pieces. A jazz-only learner opens Standards. The tabs show only the sub-areas the learner's tracks need (`subInTrack`). The need line above the list is `pieceNeedOf(shelf)` worded by `ui/pieceNeed.tsx` (one wording function, no copy): "Toward Level 3: a piece from another period".

### 3.3 The rows

- **Three rows** (the shelf's `picks`), each: portrait, short title (the title up to its first parenthesis; the full title is on the piece page), "Composer · catalogue · class", the accent line "Fills it: ..." and the piece's level at the end. Same look as a library row (`k-row`), as drawn in `mock-repertoire-etudes.html`.
- **Ranking is the shelf's** (§6.1: fills the most, then near the level, then the piece already under way (none here), then syllabus-first, then id). Style focus enters through the same `order` argument the library passes; the picker passes the library's `order`.
- **Fewer than three** fills: the rest is topped up with pieces at the learner's level from the library's own order (no "Fills it" line); never an empty row.
- **Nothing missing** (`shelfOf` returns no `missing`): the need line reads "Everything for the next level is in place. Pieces at your level:" and the three rows are level-appropriate picks, no "Fills it" lines (frame 5). Never a blank sheet.
- **Preselected:** the first row. **Primary button:** "Choose and start" (starts the piece's coach; for a standard, the Role take, §3.4). **Secondary link:** "Browse the whole library" / "Browse all études" / "Browse all standards" (the existing screens, filtered as they already filter).
- **Legend:** one line, "Fills it: closes the need named above." (the library's own wording).

### 3.4 Jazz: standard and Role

- Rows: a tune's title (its own English title, an isolate in Hebrew), "Form · bars", the "Fills it" line (§4.3), its library level.
- **Role chips** below the list, with the app's own names: `Comp`, `Improvise`, `Solo piano` (English in both languages, each its own `<bdi>` isolate; `ROLE_NAME`, `TunePage.tsx:51`). One line explains the selected Role and why it is preselected.
- **Which Role is preselected:** the Role that closes the need (jazz Repertoire counts `Solo piano` only, with melody or improvised right hand; the `Improvise` Role does not count toward the rank, SPEC-STANDARDS-LIBRARY §14). Otherwise `Comp`. All three stay choosable; each credits only its own area (§13.1).
- **Rights decide melody or improvisation, never the picker** (§13.1): a tune with no public-domain melody is played with an improvised right hand, and the line says so.
- **Key:** not asked. The first take uses the key the tune page suggests (a fresh key, §14.15); the picker only starts it.
- "Choose and start" calls `openTuneRole(entry, role, suggestedKey, level)`: the same function the tune page uses. No second path.

### 3.5 After choosing

- The sheet closes; the run continues into the piece's coach (`engineArgNext.current = id; go('pieces')`, as built) or the Role take.
- **Today** (and every later day): the row's second line is the short title (a tune: "Title · Role"), with a quiet "Change" link at the row's end. Start opens the item directly.
- **Change** reopens the same sheet with the current item marked "Now" in place of the preselect; choosing another replaces it (the earlier piece keeps its stored progress; nothing is deleted).

### 3.6 Layout (hard rules)

- **390:** bottom sheet, grabber, X, content up to the legend, the button and one note. It must fit one screen at 390 x 844 without scrolling, with three rows of two-line titles; a title longer than two lines is clamped. Measured on the mockup: the tallest sheet (jazz, English) is 718 px of 844, so the top of Today stays visible behind the scrim; 320 px width is not drawn and is a build check (§10 item 9).
- **1280:** the same content in a 560 px centred dialog over the Today column.
- **Hebrew:** area/Role names and catalogue numbers are their own isolates; no isolate holds a list; the Role chips are three separate isolates. "Level" is רמה.
- **Contrast and size:** every text is at least 12.5 px; accent on soft-accent background is the kit's existing pair; buttons hold their text (the longest, "לבחור ולהתחיל", fits at 390).
- **No emoji, no zeros.**

## 4. Engine

### 4.1 One function

`pickerOf(ctx): { sub: 'pieces' | 'etudes' | 'standards'; need: PieceNeed | null; picks: ShelfPick[]; tabs: Sub[] } `, pure, in `src/engine/workoutPick.ts`:

- reads the sub-area rows `progressView` already builds (the same `shelfOf` calls at `progressView.ts:1238`, `1321`, and the standards one in §4.3, with `pickLimit` 3 and the library's `order` and `lead` empty);
- applies the gate: a pick is offered only when `canOffer({ kind: 'tune', ref: 'piece:<id>' }, learner, ctx('da.piece', 'plan')).ok`, the same call `dailyPlan.ts:438` makes for the current piece;
- filters by the instrument and the learner's tracks (the library's own filters);
- returns the three picks and the tab list. No UI knowledge, no strings.

### 4.2 No second engine

The library's "Toward Level N" shelf, the area page's need line, the Repertoire skill-map row and this picker all read `shelfOf`. A test pins that the picker's first pick equals the library shelf's first pick for the same learner (§10).

### 4.3 The one engine gap: standards

Add to `repLadder.ts`:

- a `standardsRule(tierChecks)`, like `etudeRule` (`progressView.ts:1293`): conditions `['character', 'directions']` with the TunesTrack's checks;
- two `Fill` members for a standard: `'improv-rh'` (it gives the improvised-right-hand direction) and `'melody'` (a public-domain melody it gives), plus the form-kind variety words (`blues`, `song form`, `modal` ...) already in the standards rank;
- the wording of those fills in `ui/pieceNeed.tsx` (English and Hebrew, one place).

This is the only change inside a measured engine's reading side; it adds no pass rule, threshold or XP rule (SPEC-STANDARDS-LIBRARY §14 adds none either). If the build finds the standards rank cannot yet answer "what does this tune fill", the jazz picker ships with the Role row and plain level-ranked tunes (no "Fills it" line) and the line follows when the rule lands.

## 5. State: "in progress"

### 5.1 A piece or an étude

Choosing runs the library's own start action (the one a tap on "Open" in the library runs), which stores the piece with its first stage. After that `currentLibraryPiece` returns it, so `currentPiece`, the plan, the run and the row all follow with **no new field**. **Verify at build:** that études are stored as library pieces with a `libId` (the Études sub-area shares the block, owner 2026-12-19); if they are stored apart, `currentLibraryPiece` is widened once, not duplicated.

### 5.2 A standard

The tune take store has no "current tune" today (a tune enters the store at its first take). Add one small field to the store: `current: { tuneId, role, at } | null` (`tunes/takeStore.ts`, beside `takes` and `counts`; merged by newest `at`, so two devices never lose a choice: never-lose-progress). Set by the picker, cleared when the tune's chip counts for the rank or the learner changes it. A tune with takes but no `current` (played from the tune page) is read as current when it is the most recently played tune not yet counted: the same rule as `currentLibraryPiece`, so playing a tune directly also fills the block.

### 5.3 Plan target

`BlockTarget` `improv` with `mode: 'repertoire'` gains an optional `tune?: { id: string; role: string }` beside `piece?` (`dailyPlan.ts:439`, the type in `workout2.ts`). Both empty = the picker. `dayCredit.ts:211` (`mode === 'repertoire'` matches by piece) is extended to match by tune so a tune take credits the block.

### 5.4 Teacher-assigned

An assigned piece or étude (`assigned`) is the block's item and the picker does not show (D9); "Change" is hidden while an assignment is open (the teacher owns it). **Not verified:** how an assigned piece interacts with `currentLibraryPiece` today (it requires `libId`); the build reads `cloud/teacher` before wiring.

## 6. The plan row and the run

- `subOf` (`Workout.tsx:302`) gets a repertoire case: the accent "Choose what to play" while empty; the short title (and Role) once set. Axis blocks keep no second line.
- The "Change" link is a text button, 44 px tall hit area, in the row's end slot before the minutes.
- `App.tsx:5442-5455`: an `improv` block with `mode: 'repertoire'` and neither `piece` nor `tune` opens the picker (a route-level sheet state), not `go('pieces')`.
- **Time:** the block's minutes are unchanged; choosing takes no block time (it happens before the clock starts for the block).
- **Reload / Back:** the sheet is a state of the Today route and of the run; Back closes the sheet and leaves the plan (never lose progress: nothing was chosen, nothing is lost).

## 7. Measurement and credit

- No pass rule, no level rule, no XP rule changes. **A choice is not a take:** no rating event, no XP, no league, no streak mark, no practice minutes.
- Credit stays where it is: a piece take through the piece coach, a Role take through the tune store.
- The picker never lowers or raises a level; it only reads the need the level rule already produces.

## 8. Copy (every string, both languages)

| Where | English | Hebrew |
|---|---|---|
| Row, empty | Choose what to play | בחרו מה לנגן |
| Row, set | the short title (jazz: Title · Role) | the short title |
| Row link | Change | להחליף |
| Sheet title / sub | Repertoire / What to play today | רפרטואר / מה לנגן היום |
| Tabs | Pieces · Études | יצירות · אטיודים |
| Need line | the `pieceNeed` wording | the same |
| Nothing missing | Everything for the next level is in place. Pieces at your level: | כל מה שהרמה הבאה דורשת כבר בידיכם. יצירות ברמה שלכם: |
| Fills | Fills it: ... | משלים: ... |
| Role label | Role | תפקיד |
| Button | Choose and start | לבחור ולהתחיל |
| Note (piece / étude) | It stays your Repertoire piece until you finish it. You can change it any time. | זה נשאר היצירה שלכם ברפרטואר עד שתסיימו. אפשר להחליף בכל עת. |
| Note (tune) | It stays your Repertoire tune until it counts or you change it. | זה נשאר השיר שלכם ברפרטואר עד שייספר או עד שתחליפו. |
| Links | Browse the whole library / all études / all standards | לכל הספרייה / לכל האטיודים / לכל הסטנדרטים |

(Hebrew for the étude note says האטיוד in place of היצירה.)

## 9. What gets deleted or replaced (no two layers)

Little is replaced, because the engine is shared; the dead end is.

- **Replaced:** the empty Repertoire block's entry to the general Pieces screen (`App.tsx:5455` with no `piece`). The screen stays as the library's "My pieces"; the block no longer lands on it empty.
- **Not duplicated:** no new ranking, no new shelf, no new "start a piece" action, no new Role-take starter.
- **Grep proof the builder attaches** (all must return only the shared uses): `shelfOf(` callers; `currentLibraryPiece(` callers; `openTuneRole(` callers (the tune page and the picker only); `engineArgNext.current = b.target.piece`.

## 10. Tests (acceptance)

1. **Same engine:** for 20 seeded learners (classical L0-L5, jazz L0-L4, both tracks) the picker's picks equal `shelfOf(...).picks` of the library for the same inputs; the first pick equals the library shelf's first pick.
2. **Never empty:** every seeded learner gets three rows, or fewer only when the catalogue has fewer pieces at and near the level; never a blank sheet.
3. **Fills are true:** each shown "Fills it" is recomputed by adding the pick's record to the learner's records and re-running `tierGaps` (the engine's own definition).
4. **Shows only when empty:** with a piece in progress, a tune in progress, or an assignment, the block target carries it and no picker state is created.
5. **Choice sticks:** choose, reload, next day: `currentPiece` / `current` returns it; the row shows its short title; Start opens the coach with no sheet. Learned (or counted) clears it and the sheet returns.
6. **Never lose progress:** two devices choose different items; the newest `at` wins and the other piece keeps its stored progress.
7. **Credit:** a take after choosing credits the block (`dayCredit`) for a piece and for a tune; choosing alone credits nothing (no rating event, no XP).
8. **Jazz Role:** the preselected Role is the one that closes the need; the three Roles each start `openTuneRole` with the key the tune page suggests; a tune without a public-domain melody never shows a melody line.
9. **Display:** at 390 and 320 the tallest sheet fits 844 px with no scroll; no text is clipped except the two-line title clamp; Hebrew Role names are isolates and no isolate holds a list (the isolate sweep runs over this screen).
10. **Principle sweeps:** no emoji, no zero shown, a legend present, "Level" is רמה, the button text fits (the existing screen sweeps include the new sheet).
11. **Run in UTC and local time.** The engine sweep set is **not** needed (no engine rule changes); the standards fills (§4.3) add a unit test only.

## 11. Open questions (each with a recommended default)

| # | Question | Default |
|---|---|---|
| Q1 | Should a learner on two tracks (classical and jazz) see all three tabs? | Yes, opened on the sub-area that holds the level. |
| Q2 | A piece "in progress" for a long time without a take (a stale choice): ask again? | After 30 days without a take the row shows "Change" in the accent once; nothing is cleared silently. |
| Q3 | Closing the sheet without choosing: does the block count as skipped? | No: pending, its minutes stay; the plan continues with the next block. |
| Q4 | Show the picker once per day only, or every time the empty block is reached? | Every time (it is the way in); closing is cheap. |
| Q5 | For the jazz picker, preselect `Solo piano` even when the learner has never done a Role take? | Yes when it closes the need; otherwise `Comp`. |
| Q6 | Offer "pick for me"? | No: the first row is already preselected, one tap. |
| Q7 | Should choosing a piece also open its brief page (the gate page) before the coach? | Yes: "Choose and start" goes through the brief page every exercise opens with, as a piece does today. |
| Q8 | Voice (`repertoire` area, songs) and drums? | Out of scope for v0.1; the picker is built instrument-neutral so a later spec adds them as data. |

## 12. Build order (agent-hours)

1. **Verify (1 h):** études stored as library pieces; guitar and bass libraries return `shelfOf` picks; the assigned-piece path; the skip rule for a pending block.
2. **`workoutPick.ts` + the standards rule and fills (3 h)** with the unit tests (tests 1, 3, 8).
3. **State (2 h):** `tune.current`, `BlockTarget.tune`, `dayCredit` match, sync merge (tests 4-7).
4. **UI (4 h):** the sheet/dialog from the mockup, the row's second line and Change link, the run's entry (tests 9-10), Hebrew and English screenshots at 390 and 1280.
5. **Delete / grep proof (0.5 h)** and the report.

Hard stop for the builder: no change to a pass rule, a level threshold or the shelf's ranking.

## 13. Differences between the mockup and what exists

- New: the Repertoire row's second line and the Change link; the sheet and its rows; the radio mark; the need bar; the Role chips.
- The portraits are the library's placeholder note disc.
- Today's plan title in the mockup ("Technique first, then your piece") is placeholder text; the real title is the next-block line (`wk-title`).
- The brief said "Comping / Improvisation / Solo piano"; the app's Role names are `Comp`, `Improvise`, `Solo piano` and the mockup uses them.
- Jazz frames use real library tunes (Autumn Leaves, Blues waltz in F, Maiden Voyage, with the library's forms and levels); their "Fills it" lines are illustrative until §4.3 exists.

## 14. Red-team notes (own pass, 2026-12-20)

- **A learner who ignores the sheet daily** gets the sheet daily; it is one tap to close. Not a nag: it shows only on reaching the block.
- **A piece learned mid-session** clears the item; the next block reach shows the sheet. The post-learn flow (celebration, what-next, `piece-learned-one-run`) is untouched and may point at the picker's next pick; not specified here.
- **A pick that is also assigned or already learned** is excluded (`have` in `shelfOf`).
- **Offline:** the catalogue and stores are on the device; the sheet works offline. The choice syncs later by newest `at`.
- **No discouraging zeros:** the nothing-missing sheet says what is in place, never "0 missing".

## 12. Owner additions 2026-12-20 (approved)

1. **Track filter for today.** Chips at the top of Today: "All" + one chip per track in the learner's track record for this course (generated from the record, never a course or track literal: N tracks, any course). "All" = the current lead-track rule (leadTrack.ts, unchanged). One track = that track takes all the V/O minutes today; S areas unchanged. Replaces the one-tap `swapLead` (same state slot: today only; minutes go to the ledger as played, so the balance rule catches up later). Hidden with one track.
2. **No manual block composition.** Delete the block editor ("add a block", scheduler.ts list for the editor) and saved templates/defaults; planner part 2's template-in-daPlan is dropped (the error fallback = short safe plan, and removing Classic, stay). One automatic plan.
3. **"Practise something else" link** at the bottom of Today → Practice (Drills by topic / by key / Repertoire), where the learner chooses freely.
4. A small mockup for 1+3 before the build (phone viewer format).
