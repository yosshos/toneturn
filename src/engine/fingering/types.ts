// SPEC-FINGERING §15.1: the fingering state per cell (synced through `fg:<cellKey>` rows in F7; built here as types so
// the flags, the ladder and the Settings card share them).

export type Hand = 'R' | 'L';
/** A 1.25× tempo band of a frozen reference: floor (nps), mean R_g, SD, rows (§11.3). */
export interface RefBand {
  lo: number;
  mean: number;
  sd: number;
  n: number;
}
export interface FlagStat {
  src: 'T1' | 'T2' | 'T3' | 'manual' | 'teacher';
  group: string;
  sitePc: number;
  c?: number;
  t?: number;
  delta?: number;
  brk?: number;
  at: string;
  dir?: 1 | -1;
  ref?: RefBand[];
  refCold?: RefBand[];
}
export interface HandState {
  upd: string;
  flag?: FlagStat;
  t3At?: string;
  snoozeUntil?: string;
  declines: number;
  edge?: number;
  edge0?: number;
  edgeSrc?: 'report' | 'play';
  edgeRaise?: { day: string; marks: number; midi: boolean };
  lastSlipAt?: string;
  slipsToday?: { day: string; nps: number; n: number };
  rung?: 1 | 2 | 3 | 0;
  planAt?: number;
  confirms: { day: string; nps: number; midi: boolean }[];
}
export type CellState = 'flagged' | 'offered' | 'retraining' | 'retired' | 'done';
export interface FgGroup {
  tempo: number;
  peak: number;
  limit?: number;
  day: string;
}
export interface FgLadder {
  groups: Partial<Record<'blocks' | 'positions' | 'pause' | 'cell' | 'orch', FgGroup>>;
  takes: number;
  activeMs: number;
  upd: string;
  orchDays?: { day: string; nps: number }[];
}
export interface FingerCell {
  v: 3;
  cellKey: string;
  mainItem: string;
  fsOwn: string;
  fsSug: string;
  state: CellState;
  stateUpd: string;
  hold?: boolean;
  holdUpd?: string;
  hands: Partial<Record<Hand, HandState>>;
  preTop?: number;
  blockDay?: string;
  recheckDue?: string;
  recheckStep?: 7 | 21;
  failedRechecks: number;
  asked: { day: string; cold?: boolean; top?: boolean; spot?: boolean; mark?: boolean };
  pe?: { day: string; n: number; clean: boolean };
  quiet?: { days: number; lastDay?: string; asked?: boolean; upd: string };
  frozenAt?: string;
  sibBase?: string;
  retiredAt?: string;
  ladder?: FgLadder;
  lastPlayed?: string;
  stoppedAt?: string;
  stopWhy?: 'player' | 'silent';
}
export type FingerStore = Record<string, FingerCell>;
