// The ONE way Toni speaks after a take (owner 2026-12-17: "he says the next step twice, in two wordings, with a pause").
//
// Every module — the piece coach, the drills' key session and hands-free line, the Ear games, the memory game — says what
// followed a take through speakTake(): the short feedback on the take just played and the next instruction come out as ONE
// utterance (one speech call), duplicates removed, e.g. "2 wrong notes — right hand alone, bars 21–24, no tempo." The
// same composed line is the one shown on screen. Intros, openers, lessons and settings previews are not takes and speak
// on their own (tests/takeSpeechSweep.test.ts lists them). Pure except speakTake's one call to the speaker.

import type { SpeechProgress } from './speechProgress';

/** What the speaker is: the app's `tts`, or a game adapter's prompt player (a subset of the same call). */
export interface TakeSpeaker<L extends string> {
  speak(text: string, lang: L, signal: AbortSignal, variant?: string, parts?: readonly string[], o?: { quick?: boolean; progress?: SpeechProgress }): Promise<void>;
}

export interface TakeWords {
  /** What the take just played earned: a count of wrong notes, "Passed.", the one issue, the coach's result… */
  feedback?: readonly (string | null | undefined)[];
  /** What comes next: the instruction for the next take (bars, hand, tempo). Dropped when the feedback already says it. */
  next?: readonly (string | null | undefined)[];
  /** A question that closes the line ("Take a break?"). */
  question?: string | null;
}
export interface TakeOptions {
  /** One sentence ("Passed — right hand alone, bars 21–24."), not the pieces back to back. */
  sentence?: boolean;
  /** The pieces are fixed phrases with their own recordings (the key session): played as parts inside the one utterance. */
  recorded?: boolean;
  /** The line after a take: read at once when the voice is not ready (tts quick mode). */
  quick?: boolean;
  /** The engine reports here when the line's audio starts, how long it is and that it is still going: the host's cap (speechWithCap)
   *  cuts a line that never started, not one that started late or runs long. */
  progress?: SpeechProgress;
  /** Written → spoken ("♩ = 60" → "tempo 60"), applied to the whole line. */
  spokenForm?: (s: string) => string;
}
export interface ComposedTake {
  /** The deduplicated pieces, in order. */
  pieces: string[];
  /** The line as one text (shown on screen and spoken). */
  line: string;
}

const clean = (s: string | null | undefined): string => (s ?? '').replace(/\s+/g, ' ').trim();
const norm = (s: string): string => s.toLowerCase().replace(/[\p{P}\p{S}\s]+/gu, ' ').trim();
const ranges = (s: string): string[] => (s.match(/\d+\s*[–-]\s*\d+/g) ?? []).map((r) => r.replace(/\s+/g, '').replace('-', '–'));
/** "Right hand alone" → "right hand alone" (a name or an initialism keeps its capital). */
const lower = (s: string): string => (/^[A-Z][a-z]/.test(s) && !/^I\b/.test(s) ? s[0].toLowerCase() + s.slice(1) : s);
const endMark = /[.!?…]$/;

/**
 * One line from the feedback and the next instruction. A piece that repeats another (same words, or contained in it) is
 * dropped; an instruction whose bars the feedback already names is dropped (the bars once, never twice in one breath).
 */
export function composeTake(w: TakeWords, o: { sentence?: boolean } = {}): ComposedTake {
  // a piece the line already says (the same words, or inside a longer piece) is dropped; a piece that holds a shorter
  // earlier one ("Clean." then "Clean — up to ♩ = 66.") takes its place
  type Seen = { n: string; t: string; next: boolean };
  const seen: Seen[] = [];
  const add = (raw: string | null | undefined, next: boolean) => {
    const t = clean(raw);
    const n = norm(t);
    if (!n) return;
    if (seen.some((x) => x.n.includes(n))) return;
    const i = seen.findIndex((x) => n.includes(x.n));
    if (i >= 0) seen[i] = { n, t, next: seen[i].next };
    else seen.push({ n, t, next });
  };
  for (const f of w.feedback ?? []) add(f, false);
  const fbRanges = new Set(seen.flatMap((x) => ranges(x.t)));
  for (const n of w.next ?? []) {
    const r = ranges(clean(n));
    if (r.length && r.every((x) => fbRanges.has(x))) continue;
    add(n, true);
  }
  const fb = seen.filter((x) => !x.next).map((x) => x.t);
  const nx = seen.filter((x) => x.next).map((x) => x.t);
  const pieces: string[] = [...fb, ...nx];
  const q = clean(w.question);
  if (q) pieces.push(q);
  let line: string;
  if (o.sentence && fb.length && nx.length) {
    const head = fb.join(' ').replace(/[.!?…]+$/, '').replace(/\s*[—–-]\s*$/, '');
    const tail = nx.join(' ');
    line = `${head} — ${lower(tail)}`;
    if (!endMark.test(line)) line += '.';
    if (q) line += ` ${q}`;
  } else line = pieces.join(' ');
  return { pieces, line };
}

/**
 * Say it: ONE speech call for the whole take line. Returns the composed line (the screen shows the same words) and the
 * speech's promise.
 */
export function speakTake<L extends string>(speaker: TakeSpeaker<L>, lang: L, signal: AbortSignal, w: TakeWords, o: TakeOptions = {}): { line: string; done: Promise<void> } {
  const c = composeTake(w, o.sentence ? { sentence: true } : {});
  if (!c.pieces.length) return { line: '', done: Promise.resolve() };
  const form = o.spokenForm ?? ((s: string) => s);
  const q = o.quick || o.progress ? { ...(o.quick ? { quick: true } : {}), ...(o.progress ? { progress: o.progress } : {}) } : undefined;
  const parts = o.recorded && c.pieces.length > 1 ? c.pieces.map(form) : undefined;
  const done = speaker.speak(form(parts ? parts.join(' ') : c.line), lang, signal, undefined, parts, q);
  return { line: c.line, done };
}
