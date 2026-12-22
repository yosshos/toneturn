// The progress screens' level pieces (docs/SPEC-PROGRESS-MODEL.md v12.18 §6.1, §6.2; prototype slide 2): the course
// level card (the majority rule, the bar to the next level, "N of M areas") and Progress by area (one row per v7 area:
// AxisName, LevelName, the hint, the bar to the next level, never "0 of N", never full below the top). Also the week's
// measured minutes. Rows come from engine/progressView.ts (Stage A from today's items until TV pass 2's stores).

import { useMemo, type ReactNode } from 'react';
import type { CourseId } from '../engine/courses';
import { courseOf } from '../engine/courses';
import { barView, BAR_DRAW_MAX, isShownArea, majorityNeed } from '../engine/progressModel';
import { isPlacedLevel } from '../engine/workingLevel';
import { levelHint, lw, roundBackOf, HINT_TIP, type Lang } from '../engine/levelLabel';
import type { AreaKeys, AreaRow, CourseViewModel } from '../engine/progressView';
import { keyLabel, type KeyRef } from '../engine/practice/keySets';
import { GAPS_SHOWN, gapsText, gapWords, HAND_WORDS, keyGaps, type GapTarget, type KeyGap } from '../engine/practice/keyGaps';
import type { OneHand } from '../engine/practice/passHand';
import { msByDay, type PracticeLedger } from '../engine/practiceTime';
import { maxByDay, resultMsByDay } from '../engine/resultMinutes';
import { intlTag } from '../i18n/translate';
import { localDay } from '../storage/progress';
import { AxisDef, AxisName, SubName } from './AxisName';
import { LevelMark } from './LevelMark';
import { LevelName, PlacedLevel } from './LevelName';
import { LevelText } from './LevelText';
import { KeyNames } from './keyNames';
import '../progress-overview.css';
import '../progress-levels.css';
import { countNoun } from '../engine/plural';
import { PieceNeedLine } from './pieceNeed';

/** §2.4 the hint beside a level, with its tooltip; Ear stays hidden until A-EI-3 (gradeHint returns null). */
export function LevelHint({ course, level, lang }: { course: CourseId; level: number | null; lang: Lang }) {
  const h = levelHint(course, level, lang);
  return h ? (
    <small className="level-hint" title={HINT_TIP[lang]} data-level-hint={level ?? undefined}>
      <bdi dir="ltr">{h}</bdi>
    </small>
  ) : null;
}

/** The width to draw for a bar (never past 92 % below the top; null = draw nothing: have = 0). */
export function drawnOf(bar: AreaRow['bar'], atTop = false): number | null {
  if (!bar) return null;
  const v = barView({ next: bar.next, have: bar.have, need: bar.need, atTop });
  return v?.drawn ?? null;
}

/** §6.2 a row's state line, or null when the level and the bar say it all. */
function stateLine(r: AreaRow, lang: Lang): ReactNode {
  if (r.status === 'placed-only') return r.placed !== null ? <LevelText k="placedOnly" lang={lang} vars={{ n: r.placed }} /> : <LevelText k="noLevel" lang={lang} />;
  if (r.ear) {
    if (r.ear.state === 'ready' && r.ear.readyTier !== null) return <LevelText k="earReady" lang={lang} vars={{ n: r.ear.readyTier }} />;
    if (r.level === null && r.placed !== null) return <LevelText k="placedEar" lang={lang} vars={{ n: r.placed }} />;
  } else if (isPlacedLevel(r.level, r.placed)) return <LevelText k="placedPlay" lang={lang} vars={{ n: r.placed as number }} />;
  // SPEC-AREA-MEASURE §2.4: a ready tier waiting for its round names the check, never "1 exercise"
  if (r.round) return r.round.retryIn ? <LevelText k={roundBackOf(r.round.tier, r.round.retryIn).key} lang={lang} vars={roundBackOf(r.round.tier, r.round.retryIn).vars} /> : <LevelText k="roundReady" lang={lang} vars={{ n: r.round.tier }} />;
  if (r.status === 'material-top' && r.level !== null) return <LevelText k="materialTop" lang={lang} vars={{ n: r.level }} />;
  // owner 2026-12-19: Repertoire names what its next level still needs (the one need engine; on the classical track the
  // need of the sub-area that holds the level, Pieces or Études)
  if (r.need && r.area === 'repertoire') return <PieceNeedLine need={r.need} lang={lang === 'he' ? 'he' : 'en'} area={r.pieceSubs?.find((l) => l.need === r.need)?.sub ?? 'pieces'} className="ar-need" />;
  if (r.status === 'opens-later' && r.bar) return <LevelText k="opensLater" lang={lang} vars={{ n: r.bar.next }} />;
  if (r.status === 'band-ready' && r.bar) return <LevelText k="bandReady" lang={lang} vars={{ n: r.bar.next }} />;
  if (r.level !== null && r.level >= r.top) return <LevelText k="scaleTop" lang={lang} vars={{ n: r.level }} />;
  return null;
}

/** At most this many key names per sub-area in one line ("F♯, A♭, B, E +3"): the line must fit a phone row. */
const KEYS_SHOWN = 4;
function KeyList({ keys, hand, lang = 'en' }: { keys: readonly KeyRef[]; hand?: Record<string, OneHand>; lang?: Lang }) {
  const list = (ks: readonly KeyRef[]) => <KeyNames names={ks.map(keyLabel)} lang={lang} max={KEYS_SHOWN} className="ar-keys" />;
  if (!hand) return list(keys);
  // per-hand tracking: the keys missing whole, then "left hand: D" for the keys whose other hand passed
  const id = (k: KeyRef) => `${((k.pc % 12) + 12) % 12}${k.minor ? 'm' : ''}`;
  const whole = keys.filter((k) => !hand[id(k)]);
  const parts: ReactNode[] = whole.length ? [<span key="w">{list(whole)}</span>] : [];
  for (const h of ['L', 'R'] as const) {
    const ks = keys.filter((k) => hand[id(k)] === h);
    if (ks.length)
      parts.push(
        <span key={h} data-keys-hand={h}>
          {parts.length ? '; ' : ''}
          {HAND_WORDS[h][lang === 'he' ? 'he' : 'en']}: {list(ks)}
        </span>,
      );
  }
  return <>{parts}</>;
}
const subName = (sub: string) => <SubName sub={sub} />;

/** SPEC-PRACTICE-BY-SUBAREA §4.5 "Level 4 ready: 2 required keys left in Scales (F♯, A♭), 1 fading in Lines (E♭)".
 *  Sub-area names stay English (§0); key names are Latin in an LTR isolate. Null when nothing is left or fading. */
export function KeysLeftLine({ k, lang }: { k: AreaKeys; lang: Lang }) {
  const he = lang === 'he';
  const parts: ReactNode[] = [];
  for (const s of k.left.subs) {
    if (s.left.length)
      parts.push(
        <span key={`l-${s.sub}`} data-keys-left={s.sub}>
          {he ? (s.left.length === 1 ? 'סולם חובה אחד ב־' : `${countNoun(s.left.length, 'סולמות', 'he')} חובה ב־`) : `${s.left.length} required ${s.left.length === 1 ? 'key' : 'keys'} left in `}
          {subName(s.sub)} (<KeyList keys={s.left} hand={s.hand} lang={lang} />)
        </span>,
      );
    if (s.fading.length)
      parts.push(
        <span key={`f-${s.sub}`} data-keys-fading={s.sub}>
          {he ? `${s.fading.length} ${s.fading.length === 1 ? 'דוהה' : 'דוהים'} ב־` : `${s.fading.length} fading in `}
          {subName(s.sub)} (<KeyList keys={s.fading} lang={lang} />)
        </span>,
      );
  }
  if (!parts.length) return null;
  return (
    <span className="ar-keyline" data-keys-level={k.level}>
      <LevelText k="keysLeftHead" lang={lang} vars={{ n: k.level }} />{' '}
      {parts.map((p, i) => (
        <span key={i}>
          {i > 0 ? ', ' : ''}
          {p}
        </span>
      ))}
    </span>
  );
}

/**
 * Owner 2026-12-12: what is left for the next level, named exactly — a small mark and one short line, "Level 5:
 * Arpeggios in G and D · Lines in F · +2 more", closest gap first, at most GAPS_SHOWN items. Each item opens that exact
 * drill step in that key (`onOpen`, the app's existing drill-run path). Null when there is no key gap.
 */
export function NextGapsLine({ gaps, lang, onOpen }: { gaps: readonly KeyGap[]; lang: Lang; onOpen?: (t: GapTarget) => void }) {
  if (!gaps.length) return null;
  const he = lang === 'he';
  const shown = gaps.slice(0, GAPS_SHOWN);
  const lv = shown[0].level;
  const rest = gaps.length - shown.length;
  const item = (g: KeyGap) => {
    const w = gapWords(g, he ? 'he' : 'en');
    const keys = w.keys.map((k, i) => (
      <span key={k}>
        {i > 0 ? (i === w.keys.length - 1 ? (he ? ' ו' : ' and ') : ', ') : he ? '' : ' in '}
        {he ? 'ב־' : ''}
        <bdi dir="ltr">{k}</bdi>
      </span>
    ));
    return (
      <>
        <SubName sub={g.sub} hand={g.hand} lang={lang} />
        {he ? ' ' : ''}
        {keys}
        {w.more > 0 && <bdi dir="ltr">{` +${w.more}`}</bdi>}
        {g.level !== lv && (
          <>
            {' '}
            <LevelText k="gapsAt" lang={lang} vars={{ n: g.level }} />
          </>
        )}
      </>
    );
  };
  return (
    <span className="gap-line" data-gaps={gaps.length} data-gaps-level={lv} aria-label={gapsText(gaps, he ? 'he' : 'en')}>
      <i className="gap-mark" aria-hidden="true" />
      <span className="gap-tx">
        <LevelText k="gapsHead" lang={lang} vars={{ n: lv }} />{' '}
        {shown.map((g, i) => (
          <span key={`${g.sub}-${g.minor}-${g.hand ?? ''}`}>
            {i > 0 && ' · '}
            {onOpen && g.target ? (
              <button
                type="button"
                className="gap-item"
                data-gap-target={`${g.target.levelId}@${g.target.key}${g.target.minor ? 'm' : ''}`}
                data-gap-hand={g.hand}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onOpen(g.target!);
                }}
              >
                {item(g)}
              </button>
            ) : (
              <span className="gap-item">{item(g)}</span>
            )}
          </span>
        ))}
        {rest > 0 && (he ? ` · ועוד ${rest}` : ` · +${rest} more`)}
      </span>
    </span>
  );
}

/** §4.5–§4.6 "Already done for Level 5: E, D♭" (only passes of that level's items count). Null when none. */
export function KeysDoneLine({ k, lang }: { k: AreaKeys; lang: Lang }) {
  const keys = [...new Map(k.done.flatMap((d) => d.keys.map((x) => [keyLabel(x.key), x.key] as const))).values()];
  if (!keys.length) return null;
  return (
    <span className="ar-keydone" data-keys-done={k.level + 1}>
      <LevelText k="keysDoneHead" lang={lang} vars={{ n: k.level + 1 }} />{' '}
      <KeyList keys={keys} lang={lang} />
    </span>
  );
}

/** "Not started yet" / "Started" / "No level yet" (SM §8.3): an area with no level never shows "0". */
export function noLevelWords(r: Pick<AreaRow, 'status' | 'interim'>, lang: Lang): string {
  const he = lang === 'he';
  if (r.status === 'not-started') return he ? 'עוד לא התחלתם' : 'Not started yet';
  if (r.status === 'started' && !r.interim) return he ? 'התחלתם' : 'Started';
  return lw('noLevel', lang);
}

/** The one area row (the progress screen's look): a name, its level (or the no-level words), a bar, one short line, and
 *  what opens under it. Progress by area, and Repertoire's sub-area rows (owner 2026-12-20), are this row. */
export function AreaRowView({ name, level, course, lang, noLevel, bar, next, more, ...data }: { name: ReactNode; level: number | null; course: CourseId; lang: Lang; noLevel?: ReactNode; bar?: ReactNode; next?: ReactNode; more?: ReactNode } & Record<`data-${string}`, string | number | undefined>) {
  return (
    <li className="ar-row" {...data}>
      <details>
        <summary>
          <span className="ar-head">
            {name}
            {level !== null ? (
              <>
                <LevelName n={level} lang={lang} />
                <LevelHint course={course} level={level} lang={lang} />
              </>
            ) : (
              <span className="ar-state">{noLevel}</span>
            )}
          </span>
          {bar}
          {next ? <span className="ar-next">{next}</span> : null}
        </summary>
        {more ? <div className="ar-more">{more}</div> : null}
      </details>
    </li>
  );
}

/** A bar of slots (owner 2026-12-20, Repertoire's sub-areas): one cell per piece the next level takes, each a mark the
 *  legend names (done = learned and counted, progress = under way, missing = still needed). */
export function SlotBar({ slots, label }: { slots: readonly ('done' | 'progress' | 'missing')[]; label: string }) {
  if (!slots.length) return null;
  return (
    <span className="ar-bar ar-slots" role="img" aria-label={label} data-ar-slots={slots.join(' ')}>
      {slots.map((m, i) => (
        <i key={i} className={`s-${m}`} />
      ))}
    </span>
  );
}

/** One area: AxisName, LevelName and hint, the bar, "Next: Level n · k exercises" / "2 of 3 exercises"; tap for more. */
export function AreaLevelRow({ r, lang }: { r: AreaRow; lang: Lang }) {
  const he = lang === 'he';
  // (the rank's own bar leads to the level after the reached one: under a placement it would point down)
  const drawn = isPlacedLevel(r.level, r.placed) ? null : drawnOf(r.bar, r.level !== null && r.level >= r.top);
  const st = stateLine(r, lang);
  const left = r.bar ? Math.max(1, r.bar.need - r.bar.have) : 0;
  const keyBar = !!r.bar?.missing.includes('key') && !!r.keys?.left.left;
  const facts = [r.played ? (he ? `${countNoun(r.played, 'תרגילים', 'he')}` : `${r.played} ${r.played === 1 ? 'exercise' : 'exercises'}`) : '', r.passed ? (he ? `${r.passed} עברו` : `${r.passed} passed`) : ''].filter(Boolean);
  return (
    <AreaRowView
      data-area={r.area}
      data-area-level={r.level ?? ''}
      data-area-status={r.status}
      name={<AxisName course={r.course} axis={r.area} />}
      level={r.level}
      course={r.course}
      lang={lang}
      noLevel={noLevelWords(r, lang)}
      bar={
        drawn !== null && r.bar ? (
          <span className="ar-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(drawn * 100)} aria-label={lw('nextLevel', lang, { n: r.bar.next })}>
            <i style={{ width: `${Math.round(Math.min(BAR_DRAW_MAX, drawn) * 100)}%` }} />
          </span>
        ) : undefined
      }
      next={
        st ? (
          st
        ) : keyBar && r.keys ? (
          // SPEC-PRACTICE-BY-SUBAREA §4.5: the bar waits for the level's keys, so the line names them (never "2 of 6 exercises")
          <NextGapsLine gaps={keyGaps([r])} lang={lang} />
        ) : r.bar && r.level !== null ? (
          <>
            {r.bar.have > 0 ? <LevelText k="nextLevel" lang={lang} vars={{ n: r.bar.next }} /> : <LevelText k={left === 1 ? 'nextLevelEx1' : 'nextLevelEx'} lang={lang} vars={{ n: r.bar.next, k: left }} />}
            {r.bar.have > 0 && (
              <span className="ar-cnt">
                <LevelText k="exOf" lang={lang} vars={{ n: r.bar.have, m: r.bar.need }} />
              </span>
            )}
          </>
        ) : r.bar && r.bar.have > 0 ? (
          // §6.2 (2026-12-05): a started area with exercises passed toward its first level says how many — a bar alone
          // beside "Started" read as nothing counted
          <span className="ar-cnt">
            <LevelText k="exOf" lang={lang} vars={{ n: r.bar.have, m: r.bar.need }} />
          </span>
        ) : null
      }
      more={
        <>
          <span>
            <AxisDef course={r.course} axis={r.area} lang={lang} />
          </span>
          {facts.length > 0 && <span>{facts.join(' · ')}</span>}
          {r.provisional && r.level !== null && <LevelText k="provisional" lang={lang} />}
          {r.keys && !keyBar && <KeysLeftLine k={r.keys} lang={lang} />}
          {r.keys && <KeysDoneLine k={r.keys} lang={lang} />}
        </>
      }
    />
  );
}

/** §6.2 Progress by area: every course (voice and Ear included); the not-started areas named in one line. */
export function AreaProgressCard({ view, lang }: { view: CourseViewModel; lang: Lang }) {
  const he = lang === 'he';
  const areas = view.areas.filter((a) => isShownArea(a));
  const shown = areas.filter((a) => a.status !== 'not-started' || a.level !== null || a.placed !== null);
  const rest = areas.filter((a) => !shown.includes(a));
  const order = (a: AreaRow) => (a.level ?? -1) + (a.bar ? Math.min(0.95, a.bar.have / Math.max(1, a.bar.need)) : 0);
  const sorted = [...shown].sort((a, b) => order(b) - order(a));
  return (
    <section className="ov-card ap-card" aria-label={he ? 'התקדמות לפי תחום' : 'Progress by area'} data-area-progress={shown.length}>
      <div className="ov-head">
        <h2 className="ap-title">{he ? 'התקדמות לפי תחום' : 'Progress by area'}</h2>
      </div>
      {sorted.length ? (
        <ul className="ar-list">
          {sorted.map((r) => (
            <AreaLevelRow key={r.area} r={r} lang={lang} />
          ))}
        </ul>
      ) : (
        <p className="ap-empty">
          <LevelText k="areasEmpty" lang={lang} />
        </p>
      )}
      {rest.length > 0 && sorted.length > 0 && (
        <p className="ar-rest">
          {he ? 'עוד לא התחלתם: ' : 'Not started yet: '}
          {rest.map((r, k) => (
            <span key={r.area}>
              {k > 0 && ', '}
              <AxisName course={r.course} axis={r.area} />
            </span>
          ))}
        </p>
      )}
    </section>
  );
}

/** The course bar toward the next level; with no shown level yet (the fallback), toward Level 1. */
export function courseBarOf(view: CourseViewModel): { next: number; have: number; need: number } | null {
  if (view.interim) return null;
  const lv = view.level;
  // a placed course works toward the level after its placement (owner 2026-12-22); only levels reached by practice count
  if (view.placed !== undefined && view.placed < 8) {
    const next = view.placed + 1;
    const counted = view.areas.filter((a) => a.counted && a.status !== 'not-measured' && a.status !== 'opens-later' && a.status !== 'placed-only');
    return { next, have: counted.filter((a) => (a.level ?? -1) >= next).length, need: majorityNeed(counted.length) };
  }
  if (lv.level !== null) return lv.bar;
  if (lv.fallback !== 'first-steps' || !lv.bar) return null;
  const counted = view.areas.filter((a) => a.counted && a.status !== 'not-measured' && a.status !== 'opens-later' && a.status !== 'placed-only');
  return { next: 1, have: counted.filter((a) => (a.level ?? -1) >= 1).length, need: lv.bar.need };
}

/** §6.1 the hero: LevelMark, "Piano · course level", the level and its hint, the bar, the §2.3 line, "N of M areas". */
export function CourseLevelCard({ view, lang, week }: { view: CourseViewModel; lang: Lang; week?: ReactNode }) {
  const c = courseOf(view.course);
  const lv = view.level;
  const shown = view.interim ? null : lv.level;
  const bar = courseBarOf(view);
  const drawn = bar && bar.have > 0 ? Math.min(BAR_DRAW_MAX, bar.have / Math.max(1, bar.need)) : null;
  return (
    <section className="cl-hero" aria-label={lw('courseKicker', lang, { course: c.short[lang] })} data-course-level={shown ?? ''} data-course-fallback={lv.fallback ?? ''} data-course-derived={view.derived ? '1' : undefined}>
      <LevelMark n={shown} size={64} />
      <div className="clh-text">
        <span className="clh-kicker">
          <LevelText k="courseKicker" lang={lang} vars={{ course: c.short[lang] }} />
          {week}
        </span>
        <span className="clh-title">
          {view.placed !== undefined ? (
            <PlacedLevel n={view.placed} lang={lang} />
          ) : shown !== null ? (
            <>
              <LevelName n={shown} lang={lang} />
              <LevelHint course={view.course} level={shown} lang={lang} />
            </>
          ) : view.interim || lv.fallback === 'later' ? null : (
            <LevelName n={0} lang={lang} />
          )}
        </span>
        {drawn !== null && bar && (
          <span className="cl-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(drawn * 100)} aria-label={lw('nextLevel', lang, { n: bar.next })}>
            <i style={{ width: `${Math.round(drawn * 100)}%` }} />
          </span>
        )}
        <span className="clh-why">
          {view.interim ? (
            <LevelText k="noLevel" lang={lang} />
          ) : lv.fallback === 'later' ? (
            <LevelText k="courseLater" lang={lang} />
          ) : bar && bar.have > 0 ? (
            <LevelText k="courseBar" lang={lang} vars={{ next: bar.next, have: bar.have, need: bar.need }} />
          ) : shown !== null && lv.atLevel > 0 ? (
            <LevelText k="courseAreas" lang={lang} vars={{ n: lv.atLevel, m: lv.counted }} />
          ) : null}
        </span>
      </div>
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

/**
 * PM §6.22 / §6.7 the Today weekly card's level line: (1) a level-up this week ("<area> · Level 3 this week"), else (2)
 * the nearest promotion ("<area> · 1 exercise to Level 3"; Ear "<area> · Level 3 ready · a short check is next"). Never a
 * drop, never a zero. The rows are built after the first paint (Today opens fast).
 */
export function WeekLevelLine({ view, lang, today, frame = 'this' }: { view: CourseViewModel | null; lang: Lang; today: string; /** 'last': `today` is last week's last day (the Overview recap): a level-up reads "last week". */ frame?: 'this' | 'last' }) {
  if (!view) return null;
  const weekAgo = new Date(Date.parse(today + 'T12:00:00') - 6 * 86_400_000).toISOString().slice(0, 10);
  const up = view.levelUps.filter((r) => r.area !== '*' && r.to >= 1 && r.day >= weekAgo && r.day <= today).sort((a, b) => b.to - a.to)[0];
  if (up) {
    return (
      <p className="wk-level" data-week-level={`${up.area}:${up.to}`}>
        <AxisName course={up.course} axis={up.area} /> · <LevelText k="level" lang={lang} vars={{ n: up.to }} /> {frame === 'last' ? (lang === 'he' ? 'בשבוע שעבר' : 'last week') : lang === 'he' ? 'השבוע' : 'this week'}
      </p>
    );
  }
  const ready = view.areas.find((a) => a.ear?.state === 'ready' && a.ear.readyTier !== null);
  if (ready) {
    return (
      <p className="wk-level" data-week-level={`${ready.area}:ready`}>
        <AxisName course={ready.course} axis={ready.area} /> · <LevelText k="earReady" lang={lang} vars={{ n: ready.ear!.readyTier! }} />
      </p>
    );
  }
  const near = view.areas.filter((a) => a.counted && a.bar && a.bar.have > 0 && a.level !== null).sort((a, b) => a.bar!.need - a.bar!.have - (b.bar!.need - b.bar!.have))[0];
  if (!near || !near.bar) return null;
  const k = Math.max(1, near.bar.need - near.bar.have);
  return (
    <p className="wk-level" data-week-level={`${near.area}:${near.bar.next}`}>
      <AxisName course={near.course} axis={near.area} /> · <LevelText k={k === 1 ? 'nextLevelEx1' : 'nextLevelEx'} lang={lang} vars={{ n: near.bar.next, k }} />
    </p>
  );
}
