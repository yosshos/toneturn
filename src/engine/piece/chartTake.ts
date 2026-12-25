// A chart take on the one piece coach (SPEC-CHART-PLAYER §1.6, §3): the chart analyser's faults written into the RepLog
// fields troubleOf already reads (each fault adds 1 to `be[bar]`, the worst bar sets `bar`), the fault kinds kept in
// `cf` for feedback and the shadow log, the take's own verdict (of its hits) carried as given, and
// the one-line feedback (bar, measured against the target, next step). Pure.

import type { Verdict } from '../drills/types';
import type { RepResult } from './coach';
import type { Piece } from './score';
import { parseChord } from '../charts';
import { qualityOf } from '../rotation';
import { gradeHits, RHYTHMS, type CompAttack, type HitSpec, type RhythmId } from '../compCaller';
import { noteIn, type Home } from '../stdKey';
import { countNoun } from '../plural';
import { decisionShare, notesClean, verdictOf } from '../verdict/bar';
import { colourFault, type KeyFault } from '../verdict/keyNotes';

/** A fault on a chart bar (§1.6). */
export type ChartFault = 'voicing' | 'late' | 'early' | 'missed-change' | 'rule';

/** One expected change of the take as the comping grade saw it (gradeComp: its mark and its attack's offset, in beats). */
export interface ChangeSeen {
  bar: number;
  /** The first hit of a change (a later hit of the same chord in the bar is rhythm, not a change). */
  change: boolean;
  mark: 'ok' | 'chord' | 'miss';
  /** The nearest attack's offset from the hit's place (beats), when there was one within a beat; null = none. */
  near: number | null;
}

/** The bars' faults of one take: comping changes (COMP_WIN in beats) and, for a free part, the bars whose stage rule failed. */
export function chartFaults(changes: ChangeSeen[], o: { win: number; ruleBars?: number[] }): { cf: Record<number, ChartFault[]>; be: Record<number, number>; errorBar: number | null } {
  const cf: Record<number, ChartFault[]> = {};
  const add = (b: number, f: ChartFault) => (cf[b] ??= []).push(f);
  for (const c of changes) {
    if (!c.change) continue;
    if (c.mark === 'chord') add(c.bar, 'voicing');
    else if (c.mark === 'miss') {
      // an attack near the change but outside the window is a timing slip; no attack at all is a missed change
      if (c.near !== null && Math.abs(c.near) > o.win) add(c.bar, c.near > 0 ? 'late' : 'early');
      else add(c.bar, 'missed-change');
    }
  }
  for (const b of o.ruleBars ?? []) add(b, 'rule');
  const be: Record<number, number> = {};
  for (const [b, fs] of Object.entries(cf)) be[Number(b)] = fs.length;
  const worst = Object.entries(be).sort((a, b) => b[1] - a[1] || Number(a[0]) - Number(b[0]))[0];
  return { cf, be, errorBar: worst ? Number(worst[0]) : null };
}

/** The reason a spot is looped, in a few words (§1.6). */
const REASON = {
  late: { en: 'fast change', he: 'החלפה מהירה' },
  early: { en: 'fast change', he: 'החלפה מהירה' },
  voicing: { en: 'guide tones', he: 'צלילי מפתח' },
  'missed-change': { en: 'a change with no chord', he: 'החלפה בלי אקורד' },
  two: { en: 'two changes in a bar', he: 'שתי החלפות בתיבה' },
  rule: { en: 'stage rule', he: 'כלל השלב' },
  none: { en: 'next part', he: 'החלק הבא' },
  whole: { en: 'the whole tune', he: 'כל השיר' },
} as const;
/** The fault logged most often on the spot's bars (`log` null: not a spot, the whole tune). A change that got no chord is "two changes in a
 *  bar" only where the bars that missed one have two: it was said of every one, on one chord a bar too (2026-12-24). */
export function spotReason(log: readonly { cf?: Record<number, readonly string[]> }[] | null, p: Pick<Piece, 'chords'>, from: number, to: number): { en: string; he: string } {
  if (!log) return REASON.whole;
  const n = new Map<string, number>();
  const missed = new Set<number>();
  for (const r of log)
    for (const [b, fs] of Object.entries(r.cf ?? {}))
      if (+b >= from && +b <= to)
        for (const f of fs) {
          n.set(f, (n.get(f) ?? 0) + 1);
          if (f === 'missed-change') missed.add(+b);
        }
  const top = [...n.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'none';
  const two = (b: number) => (p.chords ?? []).filter((c) => c.bar === b).length > 1;
  return REASON[top === 'missed-change' && [...missed].every(two) ? 'two' : (top as keyof typeof REASON)] ?? REASON.none;
}

/**
 * The coach's RepResult of a chart take: the take's own verdict (THE bar of its hits, or the RBI stage grade for a free part)
 * carried as given, and its faults as the per-bar errors the trouble memory reads.
 */
export function chartRepResult(o: { verdict: Verdict; acc: number; timingOk: boolean; faults: ReturnType<typeof chartFaults>; from: number; to: number; key?: number; step?: string; seed?: number; mic?: boolean }): RepResult {
  const barNotes: Record<number, number> = {};
  for (let b = o.from; b <= o.to; b++) barNotes[b] = Math.max(1, o.faults.be[b] ?? 0);
  return {
    acc: o.acc,
    timingOk: o.timingOk,
    verdict: o.verdict,
    barErrors: o.faults.be,
    barNotes,
    errorBar: o.faults.errorBar,
    chart: { cf: o.faults.cf, ...(o.key !== undefined ? { key: o.key } : {}), ...(o.step ? { step: o.step } : {}), ...(o.seed !== undefined ? { seed: o.seed } : {}) },
    ...(o.mic ? { mic: true } : {}),
  };
}

// ───────────────────────────── a priori difficulty (§1.6) ─────────────────────────────

const mod = (n: number) => ((n % 12) + 12) % 12;
/**
 * A chart bar's a priori difficulty at the target (orders chunks, picks the first spot; never passes or fails a take):
 * d_dense (the part's attacks a second) + 0.5·d_change (changes a second) + 0.5·d_jump (1 for a root motion that is not a
 * 4th / 5th, a half step or the same root, +1 for a quality not met in the 8 bars before). Weights **guess** (§6.3).
 */
export function chartBarDifficulty(p: Piece, target: number): number[] {
  const chords = (p.chords ?? []).map((c) => ({ ...c, pc: parseChord(c.sym) }));
  const npb = p.chart?.npb ?? 2;
  return p.bars.map((b, i) => {
    const sec = (b.beats * 60) / Math.max(1, target);
    const ns = p.notes.filter((n) => n.bar === i);
    const attacks = ns.length ? new Set(ns.map((n) => Math.round(n.start * 48))).size : npb * b.beats;
    const inBar = chords.filter((c) => c.bar === i);
    let changes = 0;
    let rootJump = 0;
    let newQual = 0;
    inBar.forEach((c) => {
      const k = chords.indexOf(c);
      const prev = chords[k - 1];
      if (prev && prev.sym === c.sym) return;
      changes++;
      if (prev?.pc && c.pc) {
        const iv = mod(c.pc.root - prev.pc.root);
        if (![0, 5, 7, 1, 11].includes(iv)) rootJump = 1;
        const q = qualityOf(c.pc.iv);
        const seen = chords.filter((x) => x.bar < i && x.bar >= i - 8 && x.pc).some((x) => qualityOf(x.pc!.iv) === q);
        if (!seen && i > 0) newQual = 1;
      }
    });
    return attacks / sec + (0.5 * changes) / sec + 0.5 * (rootJump + newQual);
  });
}

// ───────────────────────────── feedback (§3.3) ─────────────────────────────

/** A line as segments: `iso` text goes in its own <bdi dir="ltr"> (chord names, ranges, tempos; never a list). */
export type Seg = { t: string; iso?: boolean };
const iso = (t: string): Seg => ({ t, iso: true });
const tx = (t: string): Seg => ({ t });
const range = (a: number, b: number) => (a === b ? `${a}` : `${a}–${b}`);
/** A chord symbol with real accidentals. */
const pretty = (c: string) => c.replace(/([A-G])b/g, '$1♭').replace(/([A-G])#/g, '$1♯').replace(/b(\d)/g, '♭$1').replace(/#(\d)/g, '♯$1');

export interface FeedbackIn {
  /** 1-based bar number as shown, the chord at its change. */
  bar: number;
  sym: string;
  fault: ChartFault | 'colour' | 'clean';
  bpm: number;
  /** colour: the extension the symbol names that never sounded (verdict/keyNotes.ts). */
  key?: { en: string; he: string };
  /** voicing: the guide tone missing, named for the key. */
  missing?: { tone: '3rd' | '7th'; name: string };
  /** late / early: the change's offset in ms. */
  ms?: number;
  /** The next step's bars (1-based), when it loops a spot. */
  next?: [number, number];
  /** A clean take: the bars played. */
  bars?: number;
  /** Heard through a microphone: the voicing is not measured (shown, never guessed). */
  mic?: boolean;
  /** COMP_WIN in beats (the timing target is computed from it, never hard-coded). */
  win: number;
}

/** The one-line feedback of a chart take, worst fault first (§3.3). */
export function chartFeedback(f: FeedbackIn, lang: 'en' | 'he'): Seg[] {
  const he = lang === 'he';
  const aim = Math.round((f.win * 60000) / f.bpm);
  const nx = f.next ? range(f.next[0], f.next[1]) : range(Math.max(1, f.bar - 1), f.bar);
  const one = !!f.next && f.next[0] === f.next[1];
  const barsEn = one ? 'bar ' : 'bars ';
  const barsHe = one ? 'תיבה ' : 'תיבות ';
  const tempo = `♩${Math.round(f.bpm)}`;
  if (f.fault === 'clean') {
    const n = Math.max(1, f.bars ?? 1);
    if (n === 1) return he ? [tx(`תיבה ${f.bar} על האקורדים · `), iso(tempo)] : [tx(`Bar ${f.bar} on the changes · `), iso(tempo)];
    return he ? [tx(`כל ${n} התיבות על האקורדים · `), iso(tempo)] : [tx(`All ${countNoun(n, 'bars', 'en')} on the changes · `), iso(tempo)];
  }
  if (f.fault === 'colour' && f.key) return [tx(he ? f.key.he : f.key.en)];
  if (f.fault === 'voicing' && f.mic)
    return he ? [tx(`תיבה ${f.bar} · `), iso(pretty(f.sym)), tx(`: הווייסינג לא נמדד במיקרופון. הבא: ${barsHe}`), iso(nx), tx(' שוב.')] : [tx(`Bar ${f.bar} · `), iso(pretty(f.sym)), tx(`: voicing not measured on the microphone. Next: ${barsEn}`), iso(nx), tx(' again.')];
  if (f.fault === 'voicing') {
    const m = f.missing ?? { tone: '3rd' as const, name: '' };
    const toneHe = m.tone === '3rd' ? 'הטרצה' : 'הספטימה';
    return he
      ? [tx(`תיבה ${f.bar} · `), iso(pretty(f.sym)), tx(`: חסרה ${toneHe} (`), iso(m.name), tx(`). הבא: ${barsHe}`), iso(nx), tx(' בלי קליק.')]
      : [tx(`Bar ${f.bar} · `), iso(pretty(f.sym)), tx(`: the ${m.tone} (`), iso(m.name), tx(`) was missing. Next: ${barsEn}`), iso(nx), tx(' without the click.')];
  }
  if (f.fault === 'late' || f.fault === 'early') {
    const ms = Math.round(Math.abs(f.ms ?? 0));
    return he
      ? [tx(`תיבה ${f.bar} ב־`), iso(tempo), tx(`: האקורד נכנס ${f.fault === 'late' ? 'באיחור' : 'מוקדם'} של `), iso(`${ms} ms`), tx(' (יעד: עד '), iso(`${aim} ms`), tx(`). הבא: לופ על ${barsHe}`), iso(nx), tx('.')]
      : [tx(`Bar ${f.bar} at `), iso(tempo), tx(`: the change came ${ms} ms ${f.fault} (aim within ${aim} ms). Next: loop ${barsEn}`), iso(nx), tx('.')];
  }
  if (f.fault === 'missed-change')
    return he
      ? [tx(`תיבה ${f.bar}: ההחלפה ל־`), iso(pretty(f.sym)), tx(` עברה בלי אקורד (יעד: אקורד בכל החלפה). הבא: ${barsHe}`), iso(nx), tx(' בלי קליק.')]
      : [tx(`Bar ${f.bar}: the change to `), iso(pretty(f.sym)), tx(` got no chord (aim: a chord on every change). Next: ${barsEn}`), iso(nx), tx(' without the click.')];
  return he
    ? [tx(`תיבה ${f.bar} · `), iso(pretty(f.sym)), tx(`: כלל השלב לא נשמר (יעד: צליל אקורד בפעמה חזקה). הבא: ${barsHe}`), iso(nx), tx(' שוב.')]
    : [tx(`Bar ${f.bar} · `), iso(pretty(f.sym)), tx(`: the stage's rule broke (aim: a chord tone on a strong beat). Next: ${barsEn}`), iso(nx), tx(' again.')];
}
/** The line as HTML (tests, plain renders): isolates as <bdi dir="ltr">. */
export const segHtml = (s: Seg[]): string => s.map((x) => (x.iso ? `<bdi dir="ltr">${x.t}</bdi>` : x.t)).join('');

// ───────────────────────────── grading a comping take on the chart (§3.1) ─────────────────────────────

/** The guide tones a chart chord needs (§3.1): its 3rd (a sus chord's 4th) and its 7th (a 6 chord's 6th); a triad, the 3rd. */
export function chartGuide(sym: string): { pc: number; tone: '3rd' | '7th' }[] {
  const c = parseChord(sym);
  if (!c) return [];
  const iv = c.iv.map((x) => x % 12);
  const third = iv.includes(4) ? 4 : iv.includes(3) ? 3 : iv.includes(5) ? 5 : 4;
  const sev = iv.includes(10) ? 10 : iv.includes(11) ? 11 : iv.includes(9) ? 9 : null;
  return [{ pc: mod(c.root + third), tone: '3rd' as const }, ...(sev !== null ? [{ pc: mod(c.root + sev), tone: '7th' as const }] : [])];
}

/** A chart hit: the matcher's spec plus the chord it sounds (piece bar, symbol) and whether it is the chord's first hit. */
export interface ChartHit extends HitSpec {
  /** The piece bar of the chord the hit sounds (an anticipation belongs to the next bar's chord). */
  pbar: number;
  sym: string;
  change: boolean;
}

/**
 * The expected hits of bars `from`–`to` in a comping rhythm (compCaller RHYTHMS): the pattern's places in each bar by its
 * real length, an anticipation (`next`) sounding the next bar's first chord, and a hit on every change the pattern does
 * not reach (a bar with two chords). Beats from bar `from`; `bar` of each hit is relative to `from` (the matcher's bars).
 */
export function chartCompHits(p: Piece, from: number, to: number, rhythm: RhythmId): ChartHit[] {
  const chords = [...(p.chords ?? [])].sort((a, b) => a.bar - b.bar || a.at - b.at);
  const at0 = p.bars[from]?.start ?? 0;
  const sounding = (bar: number, at: number) => {
    let c = chords[0];
    for (const x of chords) if (x.bar < bar || (x.bar === bar && x.at <= at + 1e-6)) c = x;
    return c;
  };
  const hits: ChartHit[] = [];
  const seen = new Set<object>();
  const pat = RHYTHMS[rhythm];
  for (let b = from; b <= to; b++) {
    const bar = p.bars[b];
    const places = pat[(b - from) % pat.length];
    for (const h of places) {
      if (h.at >= bar.beats - 1e-6) continue;
      if (h.next && b === to) continue;
      const c = h.next ? sounding(b + 1, 0) : sounding(b, h.at);
      if (!c) continue;
      hits.push({ beat: bar.start - at0 + h.at, bar: c.bar - from, pbar: c.bar, sym: c.sym, guide: chartGuide(c.sym).map((g) => g.pc), change: false });
    }
    // a change the pattern does not reach gets a hit on its own beat
    for (const c of chords.filter((x) => x.bar === b)) {
      const end = chords.find((x) => x.bar > c.bar || (x.bar === c.bar && x.at > c.at));
      const endBeat = end ? p.bars[end.bar].start + end.at - at0 : Infinity;
      const own = bar.start - at0 + c.at;
      if (!hits.some((h) => h.sym === c.sym && h.pbar === c.bar && h.beat >= own - 1 - 1e-6 && h.beat < endBeat)) hits.push({ beat: own, bar: c.bar - from, pbar: c.bar, sym: c.sym, guide: chartGuide(c.sym).map((g) => g.pc), change: false });
    }
  }
  hits.sort((a, b) => a.beat - b.beat);
  // the first hit of each chord is its change (an anticipation is the next bar's first chord)
  for (const h of hits) {
    const c = sounding(h.pbar, Math.max(0, h.beat + at0 - p.bars[h.pbar].start));
    if (!seen.has(c)) {
      seen.add(c);
      h.change = true;
    }
  }
  return hits;
}

/** One graded chart take (MIDI attacks, or onsets without pitch from a microphone / taps). */
export interface ChartCompTake {
  hits: ChartHit[];
  marks: ('ok' | 'chord' | 'miss')[];
  /** Per piece bar of the take: every hit ok. */
  barMarks: Record<number, 'ok' | 'bad'>;
  changes: ChangeSeen[];
  faults: ReturnType<typeof chartFaults>;
  /** docs/SPEC-TAKE-VERDICT.md §5: the unit is a decision (the voicing struck at each hit, nobody wrote its notes): THE bar, of
   *  the hits; an extra attack is one too many. */
  verdict: Verdict;
  clean: boolean;
  acc: number;
  /** The colours the chords' symbols name (docs/SPEC-FOCUS-NOTES.md): the voicing is free, a named extension sounds. */
  key: KeyFault;
  extras: number;
  /** The worst fault's feedback facts (first in bar order among the worst bar's faults); null on a clean take. */
  worst: { bar: number; sym: string; fault: ChartFault | 'colour'; ms?: number; missing?: { tone: '3rd' | '7th'; name: string } } | null;
}

/** What sounded over each chord of the take (its first attack to the next chord's), for the colours its symbol names. */
function coloursPlayed(changes: readonly ChartHit[], attacks: readonly CompAttack[], win: number): KeyFault {
  return colourFault(changes.map((h, k) => {
    const mine = attacks.filter((a) => a.pcs?.length && a.beat >= h.beat - win - 1e-6 && a.beat < (changes[k + 1]?.beat ?? Infinity) - win - 1e-6);
    return { sym: h.sym, bar: h.pbar + 1, pcs: mine.length ? new Set(mine.flatMap((a) => a.pcs!)) : null };
  }));
}

/** Grade a comping take on bars `from`–`to` through the one matcher (compCaller gradeHits) and write its faults (§1.6). */
export function gradeChartComp(p: Piece, from: number, to: number, rhythm: RhythmId, attacks: CompAttack[], o: { win: number; bpm: number; key: Home }): ChartCompTake {
  const hits = chartCompHits(p, from, to, rhythm);
  const span = (p.bars[to].start + p.bars[to].beats) - p.bars[from].start;
  const g = gradeHits(hits, attacks, { win: o.win, span, bars: to - from + 1 });
  const nearest = (beat: number, lim: number) => {
    let best: CompAttack | null = null;
    for (const a of attacks) if (Math.abs(a.beat - beat) <= lim && (!best || Math.abs(a.beat - beat) < Math.abs(best.beat - beat))) best = a;
    return best;
  };
  const changes: ChangeSeen[] = hits.map((h, k) => {
    const n = nearest(h.beat, 1);
    return { bar: h.pbar, change: h.change, mark: g.marks[k], near: n ? n.beat - h.beat : null };
  });
  const faults = chartFaults(changes, { win: o.win });
  const barMarks: Record<number, 'ok' | 'bad'> = {};
  g.barMarks.forEach((m, i) => (barMarks[from + i] = faults.be[from + i] ? 'bad' : m));
  const ok = g.marks.filter((m) => m === 'ok').length;
  let worst: ChartCompTake['worst'] = null;
  if (faults.errorBar !== null) {
    const bar = faults.errorBar;
    const fault = faults.cf[bar][0];
    const k = hits.findIndex((h, i) => h.pbar === bar && h.change && changes[i].mark !== 'ok');
    const h = hits[Math.max(0, k)];
    worst = { bar, sym: h.sym, fault };
    if (fault === 'late' || fault === 'early') worst.ms = Math.abs(changes[k]?.near ?? 0) * (60000 / o.bpm);
    if (fault === 'voicing') {
      const a = nearest(h.beat, o.win);
      const miss = chartGuide(h.sym).find((x) => !a?.pcs?.includes(x.pc));
      if (miss) worst.missing = { tone: miss.tone, name: noteIn(miss.pc, o.key).replace('#', '♯').replace(/([A-G])b/, '$1♭') };
    }
  }
  const acc = decisionShare(ok, hits.length, g.extras);
  const key = coloursPlayed(hits.filter((h) => h.change), attacks, o.win);
  // (every guide tone was there: the extension is what kept the take from clean)
  if (key.line && notesClean(acc)) worst = { bar: key.at![0] - 1, sym: key.sym!, fault: 'colour' };
  return { hits, marks: g.marks, barMarks, changes, faults, verdict: verdictOf({ right: acc, faults: key.faults }), clean: notesClean(acc) && !key.faults, acc, key, extras: g.extras, worst };
}

/**
 * An untimed pass on the chart (the coach's spot pass with no click, recordSpotFree): the changes in order, each taking
 * the next attack after the one before; right when (MIDI) its guide tones sound. Timing is not judged. `acc` = share right.
 */
export function gradeChartUntimed(p: Piece, from: number, to: number, attacks: CompAttack[]): { acc: number; key: KeyFault; barMarks: Record<number, 'ok' | 'bad'>; worst: { bar: number; sym: string; missing?: { tone: '3rd' | '7th'; pc: number } } | null } {
  const changes = chartCompHits(p, from, to, 'charleston').filter((h) => h.change);
  const seq = [...attacks].sort((a, b) => a.beat - b.beat);
  const barMarks: Record<number, 'ok' | 'bad'> = {};
  for (let b = from; b <= to; b++) barMarks[b] = 'ok';
  let i = 0;
  let ok = 0;
  let worst: ReturnType<typeof gradeChartUntimed>['worst'] = null;
  const heard: Parameters<typeof colourFault>[0][number][] = [];
  for (const h of changes) {
    const a = seq[i++];
    heard.push({ sym: h.sym, bar: h.pbar + 1, pcs: a?.pcs?.length ? new Set(a.pcs) : null });
    const miss = a ? chartGuide(h.sym).find((g) => a.pcs && !a.pcs.includes(g.pc)) : undefined;
    if (a && !miss) ok++;
    else {
      barMarks[h.pbar] = 'bad';
      worst ??= { bar: h.pbar, sym: h.sym, ...(miss ? { missing: { tone: miss.tone, pc: miss.pc } } : {}) };
    }
  }
  return { acc: decisionShare(ok, changes.length), key: colourFault(heard), barMarks, worst };
}
