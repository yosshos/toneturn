// Études as transfer (RESEARCH-CLASSICAL-PIECES §6, owner 2026-12-01): a real étude is an item of the technique family
// it trains (schema.ts TAG_FAMILY). A clean full run of the étude at its target tempo is evidence that the family's
// skill carries over to music the learner did not drill in twelve keys — a transfer form of that family. It is shown with
// the family in Drills → Technique and handed to the progress model as a record; by itself it never adds rank (rank is
// the tier's own exercises, SPEC-SKILL-MAP D3). Pure.
//
// Passages per family (SPEC-REPERTOIRE-READING §2.9 b, P4): the same transfer, extended from études-per-piece to the
// technique passages of every piece (one path, not a second one). A clean passage inside a clean run (or section run)
// that played the figure's span gives one transfer record of the figure's family at the tier its played speed reaches:
//   • rate figures (scales, arpeggios, broken chords, Alberti, repeated notes, trills, five-finger): the highest tier t
//     whose drill target `rungTargetNps(t, inst, factor)` ≤ the played notes a second (the figure's nps × u);
//   • shape figures (octaves, double notes, leaps, crossing, voicing, independence …): the figure's window tier at the
//     target, less the piece model's drop at u (no credit below the model's floor);
//   • the record: `xfer:<family>:<tier>`, the figure's local key, `transfer: true`, `src: 'piece'`, and the figure's hand
//     (owner 2026-12-12 per-hand tracking: a left-hand Alberti passage is a left-hand pass, a passage in both hands is
//     'RL'). ONE cell per family per tier and hand (ten Alberti sonatinas are one Solo piano exercise per tier); keys stay
//     apart for the keys union;
//   • the caps live in the one rank (axisRank.ts tierTest): a transfer cell counts XFER_WEIGHT (0.5) of a drill pass in
//     the breadth rule, never stands alone at a tier (`atT` needs a drill or a second family), and a tier needs at least
//     one drill pass — a transfer cell alone never makes a rank.

import type { FamilyId } from '../drills/types';
import type { LibraryItem } from './schema';
import { XFER_WEIGHT, type AxisPass } from '../axisRank';
import { RATE_TAGS, rateTier, type Figure } from '../piece/passageFigures';
import { ARPEGGIO_FACTOR, type TierInst } from '../drills/tierBounds';
import { fullRunsOf, type PlanState } from '../piece/coach';

export interface EtudeTransfer {
  family: FamilyId;
  etude: string;
  /** Days with a clean full run at the target tempo (the coach's full runs). */
  days: string[];
  /** The étude is learned (two clean full runs on different days). */
  learned: boolean;
}

export interface StoredLike {
  libId?: string;
  plan: Pick<PlanState, 'log' | 'target' | 'done'>;
}

/** The transfer records of the learner's études, by family. */
export function etudeTransfers(stored: StoredLike[], library: LibraryItem[]): EtudeTransfer[] {
  const out: EtudeTransfer[] = [];
  for (const sp of stored) {
    const it = sp.libId ? library.find((x) => x.id === sp.libId) : undefined;
    const days = fullRunsOf(sp.plan);
    if (!it || it.type !== 'etude' || !it.etudeFamily || !days.length) continue;
    out.push({ family: it.etudeFamily, etude: it.id, days, learned: sp.plan.done });
  }
  return out;
}

/** One family's transfer: the études with a clean run at tempo (a family counts as transferred with one). */
export const transferOf = (xs: EtudeTransfer[], family: string): EtudeTransfer[] => xs.filter((x) => x.family === family);

// ---------------------------------------------------------------- passages per family (§2.9 b)

export const XFER_PREFIX = 'xfer:';
/** §2.9 (b): a transfer record counts this much of a drill pass (axisRank.ts, where the rank applies it). */
export { XFER_WEIGHT };
export const xferId = (family: string, tier: number): string => `${XFER_PREFIX}${family}:${tier}`;
export const isXfer = (exerciseId: string): boolean => exerciseId.startsWith(XFER_PREFIX);
/** The family of a transfer record's exercise id (null when it is not one). */
export const xferFamily = (exerciseId: string): string | null => (isXfer(exerciseId) ? exerciseId.slice(XFER_PREFIX.length).split(':')[0] : null);

/** A logged piece take as the transfer reads it. */
export interface PassageTake {
  at: string;
  /** The bars it covered (piece indexes). */
  from: number;
  to: number;
  /** Its tempo / the target. */
  u: number;
  /** A clean run by the repertoire rule (repState runOk: clean, no stop, the accuracy of the piece's band). */
  clean: boolean;
  /** Notes not right per bar. */
  be?: Record<number, number>;
}

/** The tier a clean pass of the figure at u reaches (null: no credit). `dropAt`: the piece model's drop in levels at u. */
export function passageTier(f: Pick<Figure, 'tag' | 'nps' | 'tier'>, u: number, inst: TierInst, dropAt?: (u: number) => number | null): number | null {
  if (RATE_TAGS.has(f.tag)) return f.nps > 0 ? rateTier(f.nps * u, inst, f.tag === 'arpeggios' ? ARPEGGIO_FACTOR[inst] : 1) : null;
  const drop = u >= 1 - 1e-9 ? 0 : dropAt ? dropAt(u) : null;
  if (drop === null) return null;
  return Math.max(0, Math.floor(f.tier - drop + 1e-9));
}

export type XferPass = AxisPass & { transfer: true };

/** §2.9 (b) the transfer records of one piece's takes (see the file head). Pure; at most one record per (family, tier,
 *  key, hand), the earliest. */
export function passageTransfers(figs: readonly Figure[], takes: readonly PassageTake[], o: { inst?: TierInst; dropAt?: (u: number) => number | null } = {}): XferPass[] {
  const inst = o.inst ?? 'piano';
  const out = new Map<string, XferPass>();
  for (const e of takes) {
    if (!e.clean || !(e.u > 0)) continue;
    for (const f of figs) {
      if (f.from < e.from || f.to > e.to) continue;
      let miss = false;
      for (let b = f.from; b <= f.to; b++) if ((e.be?.[b] ?? 0) > 0) miss = true;
      if (miss) continue;
      const tier = passageTier(f, e.u, inst, o.dropAt);
      if (tier === null) continue;
      const at = Date.parse(e.at);
      const rec: XferPass = { exerciseId: xferId(f.family, tier), tier, key: f.key, at, transfer: true, src: 'piece', hand: f.hand };
      const k = `${rec.exerciseId}|${rec.key}|${rec.hand}`;
      const cur = out.get(k);
      if (!cur || at < cur.at) out.set(k, rec);
    }
  }
  return [...out.values()].sort((a, b) => a.at - b.at || (a.exerciseId < b.exerciseId ? -1 : a.exerciseId > b.exerciseId ? 1 : 0));
}
