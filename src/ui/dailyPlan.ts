// The new daily workout's plan for Today (docs/BUILD-DA-SLICE-1.md): the pure allocation (engine/dailyAllocation.ts)
// turned into the workout's blocks, every pick through the one offer gate (engine/offer/gate.ts, PM v12.7 §15). The
// classic workout (workout2.suggestWorkout) stays the fallback: Settings → "Classic daily workout".

import type { CourseId } from '../engine/courses';
import type { Block, BlockTarget } from '../engine/workout2';
import type { DrillSettings, ItemState } from '../engine/drills/types';
import type { Settings } from '../storage/progress';
import type { FamilyDef } from '../engine/drills/generate';
import { families, currentLevel } from '../engine/drills/plan';
import { keyMatrix, cellKey, type MatrixCell } from '../engine/drills/keyMatrix';
import { jazzFirst, ladderRungs, laterRungs, prereqEstablished, rungIdOf, styleRungTier, type LadderInst } from '../engine/drills/keyIndex';
import { COURSE_SECTIONS, sectionOfFamily } from '../engine/courseSections';
import { sectionRanks } from '../engine/sectionRank';
import { lickPool } from '../engine/vocab';
import { focusOf, improvStyleFor } from '../engine/styleFocus';
import { READING_FAMILY, sightForToday, type StoredSight } from '../engine/channelPlan';
import { canOffer, offerFilter, type OfferCtx, type OfferItem, type OfferLearner } from '../engine/offer/gate';
import { conceptStepOf } from '../engine/workout2';
import type { PathView } from '../engine/path';
import {
  allocate,
  axesOf,
  belowMinimum,
  daSupported,
  daysLeftOf,
  doseQuota,
  dosesOwed,
  lagOf,
  paceOf,
  pickCells,
  recommendedMinimum,
  sessionOrder,
  styleGroupOf,
  weekCover,
  weekStartOf,
  weeklyCountOf,
  type CandCell,
  type CoverLog,
  type Pace,
  type StyleGroup,
} from '../engine/dailyAllocation';
import { matrixInst, matrixTierOf, dayKeyIfKept } from './todayTech';

const COVER_KEY = 'toneturn.daCover';
export function loadCover(): CoverLog {
  try {
    return JSON.parse(localStorage.getItem(COVER_KEY) ?? '{}') ?? {};
  } catch {
    return {};
  }
}
export function saveCover(c: CoverLog): void {
  try {
    localStorage.setItem(COVER_KEY, JSON.stringify(c));
  } catch {
    /* fine: the plan still builds without the week's record */
  }
}

/** The new daily workout is on unless the learner chose the classic one (and the course is one the slice plans). */
export const daOn = (s: Pick<Settings, 'dailyPlan'>, course: CourseId | string | undefined): boolean => s.dailyPlan !== 'classic' && daSupported(course);

export interface DaPlan {
  blocks: Block[];
  pace: Pace;
  group: StyleGroup;
  /** Today's areas (section ids) in session order, and the coverable areas waiting for a later day. */
  axes: string[];
  waiting: string[];
  /** The plan is below the course's recommended minimum (DA §5.4): the minimum line shows. */
  below: boolean;
  minimum: { sessions: number; minutes: number };
  /** Nothing to measure without input (no MIDI, no microphone): the status says so. */
  noInput: boolean;
}

interface Ctx {
  s: Settings;
  ds: DrillSettings;
  items: Record<string, ItemState>;
  course: CourseId;
  day: string;
  T: number;
  reviewsDue: number;
  view: PathView;
  /** MIDI connected now (Touch is measured with MIDI only). */
  midi: boolean;
  /** Any input that can measure playing (MIDI or the microphone). */
  input: boolean;
  cover?: CoverLog;
}

/** An area's name for the screens (the course section's name). */
export function axisName(course: CourseId | string | undefined, axis: string, lang: 'en' | 'he'): string {
  if (axis === 'repertoire') return lang === 'he' ? 'רפרטואר' : 'Repertoire';
  return COURSE_SECTIONS[course as CourseId]?.find((x) => x.id === axis)?.name[lang] ?? axis;
}

const CHAIN_INSTS: Record<string, LadderInst> = { keys: 'piano', guitar: 'guitar', bass: 'bass' };

/**
 * The offer learner for the active course (PM §15.2, interim OG-2): the ceiling of every area is today's single tier per
 * instrument (matrixTierOf), on top of the existing floors (the rung's opening tier, styleRungTier, the *_FROM_TIER
 * variants, all kept in the matrix shape); the default chain reaches one tier down; every edge is met only by the
 * source item's own evidence (its closed state in this key or 2 other keys).
 */
export function daLearner(c: Pick<Ctx, 's' | 'ds' | 'items' | 'course'>, opts: { jazz: boolean; tier: number; fams: FamilyDef[] }): { learner: OfferLearner; areaTier: Record<string, number | null> } {
  const inst = CHAIN_INSTS[c.course] ?? 'piano';
  const secs = COURSE_SECTIONS[c.course] ?? [];
  const ranks = sectionRanks(c.course, secs, c.items, 'en');
  const areaTier: Record<string, number | null> = {};
  for (const r of ranks) areaTier[r.id] = r.started && r.tier >= 0 ? r.tier : null;
  // the rungs of the ladder by id, both rows (their opening tier = the interim content tier)
  const rungs = new Map<string, { min: number; jazz?: boolean; fam: string; id: string }>();
  for (const g of ['major', 'minor'] as const) for (const r of [...ladderRungs(g, inst), ...laterRungs(g, inst)]) if (!rungs.has(rungIdOf(r))) rungs.set(rungIdOf(r), { min: r.min, ...(r.jazz ? { jazz: true } : {}), fam: r.fam, id: r.id });
  const famLevels = new Map(opts.fams.map((f) => [f.id as string, f.levels]));
  const byFamId = new Map([...rungs.values()].map((x) => [`${x.fam}|${x.id}`, x]));
  const levelTier = (fam: string, id: string): number => {
    const r = byFamId.get(`${fam}|${id}`);
    if (r) return Math.max(0, r.min - (r.jazz && opts.jazz && r.min <= 5 ? 1 : 0));
    const l = famLevels.get(fam)?.find((x) => x.id === id);
    return l ? styleRungTier(l) : 0;
  };
  const areaOfFam = (fam: string): string => (fam === 'licks' ? 'improv' : sectionOfFamily(c.course, fam)?.id ?? 'technique');
  const areas: OfferLearner['areas'] = {};
  for (const sec of secs) areas[sec.id] = { level: areaTier[sec.id] ?? null, placed: null, ceiling: opts.tier };
  let touched: Map<string, boolean> | null = null;
  const learner: OfferLearner = {
    course: c.course,
    areas,
    items: c.items,
    ticked: new Set(),
    available: () => true,
    memo: new Map(),
    tierOf: (it: OfferItem) => (it.kind === 'rung' || it.kind === 'level' ? levelTier(it.fam, it.levelId) : it.kind === 'lick' ? Math.max(0, (it.level ?? 1)) : 0),
    areaOf: (it: OfferItem) => (it.kind === 'rung' || it.kind === 'level' ? areaOfFam(it.fam) : it.kind === 'lick' ? 'improv' : ''),
    // §15.3.1 default chain: the nearest lower level of the family that exists, with tier ≥ this one's − 1
    chainOf: (it: OfferItem) => {
      if (it.kind !== 'rung' && it.kind !== 'level') return null;
      const ls = famLevels.get(it.fam);
      if (!ls) return null;
      const at = ls.findIndex((l) => l.id === it.levelId);
      if (at <= 0) return null;
      const t = levelTier(it.fam, it.levelId);
      for (let j = at - 1; j >= 0; j--) {
        const tj = levelTier(it.fam, ls[j].id);
        if (tj < t - 1) return null;
        return { node: `tech:${ls[j].id}`, tier: tj };
      }
      return null;
    },
    closedIn: (k, src) => prereqEstablished(opts.fams, k, { fam: src.fam, id: src.id, ...(src.pick ? { pick: (sp) => new RegExp(src.pick!).test(String((sp as { kind?: string }).kind ?? '')) } : {}) }, c.items),
    touched: (fam) => {
      touched ??= new Map();
      let v = touched.get(fam);
      if (v === undefined) touched.set(fam, (v = Object.values(c.items).some((x) => x && x.cleanBpm > 0 && x.itemId.startsWith(`${fam}:`))));
      return v;
    },
  };
  return { learner, areaTier };
}

/** A matrix cell as an offer item (a rung in a key; block G's library licks as licks, own captured licks exempt). */
export function cellItem(cell: MatrixCell, inst: LadderInst, licks: { id: string; level: number; own?: boolean }[]): OfferItem {
  if (cell.block === 'G') {
    const id = cell.rung.replace(/^lick-/, '');
    const l = licks.find((x) => x.id === id);
    return { kind: 'lick', id, key: cell.root, level: l?.level ?? 1, ...(l?.own ? { own: true } : {}) };
  }
  const k = cell.rung.indexOf(':');
  const tag = k > 0 ? cell.rung.slice(0, k) : undefined;
  const id = k > 0 ? cell.rung.slice(k + 1) : cell.rung;
  const fam = String((cell.level.specs[0] as { family?: string } | undefined)?.family ?? id.replace(/-\d+$/, ''));
  return { kind: 'rung', inst, fam, levelId: id, root: cell.root, group: cell.group, ...(tag ? { tag } : {}) };
}

/** The area a matrix cell serves (its family's course section; block G licks → Improvisation, R → By ear). */
export function cellAxis(course: CourseId, cell: MatrixCell): string {
  if (cell.block === 'G') return 'improv';
  if (cell.block === 'R') return 'byear';
  const fam = String((cell.level.specs[0] as { family?: string } | undefined)?.family ?? '');
  return sectionOfFamily(course, fam)?.id ?? (cell.block === 'H' ? (course === 'keys' ? 'comping' : course === 'guitar' ? 'rhythm' : 'groove') : cell.block === 'E' ? (course === 'bass' ? 'lines' : 'harmony') : 'technique');
}

const DOSE_FAMILY: Record<'time' | 'touch', string> = { time: 'k-rhythm', touch: 'control' };
const WARM_ROTATION: Record<string, string[]> = { keys: ['harmony', 'comping'], guitar: ['harmony', 'rhythm'], bass: ['lines', 'groove'] };

/** The new daily workout's blocks for today (null when the course is not one the slice plans). */
export function daPlan(c: Ctx): DaPlan | null {
  const inst = matrixInst(c.ds.instrument);
  const want = CHAIN_INSTS[c.course];
  if (!daSupported(c.course) || !inst || inst !== want) return null;
  const focus = focusOf(c.s, c.course);
  const group = styleGroupOf(focus.main);
  const also = (focus.also ?? []).map(styleGroupOf);
  const pace = paceOf(c.s.pace, c.course, group, { dailyMinutes: c.s.dailyMinutes, practiceDays: c.s.practiceDays });
  const T = Math.max(5, Math.min(180, Math.round(c.T)));
  const fams = families(inst);
  const tier = matrixTierOf(c.s, c.ds, c.items);
  const jazz = jazzFirst({ focus });
  const licks = inst === 'piano' ? lickPool(c.items, c.s.lickBook) : [];
  const cells = keyMatrix(fams, tier, c.items, { jazz: c.ds.emphasis === 'jazz', day: c.day, instrument: inst, ...(inst === 'piano' ? { licks } : {}), focus });
  const { learner, areaTier } = daLearner(c, { jazz, tier, fams });
  const ctx = (selector: string, mode: OfferCtx['mode'] = 'plan'): OfferCtx => ({ selector, mode, course: c.course, day: c.day });
  // every cell through the gate: open cells in 'plan', closed cells due for review are E4 ('retained')
  const cands: CandCell[] = cells.map((cell) => {
    const item = cellItem(cell, inst, licks);
    // cells already entered (started or closed: due reviews) pass (review decision); new cells face the whole gate
    const v = canOffer(item, learner, ctx('da.coverage', cell.need.s > 0 ? 'retained' : 'plan'));
    // (0) availability: a style rung of a style outside the focus ("rest": exposure only) is not the plan's pick
    const restStyle = cell.block === 'H' && cell.tier === 'rest';
    return { key: cellKey(cell), axis: cellAxis(c.course, cell), rung: cell.rung, root: cell.root, group: cell.group, i: cell.i, offered: v.ok && !restStyle, s: cell.need.s, share: cell.need.share, last: cell.need.last, minutes: cell.minutes, ...(cell.need.cool ? { cool: true } : {}), ...(cell.need.due ? { due: cell.need.due } : {}) };
  });
  const cellsByKey = new Map(cells.map((x) => [cellKey(x), x]));
  const week = dayKeyIfKept(inst, `${c.day}T12:00:00`);
  const axes = axesOf(c.course, group, also);
  const lag = lagOf(Object.fromEntries(axes.map((a) => [a.id, areaTier[a.id] ?? null])));
  // the sight dose (DA §7): today's one fresh reading item; the area is coverable only with one
  const sight = sightForToday((c.s as { sightDose?: StoredSight | null }).sightDose, { instrument: inst, items: c.items, order: c.ds.keyOrder, start: c.s.drillStart?.[READING_FAMILY[inst]], key: week ? (week.group === 'minor' ? (week.root + 3) % 12 : week.root) : null, day: c.day });
  const sightOk = !!sight && !sight.done && canOffer({ kind: 'level', fam: READING_FAMILY[inst], levelId: String(sight.drill.spec.kind ?? 'read'), key: sight.drill.spec.key }, learner, ctx('dose.sight')).ok;
  const coverable = (id: string, host: string): boolean => {
    if (!c.input) return false;
    if (host === 'matrix') return cands.some((x) => x.axis === id && x.offered && !x.cool && x.s < 2);
    if (host === 'sight') return sightOk;
    if (host === 'improv') return true;
    if (host === 'repertoire') return true;
    return false;
  };
  const log = c.cover ?? loadCover();
  const wc = weekCover(log, c.course, c.day);
  const count = weeklyCountOf(c.course, group, pace);
  const wk = Math.floor(Date.parse(`${weekStartOf(c.day)}T12:00:00Z`) / (7 * 86400000));
  const quota = doseQuota(c.course, group, pace.sessions, pace.minutes, wk);
  const owed = dosesOwed(log, c.course, c.day, quota);
  // a dose is owed only from area level 3 (Touch: with MIDI); its levels are the family's gated levels up to the current one
  const doseLevels = (kind: 'time' | 'touch'): string[] => {
    const f = fams.find((x) => x.id === DOSE_FAMILY[kind]);
    if (!f) return [];
    const cur = currentLevel(f, c.items, c.ds.keyOrder);
    const upTo = f.levels.slice(0, f.levels.indexOf(cur) + 1);
    return offerFilter(upTo, (l) => ({ kind: 'level', fam: f.id, levelId: l.id }), learner, ctx('da.dose')).map((l) => l.id);
  };
  const timeLv = c.course === 'keys' && (areaTier.time ?? -1) >= 3 && owed.time ? doseLevels('time') : [];
  const touchLv = c.course === 'keys' && c.midi && (areaTier.tone ?? -1) >= 3 && owed.touch ? doseLevels('touch') : [];
  const concept = (c.s.pathMode ?? 'guide') === 'guide' ? conceptStepOf(c.view) : null;
  const alloc = allocate({
    T,
    axes: axes.filter((a) => !a.dose).map((a) => ({ id: a.id, share: a.share, floor: a.floor, coverable: coverable(a.id, a.host), lag: lag[a.id] ?? 0, weekDone: wc.done[a.id] ?? 0, daysSince: wc.since[a.id] ?? 14 })),
    weeklyCount: count,
    daysLeft: daysLeftOf(log, c.course, c.day, pace.sessions),
    reviewsDue: c.reviewsDue,
    concept: !!concept,
    doses: { time: timeLv.length > 0, touch: touchLv.length > 0, reserved: quota.cls !== 'daily' },
    warmRotation: WARM_ROTATION[c.course],
  });
  const side = ['improv', 'repertoire'];
  const order = sessionOrder(alloc, { side, lag, share: Object.fromEntries(axes.map((a) => [a.id, a.share])) });
  const blocks: Block[] = [];
  const push = (id: string, target: BlockTarget, minutes: number) => {
    if (minutes < 1) return;
    let k = id;
    for (let n = 2; blocks.some((b) => b.id === k); n++) k = `${id}-${n}`;
    blocks.push({ id: k, target, minutes: Math.max(2, Math.round(minutes)) });
  };
  const used = new Set<string>();
  const pick = (axis: string, minutes: number): string[] => {
    const ks = pickCells(cands.filter((x) => !used.has(x.key)), axis, minutes, { weekRoot: week?.root ?? null, weekGroup: week?.group ?? 'major', day: c.day });
    ks.forEach((k) => used.add(k));
    return ks;
  };
  const improvMode = focus.main === 'classical' ? 'repertoire' : 'improv';
  for (const line of order) {
    if (line.kind === 'warm') {
      const ks = pick(line.axis!, 1).slice(0, 1);
      push('da-warm', ks.length ? { kind: 'rubato', cells: ks } : { kind: 'rubato' }, line.minutes);
    } else if (line.kind === 'review') push('da-review', { kind: 'warmup' }, line.minutes);
    else if (line.kind === 'dose-time') push('da-time', { kind: 'family', family: DOSE_FAMILY.time, levels: timeLv, axis: 'time' }, line.minutes);
    else if (line.kind === 'dose-touch') push('da-touch', { kind: 'family', family: DOSE_FAMILY.touch, levels: touchLv, axis: 'tone' }, line.minutes);
    else if (line.kind === 'concept') push('da-concept', { kind: 'path', gated: true }, line.minutes);
    else {
      const ax = axes.find((a) => a.id === line.axis);
      if (!ax) continue;
      if (ax.host === 'sight') push('da-reading', { kind: 'family', family: READING_FAMILY[inst], sight: true, axis: 'reading' }, line.minutes);
      else if (ax.host === 'repertoire') push('da-repertoire', { kind: 'improv', mode: 'repertoire' }, line.minutes);
      else if (ax.host === 'improv' && (line.minutes >= 4 || !cands.some((x) => x.axis === 'improv' && x.offered))) push('da-improv', { kind: 'improv', mode: improvMode, ...(improvMode === 'improv' ? { style: improvStyleFor(c.s, c.course, c.day) } : {}) }, line.minutes);
      else {
        const ks = pick(ax.id, line.minutes);
        const first = ks.length ? cellsByKey.get(ks[0]) : undefined;
        if (first) push(`da-${ax.id}`, { kind: 'rung', rung: first.rung, group: first.group, axis: ax.id, cells: ks }, line.minutes);
      }
    }
  }
  // a segment whose picks came up empty gives its minutes to the largest segment (the plan always sums to T)
  const sum = blocks.reduce((n, b) => n + b.minutes, 0);
  if (blocks.length && sum !== T) {
    const big = blocks.reduce((bi, b, i) => (b.minutes > blocks[bi].minutes ? i : bi), 0);
    blocks[big] = { ...blocks[big], minutes: Math.max(2, blocks[big].minutes + (T - sum)) };
  }
  if (!blocks.length) return null;
  const segAxes = order.filter((l) => l.kind === 'segment').map((l) => l.axis!);
  return { blocks, pace, group, axes: segAxes, waiting: alloc.waiting, below: belowMinimum(c.course, group, pace), minimum: recommendedMinimum(c.course, group), noInput: !c.input };
}

/** The areas a run of the new workout practised (≥ 1 minute of active time in a segment), for the week's record. */
export function practisedAxes(r: { blocks: Block[]; used: Record<string, number> }): string[] {
  const out = new Set<string>();
  for (const b of r.blocks) {
    if ((r.used[b.id] ?? 0) < 60000) continue;
    const t = b.target;
    if (t.kind === 'rung' && t.axis) out.add(t.axis);
    else if (t.kind === 'family' && t.axis) out.add(t.axis === 'time' ? 'dose-time' : t.axis === 'tone' ? 'dose-touch' : t.axis);
    else if (t.kind === 'improv') out.add(t.mode === 'repertoire' ? 'repertoire' : 'improv');
    else if (t.kind === 'rubato' && t.cells?.length) out.add('warm');
  }
  return [...out];
}
