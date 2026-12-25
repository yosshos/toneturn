// The coach's weekly tilt and style taster suggestion (BUILD-PLAN-2026-11 phase 8; SPEC-RBI-ROTATION §7;
// SPEC-STYLE-FOCUS §9.2). Computed on the device from the measured profile (aiTilt.ts); the player accepts or declines,
// and only an accepted tilt changes the daily plan (classic: workout2 SuggestInput.tilt; the new daily plan:
// dailyAllocation tiltAxes, the Technique / Improvisation shares for that ISO week, owner 2026-12-11). A card on the Insights page, beside
// the weekly summary, and (SPEC-WEEK-PLAN-TILT §2) on Today under the workout card while this week's proposal is
// unanswered — never inside an exercise, never a toast.

import type { Starts } from '../storage/testRows';
import { useEffect, useMemo, useState } from 'react';
import type { Settings } from '../storage/progress';
import type { CourseId } from '../engine/courses';
import type { Snapshot } from '../engine/snapshot';
import type { WeakArea } from '../engine/styleFocus';
import { STYLE_TEXT } from '../engine/styles';
import { DAY_SHARES } from '../engine/workout2';
import { isoWeekLabel } from '../engine/streak';
import { activeTilt, proposeTilt, tasterNudge, tiltLine } from '../engine/aiTilt';
import { loadSnapshots } from '../storage/snapshots';
import { setWeeklyExtra } from '../cloud/ai';
import { matrixTierOf } from './todayTech';
import { drillSettingsOf } from './drillSettings';
import { daOn } from './dailyPlan';
import { BidiText } from './BidiText';
import { Button, Card } from './kit';
import { axesOf, daTiltPlan, daTiltShareLine } from '../engine/dailyAllocation';
import { tracksOf } from '../engine/trackRecord';
import '../progress-time.css';
import { countNoun } from '../engine/plural';
import { courseProfile } from '../engine/registry/owner';

type Lang = 'he' | 'en';

export function CoachTilt({ settings: s, starts, lang, course, today, weak, onSettings, snapshots, today_ = false }: { /** SPEC-LEVEL-TEST §5.2: the starts (App's drillStartOf; CoachTilt has no Progress). */ starts: Starts; /** SPEC-WEEK-PLAN-TILT §2: the Today card — this week's unanswered tilt only (no taster, gone once answered). */ today_?: boolean; settings: Settings; lang: Lang; course: CourseId; today: string; weak: WeakArea; onSettings: (p: Partial<Settings>) => void; /** Tests: the snapshots instead of the device store. */ snapshots?: Record<string, Snapshot> }) {
  const he = lang === 'he';
  const [snaps, setSnaps] = useState<Record<string, Snapshot> | null>(snapshots ?? null);
  useEffect(() => {
    if (!snapshots) void loadSnapshots().then(setSnaps);
  }, [snapshots]);
  const week = isoWeekLabel(today);
  const answered = s.aiTilt?.week === week ? s.aiTilt : null;
  const prev = s.aiTilt && s.aiTilt.week !== week ? s.aiTilt : null;
  const tilt = useMemo(() => (snaps ? proposeTilt({ snaps, today, course, stats: s.rotationStats, prev }) : null), [snaps, today, course, s.rotationStats, prev?.week]); // eslint-disable-line react-hooks/exhaustive-deps
  const nudge = useMemo(() => tasterNudge(s, course, today, weak), [s.styleTaste, s.styleFocus, course, today, weak]); // eslint-disable-line react-hooks/exhaustive-deps
  const tier = useMemo(() => (courseProfile(course)?.keySession ? matrixTierOf(s, drillSettingsOf(s), {}, starts) : 2), [course, s.courseStart, starts]); // eslint-disable-line react-hooks/exhaustive-deps
  const base = 1 - (tier <= 1 ? DAY_SHARES.techBeginner : DAY_SHARES.tech);
  // owner 2026-12-11: on the new daily plan the tilt moves the Technique / Improvisation time (dailyAllocation
  // daTiltPlan / allocate); the card speaks of that pair's shares. A track record without both areas (classical-only piano) has nothing to tilt.
  const da = daOn(s, course);
  const daAxes = useMemo(() => {
    if (!da) return null;
    return axesOf(course, tracksOf(s, course).tracks).filter((a) => !a.dose);
  }, [da, course, s.styleFocus, s.courseTracks]); // eslint-disable-line react-hooks/exhaustive-deps
  const daLine = (improv: number): string | null => {
    const t = daAxes ? daTiltPlan(daAxes, improv) : null;
    return t ? daTiltShareLine(t.tilt)[lang] : null;
  };
  const lineOf = (improv: number): string | null => (da ? daLine(improv) : tiltLine({ improv }, base, lang));
  // the weekly summary may word the tilt and the taster (sent only once the server's prompt knows them, AI_TILT_SERVER)
  useEffect(() => {
    if (today_) return; // the Insights card feeds the weekly summary; the Today card only asks
    setWeeklyExtra(tilt || nudge ? { ...(tilt ? { tilt: { improvShare: Math.round((base + tilt.improv) * 100), from: Math.round(base * 100), reasons: tilt.reasons.map((r) => r.en) } } : {}), ...(nudge ? { taster: { style: STYLE_TEXT[nudge.style].en, reason: nudge.reason.en } } : {}) } : null);
    return () => setWeeklyExtra(null);
  }, [tilt, nudge, base, today_]);
  const coachTaster = s.styleTaste?.coach;
  const asked = !!coachTaster && coachTaster.course === course && coachTaster.style === nudge?.style;
  const shown0 = answered ?? (tilt ? { week, improv: tilt.improv, answer: null as null | 'yes' | 'no' } : null);
  // nothing the new plan can move (no Technique / Improvisation pair): no tilt to offer
  const shownLine = shown0 ? lineOf(shown0.improv) : null;
  const shown = shownLine ? shown0 : null;
  // the points the plan moves this week
  const ptsNow = Math.round(Math.abs(activeTilt(answered, today) * 100));
  if (today_ && (answered || !tilt || !shown)) return null;
  if (!shown && !nudge) return null;
  return (
    <Card className={`ct-card${today_ ? ' ct-today' : ''}`} title={he ? 'הצעת המאמן לשבוע' : "The coach's suggestion for the week"} data-coach-tilt={shown ? (shown.answer ?? 'open') : 'taster'} data-coach-tilt-today={today_ ? '1' : undefined}>
      {shown && (
        <div className="ct-tilt" data-tilt={Math.round(shown.improv * 100)}>
          <p className="ct-line" dir="auto">{shownLine && <BidiText text={shownLine} />}</p>
          {tilt && tilt.reasons.length > 0 && !answered && (
            <ul className="ct-reasons">
              {tilt.reasons.map((r) => (
                <li key={r.en} dir="auto">
                  {r[lang]}
                </li>
              ))}
            </ul>
          )}
          {!answered ? (
            <div className="ct-actions">
              <Button size="sm" variant="primary" onClick={() => onSettings({ aiTilt: { week, improv: shown.improv, answer: 'yes', ...(tilt?.reasons.length ? { reasons: tilt.reasons } : {}) } })} data-tilt-accept="1">
                {he ? 'לקבל' : 'Accept'}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => onSettings({ aiTilt: { week, improv: shown.improv, answer: 'no' } })} data-tilt-decline="1">
                {he ? 'לא השבוע' : 'Not this week'}
              </Button>
            </div>
          ) : (
            <div className="ct-answer" data-tilt-answer={answered.answer}>
              <p className="ct-hint">{answered.answer === 'yes' ? (he ? `התוכנית היומית של השבוע כבר כוללת את זה: עוד ${countNoun(ptsNow, 'נקודות', 'he')}.` : `This week's daily plan already includes it: ${ptsNow} more points.`) : he ? 'התוכנית היומית נשארת כמו שהיא השבוע.' : 'The daily plan stays as it is this week.'}</p>
              <Button size="sm" variant="ghost" onClick={() => onSettings({ aiTilt: { ...answered, answer: answered.answer === 'yes' ? 'no' : 'yes' } })} data-tilt-toggle="1">
                {answered.answer === 'yes' ? (he ? 'לבטל' : 'Undo') : he ? 'בכל זאת לקבל' : 'Accept after all'}
              </Button>
            </div>
          )}
        </div>
      )}
      {nudge && !today_ && (
        <div className="ct-taster" data-coach-taster={nudge.style}>
          <p className="ct-line">
            {he ? 'טעימת סגנון: ' : 'A style taster: '}
            <b>{STYLE_TEXT[nudge.style][lang]}</b>
          </p>
          <p className="ct-hint">
            {nudge.reason[lang]}
            {he ? ' — סגנון שמאמן בדיוק את זה.' : ' — a style that trains exactly this.'}
          </p>
          {asked ? (
            <p className="ct-hint" data-coach-taster-asked="1">
              {he ? 'הטעימה מחכה לכם במסך היום.' : 'The taster is waiting for you on Today.'}
            </p>
          ) : (
            <Button size="sm" variant="tonal" onClick={() => onSettings({ styleTaste: { ...(s.styleTaste ?? {}), since: s.styleTaste?.since ?? today, coach: { style: nudge.style, course, day: today } } })} data-coach-taster-go="1">
              {he ? 'להציג במסך היום' : 'Show it on Today'}
            </Button>
          )}
        </div>
      )}
      <p className="k-note">{he ? 'מחושב במכשיר מתוך מה שנמדד.' : 'Computed on this device from what was measured.'}</p>
    </Card>
  );
}
