// Unconfirmed steps (docs/SPEC-LEVEL-TEST-ADAPTIVE.md §6.6, owner 2026-12-18). The level test proves only the steps it
// played. Every other step at or below a unit's placed level is UNCONFIRMED ("Not yet checked") until one of:
//   - it is played clean at its target (in the test or in practice);
//   - BY FEATURE: a clean take of a step that uses a feature F, at or above the level of the step that teaches F,
//     confirms the teaching step (the `teaches` tags of SPEC-HARMONY-ORDER; NEEDS lists what a step uses);
//   - ALONG PREREQUISITES: a clean take of step B confirms every placed step A with a path A → … → B over the hard
//     prerequisite edges (transitively; harder material played clean confirms the easier material it builds on).
// A placed step that has been played but not clean is neither: it is an ordinary learning step (a miss never lowers a
// placed level). Pure and generic: steps, levels, features and edges are data (no family or step id here).

/** One hard prerequisite edge: `to` builds on `from`. Only single-source edges carry confirmation (an OR edge — any one
 *  of several sources — does not say which one a clean `to` used). */
export interface ConfirmEdge {
  to: string;
  from: readonly string[];
}

export interface UnconfirmedInput {
  /** The placed steps (at or below their unit's placed level, from the test's starts) → their content level. */
  placed: ReadonlyMap<string, number>;
  /** Every step's content level that may confirm (placed ones and practised ones); a step missing here has no level. */
  levelOf: (step: string) => number | null;
  /** Steps played clean at their target (test probes and practice). */
  clean: ReadonlySet<string>;
  /** Steps with any take (test or practice). */
  played: ReadonlySet<string>;
  /** Hard prerequisite edges between steps. */
  edges: readonly ConfirmEdge[];
  /** Feature → the one step that teaches it. */
  teacherOf?: Readonly<Record<string, string>>;
  /** Step → the features it uses (NEEDS). */
  usesOf?: (step: string) => readonly string[];
  /** Steps this input cannot measure (a mic-blind step on a microphone, §10 item 9): they stay unconfirmed and are
   *  never offered as confirmation takes (left out of `order` and `covers`). */
  blind?: (step: string) => boolean;
}

export type PlacedState = 'confirmed' | 'unconfirmed';

export interface UnconfirmedResult {
  /** Per placed step with no take of its own: confirmed (by test, feature or prerequisite) or unconfirmed. A placed step
   *  with takes is not here (confirmed when clean, else a learning step). */
  state: Map<string, PlacedState>;
  /** The unconfirmed steps, the one whose clean take confirms the most first (then the higher level, then the id). */
  order: string[];
  /** Per unconfirmed step: how many unconfirmed steps its clean take confirms (itself included). */
  covers: Map<string, number>;
  /** Placed steps played but never clean at their target: ordinary learning steps now (a missed confirmation). */
  learning: Set<string>;
  /** Owner 2026-12-20 (confirm by the harder step): the unconfirmed steps a clean take of `step` confirms (its prerequisites,
   *  the teachers of the features it uses) — `step` itself left out. The plan serves a frontier step that carries some
   *  instead of a separate low take of each. */
  confirms: (step: string) => string[];
}

/** The steps each step builds on, transitively (single-source hard edges). */
function ancestorsOf(edges: readonly ConfirmEdge[]): (step: string) => Set<string> {
  const parents = new Map<string, string[]>();
  for (const e of edges) if (e.from.length === 1) (parents.get(e.to) ?? parents.set(e.to, []).get(e.to)!).push(e.from[0]);
  const memo = new Map<string, Set<string>>();
  return (s) => {
    const m = memo.get(s);
    if (m) return m;
    const out = new Set<string>();
    const todo = [...(parents.get(s) ?? [])];
    while (todo.length) {
      const p = todo.pop()!;
      if (p === s || out.has(p)) continue;
      out.add(p);
      todo.push(...(parents.get(p) ?? []));
    }
    memo.set(s, out);
    return out;
  };
}

/** The steps a clean take of `step` confirms besides itself: its prerequisite ancestors and the teachers of the features
 *  it uses at or above their level. */
function confirmedByClean(step: string, inp: UnconfirmedInput, anc: (s: string) => Set<string>): Set<string> {
  const out = new Set(anc(step));
  const lv = inp.levelOf(step);
  for (const f of inp.usesOf?.(step) ?? []) {
    const t = inp.teacherOf?.[f];
    if (!t || t === step) continue;
    const tl = inp.levelOf(t);
    if (lv !== null && tl !== null && lv >= tl) out.add(t);
  }
  return out;
}

/** §6.6: the placed steps' states and the confirmation order. */
export function unconfirmedSteps(inp: UnconfirmedInput): UnconfirmedResult {
  const anc = ancestorsOf(inp.edges);
  const confirmed = new Set<string>();
  for (const s of inp.clean) {
    confirmed.add(s);
    for (const a of confirmedByClean(s, inp, anc)) confirmed.add(a);
  }
  const state = new Map<string, PlacedState>();
  const learning = new Set<string>();
  for (const s of inp.placed.keys()) {
    if (inp.played.has(s) && !confirmed.has(s)) learning.add(s);
    // played: clean = confirmed by its own take, else a learning step — either way its own ladder shows it
    if (inp.played.has(s)) continue;
    state.set(s, confirmed.has(s) ? 'confirmed' : 'unconfirmed');
  }
  const open = [...state].filter(([k, v]) => v === 'unconfirmed' && !inp.blind?.(k)).map(([k]) => k);
  const openSet = new Set(open);
  const covers = new Map<string, number>();
  for (const s of open) covers.set(s, 1 + [...confirmedByClean(s, inp, anc)].filter((x) => openSet.has(x) && x !== s).length);
  const order = [...open].sort((a, b) => covers.get(b)! - covers.get(a)! || (inp.placed.get(b) ?? 0) - (inp.placed.get(a) ?? 0) || (a < b ? -1 : a > b ? 1 : 0));
  const confirms = (step: string): string[] => [...confirmedByClean(step, inp, anc)].filter((x) => openSet.has(x) && x !== step);
  return { state, order, covers, learning, confirms };
}

/** What one take of an unconfirmed step does (§6.6): clean → confirmed (and by feature and prerequisite); a miss or an
 *  almost → it becomes an ordinary learning step at its own level. Never a placed level, a rank or a tick lowered. */
export const confirmOutcome = (clean: boolean): 'confirmed' | 'learning' => (clean ? 'confirmed' : 'learning');
