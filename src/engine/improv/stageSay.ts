// What an improvisation take says when it did not pass (owner report 2026-12-22: "it is not clear what it wants" — a take with
// only the left hand was told "Rule broken: Inside the changes (0/1)", one that improvised through the rests "Play / rest
// pattern kept in 4 of 8 bars"). One line names what happened and what to do, with the bars; the bars are marked on the
// result's chart. The verdict and its factors are the grader's (analyze.ts, stageMeasure.ts) and are only read here.
//   • no notes above the split: silent ("No right-hand notes. Improvise in bars 1–2 and 5–6."), never a broken rule card;
//   • notes under the split (they count as the left hand): said so, with where the right hand starts;
//   • notes in the rest bars / empty bars: the bars by number;
//   • a rule card: how much was kept, where it was missed, and the rule in its own words.
// Pure.

import type { Drill, PlayedNote } from '../drills/types';
import { restsAllowed, type StageMeasure } from './stageMeasure';
import { playRestBars } from '../phraseOrg';
import { RULE_CARDS } from '../ruleCards';
import { lickById } from '../licks';
import { FSI, isoLatin, LRI, PDI } from '../drills/isoLatin';
import { countNoun } from '../plural';
import { NOTE_NAMES } from '../keyNames';
import { TODAY_CARD, todayLickView } from './namedLick';

type T2 = { en: string; he: string };

export interface StageSay {
  /** What happened and what to do (whole sentences, no final full stop: callers join lines). */
  line: T2;
  /** The target alone, a few words. */
  aim: T2;
  /** The bars it is about (from 1), marked on the result's chart. */
  bars: number[];
}

/** What the grader hands over (analyze.ts): the worst factor by its id, and the measures it came from. */
export interface SayInput {
  bpm: number;
  played: readonly PlayedNote[];
  stage: StageMeasure;
  /** The factor the verdict turned on. */
  worst: { id?: string; card?: string; /** The errors of the written notes (verdict/count.ts). */ notes?: true; en: string; he: string; aim?: T2 } | null;
  checks: readonly { card: string; ok: number; total: number; pass: boolean; bars?: number[] }[];
  /** The play / rest pattern missed its share. */
  playRestMiss: boolean;
}

const EPS = 1e-6;
const ltr = (s: string | number) => `${LRI}${s}${PDI}`;

/** Bars as runs: 3, 4, 7, 8 = 3–4 and 7–8. */
export function barRuns(bars: readonly number[]): [number, number][] {
  const out: [number, number][] = [];
  for (const b of [...new Set(bars)].sort((a, z) => a - z)) {
    const last = out[out.length - 1];
    if (last && b === last[1] + 1) last[1] = b;
    else out.push([b, b]);
  }
  return out;
}
const runs = (bars: readonly number[]): string[] => barRuns(bars).map(([a, b]) => (a === b ? `${a}` : `${a}–${b}`));
const joinEn = (xs: string[]) => (xs.length < 2 ? (xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
const joinHe = (xs: string[]) => (xs.length < 2 ? xs.map(ltr).join('') : `${xs.slice(0, -1).map(ltr).join(', ')} ו־${ltr(xs[xs.length - 1])}`);
/** "bars 1–2 and 5–6" / "תיבות 1–2 ו־5–6" (one bar: "bar 3" / "תיבה 3"). */
export function barsText(bars: readonly number[]): T2 {
  const xs = runs(bars);
  const one = new Set(bars).size === 1;
  return { en: `${one ? 'bar' : 'bars'} ${joinEn(xs)}`, he: `${one ? 'תיבה' : 'תיבות'} ${joinHe(xs)}` };
}

/** The bars of the take (from 1) the learner improvises in: the windows, without the bars the pattern rests. */
export function improviseBars(d: Drill): number[] {
  const g = d.goal.stage;
  if (!g) return [];
  const meter = d.meter || 4;
  const pr = d.goal.playRest;
  const out: number[] = [];
  for (const [a, z] of g.windows) for (let b = Math.round(a / meter); b * meter < z - EPS; b++) if (!pr || b % (pr.play + pr.rest) < pr.play) out.push(b + 1);
  return [...new Set(out)];
}
/** Where to improvise, for a sentence: "in every bar", or the bars. */
export function whereText(d: Drill): T2 {
  const bars = improviseBars(d);
  const all = Math.round(d.beats / (d.meter || 4));
  if (bars.length >= all) return { en: 'in every bar', he: 'בכל תיבה' };
  // a long form names its pattern once: the bars of a repeating window would fill two lines
  if (barRuns(bars).length > 4) return { en: 'in your bars', he: 'בתיבות שלכם' };
  const t = barsText(bars);
  return { en: `in ${t.en}`, he: `ב${t.he}` };
}

/** The split as a name: middle C, or the note with its octave. */
export function splitName(split: number): T2 {
  if (split === 60) return { en: 'middle C', he: 'דו האמצעי' };
  const n = `${NOTE_NAMES[split % 12]}${Math.floor(split / 12) - 1}`;
  return { en: n, he: ltr(n) };
}

/** The bars (from 1) with notes under the split that the written left hand did not ask for: each written left-hand note
 *  takes one played note of its name near its beat; what is left was meant as the line (a free left hand: not judged). */
export function underSplitBars(d: Drill, bpm: number, played: readonly PlayedNote[]): number[] {
  const g = d.goal.stage;
  if (!g || g.split === undefined || g.lhFree) return [];
  const beatMs = 60000 / Math.max(1, bpm);
  const meter = d.meter || 4;
  const lh = d.notes.filter((n) => n.hand === 'L').map((n) => ({ beat: n.beat, pc: n.pitch % 12, used: false }));
  const low: number[] = [];
  for (const p of [...played].sort((a, b) => a.on - b.on)) {
    if (p.pitch >= g.split) continue;
    const beat = p.on / beatMs;
    const w = lh.find((n) => !n.used && n.pc === p.pitch % 12 && Math.abs(n.beat - beat) <= 0.5);
    if (w) w.used = true;
    else low.push(Math.floor((beat + 0.15) / meter) + 1);
  }
  // one or two stray notes are a slip of the left hand, not a line
  return low.length >= 3 ? [...new Set(low)].filter((b) => b >= 1) : [];
}

const share = (id: string, own?: Record<string, number>): string => `${Math.round((own?.[id] ?? RULE_CARDS[id]?.pass ?? 0.8) * 100)}%`;
const noStop = (s: string) => s.trim().replace(/[.]$/, '');

/** The one line of a take that did not pass; null: the grader's own line already says it. */
export function stageSay(d: Drill, x: SayInput): StageSay | null {
  const g = d.goal.stage;
  if (!g) return null;
  const where = whereText(d);
  const mine = improviseBars(d);
  const twoHands = g.split !== undefined;
  const low = underSplitBars(d, x.bpm, x.played);
  const from = twoHands ? splitName(g.split!) : null;
  const under = (bars: number[]): StageSay => ({
    line: { en: `Notes below ${from!.en} count as the left hand. Improvise with the right hand from ${from!.en} up, ${where.en}`, he: `צלילים מתחת ל${from!.he.startsWith(LRI) ? '־' : ''}${from!.he} נחשבים ליד שמאל. אלתרו ביד ימין מ${from!.he.startsWith(LRI) ? '־' : 'ה'}${from!.he} ומעלה, ${where.he}` },
    aim: { en: `the right hand from ${from!.en} up`, he: `יד ימין מ${from!.he.startsWith(LRI) ? '־' : 'ה'}${from!.he} ומעלה` },
    bars,
  });
  if (x.stage.notes === 0) {
    if (low.length) return under(mine);
    return {
      line: twoHands ? { en: `No right-hand notes. Improvise ${where.en}`, he: `לא נשמעו צלילים ביד ימין. אלתרו ${where.he}` } : { en: `No notes of your own. Improvise ${where.en}`, he: `לא נשמעו צלילים משלכם. אלתרו ${where.he}` },
      aim: { en: 'a line of your own', he: 'קו משלכם' },
      bars: mine,
    };
  }
  const pr = d.goal.playRest;
  if (pr && x.playRestMiss) {
    const r = playRestBars(lineOf(d, x), { play: pr.play, rest: pr.rest, meter: d.meter || 4, totalBeats: d.beats });
    const lowEmpty = r.empty.filter((b) => low.includes(b));
    if (lowEmpty.length && !r.filled.length) return under(r.empty);
    const en: string[] = [];
    const he: string[] = [];
    if (r.filled.length) {
      const list = r.filled;
      const many = barRuns(list).length > 4;
      en.push(many ? 'You also played in the rest bars' : `You also played in the rest ${list.length === 1 ? 'bar' : 'bars'}: ${runs(list).join(', ')}`);
      he.push(many ? 'ניגנתם גם בתיבות המנוחה' : list.length === 1 ? `ניגנתם גם בתיבת המנוחה ${ltr(list[0])}` : `ניגנתם גם בתיבות המנוחה: ${runs(list).map(ltr).join(', ')}`);
    }
    if (r.empty.length) {
      const t = barsText(r.empty);
      const one = r.empty.length === 1;
      en.push(`${t.en[0].toUpperCase()}${t.en.slice(1)} ${one ? 'was' : 'were'} empty`);
      he.push(`${t.he} ${one ? 'נשארה ריקה' : 'נשארו ריקות'}`);
    }
    en.push(`Improvise ${r.filled.length ? 'only ' : ''}${where.en}`);
    he.push(`אלתרו ${r.filled.length ? 'רק ' : ''}${where.he}`);
    return { line: { en: en.join('. '), he: he.join('. ') }, aim: r.filled.length ? { en: 'silence in the rest bars', he: 'שקט בתיבות המנוחה' } : { en: `a line ${where.en}`, he: `קו ${where.he}` }, bars: [...r.filled, ...r.empty].sort((a, b) => a - b) };
  }
  const w = x.worst;
  const thin = x.stage.thinAt ?? [];
  if (w?.id === 'thin' && thin.length) {
    if (thin.some((b) => low.includes(b))) return under(thin);
    const t = barsText(thin);
    const min = g.minPerBar;
    // the rest-bar card: how many bars may rest (played run 2026-12-23: "play in every bar" against "rest a whole bar between phrases")
    const r = restsAllowed(g, d.meter || 4);
    if (r)
      return {
        line: {
          en: `Too few notes in ${t.en}. ${r === 1 ? 'One bar may rest' : `At most ${countNoun(r, 'bars', 'en')} may rest`}, the others need ${min === 1 ? 'a note' : `${min} notes`} or more`,
          he: `מעט מדי צלילים ב${t.he}. ${r === 1 ? 'תיבה אחת יכולה לנוח' : `עד ${countNoun(r, 'תיבות', 'he')} יכולות לנוח`}, ובשאר לפחות ${min === 1 ? 'צליל אחד' : `${ltr(min)} צלילים`}`,
        },
        aim: w.aim ?? { en: `${min}+ notes a bar`, he: `${ltr(`${min}+`)} צלילים בתיבה` },
        bars: thin,
      };
    return {
      line: { en: `Too few notes in ${t.en}. Play at least ${min === 1 ? 'one note' : `${min} notes`} in every bar`, he: `מעט מדי צלילים ב${t.he}. נגנו לפחות ${min === 1 ? 'צליל אחד' : `${min} צלילים`} בכל תיבה` },
      aim: w.aim ?? { en: `${min}+ notes a bar`, he: `${ltr(`${min}+`)} צלילים בתיבה` },
      bars: thin,
    };
  }
  if (w?.card) {
    const c = x.checks.find((k) => k.card === w.card);
    const card = RULE_CARDS[w.card];
    if (!c || !card) return null;
    if (w.card === TODAY_CARD) {
      const v = todayLickView(d);
      const lick = v?.lick ?? (d.goal.improv?.today ? lickById(d.goal.improv.today) : undefined);
      if (lick) {
        const at = v?.bars.length ? barsText([v.bars[0]]) : null;
        return {
          line: { en: `The lick “${lick.name.en}” was not heard. Play it once as written${at ? `, for example from ${at.en}` : ''}`, he: `הליק ״${FSI}${isoLatin(lick.name.he)}${PDI}״ לא נשמע. נגנו אותו פעם אחת כמו שהוא כתוב${at ? `, למשל מ${at.he}` : ''}` },
          aim: { en: 'the lick, once', he: 'הליק, פעם אחת' },
          // (where it could go is in the line; no bar was wrong)
          bars: [],
        };
      }
    }
    const missed = (c.bars ?? []).map((b) => b + 1);
    // (many places: the first one is enough to start from; the chart marks them all)
    const many = barRuns(missed).length > 3;
    const t = missed.length ? barsText(many ? missed.slice(0, 1) : missed) : null;
    // (no discouraging zero: with none kept, only the rule)
    const got = c.ok > 0 ? { en: `: ${c.ok} of ${c.total}${t ? `, ${many ? 'first missed' : 'missed'} in ${t.en}` : ''}`, he: `: ${ltr(c.ok)} מתוך ${ltr(c.total)}${t ? `, ${many ? 'לראשונה חסר' : 'חסר'} ב${t.he}` : ''}` } : { en: '', he: '' };
    return {
      line: { en: `${card.name.en}${got.en}. ${noStop(card.how.en)}`, he: `${isoLatin(card.name.he)}${got.he}. ${noStop(card.how.he)}` },
      aim: { en: `${share(w.card, d.goal.improv?.pass)} of the time`, he: `${ltr(share(w.card, d.goal.improv?.pass))} מהפעמים` },
      bars: missed,
    };
  }
  // notes in the app's own bars (a call, the motif shown, the band's four): they are wrong notes to the grader
  if (w && !w.id && !g.checks.includes('given')) {
    const meter = d.meter || 4;
    const over = [...new Set(lineOf(d, x).map((n) => Math.floor((n.beat + 0.15) / meter) + 1))].filter((b) => !mine.includes(b) && b >= 1 && b <= Math.round(d.beats / meter)).sort((a, b) => a - b);
    if (over.length) {
      const t = over.length > 8 ? null : barsText(over);
      return { line: { en: `You also played in the app's ${t ? t.en : 'bars'}. Listen there, and improvise only ${where.en}`, he: `ניגנתם גם ב${t ? t.he : 'תיבות'} של האפליקציה. הקשיבו שם, ואלתרו רק ${where.he}` }, aim: { en: `improvise ${where.en}`, he: `לאלתר ${where.he}` }, bars: over };
    }
  }
  // the stage's other measures already say what was played, the target and what to do
  if (w?.id && w.aim) return { line: { en: noStop(w.en), he: noStop(w.he) }, aim: w.aim, bars: [] };
  if (w && !w.id && d.goal.stage?.checks.includes('given') && w.notes) return { line: { en: `The written bars: ${w.en}. Play them as written, then improvise ${where.en}`, he: `התיבות הכתובות: ${w.he}. נגנו אותן כמו שהן, ואז אלתרו ${where.he}` }, aim: w.aim ?? { en: 'as written', he: 'כמו שכתוב' }, bars: [] };
  return null;
}

/** The line's onsets as the play / rest check hears them. */
function lineOf(d: Drill, x: Pick<SayInput, 'bpm' | 'played'>): { beat: number; dur: number; midi: number }[] {
  const beatMs = 60000 / Math.max(1, x.bpm);
  const split = d.freeAbove ?? d.goal.stage?.split;
  return x.played.filter((p) => split === undefined || p.pitch >= split).map((p) => ({ beat: p.on / beatMs, dur: 0.5, midi: p.pitch }));
}
