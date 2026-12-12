# The owner's Minuet session, 2026-12-12: what it teaches

Piece: Minuet in G, Anh. 114 (library), target ♩140. Session: 12:53–13:09 local (10:53–11:09 UTC), 18 takes, 15 clean, 15 minutes.
Data: server copy of the piece state (`toneturn_piece_state`, plan log) and the take details (`toneturn_take_details`), read-only.
Nothing here depended on device-only storage. Replay: `tests/pieceReplay1212.test.ts` with the fixture
`tests/fixtures/minuetSession-2026-12-12.json` (the plan log, no personal ids).

## תקציר

- כל התיבות של המינואט כבר פתוחות ונלמדו, מאז 9–10 בדצמבר. לכן לא נוספו היום תיבות חדשות: לא נשארו כאלה.
- השלב שאתה נמצא בו הוא השלב האחרון: כל היצירה ברצף, והקצב עולה עד ♩140.
- היום ריצת היצירה המלאה עלתה מ־♩99 ל־♩122, וכל הריצות היו נקיות. אתגר ב־♩120 נכשל בסוף היצירה, וזה לא עלה לך כלום.
- כדי שהיצירה תיחשב נלמדה צריך שתי ריצות מלאות ונקיות ב־♩140, בשני אימונים שונים. היום הגעת ל־87% מהקצב הזה.
- הירידה החדה שהרגשת: תיבות 1–4 לבד עלו עד ♩130, ומיד אחריהן באה ריצה של כל היצירה ב־♩99.
- זו לא הייתה ענישה ולא כלל של טעות. הקצב של ריצה מלאה נקבע לפי התיבות החלשות ביצירה (17–31 הכתובות, בחלק ב'). קטע בודד מטפס לפי הקצב שלו.
- לפי הכללים של המנוע ההחלטה נכונה. אבל אף שורה לא הסבירה אותה, והקטע טיפס הרבה מעל קצב הריצה בלי צורך.
- הפער שמצאתי: אין שום מסך ואין שום שורה שאומרים "כל התיבות נלמדו, מעכשיו רק כל היצירה והקצב". גם הפס "100% ניתן לנגינה" לא אומר מה נשאר.
- ההצעות: שורת מעבר שמסבירה את הירידה, הודעה חד־פעמית "כל התיבות נלמדו", שורת תנאי שמראה ♩122 מתוך ♩140, וביקור קצר בקטע חזק.
- מחר צפויה ריצה ראשונה ב־♩112, אחרי הפסקה. לכן כדאי שהיא תוכרז כחימום ושהקצב יחזור מיד ל־♩122, כמו הכלל שלך בתרגילים: חימום, ואז הקצב האחרון.

## 1. The session, take by take

Bars are played bars 1–64 (the repeats written out). The score has 32 written bars: A = 1–16, B = 17–32, each repeated.
Played bars 33–48 are written B 17–32.

The coach's move and line on each row come from the engine's rules (`piece/balanced.ts` balancedRep, `piece/bps.ts`) and the
screen's words (`ui/Pieces.tsx` coachLine / whyLine / gateLine). The replay confirms them (§5). The server keeps no screen
text, apart from the miss reason ("why").

| # | UTC | Bars | Task | ♩ | Result | Coach's move → its line |
|---|---|---|---|---|---|---|
| 1 | 10:53:40 | 1–4 | visit (first take of the session, cold) | 121 | clean (2 wrong, within the slip allowance) | step up → "Clean — up to ♩125" |
| 2 | 10:53:54 | 1–4 | visit | 125 | clean | the gallop (I25: clean visits step faster) → ♩130 |
| 3 | 10:54:09 | 1–4 | visit | 130 | clean | 3 clean takes end the visit → a run: **"Now a run: bars 1–64, ♩ = 99"** |
| 4 | 10:56:23 | 1–64 | whole run | **99** | clean | whole-run ladder: streak 1. Challenge queued → "Challenge next: the whole piece at ♩120" |
| 5 | 10:58:03 | 1–64 | challenge | 120 | missed: played bars 61–63, came in late; 5 wrong, 4 missing | a missed challenge costs nothing → "One more try, a little slower" (♩109) |
| 6 | 10:59:58 | 1–64 | challenge follow-up | 109 | clean (1 wrong, 2 missing: passed) | "Challenge passed — clean at ♩109". The ladder holds ♩109 (streak 2) → next visit |
| 7 | 11:01:05 | 44–45 | seam | 114 | clean | step up |
| 8 | 11:01:17 | 44–45 | seam | 117 | clean | step up |
| 9 | 11:01:27 | 44–45 | seam | 122 | clean | visit ends → "Now a run: bars 1–64, ♩ = 113" |
| 10 | 11:03:27 | 1–64 | whole run | **113** | clean | ladder +4 % after 2 clean runs. Gate: "Tempo up: the next run at ♩122" → next visit |
| 11 | 11:04:00 | 5–8 | visit | 127 | clean | step up |
| 12 | 11:04:11 | 5–8 | visit | 130 | clean | step up |
| 13 | 11:04:24 | 5–8 | visit | 135 | clean | visit ends → next visit (seam 48–49, at its own ♩117) |
| 14 | 11:04:52 | 48–49 | seam | 117 | clean | step up |
| 15 | 11:05:02 | 48–49 | seam | 120 | clean | challenge queued |
| 16 | 11:05:15 | 48–49 | seam challenge | 139 | clean | "Challenge passed — clean at ♩139" |
| 17 | 11:05:32 | 48–49 | seam | 140 | clean (the target) | visit ends → **"Now a run: bars 1–64, ♩ = 122"** |
| 18 | 11:09:25 | 1–64 | whole run | **122** | clean | the ladder's gallop (+8 % on the 3rd clean run in a row). Session ends (its 15 minutes) |

The condition line under the reason line read all session: "Tempo up after 2 clean runs (0 / 1 so far)", then "Tempo up:
the next run at ♩113", then "♩122". It never said "New bars", and it never said why there are no new bars.

Context from the earlier sessions (whole runs, clean): 12-10 ♩85, 87, 91 · 12-11 ♩90, 90, 108 (challenge) · 12-12 ♩99, 109,
113, 122. Each session's sum (stored `sessions`): `newBars` is 0 since 12-10. `playable` is 1.0 (every written bar) since 12-10.

## 2. The sharp drop: which rule fired

The owner felt a sharp drop right after a passage was trained at a high tempo. The session has three such moments:

| After | Visit's last ♩ | Whole run ♩ | Ratio |
|---|---|---|---|
| bars 1–4 | 130 | 99 | **0.76** |
| seam 44–45 | 122 | 113 | 0.93 |
| seam 48–49 | 140 | 122 | 0.87 |

The 0.76 moment (take 3 → take 4) is the sharp one. The last one (♩140 → ♩122, a 13 % drop at the end of the session) is
probably the one he remembers best, so the cause of both is described below.

**Rule that fired: the whole-run ask (`Bps.runBpm`), not a miss rule.** Candidates checked:

- **Miss drop by severity**: no. No take before the drop missed. Takes 1–3 and 7–17 were all clean.
- **Joining chunks (spot-fix rule 4, join backwards)**: no. In this phase a visit ends straight into a run of the whole
  piece. There are no widening joins.
- **A chunk boundary or an untimed pass**: no. No take was untimed.
- **80 % warm-up**: no. That rule belongs to the drills, and the piece coach has no such step.
- **Return to the piece's run tempo**: yes. After a visit ends (3 clean takes), the next take is a run at
  `runBpm(0, 63)`, which works like this:
  - It starts from the run's **lower-quartile bar**: the estimate of the bar at the 25th percentile of the run
    (`zoomQ 0.25`).
  - It takes a margin off that estimate so the run succeeds about 90 % of the time: `−w·logit(pZoom)` = −0.08 × 2.197.
    That is ×0.84.
  - The session's **whole-run ladder** (`W`) then raises the ask. After one clean run it holds that run's tempo. After
    2 clean runs in a row it steps +4 %, and after that the steps double (the I25 gallop).
  - The ask is capped at the run's median bar and at the target.

  At the session's opening the weakest written bars were B 17–31 (played 33–47), at about ♩108–116 on their own. The
  first run is therefore asked at about 0.84 × ♩118 ≈ ♩99. Bars 1–4 are the piece's strongest material, and their visit
  climbs on their own estimate (`pClimb 0.7`, plus the gallop), to ♩130. **The two numbers come from different ladders.**
  The drop is the switch from one to the other, not a step down on either.

**Was it correct under the owner's rules?**

- Yes on the rules that exist:
  - a run's tempo is set by its weakest bars;
  - misses never raise the tempo;
  - the whole-run ladder never went down: ♩99 → 109 → 113 → 122, every whole run at or above the last clean one.
- Partly against the spot-fix rule (memory piece-spot-fix, rule 3). That rule says a local loop exits *at the tempo the
  rest of the piece is played at*. Today's visits went 10–31 % past it:
  - Bars 1–4 opened cold at ♩121, already 22 % above the run's ♩99. They were not a trouble spot. The visit came from
    spacing (not visited for days), not from need.
  - Taking them on to ♩130 cost two takes that moved nothing the learner is waiting for. The same happened to bars 5–8
    (♩127–135).
- The line explained none of it. "Now a run: bars 1–64, ♩ = 99" does not say why the tempo fell 31 ♩.

## 3. The progress question

- **Has he covered all bars?** Yes. Every unit has been open since the 12-09 second session. Since 12-10 every written bar
  counts as playable (the later passes are the same material as the first pass, the written-bars map). The plan's 16 base
  chunks are all `open`, and the scheduler has `opened = units`. The replay checks this.
- **Current phase:** the last one, **the whole piece to tempo**. Every bar is open, so the gate is `tempoRuns` /
  `tempoNext`. The session is visits to the weakest passages plus whole runs on the whole-run ladder. Status: the whole
  run is clean at ♩122 of ♩140 (87 %), and no full run at the target yet.
- **When is the piece learned?** After 2 clean whole runs at ♩140, each in a different session (`fullRunsOf`, then
  `pieceDone`). After that it moves to the spaced review state.
- **Why no new bars today:** none were left. `newChunk` fires only when a unit opens, and the last one opened on 12-09.
  Since 12-10 the later passes opened together with their originals. No line is shown for those, by design (§5.3).
- **Does any screen or line tell him "all bars learned, now the whole piece / tempo"? No.** What he sees instead:
  - the condition line "Tempo up after 2 clean runs (0 so far)". It implies the phase but never names it.
  - the progress strip and the summary tile "playable 100 %, same". This is a full bar that says nothing about what is
    left. It also goes against the principle "promotion, not full bars".
  - `pieceDone` speaks only at the very end.

  **This is a gap.** It is exactly what the owner asked about.

## 4. Proposed fixes

None of these is built. Each one needs the owner's OK. F2 also needs the no-stall sweep and an I25 check. Entry/exit blocks
and the level-progress UI belong to other agents right now, so F4 and F5 are text for them.

**F1. The visit → run line says why the tempo changes** (`coachLine` zoomOut, small).
- he: "עכשיו כל היצירה ב־♩99. את קצב הריצה קובעות התיבות החלשות (17–31). תיבות 1–4 לבד הגיעו ל־♩130."
- en: "Now the whole piece at ♩99. The run's tempo is set by its weakest bars (17–31); bars 1–4 alone reached ♩130."
- Shown only when the run is more than 10 % under the visit's last tempo.
- Expected effect: the drop reads as a planned change of task, not as a penalty. It also tells him where the run's tempo
  comes from, the bars to work on (diagnostic feedback).

**F2. In the to-tempo phase, a strong passage gets a check, not a climb** (engine, `bps.ts` visit exit, owner decision).
- When every part is open and a visit's first take is clean at ≥ 1.10 × the current whole-run ask, the visit ends after
  that take. It does not climb to ♩130–140.
- The takes saved go to the bars that set the run (the lower quartile) or to the next whole run.
- Expected effect:
  - visit-to-run drops of ≤ 10–15 % instead of 24 %;
  - about 4 of today's 14 visit takes moved to where the run tempo is decided;
  - the whole run should reach ♩140 sooner.
- Tension: I25 ("never hold back an advanced player"). The climb is not held back where it matters, only on bars that
  already wait on others.
- Needs: the no-stall sweep (I2 progress, I25), plus this replay.

**F3. A one-time milestone when the last part opens** (new coach event `allOpen`, piece screen + summary).
- he: "כל התיבות נלמדו! מעכשיו: כל היצירה ברצף, והקצב עולה עד ♩140."
- en: "Every bar is in. From here: the whole piece, rising to ♩140."
- For a plan already in this phase (the owner's Minuet, In May if it gets there), it fires once on the next opening.
- Expected effect: answers his question at the moment it arises. The phase gets a name.

**F4. The condition line in the to-tempo phase names the phase and the distance** (`gateLine` tempoRuns / tempoNext).
- he: "כל התיבות נלמדו · כל היצירה ♩122 מתוך ♩140 · הקצב עולה אחרי 2 ריצות נקיות (יש 1)"
- en: "All bars in · whole piece ♩122 of ♩140 · tempo up after 2 clean runs (1 so far)"
- Expected effect: every take shows how far he is from the end. Today the only number is the next rung.

**F5. Level-progress display: the entry "what's next" and the exit line** (text for the agents on those blocks).
- Entry, what's next:
  - he: "שלב אחרון: כל היצירה לקצב — ♩122 מתוך ♩140. נלמדת אחרי 2 ריצות נקיות ב־♩140, בשני אימונים."
  - en: "Last stage: the whole piece to tempo — ♩122 of ♩140. Learned after 2 clean runs at ♩140, in two sessions."
- Exit:
  - he: "כל התיבות נלמדו. היום כל היצירה עלתה מ־♩99 ל־♩122. בפעם הבאה: ריצת חימום, ואז ממשיכים מ־♩122."
  - en: "Every bar learned. Today the whole piece went ♩99 → ♩122. Next time: a warm-up run, then on from ♩122."
- In this phase, the summary's "playable 100 % · same" tile is replaced by a "whole piece ♩122 / ♩140" tile (with the
  before → now).
- Expected effect: the summary shows the real progress of the day (+23 ♩) instead of an unchanged 100 %.

**F6. The next session's first run is a warm-up, then back to the last tempo** (engine, `bps.ts` session start; the drills'
rule "80 % warm-up then last tempo", unified engines).
- The replay predicts tomorrow's first whole-run ask at ♩112 (forgetting after a night), down from today's ♩122.
- Without this, tomorrow repeats today's climb: ♩112 → 116 → 121 → …
- Proposal:
  - announce the first whole run as a warm-up ("Warm-up run at ♩112; then back to ♩122");
  - after it is clean, the session's whole-run ladder starts at the previous session's last clean whole run (♩122). It is
    capped by the median-bar cap and never above an earlier missed run (I7).
- Expected effect: tomorrow's 2nd run at ♩122 instead of the 4th. About 2 runs (≈ 3–4 minutes) per session go to new
  tempo instead of re-climbing. Today the climb ♩99 → 122 took 4 runs.

## 5. Replay

`tests/pieceReplay1212.test.ts` (fixture `tests/fixtures/minuetSession-2026-12-12.json`) rebuilds the plan as the session
opened from his log (adoptBalanced seeds the estimates from the stored takes). It then feeds the 18 takes as the
scheduler's own takes, so the session's run ladder moves as it did in the app. Results:

- every part was open before the session;
- the condition line is the tempo line all session, and no new-bars line ever appears;
- the whole runs never go down after a clean whole run;
- the engine's whole-run ask before each run is what he was served: ♩96 vs ♩99 for the first, because the opening is
  rebuilt from the log; then ♩113 and ♩122 exactly. This confirms §2's rule.

With `REPLAY_PRINT=1` it also prints:
- the weakest written bars: at the opening B 17–31, ♩108–116; at the end every bar about ♩133;
- the next session's first take (the seam at played bars 40–41, ♩124, "cold") and its first whole-run ask (♩112).

It is a standalone replay test, like `pieceReplay1209.test.ts`, rather than a suite in `tests/noStall/piece.ts`: the no-stall
driver simulates learners, while this one replays a real log. The sweep's invariants that apply to a single session were
checked directly (I4 misses never raise: the missed challenge was followed by a lower ask; the whole-run ladder never fell).
When F2 or F6 is built, this replay is the place to assert the new asks.
