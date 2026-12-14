// The practice session's end screen (docs/SPEC-PRACTICE-SESSION.md §5, §6, §11.4, §11.6). Props only — fed by
// engine/sessionReward.ts sessionReward() and engine/momentum.ts momentum(); no store access.
//
// Above the fold on a 375 px phone: Toni proud, the minutes counting up, what was done, the milestone (one big in the
// celebration style, in the Paper look; up to two chips), the week ring against the goal, the Momentum ring and the
// stretch minutes. Below: the totals, the one graph, tomorrow, "raise the goal" (§6), "How was it?". Share and Done stay
// in a bar at the bottom. A calm teacher's tone: no emoji, no exclamation marks.

import { useEffect, useState, type ReactNode } from 'react';
import { Button, Stats } from './kit';
import { Icon, type IconKey } from './icons';
import { PracticeCalendar } from './OverTimeCharts';
import { SmallLine } from './ProgressOverTime';
import type { Momentum } from '../engine/momentum';
import { BOOST_AT, momentumLine } from '../engine/momentum';
import { levelUpRewards, type LevelUp } from '../engine/progressModel';
import { badgeName, shelfLine } from '../engine/badgeText';
import { levelUpAlsoBadges, shelfRest, type SessionBadges } from '../engine/badgeMoment';
import { BadgeCard } from './BadgeCard';
import { useCourse } from './courseContext';
import { progressStores } from './courseProgress';
import { writeAxisSession } from './axisWriters';
import { axisReaders } from '../storage/axisRows';
import { LevelUpLines, LevelUpMoment, useSessionLevelUps } from './LevelUp';
import { LevelMark } from './LevelMark';
import { LevelText } from './LevelText';
import { AxisName } from './AxisName';
import { RoundEndRowSlot } from './RoundBrief';
import { graphTitle, headlineLine, hm, milestoneText, stretchText, tomorrowText, type GraphChoice, type Milestone, type MilestoneKind, type SessionReward } from '../engine/sessionReward';
import { countNoun } from '../engine/plural';

type Lang = 'he' | 'en';

const S = {
  min: { he: 'דק׳', en: 'min' },
  week: { he: 'השבוע', en: 'This week' },
  days: { he: 'ימים', en: 'Days' },
  month: { he: 'החודש', en: 'This month' },
  year: { he: 'השנה', en: 'This year' },
  ofGoal: { he: 'מתוך', en: 'of' },
  onLast: { he: 'יותר משבוע שעבר', en: 'on last week' },
  momentum: { he: 'מומנטום', en: 'Momentum' },
  persistence: { he: 'התמדה', en: 'Persistence' },
  progress: { he: 'התקדמות', en: 'Progress' },
  weekRing: { he: 'דקות השבוע מול היעד', en: "This week's minutes against the goal" },
  totals: { he: 'סיכומים', en: 'Totals' },
  share: { he: 'שיתוף', en: 'Share' },
  done: { he: 'סיום', en: 'Done' },
  raise: { he: (n: number) => `להעלות ל-${countNoun(n, 'דקות', 'he')} ביום?`, en: (n: number) => `Make it ${countNoun(n, 'minutes', 'en')} a day?` },
  raiseWhy: { he: 'שלושה שבועות ברצף עמדת ביעד.', en: 'Three weeks in a row at your goal.' },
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

const reduced = () => typeof document === 'undefined' || document.documentElement.dataset.motion === 'reduced';

/** The minutes counting up to their number (instant with reduced motion, and on the server). */
function useCountUp(n: number, ms = 900): number {
  const [v, setV] = useState(() => (reduced() ? n : 0));
  useEffect(() => {
    if (reduced() || n <= 0) return setV(n);
    let raf = 0;
    const t0 = performance.now();
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / ms);
      setV(Math.round(n * (1 - (1 - k) ** 3)));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [n, ms]);
  return v;
}

/** A ring: one or two arcs (shares 0..1) around a number. */
function Ring({ parts, label, children, size = 64 }: { parts: { share: number; cls: string }[]; label: string; children: ReactNode; size?: number }) {
  const r = 26;
  const C = 2 * Math.PI * r;
  let at = 0;
  return (
    <span className="se-ring" role="img" aria-label={label}>
      <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true">
        <circle cx={32} cy={32} r={r} fill="none" className="se-ring-track" strokeWidth={6} />
        {parts.map((p, i) => {
          const len = Math.max(0, Math.min(1, p.share)) * C * (parts.length > 1 ? 0.5 : 1);
          const off = at;
          at += (parts.length > 1 ? 0.5 : 1) * C;
          return len > 0 ? <circle key={i} cx={32} cy={32} r={r} fill="none" className={p.cls} strokeWidth={6} strokeLinecap="round" strokeDasharray={`${len} ${C}`} strokeDashoffset={-off} transform="rotate(-90 32 32)" /> : null;
        })}
      </svg>
      <span className="se-ring-num">{children}</span>
    </span>
  );
}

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

function MinutesBars({ g, lang }: { g: Extract<GraphChoice, { kind: 'minutes' }>; lang: Lang }) {
  const w = 300, h = 110, pad = { l: 8, r: 8, t: 10, b: 18 };
  const max = Math.max(1, g.lastWeekAvgMin, ...g.days.map((d) => d.min));
  const bw = (w - pad.l - pad.r) / 7;
  const y = (v: number) => h - pad.b - (v / max) * (h - pad.t - pad.b);
  const letters = lang === 'he' ? ['ב', 'ג', 'ד', 'ה', 'ו', 'ש', 'א'] : ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  return (
    <div className="pt-chart" dir="ltr" data-graph="minutes">
      <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={g.days.map((d) => `${d.day}: ${d.min}`).join(', ')}>
        {g.days.map((d, i) => (
          <g key={d.day}>
            {d.min > 0 && d.day <= g.today && <rect x={pad.l + i * bw + 6} y={y(d.min)} width={bw - 12} height={h - pad.b - y(d.min)} rx={4} className={d.day === g.today ? 'se-bar se-bar-today' : 'se-bar'} />}
            <text x={pad.l + i * bw + bw / 2} y={h - 4} textAnchor="middle" className="tg-tick">{letters[i]}</text>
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
  const color = 'var(--c2-acc, #6250d6)';
  const title = graphTitle(g)[lang];
  return (
    <section className="se-graph" data-graph-kind={g.kind}>
      <h2>{title}</h2>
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

/** §11.4 on Today: the week's Momentum as a small tile (the persistence and progress arcs, the score, one line). */
export function MomentumTile({ m, lang, onOpen }: { m: Momentum; lang: Lang; onOpen?: () => void }) {
  return (
    <button type="button" className="tc-card st-stat st-momentum" onClick={onOpen} data-today-momentum={m.score}>
      <Ring size={36} parts={[{ share: m.persistence / 50, cls: 'se-arc-persist' }, { share: m.progress / 50, cls: 'se-arc-progress' }]} label={`${S.momentum[lang]} ${m.score}: ${S.persistence[lang]} ${Math.round(m.persistence)}, ${S.progress[lang]} ${Math.round(m.progress)}`}>
        <b dir="ltr">{m.score}</b>
      </Ring>
      <span className="st-momentum-txt">
        <small>{S.momentum[lang]}</small>
        <span className={`st-xs ${m.score >= BOOST_AT ? 'se-boost' : ''}`}>{momentumLine(m)[lang]}</span>
      </span>
    </button>
  );
}

export interface SessionEndProps {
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

export function SessionEnd({ lang, reward: r, momentum, feedback, onShare, onDone, onTotals, onRaiseGoal, levelUps, badges: badgesIn, onBadgesShown }: SessionEndProps) {
  const shown = useCountUp(r.minutes);
  const course = useCourse().active;
  // PM §6.24: the one big moment is a level-up first; the session began about `minutes` ago (plus a margin for saves)
  const [since] = useState(() => Date.now() - (r.minutes + 10) * 60_000);
  // PM §2.8: the session ends here, so the axis write runs now (high-waters, course level, level-up log and its XP)
  const [written, setWritten] = useState<readonly LevelUp[] | null>(null);
  useEffect(() => {
    if (levelUps) return;
    let live = true;
    void writeAxisSession(course)
      .then(({ progress }) => live && setWritten(axisReaders(progress.axisRows).levelUps(course)))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const ups = useSessionLevelUps(levelUps ?? written ?? progressStores().levelUps?.levelUps(course) ?? [], since);
  const top = ups.lines.filter((x) => x.area !== '*' && x.to >= 1).sort((a, b) => b.to - a.to)[0] ?? null;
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
  const head = headlineLine(r.parts)[lang];
  return (
    <main className="session-end" data-session-end={r.minutes}>
      <div className="se-fold">
        <header className="se-head">
          <div>
            <p className="se-min" aria-label={`${r.minutes} ${S.min[lang]}`}>
              <b dir="ltr">{shown}</b> <span>{S.min[lang]}</span>
            </p>
            <h1>{head}</h1>
          </div>
        </header>
        {top ? (
          <section className="se-big" data-milestone="levelUp" aria-live="polite">
            <span className="se-big-art" aria-hidden="true">
              <LevelMark n={top.to} size={40} />
            </span>
            <p>
              <AxisName course={top.course} axis={top.area} /> · <LevelText k="reached" lang={lang} vars={{ n: top.to }} />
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
        {/* SPEC-DESIGN-PASS §6.6: the rings become Stat3 — This week · Momentum · Days (one source: learnerWeek, §5.2) */}
        <div className="se-stat3" data-week-ring={`${ring.nowMin}/${ring.goalMin}`} {...(momentum ? { 'data-momentum': momentum.score } : {})} aria-label={`${S.weekRing[lang]}: ${ring.nowMin} / ${ring.goalMin}`}>
          <Stats
            items={[
              { id: 'week', label: S.week[lang], value: <bdi dir="ltr">{`${ring.nowMin} / ${ring.goalMin}`}</bdi>, delta: ring.upMin !== null ? <span dir="auto">{`▲ ${ring.upMin} ${S.onLast[lang]}`}</span> : undefined },
              ...(momentum ? [{ id: 'momentum', label: S.momentum[lang], value: <bdi dir="ltr">{momentum.score}</bdi> }] : []),
              { id: 'days', label: S.days[lang], value: <bdi dir="ltr">{ring.days}</bdi> },
            ]}
          />
          {momentum && <p className={`k-note se-mline${momentum.score >= BOOST_AT ? ' se-boost' : ''}`}>{momentumLine(momentum)[lang]}</p>}
        </div>
        {r.stretch && <p className="se-stretch">{stretchText(r.stretch)[lang]}</p>}
        {/* SKILLS-FIX §1.5 rule 3: a round put off this session, in an area not worked since */}
        <RoundEndRowSlot course={course} lang={lang} />
      </div>

      <div className="se-more">
        <button type="button" className="se-totals" onClick={onTotals} disabled={!onTotals} aria-label={S.totals[lang]}>
          {(
            [
              ['week', r.totals.weekMs],
              ['month', r.totals.monthMs],
              ['year', r.totals.yearMs],
            ] as const
          ).map(([k, ms]) => (
            <span key={k}>
              <small>{S[k][lang]}</small>
              <b>{hm(ms, lang)}</b>
            </span>
          ))}
        </button>
        <Graph g={r.graph} lang={lang} />
        {r.tomorrow && <p className="se-tomorrow">{tomorrowText(r.tomorrow)[lang]}</p>}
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
      </div>

      <LevelUpMoment records={ups.moment} lang={lang} onContinue={ups.dismiss} alsoBadges={luBadges.map((b) => badgeName(b, lang))} />
      {cardNow && badges && <BadgeCard badge={badges.badge} also={badges.also} lang={lang} onDone={() => setCardDone(true)} />}
      <footer className="se-actions">
        <Button size="lg" variant="ghost" icon={<Icon k="share" size={16} />} onClick={onShare} data-se-share="1">
          {S.share[lang]}
        </Button>
        <Button size="lg" variant="primary" onClick={onDone} data-se-done="1">
          {S.done[lang]}
        </Button>
      </footer>
    </main>
  );
}
