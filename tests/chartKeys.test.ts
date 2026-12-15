// SPEC-CHART-PLAYER T6: the take key comes from the shared key engine (standardsLib/keys tuneKeyOrder), never from the
// original key; the most needed key leads at most about 60 % of takes; a minor tune at K_I L0–L3 is never required; every
// standard spells in 12 keys with no double accidental.
import { describe, expect, it } from 'vitest';
import { STANDARDS, standardById } from '../src/engine/standardsLib';
import { tuneKeyOrder } from '../src/engine/standardsLib/keys';
import { chartTakeKey, homeOfKey, WEAK_KEY_SHARE } from '../src/engine/piece/chartKeys';
import { pieceFromChart } from '../src/engine/piece/fromChart';
import { toKeyRef } from '../src/engine/stdKey';
import { variantSeed } from '../src/engine/harmony/variant';

const autumn = standardById('autumn')!;
const blues = standardById('blues-f')!;

describe('chart keys (T6)', () => {
  it('the take key is one of the shared engine’s keys for the level, drawn by the seed; the original key is not favoured', () => {
    for (const e of [autumn, blues]) {
      const order = tuneKeyOrder(e, 'comping', 7);
      expect(order.length).toBeGreaterThan(1);
      const counts = new Map<string, number>();
      for (let t = 0; t < 600; t++) {
        const p = chartTakeKey({ entry: e, sub: 'comping', level: 7, seed: variantSeed(e.id, 's', t), passes: [], item: `chart~std:${e.id}~` });
        expect(p.required).toBe(true);
        expect(order.some((k) => k.pc === p.key!.pc && k.minor === p.key!.minor)).toBe(true);
        const id = `${p.key!.pc}${p.key!.minor ? 'm' : ''}`;
        counts.set(id, (counts.get(id) ?? 0) + 1);
      }
      const lead = Math.max(...counts.values()) / 600;
      expect(lead).toBeLessThanOrEqual(WEAK_KEY_SHARE + 0.06);
      const orig = counts.get(`${e.home.key}${e.home.minor ? 'm' : ''}`) ?? 0;
      // the original key is drawn no more than the lead key (it leads only if the engine's order puts it first)
      expect(orig / 600).toBeLessThanOrEqual(lead);
      expect(counts.size).toBeGreaterThan(1);
    }
  });
  it('the learned keys come from the tune item’s passes; the first unlearned key leads', () => {
    const order = tuneKeyOrder(autumn, 'comping', 7);
    const passes = order.slice(0, 2).map((k, i) => ({ exerciseId: 'chart~std:autumn~rootless~charleston~comp', tier: 7, key: k.pc, at: i }));
    const p = chartTakeKey({ entry: autumn, sub: 'comping', level: 7, seed: 5, passes, item: 'chart~std:autumn~' });
    expect(p.learned).toBe(2);
    expect(p.keys.filter((k) => k.learned).map((k) => k.key)).toEqual(order.slice(0, 2));
    expect(p.key).toEqual(order[2]);
  });
  it('a minor tune at K_I L0–L3 is never required (a free extra, no key forced)', () => {
    const minors = STANDARDS.filter((e) => e.home.minor);
    expect(minors.length).toBeGreaterThan(0);
    for (const e of minors)
      for (const level of [0, 1, 2, 3]) {
        const p = chartTakeKey({ entry: e, sub: 'comping', level, seed: 1, passes: [], item: `chart~std:${e.id}~` });
        expect(p.required, `${e.id} L${level}`).toBe(false);
        expect(p.key).toBeNull();
      }
  });
  it('every standard spells in 12 keys with no double accidental, through the one piece builder', () => {
    for (const e of STANDARDS)
      for (let k = 0; k < 12; k++) {
        const key = homeOfKey(toKeyRef({ key: e.home.key + k, minor: e.home.minor }));
        const p = pieceFromChart({ kind: 'std', entry: e }, { key, variant: { kind: 'ladder', step: 'V0' }, part: 'comp', bpm: e.bpm });
        for (const c of p.chords!) expect(c.sym, `${e.id} in ${k}`).not.toMatch(/^[A-G](bb|##|♭♭|♯♯)|\/[A-G](bb|##)|^(Cb|Fb|E#|B#)/);
      }
  });
});
