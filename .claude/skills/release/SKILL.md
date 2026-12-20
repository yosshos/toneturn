---
name: release
description: Release ToneTurn — merge a reviewed branch into redesign-v2, bump version + CHANGELOG, run checks (also in UTC), commit with a private index, push to the release branch, CI promotes main only on green, verify the live bundle. Use for every deploy.
---

# ToneTurn release

Deploys are pre-approved. Run this in the main checkout (`C:\Users\user\Documents\Projects\ToneTurn`, branch `redesign-v2`). The working tree always carries uncommitted WIP (spec drafts, screenshots, `tsconfig.tsbuildinfo`, `docs/key-session-trace.txt`). Never commit those files, never stash them, and never run `git checkout -- .`.

Set `S` to the session scratchpad directory.

## 1. Merge the reviewed branch, if there is one
```bash
git merge --no-ff -q <branch> -m "Merge <what>: <one line>

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```
If the merge touches files that have WIP in the working tree, stop and handle that by hand.

## 2. Bump the version
Write the notes to `$S/notes.json` as `{"en": [...], "he": [...]}`. Keep them short, user-facing and free of single quotes. Then:
```bash
python -I .claude/tools/bump.py <X.Y.Z> $S/notes.json
```

## 3. Checks, in this order
- `npx tsc -b` must pass.
- `npm run -s test:gate > $S/gate.log 2>&1`. The only failures allowed are in `specsIndex`, and only those caused by untracked or WIP spec drafts.
- **No local full suite** (owner 2026-12-13, 2026-12-20): CI promotes after tsc + the gate + the build, then runs the full suite in 4 shards that never block, so a local run duplicates it. Locally: `npx tsc -b`, the gate above, and the related tests each merged branch already ran. Run a local full suite only when CI is down or a CI failure needs a local repro (`TZ=UTC npx vitest run <files>`). A test that fails alone in CI is real.
- Coach phrases changed? Re-record the voice lines first (`npm run -s voice:lines` then `node scripts/voice/render.mjs --src coach`) and commit `public/voice/en`; `voiceFiles` fails otherwise.
  - If something fails, rerun only the failing files on their own.
  - Perf budgets and timeouts (badgesGuard, keyMatrixPerf, placementSim, switchGen, tendency, drills, bassContent, pieceInstrument) are known to be load-sensitive. They count as passing if the change does not touch their code.

## 4. Commit with a private index
This keeps the WIP out of the commit.
```bash
export GIT_INDEX_FILE=$S/priv.idx; rm -f $GIT_INDEX_FILE; git read-tree HEAD
git add package.json src/version.ts   # plus any other release files
git commit -q -m "X.Y.Z: <summary>

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
unset GIT_INDEX_FILE; git reset -q -- package.json src/version.ts
```
Never use `--no-verify`.

## 5. Check specsIndex on the clean commit
The local run is polluted by untracked drafts, so check it in a separate worktree:
```bash
git worktree add -q --detach $S/wtrel HEAD
```
Then, in PowerShell, link `node_modules` and run the test:
```powershell
New-Item -ItemType Junction -Path "$S\wtrel\node_modules" -Target "<repo>\node_modules"
```
```bash
cd $S/wtrel && npx vitest run tests/specsIndex.test.ts
```
It must pass. Afterwards remove the worktree: `git worktree remove -f -f $S/wtrel`.

## 6. Push to `release` (owner 2026-12-20: fast release)
```bash
git push -q origin redesign-v2:release
```
Never push to `main` directly. The workflow (`.github/workflows/pages.yml`) runs the typecheck, the gate set and the
build on `release` (~10 min); on green it fast-forwards `main` (Netlify builds `main`) and deploys Pages. The full
suite runs in 4 parallel shards (`suite` job) and never blocks: after the release, check the shards and fix any red
in the next release. Perf budgets run in a separate non-blocking job.

## 7. Verify (run in the background)
```bash
id=$(gh run list -b release -L 1 --json databaseId -q '.[0].databaseId'); gh run watch $id --exit-status >/dev/null 2>&1; gh run view $id --json conclusion,jobs -q '.conclusion'
git fetch -q origin main && git branch -f main origin/main
js=$(curl -s https://7sense.netlify.app/ | grep -o 'assets/index-[^"]*\.js' | head -1); curl -s https://7sense.netlify.app/$js | grep -o 'X\.Y\.Z' | head -1
```
Red gate or build: nothing went live. Red `suite` shard: it is live; fix in the next release. Read `gh run view $id --log-failed`, fix, and release again (a patch version). The site
can take a few minutes after `main` moves. If `gh run watch` drops because of the network, run it again.

## 8. Clean up
Delete merged agent worktrees without asking:
```bash
git worktree remove -f -f <path>; git branch -D <branch>
```
Then update the `next-session-start` memory, and tell the owner in Hebrew what went live.

## 9. Diminishing-returns check (owner 2026-12-09)
Run `python -I .claude/tools/churn.py 7`. If the verdict is DIMINISHING RETURNS, tell the owner in the release summary: name the re-tuned constants or rules, the number of tests touched, and the commits re-running sims. Freeze those rules until real-user data asks for a change (see memory pass-rule-freeze).
