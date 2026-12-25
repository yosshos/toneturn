// The one take writer (engine/takes/write.ts, AUDIT-UNIFY-FINAL W5) against the writes the screens had before it. A session of every
// kind of take is played twice, once through `before` (the calls as each screen made them at c2dcf812b, copied here word for word) and
// once through `writeTake`: after every take the whole device store is the same, byte for byte, nothing is written twice, and the
// rows are pinned, so none of them can change shape later either.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '../src/engine/topics';
import { writeTake, type Take } from '../src/engine/takes/write';
import { abandonRound, answerRound, newRound, resumeRound, type EarRound, type EarTrial } from '../src/engine/earLevel';
import { addBlockRoundTake, openBlockRound, type ImprovLogEntry } from '../src/engine/improvEvidence';
import { bandTiers } from '../src/engine/gameTiers';
import { ProgressStore, type GhostRun, type LessonResult, type VocalTake } from '../src/storage/progress';
import { earRoundRow, earTrialRows, improvLogRow, roundRecordRow } from '../src/storage/axisRows';
import type { KV } from '../src/storage/kv';

const T0 = Date.parse('2026-12-14T17:00:00Z');
const at = () => new Date().toISOString();

/** The writes of each screen before the writer. */
const before = async (store: ProgressStore, t: Take): Promise<void> => {
  switch (t.kind) {
    // ui/Tournament.tsx, the day's challenge
    case 'daily': {
      const { day, points, text, answers, times, band } = t;
      await store.recordDaily(day, points, text, { answers, times, ...(band !== 'soft' ? { band } : {}) }).then(async () => {
        await store.recordTierRun('daily', bandTiers(band)[0], points, { right: t.right, wrong: t.of - t.right }, `${day}-${band}`);
      });
      return;
    }
    // ui/Tournament.tsx, the ghost race
    case 'ghost': {
      const { run, tier } = t;
      await store.recordGhost(t.key, { seed: run.seed, points: run.points, answers: run.answers, at: run.at }).then(async () => {
        await store.recordTierRun('ghost', tier, run.points, { right: t.right, wrong: t.of - t.right }, `${run.seed}-${t.play}-${Date.now().toString(36)}`);
      });
      return;
    }
    // ui/TrueFalse.tsx
    case 'truefalse': {
      const { bestKey, score, events, tier, seed } = t;
      await store.recordTrueFalse(bestKey, score, events).then(async () => {
        if (tier) {
          const right = events.filter((e) => e.correct).length;
          await store.recordTierRun('truefalse', tier, score, { right, wrong: events.length - right }, String(seed));
        }
      });
      return;
    }
    // ui/Games.tsx, the echo games
    case 'echo': {
      let p = await store.recordGameBest(t.game, t.best);
      if (t.players === 1) p = await store.recordGameRounds(t.game, t.seed, t.rounds, undefined, t.tier);
      void p;
      return;
    }
    // ui/axisWriters.ts writeEarTrials, ui/EarRound.tsx persist, writeBlockTake, openImprovRound
    case 'ear-trials':
      return void (await store.recordAxisRows(earTrialRows(t.trials)));
    case 'ear-round':
      return void (await store.recordAxisRows(earRoundRow(t.area, [t.round])));
    case 'improv': {
      const rows = { ...improvLogRow(t.course, [t.entry]), ...(t.round ? roundRecordRow(t.course, 'improv', [t.round]) : {}) };
      return void (await store.recordAxisRows(rows));
    }
    case 'improv-round':
      return void (await store.recordAxisRows(roundRecordRow(t.course, 'improv', [t.round])));
    // ui/Vocal.tsx and ui/VoiceTimed.tsx finishLevel
    case 'sung': {
      const { level, passed, rangeMap } = t;
      return void (await store.recordVocal(t.result, t.takes, { passedLevel: passed && typeof level === 'number' ? level : null, rangeMap, level }));
    }
  }
};

/** An evening of takes: each made when it is played (its times are the clock's), from the engines' own records. */
function session(): (() => Take)[] {
  const ear0 = (): EarRound => newRound({ area: 'intervals' as never, t: 2, deviceId: 'devicedevice', startedAt: T0, localDay: '2026-12-14', retry: false });
  let ear = ear0();
  const trial = (i: number): EarTrial => ({ id: `tr-${i}`, area: 'intervals' as never, t: 2, ex: 'intervals:3', k: 4, s: i % 3 ? 1 : 0, v: 1, aided: i === 4, twoChoice: false, at: T0 + i * 9000 } as never);
  const entry = (i: number, key: number): ImprovLogEntry => ({ takeId: `blk:keys:3:${key}:${i}`, at: T0 + i * 60000, level: 3, key, tier: 2, score: 0.82, cardsPass: true, clean: true, fresh: true, novel: true, lineKey: `0:${i}`, cards: [] } as never);
  const round = openBlockRound('keys', 2, [{ level: 3, key: 0 }, { level: 3, key: 7 }, { level: 3, key: 5 }] as never, 'devicedevice', T0 + 500);
  const r1 = addBlockRoundTake(round, entry(1, 0));
  const ghost = (points: number, seed = 77): GhostRun => ({ seed, points, answers: [{ answer: 'P5', timeMs: 2100 }, { answer: null, timeMs: null }, { answer: 3, timeMs: 900 }], at: at() });
  const tf = (n: number, seed: number) => Array.from({ length: n }, (_, i) => ({ id: `g:tf:${seed}:${i}`, skill: 'intervals' as const, difficulty: 900 + i * 10, correct: i % 4 !== 0, at: at() }));
  const sung = (id: string, level: number | 'warmup', xp: number): LessonResult => ({
    lessonId: typeof level === 'number' ? `vocal-f-${level}` : 'vocal-warmup', lessonVersion: 1, sessionId: id, completedAt: at(), firstTry: 2, total: 3, xp, missed: [],
    items: [{ id: `${id}:a`, skill: 'vocal', difficulty: 1000, correct: true, tag: 'vocal:a', score: 0.9 }, { id: `${id}:b`, skill: 'vocal', difficulty: 1020, correct: false, tag: 'vocal:b', score: 0.4 }],
  } as never);
  const take = (item: string, level: number, score: number): VocalTake => ({ at: at(), item, level, score, m: { hit: Math.round(score * 100) }, agc: false } as never);
  const answer = (correct: boolean) => () => ({ kind: 'ear-round' as const, area: ear.area, round: (ear = answerRound(ear, { k: 4, correct }, Date.now())) });
  return [
    () => ({ kind: 'daily', day: '2026-12-14', band: 'soft', tier: 'pp', points: 640, text: 'soft', answers: ['M3', null, '4'], times: [1500, null, 3000], right: 2, of: 3 }),
    () => ({ kind: 'daily', day: '2026-12-15', band: 'loud', tier: bandTiers('loud')[0], points: 910, text: 'loud', answers: ['a', 'b', 'c'], times: [900, 800, 700], right: 3, of: 3 }),
    // the same day again: the store keeps the first
    () => ({ kind: 'daily', day: '2026-12-15', band: 'loud', tier: bandTiers('loud')[0], points: 100, text: 'again', answers: ['a'], times: [1], right: 0, of: 3 }),
    () => ({ kind: 'ghost', key: 'mixed:8', run: ghost(500), tier: 'pp', play: 0, right: 2, of: 3 }),
    () => ({ kind: 'ghost', key: 'mixed:8', run: ghost(400), tier: 'pp', play: 1, right: 1, of: 3 }),
    () => ({ kind: 'ghost', key: 'mixed:8:mf', run: ghost(720, 78), tier: 'mf', play: 2, right: 3, of: 3 }),
    () => ({ kind: 'truefalse', bestKey: 2, score: 9, events: tf(12, 5), tier: null, seed: 5 }),
    () => ({ kind: 'truefalse', bestKey: 'mp', score: 14, events: tf(16, 6), tier: 'mp', seed: 6 }),
    () => ({ kind: 'echo', game: 'melody', best: 7, players: 1, seed: 31, rounds: [{ length: 3, pass: true }, { length: 7, pass: false }], tier: 'p' }),
    () => ({ kind: 'echo', game: 'rhythm', best: 5, players: 1, seed: 32, rounds: [{ length: 4, pass: true, memoryPass: true, precision: 0.8, timingDifficulty: 1040 }, { length: 5, pass: false, memoryPass: false, precision: null }], tier: undefined }),
    () => ({ kind: 'echo', game: 'melody', best: 9, players: 3, seed: 33, rounds: [{ length: 9, pass: true }], tier: 'p' }),
    () => ({ kind: 'ear-trials', trials: [0, 1].map(trial) }),
    // the trials so far are handed over again after the next answer: the same rows, not twice
    () => ({ kind: 'ear-trials', trials: [0, 1, 2, 3, 4].map(trial) }),
    () => ({ kind: 'ear-round', area: ear.area, round: ear }),
    answer(true), answer(true), answer(false),
    () => ({ kind: 'ear-round', area: ear.area, round: (ear = abandonRound(ear, Date.now())) }),
    () => ({ kind: 'ear-round', area: ear.area, round: { ...(ear = resumeRound(ear, 'devicedevice') ?? ear), status: 'abandoned' } }),
    answer(true),
    () => ({ kind: 'improv-round', course: 'keys', round }),
    () => ({ kind: 'improv', course: 'keys', entry: entry(1, 0), round: r1 }),
    () => ({ kind: 'improv', course: 'guitar', entry: entry(2, 7) }),
    () => ({ kind: 'sung', result: sung('v-1', 3, 24), takes: [take('a', 3, 0.9), take('b', 3, 0.4)], level: 3, passed: true }),
    // the same session again (a second tap): the store takes it once
    () => ({ kind: 'sung', result: sung('v-1', 3, 24), takes: [take('a', 3, 0.9)], level: 3, passed: true }),
    () => ({ kind: 'sung', result: sung('v-2', 'warmup', 6), takes: [take('r', 0, 0.7)], level: 'warmup', passed: true, rangeMap: { 57: 0.8, 60: 0.9 } }),
    () => ({ kind: 'sung', result: sung('v-3', 4, 11), takes: [take('c', 4, 0.5)], level: 4, passed: false }),
  ];
}

const play = async (write: (s: ProgressStore, t: Take) => Promise<unknown>): Promise<{ after: string[]; calls: string[] }> => {
  vi.setSystemTime(T0);
  let r = 7;
  vi.spyOn(Math, 'random').mockImplementation(() => (r = (r * 16807) % 2147483647) / 2147483647);
  localStorageStub();
  const m = new Map<string, unknown>();
  const kv: KV = { get: async (k: string) => (m.has(k) ? structuredClone(m.get(k)) : undefined), set: async (k: string, v: unknown) => void m.set(k, structuredClone(v)), delete: async (k: string) => void m.delete(k) } as never;
  const store = new ProgressStore(kv);
  await store.saveSettings({ ...(await store.loadSettings()), activeCourse: 'keys', courses: ['keys', 'voice', 'ear'] });
  // every call a writer makes of the store, in order: a write the store would ignore the second time shows here
  const calls: string[] = [];
  const seen = new Proxy(store, { get: (o, k: keyof ProgressStore & string) => { const f = o[k] as unknown; return typeof f === 'function' ? (...xs: unknown[]) => (calls.push(`${k} ${JSON.stringify(xs)}`), (f as (...a: unknown[]) => unknown).apply(o, xs)) : f; } });
  const after: string[] = [];
  for (const make of session()) {
    vi.setSystemTime(Date.now() + 45_000);
    await write(seen, make());
    after.push(JSON.stringify([...m].sort(([a], [b]) => (a < b ? -1 : 1))));
  }
  return { after, calls };
};
const localStorageStub = () => {
  const s = new Map<string, string>([['tt.install', 'devicedevice']]);
  vi.stubGlobal('localStorage', { getItem: (k: string) => s.get(k) ?? null, setItem: (k: string, v: string) => void s.set(k, v), removeItem: (k: string) => void s.delete(k), key: (i: number) => [...s.keys()][i] ?? null, get length() { return s.size; }, clear: () => s.clear() });
};

/** The shape of stored data, whatever the hour or the day: field names and types; ids, days and numbers as keys are one name; a list is the
 *  shapes its members have. */
const keyOf = (k: string): string => k.replace(/\d{4}-\d\d-\d\d(T[\d:.]+Z)?/g, '<day>').replace(/\d+/g, '#');
function shapeOf(x: unknown): unknown {
  if (Array.isArray(x)) return [...new Set(x.map((y) => JSON.stringify(shapeOf(y))))].sort().map((s) => JSON.parse(s));
  if (x && typeof x === 'object') return Object.fromEntries(Object.entries(x).map(([k, v]) => [keyOf(k), shapeOf(v)] as const).sort(([a], [b]) => (a < b ? -1 : 1)));
  return x === null ? 'null' : typeof x;
}

describe('one take writer', () => {
  beforeEach(() => void vi.useFakeTimers({ toFake: ['Date'] }));
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });
  it('a session of every kind of take stores what the screens stored, after each take', async () => {
    const [a, b] = [await play(before), await play(writeTake)];
    expect(a.after.length).toBe(session().length);
    a.after.forEach((x, i) => expect(b.after[i], `take ${i}`).toBe(x));
    expect(b.calls).toEqual(a.calls);
    // the session writes something: every kind of row is in it
    const p = JSON.parse(a.after[a.after.length - 1]).find(([k]: [string]) => k === 'progress')[1];
    expect([Object.keys(p.daily), Object.keys(p.ghosts), p.games, p.vocal.passed, Object.keys(p.axisRows).length > 3, p.ratingEvents.length > 20]).toEqual([['2026-12-14', '2026-12-15'], ['mixed:8', 'mixed:8:mf'], { melody: 9, rhythm: 5 }, [3], true, true]);
    expect(p.ghosts['mixed:8'].points).toBe(500);
    expect(p.history.filter((h: { sessionId: string }) => h.sessionId === 'v-1')).toHaveLength(1);
    // the rows themselves: no writer changes their shape
    expect(shapeOf(JSON.parse(a.after[a.after.length - 1]))).toMatchSnapshot();
  });
});
