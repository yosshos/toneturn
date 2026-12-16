// SPEC-TEACHER-VIEW v32.4 §4.2 static guards: the writer registry (both halves), no read-then-put outside the store,
// every store writer through a named operation, and no level-test XP / perform sources.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { FORBIDDEN_SOURCES, INTERNAL_CALLS, RAW_WRITERS, ROW_WRITERS, WRITER_SITES, XP_COUNTED_WRITERS, type WriterName } from './guards/writers';

const ROOT = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
function files(dir: string, out: string[] = []): string[] {
  for (const f of readdirSync(join(ROOT, dir))) {
    const p = `${dir}/${f}`;
    if (statSync(join(ROOT, p)).isDirectory()) files(p, out);
    else if (/\.(ts|tsx)$/.test(f)) out.push(p);
  }
  return out;
}
const SRC = files('src');
const read = (f: string) => readFileSync(join(ROOT, f), 'utf8');
const count = (s: string, needle: string) => s.split(needle).length - 1;

function scan(names: readonly WriterName[]): Map<string, number> {
  const found = new Map<string, number>();
  for (const f of SRC) {
    const s = read(f);
    for (const n of names) {
      const k = (s.match(new RegExp(`store\\??\\.${n}\\(`, 'g')) ?? []).length;
      if (k) found.set(`${n}@${f}`, k);
    }
  }
  return found;
}
const listed = (names: readonly WriterName[]) => new Map(WRITER_SITES.filter((w) => (names as readonly string[]).includes(w.name)).map((w) => [`${w.name}@${w.file}`, w.count]));

describe('the writer registry (tests/guards/writers.ts)', () => {
  it('tv-result-writers-listed: every `store.<row writer>(` call site is listed, with its count', () => {
    expect(scan(ROW_WRITERS)).toEqual(listed(ROW_WRITERS));
  });
  it('tv-writers-registry-raw: every raw rating-event writer call site is listed; `perform` is a forbidden source', () => {
    expect(scan(RAW_WRITERS)).toEqual(listed(RAW_WRITERS));
    for (const f of SRC) for (const bad of FORBIDDEN_SOURCES) expect(read(f).includes(`src: '${bad}'`), f).toBe(false);
  });
  it('the progress.ts internal calls and the xpCounted writers are exactly as listed', () => {
    for (const c of INTERNAL_CALLS) expect(count(read(c.file), c.pattern), `${c.file} ${c.pattern}`).toBe(c.count);
    for (const c of XP_COUNTED_WRITERS) expect(count(read(c.file), c.pattern), `${c.file} ${c.pattern}`).toBe(c.count);
  });
});

describe('one update function (round 8 R3)', () => {
  it('tv-no-read-then-put: no saveProgress / putProgress / kv.set("progress") outside the store, and inside it only the named operations write', () => {
    for (const f of SRC) {
      if (f === 'src/storage/progress.ts') continue;
      const s = read(f);
      expect(/\b(saveProgress|putProgress)\(/.test(s), f).toBe(false);
      expect(/kv\.set\(\s*['"]progress/.test(s), f).toBe(false);
    }
    const p = read('src/storage/progress.ts').replace(/\r\n/g, '\n');
    expect(/\b(saveProgress|putProgress)\(/.test(p)).toBe(false);
    // the four writes of the progress key: updateProgress, mergeSynced, replaceProgress — nothing else
    const writes = [...p.matchAll(/this\.kv\.set\('progress'/g)].map((m) => m.index!);
    expect(writes).toHaveLength(3);
    const owner = (i: number) => {
      const before = p.slice(0, i);
      const m = [...before.matchAll(/\n {2}(?:async )?([a-zA-Z]+)\(/g)].at(-1);
      return m?.[1];
    };
    expect(writes.map(owner).sort()).toEqual(['mergeSynced', 'replaceProgress', 'updateProgress']);
  });
  it('tv-update-progress-all-writers: every store method that changes progress goes through updateProgress (or a named merge)', () => {
    const p = read('src/storage/progress.ts').replace(/\r\n/g, '\n');
    const cls = p.slice(p.indexOf('export class ProgressStore {'));
    const methods = [...cls.matchAll(/\n {2}async ([a-zA-Z0-9]+)\(/g)].map((m) => m[1]);
    const WRITERS = [
      'recordGameRounds', 'recordDrill', 'recordTakeXp', 'payBonuses', 'patchRewards', 'recordBonusXp', 'setDrillItem', 'recordVoid', 'markSound', 'markLooked',
      'mergeDrillItems', 'recordGame2', 'consumeTierClear', 'recordTierRun', 'recordGameBest', 'recordDaily', 'recordGhost', 'recordRatingEvents', 'recordTrueFalse',
      'recordVocal', 'markDailySubmitted', 'markPracticeDay', 'recordSession', 'recordCompletion',
    ];
    for (const w of WRITERS) {
      expect(methods, w).toContain(w);
      const start = cls.indexOf(`\n  async ${w}(`);
      const next = cls.indexOf('\n  async ', start + 5);
      const body = cls.slice(start, next < 0 ? undefined : next);
      expect(/this\.(updateProgress|updateBadged|recordCompletion)\(/.test(body) || w === 'recordTakeXp', w).toBe(true);
    }
    // the UI whole-object writers moved to updateProgress(p => …); SPEC-BADGES §3.3 retired the award and ranks writers (two), the badge effect is one
    const app = read('src/ui/App.tsx');
    expect(count(app, 'store.updateProgress(') + count(app, 'store\n        .updateProgress(')).toBeGreaterThanOrEqual(5);
    expect(read('src/storage/freshStart.ts')).toContain('store.replaceProgress(keepStreak, PROGRESS_CUTOFF)');
  });
  it('tv-dated-setters-only: the dated logs are written only by datedLog.ts, and every UI writer of a dated value goes through setDated', () => {
    for (const f of SRC) {
      if (f === 'src/engine/datedLog.ts' || f === 'src/storage/progress.ts') continue;
      expect(/(streakWeeklyLog|dailyMinutesLog|weekStartLog)\s*:/.test(read(f)), f).toBe(false);
    }
    // a read passed on (dailyPlan's pace fallback) and the pricing plan's own free-tier field are not settings writers
    const ALLOWED = ['src/ui/dailyPlan.ts:{ dailyMinutes: c.s.dailyMinutes', 'src/ui/Plans.tsx:...p.free, dailyMinutes', 'src/ui/dailyPlan.ts:  weekStart: number;', 'src/ui/dailyPlan.ts:weekStart: ws, ...', 'src/ui/TeacherView.tsx:export function TeacherView({', 'src/ui/TeacherView.tsx:function StudentPage({', 'src/ui/TeacherView.tsx:export function CalendarZoom({', 'src/ui/PlaceCharts.tsx:export function WeeklySummaryCard({' /* props typed weekStart: number; the plan's own week start (a type field and the returned plan), read only, not a dated-value writer */];
    for (const f of SRC.filter((x) => x.startsWith('src/ui/') || x.startsWith('src/storage/'))) {
      for (const line of read(f).split(/\r?\n/)) {
        if (!/\b(dailyMinutes|streakWeekly|weekStart)\s*:/.test(line) || /^\s*(\/\/|\*|\/\*\*)/.test(line) || line.includes('setDated(')) continue;
        if (f === 'src/storage/progress.ts' && /^\s*(dailyMinutes|streakWeekly|weekStart)\?:/.test(line)) continue;
        expect(ALLOWED.some((a) => { const [af, frag] = a.split(/:(.*)/s); return af === f && line.includes(frag); }), `${f}: ${line.trim().slice(0, 120)}`).toBe(true);
      }
    }
  });
});
