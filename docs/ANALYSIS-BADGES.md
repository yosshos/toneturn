# Analysis: badges, an audit and a proposed catalogue (2026-11-29)

Read-only analysis by an agent; condensed and saved by the main session. The owner asked on 2026-11-29 to **keep badges** and to make sure enough moments earn one: persistence, topics, tempo rises, new skills, first hands together, first contrary motion.

## 1. Today

**Two overlapping systems.**
- **Badges:** 1,784 in `badges.ts` and `gameBadges.ts`. Each is earned once, celebrated with an overlay and kept on the shelf.
- **Awards:** 39 tiered awards in `achievements.ts`, Bronze to Diamond, each announced with a toast.

On top of both, streak milestones (`streak.ts`), the unit seal, NewBestTempo and game tiers each have their own moment.

**About 1,500 badges are machine-generated:**

| Family | Count |
|---|---|
| Family-level titles | 925 |
| Per-family milestones for bass, drums and voice | 300 |
| Sub-skill | 120 |
| Skill band | 108 |
| "Around the Clock" keys | 95 |
| Per-game | 96 |
| Area metals | 48 |

SPEC-PROGRESS-MODEL already retires 156 of them: the 48 area badges, the 108 skill-band badges and three specials. Many of the generated names are child-like ("Shower Singer", "Black Belt"), use metal words, or reward volume.

**Bugs and misfits:**
- **"Contrary Motion" is tied to the wrong level.** It is `tech:scales:5`, which is harmonic minor; contrary motion is scales level 4.
  - 29 of 98 families have title lists that don't match their level count.
  - 198 levels have no badge at all.
- **No first-hands-together badge.** The nearest is "Twin Engines", which needs even hands within 3 % and takes months.
- **Five awards depend on counters that are never written:**
  - four never fire at all: `fine-pitch`, `fretboard-all`, `eq-third`, `duels-won`;
  - `steady-8` works only through a fallback.
- **The shelf shows discouraging zeros:** "4 / 645" (Badges.tsx:249), "0/120" (Badges.tsx:274) and "0 / 0" (Stats.tsx:1012).
- **Metal words** appear on tiles, the share card, the unlock note, award tiers and the monthly challenge.
- **The unlock overlay** (BadgeUnlock.tsx) shows "New badge!" and "Nice!", 14 particles, a celebrating Toni and metal tiers. That clashes with the mature design language.
- **Persistence is counted three times** (badges, awards, streak milestones), and none of it forgives a missed day.
- **The tempo-record count is noisy,** because the tempo ladder rises on every clean take.
- **Several specials reward volume or the clock:** midnight, dawn, weekend, "300 answers a day".

## 2. Gaps

Today nothing rewards:
- first hands together, contrary motion (correctly), first sight-reading (`page-sight`), first by ear (`ear-fresh`) or first from memory (`unaided`);
- the first improvised chorus, a new concept on the path, or a Level-up (once the ranks retire);
- breadth across the new areas, or depth (the statusLadder rungs `keys12`, `fingers` and `language`);
- a memorised piece or My song;
- Ear promotion rounds;
- teacher assignments or progress between lessons;
- forgiving habit (weeks, hours, coming back after a break).

## 3. Research

These findings are mostly from search snippets; only the Duolingo page was read in full.

**What products do:**
- **Duolingo** (Dec 2023) separates milestone awards, unique surprise accomplishments and personal records.
- **Strava** gives a PR only against an earlier effort, never on the first try.
- **Apple Fitness** needs a 10-day baseline before records, uses cumulative milestones, hides some awards, and lets you pause rings.
- **Melodics** keeps trophies after a missed day and shows records as outlines that fill in.
- **Yousician and Simply** use weekly, forgiving streaks.

**What the evidence says:**
- **Gamification has small positive effects.** Sailer & Homner 2020 is a meta-analysis; exact figures are unverified.
- **Badges steer activity.** Hamari 2017 and Anderson et al. 2013 both found this; the 2020 follow-up found most users are indifferent.
- **Expected rewards that are engagement-contingent undermine intrinsic motivation the most** (Deci, Koestner & Ryan 1999: d about −0.40, completion-contingent −0.36). Informational feedback and unexpected rewards do less harm.
- **Reward-heavy courses can backfire** (Hanus & Fox 2015).

**Design consequences:**
- Badges are information: they name the measured fact.
- No badges for volume or for the clock.
- Firsts are surprises.
- Habit badges forgive missed days.
- Records are kept separate from badges.
- A few strong badges beat many generated ones.

## 4. Proposed catalogue: 70 definitions in 12 families

**Rules:**
- Measured data only. Placed or level-test levels, XP-only rows and Show-me / Listen-first takes never count.
- The novelty rule applies: reading badges count only `page-sight`, and ear badges count only `ear-fresh`, fresh Ear answers or passed rounds.
- No badges for answer, take or minute counts within one day, and none for time of day.
- Tiers are I–IV and never metal; an upgrade is the same badge gaining a pip.
- Names are at most 3 words, with no "Master" and no exclamation marks.
- Area names go through `axisLabel()`, and levels through `levelLabel()`.

**Families:**
- **F · Firsts (21, hidden until earned):**
  - first session, first clean take, first exercise closed;
  - **hands together** (a clean item whose itemId has `RL`);
  - **contrary motion** (a clean `RL` item with `:contrary`);
  - first sight-reading (`page-sight`), first by ear (`ear-fresh`), first from memory (`unaided`);
  - all 12 keys (the `keys12` rung);
  - first chorus (improvBest at or above its pass bar), first transcription, first lick, first standard;
  - first barre, a bend in tune, first walking line, first groove, first phrase in tune;
  - first dictation, three days running;
  - **"Back at it"**: 2 practice days in the week after a gap of 7 or more days.
- **L · Levels (6, the backbone):**
  - an area's First steps (the "new skill" moment);
  - area Level n, course Level n;
  - every area at Level ≥ 1;
  - an area at its top level;
  - two courses.

  Placed levels never award these badges, and the +100 XP stays with the level-up event.
- **P · Persistence (5, tiered, forgiving):**
  - streak: 7 · 30 · 100 · 365 days;
  - **steady weeks** (at least 3 practice days in the week): 4 · 12 · 26 · 52;
  - **hours played** (active time only): 5 · 25 · 100 · 500;
  - full sessions: 10 · 50 · 150 · 365;
  - monthly challenges: 1 · 3 · 6 · 12.
- **T · Tempo (5):**
  - items closed at the target tempo: 10 · 50 · 200 · 500;
  - **tempo climb** on one item, measured against its first clean ♩: ×1.25 · ×1.5 · ×2;
  - headroom (closed at 1.25 × target or more);
  - guitar chord changes per minute;
  - drum rudiment speed.

  The noisy tempo-record count is retired. NewBestTempo stays as feedback, not as a badge.
- **D · Depth (8):**
  - twelve keys, in the fingers, in my language (the statusLadder rungs);
  - a phrase in every key (Encore);
  - even hands;
  - guitar positions, barre in six keys;
  - lick vocabulary.
- **C · Concepts and path (3):**
  - concepts ✓ on the path: 10 · 40 · 100 · 200;
  - units sealed (the new seal rule);
  - Ear topics secured (replaces the 120 sub-skill badges).
- **B · Breadth (1):** a full week in which every counted area got a measured take.
- **R · Repertoire (4):** standards, an advanced piece, by heart (the `fingers` rung on a piece), My song (needs a source marker on the item).
- **E · Ear, reading and theory (6):**
  - fresh ears (`ear-fresh` takes), sight-reading (`page-sight` takes);
  - transcription level, pitch memory;
  - fine pitch (the counter must be written first);
  - the weekly puzzle.
- **V · Voice (4):** the four voice milestones as tiers, a steady note, an octave in tune, range mapped.
- **G · Games (2):**
  - course games at Stage 3 · 5 · 6;
  - per-game stages, shown only on game pages.

  Game scores become records.
- **S · Social and teacher (5):**
  - friends;
  - league (♭7 · 9 · ♯11 · 13);
  - teacher assignments passed;
  - between lessons (3 or more items closed between two lessons);
  - shared and learned (a friend closed a phrase you shared).

**Pacing target**, to be checked by `badgePacing.test.ts` against synthetic histories and the owner's two calibration accounts:

| Period | Target |
|---|---|
| Week 1 | About 1 per practice day |
| Weeks 2–4 | About 2 a week |
| Months 2–3 | About 1 a week |
| Months 4–12 | 2–3 a month |
| Year 2 on | 1–2 a month |

- At most one full moment per session.
- No week without a badge in the first 6 weeks, for anyone practising at least 3 days a week.
- At most 6 badges a week.

**Retire, merge and fix:**
- **Retire** the generated families and the volume and clock specials. No users exist yet, so no notices are needed.
- **Merge** awards and badges into one "Badges" / "תגים" shelf with tiers I–IV.
- **Add a separate records strip:** longest streak, best week, highest clean ♩ per family, drum records, longest right-answer run.

## 5. Shelf and unlock moment

**The shelf** is in Progress → Badges, filtered by course. From top to bottom:
1. **Recent:** the last 3, each with a fact line ("C major · hands together · ♩72 · 3 Dec").
2. **Next up:** at most 3 badges that are already started, worded as what remains ("2 more keys"). Never a ratio, and the bar is drawn to at most 92 %.
3. **Earned:** earned badges only, by family. Headers show a count only ("8 badges"). Tier pips show filled, plus an outline for the next tier.
4. **Records strip.**

Hidden firsts are never hinted before they are earned. The empty state reads: "Your first badges come with your first exercises." Each tile links to its source (path node, area row, item, game or class). Badges never come from placement.

**The unlock moment** follows §6.11 of the progress model:
- **Timing:** queued, never during a take, a count-in or a coach run.
- **One per session.** If a Level-up happens, it leads and any badge becomes one line inside it ("Also: Hands together"). Otherwise one card shows, by priority L > F > D/T > C/R/E > P > S/G, and the rest go to SessionEnd as "+2 badges on the shelf".
- **The card:** a centred Paper disc that stacks in (≤ 0.8 s), with no particles, no auto-advance and no celebrating Toni. Kicker "Badge · Piano", the name, one fact line, and one "Continue" button.
- **The feed:** only Levels, course levels, the first standard and persistence tiers III–IV post to the feed. Firsts are private by default.

## 6. Owner questions (recommended answers)

1. **Replace the roughly 1,500 generated badges with the 70 definitions?** Recommended: yes, keeping the curated guitar, bass and voice specials.
2. **Should badges pay XP?** Recommended: no, because informational feedback beats expected rewards. XP stays with practice, the level-up (+100) and the seal (+50). The alternative is +10 for firsts only.
3. **Should firsts be surprises?** Recommended: yes. Milestones show under "Next up" only once started; Levels are always previewed in the area rows.
4. **What should persistence count most?** Recommended: steady weeks and hours played. Keep streak badges at 7 · 30 · 100 · 365, and add the hidden "Back at it" badge.
