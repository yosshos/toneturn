// The ONE variation ranker (docs/research/VARIATION-AUDIT.md P1, owner 2026-12-17). Every place that chooses which
// variation, step or variant comes next ranks its candidates here: the Drills selector (drills/variation.ts
// pickVariation, its improvisation constraints and the combination's stacking), the chart player's harmonic step
// (harmony/variant.ts pickStep) and the learned piece's variants (piece/pieceVariants.ts pieceVariantOffer). Pure.
//
// Selection = variety x weakness x open level:
//  - OPEN LEVEL: a candidate is a candidate only when it is open (the caller's `open`: the axis opens by its sub-area's
//    level, and the variation item itself went through the offer gate, not only its base item).
//  - VARIETY: the last mark / combination is never offered again (`avoid`; 'drop' for a draw that may also be a plain
//    take, 'last' for a list the learner walks), and a caller's `first` group (an unmet session slot) leads.
//  - WEAKNESS: score = use / the most used candidate's use + the axis's measured clean share; the LOWEST score comes
//    first: the axis this learner practised least and did worst on.
//
// THE UNKNOWN-SUCCESS RULE (the audit's odd case, documented): an axis with no measured share used to count 0, "the
// weakest", so an UNTRIED axis always beat a MEASURED-weak one, whatever the evidence. Now an unmeasured axis takes a
// PRIOR equal to the learner's mean clean share over the axes measured so far (NO_EVIDENCE = 0.5 when none is measured:
// then every axis shares it and the order is the least-used order of before). An untried axis still leads while it is
// the least used (its use term is 0), but a measured axis that is clearly worse than the learner's average, and not
// over-used, now comes first.

/** What the learner's record says of the axes (variationAxes axisUse / axisWeak, or a step's own tallies). */
export interface RankEvidence {
  /** Takes per axis over every key and piece (absent: none). */
  use?: Partial<Record<string, number>>;
  /** Measured clean share per axis, 0..1 (absent: not measured). */
  weak?: Partial<Record<string, number>>;
}

/** The prior share of an unmeasured axis when nothing at all is measured (it is the same for every axis then). */
export const NO_EVIDENCE = 0.5;

/** The prior of an axis with no measured share: the learner's mean over the measured axes (NO_EVIDENCE when none). */
export function successPrior(weak: RankEvidence['weak']): number {
  const xs = Object.values(weak ?? {}).filter((x): x is number => typeof x === 'number' && Number.isFinite(x));
  return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NO_EVIDENCE;
}

/** The score of an axis among `axes` (lowest first): its use over the most used axis's, plus its measured share (the
 *  prior when unmeasured). */
export function axisScorer(ev: RankEvidence, axes: readonly string[]): (a: string) => number {
  const top = Math.max(1, ...axes.map((a) => ev.use?.[a] ?? 0));
  const prior = successPrior(ev.weak);
  return (a) => (ev.use?.[a] ?? 0) / top + (ev.weak?.[a] ?? prior);
}

export interface RankOpts<T> {
  /** The axis a candidate belongs to (the unit of use and weakness). */
  axisOf: (c: T) => string;
  /** The candidate's mark, compared with `avoid`. */
  markOf?: (c: T) => string;
  /** Marks never offered again (the last one, the last combination). */
  avoid?: Iterable<string>;
  /** 'drop' (default): an avoided candidate is out; 'last': it only comes after every other. */
  avoidMode?: 'drop' | 'last';
  /** Is the candidate open (level, offer gate)? Default: all. */
  open?: (c: T) => boolean;
  /** A group that leads whatever the score (an unmet session slot). */
  first?: (c: T) => boolean;
  /** Further keys, compared after the score when it ties (a list, lexicographic, lower first). */
  then?: (c: T) => number[];
  /** The last tie-break (a deterministic draw), lower first. */
  tie?: (c: T) => number;
  /** The learner's weakest axis leads outright (the learned piece's offer, SPEC-LEVELS-BY-COMBINATION §6.4, the owner's
   *  example): the measured share (the prior when unmeasured) first, the use (scaled) after it. Default: the blend, use
   *  and share added (the Drills selector). */
  weakFirst?: boolean;
  /** The axes whose use sets the scale (the most used one is 1): default, the axes of the candidates ranked. */
  scope?: readonly string[];
}

export interface Ranked<T> {
  c: T;
  axis: string;
  score: number;
  /** The candidate's place in the input (the stable order). */
  at: number;
}

const EPS = 1e-9;

/** The candidates, best first: open ones only, the avoided dropped (or last), a `first` group ahead, then the lowest
 *  score, then `then`, then `tie`, then the input order. */
export function rankAxes<T>(cands: readonly T[], ev: RankEvidence, o: RankOpts<T>): Ranked<T>[] {
  const avoid = new Set(o.avoid ?? []);
  const live = cands.map((c, at) => ({ c, at })).filter(({ c }) => !o.open || o.open(c));
  const kept = o.avoidMode === 'last' ? live : live.filter(({ c }) => !(o.markOf && avoid.has(o.markOf(c))));
  const score = axisScorer(ev, o.scope ?? [...new Set(kept.map(({ c }) => o.axisOf(c)))]);
  const avoided = (c: T) => (o.avoidMode === 'last' && o.markOf ? avoid.has(o.markOf(c)) : false);
  const top = Math.max(1, ...(o.scope ?? [...new Set(kept.map(({ c }) => o.axisOf(c)))]).map((a) => ev.use?.[a] ?? 0));
  const prior = successPrior(ev.weak);
  const share = (axis: string) => ev.weak?.[axis] ?? prior;
  const rows = kept.map(({ c, at }) => ({ c, at, axis: o.axisOf(c), score: o.weakFirst ? share(o.axisOf(c)) : score(o.axisOf(c)) }));
  return rows.sort((x, y) => {
    if (o.first) {
      const d = Number(o.first(y.c)) - Number(o.first(x.c));
      if (d) return d;
    }
    const av = Number(avoided(x.c)) - Number(avoided(y.c));
    if (av) return av;
    if (Math.abs(x.score - y.score) > EPS) return x.score - y.score;
    if (o.weakFirst) {
      const d = (ev.use?.[x.axis] ?? 0) / top - (ev.use?.[y.axis] ?? 0) / top;
      if (Math.abs(d) > EPS) return d;
    }
    if (o.then) {
      const a = o.then(x.c);
      const b = o.then(y.c);
      for (let i = 0; i < Math.min(a.length, b.length); i++) if (Math.abs(a[i] - b[i]) > EPS) return a[i] - b[i];
    }
    if (o.tie) {
      const d = o.tie(x.c) - o.tie(y.c);
      if (d) return d;
    }
    return x.at - y.at;
  });
}

/**
 * The draw among the best: the tied-best axes (input order), one axis by the hash, then one of its candidates by the
 * hash (the hand split offers several splits: one axis). `h` is the caller's deterministic hash. null: no candidate.
 */
export function drawBest<T>(ranked: readonly Ranked<T>[], h: number): T | null {
  if (!ranked.length) return null;
  const least = ranked[0].score;
  const tied = ranked.filter((r) => Math.abs(r.score - least) < EPS).sort((a, b) => a.at - b.at);
  const axes = [...new Set(tied.map((r) => r.axis))];
  const axis = axes[(h >>> 12) % axes.length];
  const pool = tied.filter((r) => r.axis === axis);
  return (pool.length === 1 ? pool[0] : pool[(h >>> 16) % pool.length]).c;
}
