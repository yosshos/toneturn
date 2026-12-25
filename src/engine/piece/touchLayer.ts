// SPEC-PIECE-TOUCH v0.2 (owner 2026-12-15, Q1–Q5 at their defaults): the touch a piece's level asks for, and how the piece
// coach names it. One table (§4) says which touch lines each level grades: the printed lines count toward "learned" only
// where they did before (from Level 4, the frozen W6 rule: take.ts musicLineIds), and every line of the level — the
// printed ones plus the implicit melody over the accompaniment from Level 4 — counts toward "fully learned", through the
// one add-a-layer step the ornaments already use (coach.ts addLayer). Phrase shape (L6+) and the staccato short-gap floor
// are measured in shadow only (§4 notes, §7): logged, never graded.
//
// The feedback copy rules (§6): one line, the worst failed graded line, measured against its target with the bars; never a
// bare "not yet", never "0 of"; the same line at most once per visit unless its count moved; a pass said once a visit.
// Only graded lines are shown. Pure.

import type { Hand, NoteResult, TouchLine, TouchReport } from '../drills/types';
import type { Piece } from './score';
import { MUSIC_FROM, MUSIC_GATE_FROM_LEVEL } from './stages';
import { melodyTexture } from '../drills/touch';
import { chunkDrill } from './toDrill';
import { countNoun } from '../plural';
import { AXIS_INFO, type ExprAxis } from '../drills/expr';
import { sessionsOf } from '../measureSession';
import type { PianoSubId } from '../subAreas';

type Lang = 'en' | 'he';
type T2 = { en: string; he: string };
const LRI = '⁦';
const PDI = '⁩';

/**
 * SPEC-REPERTOIRE-READING §2.8: the music layer of a piece is what its score marks — dynamics (by contrast), hairpins,
 * sudden and accent marks, staccato and slurs, the written pedal — plus the melody over the accompaniment where the piece
 * is tagged `voicing`. These are the lines that gate "learned" from Level 4 (W6, frozen).
 */
export const MUSIC_LINES: readonly string[] = ['zones', 'hair', 'subito', 'accents', 'stac', 'slur', 'pedal'];
export const musicLineIds = (voicing: boolean): readonly string[] => (voicing ? [...MUSIC_LINES, 'melody', 'voicing'] : MUSIC_LINES);

/** §4 the printed lines each level grades: L0 f/p contrast, staccato, slurs, accents; L1 + hairpins; L2 + sudden marks
 *  (pp, subito); L3 + the written pedal; from L4 every printed line. An unknown level grades every printed line (as before). */
const PRINTED_BY_LEVEL: readonly (readonly string[])[] = [
  ['zones', 'stac', 'slur', 'accents'],
  ['zones', 'hair', 'stac', 'slur', 'accents'],
  ['zones', 'hair', 'subito', 'stac', 'slur', 'accents'],
  MUSIC_LINES,
];
export function printedLines(level: number | null | undefined): readonly string[] {
  if (typeof level !== 'number' || level >= PRINTED_BY_LEVEL.length - 1) return MUSIC_LINES;
  return PRINTED_BY_LEVEL[Math.max(0, Math.floor(level))];
}

/** §4 the implicit melody over the accompaniment (an untagged piece, from Level 4): the share of bars it must hold. */
export function melodyNeed(level: number): number {
  return level >= 8 ? 0.8 : level >= 6 ? 0.75 : 0.6;
}

export interface LevelLines {
  /** The lines that count toward "learned" — from Level 4 the frozen W6 set; below it nothing gates "learned" and these
   *  are the music stage's own lines (its two good reps). */
  learn: readonly string[];
  /** Every line of the level: the "fully learned" set (RepLog.tOk). */
  full: readonly string[];
  /** The implicit lines among them (never part of "learned"). */
  implicit: readonly string[];
}
/** §4: what a piece of this level grades. `voicing`: the piece is tagged `voicing` (melody and voicing printed, as today). */
export function levelLines(level: number | null | undefined, voicing: boolean): LevelLines {
  const lv = typeof level === 'number' ? level : null;
  const gates = lv !== null && lv >= MUSIC_GATE_FROM_LEVEL;
  const learn = gates ? musicLineIds(voicing) : [...printedLines(lv), ...(voicing ? ['melody', 'voicing'] : [])];
  const implicit = lv !== null && lv >= MUSIC_GATE_FROM_LEVEL && !voicing ? ['melody'] : [];
  // L8: different dynamics per hand where printed (the hands' own dynamics line)
  const extra = lv !== null && lv >= 8 ? ['hands-dyn'] : [];
  return { learn, full: [...learn, ...implicit, ...extra], implicit };
}

export interface TouchVerdict {
  /** The lines this level grades, as judged (the implicit melody re-judged at the level's share). */
  lines: TouchLine[];
  /** Every "learned" line passed (the music stage's good rep). */
  learnOk: boolean;
  /** Every line of the level passed (fully learned: RepLog.tOk). */
  fullOk: boolean;
  /** The worst failed graded line (the first failed one), when any. */
  worst?: TouchLine;
}
/** §4: a take's touch against its level. No report: nothing graded (both verdicts pass). */
export function touchVerdict(t: TouchReport | undefined, level: number | null | undefined, voicing: boolean): TouchVerdict {
  const ll = levelLines(level, voicing);
  const lines = (t?.lines ?? [])
    .filter((l) => ll.full.includes(l.id))
    .map((l) => {
      if (l.id !== 'melody' || !ll.implicit.includes('melody') || !l.n || typeof level !== 'number') return l;
      // the implicit melody line, judged at the level's share of bars (§4; touch.ts judges the tagged one at 75 %)
      const ok = l.n.of > 0 && l.n.ok / l.n.of >= melodyNeed(level) - 1e-9;
      return ok === l.ok ? l : { ...l, ok };
    });
  const failed = (ids: readonly string[]) => lines.filter((l) => !l.ok && ids.includes(l.id));
  const worst = lines.find((l) => !l.ok);
  return { lines, learnOk: !failed(ll.learn).length, fullOk: !failed(ll.full).length, ...(worst ? { worst } : {}) };
}

/** The piece bar of a take beat (`from`: the take's first bar). */
export function barOfBeat(p: Pick<Piece, 'bars'>, from: number, beat: number): number {
  const abs = beat + (p.bars[from]?.start ?? 0);
  const i = p.bars.findIndex((b) => abs >= b.start - 1e-6 && abs < b.start + b.beats - 1e-6);
  return i >= 0 ? i : from;
}
/** A failed line's bars (piece indexes, first and last), from its missed notes' beats. */
export function lineBars(p: Pick<Piece, 'bars'>, from: number, l: Pick<TouchLine, 'at'>): [number, number] | null {
  if (!l.at?.length) return null;
  const bs = l.at.map((b) => barOfBeat(p, from, b));
  return [Math.min(...bs), Math.max(...bs)];
}
/** One failed line of a whole run, kept on the log (RepLog.tf): its id, hand and bars (piece indexes). */
export interface TouchFail {
  id: string;
  h?: Hand;
  from: number;
  to: number;
}
export function touchFails(p: Pick<Piece, 'bars'>, from: number, v: TouchVerdict, map?: readonly number[]): TouchFail[] {
  return v.lines
    .filter((l) => !l.ok)
    .map((l) => {
      const b = lineBars(p, from, l) ?? [from, from];
      const m = (x: number) => (map ? (map[x] ?? x) : x);
      return { id: l.id, ...(l.hand ? { h: l.hand } : {}), from: m(b[0]), to: m(b[1]) };
    });
}

// ---------------------------------------------------------------- the touch layer of a piece

/** §4: the piece's touch items at its level — the line ids its score holds, and the bars they sit in (piece indexes).
 *  Empty: the piece has no touch layer (below Level 4 with no printed marks; one mark only, as before). */
export function touchItems(p: Piece, level: number | null | undefined, voicing: boolean): { ids: string[]; bars: number[] } {
  const ll = levelLines(level, voicing);
  const ids = new Set<string>();
  const bars = new Set<number>();
  const has = (id: string) => ll.full.includes(id);
  for (const n of p.notes) {
    const got: string[] = [];
    if (n.dyn && has('zones')) got.push('zones');
    if (n.hair && has('hair')) got.push('hair');
    if (n.sub && has('subito')) got.push('subito');
    if (n.accent && has('accents')) got.push('accents');
    if (n.staccato && has('stac')) got.push('stac');
    if (n.slur !== undefined && has('slur')) got.push('slur');
    for (const g of got) ids.add(g);
    if (got.length) bars.add(n.bar);
  }
  if (has('pedal'))
    for (const x of p.pedal ?? []) {
      const b = p.bars.findIndex((bb) => x.start >= bb.start - 1e-6 && x.start < bb.start + bb.beats - 1e-6);
      if (b >= 0) {
        ids.add('pedal');
        bars.add(b);
      }
    }
  // the melody over the accompaniment: tagged (printed, as today) or implicit from Level 4, where the texture has one
  if ((has('melody') || has('voicing')) && p.bars.length) {
    const d = chunkDrill(p, 'touch', 0, p.bars.length - 1, 60);
    const tx = melodyTexture(d);
    if (tx) {
      ids.add('melody');
      for (const i of tx.mel) bars.add(barOfBeat(p, 0, d.notes[i].beat));
    }
  }
  return { ids: [...ids], bars: [...bars].sort((a, b) => a - b) };
}

// ---------------------------------------------------------------- Touch evidence (SPEC-EVIDENCE-RULE §1.2, §2)

/** The expression axis a touch line shows (its Touch sub-area is the axis's, expr.ts AXIS_INFO): the dynamics lines, the
 *  accents, the lengths, the pedal, the melody over the accompaniment. */
const LINE_AXIS: Readonly<Record<string, ExprAxis>> = { zones: 'loud', hair: 'loud', subito: 'loud', 'hands-dyn': 'loud', accents: 'accent', stac: 'artic', slur: 'artic', pedal: 'pedal', melody: 'balance', voicing: 'balance' };
/** The Touch sub-area a touch line counts in, or null (a line no Touch sub-area holds). */
export const touchLineSub = (id: string): PianoSubId | null => (LINE_AXIS[id] ? AXIS_INFO[LINE_AXIS[id]].sub : null);
/** The axis a sub-area's piece cell is keyed by (the first line axis of that sub-area). */
export function touchSubAxis(sub: PianoSubId): ExprAxis | null {
  for (const a of Object.values(LINE_AXIS)) if (AXIS_INFO[a].sub === sub) return a;
  return null;
}

/** What the evidence reads of a plan: its target and its takes. */
export interface EvidencePlan {
  target: number;
  log: readonly { at: string; tempo: number; clean: boolean; tOk?: boolean; fc?: boolean }[];
}
/** §1.2 (b): a take is Touch evidence when it is clean and every touch line of the piece's level passed on it (RepLog.tOk,
 *  MIDI only), in the music stage or a whole run — at or above the music stage's share of the target (stages.ts
 *  MUSIC_FROM, the stage's own bound; a whole run at the target is above it). A first-contact read never counts. */
export const isTouchEvidence = (plan: Pick<EvidencePlan, 'target'>, e: EvidencePlan['log'][number]): boolean => e.tOk === true && e.clean && !e.fc && e.tempo >= MUSIC_FROM * plan.target - 1e-9;
/**
 * §2: the piece's Touch evidence entries — one per session (the sessions of every take of the piece, a new one after
 * ≥ COLD_GAP_H without a take: measureSession.ts) that held an evidence take, at that take's time (ms). Pure.
 */
export function touchEvidence(plan: EvidencePlan): number[] {
  const out: number[] = [];
  for (const s of sessionsOf(plan.log)) {
    const hit = s.find((e) => isTouchEvidence(plan, e));
    const at = hit ? Date.parse(hit.at) : NaN;
    if (Number.isFinite(at)) out.push(at);
  }
  return out;
}

// ---------------------------------------------------------------- copy (§6)

const passNeed = (n: number, share = 0.8) => Math.ceil(share * n - 1e-9);
const iso = (s: string) => `${LRI}${s}${PDI}`;
/** "bars 3–6" / "בתיבות 3–6" (the range in its own isolate in Hebrew; `in`: with the Hebrew "in" prefix). */
export function barsText(p: Pick<Piece, 'bars'>, from: number, to: number, lang: Lang, inPrefix = false): string {
  const a = p.bars[from]?.number ?? String(from + 1);
  const b = p.bars[to]?.number ?? String(to + 1);
  if (lang === 'en') return from === to ? `bar ${a}` : `bars ${a}–${b}`;
  const w = from === to ? 'תיבה' : 'תיבות';
  return `${inPrefix ? 'ב' : ''}${w} ${iso(from === to ? a : `${a}–${b}`)}`;
}
const HAND: Record<Hand, T2> = { L: { en: 'left-hand', he: 'ביד שמאל' }, R: { en: 'right-hand', he: 'ביד ימין' } };
const capFirst = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** A line's name with its hand: "Left-hand staccato" / "סטקטו ביד שמאל". */
function lineName(id: string, h: Hand | undefined, lang: Lang): string {
  const he = lang === 'he';
  const base: Record<string, T2> = { stac: { en: 'staccato', he: 'סטקטו' }, slur: { en: 'slurs', he: 'לגאטו' }, accents: { en: 'accents', he: 'הדגשים' } };
  const b = base[id];
  if (!b) return '';
  if (!h) return he ? b.he : capFirst(b.en);
  return he ? `${b.he} ${HAND[h].he}` : `${capFirst(HAND[h].en)} ${b.en}`;
}

/**
 * §6.1–§6.3: the one feedback line for a graded touch line — measured against its target, with the bars; a pass said in
 * a few words. `p`/`from`: the piece and the take's first bar (the line's beats are the take's). `level`: the share the
 * implicit melody needs.
 */
export function touchFeedback(l: TouchLine, p: Pick<Piece, 'bars'>, from: number, lang: Lang, level?: number | null): string {
  const he = lang === 'he';
  const name = lineName(l.id, l.hand, lang);
  if (l.ok) {
    if (l.id === 'stac') return he ? `${name}: במקום.` : `The ${l.hand ? name.toLowerCase() : 'staccato'} is there.`;
    if (l.id === 'slur') return he ? `${name}: מחובר.` : `The ${l.hand ? name.toLowerCase() : 'slurs'} are joined.`;
    if (l.id === 'melody') return he ? 'המנגינה מעל הליווי.' : 'The melody is above the accompaniment.';
    return `${l.text[lang]}.`;
  }
  const b = lineBars(p, from, l);
  const n = l.n;
  if (l.id === 'stac' && n) {
    const need = passNeed(n.of);
    if (n.ok > 0) return he ? `${name}: ${n.ok} מתוך ${n.of} קצרים${b ? `, ${barsText(p, b[0], b[1], 'he', true)} מוחזקים` : ''}; היעד ${need} מתוך ${n.of}.` : `${name}: ${n.ok} of ${n.of} short${b ? `, ${barsText(p, b[0], b[1], 'en')} held` : ''}; aim ${need} of ${n.of}.`;
    return he ? `${name}: ${b ? `הנקודות ${barsText(p, b[0], b[1], 'he', true)} הוחזקו` : `כל הנקודות הוחזקו`}; היעד: לשחרר כל אחת אחרי חצי מהתו.` : `${name}: ${b ? `the dots in ${barsText(p, b[0], b[1], 'en')} were held` : `every dot was held`}; aim: lift each one half way.`;
  }
  if (l.id === 'slur' && n) {
    const need = passNeed(n.of);
    if (n.ok > 0) return he ? `${name}: ${n.ok} מתוך ${n.of} מחוברים${b ? `, רווחים ${barsText(p, b[0], b[1], 'he', true)}` : ''}; היעד ${need} מתוך ${n.of}.` : `${name}: ${n.ok} of ${n.of} joined${b ? `, gaps in ${barsText(p, b[0], b[1], 'en')}` : ''}; aim ${need} of ${n.of}.`;
    return he ? `${name}: ${b ? `רווחים ${barsText(p, b[0], b[1], 'he', true)}` : `רווחים בכל ${n.of} החיבורים`}; היעד: להחזיק כל צליל עד שהבא נשמע.` : `${name}: ${b ? `gaps in ${barsText(p, b[0], b[1], 'en')}` : `gaps in all ${n.of} joins`}; aim: hold each note until the next sounds.`;
  }
  if (l.id === 'melody' && n) {
    const share = typeof level === 'number' && level >= MUSIC_GATE_FROM_LEVEL ? melodyNeed(level) : 0.75;
    const need = passNeed(n.of, share);
    if (n.ok > 0) return he ? `המנגינה מעל הליווי: ${n.ok} מתוך ${countNoun(n.of, 'תיבות', 'he')}${b ? `, ${barsText(p, b[0], b[1], 'he', true)} באותה עוצמה` : ''}; היעד ${need} מתוך ${n.of}.` : `Melody above the accompaniment: ${n.ok} of ${countNoun(n.of, 'bars', 'en')}${b ? `, ${barsText(p, b[0], b[1], 'en')} level with it` : ''}; aim ${need} of ${n.of}.`;
    return he ? `המנגינה הייתה בעוצמת הליווי ${b ? barsText(p, b[0], b[1], 'he', true) : `בכל התיבות`}; היעד: המנגינה מעליו.` : `The melody sat level with the accompaniment in ${b ? barsText(p, b[0], b[1], 'en') : `every bar`}; aim: the melody above.`;
  }
  // the other printed lines: their own measured text, where, and the aim (never a bare "not yet")
  const where = b ? (he ? `, ${barsText(p, b[0], b[1], 'he', true)}` : `, ${barsText(p, b[0], b[1], 'en')}`) : '';
  const aim = l.aim ? (he ? `; היעד: ${l.aim.he}` : `; aim: ${l.aim.en}`) : l.why ? ` (${l.why[lang].replace(/\.$/, '')})` : '';
  return `${l.text[lang]}${where}${aim}.`;
}

/** The dynamic marks said in plain words. */
const DYN_WORD: Record<string, T2> = {
  ppp: { en: 'very soft', he: 'רך מאוד' },
  pp: { en: 'very soft', he: 'רך מאוד' },
  p: { en: 'soft', he: 'רך' },
  mp: { en: 'fairly soft', he: 'רך למדי' },
  mf: { en: 'fairly loud', he: 'חזק למדי' },
  f: { en: 'loud', he: 'חזק' },
  ff: { en: 'very loud', he: 'חזק מאוד' },
  fff: { en: 'very loud', he: 'חזק מאוד' },
};
const dynWord = (d: string, lang: Lang): string => (DYN_WORD[d]?.[lang] ?? d);
/** A bar label from the measured text ("Bars 13–16" / "תיבות 13–16"), the range in its own isolate in Hebrew. */
const placeOf = (where: string, lang: Lang): string => {
  if (lang === 'en') return where;
  const m = /^(תיבה|תיבות) (.+)$/.exec(where);
  return m ? `${m[1]} ${iso(m[2])}` : where;
};

/**
 * One failed touch line in plain words, from what it measured: where, what was marked and what came out. The dynamics lines are
 * said as the music says them ("Bars 13–16 are marked soft and came out loud"); every other line keeps its own measured words and
 * the bars of its missed notes. Never an aim in numbers (the result line is read in a breath).
 */
export function plainTouchMiss(l: TouchLine, p: Pick<Piece, 'bars'>, from: number, lang: Lang): string {
  const he = lang === 'he';
  // (the measured step of a contrast, "(step 0)", is the grader's number, not words for the player)
  const text = l.text[lang].replace(/\.$/, '').replace(/\s*\((?:step|מדרגה) \d+\)$/, '');
  if (l.id === 'zones') {
    // "Bars 13–16: p played f" · "Bars 7–8: the pp was not softer than the p before it"
    const m = he ? /^(?:(.+?): )?(\S+) נוגן (\S+)$/.exec(text) : /^(?:(.+?): )?(\w+) played (\w+)$/.exec(text);
    if (m && DYN_WORD[m[2]] && DYN_WORD[m[3]]) {
      const [, where, want, got] = m;
      const w = where ? placeOf(where, lang) : he ? 'היצירה' : 'The passage';
      const are = he ? 'כתובות' : 'are';
      return he ? `${w} ${are} ${dynWord(want, 'he')} (${want}) ויצאו ${dynWord(got, 'he')} (${got}).` : `${w} ${where && /^Bars /.test(where) ? 'are' : 'is'} marked ${dynWord(want, 'en')} (${want}) and came out ${dynWord(got, 'en')} (${got}).`;
    }
    const s = he ? /^(.+?): ה־(\S+) לא היה (רך|חזק) יותר מה־(\S+) שלפניו$/.exec(text) : /^(.+?): the (\w+) was not (softer|louder) than the (\w+) before it$/.exec(text);
    if (s) {
      const [, where, want, dir, before] = s;
      const soft = dir === 'softer' || dir === 'רך';
      return he
        ? `${placeOf(where, 'he')} כתובות ${soft ? 'רכות' : 'חזקות'} יותר (${want} אחרי ${before}) ויצאו באותה עוצמה.`
        : `${where} ${/^Bars /.test(where) ? 'are' : 'is'} marked ${soft ? 'softer' : 'louder'} (${want} after ${before}) and came out no ${soft ? 'softer' : 'louder'}.`;
    }
  }
  // the counted lines say their own bars and counts (touchFeedback); the aim that follows is cut: a number to reach is for the practice, not the result
  if (l.id === 'stac' || l.id === 'slur' || l.id === 'melody') return `${touchFeedback(l, p, from, lang).replace(he ? /; היעד.*$/ : /; aim.*$/, '').replace(/\.$/, '')}.`;
  const bars = lineBars(p, from, l);
  // (a line that already names its bars says them once)
  const named = /(?:Bars? |תיבות? )\S/.test(text);
  return `${text}${bars && !named ? (he ? `, ${barsText(p, bars[0], bars[1], 'he', true)}` : `, ${barsText(p, bars[0], bars[1], 'en')}`) : ''}.`;
}

/**
 * The result line of a clean take whose touch missed (hostile review, finding 1): the notes were right, and the graders also
 * measured the dynamics and the touch the level asks for. Names the worst line that failed and where. Only what was measured:
 * a pedal that left no trace in the take (never pressed or lifted) may be a keyboard without one, so it is not named, and the
 * lengths only when the take counted notes held (`lengths`, the key-up of real MIDI). Null when nothing failed. Never a verdict.
 */
export function touchMissLine(t: TouchReport | undefined, level: number | null | undefined, voicing: boolean, p: Pick<Piece, 'bars'>, from: number): T2 | null {
  if (!t) return null;
  const seenPedal = !!t.pedal?.some((c) => c.ok || (c.why !== 'no-up' && c.why !== 'no-down'));
  const measured = (l: TouchLine): boolean => {
    if (l.id === 'pedal' || l.id === 'blur') return seenPedal;
    if (l.id === 'lengths') return !!t.lengths && t.lengths.long >= 2;
    if (l.id === 'release') return !!t.lengths && t.lengths.rests >= 1;
    return true;
  };
  const w = touchVerdict(t, level, voicing).lines.find((l) => !l.ok && measured(l));
  if (!w) return null;
  const say = (lang: Lang) => `${lang === 'he' ? 'הצלילים נכונים.' : 'The notes are right.'} ${plainTouchMiss(w, p, from, lang)}`;
  return { en: say('en'), he: say('he') };
}

/** §6.7 / §3 stages 2–4: a gross articulation miss (under half the dots short, or under half the slurred notes joined) —
 *  named, never graded. */
export const GROSS_SHARE = 0.5;
export function grossLine(t: TouchReport | undefined, lang: Lang): { id: 'stac' | 'slur'; text: string } | null {
  const he = lang === 'he';
  for (const id of ['stac', 'slur'] as const) {
    const l = t?.lines.find((x) => x.id === id);
    if (!l?.n || l.n.of < 2 || l.n.ok / l.n.of >= GROSS_SHARE - 1e-9) continue;
    const h = l.hand ? HAND[l.hand] : null;
    if (id === 'stac') return { id, text: he ? `הנקודות${h ? ` ${h.he}` : ''} ארוכות. לשחרר אותן קצר.` : `The ${h ? `${h.en} ` : ''}dots are long. Lift them short.` };
    return { id, text: he ? `בלגאטו${h ? ` ${h.he}` : ''} יש רווחים. לחבר את הצלילים.` : `The ${h ? `${h.en} ` : ''}slurs have gaps. Join the notes.` };
  }
  return null;
}
/** §3 the opening line of stages 2–4 on bars with motion marks: they are watched, checked later. Null without them. */
export function watchLine(p: Pick<Piece, 'notes'>, from: number, to: number, lang: Lang): string | null {
  const ns = p.notes.filter((n) => n.bar >= from && n.bar <= to);
  const he = lang === 'he';
  if (ns.some((n) => n.staccato)) return he ? 'שימו לב לנקודות הסטקטו; את המגע נבדוק אחר כך.' : 'Watch the staccato dots; we check the touch later.';
  if (ns.some((n) => n.slur !== undefined)) return he ? 'שימו לב לקשתות הלגאטו; את המגע נבדוק אחר כך.' : 'Watch the slurs; we check the touch later.';
  return null;
}
/** §6.5: below Level 4 the music stage says what its touch counts for (an unknown level: nothing claimed). */
export function musicStageLine(level: number | null | undefined, lang: Lang): string | null {
  if (typeof level !== 'number' || level >= MUSIC_GATE_FROM_LEVEL) return null;
  return lang === 'he' ? 'עכשיו גם המגע. הוא נחשב ל"נלמדה במלואה", לא ל"נלמדה".' : 'Now the touch too. It counts for Fully learned, not for Learned.';
}

// ---------------------------------------------------------------- faded frequency (§6.4)

/** What the visit has said: the visit's bars and the line keys shown in it. */
export interface TouchSaid {
  visit: string;
  said: string[];
}
/** A line's key: its id, pass or miss, and its measured count (a moved count is a new line). */
export const lineKey = (l: Pick<TouchLine, 'id' | 'ok' | 'n'>): string => `${l.id}:${l.ok ? 'ok' : 'miss'}${l.n && !l.ok ? `:${l.n.ok}/${l.n.of}` : ''}`;
/**
 * §6.4 (guidance hypothesis): the same line is shown at most once per visit — a failed line again only when its count
 * moved, a pass once (when it first passes). `visit`: the take's bars; a new visit starts the record over. Pure.
 */
export function fadeTouch(prev: TouchSaid | null, visit: string, l: Pick<TouchLine, 'id' | 'ok' | 'n'> | null): { show: boolean; said: TouchSaid } {
  const base = prev && prev.visit === visit ? prev : { visit, said: [] };
  if (!l) return { show: false, said: base };
  const k = lineKey(l);
  if (base.said.includes(k)) return { show: false, said: base };
  return { show: true, said: { visit, said: [...base.said, k] } };
}

// ---------------------------------------------------------------- shadow (§4 phrase shape, §7 staccato floor)

/** The closing bar of each phrase in bars `from`–`to`: a slur's last bar (plan.phraseEnds), a bar before a section start. */
export function phraseEndBars(p: Pick<Piece, 'bars'>, phraseEnds: readonly number[] | undefined, from: number, to: number): number[] {
  const ends = new Set<number>(phraseEnds ?? []);
  p.bars.forEach((b, i) => {
    if (b.boundary && i > 0) ends.add(i - 1);
  });
  return [...ends].filter((i) => i >= from && i <= to).sort((a, b) => a - b);
}
/** §4 phrase shape (L6+, SHADOW until the 2027-01-08 review, Q4): at each phrase end the closing bar's median velocity sits
 *  below the phrase's peak bar by ≥ max(6, 0.08 × span); `ok` of `of` phrase ends (a phrase of ≥ 2 bars). Never graded. */
export function phraseShape(p: Pick<Piece, 'bars'>, from: number, ends: readonly number[], per: readonly NoteResult[], span: number): { ok: number; of: number } | null {
  const vel = new Map<number, number[]>();
  for (const r of per) {
    if (!r.played) continue;
    const b = barOfBeat(p, from, r.exp.beat);
    vel.set(b, [...(vel.get(b) ?? []), r.played.vel]);
  }
  const med = (xs: number[]) => {
    const s = [...xs].sort((a, b) => a - b);
    return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
  };
  const need = Math.max(6, 0.08 * span);
  let ok = 0;
  let of = 0;
  let start = from;
  for (const e of ends) {
    const bars = [];
    for (let b = start; b <= e; b++) if (vel.get(b)?.length) bars.push(b);
    start = e + 1;
    if (bars.length < 2 || !bars.includes(e)) continue;
    of++;
    const peak = Math.max(...bars.map((b) => med(vel.get(b)!)));
    if (peak - med(vel.get(e)!) >= need) ok++;
  }
  return of ? { ok, of } : null;
}
/** The take's touch shadow for the detail row (`ax.m`): the staccato both ways, the phrase shape. Null when neither. */
export function touchShadow(t: TouchReport | undefined, shape: { ok: number; of: number } | null): { stac?: [number, number, number]; ph?: [number, number] } | null {
  const sf = t?.stacFloor;
  if (!sf && !shape) return null;
  return { ...(sf ? { stac: [sf.n, sf.live, sf.floor] as [number, number, number] } : {}), ...(shape ? { ph: [shape.ok, shape.of] as [number, number] } : {}) };
}

// ---------------------------------------------------------------- the second mark's status line (§5)

/** A status line part: text, or a range / Latin word that goes in its own isolate (<bdi>). */
export type StatusSeg = string | { iso: string };
const NAME: Record<string, T2> = {
  zones: { en: 'the dynamics', he: 'הדינמיקה' },
  hair: { en: 'the dynamics', he: 'הדינמיקה' },
  subito: { en: 'the dynamics', he: 'הדינמיקה' },
  'hands-dyn': { en: 'the dynamics', he: 'הדינמיקה' },
  stac: { en: 'the staccato', he: 'הסטקטו' },
  slur: { en: 'the slurs', he: 'הלגאטו' },
  accents: { en: 'the accents', he: 'ההדגשים' },
  pedal: { en: 'the pedal', he: 'הפדל' },
  melody: { en: 'the melody above the accompaniment', he: 'המנגינה מעל הליווי' },
  voicing: { en: 'the melody above the accompaniment', he: 'המנגינה מעל הליווי' },
};
const nameOf = (id: string, lang: Lang, h?: Hand): string => {
  const n = NAME[id]?.[lang] ?? (lang === 'he' ? 'המגע' : 'the touch');
  if (!h || !['stac', 'slur', 'accents'].includes(id)) return n;
  return lang === 'he' ? `${n} ${HAND[h].he}` : n.replace(/^the /, `the ${HAND[h].en} `);
};
/** "A and B", "A, B and C" (Hebrew: the conjunction joins the last word). */
function andList(xs: string[], lang: Lang): string {
  if (xs.length <= 1) return xs[0] ?? '';
  const head = xs.slice(0, -1).join(', ');
  return lang === 'he' ? `${head} ו${xs[xs.length - 1]}` : `${head} and ${xs[xs.length - 1]}`;
}
interface StatusPlan {
  done: boolean;
  target: number;
  full?: unknown;
  touch?: { ids: string[]; bars: number[] };
  bps?: { orn?: { bars: number[] } };
  log: readonly { from?: number; to?: number; tempo: number; tOk?: boolean; tf?: readonly TouchFail[] }[];
}
/**
 * §5 what the second mark still needs, in one line after "Fully learned:" — never a bare "not yet". The ornaments; the touch
 * named from the last whole run at the target that graded it (its first failed line with its hand and bars, the others by
 * name), else from the piece's touch items; on the microphone, that the touch is checked on a MIDI keyboard. Null when
 * the mark is earned or the piece has no layer for it.
 */
export function secondMarkOpen(plan: StatusPlan, p: Pick<Piece, 'bars'>, lang: Lang, midi: boolean): StatusSeg[] | null {
  if (plan.full) return null;
  const orn = !!plan.bps?.orn?.bars.length;
  const touch = !!plan.touch?.bars.length;
  if (!orn && !touch) return null;
  const he = lang === 'he';
  const ornW = he ? 'הקישוטים' : 'the ornaments';
  if (!touch) return [`${ornW}.`];
  if (!midi) return [orn ? `${ornW}; ` : '', he ? 'המגע נבדק במקלדת ' : 'the touch is checked on a ', { iso: 'MIDI' }, he ? '.' : ' keyboard.'].filter((x) => x !== '');
  const end = p.bars.length - 1;
  const run = [...plan.log].reverse().find((x) => x.tOk !== undefined && x.from === 0 && (x.to ?? -1) >= end && x.tempo >= plan.target);
  const segs: StatusSeg[] = [];
  if (run && run.tOk === false && run.tf?.length) {
    const f = run.tf[0];
    const rest = [...new Set(run.tf.slice(1).map((x) => nameOf(x.id, lang)))].filter((n) => n !== nameOf(f.id, lang)).slice(0, 2);
    const a = p.bars[f.from]?.number ?? String(f.from + 1);
    const b = p.bars[f.to]?.number ?? String(f.to + 1);
    const first = nameOf(f.id, lang, f.h);
    segs.push(`${orn ? `${ornW}${he ? ', ' : ', '}` : ''}${first}, ${f.from === f.to ? (he ? 'תיבה' : 'bar') : he ? 'תיבות' : 'bars'} `, { iso: f.from === f.to ? a : `${a}–${b}` });
    if (rest.length) segs.push(he ? `, ו${andList(rest, lang)}` : `, and ${andList(rest, lang)}`);
    segs.push('.');
    return segs;
  }
  const names = [...new Set((plan.touch?.ids ?? []).map((id) => nameOf(id, lang)))].slice(0, 3);
  return [`${andList([...(orn ? [ornW] : []), ...names], lang)}.`];
}
