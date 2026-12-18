# Research: hear a line, sing it, play it (2026-12-18)

## תקציר (עברית פשוטה)

1. **זה כבר תוכנן ואושר.** ב־12-12 אישרת את AUDIT-BY-EAR §7, "Sing first, then play", ואמרת לבנות אותו. בקוד יש רק את השם של תת־התחום `sing` ("Sing & play"). אין עדיין הרצה של זוג, אין תוכן ואין מסך. לכן לא צריך מנוע חדש. צריך לבנות את מה שאושר, ולהוסיף לו כמה דברים מהמחקר הזה.
2. **מה המחקר אומר.** כל השיטות (Gordon, קודאי, דלקרוז, הג׳אז) שמות את השמיעה לפני הנגינה, והשירה היא הגשר. המחקרים זהירים יותר:
   - שירה לפני נגינה עוזרת לשמיעת גובה הצליל אצל מתחילים (Elliott).
   - שירה קלה יותר מנגינה: צריך פחות השמעות כדי לשיר משפט נכון מאשר לנגן אותו (Woody & Lehmann 2010).
   - דיוק בשירה קשור ליכולת להעביר מהאוזן ליד (Dunlap 1989). אבל אצלו אימון שירה לבד לא שיפר אותה.
   - המסקנה: השירה מועילה כשהיא קשורה מיד לנגינה ובהקשר מוזיקלי, לא כתרגיל שירה נפרד.
3. **ההמלצה.** "לשמוע, לשיר, לנגן" יהיה **שלב אחד משותף** (זוג טייקים) שרץ באותו מנוע בכל מקום:
   - בקורס הפסנתר, בתת־התחום By ear (וכן בגיטרה ובבס).
   - בקורס Ear, כסוג פריט.
   - כמצב במשחקים הקיימים (Play It Back, Echo Chain), ולא משחק חדש.
4. **הציון.** קודם השירה: הכלל הקיים של Ear (±65 סנט, כל אוקטבה, תזמון קודם). אחר כך הנגינה, בדיוק כמו היום. כלל המעבר הקפוא לא משתנה. השירה נותנת קרדיט ולא חוסמת אף דרגה.
5. **בפסנתר.** השירה לא הופכת לדרך לענות על שאלות. היא שלב אימון לפני הנגינה, והנגינה היא שנמדדת. מי שבלי מיקרופון מקבל "לשמוע בפנים": שקט במקום השירה, ואז נגינה.
6. **חדש במסמך הזה:**
   - ציר של **זיכרון מושהה**: תיבה או שתיים של שקט לפני השירה.
   - **שירה בסולם אחד ונגינה בסולם אחר** כבר מתחילה מדרגה 1.
   - מצב משחק במקום משחק חדש.
   - פתרון לשני מנגנונים שונים שבודקים היום שירה.
7. **שאלות פתוחות:** 6, לכל אחת ברירת מחדל (§8).

Status labels for sources:
- **V**: I read the page or the abstract myself in this session.
- **VS**: seen only as a search-result excerpt or a secondary report.
- **A**: verified by the earlier audit (AUDIT-BY-EAR §2 and §7.1). Not re-read today.
- **U**: unverified.

Anything marked **[inferred]** is my design reasoning, not a source claim.

---

## 0. Where this stands

| Item | State |
|---|---|
| Design | **AUDIT-BY-EAR.md §7 and §7b**: flow, variants, ladder L0–L8+, measurement, credit, take screen, copy. Approved, with the owner's "BUILD" (memory piano-skills-audit-2026-12-11, 12-12 entry). |
| Code | Only the sub-area row: `src/engine/subAreas.ts:150` `S('sing', 'byear', null, 'fresh', 'Sing & play', …)`, credit-only (`:54`, `:448`). There is no pair runner, no `sing.*` copy, no Ear `sing-play` item kind and no take screen. |
| Variation table | `SPEC-VARIATION-LOAD.md` lists `sing ⊕` on `melodic` as "the sing-first pair: one item". |

So the owner's question ("game, or Ear exercises?") already has an approved answer for piano By ear and Ear. This document:
- adds the sources the audit did not have (Gordon, Dalcroze, Galper and the empirical studies);
- checks the approved design against those sources;
- answers the owner's broader framing (game, Ear, or every course);
- lists the deltas to fold into the build.

---

## 1. Sources

### 1.1 Methods and pedagogues

| Source | What it says about hear → sing → play | Status |
|---|---|---|
| **Gordon, Music Learning Theory** (Wikipedia summary) | Audiation is hearing and understanding music with no sound present: "audiation is to music what thought is to language". Skill learning starts at **aural/oral**: learners "imitate by singing, moving, and chanting patterns back", on **neutral syllables** first, then verbal association (syllables), and only later symbols. Tonality and meter are set before the patterns. Critics (Woodford) call it too prescriptive. | V |
| Gordon applied to instruments (*Jump Right In*, Grunow / Gordon / Azzara) | Folk songs learned by ear, then read. Enrichment: the same song in other keys, major songs in minor. | VS (via Musco 2009's literature review) |
| **Schleuter** (in Musco 2009 and Bernhard 2003) | Sing melodies before playing them, and play simple melodies at many pitch levels. Lessons should include frequent singing. | VS |
| **Kodály** | Concepts are met through listening, singing and movement before notation: "Only after students internalize these rhythms is notation introduced". Movable do, function in the key; pentatonic first (mi–so, then more). The page says nothing on instruments. | V (Wikipedia). Instrument sequencing: U |
| Kodály, Colourstrings (children sing the song before playing it) | as AUDIT §7.1 | A |
| **Dalcroze** | Three core branches: eurhythmics, solfège and improvisation. Solfège aims at **inner hearing**: hear notation internally with no instrument. Dalcroze used fixed do; his exercises adapt to any system. Eurhythmics prepares children for later instrument study. | VS (dalcrozeusa.org, OU journal, via search); Wikipedia V for the eurhythmics part |
| **Hal Galper**, "Practice and Performance Goals" (IAJE 2002, on halgalper.com) | Citing Kochevitsky: "you can't play anything until you can hear it first". "Everybody plays exactly the way they hear." Learn heads and solos by ear. Sing the rhythms of bebop heads to test what is internalised. He uses singing as a demonstration and a test, **not** as a required step before playing. | V |
| **Open Studio** (Piano Masters Club with John Proulx) | Sing along for 1–2 days, then take it to the instrument. | A |
| **Peter Martin & Adam Maness**, *You'll Hear It*, "7 practice hacks" | "Sing!" is hack 2, after "Listen to learn". | A |
| **Bruce Arnold**, contextual ear training | Sing the note fast, in the key; pre-hear, then sing. | A |
| **Clark Terry**, "imitate, assimilate, innovate" | Sing it off the record, then play it in 12 keys. | A (report); primary quote U |
| **Barry Harris** | Scale-first approach (forum paraphrase). I found no source saying he had students sing before playing. | U. Not cited in the app. |
| **Jerry Bergonzi**, *Inside Improvisation* | Product pages say nothing of singing. | U. Not cited. |
| **Bert Ligon**, *Connecting Chords with Linear Harmony* | Outlines drawn from 170+ solo excerpts. Nothing found on singing. | U for singing. Relevant to guide-tone material only. |
| **Matt Glaser**, *Ear Training for Instrumentalists* (Homespun) | "Sing or play anything you hear": pitches, intervals, rhythms, phrases, then whole solos, progressively. | VS (retailer listing) |
| **Musicians Institute**, *Ear Training* (Wyatt / Schroeder / Elliott) | Starts with pitch matching and singing scales, then intervals and transcription. | VS / A |
| **Berklee** Ear Training 1 | Audiate with inner hearing; solfège; call and response. | A |

### 1.2 Empirical studies

| Study | Finding | Use here | Status |
|---|---|---|---|
| **Woody & Lehmann 2010**, *JRME* (N = 24) | In a listen-then-perform loop, **singing needed fewer trials than playing**. Vernacular musicians needed fewer trials than formal ones. Formal players spent attention on fingerings. | Singing is the easier first output, a bridge. The played take is the harder transfer step. | V (abstract) |
| **Elliott** (beginners, one school year; reported by Bernhard 2006) | Singing method-book exercises on a neutral syllable **before playing** gave larger gains in pitch discrimination, short tonal memory and ear-to-notation. | The strongest direct support for sing-then-play. | VS (secondary) |
| **Dunlap 1989** (92 fifth-grade band students, 14 weeks) | Singing and solmization **did not** improve achievement over control. But **vocal accuracy correlated** with melodic ear-to-hand coordination. | Sing-only practice is not enough. Pair it with the played take, and measure both. | V (abstract) |
| **Bernhard 2003** (review) and **Liperote 2020** (chapter) | Mixed results. Effects of singing "were more common in studies where singing occurred in a musical context". | Always a cadence or chords before the call (already in AUDIT §7). | V (abstracts) |
| **Musco 2009** (N = 28 band students) | Learning melodies **by ear in unfamiliar keys** improved ear-playing in those keys. Sight-reading was not hurt. | Supports transposition early and "all 12 keys". | V (abstract) |
| **Woody 2019** (N = 28) | A chord chart helped mid-level ear players: skilled ear players use **harmonic** strategies. | Calls over chords; guide-tone and bass variants. | V (abstract) |
| **Zhang et al. 2020** (Gold-MSI) | Playing by ear had the highest link to musical sophistication. It was predicted by Active Engagement and **Singing Abilities**. | Singing ability and ear playing go together. Correlational only. | V (abstract) |
| **Lima et al. 2021** (N = 68) | Singing aloud **during** melodic dictation hurt, most of all for less experienced students. The authors suggest practising aloud until inner singing develops. | Keep the sung window **apart** from the playing window. Do not ask for singing while playing. End with Inside (silent) stages. | V (abstract) |
| **Caregnato et al. 2023** (N = 54, pilot) | Collective sight-singing before dictation helped. | Weak support for "sing before". | V (abstract) |
| **Ding et al. 2018**, *PLoS ONE* | Tonal working memory depends on the **number of notes**, not on their duration. | The main difficulty lever is length in notes; slowing down does not make a call easier to remember. **[inferred]** | V (abstract) |
| **Lörch 2021**, *Psychology of Music* | Recall is better with a **clear tonal context** and **labelled cells** (a triad, a cadence figure). | Order material by cells the learner already knows (the owner's prerequisite rule, 12-12). | V (abstract) |
| **Baker 2020** (preprint) | Frequent melodic patterns are recalled faster and more accurately. Length alone predicts worse than corpus-based measures. | Common diatonic patterns first; rare chromatic ones later. | V (abstract) |
| **Benassi-Werke et al. 2012** | Contour (up/down) is reproduced better than exact pitches. Backward recall is much harder for tones. | Contour errors are a lower, diagnostic tier of a miss. Backward recall stays out (no pedagogue asks for it). | V (abstract) |
| **Silas et al. 2023** | Sung recall of 15–48-note melodies: **length** is the main predictor across attempts, and recalls grow longer with each attempt. | Long lines are chunked (AUDIT §7.4: ≤ 2 bars per pair). The growing "mimic" span is the natural flow. | V (abstract) |
| **Talamini 2017** (meta-analysis); **Grassi 2025** (multi-lab, N = 1,200) | Musicians have a large short-term-memory advantage for tonal material (g ≈ 1.08). | Span grows with training, so span is worth showing (as AUDIT §7.4 does), never as a gate. | V (abstracts) |

**What the evidence does not show.** I found no controlled study that isolates "sing it first" as the cause of better playing by ear. The case rests on:
- every major method;
- Elliott's gains in pitch;
- Woody & Lehmann's finding that singing is the easier, faster output;
- the correlations (Dunlap, Zhang).

So the recommendation keeps singing **credit-only and never a gate**, which is what the owner approved on 12-12.

---

## 2. What the design takes from the sources

1. **Hear first, in a key.** A cadence or chords always come before the call (Gordon: tonality first; Liperote: musical context; Lörch: tonal context). *Already in AUDIT §7.2.*
2. **Sing on any syllable.** Neutral syllables, hum, "la" and solfège are all accepted (Gordon's aural/oral level). *Already in AUDIT §7.5.*
3. **Sing, then play: never both at once.** Lima 2021 shows simultaneous vocalising can interfere. The windows stay separate. *Already in AUDIT §7.2, with no bridge verdict between the halves.*
4. **End in silence.** Inside (audiation) stages turn the sung bridge into inner hearing (Gordon, Dalcroze, Berklee). *Already in AUDIT §7.4.*
5. **Singing is easier than playing** (Woody & Lehmann). So **the played take is the measured skill**, and the sung take is scaffolding with its own credit. *Already in AUDIT §7.3.*
6. **Other keys early** (Musco; Terry; Schleuter: "many pitch levels"). AUDIT already opens Sing, then transpose at L1.
7. **New: delayed recall.** No source in the audit covers it. Gordon's audiation and Galper's "hear it before you play it" both describe holding the line in the head. Working-memory studies (Ding, Grassi) show it is trainable and measurable. **[inferred]** A short silent gap between the call and the sung window is the smallest step from echo toward audiation. See §3.

---

## 3. Progression

The **approved ladder is AUDIT §7.4**:
- L0: one note, then 1–3 notes.
- L8+: a chorus in 2-bar chunks.
- Every level has stages a/b/c plus Inside.
- Variants: line, bass, chord tones, guide tones, transpose.

It is not repeated here. Below are the **axes**: the ones the ladder already moves on, and two to add.

| Axis | Path (low → high) | In AUDIT §7.4? | Source |
|---|---|---|---|
| **Length** (notes, then bars) | 1 → 3 → 5 → 8 notes → 2 bars → 4 → 8 → a chorus (chunked) | yes | Ding, Silas: the main lever |
| **Pitch material** | do–re–mi, pentascale → major → minor, triad leaps → chord tones over 7ths → approach notes → enclosures, bebop → altered | yes | Kodály (pentatonic first), Baker (frequent first), Lörch (labelled cells) |
| **Diatonic → chromatic** | inside the scale → one chromatic neighbour → approach and enclosure → altered tensions | yes (L4–L7) | Baker |
| **Context** | cadence + line → over chords → guide tones over changes → the bass under a melody | yes | Woody 2019 (harmonic strategy) |
| **Key** | the session key → two keys of one mode → K_T(L) → all 12 | yes (frozen key rules) | Musco, Terry |
| **Sing in A, play in B** | from L1 (3 notes, close keys) → L4 (keys in K_T(4)) → L7 (two keys in a row) | yes | Musco, Schleuter |
| **Tempo** | 60 → 160, sung tempo capped from L6 (vocal agility is not hearing) | yes | app parameter, guess |
| **Hearings** | 3 → 2 → 1 | yes | Arnold (speed), app rule |
| **Call-and-response length** | the mimic span: +1 unit per clean pair, −1 per miss | yes (span only, never a gate) | Silas |
| **Delayed recall** (new) | 0 → 1 silent bar → 2 bars → 1 bar filled by a neutral comp (the click goes on, the chords change) before the sung window | **no: add** | [inferred] from audiation and working memory |
| **Inside** | silence instead of singing, then play | yes (every level) | Gordon, Dalcroze |
| **Voice range** | call in piano register; sung target moved by octaves into `voiceRange` (`singTonic`); grading by note name, any octave; one note in another octave counts, with an info line | yes | app rule (Ear sung rule) |

**Where delayed recall goes** (proposal: a stage d inside each level from L2, practice plus span only at first):
- **d1:** 1 silent bar on the click between the call and the sung window.
- **d2:** 2 bars.
- **d3** (L5+): 2 bars of comping on **different** chords. This is interference, the jazz case: you heard the phrase, the band moved on, and you answer later.

The gap counts in the span line ("Span today: 6 notes, 2-bar gap"). It is never a gate. Its constants are **guesses**, calibrated on the two calibration accounts.

**Why not a gate:** pass-rule-freeze. A gate would need an owner decision.

---

## 4. Existing app pieces to reuse (grep, 2026-12-18)

| Concern | Existing engine | File | Role in hear → sing → play |
|---|---|---|---|
| Sub-area and credit | `sing` sub-area, credit-only; `creditOf` → `axisRankStageA` → `promote()` | `src/engine/subAreas.ts:150` | Where sung pairs rank |
| By-ear calls (piano, guitar, bass) | `k-ear`, `k-phrase`, `g-phrase`, `b-phrase`; `listen` + `phrase` on a Drill; rule-built phrases | `src/engine/drills/phraseDrills.ts`, `src/engine/phraseEar.ts`, `src/engine/repMelody.ts`, `src/engine/drills/types.ts:607-613` | The call and the played half, unchanged |
| Take channel | `ear-fresh` / `ear-known`, salted fresh calls | `src/engine/drills/channel.ts` | Freshness and hearings |
| Sung grading, lesson path | `sungRule` (Ear ±65¢ by name, any octave, own tuning), `gradeSungWindows`, `seqPulse` | `src/engine/sungRule.ts`, `src/engine/sungWindows.ts`, `src/engine/singPulse.ts` | The sung half (AUDIT §7.5 choice) |
| Sung grading, drill path | `Drill.sung` + `sungTolCents`, `sungMidi` (any octave), `VOICE_TIMING` | `src/engine/drills/sungPitch.ts`, `src/engine/drills/analyze.ts:642`, `src/ui/DrillTake.tsx` | Licks and Encore on voice. **A second sung grader** (see §6, delta 3) |
| Pitch capture | `pitchCapture.sing` with click blanking | `src/speech/pitchCapture.ts` | The sung window |
| Voice range | `VoiceRange`, `DEFAULT_RANGE` 55–67, `singTonic` | `src/engine/vocal.ts:22`, `src/engine/singBack.ts` | Places the sung target |
| Ear items | `SingSeqQuestion` (with `play`, `fromKey`, `promptBy`), `play-back` topic, `audiation` topic L1–5, `call-answer` / `call-response` | `src/engine/lesson.ts:189-212`, `src/engine/topicsInstrument.ts:131`, `src/engine/topicsHarmony2.ts:75-266`, `src/engine/topicsEarTiers.ts:346` | The Ear `sing-play` item kind: one `sing-seq` sung, then the same item with `play` |
| Voice course ear items | echo, interval, audiate (two bars, then the bar never played) | `src/engine/voiceEar.ts` | The voice side, already sung |
| Games: sung echo | Sing It Back (`singback`, in the shared beginner run), Run Catcher (`runcatcher`), Echo Chain (`GameInput` 'sing' / 'midi') | `src/engine/singBack.ts`, `src/engine/runCatcher.ts`, `src/game/memoryGame.ts:47` | Game-mode host (§5) |
| Games: played echo | Play It Back (`playback`, on the shared take path since Ear unify 2), Transcription Race, Riff Echo | `src/engine/instGames.ts`, `src/ui/HearPlay.tsx`, `src/engine/riffEcho.ts` | Game-mode host (§5) |
| Transcription coach | play **or** sing back, `comparePhrase` (±40¢) | `src/engine/transcribe.ts`, `src/ui/TranscribeCoach.tsx` | Moves to `sungRule('ear')` (AUDIT §7.7 item 20) |
| Licks | per key, tempo ladder | `src/engine/licks.ts` | "Sing the lick, then play it": practice toggle only |
| Hands-free | auto-advance, count-in, `autoStart` | `src/ui/handsFree.tsx`, `DrillTake` | No clicks between the halves |
| Registry | `GAMES2` (Arcade), `TOPIC_GEN`, `COURSE_DEFS`, the content registry | `src/ui/Arcade.tsx:204`, `src/engine/registry` | No new game id (§5) |

Mirror (`mirrorGame.ts`) is negative harmony, not an echo game. It is not relevant here.

---

## 5. Recommendation

### 5.1 Where it belongs: one pair runner, three hosts

| Option | What | For | Against |
|---|---|---|---|
| **A. A new game** ("Hear, Sing, Play") | A separate arcade game | Fun, visible | A second engine for calls, grading and span. Games never tick Path (zoom-out). Breaks "one engine per concern". |
| **B. Ear-area exercises only** | A `sing-play` item in Ear | Fits the Ear course | Misses the piano learner in By key and By topic, where the owner practises |
| **C. A step type in every pitched instrument course** | The sing-first pair as a stage of By ear, plus a practice toggle on learned material | Reaches daily practice; Path credit | Needs a mic; voice range handling |
| **D (recommended default) = C + B + a game mode** | **One pair runner** (AUDIT §7.2) used by three hosts:<br>1. **Instrument courses**: By ear · `sing` stage; By key Block R (every other session); By topic; the daily workout (1 block).<br>2. **Ear course**: a `sing-play` item kind in Ear Melody (sung, then placed or played on the answer surface).<br>3. **Games**: a **"Sing first" mode inside existing games**: Play It Back (a tier option) and Echo Chain (input "sing, then play"). Span stats only, never Path. | One engine, every place the owner trains | Build order matters (§7) |

**Why a mode and not a new game.** The game the owner imagines already exists in two halves:
- Play It Back plays a phrase and you play it back.
- Echo Chain grows a line, and you answer by voice or MIDI.

Adding "sing, then play" as a mode reuses their calls, lives and tiers, and the shared take path. A new game id would be a second layer (no-two-layers).

### 5.2 Grading (no new rule)

| Half | Grader | Clean |
|---|---|---|
| **Sung** | `gradeSungWindows` with `sungRule('ear')`: ±65¢ **by note name, any octave**, the take's own tuning removed; ≥ 35 % of each window voiced; in time within max(120 ms, ⅓ beat), share ≥ 0.5 | all notes by name **and** in-time share ≥ 0.5. Timing comes first, and pitch is lenient (memory: singing-timing-first; 60¢ / 65¢ band) |
| **Played** | the by-ear stage's grader as today (`analyzeTake` for the drill path, `comparePhrase` for phrases) | that grader's clean |

**The memory's "60¢" vs the Ear rule's 65¢.** The Voice course band is 65¢ below rating 1300 and 60¢ from 1300 (`vocal.passCents`). The Ear sung rule is 65¢ by name. AUDIT §7.5 uses the **Ear** rule for the sung half, because the skill is hearing, not intonation. I keep that. Voice-course credit needs the Voice rule and a voicedness detector (not built), as AUDIT §7.5 says.

**Pair verdict.** One line, diagnostic, shown only after the played half (AUDIT §7.5 table). For example: "You sang it right; the fingers missed note 5 (played E♭, sang E)."

**New diagnostic tier [inferred from Benassi-Werke].** When a sung miss keeps the **contour** (every step in the right direction), say so: "The shape was right; note 3 was a step too high." This is info only and does not change clean.

### 5.3 Measurement and credit

- **Piano / guitar / bass:** By ear · `sing` ("Sing & play · Level N"), credit-only, outside the By ear area level. The played half is a normal `melodic` / `harmonic` / `transpose` take tagged `pair = true`. At least one of the 2 measuring By ear takes must be plain (AUDIT R6).
- **Ear course:** Ear Melody (`sequences/melody`, `degrees/*`, `dictation/melody`), one trial per call, from the sung take (AUDIT §7.5).
- **Voice:** no credit until the phonation and voicedness detector exists (SPEC-VOICE-PHONATION, in shadow).
- **Span** (longest clean pair, and the new gap axis): one memory shared by every module, shown and never gated.
- **Delayed-recall stage d:** span and practice only (§3).

### 5.4 Hands-free flow

Brief (only when the task kind changes) → cadence → call → tail rest max(1 beat, 1.2 s) → [new: gap bars, stage d] → **Sing** window on the click → **Play** window on the click (stage a: free time) → one verdict line → the next count-in.

- No button between the parts.
- A note on the instrument continues from any gate page.
- Bleed guard (route self-test, keys and pedal up, onsets rising from silence) as AUDIT §7.2 step 3. This matters on the owner's ES920 Bluetooth route (about 170 ms).

### 5.5 How it fits the piano course

- **Singing is not an answer mode in piano**: the level test and every piano question are answered on the keys (memory: level-test rules; "no voice test in piano").
- The pair keeps that: the **played half is the answer** and the only thing that counts toward By ear. The sung half is a training step before it, with its own credit-only line.
- It never enters the level test or the By-ear promotion round (AUDIT §7.3 table).
- **No mic, or the owner switches Sing first off:** the Inside stage (silent window, then play). Nothing is blocked, and the `sing` line shows "Not measured", never 0.
- **Practice toggle on learned material** (licks, Harris cells, piece melodies by ear): "Sing it, then play it". This is practice only, with no `sing` credit, because the material is known, not fresh (AUDIT §7.3).

### 5.6 Other courses

| Course | Fit |
|---|---|
| Guitar, bass | The same runner on `g-phrase` / `b-phrase`. Build after keys (AUDIT §7.3). |
| Voice | Already sung (echo, audiate). It receives credit later. No pair needed. |
| Drums | No pitch. **Optional, [inferred]:** "say it, then play it" (vocalise the groove, as in konnakol and Dalcroze rhythm work), graded on onsets only. Not proposed now. Listed in §8 Q6. |
| Ear | The `sing-play` item kind (5.1 host 2). With no instrument, the play part is on the on-screen keys. |

---

## 6. Deltas to fold into the AUDIT §7 build

1. **Delayed recall, stage d** (§3): d1 / d2 / d3 gap bars, practice plus span only. Constants are guesses.
2. **The game is a mode, not a game**: a "Sing first" option in Play It Back and Echo Chain, on the same pair runner. Span only, never Path. AUDIT §7.3 lists only "Echo Chain already takes sung input". This makes it a real pair.
3. **One sung grader.**
   - Today two paths grade sung lines:
     - the lesson / voice path: `sungRule` + `sungWindows`;
     - the drill path: `Drill.sung`, `sungMidi`, `VOICE_TIMING`, `vocal.passCents` default. It is used for licks and Encore on voice.
   - The pair runner hosts the sung half on **drill** calls, so it must not create a third path.
   - **Recommendation:** the drill take's sung mode asks `sungRule(course)` for its band. The Ear rule (65¢ by name) then applies to ear pairs, and the Voice band to voice-course licks. Repeated-note windows follow SPEC-SUNG-TIME §4.3 in both.
   - This is a shared-path fix, not a per-module patch.
4. **Contour info line** on a sung miss (§5.2). Info only.
5. **Prerequisite filter** (owner 12-12): a sing-first call uses only material the learner has already passed. This is already in the B3b filter. The pair must take its call from that same filter, not from its own.

---

## 7. Build order (suggested; each one a builder brief with a hard stop)

1. **Pair runner on piano By ear** (stage a/b/c + Inside), the `sing` credit wiring, the void and bleed guard, and the screen (AUDIT §7.6). Includes delta 3 (one sung grader). About 8–11 agent-hours (AUDIT §7.7).
2. **Ear `sing-play` item kind** on the same runner.
3. **Game mode** in Play It Back and Echo Chain (delta 2).
4. **Stage d** (delayed recall) and the contour line (deltas 1, 4).
5. Guitar and bass hosts.

Display gate for each step: Hebrew and English screenshots at 390 and 320 px, with the longest strings.

---

## 8. Open questions (each with a default)

1. **Where it lives.** One pair runner in By ear, Ear and as a game mode, or a separate new game?
   - Default: **one runner, three hosts; no new game id** (§5.1 D).
2. **Delayed recall (stage d).** Add it from L2 as practice and span only?
   - Default: **yes**, d1/d2 from L2, d3 (gap with changing chords) from L5; never a gate.
3. **One sung grader.** Should the drill take's sung mode take its band from `sungRule(course)`, so ear pairs use the Ear rule and voice licks keep the Voice band?
   - Default: **yes** (delta 3).
4. **The game mode's reward.** Span and badges only (zoom-out: games never tick Path)?
   - Default: **yes**.
5. **Practice toggle on learned material** (licks, Harris cells, piece melodies): "Sing it, then play it", with no credit.
   - Default: **yes, off by default**, one toggle with Sing first (device setting).
6. **Drums: "say it, then play it"** (vocalised groove, onset-graded).
   - Default: **not now**. Revisit after piano and Ear (course-priority order).

The AUDIT §7.8 questions (credit-only, toggle Auto, one Ear trial per call, L6+ sung tempos, Voice credit gate, variant opening levels, Block R every other session, recordings at 8+, whistling) stay as answered there. The owner approved them on 12-12.

---

## Sources (read in this session)

Web pages:
- Gordon music learning theory, Wikipedia: https://en.wikipedia.org/wiki/Gordon_music_learning_theory
- Kodály method, Wikipedia: https://en.wikipedia.org/wiki/Kod%C3%A1ly_method
- Dalcroze eurhythmics, Wikipedia: https://en.wikipedia.org/wiki/Dalcroze_eurhythmics
- Dalcroze branches (search excerpt): https://dalcrozeusa.org/?p=980 ; https://journals.ou.edu/jmtp/article/download/598/1429/1420
- Hal Galper, "Practice and Performance Goals": https://www.halgalper.com/?p=624
- Matt Glaser, *Ear Training for Instrumentalists* (retailer listing): https://www.elderly.com/products/ear-training-for-instrumentalists

Studies (abstracts read through Consensus):
- Woody & Lehmann 2010, Student Musicians' Ear-Playing Ability as a Function of Vernacular Music Experiences: https://consensus.app/papers/details/w:d442ff72-c449-431c-b81d-a898bc00231e/
- Dunlap 1989, The effects of singing and solmization training …: https://consensus.app/papers/details/w:cb380899-5341-4221-89db-6a2845fe2870/
- Bernhard 2003, Singing in Instrumental Music Education: https://consensus.app/papers/details/w:74b734ad-742c-4f35-8377-484bf144d0a8/
- Bernhard 2006, Singing Strings (reports Elliott, MacKnight, Grutzmacher): https://consensus.app/papers/details/w:9fdb8d8f-8450-4bac-9b88-4e24ec2b2d00/
- Liperote 2020, Singing in Instrumental Music Instruction: https://consensus.app/papers/details/w:21fc26c9-c562-4765-a424-d596aea30fba/
- Musco 2009, Effects of Learning Melodies by Ear …: https://consensus.app/papers/details/w:b5827023-01d3-4abf-9a1d-b550d27e8261/
- Woody 2012, Playing by Ear: Foundation or Frill?: https://consensus.app/papers/details/w:c36e0426-3ca3-4381-aa70-eff0ed9eb741/
- Woody 2019, Musicians' use of harmonic cognitive strategies when playing by ear: https://consensus.app/papers/details/w:2140a9f4-9a15-4df8-b626-8781643db90e/
- Zhang et al. 2020, Aspects of music performance … musical sophistication: https://consensus.app/papers/details/w:576c68b2-dcec-4793-a0cf-c0cad48d388c/
- Lima et al. 2021, The singing effect during melodic dictation: https://consensus.app/papers/details/w:d83399f4-9053-4bcf-89ef-bb6fa81588c8/
- Caregnato et al. 2023, collective sight-singing before melodic dictation: https://consensus.app/papers/details/w:1e5db261-fa9c-44fe-94ef-9669233b44ac/
- Ding et al. 2018, tonal working memory: https://consensus.app/papers/details/w:3523d48f-f5b9-4b03-acf8-7ca9308af237/
- Lörch 2021, Chunking in tonal contexts: https://consensus.app/papers/details/w:a776137e-78d2-4821-9b11-5df90dd797f6/
- Baker 2020, Frequently Occurring Melodic Patterns are Easier to Recall: https://consensus.app/papers/details/w:fee52784-4f10-4af0-bb9f-2b1ac1e465c8/
- Benassi-Werke et al. 2012, Musicians' Working Memory for Tones …: https://consensus.app/papers/details/w:c7edd06b-8f29-4b0e-a5ea-e35e0a8255eb/
- Silas et al. 2023, Learning and Recalling Melodies: https://consensus.app/papers/details/w:3d5fd9bc-e378-45dc-804f-8fca2979937a/
- Talamini et al. 2017, meta-analysis: https://consensus.app/papers/details/w:228c3eb6-d5cf-4cb2-abbe-b24748cfeef1/
- Grassi et al. 2025, multilab study: https://consensus.app/papers/details/w:6b72a03a-62bf-4ad6-b971-0a7fa2b980fe/

Searched with nothing found on singing:
- Barry Harris, sing first: forum paraphrases only;
- Jerry Bergonzi;
- Bert Ligon.

All three are marked U and are not relied on.
