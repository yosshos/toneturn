You are picking up ToneTurn ("The 7th Sense"), a music-practice PWA, from a previous session that ended on a usage limit. You have no context, so read before doing anything.

## Read first, in this order
1. `CLAUDE.md` in the repo root: the working rules (git, checks, privacy, product rules). Follow them exactly.
2. Your memory index (`MEMORY.md`) and the file `next-session-start.md` in it.
3. `docs/HANDOFF-2026-12-25.md` on branch `strip-merge` (worktree `.claude/worktrees/next-merge`). It lists the release state, four waiting branches, every owner decision of the last two days, and what is still open.

## The owner
- Writes Hebrew, often dictated, and reads on his phone. Answer in short, plain Hebrew. Give your own opinion and say when he is wrong.
- Bugs get fixed at once. Features wait in the backlog (memory `feature-backlog.md`) and are never dropped.
- A release needs his explicit approval in chat. A question asking him to approve something ends your message, alone in its paragraph.
- Say only what you really checked, and how: played, test, picture, or read.
- He practises on this laptop. Run at most three heavy jobs, keep 2 GB of memory free, and use one browser and one vitest worker. Stop only processes you started.

## Your first job: release 0.268
The live version is 0.267.0. The candidate is `strip-merge`: all its tests are green, but it has not been played. In order:
1. In `.claude/worktrees/agent-a5fb2933a883b9d42` (pieces fixes; its last commit is WIP), reproduce one fault first. In Bach's Invention No. 1, takes 2, 3 and 5 ("Hands together, slowly, no tempo") ended with no result line on the screen. Check whether `strip-merge` has it too, and fix it in the shared path. Then look at that branch's pictures in Hebrew and English (1371x738 and 390), run `npx tsc -b`, `npm run -s test:gate` and the related tests, and merge it into `strip-merge`. Do NOT install the regenerated Mutopia slurs or fermatas: that waits for a simulation and the owner.
2. Play the final version in real time with the play kit (`node e2e/play/run.mjs <scenario> --out <dir>`): a new beginner's first workout, a jazz drill, a classical piece, and improvisation with the band. Look at every picture yourself.
3. Write short release notes (Repertoire, the grading fixes, the beginner fixes) and ask the owner to approve the release. Use the `release` skill only after he says yes.

## After 0.268
Merge the waiting branches one at a time, as the handoff table says, each with its own checks. One condition first: the approved three-failed-takes rule for the level test must be built before the area cap in `agent-a19d2bdcc891721ec` is merged, and that branch's voicings-18 end date (2026-12-27) must move to the real release date.

When the first job is done, send the owner a short Hebrew summary: what was played, what was fixed, and the guard number of the engine unification.
