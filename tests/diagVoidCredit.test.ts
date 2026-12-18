// SPEC-DIAGNOSTIC-FEEDBACK §10: diag-void-sinks (fast-path rows), diag-sounding, diag-credit-side / -units / -never / -xp,
// diag-coach-void, diag-coach-timeup. The store writes are run on a real ProgressStore over a memory KV.
const mem: Record<string, string> = {};
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => mem[k] ?? null,
  setItem: (k: string, v: string) => void (mem[k] = v),
  removeItem: (k: string) => void delete mem[k],
};

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import '../src/engine/topics';
import type { DrillSpec, ItemState } from '../src/engine/drills/types';
import { generate } from '../src/engine/drills/generate';
import { notesPerBeat } from '../src/engine/drills/analyze';
import { subDrill } from '../src/engine/drills/stages';
import { itemPass, newItem } from '../src/engine/drills/ladder';
import { itemStatus } from '../src/engine/drills/itemStatus';
import { creditBpm, creditCheck, SIDE_CAP, withSideEntry } from '../src/engine/diagnose/credit';
import { soundMark, voidMarks } from '../src/engine/diagnose/void';
import { fastPath } from '../src/engine/diagnose/fast';
import { mergeItem } from '../src/storage/drillMerge';
import { cellLastTake } from '../src/engine/fingering/cold';
import { coachAfter, coachStart, coachTake, coachVoid } from '../src/engine/drills/coach';
import { families } from '../src/engine/drills/plan';
import { keySessionLadder } from '../src/engine/drills/stages';
import type { FamilyDef } from '../src/engine/drills/generate';
import { countSideCredit, countVoid, emptyFgDay, loadFgDay, saveFgDay, sideCreditsLeft, voidsLeft, VOIDS_PER_DAY } from '../src/storage/fgDay';
import { CAL, precise, verdictOf } from './diagGen';

const item = (o: Partial<ItemState> = {}): ItemState => ({
  itemId: 'scales:scale:9:RL:contrary:o2',
  family: 'scales',
  key: 9,
  hands: 'RL',
  cleanBpm: 60,
  goalBpm: 63,
  streak: 0,
  fails: 0,
  ewma: { cv: 0, sd: 0, vsd: 0, hands: 0, acc: 1 },
  takes: 5,
  last: '2026-11-25T10:00:00Z',
  history: [{ at: '2026-11-25', bpm: 60, cv: 0 }],
  passLog: [{ at: '2026-11-25T10:00:00Z', bpm: 60 }],
  ...o,
});
const AT = '2026-11-29T10:00:00.000Z';

async function storeWith(items: Record<string, ItemState>) {
  const { ProgressStore, emptyProgress } = await import('../src/storage/progress');
  const { memoryKV } = await import('../src/storage/kv');
  const kv = memoryKV();
  const store = new ProgressStore(kv);
  await kv.set('progress', { ...emptyProgress(), xp: 123, drillItems: items });
  return store;
}

beforeEach(() => {
  for (const k of Object.keys(mem)) delete mem[k];
  saveFgDay(emptyFgDay(loadFgDay().day));
});

describe('diag-void-sinks (fast path)', () => {
  it('recordVoid writes only the intended item\'s lastSoundAt / lookedAt on an existing state; no history, XP, takes', async () => {
    const st = item({ itemId: 'scales:scale:9:RL:o2' });
    const store = await storeWith({ [st.itemId]: st });
    const before = await store.loadProgress();
    await store.recordVoid(st.itemId, AT);
    const after = await store.loadProgress();
    const a = after.drillItems![st.itemId];
    expect(a.lastSoundAt).toBe(AT);
    expect(a.lookedAt).toBe(AT);
    const { lastSoundAt: _s, lookedAt: _l, ...rest } = a;
    expect(rest).toEqual(st);
    expect(after.xp).toBe(before.xp);
    expect(after.history).toEqual(before.history);
    expect(after.takeCounts).toEqual(before.takeCounts);
    expect(after.stats).toEqual(before.stats);
    expect(after.ratingEvents).toEqual(before.ratingEvents);
    // no state: nothing is created
    await store.recordVoid('scales:scale:3:RL:o2', AT);
    expect((await store.loadProgress()).drillItems!['scales:scale:3:RL:o2']).toBeUndefined();
  });

  it('the void marks are max-merged, never move takes / last', () => {
    const st = item({ lastSoundAt: '2026-12-01T00:00:00Z' });
    const v = voidMarks(st, AT);
    expect(v.lastSoundAt).toBe('2026-12-01T00:00:00Z');
    expect(v.lookedAt).toBe(AT);
    expect(v.takes).toBe(st.takes);
    expect(v.last).toBe(st.last);
  });

  it('R7: the day\'s void counter caps at 3 and survives a reload of the day record', () => {
    const id = 'scales:scale:9:RL:o2';
    for (let k = 0; k < VOIDS_PER_DAY; k++) {
      expect(voidsLeft(id)).toBe(true);
      countVoid(id);
    }
    expect(voidsLeft(id)).toBe(false);
    expect(JSON.parse(mem['tt.fgDay']).voids[id]).toBe(3);
  });
});

describe('diag-sounding', () => {
  it('markSound sets lastSoundAt (max) on existing states only, never lookedAt, never a takes: 0 state', async () => {
    const a = item({ itemId: 'scales:scale:9:R:contrary:o2' });
    const store = await storeWith({ [a.itemId]: a });
    await store.markSound([a.itemId, 'scales:scale:9:L:o2'], AT);
    const p = await store.loadProgress();
    expect(p.drillItems![a.itemId].lastSoundAt).toBe(AT);
    expect(p.drillItems![a.itemId].lookedAt).toBeUndefined();
    expect(p.drillItems!['scales:scale:9:L:o2']).toBeUndefined();
    expect(soundMark(a, AT).lookedAt).toBeUndefined();
  });

  it('cellLastTake reads lastSoundAt even on a zero-take state; mergeItem keeps the max', () => {
    const z = item({ itemId: 'scales:scale:9:RL:o2', takes: 0, last: '', lastSoundAt: AT });
    expect(cellLastTake({ [z.itemId]: z }, 'scales:scale:9:o2')).toBe(Date.parse(AT));
    const m = mergeItem(item({ lastSoundAt: '2026-11-28T00:00:00Z', lookedAt: AT }), item({ lastSoundAt: AT, takes: 6 }));
    expect(m.lastSoundAt).toBe(AT);
    expect(m.lookedAt).toBe(AT);
  });
});

describe('diag-credit-side', () => {
  it('a credit writes one clean side entry; cleanBpm, passLog, anchors and planner clocks are byte-identical', () => {
    const st = item();
    const c = withSideEntry(st, { at: AT, bpm: 58 });
    expect(c.sideLog).toEqual([{ at: AT, bpm: 58, v: 'clean' }]);
    const { sideLog: _x, ...rest } = c;
    expect(JSON.stringify(rest)).toBe(JSON.stringify(st));
    // itemPass / itemStatus never read sideLog
    expect(itemPass(c, 60, 80)).toEqual(itemPass(st, 60, 80));
    expect(itemStatus(c, 60, 80)).toBe(itemStatus(st, 60, 80));
  });

  it('mergeItem unions the side log, capped at 60', () => {
    const a = item({ sideLog: Array.from({ length: 40 }, (_, i) => ({ at: `2026-11-01T00:00:${String(i).padStart(2, '0')}Z`, bpm: 50, v: 'clean' as const })) });
    const b = item({ sideLog: Array.from({ length: 40 }, (_, i) => ({ at: `2026-11-02T00:00:${String(i).padStart(2, '0')}Z`, bpm: 51, v: 'clean' as const })) });
    const m = mergeItem(a, b);
    expect(m.sideLog!.length).toBe(SIDE_CAP);
    expect(m.sideLog![59].at).toBe('2026-11-02T00:00:39Z');
    expect(mergeItem(m, m).sideLog).toEqual(m.sideLog);
  });

  it('sideLog is named only in the type, the writer, mergeItem and the allowed readers (allow-list grep)', () => {
    const allow = new Set(['src/engine/drills/types.ts', 'src/engine/diagnose/credit.ts', 'src/storage/drillMerge.ts']);
    const hits: string[] = [];
    const walk = (d: string) => {
      for (const f of readdirSync(d)) {
        const p = join(d, f);
        if (statSync(p).isDirectory()) walk(p);
        else if (/\.(ts|tsx)$/.test(f) && readFileSync(p, 'utf8').includes('sideLog')) hits.push(p.replace(/\\/g, '/'));
      }
    };
    walk('src');
    expect(hits.filter((h) => !allow.has(h))).toEqual([]);
  });

  it('the per-sibling day cap: 3 credits, then none', () => {
    const id = 'scales:scale:9:RL:contrary:o2';
    for (let k = 0; k < 3; k++) {
      expect(sideCreditsLeft(id)).toBe(true);
      countSideCredit(id);
    }
    expect(sideCreditsLeft(id)).toBe(false);
  });
});

const S = (o: Partial<DrillSpec>): DrillSpec => ({ family: 'scales', kind: 'scale', key: 9, hands: 'RL', ...o }) as DrillSpec;

describe('diag-credit-units', () => {
  it('♩116 quarters credited to an eighths item → 58; another notes-per-beat converts through notesPerBeat(sibling)', () => {
    const sib = generate(S({ octaves: 2, motion: 'contrary' }));
    expect(notesPerBeat(sib)).toBe(2);
    expect(creditBpm(116, 1, sib)).toBe(58);
    expect(creditBpm(60, 4, sib)).toBe(120);
    const trip = generate(S({ octaves: 2, motion: 'contrary', perBeat: 3 }));
    expect(creditBpm(120, 3, trip)).toBe(Math.round((120 * 3) / notesPerBeat(trip)));
  });

  it('through the done() inputs: a key-session quarters take (m.bpm = 58) re-grades at clickBpm 116 and credits ♩58, never 29', () => {
    const I = S({ octaves: 2 });
    const C = S({ octaves: 2, motion: 'contrary' });
    const Id = generate(I);
    const t = precise(subDrill(generate(C), 1), 116);
    // done() sees m.bpm = 58 (the item's own units); the fast path is given clickBpm = ksPlay.bpm
    const m = { ...verdictOf(subDrill(Id, 1), 116, t), bpm: 58 };
    const f = fastPath({ drill: Id, m, played: t, per: 1, clickBpm: 116, cal: CAL, src: 'midi', timed: true, site: 'drill', hasState: () => true }).fire!;
    expect(f.credit?.bpm).toBe(58);
  });
});

describe('diag-credit-never', () => {
  it('no credit: graded, not clean, blocked (level test, checkpoint, probe, challenge, closing), slower, no state, ambiguous, register, cap', () => {
    const base = { cls: 'void' as const, regrade: 'clean' as const, slower: false, blocked: false, hasState: true, ambiguous: false, prevRegister: false, micOk: true, capLeft: true };
    expect(creditCheck(base)).toBe('ok');
    expect(creditCheck({ ...base, cls: 'graded' })).toBe('graded');
    expect(creditCheck({ ...base, regrade: 'almost' })).toBe('not-clean');
    expect(creditCheck({ ...base, blocked: true })).toBe('blocked');
    expect(creditCheck({ ...base, slower: true })).toBe('slower');
    expect(creditCheck({ ...base, hasState: false })).toBe('no-state');
    expect(creditCheck({ ...base, ambiguous: true })).toBe('ambiguous');
    expect(creditCheck({ ...base, prevRegister: true })).toBe('prev-register');
    expect(creditCheck({ ...base, capLeft: false })).toBe('cap');
  });

  it('free / quarters stage, a rubato-only item and an untimed take never reach a credit', () => {
    const I = S({ octaves: 2 });
    const Id = generate(I);
    const t = precise(subDrill(generate(S({ octaves: 2, motion: 'contrary' })), 2), 80);
    const m = verdictOf(Id, 80, t);
    const go = (o: object) => fastPath({ drill: Id, m, played: t, per: 2, clickBpm: 80, cal: CAL, src: 'midi', timed: true, site: 'drill', hasState: () => true, ...o });
    expect(go({ timed: false }).fire).toBeUndefined();
    expect(go({ drill: { ...Id, untimed: { maxMs: 4000 } } }).fire).toBeUndefined();
    expect(go({ drill: { ...Id, rubatoOnly: true } }).fire).toBeUndefined();
    expect(go({ site: 'level' }).fire?.credit).toBeNull();
  });
});

describe('diag-credit-xp', () => {
  it('a credit is a sideLog entry only: no XP field, no take, no ledger on either item', async () => {
    const sib = item();
    const store = await storeWith({ [sib.itemId]: sib });
    const before = await store.loadProgress();
    await store.setDrillItem(withSideEntry(sib, { at: AT, bpm: 58 }));
    const after = await store.loadProgress();
    expect(after.xp).toBe(before.xp);
    expect(after.drillItems![sib.itemId].takes).toBe(sib.takes);
    expect(after.drillItems![sib.itemId].sideLog?.length).toBe(1);
    expect(after.history).toEqual(before.history);
  });
});

// ───────────────────────────── the coach ─────────────────────────────

const T0 = Date.parse('2026-11-29T10:00:00');
const LINE = { en: 'You played contrary motion. This one is parallel.', he: 'ניגנתם בתנועה נגדית. כאן — במקביל.', say: ['You played contrary motion.', 'This one is parallel.'] };

describe('diag-coach-void', () => {
  it('the generic coach: the state unchanged (takes, clean, sinceReview, thin, demo), no ceiling, end === timeUp', () => {
    const fam = families('piano').find((f) => f.id === 'scales')!;
    const c0 = coachStart(fam, {}, 'fifths-up', T0, { noProbe: true });
    const take = coachTake(fam, c0, {}, 'fifths-up');
    const m = verdictOf(take.drill, take.bpm, []);
    const nx = coachAfter(fam, c0, take, m, {}, 'fifths-up', T0 + 1000, () => true, { line: LINE });
    expect(nx.state).toBe(c0);
    expect(nx.ceiling).toBeUndefined();
    expect(nx.items).toBeUndefined();
    expect(nx.end).toBe(false);
    expect(nx.line.en).toBe(LINE.en);
    expect(nx.state.demo).toBe(c0.demo);
  });

  it('the key session: c0 unchanged except ks.visitTakes + 1, every counter held, no ceiling, demo kept', () => {
    const fam = keySessionLadder(families('piano'), 9, 'major', 3, {}, { instrument: 'piano', now: T0, jazz: true, tracks: { tracks: ['jazz' as const], electives: [] } }) as FamilyDef;
    const c0 = coachStart(fam, {}, 'fifths-up', T0, { noProbe: true });
    expect(c0.ks).toBeTruthy();
    const nx = coachVoid(fam, c0, LINE, T0 + 1000);
    const { ks, ...rest } = nx.state;
    const { ks: ks0, ...rest0 } = c0;
    expect(rest).toEqual(rest0);
    expect(ks!.visitTakes).toBe(ks0!.visitTakes + 1);
    expect({ ...ks!, visitTakes: 0 }).toEqual({ ...ks0!, visitTakes: 0 });
    expect(nx.ceiling).toBeUndefined();
    expect(nx.end).toBe(false);
  });
});

describe('diag-coach-timeup', () => {
  it('a generic-coach void at timeUp returns the summary line with end: true (the key session: its summary too)', () => {
    const fam = families('piano').find((f) => f.id === 'scales')!;
    const c0 = coachStart(fam, {}, 'fifths-up', T0, { noProbe: true });
    const late = T0 + 3 * 3600_000;
    const nx = coachVoid(fam, c0, LINE, late);
    expect(nx.end).toBe(true);
    expect(nx.line.en.startsWith(LINE.en)).toBe(true);
    expect(nx.line.en).toContain("That's the session");
    expect(nx.state).toBe(c0);
    const ks = keySessionLadder(families('piano'), 9, 'major', 3, {}, { instrument: 'piano', now: T0, jazz: true, tracks: { tracks: ['jazz' as const], electives: [] } }) as FamilyDef;
    const k0 = coachStart(ks, {}, 'fifths-up', T0, { noProbe: true });
    expect(coachVoid(ks, k0, LINE, late).end).toBe(true);
  });

  it('newItem stays untouched by a void (no takes: 0 state is created by the marks)', () => {
    const d = generate(S({ octaves: 2 }));
    const st = newItem(d);
    expect(voidMarks(st, AT).takes).toBe(0);
  });
});

describe('the coach void at the end: the Hebrew summary speaks only its own part', () => {
  it('generic coach summary after a quiet line', () => {
    const fam = families('piano').find((f) => f.id === 'scales')!;
    const c0 = coachStart(fam, {}, 'fifths-up', T0, { noProbe: true });
    const nx = coachVoid(fam, c0, { ...LINE, quietHe: true }, T0 + 3 * 3600_000);
    expect(nx.line.quietHe).toBe(true);
    expect(nx.line.sayHe?.join(' ')).not.toContain(LINE.he.split('.')[0]);
    expect(nx.line.sayHe?.length).toBeGreaterThan(0);
  });
});
