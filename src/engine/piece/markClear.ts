// Clearing the marks from the staff (owner 2026-12-18): a small button, and Pause. What was on the staff when it was
// cleared stays hidden; marks that arrive later (the next take, the next note of a pass) show as ever. A mark is its note
// index plus its value, so a note played again with a different result shows. Pure — the piece coach holds the state.

export type NoteMarkValue = string | undefined;
export interface ClearedMarks {
  marks: ReadonlySet<string>;
  played: ReadonlySet<string>;
}

const markKey = (i: number, v: NoteMarkValue): string => `${i}:${String(v)}`;
const playedKey = (i: number, pitches: readonly number[]): string => `${i}:${pitches.join(',')}`;

/** The cleared set after clearing what `marks` / `live` / `played` hold now, on top of what was cleared before. */
export function clearNow(
  before: ClearedMarks | null,
  now: { marks?: ReadonlyMap<number, NoteMarkValue>; live?: ReadonlyMap<number, NoteMarkValue>; played?: ReadonlyMap<number, readonly number[]> },
): ClearedMarks {
  return {
    marks: new Set([...(before?.marks ?? []), ...[...(now.marks ?? [])].map(([i, v]) => markKey(i, v)), ...[...(now.live ?? [])].map(([i, v]) => markKey(i, v))]),
    played: new Set([...(before?.played ?? []), ...[...(now.played ?? [])].map(([i, p]) => playedKey(i, p))]),
  };
}

/** The marks still to draw: those not in the cleared set. */
export function visibleMarks<V extends NoteMarkValue>(m: Map<number, V> | undefined, cleared: ClearedMarks | null): Map<number, V> | undefined {
  return m && cleared?.marks.size ? new Map([...m].filter(([i, v]) => !cleared.marks.has(markKey(i, v)))) : m;
}

/** The played (wrong) heads still to draw. */
export function visiblePlayed(m: Map<number, number[]> | undefined, cleared: ClearedMarks | null): Map<number, number[]> | undefined {
  return m && cleared?.played.size ? new Map([...m].filter(([i, p]) => !cleared.played.has(playedKey(i, p)))) : m;
}
