// The one prerequisite graph (docs/SPEC-PROGRESS-MODEL.md v12.7 §15.3), phase OG-0: the key ladder's explicit edges
// (§15.3.2 rows 1–3: the harmony flow, the Harris options, the HS rungs) as data, the path's step prerequisites
// (rows 8–9) through STEP_PREREQ (passed in by the caller: path.ts is not imported here), and the default chain (§15.3.1). Pure; no import from keyIndex (the keyed "closed in
// a key" test is injected through the learner, so keyIndex can call the gate without a cycle).

import { ownerEdges } from './ownerEdges';
import { subEdges } from './subSpecs';
import { canonEdges } from './canonEdges';
import { needsEdges } from './needsEdges';

export type NodeId = string;
/**
 * Does a source's pick admit a spec: the pick (a regex) on the spec's kind, or on `<kind>#o<option>` — so a pick can
 * name one option of a level (`^hl-d2#o0$`, canonEdges.ts), or on `<kind>#m` / `<kind>#M` — so a pick can name the
 * minor (or major) spec of a kind two rows share (`^cadence-64#m$`). Every closedIn implementation reads picks through this.
 */
const PICK_RE = new Map<string, RegExp>();
export const pickMatches = (pick: string, sp: { kind?: unknown; option?: number; minor?: boolean }): boolean => {
  let re = PICK_RE.get(pick);
  if (!re) { re = new RegExp(pick); PICK_RE.set(pick, re); }
  const kind = String(sp.kind ?? '');
  if (re.test(kind)) return true;
  if (pick.includes('#o') && re.test(`${kind}#o${sp.option ?? 0}`)) return true;
  return /#[mM]/.test(pick) && re.test(`${kind}#${sp.minor ? 'm' : 'M'}`);
};
/** A source of an edge: its node and, for keyed sources, the options that count (a regex source on the spec kind). */
export interface EdgeFrom {
  node: NodeId;
  pick?: string;
  /** A keyed source in another key: the source's key = the target's key + off (a mode's parent major scale). */
  off?: number;
}
export type EdgeSource = 'cad' | 'harris' | 'hs' | 'sw' | 'flow' | 'default-chain' | 'ladder-wait' | 'game' | 'rep' | 'lesson' | 'beginner' | 'sub' | 'variant' | 'owner' | 'canon' | 'needs';
/** §15.3.1 classes: rows 1–3 (cadence, Harris, HS) and every edge whose source is a measured playing node are musical
 *  (own evidence only); concept-sourced edges are flow (level-covered too). */
export type EdgeClass = 'musical' | 'flow';
/** The rows 1–3 edges (the cadence flow, the Harris options, the HS rungs): the only edges drill selectors enforce until OG-2b. */
// + the owner-named drill edges (scale → arpeggio, parent scale → mode, natural → harmonic / melodic minor, blues scale →
// blues licks and improvisation; owner answers 2026-12-01, ownerEdges.ts): enforced in every selector as rows 1–3 are
// + the scale-switching ladder's catalogue prerequisites (SPEC-SCALE-SWITCHING §2.1, 'sw'), as the HS rungs' are
export const ROWS_1_3: ReadonlySet<EdgeSource> = new Set<EdgeSource>(['cad', 'harris', 'hs', 'sw', 'owner', 'canon', 'needs']);
// + the Harmony prerequisites of the Comping and Solo steps (SPEC-LH-FOUNDATIONS v0.2 §7, owner 2026-12-18, needsEdges.ts)
// + the piano canon's wave-1 edges (canonEdges.ts, 'canon', owner-approved plan 2026-12-07)
export const isRows13 = (e: Pick<PrereqEdge, 'source'>): boolean => ROWS_1_3.has(e.source);
/** §15.3.1 "by source kind": a measured playing source (`tech:`, `vocal:`, `licks:`, `transcribe:`) is musical, a concept flow. */
export const classOfSource = (n: NodeId): EdgeClass => (/^(tech|vocal|licks|transcribe):/.test(n) ? 'musical' : 'flow');
export interface PrereqEdge {
  /** The item that waits. A trailing `*` matches every level of the family (minus `except`). */
  to: NodeId;
  except?: NodeId[];
  /** Any one of these meets the edge (OR); several edges into one node are AND. */
  from: EdgeFrom[];
  kind: 'explicit' | 'default-chain' | 'variant';
  /** §15.3.1 (C1): every edge has a class; default-chain edges carry 'flow' for the record. */
  class: EdgeClass;
  /** Keyed items: met in this key ('same'), in this key or in 2 other keys ('same-or-transfer'), or in n keys, any. */
  keys?: 'same' | 'same-or-transfer' | { any: number };
  /** A conditional edge (BEGINNER_PREREQ, OG-2b). */
  when?: 'area-level-null-or-0';
  /** The edge holds only on this row (the cadence picks differ by row). */
  group?: 'major' | 'minor';
  /**
   * The row edges of one target are alternatives for an item with no row (a whole-level item: Drills, the daily plan's
   * level offers): its rowAlt edges merge into one edge whose sources are all theirs (OR), so a major-only learner is
   * never held by the minor prerequisite. On a row only that row's edge holds.
   */
  rowAlt?: true;
  /** The edge holds only for these options / kinds of the target (the Harris / HS per-option edges). */
  appliesTo?: { options?: number[]; kind?: string; notKind?: string; tag?: string };
  source: EdgeSource;
  reason: string;
  /**
   * SPEC-HARMONY-ORDER §5 / D4: 'soft' = shown (the Needs line) and ranked, never a filter (no selector or browse surface
   * holds an item back by it); absent = 'hard'.
   */
  strength?: 'hard' | 'soft';
}

/** §15.3.1: other keys a keyed prerequisite closed in counts for a new key (CAD_TRANSFER_KEYS). */
export const TRANSFER_KEYS = 2;

const tech = (id: string) => `tech:${id}`;

// ---------------------------------------------------------------- row 1: the harmony flow (cadPrereqOf, keyIndex.ts:684)
function harmonyFlow(): PrereqEdge[] {
  const out: PrereqEdge[] = [];
  const e = (to: string, from: EdgeFrom[], group: 'major' | 'minor', reason: string, except?: string[]): PrereqEdge => ({ to, from, kind: 'explicit', class: 'musical', keys: 'same-or-transfer', group, source: 'cad', reason, ...(except ? { except } : {}) });
  for (const group of ['major', 'minor'] as const) {
    const minor = group === 'minor';
    const tri = minor ? 'set:iivi-m-triads~' : 'set:iivi-triads~';
    const sev = minor ? 'set:iivi-m-sevenths~' : 'set:iivi-sevenths~';
    // piano: plain ii–V–I in triads → 7ths → inversions → every other cadence rung
    out.push(e(tech('k-cadlib-28'), [{ node: tech('k-cadlib-27'), pick: tri }], group, 'ii–V–I in root-position triads first'));
    out.push(e(tech('k-cadlib-29'), [{ node: tech('k-cadlib-28'), pick: sev }], group, 'ii7–V7–Imaj7 in root position first'));
    out.push(e(tech('k-cadlib-*'), [{ node: tech('k-cadlib-29'), pick: minor ? 'set:iivi-m-' : 'set:iivi-(triads|sevenths)~' }], group, 'the ii–V–I in inversions first', [tech('k-cadlib-27'), tech('k-cadlib-28'), tech('k-cadlib-29')]));
    out.push(e(tech('cadences-2'), [{ node: tech('cadences-1') }, { node: tech('k-cadlib-27'), pick: tri }], group, 'I–IV–V–I or the plain ii–V–I first'));
    // guitar: root-position triads → 7th grips → shells → inversions → drop 2 / drop 3 / rootless
    const all = minor ? 'set:iivi-m-' : 'set:iivi-(triads|sevenths)~';
    const grips: EdgeFrom = { node: tech('g-cadlib-12'), pick: sev };
    out.push(e(tech('g-cadlib-12'), [{ node: tech('g-cadlib-11'), pick: tri }], group, 'root-position triads first'));
    out.push(e(tech('g-cadlib-13'), [{ node: tech('g-jazz-1'), pick: '^shells$' }, { node: tech('g-cadlib-1'), pick: minor ? '^cad~m-ii-v-i~' : '^cad~ii-v-i~' }], group, 'the shells first'));
    out.push(e(tech('g-jazz-1'), [grips], group, 'the 7th grips first'));
    for (const n of [1, 2, 3]) out.push(e(tech(`g-cadlib-${n}`), [grips], group, 'the 7th grips first'));
    out.push(e(tech('g-cadlib-*'), [{ node: tech('g-cadlib-13'), pick: all }], group, 'triads and drop 2 in inversions first', [1, 2, 3, 11, 12, 13].map((n) => tech(`g-cadlib-${n}`))));
    // PM v12.11 §15.3.2 row 1 (C20): g-jazz-4 (drop-2 voicings on a ii–V–I) waits for the inversions, as the flow's
    // other drop-2 levels (g-cadlib-4…10) do
    out.push(e(tech('g-jazz-4'), [{ node: tech('g-cadlib-13'), pick: all }], group, 'triads and drop 2 in inversions first'));
  }
  // Owner practice 2026-12-01 (FIXES item 8), made app-wide 2026-12-02: every item whose content holds substitution
  // material (a style rung's bossa ii–♭II7–I, a reharm, a tune, a Harris expression, an improvisation level …) waits for
  // the plain ii–V–I as the cadence library's substitution levels do — subSpecs.ts subEdges (from the content scan).
  // PM §15.3.2 row 1, minor 7 (C20): cadences-7 (minor deceptive / plagal / Picardy) after a plain minor cadence — the
  // minor mirror of cadences-2's edge (cadences-7 sits on the minor rows only)
  // cadences-3 holds a major and a minor cadential 6/4 (same kind): only the minor spec counts here (code review
  // 2026-12-07), so a minor learner never waits on the major one
  out.push({ to: tech('cadences-7'), from: [{ node: tech('cadences-3'), pick: '^cadence-64#m$' }, { node: tech('k-cadlib-27'), pick: 'set:iivi-m-triads~' }], kind: 'explicit', class: 'musical', keys: 'same-or-transfer', source: 'cad', reason: 'a plain minor cadence first' });
  return out;
}

// ---------------------------------------------------------------- rows 2–3: Harris options and the HS rungs (keyIndex.ts:620–650)
function harris(): PrereqEdge[] {
  const out: PrereqEdge[] = [];
  const H_SCALE_OF: Record<number, string> = { 9: 'harris-1', 10: 'scales-31', 11: 'harris-26', 12: 'harris-26' };
  for (const [o, src] of Object.entries(H_SCALE_OF)) {
    const from = [{ node: tech(src) }];
    for (const id of ['k-sharm-4', 'k-sharm-6', 'k-sharm-8', 'k-sharm-10', 'k-sharm-12', 'k-sharm-14', 'k-sharm-16', 'k-sharm-18', 'k-sharm-50']) out.push({ to: tech(id), from, kind: 'explicit', class: 'musical', keys: 'same-or-transfer', appliesTo: { options: [Number(o)], tag: 'harris' }, source: 'harris', reason: 'its 6th-diminished scale first' });
    out.push({ to: tech('k-sharm-35'), from, kind: 'explicit', class: 'musical', keys: 'same-or-transfer', appliesTo: { options: [Number(o)] }, source: 'harris', reason: 'its 6th-diminished scale first' });
  }
  const g1 = [{ node: tech('g-harris-1') }];
  out.push({ to: tech('g-harris-2'), from: g1, kind: 'explicit', class: 'musical', keys: 'same-or-transfer', source: 'harris', reason: 'the 6th-diminished scale first' });
  out.push({ to: tech('g-harris-7'), from: g1, kind: 'explicit', class: 'musical', keys: 'same-or-transfer', source: 'harris', reason: 'the 6th-diminished scale first' });
  out.push({ to: tech('g-harm-9'), from: g1, kind: 'explicit', class: 'musical', keys: 'same-or-transfer', appliesTo: { kind: '^hl-d24$' }, source: 'harris', reason: 'the 6th-diminished scale first' });
  // HS (SPEC-SCALE-SWITCHING §2.1): ≥ 2 keys, any
  const any2 = { any: 2 } as const;
  out.push({ to: tech('harris-27'), from: [{ node: tech('harris-16') }], kind: 'explicit', class: 'musical', keys: any2, source: 'hs', reason: 'the dominant 6th-diminished chains first' });
  out.push({ to: tech('harris-27'), from: [{ node: tech('harris-18') }], kind: 'explicit', class: 'musical', keys: any2, appliesTo: { kind: '^h24-m6chain$' }, source: 'hs', reason: 'the important minor first' });
  out.push({ to: tech('harris-28'), from: [{ node: tech('harris-27'), pick: '^h16-chains$' }], kind: 'explicit', class: 'musical', keys: any2, source: 'hs', reason: 'HS1 first' });
  out.push({ to: tech('harris-29'), from: [{ node: tech('harris-28') }], kind: 'explicit', class: 'musical', keys: any2, source: 'hs', reason: 'HS2 first' });
  out.push({ to: tech('harris-29'), from: [{ node: tech('harris-25') }], kind: 'explicit', class: 'musical', keys: any2, source: 'hs', reason: 'the minor 6th-diminished scale first' });
  return out;
}

// ---------------------------------------------------------------- the switching ladder (SPEC-SCALE-SWITCHING §2.1 Prereq.)
// Only the prerequisites the spec names as catalogue levels: SW1 after SW0, SW2 after SW1, SW3 after SW1 in ≥ 2 keys,
// SW4 after SW3 (its R and L items: the level closed). The scale-stage prerequisites (SW0 "A-1 / A-2 in the key", the
// partner side's A-2, SW3's "A-1 / A-2 clean in every key") are key-session stages of one hand form, not catalogue
// levels: the key session's link gate holds them (switchFamily.ts linkReady, keyIndex rungReady).
function switching(): PrereqEdge[] {
  const e = (to: string, from: string, keys: PrereqEdge['keys'], reason: string): PrereqEdge => ({ to: tech(to), from: [{ node: tech(from) }], kind: 'explicit', class: 'musical', keys, source: 'sw', reason });
  return [
    e('k-switch-2', 'k-switch-1', 'same-or-transfer', 'the scale from any degree first'),
    e('k-switch-3', 'k-switch-2', 'same-or-transfer', 'two keys a 5th apart first'),
    e('k-switch-4', 'k-switch-2', { any: 2 }, 'two keys a 5th apart in two keys first'),
    e('k-switch-5', 'k-switch-4', 'same-or-transfer', 'the cycle, 2 bars each, first'),
  ];
}

export const PREREQ_EDGES: readonly PrereqEdge[] = [...harmonyFlow(), ...harris(), ...switching(), ...ownerEdges(), ...subEdges(), ...canonEdges(), ...needsEdges()];

/**
 * §15.3.1: the families whose level order is not a plain difficulty chain, or that carry explicit edges: no default
 * chain (their entry levels are roots). Everything else is 'default-chain'.
 */
export const EXPLICIT_FAMILIES: ReadonlySet<string> = new Set(['k-cadlib', 'g-cadlib', 'cadences', 'harris', 'k-sharm', 'g-harris', 'g-harm', 'g-jazz', 'g-ctx', 'k-montuno', 'k-indep', 'licks', 'k-switch']);
export const familyOrderMode = (fam: string): 'default-chain' | 'explicit' => (EXPLICIT_FAMILIES.has(fam) ? 'explicit' : 'default-chain');

const famOf = (n: NodeId): string => n.replace(/^tech:/, '').replace(/-\d+$/, '').replace(/-\*$/, '');
const matches = (e: PrereqEdge, n: NodeId): boolean => (e.to.endsWith('*') ? famOf(e.to) === famOf(n) && /-\d+$/.test(n) && !(e.except ?? []).includes(n) : e.to === n);

/** The edges by target (exact nodes) and by family (wildcard targets): edgesInto never scans the whole list. */
const EXACT = new Map<NodeId, PrereqEdge[]>();
const WILD = new Map<string, PrereqEdge[]>();
for (const e of PREREQ_EDGES) {
  const m = e.to.endsWith('*') ? WILD : EXACT;
  const k = e.to.endsWith('*') ? famOf(e.to) : e.to;
  (m.get(k) ?? m.set(k, []).get(k)!).push(e);
}
/** Any explicit key-ladder edge into this node (a fast "no" for the many rungs without one). */
const HAS_EDGES = new Map<NodeId, boolean>();
export const hasEdgesInto = (n: NodeId): boolean => {
  let v = HAS_EDGES.get(n);
  if (v === undefined) HAS_EDGES.set(n, (v = EXACT.has(n) || (WILD.has(famOf(n)) && (WILD.get(famOf(n)) ?? []).some((e) => matches(e, n)))));
  return v;
};

/** The edges into a node (explicit data; a path step also gets its STEP_PREREQ list, one edge per listed id). */
export function edgesInto(n: NodeId, ctx: { group?: 'major' | 'minor'; option?: number; kind?: string; tag?: string; steps?: Readonly<Record<string, readonly string[]>> } = {}): PrereqEdge[] {
  const cand = [...(EXACT.get(n) ?? []), ...(WILD.get(famOf(n)) ?? [])];
  let out = cand.filter((e) => matches(e, n) && (!e.group || !ctx.group || e.group === ctx.group) && applies(e, ctx));
  if (!ctx.group && out.some((e) => e.rowAlt)) {
    const alt = out.filter((e) => e.rowAlt);
    const { group: _g, ...base } = alt[0];
    out = [...out.filter((e) => !e.rowAlt), { ...base, from: alt.flatMap((e) => e.from), reason: alt.map((e) => e.reason).join(' / ') }];
  }
  // C2: the path's step prerequisites, classed by their source kind (§15.3.1)
  for (const pid of ctx.steps?.[n] ?? []) out.push({ to: n, from: [{ node: pid }], kind: 'explicit', class: classOfSource(pid), source: 'flow', reason: 'taught first' });
  return out;
}
function applies(e: PrereqEdge, c: { option?: number; kind?: string; tag?: string }): boolean {
  const a = e.appliesTo;
  if (!a) return true;
  if (a.tag !== undefined && c.tag !== a.tag) return false;
  if (a.options && !a.options.includes(c.option ?? 0)) return false;
  if (a.kind && !new RegExp(a.kind).test(c.kind ?? '')) return false;
  return true;
}

/**
 * The per-snapshot closed index (PM v12.9 §15.8 C13): for one items object, the families with any clean item and a memo
 * of "closed in this key" by family, level, pick and key — built once per snapshot (a WeakMap on the items object), so
 * no gate check scans the items list.
 */
export interface ClosedIndex {
  cleanFams: ReadonlySet<string>;
  /** The clean items' ids by their first two id parts ("family:kind"): a level's specs name that head, so a level with no
   *  clean item is known without generating its drills (the id convention is pinned by tests/closedIndexHeads.test.ts). */
  cleanByHead: ReadonlyMap<string, string[]>;
  closed: Map<string, boolean>;
}
const CLOSED = new WeakMap<object, ClosedIndex>();
export function closedIndexOf(items: Record<string, { cleanBpm?: number; family?: string; itemId?: string } | undefined>): ClosedIndex {
  let ix = CLOSED.get(items);
  if (!ix) {
    const cleanFams = new Set<string>();
    for (const [id, st] of Object.entries(items)) if (st && (st.cleanBpm ?? 0) > 0) cleanFams.add(String(st.family ?? id.split(':')[0]));
    const cleanByHead = new Map<string, string[]>();
    for (const [id, st] of Object.entries(items)) {
      if (!st || (st.cleanBpm ?? 0) <= 0) continue;
      const head = id.split(':').slice(0, 2).join(':');
      const a = cleanByHead.get(head);
      if (a) a.push(id);
      else cleanByHead.set(head, [id]);
    }
    ix = { cleanFams, cleanByHead, closed: new Map() };
    CLOSED.set(items, ix);
  }
  return ix;
}

/** What `edgeMet` needs from the learner (a subset of gate.ts's OfferLearner). */
export interface EdgeLearner {
  ticked: ReadonlySet<string>;
  memo: Map<string, boolean>;
  /** Is the source closed in this key (every item of it, its pick, closed): the keyed branch (keyIndex prereqEstablished). */
  closedIn?: (root: number, src: { fam: string; id: string; pick?: string }) => boolean;
  /** Anything of the family played clean anywhere (a fast "no" before 12 key builds). */
  touched?: (fam: string) => boolean;
  available?: (n: NodeId) => boolean;
  /** Round 14 (until per-area levels exist): placement / the level test's start level (`drillStart`) count as
   *  evidence for DEFAULT-CHAIN sources only — never for an explicit musical edge. */
  placed?: (node: NodeId) => boolean;
  /** §15.3.1 "For a non-keyed target" (C28): the source level's own closing rule (`levelDone`), for edges with no pick. */
  levelDone?: (node: NodeId) => boolean;
  /** §15.1 interim chain evidence (3): the source's legacy floor tier is within today's tier (default-chain edges only). */
  chainEvidence?: (node: NodeId) => boolean;
  /** SPEC-LH-FOUNDATIONS v0.2 §7: any clean take of the source level, any key (meets a 'needs' edge at once). */
  cleanTake?: (node: NodeId) => boolean;
  /** Q9: a clean take of the level in this key. */
  cleanIn?: (node: NodeId, key: number) => boolean;
  /** Q9: the keys the level has a clean take in. */
  cleanKeys?: (node: NodeId) => number;
  /** SPEC-CONTENT-PREREQ A.1 sources 1–2(a) (owner 2026-12-21; known.ts): the source step's level is at or below the
   *  learner's placed or practice level of its sub-area — meets a 'needs' edge in every key. */
  knownLevel?: (node: NodeId) => boolean;
  /** Owner 2026-12-22 (practice/subGate.ts belowPlaced): the source step lies wholly below what the level test placed its
   *  sub-area at, so no selector offers it untouched — such a source meets EVERY edge (musical ones too): a step that is
   *  never served must not hold the next one back. */
  hidden?: (node: NodeId) => boolean;
}

/** Is one source of a keyed edge closed in enough keys? */
function keyedMet(e: PrereqEdge, f: EdgeFrom, learner: EdgeLearner, key: number | undefined): boolean {
  const id = f.node.replace(/^tech:/, '');
  const fam = famOf(f.node);
  if (learner.touched && !learner.touched(fam)) return false;
  const closed = (k: number) => {
    const mk = `closed|${k % 12}|${id}|${f.pick ?? ''}`;
    let v = learner.memo.get(mk);
    if (v === undefined) learner.memo.set(mk, (v = !!learner.closedIn?.(k, { fam, id, ...(f.pick ? { pick: f.pick } : {}) })));
    return v;
  };
  if (e.keys && typeof e.keys === 'object') {
    let n = 0;
    for (let k = 0; k < 12 && n < e.keys.any; k++) if (closed(k)) n++;
    return n >= e.keys.any;
  }
  if (key === undefined) {
    // C28 (§15.3.1 "For a non-keyed target"): the source (its pick) closed in ≥ 2 keys, any; an edge with no pick is also
    // met by the source level's own closing rule — never a picked edge (levelDone ignores the pick and its row)
    if (!f.pick && learner.levelDone?.(f.node)) return true;
    let n = 0;
    for (let k = 0; k < 12 && n < TRANSFER_KEYS; k++) if (closed(k)) n++;
    return n >= TRANSFER_KEYS;
  }
  const at = (key + (f.off ?? 0)) % 12;
  if (closed(at)) return true;
  if (e.keys === 'same') return false;
  let n = 0;
  for (let k = 0; k < 12 && n < TRANSFER_KEYS; k++) if (k !== at && closed(k)) n++;
  return n >= TRANSFER_KEYS;
}

/**
 * §15.2 (b): an edge is met by one source's own measured evidence (keyed: this key or 2 other keys; or n keys, any).
 * Review decision (PM v12.8 in progress): evidence comes from the source item itself (its own takes, ✓ or closed state).
 * Reversed for 'needs' edges (owner decision A, 2026-12-21, SPEC-CONTENT-PREREQ §9): a Harmony prerequisite is also met
 * by the placed or practice level of its sub-area (`knownLevel`, known.ts) — "a clean take, the level closing, or the
 * placed / practice level of its sub-area". Other edges keep their own evidence. An edge whose every source is unavailable
 * is void (never blocks).
 */
export function edgeMet(e: PrereqEdge, learner: EdgeLearner, key?: number): boolean {
  const live = e.from.filter((f) => !learner.available || learner.available(f.node));
  if (!live.length) return true;
  if (learner.hidden && live.some((f) => learner.hidden!(f.node))) return true;
  // SPEC-LH-FOUNDATIONS v0.2 §7 (owner 2026-12-18): a Harmony prerequisite is met by any clean take of it, at once, or by
  // its level closing (keyedMet's non-keyed branch) — never held back by keys; SPEC-CONTENT-PREREQ A (owner 2026-12-21):
  // or by the placed / practice level of its sub-area (known.ts, through the learner adapter), in every key
  if (e.source === 'needs') {
    if (learner.knownLevel && live.some((f) => learner.knownLevel!(f.node))) return true;
    const any = (f: EdgeFrom) => !!learner.cleanTake?.(f.node) || keyedMet(e, f, learner, undefined);
    // Q9 (owner 2026-12-18): a from-symbols item in a key is offered where the Harmony shape was played clean in that key,
    // and in every key once the item itself is clean in 3 keys
    if (key === undefined || (learner.cleanKeys?.(e.to) ?? 0) >= 3 || !learner.cleanIn) return live.some(any);
    return live.some((f) => learner.cleanIn!(f.node, key));
  }
  return live.some((f) => {
    if (e.keys || f.node.startsWith('tech:')) {
      if (keyedMet(e, f, learner, key)) return true;
      // C22: a non-keyed path target's playing source (not rows 1–3) is also met by its ✓ (any tick source) and, until
      // OG-2b, by a Placed source (§15.2 (b), the path bullet); rows 1–3 keep the picked rule and own evidence
      if (key === undefined && !e.keys && !isRows13(e) && e.kind === 'explicit' && (learner.ticked.has(f.node) || !!learner.placed?.(f.node))) return true;
    } else if (learner.ticked.has(f.node)) return true;
    if (e.kind === 'default-chain' && (learner.placed?.(f.node) || learner.chainEvidence?.(f.node))) return true;
    return false;
  });
}
