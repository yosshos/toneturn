// The sight-reading ladder's marks by level and phrase rules (docs/SPEC-SIGHT-READING-LADDER.md §5, §6; owner
// 2026-12-12). Light on purpose (types only, its own small random source): the k-read generator (drills/keysFirst.ts)
// calls it for every passage, and the excerpt step (reading/ladder.ts) for every excerpt. Pure.
//
//   • `MARK_LEVEL`: the level each mark enters at (§5): staccato, slurs, f / p at L0; accents, mf / mp, hairpins at L1;
//     pp at L2; pause and tenuto at L4; ff at L5; pedal and clef changes at L6; 8va at L7. A mark never shows below it.
//   • `stageBars(L, stage)`: a / b the level's short length, c its exam length (§4, Q2).
//   • `stripMarks(drill, L)`: written marks above the level are taken off (the notes stay).
//   • `phraseMarks(drill, L, salt)`: the phrase rules, each only from its level and only where the passage has none of
//     that kind: a dynamic at each phrase start (2 bars a phrase), a hairpin over a rising / falling line, a slur over a
//     stepwise group, staccato on repeated short notes, the pedal once per harmony, a clef change where a hand stays out
//     of its clef for a bar, an 8va where the right hand stays above the second ledger line for a bar.
//   • `K_READ_LEVEL`: the k-read steps' levels after the calibration (SPEC-PRACTICE-BY-SUBAREA Appendix B).

import type { Drill, Dyn, ExpNote } from '../drills/types';
import type { PerfKind } from '../perfMarks';

/** A small seeded source (mulberry32 over an FNV hash of the seed). */
function seeded(seed: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The k-read steps' levels (SPEC-PRACTICE-BY-SUBAREA Appendix B, after the calibration): k-read-N → Level. */
export const K_READ_LEVEL: Readonly<Record<number, number>> = { 1: 1, 2: 1, 3: 2, 4: 2, 5: 4, 6: 4, 7: 5, 8: 6, 9: 7, 10: 7, 11: 8, 12: 8, 13: 8, 14: 8, 15: 8 };

export type Stage = 'a' | 'b' | 'c';

/** The level each mark is introduced at (SPEC-SIGHT-READING-LADDER §5). */
export const MARK_LEVEL: Readonly<Record<PerfKind, number>> = { stac: 0, slur: 0, f: 0, p: 0, accent: 1, mf: 1, mp: 1, cresc: 1, dim: 1, pp: 2, ferm: 4, ten: 4, ff: 5, ped: 6, clef: 6, '8va': 7, '8vb': 7, prall: 4, mordent: 4, turn: 5, trill: 5 };
export const markAllowed = (k: PerfKind, level: number): boolean => level >= MARK_LEVEL[k];

/** §5 lengths: [stages a / b, stage c] bars per level. */
export const LEVEL_BARS: Readonly<Record<number, [number, number]>> = { 0: [4, 6], 1: [4, 6], 2: [6, 8], 3: [6, 8], 4: [8, 8], 5: [8, 12], 6: [12, 16], 7: [16, 20], 8: [20, 24] };
export const stageBars = (level: number, stage: Stage): number => {
  const l = LEVEL_BARS[Math.max(0, Math.min(8, Math.round(level)))];
  return stage === 'c' ? l[1] : l[0];
};
/** §5 / Q12 target tempos (stage c, ♩). */
export const LEVEL_TARGET = [72, 76, 80, 84, 88, 92, 96, 100, 104];
/**
 * SPEC-LEVELS-BY-COMBINATION R5 (v1.1, owner-approved): the written marks a reading take is graded on, by its level — none
 * to Level 2 (drawn only); articulation (staccato, slurs) from Level 3; dynamics, hairpins and accents too from Level 4,
 * on a calibrated velocity map only. The pedal mark (Level 6) waits for a device pedal flag; tenuto is never measured.
 */
export const READ_ARTIC_FROM = 3;
export const READ_DYN_FROM = 4;
export const readMarksGoal = (level: number): false | 'artic' | 'calibrated' => (level >= READ_DYN_FROM ? 'calibrated' : level >= READ_ARTIC_FROM ? 'artic' : false);

const DYN_OF_LEVEL = (level: number): Dyn[] => (['pp', 'p', 'mp', 'mf', 'f', 'ff'] as Dyn[]).filter((d) => markAllowed(d, level));

/** Take off every written mark above the level (the notes stay where they sound). */
export function stripMarks(d: Drill, level: number): Drill {
  const notes = d.notes.map((n) => {
    const m: ExpNote = { ...n };
    if (m.dynMark && !markAllowed(m.dynMark, level)) m.dynMark = nearestDyn(m.dynMark, level);
    if (m.dynMark === undefined) delete m.dynMark;
    if (m.hair && !markAllowed(m.hair, level)) delete m.hair;
    if (m.stac && !markAllowed('stac', level)) delete m.stac;
    if (m.accent && !markAllowed('accent', level)) delete m.accent;
    if (m.ten && !markAllowed('ten', level)) delete m.ten;
    if (m.ferm && !markAllowed('ferm', level)) delete m.ferm;
    if (m.slur !== undefined && !markAllowed('slur', level)) delete m.slur;
    if (m.clef && !markAllowed('clef', level)) delete m.clef;
    if (m.ott && !markAllowed(m.ott > 0 ? '8va' : '8vb', level)) delete m.ott;
    // never graded on a reading take: what the excerpt's source graded (sf, una corda) is not drawn either
    delete m.sub;
    delete m.uc;
    return m;
  });
  const out: Drill = { ...d, notes };
  if (out.pedalMarks && !markAllowed('ped', level)) delete out.pedalMarks;
  return out;
}

/** A dynamic the level does not have yet → the nearest one it has (ff → f, pp → p, mf → f at L0 …). */
function nearestDyn(d: Dyn, level: number): Dyn | undefined {
  const all: Dyn[] = ['pp', 'p', 'mp', 'mf', 'f', 'ff'];
  const ok = DYN_OF_LEVEL(level);
  if (!ok.length) return undefined;
  const i = all.indexOf(d);
  return [...ok].sort((a, b) => Math.abs(all.indexOf(a) - i) - Math.abs(all.indexOf(b) - i) || all.indexOf(b) - all.indexOf(a))[0];
}

// ---------------------------------------------------------------- the phrase rules

const PHRASE_BARS = 2;

/** A hand's line: one head per onset (a chord's top note for the right hand, its lowest for the left). */
function lineOf(ns: readonly ExpNote[], hand: 'R' | 'L'): ExpNote[] {
  const byBeat = new Map<string, ExpNote>();
  for (const n of ns) {
    if (n.hand !== hand || (n.staffVoice ?? 1) === 2) continue;
    const k = n.beat.toFixed(4);
    const cur = byBeat.get(k);
    if (!cur || (hand === 'R' ? n.pitch > cur.pitch : n.pitch < cur.pitch)) byBeat.set(k, n);
  }
  return [...byBeat.values()].sort((a, b) => a.beat - b.beat);
}

/** The notes sounding with this one in its hand (a chord). */
const chordOf = (ns: readonly ExpNote[], n: ExpNote) => ns.filter((m) => m.hand === n.hand && Math.abs(m.beat - n.beat) < 1e-6 && (m.staffVoice ?? 1) === (n.staffVoice ?? 1));

export interface PhraseOpts {
  /** The content salt (a new passage each take, the same after a reload). */
  salt: string;
}

/**
 * Add the level's marks by phrase rules where the passage has none of that kind (an excerpt keeps its own written marks;
 * a kind it lacks is filled in). Beats are the drill's; a bar is `meter` beats.
 */
export function phraseMarks(d: Drill, level: number, o: PhraseOpts): Drill {
  const r = seeded(`marks|${d.itemId}|${o.salt}`);
  const notes = d.notes.map((n) => ({ ...n }));
  const meter = d.meter || 4;
  const phraseLen = meter * PHRASE_BARS;
  const has = (f: (n: ExpNote) => unknown) => notes.some((n) => !!f(n));
  const melodyHand: 'R' | 'L' = notes.some((n) => n.hand === 'R') ? 'R' : 'L';
  const hands = (['R', 'L'] as const).filter((h) => notes.some((n) => n.hand === h));
  const end = Math.max(0, ...notes.map((n) => n.beat + n.dur));

  // 1. dynamics at each phrase start (one level for both hands; a contrast from phrase to phrase)
  const dyns = DYN_OF_LEVEL(level);
  if (dyns.length && !has((n) => n.dynMark)) {
    const nPhr = Math.max(1, Math.ceil(end / phraseLen - 1e-6));
    let prev: Dyn | undefined;
    for (let k = 0; k < nPhr; k++) {
      const choices = dyns.filter((x) => x !== prev);
      const dyn = choices[Math.floor(r() * choices.length)] ?? dyns[0];
      prev = dyn;
      for (const n of notes) if (n.beat >= k * phraseLen - 1e-6 && n.beat < (k + 1) * phraseLen - 1e-6) n.dynMark = dyn;
    }
  }

  // 2. hairpins over a rising / falling line (4+ heads one way inside a phrase, a 3rd or more in all)
  if (markAllowed('cresc', level) && !has((n) => n.hair)) {
    const line = lineOf(notes, melodyHand);
    let i = 0;
    while (i < line.length - 3) {
      const ph = Math.floor(line[i].beat / phraseLen + 1e-6);
      const dir = Math.sign(line[i + 1].pitch - line[i].pitch);
      let j = i + 1;
      while (j + 1 < line.length && Math.sign(line[j + 1].pitch - line[j].pitch) === dir && Math.floor(line[j + 1].beat / phraseLen + 1e-6) === ph) j++;
      // never against the next dynamic (a crescendo into a softer mark, a diminuendo into a louder one)
      const DYN_ORDER = ['pp', 'p', 'mp', 'mf', 'f', 'ff'];
      const here = line[i].dynMark;
      const next = notes.filter((n) => n.beat > line[j].beat + 1e-6 && n.dynMark && n.dynMark !== here).sort((a, b) => a.beat - b.beat)[0]?.dynMark;
      const against = !!here && !!next && Math.sign(DYN_ORDER.indexOf(next) - DYN_ORDER.indexOf(here)) === -dir;
      if (dir !== 0 && !against && j - i >= 3 && Math.abs(line[j].pitch - line[i].pitch) >= 3) {
        for (let k = i; k <= j; k++) for (const c of chordOf(notes, line[k])) c.hair = dir > 0 ? 'cresc' : 'dim';
        i = j + 1;
      } else i++;
    }
  }

  // 3. staccato on repeated short notes (a quarter or shorter, the same pitch again next)
  if (markAllowed('stac', level) && !has((n) => n.stac)) {
    for (const h of hands) {
      const line = lineOf(notes, h);
      for (let k = 0; k + 1 < line.length; k++) {
        const a = line[k];
        const b = line[k + 1];
        if (a.pitch === b.pitch && a.dur <= 1 + 1e-6 && Math.abs(a.beat + a.dur - b.beat) < 1e-6 && chordOf(notes, a).length === 1) {
          a.stac = true;
          if (b.dur <= 1 + 1e-6 && chordOf(notes, b).length === 1) b.stac = true;
        }
      }
    }
  }

  // 4. slurs over stepwise groups (3+ single notes joined by steps, no rest, inside a phrase, not staccato)
  if (markAllowed('slur', level) && !has((n) => n.slur !== undefined)) {
    let id = 1;
    for (const h of hands) {
      const line = lineOf(notes, h).filter((n) => chordOf(notes, n).length === 1);
      let i = 0;
      while (i < line.length) {
        let j = i;
        const ph = Math.floor(line[i].beat / phraseLen + 1e-6);
        while (
          j + 1 < line.length &&
          !line[j].stac &&
          !line[j + 1].stac &&
          Math.abs(line[j + 1].pitch - line[j].pitch) >= 1 &&
          Math.abs(line[j + 1].pitch - line[j].pitch) <= 2 &&
          Math.abs(line[j].beat + line[j].dur - line[j + 1].beat) < 1e-6 &&
          Math.floor(line[j + 1].beat / phraseLen + 1e-6) === ph
        )
          j++;
        if (j - i >= 2) {
          for (let k = i; k <= j; k++) line[k].slur = id;
          id++;
        }
        i = j + 1;
      }
    }
  }

  // 5. clef changes: a hand that stays out of its own clef for a whole bar is written in the other one
  if (markAllowed('clef', level) && !has((n) => n.clef)) {
    const bars = Math.ceil(end / meter - 1e-6);
    for (let b = 0; b < bars; b++) {
      for (const h of hands) {
        const inBar = notes.filter((n) => n.hand === h && n.beat >= b * meter - 1e-6 && n.beat < (b + 1) * meter - 1e-6);
        if (!inBar.length || inBar.length < notes.filter((n) => n.beat >= b * meter - 1e-6 && n.beat < (b + 1) * meter - 1e-6).length / 4) continue;
        if (h === 'L' && inBar.every((n) => n.pitch >= 62)) for (const n of inBar) n.clef = 'treble';
        if (h === 'R' && inBar.every((n) => n.pitch <= 57)) for (const n of inBar) n.clef = 'bass';
      }
    }
  }

  // 6. 8va: the right hand above the second ledger line (C6) for a whole bar
  if (markAllowed('8va', level) && !has((n) => n.ott)) {
    const bars = Math.ceil(end / meter - 1e-6);
    for (let b = 0; b < bars; b++) {
      const inBar = notes.filter((n) => n.hand === 'R' && n.beat >= b * meter - 1e-6 && n.beat < (b + 1) * meter - 1e-6);
      if (inBar.length && inBar.every((n) => n.pitch >= 84)) for (const n of inBar) n.ott = 12;
    }
  }

  const out: Drill = { ...d, notes };
  // 7. the pedal once per harmony (both hands: a new span where the left hand's harmony changes), from L6
  if (markAllowed('ped', level) && !d.pedalMarks?.length && hands.length === 2) {
    const lh = lineOf(notes, 'L');
    const changes: number[] = [];
    let prevSet = '';
    for (const n of lh) {
      const set = [...new Set(chordOf(notes, n).map((m) => m.pitch % 12))].sort((a, b) => a - b).join(',');
      // a harmony changes on a new bass (or a new chord) — never more than twice a bar
      if (set !== prevSet && !changes.some((c) => Math.abs(c - n.beat) < meter / 2 - 1e-6)) changes.push(n.beat);
      prevSet = set;
    }
    if (changes.length) out.pedalMarks = changes.map((c, k) => ({ start: c, end: changes[k + 1] ?? end }));
  }
  return out;
}
