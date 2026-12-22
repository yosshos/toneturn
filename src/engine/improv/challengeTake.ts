// The improvisation challenges on the one take engine (owner 2026-12-21: Play-along is free play only; rules live in
// Drills › Improvisation; leftovers 2026-12-22: every challenge valid on the piano is served). A challenge is played as a
// piano stage take: each of its rules is the stage's own rule card or a constraint row (variationAxes CONSTRAINTS; the
// studio rules are challenge rows), open at the take's level — max(stage level, the learner's known lines level), so an
// advanced player is never held back. A challenge enters at its own level (challengeLevel); a rule that needs a scale is
// open when known.ts knows that scale in the take's key (a parent scale counts: the altered scale by its melodic minor).
// Challenges whose rules the piano cannot grade are listed with the reason (PIANO_INVALID). Pure.

import { CHALLENGES, type Challenge } from './challenges';
import { CONSTRAINTS, pickableRules, pickedRulesDrill, type ConId, type ConInputs, type Constraint } from '../drills/variationAxes';
import { generate } from '../drills/generate';
import type { Drill } from '../drills/types';
import { IMPROV_LEVELS } from '../charts';
import { standardById } from '../standardsLib';
import { refHome } from '../stdKey';
import { practiceKey } from '../improvEvidence';
import { STAGES, cardsFor, stageRunsIn } from './stageLadder';
import { chartTakeSpec, stageSpecOf, turnOf } from './stageGen';
import { known, knownLinesLevel, type KnownLearner, type ModeId } from '../known';

type Bi = { en: string; he: string };

/** Rules the piano cannot grade: the card reads what a piano take does not have, or asks for another instrument's
 *  technique (its how line names that instrument). A challenge with one of them is not served on the piano. */
export const PIANO_INVALID: Readonly<Record<string, Bi>> = {
  'one-string': { en: 'needs the string each note is played on (a guitar reading)', he: 'צריך לדעת על איזה מיתר נוגן כל צליל (קריאה של גיטרה)' },
  'imply-roots': { en: 'a bass solo rule (the bass carries the roots)', he: 'כלל של סולו בס (הבס נושא את השורשים)' },
  'double-stops': { en: 'a guitar technique card (two strings at once); the piano has its own dyad rules', he: 'כרטיס של טכניקת גיטרה (שני מיתרים יחד); לפסנתר יש כללי צמדים משלו' },
  octaves: { en: 'a guitar technique card (octave shapes); the piano has its own octave rule (both hands)', he: 'כרטיס של טכניקת גיטרה (צורות אוקטבה); לפסנתר יש כלל אוקטבות משלו (שתי ידיים)' },
};
/** Is a challenge valid on the piano (none of its rules in PIANO_INVALID)? */
export const pianoValid = (ch: Challenge): boolean => ch.rules.every((r) => !PIANO_INVALID[r]);

/** The constraint row a rule is played as (null: none; it must be the stage's own card). */
export const conOfRule = (r: string): Constraint | null => CONSTRAINTS.find((c) => c.card === r) ?? null;

/** The Level a challenge enters at: its own level, and at least the level each of its rows opens at. */
export function challengeLevel(ch: Challenge): number {
  return Math.max(ch.level, ...ch.rules.map((r) => conOfRule(r)?.from ?? 0));
}

/** The scale a rule needs known, in the take's key (null: none). The chord scales of a key are its modes: the key's own
 *  scale is their parent. The altered scale is a mode of the melodic minor a half step above the dominant's root. */
export function ruleScale(r: string, key: number, minor: boolean): { root: number; minor: boolean; mode?: ModeId } | null {
  switch (r) {
    case 'scale':
    case 'pentatonic':
    case 'bebop-scale':
    case 'pent-5th-up':
    case 'upper':
    case 'tensions':
    case 'target-tension':
      return { root: key, minor };
    case 'blues-scale':
      return { root: key, minor: true };
    case 'mm-alt':
      return { root: (key + 7) % 12, minor: true, mode: 'altered' };
    default:
      return null;
  }
}

export interface ChallengeTakeOpts {
  /** The learner has acquired this stage drill (varyAcquired on its plain item, as the take's rule picker asks). */
  acquired: (d: Drill) => boolean;
  /** The learner (known.ts): the known lines level opens rules above the stage's level, and the scales a rule needs.
   *  Absent: the stage's level only, no scale gate. */
  learner?: KnownLearner | null;
  /** The take's input (velocity and time-feel rules need MIDI, a calibration, a baseline). */
  inputs?: ConInputs;
}

/** The rules of a challenge a drill serves: its own rule cards and the constraints open on it, by card. */
function serves(d: Drill, rules: readonly string[], o: ChallengeTakeOpts, knownLv: number | null): ConId[] | null {
  const own = new Set(d.goal.improv?.cards ?? []);
  const open = new Set(pickableRules(d, { licks: true, acquired: o.acquired(d), known: knownLv, challenge: true, ...o.inputs }));
  const ids: ConId[] = [];
  for (const r of rules) {
    if (own.has(r)) continue;
    const c = CONSTRAINTS.find((x) => x.card === r && open.has(x.id));
    if (!c) return null;
    ids.push(c.id);
  }
  return ids;
}

/** The picked drill keeps every rule (a picked constraint that does not fit the others is dropped by pickedRulesDrill). */
function keepsAll(d: Drill, rules: readonly string[], ids: readonly ConId[]): boolean {
  const own = new Set(d.goal.improv?.cards ?? []);
  const kept = new Set((d.goal.stage?.constraints ?? []).map((c) => c.id));
  return ids.every((id) => kept.has(id)) && rules.every((r) => own.has(r) || CONSTRAINTS.some((c) => c.card === r && kept.has(c.id)));
}

/** Every scale the challenge needs is known in this key (no learner: no gate). */
function scalesKnown(ch: Challenge, key: number, minor: boolean, l: KnownLearner | null | undefined): boolean {
  if (!l) return true;
  return ch.rules.every((r) => {
    const s = ruleScale(r, key, minor);
    return !s || known({ kind: 'scale', root: s.root, minor: s.minor, ...(s.mode ? { mode: s.mode } : {}) }, l).known;
  });
}

/** The candidate takes of a source, in the order the challenge is tried on them: a ladder chart's own take, or the stages a
 *  tune's Improvise role plays over a standard — from the challenge's level up, then the lower ones (a known level opens them). */
function candidates(src: 'lv' | 'std', id: string, entry: number): { d: Drill; key: number; minor: boolean }[] {
  if (src === 'lv') {
    const L = IMPROV_LEVELS.find((x) => String(x.n) === id);
    if (!L) return [];
    const key = practiceKey(L.n, 0);
    return [{ d: generate(chartTakeSpec(L.n, key)), key, minor: !!L.minor }];
  }
  const s = standardById(id);
  if (!s) return [];
  const home = refHome(`std:${s.id}`);
  const minor = !!home.minor;
  const all = STAGES.map((st, i) => ({ st, i })).filter(({ st }) => (st.sub === 'lines' || st.sub === 'vocabulary') && stageRunsIn(st, minor) && st.level <= 8 && st.feel !== 'rotate');
  const up = all.filter(({ st }) => st.level >= entry).sort((a, b) => a.st.level - b.st.level || a.i - b.i);
  const down = all.filter(({ st }) => st.level < entry).sort((a, b) => b.st.level - a.st.level || a.i - b.i);
  // a stage that rotates its rule take by take ("enc-ab|enc-ba") is tried with each of its rules
  const salts = (st: (typeof STAGES)[number]): (string | undefined)[] => {
    if (!st.cards.some((c) => c.includes('|'))) return [undefined];
    const seen = new Map<string, string | undefined>();
    for (const x of [undefined, ...Array.from({ length: 8 }, (_, k) => `alt${k}`)]) {
      const k = cardsFor(st, turnOf(x)).join();
      if (!seen.has(k)) seen.set(k, x);
    }
    return [...seen.values()];
  };
  return [...up, ...down].flatMap(({ st, i }) => salts(st).map((salt) => ({ d: generate({ ...stageSpecOf(i, minor), key: home.key, ...(minor ? { minor: true } : {}), tune: { std: s.id }, ...(salt ? { salt } : {}) }), key: home.key, minor })));
}

/** A challenge on a source ("lv:N" or "std:id") as a stage take, or null when no stage serves it here. */
export function challengeOn(ch: Challenge, src: 'lv' | 'std', id: string, o: ChallengeTakeOpts): Drill | null {
  if (!pianoValid(ch)) return null;
  const rules = ch.rules;
  const knownLv = o.learner ? knownLinesLevel(o.learner) : null;
  for (const { d, key, minor } of candidates(src, id, challengeLevel(ch))) {
    // the challenge enters at its level: on a take below it only when the learner's known level reaches it
    const lv = d.goal.stage?.level ?? 0;
    if (Math.max(lv, knownLv ?? -1) < challengeLevel(ch)) continue;
    if (!scalesKnown(ch, key, minor, o.learner)) return null;
    const ids = serves(d, rules, o, knownLv);
    if (!ids) continue;
    const x = ids.length ? pickedRulesDrill(d, ids, { licks: true, acquired: o.acquired(d), known: knownLv, challenge: true, ...o.inputs }) : d;
    if (keepsAll(x, rules, ids)) return x;
  }
  return null;
}

/** The stage take of a rules assignment ("rules:<challenge>@<lv:N | std:id>"), or null when no stage serves it. */
export function challengeStageTake(ref: string, o: ChallengeTakeOpts): Drill | null {
  const m = /^rules:([\w-]+)@(lv|std):([\w-]+)$/.exec(ref);
  if (!m) return null;
  const ch = CHALLENGES.find((c) => c.id === m[1]);
  return ch ? challengeOn(ch, m[2] as 'lv' | 'std', m[3], o) : null;
}
