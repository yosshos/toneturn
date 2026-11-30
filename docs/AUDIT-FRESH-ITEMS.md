# Audit: fresh items and channel credit

**Scope.** This audit checks the owner's rule, "no memorisable items", for every exercise where the learner reproduces something from the page or by ear. It also covers the owner's widened rule of 2026-11-29: predictable, theory-derivable material earns no Sight-reading or By-ear credit.

**Basis.** Read-only. File:line references were checked against `redesign-v2` at 061d9acc (0.149.1) on 2026-11-29. The numbers come from two throw-away vitest scripts in the session scratchpad:

- `enum.test.ts` generates every spec × key of every reading and ear family. It fingerprints the notes two ways. "Abs" uses absolute pitch plus beat. "Shape" is relative to the lowest note, so it does not change under transposition. It also checks whether the generator responds to a moved `option`, which is the only salt available today.
- `dose.test.ts` runs the real `sightDrill` for 365 days in a row on each instrument and marks each served item as played.

**Terms.**

| Source type | Meaning |
|---|---|
| **G-salt** | Generated per attempt. A new seed or salt is drawn every time. |
| **G-item** | Generated, but fixed per item (spec × key). The same notes come back every time that item comes back. |
| **G-item, transposed** | Generated per item, but every key gives the same shape, transposed. By ear this counts as the same item: listeners recognise a melody by its transposition (Dowling, below). |
| **Fixed** | A hand-written list. |

**How long a sight or ear credit lasts.** `defaultChannel` (src/engine/drills/channel.ts:24) gives `page-sight` or `ear-fresh` only on the first take of an **item id**. Every later take is `-known`. So a G-item never earns fresh credit twice. The leak is elsewhere: (a) transposed shapes get a new item id in every key, and (b) some paths set the channel by hand.

---

## Part A. Fresh supply: reading and ear material

### A.1 Table

Repeat risk measures how soon a daily learner meets the same material again, or a transposition of it, and gets credit for it.

| Family / level | Kind | Source type | Pool | Repeat risk | file:line |
|---|---|---|---|---|---|
| `k-read` 1–15 (piano sight) | read, piano | G-item in the path. **G-salt in the daily dose**: `sightDrill` moves `option` by day | 36–48 items per level, all distinct shapes. Dose: 365 of 365 days unique | **Low** | keysFirst.ts:241, keysRead2.ts; channelPlan.ts:284–296 |
| `g-reading` 1–8 | read, guitar | G-item (seeded by `guitarItemId`). The dose does **not** salt it: it picks unseen items only | 1, 12, 24, 24, 24, 36, 36, 36 | **Med.** No exact repeats, but supply runs out: the dose is null from day 1 at reading level 2, day 37 at level 4, day 121 at level 7. It also drifts below level | guitar.ts:2130, :2752; channelPlan.ts:297–298 |
| `b-read` 1–5, 9, 13 | read, bass | G-item | 2–36 per level | Med. Dose null at day 24, 50 or 122 (start levels 2, 4, 7) | bass.ts:1910, :2852 |
| `b-read` 6, 7, 8, 10, 11, 12 (chord charts, Nashville, written groove, roadmap, quick study) | read, bass | **Fixed**: one progression (`I vi IV V I IV V I`), transposed. The generator ignores option | 4–12 shapes over 12–24 items. Nashville prints the **same number chart in all 12 keys** | **High** (inside the level) | bass.ts:1917–1925 |
| `b-posread` 1–6, `b-up-read` 1–3, 5–6 | read, bass | G-item | 12–36 per level | Med. Unseen-only supply | bass.ts:2869, :3173 |
| `b-up-read-4` (tenor clef) | read, bass | G-item, ignores option | 12 | Med. Cannot be salted | bass.ts:3177 |
| `d-read` 1–11 | read, drums | G-item (seeded lanes, drumTheory.ts:26) | **3–4 items per level** (one key) | **High.** Dose null at day 4, 12 or 23. `d-read-5` (kit notation) throws when option is moved | drums.ts:1018, drumMore.ts:58 |
| `d-notation` 1–5 | read, drums | G-item. Level 3 has 2 shapes over 3 items and ignores option | 3–4 per level | High | drums.ts:1160 |
| `k-phrase`, `g-phrase`, `b-phrase` 1, 2, 5, 7, 8 | ear, instrument | G-item (phraseEar.ts, seeded per key and option) | 24–36 per level, all distinct | Low in the path | phraseDrills.ts:85, :118; phraseEar.ts:10 |
| `*-phrase` 1 inside the **key session's block R** | ear | G-item, but `ctOpt` lets only **1–2 items per key** through | 2 (major row), 1 (minor row) | **High.** The same call comes back every time the key returns (about weekly). Credit is honest (fresh once only), but the practice is recall | keyIndex.ts:461–462 |
| `*-phrase` 3, 4, 6 (enclosures, bebop passing tone, altered V) | ear | G-item with small shape pools | ph-bebop: 10 shapes over 36 items; ph-alt: 9 over 36; ph-encl: 50–54 over 60 | **Med–High.** `ear-fresh` is credited in each new key for a shape already heard | phraseEar.ts (ph-bebop, ph-alt) |
| `k-ear` 1–9, 12–16 | ear, piano | G-item (`rng('k-ear:kind:key:op')`) | 12–36, mostly distinct | Low–Med | generate.ts:3546, :6581 |
| `k-ear` 10, 11 (ii–V–I shells, rootless) | ear, piano | G-item, transposed. Ignores option | 6 and 8 shapes over 24 items | **High.** The same voicing is credited as fresh in 12 keys | generate.ts:3542, :6596; progEar.ts |
| `g-ear` 1 (tonic), 9 (key), 10 (transcribe), 11 (ii–V–I) | ear, guitar | G-item, transposed. Ignores option | 2, 2, 13 and 15 shapes over 12–48 items | **High** | guitar.ts:2435, :2760 |
| `b-ear` 2, 8, 14, 16, 19, 21, 22 | ear, bass | G-item, transposed. Ignores option | 2–13 shapes over 12–24 items (`mod-ear`: 2 shapes in 24 items) | **High** | bass.ts:2595, :2782–2808 |
| `b-ear` 20 (grouping) | ear | Seeded, but small pool | 6 shapes over 24 | Med | bass.ts:2805 |
| `d-ear` 1–8 | ear, drums | G-item | 3–6 per level. Level 7 (style by ear) throws when salted | High (tiny pool) | drums.ts:1090, drumEar.ts:6 |
| Voice `v-sight` L1–L5 (401–405) and L6 bass clef (1901) | read, voice | **G-salt.** The 15 `SIGHT(level, seed)` items are only defaults. Every runner found swaps in `sessionSightItem`: Vocal.tsx:383, :455 (level test), Perform.tsx:320, :492 | Unbounded | **Low.** The known case is already fixed in the runners | vocal.ts:1108, :1196, :1205; voiceEar.ts:115 |
| Voice `v-sight` L7 (1902, chromatic) | read, voice | **Fixed** (`SIGHTX`, no `sightGen`) | 3 melodies | **High** | voiceFamilies.ts:356–360 |
| Voice `v-sight` L8–L9 (1903 read over the band, 1904 lead sheet) | read, voice | **Fixed** songs (timed kind; `openLevel` passes the raw items, Vocal.tsx:384) | 4 + 3 | **High** | voiceFamilies.ts:392–393 |
| Voice `v-quick` (2231–2233) | read, voice | **Fixed** | 3 tunes | High | voiceTop.ts:84–93 |
| Voice `v-part` (2241–2243) | read, voice | **Fixed** | 6 parts | High | voiceTop.ts:97–113 |
| Voice `v-ear` echo / audiation | ear, voice | G-salt (`sessionEarItem`) | Unbounded | Low | voiceEar.ts:114–120 |
| Level test: by-ear check | ear | Unseen `*-phrase` item a level below. `salt` is never passed (Drills.tsx:3098) | As above | Low (rare) | channelPlan.ts:304 |
| Level test: sight check | read | `sightDrill`: G-salt on piano; unseen-only elsewhere (drums run out) | As above | Low on piano, Med elsewhere | channelPlan.ts:313 |
| Games: Riff Echo, Groove/Odd-meter Echo, Melody Puzzle, Sing It Back, 5-4-3-2, Name That Groove | ear | G-salt per run | Unbounded | Low (and no channel credit) | riffEcho.ts:72, drumGames.ts:44, melodyPuzzle.ts:168, singBack.ts:46 |

### A.2 Correcting SPEC-SKILL-MAP §5.3 / C5 / C6

- **C5 is mis-scoped.** `g-reading` and the `b-read` melody kinds are already seeded per item (guitar.ts:2136; bass.ts `genRead`). They do not lack a generator. They lack a **salt**: `sightDrill` moves `option` only on the piano (channelPlan.ts:284). Moving `option` on guitar would also be unsafe, because `option === 1` picks the string set (guitar.ts:2134). The missing generators are the **chart and progression kinds** (bass reading 6–12, and the progression ear levels).
- **C6 (seed parameters)** should be one shared `spec.seed` field. It goes into `itemIdOf` (generate.ts:393) and is mixed into every `rng(...)` and `seeded(...)` call, separate from `option`. Size: S–M.

---

## Part B. Derivable material credited as reading or ear (the widened rule)

### B.1 Every place a take gets an ear or page channel

The columns follow the credit paths:

- **Axes / profile**: `channelCounts` and `channelProfile` (channel.ts:50, :67), which feed the skill-map Sight-reading and By-ear axes (courseSections.ts:102–103), snapshot.ts:61, and the strong channel.
- **Mix / week**: `noteChannelWeek` (App.tsx:2109) and `channelGroup`. They count `-known` takes too.
- **XP**: `channelXp` (App.tsx:2116) and the stretch band's `weakerChannel` (App.tsx:2152, stretch.ts:104). Both also count `-known` takes.

| # | Where | What is presented | Channel recorded | Axes / profile | Mix / week | XP (weak-channel stretch) | Derivable? |
|---|---|---|---|---|---|---|---|
| 1 | Technique run: a new item, strong channel = ear (`presentation`, presentation.ts:26; Drills.tsx:2208 plays it first) | A scale or arpeggio played, notes hidden | `ear-known` (channelPlan.ts:138) | no | **yes** (ear) | **yes**, when ear is the weaker channel | **yes** |
| 2 | Technique run: a known item, weekly-mix draw = ear (channelPlan.ts:125–127) | Same | `ear-known` | no | **yes** | **yes** | **yes** |
| 3 | Technique run: full notation, or the "show notes" button (channelPlan.ts:137–139 → `defaultChannel` → `page-known`) | Written scale or pattern | `page-known` | no | **yes** (page) | **yes**, when reading is the weaker channel | **yes** |
| 4 | Key coach demo (keyCoach.ts:517 `c.demo = !played`; Drills.tsx:2208, :2515) | Plays the rung, then the take | `page-known` for technique | no | yes (page) | yes | yes |
| 4b | Same demo before the first take of a **reading** family item, if a coach ever runs one | Heard, then "read" | **`page-sight`** (channel.ts:30) | **yes** | yes | yes | n/a. A heard-then-read take is not sight. Guard it (verify the hosts) |
| 5 | Key session block R, piano: **hear and continue** on `k-sharm-7/8` (keyIndex.ts:464; generate.ts:5369; repMelody.ts:99) | Triads along the scale: the coach plays two, the player continues | **`ear-fresh`** on the first take (`show:'none'` + `listen`, channel.ts:29) | **yes** | yes | yes | **yes**. The notes follow from the key. This is the clearest case of theory recall being credited as ear |
| 6 | Key session block R: call and response (`*-phrase-1` with `ctOpt`) | One bar of chord tones over the key's chord | `ear-fresh` on the first take, then known | yes, once per item | yes | yes | Half. Generated, but only 1–2 items per key (A.1) |
| 7 | Lick trainer by ear (LickTrainer.tsx:190) | A fixed lick, notes hidden | **`ear-fresh`** on the first take **in each key** (the item id includes the key) | **yes, up to 12 times per lick** | yes | yes (+2 `byEarXp`) | Fresh the first time only. Later keys are transpositions |
| 8 | Melody by ear from an imported lead sheet (`melodyByEar`, App.tsx:2426; repMelody.ts:67) | The learner's own tune | `ear-fresh` on the first take | yes | yes | yes | Often a song the learner already knows |
| 9 | Charts: comp by ear (Charts.tsx:551; App.tsx:4941–4944) | A chart the learner may comp daily | **`ear-fresh` on every unrevealed take** | no (not tallied on an item) | **yes** | **yes** | Novel only when the chart has not been practised for a long time |
| 10 | Ear and reading families: transposed shapes (A.1 High rows) | The same voicing, chart or phrase in another key | `ear-fresh` / `page-sight` in every key | **yes**, ×keys | yes | yes | Not novel after the first key |
| 11 | Path step channel (stepChannel.ts:21) | `STEP_CHANNEL` is empty | Counts `ear-known` as "by ear" | n/a | n/a | n/a | Dormant |
| 12 | Snapshot minutes per channel (snapshot.ts:264–266); `learnedChannel` (earVocab.ts:44) | Report only | Counts `-known` takes | report: "by ear N min" | n/a | n/a | Inflated by rows 1–3 |

**Summary of Part B.** The skill-map axes are mostly safe: technique takes never become `page-sight` or `ear-fresh`. The exceptions are rows 5, 7 and 10. The **weekly mix, the measured "by ear / reading %" line, the snapshot minutes, and the weak-channel XP stretch** all count every scale played by ear or from the page. This is exactly the owner's complaint.

### B.2 Research: predictable versus novel material

- **Sight-reading means unseen music.** ABRSM: candidates play a piece they "have not seen before", with half a minute to prepare. Trinity: a "previously unseen" extract set about two grades below the exam grade. In both boards, **scales and arpeggios are a separate section, played from memory**. No exam board counts a scale as sight-reading at any grade. ([ABRSM guide](https://www.newschool.ie/wp-content/uploads/2018/08/Your-Guide-to-ABRSM-Music-Exams.pdf), [ABRSM piano syllabus 2025–26](https://caswells-strings.co.uk/wp-content/uploads/2025/07/ABRSM-Piano-syllabus-2025-2026.pdf), [Trinity supporting tests](https://www.trinitycollege.com/site/?id=3173))
- **Aural tests also use unfamiliar phrases.** ABRSM echo tests have the examiner play a phrase the candidate sings back in time. "Spot the change" plays a phrase twice with one alteration. The material is the examiner's, never a scale. ([ABRSM aural, syllabus copy](https://www.scribd.com/document/676110917/8-piano-2023-2024-grade-1))
- **Sloboda; Lehmann & McArthur: reading is pattern recognition.** Skilled readers recognise familiar figures (scale runs, arpeggios, cadences) as chunks. They make "proof-reader's errors", playing what they expect instead of what is printed. Their eye-hand span stretches to phrase boundaries. So scale and arpeggio figures *inside unseen music* are part of the skill. A whole exercise named by its key and type, however, needs no reading at all: the expectation alone is enough. ([Waters & Underwood / Sloboda review, Springer](https://link.springer.com/content/pdf/10.3758%2FBF03211857.pdf), [JEMR](https://bop.unibe.ch/JEMR/article/download/JEMR_971/pdf-971), [MTNA 2013 citing Lehmann & McArthur](https://www.mtna.org/downloads/Informed/AMT/AMT%20AOY/2013AOY.pdf))
- **Kopiez & Lee (2006, 2008).** The predictors of sight-reading are trill speed, information-processing speed, inner hearing, and sight-reading expertise built up by about age 15. Together they explain 59.6% of the variance. At easy levels, general expertise is enough. ([2006 PDF](https://edisciplinas.usp.br/pluginfile.php/5556036/mod_resource/content/0/Artigo-KopiezLee-DynamicModelSightReading-2006.pdf), [2008 record](https://bvbvf1.bib-bvb.de/vufind/PrimoRecord/cdi_proquest_miscellaneous_61955856))
- **Lehmann & Ericsson (1996).** The best predictors of expert sight-reading were accumulated accompanying time and the *size of the accompanying repertoire*, that is, the volume of different music read. Repeating the same material does not build the skill. ([review, PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC4073287))
- **Gordon's audiation.** Audiation is hearing and giving meaning to music that is not physically present. Gordon's types separate listening to familiar music from listening to unfamiliar music, and rote imitation is not audiation. ([Wikipedia: Music Learning Theory](https://en.wikipedia.org/wiki/Gordon_music_learning_theory), [Symposium](https://symposium.music.org/31/item/3226-music-learning-theory-in-collegiate-music-education.html))
- **Dowling: transposition and memory.** Recognising a melody in transposition is the *standard* test of melody memory. Melodies stored in long-term memory keep their exact intervals, not just their contour (Dowling & Bartlett 1981). So a transposed repeat is not fresh by ear, and a melody heard weeks ago can still be recognised. ([Dowling 1995](https://labs.utdallas.edu/mpac/files/2021/03/1995-2.pdf), [Dowling 1991](https://labs.utdallas.edu/mpac/files/2021/03/1991-2.pdf))

**Answer to the owner's question.** In the exam tradition, a scale is never counted as sight-reading, at any level. The research supports reading *scale and arpeggio figures embedded in unseen music* as part of the skill (chunking). It does not support a named scale exercise as reading. No source gives a level at which scales "stop counting", because they never count.

### B.3 Proposed novelty rule

**R1. Classes.** Each drill gets `novelty: 'derivable' | 'novel'`, worked out from its family and kind (one table, next to `READ_FAMILIES`).

- **derivable**: every technique family (scales, arpeggios, `k-sharm`, `k-keylick`, `voicings` patterns, comping patterns, rhythm patterns), hear-and-continue, the guided demo of any item, and any item fully named by key + type.
- **novel**: generated melodies (`k-read`, `g-reading`, `b-read` melody kinds, `*-phrase`, `v-sight` generated), generated progressions and voicing charts, `k-ear` / `g-ear` / `b-ear` / `d-ear` / `d-read` / `d-notation`, unseen charts.

**R2. Derivable content earns no channel credit, at any level.** It records under a new channel, `played` (presented for variety: page, ear or memory as today). The `played` channel:

- is not in `channelCounts` or `channelProfile`;
- is not in the ear or page share of `noteChannelWeek` (memory stays as it is);
- gets no `channelXp` weak bonus and no `weakerChannel` stretch;
- is not in snapshot ear/page minutes.

Exam boards and the reading research support this.

**R3. Novel content is fresh when all of these hold:**

- **(a)** Its **shape key** (the item id without the key, `patternIdOf`, channelPlan.ts:57, plus the seed) has never been taken. Transposition does not refresh it. Dowling supports this for ear; for reading, it is a judgement.
- **(b)** For generated items, the seed is above the family's high-water mark (`channelSeedHW`, as SPEC-SKILL-MAP §5.3 already plans).
- **(c)** For fixed melodies (voice songs, licks, imported tunes): only the first exposure ever counts. Long-term melody memory keeps intervals (Dowling & Bartlett).
- **(d)** For fixed **progressions or charts** (standards, chart comping): fresh again after **≥ 60 days** without a take on that chart. This puts the owner's "not practised for a long time" into practice. No source fixes N. 60 days is my judgement and can be tuned.

**R4. Beginner threshold: recommendation is "none".** No source gives beginners sight-reading credit for scales. A beginner who cannot yet derive E major gets real reading practice from the generated five-finger reading (`k-read-1`, T0), which already exists. An optional, unsourced compromise: below T1, a first-ever take of a written scale adds to "reading practice minutes" but never to the Sight-reading axis.

**R5. A heard demo forfeits fresh credit.** Any take preceded by a demo or listen of the same notes is `-known` (row 4b).

### B.4 Code changes (proposed; not made)

| Change | Where | Size |
|---|---|---|
| `Channel` gains `'played'`; `novelty` table; `defaultChannel` returns `played` for derivable families | drills/channel.ts:8, :24 | S |
| `takeChannel`: by-ear or shown on a derivable item → `played` | channelPlan.ts:136 | S |
| Hear and continue records `played` (or drop it from block R) | repMelody.ts:99; keyIndex.ts:464 | S |
| Fresh = shape key never taken + seed above the high-water mark, not "first take of the item id". Store a `channelSeen` set (shape key → last day) beside the progress blob | channel.ts:24; ladder.ts:138; SPEC-SKILL-MAP §5.3 `channelSeedHW` | M |
| Lick by ear: `ear-fresh` only if the lick's shape was never taken in any key | LickTrainer.tsx:190 | S |
| Chart comp: `ear-fresh` only when the chart has had no take for ≥ 60 days | Charts.tsx:551 | S |
| `channelGroup` / `noteChannelWeek` / `weekShares` / `mixLine` count only novel takes. The weekly mix still decides *presentation* for variety, but its "measured" line reports novel takes only | channelPlan.ts:190–218; App.tsx:2109 | S |
| `channelXp` and `bandOfTake.weakerChannel` only for `page-sight` / `ear-fresh` | channelPlan.ts:233; App.tsx:2150–2152; stretch.ts:104 | S |
| Snapshot minutes per channel: novel takes only | snapshot.ts:264 | S |
| Coach demo before a reading-family take → `page-known` | Drills.tsx:2208 / channel.ts:30 | S |
| **Daily novel supply in the planner**: today's sight dose on every instrument (salted, never null) plus a **by-ear dose** (one salted `*-phrase` or progression a day). The weekly mix's weak-channel share is met from these doses, not from technique presentations | channelPlan.ts:277 (`sightDrill`), new `earDose` beside it; Drills.tsx:466; SPEC-SKILL-MAP §6.2 D7 slot | M |
| SPEC-SKILL-MAP §5.3: add R1–R5 to "Classification" and "Seeds"; re-scope C5 / C6 as in A.2; update §6.2 so that D7 is fed by the doses | docs/SPEC-SKILL-MAP.md | S |

---

## Part C. Violations, ranked by how often daily practice hits them

1. **Technique takes fill the ear/page mix, minutes and weak-channel XP** (B.1 rows 1–4). This happens on every take of every key session and technique run, every day.
   **Fix:** R2 + B.4 rows 1, 2, 7, 8, 9. No generator is needed, but the planner must add the doses (item 4) so the weak channel still gets real work. **S–M.**
2. **Hear and continue credited `ear-fresh`** (row 5). Piano key session block R, most days.
   **Fix:** record `played`; replace it in block R with a salted call and response (item 3). **S.**
3. **Key session call and response: only 1–2 items per key** (row 6, A.1). These repeat about weekly.
   **Fix:** salt `*-phrase-1` with `spec.seed` (C6) and draw a new seed per visit. Vary the chord-tone order, the contour (up/down/arch), the rhythm cell (4–6 patterns at T0–T1), the start degree, and the register within the tier's range. Reuse phraseEar.ts `ph-ct`, which is already seeded. **S.**
4. **Guitar, bass and drum sight doses run out** and drift below level (A.1, `dose.test.ts`). Drums at day 4–23; guitar at day 1 from level 2 and day 37 from level 4; bass at day 24–122.
   **Fix:** a `spec.seed` salt in `sightDrill` for all instruments, and keep the dose at `cur − 1` instead of walking down through `unseenIn`. Reuse guitar `genReading`, bass `genRead`, and drumTheory `seededLane`; they only need the seed passed through. Vary pitch order and rhythm per seed (already in the generators); position and string set stay the level's. **S–M** (seed plumbing in four generators, plus `d-read-5`, which throws).
5. **Lick by ear credited fresh in every key** (row 7). Several times a week for a learner using Licks.
   **Fix:** shape-key freshness (R3a). No generator. **S.**
6. **Transposed-shape ear and reading levels credited fresh per key** (row 10): `b-read` 6–12 (one progression in every key), `k-ear` 10–11, `g-ear` 1/9/10/11, `b-ear` 2/8/14/16/19/21/22, `d-ear-7`, `d-notation-3`, and the small pools in `*-phrase` 4 and 6. This is daily while the learner sits on one of those steps, often for weeks.
   **Fix:** shape-key freshness now (S), plus generators:
   - **G-prog (seeded progression and voicing generator)**, size **M–L**:
     - Vocabulary by tier: T0–T1 I, IV, V, vi; T2 ii and iii, V7; T3 secondary dominants and passing diminished; T4 ii–V chains and backdoor; T5 tritone substitutes and modal interchange; T6+ altered dominants and upper structures.
     - Varies harmonic rhythm (1, 2 or 4 beats), length (4/8/12/16 bars by tier), voicing type (shell, rootless A/B, drop 2) and inversion, and bass line.
     - Reuse: `progEarChords` (progEar.ts, already takes `rnd`), cadences.ts, reharm.ts, `chartOf` / `overProg` (bass.ts). It feeds `b-read` 6–12 (charts and Nashville from the same progression), `k-ear` 10–11, `g-ear` 11, `b-ear` 12–16 and 22, and the chart comp.
   - **Widen `ph-bebop` and `ph-alt`**: more targets, entry points and rhythms in phraseEar.ts. **S–M.**
   - **Tonic / key finding** (`g-ear` 1/9, `b-ear` 2): play a fresh seeded k-phrase-style context instead of a fixed cadence. **S.**
   - **`b-ear` 21 metric modulation, 19 riff, 20 grouping**: seed riffEcho.ts `makeRiff`, which is already rule-based and seeded. **S.**
7. **Chart comp always `ear-fresh`** (row 9). Mix and XP only, weekly.
   **Fix:** the 60-day rule (R3d). **S.**
8. **Voice fixed lists**: `v-sight` 1902 (3 melodies), 1903 (4 songs), 1904 (3 lead sheets), `v-quick` (3), `v-part` (6). They are hit when a singer reaches stage B or D, then on every visit.
   **Fixes:**
   - Extend `sightMelody` (vocal.ts:1108) with level 6–7 chromatic neighbour and passing tones (resolving by half step, no augmented 2nds, inside the tier range). **S–M.**
   - 1903, 1904 and `v-quick`: a generated melody over a G-prog chart, reusing `sightMelody` with lead-sheet rhythm (syncopation at 1904) and piano `genRead2` quick-study logic. **M.**
   - `v-part`: a two- and three-voice first/second-species generator (parallel 3rds and 6ths at L1, contrary motion at L2, middle voice at L3). **M.**
9. **Coach demo before a reading-family first take** (row 4b). Whether this happens depends on the host. Verify and guard. **S.**
10. **Level-test ear check without salt.** Rare. Pass `salt`. **S.**

### Reusable generators (summary)

| Generator | Already seeded? | Reuse for |
|---|---|---|
| Piano `genRead` / `genRead2` (keysFirst.ts:241, keysRead2.ts) | yes, by item id (option salt in the dose) | Model for every reading dose; quick study for voice 1904 and `v-quick` |
| `genReading` guitar (guitar.ts:2130), `genRead` bass (bass.ts:1905) | yes, by item id | Guitar and bass dose: they only need a seed |
| phraseEar.ts (`ph-*`, `bebopLine`) | yes, by key and option | By-ear dose; block R call and response |
| progEar.ts `progEarChords` | takes `rnd`, but its pools are small | Core of G-prog |
| drumTheory.ts `seededLane`, drumEar.ts | yes, by item | Drum reading and ear dose |
| vocal.ts `sightMelody`, voiceEar.ts `genEcho` / `genAudiation` | G-salt | Voice; also a T0–T1 melody source for the instrument ear doses |
| riffEcho.ts `makeRiff`, melodyPuzzle.ts `puzzleAt` | G-salt | Bass odd-meter ear levels; T1–T3 dictation phrases |
