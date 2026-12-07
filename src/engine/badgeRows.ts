// SPEC-BADGES §1.1 / B0: the four row aggregates `applyResult` derives for the badges (`resultDays`, `resultAreas`,
// `firstRow`, `finePitch`) and the My song share, plus the badge row course. All are rebuilt from rows (class
// 'rebuilt'), so every device that holds the same rows derives the same values. Pure.

import { normCourse, type CourseId } from './courses';
import { domainOf, type DomainId } from './rating';
import { countedItem } from './stats';
import type { ResultKind } from './resultKind';
import { rowCourse, stepOf } from './sessionIds';
import type { FinePitchLevel, LessonResult, Progress, ResultDay } from '../storage/progress';

const pad = (n: number) => String(n).padStart(2, '0');
const dayOf = (iso: string): string => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const monthOf = (iso: string): string => dayOf(iso).slice(0, 7);

/**
 * An instrument course's own topics (TOPIC_GEN `forPlays` naming exactly one course; tests/badgeRowCourse.test.ts keeps
 * this table equal to the generators). A row of one of them is that course's practice — the keys session's reading
 * lesson earned "First Session · Ear" (2026-12-08). Topics shared by several instruments stay under Ear (a synced row
 * cannot tell which one played it).
 */
export const INSTRUMENT_TOPIC_COURSE: Readonly<Record<string, CourseId>> = {
  'drum-style': 'drums', 'drum-read': 'drums', 'drum-values': 'drums',
  'fret-notes': 'guitar', 'fret-intervals': 'guitar', 'fret-chords': 'guitar', 'fret-scales': 'guitar',
  'bass-notes': 'bass', 'bass-shapes': 'bass', 'bass-intervals': 'bass', 'bass-scales': 'bass',
  'key-notes': 'keys', 'key-read': 'keys', 'key-shapes': 'keys', 'key-scales': 'keys', 'key-sixdim': 'keys', 'key-jazz': 'keys',
};
/** A topic row's topic id, from synced fields only: its path step (`step-…-topic.<id>.<level>-…`) or its items' tags. */
function topicOfRow(r: Pick<LessonResult, 'sessionId' | 'lessonId'> & { items?: readonly { tag?: string }[] }): string | null {
  const st = stepOf(r.sessionId)?.stepId;
  const m = st ? /^topic:([a-z0-9-]+):/.exec(st) : null;
  if (m) return m[1];
  if (r.lessonId !== 'topic') return null;
  const t = r.items?.map((it) => /^topic:([a-z0-9-]+):/.exec(it.tag ?? '')?.[1]).find(Boolean);
  return t ?? null;
}

/** Voice path lessons (the voice course's own lesson steps); the rest of the path catalogue books under Ear. */
const VOICE_LESSON = /^(sing-|basics-voice$)/;

/**
 * §1.1 "A row's course" (synced fields only; never the local `course`): test rows by `testOf`, `my-song-<c>`,
 * `vocal*` → voice, technique / comp / improv / rep rows by `rowCourse`, path lesson and topic rows → Ear (voice's sung
 * lessons → voice). Null: counts for no course-scoped badge (legacy `tech-<ts>` rows among them).
 */
export function badgeRowCourse(r: Pick<LessonResult, 'sessionId' | 'lessonId'> & { items?: readonly { tag?: string }[] }, kind: ResultKind): CourseId | null {
  const song = /^my-song-([a-z]+)$/.exec(r.lessonId);
  if (song) return normCourse(song[1]) ?? null;
  if (r.lessonId.startsWith('vocal')) return 'voice';
  const c = rowCourse(r);
  if (c) return c;
  if (r.lessonId === 'placement') return 'ear';
  if (kind === 'ear') {
    const topic = topicOfRow(r);
    if (topic && INSTRUMENT_TOPIC_COURSE[topic]) return INSTRUMENT_TOPIC_COURSE[topic];
    return VOICE_LESSON.test(r.lessonId) ? 'voice' : 'ear';
  }
  return null;
}

/** Wilson 95 % lower bound of k / n. */
export function wilsonLower(k: number, n: number, z = 1.96): number {
  if (n <= 0) return 0;
  const p = k / n;
  const den = 1 + (z * z) / n;
  const centre = p + (z * z) / (2 * n);
  const margin = z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n));
  return (centre - margin) / den;
}
/** E05's rule: n ≥ 20 trials on ≥ 2 days with the Wilson lower bound ≥ 0.75. */
export const FINE_PITCH_RULE = { n: 20, days: 2, lower: 0.75 } as const;
const FINE_TAG = /^choice:fine-pitch:(\d):/;

/** The badge aggregates after one applied row (same objects when the row adds nothing). */
export function rowAggregates(p: Progress, r: LessonResult, kind: ResultKind): Pick<Progress, 'resultDays' | 'resultAreas' | 'firstRow' | 'finePitch'> {
  const out: Pick<Progress, 'resultDays' | 'resultAreas' | 'firstRow' | 'finePitch'> = {};
  if (kind === 'test' || kind === 'self' || kind === 'reward') return out;
  const at = r.completedAt;
  const course = badgeRowCourse(r, kind);
  // resultDays: measured row time per day (games excluded)
  if (kind !== 'games') {
    const d = dayOf(at);
    const cur: ResultDay = p.resultDays?.[d] ?? { ms: 0, n: 0, id: r.sessionId };
    const ms = Math.max(0, r.durationMs ?? 0);
    const latest = !cur.at || at > cur.at || (at === cur.at && r.sessionId > cur.id);
    const next: ResultDay = { ms: cur.ms + ms, n: cur.n + 1, id: latest ? r.sessionId : cur.id, at: latest ? at : cur.at };
    const c = { ...(cur.c ?? {}) };
    if (course && ms > 0) c[course] = (c[course] ?? 0) + ms;
    if (Object.keys(c).length) next.c = c;
    out.resultDays = { ...(p.resultDays ?? {}), [d]: next };
  }
  // resultAreas: correct counted items per month and area
  const items = (r.items ?? []).filter((it) => countedItem(it) && it.correct);
  if (items.length) {
    const m = monthOf(at);
    const row: Partial<Record<DomainId, number>> = { ...(p.resultAreas?.[m] ?? {}) };
    for (const it of items) row[domainOf(it.skill)] = (row[domainOf(it.skill)] ?? 0) + 1;
    out.resultAreas = { ...(p.resultAreas ?? {}), [m]: row };
  }
  // firstRow: the earliest practice row per course
  if (course) {
    const f = p.firstRow?.[course];
    if (!f || at < f.at || (at === f.at && r.sessionId < f.id)) out.firstRow = { ...(p.firstRow ?? {}), [course]: { at, id: r.sessionId } };
  }
  // finePitch: first-try fine-pitch items (placement rows are test rows, already out)
  const fine = (r.items ?? []).filter((it) => it.set === undefined && FINE_TAG.test(it.tag));
  if (fine.length) {
    const fp: Record<string, FinePitchLevel> = { ...(p.finePitch ?? {}) };
    const d = dayOf(at);
    for (const it of fine) {
      const L = FINE_TAG.exec(it.tag)![1];
      const cur = fp[L] ?? { n: 0, k: 0, days: [] };
      const right = it.correct;
      const next: FinePitchLevel = { n: cur.n + 1, k: cur.k + (right ? 1 : 0), days: cur.days.includes(d) ? cur.days : [...cur.days, d].slice(-30), ...(cur.at ? { at: cur.at } : {}) };
      if (!next.at && next.n >= FINE_PITCH_RULE.n && next.days.length >= FINE_PITCH_RULE.days && wilsonLower(next.k, next.n) >= FINE_PITCH_RULE.lower) next.at = at;
      fp[L] = next;
    }
    out.finePitch = fp;
  }
  return out;
}

/** §1.3 R04: the My song share (best first-try share of a `my-song-<c>` row). */
export function mySongShare(prev: number | undefined, r: LessonResult): number | undefined {
  if (!r.lessonId.startsWith('my-song-') || !(r.total > 0)) return prev;
  return Math.max(prev ?? 0, r.firstTry / r.total);
}
