// SPEC-FINGERING F3: T1 / T2 / T3, the guards, the frozen references and the §11.3 check (G5, parts of G10 and G21), and
// the shadow analysis (G23).
import { describe, expect, it } from 'vitest';
import type { EvRow } from '../src/engine/fingering/evidence';
import { cellFlags, decline, freezeBands, freezeRefs, noWorseThanFlagged, offerAllowed, rowsAfter, slipOutcome, t1, t2, welchT } from '../src/engine/fingering/fingerFlags';
import { npsOf } from '../src/engine/fingering/marks';
import { addFlagUnits, addLabel, drawControls, pBetaGreater, shadowAnalysis, unitsToLabel, type ShadowUnit } from '../src/engine/fingering/shadow';

const PER = 2; // eighths
const row = (bpm: number, R: number, o: Partial<EvRow> = {}, k = 0): EvRow => ({ at: new Date(Date.parse('2026-11-20T10:00:00Z') + k * 3_600_000).toISOString(), nps: npsOf(bpm, PER), R, n: 1, brk: 0, sites: [[6, R]], maxAbs: Math.abs(R), sdl: 8, verdict: 'clean', fs: 'f', item: 'scales:scale:2:RL:o2', ...o });
/** A deterministic jitter in ±7 ms. */
const jit = (i: number) => ((i * 37) % 15) - 7;
/** The owner's D major LH thumb-under shape (RF2 §2, the ♩100 replay): early below ♩100, late from ♩100 (Δ ≈ +31 ms). */
const dMajor = (): EvRow[] => {
  const tempi = [80, 84, 88, 92, 96, 96, 92, 88, 84, 96, 100, 104, 108, 112, 116, 120, 100, 104, 108, 112, 116, 120];
  return tempi.map((b, i) => row(b, (b < 100 ? -12 : 19) + jit(i), {}, i));
};
/** A key with a constant lean at every tempo (E♭: early everywhere). */
const constant = (lean: number): EvRow[] => [80, 84, 88, 92, 96, 100, 104, 108, 112, 116, 120, 96, 100, 104, 108].map((b, i) => row(b, lean + jit(i), {}, i));

describe('T1 (§3.2) and G5 (per key, fixture)', () => {
  it('fires on D at c* = ♩100 with the MIDI edge one mark below (♩96)', () => {
    const f = t1(dMajor(), PER)!;
    expect(f).toBeTruthy();
    expect(f.cBpm).toBe(100);
    expect(f.edge).toBeCloseTo(npsOf(96, PER), 6);
    expect(f.delta).toBeGreaterThan(25);
    expect(Math.abs(f.t)).toBeGreaterThanOrEqual(3);
    expect(f.side).toBeGreaterThanOrEqual(0.7);
    expect(f.sitePc).toBe(6);
    expect(f.band[0]).toBeCloseTo(npsOf(100, PER), 6);
  });
  it('a constant early lean (E♭) flags nothing; an injected shift in one key flags only that key', () => {
    expect(t1(constant(-10), PER)).toBeNull();
    expect(t1(constant(3), PER)).toBeNull();
    const keys: Record<string, EvRow[]> = { C: constant(2), D: dMajor(), Eb: constant(-10), G: constant(-9), Bb: constant(1) };
    const fired = Object.entries(keys).filter(([, r]) => t1(r, PER)).map(([k]) => k);
    expect(fired).toEqual(['D']);
    const shifted = { ...keys, G: keys.G.map((r) => (r.nps >= npsOf(108, PER) ? { ...r, R: r.R + 40 } : r)) };
    expect(Object.entries(shifted).filter(([, r]) => t1(r, PER)).map(([k]) => k).sort()).toEqual(['D', 'G']);
  });
  it('cold takes and failed takes never enter T1; too few takes per band never fire', () => {
    expect(t1(dMajor().map((r) => ({ ...r, cd: true })), PER)).toBeNull();
    expect(t1(dMajor().map((r) => ({ ...r, verdict: 'not' as const })), PER)).toBeNull();
    expect(t1(dMajor().slice(0, 12), PER)).toBeNull();
  });
  it('Welch t is signed (b − a)', () => {
    expect(welchT([0, 1, 2], [10, 11, 12])).toBeGreaterThan(5);
    expect(welchT([10, 11, 12], [0, 1, 2])).toBeLessThan(-5);
  });
});

describe('T2 (§3.3)', () => {
  it('fires on 2 break takes of a group within 7 days in one 1.25× band; edge one mark below the slower', () => {
    const rows = [row(120, 5, {}, 0), row(124, 96, { brk: 1, verdict: 'not', to: true }, 1), row(116, 60, { brk: 1 }, 30)];
    const f = t2(rows, PER)!;
    expect(f).toBeTruthy();
    expect(f.edge).toBeCloseTo(npsOf(112, PER), 6);
    expect(f.strength).toBe(5);
  });
  it('not across more than 7 days, nor across a wider band, nor on a failed take that is not timing-only', () => {
    expect(t2([row(124, 96, { brk: 1 }, 0), row(120, 60, { brk: 1 }, 24 * 8)], PER)).toBeNull();
    expect(t2([row(96, 96, { brk: 1 }, 0), row(126, 60, { brk: 1 }, 2)], PER)).toBeNull();
    expect(t2([row(124, 96, { brk: 1, verdict: 'not' }, 0), row(120, 60, { brk: 1 }, 2)], PER)).toBeNull();
  });
  it('cellFlags: per hand the strongest, boundary groups excluded by default', () => {
    const groups = { Lud: dMajor(), Ludb: dMajor(), Rod: constant(0) };
    const fl = cellFlags(groups, PER);
    expect(fl).toHaveLength(1);
    expect(fl[0]).toMatchObject({ hand: 'L', group: 'Lud', src: 'T1' });
    expect(cellFlags({ Ludb: dMajor() }, PER)).toHaveLength(0);
    expect(cellFlags({ Ludb: dMajor() }, PER, { boundary: true })).toHaveLength(1);
  });
  it('G10 stale evidence: only rows after exitAt fire again', () => {
    const rows = dMajor();
    const cut = rows[rows.length - 1].at;
    expect(t1(rowsAfter(rows, cut), PER)).toBeNull();
    expect(t1(rowsAfter([...rows, row(120, 30, {}, 100)], cut), PER)).toBeNull();
  });
});

describe('frozen references and the §11.3 check (G10)', () => {
  it('bands are anchored at the mark at or below the lowest row (♩83 → ♩80), half-open, from T1-eligible rows only', () => {
    const rows = [83, 85, 88, 90, 92, 95, 99].map((b, i) => row(b, 2 + jit(i), {}, i));
    const bands = freezeBands(rows, PER);
    expect(bands[0].lo).toBeCloseTo(npsOf(80, PER), 3);
    const withFailed = freezeRefs([...rows, ...rows.map((r) => ({ ...r, verdict: 'not' as const, R: 90 }))], PER);
    expect(withFailed.ref).toEqual(freezeRefs(rows, PER).ref);
  });
  it('the D major numbers: a warm take at +14.0 passes, +16.0 fails (mean +4.4, SD 10.5), a break fails at any R_g', () => {
    const flag = { dir: 1 as const, ref: [{ lo: npsOf(125, PER), mean: 4.4, sd: 10.5, n: 14 }] };
    const at = npsOf(132, PER);
    expect(noWorseThanFlagged({ R: 14.0, nps: at, brk: false, cold: false }, flag)).toBe(true);
    expect(noWorseThanFlagged({ R: 16.0, nps: at, brk: false, cold: false }, flag)).toBe(false);
    expect(noWorseThanFlagged({ R: -50, nps: at, brk: true, cold: false }, flag)).toBe(false);
  });
  it('a cold confirmation: break check only below 5 cold rows; against refCold with ≥ 5 (cold mean +20, SD 8: +25 passes)', () => {
    const at = npsOf(132, PER);
    const ref = [{ lo: npsOf(125, PER), mean: 4.4, sd: 10.5, n: 14 }];
    expect(noWorseThanFlagged({ R: 25, nps: at, brk: false, cold: true }, { dir: 1, ref, refCold: [{ lo: npsOf(125, PER), mean: 20, sd: 8, n: 4 }] })).toBe(true);
    expect(noWorseThanFlagged({ R: 25, nps: at, brk: false, cold: true }, { dir: 1, ref, refCold: [{ lo: npsOf(125, PER), mean: 20, sd: 8, n: 5 }] })).toBe(true);
    expect(noWorseThanFlagged({ R: 25, nps: at, brk: false, cold: false }, { dir: 1, ref })).toBe(false);
  });
});

describe('T3 by state and the guards (§3.4, §3.5; G21)', () => {
  it('a slip never caps a cell that has not been through Yes, a manual start or a pin', () => {
    for (const s of [undefined, 'flagged', 'done'] as const) expect(slipOutcome(s)).toMatchObject({ state: 'flagged', hold: false, visits: true });
    expect(slipOutcome('offered')).toMatchObject({ state: 'offered', hold: false, holdAtRetraining: true });
    expect(slipOutcome('retraining')).toMatchObject({ state: 'retraining', hold: true });
    expect(slipOutcome('retired')).toMatchObject({ state: 'retraining', hold: true });
  });
  it('snoozes: 14 days, then 28; T3 always; a T1 with t ≥ 5 once inside a snooze; the setting off suppresses every offer', () => {
    const now = '2026-11-28T10:00:00Z';
    const h1 = decline({ upd: now, declines: 0, confirms: [] }, now);
    expect((Date.parse(h1.snoozeUntil!) - Date.parse(now)) / 86_400_000).toBe(14);
    const h2 = decline(h1, now);
    expect((Date.parse(h2.snoozeUntil!) - Date.parse(now)) / 86_400_000).toBe(28);
    expect(offerAllowed({ hs: h1, src: 'T1', t: 4, now, setting: true })).toBe(false);
    expect(offerAllowed({ hs: h1, src: 'T1', t: 5.2, now, setting: true })).toBe(true);
    expect(offerAllowed({ hs: h1, src: 'T1', t: 5.2, now, setting: true, strongUsed: true })).toBe(false);
    expect(offerAllowed({ hs: h1, src: 'T3', now, setting: true })).toBe(true);
    expect(offerAllowed({ hs: undefined, src: 'T3', now, setting: false })).toBe(false);
    expect(offerAllowed({ hs: undefined, src: 'T1', t: 9, now, setting: false })).toBe(false);
  });
});

describe('the shadow analysis (G23)', () => {
  const now = '2026-11-28T10:00:00Z';
  const unit = (kind: 'flag' | 'control', i: number, labels: ('ok' | 's?')[], band: [number, number] = [3, 4]): ShadowUnit => ({ id: `${kind}${i}`, kind, cell: `c${i}`, hand: 'L', band, at: now, labels: labels.map((rep, k) => ({ at: new Date(Date.parse(now) + k * 86_400_000).toISOString(), rep, nps: 3.5 })) });
  const set = (sf: number, nf: number, sc: number, nc: number) => [
    ...Array.from({ length: nf }, (_, i) => unit('flag', i, i < sf ? ['ok', 's?'] : ['ok'])),
    ...Array.from({ length: nc }, (_, i) => unit('control', i, i < sc ? ['s?'] : ['ok', 'ok'])),
  ];
  it('Beta posteriors: 5/10 vs 2/10 ≈ 0.91 fails; 6/10 vs 1/10 passes', () => {
    const a = pBetaGreater(6, 6, 3, 9);
    expect(a).toBeGreaterThan(0.88);
    expect(a).toBeLessThan(0.94);
    expect(shadowAnalysis(set(5, 10, 2, 10)).gate).toBe(false);
    const ok = shadowAnalysis(set(6, 10, 1, 10));
    expect(ok.precision).toBe(0.6);
    expect(ok.controlRate).toBe(0.1);
    expect(ok.pBetter).toBeGreaterThanOrEqual(0.95);
    expect(ok.gate).toBe(true);
  });
  it('fails below 10 units, below 2 × the control rate, or below 50 % precision', () => {
    expect(shadowAnalysis(set(6, 9, 1, 10)).gate).toBe(false);
    expect(shadowAnalysis(set(8, 10, 5, 10)).why).toContain('precision < 2 × control rate');
    expect(shadowAnalysis(set(4, 10, 0, 10)).why).toContain('precision < 50 %');
    // a control rate of 0 needs precision ≥ 50 % only
    expect(shadowAnalysis(set(5, 10, 0, 10)).why).not.toContain('precision < 2 × control rate');
  });
  it('labels outside the band, beyond the first 3 or past 14 days are not counted; unlabelled units are excluded', () => {
    const outBand = { ...unit('flag', 0, []), labels: [{ at: now, rep: 's?' as const, nps: 9 }] };
    const late = { ...unit('flag', 1, []), labels: [{ at: '2026-12-20T10:00:00Z', rep: 's?' as const, nps: 3.5 }] };
    const fourth = { ...unit('flag', 2, ['ok', 'ok', 'ok', 's?']) };
    const a = shadowAnalysis([outBand, late, fourth]);
    expect(a.nFlag).toBe(1);
    expect(a.sFlag).toBe(0);
    expect(a.unlabelled).toBe(2);
  });
  it('one open flag unit per (cell, hand, group); at most one control per (cell, hand) per 14 days; flagged cells get no control', () => {
    const fl = [{ hand: 'L' as const, group: 'Lud', src: 'T1' as const, score: 5, edge: 3, band: [3.33, 4.17] as [number, number], sitePc: 6 }];
    let s = addFlagUnits({ units: [] }, 'D', fl, now).state;
    expect(addFlagUnits(s, 'D', fl, now).added).toHaveLength(0);
    s = drawControls(s, [{ cell: 'D', hands: { L: [3, 4] } }, { cell: 'C', hands: { L: [3, 4], R: [3, 4] } }], '2026-11-28', now, () => 0);
    expect(s.units.filter((u) => u.kind === 'control').map((u) => u.cell)).toEqual(['C', 'C']);
    const s2 = drawControls({ ...s, drawDay: '2026-11-27' }, [{ cell: 'C', hands: { L: [3, 4] } }], '2026-11-29', '2026-11-29T10:00:00Z', () => 0);
    expect(s2.units.filter((u) => u.kind === 'control')).toHaveLength(2);
    // labels only in band; a right-hand slip labels only right-hand units
    expect(unitsToLabel(s, 'D', 3.5, now)).toHaveLength(1);
    expect(unitsToLabel(s, 'D', 5, now)).toHaveLength(0);
    const ids = s.units.map((u) => u.id);
    const s3 = addLabel(s, ids, { at: now, rep: 'sR', nps: 3.5 });
    expect(s3.units.filter((u) => u.labels.length).every((u) => u.hand === 'R')).toBe(true);
  });
});
