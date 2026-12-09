// Progress → Skills (docs/SPEC-PROGRESS-MODEL.md v12.18 §6.5; prototype slide 4): one radar for every course on its v7
// axes (Ear included): rings at Levels 1 … top, the rim the top level, each axis at (level + min(into, 0.9)) / top so
// nothing reaches the rim below the top; the dashed course ring; hollow points for placed, band-ready and provisional.
// Under it one row per area (AxisName + LevelName), then each area's detail. Retired here: the rating bands and numbers,
// the Ear chord card, the rating trend, the rating-domain list and its "measure this area" buttons, and the
// rating-driven "Recommended next" / "For your level" (§6.5, G1-d).

import type { CourseId } from '../engine/courses';
import { inFingersShare } from '../engine/channelPlan';
import { picksOf, type StyleFocus } from '../engine/styleFocus';
import { STYLE_TEXT, styleOfLevel, type StyleId } from '../engine/styles';
import { catalog, type LevelDef } from '../engine/drills/generate';
import { guitarCatalog } from '../engine/drills/guitar';
import { useCourse } from './courseContext';
import { useEffect, useMemo, useState } from 'react';
import { VOICE_FAMILIES } from '../engine/voiceFamilies';
import { voiceStickyRefs } from '../storage/drillStarts';
import type { SkillId } from '../engine/lesson';
import type { DomainId } from '../engine/rating';
import type { Strings } from '../i18n/strings';
import type { Progress } from '../storage/progress';
import { Icon } from './icons';
import { familyById, levelDrills } from '../engine/drills/plan';
import { TECH_DONE_STARS, techStars } from '../engine/ladderFacts';
import { DEFAULT_DRILL_SETTINGS, type FamilyId } from '../engine/drills/types';
import { weakestLine } from '../engine/rotationSheet';
import type { ModeStats } from '../engine/rotation';
import { EAR_AXIS_SKILLS } from '../engine/axes';
import { BAR_DRAW_MAX } from '../engine/progressModel';
import { lw, type Lang } from '../engine/levelLabel';
import type { AreaRow, CourseViewModel } from '../engine/progressView';
import { useCourseView } from './courseProgress';
import { AxisName, axisDef, axisNameText } from './AxisName';
import { LevelName } from './LevelName';
import { LevelText } from './LevelText';
import { noLevelWords } from './AreaProgress';
import '../progress-levels.css';

/** Progress → Skills for the active course. */
export function SkillMap({
  t,
  lang,
  progress,
  onBack,
  onPractice,
  onPracticeVocal,
  onPlacement,
  styleFocus,
  rotationStats,
  vocabUse,
}: {
  t: Strings;
  lang: Lang;
  progress: Progress;
  onBack: () => void;
  onPractice: (skill: SkillId) => void;
  /** SPEC-VOICE-2 §4.3.1 (:168): Voice's "Practise" opens the Vocal screen on the axis's lowest open level. */
  onPracticeVocal?: (axis: string) => void;
  onPlacement: (domain?: DomainId | null) => void;
  bestLeague?: number;
  /** SPEC-STYLE-FOCUS §4: the "My styles" strip. */
  styleFocus?: StyleFocus;
  /** The scale rotation's mode × function map (SPEC-RBI-ROTATION §3). */
  rotationStats?: ModeStats;
  /** SPEC-LICKS-IN-IMPROV §4: "vocabulary in use", in the improvisation area. */
  vocabUse?: { learned: number; inLanguage: number; share: number } | null;
}) {
  const { active: course, jazzOn } = useCourse();
  const he = lang === 'he';
  // SM §2.6: Improvisation on Voice and Ear shows when a style with improvisation is on (display only, no locks)
  const gated = (course === 'ear' || course === 'voice') && !jazzOn;
  const view = useCourseView(course, progress, gated);
  const areas = view.areas.filter((a) => a.status !== 'not-measured' && !(a.area === 'improv' && gated));
  const items = progress.drillItems ?? {};
  const [open, setOpen] = useState<string | null>(null);
  // SPEC-VOICE-2 §4.3.1 (:147): Voice lists its families too — done = passed here or a sticky pass record (placed is not)
  const vocal = progress.vocal;
  const axisRows = progress.axisRows;
  const voiceDoneRefs = useMemo(() => (course === 'voice' ? new Set([...(vocal?.passed ?? []), ...voiceStickyRefs(axisRows)]) : null), [course, vocal, axisRows]);
  const played = areas.filter((a) => a.status !== 'not-started');
  // the next to work on: the started area furthest below the course level (DA's lag), else the next one to open
  const courseLv = view.interim ? null : view.level.level;
  const lag = (a: AreaRow) => (courseLv ?? 0) - (a.level ?? -1);
  const next = played.length > 1 ? played.reduce((a, b) => (lag(b) > lag(a) ? b : a)) : played.length === 1 ? (areas.find((a) => a.status === 'not-started') ?? null) : null;
  const fingers = Object.values(items).some((x) => x.takes > 0 && x.targetBpm) ? inFingersShare(items) : null;
  const playedFams = useMemo(() => new Set(Object.values(items).filter((x) => x && x.takes > 0).map((x) => String(x.family))), [items]);
  const pick = (id: string) => {
    setOpen(id);
    requestAnimationFrame(() => document.querySelector(`[data-section="${id}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }));
  };
  // DA §10: Today's week strip → its plan sheet → this area's row (opened and scrolled to, once)
  useEffect(() => {
    let id: string | null = null;
    try {
      id = sessionStorage.getItem('toneturn.skillArea');
      sessionStorage.removeItem('toneturn.skillArea');
    } catch {
      /* private mode */
    }
    if (id && areas.some((a) => a.area === id)) pick(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const anyLevel = areas.some((a) => a.level !== null);
  return (
    <main className="panel-screen skillmap" data-skillmap-course={course}>
      <header className="screen-head">
        <button className="icon-btn" onClick={onBack} aria-label={t.back}>
          <Icon k="back" />
        </button>
        <h1>{t.skillMap}</h1>
      </header>
      <p className="field-hint">{he ? 'המפה של התחומים בקורס. לחצו על תחום כדי לראות מה הוא כולל.' : 'The map of the course areas. Tap an area to see what it covers.'}</p>
      {/* owner: no empty displays — the Ear radar waits for the first Ear level (a passed round) */}
      {!(course === 'ear' && !anyLevel) && <LevelRadar view={view} areas={areas} lang={lang} onPick={pick} selected={open} />}
      {courseLv !== null && (
        <p className="radar-key">
          <LevelText k="radarKey" lang={lang} vars={{ n: courseLv, top: view.areas[0]?.top ?? 8 }} />
        </p>
      )}
      <ul className="lv-list" aria-label={t.skillMap}>
        {areas.map((a) => (
          <li key={a.area} data-area-row={a.area}>
            <AxisName course={course} axis={a.area} />
            {a.level !== null ? <LevelName n={a.level} lang={lang} /> : <small className="ar-state">{startedWords(a, lang)}</small>}
          </li>
        ))}
      </ul>
      {next && (
        <p className="sm-next" data-section-next={next.area}>
          {played.length === 1 ? (he ? 'הבא לפתוח: ' : 'Next to open: ') : he ? 'הבא לעבודה: ' : 'Next to work on: '}
          <AxisName course={course} axis={next.area} />
        </p>
      )}
      {!anyLevel && !played.length && (
        <section className="set-card">
          <h2>
            <LevelText k="findLevel" lang={lang} />
          </h2>
          <button className="btn primary" onClick={() => onPlacement()}>
            <LevelText k="findLevel" lang={lang} />
          </button>
        </section>
      )}
      {styleFocus && <MyStyles course={course} focus={styleFocus} items={progress.drillItems} lang={lang} />}
      <section className="sm-areas" aria-label={t.skillMap}>
        {areas.map((a) => (
          <details key={a.area} className="sm-area" data-section={a.area} open={open === a.area} onToggle={(e) => ((e.target as HTMLDetailsElement).open ? setOpen(a.area) : open === a.area && setOpen(null))}>
            <summary>
              <AxisName course={course} axis={a.area} />
              <small>{a.level !== null ? <LevelName n={a.level} lang={lang} /> : noLevelWords(a, lang)}</small>
            </summary>
            <p className="field-hint">{axisDef(course, a.area, lang)}</p>
            {a.level === null && a.status === 'started' && toLevelHint(a, lang) && (
              <p className="field-hint" data-section-tolevel={a.area}>
                {toLevelHint(a, lang)}
              </p>
            )}
            {a.area === 'improv' && <WeakestScale stats={rotationStats} lang={lang} />}
            {a.area === 'technique' && fingers !== null && (
              <p className="field-hint" data-section-fingers={Math.round(fingers * 100)}>
                {he ? 'באצבעות (גם בלי עזרה): ' : 'In the fingers (also without help): '}
                <bdi dir="ltr">{Math.round(fingers * 100)}%</bdi>
              </p>
            )}
            {a.area === 'improv' && vocabUse && (
              <p className="field-hint" data-section-vocab={Math.round(vocabUse.share * 100)}>
                {he ? 'אוצר מילים בשימוש: ' : 'Vocabulary in use: '}
                <bdi dir="ltr">
                  {vocabUse.inLanguage} / {vocabUse.learned}
                </bdi>{' '}
                {he ? 'ליקים בשפה שלי' : 'licks in my language'}
              </p>
            )}
            {a.def.families.length > 0 && course === 'voice' && voiceDoneRefs && (
              <ul className="sm-fams">
                {a.def.families.map((id) => {
                  const f = VOICE_FAMILIES.find((x) => x.id === id);
                  if (!f) return null;
                  return (
                    <li key={id}>
                      <span data-label-kind="topic">{f.title[lang]}</span>
                      <small dir="ltr">
                        {f.refs.filter((r) => voiceDoneRefs.has(r)).length} / {f.refs.length}
                      </small>
                    </li>
                  );
                })}
              </ul>
            )}
            {a.def.families.length > 0 && course !== 'voice' && (
              <ul className="sm-fams">
                {a.def.families.map((id) => {
                  const f = familyById(id as FamilyId);
                  if (!f) return null;
                  const done = f.levels.filter((l) => techStars(l, items, DEFAULT_DRILL_SETTINGS.keyOrder) >= TECH_DONE_STARS).length;
                  // 2026-12-05 (owner: no discouraging zeros; SM §4.5 never "0 of N"): a family practised with no stage
                  // closed yet names the stages in progress; an unplayed one reads "not started yet"
                  const begun = done || !playedFams.has(id) ? 0 : f.levels.filter((l) => levelDrills(l, DEFAULT_DRILL_SETTINGS.keyOrder).some((d) => (items[d.itemId]?.takes ?? 0) > 0)).length;
                  return (
                    <li key={id} data-fam-row={id} data-fam-done={done} data-fam-begun={begun}>
                      <span data-label-kind="topic">{f.title[lang]}</span>
                      {done ? (
                        <small dir="ltr">
                          {done} / {f.levels.length}
                        </small>
                      ) : (
                        <small>{begun ? <LevelText k="stagesInProgress" lang={lang} vars={{ a: begun, b: f.levels.length }} /> : <LevelText k="stagesNotStarted" lang={lang} vars={{ n: f.levels.length }} />}</small>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
            {course === 'ear' ? (
              <button className="link" onClick={() => onPractice((EAR_AXIS_SKILLS[a.area]?.[0] ?? 'intervals') as SkillId)} data-section-practice={a.area}>
                {he ? 'לתרגל' : 'Practice'}
              </button>
            ) : course !== 'voice' ? (
              <button className="link" onClick={() => (location.hash = '/drills')} data-section-practice={a.area}>
                {he ? 'לתרגל' : 'Practice'}
              </button>
            ) : onPracticeVocal ? (
              <button className="link" onClick={() => onPracticeVocal(a.area)} data-section-practice={a.area}>
                {he ? 'לתרגל' : 'Practice'}
              </button>
            ) : null}
          </details>
        ))}
      </section>
    </main>
  );
}

/** A started area with no level yet: what is already there, never an empty "Started" (owner 2026-12-08). */
export function startedWords(a: Pick<AreaRow, 'status' | 'interim' | 'passed' | 'waiting'> & Partial<Pick<AreaRow, 'rep' | 'fresh'>>, lang: Lang): string {
  if (a.status !== 'started' || a.interim) return noLevelWords(a, lang);
  const he = lang === 'he';
  // SPEC-REPERTOIRE-READING §6: what is already there, never a zero
  if (a.rep) {
    const r = a.rep;
    const out: string[] = [];
    if (r.learned) out.push(he ? `${r.learned} ${r.learned === 1 ? 'יצירה נלמדה' : 'יצירות נלמדו'}` : `${r.learned} ${r.learned === 1 ? 'piece' : 'pieces'} learned`);
    if (r.learning) out.push(he ? `לומדים ${r.learning === 1 ? 'יצירה אחת' : `${r.learning} יצירות`}` : `Learning ${r.learning} ${r.learning === 1 ? 'piece' : 'pieces'}`);
    if (r.refresh) out.push(he ? `${r.refresh} מוכנות לרענון` : `${r.refresh} ready for a refresh`);
    if (out.length) return out.join(' · ');
  }
  if (a.fresh && a.fresh.n > 0) return he ? `קוראים מוזיקה חדשה: ${a.fresh.n} עד עכשיו · הרמה מופיעה אחרי ${a.fresh.need} ב־${a.fresh.needDays} ימים` : `Reading new music: ${a.fresh.n} so far · the level shows after ${a.fresh.need} on ${a.fresh.needDays} days`;
  const parts = [he ? 'התחלתם' : 'Started'];
  if (a.passed) parts.push(he ? `${a.passed} עברו` : `${a.passed} passed`);
  if (a.waiting) parts.push(he ? `${a.waiting} מחכים ליום נוסף` : `${a.waiting} waiting for a second day`);
  return parts.join(' · ');
}

/** The way to the first level in plain words: the second-day takes, then what the bar still misses. */
export function toLevelHint(a: Pick<AreaRow, 'waiting' | 'bar'>, lang: Lang): string {
  const he = lang === 'he';
  const out: string[] = [];
  if (a.waiting) out.push(he ? `${a.waiting} תרגילים כבר נקיים ביעד: ביצוע נקי אחד ביום אחר מעביר כל אחד מהם.` : `${a.waiting} ${a.waiting === 1 ? 'exercise is' : 'exercises are'} already clean at the target: one clean take on another day passes each.`);
  const b = a.bar;
  if (b) {
    const more = Math.max(0, b.need - b.have);
    if (b.missing.includes('exercise') && more > 0) out.push(he ? `הצעד הבא: עוד ${more === 1 ? 'תרגיל אחד שונה' : `${more} תרגילים שונים`}.` : `Next step: ${more === 1 ? 'one more different exercise' : `${more} more different exercises`}.`);
    if (b.missing.includes('key')) out.push(out.length > (a.waiting ? 1 : 0) ? (he ? 'ועוד סולם אחד.' : 'And one more key.') : he ? 'הצעד הבא: עוד סולם אחד.' : 'Next step: one more key.');
    // SPEC-REPERTOIRE-READING §2.6 / §6.1: the ladder is never a hidden rule
    if (b.missing.includes('character')) out.push(he ? 'ויצירה באופי אחר (זריזה, לירית או סגנון אחר).' : 'And a piece of another character (agile, lyrical or another style).');
    if (b.missing.includes('period')) out.push(he ? 'ויצירה מתקופה או סגנון אחר.' : 'And a piece from another period or style.');
  }
  return out.join(' ');
}

/**
 * §6.5 the radar: rings at Levels 1 … top, the rim = the top level; value (level + min(into, 0.9)) / top, below the rim
 * until the top level; the dashed course ring; hollow points for placed, band-ready and provisional areas.
 */
export function radarValue(a: Pick<AreaRow, 'level' | 'top' | 'bar' | 'placed'> & { status?: AreaRow['status'] }): { v: number | null; hollowAt: number | null } {
  // owner 2026-12-08: a started area shows as a small hollow point at the centre, never an empty map
  if (a.level === null) return { v: null, hollowAt: a.placed !== null ? Math.max(0.06, a.placed / a.top) : a.status === 'started' ? 0.07 : null };
  if (a.level >= a.top) return { v: 1, hollowAt: null };
  const into = a.bar ? Math.min(0.9, a.bar.into, BAR_DRAW_MAX) : 0;
  return { v: Math.min((a.level + into) / a.top, (a.top - 0.1) / a.top), hollowAt: null };
}

/** translate="no" on an SVG <text> (the runtime's translator skips it; the SVG types lack the attribute). */
const NO_TRANSLATE = { translate: 'no' } as object;

function LevelRadar({ view, areas, lang, onPick, selected }: { view: CourseViewModel; areas: AreaRow[]; lang: Lang; onPick: (id: string) => void; selected: string | null }) {
  const n = Math.max(3, areas.length);
  const top = areas[0]?.top ?? 8;
  const C = { x: 130, y: 120 };
  const R = 92;
  const pt = (k: number, f: number) => {
    const ang = (Math.PI * 2 * k) / n - Math.PI / 2;
    return [C.x + Math.cos(ang) * R * f, C.y + Math.sin(ang) * R * f] as const;
  };
  const ringPts = (f: number) => areas.map((_, k) => pt(k, f).map((x) => x.toFixed(1)).join(',')).join(' ');
  const vals = areas.map(radarValue);
  const measured = vals.filter((x) => x.v !== null).length;
  const courseLv = view.interim ? null : view.level.level;
  const label = areas.map((a) => `${axisNameText(a.course, a.area)} ${a.level === null ? '—' : lw('level', lang, { n: a.level })}`).join(', ');
  return (
    <svg className="radar lv-radar" viewBox="-40 -10 340 260" role="img" aria-label={label} style={{ direction: 'ltr' }} data-radar-axes={areas.length}>
      {Array.from({ length: top }, (_, i) => i + 1).map((lv) => (
        <polygon key={lv} className={lv === top ? 'rim' : 'ring'} points={ringPts(lv / top)} data-ring={lv} />
      ))}
      {courseLv !== null && courseLv > 0 && <polygon className="course-ring" points={ringPts(courseLv / top)} data-course-ring={courseLv} />}
      {measured >= 3 && <polygon className="shape" points={areas.map((_, k) => pt(k, vals[k].v ?? 0.04).map((x) => x.toFixed(1)).join(',')).join(' ')} />}
      {areas.map((a, k) => {
        const { v, hollowAt } = vals[k];
        const hollow = v === null ? hollowAt !== null : a.provisional || a.status === 'band-ready';
        const at = v ?? hollowAt;
        const [lx, ly] = pt(k, 1.22);
        return (
          <g key={a.area} data-axis-v={v === null ? '' : v.toFixed(3)}>
            {at !== null && <circle className={`pt ${hollow ? 'hollow' : ''}`} cx={pt(k, at)[0]} cy={pt(k, at)[1]} r={hollow ? 5 : 4.5} />}
            <text x={lx} y={ly} textAnchor={lx < C.x - 10 ? 'end' : lx > C.x + 10 ? 'start' : 'middle'} dominantBaseline="middle" className={`notranslate ${a.level === null ? 'off' : ''} ${selected === a.area ? 'sel' : ''}`} onClick={() => onPick(a.area)} style={{ cursor: 'pointer' }} {...NO_TRANSLATE} data-axis={`${a.course}:${a.area}`}>
              {axisNameText(a.course, a.area)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** SPEC-RBI-ROTATION §3: the Improvise area reads the mode × function map — its weakest scale, one line. */
function WeakestScale({ stats, lang }: { stats?: ModeStats; lang: Lang }) {
  const line = stats ? weakestLine(stats, lang) : null;
  return line ? (
    <p className="field-hint" data-weakest-scale="1">
      {line}
    </p>
  ) : null;
}

/** A course's styled technique levels, by style (styles.ts tags). */
function styleLevels(course: CourseId, style: StyleId): LevelDef[] {
  const inst = course === 'keys' ? 'piano' : course === 'guitar' || course === 'bass' || course === 'drums' ? course : null;
  if (!inst) return [];
  const fams = inst === 'piano' ? catalog() : guitarCatalog().filter((f) => f.instruments.includes(inst) && !f.retired);
  return fams.flatMap((f) => f.levels.filter((l) => styleOfLevel(l, f) === style));
}

/**
 * SPEC-STYLE-FOCUS §4: no new axis (styles aren't skills) — a strip of the player's styles, each with its stages: the
 * stages closed in its block (Stage words, PM §6.5; the bar never reaches 100 %: G3-bar).
 */
export function MyStyles({ course, focus, items, lang }: { course: CourseId; focus: StyleFocus; items: Progress['drillItems']; lang: Lang }) {
  const he = lang === 'he';
  const rows = picksOf(focus).map((st) => {
    const lv = styleLevels(course, st);
    const done = lv.filter((l) => techStars(l, items ?? {}, DEFAULT_DRILL_SETTINGS.keyOrder) >= TECH_DONE_STARS).length;
    // levels begun count too (never "0 of 11 closed" after practice in the style)
    const begun = done ? 0 : lv.filter((l) => levelDrills(l, DEFAULT_DRILL_SETTINGS.keyOrder).some((d) => (items?.[d.itemId]?.takes ?? 0) > 0)).length;
    return { st, total: lv.length, done, begun };
  });
  return (
    <section className="my-styles" data-my-styles={course} aria-label={he ? 'הסגנונות שלי' : 'My styles'}>
      <h3>{he ? 'הסגנונות שלי' : 'My styles'}</h3>
      <ul>
        {rows.map((r, i) => (
          <li key={r.st} data-my-style={r.st}>
            <b>
              {STYLE_TEXT[r.st][lang]}
              {i === 0 ? (he ? ' · ראשי' : ' · main') : ''}
            </b>
            <small>
              {!r.total ? (
                <LevelText k="noStages" lang={lang} />
              ) : r.done ? (
                <LevelText k="stagesClosed" lang={lang} vars={{ n: r.done }} />
              ) : r.begun ? (
                <LevelText k="stagesInProgress" lang={lang} vars={{ a: r.begun, b: r.total }} />
              ) : (
                <LevelText k="stagesNotStarted" lang={lang} vars={{ n: r.total }} />
              )}
            </small>
            <span className="ms-bar" aria-hidden="true">
              <i style={{ width: `${r.total ? Math.round(100 * Math.min(BAR_DRAW_MAX, r.done / r.total)) : 0}%` }} />
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
