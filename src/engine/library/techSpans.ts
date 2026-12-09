// SPEC-REPERTOIRE-READING §2.9 (a): a library piece's technique passages without loading its score — the detector's
// generated table (content/library/techSpans.ts) with the record's hand-checked spans (LibraryMeta.techSpans) over it:
// a checked span replaces the detected spans of its tag that overlap it, and takes their speed, key and tier (a checked
// span with no detected one under it gets the piece's tonic and its label's level, nps 0). Pure.

import { TECH_SPANS } from '../../content/library/techSpans';
import { PIECE_FACTS } from '../../content/library/pieceFacts';
import { FIGURE_TAGS, type Figure, type FigureTag } from '../piece/passageFigures';
import { TAG_FAMILY, type LibraryMeta } from './schema';
import type { FamilyId } from '../drills/types';

const GUITAR: Partial<Record<FigureTag, FamilyId>> = { scales: 'g-scales' as FamilyId, arpeggios: 'g-arps' as FamilyId, 'broken-chords': 'g-arps' as FamilyId };

/** One stored figure: [tag, hand, from, to, tier, local tonic, minor (1), notes a second]. */
export type TechSpanRow = [tag: FigureTag, hand: 'R' | 'L' | 'RL', from: number, to: number, tier: number, key: number, minor: 0 | 1, nps: number];

/** The table's compact text (content/library/techSpans.ts): figures separated by spaces, each
 *  `<tag code><hand R|L|B>.<from>.<to>.<tier>.<tonic>.<minor 0|1>.<nps × 100>`; the tag code is its index in FIGURE_TAGS
 *  in base 36 (one character). */
const HAND_CODE: Record<TechSpanRow[1], string> = { R: 'R', L: 'L', RL: 'B' };
export function encodeRow(r: TechSpanRow): string {
  const [tag, hand, from, to, tier, key, minor, nps] = r;
  return `${FIGURE_TAGS.indexOf(tag).toString(36)}${HAND_CODE[hand]}.${from}.${to}.${tier}.${key}.${minor}.${Math.round(nps * 100)}`;
}
export function decodeRows(s: string | undefined): TechSpanRow[] {
  if (!s) return [];
  return s.split(' ').map((x): TechSpanRow => {
    const [head, from, to, tier, key, minor, nps] = x.split('.');
    const tag = FIGURE_TAGS[parseInt(head[0], 36)];
    const hand = head[1] === 'B' ? 'RL' : (head[1] as 'R' | 'L');
    return [tag, hand, Number(from), Number(to), Number(tier), Number(key), minor === '1' ? 1 : 0, Number(nps) / 100];
  });
}

/** A stored row as a figure (the family by the record's instrument). */
export function figureOfRow(r: TechSpanRow, instrument: 'piano' | 'guitar' = 'piano'): Figure | null {
  const [tag, hand, from, to, tier, key, minor, nps] = r;
  const family = instrument === 'guitar' ? GUITAR[tag] : TAG_FAMILY[tag];
  if (!family) return null;
  return { tag, hand, from, to, tier, key, minor: minor === 1, nps, family, conf: 1 };
}

/** The library piece's figures: hand-checked spans over the detector's (see the file head). */
export function figuresOfLibrary(m: Pick<LibraryMeta, 'id' | 'instrument' | 'level' | 'techSpans'>): Figure[] {
  const det = decodeRows(TECH_SPANS[m.id]).map((r) => figureOfRow(r, m.instrument)).filter((f): f is Figure => !!f);
  const checked = (m.techSpans ?? []).filter((s) => (FIGURE_TAGS as readonly string[]).includes(s.tag));
  if (!checked.length) return det;
  const overlaps = (a: { from: number; to: number }, b: { from: number; to: number }) => a.from <= b.to && b.from <= a.to;
  const out = det.filter((f) => !checked.some((s) => s.tag === f.tag && overlaps(s, f)));
  for (const s of checked) {
    const tag = s.tag as FigureTag;
    const under = det.filter((f) => f.tag === tag && overlaps(s, f));
    const family = m.instrument === 'guitar' ? GUITAR[tag] : TAG_FAMILY[tag];
    if (!family) continue;
    const best = under.sort((a, b) => b.tier - a.tier)[0];
    const tonic = PIECE_FACTS[m.id]?.t ?? 0;
    out.push({ tag, hand: s.hand, from: s.from, to: s.to, family, tier: best?.tier ?? Math.max(0, Math.min(8, Math.round(m.level))), key: best?.key ?? tonic, minor: best?.minor ?? false, nps: best?.nps ?? 0, conf: 1 });
  }
  return out.sort((a, b) => a.from - b.from || a.to - b.to || (a.tag < b.tag ? -1 : 1));
}
