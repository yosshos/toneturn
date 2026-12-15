// A chart take on the one piece coach (SPEC-CHART-PLAYER §1.6, §3): the chart analyser's faults written into the RepLog
// fields troubleOf already reads (each fault adds 1 to `be[bar]`, the worst bar sets `bar`), the fault kinds kept in
// `cf` for feedback and the shadow log, the take's own `timed` verdict carried as given (never the piece profile), and
// the one-line feedback (bar, measured against the target, next step). Pure.

import type { Verdict } from '../drills/types';
import type { RepResult } from './coach';
import type { Piece } from './score';
import { parseChord } from '../charts';
import { qualityOf } from '../rotation';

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

/**
 * The coach's RepResult of a chart take: the take's own verdict (the `timed` profile, or the RBI stage grade for a free
 * part) carried as given — so routing a chart through the piece coach never loosens "clean" to the piece profile's 0.95
 * (§3.2, pass rules frozen) — and its faults as the per-bar errors the trouble memory reads.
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
  fault: ChartFault | 'clean';
  bpm: number;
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
  const tempo = `♩${Math.round(f.bpm)}`;
  if (f.fault === 'clean') return he ? [tx(`כל ${f.bars ?? 0} התיבות על האקורדים · `), iso(tempo)] : [tx(`All ${f.bars ?? 0} bars on the changes · `), iso(tempo)];
  if (f.fault === 'voicing' && f.mic)
    return he ? [tx(`תיבה ${f.bar} · `), iso(pretty(f.sym)), tx(': הווייסינג לא נמדד במיקרופון. הבא: תיבות '), iso(nx), tx(' שוב.')] : [tx(`Bar ${f.bar} · `), iso(pretty(f.sym)), tx(': voicing not measured on the microphone. Next: bars '), iso(nx), tx(' again.')];
  if (f.fault === 'voicing') {
    const m = f.missing ?? { tone: '3rd' as const, name: '' };
    const toneHe = m.tone === '3rd' ? 'הטרצה' : 'הספטימה';
    return he
      ? [tx(`תיבה ${f.bar} · `), iso(pretty(f.sym)), tx(`: חסרה ${toneHe} (`), iso(m.name), tx('). הבא: תיבות '), iso(nx), tx(' בלי קליק.')]
      : [tx(`Bar ${f.bar} · `), iso(pretty(f.sym)), tx(`: the ${m.tone} (`), iso(m.name), tx(') was missing. Next: bars '), iso(nx), tx(' without the click.')];
  }
  if (f.fault === 'late' || f.fault === 'early') {
    const ms = Math.round(Math.abs(f.ms ?? 0));
    return he
      ? [tx(`תיבה ${f.bar} ב־`), iso(tempo), tx(`: האקורד נכנס ${f.fault === 'late' ? 'באיחור' : 'מוקדם'} של `), iso(`${ms} ms`), tx(' (יעד: עד '), iso(`${aim} ms`), tx('). הבא: לופ על תיבות '), iso(nx), tx('.')]
      : [tx(`Bar ${f.bar} at `), iso(tempo), tx(`: the change came ${ms} ms ${f.fault} (aim within ${aim} ms). Next: loop bars `), iso(nx), tx('.')];
  }
  if (f.fault === 'missed-change')
    return he
      ? [tx(`תיבה ${f.bar}: ההחלפה ל־`), iso(pretty(f.sym)), tx(' עברה בלי אקורד (יעד: אקורד בכל החלפה). הבא: תיבות '), iso(nx), tx(' בלי קליק.')]
      : [tx(`Bar ${f.bar}: the change to `), iso(pretty(f.sym)), tx(' got no chord (aim: a chord on every change). Next: bars '), iso(nx), tx(' without the click.')];
  return he
    ? [tx(`תיבה ${f.bar} · `), iso(pretty(f.sym)), tx(': כלל השלב לא נשמר (יעד: צליל אקורד בפעמה חזקה). הבא: תיבות '), iso(nx), tx(' שוב.')]
    : [tx(`Bar ${f.bar} · `), iso(pretty(f.sym)), tx(": the stage's rule broke (aim: a chord tone on a strong beat). Next: bars "), iso(nx), tx(' again.')];
}
/** The line as HTML (tests, plain renders): isolates as <bdi dir="ltr">. */
export const segHtml = (s: Seg[]): string => s.map((x) => (x.iso ? `<bdi dir="ltr">${x.t}</bdi>` : x.t)).join('');
