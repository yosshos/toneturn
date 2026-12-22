// Owner 2026-12-21 (rule B, SPEC-REPERTOIRE-READING 2.4): the moment a take credits a piece, the learner is told at once what it
// counts at and why, and what would earn the piece's full level. ONE source for the reason text: the take card, the level-up's why
// line and the piece page's state line all print `reasonSegs`; the next target is computed from the rule-B constants
// (creditedTier), never typed. Pure; no React (the isolates are the caller's: a number segment is its own isolate).

import { CLEAN_ACC } from './coach';
import { creditedTier, type RepCtx, type RepState } from './repState';

/** A piece of text: plain words, or a number / tempo / percent that is its own left-to-right isolate. */
export type Seg = string | { n: string };

/** What a credited run was: its tempo against the target, its note accuracy (whole percent), the level it counts at. */
export interface CreditEv {
  tempo: number;
  target: number;
  /** Whole percent of the notes right; null on an older record that kept none. */
  acc: number | null;
  level: number;
  /** Under the target tempo: the reason names the share; the accuracy is always named (rule B weighs both). */
  slower: boolean;
}

/** The measured part of the reason: "♩101 of 120 (84%), 97% notes" (at the target: "♩120, the target tempo, 98% notes"; above: "♩126, above the target ♩120, 98% notes"). */
export function reasonSegs(ev: Pick<CreditEv, 'tempo' | 'target' | 'acc' | 'slower'>, lang: 'he' | 'en'): Seg[] {
  const he = lang === 'he';
  const t: Seg = { n: `♩${ev.tempo}` };
  const accSegs: Seg[] = ev.acc !== null ? [', ', { n: `${ev.acc}%` }, he ? ' תווים נכונים' : ' notes'] : [];
  if (!ev.slower) {
    // at the target, or above it (rule B caps the tempo share at the target: faster never makes up for wrong notes)
    if (ev.tempo > ev.target) return [t, he ? ', מעל היעד ' : ', above the target ', { n: `♩${ev.target}` }, ...accSegs];
    return [t, he ? ', טמפו היעד' : ', the target tempo', ...accSegs];
  }
  const share = Math.round((ev.tempo / Math.max(1, ev.target)) * 100);
  return [t, he ? ' מתוך ' : ' of ', { n: String(ev.target) }, ' (', { n: `${share}%` }, ')', ...accSegs];
}

/** The segments as one string, each number in an LTR isolate (Hebrew) — for the lines that are text (page line, toast). */
export function segsText(segs: readonly Seg[], lang: 'he' | 'en'): string {
  const LRI = String.fromCharCode(0x2066);
  const PDI = String.fromCharCode(0x2069);
  return segs.map((s) => (typeof s === 'string' ? s : lang === 'he' ? `${LRI}${s.n}${PDI}` : s.n)).join('');
}

/** A way to earn the piece's full level: a tempo and the note accuracy it needs (100 = every note right). */
export interface FullOption {
  bpm: number;
  acc: number;
}

/**
 * The concrete next target for a piece credited below its own level: the lowest tempo that earns the full level at every note
 * right, and at the lowest accuracy a clean run may have (CLEAN_ACC), read from `creditedTier` (rule B constants and the piece
 * model) — so a change of a constant moves the line. Null when the credited tier already is the piece's own, or no tempo up to
 * the target earns it.
 */
export function fullLevelOptions(ctx: Pick<RepCtx, 'level' | 'verified' | 'model'>, target: number, own: number): FullOption[] {
  const lowest = (acc: number): number | null => {
    for (let bpm = 1; bpm <= Math.max(1, Math.round(target)); bpm++) {
      const c = creditedTier(bpm / target, ctx, acc);
      if (c && c.tier >= own) return bpm;
    }
    return null;
  };
  const perfect = lowest(1);
  const clean = lowest(CLEAN_ACC);
  const out: FullOption[] = [];
  if (perfect !== null) out.push({ bpm: perfect, acc: 100 });
  if (clean !== null && clean !== perfect) out.push({ bpm: clean, acc: Math.round(CLEAN_ACC * 100) });
  return out;
}

export interface CreditCard {
  ev: CreditEv;
  /** The time of the credit (the pass record's `at`): creditSeen's key. */
  at: string | null;
  /** The level the piece itself has (credited at its target tempo); the card adds the next-target line only below it. */
  own: number;
  /** What earns `own` (empty when the credited level already is it). */
  next: FullOption[];
}

/** The next-target line: "At ♩103 with every note right, or ♩108 at 95% notes, it counts at level 2." `levelText`: "level 2". */
export function nextSegs(options: readonly FullOption[], levelText: string, lang: 'he' | 'en'): Seg[] {
  const he = lang === 'he';
  const out: Seg[] = [he ? 'ב־' : 'At '];
  options.forEach((o, i) => {
    if (i > 0) out.push(he ? ', או ב־' : ', or ');
    out.push({ n: `♩${o.bpm}` });
    out.push(o.acc >= 100 ? (he ? ' עם כל התווים נכונים' : ' with every note right') : he ? ' עם ' : ' at ');
    if (o.acc < 100) out.push({ n: `${o.acc}%` }, he ? ' תווים נכונים' : ' notes');
  });
  out.push(he ? `, היא נספרת ב${levelText}.` : `, it counts at ${levelText}.`);
  return out;
}

/**
 * The card for the take that just credited a piece: it made the piece learned (a clean whole run that scores) or raised its
 * credited level. Null for every other take. `before` / `after`: repStateOf of the plan before and after the take.
 */
export function creditCardOf(
  before: Pick<RepState, 'state' | 'tierHW'>,
  after: Pick<RepState, 'state' | 'tierHW' | 'tier' | 'u' | 'acc' | 'at'>,
  ctx: Pick<RepCtx, 'level' | 'verified' | 'model'>,
  target: number,
): CreditCard | null {
  if (after.u === null || after.state === 'learning') return null;
  const newly = before.state === 'learning';
  const rose = after.tierHW !== null && (before.tierHW ?? -1) < after.tierHW;
  if (!newly && !rose) return null;
  const level = after.tier ?? after.tierHW;
  if (level === null) return null;
  const own = creditedTier(1, ctx, 1)?.tier ?? level;
  const ev: CreditEv = { tempo: Math.round(after.u * target), target, acc: after.acc === null ? null : Math.round(after.acc * 100), level, slower: after.u < 1 - 1e-9 };
  return { ev, at: after.at, own, next: level < own ? fullLevelOptions(ctx, target, own) : [] };
}
