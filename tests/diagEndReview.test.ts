// SPEC-DIAGNOSTIC-FEEDBACK §9.3 follow-up (owner 2026-11-29): the calibration labels are collected at the END of a coach
// or hands-free run (never mid-run), up to 3 rows, fires first then the smallest shortfall; each answer patches the
// recorded trace by its key and that trace uploads once. Plus the three review notes: the summed shortfall, no rhythm
// fire after a notes timeout, and the EncoreRun channel comment.

import { readFileSync } from 'node:fs';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

// ── a fake server: the calibration upload keyed (item, at), `on conflict do nothing` as in the migration ──
const server = vi.hoisted(() => ({ rows: new Map<string, Record<string, unknown>>(), calls: 0, sent: [] as string[] }));
vi.mock('../src/cloud/cloud', () => ({
  supabase: () => ({
    auth: { getSession: async () => ({ data: { session: { user: { id: 'u' } } } }) },
    rpc: async (fn: string, args?: { p_traces: Record<string, unknown>[] }) => {
      if (fn === 'toneturn_calib_enabled') return { data: true, error: null };
      server.calls++;
      let n = 0;
      for (const t of args?.p_traces ?? []) {
        const k = `${t.id}|${t.at}`;
        server.sent.push(k);
        if (server.rows.has(k)) continue;
        server.rows.set(k, t);
        n++;
      }
      return { data: n, error: null };
    },
  }),
}));
const store = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
};

import { calibSentAt, heldCalib, holdCalib, markAfter, syncCalibSoon, syncCalibTraces, unsent } from '../src/cloud/calibUpload';
import { ASKS_PER_SESSION, diagnose, type DiagInput, type DiagResult } from '../src/engine/diagnose';
import { ASK_NEAR, GATE, shortfall, type GateIn } from '../src/engine/diagnose/gate';
import { generate } from '../src/engine/drills/generate';
import { subDrill } from '../src/engine/drills/stages';
import type { TakeTrace } from '../src/engine/drills/tendency';
import type { DrillSpec, PlayedNote } from '../src/engine/drills/types';
import { clearTraces, loadDiagTraces, loadTraces, recordDiagTrace, recordTrace, withDiagTrace, type DiagTrace } from '../src/storage/takeTraces';
import { DiagReview } from '../src/ui/DiagReview';
import { addCand, answerRow, releaseRow, reviewCandOf, reviewOrder, reviewRows, reviewShown, rowText, takeEvents, type ReviewRow } from '../src/ui/diagEndReview';
import { labelAllowed } from '../src/ui/diagPolicy';
import { precise } from './diagGen';

const wv = { c: 'motion' as const, cls: 'graded' as const, to: 'y', dI: 0.6, dC: 0.03, e: 0.6, conf: 0.9, shown: false, src: 'midi' as const };
const fire: DiagResult = { wv, diag: { case: 'motion', cls: 'graded', intended: 'x', to: 'y', conf: 0.9, dI: 0.6, dC: 0.03, e: 0.6, line: { en: 'You played contrary motion. This one is parallel.', he: 'ניגנתם בתנועה נגדית. כאן — במקביל.' } }, ms: 1 };
const near = (short: number): DiagResult => ({ wvN: { c: 'key', to: 'z', dI: 0.4, dC: 0.2, e: 0.4, gate: 'G2' }, nearShort: short, nearLine: { en: 'You played D major. This one is A major.', he: 'ניגנתם ברה מז׳ור. כאן — לה מז׳ור.' }, ms: 1 });
const row = (r: DiagResult, take: number, o: Partial<Pick<ReviewRow, 'store' | 'id' | 'at' | 'played'>> = {}): ReviewRow =>
  reviewCandOf(r, { take, store: o.store ?? 'trace', id: o.id ?? `i${take}`, at: o.at ?? `2026-11-29T10:00:0${take}.000Z`, ...(o.played ? { played: o.played } : {}) })!;
const tr = (id: string, at: string, r?: DiagResult): TakeTrace => withDiagTrace({ v: 4, id, fam: 'scales', at, bpm: 80, ioi: 375, src: 'midi', kind: 'normal', verdict: 'not', lead: 0, drift: null } as TakeTrace, r);

describe('§9.3 end-of-session review: who sees it', () => {
  it('only a calibration account, and only with something to ask', () => {
    const rows = [row(fire, 1)];
    expect(reviewShown(true, rows)).toBe(true);
    expect(reviewShown(false, rows)).toBe(false);
    expect(reviewShown(true, [])).toBe(false);
  });
  it('the run screen shows it only on the end pages (coach end, list end), gated by reviewShown(calibOn, …)', () => {
    const src = readFileSync('src/ui/Drills.tsx', 'utf8');
    expect(src).toContain('reviewShown(calibOn, revRows) ? <DiagReview');
    // two places, both on the one session frame: the coach session's end page ({revEl} in its exit) and the list run's end
    // (the frame's `extra` on the run-end exit) — never on a take or a review mid-run
    expect(src.match(/\{revEl\}/g)?.length).toBe(1);
    expect(src.match(/extra=\{listEnd \? revEl : undefined\}/g)?.length).toBe(1);
    const coachEnd = src.slice(src.indexOf("'data-coach-end': '1'"), src.indexOf('details={'));
    expect(coachEnd).toContain('{revEl}');
  });
});

describe('§9.3: nothing in hands-free mid-run', () => {
  it('a coach / flowing run never asks mid-run; the same take becomes a review row instead', () => {
    expect(labelAllowed({ calibOn: true, handsFree: true, asked: 0, r: fire })).toBe(false);
    expect(row(fire, 1)).not.toBeNull();
    // the mid-run label is still built for a run that is not hands-free
    expect(labelAllowed({ calibOn: true, handsFree: false, asked: 0, r: fire })).toBe(true);
  });
  it('the run collects review rows only on the hands-free branch of diagAskOf (labelAllowed refused)', () => {
    const src = readFileSync('src/ui/Drills.tsx', 'utf8');
    const ask = src.slice(src.indexOf('const diagAskOf = '), src.indexOf('const line = r.diag?.line ?? r.nearLine;'));
    expect(ask).toContain("labelAllowed({ calibOn, handsFree: !!coach || hfOn, asked: diagAsked.current, r })");
    expect(ask).toContain('if (calibOn && (!!coach || hfOn)) revCollect(r, o, played);');
  });
});

describe('§9.3: at most 3 rows, in order', () => {
  it('fires first (take order), then the smallest shortfall; never more than ASKS_PER_SESSION', () => {
    let list: ReviewRow[] = [];
    const dropped: ReviewRow[] = [];
    for (const c of [row(near(0.02), 1), row(near(0.005), 2), row(fire, 3), row(near(0.01), 4), row(fire, 5)]) {
      const r = addCand(list, c);
      list = r.list;
      dropped.push(...r.dropped);
    }
    expect(list.map((r) => r.take)).toEqual([3, 5, 2]);
    expect(list.length).toBe(ASKS_PER_SESSION);
    expect(dropped.map((r) => r.take).sort()).toEqual([1, 4]);
    expect([...list].sort(reviewOrder).map((r) => r.take)).toEqual([3, 5, 2]);
  });
  it('the cap is shared with the mid-run asks', () => {
    const list = [row(fire, 3), row(fire, 5), row(near(0.005), 2)];
    expect(reviewRows(list, 0).map((r) => r.take)).toEqual([3, 5, 2]);
    expect(reviewRows(list, 1).map((r) => r.take)).toEqual([3, 5]);
    expect(reviewRows(list, 3)).toEqual([]);
    expect(addCand([], row(fire, 1), ASKS_PER_SESSION - 3).list).toEqual([]);
  });
  it('only fires and near misses within ASK_NEAR', () => {
    expect(reviewCandOf(near(ASK_NEAR / 2), { take: 1, store: 'trace', id: 'a', at: 'b' })).not.toBeNull();
    expect(reviewCandOf(near(ASK_NEAR * 2), { take: 1, store: 'trace', id: 'a', at: 'b' })).toBeNull();
    expect(reviewCandOf({ ms: 0 }, { take: 1, store: 'trace', id: 'a', at: 'b' })).toBeNull();
  });
  it('one line a row, he / en, from the lines catalogue; Yes / No / Not sure; "hear it" only with the notes kept', () => {
    const r1 = row(fire, 3, { played: [{ pitch: 60, on: 1000, off: 1200, vel: 64 }] });
    const r2 = row(near(0.005), 7);
    expect(rowText(r1, 'en')).toBe('Take 3: you played contrary motion?');
    expect(rowText(r1, 'he')).toBe('נגינה 3: ניגנתם בתנועה נגדית?');
    const html = renderToStaticMarkup(h(DiagReview, { lang: 'en', rows: [r1, r2], onAnswer: () => {}, onHear: () => {} }));
    expect(html).toContain('data-diag-review="2"');
    expect(html.match(/data-diag-tap="yes"/g)?.length).toBe(2);
    expect(html.match(/data-diag-tap="unsure"/g)?.length).toBe(2);
    expect(html.match(/data-diag-hear=/g)?.length).toBe(1);
    expect(html).toContain('Take 7: you played D major?');
    expect(renderToStaticMarkup(h(DiagReview, { lang: 'he', rows: [], onAnswer: () => {} }))).toBe('');
    // no emoji anywhere in the panel
    expect(/\p{Extended_Pictographic}/u.test(renderToStaticMarkup(h(DiagReview, { lang: 'he', rows: [r1, r2], onAnswer: () => {}, onHear: () => {} })))).toBe(false);
  });
  it('"hear it" replays the take from its first onset (the Recordings replay shape)', () => {
    const p: PlayedNote[] = [{ pitch: 60, on: 1000, off: 1200, vel: 127 }, { pitch: 62, on: 1500, off: null, vel: 10 }];
    const { events, length } = takeEvents(p);
    expect(events.map((e) => [e.midi, e.start])).toEqual([[60, 0], [62, 0.5]]);
    expect(events[1].velocity).toBe(0.15);
    expect(length).toBeCloseTo(0.5 + 0.25 + 0.3);
  });
});

describe('§9.3: answers patch the right traces, and they upload once', () => {
  beforeEach(async () => {
    await clearTraces();
    server.rows.clear();
    server.sent.length = 0;
    store.clear();
  });
  it('a held trace waits; answered, it goes up labelled under its own time — no duplicate, no re-stamp', async () => {
    const A = tr('a', '2026-11-29T10:00:01.000Z', near(0.01));
    const B = tr('b', '2026-11-29T10:00:02.000Z');
    const C = tr('c', '2026-11-29T10:00:03.000Z', fire);
    const rA = row(near(0.01), 1, { id: A.id, at: A.at });
    const rC = row(fire, 3, { id: C.id, at: C.at });
    holdCalib(rA);
    holdCalib(rC);
    for (const t of [A, B, C]) await recordTrace(t);
    await syncCalibTraces();
    expect([...server.rows.keys()]).toEqual(['b|2026-11-29T10:00:02.000Z']);
    // the watermark stays before the earliest held trace
    expect(calibSentAt() < A.at).toBe(true);
    // C answered "No", A answered "Yes": each label lands on its own trace
    await answerRow(rC, 'wrong', new Map());
    await answerRow(rA, 'right', new Map());
    await syncCalibSoon();
    expect(server.rows.size).toBe(3);
    expect((server.rows.get(`a|${A.at}`)!.wvN as { label?: string }).label).toBe('right');
    expect((server.rows.get(`c|${C.at}`)!.wv as { label?: string }).label).toBe('wrong');
    // on the device too, unchanged times
    const kept = await loadTraces();
    expect(kept.find((t) => t.id === 'a')?.wvN?.label).toBe('right');
    expect(kept.find((t) => t.id === 'c')?.wv?.label).toBe('wrong');
    expect(kept.find((t) => t.id === 'b')?.wv).toBeUndefined();
    expect(kept.map((t) => t.at)).toEqual([A.at, B.at, C.at]);
    // every trace is one row: B was sent again while A was held, and the server kept the first
    expect(new Set(server.rows.keys()).size).toBe(server.rows.size);
    expect(heldCalib()).toEqual([]);
  });
  it('Not sure, a dropped row or a closed run: the trace goes up unlabelled', async () => {
    const A = tr('a', '2026-11-29T11:00:01.000Z', fire);
    const rA = row(fire, 1, { id: A.id, at: A.at });
    holdCalib(rA);
    await recordTrace(A);
    await syncCalibTraces();
    expect(server.rows.size).toBe(0);
    await answerRow(rA, 'unsure', new Map());
    expect((server.rows.get(`a|${A.at}`)!.wv as { label?: string }).label).toBeUndefined();
    const D = tr('d', '2026-11-29T11:00:02.000Z', fire);
    holdCalib(D);
    await recordTrace(D);
    await releaseRow({ store: 'trace', id: D.id, at: D.at });
    expect(server.rows.has(`d|${D.at}`)).toBe(true);
  });
  it('a trace recorded after its row was answered still carries the label (the run keeps it by trace key)', async () => {
    const A = tr('a', '2026-11-29T12:00:01.000Z', fire);
    const rA = row(fire, 1, { id: A.id, at: A.at });
    const labels = new Map<string, 'right' | 'wrong'>();
    holdCalib(rA);
    await answerRow(rA, 'right', labels);
    expect(labels.get(`a|${A.at}`)).toBe('right');
  });
  it('a DiagTrace row (no take trace) is labelled on the device', async () => {
    const rec: DiagTrace = { v: 5, id: 's', fam: 'scales', at: '2026-11-29T13:00:00.000Z', src: 'midi', site: 'stage', wv };
    await recordDiagTrace(rec);
    await answerRow(row(fire, 2, { store: 'diag', id: rec.id, at: rec.at }), 'wrong', new Map());
    expect((await loadDiagTraces()).find((t) => t.id === 's')?.wv?.label).toBe('wrong');
  });
  it('the watermark never passes a held trace and never moves back', () => {
    expect(markAfter('', '2026-11-29T10:00:05.000Z', ['2026-11-29T10:00:02.000Z'])).toBe('2026-11-29T10:00:01.999Z');
    expect(markAfter('2026-11-29T10:00:03.000Z', '2026-11-29T10:00:05.000Z', ['2026-11-29T10:00:02.000Z'])).toBe('2026-11-29T10:00:05.000Z');
    expect(markAfter('2026-11-29T10:00:04.000Z', '2026-11-29T10:00:03.000Z', [])).toBe('2026-11-29T10:00:04.000Z');
    const list = [tr('a', '2026-11-29T10:00:01.000Z'), tr('b', '2026-11-29T10:00:02.000Z')];
    expect(unsent(list, '', new Set(['a|2026-11-29T10:00:01.000Z'])).map((t) => t.id)).toEqual(['b']);
  });
});

// ───────────────────────────── the three review notes ─────────────────────────────

describe('review note 1: a near miss is near only when every later distance gate is near too', () => {
  const g = (o: Partial<GateIn>): GateIn => ({ verdict: 'not', dI: 0.6, dC: 0.05, e: 0.6, coverage: 0.9, rankC: 0.05, rankOther: 1, notes: 20, detectable: true, ...o });
  it('one failing gate: its own shortfall', () => {
    const x = g({ dC: GATE.G2_ABS + 0.01 });
    expect(shortfall(x, 'G2')).toBeCloseTo(0.01);
  });
  it('just past G2 but far from G4 / G5: the shortfalls add up, so it is not near', () => {
    const x = g({ dC: GATE.G2_ABS + 0.01, coverage: 0.3 });
    expect(shortfall(x, 'G2')).toBeCloseTo(0.01 + (GATE.G4 - 0.3));
    expect(shortfall(x, 'G2')).toBeGreaterThan(ASK_NEAR);
    const y = g({ dC: GATE.G2_ABS + 0.01, rankC: 0.2, rankOther: 0.21 });
    expect(shortfall(y, 'G2')).toBeGreaterThan(ASK_NEAR);
  });
  it('no other case to compete (G5 margin ∞) still counts as passing; non-distance gates are never near', () => {
    expect(shortfall(g({ dC: GATE.G2_ABS + 0.01, rankOther: Infinity }), 'G2')).toBeCloseTo(0.01);
    for (const id of ['G1', 'G6', 'G7', 'timeout', 'none'] as const) expect(shortfall(g({}), id)).toBe(Infinity);
  });
});

describe('review note 2: no rhythm fire after the notes matcher timed out', () => {
  const sc = (o: Partial<DrillSpec>): DrillSpec => ({ family: 'scales', kind: 'scale', key: 9, hands: 'R', octaves: 2, ...o }) as DrillSpec;
  const drill = generate(sc({}));
  const takeDrill = subDrill(drill, 1);
  const p = precise(takeDrill, 116).map((n, i) => (i % 10 === 5 ? { ...n, on: n.on + 40 } : n));
  const base: DiagInput = { capMs: Infinity, site: 'drill', drill, takeDrill, played: p, verdict: 'not', src: 'midi', clickBpm: 58, timed: true };
  beforeAll(() => void diagnose(base));
  it('in time, the same take is a rhythm fire (subdivision-faster) …', () => {
    expect(diagnose(base).diag?.case).toBe('subdivision-faster');
  });
  it('… past the cap inside the notes matcher, it is a timeout and the rhythm matcher never fires', () => {
    let t = 0;
    const r = diagnose({ ...base, capMs: 50, now: () => (t += 20) });
    expect(r.diag).toBeUndefined();
    expect(r.wv).toBeUndefined();
    expect(r.wvN?.gate).toBe('timeout');
  });
});

describe('review note 3: the EncoreRun channel comment says what defaultChannel gives', () => {
  it('no claim of an ear channel for Encore phrases', () => {
    const src = readFileSync('src/ui/encore/EncoreRun.tsx', 'utf8');
    expect(src).not.toContain('an ear channel for a phrase heard with its notation hidden');
    expect(src).toContain("this is 'page-known'");
  });
});
