// Tendencies (docs/SPEC-PRACTICE-INTELLIGENCE.he.md §2, P1 "it notices"): what a take leans to, beyond its verdict.
// Two baselines (§2.1): position tendencies against the take's own tempo line (a constant lead or latency never moves
// them); the global lead and the speeding up against the click (latency already subtracted before analysis).
// Note classes from the score only (§2.2): the SUGGESTED fingering's thumb-under going out and 3/4-over coming back (a
// suggestion, never known — owner 2026-11-17; off when the player uses their own fingering), the top / bottom turn (after a
// run of ≥ 4 notes in one direction), the octave / chunk boundary (the tonic inside a run: where scale timing is least
// stable — van Vugt 2012; a crossing that lands on the tonic counts as neither), leaps of a 5th or more; everything else
// is "plain". Direction is measured on intervals. Swung items get neither (their off-beats sit on the player's ratio).
// One compact record per take (TakeTrace, ~250 B) is kept in shadow mode (storage/takeTraces.ts); a session's records
// are pooled for its end line (§4.3) only when a tendency is consistent across ≥ 10 takes (§2.3). Pure.
// Calibrated rules (piano tendency P1, the owner's labelled sessions of 2026-11-27/28: C, E♭, D normal; G a deliberate
// rush on the way down; B♭ a deliberate hesitation on the top note): the top-note hesitation flag (`topHesitation`) and
// no rush flag from `dir` (it does not separate G from normal variation) — the descent's own IOI slope is recorded
// instead (v2, `desc`), unflagged until enough normal sessions exist. Timing against the click is always relative to the
// session (`sessionRelativeLead`): the lead moved by session (−4 to −47 ms), never by key.

import type { Drill, NoteResult, TakeMetrics } from './types';
import { afterCrossing } from './touch';
import { crossingXs, timingOnly, type Xs } from '../fingering/xs';
import { hasDrawTable } from './switchLines';

export type Cls = 'xu' | 'xo' | 'top' | 'bot' | 'oct' | 'leap';
export const CLASSES: readonly Cls[] = ['xu', 'xo', 'top', 'bot', 'oct', 'leap'];

/** §5.3: the kind of a take — what it may change (the rest of the app reads these rules; P1 uses `tendencies`). */
/** SPEC-FINGERING §1.4: `fingering` = a take played as a fingering structure (blocks, position rhythm, a pause rung, a
 *  crossing cell, drums orchestration): the same zeros as `form`; kept off the item's record by its own path. */
/** SPEC-STOPPED-TAKES: `stopped` = a take the player stopped (its notes and errors up to there, `st`): kept, never pooled as a take. */
/** SPEC-VARIATION-STEPS §10.2: `baseline` = the session's on-the-beat reference take for time feel: it changes nothing. */
export type TakeKind = 'normal' | 'retention' | 'challenge' | 'slow' | 'form' | 'remedy' | 'review' | 'probe' | 'free' | 'fingering' | 'baseline' | 'stopped';
export const TAKE_KIND: Record<TakeKind, { history: boolean; staircase: boolean; passes: boolean; tendencies: boolean }> = {
  normal: { history: true, staircase: true, passes: true, tendencies: true },
  retention: { history: true, staircase: true, passes: false, tendencies: false },
  challenge: { history: true, staircase: false, passes: true, tendencies: false },
  slow: { history: false, staircase: false, passes: false, tendencies: false },
  form: { history: false, staircase: false, passes: false, tendencies: false },
  remedy: { history: false, staircase: false, passes: false, tendencies: false },
  review: { history: true, staircase: false, passes: false, tendencies: true },
  probe: { history: true, staircase: false, passes: true, tendencies: false },
  free: { history: false, staircase: false, passes: false, tendencies: false },
  fingering: { history: false, staircase: false, passes: false, tendencies: false },
  baseline: { history: false, staircase: false, passes: false, tendencies: false },
  stopped: { history: false, staircase: false, passes: false, tendencies: false },
};

export interface HandTrace {
  /** Matched single notes in the hand's line. */
  n: number;
  /** Random timing: SD of the residuals from the take's own tempo line, plain notes (ms). */
  sd: number;
  /** Per class: [mean residual minus plain notes of the same direction (ms, + = late), notes]. */
  cls: Partial<Record<Cls, [number, number]>>;
  /** Descending minus ascending played/written interval ratio of plain notes (%): negative = faster going down. */
  dir: number | null;
  /** Speeding up between runs of the same direction (%, + = the later run faster); absent on a single pass. */
  drift?: number;
  /** Plain notes' mean residual by pitch class (ms; review round 7): a note that is consistently off has no name, and
   *  it would bias every class it sits next to — the pooling then names no class for that hand. */
  pc?: Record<number, number>;
  /**
   * v2 (calibration 2026-11-28): the descent's inter-onset intervals — [slope, IOIs] — the change of the interval per
   * note along the descending runs (ms per note, in units of the trace's `ioi`; each run against its own mean, the turn
   * note left out so a top-note hesitation never reads as a rush). Negative = the intervals shorten on the way down (a
   * rush). Compared only relative to the session's own median `ioi` (`descentRelative`). Not flagged yet: the
   * thresholds come once enough normal sessions have accumulated (the G session's deliberate rush is one sample).
   */
  desc?: [number, number];
}
/**
 * v3 (SPEC-FINGERING F1, owner 2026-11-28): the per-note log of a MIDI keys take — one entry per written note of a hand
 * (R / L), in score order, as parallel arrays (no object per note; ~1–2 KB for a two-octave hands-together scale). Kept
 * for the calibration accounts' upload (cloud/calibUpload.ts); never pooled, never shown. Absent on microphone, not
 * comparable (`nc`), guitar / bass and drum takes.
 */
export interface NoteLog {
  /** The hand of each logged note: one character per note ('R' | 'L'). */
  h: string;
  /** The written onset in twelfths of a beat (a sixteenth = 3, a triplet eighth = 4). */
  b: number[];
  /** The written pitch (MIDI). */
  e: number[];
  /** The matched played pitch minus the written one (0 = the right key); null = no played note was matched. */
  p: (number | null)[];
  /** The onset residual against the grid (ms, + = late, integer): the note's deviation from the click minus the take's
   *  `lead` (deviation = d + lead; session-relative = d + `sessionRelativeLead` of the take). Null = not matched. */
  d: (number | null)[];
  /** Key velocity (1–127; 0 = not matched). */
  v: number[];
  /** Release vs the next note of the same hand's line: its note-off minus the next note's note-on (ms, integer; + =
   *  overlap / legato, − = a gap); null = no note-off, no next note, a chord note or not matched. */
  o: (number | null)[];
  /** The class of each note in its hand's single line, from the EXPECTED fingering (the player's own numbers where
   *  entered, else the suggestion; none when own fingering is marked without a number): 'u' thumb under going out,
   *  'o' 3/4 over the thumb coming back, 't' top turn, 'b' bottom turn, 'c' the figure's boundary (octave / chunk),
   *  'l' a leap of a 5th or more, '.' plain, '-' a chord note (not in a single line). A crossing wins over the boundary
   *  here (the trace's class means give the boundary priority). */
  x: string;
  /** The expected finger per note (one digit; '0' = none). */
  f: string;
}

/** The longest per-note log kept (notes): ~2.9 KB at most; a longer take logs its first NOTE_LOG_MAX notes. SPEC-FINGERING
 *  F1b: 120, so a 4-octave hands-together scale (114 notes) logs whole and keeps its descent. */
export const NOTE_LOG_MAX = 120;

/** SPEC-FINGERING §15.4: a take's fingering content and its report label. */
export interface TraceFg {
  /** The structure: blocks A, position rhythm B, a pause rung C, a crossing cell G, drums orchestration O, or a straight take. */
  s: 'A' | 'B' | 'C' | 'G' | 'O' | 'straight';
  /** The pause rung (C). */
  p?: 0 | 1 | 2 | 3;
  /** A plan-check take. */
  plan?: boolean;
  /** Expected long or pause notes missed (indices), B / C. */
  map?: number[];
  /** The report: OK, slipped right / left / hand unknown. */
  rep?: 'ok' | 'sR' | 'sL' | 's?';
  /** Which question (or the unasked slip mark) gave it. */
  tp?: 'cold' | 'top' | 'spot' | 'shadow' | 'mark';
  /** Played under a fingering hold. */
  held?: boolean;
}

/** SPEC-FINGERING §16.2: a shadow flag logged on the trace (never offered). */
export interface TraceShadow {
  src: 'T1' | 'T2';
  group: string;
  c?: number;
  delta?: number;
  t?: number;
  strength?: number;
}

export interface TakeTrace {
  /** 1 = before the descent slope; 2 = with `desc` (2026-11-28); 3 = with the per-note log `nl` (2026-11-28); 4 = with the
   *  fingering fields `fs`, `vr`, `cell`, `xs`, `to`, `cd` (SPEC-FINGERING F1b); 5 = with the diagnosis `wv` / `wvN`
   *  (SPEC-DIAGNOSTIC-FEEDBACK §8, a v4 trace that carries one); 6 = with the drawn line `vy` (SPEC-SCALE-SWITCHING §4.2),
   *  diagnosed or not. From v6 on `v` no longer tells whether a trace was diagnosed: only `wv` / `wvN` do (no reader
   *  depends on it; the only `v` reader is `t.v < 4`, fingering/evidence.ts). */
  v: 1 | 2 | 3 | 4 | 5 | 6;
  id: string;
  fam: string;
  at: string;
  /** The played tempo (beats per minute of the analysed drill's beat) and the written interval between notes of the
   *  busiest hand at it (ms). */
  bpm: number;
  ioi: number;
  src: 'midi' | 'mic';
  /** SPEC-INPUT-SOURCE R5: a microphone take on a keys item that expects MIDI — kept on the device, never pooled, never
   *  uploaded for calibration. */
  nc?: boolean;
  /** SPEC-STOPPED-TAKES (kind `stopped`): where it stopped and what was wrong before; the trace holds that part only. */
  st?: import('../takes/stopped').StopMark;
  /** Not a piano take (guitar / bass over MIDI or mic): recorded for calibration, never pooled (§2.5). */
  other?: boolean;
  kind: TakeKind;
  verdict: 'clean' | 'almost' | 'not';
  /** Mean onset vs the click (ms, + = late), after the input's latency. */
  lead: number | null;
  /** Speeding up between runs of the same direction (%, + = faster later; the mean of the hands'). */
  drift: number | null;
  /** A swung item: no direction or class measures (§7 measures swing). */
  swing?: boolean;
  /** The click was thinned on this take (coach.ts, owner 2026-11-27): the timing noise is not the full click's. */
  click?: string;
  R?: HandTrace;
  L?: HandTrace;
  /** Right minus left at shared onsets (ms, + = right later), going up / going down. */
  sync?: { up: number | null; down: number | null };
  /** v3: the per-note log (MIDI keys takes only; see NoteLog). */
  nl?: NoteLog;
  /** v4 (SPEC-FINGERING §2.2): the fingering signature (§1.2) the take was played with. */
  fs?: string;
  /** v4: the take's variant / feel / fingering structure when not straight (`drill.spec.variant` when not 'even'; 'A', 'B',
   *  'C', 'G', 'O' for fingering structures). Absent = straight. */
  vr?: string;
  /** v4: the cell key (§1.1): pooling across the cell's items. */
  cell?: string;
  /** v4: per hand, the crossing groups' residuals, the local SD and the sites (§1.3), from the full log. */
  xs?: Xs;
  /** v4: the cell's cold take (today's cold rule and no fingering sounding mark today, §9.8 item 7). */
  cd?: boolean;
  /** v4: a failed take that failed on timing only (every matched note the right key, nothing missed). */
  to?: boolean;
  /** v4: fingering content and the report (§15.4). */
  fg?: TraceFg;
  /** v4: a shadow flag that fired on this take (§16.2; calibration accounts). */
  fgShadow?: TraceShadow;
  /** SPEC-FINGERING 0.182: a train-run stop that would have fired (shadow mode; nothing was shown). */
  fgStopShadow?: { hand: 'R' | 'L'; group: string; sitePc: number | null; stopBpm: number };
  /** v5 (SPEC-DIAGNOSTIC-FEEDBACK §8): the diagnosis that passed its gates (Phase 1a: shadow), or the near miss. */
  wv?: import('../diagnose').Wv;
  wvN?: import('../diagnose').WvN;
  /** v6 (SPEC-SCALE-SWITCHING §4.2): the drawn line the take played (`DrillSpec.vary`; items with a draw table only):
   *  re-grading, the fast path and the label review regenerate the take's own line from it. */
  vy?: number;
}

/** SPEC-SCALE-SWITCHING §4.2: the `vary` a take of this spec played (absent = 0), for items with a draw table only. */
export const vyOf = (s: Drill['spec']): number | undefined => (hasDrawTable(s) ? (s.vary ?? 0) : undefined);

const r1 = (x: number) => Math.round(x * 10) / 10;
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const k = s.length >> 1;
  return s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2;
};
const sd = (xs: number[]) => {
  if (xs.length < 2) return 0;
  const m = mean(xs);
  return Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / (xs.length - 1));
};
/** Least squares y = a + b x, trimmed once at 3 × the median absolute residual. */
function fit(xs: number[], ys: number[]): { a: number; b: number; res: number[] } {
  const one = (ix: number[]) => {
    const X = ix.map((i) => xs[i]);
    const Y = ix.map((i) => ys[i]);
    const mx = mean(X);
    const my = mean(Y);
    const sxx = X.reduce((s, x) => s + (x - mx) ** 2, 0);
    const b = sxx > 0 ? X.reduce((s, x, k) => s + (x - mx) * (Y[k] - my), 0) / sxx : 0;
    return { a: my - b * mx, b };
  };
  const all = xs.map((_, i) => i);
  let f = one(all);
  const res0 = xs.map((x, i) => ys[i] - (f.a + f.b * x));
  const mad = median(res0.map((r) => Math.abs(r))) || 1;
  const keep = all.filter((i) => Math.abs(res0[i]) <= 3 * mad * 1.4826 + 1e-9);
  if (keep.length >= 4 && keep.length < all.length) f = one(keep);
  return { ...f, res: xs.map((x, i) => ys[i] - (f.a + f.b * x)) };
}

type Pt = { r: NoteResult; beat: number; pitch: number; dev: number; on: number };

/** P1 measures these items only (review round 4: a list, not a pattern): plain scales and arpeggios. SPEC-SCALE-SWITCHING
 *  §4.2: the switch families (k-switch, k-changes, g-/b-…) stay outside it by design: one item id plays many start
 *  degrees (`vary`), so its crossings would pool different fingerings (and the call site passes no `fs` for them). */
export const CLASSED_FAMILIES: ReadonlySet<string> = new Set(['scales', 'arpeggios', 'control']);
const classedKind = (kind: string | undefined) => kind === 'scale' || /^arp-/.test(kind ?? '');

/** A swung item: its off-beats sit on the player's own ratio (§7), so no straight-grid direction or class measures. */
export const isSwing = (drill: Drill): boolean => !!drill.spec.swing || drill.swingRatio !== undefined || !!drill.goal?.bass?.swing || drill.notes.some((n) => n.swing);

/** One take's trace, or null when there is too little to say (fewer than 8 matched notes, free time, no timing). */
export function takeTrace(drill: Drill, m: TakeMetrics, o: { at: string; src: 'midi' | 'mic'; /** R5: not comparable (kept, never pooled or uploaded) */ nc?: boolean; kind: TakeKind; /** a piano take (guitar / bass are recorded, never pooled in P1) */ piano?: boolean; /** the player uses their own fingering on this item: the suggested crossings say nothing (owner 2026-11-17) */ ownFingering?: boolean; /** the player's own finger numbers per note index (0 = not entered), for the per-note log's expected fingering */ ownFingers?: number[]; /** v4: the cell's cold take (SPEC-FINGERING §2.2 `cd`) */ cold?: boolean; /** v4: the fingering signature */ fs?: string; /** v4: the cell key */ cell?: string; /** v4: a fingering structure ('A' | 'B' | 'C' | 'G' | 'O'), or the SP feel id */ vr?: string; /** v4: the fingering content */ fg?: TraceFg; /** a stopped take's mark (kind `stopped`) */ st?: TakeTrace['st'] }): TakeTrace | null {
  if (drill.untimed || o.kind === 'free') return null;
  const per = m.perNote ?? [];
  // the written single notes of each hand (no other written note of the same hand at the same beat), in score order:
  // classes come from the score; the played notes are attached afterwards (a missed note never shifts a class)
  const solo = (r: NoteResult) => !per.some((x) => x !== r && x.exp.hand === r.exp.hand && Math.abs(x.exp.beat - r.exp.beat) < 1e-4);
  const lines: Record<'R' | 'L', NoteResult[]> = { R: [], L: [] };
  for (const r of per) if ((r.exp.hand === 'R' || r.exp.hand === 'L') && solo(r)) lines[r.exp.hand].push(r);
  for (const h of ['R', 'L'] as const) lines[h].sort((a, b) => a.exp.beat - b.exp.beat);
  const ok = (r: NoteResult) => !!r.played && r.dev !== null && Number.isFinite(r.dev) && Math.abs(r.dev) < 400 && r.ok;
  const pts = (h: 'R' | 'L'): Pt[] => lines[h].filter(ok).map((r) => ({ r, beat: r.exp.beat, pitch: r.exp.pitch, dev: r.dev as number, on: r.played!.on }));
  const P = { R: pts('R'), L: pts('L') };
  const all = [...P.R, ...P.L];
  if (all.length < 8) return null;
  // the played ms per beat, from the data itself (robust to the note value the take was played at)
  const rates: number[] = [];
  for (const h of ['R', 'L'] as const)
    for (let i = 1; i < P[h].length; i++) {
      const db = P[h][i].beat - P[h][i - 1].beat;
      if (db > 1e-4) rates.push((P[h][i].on - P[h][i - 1].on) / db);
    }
  if (rates.length < 4) return null;
  const msPerBeat = median(rates);
  if (!(msPerBeat > 20 && msPerBeat < 5000)) return null;
  const busy = P.R.length >= P.L.length ? P.R : P.L;
  const steps = busy.slice(1).map((p, i) => p.beat - busy[i].beat).filter((d) => d > 1e-4);
  const stepBeats = steps.length ? median(steps) : 0.5;
  const ioi = r1(stepBeats * msPerBeat);
  // the global baseline: the click (the mean lead)
  // (owner 2026-12-13: a take graded with its steady offset removed keeps the raw lead in the trace; the per-note log is
  // relative to the judged one)
  const leadJ = r1(mean(all.map((p) => p.dev)));
  const lead = r1(leadJ + (m.steadyOffset?.ms ?? 0));
  const tonic = (((drill.tonic?.key ?? drill.spec.key) % 12) + 12) % 12; // fallback for an empty line
  const swing = isSwing(drill);
  // P1 measures straight, even scales and arpeggios only (review round 3): a dotted / grouped / accent-shift item has its
  // own rhythm on purpose, a chromatic scale has no thumb-under pattern, swing is §7's
  const variant = drill.spec.variant ?? 'even';
  // …and only when every hand's written notes are evenly spaced (a groove or a written rhythm has its own timing)
  const even = (['R', 'L'] as const).every((h) => {
    const st = lines[h].slice(1).map((r, i) => r.exp.beat - lines[h][i].exp.beat).filter((d) => d > 1e-4);
    return !st.length || st.every((d) => Math.abs(d - st[0]) < 1e-3);
  });
  const classed = !swing && even && variant === 'even' && drill.spec.scale !== 'chromatic' && CLASSED_FAMILIES.has(drill.spec.family) && classedKind(drill.spec.kind);
  /** The first two notes (the count-in settling) and the last five (a phrase's ending, a ritardando) are edges (§2.2). */
  const EDGE_START = 2;
  const notesPerBeat = steps.length ? 1 / median(steps) : 2;
  const EDGE_END = Math.max(5, Math.round(2 * notesPerBeat));
  const hand = (h: 'R' | 'L', useCross = true): HandTrace | undefined => {
    const line = lines[h];
    const played = P[h];
    if (played.length < 6) return undefined;
    const N = line.length;
    const pitch = (i: number) => line[i].exp.pitch;
    const runBefore = (i: number, d: number) => {
      let k = 0;
      for (let j = i; j > 0 && Math.sign(pitch(j) - pitch(j - 1)) === d; j--) k++;
      return k;
    };
    // the figure's boundary (§2.2): where the pattern repeats — the pitch class the hand's line starts on (the tonic of a
    // scale; the bass note of an inversion; the root of an arpeggio on another degree)
    const boundary = N ? (((pitch(0) % 12) + 12) % 12) : tonic;
    // the classes of the written line; 'skip' = an edge. A suggested crossing ON the boundary is the boundary (a place
    // in the figure — the suggested thumb starts each repeat of an arpeggio; no claim about fingers: owner 2026-11-17)
    const cls: (Cls | 'skip' | null)[] = line.map((r, i) => {
      if (i < EDGE_START || i >= N - EDGE_END) return 'skip';
      if (!classed) return null;
      const p = pitch(i);
      const prev = line[i - 1].exp;
      const next = line[i + 1].exp;
      if (p > prev.pitch && p > next.pitch && runBefore(i, 1) >= 3) return 'top';
      if (p < prev.pitch && p < next.pitch && runBefore(i, -1) >= 3) return 'bot';
      // the crossing points come from the SUGGESTED fingering (owner 2026-11-17: a suggestion, never known): none when the
      // player marked their own fingering for this item
      const cross = useCross && !o.ownFingering && afterCrossing(prev, r.exp);
      const onBoundary = (((p % 12) + 12) % 12) === boundary;
      if (onBoundary) return 'oct';
      if (cross) return r.exp.finger === 1 ? 'xu' : 'xo';
      if (Math.abs(p - prev.pitch) >= 7) return 'leap';
      return null;
    });
    const ok_ = line.map((r) => ok(r));
    const dev = (i: number) => line[i].dev as number;
    const beat = (i: number) => line[i].exp.beat;
    // monotone runs of the written line (turn notes end one run and start the next)
    const runOf: number[] = new Array(N).fill(-1);
    const runs: { d: number; idx: number[] }[] = [];
    for (let i = 1; i < N; i++) {
      const d = Math.sign(pitch(i) - pitch(i - 1));
      if (!d) continue;
      if (!runs.length || runs[runs.length - 1].d !== d) runs.push({ d, idx: [i - 1] });
      runs[runs.length - 1].idx.push(i);
      runOf[i] = runs.length - 1;
    }
    // each run's own tempo line through its PLAIN played notes (a trend across the take never leaks into a class)
    // a run with only two plain notes (a short arpeggio) is referenced by their mean instead of a line
    const lineOf = runs.map((r) => {
      const pts = r.idx.filter((i) => cls[i] === null && ok_[i]);
      if (pts.length >= 3) return fit(pts.map(beat), pts.map(dev));
      if (pts.length === 2) return { a: mean(pts.map(dev)), b: 0, res: [] as number[] };
      return null;
    });
    const predict = (run: number, i: number) => {
      const l = lineOf[run];
      return l ? l.a + l.b * beat(i) : null;
    };
    const place = (i: number) => {
      const f = beat(i) - Math.floor(beat(i) + 1e-6);
      return Math.round(f * 12) % 12;
    };
    /** Note i predicted from the nearest ≤ 8 plain played notes of its run (review round 5): one level per place in the
     *  beat and one shared slope (a lilt is a level, a tempo trend is the slope); ≥ 2 references at i's own place. */
    /** Least squares over notes js: one level per place in the beat and one shared slope (dev = c_place + b·(beat − b0)).
     *  The levels by place and the slope, or null when it can't be solved. */
    const solve = (js: number[], b0: number): { level: Map<number, number>; b: number } | null => {
      const places = [...new Set(js.map(place))];
      const P = places.length;
      const K = P + 1;
      if (js.length < K + 1) return null;
      const A: number[][] = Array.from({ length: K }, () => new Array(K + 1).fill(0));
      for (const j of js) {
        const row = new Array(K).fill(0);
        row[places.indexOf(place(j))] = 1;
        row[P] = beat(j) - b0;
        for (let r = 0; r < K; r++) {
          for (let c = 0; c < K; c++) A[r][c] += row[r] * row[c];
          A[r][K] += row[r] * dev(j);
        }
      }
      for (let c = 0; c < K; c++) {
        let q = c;
        for (let r = c + 1; r < K; r++) if (Math.abs(A[r][c]) > Math.abs(A[q][c])) q = r;
        if (Math.abs(A[q][c]) < 1e-9) return null;
        [A[c], A[q]] = [A[q], A[c]];
        for (let r = 0; r < K; r++) if (r !== c) {
          const f = A[r][c] / A[c][c];
          for (let k = c; k <= K; k++) A[r][k] -= f * A[c][k];
        }
      }
      return { level: new Map(places.map((pl, k) => [pl, A[k][K] / A[k][k]])), b: A[P][K] / A[P][P] };
    };
    /** Note i predicted from up to 6 nearest plain played notes of its run ON ONE SIDE of it (`side` −1 before, +1 after;
     *  0 both), with ≥ 2 at i's own place in the beat. */
    const sidePredict = (run: number, i: number, side: -1 | 0 | 1): number | null => {
      const near = runs[run].idx.filter((j) => j !== i && cls[j] === null && ok_[j] && (side === 0 || Math.sign(j - i) === side)).sort((a, b) => Math.abs(a - i) - Math.abs(b - i)).slice(0, side === 0 ? 8 : 6);
      if (near.filter((j) => place(j) === place(i)).length < 2) return null;
      const f = solve(near, beat(i));
      return f ? (f.level.get(place(i)) ?? null) : null;
    };
    // residuals of plain notes against their run's line: the hand's random timing
    const plainRes: number[] = [];
    for (let i = 0; i < N; i++) if (cls[i] === null && ok_[i] && runOf[i] >= 0) {
      const pr = predict(runOf[i], i);
      if (pr !== null) plainRes.push(dev(i) - pr);
    }
    const out: HandTrace = { n: played.length, sd: r1(sd(plainRes)), cls: {}, dir: null };
    if (classed)
      for (const c of CLASSES) {
        const diffs: number[] = [];
        for (let i = 0; i < N; i++) {
          if (cls[i] !== c || !ok_[i]) continue;
          // a class note against a LOCAL line through the nearest plain notes of its run at the same place in the beat
          // (review round 4: a whole-run line misses a tempo curve; a long-short lilt is a place-in-the-beat effect) —
          // a turn note against both sides, extended to it
          const own = runOf[i];
          const turn = (c === 'top' || c === 'bot') && own >= 0 && own + 1 < runs.length && runs[own + 1].idx[0] === i;
          // the evidence from each side separately (a turn: the run before and the run after; else before and after it
          // in its run): both sides must lean the same way — a real effect shows on both, a biased neighbour on one
          const pBefore = own >= 0 ? sidePredict(own, i, turn ? 0 : -1) : null;
          const pAfter = turn ? sidePredict(own + 1, i, 0) : own >= 0 ? sidePredict(own, i, 1) : null;
          const sides = [pBefore, pAfter].filter((x): x is number => x !== null).map((pr) => dev(i) - pr);
          if (sides.length === 2 && Math.sign(sides[0]) !== Math.sign(sides[1])) continue;
          if (sides.length) diffs.push(mean(sides));
        }
        if (diffs.length) out.cls[c] = [r1(mean(diffs)), diffs.length];
      }
    // a figure whose suggested crossings leave no plain reference for its places (technique gaps 2026-12-07: the
    // standard triad-arpeggio fingering in every key — a black-key start or the LH puts the crossing beside the boundary,
    // so one plain note per octave is left): the places are measured without the crossings rather than not at all
    const POS: Cls[] = ['oct', 'top', 'bot'];
    if (useCross && classed && cls.some((c) => c === 'xu' || c === 'xo') && cls.some((c) => POS.includes(c as Cls)) && !POS.some((c) => out.cls[c])) return hand(h, false);
    // plain notes' residual by pitch class, against both sides of their run (review round 7)
    if (classed) {
      const byPc: Record<number, number[]> = {};
      for (let j = 0; j < N; j++) {
        if (cls[j] !== null || !ok_[j] || runOf[j] < 0) continue;
        const pr = sidePredict(runOf[j], j, 0);
        if (pr === null) continue;
        (byPc[((pitch(j) % 12) + 12) % 12] ??= []).push(dev(j) - pr);
      }
      if (Object.keys(byPc).length) out.pc = Object.fromEntries(Object.entries(byPc).map(([k, v]) => [k, r1(mean(v))]));
    }
    // direction (scales / arpeggios, straight, parallel motion): each run's tempo from its slope over its plain notes,
    // with one level per place in the beat (review round 6: interval medians let one late note swing the result); the
    // down runs' tempo against the up runs'. In a single pass this also carries a tempo change across the take — the
    // words say only what is measured ("the way down comes out faster than the way up")
    const contrary = drill.spec.motion === 'contrary';
    if (classed && !contrary) {
      const ups: number[] = [];
      const downs: number[] = [];
      for (const r of runs) {
        const js = r.idx.filter((j) => cls[j] === null && ok_[j]);
        if (js.length < 4) continue;
        const f = solve(js, beat(js[0]));
        if (f) (r.d > 0 ? ups : downs).push(f.b);
      }
      if (ups.length && downs.length) out.dir = r1(((mean(downs) - mean(ups)) / msPerBeat) * 100);
    }
    // v2: the descent's IOI slope (calibration 2026-11-28) — each descending run's intervals (ms per written step of the
    // busiest hand, so in the trace's `ioi` units) against their place in the run, each run around its own mean; the turn
    // note (the run's first) and the edges left out. Recorded only (see HandTrace.desc).
    if (classed && !contrary) {
      const xs: number[] = [];
      const ys: number[] = [];
      for (const r of runs) {
        if (r.d >= 0) continue;
        const js = r.idx.slice(1).filter((j) => cls[j] !== 'skip' && ok_[j]);
        const pts: { k: number; ioi: number }[] = [];
        for (let q = 1; q < js.length; q++) {
          const a = js[q - 1];
          const b = js[q];
          const wb = beat(b) - beat(a);
          if (wb <= 1e-4 || b - a !== 1) continue;
          pts.push({ k: q, ioi: ((line[b].played!.on - line[a].played!.on) / wb) * stepBeats });
        }
        if (pts.length < 4) continue;
        const mk = mean(pts.map((x) => x.k));
        const mi = mean(pts.map((x) => x.ioi));
        for (const x of pts) {
          xs.push(x.k - mk);
          ys.push(x.ioi - mi);
        }
      }
      const sxx = xs.reduce((a, x) => a + x * x, 0);
      if (xs.length >= 6 && sxx > 0) out.desc = [r1(xs.reduce((a, x, i) => a + x * ys[i], 0) / sxx), xs.length];
    }
    // speeding up (§2.1): only between runs of the SAME direction (the first ascent against a later one)
    if (classed) {
      const ratiosOf = (r: { idx: number[] }) => {
        const xs: number[] = [];
        for (let k = 1; k < r.idx.length; k++) {
          const a = r.idx[k - 1];
          const b = r.idx[k];
          if (cls[a] === 'skip' || cls[b] === 'skip' || !ok_[a] || !ok_[b]) continue;
          const written = (beat(b) - beat(a)) * msPerBeat;
          if (written <= 1e-3) continue;
          const ratio = 1 + (dev(b) - dev(a)) / written;
          if (ratio > 0.3 && ratio < 3) xs.push(ratio);
        }
        return xs;
      };
      const changes: number[] = [];
      for (const d of [1, -1]) {
        const rs = runs.filter((r) => r.d === d).map(ratiosOf).filter((xs) => xs.length >= 4);
        if (rs.length >= 2) changes.push((median(rs[0]) - median(rs[rs.length - 1])) * 100);
      }
      if (changes.length) out.drift = r1(mean(changes));
    }
    return out;
  };
  const R = hand('R');
  const L = hand('L');
  const drifts = [R?.drift, L?.drift].filter((x): x is number => x !== undefined);
  const drift = drifts.length ? r1(mean(drifts)) : null;
  // hands together: right minus left at shared written onsets, by the right hand's direction
  let sync: TakeTrace['sync'];
  const left = new Map(P.L.map((p) => [p.beat.toFixed(3), p]));
  const ups: number[] = [];
  const downs: number[] = [];
  const rLine = lines.R;
  const rIdx = new Map(rLine.map((r, i) => [r, i]));
  P.R.forEach((p) => {
    const q = left.get(p.beat.toFixed(3));
    const i = rIdx.get(p.r);
    if (!classed || !q || i === undefined || i < EDGE_START || i >= rLine.length - EDGE_END || drill.spec.motion === 'contrary') return;
    const d = rLine[i].exp.pitch - rLine[i - 1].exp.pitch;
    if (!d) return;
    (d > 0 ? ups : downs).push(p.dev - q.dev);
  });
  if (ups.length >= 3 || downs.length >= 3) sync = { up: ups.length >= 3 ? r1(mean(ups)) : null, down: downs.length >= 3 ? r1(mean(downs)) : null };
  // v3: the per-note log — MIDI keys takes only (a piano take, comparable); never a microphone, guitar / bass or nc take
  const full = o.src === 'midi' && o.piano !== false && !o.nc ? noteLog(per, leadJ, o.ownFingering ? (o.ownFingers ?? []) : null, Infinity) : undefined;
  const nl = full && full.h.length > NOTE_LOG_MAX ? truncLog(full, NOTE_LOG_MAX) : full;
  // v4 (SPEC-FINGERING F1b): the crossing residuals from the FULL log (the stored log may be truncated)
  const xs = full && classed ? crossingXs(full, { notesPerBeat }) : null;
  const vr = o.vr ?? (variant !== 'even' ? variant : undefined);
  const to = m.verdict === 'not' && !!full && timingOnly(full) && per.every((r) => r.played !== null);
  // SPEC-SCALE-SWITCHING §4.2: v6 carries the drawn line
  const vy = vyOf(drill.spec);
  return {
    v: vy !== undefined ? 6 : 4,
    id: drill.itemId,
    fam: drill.spec.family,
    at: o.at,
    bpm: Math.round(60000 / msPerBeat),
    ioi,
    src: o.src,
    ...(o.nc ? { nc: true } : {}),
    ...(o.piano === false ? { other: true } : {}),
    kind: o.kind,
    // (a part played well is no clean take)
    verdict: o.st && m.verdict === 'clean' ? 'almost' : m.verdict,
    lead,
    drift,
    ...(swing ? { swing: true } : {}),
    ...(drill.click && drill.click !== 'all' ? { click: drill.click } : {}),
    ...(R ? { R } : {}),
    ...(L ? { L } : {}),
    ...(sync ? { sync } : {}),
    ...(nl ? { nl } : {}),
    ...(o.fs ? { fs: o.fs } : {}),
    ...(vr ? { vr } : {}),
    ...(o.cell ? { cell: o.cell } : {}),
    ...(xs ? { xs } : {}),
    ...(o.cold ? { cd: true } : {}),
    ...(to ? { to: true } : {}),
    ...(o.fg ? { fg: o.fg } : {}),
    ...(o.st ? { st: o.st } : {}),
    ...(vy !== undefined ? { vy } : {}),
  };
}

/** The first `max` notes of a per-note log (the stored copy of a long take). */
function truncLog(nl: NoteLog, max: number): NoteLog {
  return { h: nl.h.slice(0, max), b: nl.b.slice(0, max), e: nl.e.slice(0, max), p: nl.p.slice(0, max), d: nl.d.slice(0, max), v: nl.v.slice(0, max), o: nl.o.slice(0, max), x: nl.x.slice(0, max), f: nl.f.slice(0, max) };
}

/**
 * The per-note log (NoteLog) of one take (`perNote`): every written note of a hand, in score order, at most
 * NOTE_LOG_MAX. `own` = the player's own numbers by note index when the item is marked own fingering (null = the
 * suggestion is the expected fingering). `perNote[i]` is `drill.notes[i]` (analyze.ts), so the index is the note's. Pure.
 */
export function noteLog(per: NoteResult[], lead: number, own: number[] | null, max = NOTE_LOG_MAX): NoteLog | undefined {
  const idx = per.map((_, i) => i).filter((i) => per[i].exp.hand === 'R' || per[i].exp.hand === 'L');
  if (!idx.length) return undefined;
  const finger = (i: number): number => (own ? (own[i] ?? 0) : (per[i].exp.finger ?? 0));
  // each hand's single line (no other written note of the hand at the same beat), by beat
  const solo = (i: number) => !idx.some((j) => j !== i && per[j].exp.hand === per[i].exp.hand && Math.abs(per[j].exp.beat - per[i].exp.beat) < 1e-4);
  const cls = new Map<number, string>();
  const nextOf = new Map<number, number>();
  for (const h of ['R', 'L'] as const) {
    const line = idx.filter((i) => per[i].exp.hand === h && solo(i)).sort((a, b) => per[a].exp.beat - per[b].exp.beat);
    const pitch = (k: number) => per[line[k]].exp.pitch;
    const runBefore = (k: number, d: number) => {
      let n = 0;
      for (let j = k; j > 0 && Math.sign(pitch(j) - pitch(j - 1)) === d; j--) n++;
      return n;
    };
    const boundary = line.length ? (((pitch(0) % 12) + 12) % 12) : -1;
    line.forEach((i, k) => {
      if (k + 1 < line.length) nextOf.set(i, line[k + 1]);
      if (k === 0) return void cls.set(i, ((pitch(0) % 12) + 12) % 12 === boundary ? 'c' : '.');
      const p = pitch(k);
      const prev = per[line[k - 1]].exp;
      const next = k + 1 < line.length ? per[line[k + 1]].exp : null;
      if (next && p > prev.pitch && p > next.pitch && runBefore(k, 1) >= 3) return void cls.set(i, 't');
      if (next && p < prev.pitch && p < next.pitch && runBefore(k, -1) >= 3) return void cls.set(i, 'b');
      const fp = finger(line[k - 1]);
      const fn = finger(i);
      if (fp && fn && afterCrossing({ ...prev, finger: fp }, { ...per[i].exp, finger: fn })) return void cls.set(i, fn === 1 ? 'u' : 'o');
      if ((((p % 12) + 12) % 12) === boundary) return void cls.set(i, 'c');
      if (Math.abs(p - prev.pitch) >= 7) return void cls.set(i, 'l');
      cls.set(i, '.');
    });
  }
  const take = idx.slice(0, max);
  const int = (x: number) => Math.round(x);
  const out: NoteLog = { h: '', b: [], e: [], p: [], d: [], v: [], o: [], x: '', f: '' };
  for (const i of take) {
    const r = per[i];
    const pl = r.played;
    out.h += r.exp.hand;
    out.b.push(int(r.exp.beat * 12));
    out.e.push(r.exp.pitch);
    out.p.push(pl ? pl.pitch - r.exp.pitch : null);
    out.d.push(pl && r.dev !== null && Number.isFinite(r.dev) && Math.abs(r.dev) < 1000 ? int(r.dev - lead) : null);
    out.v.push(pl ? Math.max(0, Math.min(127, int(pl.vel))) : 0);
    const nx = nextOf.get(i);
    const npl = nx !== undefined ? per[nx].played : null;
    out.o.push(pl && pl.off !== null && Number.isFinite(pl.off) && npl ? int(pl.off - npl.on) : null);
    out.x += cls.get(i) ?? '-';
    out.f += String(Math.max(0, Math.min(9, finger(i) | 0)));
  }
  return out;
}

// ───────────────────────────── pooling (§2.3) ─────────────────────────────

type T2 = { en: string; he: string };
export interface Tendency {
  cell: string;
  mean: number;
  takes: number;
  t: number;
  line: T2;
}

/** The audible threshold for a timing contrast (§2.3): max(12 ms, 5 % of the interval; 7 % below 4 notes a second). */
export const msThreshold = (ioi: number) => Math.max(ioi < 150 ? 15 : 12, (ioi > 250 ? 0.07 : 0.05) * ioi);
/** A tempo-ratio contrast (speeding up, faster one way): 3 %. */
export const PCT_THRESHOLD = 3;
/** Takes needed before a session's tendency is named; the share of them leaning the same way. */
export const POOL_MIN = 10;
export const CONSISTENT = 0.7;
/** A turn note's natural lengthening (§2.2, ~10 ms): not a tendency. */
export const TURN_ALLOW = 10;

/** The words for a tendency (external focus: the sound and the pulse; a place in the scale, never a finger). Fixed
 *  sentences only (each is translated whole). */
function phrase(cell: string, m: number, both: boolean): T2 {
  const [kind, h, c] = cell.split(':') as [string, string | undefined, string | undefined];
  if (kind === 'drift') return m > 0 ? { en: 'Speeding up a little through the take.', he: 'קצת מאיץ לאורך הביצוע.' } : { en: 'Slowing down a little through the take.', he: 'קצת מאט לאורך הביצוע.' };
  if (kind === 'dir') {
    const down = m < 0;
    if (!both) return down ? { en: 'The way down comes out a little faster than the way up.', he: 'הירידה יוצאת קצת מהירה יותר מהעלייה.' } : { en: 'The way up comes out a little faster than the way down.', he: 'העלייה יוצאת קצת מהירה יותר מהירידה.' };
    if (h === 'R') return down ? { en: 'In the right hand the way down comes out a little faster than the way up.', he: 'ביד ימין הירידה יוצאת קצת מהירה יותר מהעלייה.' } : { en: 'In the right hand the way up comes out a little faster than the way down.', he: 'ביד ימין העלייה יוצאת קצת מהירה יותר מהירידה.' };
    return down ? { en: 'In the left hand the way down comes out a little faster than the way up.', he: 'ביד שמאל הירידה יוצאת קצת מהירה יותר מהעלייה.' } : { en: 'In the left hand the way up comes out a little faster than the way down.', he: 'ביד שמאל העלייה יוצאת קצת מהירה יותר מהירידה.' };
  }
  if (kind === 'sync') {
    const up = h === 'up';
    if (m > 0) return up ? { en: 'The right hand is a little behind going up.', he: 'יד ימין קצת מאחור בעלייה.' } : { en: 'The right hand is a little behind going down.', he: 'יד ימין קצת מאחור בירידה.' };
    return up ? { en: 'The left hand is a little behind going up.', he: 'יד שמאל קצת מאחור בעלייה.' } : { en: 'The left hand is a little behind going down.', he: 'יד שמאל קצת מאחור בירידה.' };
  }
  const late = m > 0;
  const W: Record<string, T2> = {
    top: late ? { en: 'The top note comes late.', he: 'הצליל העליון מאחר.' } : { en: 'The top note comes early.', he: 'הצליל העליון מקדים.' },
    bot: late ? { en: 'The bottom note comes late.', he: 'הצליל התחתון מאחר.' } : { en: 'The bottom note comes early.', he: 'הצליל התחתון מקדים.' },
    oct: late ? { en: 'A little late at the octave change.', he: 'קצת מאחר במעבר האוקטבה.' } : { en: 'A little early at the octave change.', he: 'קצת מקדים במעבר האוקטבה.' },
    // the fingering is a suggestion (owner 2026-11-17): the place is named by the suggested fingering, never as a fact
    xu: late ? { en: 'A little late where the suggested fingering passes the thumb under.', he: 'קצת מאחר בנקודה שבה האצבוע המוצע מעביר אגודל.' } : { en: 'A little early where the suggested fingering passes the thumb under.', he: 'קצת מקדים בנקודה שבה האצבוע המוצע מעביר אגודל.' },
    xo: late ? { en: 'A little late where the suggested fingering crosses back over the thumb.', he: 'קצת מאחר בנקודה שבה האצבוע המוצע חוזר מעל האגודל.' } : { en: 'A little early where the suggested fingering crosses back over the thumb.', he: 'קצת מקדים בנקודה שבה האצבוע המוצע חוזר מעל האגודל.' },
    leap: late ? { en: 'Landings after a leap come late.', he: 'הנחיתה אחרי קפיצה מאחרת.' } : { en: 'Landings after a leap come early.', he: 'הנחיתה אחרי קפיצה מקדימה.' },
  };
  return W[c ?? ''] ?? NOTHING;
}

/** The line when nothing is consistent over enough takes. */
export const NOTHING: T2 = { en: 'Nothing consistent today: steady playing.', he: 'שום דבר עקבי היום: נגינה יציבה.' };

/** The calibrated top-note hesitation (owner's labelled sessions 2026-11-27/28): per hand, per cell (the item in its
 *  key), at least this many MIDI takes with a top-note measure, a mean delay above HES_MS, and a share of takes above
 *  HES_MS beyond HES_SHARE. Only the B♭ hesitation session passes (R 31.9 ms / 76 %, L 26.5 ms / 56 %); the normal
 *  sessions stay under it (D, the largest: R 14.8 ms / 17 %). */
export const HES_MIN_TAKES = 8;
export const HES_MS = 20;
export const HES_SHARE = 0.55;
/** The coach's line for it: what is heard, matter-of-fact (§4.3: the sound, never a finger). */
export const HESITATION_LINE: T2 = { en: 'The top note waits a moment before the way down.', he: 'הצליל העליון מתעכב רגע לפני הירידה.' };

/** Takes that may feed a calibrated threshold: wired MIDI, a piano take, comparable, straight (any verdict). */
const calibratable = (t: TakeTrace) => t.src === 'midi' && !t.other && !t.nc && !t.swing && t.kind !== 'free';

/** Per cell and hand: the takes with a top-note measure, their mean delay (ms) and the share above HES_MS. */
export function topNoteStats(traces: TakeTrace[]): { cell: string; hand: 'R' | 'L'; takes: number; mean: number; share: number }[] {
  const by = new Map<string, number[]>();
  for (const t of traces) {
    if (!calibratable(t)) continue;
    for (const h of ['R', 'L'] as const) {
      const x = t[h]?.cls.top?.[0];
      if (x === undefined || !Number.isFinite(x)) continue;
      const k = `${t.id}|${h}`;
      (by.get(k) ?? by.set(k, []).get(k)!).push(x);
    }
  }
  return [...by].map(([k, xs]) => {
    const [cell, hand] = k.split('|') as [string, 'R' | 'L'];
    return { cell, hand, takes: xs.length, mean: r1(mean(xs)), share: xs.filter((x) => x > HES_MS).length / xs.length };
  });
}

/** The top-note hesitation over a session's takes, or null (the rule above, per hand; both hands → one line). */
export function topHesitation(traces: TakeTrace[]): Tendency | null {
  const hit = topNoteStats(traces).filter((x) => x.takes >= HES_MIN_TAKES && x.mean > HES_MS && x.share > HES_SHARE);
  if (!hit.length) return null;
  const best = hit.reduce((a, b) => (b.mean > a.mean ? b : a));
  const hands = new Set(hit.filter((x) => x.cell === best.cell).map((x) => x.hand));
  return { cell: hands.size > 1 ? 'hes:top' : `hes:${best.hand}:top`, mean: best.mean, takes: best.takes, t: 0, line: HESITATION_LINE };
}

/** Timing against the click, relative to the session (owner's sessions: the lead moved −4 to −47 ms by session, not by
 *  key): each take's lead minus the median of the session's leads. Any lead comparison goes through this — never an
 *  absolute lead. */
export function sessionRelativeLead(traces: TakeTrace[]): (number | null)[] {
  const ls = traces.map((t) => t.lead).filter((x): x is number => x !== null && Number.isFinite(x));
  if (!ls.length) return traces.map(() => null);
  const m = median(ls);
  return traces.map((t) => (t.lead === null || !Number.isFinite(t.lead) ? null : r1(t.lead - m)));
}

/** v2 descent slopes relative to the session (% of the session's median interval per note; + = slowing, − = rushing),
 *  per take and hand, or null. Recorded for the calibration only: no flag until enough normal sessions exist. */
export function descentRelative(traces: TakeTrace[]): { R: number | null; L: number | null }[] {
  const iois = traces.map((t) => t.ioi).filter((x) => x > 0);
  const base = iois.length ? median(iois) : 0;
  const rel = (d: [number, number] | undefined) => (d && base > 0 ? r1((d[0] / base) * 100) : null);
  return traces.map((t) => ({ R: rel(t.R?.desc), L: rel(t.L?.desc) }));
}

/** Takes whose tendencies count (§2.3): an eligible kind, clean or almost, wired MIDI (§2.5). */
export const eligible = (t: TakeTrace) => TAKE_KIND[t.kind].tendencies && t.verdict !== 'not' && t.src === 'midi' && !t.other && !t.nc;

/**
 * The strongest tendency over a session's takes (§2.3, §4.3), or null: ≥ POOL_MIN eligible takes, the cell present in
 * ≥ 6 of them, leaning the same way in ≥ 70 %, its mean beyond the audible threshold and ≥ 2.5 standard errors.
 * `enough` says whether there were enough takes to judge at all (else neither a tendency nor "nothing consistent").
 */
export function sessionTendency(traces: TakeTrace[]): { enough: boolean; top: Tendency | null } {
  // the calibrated top-note hesitation first (its own rule, ≥ 8 MIDI takes of the cell)
  const hes = topHesitation(traces);
  if (hes) return { enough: true, top: hes };
  // only takes that measured something count (review round 3): ten cadence or lick takes say nothing about timing
  const measured = (t: TakeTrace) => t.drift !== null || !!t.sync || (['R', 'L'] as const).some((h) => !!t[h] && (t[h]!.dir !== null || Object.keys(t[h]!.cls).length > 0));
  const ts = traces.filter((t) => eligible(t) && measured(t));
  if (ts.length < POOL_MIN) return { enough: false, top: null };
  const ioi = median(ts.map((t) => t.ioi));
  const cells = new Map<string, number[]>();
  const occs = new Map<string, number[]>();
  const add = (k: string, v: number | null | undefined) => {
    if (v === null || v === undefined || !Number.isFinite(v)) return;
    (cells.get(k) ?? cells.set(k, []).get(k)!).push(v);
  };
  for (const t of ts) {
    add('drift', t.drift);
    for (const h of ['R', 'L'] as const) {
      const x = t[h];
      if (!x) continue;
      add(`dir:${h}`, x.dir);
      for (const c of CLASSES) {
        add(`cls:${h}:${c}`, x.cls[c]?.[0]);
        if (x.cls[c]) (occs.get(`cls:${h}:${c}`) ?? occs.set(`cls:${h}:${c}`, []).get(`cls:${h}:${c}`)!).push(x.cls[c]![1]);
      }
    }
    for (const h of ['R', 'L'] as const) for (const [k, v] of Object.entries(t[h]?.pc ?? {})) add(`pc:${h}:${k}`, v);
    add('sync:up', t.sync?.up);
    add('sync:down', t.sync?.down);
  }
  const both = ts.some((t) => t.R) && ts.some((t) => t.L);
  const occ = new Map([...occs].map(([k, v]) => [k, median(v)]));
  let top: Tendency | null = null;
  let best = 0;
  // a plain note consistently off in a hand (it has no name): no class line for that hand (review round 7)
  const pcOff = new Set<string>();
  for (const [cell, xs] of cells) {
    if (!cell.startsWith('pc:') || xs.length < POOL_MIN) continue;
    const m0 = mean(xs);
    const s0 = sd(xs);
    const t0 = s0 > 0 ? m0 / (s0 / Math.sqrt(xs.length)) : 0;
    if (Math.abs(m0) >= 0.5 * msThreshold(ioi) && Math.abs(t0) >= 3) pcOff.add(cell.split(':')[1]);
  }
  for (const [cell, xs] of cells) {
    if (xs.length < POOL_MIN || cell.startsWith('pc:')) continue;
    if (cell.startsWith('cls:') && pcOff.has(cell.split(':')[1])) continue;
    const m = mean(xs);
    // a late top note is the calibrated hesitation rule's (topHesitation above), never the generic test
    if (/^cls:[RL]:top$/.test(cell) && m > 0) continue;
    const s = sd(xs);
    const t = s > 0 ? m / (s / Math.sqrt(xs.length)) : 0;
    const same = xs.filter((x) => Math.sign(x) === Math.sign(m)).length / xs.length;
    const theta = cell === 'drift' || cell.startsWith('dir:') ? PCT_THRESHOLD : cell.startsWith('sync:') ? Math.max(15, 0.04 * ioi) : msThreshold(ioi);
    // ~17 cells are looked at together (review: |t| ≥ 3 for all of them); a class met once or twice a take (a turn, the
    // octave change) is noisier per take: |t| ≥ 3.5
    const few = (occ.get(cell) ?? 9) < 2.5;
    // a turn note may lengthen naturally by ~10 ms (§2.2): tested beyond that allowance
    const turn = /:(top|bot)$/.test(cell);
    const mm = turn ? Math.sign(m) * Math.max(0, Math.abs(m) - TURN_ALLOW) : m;
    const tt = turn && s > 0 ? mm / (s / Math.sqrt(xs.length)) : t;
    if (same < CONSISTENT || Math.abs(mm) < theta || Math.abs(tt) < (few ? 3.5 : 3)) continue;
    const score = (Math.abs(mm) / theta) * Math.min(1, Math.abs(tt) / 3);
    if (score > best) {
      best = score;
      top = { cell, mean: r1(m), takes: xs.length, t: r1(t), line: phrase(cell, m, both) };
    }
  }
  // the same hand behind both ways: one line without a direction (review round 4)
  if (top && top.cell.startsWith('sync:')) {
    const other = cells.get(top.cell === 'sync:up' ? 'sync:down' : 'sync:up');
    if (other && other.length >= POOL_MIN && Math.sign(mean(other)) === Math.sign(top.mean) && Math.abs(mean(other)) >= 0.5 * Math.abs(top.mean))
      top = { ...top, cell: 'sync', line: top.mean > 0 ? { en: 'The right hand is a little behind the left.', he: 'יד ימין קצת מאחרת אחרי יד שמאל.' } : { en: 'The left hand is a little behind the right.', he: 'יד שמאל קצת מאחרת אחרי יד ימין.' } };
  }
  return { enough: [...cells.values()].some((xs) => xs.length >= POOL_MIN), top };
}
