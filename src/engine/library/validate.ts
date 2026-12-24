// Transcription checks for library scores (RESEARCH-CLASSICAL-PIECES §4 "bar-by-bar check"): flags what is likely a
// typing or conversion error before a human checks the score against the edition — impossible hand spans, overlapping
// notes in one voice, bars whose voices don't fill the time signature, notes outside the piano or far outside a hand's
// range. A flag is a question for the checker, never a silent fix. Pure.

import type { Piece, PieceHand } from '../piece/score';
import { find, kid, kids, parseXml, txt } from '../piece/xml';
import { BOUNDARY_DEFAULTS, neckOf } from '../registry/owner';

export type IssueCode = 'empty' | 'duration' | 'span' | 'overlap' | 'unison' | 'bar-length' | 'range' | 'hand-range';
export interface ScoreIssue {
  code: IssueCode;
  severity: 'error' | 'warn';
  /** Bar number as printed. */
  bar: string;
  hand?: PieceHand;
  detail: string;
}

/** The widest stretch (semitones) a hand plays as one chord before it is flagged, by level: a 9th early, a 10th later. */
export const spanMax = (level: number): number => (level <= 3 ? 14 : 16);
/** Beyond this (an 11th) a one-hand chord is an error whatever the level (it would be rolled or split; check the edition). */
export const SPAN_ERROR = 17;
const PIANO: [number, number] = [21, 108];

const NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
const nm = (m: number) => `${NAMES[m % 12]}${Math.floor(m / 12) - 1}`;

/** Checks on the piece model (both importers' output). On the guitar the parts are melody and bass, not two hands: a
 *  chord's stretch is the fretting hand's question (the tab places it), so the piano's hand-span check is left out. */
export function checkPiece(p: Piece, level = 8, instrument: 'piano' | 'guitar' = BOUNDARY_DEFAULTS.instrumentDefault): ScoreIssue[] {
  const out: ScoreIssue[] = [];
  const barNo = (i: number) => p.bars[i]?.number ?? String(i + 1);
  if (!p.notes.length) out.push({ code: 'empty', severity: 'error', bar: '1', detail: 'the score has no notes' });
  for (const n of p.notes) {
    if (!(n.dur > 0)) out.push({ code: 'duration', severity: 'error', bar: barNo(n.bar), hand: n.hand, detail: `${nm(n.midi)} has no length` });
    if (n.midi < PIANO[0] || n.midi > PIANO[1]) out.push({ code: 'range', severity: 'error', bar: barNo(n.bar), hand: n.hand, detail: `${nm(n.midi)} is outside the piano` });
    else if ((n.hand === 'R' && n.midi < 36) || (n.hand === 'L' && n.midi > 84)) out.push({ code: 'hand-range', severity: 'warn', bar: barNo(n.bar), hand: n.hand, detail: `${nm(n.midi)} is far outside the ${n.hand === 'R' ? 'right' : 'left'} hand's range — wrong staff or octave?` });
  }
  // one hand's chord: notes starting together
  const chords = new Map<string, number[]>();
  const rolled = new Map<string, boolean>();
  for (const n of p.notes) {
    const k = `${n.hand}:${Math.round(n.start * 48)}`;
    chords.set(k, [...(chords.get(k) ?? []), n.midi]);
    rolled.set(k, (rolled.get(k) ?? true) && !!n.arpeggiate);
  }
  for (const [k, ms] of chords) {
    if (ms.length < 2 || neckOf(instrument)) continue; // a hand's span is a keyboard's question
    const span = Math.max(...ms) - Math.min(...ms);
    const hand = k[0] as PieceHand;
    const at = Number(k.slice(2)) / 48;
    const bar = p.bars.findIndex((b) => at >= b.start - 1e-6 && at < b.start + b.beats - 1e-6);
    // a chord the score marks to be rolled (every note under the arpeggio sign) is played one note after another:
    // a wide one is a question for the checker (warn), not an impossible stretch
    if (span >= SPAN_ERROR && rolled.get(k)) out.push({ code: 'span', severity: 'warn', bar: barNo(Math.max(0, bar)), hand, detail: `a rolled ${span}-semitone chord (arpeggio sign) in one hand (${nm(Math.min(...ms))}–${nm(Math.max(...ms))})` });
    else if (span >= SPAN_ERROR) out.push({ code: 'span', severity: 'error', bar: barNo(Math.max(0, bar)), hand, detail: `a ${span}-semitone chord in one hand (${nm(Math.min(...ms))}–${nm(Math.max(...ms))})` });
    else if (span > spanMax(level)) out.push({ code: 'span', severity: 'warn', bar: barNo(Math.max(0, bar)), hand, detail: `a ${span}-semitone stretch at level ${level} (${nm(Math.min(...ms))}–${nm(Math.max(...ms))})` });
  }
  // the same key struck again before it was released, in one hand
  const byKey = new Map<string, typeof p.notes>();
  for (const n of p.notes) byKey.set(`${n.hand}:${n.midi}`, [...(byKey.get(`${n.hand}:${n.midi}`) ?? []), n]);
  for (const ns of byKey.values()) {
    const s = [...ns].sort((a, b) => a.start - b.start);
    for (let i = 1; i < s.length; i++) {
      const a = s[i - 1];
      const b = s[i];
      if (Math.abs(a.start - b.start) < 1e-6) {
        // two voices may share a note (written twice); in one voice it is a doubled note
        if ((a.voice ?? 1) === (b.voice ?? 1)) out.push({ code: 'unison', severity: 'error', bar: barNo(b.bar), hand: b.hand, detail: `${nm(b.midi)} written twice at the same time` });
        else out.push({ code: 'unison', severity: 'warn', bar: barNo(b.bar), hand: b.hand, detail: `${nm(b.midi)} shared by two voices` });
      } else if (a.start + a.dur > b.start + 1e-6) out.push({ code: 'overlap', severity: (a.voice ?? 1) === (b.voice ?? 1) ? 'error' : 'warn', bar: barNo(b.bar), hand: b.hand, detail: `${nm(b.midi)} starts again before the one before it ends` });
    }
  }
  // bar lengths against the time signature (a short first bar is an upbeat; the last may complete it)
  p.bars.forEach((b, i) => {
    const full = (b.sig[0] * 4) / b.sig[1];
    if (Math.abs(b.beats - full) < 1e-6) return;
    if (b.beats < full && (i === 0 || i === p.bars.length - 1)) return;
    out.push({ code: 'bar-length', severity: b.beats > full ? 'error' : 'warn', bar: b.number, detail: `the bar lasts ${+b.beats.toFixed(3)} beats; ${b.sig[0]}/${b.sig[1]} needs ${full}` });
  });
  return out;
}

/**
 * MusicXML voice fill: in every bar, each staff + voice (its notes and rests, chords counted once, grace notes not at all)
 * must add up to the time signature. The piece model can't see this (a short voice just ends early), so it is read from
 * the file. An implicit (pickup) bar is checked against its own longest voice.
 */
export function checkVoiceFill(src: string): ScoreIssue[] {
  const doc = parseXml(src);
  const score = find(doc, 'score-partwise');
  if (!score) return [];
  const out: ScoreIssue[] = [];
  for (const part of kids(score, 'part')) {
    let divisions = 1;
    let sig: [number, number] = [4, 4];
    const ms = kids(part, 'measure');
    ms.forEach((m, mi) => {
      const fill = new Map<string, number>();
      for (const el of m.children) {
        if (el.name === 'attributes') {
          const d = txt(el, 'divisions');
          if (d) divisions = Number(d) || 1;
          const t = kid(el, 'time');
          if (t) sig = [Number(txt(t, 'beats')) || 4, Number(txt(t, 'beat-type')) || 4];
        } else if (el.name === 'note') {
          if (kid(el, 'grace') || kid(el, 'chord') || kid(el, 'cue')) continue;
          const k = `${txt(el, 'staff') || '1'}:${txt(el, 'voice') || '1'}`;
          fill.set(k, (fill.get(k) ?? 0) + Number(txt(el, 'duration') ?? 0) / divisions);
        }
      }
      if (!fill.size) return;
      const full = (sig[0] * 4) / sig[1];
      const implicit = m.attrs.implicit === 'yes' || mi === 0 || mi === ms.length - 1;
      const want = implicit ? Math.max(...fill.values()) : full;
      for (const [k, v] of fill) {
        if (Math.abs(v - want) < 1e-3) continue;
        // a whole-bar rest written as a whole note in another metre is fine
        if (Math.abs(v - 4) < 1e-3 && full !== 4) continue;
        const [staff, voice] = k.split(':');
        out.push({ code: 'bar-length', severity: v > full + 1e-3 ? 'error' : 'warn', bar: m.attrs.number ?? String(mi + 1), hand: Number(staff) >= 2 ? 'L' : 'R', detail: `staff ${staff}, voice ${voice} fills ${+v.toFixed(3)} of ${+want.toFixed(3)} beats` });
      }
    });
  }
  return out;
}

export const errorsOf = (xs: ScoreIssue[]) => xs.filter((x) => x.severity === 'error');
