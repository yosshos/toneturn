// Octave-off takes (owner 2026-12-02, FIXES-FROM-PRACTICE item 13; SPEC-DIAGNOSTIC-FEEDBACK "name what the learner did
// vs what was intended"): the right notes in the wrong octave — the whole take, one hand, or a stretch of it — get one
// line that says so ("the left hand played an octave lower than written — play it an octave higher"), never a bare
// "wrong notes". The whole-keyboard shift (most notes of every hand off by the same octaves, a small MIDI keyboard that
// starts an octave off) keeps its own message in analyze.ts (`octaveShift`, with the one-tap fix); this covers the rest.
// Pure; the grading is unchanged (an octave-off note is still a wrong note). Owner 2026-12-06: a take that is right except
// for a whole-take octave displacement (wholeOctave) is "right notes, wrong octave" — not clean, but no tempo penalty.

type T2 = { en: string; he: string };

export interface OctaveFinding {
  /** Played minus written (semitones): ±12 or ±24. */
  shift: number;
  /** 'all': every hand of the take; 'hand': one hand; 'run': a stretch of one hand (from bar `bar`). */
  scope: 'all' | 'hand' | 'run';
  /** The hand ('all' on a one-hand drill keeps its hand; null on a hands-together take). */
  hand: 'R' | 'L' | null;
  /** The bar (1-based) the octave-off stretch starts in. */
  bar: number;
  /** Written notes played in the other octave. */
  n: number;
  line: T2;
}

/** A stretch needs this many written notes in a row played in the same other octave. */
export const OCTAVE_RUN = 4;
/** One hand counts as octave-off when this share of its written notes (and at least 3) were. */
export const OCTAVE_HAND_SHARE = 0.6;

interface ExpLike {
  pitch: number;
  hand: 'R' | 'L';
  beat: number;
}

const OCT_EN = (n: number) => (n === 1 ? 'an octave' : `${n} octaves`);
const OCT_HE = (n: number) => (n === 1 ? 'אוקטבה' : `${n} אוקטבות`);
const HAND_EN: Record<'R' | 'L', string> = { R: 'right hand', L: 'left hand' };
const HAND_HE: Record<'R' | 'L', string> = { R: 'יד ימין', L: 'יד שמאל' };

/** The one line (EN / HE) of a finding: what was played, and what to do. */
export function octaveLine(f: Pick<OctaveFinding, 'shift' | 'scope' | 'hand' | 'bar'>): T2 {
  const n = Math.abs(f.shift) / 12;
  const low = f.shift < 0;
  const dirEn = low ? 'lower' : 'higher';
  const fixEn = low ? 'higher' : 'lower';
  const dirHe = low ? 'נמוך' : 'גבוה';
  const fixHe = low ? 'גבוה' : 'נמוך';
  if (f.scope === 'run' && f.hand) {
    return {
      en: `From bar ${f.bar} the ${HAND_EN[f.hand]} went ${OCT_EN(n)} ${dirEn} than written — play it ${OCT_EN(n)} ${fixEn}.`,
      he: `מתיבה ${f.bar} ${HAND_HE[f.hand]} ניגנה ${OCT_HE(n)} ${dirHe} מהכתוב — נגנו ${OCT_HE(n)} ${fixHe} יותר.`,
    };
  }
  if (f.scope === 'hand' && f.hand) {
    return {
      en: `The ${HAND_EN[f.hand]} played ${OCT_EN(n)} ${dirEn} than written — play it ${OCT_EN(n)} ${fixEn}.`,
      he: `${HAND_HE[f.hand]} ניגנה ${OCT_HE(n)} ${dirHe} מהכתוב — נגנו ${OCT_HE(n)} ${fixHe} יותר.`,
    };
  }
  return {
    en: `You played ${OCT_EN(n)} ${dirEn} than written — play it ${OCT_EN(n)} ${fixEn}.`,
    he: `ניגנתם ${OCT_HE(n)} ${dirHe} מהכתוב — נגנו ${OCT_HE(n)} ${fixHe} יותר.`,
  };
}

/** Each written note's octave partner: the shift (±12 / ±24) and the played note's index, or null (see octaveOff). */
function octaveHits(exp: readonly ExpLike[], ok: readonly boolean[], T: readonly number[], played: readonly { pitch: number; on: number }[], used: ReadonlySet<number>, beatMs: number): ({ d: number; j: number } | null)[] {
  const win = Math.max(120, beatMs * 0.45);
  return exp.map((e, i) => {
    if (ok[i]) return null;
    let best: { d: number; t: number; j: number } | null = null;
    played.forEach((p, j) => {
      if (used.has(j)) return;
      const dt = Math.abs(p.on - T[i]);
      if (dt > win) return;
      const d = p.pitch - e.pitch;
      if (d === 0 || d % 12 !== 0 || Math.abs(d) > 24) return;
      // the nearest in time; at one time (a chord, the other hand) the nearest in pitch
      if (!best || dt < best.t - 30 || (Math.abs(dt - best.t) <= 30 && Math.abs(d) < Math.abs(best.d))) best = { d, t: dt, j };
    });
    return best ? { d: (best as { d: number; j: number }).d, j: (best as { d: number; j: number }).j } : null;
  });
}

/**
 * Owner 2026-12-06 (B major thirds, the left hand right but an octave high, and the tempo fell ♩88 → ♩72): a hand counts as
 * displaced as a whole when this share of its written notes was played exactly one shift away.
 */
export const OCTAVE_WHOLE_SHARE = 0.8;

/** A whole-take octave displacement: the shift, the hand (null = every hand of the take), the played notes to move back
 *  (indices into `played`) and the displaced hand's first written note (index into `exp`). */
export interface WholeOctave {
  shift: number;
  hand: 'R' | 'L' | null;
  moved: number[];
  first: number;
}

/**
 * The whole-take octave displacement of a take, or null: one hand (or every hand, by the same shift) played at least
 * OCTAVE_WHOLE_SHARE of its written notes exactly ±12 / ±24 away. The caller grades the take again with `moved` moved back
 * by `shift`; right there (clean or almost), the take is "right notes, wrong octave" — not clean, no tempo penalty.
 */
export function wholeOctave(exp: readonly ExpLike[], ok: readonly boolean[], T: readonly number[], played: readonly { pitch: number; on: number }[], used: ReadonlySet<number>, beatMs: number): WholeOctave | null {
  if (exp.length < 3) return null;
  const hit = octaveHits(exp, ok, T, played, used, beatMs);
  const hands = (['R', 'L'] as const).filter((h) => exp.some((e) => e.hand === h));
  const off: { hand: 'R' | 'L'; d: number; idx: number[] }[] = [];
  for (const h of hands) {
    const idx = exp.map((e, i) => ({ e, i })).filter((x) => x.e.hand === h).sort((a, b) => a.e.beat - b.e.beat || a.e.pitch - b.e.pitch).map((x) => x.i);
    const counts = new Map<number, number>();
    for (const i of idx) if (hit[i]) counts.set(hit[i]!.d, (counts.get(hit[i]!.d) ?? 0) + 1);
    const top = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
    if (top && top[1] >= Math.max(3, OCTAVE_WHOLE_SHARE * idx.length)) off.push({ hand: h, d: top[0], idx });
  }
  if (!off.length || off.some((o) => o.d !== off[0].d)) return null;
  const shift = off[0].d;
  const moved = off.flatMap((o) => o.idx.filter((i) => hit[i]?.d === shift).map((i) => hit[i]!.j));
  const firstOf = off.map((o) => o.idx[0]).sort((a, b) => exp[a].beat - exp[b].beat || exp[a].pitch - exp[b].pitch)[0];
  return { shift, hand: off.length === hands.length ? null : off[0].hand, moved, first: firstOf };
}

/**
 * The one line of an octave-only take (owner 2026-12-06): what was played against what was written, and where to start —
 * "Right notes, one octave too high. Start from B2." / "Right notes, left hand one octave too high. Start it from B2."
 * `start`: the written first note's name (with its octave).
 */
export function octaveOnlyLine(shift: number, hand: 'R' | 'L' | null, start: string): T2 {
  const n = Math.abs(shift) / 12;
  const en = `${n === 1 ? 'one octave' : `${n} octaves`} too ${shift < 0 ? 'low' : 'high'}`;
  const he = `${n === 1 ? 'אוקטבה אחת' : `${n} אוקטבות`} ${shift < 0 ? 'נמוך' : 'גבוה'} מדי`;
  return hand
    ? { en: `Right notes, ${HAND_EN[hand]} ${en}. Start it from ${start}.`, he: `הצלילים נכונים, ${HAND_HE[hand]} ${he}. התחילו אותה מ-${start}.` }
    : { en: `Right notes, ${en}. Start from ${start}.`, he: `הצלילים נכונים, ${he}. התחילו מ-${start}.` };
}

/**
 * The octave-off finding of a take, or null. `ok[i]`: written note i was matched right; `T[i]`: its time (ms); `used`:
 * the played notes already matched to a written note (never re-used as an octave partner). A written note counts as
 * octave-off when a free played note within its time window is exactly ±12 / ±24 away (the nearest such one in time).
 */
export function octaveOff(exp: readonly ExpLike[], ok: readonly boolean[], T: readonly number[], played: readonly { pitch: number; on: number }[], used: ReadonlySet<number>, beatMs: number, meter = 4): OctaveFinding | null {
  if (exp.length < 3) return null;
  const hit: (number | null)[] = octaveHits(exp, ok, T, played, used, beatMs).map((h) => (h ? h.d : null));
  const hands = (['R', 'L'] as const).filter((h) => exp.some((e) => e.hand === h));
  const barOf = (i: number) => Math.floor(exp[i].beat / Math.max(1, meter) + 1e-6) + 1;
  type Per = { hand: 'R' | 'L'; d: number; n: number; of: number; first: number; run: { d: number; len: number; first: number } | null };
  const per: Per[] = [];
  for (const h of hands) {
    const idx = exp.map((e, i) => ({ e, i })).filter((x) => x.e.hand === h).sort((a, b) => a.e.beat - b.e.beat || a.e.pitch - b.e.pitch).map((x) => x.i);
    const counts = new Map<number, number>();
    for (const i of idx) if (hit[i] !== null) counts.set(hit[i]!, (counts.get(hit[i]!) ?? 0) + 1);
    const top = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
    // the longest stretch of consecutive written notes played in one other octave
    let run: Per['run'] = null;
    let cur: { d: number; len: number; first: number } | null = null;
    for (const i of idx) {
      const d = hit[i];
      if (d === null) cur = null;
      else if (cur && cur.d === d) cur.len++;
      else cur = { d, len: 1, first: i };
      if (cur && (!run || cur.len > run.len)) run = { ...cur };
    }
    per.push({ hand: h, d: top?.[0] ?? 0, n: top?.[1] ?? 0, of: idx.length, first: idx.find((i) => hit[i] === top?.[0]) ?? idx[0], run });
  }
  const handOff = (p: Per) => p.n >= Math.max(3, OCTAVE_HAND_SHARE * p.of);
  const off = per.filter(handOff);
  // every hand played in the same other octave: the whole take
  if (off.length === per.length && off.length && off.every((p) => p.d === off[0].d)) {
    const f = { shift: off[0].d, scope: 'all' as const, hand: per.length === 1 ? per[0].hand : null, bar: 1, n: off.reduce((a, p) => a + p.n, 0) };
    return { ...f, line: octaveLine({ ...f, hand: null }) };
  }
  if (off.length) {
    const p = off.sort((a, b) => b.n - a.n)[0];
    // a one-hand drill: the hand is the take
    const scope = per.length === 1 ? ('all' as const) : ('hand' as const);
    const f = { shift: p.d, scope, hand: p.hand, bar: barOf(p.first), n: p.n };
    return { ...f, line: octaveLine(scope === 'all' ? { ...f, hand: null } : f) };
  }
  const runs = per.filter((p) => p.run && p.run.len >= OCTAVE_RUN).sort((a, b) => b.run!.len - a.run!.len);
  if (runs.length) {
    const p = runs[0];
    const f = { shift: p.run!.d, scope: 'run' as const, hand: p.hand, bar: barOf(p.run!.first), n: p.run!.len };
    return { ...f, line: octaveLine(f) };
  }
  return null;
}
