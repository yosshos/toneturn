// The student's side of a teacher's score (owner 2026-12-07): the assigned section becomes a stored piece on this device
// (the same id on every device, so the piece sync joins the practice), opened in the shared piece coach at the
// teacher's target tempo; its progress goes back to the teacher as a submission when it moved (more bars at the target,
// a higher tempo for the whole section, learned) — at most one every two hours, plus the "learned" one.

import { getTeacherScore, submitResult, type AssignItem } from '../cloud/teacher';
import { initFlow } from '../engine/piece/stages';
import { PIANO, pieceInstrument } from '../engine/piece/instrument';
import { parseTeacherScoreRef, sectionMoved, sectionOf, sectionProgress, sectionSubmission, teacherPieceId, type SectionProgress } from '../engine/piece/teacherScore';
import { loadPieces, savePieces, type StoredPiece } from '../storage/pieceStore';
import { localDay } from '../storage/progress';
import { courseOfPiece } from '../engine/takes/read';
import { planWithPrior } from '../engine/takes/piecePrior';
import type { LearnerProfile } from '../engine/takes/profile';
import type { CourseId } from '../engine/courses';
import { loadLearnerProfile } from './learnerProfile';

/** The piece's id on this device once the assignment's section is here (fetched and cut on first open); null when the
 *  score cannot be read (gone, the assignment archived, offline on a device that never had it). The start tempo comes
 *  from the learner profile's piece prior, as a library or own piece's does (Pieces.tsx; piecePrior.ts planWithPrior):
 *  never the coach's bare default share while the profile has evidence. */
export async function ensureTeacherPiece(
  a: Pick<AssignItem, 'id' | 'ref' | 'targetBpm' | 'note' | 'className'>,
  io: { load: typeof loadPieces; save: typeof savePieces; fetch: typeof getTeacherScore; profile?: (course: CourseId) => Promise<LearnerProfile | null> } = { load: loadPieces, save: savePieces, fetch: getTeacherScore, profile: loadLearnerProfile },
): Promise<string | null> {
  const ref = parseTeacherScoreRef(a.ref);
  if (!ref) return null;
  const id = teacherPieceId(a.id);
  const ps = await io.load();
  const have = ps.find((x) => x.id === id);
  if (have) {
    // the teacher changed the target tempo after sending: the plan climbs to the new one (nothing learned is lost)
    const target = a.targetBpm ?? have.plan.target;
    // (and the challenge switch: the teacher may turn challenges off or on again after sending)
    const noChal = !!ref.noChal;
    if ((target !== have.plan.target && !have.plan.done) || noChal !== !!have.plan.noChal) await io.save([{ ...have, plan: { ...have.plan, ...(have.plan.done ? {} : { target }), noChal } }]);
    return id;
  }
  const got = await io.fetch(ref.id).catch(() => null);
  if (!got?.score?.bars?.length) return null;
  const sec = sectionOf(got.score, ref.from, ref.to);
  sec.title = ref.title || got.title || sec.title;
  const target = Math.max(30, Math.min(240, Math.round(a.targetBpm ?? sec.tempo ?? 100)));
  const inst = pieceInstrument(ref.instrument);
  const course = courseOfPiece(inst.id);
  const profile = io.profile ? await io.profile(course).catch(() => null) : null;
  const plan0 = planWithPrior(sec, { target }, localDay(new Date()), profile, course, `own:${id}`);
  const plan = ref.noChal ? { ...plan0, noChal: true } : plan0;
  const sp: StoredPiece = {
    id,
    piece: sec,
    plan,
    flow: initFlow(sec, plan, 'strict'),
    addedAt: new Date().toISOString(),
    minutes: {},
    assigned: { id: a.id, scoreId: ref.id, from: ref.from, to: ref.to, ...(a.className ? { className: a.className } : {}) },
    ...(inst !== PIANO ? { instrument: inst.id } : {}),
  };
  await io.save([sp, ...ps]);
  return id;
}

const SENT_KEY = 'tt.teacherPieceSent.v1';
type Sent = Record<string, { at: number; clean: number; bpm: number; done: boolean; minutes: number }>;
const ls = (): Storage | null => {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
};
const loadSent = (): Sent => {
  try {
    return JSON.parse(ls()?.getItem(SENT_KEY) ?? '{}') as Sent;
  } catch {
    return {};
  }
};
export const REPORT_GAP_MS = 2 * 3600_000;

/** The reports due now, for these assignments and pieces (pure: the caller sends them and records `sent`). */
export function dueReports(assigns: readonly Pick<AssignItem, 'id' | 'ref'>[], ps: readonly StoredPiece[], sent: Sent, now: number): { id: string; p: SectionProgress; score: number; minutes: number; metrics: Record<string, unknown> }[] {
  const out: { id: string; p: SectionProgress; score: number; minutes: number; metrics: Record<string, unknown> }[] = [];
  for (const a of assigns) {
    const ref = parseTeacherScoreRef(a.ref);
    const sp = ref && ps.find((x) => x.id === teacherPieceId(a.id));
    if (!ref || !sp) continue;
    const p = sectionProgress(sp.plan, sp.piece.bars.length);
    const last = sent[a.id];
    if (!last && !sp.plan.log?.length) continue; // opened, not practised yet
    if (!sectionMoved(last, p)) continue;
    if (last && now - last.at < REPORT_GAP_MS && !(p.done && !last.done)) continue;
    const total = Object.values(sp.minutes ?? {}).reduce((s, m) => s + m, 0);
    const s = sectionSubmission(p, ref);
    out.push({ id: a.id, p, score: s.score, minutes: Math.max(0, Math.round(total - (last?.minutes ?? 0))), metrics: s.metrics });
  }
  return out;
}

/** Send what moved since the last report. Returns how many were sent. */
export async function reportTeacherPieces(assigns: readonly AssignItem[], send: typeof submitResult = submitResult, load: () => Promise<StoredPiece[]> = loadPieces): Promise<number> {
  const mine = assigns.filter((a) => a.kind === 'piece' && !a.archivedAt && parseTeacherScoreRef(a.ref));
  if (!mine.length) return 0;
  const ps = await load();
  const sent = loadSent();
  let n = 0;
  for (const r of dueReports(mine, ps, sent, Date.now())) {
    try {
      await send(r.id, r.score, r.minutes, r.metrics);
      const total = Object.values(ps.find((x) => x.id === teacherPieceId(r.id))?.minutes ?? {}).reduce((s, m) => s + m, 0);
      sent[r.id] = { at: Date.now(), clean: r.p.clean, bpm: r.p.bpm, done: r.p.done, minutes: total };
      n++;
    } catch {
      /* offline: the next visit sends it */
    }
  }
  try {
    ls()?.setItem(SENT_KEY, JSON.stringify(sent));
  } catch {
    /* full */
  }
  return n;
}
