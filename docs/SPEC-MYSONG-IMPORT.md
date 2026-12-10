# SPEC — My song: import your own score (v1, 2026-12-09)
Doc status: canonical — owner answered Q1–Q4 (the Owner answers section below overrides the v1 device-only stance); P1, P2, P6 built (2026-12-10)

## Owner answers 2026-12-09 (override v1's stance)

These answers **override** the "device only" stance that v1 of this spec (below, kept as written) was built on. Where a
later section says "device only", "never leaves the device" or "the server refuses it", read it through these answers.

1. **An imported score belongs in the user's own account.** It is private and owner-only, and available on every device
   of that account, like a Dropbox or forScore locker. It is never visible to anyone else. The server sync of own scores
   (`cloud/pieceSync.ts`) **stays**. What P1 must prove instead: only the owner can select, insert, update or delete
   their rows (RLS), and no teacher or class path reads another user's score payload unless an explicit share already
   exists. (Q1's HMAC key scheme and the "score never sent" source guard are therefore **dropped**; progress and score
   sync together under the account, owner-only.)
2. **Teacher uploads to their own class:** no per-upload checkbox. The Terms clause and the DMCA flow are a **launch-list
   item**, not code now. (Replaces Q2's default.)
3. **PDF:** a guide page instead of in-app OMR, as Q3's default (built in a later phase, not P1).
4. **"My pieces" and "My song" merge** into one "My song", as Q4's default (a later phase, not P1).

**P1 as rebuilt under these answers (2026-12-10):** RLS audit and owner-only guards on the score storage, the
`TAKE_DETAIL_ALL_USERS` risk closed, wipe / fresh start / account deletion covering `toneturn-pieces` and the server
rows, a delete action (device and server, with tombstones), the pull-loss fix, and MusicXML crash-safety. See §11.

**P2 as built (2026-12-10):** My song (`ui/MySong.tsx`, keys and guitar) lists the learner's scores above the
recordings, with one "Add from your device" button that sniffs the file (`ownPieces.tsx` `fileKind`): a score opens the
import page (the picked file is kept in sessionStorage, so a reload keeps it), audio stays in My song, a PDF or photo gets
a one-line export hint (the guide page is P6). The Pieces screen keeps the library and the continue rows and points to My
song; Repertoire's "Score" and "My recording" rows are one "From your device" row; Mine's Scores and Recordings filters
are one "My song" filter (`#/pieces`, `#/mysong`, `/mine/scores` and `/mine/recordings` land there). An import's score is
its own record in `toneturn-myscores` (`storage/myScores.ts`, stores `scores` and `originals`); a pre-P2 upload moves
there on the first load, its score written before the list drops it. Delete also removes the score, the original and
the local title entries (`pieceTitles`, `sessionSubjects`). "Back up" / "Restore" (`storage/songBackup.ts`, a stored zip:
manifest, scores, originals, recordings) joins plans and never deletes; a deleted piece stays deleted.
`navigator.storage.persist()` is asked on every import; a refusal shows the notice once. Caps and the legal line as
"Your own copies, private to you. Recordings stay on this device."

## סיכום לבעלים (עברית)

**עדכון 2026-12-09 (התשובות שלך גוברות על הסיכום שלמטה):** התווים המיובאים נשמרים בחשבון שלך, פרטיים, רק לך, בכל
המכשירים שלך (כמו כספת אישית). אף אחד אחר לא רואה אותם. העלאה של מורה לכיתה שלו בלי תיבת סימון; סעיף תנאי שימוש
ותהליך DMCA ברשימת ההשקה. PDF: דף הסבר. "היצירות שלי" ו"השיר שלי" מתאחדים. הסיכום שלמטה נשאר כפי שנכתב.

**ההחלטה שלך (2026-12-09):** האפליקציה לא מחזיקה ולא מגישה מוזיקה מוגנת. כל לומד יכול לתרגל כל יצירה שיש לו, על ידי
ייבוא עותק משלו אל "השיר שלי". העותק נשאר במכשיר בלבד: לא עולה לשרת, לא מסתנכרן ולא משותף. כל כלי מאמן היצירות עובדים עליו.

**מה גיליתי בקוד (חשוב):**
1. ייבוא תווים כבר קיים ("היצירות שלי", MusicXML ו־MIDI), אבל **התווים עצמם עולים היום לשרת** (סנכרון היצירות,
   `cloud/pieceSync.ts`). זה סותר את ההחלטה. התיקון הראשון: התווים לא יוצאים מהמכשיר לעולם, והשרת מסרב לקבל אותם.
2. ייבוא דף אקורדים מ־MusicXML שומר את **המנגינה** בהגדרות, וההגדרות מסתנכרנות. גם זה ייסגר: האקורדים (לא מוגנים) ממשיכים
   להסתנכרן, המנגינה נשארת במכשיר.
3. פרטי ניסיונות הנגינה (התווים שנכתבו ושנוגנו) עולים היום רק מחשבונות הכיול שלך, אבל דגל אחד מרחיב את זה לכולם. ליצירה מיובאת יישלחו רק מספרים (דיוק, קצב, תיבות), אף פעם לא תווים.
4. "מחיקת המכשיר" לא מוחקת את מאגר היצירות בדפדפנים שלא מונים את המאגרים. יתוקן.
5. ה־MusicXML של הספרייה נוצר בממיר שלנו, כך שהקורא לא נבדק מול קבצים אמיתיים מ־MuseScore, Finale, Sibelius ו־Dorico
   (כמה חלקים, שורת טאבים, D.S. al Coda, כלים מטרנספזים). צריך שלב חיזוק.

**ההמלצה לכל פורמט:**
- **MusicXML / MXL:** כן, מדויק. זה הפורמט הראשי.
- **MIDI:** כן, עם הסבר מה הולך לאיבוד (סימני דינמיקה, ליגטורות, אצבוע, חזרות, איות דיאזים/במולים). MIDI שנוגן בזמן אמת
  (לא נכתב בתוכנה) יידחה עם הסבר.
- **PDF / צילום:** **אין סורק בתוך האפליקציה כרגע.** אין ספרייה שרצה בדפדפן ועובדת טוב על תווי פסנתר. גם סורק מסחרי
  טוב טועה בכמה תווים בכל עמוד, ומאמן שמסמן נגינה נכונה כשגויה גרוע מכלום. שרת סריקה משלנו פירושו העלאת העותק, וזה
  סותר את "רק במכשיר". במקום זה: הסבר קצר איך להפוך PDF ל־MusicXML באפליקציה שהלומד בוחר (למשל MuseScore,
  PlayScore 2, Soundslice, או Audiveris שרץ על המחשב שלו), ואז לייבא.

**מה זה מזין:** XP, דקות, רצף, יעד יומי, רשומת התרגול, וגם רמת הרפרטואר בהנחה של חצי רמה (כמו שאישרת ב־Q5 של
REPERTOIRE-READING). **לא מזין:** קריאה מהדף (אין דרך לדעת שהיצירה באמת חדשה ללומד), קצב הלמידה האישי, והשביל.
התגים "בעל פה" ו"יצירה מתקדמת" נספרים רק ליצירה אמיתית (16 תיבות ו־100 תווים לפחות, או 200 תווים), והשרת רואה רק "יצירה שלי",
בלי שם.

**הערכת עבודה:** כ־13 שעות סוכן בשישה שלבים. השלב הראשון (חסימת ההעלאה) קטן ודחוף, ואפשר לבנות אותו מיד.

**שאלות פתוחות אליך (4), עם ברירת מחדל:** ראו §12.

---

Evidence grades, as in SPEC-REPERTOIRE-READING: **[V]** checked this session (code read, or a source opened);
**[M]** from memory, not checked this session; **[J]** my design judgement, tunable.

## 0. Resolution gate (spec-check step 0)

`python -I .claude/tools/churn.py 7` was run on 2026-12-09. Verdict: "diminishing returns likely" on the pass-rule
constants (RECORD_MIN, RECORD_SHARE).

**This spec changes no pass rule, clean rule or tempo rule.** It reuses the pass rule, `creditOf` / `axisRankStageA` /
`promote()`, the self-upload discount δ = 0.5 (`repState.ts` DELTA, SPEC-REPERTOIRE-READING §2.10, owner Q5 "Yes")
and `derivedTarget` (`libraryTarget.ts`).

It does add **eligibility gates** on own pieces for the Repertoire level and the piece badges (§6.3). Today
`repertoireArea.ts` credits every own piece that has a level, so these gates do change who gets level credit. The three
numbers:

| | |
|---|---|
| Learner-facing delta | No change for a learner who plays real pieces of normal length: 0 days, 0 takes. Credit is lost only for imports under the size minimum, duplicates, pieces with more than 10 % learner-marked bars, and a tier filled only by unconfirmed imports (§6.3). There are no active users (memory: no-active-users). The owner's existing own uploads are re-evaluated once, and D7's high-water mark keeps any level already shown |
| Cost | ≈ 13 agent-hours (§11); about 15 test files new or touched |
| Safety net | The promotion round (a cold performance run) still guards the Repertoire level. The gates are anti-farming filters, not precision thresholds |

The gates are freshly built, not re-opened rules, so the churn verdict doesn't apply to them. They carry **guess**
flags. One adversarial sim through the real `repertoireArea` functions is required in P5 (§10 item 15).

## 1. What exists today [V]

| Piece | Where | State |
|---|---|---|
| Score import (MusicXML, MXL, MIDI) | `engine/piece/importFile.ts` `readScoreFile`, `ui/ScoreUpload.tsx` (shared with the teacher form) | Built. PDF refused with a line pointing to MusicXML export |
| Own pieces | `ui/Pieces.tsx` (My pieces: "+ Add a piece"), stored in IndexedDB `toneturn-pieces` (`storage/pieceStore.ts`) | Built. A piece with no `libId` is an own upload |
| **Own scores on the server** | `cloud/pieceSync.ts` `pushPieces`: `score: a.scored[key] ? null : sp.piece`, sent once per piece to `toneturn_piece_state` | ~~Conflicts with the owner decision.~~ **2026-12-09 owner answer 1: kept**, as the user's private, owner-only locker. P1 proves owner-only RLS |
| "My song" | `ui/MySong.tsx`, `storage/mySongs.ts` (IndexedDB `toneturn-mysongs`) | **Own audio recordings only**, never uploaded (SPEC-MY-SONG) |
| Lead-sheet import | `engine/leadsheet.ts` `readLeadSheet`, via Repertoire's "Add a piece" sheet | Chords go to `Settings.myCharts`, which **is synced** (`portableSettings`). A MusicXML lead sheet's **melody** goes there too (`App.tsx` `addLeadSheets`: `melody: l.melody…`). **Conflicts** for a protected tune |
| Device wipe | `cloud/account.ts` `wipeThisDevice` | `LOCAL_DBS` lacks `toneturn-pieces`. It is found only where `indexedDB.databases()` exists. **A hole** |
| Take-detail uploads | `engine/takeDetail.ts` (`pieceDetailOf`, `waitDetailOf`) → `storage/takeTraces.ts` `queueDetail` → `cloud/calibUpload.ts` | A piece take's detail carries written and played pitches (`wp`, `ex`, per-note data; `wk` in wait mode). Today only calibration accounts send it, but `TAKE_DETAIL_ALL_USERS = false` is one flag away from every signed-in player. Uploaded details would rebuild an own score on the server |
| Piece-store shape | `storage/pieceStore.ts`, `storage/kv.ts` | Every piece, score included, sits in **one key** (`'all'`), rewritten on every save, which is after every take. `savePieces` **never removes** a piece ("there is no delete") |
| Pull of a piece with no local score | `pieceSync.ts` (~l.99) | Skipped, while the cursor moves on, so the row is never fetched again |
| Teacher scores | `toneturn_teacher_scores` (migration 20270112000000), sent to the class | The app serves a teacher's upload to students. Owner question Q2 |
| Library MusicXML | `scripts/mutopia/build.py` → `toxml.py` → `src/content/library/*.musicxml`, read by the same `parseMusicXml` | The parser has met **one exporter's dialect** (ours). Real notation-app files are untested (§3.1) |

## 2. The one home: "My song" holds recordings **and** scores

**Decision [J]:** "My song" becomes the single place for the learner's own material. A song entry is a recording, a
score, or both (the same tune as audio and as notation). Rules:

- **One import button**, "Add from your device". The file is sniffed: audio goes to the existing recording flow, and
  MusicXML, MXL or MIDI go to the score flow (§3). A chords-only file goes to My charts (§3.6), and PDF or an image gets
  the scan guidance (§3.4).
- **A score entry opens the piece coach** (`PiecePractice`, unchanged). Chunks, the tempo ladder, the musical floor
  (`barFloor`), the free-pass start, spot-fix, the cursor, wait mode, memory and the reading stages all apply as for a
  library piece. Every piece-coach feature works on `StoredPiece`, which stays the coach's record.
- **No two layers** (spec-check 20). The following are retired:
  - My pieces' "+ Add a piece" and the `openId === 'new'` fresh-setup path (`Pieces.tsx` ~l.429–491) become a link to
    My song's import;
  - Repertoire's "Add a piece → Score" row (`Repertoire.tsx` ~l.700) gets the same link;
  - `ScoreUpload.tsx` stays the shared component (the teacher form uses it) but loses its server-size comment and
    `MAX_JSON`'s server reason (§4.2).
  
  My pieces keeps the library and the continue rows. Own scores also appear there, as they do today, because they are
  the same `StoredPiece` records.
- **Legal line, one line, on the import page and the list** (owner wording): EN "Your own copy, kept on this device."
  HE "העותק שלך, נשמר במכשיר הזה." No legal essay. The import page adds one small hint under the button: "MusicXML,
  MXL or MIDI. PDF? See how." (§3.4).

## 3. Formats, in priority order

### 3.1 MusicXML / MXL — exact (primary)

The current reader handles: partwise scores, two staves, voices, ties, grace notes, repeats and voltas
(`performanceOrder`), octave lines, pedal, dynamics, hairpins, slurs, fingering and `<sound tempo>`.

**Hardening needed for real exports** (all [V] by reading `score.ts`, except the exporter behaviour, which is [M]):

| Gap | Today | Fix |
|---|---|---|
| **More than one part** (voice + piano, a band score) | The first two parts become R / L. A vocal score (voice, then piano on 2 staves) maps voice → R and the whole piano → L | A **part picker** on the import page: list `<part-name>`. Default for keys: the part with 2 staves, else one named piano or keyboard. Default for guitar: a guitar part. 1 or 2 parts may be chosen; two parts with one staff each = R and L. The rest is dropped (it never sounds or grades) |
| **TAB staff** (guitar: standard staff + TAB, or a separate linked TAB part) | A TAB staff's notes carry `<pitch>` [M], so they become duplicates as hand L | Skip a staff whose `<clef><sign>` is `TAB`, and skip a part whose only clef is TAB, when ≥ 90 % of its onsets match a notation staff's onsets by time and pitch class (octave ignored: guitar notation is written an octave up) [J]. If the file has **only** TAB, read the pitches from that staff as the melody. The app's own tab view (`tab.ts`) draws the tab anyway |
| **Cue notes** (`<cue/>`), small ossia | Read as real notes | Skip `<cue/>` notes, and notes in a staff whose `<staff-details><staff-type>` is `cue` or `ossia` |
| **D.C. / D.S. / Coda / Fine** (common in songs) | Not read. The piece is played once, as written | Read `<sound dacapo / dalsegno / segno / coda / tocoda / fine>` and extend `performanceOrder`. Repeats inside a D.S. return are not taken again (the common convention [M]). `repeats.ts` labels the jump ("then D.S. to bar 5") |
| **`<metronome>` without `<sound tempo>`** | Ignored | Read `<beat-unit>` + `<beat-unit-dot>` + `<per-minute>` and convert to quarters (♩. = 60 in 6/8 → ♩90). `<sound tempo>` is already in quarters by the MusicXML definition [M] |
| **Transposing instruments** (`<transpose>`: B♭ clarinet, alto sax, guitar written an octave up) | Written pitch is read as sounding | Apply `<chromatic>` + `<octave-change>` to sounding pitch. Guitar keeps the instrument's own notation offset (`soundingShift` logic) |
| **Percussion / unpitched** | Notes without `<pitch>` are skipped (already true) | Drop a part with no pitched notes from the picker |
| **`score-timewise`** (rare) | "Not a MusicXML score" | Keep refusing, with a clearer line: "Export as MusicXML (partwise), the default in every notation app." [J] |
| **MXL with several rootfiles** (movements) | First file only (`unzipMxl`; re-check before building) | Read `META-INF/container.xml`. With several rootfiles, list them, and each one picked becomes its own song entry. A rootfile path is resolved only **inside** the archive's directory list, so `../` and absolute paths are refused |
| **Zip bomb / huge file** | Unbounded inflate | Caps (§4.2) |
| **Entities** | `xml.ts` decodes only the 5 built-ins and numeric references, with no DTD expansion | Safe as is (no billion-laughs). Add a test |

**Test corpus.** Real exports of public-domain pieces from MuseScore 4, Finale, Sibelius, Dorico and flat.io, plus a
TAB score and a vocal score. These are produced from PD sources, so they can live in `tests/fixtures/import/`. The W3C
MusicXML example files could be added if their licence allows (**to check** before committing them).

### 3.2 MIDI — needs inference (second)

What the current `parseMidi` does: it reads the first tempo and the first time signature only, quantises to 1/48 of a
beat, hard-codes `fifths: 0`, and splits hands by track (track 0 = R, **every other track = L**). With a single track it
splits at middle C. It drops channel 10 and ignores velocity, pedal and key signature.

**Fixes:**

| Need | Rule |
|---|---|
| **Performed vs written** | MIDI exported from a notation app sits on a grid. A played take does not. Measure each onset's distance to the nearest 1/16 or 1/8-triplet position, in beats from the file's own ticks. If the median is over 0.04 beat, or over 15 % of onsets are more than 0.08 beat off [J, **guess**], the file is "performed". Swing is fine: notation apps write swing on the grid and swing only in playback [M]. **Until the corpus (§3.1) has calibrated these thresholds, a "performed" file gets a warning and is imported anyway.** After calibration, refuse: "This MIDI was played, not written. Export it from a notation app, or import the MusicXML." Beat tracking a performance is out of scope |
| **Quantisation** | Per bar, snap to the 1/16 grid or the triplet-1/8 grid, whichever has the smaller total error. Durations snap to the same grid, with a minimum of one grid step |
| **Meter** | Read every `0x58` event as a bar boundary with a signature change. A first bar shorter than the signature (an exporter writes a pickup as a 1/8 bar before 6/8) becomes a pickup (`beats` = its length) |
| **Key** | Read `0x59` (sharps / flats, minor). If missing, infer it with Krumhansl-Schmuckler on pitch-class durations [M; standard method]. Spell accidentals from the key (`fifths`) |
| **Hands** | Only tracks with notes count (today, a conductor track is already skipped). Track names are read today for track 0 only (the title), so reading every track's `0x03` name is new. Track names matching `/right\|rh\|treble\|r\.h/i` and `/left\|lh\|bass\|l\.h/i` win. Otherwise, with 2 tracks: 0 = R, 1 = L. With **3 or more tracks**: the part picker (§3.1), with tracks listed by name and note range. With one track: a moving split point [J], replacing the fixed middle C. Each onset's notes split at the largest pitch gap, keeping each hand within a 10th of its previous position. The first onset and any onset after a rest of a bar or more start from middle C. A single note goes to the hand whose last position is nearer |
| **Pedal** | CC64 ≥ 64 down, < 64 up → `pedal` spans |
| **Tempo** | The first `0x51`. A file whose only tempo is exactly ♩120 (the MIDI default many exporters write) is treated as **unmarked**, like the LilyPond ♩60 rule in `libraryTarget.ts` [J] |
| **Title** | Track 0 name, else the file name (already true) |

**What is lost with MIDI (shown as one line on the import page: "From MIDI: no dynamics, slurs or fingering"):**
- written dynamics, hairpins, slurs and articulation. The music layer of the judge has nothing to mark, so it says
  "not measured";
- fingering;
- repeats and voltas: MIDI is already played out, so repeated bars are practised as written-out bars;
- phrase ends: spot-fix falls back to 4-bar joins;
- enharmonic spelling, which is inferred;
- ties (a long note is drawn as tied values by the engraver);
- grace notes become very short notes. Under 1/16 at the file tempo they are folded into ornaments [J].

### 3.3 PDF and photos (OMR) — not in the app (recommendation)

| Option | Device only? | Piano accuracy | Verdict |
|---|---|---|---|
| **On-device OMR in the browser** | Yes | The candidates are research or early-stage: **oemer** ships ONNX models (an ONNX Runtime Web port is plausible, but its post-processing is Python and would need porting) and targets single-page and phone photos [V: PyPI page]. **MusicDocs** (ISMIR 2025 late-breaking demo) runs models client-side through ONNX and is described as ongoing [V]. End-to-end pianoform models exist in research (GrandStaff / "Practical End-to-End OMR for Pianoform Music") [V: paper exists]. None is a maintained library with a piano accuracy we can rely on. Model downloads of tens of MB [M] and phone inference times are unknown | **Not now.** Revisit with the gate in §3.5 |
| **Server-side OMR (Audiveris) on our server** | **No.** The user's copy is uploaded to infrastructure we run. Deleting it afterwards does not change that the app received and processed the copy | Audiveris finds noteheads, stems and beams with recall over 75 % on a mixed polyphonic and pianoform set [V: arXiv 2312.12908]. A 2023 paper says SmartScore's raw accuracy is "significantly better" than its own system [V]. Piano scores need manual correction [M] | **Rejected:** it conflicts with "device only" and makes us an operator handling copies |
| **Server "the user controls"** (self-hosted Audiveris) | Yes, but it isn't a product feature: no learner runs a server | Same as above | n/a for users. It **is** viable as "Audiveris on your own computer" (a desktop app, free, AGPL [M]), which goes in the guidance |
| **Guidance: export MusicXML from a scanner or notation app the learner chooses** | Yes for us. Whatever the learner's chosen tool does is between them and that tool | Best available. Commercial scanners (PlayScore 2, SmartScore, Soundslice's scanner) are the best on clean print [M]. MuseScore's "Import PDF" sends the file to MuseScore's own service [M] | **Recommended** |

**Why not ship a "good enough" scanner:** a page of piano music holds about 200–400 notes [J]. Even 97 % note accuracy
leaves 6–12 errors a page, mostly in rhythm, voices and ties [M]. A wrong note in the score makes the coach mark
correct playing as wrong, stall the tempo ladder and drill a "trouble bar" that is fine. That breaks the trust the
coach depends on. An honest "export MusicXML first" is better than a coach that argues with the learner.

**The guidance screen (one short page, opened from "PDF? See how" and when a PDF or image is picked):**
1. Have a notation app or a scanner app make MusicXML from it. Example tools: MuseScore (free), PlayScore 2,
   Soundslice, or Audiveris on your computer (free).
2. Check the first few bars there, and fix anything wrong.
3. Export **MusicXML** (or .mxl) and import it here.

Tool names are examples, not endorsements, and carry no links to scanned-score sites.

**As built (P6, 2026-12-10, `ui/PdfGuide.tsx`).** Facts checked that day on the tools' own pages: Audiveris is open source (AGPL-3.0) for Windows, Linux and macOS, reads PDF and images and exports MusicXML (github.com/Audiveris/audiveris; its handbook's release notes); PlayScore 2 runs on iOS, Android and Windows, scans photos, images and PDFs, and exports MusicXML only with the Professional subscription (playscore.co, playscore.co/faq); Soundslice's scanner takes PDF and photos and exports MusicXML, full scans on the paid Plus plan, Free has 2 one-page trial scans a month (soundslice.com/sheet-music-scanner); MuseScore Studio is free and open source (GPL-3.0), opens MusicXML and exports it with File › Export (github.com/musescore/MuseScore; handbook.musescore.org). **Change from the text above:** MuseScore's PDF import could not be confirmed on an official page (only forum posts, musescore.org refuses automated fetches), so the page names MuseScore only to check, fix and export, not to scan. No prices are stated. The page opens when a PDF or photo is picked and from "PDF or photo? How to add it" under the add button, keeps itself across a reload, and its own add button takes the converted file. e2e/mysongP6.spec.ts.

### 3.4 Chords-only lead sheets

A MusicXML file with `<harmony>` and no pitched notes, or only slash noteheads, gives "no notes" today. Route it to
**My charts** (`readLeadSheet`). Chord progressions are not protected (owner 2026-11-27), so the chart text may sync as
it does today. A lead sheet **with** a melody offers two choices: "Play the melody" (a score entry, melody as R,
device only) or "Comp the chords" (My charts). Both are allowed together.

**Fix the existing melody leak:** `MyChart.melody` from an imported file moves to the device store (`ownMelody`,
keyed by the chart id). `portableSettings` strips `melody` from `myCharts`. A chart typed by the learner has no melody,
so nothing changes for it.

### 3.5 Gate for adding in-app OMR later

Add OMR only when a library runs on a mid-range phone in under 20 s a page, offline. It must also score **≥ 99 % note
accuracy (pitch + onset + duration) on a 20-page test set of PD piano scores** (Henle-style engraving, L1–L5), and
every uncertain symbol must be shown for confirmation. This is [J], a **guess** that keeps the coach's false-wrong rate
near today's.

## 4. Storage: device only (v1 stance; superseded 2026-12-09)

> **Owner answer 1 (2026-12-09) overrides this section's stance.** Own scores sync to the user's own account, private
> and owner-only. §4.3 items 1–3 (no score sent, HMAC keys, the server refusing a score) and the sweep's "no pitches in
> any payload" rule are **dropped**; what stays is the owner-only guarantee (RLS, restrictive guards), the wipe, the
> delete with tombstones (§4.1, §4.5), and §4.3 item 5's registry as a review aid. The take-detail rule (item 4) is
> replaced by: details are readable by their owner only (P1).

### 4.1 Where

- Score entries stay `StoredPiece` records, so the coach is unchanged. Each gets `origin: 'import'`, `fp` and `shape`
  (§4.4). Existing own uploads (no `libId`, no `assigned`) are migrated to `origin: 'import'` on first load.
- **The score moves out of the one-key array.** Today `toneturn-pieces` keeps every piece, score included, under the
  single key `'all'`, rewritten after every take. With up to 300 imports of up to 2.5 MB each, that would rewrite
  hundreds of MB per take. So an import's `piece` is stored in a new database `toneturn-myscores`, opened with a
  version and real `onupgradeneeded`. It has two object stores keyed by piece id:
  - `scores`: the parsed `Piece`;
  - `originals`: `{ id, name, type, bytes }`, the file as picked.

  `savePieces` writes the import records **without** `piece`. `loadPieces` hydrates them from `scores` (read once per
  load, cached in memory). Library pieces are unchanged.
- **Why keep the original file** [J]: export and backup (§4.5) and "Import a fixed file" (§5.5) need it. It doubles the
  space, but the caps bound it.
- **Delete needs tombstones.** `savePieces` today re-adds any stored piece missing from the saved list ("there is no
  delete"). Add `deleted: { id, key, at }[]` beside `'all'`, which `savePieces`, the pull and the merge all respect, so
  a deleted piece never comes back from a stale screen or another device.
- My song's list reads both `toneturn-mysongs` (recordings) and the import-origin pieces.

### 4.2 Caps

| Cap | Value | Reason |
|---|---|---|
| File as picked | 20 MB | A large orchestral MXL is about 1–5 MB [M]. 20 MB still admits a long uncompressed score [J] |
| MXL inflated | 60 MB, stop inflating past it | Zip-bomb guard [J] |
| Parsed score | ≤ 1,500 bars and ≤ 30,000 notes, counted **while parsing** (checked first), then `MAX_JSON` 2.5 MB of Piece JSON | Practice-coach scale. The reason for `MAX_JSON` changes from the server to device memory and the coach's speed [J] |
| Parse time | In a Web Worker, 10 s timeout | A huge file never freezes the UI [J] |
| All own scores | Shared with recordings through `roomFor` (≥ 10 % or 50 MB must stay free). Up to 300 score entries | The existing My-song rule |

When over a cap, show one line:
- the file cap or the inflate cap: "This file is too large (max 20 MB)";
- the bar or note cap: "The score is too long for the coach: pick some bars", with the bar-range picker (already in
  `ScoreUpload`) over the whole file;
- the JSON cap alone: the same line.

### 4.3 Never leaves the device: the source guard (in code, both sides)

1. **Client, scores:** `pieceSync.pushPieces` sends **no score for any piece, ever**. The `score` field and the
   `scored` bookkeeping are removed. Library pieces load from the bundle, and assigned pieces from the teacher score RPC.
2. **Client, progress of an import** (Q1, default yes): sent through `ownPieceState(sp)`, which is **a whitelist**.
   - **Allowed** (numbers, bar indexes and ids only): `plan`, `flow`, `minutes`, `days`, `sessions`, `session`,
     `bestRun`, `nudgedOn`, `closed`, `addedAt`, `instrument`, `origin`, the bar and note counts.
   - **Not sent:** `piece` (the score), the title, the composer, `fp`, `shape`.

   Checked against the code [V]: `SummaryTake` holds bar indexes with counts (`wrongBars`, `stopBars`), not pitches,
   and `Trouble` holds counts and days.

   **A test classifies every key of `StoredPiece`, `PlanState`, `FlowState` and `PieceSession`** as allowed or
   excluded. A new field fails the test until it is classified, so a later pitch field can't leak by default.

   The server key is `imp:<k>`, with `k` = HMAC-SHA-256(`shape`, a per-account random salt). The salt is **set once on the
   server** by an RPC (`toneturn_import_salt()`: first write wins, then it always returns the same value). A device
   that imported offline holds its pushes until it has the salt, so two devices can never mint two salts. That way a global table of work fingerprints cannot identify
   anyone's piece across accounts.

   **Residual:** the operator holds the salt, so it could test one known work against one account. Q1 states this
   plainly. With Q1 = no, nothing about an import is synced.
3. **Server, in rollout order:**
   1. ship the client that never sends a score, plus the HMAC keys;
   2. in the same release, migrate: set `score = null` on every row, delete the old `own:%` rows (they are re-pushed
      under `imp:` keys from the device), and change `toneturn_piece_state_put` to **ignore** a non-null `score`, so
      that a stale client's batch still succeeds for its library pieces;
   3. one release later, delete any `own:%` rows that stale clients pushed meanwhile, and add `CHECK (score IS NULL)`
      and a check that refuses new `own:` keys. Drop the column once Q2 is settled.

   **Undelete:** importing a file whose key carries a tombstone clears it (locally, and by a put that resets
   `deleted_at`). "I deleted it by mistake" then works like a fresh import, and its synced progress returns.

   Also add `toneturn_piece_state_delete(keys)` for tombstones (§4.1). It writes `deleted_at`, and the pull treats
   that as a tombstone. Migrations are dry-run first (memory: blanket OK, dry-run).
4. **Take details:**
   - `origin` is added to `PieceCtx` and carried in each detail. Today the details carry only `libId`, so this is new.
   - The local queue keeps the **full** row, so diagnosis on the device (what was played against what was written)
     is unchanged for imports.
   - The **upload** step (`calibUpload`'s detail and trace senders) strips an import's row to metrics only: verdict,
     tempo, accuracy, timing errors, bar indexes. That removes `wp`, `ex`, `wk` and per-note pitches.
   - A unit test feeds an import row with pitches to the sender and checks the request body.
   - This holds whatever `TAKE_DETAIL_ALL_USERS` says, and the sweep runs with the flag on.
5. **Every file that talks to the server is classified**: all of `src/cloud`, plus any other file that imports the
   Supabase client (for example `ui/ErrorsAdmin.tsx`, which is owner-only and reads, never writes import data) (the registry the sweep reads). The **[V]** marks below are files read
   this session. The rest must be confirmed by the builder in P1, by reading each call site:

   | File | Can carry import data? | Rule |
   |---|---|---|
   | `pieceSync.ts` | Yes | Items 1–3 |
   | `calibUpload.ts` (traces + details) | Yes | Item 4. Traces from an import take keep timing numbers only |
   | `cloud.ts` (settings) | Yes: `myCharts[].melody` | §3.4, `withoutOwnMelody` inside `portableSettings`. The migration also strips `melody` from `toneturn_profiles.settings.myCharts` [V: a second writer exists at `Charts.tsx:106`] |
   | `badgeFacts.ts` + `progress.ts` `recordPieceMemory` / `recordPieceRun` | Keys and captions | Key `piece:imp:<k>`. The caption is "Own piece", never the title. Feed and friends' cards render that caption |
   | `activitySync.ts`, `snapshots.ts` (+ `engine/snapshot.ts` bucket `piece`) | Ids, minutes | The bucket id for an import is `piece:imp:<k>`, never the local id joined to a title |
   | `bugReport.ts`, `errlog.ts` | Console lines, context | The import code never logs the file name or title. The on-screen error may show the file name, but it is never passed to `console`. The report context on an import is `piece:import` |
   | `ai.ts` | Yes, if fed | Never given notes, a title or a composer of an import |
   | `teacher.ts`, `classes.ts` | Assignments | Q2. A student's import shows as "Own piece" |
   | `takeNotes.ts`, `drillSync.ts`, `social.ts`, `community.ts`, `challenges.ts`, `compete.ts`, `daily.ts`, `grooveOff.ts`, `rooms.ts`, `gifts.ts`, `snapshotsMock.ts`, `teacherMock.ts`, `challengesMock.ts`, `account.ts`, `pricing.ts` | Expected no | The builder confirms each, and the sweep covers them |

6. **Principle sweep test** (`tests/importNeverLeaves.test.ts`, required). It builds a fixture import with a distinctive
   title and pitch sequence and runs every payload builder of the registry over it. It asserts that no payload
   contains:
   - a run of ≥ 4 of the score's pitches in order;
   - the title, the composer or the file name;
   - `fp`, `shape` or the local piece id.

   **The registry stays complete:** a test lists every file under `src/` that imports the Supabase client (`./cloud`
   `supabase`, `@supabase/`) and fails when one is missing from the registry. This works at file level; no grep for call shapes.

### 4.4 Fingerprints

- `fp` = SHA-256 (WebCrypto) of a canonical string of the parsed piece: bars `[beats, sig]`, plus notes
  `[midi, start×48, dur×48, hand]`, cut to 32 hex characters. Local only: it finds "you already have this exact file".
- `shape` = computed from the **whole parsed file, before any part or bar-range choice**, so ranges of one file share
  it (one work can't be split into many credited pieces). The range is stored apart. It is taken over the **first written pass** (repeats not unrolled). Each pitch is taken as an interval from
  the previous onset's lowest note, and grace notes and ornaments are left out. So a transposed copy, or a different
  app's export of the same piece, usually gives the same `shape` [J].

  `shape` keys counting and dedupe (§6.3), badge facts and the Repertoire exercise of an import. `repertoireArea.ts`
  `pieceKeyOf` and `pieceSyncKey` change from `sp.id` to the `shape` key for imports.
- The library's 274 pieces get `shape` values at build time, so an import of a library piece counts once, as that
  library piece.
- Collisions are intended: two files with the same interval and rhythm contour (an exercise in two keys) are one piece.

### 4.5 Backup, delete, wipe, fresh start

- **Export:** "Back up my songs" writes one file the learner keeps (`.7sense-backup`, a zip of the originals plus the
  plan states). **Import** of that file restores the entries and joins the plans (`mergeStoredPiece`). It is a local
  file only, and the app never uploads it.
- **Delete** (asks first): removes the score, the original and the plan from the device, writes the tombstone (§4.1),
  and calls `toneturn_piece_state_delete` (§4.3). It also clears the piece's local title entries (`pieceTitles.ts`,
  `sessionSubjects.ts`). Repertoire passes already recorded stay (high-water, SPEC-REPERTOIRE-READING D7).
- **Wipe this device:** add `toneturn-pieces` (missing today: a hole) and `toneturn-myscores` to `LOCAL_DBS`. Test: a
  list of every literal DB name passed to `indexedDB.open` / `indexedKV` in `src/` (a grep over string literals) must
  be a subset of `LOCAL_DBS`. Computed names must be added by hand, as a comment in `kv.ts` says. `wipeThisDevice`
  already clears all of localStorage [V], so the title entries go too.
- **Fresh-start rounds** (`freshStart.ts`) reset progress but **never delete a learner's own files**. An import keeps
  its score and original and gets a fresh plan.
- **Storage eviction:** Safari can delete a site's storage after about 7 days without use when the app isn't installed
  to the home screen [M]. On import, call `navigator.storage.persist()`. When persistence is refused, show one line
  once: "Install the app or back up your songs, so the browser keeps them." That serves never-lose-progress.

## 5. Fitting the piece coach

### 5.1 The import page (an extension of `ScoreUpload`, same component for the teacher)

Steps 1–6 make one page that fits one screen at 390 px (spec-check 19):

1. Pick a file.
2. The part picker, only when it is needed (§3.1).
3. Preview: 8 bars in our engraving (exists).
4. "Whole piece" or "Some bars" (exists).
5. Instrument (exists).
6. Target tempo (§5.2), with "≈ Level N" beside it (§5.3).
7. Chunk size and direction (exists in Pieces).
8. Start.

### 5.2 Target tempo

One function, `importTarget(piece, level)` in `libraryTarget.ts` beside `libraryTarget`:
1. the score's marking: `<sound tempo>`, else `<metronome>` converted to quarters (§3.1), else a MIDI tempo that is not
   the default ♩120 (§3.2);
2. else `derivedTarget(piece, level)` (the same formula as library pieces);
3. the field is always editable. When the value is derived, the field is highlighted with "No tempo marking. Set your
   target." That is the "ask", and it never blocks.

**The reference tempo is not the learner's target.** The learner's target sets the coach's goal (the ladder, the
burst, "past the target") and may be anything from ♩30 to ♩240. **Credit** reads the **reference tempo**: the marking
from step 1, else the derived tempo from step 2, but **never below the level-0 note rate**: the tempo at which the
piece's common note value moves at `DERIVED_NPS_L0` (1.6) notes a second, unclamped. So a file can't lower its own
reference by carrying `<sound tempo="40">` on a busy piece, while a true Adagio in long notes keeps its slow marking.
The reference is fixed at import and can't be edited by the learner. This covers:
- the Repertoire level's tempo share u = reached ÷ reference;
- R03 By Heart, where "at ≥ the target" means ≥ the reference for an import, on a **whole-file** run (a bar range never
  earns R03);
- the level estimate.

So lowering the target to ♩30 makes practice easier but earns nothing extra. A teacher may set the reference (§2.10
confirm).

`newPick`'s fallback `piece.tempo ?? 100` is retired (no two layers).

### 5.3 Level estimate

`estimateLevel(p, target)` needs a target, and `derivedTarget` needs a level. Resolve it by fixed point: start at level
2, then target → level → target, at most 3 rounds, stopping when the level repeats. If it oscillates between two levels,
the **lower** level and its target win [J]. With a marking, there is no loop: `estimateLevel(p, marking)`. The estimate
leaves out learner-marked error bars (§5.5).

Show "≈ Level N" with the existing "Why?" list. Show nothing for fewer than 8 bars or 40 notes ("too short to
estimate"). Credit uses δ = 0.5 (§2.10, unchanged). A **learner can't type a level.** Only a teacher's confirmation
lifts δ (§2.10).

### 5.4 Repeats and voltas

MusicXML repeats, voltas, D.C., D.S., Coda and Fine all unroll through `performanceOrder` (§3.1). The bar-range picker
already names a repeated bar ("5 (2nd time)"). MIDI has no repeat information (§3.2), and that is shown as part of the
"From MIDI" line.

### 5.5 Import errors: "this bar is wrong" (minimal)

No editor. Two paths:
- **"This bar looks wrong"** on the score view (long-press a bar, or the bar menu). The bar is **marked as an import
  error**: it is drawn grey, and it is not graded, not chunked and not timed. The coach skips it, and the cursor jumps
  it with a beat of rest. Undo is available.

  **Anti-gaming:**
  - the level estimate is computed **without** the marked bars, so skipping the hard bars lowers the credited tier;
  - if more than 10 % of the bars are marked by the learner [J, **guess**], the piece gives practice credit only (XP,
    minutes) and nothing to the level or to badges. The line says so: "Fix the file to count it toward your level";
  - a mark made **after** a credited run voids that piece's Repertoire record until a new credited run (unmarking
    does not restore it).

  **Not the learner's fault:** bars the **parser** flags (an incomplete bar duration, an unclosed tie or slur, a
  dropped unknown element, a voice overflow) are shown with a small mark and listed in the import warnings. They are
  excluded like a learner's mark, but they **don't count toward the 10 %**. A phone-only learner needs no desktop app:
  marking works on the phone.
- **"Import a fixed file"**: the learner corrects the file in their notation app and re-imports it onto the same
  entry. The plan is kept for every bar whose notes did not change (bar-by-bar comparison of `[midi, start, dur]`).
  Changed bars return to "new". Spot and trouble state on a changed bar is cleared. The part, range, instrument and
  reference tempo chosen before are kept, unless the bar count changed (then the import page reopens, prefilled).

**Report:** the existing Report button may send "import problem" with the format, exporter (`<software>` from
`<encoding>`), warnings and bar counts. It never sends the file or its notes (§4.3).

## 6. Connections (everything connects): decided

### 6.1 Feeds

| Feed | Rule | Why |
|---|---|---|
| XP, minutes, streak, daily goal, leagues (via XP) | Yes, as any measured piece take (`onMinutes`) | Real, measured practice. Only measured practice counts, and this is measured against the score |
| The practice record, session summary and activity | Yes. The activity row is `log:piece`, with no title on the server | Never lose progress |
| **Repertoire level** | Yes: an exercise at `estimate − δ`, through the one engine (`repertoireArea.ts`, already true for own uploads). Eligible only when the piece is **big enough** (≥ 16 written bars and ≥ 100 notes, or ≥ 200 notes at any length), has ≤ 10 % error-marked bars, and a `shape` not already counted (§6.3) | Owner-approved (SPEC-REPERTOIRE-READING Q5). The app measures the playing against the notes it reads, and the promotion round guards placement |
| Technique transfer (D8) | Yes, passages detected from the MusicXML only (no manual tags) | Same evidence as a library piece |
| Daily workout pieces block | Yes, when the import is the current piece or a refresh is due. `currentLibraryPiece` (`pieceStore.ts`) filters on `libId` today: it becomes `currentPiece`, which includes imports | Everything connects |
| Badges: P06 day run, streak and minutes badges | Yes | Practice habit, measured |
| Badges: R02 Advanced Piece, R03 By Heart | Yes only under the Repertoire eligibility above, and once per `shape` | The app verifies the run against the score. The bars and notes minimums stop "10 one-bar files = By Heart × 10" |
| Skill map | Yes: the Repertoire row lists it with an "Own" tag | One state (`repStateOf`) |
| Teacher view | The student's practice shows as "Own piece · N bars · ♩reference". No title (it isn't on the server). The student can say the title in class | Device-only rule |

### 6.2 Must not feed

| Feed | Rule | Why |
|---|---|---|
| **Reading (sight-reading)** | **No.** An import's first-contact takes are never Reading evidence | The app can't know the piece is unseen: the learner chose it, may know it by ear (a pop song), or may have played it elsewhere. D6 counts only verified fresh first contact |
| **Learner rate** (`learnerRate`) | No update from imports (they still *use* the rate) | A familiar tune learns fast and would push the pacing up for everything |
| Path | No step is secured by an import | Path steps are the app's own content |
| Level test | No (unchanged: repertoire rungs place nothing). A promotion run may use an eligible import (SPEC-REPERTOIRE-READING §2.6) | Unchanged |
| Ear (dictation) | No (SPEC-PROGRESS-MODEL §3A.1 P12, unchanged) | Unchanged |
| Social feed, friends, class board | No title and no notes, ever. XP shows as usual | Device-only rule |

### 6.3 Anti-farming

- **Duplicates:** the same `shape` (also transposed, or a library piece re-imported) counts once in the Repertoire
  level and in badges. A transposed copy is a transposition mark (§2.8 of SPEC-REPERTOIRE-READING), not a new piece.
- **Tiny files:** the "big enough" rule.
- **Lowered target:** credit reads the fixed reference tempo, not the editable target (§5.2).
- **Authored easy-but-rated-hard files** (repeated fast notes, mechanical runs that `estimateLevel` rates high): δ and the promotion round already bound them. In addition, **at most 2 of the 3 pieces that fill a Repertoire tier may be unconfirmed imports** [J, **guess**]. The third must be a library piece or a teacher-confirmed import. P5 runs an adversarial sim of this case through the real `repertoireArea` / `axisRankStageA`. Gate: an authored L6-rated file played by a true-L3 learner never credits above L4.
- **Error-marking hard bars:** the estimate leaves the marked bars out, the 10 % rule applies, and marking after a credited run voids the record (§5.5).
- **Hard-looking uploads played slowly:** already bounded by the tempo-dependent credit and δ ("upload gamer",
  SPEC-REPERTOIRE-READING §7).

## 7. Learner journeys (spec-check 10–14)

| Journey | What happens |
|---|---|
| Beginner, day 1, no file | My song shows the import button, the legal line, and "Bring any piece you own: MusicXML or MIDI". No empty list and no zeros (the empty state is the invitation) |
| Returner after 2 weeks or 3 months | The import is on the device and opens with the coach's normal returner flow (warm-up, refresh due). If Safari evicted it: the backup restore. Otherwise, re-importing the file joins the synced progress (Q1) |
| Strong player placed high | An L6 import is estimated ≈ L6, credited at L5.5 → L5 until a teacher confirms. They can play the promotion run on it |
| Teacher view | §6.1. With Q2's default, the teacher shares a file outside the app, the student imports it, and links the assignment to it once ("Which of your pieces is this?"). The assignment carries the teacher's label and bar range, and no fingerprint |
| Offline | Everything works. Import, parse and practice are all local |
| Reload mid-flow | The import page state (picked file, part, range, target) is kept in sessionStorage until Start. The practice session resumes as today (`session`, saved after every take) |
| Switching device | The score doesn't travel. The pull keeps a row with no local score in a **waiting** list in the sync state (today it is skipped while the cursor moves on, `pieceSync.ts` ~l.99, so it would be lost). The other device shows "1 piece practised on another device (24 bars, ♩96). Import its file here to continue", with no title. An import whose `shape` key matches joins the plan at once. A different export of the same piece usually matches by `shape`. There is **no hand link**: it would let an easy file inherit another piece's plan. When `shape` doesn't match, the import starts fresh, and the backup file is the route that carries the plan |

## 8. Acceptance tests and adversarial cases

Unit tests (`tests/importFile.*.test.ts`), each run on a fixture:

| # | Case | Expected |
|---|---|---|
| A1 | MuseScore 4 piano MusicXML (2 staves, repeats, volta) | Bars and notes equal a hand-checked list. Playing order as printed. Target from `<sound tempo>` |
| A2 | **Huge file** (22 MB MXL; a 3,000-bar MusicXML) | Refused with the size line, or "pick some bars" past 1,500 bars. The worker times out at 10 s without freezing the UI. The memory peak is recorded |
| A3 | **Zip bomb** MXL (60 MB+ inflated) | Stops at the cap with "This file could not be read" |
| A4 | **Multi-movement** (MXL with 3 rootfiles; a sonata in one file with a final barline + new `<movement-title>`) | Rootfiles are listed and each picked one is its own entry. A single file is one piece, and "Some bars" offers the movement start as the section boundary (`boundary`) |
| A5 | **Lead sheet, chords only** | Routed to My charts. No "no notes" error |
| A6 | Lead sheet with melody + chords | Two choices (§3.4). The melody is never in `portableSettings` output (sweep test) |
| A7 | **Single-staff melody** (flute line) | `oneStaff`. Keys: all R, unless the range spans the middle-C split. Guitar: `guitarParts`. No empty L hand shown in the hands stage (the parts stage is skipped when one part is empty) |
| A8 | **Guitar TAB MusicXML** (standard + TAB staves; TAB-only) | No duplicated L notes. TAB-only is read as the melody. Tab view from `tab.ts` |
| A9 | **Corrupted file** (truncated XML; random bytes named .mxl; a MIDI with a bad track length) | One line "This file could not be read: name". No crash and no partial entry saved |
| A10 | **6/8 with a pickup** (implicit first measure of one eighth) | Bar 0 has `beats` = 0.5. The count-in counts two dotted-quarter beats and enters on the pickup. The first chunk joins the pickup to bar 1 (no pickup-only chunk). `<metronome>` ♩. = 60 → target ♩90 |
| A11 | Vocal score (voice + piano) | The part picker defaults to piano (2 staves) for keys. Voice is dropped |
| A12 | D.S. al Coda song | Order matches the hand-checked list. The jump label is shown |
| A13 | B♭ clarinet part (`<transpose>`) | Sounding pitch is a major 2nd lower |
| A14 | MIDI from a notation app (2 tracks, key sig, 3/4 + pickup) | Hands from tracks, `fifths` from `0x59`, pickup bar, the "From MIDI" line |
| A15 | **Performed MIDI** (a live take) | Refused with the "played, not written" line |
| A16 | MIDI with 4 tracks (band) | Part picker with track names and ranges |
| A17 | PDF, JPG, HEIC | The guidance page. Nothing parsed |
| A18 | Same file imported twice; transposed copy; re-import of a library piece | One entry offered ("You already have this piece: open it?"). Counts once (`shape`) |
| A19 | **Source guard sweep** (§4.3.5) | No payload builder emits the score's pitches, title or composer |
| A20 | Wipe this device | `toneturn-pieces` is deleted on a browser without `indexedDB.databases()` |
| A21 | Fresh-start round | The import's score and original stay. The plan resets |
| A22 | Error-marked bars over 10 % | Practice credit only. Line shown. No Repertoire exercise, no R02 or R03 |
| A23 | 4-bar file, played from memory 10 times | No R03 (minimums) |
| A24 | Re-import a fixed file | Unchanged bars keep their tempo. Changed bars reset. The part pick, range and reference tempo are kept |
| A25 | Stale client (old bundle) pushes a batch with a score | The batch succeeds, the score is ignored, and the library pieces in the batch sync |
| A26 | Delete on device A, with a stale screen open and device B synced | The piece doesn't come back: not from `savePieces`, not from B's push, not from the pull |
| A26b | Delete, then re-import the same file | The tombstone is cleared and the synced progress returns |
| A36 | One 200-bar file imported as twelve 16-bar ranges | One `shape`: counts once. No R03 from a range |
| A37 | A busy file marked `<sound tempo="40">` | Reference raised to the level-0 note-rate floor |
| A38 | Two offline devices import before either has synced | One salt (server first-write-wins), one key per piece |
| A27 | Bug report opened on an imported piece, with a parse error shown | The payload has no title, no file name and no pitches. Console lines are checked |
| A28 | Target lowered to ♩30, then a clean memory run at ♩30 | No R03, and Repertoire u is computed against the reference tempo |
| A29 | Mark the 3 hardest bars, get credit, unmark, re-mark | Estimate without the marked bars. A mark after credit voids the record |
| A30 | Migrated own upload (from before this spec) | Re-keyed to `imp:<k>`. The old `own:` server row is deleted. The level shown doesn't drop (D7) |
| A31 | Persistence refused | The one-line notice is shown once. The backup export works |
| A32 | MXL whose `container.xml` points to `../x.xml` or an absolute path | Refused |
| A33 | Sweep (A19) with `TAKE_DETAIL_ALL_USERS = true` and every registry builder | Still no pitches, title, file name, `fp`, `shape` or local id |
| A34 | Field-classification test | A new key on `StoredPiece`, `PlanState`, `FlowState` or `PieceSession` fails until it is classified |
| A35 | Authored-easy adversarial sim (§6.3) | True-L3 learner + an L6-rated authored file: credited ≤ L4. A tier never fills with 3 unconfirmed imports |

**Display (spec-check 18–19a):** Hebrew and English screenshots at 390 and 320 px of the import page:
- with the part picker open, the longest real-like part names and a 60-character title;
- with the MIDI line and the derived-tempo highlight;
- the guidance page;
- the My song list with both kinds of entry and a long title;
- the "other device" row.

Each is reviewed region by region (truncation, RTL order of `MusicXML`, `MXL`, `MIDI` with `<bdi>`, contrast). The
practice screen is unchanged.

## 9. Coverage tables (spec-check 7–9)

**Courses:** keys and guitar (the piece coach's instruments, `PIECE_INSTRUMENTS`). Bass and drums have no piece
coach: score import for them waits for their piece adapters, and they keep recordings. Voice keeps its own My song
(sung, audio, `VoiceMySong`). Ear: n/a (no score practice; dictation from own songs is excluded by P12).

**Modules × feed:**

| Module | Uses an import? |
|---|---|
| Piece coach | Yes (home) |
| Daily workout, pieces block | Yes (§6.1) |
| Repertoire area and rounds | Yes, eligible ones (§6.1) |
| Key session, by topic, licks, Encore | No (they use generated content and the library) |
| Level test | No |
| My song (recordings) | Same list, separate flow |
| Games | No |

**Inputs:**
- MIDI: full grading.
- Mic: guitar mic as for library pieces. A piano mic gets the existing "not measured" rules (§2.10: self-assessment
  never moves the level).
- None: listen and read only, not counted.

## 10. Checklist answers (spec-check §1)

1. **Evidence unit:** a piece take, unchanged (SPEC-REPERTOIRE-READING §2). No new clean rule.
2. **Pass rule:** unchanged (sessions ≥ 2 h apart, the 3-check rule). n/a.
3. **Memory vs skill:** repertoire *is* memory-friendly by design. Reading credit is excluded (§6.2), which is the place
   memory would cheat.
4. **Take → tier:** `creditOf` / `axisRankStageA` / `promote()`, at `estimate − δ`. No second scorer.
5. **Ready → round → level:** unchanged.
6. **Challenge keeps rising:** the coach's tempo ladder, unchanged.
7. **Courses:** §9.
8. **Modules:** §9.
9. **Inputs:** §9.
10. **Day 1:** §7.
11. **Returners:** §7.
12. **Strong player:** §7.
13. **Teacher:** §6.1, §7, Q2.
14. **Offline, reload, device switch:** §7, §4.5.
15. **Gaming:** §6.3, §5.2, §5.5. Pass rules and tempo rules are unchanged, so the spec-check §2 learner sims are n/a
    for them. The new eligibility rules get unit tests (A22, A23, A28, A29) and one adversarial sim (A35).
16. **Wrongly held back:**
    - a real 12-bar piece (a short prelude) is under 16 bars. Mitigation: the "big enough" rule of §6.1 also admits
      ≥ 200 notes at any length [J, **guess**];
    - a mic-only pianist gets "not measured", as for library pieces;
    - a score with many import errors is told how to fix it, and parser-flagged bars don't count against it (§5.5);
    - a pianist who only imports (pop or jazz, no matching library pieces) can fill at most 2 of 3 pieces of a tier
      with unconfirmed imports (§6.3). The answer is a teacher's confirmation, or one library piece at that tier.
      This is a deliberate guard [J, **guess**], and it is reviewed on real data.
17. **Constants:**

    | Constant | Value | Basis |
    |---|---|---|
    | File cap | 20 MB | [J] guess |
    | Inflate cap | 60 MB | [J] guess |
    | Bars | 1,500 | [J] guess |
    | Notes | 30,000 | [J] guess |
    | Parse timeout | 10 s | [J] guess |
    | Performed-MIDI test | median 0.04 beat / 15 % over 0.08 beat | [J] guess, calibrated on the fixture corpus (written vs performed files) |
    | Error-bar share | 10 % | [J] guess |
    | Repertoire "big enough" | (≥ 16 bars and ≥ 100 notes) or ≥ 200 notes | [J] guess |
    | OMR gate | 99 % | [J] guess |
    | Score entries | 300 | [J] guess |

    Calibration plan:
    - the performed-MIDI thresholds are fitted on the fixture corpus (written vs performed files of the same PD pieces)
      before refusal is switched on (§3.2);
    - the level-related ones are checked by A35 and reviewed on the first 20 real imports, on the device, by the owner;
    - import details are metrics-only (§4.3 item 4), so the calibration accounts still send timing and accuracy
      numbers, never pitches.
18. **Screenshots:** §8, display.
19. **Fits one screen; kit components:** the import page uses `ScoreUpload` and kit `Button`/`Card`. The part picker is
    a chip row (≤ 4 visible) or a select beyond that.
19a. **Long real-like data:** §8.
20. **Retired (no two layers):**
    - the server score in `pieceSync` (payload field, `scored` bookkeeping);
    - My pieces' own upload page;
    - Repertoire's Score row upload;
    - `newPick`'s ♩100 fallback;
    - `myCharts.melody` in sync;
    - `ScoreUpload`'s "PDF later" copy (it becomes "PDF? See how");
    - `currentLibraryPiece` (becomes `currentPiece`);
    - the `own:<id>` sync key (becomes `imp:<k>`);
    - an import's `piece` inside the `'all'` array.

    Grep targets: `scored`, `score:` in pieceSync, `openId === 'new'`, `?? 100`, `melody:` (both writers),
    `currentLibraryPiece`, `` `own:${`` in `pieceMerge.ts`.
21. **Amendments:** §13.
22. **Owner principles checked:**
    - my-songs-legal and us-copyright-law: device only, no serving;
    - never-lose-progress: backup, persist, fingerprint join;
    - everything-connects: §6;
    - no-two-layers: item 20;
    - exercise-fits-one-screen;
    - only-measured-practice;
    - no-discouraging-zeros: the empty state is an invitation;
    - principle-sweep-tests: A19;
    - compact copy: one-line errors;
    - promotion-not-full-bars: unchanged.

## 11. Effort and phased build plan (agent-hours)

| Phase | Content | Agent-hours |
|---|---|---|
| **P1 — Storage and privacy holes (rebuilt 2026-12-10 under the owner answers)** | RLS audit of `toneturn_piece_state`, `toneturn_take_details`, `toneturn_calib_traces`, `toneturn_profiles` (settings, incl. `myCharts`) and `toneturn_teacher_scores`; restrictive owner-only guards (migration 20270114000000). `TAKE_DETAIL_ALL_USERS` risk closed by the guards. `toneturn-pieces` in `LOCAL_DBS` + the literal-name test. Delete a piece (device + server tombstone, `toneturn_piece_state_delete`, inline ask). Pull loss fixed (a waiting list; library scores from the bundle; `has_score`). MusicXML crash-safety (never throws past `readScoreFile`, says what was skipped) | 3 |
| ~~P1 — Close the leaks (v1, superseded 2026-12-09)~~ | ~~Push sends no score; `scored` removed. Server migration in rollout order (null scores, old `own:` rows deleted, the RPC **ignores** a score, the delete RPC; CHECK one release later; dry-run first). `toneturn-pieces` + `toneturn-myscores` in `LOCAL_DBS` plus the grep test. Metrics-only take details for imports + the `queueDetail` assert. `myCharts.melody` → device store (both writers) + server strip. The `src/cloud` registry, the A19/A33 sweep, the A34 field classification~~ | ~~3~~ |
| P2 — One home | My song lists recordings and scores. One import button with sniffing. Retire the two other upload entries. Legal line. Caps. `toneturn-myscores` per-record store and hydration. Tombstones and delete. Persist request. Backup export and import. **2026-12-09:** this is where "My pieces" folds into "My song" (owner answer 4); the legal line becomes "Your own copy, private to your account"; delete and tombstones already shipped in P1 | 3 |
| P3 — MusicXML hardening | Part picker. TAB, cue and ossia skips. `<metronome>`. `<transpose>`. D.C., D.S., Coda, Fine. Multi-rootfile MXL. Worker and timeout. Fixture corpus. A1–A13. **2026-12-10:** the crash-safety part (never crash, say what was skipped) shipped in P1 | 2.5 |
| P4 — MIDI | Performed-MIDI refusal. Grid quantisation. Meter changes and pickup. Key read and inference. Track-name hands and moving split. CC64. ♩120 rule. A14–A16 | 1.5 |
| P5 — Coach fit | `importTarget` + fixed reference tempo. Fixed-point level estimate. Eligibility (big enough, `shape` dedupe incl. library shapes, ≤ 2 of 3 unconfirmed imports per tier) + A35 sim. Reading and learner-rate exclusion. `currentPiece`. Badge facts by `shape` key, caption "Own piece". Error bars (learner vs parser). Re-import a fixed file. ~~Progress sync by HMAC key + the waiting list (if Q1 = yes)~~ **2026-12-09:** no HMAC key (owner answer 1: the score and its progress sync owner-only under the account); the waiting list shipped in P1 | 2.5 |
| P6 — Guidance and screens | PDF guidance page (owner answer 3). Hebrew and English screenshots and review. One review round | 0.5 |
| Launch list (not code) | Terms clause for user and teacher uploads, and the DMCA notice-and-takedown flow (owner answer 2) | n/a |
| **Total** | | **≈ 13** |

P1 can ship alone and first. P3 and P4 can run in parallel after P2. Any in-app OMR spike is out of this plan (§3.5).

## 12. Owner questions (max 5, plain)

**Answered 2026-12-09** (see "Owner answers 2026-12-09" at the top): Q1 → beyond the default: the score itself syncs,
owner-only, under the account (no HMAC key). Q2 → no per-upload checkbox; Terms + DMCA flow on the launch list. Q3 → yes
(guide page). Q4 → yes (merge into "My song"). The table below is kept as asked.

| Q | Question | Recommended default |
|---|---|---|
| **Q1** | Your imported piece stays on the device. May the app sync only your **progress numbers** on it (tempo, bars learned, practice days; no notes, no title), under a code made from the piece with a secret of your account, so that on another device you import the file and carry on? Plainly: we could not tell which piece it is, unless we deliberately tested one particular piece against your account | **Yes.** The music never leaves the device, and progress isn't lost |
| **Q2** | Today a teacher's uploaded score is stored on our server and sent to the students. Under your rule, that is the app serving a copy. What should happen? | **The teacher ticks "public domain or my own work" to upload. Otherwise the teacher sends the file outside the app, the student imports it into My song and links the assignment to it once. The assignment holds only the teacher's label and the bar range** |
| **Q3** | PDF and photos: no scanner inside the app for now. We show a short "how to turn a PDF into MusicXML" page instead (MuseScore, PlayScore 2, Soundslice, Audiveris). OK? | **Yes.** Revisit only when a scanner reaches the §3.5 gate |
| **Q4** | Should "My pieces" (your uploads) and "My song" (your recordings) become **one place**, "My song", for everything you bring? | **Yes** (the library stays under Pieces) |

## 13. Amendments to other specs

- **SPEC-MY-SONG:**
  - §1 gains score entries and the single import button;
  - §2 gains the score storage note ("scores: `toneturn-pieces`, origin import, never synced").
- **SPEC-PIECE:** the upload is now in My song. The score is never sent to the server (replaces the 2026-12-07 piece
  sync's "score once").
- **SPEC-REPERTOIRE-READING:**
  - §2.10 row "self upload": add the "big enough" rule, the error-bar rules, `shape` dedupe, the fixed reference
    tempo for credit, and "at most 2 of the 3 pieces of a tier may be unconfirmed imports";
  - §3: imports are never Reading evidence;
  - learner rate: imports don't update it.
- **SPEC-BADGES:** R02 and R03 count an import only under the eligibility of §6.1. `piece:` fact keys for imports are
  `piece:imp:<k>` (the `shape` HMAC, §4.3), and the caption is "Own piece", never the title. R03 for an import means "at ≥ the
  reference tempo" (§5.2).
- **SPEC-TEACHER-VIEW / SPEC-TEACHER-CLASS:** a student's import is shown without its title. Teacher score storage
  depends on Q2.
- **SPECS-INDEX:** this spec's row.

## Sources

- oemer on PyPI (ONNX models, photo input, MusicXML output): https://pypi.org/project/oemer/
- MusicDocs, a web OMR app with client-side ONNX inference (ISMIR 2025 LBD): https://ismir2025program.ismir.net/lbd_407.html
- A Unified Representation Framework for the Evaluation of OMR Systems (Audiveris recall on pianoform): https://arxiv.org/pdf/2312.12908
- Proceedings of the Workshop on Reading Music Systems (SmartScore vs a research system; low accuracy across systems): https://arxiv.org/pdf/2301.10062, https://arxiv.org/pdf/2211.13285
- Practical End-to-End OMR for Pianoform Music: https://cs.paperswithcode.com/paper/practical-end-to-end-optical-music
- ISMIR 2015, combining OMR outputs on Mozart piano sonatas (~95 %): https://www.ismir2015.uma.es/articles/187_Paper.pdf
