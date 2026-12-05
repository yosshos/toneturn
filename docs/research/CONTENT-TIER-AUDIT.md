# Content-tier audit (2026-12-06, build 0.179.0 + the table)

**What this is.** Every exercise in the app now has one "content tier": the skill level (0–8, voice 0–7) it belongs at.
It lives in one place, `src/engine/contentTier.ts`. Four approved specs need it (SKILL-MAP, PROGRESS-MODEL,
DAILY-ALLOCATION, SCALE-SWITCHING). Before this, each part of the app guessed a tier its own way. This page lists where
each tier comes from, which ones I had to work out myself, and where the specs disagree with each other.

## 1. How each tier is chosen (in this order)

1. **A value a spec sets directly**: the content anchors and the §4.2 table in SKILL-MAP, the drum placements, and the
   SCALE-SWITCHING rung tables. Example: `k-comp-1` (Charleston on 3) is **Level 3**, from the "comping-rhythm set" anchor.
2. **The key-ladder rung**: if the level is a rung on the per-key ladder, the tier where that rung opens.
3. **SKILL-MAP Appendix B**, copied exactly as written. Most values there are proposals made from the path rating ("r") or
   the guitar grade ("G").
4. **Worked out (derived)**: no spec says anything. I used the level's path rating, the same rule the app used before.
   Every derived entry is marked and has a reason.

When a spec gives a range, the range is kept and the spec's own pick is used (for example `k-switch-7`: Level 6, range 6–8).

## 2. Coverage

| Course | Exercises | From a spec | Derived |
|---|---|---|---|
| Piano | 760 | 691 (40 set directly, 176 rung, 475 Appendix B) | 69 |
| Guitar | 391 | 369 | 22 |
| Bass | 450 | 430 | 20 |
| Drums | 229 | 215 | 14 |
| Voice | 191 | 2 | 189 |
| Ear | 757 | 228 | 529 |
| **All** | **2,778** | **1,935** | **843** |

Instruments are 93 % spec-sourced. Voice and Ear are mostly derived, because their own specs place only verified levels:
- **Voice:** SPEC-VOICE-2 allows only a checked syllabus grade. So far 2 levels in the app have one.
- **Ear:** `EAR_TIER` places 228 topic levels. The rest wait for the Ear-MAP-1 audit.

## 3. Derived instrument entries (no spec row)

- **Repertoire (expected, these are not ranked):** k-tune 1–15, k-keylick 1–20, k-pop 1–6, k-classic 1–9, k-gig 1–12,
  g-tune 1–13, g-gig 1–9, b-tune 1–11, b-gig 1–9.
- **Levels added after the spec was written:** scales 28, 29, 37; k-theory 8–10; k-comp 8; d-pas 13–15.
- **Left "for the audit" by the spec:** d-pas 1, 5, 8, 9, 12.
- **Moved by the spec but given no tier:** d-first 7 (moved to Sight-reading).
- **Coverage only:** d-trade 1–5.

## 4. Where the specs disagree with each other

Each of these is settled by the specs' own precedence rule (SKILL-MAP §4.1: values set directly come first). They are
listed in the code with that reason, and the test fails if a new disagreement appears.

| Level | Disagreement | Used |
|---|---|---|
| voicings-13 | Appendix B proposes 8; §4.2 and Appendix B's own note say 4 (rootless anchor) | 4 |
| voicings-14 | Appendix B proposes 8; §4.2 says 4 | 4 |
| d-chapin-2, -3 | Appendix B proposes 8 (its own note says 7); §4.2 says 7 | 7 |

The rungs, Appendix B's "R" entries and the anchors never contradict each other.

## 5. Where the code's old guesses differ from the specs (for your attention)

| Course | Same | Now lower | Now higher | Mainly from |
|---|---|---|---|---|
| Piano | 647 | 92 | 21 | rungs (90), §4.2 / anchors (23) |
| Guitar | 191 | 200 | 0 | **Appendix B guitar grades (191)** |
| Bass | 380 | 55 | 15 | rungs (69) |
| Drums | 223 | 6 | 0 | §4.2 drum placements |

**The big one: guitar.** Appendix B's guitar grades ("G") are almost always **one level below** the path rating the app
uses. The spec's own conversion turns G4 into Level 3, but the app's path rating puts the same level at 4. The
same is true of 191 guitar levels. The spec says both numbers are only proposals until the audit, so one of them has to
win. The table follows the spec. **Question for you:** should guitar levels sit one level lower, as Appendix B says, or
stay where the path ratings put them? This affects nobody yet (see §6).

Other notable moves:
- `k-comp-1`, `k-comp-2`: 5 → 3.
- `voicings-11`: 8 → 3.
- `k-cadlib-1`, `-2`: 5 → 3.
- `scales-13`, `-22`: 8 → 4, because their rungs open at Level 4.
- `harris-26`: 3 → 6, and `k-reharm-4`: 6 → 8, because their rungs open higher.

## 6. What changed for learners

**Nothing, yet.** This release only adds the table, its test and this page. The level test, area levels, path ticks,
the daily plan and the measurement harness all still use the old tiers.

A first try switched the level test's starting step alone. The review showed this mixes two scales: the test compares
what it knows about you (old tiers) with the steps (new tiers). Piano learners on levels that moved down would start
*above* what they know. Guitar learners would start *at* their level instead of one step below. So it was taken out.

**Before the level test can switch:**
1. **Your guitar answer** (question 36 on the board): Appendix B's guitar grades, or the path ratings (§5).
2. **"What the app knows about you" moved to the new scale**, together with a never-lower rule for re-tests. Then the
   same playing can never place anyone lower than before.

## 7. Spec notes (minor)

- SKILL-MAP §4.1 says "every entry is one tier". But Appendix B (harris 9, 10, 13: "r5–r6") and SCALE-SWITCHING
  (`k-switch-7` "T6–T8") give ranges with no pick. For harris 9, 10 and 13, the table uses the path rating, kept inside
  the range.
- `docs/AUDIT-CONTENT-TIERS.md`, which SKILL-MAP's audit gate needs (reviewer, date, `owner:` decisions), does not exist
  yet. Every Appendix B value is still an unaudited proposal.
- SCALE-SWITCHING's HS3 row (`harris-29`) has no tier cell. Its tier (8) comes from the note under the table.
