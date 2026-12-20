// The piece coach's lasting state across devices (owner 2026-12-07): two copies of one stored piece joined — commutative,
// idempotent, never losing a day, a session or a step of the plan, so the phone shows the piece practised on the
// computer and a session carries on on another device. Pure.

import type { StoredPiece } from '../../storage/pieceStore';
import type { PlanState } from './coach';
import type { FlowState } from './stages';
import type { PieceSession, SessionStat } from './summary';
import { SESSIONS_KEPT } from './summary';
import { stableJson } from '../../storage/axisRows';
import { mergeRep } from './repState';

/** A stored piece's id across devices: a library piece by its library id (the same on every device), an own score by
 *  its id. */
export const pieceSyncKey = (sp: Pick<StoredPiece, 'id' | 'libId'>): string => (sp.libId ? `lib:${sp.libId}` : `own:${sp.id}`);

/** What goes to the server: everything but the score (sent once, apart). */
export type PieceState = Omit<StoredPiece, 'piece'>;
export const pieceState = (sp: StoredPiece): PieceState => {
  const { piece: _piece, ...rest } = sp;
  return rest;
};

/** How far a plan went: its last rep, then its reps. Later is more. (SPEC-PRACTICE-LOOP P5: the classic coach's step count
 *  `totalUps` is no tie-break any more — a plan on the scheduler never counts steps; the log is the source of truth.) */
const planStamp = (p: PlanState | undefined): [string, number] => [p?.log?.[p.log.length - 1]?.at ?? '', p?.log?.length ?? 0];
const cmpStamp = (a: [string, number], b: [string, number]) => (a[0] !== b[0] ? (a[0] < b[0] ? -1 : 1) : a[1] - b[1]);

const lastTake = (s: PieceSession | undefined) => s?.takes?.[s.takes.length - 1]?.at ?? '';
const cmpStr = (x: string, y: string) => (x === y ? 0 : x < y ? -1 : 1);

/** How far the staged flow went (more is further): met, read, each passage's read-through, clean passes, music, memory. */
export function flowProgress(f: FlowState | undefined): number {
  if (!f) return 0;
  let n = (f.met ? 1 : 0) + (f.read ? 1 : 0) + (f.marked?.length ?? 0);
  for (const ch of Object.values(f.chunks ?? {})) n += (ch.probe !== undefined ? 1 : 0) + (ch.hands !== undefined ? 1 : 0) + (ch.R ?? 0) + (ch.L ?? 0) + (ch.rubato ?? 0) + (ch.music?.streak ?? 0) + (ch.music?.done ? 5 : 0);
  n += Object.keys(f.slow ?? {}).length + (f.memory?.earned ? 20 : 0) + (f.memory?.session?.starts?.length ?? 0);
  return n;
}
/** When a copy was last practised: its open session's last take, else its last summed-up session's day. */
const lastSeen = (x: { session?: PieceSession; sessions?: SessionStat[] }) => [lastTake(x.session), ...(x.sessions ?? []).map((s) => s.day ?? '')].sort().at(-1) ?? '';

function maxPerDay<T>(a: Record<string, T> | undefined, b: Record<string, T> | undefined, join: (x: T, y: T) => T): Record<string, T> | undefined {
  if (!a) return b;
  if (!b) return a;
  const out: Record<string, T> = { ...a };
  for (const [k, v] of Object.entries(b)) out[k] = k in out ? join(out[k], v) : v;
  return out;
}

const statKey = (s: SessionStat) => s.sid ?? stableJson(s);

/** SPEC-REPERTOIRE-READING §3.1 (P5): the first reads of both copies, one per passage (the earliest). */
function withReads(plan: PlanState, a: PlanState['reads'], b: PlanState['reads']): PlanState {
  if (!a?.length && !b?.length) return plan;
  const m = new Map<string, NonNullable<PlanState['reads']>[number]>();
  for (const r of [...(a ?? []), ...(b ?? [])]) {
    const k = `${r.from}-${r.to}`;
    const cur = m.get(k);
    if (!cur || r.at < cur.at) m.set(k, r);
  }
  return { ...plan, reads: [...m.values()].sort((x, y) => (x.at < y.at ? -1 : 1)) };
}

/** Two copies of one piece joined. The plan and its staged flow travel together (the copy whose plan went further). */
export function mergeStoredPiece<P extends StoredPiece | PieceState>(a: P, b: P): P {
  const c = cmpStamp(planStamp(a.plan), planStamp(b.plan));
  // a tie (neither log went further — the untimed stages write no log): the copy with more stage progress, then the one
  // practised later, and only then the text order (coordinator 2026-12-13: a read-through at 0.9–1.0 lost its chunks
  // to the server's empty copy by text order)
  const t = c !== 0 ? c : flowProgress(a.flow) - flowProgress(b.flow) || cmpStr(lastSeen(a), lastSeen(b));
  const win = t > 0 || (t === 0 && stableJson([a.plan, a.flow ?? null]) >= stableJson([b.plan, b.flow ?? null])) ? a : b;
  const closed = [...new Set([...(a.closed ?? []), ...(b.closed ?? [])])].sort().slice(-40);
  // the open session: the one whose last take is later (a longer copy of the same session on a tie); none once closed
  const sa = a.session && !closed.includes(a.session.id) ? a.session : undefined;
  const sb = b.session && !closed.includes(b.session.id) ? b.session : undefined;
  const session = !sa ? sb : !sb ? sa : lastTake(sa) !== lastTake(sb) ? (lastTake(sa) > lastTake(sb) ? sa : sb) : (sa.takes.length >= sb.takes.length ? sa : sb);
  const stats = new Map<string, SessionStat>();
  for (const s of [...(a.sessions ?? []), ...(b.sessions ?? [])]) if (!stats.has(statKey(s))) stats.set(statKey(s), s);
  const sessions = [...stats.values()].sort((x, y) => x.day.localeCompare(y.day) || statKey(x).localeCompare(statKey(y))).slice(-SESSIONS_KEPT);
  const out = {
    ...b,
    ...a,
    // SPEC-REPERTOIRE-READING §5: the repertoire cache keeps the higher tier of the two copies (never falls)
    plan: withReads(a.plan?.rep || b.plan?.rep ? { ...win.plan, rep: mergeRep(a.plan?.rep, b.plan?.rep) } : win.plan, a.plan?.reads, b.plan?.reads),
    flow: win.flow,
    addedAt: a.addedAt && b.addedAt ? (a.addedAt <= b.addedAt ? a.addedAt : b.addedAt) : a.addedAt || b.addedAt,
    minutes: maxPerDay(a.minutes, b.minutes, (x, y) => Math.max(x, y)) ?? {},
    days: maxPerDay(a.days, b.days, (x, y) => ({ ms: Math.max(x.ms, y.ms), clean: Math.max(x.clean, y.clean) })),
    bestRun: Math.max(a.bestRun ?? 0, b.bestRun ?? 0) || undefined,
    nudgedOn: [a.nudgedOn, b.nudgedOn].filter(Boolean).sort().at(-1),
    // owner 2026-12-20: taken off "In progress" on either device: the later time holds (a take after it brings it back)
    hiddenAt: [a.hiddenAt, b.hiddenAt].filter(Boolean).sort().at(-1),
  } as P;
  // owner 2026-12-13 (ornaments: two marks): "fully learned" is never lost to the other copy — the earlier mark of the two
  const fa = a.plan?.full;
  const fb = b.plan?.full;
  if ((fa || fb) && out.plan) out.plan = { ...out.plan, full: !fa ? fb! : !fb ? fa : fa.at <= fb.at ? fa : fb };
  if (sessions.length) out.sessions = sessions;
  else delete out.sessions;
  if (closed.length) out.closed = closed;
  else delete out.closed;
  if (session) out.session = session;
  else delete out.session;
  for (const k of ['days', 'bestRun', 'nudgedOn', 'flow'] as const) if (out[k] === undefined) delete out[k];
  return out;
}
