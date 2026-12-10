// SPEC-REPERTOIRE-READING §6.1 "The teacher sees, per student": the repertoire list (state, credited level, reached
// tempo against target, last cold run, refresh due), the Reading level with its fresh attempts and the tier test's
// progress, and the transfer feeds. The student's device writes it into the day's snapshot (the teacher already reads
// those, toneturn_teacher_student › snapshots); one calculation, the same as the student's own screens
// (repertoireArea / readingArea / transferPasses), never a second one.

import type { CourseId } from '../engine/courses';
import type { ItemState } from '../engine/drills/types';
import { readingArea, repertoireArea } from '../engine/progressView';
import { pieceKeyOf, repCtxOf, transferPasses, type RepPieceLike } from '../engine/repertoireArea';
import { REP_SNAP_MAX, timingOf, type RepSnap, type RepSnapPiece } from '../engine/piece/teacherMarks';
import { localDayOf } from '../engine/localDay';
import { progressStores } from './courseProgress';

type Titled = RepPieceLike & { piece?: RepPieceLike['piece'] & { title?: string }; flow?: { timing?: 'strict' | 'flexible' } };

/** One course's teacher summary, or null when the course has no piece source and no reading row. */
export function repSnapOf(course: CourseId, items: Record<string, ItemState>, now = Date.now()): RepSnap | null {
  const src = { ...progressStores(), items, now };
  const pieces = (progressStores().pieces ?? []) as readonly Titled[];
  const rep = repertoireArea(course, src);
  const rd = readingArea(course, src);
  if (!rep && !rd) return null;
  const iso = new Date(now).toISOString();
  const byKey = new Map(pieces.map((sp) => [pieceKeyOf(sp), sp]));
  const list: RepSnapPiece[] = [];
  for (const p of rep?.inp.pieces ?? []) {
    const sp = byKey.get(p.key);
    if (!sp || (!sp.plan.log?.length && p.state.tierHW === null)) continue;
    const ctx = repCtxOf(sp, iso);
    const target = Math.round(sp.plan.target || sp.piece?.tempo || 100);
    const u = p.state.u ?? (p.state.bestU > 0 ? p.state.bestU : null);
    const up = !sp.libId;
    list.push({
      k: p.key,
      ...(sp.libId ? { lib: sp.libId } : { title: (sp.piece?.title ?? '').slice(0, 60) }),
      st: p.state.state,
      lv: p.state.tierHW,
      src: p.state.byTeacher ? 'teacher' : ctx.verified ? 'label' : 'est',
      bpm: u ? Math.round(u * target) : null,
      target,
      cold: p.state.lastCold ? localDayOf(p.state.lastCold) : null,
      ...(up ? { up: true, tm: timingOf(sp.flow?.timing ?? 'strict', false, sp.plan.rep?.teacher) } : {}),
    });
  }
  // the pieces that need the teacher first: refresh due, then learning, then the rest; newest level first inside
  const rank = { refresh: 0, learning: 1, learned: 2, kept: 3 } as const;
  list.sort((a, b) => rank[a.st] - rank[b.st] || (b.lv ?? -1) - (a.lv ?? -1));
  const feeds = transferPasses(course, pieces, iso)
    .sort((a, b) => b.at - a.at)
    .slice(0, 4)
    .map((x) => {
      const [, fam, tier] = x.exerciseId.split(':');
      return { fam, tier: Number(tier) || x.tier };
    });
  const out: RepSnap = { pieces: list.slice(0, REP_SNAP_MAX) };
  if (rd) out.reading = { level: rd.level, n: rd.fresh?.n ?? 0, days: rd.fresh?.days ?? 0, need: rd.fresh?.need ?? 8, needDays: rd.fresh?.needDays ?? 3 };
  if (feeds.length) out.feeds = feeds;
  return out.pieces.length || out.reading?.n || out.reading?.level !== null || feeds.length ? out : null;
}
