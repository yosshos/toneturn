// SPEC-FINGERING §1.1, §1.2, §9.2.1: the cell a take belongs to, its main item, its sibling base and the two fingering
// signatures. Pure.
//
// The cell (H2 §1.4) is family + level + key with no hand group: RH, LH and HT items of one key share it. The app has no
// level id on a drill, so the cell is the item id with its hands field removed: every other field of the id (kind, key,
// mode, octaves, motion, variant, note value ...) is what makes a level's item distinct, so items that differ only by
// hands share one cell, as the spec requires. The main item is the HT ('RL') id of the cell.

import type { Drill, DrillSpec } from '../drills/types';
import { itemIdOf } from '../drills/generate';
import { profileOf } from '../registry/owner';

const mod12 = (k: number) => ((k % 12) + 12) % 12;

/** The cell key of an item id: the id without its hands field (the 4th field). */
export function cellKeyOfId(itemId: string): string {
  const p = itemId.split(':');
  if (p.length >= 4 && (p[3] === 'R' || p[3] === 'L' || p[3] === 'RL')) p.splice(3, 1);
  return p.join(':');
}

/** The cell key of a drill (§1.1). */
export const fingerCellKey = (d: Pick<Drill, 'itemId'>): string => cellKeyOfId(d.itemId);

/** The cell's main item: its HT item (§1.1). */
export function mainItemOf(spec: DrillSpec): string {
  return itemIdOf({ ...spec, hands: 'RL' });
}

/** §9.2.1 (R19 minor 2): `sibBase` = family:kind:mode:key, mode = scale ?? 'major' plus ':m' when minor, key mod 12. */
export function sibBaseOf(spec: Pick<DrillSpec, 'family' | 'kind' | 'scale' | 'minor' | 'key'>): string {
  return `${spec.family}:${spec.kind}:${spec.scale ?? 'major'}${spec.minor ? ':m' : ''}:${mod12(spec.key)}`;
}

/** v1 scope (§1.5): piano scales, kind 'scale', every mode with expected fingering, not chromatic, not swung. */
export function inFingerScope(d: Drill): boolean {
  const s = d.spec;
  if (s.family !== 'scales' || s.kind !== 'scale') return false;
  if (profileOf(s.instrument).hands !== 2) return false;
  if (s.scale === 'chromatic' || s.swing) return false;
  return d.notes.some((n) => !!n.finger);
}

/** A short stable hash (FNV-1a, base 36). */
export function shortHash(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(36);
}

/**
 * §1.2: the two signatures, from the drill's FULL note list (never a truncated log).
 * - fsSug: the suggested finger string (changes only with the generator code);
 * - fsOwn: the own-fingering mark plus the player's numbers (a change is a new fingering, R3).
 * `fs` = fsOwn when the item is marked own, else fsSug.
 */
export function fingerSigs(d: Pick<Drill, 'notes'>, own: number[] | undefined | null): { fsSug: string; fsOwn: string; fs: string } {
  const fsSug = shortHash(d.notes.map((n) => `${n.hand}${n.finger ?? 0}`).join(''));
  const isOwn = Array.isArray(own);
  const fsOwn = isOwn ? shortHash('own:' + d.notes.map((_, i) => own![i] ?? 0).join('')) : '';
  return { fsSug, fsOwn, fs: isOwn ? fsOwn : fsSug };
}
