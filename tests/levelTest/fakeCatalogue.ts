// A small fake registry for the content-proof sweeps (SPEC-LEVEL-TEST-ADAPTIVE §9 test 10): two areas, a few units with
// two anchor families each over L0–L8, a passive unit and a dependent unit. Pure data; every engine rule must work on it
// with no code change.

import type { AnchorDef, PassiveFrom, StepEdge, TestUnit, UnitStep } from '../../src/engine/levelTest/types';

const LV = [0, 1, 2, 3, 4, 5, 6, 7, 8];

export function fakeUnit(key: string, area: string, order: number, o: { levels?: number[]; families?: string[]; passiveFrom?: PassiveFrom; anchors?: AnchorDef[]; extra?: UnitStep[]; track?: string | null } = {}): TestUnit {
  const fams = o.families ?? [`${key}-a`, `${key}-b`];
  const levels = o.levels ?? LV;
  const steps: UnitStep[] = [...levels.flatMap((L) => fams.map((f, i) => ({ id: `${f}-${L}`, level: L, family: f, load: i }))), ...(o.extra ?? [])];
  const lv = [...new Set(steps.map((s) => s.level))].sort((a, b) => a - b);
  return {
    key,
    sub: key,
    area,
    track: o.track ?? null,
    order,
    name: { en: key, he: key },
    levels: lv,
    steps,
    anchors: o.anchors ?? fams.map((f, i) => ({ id: `a${i + 1}`, families: [f] })),
    ...(o.passiveFrom ? { passiveFrom: o.passiveFrom } : {}),
    probe: true,
    micBlind: false,
    gates: true,
    repertoire: false,
  };
}

/** The shared fake: tech (scales, arps), harm (chords) → comp (comping, needs chords), time (pulse: passive). */
export function fakeCatalogue(): { units: TestUnit[]; edges: StepEdge[] } {
  const units = [
    fakeUnit('scales', 'tech', 0),
    fakeUnit('arps', 'tech', 1),
    fakeUnit('fingers', 'tech', 2),
    fakeUnit('pulse', 'time', 3, { passiveFrom: { measure: 'timing', gate: 'note-clean', dedicated: [] } }),
    fakeUnit('comping', 'comp', 4),
    fakeUnit('chords', 'harm', 5),
  ];
  // comping at L needs chords at L (a hard edge per level): Comping is capped by Chords and ordered after it
  const edges: StepEdge[] = LV.flatMap((L) => [{ to: `comping-a-${L}`, from: [`chords-a-${L}`] }, { to: `comping-b-${L}`, from: [`chords-b-${L}`] }]);
  return { units, edges };
}
