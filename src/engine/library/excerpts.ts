// Library excerpts as Sight-reading supply (docs/SPEC-REPERTOIRE-READING.md §3.1 source 2, §3.2, §4.3; P5): 4–16-bar
// windows of library pieces the learner has never opened, chosen by reading tier — a large, real, never-ending supply
// on piano and guitar (fixes W9's piano / guitar part).
//
//   • `windowsOf(libId)`: the piece's windows from the generated table (content/library/readWindows.ts, written by
//     tests/readWindows.test.ts with READ_WINDOWS_WRITE=1): per reading tier the first window (shortest length, from the
//     start) whose §3.3 tier is that tier — `from`, `to` (piece bar indexes, inclusive), `tier`.
//   • `pickExcerpt(o)`: the day's window — the learner's tier, or one above on every third day (§4.3, 2:1), of a library
//     piece on this instrument the learner never opened, never an excerpt already played; null when none.
//   • `excerptDrill(piece, pick, inst)`: the window as a reading item of the instrument's reading family (kind `lib`, so
//     its first take is a fresh page-sight attempt of the secondary pool, measure/readingPool.ts), at the tier's
//     reference reading speed (never above the piece's own tempo). The take engine gives it the count-in and click.
// Pure (the score is loaded by the caller: content/classicalLibrary.ts loadLibraryPiece).

import { READ_WINDOWS } from '../../content/library/readWindows';
import type { LibraryItem } from './schema';
import type { Drill, FamilyId } from '../drills/types';
import type { Piece } from '../piece/score';
import { chunkDrill, barLabel } from '../piece/toDrill';
import { LIB_KIND } from '../measure/readingPool';
import { npsRef, readingNpb, type ReadInstrument } from '../measure/readingTier';
import { instField, profileOf } from '../registry/owner';
import { type PieceInstrumentId } from '../registry';

export interface ExcerptWindow {
  from: number;
  to: number;
  tier: number;
}

/** The table's text per piece: windows separated by spaces, each `<from>.<to>.<tier>`. */
export const encodeWindows = (ws: readonly ExcerptWindow[]): string => ws.map((w) => `${w.from}.${w.to}.${w.tier}`).join(' ');
export function decodeWindows(s: string | undefined): ExcerptWindow[] {
  if (!s) return [];
  return s.split(' ').map((x) => {
    const [from, to, tier] = x.split('.').map(Number);
    return { from, to, tier };
  });
}

export const windowsOf = (libId: string): ExcerptWindow[] => decodeWindows(READ_WINDOWS[libId]);

/** The reading family of a piece instrument (the excerpt's item family). */
const excerptFamily = (inst: PieceInstrumentId): FamilyId => profileOf(inst).families.reading as FamilyId;

/** The excerpt's item id: `<family>:lib:0:<hands>:<libId>:<from>-<to>` (patternIdOf drops the `0`). */
export const excerptItemId = (inst: 'piano' | 'guitar', libId: string, w: Pick<ExcerptWindow, 'from' | 'to'>, hands: string): string => `${excerptFamily(inst)}:${LIB_KIND}:0:${hands}:${libId}:${w.from}-${w.to}`;
/** Any excerpt item of this piece (whatever its hands part): played already. */
const excerptPrefix = (inst: 'piano' | 'guitar') => `${excerptFamily(inst)}:${LIB_KIND}:0:`;

export interface ExcerptPick {
  item: LibraryItem;
  w: ExcerptWindow;
}

const dayIndex = (day: string): number => Math.floor(Date.parse(`${day}T12:00:00Z`) / 86_400_000) || 0;
const hash = (s: string): number => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
};

/**
 * §4.3 the day's library excerpt: tier `tier` (one above on every third day), a piece on `inst` never opened (`opened`:
 * the library ids of the learner's stored pieces), its windows never played (`played`: the learner's item ids). The
 * nearest tier below stands in when none is left at the tier, else the nearest above (a beginner: the library's easiest
 * pages start at tier 1). Null = none.
 */
export function pickExcerpt(o: { inst: 'piano' | 'guitar'; tier: number; library: readonly LibraryItem[]; opened: ReadonlySet<string>; played: ReadonlySet<string>; day: string }): ExcerptPick | null {
  const di = dayIndex(o.day);
  const want = Math.max(0, Math.min(8, o.tier + (di % 3 === 2 ? 1 : 0)));
  const playedLib = new Set([...o.played].filter((id) => id.startsWith(excerptPrefix(o.inst))).map((id) => id.split(':')[4]));
  const pool = o.library.filter((it) => it.instrument === o.inst && it.notes.kind === 'score' && !o.opened.has(it.id) && !playedLib.has(it.id));
  // the tier, then the nearest below; a beginner below the library's easiest windows gets the easiest above
  const order = [...Array.from({ length: want + 1 }, (_, i) => want - i), ...Array.from({ length: 8 - want }, (_, i) => want + 1 + i)];
  for (const t of order) {
    const hits: ExcerptPick[] = [];
    for (const item of pool) for (const w of windowsOf(item.id)) if (w.tier === t) hits.push({ item, w });
    if (hits.length) return hits.sort((a, b) => hash(`${o.day}|${a.item.id}`) - hash(`${o.day}|${b.item.id}`) || a.w.from - b.w.from)[0];
  }
  return null;
}

/** The window as a reading item at the tier's reference speed (whole ♩, 40 … the piece's tempo). */
export function excerptDrill(p: Piece, pick: ExcerptPick, inst: 'piano' | 'guitar', prepare: (d: Drill) => Drill = (d) => d): Drill {
  const target = pick.item.tempo ?? p.tempo ?? 100;
  const base = prepare(chunkDrill(p, pick.item.id, pick.w.from, pick.w.to, target));
  const ri: ReadInstrument = inst;
  const npb = readingNpb(base, ri);
  const bpm = Math.round(Math.max(40, Math.min(target, npb > 0 ? (npsRef(pick.w.tier, ri) * 60) / npb : target)));
  const hands = base.spec.hands;
  const itemId = excerptItemId(inst, pick.item.id, pick.w, hands);
  const bars = barLabel(p, pick.w.from, pick.w.to);
  // a number range in a right-to-left line reads backwards ("8–5") unless isolated left-to-right
  const barsHe = barLabel(p, pick.w.from, pick.w.to, 'he').replace(/(\d+\s*–\s*\d+)/g, '⁦$1⁩');
  return {
    ...base,
    spec: { ...base.spec, family: excerptFamily(inst), kind: LIB_KIND, key: 0, ...instField(inst) },
    itemId,
    title: { en: `${pick.item.composer.en.split(' ').pop()} · ${bars}`, he: `${pick.item.composer.he.split(' ').pop()} · ${barsHe}` },
    startBpm: bpm,
    // a reading take is judged on notes and continuity at the reader's own tempo: the written marks are not graded here
    goal: { ...base.goal, marks: false, pedal: undefined },
  };
}
