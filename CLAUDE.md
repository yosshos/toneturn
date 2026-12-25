# ToneTurn: working rules for every session and agent

ToneTurn ("The 7th Sense") is a music-practice PWA built with React, TypeScript and Supabase.
- Work branch: `redesign-v2`. Live site: 7sense.netlify.app.
- The owner writes in Hebrew. Owner-facing text is short and plain.

## Git and files
- Agents in a worktree start with `git merge --ff-only redesign-v2`, and commit as they go.
- Never commit:
  - `tsconfig.tsbuildinfo`
  - `docs/key-session-trace.txt`
  - `*.tmp.*`
  - `test-results/`
  - `docs/*shots*`
  - `design-preview/`
  - `.claude/board`, `.claude/docs-src`, `.claude/downloads`
- Never run `git checkout -- .`, a bare `git stash pop`, or `--no-verify`.
- Never run `sed -i` on CRLF files. Edit them with Python using `newline=''`.
- End every commit message with: `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`

## Checks
- Run `npx tsc -b` before every commit.
- Agents run only the related test files, in UTC (`TZ=UTC`) and in local time.
- Fast release (owner 2026-12-20): CI promotes after tsc + `test:gate` + build (~10 min). The full suite then runs in CI in 4 parallel shards and does not block; a red shard is fixed in the next release. No local full suite before a release; run it locally only to reproduce a CI failure. The owner practises on this laptop, so keep heavy jobs few.
- A test fails only under load if it passes when run alone (daGolden, badgesGuard, keyMatrixPerf, drills…). Anything that also fails alone is real.

## Data and privacy
- The DB is read-only: `python -I .claude/tools/db-query.py -e "SELECT …"`.
- Never print user ids, emails, tokens or keys.
- Migrations: dry-run first (`begin; … rollback;`).
- Edge functions: `python -I .claude/tools/edge-fn.py deploy <slug> <verify_jwt>`.

## Product rules (details in memory)
- **One shared engine per concern.** Drills, pieces, licks, reading and voice share renderers, graders and session frames. Fix a bug in the shared path, never per module. Leave no old layer beside a new one.
- **Build screens from the approved mockup.** Never invent a design. List every difference from the mockup.
- **Hebrew:**
  - the word for level is רמה; דרגה means scale degree only;
  - English area names, ranges and tempos go in their own `<bdi>` isolates;
  - no isolate may hold a list.
- **Screen text:**
  - no emoji;
  - no discouraging zeros;
  - every set of marks has a legend;
  - text fits its button;
  - an exercise fits one screen.
- **Screenshots:** each display change gets at least one Hebrew and one English screenshot (390 px, and 1280 where relevant). Review them critically.
- **Content:** verified theory only. Public-domain music only, under US law. No Claude-composed pieces or melodies; rule-written backings over given progressions are allowed (owner 2026-12-25).
- **Pass rules are frozen.** Change one only on an owner decision.

## Agent types (`.claude/agents/`)
Pick the agent by the task:
- `investigator`: read-only diagnosis.
- `fixer`: a scoped bug fix with tests.
- `builder`: a spec-driven feature or UI.
- `content`: data and library pipelines.

A brief then needs only the task, the files, what done looks like, and a hard stop.

## Working efficiently (owner 2026-12-18)
- Delete the old layer in the same change; put grep proof in the report.
- Bugs with a plausible cause go straight to a fixer (verify, then fix); no separate investigation pass.
- Run only the related tests, `npx tsc -b` and `npm run -s test:gate`. Slow sweeps (daGolden etc.) only when the change touches them; the full suite runs in CI.
- Stay inside the brief's scope and hard stop; report anything else instead of doing it.
- Engine changes (drills, tempo, levels, plans) also run the engine sweep set: practiceNoStall, keySession2.sim, ownTempoSweep, notYetAndZeroSweep, achievementSweep, areaTierSweep, progressSweep, measureSim.
