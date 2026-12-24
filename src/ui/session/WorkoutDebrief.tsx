// The daily workout's end (docs/SPEC-PRACTICE-SESSION.md §5, §6, §11.4, §11.6) on the ONE session frame (engine unification
// wave 1, memory unified-debrief): the frame's lead says "Practice done" and what was done, with the minutes; the facts
// card holds the week against the goal, Momentum and the practice days (engine/sessionFrame/summary.ts workoutFrame);
// tomorrow is the Next line; Share and Done sit in the frame's action bar. The workout's own blocks go under them: the one
// milestone (a level-up first), the level-up lines and badge shelf line, the small milestones, the stretch minutes, the
// totals, the one graph, "raise the goal" and "How was it?". The level-up moment and the badge card are the frame's
// overlays. Props only — fed by engine/sessionReward.ts and engine/momentum.ts. A calm teacher's tone: no emoji, no
// exclamation marks.

import { dayLetter } from '../Streak';
import { useEffect, useState, type ReactNode } from 'react';
import { Button, Tap } from '../kit';
import { Icon, type IconKey } from '../icons';
import { PracticeCalendar } from '../OverTimeCharts';
import { SmallLine } from '../ProgressOverTime';
import type { Momentum } from '../../engine/momentum';
import { MOMENTUM_HIGH, momentumLine } from '../../engine/momentum';
import { levelUpRewards, type LevelUp } from '../../engine/progressModel';
import { badgeName, shelfLine } from '../../engine/badgeText';
import { levelUpAlsoBadges, shelfRest, type SessionBadges } from '../../engine/badgeMoment';
import { workoutFrame } from '../../engine/sessionFrame/summary';
import { BadgeCard } from '../BadgeCard';
import { useCourse } from '../courseContext';
import { progressStores } from '../courseProgress';
import { sessionUpsOf, writeAxisSession } from '../axisWriters';
import { LevelUpLines, LevelUpMoment, momentOrder, SharedTail, TrackLead, useSessionLevelUps } from '../LevelUp';
import { LevelMark } from '../LevelMark';
import { LevelText } from '../LevelText';
import { AxisName, SubPath } from '../AxisName';
import { RoundEndRowSlot } from '../RoundBrief';
import { graphTitle, headlineLine, hm, milestoneText, stretchText, tomorrowText, totalsCells, type GraphChoice, type Milestone, type MilestoneKind, type SessionReward } from '../../engine/sessionReward';
import { countNoun } from '../../engine/plural';
import { SessionFrame } from './SessionFrame';

type Lang = 'he' | 'en';

const S = {
  min: { he: 'דק׳', en: 'min' },
  month: { he: 'החודש', en: 'This month' },
  year: { he: 'השנה', en: 'This year' },
  totals: { he: 'סיכומים', en: 'Totals' },
  share: { he: 'שיתוף', en: 'Share' },
  raise: {
    he: (n: number) => `להעלות ל-${countNoun(n, 'דקות', 'he')} ביום?`,
    en: (n: number) => `Make it ${countNoun(n, 'minutes', 'en')} a day?`,
  },
  raiseWhy: {
    he: 'שלושה שבועות ברצף עמדת ביעד.',
    en: 'Three weeks in a row at your goal.',
  },
  yes: { he: 'כן', en: 'Yes' },
  notNow: { he: 'לא עכשיו', en: 'Not now' },
  lastAvg: { he: 'ממוצע שבוע שעבר', en: "Last week's average" },
} as const;

const GLYPH: Record<MilestoneKind, IconKey> = {
  hours: 'clock',
  sessions: 'check',
  streak: 'flame',
  longest: 'trophy',
  bestWeek: 'trophy',
  bestMonth: 'trophy',
  average: 'up',
  weekGoal: 'target',
  itemClosed: 'star',
  keyFilled: 'trophy',
};

function BigMilestone({ m, lang }: { m: Milestone; lang: Lang }) {
  return (
    <section className="se-big" data-milestone={m.kind} aria-live="polite">
      <span className="se-big-art" aria-hidden="true">
        <Icon k={GLYPH[m.kind]} size={34} />
      </span>
      <p>{milestoneText(m)[lang]}</p>
    </section>
  );
}

export function MinutesBars({ g, lang }: { g: Extract<GraphChoice, { kind: 'minutes' }>; lang: Lang }) {
  const w = 300,
    h = 110,
    pad = { l: 8, r: 8, t: 10, b: 18 };
  const max = Math.max(1, g.lastWeekAvgMin, ...g.days.map((d) => d.min));
  const bw = (w - pad.l - pad.r) / 7;
  const y = (v: number) => h - pad.b - (v / max) * (h - pad.t - pad.b);
  // (each bar is named by its own date: the learner's week may start on Sunday, and Friday's bar stood over "ש", 2026-12-25)
  // the week starts on its first day at the reading start: in Hebrew (RTL) the first day is the rightmost bar and the days run
  // leftwards (the SVG itself stays LTR, so the slot is mirrored here)
  const slot = (i: number) => (lang === 'he' ? 6 - i : i);
  return (
    <div className="pt-chart" dir="ltr" data-graph="minutes">
      <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={g.days.map((d) => `${d.day}: ${d.min}`).join(', ')}>
        {g.days.map((d, i) => (
          <g key={d.day}>
            {d.min > 0 && d.day <= g.today && (
              <rect x={pad.l + slot(i) * bw + 6} y={y(d.min)} width={bw - 12} height={h - pad.b - y(d.min)} rx={4} className={d.day === g.today ? 'se-bar se-bar-today' : 'se-bar'} />
            )}
            <text x={pad.l + slot(i) * bw + bw / 2} y={h - 4} textAnchor="middle" className="tg-tick">
              {dayLetter(d.day, lang)}
            </text>
          </g>
        ))}
        {g.lastWeekAvgMin > 0 && <line x1={pad.l} x2={w - pad.r} y1={y(g.lastWeekAvgMin)} y2={y(g.lastWeekAvgMin)} className="pt-target" />}
      </svg>
      {g.lastWeekAvgMin > 0 && <small className="se-graph-key">{`${S.lastAvg[lang]}: ${g.lastWeekAvgMin} ${S.min[lang]}`}</small>}
    </div>
  );
}

function Graph({ g, lang }: { g: GraphChoice; lang: Lang }) {
  // §6.6: the calendar and lines in accent tints (never a course hue that may be yellow)
  const color = 'var(--c2-acc)';
  const title = graphTitle(g)[lang];
  return (
    <section className="sf-card sf-block se-graph" data-graph-kind={g.kind}>
      <h3>{title}</h3>
      {g.kind === 'improvement' ? (
        <SmallLine pts={g.pts} color={color} name={title} lang={lang} fmt={(v) => (g.unit === 'bpm' ? `♩${Math.round(v)}` : `${Math.round(v * 100)}%`)} />
      ) : g.kind === 'average' ? (
        <SmallLine pts={g.pts} color={color} name={title} lang={lang} fmt={(v) => `${Math.round(v)}′`} />
      ) : g.kind === 'minutes' ? (
        <MinutesBars g={g} lang={lang} />
      ) : (
        <PracticeCalendar days={g.days} color={color} lang={lang} weeks={g.weeks} today={g.today} />
      )}
    </section>
  );
}

export interface WorkoutDebriefProps {
  lang: Lang;
  reward: SessionReward;
  /** This week's Momentum (engine/momentum.ts), or null before there is any. */
  momentum?: Momentum | null;
  /** The "How was it?" slot (the existing feedback chips). */
  feedback?: ReactNode;
  onShare: () => void;
  onDone: () => void;
  /** The totals open Progress › Over time. */
  onTotals?: () => void;
  /** §6: the answer to "Make it N minutes a day?" */
  onRaiseGoal?: (yes: boolean) => void;
  /** PM §6.9 / §6.11: this session's level-up records (the `ax:<course>:log:level` log); absent = read from the
   *  registered log (ui/courseProgress.ts) since the session began. */
  levelUps?: readonly LevelUp[];
  /** SPEC-BADGES §6.1–6.2: this session's badge moment, shown here at the session end (App picks it, one per session). */
  badges?: SessionBadges | null;
  /** SPEC-BADGES §6: the badge moment was shown (card dismissed, or the level-up carrying it closed) — the host clears
   *  it so a remount of this screen never shows the card twice. */
  onBadgesShown?: () => void;
}

export function WorkoutDebrief({ lang, reward: r, momentum, feedback, onShare, onDone, onTotals, onRaiseGoal, levelUps, badges: badgesIn, onBadgesShown }: WorkoutDebriefProps) {
  const course = useCourse().active;
  // PM §6.24: the one big moment is a level-up first; the session began about `minutes` ago (plus a margin for saves)
  const [since] = useState(() => Date.now() - (r.minutes + 10) * 60_000);
  // PM §2.8: the session ends here, so the axis write runs now (high-waters, course level, level-up log and its XP)
  const [written, setWritten] = useState<readonly LevelUp[] | null>(null);
  useEffect(() => {
    if (levelUps) return;
    let live = true;
    void writeAxisSession(course)
      .then(({ progress }) => live && setWritten(sessionUpsOf(progress, course)))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const ups = useSessionLevelUps(levelUps ?? written ?? progressStores().levelUps?.levelUps(course) ?? [], since);
  const top = momentOrder(ups.lines.filter((x) => x.area !== '*' && x.to >= 1))[0] ?? null;
  // SPEC-BADGES §6.2 / §6.4: one moment. A level-up leads and the badges join its "Also" line; else the badge card; the
  // rest is the "+N badges on the shelf" line. Once a level-up led on this screen, no badge card follows it.
  const moments = levelUpRewards(ups.moment).moments.length;
  const [led, setLed] = useState(false);
  useEffect(() => {
    if (moments > 0) setLed(true);
  }, [moments]);
  const [cardDone, setCardDone] = useState(false);
  // this screen keeps the moment it got after the host clears it (shown once); a remount gets none
  const [kept, setBadges] = useState<SessionBadges | null>(badgesIn ?? null);
  useEffect(() => {
    if (badgesIn) setBadges(badgesIn);
  }, [badgesIn]);
  // SPEC-BADGES §12.6: a level-up moment leads and a queued moment waits (it stays in the queue, unshown)
  const badges = kept && !(kept.queued && (moments > 0 || led)) ? kept : null;
  const badgesOver = !!badges && (cardDone || (led && moments === 0));
  useEffect(() => {
    if (badgesOver) onBadgesShown?.();
  }, [badgesOver]); // eslint-disable-line react-hooks/exhaustive-deps
  const luBadges = badges && (moments > 0 || led) ? levelUpAlsoBadges(badges, Math.max(0, moments - 1)) : [];
  const cardNow = !!badges && moments === 0 && !led && !cardDone;
  const shownBadges = !badges ? 0 : moments > 0 || led ? luBadges.length + [badges.badge, ...badges.also].filter((x) => x.def.family === 'L').length : 1 + badges.also.length;
  const restBadges = badges ? shelfRest(badges, shownBadges) : 0;
  const [raised, setRaised] = useState(false);
  const ring = r.ring;
  const totals = totalsCells(r.totals);
  const frame = workoutFrame({
    minutes: r.minutes,
    parts: r.parts,
    ring,
    momentum: momentum?.score ?? null,
    next: r.tomorrow ? tomorrowText(r.tomorrow) : null,
  });
  return (
    <SessionFrame
      mode="exit"
      ownLevelUp
      frame={frame}
      lang={lang}
      onBack={onDone}
      onDone={onDone}
      second={{
        label: S.share,
        go: onShare,
        icon: 'share',
        data: { 'data-se-share': '1' },
      }}
      doneData={{ 'data-se-done': '1' }}
      data={{
        'data-session-end': String(r.minutes),
        'data-debrief': 'workout',
        'data-week-ring': `${ring.nowMin}/${ring.goalMin}`,
        'data-momentum': momentum ? String(momentum.score) : undefined,
        'aria-label': headlineLine(r.parts)[lang],
      }}
      offPlan={
        <>
          {top ? (
            <section className="se-big" data-milestone="levelUp" aria-live="polite">
              <span className="se-big-art" aria-hidden="true">
                <LevelMark n={top.to} size={40} />
              </span>
              <p>
                <TrackLead r={top} lang={lang} />
                {top.sub ? <SubPath course={top.course} area={top.area} sub={top.sub} /> : <AxisName course={top.course} axis={top.area} />} · <LevelText k={top.sub ? 'level' : 'reached'} lang={lang} vars={{ n: top.to }} />
                <SharedTail r={top} lang={lang} />
              </p>
            </section>
          ) : (
            r.big && <BigMilestone m={r.big} lang={lang} />
          )}
          <LevelUpLines records={ups.lines} lang={lang} />
          {restBadges > 0 && (
            <p className="se-badge-line" data-badge-shelf-line={restBadges}>
              {shelfLine(restBadges, lang)}
            </p>
          )}
          {r.small.length > 0 && (
            <ul className="se-chips">
              {r.small.map((m) => (
                <li key={m.kind} data-milestone={m.kind}>
                  <Icon k={GLYPH[m.kind]} size={14} />
                  <span>{milestoneText(m)[lang]}</span>
                </li>
              ))}
            </ul>
          )}
          {momentum && <p className={`k-note se-mline${momentum.score >= MOMENTUM_HIGH ? ' se-boost' : ''}`}>{momentumLine(momentum)[lang]}</p>}
          {r.stretch && <p className="se-stretch">{stretchText(r.stretch)[lang]}</p>}
          {/* SKILLS-FIX §1.5 rule 3: a round put off this session, in an area not worked since */}
          <RoundEndRowSlot course={course} lang={lang} />
        </>
      }
      extra={
        <>
          {/* each number once: the week is the facts card's; the month and the year show only when they hold more */}
          {totals.length > 0 && (
            <Tap className="sf-card se-totals" onClick={onTotals} disabled={!onTotals} aria-label={S.totals[lang]} data-se-totals={totals.map((c) => c.k).join(' ')}>
              {totals.map(({ k, ms }) => (
                <span key={k}>
                  <small>{S[k][lang]}</small>
                  <b>{hm(ms, lang)}</b>
                </span>
              ))}
            </Tap>
          )}
          <Graph g={r.graph} lang={lang} />
          {r.raiseGoal && onRaiseGoal && !raised && (
            <section className="se-raise">
              <p>
                <b>{S.raise[lang](r.raiseGoal.to)}</b> <small>{S.raiseWhy[lang]}</small>
              </p>
              <div>
                <Button size="sm" variant="tonal" onClick={() => (setRaised(true), onRaiseGoal(true))}>
                  {S.yes[lang]}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => (setRaised(true), onRaiseGoal(false))}>
                  {S.notNow[lang]}
                </Button>
              </div>
            </section>
          )}
          {feedback && <div className="se-feedback">{feedback}</div>}
        </>
      }
      overlay={
        <>
          <LevelUpMoment records={ups.moment} lang={lang} onContinue={ups.dismiss} alsoBadges={luBadges.map((b) => badgeName(b, lang))} />
          {cardNow && badges && <BadgeCard badge={badges.badge} also={badges.also} lang={lang} onDone={() => setCardDone(true)} />}
        </>
      }
    />
  );
}
