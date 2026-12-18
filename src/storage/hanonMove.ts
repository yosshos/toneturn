// Hanon moved from the piece library to Drills (owner 2026-12-18; engine/drills/hanon.ts). A stored piece of a retired
// library Hanon number (libId hanon-vp-NN) is kept as it is — on the device and on the server, never deleted, never
// written again — and hidden from every piece list (pieceStore loadPieces). What it measured is credited to the Drills
// step(s) it maps to: the best clean tempo of its timed takes becomes that step's evidence (clean tempo, the day's best
// per local day, the first clean take), in C, the library score's key. No pass is written: the step passes by the
// frozen Drills pass rule on its own takes (piece takes were 4-bar chunks, not runs of the exercise).
//
// The credit is a merge (drillMerge.ts mergeItem: max tempo, union of days), so it runs on every start and on every
// piece save the sync brings in: an item that already holds it does not change.

import type { ItemState } from '../engine/drills/types';
import { hanonNoOf, hanonStepsOf } from '../engine/drills/hanon';
import { generate } from '../engine/drills/generate';
import { newItem } from '../engine/drills/ladder';
import { familyById, itemTargetBpm } from '../engine/drills/plan';
import { localDayOf } from '../engine/localDay';
import { mergeItem, sameItem } from './drillMerge';
import type { StoredPiece } from './pieceStore';

/** A stored piece of a retired library Hanon number (hidden, kept). */
export const isRetiredHanon = (sp: Pick<StoredPiece, 'libId'>): boolean => !!sp.libId && hanonNoOf(sp.libId) !== null;

/** The fields the credit reads (a stored row as the sync left it; any of them may be missing on an old row). */
export type HanonRow = Pick<StoredPiece, 'libId'> & { plan?: Partial<Pick<StoredPiece['plan'], 'log'>> | null };

/** The drill (key C) of one mapped step: the level's own spec of that kind and number. */
function stepDrill(levelId: string, kind: string, option: number | undefined) {
  const lv = familyById('fingers')?.levels.find((l) => l.id === levelId);
  const sp = lv?.specs.find((s) => s.kind === kind && (s as { option?: number }).option === option);
  return sp ? generate({ ...sp, key: 0 } as Parameters<typeof generate>[0]) : null;
}

/**
 * The Drills evidence of one stored Hanon piece: one item per mapped step, or none (no clean timed take, or not a
 * retired Hanon row). Pure (reads the catalogue). The piece's ♩ is in 16ths; a step in 8ths (fingers-2) takes it × 2.
 */
export function hanonEvidence(row: HanonRow): ItemState[] {
  if (!row.libId) return [];
  const takes = (row.plan?.log ?? []).filter((x) => x && x.tempo > 0 && !x.fc && typeof x.at === 'string').sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0));
  const clean = takes.filter((x) => x.clean);
  if (!clean.length) return [];
  const out: ItemState[] = [];
  for (const st of hanonStepsOf(row.libId)) {
    const d = stepDrill(st.levelId, st.kind, st.option);
    if (!d) continue;
    const bpm = (x: { tempo: number }) => Math.min(240, Math.round(x.tempo * st.bpmFactor));
    // the day's best clean tempo, one point per local day (the ladder's history)
    const days = new Map<string, { at: string; bpm: number; cv: number }>();
    for (const x of clean) {
      const k = localDayOf(x.at);
      const cur = days.get(k);
      if (!cur || bpm(x) > cur.bpm || (bpm(x) === cur.bpm && x.at > cur.at)) days.set(k, { at: x.at, bpm: bpm(x), cv: 0 });
    }
    const best = Math.max(...clean.map(bpm));
    const target = itemTargetBpm(d);
    out.push({
      ...newItem(d),
      cleanBpm: best,
      goalBpm: Math.max(d.startBpm, Math.min(best, target)),
      targetBpm: target,
      takes: takes.length,
      last: takes[takes.length - 1].at,
      history: [...days.values()].sort((a, b) => (a.at < b.at ? -1 : 1)),
      firstClean: { at: clean[0].at, bpm: bpm(clean[0]) },
    });
  }
  return out;
}

/** The items the credit changes: each evidence item merged into the item already there (that item stays the base: its
 *  goal and metrics stand). Pure. */
export function hanonCredit(items: Record<string, ItemState>, rows: readonly HanonRow[]): ItemState[] {
  const next = new Map<string, ItemState>();
  for (const row of rows)
    for (const ev of hanonEvidence(row)) {
      const cur = next.get(ev.itemId) ?? items[ev.itemId];
      const m = cur ? mergeItem(cur, ev, true) : ev;
      if (!cur || !sameItem(cur, m)) next.set(ev.itemId, m);
    }
  return [...next.values()];
}

/** The store calls the credit needs (ui/services store). */
export interface HanonCreditStore {
  loadProgress(): Promise<{ drillItems?: Record<string, ItemState> }>;
  mergeDrillItems(rows: ItemState[]): Promise<{ changed: string[] }>;
}
let lastSig = '';
/** Credit the retired Hanon pieces on this device to their Drills steps; the item ids that changed (marked for the drill
 *  sync by the caller). Cheap when there is nothing new: the rows' takes are compared with the last run first. */
export async function creditRetiredHanon(store: HanonCreditStore, rows: readonly HanonRow[]): Promise<string[]> {
  const mine = rows.filter((r) => isRetiredHanon(r));
  const sig = mine.map((r) => `${r.libId}:${r.plan?.log?.length ?? 0}:${r.plan?.log?.[r.plan.log.length - 1]?.at ?? ''}`).join('|');
  if (!mine.length || sig === lastSig) return [];
  const credit = hanonCredit((await store.loadProgress()).drillItems ?? {}, mine);
  const changed = credit.length ? (await store.mergeDrillItems(credit)).changed : [];
  lastSig = sig;
  return changed;
}
/** Tests: forget the last run. */
export const _resetHanonCredit = (): void => void (lastSig = '');
