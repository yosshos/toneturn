// Owner 2026-12-06 (the variation layer, variation.ts): dynamics and the approach licks enter practice by themselves, in
// By key and By topic, as variation and challenge. The REAL ladder and coach, a scripted mostly-clean player, 30 minutes:
// every session meets at least one dynamics take and (key session, once 3rds / triads are acquired) one lick take; never a
// variation in a coordination stage, a cold check, a warm-up, a challenge or the closing; and the plain item's pass log,
// ceiling and cold takes are untouched by variation takes (they are played on their own items).
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families, itemTargetBpm, specDrills } from '../src/engine/drills/plan';
import { coachAfter, coachStart, coachTake, coldOkOf, takeKindOf, type CoachBackground, type CoachState, type CoachTake } from '../src/engine/drills/coach';
import { applyTake, newItem } from '../src/engine/drills/ladder';
import { withStageTake } from '../src/engine/drills/rubato';
import { bandOfBpm, notesPerBeat, thresholds } from '../src/engine/drills/analyze';
import { keySessionLadder, subDrill } from '../src/engine/drills/stages';
import { withCeiling } from '../src/engine/drills/itemStatus';
import { DEFAULT_DRILL_SETTINGS, type ItemState, type TakeMetrics } from '../src/engine/drills/types';
import type { FamilyDef } from '../src/engine/drills/generate';

const order = 'fifths-up' as const;
const P = families('piano');
const famOf = (id: string): FamilyDef => P.find((f) => f.id === id)!;
const T0 = Date.parse('2026-12-07T08:00:00');
const YESTERDAY = '2026-12-06T10:00:00Z';

type V = 'clean' | 'almost' | 'not';
function metrics(t: CoachTake, v: V): TakeMetrics {
  const th = thresholds(bandOfBpm(t.drill, t.bpm));
  return { verdict: v, bpm: t.bpm, nps: t.nps ?? 0, accuracy: v === 'clean' ? 1 : 0.8, wrong: v === 'not' ? 2 : 0, missing: 0, timingMean: 0, timingSD: t.stage === 'free' ? null : (v === 'clean' ? 0.5 : 1.2) * th.sd, cvR: null, cvL: null, handsMean: null, handsAbs: null, chordSpread: null, velSD: null, velMean: null, bandHit: null, slope: null, r2: null, accentGap: null, hesitations: 0 } as unknown as TakeMetrics;
}

/** A learner who played every item of these levels in this key yesterday (at `share` of its target). */
function seed(levels: { fam: string; ids: string[] }[], key: number, share = 0.8): Record<string, ItemState> {
  const items: Record<string, ItemState> = {};
  for (const { fam, ids } of levels)
    for (const l of famOf(fam).levels.filter((x) => ids.includes(x.id)))
      l.specs.forEach((_, k) => {
        for (const d of specDrills(l, k, order)) {
          if (d.spec.key !== key) continue;
          const bpm = Math.round(itemTargetBpm(d) * share);
          items[d.itemId] = { ...newItem(d), takes: 12, cleanBpm: bpm, rubato: { free: 2, quarters: 2 }, last: YESTERDAY, history: [{ at: YESTERDAY, bpm, cv: 0 }] };
        }
      });
  return items;
}

interface Row {
  t: CoachTake;
  v: V;
  c: CoachState;
  line: string;
  /** What the coach handed back (stage marks, a ceiling) and the plain item before / after a variation take. */
  nxItems: number;
  ceiling: boolean;
  plainBefore?: string;
  plainAfter?: string;
}
/** Every 7th plain take misses (mostly clean); variation takes are clean. */
const mostly = (i: number, t: CoachTake): V => (t.variation ? 'clean' : i % 7 === 6 ? 'not' : 'clean');
const plainSnap = (st: ItemState | undefined) => JSON.stringify(st ? { passLog: st.passLog, ceil: st.ceil, cold: st.cold, coldAt: st.coldAt, cleanBpm: st.cleanBpm, takes: st.takes, stages: st.stages } : null);

function session(f: FamilyDef, items: Record<string, ItemState>, bg: CoachBackground, player = mostly, n = 400, t0 = T0): { rows: Row[]; items: Record<string, ItemState>; ended: boolean } {
  let now = t0;
  let c = coachStart(f, items, order, now, bg);
  const rows: Row[] = [];
  let ended = false;
  for (let i = 0; i < n; i++) {
    const t = coachTake(f, c, items, order, () => true);
    const v = t.stage === 'free' ? 'clean' : player(i, t);
    const m = metrics(t, v);
    const d = t.drill;
    const plainBefore = t.variation ? plainSnap(items[t.variation.item]) : undefined;
    const s0 = items[d.itemId] ?? newItem(d);
    // as the screen saves it (Drills.tsx): the take's kind, and whether it qualifies for the cold measurement
    items[d.itemId] = t.stage === 'free' || t.stage === 'quarters' ? withStageTake(s0, t.stage, m) : applyTake(s0, m, t.bpm, new Date(now).toISOString(), DEFAULT_DRILL_SETTINGS, { targetBpm: itemTargetBpm(d), ...takeKindOf(t), ...(coldOkOf(t, !!c.probe) ? { coldOk: true } : {}) }).state;
    const played = t.play ? subDrill(d, t.play.per) : d;
    now += (t.stage === 'free' ? played.beats * 1.1 + 6 : ((played.beats + 4) * 60) / (t.play?.bpm ?? t.bpm) + 6) * 1000;
    const nx = coachAfter(f, c, t, m, items, order, now, () => true);
    for (const x of nx.items ?? []) {
      const { ceil: _c, ...cur } = items[x.itemId] ?? x;
      items[x.itemId] = { ...cur, stages: x.stages, ...(x.ceil ? { ceil: x.ceil } : {}) } as ItemState;
    }
    if (nx.ceiling && items[nx.ceiling.itemId]) items[nx.ceiling.itemId] = withCeiling(items[nx.ceiling.itemId], nx.ceiling.bpm, '2026-12-07');
    rows.push({ t, v, c, line: nx.line.en, nxItems: nx.items?.length ?? 0, ceiling: !!nx.ceiling, plainBefore, plainAfter: t.variation ? plainSnap(items[t.variation.item]) : undefined });
    c = nx.state;
    if (nx.end) {
      ended = true;
      break;
    }
  }
  return { rows, items, ended };
}

const traceOf = (rows: Row[]): string => {
  const t = rows.map((r, i) => `${i} ${r.t.variation ? `VAR ${r.t.variation.mark}` : r.t.stageInfo?.code ?? r.t.kind} ${r.t.drill.itemId} ♩${r.t.bpm} ${r.v}${r.t.coldCheck ? ' cold' : ''}${r.t.warm ? ' warm' : ''}${r.t.challenge ? ' chal' : ''} | ${r.line}`).join('\n');
  // VTRACE=1 prints every session's trace
  if (process.env.VTRACE) console.log(t);
  return t;
};

/** The invariants every session keeps (the variation layer's rules, SPEC-SPIRAL-PRACTICE §16.1 / §16.4 / §16.5). */
function invariants(rows: Row[], trace: string): void {
  rows.forEach((r, i) => {
    if (!r.t.variation) return;
    const at = `${trace}\n#${i}`;
    // played on its own item, never a cold / warm / pass take of the plain item
    expect(r.t.drill.itemId, at).not.toBe(r.t.variation.item);
    expect(coldOkOf(r.t), at).toBe(false);
    expect(takeKindOf(r.t), at).toEqual({});
    expect(r.t.stage, at).toBeNull();
    // the coach hands back no stage mark and no ceiling for it; the plain item's state is untouched by it
    expect(r.nxItems + (r.ceiling ? 1 : 0), at).toBe(0);
    expect(r.plainAfter, at).toBe(r.plainBefore);
    // the straight ladder's bookkeeping (key session) is the same after it: no plateau, limit, visit take, pass — only the
    // rung's one practice run reads it (SPEC-VARIATION-STEPS: a variation take feeds the run its step-down reads)
    const nextC = rows[i + 1]?.c;
    const noRun = (k: NonNullable<CoachState['ks']>) => JSON.stringify({ ...k, chal: k.chal ? { ...k.chal, run: undefined } : undefined });
    if (nextC?.ks && r.c.ks) expect(noRun(nextC.ks), at).toBe(noRun(r.c.ks));
    // the take a variation follows was an eligible plain take: main, pulsed, clean, on its speed stage, not the closing
    if (!rows[i - 1]?.t.variation) {
      const src = rows[i - 1].t;
      expect(src.kind, at).toBe('main');
      expect(src.stage, at).toBeNull();
      expect(!!(src.warm || src.coldCheck || src.challenge || src.probe), at).toBe(false);
      expect(src.stageInfo?.kind ?? 'speed', at).toBe('speed');
      expect(!!src.stageInfo?.closing || !!rows[i - 1].c.ks?.closing, at).toBe(false);
      expect(rows[i - 1].v, at).toBe('clean');
      // its first speed: at most 0.85 × the straight take's (notes per second), through the one rule (the key session's
      // metronome floor, ♩40 at the note value played, aside)
      const floor = r.t.play ? (40 * r.t.play.per) / 60 : 0;
      expect(r.t.nps!, at).toBeLessThanOrEqual(Math.max(floor, 0.85 * (src.nps ?? (src.bpm * notesPerBeat(src.drill)) / 60)) + 1e-6);
    }
  });
  // never the same variation on consecutive visits of an item, straight at least every 3rd visit
  const last = rows.at(-1)?.c.vary;
  for (const [id, e] of Object.entries(last?.items ?? {})) {
    for (let k = 1; k < e.hist.length; k++) if (e.hist[k] !== 'straight') expect(e.hist[k], `${id}: ${e.hist.join(' ')}`).not.toBe(e.hist[k - 1]);
    for (let k = 2; k < e.hist.length; k++) expect([e.hist[k - 2], e.hist[k - 1], e.hist[k]].includes('straight'), `${id}: ${e.hist.join(' ')}`).toBe(true);
  }
}

const KEY_LEVELS = [
  { fam: 'scales', ids: ['scales-1', 'scales-2', 'scales-3', 'scales-4', 'scales-5', 'scales-6'] },
  { fam: 'k-sharm', ids: ['k-sharm-3', 'k-sharm-4', 'k-sharm-7', 'k-sharm-8', 'k-sharm-11', 'k-sharm-12'] },
];

describe('the variation layer in a 30-minute key session (tier 4)', () => {
  for (const [name, key] of [['A♭ major', 8], ['C major', 0]] as const)
    it(`${name}: dynamics and an approach lick appear by themselves; never in a coordination stage / cold check / warm-up`, () => {
      // a lick or a lens is a draw (about 1 visit in 3): over four days of 30 minutes each appears at least once (the selection rotates the rungs: the shapes a lick leads into are not in every day's set) — one session
      // alone depends on the zone (the day boundary moves the measuring takes and so the visits; CI runs in UTC)
      const items = seed(KEY_LEVELS, key);
      const all: Row[] = [];
      let trace = '';
      for (const day of [0, 1, 2, 3]) {
        const t0 = T0 + day * 86_400_000;
        const f = keySessionLadder(P, key, 'major', 4, items, { instrument: 'piano', now: t0 }) as FamilyDef;
        const { rows, ended } = session(f, items, { noProbe: true, minutes: 30 }, mostly, 400, t0);
        const tr = traceOf(rows);
        expect(ended, tr).toBe(true);
        // a variation varies the practice, never takes it over
        expect(rows.filter((r) => r.t.variation).length, tr).toBeLessThanOrEqual(Math.ceil(rows.length / 5));
        invariants(rows, tr);
        all.push(...rows);
        trace += `${tr}
`;
      }
      const rows = all;
      const vars = rows.filter((r) => r.t.variation);
      expect(vars.filter((r) => r.t.variation!.kind === 'expr').length, trace).toBeGreaterThanOrEqual(1);
      expect(vars.filter((r) => r.t.variation!.kind === 'lick').length, trace).toBeGreaterThanOrEqual(1);
      // a lick leads into the shape it varies, in the same key (k-keylick, lick 1 first)
      for (const r of vars.filter((x) => x.t.variation!.kind === 'lick')) {
        expect(r.t.drill.spec.family).toBe('k-keylick');
        expect(r.t.drill.spec.key).toBe(key);
      }
      expect(vars.find((x) => x.t.variation!.kind === 'lick')!.t.drill.spec.kind).toMatch(/^kl-1-/);
    });

  it('the exact flag (a teacher assignment) and the settings toggle switch the layer off', () => {
    for (const bg of [{ exact: true }, { noVary: true }] as CoachBackground[]) {
      const items = seed(KEY_LEVELS, 8);
      const f = keySessionLadder(P, 8, 'major', 4, items, { instrument: 'piano', now: T0 }) as FamilyDef;
      const { rows } = session(f, items, { noProbe: true, minutes: 30, ...bg });
      expect(rows.some((r) => r.t.variation)).toBe(false);
    }
  });

  it('a fresh learner: the invariants hold (no variation before an item is acquired on its speed stage)', () => {
    const f = keySessionLadder(P, 8, 'major', 0, {}, { instrument: 'piano', now: T0 }) as FamilyDef;
    const { rows } = session(f, {}, { noProbe: true, minutes: 30 });
    invariants(rows, traceOf(rows));
  });
});

const HUB: CoachBackground = { skilled: true, noProbe: true, spiral: true, minutes: 30 };
describe('the variation layer in a 30-minute topic session (By topic, the keys rotate)', () => {
  it('scales (A♭ first): at least one dynamics take; the invariants hold', () => {
    const items = seed([{ fam: 'scales', ids: ['scales-3'] }], 8);
    const f = { ...famOf('scales'), levels: famOf('scales').levels.filter((l) => l.id === 'scales-3') } as FamilyDef;
    const { rows } = session(f, items, HUB);
    const trace = traceOf(rows);
    expect(rows.filter((r) => r.t.variation?.kind === 'expr').length, trace).toBeGreaterThanOrEqual(1);
    invariants(rows, trace);
  });

  it('triads along the scale (k-sharm-7): a dynamics take and an approach lick into the triads', () => {
    const items = seed([{ fam: 'k-sharm', ids: ['k-sharm-7'] }], 8);
    const f = { ...famOf('k-sharm'), levels: famOf('k-sharm').levels.filter((l) => l.id === 'k-sharm-7') } as FamilyDef;
    const { rows } = session(f, items, HUB);
    const trace = traceOf(rows);
    const vars = rows.filter((r) => r.t.variation);
    expect(vars.some((r) => r.t.variation!.kind === 'expr'), trace).toBe(true);
    expect(vars.some((r) => r.t.variation!.kind === 'lick'), trace).toBe(true);
    for (const r of vars.filter((x) => x.t.variation!.kind === 'lick')) expect(r.t.drill.spec.kind).toMatch(/^kl-(1|2ba|2ab|3)-t-(up|down)$/);
    invariants(rows, trace);
  });
});

describe('the first swing a player meets is the triplet one (owner 2026-12-24)', () => {
  it('whatever the draw; once a triplet one was played, on any item, the light and the heavy come too', () => {
    const f = famOf('harris');
    const bg = { gate: { inst: 'piano' }, subW: { subdivision: 6, pulse: 6, dynamics: 2, articulation: 2, balance: 2, lines: 6 } } as unknown as CoachBackground;
    const firsts = (before: Record<string, ItemState>) =>
      Array.from({ length: 24 }, (_, n) => {
        const items = { ...seed([{ fam: 'harris', ids: f.levels.slice(0, 3).map((l) => l.id) }], 0), ...before };
        const { rows } = session(f, items, bg, () => 'clean', 120, T0 + n * 3_600_000);
        return rows.map((r) => r.t.drill.itemId.match(/:x-swing-([a-z]+)/)?.[1]).find(Boolean);
      }).filter(Boolean);
    const fresh = firsts({});
    expect(fresh.length).toBeGreaterThan(5);
    expect([...new Set(fresh)]).toEqual(['triplet']);
    const done = 'scales:scale:7:R:x-swing-triplet';
    expect(new Set(firsts({ [done]: { itemId: done, takes: 1, last: YESTERDAY, history: [] } as unknown as ItemState })).size).toBeGreaterThan(1);
  }, 120_000);
  it('a fast exercise too: its variation starts slower, and at 160 or less the swing asked and judged is the triplet\'s', () => {
    const f = famOf('harris');
    const bg = { gate: { inst: 'piano' }, subW: { subdivision: 6, pulse: 6, dynamics: 2, articulation: 2, balance: 2, lines: 6 } } as unknown as CoachBackground;
    const run = (n: number, player: (i: number, t: CoachTake) => V) => session(f, seed([{ fam: 'harris', ids: f.levels.slice(0, 3).map((l) => l.id) }], 0), bg, player, 120, T0 + n * 3_600_000).rows;
    const swing = (r: Row | undefined) => r?.t.drill.goal.expr?.find((x) => x.axis === 'swing')?.value;
    const seen: string[] = [];
    for (let n = 0; n < 60; n++) {
      const k = run(n, () => 'clean').findIndex((r) => swing(r));
      if (k < 1) continue;
      // the same visit, its plain take played at 200: only the light swing is offered there
      const r = run(n, (i, t) => (i === k - 1 ? (Object.assign(t, { bpm: 200, nps: (200 * notesPerBeat(t.drill)) / 60 }), 'clean') : 'clean'))[k];
      if (swing(r)) seen.push(`${r.t.bpm <= 160 ? 'at 160 or less' : 'above'}: ${swing(r)}`);
    }
    expect(seen.length).toBeGreaterThan(3);
    for (const x of seen) expect(['at 160 or less: triplet', 'above: light']).toContain(x);
  }, 120_000);
});
