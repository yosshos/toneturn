// The task brief (owner 2026-11-24): "make sure there is ALWAYS a short explanation first — everywhere, certainly in the
// level test — unless an exercise is meant to test reading." Hebrew narration is never spoken (the narrator types the line
// and pauses ≤ 3.2 s), so an instruction that only travels in the narrator's line is gone before a slow reader has it.
//
// The rule, shared by every timed flow (level test, coach, drill runs, workout blocks):
//   - whenever the TASK KIND changes — another section, family, level, kind of exercise, hand, or mode (play / read /
//     ear) — the take waits on a short brief (what to do, hands, tempo / meter) and its count-in starts only on Ready
//     (a tap, a key, or a note on MIDI);
//   - a kind already briefed in this run, and every repeat of the same kind (another key, again, slower, the next tempo
//     step), keeps flowing hands-free as before;
//   - a reading item still gets its brief (what is being tested); its material may stay hidden until Ready only where
//     the test design asks for a cold read (`cold`) — WHAT the task is is never hidden.
// Pure (no React).

import { defaultChannel, notationHidden } from './channel';
import type { Drill, DrillSpec } from './types';

type T2 = { en: string; he: string };

/** How the task is answered: from the score, at sight, by ear, or from memory (the notation faded). */
export type TaskMode = 'play' | 'read' | 'ear' | 'memory';

/** A faded view (SPEC-EAR-AND-READING §8a): the rhythm only (a staff take of an item closed here), or nothing (the memory
 *  mode). The old name-only fade is the chord-name mode (SPEC-PRESENTATION-MODES §1.2: NameCard). */
export type MemoryFade = 'rhythm' | 'none';
/** Owner 2026-12-14: what each faded view shows, said with the task (the take's brief and the faded card alike). */
export const MEMORY_SHOWN: Record<MemoryFade, T2> = {
  rhythm: { en: 'rhythm shown', he: 'המקצב מוצג' },
  none: { en: 'no notation', he: 'בלי תווים' },
};
export const MEMORY_PLAY: T2 = { en: 'Play from memory:', he: 'לנגן מהזיכרון:' };
/** The instruction of a faded view: "Play from memory: C major scale · rhythm shown". */
export const memoryWhat = (fade: MemoryFade, title: T2): T2 => ({ en: `${MEMORY_PLAY.en} ${title.en} · ${MEMORY_SHOWN[fade].en}`, he: `${MEMORY_PLAY.he} ${title.he} · ${MEMORY_SHOWN[fade].he}` });

export interface TaskCtx {
  /** The section / block the task belongs to (the level test's section, a workout block). */
  section?: string;
  /** The level the item comes from (a new level of the same family is a new task). */
  level?: string;
  /** The mode when the caller knows it (the level test's reading / ear sections, its channel checks). */
  mode?: TaskMode;
  /** Mode 'memory': what the faded view shows (default: nothing). */
  fade?: MemoryFade;
  /** The take's tempo (♩, or ♪ on eighth-pulse items); absent = the item's start tempo. */
  bpm?: number;
  /** A free-time take (rubato first): no count-in, no click. */
  free?: boolean;
  /** A cold read: the material stays hidden until Ready (only where the reading test asks for it). */
  cold?: boolean;
  /** SPEC-KEY-SESSION-2 §6: a key-session stage — its code (a new stage is a new task) and its one-line brief. */
  stage?: { code: string; what: T2 };
  /** The note value the take is played in (1 quarters, 2 eighths, 3 triplet eighths, 4 sixteenths). */
  per?: number;
  /** Rule B1: the item played just before (the session's order is dynamic, so the comparison is at run time): a default
   *  it differs on is named on the how line — straight after swing, even notes after dotted, eighths after triplets. */
  prev?: SiblingSpec | null;
  /** Owner 2026-12-06: why the take starts at this tempo, from the player's own data (keyCoach startLine). */
  why?: T2 | null;
  /** SPEC-LH-FOUNDATIONS v0.2 §14.5: the steps this one needs that are not yet clean (needs.ts needsLine), one line. */
  needs?: T2 | null;
}

/** The axes of the previous item that rule B1 compares. */
export type SiblingSpec = Pick<DrillSpec, 'hands'> & Partial<Pick<DrillSpec, 'motion' | 'octaves' | 'perBeat' | 'swing' | 'variant' | 'kind'>>;

export interface TaskBrief {
  /** The task kind (see taskKindOf): a change of it opens the brief. */
  kind: string;
  mode: TaskMode;
  /** Line 1: what to do. */
  what: T2;
  /** Line 2: hands, tempo, meter (or free time / at sight). The card adds "the count-in starts on Ready". */
  how: T2;
  /** The material is hidden until Ready (a cold read); never the brief itself. */
  hideMaterial: boolean;
  /** SPEC-DIAGNOSTIC-FEEDBACK §7.3 (Phase 1b): the variant glyph's axes (piano items), the changed ones in the accent. */
  glyph?: BriefGlyph;
  /** Why it starts at this tempo (the player's own data), under the how line. */
  why?: T2;
  /** A play-along (the app plays all through the take, the player's part shown: a tap-along on a piece): what the app
   *  plays and what the player does, one line (the item's own `listen.ask`). */
  plays?: T2;
  /** SPEC-LH-FOUNDATIONS v0.2 §14.5: "Needs: …" in the optional-line slot. A Comping / Solo step whose Harmony step is
   *  not clean is closed on every browse surface (needs.ts closedSteps, docs/mock-closed-step.html); this line names what it waits for. */
  needs?: T2;
  /** The legend of the marks the board draws (owner rule: every set of marks has a legend): one line under the how line.
   *  A game's brief (engine/gameBrief.ts) carries it; a drill's marks keep their own legend after the take. */
  legend?: T2;
}

/** §7.3 VariantGlyph: RH / LH strips (parallel, contrary, apart, one hand), octave humps, the note group, swing. */
export interface BriefGlyph {
  hands: 'R' | 'L' | 'RL';
  motion?: string;
  octaves?: number;
  per?: number;
  swing?: boolean;
  /** The axes that differ from the item played before (rule B1): drawn in the accent colour. */
  changed: string[];
}

/** The glyph of a piano item, its changed axes against the previous item (the same axis diff as the how line). */
export function glyphOf(s: DrillSpec, prev: SiblingSpec | null | undefined, per?: number): BriefGlyph | undefined {
  if ((s.instrument ?? 'piano') !== 'piano' || !HANDS[s.hands]) return undefined;
  const scaleLike = SCALE_LIKE.test(s.kind);
  const changed: string[] = [];
  if (prev) {
    if (prev.hands !== s.hands) changed.push('hands');
    if (s.hands === 'RL' && prev.hands === 'RL' && (prev.motion ?? 'parallel') !== (s.motion ?? 'parallel')) changed.push('motion');
    if (scaleLike && prev.octaves !== undefined && (prev.octaves ?? 2) !== (s.octaves ?? 2)) changed.push('octaves');
    if ((prev.perBeat ?? 2) !== (s.perBeat ?? 2)) changed.push('per');
    if (!!prev.swing !== !!s.swing) changed.push('swing');
  }
  return {
    hands: s.hands,
    ...(s.hands === 'RL' ? { motion: s.motion ?? 'parallel' } : {}),
    ...(scaleLike ? { octaves: s.octaves ?? 2 } : {}),
    ...(per || s.perBeat ? { per: per ?? s.perBeat } : {}),
    ...(s.swing ? { swing: true } : {}),
    changed,
  };
}

/** The mode of a drill: the caller's word, else its channel (ear families and by-ear drills; reading families). */
export function taskModeOf(drill: Pick<Drill, 'spec'> & Partial<Pick<Drill, 'show' | 'listen' | 'phrase'>>, ctx: TaskCtx = {}): TaskMode {
  if (ctx.mode) return ctx.mode;
  const ch = defaultChannel(drill, undefined);
  return ch === 'ear-fresh' || ch === 'ear-known' ? 'ear' : ch === 'page-sight' ? 'read' : 'play';
}

/** The motion of a spec: only hands together has one ('' for one hand). */
const motionOf = (s: Pick<DrillSpec, 'hands' | 'motion'>): string => (s.hands === 'RL' ? (s.motion ?? 'parallel') : '');
/** The scale / chord type of a spec ('' = the family's default major). */
const typeOf = (s: Pick<DrillSpec, 'scale' | 'minor'>): string => s.scale ?? (s.minor ? 'minor' : '');

/**
 * The task kind: section · family · level · kind of exercise · hands · mode · stage, and (SPEC-DIAGNOSTIC-FEEDBACK B6)
 * motion · octaves · scale type · note value · swing · rhythm variant — a change on any of them inside one level or stage
 * is a new task. The key and the tempo are not part of it.
 */
export function taskKindOf(drill: Pick<Drill, 'spec'> & Partial<Pick<Drill, 'show' | 'listen' | 'phrase'>>, ctx: TaskCtx = {}): string {
  const s = drill.spec;
  return [
    ctx.section ?? '',
    s.instrument ?? 'piano',
    s.family,
    ctx.level ?? '',
    s.kind,
    s.hands,
    taskModeOf(drill, ctx),
    ctx.stage?.code ?? '',
    motionOf(s),
    s.octaves ?? '',
    typeOf(s),
    s.perBeat ?? '',
    s.swing ? 'swing' : '',
    s.variant && s.variant !== 'even' ? s.variant : '',
    // FIXES-FROM-PRACTICE 11: the exercise's pattern (two ostinatos, two held-note patterns of one kind) — another
    // option is another task
    s.option ? `op${s.option}` : '',
  ].join('|');
}

/** The material of a task kind (family · exercise kind · option): what notes it plays, apart from hands, motion and
 *  octaves (taskKindOf's fields 2, 4 and the last). */
const materialOfKind = (k: string): string => {
  const f = k.split('|');
  if (f.length < 5) return '';
  return `${f[2] ?? ''}|${f[4] ?? ''}|${f[f.length - 1] ?? ''}`;
};

/** What the hands do in a task kind: hands · motion · octaves (taskKindOf's fields 5, 8 and 9). */
const shapeOfKind = (k: string): string => {
  const f = k.split('|');
  return `${f[5] ?? ''}|${f[8] ?? ''}|${f[9] ?? ''}`;
};
/**
 * Owner 2026-12-06 (B major key session: both hands, then "you should have played the right hand alone, one octave" —
 * "Toni never said it was right hand only"): a change of what the hands do — another hand, both hands, the motion, the
 * number of octaves — always opens the brief, even back to a variant briefed earlier in the run, and its count-in never
 * starts by itself after a reading pause (Ready, or a note once the brief is armed).
 */
export const shapeChanged = (prev: string | null, next: string): boolean => prev !== null && shapeOfKind(prev) !== shapeOfKind(next);

/**
 * Does the next task open with a brief? Yes when its kind differs from the last task the player played (or saw briefed),
 * and it was not briefed already in this run (`seen`). The first task of a run counts as a change (prev = null), unless
 * the run's own intro was its brief (the caller passes that kind as `prev`). (The take screens ask briefStateOf, which
 * also opens a return that changes the material or what the hands do.)
 */
export function needsBrief(prev: string | null, next: string, seen?: ReadonlySet<string>): boolean {
  if (prev === next) return false;
  return !seen?.has(next);
}

/**
 * The brief a task gets (SPEC-DIAGNOSTIC-FEEDBACK B8): 'open' on a kind not briefed yet in this run (needsBrief), and on
 * any change of hands, motion or octaves (shapeChanged, owner 2026-12-06); 'compact' on another return — a kind briefed
 * earlier in the run but not the last one played; 'none' on a repeat of the same kind.
 */
export function briefStateOf(prev: string | null, next: string, seen?: ReadonlySet<string>): 'open' | 'compact' | 'none' {
  if (prev === next) return 'none';
  // FIXES-FROM-PRACTICE 11 (owner 2026-12-02): a return to other MATERIAL (the LH ostinato 1-5-10 back to 1-5-8-5) is
  // never only a compact line — he kept the previous pattern and was graded wrong. Owner 2026-12-06: nor is a return that
  // changes the hands, the motion or the octaves (this replaces B8's compact line for those).
  if (seen?.has(next) && prev !== null && (materialOfKind(prev) !== materialOfKind(next) || shapeChanged(prev, next))) return 'open';
  return seen?.has(next) ? 'compact' : 'open';
}

/**
 * FIXES-FROM-PRACTICE 18 (owner 2026-12-02): "after the untimed demo and his take it re-read the whole brief and replayed
 * the demo" — the run was opened again (a new block of the daily session for the same exercise) and started from
 * nothing: a new gate and the coach's first-take demo. Briefs and demos are remembered across runs for a while (on this
 * device, in memory): a task kind briefed in the last BRIEF_RECALL_MS flows on, and an item whose demo was heard in that
 * time is not demonstrated again. The level test keeps its own gate (every section is briefed there). Pure (clock passed).
 */
export const BRIEF_RECALL_MS = 15 * 60_000;

/**
 * Owner 2026-12-06 (Q41, "auto count-in"): an open brief in a flowing run starts the take by itself after the reading
 * pause (a timed take counts in, a free-time take opens and listens) — never a wait for Ready. Off while Toni speaks
 * (hold), after Pause, on a brief reopened after a void (noAuto), outside a flowing run, or when the take is blocked.
 * A note or Ready still starts it sooner.
 */
export function briefAutoArmed(o: { autoMs?: number; flowing: boolean; open: boolean; noAuto?: boolean; hold?: boolean; paused?: boolean; blocked?: boolean }): boolean {
  return !!o.autoMs && o.autoMs > 0 && o.flowing && o.open && !o.noAuto && !o.hold && !o.paused && !o.blocked;
}
const briefedAt = new Map<string, number>();
const demoAt = new Map<string, number>();
let lastBriefed: { kind: string; at: number } | null = null;
export function rememberBrief(kind: string, now: number = Date.now()): void {
  briefedAt.set(kind, now);
  lastBriefed = { kind, at: now };
}
/** The kinds briefed in the window, and the last one (the run's `prev`). */
export function recalledBriefs(now: number = Date.now()): { last: string | null; seen: Set<string> } {
  const seen = new Set<string>();
  for (const [k, at] of briefedAt) if (now - at <= BRIEF_RECALL_MS) seen.add(k);
  return { last: lastBriefed && now - lastBriefed.at <= BRIEF_RECALL_MS ? lastBriefed.kind : null, seen };
}
export function rememberDemo(itemId: string, now: number = Date.now()): void {
  demoAt.set(itemId, now);
}
/** The item's demo was heard in the window: the coach does not play it again. */
export function demoHeardRecently(itemId: string, now: number = Date.now()): boolean {
  const at = demoAt.get(itemId);
  return at !== undefined && now - at <= BRIEF_RECALL_MS;
}
/** Tests: forget everything. */
export function forgetBriefs(): void {
  briefedAt.clear();
  demoAt.clear();
  lastBriefed = null;
}

/** A level-test section's mode: its reading section is sight-reading, its ear section by ear, the rest from the drill. */
export function sectionMode(section: string): TaskMode | undefined {
  return section === 'reading' ? 'read' : section === 'ear' ? 'ear' : undefined;
}

const HANDS: Record<string, T2> = {
  R: { en: 'right hand', he: 'יד ימין' },
  L: { en: 'left hand', he: 'יד שמאל' },
  RL: { en: 'hands together', he: 'שתי ידיים' },
};

const MOTION: Record<string, T2> = {
  parallel: { en: 'parallel', he: 'תנועה מקבילה' },
  contrary: { en: 'contrary motion', he: 'תנועה נגדית' },
  third: { en: 'a 3rd apart', he: 'בהפרש טרצה' },
  sixth: { en: 'a 6th apart', he: 'בהפרש סקסטה' },
  tenth: { en: 'a 10th apart', he: 'בהפרש דצימה' },
  formula: { en: 'formula pattern', he: 'תבנית פורמולה' },
};
const OCTS: Record<number, T2> = {
  1: { en: '1 octave', he: 'אוקטבה אחת' },
  2: { en: '2 octaves', he: '2 אוקטבות' },
  3: { en: '3 octaves', he: '3 אוקטבות' },
  4: { en: '4 octaves', he: '4 אוקטבות' },
};
const SPEC_PER: Record<number, T2> = { 1: { en: 'quarters', he: 'רבעים' }, 2: { en: 'eighths', he: 'שמיניות' }, 3: { en: 'triplets', he: 'טריולות' }, 4: { en: 'sixteenths', he: 'שש־עשריות' } };
/** Scale and arpeggio kinds: the ones with a motion and a number of octaves (genScale, genArp, the modes). */
const SCALE_LIKE = /^(scale|mode|arpeggio|arp-)/;

/**
 * Rule B1 (SPEC-DIAGNOSTIC-FEEDBACK §7.1) on the how line: hands together a scale or arpeggio always names its motion —
 * "parallel" too — and its octaves; straight / swung, even notes and the note value are named when a neighbour differs.
 */
export function variantParts(s: DrillSpec, siblings: readonly SiblingSpec[], perOk = true): T2[] {
  const out: T2[] = [];
  const inst = s.instrument ?? 'piano';
  if (inst === 'piano' && SCALE_LIKE.test(s.kind)) {
    if (s.hands === 'RL') out.push(MOTION[s.motion ?? 'parallel'] ?? MOTION.parallel);
    out.push(OCTS[s.octaves ?? 2]);
  } else if (inst === 'piano' && s.hands === 'RL' && siblings.some((x) => x.hands === 'RL' && (x.motion ?? 'parallel') !== (s.motion ?? 'parallel'))) {
    out.push(MOTION[s.motion ?? 'parallel'] ?? MOTION.parallel);
  }
  if (perOk && siblings.some((x) => (x.perBeat ?? 2) !== (s.perBeat ?? 2)) && SPEC_PER[s.perBeat ?? 2]) out.push(SPEC_PER[s.perBeat ?? 2]);
  if (siblings.some((x) => !!x.swing !== !!s.swing)) out.push(s.swing ? { en: 'swing', he: 'סווינג' } : { en: 'straight', he: 'ישר' });
  if (siblings.some((x) => (x.variant ?? 'even') !== (s.variant ?? 'even')) && (s.variant ?? 'even') === 'even') out.push({ en: 'even notes', he: 'צלילים שווים' });
  return out;
}

/** A reading item's title that already says so ("Sight-reading: …", "Unseen: …", "קריאה מהדף: …"): the brief's own
 *  "Sight-read:" replaces it, never repeats it (owner 2026-12-11: "Sight-read: Sight-reading: …"). */
const READ_PREFIX_EN = /^(?:sight[- ]read(?:ing)?|unseen|at sight):\s*/i;
const READ_PREFIX_HE = /^קריאה מהדף:\s*/;

/** A hand a drill title ends with ("… · יד ימין", "… · RH"): the how line names the hands, so the what line drops it
 *  (owner walk 2026-12-19: "· יד ימין · יד ימין · בקצב חופשי"; the one place that says the hands is line 2). */
const TITLE_HAND_HE = /\s*[·•]\s*(?:יד ימין|יד שמאל|שתי ידיים)\s*$/;
const TITLE_HAND_EN = /\s*[·•]\s*(?:RH|LH|right hand|left hand|hands together|both hands)\s*$/i;

/** What a short phrase of a title or the how line says (hands, octaves, motion, note value, feel), or null. The brief
 *  says each once (coordinator 2026-12-22, level test walk: "תנועה מקבילה · 3 אוק׳ · ידיים יחד · שתי ידיים · תנועה
 *  מקבילה · 3 אוקטבות"): a title phrase the how line also says is dropped; the how line is where it lives. */
export function briefMeaning(seg: string): 'hands' | 'octaves' | 'motion' | 'per' | 'feel' | 'number' | null {
  const x = seg.trim().replace(/[.,;:]+$/, '');
  if (/^\d+$/.test(x)) return 'number';
  if (/^(?:יד ימין|יד שמאל|שתי ידיים|ידיים יחד|ידיים נפרדות|כל יד לחוד|RH|LH|HT|HS|right hand|left hand|hands together|both hands|hands separately|hands apart)$/i.test(x)) return 'hands';
  if (/^(?:\d+\s*(?:אוק['׳]?|אוקטבות|אוקטבה|oct\.?|octaves?)|אוקטבה אחת|שתי אוקטבות|one octave|two octaves)$/i.test(x)) return 'octaves';
  if (/^(?:תנועה (?:מקבילה|נגדית)|parallel(?: motion)?|contrary(?: motion)?|in contrary motion|in parallel|בהפרש (?:טרצה|סקסטה|דצימה)|a (?:3rd|6th|10th) apart|תבנית פורמולה|formula pattern)$/i.test(x)) return 'motion';
  if (/^(?:ב?(?:רבעים|שמיניות|טריולות|חצאים|שש־עשריות)|(?:in )?(?:quarters|eighths|triplets|half notes|sixteenths))$/i.test(x)) return 'per';
  if (/^(?:סווינג|ישר|swing|straight)$/i.test(x)) return 'feel';
  return null;
}

/** A brief line's phrases: split on its " · " outside brackets (a list in brackets is one phrase). */
export function briefPhrases(line: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let cur = '';
  for (const ch of line) {
    if (ch === '(' || ch === '[') depth++;
    if (ch === ')' || ch === ']') depth = Math.max(0, depth - 1);
    if (depth === 0 && (ch === '·' || ch === '•')) {
      out.push(cur.trim());
      cur = '';
    } else cur += ch;
  }
  out.push(cur.trim());
  return out.filter(Boolean);
}

/** A title less every phrase the how line says, and any bare number (a variant's index says nothing to the player). */
function titleLessSaid(title: string, how: string[]): string {
  const said = new Set(how.map(briefMeaning).filter((m) => m !== null));
  const same = new Set(how.map((h) => h.trim().toLowerCase()));
  const segs = briefPhrases(title);
  const kept = segs.filter((g, i) => {
    const m = briefMeaning(g);
    return i === 0 || (!same.has(g.trim().toLowerCase()) && (!m || (m !== 'number' && !said.has(m))));
  });
  return kept.join(' · ');
}

/** The hands line of a piano item (a guitar, a bass or a kit has no "hand" choice in the item; a sung item has none) or none. */
function pianoHandsOf(drill: Drill): T2 | undefined {
  return (drill.spec.instrument ?? 'piano') === 'piano' && !drill.sung ? HANDS[drill.spec.hands] : undefined;
}

/** The brief of a task: two short lines (Hebrew and English), the kind, and whether the material waits for Ready. */
export function taskBriefOf(drill: Drill, ctx: TaskCtx = {}): TaskBrief {
  const mode = taskModeOf(drill, ctx);
  // (a piano item's hands are said on line 2; a title ending in them is not said twice)
  const t0 = drill.title;
  const hands = pianoHandsOf(drill);
  const title: T2 = hands ? { en: t0.en.replace(TITLE_HAND_EN, ''), he: t0.he.replace(TITLE_HAND_HE, '') } : t0;
  let what: T2 =
    mode === 'read'
      ? { en: `Sight-read: ${title.en.replace(READ_PREFIX_EN, '')}`, he: `קריאה מהדף: ${title.he.replace(READ_PREFIX_HE, '')}` }
      : mode === 'ear'
        ? { en: `By ear: listen, then play it back · ${title.en}`, he: `משמיעה: מקשיבים ומנגנים בחזרה · ${title.he}` }
        : mode === 'memory' && !ctx.stage
          ? memoryWhat(ctx.fade ?? 'none', t0) /* (pinned by fadedViewSweep: the memory line carries the whole title) */
          : ctx.stage
          ? ctx.stage.what
          : { en: `Play: ${title.en}`, he: `לנגן: ${title.he}` };
  const parts: T2[] = [];
  if (hands) parts.push(hands);
  // B7 (rule B1): the variant on the how line — hands together the motion is always named ("parallel" too), the octaves
  // of a scale or arpeggio, and every default a neighbouring item differs on (straight, even notes, the note value)
  parts.push(...variantParts(drill.spec, ctx.prev ? [ctx.prev] : [], !ctx.per && !ctx.free));
  if (ctx.free) parts.push({ en: 'free time, no click', he: 'בקצב חופשי, בלי קליק' });
  else {
    const bpm = Math.round(ctx.bpm ?? drill.startBpm);
    const note = drill.pulse === 8 ? '♪' : '♩';
    // (Hebrew: the tempo is one left-to-right isolate with a no-break space, so a wrapped line never splits ♩ from its number)
    parts.push({ en: `${note} ${bpm}`, he: `⁦${note} ${bpm}⁩` });
    const PER: Record<number, T2> = { 0.5: { en: 'in half notes', he: 'בחצאים' }, 1: { en: 'in quarters', he: 'ברבעים' }, 2: { en: 'in eighths', he: 'בשמיניות' }, 3: { en: 'triplet feel: three notes per beat', he: 'תחושת טריולה: שלושה בפעמה' }, 4: { en: 'in sixteenths', he: 'בשש־עשריות' } };
    if (ctx.per && PER[ctx.per]) parts.push(PER[ctx.per]);
    const meter = drill.meter || 4;
    if (meter !== 4 || drill.pulse === 8) {
      const m = `${meter}/${drill.pulse === 8 ? 8 : 4}`;
      parts.push({ en: m, he: m });
    }
  }
  if (mode === 'read') parts.push({ en: 'you see it once', he: 'רואים פעם אחת' });
  // a coach stage keeps its own line 1: the faded view is said on line 2
  if (mode === 'memory' && ctx.stage) parts.unshift({ en: `from memory, ${MEMORY_SHOWN[ctx.fade ?? 'none'].en}`, he: `מהזיכרון, ${MEMORY_SHOWN[ctx.fade ?? 'none'].he}` });
  // 2026-12-11 screenshot review: a coach stage's line 1 already names the hand and octaves ("Left hand, one octave.");
  // line 2 keeps only what line 1 doesn't say (one message, never the same words twice)
  const said = (l: 'en' | 'he') => what[l].toLowerCase();
  // (the motion stays on line 2 always: owner case A-5 contrary → A-6, B7 "hands together the motion is always named")
  const motion = new Set(Object.values(MOTION).map((m) => m.en));
  const fresh = ctx.stage ? parts.filter((p) => motion.has(p.en) || !said('en').includes(p.en.toLowerCase()) || !said('he').includes(p.he)) : parts;
  // (a title phrase that says what the how line says goes; the how line keeps it: hands, octaves, motion, note value)
  if (!ctx.stage && !(mode === 'memory')) {
    const en = titleLessSaid(what.en, fresh.map((p) => p.en));
    const he = titleLessSaid(what.he, fresh.map((p) => p.he));
    what = { en, he };
  }
  const how: T2 = { en: fresh.map((p) => p.en).join(' · '), he: fresh.map((p) => p.he).join(' · ') };
  const glyph = drill.sung ? undefined : glyphOf(drill.spec, ctx.prev, ctx.per);
  // a play-along: the app plays through the whole take (no call-and-response windows) while the player's part is shown
  const plays = drill.listen && !drill.listen.windows.length && !notationHidden(drill) ? drill.listen.ask : undefined;
  return { kind: taskKindOf(drill, ctx), mode, what, how, hideMaterial: mode === 'read' && !!ctx.cold, ...(glyph ? { glyph } : {}), ...(plays ? { plays: { en: plays.en, he: plays.he } } : {}), ...(ctx.why && !ctx.free ? { why: { en: ctx.why.en, he: ctx.why.he } } : {}), ...(ctx.needs ? { needs: { en: ctx.needs.en, he: ctx.needs.he } } : {}) };
}
