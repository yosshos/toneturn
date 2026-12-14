# SPEC: One shared upload flow (v1, 2026-12-14)
Doc status: canonical — v1 approved by the owner 2026-12-14 with all 5 defaults (standard has no level until played; keep "Classical piece"; a lead sheet may be both; one-time offer for old pieces with chords; kind change keeps the old item). Build blocked on owner-only score storage (SPEC-MYSONG-IMPORT) (2026-12-14)

Owner direction approved 2026-12-14 (memory `unified-upload`). Queued before the jazz repertoire build, which depends on it.
Mockup: `docs/mock-unified-upload.html`. Related: SPEC-CONTENT-REGISTRY (§2.7 runtime describers), SPEC-REPERTOIRE-READING
(§2.10 uploads, §2.11 standards), SPEC-MYSONG-IMPORT, SPEC-MY-SONG.

## 0. Summary

- **One entry, one flow, every screen.** One `Upload` control opens one flow: pick or paste, then "What is it?", then a
  short confirm, then the item opens in its own engine.
- **The user names the kind, the app suggests it.** Four kinds: classical piece, standard (lead sheet), Encore phrase, my
  song recording. A cheap pass over the file preselects one and says why ("32 chord symbols and a melody").
- **One MusicXML reader.** `readMusicXml` learns `<harmony>`; the lead-sheet reader becomes a projection of it. Chord
  symbols are never dropped silently again.
- **Each kind lands where it already lives** (no new stores): `StoredPiece` / `MyChart` / Encore phrase / `mySongs`.
- **Levels:** pieces keep today's rule (`pieceDifficulty` estimate, δ = 0.5 until a teacher confirms). A standard gets
  its level from the existing §2.11 realisation tier once measured; no new estimate rule (Q1). Phrases count toward no
  level (owner-approved registry recommendation 1, 2026-12-11); recordings neither (SPEC-REPERTOIRE-READING §2.12).
- **No two layers.** Seven picker and reader paths are deleted (§9). A guard test keeps file inputs inside `ui/upload/`.
- **No data loss.** No migration rewrites a stored record. Old uploads get their kind derived on read (§8). New fields
  are written only on new uploads and on a kind change.

Spec-check round 1 (fresh-context red team, 2026-12-14) found 8 blockers and 7 minor holes, mostly wrong claims about
the code; all are closed in this text (§19).

## 1. Today (audit at `f3e9f27e0`)

| Screen | Code | What a file becomes | Gap |
|---|---|---|---|
| My song "Add" | `ui/MySong.tsx:255`, `fileKind` in `ui/ownPieces.tsx:79-87` | audio: a My song recording; score: `StoredPiece` (origin `'import'`) | the button decides; chords dropped |
| Pieces set-up | `ui/Pieces.tsx:680-711`, `<ScoreUpload>` | `StoredPiece` (origin `'import'`) | chords dropped, no warning |
| Repertoire "Add a piece" | `ui/Repertoire.tsx:744-795` | three rows: lead sheet / device / type chords | two upload rows, two readers |
| Charts | `ui/Charts.tsx:169`, `LeadSheetImport` in `ui/ImprovRules.tsx:171-212` | `MyChart` (chords + optional melody) | counts toward no level |
| Encore | live capture only (`engine/encore/takeSource.ts` adapts recorded MIDI or mic takes); no file input | phrase | no upload at all |
| Teacher assign | `ui/TeacherLoop.tsx:223,377` | kind `piece`: teacher score via RPC (`cloud/teacher.ts`); kind `chart`: a generated ref string, no payload | own copy of the form |
| PDF guide | `ui/PdfGuide.tsx:114` | its own picker (`DEVICE_ACCEPT`) back into My song | a third picker |
| ScoreUpload "Another file" | `ui/ScoreUpload.tsx:142` | its own picker (`SCORE_ACCEPT`) | skips any kind choice |

Not an upload: `ui/SlowDown.tsx:134` (the slow-down tool plays a file and stores nothing) and the profile photo
(`ui/Profile.tsx:292`). Both stay, on the guard's allow list.

Stores today: the converted score of an import is in `myScores` and syncs with the piece list; the original bytes are
in `myScores` `originals` (`storage/myScores.ts:66`), **device only**, written at `Pieces.tsx:670`. A pending pick
survives a reload only up to 3 MB (`ui/pendingScore.ts:12`, sessionStorage). Charts are a settings array capped at 120
(`Charts.tsx:107`, `App.tsx:3252`).

Readers: `readScoreReport` (`engine/piece/importFile.ts:60-103`) sniffs the format and calls `readMusicXml`
(`engine/piece/score.ts:260`) or `parseMidi`. `readMusicXml` ignores `<harmony>`. `readLeadSheet`
(`engine/leadsheet.ts:564`) walks the same XML a second time with its own repeat and melody code
(`leadSheetFromMusicXml`, `leadsheet.ts:161-252`). Both use `parseXml` from `engine/piece/xml.ts` and `performanceOrder`.

Level: `repCtxOf` (`engine/repertoireArea.ts:68-83`) gives an upload the model estimate; `DELTA = 0.5`
(`engine/piece/repState.ts:81`); `pieceLevelNote` (`ui/RepShelf.tsx:388`) shows "≈ Level N (estimated)" with reasons.

## 2. The entry point

One component, `ui/upload/UploadButton.tsx`, a small ghost button with the Paper "upload" line icon and the label
**Upload / להעלות**. It is never a mega button (memory `minimal-app-buttons`). It takes a `from` (the screen) that only
feeds the suggestion in two stated places (§4.2 rule 5, §4.3 tie rule), gives the instrument and decides where the
user lands afterwards.

| Screen | Where | Replaces |
|---|---|---|
| Repertoire (both tabs) | header, trailing icon button with label; also the first row of the "Add a piece" sheet | the "Lead sheet" and "From your device" rows |
| Pieces (piano and guitar) | the empty state and the list header | the set-up page's own `<ScoreUpload>` entry |
| My song | under the list, where "Add" is | the `ms-add` label and its own `<input type=file>` |
| Charts | the list header, beside "New chart" | the `LeadSheetImport` section |
| Encore | the "Capture" group, a row "Upload a phrase" | new (live capture stays as it is) |
| PDF guide | its "Try another file" button | its own picker |
| Teacher, assign form | "What: Piece" and "What: Chord chart" both show the button (§11) | the direct `<ScoreUpload>` |

"Type the chords" stays where it is (Repertoire sheet, Charts "New chart"). It is writing, not uploading. Live capture
in Encore stays too: it records, it does not read a file.

The `from` also gives the instrument: the screen's course (`PieceInstrumentId`), which the piece confirm step uses for
its part choice (`pieceInstrument(inst).importPart`), as `ScoreUpload` does today. Nothing else in the app opens a file
picker except the backup restore (My song), the slow-down tool and the profile photo. The guard test (§15) enforces
this. A window drop and a PWA share target do not exist today and are not part of this spec.

## 3. The flow

Four steps, one screen each, one primary button per screen. Back from any step returns to the previous step with its
state. A reload resumes at the same step (memory `never-lose-progress`): the pending pick moves from sessionStorage to
an IndexedDB store `pending` in the `myScores` database, with the step and choices beside it. Closing the tab keeps
it too. Details: the database version goes up by one and the upgrade adds the store (`STORES`, `myScores.ts:28`); one
entry, up to the format limits (60 MB for audio); cleared on Add, on Cancel, after 24 h (checked on app open) and on
sign-out or account switch (the database is already in the `LOCAL_DBS` wipe). If the write fails (quota), the pick is
kept for this page only and the pick step says "Keep this tab open until you add it."

1. **Pick.** A drop area ("Choose a file"), the formats line, a paste box ("Or paste an iReal Pro link or chords") and,
   below, the legal line (§10). PDF and photos are accepted by the picker so they can get the guide.
2. **What is it?** Four rows. The suggested row is preselected and carries a "Suggested" tag; one line under the title
   says why. Rows this file cannot become are disabled with a reason ("No chord symbols in this file"). A legend line
   explains both marks (memory `symbol-legend`). Button: **Continue**.
3. **Confirm** (per kind, §5). Shows what was read, the level line, the few choices that kind needs. Button: **Add**.
4. **Lands.** The item opens in its engine at its first step (piece coach brief page, chart player, phrase trim,
   My song analysis). The screen the user came from shows the new item on Back.

The kind step is always shown, even when only one kind fits, so the user sees what the app thinks the file is. With one
fit it is one tap.

## 4. "What is it?": the cheap pass

### 4.1 The sniff

`engine/upload/sniff.ts`, pure, replaces `fileKind` (`ownPieces.tsx:79`), `SCORE_ACCEPT`, `DEVICE_ACCEPT` and the lead
sheet `accept` list with one `UPLOAD_ACCEPT` and one function:

```ts
type UploadKind = 'piece' | 'standard' | 'encore' | 'mysong';
type Format = 'musicxml' | 'mxl' | 'midi' | 'audio' | 'chordtext' | 'ireal' | 'pdf' | 'image' | 'backup' | 'unknown';
// chordtext = .txt .pro .cho .chopro and pasted text; ireal = irealb:// links and .html / .htm pages from iReal Pro;
// midi includes .kar
interface Sniff {
  format: Format;
  facts: { harmonies: number; pitchedNotes: number; bars: number; staves: number; parts: number; seconds?: number };
  fits: Record<UploadKind, true | NoFit>;      // NoFit = 'no-chords' | 'no-notes' | 'audio' | 'chords-only' | 'too-long' | 'format'
  suggest: UploadKind | null;                  // null only for pdf / image / backup / unknown
  why: WhyCode;                                // e.g. 'chords-and-melody', 'chords-only', 'audio', 'notes-only', 'short-phrase'
}
function sniff(name: string, type: string, bytes: Uint8Array, from?: UploadFrom): Promise<Sniff>;
```

"Cheap" means: no layout, no instrument preparation, no difficulty model. For MusicXML a single `parseXml` and a count
of `<harmony>`, pitched `<note>`, `<measure>` (first part), `<staves>`, `<score-part>`. For MIDI the header and track
note counts (`parseMidi` is already cheap). For `.mxl` the first rootfile; when the confirm step picks another
movement, that rootfile is sniffed again and the kind's fit rechecked. Score and text sniffs run in the import worker
(`importOffThread.ts`) with its timeout (`'slow'`). Audio is sniffed on the main thread from the name and type only;
its length comes from an `<audio>` element's `loadedmetadata` (no decode; workers have no audio API). Budget: ≤ 300 ms
for a 20 MB score on the test laptop (**guess**, measured in the sweep, §15).

### 4.2 The rules (first match wins)

| # | File | Suggest | Why line (en) |
|---|---|---|---|
| 1 | audio or video | my song | "A recording" |
| 2 | iReal link or page, chord text | standard | "Chord symbols, no notes" |
| 3 | MusicXML with `harmonies ≥ 1` and `pitchedNotes = 0` | standard | "Chord symbols, no notes" |
| 4 | MusicXML with `harmonies ≥ HARM_MIN` and the harmony part not dense (below) | standard | "N chord symbols and a melody" |
| 5 | MusicXML or MIDI with `bars ≤ ENCORE_MAX_BARS`, one part, and `from` is Encore | Encore phrase | "A short phrase (N bars)" |
| 6 | MusicXML (incl. dense with chords) or MIDI | classical piece | "Written notes, no chord symbols" or "Notes and some chord symbols (N)" |
| 7 | PDF, photo | none: the PDF guide (§12) | |
| 8 | `.7sense-backup` | none: a short message "This is a 7th Sense backup. Restore it in My song, Backup." with a link there | |

Constants:
- `HARM_MIN = max(4, bars / 4)` (**guess**: a lead sheet has a chord at least every 4 bars; a classical score with a
  few cue chord symbols stays a piece).
- "Dense" = the harmony part has two staves and ≥ `DENSE_NOTES` 8 pitched notes per bar on average (**guess**). A
  one-staff part is never dense. A piano
  score with chord analysis on every beat is then suggested as a piece; standard still fits and is one tap away.
- `ENCORE_MAX_BARS = 8`, the same as `SHARE_MAX_BARS` (`engine/encore/community.ts:26`), the phrase length the app
  already uses. A short file opened from any other screen is suggested as a piece; Encore phrase still fits.
- All three are calibrated in the fixture sweep (§15) before the build ends: every fixture's expected kind is set by
  hand first, then the constants are checked against it.

### 4.3 What can become what

| File \ kind | Classical piece | Standard | Encore phrase | My song |
|---|---|---|---|---|
| MusicXML, notes + chords | yes | yes | yes, a bar range ≤ 8 | no: `format` |
| MusicXML, notes only | yes | no: `no-chords` | yes, a bar range ≤ 8 | no |
| MusicXML / text, chords only | no: `chords-only` | yes | no: `no-notes` | no |
| MIDI | yes | no: `no-chords` | yes, a bar range ≤ 8 | no |
| Audio | no: `audio` | no: `audio` | no: `audio` | yes |

Audio never becomes a phrase: that needs transcription of a recording, which the app does not have (Encore's live
capture works on MIDI or a mic take as it is played, not on a file). Drums: classical piece, standard and phrase are
disabled with "Not for drums yet" (no drum notation reader exists); my song fits. This is a stated limit, not a level.

`from` is an input in two places only: rule 5 (a short file is a phrase only when opened from Encore), and this tie
rule between two kinds that both fit when `harmonies` is between 1 and `HARM_MIN` (rule 4 vs 6): Repertoire jazz tab, Charts and the teacher's "Chord chart" lean to
standard; Pieces lean to classical piece; Encore leans to phrase. The why line then says "Some chord symbols (N)".

## 5. Per kind: engine, store, area, level

| Kind | Converter | Store (unchanged) | Engine | Area it feeds | Level |
|---|---|---|---|---|---|
| Classical piece | `readScoreReport` → `ScorePick` → `landPiece` | `StoredPiece`, origin `'import'`, score in `myScores` (synced with the piece list, owner-only), original bytes in `originals` (device) | piece coach | Repertoire (+ Reading via the existing take channels) | `pieceDifficulty` estimate − δ, until a teacher confirms (§6) |
| Standard | `readMusicXml` + harmony → `leadSheetOf(read)`; text / iReal readers as today → `landChart` | `MyChart` with `melody`, `upload` (§7) in `progress.myCharts` (synced) | chart player, comping, improvise under rules, tuneLadder | Comping and Harmony as today; Repertoire class C per §2.11 | from the measured realisation (§6, Q1) |
| Encore phrase | the chosen bars of the read `Piece` → `BeatNote[]` → `makePhrase` (`engine/encore/phrase.ts:77`), the way `patternToPhrase` does (`library.ts:63-80`); no trim step (that works on an `EncoreTake`; a score has none) | the lick book (custom phrases, `enc-` ids), `source: { kind: 'upload'; sourceId; bars }` (new `PhraseSource` variant, `engine/licks.ts:132`) | Encore / phrase drills in all 12 keys | improv coverage | none |
| My song | `songName` + analysis (`engine/mySong.ts`) | `mySongs` (IndexedDB, device only) | My song player | minutes, XP, streak (SPEC-REPERTOIRE-READING §2.12) | none |

**One creation site per kind.** `engine/upload/land.ts` holds `landPiece` (today's `begin` in `Pieces.tsx:657-675`:
`planWithPrior`, `initFlow`, `putOriginal`, `requestPersist`), `landChart` (today duplicated in `Charts.tsx:106` and
`App.tsx:3251`), `landPhrase` and `landSong`. The screens call these; nothing else creates an upload item.

**Chart cap.** Charts stay capped at 120. The standard confirm counts first: if adding would pass the cap, it says
"You have 120 charts. Remove some to add more." and Add is disabled. No chart is ever evicted silently (today's
`.slice(0,120)` drops the oldest; `landChart` refuses instead).

### 5.1 Confirm screens

- **Classical piece:** the existing `ScoreUpload` body (preview in our engraving, whole or bar range, instrument, target
  tempo, part and movement pickers) becomes this confirm step, with chunk size and direction under it as today
  (`Pieces.tsx:690-705`). Its own "Another file" picker (`ScoreUpload.tsx:142`) is removed; "Another file" goes back to
  step 1. If the file also has chord symbols: one line "Also has N chord symbols. Add it as a standard as well?" with a
  small "Also add" link (two items from one source, §7; Q3).
- **Standard:** title, composer, key, meter, bars, chord count, melody notes, a 4-bar strip of chords over the melody,
  the list of simplified chords ("C7#9b13 → C7alt") behind "Why?", the level line. Several tunes in one iReal link keep
  today's pick list (`LeadSheetImport` `many`). No melody: the line "Chords only. The head can be added later."
- **Encore phrase:** its own bar-range picker (≤ 8 bars) with the chord row when the file has one, key, meter; Add
  calls `landPhrase` (`makePhrase`). An uploaded phrase cannot be shared to the community or gifted (its source may be
  someone else's music). Blocked: `source.kind === 'upload'`, and `source.kind === 'piece'` when that piece is an
  import (`isImport`). The share and gift actions are hidden, and `community.ts` validation (today it checks only
  `'shared'`, `:246`) gains the check: a code change with its test.
- **My song:** name (from the file name, `NAME_MAX` 60), length, the device-only line; Add starts the analysis.

### 5.2 One MusicXML reader (no divergence)

- `readMusicXml` (`engine/piece/score.ts:260`) reads `<harmony>` into `Piece.harmony?: { beat: number; bar: number;
  sym: string; simplified: boolean }[]`, in performance order, with the same repeat and ending expansion it already uses
  for notes. Chord spelling goes through `normalizeChord` (`leadsheet.ts:39`), which moves to `engine/chordSymbol.ts`
  so the piece side does not import the chart side.
- The two walks differ today, so the merge states each difference and its decision:

| Today, lead-sheet walk | Today, `readMusicXml` | One reader |
|---|---|---|
| chords from the first part that has `<harmony>` | notes from the chosen parts only (`usable`, `defaultParts`, ≤ 2, `prefer`) | harmony is read from the first part that has it, **even when that part is not chosen for notes**; notes as today |
| repeats via `performanceOrder` | repeats, D.S., coda, Fine via `expand` | `expand` for both (a D.S. lead sheet is now played as written; a listed improvement) |
| melody: voice 1, staff 1, untransposed | applies `<transpose>`, octave shifts; skips cue, ossia, TAB | melody in concert pitch as `readMusicXml` does; whether `<harmony>` in a transposing part is written or concert pitch is fixed first by hand-checked fixtures (a B♭ lead sheet exported from MuseScore and from Finale), then coded; cue notes skipped |
| drops a chordless pickup bar | keeps every bar | `Piece` keeps it; `leadSheetOf` drops it, as today |
| chords-only file accepted | a part with no notes is not `usable`; "no notes" thrown (`importFile.ts:100`) | a part with harmony and no notes is usable only under a new option `{ allowChordsOnly: true }`, passed by the standard path alone; `landPiece` still refuses an empty `notes` |

- `leadSheetFromMusicXml` is deleted. `leadSheetOf(read: XmlRead): LeadSheet` projects bars and chords from
  `piece.harmony` and the melody from the harmony part's top voice (ties joined).
- **Parity test:** today's output on every lead-sheet fixture is frozen first. The new output must equal it except the
  rows of the table above, each covered by its own fixture with the new expected value. Then the old walk goes, and
  `tests/leadsheet.test.ts` moves to `leadSheetOf`.
- **Size:** `harmony` adds about 40 bytes a chord. It counts toward `MAX_JSON` (2.5 MB, `ScoreUpload.tsx:95`), the piece
  sync and the teacher score RPC; 6,000 chords (1,500 bars × 4) add about 240 KB, under the cap. A classical piece
  stores it (the score view may draw it later; the coach ignores it).
- MIDI has no chord symbols; no inference from notes (that would be guessed theory, memory `only-verified-theory`).

## 6. Levels and δ

- **Classical piece:** unchanged. `repCtxOf` gives `estimateLevel(piece, target)`; shown as `round(L − DELTA)` with the
  "Why?" list (`pieceLevelNote`). A teacher's tier replaces it and is `verified` (SPEC-REPERTOIRE-READING §2.10).
  The confirm screen shows the same line the shelf shows: "≈ Level 3 (estimated)". No new rule.
- **Standard (Q1):** §2.11 defines a standard's tier as the lower of the head difficulty card (SPEC-HOLISTIC-2 §8.2) and
  the realisation's tuneLadder step tier. The head card has no code yet (`src` has none); `engine/tuneLadder.ts` does.
  **Default (no new rule):** an uploaded standard has no level until its realisation is measured on the tuneLadder;
  then it carries that step's tier, as §2.11 says. The confirm screen says "Level shows after you play it" (never a
  zero, never "no level"). **Alternative (a new rule, needs spec-check step 0 first):** estimate the head with
  `estimateLevel` on the melody as a one-hand `Piece`, minus δ. That estimator was fitted on two-hand classical
  pieces, so a head alone would read low; it would need calibration on the 8 PD standards (STANDARDS_LEGAL §2.1) and
  the churn numbers before any build.
- **Encore phrase, My song:** no level, as today. The confirm screen shows no level line at all (never a zero).
- **Pass rules are frozen.** With the Q1 default nothing here changes a pass rule, a tier rule, a threshold or `DELTA`,
  so spec-check step 0 does not apply. The Q1 alternative would trigger it.

## 7. Changing the kind afterwards

- Every new upload stores an `UploadRef { kind, format, fileName, addedAt, sourceId, suggested, by }` on its item
  (`StoredPiece.upload`, `MyChart.upload`, the phrase's `source`, the song meta). `sourceId` = a SHA-256 of the bytes.
- **The source for a kind change is the converted data, which syncs.** With harmony in `Piece` (§5.2), a stored score
  holds everything the score kinds need: a piece can become a standard (its harmony + top voice) or a phrase (a bar
  range); a standard can become a piece (its melody as a one-hand `Piece`) or a phrase. So the change works on every
  device. The original bytes (`originals`, device only, as today) are used when present, to re-read with the new
  kind's options (another part, another movement).
- **What the synced data holds:** the stored `Piece` is prepared for the instrument and cut to the chosen range
  (`pickedPiece`, `Pieces.tsx:662`, `ScoreUpload.tsx:37`). `prepare` and `sectionOf` must carry `harmony` (cut to the
  same range). So a kind change from a section gives that section only; the confirm says "Bars 1–16 of the file". The
  whole file needs the original (this device) or a new upload.
- **Standard to piece:** a one-hand `Piece` from `MyChart.melody` (`{b, d, m}`): bars and meter from the chart text and
  `meter`, `fifths` from the chart's key, tempo from `bpm`; a test row covers it.
- The item's menu gets **Change what this is / לשנות סוג**. It reopens step 2 with the current kind marked and the
  suggestion recomputed, then step 3, then creates the new item through `land.ts`.
- **The old item is kept, unchanged and visible.** The confirm offers "Keep the old one" (preselected) or "Remove the
  old one", which is today's delete for that kind with its own confirm. Practice minutes, XP and badges already
  earned stay in the totals either way (they live in the practice log, not on the item). Takes do not move to the new
  item: they measured a different skill. One line says so: "Practice on the old one stays in your totals."
- A recording can't change kind (audio fits only my song, §4.3); the menu row is not shown on songs.
- **Same file twice:** the flow checks `(sourceId, kind)`, and for phrases `(sourceId, kind, bars)`, so several phrases
  from one file are allowed. Same file, same kind: "Already in your pieces" with "Open
  it". Same file, another kind (the "Also add" case, Q3): allowed. Items from before this build have no `sourceId`,
  so a re-upload of an old file may add a second copy; the dedupe also compares title + bar count + note count for
  imports without `sourceId`, and offers "Looks like one you have: open it" (a soft match, never a block).

## 8. Migration (no data loss)

No migration rewrites a stored record (SPEC-CONTENT-REGISTRY §2.8). The kind of an old item is derived on read:

| Stored today | Derived kind | Can change kind? |
|---|---|---|
| `StoredPiece`, `isImport` | classical piece | yes (from the stored `Piece`; old scores have no `harmony`, so "standard" fits only after a re-read of the original, if this device has it) |
| `MyChart` with `melody` | standard | yes |
| `MyChart` without `melody` | stays a typed chart, not an upload | n/a |
| `mySongs` entry | my song | n/a |
| Encore phrase from capture | stays a phrase, not an upload | n/a |
| teacher score (assigned section) | stays the teacher's; the student can't change its kind | n/a |

**Lost chords recovered (Q4):** on first open after the build, for each `isImport` piece whose original is on this
device (`originals`), the sniff runs once in the worker, throttled to one file a second (**guess**; the owner practises
on this laptop). If it finds `harmonies ≥ HARM_MIN`, the piece's page shows one quiet line "This file has chord
symbols. Add it as a standard?" with "Add" and "No". Nothing changes without the tap; "No" is remembered. Pieces whose
original is not on this device get nothing (stated, not hidden: the line only appears where it can work).

## 9. What is removed (no two layers)

| Removed | Becomes |
|---|---|
| `ms-add` label and `<input type=file>` (`MySong.tsx:255-258`), `FormatsHint` there | `UploadButton from="mysong"` |
| `fileKind`, `DEVICE_ACCEPT` (`ownPieces.tsx:79-90`) | `sniff`, `UPLOAD_ACCEPT` (`engine/upload/sniff.ts`) |
| `SCORE_ACCEPT` (`importFile.ts`) and the lead sheet accept list (`ImprovRules.tsx:204`) | `UPLOAD_ACCEPT`; `ScoreUpload` and `PdfGuide` import it from the new place |
| `PdfGuide`'s own picker (`PdfGuide.tsx:114`) | its button hands back to step 1 |
| `ScoreUpload`'s "Another file" picker (`ScoreUpload.tsx:142`) | back to step 1 |
| Pieces set-up page's own entry (`Pieces.tsx:680-711`) and `begin` (`:657-675`) | the flow; `landPiece` |
| chart creation in `Charts.tsx:106` and `App.tsx:3251` | `landChart` |
| Repertoire sheet rows `leadsheet` and `device` (`Repertoire.tsx:786-789`) | one row "Upload a file" |
| `LeadSheetImport` (`ImprovRules.tsx:171-212`) and its uses (`Charts.tsx:169`, `Repertoire.tsx:774`) | the standard confirm step |
| `leadSheetFromMusicXml` (`leadsheet.ts:161-252`) | `leadSheetOf(readMusicXml(...))` |
| the teacher form's direct `<ScoreUpload>` (`TeacherLoop.tsx:377`) | the flow in teacher mode |

`ScoreUpload` stays as the classical-piece confirm body, moved to `ui/upload/`. After the build the guard (§15) holds:
`type="file"` only in `ui/upload/`, the My song backup restore (`MySong.tsx:333`), `SlowDown.tsx` and `Profile.tsx`;
`readLeadSheet` and `readScoreReport` called only from `engine/upload/`, the import worker (`importWorker.ts`,
`importOffThread.ts`), `readLeadSheet`'s own recursion and tests.

## 10. Legal and privacy

- The learner uploads **their own files**. Nothing is published or sent to other users. The pick step says so:
  "Your files stay private to your account. Recordings stay on this device."
- Scores and standards: the converted data in the learner's own account, owner-only (owner answer 2026-12-09,
  SPEC-MYSONG-IMPORT). The original bytes stay on the device (as today). Owner-only RLS on score storage is an open
  item from that spec and **blocks this build**.
- Recordings: device only, never uploaded (memory `my-song-every-course`).
- Nothing from an upload enters the library, search for others, community sharing or gifts. Uploaded phrases are
  blocked from sharing (§5.1). The app's own content rule (public domain only, US law) covers what the app ships; an
  upload is the user's private copy and is never shipped.
- **Teacher mode** says instead: "Shared only with your class. You confirm you may share it." Teacher uploads to their
  own class are the teacher's responsibility (owner 2026-12-09); the terms-of-use clause and DMCA flow stay on the
  launch list.
- No upload is fetched from or sent to a third party (no YouTube or streaming fetch, research 2026-12-13).

## 11. The teacher path

What exists today (`TeacherLoop.tsx:224`): kinds topic, lesson, drill, chart, piece, phrase, focus. `piece` uses
`ScoreUpload` and stores the score through `cloud/teacher.ts` (converted, not the original). `chart` builds a ref
string (`chartKind` / `rulesRef`, `:173`) with no tune payload. `phrase` routes to the phrase writer
(`#/teach/new/<class>`, `:358`) with the `v: 1` phrase payload (`engine/encore/assign.ts:51`).

With this spec:
- **Piece:** the form's "Upload" opens the flow in teacher mode (`from="teacher"`); kinds offered: classical piece
  (default), standard, Encore phrase; never my song (a recording is the learner's own). The piece confirm adds the bar
  range for a section, as today. Stored through the same RPC.
- **Chord chart:** gets the same "Upload" next to its chart choice. A standard is sent as a **new** ref
  `std1:<packed JSON>` of `{ v: 1, title, text, meter, bpm?, melody? }` (melody packed as `b,d,m` triples; no
  base64), validated like the phrase payload. The server caps `toneturn_class_assignments.ref` at 2000 characters
  except `phrase` (6000) (`supabase/migrations/20261125000000_toneturn_teacher_loop.sql:24`,
  `20261203000000_toneturn_phrase_assign.sql:22`). **A migration** extends the 6000 cap to refs starting `std1:`
  (dry-run `begin; … rollback;` first). `STANDARD_REF_MAX` = 6000 characters (a 32-bar head of about 200 notes packs
  to about 3,000). Over the cap: the melody is dropped with the line "Sent as chords only (the melody is too long)".
  New code: the ref parser, the assignment title and the inbox line (`TeacherLoop.tsx:97-121` knows `rules:` only).
  The student's app lands it with `landChart`.
- **Phrase:** an uploaded phrase uses the same bar-range picker and `makePhrase` as the learner path, then opens the
  existing phrase writer with that phrase (one conversion path, no second one).
- **Level:** the teacher does not set a level in the upload flow. The existing teacher confirm on the student's piece
  (`plan.rep.teacher`, SPEC-REPERTOIRE-READING §2.10) stays the one place a teacher sets a tier.
- The student never re-uploads a teacher item; the student can't change its kind.

## 12. Errors (one per format)

Every error names what was found and the next step (memory `never-bare-not-yet`). Shown in place of the kind step,
with "Choose another file" as the one button. `readScoreReport` today folds every parse failure into `'unreadable'`
(`importFile.ts:90`) and a zip that inflates too far into `'big'`; it gains the codes below. `readLeadSheet`'s raw
English messages are mapped to codes too, and it runs in the worker with the same timeout.

| Code | When | en | he |
|---|---|---|---|
| `pdf` | PDF | "A PDF is a picture of the notes. Export MusicXML from the app that made it, or scan it with an app that reads notes." + "How" (PdfGuide) | "קובץ PDF הוא תמונה של התווים. ייצאו MusicXML מהתוכנה שיצרה אותו, או סרקו באפליקציה שקוראת תווים." + "איך" |
| `image` | photo | "A photo of notes can't be read yet. See how to turn it into MusicXML." | "עדיין אי אפשר לקרוא צילום של תווים. כך הופכים אותו ל־MusicXML." |
| `xml-bad` | MusicXML that does not parse | "This MusicXML file is damaged. Export it again." | "קובץ ה־MusicXML הזה פגום. ייצאו אותו שוב." |
| `mxl-bad` | `.mxl` zip unreadable | "This compressed file can't be opened. Export uncompressed MusicXML." | "אי אפשר לפתוח את הקובץ המכווץ. ייצאו MusicXML לא מכווץ." |
| `inflate` | `.mxl` expands past `MXL_INFLATE_MAX` | "This compressed file opens to more than 60 MB. Export one movement." | "הקובץ המכווץ נפתח ליותר מ־60 MB. ייצאו פרק אחד." |
| `big` | score or text over `FILE_MAX_BYTES` (20 MB) | "The file is over 20 MB." | "הקובץ גדול מ־20 MB." |
| `json-big` | converted score over `MAX_JSON` | "This score is too large to keep. Export one part or one movement." | "התווים גדולים מדי לשמירה. ייצאו כלי אחד או פרק אחד." |
| `too-long` | over `MAX_BARS` / `MAX_NOTES` | "Over 1,500 bars. Export one movement." | "יותר מ־1,500 תיבות. ייצאו פרק אחד." |
| `no-notes` | XML or MIDI with no pitched notes and no chords | "No notes or chord symbols found." | "לא נמצאו צלילים או סימני אקורדים." |
| `midi-bad` | MIDI that does not parse | "This MIDI file can't be read. Export it again." | "אי אפשר לקרוא את קובץ ה־MIDI. ייצאו אותו שוב." |
| `audio-bad` | audio the browser can't play | "This recording's format isn't supported here. Try MP3 or M4A." | "פורמט ההקלטה לא נתמך כאן. נסו MP3 או M4A." |
| `audio-big` | over My song's `MAX_FILE_BYTES` (60 MB) or `MAX_SECONDS` (10 min) (`mySongs.ts:169-170`) | "Recordings up to 10 minutes and 60 MB." | "הקלטות עד 10 דקות ו־60 MB." |
| `audio-long` | over `ANALYSE_MAX_SEC` (240 s), within the limits | a warning, Add still works: "Only the first 4 minutes are analysed." | "רק 4 הדקות הראשונות מנותחות." |
| `text-bad` | pasted text or chord file with no chords and no iReal link | "No chord symbols found in the text." | "לא נמצאו סימני אקורדים בטקסט." |
| `backup` | `.7sense-backup` | "This is a 7th Sense backup. Restore it in My song, Backup." + link | "זה גיבוי של The 7th Sense. משחזרים אותו בשיר שלי, גיבוי." + קישור |
| `slow` | worker timeout | today's copy (`ScoreUpload` `tx.slow`) | today's copy |
| `quota` | device storage full (`PutResult` `quota`) | "This device is out of space for recordings." | "אין מקום במכשיר להקלטות." |
| `cap` | 120 charts | "You have 120 charts. Remove some to add more." | "יש לכם 120 מהלכים. מחקו כמה כדי להוסיף." |
| `offline` | account save while offline | not an error: saved on the device, synced later: "Will sync when you're online." | "יסונכרן כשתהיו מחוברים." |
| `unknown` | anything else | "This file type isn't supported. Use MusicXML, MIDI, a lead sheet or a recording." | "סוג הקובץ לא נתמך. השתמשו ב־MusicXML, ב־MIDI, בדף אקורדים או בהקלטה." |

Format names (MusicXML, MIDI, MP3, M4A, PDF, iReal Pro) and sizes (20 MB) go in their own `<bdi>` in Hebrew, one
isolate each, never a list in one isolate.

## 13. Copy (he / en)

| Key | en | he |
|---|---|---|
| button | Upload | להעלות |
| pick.title | Upload | העלאה |
| pick.drop | Choose a file | לבחור קובץ |
| pick.formats | MusicXML · MIDI · lead sheet · recording | `<bdi>MusicXML</bdi>` · `<bdi>MIDI</bdi>` · דף אקורדים · הקלטה |
| pick.paste | Or paste an iReal Pro link or chords | או להדביק קישור `<bdi>iReal Pro</bdi>` או אקורדים |
| pick.legal | Your files stay private to your account. Recordings stay on this device. | הקבצים שלכם פרטיים לחשבון שלכם. הקלטות נשארות במכשיר. |
| kind.title | What is it? | מה זה? |
| kind.piece | Classical piece | יצירה קלאסית |
| kind.piece.sub | Every note written out | כל הצלילים כתובים |
| kind.standard | Standard (lead sheet) | סטנדרט (דף אקורדים) |
| kind.standard.sub | Melody and chord symbols | מנגינה וסימני אקורדים |
| kind.encore | Encore phrase | משפט להדרן |
| kind.encore.sub | A short phrase for all 12 keys | משפט קצר לכל 12 הטונליות |
| kind.mysong | My song (recording) | השיר שלי (הקלטה) |
| kind.mysong.sub | Play along with your recording | לנגן עם ההקלטה שלכם |
| tag.suggested | Suggested | מוצע |
| legend | Suggested: what the file looks like. Greyed out: this file can't be used that way. | מוצע: מה שהקובץ נראה. באפור: אי אפשר להשתמש בקובץ כך. |
| why.chords-and-melody | {n} chord symbols and a melody | {n} סימני אקורדים ומנגינה |
| why.chords-only | Chord symbols, no notes | סימני אקורדים, בלי צלילים |
| why.notes-only | Written notes, no chord symbols | צלילים כתובים, בלי סימני אקורדים |
| why.short-phrase | A short phrase ({n} bars) | משפט קצר ({n} תיבות) |
| why.audio | A recording | הקלטה |
| nofit.no-chords | No chord symbols in this file | אין בקובץ סימני אקורדים |
| nofit.no-notes | No notes in this file | אין בקובץ צלילים |
| nofit.audio | A recording can't become a score | הקלטה לא יכולה להפוך לתווים |
| nofit.format | Only for recordings | רק להקלטות |
| continue / add | Continue / Add | המשך / להוסיף |
| level.est | ≈ Level {n} (estimated) | רמה {n} בערך (הערכה) |
| level.later | Level shows after you play it | הרמה תופיע אחרי שתנגנו |
| legal.teacher | Shared only with your class. You confirm you may share it. | משותף רק עם הכיתה שלכם. אתם מאשרים שמותר לכם לשתף. |
| keep.old | Keep the old one / Remove the old one | להשאיר את הישן / למחוק את הישן |
| nofit.drums | Not for drums yet | עדיין לא לתופים |
| change | Change what this is | לשנות סוג |
| also.standard | Also has {n} chord symbols. Add it as a standard as well? | יש בו גם {n} סימני אקורדים. להוסיף גם כסטנדרט? |

`<bdi>` rules: tune titles, composer names, format names, chord symbols and tempos (`♩ = 120`) each get their own
isolate in Hebrew. The chord strip is `dir="ltr"` as a whole (it is a score line, not a list in running text).
"רמה" for level, never "דרגה". No emoji, no exclamation marks.

## 14. Spec-check answers

**Measurement (1-6):** no new evidence unit, pass rule or scorer. Pieces use `creditOf` / `repCtxOf` as today; a
standard uses §2.11 through the same engine (Q1). Memory decay, ready/round/level, rising challenge: unchanged,
inherited from each kind's engine.

**Coverage (7-9):**
- Courses: keys and guitar (all four kinds; `PieceInstrumentId`); bass (standards in the chart player; pieces where
  `pieceInstrument` supports bass, else disabled with its reason; my song); voice (standards: the head through the
  voice chart path; my song); drums (my song only; the score kinds disabled with "Not for drums yet": no drum notation
  reader exists, a stated limit, no level shown); ear (no upload entry: Ear has no own-content type).
- Modules × area:

| Module | Piece | Standard | Phrase | My song |
|---|---|---|---|---|
| Piece coach | Repertoire | head as a piece only via "Also add" | no | no |
| Chart player / comping / improv rules | no | Comping, Harmony | no | no |
| Encore, by key / by topic | no | no | improv coverage | no |
| Daily workout, key session | via existing piece / chart blocks | via chart blocks | via phrase blocks | no |
| Level test | no (uploads never placed, registry §2.7 `levelTest: 'none'`) | no | no | no |
| My song | no | no | no | minutes, XP |

- Input: the flow takes the screen's instrument (§2) for the piece's part choice; it needs no MIDI or mic. Measurement
  after Add follows each engine (MIDI, mic, none) as today.

**Journeys (10-14):**
- Day 1: the pick step is never empty (drop area, formats, paste box). No counts shown before a file.
- Returner: uploads are in their lists as before; the "chords recovered" line shows once.
- Strong player: nothing caps the estimate; a teacher's tier lifts it.
- Teacher: §11.
- Offline / reload / device switch: the pending pick and step live in IndexedDB (§3); account saves queue; a kind
  change works from synced data (§7); recordings never leave the device, so another device shows them as on the other
  device (existing).

**Adversarial (15-16):**
- Gaming: uploading easy pieces gives the δ-discounted estimate only; Repertoire credit still needs measured clean
  takes (§2.5). A file with no chords can't become a standard (§4.3). Same file twice, same kind: blocked with "Open
  it" (§7). Kind-hopping to farm: takes never move between items, minutes count once (they are logged per session,
  not per item). Uploading copyrighted phrases to share: uploaded phrases can't be shared (§5.1).
- Wrongly held back: a lead sheet with few chord symbols suggested as a piece: standard still fits, one tap. A dense
  classical score suggested as a piece when the learner wants the chords: same. With the Q1 default a standard shows
  no estimate, but its Comping and Harmony credit flows from the first chart take as today.

**Constants (17):** `HARM_MIN`, `DENSE_NOTES` (guesses, calibrated on the hand-labelled fixture sweep),
`ENCORE_MAX_BARS = SHARE_MAX_BARS` (reason: the app's phrase length), `STANDARD_REF_MAX` (guess, from a measured
head size), pending expiry 24 h and the recovered-chords throttle (guesses, low stakes), sniff 300 ms (guess,
measured in the sweep). Others are existing constants (`DELTA`, `FILE_MAX_BYTES`, `MAX_JSON`, `MXL_INFLATE_MAX`,
`MAX_FILE_BYTES`, `MAX_SECONDS`, `ANALYSE_MAX_SEC`, the 120 chart cap).

**Display (18-19a):** the mockup gives he and en at 390 and 1280 (§15). Build screenshots: every step, he and en, 390
and 320 for the kind step (four rows plus legend must fit without scroll), 1280 for the sheet. Long data: a 60-char
title, "Rhapsody on a Theme of Paganini, Variation 18" style composer lines, 1,500 bars.

**Consistency (20-22):** §9 (removed), §16 (amendments). Owner rules checked: one engine per concern, no two layers,
content registry, legal (own files, private), never lose progress, minimal buttons, mature UI, symbol legend, text
fits, no discouraging zeros, never a bare not-yet, only verified theory (no chord inference from MIDI), rubato first
(a new piece still starts untimed in its engine).

## 15. Test plan

Run only the related files, in UTC and local time (CLAUDE.md).

**Unit (`tests/`):**
- `uploadSniff.test.ts`: every row of §4.2 and every cell of §4.3; `from` tiebreak only between fitting kinds; never
  throws (garbage bytes, empty file, truncated zip).
- `harmonyRead.test.ts`: `readMusicXml` harmony with repeats, endings, kind/degree alterations, `<bass>`, a chord in mid
  bar, a pickup bar.
- `leadSheetParity.test.ts`: `leadSheetOf(readMusicXml(x))` equals the frozen output of today's
  `leadSheetFromMusicXml` for every lead-sheet fixture (title, text, meter, bpm, melody, simplified). Written and frozen
  before the old walk is deleted.
- `uploadKind.test.ts`: per kind, the converter output lands in the right store shape (`StoredPiece` with `origin` and
  `upload`, `MyChart` with `src` and melody, phrase with `enc-` id and ≤ 8 bars, song meta).
- `uploadMigrate.test.ts`: §8 derivations on rows written by an older build (`_setStoredRows`); no row rewritten;
  the recovered-chords line only for kept sources with `harmonies ≥ HARM_MIN`.
- `changeKind.test.ts`: the old item kept by default, removed only on the explicit choice; minutes kept; takes not
  moved; the new item built from the synced data with no `originals` present; dedupe by `(sourceId, kind)`.
- `uploadPending.test.ts`: a 10 MB pick survives a simulated reload at each step; expiry after 24 h.
- `uploadErrors.test.ts`: each §12 code from its fixture, with he and en copy present.
- `uploadLevel.test.ts`: the confirm line equals `pieceLevelNote` for pieces; phrase and song show none.

**Sweep (`tests/uploadFixtures.test.ts`):** every file in `tests/fixtures/upload/` (≥ 1 per format and error: lead
sheet with melody, chords-only XML, notes-only classical, 4-bar phrase XML and MIDI, two-part piano with cue chords,
mxl multi-movement, damaged XML, zip bomb, PDF, JPEG, MP3, WAV, iReal link, ChordPro, empty file) with its expected
`suggest`, `fits` and error code in a sidecar `expect.json`. Also asserts the sniff budget softly. Fixture scores are
public domain or written by the test (CLAUDE.md content rule).

**Guards:** `uploadOneEntry.test.ts`: no `type="file"` outside `ui/upload/`, the My song backup restore, `SlowDown.tsx`
and `Profile.tsx`; no call to `readLeadSheet` / `readScoreReport` outside `engine/upload/`, the import worker files,
`readLeadSheet`'s own recursion and tests; no `.slice(0, 120)` on `myCharts` outside `landChart`; uploaded phrases
fail community validation. Joins the principle sweeps (memory
`principle-sweep-tests`). The legend sweep covers the kind step.

**e2e (`e2e/upload.spec.ts`):** from each entry screen (§2) the same flow opens; a lead sheet file → standard
suggested → confirm shows chords → lands in the chart player with melody; a notes-only file → piece → piece coach
brief; a PDF → guide; a damaged file → error → "Choose another file"; reload on the kind step resumes; he and en at 390
and 1280; `textFit.spec.ts` stays at 0.

## 16. Amendments

- SPEC-CONTENT-REGISTRY §2.7: the describers read the kind from `upload.kind`; add `describeOwnChart` for standards if
  the build finds it missing.
- SPEC-REPERTOIRE-READING §2.10: "self upload" means through this flow; §2.11 tier for an uploaded standard per Q1.
- SPEC-MYSONG-IMPORT: its "one import button" (P2) is superseded by this flow; the storage and hardening items stay.
- SPEC-PHRASE-STUDIO: phrases may come from an uploaded score (≤ 8 bars).
- SPECS-INDEX: add this spec.

## 17. Build order (each step leaves no old layer)

1. `sniff` + hand-labelled fixtures + sweep. 2. Harmony in `readMusicXml`, frozen parity test, delete the old walk.
3. `engine/upload/land.ts` (one creation site per kind; `landPiece` takes `profile`, chunk size and direction as
arguments, never React state) and the IndexedDB pending store. Add the `upload` `PhraseSource` variant and update every
exhaustive switch over it (share, rights line, source label, gifts). 4. `ui/upload/` flow with the
four confirm steps and the error codes. 5. Swap every entry (§2) and delete its §9 rows in the same commit per screen.
6. Change kind. 7. Recovered-chords line. 8. Teacher mode (piece, the `std1:` ref with its migration, phrase). 9. Guards and e2e.
Blocked by: owner-only RLS on score storage (SPEC-MYSONG-IMPORT).

## 18. Open questions for the owner

1. **Q1 Standard level.** An uploaded standard: no level until you play it (then the existing realisation tier), or an
   estimate from its melody right away ("≈ Level 2 (estimated)", like pieces)? The estimate is a new rule and needs
   calibration first. Default: no level until played.
2. **Q2 Kind names.** "Classical piece" also covers a written-out pop or film arrangement. Keep "Classical piece /
   יצירה קלאסית", or "Written piece / יצירה כתובה"? Default: keep yours.
3. **Q3 One file, two items.** A lead sheet with a full melody can be added as a standard and also as a piece (to learn
   the head note for note). Offer the "Also add" link, or one kind per file? Default: offer it.
4. **Q4 Recovered chords.** Old pieces whose file (still on this device) has chord symbols: show a one-time line "Add
   it as a standard?", or stay silent? Default: show it once.
5. **Q5 After a kind change.** Keep the old item by default (you can remove it), or remove it by default? Default: keep.

## 19. Spec-check log

- **Round 1** (fresh-context red team, 2026-12-14): 8 blockers, 7 minor. Closed: originals are device only, so a kind
  change works from synced data (§7); no archive store, the old item is kept (§7); pending pick moved to IndexedDB
  (§3); audio sniffed on the main thread (§4.1); audio never becomes a phrase, new `PhraseSource` `upload` (§4.3, §5);
  missing pickers (`PdfGuide`, `ScoreUpload`'s own, `SlowDown` allowed) and guard allow list (§1, §9, §15); share
  target and window drop dropped (§2); the two XML walks' differences stated with a decision each, parity test with
  listed exceptions, size cost (§5.2); teacher section rewritten to the real form and a new chart payload (§11); error
  codes split and My song limits kept (§12); one creation site per kind and the chart cap without eviction (§5);
  dedupe per kind (§7); suggestion rules for dense scores, short files and chord-text formats (§4.2); backup routing
  (§4.2, §12); level citations fixed and the standard default made a no-new-rule option (§0, §6); uploaded phrases
  can't be shared, teacher privacy line (§5.1, §10); drums answered (§4.3, §14).
- **Round 2** (same reviewer, 2026-12-14): 2 blockers, 6 minor. Closed: the teacher standard ref now fits a server cap
  raised by a stated migration (§11); score bars become a phrase through `makePhrase`, not `lickToPhrase` and the trim
  step (§5, §5.1, §11); the pending store's schema bump, quota and sign-out wipe (§3); the synced `Piece` is prepared
  and cut, so `harmony` travels through `prepare` / `sectionOf` and a section changes kind as a section (§7);
  standard-to-piece derivation (§7); phrase dedupe by bars (§7); `<harmony>` pitch fixed by fixtures first, chords-only
  behind an option (§5.2); `from` stated as an input in two places (§2, §4.2, §4.3); the sharing block covers phrases
  cut from imports (§5.1); `landPiece` arguments and `PhraseSource` switches in the build order (§17). Spec-check
  allows 2 rounds; no third review was run.
