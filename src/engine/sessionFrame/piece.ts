// SPEC-SESSION-FRAME §3.1: the piece adapter. Units = the WRITTEN bars (a played-out repeat is one bar), best = the
// coach's barMastery × target, readiness per session replayed from plan.log (split with sessionsOf, the 2 h rule) and
// checked against planProgress (A2 / A6), today's result from pieceSummary, today's goals from the coach's first task and
// its gate (what opens the next part / raises the run tempo). Pure.

import { balancedGate } from '../piece/balanced';
import { barMastery, maintOf, planProgress, writtenMap, type PlanState, type RepLog } from '../piece/coach';
import type { Piece } from '../piece/score';
import { flowTask, type FlowState, type FlowTask } from '../piece/stages';
import type { GoalSpec, PieceSession, PieceSummaryData, SessionStat } from '../piece/summary';
import { reachedAt, tempoShare } from '../drills/itemStatus';
import { sessionsOf } from '../measureSession';
import { activeMinutes } from '../sessionSummary';
import { capFirst, dayLabel, isNewSession, readiness, unitState, type Bi, type Frame, type FrameGoal, type FrameSession, type FrameToday, type FrameUnit } from './model';

/** At most this many sessions are drawn (§4.3); the numbers and the footer count all of them. */
export const DRAWN_SESSIONS = 30;
/** A replayed last point further than this from planProgress falls back to it (A6). */
export const REPLAY_TOL = 0.005;

const label = (p: Piece, b: number): string => p.bars[b]?.number ?? String(b + 1);
const spanBi = (p: Piece, from: number, to: number): Bi => {
  const a = label(p, from);
  const z = label(p, to);
  return from === to ? { en: `bar ${a}`, he: `תיבה ${a}` } : { en: `bars ${a}–${z}`, he: `תיבות ${a}–${z}` };
};
const wholeOf = (p: Piece, from: number, to: number): boolean => from === 0 && to >= p.bars.length - 1;
const capBi = (b: Bi): Bi => ({ en: capFirst(b.en), he: b.he });

/** The written bars (indexes) of a piece under a plan. */
export function writtenBars(plan: Pick<PlanState, 'bps'>, bars: number): number[] {
  const wm = writtenMap(plan, bars);
  return wm.map((w, b) => (w === b ? b : -1)).filter((b) => b >= 0);
}

/** Written bars that lie in an opened part (a base chunk no longer locked; a later copy opens its written bar). */
export function openedBars(plan: Pick<PlanState, 'chunks' | 'bps'>, bars: number): number[] {
  const wm = writtenMap(plan, bars);
  const out = new Set<number>();
  for (const c of plan.chunks) if ((c.kind === 'chunk' || c.kind === 'spot') && c.status !== 'locked') for (let b = c.from; b <= c.to && b < bars; b++) out.add(wm[b]);
  return [...out].sort((a, b) => a - b);
}

/** A log entry that is evidence of a clean tempo (§3.1): clean, timed, not at the learner's own slower tempo (a missed
 *  challenge is never clean). */
const evidence = (l: RepLog): boolean => l.clean && l.tempo > 0 && l.own !== 'slow';

interface Ev {
  at: string;
  log?: RepLog;
  sid?: string;
  min?: number;
}

const msOfSid = (sid: string | undefined): number | null => {
  // A session id is 's-<ms>' (not a course prefix).
  if (!sid || sid.slice(0, 2) !== 's-') return null;
  const ms = sid.slice(2);
  return /^\d+$/.test(ms) ? Number(ms) : null;
};

/** §3.1: the sessions replayed from the log (and the sessions the stats know without a timed take), oldest first. */
export function replaySessions(plan: PlanState, piece: Piece, o: { stats?: readonly SessionStat[]; current?: PieceSession | null } = {}): { sessions: FrameSession[]; offset: number; minutesAll: number } {
  const n = piece.bars.length;
  const wm = writtenMap(plan, n);
  const own = writtenBars(plan, n);
  const firstLog = plan.log[0]?.at ?? null;
  const evs: Ev[] = plan.log.map((l) => ({ at: l.at, log: l }));
  let offset = 0;
  for (const s of o.stats ?? []) {
    const ms = msOfSid(s.sid);
    if (ms === null) continue;
    // (a trimmed log: the sessions before its first entry keep their numbers, never their lost evidence)
    if (firstLog && plan.log.length >= 2000 && ms < Date.parse(firstLog)) {
      offset++;
      continue;
    }
    evs.push({ at: new Date(ms).toISOString(), sid: s.sid, min: s.minutes });
  }
  const cur = o.current;
  if (cur?.takes.length) for (const t of cur.takes) evs.push({ at: t.at, sid: cur.id });
  const groups = sessionsOf(evs);
  const best = new Array<number>(n).fill(0);
  let done = false;
  const out: FrameSession[] = [];
  let minutesAll = 0;
  groups.forEach((g, k) => {
    for (const e of g) {
      if (!e.log) continue;
      if (e.log.full) done = true;
      if (!evidence(e.log)) continue;
      const from = e.log.from ?? plan.chunks.find((c) => c.id === e.log!.chunk)?.from ?? 0;
      const to = e.log.to ?? plan.chunks.find((c) => c.id === e.log!.chunk)?.to ?? from;
      for (let b = Math.max(0, from); b <= to && b < n; b++) best[wm[b]] = Math.max(best[wm[b]], e.log.tempo);
    }
    const isLast = k === groups.length - 1;
    const sum = own.reduce((a, b) => a + tempoShare(best[b], plan.target), 0);
    const ready = (isLast && plan.done) || (done && plan.done) ? 1 : Math.min(0.99, sum / Math.max(1, own.length));
    const sids = new Set(g.map((e) => e.sid).filter(Boolean));
    let minutes = 0;
    for (const s of o.stats ?? []) if (s.sid && sids.has(s.sid)) minutes += s.minutes;
    if (cur && sids.has(cur.id) && !(o.stats ?? []).some((s) => s.sid === cur.id)) minutes += activeMinutes(cur.activeMs, cur.takes.length);
    minutesAll += minutes;
    out.push({ i: offset + k + 1, at: g[0].at, ready, minutes });
  });
  return { sessions: out, offset, minutesAll };
}

/** The goals a session starts with (stored on SessionStart, so EXIT answers the very goals ENTRY showed): the coach's
 *  first task, then its gate — at most 2. */
export function pieceGoalSpecs(plan: PlanState, flow: FlowState | undefined, piece: Piece): GoalSpec[] {
  const out: GoalSpec[] = [];
  const ft: FlowTask | null = flow ? flowTask(plan, flow, piece) : null;
  const t = ft?.task;
  if (t) out.push({ from: t.from, to: t.to, bpm: ft?.pre || t.spot === 'free' ? null : t.tempo });
  const g = plan.done ? null : balancedGate(plan);
  const last = piece.bars.length - 1;
  const add = (x: GoalSpec) => {
    if (!out.some((y) => y.from === x.from && y.to === x.to && y.bpm === x.bpm)) out.push(x);
  };
  if (g?.k === 'level') add({ from: g.from, to: g.to, bpm: Math.round(g.need) });
  else if (g?.k === 'bar') add({ from: g.bar, to: g.bar, bpm: Math.round(g.need) });
  else if (g?.k === 'tempoNext') add({ from: 0, to: last, bpm: Math.round(g.bpm) });
  return out.slice(0, 2);
}

const goalText = (p: Piece, g: GoalSpec): Bi => {
  const sp = wholeOf(p, g.from, g.to) ? { en: 'the whole piece', he: 'כל היצירה' } : spanBi(p, g.from, g.to);
  const many = g.from !== g.to;
  if (g.bpm === null) return capBi({ en: `${sp.en} clean`, he: `${sp.he} ${wholeOf(p, g.from, g.to) ? 'נקייה' : many ? 'נקיות' : 'נקייה'}` });
  return capBi({ en: `${sp.en} at ♩${g.bpm}`, he: `${sp.he} ב־♩${g.bpm}` });
};

/** EXIT: each goal met / partly met with the value reached (the span's slowest clean tempo), never a bare not-yet. */
function goalOutcome(p: Piece, g: GoalSpec, best: (b: number) => number, untimedClean: (b: number) => boolean, wm: number[]): FrameGoal {
  const bars: number[] = [];
  for (let b = g.from; b <= g.to && b < wm.length; b++) if (!bars.includes(wm[b])) bars.push(wm[b]);
  const bs = bars.map(best);
  const min = bs.length ? Math.min(...bs) : 0;
  // (met = the goal's own tempo reached, never "met" beside a lower value)
  const ok = (v: number) => (g.bpm === null ? v > 0 : v >= g.bpm);
  const met = bs.length > 0 && bs.every(ok);
  const some = bs.some((v) => v > 0) || bars.some(untimedClean);
  const value: Bi | undefined = min > 0 ? { en: `♩${Math.round(min)}`, he: `♩${Math.round(min)}` } : bars.some(untimedClean) ? { en: 'untimed', he: 'בלי טמפו' } : undefined;
  return { text: goalText(p, g), state: met ? 'met' : some ? 'part' : 'todo', ...(value ? { value } : {}) };
}

export interface PieceFrameInput {
  mode: 'entry' | 'exit';
  /** ENTRY: the plan now; EXIT: the plan at the session's end. */
  plan: PlanState;
  piece: Piece;
  title: Bi;
  now: Date;
  /** The piece's finished sessions (StoredPiece.sessions). */
  stats?: readonly SessionStat[];
  /** ENTRY: the stages' state (the first task). */
  flow?: FlowState;
  /** EXIT: the session summed up, its summary, and the coach's next task (the Next line). */
  session?: PieceSession | null;
  summary?: PieceSummaryData | null;
  next?: FlowTask | null;
}

/** §3.1: the frame of a piece session. */
export function pieceFrame(x: PieceFrameInput): Frame {
  const { plan, piece, mode } = x;
  const n = piece.bars.length;
  const T = plan.target;
  const wm = writtenMap(plan, n);
  const own = writtenBars(plan, n);
  const share = barMastery(plan, n);
  const opened = new Set(openedBars(plan, n));
  const bestOf = (b: number) => (plan.done ? T : Math.round(share[b] * T));
  const units: FrameUnit[] = own.map((b) => {
    const best = bestOf(b);
    return { id: String(b), label: label(piece, b), best, target: T, state: plan.done ? 'target' : unitState(best, T, opened.has(b)) };
  });
  const byBar = new Map(own.map((b, i) => [b, units[i]]));
  const cur = mode === 'exit' ? x.session ?? null : null;
  const rep = replaySessions(plan, piece, { stats: x.stats, current: cur });
  let sessions = rep.sessions;
  let replayFallback = false;
  const pp = planProgress(plan, n);
  if (sessions.length) {
    const last = sessions[sessions.length - 1];
    if (Math.abs(last.ready - pp) > REPLAY_TOL) {
      replayFallback = true;
      sessions = [...sessions.slice(0, -1), { ...last, ready: pp }];
    }
    // best-ever: the line never falls (a legacy log's fallback point included)
    let hi = 0;
    sessions = sessions.map((s) => ((hi = Math.max(hi, s.ready)), { ...s, ready: hi }));
  }
  const totals = { sessions: (sessions[sessions.length - 1]?.i ?? 0), minutes: rep.minutesAll };
  const session = mode === 'entry' ? totals.sessions + 1 : Math.max(1, totals.sessions);
  const toLearn = units.filter((u) => u.state === 'none' || u.state === 'learning').length;
  const below = units.filter((u) => u.state === 'clean').length;
  const scope: Bi = { en: `Whole piece at ♩${T}`, he: `כל היצירה ב־♩${T}` };
  const base = {
    module: 'piece' as const,
    mode,
    title: x.title,
    scope,
    target: T,
    layout: { kind: 'bars' as const, per: own.length > 64 ? 20 : 16 },
    sessions: sessions.slice(-DRAWN_SESSIONS),
    totals,
    session,
    left: plan.done ? null : { toLearn, belowTarget: below },
    done: plan.done,
    ...(replayFallback ? { replayFallback } : {}),
  };
  if (mode === 'entry') {
    const ft = x.flow ? flowTask(plan, x.flow, piece) : null;
    const t = ft?.task ?? null;
    if (t) for (let b = t.from; b <= t.to && b < n; b++) {
      const u = byBar.get(wm[b]);
      if (u) u.today = 'focus';
    }
    const first = plan.log.length === 0;
    let planText: Bi | null = null;
    let brief: Bi = { en: 'Untimed first, then with the click.', he: 'קודם בלי טמפו, אחר כך עם קליק.' };
    if (t) {
      const sp = spanBi(piece, t.from, t.to);
      const whole = wholeOf(piece, t.from, t.to);
      const untimed = !!ft?.pre || t.spot === 'free';
      const fresh = [...new Set(Array.from({ length: t.to - t.from + 1 }, (_, i) => wm[t.from + i]))].every((b) => (byBar.get(b)?.best ?? 0) === 0);
      if (first) {
        planText = { en: `First read: ${sp.en}`, he: `קריאה ראשונה: ${sp.he}` };
        brief = { en: 'Untimed. Stopping is fine.', he: 'בלי טמפו. אפשר לעצור.' };
      } else if (t.kind === 'review') {
        planText = { en: `A review run: the whole piece at ♩${t.tempo}`, he: `ריצת חזרה: כל היצירה ב־♩${t.tempo}` };
        brief = { en: 'One run, with the click.', he: 'ריצה אחת, עם קליק.' };
      } else if (t.bps?.orn) {
        // owner 2026-12-13 (ornaments: two marks): the add-ornaments step names the ornaments
        planText = whole ? { en: `The whole piece with the ornaments, ♩${t.tempo}`, he: `כל היצירה עם הקישוטים, ♩${t.tempo}` } : untimed ? capBi({ en: `${sp.en} with the ornaments`, he: `${sp.he} עם הקישוטים` }) : capBi({ en: `${sp.en} with the ornaments, ♩${t.tempo}`, he: `${sp.he} עם הקישוטים, ♩${t.tempo}` });
        if (!untimed) brief = { en: 'With the click.', he: 'עם קליק.' };
      } else if (untimed && fresh) planText = capBi({ en: `${sp.en} new`, he: `${sp.he} ${t.from === t.to ? 'חדשה' : 'חדשות'}` });
      else if (untimed) planText = capBi({ en: `${sp.en}, untimed`, he: `${sp.he}, בלי טמפו` });
      else {
        planText = whole ? { en: `Whole piece to ♩${t.tempo}`, he: `כל היצירה עד ♩${t.tempo}` } : capBi({ en: `${sp.en} to ♩${t.tempo}`, he: `${sp.he} עד ♩${t.tempo}` });
        brief = { en: 'With the click.', he: 'עם קליק.' };
      }
    }
    const specs = pieceGoalSpecs(plan, x.flow, piece);
    // the plan's second step (the gate), when it is not the first task itself: "· then 1–16 to ♩84"
    const g2 = specs[1];
    if (planText && g2 && g2.bpm !== null && !first) {
      const sp = wholeOf(piece, g2.from, g2.to) ? { en: 'the whole piece', he: 'כל היצירה' } : spanBi(piece, g2.from, g2.to);
      planText = { en: `${planText.en} · then ${sp.en.replace(/^bars? /, '')} to ♩${g2.bpm}`, he: `${planText.he} · אחר כך ${sp.he.replace(/^תיבות? /, '')} עד ♩${g2.bpm}` };
    }
    return { ...base, units, plan: planText ? { text: planText, brief } : null, goals: specs.map((g) => ({ text: goalText(piece, g), state: 'todo' as const })), today: null, next: null, takes: null };
  }
  // ---------------------------------------------------------------- EXIT
  const s = x.summary ?? null;
  const start = cur?.start;
  const startShare = start && start.mastery.length === n ? start.mastery : new Array<number>(n).fill(0);
  const startOpened = start?.opened ? new Set(start.opened) : null;
  const t0 = cur?.takes[0]?.at ?? cur?.startedAt ?? null;
  const inSess = (l: RepLog) => !!t0 && Date.parse(l.at) >= Date.parse(t0) - 1;
  const sessLog = plan.log.filter(inSess);
  const cleanPreBars = new Set<number>();
  for (const c of s?.cleanPre ?? []) for (let b = c.from; b <= c.to && b < n; b++) cleanPreBars.add(wm[b]);
  let reached = 0;
  const down: number[] = [];
  for (const b of own) {
    const u = byBar.get(b)!;
    const was = Math.round(startShare[b] * T);
    const wasOpen = startOpened ? startOpened.has(b) : was > 0;
    if (u.best > 0 && was === 0) u.today = 'new';
    else if (u.best > was && was > 0) u.today = 'up';
    else if (u.state === 'learning' && !wasOpen) u.today = 'new';
    else if (cleanPreBars.has(b)) u.today = 'up';
    if (u.state === 'target' && !(was > 0 && reachedAt(was, T))) reached++;
    // §4.2 slower today: played timed, its best clean this session < 0.9 × the record, nothing clean at ≥ 0.95 × it
    if (!u.today && was > 0) {
      // (asked near the record — a run the coach set slower is no regression: only takes at ≥ 0.9 × the record count as
      //  trying it again)
      const timed = sessLog.filter((l) => l.tempo > 0 && (l.from ?? 0) <= b && b <= (l.to ?? -1));
      const cover = timed.filter((l) => l.tempo >= 0.9 * was);
      const cl = timed.filter(evidence).map((l) => l.tempo);
      const bestNow = cl.length ? Math.max(...cl) : 0;
      if (cover.length && bestNow > 0 && bestNow < 0.9 * was && !cl.some((v) => v >= 0.95 * was)) {
        u.today = 'down';
        down.push(b);
      }
    }
  }
  const chalTakes = sessLog.filter((l) => l.chal && l.clean && l.tempo > 0);
  const firstEver = (sessions[sessions.length - 1]?.i ?? 1) === 1;
  let fallback: Bi | null = null;
  if (s) {
    const segs: Bi[] = [];
    const cp = s.cleanPre[0];
    if (cp) segs.push(capBi({ en: `${spanBi(piece, cp.from, cp.to).en} clean, untimed`, he: `${spanBi(piece, cp.from, cp.to).he} ${cp.from === cp.to ? 'נקייה' : 'נקיות'}, בלי טמפו` }));
    const wb = s.weak.find((w) => w.kind === 'bar');
    if (wb && cur) {
      const counts = cur.takes.filter((t) => t.src === 'midi' && t.wrongBars && t.from <= wb.from && wb.from <= t.to).map((t) => {
        let k = 0;
        for (const [bb, c] of Object.entries(t.wrongBars ?? {})) if (wm[Number(bb)] === wb.from || Number(bb) === wb.from) k += c;
        return k;
      });
      if (counts.length >= 2 && counts[counts.length - 1] < counts[0]) {
        const a = counts[counts.length - 1];
        const z = counts[0];
        const bb = spanBi(piece, wb.from, wb.from);
        segs.push({ en: `${bb.en}: ${a === 0 ? 'no wrong notes' : a === 1 ? '1 wrong note' : `${a} wrong notes`} (was ${z})`, he: `${bb.he}: ${a === 0 ? 'בלי צלילים שגויים' : a === 1 ? 'צליל שגוי אחד' : `${a} צלילים שגויים`} (היו ${z})` });
      }
    }
    if (!segs.length && s.clean === 0 && s.closest !== null) segs.push({ en: `closest ${Math.round(s.closest * 100)}%`, he: `הכי קרוב ${Math.round(s.closest * 100)}%` });
    if (!segs.length) {
      const sp = spanBi(piece, s.did.from, s.did.to);
      segs.push(s.did.probe && s.did.passages === 1 ? { en: `First read of ${sp.en}`, he: `קריאה ראשונה של ${sp.he}` } : s.did.passages === 1 ? { en: `${s.takes === 1 ? 'One take' : `${s.takes} takes`} on ${sp.en}`, he: `${s.takes === 1 ? 'טייק אחד' : `${s.takes} טייקים`} על ${sp.he}` } : { en: `${s.takes} takes on ${s.did.passages} passages`, he: `${s.takes} טייקים על ${s.did.passages} קטעים` });
    }
    fallback = { en: segs.slice(0, 2).map((x) => x.en).join(' · '), he: segs.slice(0, 2).map((x) => x.he).join(' · ') };
  }
  const slowSpan = down.length ? { from: down[0], to: down.filter((b, i) => b - down[0] === i).pop()! } : null;
  const today: FrameToday = {
    newUnits: s?.newBars.length ?? 0,
    tempo: s?.tempo ? { label: null, from: s.tempo.a, to: s.tempo.b } : null,
    reached,
    chal: chalTakes.length ? { bpm: Math.max(...chalTakes.map((l) => l.tempo)) } : null,
    effort: { minutes: s?.minutes ?? 0, takes: s?.takes ?? 0, clean: s?.clean ?? 0, closest: s && !s.allMic ? s.closest : null },
    fallback,
    slower: slowSpan ? { label: spanBi(piece, slowSpan.from, slowSpan.to), bpm: Math.round(Math.max(...sessLog.filter((l) => evidence(l) && (l.from ?? 0) <= slowSpan.from && slowSpan.from <= (l.to ?? -1)).map((l) => l.tempo), 0)), best: byBar.get(slowSpan.from)!.best } : null,
    ...(plan.done ? { done: true } : {}),
    ...(firstEver && s && s.newBars.length && !s.tempo ? { first: { bpm: s.playable.minTempo } } : {}),
  };
  // the goals the session started with (SessionStart.goals), answered
  const untimedClean = (b: number) => cleanPreBars.has(b);
  // owner 2026-12-13 (the Minuet: a whole run played clean at ♩138, the goal answered "♩137" — the estimate): a goal's
  // value is the tempo played clean over its bars this session; a bar not played today keeps its estimate
  const played = new Map<number, number>();
  for (const l of sessLog) {
    if (!evidence(l)) continue;
    for (let x = Math.max(0, l.from ?? 0); x <= (l.to ?? -1) && x < n; x++) played.set(wm[x], Math.max(played.get(wm[x]) ?? 0, l.tempo));
  }
  const goals = (start?.goals ?? []).slice(0, 2).map((g) => goalOutcome(piece, g, (b) => played.get(b) ?? byBar.get(b)?.best ?? 0, untimedClean, wm));
  let next: Bi | null = null;
  if (plan.done) {
    const m = maintOf(plan);
    if (m && !m.off) next = { en: `Next review: the whole piece, from ${dayLabel(m.due, 'en')}`, he: `חזרה הבאה: כל היצירה, מ־${dayLabel(m.due, 'he')}` };
  } else if (x.next?.task) {
    const t = x.next.task;
    const sp = wholeOf(piece, t.from, t.to) ? { en: 'the whole piece', he: 'כל היצירה' } : spanBi(piece, t.from, t.to);
    const untimed = !!x.next.pre || t.spot === 'free';
    next = { en: `Next: ${sp.en}, ${untimed ? 'untimed' : `♩${t.tempo}`}`, he: `הבא: ${sp.he}, ${untimed ? 'בלי טמפו' : `♩${t.tempo}`}` };
  }
  return { ...base, units, plan: null, goals, today, next, takes: s?.strip.length ? { axis: 'take', list: s.strip } : null };
}

/** D1: does opening this piece start a new session (≥ 2 h since its last take, or none yet)? */
export function pieceNewSession(plan: Pick<PlanState, 'log'>, lastSessionTakeAt: string | null | undefined, now: Date): boolean {
  const a = plan.log[plan.log.length - 1]?.at ?? null;
  const b = lastSessionTakeAt ?? null;
  const last = a && b ? (Date.parse(a) > Date.parse(b) ? a : b) : a ?? b;
  return isNewSession(last, now);
}

export { dayLabel, readiness };
