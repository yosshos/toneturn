// The rows of the organ and the double bass are read (AUDIT-UNIFY-FINAL W6 fault, 2026-12-24): nothing asked modes[1…], so a value
// written on them changed nothing. Today's values are the piano's and the electric bass's (no take changes); here the two rows get
// answers of their own, and the readers give them: by the family (the organ's comping, the double bass's track), by the tuning a line
// is played on, and by the learner's setting.
import { beforeAll, describe, expect, it, vi } from 'vitest';

vi.mock('../src/engine/registry/index', async (orig) => {
  const reg = await orig<typeof import('../src/engine/registry/index')>();
  const D = reg.INSTRUMENT_DEFS;
  const upright = { ...D.upright, profile: { ...D.upright.profile, neck: { ...D.upright.profile.neck, scaleFret: 7 }, counts: { ...D.upright.profile.counts, line: 'instrument/upright-tech' } } };
  const organ = { ...D.organ, profile: { ...D.organ.profile, touch: false } };
  return { ...reg, INSTRUMENT_DEFS: { ...D, upright, organ } };
});
const load = async () => {
  vi.resetModules(); // the setup file has already read the real registry
  await import('../src/engine/topics');
  const [owner, rot, fret, reg] = await Promise.all([import('../src/engine/registry/owner'), import('../src/engine/rotationNeck'), import('../src/engine/fretboard'), import('../src/engine/registry')]);
  return { ...owner, ...rot, ...fret, ...reg };
};
let e: Awaited<ReturnType<typeof load>>;
beforeAll(async () => { e = await load(); }, 60_000);

describe('the organ and the double bass are rows that are read', () => {
  it('today: the piano and the electric bass answer for them', async () => {
    const { INSTRUMENT_DEFS: D } = await vi.importActual<typeof import('../src/engine/registry/index')>('../src/engine/registry/index');
    expect(D.organ.profile).toEqual(D.piano.profile);
    expect(D.upright.profile).toEqual(D.bass.profile);
  });
  it('by the family of a drill, and by the tuning of a line', () => {
    const line = (family: string, tuning?: string) => e.specProfile({ family, instrument: 'bass', ...(tuning ? { tuning } : {}) } as never).counts.line;
    expect([line('b-up-arco'), line('b-walk'), line('b-walk', 'upright')]).toEqual(['instrument/upright-tech', 'instrument/bass-tech', 'instrument/upright-tech']);
    expect(['k-organ', 'scales'].map((family) => e.specProfile({ family } as never).touch)).toEqual([false, true]);
  });
  it('by the neck: a rotation on the double bass stops where its row says', () => {
    expect(['upright', 'bass', 'standard'].map((id) => e.maxFretOf(e.tuningById(id)))).toEqual([7, 12, 15]);
  });
  it("by the learner's setting: the mode of the course", () => {
    expect([undefined, 'bass', 'upright', 'bass-fretless'].map((bassTuning) => e.modeOf('bass', { bassTuning }).id)).toEqual(['electric', 'electric', 'upright', 'electric']);
    expect(e.COURSE_IDS.map((c) => e.modeOf(c).id)).toEqual(e.COURSE_IDS.map((c) => e.COURSE_DEFS[c].modes[0].id));
    expect(e.courseProfile('bass', { bassTuning: 'upright' })!.neck!.scaleFret).toBe(7);
    expect(e.courseProfile('bass')!.neck!.scaleFret).toBe(12);
  });
});
