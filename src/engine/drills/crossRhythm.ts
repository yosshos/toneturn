// Grouping dissonance (docs/AUDIT-KEY-SESSION-FLOW.md #4, owner 2026-11-29): a figure grouped in 2s or 4s set in
// triplets — or a 3-note figure set in eighths / sixteenths — puts two rhythms on top of each other (a cross-rhythm,
// hemiola feel). That is a named advanced exercise, never a default variant at an early tier. This module says how a
// drill's figure is grouped and whether a subdivision crosses it. Pure.

import type { Drill } from './types';

/**
 * The tier from which a grouping conflict may be served, and then only as the named cross-rhythm variant: T7 — where
 * the ladder's own named polyrhythm rungs open (topLadder: advanced-6 3:2 / 4:3, k-keyx-8; advanced-11 at T8), i.e. the
 * RCM Level 9–10 / diploma band where cross-rhythms are taught as their own skill.
 */
export const CROSS_RHYTHM_FROM_TIER = 7;

/** The harmonised ladder's figures (harmLadder HStep): notes per group as played one at a time; chords count as 1. */
const HSTEP_CELL: Record<string, number> = { line: 1, '3b': 2, '3t': 1, ta: 3, tb: 1, '7a': 4, '7b': 1, d2: 1, d3: 1, d24: 1, ti: 1, c4: 4, '9a': 5, '7i': 1, '7ia': 4, ot: 1, sh: 1, q3: 1, q4: 1, w2: 1, rl: 1, '9b': 1 };

const ARP_CELL: Record<string, number> = { 'arp-triad': 3, 'arp-hoh': 3, 'arp-maj7': 4, 'arp-m7': 4, 'arp-dom7': 4, 'arp-hd7': 4, 'arp-dim7': 4, broken: 4, 'broken-alt': 4, 'broken-7': 4 };

/**
 * The figure's natural group length in notes: the harmonised ladder's step (2 for broken thirds, 3 broken triads, 4
 * broken 7ths and 1-2-3-5 cells, 5 for 9th chords), a scales `groups3`/`groups4` variant, else read from the notes —
 * the shortest period (2…6) of the signed interval class (step / skip / leap) along the busiest hand's line, when at
 * least 80 % of it repeats. 1 = a line with no inner grouping (a scale), which no subdivision crosses.
 */
export function figureCell(d: Pick<Drill, 'spec' | 'notes'>): number {
  const sp = d.spec as { family: string; kind: string; variant?: string };
  if ((sp.family === 'k-sharm' || sp.family === 'g-harm') && sp.kind.startsWith('hl-')) {
    const c = HSTEP_CELL[sp.kind.slice(3)];
    if (c !== undefined) return c;
  }
  // the arpeggio families: the chord's tones (genArp), the broken-chord patterns of four (genBroken)
  if (sp.family === 'arpeggios' && ARP_CELL[sp.kind] !== undefined) return ARP_CELL[sp.kind];
  if (sp.variant === 'groups3') return 3;
  if (sp.variant === 'groups4') return 4;
  return inferredCell(d.notes);
}

function inferredCell(notes: Drill['notes']): number {
  const byHand = new Map<string, Drill['notes']>();
  for (const n of notes) byHand.set(n.hand, [...(byHand.get(n.hand) ?? []), n]);
  const line = [...byHand.values()].sort((a, b) => b.length - a.length)[0] ?? [];
  // one note per onset (a chord breaks the line: no melodic grouping to cross)
  const at = new Map<number, number>();
  for (const n of line) at.set(n.beat, (at.get(n.beat) ?? 0) + 1);
  if ([...at.values()].some((x) => x > 1)) return 1;
  const ps = line.slice().sort((a, b) => a.beat - b.beat).map((n) => n.pitch);
  if (ps.length < 8) return 1;
  const tok = ps.slice(1).map((p, i) => {
    const iv = p - ps[i];
    const a = Math.abs(iv);
    return Math.sign(iv) * (a === 0 ? 0 : a <= 2 ? 1 : a <= 4 ? 2 : 3);
  });
  // a line that keeps one motion (a scale up, then down): no inner group, whatever its turning points
  const runs = tok.slice(1).filter((t, i) => t === tok[i]).length / Math.max(1, tok.length - 1);
  if (runs >= 0.8) return 1;
  for (let p = 2; p <= 6; p++) {
    let same = 0;
    for (let i = p; i < tok.length; i++) if (tok[i] === tok[i - p]) same++;
    if (tok.length - p > 0 && same / (tok.length - p) >= 0.8) return p;
  }
  return 1;
}

/** A group of `cell` notes against `per` notes a beat crosses the beat (neither divides the other). */
export const crossesBeat = (cell: number, per: number): boolean => cell > 1 && per > 1 && Math.round(per) === per && cell % per !== 0 && per % cell !== 0;

/** The drill already holds triplet onsets (a mixed line): another note value would scale them off the grid. */
export const hasTripletOnsets = (d: Pick<Drill, 'notes'>): boolean => d.notes.some((n) => {
  const f = (n.beat * 3) % 1;
  return Math.abs(n.beat * 2 - Math.round(n.beat * 2)) > 0.02 && (f < 0.02 || f > 0.98);
});

/** An uneven two-a-beat figure (dotted 8th + 16th, or reversed): an onset off the 8th grid. Stretched into triplets it
 *  would become ½ + ⅙, pairs running across the beat, so it stays out of the triplet stage (coordinator 2026-12-05). */
export const hasUnevenOnsets = (d: Pick<Drill, 'notes'>): boolean => d.notes.some((n) => !n.grace && Math.abs(n.beat * 2 - Math.round(n.beat * 2)) > 0.02);

/** Played at `per` notes a beat, does this drill become a cross-rhythm (its figure, or an accent-every-4 lens, against the beat)? */
export function isCrossRhythm(d: Pick<Drill, 'spec' | 'notes'>, per: number): boolean {
  if ((d.spec as { dynamics?: string }).dynamics === 'accent4' && crossesBeat(4, per)) return true;
  return crossesBeat(figureCell(d), per);
}

/** The named cross-rhythm variant's line (its own brief, shown when it is served at CROSS_RHYTHM_FROM_TIER+). */
export const CROSS_RHYTHM_BRIEF = {
  en: 'Cross-rhythm: the figure keeps its own grouping over a triplet pulse — two rhythms at once. Feel the beat, not the group.',
  he: 'קצב צולב: הדמות שומרת על הקיבוץ שלה מעל דופק של טריולות — שני מקצבים בבת אחת. להרגיש את הפעמה, לא את הקבוצה.',
};
