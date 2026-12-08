// The Balanced Piece Spiral for the simulation (scripts/measure-piece-balance.ts): since 2026-12-08 this is the app's own
// scheduler (src/engine/piece/bps.ts), so the simulation measures exactly what the piece coach runs. BPS_DEFAULT = the
// doc's §2.8 values (B-doc); the app runs BPS_TUNED.
export { Bps, BPS_DOC as BPS_DEFAULT, BPS_TUNED, type BpsConfig, type BpsTake, type BpsOutcome } from '../../piece/bps';
