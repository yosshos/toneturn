// Owner 2026-12-18 (EAR-UNIFY-AUDIT item 3): one Ear area map, the seven areas of the radar. Levels (earLevel),
// the placed tier (earPlacedTier), the skill map / daily plan (areaMap) and the charts (snapshot) read the one table;
// stored progress written under the six-area ids reads through a read-time alias, never rewritten.
import { describe, it, expect } from 'vitest';
import { EAR_AREA_ALIAS, EAR_AREA_DEFS, EAR_AREA_IDS, earAreaOfSkill, earAreaRead, earAreaStoredIds } from '../../src/engine/earAreas';
import { AREA_MAP, EAR_AXIS_SKILLS, legacyAreaId } from '../../src/engine/areaMap';
import { EAR_AREAS as LEVEL_AREAS, newRound, trialRowId, roundRowId, type EarRound, type EarTrial } from '../../src/engine/earLevel';
import { EAR_AXES, earAxisOf } from '../../src/engine/earPlacedTier';
import { EAR_AREAS as SNAP_AREAS, earAreaOfSkill as snapAreaOfSkill } from '../../src/engine/snapshot';
import { EAR_AREA_IDS as TIER_AREAS, EAR_TIER } from '../../src/content/earTier';
import { axisReaders, type AxisRow } from '../../src/storage/axisRows';

describe('one Ear area map', () => {
  it('the area list is stable: seven areas, in the radar order', () => {
    expect([...EAR_AREA_IDS]).toEqual(['pitch', 'harmony', 'rhythm', 'memory', 'reading', 'expression', 'improv']);
    for (const view of [LEVEL_AREAS, EAR_AXES, TIER_AREAS]) expect([...view]).toEqual([...EAR_AREA_IDS]);
    expect(Object.keys(EAR_AXIS_SKILLS)).toEqual([...EAR_AREA_IDS]);
    expect(AREA_MAP.ear.map((a) => a.id)).toEqual([...EAR_AREA_IDS]);
    expect(SNAP_AREAS.map((a) => a.id)).toEqual(EAR_AREA_IDS.map((a) => `ear:${a}`));
  });

  it('every skill sits in exactly one area, and every view agrees on it', () => {
    const seen = new Map<string, string>();
    for (const d of EAR_AREA_DEFS)
      for (const s of d.skills) {
        expect(seen.get(s), `${s} in two areas`).toBeUndefined();
        seen.set(s, d.id);
      }
    for (const [s, a] of seen) {
      expect(earAreaOfSkill(s)).toBe(a);
      expect(earAxisOf(s)).toBe(a);
      expect(snapAreaOfSkill(s)).toBe(`ear:${a}`);
      expect(Object.entries(EAR_AXIS_SKILLS).find(([, ks]) => ks.includes(s))?.[0]).toBe(a);
    }
    // the skills that changed area on 2026-12-18 (from the six-area map)
    expect([earAreaOfSkill('sequences'), earAreaOfSkill('rhythm'), earAreaOfSkill('form')]).toEqual(['memory', 'memory', 'memory']);
    expect([earAreaOfSkill('dictation'), earAreaOfSkill('theory')]).toEqual(['reading', 'reading']);
    expect([earAreaOfSkill('transpose'), earAreaOfSkill('expression')]).toEqual(['expression', 'expression']);
    expect(earAreaOfSkill('rhythm-reading')).toBe('rhythm');
    expect(earAreaOfSkill('absolute')).toBe('pitch');
  });

  it('every placed exercise has an area of the map', () => {
    for (const [k, e] of Object.entries(EAR_TIER)) expect(EAR_AREA_IDS, k).toContain(e.area);
  });
});

describe('stored progress under the six-area ids (read-time alias, never rewritten)', () => {
  it('the alias table: melody → pitch, theory → reading; the daily-plan legacy ids agree', () => {
    expect(EAR_AREA_ALIAS).toEqual({ melody: 'pitch', theory: 'reading' });
    expect(earAreaRead('melody')).toBe('pitch');
    expect(earAreaRead('theory')).toBe('reading');
    expect(earAreaRead('memory')).toBe('memory');
    expect(earAreaRead('nope')).toBeNull();
    expect(earAreaStoredIds('pitch')).toEqual(['pitch', 'melody']);
    expect(legacyAreaId('ear', 'melody')).toEqual(['pitch']);
    expect(legacyAreaId('ear', 'theory')).toEqual(['reading']);
  });

  const old = 'melody' as unknown as EarRound['area'];
  const oldTheory = 'theory' as unknown as EarRound['area'];
  const trial = (id: string, area: EarRound['area'], ex: string, t: number): EarTrial =>
    ({ id, area, t, ex, k: 4, s: 1, v: 1, aided: false, twoChoice: false, inRound: true, ts: 1_700_000_000_000 + Number(id.slice(1)), deviceId: 'd', cold: false }) as unknown as EarTrial;
  const round = (area: EarRound['area'], t: number, at: number): EarRound => ({ ...newRound({ area, t, deviceId: 'd', startedAt: at, localDay: '2026-12-01', retry: false }), status: 'passed', shown: true, closedAt: at + 1 });

  it('old rounds read in the new area, ids unchanged; a record copied into the new row reads once', () => {
    const r1 = round(old, 3, 1000);
    const r2 = round(oldTheory, 5, 2000);
    const rows: Record<string, AxisRow> = {
      [roundRowId(old)]: { kind: 'rounds', rounds: [r1] },
      [roundRowId(oldTheory)]: { kind: 'rounds', rounds: [r2] },
      // the writer re-wrote the pitch row with the aliased record (same id)
      [roundRowId('pitch')]: { kind: 'rounds', rounds: [{ ...r1, area: 'pitch' }] },
    };
    const rd = axisReaders(rows);
    const pitch = rd.rounds('pitch');
    expect(pitch.map((r) => r.id)).toEqual([r1.id]);
    expect(pitch[0].id.startsWith('ear:melody:')).toBe(true);
    expect(rd.rounds('reading').map((r) => [r.id, r.t, r.status])).toEqual([[r2.id, 5, 'passed']]);
    expect(rd.rounds(old)).toEqual([]);
    // the stored rows themselves are untouched
    expect((rows[roundRowId(old)] as { rounds: EarRound[] }).rounds[0].area).toBe('melody');
  });

  it('a trial reads in its exercise\'s area today (a melody trial of a Memory exercise counts in Memory)', () => {
    const memEx = Object.entries(EAR_TIER).find(([, e]) => e.area === 'memory' && e.inRound)![0];
    const pitchEx = Object.entries(EAR_TIER).find(([, e]) => e.area === 'pitch' && e.inRound)![0];
    const rows: Record<string, AxisRow> = {
      [trialRowId(old, 1)]: { kind: 'trials', trials: [trial('x1', old, memEx, EAR_TIER[memEx].t), trial('x2', old, pitchEx, EAR_TIER[pitchEx].t), trial('x3', old, 'gone-topic:1', 2)] },
    };
    const rd = axisReaders(rows);
    expect(rd.trials('memory').map((x) => x.id)).toEqual(['x1']);
    // an exercise no longer placed reads through the area alias
    expect(rd.trials('pitch').map((x) => x.id).sort()).toEqual(['x2', 'x3']);
    expect(rd.trials().length).toBe(3);
  });

  it('per-area store values (placed tier, high-water marks) read the old key when the new one is absent', () => {
    const rows = {
      'ax:ear:store': { kind: 'store', placedTier: { melody: { t: 4, src: 'test', at: '2026-12-01' } }, rankHW: { theory: 3 } },
    } as unknown as Record<string, AxisRow>;
    const rd = axisReaders(rows);
    expect(rd.placedTier('ear', 'pitch')).toBe(4);
    expect(rd.rankHW('ear', 'reading')).toBe(3);
    expect(rd.placedTier('ear', 'memory')).toBeNull();
  });
});
