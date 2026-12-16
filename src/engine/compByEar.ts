// Comping by ear (docs/SPEC-EAR-AND-READING.md §3.3, "a standard that is chords only"): the band plays the progression
// once with the lead sheet hidden, then the player comps the next chorus. The spec does not define a grade, so this is
// only a simple, conservative "chords on time" rate (verification pass 2026-11-23): of the chart's chords, the share
// on which the player struck a voicing of that chord on time. Pure.

/** A chart chord (ruleCards.spansOfChart): root pitch class, its intervals, start beat and length. */
import { judgeEvent, spanDemand, vchord, type VCtx } from './voicing';

export interface CompSpan {
  root: number;
  iv: number[];
  at: number;
  beats: number;
}

const mod = (n: number) => ((n % 12) + 12) % 12;
/** Notes struck within this many beats of each other are one chord. */
const TOGETHER = 0.15;
/** A chord is on time when its onset is within this many beats of an eighth note. */
const ON_GRID = 0.15;
/** A chord may be pushed (anticipated) by an eighth before the change. */
const PUSH = 0.5;

/** The voicings of a take: notes grouped by onset (beats from the chorus's first beat). */
export function compChords(notes: { beat: number; midi: number }[]): { beat: number; pcs: number[] }[] {
  const s = [...notes].sort((a, b) => a.beat - b.beat);
  const out: { beat: number; pcs: number[] }[] = [];
  for (const n of s) {
    const last = out[out.length - 1];
    if (last && n.beat - last.beat <= TOGETHER) {
      if (!last.pcs.includes(mod(n.midi))) last.pcs.push(mod(n.midi));
    } else out.push({ beat: n.beat, pcs: [mod(n.midi)] });
  }
  return out;
}

/**
 * Is this voicing the chord? The voicing engine's verdict for a free role (SPEC-VOICING-ENGINE §7, Q2–Q5 approved
 * 2026-12-17): every note a chord tone or a tension the chord carries in its context (the next chord), none an avoid
 * note, outside note or contradiction, and the chord's defining tones by quality sounding.
 */
export function isVoicingOf(pcs: number[], span: CompSpan, next?: CompSpan): boolean {
  const c = vchord(span.root, span.iv);
  const ctx: VCtx = { ...(next ? { next: vchord(next.root, next.iv) } : {}), role: 'free', rhythm: 'free', style: 'jazz' };
  const ps = pcs.map((p) => 60 + mod(p));
  return judgeEvent(ps, c, ctx).wrong === 0 && spanDemand([ps], c, ctx).ok;
}

/**
 * "Chords on time": of the chart's chords, the share on which a voicing of that chord was struck on time — its onset
 * on an eighth note, from an eighth before the change (a push) to the end of the chord's first bar.
 */
export function compOnTime(notes: { beat: number; midi: number }[], spans: CompSpan[], meter = 4): { ok: number; total: number; rate: number; hits: boolean[] } {
  const chords = compChords(notes).filter((c) => Math.abs(c.beat * 2 - Math.round(c.beat * 2)) / 2 <= ON_GRID);
  const hits = spans.map((sp, k) => chords.some((c) => c.beat >= sp.at - PUSH - 1e-6 && c.beat < sp.at + Math.min(sp.beats, meter) - 1e-6 && isVoicingOf(c.pcs, sp, spans[k + 1])));
  const ok = hits.filter(Boolean).length;
  return { ok, total: spans.length, rate: spans.length ? ok / spans.length : 0, hits };
}
