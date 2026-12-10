# SPEC — Fix a note: correcting a score's wrong notes (v1, 2026-12-10)
Doc status: canonical — owner approved the idea 2026-12-10; draft for owner review, 6 questions open with defaults (2026-12-10)

**What this is.** A small tool for correcting the few wrong notes that every imported score carries (the PDF →
PlayScore / MuseScore → MusicXML route, SPEC-MYSONG-IMPORT §3.3), and for reporting or correcting a wrong note in a
library piece or a teacher's upload. It is **not** a notation editor. Layout, lyrics, parts, bars, clefs, key and time
signatures, slurs, dynamics, ornaments, grace notes and anything else MuseScore does better stay out (§1.2).

**The one rule.** A fix makes a **new version** of the piece. Bars that were learned stay learned. Only the changed
bars re-open in the coach, as a short spot to play in (§5).

**One engine.** "Import a fixed file" (SPEC-MYSONG-IMPORT §5.5, P5, not built yet) uses the same bar diff and the same
plan remap as a fix (§4.3, §5). It is not a second path.

---

## 0. Resolution gate (spec-check step 0)

`churn.py 7` says **diminishing returns** for rule tuning in general (2026-12-10). This spec **adds no new tuning
round** to any existing rule:
- The re-opened bars use the existing spot machinery (`coach.ts` `Spot`: free → loop → join; the piece-spot-fix
  rules). There is no new tempo threshold.
- The run rule (`repState.ts` `learnedU`, `runOk`) is unchanged. A version stamp only decides **which** takes are
  evidence for a bar (§5.6).
- Exactly **one new constant**: the easing cap `FIX_EASE_MAX` (§6.2), flagged **guess**. It is a safety net, not a
  pass rule. Tests must reference the constant.

Learner-facing delta: a fix on a learned bar costs about **2–4 takes (≈ 1–3 minutes)**, plus at most **one extra cold
run** (one session) when a run pairing was pending (§5.6). Cost: §11. Downstream safety nets: the promotion round and
spaced review (SPEC-PIECE §2.10) still check the whole piece.

---

## 1. Scope

### 1.1 In scope (approved 2026-12-10)

| Operation | What it does in the model (`Piece`, `score.ts`) |
|---|---|
| **Pitch** | Changes `midi` by a semitone or an octave, or sets it from a played MIDI note (§3.4) |
| **Accidental / spelling** | ♯ / ♭ / ♮ buttons move the pitch by a semitone (a pitch change). **Respell** flips the spelling between enharmonics (C♯ ↔ D♭) with a new, display-only `spell` field (§4.1). Grading never reads spelling (owner rule: enharmonic = same note) |
| **Delete** | Removes the note. The gap is drawn as a rest automatically (the model has no rests; `layout.ts` fills gaps) |
| **Duration** | Sets `dur` to one of the standard values (`layout.ts` `VALUES`: 𝅝 … 𝅘𝅥𝅯, dotted). The onset stays. The values offered end at or before the bar line (§2.3) |
| **Tie / untie** | **Tie** merges the note with the same pitch at the next onset of its hand and voice (the model keeps tied notes merged). **Untie** splits a note at its bar line, or else at the next beat |
| **Insert** | Adds a note at a beat position (16th grid, the layout's grid) of a hand and voice, or adds a note to the chord at the selected onset |
| **Undo / redo** | Inside the editing session, step by step. After **Done**, a committed version can still be undone (§2.5) |
| **Bar-sum check** | After every edit (§2.4) |

### 1.2 Out of scope, said once on the screen

Layout, lyrics, parts, adding or removing bars, clefs, key and time signatures, repeats and endings, slurs, dynamics,
pedal, fingering, ornament signs, grace notes, tuplets (the layout rounds them), and export back to MusicXML. The editor
shows one line when a selected head cannot be edited ("An ornament: fix it in MuseScore and import again"), with the
"Import a fixed file" action (MYSONG §5.5) beside it.

Ornament heads (`Piece.ornaments`, drawn as one head over hidden realisation notes) and grace notes (`PieceNote.graces`)
are **not selectable**. A note under an octave line (`ott`) is edited by its sounding pitch. It is drawn displaced, as
today.

### 1.3 Who can fix what

| Score | Who edits | Where a fix lives | Who else sees it |
|---|---|---|---|
| Own import (My song) | The learner | The learner's account (§4.2) | Nobody |
| Library piece | The learner, as a **local override**. The owner fixes the source | Learner: account. Source: the library file in a release | The report goes to the owner (§7) |
| Teacher upload | The teacher, as a new version of the score | `toneturn_teacher_scores` (§8) | The teacher's students in that class |
| Teacher upload, a student | The student, as a local override, plus "Tell my teacher" (Q3) | The student's account | The teacher gets the report |

---

## 2. The screen (phone first)

### 2.1 Ways in

1. **The score's bar menu** in the piece coach (tap a bar → the menu that already holds "This bar looks wrong", MYSONG
   §5.5): **Fix a note**. The editor opens on that bar.
2. **After a take, on a note marked wrong.** The note detail line, "Score has D · you played E♭", gets a small text
   button: **Score wrong?** It opens the editor on that bar with the played pitch **proposed**, not applied. One tap on
   "Use E♭" applies it as an ordinary edit (Q4).
3. **The import page** (My song, MYSONG §5.1), after a read that carries warnings: **Check the notes**. It opens on the
   first bar the parser flagged.
4. **The teacher's score page:** Fix a note. The editor is the same component.

Never during a take: the bar menu is closed while a take runs (as today).

### 2.2 Layout at 390 × 700 (and 320). It fits one screen with no vertical scroll

```
┌──────────────────────────────────────┐
│ ✕   Fix notes · Bar 12        ↶  ↷  Done │  top bar: small icon buttons
│ ‹  12 / 48  ›          Hear bar ▷    │  bar stepper (LTR order always)
│ ┌──────────────────────────────────┐ │
│ │  bar 11 (faint) │ BAR 12 (large) │ │  the score: the bar, about 1.6× scale,
│ │                 │   ● selected   │ │  one faint neighbour bar for context
│ └──────────────────────────────────┘ │
│ ⚠ Right hand: 4½ beats in a 4-beat bar │  one line, the bar-sum check (§2.4)
│ ─────────────────────────────────────│
│  −   +   8vb  8va   ♯ ♭ ♮   Respell  │  pitch row
│  𝅝  𝅗𝅥  ♩  ♪  𝅘𝅥𝅯   ·dot   Tie        │  length row
│  Add note     Delete      Next ▸     │  edit row; Next = next chord tone
│ 🎹 Play the right note               │  only when a MIDI device is connected
└──────────────────────────────────────┘
```

- **Buttons:** small, clean icon buttons from the design kit (owner rule: mega buttons only inside exercises). Each
  label fits its button at 320 px in Hebrew and English (`e2e/textFit.spec.ts`).
- **Selection:** tap a note column. The nearest onset of the tapped staff is selected (the hand follows the staff).
  Tapping the same column again, or **Next ▸**, cycles through the chord's tones. A selected head is drawn in the
  design kit's selection colour. That colour must pass the contrast sweep: no yellow-on-white.
- **Insert:** with nothing selected, a tap on an empty beat of a staff selects the **slot** (hand, beat). **Add note**
  puts a quarter (or what fits before the next onset) at the staff line tapped, and plays it. The pitch is then set
  with the pitch row, or by playing it.
- **Hear:** every edit plays the changed note (and its chord). **Hear bar** plays the bar at ♩60 with the house sound.
- **Direction:** the score, the bar stepper and the pitch arrows are always left-to-right. Music is LTR in Hebrew too,
  as everywhere else in the app. The text, the warning line and the button order of the edit row follow `dir`.
- **Words:** few words, one-line feedback (owner rules: compact questions and feedback). No emoji: the ⚠ and 🎹 above
  stand for design-kit glyphs.
- **Tap targets:** at least 44 px for each onset column. With 16 sixteenths in a 4/4 bar at 390 px, that is not
  possible at one bar per screen width, so the editor draws **half a bar** at a time when a bar holds more than 8
  onsets, and the stepper then steps by half-bars ("12a / 12b").

### 2.3 Durations offered

Only values that end at or before the bar line, from the note's onset. Longer values are greyed out, and their
long-press hint says "Use Tie to carry it over the bar line". A dot is offered when the dotted value fits.

### 2.4 The bar-sum check (after every edit)

The model has no rests, so a short bar is never wrong: the gap is drawn as a rest. What can be wrong is an **over-full
voice**. `barCheck(piece, cb)` returns warnings per hand and voice of the canonical bar `cb`:

| Check | Line | Severity |
|---|---|---|
| Two onsets of one voice overlap (B starts before A ends, and B is not in A's chord) | "Right hand: 4½ beats in a 4-beat bar" | warn |
| The notes of one chord end at different times in one voice | "Right hand, beat 2: the chord's notes differ in length" | info |
| The edit created a gap that was not there before | "Beat 3 is now a rest" | info |
| An edited note runs past the bar line without a tie (only reachable through Tie / untie edge cases) | "Left hand runs past the bar line" | warn |
| Bar length against the time signature (`bar.beats` vs `sig`) | not checked: bar lengths are not edited, and pickups are legal | — |

Only the **newest** line shows, with "+2" when there are more (a tap lists them). Warnings never block. **Done** with a
`warn` still open asks once, inline: "Bar 12 is over-full. Keep it?" (Keep / Go to it). The coach grades an over-full
voice fine (it grades notes), so only the drawing suffers.

### 2.5 Undo, redo, Done, and undoing a version

- Every edit is one step on the session's stack. **↶ / ↷** walk it, with no limit inside the session.
- **Done** commits the stack as **one version** (§4.1) and returns to where the learner came from. The coach then says
  one line: "Bars 12 and 31 changed. Play them in first" (§5.3).
- **✕** with edits asks once: "Keep these fixes?" (Keep / Discard).
- **Undo a version:** the score menu shows "Fixed · 3 notes" with **Undo last fix** and **Show original**.
  - Undo last fix appends a `revert` op (§4.1), so it is union-safe across devices. When **no take touched the
    reverted bars since** the version, the plan's saved slice is restored exactly (§5.5). Otherwise the bars re-open
    again, like any change.
  - Show original is a view toggle. It never changes the plan.

### 2.6 Never lose progress

The open session's stack is written to the draft store after every edit (§4.2). A reload, Back or a crash returns to
the editor on the same bar with the same stack and undo position (owner rule). A draft older than 7 days is offered
once: "Finish the fixes from <date>?" (Finish / Discard).

---

## 3. Input

### 3.1 On-screen (always)

The pitch row: − / + (a semitone), 8vb / 8va (an octave), ♯ ♭ ♮ (a semitone from the written spelling: ♯ on a D
gives D♯, ♮ on a B♭ gives B), and Respell.

### 3.2 MIDI: play the right note (approved idea)

While the editor is open and a MIDI input is connected (`midiInput` as the coach uses it; the device settings stay per
device):

- **One note selected:** the next note-on sets its pitch. The note sounds through the house sound as usual.
- **A chord selected:** notes started within 80 ms of each other (the chord window the take engine already uses for
  onsets; **guess** if it differs, take the engine's constant) replace the chord's pitches as a set. When the counts
  differ, notes are added to or removed from the chord, keeping the selected length.
- **An empty slot selected:** playing inserts the note or chord there, with the default length (§2.2).
- The pedal and controller messages are ignored. Velocity is ignored. The line under the panel reads "Play the right
  note". After a note: "E♭ set · ↶ to undo".
- The audio latency (≈ 170 ms over Bluetooth, owner setup) is irrelevant here: nothing is timed.

### 3.3 Mic

Not in v1. A guitar learner without MIDI uses the buttons. A single-note mic entry through the tuner's pitch detector
is a candidate for v2. It is listed in §12, not asked.

### 3.4 From the take (way in 2)

The note's played pitch comes from the take's matched played note (the judge's per-note marks, `judge.ts`) while the
take is still on screen. It is **proposed** in the editor, with "Use E♭" as one tap. It is never applied silently, and
never in bulk.

---

## 4. Data model and storage

### 4.1 Types (engine/piece/noteFix.ts, new, pure)

```ts
/** One edit. Notes are addressed by their canonical bar (repeats.ts firstCopies: the first played copy of the written
 *  bar, a piece bar index) — never by a Piece.notes index (indexes change between versions). */
export interface NoteFix {
  id: string;                 // uuid (crypto.randomUUID)
  at: string;                 // ISO time of the edit
  ver: number;                // the version this edit belongs to (Done groups edits; 1, 2, …)
  by: 'self' | 'teacher';     // who made it (a library source fix is a release, not a NoteFix)
  cb: number;                 // canonical bar (piece bar index of the first played copy)
  hand: PieceHand;
  voice?: 1 | 2;
  kind: 'pitch' | 'spell' | 'dur' | 'del' | 'add' | 'tie' | 'split' | 'revert';
  /** The note as it was (absent for 'add' and 'revert'): onset in the bar and length, in 48ths of a quarter. */
  was?: { midi: number; off: number; dur: number };
  /** The result: what changed (pitch, spelling, length, onset of an added note; for 'split', `off` = the split point). */
  now?: { midi?: number; off?: number; dur?: number; spell?: -1 | 0 | 1 };
  /** 'tie': the note it merged with (next onset, same pitch); 'revert': the version it undoes. */
  with?: { cb: number; off: number };
  of?: number;
}

/** PieceNote gains one optional, display-only field. */
spell?: -1 | 0 | 1;           // −1 flat spelling, +1 sharp spelling, 0 natural; absent = the piece's spelling (sharps / key)
```

`applyFixes(base: Piece, fixes: NoteFix[]): { piece: Piece; applied: string[]; stale: string[]; upstream: string[] }`
(pure, deterministic):
1. Drop every fix whose `ver` is undone by a `revert` (`of`), and the reverts themselves.
2. Sort the rest by `(at, id)`.
3. For each fix, find the target in the **first copy** `cb`: same hand, voice, `off`, `midi` and `dur` (±1/48).
   - **Found:** apply it to **every played copy** `k` with `firstCopies[k] === cb` (a repeat, a D.C. or D.S. pass).
     A 1st or 2nd ending has its own written index, so it is its own `cb` (`repeats.ts`).
   - **Not found, but the bar already holds `now`:** `upstream`. The source was fixed (a library release, a
     re-imported file). The fix is dropped silently.
   - **Not found otherwise:** `stale`. It is skipped and counted, and the score menu says "1 fix no longer applies"
     (a tap shows the bar, with Delete fix).
4. **Insert:** a new `PieceNote` in each copy, with `start = bars[k].start + off/48`, `bar: k`, and `dyn`, `hair`,
   `uc` and `ott` inherited from the hand's last onset at or before it. No slur and no articulation.
5. **Tie** across a bar line is allowed only when **every** played copy of `cb` is followed by a copy of `with.cb`.
   Otherwise the Tie button is greyed out ("A repeat follows: fix it in MuseScore").
6. Re-sort `notes` by `(start, hand, midi)`. Recompute nothing else in the model.
7. The result is cached per `(piece id, fixes hash)`, as `scoreCache` does today.

Pieces with no `w` (MIDI, pre-0.165) use the `firstCopies` fallback (printed number, else the bar itself). That
is the same identity the coach already uses.

`diffBars(a: Piece, b: Piece): number[]` gives the canonical bars whose sorted multiset of
`[hand, round(off·48), midi, round(dur·48)]` differs. It is the §5.5 comparison of MYSONG, shared by a fix and by
"Import a fixed file". The bar count is equal by construction for a fix. For a re-import with a different bar count,
§5.5's rule stands (the import page reopens).

### 4.2 Where it is stored

| What | Where | Synced |
|---|---|---|
| The base score (as imported) | `toneturn-myscores` → `scores` (unchanged; the base is never rewritten by a fix) | Yes, once, as today (`pieceSync` `score`) |
| `fixes: NoteFix[]` | A new optional field on `StoredPiece` (`pieceStore.ts`), so it rides in `PieceState` (= StoredPiece minus `piece`) | **Yes**, owner-only, with the plan (`toneturn_piece_state`). No new table. No re-send of a 2.5 MB score per fix |
| `plan.fixApplied: string[]` and `plan.fixHist` | `PlanState` (§5) | Yes, with the plan |
| The open editing session (stack, undo position, bar) | `toneturn-myscores` v2, a new store `drafts`, keyed by piece id (`onupgradeneeded` adds it without losing `scores` / `originals`) | No (device only; a draft is not a fix yet) |
| Library override | The same `fixes` field on the library `StoredPiece` (base = the bundle's file of the running release) | Yes, owner-only |
| Teacher version | `toneturn_teacher_scores` gains `fixes jsonb not null default '[]'` and `ver int not null default 0` (§8) | Server |

The current version is always `applyFixes(base, fixes)`. The **base** is what dedupe and identity read: `fp` and
`shape` (MYSONG §4.4) are taken from the base, so a fixed piece is the same piece (its progress, its badges once, its
sync key). The **current** version is what everything that measures reads: the coach, the judge, the level estimate,
`barNotes`, the floors.

**Caps:** at most 500 fixes per piece (**guess**, keeps the state row small; about 40 bytes each, so about 20 KB). Past
the cap: "Many fixes: fix it in MuseScore and import again".

**Merge across devices** (`pieceMerge.ts` `mergeStoredPiece`): `fixes` is the **union by id**. A revert is itself a
fix, so no delete is ever lost. `fixApplied` and `fixHist` are unions too. The merge stays commutative and idempotent
(property test, §10).

**Backup / restore** (`songBackup.ts`): the manifest carries `fixes`. Restore joins them by id, as it joins plans.
**Fresh start** (`freshStart.ts`) wipes progress, not scores: `fixes` survive, `fixApplied` / `fixHist` go with the
plan. **Delete a piece:** the fixes go with the row and its tombstone. **Account wipe:** as today (the state row).

### 4.3 No two layers

- `ScoreView` gains `onNote(pieceNoteIndex)` beside `onBar`, from the layout's `refs`, with `data-score-note`. The
  editor is a mode of the same component, not a second renderer.
- "Import a fixed file" (MYSONG P5) **must** call `diffBars` + `remapPlan` from this spec. It must not get its own copy.
- `Piece.notes` indexes are not stable across versions. A test greps persisted shapes (`StoredPiece`, `PlanState`,
  `RepLog`, the take stores) for any stored note index.

---

## 5. The piece coach across versions (the key rule)

A fix never changes the bar count or the bar indexes, so every bar-indexed field keeps its meaning. Only the
**changed canonical bars** `C = diffBars(prev, next)` and their played copies `C* = { k : firstCopies[k] ∈ C }` are
touched.

`remapPlan(plan, prev, next, fixIds): PlanState` (pure, in `coach.ts` beside `withFloors`). It is idempotent on
`fixIds` through `plan.fixApplied`. On every load, a fix id that is in `fixes` but not in `fixApplied` (a fix made on
another device) is remapped then. So two devices converge whatever order the sync brings things in.

### 5.1 Field by field

| `PlanState` field | After a fix |
|---|---|
| `chunks` (boundaries, ids) | **Unchanged.** Not re-cut: a re-cut would reshuffle learned work |
| `chunks[].status`, `best`, `tempo`, `cleans` | **Unchanged**, including `done`. Learned stays learned. The changed bars re-open through the spot (§5.3), not by re-opening the chunk |
| `chunks[].recent`, `fails`, `downs`, `holds` of a chunk holding a bar of `C*` | Reset to empty / 0 (their evidence was judged against the old notes) |
| `barFloor` | Recomputed for the base chunks holding `C*` (the note values may have changed) |
| `npb`, `phraseEnds` | Recomputed from `next` (a deleted note may end a slur elsewhere) |
| `sections`, `order`, `cursor`, `target`, `backward` | Unchanged |
| `trouble[b]`, `b ∈ C*` | **Deleted.** The trouble was most likely the wrong note |
| `troubleQueue` | Bars of `C*` removed |
| `loop`, `focus`, `spot` overlapping `C*` | Cleared (`null`). The fix spot replaces them |
| `burst`, `warm` | Unchanged |
| **`fixQueue`** (new): `{ lo, hi }[]` | Each run of adjacent bars in `C*`, in playing order, is pushed (merged with what is queued) |
| `log` | **Kept whole.** New takes carry `sv` (§5.6) |
| `fullRuns`, `done`, `maint` | Unchanged (§5.4) |
| `bps` (balanced plan) | For `b ∈ C` (canonical) inside an opened unit: `est[b]` = a fresh estimate at the unit's entry tempo (as `newBpsState` opens a bar). Every other bar's `est` is untouched. Bars of units not yet opened: nothing to do. `canon` unchanged |
| `rep` (repertoire cache) | Kept (sticky high-water), except the easing rule (§6.2) |
| `reads` (first contact) | Kept (they record what was read then) |
| `prior` | Unchanged |
| **`fixHist`** (new): `{ ver, at, bars: number[], saved }[]` | Appended. `saved` = the slice of the fields above for `C*` before the remap (for an exact undo, §5.5). It is cleared once a take touches those bars |
| **`fixApplied`** (new): `string[]` | The fix ids now remapped |

`flow` (`stages.ts`): when the current flow task covers `C*`, it is rebuilt from the plan, as on open. `session`: an
open session goes on. A fix cannot happen during a take.

### 5.2 Written bars

Every rule above runs on **canonical** bars first and then spreads to the played copies. That is exactly how
`firstCopies` already makes the learning material the written bars (owner 2026-12-09, the Minuet). A fix in bar 5 of
a repeated section re-opens bar 5 once, not twice.

### 5.3 The fix spot: how a changed bar re-opens

The next task served is the first `fixQueue` entry, before `troubleQueue` and before the cursor. It runs as an
ordinary `Spot` (`coach.ts`) with:
- `lo..hi` = the changed bars; the loop = one entry bar before them (`from = lo − 1` inside the block) to `hi`;
- `goal` = the working tempo of the block holding them (a done chunk: its `best`; a balanced plan: the segment's
  current tempo);
- stage `free` first: an untimed pass while it is inaccurate. Then the loop at `goal`, exit at 2–3 clean in a row, then
  join backwards (owner rules: piece spot-fix, rubato then tempo).

No new thresholds: the spot's own. When the spot exits, its entry is removed. The brief line before it (owner rule:
brief before each task change) reads: "Bar 12 changed. Play it in."

### 5.4 A finished piece (maintenance)

`done` and `maint` stay. On the next open, the fix spot runs first as a short task ("Bars 12–13 changed: play them
in"). Then maintenance goes on as scheduled. A fix never takes a piece back to "learning".

### 5.5 Undo of a version (exact restore)

If `fixHist[v].saved` is still present (no take touched `C*` since), `revert` restores that slice exactly: the spot is
removed, and trouble and est come back. Otherwise the revert is just another change: `diffBars` → `remapPlan` again.
There is no gain either way (§6).

### 5.6 Takes and evidence across versions

- Each `RepLog` gains **`sv?: number`**, the score version at take time (absent = 0).
- `changedSince(plan, sv): Set<number>` = the canonical bars in `fixHist` entries with `ver > sv`.
- **Per-bar evidence** of a take is ignored for bars changed since its `sv`: `be[b]`, `bar` (worst bar), the bps
  per-bar updates on reload or replay, `runOk`'s per-bar check, the trouble counts and the per-bar mastery picture.
  The rest of that take (minutes, XP, streak, session) stands: it was real practice.
- **Runs** (`learnedU`): a run whose span holds a bar changed since its `sv` is not **paired** with later runs. The
  credited high-water it already earned stays (sticky). Delta: at most one extra cold run (one session), and only
  when a pairing was pending.
- **No retro-credit.** A take judged against a wrong note is not re-judged after the fix, even when the learner
  "played it right". The app does not keep enough of an old take to re-judge it honestly, and adopting one's own take
  as the score is exactly the gaming path (§6.1). The next takes count, and the spot makes them cheap.

### 5.7 Level estimate, target, credit

The level estimate (`pieceDifficulty.ts`) and `barNotes` are always computed on the **current** version. The target
tempo and the import's fixed reference tempo (MYSONG §5.2) are unchanged by a fix.

---

## 6. Anti-gaming and not holding anyone back (spec-check 15–16)

### 6.1 Ways to game it, and the answer

| Attempt | Why it gains nothing |
|---|---|
| **Delete the hard notes** | The estimate is recomputed on the current version, so the credited tier falls with the difficulty. Past the easing cap (§6.2): practice credit only |
| **"Use what I played"** after every miss | The fix re-opens the bar, so the next takes must be clean against the new notes. Pitch edits rarely ease a piece, and the estimate catches a leap turned into a step. No retro-credit (§5.6). From 5 "Use what I played" fixes in one piece the line says once: "Check against your printed score" (information, no block) |
| **Fix and undo to reset bars** | A reset re-opens bars. That is more work, never credit. XP is per measured minute |
| **A fixed copy as a "new" piece** | `shape` comes from the base, so a fix changes nothing for dedupe |
| **Edit a library piece to make it easy** | The library cap is tighter (§6.2). Past it, the piece is practice-only until the owner rules on the report |
| **Edit after a credited run** | The sticky high-water stays only while the easing cap holds. Past it, the Repertoire record is voided until a new credited run (as MYSONG §5.5 marks) |

### 6.2 The easing cap (the one new constant)

`FIX_EASE_MAX = { notes: 2, share: 0.05 }` (**guess**). Net easing = deleted notes − inserted notes, over self fixes.
When net easing is more than `max(notes, share × written notes)`, the piece gives practice credit only (XP, minutes,
streak) and nothing to the level or badges. The line says: "Many notes removed: this piece counts as practice".

- **Library pieces:** the same constant, with `share` replaced by `0.01`. Library files are checked, so a real error is
  rarely more than 2 notes. The cap lifts as soon as the owner accepts the report: the release fixes the source, the
  override goes `upstream` and stops counting.
- **Teacher fixes** (`by: 'teacher'`) never count toward the cap: the teacher confirms the score.
- **Calibration:** count how often a real learner hits the cap from the first reports (§7). If more than 5 % of fixed
  imports hit it, loosen it. Do not tune it by intuition (owner rule: pass rule frozen).
- Combined with MYSONG §5.5: marked bars and easing are checked separately. Either one past its cap makes the piece
  practice-only.

### 6.3 Not holding anyone back

- A wrong-note import is the motivating case: the learner who plays right and gets marked wrong. The fix removes the
  false trouble (§5.1), re-opens only that bar, and keeps everything else. Cost ≈ 1–3 minutes.
- Pitch fixes are **uncapped**. A bad PlayScore read with wrong notes in 15 % of its bars is still fully creditable.
- A learner with no MIDI can fix everything with the buttons.

---

## 7. Library pieces: local override and "report this note"

- A fix in a library piece is saved **for that learner at once** (Q1) and synced to their account. The score menu says
  "Fixed for you · sent to check".
- **Report:** Done on a library piece queues one report through the existing "Report a problem" pipeline
  (`cloud/bugReport.ts`, `toneturn_bug_reports`, insert-only). It needs a migration that adds `'score'` to the `area`
  check, plus `BUG_AREAS`. The report carries `details = { libId, release, cb, number (as printed), hand, voice, ops:
  [kind, was, now] }`. The text is generated: "Library note fix: <title>, bar <n>". No free text is required, and an
  optional line can be added. The existing limits apply (10 a day, queue 20). No audio, no take.
- **Who reviews (Q2):** the owner reads the reports, as with every report today (launch decisions 2026-12-01). To keep
  it cheap, a script, `.claude/tools/score-reports.py` (service role, run by me), groups reports by `libId + cb`,
  counts independent reporters, and for each group compares the reported note with the edition's source (the scan in
  `sourceUrl`, or the Audiveris reading where one exists, as for the chorales). It writes one line per group:
  "bar 12 RH: file D5, 3 reports say E♭5, scan shows E♭5 → fix". The owner says yes or no in a batch, on the board's
  questions tab. Accepted fixes go into the library file in the next release. `qa` stays as it is: a confirmed note
  does not make a whole piece `checked`. `sourceEdition`'s note gains "corrected bar 12 (learner report, <date>)".
- **After the release:** the learner's override for that note becomes `upstream` (§4.1, step 3) and stops counting
  toward the cap. Their plan does not re-open the bar a second time, because the current version equals the one they
  already practise (`diffBars` = ∅).
- **A rejected report:** the override stays for that learner (their account, their practice). It counts toward the
  cap, so a learner who "fixes" correct notes into easier ones is practice-only past it.

---

## 8. Teacher uploads: versions while students are mid-learning

- The teacher fixes in the same editor on the teacher's score page. Done writes the new `fixes` and `ver + 1` to
  `toneturn_teacher_scores`. This needs a migration (columns, plus an update policy for the owning teacher on those two
  columns only; restrictive and owner-only like the P1 guards; dry-run first, owner memory).
- **Students:** the assignment row names the score id (`tscore:…`, `teacherScore.ts`). On open (and on the existing
  pull), the student's device reads `fixes, ver` for that score. When `ver` is newer, it applies the new fixes to its
  stored section (`sectionOf`, mapping the teacher's `cb` by the section's `from`), then `diffBars` + `remapPlan` on
  the section's bars. Fixes outside the section are ignored. One line on the next open: "Your teacher fixed bar 12.
  Play it in."
- **Mid-learning:** exactly §5. The student's learned bars stay. The teacher's submission metrics (`sectionProgress`)
  keep their meaning, because bars are indexes.
- **A student's own fix on a teacher score (Q3):** a local override as in §7, plus "Tell my teacher". It is a
  class-queue item of kind `score-note` (SPEC-TEACHER-VIEW class notifications; the teacher digest). When the teacher
  fixes the same note, the student's override goes `upstream`.
- **Bar count changes** (the teacher uploads a new file): not a fix. It is a new score, and today's flow (a new
  assignment) stays.

---

## 9. Spec-check §1, answered

**Measurement**
1. Evidence unit and clean: unchanged (the piece coach's). This spec only decides **which** takes are evidence for a
   changed bar (§5.6).
2. Pass rule: unchanged, in sessions (`COLD_GAP_H`). A pending pairing over a changed bar needs one more cold run.
3. Memory vs skill: n/a. No new credited item. The re-opened spot is part of the piece's existing evidence.
4. One engine: `remapPlan` changes plan state only. Credit still flows through `repStateOf` → `repPassOf` →
   `axisRankStageA`. No second scorer.
5. Ready → round → level: unchanged. A promotion run on an eligible import uses the current version.
6. Challenge keeps rising: the spot exits at the block's goal tempo, then the ladder goes on from where it was.

**Coverage**

7. Courses: **keys** and **guitar** (the piece-coach instruments, `PIECE_INSTRUMENTS`). Guitar: a pitch edit
   re-derives the string and fret (`tab.ts`) as on import. Bass, drums, voice and Ear: n/a, because they have no
   editable score (the sung staff is generated, not imported).

8. Modules:

| Module | Applies | How |
|---|---|---|
| Piece coach | Yes | §5 |
| My song (imports) | Yes | Ways in 1–3 |
| Library pieces | Yes | §7 |
| Teacher assignments | Yes | §8 |
| Daily workout pieces block, Today | Reads the plan: the fix spot is served like any task | — |
| Encore / performance runs | Use the current version | — |
| Level test, promotion rounds | Use the current version, and only eligible pieces (§6.2) | — |
| Key session, by topic, licks, games, Ear | n/a (no score) | — |

9. Inputs: MIDI (§3.2) and on-screen buttons (always). Mic: v2 candidate. Grading inputs are unchanged.

**Journeys**

10. Day 1 beginner: a library piece's note "sounds wrong". They tap the bar → Fix a note → − → Done. One line, then the
    spot. Nothing empty and no zeros.
11. Returner after 2 weeks or 3 months: fixes made on another device arrive with the plan. `fixApplied` remaps on load
    (§5). Pending spots wait in `fixQueue`.
12. Strong player: the same flow. The spot exits fast at the goal tempo.
13. Teacher view: §8. The student's own overrides show in the teacher's view as "Own fix · bar 12".
14. Offline, reload, device switch: the draft store (§2.6). Fixes are union-merged (§4.2). The remap is idempotent.

**Adversarial**

15. §6.1. 16. §6.3.

**Constants**

17.
- `FIX_EASE_MAX` (**guess**, calibrated from report data, §6.2).
- The 500-fix cap (**guess**, row size).
- The 7-day draft prompt (**guess**, UX only).
- The 80 ms chord window (the take engine's constant if one exists; else **guess**).
- 5 "Use what I played" fixes (**guess**, information only).

**Display**

18.
- Screenshots: Hebrew and English at 390 and 320 px.
- Bars to shoot: the editor on a dense bar (16 sixteenths, two voices, the half-bar mode), the warning line with
  "+2", a long Hebrew title, and the library "sent to check" state.
- Review region by region: truncation, overflow, contrast of the selection colour, RTL order of the edit row, stray
  content.

19. One screen, no vertical scroll (e2e check). Text fits its buttons (`textFit.spec.ts`). Design-kit components only.
19a. The data is long and real-like: the longest library title, bar "128b", and 3 warnings.

**Consistency**

20. No two layers: §4.3. MYSONG §5.5 "Import a fixed file" must use `diffBars` and `remapPlan`.
21. Amendments: §13.
22. Owner principles checked:
- never lose progress;
- exercise fits one screen;
- minimal app buttons;
- mature clean UI;
- compact feedback;
- readable contrast;
- text fits buttons;
- enharmonic = same note;
- piece spot-fix rules;
- rubato then tempo;
- brief before task;
- sessions not days;
- no discouraging zeros;
- everything connects;
- universal, not Hebrew-first;
- pass rule frozen (§0, §6.2);
- critical screenshot review;
- no two layers.

### 9.1 Adversarial-learner pass (spec-check §2)

The spec moves no level or tempo rule, so the sims are run on the one place it touches credit, the easing cap, with
the real functions (`repertoireArea`, `axisRankStageA`, `applyFixes`, the estimate):
- **Deleter:** a true-L3 learner on an L5 import deletes 1, 2, 5, 10 and 20 % of the notes, chosen hardest-first.
  Gate: the credited tier never rises above the untouched piece's tier at the same playing. Past the cap: no credit.
- **Adopter:** a lucky-sloppy learner (p = 0.3 / 0.5 / 0.7) presses "Use what I played" on every miss. Gate: the pass
  rate at p = 0.3 is no higher than without fixes (≤ about 0.4), because the fix re-opens the bar and the runs must
  pair after it.
- **Genuine learner, wrong import:** 3 wrong notes in 40 bars, fixed on day 3 of a 6-day learning curve. Gate: learned
  on the same day ±1 as with a correct file. Extra takes ≤ 6.
- **Returner:** a fix made on device B while device A was offline for 14 days. Gate: A's plan converges to B's
  (`fixApplied`), and no learned bar re-opens twice.

---

## 10. Tests

**Unit** (`tests/noteFix.test.ts`, `tests/noteFixRemap.test.ts`)

`applyFixes`:
- each op kind;
- all played copies of a repeated bar, voltas as their own bar, a D.C. pass, a MIDI piece with no `w`;
- the cross-repeat tie refused;
- an ornament or grace head not selectable;
- `stale` and `upstream`;
- order independence of `(at, id)`;
- revert;
- idempotence.

`barCheck`: each row of §2.4; a short bar is not a warning.

`diffBars`: equal to the MYSONG §5.5 comparison, for both a fix and a re-import.

`remapPlan`, the field table §5.1 row by row:
- a done chunk stays done;
- the trouble on a changed bar is gone;
- bps `est` is reset only for changed canonical bars of opened units;
- the `fixQueue` order;
- idempotent through `fixApplied`;
- the exact restore through `saved`.

`mergeStoredPiece` with `fixes`: a property test (commutative, idempotent, no lost revert).

`repState`:
- a run with `sv` before a change over its span does not pair;
- the sticky high-water stays;
- `runOk` ignores the changed bars' `be`.

Easing cap: references `FIX_EASE_MAX`, no literal. Library variant. A teacher fix is exempt.

Persisted-index grep (§4.3).

**Sims** (`tests/noteFixSim.test.ts`): §9.1 through the real functions.

**E2E** (`e2e/noteFix.spec.ts`): run with a real MusicXML fixture (the P3 fixtures).
- fix a pitch with the buttons, and with the MIDI stub the e2e suite already uses;
- undo and redo;
- a reload mid-draft returns to the same bar and stack;
- Done → the coach's next task is the fix spot, and the other bars keep their status;
- a library fix queues a report with `area: 'score'`;
- no vertical scroll at 390 × 700 and 320 × 568;
- he/en screenshots (§9 display).

The `textFit` and contrast sweeps include the editor.

**Server:** a migration dry-run.
- `toneturn_bug_reports` accepts `area = 'score'`.
- `toneturn_teacher_scores` update: the owning teacher can set `fixes` and `ver` only; a student or another teacher is
  refused (RLS test).

---

## 11. Effort (agent-hours)

| Phase | What | Hours |
|---|---|---|
| F1 Engine | `noteFix.ts` (`applyFixes`, `diffBars`, `barCheck`), `spell` in layout and ScoreView, persisted-index guard | 2 |
| F2 Coach | `remapPlan`, `fixQueue` → Spot, `sv` on `RepLog`, `changedSince` in the per-bar readers and `learnedU`, the easing cap in the eligibility | 2.5 |
| F3 Storage & sync | `fixes` on `StoredPiece`, merge, backup, the drafts store (myscores v2), load-time remap | 1 |
| F4 Editor UI | Editor mode of ScoreView (`onNote`, the half-bar mode), the panel, undo/redo, the warning line, ways in 1–4, MIDI entry | 3 |
| F5 Library & teacher | Report area and migration, `score-reports.py`, teacher `fixes` / `ver` migration and the student pull, the class-queue item | 2 |
| F6 Tests & review | Unit, sims, e2e, he/en screenshots and the critical review, one code-review round | 2.5 |
| **Total** | | **≈ 13** |

The order is F1 → F2 → F3 → F4, then F5 and F6. F1–F4 alone fix the motivating case (own imports), so they can ship
first.

---

## 12. Owner questions (with recommended defaults)

1. **A learner's fix to a library piece:** does it apply for them at once, or only after you confirm it? **Default:
   at once, for them only. Your confirmation fixes it for everyone.**
2. **Who checks library reports?** **Default:** you, in a batch on the board. I prepare each one beforehand: the
   report count plus a comparison with the scanned edition. A note is fixed in the next release once you say yes.
3. **A student finds a wrong note in a teacher's score.** **Default:** a fix for themselves plus an automatic "Tell my
   teacher". When the teacher fixes it, the teacher's version wins.
4. **The "Score wrong? Use what I played" shortcut after a take:** **Default: yes.** One tap, nothing applied silently,
   and the past take is never re-counted.
5. **How many deleted notes before an edited piece stops counting toward your level?** **Default: more than 2 notes or
   5 %** for your own scores, and **more than 2 notes or 1 %** for library pieces. It is a guess, to be corrected from
   real data.
6. **Entering a note with the microphone** (for guitar without MIDI): **Default: not in v1.** MIDI and buttons only;
   mic in a later version.

### סיכום לבעלים (עברית)

כלי קטן לתיקון תו שגוי בתווים, בלי עורך תווים מלא. אפשר לשנות גובה או סימן היתק, למחוק, לשנות משך, להוסיף או להסיר
קשת חיבור, ולהוסיף תו חסר. יש ביטול וחזרה, ובדיקת סכום תיבה אחרי כל שינוי. אפשר גם לנגן את התו הנכון ב-MIDI. כל
תיקון יוצר גרסה חדשה של היצירה. תיבות שכבר נלמדו נשארות נלמדות, ורק התיבה שהשתנתה נפתחת מחדש כנקודת תיקון קצרה
(בערך 1–3 דקות). ביצוע ישן לא נספר מחדש. ביצירה מהספרייה התיקון חל מיד עליך בלבד, ונשלח אליך כדיווח. אני מכין בדיקה
מול הסריקה, ואתה מאשר. אצל מורה, תיקון של המורה מגיע לתלמידים באמצע הלמידה, ורק התיבה שתוקנה נפתחת. הערכה: כ-13
שעות-סוכן.

שאלות (ברירת המחדל בסוגריים):
1. תיקון בספרייה חל מיד על הלומד? (כן, רק עליו)
2. מי בודק דיווחים? (אתה, בבת אחת, עם בדיקה שאני מכין)
3. תלמיד בתווי מורה? (תיקון לעצמו ודיווח למורה)
4. "השתמש במה שניגנתי" אחרי ביצוע? (כן, בלי ספירה לאחור)
5. כמה מחיקות לפני שהיצירה מפסיקה להיחשב לרמה? (יותר מ-2 תווים או 5 %; בספרייה 1 %)
6. מיקרופון להזנת תו? (לא בגרסה 1)

---

## 13. Amendments to other specs

- **SPEC-MYSONG-IMPORT §5.5:** "Import a fixed file" uses this spec's `diffBars` + `remapPlan` (one engine). Local
  fixes on a re-imported file are re-applied, and any that are now in the file go `upstream`. The "this bar looks
  wrong" mark stays as the fallback for what a note fix cannot repair. Its bar menu gains "Fix a note".
- **SPEC-PIECE §2 (coach):** a `fixQueue` served first as spots. `RepLog.sv`. The per-bar evidence of a take excludes
  bars changed since its version.
- **SPEC-REPERTOIRE-READING §2.5:** run pairing excludes a run whose span changed after it (§5.6). The easing cap is
  added to eligibility (§6.2).
- **SPEC-TEACHER-VIEW (class notifications):** a new class-queue kind `score-note` (§8).
- **SPECS-INDEX:** a row for this spec.

## Sources

- Code read for this spec (2026-12-10):
  - `src/engine/piece/score.ts` (Piece model: no rests, ties merged, performance order);
  - `repeats.ts` (`firstCopies`);
  - `coach.ts` (PlanState, Chunk, Spot, RepLog);
  - `bps.ts` (BpsState, `canon`, `est`);
  - `repState.ts` (runs, `runOk`, `learnedU`);
  - `layout.ts` (VALUES, the 16th grid);
  - `importFile.ts`;
  - `teacherScore.ts`;
  - `pieceMerge.ts`;
  - `storage/myScores.ts`;
  - `storage/pieceStore.ts`;
  - `cloud/pieceSync.ts`;
  - `cloud/bugReport.ts`;
  - `ui/ScoreView.tsx`;
  - migrations `toneturn_bug_reports`, `toneturn_teacher_scores`.
- [J] marks are judgement. **guess** marks are constants waiting for data.
