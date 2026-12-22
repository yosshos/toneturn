# Piano product audit 2026-12-22: merged findings and status

Reports: beginner-he.md, intermediate-he.md, advanced-he.md (18 personas).

| # | Finding | Fix (shared path) | Status |
|---|---|---|---|
| 1 | Placed level ignored in what is offered; no level shown after the test | one working level, floor = placed - 2, shown as placed | building |
| 2 | Minor reading passages carried the major signature | ladder key = relative major, mode filter | live 0.260.1 (done) |
| 3 | Score too small on wide screens | one size rule from 1024 px | building |
| 4 | By key slow load, page hangs, voice popup on the first workout | measure in production, then fix | building |
| 5 | Beginner: 0 of 98 items passed in 25 sessions (each returns only every 7-8 sessions, below target) | spiral: an item at target with checks owed returns every 2-3 sessions, first take cold at target; pass rules untouched | APPROVED 2026-12-22, build after #1 |
| 6 | Daily workout serves the other track's drills | stepInTracks inside keyMatrix | done, not released |
| 7 | Up to five different "what next" pointers | one next-step source (engine/nextStep.ts) | done, not released |
| 8 | Return after 14 and 90 days identical | long-gap step: cold checks, step-down by gap, re-test offered | APPROVED (over 30 days: return session + level test offered) |
| 9 | Level 4 to 5 takes about 3 months; level invisible meanwhile | progress inside the level | APPROVED (keep the requirement, show progress inside the level) |
| 10 | Fading marks fill the bar at the moment of success | light review mark | with #9 |
| 11 | Level test starts at the bottom for strong players, about 46 min | an "advanced" self-report option | APPROVED ("advanced" option starts at level 5) |
| 12 | Touch capped at 4 (balance has content L1-4 only); nothing beyond L8 | skip a sub-area whose content ends; content later | owner asked to check content: ladder L5-8 exists in SPEC-LEVELS-BY-COMBINATION 4.1/4.3 but steps never built (balance@5-8, dynamics@8 = GAP); APPROVED: 5 levels being built (skip rule only until then) |
| 13 | Key session flat at T6-T8 from day 3 | challenge policy; practiceNoStall T6-T8 | after #1 |
| 14 | Improvisation and repertoire: two level sources | working level (#1) | with #1, verify |
| 15 | Promotion round may never compose in Reading L4-5 | extend roundComposable.sim | next |
| 16 | English / raw sub-area names in Hebrew, bidi | one label function | next |
| 17 | Barry Harris, blues, altered scales tagged shared for classical-only | tag jazz | done, not released |
| 18 | Minor texts and content holes (see reports) | - | later |
