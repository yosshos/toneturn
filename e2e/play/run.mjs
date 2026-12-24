// Plays the piano app in real time and reports what it said back.
//   npm run play:short                     the short run before every release (workout to its end, one piece, one improvisation)
//   npm run play:full                      every scenario (engine or playing-screen changes)
//   node e2e/play/run.mjs workout piece    named scenarios (files e2e/play/<name>.play.ts); options: --lang he --w 390 --h 844 --out <folder>
// It refuses to start beside another run (a lock file), waits for free memory, starts a dev server of its own and always stops
// it (by process id) — also after a failure or Ctrl+C.
import { spawn, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, openSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import os from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SHORT = ['workout', 'piece', 'improv'];
const FULL = ['workout', 'piece', 'improv', 'improvBlock', 'keySession', 'fingers', 'climb', 'phone', 'workoutPiece', 'technique', 'blockEnd', 'stops'];
const START_GB = 2;
const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..', '..');
const LOCK = join(os.tmpdir(), 'toneturn-play.lock');
const need = createRequire(join(ROOT, 'package.json'));
const pkgDir = (n) => dirname(need.resolve(`${n}/package.json`));
const free = () => Math.round((os.freemem() / 2 ** 30) * 100) / 100;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const args = process.argv.slice(2);
const opt = (k, d) => {
  const i = args.indexOf(`--${k}`);
  return i < 0 ? d : args.splice(i, 2)[1];
};
const lang = opt('lang', 'en');
const w = opt('w', '1371');
const h = opt('h', '738');
const out0 = opt('out', process.env.PLAY_OUT);
const grep = opt('g', ''); // --g "part of a test's name"
const picked = args.length ? args.flatMap((a) => (a === 'short' ? SHORT : a === 'full' ? FULL : [a])) : SHORT;
for (const p of picked)
  if (!existsSync(join(HERE, `${p}.play.ts`))) {
    console.error(`No scenario "${p}". Scenarios: ${readdirSync(HERE).filter((f) => f.endsWith('.play.ts')).map((f) => f.replace('.play.ts', '')).join(', ')}`);
    process.exit(2);
  }
const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
const OUT = resolve(out0 ?? join(ROOT, 'test-results', 'play', stamp, 'out'));

// ── the lock ──
const alive = (pid) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
};
if (existsSync(LOCK)) {
  const o = JSON.parse(readFileSync(LOCK, 'utf8') || '{}');
  if (o.pid && alive(o.pid)) {
    console.error(`Another played run is going (process ${o.pid}, since ${o.at}, ${o.root}). Two runs at once spoil each other's timing: wait for it to end.`);
    process.exit(3);
  }
  rmSync(LOCK, { force: true });
}
writeFileSync(LOCK, JSON.stringify({ pid: process.pid, at: new Date().toISOString(), root: ROOT }), { flag: 'wx' });

let server = null;
let tests = null;
const killTree = (p) => {
  if (!p?.pid || p.exitCode !== null) return;
  try {
    if (process.platform === 'win32') execFileSync('taskkill', ['/F', '/T', '/PID', String(p.pid)], { stdio: 'ignore' });
    else p.kill('SIGKILL');
  } catch {
    /* gone */
  }
};
let cleaned = false;
const clean = () => {
  if (cleaned) return;
  cleaned = true;
  killTree(tests);
  killTree(server);
  rmSync(LOCK, { force: true });
};
process.on('exit', clean);
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => (clean(), process.exit(130)));
process.on('uncaughtException', (e) => (console.error(e), clean(), process.exit(1)));

// ── memory, port, server ──
for (let i = 0; free() < START_GB; i++) {
  if (i === 0) console.log(`Waiting for ${START_GB} GB of free memory (now ${free()} GB)…`);
  if (i >= 120) {
    console.error(`Not started: ${free()} GB free after 20 minutes, ${START_GB} GB needed.`);
    process.exit(4);
  }
  await sleep(10_000);
}
const port = await new Promise((ok, no) => {
  const s = createServer();
  s.on('error', no);
  s.listen(0, '127.0.0.1', () => {
    const p = s.address().port;
    s.close(() => ok(p));
  });
});
mkdirSync(OUT, { recursive: true });
const url = `http://localhost:${port}`;
const log = openSync(join(OUT, 'server.log'), 'a');
server = spawn(process.execPath, [join(pkgDir('vite'), 'bin', 'vite.js'), '--config', join(HERE, 'vite.play.config.ts'), '--configLoader', 'runner', '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: ['ignore', log, log] });
for (let i = 0; ; i++) {
  if (server.exitCode !== null || i > 240) {
    console.error(`The dev server did not start; see ${join(OUT, 'server.log')}`);
    process.exit(1);
  }
  if (await fetch(url).then((r) => r.ok, () => false)) break;
  await sleep(500);
}
console.log(`Playing: ${picked.join(', ')} · ${lang} ${w}x${h} · server ${server.pid} on ${port} · ${free()} GB free · ${OUT}`);

// ── the run ──
const t0 = Date.now();
tests = spawn(process.execPath, [join(pkgDir('@playwright/test'), 'cli.js'), 'test', '-c', join(HERE, 'play.config.ts'), ...picked.map((p) => `[\\\\/]${p}\\.play`), ...(grep ? ['-g', grep] : [])], {
  cwd: ROOT,
  stdio: 'inherit',
  env: { ...process.env, PLAY_URL: url, PLAY_OUT: OUT, PLAY_LANG: lang, PLAY_W: w, PLAY_H: h },
});
const code = await new Promise((r) => tests.on('exit', (c) => r(c ?? 1)));
const mins = Math.round((Date.now() - t0) / 6000) / 10;
console.log(`\n${mins} min. Diary, numbers and pictures: ${OUT}`);
for (const f of readdirSync(OUT).filter((f) => f.endsWith('.json'))) {
  const r = JSON.parse(readFileSync(join(OUT, f), 'utf8'));
  console.log(`${r.faults.length ? 'FAULTS' : r.script.length ? 'SCRIPT' : 'ok'}  ${r.name}: ${r.takes.length} takes, ${r.minutes} min${[...r.faults.map((x) => `\n    app: ${x}`), ...r.script.map((x) => `\n    script: ${x}`)].join('')}`);
}
clean();
process.exit(code);
