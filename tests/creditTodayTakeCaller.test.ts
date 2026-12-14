// SPEC-CROSS-MODULE-CREDIT §7 tests 6 + the principle sweep: one credit function, no second layer. `techBlockOf` is gone,
// `creditTodayTake` only builds a fact and calls `recordTake`, nothing adds to a run's `used` from outside except the
// refresh from the log, and every module of §2.3 reaches `recordTake` at its take end.
import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const src = (p: string) => readFileSync(join(__dirname, '..', p), 'utf8');
const walk = (d: string): string[] => readdirSync(join(__dirname, '..', d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : /\.tsx?$/.test(e.name) ? [`${d}/${e.name}`] : []));
const APP = src('src/ui/App.tsx');
const bodyOf = (text: string, head: string): string => {
  const i = text.indexOf(head);
  expect(i, head).toBeGreaterThan(-1);
  let depth = 0;
  for (let k = text.indexOf('{', i); k < text.length; k++) {
    if (text[k] === '{') depth++;
    else if (text[k] === '}' && --depth === 0) return text.slice(i, k + 1);
  }
  return text.slice(i);
};

describe('no second layer', () => {
  it('techBlockOf is gone everywhere', () => {
    for (const f of walk('src')) expect(src(f), f).not.toMatch(/techBlockOf/);
  });
  it('creditTodayTake only builds a fact and calls recordTake (no block picking, no 15 s floor, no keptPlan items check)', () => {
    const b = bodyOf(APP, 'const creditTodayTake = ');
    expect(b).toMatch(/recordTake\(/);
    expect(b).not.toMatch(/creditBlock|saveRun|\|\| 15000|keptPlan\(today\)\?\.items/);
  });
  it('the run\'s used changes from outside only through the log refresh', () => {
    // creditBlock is the run's own writer inside the workout; App no longer calls it for outside practice
    expect(APP).not.toMatch(/\bcreditBlock\(/);
    const writes = [...APP.matchAll(/used\[[^\]]+\]\s*=(?!=)/g)].map((m) => m.index!);
    const refresh = APP.indexOf('const refreshRunFromLog');
    const refreshEnd = refresh + bodyOf(APP, 'const refreshRunFromLog').length;
    for (const w of writes) expect(w > refresh && w < refreshEnd, `a write to used at ${w}`).toBe(true);
  });
});

/** §2.3's modules and where each one's take end reaches the one credit function. */
const SWEEP: { module: string; file: string; marker: RegExp }[] = [
  { module: 'drills-key / By topic / licks / Encore / workout drill blocks', file: 'src/ui/App.tsx', marker: /creditTodayTake\(st, /s },
  { module: 'inside the workout (creditBlock / creditLive)', file: 'src/ui/App.tsx', marker: /module: 'workout', sitting: r\.id/ },
  { module: 'teacher assignments', file: 'src/ui/App.tsx', marker: /module: 'teacher' as const, assignment:/ },
  { module: 'piece coach (session minutes)', file: 'src/ui/dayCreditStore.ts', marker: /lessonId === 'log:piece'/ },
  { module: 'ear lessons, quizzes, exam mode, reading lessons', file: 'src/storage/progress.ts', marker: /async recordCompletion\([^]*?takeEnded\(\{ kind: 'result'/ },
  { module: 'voice trainer', file: 'src/storage/progress.ts', marker: /async recordVocal\([^]*?takeEnded\(\{ kind: 'vocal'/ },
  { module: 'games', file: 'src/storage/progress.ts', marker: /async recordGame2\([^]*?takeEnded\(\{ kind: 'game'/ },
  { module: 'improvisation studio', file: 'src/ui/axisWriters.ts', marker: /writeBlockTake[^]*?recordTake\(\{[^}]*module: 'improv'/ },
  { module: 'path steps', file: 'src/ui/dayCreditStore.ts', marker: /module: path\.path \? 'path'/ },
];

describe('principle sweep: every module\'s take path calls the credit function', () => {
  it.each(SWEEP)('$module', ({ file, marker }) => {
    expect(src(file)).toMatch(marker);
  });
  it('the store\'s take ends reach recordTake through one listener', () => {
    const s = src('src/ui/dayCreditStore.ts');
    expect(s).toMatch(/onTakeEnd\(\(e\) => \{[^]*recordTake\(f\)/);
  });
  it('no module credits a block by itself (no writer outside the workout run touches WorkoutRun.used)', () => {
    for (const f of walk('src').filter((f) => !/engine\/workout2\.ts|ui\/App\.tsx|engine\/dayCredit\.ts/.test(f))) expect(src(f), f).not.toMatch(/\bcreditBlock\(|\bcreditLive\(/);
  });
});
