// docs/AUDIT-KEY-SESSION-FLOW.md (owner report 2026-11-29, a key session in E major): guards for the five fixes — the
// hands-together stage of the harmonised rungs, the new-key start and the closing review, the reason for more octaves,
// no grouping conflict (cross-rhythm) below T7, and the plain ii–V–I first in the key session's harmony flow.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families, itemTargetBpm, specDrills } from '../src/engine/drills/plan';
import { generate, type FamilyDef, type LevelDef } from '../src/engine/drills/generate';
import { benchNps, comfortKey, keySessionLadder, stageDrill } from '../src/engine/drills/stages';
import { canTrip, crossTrip, rangeWhy } from '../src/engine/drills/keyCoach';
import { coachStart, coachTake } from '../src/engine/drills/coach';
import { CROSS_RHYTHM_FROM_TIER, crossesBeat, figureCell, isCrossRhythm } from '../src/engine/drills/crossRhythm';
import { cadPrereqMet, cadPrereqOf, keyLadderPicks, openKeyRungs } from '../src/engine/drills/keyIndex';
import { exprCandidates, exprOpen, materialOf, withExpr } from '../src/engine/drills/expr';
import type { Drill, DrillSpec, ItemState } from '../src/engine/drills/types';

const FAMS = families('piano');
const T0 = Date.parse('2026-11-29T10:00:00');
const ladder = (root: number, tier: number, group: 'major' | 'minor' = 'major', items: Record<string, ItemState> = {}, now = T0) =>
  keySessionLadder(FAMS, root, group, tier, items, { instrument: 'piano', now, jazz: true, tracks: { tracks: ['jazz' as const], electives: [] } }) as FamilyDef;
const gen = (s: Partial<DrillSpec>): Drill => generate({ key: 0, tempo: 60, ...s } as DrillSpec);

describe('#1 the harmonised rungs: each hand, then hands together', () => {
  it('3rds, triads and 7ths have B-HT (both hands, two octaves) after B-4 and before the double notes / blocks', () => {
    const fam = ladder(4, 5);
    for (const rung of ['k-sharm-3', 'k-sharm-7', 'k-sharm-11']) {
      const codes = fam.levels.filter((l) => l.stage?.rung === rung && !l.stage.closing).map((l) => l.stage!.code);
      expect(codes).toEqual(['B-1', 'B-2', 'B-3', 'B-4', 'B-HT', 'B-5', 'B-6']);
      const ht = fam.levels.find((l) => l.stage?.rung === rung && l.stage.code === 'B-HT')!;
      const d = stageDrill(ht, 0);
      expect(d.spec.hands).toBe('RL');
      expect(d.goal.hands).toBe(true);
      const r = d.notes.filter((n) => n.hand === 'R').map((n) => [n.beat, n.pitch]);
      const l = d.notes.filter((n) => n.hand === 'L').map((n) => [n.beat, n.pitch + 24]);
      // the left hand plays the right hand's line two octaves down, note for note
      expect(l).toEqual(r);
    }
  });
});

describe('#2 the scale: the sixteenths form is its own kind; the closing review at a tempo played', () => {
  const st = (d: Drill, bpm: number, last: string): ItemState => ({ itemId: d.itemId, family: 'scales', key: 0, hands: 'RL', cleanBpm: bpm, goalBpm: bpm, streak: 3, fails: 0, takes: 10, last, history: [{ at: last, bpm }], stages: ['A-1', 'A-2', 'A-3', 'A-4', 'A-5', 'A-6', 'A-7', 'A-8'] }) as unknown as ItemState;
  // yesterday in C: two octaves in eighths up to ♩160 (5.33 nps), then four octaves in sixteenths at ♩112 (7.47 nps), last
  const o2 = gen({ family: 'scales', kind: 'scale', hands: 'RL', octaves: 2 } as Partial<DrillSpec>);
  const o4 = gen({ family: 'scales', kind: 'scale', hands: 'RL', octaves: 4, perBeat: 4 } as Partial<DrillSpec>);
  const items = { [o2.itemId]: st(o2, 160, '2026-11-28T10:00:00Z'), [o4.itemId]: st(o4, 112, '2026-11-28T10:20:00Z') };
  it('E major (a new key) starts from the eighths form (0.9 × 5.33 nps), not from the sixteenths (0.9 × 7.47)', () => {
    for (const tier of [5, 6]) {
      const fam = ladder(4, tier, 'major', items);
      const c = coachStart(fam, items, 'fifths-up', T0, { noProbe: true });
      const t = coachTake(fam, c, items, 'fifths-up', () => true);
      expect(t.stageInfo!.rung).toBe('scale');
      expect(t.nps ?? 0).toBeLessThanOrEqual(0.9 * (160 * 2) / 60 + 1e-6);
      expect(t.nps ?? 0).toBeGreaterThan(benchNps(0));
    }
    expect(comfortKey(o4)).not.toBe(comfortKey(o2));
  });
});

describe('#3 more octaves: the coach says why', () => {
  it('one octave → two (same exercise) gives a reason; another exercise or the same range gives none', () => {
    const a = gen({ family: 'scales', kind: 'scale', hands: 'RL', octaves: 1 } as Partial<DrillSpec>);
    const b = gen({ family: 'scales', kind: 'scale', hands: 'RL', octaves: 2 } as Partial<DrillSpec>);
    expect(rangeWhy(a, b, true)?.en).toBe('One octave is steady, so two now.');
    expect(rangeWhy(a, b, true)?.he).toContain('אוקטבה אחת');
    expect(rangeWhy(b, b, true)).toBeNull();
    expect(rangeWhy(a, b, false)).toBeNull();
  });
});

describe('#4 no cross-rhythm (grouping dissonance) below T7', () => {
  it('figure groups: scale 1, broken 3rds 2, broken triads 3, broken 7ths 4, 1-2-3-5 cells 4, triad arpeggio 3', () => {
    expect(figureCell(gen({ family: 'scales', kind: 'scale', hands: 'R', octaves: 2 } as Partial<DrillSpec>))).toBe(1);
    expect(figureCell(gen({ family: 'k-sharm', kind: 'hl-3b', hands: 'R', option: 0 } as Partial<DrillSpec>))).toBe(2);
    expect(figureCell(gen({ family: 'k-sharm', kind: 'hl-ta', hands: 'R', option: 0 } as Partial<DrillSpec>))).toBe(3);
    expect(figureCell(gen({ family: 'k-sharm', kind: 'hl-7a', hands: 'R', option: 0 } as Partial<DrillSpec>))).toBe(4);
    expect(figureCell(gen({ family: 'k-sharm', kind: 'hl-c4', hands: 'R', option: 0 } as Partial<DrillSpec>))).toBe(4);
    const arp = FAMS.find((f) => f.id === 'arpeggios')!.levels[0];
    expect(figureCell(specDrills(arp, 0, 'fifths-up')[0])).toBe(3);
    expect(crossesBeat(2, 3)).toBe(true);
    expect(crossesBeat(4, 3)).toBe(true);
    expect(crossesBeat(3, 2)).toBe(true);
    expect(crossesBeat(4, 2)).toBe(false);
    expect(crossesBeat(1, 3)).toBe(false);
  });

  it(`no key-session stage below T${CROSS_RHYTHM_FROM_TIER} serves a grouping conflict in triplets (12 keys, major and minor)`, () => {
    let checked = 0;
    for (let tier = 0; tier < CROSS_RHYTHM_FROM_TIER; tier++)
      for (let root = 0; root < 12; root += tier % 2 ? 1 : 2)
        for (const g of ['major', 'minor'] as const) {
          const fam = ladder(root, tier, g);
          for (const l of fam.levels)
            for (let k = 0; k < l.specs.length; k++) {
              const d = stageDrill(l, k);
              if (canTrip(d, l.stage!)) {
                checked++;
                expect(isCrossRhythm(d, 3), `${l.id} #${k} T${tier}`).toBe(false);
              }
            }
        }
    expect(checked).toBeGreaterThan(0);
  });

  it(`from T${CROSS_RHYTHM_FROM_TIER} broken 3rds may go into triplets, only as the named cross-rhythm variant`, () => {
    const fam = ladder(4, CROSS_RHYTHM_FROM_TIER);
    const b6 = fam.levels.find((l) => l.stage?.rung === 'k-sharm-3' && l.stage.code === 'B-6')!;
    expect(crossTrip(stageDrill(b6, 0), b6.stage!)).toBe(true);
    const low = ladder(4, CROSS_RHYTHM_FROM_TIER - 1).levels.find((l) => l.stage?.rung === 'k-sharm-3' && l.stage.code === 'B-6')!;
    expect(canTrip(stageDrill(low, 0), low.stage!)).toBe(false);
    // the scale has no inner group: its triplet alternation stays at every tier
    const a6 = ladder(4, 0).levels.find((l) => l.stage?.code === 'A-6' && !l.stage.closing)!;
    expect(canTrip(stageDrill(a6, 0), a6.stage!)).toBe(true);
  });

  it('the accent-every-4 cross-accent is never laid over a 3-note figure below L7 (the audit, owner 2026-12-14); kr-sub keeps its figure inside the beat', () => {
    const arp = FAMS.find((f) => f.id === 'arpeggios')!.levels[0];
    const d = specDrills(arp, 0, 'fifths-up')[0];
    expect(exprOpen({ axis: 'accent', value: 'every-4' }, materialOf(d))).toBe(7);
    for (let w = 0; w < 7; w++) expect(exprCandidates(d, { W: () => w }).some((v) => v.axis === 'accent' && (v.value === 'every-4' || v.value === 'every-3'))).toBe(false);
    const sc = gen({ family: 'scales', kind: 'scale', hands: 'R', octaves: 2 } as Partial<DrillSpec>);
    expect(withExpr(sc, [{ axis: 'accent', value: 'every-4' }], materialOf(sc))).not.toBeNull();
    for (const [op, per] of [[0, 2], [1, 3], [2, 4]]) {
      const kr = gen({ family: 'k-rhythm', kind: 'kr-sub', hands: 'RL', option: op } as Partial<DrillSpec>);
      const rh = { ...kr, notes: kr.notes.filter((n) => n.hand === 'R' && n.beat < 16) };
      expect(crossesBeat(figureCell(rh), per), `kr-sub option ${op}`).toBe(false);
    }
  });
});

describe('#5 the key session’s first harmony is the plain ii–V–I', () => {
  const cadIds = (fam: FamilyDef) => fam.levels.map((l) => l.id).filter((id) => /k-cadlib|cadences-/.test(id));
  it('fresh, any key, T2–T8 (jazz): the only cadence rung the session can serve is ii–V–I in root-position triads', () => {
    for (let tier = 2; tier <= 8; tier++)
      for (const root of [0, 4, 7, 10]) {
        const picks = keyLadderPicks(FAMS, root, 'major', tier, {}, { rungs: 99, now: T0, jazz: true, tracks: { tracks: ['jazz' as const], electives: [] } })!;
        const cad = picks.chosenR.filter((x) => x.rung.fam === 'k-cadlib' || x.rung.fam === 'cadences').map((x) => x.rung.id);
        for (const id of cad) expect(['k-cadlib-27', 'cadences-1'], `T${tier} root ${root}: ${id}`).toContain(id);
        for (const d of [0, 1, 2]) expect(cadIds(ladder(root, tier, 'major', {}, T0 + d * 86_400_000)).every((id) => /k-cadlib-27$|cadences-1$/.test(id))).toBe(true);
      }
  });

  it('the flow: triads → 7ths → inversions → voicings, each waiting for the one before (this key, or two other keys)', () => {
    const r = (id: string) => openKeyRungs(FAMS, 4, 'major', 8, { jazz: true }).built.find((b) => b.rung.id === id)!.rung;
    expect(cadPrereqOf('piano', r('k-cadlib-27'), 'major')).toBeNull();
    expect(cadPrereqOf('piano', r('k-cadlib-28'), 'major')![0].id).toBe('k-cadlib-27');
    expect(cadPrereqOf('piano', r('k-cadlib-29'), 'major')![0].id).toBe('k-cadlib-28');
    for (const id of ['k-cadlib-1', 'k-cadlib-6', 'k-cadlib-23', 'k-cadlib-26']) expect(cadPrereqOf('piano', r(id), 'major')![0].id).toBe('k-cadlib-29');

    const lvl = (id: string): LevelDef => FAMS.find((f) => f.id === 'k-cadlib')!.levels.find((l) => l.id === id)!;
    const closedIn = (id: string, root: number, re: RegExp): Record<string, ItemState> => {
      const l = lvl(id);
      const out: Record<string, ItemState> = {};
      l.specs.forEach((sp, k) => {
        if (!re.test(String(sp.kind))) return;
        for (const d of specDrills({ ...l, keys: [root] }, k, 'fifths-up')) {
          const bpm = Math.ceil(itemTargetBpm(d));
          out[d.itemId] = { itemId: d.itemId, family: d.spec.family, key: root, hands: d.spec.hands, cleanBpm: bpm, goalBpm: bpm, streak: 3, fails: 0, ewma: { cv: 0, sd: 0, vsd: 0, hands: 0, acc: 1 }, takes: 3, last: '2026-11-02T10:00:00Z', history: [], passLog: ['2026-11-01T10:00:00Z', '2026-11-01T11:00:00Z', '2026-11-02T10:00:00Z'].map((at) => ({ at, bpm })) } as unknown as ItemState;
        }
      });
      return out;
    };
    const p28 = cadPrereqOf('piano', { fam: 'k-cadlib', id: 'k-cadlib-28' }, 'major')!;
    const tri = (root: number) => closedIn('k-cadlib-27', root, /set:iivi-triads~/);
    expect(cadPrereqMet(FAMS, 4, p28, {})).toBe(false);
    expect(cadPrereqMet(FAMS, 4, p28, tri(4))).toBe(true);
    // a real placement: measured clean at target in two other keys counts; one key, or the tier alone, does not
    expect(cadPrereqMet(FAMS, 4, p28, tri(0))).toBe(false);
    expect(cadPrereqMet(FAMS, 4, p28, { ...tri(0), ...tri(7) })).toBe(true);
    const picked = (items: Record<string, ItemState>) => keyLadderPicks(FAMS, 4, 'major', 6, items, { rungs: 99, now: T0, jazz: true })!.chosenR.map((x) => x.rung.id);
    expect(picked({})).not.toContain('k-cadlib-28');
    for (const id of picked(tri(4))) expect(['k-cadlib-29', 'k-cadlib-1', 'k-cadlib-6', 'k-cadlib-23']).not.toContain(id);
  });
});
