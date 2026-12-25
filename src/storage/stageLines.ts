// The novelty check's memory (docs/research/classical-2026-12-25 ANSWER-5 M9): for each improvisation step, the improvised lines of its last
// ten clean takes, kept on this device so a take that is the same line again (a memorised one, a few notes changed) is practice only.
// Device only: it is never uploaded (no cloud module reads it; tests/stageLines.test.ts) and a fresh start wipes it
// (freshStart.ts PROGRESS_KEYS). Capped: ten lines a step, 400 notes a line, 150 steps (the least recently kept ones go first).
// No history (a device, a step or a take from before this release) = nothing to compare: the check starts empty and never fails a player
// for lack of it.
import type { Drill, PlayedNote } from '../engine/drills/types';
import { scoredTake, stageLineKey, stageLineRef, STAGE_LIMITS, type LineRef } from '../engine/improv/stageMeasure';

/** The localStorage key (freshStart.ts wipes it). */
export const STAGE_LINES_KEY = 'toneturn.stageLines.v1';
const MAX_STEPS = 150;
const MAX_NOTES = 400;

type Store = Record<string, LineRef[]>;

function ls(): Storage | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}
function load(): Store {
  try {
    const raw = ls()?.getItem(STAGE_LINES_KEY);
    const v = raw ? JSON.parse(raw) : {};
    return v && typeof v === 'object' && !Array.isArray(v) ? (v as Store) : {};
  } catch {
    return {};
  }
}
const valid = (r: unknown): r is LineRef => Array.isArray(r) && r.every((p) => Array.isArray(p) && p.length === 2 && Number.isFinite(p[0]) && Number.isFinite(p[1]));

/** The last clean lines of a drill's step (newest last); none for a drill the check does not read. */
export function stageLinesOf(d: Pick<Drill, 'spec' | 'goal'>): LineRef[] {
  const k = stageLineKey(d);
  const xs = k ? load()[k] : undefined;
  return Array.isArray(xs) ? xs.filter(valid).slice(-STAGE_LIMITS.noveltyTakes) : [];
}

/**
 * A take of a stage has been judged: if it was clean, its improvised line joins its step's last ten. Only a take that counts (8 improvised bars
 * or more in answers of 4 or more) is kept, as only such a take is compared. Returns whether a line was kept.
 */
export function keepCleanLine(d: Pick<Drill, 'spec' | 'goal' | 'meter'>, verdict: string, bpm: number, played: readonly PlayedNote[]): boolean {
  const g = d.goal.stage;
  const k = stageLineKey(d);
  const l = ls();
  if (verdict !== 'clean' || !g || !k || !l || !scoredTake(g, d.meter || 4)) return false;
  const ref = stageLineRef(g, bpm, played);
  if (ref.length < STAGE_LIMITS.noveltyNotes || ref.length > MAX_NOTES) return false;
  try {
    const all = load();
    // (re-keeping a step moves it to the end of the object: the oldest steps are the first keys)
    const mine = [...(Array.isArray(all[k]) ? all[k].filter(valid) : []), ref].slice(-STAGE_LIMITS.noveltyTakes);
    delete all[k];
    all[k] = mine;
    const keys = Object.keys(all);
    for (const old of keys.slice(0, Math.max(0, keys.length - MAX_STEPS))) delete all[old];
    l.setItem(STAGE_LINES_KEY, JSON.stringify(all));
    return true;
  } catch {
    return false; // private mode, a full store: a memory that cannot be kept is no loss
  }
}
