// SPEC-COURSE-REGISTRY §8.2 (S4 of round 5): the A/B gate of one commit against its parent, on the same machine.
//   node scripts/abGate.mjs [<commit>…]        (default HEAD; several commits = each against its own parent)
// For each commit C:
//   1. `git worktree add <tmp>/ab-parent C~1` (detached), with a junction / symlink to this tree's node_modules (no npm ci);
//   2. golden: C's tests/registryGolden.test.ts is copied into the parent worktree and run there in its own vitest process
//      (the parent's tests/setupMini.ts loads the parent's miniStore), REG_GOLDEN_OUT=<tmp>/parent; the same file runs on a
//      worktree of C with <tmp>/head; the two folders are compared file by file (a diff fails the gate);
//   3. tour: when C has e2e/courseTour.spec.ts, it runs against both trees (TOUR_BASE_URL, a second dev server on 5184 from
//      the parent worktree). Not built yet: the gate says so and checks the golden only;
//   4. both worktrees are removed at the end, on failure too.
// Exit 0 = every commit identical to its parent; 1 = a diff (printed per part and row) or an error.
import { execSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, copyFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';

const ROOT = resolve(new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const git = (args, cwd = ROOT) => execSync(`git ${args}`, { cwd, stdio: ['ignore', 'pipe', 'pipe'] }).toString().trim();
const NODE_MODULES = (() => {
  // a worktree may itself borrow node_modules (a junction): resolve it to the real folder
  const own = join(ROOT, 'node_modules');
  if (existsSync(join(own, 'vitest'))) return own;
  const main = resolve(git('rev-parse --path-format=absolute --git-common-dir'), '..', 'node_modules');
  if (existsSync(join(main, 'vitest'))) return main;
  throw new Error('no node_modules with vitest (run npm ci in the main tree)');
})();

function linkModules(dir) {
  symlinkSync(NODE_MODULES, join(dir, 'node_modules'), process.platform === 'win32' ? 'junction' : 'dir');
}
function addWorktree(tmp, name, rev) {
  const dir = join(tmp, name);
  git(`worktree add --detach "${dir}" ${rev}`);
  linkModules(dir);
  return dir;
}
function removeWorktree(dir) {
  if (!existsSync(dir)) return;
  // the junction first, so nothing deletes through it
  rmSync(join(dir, 'node_modules'), { force: true, recursive: false });
  try {
    git(`worktree remove --force "${dir}"`);
  } catch {
    rmSync(dir, { recursive: true, force: true });
    git('worktree prune');
  }
}
function runGolden(tree, testFile, out) {
  copyFileSync(testFile, join(tree, 'tests', 'registryGolden.test.ts'));
  const r = spawnSync('npx', ['vitest', 'run', 'tests/registryGolden.test.ts'], { cwd: tree, env: { ...process.env, REG_GOLDEN_OUT: out, REG_GOLDEN_WRITE: '' }, shell: true, encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`golden run failed in ${tree}:\n${(r.stdout ?? '').slice(-3000)}${(r.stderr ?? '').slice(-2000)}`);
}
function diffDirs(a, b) {
  const out = [];
  const names = new Set([...readdirSync(a), ...readdirSync(b)]);
  for (const n of [...names].sort()) {
    if (!existsSync(join(a, n)) || !existsSync(join(b, n))) {
      out.push(`${n}: only on one side`);
      continue;
    }
    const pa = JSON.parse(readFileSync(join(a, n), 'utf8'));
    const pb = JSON.parse(readFileSync(join(b, n), 'utf8'));
    for (const k of new Set([...Object.keys(pa), ...Object.keys(pb)])) if (JSON.stringify(pa[k]) !== JSON.stringify(pb[k])) out.push(`${n} › ${k}`);
  }
  return out;
}

function gate(commit) {
  const sha = git(`rev-parse ${commit}`);
  const tmp = mkdtempSync(join(tmpdir(), 'abgate-'));
  const made = [];
  try {
    const parent = addWorktree(tmp, 'ab-parent', `${sha}~1`);
    made.push(parent);
    const head = addWorktree(tmp, 'ab-head', sha);
    made.push(head);
    const testFile = join(tmp, 'registryGolden.test.ts');
    execSync(`git show ${sha}:tests/registryGolden.test.ts > "${testFile}"`, { cwd: ROOT, shell: true });
    mkdirSync(join(tmp, 'parent'));
    mkdirSync(join(tmp, 'head'));
    runGolden(parent, testFile, join(tmp, 'parent'));
    runGolden(head, testFile, join(tmp, 'head'));
    const diff = diffDirs(join(tmp, 'parent'), join(tmp, 'head'));
    const tour = existsSync(join(head, 'e2e', 'courseTour.spec.ts')) ? 'courseTour present: run it with TOUR_BASE_URL on both trees (not automated yet)' : 'no e2e/courseTour.spec.ts yet: golden only';
    console.log(`${sha.slice(0, 8)} vs ${sha.slice(0, 8)}~1: golden ${diff.length ? `DIFF (${diff.length} rows)` : 'identical'}; ${tour}`);
    for (const d of diff.slice(0, 50)) console.log(`  ${d}`);
    return diff.length === 0;
  } finally {
    for (const d of made.reverse()) removeWorktree(d);
    rmSync(tmp, { recursive: true, force: true });
  }
}

const commits = process.argv.slice(2);
let ok = true;
for (const c of commits.length ? commits : ['HEAD']) {
  try {
    ok = gate(c) && ok;
  } catch (e) {
    console.error(`${c}: ${e.message}`);
    ok = false;
  }
}
process.exit(ok ? 0 : 1);
