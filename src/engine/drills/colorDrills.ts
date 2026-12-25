// Reharmonization and colour harmony, performed (docs/HARMONY-REHARM.md; build plan docs/research/REHARM-AND-COLOR.md
// Part C). The music comes from ../commonTone.ts.
//
//   keys   k-ctone    one note, many chords: triads → 7ths → drop 2 under a held note → tensions → a phrase → your own
//                     eight chords → the counter-line (the bass walks, the held note stays)              ~1050–1800
//          k-mediant  chromatic mediants: common tones, the augmented and minor-3rd cycles, mediant 7ths, the
//                     Coltrane link with the held note, the hexatonic cycle                                  ~1250–1800
//          k-organ    organ comping in the Goldings style: walking LH under a held pad, a moving inner voice,
//                     thin vs full, a ballad on the common-tone ladder (the tonewheel organ sound)           ~1300–1700
//          k-reharm 11–22  modal interchange complete, pedal point, planing under a melody, half-step approach
//                     chords, side-slip, the sus reharm, non-functional sequences, maj7♯5                    ~1100–1750
//   guitar g-ctone, g-color (the jazz add-on)
//   bass   b-counter  the bass reharmonizes: pedals, borrowed and mediant roots, the counter-line          ~1100–1650
//
// Every item runs in all 12 keys from C (the key is in the item id → key mastery). Voicing choices under a held note
// are graded by the voice-leading grader (voiceLead.ts: the held note on top, the smallest motion + a tolerance);
// written voicings by chord sets; the player's own eight chords by ctFreeAnalyze.ts. Items without drums start in free
// time, then quarters, then the tempo ladder (rubato.ts).
//
// NOTE: generate.ts, guitar.ts and bass.ts import this module and it imports theirs: nothing here calls their exports
// at module top level (only inside functions).

import type { BassFamilyId, Drill, DrillGoal, DrillSpec, ExpNote, FamilyId } from './types';
import type { FamilyDef, LevelDef, SpecTemplate } from './generate';
import { Buf, chordDrill, itemIdOf, pianoFinish } from './generate';
import { tuningById, type Tuning } from '../fretboard';
import type { Ev, GuitarFamilyDef, GuitarLevelDef, GuitarStyle } from './guitar';
import { finish as gFinish } from './guitar';
import { alt, drillOf, rootOf, type BN } from './bass';
import { candidates, closeShapes, fitOnSet, optimalPath, QUAL, typePcs, type VLChord, type VLGoal, type VLQuality, type VLType } from './voiceLead';
import { COUNTER_LINE, CT_Q, LADDER, counterLineNames, hexatonicCycle, octatonicCycle, mod12, rootName, sharpKey, spellHeld, type CtQ, type Triad } from '../commonTone';

type T2 = { en: string; he: string };
const t = (en: string, he: string): T2 => ({ en, he });
const SIG = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
/** All 12 keys round the cycle of 4ths, C first (the lessons teach in C). */
export const CL_KEYS = [0, 5, 10, 3, 8, 1, 6, 11, 4, 9, 2, 7];
const flatsOf = (key: number): boolean => !sharpKey(key);
const nm = (key: number, pc: number, q: CtQ): string => rootName(pc, flatsOf(key)) + CT_Q[q].sym;
const kName = (key: number, minor = false): string => rootName(minor ? key : key, flatsOf(minor ? key + 3 : key)) + (minor ? 'm' : '');
/** A pitch of pitch class pc inside [lo, lo + 11]. */
const pin = (pc: number, lo: number): number => lo + mod12(pc - lo);
const VLQ: Partial<Record<CtQ, VLQuality>> = { M: 'M', m: 'm', maj7: 'maj7', m7: 'm7', '7': '7', m7b5: 'm7b5', '6': '6', m6: 'm6', dim7: 'dim7', '7b9': '7b9' };

// ───────────────────────────── voice leading under a held note (VL grader) ─────────────────────────────

interface VLItem {
  chords: VLChord[];
  type: VLType;
  /** Beats per chord. */
  per: number;
  lo: number;
  hi: number;
  tol: number;
  bass?: boolean;
  title: T2;
  keySig: string;
  /** Guitar: the string set (low → high string numbers). */
  strings?: number[];
  /** Middle of the first voicing (piano). */
  aim?: number;
}
function vlGoal(it: VLItem, tuning?: string): VLGoal {
  const base: VLGoal = {
    chords: it.chords,
    at: it.chords.map((_, i) => i * it.per),
    type: it.type,
    tol: it.tol,
    lo: it.lo,
    hi: it.hi,
    flats: true,
    ...(it.bass ? { bass: true } : {}),
    ...(it.strings ? { strings: [it.strings], tuning: tuning ?? 'standard' } : {}),
  };
  const all = candidates(it.chords[0], base);
  if (!all.length) throw new Error(`color drill: no first voicing for ${it.title.en}`);
  const aim = it.aim ?? (it.lo + it.hi) / 2;
  const score = (v: number[]): number => {
    if (it.strings) {
      const f = fitOnSet(v, it.strings, tuning);
      return f ? Math.abs(Math.min(...f.map((x) => x.f)) - 5) : 99;
    }
    return Math.abs((Math.min(...v) + Math.max(...v)) / 2 - aim);
  };
  return { ...base, first: all.slice().sort((a, b) => score(a) - score(b))[0] };
}
function chartOfAt(names: string[], at: number[], meter = 4): string[] {
  const bars: string[] = [];
  names.forEach((n, i) => {
    const b = Math.floor(at[i] / meter + 1e-6);
    bars[b] = bars[b] ? `${bars[b]} ${n}` : n;
  });
  return Array.from({ length: bars.length }, (_, i) => bars[i] ?? '%');
}
const nameOfVL = (c: VLChord): string => c.name ?? rootName(c.root) + QUAL[c.q].label;

/** A piano item graded by the voice-leading grader: the model path is the written notes; any good voicing passes. */
function vlPiano(s: DrillSpec, it: VLItem): Drill {
  const goal = vlGoal(it);
  const path = optimalPath(goal);
  const notes: ExpNote[] = [];
  let bassPrev = 48;
  path.forEach((full, k) => {
    const beat = goal.at[k];
    const sorted = full.slice().sort((a, b) => a - b);
    sorted.forEach((p, j) => {
      const lh = it.type === 'drop2' || it.type === 'drop3' ? j === 0 : false;
      notes.push({ pitch: p, beat, dur: it.per, hand: lh ? 'L' : 'R', chordId: k + 1, ...(goal.chords[k].melody === p ? { accent: true } : {}) });
    });
    if (it.bass) {
      const r = goal.chords[k].root;
      const opts = [36, 48].map((o) => o + mod12(r - o)).filter((p) => p >= 38 && p <= 55 && p < sorted[0]);
      const b = (opts.length ? opts : [36 + mod12(r - 36)]).sort((a, c) => Math.abs(a - bassPrev) - Math.abs(c - bassPrev))[0];
      bassPrev = b;
      notes.push({ pitch: b, beat, dur: it.per, hand: 'L', chordId: k + 1 });
    }
  });
  notes.sort((a, b) => a.beat - b.beat || a.pitch - b.pitch);
  const chordSets: NonNullable<DrillGoal['chordSets']> = goal.chords.map((c, k) => {
    const req = [...new Set([...typePcs(c, it.type), ...(it.bass ? [c.root] : [])])].sort((a, b) => a - b);
    return { chordId: k + 1, required: req, allowed: req };
  });
  const key = mod12(s.key);
  const spec = { ...s, key, hands: notes.some((n) => n.hand === 'L') ? ('RL' as const) : ('R' as const) };
  return {
    spec,
    itemId: itemIdOf(spec),
    title: it.title,
    notes,
    beats: goal.at[goal.at.length - 1] + it.per,
    meter: 4,
    keySig: it.keySig,
    goal: { evenness: false, hands: spec.hands === 'RL', chordSets, vl: goal },
    startBpm: Math.round(s.tempo ?? 60),
    chart: chartOfAt(goal.chords.map(nameOfVL), goal.at),
  };
}

/** The same on the guitar: one string set, the model path as tab, the chart shown (free choice). */
function vlGuitar(s: DrillSpec, tu: Tuning, it: VLItem): Drill {
  const goal = vlGoal(it, tu.id);
  const path = optimalPath(goal);
  const evs: Ev[] = path.map((full, k) => {
    const fit = fitOnSet(full, it.strings!, tu.id)!;
    return { beat: goal.at[k], dur: it.per, notes: fit.map((x) => ({ s: x.s, f: x.f, tech: 'strum-down' as const, stroke: 'D' as const })) };
  });
  const d = gFinish({ ...s, key: mod12(s.key) }, tu, evs, { title: it.title, bpm: 60, evenness: false, goal: { vl: goal }, keySig: it.keySig });
  return { ...d, chart: chartOfAt(goal.chords.map(nameOfVL), goal.at), modes: ['symbol'], freeFrom: it.per };
}

// ───────────────────────────── written voicings (chord sets) ─────────────────────────────

/** Rootless right-hand colours by quality (intervals above the root). */
const RHQ: Record<CtQ, number[]> = {
  M: [0, 4, 7], m: [0, 3, 7], aug: [0, 4, 8],
  // the pop tier rule (owner 2026-12-08): above T2 the RH triad over its root takes the 9 in place of the root
  add9: [2, 4, 7],
  maj7: [4, 7, 11, 2], '6': [4, 7, 9, 2], m7: [3, 7, 10, 2], '7': [4, 9, 10, 2], m7b5: [3, 6, 10, 0], m6: [3, 7, 9, 2], dim7: [0, 3, 6, 9],
  '9': [4, 7, 10, 2], '7sus4': [5, 7, 10, 2], '13': [4, 9, 10, 2], '7b9': [4, 7, 10, 1], '7#9': [4, 7, 10, 3], '7#11': [4, 6, 10, 2], '7b13': [4, 8, 10, 2], 'maj7#11': [4, 6, 11, 2], 'maj7#5': [4, 8, 11, 2],
};
/** The 7th (or 6th) the LH shell adds over the root. */
const SHELL7 = (q: CtQ): number | null => (['maj7', 'maj7#11', 'maj7#5'].includes(q) ? 11 : ['6', 'm6', 'dim7'].includes(q) ? 9 : ['M', 'm', 'aug', 'add9'].includes(q) ? null : 10);
/** A held-note voicing per tension chord (C.1 L4): intervals above the root, low → high, the held note last. */
export const TENSION_RH: Partial<Record<CtQ, number[]>> = {
  '9': [4, 7, 10, 14],
  '7sus4': [7, 10, 14, 17],
  '13': [4, 10, 14, 21],
  '7b9': [4, 7, 10, 13],
  '7#11': [4, 9, 10, 18],
  '7b13': [4, 10, 14, 20],
  '7#9': [4, 7, 10, 15],
};

interface CC {
  /** Root pitch class (absolute). */
  root: number;
  q: CtQ;
  beats: number;
  name: string;
  /** The RH's top pitch (a held note). */
  top?: number;
  /** RH intervals above the root (low → high) to hang under `top`. */
  shape?: number[];
  /** Absolute RH pitches. */
  rh?: number[];
  /** LH: root, root + 7th (shell), nothing, or a bass pitch class (a slash chord or a pedal). */
  lh?: 'root' | 'shell' | 'none';
  bass?: number;
  /** Absolute LH pitches written beside `lh` (a two-hand shape's dropped voice). */
  lhNotes?: number[];
  /** The written melody pitch on top (the engine's ctx.melody: the clash check reads it). */
  melody?: number;
  /** Start beat (default: after the chord before). */
  at?: number;
}
interface CompOpts {
  title: T2;
  keySig: string;
  rh?: [number, number];
  aim?: number;
  bpm?: number;
}
function motionOf(a: number[], b: number[]): number {
  if (a.length === b.length) return a.reduce((s, p, i) => s + Math.abs(p - b[i]), 0);
  return b.reduce((s, p) => s + Math.min(...a.map((q) => Math.abs(p - q))), 0);
}
/** The written two-hand drill of a progression (each chord a chord set: its notes required, its tensions allowed). */
function comp(s: DrillSpec, ccs: CC[], o: CompOpts): Drill {
  const [lo, hi] = o.rh ?? [57, 81];
  let prev: number[] | null = null;
  let bassPrev = 43;
  let at = 0;
  const evs = ccs.map((c) => {
    let rh: number[];
    if (c.rh) rh = c.rh.slice();
    // (a shape hangs from the held note only where that note is its top degree: G7sus4 with F held is no Gm7)
    else if (c.top !== undefined && c.shape && mod12(c.top - c.root) === mod12(c.shape[c.shape.length - 1])) rh = c.shape.map((x) => c.top! - (c.shape![c.shape!.length - 1] - x));
    else {
      const pcs = RHQ[c.q].map((x) => mod12(c.root + x));
      let cands = closeShapes(pcs, lo, hi);
      if (c.top !== undefined) {
        const withTop = closeShapes([...new Set([...pcs, mod12(c.top)])], lo - 6, c.top).filter((v) => v[v.length - 1] === c.top);
        cands = withTop.length ? withTop : cands;
      }
      const p0 = prev;
      rh = cands.slice().sort((a, b) => (p0 ? motionOf(p0, a) - motionOf(p0, b) : Math.abs((a[0] + a[a.length - 1]) / 2 - (o.aim ?? 68)) - Math.abs((b[0] + b[b.length - 1]) / 2 - (o.aim ?? 68))))[0];
    }
    rh.sort((a, b) => a - b);
    prev = rh;
    const lhMode = c.lh ?? 'root';
    const lh: number[] = [];
    if (lhMode !== 'none') {
      const bpc = c.bass ?? c.root;
      const opts = [33, 45].map((x) => pin(bpc, x)).filter((p) => p < rh[0] - 2);
      const b = (opts.length ? opts : [pin(bpc, 33)]).sort((x, y) => Math.abs(x - bassPrev) - Math.abs(y - bassPrev))[0];
      bassPrev = b;
      lh.push(b);
      const s7 = SHELL7(c.q);
      if (lhMode === 'shell' && s7 !== null && c.bass === undefined && b + s7 < rh[0]) lh.push(b + s7);
    }
    if (c.lhNotes) lh.push(...c.lhNotes);
    const beat = c.at ?? at;
    at = beat + c.beats;
    const tones = CT_Q[c.q].ints.map((x) => mod12(c.root + x));
    const played = [...rh, ...lh].map(mod12);
    return {
      beat,
      dur: c.beats,
      notes: [...rh.map((p) => ({ pitch: p, hand: 'R' as const })), ...lh.map((p) => ({ pitch: p, hand: 'L' as const }))],
      required: played,
      allowed: [...played, ...tones, ...RHQ[c.q].map((x) => mod12(c.root + x))],
      chord: { root: c.root, iv: CT_Q[c.q].ints },
      ...(c.melody !== undefined ? { melody: [mod12(c.melody)] } : {}),
    };
  });
  const sp: DrillSpec = { ...s, key: mod12(s.key), hands: 'RL' };
  const d = chordDrill(sp, evs, o.title, o.bpm ?? 60, {}, o.keySig);
  const at2: number[] = [];
  let a = 0;
  for (const c of ccs) {
    at2.push(c.at ?? a);
    a = (c.at ?? a) + c.beats;
  }
  return { ...d, chart: chartOfAt(ccs.map((c) => c.name), at2) };
}

// ───────────────────────────── k-ctone: one note, many chords ─────────────────────────────

/** The orders the ladder chords come in (voice-led: each chord near the one before), as indices into the stage. */
const CT_ORDER: Record<'triads' | 'sevenths', number[][]> = {
  triads: [
    [0, 2, 4, 5, 3, 1, 0],
    [0, 3, 5, 1, 2, 4, 0],
  ],
  sevenths: [
    [0, 1, 3, 6, 4, 2, 5, 0],
    [0, 2, 5, 4, 1, 6, 3, 0],
  ],
};
/** The 4-bar common-tone phrases (C.1 L5): [interval of the held note above the root, quality]. Held F in C. */
export const CT_PHRASES: [number, CtQ][][] = [
  [[0, 'maj7'], [4, 'maj7'], [7, 'm6'], [10, '7sus4']],
  [[3, 'm7'], [2, '9'], [4, 'maj7'], [5, '7sus4']],
  [[10, 'm7'], [1, '7b9'], [9, '13'], [7, 'maj7']],
];
/** The model answer of "harmonize the note eight ways" (C.1 L6). */
export const CT_FREE_MODEL: [number, CtQ][] = [[0, 'maj7'], [3, 'm7'], [4, 'maj7'], [7, 'maj7'], [10, '7'], [2, '9'], [5, '7sus4'], [11, 'maj7']];
/** The held note of a key's items: the 4th degree (F in C), as in the research. */
export const heldOf = (key: number): number => mod12(key + 5);

const heldVL = (key: number, lo: number, stage: 'triads' | 'sevenths', order: number[], H: number): VLChord[] =>
  order.map((i) => {
    const [iv, q] = LADDER[stage][i];
    const c = spellHeld(heldOf(key) - iv, q, heldOf(key), flatsOf(key))!;
    void lo;
    return { root: c.root, q: VLQ[q]!, melody: H, name: c.sym };
  });

function heldName(key: number): string {
  return rootName(heldOf(key), flatsOf(key));
}

function genCtone(s: DrillSpec): Drill {
  const key = mod12(s.key);
  const op = s.option ?? 0;
  const hn = heldName(key);
  const fl = flatsOf(key);
  switch (s.kind) {
    case 'ct-tri': {
      const H = pin(heldOf(key), 67);
      return vlPiano(s, { chords: heldVL(key, 55, 'triads', CT_ORDER.triads[op % 2], H), type: 'triad', per: 4, lo: 52, hi: 79, tol: 2, title: t(`Hold ${hn} on top: six triads under it`, `${hn} למעלה: שישה משולשים מתחתיו`), keySig: SIG[key], aim: 66 });
    }
    case 'ct-sev': {
      const H = pin(heldOf(key), 67);
      return vlPiano(s, { chords: heldVL(key, 55, 'sevenths', CT_ORDER.sevenths[op % 2], H), type: 'close', per: 4, lo: 52, hi: 79, tol: 2, title: t(`Hold ${hn} on top: seven 7th chords under it`, `${hn} למעלה: שבעה ספטאקורדים מתחתיו`), keySig: SIG[key], aim: 66 });
    }
    case 'ct-drop2': {
      const H = pin(heldOf(key), 70);
      return vlPiano(s, { chords: heldVL(key, 48, 'sevenths', CT_ORDER.sevenths[op % 2], H), type: 'drop2', per: 4, lo: 46, hi: 82, tol: 3, title: t(`Drop 2 with ${hn} on top, each chord to the nearest`, `דרופ 2 עם ${hn} למעלה, כל אקורד אל הקרוב`), keySig: SIG[key], aim: 66 });
    }
    case 'ct-tens': {
      // LH root, RH four notes with the held note on top as a tension (9, 11, 13, ♭9 / ♯11, ♭13, ♯9).
      const H = pin(heldOf(key), 72);
      const list = LADDER.tensions.slice(op === 1 ? 4 : 0, op === 1 ? 7 : 4);
      const ccs: CC[] = list.map(([iv, q]) => {
        const c = spellHeld(heldOf(key) - iv, q, heldOf(key), fl)!;
        return { root: c.root, q, beats: 4, name: c.sym, top: H, shape: TENSION_RH[q] };
      });
      const degs = list.map(([iv, q]) => spellHeld(heldOf(key) - iv, q, heldOf(key), fl)!).map((c) => `${c.held} = ${c.degree} of ${c.sym}`).join(', ');
      const degsHe = list.map(([iv, q]) => spellHeld(heldOf(key) - iv, q, heldOf(key), fl)!).map((c) => `${c.held} = ${c.degree} של ${c.sym}`).join(', ');
      return comp(s, ccs, { title: t(`${hn} as a tension: ${degs}`, `${hn} כטנשן: ${degsHe}`), keySig: SIG[key] });
    }
    case 'ct-phrase': {
      const H = pin(heldOf(key), 72);
      const ph = CT_PHRASES[op % CT_PHRASES.length];
      const ccs: CC[] = ph.map(([iv, q]) => {
        const c = spellHeld(heldOf(key) - iv, q, heldOf(key), fl)!;
        return { root: c.root, q, beats: 4, name: c.sym, top: H, ...(TENSION_RH[q] ? { shape: TENSION_RH[q] } : {}) };
      });
      return comp(s, ccs, { title: t(`A common-tone phrase: ${ccs.map((c) => c.name).join(' – ')}, ${hn} held`, `משפט בצליל משותף: ${ccs.map((c) => c.name).join(' – ')}, ${hn} נשאר`), keySig: SIG[key] });
    }
    case 'ct-free': {
      // Your own eight chords: the model is one answer; any eight that hold the note pass (ctFreeAnalyze.ts).
      const H = pin(heldOf(key), 72);
      const ccs: CC[] = CT_FREE_MODEL.map(([iv, q]) => {
        const c = spellHeld(heldOf(key) - iv, q, heldOf(key), fl)!;
        return { root: c.root, q, beats: 4, name: c.sym, top: H, ...(TENSION_RH[q] ? { shape: TENSION_RH[q] } : {}) };
      });
      const d = comp(s, ccs, { title: t(`Harmonize ${hn} eight ways: ${hn} on top, no chord twice`, `${hn} בשמונה דרכים: ${hn} למעלה, אף אקורד לא פעמיים`), keySig: SIG[key] });
      return { ...d, goal: { ...d.goal, chordSets: undefined, ct: { held: H, count: 8, at: ccs.map((_, i) => i * 4), tol: 4 } }, chart: Array.from({ length: 8 }, () => '?'), modes: ['symbol'] };
    }
    case 'ct-counter': {
      // The counter-line (C.8): the held note stays on top (the key's tonic), the bass walks down by half steps,
      // every bass note renames the chord (C, Cmaj7/B, C7/B♭, Am7, A♭maj7, G7sus4 → C).
      const H = pin(key, 67);
      const names = counterLineNames(key, fl);
      let prev: number[] = [H - 8, H - 5];
      const ccs: CC[] = [...COUNTER_LINE, COUNTER_LINE[0]].map((c, i) => {
        const root = mod12(key + c.root);
        const bassPc = mod12(key + c.bass);
        const tones = CT_Q[c.q].ints.map((x) => mod12(root + x)).filter((p) => p !== mod12(H) && p !== bassPc);
        const inner = closeShapes(tones.slice(0, 2), H - 11, H - 1).sort((a, b) => motionOf(prev, a) - motionOf(prev, b))[0] ?? prev;
        prev = inner;
        return { root, q: c.q, beats: i === COUNTER_LINE.length ? 4 : 2, name: names[i % names.length], rh: [...inner, H], bass: bassPc };
      });
      // The bass falls by step: place it from the top of the LH register downwards.
      const d = comp(s, ccs, { title: t(`The counter-line: ${kName(key)} held, the bass walks down — ${names.join(' – ')}`, `קו נגדי: ${kName(key)} נשאר, הבס יורד — ${names.join(' – ')}`), keySig: SIG[key] });
      return d;
    }
  }
  throw new Error(`Unknown k-ctone kind ${s.kind}`);
}

// ───────────────────────────── k-mediant: chromatic mediants ─────────────────────────────

const tri = (key: number, d: number, minor = false): VLChord => ({ root: mod12(key + d), q: minor ? 'm' : 'M', name: rootName(key + d, flatsOf(key)) + (minor ? 'm' : '') });
/** Mediant progressions (semitones above the key, minor?): major-3rd, minor-3rd mediants; the two cycles. */
export const MEDIANT_PROGS: Record<string, [number, boolean][][]> = {
  'md-tri': [
    [[0, false], [8, false], [0, false], [4, false], [0, false]],
    [[0, false], [9, false], [0, false], [3, false], [0, false]],
  ],
  'md-cycle': [
    [[0, false], [4, false], [8, false], [0, false], [4, false], [8, false], [0, false]],
    [[0, false], [3, false], [6, false], [9, false], [0, false]],
  ],
};
function genMediant(s: DrillSpec): Drill {
  const key = mod12(s.key);
  const op = s.option ?? 0;
  const kn = kName(key);
  switch (s.kind) {
    case 'md-tri':
    case 'md-cycle': {
      const prog = MEDIANT_PROGS[s.kind][op % 2];
      const chords = prog.map(([d, m]) => tri(key, d, m));
      const ttl =
        s.kind === 'md-tri'
          ? op === 0
            ? t(`Major-3rd mediants: ${chords.map((c) => c.name).join(' – ')}, the common tone held`, `מדיאנטות בטרצה גדולה: ${chords.map((c) => c.name).join(' – ')}, הצליל המשותף נשאר`)
            : t(`Minor-3rd mediants: ${chords.map((c) => c.name).join(' – ')}, the common tone held`, `מדיאנטות בטרצה קטנה: ${chords.map((c) => c.name).join(' – ')}, הצליל המשותף נשאר`)
          : op === 0
            ? t(`The augmented cycle: ${chords.map((c) => c.name).join(' – ')} (the Coltrane seed)`, `המעגל המוגדל: ${chords.map((c) => c.name).join(' – ')} (הזרע של קולטריין)`)
            : t(`The minor-3rd cycle: ${chords.map((c) => c.name).join(' – ')}`, `מעגל הטרצות הקטנות: ${chords.map((c) => c.name).join(' – ')}`);
      return vlPiano(s, { chords, type: 'triad', per: 2, lo: 55, hi: 79, tol: 1, title: ttl, keySig: SIG[key], aim: 67 });
    }
    case 'md-sev': {
      const prog: [number, VLQuality][] = [[0, 'maj7'], [8, 'maj7'], [0, 'maj7'], [4, 'maj7'], [0, 'maj7'], [9, 'maj7'], [0, 'maj7'], [3, 'maj7'], [0, 'maj7']];
      const chords: VLChord[] = prog.map(([d, q]) => ({ root: mod12(key + d), q, name: rootName(key + d, flatsOf(key)) + 'maj7' }));
      return vlPiano(s, { chords, type: 'drop2', per: 2, lo: 46, hi: 80, tol: 3, bass: true, title: t(`Mediant 7ths in drop 2: ${kn}maj7 to ♭VI, III, VI, ♭III and back`, `ספטאקורדי מדיאנטה בדרופ 2: ${kn}maj7 אל ♭VI, III, VI, ♭III וחזרה`), keySig: SIG[key], aim: 63 });
    }
    case 'md-coltrane': {
      // The 3rd of I held on top: Imaj7 (3) → ♭VImaj7♯5 (♯5) → IIImaj7 (root) → ♭VImaj7♯5 → Imaj7.
      const H = pin(key + 4, 69);
      const fl = flatsOf(key);
      const steps: [number, CtQ][] = [[0, 'maj7'], [8, 'maj7#5'], [4, 'maj7'], [8, 'maj7#5'], [0, 'maj7']];
      const ccs: CC[] = steps.map(([d, q]) => ({ root: mod12(key + d), q, beats: 4, name: spellHeld(key + d, q, key + 4, fl)!.sym, top: H }));
      const held = rootName(key + 4, fl);
      return comp(s, ccs, { title: t(`The Coltrane link: ${held} held — the 3rd of ${ccs[0].name}, the ♯5 of ${ccs[1].name}, the root of ${ccs[2].name}`, `החיבור לקולטריין: ${held} נשאר — הטרצה של ${ccs[0].name}, ה־♯5 של ${ccs[1].name}, השורש של ${ccs[2].name}`), keySig: SIG[key] });
    }
    case 'md-dbl': {
      // Doubly chromatic pairs: C – A♭m – C – E♭m – C, no tone in common (every voice moves).
      const chords = [tri(key, 0), tri(key, 8, true), tri(key, 0), tri(key, 3, true), tri(key, 0)];
      return vlPiano(s, { chords, type: 'triad', per: 2, lo: 55, hi: 79, tol: 1, title: t(`Doubly chromatic: ${chords.map((c) => c.name).join(' – ')}, no common tone`, `כרומטי כפול: ${chords.map((c) => c.name).join(' – ')}, בלי צליל משותף`), keySig: SIG[key], aim: 67 });
    }
    case 'md-oct': {
      const cyc: Triad[] = [...octatonicCycle(key), { root: key, minor: false }];
      const chords = cyc.map((x) => ({ root: x.root, q: (x.minor ? 'm' : 'M') as VLQuality, name: rootName(x.root, flatsOf(key)) + (x.minor ? 'm' : '') }));
      return vlPiano(s, { chords, type: 'triad', per: 2, lo: 55, hi: 79, tol: 1, title: t(`The octatonic cycle (R, P): ${chords.map((c) => c.name).join(' – ')}`, `המעגל האוקטטוני (R, ‏P): ${chords.map((c) => c.name).join(' – ')}`), keySig: SIG[key], aim: 67 });
    }
    case 'md-hex': {
      const cyc: Triad[] = [...hexatonicCycle(key), { root: key, minor: false }];
      const chords = cyc.map((x) => ({ root: x.root, q: (x.minor ? 'm' : 'M') as VLQuality, name: rootName(x.root, flatsOf(key)) + (x.minor ? 'm' : '') }));
      return vlPiano(s, { chords, type: 'triad', per: 2, lo: 55, hi: 79, tol: 1, title: t(`The hexatonic cycle (P, L): ${chords.map((c) => c.name).join(' – ')}, one voice a half step each time`, `המעגל ההקסטוני (P, L): ${chords.map((c) => c.name).join(' – ')}, קול אחד בחצי טון כל פעם`), keySig: SIG[key], aim: 67 });
    }
  }
  throw new Error(`Unknown k-mediant kind ${s.kind}`);
}

// ───────────────────────────── k-reharm 11–22: colour reharm devices ─────────────────────────────

export const COLOR_RH_KINDS = new Set(['rh-mi', 'rh-pedalpt', 'rh-planemel', 'rh-approach', 'rh-slip', 'rh-sus', 'rh-modern', 'rh-maj7s5', 'rh-dev']);
type Bar = [number, CtQ, number] | [number, CtQ, number, number];
const progCC = (key: number, bars: Bar[], lh: CC['lh'] = 'shell'): CC[] => bars.map(([d, q, beats, bass]) => ({ root: mod12(key + d), q, beats, name: nm(key, key + d, q) + (bass !== undefined ? `/${rootName(key + bass, flatsOf(key))}` : ''), lh, ...(bass !== undefined ? { bass: mod12(key + bass) } : {}) }));
/** The modal-interchange progressions (C.3), by option. */
export const MI_PROGS: { bars: Bar[]; en: string; he: string; minor?: boolean; top?: number }[] = [
  // 0: I – IV – iv(m6) – I with the tonic held on top (C is the 5th of F and of Fm6)
  { bars: [[0, 'M', 4], [5, 'M', 4], [5, 'm6', 4], [0, 'M', 4]], en: 'I – IV – iv – I, the tonic held on top', he: 'I – IV – iv – I, הטוניקה נשארת למעלה', top: 0 },
  // 1: the pop on-ramp ♭VI – ♭VII – I, twice
  { bars: [[8, 'M', 2], [10, 'M', 2], [0, 'M', 4], [8, 'M', 2], [10, 'M', 2], [0, 'M', 4]], en: '♭VI – ♭VII – I', he: '♭VI – ♭VII – I' },
  // 2: minor plagal endings: ivm6, ♭VImaj7, ♭VII7 straight to Imaj7
  { bars: [[0, 'maj7', 4], [5, 'm6', 4], [0, 'maj7', 4], [8, 'maj7', 4], [0, 'maj7', 4], [10, '7', 4], [0, 'maj7', 4]], en: 'minor plagal: ivm6, ♭VImaj7, ♭VII7 → Imaj7', he: 'פלגלית מינורית: ivm6, ♭VImaj7, ♭VII7 → Imaj7' },
  // 3: the Phrygian ♭IImaj7 and the backdoor ivm7 – ♭VII7
  { bars: [[0, 'maj7', 4], [1, 'maj7', 4], [0, 'maj7', 4], [5, 'm7', 2], [10, '7', 2], [0, 'maj7', 4]], en: '♭IImaj7 → I, and ivm7 – ♭VII7 → I', he: '♭IImaj7 → I, ו־ivm7 – ♭VII7 → I' },
  // 4: ii–V–I, then iiø7 – V7♭9 – Imaj7 (the ♭13 of the V is the 3rd of the minor tonic)
  { bars: [[2, 'm7', 2], [7, '7', 2], [0, 'maj7', 4], [2, 'm7b5', 2], [7, '7b9', 2], [0, 'maj7', 4]], en: 'ii – V – I, then iiø7 – V7♭9 – Imaj7', he: 'ii – V – I, ואז iiø7 – V7♭9 – Imaj7' },
  // 5: Tadd Dameron's turnaround: Imaj7 – ♭IIImaj7 – ♭VImaj7 – ♭IImaj7
  { bars: [[0, 'maj7', 4], [3, 'maj7', 4], [8, 'maj7', 4], [1, 'maj7', 4], [0, 'maj7', 4]], en: "Tadd Dameron's turnaround: I – ♭III – ♭VI – ♭II (all maj7)", he: 'הטרנאראונד של טאד דמרון: I – ♭III – ♭VI – ♭II (כולם maj7)' },
  // 6: v m7 – I7 as a borrowed ii–V of IV, then iv
  { bars: [[7, 'm7', 2], [0, '7', 2], [5, 'maj7', 4], [5, 'm6', 4], [0, 'maj7', 4]], en: 'v m7 – I7 → IVmaj7 (Mixolydian), then ivm6 → I', he: 'v m7 – I7 → IVmaj7 (מיקסולידי), ואז ivm6 → I' },
  // 7: borrowing in minor: the Dorian IV7, ii m7, and the Picardy third
  { bars: [[0, 'm6', 4], [5, '7', 4], [0, 'm6', 4], [5, '7', 4], [2, 'm7', 2], [7, '7', 2], [0, '6', 4]], en: 'borrowing in minor: im6 – IV7 (Dorian), ii m7 – V7 – I6 (Picardy)', he: 'השאלה במינור: im6 – IV7 (דורי), ii m7 – V7 – I6 (פיקרדי)', minor: true },
];

/**
 * AUDIT-DEPTH-3 #2 L1–L2: each reharm device of the head drills (reharm.ts) performed under a melody, in a ii–V–I, all
 * 12 keys. Op = device × melody: even ops hold one melody note through every chord (a note every chord takes: a
 * chord tone or a natural tension — the reharm studio's rule), odd ops put a guide-tone line on top (the 3rd or 7th of
 * each chord, the nearest to the note before). Devices: the tritone sub, the backdoor (iv–♭VII7), a passing diminished
 * (I – ♯I°7 – ii – V), an added ii–V (I – iii–VI7 – ii–V), and a brother of the V (E7 for G7 → C: one of the four
 * dominants a minor 3rd apart, docs/BARRY-HARRIS-THEORY.md §2).
 */
export const RH_DEVICES: { id: string; bars: Bar[]; held: number; en: string; he: string }[] = [
  { id: 'tritone', bars: [[2, 'm7', 4], [1, '7', 4], [0, 'maj7', 8]], held: 11, en: 'the tritone sub: ii – ♭II7 – I', he: 'תחליף הטריטון: ii – ♭II7 – I' },
  { id: 'backdoor', bars: [[5, 'm7', 4], [10, '7', 4], [0, 'maj7', 8]], held: 7, en: 'the backdoor: iv m7 – ♭VII7 – I', he: 'הדלת האחורית: iv m7 – ♭VII7 – I' },
  { id: 'pdim', bars: [[0, 'maj7', 4], [1, 'dim7', 4], [2, 'm7', 4], [7, '7', 4], [0, 'maj7', 4]], held: 4, en: 'a passing diminished: I – ♯I°7 – ii – V – I', he: 'מוקטן עובר: I – ♯I°7 – ii – V – I' },
  { id: 'iiV', bars: [[0, 'maj7', 4], [4, 'm7', 2], [9, '7', 2], [2, 'm7', 2], [7, '7', 2], [0, 'maj7', 4]], held: 4, en: 'an added ii–V: I – iii VI7 – ii V – I', he: 'ii–V נוסף: I – iii VI7 – ii V – I' },
  { id: 'brother', bars: [[2, 'm7', 4], [4, '7', 4], [0, 'maj7', 8]], held: 11, en: 'a brother of the V: ii – III7 – I', he: 'אח של ה־V: ii – III7 – I' },
];
/** A melody note is fine over a chord: a chord tone or a natural tension (9, 11 on minor, 13; ♭9 / ♯9 / ♭13 on a dominant). */
export function heldFits(note: number, root: number, q: CtQ): boolean {
  const r = mod12(note - root);
  if (CT_Q[q].ints.map(mod12).includes(r)) return true;
  if (q === 'dim7') return [2, 5, 8, 11].includes(r);
  if (q === '7') return [1, 2, 3, 8, 9].includes(r);
  if (q === 'm7') return [2, 5, 9].includes(r);
  if (q === 'maj7') return [2, 9].includes(r);
  return false;
}
/** The guide-tone line on top of a progression: per chord its 3rd or 7th (6th), each the nearest to the one before. */
export function guideTops(key: number, bars: Bar[], start = 72): number[] {
  const out: number[] = [];
  let prev = start;
  for (const [d, q] of bars) {
    const iv = CT_Q[q].ints;
    const g = [iv[1], iv[3] ?? iv[2]].map((x) => mod12(key + d + x));
    let best = prev;
    let bd = 99;
    for (let p = 64; p <= 79; p++) if (g.includes(mod12(p)) && Math.abs(p - prev) < bd) { bd = Math.abs(p - prev); best = p; }
    out.push(best);
    prev = best;
  }
  return out;
}

function genColorReharm(s: DrillSpec): Drill {
  const key = mod12(s.key);
  const op = s.option ?? 0;
  const kn = kName(key);
  const fl = flatsOf(key);
  const N = (d: number) => rootName(key + d, fl);
  switch (s.kind) {
    case 'rh-mi': {
      const p = MI_PROGS[op % MI_PROGS.length];
      // owner 2026-12-08: every rh-mi level is above T2 (tests/voiceLeadingSweep.test.ts), so a major triad over its root
      // is played and graded as the add9 — the 9 replaces the RH's doubled root (the held top tonic stays)
      const bars = p.bars.map((b): Bar => (b[1] === 'M' ? (b.length === 4 ? [b[0], 'add9', b[2], b[3]] : [b[0], 'add9', b[2]]) : b));
      let ccs = progCC(key, bars, p.top !== undefined || p.bars.every((b) => b[1] === 'M') ? 'root' : 'shell');
      if (p.top !== undefined) {
        const H = pin(key + p.top, 67);
        ccs = ccs.map((c) => ({ ...c, top: H }));
      }
      const kk = p.minor ? kName(key, true) : kn;
      return comp(s, ccs, { title: t(`Modal interchange in ${kk}: ${p.en}`, `השאלה מודאלית ב־${kk}: ${p.he}`), keySig: SIG[mod12(key + (p.minor ? 3 : 0))] });
    }
    case 'rh-pedalpt': {
      // Op 0: the dominant pedal (an intro tag): Dm7/G – F/G – A♭/G – G7 → Imaj7. Op 1: the tonic pedal: I – IV/I – V/I – I.
      const bars: Bar[] = op === 1 ? [[0, 'M', 4], [5, 'M', 4, 0], [7, 'M', 4, 0], [0, 'M', 4]] : [[2, 'm7', 4, 7], [5, 'M', 4, 7], [8, 'M', 4, 7], [7, '7', 4], [0, 'maj7', 4]];
      const ccs = progCC(key, bars, 'root');
      const ttl = op === 1 ? t(`Tonic pedal in ${kn}: ${ccs.map((c) => c.name).join(' – ')}`, `פדל טוניקה ב־${kn}: ${ccs.map((c) => c.name).join(' – ')}`) : t(`Dominant pedal into ${kn}: ${ccs.map((c) => c.name).join(' – ')}`, `פדל דומיננטה אל ${kn}: ${ccs.map((c) => c.name).join(' – ')}`);
      return comp(s, ccs, { title: ttl, keySig: SIG[key] });
    }
    case 'rh-planemel': {
      // Exact planing under a given melody (C.5): one shape under every note, the melody on top — maj7 drop 2 (root on
      // top), m7 drop 2, or a four-note quartal stack.
      const SHAPES: [number[], string, T2][] = [
        [[-13, -8, -5, 0], 'maj7', t('a maj7 drop-2 shape', 'צורת maj7 בדרופ 2')],
        [[-14, -9, -5, 0], 'm7', t('an m7 drop-2 shape', 'צורת m7 בדרופ 2')],
        [[-15, -10, -5, 0], '(4ths)', t('a four-note stack of 4ths', 'ערימה של ארבע קוורטות')],
      ];
      const [shape, suf, nmT] = SHAPES[op % 3];
      const mel = [4, 2, 0, 9, 7, 9, 0, 4].map((d) => pin(key + d, 69));
      // The lowest note of each shape goes to the LH (drop 2 is a two-hand shape on the piano); the melody on top is the
      // engine's ctx.melody (SPEC-VOICING-ENGINE §3), so a note against it is named as a clash.
      const ccs: CC[] = mel.map((m) => ({ root: mod12(m), q: suf === 'm7' ? 'm7' : suf === 'maj7' ? 'maj7' : '7sus4', beats: 2, name: rootName(m, fl) + suf, rh: shape.slice(1).map((x) => m + x), lh: 'none', lhNotes: [m + shape[0]], melody: m }));
      const d = comp(s, ccs, { title: t(`Planing under a melody in ${kn}: ${nmT.en} under every note`, `פליינינג מתחת למנגינה ב־${kn}: ${nmT.he} מתחת לכל צליל`), keySig: SIG[key] });
      return { ...d, notes: d.notes.slice().sort((a, b) => a.beat - b.beat || a.pitch - b.pitch) };
    }
    case 'rh-approach': {
      // Every target voicing is approached from a half step above with the same voicing (planed approach, C.6 L2).
      const targets: [number, CtQ, number][] = [[0, 'maj7', 4], [9, 'm7', 9], [2, 'm7', 5], [7, '7', 5], [0, 'maj7', 4]];
      const ccs: CC[] = [];
      let prev: number[] | null = null;
      targets.forEach(([d, q, top], i) => {
        const root = mod12(key + d);
        const H = pin(key + top, 67);
        const pcs = [...new Set([...RHQ[q].map((x) => mod12(root + x)), mod12(H)])];
        const cands = closeShapes(pcs, H - 11, H).filter((v) => v[v.length - 1] === H && v.length === 4);
        const p0 = prev;
        const v = (cands.length ? cands : closeShapes(pcs.slice(0, 4), H - 11, H)).sort((a, b) => (p0 ? motionOf(p0, a) - motionOf(p0, b) : 0))[0];
        prev = v;
        if (i > 0) {
          // the approach: the target voicing a half step up, on beat 4 of the bar before
          const last = ccs[ccs.length - 1];
          last.beats = 3;
          ccs.push({ root: mod12(root + 1), q, beats: 1, name: nm(key, root + 1, q), rh: v.map((p) => p + 1), at: i * 4 - 1 });
        }
        ccs.push({ root, q, beats: 4, name: nm(key, root, q), rh: v, at: i * 4 });
      });
      return comp(s, ccs, { title: t(`Half-step approach chords in ${kn}: each chord's voicing a half step above, just before it`, `אקורדי גישה בחצי טון ב־${kn}: הקול של כל אקורד חצי טון מעליו, ממש לפניו`), keySig: SIG[key] });
    }
    case 'rh-slip': {
      // Side-slip comping on a dorian vamp (C.6 L4): the So What voicing on ii, up a half step and back.
      const r = mod12(key + 2);
      const so = [0, 5, 10, 15, 19];
      const v = (root: number) => so.slice(1).map((x) => pin(root, 50) + x);
      const hits: [number, number, number][] = [];
      [0, 0, 1, 0].forEach((up, bar) => {
        hits.push([bar * 4, 1.5, up], [bar * 4 + 1.5, 2.5, up]);
      });
      const ccs: CC[] = hits.map(([at, beats, up]) => ({ root: mod12(r + up), q: 'm7', beats, at, name: nm(key, r + up, 'm7'), rh: v(mod12(r + up)), lh: 'root' }));
      return comp(s, ccs, { title: t(`Side-slip in ${N(2)} dorian: the So What voicing up a half step to ${N(3)}m7 and back`, `החלקה הצידה ב־${N(2)} דורי: קול So What חצי טון למעלה אל ${N(3)}m7 וחזרה`), keySig: SIG[key] });
    }
    case 'rh-sus': {
      // The sus reharm of ii–V (C.9 L1): ii – V – I, then V9sus4 (IV/V) – V7♭9 – I.
      const bars: Bar[] = [[2, 'm7', 2], [7, '7', 2], [0, 'maj7', 4], [5, 'M', 4, 7], [7, '7b9', 4], [0, 'maj7', 4]];
      const ccs = progCC(key, bars, 'root');
      return comp(s, ccs, { title: t(`The sus reharm in ${kn}: ii–V–I, then ${N(5)}/${N(7)} (= ${N(7)}9sus4) – ${N(7)}7♭9 – I`, `הרמון סאס ב־${kn}: ii–V–I, ואז ${N(5)}/${N(7)} (= ${N(7)}9sus4) – ${N(7)}7♭9 – I`), keySig: SIG[key] });
    }
    case 'rh-modern': {
      // Non-functional sequences (C.9 L2), original material: sus chords on a moving bass, then a maj7 chain.
      const bars: Bar[] = op === 1 ? [[0, 'maj7', 4], [9, 'maj7', 4], [8, 'maj7', 4], [3, 'maj7', 4], [0, 'maj7', 4]] : [[0, '7sus4', 4], [8, '7sus4', 4], [10, '7sus4', 4], [7, '7sus4', 4], [0, '7sus4', 4]];
      const ccs = progCC(key, bars, 'root');
      return comp(s, ccs, { title: op === 1 ? t(`A non-functional maj7 chain: ${ccs.map((c) => c.name).join(' – ')}`, `שרשרת maj7 לא פונקציונלית: ${ccs.map((c) => c.name).join(' – ')}`) : t(`A sus sequence on a moving bass: ${ccs.map((c) => c.name).join(' – ')}`, `רצף סאס על בס נע: ${ccs.map((c) => c.name).join(' – ')}`), keySig: SIG[key] });
    }
    case 'rh-dev': {
      const dv = RH_DEVICES[Math.floor(op / 2) % RH_DEVICES.length];
      const guide = op % 2 === 1;
      const tops = guide ? guideTops(key, dv.bars) : dv.bars.map(() => pin(key + dv.held, 72));
      const ccs = progCC(key, dv.bars, 'root').map((c, i) => ({ ...c, top: tops[i] }));
      const what = guide ? t('the guide-tone line on top', 'קו הצלילים המנחים למעלה') : t(`${rootName(key + dv.held, fl)} held on top`, `${rootName(key + dv.held, fl)} מוחזק למעלה`);
      return comp(s, ccs, { title: t(`${dv.en[0].toUpperCase()}${dv.en.slice(1)} · ${what.en} · ${kn}`, `${dv.he} · ${what.he} · ${kn}`), keySig: SIG[key] });
    }
    case 'rh-maj7s5': {
      // maj7♯5 as a tonic colour (C.9 L3): Cmaj7 – Cmaj7♯5 (E/C: E G♯ B over C) – C6 – Cmaj7♯5; op 1 ii–V into it.
      const bars: Bar[] = op === 1 ? [[2, 'm7', 2], [7, '7', 2], [0, 'maj7#5', 4], [0, 'maj7', 4]] : [[0, 'maj7', 4], [0, 'maj7#5', 4], [0, '6', 4], [0, 'maj7#5', 4], [0, 'maj7', 4]];
      const ccs = progCC(key, bars, 'root').map((c) => (c.q === 'maj7#5' ? { ...c, name: spellHeld(c.root, 'maj7#5', c.root + 8, fl)!.sym } : c));
      return comp(s, ccs, { title: t(`maj7♯5 as a tonic color in ${kn}: ${ccs.map((c) => c.name).join(' – ')}`, `maj7♯5 כצבע טוניקה ב־${kn}: ${ccs.map((c) => c.name).join(' – ')}`), keySig: SIG[key] });
    }
  }
  throw new Error(`Unknown color reharm kind ${s.kind}`);
}

// ───────────────────────────── k-organ: organ comping (Goldings) ─────────────────────────────

const BLUES: number[] = [0, 5, 0, 0, 5, 5, 0, 0, 7, 5, 0, 7];
function genOrgan(s: DrillSpec): Drill {
  const key = mod12(s.key);
  const op = s.option ?? 0;
  const kn = kName(key);
  const fl = flatsOf(key);
  const buf = new Buf();
  const chart: string[] = [];
  let ttl: T2;
  let pads: number[] | null = null;
  const pad = (pcs: number[], lo: number, hi: number): number[] => {
    const cands = closeShapes(pcs, lo, hi);
    const p0 = pads;
    const v = cands.sort((a, b) => (p0 ? motionOf(p0, a) - motionOf(p0, b) : Math.abs(a[0] - 60) - Math.abs(b[0] - 60)))[0];
    pads = v;
    return v;
  };
  const walk = (root: number, next: number, bar: number, quarters: boolean, tones: number[]) => {
    const r = pin(root, 36);
    if (!quarters) {
      buf.add(bar * 4, 2, [{ pitch: r, hand: 'L' }]);
      buf.add(bar * 4 + 2, 2, [{ pitch: r + 7, hand: 'L' }]);
      return;
    }
    const nr = pin(next, 36);
    const appr = nr > r + 4 ? nr - 1 : nr + 1;
    [r, r + tones[1], r + tones[2], appr].forEach((p, k) => buf.add(bar * 4 + k, 1, [{ pitch: p, hand: 'L' }]));
  };
  if (s.kind === 'org-walk' || s.kind === 'org-texture') {
    // Op 2: the minor blues (i m7, iv m7, ♭VI7 – V7); otherwise the dominant blues.
    const minor = s.kind === 'org-walk' && op === 2;
    const prog: [number, CtQ][] = minor
      ? [[0, 'm7'], [5, 'm7'], [0, 'm7'], [0, 'm7'], [5, 'm7'], [5, 'm7'], [0, 'm7'], [0, 'm7'], [8, '7'], [7, '7'], [0, 'm7'], [7, '7']]
      : BLUES.map((d) => [d, '7']);
    prog.forEach(([d, q], bar) => {
      const root = mod12(key + d);
      const next = mod12(key + prog[(bar + 1) % 12][0]);
      const m = q === 'm7';
      walk(root, next, bar, s.kind === 'org-walk' ? op >= 1 : true, m ? [0, 3, 7] : [0, 4, 7]);
      const full = s.kind === 'org-walk' || bar >= 8;
      const third = m ? 3 : 4;
      const pcs = full ? [third, 10, 2].map((x) => mod12(root + x)) : [third, 10].map((x) => mod12(root + x));
      const v = pad(s.kind === 'org-texture' && full ? [4, 9, 10, 2].map((x) => mod12(root + x)) : pcs, 58, 76);
      buf.add(bar * 4, 4, v.map((p) => ({ pitch: p, hand: 'R' as const })));
      chart.push(nm(key, root, q));
    });
    const kk = minor ? kName(key, true) : kn;
    ttl = s.kind === 'org-walk'
      ? t(`Organ ${minor ? 'minor ' : ''}blues in ${kk}: the LH walks ${op >= 1 ? 'in quarters' : 'in half notes'}, the RH holds a three-note pad`, `בלוז ${minor ? 'מינורי ' : ''}באורגן ב־${kk}: יד שמאל מהלכת ${op >= 1 ? 'ברבעים' : 'בחצאים'}, יד ימין מחזיקה משטח של שלושה צלילים`)
      : t(`Texture in ${kn}: a thin pad (3 and 7) under the soloist, full from bar 9`, `מרקם ב־${kn}: משטח דק (3 ו־7) מתחת לסולן, מלא מתיבה 9`);
  } else if (s.kind === 'org-inner') {
    // A held pad with one moving inner voice (the line cliché in the middle): i, then iv, each over two bars.
    const ROWS: [number, number[]][] = [[0, [0, 11, 10, 9]], [5, [0, 11, 10, 9]]];
    let bar = 0;
    for (const [d, line] of ROWS) {
      const root = mod12(key + d);
      for (let k = 0; k < 4; k++) {
        const half = k % 2;
        if (half === 0) walk(root, k === 2 ? mod12(key + (d === 0 ? 5 : 0)) : root, bar, true, [0, 3, 7]);
        const top = pin(root + 7, 67);
        const mid = pin(root + line[k], top - 11);
        const low = pin(root + 3, mid - 11 > 52 ? mid - 11 : 52);
        buf.add(bar * 4 + half * 2, 2, [{ pitch: Math.min(low, mid - 1), hand: 'R' }, { pitch: mid, hand: 'R' }, { pitch: top, hand: 'R' }]);
        if (half === 1) bar++;
      }
      chart.push(`${rootName(root, fl)}m ${rootName(root, fl)}m(maj7)`, `${rootName(root, fl)}m7 ${rootName(root, fl)}m6`);
    }
    ttl = t(`A pad with a moving inner voice: ${rootName(key, fl)}m and ${rootName(key + 5, fl)}m, the middle voice falls by half steps`, `משטח עם קול פנימי נע: ${rootName(key, fl)}m ו־${rootName(key + 5, fl)}m, הקול האמצעי יורד בחצאי טון`);
  } else if (s.kind === 'org-stab' || s.kind === 'org-hold' || s.kind === 'org-slide' || s.kind === 'org-legato') {
    // SPEC-JAZZ-NEIGHBOURS §4, organ technique (STYLE-SOUL §10.2, [V] Wijnen / Wikipedia *Hammond organ*):
    //   org-stab   RH Charleston stabs in 3–7 guide tones ([V] Purcell), DETACHED so the single-trigger percussion sounds
    //              again on each ([V] Wijnen: "percussion only works when the notes are not connected"), over the LH
    //              walking the blues in quarters (the bass on the lower manual [V]);
    //   org-legato finger legato: the repeated plagal I – IV/I ([V]) as a held pad connected with no gap — the organ
    //              sounds only while a key is down and has no damper pedal [V] (legato also keeps the percussion silent);
    //   org-hold   one note (the root) held through the changes [V] Wijnen, the inner voices moving under it (I7 – IV7);
    //   org-slide  grace-note slides into the chord's 3rd, a half step below ([V] Pianote as a gospel keys device; on
    //              the organ [C]), over the I7 – IV7 vamp.
    const vamp = s.kind !== 'org-stab';
    const prog: [number, CtQ][] = s.kind === 'org-stab' ? BLUES.map((d) => [d, '7']) : Array.from({ length: 8 }, (_, b): [number, CtQ] => [b % 2 ? 5 : 0, s.kind === 'org-legato' ? 'M' : '7']);
    const top = pin(key, 70);
    prog.forEach(([d, q], bar) => {
      const root = mod12(key + d);
      const next = mod12(key + prog[(bar + 1) % prog.length][0]);
      if (s.kind === 'org-stab') walk(root, next, bar, true, [0, 4, 7]);
      else if (s.kind === 'org-legato') buf.add(bar * 4, 4, [{ pitch: pin(key, 36), hand: 'L' }]);
      else walk(root, next, bar, false, [0, 4, 7]);
      if (s.kind === 'org-stab') {
        const v = pad([4, 10].map((x) => mod12(root + x)), 58, 72);
        buf.add(bar * 4, 0.5, v.map((p) => ({ pitch: p, hand: 'R' as const })));
        buf.add(bar * 4 + 1.5, 0.5, v.map((p) => ({ pitch: p, hand: 'R' as const })));
      } else if (s.kind === 'org-legato') {
        // RH 3–5–1 ↔ 4–6–1 with the tonic on top (STYLE-SOUL §1.1)
        const v = d === 0 ? [top - 8, top - 5, top] : [top - 7, top - 3, top];
        buf.add(bar * 4, 4, v.map((p) => ({ pitch: p, hand: 'R' as const })));
      } else if (s.kind === 'org-hold') {
        // the 3rd and 7th of each chord under the held root (C7: E–B♭ under C; F7: E♭–A under C)
        const inner = [4, 10].map((x) => pin(root + x, top - 11)).sort((a, b) => a - b);
        buf.add(bar * 4, 4, inner.map((p) => ({ pitch: p, hand: 'R' as const })));
      } else {
        const v = pad([4, 10, 2].map((x) => mod12(root + x)), 58, 74);
        const third = mod12(root + 4);
        buf.add(bar * 4, 4, v.filter((p) => mod12(p) !== third).map((p) => ({ pitch: p, hand: 'R' as const })));
        for (const p of v.filter((x) => mod12(x) === third)) buf.add(bar * 4, 4, [{ pitch: p, hand: 'R', graces: [{ pitch: p - 1, slash: true }] }]);
      }
      chart.push(s.kind === 'org-legato' ? (d === 0 ? kn : `${rootName(root, fl)}/${kn}`) : nm(key, root, q));
    });
    if (s.kind === 'org-hold') buf.add(0, prog.length * 4, [{ pitch: top, hand: 'R' }]);
    const T: Record<string, T2> = {
      'org-stab': t(`Organ blues in ${kn}: detached stabs over the walk (the percussion sounds on each)`, `בלוז באורגן ב־${kn}: דקירות מנותקות מעל הבס המהלך (הפרקשן נשמע בכל אחת)`),
      'org-legato': t(`Finger legato in ${kn}: I – IV/I with no gap between the chords`, `לגאטו באצבעות ב־${kn}: I – IV/I בלי רווח בין האקורדים`),
      'org-hold': t(`One note held in ${kn}: the root stays, the 3rds and 7ths move under it`, `צליל אחד מוחזק ב־${kn}: השורש נשאר, הטרצות והספטימות זזות מתחתיו`),
      'org-slide': t(`Organ slides in ${kn}: a grace note into each chord's 3rd`, `החלקות באורגן ב־${kn}: צליל חן אל הטרצה של כל אקורד`),
    };
    ttl = T[s.kind];
    const sp0: DrillSpec = { ...s, key, hands: 'RL', ...(s.kind === 'org-stab' ? { swing: true } : {}) };
    const goal: Partial<DrillGoal> = s.kind === 'org-stab' ? { handArt: { R: 'staccato' } } : s.kind === 'org-legato' ? { lengths: true } : s.kind === 'org-hold' ? { holds: 0.8 } : { graces: 'strict' };
    const d0 = pianoFinish(sp0, buf, ttl, { evenness: false, hands: true, ...goal }, vamp ? 70 : 90, 4, SIG[key]);
    const notes = s.kind === 'org-hold' ? d0.notes.map((n) => (n.hand === 'R' && n.pitch === top && n.beat === 0 && n.dur > 8 ? { ...n, hold: true } : n)) : d0.notes;
    return { ...d0, notes, chart, sound: 'tonewheel' };
  } else {
    // org-ballad: the common-tone ladder on the top voice (C.1) — the 5th of I held over five chords.
    // Op 1: the 3rd of I held instead — Imaj7 (3), vi m7 (5), IVmaj7 (maj7), ♯i m7 (♭3), ♯IV7 (♭7), Imaj7.
    const hd = op === 1 ? 4 : 7;
    const H = pin(key + hd, 67);
    const steps: [number, CtQ][] = op === 1 ? [[0, 'maj7'], [9, 'm7'], [5, 'maj7'], [1, 'm7'], [6, '7'], [0, 'maj7']] : [[0, 'maj7'], [8, 'maj7'], [3, '6'], [4, 'm7'], [9, '7sus4'], [0, 'maj7']];
    steps.forEach(([d, q], bar) => {
      const c = spellHeld(key + d, q, key + hd, fl)!;
      const r = pin(c.root, 36);
      buf.add(bar * 4, 4, [{ pitch: r, hand: 'L' }]);
      const pcs = [...new Set([...RHQ[q].map((x) => mod12(c.root + x)), mod12(H)])];
      const cands = closeShapes(pcs.slice(0, 4), H - 11, H).filter((v) => v[v.length - 1] === H);
      const v = (cands.length ? cands : [[H - 7, H - 3, H]]).sort((a, b) => (pads ? motionOf(pads, a) - motionOf(pads, b) : 0))[0];
      pads = v;
      buf.add(bar * 4, 4, v.map((p) => ({ pitch: p, hand: 'R' as const })));
      chart.push(c.sym);
    });
    ttl = t(`Organ ballad in ${kn}: ${rootName(key + hd, fl)} held on top — ${chart.join(' – ')}`, `בלדה באורגן ב־${kn}: ${rootName(key + hd, fl)} נשאר למעלה — ${chart.join(' – ')}`);
  }
  const sp: DrillSpec = { ...s, key, hands: 'RL' };
  const d = pianoFinish(sp, buf, ttl, { evenness: false, hands: true }, s.kind === 'org-ballad' ? 56 : 80, 4, SIG[key]);
  return { ...d, chart, sound: 'tonewheel' };
}

/** The keys entry (generate.ts). */
export function genColor(s: DrillSpec): Drill {
  if (s.family === 'k-ctone') return genCtone(s);
  if (s.family === 'k-mediant') return genMediant(s);
  if (s.family === 'k-organ') return genOrgan(s);
  return genColorReharm(s);
}

// ───────────────────────────── keys catalogue ─────────────────────────────

type Row = { kind: string; ops: number[]; /** none = placed by its content tier (path.ts pianoRating) */ rating?: number; en: string; he: string; tempo?: [number, number]; hands?: 'R' | 'RL' };
const T60: [number, number] = [60, 100];
export const CT_ROWS: Row[] = [
  { kind: 'ct-tri', ops: [0, 1], rating: 1050, en: 'One note, six triads: root, 3rd, 5th', he: 'צליל אחד, שישה משולשים: שורש, טרצה, קווינטה' },
  { kind: 'ct-sev', ops: [0, 1], rating: 1200, en: 'One note, seven 7th chords', he: 'צליל אחד, שבעה ספטאקורדים' },
  { kind: 'ct-drop2', ops: [0, 1], rating: 1350, en: 'Drop 2 with the note on top, voice-led', he: 'דרופ 2 עם הצליל למעלה, בהובלת קולות' },
  { kind: 'ct-tens', ops: [0, 1], rating: 1500, en: 'The note as a tension: 9, 11, 13, ♭9, ♯11, ♭13, ♯9', he: 'הצליל כטנשן: 9, 11, 13, ♭9, ♯11, ♭13, ♯9' },
  { kind: 'ct-phrase', ops: [0, 1, 2], rating: 1650, en: 'A common-tone phrase in tempo', he: 'משפט בצליל משותף בטמפו' },
  { kind: 'ct-counter', ops: [0], en: 'The counter-line: the bass walks, the note stays', he: 'הקו הנגדי: הבס הולך, הצליל נשאר' },
  { kind: 'ct-free', ops: [0], rating: 1800, en: 'Your choice: harmonize the note eight ways', he: 'הבחירה שלכם: שמונה הרמוניות לצליל אחד' },
];
export const MD_ROWS: Row[] = [
  { kind: 'md-tri', ops: [0], rating: 1250, en: 'Major-3rd mediants: the common tone held', he: 'מדיאנטות בטרצה גדולה: הצליל המשותף נשאר' },
  { kind: 'md-tri', ops: [1], rating: 1300, en: 'Minor-3rd mediants: the common tone held', he: 'מדיאנטות בטרצה קטנה: הצליל המשותף נשאר' },
  { kind: 'md-cycle', ops: [0, 1], rating: 1400, en: 'The augmented and minor-3rd cycles', he: 'המעגל המוגדל ומעגל הטרצות הקטנות' },
  { kind: 'md-dbl', ops: [0], rating: 1450, en: 'Doubly chromatic: no common tone', he: 'כרומטי כפול: בלי צליל משותף' },
  { kind: 'md-sev', ops: [0], rating: 1550, en: 'Mediant 7ths in drop 2', he: 'ספטאקורדי מדיאנטה בדרופ 2' },
  { kind: 'md-coltrane', ops: [0], rating: 1650, en: 'The Coltrane link: one note held through the cycle', he: 'החיבור לקולטריין: צליל אחד לאורך המעגל' },
  { kind: 'md-oct', ops: [0], rating: 1750, en: 'The octatonic cycle (P, R)', he: 'המעגל האוקטטוני (P, ‏R)' },
  { kind: 'md-hex', ops: [0], rating: 1800, en: 'The hexatonic cycle, voice-led', he: 'המעגל ההקסטוני, בהובלת קולות' },
];
export const ORG_ROWS: Row[] = [
  { kind: 'org-walk', ops: [0], rating: 1300, en: 'Organ blues: LH in half notes, a held RH pad', he: 'בלוז באורגן: יד שמאל בחצאים, משטח ביד ימין', tempo: [70, 130] },
  { kind: 'org-walk', ops: [1], rating: 1380, en: 'Organ blues: the LH walks in quarters', he: 'בלוז באורגן: יד שמאל מהלכת ברבעים', tempo: [80, 140] },
  { kind: 'org-inner', ops: [0], rating: 1450, en: 'A pad with a moving inner voice', he: 'משטח עם קול פנימי נע', tempo: [70, 120] },
  { kind: 'org-walk', ops: [2], rating: 1520, en: 'Organ minor blues: walk and pad', he: 'בלוז מינורי באורגן: בס מהלך ומשטח', tempo: [80, 140] },
  { kind: 'org-texture', ops: [0], rating: 1600, en: 'Thin and full: texture under a soloist', he: 'דק ומלא: מרקם מתחת לסולן', tempo: [80, 140] },
  { kind: 'org-ballad', ops: [0], rating: 1700, en: 'Organ ballad on the common-tone ladder', he: 'בלדה באורגן על סולם הצליל המשותף', tempo: [50, 72] },
  { kind: 'org-ballad', ops: [1], rating: 1720, en: 'Organ ballad: the 3rd held on top', he: 'בלדה באורגן: הטרצה נשארת למעלה', tempo: [50, 72] },
  // SPEC-JAZZ-NEIGHBOURS §4 (STYLE-SOUL §10.2): organ technique — the verified items only (no drawbar / Leslie / swell
  // grading: the registrations for gospel and the swell targets are [?] or need a pedal the app cannot assume).
  { kind: 'org-stab', ops: [0], rating: 1730, en: 'Detached stabs over the walk: the percussion on each', he: 'דקירות מנותקות מעל הבס המהלך: הפרקשן בכל אחת', tempo: [80, 140] },
  { kind: 'org-legato', ops: [0], rating: 1740, en: 'Finger legato: the plagal pad with no gap', he: 'לגאטו באצבעות: המשטח הפלגלי בלי רווח', tempo: [60, 100] },
  { kind: 'org-hold', ops: [0], rating: 1760, en: 'One note held through the changes', he: 'צליל אחד מוחזק לאורך החילופים', tempo: [70, 120] },
  { kind: 'org-slide', ops: [0], rating: 1780, en: 'Slides into the 3rds', he: 'החלקות אל הטרצות', tempo: [70, 120] },
];
/** k-reharm 11–22: [kind, options, rating, en, he] (levels numbered on from the existing ten). */
export const RH_ROWS: Row[] = [
  { kind: 'rh-mi', ops: [0, 1], rating: 1100, en: 'Borrowed from minor: iv under the held tonic, ♭VI – ♭VII – I', he: 'שאולים מהמינור: iv מתחת לטוניקה, ♭VI – ♭VII – I' },
  { kind: 'rh-pedalpt', ops: [0, 1], rating: 1350, en: 'Pedal point: the dominant pedal, the tonic pedal', he: 'פדל: פדל דומיננטה, פדל טוניקה' },
  { kind: 'rh-mi', ops: [2, 3], rating: 1450, en: 'Minor plagal: ivm6, ♭VI, ♭VII7, ♭IImaj7 → I', he: 'פלגלית מינורית: iv, ♭VI, ♭VII ו־♭II אל I' },
  { kind: 'rh-approach', ops: [0], rating: 1500, en: 'Half-step approach chords', he: 'אקורדי גישה בחצי טון' },
  { kind: 'rh-mi', ops: [4], rating: 1550, en: 'iiø7 – V7♭9 – Imaj7 in major', he: 'iiø7 – V7♭9 – I במז׳ור' },
  { kind: 'rh-sus', ops: [0], rating: 1560, en: 'The sus reharm of ii–V', he: 'הרמון הסאס של ii–V' },
  { kind: 'rh-mi', ops: [5, 6], rating: 1600, en: "Tadd Dameron's chords and the borrowed v m7", he: 'האקורדים של טאד דמרון וה־v m7 השאול' },
  { kind: 'rh-planemel', ops: [0, 1, 2], rating: 1650, en: 'Planing under a given melody', he: 'פליינינג מתחת למנגינה נתונה' },
  { kind: 'rh-modern', ops: [0, 1], rating: 1660, en: 'Non-functional sus and maj7 sequences', he: 'רצפי סאס ו־maj7 לא פונקציונליים' },
  { kind: 'rh-mi', ops: [7], rating: 1700, en: 'Borrowing in minor: Dorian IV7, the Picardy third', he: 'השאלה במינור: IV7 דורי, הטרצה הפיקרדית' },
  { kind: 'rh-slip', ops: [0], rating: 1710, en: 'Side-slip comping on a dorian vamp', he: 'ליווי בהחלקה הצידה על וואמפ דורי', tempo: [80, 140] },
  { kind: 'rh-maj7s5', ops: [0, 1], rating: 1750, en: 'maj7♯5: the lydian-augmented tonic color', he: 'maj7♯5: צבע הטוניקה הלידי־מוגדל' },
  // AUDIT-DEPTH-3 #2 L1–L2: each device under one held melody note, then under a moving melody (the guide-tone line).
  { kind: 'rh-dev', ops: [0, 2, 4, 6, 8], rating: 1350, en: 'Each reharm device under one held melody note', he: 'כל תחבולת הרמון מתחת לצליל מנגינה מוחזק' },
  { kind: 'rh-dev', ops: [1, 3, 5, 7, 9], rating: 1420, en: 'Each device in a ii–V–I, the melody on top', he: 'כל תחבולה ב־ii–V–I, המנגינה למעלה' },
];
/** The first new k-reharm level number. */
export const RH_FIRST = 11;

const famOf = (id: FamilyId, rows: Row[], from = 1): LevelDef[] =>
  rows.map((r, i): LevelDef => {
    const tempo = r.tempo ?? T60;
    return { id: `${id}-${from + i}`, level: from + i, title: t(r.en, r.he), specs: r.ops.map((o) => ({ family: id, kind: r.kind, hands: r.hands ?? 'RL', option: o, tempo: tempo[0] })), keys: CL_KEYS, tempo };
  });
export function ctoneFamily(): FamilyDef {
  return { id: 'k-ctone', title: t('One note, many chords', 'צליל אחד, הרבה אקורדים'), levels: famOf('k-ctone', CT_ROWS) };
}
export function mediantFamily(): FamilyDef {
  return { id: 'k-mediant', title: t('Chromatic mediants', 'מדיאנטות כרומטיות'), levels: famOf('k-mediant', MD_ROWS) };
}
export function organFamily(): FamilyDef {
  return { id: 'k-organ', title: t('Organ comping', 'ליווי באורגן'), levels: famOf('k-organ', ORG_ROWS) };
}
/** The new k-reharm levels (appended to the family in generate.ts). */
export const colorReharmLevels = (): LevelDef[] => famOf('k-reharm', RH_ROWS, RH_FIRST);

// ───────────────────────────── guitar: g-ctone, g-color ─────────────────────────────

/** A pitch of pc on string `str` between frets lo and lo + 11. */
const onString = (tu: Tuning, str: number, pc: number, lo = 0): number => tu.open[str - 1] + lo + mod12(pc - tu.open[str - 1] - lo);
/** A held-note item on the neck: the held note low on the string first, the octave above when nothing fits there. */
function heldTry(tu: Tuning, str: number, pc: number, lo: number, make: (H: number) => Drill): Drill {
  const H = onString(tu, str, pc, lo);
  let err: unknown;
  for (const h of [H, H + 12, H - 12]) {
    if (h - tu.open[str - 1] < 0 || h - tu.open[str - 1] > 15) continue;
    try {
      return make(h);
    } catch (e) {
      err = e;
    }
  }
  throw err;
}

/**
 * A chord with its root in the bass and the held pitch H on top (the player's own chords, g-ctone 6): the root, two
 * more of its tones, then H — on strings 4-3-2-1, 5-4-3-2 or 5-4-3-1 (string 2 muted), one hand position. A model the
 * held-choice grader names as that chord (the root is heard in the bass).
 */
function rootedHeld(tu: Tuning, H: number, root: number, q: CtQ): { s: number; f: number }[] | null {
  const tones = [...new Set(CT_Q[q].ints.map((x) => mod12(root + x)))].filter((p) => p !== mod12(root) && p !== mod12(H));
  // prefer the 3rd (or sus 4th) and the 7th / 6th: the tones that name the chord
  const third = mod12(root + CT_Q[q].ints[1]);
  const pairs: number[][] = [];
  for (let i = 0; i < tones.length; i++) for (let j = i + 1; j < tones.length; j++) pairs.push([tones[i], tones[j]]);
  pairs.sort((a, b) => Number(b.includes(third)) - Number(a.includes(third)));
  const sets = [[4, 3, 2, 1], [5, 4, 3, 2], [5, 4, 3, 1], [6, 4, 3, 1]];
  for (const pr of pairs)
    for (let r = H - 24; r < H - 4; r++) {
      if (mod12(r) !== mod12(root)) continue;
      for (const v of closeShapes(pr, r + 1, H - 1).filter((x) => x.length === 2)) {
        const voicing = [r, ...v, H];
        for (const set of sets) {
          const f = fitOnSet(voicing, set, tu.id);
          if (f) return f;
        }
      }
    }
  return null;
}

function genGCtone(s: DrillSpec, tu: Tuning): Drill {
  const key = mod12(s.key);
  const op = s.option ?? 0;
  const hn = heldName(key);
  const fl = flatsOf(key);
  switch (s.kind) {
    case 'gct-tri':
      return heldTry(tu, 1, heldOf(key), 1, (H) => vlGuitar(s, tu, { chords: heldVL(key, 0, 'triads', CT_ORDER.triads[op % 2], H), type: 'triad', per: 4, lo: 40, hi: 88, tol: 3, strings: [3, 2, 1], title: t(`Hold ${hn} on string 1: six triads under it`, `${hn} על מיתר 1: שישה משולשים מתחתיו`), keySig: SIG[key] }));
    case 'gct-sev':
      return heldTry(tu, 1, heldOf(key), 2, (H) => vlGuitar(s, tu, { chords: heldVL(key, 0, 'sevenths', CT_ORDER.sevenths[op % 2], H), type: 'drop2', per: 4, lo: 40, hi: 88, tol: 4, strings: [4, 3, 2, 1], title: t(`Drop 2 on strings 4-3-2-1, ${hn} on top`, `דרופ 2 על מיתרים 4-3-2-1, ${hn} למעלה`), keySig: SIG[key] }));
    case 'gct-drop2b':
      return heldTry(tu, 2, heldOf(key), 2, (H) => vlGuitar(s, tu, { chords: heldVL(key, 0, 'sevenths', CT_ORDER.sevenths[op % 2], H), type: 'drop2', per: 4, lo: 40, hi: 88, tol: 4, strings: [5, 4, 3, 2], title: t(`Drop 2 on strings 5-4-3-2, ${hn} on top`, `דרופ 2 על מיתרים 5-4-3-2, ${hn} למעלה`), keySig: SIG[key] }));
    case 'gct-tens':
    case 'gct-phrase':
    case 'gct-free': {
      const list: [number, CtQ][] = s.kind === 'gct-tens' ? LADDER.tensions.slice(op === 1 ? 4 : 0, op === 1 ? 7 : 4) : s.kind === 'gct-free' ? CT_FREE_MODEL : CT_PHRASES[op % CT_PHRASES.length];
      const names: string[] = list.map(([iv, q]) => spellHeld(heldOf(key) - iv, q, heldOf(key), fl)!.sym);
      /** Four notes (or three) under and including the held pitch, on one string set, one hand position. */
      const fitChord = (H: number, iv: number, q: CtQ): { s: number; f: number }[] | null => {
        if (s.kind === 'gct-free') return rootedHeld(tu, H, mod12(heldOf(key) - iv), q);
        // a tension's shape hangs from the held note where that note is its top degree (E♭9 under F); any other chord is its own
        // four notes with the held one on top (Fmaj7, D♭maj7, B♭m6 and G7sus4 under F)
        const rh = TENSION_RH[q];
        const shape = rh && mod12(rh[rh.length - 1]) === mod12(iv) ? rh : CT_Q[q].ints;
        const pcs = shape.map((x) => mod12(H - iv + x));
        const hung = shape === rh ? [rh.map((x) => H - (rh[rh.length - 1] - x))] : [];
        const four = [...hung, ...closeShapes(pcs, H - 24, H).filter((v) => v[v.length - 1] === H && v.length === 4)].map((v) => v.slice().sort((a, b) => a - b));
        const drops = four.map((v) => [v[2] - 12, v[0], v[1], v[3]].sort((a, b) => a - b));
        for (const v of [...four, ...drops]) {
          const f = fitOnSet(v, [4, 3, 2, 1], tu.id) ?? fitOnSet(v, [5, 4, 3, 2], tu.id);
          if (f) return f;
        }
        // three voices: the held note and the two most telling below it (3rd / 7th / the colour)
        const root = mod12(heldOf(key) - iv);
        const want = shape.slice(0, -1).map((x) => mod12(root + x)).filter((p) => p !== mod12(root)).slice(-2);
        for (const v of closeShapes([...want, mod12(H)], H - 12, H).filter((x) => x[x.length - 1] === H && x.length === 3)) {
          const f = fitOnSet(v, [3, 2, 1], tu.id) ?? fitOnSet(v, [4, 3, 2], tu.id);
          if (f) return f;
        }
        return null;
      };
      const H0 = onString(tu, 1, heldOf(key), 3);
      const Hs = [H0, H0 + 12, H0 - 12].filter((h) => h - tu.open[0] >= 0 && h - tu.open[0] <= 15);
      let fits: ({ s: number; f: number }[] | null)[] = [];
      let Hat = H0;
      for (const h of Hs) {
        fits = list.map(([iv, q]) => fitChord(h, iv, q));
        Hat = h;
        if (fits.every(Boolean)) break;
      }
      if (!fits.every(Boolean)) throw new Error(`g-ctone: no voicing for ${names.join(' ')}`);
      const evs: Ev[] = fits.map((fit, i) => ({ beat: i * 4, dur: 4, notes: fit!.map((x) => ({ s: x.s, f: x.f, tech: 'strum-down' as const, stroke: 'D' as const })) }));
      if (s.kind === 'gct-free') {
        // The player's own eight chords (k-ctone 7 on the neck): the model is one answer; any eight different chords
        // that hold the note pass (ctFreeAnalyze.ts, loose: the held note anywhere in the strum).
        const d = gFinish({ ...s, key }, tu, evs, { title: t(`Harmonize ${hn} eight ways on the neck: ${hn} in every chord, no chord twice`, `${hn} בשמונה דרכים על הצוואר: ${hn} בכל אקורד, אף אקורד לא פעמיים`), bpm: 60, evenness: false, keySig: SIG[key], goal: { ct: { held: Hat, count: 8, at: evs.map((e) => e.beat), tol: 4, loose: true } } });
        return { ...d, chart: Array.from({ length: 8 }, () => '?'), modes: ['symbol'] };
      }
      const ttl = s.kind === 'gct-tens' ? t(`${hn} as a tension on the neck: ${names.join(', ')}`, `${hn} כטנשן על הצוואר: ${names.join(', ')}`) : t(`A common-tone phrase on the neck: ${names.join(' – ')}`, `משפט בצליל משותף על הצוואר: ${names.join(' – ')}`);
      const d = gFinish({ ...s, key }, tu, evs, { title: ttl, bpm: 60, evenness: false, keySig: SIG[key] });
      return { ...d, chart: names };
    }
  }
  throw new Error(`Unknown g-ctone kind ${s.kind}`);
}

/** g-color progressions for the voice-leading grader: [semitones above the key, quality]. */
const GC_PROGS: Record<string, { chords: [number, VLQuality][]; type: VLType; strings: number[]; en: string; he: string; topTonic?: boolean; minor?: boolean }[]> = {
  'gmd-tri': [
    { chords: [[0, 'M'], [8, 'M'], [0, 'M'], [4, 'M'], [0, 'M']], type: 'triad', strings: [3, 2, 1], en: 'Major-3rd mediants on strings 3-2-1', he: 'מדיאנטות בטרצה גדולה על מיתרים 3-2-1' },
    { chords: [[0, 'M'], [9, 'M'], [0, 'M'], [3, 'M'], [0, 'M']], type: 'triad', strings: [3, 2, 1], en: 'Minor-3rd mediants on strings 3-2-1', he: 'מדיאנטות בטרצה קטנה על מיתרים 3-2-1' },
  ],
  'gmd-cycle': [
    { chords: [[0, 'M'], [4, 'M'], [8, 'M'], [0, 'M']], type: 'triad', strings: [3, 2, 1], en: 'The augmented cycle on strings 3-2-1', he: 'המעגל המוגדל על מיתרים 3-2-1' },
    { chords: [[0, 'M'], [3, 'M'], [6, 'M'], [9, 'M'], [0, 'M']], type: 'triad', strings: [4, 3, 2], en: 'The minor-3rd cycle on strings 4-3-2', he: 'מעגל הטרצות הקטנות על מיתרים 4-3-2' },
  ],
  'gmd-sev': [{ chords: [[0, 'maj7'], [8, 'maj7'], [0, 'maj7'], [4, 'maj7'], [0, 'maj7']], type: 'drop2', strings: [4, 3, 2, 1], en: 'Mediant maj7 chords in drop 2', he: 'אקורדי maj7 מדיאנטיים בדרופ 2' }],
  'gmi-tri': [{ chords: [[0, 'M'], [5, 'M'], [5, 'm'], [0, 'M']], type: 'triad', strings: [3, 2, 1], en: 'I – IV – iv – I, the tonic on top', he: 'I – IV – iv – I, הטוניקה למעלה', topTonic: true }],
  'gmi-pop': [{ chords: [[8, 'M'], [10, 'M'], [0, 'M'], [8, 'M'], [10, 'M'], [0, 'M']], type: 'triad', strings: [4, 3, 2], en: '♭VI – ♭VII – I on strings 4-3-2', he: '♭VI – ♭VII – I על מיתרים 4-3-2' }],
  'gmi-plagal': [{ chords: [[0, 'maj7'], [5, 'm6'], [0, 'maj7'], [8, 'maj7'], [0, 'maj7'], [10, '7'], [0, 'maj7']], type: 'drop2', strings: [4, 3, 2, 1], en: 'Minor plagal in drop 2: ivm6, ♭VImaj7, ♭VII7 → Imaj7', he: 'פלגלית מינורית בדרופ 2: ivm6, ♭VImaj7, ♭VII7 → Imaj7' }],
  'gmi-iio': [{ chords: [[2, 'm7'], [7, '7'], [0, 'maj7'], [2, 'm7b5'], [7, '7b9'], [0, 'maj7']], type: 'drop2', strings: [5, 4, 3, 2], en: 'ii–V–I, then iiø7 – V7♭9 – Imaj7, strings 5-4-3-2', he: 'ii–V–I, ואז iiø7 – V7♭9 – Imaj7, מיתרים 5-4-3-2' }],
  'gmi-tadd': [{ chords: [[0, 'maj7'], [3, 'maj7'], [8, 'maj7'], [1, 'maj7'], [0, 'maj7']], type: 'drop2', strings: [4, 3, 2, 1], en: "Tadd Dameron's turnaround in drop 2", he: 'הטרנאראונד של טאד דמרון בדרופ 2' }],
  'gmi-minor': [{ chords: [[0, 'm6'], [5, '7'], [0, 'm6'], [5, '7'], [2, 'm7'], [7, '7'], [0, '6']], type: 'drop2', strings: [4, 3, 2, 1], en: 'Borrowing in minor: im6 – IV7, ii m7 – V7 – I6 (Picardy)', he: 'השאלה במינור: im6 – IV7, ii m7 – V7 – I6 (פיקרדי)', minor: true }],
};

/**
 * The open-string pedal (HARMONY-REHARM §5 pedal point, REHARM-AND-COLOR C.4 guitar): shapes move over (or under) an
 * open string that keeps ringing. [semitones above the key, triad quality, the name over the pedal]. The pedal string
 * of each key is the open string of that pitch: E (6th), A (5th), D (4th); the dominant pedal of A, D, G is E, A, D.
 */
export const OPEN_PEDAL: Record<number, number> = { 4: 6, 9: 5, 2: 4, 7: 3 };
const TONIC_PEDAL: { prog: [number, 'M' | 'm', string][]; en: string; he: string }[] = [
  { prog: [[0, 'M', ''], [5, 'M', 'IV'], [7, 'M', 'V'], [0, 'M', '']], en: 'I – IV – V – I over the open tonic', he: 'I – IV – V – I מעל הטוניקה הפתוחה' },
  { prog: [[0, 'M', ''], [10, 'M', '♭VII'], [5, 'M', 'IV'], [0, 'M', '']], en: 'I – ♭VII – IV – I over the open tonic', he: 'I – ♭VII – IV – I מעל הטוניקה הפתוחה' },
];
/** Dominant pedal: ii, IV, ♭VI and vii° triads over the open 5th, then home (Dm/G – F/G – A♭/G – G7 → C). */
const DOM_PEDAL: [number, 'M' | 'm' | 'dim'][] = [[2, 'm'], [5, 'M'], [8, 'M'], [11, 'dim']];
/** Open B and E ringing above moving shapes: per key [root above the key, triad quality, the full chord's name]. */
const RING: Record<number, [number, 'M' | 'm', string][]> = {
  4: [[0, 'M', ''], [9, 'm', 'm7'], [5, 'M', 'add9'], [0, 'M', '']],
  9: [[0, 'M', 'add9'], [9, 'm', 'm7add11'], [5, 'M', '6/9'], [0, 'M', 'add9']],
  2: [[0, 'M', '6/9'], [5, 'M', '6'], [7, 'M', 'add9'], [0, 'M', '6/9']],
  7: [[0, 'M', '6'], [5, 'M', 'maj7'], [9, 'm', ''], [0, 'M', '6']],
};
const TRI: Record<'M' | 'm' | 'dim', number[]> = { M: [0, 4, 7], m: [0, 3, 7], dim: [0, 3, 6] };
/** A triad on three adjacent strings near `aim` (the lowest fret), voice-led from `prev`. */
function triadOn(tu: Tuning, root: number, q: 'M' | 'm' | 'dim', strings: number[], prev: number[] | null, aim: number, below = 999): { s: number; f: number }[] {
  const pcs = TRI[q].map((x) => mod12(root + x));
  const lo = tu.open[strings[0] - 1];
  const cands = closeShapes(pcs, lo, lo + 19)
    .flatMap((v) => [v, [v[1], v[2], v[0] + 12].sort((a, b) => a - b)])
    .map((v) => ({ v, fit: fitOnSet(v, strings, tu.id) }))
    .filter((x): x is { v: number[]; fit: { s: number; f: number }[] } => !!x.fit && Math.max(...x.v) < below);
  if (!cands.length) throw new Error(`open pedal: no triad for ${root} ${q} on ${strings.join('')}`);
  const cost = (x: { v: number[]; fit: { f: number }[] }) => (prev ? motionOf(prev, x.v) : Math.abs(Math.min(...x.fit.map((f) => f.f)) - aim));
  return cands.sort((a, b) => cost(a) - cost(b))[0].fit;
}
/**
 * More open-string pedals (AUDIT-DEPTH-3 follow-up, 2026-11-16), only where the open string is idiomatic:
 *  gop-minor  i – iv – V – i over the open tonic in E, A and D minor (the same open strings as the major pedal);
 *  gop-high   the open high E (1st string) ringing ABOVE shapes on strings 4-3-2, I – IV – ♭VII – I, every chord
 *             consonant with it: E (E – A – Dadd9 – E), A (A – Dadd9 – G6 – A), D (Dadd9 – G6 – Cadd9 – Dadd9),
 *             G (G6 – C – Fmaj7 – G6);
 *  gop-dropd  drop D tuning, the low open D (6th string) as the pedal: in D the tonic pedal (I – IV – V – I,
 *             I – ♭VII – IV – I), in G the dominant pedal (Am/D – C/D – E♭/D – D7 → G).
 */
export const MORE_PEDAL_KEYS: Record<string, number[]> = { 'gop-minor': [4, 9, 2], 'gop-high': [4, 9, 2, 7], 'gop-dropd': [2, 7] };
const MINOR_PEDAL: [number, 'M' | 'm', string][] = [[0, 'm', ''], [5, 'm', 'iv'], [7, 'M', 'V'], [0, 'm', '']];
const HIGH_PEDAL: [number, 'M' | 'm', string][] = [[0, 'M', ''], [5, 'M', 'IV'], [10, 'M', '♭VII'], [0, 'M', '']];
function genMorePedal(s: DrillSpec, tu0: Tuning, key: number, op: number): Drill {
  const keys = MORE_PEDAL_KEYS[s.kind];
  if (!keys.includes(key)) throw new Error(`${s.kind}: not idiomatic in ${key}`);
  const drop = s.kind === 'gop-dropd';
  const tu = drop ? tuningById('drop-d') : tu0;
  const spec: DrillSpec = drop ? { ...s, tuning: 'drop-d' } : s;
  const evs: Ev[] = [];
  const names: string[] = [];
  let prev: number[] | null = null;
  const pitches = (fit: { s: number; f: number }[]) => fit.map((x) => tu.open[x.s - 1] + x.f);
  const strum = (fit: { s: number; f: number }[], beat: number, dur: number) => evs.push({ beat, dur, notes: fit.map((x) => ({ s: x.s, f: x.f, tech: 'strum-down' as const, stroke: 'D' as const })) });
  let ttl: T2;
  let sig = SIG[key];
  if (s.kind === 'gop-minor') {
    const fl = flatsOf(key + 3);
    const str = OPEN_PEDAL[key];
    const kn = kName(key, true);
    MINOR_PEDAL.forEach(([d, q, rn], i) => {
      const tri = triadOn(tu, key + d, q, [3, 2, 1], prev, 2);
      prev = pitches(tri);
      strum([{ s: str, f: 0 }, ...tri], i * 4, 4);
      names.push(rn ? `${rootName(key + d, fl)}${q === 'm' ? 'm' : ''}/${rootName(key, fl)}` : kn);
    });
    sig = SIG[mod12(key + 3)];
    ttl = t(`Open-string pedal in ${kn}: i – iv – V – i over the open tonic`, `פדל על מיתר פתוח ב־${kn}: i – iv – V – i מעל הטוניקה הפתוחה`);
  } else if (s.kind === 'gop-high') {
    const fl = flatsOf(key);
    const kn = kName(key);
    const SUF: Record<number, string[]> = { 4: ['', '', 'add9', ''], 9: ['', 'add9', '6', ''], 2: ['add9', '6', 'add9', 'add9'], 7: ['6', '', 'maj7', '6'] };
    HIGH_PEDAL.forEach(([d, q], i) => {
      const tri = triadOn(tu, key + d, q, [4, 3, 2], prev, 2, 64);
      prev = pitches(tri);
      strum([...tri, { s: 1, f: 0 }], i * 4, 4);
      names.push(rootName(key + d, fl) + SUF[key][i]);
    });
    const deg = { 4: ['the tonic', 'הטוניקה'], 9: ['the 5th', 'הקווינטה'], 2: ['the 9th', 'הנונה'], 7: ['the 6th', 'הסקסטה'] }[key]!;
    ttl = t(`The open high E (${deg[0]}) rings above the shapes in ${kn}: ${names.join(' – ')}`, `ה־E הגבוה הפתוח (${deg[1]}) מצלצל מעל הצורות ב־${kn}: ${names.join(' – ')}`);
  } else {
    // drop D: the pedal is the low D on the 6th string
    const fl = flatsOf(key);
    const kn = kName(key);
    if (key === 2) {
      const row = TONIC_PEDAL[op % TONIC_PEDAL.length];
      row.prog.forEach(([d, q, rn], i) => {
        const tri = triadOn(tu, key + d, q, [3, 2, 1], prev, 2);
        prev = pitches(tri);
        strum([{ s: 6, f: 0 }, ...tri], i * 4, 4);
        names.push(rn ? `${rootName(key + d, fl)}/D` : kn);
      });
      ttl = t(`Drop D: the low open D under the shapes in ${kn}: ${row.en.replace(' over the open tonic', '')}`, `Drop D: ה־D הנמוך הפתוח מתחת לצורות ב־${kn}: ${row.he.replace(' מעל הטוניקה הפתוחה', '')}`);
    } else {
      DOM_PEDAL.forEach(([d, q], i) => {
        const tri = triadOn(tu, key + d, q, [3, 2, 1], prev, 2);
        prev = pitches(tri);
        strum([{ s: 6, f: 0 }, ...tri], i * 4, 4);
        names.push(d === 11 ? 'D7' : `${rootName(key + d, fl || d === 8)}${q === 'm' ? 'm' : ''}/D`);
      });
      // home: G with its root on the 6th string (fret 5 in drop D)
      const tri = triadOn(tu, key, 'M', [3, 2, 1], null, 5);
      strum([{ s: 6, f: mod12(key - tu.open[5]) }, ...tri], DOM_PEDAL.length * 4, 4);
      names.push(kn);
      ttl = t(`Drop D: the dominant pedal on the low open D, then ${kn}: ${names.join(' – ')}`, `Drop D: פדל דומיננטה על ה־D הנמוך הפתוח, ואז ${kn}: ${names.join(' – ')}`);
    }
  }
  const d = gFinish({ ...spec, key }, tu, evs, { title: ttl, bpm: 60, evenness: false, keySig: sig });
  return { ...d, chart: chartOfAt(names, evs.map((e) => e.beat)) };
}
function genOpenPedal(s: DrillSpec, tu: Tuning, key: number, op: number): Drill {
  if (MORE_PEDAL_KEYS[s.kind]) return genMorePedal(s, tu, key, op);
  const fl = flatsOf(key);
  const evs: Ev[] = [];
  const names: string[] = [];
  const kn = kName(key);
  const strum = (fit: { s: number; f: number }[], beat: number, dur: number) => evs.push({ beat, dur, notes: fit.map((x) => ({ s: x.s, f: x.f, tech: 'strum-down' as const, stroke: 'D' as const })) });
  let prev: number[] | null = null;
  const pitches = (fit: { s: number; f: number }[]) => fit.map((x) => tu.open[x.s - 1] + x.f);
  let ttl: T2;
  if (s.kind === 'gop-tonic' || s.kind === 'gop-dom') {
    const dom = s.kind === 'gop-dom';
    const ped = mod12(key + (dom ? 7 : 0));
    const str = OPEN_PEDAL[ped];
    if (!str || mod12(tu.open[str - 1]) !== ped) throw new Error(`open pedal: no open string for ${ped}`);
    const pedName = rootName(ped, fl);
    const upper = [3, 2, 1];
    const rows: [number, 'M' | 'm' | 'dim', string][] = dom
      ? DOM_PEDAL.map(([d, q]) => [d, q, d === 11 ? `${pedName}7` : `${rootName(key + d, fl || d === 8)}${q === 'm' ? 'm' : ''}/${pedName}`])
      : TONIC_PEDAL[op % TONIC_PEDAL.length].prog.map(([d, q, rn]) => [d, q, rn ? `${rootName(key + d, fl)}/${pedName}` : kn]);
    rows.forEach(([d, q, nm], i) => {
      const tri = triadOn(tu, key + d, q, upper, prev, 2);
      prev = pitches(tri);
      strum([{ s: str, f: 0 }, ...tri], i * 4, 4);
      names.push(nm);
    });
    if (dom) {
      // home: the tonic triad over its own root (the pedal resolves)
      const rootStr = [6, 5, 4].find((x) => { const f = mod12(key - tu.open[x - 1]); return f <= 5 && x !== str; }) ?? 5;
      const rf = mod12(key - tu.open[rootStr - 1]);
      const tri = triadOn(tu, key, 'M', [3, 2, 1], null, rf);
      strum([{ s: rootStr, f: rf }, ...tri], rows.length * 4, 4);
      names.push(kn);
      ttl = t(`Dominant pedal on the open ${pedName}: ${names.join(' – ')}`, `פדל דומיננטה על ${pedName} הפתוח: ${names.join(' – ')}`);
    } else {
      const row = TONIC_PEDAL[op % TONIC_PEDAL.length];
      ttl = t(`Open-string pedal in ${kn}: ${row.en}`, `פדל על מיתר פתוח ב־${kn}: ${row.he}`);
    }
  } else {
    // gop-ring: the open B and E strings ring above a triad on strings 6-5-4 (or 5-4-3)
    const prog = RING[mod12(key)];
    if (!prog) throw new Error(`open pedal: no ring progression in ${key}`);
    prog.forEach(([d, q, suf], i) => {
      const root = mod12(key + d);
      let tri: { s: number; f: number }[];
      try {
        tri = triadOn(tu, root, q, [5, 4, 3], prev, 2);
      } catch {
        tri = triadOn(tu, root, q, [6, 5, 4], prev, 2);
      }
      prev = pitches(tri);
      strum([...tri, { s: 2, f: 0 }, { s: 1, f: 0 }], i * 4, 4);
      names.push(rootName(root, fl) + (q === 'm' && !suf.startsWith('m') ? 'm' : '') + suf);
    });
    ttl = t(`Open B and E ring above the shapes in ${kn}: ${names.join(' – ')}`, `B ו־E פתוחים מצלצלים מעל הצורות ב־${kn}: ${names.join(' – ')}`);
  }
  const d = gFinish({ ...s, key }, tu, evs, { title: ttl, bpm: 60, evenness: false, keySig: SIG[key] });
  return { ...d, chart: chartOfAt(names, evs.map((e) => e.beat)) };
}

function genGColor(s: DrillSpec, tu: Tuning): Drill {
  const key = mod12(s.key);
  const op = s.option ?? 0;
  if (s.kind.startsWith('gop-')) return genOpenPedal(s, tu, key, op);
  const fl = flatsOf(key);
  const kn = kName(key);
  const list = GC_PROGS[s.kind];
  if (list) {
    const p = list[op % list.length];
    const kk = p.minor ? kName(key, true) : kn;
    const make = (top?: number) => {
      const chords: VLChord[] = p.chords.map(([d, q]) => ({ root: mod12(key + d), q, name: rootName(key + d, fl) + QUAL[q].label, ...(top !== undefined ? { melody: top } : {}) }));
      return vlGuitar(s, tu, { chords, type: p.type, per: p.type === 'triad' ? 2 : 4, lo: 40, hi: 88, tol: p.type === 'triad' ? 2 : 4, strings: p.strings, title: t(`${p.en} · ${kk}`, `${p.he} · ${kk}`), keySig: SIG[mod12(key + (p.minor ? 3 : 0))] });
    };
    return p.topTonic ? heldTry(tu, 1, key, 1, make) : make();
  }
  // Fixed shapes on strings 4-3-2-1 (planing, side-slip, sus): one drop-2 voicing moved or chosen per chord.
  const evs: Ev[] = [];
  const names: string[] = [];
  const shapeAt = (pitches: number[], beat: number, dur: number) => {
    const v = pitches.slice().sort((a, b) => a - b);
    const fit = fitOnSet(v, [4, 3, 2, 1], tu.id) ?? fitOnSet(v.map((p) => p - 12), [4, 3, 2, 1], tu.id) ?? fitOnSet(v.map((p) => p + 12), [4, 3, 2, 1], tu.id);
    if (!fit) throw new Error(`g-color: no fit for ${v.join(',')}`);
    evs.push({ beat, dur, notes: fit.map((x) => ({ s: x.s, f: x.f, tech: 'strum-down' as const, stroke: 'D' as const })) });
  };
  let ttl: T2;
  if (s.kind === 'gpl-melody') {
    // drop-2 maj7 shape (root on top) slid under a melody on string 1
    const mel = [4, 2, 0, 9, 7, 9, 0, 4].map((d) => onString(tu, 1, key + d, 3));
    mel.forEach((m, i) => {
      shapeAt([-13, -8, -5, 0].map((x) => m + x), i * 2, 2);
      names.push(rootName(m, fl) + 'maj7');
    });
    ttl = t(`Planing under a melody in ${kn}: one drop-2 maj7 shape under every note`, `פליינינג מתחת למנגינה ב־${kn}: צורת maj7 אחת בדרופ 2 מתחת לכל צליל`);
  } else if (s.kind === 'gss-slip') {
    const r = mod12(key + 2);
    const base = onString(tu, 1, r + 10, 3); // the 7th of the m7 on top
    [0, 0, 1, 0].forEach((up, bar) => {
      shapeAt([-17, -10, -7, 0].map((x) => base + up + x), bar * 4, 4);
      names.push(rootName(r + up, fl) + 'm7');
    });
    ttl = t(`Side-slip in ${rootName(r, fl)} dorian: the m7 shape up a half step and back`, `החלקה הצידה ב־${rootName(r, fl)} דורי: צורת ה־m7 חצי טון למעלה וחזרה`);
  } else {
    // gsus: ii–V–I, then IV/V – V7♭9 – I (drop 2, the 3rd / 9th voice-led on top)
    const steps: [number, number[], string][] = [
      [2, [3, 7, 10, 0], 'm7'],
      [7, [4, 7, 10, 0], '7'],
      [0, [4, 7, 11, 0], 'maj7'],
      [7, [5, 9, 0, 2], 'sus'],
      [7, [4, 7, 10, 1], '7♭9'],
      [0, [4, 7, 11, 0], 'maj7'],
    ];
    let prev: number[] | null = null;
    steps.forEach(([d, ints, q], i) => {
      const root = mod12(key + d);
      const pcs = ints.map((x) => mod12(root + x));
      const cands = closeShapes(pcs, 50, 79)
        .map((v) => [v[2] - 12, v[0], v[1], v[3]].sort((a, b) => a - b))
        .filter((v) => fitOnSet(v, [4, 3, 2, 1], tu.id));
      const p0 = prev;
      const v = cands.sort((a, b) => (p0 ? motionOf(p0, a) - motionOf(p0, b) : Math.abs(a[0] - 55) - Math.abs(b[0] - 55)))[0];
      prev = v;
      shapeAt(v, i * 4, 4);
      names.push(q === 'sus' ? `${rootName(key + 5, fl)}/${rootName(root, fl)}` : rootName(root, fl) + q);
    });
    ttl = t(`The sus reharm on the neck in ${kn}: ii–V–I, then ${names[3]} – ${names[4]} – I`, `הרמון הסאס על הצוואר ב־${kn}: ii–V–I, ואז ${names[3]} – ${names[4]} – I`);
  }
  const d = gFinish({ ...s, key }, tu, evs, { title: ttl, bpm: 60, evenness: false, keySig: SIG[key] });
  return { ...d, chart: chartOfAt(names, evs.map((e) => e.beat)) };
}

/** The guitar entry (guitar.ts). */
export function genGuitarColor(s: DrillSpec, tu: Tuning): Drill {
  return s.family === 'g-ctone' ? genGCtone(s, tu) : genGColor(s, tu);
}

type LTFn = (fam: string, level: number, en: string, he: string, specs: SpecTemplate[], keys: LevelDef['keys'], tempo: [number, number], sub: string, grade: number) => GuitarLevelDef;
type GFamFn = (id: FamilyId, en: string, he: string, genres: GuitarStyle[], levels: GuitarLevelDef[]) => GuitarFamilyDef;
/** Guitar rows: [kind, options, grade, en, he, sub]. */
export const GCT_ROWS: { kind: string; ops: number[]; grade: number; en: string; he: string; sub: string; keys?: number[]; also?: { kind: string; ops: number[] }[] }[] = [
  { kind: 'gct-tri', ops: [0, 1], grade: 6, en: 'One note on string 1, six triads under it', he: 'צליל אחד על מיתר 1, שישה משולשים מתחתיו', sub: 'one chord a bar' },
  { kind: 'gct-sev', ops: [0, 1], grade: 6, en: 'Drop 2 under the note, strings 4-3-2-1', he: 'דרופ 2 מתחת לצליל, מיתרים 4-3-2-1', sub: 'one chord a bar' },
  { kind: 'gct-drop2b', ops: [0, 1], grade: 7, en: 'Drop 2 under the note, strings 5-4-3-2', he: 'דרופ 2 מתחת לצליל, מיתרים 5-4-3-2', sub: 'one chord a bar' },
  { kind: 'gct-tens', ops: [0, 1], grade: 8, en: 'The note as a tension on top', he: 'הצליל כטנשן למעלה', sub: 'one chord a bar' },
  { kind: 'gct-phrase', ops: [0, 1, 2], grade: 8, en: 'A common-tone phrase in tempo', he: 'משפט בצליל משותף בטמפו', sub: 'one chord a bar' },
  // HARMONY-REHARM "still open": the player's own chords on the neck (k-ctone 7's item).
  { kind: 'gct-free', ops: [0], grade: 9, en: 'Your choice: the note eight ways on the neck', he: 'הבחירה שלכם: הצליל בשמונה דרכים על הצוואר', sub: 'one chord a bar' },
];
export const GCOL_ROWS: { kind: string; ops: number[]; grade: number; en: string; he: string; sub: string; keys?: number[]; also?: { kind: string; ops: number[] }[] }[] = [
  { kind: 'gmi-tri', ops: [0], grade: 5, en: 'Borrowed iv under the held tonic', he: 'iv שאול מתחת לטוניקה', sub: 'triads' },
  { kind: 'gmi-pop', ops: [0], grade: 5, en: '♭VI – ♭VII – I triads', he: 'משולשי ♭VI – ♭VII – I', sub: 'triads' },
  { kind: 'gmd-tri', ops: [0, 1], grade: 6, en: 'Chromatic mediants: the common tone held', he: 'מדיאנטות כרומטיות: הצליל המשותף נשאר', sub: 'triads' },
  { kind: 'gmd-cycle', ops: [0, 1], grade: 7, en: 'The augmented and minor-3rd cycles', he: 'המעגל המוגדל ומעגל הטרצות הקטנות', sub: 'triads' },
  { kind: 'gmd-sev', ops: [0], grade: 7, en: 'Mediant 7ths in drop 2', he: 'ספטאקורדי מדיאנטה בדרופ 2', sub: 'drop 2' },
  { kind: 'gmi-plagal', ops: [0], grade: 7, en: 'Minor plagal in drop 2', he: 'פלגלית מינורית בדרופ 2', sub: 'drop 2' },
  { kind: 'gmi-iio', ops: [0], grade: 7, en: 'iiø7 – V7♭9 – I in major', he: 'iiø7 – V7♭9 – I במז׳ור', sub: 'drop 2' },
  { kind: 'gmi-tadd', ops: [0], grade: 8, en: "Tadd Dameron's turnaround", he: 'הטרנאראונד של טאד דמרון', sub: 'drop 2' },
  { kind: 'gmi-minor', ops: [0], grade: 8, en: 'Borrowing in minor: Dorian IV7, Picardy', he: 'השאלה במינור: IV7 דורי, פיקרדי', sub: 'drop 2' },
  { kind: 'gpl-melody', ops: [0], grade: 8, en: 'Drop-2 planing under a melody', he: 'פליינינג בדרופ 2 מתחת למנגינה', sub: 'drop 2' },
  { kind: 'gss-slip', ops: [0], grade: 8, en: 'Side-slip comping', he: 'ליווי בהחלקה הצידה', sub: 'drop 2' },
  { kind: 'gsus', ops: [0], grade: 9, en: 'The sus reharm of ii–V', he: 'הרמון הסאס של ii–V', sub: 'drop 2' },
  // HARMONY-REHARM "still open": the open-string pedal, in the keys whose open strings carry it (E, A, D; G at the top).
  { kind: 'gop-tonic', ops: [0, 1], grade: 5, en: 'Open-string pedal: shapes over the ringing tonic, major and minor', he: 'פדל על מיתר פתוח: צורות מעל הטוניקה המצלצלת, מז׳ור ומינור', sub: 'triads', keys: [4, 9, 2], also: [{ kind: 'gop-minor', ops: [0] }] },
  { kind: 'gop-dom', ops: [0], grade: 6, en: 'Dominant pedal on an open string, then home', he: 'פדל דומיננטה על מיתר פתוח, ואז הביתה', sub: 'triads', keys: [9, 2, 7] },
  { kind: 'gop-ring', ops: [0], grade: 6, en: 'Open B and E ringing above moving shapes; the high E alone', he: 'B ו־E פתוחים מצלצלים מעל צורות זזות; ה־E הגבוה לבד', sub: 'triads', keys: [4, 9, 2, 7], also: [{ kind: 'gop-high', ops: [0] }] },
  // Drop D: the low open D as the pedal, only in D and G (FIXED_KEY_LEVELS g-color 16). gop-minor joins level 13 and
  // gop-high level 15 (the same keys).
  { kind: 'gop-dropd', ops: [0], grade: 6, en: 'Drop D: the low open D as the pedal (tonic in D, dominant in G)', he: 'Drop D: ה־D הנמוך הפתוח כפדל (טוניקה ב־D, דומיננטה ב־G)', sub: 'triads', keys: MORE_PEDAL_KEYS['gop-dropd'] },
];
const gFam = (id: FamilyId, rows: typeof GCT_ROWS, LT: LTFn) =>
  rows.map((r, i) => LT(id, i + 1, r.en, r.he, [{ kind: r.kind, ops: r.ops }, ...(r.also ?? [])].flatMap((k) => k.ops.map((o) => ({ family: id, kind: k.kind, hands: 'R' as const, instrument: 'guitar' as const, option: o, tempo: 60 }))), r.keys ?? CL_KEYS, [60, 100], r.sub, r.grade));
export function guitarCtoneFamily(LT: LTFn, fam: GFamFn): GuitarFamilyDef {
  return fam('g-ctone', 'One note, many chords on guitar', 'צליל אחד, הרבה אקורדים בגיטרה', ['jazz'], gFam('g-ctone', GCT_ROWS, LT));
}
export function guitarColorFamily(LT: LTFn, fam: GFamFn): GuitarFamilyDef {
  return fam('g-color', 'Color harmony on guitar', 'הרמוניית צבע בגיטרה', ['jazz'], gFam('g-color', GCOL_ROWS, LT));
}

// ───────────────────────────── bass: b-counter ─────────────────────────────

/** The bass rows (b-counter 1–10). */
export const BC_ROWS: { kind: string; ops: number[]; rating: number; en: string; he: string; tempo: [number, number]; sub: string }[] = [
  { kind: 'bc-ctroots', ops: [0], rating: 1100, en: 'Roots under one held note', he: 'שורשים מתחת לצליל אחד שנשאר', tempo: [60, 100], sub: 'halves' },
  { kind: 'bc-mi', ops: [0, 1], rating: 1120, en: 'Roots of borrowed chords: iv, ♭VI, ♭VII', he: 'שורשים של אקורדים שאולים: iv, ♭VI, ♭VII', tempo: [60, 100], sub: 'halves' },
  { kind: 'bc-pedal', ops: [0, 1], rating: 1150, en: 'Hold the pedal: the tonic under moving chords', he: 'להחזיק את הפדל: הטוניקה מתחת לאקורדים שזזים', tempo: [60, 100], sub: 'whole and half notes' },
  { kind: 'bc-thirds', ops: [0, 1], rating: 1250, en: 'Roots by thirds: chromatic mediants', he: 'שורשים בטרצות: מדיאנטות כרומטיות', tempo: [60, 100], sub: 'halves' },
  { kind: 'bc-dompedal', ops: [0], rating: 1350, en: 'The dominant pedal into the tonic', he: 'פדל הדומיננטה אל הטוניקה', tempo: [60, 110], sub: 'quarters' },
  { kind: 'bc-plagal', ops: [0], rating: 1450, en: 'Walk the minor plagal endings', he: 'בס מהלך על הסיומים הפלגליים המינוריים', tempo: [70, 140], sub: 'quarters' },
  { kind: 'bc-counter', ops: [0, 1], rating: 1500, en: 'The counter-line: your note renames the chord', he: 'הקו הנגדי: הצליל שלכם נותן לאקורד שם חדש', tempo: [60, 100], sub: 'halves' },
  { kind: 'bc-iio', ops: [0], rating: 1550, en: 'Walk iiø7 – V7♭9 – I in major', he: 'בס מהלך על iiø7 – V7♭9 – I במז׳ור', tempo: [70, 140], sub: 'quarters' },
  { kind: 'bc-push', ops: [0], rating: 1560, en: 'The pedal with the "and" of 4 pushed', he: 'הפדל עם ה"וְ" של 4 דחוף', tempo: [70, 130], sub: 'quarters and pushes' },
  { kind: 'bc-ctwalk', ops: [0, 1], rating: 1650, en: 'Walk a common-tone phrase', he: 'בס מהלך על משפט בצליל משותף', tempo: [70, 140], sub: 'quarters' },
];
/** A walking bar: root, two chord tones, a half step into the next root. */
function walkBar(R: (pc: number) => number, root: number, ints: number[], next: number, b0: number, beats = 4): BN[] {
  const r = R(root);
  const nr = R(next);
  const out: BN[] = [{ b: b0, d: 1, p: r, ct: true }];
  if (beats === 2) {
    out.push({ b: b0 + 1, d: 1, p: nr > r ? nr - 1 : nr + 1, ct: false });
    return out;
  }
  out.push({ b: b0 + 1, d: 1, p: r + ints[1], ct: true }, { b: b0 + 2, d: 1, p: r + ints[2], ct: true });
  out.push({ b: b0 + 3, d: 1, p: nr > r + ints[2] ? nr - 1 : nr + 1, ct: false });
  return out;
}
export function genBassCounter(s0: DrillSpec, tu: Tuning): Drill {
  const key = mod12(s0.key);
  const s = { ...s0, key };
  const op = s.option ?? 0;
  const fl = flatsOf(key);
  const lo = Math.max(28, tu.open[tu.open.length - 1]);
  const R = (pc: number) => rootOf(tu, pc) < lo ? rootOf(tu, pc) + 12 : rootOf(tu, pc);
  const N = (d: number) => rootName(key + d, fl);
  const kn = kName(key);
  const halves = (ds: number[], chart: string[], en: string, he: string): Drill =>
    drillOf(s, tu, alt(ds.map((d, i) => ({ b: i * 2, d: 2, p: R(key + d), ct: true }))), { en, he, chart, evenness: false, keySig: SIG[key] });
  switch (s.kind) {
    case 'bc-ctroots': {
      const ch = LADDER.triads.map(([iv, q]) => spellHeld(heldOf(key) - iv, q, heldOf(key), fl)!);
      const ds = ch.map((c) => mod12(c.root - key));
      return halves([...ds, ds[0]], [`${ch[0].sym} ${ch[1].sym}`, `${ch[2].sym} ${ch[3].sym}`, `${ch[4].sym} ${ch[5].sym}`, ch[0].sym], `Roots under a held ${heldName(key)}: ${ch.map((c) => c.sym).join(', ')}`, `שורשים מתחת ל־${heldName(key)}: ${ch.map((c) => c.sym).join(', ')}`);
    }
    case 'bc-mi': {
      if (op === 1) return halves([8, 10, 0, 0, 8, 10, 0, 0], [`${N(8)} ${N(10)}`, N(0), `${N(8)} ${N(10)}`, N(0)], `♭VI – ♭VII – I roots in ${kn}`, `שורשים ♭VI – ♭VII – I ב־${kn}`);
      return halves([0, 0, 5, 5, 5, 5, 0, 0], [N(0), N(5), `${N(5)}m6`, N(0)], `I – IV – iv – I roots in ${kn}: the bass stays, the chord darkens`, `שורשים I – IV – iv – I ב־${kn}: הבס נשאר, האקורד מחשיך`);
    }
    case 'bc-pedal': {
      const r = R(key);
      const per = op === 1 ? 2 : 4;
      const line: BN[] = Array.from({ length: 16 / per }, (_, i) => ({ b: i * per, d: per, p: r, ct: true }));
      return drillOf(s, tu, alt(line), { en: `Tonic pedal in ${kn}: hold ${N(0)} under ${N(0)} – ${N(5)}/${N(0)} – ${N(7)}/${N(0)} – ${N(0)}`, he: `פדל טוניקה ב־${kn}: להחזיק ${N(0)} מתחת ל־${N(0)} – ${N(5)}/${N(0)} – ${N(7)}/${N(0)} – ${N(0)}`, chart: [N(0), `${N(5)}/${N(0)}`, `${N(7)}/${N(0)}`, N(0)], evenness: false, keySig: SIG[key] });
    }
    case 'bc-thirds': {
      const ds = op === 1 ? [0, 3, 6, 9, 0] : [0, 4, 8, 0, 8, 4, 0];
      const line: BN[] = [];
      let prev = R(key);
      ds.forEach((d, i) => {
        const pc = mod12(key + d);
        const cands = [R(pc), R(pc) + 12].filter((p) => p <= tu.open[0] + 7);
        const p = cands.sort((a, b) => Math.abs(a - prev) - Math.abs(b - prev))[0];
        prev = p;
        line.push({ b: i * 2, d: 2, p, ct: true });
      });
      const names = ds.map((d) => N(d));
      return drillOf(s, tu, alt(line), { en: `Roots by ${op === 1 ? 'minor' : 'major'} 3rds: ${names.join(' – ')}`, he: `שורשים ב${op === 1 ? 'טרצות קטנות' : 'טרצות גדולות'}: ${names.join(' – ')}`, chart: chartOfAt(names, ds.map((_, i) => i * 2)), evenness: false, keySig: SIG[key] });
    }
    case 'bc-dompedal': {
      const g = R(key + 7);
      const line: BN[] = [];
      for (let b = 0; b < 16; b++) line.push({ b, d: 1, p: g, ct: true });
      line.push({ b: 16, d: 4, p: R(key), ct: true });
      return drillOf(s, tu, alt(line), { en: `Dominant pedal into ${kn}: ${N(7)} under ${N(2)}m7/${N(7)} – ${N(5)}/${N(7)} – ${N(8)}/${N(7)} – ${N(7)}7`, he: `פדל דומיננטה אל ${kn}: ${N(7)} מתחת ל־${N(2)}m7/${N(7)} – ${N(5)}/${N(7)} – ${N(8)}/${N(7)} – ${N(7)}7`, chart: [`${N(2)}m7/${N(7)}`, `${N(5)}/${N(7)}`, `${N(8)}/${N(7)}`, `${N(7)}7`, `${N(0)}maj7`], evenness: true, keySig: SIG[key] });
    }
    case 'bc-plagal': {
      const prog: [number, number[], string][] = [[0, [0, 4, 7], 'maj7'], [5, [0, 3, 7], 'm6'], [0, [0, 4, 7], 'maj7'], [8, [0, 4, 7], 'maj7'], [0, [0, 4, 7], 'maj7'], [10, [0, 4, 7], '7'], [0, [0, 4, 7], 'maj7']];
      const line: BN[] = [];
      prog.forEach(([d, ints], i) => line.push(...walkBar(R, mod12(key + d), ints, mod12(key + prog[(i + 1) % prog.length][0]), i * 4)));
      return drillOf(s, tu, alt(line), { en: `Minor plagal walk in ${kn}: ivm6, ♭VImaj7, ♭VII7 → I`, he: `בס מהלך פלגלי מינורי ב־${kn}: ivm6, ♭VImaj7, ♭VII7 → I`, chart: prog.map(([d, , q]) => N(d) + q), keySig: SIG[key] });
    }
    case 'bc-counter': {
      // C.8: the held note (the band's top voice) stays; the bass walks down by half steps and renames the chord.
      const names = counterLineNames(key, fl);
      const top = R(key) + 12;
      const ps = COUNTER_LINE.map((c) => top + c.bass);
      const line: BN[] = [...ps, R(key)].map((p, i) => ({ b: i * 2, d: i === ps.length ? 4 : 2, p, ct: true }));
      if (op === 1) {
        // quarters: each bass note twice, the last beat a half step into the next
        const q: BN[] = [];
        ps.forEach((p, i) => q.push({ b: i * 2, d: 1, p, ct: true }, { b: i * 2 + 1, d: 1, p: i === ps.length - 1 ? p + 2 : p, ct: i !== ps.length - 1 }));
        q.push({ b: ps.length * 2, d: 2, p: R(key), ct: true });
        return drillOf(s, tu, alt(q), { en: `The counter-line in quarters: ${names.join(' – ')}`, he: `הקו הנגדי ברבעים: ${names.join(' – ')}`, chart: chartOfAt([...names, names[0]], [...ps, 0].map((_, i) => i * 2)), evenness: true, keySig: SIG[key] });
      }
      return drillOf(s, tu, alt(line), { en: `The counter-line under a held ${N(0)}: ${names.join(' – ')} — your note renames the chord`, he: `הקו הנגדי מתחת ל־${N(0)} שנשאר: ${names.join(' – ')} — הצליל שלכם נותן לאקורד שם חדש`, chart: chartOfAt([...names, names[0]], line.map((n) => n.b)), evenness: false, keySig: SIG[key] });
    }
    case 'bc-iio': {
      const prog: [number, number[], string, number][] = [[2, [0, 3, 6], 'm7♭5', 2], [7, [0, 4, 7], '7♭9', 2], [0, [0, 4, 7], 'maj7', 4], [2, [0, 3, 7], 'm7', 2], [7, [0, 4, 7], '7', 2], [0, [0, 4, 7], 'maj7', 4]];
      const line: BN[] = [];
      let b = 0;
      prog.forEach(([d, ints, , beats], i) => {
        line.push(...walkBar(R, mod12(key + d), ints, mod12(key + prog[(i + 1) % prog.length][0]), b, beats));
        b += beats;
      });
      const names = prog.map(([d, , q]) => N(d) + q);
      return drillOf(s, tu, alt(line), { en: `Walk iiø7 – V7♭9 – I, then ii – V – I in ${kn}`, he: `בס מהלך על iiø7 – V7♭9 – I, ואז ii – V – I ב־${kn}`, chart: [`${names[0]} ${names[1]}`, names[2], `${names[3]} ${names[4]}`, names[5]], keySig: SIG[key] });
    }
    case 'bc-push': {
      const g = R(key + 7);
      const line: BN[] = [];
      for (let bar = 0; bar < 4; bar++) {
        const b0 = bar * 4;
        if (bar === 0) line.push({ b: 0, d: 1, p: g, ct: true });
        line.push({ b: b0 + 1, d: 1, p: g, ct: true }, { b: b0 + 2, d: 1, p: g, ct: true }, { b: b0 + 3, d: 0.5, p: g + 1 > g + 7 ? g : g - 1, ct: false });
        line.push({ b: b0 + 3.5, d: bar === 3 ? 2.5 : 1.5, p: bar === 3 ? R(key) : g, ct: true });
      }
      return drillOf(s, tu, alt(line), { en: `The dominant pedal with a push: ${N(7)} on the beats, the next bar anticipated on the "and" of 4`, he: `פדל הדומיננטה עם דחיפה: ${N(7)} על הפעמות, התיבה הבאה מוקדמת ב"וְ" של 4`, chart: [`${N(2)}m7/${N(7)}`, `${N(5)}/${N(7)}`, `${N(8)}/${N(7)}`, `${N(7)}7`, N(0)], evenness: false, keySig: SIG[key] });
    }
    case 'bc-ctwalk': {
      const ph = CT_PHRASES[op % 2];
      const ch = ph.map(([iv, q]) => spellHeld(heldOf(key) - iv, q, heldOf(key), fl)!);
      const line: BN[] = [];
      ch.forEach((c, i) => {
        const ints = CT_Q[c.q].ints;
        line.push(...walkBar(R, c.root, [0, ints[1] % 12, ints[2] % 12], ch[(i + 1) % ch.length].root, i * 4));
      });
      return drillOf(s, tu, alt(line), { en: `Walk the common-tone phrase: ${ch.map((c) => c.sym).join(' – ')} (${heldName(key)} on top)`, he: `בס מהלך על משפט הצליל המשותף: ${ch.map((c) => c.sym).join(' – ')} (${heldName(key)} למעלה)`, chart: ch.map((c) => c.sym), keySig: SIG[key] });
    }
  }
  throw new Error(`Unknown b-counter kind ${s.kind}`);
}
type BLFn = (fam: BassFamilyId, level: number, en: string, he: string, specs: SpecTemplate[], keys: GuitarLevelDef['keys'], tempo: [number, number], sub: string, genres?: GuitarStyle[]) => GuitarLevelDef;
type BFamFn = (id: BassFamilyId, en: string, he: string, levels: GuitarLevelDef[]) => GuitarFamilyDef;
export function bassCounterFamily(L: BLFn, fam: BFamFn): GuitarFamilyDef {
  return fam('b-counter', 'The bass reharmonizes', 'הבס מהרמן מחדש', BC_ROWS.map((r, i) => L('b-counter', i + 1, r.en, r.he, r.ops.map((o) => ({ family: 'b-counter' as BassFamilyId, kind: r.kind, hands: 'R' as const, instrument: 'bass' as const, option: o, tempo: r.tempo[0] })), CL_KEYS, r.tempo, r.sub)));
}

// ───────────────────────────── path ─────────────────────────────

/** The rated rows as level id → rating (a row with no rating is placed by its content tier, path.ts pianoRating). */
const rated = (rows: readonly Row[], id: (i: number) => string): Record<string, number> => Object.fromEntries(rows.flatMap((r, i) => (r.rating === undefined ? [] : [[id(i), r.rating]])));
/** Path difficulty of every new keys and bass level (path.ts KEYS_LEVEL_DIFF). Guitar levels sit by grade. */
export const COLOR_LEVEL_DIFF: Record<string, number> = {
  ...rated(CT_ROWS, (i) => `k-ctone-${i + 1}`),
  ...rated(MD_ROWS, (i) => `k-mediant-${i + 1}`),
  ...rated(ORG_ROWS, (i) => `k-organ-${i + 1}`),
  ...rated(RH_ROWS, (i) => `k-reharm-${RH_FIRST + i}`),
  ...Object.fromEntries(BC_ROWS.map((r, i) => [`b-counter-${i + 1}`, r.rating])),
};
/** Every new level id by instrument (lessons, tests, e2e). */
export const COLOR_LEVEL_IDS = {
  keys: [...CT_ROWS.map((_, i) => `k-ctone-${i + 1}`), ...MD_ROWS.map((_, i) => `k-mediant-${i + 1}`), ...ORG_ROWS.map((_, i) => `k-organ-${i + 1}`), ...RH_ROWS.map((_, i) => `k-reharm-${RH_FIRST + i}`)],
  guitar: [...GCT_ROWS.map((_, i) => `g-ctone-${i + 1}`), ...GCOL_ROWS.map((_, i) => `g-color-${i + 1}`)],
  bass: BC_ROWS.map((_, i) => `b-counter-${i + 1}`),
};
