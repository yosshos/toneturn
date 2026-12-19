# Audit: piano sub-areas by track, and how clearly the screens show it (2026-12-19)

Doc status: historical — read-only audit of branch redesign-v2 at 584587753, plus the uncommitted work of branch `worktree-agent-a81aeb9582434bded` (track filtering: `narrowKeyIndex`, `buildTree(.., tracks)`, `aheadIn`, `subInTracks`, `subHasStepsIn`, `soleTrack`, games filter). No app code changed.

## Method

- Step counts: a scratch test (deleted) over the real registries, `STEP_SUB` x `contentTier` x `stepTrackTag/trackOfTag`. Level 9 ("beyond 8") folded into 8. Counts are **drill steps** only. Library content (études, pieces, standards, sight-reading passages, memory runs) has no drill steps and is listed separately.
- Per track = own-tag steps + `shared` steps (what `stepInTracks` shows). C = classical-tagged, J = jazz-tagged, S = shared (untagged-for-track).
- Scope from `SUB_SCOPE` (S shared core / V one skill, material by track / O one track only), first required level from `SUB_AREAS`.
- Screens: `docs/firstrun-shots/` (classical-only and jazz-only walks; there is **no both-tracks shot**, so every both-tracks statement below is from code and unverified visually) and the UI code.

## (a) The table

Cells are steps per level 0 / 1 / 2 / 3 / 4 / 5 / 6 / 7 / 8, as the learner of that track sees them (own + shared). "Req" = first level the sub-area gates. Verdict: **shared** = same steps in both tracks; **C-only** / **J-only** = the sub-area is another track's O row; **shared*, empty C** / **empty J** = counts in both tracks but one track has 0 steps in it (or in a required level).

| Area | Sub-area | Scope | Req | Classical steps L0..L8 (total) | Jazz steps L0..L8 (total) | Verdict |
|---|---|---|---|---|---|---|
| Technique | Scales | S | 0 | 6 1 13 14 6 10 14 7 33 (104) | same | shared |
| | Arpeggios | S | 0 | 1 1 1 2 6 4 7 6 3 (31) | same | shared |
| | Fingers | S | 0 | 6 3 6 2 2 4 6 6 3 (38) | same | shared |
| | Hands apart | S | 1 | 0 1 1 4 2 1 1 2 3 (15) | same | shared |
| Études | Finger work | O-classical | 0 | library only (76 listed), 0 drill steps | none | **C-only** |
| | Chords & hands | O-classical | 3 | library only (38 listed), 0 drill steps | none | **C-only** |
| Touch | Dynamics | S | 0 | 1 1 2 1 1 2 1 1 0 (10) | same | shared (L8 empty both) |
| | Balance | S | 1 | 0 2 1 4 1 0 0 0 0 (8) | same | shared (L5-8 empty both) |
| | Articulation | S | 0 | 1 0 0 0 1 2 1 1 1 (7) | same | shared (L1-3 empty both) |
| | Pedal | S | 4 | 0 0 2 0 1 2 2 1 0 (8) | same | shared (L8 empty both) |
| Time | Pulse | S | 0 | 2 2 2 1 0 1 1 1 2 (12) | same | shared (L4 empty both) |
| | Subdivision | V | 2 | 0 0 2 1 3 1 3 1 3 (14) | same | shared (all steps shared-tagged) |
| | Odd meters | S | 6 | 0 0 0 0 0 0 3 4 1 (8) | same | shared |
| Harmony & voicings | Building chords | V (S below L3) | 0 | 2 4 7 2 4 1 0 0 0 (20) | 2 4 7 4 12 16 14 11 14 (84) | **shared*, empty C at L6-8** |
| | Connecting chords | V | 0 | 2 1 4 1 6 3 4 1 0 (22) | 0 1 4 7 6 9 26 27 38 (118) | shared*, thin C (L8 empty); jazz L0 empty (C has 2) |
| Comping | Comping | O-jazz | 2 | 3 at L2 only, all shared-tagged (leak, see S6) | 0 0 10 11 10 11 13 13 14 (82) | **J-only** |
| Solo piano | Bass | V | 0 | 1 1 2 1 1 1 1 1 1 (10) | 1 3 6 2 4 5 3 0 1 (25) | shared*, jazz L7 empty |
| | Left-hand harmony | V | 1 | 0 2 1 1 1 1 1 1 1 (9) | 0 2 8 13 10 9 7 7 17 (73) | shared*, thin C |
| | Harmonize a melody | V | 1 | 1 2 3 2 2 3 2 8 2 (25) | 1 2 3 3 5 7 8 9 18 (56) | shared (both ladders) |
| | Chord melody | V | 5 | **0 at every level (0)** | 0 0 0 0 0 5 6 14 17 (42) | **shared*, empty C (the example)** |
| Improvisation | Vocabulary | O-jazz | 2 | none | 0 0 2 2 4 7 6 5 16 (42) | **J-only** |
| | Lines | O-jazz | 0 | none | 5 6 11 12 10 19 28 24 53 (168) | **J-only** |
| By ear | Melody by ear | S | 0 | 2 1 1 0 1 1 2 1 4 (13) | same | shared (L3 empty both) |
| | Harmony by ear | V | 3 | 0 0 0 0 0 1 1 1 1 (4) | 0 0 0 0 0 0 2 0 4 (6) | shared*, L3-4 empty both; jazz L5, L7 empty |
| | Transposition | S | 1 | 0 1 1 1 1 1 1 1 1 (8) | same | shared |
| | Sing & play | S, never gates | none | credit only, no drill steps | same | shared (credit) |
| Sight-reading | Sight-reading | V (S below L4) | 0 | 2 3 3 2 1 1 2 1 3 (18) | 2 3 3 2 1 1 2 1 4 (19) | shared (one jazz-tagged step at L8) |
| Repertoire | Pieces | V | 0 | 1 2 2 1 1 1 1 1 0 (10 drill steps; plus the classical library) | 0 1 0 0 0 0 1 0 0 (2); the jazz side is library (standards, jazz-roots) | shared*, drill steps are classical; jazz empty in 7 of 9 levels as drills |
| | Standards | O-jazz | 0 | none | tunes only, 0 drill steps (KNOWN_EMPTY L0-8) | **J-only** |
| | From memory | S | 8 | run mode, 0 steps by design | same | shared (L8) |

**Answer to (a).** Yes, there are whole sub-areas on one track only, beyond the whole areas. All are O rows in `SUB_SCOPE`:

- **Classical-only (2):** Études · Finger work, Études · Chords & hands. This is the whole Études area, so nothing sits inside a shared area.
- **Jazz-only (4):** Comping (whole area), Improvisation · Vocabulary and Lines (whole area), and **Repertoire · Standards**, a sub-area inside the shared Repertoire area. Standards is the one one-track sub-area inside a shared area. Classical has no counterpart row inside Repertoire (owner, PROPOSAL-CLASSICAL-AREA-2: style lives in Repertoire).
- **Shared by rule but empty for one track:** Chord melody (0 of 42 classical, required from L5), Building chords at L6-8 (classical 0, jazz 14/11/14), Connecting chords L8 (classical 0), Bass L7 (jazz 0), Harmony by ear (classical 4 steps, jazz 6). Under the Q15 empty-cell rule these cells are not required, so the classical level is not held, but the sub-area is still "shared" on paper.
- **Shared and empty for both:** Balance L5-8, Articulation L1-3, Dynamics L8, Pedal L8, Pulse L4, Melody by ear L3, Harmony by ear L3-4 (KNOWN_EMPTY in `subAreaLevels.ts`). Not a track issue.
- **Area counts:** classical counts 9 areas, jazz 10, both 10 in the table; the S core (Technique, Touch) is identical.

## (b) Clarity, per screen, after the fixer branch

The fixer makes the By topic tree, the key pages and the "from Level N" lists follow `stepInTracks` / `subInTracks` for a learner's own tracks. Against that state:

### One-track learner (classical-only, jazz-only)

| # | Finding | Screens | Verdict |
|---|---|---|---|
| 1 | Skill map and radar list only the track's areas (classical: 9 spokes with Études, no Comping or Improvisation; jazz: 10, no Études). Course bar and "My styles" agree. | `classical-en-31-skillmap`, `jazz-en-31-skillmap`, `classical-en-37-w-progress` | Clear |
| 2 | Chord melody "from Level 5" and Odd/Balance etc. appear in the classical list as "from Level N" with no step to practise. The fixer's `aheadIn` drops sub-areas with no step in the track, so Chord melody leaves; Standards/Memory (no drill steps) are deliberately not judged and stay. | `classical-en-31-skillmap` (S11) | Fixed by the branch; re-shoot |
| 3 | Études row for a new classical learner read "No level yet, counts once every level has its études (now to Level 3)". The branch adds `etudesStarts`: "Starts at Level {n}" with n = 0, i.e. "Starts at Level 0". Every other place says "First steps" for 0 (AUDIT-FIRSTRUN N2). | `classical-en-31-skillmap`; branch `AreaProgress.tsx`, `SkillMap.tsx` | Risk: use the First steps word, not "Level 0" |
| 4 | Drills › By topic: the tree is narrowed (steps, O sub-areas, rows renamed to their family when narrowed). Still leaks shared-tagged jazz-flavoured steps for classical (Comping "Pop, rock and reggae patterns", Lines, "Jazz phrases back by ear", Bass "A lead sheet"); that is data (S6), not the filter. | `classical-en-19-drills`, `classical-he-19-drills` | Open (data retag) |
| 5 | Drills › By key: before the branch the key page listed Barry Harris, shells, bebop lines for classical (B2). `narrowKeyIndex` fixes it; the By key hub for a jazz-only learner has no classical rows to check. | `classical-en-29-drills-bykey`, `classical-en-30-drills-keypage` | Fixed by the branch; re-shoot |
| 6 | Rising in an area: each area card shows "to First steps" (next level), the left list ("Left: Scales C · Arpeggios C +1") and "from Level N" for sub-areas not required yet, with a legend. Same wording on both tracks. | `classical-en-31-skillmap`, `jazz-en-31-skillmap` | Clear. One gap: V sub-areas that are thin or empty for the track at the next level (classical Building chords L6-8) say nothing, the area just never lists them |
| 7 | Classical "Études" row has no "what to do next" beyond the counting rule; jazz-only has no Études and no hint that a classical track exists (and Standards has no drill steps: "Add a Level 1 piece" is the only Repertoire hint). | `classical-en-31-skillmap`, `jazz-en-31-skillmap` | Minor |

### Both-tracks learner (no screenshot exists; from code)

| # | Finding | Code | Verdict |
|---|---|---|---|
| 8 | **Area level is clear.** Skills tab and Overview show a table, one column per track, an S area as one merged cell, an area outside a track as an empty cell, a legend ("Counts in every track", "Held by the shared core"), a "Change" link, and a HeldLine sentence. | `TrackParts.tsx` `TrackTable`, `HeldLine`; `ProgressOverview.tsx` | Clear at area level |
| 9 | **Sub-area level is not.** Below the table the "Areas" list (and the area page) rank **one track only**, the learner's first (`courseProgress.ts`: "the learner's first"; `progressView.ts` `src.track ?? defaultTrackOf`). Sub-area rows read `subTrackFor`: an O row its track, every other row the main track. So "Left: ..." and "from Level 5" are the main track's, with no mark saying so. A classical-main learner sees Chord melody "from Level 5" (jazz material) and Building chords left list from the classical ladder, unlabeled. | `SkillMap.tsx` area list, `TopicTree.tsx:430`, `subAreas.ts subTrackFor` | **Unclear** |
| 10 | The per-track "what's next" exists only as `TrackNextCards` (one card per track, Do next + what the next level needs) in Overview. The Skills tab does not link a track to its own sub-area list. | `ProgressOverview.tsx TrackNext` | Partly clear: the answer to "what do I do on the other track" is one tab away, not in the area |
| 11 | Drills By topic with two tracks: chips All / Classical / Jazz / Shared and a small "Classical" / "Jazz" tag on each track-specific **step**, with a legend. The **sub-area headings** (Comping, Improvisation, Études, Standards) carry no mark, and a V sub-area empty for one track (Chord melody under Classical) vanishes under that chip and shows no note under All. | `Drills.tsx:1845`, `TopicTree.tsx:162,274-284,510` | Partly clear |
| 12 | The chip default is All, stored per device; with one track the chips are hidden (correct). No chip tells the learner which tracks count for the sub-area's level, only which steps. | `Drills.tsx:1682` | Minor |
| 13 | By key with two tracks: the key page lists all families (narrowing is by "own tracks" so nothing is dropped); whether a step carries a track tag there is not checked (`KeyPage` takes `tracks` for the plan, not for a mark). | `Drills.tsx:1355`, `keyIndex.ts` | Unverified, check |

## Proposed fixes

| Size | Fix | Where |
|---|---|---|
| S | Hebrew/English wording of the new Études line: "First steps" word instead of "Level 0" | `levelLabel.ts etudesStarts`, callers pass n:0 |
| S | Mark the O sub-areas and areas for a both-tracks learner under All ("Jazz only", "Classical only" small tag, same `TrackTag`, legend line already exists) on sub-area headings in By topic and in the Skills areas list | `TopicTree.tsx`, `SkillMap.tsx` |
| S | When a V sub-area has 0 steps for a track at the learner's next level, show one line "No <track> steps at Level N yet; the shared ones count" instead of silence (names the Q15 rule to the learner) | `levelBar.ts`, `AreaProgress.tsx` |
| S | Retag the shared-but-jazz steps for classical (S6): the 3 Comping L2 steps, Lines, Bass lead sheet, jazz phrases by ear | `styles.ts` tags; sweep: no tagged-for-other-track step visible |
| M | Both tracks: in the area list and the area page, one bar and one "Left:" list per track for V sub-areas (two short lines under the sub-area name, tagged), S sub-areas once ("shared") | `SkillMap.tsx`, `AreaProgress.tsx`, `progressView.ts` (rank per track already exists: `trackLevels` areas per track) |
| M | Tie the table's track column to the list: tap a track column header to set which track the Areas list below reads (default main), with the name in the list header | `TrackParts.tsx`, `SkillMap.tsx` |
| M | Principle sweep over all three screens: a one-track profile lists no step, sub-area or "from Level N" of the other track; a two-track profile marks every sub-area with its track scope | tests (extends the planned sweep of AUDIT-FIRSTRUN B2) |
| L | Decide the classical counterpart of Chord melody and the thin classical V cells (Building L6-8, Connecting L8, LH harmony, Harmony by ear): content work (classical voicings, chorale accompaniment, figured bass), owner decision, then data only | `subAreas.ts ROWS`, `registry`, content pipeline |
| L | Add the both-tracks first-run walk (screenshots EN and HE, 390 and 1280) to confirm items 8-13, which this audit read from code only | scratch Playwright, as AUDIT-FIRSTRUN |

## Risks and unknowns

- Both-tracks statements (items 8-13) rest on code, not shots: no both-tracks screenshot exists in `docs/firstrun-shots/`.
- The fixer branch was uncommitted when read (24 files); line references are to its working tree and may move.
- The 1,600-pixel-tall Drills shot was too small to read, so the Drills findings come from its text tour and the code.
