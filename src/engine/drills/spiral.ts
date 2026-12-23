// The spiral (owner 2026-12-05, "one engine, two axes"; SPEC-SPIRAL-PRACTICE D1 / §1 / §2.3 / §2.5): ONE visit planner,
// parameterised by its axis.
//  - By key: the key stays fixed and the slots are exercises (scale → thirds → arpeggio …).
//  - By topic: the exercise kind stays fixed and the slots are keys — symmetric material (whole-tone 2, diminished 3,
//    augmented 4 distinct transpositions; chromatic 1) rotates only among its distinct transpositions.
// The visit logic is the same on both axes: a slot not yet acquired is blocked until ACQUIRE_CLEAN clean takes; then the
// rotation runs over a set of 3–4 slots in visits of VISIT_TAKES takes (extended by up to VISIT_EXTRA to end on a clean
// take); a return to a slot starts a notch under where it left (returnBpm). Slots the learner already has from earlier
// days (the shared memory, achievement.ts) are acquired from the start. A slot finished (passed) leaves the set and the next
// one waiting comes in. Pure: the planner keeps the state (saved with the run), the coach plays the takes.


export type Axis = 'key' | 'topic';

/** Clean takes that acquire a new slot (SPIRAL D1: blocked practice until 2 clean pulsed takes). */
export const ACQUIRE_CLEAN = 2;
/** Takes in a visit once acquired (SPIRAL §1: mini-blocks of about 3). */
export const VISIT_TAKES = 3;
/** A visit may run this many takes longer to end on a clean take. */
export const VISIT_EXTRA = 2;
/** The rotation's set when the caller gives none (its size comes from the one selection engine: select.ts sessionSlots). */
export const SET_MAX = 4;

export interface SpiralSlot {
  /** The slot: a key ('8') on the topic axis, an exercise (a level id) on the key axis. */
  id: string;
  /** Clean takes this session; takes this session; visits opened. */
  clean: number;
  takes: number;
  visits: number;
  /** Acquired (2 clean this session, or known from an earlier day). */
  acq: boolean;
  /** Where it left off: the tempo of its last take (♩ in its item's own note value) and that item's notes per beat. */
  at?: number;
  npb?: number;
  /** Which item of the slot it left on (RH / LH …): a return picks up there. */
  spec?: number;
  /** Passed in this session (it leaves the rotation). */
  done?: boolean;
  /** Owner 2026-12-10 (drills no-stall rec 3): the climb step the coach last made on this slot (♩, its own note value) —
   *  a return's notch is never bigger than it. */
  step?: number;
  /** Owner 2026-12-22: the take left off clean, in a session with few misses (coach.ts sureOf) — the coach's own next tempo
   *  there (its climb), where the return opens: no layer steps the engine back after a clean take. */
  next?: number;
  /** The slot's last timed take was not clean (a return then never opens above where it left). */
  missed?: boolean;
  /** Owner 2026-12-10 (rec 4, flat items): per item of the slot (its spec), the visits with a clean take at its target
   *  (`v`: the visit counted last) and the tempo one step above that target — from the second such visit on, a return to
   *  that item opens there. */
  tgt?: Record<number, { n: number; v: number; over: number; /** the target itself (♩) */ tg?: number }>;
}

export interface Spiral {
  axis: Axis;
  slots: SpiralSlot[];
  /** The rotation's current set (slot ids), at most `size`. */
  set: string[];
  size: number;
  /** The slot being played, and this visit's takes and clean takes. */
  cur: string;
  visitTakes: number;
  visitClean: number;
  /** The learner's pace (learnerRate drillKnobs, 2026-12-08): clean takes that acquire a slot and takes a visit holds —
   *  absent = ACQUIRE_CLEAN / VISIT_TAKES (no evidence, or not faster than expected). */
  acquire?: number;
  visit?: number;
}

/** Open a spiral over slots in the order given (the planner's: in progress first). `known`: acquired on an earlier day. */
export function spiralStart(axis: Axis, ids: string[], known: (id: string) => boolean, size = SET_MAX, pace?: { acquire: number; visitTakes: number }): Spiral {
  const slots = ids.map((id) => ({ id, clean: 0, takes: 0, visits: 0, acq: known(id) }));
  const set = ids.slice(0, Math.max(1, size));
  if (slots[0]) slots[0].visits = 1;
  const knobs = { ...(pace && pace.acquire !== ACQUIRE_CLEAN ? { acquire: pace.acquire } : {}), ...(pace && pace.visitTakes !== VISIT_TAKES ? { visit: pace.visitTakes } : {}) };
  return { axis, slots, set, size: Math.max(1, size), cur: ids[0] ?? '', visitTakes: 0, visitClean: 0, ...knobs };
}

const slotOf = (s: Spiral, id: string): SpiralSlot | undefined => s.slots.find((x) => x.id === id);

/** The metronome (Maelzel) marks — the same list as stages.ts MAELZEL (kept here: stages.ts imports the planner; the
 *  spiral test checks the two agree). */
export const SPIRAL_MARKS = [40, 42, 44, 46, 48, 50, 52, 54, 56, 58, 60, 63, 66, 69, 72, 76, 80, 84, 88, 92, 96, 100, 104, 108, 112, 116, 120, 126, 132, 138, 144, 152, 160, 168, 176, 184, 192, 200, 208];

/**
 * A return's tempo (SPEC-SPIRAL-PRACTICE §2.5, S-019): one metronome mark under where the slot left off — the highest
 * mark at least 2 ♩ below it (♩69 → ♩66), as the key session re-enters (keyCoach, owner 2026-12-06: tempo never resets
 * on switching). Below the marks: 2 ♩ down. The note value is the slot's own (the ♩ is already in it).
 */
export function returnBpm(at: number, _npb = 1, step?: number): number {
  let m = 0;
  for (const x of SPIRAL_MARKS) if (x <= at - 2 + 1e-9) m = x;
  const mark = Math.max(30, m || Math.round(at) - 2);
  // owner 2026-12-10 (drills no-stall rec 3): the notch is never bigger than the climb step at that tempo — near the best
  // the climb steps ≈ 2 ♩ while a mark is ≈ 4 %, and a 2–3-take visit ended under the one before (A7 left hand ♩79 → 78 → 76)
  if (step !== undefined && step > 0) return Math.max(mark, Math.min(Math.round(at) - 1, Math.floor(at - step + 1e-9)));
  return mark;
}

/** The tempo a return to slot `x` opens at: a notch under where it left (returnBpm, the notch no bigger than its climb
 *  step); a slot clean at its target on two visits (and not missed since) opens one step above that target (rec 4).
 *  CALIBRATION-PIANO-GRADES §8.6: with a level's own speed as its target, a key passed its target within one session and
 *  left at ♩68 past a ♩66 target; "one step above the target" (♩69) then opened the return above where the key left off.
 *  A key left past its target but under that raised tempo comes back where it left (still over the target).
 *  Owner 2026-12-22 (♩63 → 65 → 63 → 65 for thirteen minutes, over a ♩54 target): left clean, the return opens
 *  at the coach's own next tempo (`next`) — two takes a visit and a notch back each time was no climb at all. */
export function slotReturnBpm(x: SpiralSlot): number | undefined {
  if (x.at === undefined) return undefined;
  if (x.next !== undefined && !x.missed) return Math.max(Math.round(x.at), x.next);
  // (16ths under ♩60 are played and shown in 8ths, stages.ts playOf: the mark under is the shown tempo's — ♩118 → ♩116, never ♩114)
  const k = (x.npb ?? 1) >= 3.99 && x.at < 60 ? 2 : 1;
  const back = Math.round(returnBpm(x.at * k, x.npb ?? 1, x.step === undefined ? undefined : x.step * k) / k);
  const t = x.tgt?.[x.spec ?? 0];
  if (!t || t.n < 2 || x.missed) return back;
  // (left past the target but under that raised tempo: back where it left off, no ♩ lower — "one ♩ under" each visit made a
  // key that was visited for a single take (the next step opening after it) fall ♩104 → ♩102 → ♩101 → … across the
  // workout's visits, all clean, 2026-12-18: the principle sweep I2; left at the target itself, rec 4 stands — the next
  // visit opens above it)
  if (t.over < x.at - 1e-9 || t.tg === undefined || x.at < t.tg + 1.5) return Math.max(back, t.over);
  return Math.max(back, Math.round(x.at));
}

/**
 * After a take, what the coach knows of the current slot that the planner does not (owner 2026-12-10): the climb step it
 * just made (♩, 0 = none), whether the timed take was clean, and — clean at the slot's target — the tempo one step above
 * that target (`over`). Counted once per visit.
 */
export function spiralNote(s0: Spiral, id: string, o: { timed: boolean; clean: boolean; spec: number; step?: number; next?: number; over?: number; tg?: number }): Spiral {
  const s = copy(s0);
  const x = slotOf(s, id);
  if (!x || !o.timed) return s;
  x.missed = !o.clean;
  if (o.step !== undefined && o.step > 0) x.step = o.step;
  x.next = o.next;
  const t = x.tgt?.[o.spec];
  if (o.clean && o.over !== undefined && t?.v !== x.visits) x.tgt = { ...x.tgt, [o.spec]: { n: (t?.n ?? 0) + 1, v: x.visits, over: o.over, ...(o.tg !== undefined ? { tg: o.tg } : {}) } };
  return s;
}

/** The coach moved slot `id` on to another of its items (the other hand, hands together: `spec`): a return picks up there,
 *  at that item's own start — never back on the item just finished. */
export function spiralItem(s0: Spiral, id: string, spec: number): Spiral {
  const s = copy(s0);
  const x = slotOf(s, id);
  if (!x || x.done || x.spec === spec) return s;
  x.spec = spec;
  x.at = undefined;
  x.next = undefined;
  x.step = undefined;
  x.missed = false;
  return s;
}

/** A miss on slot `id` that the spiral's own take path never saw (a weak-spot revisit is no 'main' take): where the slot
 *  left off is no higher than the tempo the coach would drop to after that miss, and it is marked missed — so the return
 *  to it (later in the rotation, the same session) never opens above the missed take (the I4 rule). */
export function spiralMissed(s0: Spiral, id: string, leftAt: number, npb: number, spec?: number): Spiral {
  const s = copy(s0);
  const x = slotOf(s, id);
  // (the item the slot stands on: a miss on another item of the key — its minor arpeggio at ♩42 — says nothing of this one)
  if (!x || (spec !== undefined && x.spec !== undefined && x.spec !== spec)) return s;
  x.at = Math.min(x.at ?? leftAt, leftAt);
  x.npb = npb;
  x.next = undefined;
  x.missed = true;
  return s;
}

/** A missed challenge on slot `id` costs nothing, but the return never opens at or over it: at most `most` (just under it). The climb's
 *  own next tempo stands when it is under that (a whole drop from the challenge had taken it down: 57 clean, 63 next, a try at 64
 *  missed, back at 59). */
export function spiralUnder(s0: Spiral, id: string, most: number, spec: number): Spiral {
  const s = copy(s0);
  const x = slotOf(s, id);
  if (x && (x.spec ?? 0) === spec && x.next !== undefined && x.next > most) x.next = Math.max(most, Math.round(x.at ?? 0));
  return s;
}

/** A clean challenge on slot `id` (owner 2026-12-10, rec 1): where that slot left off is the challenge's tempo — the
 *  return still comes back a notch under it. `spec`: the item challenged — a slot already on its next item keeps its place. */
export function spiralChallenge(s0: Spiral, id: string, at: number, npb: number, spec?: number): Spiral {
  const s = copy(s0);
  const x = slotOf(s, id);
  if (!x || (spec !== undefined && x.spec !== undefined && x.spec !== spec)) return s;
  x.at = Math.max(x.at ?? 0, at);
  x.npb = npb;
  x.missed = false;
  return s;
}

/** Which slots may be played now (the key axis: a harmonised rung waits for the scale's A-3; a rung finished today is out). */
export type SlotOk = (id: string) => boolean;
const always: SlotOk = () => true;

export interface SpiralMove {
  s: Spiral;
  /** The slot to play next when the visit ended (another slot), else null (stay). */
  move: string | null;
  /** The tempo a return starts at (a notch under where that slot left), when it was played before. */
  at?: number;
  spec?: number;
}

/** Fill the set up to its size with slots waiting (not done, not in the set), in order. */
function refill(s: Spiral, ok: SlotOk = always): void {
  s.set = s.set.filter((id) => !slotOf(s, id)?.done && (id === s.cur || ok(id)));
  for (const x of s.slots) {
    if (s.set.length >= s.size) break;
    if (!x.done && !s.set.includes(x.id) && ok(x.id)) s.set.push(x.id);
  }
}

/** The next slot of the set after `id` (wrapping), never `id` itself while another is open. */
function nextOf(s: Spiral, id: string, ok: SlotOk = always): string | null {
  const open = s.set.filter((x) => !slotOf(s, x)?.done && (x === id || ok(x)));
  if (!open.length) return null;
  const i = open.indexOf(id);
  for (let k = 1; k <= open.length; k++) {
    const c = open[(Math.max(i, -1) + k) % open.length];
    if (c !== id) return c;
  }
  return null;
}

function moveTo(s: Spiral, id: string): SpiralMove {
  const x = slotOf(s, id)!;
  x.visits++;
  s.cur = id;
  s.visitTakes = 0;
  s.visitClean = 0;
  const at = slotReturnBpm(x);
  return { s, move: id, ...(at !== undefined ? { at } : {}), ...(x.spec !== undefined ? { spec: x.spec } : {}) };
}

/**
 * After a take on the current slot: the slot's record, and whether the visit ends (the next slot and where it resumes).
 * `timed`: a pulsed take (free time and quarters never count toward acquiring, SPIRAL D1).
 */
export function spiralTake(s0: Spiral, clean: boolean, timed: boolean, at: number, npb: number, spec: number, ok: SlotOk = always): SpiralMove {
  const s = copy(s0);
  refill(s, ok);
  const x = slotOf(s, s.cur);
  if (!x) return { s, move: null };
  x.takes++;
  s.visitTakes++;
  if (timed) {
    x.at = at;
    x.npb = npb;
    x.spec = spec;
  }
  if (clean && timed) {
    x.clean++;
    s.visitClean++;
  }
  if (!x.acq) {
    // blocked until acquired; then the visit ends (the rotation starts)
    if (x.clean < (s.acquire ?? ACQUIRE_CLEAN)) return { s, move: null };
    x.acq = true;
  } else if (s.visitTakes < (s.visit ?? VISIT_TAKES) || (!clean && s.visitTakes < (s.visit ?? VISIT_TAKES) + VISIT_EXTRA)) return { s, move: null };
  const nx = nextOf(s, s.cur, ok);
  return nx ? moveTo(s, nx) : { s, move: null };
}

const copy = (s0: Spiral): Spiral => ({ ...s0, slots: s0.slots.map((x) => ({ ...x })), set: [...s0.set] });

/**
 * The key axis (SPEC-SPIRAL-PRACTICE §3): a rung's coordination stages are its blocked first exposure; reaching its speed
 * stage acquires it, and the visit's takes count from there (3 at speed, as on the topic axis).
 */
export function spiralAcquire(s0: Spiral, id: string): Spiral {
  const x0 = slotOf(s0, id);
  if (!x0 || x0.acq) return s0;
  const s = copy(s0);
  slotOf(s, id)!.acq = true;
  if (s.cur === id) {
    s.visitTakes = 0;
    s.visitClean = 0;
  }
  return s;
}

/** The visit ends by the coach's own rule (a coordination stage's minute budget): the next open slot of the set, or null. */
export function spiralLeave(s0: Spiral, ok: SlotOk = always): SpiralMove {
  const s = copy(s0);
  refill(s, ok);
  const nx = nextOf(s, s.cur, ok);
  return nx ? moveTo(s, nx) : { s, move: null };
}

/** A slot passed (the coach's rule): it leaves the rotation, the next waiting slot joins; the next slot to play. */
export function spiralDone(s0: Spiral, id: string, ok: SlotOk = always): SpiralMove {
  const s = copy(s0);
  const x = slotOf(s, id);
  if (x) x.done = true;
  const before = s.set.filter((v) => v !== id);
  const at = s0.set.indexOf(id);
  refill(s, ok);
  if (s.cur !== id) return { s, move: null };
  // the slot after it in the old order, else the first open one
  const open = (v: string) => !slotOf(s, v)?.done && ok(v);
  const nx = before.find((v, i) => i >= at && open(v)) ?? s.set.find(open);
  return nx ? moveTo(s, nx) : { s, move: null };
}

/**
 * Keys with distinct material (owner 2026-12-05: whole-tone has 2 transpositions, diminished 3, augmented 4, chromatic 1):
 * when every key plays an exact transposition of the first key's pitch-class set and that set repeats every d semitones
 * (d dividing 12), only the first key of each class mod d stays (the order given is kept). Material that is not an exact
 * transposition from key to key (a line whose register choices change its notes) keeps every key. `pcsOf(k)`: the pitch
 * classes key k's exercise plays.
 */
export function distinctKeys(keys: number[], pcsOf: (k: number) => number[]): number[] {
  if (keys.length < 2) return keys;
  const pc = (p: number) => ((p % 12) + 12) % 12;
  const setOf = (ps: number[]) => [...new Set(ps.map(pc))].sort((a, b) => a - b).join(',');
  const k0 = keys[0];
  const p0 = pcsOf(k0);
  const at = (t: number) => setOf(p0.map((p) => p + t));
  if (!keys.every((k) => setOf(pcsOf(k)) === at(k - k0))) return keys;
  const d = [1, 2, 3, 4, 6].find((t) => at(t) === at(0)) ?? 12;
  if (d === 12) return keys;
  const seen = new Set<number>();
  return keys.filter((k) => {
    const cls = pc(k - k0) % d;
    if (seen.has(cls)) return false;
    seen.add(cls);
    return true;
  });
}
