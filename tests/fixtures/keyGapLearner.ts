// A piano learner for the named next-level gap (owner 2026-12-12, chunk B7a): Technique held at Level 3, every Level 4
// key passed in scales, fingers and hands, and Level 4 arpeggios passed in every required key except G and D major (which passed at Level
// 3). Stored records only (the axis store's technique passes), as the app keeps them; shared by tests/keySets.test.ts
// and e2e/keyGaps.spec.ts.
import '../../src/engine/topics';
import { contentAt, requiredKeys } from '../../src/engine/practice/keyState';
import type { AxisPass } from '../../src/engine/axisRank';
import type { PianoSubId } from '../../src/engine/subAreas';

const T0 = Date.UTC(2026, 10, 1, 9);
const DAY = 86_400_000;

/** One record per required key of the sub-area at the level, on a step (or rung) of that level that offers it. */
function cover(sub: PianoSubId, level: number, skip: (pc: number, minor: boolean) => boolean = () => false, t0 = T0): AxisPass[] {
  const out: AxisPass[] = [];
  requiredKeys(sub, level).forEach((k, i) => {
    if (skip(k.pc, k.minor)) return;
    // a one-mode step first: a record keeps the pitch class only, so a mixed step's minor pass covers the major too
    const offers = contentAt(sub, level).filter((x) => x.forms.includes(k.minor ? 'minor' : 'major') && x.keys.includes(k.pc));
    const s = offers.find((x) => x.forms.length === 1) ?? offers[0];
    out.push({ exerciseId: s.ex ?? s.id, tier: level, key: k.pc, at: t0 + i * 3600_000 });
  });
  return out;
}

const G = 7, D = 2;
const gOrD = (pc: number, minor: boolean) => !minor && (pc === G || pc === D);

/** The learner's technique records. */
export const KEY_GAP_PASSES: AxisPass[] = [
  ...cover('scales', 3),
  ...cover('scales', 4, undefined, T0 + DAY),
  ...cover('arpeggios', 3),
  ...cover('arpeggios', 4, gOrD, T0 + 2 * DAY),
  // owner 2026-12-15 (D1 for Technique too): the Independence sub-areas stand at Level 4 as well
  ...cover('fingers', 3),
  ...cover('fingers', 4, undefined, T0 + DAY),
  ...cover('hands', 3),
  ...cover('hands', 4, undefined, T0 + DAY),
];
export const KEY_GAP_HW = 3;
