// Progress per area (2026-11-29, owner: "show something more encouraging, like progress per area"): a course section's
// rank (the coach's T tier, engine/sectionRank.ts) and the bar to the next one — promotion, never a full bar below the top
// — with what was really played under it (items, almost at the target, best tempo). Also the week's measured minutes.

import { useMemo, type ReactNode } from 'react';
import { T_TIER_NAME, sectionRanks, type SectionRank } from '../engine/sectionRank';
import { COURSE_SECTIONS } from '../engine/courseSections';
import type { CourseId } from '../engine/courses';
import type { ItemState } from '../engine/drills/types';
import { msByDay, type PracticeLedger } from '../engine/practiceTime';
import { maxByDay, resultMsByDay } from '../engine/resultMinutes';
import { intlTag } from '../i18n/translate';
import { localDay } from '../storage/progress';
import '../progress-overview.css';

type Lang = 'he' | 'en';

/** "Grade 1" / "כיתה 1"; started without a tier yet: "Getting started". */
export function rankName(r: Pick<SectionRank, 'tier' | 'started'>, lang: Lang): string {
  if (!r.started) return lang === 'he' ? 'עוד לא התחלתם' : 'Not started yet';
  if (r.tier < 0) return lang === 'he' ? 'בתחילת הדרך' : 'Getting started';
  return T_TIER_NAME[Math.min(8, r.tier)][lang];
}

const N = ({ children }: { children: ReactNode }) => <bdi dir="ltr">{children}</bdi>;

/** One area: its name and rank, the bar to the next rank, and the facts under it. */
function AreaRow({ r, lang, best }: { r: SectionRank; lang: Lang; best: number }) {
  const he = lang === 'he';
  const facts = [
    he ? `${r.played} תרגילים` : `${r.played} ${r.played === 1 ? 'exercise' : 'exercises'}`,
    r.closed ? (he ? `${r.closed} עברו` : `${r.closed} passed`) : '',
    r.almost ? (he ? `${r.almost} קרוב ליעד` : `${r.almost} near the target`) : '',
    r.weekBests ? (he ? `${r.weekBests} שיאים השבוע` : `${r.weekBests} new bests this week`) : '',
  ].filter(Boolean);
  const nextName = r.next === null ? null : T_TIER_NAME[Math.min(8, r.next)][lang];
  return (
    <li className="ap-row" data-area={r.id} data-tier={r.tier}>
      <div className="ap-head">
        <b>{r.label}</b>
        <span className="ap-rank">{rankName(r, lang)}</span>
      </div>
      <span className="ap-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(r.into * 100)} aria-label={nextName ? (he ? `בדרך ל${nextName}` : `On the way to ${nextName}`) : rankName(r, lang)}>
        <i style={{ width: `${Math.max(4, Math.round(r.into * 100))}%` }} />
      </span>
      <small className="ap-facts">
        {facts.join(' · ')}
        {best > 0 && (
          <>
            {' · '}
            <N>{`♩${best}`}</N>
          </>
        )}
      </small>
      {nextName && (
        <small className="ap-next">
          {he ? 'הבא: ' : 'Next: '}
          {nextName}
        </small>
      )}
    </li>
  );
}

/** The instrument course's areas: the played ones with rank and bar, the rest named in one line. */
export function AreaProgressCard({ course, items, lang }: { course: CourseId; items: Record<string, ItemState>; lang: Lang }) {
  const he = lang === 'he';
  const secs = COURSE_SECTIONS[course];
  const ranks = useMemo(() => (secs ? sectionRanks(course, secs, items, lang) : []), [course, secs, items, lang]);
  if (!secs) return null;
  const played = ranks.filter((r) => r.started).sort((a, b) => b.tier + b.into - (a.tier + a.into));
  const rest = ranks.filter((r) => !r.started);
  const bestOf = (id: string) => {
    const fams = new Set(secs.find((s) => s.id === id)?.families ?? []);
    return Object.values(items).reduce((a, st) => (st && fams.has(String(st.family)) && st.takes > 0 ? Math.max(a, Math.round(st.cleanBpm)) : a), 0);
  };
  return (
    <section className="ov-card ap-card" aria-label={he ? 'התקדמות לפי תחום' : 'Progress by area'} data-area-progress={played.length}>
      <div className="ov-head">
        <h2 className="ap-title">{he ? 'התקדמות לפי תחום' : 'Progress by area'}</h2>
      </div>
      {played.length ? (
        <ul className="ap-list">
          {played.map((r) => (
            <AreaRow key={r.id} r={r} lang={lang} best={bestOf(r.id)} />
          ))}
        </ul>
      ) : (
        <p className="ap-empty">{he ? 'אחרי התרגיל הראשון יופיעו כאן הדרגה והדרך לדרגה הבאה בכל תחום.' : 'After your first exercise, each area shows its rank and the way to the next one here.'}</p>
      )}
      {rest.length > 0 && played.length > 0 && (
        <p className="ap-rest">
          {he ? 'עוד לא התחלתם: ' : 'Not started yet: '}
          {rest.map((r) => r.label).join(he ? ', ' : ', ')}
        </p>
      )}
    </section>
  );
}

/** Minutes per day this week (the device's ledger and the synced results, the larger per day). */
export function useWeekMinutes(ledger: PracticeLedger, history: readonly { sessionId: string; lessonId: string; completedAt: string; durationMs?: number }[], dayOf: (iso: string) => string, lang: Lang) {
  return useMemo(() => {
    const per = maxByDay(msByDay(ledger), resultMsByDay(history, dayOf));
    const days = Array.from({ length: 7 }, (_, k) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - k));
      const key = localDay(d);
      return { key, ms: per[key] ?? 0, label: d.toLocaleDateString(intlTag(lang, 'en-US'), { weekday: 'narrow' }) };
    });
    return { days, total: days.reduce((a, d) => a + d.ms, 0), active: days.filter((d) => d.ms >= 60_000).length };
  }, [ledger, history, dayOf, lang]);
}
