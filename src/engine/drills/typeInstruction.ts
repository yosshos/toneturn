// SPEC-LH-FOUNDATIONS v0.2, the three-area model, M2 and Q8 (owner 2026-12-18; mockup approved 2026-12-19:
// docs/mock-lh-foundations-pending.html): a from-symbols step (Comping, Solo) names the voicing type it asks for, and the
// instruction fades with the level — Levels 1–4 the exact type per chord (an A / B chip over each symbol), Levels 5–6
// the type family only ("rootless", A and B both count), Level 7 and up any voicing that fits the chord. One ladder for
// every from-symbols step. A step's demand moves with the mode, never a pass rule.
//
// The mode of each item is read once, in generate() (withInstruction), from one generated table keyed by the spec's core
// (instruction.gen.ts, kept current by tests/lhFoundations.test.ts like needs.gen.ts): the take's grading (goal.chordSets),
// the chart's chips, the Voicing line and the fade card all read the drill's own `instruction`, never a check of their own.

import { SUB_AREAS, STEP_SUB } from '../subAreas';
import { allowedPcs, classifyVoicing, guideInts, mod12, vchord, type VChord, type VType } from '../voicing';
import { harmonyAt } from './chordSymbols';
import { chordOfSym } from './chartCells';
import { specOnNeck } from '../registry/owner';
import { pcsOfPitches } from '../chordPcs';
import type { Drill } from './types';

type T2 = { en: string; he: string };
export type InstructionMode = 'exact' | 'family' | 'free';

/** Q8's one ladder (owner 2026-12-19, the approved mockup): exact up to `exactTo`, the family up to `familyTo`, free above. */
export const INSTRUCTION_FADE: Readonly<{ exactTo: number; familyTo: number }> = { exactTo: 4, familyTo: 6 };

/** The sub-areas whose chart steps are played from chord symbols (LH-FOUNDATIONS §6.1). */
export const SYMBOL_SUBS: ReadonlySet<string> = new Set(['lhharmony', 'comping', 'chordmelody']);

/** The instruction mode of a step at its level (null: not a Comping or Solo step, Reharm, or untiered). */
export function modeAtTier(stepId: string, tier: number | null): InstructionMode | null {
  const sub = STEP_SUB[stepId];
  const area = SUB_AREAS.find((s) => s.id === sub)?.area;
  if ((area !== 'comping' && area !== 'solo') || sub === 'reharm' || tier === null) return null;
  return tier <= INSTRUCTION_FADE.exactTo ? 'exact' : tier <= INSTRUCTION_FADE.familyTo ? 'family' : 'free';
}

/**
 * A piano item played from chord symbols, given its step: a chart, homed in a Solo or Comping sub-area, every onset a
 * voicing (two notes or more: no written melody, no bass line, no improvised hand), and not a part item (LH-FOUNDATIONS
 * S1–S7, S11 are written parts). symbolsView.isFromSymbols reads this with the drill's step.
 */
export function fromSymbolsAt(d: Drill, step: string | undefined): boolean {
  if (specOnNeck(d.spec) || !d.chart?.length || d.spec.part || d.freeAbove !== undefined || d.goal.improv || d.goal.free || d.goal.vl) return false;
  if (!step || !SYMBOL_SUBS.has(STEP_SUB[step] ?? '')) return false;
  const at = new Map<number, number>();
  for (const n of d.notes) at.set(Math.round(n.beat * 1e3), (at.get(Math.round(n.beat * 1e3)) ?? 0) + 1);
  return at.size > 0 && [...at.values()].every((k) => k >= 2);
}

// ───────────────────────────── the voicing type ─────────────────────────────

/** The voicing class an item plays (the A / B forms merged), from the engine's classifier. */
export type VClass = 'shell' | 'rootless' | 'two-hand' | 'drop2' | 'six-nine' | 'tenth' | 'filled-octave' | 'locked';
const CLASS: Partial<Record<VType, VClass>> = {
  'shell-137': 'shell', 'shell-173': 'shell', 'shell-13': 'shell', 'shell-17': 'shell', 'rootless-A': 'rootless', 'rootless-B': 'rootless',
  'two-hand-A': 'two-hand', 'two-hand-B': 'two-hand', drop2: 'drop2', quartal: 'six-nine', 'six-nine': 'six-nine', tenth: 'tenth',
  'filled-octave': 'filled-octave', locked: 'locked',
};

/** The chart's chords with their beats (a bar's chords split it evenly, as the chart draws them). */
export function chartSpans(d: Drill): { bar: number; k: number; sym: string; start: number; end: number; chord: VChord | null }[] {
  const m = d.meter || 4;
  const out: { bar: number; k: number; sym: string; start: number; end: number; chord: VChord | null }[] = [];
  (d.chart ?? []).forEach((bar, i) => {
    const toks = (bar ?? '').split(/\s+/).filter(Boolean);
    toks.forEach((sym, k) => out.push({ bar: i, k, sym, start: i * m + (k * m) / toks.length, end: i * m + ((k + 1) * m) / toks.length, chord: sym === '%' ? null : chordOfSym(sym) }));
  });
  return out;
}

/** The voicing class of an item's model: the most common class of its chords. */
export function voicingClassOf(d: Drill): VClass | undefined {
  const count = new Map<VClass, number>();
  for (const s of chartSpans(d)) {
    if (!s.chord) continue;
    const ps = d.notes.filter((n) => n.beat >= s.start - 1e-6 && n.beat < s.end - 1e-6);
    const first = ps.length ? ps.filter((n) => Math.abs(n.beat - ps[0].beat) < 1e-6).map((n) => n.pitch) : [];
    const c = first.length >= 2 ? CLASS[classifyVoicing(first, s.chord).type] : undefined;
    if (c) count.set(c, (count.get(c) ?? 0) + 1);
  }
  return [...count].sort((a, b) => b[1] - a[1])[0]?.[0];
}

export type ChordForm = { beat: number; form: 'A' | 'B'; type: 'rootless' | 'two-hand' };
/**
 * The form of each chord group (M2's per-chord A / B), read from the notes against the chord symbol: rootless A / B
 * from the LH, two-hand A / B from both hands. Only groups that read as one of them; empty when none does.
 */
export function chordFormsOf(d: Drill): ChordForm[] {
  const at = new Map<number, number[]>();
  for (const n of d.notes) at.set(n.beat, [...(at.get(n.beat) ?? []), n.pitch]);
  const lh = new Map<number, number[]>();
  for (const n of d.notes) if (n.hand === 'L') lh.set(n.beat, [...(lh.get(n.beat) ?? []), n.pitch]);
  const out: ChordForm[] = [];
  for (const [beat, all] of [...at].sort((a, b) => a[0] - b[0])) {
    const c = harmonyAt(d.chords, beat);
    if (!c || all.length < 3) continue;
    const ch = vchord(c.root, c.iv);
    const two = classifyVoicing(all, ch).type;
    if (two === 'two-hand-A' || two === 'two-hand-B') {
      out.push({ beat, form: two === 'two-hand-A' ? 'A' : 'B', type: 'two-hand' });
      continue;
    }
    const l = lh.get(beat);
    const one = l && l.length >= 3 ? classifyVoicing(l, ch).type : null;
    if (one === 'rootless-A' || one === 'rootless-B') out.push({ beat, form: one === 'rootless-A' ? 'A' : 'B', type: 'rootless' });
  }
  return out;
}

// ───────────────────────────── the drill's instruction and its demand ─────────────────────────────

export interface DrillInstruction {
  mode: InstructionMode;
  /** The voicing class the item names. */
  type: VClass;
  /** Exact mode only: the form tagged over each chord (A / B), by onset beat. */
  forms?: ChordForm[];
}

type ChordSet = NonNullable<Drill['goal']['chordSets']>[number];

/**
 * The item with its instruction and the demand that goes with it (generate(), once, after the colour limit):
 *   • exact: the written demand stays; the forms are tagged, and where the chords are graded as sets (any position) a
 *     rootless chord's tagged form is checked by its bottom note (A the 3rd, B the 7th: `bottom`);
 *   • family: every chord graded as its written set, any position and any inversion (rootless A and B hold the same
 *     notes, so both count);
 *   • free: every chord graded as any voicing that fits the symbol (its 3rd and 7th sound, nothing outside the chord or
 *     its tensions: the voicing engine's allowedPcs); a written melody stays required.
 * An item with no named voicing class, or a chord group with no chord symbol, keeps its written demand and has no
 * instruction (the Voicing line names only what the take grades).
 */
export function withInstruction(d: Drill, mode: InstructionMode | undefined): Drill {
  // (free comping by rule, goal.freeComp, is graded as any voicing by its own check: no instruction here)
  if (!mode || !d.chords?.length || d.goal.freeComp) return d;
  const type = voicingClassOf(d);
  if (!type) return d;
  const forms = mode === 'exact' ? chordFormsOf(d) : [];
  const instruction: DrillInstruction = { mode, type, ...(forms.length ? { forms } : {}) };
  const sets0 = d.goal.chordSets;
  if (mode === 'exact') {
    if (!forms.length || type !== 'rootless' || !sets0?.length) return { ...d, instruction };
    // the tagged form by its bottom note, on the sets graded in any position
    const formAt = new Map(forms.map((f) => [Math.round(f.beat * 1e3), f.form] as const));
    const sets = sets0.map((s): ChordSet => {
      const ns = d.notes.filter((n) => n.chordId === s.chordId);
      const f = ns.length ? formAt.get(Math.round(ns[0].beat * 1e3)) : undefined;
      const h = ns.length ? harmonyAt(d.chords, ns[0].beat) : undefined;
      if (!f || !h) return s;
      const g = guideInts(vchord(h.root, h.iv));
      const bottom = f === 'A' ? g[0] : g[1];
      return bottom === undefined ? s : { ...s, bottom: mod12(h.root + bottom) };
    });
    return { ...d, instruction, goal: { ...d.goal, chordSets: sets } };
  }
  // family / free: each voicing graded as a chord set (a group the classifier does not read as a voicing — a bass
  // note, an octave — keeps its written demand)
  const byOnset = new Map<number, number[]>();
  d.notes.forEach((n, i) => byOnset.set(Math.round(n.beat * 1e3), [...(byOnset.get(Math.round(n.beat * 1e3)) ?? []), i]));
  let nextId = Math.max(0, ...d.notes.map((n) => n.chordId ?? 0), ...(sets0 ?? []).map((s) => s.chordId)) + 1;
  const notes = d.notes.map((n) => ({ ...n }));
  const freeSet = (s: ChordSet, written: number[]): ChordSet => {
    const vc = vchord(s.chord!.root, s.chord!.iv);
    const guide = pcsOfPitches(guideInts(vc).map((x) => vc.root + x));
    // The item's own written notes are always a valid answer (a stride group's 6th, a tenth's root and 3rd): free asks the 3rd and
    // 7th only where the item's own voicing sounds them (a tenth carries no 7th; asking it would make the model itself fail).
    return { ...s, required: guide.filter((p) => written.includes(p)), allowed: pcsOfPitches([...allowedPcs(vc), ...written]) };
  };
  const out = new Map((sets0 ?? []).map((s) => [s.chordId, s] as const));
  const rewritten = new Set<number>();
  for (const idx of byOnset.values()) {
    const beat = notes[idx[0]].beat;
    const h = harmonyAt(d.chords, beat);
    if (!h) continue;
    const written = pcsOfPitches(idx.map((i) => notes[i].pitch));
    // a group already graded as a set keeps it (its melody, its chord); free widens it once
    const had = idx.map((i) => notes[i].chordId).find((c) => c !== undefined && out.has(c));
    if (had !== undefined) {
      if (mode === 'free' && !rewritten.has(had)) {
        const s = out.get(had)!;
        out.set(had, freeSet({ ...s, chord: s.chord ?? { root: h.root, iv: [...h.iv] } }, pcsOfPitches(notes.filter((n) => n.chordId === had).map((n) => n.pitch))));
        rewritten.add(had);
      }
      continue;
    }
    if (!CLASS[classifyVoicing(idx.map((i) => notes[i].pitch), vchord(h.root, h.iv)).type]) continue;
    const id = nextId++;
    for (const i of idx) notes[i].chordId = id;
    const s: ChordSet = { chordId: id, required: written, allowed: written, chord: { root: h.root, iv: [...h.iv] } };
    out.set(id, mode === 'free' ? freeSet(s, written) : s);
  }
  return { ...d, notes, instruction, goal: { ...d.goal, chordSets: [...out.values()] } };
}

/** The instruction words: the type (exact, with "A or B per chord" when the chords carry their form), its family, or free. */
const TYPE_NAME: Record<VClass, T2> = {
  shell: { en: 'shells', he: 'שלדים' },
  rootless: { en: 'rootless', he: 'בלי שורש' },
  'two-hand': { en: 'two-hand voicings', he: 'פריסות לשתי ידיים' },
  drop2: { en: 'drop 2', he: 'דרופ ⁨2⁩' },
  'six-nine': { en: '6/9 and 4ths', he: '⁨6/9⁩ וקוורטות' },
  tenth: { en: 'tenths', he: 'דצימות' },
  'filled-octave': { en: 'filled octaves', he: 'אוקטבות ממולאות' },
  locked: { en: 'locked hands', he: 'ידיים נעולות' },
};
/** "A/B" as one term in one isolate (owner build note 2026-12-19: it reads A/B in Hebrew). */
export const AB_TERM = '⁨A/B⁩';
export function instructionText(ins: DrillInstruction): T2 {
  if (ins.mode === 'free') return { en: 'any voicing', he: 'כל פריסה' };
  const t = TYPE_NAME[ins.type];
  if (ins.mode === 'exact' && ins.forms?.length) return { en: `${t.en}, A or B per chord`, he: `${t.he}, ${AB_TERM} לכל אקורד` };
  return t;
}
/** The legend's words for a form chip. */
export function formLegend(type: 'rootless' | 'two-hand', form: 'A' | 'B'): T2 {
  if (type === 'rootless') return form === 'A' ? { en: 'Rootless A: the 3rd at the bottom', he: 'בלי שורש ⁨A⁩: הטרצה למטה' } : { en: 'Rootless B: the 7th at the bottom', he: 'בלי שורש ⁨B⁩: הספטימה למטה' };
  return form === 'A' ? { en: 'Two-hand A: the 3rd at the bottom of the left hand', he: 'שתי ידיים ⁨A⁩: הטרצה בתחתית יד שמאל' } : { en: 'Two-hand B: the 7th at the bottom of the left hand', he: 'שתי ידיים ⁨B⁩: הספטימה בתחתית יד שמאל' };
}
