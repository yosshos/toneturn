// Personal voice aliases: when the recognizer misheard an answer and the player then tapped the right one,
// remember what it heard for that answer (per question kind) so the same mishearing is understood next time.
// Kept on the device only; never more than 200 entries.

import { normalize } from './parser';

const STORE_KEY = 'toneturn.voiceAliases.v1';
const MAX = 200;
type Table = Record<string, string>; // `${kind}|${heard}` → JSON answer

let mem: Table | null = null;
function load(): Table {
  if (mem) return mem;
  try {
    mem = JSON.parse(globalThis.localStorage?.getItem(STORE_KEY) ?? '{}') as Table;
  } catch {
    mem = {};
  }
  return mem;
}
function save() {
  try {
    globalThis.localStorage?.setItem(STORE_KEY, JSON.stringify(mem));
  } catch {
    /* private mode */
  }
}

const keyOf = (kind: string, heard: string) => `${kind}|${normalize(heard).join(' ')}`;

/** Remember: for this question kind, `heard` meant `answer`. Short phrases only (≤ 4 words). */
export function learnVoiceAlias(kind: string, heard: string, answer: unknown) {
  const words = normalize(heard);
  if (!words.length || words.length > 4) return;
  const t = load();
  const k = keyOf(kind, heard);
  delete t[k];
  t[k] = JSON.stringify(answer);
  const keys = Object.keys(t);
  for (const old of keys.slice(0, Math.max(0, keys.length - MAX))) delete t[old];
  save();
}

/** A learned answer for any of the recognizer's alternatives, if it is one of the choices. */
export function learnedAnswer<T>(kind: string, alternatives: string[], choices: T[]): T | null {
  const t = load();
  for (const a of alternatives) {
    const v = t[keyOf(kind, a)];
    if (v === undefined) continue;
    const ans = JSON.parse(v) as T;
    const hit = choices.find((c) => JSON.stringify(c) === JSON.stringify(ans));
    if (hit !== undefined) return hit;
  }
  return null;
}

// What the recognizer returned for each spoken answer (owner 2026-12-20: "F# E D" said clearly was marked wrong and there
// was no record of what it had returned). The last 40, on this device, in the support report (Diagnostics).
const LOG_KEY = 'toneturn.voiceHeard.v1';
const LOG_MAX = 40;
export interface HeardEntry {
  at: string;
  kind: string;
  /** The recognizer's guesses, best first. */
  alts: string[];
  /** What the parser made of them: 'answer' + its value, or the other result kinds. */
  parsed: string;
}
/** Log one spoken answer (guesses and the parser's reading). Never throws. */
export function logHeard(kind: string, alts: string[], parsed: string) {
  try {
    const all = JSON.parse(globalThis.localStorage?.getItem(LOG_KEY) ?? '[]') as HeardEntry[];
    all.push({ at: new Date().toISOString(), kind, alts: alts.slice(0, 5), parsed });
    globalThis.localStorage?.setItem(LOG_KEY, JSON.stringify(all.slice(-LOG_MAX)));
  } catch {
    /* private mode */
  }
}
export function heardLog(): HeardEntry[] {
  try {
    return JSON.parse(globalThis.localStorage?.getItem(LOG_KEY) ?? '[]') as HeardEntry[];
  } catch {
    return [];
  }
}

/** Tests: start from an empty table. */
export function resetVoiceAliases() {
  mem = {};
  save();
}
