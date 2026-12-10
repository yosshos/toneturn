// Owner 2026-12-08 (retention across keys) as a sweep over every activity kind that makes a drill-family take: the drill
// list, the key coach, lick practice in every key (piano lines from a technique family, own licks on piano and guitar)
// and Encore's tempo takes. Each one applies its take through the ONE take path (exerciseGroup.ts applyDrillTake), which
// stamps `retainFrom` from retentionFor — so once a key of the exercise passed by the normal rule, a key in the same
// fingering group passes on one day whose cold take is clean at the full target, whichever activity made the takes.
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { itemPass, newItem, RECORD_MIN, type TakeOpts } from '../src/engine/drills/ladder';
import { applyDrillTake, exerciseOf, fingeringGroupOf } from '../src/engine/drills/exerciseGroup';
import { DEFAULT_DRILL_SETTINGS, type ItemState, type TakeMetrics } from '../src/engine/drills/types';
import { LICKS, lickDrill } from '../src/engine/licks';
import { phraseDrill } from '../src/engine/encore/phrase';

const metrics = (bpm: number): TakeMetrics =>
  ({ verdict: 'clean', bpm, nps: (bpm * 4) / 60, accuracy: 1, wrong: 0, missing: 0, timingMean: 0, timingSD: 0.02, cvR: 0.05, cvL: 0.05, handsMean: 0, handsAbs: 0, chordSpread: null, velSD: null, velMean: null, bandHit: null, slope: null, r2: null, hesitations: 0, glitches: [], perNote: [], why: { en: '', he: '' } }) as unknown as TakeMetrics;
const dayAt = (d: number, m = 0) => new Date(Date.parse('2026-11-20T18:00:00Z') + d * 86_400_000 + m * 60_000).toISOString();

interface Kind {
  name: string;
  /** The item in key k (as the activity creates it). */
  item: (k: number) => ItemState;
  /** The take options the activity passes (never retainFrom: the take path stamps it). */
  opts: (first: boolean) => Omit<TakeOpts, 'retainFrom' | 'targetBpm'>;
  /** Two keys of one fingering group. */
  keys: [number, number];
  /** How key A reached its normal pass when the activity's own takes never measure (a list run: the coach measured it). */
  passOpts?: (first: boolean) => Omit<TakeOpts, 'retainFrom' | 'targetBpm'>;
}
const TARGET = 90;
/** Key A's clean days: day 0 (the target's own session) and RECORD_MIN days after it — enough for every pass path. */
const PASS_DAYS_A = Array.from({ length: RECORD_MIN + 1 }, (_, d) => d);
/** Key B's one day, after key A's. */
const DAY_B = RECORD_MIN + 1;
const ownLick = LICKS.find((l) => !l.src)!;
const lineLick = LICKS.find((l) => !!l.src);
const scale = (k: number): ItemState => ({ ...newItem({ itemId: `scales:scale:${k}:RL:major:o2`, spec: { family: 'scales', key: k, hands: 'RL' }, startBpm: 60 } as never), key: k });
const KINDS: Kind[] = [
  { name: 'drill list (pulsed, full click: cold-measured)', item: scale, opts: () => ({ coldOk: true }), keys: [0, 7], passOpts: (first) => ({ coldOk: true, ...(first ? { measure: true } : {}) }) },
  { name: 'key coach (cold + measuring take)', item: scale, opts: (first) => ({ coldOk: true, ...(first ? { measure: true } : {}) }), keys: [2, 9] },
  { name: 'licks: own lick on piano', item: (k) => newItem(lickDrill(ownLick, k, 'piano')), opts: () => ({ channel: 'page-known' }), keys: [0, 7] },
  { name: 'licks: own lick on guitar', item: (k) => newItem(lickDrill(ownLick, k, 'guitar')), opts: () => ({ channel: 'page-known' }), keys: [2, 9] },
  ...(lineLick ? [{ name: 'licks: a technique line on piano (the family item)', item: (k: number) => newItem(lickDrill(lineLick, k, 'piano')), opts: () => ({ channel: 'page-known' as const }), keys: [0, 7] as [number, number] }] : []),
  { name: 'Encore tempo takes (phrase drill)', item: (k) => newItem(phraseDrill(ownLick, k)), opts: () => ({}), keys: [0, 7] },
];

/** One day of clean takes through the one take path, a minute apart. */
function day(items: Record<string, ItemState>, kind: Kind, st0: ItemState, d: number, bpms: number[], pass = false): ItemState {
  let s = st0;
  const o = pass && kind.passOpts ? kind.passOpts : kind.opts;
  bpms.forEach((b, i) => {
    s = applyDrillTake({ ...items, [s.itemId]: s }, s, metrics(b), b, dayAt(d, i), DEFAULT_DRILL_SETTINGS, { targetBpm: TARGET, ...o(i === 0) }).state;
  });
  return s;
}

describe('retention across keys comes from every activity that makes a drill-family take', () => {
  for (const kind of KINDS) {
    it(kind.name, () => {
      const [a, b] = kind.keys;
      const A0 = kind.item(a);
      const B0 = kind.item(b);
      expect(exerciseOf(A0.itemId, a)).toBe(exerciseOf(B0.itemId, b));
      expect(exerciseOf(A0.itemId, a)).not.toBeNull();
      expect(fingeringGroupOf(A0.itemId, a)).toBe(fingeringGroupOf(B0.itemId, b));
      // key A passes by the normal rule over RECORD_MIN days after its target's own (owner 2026-12-09: a measured item
      // needs ≥ RECORD_MIN independent checks, ≥ 20 h apart, 2 clean in a row, ≥ 2/3 clean)
      let A = A0;
      for (const d of PASS_DAYS_A) A = day({}, kind, A, d, [TARGET + 2, TARGET + 2, TARGET + 2], true);
      expect(itemPass(A, 60, TARGET)).toMatchObject({ target: true, by: 'normal' });
      // control: key B's one day without key A's pass does not pass
      const alone = day({}, kind, B0, DAY_B, [TARGET, TARGET, TARGET]);
      expect(itemPass(alone, 60, TARGET).target).toBe(false);
      // with key A's pass among the items: one day at the full target passes by retention
      const B = day({ [A.itemId]: A }, kind, B0, DAY_B, [TARGET, TARGET, TARGET]);
      expect(B.retainFrom).toBeDefined();
      expect(itemPass(B, 60, TARGET)).toMatchObject({ target: true, by: 'retain' });
    });
  }
  it('a level-test take never stamps retention', () => {
    const k = KINDS[0];
    let A = k.item(0);
    for (const d of PASS_DAYS_A) A = day({}, k, A, d, [TARGET + 2, TARGET + 2, TARGET + 2], true);
    expect(itemPass(A, 60, TARGET).target).toBe(true);
    const t = applyDrillTake({ [A.itemId]: A }, k.item(7), metrics(TARGET), TARGET, dayAt(DAY_B), DEFAULT_DRILL_SETTINGS, { targetBpm: TARGET, test: true }).state;
    expect(t.retainFrom).toBeUndefined();
  });
});

describe('one take path: no screen applies a drill take or stamps retention by itself', () => {
  const files: string[] = [];
  const walk = (dir: string) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (/\.(ts|tsx)$/.test(e.name)) files.push(p);
    }
  };
  walk(path.resolve(__dirname, '../src'));
  const own = new Set(['ladder.ts', 'exerciseGroup.ts'].map((f) => path.resolve(__dirname, '../src/engine/drills', f)));
  it('applyTake( and retentionFor( are called only inside the take path', () => {
    const bad = files.filter((f) => !own.has(f) && /\b(applyTake|retentionFor)\(/.test(fs.readFileSync(f, 'utf8'))).map((f) => path.relative(path.resolve(__dirname, '..'), f));
    expect(bad).toEqual([]);
  });
  it('the drill list / coach, the lick trainer and Encore each take through applyDrillTake', () => {
    for (const f of ['ui/Drills.tsx', 'ui/LickTrainer.tsx', 'ui/encore/EncoreRun.tsx']) expect(fs.readFileSync(path.resolve(__dirname, '../src', f), 'utf8')).toMatch(/applyDrillTake\(|applyListTake\(/);
    // applyListTake (2026-12-10, the shared challenge) is applyDrillTake plus the challenge rule: still the one take path
    expect(fs.readFileSync(path.resolve(__dirname, '../src/engine/drills/exerciseGroup.ts'), 'utf8')).toMatch(/export function applyListTake[\s\S]{0,8000}?applyDrillTake\(/);
  });
});
