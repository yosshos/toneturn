// SPEC-LH-COMP-AXIS v0.2 §2, §3.1, §5 (owner 2026-12-21): the comping hand under an improvisation has a ladder of its own.
// The rung a stage take serves is chosen by the learner's own level in the comping hand's sub-areas (on the piano: Solo
// piano · LH harmony and Bass), never by the right hand's stage; the stage keeps priority only where its form fixes the
// left hand (stageGen stageLhPlan, §3.2). One pure engine: `lhRungFor` picks the rung, the shared hit planner (stageGen
// lhHits) places its hits, the instrument's profile voices them. The shared part below holds no instrument literal: every
// rung, level, sub-area, teaching step, voicing and split comes from an `LhCompProfile` (PIANO_LH at the end of the file;
// another instrument plugs in its own, tests/lhCompSeam.test.ts).
//
// Q1 (owner 2026-12-21): no level yet in a rung's sub-area → the stage's play level stands in, capped by what is learned
// (known.ts); nothing learned → the first rung (the piano's root only). Q5: no picker; the brief names the rung and why.
// The frontier (challenge rises without rank): the next rung up when its teaching step is known, never on a round, a
// level-test take or a microphone take; only the voicing rises. The session step-down (§3.1 step 5, red team H12): after
// LH_STEP_DOWN_AFTER takes in a row of one item with the comping part not clean, one rung lower for the rest of the session.

import type { TakePart } from '../subAreas';
import { voiceAll } from '../voicing/build';
import { tonesOf } from '../ruleCards';

type T2 = { en: string; he: string };
const mod12 = (n: number): number => ((Math.round(n) % 12) + 12) % 12;

// ───────────────────────────── rhythm rungs (shared) ─────────────────────────────

/** The rhythm rungs (§2.2): one hit a chord, half notes, Charleston, Charleston + the anticipation, a pattern a chorus. */
export type LhRhythmRung = 'R0' | 'R1' | 'R2' | 'R3' | 'R4';
export const RHYTHM_RUNGS: readonly LhRhythmRung[] = ['R0', 'R1', 'R2', 'R3', 'R4'];
/** The hit pattern each rhythm rung plays (the shared hit planner's names, stageGen lhHits). */
export type LhPattern = 'whole' | 'half' | 'charleston' | 'charleston-push' | 'pool';
export const RHYTHM_PATTERN: Readonly<Record<LhRhythmRung, LhPattern>> = { R0: 'whole', R1: 'half', R2: 'charleston', R3: 'charleston-push', R4: 'pool' };
/** The rhythm rungs' names (the brief's comping line). */
export const RHYTHM_NAME: Readonly<Record<LhRhythmRung, T2>> = {
  R0: { en: 'one hit a chord', he: 'מכה אחת לאקורד' },
  R1: { en: 'half notes', he: 'חצאים' },
  R2: { en: 'Charleston', he: 'צ׳רלסטון' },
  R3: { en: 'Charleston + anticipation', he: 'צ׳רלסטון ומקדימה' },
  R4: { en: 'a new pattern each chorus', he: 'מקצב חדש בכל סבב' },
};
/** The lower of two rhythm rungs (a ballad's row is "at most", §3.2). */
export const minRhythm = (a: LhRhythmRung, b: LhRhythmRung): LhRhythmRung => (RHYTHM_RUNGS.indexOf(a) <= RHYTHM_RUNGS.indexOf(b) ? a : b);

// ───────────────────────────── the profile (the instrument seam, §5) ─────────────────────────────

/** How a rung is played: written voicings (graded by chord sets), the learner's own line (in 2 or in 4: lhAccomp), or a
 *  different open written rung each chorus. */
export type LhRungKind = 'written' | 'line' | 'line4' | 'mixed';
export interface LhRungDef {
  id: string;
  /** The rung's level (its credit tier, §3.1 step 7). */
  level: number;
  /** The sub-area whose level reads this rung (and the one its part credits, red team H5). */
  sub: string;
  /** The take part it plays (lhParts groupPart); null for a mixed rung (per chorus). */
  part: TakePart | null;
  /** Its teaching steps (rule W): any one known opens it; none = open from its level. */
  teaches: readonly string[];
  kind: LhRungKind;
  name: T2;
  /** The step's short name where room is one line (the take header, the result heading, the steps sheet); absent: `name`. */
  short?: T2;
}
/** One chord of the take (beats; root pitch class and intervals; the lead sheet's symbol). */
export interface LhSpan {
  at: number;
  beats: number;
  root: number;
  iv: number[];
  sym?: string;
}
/** One hit of the comping hand: its beat and length, the chord it voices (`k`, an anticipation voices the next early). */
export interface LhHitRef {
  at: number;
  beats: number;
  k: number;
  push: boolean;
}
export interface LhVoiceCtx {
  spans: readonly LhSpan[];
  hits: readonly LhHitRef[];
  meter: number;
  /** The take's key's scale (pitch classes): an approach note in the key first. */
  keyPcs: readonly number[];
}
/** One voiced hit: its pitches, and where the chord set asks more or less than the written pitch classes. */
export interface LhVoiced {
  ps: number[];
  /** The pitch classes required (absent: every written one). */
  required?: number[];
  /** Pitch classes allowed beyond the chord's own tones (a 9th a small hand may add). */
  extra?: number[];
  /** The pitch class the voicing's top note must be (the 3rd on top). */
  top?: number;
}
export interface LhCompProfile {
  inst: string;
  /** Who comps under whom (the guitar: chords under its own line). */
  compRole: 'lh-under-rh' | 'whole-under-line';
  /** The rungs, in rising order (one ladder: §2.1). */
  rungs: readonly LhRungDef[];
  /** The rhythm rung by level (0–8) of `rhythmSub` (§2.2). */
  rhythms: readonly LhRhythmRung[];
  rhythmSub: string;
  /** The highest rung a free-window form serves (exact pitches there, red team H11). */
  freeCap: string;
  /** A mixed rung draws the open written rungs from this level up. */
  mixFrom: number;
  /** The stage-form voicings (§3.2: a modal stage's, the quick studies' written line), each with its name and tier rung
   *  (null: the stage's own level). */
  forms: Readonly<Record<string, { name: T2; tierOf: string | null; /** The take part it plays (its credit, §4). */ part?: TakePart; /** A written line with rhythms of its own: no rhythm is named beside it. */ ownRhythm?: true }>>;
  /** The sub-areas' names (the Why line). */
  subName: Readonly<Record<string, T2>>;
  /** The area whose level chooses the rung (the Why line: "your Solo piano level"). */
  areaName: T2;
  /** The pitches of every hit of the take for one rung or form voicing (planned at once: voice leading). */
  voice: (id: string, ctx: LhVoiceCtx) => LhVoiced[];
  /** Where the comping role ends (the improvised line is at or above it); undefined: no split. */
  split: (kind: LhRungKind, pitches: readonly number[]) => number | undefined;
}

// ───────────────────────────── the rung of a take ─────────────────────────────

/** The comping hand of one take, carried in its spec (DrillSpec.lhComp; never in the item id, red team H9). */
export interface LhComp {
  /** The voicing rung's id. */
  v: string;
  /** The rhythm rung, and the level its row was read at (a ballad's row is read at the same level). */
  r: LhRhythmRung;
  lv: number;
  /** A mixed rung: the open written rungs it rotates, one a chorus. */
  mix?: string[];
  /** The next rung up, served before the level ("new for your left hand"). */
  frontier?: true;
  /** The session step-down served one rung lower. */
  down?: true;
  /** A microphone take (red team H13): the rung by level, the comping hand not measured (no part, no credit). */
  mic?: true;
  /** The level that chose the voicing rung (its sub-area and level); absent: the stage's level stood in (Q1). */
  by?: { sub: string; level: number };
}
/** What `lhRungFor` reads of the learner (the instrument's levels and the learned engine, known.ts). */
export interface LhLearner {
  level: (sub: string) => number | null;
  known: (stepId: string) => boolean;
}
/** A learner with no level and nothing learned (Q1's day one; the default of a spec without `lhComp`). */
export const NO_LH_LEARNER: LhLearner = { level: () => null, known: () => false };
export interface LhTakeCtx {
  kind: 'take' | 'round' | 'test';
  /** The take lives in Solo piano (its own comping row in Drills): the left hand has its role. Absent: Improvisation, the
   *  right hand's line over the band (owner 2026-12-22), and no comping hand is served. */
  solo?: boolean;
  mic?: boolean;
  /** The session step-down is in force for this item (lhStepDown). */
  stepDown?: boolean;
}
const clampLevel = (n: number): number => Math.max(0, Math.min(8, Math.round(n)));

/** §3.1: the rung one take serves. Pure. */
export function lhRungFor(stage: { level: number }, take: LhTakeCtx, learner: LhLearner, profile: LhCompProfile): LhComp & { tier: number; frontier: boolean } {
  const R = profile.rungs;
  const lv = (sub: string): number => clampLevel(learner.level(sub) ?? stage.level);
  const knowsOwn = (r: LhRungDef): boolean => r.teaches.length === 0 || r.teaches.some((id) => learner.known(id));
  const knows = (r: LhRungDef): boolean => (r.kind === 'mixed' ? R.every((x) => x === r || knowsOwn(x)) : knowsOwn(r));
  const open = (i: number): boolean => R[i].level <= lv(R[i].sub) && knows(R[i]);
  let at = 0;
  R.forEach((_, i) => {
    if (open(i)) at = i;
  });
  let i = at;
  let frontier = false;
  if (take.kind === 'take' && !take.mic && at + 1 < R.length && knows(R[at + 1])) {
    i = at + 1;
    frontier = true;
  }
  let down = false;
  if (take.stepDown) {
    if (frontier) {
      i = at;
      frontier = false;
      down = true;
    } else if (at > 0) {
      let j = at - 1;
      while (j > 0 && !open(j)) j--;
      i = j;
      down = true;
    }
  }
  const rung = R[i];
  const rl = lv(profile.rhythmSub);
  const r = profile.rhythms[rl] ?? profile.rhythms[profile.rhythms.length - 1];
  const mixed = rung.kind === 'mixed' ? R.filter((x, k) => x.kind === 'written' && x.level >= profile.mixFrom && open(k)).map((x) => x.id) : [];
  const own = learner.level(rung.sub);
  return {
    v: rung.id,
    r,
    lv: rl,
    tier: rung.level,
    frontier,
    ...(rung.kind === 'mixed' ? { mix: mixed.length ? mixed : [R[0].id] } : {}),
    ...(frontier ? { frontier: true as const } : {}),
    ...(down ? { down: true as const } : {}),
    ...(take.mic ? { mic: true as const } : {}),
    ...(own !== null ? { by: { sub: rung.sub, level: clampLevel(own) } } : {}),
  } as LhComp & { tier: number; frontier: boolean };
}

/** The rung of a spec that carries none (old saved takes, specs built by tests): the stage's level under Q1 with nothing
 *  learned — the first rung, on the stage level's rhythm row (§3.1 "If the field is absent"). */
export const defaultLhComp = (playLevel: number, profile: LhCompProfile): LhComp => {
  const { tier: _t, frontier: _f, ...c } = lhRungFor({ level: playLevel }, { kind: 'test' }, NO_LH_LEARNER, profile);
  void _t;
  void _f;
  return c;
};

/** The session step-down's count (§3.1 step 5, a guess calibrated in shadow, item 17). */
export const LH_STEP_DOWN_AFTER = 2;
/** Is the step-down in force: this session's takes of the item (oldest first; true = the comping part clean, null = not
 *  measured) hold LH_STEP_DOWN_AFTER not-clean parts in a row. Nothing is stored: the session's own take list. */
export function lhStepDown(parts: readonly (boolean | null)[]): boolean {
  let run = 0;
  for (const p of parts) {
    if (p === null) continue;
    run = p ? 0 : run + 1;
    if (run >= LH_STEP_DOWN_AFTER) return true;
  }
  return false;
}

/** A rung of a profile by id (null: not one of its rungs). */
export const rungOf = (profile: LhCompProfile, id: string): LhRungDef | null => profile.rungs.find((r) => r.id === id) ?? null;
/** The rung at most `cap` (a free-window form, §3.2): written rungs above it, and every line or mixed rung, serve `cap`. */
export function capRung(profile: LhCompProfile, id: string, cap: string): string {
  const i = profile.rungs.findIndex((r) => r.id === id);
  const c = profile.rungs.findIndex((r) => r.id === cap);
  if (i < 0 || c < 0) return id;
  return i > c || profile.rungs[i].kind !== 'written' ? cap : id;
}

// ───────────────────────────── the credit of a rung (§4, B2) ─────────────────────────────

/**
 * SPEC-LH-COMP-AXIS §4 (red team H1, H3, H15): what a stage take's comping hand credits when it was a rung or a stage-form
 * voicing — the one take part it plays (a part the rung does not play credits nothing: the part must match the rung) and
 * the tier of its record (the voicing rung's level; a form's `tierOf` rung's level; a form with none: `fallback`, the
 * stage's own tier). Null: not a rung or form of this profile (no rung credit). A mixed rung plays its sub-area's part
 * (the open written rungs it rotates are all of that part). Pure.
 */
export function lhRungCredit(profile: LhCompProfile, id: string, fallback: number): { part: TakePart; tier: number } | null {
  const r = rungOf(profile, id);
  if (r) {
    const part = r.part ?? profile.rungs.find((x) => x.sub === r.sub && x.part !== null)?.part ?? null;
    return part ? { part, tier: r.level } : null;
  }
  const f = profile.forms[id];
  if (!f?.part) return null;
  const t = f.tierOf ? rungOf(profile, f.tierOf)?.level : undefined;
  return { part: f.part, tier: t ?? fallback };
}

/** §6 (B4): the step's short name, the one place every short line reads it (a form has one name). */
export const lhStepName = (id: string, profile: LhCompProfile): T2 => {
  const r = rungOf(profile, id);
  return r ? (r.short ?? r.name) : (profile.forms[id]?.name ?? { en: id, he: id });
};
/** The rhythm a short line names beside the step (§2.2): none for a walking rung or a written bass line, which carry
 *  their own. */
export const lhStepRhythm = (lh: { v: string; r: LhRhythmRung }, profile: LhCompProfile): T2 | null => {
  const kind = rungOf(profile, lh.v)?.kind;
  return kind === 'line' || kind === 'line4' || profile.forms[lh.v]?.ownRhythm ? null : RHYTHM_NAME[lh.r];
};

/** The served rung as the brief names it (stageMeasure StageGoal.lh's shape). */
export interface LhServed {
  v: string;
  r: LhRhythmRung;
  why: 'level' | 'stage' | 'form';
  by?: { sub: string; level: number };
  frontier?: true;
  mix?: string[];
  mic?: true;
}
/**
 * SPEC-LH-COMP-AXIS §6 items 1–3 (the brief): the left hand's line — the rung and the rhythm ("rootless A/B · Charleston")
 * — its Why line (Q5; Q1: the stage's level stands in) and the frontier mark. Plain text: the screen isolates the Latin
 * runs of the Hebrew (one isolate a name, never a list).
 */
export function lhBrief(lh: LhServed, profile: LhCompProfile): { line: T2; why: T2; frontier: T2 | null; unmeasured: T2 | null } {
  const name = rungOf(profile, lh.v)?.name ?? profile.forms[lh.v]?.name ?? { en: lh.v, he: lh.v };
  const rh = RHYTHM_NAME[lh.r];
  const sub = lh.by ? profile.subName[lh.by.sub] ?? { en: lh.by.sub, he: lh.by.sub } : null;
  const area = profile.areaName;
  const why: T2 =
    lh.why === 'form'
      ? { en: "Set by this stage's form.", he: 'נקבע לפי הצורה של השלב.' }
      : lh.why === 'level' && sub && lh.by
        ? { en: `Set by your ${area.en} level (${sub.en} L${lh.by.level}), not by this stage.`, he: `נקבע לפי הרמה שלך ב${area.he} (${sub.he}, רמה ${lh.by.level}), לא לפי השלב.` }
        : { en: `Set by this stage's level until you have a ${area.en} level.`, he: `נקבע לפי רמת השלב, עד שתהיה לך רמה ב${area.he}.` };
  return {
    line: { en: `${name.en} · ${rh.en}`, he: `${name.he} · ${rh.he}` },
    why,
    frontier: lh.frontier && !lh.mic ? { en: 'new for your left hand', he: 'חדש ליד שמאל' } : null,
    unmeasured: lh.mic ? { en: 'not measured', he: 'לא נמדדת' } : null,
  };
}

// ───────────────────────────── PIANO_LH (the piano's profile: the only piano literals of this file) ─────────────────────────────

/** Under middle C: every LH note below the improvising right hand's split. */
const under = (p: number, root: number): number => {
  let x = p;
  while (x <= root) x += 12;
  while (x >= 60) x -= 12;
  return x;
};
const lowRoot = (pc: number): number => {
  const m = 36 + mod12(pc);
  return m < 40 ? m + 12 : m;
};
/** The rootless voicings' register: bottom A2 (the chart engine's own floor), top G4, the first top near A3. */
const ROOTLESS_WIN = { lo: 45, hi: 67, ref: 57 };
/** W1 / W2 (Q3): the learner's own line keeps a split (red team H2), G3: the bass line below, the right hand from it. */
export const W_SPLIT = 55;

function pianoVoice(id: string, ctx: LhVoiceCtx): LhVoiced[] {
  const { spans, hits, meter } = ctx;
  let prevTop = 52;
  let prevQuart: number[] | null = null;
  // rootless A / B (Levine: after the 3-note voicings [V-repo]): the shared chart engine plans the whole take at once, the
  // forms alternating on 4th / 5th root motion and every voice moving as little as it can (owner 2026-12-07,
  // voice-leading-default); the window keeps them low so the soloing right hand stays clear above them
  const rootless = id === 'V4' ? voiceAll(spans.map((s) => ({ root: s.root, iv: s.iv, bass: s.root, sym: s.sym ?? '', beats: s.beats, bar: Math.floor(s.at / meter), at: s.at % meter })), 'rootless', null, ROOTLESS_WIN) : [];
  return hits.map((h, i): LhVoiced => {
    const s = spans[h.k];
    const t = tonesOf(s.iv);
    const r = lowRoot(s.root);
    const third = t.third !== undefined ? s.root + t.third : undefined;
    const fifth = s.root + (t.fifth ?? 7);
    const sev = t.seventh !== undefined ? s.root + t.seventh : undefined;
    let out: LhVoiced;
    switch (id) {
      case 'V1':
        out = { ps: [r, under(fifth, r)] };
        break;
      case 'V2':
        out = { ps: [r, under(sev ?? fifth, r)] };
        break;
      case 'V3': {
        // shells 1–3 / 1–7: the guide tone nearest the last one (voice leading by default); the root may drop an octave
        // (E1–E♭2) when that lets the guide tone stay near the last one. Low down only the wide shell (root and 7th, a 6th
        // or wider) stays clear; a 3rd sits over B♭1 or higher
        const roots = r - 12 >= 28 ? [r, r - 12] : [r];
        const opts = roots.flatMap((root) => [third, sev].filter((x): x is number => x !== undefined).map((x) => ({ root, g: under(x, root) }))).filter((o) => o.g > o.root && (o.root >= 34 || o.g - o.root >= 9));
        const best = opts.sort((a, b) => Math.abs(a.g - prevTop) - Math.abs(b.g - prevTop) || b.root - a.root)[0] ?? { root: r, g: under(fifth, r) };
        prevTop = best.g;
        out = { ps: [best.root, best.g] };
        break;
      }
      case 'V4':
        out = { ps: rootless[h.k]?.lh.length ? [...rootless[h.k].lh] : [r] };
        break;
      case 'V5': {
        // the 3rd on top (Type B, 1-7-10: Siskind §A2, Harris's root and 10th): root, 7th, the 3rd an octave up; the root's
        // octave keeps the 10th under middle C and near the last top. A small hand may add the 9th under the thumb or play
        // the 5th for the root: the chord set asks the 3rd and the 7th, the 3rd on top (`top`), the root not required
        const g7 = sev ?? s.root + 10;
        const th = third ?? s.root + 4;
        const shape = (root: number) => [root, root + mod12(g7 - root), root + 12 + mod12(th - root)];
        const cands = [r, r - 12].filter((x) => x >= 28).map(shape).filter((xs) => xs[2] < 60);
        const ps = cands.sort((a, b) => Math.abs(a[2] - prevTop) - Math.abs(b[2] - prevTop))[0] ?? shape(r - 12);
        prevTop = ps[2];
        out = { ps, required: [mod12(th), mod12(g7)], extra: [mod12(s.root + 2)], top: mod12(th) };
        break;
      }
      case 'bassline': {
        // a two-feel line (the quick studies' written LH, 4q / 5q): the root where the chord starts; a later hit in the chord
        // is an approach note (a half step from the next root: the side in the key first, E to F in C, written without an
        // accidental; else the side nearer this root) when the next hit brings a new root, else the chord's 5th
        const first = !hits[i - 1] || hits[i - 1].k !== h.k;
        const nx = hits[i + 1] ? spans[hits[i + 1].k] : undefined;
        if (first) out = { ps: [r] };
        else if (nx && mod12(nx.root) !== mod12(s.root)) {
          const nr = lowRoot(nx.root);
          const inKey = (p: number) => (ctx.keyPcs.includes(mod12(p)) ? 0 : 1);
          out = { ps: [[nr - 1, nr + 1].sort((a, z) => inKey(a) - inKey(z) || Math.abs(a - r) - Math.abs(z - r) || a - z)[0]] };
        } else out = { ps: [r + (t.fifth ?? 7) <= 52 ? r + (t.fifth ?? 7) : r + (t.fifth ?? 7) - 12] };
        break;
      }
      case 'quartal': {
        // a block of 4ths on the root (So What, sus) in the octave nearest the last one, its top folded under middle C when
        // it would cross it (voice leading by default: no register jump when the root moves)
        const base = [r, r + 5, r + 10];
        const opts = [-12, 0, 12].map((o) => base.map((x) => x + o).map((x) => (x >= 60 ? x - 12 : x)).sort((a, z) => a - z)).filter((xs) => xs[0] >= 36 && xs[2] < 60);
        const last = prevQuart;
        const cost = (xs: number[]) => (last ? xs.reduce((a, x, k) => a + Math.abs(x - last[k]), 0) : 0);
        const ps = last && opts.length ? [...opts].sort((a, z) => cost(a) - cost(z))[0] : base.map((x) => (x >= 60 ? x - 12 : x)).sort((a, z) => a - z);
        prevQuart = ps;
        out = { ps };
        break;
      }
      default:
        out = { ps: [r] };
    }
    // every voicing but rootless sits under middle C; rootless sits under the take's split (its own top + 1)
    const ps = [...new Set(out.ps)].filter((p) => id === 'V4' || p < 60);
    return { ...out, ps };
  });
}

const T = (en: string, he: string): T2 => ({ en, he });
/** The piano (§2.1): V0–V5 written, W1 / W2 the learner's own bass line, M mixed. Levels V4–V5, W1–W2 and M are guesses
 *  (Q4), calibrated in shadow (§7 item 17). V0, V1, W1 and W2 read Bass; V2–V5 and M read LH harmony. */
export const PIANO_LH: LhCompProfile = {
  inst: 'piano',
  compRole: 'lh-under-rh',
  rungs: [
    { id: 'V0', level: 0, sub: 'bass', part: 'bass', teaches: [], kind: 'written', name: T('root', 'שורש') },
    { id: 'V1', level: 1, sub: 'bass', part: 'bass', teaches: ['k-lh-19'], kind: 'written', name: T('root and 5th', 'שורש וקווינטה') },
    { id: 'V2', level: 2, sub: 'lhharmony', part: 'chord', teaches: ['k-lh-4'], kind: 'written', name: T('root and 7th', 'שורש וספטימה') },
    { id: 'V3', level: 3, sub: 'lhharmony', part: 'chord', teaches: ['k-lh-3', 'k-lh-4', 'k-lh-5'], kind: 'written', name: T('shells', 'שלדים') },
    { id: 'V4', level: 4, sub: 'lhharmony', part: 'chord', teaches: ['voicings-18'], kind: 'written', name: T('rootless A/B', 'בלי שורש A/B'), short: T('rootless', 'בלי שורש') },
    { id: 'V5', level: 5, sub: 'lhharmony', part: 'chord', teaches: ['k-lh-6'], kind: 'written', name: T('shells with the 3rd on top', 'שלדים עם הטרצה למעלה'), short: T('shells, 3rd on top', 'שלדים, טרצה למעלה') },
    { id: 'W1', level: 6, sub: 'bass', part: 'bass', teaches: ['k-lh-19'], kind: 'line', name: T('bass in 2', 'בס בשניים') },
    { id: 'W2', level: 7, sub: 'bass', part: 'bass', teaches: ['accomp-8'], kind: 'line4', name: T('walking bass', 'קו בס הולך') },
    { id: 'M', level: 8, sub: 'lhharmony', part: null, teaches: [], kind: 'mixed', name: T('mixed, a new one each chorus', 'מעורב, אחר בכל סבב'), short: T('mixed', 'מעורב') },
  ],
  rhythms: ['R0', 'R0', 'R0', 'R1', 'R1', 'R2', 'R3', 'R3', 'R4'],
  rhythmSub: 'lhharmony',
  freeCap: 'V3',
  mixFrom: 3,
  forms: {
    quartal: { name: T('quartal voicings', 'קוורטות'), tierOf: 'V4', part: 'chord' },
    bassline: { name: T('the written bass line', 'קו הבס הכתוב'), tierOf: null, part: 'bass', ownRhythm: true },
  },
  subName: { lhharmony: T('LH harmony', 'הרמוניה ביד שמאל'), bass: T('Bass', 'בס') },
  areaName: T('Solo piano', 'סולו פסנתר'),
  voice: pianoVoice,
  split: (kind, pitches) => (kind === 'line' || kind === 'line4' ? W_SPLIT : Math.max(59, ...pitches) + 1),
};
