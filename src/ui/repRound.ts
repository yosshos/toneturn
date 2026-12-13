// The Repertoire promotion round asked for from the library (SPEC-REPERTOIRE-READING §4.2): the piece screen opens on
// the round's gate page. Kept in sessionStorage so a reload on the way in does not lose it (never lose progress).

export interface RoundIntent {
  pieceId: string;
  tier: number;
  /** The piece's credited tempo share (the round's tempo floor). */
  u: number | null;
}

const KEY = 'toneturn.repRound';
let PENDING: RoundIntent | null = null;

export function setRoundIntent(r: RoundIntent): void {
  PENDING = r;
  try {
    sessionStorage.setItem(KEY, JSON.stringify(r));
  } catch {
    /* private mode: the memory copy is enough */
  }
}

/** The round asked for this piece (read in a state initializer; `clearRoundIntent` in an effect). */
export function peekRoundIntent(pieceId: string): RoundIntent | null {
  let r = PENDING;
  if (!r) {
    try {
      r = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as RoundIntent | null;
    } catch {
      r = null;
    }
  }
  return r && r.pieceId === pieceId ? r : null;
}

export function clearRoundIntent(): void {
  PENDING = null;
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    /* nothing stored */
  }
}

// The Sight-reading / By ear promotion round under way (SPEC-SIGHT-READING-LADDER §3.4): set when its takes open, read back on the Skill map after the run
// (the reading row's own round state then says Promoted or Not this time). sessionStorage: a reload keeps it.

export interface ReadRound {
  course: string;
  tier: number;
  /** Sight-reading or By ear (absent on a round stored before: Sight-reading). */
  area?: 'reading' | 'byear';
}

const READ_KEY = 'toneturn.readRound';

export function setReadRound(r: ReadRound): void {
  try {
    sessionStorage.setItem(READ_KEY, JSON.stringify(r));
  } catch {
    /* private mode: no result line, the row still shows the level */
  }
}

export function peekReadRound(course: string): ReadRound | null {
  try {
    const r = JSON.parse(sessionStorage.getItem(READ_KEY) ?? 'null') as ReadRound | null;
    return r && r.course === course ? r : null;
  } catch {
    return null;
  }
}

/** The round under way, any course (its area: where the run returns to). */
export function peekAnyReadRound(): ReadRound | null {
  try {
    return JSON.parse(sessionStorage.getItem(READ_KEY) ?? 'null') as ReadRound | null;
  } catch {
    return null;
  }
}

export function clearReadRound(): void {
  try {
    sessionStorage.removeItem(READ_KEY);
  } catch {
    /* nothing stored */
  }
}
