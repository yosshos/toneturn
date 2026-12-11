// SPEC-DESIGN-PASS §4 (retired in the chrome) and §10 step 2: a crawl of every screen's source for the retired
// component classes. It reports first (a table of what is left, per class and file), then fails: (1) a file the design
// pass already moved to the kit (MIGRATED) may hold none; (2) no file may hold more than its recorded ceiling, so the
// count only goes down. Refresh the ceilings after a migration with RETIRED_CEILINGS_WRITE=1 (they may only fall).

import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = join(__dirname, '..');
const UI = join(ROOT, 'src', 'ui');
const FIXTURE = join(__dirname, 'fixtures', 'retiredClassCeilings.json');

/** The retired classes (§4 end): the old card and tile classes, the coloured settings circles. */
const RETIRED = ['set-card', 'pt-card', 'tc-card', 'ov-card', 'ps-tile', 'pgt-tile', 'diag-card', 'ss-ic'] as const;
/** `btn … mega` outside exercises and games: counted per file (exercise and game files are allowed, see EXERCISE). */
const MEGA = /\bbtn\b[^"'`\n]*\bmega\b|\bmega\b[^"'`\n]*\bbtn\b/g;
/** Files whose screens are exercises or games (their own big-button language, §0.1). */
const EXERCISE = /(Game|Games|Rush|Lesson|Exercise|Drill|Take|Quiz|Puzzle|Echo|Flight|Highway|Runner|Catch|Sprint|Race|Duel|Ghost|Vocal|Sing|Perform|Improv|Brief|Round|Test|Placement|Intake|Onboard|Welcome|Splash|Tuner|Metronome|Coach|Studio|Arcade|Peak|Hold|Lock|Mirror|Elevator|Jump|Rebound|Border|Brother|Caller|Crossword|Enclosure|Guide|Call|Tonnetz|Euclid|Reharm|Transcribe|Slowdown|Groove|Mixer|Drone)/;
/** Files the design pass moved to the kit: zero retired classes, no mega buttons. */
const MIGRATED = ['src/ui/kit/index.tsx', 'src/ui/CoachTilt.tsx', 'src/ui/kit/charts/Columns.tsx', 'src/ui/kit/charts/Line.tsx', 'src/ui/ProgressOverview.tsx', 'src/ui/ProgressTime.tsx', 'src/ui/SkillMap.tsx', 'src/ui/MeScreen.tsx', 'src/ui/SettingsScreen.tsx', 'src/ui/Diagnostics.tsx', 'src/ui/DeviceCard.tsx', 'src/ui/SoundQuality.tsx'];

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : e.name.endsWith('.tsx') ? [join(dir, e.name)] : []));
}

function countFile(raw: string, file: string): Record<string, number> {
  // comments may name a retired class (the history of a screen); only code counts
  const src = raw.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
  const out: Record<string, number> = {};
  for (const c of RETIRED) {
    const n = (src.match(new RegExp(`(?<![\\w-])${c}(?![\\w-])`, 'g')) ?? []).length;
    if (n) out[c] = n;
  }
  if (!EXERCISE.test(file)) {
    const n = (src.match(MEGA) ?? []).length;
    if (n) out['btn mega'] = n;
  }
  return out;
}

function crawl(): Record<string, Record<string, number>> {
  const out: Record<string, Record<string, number>> = {};
  for (const f of walk(UI)) {
    const rel = relative(ROOT, f).replace(/\\/g, '/');
    const c = countFile(readFileSync(f, 'utf8'), rel);
    if (Object.keys(c).length) out[rel] = c;
  }
  return out;
}

describe('retired chrome classes (SPEC-DESIGN-PASS §4, step 2 crawl)', () => {
  const now = crawl();
  it('reports what is left (per class)', () => {
    const per: Record<string, number> = {};
    for (const c of Object.values(now)) for (const [k, n] of Object.entries(c)) per[k] = (per[k] ?? 0) + n;
    // the report: one line per class, then the five heaviest files
    const heavy = Object.entries(now).map(([f, c]) => [f, Object.values(c).reduce((a, b) => a + b, 0)] as const).sort((a, b) => b[1] - a[1]).slice(0, 5);
    console.log(`[retired classes] ${Object.entries(per).map(([k, n]) => `${k} ${n}`).join(' · ') || 'none'}\n  heaviest: ${heavy.map(([f, n]) => `${f} ${n}`).join(', ')}`);
    expect(per).toBeTypeOf('object');
  });
  it('a migrated screen holds none', () => {
    for (const f of MIGRATED) expect(now[f], f).toBeUndefined();
  });
  it('no file holds more than its ceiling (the count only falls)', () => {
    if (process.env.RETIRED_CEILINGS_WRITE === '1' || !existsSync(FIXTURE)) {
      const prev: Record<string, Record<string, number>> = existsSync(FIXTURE) ? JSON.parse(readFileSync(FIXTURE, 'utf8')) : {};
      // a ceiling never rises through the write: a file over its old ceiling keeps the old one (and fails below)
      const next: Record<string, Record<string, number>> = {};
      for (const [f, c] of Object.entries(now)) {
        next[f] = {};
        for (const [k, n] of Object.entries(c)) next[f][k] = prev[f]?.[k] !== undefined ? Math.min(prev[f][k], n) : existsSync(FIXTURE) ? 0 : n;
      }
      writeFileSync(FIXTURE, JSON.stringify(next, null, 2) + '\n');
    }
    const ceil: Record<string, Record<string, number>> = JSON.parse(readFileSync(FIXTURE, 'utf8'));
    const over: string[] = [];
    for (const [f, c] of Object.entries(now)) for (const [k, n] of Object.entries(c)) if (n > (ceil[f]?.[k] ?? 0)) over.push(`${f}: ${k} ${n} > ${ceil[f]?.[k] ?? 0}`);
    expect(over).toEqual([]);
  });
});

// 2026-12-11 (owner: the yellow button is "ugly and unrelated to the app's look"): the old `btn mega` is retired on every
// screen, exercises and games included — their main actions wear the take card (TakeButton / .btn.take-btn), app chrome
// the plain .btn.primary — and no stylesheet styles it any more.
describe('the yellow mega button is retired everywhere', () => {
  it('no screen uses it', () => {
    const left = walk(UI).flatMap((f) => {
      const src = readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
      return (src.match(MEGA) ?? []).length ? [relative(ROOT, f)] : [];
    });
    expect(left).toEqual([]);
  });
  it('no stylesheet styles it', () => {
    const SRC = join(ROOT, 'src');
    const left = readdirSync(SRC).filter((n) => n.endsWith('.css')).filter((n) => /\.mega\b/.test(readFileSync(join(SRC, n), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')));
    expect(left).toEqual([]);
  });
});
