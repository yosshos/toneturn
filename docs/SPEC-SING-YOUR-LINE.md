# SPEC-SING-YOUR-LINE v0.1 (2026-12-18): Sing Your Line, a piano Improvise game. Hear a line inside, sing it, then play it.

Doc status: canonical — approved: 2026-12-18 owner; v0.1, all 8 open questions with the defaults; build after the mockup is approved (2026-12-18)

Builds on: AUDIT-BY-EAR (**ABE**) §7.2 step 3 (the bleed self-test), §7.5 (the Ear sung rule, octave folding, hum), §4 (the By ear stages, unchanged). SPEC-SUNG-TIME (the window grader, click blanking). SPEC-PRACTICE-BY-SUBAREA v2.1 §5 (the Improvise ladder, `stageLadder.ts`). GAMES_TIERS_PLAN (`gameTiers.ts`). ZOOMOUT-PLAN-2026-11-30 (games never tick Path). Code read at `redesign-v2` f8cc0b3d5.

## תקציר (עברית פשוטה)

1. **הרעיון.** שומעים בראש קו, שרים אותו, ואז מנגנים בדיוק את מה ששרתם. המטרה היא לנגן את מה שהאוזן שומעת, ולא את מה שהאצבעות רגילות לנגן.
2. **מה יוצא מהתוכנית.** הצמד "שומעים קריאה ← שרים ← מנגנים" יוצא מ־<bdi>By ear</bdi> בפסנתר, כי "שומעים ← מנגנים" כבר קיים ומספיק. ההחלטה מחליפה את AUDIT-BY-EAR §7 בקורסי הכלים. פריטי השירה של קורס <bdi>Ear</bdi> נשארים.
3. **איפה זה נמצא.** משחק אחד, "Sing Your Line", במקום <bdi>Improvise</bdi> של הפסנתר. יש לו רמות 0–8 משלו, ובכל רמה ארבעה שלבים. אם יוכיח את עצמו, אפשר שיהפוך לתת־תחום של <bdi>Improvise</bdi>.
4. **רק עם מקלדת MIDI (החלטת בעלים).** בלי MIDI המשחק סגור בכל השלבים: במיקרופון לבד אי אפשר להבדיל בין שירה לבין אותו משפט מנוגן פעמיים. המיקרופון משמש לקול בלבד, והמקשים נכנסים ב־MIDI. המסך אומר את זה במפורש.
5. **הזרימה.** לוחצים פעם אחת. מתחיל רקע: צליל ממושך, אקורד או מהלך, לפי הרמה. שרים קו באורך שנקבע, וברגע שהוא נגמר מנגנים אותו על אותו רקע. בין הטייקים אין לחיצות.
6. **הציון.** הנגינה נבדקת מול מה ששרתם, לא מול תשובה קבועה: שמות הצלילים בכל אוקטבה, ובהמשך גם הכיוון והקצב. על דיוק השירה לא מורידים ציון.
7. **כללים נגד קו ריק.** צריך כמה צלילים שונים, לא יותר משלוש פעמים אותו צליל ברצף, לפחות שינוי כיוון אחד, צלילים מתוך הסולם או האקורד של הרמה, וקו שונה מחמשת הקווים הקודמים. קו שלא עומד בכללים מקבל שורה אחת שמסבירה מה חסר, ושרים שוב. זה אף פעם לא כישלון ריק, ולא עולה "חיים".
8. **הקושי עולה:** האורך (3 צלילים, אחר כך 2 תיבות, אחר כך 4), הטמפו, המנעד, המרווחים (צעדים, אחר כך קפיצות, אחר כך כרומטי), הרקע (צליל ממושך, אקורד, <bdi>ii–V–I</bdi>, בלוז) וחופש הקצב.
9. **השלב העליון, "ביחד":** שרים ומנגנים בבת אחת. בתחילת כל ריצה מנגנים שלושה צלילים חזקים בלי לשיר, והאפליקציה בודקת אם המיקרופון שומע את הפסנתר. אם כן, צריך אוזניות. הקול נבדק מול מה שהידיים ניגנו.
10. **פרסים:** נקודות XP, שיא אורך, תגים. אף פעם לא צעד ב־Path ולא רמה של תת־תחום.
11. **גיטרה ובס:** בדרך כלל אין להם MIDI, ולכן המשחק לא חל עליהם עכשיו. עם פיקאפ MIDI אותו מנוע יעבוד בלי שינוי (משימת המשך). **קורס <bdi>Voice</bdi>:** לא רלוונטי, כי אין בו חצי של נגינה.
12. בסוף המסמך יש 8 שאלות פתוחות, לכל אחת ברירת מחדל.

---

## 0. Owner decisions recorded here

| # | Date | Decision |
|---|---|---|
| O1 | 2026-12-18 | **The "hear a call, sing it, play it" pair leaves piano By ear.** Hear-then-play already exists in By ear (ABE §4) and is enough. This **supersedes ABE §7 for the instrument courses** (keys, guitar, bass). §8 lists what stays. |
| O2 | 2026-12-18 | The skill is **play what you hear**: hear a line in your head, sing it, then play it. It is a **game** in the piano **Improvise** place, with its own levels. It may become an Improvise sub-area later if it proves itself (§10.3). |
| O3 | 2026-12-18 | Flow: one click, then a backdrop by level. The learner sings an improvised line of the set length, the app records it, and the learner plays it right after. Hands-free. |
| O4 | 2026-12-18 | Grading: the played take is compared with **what was sung**, never with a fixed answer. Sung intonation is not graded strictly. |
| O5 | 2026-12-18 | **The whole game is open only when a MIDI keyboard is connected, at every stage.** Reason: with mic-only input the app cannot tell a sung half from the same phrase played twice on the piano, so nothing could be graded honestly. **The mic is for the voice only; the keys come in by MIDI.** The UI says so. |
| O6 | 2026-12-18 | A top stage, **Together** (sing and play at once), with speaker-bleed handling. Under O5 it, like every stage, needs MIDI. |

## 1. Research

Status: **V** = I (or the research agent for this spec) read it on the page. **U** = unverified: a search snippet, a second-hand summary or memory only. The app copy never cites a U row.

### 1.1 Pedagogy

| Source | What it supports | Status |
|---|---|---|
| **Edwin Gordon, audiation** (GIML, giml.org) | Audiation is Gordon's term for hearing music in the mind with understanding ("hearing music in the mind with understanding"). This is the skill named in O2. | **V** |
| Gordon, scope of audiation (*Learning Sequences in Music*) | Audiation is not imitation or memorisation, and it is active while performing and improvising. | U (snippets only) |
| **Hal Galper, "Understanding Forward Motion"** (halgalper.com/articles/understandingforwardmotion) | A soloist hears lines moving ahead toward the next resolution point, and the ear can be trained to hear 2–4 beats or 2–8 bars ahead. This supports rule D7 (from L5 a line ends on a chord tone) and the phrase lengths. The page says nothing about singing. | **V** |
| Galper, *Forward Motion*: "sing whatever you play" | Only a guitar-lesson site's summary. | U |
| **Open Studio, Piano Masters Club** (openstudiojazz.com/os-sessions/piano-masters-club/piano-masters-club-2) | Sing along with a solo for the first 1–2 days, then take it to the instrument: the voice before the hands. | **V** (also ABE §7.1) |
| *You'll Hear It* S3E44 (Open Studio podcast; youllhearit.com) | Asks whether singing while playing helps or hurts. The page gives no advice. | **V** (description only) |
| **Steenstrup et al. 2021**, *Frontiers in Psychology* (doi 10.3389/fpsyg.2021.757052) | 50 trumpet students, about 3 minutes of practice on new études. Singing alone was no better than no practice. Physical practice combined with imagery and singing improved overall rating, pitch and expression, and was the only strategy that improved expression. It matched physical-only practice on pitch with about a third of the playing. It also cites Miksza et al. 2018: mental practice alone did not help jazz improvisation. | **V** |
| **Ward-Steinman 2014**, *IJRCS* 5(1) | Vocal jazz improvisation achievement correlated with years in an instrumental jazz ensemble (rs = .60) and with self-assessment (rs = .55). The voice and instrument improvising skills are linked; the study shows no direction of cause. | **V** (PDF text) |
| Kenny Werner, *Effortless Mastery* (Wikipedia summary) | Four steps from a relaxed single note to effortless mastery. **No singing method found.** | V for the steps; nothing taken from it |
| Charlie Banacos | Cadence-based relative-pitch training, tailored per student (Wikipedia, V). A sing-first practice is attributed to his student Garry Dial, not to Banacos, and his exercises are under NDA. | V for the ear training; **U** for singing |
| Jerry Bergonzi, *Inside Improvisation* | No source found linking him to singing lines. | **U**. Not used. |
| Azzara 1993, *JRME* 41:328–342 | Reported, second-hand, that 10–15 minutes of ear playing and improvisation raised étude scores. | U |
| May 2003, *JRME* 51(3):245–258 | Snippet: self-evaluation and aural imitation were the strongest predictors of instrumental jazz improvisation achievement. | U |
| Watson 2010, *JRME* 58(3) | Citation only. | U |

### 1.2 Pianists who sing or hum while improvising

| Pianist | What is documented | Status |
|---|---|---|
| **Keith Jarrett** | KQED describes his hums and cries as well-known involuntary vocalisations, and notes that whether he needs them is disputed. On *Fresh Air* (2000) he said he was singing the songs inside while playing ballads. | **V** (kqed.org; freshairarchive.org) |
| **Glenn Gould** | He hummed and sang while playing. He called it unconscious, and a childhood teacher could not stop it. Library and Archives Canada links it to easing his performance nerves, not to technique. | **V** (kqed.org; collectionscanada.ca) |
| **Bud Powell** | He hummed along with his right-hand lines (NPR centennial piece, read on WFAE's copy). A commentary blog (Jazz on the Tube) argues that singing frees a pianist from habits of the hands, and recommends singing solos, then playing them. That is a blog, so weaker. | **V** (wfae.org; jazzonthetube.com) |
| **Erroll Garner** | Vocalised while playing, audible on many recordings. | **V** (Wikipedia) |
| **Oscar Peterson** | Named among the vocalising pianists in the KQED piece. Fuller detail (All About Jazz) refused automated reading. | V (name only) |

### 1.3 What the design takes from it

1. **The ear leads and the voice proves it** (Gordon, Open Studio, the vocalising pianists). The sung half comes first. What the hands must play is whatever the voice produced. Nothing is shown between the halves (§3.4).
2. **Singing alone is not enough; singing tied to playing is what helps** (Steenstrup 2021, V). So every sung line is played at once. There is no sing-only mode.
3. **Hearing ahead toward a target** (Galper, V). Lines grow from 3 notes to 4 bars, and from L5 a line must land on a chord tone (D7).
4. No verified source gives numbers: how many notes, which tolerance, which tempos. **Every length, tempo and rule threshold below is an app parameter carrying a guess flag** (§11).

## 2. Where it lives

- **Registry:** one new row in `GAMES2` (`src/ui/Arcade.tsx`):
  - id `singline`, hue `var(--hue-voice)`, cat `instrument`;
  - en `['Sing Your Line', 'Sing a line you hear inside, then play it.']`;
  - he `['שרים ומנגנים', 'שרים קו ששומעים בפנים, ואז מנגנים אותו.']`;
  - a `GAME_TITLES` / route entry like the other games.
- **Improvise place:** there is no "Improvise" `GameCat`. The cats are ear, rhythm, memory, read, voice, instrument and social, and the Improvise place is a Practice place (`courseRows.ts` places: drills, licks, repertoire, **improv**, games…).
  - O2's "piano Improvise category" is read as: **the game's home tile sits in the keys Improvise place**, opening the same `singline` route.
  - It is also listed in `ALL_COURSE_GAMES.keys`, so it appears in the keys games list.
  - It is one game with one route and one saved state. The two entry points are links to it, not copies. (Q1 asks whether the games-list entry is wanted.)
- **Verification gate:** `gameVerified('singline')` (`verifiedContent.ts`) hides it until the build is checked, as for every game.
- **Courses:** keys only (§9).

### 2.1 Visibility and the no-MIDI state (O5)

| Where | MIDI keyboard connected now | No MIDI keyboard connected |
|---|---|---|
| Keys **Improvise** place | the tile, with the player's level and stage ("Level 3 · b") | the tile, with a small line **"Needs a MIDI keyboard"** in place of the level. No zero, no lock glyph that looks like a fail. |
| Keys **games list** | the card | the card, sorted after the playable cards, with the same line |
| Guitar, bass, voice, ear, drums | not listed | not listed |
| Daily workout, by key, by topic, level test, rounds | never (§7) | never |

**Opening it without MIDI** shows the brief page only, never a dead take screen:
- One line: **"This game needs a MIDI keyboard: the mic hears your voice, the keys come in by MIDI."**
- The existing `InputCheck` in `mode: 'midi'` ("Connect a keyboard"), the same component every MIDI place uses.
- **Back.**
- Those two controls only. There is no "play with the mic instead", because O5 forbids it.

**MIDI lost mid-run** (cable out, the piano switched off):
- The run pauses on the next beat with "Keyboard disconnected", and the backdrop stops.
- The current lap is **discarded**: it is not a miss, costs no life and gives no XP.
- The run state is saved (the shared run's save / resume, §6.1).
- On reconnect, one tap resumes from the next lap. This is the only tap outside the start, and it is forced by the hardware.

## 3. The flow

### 3.1 Before the first run, once per device route

1. **Mic permission** (the existing mic prompt). If it is refused, the brief page says **"The mic hears your voice: allow it to play"**, and nothing else opens.
2. **Output latency**: the stored calibration for the current output tag (`audio/outputDevice.ts defaultOutputTag`). It is the same value every timed take uses. With none stored, the existing calibration runs first. The owner's Bluetooth route to the ES920 is about 170 ms.
3. **Voice range**: `progress.voiceRange` if stored. Otherwise `DEFAULT_RANGE` 55–67, plus one non-blocking offer of the existing range check. It only places the backdrop's key in the voice's register (`singTonic`). It never grades anything.
4. **Bleed self-test for Together** (§5.2). It runs only when the player first opens stage d, not before stages a–c.

### 3.2 One round (a "lap" in the shared run)

Everything runs on the click, hands-free (hands-free-practice, timing-cue-always). The only click is **Start**.

The shape of one lap, in bars: **[count-in or verdict bar] [sing: N bars] [turn bar] [play: the same N bars] [verdict bar]**. The backdrop never stops inside a run.

1. **Count-in** (the first lap) **or the previous lap's verdict bar.** One bar of 4 beats at every tempo (`bCountIn`; SPEC-TIME-DEPTH §3.1a, owner 2026-12-18).
   - **One mic capture is opened for the whole run** and sliced by timestamps (§6.1, red team R9). It is never re-opened per window, and it never stops on its own silence timer.
   - This bar is the **backdrop leak calibration**: `BleedGate.calibrate` (`engine/bleed.ts`) takes the frames while the backdrop sounds and the learner is silent.
   - It is also the decay rest: the piano's last note dies before the mic listens.
   - **The sing phase starts here.** From the start of this bar to the end of the sing window, **any MIDI note-on, or CC64 ≥ 64, voids the round** ("Keys were played: sing first, then play").
   - A key or the pedal still held when this bar starts is a void too ("Lift the keys and the pedal before singing").
2. **Sing window**, the level's length (§4) on the backdrop.
   - The phase mark reads **Sing**. The mic is the voice (see §6.1 on forcing the mic while MIDI is on). Click blanking uses the calibrated latency.
   - Frames are attributed to the line up to **the calibrated output latency + 150 ms** after the window's end (**guess**). A learner on 170 ms Bluetooth hears the bar late and sings late, and the last note must not be cut off.
3. **Turn bar** (one bar; the backdrop holds the last chord or the drone):
   - The sung frames become a line (§6.2), and the anti-degenerate rules run (§4.2).
   - Segmentation and D1–D9 have a full bar to finish. Nothing has to fit in a gap.
   - If the line fails a rule, or no voice was heard, the play window does **not** open. The turn bar shows one diagnostic line, and the next bar is a **retry**: a new sing window, with no count-in (3.3).
   - If the line passes, the turn bar shows **Play** with a one-beat cue.
4. **Play window.** The backdrop repeats **the same bars** (the same chords in the same place, the same seed), so the played line sits on the harmony it was sung over.
   - The mic is not graded in this window.
   - Stage a: free time inside a window of 2× the sung length.
   - Stages b–c: on the click, in those bars.
5. **Verdict line** (one line, diagnostic-feedback), over the verdict bar. That bar is step 1 of the next lap.

**Nothing of the sung line is shown or played back before the play window** (§3.4). The learner plays from what they hear inside: that is the skill.

### 3.3 Retries

| Cause | Line (en) | Counts as |
|---|---|---|
| No voice heard (no voiced frames, or under the tracker's level) | "No voice heard: sing a little louder" | nothing (no lap, no life, no XP) |
| A note-on or the pedal in the sing phase (§3.2 step 1) | "Keys were played: sing first, then play" | nothing |
| A key or the pedal still held when the sing phase starts | "Lift the keys and the pedal before singing" | nothing |
| Too many unclear notes: more than 30 % of the line's notes ambiguous (§6.2; **guess**) | "Some notes were unclear: sing a little steadier" | nothing |
| A rule in §4.2 failed | the rule's own line, for example "Only 2 different notes: use at least 3" | nothing |

- A retry opens the next sing window on the click, with no tap.
- **3 retries in a row** in one lap: the run pauses on one line ("Let's try a shorter line?"), with two small buttons, **Shorter** (one level down for this run, no record change) and **Go on**.
  - This is the one place a run stops for a tap. It ends a loop that hands-free play cannot get out of.
- **6 retries in one run** (**guess**; red team R8): the run ends with "Let's stop here: a shorter line next time". The laps already played keep their XP. The run is **not counted** for a clear, and it is never shown as a fail.
- The Why? link under a rule line shows the sung line on a small staff, with the broken rule marked (§3.4).

### 3.4 The take screen

Built only from an approved mockup (CLAUDE.md). This is a description for the mockup, not a design. It uses the existing take-screen language (exercise-fits-one-screen, minimal-app-buttons, one-line feedback).

- **Top line:** "Sing Your Line · Level 3 · b · E♭".
- **Input chips** (small, always on screen): **mic = your voice** and **keyboard = MIDI**. Together with the brief page, these state O5 on the screen.
- **Phase strip:** Sing · Play (Together shows one lit mark: Sing + play). A now-cue on the click (PulseNotes), with the backdrop's chord symbol from L1.
- **Sing:** a mic level ring and a live trace of the learner's own pitch. It has no target lanes, because there is no target.
- **Play:** the keys the learner plays light up. The sung line is **not** shown.
- **Verdict:** one line, then the next count-in.
- **Why?** (after a miss or a rule line only): one staff with the sung line (as heard, by note name) and the played line under it. The first difference is marked, with a legend for the marks (symbol-legend).
- **Span chip:** "Longest line today: 7 notes (best 9)".
- **Icons:** Stop, and (stage d only) Test bleed again.

Display gate: at least one Hebrew and one English screenshot at 390 px and at 320 px, using the longest strings, reviewed region by region (critical-screenshot-review, text-fits-buttons).

## 4. Levels and stages

### 4.1 The level table L0–L8

**Columns:**
- **Len:** the sung line, and so the played line. The sung window is fixed in bars. The note bounds are min–max notes.
- **Backdrop:** what the band plays, from the existing players only (§6.4).
- **Notes:** the note set the line must come from (rule D5).
- **Intervals:** what is allowed, and what is **required** at least once (rule D6).
- **Rhythm:** the grid the sung line is read on, and the freedom allowed.
- **Tempo:** stage b start → stage c target (♩). Every value is a **guess**.
- **Span:** the widest the line may reach, in semitones, measured on the sung line.
- **Match:** how strictly the played line must equal the sung one (§6.3).

| L | Len | Backdrop | Notes (D5) | Intervals | Rhythm | Tempo | Span | Match |
|---|---|---|---|---|---|---|---|---|
| **0** | 3 notes, 1 bar | **drone**: tonic + 5th (`Drone.tsx`) | degrees 1–5 of the major key | steps and 3rds | one note a beat (beats 1–3), beat 4 rest | 60 → 72 | ≤ 7 | note names, in order |
| **1** | 4–5 notes, 1 bar | **one chord**: I triad vamp, half-note hits | the major scale | steps and 3rds; **one 3rd required** | quarters, one half note or rest allowed | 63 → 76 | ≤ 9 | names, in order |
| **2** | 5–8 notes, **2 bars** | one chord: i minor or I maj7 vamp (comping) | major or natural minor scale | + 4ths and 5ths; **one leap ≥ 4th required** | quarters and halves, rests anywhere | 66 → 84 | ≤ 12 | names, in order |
| **3** | 6–10 notes, 2 bars | **ii–V–I major** (ii–V \| I) | the scale; chord tones on beats 1 and 3 | + 6ths | **+ straight eighth pairs** | 72 → 92 | ≤ 12 | + **contour** (every move in the sung direction) |
| **4** | 6–12 notes, 2 bars | ii–V–I major and **minor** (ii–V–i) | the scale + **chromatic approach notes** (a half step into a chord tone) | + 7ths; **one approach note required** | + anticipations (start off the beat) | 76 → 100 | voice range | + **rhythm, loose** (onset within ⅓ beat) |
| **5** | 8–14 notes, 2 bars | ii–V–I in both modes, + I–vi–ii–V | + approach notes on any chord | as L4; **the line ends on a chord tone of the last chord** (D7) | **swing eighths** | 80 → 112 | voice range | + **rhythm** (onset within ¼ beat) |
| **6** | 10–20 notes, **4 bars** | **12-bar blues**, one 4-bar segment at a time | + blue notes (♭3, ♭5, ♭7 over a dominant) | + octave; chromatic between chord tones | + triplets | 88 → 120 | voice range | names, contour, rhythm |
| **7** | 12–24 notes, 4 bars | jazz blues with ii–Vs; rhythm-changes A (4-bar segments) | + tensions 9, 11 and 13 on a dominant; enclosures | any; **one enclosure or tension required** | the phrase may start anywhere in the bar | 96 → 132 | voice range | + **register**: one octave shift for the whole line, so exact intervals |
| **8** | 12–28 notes, 4 bars | **a standard's changes**, 4-bar segments (`standards.ts`, changes only, never a melody) | + altered tensions on V | any | free: 8ths, triplets, rests, any start | 104 → 144 | voice range | names, contour, rhythm, register |

**Keys:** each level uses **the Improvise key set of the same level** (`K_I(L)` from the Improvise ladder, the shared key rotation). There is no own key list. The key turns every lap. The backdrop's tonic is placed in the voice range with `singTonic`.

**Why these rows** (all **guess**, to calibrate):
- The length steps follow O3 (3 notes → 2 bars → 4 bars).
- The backdrop order follows O3 (drone → one chord → ii–V–I → blues), then the Improvise ladder's own forms at L7–L8.
- The interval order follows O3 (steps → leaps → chromatic), and its order matches the Improvise · lines ladder (approach notes before enclosures, blue notes with the blues).
- Matching gets stricter only after the line itself is long enough to need it.

### 4.2 The anti-degenerate rules on the sung line

The sung line is checked **before** the play window opens (§3.2 step 3). The rules apply to the line after §6.2 has turned the voice into note names. The first rule that fails gives the one line.

| # | Rule | Value by level | Why | Line when it fails (en) |
|---|---|---|---|---|
| **D1** | Length inside the level's bounds | §4.1 Len | O3: a set length. A shorter line asks less hearing; a longer one runs past the window. | "Too short: 2 notes, the line needs 3" / "Too long: fit it in 2 bars" |
| **D2** | Distinct pitch classes ≥ `minDistinct(L)` | L0: 2 · L1: 3 · L2–L3: 4 · L4+: min(5, ⌈n/2⌉) | O3. Without it a line can be one or two notes, which needs no hearing. | "Only 2 different notes: use at least 3" |
| **D3** | No run of the same note longer than **3** (`MAX_SAME_RUN`, O3's "at most 2 repeats in a row" read as the note plus 2 repeats) | every level | O3. Repeated notes test the rhythm, not the ear. | "One note 4 times in a row: move after 3" |
| **D4** | Direction changes ≥ `minTurns(L)` | L0–L2: 1 · L3–L5: 2 · L6+: 3 | O3. A straight run up or down is the fingers' habit (a scale), not a heard line. | "The line only goes up: turn at least once" |
| **D5** | Notes inside the level's set (§4.1 Notes). An ambiguous sung note (§6.2) counts as inside when either neighbour is. | §4.1 | O3. Keeps the line musical over the backdrop, and stops random notes passing as "free". | "Note 4 is outside the scale: keep to C major" |
| **D6** | The required interval or device of the level (§4.1, the bold "required") | L1+ | The interval axis of O3 has to rise, or a learner can stay on steps forever (challenge-rises-without-rank). | "Add one leap of a 4th or more" |
| **D7** | From L5, the last note is a chord tone of the last chord | L5+ | Galper: hearing ahead to a resolution point (V). | "End on a chord tone of C7" |
| **D8** | **Not a repeat:** the line's **interval-and-rhythm** hash (scale degrees relative to the key, so it is transposition-invariant; red team R11) differs from the last 5 lines of this player at this level | every level, L0 included. The L0 pool (3 notes from 5 degrees under D2–D4) has over 40 shapes. | key-session-must-develop ("never the same take twice"). Stops singing one memorised shape in every key. | "Same line as before: sing a new one" |
| **D9** | **Span** inside the level's cap (§4.1 Span) | L0–L3 (voice range from L4) | Keeps L0–L3 small, and a wide jump at L0 is more likely a tracker glitch than a line. | "Too wide for this level: keep it within {n} semitones" |

**Sung-tempo ceiling** (red team R6): the shortest sung note value at the level's tempo is never under **0.2 s** (**guess**). The segmenter needs 0.14 s plus an attack, and fast sung lines are vocal agility, not hearing (ABE §7.4).
- So L6 triplets are allowed only while ♩ ≤ 100, and L5–L8 eighths only while ♩ ≤ 150.
- Above that, the sung line uses the next longer value, and the tempo still rises.

**D1 tolerance:** at L2+ the note bounds already give a range. At L0–L1 the count is exact, and a fused repeat is prevented by the segmenter's re-attack split (§6.2).

**What a fail does:**
- One line, then a retry (§3.3).
- **Never** a miss, a lost life, a zero or a bare "wrong".
- No XP. Nothing written, apart from the rule counter for the coach (§7.2).

### 4.3 Stages inside every level (owner rule: levels **and** steps inside a level)

| Stage | Sung half | Played half | Opens | Clears |
|---|---|---|---|---|
| **a · Free play** | on the click at the start tempo (owner 2026-12-03: no rubato in singing) | **free time**. Rhythm is never graded here, even at L4+. Names, contour and register follow the level. | on reaching the level | a run ≥ `B_CLEAR` 80 % accuracy in 2 of the last 3 runs (the `gameTiers` clear rule) |
| **b · In time** | on the click, start tempo | on the click, in the next bars, at the start tempo; everything in the level's Match | after a | the same |
| **c · At tempo** | on the click; each clean lap adds `B_BOOST_BPM` (max `B_BOOST_MAX`) up to the level's target | on the click | after b | the same, with the run ending at or above the target tempo. **Clearing c clears the level** and opens the next level at a. |
| **d · Together** (top) | sung **and** played at once | – | after c of the same level, **and** a route that passed the bleed self-test (§5.2) | the same rule. A badge (§7.1). It never gates the next level (Q4). |

**Inside a stage the challenge still rises** (challenge-rises-without-rank):
- the tempo boost per clean lap;
- the span chip (the longest clean line, in notes from L0–L1 and in bars from L2);
- D8, which forces new material every lap.

## 5. Bleed: the backdrop and the piano into the mic

### 5.1 Stages a–c (sequential)

| Source | When | Guard (all existing code or ABE rules) |
|---|---|---|
| **The backdrop** (app audio) | during the sing window | `BleedGate`: the leak is calibrated in the verdict bar, and frames on a sounding pitch (±35¢, exact octave) under `loudFactor` (2.5×) the leak are dropped. Two changes keep sung chord tones, which D5 and D7 ask for (red team R7): (1) **`playing` is time-varying**: the notes the backdrop sounds at each frame, following the chart's chords, not one static list; (2) **during the sing window the backdrop is voiced an octave or more below the singer's low note** (`voiceRange.low`). A sung chord tone is then never in the same octave as a sounding note, so the exact-octave gate never drops it. A one-time headphones hint is offered in a–c too. |
| **The piano** (its speakers, from the previous play window) | the start of the sing window | (i) a one-bar verdict rest before every sing window (§3.2 step 5); (ii) keys and pedal up at the window's opening (MIDI state); (iii) onsets must rise from silence, so frames whose energy only decays from the window's start are dropped (ABE §7.2 iii). |
| **The piano during the sing window** | – | impossible: any note-on voids the round (§3.2). |

In a–c, bleed cannot pass a silent learner. The sung line is the learner's own, so bleed could only add or remove notes, and D1–D9 then send it back as a retry. The risk is wasted laps, not wrong credit.

### 5.2 Stage d, Together

Here the piano sounds **the same pitches** the voice should sing, so any bleed would grade a silent learner as singing. Guards:

1. **Bleed self-test** (ABE §7.2 step 3 (i), adapted to the instrument as the source). It runs **at the start of every Together run**, not once per route.
   - Headphones on a digital piano's jack are physical. Unplugging them changes no output tag (the owner's ES920 over Bluetooth), so a stored result cannot be trusted (red team R1).
   - Screen: **"Play low C, middle E, high G, loud. Don't sing."** That is three registers at forte, with the backdrop sounding as in the run (red team R2). It takes about 4 s.
   - MIDI gives the pitches and their times. The mic captures in parallel.
   - If the tracker reads back **any** played pitch (≥ 1 of 3, by name, ±65¢, inside the note's MIDI span), the route **bleeds**.
   - **A bleeding route keeps stage d closed for this run**, with **"Together needs headphones: the mic hears the piano."** Headphones on the piano's own jack mute its speakers (the owner's ES920 and most digital pianos).
2. **Runtime guards while singing together** (silent-learner defence in depth):
   - **(a) Gate:** a `BleedGate` whose `playing` is the notes held by MIDI **plus** the backdrop's sounding notes at each frame. Frames on those pitches under the leak gate are dropped.
   - **(b) Decay signature:** a piano note's energy peaks at its MIDI note-on and only decays. A sung note does not follow the key's attack. Frames on a held pitch whose RMS envelope **only decays from the note-on** (no rise and no sustain within ±3 dB over 150 ms; **guess**) are dropped as bleed. This is ABE §7.2 iii applied per note.
   - **(c) Lap rule:** a lap whose sung windows matched **every** played note **and** all show the decay signature is void, "No voice heard". It is never a pass.
3. **Residual risk:** headphones unplugged mid-run on a loud piano might pass a lap through (a)–(c). At stake are only game XP (≤ 25 a game) and the Together badge, never a level. The next run's self-test closes d. Accepted.

**How the voice is graded in Together:**
- The **played line is the reference** (MIDI is exact). The voice must sing what the hands play.
- **The reference line is monophonic:** the **highest** note at each onset. Note-ons within 40 ms are one onset (**guess**). A left hand below is allowed and is not sung (red team R12).
- `gradeSungWindows(frames, targets = the reference line, grid = { zero, onsets, beat } from the MIDI onsets, tolCents = rule.passCents, { octaveFree: rule.octaveFree, ownTuning: rule.ownTuning })`, with `rule = sungRule('ear')`.
  - The options must be passed. Without them the grader is strict-octave with no own tuning.
  - This is the one window grader, under the Ear sung rule: ±65¢ by note name, any octave, the take's own tuning removed.
  - A note counts when its window is ≥ 35 % voiced and the voiced frames match by name (SPEC-SUNG-TIME §4.3, unchanged).
  - In-time share is not used, because the grid is the learner's own playing.
- **A lap passes** at ≥ 75 % of the played notes sung (`B_LAP_PASS`). Fast lines are hard to sing note for note, and a hum that follows most notes is the skill.
- **The played line** (the reference line) must also satisfy D1–D9 for the level, checked after the lap. A degenerate played line gives the same retry line.
- **Missing voice** (< 1 voiced window): "No voice heard", which is a retry, not a miss.

## 6. Engine: reuse, one path, no parallel layer

### 6.1 What is reused (and the one small extension each needs)

| Concern | Existing code | Use here | Extension |
|---|---|---|---|
| Game registry | `GAMES2` (`Arcade.tsx`), `ALL_COURSE_GAMES.keys` (`ui/courseRows.ts`), `gameVerified` | one row each | none |
| The run (laps, lives, tempo boost, save / resume, result) | `engine/beginnerRun.ts` (`B_LAPS` 6, `B_LIVES` 3, `B_LAP_PASS` 0.75, `B_BOOST_BPM`, `B_CLEAR` 80, `matchLap`, `lapOutcome`, `BTarget.pcs`) | the lap = one round. The lap's **targets are built from the sung line** in the turn bar (other games build them before the lap). | **The real change** (red team R3): (1) `BGame` / `B_GAMES` gain `singline`; (2) `clampLevel` takes the game's range (1–6 today, **0–8** for a ladder game) and `BSave` gains `stage: 'a' \| 'b' \| 'c' \| 'd'`; `bWindow`, `bPoints` and `bResult` read the clamped level; (3) a lap's targets may be **filled late**, between the sing and the play window. The five beginner games keep their behaviour byte for byte. |
| Game levels, clears, XP | `gameTiers.ts` (clear: 2 of the last 3 runs; no demotion; XP per right answer × `tierFactor` = 1 + 0.1 × tier index, ≤ 25 a game, ≤ 100 a day) | the clear rule and the XP caps as they are | the tier record allows a game to declare **its own ladder** (levels 0–8 × stages a–d) instead of pp–ff (Q2). It is a field on the same record, not a second store. **XP factor of a ladder level** = `tierFactor(tierAt(L × 5 / 8))`: L0 = 1.0 up to L8 = 1.5, the same span as pp–ff, so game XP stays comparable. |
| Mic capture | `BrowserPitchCapture` (`speech/pitchCapture.ts`), `pitchCaptureFor` (`ui/Flight.tsx`) | the voice | `pitchCaptureFor(s)` returns the MIDI capture whenever `midiInput` is set. Add `pitchCaptureFor(s, { voice: true })`, which always returns the mic capture. MIDI notes come from the MIDI input as in every MIDI take. **One capture per run**: opened at Start with explicit `maxMs` (the run's length) and `silenceMs` off, and sliced by timestamps. Not the defaults (4.5 s, 4 s). |
| "A MIDI keyboard is connected" | `activeMidiDevice` (`storage/deviceProfiles.ts`), `InputCheck` | O5's gate | **definition** (red team R14): an active MIDI input that has sent a note-on in 21–108 since it connected (the `InputCheck` touch), and is not a kit profile. It reads the connected device, not the `midiInput` setting. |
| Sung line from frames | `segmentNotes` (`engine/memory.ts`, already used by `gradeSungSequence`) | turns the sung frames into notes (start, end, fractional MIDI) | one option, `splitOnAttack` (red team R6): a new note also starts on an energy re-attack (+6 dB within 60 ms; **guess**) at the same pitch. That keeps "da-da-da" from fusing into one note. Default off, so `gradeSungSequence` is unchanged. |
| The Ear sung rule | `sungRule('ear')`, `EAR_PASS_CENTS` 65, `EAR_NEAREST_CENTS` 50 (`engine/sungRule.ts`) | own tuning removed, nearest semitone, octave-free (§6.2); the Together grade | none |
| Window grader | `gradeSungWindows` (`engine/sungWindows.ts`) | stage d only, with `octaveFree` and `ownTuning` passed (§5.2) | none |
| Played vs sung, stages b–c | **`matchLap`** (the run's own matcher: absolute beats against the click, `bWindow`), with the game's `BJudge` | targets = the sung notes moved to the play window's bars, `pcs` = the note's pitch class (two when ambiguous) | none. The judge compares pitch classes (and the register rule at L7–L8). Rhythm strictness is `bWindow`'s `slack` (loose 1.3, tight 1.0; **guess**). L0–L3 ignore timing inside the window (order only). |
| Played vs sung, stage a (free time) | `comparePhrase` (`engine/transcribe.ts`), which fits the player's own pulse: right for free time, wrong for the click (red team R4) | order and names only, `rhythm` ignored | one option, `octaveFree` (per note), for L0–L6. Its result maps to marks: matched = hit, `wrong` = wrong, unmatched target = miss, unmatched heard = wrong. |
| Backdrop | `Drone.tsx` (L0); `band.ts` `bandComping` / `comping` and `walkingBass` over a `ParsedChart` (L1–L8); forms from `improv/stageGen.ts` `stageForm` and `standards.ts` changes | the backdrop of each level | none: a 1- to 4-bar chart looped twice per lap |
| Backdrop bleed | `BleedGate` (`engine/bleed.ts`) | §5 | none |
| Output latency, output tag | `audio/outputDevice.ts`, the stored calibration | click blanking, the play window's grid | none |
| Voice range | `progress.voiceRange`, `singTonic` (`engine/singBack.ts`) | placing the key | none |
| Scale / chord sets, chord tones | `MODE_STEPS`, `chordScales`, `tensionsOf` (SPEC-VOICING-ENGINE) | rules D5–D7 | none |

**One sung grader in the app** (the owner rule this spec must keep):
- Stages a–c grade **no** sung pitch against a target. The voice is turned into a line by `segmentNotes` plus the Ear rule's tuning step. The hands are graded against it by the run's `matchLap` (b–c), or by `comparePhrase` in free time (a).
- Stage d grades the voice with `gradeSungWindows`, the same window grader the Ear and Voice courses use.
- **No new pitch tracker, segmenter, sung grader, band or run frame** is added.

### 6.2 From voice to line (stages a–c)

1. Take the sing window's frames after click blanking and `BleedGate`.
2. `segmentNotes(frames, { splitOnAttack: true })`, with its other defaults (min 0.14 s per note, 0.7-semitone jump). Scoops, consonants and a trailing breath drop out there.
3. **Own tuning:** the median offset of the notes from their nearest semitone is removed. This is the Ear rule's `ownTuning` step. A **sliding** median over the last 3 notes is used when the line drifts more than 50¢ end to end (**guess**), so a singer going slowly flat keeps their note names.
4. **Note names:** the nearest semitone (`EAR_NEAREST_CENTS` 50).
   - A note within **15¢ of the half-way point** (**guess**) is **ambiguous**: it keeps both neighbours.
   - In §4.2 and §6.3 either neighbour counts. That is the "intonation not graded strictly" of O4.
   - More than 30 % ambiguous notes is a retry (§3.3). This stops a deliberately vague line from passing on "either neighbour".
5. **Rhythm:**
   - The targets keep **the sung onsets as sung** (minus the calibrated latency), moved to the same place in the play window's bars. They are **not** snapped (red team R5).
   - Snapping to the level's grid is used only for the rules (D1 note count, D8 hash) and for the Why? staff. So swing and triplet lines need no grid guess for grading.

The result is the line, with names (`pcs`, two when ambiguous), register and onsets. It becomes the lap's `BTarget`s.

### 6.3 Played vs sung (the lap verdict)

Stages b–c: `matchLap(lap, midiEvents, judge, …, bWindow(lap, slack))`. Stage a: `comparePhrase(line, midiNotes, bpm, { octaveFree })`, mapped to marks (§6.1). The level's Match column sets the judge:

| Match | octave-free judge | contour (checked on matched pairs) | timing (`bWindow` slack) | register |
|---|---|---|---|---|
| names, in order (L0–L2) | yes | no | off | no |
| + contour (L3) | yes | each move goes in the sung direction | off | no |
| + rhythm loose (L4) | yes | yes | loose (⅓ beat) | no |
| + rhythm (L5–L6) | yes | yes | tight (¼ beat) | no |
| + register (L7–L8) | no: one shift for the whole line (today's default) | implied | tight | yes |

- Stage a always runs with `rhythm: 'off'`.
- Every sung note is a target: hit, wrong or missed (the shared run's `BMark`). An extra played note is **wrong**.
- **Lap passes:** ≥ 75 % hit (`B_LAP_PASS`). **Clean lap:** every note hit and no extra (tempo boost).

### 6.4 Backdrop details

- L0: tonic and 5th, held (`Drone.tsx`) with the click.
- L1–L8: a 1-, 2- or 4-bar chart from the level's forms, comped by `bandComping` in the level's feel (swing from L5; straight before), with `walkingBass` from L3. L0–L2 have no bass, to leave room for the voice.
- **The sing pass and the play pass are the same bars.** The chart is rendered once and looped, with the same seed, so the voicings are identical too.
- Volume: the backdrop runs at the existing band level −6 dB during the sing window (**guess**), to keep the leak small. The ducking already exists in the band mixer.
- **All backdrops are rules, never composed music** (no-claude-composed-music): drones, Roman-numeral vamps, the blues and the standards' changes only.

## 7. Rewards and measurement

### 7.1 Rewards (games: span, badges and XP only; never Path)

- **XP:** the `gameTiers` rule as it is: per hit note × the level's factor, ≤ 25 a game and ≤ 100 a day. It goes to the league through the one XP path. Retries (§3.3) give none.
- **Span:** the longest clean line, per level and stage, shown on the tile and the chip. It is shared with nothing else (the game owns it).
- **Badges:** three new measured badges inside the existing family list of SPEC-BADGES (one family, not a new one; family TBD in the build, Q6):
  - "Sang it, played it" for clearing L2;
  - "Hear it inside" for clearing L5;
  - "Together" for clearing stage d at any level ≥ 3.
- **Never:** a Path step, a sub-area take, a level, a promotion round, an Ear or Voice trial, or a course rating.
  - The sung line is the learner's own material, so its difficulty is not controlled, and no level could be read from it honestly.
  - This follows the zoom-out decision (games never tick Path).

### 7.2 What is stored

Per lap, in the game's own run log, through the shared run's save:
- level, stage, key, tempo, `outputTag`, the `bleeds` flag (stage d);
- the sung line: pitch classes, register, onsets, ambiguous flags;
- the played notes;
- the marks (hit, wrong, missed), clean or not;
- the retry causes (D1–D9, no voice, keys).

Per player, on the game's record:
- level and stage cleared, best span per level and stage;
- **match rate** = hit notes ÷ sung notes over the last 20 laps;
- the **rule-fail counts** by rule.

**Which skill it feeds:**
- **None of the measured sub-areas** (7.1).
- It feeds its own game record. Two **shadow** signals are logged for the §10.3 review:
  - the match rate by level;
  - the correlation of the match rate with the learner's By ear `melodic` and Improvise `lines` ranks.
- **Coach line, no gate:** when D8 or D4 fails 3 laps running, the next brief says "Hear the line before you sing: wait one beat". When the match rate stays under 60 % for 2 runs (**guess**), the next run starts one level lower, only if the learner taps **Shorter** (never automatic).

## 8. What stays of AUDIT-BY-EAR §7 (O1)

| ABE §7 part | Instrument courses (keys, guitar, bass) | Ear course |
|---|---|---|
| The hear → sing → play pair in By ear (§7.2), its variants (bass line, chord tones, guide tones, transpose, Inside) | **dropped** | **stays**: the `sing-play` item in Ear Melody, the play part on the Ear answer surface, the placement fallback (§7.2 "The Ear course") |
| The `sing` sub-area "Sing & play", credit-only (§7.3), its ladder (§7.4), the Sing first toggle | **dropped**. It was never built (grep: no `singFirst` and no `sing` sub-area in `src/`). | n/a |
| Block R pair runs and alternate-session pairs (§7b.2, §7.8 Q7) | **dropped**. Block R runs plain mimic only. | n/a |
| The `pair = true` composition rule for By ear passes (§7.5) | **dropped** (no pairs) | n/a |
| Cross-course credit from By ear pairs to Ear and Voice (§7.5 tables) | **dropped** | Ear's own sung items keep their Ear readiness rule |
| The Ear sung rule, octave folding, hum, whistle, the voicedness condition for Voice credit (§7.5) | reused here only as **tools** (§6.2, §5.2), with no credit | **stays** |
| The bleed self-test (§7.2 step 3) | **reused** in §5.2, with the instrument as the source | stays |
| Copy keys `sing.*` (§7.9) | the instrument-course keys are not built. The game has its own keys (§12). | the keys Ear uses stay |
| ABE §4 By ear stages (hear → play) | **unchanged** | unchanged |

## 9. Courses and inputs

### 9.1 Courses (checklist 7)

| Course | Applies | Why |
|---|---|---|
| **Keys** | **yes** | a MIDI keyboard is the input (O5) |
| **Guitar, bass** | **n/a now** | They have no MIDI as a rule, and the mic cannot separate a sung half from a played one (O5's reason applies unchanged). **Follow-up:** with a MIDI pickup (hex pickup or MIDI guitar) the same engine runs with no change behind the same "MIDI connected" check, and the game would list under their Improvise place too. A mic-only path would need a voice / instrument classifier (SPEC-VOICE-PHONATION, not built). It is listed as an idea, not a plan. |
| **Voice** | **n/a** | There is no instrument half to grade against the line. The Voice Improvise place (scat) already sings over changes. **Follow-up:** §6.2 (voice to line) and D1–D9 could later check a scat line's variety. That would be a separate spec, not this game. |
| **Ear** | n/a as a host | Ear keeps its ABE §7 sung items (§8) |
| **Drums** | n/a | no pitch |

### 9.2 Inputs (checklist 9)

| Input | What happens |
|---|---|
| **MIDI keyboard + mic** | the full game; stage d also needs a non-bleeding route (§5.2) |
| MIDI, mic refused or missing | closed: "The mic hears your voice: allow it to play" |
| Mic only (acoustic piano, or a digital piano without MIDI) | **closed** (O5): "This game needs a MIDI keyboard: the mic hears your voice, the keys come in by MIDI." No guessed level, nothing shown as 0. |
| On-screen keys | closed. Tapping a screen is not hands-free, and like the beginner-run games a level is cleared only on the real instrument. |
| No MIDI, no mic | closed (the no-MIDI brief page, §2.1) |
| MIDI lost mid-run | pause, lap discarded (not a miss), resume (§2.1) |
| Bluetooth headset mic (its own latency) | the input latency of the mic route is calibrated like the output. With none stored, the existing calibration runs first. |

## 10. Modules, journeys and the sub-area path

### 10.1 Module table (checklist 8)

| Module | `singline` | Why |
|---|---|---|
| Keys Improvise place | **yes** (home tile) | O2 |
| Keys games list | yes (the same route; Q1) | one registry |
| Key session (by key), by topic, daily workout | **no** | it is a game; games never enter the measured modules (zoom-out) |
| Level test, promotion rounds | no | no level is read from it (§7.1) |
| Licks, Encore, piece coach, My song | no | learned material; a sung learned lick is memory, not hearing |
| Teacher view | the game row of the teacher's games column: level · stage, match rate, best span. Shown only for a student who has played it. A student with no MIDI keyboard gets no empty row. | – |

### 10.2 Journeys (checklists 10–14)

- **Day 1, a beginner** (Improvise · lines Level 0):
  - The game opens at **L0 · a**. Brief: "Sing 3 notes over the drone, then play them."
  - The tile shows "Start: 3 notes", never "0".
  - The first verdict always names what happened: "You played your 3 notes ✓", or "Note 2: you sang E, played F".
- **Placed high:** the game opens at the player's Improvise · lines level, one lower while that rank is provisional. This is the `gameTiers` opening rule with the main skill = Improvise lines. The player may pick any lower level and one level above.
- **Returner (2 weeks, 3 months):** level, stage and span are kept (achievement memory). After a 14+ day gap, the first run starts at stage b at 90 % of the last tempo (**guess**; the warm-up rule). After it, the normal stage resumes.
- **Reload, Back, offline mid-run:**
  - The shared run's save / resume keeps the lap index, the lives and the tempo (never-lose-progress).
  - A lap cut between the windows is discarded, not a miss.
  - Pitch tracking and MIDI are on the device, so the game works offline. XP syncs later.
- **Switching device:** the game record syncs with progress. The bleed test is per device route, so it runs again on the new device.

### 10.3 "If it proves itself": becoming an Improvise sub-area (O2)

The owner decides. These numbers are brought to him after **4 weeks** of use (**guess**):
1. **Use:** the owner played it in ≥ 3 sessions a week for 3 of the 4 weeks.
2. **Learning signal:** the match rate at a fixed level rises across sessions (first 5 runs against last 5).
3. **Not a copy of By ear:** the match rate correlates with By ear `melodic` at under 0.8. If it is above, it measures the same thing, and the game stays a game.
4. **Gradeable as a sub-area:** a fixed-material variant exists (for example "sing a line with these 3 required notes"), because a sub-area needs controlled difficulty, which a free line does not have.

Until then: no sub-area id, no `creditOf` path, nothing in `PIANO-SUBAREAS.md`.

## 11. Spec check (`.claude/skills/spec-check`)

**Step 0, the resolution gate.**
- `churn.py 7` says **DIMINISHING RETURNS** for re-opened rules. This spec re-opens **no** level, pass or tempo rule. Every pass number is an existing constant (`B_LAP_PASS`, `B_CLEAR`, the `gameTiers` clear rule, `EAR_PASS_CENTS`).
- **Learner-facing delta:** no change to any level, sub-area or Path. It adds a game of about 4–8 minutes a run.
- **Cost:** about 10–14 agent-hours:
  - the run's late targets;
  - `pitchCaptureFor` voice mode;
  - the `comparePhrase` options;
  - rules D1–D9;
  - the voice-to-line step;
  - the backdrop loop;
  - the bleed test and stage d;
  - the screen, copy and tests.
  - Test files touched: `beginnerRun`, `comparePhrase` / `transcribe`, `gameTiers` and new `singLine` tests.
- **Safety net:** nothing downstream depends on it (no credit), so its thresholds can be imprecise.

**Checklist answers:**

| # | Answer |
|---|---|
| 1 Evidence unit, clean | the lap: ≥ 75 % of sung notes played is a pass, all of them with no extra is clean (§6.3). Per level, the Match column. |
| 2 Pass rule | the game clear rule (2 of the last 3 runs ≥ 80 %). There are no sessions and no cold gap, because it moves no level. The frozen pass rule is untouched. |
| 3 Memory vs skill | the line is the learner's own, and D8 forbids repeating one of the last 5. It is not credited to any skill, so freshness decay is n/a. |
| 4 One engine | no `creditOf` path (§7.1). The game levels use `gameTiers`, with one optional ladder field (Q2). |
| 5 Ready → round → level | n/a, a game. Stage and level clears as §4.3. |
| 6 Challenge rises | the tempo boost per clean lap, the span, D6's required interval per level, D8's new line every lap. |
| 7 Courses | §9.1 |
| 8 Modules | §10.1 |
| 9 Inputs | §9.2, MIDI-only (O5) |
| 10–14 Journeys | §10.2. Teacher: §10.1. |
| 15 Gaming | table below |
| 16 Wrongly held back | table below |
| 17 Constants | the list below; every one is a **guess** to calibrate on the two calibration accounts and the owner's ES920 route |
| 18–19a Display | §3.4 display gate; mockup first |
| 20 No two layers | §6.1: no new tracker, segmenter, sung grader, band, run or tier store. ABE §7's unbuilt parts are dropped, not left beside this. |
| 21 Amendments | §13 |
| 22 Owner principles | hands-free-practice, timing-cue-always, singing-timing-first (sung on the click), sung-time-spec, no-discouraging-zeros, never-bare-not-yet (each retry names the rule), diagnostic-feedback, practice-feedback-short, exercise-fits-one-screen, minimal-app-buttons, text-fits-buttons, symbol-legend, zoomout (no Path), unified-engines, no-two-layers, no-claude-composed-music, us-copyright-law (backdrops are rules and changes only), key-session-must-develop (D8), challenge-rises-without-rank, never-lose-progress, device-settings (bleed and latency per route), owner-setup (170 ms Bluetooth), pass-rule-freeze (no rule touched), course-priority-order (piano first) |

**Gaming (checklist 15):**

| Attempt | Result |
|---|---|
| Play the line on the keys while "singing" | void (MIDI note-on in the sing window) |
| Play it twice on an acoustic piano into the mic | impossible: MIDI-only (O5) |
| Sing nothing, then play | "No voice heard", a retry, no XP |
| Hum one or two notes every lap | D2, D3, D4 |
| Sing the same easy line every lap | D8 |
| Sing a straight scale run | D4 (turns), D6 (a required leap from L1) |
| Sing a 3-note line at L5 | D1 |
| Farm XP with retries | retries give no XP; the daily XP cap is 100 |
| Piano bleed in Together | the self-test at every Together run closes d on a bleeding route; the runtime gate plus the decay signature drop bleed frames (§5.2) |
| A deliberately vague, mumbled line | > 30 % ambiguous notes is a retry (§6.2) |
| One memorised shape sung in every key | D8 hashes degrees plus rhythm, so it is transposition-invariant |
| A second acoustic instrument into the mic during the sing window | not detected (no voicedness detector, ABE R7). **Residual risk:** only game XP (≤ 25 a game) is at stake, and there is no credit. Accepted. |

**Wrongly held back (checklist 16):**

| Learner | What happens |
|---|---|
| Weak pitch matching | own-tuning removal, a sliding median on drift, ambiguous notes accept either neighbour (§6.2). The hands are graded against what the voice produced, so a "wrong" sung note is still the target. |
| Narrow range or a changing voice | the key is placed by `voiceRange`, any octave counts until L7, and L0–L3 span caps are small |
| Can't sing fast lines | the sung tempo is the level's; stage a plays free; Together needs 75 %, not every note |
| Hums instead of singing | accepted (pitch only) |
| No MIDI keyboard | the game is closed, by owner decision. Nothing else in the app depends on it, so nobody is held back in any level. |
| Tracker octave error on a low voice | pitch class only up to L6. At L7–L8 the register rule uses one shift for the whole line, so a constant octave error is harmless. A single mid-line octave flip there reads as a miss (Q7). |

**Constants (all guess):**
- the §4.1 lengths, spans and tempos;
- `minDistinct`, `MAX_SAME_RUN` 3, `minTurns`, the D8 window of 5;
- the 15¢ ambiguity band, the 50¢ drift trigger;
- the bleed-test hit count (1 of 3), the decay-signature window (±3 dB over 150 ms), the −6 dB backdrop duck;
- the 0.2 s sung-note floor, the re-attack split (+6 dB in 60 ms), the 30 % ambiguous cap, the latency + 150 ms attribution, the 40 ms onset grouping, the `bWindow` slacks 1.3 / 1.0;
- 3 retries to the pause, 6 retries a run;
- the 60 % coach line;
- the 90 % returner tempo;
- the 4-week review numbers.

Calibration:
- **Sim:** a lap simulator with the real `beginnerRun` functions, for three learners: hands match p = 0.3, 0.5 and 0.9 per note, and a singer whose drift is 0, 30 and 80¢. Gate: p = 0.3 clears a stage in ≤ 0.1 of the sims, p = 0.9 in ≥ 0.9.
- **Live:** 2 weeks on the owner's ES920 route and the two calibration accounts.

**Adversarial simulation (step 2):** no sub-area level or tempo **rule** is created or changed. The game's level clear is the existing `gameTiers` rule, simulated in its own tests. The lap sim above is the build's check for the new parts.

**Red team (step 3):** see §11.1.

**Sessions-not-days does not apply** (red team R15). The clear rule can be met in one sitting because it moves **no** level, sub-area or Path step: sessions-not-days governs measurement that moves a level. A game clear only opens the next game level, like every game today.

**Tracker-noise sim** (added by R15): the same lap simulator, with synthetic sung frames (`syntheticFrames`, `engine/sing.ts`) at drift 0, 30 and 80¢, vibrato ±40¢, and 10 % octave-error frames.
- Gate: a learner whose hands play exactly what was meant clears in ≥ 0.9 of the sims at drift ≤ 30¢, and ≥ 0.75 at 80¢.
- Below that, the ambiguity band and the sliding median are tuned before the build ships.

### 11.1 Red team, round 1 (fresh-context agent, 2026-12-18): 15 findings, all fixed

| # | Sev | Finding | Fix |
|---|---|---|---|
| R1 | blocker | In Together, a route that went bad after a clean self-test (headphones unplugged, no output-tag change on a physical jack) would pass bleed as voice: `BleedGate` keeps frames louder than the tiny stored leak | the self-test runs at the start of **every** Together run; runtime decay-signature drop; a lap whose every match shows the decay signature is void; residual risk stated (§5.2) |
| R2 | blocker | The self-test passed partial bleed (2 of 4), at one register and soft, without the backdrop | any 1 of 3 fails; three registers at forte; the backdrop sounding; the gate includes the backdrop notes (§5.2) |
| R3 | blocker | L0–L8 × stages does not fit `beginnerRun` (`clampLevel` 1–6, `BSave.tier`, `tierFactor`) | the real change is listed: `BGame`, clamp range 0–8, `BSave.stage`, late targets, XP factor mapping (§6.1) |
| R4 | major | `comparePhrase` fits the player's own pulse, so b–c would not be graded against the click; marks not mapped | b–c use the run's `matchLap` (absolute beats, `bWindow`); `comparePhrase` only in free-time stage a, with a mark mapping (§6.1, §6.3) |
| R5 | major | Ambiguous notes had no place in the target type; grid snapping undefined for swing / triplets | `BTarget.pcs` holds two pitch classes; targets keep the sung onsets, and snapping is only for rules and display (§6.2) |
| R6 | major | `segmentNotes` fuses repeats and drops fast notes | `splitOnAttack` option; a sung-tempo ceiling of 0.2 s per note; D1 exact only at L0–L1 (§4.2, §6.1) |
| R7 | major | The backdrop gate drops sung chord tones, which D5 and D7 ask for | `playing` is time-varying; the backdrop is voiced an octave below the voice in the sing window (§5.1) |
| R8 | major | Retry loops unbounded after "Go on" | 6 retries a run end it, uncounted, never a fail (§3.3) |
| R9 | major | Window timing vs latency; the capture re-opened per window with 4.5 s / 4 s defaults | one capture per run with explicit limits; latency + 150 ms attribution; a turn bar for the check (§3.2, §6.1) |
| R10 | major | MIDI void gaps (count-in, verdict bar, held pedal); `retry.held` missing in §3.3 | the void covers the whole sing phase from the verdict bar's start; a held key or pedal is a retry; the row added (§3.2, §3.3) |
| R11 | major | A vague line and a key-rotated memorised shape beat D5 and D8 | D8 hashes degrees plus rhythm (transposition-invariant); > 30 % ambiguous notes is a retry (§4.2, §6.2) |
| R12 | major | `gradeSungWindows` options not passed; no rule for chords or legato in Together | the options passed; a monophonic reference line (the highest note per onset) (§5.2) |
| R13 | minor | Contradictions: D8 at L0, D9 units, the 100 ms check, the no-MIDI page buttons | all settled (§4.2, §3.2, §2.1) |
| R14 | minor | "MIDI keyboard connected" undefined; the teacher row for students without MIDI | definition in §6.1; teacher row only after play (§10.1) |
| R15 | minor | §11.1 empty; sessions rule; no tracker-noise sim | this table; the sessions exemption and the tracker sim above |

Per the lean review process (max 2 spec rounds), round 2 runs only if the owner's answers change §3–§6.

## 12. Copy (every string)

`{n}`, `{m}`, `{k}`, `{a}`, `{b}`, `{x}`, `{y}`, `{key}`, `{chord}` are filled at run time. Hebrew uses the app's plural address. English area names and keys go in `<bdi>` isolates; no isolate holds a list.

| Key | en | he |
|---|---|---|
| `singline.title` | Sing Your Line | שרים ומנגנים |
| `singline.blurb` | Sing a line you hear inside, then play it. | שרים קו ששומעים בפנים, ואז מנגנים אותו. |
| `singline.brief.0` | Sing 3 notes over the drone, then play them. | שירו 3 צלילים מעל הצליל הממושך, ואז נגנו אותם. |
| `singline.brief` | Sing a {n}-bar line, then play what you sang. | שירו קו של {n} תיבות, ואז נגנו את מה ששרתם. |
| `singline.brief.together` | Sing and play the line together. | שירו ונגנו את הקו ביחד. |
| `singline.inputs` | Mic: your voice · Keys: MIDI | מיקרופון: הקול · מקשים: <bdi>MIDI</bdi> |
| `singline.needsMidi` | This game needs a MIDI keyboard: the mic hears your voice, the keys come in by MIDI. | המשחק צריך מקלדת <bdi>MIDI</bdi>: המיקרופון שומע את הקול, והמקשים נכנסים ב־<bdi>MIDI</bdi>. |
| `singline.needsMidi.short` | Needs a MIDI keyboard | צריך מקלדת <bdi>MIDI</bdi> |
| `singline.needsMic` | The mic hears your voice: allow it to play. | המיקרופון שומע את הקול: אשרו אותו כדי לשחק. |
| `singline.midiLost` | Keyboard disconnected | המקלדת התנתקה |
| `singline.phase.sing` | Sing | שרים |
| `singline.phase.play` | Play | מנגנים |
| `singline.phase.together` | Sing + play | שרים + מנגנים |
| `singline.v.clean` | You played your line ✓ | ניגנתם את הקו שלכם ✓ |
| `singline.v.note` | Note {k}: you sang {a}, played {b}. | צליל {k}: שרתם {a}, ניגנתם {b}. |
| `singline.v.extra` | One extra note after note {k}. | צליל אחד מיותר אחרי צליל {k}. |
| `singline.v.contour` | Note {k} went down; you sang it up. | צליל {k} ירד; שרתם אותו עולה. |
| `singline.v.rhythm` | Note {k} came late. | צליל {k} הגיע מאוחר. |
| `singline.v.together` | Sung {n} of {m} with the hands. | שרתם {n} מתוך {m} יחד עם הידיים. |
| `singline.retry.voice` | No voice heard: sing a little louder. | לא נשמע קול: שירו קצת יותר חזק. |
| `singline.retry.keys` | Keys were played: sing first, then play. | נוגנו מקשים: קודם שרים, אחר כך מנגנים. |
| `singline.retry.held` | Lift the keys and the pedal before singing. | הרימו את הידיים ואת הפדל לפני השירה. |
| `singline.d1.short` | Too short: {n} notes, the line needs {m}. | קצר מדי: {n} צלילים, הקו צריך {m}. |
| `singline.d1.long` | Too long: fit it in {n} bars. | ארוך מדי: התאימו אותו ל־{n} תיבות. |
| `singline.d2` | Only {n} different notes: use at least {m}. | רק {n} צלילים שונים: לפחות {m}. |
| `singline.d3` | One note {n} times in a row: move after 3. | אותו צליל {n} פעמים ברצף: זוזו אחרי 3. |
| `singline.d4.up` | The line only goes up: turn at least once. | הקו רק עולה: שנו כיוון לפחות פעם אחת. |
| `singline.d4.down` | The line only goes down: turn at least once. | הקו רק יורד: שנו כיוון לפחות פעם אחת. |
| `singline.d4.more` | Turn the line {n} times. | שנו את כיוון הקו {n} פעמים. |
| `singline.d5` | Note {k} is outside the scale: keep to <bdi>{key}</bdi>. | צליל {k} מחוץ לסולם: הישארו ב־<bdi>{key}</bdi>. |
| `singline.d6.third` | Add one leap of a 3rd. | הוסיפו קפיצה אחת של טרצה. |
| `singline.d6.fourth` | Add one leap of a 4th or more. | הוסיפו קפיצה אחת של קוורטה או יותר. |
| `singline.d6.approach` | Add one approach note (a half step into a chord tone). | הוסיפו צליל גישה אחד (חצי טון אל צליל של האקורד). |
| `singline.d6.enclosure` | Add an enclosure or a tension. | הוסיפו כיתור או מתח. |
| `singline.d7` | End on a chord tone of <bdi>{chord}</bdi>. | סיימו על צליל של <bdi>{chord}</bdi>. |
| `singline.d8` | Same line as before: sing a new one. | אותו קו כמו קודם: שירו קו חדש. |
| `singline.d9` | Too wide for this level: keep it within {n} semitones. | רחב מדי לרמה הזאת: עד {n} חצאי טונים. |
| `singline.pause` | Let's try a shorter line? | ננסה קו קצר יותר? |
| `singline.pause.shorter` | Shorter | קצר יותר |
| `singline.pause.on` | Go on | ממשיכים |
| `singline.coach.wait` | Hear the line before you sing: wait one beat. | שמעו את הקו לפני שאתם שרים: חכו פעמה אחת. |
| `singline.bleed.test` | Play low C, middle E, high G, loud. Don't sing. | נגנו דו נמוך, מי באמצע וסול גבוה, חזק. בלי לשיר. |
| `singline.retry.unclear` | Some notes were unclear: sing a little steadier. | חלק מהצלילים לא היו ברורים: שירו קצת יותר יציב. |
| `singline.stop` | Let's stop here: a shorter line next time. | נעצור כאן: בפעם הבאה קו קצר יותר. |
| `singline.bleed.closed` | Together needs headphones: the mic hears the piano. | "ביחד" צריך אוזניות: המיקרופון שומע את הפסנתר. |
| `singline.bleed.ok` | No bleed: Together is open. | אין זליגה: "ביחד" פתוח. |
| `singline.bleed.again` | Test bleed again | לבדוק זליגה שוב |
| `singline.span.notes` | Longest line today: {x} notes (best {y}) | הקו הארוך היום: {x} צלילים (שיא {y}) |
| `singline.span.bars` | Longest line today: {x} bars (best {y}) | הקו הארוך היום: {x} תיבות (שיא {y}) |
| `singline.tile.start` | Start: 3 notes | להתחיל: 3 צלילים |
| `singline.tile.level` | Level {n} · {stage} | רמה {n} · {stage} |
| `singline.stage.a` | Free play | נגינה חופשית |
| `singline.stage.b` | In time | בזמן |
| `singline.stage.c` | At tempo | בטמפו |
| `singline.stage.d` | Together | ביחד |
| `singline.legend` | ● hit · ○ missed · ✕ wrong or extra | ● נכון · ○ חסר · ✕ שגוי או מיותר |

Note: "Level" in Hebrew is רמה. "Together" stays in quotes inside a Hebrew sentence so the stage name reads as a name.

## 13. Amendments

| Doc | Change |
|---|---|
| `AUDIT-BY-EAR.md` §7 | **applied**: a header note, "Superseded for keys, guitar and bass … Ear course parts stay". The body is kept as history. |
| `AUDIT-AXIS-DEPTH-2026-12-14.md` (row "sing (never gates)") | **applied**: "withdrawn for instruments (SPEC-SING-YOUR-LINE O1)" |
| `SPECS-INDEX.md` | **applied**: new row (draft v0.1), counts 20 draft / 119 specs |
| `SPEC-BADGES.md` | 3 badges into an existing family at build (Q6) |
| GAMES_TIERS_PLAN / `gameTiers.ts` | the optional own-ladder field (Q2) |

## 14. Open questions (each with my default)

1. **Also in the keys games list, or the Improvise place only?**
   - Default: **both**, with one route. Without MIDI both show "Needs a MIDI keyboard".
2. **Game levels L0–L8 with stages a–d, or the six dynamics tiers (pp–ff) every game uses today?**
   - Default: **L0–L8 + stages**, as the owner asked, through an optional own-ladder field on the same tier record. The clear rule and XP rule are unchanged.
3. **D3: "at most 2 repeats in a row"** read as at most 3 identical notes in a row (the note plus 2 repeats).
   - Default: **3**. If the owner meant 2 in a row, it is one constant.
4. **Does stage d (Together) gate the next level?**
   - Default: **no**. It needs headphones, and the level would then mean two things. It gives a badge.
5. **Where stage d opens:** after stage c of every level, or only from some level.
   - Default: **every level after c**, on a non-bleeding route.
6. **Badge family** for the three badges.
   - Default: the family that holds the Improvise badges in SPEC-BADGES.
7. **The register rule at L7–L8:** the played line must keep the sung line's intervals (one octave shift for the whole line).
   - The risk is a single sung note that the tracker or a passaggio puts in another octave. The learner then plays the "right" note, and it is marked wrong.
   - Default: **a single sung note an octave off from its neighbours' line** (a jump of ≥ 10 semitones there and back) **is register-free**: either octave counts for that note. I will measure how often it happens on the owner's voice.
8. **The 4-week "proves itself" review** (§10.3): the numbers and the date.
   - Default: as §10.3, first review 4 weeks after the build ships.

## Owner decision 2026-12-18 (approval)
- All 8 open questions approved with their defaults. Next: a mockup, then the build.

## Owner decision 2026-12-18 (mockup)
- `docs/mock-sing-your-line.html` approved, with its interpretations. The span chip counts **notes** at every level (overrides §4.3 "bars from L2"). Build may start.
