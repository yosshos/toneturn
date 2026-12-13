# Audit: jazz repertoire today (2026-12-13)

Read-only diagnosis, from `redesign-v2` @ 0.203.0. Files: `src/content/heads.ts`, `src/content/realMusic.ts`, `src/engine/standards.ts`, `src/engine/repertoire.ts`, `src/engine/improv/stageLadder.ts`, `src/content/library/scanJazzRoots.ts`. Composers and first-publication years for charts-only standards are NOT recorded in the repo; where given below they come from general knowledge and are marked (g).

## 1. What exists: three separate stores
**A. Heads (melody + chords)** `content/heads.ts`, 11 entries. Only the first 5 and the 2 Foster/Root songs are served (`servedHeads()` needs a melody and no `verify`).

| Tune | Composer / year | Form | Key | Stored | Learner can |
|---|---|---|---|---|---|
| Corner Bench | original, 2026 | AABA 32 | F | melody + chords | play melody, k-harm, k-tune comp ladder, reharm studio |
| Long Way Round | original, 2026 | ABAC 32 | G | melody + chords | same |
| Back Porch Blues | original, 2026 | blues 12 | F | melody + chords | same |
| Night Ferry | original, 2026 | minor 16 | Cm | melody + chords | same |
| Quiet Hours | original, 2026 | ballad 16 | E♭ | melody + chords | same |
| Hard Times Come Again No More | Foster, 1854 | verse+refrain 16 | E♭ | melody checked vs Mutopia + chords | same |
| There's Music in the Air | Root, 1857 | song 16 | A♭ | melody checked + chords | same |
| Back Home Again in Indiana | Hanley/MacDonald, 1917 | ABAC 32 | F | chords only, `verify` | chart, comp, no melody |
| Love Me or Leave Me | Donaldson/Kahn, 1928 | AABA 32 | Dm | chords only, `verify` | same |
| Mean to Me | Ahlert/Turk, 1929 | AABA 32 | F | chords only, `verify` | same |
| My Blue Heaven | Donaldson/Whiting, 1927 | AABA 32 | E♭ | chords only, `verify` | same |

Head drills (`headDrills.ts`): k-harm, g-cmel, k-tune, g-tune, b-tune, every head in all 12 keys; tuneLadder steps roots → guide tones → shells → rootless → drop 2 → 6-dim blocks → melody+comp → 12 keys; reharm levels (tritone, ii–V, backdoor, passing dim, cliché, Coltrane). Bass walking/approaches on b-tune. No improvising over a head's melody; melody is never "played along" with a band except via Charts.

**B. Chord-only standards** `engine/standards.ts`, 44 charts (changes only, never melodies; owner 2026-11-27 OK). Used by Charts (band play-along, rated take), chart drills (piano voicings/comping/stride), guitar and bass standard drills, rep items, and as the improv stage forms (`stageLadder` `form.kind:'std'`). Level field is 1–5, a private scale (not Level 0–8).
- Blues: blues-f/bb/basic, minor-blues, bird-blues, blues-waltz. Rhythm: rhythm-full/a/bridge (B♭).
- Swing: Autumn Leaves (Gm), Fly Me to the Moon (Am), A Train (C), Satin Doll (C), All the Things You Are (A♭), Tune Up (D), There Will Never Be Another You (E♭, half form), Have You Met Miss Jones (bridge), Stella (B♭). Ballad: Misty, My Funny Valentine (Cm, A part), 3 own ballad forms.
- Latin: Blue Bossa (Cm), Ipanema (F), Song for My Father (Fm), minor bossa. Modal: So What, Cantaloupe, Maiden Voyage, Chameleon vamp, two vamps.
- Bebop/Coltrane: Solar, Lady Bird, Giant Steps (+ slow), Coltrane subs, ii–V–I 12 keys, minor ii–V–i cycle, fast AABA cycle, bebop I–VI–II–V form; secondary dominants, backdoor, turnarounds studies.
- Some are partial (A section or bridge only). Titles are real; charts are the app's own analysis (`chartChecked:false` in realMusic).

**C. Real tunes** `realMusic.ts`: 11 PD tunes (the 4 verify heads, Hard Times, Music in the Air, 3 songbook spirituals/airs, plus Five Foot Two 1925 AABA C, I Got Rhythm 1930 B♭ chords only) and 20 pop charts-only. Repertoire tabs (4 tiers x course) in `repertoire.ts`: rep items map titles to ways (chartDrill, guitarStd, bassStd, chart, topic, vocal). Ear's "jazz" collection = the standards.

**D. Jazz roots shelf (piano pieces, scores)**: 24 library records, period `jazz-roots`: Joplin x17 (1899–1914), Turpin x2 (1899, 1903), Confrey Dizzy Fingers (1923, opening only), J.P. Johnson Carolina Shout (1926). Level 4–8 via pieceFacts/estimates. These are the only "jazz" with written notes at a real level; they are ragtime/stride, not standards.

## 2. Connections
- **Level and pieceFacts/whatNext:** the library pieces use them. Heads and standards do not: standards carry `level 1–5`, rep items `tier 1–4`; heads have no level at all. SPEC-REPERTOIRE-READING §2.11 defines "learned" (head + one realisation, 2 days, one cold) and a head difficulty card (SPEC-HOLISTIC-2 §8.2); not built.
- **K(L)** (`keySets.ts`): Repertoire has no key set. Comping/Improv use K_I(L), Harmony K_H(L); head drills use all 12 keys from day one. A tune's "learned" is one key (lead-sheet key), a second key = transposition mark (spec only).
- **Sub-areas:** k-tune feeds Comping (steps 1–5), Lines (11–15), connect (7–10), melodychords (6). k-istage ladder (`stageLadder`, codes 5b–8e, v6–v8) uses 17 chord-only standards as forms at Levels 5–8; stages below L5 use Roman-numeral forms. Vocabulary/licks stages use blues-f and rhythm-a only.
- **RBI scale rotation:** applies to k-istage on std forms (assignScales; half-bar subs only Level 5+ on non-std forms, `stageGen:370`); never on Harris stages. `ScaleRotation.tsx` and `rotationSheet` take any chart. Not tied to heads.
- **Style focus:** jazz is default main; bossa standards map to style brazil (`repLibrary:361`); others "jazz". Neighbour styles rest on the jazz core.
- **Registry (SPEC-CONTENT-REGISTRY):** head and real tune are descriptors 14/15, rep item 16; C9 migration (songs, heads, tunes, rep items) is planned, not built. Rule: one rank area per course; a head in Ear and Keys counts once per course.

## 3. US legal status (2026: published 1930 or earlier = PD)
| Tune | Status |
|---|---|
| Foster 1854, Root 1857 | PD, melody checked from Mutopia PD files. OK. |
| Indiana 1917, Love Me 1928, Mean to Me 1929, My Blue Heaven 1927, Five Foot Two 1925 | PD in US; Indiana/Love Me/Mean to Me/Blue Heaven also worldwide (all authors dead by 1955). Melody NOT served: `verify` pending owner check against period sheet music. Five Foot Two is US-only (Henderson d.1970, Lewis d.1959). Chart-only so fine. |
| I Got Rhythm 1930 | PD in US since 1 Jan 2026 (Gershwin; Ira d.1983 = EU/Israel not PD). Chart only. **Code conflict:** `heads.ts` header still forbids it as a melody ("worldwide only") although memory (12-09) says US law governs and SPEC-HOLISTIC-2 H2 says replace the rule; not applied. |
| 44 standards' changes | not melody; owner 2026-11-27: chord progressions not copyrightable. Titles used as identifiers. |
| Original heads (5) | ours. Owner glance still requested for `corner-light` (voice), not these. |
| Joplin, Turpin, Confrey 1923, Johnson 1926 | PD in US by publication year; Johnson d.1955 so worldwide too. |
**Unverified:** the 4 `verify:true` melodies (never written); `chartChecked:false` on every real tune; Hanley/Donaldson etc. death years come from references, "check against registration" (STANDARDS_LEGAL line 62) not done; recording-based claims none.

## 4. What was decided before
- jazz-folded-into-courses: no Jazz course; jazz = top of Ear + top of each instrument; style-focus supersedes the gating (no locks).
- positioning: jazz/Harris/prog depth; never copy Open Studio.
- us-copyright-law / my-songs-legal: US law; max PD (≤1930 jazz); standards wait for licensing; owner 12-09 "jazz-roots shelf" built (D above). Chord charts of all major standards OK; protected melodies not served.
- canon-piano-decisions / dominant-tensions / harris answers: secondary dominants to every degree, tritone-sub/backdoor on every degree, minor ii–V of the tritone sub = wave 4 (missing chart), A/B voicing alternation, no modes in Harris content.
- SPEC-REPERTOIRE-READING Q12: standard learned = melody + one realisation, 2 days.

## 5. Gaps
| Device / form | Today | Gap |
|---|---|---|
| ii–V–I | many (2–5, 12 keys) | fine |
| Minor ii–V–i | minor-blues, minor ii–V cycle, Autumn, Blue Bossa | no head with melody |
| Secondary dominants | sec-dominants-c (C only), Rep tier-2 | one key, no standard-embedded drill |
| Tritone subs | reharm devices, ladybird, coltrane-subs | minor ii–V of tritone sub missing |
| Modulation | ATTYA, Tune Up, Giant | chart only; no head, no level ladder |
| Rhythm changes | chart (B♭) + Fast Tracks (voice) | no melody head; only B♭ chart |
| Coltrane | Giant, subs | chart only |
| Forms with melody | AABA x1+3 verify, ABAC x1, blues, minor | no rhythm changes, no modulating head, no jazz-era PD melody served |
| Levels | heads no level; standards 1–5 not 0–8 | no Level = Grade mapping; improv stage uses its own 5–8 |
| Keys | heads one lead key | no K(L)-style ladder for tunes |

## Open questions
1. Apply the US-PD rule to heads (H2) now? That releases I Got Rhythm melody only if a checked transcription exists (none).
2. Who checks the 4 `verify` melodies, and from which period sheet (LoC/Levy)?
3. Level model for tunes: one difficulty card per head/standard on Level 0–8, or per realisation step?
4. Jazz levels: a spiral of forms (blues → ii–V–I → AABA → rhythm changes → minor → modulation → Coltrane) with PD/original heads at each rung, or standards by title?
5. Write more original melodies (owner: no Claude-composed music) — so who supplies melodies for rhythm changes and a modulating tune?
6. Add the missing minor ii–V-of-tritone-sub chart and a sec-dominant standard in several keys?
