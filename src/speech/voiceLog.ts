// Every line Toni was asked to say, and what became of it (owner 2026-12-23: "he does not always speak … it comes back again
// and again", and a silent line left no trace). One record per line: when it was asked for, where its sound comes from, when
// the sound started and ended — or why it was not heard. The last LOG_MAX are kept on this device only and shown in
// Diagnostics; the first line of a session that should have been heard and was not (or started late) goes once to the error
// log, with its numbers and its reason and never its words.

/** A line's sound must start within this long of the line; past it the line is shown, not said late over what follows. */
export const START_WITHIN_MS = 700;
/** A line that starts later than this is logged as late (the target for 95 % of the lines). */
export const LATE_MS = 400;

/** Where the sound comes from: a recording, a clip made on the device, or none (the line is read on the screen). */
export type VoiceSource = 'recorded' | 'made' | 'read';
/** Why a line was not heard. The first three are the learner's own setting; the rest are faults. */
export type Unheard = 'voice-off' | 'language' | 'no-locale-voice' | 'no-recording' | 'list-not-loaded' | 'late' | 'audio-closed' | 'failed';
const SETTING: ReadonlySet<string> = new Set<Unheard>(['voice-off', 'language', 'no-locale-voice']);

export interface VoiceLine {
  /** When it was asked for (epoch ms). */
  at: number;
  /** The line on the screen, and the recordings played for it. */
  line: string;
  said?: string;
  source: VoiceSource;
  /** Ms from the request to the first sound. */
  start?: number;
  /** Ms from the request to the end. */
  end?: number;
  why?: Unheard;
  /** Cut before its end: a key, Pause, the next line. */
  cut?: true;
}

export const LOG_MAX = 100;
const KEY = 'toneturn.voicelog';

let log: VoiceLine[] | null = null;
let saveTimer: ReturnType<typeof setTimeout> | null = null;
let report: ((message: string) => void) | null = null;
let reported = false;

function all(): VoiceLine[] {
  if (log) return log;
  try {
    const x = JSON.parse(localStorage.getItem(KEY) ?? '[]') as unknown;
    log = Array.isArray(x) ? (x as VoiceLine[]).slice(-LOG_MAX) : [];
  } catch {
    log = [];
  }
  return log;
}
/** Written a moment later, never between a line and its sound. */
function save() {
  if (saveTimer !== null || typeof localStorage === 'undefined') return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    try {
      localStorage.setItem(KEY, JSON.stringify(all()));
    } catch {
      /* private mode: this session's memory only */
    }
  }, 1500);
}

/** The app says where a silent or late line is reported (cloud/errlog.ts reportError). */
export function onVoiceFault(fn: ((message: string) => void) | null): void {
  report = fn;
}

export const voiceLog = (): readonly VoiceLine[] => all().slice();
export function clearVoiceLog(): void {
  log = [];
  reported = false;
  save();
}

/** Should the line have been heard, and was it not (or late)? Pure. */
export const isFault = (l: VoiceLine): boolean => !l.cut && ((l.why !== undefined && !SETTING.has(l.why)) || (l.source !== 'read' && (l.start ?? 0) > LATE_MS));

/** Record a line that is over. */
export function logVoice(l: VoiceLine): void {
  const xs = all();
  xs.push(l);
  if (xs.length > LOG_MAX) xs.splice(0, xs.length - LOG_MAX);
  save();
  if (reported || !report || !isFault(l)) return;
  reported = true;
  // numbers and a reason only: a line's words can hold the learner's own (a name, a piece's title)
  report(`Voice line ${l.why ? `not heard: ${l.why}` : `late: ${l.start} ms`} (${l.source}, ${l.line.length} characters)`);
}

export interface VoiceSummary {
  /** Lines that should have been heard. */
  wanted: number;
  heard: number;
  median: number | null;
  p90: number | null;
  worst: number | null;
  faults: number;
}
/** The counts over the kept lines (Diagnostics, the e2e). Pure. */
export function voiceSummary(xs: readonly VoiceLine[] = voiceLog()): VoiceSummary {
  const wanted = xs.filter((l) => !(l.why && SETTING.has(l.why)));
  const ms = wanted.filter((l) => l.source !== 'read' && l.start !== undefined).map((l) => l.start!).sort((a, b) => a - b);
  const q = (p: number) => (ms.length ? ms[Math.min(ms.length - 1, Math.floor(p * ms.length))] : null);
  return { wanted: wanted.length, heard: ms.length, median: q(0.5), p90: q(0.9), worst: ms.length ? ms[ms.length - 1] : null, faults: wanted.filter(isFault).length };
}
