// What Toni SAYS of a line after a take, in every module (owner 2026-12-23: "he starts with a big delay, and he does not
// always speak"). One rule: he says how it went and what comes next, in short fixed words and the tempo, each from its own
// recording — so the sound starts at once on every device, whatever the processor is doing. The details that cannot be
// recorded (bar numbers, percentages, the measured spread) are on the screen, where the line is shown whole.
// Nothing of a take line is ever made on the device: an on-device clip took seconds to make, or was given up, and the same
// sentence was heard late once and not at all the next time (measured 2026-12-23, docs in the commit). Pure.

import { countLine, NOT_CLEAN, PASSED, PHRASES, TEMPO_MAX, TEMPO_MIN, tempoPhrase, type PhraseId } from '../engine/drills/coachPhrases';

/** What the host knows of the take besides its words. */
export interface TakeVerdict {
  /** Clean / not clean; null or absent: no take was judged (a brief, a hand-over, a take that did not count). */
  clean?: boolean | null;
  /** …and not clean, it was "almost": the word on the screen, from the same verdict (TakeMetrics.verdict; `verdictSaid`). */
  almost?: boolean;
  /** The next take is the same one again. */
  again?: boolean;
  /** What comes next, from the coach itself (owner 2026-12-23: "he just says Passed and not what we play next"): said whatever the
   *  shown line's wording is. `bpm`: its tempo when it is news (another passage, another tempo); null: untimed. */
  next?: { again: boolean; bpm?: number | null; /** The same take again: the tempo just played, so the move is named ("Faster."). */ from?: number | null; /** The same take in another note value: the ♩ says nothing of its pace, so no "Faster" is said. */ value?: true; /** Another item of the same exercise (the other hand, the next key): it goes on, so it is no "Next exercise". */ more?: true };
  /** Nothing of this kind comes after it (the workout block is over, the session ends): only how it went is said — the hand-over says
   *  what follows (played run 2026-12-23: "the next one, sixty-one", then "Next exercise."). */
  last?: boolean;
}

/** The verdict of a take as the voice says it: the one the screen shows. Null: no take was judged. */
export const verdictSaid = (v: 'clean' | 'almost' | 'not' | 'void' | null): Pick<TakeVerdict, 'clean' | 'almost'> => (v === null || v === 'void' ? { clean: null } : { clean: v === 'clean', ...(v === 'almost' ? { almost: true } : {}) });

/** Wrong notes are said by number up to this many (each count has its recording). */
const COUNT_MAX = 40;
/** At most this many phrases in one line (about three seconds of speech). */
export const SAY_MAX = 5;

/** A piece as recorded: the recordings spell a dash as a comma. */
const forms = (s: string): string[] => [...new Set([s, s.replace(/\s*—/g, ',')])];
const P = (id: PhraseId): string => PHRASES[id].en;

interface Rule {
  re: RegExp;
  say: readonly string[];
  /** A verdict (at most one stands), or what comes next. */
  verdict?: boolean;
  /** Said only when nothing more exact of what comes next was found. */
  weak?: boolean;
}
const r = (re: RegExp, ...say: string[]): Rule => ({ re, say });
const v = (re: RegExp, ...say: string[]): Rule => ({ re, say, verdict: true });
const w = (re: RegExp, ...say: string[]): Rule => ({ re, say, weak: true });

/** The words of the shown lines and the recorded phrases that say the same (tests/spokenTake.test.ts walks every line builder). */
const RULES: readonly Rule[] = [
  // how it went
  v(/\bnot (?:clean |from memory )?yet\b|\bbroke down\b|\bit stopped\b|\btoo fast for now\b|\bneeded\b(?=\.)/i, P('notYet')),
  v(/^(?:nearly|almost)\b/i, P('almost')),
  v(/\bpassed\b(?! twice)/i, PASSED.en),
  v(/(?:^|[.:—,] ?|\bhands? |\bpiece )clean\b(?! enough| tempo| take)|\ba clean\b/i, P('clean')),
  r(/\bpiece is learned\b|\bpiece learned\b|(?<!\bfor )\bfully learned\b|\bmark earned\b|\btempo reached\b/i, P('target')),
  // what comes next: the hand
  r(/\bright hand\b/i, P('right')),
  r(/\bleft hand\b/i, P('left')),
  r(/\b(?:both hands|hands together)\b/i, P('both')),
  // the pace
  r(/\bno (?:tempo|click)\b|\bwithout (?:tempo|the click)\b|\bfree time\b/i, P('free')),
  r(/\bup to\b(?= (?:♩|tempo))|\bfaster\b|\bbigger step\b/i, P('faster')),
  r(/\ba little slower\b|(?:^|[.] )slower\b|\bdown to\b(?= ♩)/i, P('slower')),
  r(/\bsame tempo\b/i, P('sameTempo')),
  r(/\bback to\b(?= (?:♩|tempo))/i, P('backTo')),
  r(/\bquarters at\b/i, P('quarters')),
  r(/\bin time now\b/i, P('pulse')),
  r(/\bwarm-up done\b|\bnow at tempo\b|\bready for tempo\b/i, P('speed')),
  r(/^(?!warm-up (?:done|clean))warm-up\b/i, P('warm')),
  r(/\byour level (?:here )?now\b/i, P('newLevel')),
  // the click of the next take
  r(/\bclick only on 1 and 3\b/i, P('click13')),
  r(/\bclick only on 2 and 4\b/i, P('click24')),
  r(/\bclick only on 1, every 2 bars\b/i, P('clickBar2')),
  r(/\bclick only on 1, every 4 bars\b/i, P('clickBar4')),
  r(/\bclick only on 1\b(?!,? (?:and|every))/i, P('clickOne')),
  // where to
  r(/(?:^|[.:—,] ?)(?:once more|one more|again)\b/i, P('again')),
  r(/^not played\b/i, P('again')),
  r(/^next: /i, P('nextOther')),
  r(/\bnow: /i, P('nextOne')),
  r(/\beach hand on its own\b|\bon their own first\b/i, P('handsSep')),
  r(/\btiming check\b/i, P('check')),
  r(/\bthat is the list\b/i, P('done')),
  w(/^from memory, |^the music stage: |^from here the music\b|\bnow the (?:touch|music) too\b|^adding the (?:touch|ornaments)\b/i, P('stage')),
  w(/(?<!for |here |level )\bnow\b(?!\.|: | the (?:right|left) hand| the (?:touch|music) too| at tempo| in time)|\bmoving on\b|\bnext part\b|\bcome back\b|\bnew:|\banother passage\b|\bthe next starting point\b/i, P('nextOne')),
];

/** The count of wrong notes a line names ("7 of 212 notes wrong", "3 wrong notes", "12 of 15 notes right", "2 wrong, 1 missing"), or null. */
function wrongOf(s: string): { n: number; at: number } | null {
  let m = /\b(\d+) of (\d+) notes? right\b/i.exec(s);
  if (m) return { n: Number(m[2]) - Number(m[1]), at: m.index };
  m = /\b(\d+)(?: of \d+)? (?:notes? wrong|wrong notes?|notes? to fix)\b/i.exec(s);
  if (m) return { n: Number(m[1]), at: m.index };
  const a = /\b(\d+) wrong\b/i.exec(s);
  const b = /\b(\d+) missing\b/i.exec(s);
  return a || b ? { n: Number(a?.[1] ?? 0) + Number(b?.[1] ?? 0), at: Math.min(a?.index ?? 1e9, b?.index ?? 1e9) } : null;
}

/** The tempo of the take that comes next, when the line names it beyond doubt: the only tempo in it, or the one after "up
 *  to", "back to", "faster", "slower", "now", "then" — never the tempo just played beside another one. */
function nextTempo(s: string): { bpm: number; at: number } | null {
  const all = [...s.matchAll(/(?:♩\s*=?\s*|\btempo )(\d{2,3})\b/gi)].map((m) => ({ bpm: Number(m[1]), at: m.index, before: s.slice(0, m.index) }));
  if (!all.length) return null;
  const led = all.filter((t) => /(?:\bup to|\bback to|\bfaster:|\bslower:|\bstays at|\bon at|\bstep:|\bnext:|\bnow(?: [^.♩]*)?)\s*$/i.test(t.before));
  const past = /\b(?:clean|whole run|reached|passed)\b[^.]*(?:\bat|:)\s*$/i;
  const pick = led.length ? led[0] : all.length === 1 && !past.test(all[0].before) ? all[0] : null;
  return pick && pick.bpm >= TEMPO_MIN && pick.bpm <= TEMPO_MAX ? pick : null;
}

interface Found {
  at: number;
  say: readonly string[];
  verdict?: boolean;
  weak?: boolean;
  tempo?: boolean;
}

/** The recorded numbers: a tempo said as a piece of its own. */
const isTempo = (s: string): boolean => TEMPI.has(s);
const TEMPI = new Set(Array.from({ length: TEMPO_MAX - TEMPO_MIN + 1 }, (_, i) => tempoPhrase(TEMPO_MIN + i)));
/** Said of the take that ended, beside its verdict: a level or a mark earned, the best so far. */
const PAST: readonly string[] = [P('newLevel'), P('target'), P('limit'), P('nice'), P('great'), P('easy')];

/** The bare words of a take that was not clean. */
const NOT_YET: readonly string[] = [P('notYet'), NOT_CLEAN.en, NOT_CLEAN.en.replace(/\s*—/g, ',')];
/** A move of the take just played: said only when it comes again. */
const SAME_TAKE: readonly string[] = [P('faster'), P('slower'), P('sameTempo'), P('again'), P('backTo')];

function read(piece: string, has: (s: string) => boolean, clean: boolean): Found[] {
  const whole = forms(piece).find(has);
  if (whole !== undefined) return [{ at: 0, say: [whole], ...(isTempo(whole) ? { tempo: true } : /clean(?! tempo)|passed|not yet|almost|wrong/i.test(piece) ? { verdict: true } : {}) }];
  // (what follows "then" is not the next take: "at tempo 60, then up to 80")
  piece = piece.split(/[,.—]?\s*\bthen\b/i)[0];
  const out: Found[] = [];
  const n = wrongOf(piece);
  if (n && n.n > 0) {
    const again = /\bagain\b/i.test(piece.slice(n.at)) && !/\bagain at\b/i.test(piece);
    const said = n.n <= COUNT_MAX ? forms(countLine(n.n, 'en', again)).find(has) : undefined;
    const ok = /\bclean enough\b/i.test(piece);
    // (more than the counts recorded: its verdict alone)
    out.push({ at: n.at, say: said ? [said, ...(ok ? [PASSED.en] : [])] : [ok || clean ? PASSED.en : again ? (forms(NOT_CLEAN.en).find(has) ?? P('notYet')) : P('notYet')], verdict: true });
    if (again) piece = piece.replace(/\bagain\b/i, '     ');
  }
  for (const x of RULES) {
    const m = x.re.exec(piece);
    if (!m || (x.verdict && out.some((f) => f.verdict))) continue;
    out.push({ at: m.index, say: x.say, ...(x.verdict ? { verdict: true } : {}), ...(x.weak ? { weak: true } : {}) });
  }
  const t = nextTempo(piece);
  if (t) out.push({ at: t.at, say: [tempoPhrase(t.bpm)], tempo: true });
  return out.sort((a, b) => a.at - b.at);
}

/**
 * The recordings that say this line, in order (`has`: is there a recording of exactly this text). A piece recorded word for
 * word is said as it is; any other piece is said by the fixed words that mean the same, and its tempo. A judged take always
 * says its verdict and never comes back empty; a line with nothing to say from recordings comes back empty (it is read).
 * Always in one order, whatever the shown line's: how it went, what comes next, then its tempo ("3 wrong notes. Next one.
 * Sixty-one.").
 */
export function spokenTake(pieces: readonly string[], has: (s: string) => boolean, o: TakeVerdict = {}): string[] {
  // (nothing comes after it: "3 wrong notes, again." is "3 wrong notes.")
  const lines = o.last ? pieces.map((p) => p.replace(/\s*[—,]?\s*\bagain\b/gi, '')) : pieces;
  let found = lines.map((p) => p.trim()).filter(Boolean).flatMap((p) => read(p, has, !!o.clean));
  // (a take that did not count has no verdict: what the line says of it is said)
  if (o.almost) found = found.map((f) => (f.verdict && NOT_YET.includes(f.say[0]) ? { ...f, say: [P('almost'), ...f.say.slice(1)] } : f));
  if (o.last) found = typeof o.clean !== 'boolean' ? found : found.filter((f) => f.verdict || f.say.every((s) => PAST.includes(s)));
  else if (o.next) {
    const { again, bpm, from, value, more } = o.next;
    // (the exercise goes on: never "Next exercise")
    if (again || more) found = found.flatMap((f) => (f.say[0] !== P('nextOther') ? [f] : again ? [] : [{ ...f, say: [P('nextOne')] }]));
    if (value) found = found.filter((f) => f.verdict || !SAME_TAKE.includes(f.say[0]));
    const move: PhraseId = value ? 'nextOne' : again && typeof bpm === 'number' && from && Math.round(bpm) !== Math.round(from) ? (bpm > from ? 'faster' : 'slower') : again ? 'again' : 'nextOne';
    // the coach's number is the next take's tempo: a number read from the words never stands against it
    const num = typeof bpm === 'number' ? tempoPhrase(Math.round(bpm)) : null;
    if (num) found = found.filter((f) => !f.tempo || f.say[0] === num);
    // (the same take again is never "Next one", whatever a "now" in the line means)
    if (again) found = found.filter((f) => !(f.weak && f.say[0] === P('nextOne')));
    // (and another take is no "Faster": the tempo of a new passage or exercise is its own)
    else found = found.filter((f) => f.verdict || !SAME_TAKE.includes(f.say[0]));
    // (a level or a mark earned is how it went, not what follows; "3 wrong notes, again." says both)
    if (!found.some((f) => (!f.verdict && !f.tempo && !f.say.every((s) => PAST.includes(s))) || (f.verdict && f.say.some((s) => /\bagain\b/i.test(s))))) found.push({ at: 0, say: [P(move)] });
    if (bpm === null && !found.some((f) => f.say.includes(P('free')))) found.push({ at: 0, say: [P('free')] });
    if (num && !found.some((f) => f.tempo)) found.push({ at: 0, say: [num], tempo: true });
  }
  // one verdict: the first; "Next one." only when nothing more exact says where to
  const exact = found.some((f) => !f.verdict && !f.weak && !f.tempo && !f.say.every((s) => PAST.includes(s)));
  let said = found.some((f) => f.verdict);
  if (!said && typeof o.clean === 'boolean') {
    found.unshift({ at: 0, say: [o.clean ? PASSED.en : o.almost ? P('almost') : P('notYet')], verdict: true });
    said = true;
  }
  let one = false;
  const kept = found.filter((f) => (f.verdict ? !one && (one = true) : !(f.weak && exact)));
  // the one order: how it went, what comes next, its tempo (Array.sort is stable: each group keeps the line's own order)
  const rank = (f: Found): number => (f.verdict ? 0 : f.tempo ? 3 : f.say.every((s) => PAST.includes(s)) ? 1 : f.say[0] === P('theSpeed') ? 2.5 : 2);
  kept.sort((a, b) => rank(a) - rank(b));
  // a bare number is no line: "The speed. Sixty-seven."
  if (kept.length === 1 && kept[0].tempo) kept.unshift({ at: 0, say: [P('theSpeed')] });
  const out: string[] = [];
  for (const s of kept.flatMap((f) => f.say)) if (has(s) && !out.includes(s)) out.push(s);
  if (o.clean === false && o.again && !o.last && out.length === 1 && !/again/i.test(out[0]) && has(P('again'))) out.push(P('again'));
  // (a long line keeps its number: the next tempo is never what is cut)
  const num = kept.find((f) => f.tempo)?.say[0];
  if (out.length > SAY_MAX && num && out.indexOf(num) >= SAY_MAX) return [...out.slice(0, SAY_MAX - 1), num];
  return out.slice(0, SAY_MAX);
}

/** Does the voice say everything this piece tells (so the screen need not carry it too)? Not when it names bars, a percentage, a
 *  number of its own or an item: those are read. */
export const saidWhole = (piece: string, has: (s: string) => boolean): boolean => {
  if (forms(piece).some(has)) return true;
  if (/\bbars?\b|%|[:—] (?!♩|again|up to|a bigger)\w/i.test(piece)) return false;
  return spokenTake([piece], has).length > 0;
};

/** The lines worth having ready before a take ends: every verdict and move, the first counts of wrong notes, and the tempi
 *  around the one being played (a step up or down is said by its number). Most likely first. */
export function takeVocabulary(bpm?: number | null): string[] {
  // (the line that opens a session is the pace and the number)
  const out: string[] = [...(bpm ? [P('theSpeed'), ...tempiAround(bpm, 0)] : []), PASSED.en, NOT_CLEAN.en.replace(/\s*—/g, ',')];
  const ids: PhraseId[] = ['clean', 'notYet', 'almost', 'faster', 'slower', 'again', 'sameTempo', 'nextOne', 'nextOther', 'theSpeed', 'backTo', 'free', 'right', 'left', 'both', 'warm', 'speed', 'pulse', 'quarters', 'stage', 'handsSep', 'check', 'challenge', 'chalFollow', 'newLevel', 'target', 'nice', 'great', 'hold', 'done'];
  out.push(...ids.map(P));
  for (let n = 1; n <= 12; n++) out.push(countLine(n, 'en', true).replace(/\s*—/g, ','), countLine(n, 'en', false));
  if (bpm) out.push(...tempiAround(bpm));
  return [...new Set(out)];
}
/** The numbers a next tempo may be, nearest first. */
export function tempiAround(bpm: number, reach = 14): string[] {
  const out: string[] = [];
  for (let d = 0; d <= reach; d++) for (const b of d ? [bpm + d, bpm - d] : [bpm]) if (b >= TEMPO_MIN && b <= TEMPO_MAX) out.push(tempoPhrase(Math.round(b)));
  return out;
}
