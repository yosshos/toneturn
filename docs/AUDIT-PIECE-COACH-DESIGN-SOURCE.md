# Audit: the piece coach as the design source (2026-12-21)

Owner direction 2026-12-21: the piece coach's design was worked out most deeply; the kit (`src/ui/kit`, `src/tokens.css`)
should take elements from it. Read-only audit: no app code changed. Mockup: `docs/mockups/piece-coach-harvest-phone.html`
(Hebrew, 390 px, swipe, 11 frames).

## סיכום (עברית)

- מה באמת מיוחד במאמן היצירות: **מסגרת הנגינה**. כשנוגנים, התווים תופסים 85% מהמסך. שורה אחת למעלה (מה + טמפו) וכפתור השהיה בקצה
  שלה, כל השאר נעלם. התוצאה צפה מעל התווים כשורה אחת, והמסך לא זז בין נגינה לנגינה.
- בתרגילים (DrillTake) זה **לא קיים**. הדגל `data-taking` כבר נתפס שם, אבל הכלל שמכווץ את המסך כתוב רק בשביל `.pc-practice`
  (path.css). בצילום 390 px בתרגיל: כותרת של שלוש שורות, מקרא אנכי וכרטיס רעיון מעל ומתחת לתווים (בערך 130 px).
- ההמלצה הראשונה: להפוך את הכלל לכלל משותף בקיט (`TakeFrame` + `TakeLine`), למחוק את ההעתק של המאמן, ולהחיל על התרגילים.
  זה הפריט עם הרווח הגדול ביותר והמאמץ הבינוני, כי הדגל והמצב כבר משותפים.
- שורה שנייה: מקרא תווים בשורה אחת (המאמן) לעומת מקרא עם כותרת ורשימה אנכית (הקיט). שניהם חיים, ושניהם מסמנים על אותם תווים.
- בכיוון ההפוך: המאמן עדיין משתמש בצבעי hex גולמיים (39 ב-classical.css, 48 ב-repertoire.css, מול 0 ב-kit.css), ב-`.btn` הישן
  (13 מקומות מול 8 `Button`), ב-`pc-issue` במקום `FeedbackLine`, ובשורות ספרייה ישנות. הקיט עדיף שם.
- שיעורים ומשחקים: ההרווח קטן. הרוב כבר משותף (פס התקדמות מקטעים, FeedbackLine). ראו "מה לא לקחת".
- טעון החלטה שלך: תוצאה כהודעה צפה בתרגילים (מתנגשת עם מסך TakeReview), וכפתור השהיה במשחקים (אין היום).

## 1. Inventory: what the piece coach has

Screens read: Pieces (take, meet, entry via SessionFrame), PieceTab, PieceDone, PieceListen, PieceVariants, PieceMarks,
ScoreView framing, `classical.css`, `repertoire.css`, `pieceVariants.css`, the `pc-*` rules in `path.css` and `kit.css`.
Real he-390 screenshots of the entry page, the ready, running and after states are frames 1-4 of the mockup.

| # | Pattern | Where | What it does |
|---|---|---|---|
| P1 | Take frame, allow-list | path.css `html[data-taking] .pc-practice.pc-fit > :not(...)`, `ui/takeFrame.ts` | Score takes 85% or more of the height; only the score, take block, one task line, Pause, legend, toast stay; the frame is held from ready to after to pause, so nothing moves |
| P2 | One compact task line | `.pc-task` | What + tempo on one row (about 28 px), Pause pill on the row's end; ranges and tempo in bdi isolates |
| P3 | Floating result toast | `.pc-toast`, `.pc-coach` | One short line on a pill over the score's top edge, no height; ghost "Next" and the bar-compare beside it |
| P4 | Score card framing | ScoreView | White card, active range tinted, bar numbers at each system start, playhead, Listen and Clear pills floating at the bottom corners (no height) |
| P5 | One-line marks legend | `ScoreLegend` (`.mark-legend`) | Five note-head swatches with one word each, one row, no title; shown only when marks are on the staff |
| P6 | Reason line + one choice | `.pc-why` | One quiet hint line (the why of this take) and one sm ghost button at its end; wraps under 10em |
| P7 | Proportional strip | `.pc-prog` | One thin strip: share of the piece in a light tone, this passage in the accent (replaced a per-bar grid that read as a barcode) |
| P8 | Chunk map | `.cl-map` | One row of segments, width by bars, the spot in the accent |
| P9 | Pause bar | `.pc-pausebar` | Big outlined Pause (2 px ink), Resume and End session in the same slot; paused = the same height |
| P10 | Announced challenge | `.pc-chal` | Tempo chip + "nothing to lose" before the count-in (same look as the drills' tempo bar) |
| P11 | Done page | `PieceDone` | Celebration (barline + Toni, no emoji), tempo played vs target, 2-3 "what next" rows each with why it fits, a quiet Keep, Continue |
| P12 | Two marks | `PieceMarks`, `pm-*` | Learned (ring + check) and Fully learned (filled + check), told apart by fill; the legend names both |
| P13 | Meta line | `.pc-meta-row` (already in kit.css) | Dot-separated, wraps without clipping, RTL-safe |
| P14 | Bidi helpers | `ltrRuns` (engine/piece/summary.ts), `keepRanges` (Pieces.tsx) | Bar ranges and tempos as LTR runs, no break inside "4-1" |
| P15 | Rest prompt | `.pc-rest` | A small question holding the session |
| P16 | Meet page | `cl-map`, `pc-links` | Map of chunks, technique passages one tap into their drill |

Typography: the take screen uses em sizes (0.86em line, 0.88em toast, 0.75rem legend) that sit between kit steps (13 and 14 px).
Spacing: 4, 8, 10 px (close to the space scale). Colour: accent through `--c2-acc`, but the legend, issue line and
the "now" marks use raw hex. Motion: short toast fade (reduced motion respected).

## 2. Classification

(a) piece coach better, adopt into the kit. (b) same. (c) kit better, piece coach should change.

### (a) Adopt

| Id | From | Kit change | Screens it changes | Evidence |
|---|---|---|---|---|
| A1 | P1 | One `TakeFrame` rule in kit.css (allow-list: score, take block, line, legend, toast) replaces the `.pc-practice.pc-fit` copy in path.css; the piece coach keeps working on it | DrillTake and the families on it (scales, chords, licks, drum), ChartTake, ReadingStaff, SungStaff, WaitMode | `data-taking` is already held by DrillTake (takeFrame.ts) but only `.screen-head .st-sub` reacts (v2.css 1740). Drill he-390 running: header 3 rows, legend and caption under the staff. Frames 5 and 6 |
| A2 | P2 | `TakeLine` (what, tempo, Pause pill) in kit/exercise.tsx | Same as A1; the game play head | Drill head today is title + subtitle + chips + flag + sound + book (3 rows, about 95 px) |
| A3 | P3 | `Toast` (float, no height, one line, optional ghost action) as the take-result host; a `Verdict` may float in it | Drills in a hands-free loop, games that play a take | Drills show a full review screen (TakeReview). Frame 7 (needs your decision) |
| A4 | P5 | `Legend` gets an `inline` mode: one row, no title, only when the marks are on screen; `ScoreLegend` moves onto it | DrillTake marks legend (vertical today), ScoreView users | Drill he-390 legend takes about 70 px |
| A5 | P4 | ScoreView's floating tool pills and active-range tint become the staff card's own; the drills' own staff (`.drill-staff`) moves to ScoreView | DrillTake (not on ScoreView: `grep` shows 1 mention, a comment) | One engine per concern, CLAUDE.md. Large |
| A6 | P6 | `Reason` (hint line + one sm ghost action) | Drill ready screen, lesson hint line ("active help" is a coloured line, 13 px amber) | Frame 8 and 9 |
| A7 | P7 | `Bar` variant `where` (share done light, now in accent) | Workout block position, drill level inside its ladder, lesson | The owner already rejected the barcode form for the piece |
| A8 | P14 | Move `ltrRuns` and `keepRanges` to one i18n util and use them in kit Row, chips and heads | Every Hebrew line with a range or tempo | Used in 2 files only; others use bdi by hand (not verified screen by screen) |
| A9 | P11 | "What next" rows with the why-it-fits line in the lesson, game and drill debrief | LessonDebrief, GameDebrief | LessonDebrief has a next step but no reason line |
| A10 | P9 | The take's Pause as a kit control with Resume and End in the same slot | Games (none today), drills (round icon in the head) | Frame 11, judgment |

### (b) Same (nothing to do)

| What | Why same |
|---|---|
| Entry page and debriefs | All on `session/SessionFrame` (Drills, Pieces, Improv, Vocal ...): plan card, graph, bar grid with legend |
| Take start/stop button | `TakeButton` on 17 screens |
| Challenge chip | Drills' tempo bar and `.pc-chal` share the look |
| Celebration | PieceDone says it is the games' and lesson recap's barline + Toni |
| Segmented progress | `GameFrame` `k-game-prog` is the same idea as `.cl-map` (done light, now strong) |
| Cards, rows, chips, sheets | PieceDone, library and My pieces already use kit `Card`, `Rows`, `Chip` |
| Meta line | `.pc-meta-row` already lives in kit.css |
| Take frame flag | `data-taking` is one shared flag (takeFrame.ts); only the layout rule is not shared (A1) |

### (c) Kit better, the piece coach should change

| Id | Piece coach today | Change (reason) |
|---|---|---|
| C1 | `ScoreLegend`, `pc-issue`, `pb-fill`, `cl-stage` use raw hex (#0b7a6d, #d6337a, #c25a12); classical.css 39 hex, repertoire.css 48, pieceVariants.css 2; kit.css 0 | Move to `--fb-*` and tokens (one source; high contrast and dark themes follow) |
| C2 | `pc-issue` coloured border note | `FeedbackLine` (mark, tone, Why?); colour is not the only carrier |
| C3 | 13 `className="btn ..."` in Pieces.tsx (pause bar, rest prompt) against 8 kit `Button` | Kit `Button` (the legacy-class sweep exists for this) |
| C4 | `.pc-rest` own dialog (raw rgba scrim, #fff) | Kit `Sheet` |
| C5 | `rep-goal`, `rep-row`, `cl-row`, `.pv-pill` (own 40 px button) still in Repertoire.tsx, classical.css, pieceVariants.css | Kit `Row`, `Card`, `Button`; delete the old layer (no two layers). Verify each is still reachable |
| C6 | Library: "No level yet" twice and "Missing" in the legend (frame not captured; see pc-1 shot) | Check against "no discouraging zeros"; kit has the honest "Next: level 1" pattern |
| C7 | Tempo shown as text "63 / 112" on the entry; drills show a ladder of chips with a check | Use the chips on the entry page; keep the one text line during the take |

## 3. The take frame in numbers (screenshots, 390x844, he)

| State | Piece coach | Drill |
|---|---|---|
| Ready | score about 75% of height, one line on top | staff card about 32%, three header rows, hint card, legend |
| Running | score about 85%, one line + Pause | staff card about 63%; header and legend remain |
| After | toast over the score, score does not move | review screen (TakeReview) |

Figures are read off the screenshots (plus or minus 3%); the piece figures match the assertions in
`e2e/pieceFullScreenTake.spec.ts` (75% ready, 85% running).

## 4. Where judgment was needed (the mock is not a new design)

1. The "after" frames reuse the piece coach's own rules (line, pill, toast, legend row, spacing); the staff card and the
   Stop row are crops of the real drill/game screenshot. The dashed boxes mark the freed height (about 130 px drill, about 90 px game); the staff
   itself is not redrawn, so how many bars fit there is not shown.
2. Frame 7 (toast in drills) collides with the owner's TakeReview design (one verdict, three chips, Again / Loop / Next).
   Not decided here: owner decision. The toast text is example text.
3. Frame 11: the game has no Pause today; adding it follows the piece coach but it is a new control. The lives
   stay in the line as an example. The game shot is from `redesign-v2`; the games engine on branch
   `worktree-agent-aa50b5138a85889b4` (GameFrame head row + segmented progress) is not merged, so A2 on games must be
   reconciled with its head when it lands.
4. Lesson (frames 8-9): of the take-screen patterns only the hint-line style applies; the verdict there is already the kit
   `FeedbackLine`, and the answer reveal (a staff) pushes the tiles, so a toast would not stop the move. Not adopted.
5. Legend words in frame 6 are the drill's existing words ("right hand: checked", "left hand: display only").

## 5. Side finding (not part of this task)

Drill he-390 running (`dr-4` shot, sim mode): the marks legend and the line "Play: C major, 1 octave" overlap at the
foot of the screen. Seen once in the simulated run, not confirmed on a device. Also the header comment in
`kit/exercise.tsx` says no screen uses those components yet; it is stale (TakeButton is on 17 screens).

## 6. Top 10 adopt items, by impact and effort

| Rank | Item | Impact | Effort |
|---|---|---|---|
| 1 | A1 Take frame as one kit rule, applied to DrillTake | High (about 130 px of staff on every drill) | Medium: the flag and hold already exist |
| 2 | A2 `TakeLine` (what, tempo, Pause pill) | High | Small, goes with 1 |
| 3 | A4 One-line legend, one legend for ScoreView and drills | Medium | Small |
| 4 | C1 Raw hex to tokens in the piece coach, so A4 is on one colour source | Medium (themes) | Small-medium |
| 5 | A3 Result `Toast` for hands-free loops | High | Medium, owner decision first |
| 6 | A6 `Reason` line with one action | Medium | Small |
| 7 | A5 Drill staff onto ScoreView (card framing, range tint, floating tools) | High | Large (engine unification) |
| 8 | A9 "What next" with why in lesson and game debrief | Medium | Medium |
| 9 | A7 Proportional "where am I" strip | Low-medium | Small |
| 10 | A8 One bidi helper set | Medium (RTL bugs) | Small |
