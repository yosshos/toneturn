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

## Status 2026-12-22 evening

- #1, #3, #4: in 0.261.0. #6, #17 and the level part of #7: building. #12 (Touch L5-8): building. Exercise glyphs + side menu hidden during a take + "Too hard" on the look page: building.
- Next after them: #5 (return spacing), #8 (return after a break), #9 + #10 (progress inside the level), #11 ("advanced"), #13, #15, #16.

## Hostile review (owner-approved 2026-12-22; run AFTER all of the above is live)

1. Reviewers get the live app only: no specs, no CLAUDE.md, no earlier findings, none of our opinions. Role: a pianist looking for a reason to cancel. One each: beginner, intermediate, advanced; jazz and classical; and one sceptical piano teacher.
2. One task: prove it does not work. Compare with competitors and official syllabi, not with our rules.
3. A separate agent tries to refute every finding; only survivors reach the owner.
4. An outside eye: a screenshot pack + neutral prompt the owner gives to ChatGPT.
5. Must cover what the first round missed: piece coach mid-take, licks, games, promotion round at 6-8, pieces / reading / by ear over time, and whether a newcomer understands the exercise glyphs without the legend.

## Owner finds the audit missed

- 2026-12-22: By key shows a required key as an EMPTY ring until it is fully passed (SPEC-PRACTICE-BY-SUBAREA 4.5, five all-or-nothing marks): no progress per key. The first audit could not see the screen (slow load) and the intermediate one praised it. Proposal sent as an image (ring that fills, "N clean takes left", one bar for the level, no marks on keys not needed). APPROVED by the owner 2026-12-22 (docs/mockups/key-progress-rings.html). Build with #9 / #10, next free slot, from the one progress source. The hostile review checks every state mark in the app for "how far am I".
