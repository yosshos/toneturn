// What a take plays, as a chip says it: the key and the name of its scale or quality ("C phrygian", "B♭ chromatic",
// "A harmonic minor"). The level test's chip read the key and major / minor only, so it said "C major" over C phrygian and
// "B♭ major" over the chromatic scale (reviewer 2, 2026-12-24). The scale the spec names comes first, then the tonality
// classifier (tonality.ts, the same one the key ladder's rows read), then the notes; when nothing says major or minor the
// key stands alone.
import { drillKeyOf, drillMinorOf } from './ladder';
import { keyName, SCALE_T } from './generate';
import { classifyOption } from './tonality';
import type { Drill } from './types';

type T2 = { en: string; he: string };

const MAJOR: T2 = SCALE_T.major;
const MINOR: T2 = { en: 'minor', he: 'מינור' };
const MODE: Record<string, T2> = {
  dorian: SCALE_T.dorian,
  phrygian: SCALE_T.phrygian,
  lydian: SCALE_T.lydian,
  locrian: SCALE_T.locrian,
  mixolydian: { en: 'mixolydian', he: 'מיקסולידי' },
  aeolian: { en: 'aeolian', he: 'אאולי' },
};
const MAJOR_PCS = new Set([0, 2, 4, 5, 7, 9, 11]);

export function playedKey(d: Drill): { key: string; name: T2 | null } {
  const root = drillKeyOf(d);
  const sp = d.spec as { family?: string; kind: string; scale?: string };
  const at = (minor: boolean, name: T2 | null) => ({ key: keyName(root, minor).replace(/m$/, ''), name });
  const said = sp.scale ? (SCALE_T as Record<string, T2 | undefined>)[sp.scale] : undefined;
  if (said) return at(drillMinorOf(d), said);
  if (drillMinorOf(d)) return at(true, MINOR);
  const { cls } = classifyOption(String(sp.family ?? ''), d.spec as unknown as Parameters<typeof classifyOption>[1]);
  if (cls === 'minor') return at(true, MINOR);
  if (cls === 'major') return at(false, MAJOR);
  if (cls.startsWith('mode:')) return at(false, MODE[cls.slice(5)] ?? null);
  const pcs = new Set(d.notes.map((n) => (((n.pitch - root) % 12) + 12) % 12));
  return at(false, pcs.has(4) && [...pcs].every((p) => MAJOR_PCS.has(p)) ? MAJOR : null);
}
