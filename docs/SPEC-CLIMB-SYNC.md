# SPEC-CLIMB-SYNC: the smart climb and drill sync (owner 2026-11-26)
Doc status: partly superseded — §2 `newLevel` copy "That's your level now" (a tempo, not a level) → SPEC-PROGRESS-MODEL §6.17 (D1); the climb rules (§1–§3, §8) stand; §9 adds the start of a new exercise or hand, the step after a miss (one mark, never for 1–2 wrong notes) and octave-only takes (2026-12-06)

The owner's words:

> "I'm not sure it should rise by only one mark. It should be a very fine weighting of the accuracy, the starting tempo, maybe more. Beyond that, you can rise by more to find out where the ceiling is — something like 'let's try something challenging'. Build practice that feels a little different every time, gives the app the most information so feedback and guidance fit best, and so the player doesn't feel everything is predictable."

> "I switch devices sometimes. Of course it must sync."

This spec extends SPEC-KEY-SESSION-2, section "Owner 2026-11-26". D3 there is replaced by §1 here.

## 1. The step after a clean take (replaces the flat one mark of D3)

**Where it applies.** Every pulsed take of a staged rung: coordination stages, the speed stage, warm-ups and reviews (not a review at today's limit).

**Size.** After a clean take, the next pulse is `at × (1 + p)`, snapped to the metronome marks at the next take's note value. It is never less than one mark up and never more than 10 % (MAX_JUMP).

`p = 0.08 × quality × height × near × fresh`, where:

- **quality**, from the take itself (`stepQuality`):
  - **1.0, tidy and tight:** no wrong notes, no stops, timing SD ≤ 0.5 × the band's limit, and hands ≤ 0.6 × its limit when hands-together.
  - **0.6:** timing SD ≤ 0.8 × the limit.
  - **0.3:** looser.
- **height**, the tempo itself: `heightFactor` (1 below 3 nps, ¾ up to 5, ½ above).
- **near**, how close the new pulse is to the player's best on this kind:
  - 0.5 when it comes within 10 % of the best clean nps in any key;
  - 0.5 when it comes within 10 % of a known ceiling (§2.4);
  - 1 otherwise.
- **fresh**, how far today has already climbed: 0.6 once the pulse is 25 % or more above today's first take of this rung, else 1.

The size of the step is therefore always different. A loose take moves one mark; a tight one up to 8 %.

**Unchanged.** On the speed stage the existing graded `speedStep` keeps its rules (target, near-best halving). The quality and freshness factors are added to it the same way.

## 2. The challenge take ("Let's try something harder")

### 2.1 When it may come

- After a clean take whose quality is ≥ 0.6, on a pulsed stage.
- At least 2 tidy clean takes in a row on this rung.
- At least 6 takes since the last challenge in this session.
- Not during the probe, free time, hands-separately help, a review or the closing.
- At most 2 missed challenges per comfort kind per session (then none on it today).

### 2.2 Whether it comes

- An eligible take turns into a challenge with probability ⅓. The draw is deterministic, from a hash of the session start and the take number, so a session replays the same in tests.
- If no challenge has come by the 4th eligible take of a session, the 4th one is a challenge.
- The result: sessions differ, and the player can't predict when it comes.

### 2.3 The jump

- **Size.** +20 % at under 3 nps, +15 % up to 5 nps, +12 % above.
- **Known ceiling.** If the item's comfort kind has a known ceiling (§2.4) above the current pulse × 1.12, the jump goes to the midpoint between the current pulse and the ceiling.
- **Grid.** Snapped down to the marks, and always at least two marks up.
- **No caps.** The 10 % rule and the target cap do not apply to this one take.

### 2.4 What follows

- **The announcement.** The coach says "Let's try something harder." and then the tempo. The strip's tempo bar shows the take as a challenge.
- **Clean.** "That's your level now."
  - The rung's flow jumps to the challenge pulse and the climb continues from there.
  - The item's best rises with it.
  - If the challenge pulse passed the speed target, the stage passes at once.
- **Almost or miss.** "Back to ♩X."
  - The next take returns to the pulse before the challenge, at a normal step.
  - No counter changes: no "almost" count, no misses, no step-back, no limit.
  - The ceiling estimate for this comfort kind is recorded: the lowest missed challenge pulse. It is saved on the item as `ceil: { nps, at }`, kept per key like stages, and synced.
  - A clean take at or above the ceiling raises or clears it.
- **Where it feeds.** The ceiling is the app's information on where the player's limit is. It shapes the next challenge (the midpoint) and the "near" factor (§1). Later, guidance and feedback will use it too.

### 2.5 Phrases

New fixed phrases, recorded like the rest (scripts/voice/render.mjs, `--src coach`):

| Id | English | Hebrew |
|---|---|---|
| `challenge` | "Let's try something harder." | "בוא ננסה משהו מאתגר." |
| `newLevel` | "That's your level now." | "זו הרמה שלך עכשיו." |
| `backTo` | "Back to the tempo before." | "חוזרים לטמפו הקודם." |

## 3. Drill history syncs across devices

Drill items (`Progress.drillItems`: tempi, stages, history, ceilings) lived on one device. They now sync through Supabase.

### 3.1 Server

Migration `20261211000000_toneturn_drill_items.sql`.

- **Table** `toneturn_drill_items`:
  - columns: user_id, item_id text, epoch text, state jsonb, updated_at;
  - primary key (user_id, item_id);
  - each state at most 32 KB;
  - RLS on, no grants.
- **`toneturn_drill_items_put(p_epoch text, p_items jsonb)`**
  - Takes an array of up to 300 `{id, state}`.
  - Upserts the caller's rows; rows over the size limit are skipped.
- **`toneturn_drill_items_get(p_epoch text, p_since timestamptz)`**
  - Returns the caller's rows of that epoch updated after `p_since`.
  - A fresh start (a new epoch) therefore never brings old items back.

### 3.2 Client

`src/cloud/drillSync.ts`, with the pure merge in `src/storage/drillMerge.ts`.

- **Marking changes.** Every saved item is marked dirty in localStorage (`toneturn.drillDirty.v1`). This happens in `recordDrill`, `setDrillItem` and the coach's stage/ceiling marks.
- **Push.** Signed-in only, of the dirty items (batches of 300):
  - 15 s after the last change;
  - when the page is hidden;
  - at sync.
- **Pull.**
  - At sync (app start, sign-in) and when the page becomes visible after 5 minutes away.
  - Only rows updated since the last pull of this epoch (`toneturn.drillPulled.v1`), minus 2 minutes of overlap.
- **Merging pulled rows.** Pulled rows are merged into the local items one by one and saved. The rows a device pushed come back to it unchanged, so merging is idempotent.

### 3.3 Merge rule (`mergeItem(a, b)`, pure)

- **The base.** The copy with more takes (a tie: the later `last`).
- **Taken as the maximum:** cleanBpm, takes, activeMs.
- **Taken as the union:** stages.
- **history and passLog:** the union by (at, bpm), sorted, capped at 200.
- **channels:** the per-channel maximum of each count and best.
- **ceil:** the lower nps if both are within 30 days, else the newer one; cleared when the merged cleanBpm × the item's notes per beat is above it.

### 3.4 Never synced

Device settings stay on the device. Takes and recordings keep their own rules.

## 4. Tests

- **Unit:** stepQuality and the step sizes; the challenge's eligibility, draw, guarantee, jump, clean and miss outcomes; ceiling recording.
- **The simulator** (three days, new keys) still passes. A session with a strong player has at least one challenge, and step sizes vary.
- **Merge:** union, maximum, tie-break, epoch, idempotence.
- **The sync client** against a mock backend: dirty → push → cleared; pull → merge → saved; a failed push stays dirty.

## 5. Review 1 (2026-11-26): corrections

An independent review found the following, and each is now built.

**Sync**
- **Pull before push, and a guarded put (migration 20261212000000).**
  - Each pushed item carries `base`, the row's updated_at as this device last saw it.
  - The server writes only rows that are absent, belong to an older epoch, or are not newer than `base`. It returns the accepted rows with their new updated_at.
  - A refused item is pulled, merged and pushed once more.
  - The result: a device's first sync, or a stale copy, can never overwrite newer takes from another device.
- **Bookkeeping per scope** (the epoch plus the account): pulled-at, the seen versions, and the first full upload.
- **The store serializes drill writes.** Takes, item saves and merges go one at a time. A take or item built on a copy from before a merge (fewer or equal takes than the stored copy) is merged with it, never written over it.
- **Merge rules:**
  - history keeps one entry per day, the higher tempo;
  - passLog keeps the ladder's 60;
  - a full tie (takes and moment) goes to the same copy on both devices, by a stable key-sorted text;
  - a ceiling carries its notes per beat (`npb`) and is cleared only at it.
- **Items over 30 K characters** stay on the device and leave the dirty list. A failed drill sync shows as a sync error.
- **The server's row limit** is 5000 per player.

**Climb**
- **"Near best" uses the best as the session began.** `bestAt` is set per comfort kind at the start, so the take just played no longer halves every step.
- **Any clean take at or above a ceiling clears it.** This applies to the session's ceiling and the item's. A missed challenge above a ceiling that is already passed replaces it.
- **Challenges come only on a repeat of the same task.** This means the next take of the same stage and item, so in practice the speed stage. A coordination stage passes on one clean take, and a challenge on a task met for the first time would be too much at once. This replaces "on a pulsed stage" in §2.1.
- **The tempo bar shows "Challenge"** on a challenge take.
- **`dayStart` is per session.** A second session the same day measures its 25 % from its own first take.

## 6. Review 2 (2026-11-26): corrections

**Stale copies never undo a merge**
- **A device-local revision (`rev`).** A merge from another device stamps `rev` on every item it changes.
  - A take or item save built on an older revision is merged onto the stored item. The save's own tempo and goal are the base; the rest is the union.
  - This replaces the takes-count check.
  - `rev` never syncs and is ignored when comparing.
- **Every whole-progress write in the store** (`saveProgress`, rewards, results…) runs in turn with the drill writes and takes the drill items as stored at that moment. Those writes never change drill items.
  - The fresh start alone replaces them (`saveProgress(p, true)`).
- **The screen's progress follows a merge at once,** not only after the push.

**Server (migration 20261213000000)**
- **Epochs only move forward.**
  - A push from an older epoch never replaces a newer-epoch row.
  - A newer epoch replaces an older one.
  - Within one epoch, `base` decides as before.
  - A put of a newer epoch deletes the player's older-epoch rows.
  - The 5000-row limit counts the current epoch only.
- **The pull pages:** rows after an (updated_at, item_id) cursor, 500 per call, until a short page.

**Smaller fixes**
- **Ceilings:** in a merge, ceilings the merged clean tempo already reached are dropped first (with 2 % for the item tempo's rounding), then the lower one is kept.
- **The first challenge** may come from the first eligible take. The six-take gap counts only from the last challenge.
- **The sync timer** keys on the account id, not the user object.

**Noted, not changed**
- A missed challenge still goes into the item's own ladder and rating like any take. The item records what happened. "Nothing counted" in §2.4 means the coach's counters: no step back, no limit, no "almost".
- Signing in to another account on a device uploads that device's drill items to it, as lesson results already do.

## 7. Review 3 (2026-11-26): corrections

- **Whole-progress saves give the caller what was written.** `putProgress` sets the caller's object's drill items to the stored ones before writing. A screen that shows its own `next` therefore never rolls back a take or a stage mark.
- **The background sync never sets the screen's progress from a copy loaded outside the store's turn.** Merges reach the screen through `onMerged`. A sync asked for while one is running runs once more after it, including the push when the page hides.
- **A missed challenge under the item's own best clean tempo is today's ceiling only.** The item keeps only ceilings above its best, which the merge would otherwise drop.
- **Known and older than this change:** non-drill writers (results, rewards, sessions) read the progress before the store's turn, so two of them racing can still lose an XP or count update. Drill items are protected. Moving them to an update-function write is on the list.

## 8. Owner 2026-11-27: the step is weighed by the cleanliness and by the starting speed (replaces §1's formula)

> In the owner's words: "Clean at 60, I'd go up 20 %. Clean at 100, not necessarily straight 20 %."

**The largest step at a speed.** `stepCap(nps) = 0.2 × (2 / nps)^1.16`, clamped between 3.5 % and 20 %. Measured in notes per second, so the note value counts:

| Tempo | nps | Largest step |
|---|---|---|
| ♩60 quarters or ♪60 eighths | 1–2 | 20 % |
| ♪100 eighths | 3.3 | ~11 % |
| 16ths at ♩100 | 6.7 | ~5 % |
| 8 nps and up | 8+ | ~4 % (3.5 % at the floor) |

**How clean (`stepQuality`).** A continuous value from 0.15 to 1, no longer three bins. It covers:
- the timing spread;
- the evenness of each hand;
- the hands-together gap.

Each is measured against its limit. It is 1 at 40 % of the limit or better, and falls linearly to 0.15 at the limit. The weakest one counts.

**The step.** `stepCap(at) × quality`, then:
- halved within 10 % of the best, a ceiling or the target;
- × 0.6 once today has climbed 25 %;
- snapped to the metronome marks, at least one mark up.

The same function now serves every stage, the speed stage included. `climbStep`, `speedStep` and `heightFactor` are removed.

**The repeat rule.** "Never more than X over the last take of the same exercise" now uses `stepCap` too, replacing the flat 10 %.

**The challenge** goes beyond the largest normal step at its speed: `1.6 × stepCap + 4 %`, or halfway to a known ceiling.

| nps | Challenge jump |
|---|---|
| 2 | ~36 % |
| 3 | ~24 % |
| 5 | ~15 % |
| 8 | ~10 % |

## 9. Owner 2026-12-06: where a new exercise starts, the step after a miss, and right notes in the wrong octave

The owner practised B major by key (piano, MIDI). When the session moved to thirds, the right hand started at ♩48 quarters ("far too slow"), the left hand at ♩88, with no visible logic. The left hand then played correctly but an octave high, and the tempo fell from ♩88 to ♩72. "Even when a drop is warranted, −16 after one take is excessive."

### 9.1 The start of a new exercise or hand (`comfortStart`, stages.ts; keyCoach `comfortOf`)

**Root cause.** Each hand's comfort tempo read only its own hand on the kind: the right hand's newest clean take was its first, slow coordination take in E major (♩27 eighths, passed at once and never climbed), so B major's thirds opened at 0.9 × that = ♩48 quarters, while the left hand's ♩49 gave ♩88. The 10 % rule then read the same hand's last take only, so the right hand's next item (two octaves) was held at ♩56 right after the left hand's clean ♩88.

**Rule.** A clean take is a lower bound on what the player can do, so the evidence for a one-hand item is the higher of both hands':
1. the item itself, else the same exercise in this key (achievement.ts), each hand — the higher of the two;
2. else the kind in any key, each hand (`handPeers`, `relatedCleanNps`) — the higher of the two;
3. the start is 0.9 × the evidence (a notch under), on the metronome marks;
4. the player's level is a floor: 0.4 × the rung's target at their tier (`START_LEVEL_SHARE`), never more than 1.25 × the evidence (`START_LEVEL_OVER`);
5. a hand struggling this session (a missed probe, a step back: `rungMin`) caps what the other hand or the level would set;
6. hands together read their own evidence (never a single hand's).

The flow (one mark above the last clean take of the rung) and the item's own reached tempo can still start it higher (§1, achievement.ts). The 10 % rule reads the last take of either hand on the kind.

A weaker hand shows it by missing, and each miss lowers it one mark (§9.2). The right and left hand of one exercise therefore start within one step of each other unless a recorded struggle says otherwise.

**The brief's line.** When a new exercise starts under the one just played (`SLOWER_SAY`, 0.8 in notes a second), the line before its tempo names the data in one short line, in the note value it is played in:
- "Your left hand's last clean on it: ♩96 quarters — a notch under." (the other hand's evidence);
- "Your last clean on it: ♩… — a notch under." (the hand's own);
- "Your level puts it at ♩…." (the level floor).

The fixed phrase "A new exercise, so it starts from its own tempo…" is said only when there is no evidence yet.

**Returns.** A visit the spiral returns to re-enters one metronome mark under where it left (the lower of the pulse it left at and the item's last take), at its note value. The expected-step notch plus the snap down had lost two to three marks, so a 3-take visit climbing one mark a take came back to the same ♩40 → ♩44 every round, and the tempo reset on every switch.

**The owner's session, before → after** (simulated on the real ladder and coach from his items; tests/keySessionBMajor1206.test.ts):

| Take | Before | After |
|---|---|---|
| Thirds, right hand, one octave (B-1) | ♩48 quarters | ♩88 quarters ("Your left hand's last clean on it: ♩96 quarters — a notch under.") |
| Left hand, one octave (B-2) | ♩88 quarters | ♩96 quarters (one mark above the right hand's clean take) |
| Right hand, two octaves (B-3) | ♩56 quarters | ♩100 quarters |
| Speed stage (B-6), visit then return | ♩40 → 44, back at ♩40 → 44, again ♩40 → 44 | ♩60 → 66, back at ♩63 (one mark under) and climbing |
| Left hand an octave high (B-2) | "You played an octave higher … If your keyboard is shifted …", ♩88 → ♩72 | "Right notes, one octave too high. Start from B2. Again.", tempo held |
| Two wrong notes | ♩72 → ♩60 | "Not yet. Again.", tempo held |
| A full miss | ♩60 → limit for today | one mark: ♩96 → ♩92 |

### 9.2 The step after a miss (tempoRule.ts, keyCoach `missDrop`)

**Root cause.** A miss dropped 4 × the expected step (up to 15 %), and the key session then snapped down to the mark below: ♩88 × 0.85 = ♩74.8 → ♩72, two to three marks after one take.

**Rule.**
- A miss drops **one expected step** at that speed (`MISS_STEPS` 1), **never more than 5 %** (`MISS_MAX`).
- On the metronome marks (the key session) it lands on the mark at or above the dropped tempo: exactly **one mark** down. Examples: ♩88 → ♩84, ♩120 → ♩116, ♩60 → ♩58, ♩44 → ♩42.
- A second miss in a row at one step is the step back: another single mark.
- The family coach and the ladder use the same share in whole ♩ (`afterMiss`: ♩88 → ♩84).
- "Almost" holds, as before. Nothing ever rises after a miss.

**No drop for 1–2 wrong notes (`slip`).** A take that is not clean only because of 1–2 wrong or missing notes (a wrong key counts once), with every other factor within "almost" and at most one hesitation, holds the tempo: "Not yet. Again." The screen adds the named fault before it ("Bar 2, E♭: you played …"). Such takes still count toward the 6 takes on one step that make today's limit, and never toward lowering the ladder's goal.

### 9.2a The size of the drop follows the size of the miss (owner 2026-12-06)

The owner: "2 right notes out of 17 is not the same miss as 16 out of 17", and a fast tempo deserves more forgiveness. §9.2's single mark stays as the middle grade. One pure function in tempoRule.ts (`missGrade(m, ctx)`) serves every coach: the key session, the family coach, list runs and the ladder.

**Severity.** `right` is the share of written notes played right. A wrong key counts once. The share, not the count, so takes of 8 and 64 notes are judged alike. `worst` is the worst other factor (hands, evenness, timing SD, hesitations) as a multiple of its band threshold (analyze.ts `thresholds`).

**Free slips** grow with speed and length: `free = max(1, round(n / 16 × k))`, k = 1 in T1–T2, 1.5 in T3–T4, 2 in T5+. This generalises §9.2's fixed "1–2 notes".

| Grade | When | Tempo |
|---|---|---|
| hold | wrong + missing ≤ free and worst ≤ almost | held, "X wrong, again" (as `slip`) |
| one | right ≥ 75 % | one metronome mark down (§9.2) |
| two | 50 % ≤ right < 75 % | two marks, never below today's last clean tempo of this item |
| reset | right < 50 % | back to today's last clean tempo of this item (or the start tempo), no gradual descent; the coach **offers** "Show me" |

**"Show me" is offered, never played by itself** (owner 2026-12-06). One tap plays the demo. Playing again skips it, and the count-in comes as usual. A skilled player who slipped for a moment (the cat on the keyboard) is never made to sit through the demo. If a reset take misses again at the last clean tempo, the coach offers hands separately or no click (§3.8 floor rules). It never forces either.

**Context (the grade moves one step, never more than one in total):**
- **Above the best clean tempo** of the item: a miss there is exploration. It drops at most to today's last clean tempo, never below it.
- **Well under a mastered tempo** (≤ 85 % of the item's reliable tempo): the first miss is held (distraction). A second miss in a row there takes its grade.
- **The second miss in a row** at one step goes one grade harsher (hold → one → two → reset). The first miss is never escalated.
- **The same spot twice:** the miss is in the same bar both times, and the rest of the take is clean. A spot fix on that bar (the existing weak-spot slot, PI §5.2) replaces the drop; the tempo is held.
- **Timing only** (every note right): it drops only when evenness or hands are past the miss threshold. Drift alone holds (§9.2, L-143).
- **Fatigue:** after ≥ 3 clean takes in the visit, 3 misses in a row with falling `right` → a short-break suggestion, not a further drop.
- **Cold first take and warm-up:** unchanged (no drop, PI §6.2א).

**Check before build:** replay the owner's calibration takes (§calibration accounts) and the Kaernbach staircase sim. The long-run clean share must stay within 75–85 %. tests/tempoRuleSweep covers every coach × grade.

### 9.2b One tempo step, up and down, for every coach (owner 2026-12-06)

The owner: the climb must follow how perfect the take was, the same way the drop follows how bad it was. "Perfect" includes hands together, evenness between the fingers, dynamics, volume and note length, not timing alone. The piece coach and the practice coaches must share one function, called from each context, not separate versions.

**Today, three versions:** keyCoach `gradedUp`, coach.ts `climbFrom` and piece/coach.ts `stepAfter`. They have different curves, and the first two read only timing, hands and evenness.

**One function:** `tempoStep(m, ctx)` in tempoRule.ts returns the next tempo. Clean takes go through the quality step below; misses go through `missGrade` (§9.2a). keyCoach, coach.ts, list runs, the ladder and the piece coach all call it. Each caller keeps only its own grid: keyCoach snaps to metronome marks, the piece coach to whole ♩.

**Quality q (0..1) of a clean take.** Each factor is a score from its band threshold, using the `stepQuality` curve: 1 at ≤ 40 % of the threshold, 0.15 at the threshold. Only factors the take measured count. The factors:
- timing SD;
- hands together (`handsAbs`);
- finger evenness (IOI CV);
- evenness of touch (`touchLine.ts`, MIDI only: each note against the line of its neighbours in its hand and voice; an arc, a crescendo, a marked accent or one that comes back at the same place in the bar is intention, a single note more than 15 off the line breaks it; its spread is read against `vsd`, and 4 % broken notes is even, 10 % just clean). Without a line, the plain `velSD` where a level is asked;
- the take's dynamics goal when it has one (`bandHit`, crescendo slope);
- note length against the articulation asked (`kdr`, MIDI only).

The notes come first (owner 2026-12-23, SPEC-TAKE-VERDICT §3): 1 with every note right, 0.15 at 95 %, evenly between, and no other factor lifts a take above that. The piece coach's own margin is gone: a piece reads the same factors.

q = the worst factor × 0.6 + the mean of the factors × 0.4. The worst factor leads, so one sloppy factor cannot be hidden by the rest. A hesitation caps q at 0.2.

**The step (owner 2026-12-23; `gradedShare`).** The quality scales the step *around* the ordinary one, the same way in every module:
- an ordinary clean take (q 0.3 to 0.5) keeps the ordinary step: half of stepCap in drills, the 4 % run step (and the scheduler's own next ask) in a piece;
- a cleaner one gets more, evenly up to stepCap at q = 1 (20 % at slow speeds, falling to 3.5 % at fast); in a piece at most three ordinary steps (`PIECE_TOP_TIMES`: a slow learner playing well under his limit would read as a faster one);
- one that was only just clean (q 0.15) gets half the ordinary step.

| q | 0.15 | 0.25 | 0.3–0.5 | 0.7 | 0.85 | 1 |
|---|---|---|---|---|---|---|
| drills, 2 notes a second | +5 % | +8.3 % | +10 % | +14 % | +17 % | +20 % |
| drills, 4 notes a second | +2.2 % | +3.7 % | +4.5 % | +6.3 % | +7.6 % | +9 % |
| drills, 8 notes a second | +1 % | +1.7 % | +2 % | +2.8 % | +3.4 % | +4 % |
| a piece in 16ths at ♩34 | 35 | 35 | 35 | 36 | 36 | 37 |
| a piece in 16ths at ♩50 | 51 | 52 | 52 | 53 | 54 | 56 |

(A first version, stepCap × q for pieces too, cut every take under perfect: near a learner's edge an ordinary clean take shrank, and the piece took 1 to 5 % longer to learn.) Then the context factors:
- **near the edge:** halved within 10 % of the item's best, of a ceiling or of the target (as gradedUp). This is the owner's "smaller at higher tempo": the step shrinks with absolute speed and again near one's own limit;
- **catch-up (new):** when the tempo is ≤ 85 % of the item's reliable tempo (after the warm-up, after a break, after a reset), the cap doubles, up to the reliable tempo. A known tempo is regained in 2–3 takes, not climbed again from scratch;
- **today's climb:** × 0.6 once today has climbed 25 %;
- **precision eases the brakes (amendment 2026-12-08, L-150):** a precise take (q ≥ 0.95: every note right, the timing spread well inside its limit) feels each brake above (near an edge, today's climb) only to the power 0.5 (× 0.71 for × 0.5, × 0.77 for × 0.6); at q ≤ 0.6 the brakes stay in full, linear between (`precisionOf`, `PRECISE_EASE`). So at the same speed a precise take climbs noticeably more than a sloppy-clean one, still within stepCap × q and never past the target. The miss rules (§9.2a) are unchanged;
- **pieces:** the piece coach's closeness-to-target curve (5 % / 3 % / 2 %) becomes this same near-the-edge factor, with the target as the edge;
- the step is always at least one grid mark and never past the target.

**Check before build:** Run the staircase sim. The long-run clean share must stay within 75–85 % with up and down together. tests/tempoRuleSweep covers every caller × quality band, and a sweep test asserts that no coach computes a tempo step outside tempoRule.ts.

### 9.3 Right notes in the wrong octave (analyze.ts, diagnose/octave.ts `wholeOctave`)

A take whose only fault is a whole-take octave displacement is not a tempo problem.

**Detection (MIDI only).** One hand, or every hand by the same shift, played at least 80 % of its written notes exactly ±12 or ±24 away (`OCTAVE_WHOLE_SHARE`). The take is graded again with those played notes moved back. If it is clean or almost there, the take is octave-only (`octave.only`).

**What it gets.**
- One diagnostic line naming what was played against what was written, and where to start:
  - "Right notes, one octave too high. Start from B2."
  - "Right notes, left hand one octave too high. Start it from B2."
- It counts as not clean.
- Its wrong / missing / accuracy are the moved-back grade's, so it never shows as dozens of missing notes, and the staff shows no note marks for it.
- No tempo penalty anywhere (`noTempoPenalty`): the key session says "Not yet. Right notes, one octave too high. Start from B2. Again." at the same tempo. It is not counted on the tempo step. The family coach holds. The ladder's goal is untouched.

A take that is still wrong after the move back is a real miss (§9.2). A stretch in the wrong octave (from bar n) keeps its own line and is a miss.

