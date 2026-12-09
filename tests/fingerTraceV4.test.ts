// SPEC-FINGERING F1b: trace v4 (fs, vr, cell, xs, to, cd), the crossing residuals by the trace's own rule, and the
// fingerEvidence store's eligibility and retention (G11 signatures, G18 retention).
import { describe, expect, it } from 'vitest';
import { generate } from '../src/engine/drills/generate';
import type { Drill, DrillSpec, NoteResult, TakeMetrics } from '../src/engine/drills/types';
import { takeTrace, type TakeTrace } from '../src/engine/drills/tendency';
import { cellKeyOfId, fingerCellKey, fingerSigs, inFingerScope, mainItemOf, sibBaseOf } from '../src/engine/fingering/cell';
import { crossingXs } from '../src/engine/fingering/xs';
import { addTrace, evidenceEligible, recentRows, retain, rowsOfTrace, type EvidenceStore, type EvRow } from '../src/engine/fingering/evidence';
import { cellLastTake, interimCold } from '../src/engine/fingering/cold';

const scale = (key: number, octaves = 2, hands: 'R' | 'L' | 'RL' = 'RL', extra: Partial<DrillSpec> = {}) => generate({ family: 'scales', kind: 'scale', key, hands, octaves, ...extra } as DrillSpec) as Drill;
const MPB = 300;
function take(d: Drill, o: { dev?: (i: number, n: Drill['notes'][number]) => number; wrong?: number[]; miss?: number[]; verdict?: 'clean' | 'almost' | 'not' } = {}): TakeMetrics {
  const perNote: NoteResult[] = d.notes.map((n, i) => {
    if (o.miss?.includes(i)) return { exp: n, played: null, dev: null, ok: false } as NoteResult;
    const dev = (o.dev?.(i, n) ?? 0) + ((i * 7) % 5) - 2;
    const on = n.beat * MPB + dev;
    const wrong = o.wrong?.includes(i);
    return { exp: n, played: { pitch: wrong ? n.pitch + 1 : n.pitch, on, off: on + MPB * n.dur * 0.9, vel: 64 }, dev, ok: !wrong } as NoteResult;
  });
  return { verdict: o.verdict ?? 'clean', perNote } as unknown as TakeMetrics;
}
const at = '2026-11-28T10:00:00Z';
const tr = (d: Drill, m: TakeMetrics, extra: Partial<Parameters<typeof takeTrace>[2]> = {}): TakeTrace => {
  const sig = fingerSigs(d, null);
  return takeTrace(d, m, { at, src: 'midi', kind: 'normal', cell: fingerCellKey(d), fs: sig.fs, ...extra })!;
};

describe('cells, main items, sibling bases and signatures (§1.1, §1.2, §9.2.1)', () => {
  it('RH, LH and HT items of one key share a cell; the main item is the HT id', () => {
    const ids = (['R', 'L', 'RL'] as const).map((h) => scale(2, 2, h).itemId);
    expect(new Set(ids.map(cellKeyOfId)).size).toBe(1);
    expect(mainItemOf(scale(2, 2, 'L').spec)).toBe(scale(2, 2, 'RL').itemId);
    expect(cellKeyOfId(scale(2, 2).itemId)).not.toBe(cellKeyOfId(scale(3, 2).itemId));
  });
  it('sibBase normalises the mode (no scale field = major) and the key mod 12', () => {
    expect(sibBaseOf({ family: 'scales', kind: 'scale', key: 14 })).toBe(sibBaseOf({ family: 'scales', kind: 'scale', key: 2, scale: 'major' }));
    expect(sibBaseOf({ family: 'scales', kind: 'scale', key: 2, minor: true, scale: 'harmonic' })).toBe('scales:scale:harmonic:m:2');
  });
  it('G11: an own-fingering change changes fsOwn (and fs); fsSug follows only the suggestion', () => {
    const d = scale(0);
    const a = fingerSigs(d, null);
    const b = fingerSigs(d, d.notes.map(() => 0));
    const c = fingerSigs(d, d.notes.map((_, i) => (i === 3 ? 2 : 0)));
    expect(a.fs).toBe(a.fsSug);
    expect(b.fs).toBe(b.fsOwn);
    expect(b.fsOwn).not.toBe(c.fsOwn);
    expect(b.fsSug).toBe(c.fsSug);
    const moved = { ...d, notes: d.notes.map((n, i) => (i === 3 ? { ...n, finger: n.finger === 2 ? 3 : 2 } : n)) };
    expect(fingerSigs(moved, null).fsSug).not.toBe(a.fsSug);
  });
  it('v1 scope: piano scales with fingering only, never chromatic', () => {
    expect(inFingerScope(scale(0))).toBe(true);
    expect(inFingerScope(scale(0, 1, 'RL', { scale: 'chromatic' }))).toBe(false);
  });
});

describe('trace v4 fields', () => {
  it('writes v4 with cell, fs, cd, xs; vr only on a variant; to only on a timing-only failure', () => {
    const d = scale(2);
    const t = tr(d, take(d), { cold: true });
    expect(t.v).toBe(4);
    expect(t.cell).toBe(fingerCellKey(d));
    expect(t.fs).toBeTruthy();
    expect(t.cd).toBe(true);
    expect(t.xs?.R && t.xs?.L).toBeTruthy();
    expect(t.vr).toBeUndefined();
    expect(t.to).toBeUndefined();
    const failed = tr(d, take(d, { verdict: 'not', dev: (i) => (i % 3 ? 60 : -60) }));
    expect(failed.to).toBe(true);
    const wrongFail = tr(d, take(d, { verdict: 'not', wrong: [5] }));
    expect(wrongFail.to).toBeUndefined();
    const dotted = scale(2, 2, 'RL', { variant: 'dotted' });
    expect(tr(dotted, take(dotted)).vr).toBe('dotted');
    expect(tr(d, take(d), { vr: 'C' }).vr).toBe('C');
  });

  it('R_g equals the trace rule: the RH thumb-under group equals takeTrace\'s xu class mean (suggested fingering)', () => {
    const d = scale(0, 2, 'R');
    // the RH thumb-under F notes come 25 ms late
    const m = take(d, { dev: (_, n) => (n.pitch % 12 === 5 ? 25 : 0) });
    const t = tr(d, m);
    const g = t.xs!.R!.g.Ruu;
    expect(g).toBeTruthy();
    const [Rg, n] = g;
    const [cls, cn] = t.R!.cls.xu!;
    expect(n).toBe(cn);
    expect(Math.abs(Rg - cls)).toBeLessThanOrEqual(1);
    expect(Rg).toBeGreaterThan(18);
    // the named place is F (pc 5)
    expect(g[4][0][0]).toBe(5);
  });

  it('the boundary crossing (the RH thumb on C going up) is its own group, excluded from R_g', () => {
    const d = scale(0, 2, 'R');
    const t = tr(d, take(d));
    expect(Object.keys(t.xs!.R!.g).some((k) => k.endsWith('b'))).toBe(true);
    expect(t.xs!.R!.g.Ruu![1]).toBe(t.R!.cls.xu![1]);
  });

  it('wrong-key notes have no residual', () => {
    const d = scale(0, 2, 'R');
    const base = tr(d, take(d)).xs!.R!.g.Ruu![1];
    const fIdx = d.notes.findIndex((n, i) => i > 3 && n.pitch % 12 === 5);
    const t = tr(d, take(d, { wrong: [fIdx], verdict: 'almost' }));
    expect(t.xs!.R!.g.Ruu![1]).toBe(base - 1);
  });

  it('a break at a crossing sets brk; an even take does not', () => {
    const d = scale(2, 2, 'L');
    // LH thumb-under going down: one late note
    const base = tr(d, take(d));
    const keyOf = Object.keys(base.xs!.L!.g).find((k) => k.startsWith('Lud') && !k.endsWith('b'))!;
    expect(base.xs!.L!.g[keyOf][2]).toBe(0);
    const nl = base.nl!;
    // find a LH 'u' note in the descent and make it 90 ms late
    let target = -1;
    for (let k = nl.h.length - 8; k > 2; k--) if (nl.x[k] === 'u' && nl.e[k] < nl.e[k - 1] && nl.e[k] % 12 !== nl.e[0] % 12) { target = k; break; }
    expect(target).toBeGreaterThan(0);
    const late = tr(d, take(d, { dev: (i) => (i === target ? 90 : 0) }));
    const g = late.xs!.L!.g[keyOf];
    expect(g[2]).toBe(1);
    expect(g[3]).toBeGreaterThanOrEqual(30);
  });

  it('a 4-octave hands-together scale logs whole and keeps its descent in xs', () => {
    const d = scale(2, 4);
    const t = tr(d, take(d));
    expect(t.nl!.h.length).toBe(d.notes.length);
    expect(Object.keys(t.xs!.L!.g).some((k) => k.includes('d'))).toBe(true);
  });

  it('G5b: xs recomputes from a stored log (the same function)', () => {
    const d = scale(2);
    const t = tr(d, take(d, { dev: (_, n) => (n.hand === 'L' && n.finger === 1 ? 20 : 0) }));
    expect(crossingXs(t.nl!)).toEqual(t.xs);
  });
});

describe('fingerEvidence (§2.3, §3.1)', () => {
  const d = scale(2);
  const base = tr(d, take(d));
  it('only eligible takes write rows: thinned click, a variant / structure, mic, nc, a fingering kind, no signature are excluded', () => {
    expect(evidenceEligible(base)).toBe(true);
    expect(rowsOfTrace(base).length).toBeGreaterThan(0);
    expect(evidenceEligible({ ...base, click: '24' })).toBe(false);
    expect(evidenceEligible({ ...base, vr: 'dotted' })).toBe(false);
    expect(evidenceEligible({ ...base, vr: 'C' })).toBe(false);
    expect(evidenceEligible({ ...base, src: 'mic' })).toBe(false);
    expect(evidenceEligible({ ...base, nc: true })).toBe(false);
    expect(evidenceEligible({ ...base, kind: 'fingering' })).toBe(false);
    expect(evidenceEligible({ ...base, kind: 'slow' })).toBe(false);
    expect(evidenceEligible({ ...base, fs: undefined })).toBe(false);
    expect(evidenceEligible({ ...base, v: 3 })).toBe(false);
    // SPEC-DIAGNOSTIC-FEEDBACK §8 (review M2): a v5 trace (the diagnosis on it) is still evidence
    expect(evidenceEligible({ ...base, v: 5, wvN: { c: 'key', to: 'x', dI: 0.4, dC: 0.3, e: 0.4, gate: 'G2' } })).toBe(true);
    // failed takes only when timing-only
    expect(evidenceEligible({ ...base, verdict: 'not' })).toBe(false);
    expect(evidenceEligible({ ...base, verdict: 'not', to: true })).toBe(true);
    // cold takes are written (T2 and the cold reference read them)
    expect(rowsOfTrace({ ...base, cd: true })[0][2].cd).toBe(true);
  });
  it('rows carry nps, R_g, n, brk, sites, maxAbs, sdl, verdict, fs and the item', () => {
    const [cell, g, row] = rowsOfTrace(base)[0];
    expect(cell).toBe(fingerCellKey(d));
    expect(g).toMatch(/^[RL][uo][ud]b?$/);
    expect(row.nps).toBeCloseTo(1000 / base.ioi, 1);
    expect(row.item).toBe(d.itemId);
    expect(JSON.stringify(row).length).toBeLessThan(200);
  });
  it('G18: after 25 days at 200 takes a day, T1 still sees ≥ 21 days of rows (independent of the 500-trace log trim)', () => {
    let store: EvidenceStore = {};
    const t0 = Date.parse('2026-11-01T08:00:00Z');
    for (let day = 0; day < 25; day++)
      for (let k = 0; k < 200; k++) {
        // the owner's rate: most takes on other cells, a few on this one
        if (k % 25) continue;
        const atK = new Date(t0 + day * 86_400_000 + k * 60_000).toISOString();
        store = addTrace(store, { ...base, at: atK });
      }
    const now = new Date(t0 + 24 * 86_400_000 + 200 * 60_000).toISOString();
    const g = Object.keys(store[fingerCellKey(d)])[0];
    const kept = store[fingerCellKey(d)][g];
    // the oldest kept row reaches back ≥ 21 days, so a 21-day window is full
    expect((Date.parse(now) - Date.parse(kept[0].at)) / 86_400_000).toBeGreaterThanOrEqual(21);
    const rows = recentRows(store, fingerCellKey(d), g, now);
    expect(new Set(rows.map((r) => r.at.slice(0, 10))).size).toBeGreaterThanOrEqual(21);
  });
  it('retention keeps 28 days or the last 60 rows, whichever holds more', () => {
    const mk = (d0: number): EvRow => ({ at: new Date(Date.parse('2026-01-01T00:00:00Z') + d0 * 86_400_000).toISOString(), nps: 4, R: 0, n: 1, brk: 0, sites: [], maxAbs: 0, sdl: 5, verdict: 'clean', fs: 'x', item: 'i' });
    // sparse: 10 rows over 100 days -> all kept (the last 60 rows)
    const sparse = Array.from({ length: 10 }, (_, i) => mk(i * 10));
    expect(retain(sparse, sparse[9].at).length).toBe(10);
    // dense: 300 rows in 30 days -> the 28-day window holds more than 60
    const dense = Array.from({ length: 300 }, (_, i) => mk(i / 10));
    const kept = retain(dense, dense[299].at);
    expect(kept.length).toBeGreaterThan(60);
    expect(Date.parse(kept[0].at)).toBeGreaterThanOrEqual(Date.parse(dense[299].at) - 28 * 86_400_000);
  });
});

describe('the interim cold rule (§9.8 item 7)', () => {
  const now = Date.parse('2026-11-28T12:00:00Z');
  // owner 2026-12-09: one session gap for every cold check (measureSession.ts COLD_GAP_H = 2 h), the 1 h interim rule is gone
  it('cold after ≥ 2 h since any item of the cell, and never on a day the cell had a fingering take', () => {
    const items = { 'scales:scale:2:L:o2': { last: '2026-11-28T11:30:00Z', takes: 3 }, 'scales:scale:3:RL:o2': { last: '2026-11-28T11:59:00Z', takes: 1 } };
    const cell = 'scales:scale:2:o2';
    expect(cellLastTake(items, cell)).toBe(Date.parse('2026-11-28T11:30:00Z'));
    expect(interimCold({ lastTakeAt: cellLastTake(items, cell), now, soundedToday: false })).toBe(false);
    expect(interimCold({ lastTakeAt: Date.parse('2026-11-28T10:30:00Z'), now, soundedToday: false })).toBe(false); // 1.5 h: not cold
    expect(interimCold({ lastTakeAt: Date.parse('2026-11-28T10:00:00Z'), now, soundedToday: false })).toBe(true); // 2 h: cold
    expect(interimCold({ lastTakeAt: null, now, soundedToday: false })).toBe(true);
    expect(interimCold({ lastTakeAt: null, now, soundedToday: true })).toBe(false);
  });
});

describe('G9: input source', () => {
  it('mic and not-comparable takes have no nl / xs and write no evidence', () => {
    const d = scale(2);
    const mic = tr(d, take(d), { src: 'mic' });
    expect(mic.nl).toBeUndefined();
    expect(mic.xs).toBeUndefined();
    expect(rowsOfTrace(mic)).toEqual([]);
    const nc = tr(d, take(d), { nc: true });
    expect(nc.nl).toBeUndefined();
    expect(nc.xs).toBeUndefined();
    expect(rowsOfTrace(nc)).toEqual([]);
  });
});
