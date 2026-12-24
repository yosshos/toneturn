// Diagnostic feedback §3.2 (docs/SPEC-DIAGNOSTIC-FEEDBACK.md): the note-sequence matcher. Pure.
//
// The take's onset clusters (≤ 60 ms) are aligned globally (Needleman–Wunsch) against the intended drill and against
// the siblings its family's generator supports — generated with `generate(spec')`, never assumed — at a cluster cost of
// 1 − weighted Jaccard (an exact pitch 1, the same pitch class 0.7). `e = D(I, c)` is computed between the two generated
// drills. Before the 24-candidate cap, two pre-cap rules read the intended drill itself: up only, and the pitch-class
// rule (scale type / mode). A 2-voice Viterbi split tells a missing hand (absent throughout) from a dropout.
// The piano microphone's YIN note stream is aligned the same way (any pitch of a cluster 1, its pitch class 0.7).

import { generate, itemIdOf, keyName, mod, scaleTypeOf } from '../drills/generate';
import type { Drill, DrillSpec, PlayedNote, ScaleType } from '../drills/types';
import { cellKeyOfId } from '../fingering/cell';
import { detectable, type CaseId, type DiagClass } from './cases';
import { d4Class, firstFail, g9Class, GATE, PRIOR, shortfall, type D4In, type GateId } from './gate';
import type { Apart, BlockWhat, KindName, LineParams } from './lines';
import { profileOf } from '../registry/owner';

// ───────────────────────────── clusters and the cost ─────────────────────────────

export type Cluster = number[];

const clCache = new WeakMap<object, Cluster[]>();
/** The written onset clusters of a drill (notes on one beat), in order (cached per notes array; never mutate). */
export function expClusters(d: Pick<Drill, 'notes'>): Cluster[] {
  const hit = clCache.get(d.notes);
  if (hit) return hit;
  const out = expClustersRaw(d);
  clCache.set(d.notes, out);
  return out;
}
function expClustersRaw(d: Pick<Drill, 'notes'>): Cluster[] {
  const by = new Map<number, number[]>();
  for (const n of d.notes) {
    const b = Math.round(n.beat * 1e4);
    const c = by.get(b);
    if (c) c.push(n.pitch);
    else by.set(b, [n.pitch]);
  }
  return [...by.entries()].sort((a, b) => a[0] - b[0]).map(([, ps]) => ps.sort((x, y) => x - y));
}

/** The played onset clusters (≤ `winMs` from the cluster's first onset) and each cluster's first onset (ms). */
export function playedClusters(played: readonly PlayedNote[], winMs = 60): { cl: Cluster[]; on: number[] } {
  const ps = [...played].sort((a, b) => a.on - b.on);
  const cl: Cluster[] = [];
  const on: number[] = [];
  for (const p of ps) {
    if (cl.length && p.on - on[on.length - 1] <= winMs) cl[cl.length - 1].push(p.pitch);
    else {
      cl.push([p.pitch]);
      on.push(p.on);
    }
  }
  for (const c of cl) c.sort((x, y) => x - y);
  return { cl, on };
}

const pc = (p: number) => ((p % 12) + 12) % 12;

const PC_ONE = 1 - 0.7 / 1.3;
/** 1 − weighted Jaccard: WJ = matched / (|A| + |B| − matched); an exact pitch 1, the same pitch class 0.7. */
export function clusterCost(a: Cluster, b: Cluster): number {
  const na = a.length;
  const nb = b.length;
  if (!na || !nb || na > 30 || nb > 30) return 1;
  if (na === 1 && nb === 1) return a[0] === b[0] ? 0 : pc(a[0]) === pc(b[0]) ? PC_ONE : 1;
  // clusters are small (≤ 8 notes): used marks as bit masks, no allocation
  let usedA = 0;
  let usedB = 0;
  let m = 0;
  for (let i = 0; i < na; i++)
    for (let j = 0; j < nb; j++)
      if (!(usedB & (1 << j)) && a[i] === b[j]) {
        usedA |= 1 << i;
        usedB |= 1 << j;
        m += 1;
        break;
      }
  if (m < na && m < nb)
    for (let i = 0; i < na; i++) {
      if (usedA & (1 << i)) continue;
      const pa = pc(a[i]);
      for (let j = 0; j < nb; j++)
        if (!(usedB & (1 << j)) && pa === pc(b[j])) {
          usedB |= 1 << j;
          m += 0.7;
          break;
        }
    }
  return 1 - m / (na + nb - m);
}

/** §3.2 piano mic: a heard note against a written cluster — any of its pitches 1, its pitch class 0.7. */
export function micCost(a: Cluster, b: Cluster): number {
  if (!a.length || !b.length) return 1;
  let s = 0;
  for (const x of b) {
    let best = 0;
    for (const y of a) best = Math.max(best, x === y ? 1 : pc(x) === pc(y) ? 0.7 : 0);
    s += best;
  }
  return 1 - s / b.length;
}

/** ⚙ gap costs: a gap 1, a gap at either end 0.6. */
const GAP = 1;
const END_GAP = 0.6;

export interface Alignment {
  cost: number;
  /** cost / max(|E|, |P|). */
  D: number;
  /** For each expected cluster, the played cluster aligned to it (−1 = a gap). */
  map: Int32Array;
  /** The share of expected clusters aligned to a played cluster at a cost below 1. */
  coverage: number;
}

const BUF = { dp: new Float64Array(0), tb: new Uint8Array(0), cc: new Float64Array(0) };

/** Global alignment (Needleman–Wunsch) of expected clusters E against played clusters P. */
export function align(E: Cluster[], P: Cluster[], cost: (a: Cluster, b: Cluster) => number = clusterCost): Alignment {
  const n = E.length;
  const m = P.length;
  const W = m + 1;
  // the work buffers are reused across calls (no garbage per alignment); every cell read is written first
  const need = (n + 1) * W;
  if (BUF.dp.length < need) (BUF.dp = new Float64Array(need * 2)), (BUF.tb = new Uint8Array(need * 2));
  if (BUF.cc.length < n * m) BUF.cc = new Float64Array(n * m * 2);
  const dp = BUF.dp;
  // 0 diag, 1 up (E gap: E[i] unmatched), 2 left (P[j] unmatched)
  const tb = BUF.tb;
  dp[0] = 0;
  for (let i = 1; i <= n; i++) {
    dp[i * W] = dp[(i - 1) * W] + END_GAP;
    tb[i * W] = 1;
  }
  for (let j = 1; j <= m; j++) {
    dp[j] = dp[j - 1] + END_GAP;
    tb[j] = 2;
  }
  // both costs are 1 when the clusters share no pitch class: a pitch-class mask skips most cells
  const mask = (c: Cluster) => c.reduce((acc, p) => acc | (1 << pc(p)), 0);
  const mE = E.map(mask);
  const mP = P.map(mask);
  const cc = BUF.cc;
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) cc[i * m + j] = mE[i] & mP[j] ? cost(E[i], P[j]) : 1;
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      const d = dp[(i - 1) * W + j - 1] + cc[(i - 1) * m + j - 1];
      const u = dp[(i - 1) * W + j] + (j === m ? END_GAP : GAP);
      const l = dp[i * W + j - 1] + (i === n ? END_GAP : GAP);
      let best = d;
      let t = 0;
      if (u < best) (best = u), (t = 1);
      if (l < best) (best = l), (t = 2);
      dp[i * W + j] = best;
      tb[i * W + j] = t;
    }
  }
  const map = new Int32Array(n).fill(-1);
  let covered = 0;
  for (let i = n, j = m; i > 0 || j > 0; ) {
    const t = i === 0 ? 2 : j === 0 ? 1 : tb[i * W + j];
    if (t === 0) {
      map[i - 1] = j - 1;
      if (cc[(i - 1) * m + j - 1] < 1) covered++;
      i--;
      j--;
    } else if (t === 1) i--;
    else j--;
  }
  const total = dp[n * W + m];
  return { cost: total, D: total / Math.max(1, n, m), map, coverage: n ? covered / n : 0 };
}

// ───────────────────────────── the 2-voice Viterbi split ─────────────────────────────

/**
 * §3.2 hands (MIDI): every played note to the upper (R) or lower (L) voice — a pitch jump within a voice plus a crossing
 * penalty, a new voice costs one octave's jump; in a two-note cluster the top note is R. Returns the voice per note in
 * onset order.
 */
export function splitVoices(played: readonly PlayedNote[], winMs = 60): ('R' | 'L')[] {
  const ps = [...played].sort((a, b) => a.on - b.on);
  const n = ps.length;
  if (!n) return [];
  // forced voices: the top / bottom note of a two-note cluster
  const forced: ('R' | 'L' | null)[] = new Array(n).fill(null);
  for (let i = 0; i < n; ) {
    let k = i + 1;
    while (k < n && ps[k].on - ps[i].on <= winMs) k++;
    if (k - i === 2) {
      const [a, b] = ps[i].pitch >= ps[i + 1].pitch ? [i, i + 1] : [i + 1, i];
      forced[a] = 'R';
      forced[b] = 'L';
    }
    i = k;
  }
  const NEW = 1;
  const CROSS = 1.5;
  // state: (voice of note i, index of the other voice's last note, −1 none) → cost, parent key
  type St = { c: number; parent: number };
  const key = (v: number, j: number) => v * (n + 1) + (j + 1);
  let cur = new Map<number, St>();
  const hist: Map<number, St>[] = [];
  for (const v of [0, 1]) {
    if (forced[0] && forced[0] !== (v === 0 ? 'R' : 'L')) continue;
    cur.set(key(v, -1), { c: v === 0 ? (ps[0].pitch >= 60 ? 0 : 0.2) : ps[0].pitch < 60 ? 0 : 0.2, parent: -1 });
  }
  hist.push(cur);
  for (let i = 1; i < n; i++) {
    const nx = new Map<number, St>();
    const p = ps[i].pitch;
    for (const [k, st] of cur) {
      const v = Math.floor(k / (n + 1));
      const j = (k % (n + 1)) - 1;
      for (const nv of [v, 1 - v]) {
        if (forced[i] && forced[i] !== (nv === 0 ? 'R' : 'L')) continue;
        const sameLast = nv === v ? i - 1 : j;
        const otherLast = nv === v ? j : i - 1;
        let c = st.c + (sameLast >= 0 ? Math.abs(p - ps[sameLast].pitch) / 12 : NEW);
        if (otherLast >= 0) {
          const op = ps[otherLast].pitch;
          if ((nv === 0 && p < op) || (nv === 1 && p > op)) c += CROSS;
        }
        const nk = key(nv, otherLast);
        const prev = nx.get(nk);
        if (!prev || c < prev.c) nx.set(nk, { c, parent: k });
      }
    }
    cur = nx;
    hist.push(cur);
  }
  let bestK = -1;
  let bestC = Infinity;
  for (const [k, st] of cur) if (st.c < bestC) (bestC = st.c), (bestK = k);
  const out: ('R' | 'L')[] = new Array(n);
  for (let i = n - 1, k = bestK; i >= 0; i--) {
    out[i] = Math.floor(k / (n + 1)) === 0 ? 'R' : 'L';
    k = hist[i].get(k)!.parent;
  }
  return out;
}

/** "The missing part absent throughout": the smaller voice has at most one stray note. */
export function oneVoiceOnly(played: readonly PlayedNote[]): boolean {
  const v = splitVoices(played);
  const r = v.filter((x) => x === 'R').length;
  return Math.min(r, v.length - r) <= 1;
}

// ───────────────────────────── candidates ─────────────────────────────

/** The families the phase-1 note matcher knows (piano technique: scales, arpeggios, the harmonised ladder's forms). */
const BROKEN = ['hl-3b', 'hl-ta', 'hl-7a'] as const;
const BLOCK = ['hl-3t', 'hl-tb', 'hl-7b'] as const;
const BLOCK_OF: Record<string, string> = { 'hl-3b': 'hl-3t', 'hl-ta': 'hl-tb', 'hl-7a': 'hl-7b' };
const BROKEN_OF: Record<string, string> = { 'hl-3t': 'hl-3b', 'hl-tb': 'hl-ta', 'hl-7b': 'hl-7a' };
const WHAT_OF: Record<string, BlockWhat> = { 'hl-3b': 'thirds', 'hl-3t': 'thirds', 'hl-ta': 'triads', 'hl-tb': 'triads', 'hl-7a': 'sevenths', 'hl-7b': 'sevenths' };
const isScale = (s: DrillSpec) => s.family === 'scales' && s.kind === 'scale';
const isArp = (s: DrillSpec) => s.family === 'arpeggios' && (s.kind === 'arpeggio' || s.kind.startsWith('arp-'));
const isHarm = (s: DrillSpec) => s.family === 'k-sharm' && ((BROKEN as readonly string[]).includes(s.kind) || (BLOCK as readonly string[]).includes(s.kind));
/** A piano technique item the phase-1 note matcher covers. */
export function noteMatcherScope(s: DrillSpec): boolean {
  if (profileOf(s.instrument).hands !== 2) return false;
  if (s.ear || s.swing) return false;
  return isScale(s) || isArp(s) || isHarm(s);
}
const kindName = (s: DrillSpec): KindName => (isArp(s) ? 'arpeggio' : s.kind === 'hl-3b' ? 'thirds' : s.kind === 'hl-ta' ? 'triads' : s.kind === 'hl-7a' ? 'sevenths' : 'scale');
/** k-sharm's scale index (harmLadder H_SCALES) for a scale spec's type: ionian 0, aeolian 5, harmonic 7, melodic 8. */
const hOption = (s: DrillSpec): number => {
  const t = scaleTypeOf(s);
  return t === 'harmonic' ? 7 : t === 'melodic' ? 8 : t === 'natural' ? 5 : 0;
};
const minorOf = (s: DrillSpec): boolean => (isHarm(s) ? [2, 5, 6, 7, 8].includes(s.option ?? 0) || !!s.minor : !!s.minor || ['harmonic', 'melodic', 'natural'].includes(s.scale ?? ''));
const keyRef = (key: number, minor: boolean) => ({ name: keyName(key, minor), minor });
const octOf = (s: DrillSpec): number => s.octaves ?? (isHarm(s) ? 2 : 2);
const motionOf = (s: DrillSpec) => (s.hands === 'RL' ? (s.motion ?? 'parallel') : 'parallel');

export interface Cand {
  spec: DrillSpec | null;
  drill: Drill | null;
  clusters: Cluster[];
  case: CaseId;
  /** The class before the V* conditions, D4 and G9. */
  base: DiagClass | 'cond';
  line: LineParams;
  /** The previous item (G8 prior), another key, another type / mode. */
  prev?: boolean;
  prior: number;
  hash: string;
  /** Axes that differ from the intended spec (previous-item needs ≥ 2). */
  axes: number;
  /** Pre-cap rules: up only / the pitch-class rule. */
  pre?: 'up' | 'pc';
}

/** The content hash of a drill: its sorted (beat, midi, hand) list (minor note 4). */
const hashCache = new WeakMap<object, string>();
export function contentHash(d: Pick<Drill, 'notes'>): string {
  const hit = hashCache.get(d.notes);
  if (hit) return hit;
  const h = contentHashRaw(d);
  hashCache.set(d.notes, h);
  return h;
}
function contentHashRaw(d: Pick<Drill, 'notes'>): string {
  const s = d.notes
    .map((n) => `${Math.round(n.beat * 1e4)}:${n.pitch}:${n.hand}`)
    .sort()
    .join(',');
  let h1 = 0x811c9dc5;
  let h2 = 0x1b873593;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193);
    h2 = Math.imul(h2 ^ c, 0x5bd1e995);
  }
  return `${(h1 >>> 0).toString(36)}${(h2 >>> 0).toString(36)}:${d.notes.length}`;
}

const genCache = new Map<string, Drill | null>();
/** generate(spec) with a small cache (the same siblings come back take after take). SPEC-SCALE-SWITCHING §4.2: keyed on
 *  the drawn line (`vary`, absent = 0: one line) and the sibling (`sib`) too — they are outside the item id. */
export function gen(s: DrillSpec): Drill | null {
  const k = itemIdOf(s) + '|' + (s.tempo ?? '') + '|' + (s.vary ?? 0) + '|' + (s.sib ?? '');
  if (genCache.has(k)) return genCache.get(k)!;
  let d: Drill | null = null;
  try {
    d = generate(s);
    if (!d.notes.length) d = null;
  } catch {
    d = null;
  }
  if (genCache.size > 400) genCache.clear();
  genCache.set(k, d);
  return d;
}

/** The axes that differ between two specs (hands, motion, octaves, kind, key, mode / type, note value, variant). */
export function axisDiff(a: DrillSpec, b: DrillSpec): string[] {
  const out: string[] = [];
  if (a.hands !== b.hands) out.push('hands');
  if (a.hands === 'RL' && b.hands === 'RL' && motionOf(a) !== motionOf(b)) out.push('motion');
  if (octOf(a) !== octOf(b)) out.push('octaves');
  if (a.family !== b.family || a.kind !== b.kind) out.push('kind');
  if (mod(a.key, 12) !== mod(b.key, 12)) out.push('key');
  const ta = isHarm(a) ? String(a.option ?? 0) : scaleTypeOf(a) + (a.minor ? 'm' : '');
  const tb = isHarm(b) ? String(b.option ?? 0) : scaleTypeOf(b) + (b.minor ? 'm' : '');
  if (out.indexOf('kind') < 0 && ta !== tb) out.push('mode');
  if ((a.perBeat ?? 2) !== (b.perBeat ?? 2)) out.push('perBeat');
  if ((a.variant ?? 'even') !== (b.variant ?? 'even')) out.push('variant');
  return out;
}

const APARTS: Apart[] = ['third', 'sixth', 'tenth'];
const HE_AXIS: Record<string, [string, string]> = {
  contrary: ['contrary motion', 'תנועה נגדית'],
  parallel: ['in parallel', 'במקביל'],
  R: ['right hand', 'יד ימין'],
  L: ['left hand', 'יד שמאל'],
  RL: ['both hands', 'שתי ידיים'],
};

/** The previous item's label: its first differing axis, named. */
function prevLabel(prev: DrillSpec, intended: DrillSpec, axes: string[]): { en: string; he: string } {
  const a = axes[0];
  if (a === 'motion') {
    const [en, he] = HE_AXIS[motionOf(prev)] ?? HE_AXIS.parallel;
    return { en, he };
  }
  if (a === 'hands') {
    const [en, he] = HE_AXIS[prev.hands];
    return { en, he };
  }
  if (a === 'octaves') {
    const o = octOf(prev);
    return { en: o === 1 ? 'one octave' : `${o} octaves`, he: o === 1 ? 'אוקטבה אחת' : `${o} אוקטבות` };
  }
  if (a === 'key' || a === 'mode') {
    const m = minorOf(prev);
    const nm = keyName(prev.key, m);
    return { en: `${nm} ${m ? 'minor' : 'major'}`, he: `${nm} ${m ? 'מינור' : 'מז׳ור'}` };
  }
  const k = kindName(prev);
  const names: Record<KindName, [string, string]> = { scale: ['the scale', 'הסולם'], arpeggio: ['the arpeggio', 'הארפג׳ו'], thirds: ['broken thirds', 'טרצות שבורות'], triads: ['broken triads', 'משולשים שבורים'], sevenths: ['broken 7th chords', 'ספטאקורדים שבורים'] };
  void intended;
  return { en: names[k][0], he: names[k][1] };
}

/** The case and the line of a one-axis delta from the intended spec. */
function oneAxisCase(I: DrillSpec, c: DrillSpec, axis: string, ctx: { prevKey?: number | null; rotationKey?: number | null }): { case: CaseId; base: DiagClass | 'cond'; line: LineParams; prior: number } | null {
  switch (axis) {
    case 'motion': {
      const mi = motionOf(I);
      const mc = motionOf(c);
      if (mc === 'contrary' || mi === 'contrary') return { case: 'motion', base: 'void', line: { case: 'motion', played: mc === 'contrary' ? 'contrary' : 'parallel' }, prior: 0 };
      const ap = (x: string): Apart | 'octave' => (APARTS.includes(x as Apart) ? (x as Apart) : 'octave');
      return { case: 'apart', base: 'void', line: { case: 'apart', played: ap(mc), intended: ap(mi) }, prior: 0 };
    }
    case 'hands':
      if (I.hands === 'RL') return { case: 'hands-missing', base: 'cond', line: { case: 'hands-missing', missing: c.hands === 'R' ? 'L' : 'R' }, prior: 0 };
      if (c.hands === 'RL') return { case: 'hands-extra', base: 'void', line: { case: 'hands-extra', intended: I.hands as 'R' | 'L' }, prior: 0 };
      return { case: 'hands-other', base: 'void', line: { case: 'hands-other', played: c.hands as 'R' | 'L' }, prior: 0 };
    case 'octaves': {
      const more = octOf(c) > octOf(I);
      return { case: more ? 'octaves-more' : 'octaves-fewer', base: more ? 'void' : 'cond', line: { case: more ? 'octaves-more' : 'octaves-fewer', played: octOf(c), intended: octOf(I) }, prior: 0 };
    }
    case 'kind': {
      if (isHarm(I) && isHarm(c) && (BLOCK_OF[I.kind] === c.kind || BROKEN_OF[I.kind] === c.kind)) {
        const playedBlock = (BLOCK as readonly string[]).includes(c.kind);
        // block played for broken: V; broken played for block: G
        return { case: 'broken-block', base: playedBlock ? 'void' : 'graded', line: { case: 'broken-block', what: WHAT_OF[I.kind], played: playedBlock ? 'block' : 'broken' }, prior: 0 };
      }
      return { case: 'kind', base: 'void', line: { case: 'kind', played: kindName(c), intended: kindName(I) }, prior: 0 };
    }
    case 'key': {
      const mi = minorOf(I);
      const mc = minorOf(c);
      const rel = mi !== mc;
      if (rel) return { case: 'relative', base: 'cond', line: { case: 'relative', played: keyRef(c.key, mc), intended: keyRef(I.key, mi) }, prior: PRIOR.otherKey };
      return { case: 'key', base: 'cond', line: { case: 'key', played: keyRef(c.key, mc), intended: keyRef(I.key, mi) }, prior: PRIOR.otherKey };
    }
    case 'mode': {
      const mi = minorOf(I);
      const mc = minorOf(c);
      if (mi !== mc) return { case: 'mode', base: 'graded', line: { case: 'mode', played: keyRef(c.key, mc), intended: keyRef(I.key, mi) }, prior: PRIOR.otherType };
      // another minor type: named by the pitch-class rule (pre-cap), not as an aligned candidate
      return null;
    }
  }
  void ctx;
  return null;
}

export interface CandCtx {
  prevSpec?: DrillSpec | null;
  rotationKey?: number | null;
  /** Pitch classes of the played notes (the key candidates' histogram). */
  playedPcs: number[];
  /** §3.5: past the hard cap — stop generating (the caller logs a timeout). */
  late?: () => boolean;
}

/** §3.2: the aligned candidates, in priority order, de-duplicated by content and capped at 24. */
export function candidates(I: DrillSpec, Id: Drill, ctx: CandCtx, cap = 24): Cand[] {
  const out: Cand[] = [];
  const seen = new Map<string, Cand>();
  const iHash = contentHash(Id);
  const push = (s: DrillSpec, info: { case: CaseId; base: DiagClass | 'cond'; line: LineParams; prior: number }, prev = false) => {
    if (ctx.late?.()) return;
    const d = gen(s);
    if (!d) return;
    const h = contentHash(d);
    if (h === iHash) return;
    const axes = axisDiff(I, s).length;
    const had = seen.get(h);
    if (had) {
      // the same content: a one-axis delta from the intended item keeps the case; the previous item adds its prior
      if (prev) (had.prev = true), (had.prior += PRIOR.previous);
      else if (had.prev && had.case === 'previous-item' && axes === 1) Object.assign(had, { case: info.case, base: info.base, line: info.line, prior: had.prior + info.prior, axes, spec: s, drill: d });
      return;
    }
    if (out.length >= cap) return;
    const c: Cand = { spec: s, drill: d, clusters: expClusters(d), case: info.case, base: info.base, line: info.line, prior: info.prior + (prev ? PRIOR.previous : 0), hash: h, axes, ...(prev ? { prev: true } : {}) };
    seen.set(h, c);
    out.push(c);
  };
  const one = (s: DrillSpec, axis: string) => {
    const info = oneAxisCase(I, s, axis, { prevKey: ctx.prevSpec?.key ?? null, rotationKey: ctx.rotationKey ?? null });
    if (info) push(s, info);
  };
  // 1. the previous item
  const P = ctx.prevSpec;
  if (P && noteMatcherScope(P)) {
    const ax = axisDiff(I, P);
    if (ax.length === 1) {
      const info = oneAxisCase(I, P, ax[0], {});
      push(P, info ?? { case: 'previous-item', base: 'void', line: { case: 'previous-item', what: prevLabel(P, I, ax) }, prior: 0 }, true);
    } else if (ax.length >= 2) push(P, { case: 'previous-item', base: 'void', line: { case: 'previous-item', what: prevLabel(P, I, ax) }, prior: 0 }, true);
  }
  const type = isScale(I) ? scaleTypeOf(I) : null;
  const seven = type !== null && type !== 'chromatic' && (type === 'major' || type === 'harmonic' || type === 'melodic' || type === 'natural' || ['mixolydian', 'dorian', 'phrygian', 'lydian', 'locrian'].includes(type));
  // 2. motion and apart (only what the generator keeps: genScale every type, genArp; apart on 7-note scales, chromatic 3rd / 6th)
  if (I.hands === 'RL' && (isScale(I) || isArp(I))) {
    const mi = motionOf(I);
    const motions: string[] = [];
    if (mi !== 'contrary') motions.push('contrary');
    if (mi !== 'parallel') motions.push('parallel');
    if (isScale(I)) for (const a of APARTS) if (a !== mi && (seven || (type === 'chromatic' && a !== 'tenth'))) motions.push(a);
    for (const mo of motions) one({ ...I, motion: mo as DrillSpec['motion'] }, 'motion');
  }
  // 3. hands: the other two settings
  for (const h of ['R', 'L', 'RL'] as const) if (h !== I.hands) one({ ...I, hands: h }, 'hands');
  // 4. octaves: the family's range
  const range = isHarm(I) ? [1, 2] : [1, 2, 3, 4];
  for (const o of range) if (o !== octOf(I)) one({ ...I, octaves: o as DrillSpec['octaves'] }, 'octaves');
  // 5. kind
  if (isScale(I) && type && ['major', 'harmonic', 'melodic', 'natural'].includes(type)) {
    const minor = minorOf(I);
    one({ family: 'arpeggios', kind: 'arp-triad', key: I.key, hands: I.hands, octaves: I.octaves, ...(minor ? { minor: true } : {}) }, 'kind');
    for (const k of BROKEN) one({ family: 'k-sharm', kind: k, key: I.key, hands: I.hands === 'RL' ? 'R' : I.hands, octaves: octOf(I) >= 2 ? 2 : 1, option: hOption(I) }, 'kind');
  } else if (isHarm(I)) {
    const other = BLOCK_OF[I.kind] ?? BROKEN_OF[I.kind];
    if (other) one({ ...I, kind: other }, 'kind');
  } else if (isArp(I) && (I.kind === 'arp-triad' || I.kind === 'arpeggio')) {
    one({ family: 'scales', kind: 'scale', key: I.key, hands: I.hands, octaves: I.octaves, ...(I.minor ? { minor: true, scale: 'harmonic' as ScaleType } : {}), ...(I.motion ? { motion: I.motion } : {}) }, 'kind');
  }
  // 6. key: the top 2 by the played pitch-class histogram, plus the previous rotation key
  const ipcs = new Set(Id.notes.map((n) => pc(n.pitch)));
  const scoreKey = (shift: number) => ctx.playedPcs.reduce((s, p) => s + (ipcs.has(pc(p - shift)) ? 1 : 0), 0);
  const shifts = Array.from({ length: 11 }, (_, i) => i + 1)
    .map((sh) => ({ sh, s: scoreKey(sh) }))
    .sort((a, b) => b.s - a.s || Math.min(a.sh, 12 - a.sh) - Math.min(b.sh, 12 - b.sh));
  const keys = shifts.slice(0, 2).map((x) => mod(I.key + x.sh, 12));
  if (ctx.rotationKey !== undefined && ctx.rotationKey !== null && mod(ctx.rotationKey, 12) !== mod(I.key, 12) && !keys.includes(mod(ctx.rotationKey, 12))) keys.push(mod(ctx.rotationKey, 12));
  for (const k of keys) one({ ...I, key: k }, 'key');
  // 7. relative major / minor
  if (isScale(I) && type && ['major', 'harmonic', 'melodic', 'natural'].includes(type)) {
    if (minorOf(I)) one({ ...I, key: mod(I.key + 3, 12), minor: undefined, scale: undefined }, 'key');
    else one({ ...I, key: mod(I.key + 9, 12), minor: true, scale: 'harmonic' }, 'key');
  } else if (isArp(I) && (I.kind === 'arp-triad' || I.kind === 'arpeggio')) {
    one({ ...I, key: mod(I.key + (I.minor ? 3 : 9), 12), minor: I.minor ? undefined : true }, 'key');
  }
  // 8. rhythm variants: by order of notes they are the same sequence (e ≈ 0, dropped below); rhythm.ts reads timing
  return out;
}

// ───────────────────────────── the pre-cap rules ─────────────────────────────

/** Up only: the intended clusters truncated at the top (null when the item has no up-and-back shape). */
export function upOnly(E: Cluster[]): Cluster[] | null {
  if (E.length < 9) return null;
  let top = 0;
  for (let i = 1; i < E.length; i++) if (Math.max(...E[i]) > Math.max(...E[top])) top = i;
  if (top < E.length * 0.3 || top > E.length * 0.7) return null;
  return E.slice(0, top + 1);
}

/** The pitch-class rule's siblings of a scale (mode / scale type), same tonic. */
export function pcSiblings(I: DrillSpec): { spec: DrillSpec; case: 'mode' | 'scale-type' }[] {
  if (!isScale(I)) return [];
  const t = scaleTypeOf(I);
  if (!['major', 'harmonic', 'melodic', 'natural'].includes(t)) return [];
  const minorTypes: ScaleType[] = ['natural', 'harmonic', 'melodic'];
  if (t === 'major') return (['natural', 'harmonic'] as ScaleType[]).map((x) => ({ spec: { ...I, minor: true, scale: x }, case: 'mode' as const }));
  return [{ spec: { ...I, minor: undefined, scale: undefined }, case: 'mode' as const }, ...minorTypes.filter((x) => x !== t).map((x) => ({ spec: { ...I, minor: true, scale: x }, case: 'scale-type' as const }))];
}

const NAMES_SHARP = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const NAMES_FLAT = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
/** A pitch class named in a key: a raised degree (drill.sharps) sharp, otherwise the key's own names. */
function pcName(p: number, d: Drill): string {
  const x = pc(p);
  if (d.sharps?.includes(x)) return NAMES_SHARP[x];
  return /b/.test(d.keySig) || d.keySig === 'F' ? NAMES_FLAT[x] : NAMES_SHARP[x];
}

/**
 * The pitch-class rule: every occurrence (≥ 2) of a differing degree carries the sibling's pitch class (read on the
 * alignment to the intended drill), and the other degrees match (D to the sibling ≤ 0.15).
 */
export function pcRule(Id: Drill, sib: Drill, aI: Alignment, P: Cluster[], dSib: number): { ok: boolean; played?: string; has?: string } {
  const E = expClusters(Id);
  const S = expClusters(sib);
  if (E.length !== S.length || dSib > 0.15) return { ok: false };
  let n = 0;
  let pPc = -1;
  let iPc = -1;
  for (let i = 0; i < E.length; i++) {
    const di = E[i].filter((p) => !S[i].includes(p));
    if (!di.length) continue;
    const j = aI.map[i];
    if (j < 0) return { ok: false };
    const sibPcs = S[i].filter((p) => !E[i].includes(p)).map(pc);
    const got = P[j].map(pc);
    if (!sibPcs.every((x) => got.includes(x)) || di.some((p) => got.includes(pc(p)))) return { ok: false };
    n++;
    if (pPc < 0) (pPc = sibPcs[0]), (iPc = pc(di[0]));
  }
  if (n < 2) return { ok: false };
  return { ok: true, played: pcName(pPc, sib), has: pcName(iPc, Id) };
}

// ───────────────────────────── the matcher ─────────────────────────────

export interface NoteIn {
  drill: Drill;
  played: readonly PlayedNote[];
  verdict: 'clean' | 'almost' | 'not';
  src: 'midi' | 'mic';
  timed: boolean;
  prevSpec?: DrillSpec | null;
  rotationKey?: number | null;
  d4: D4In;
  /** The mic's heard share (frames with a pitch between the first and last expected onsets), when known. */
  heard?: number | null;
  /** The clock (ms) and the deadline past which the matcher stops (§3.5 hard cap). */
  now?: () => number;
  deadline?: number;
}

export interface NoteFire {
  case: CaseId;
  cls: DiagClass;
  to: string;
  toCell: string;
  dI: number;
  dC: number;
  e: number;
  conf: number;
  line: LineParams;
  /** The mic's HT cases stay shadow only even once live (§3.2). */
  shadowOnly: boolean;
}
export interface NoteNear {
  case: CaseId;
  line?: LineParams;
  to: string;
  dI: number;
  dC: number;
  e: number;
  gate: GateId;
  /** How far it fell short of that gate (gate.ts shortfall; Infinity for G1 / G6 / G7 / the cap). */
  short: number;
}
export interface NoteOut {
  fire?: NoteFire;
  near?: NoteNear;
  /** The alignment of the take to the intended drill (rhythm.ts reads its onsets). */
  aI?: Alignment;
  dI?: number;
  candidates: number;
  /** §5.5 (F3): each aligned candidate's D(c), by content hash (the fast path re-grades only D ≤ 0.15). */
  dOf?: Map<string, number>;
}

const r3 = (x: number) => Math.round(x * 1000) / 1000;

const eCache = new Map<string, number>();
/** e = D(I, c) between two generated drills (cached by their content hashes). */
export function eOf(I: Pick<Drill, 'notes'>, E: Cluster[], cHash: string, C: Cluster[]): number {
  const k = contentHash(I) + '|' + cHash;
  const hit = eCache.get(k);
  if (hit !== undefined) return hit;
  const e = align(E, C).D;
  if (eCache.size > 2000) eCache.clear();
  eCache.set(k, e);
  return e;
}

/** §3.2 + §3.4: the note-sequence diagnosis of one take. */
export function matchNotes(x: NoteIn): NoteOut {
  const I = x.drill.spec;
  const E = expClusters(x.drill);
  const pc0 = playedClusters(x.played);
  const P = pc0.cl;
  const cost = x.src === 'mic' ? micCost : clusterCost;
  if (!E.length || !P.length || E.length > 300 || P.length > 300) return { candidates: 0 };
  const late = () => !!x.now && x.deadline !== undefined && x.now() > x.deadline;
  const timeout = (c: CaseId, to: string, dI: number): NoteOut => ({ candidates: 0, near: { case: c, to, dI: r3(dI), dC: 1, e: 0, gate: 'timeout', short: Infinity } });
  if (late()) return timeout('previous-item', x.drill.itemId, 1);
  const aI = align(E, P, cost);
  const dI = aI.D;
  if (!noteMatcherScope(I)) return { aI, dI, candidates: 0 };
  // §3.2 piano mic: timed takes only, heard share ≥ 60 %
  const micOk = x.src !== 'mic' || (x.timed && (x.heard ?? 0) >= GATE.G7_HEARD);
  const ht = I.hands === 'RL';
  const notes = x.played.length;
  type Scored = { c: Cand; a: Alignment; e: number; rank: number };
  const scored: Scored[] = [];
  // pre-cap: up only and the pitch-class rule
  const up = upOnly(E);
  if (up) {
    const a = align(up, P, cost);
    const e = eOf(x.drill, E, 'up', up);
    scored.push({ c: { spec: null, drill: null, clusters: up, case: 'direction', base: 'graded', line: { case: 'direction' }, prior: 0, hash: 'up', axes: 1, pre: 'up' }, a, e, rank: a.D });
  }
  for (const sib of pcSiblings(I)) {
    const d = gen(sib.spec);
    if (!d) continue;
    const S = expClusters(d);
    // the positional rule first (cheap), then the sibling's fit
    const r = pcRule(x.drill, d, aI, P, 0);
    if (!r.ok) continue;
    const a = align(S, P, cost);
    if (a.D > 0.15) continue;
    const e = eOf(x.drill, E, contentHash(d), S);
    const line: LineParams = sib.case === 'mode' ? { case: 'mode', played: keyRef(I.key, minorOf(sib.spec)), intended: keyRef(I.key, minorOf(I)) } : { case: 'scale-type', played: r.played!, type: scaleTypeOf(I), has: r.has! };
    scored.push({ c: { spec: sib.spec, drill: d, clusters: S, case: sib.case, base: 'graded', line, prior: PRIOR.otherType, hash: contentHash(d), axes: 1, pre: 'pc' }, a, e, rank: a.D + PRIOR.otherType });
  }
  const cs = candidates(I, x.drill, { prevSpec: x.prevSpec, rotationKey: x.rotationKey, playedPcs: x.played.map((p) => p.pitch), late });
  if (late()) return { ...timeout(cs[0]?.case ?? 'previous-item', cs[0]?.drill?.itemId ?? x.drill.itemId, dI), aI, dI, candidates: cs.length };
  const dOf = new Map<string, number>();
  for (const c of cs) {
    if (late()) return { ...timeout(c.case, c.drill?.itemId ?? '', dI), aI, dI, candidates: cs.length };
    const e = eOf(x.drill, E, c.hash, c.clusters);
    // indistinguishable by the notes in order (a rhythm variant, a spec the generator ignores)
    if (e < 0.05) continue;
    const a = align(c.clusters, P, cost);
    dOf.set(c.hash, a.D);
    scored.push({ c, a, e, rank: a.D + c.prior });
  }
  if (!scored.length) return { aI, dI, candidates: cs.length, dOf };
  scored.sort((p, q) => p.rank - q.rank);
  const best = scored[0];
  const lineKey = (l: LineParams) => JSON.stringify(l);
  const other = scored.find((s) => s !== best && s.c.hash !== best.c.hash && lineKey(s.c.line) !== lineKey(best.c.line));
  const det = detectable(best.c.case, x.src, ht);
  const pre = best.c.pre;
  // the pitch-class rule decides on its own fit; up only adds "covers ≥ 90 % of the ascent and ends there"
  const upOk = pre !== 'up' || (best.a.coverage >= 0.9 && P.length <= best.c.clusters.length + 1);
  const gin = {
    verdict: x.verdict,
    dI,
    dC: best.a.D,
    e: best.e,
    coverage: pre === 'up' ? (upOk ? best.a.coverage : 0) : best.a.coverage,
    rankC: best.rank,
    rankOther: pre === 'pc' ? Infinity : (other?.rank ?? Infinity),
    notes,
    detectable: det.ok && micOk,
  };
  const gate = firstFail(gin);
  const to = best.c.drill?.itemId ?? `${x.drill.itemId}~up`;
  if (gate !== 'none') {
    // a near miss: the take sat closer to a candidate than to the intended item
    if (x.verdict === 'not' && best.a.D < dI) return { aI, dI, candidates: cs.length, dOf, near: { case: best.c.case, line: best.c.line, to, dI: r3(dI), dC: r3(best.a.D), e: r3(best.e), gate, short: shortfall(gin, gate) } };
    return { aI, dI, candidates: cs.length, dOf };
  }
  // the class: the table, the V* conditions, then G9 and D4
  let cls: DiagClass;
  if (best.c.base === 'cond') {
    const c = best.c.case;
    if (c === 'hands-missing') cls = best.c.prev || (x.src === 'midi' && oneVoiceOnly(x.played)) ? 'void' : 'graded';
    else if (c === 'octaves-fewer') cls = best.c.prev || best.a.coverage >= 0.9 ? 'void' : 'graded';
    else if (c === 'key') {
      const k = best.c.spec ? mod(best.c.spec.key, 12) : -1;
      const prevKey = x.prevSpec ? mod(x.prevSpec.key, 12) : -2;
      const rot = x.rotationKey !== null && x.rotationKey !== undefined ? mod(x.rotationKey, 12) : -2;
      cls = best.c.prev || k === prevKey || k === rot ? 'void' : 'graded';
    } else if (c === 'relative') cls = best.c.prev ? 'void' : 'graded';
    else cls = 'graded';
  } else cls = best.c.base;
  cls = d4Class(best.c.case, g9Class(cls, best.e), x.d4);
  // §3.5: a fire computed past the hard cap is dropped (logged as a timeout)
  if (late()) return { ...timeout(best.c.case, to, dI), aI, dI, candidates: cs.length };
  const conf = Math.max(0, Math.min(1, (dI - best.a.D) / Math.max(best.e, 1e-6)));
  return {
    aI,
    dI,
    candidates: cs.length,
    dOf,
    fire: { case: best.c.case, cls, to, toCell: cellKeyOfId(to), dI: r3(dI), dC: r3(best.a.D), e: r3(best.e), conf: r3(conf), line: best.c.line, shadowOnly: det.shadowOnly },
  };
}
