// A teacher's own score, assigned as a section (owner 2026-12-07): the teacher uploads a piece, the app converts it into
// the notation engine's Piece (score.ts) and keeps it on the server (toneturn_teacher_scores); the assignment is a
// 'piece' row whose ref names the score, the section (written bar indices, inclusive), the instrument and the title:
//   tscore:<score id>:<from>-<to>:<piano|guitar>:<bars as printed, e.g. "9–16">:<title>  (the last two URI-encoded)
// and whose target_bpm is the target tempo. The student's device cuts the section out of the score and practises it in
// the shared piece coach; its progress (bars at the target, the tempo the whole section holds) goes back to the teacher
// as a submission's metrics. Pure.

import type { Piece } from './score';
import type { PlanState } from './coach';
import { PIECE_INSTRUMENTS, type PieceInstrumentId } from './instrument';
import { countNoun } from '../plural';
import { tempoMark } from '../drills/isoLatin';

export interface TeacherScoreRef {
  id: string;
  /** Written bar indices of the section, inclusive (0-based). */
  from: number;
  to: number;
  instrument: PieceInstrumentId;
  title: string;
  /** The section's bars as printed ("9–16"; a repeat's pass: "5 (2nd time)–8"); empty = by index. */
  label?: string;
  /** The teacher switched challenges off (SPEC-PRACTICE-LOOP §3.6.8, Q12): `+nc` after the instrument. Default on. */
  noChal?: boolean;
}

const RE = /^tscore:([0-9a-zA-Z-]{1,64}):(\d{1,4})-(\d{1,4}):([a-z]{1,16})(\+nc)?:([^:]*):(.*)$/s;
/** The instrument names a piece-coach adapter (piece/instrument.ts; the registry decides which instruments have one). */
const isPieceInst = (x: string): x is PieceInstrumentId => Object.prototype.hasOwnProperty.call(PIECE_INSTRUMENTS, x);
export const isTeacherScoreRef = (ref: string | null | undefined): boolean => {
  const m = RE.exec(ref ?? '');
  return !!m && isPieceInst(m[4]);
};

export function teacherScoreRef(r: TeacherScoreRef): string {
  const from = Math.max(0, Math.min(r.from, r.to));
  const to = Math.max(r.from, r.to);
  return `tscore:${r.id}:${from}-${to}:${r.instrument}${r.noChal ? '+nc' : ''}:${encodeURIComponent((r.label ?? '').slice(0, 60))}:${encodeURIComponent(r.title.trim().slice(0, 120))}`;
}
export function parseTeacherScoreRef(ref: string | null | undefined): TeacherScoreRef | null {
  const m = RE.exec(ref ?? '');
  if (!m || !isPieceInst(m[4])) return null;
  const from = Number(m[2]);
  const to = Number(m[3]);
  if (to < from) return null;
  const dec = (x: string) => {
    try {
      return decodeURIComponent(x);
    } catch {
      return x;
    }
  };
  return { id: m[1], from, to, instrument: m[4], title: dec(m[7]), label: dec(m[6]), ...(m[5] ? { noChal: true } : {}) };
}

/** The section's bars as printed: "9–16", or "9" for one bar. */
export const sectionLabel = (p: Pick<Piece, 'bars'>, from: number, to: number): string => {
  const a = p.bars[from]?.number ?? String(from + 1);
  const b = p.bars[to]?.number ?? String(to + 1);
  return from === to ? a : `${a}–${b}`;
};

/** The stored piece of an assignment on the student's devices (the same id everywhere, so the piece sync joins them). */
export const teacherPieceId = (assignmentId: string): string => `tscore-${assignmentId}`;

/**
 * The section as a piece of its own: bars from…to, their notes, pedal and ornaments, shifted to start at beat 0. Bar
 * numbers stay the score's (the brief says "bars 9–16" as the teacher wrote it); repeat marks inside are dropped — the
 * section is played straight through.
 */
export function sectionOf(p: Piece, from: number, to: number): Piece {
  const a = Math.max(0, Math.min(from, p.bars.length - 1));
  const b = Math.max(a, Math.min(to, p.bars.length - 1));
  if (a === 0 && b === p.bars.length - 1) return p;
  const t0 = p.bars[a].start;
  const last = p.bars[b];
  const t1 = last.start + last.beats;
  const inside = (beat: number) => beat >= t0 - 1e-6 && beat < t1 - 1e-6;
  const bars = p.bars.slice(a, b + 1).map(({ rep: _rep, ...bar }) => ({ ...bar, start: bar.start - t0 }));
  const notes = p.notes.filter((n) => n.bar >= a && n.bar <= b).map((n) => ({ ...n, bar: n.bar - a, start: n.start - t0, dur: Math.min(n.dur, t1 - n.start) }));
  const out: Piece = { ...p, bars, notes };
  if (p.pedal) out.pedal = p.pedal.filter((x) => x.end > t0 && x.start < t1).map((x) => ({ start: Math.max(0, x.start - t0), end: Math.min(t1, x.end) - t0 }));
  if (p.ornaments) out.ornaments = p.ornaments.filter((o) => inside(o.beat)).map((o) => ({ ...o, beat: o.beat - t0 }));
  return out;
}

/** What the teacher sees of the section: bars at the target tempo, of how many, and the tempo the whole section holds. */
export interface SectionProgress {
  clean: number;
  of: number;
  /** The slowest bar's best tempo (every bar of the section holds at least this). */
  bpm: number;
  target: number;
  done: boolean;
}
export function sectionProgress(plan: PlanState, bars: number): SectionProgress {
  const best = new Array<number>(bars).fill(0);
  for (const c of plan.chunks) {
    const t = c.status === 'done' ? plan.target : c.best;
    for (let i = Math.max(0, c.from); i <= c.to && i < bars; i++) best[i] = Math.max(best[i], t);
  }
  if (plan.done) best.fill(plan.target);
  const clean = best.filter((t) => t >= plan.target).length;
  return { clean, of: bars, bpm: Math.round(bars ? Math.min(...best) : 0), target: plan.target, done: !!plan.done };
}

/** The submission for a day's practice on the section (score = share of bars at the target). */
export function sectionSubmission(p: SectionProgress, ref: TeacherScoreRef): { score: number; metrics: Record<string, unknown> } {
  return { score: p.done ? 1 : p.of ? p.clean / p.of : 0, metrics: { section: 1, clean: p.clean, of: p.of, bpm: p.bpm, target: p.target, from: ref.from, to: ref.to, ...(p.done ? { done: 1 } : {}) } };
}

/** Did the progress move since the last report (a new day with practice, or more bars / a higher tempo)? */
export const sectionMoved = (a: Pick<SectionProgress, 'clean' | 'bpm' | 'done'> | null | undefined, b: SectionProgress): boolean => !a || b.clean > a.clean || b.bpm > a.bpm || (b.done && !a.done);

/** The teacher's one line for a submission's section metrics, or null when it is not one: "6/8 bars at tempo · ♩ 84 of 100". */
export function sectionLine(m: Record<string, unknown> | undefined, lang: 'en' | 'he'): string | null {
  if (!m || m.section !== 1) return null;
  const n = (k: string) => (typeof m[k] === 'number' ? (m[k] as number) : 0);
  const he = lang === 'he';
  if (m.done === 1) return he ? 'הקטע נלמד בטמפו היעד' : 'Section learned at the target tempo';
  return he ? `⁦${n('clean')}/${n('of')}⁩ תיבות בטמפו · ${tempoMark(n('bpm'), 'he', ' ')} מתוך ⁦${n('target')}⁩` : `${n('clean')}/${countNoun(n('of'), 'bars', 'en')} at tempo · ♩ ${n('bpm')} of ${n('target')}`;
}
