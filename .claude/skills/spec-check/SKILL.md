---
name: spec-check
description: Completeness gate for every ToneTurn spec or feature before the owner sees it. Run it after drafting a spec, before an agent builds, and before reporting a feature done. It runs the hole-finding checklist, adversarial-learner simulations and a fresh-context red-team review.
---

# Spec completeness gate (owner rule 2026-12-09)

The owner should never be the one to find a hole. Run all four steps before any spec reaches him and before a build starts.

**Step 0, the resolution gate (owner 2026-12-09):** before ANY change to a rule, threshold or sim target, run `python -I .claude/tools/churn.py 7` and write three numbers in the spec: the learner-facing delta (days, takes or minutes), the cost (agent-hours and test files touched), and whether a downstream safety net already catches the error (spaced review, promotion round). If the delta is under about a day or 10% of minutes, there is a safety net, and the only evidence is intuition or sims: do not build. Freeze the rule and wait for real-user data. Tests must reference the rule's constants, never hardcode their values.

## 1. The checklist

Answer each item in the spec itself. When an item doesn't apply, write "n/a" with one line saying why.

**Measurement** (anything that moves a level, a tempo, XP or a badge):
1. What is the evidence unit, and what exactly counts as clean? Give numbers per level.
2. What is the pass rule? Count sessions (≥ 2 h apart, `COLD_GAP_H`), never days. Calendar time is allowed only for the streak and for forgetting.
3. Memory vs skill: can a repeated item be credited from memory? If so, apply freshness decay (SPEC-AREA-MEASURE §1.2), weighted by gap, length, complexity and exposures.
4. How does a take map to a tier, and how is the level computed? Through the one engine: `creditOf`, `axisRankStageA`, `promote()`. Never a second scorer.
5. What does ready, then round, then level look like? What is the retry wait, and what is the decay or refresh?
6. Challenge must keep rising while the shown rank lags.

**Coverage:**

7. Does every course apply? Name them (keys, guitar, bass, drums, voice, ear), or say why one is excluded.
8. Does every module apply? Name them (key session, by topic, daily workout and its blocks, licks, Encore, piece coach, level test, rounds, My song, games). Fill a module × area table.
9. Does every input apply (MIDI, mic, none)? When one can't be judged, show "not measured", never a guessed level.

**Learner journeys:**

10. Beginner on day 1: what does the screen show, with no zeros and nothing empty?
11. Returner after 2 weeks and after 3 months.
12. Strong player placed high.
13. Teacher view.
14. Offline, reload mid-flow, or switching device: never lose progress.

**Adversarial:**

15. How can a learner game it? Consider repetition, memorising, lucky takes, tiny sessions, warm-ups and other ways of farming.
16. How could a real learner be wrongly held back? Consider a strict threshold, a missing content tier, or a mic learner.

**Constants:**

17. Every number has a reason (research, with a source, or the owner) or carries a **guess** flag plus a calibration plan (simulation and the two calibration accounts).

**Display:**

18. Every display change gets at least one Hebrew and one English screenshot (390 px, plus 320 when space is tight), reviewed critically for truncation, overflow, contrast, RTL order and stray content.
19. Every exercise fits one screen, text fits its buttons, and the design kit is the only source of components.
19a. Screenshots use long, real-like data: big counts, the longest names and titles, long status lines. No word may break mid-word. Never use `overflow-wrap: anywhere` on a label in a flex row (added 2026-12-09, after the owner saw "Technique" one letter per line).

**Consistency:**

20. No two layers: grep for the old path and list what gets deleted.
21. Which existing specs are amended? List them in an amendments section, and keep SPECS-INDEX in step.
22. Owner principles: check every memory rule that touches this area (MEMORY.md index).

## 2. Adversarial simulation

For each rule that moves a level or a tempo, simulate with the real function, never a copy:
- a memoriser;
- a lucky-sloppy learner (p = 0.3 / 0.5 / 0.7);
- a returner;
- a genuine strong learner.

Gates: p = 0.3 passes at most about 0.4 of the time; p = 0.5 at least about 0.75; a memoriser gets no faster than fresh material; a genuine learner is not slowed.

## 3. Red team

Start a fresh-context agent with only the spec, this checklist and the code paths, briefed: "Find the holes; be adversarial; list each as a failure scenario with a file or section reference." Allow at most 2 rounds. Zero blockers means build.

## 4. Post-mortem

When the owner finds a hole anyway, add the missing question to this checklist the same day, and say so in the reply.
