// The end-of-session summary, the parts every take-based course shares (docs/SPEC-SESSION-SUMMARY.he.md §2.2, §3):
// active minutes, the clean count with "closest" instead of a zero, accuracy first → last on repeated units, the
// per-take results (the session graph) and the no-claims rule for microphone takes. Pure. The piece coach's adapter is engine/piece/summary.ts.

import type { FrameTake } from './sessionFrame/model';

/** One take as the summary keeps it (common fields; an adapter adds its own). */
export interface CoreTake {
  /** The end of the take, ISO. */
  at: string;
  /** How long the take itself lasted (ms). */
  durMs: number;
  src: 'midi' | 'mic';
  /** The unit the take practised (a passage, an item): accuracy pairs are first → last per unit. */
  unit: string;
  /** Quarter bpm; 0 = untimed. */
  tempo: number;
  clean: boolean;
  /** Share of notes right; null on the microphone (no note claims, §2.7). */
  acc: number | null;
  /** The take's verdict was "almost" (a module that grades one: drills). */
  almost?: boolean;
}

/** A pause between two takes longer than this is a break, not practice (§2.2). */
export const BREAK_MS = 5 * 60_000;

/**
 * The active time one take adds: from the end of the last take to the end of this one, without paused time — or only
 * the take's own length after a break (or for the first take). Never negative.
 */
export function activeInc(prevAt: string | null | undefined, at: string, durMs: number, pausedMs = 0): number {
  const own = Math.max(0, durMs);
  if (!prevAt) return own;
  const span = Date.parse(at) - Date.parse(prevAt) - Math.max(0, pausedMs);
  if (!Number.isFinite(span) || span < 0) return own;
  return span - own <= BREAK_MS ? Math.max(own, span) : own;
}

/** Active minutes as shown and as booked (one number): at least 1 once anything was played. */
export const activeMinutes = (ms: number, takes: number): number => (takes > 0 ? Math.max(1, Math.round(ms / 60_000)) : 0);

/** Accuracy first → last per unit played at least twice (MIDI only), weighted by the unit's takes. */
export function accuracyRise(takes: readonly CoreTake[]): { from: number; to: number; units: number } | null {
  const by = new Map<string, number[]>();
  for (const t of takes) if (t.src === 'midi' && t.acc !== null) by.set(t.unit, [...(by.get(t.unit) ?? []), t.acc]);
  let w = 0;
  let a = 0;
  let b = 0;
  let units = 0;
  for (const xs of by.values()) {
    if (xs.length < 2) continue;
    w += xs.length;
    a += xs[0] * xs.length;
    b += xs[xs.length - 1] * xs.length;
    units++;
  }
  return w ? { from: a / w, to: b / w, units } : null;
}

/** The best accuracy of a session without a clean take (MIDI only) — shown instead of "0 clean". */
export function closest(takes: readonly CoreTake[]): number | null {
  if (takes.some((t) => t.clean)) return null;
  const xs = takes.filter((t) => t.src === 'midi' && t.acc !== null).map((t) => t.acc!);
  return xs.length ? Math.max(...xs) : null;
}

/** The session graph's takes (owner 2026-12-20): each take's result — clean, almost (the module's own "almost" verdict,
 *  or a MIDI accuracy at `almostAt`, the module's profile line) or not yet — and its tempo (0 = untimed). */
export function takeStrip(takes: readonly CoreTake[], o: { almostAt?: number } = {}): FrameTake[] {
  return takes.map((t) => ({
    res: t.clean ? 'clean' : t.almost || (o.almostAt !== undefined && t.src === 'midi' && t.acc !== null && t.acc >= o.almostAt) ? 'almost' : 'miss',
    tempo: Math.max(0, Math.round(t.tempo)),
  }));
}

/** The median of a list (null when empty). */
export function median(xs: readonly number[]): number | null {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
