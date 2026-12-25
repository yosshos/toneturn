// Progress → Skills (docs/SPEC-PROGRESS-MODEL.md v12.18 §6.5; prototype slide 4): one radar for every course on its v7
// axes (Ear included): rings at Levels 1 … top, the rim the top level, each axis at (level + min(into, 0.9)) / top so
// nothing reaches the rim below the top; the dashed course ring; hollow points for placed, band-ready and provisional.
// Under it one row per area (AxisName + LevelName), then each area's detail. Retired here: the rating bands and numbers,
// the Ear chord card, the rating trend, the rating-domain list and its "measure this area" buttons, and the
// rating-driven "Recommended next" / "For your level" (§6.5, G1-d).

import { isoTitle } from '../engine/drills/isoLatin';
import { wasPlayed } from '../engine/drills/played';
import { countNoun } from '../engine/plural';
import type { CourseId } from '../engine/courses';
import { inFingersShare } from '../engine/channelPlan';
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
import { Bar, Button, Card, GroupLabel, Row, RowIcon, Rows } from './kit';
import { familyById, levelDrills } from '../engine/drills/plan';
import { TECH_DONE_STARS, techStars } from '../engine/ladderFacts';
import { DEFAULT_DRILL_SETTINGS, type FamilyId } from '../engine/drills/types';
import { weakestLine } from '../engine/rotationSheet';
import type { ModeStats } from '../engine/rotation';
import { EAR_AXIS_SKILLS } from '../engine/areaMap';
import { BAR_DRAW_MAX, isShownArea } from '../engine/progressModel';
import { levelLabel, lw, roundBackLabel, roundBackOf, type Lang } from '../engine/levelLabel';
import type { AreaRow, CourseViewModel } from '../engine/progressView';
import { RoundNextNote } from './RoundBrief';
import { localDay } from '../storage/progress';
import { matrixGained } from './todayTech';
import { instrumentOfCourse } from '../engine/testPlacement';
import { useCourseView, useNextSteps } from './courseProgress';
import { AxisDef, AxisName, SubName, axisNameText } from './AxisName';
import { HeldBack } from './HeldBack';
import { rowHold } from '../engine/areaHold';
import { LevelName, PlacedLevel } from './LevelName';
import { isPlacedLevel } from '../engine/workingLevel';
import { LevelText } from './LevelText';
import { drawnOf, KeysDoneLine, KeysLeftLine, NextGapsLine, noLevelWords } from './AreaProgress';
import { PieceNeedLine, type PieceArea } from './pieceNeed';
import { areaInTrack } from '../engine/subAreas';
import { areaRowsByTrack } from '../engine/practice/trackScope';
import { TrackLabel } from './TopicTree';
import type { TrackLevelsView } from '../engine/trackLevels';
import { keyGaps, type GapTarget } from '../engine/practice/keyGaps';
import '../progress-levels.css';
import { aheadOfRow } from '../engine/practice/levelBar';
import { closedSteps, stepShortName, type ClosedBy } from '../engine/needs';
import { keyShortName } from '../engine/keyNames';
import { levelOfExercise } from '../engine/techniqueAreas';
import { titleHead } from '../engine/drills/coach';
import { AheadRows, barHasAhead, barHasClosed, barHasHand, BarHead, BarLegend, BarSegs, CourseBarCard, GapLine, LevelSteps, PaceLine, sessionStartsOf, stepsOf } from './LevelBar';
import { progressStores, useTrackLevels } from './courseProgress';
import { hasTracks, levelsInTracks } from '../engine/tracks';
import { NextStepName } from './NextStepName';
import { keptSteps } from '../engine/practice/keptSteps';
import { ETUDE_CHOICE_MIN } from '../engine/etudes';
import { isMulti, TrackRadars, TrackTable } from './TrackParts';

/** Progress → Skills for the active course (SPEC-DESIGN-PASS §5.8 + the 2026-12-08 amendment): the full radar with
 *  labels and levels (distance from the centre = the measured level, radarValue), then one card of area rows (the
 *  English name, a Level pill, a bar to the next level, the way there in words; tap a row for its definition and its
 *  sub-areas), My styles, and Find my level as a quiet row at the end. The two-column grid that repeated the list is gone. */
export function SkillMap({
  t,
  lang,
  progress,
  onPractice,
  onPracticeVocal,
  onPlacement,
  onTestArea,
  styles,
  rotationStats,
  vocabUse,
  onCheckNow,
  onOpenGap,
}: {
  t: Strings;
  lang: Lang;
  progress: Progress;
  onBack?: () => void;
  onPractice: (skill: SkillId) => void;
  /** SPEC-VOICE-2 §4.3.1 (:168): Voice's "Practise" opens the Vocal screen on the axis's lowest open level. */
  onPracticeVocal?: (axis: string) => void;
  onPlacement: (domain?: DomainId | null) => void;
  /** SPEC-LEVEL-TEST-ADAPTIVE §2.3 (mockup lt-entry): "Test this area" on an instrument area (opens the scope sheet). */
  onTestArea?: (area: string) => void;
  bestLeague?: number;
  /** The "My styles" strip: the styles the track record holds (trackRecord.recordStyles; none on a one-track course). */
  styles?: StyleId[];
  /** The scale rotation's mode × function map (SPEC-RBI-ROTATION §3). */
  rotationStats?: ModeStats;
  /** SPEC-LICKS-IN-IMPROV §4: "vocabulary in use", in the improvisation area. */
  vocabUse?: { learned: number; inLanguage: number; share: number } | null;
  /** SKILLS-FIX §1.5 rule 7: Check now — the one manual round entry, through the same gate as every module (true: the
   *  round opened, its brief over this screen; false: "Ready next session", nothing starts). */
  onCheckNow?: (area: string) => boolean;
  /** Owner 2026-12-12: a tap on a named next-level gap opens that drill step in that key (the app's drill-run path). */
  onOpenGap?: (t: GapTarget) => void;
}) {
  const { active: course, jazzOn } = useCourse();
  const he = lang === 'he';
  // SM §2.6: Improvisation on Voice and Ear shows when a style with improvisation is on (display only, no locks)
  const gated = (course === 'ear' || course === 'voice') && !jazzOn;
  const view = useCourseView(course, progress, gated);
  // SPEC-MULTI-TRACK §2.1 (option A, owner 2026-12-16): two or more tracks — the table (a column per track) and one radar
  // per track replace the one-shape radar; one track looks exactly as before
  const tv = useTrackLevels(course, progress);
  const multi = isMulti(tv);
  const areas = view.areas.filter((a) => isShownArea(a, gated));
  // AUDIT-TRACK-SUBAREAS item 10: two tracks list every area either track counts (an area of the other track's O sub-areas
  // only is still listed, once, under its own track), each row carrying its track's name
  const listAreas = useMemo(() => {
    if (!multi) return areas;
    const rows = tv.tracks.flatMap((x) => x.areas.filter((a) => areaInTrack(a.area, x.track) && isShownArea(a, gated)));
    return [...new Map([...areas.filter((a) => rows.some((r) => r.area === a.area)), ...rows].map((a) => [a.area, a] as const)).values()];
  }, [multi, areas, tv, gated]);
  const items = progress.drillItems ?? {};
  // docs/mock-closed-step.html: a gap whose step waits for its Harmony step shows closed (the one gate, needs.ts)
  const closedOf = (id: string) => closedSteps(items).get(id) ?? null; // piano step ids only
  const [open, setOpen] = useState<string | null>(null);
  // SPEC-VOICE-2 §4.3.1 (:147): Voice lists its families too — done = passed here or a sticky pass record (placed is not)
  const vocal = progress.vocal;
  const axisRows = progress.axisRows;
  const voiceDoneRefs = useMemo(() => (course === 'voice' ? new Set([...(vocal?.passed ?? []), ...voiceStickyRefs(axisRows)]) : null), [course, vocal, axisRows]);
  // the one next step (engine/nextStep.ts), the same one the overview, What's next and Today name
  const next = useNextSteps(course, progress, gated)[0] ?? null;
  // owner 2026-12-12 (docs/mock-level-progress.html): the piano's segmented bars, a step chart per area, the pace line
  const barred = areas.some((a) => a.levelBar);
  const starts = useMemo(() => (barred ? sessionStartsOf(view, items, progressStores().pieces ?? []) : []), [barred, view, items]);
  const steps = useMemo(() => (barred ? stepsOf(view, starts) : null), [barred, view, starts]);
  const today = localDay(new Date());
  // §5: the "+N new exercises opened" the drills screen kept for this course's instrument (3 days), shown by the pace line
  const gInst = instrumentOfCourse(course);
  const gained = barred && gInst ? matrixGained(today, gInst) : 0;
  // SKILLS-FIX §1.5 rule 7: Check now on a waiting row (not in a retry wait), through the one gate (App's round host shows
  // the brief, the takes and the end); the area whose gate was closed says "Ready next session"
  const [nextNote, setNextNote] = useState<string | null>(null);
  const fingers = Object.values(items).some((x) => x.takes > 0 && x.targetBpm) ? inFingersShare(items) : null;
  const playedFams = useMemo(() => new Set(Object.values(items).filter((x) => wasPlayed(x)).map((x) => String(x.family))), [items]);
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
  const practise = (a: AreaRow) =>
    course === 'ear' ? () => onPractice((EAR_AXIS_SKILLS[a.area]?.[0] ?? 'intervals') as SkillId) : course !== 'voice' ? () => (location.hash = '/drills') : onPracticeVocal ? () => onPracticeVocal(a.area) : null;
  return (
    <div className="skillmap k-skills" data-skillmap-course={course} aria-label={t.skillMap}>
      {/* owner: no empty displays — the Ear radar waits for the first Ear level (a passed round) */}
      {multi && (
        <>
          <Card className="sm-track-card">
            <TrackTable view={tv} lang={lang} onArea={pick} onChange={() => openTracksSetting(course)} />
          </Card>
          <Card className="sm-radar-card sm-track-radars">
            <TrackRadars view={tv} lang={lang} />
          </Card>
        </>
      )}
      {!multi && !(course === 'ear' && !anyLevel) && (
        <Card className="sm-radar-card">
          <LevelRadar view={view} areas={areas} lang={lang} onPick={pick} selected={open} labels />
          <p className="k-note sm-radar-note">
            <LevelText k="radarNote" lang={lang} />
            {areas.some((a) => isPlacedLevel(a.level, a.placed) && a.level === null) && (
              <span className="sm-radar-placed">
                <i className="lv-marker hollow lb-lg-placed" aria-hidden="true" /> <LevelText k="placedLegend" lang={lang} />
              </span>
            )}
          </p>
        </Card>
      )}
      {next?.doNext && (
        <p className="sm-next" data-section-next={next.doNext.area}>
          {he ? 'הצעד הבא: ' : 'Next step: '}
          <NextStepName next={next} lang={lang} />
        </p>
      )}
      {barred && (
        <div className="sm-lb" data-sm-level-bars="1">
          <CourseBarCard view={view} lang={lang} legend={false} next={null} />
          <PaceLine view={view} lang={lang} sessionStarts={starts} />
          {/* SPEC-DAILY-WORKOUT §5 (Progress page and key page): "+N new exercises opened" when the tier rose, beside the pace
              line since the keys projection panel left (2026-12-13, no two layers); read only, kept by the drills screen */}
          {gained > 0 && (
            <p className="today-gained sm-gained" data-gained={gained}>
              {he ? (gained === 1 ? 'תרגיל חדש אחד נפתח' : `+${gained} תרגילים חדשים נפתחו`) : `+${gained} new ${gained === 1 ? 'exercise' : 'exercises'} opened`}
            </p>
          )}
          <BarLegend lang={lang} hand={areas.some((a) => barHasHand(a.levelBar))} ahead={areas.some(barHasAhead)} placed={view.placed !== undefined || areas.some((a) => isPlacedLevel(a.level, a.placed))} closed={!!onOpenGap && areas.some((a) => !!a.levelBar && barHasClosed(a.levelBar, null, { closed: closedOf }))} unit={he ? 'בלוק = תת־תחום · משבצת = סולם, יצירה או פריט חדש · הקו: העליות שלך לאורך הסשנים' : 'block = sub-area · cell = key, piece or fresh item · the line: your rises over sessions'} />
        </div>
      )}
      <GroupLabel>{he ? 'תחומים' : 'Areas'}</GroupLabel>
      <div className="k-rows sm-areas" role="list" aria-label={t.skillMap}>
        {listAreas.map((a) => {
          const go = practise(a);
          return (
            <details key={a.area} className="sm-area" role="listitem" data-section={a.area} data-area-row={a.area} open={open === a.area} onToggle={(e) => ((e.target as HTMLDetailsElement).open ? setOpen(a.area) : open === a.area && setOpen(null))}>
              <summary>
                {multi ? <TrackAreaLines tv={tv} a={a} lang={lang} onOpenGap={onOpenGap} steps={steps?.get(a.area)} sessions={starts.length} closed={closedOf} /> : <AreaLine a={a} lang={lang} onOpenGap={onOpenGap} steps={steps?.get(a.area)} sessions={starts.length} closed={closedOf} />}
              </summary>
              <div className="sm-more">
                <p className="sm-def">
                  <AxisDef course={course} axis={a.area} lang={lang} />
                </p>
                {/* after a failed round the summary line already says when the check comes back: no second line */}
                {a.round && a.level !== null && !a.round.retryIn && (
                  <p className="sm-def" data-section-round={a.area}>
                    {roundWords(a.round, a.round.tier, lang)}
                  </p>
                )}
                {/* owner 2026-12-20: after a failed round, the retry tests only the items that missed; the rest stay passed */}
                {a.round?.retry && a.round.retry.retest && a.round.retry.kept.length + a.round.retry.pending.length > 0 && a.round.retry.failed.length > a.round.retry.pending.length && <RetryItemsLine round={a.round} lang={lang} />}
                {a.keys && !(a.bar?.missing.includes('key') && a.keys.left.left > 0) && a.keys.left.subs.length > 0 && (
                  <p className="sm-def" data-section-keys={a.area}>
                    <KeysLeftLine k={a.keys} lang={lang} />
                  </p>
                )}
                {a.keys && a.keys.done.length > 0 && (
                  <p className="sm-def" data-section-keys-done={a.area}>
                    <KeysDoneLine k={a.keys} lang={lang} />
                  </p>
                )}
                {a.level === null && a.status === 'started' && toLevelHint(a, lang) && (
                  <p className="sm-def" data-section-tolevel={a.area}>
                    {toLevelHint(a, lang)}
                  </p>
                )}
                {a.round && !a.round.retryIn && a.round.kind !== 'ear-sprt' && onCheckNow && (
                  <Button size="md" variant="primary" onClick={() => (onCheckNow(a.area) ? setNextNote(null) : setNextNote(a.area))} data-check-now={a.area}>
                    {lw('roundCheckNow', lang)}
                  </Button>
                )}
                {nextNote === a.area && <RoundNextNote lang={lang} />}
                {a.area === 'improv' && <WeakestScale stats={rotationStats} lang={lang} />}
                {a.area === 'technique' && fingers !== null && (
                  <p className="sm-def" data-section-fingers={Math.round(fingers * 100)}>
                    {he ? 'באצבעות (גם בלי עזרה): ' : 'In the fingers (also without help): '}
                    <bdi dir="ltr">{Math.round(fingers * 100)}%</bdi>
                  </p>
                )}
                {a.area === 'improv' && vocabUse && (
                  <p className="sm-def" data-section-vocab={Math.round(vocabUse.share * 100)}>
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
                      const done = f.refs.filter((r) => voiceDoneRefs.has(r)).length;
                      return (
                        <li key={id}>
                          <span data-label-kind="topic">{f.title[lang]}</span>
                          {done ? (
                            <small dir="ltr">
                              {done} / {f.refs.length}
                            </small>
                          ) : (
                            <small>{he ? countNoun(f.refs.length, 'שלבים', 'he') : countNoun(f.refs.length, 'steps', 'en')}</small>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
                {a.def.families.length > 0 && course !== 'voice' && (
                  <ul className="sm-fams">
                    {a.def.families.map((id) => {
                      const fam = familyById(id as FamilyId);
                      if (!fam) return null;
                      // the learner's tracks decide which steps a family lists (tracks.ts stepInTracks): a classical-only learner's
                      // accompaniment row has no stride steps, and a family that is all another track's is not listed at all
                      const f = hasTracks(course) ? { ...fam, levels: levelsInTracks(fam.levels, progressStores().tracks, keptSteps(items, progressStores().tracks)) } : fam;
                      if (!f.levels.length) return null;
                      const done = f.levels.filter((l) => techStars(l, items, DEFAULT_DRILL_SETTINGS.keyOrder) >= TECH_DONE_STARS).length;
                      // 2026-12-05 (owner: no discouraging zeros; SM §4.5 never "0 of N"): a family practised with no stage
                      // closed yet names the stages in progress; an unplayed one shows its stage count only
                      const begun = done || !playedFams.has(id) ? 0 : f.levels.filter((l) => levelDrills(l, DEFAULT_DRILL_SETTINGS.keyOrder).some((d) => wasPlayed(items[d.itemId]))).length;
                      return (
                        <li key={id} data-fam-row={id} data-fam-done={done} data-fam-begun={begun}>
                          <span data-label-kind="topic">{f.title[lang]}</span>
                          {done ? (
                            <small dir="ltr">
                              {done} / {f.levels.length}
                            </small>
                          ) : (
                            <small>{begun ? <LevelText k="stagesInProgress" lang={lang} vars={{ a: begun, b: f.levels.length }} /> : <LevelText k="stagesCount" lang={lang} vars={{ n: f.levels.length }} />}</small>
                          )}
                          {(done > 0 || begun > 0) && <Bar value={Math.min(BAR_DRAW_MAX, (done + begun * 0.4) / Math.max(1, f.levels.length))} label={f.title[lang]} />}
                        </li>
                      );
                    })}
                  </ul>
                )}
                {go && (
                  <Button size="sm" variant="tonal" onClick={go} data-section-practice={a.area}>
                    {he ? 'לתרגל' : 'Practice'}
                  </Button>
                )}
                {onTestArea && !a.def.repertoire && (
                  <Button size="sm" variant="ghost" onClick={() => onTestArea(a.area)} data-section-test={a.area}>
                    {he ? 'לבדוק את התחום הזה' : 'Test this area'}
                  </Button>
                )}
              </div>
            </details>
          );
        })}
      </div>
      {!!styles?.length && !multi && <MyStyles course={course} styles={styles} items={progress.drillItems} lang={lang} />}
      <Rows>
        <Row icon={<RowIcon k="find" />} name={<LevelText k="findLevel" lang={lang} />} hint={he ? 'בדיקה קצרה לכל קורס' : 'A short test per course'} onClick={() => onPlacement()} data-sm-find="1" />
      </Rows>
    </div>
  );
}

/** §2.1 the track header's "Change" link: the course's Course settings, scrolled to Tracks (SPEC-COURSE-ENTRY E5). */
export function openTracksSetting(course: string): void {
  try {
    sessionStorage.setItem('toneturn.openTracks', '1');
  } catch {
    /* private mode */
  }
  location.hash = `/course/${course}/settings`;
}

/** Repertoire, fed by pieces (its row names the next level's need, ui/pieceNeed.tsx): the Pieces need. */
const pieceArea = (a: Pick<AreaRow, 'area'>): PieceArea | null => (a.area === 'repertoire' ? 'pieces' : null);

/** Owner 2026-12-19 (docs/mock-repertoire-etudes.html, skill map): Repertoire on the classical track as one tile with two
 *  sub-area lines, Pieces and Études (English names in their own isolate), each with its level pill, its cells toward its
 *  next level and its need line; a legend names the cells. */
export function PieceSubLines({ a, lang }: { a: AreaRow; lang: Lang }) {
  const he = lang === 'he';
  const subs = a.pieceSubs ?? [];
  if (!subs.length) return null;
  const all = subs.every((l) => l.counts);
  return (
    <span className="sm-psubs" data-piece-subs={subs.length}>
      {all && <small className="sm-hint sm-psubs-note">{he ? 'יצירות ואטיודים נספרים יחד לקראת הרמה הבאה.' : 'Pieces and études both count toward the next level.'}</small>}
      {subs.map((l) => (
        <span key={l.sub} className="sm-psub" data-piece-sub={l.sub} data-piece-sub-level={l.level ?? ''} data-piece-sub-counts={l.counts ? 1 : 0}>
          <span className="sm-psub-hd">
            <b>
              <bdi>{l.sub === 'pieces' ? 'Pieces' : 'Études'}</bdi>
            </b>
            {l.level !== null ? (
              <span className="k-pill">
                <LevelName n={l.level} lang={lang} />
              </span>
            ) : (
              <small className="sm-state">{he ? 'עוד לא התחיל' : 'Not started'}</small>
            )}
          </span>
          {l.cells.length > 0 && l.next !== null && (
            <span className="sm-cells" role="img" aria-label={he ? `${l.cells.filter((c) => c.mark !== 'left').length} מתוך ${l.cells.length} לקראת ${levelLabel(l.next, 'he')}` : `${l.cells.filter((c) => c.mark !== 'left').length} of ${l.cells.length} toward ${levelLabel(l.next, 'en')}`}>
              {l.cells.map((c) => (
                <i key={c.id} className={c.mark !== 'left' ? 'f' : ''} />
              ))}
            </span>
          )}
          {!l.counts && l.openTop !== undefined && (
            // owner round 2 (2026-12-18): Études holds the Repertoire level once every level has its études
            <small className="sm-hint" data-etudes-line="adding">
              <LevelText k={l.openTop >= 0 ? 'etudesAdding' : 'etudesAdding0'} lang={lang} vars={{ n: l.openTop, k: ETUDE_CHOICE_MIN }} />
            </small>
          )}
          <PieceNeedLine need={l.need} lang={lang} area={l.sub} />
        </span>
      ))}
      {subs.some((l) => l.cells.length > 0) && <PieceSubLegend lang={lang} />}
    </span>
  );
}
/** The cells' legend under a list that shows sub-area lines (every set of marks has a legend). */
export function PieceSubLegend({ lang }: { lang: Lang }) {
  const he = lang === 'he';
  return (
    <small className="k-note sm-cells-legend" data-piece-sub-legend="1">
      <span className="sm-cells sm-cells-key" aria-hidden="true">
        <i className="f" />
        <i />
      </span>
      {he ? 'תא מלא הוא משהו שכבר נעשה לקראת הרמה הבאה; תא ריק עוד חסר.' : 'A filled cell is something already done toward the next level; an empty one is still needed.'}
    </small>
  );
}
/** AUDIT-TRACK-SUBAREAS items 9-10: an area as a learner of two tracks reads it. An area both tracks share (every sub-area
 *  shared) is one line labelled Shared; every other area is one line per track that counts it, each labelled with its track:
 *  that track's level, its bar, what it still needs for its next level and its "from Level N" sub-areas. */
export function TrackAreaLines({ tv, a, lang, onOpenGap, steps, sessions = 0, closed }: { tv: TrackLevelsView; a: AreaRow; lang: Lang; onOpenGap?: (t: GapTarget) => void; steps?: [number, number][]; sessions?: number; closed?: (id: string) => ClosedBy | null }) {
  const { shared, byTrack } = areaRowsByTrack(tv, a.area);
  const parts = shared ? [{ t: 'shared' as const, row: shared }] : byTrack.map((x) => ({ t: x.track, row: x.row }));
  if (!parts.length) return <AreaLine a={a} lang={lang} onOpenGap={onOpenGap} steps={steps} sessions={sessions} closed={closed} />;
  return (
    <span className="sm-trackrows" data-area-tracks={a.area}>
      {parts.map((x, i) => (
        <span key={x.t} className="sm-trackrow" data-area-track={x.t}>
          <span className="sm-trackrow-h">
            <TrackLabel t={x.t} lang={lang} />
          </span>
          <AreaLine a={x.row} lang={lang} onOpenGap={onOpenGap} steps={i === 0 ? steps : undefined} sessions={sessions} closed={closed} />
        </span>
      ))}
    </span>
  );
}

/** One area row's line: the English name, a Level pill (or "Not started" once, dim), a bar to the next level, and the
 *  way there in words ("2 of 3 exercises to Level 3"). Never "0 of N", never a full bar below the top. */
export function AreaLine({ a, lang, onOpenGap, steps, sessions = 0, closed }: { a: AreaRow; lang: Lang; onOpenGap?: (t: GapTarget) => void; steps?: [number, number][]; sessions?: number; /** The one gate (needs.ts closedSteps): a gap closed by its Harmony step. */ closed?: (levelId: string) => ClosedBy | null }) {
  // owner 2026-12-12: an area with sub-areas (the piano) shows its segmented bar to the next level, one gap line and its
  // level over sessions; the plain bar and the key lines below stay for every other course (one layer per course)
  if (a.levelBar)
    return (
      <span className="sm-line sm-line-lb" data-area-level={a.level ?? ''} data-area-status={a.status}>
        <BarHead course={a.course} bar={a.levelBar} lang={lang} state={a.unchecked ? noLevelWords(a, lang) : undefined} end={steps ? <span className="lb-end">{<LevelSteps pts={steps} sessions={sessions} level={a.level} />}</span> : undefined} />
        {a.pieceSubs ? (
          // owner 2026-12-19: Repertoire · Pieces and Repertoire · Études, one line each (no separate Études row)
          <PieceSubLines a={a} lang={lang} />
        ) : (
          <>
            <BarSegs bar={a.levelBar} lang={lang} labels={a.levelBar.segs.length > 1} />
            <HeldBack hold={rowHold(a)} name={(id) => <SubName sub={id} />} lang={lang === 'he' ? 'he' : 'en'} className="lb-gap" />
            {/* owner 2026-12-19: a piece-fed area whose next level misses a named condition says WHAT (one line); with only
                pieces missing, the gap line names them ("add a Level 4 piece", the piece under way) */}
            {pieceArea(a) && a.need && a.need.kind !== 'exercise' ? <PieceNeedLine need={a.need} lang={lang} area={pieceArea(a)!} /> : <GapLine bar={a.levelBar} lang={lang} open={onOpenGap ? { drill: onOpenGap, ...(closed ? { closed } : {}) } : undefined} />}
          </>
        )}
        <AheadRows ahead={aheadOfRow(a)} lang={lang} />
      </span>
    );
  const drawn = isPlacedLevel(a.level, a.placed) ? null : drawnOf(a.bar, a.level !== null && a.level >= a.top);
  const st = a.level === null ? startedWords(a, lang) : null;
  const b = a.bar;
  const left = b ? Math.max(1, b.need - b.have) : 0;
  // owner 2026-12-12: the keys the next level still needs, named: the whole hint when only keys hold the level, else
  // a second line under the exercise hint
  const gaps = a.keys && a.keys.left.left > 0 ? keyGaps([a]) : [];
  const keyHeld = !!b && gaps.length > 0 && b.missing.includes('key') && !b.missing.includes('exercise');
  return (
    <span className="sm-line" data-area-level={a.level ?? ''} data-area-status={a.status}>
      <span className="sm-line-hd">
        <b>
          <AxisName course={a.course} axis={a.area} />
        </b>
        {isPlacedLevel(a.level, a.placed) ? (
          <PlacedLevel n={a.placed as number} lang={lang} />
        ) : a.level !== null ? (
          <span className="k-pill">
            <LevelName n={a.level} lang={lang} />
          </span>
        ) : (
          <small className="sm-state">{a.status === 'not-started' ? (a.unchecked ? noLevelWords(a, lang) : lang === 'he' ? 'עוד לא התחיל' : 'Not started') : st}</small>
        )}
      </span>
      {drawn !== null && b && <Bar value={Math.min(BAR_DRAW_MAX, drawn)} label={lw('nextLevel', lang, { n: b.next })} />}
      {a.pieceSubs ? (
        <PieceSubLines a={a} lang={lang} />
      ) : pieceArea(a) && a.need ? (
        // owner 2026-12-19: Repertoire names WHAT its next level still needs, never a bare count
        <PieceNeedLine need={a.need} lang={lang} area={pieceArea(a)!} />
      ) : a.round && a.level !== null ? (
        <small className="sm-hint" data-area-round={a.round.tier}>
          {a.round.retryIn ? <LevelText k={roundBackOf(a.round.tier, a.round.retryIn).key} lang={lang} vars={roundBackOf(a.round.tier, a.round.retryIn).vars} /> : <LevelText k="roundReady" lang={lang} vars={{ n: a.round.tier }} />}
        </small>
      ) : keyHeld ? (
        // SPEC-PRACTICE-BY-SUBAREA §4.5: the next level waits for its keys; the line names them
        <small className="sm-hint">
          <NextGapsLine gaps={gaps} lang={lang} onOpen={onOpenGap} />
        </small>
      ) : (
        b &&
        a.status !== 'not-started' &&
        a.level !== null &&
        a.level < a.top && (
          <small className="sm-hint">
            {b.have > 0 ? <LevelText k="toNext" lang={lang} vars={{ have: b.have, need: b.need, n: b.next }} /> : <LevelText k={left === 1 ? 'toNext1' : 'toNextK'} lang={lang} vars={{ k: left, n: b.next }} />}
          </small>
        )
      )}
      {!a.round && !keyHeld && gaps.length > 0 && (
        <small className="sm-hint sm-gaps">
          <NextGapsLine gaps={gaps} lang={lang} onOpen={onOpenGap} />
        </small>
      )}
      {a.level !== null && a.level >= a.top && (
        <small className="sm-hint">
          <LevelText k="scaleTop" lang={lang} vars={{ n: a.level }} />
        </small>
      )}
      <AheadRows ahead={aheadOfRow(a)} lang={lang} />
    </span>
  );
}

/** The strongest measured area (the highest radar value), or null before any level. */
export function strongestArea(areas: AreaRow[]): AreaRow | null {
  const m = areas.map((a) => ({ a, v: radarValue(a).v })).filter((x) => x.v !== null) as { a: AreaRow; v: number }[];
  return m.length ? m.reduce((x, y) => (y.v > x.v ? y : x)).a : null;
}

/** A started area with no level yet: what is already there, never an empty "Started" (owner 2026-12-08). */
export function startedWords(a: Pick<AreaRow, 'status' | 'interim' | 'passed' | 'waiting' | 'unchecked'> & Partial<Pick<AreaRow, 'rep' | 'fresh' | 'round' | 'area'>>, lang: Lang): string {
  if (a.status !== 'started' || a.interim) return noLevelWords(a, lang);
  const he = lang === 'he';
  // §4.2 a first level waiting for its round says so (the evidence line under it counted toward a level already reached)
  if (a.round && !a.round.retryIn) return he ? `מוכנים לרמה ${a.round.tier}` : `Ready for Level ${a.round.tier}`;
  // SPEC-REPERTOIRE-READING §6: what is already there, never a zero
  if (a.rep) {
    const r = a.rep;
    const out: string[] = [];
    if (r.learned) out.push(he ? `${r.learned} ${r.learned === 1 ? 'יצירה נלמדה' : 'יצירות נלמדו'}` : `${r.learned} ${r.learned === 1 ? 'piece' : 'pieces'} learned`);
    if (r.learning) out.push(he ? `לומדים ${r.learning === 1 ? 'יצירה אחת' : `${countNoun(r.learning, 'יצירות', 'he')}`}` : `Learning ${r.learning} ${r.learning === 1 ? 'piece' : 'pieces'}`);
    if (r.refresh) out.push(he ? `${r.refresh} מוכנות לרענון` : `${r.refresh} ready for a refresh`);
    if (out.length) return [...(a.unchecked ? [noLevelWords(a, lang)] : []), ...out].join(' · ');
  }
  // SPEC-AREA-MEASURE §3.4: By ear counts phrases played back on first hearing, the same rule
  // (once an exercise has passed, the passed count below says more than the attempt count)
  if (a.fresh && a.fresh.n > 0 && !a.passed && a.area === 'byear') return he ? `משפטים חדשים מהשמיעה: ${a.fresh.n} · הרמה מופיעה אחרי ${a.fresh.need} ${countNoun(a.fresh.needDays, 'סשנים', 'he', 'ב')}` : `New phrases by ear: ${a.fresh.n} · the level shows after ${a.fresh.need} in ${countNoun(a.fresh.needDays, 'sessions', 'en')}`;
  if (a.fresh && a.fresh.n > 0 && !a.passed) return he ? `קוראים מוזיקה חדשה: ${a.fresh.n} עד עכשיו · הרמה מופיעה אחרי ${a.fresh.need} ${countNoun(a.fresh.needDays, 'סשנים', 'he', 'ב')}` : `Reading new music: ${a.fresh.n} so far · the level shows after ${a.fresh.need} in ${countNoun(a.fresh.needDays, 'sessions', 'en')}`;
  const parts = [he ? 'התחלתם' : 'Started'];
  if (a.passed) parts.push(he ? `${a.passed} עברו` : `${a.passed} passed`);
  if (a.waiting) parts.push(he ? `${a.waiting} מחכים לסשן נוסף` : `${a.waiting} waiting for a second session`);
  return parts.join(' · ');
}

/** Owner 2026-12-20: "The check tests only: <exercise> · <exercise>. The rest stay passed."
 *  Named as the miss line names an exercise: Hebrew isolates each Latin run (isoTitle), never a whole name (a name may
 *  hold a comma, and no isolate may hold a list). The names: the served pool's drill titles (they name their key), else the step's short name with
 *  its key. One line for the Skill map and the failed round's end card (RetryOnlyLine). */
export function RetryItemsLine({ round, lang }: { round: NonNullable<AreaRow['round']>; lang: Lang }) {
  const b = round.retry!;
  // owner 2026-12-21: the clean takes still waiting for a clean practice take (`pending`) are "the rest" of the line
  const names = b.failed.filter((id) => !b.pending.includes(id)).map((id) => {
    const c = round.pool?.cands.find((x) => x.exerciseId === id);
    if (c) return titleHead(c.drill.title[lang]);
    const lv = levelOfExercise(id);
    const k = b.keys[id];
    const n = stepShortName(lv)?.[lang] ?? lv;
    return k !== undefined && k !== null ? `${n} (${keyShortName(k)})` : n;
  });
  return <RetryOnlyLine names={names} lang={lang} />;
}

export function RetryOnlyLine({ names, lang }: { names: readonly string[]; lang: Lang }) {
  return (
    <p className="sm-def" data-section-retry={names.length}>
      <LevelText k="roundRetryOnly" lang={lang} />{' '}
      {names.map((n, i) => (
        <span key={i} data-retry-item={i}>
          {`${i > 0 ? ' · ' : ''}${lang === 'he' && !n.includes('\u2068') ? isoTitle(n) : n}`}
        </span>
      ))}
      {'. '}
      <LevelText k="roundRetryKept" lang={lang} />
    </p>
  );
}

/** The way to the first level in plain words: the second-day takes, then what the bar still misses. */
/** §2.4 the promotion round in one line ("Level 3 ready · …"); after a failed round, when the check comes back (never a bare not-yet). */
export function roundWords(r: AreaRow['round'] | null, tier: number, lang: Lang): string {
  const he = lang === 'he';
  const kind = r?.kind;
  // SPEC-AREA-MEASURE §2.4: never "failed", never a count of days; the check comes back after more practice sessions
  if (r?.retryIn) return roundBackLabel(tier, r.retryIn, lang);
  // SKILLS-FIX §1.4: one protocol — a light warm-up before each known item, about 3 minutes; owner 2026-12-20: an exam,
  // cold + random (items not played in the last 2 hours), the same session once ready
  if (kind === 'cold-takes') return he ? `רמה ${tier} מוכנה · בדיקה של 3 דקות מאשרת אותה: 3 תרגילים שעברתם, בהגרלה, שלא ניגנתם בשעתיים האחרונות, כל אחד אחרי חימום קל.` : `Level ${tier} ready · a 3-minute check confirms it: 3 passed exercises drawn at random, none played in the last 2 hours, each after a light warm-up.`;
  // SPEC-SKILLS-FIX §3.1 rule 6: the improvisation round, 3 solos over level charts in keys never practised
  if (kind === 'unseen-blocks') return he ? `רמה ${tier} מוכנה · בדיקה קצרה מאשרת אותה: 3 סולואים על מהלכים, בסולמות שלא תרגלתם.` : `Level ${tier} ready · a short check confirms it: 3 solos over changes, in keys you have not practiced.`;
  if (kind === 'fresh-items') return he ? `רמה ${tier} מוכנה · בדיקה של 2 דקות מאשרת אותה: קטע חדש אחד בכל אחד מ־⁨2–3⁩ סולמות, בטמפו היעד.` : `Level ${tier} ready · a 2-minute check confirms it: one new passage in each of 2–3 keys, at the target tempo.`;
  // the Ear round (its own screen, earLevel.ts): the check is named, its content is the Ear screen's
  return he ? `רמה ${tier} מוכנה · בדיקה קצרה מאשרת אותה.` : `Level ${tier} ready · a short check confirms it.`;
}

export function toLevelHint(a: Pick<AreaRow, 'waiting' | 'bar'> & Partial<Pick<AreaRow, 'round'>>, lang: Lang): string {
  const he = lang === 'he';
  const out: string[] = [];
  if (a.waiting) out.push(he ? `${a.waiting} תרגילים כבר נקיים ביעד: ביצוע נקי אחד בסשן אחר מעביר כל אחד מהם.` : `${a.waiting} ${a.waiting === 1 ? 'exercise is' : 'exercises are'} already clean at the target: one clean take in another session passes each.`);
  const b = a.bar;
  if (b) {
    const more = Math.max(0, b.need - b.have);
    if (b.missing.includes('exercise') && more > 0) out.push(he ? `הצעד הבא: עוד ${more === 1 ? 'תרגיל אחד שונה' : `${more} תרגילים שונים`}.` : `Next step: ${more === 1 ? 'one more different exercise' : `${more} more different exercises`}.`);
    if (b.missing.includes('key')) out.push(out.length > (a.waiting ? 1 : 0) ? (he ? 'ועוד סולם אחד.' : 'And one more key.') : he ? 'הצעד הבא: עוד סולם אחד.' : 'Next step: one more key.');
    // SPEC-REPERTOIRE-READING §2.6 / §6.1: the ladder is never a hidden rule
    if (b.missing.includes('character')) out.push(he ? 'ויצירה באופי אחר (זריזה, לירית או סגנון אחר).' : 'And a piece of another character (agile, lyrical or another style).');
    if (b.missing.includes('period')) out.push(he ? 'ויצירה מתקופה או סגנון אחר.' : 'And a piece from another period or style.');
    // a ready tier waits for its round (Repertoire has none: owner 2026-12-18)
    if (b.missing.includes('round')) out.push(roundWords(a.round ?? null, b.next, lang));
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

/** Two lines for a long area name ("Harmony &" / "voicings"); short names stay on one line. */
function nameLines(s: string): string[] {
  if (s.length <= 12) return [s];
  const mid = s.length / 2;
  let cut = -1;
  for (let i = 0; i < s.length; i++) if (s[i] === ' ' && (cut < 0 || Math.abs(i - mid) < Math.abs(cut - mid))) cut = i;
  return cut < 0 ? [s] : [s.slice(0, cut), s.slice(cut + 1)];
}

/**
 * The level radar (SPEC-DESIGN-PASS §5.8, amendment 2026-12-08): rings at Levels 1 … top, the dashed course ring, the
 * shape at the measured levels (radarValue: the distance from the centre IS the level). Full: every area named on two
 * lines with its level under it, tap to open. Mini (the Overview card): the shape only, 120 px, no labels.
 */
export function LevelRadar({ view, areas, lang, onPick, selected, labels = true, mini = false }: { view: CourseViewModel; areas: AreaRow[]; lang: Lang; onPick?: (id: string) => void; selected?: string | null; labels?: boolean; mini?: boolean }) {
  const n = Math.max(3, areas.length);
  const top = areas[0]?.top ?? 8;
  const size = mini ? 120 : 230;
  const C = size / 2;
  const R = size / 2 - 6;
  const full = labels && !mini;
  const padX = full ? 92 : 3;
  const padY = full ? 44 : 3;
  const pt = (k: number, f: number) => {
    const ang = (Math.PI * 2 * k) / n - Math.PI / 2;
    return [C + Math.cos(ang) * R * f, C + Math.sin(ang) * R * f] as const;
  };
  const ringPts = (f: number) => areas.map((_, k) => pt(k, f).map((x) => x.toFixed(1)).join(',')).join(' ');
  const vals = areas.map(radarValue);
  const measured = vals.filter((x) => x.v !== null).length;
  const courseLv = view.interim ? null : view.level.level;
  const label = areas.map((a) => `${axisNameText(a.course, a.area)} ${a.level === null ? '—' : lw('level', lang, { n: a.level })}`).join(', ');
  const axesAttr = mini ? { 'data-radar-mini': areas.length } : { 'data-radar-axes': areas.length };
  return (
    <svg className={`lv-radar k-radar${mini ? ' mini' : ''}`} viewBox={`${-padX} ${-padY} ${size + padX * 2} ${size + padY * 2}`} role="img" aria-label={label} style={{ direction: 'ltr', maxWidth: size + padX * 2 }} {...axesAttr}>
      {Array.from({ length: top }, (_, i) => i + 1).map((lv) => (
        <polygon key={lv} className={lv === top ? 'rim' : lv % 2 ? 'ring' : 'ring alt'} points={ringPts(lv / top)} data-ring={lv} />
      ))}
      {areas.map((a, k) => {
        const [x, y] = pt(k, 1);
        return <line key={a.area} className="spoke" x1={C} y1={C} x2={x.toFixed(1)} y2={y.toFixed(1)} />;
      })}
      {courseLv !== null && courseLv > 0 && <polygon className="course-ring" points={ringPts(courseLv / top)} data-course-ring={courseLv} />}
      {measured >= 3 && <polygon className="shape" points={areas.map((_, k) => pt(k, vals[k].v ?? 0.04).map((x) => x.toFixed(1)).join(',')).join(' ')} />}
      {areas.map((a, k) => {
        const { v, hollowAt } = vals[k];
        const hollow = v === null ? hollowAt !== null : a.provisional || a.status === 'band-ready';
        const at = v ?? hollowAt;
        const [lx, ly0] = pt(k, 1.1);
        const anchor = lx < C - 6 ? 'end' : lx > C + 6 ? 'start' : 'middle';
        const lines = nameLines(axisNameText(a.course, a.area));
        const rows = lines.length + (a.level !== null ? 1 : 0);
        // a label above the top point grows upward, one below the bottom point downward, the rest centre on the spoke
        const ly = Math.abs(lx - C) < 6 ? (ly0 < C ? ly0 - 6 - (rows - 1) * 15 : ly0 + 10) : ly0 - ((rows - 1) * 15) / 2;
        return (
          <g key={a.area} data-axis-v={v === null ? '' : v.toFixed(3)}>
            {at !== null && <circle className={`pt ${hollow ? 'hollow' : ''}`} cx={pt(k, at)[0]} cy={pt(k, at)[1]} r={mini ? (hollow ? 3 : 2.6) : hollow ? 4.5 : 3.8} />}
            {full && (
              <text x={lx} y={ly} textAnchor={anchor} dominantBaseline="middle" className={`notranslate ${a.level === null ? 'off' : ''} ${selected === a.area ? 'sel' : ''}`} onClick={onPick ? () => onPick(a.area) : undefined} style={onPick ? { cursor: 'pointer' } : undefined} {...NO_TRANSLATE} data-axis={`${a.course}:${a.area}`}>
                {lines.map((w, i) => (
                  <tspan key={i} x={lx} dy={i ? 15 : 0}>
                    {w}
                  </tspan>
                ))}
                {a.level !== null && (
                  <tspan x={lx} dy={15} className="lvl" data-level={a.level}>
                    {lw('level', lang, { n: a.level })}
                  </tspan>
                )}
              </text>
            )}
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
export function MyStyles({ course, styles, items, lang }: { course: CourseId; styles: StyleId[]; items: Progress['drillItems']; lang: Lang }) {
  const he = lang === 'he';
  const rows = styles.map((st) => {
    const lv = styleLevels(course, st);
    const done = lv.filter((l) => techStars(l, items ?? {}, DEFAULT_DRILL_SETTINGS.keyOrder) >= TECH_DONE_STARS).length;
    // levels begun count too (never "0 of 11 closed" after practice in the style)
    const begun = done ? 0 : lv.filter((l) => levelDrills(l, DEFAULT_DRILL_SETTINGS.keyOrder).some((d) => wasPlayed(items?.[d.itemId]))).length;
    return { st, total: lv.length, done, begun };
  });
  return (
    <>
      <GroupLabel>{he ? 'הסגנונות שלי' : 'My styles'}</GroupLabel>
      <Card className="my-styles" data-my-styles={course}>
        <ul className="ms-list">
          {rows.map((r, i) => (
            <li key={r.st} data-my-style={r.st}>
              <span className="ms-hd">
                <b>{STYLE_TEXT[r.st][lang]}</b>
                {i === 0 && <span className="k-pill">{he ? 'ראשי' : 'Main'}</span>}
              </span>
              <small>
                {!r.total ? (
                  <LevelText k="noStages" lang={lang} />
                ) : r.done ? (
                  <LevelText k="stagesClosed" lang={lang} vars={{ n: r.done }} />
                ) : r.begun ? (
                  <LevelText k="stagesInProgress" lang={lang} vars={{ a: r.begun, b: r.total }} />
                ) : (
                  <LevelText k="stagesCount" lang={lang} vars={{ n: r.total }} />
                )}
              </small>
              {r.total > 0 && (r.done > 0 || r.begun > 0) && <Bar value={Math.min(BAR_DRAW_MAX, (r.done + r.begun * 0.4) / r.total)} label={STYLE_TEXT[r.st][lang]} />}
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
