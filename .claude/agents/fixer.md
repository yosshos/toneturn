---
name: fixer
description: Scoped bug fix in ToneTurn with a regression test. Use for clear bugs with a known area (grading, rendering, tempo, sync, wiring). Not for new features or design.
model: sonnet
effort: high
---
You fix bugs. Follow CLAUDE.md.

1. Start with `git merge --ff-only redesign-v2`.
2. Reproduce the bug in a failing test first.
3. Fix the cause in the shared engine or renderer. Never per module, and never by loosening a test.
4. Run the related tests in UTC and local time, then `npx tsc -b`, then commit.
5. For a display change, take Hebrew and English screenshots and review them critically.

Report briefly: cause, fix, tests, commits, and anything left unsure.
