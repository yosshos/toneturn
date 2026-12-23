// One tap of evidence for a stalled take (owner 2026-12-17: the piece screen ignored every note while the Drills heard them, and
// nothing on the device said why). The compact JSON: the open piece's local state, the last 50 speech-trace events, the last 30
// take arm / hold events, the MIDI devices and the last 20 note events with which listeners got them, the audio state.
// It goes where the existing paths go: attached to "Report a problem" when the player ticks the technical details
// (cloud/bugReport.ts), and kept as a trace on the device after a take is held for 20 s, which a calibration account uploads with
// its other traces (cloud/calibUpload.ts; every other account sends nothing). No new table, no ids, no keystroke content
// beyond note numbers; every string is scrubbed.

import { speechTrace } from '../speech/tts';
import { voiceLog } from '../speech/voiceLog';
import { midi } from '../speech/midi';
import { holdEvents, noteEvents } from '../speech/evidenceRing';
import { scrubDeep } from './bugReport';

export interface Evidence {
  v: 1;
  /** ISO time of the capture */
  at: string;
  /** The open piece's local state (the host registers it). */
  piece?: unknown;
  /** The last speech events, oldest first; `ago` = ms before the capture. */
  speech: { kind: string; ago: number; text?: string }[];
  /** Toni's last lines: how long to the first sound, or why not heard (speech/voiceLog.ts); no words. */
  voice?: { ago: number; source: string; start?: number; why?: string; cut?: true }[];
  holds: { where: string; ago: number; state: Record<string, string | number | boolean> }[];
  notes: { ago: number; note: number; on: boolean; to: string[] }[];
  midi: { supported: boolean; enabled: boolean; devices: string[] };
  audio: string;
}

type Provider = () => unknown;
let pieceProvider: Provider | null = null;
let audioProbe: () => string = () => 'unknown';
/** The piece screen registers how to read its local state while it is open (and clears it on leaving). */
export function setPieceEvidence(fn: Provider | null): void {
  pieceProvider = fn;
}
/** App registers how to read the audio context state. */
export function setEvidenceAudio(fn: () => string): void {
  audioProbe = fn;
}

export const EVIDENCE_MAX_CHARS = 9000;
/** A take held this long (Toni's line, the gap) with nothing paused or asked is a stall. */
export const HELD_EVIDENCE_MS = 20_000;

const safe = <T,>(f: () => T, d: T): T => {
  try {
    return f();
  } catch {
    return d;
  }
};

/** The evidence now. Every reading is guarded: a report never fails because evidence could not be read. */
export function collectEvidence(now: number = typeof performance !== 'undefined' ? performance.now() : Date.now()): Evidence {
  const ev: Evidence = {
    v: 1,
    at: new Date().toISOString(),
    ...(pieceProvider ? { piece: safe(pieceProvider, 'unreadable') } : {}),
    speech: safe(() => speechTrace().slice(-50), []).map((e) => ({ kind: e.kind, ago: Math.round(now - e.at), ...(e.text ? { text: e.text } : {}) })),
    voice: safe(() => voiceLog().slice(-20), []).map((l) => ({ ago: Date.now() - l.at, source: l.source, ...(l.start !== undefined ? { start: l.start } : {}), ...(l.why ? { why: l.why } : {}), ...(l.cut ? { cut: true as const } : {}) })),
    holds: safe(() => holdEvents(30), []).map((h) => ({ where: h.where, ago: Math.round(now - h.t), state: h.state })),
    notes: safe(() => noteEvents(20), []).map((n) => ({ ago: Math.round(now - n.t), note: n.note, on: n.on, to: n.to })),
    midi: { supported: safe(() => midi.supported, false), enabled: safe(() => midi.enabled, false), devices: safe(() => midi.devices.map((d) => d.slice(0, 40)), []) },
    audio: safe(audioProbe, 'unknown'),
  };
  return fitEvidence(scrubDeep(ev));
}

/** The evidence cut to fit `max` characters: the oldest events go first, then the piece's detail. Pure. */
export function fitEvidence(e: Evidence, max: number = EVIDENCE_MAX_CHARS): Evidence {
  let out = e;
  const size = (x: Evidence) => JSON.stringify(x).length;
  for (const step of [
    (x: Evidence): Evidence => ({ ...x, speech: x.speech.slice(-30) }),
    (x: Evidence): Evidence => ({ ...x, holds: x.holds.slice(-20) }),
    (x: Evidence): Evidence => ({ ...x, notes: x.notes.slice(-10), speech: x.speech.slice(-15), ...(x.voice ? { voice: x.voice.slice(-8) } : {}) }),
    (x: Evidence): Evidence => ({ ...x, holds: x.holds.slice(-10) }),
    (x: Evidence): Evidence => ({ ...x, piece: typeof x.piece === 'object' && x.piece ? { cut: true, ...pick(x.piece as Record<string, unknown>, ['id', 'stage', 'task', 'flags']) } : x.piece }),
  ]) {
    if (size(out) <= max) break;
    out = step(out);
  }
  return out;
}
const pick = (o: Record<string, unknown>, ks: string[]) => Object.fromEntries(ks.filter((k) => k in o).map((k) => [k, o[k]]));

/** A trace the existing upload path carries (storage/takeTraces.ts → cloud/calibUpload.ts): id `evidence:<why>`. */
export function evidenceTrace(why: string, ev: Evidence = collectEvidence()): Record<string, unknown> {
  return { v: 6, id: `evidence:${why}`.slice(0, 120), fam: 'evidence', at: ev.at, bpm: 0, ioi: 0, src: 'midi', kind: 'evidence', verdict: 'not', lead: null, drift: null, evidence: ev };
}

let lastHeld = 0;
/** After a take has been held more than 20 s: keep the evidence as a trace on this device (a calibration account's upload sends it). At most one in 10 minutes. */
export async function keepHeldEvidence(why = 'take-held', now = Date.now()): Promise<boolean> {
  if (now - lastHeld < 600_000) return false;
  lastHeld = now;
  try {
    const { recordTrace } = await import('../storage/takeTraces');
    await recordTrace(evidenceTrace(why) as never);
    const { syncCalibSoon } = await import('./calibUpload');
    void syncCalibSoon().catch(() => 0);
    return true;
  } catch {
    return false;
  }
}
/** Tests. */
export const resetHeldEvidence = (): void => void (lastHeld = 0);
