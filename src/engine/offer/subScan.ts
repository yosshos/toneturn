// The catalogue scan for substitution material (subMaterial.ts): every offerable item of the piano, guitar and bass
// catalogues (each drill spec, each improvisation level, each library lick) read from its content — the drill's chart,
// else the chords its notes voice with a root in the bass; a level's chord text; a lick's chord list. Tests and the
// data generator only (tests/offerSubSpecs.test.ts): the app reads the generated subSpecs.ts, never this module (it
// imports the whole catalogue).

import { families } from '../drills/plan';
import { generate, H16_ROOTS, type LevelDef } from '../drills/generate';
import { levelKeys } from '../drills/plan';
import { lickGroup, lickSpecDrill } from '../drills/lickRungs';
import { IMPROV_LEVELS } from '../charts';
import { LICKS } from '../licks';
import type { Drill, DrillSpec } from '../drills/types';
import { EXPRESSIONS, isLadderStepKind, PART_D_KINDS, partDEvents, sfEvents } from '../drills/harmLadder';
import { chordsOfChart, chordsOfLick, chordsOfNotes, chordsOfText, overBassFindings, subFindings, type SubRule, type SubVerdict } from './subMaterial';
import { idsIn } from '../registry/owner';
import type { IdsIn } from '../registry';

export type SubInst = IdsIn<'inLadderInst'>;
export interface SubSpecHit {
  inst: SubInst;
  fam: string;
  level: string;
  kind: string;
  /** The spec's option (absent: the spec has none; the gate reads it as 0). */
  option?: number;
  row: 'major' | 'minor';
  rules: SubRule[];
  via: 'chart' | 'notes' | 'table' | 'hand';
}
export interface SubNodeHit {
  /** `improv:<id>` or `lick:<id>`. */
  node: string;
  row: 'major' | 'minor';
  rules: SubRule[];
}

/** One drill of a spec, in the level's first key (the content is the same progression in every key). */
export function firstDrill(level: LevelDef, k: number): Drill | null {
  const { stdKey, ...sp } = level.specs[k] as LevelDef['specs'][number] & { stdKey?: number };
  const key0 = levelKeys(level, 'fifths-up')[0] ?? 0;
  const spec = { ...sp, key: stdKey === undefined ? key0 : (((key0 - stdKey) % 12) + 12) % 12 } as DrillSpec;
  try {
    return spec.family === 'licks' ? lickSpecDrill(spec) : generate(spec);
  } catch {
    return null;
  }
}

/** Barry Harris's expressions of the V (harmLadder.ts EXPRESSIONS): the dominant each one voices over the V's root, in
 *  semitones above it (a minor 6th is the rootless 9th chord a 5th below its root). */
const exprDom = (i: number): number => {
  const e = EXPRESSIONS[i];
  return e ? (e.m6 ? e.r + 5 : e.r) % 12 : 0;
};
/** The expressions a `sf-line` option plays over V → I (harmLadder.ts sfEvents: 0–7 one each, 8 the mix, 9 the important minor). */
const SF_LINE_EXPR = (o: number): number[] => (o <= 7 ? [o] : o === 8 ? [4, 2, 6, 1, 0, 5, 3] : [4]);
/** The chord kinds sfEvents builds (sf-line is a line: read by its expression above; sf-borrow walks a scale of chords). */
const SF_EVENT_KINDS = ['sf-voice', 'sf-comp', 'sf-minor'];

/**
 * A drill's verdict: its chart when it has one; else its notes (the chords voiced with a root in the bass, with a tonic
 * only when the drill names one or ends on a major / minor chord on its own key, and the upper structures over a
 * dominant bass); a Harris expression line (single notes over V → I) by the expression table it is built from.
 */
export function drillVerdict(d: Drill): SubVerdict & { via: 'chart' | 'notes' | 'table' } {
  const tonic = d.tonic ? { pc: ((d.tonic.key % 12) + 12) % 12, minor: !!d.tonic.minor } : undefined;
  if (d.chart?.length) return { ...subFindings(chordsOfChart(d.chart), tonic ? { tonic } : {}), via: 'chart' };
  if (d.spec.kind === 'h16-chains') {
    // Barry Harris H16 (generate.ts H16_ROOTS): dominants on these roots above the key, as lines, then the key's 6th chord
    const o = Math.min(H16_ROOTS.length - 1, Math.max(0, d.spec.option ?? 0));
    const k = ((d.spec.key % 12) + 12) % 12;
    const seq = [...H16_ROOTS[o].map((r) => ({ pc: (k + r) % 12, q: 'dom' as const })), { pc: k, q: 'maj' as const }];
    return { ...subFindings(seq, { tonic: { pc: k, minor: false } }), via: 'table' };
  }
  // the diatonic harmony ladder (one scale's own chords, harmLadder.ts isLadderStepKind): no substitution by construction
  if (isLadderStepKind(d.spec.kind)) return { findings: [], tonic: null, row: 'major', via: 'notes' };
  // a phrase of a score in a balance step (Chopin Op. 28 No. 20, content/touchExcerpts.ts): written notes played for their
  // touch, like any piece; its chromatic chords wait on no jazz progression
  if (d.spec.kind === 'balance-piece') return { findings: [], tonic: null, row: 'major', via: 'notes' };
  if (d.spec.kind === 'sf-line') {
    const rules = new Set<SubRule>();
    for (const i of SF_LINE_EXPR(d.spec.option ?? 0)) {
      if (exprDom(i) === 6) rules.add('tritone-over-bass');
      if (exprDom(i) === 3) rules.add('backdoor-over-bass');
    }
    return { findings: [...rules].map((rule) => ({ rule, at: 0 })), tonic: null, row: 'major', via: 'table' };
  }
  // Barry Harris's chord drills (harmLadder.ts sfEvents / partDEvents): the generator's own events with their bass (the
  // guitar plays only the upper voices of the same events; the bass is the bass player's)
  const ev = SF_EVENT_KINDS.includes(d.spec.kind) ? sfEvents(d.spec.key, d.spec.kind, d.spec.option ?? 0).evs : PART_D_KINDS.includes(d.spec.kind) ? partDEvents(d.spec.key, d.spec.kind, d.spec.option ?? 0).evs : null;
  const notes = ev ? ev.flatMap((e) => [...(e.bass !== undefined ? [{ pitch: e.bass, beat: e.beat }] : []), ...e.ps.map((p) => ({ pitch: p, beat: e.beat }))]) : d.notes;
  const seq = chordsOfNotes(notes);
  const cs = seq.filter((c): c is NonNullable<typeof c> => !!c);
  const last = cs[cs.length - 1];
  const own = ((d.spec.key % 12) + 12) % 12;
  const t = tonic ?? (last && last.pc === own && (last.q === 'maj' || last.q === 'maj7' || last.q === 'min') ? { pc: own, minor: last.q === 'min' } : null);
  const v = subFindings(seq, { tonic: t });
  const over = overBassFindings(notes).map((rule) => ({ rule, at: 0 }));
  return { ...v, findings: [...v.findings, ...over], via: ev ? 'table' : 'notes' };
}

const rulesOf = (v: SubVerdict): SubRule[] => [...new Set(v.findings.map((f) => f.rule))].sort();

/**
 * The specs whose material the scan cannot read from the content, each checked by hand against its generator: a line
 * over chords it never sounds, or a rootless voicing whose notes are pitch-identical to the altered V (the tritone
 * substitute and its V share every rootless note). Kept as short as the content allows (tests/offerSubSpecs: each one
 * exists, and the scan does not already flag it).
 */
export const BY_HAND: readonly { inst: SubInst; level: string; kind: string; option?: number; row: 'major' | 'minor'; rules: SubRule[]; why: string }[] = [
  // generate.ts genVoicings 'tritone-sub': Dm9 (F A C E) → D♭13 rootless (F B♭ C♭ E♭) → Cmaj9 (E G B D)
  { inst: 'piano', level: 'voicings-10', kind: 'tritone-sub', row: 'major', rules: ['tritone-resolution'], why: 'ii–♭II7–I, rootless: D♭13 = G7♯9♭13 by its notes' },
  // generate.ts 'h8-brothers': lines over the dominants on 0, 3, 6, 9 above the key, filed under the key a 5th below
  // (C7 E♭7 G♭7 A7 → F): ♭VII7 and ♭II7 of the tonic
  { inst: 'piano', level: 'harris-8', kind: 'h8-brothers', row: 'major', rules: ['chromatic-dominant'], why: 'a line over the four brothers into F: E♭7 (♭VII7), G♭7 (♭II7)' },
  // harmLadder.ts sfBorrowRoot option 1: the walk of the 7th-diminished scale of chords on V + 6 (D♭7 for G7 → C)
  { inst: 'piano', level: 'k-sharm-31', kind: 'sf-borrow', option: 1, row: 'major', rules: ['tritone-over-bass'], why: 'borrowing inside the tritone brother’s scale (D♭7 for G7)' },
  { inst: 'guitar', level: 'g-harris-13', kind: 'sf-borrow', option: 1, row: 'major', rules: ['tritone-over-bass'], why: 'borrowing inside the tritone brother’s scale (D♭7 for G7)' },
];

/** Every drill spec of the three catalogues whose content holds substitution material. */
export function scanSpecs(insts: readonly SubInst[] = idsIn('inLadderInst')): SubSpecHit[] {
  const out: SubSpecHit[] = [];
  for (const inst of insts)
    for (const f of families(inst))
      for (const l of f.levels)
        l.specs.forEach((sp, k) => {
          const o = (sp as { option?: number }).option;
          const kind = String((sp as { kind?: string }).kind ?? '');
          const d = firstDrill(l, k);
          const v = d ? drillVerdict(d) : null;
          if (v?.findings.length) {
            out.push({ inst, fam: f.id, level: l.id, kind, ...(o !== undefined ? { option: o } : {}), row: v.row, rules: rulesOf(v), via: v.via });
            return;
          }
          const h = BY_HAND.find((x) => x.inst === inst && x.level === l.id && x.kind === kind && x.option === o);
          if (h) out.push({ inst, fam: f.id, level: l.id, kind, ...(o !== undefined ? { option: o } : {}), row: h.row, rules: [...h.rules], via: 'hand' });
        });
  return out;
}

/** Every improvisation level and library lick whose chords hold substitution material. */
export function scanNodes(): SubNodeHit[] {
  const out: SubNodeHit[] = [];
  for (const l of IMPROV_LEVELS) {
    const v = subFindings(chordsOfText(l.text));
    if (v.findings.length) out.push({ node: `improv:${l.id}`, row: v.row, rules: rulesOf(v) });
  }
  for (const l of LICKS) {
    if (l.own) continue;
    const v = subFindings(chordsOfLick(l.chords), { tonic: { pc: 0, minor: lickGroup(l) === 'minor' } });
    if (v.findings.length) out.push({ node: `lick:${l.id}`, row: v.row, rules: rulesOf(v) });
  }
  return out;
}
