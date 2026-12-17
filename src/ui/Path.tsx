// The learning path screen (spec AF): sections, themed units on the winding road, ✓ / ★ / quick-check states,
// a sticky unit header, the glide to the current step, steps that rise in as they scroll into view, and a
// "back to my step" button (§10.1). Reduced motion: no glide, no stagger, no bounce.

import { drillStartOf, legacyStarts, voicePlacedAll } from '../storage/drillStarts';
import { PaperGlyph, type GlyphKind } from './Glyph';
import { FILM, UNIT_THEMES, unitThemeOf } from '../content/openers';
import { ladderFamiliesFor, ladderHiddenFor, withLadderFacts } from '../engine/ladderFacts';
import { drillSettingsOf } from './drillSettings';
import { Iso } from './Iso';
import { courseInput } from '../engine/courses';
import { coursePacks, jazzFocusOn, jazzStartLevel } from '../engine/jazzFold';
import { focusOf } from '../engine/styleFocus';
import { useCourse } from './courseContext';
import { ExamPrepSwitch } from './CourseSwitcher';
import { Icon } from './icons';
import { studioText } from '../i18n/studioText';
import { useEffect, useMemo, useRef, useState } from 'react';
import { shortName } from '../engine/pathNames';
import type { Strings } from '../i18n/strings';
import type { Progress, Settings } from '../storage/progress';
import { namingFor, ratingsOf, dueReviews } from '../storage/progress';
import { dayNumber, daysOf, daysRows, tickKey } from '../storage/testRows';
import { localDayOf } from '../storage/coachRun';
import { buildPath, defaultPacks, nextIds, quickCheckLesson, quickCheckSeed, THEMES, withEarPlaced, type Goal, type PathInput, type PathStep, type PathUnit, type PathView, type UnitStep } from '../engine/path';
import { difficultyTier, levelSections, type LadderSection } from '../engine/pathLadder';
import { levelHint } from '../engine/levelLabel';
import type { CourseId } from '../engine/courses';
import { useCourseView } from './courseProgress';
import { AxisName } from './AxisName';
import { LevelText } from './LevelText';
import '../progress-levels.css';
import type { Intake } from '../engine/intake';
import { LESSON_META } from '../game/content';
const withNoteText = (s: string, n: string) => s.replace(/{[nk]}/g, n);
import { TOPIC_GEN } from '../engine/topicKit';
import { displayNote, pc } from '../engine/pitch';
import { NodeIcon, starsFor, TOTALS } from './Home';
import { StatusLadder } from './ItemHead';
import { ladderWord } from '../engine/statusLadder';
import { UNLOCK_ALL } from './services';
import { LESSON_ORDER, type LessonId } from '../engine/lesson';
import { DOMAIN_HUE, useRoad } from './Arcade';
import { useAmbient, usePathNodeEvents } from './paper/motion';

type Lang = 'he' | 'en';
const TX = {
  en: {
    title: 'Your path',
    unit: 'Unit {n}',
    stepsOf: '{n} of {t} steps',
    check: 'Checkpoint',
    review: 'Review',
    start: 'Start',
    known: '✓ {n} steps you already know',
    showKnown: 'Show them',
    hideKnown: 'Hide them',
    testOut: 'Test out of this unit',
    backToStep: 'Back to my step',
    locked: 'Coming up',
    practice: 'Practice anyway',
    keep: 'Keep it on my path',
    quick: 'Quick check',
    refresh: 'Needs a refresh',
    probe: 'A short probe',
    bonus: 'Bonus',
    close: 'Close',
    findLevel: 'Find my level',
    updated: 'Your path was updated',
    updatedChecked: 'Your path was updated: {n} more steps ✓.',
    ok: 'OK',
    myPath: 'My path',
    stars: 'stars',
    pastUnits: '{n} units done',
    histMany: 'Units 1–{n}',
    histOne: 'Unit 1',
    histSub: '✓ {n} steps you already know',
    histUnit: 'Unit {n}',
    sealedOf: 'sealed {m}/{n}',
    sealed: 'Unit sealed',
    sealRefresh: 'Sealed · needs a refresh',
    done: 'done',
    missingTitle: 'What’s missing',
    practiceNow: 'Practice',
    checked: 'Checked in keys at the checkpoint',
    keysAt: 'Keys at ♩{b}',
    opened: 'Opened',
  },
  he: {
    title: 'המסלול שלך',
    unit: 'יחידה {n}',
    stepsOf: '{n} מתוך {t} צעדים',
    check: 'נקודת ביקורת',
    review: 'חזרה',
    start: 'להתחיל',
    known: '✓ {n} צעדים שאתם כבר יודעים',
    showKnown: 'להציג',
    hideKnown: 'להסתיר',
    testOut: 'מבחן מעבר ליחידה',
    backToStep: 'חזרה לצעד שלי',
    locked: 'בקרוב',
    practice: 'לתרגל בכל זאת',
    keep: 'להשאיר במסלול',
    quick: 'בדיקה קצרה',
    refresh: 'צריך רענון',
    probe: 'בדיקה קצרה ראשונה',
    bonus: 'בונוס',
    close: 'סגירה',
    findLevel: 'למצוא את הרמה שלי',
    updated: 'המסלול שלכם עודכן',
    updatedChecked: 'המסלול שלכם עודכן: עוד {n} צעדים ✓.',
    ok: 'הבנתי',
    myPath: 'המסלול שלי',
    stars: 'כוכבים',
    pastUnits: '{n} יחידות הושלמו',
    histMany: 'יחידות 1–{n}',
    histOne: 'יחידה 1',
    histSub: '✓ {n} צעדים שאתם כבר יודעים',
    histUnit: 'יחידה {n}',
    sealedOf: 'נחתמו {m}/{n}',
    sealed: 'היחידה נחתמה',
    sealRefresh: 'נחתמה · צריך רענון',
    done: 'הושלם',
    missingTitle: 'מה חסר',
    practiceNow: 'לתרגל',
    checked: 'נבדק בסולמות בנקודת הביקורת',
    keysAt: 'סולמות ב־\u2066♩{b}\u2069',
    opened: 'נפתח',
  },
};
const fill = (s: string, v: Record<string, string | number>) => Object.entries(v).reduce((a, [k, x]) => a.replaceAll(`{${k}}`, String(x)), s);

/** Hand-made lessons finished anywhere (Home, a class, a link) are done path steps too. */
function withLessonFacts(f: NonNullable<Settings['pathFacts']>, p: Progress): NonNullable<Settings['pathFacts']> {
  const steps = { ...(f.steps ?? {}) };
  for (const [id, l] of Object.entries(p.lessons)) {
    if (!l.completions || id === 'placement' || id === 'topic') continue;
    const key = `lesson:${id}`;
    const stars = starsFor(l.best, TOTALS[id as keyof typeof TOTALS] ?? Math.max(1, l.best));
    if ((steps[key]?.stars ?? 0) < stars) steps[key] = { stars, at: l.lastAt, times: Math.max(steps[key]?.times ?? 0, l.completions), firstAt: steps[key]?.firstAt ?? l.lastAt };
  }
  return { ...f, steps };
}

/** Units are marked like rehearsal letters in a score: A, B, C … Z, AA, AB … (0.61, SPEC-REDESIGN). */
export const rehearsal = (n: number) => {
  let x = Math.max(1, n);
  let out = '';
  while (x > 0) {
    x -= 1;
    out = String.fromCharCode(65 + (x % 26)) + out;
    x = Math.floor(x / 26);
  }
  return out;
};

/** The path input from settings and progress (spec AF §3). */
export function pathInputFrom(s: Settings, p: Progress, now = new Date()): PathInput {
  const intake = s.intake as Intake | null | undefined;
  const plays = [...(intake?.plays ?? []), ...(s.midiInput ? ['keys'] : []), ...(s.instrument && !['voice', 'C', 'Bb', 'Eb', 'F'].includes(s.instrument) ? [s.instrument] : [])];
  const track = s.track ?? 'hobby';
  const goal: Goal = s.goal ?? 'general';
  const base: PathInput = {
    track,
    goal,
    // Owner 2026-12-03: topics cannot be left out or hidden (only modes and hardware); old saved choices are ignored.
    hidden: [],
    noSing: !!s.noSing,
    noMic: !!s.noMic,
    noDrills: s.drills?.inPath === false,
    priorities: intake?.priorities ?? null,
    lessRoom: s.pathLessRoom ?? [],
    packs: s.pathPacks ?? defaultPacks(track, plays, goal),
    plays,
    minutes: intake?.minutes ?? 10,
    ratings: ratingsOf(p),
    events: p.ratingEvents ?? [],
    // PIANO_JAZZ P2: repertoire results are done repertoire steps (measured on the item's own practice).
    // SPEC-PLACEMENT §9.5: the Ear placement's topic steps are Placed (from the placement rows, never a ✓)
    facts: withEarPlaced(withRepFacts(withLessonFacts(s.pathFacts ?? {}, p), p.lessons), p.earPlaced),
    // SPEC-LEVEL-TEST §6.2: own answers end a Placed state; a passed `pquick` check ticks it
    ...(p.ownAnswered ? { ownAnswered: p.ownAnswered } : {}),
    ...(p.quickPassed ? { quickPassed: p.quickPassed } : {}),
    keep: s.pathKeep ?? [],
    reviewDue: new Set(dueReviews(p.review, now).map((r) => r.key)).size,
    now,
  };
  // 0.61: the path is the active course's (SPEC-COURSES).
  const course = s.activeCourse ?? 'ear';
  // 0.67: the Ear course in exam-prep mode weighs the path by what the exams test (the old Exams course).
  // Curriculum flow (shared credit): a bridge step passed in another course (Ear's cadence lesson on the Jazz path)
  // counts as passed here too.
  const otherDone = Object.entries(s.pathFactsBy ?? {})
    .filter(([c]) => c !== course)
    .flatMap(([, f]) => Object.entries(f?.steps ?? {}).filter(([, v]) => v.stars > 0).map(([id]) => id));
  // SPEC-STYLE-FOCUS §2: jazz is open in every course (no pack lock); the background / climbing only set where jazz
  // harmony starts (jazzStart). §4: the style focus interleaves the main style's units on the path.
  const jazzStart = jazzStartLevel(s, course);
  const focus = focusOf(s, course);
  // SPEC-LEVEL-TEST §6.3: every ✓ once shown, on any device (the ticked rows)
  const ticked = Object.keys(daysOf(p.axisRows, 'ticked'));
  const inp = { ...courseInput({ ...base, packs: coursePacks(s, course) }, course, !!s.examPrep, jazzFocusOn(s, course)), ...(otherDone.length ? { otherDone } : {}), ...(jazzStart ? { jazzStart } : {}), ...(ticked.length ? { everTicked: new Set(ticked) } : {}), styleFocus: focus };
  // 0.61 (owner): an instrument / voice course teaches its technique ladders as path steps, passed only by measured takes.
  const ds = drillSettingsOf(s);
  const families = s.drills?.inPath === false ? [] : ladderFamiliesFor(course, ds, s.bassTuning, drumMicOf(s.drumKit));
  if (!families.length) return inp;
  return {
    ...inp,
    ladderFamilies: families,
    ladderHidden: ladderHiddenFor(course, s.bassTuning, drumMicOf(s.drumKit), !!s.drills?.pianoMicOnly, ds, focus),
    facts: withLadderFacts(inp.facts, { families, items: p.drillItems ?? {}, order: ds.keyOrder, start: drillStartOf(p, s), placedLevels: new Set(Object.keys(daysOf(p.axisRows, 'placedlv'))), vocalPlaced: voicePlacedAll(p.axisRows, legacyStarts(s)), vocalPassed: p.vocal?.passed ?? [], at: now.toISOString() }),
  };
}

/** The path, memoised on its inputs (P19). */
export function usePathView(s: Settings, p: Progress): PathView {
  const day = new Date().toDateString();
  return useMemo(
    () => buildPath(pathInputFrom(s, p)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [s.activeCourse, s.examPrep, s.jazzFocus, s.jazzOpen, s.styleFocus, s.intake, s.track, s.goal, s.noSing, s.noMic, s.pathPacks, s.pathFacts, s.pathKeep, s.midiInput, s.instrument, s.drills, legacyStarts(s), s.bassTuning, s.drumKit, p.ratingEvents?.length, p.review.length, p.lessons, p.drillItems, p.vocal, p.axisRows, p.earPlaced, p.ownAnswered, p.quickPassed, day],
  );
}

/** SPEC-LEVEL-TEST §6.3: the tick keys a view shows as ✓ that the durable set does not hold yet (pure). */
export function newlyTicked(course: string, view: PathView, everTicked: ReadonlySet<string>): string[] {
  const out = new Set<string>();
  for (const u of [...view.history, ...view.units])
    for (const x of u.steps) if (x.state === 'done' || x.state === 'mastered' || x.state === 'tested') out.add(tickKey(course, x.step.id));
  return [...out].filter((k) => !everTicked.has(k));
}

/**
 * §6.3: a ✓ shown is written right after it is shown (never during render); keys in flight are skipped by later renders,
 * and a write that finds nothing new returns the progress unchanged.
 */
export function useTickWriter(course: string | undefined, view: PathView, p: Progress, write: (f: (q: Progress) => Progress) => Promise<Progress>, onProgress: (q: Progress) => void): void {
  const pending = useRef(new Set<string>());
  const rows = p.axisRows;
  useEffect(() => {
    if (!course) return;
    const keys = newlyTicked(course, view, new Set(Object.keys(daysOf(rows, 'ticked')))).filter((k) => !pending.current.has(k));
    if (!keys.length) return;
    keys.forEach((k) => pending.current.add(k));
    void write((q) => {
      const have = daysOf(q.axisRows, 'ticked');
      const add = keys.filter((k) => have[k] === undefined);
      if (!add.length) return q;
      const next = { ...(q.axisRows ?? {}) };
      for (const [id, r] of Object.entries(daysRows('ticked', add, dayNumber(localDayOf())))) {
        const cur = next[id];
        next[id] = cur && cur.kind === 'days' ? { kind: 'days', days: { ...r.days, ...cur.days } } : r;
      }
      return { ...q, axisRows: next };
    }).then((q) => {
      onProgress(q);
      keys.forEach((k) => pending.current.delete(k));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [course, view, rows]);
}

/** SPEC-PATH-ROLE §8: the context for opened vs mastered (the live keys, the merged facts). */
export function masteryCtxOf(s: Settings, p: Progress): MasteryCtx {
  return { items: p.drillItems ?? {}, order: drillSettingsOf(s).keyOrder, now: Date.now(), facts: pathInputFrom(s, p).facts };
}
/** The path view with the one star scale and the silver refresh on every step (memoised with the view). */
export function useMasteryView(view: PathView, s: Settings, p: Progress): { view: PathView; ctx: MasteryCtx } {
  const day = new Date().toDateString();
  return useMemo(
    () => {
      const ctx = masteryCtxOf(s, p);
      return { view: decorateMastery(view, ctx), ctx };
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [view, p.drillItems, s.pathFacts, p.lessons, day],
  );
}

export function stepTitle(step: PathStep, s: Settings, lang: Lang): string {
  const tx = TX[lang];
  if (step.kind === 'check') return tx.check;
  if (step.kind === 'review') return tx.review;
  if (step.kind === 'game' || step.ladder) return step.title[lang];
  if (step.lesson) {
    const bb = displayNote(pc('Bb'), namingFor(s.naming, lang), lang);
    return withNoteText(LESSON_META[step.lesson]?.title[lang] ?? step.lesson, bb);
  }
  const T = step.topic ? TOPIC_GEN[step.topic] : null;
  if (!T) return step.id;
  const lv = T.levels[(step.level ?? 1) - 1];
  return `${T.title[lang]} · ${lv ? lv[lang] : step.level}`;
}

/** QA / tests (?unlock=all): every hand-made lesson, numbered in the original path order (shown in What's next). */
export function AllLessons({ lang, naming, onLesson }: { lang: Lang; naming: Settings['naming']; onLesson: (id: LessonId) => void }) {
  if (!UNLOCK_ALL) return null;
  const name = (id: LessonId) => withNoteText(LESSON_META[id].title[lang], displayNote(pc('Bb'), namingFor(naming, lang), lang));
  return (
    <section className="all-lessons" aria-label="All lessons">
      <ol>
        {LESSON_ORDER.map((id, i) => (
          <li key={id}>
            <button className="chip" onClick={() => onLesson(id)} aria-label={`${i + 1}. ${name(id)}`}>
              {i + 1}. {name(id)}
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** The short road name under a node: "Intervals 3", "Rhythm 2" (the full title is on the sheet and the first slide). */
export function nodeTitle(step: PathStep, s: Settings, lang: Lang): string {
  const tx = TX[lang];
  if (step.kind === 'check') return tx.check;
  if (step.kind === 'review') return tx.review;
  if (step.kind === 'game') return step.title[lang];
  // A ladder level: "Scales 3" — the family's name and the level number.
  if (step.ladder) return `${step.title[lang].split(' · ')[0]} ${step.ladder.level}`;
  if (step.lesson) {
    const m = LESSON_META[step.lesson];
    const bb = displayNote(pc('Bb'), namingFor(s.naming, lang), lang);
    return withNoteText(m ? shortName(step.lesson, m.title, lang) : step.lesson, bb);
  }
  const T = step.topic ? TOPIC_GEN[step.topic] : null;
  if (!T || !step.topic) return step.id;
  // 2026-12-05 (owner saw "Both clefs 1" twice): a consolidation step (the same level again with fresh items,
  // path.practiceStep) says so on the road
  const name = `${shortName(step.topic, T.title, lang)} ${step.level ?? 1}`;
  return step.practiceOf ? `${name} · ${lang === 'he' ? 'תרגול' : 'practice'}` : name;
}

const ICON: Record<string, 'ear' | 'steps' | 'chord' | 'cadence' | 'mic' | 'map' | 'review' | 'puzzle' | 'drum'> = { pitch: 'ear', time: 'drum', memory: 'steps', voice: 'mic', reading: 'map', creative: 'puzzle', instrument: 'chord' };
const iconOf = (step: PathStep) => (step.kind === 'tech' ? 'chord' : step.kind === 'vocal' ? 'mic' : step.kind === 'game' ? 'puzzle' : step.kind === 'review' ? 'review' : step.lesson ? (LESSON_META[step.lesson]?.icon ?? 'ear') : ICON[step.domain] ?? 'ear');

import { PATH_CHECK_ART, PATH_CHECK_VIEWBOX, PATH_REPEAT_ART, PATH_REPEAT_VIEWBOX } from './paper/art-scenes';
import { PaperSvg } from './paper/Paper';
import { BONUS_STEP_GLYPH, FAMILY_GLYPH, GAME_STEP_GLYPH, LESSON_GLYPH, TOPIC_GLYPH } from './stepGlyphs';
import { drumMicOf } from '../engine/drumKit';
import { KitNotice } from './DrumViews';
import { withRepFacts } from '../engine/pathBonus';
import { decorateMastery, missingFor, unitMastery, type MasteryCtx } from '../engine/pathMastery';
import { KEY_LABEL } from '../engine/analysis/keyMastery';
import { stepsInWorkout } from './workoutLog';
import { StepLessonRow } from './TheoryHelp';
import { countNoun } from '../engine/plural';
import { closedSteps } from '../engine/needs';
import { BidiText } from './BidiText';
import { ClosedLegend, LockIcon, openStep } from './ClosedStep';

/** A step's own Paper symbol on the road (undefined: it shows a plain node icon). Also used by the unit opener. */
export function stepGlyphOf(step: PathStep): GlyphKind | null {
  return (step.ladder ? (FAMILY_GLYPH[step.ladder.family] ?? (step.kind === 'vocal' ? 'sing' : step.ladder.instrument === 'piano' ? 'keys' : step.ladder.instrument === 'drums' ? 'drums' : 'guitar')) : step.topic ? TOPIC_GLYPH[step.topic] : step.lesson ? LESSON_GLYPH[step.lesson] : step.kind === 'game' && step.game ? ((step.bonus ? BONUS_STEP_GLYPH[step.game] : undefined) ?? GAME_STEP_GLYPH[step.game]) : undefined) ?? null;
}

function StepIcon({ step }: { step: PathStep }) {
  const kind = stepGlyphOf(step);
  if (!kind) return <NodeIcon kind={iconOf(step)} />;
  return (
    <PaperGlyph kind={kind} width={30} height={27} className="step-glyph" />
  );
}

const reduced = () => typeof document !== 'undefined' && (document.documentElement.dataset.motion === 'reduced' || (typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches));

export function PathView2({
  t: _t,
  settings,
  progress,
  view: view0,
  onStep,
  onPracticeMissing,
  onTestOut,
  onPlacement,
  onSettings,
  onLesson,
  extras,
  onTechTest,
  top,
  onCourseIntro,
  onAboutUnit,
  onFullPractice,
  sheetFor,
}: {
  t: Strings;
  settings: Settings;
  progress: Progress;
  view: PathView;
  onStep: (x: UnitStep, unit: PathUnit, mode: 'step' | 'practice') => void;
  /** SPEC-PATH-ROLE §8: the what's-missing sheet's Practice — a technique step's missing keys (all keys for a refresh). */
  onPracticeMissing?: (x: UnitStep, unit: PathUnit, keys: number[]) => void;
  onTestOut: (unit: PathUnit) => void;
  onPlacement: () => void;
  onSettings: (p: Partial<Settings>) => void;
  /** Open a hand-made lesson directly (the unlocked QA list). */
  onLesson?: (id: LessonId) => void;
  /** Below the road: practice rooms and all topics (SPEC-TODAY §4). */
  extras?: React.ReactNode;
  /** An instrument course whose player never took the playing test (0.61): open it. */
  onTechTest?: () => void;
  /** SPEC-COURSE-START: under the header — the course-start hero, the level-test offer, the goal line. */
  top?: React.ReactNode;
  /** Replay the course opener (Opener.tsx). */
  onCourseIntro?: () => void;
  /** Replay a unit's opener ("About this unit"). */
  onAboutUnit?: (unit: PathUnit) => void;
  /** SPEC-PATH-TODAY-PRACTICE §3.1: the step's home in Practice ("keep practising now"); null when it has none. */
  onFullPractice?: (x: UnitStep) => (() => void) | null;
  /** §3.1: the step just played — the path opens on its closing sheet if it is opened now (read once). */
  sheetFor?: { current: string | null };
}) {
  const lang = settings.uiLang;
  const tx = TX[lang];
  const courseCtx = useCourse();
  // SPEC-PATH-ROLE §8: open / opened (a thin ring filling with the stars) / mastered (a full gold ring) / refresh (silver).
  const { view, ctx: mctx } = useMasteryView(view0, settings, progress);
  // SPEC-LEVEL-TEST §6.2: a placed topic step's action — "Quick check" when one can be built (fitted, seeded from the
  // step's own `pquick` count, no day: the tap opens the same lesson), else "Practise"
  const placedQuick = useMemo(() => {
    const out = new Map<string, boolean>();
    for (const u of view0.units) for (const x of u.steps) if (x.state === 'placed' && x.step.kind === 'topic') out.set(x.step.id, !!quickCheckLesson(x.step, quickCheckSeed(x.step.id, progress.pquickCount?.[x.step.id] ?? 0), settings.voiceRange));
    return out;
  }, [view0, progress.pquickCount, settings.voiceRange]);
  const [sheet, setSheet] = useState<{ x: UnitStep; unit: PathUnit } | null>(null);
  // SPEC-PATH-TODAY-PRACTICE §3.1: the step's closing screen (opened ✓) — the note and "Keep practising now"; waits for the
  // step's result to land in the view (a moment after the run ends), then shows once
  useEffect(() => {
    const id = sheetFor?.current;
    if (!id) return;
    for (const unit of view.units) {
      const x = unit.steps.find((y) => y.step.id === id);
      if (x && (x.state === 'done' || x.state === 'mastered')) {
        sheetFor.current = null;
        setSheet({ x, unit });
        return;
      }
    }
  }, [view, sheetFor]);
  // 2026-12-05: the sticky unit banner stops under the sticky header (it slid under it, its letter half hidden)
  const mainRef = useRef<HTMLElement | null>(null);
  const headRef = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const h = headRef.current, m = mainRef.current;
    if (!h || !m) return;
    const set = () => m.style.setProperty('--path-head-h', `${Math.round(h.getBoundingClientRect().height)}px`);
    set();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(set);
    ro.observe(h);
    return () => ro.disconnect();
  }, []);
  const [away, setAway] = useState<0 | 1 | -1>(0);
  const curRef = useRef<HTMLLIElement | null>(null);
  const roadRef = useRef<HTMLOListElement>(null);
  const curUnit = view.units.find((u) => u.status === 'current');
  // Like Duolingo (owner 2026-11-07): everything you passed stays on the road above you — scroll up to see it.
  const shownUnits = view.units;
  const roadKey = `${lang}|${shownUnits.map((u) => u.steps.map((x) => x.step.id + x.state).join(',')).join('|')}`;
  const road = useRoad(roadRef, roadKey);
  // Icon motion: the current step breathes while on screen (one of the two ambient motions); a step that unlocked or
  // was completed since the road was last shown plays its motion once.
  useAmbient(curRef, 'breathe', !!view.current, `${roadKey}|${view.current?.step.id ?? ''}`);
  usePathNodeEvents(roadRef, roadKey);

  // The change card (P17: the next five steps changed after a rebuild).
  const ids = nextIds(view);
  const seen = settings.pathSeen;
  const changed = !!seen && seen.length > 0 && ids.join() !== seen.filter((x) => !x.startsWith('#')).join();
  const checkedBefore = Number((seen ?? []).find((x) => x.startsWith('#checked:'))?.slice(9) ?? view.progress.checked);
  const ackChange = () => onSettings({ pathSeen: [...ids, `#checked:${view.progress.checked}`] });
  useEffect(() => {
    if (!seen) onSettings({ pathSeen: [...ids, `#checked:${view.progress.checked}`] });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Glide to the current step on arrival (§10.1).
  useEffect(() => {
    const el = curRef.current;
    if (!el) return;
    const id = requestAnimationFrame(() => el.scrollIntoView({ block: 'center', behavior: reduced() ? ('instant' as ScrollBehavior) : 'smooth' }));
    return () => cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view.current?.step.id]);

  // Back-to-my-step button + steps rising in.
  useEffect(() => {
    const el = curRef.current;
    let io1: IntersectionObserver | null = null;
    if (el && typeof IntersectionObserver !== 'undefined') {
      io1 = new IntersectionObserver(([e]) => setAway(e.isIntersecting ? 0 : e.boundingClientRect.top < 0 ? -1 : 1), { threshold: 0.2 });
      io1.observe(el);
    }
    const io2 =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (es) =>
              es.forEach((e) => {
                if (e.isIntersecting) {
                  e.target.classList.add('in');
                  io2?.unobserve(e.target);
                }
              }),
            { rootMargin: '0px 0px -8% 0px' },
          )
        : null;
    roadRef.current?.querySelectorAll('.node, .unit-banner').forEach((n, i) => {
      (n as HTMLElement).style.setProperty('--stagger', `${(i % 8) * 40}ms`);
      if (io2 && !reduced()) io2.observe(n);
      else n.classList.add('in');
    });
    return () => {
      io1?.disconnect();
      io2?.disconnect();
    };
  }, [roadKey]);

  // docs/mock-closed-step.html: a piano step waiting for its Harmony step (the one gate, needs.ts closedSteps)
  const closedMap = settings.activeCourse === 'keys' ? closedSteps(progress.drillItems ?? {}) : null;
  const closedOfStep = (x: UnitStep) => (closedMap && x.step.kind === 'tech' && x.step.ladder?.instrument === 'piano' && x.state !== 'done' && x.state !== 'mastered' ? (closedMap.get(x.step.ladder.ref) ?? null) : null);
  const node = (x: UnitStep, unit: PathUnit, slot: number) => {
    const st = x.state;
    const shut = closedOfStep(x);
    if (shut) {
      // same place on the staff: a pale dashed disc with a small lock badge, its name, one short "Needs:" line; a tap
      // opens the Harmony step's brief page
      const label0 = nodeTitle(x.step, settings, lang).replace(/ (\d+)$/, ' $1');
      return (
        <li key={x.step.id} className={`node cs-node kind-${x.step.kind}`} data-step={x.step.id} data-slot={slot} data-node-state="closed" data-closed-open={shut.open} style={{ ['--hue' as string]: DOMAIN_HUE[x.step.domain] }}>
          <button className="node-btn" onClick={() => openStep(shut.open)} aria-label={`${label0} · ${shut.line[lang === 'he' ? 'he' : 'en']}`}>
            <span className="node-disc cs-disc" aria-hidden="true">
              <StepIcon step={x.step} />
              <span className="cs-badge">
                <LockIcon size={13} />
              </span>
            </span>
            <span className="node-text">
              <b>
                <Iso text={label0} />
              </b>
              <small className="cs-need node-need">
                <BidiText text={shut.line[lang === 'he' ? 'he' : 'en']} />
              </small>
            </span>
          </button>
        </li>
      );
    }
    const hue = DOMAIN_HUE[x.step.domain];
    // the level number stays with its word on the road ("Finger / independence 1", never a lone "1" line)
    const label = nodeTitle(x.step, settings, lang).replace(/ (\d+)$/, ' $1');
    const isCur = st === 'current';
    const opened = st === 'done' || st === 'mastered' || st === 'tested';
    const ms = x.mstars ?? 0;
    // SPEC-PATH-ROLE §8: three node states — open (to do), opened (a thin ring filling with the stars), mastered (a full
    // gold ring); a mastered step gone stale is silver with "refresh". Checkpoints and reviews keep their bar signs.
    // PM §5.1 (0.179): the gold look is the status "closed" (pathStepStatus); the ring fills on the 0–3 star scale
    const look = !opened ? '' : x.fade ? 'faded' : x.status === 'closed' ? 'mastered' : 'opened';
    const fill = x.status === 'closed' ? 100 : Math.round((Math.min(3, ms) / 3) * 90);
    const click = () => {
      // An open step goes straight to its brief page (owner, 2026-11-07). An opened step shows what is missing (§8).
      if (isCur || st === 'quick' || st === 'open' || st === 'refresh' || st === 'placed') onStep(x, unit, 'step');
      else if (opened && x.step.kind !== 'check' && x.step.kind !== 'review') setSheet({ x, unit });
      else if (st !== 'locked') onStep(x, unit, 'practice');
    };
    const ring = opened && x.step.kind !== 'check' && x.step.kind !== 'review';
    return (
      <li key={x.step.id} ref={isCur ? curRef : undefined} className={`node ${st === 'mastered' ? 'done mastered' : st} ${look} kind-${x.step.kind} ${x.probe ? 'probe' : ''}`} data-step={x.step.id} data-slot={slot} data-node-state={opened ? look : st === 'locked' ? 'locked' : st === 'placed' ? 'placed' : 'open'} data-mstars={opened ? ms : undefined} data-path-status={opened ? x.status : undefined} style={{ ['--hue' as string]: hue }}>
        <button className="node-btn" disabled={st === 'locked'} onClick={click} aria-label={`${label}${opened ? ` ✓ ${x.ladder ? ladderWord(x.ladder, lang) : ''}` : ''}${st === 'placed' && x.why ? ` · ${x.why[lang === 'he' ? 'he' : 'en']}` : ''}${x.fade ? ` · ${tx.refresh}` : ''}`} title={st === 'placed' && x.why ? x.why[lang === 'he' ? 'he' : 'en'] : undefined}>
          {/* 0.63 (design board PhonePath): a note head on the staff — the unit test is a final double barline with a fermata,
              review is a repeat sign; the current one lemon with a ring. */}
          {x.step.kind === 'check' ? (
            <span className="node-bar" aria-hidden="true">
              <PaperSvg art={PATH_CHECK_ART} cut="badge" viewBox={PATH_CHECK_VIEWBOX} width={60} height={90} />
            </span>
          ) : x.step.kind === 'review' ? (
            <span className="node-bar repeat" aria-hidden="true">
              <PaperSvg art={PATH_REPEAT_ART} cut="badge" viewBox={PATH_REPEAT_VIEWBOX} width={40} height={90} />
            </span>
          ) : (
            <span className={`node-disc ${ring ? 'has-ring' : ''}`} aria-hidden="true" style={ring ? { ['--p' as string]: Math.max(4, Math.min(100, fill)) } : undefined}>
              {st === 'locked' ? (
                <span className="lock">
                  <Icon k="lock" />
                </span>
              ) : look === 'mastered' ? (
                <Icon k="check" size={26} className="node-check" />
              ) : (
                <StepIcon step={x.step} />
              )}
              {/* 2026-12-05: one status per node — a step with its status ladder ("Learning", "Closed") shows that word,
                  not a ✓ beside it as well (a ✓ next to "Learning" read as a contradiction) */}
              {opened && look !== 'mastered' && (x.fade || !(ring && x.ladder)) && (
                <span className={x.fade ? 'refresh-medal' : 'check-medal'}>
                  {x.fade ? (
                    <Icon k="repeat" />
                  ) : (
                    <Icon k="check" size={12} />
                  )}
                </span>
              )}
              {st === 'refresh' && <span className="refresh-medal"><Icon k="again" size={12} /></span>}
            </span>
          )}
          <span className="node-text">
            {/* SPEC-PATH-TODAY-PRACTICE §4.2: the one status ladder beside the ✓ (BUILD-PLAN D4) — no stars */}
            {ring && x.ladder && (
              <span className="node-ladder" data-node-ladder={x.ladder.top}>
                <StatusLadder ladder={x.ladder} lang={lang} compact />
              </span>
            )}
            <b>
              <Iso text={label} />
            </b>
            {isCur && <small className="node-go">{studioText(lang).goPill}</small>}
            {isCur && x.probe && <small className="node-tag">{tx.probe}</small>}
            {st === 'quick' && <small className="node-tag">{tx.quick}</small>}
            {st === 'placed' && placedQuick.has(x.step.id) && <small className="node-tag" data-placed-action={placedQuick.get(x.step.id) ? 'quick' : 'practise'}>{placedQuick.get(x.step.id) ? tx.quick : lang === 'he' ? 'תרגול' : 'Practise'}</small>}
            {x.step.bonus && st !== 'done' && st !== 'mastered' && <small className="node-tag" data-bonus="1">{tx.bonus}</small>}
            {(st === 'refresh' || x.fade) && <small className="node-tag">{tx.refresh}</small>}
            {opened && stepsInWorkout().has(x.step.id) && <small className="node-tag node-inwk" data-in-workout="1">{lang === 'he' ? 'באימון' : 'in workout'}</small>}
          </span>
        </button>
      </li>
    );
  };
  /** Every step of a unit, ✓ ones included, three to a staff (0.63, the design's systems). */
  const unitSteps = (u: PathUnit) => {
    const rows: UnitStep[][] = [];
    for (let r = 0; r < u.steps.length; r += 3) rows.push(u.steps.slice(r, r + 3));
    return rows.map((row, ri) => (
      <li key={`${u.id}-sys${ri}`} className={`sys ${u.status}`}>
        <svg className="sys-staff" viewBox="0 0 350 56" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 1H350M0 14.5H350M0 28H350M0 41.5H350M0 55H350" stroke="var(--staff-line)" strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
          <rect x="0" y="0" width="3" height="56" fill="var(--ink-c)" />
          {ri < rows.length - 1 && <rect x="347" y="0" width="3" height="56" fill="var(--ink-c)" />}
        </svg>
        <ol className="sys-notes">{row.map((x, j) => node(x, u, j))}</ol>
      </li>
    ));
  };

  // The unit's title follows what it holds (its lead lesson / most of its steps), as its opener does — not only the
  // rotating path theme (tester 2026-11-19: unit 1 read "Home & away" while it teaches high and low).
  const theme = (u: PathUnit): { name: Record<Lang, string> } | undefined => {
    const id = unitThemeOf(settings.activeCourse ?? 'ear', u.theme, u.steps.map((y) => y.step), THEMES);
    const own = id ? UNIT_THEMES[id]?.name : undefined;
    return own ? { name: own as Record<Lang, string> } : THEMES.find((th) => th.id === id) ?? THEMES.find((th) => th.id === u.theme);
  };
  // PM §5, §6.6: the Path as a level ladder — one section per level (a unit's level from its difficulty until SM 2a's
  // content tiers), a marker per counted area at its level (hollow at a placement), past sections "done" and folded, the
  // sections above the working range folded into one line. Ear runs the §3.6 interim (no level source yet): units only.
  const courseId = (settings.activeCourse ?? 'ear') as CourseId;
  const cview = useCourseView(courseId, progress);
  const lvTop = cview.areas[0]?.top ?? 8;
  const ladderOn = !cview.interim;
  const unitLv = (u: PathUnit) => difficultyTier(u.difficulty, lvTop);
  const ladder = useMemo(
    () =>
      ladderOn
        ? levelSections({
            top: lvTop,
            units: shownUnits.map((u) => ({ id: u.id, steps: [{ id: u.id, kind: 'topic' as const }] })),
            tierOf: (st) => difficultyTier(shownUnits.find((u) => u.id === st.id)?.difficulty ?? 0, lvTop),
            areas: cview.areas.filter((a) => a.counted).map((a) => ({ area: a.area, level: a.level, placed: a.placed, counted: true })),
          })
        : null,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ladderOn, lvTop, roadKey, cview],
  );
  const curLv = curUnit ? unitLv(curUnit) : 0;
  const [openPast, setOpenPast] = useState<number[]>([]);
  const sectionOfLv = (lv: number): LadderSection | undefined => ladder?.sections[lv];
  // never fold the section holding the current unit, nor anything below it
  const foldFrom = ladder?.foldAbove ? Math.max(ladder.foldAbove.from, curLv + 1) : null;
  const pastFolded = (lv: number) => !!ladder && sectionOfLv(lv)?.state === 'past' && lv !== curLv && !openPast.includes(lv);

  /** §6.6 a level section's header: "Level 3 · ≈ ABRSM 4 · 3 units left", the markers ("Here: <area>", hollow "Placed"),
   *  a past section "done" (folded; tap to open). Never "0 units left", never a percentage. */
  const sectionHead = (lv: number) => {
    const sec = sectionOfLv(lv);
    if (!sec) return null;
    const units = shownUnits.filter((u) => unitLv(u) === lv);
    const left = units.filter((u) => !unitMastery(u, mctx.facts).sealed).length;
    const hint = levelHint(courseId, lv, lang);
    const past = sec.state === 'past' && lv !== curLv;
    return (
      <li key={`lv-${lv}`} className={`lv-section ${sec.state}`} data-level-section={lv} data-level-state={sec.state}>
        <span>
          <b>{lv === 0 ? <LevelText k="first" lang={lang} /> : left === 0 ? <LevelText k="sectionSealed" lang={lang} vars={{ n: lv }} /> : <LevelText k={left === 1 ? 'sectionHeadOne' : 'sectionHead'} lang={lang} vars={{ n: lv, k: left }} />}</b>
          {hint && lv > 0 && (
            <small>
              {' · '}
              <bdi dir="ltr">{hint}</bdi>
            </small>
          )}
          {past && (
            <button type="button" className="link lv-past" onClick={() => setOpenPast((o) => (o.includes(lv) ? o.filter((x) => x !== lv) : [...o, lv]))} aria-expanded={!pastFolded(lv)}>
              {tx.done}
            </button>
          )}
        </span>
        {sec.markers.length > 0 && (
          <span className="lv-markers">
            {sec.markers.map((m) => (
              <i key={m.area} className={`lv-marker ${m.hollow ? 'hollow' : ''}`} data-marker={m.area} data-marker-hollow={m.hollow ? '1' : undefined}>
                {m.hollow ? (lang === 'he' ? 'שיבוץ: ' : 'Placed: ') : lang === 'he' ? 'כאן: ' : 'Here: '}
                <AxisName course={courseId} axis={m.area} />
              </i>
            ))}
          </span>
        )}
      </li>
    );
  };

  return (
    <main className="path-screen path2" ref={mainRef}>
      <header className="path-head" ref={headRef}>
        <div className="ph-row">
          <h1>{tx.title}</h1>
          {/* 2026-12-05: the bare "2/768" said nothing to a learner — it names what it counts */}
          <span className="count-chip" dir="auto" data-path-count={view.progress.done + view.progress.checked}>
            {fill(tx.stepsOf, { n: view.progress.done + view.progress.checked, t: view.progress.total })}
          </span>
        </div>
        {/* 0.145.12 (UI review): the course film and the exam-prep switch share one tidy row under the title. */}
        {(onCourseIntro || (settings.activeCourse ?? 'ear') === 'ear') && (
          <div className="ph-tools">
            {onCourseIntro && (
              <button type="button" className="path-intro" onClick={onCourseIntro} data-course-intro>
                <Icon k="play" size={14} />
                {FILM.watchIntro[lang]}
              </button>
            )}
            {/* 0.67 exam prep (Ear). (SPEC-STYLE-FOCUS: jazz focus is now the style chips in Settings.) */}
            {(settings.activeCourse ?? 'ear') === 'ear' && (
              <div className="exam-head-row">
                <ExamPrepSwitch on={courseCtx.examPrep} lang={lang} onChange={courseCtx.setExamPrep} />
              </div>
            )}
          </div>
        )}
      </header>

      {top}
      {/* 0.66 (owner): the drums course is built for an e-kit by MIDI — said at the top until one is set up. */}
      {(settings.activeCourse ?? 'ear') === 'drums' && <KitNotice kit={settings.drumKit} lang={lang} className="path-kit-notice" />}

      {onTechTest && (
        <div className="path-techtest" data-tech-test="1">
          <span>
            <b>{lang === 'he' ? 'כבר מנגנים?' : 'Already playing?'}</b>
            <small>
              <LevelText k="techTestHint" lang={lang} />
            </small>
          </span>
          <button className="btn primary small" onClick={onTechTest}>
            {lang === 'he' ? 'לבדיקה' : 'Take the test'}
          </button>
        </div>
      )}

      {changed && (
        <div className="path-changed" role="status">
          <span>{view.progress.checked > checkedBefore ? fill(tx.updatedChecked, { n: view.progress.checked - checkedBefore }) : tx.updated}</span>
          <button className="btn small" onClick={ackChange}>
            {tx.ok}
          </button>
        </div>
      )}


      {view.history.length > 0 && (
        <details className="path-history" data-path-history>
          <summary>
            <span className="hist-mark" aria-hidden="true">✓</span>
            <span className="hist-head">
              <b dir="auto">{view.history.length === 1 ? tx.histOne : fill(tx.histMany, { n: view.history.length })}</b>
              <small dir="auto">{fill(tx.histSub, { n: view.history.reduce((a, u) => a + u.steps.length, 0) })}</small>
            </span>
            <span className="hist-chev" aria-hidden="true"><Icon k="fwd" /></span>
          </summary>
          <ol className="hist-units">
            {view.history.map((u) => (
              <li key={u.id} className="hist-unit">
                <small dir="auto">
                  {fill(tx.histUnit, { n: u.no ?? u.n })}
                </small>
                <div className="hist-steps">
                  {u.steps.map((x) => (
                    <button key={x.step.id} className="hist-step" style={{ ['--hue' as string]: DOMAIN_HUE[x.step.domain] }} onClick={() => onStep(x, u, 'practice')}>
                      <StepIcon step={x.step} />
                      <span dir="auto">{nodeTitle(x.step, settings, lang)}</span>
                    </button>
                  ))}
                </div>
              </li>
            ))}
          </ol>
        </details>
      )}

      <div className="road-wrap">
        {road && (
          <svg className="road-svg" width={road.w} height={road.h} viewBox={`0 0 ${road.w} ${road.h}`} aria-hidden="true">
            <path className="road-bed" d={road.d} />
            {road.doneD && <path className="road-done" d={road.doneD} />}
          </svg>
        )}
        <ol className="road" ref={roadRef}>
          {shownUnits.map((u, ui) => {
            const lv = ladder ? unitLv(u) : -1;
            const head = ladder && (ui === 0 || unitLv(shownUnits[ui - 1]) !== lv) ? sectionHead(lv) : null;
            if (ladder && foldFrom !== null && lv >= foldFrom && lv !== curLv) return [];
            if (pastFolded(lv)) return head ? [head] : [];
            const th = theme(u);
            const hue = DOMAIN_HUE[u.areas[0] ?? 'pitch'];
            const um = unitMastery(u, mctx.facts);
            const wasSealed = !um.sealed && !!mctx.facts.sealed?.[u.id];
            return [
              ...(head ? [head] : []),
              <li key={u.id} className={`unit-banner sticky ${u.status}`} style={{ ['--hue' as string]: hue }}>
                <span className="unit-letter" aria-hidden="true">
                  {rehearsal(u.no ?? u.n)}
                </span>
                <span className="unit-copy">
                  <small dir="auto">
                    {fill(tx.unit, { n: u.no ?? u.n })}
                    {/* 2026-12-05: the unit's internal difficulty ("around 800") is not shown to a learner */}
                    {um.total > 0 && u.status !== 'projected' && (
                      <>
                        {' · '}
                        <span data-unit-mastered={um.mastered} data-unit-mtotal={um.total}>
                          {fill(tx.sealedOf, { m: um.mastered, n: um.total })}
                        </span>
                      </>
                    )}
                  </small>
                  <b>{th ? th.name[lang] : fill(tx.unit, { n: u.no ?? u.n })}</b>
                  {onAboutUnit && u.status !== 'projected' && (
                    <button type="button" className="unit-about" onClick={() => onAboutUnit(u)} data-unit-about={u.id}>
                      {FILM.aboutUnit[lang]}
                    </button>
                  )}
                  {/* 0.66 (owner): the unit shows its progress (steps done / steps) — the old row of area-colour dots read as
                      stars that were "lit" before starting. */}
                  {(() => {
                    // An optional bonus step counts only once it is done (it never holds a unit back).
                    const isDone = (x: UnitStep) => x.state === 'done' || x.state === 'mastered' || x.state === 'tested';
                    const counted = u.steps.filter((x) => !x.step.bonus || isDone(x));
                    const total = counted.length;
                    const done = counted.filter(isDone).length;
                    return (
                      <span className="unit-prog" data-unit-done={done} data-unit-total={total}>
                        <span className="up-bar" aria-hidden="true">
                          <i style={{ width: `${total ? Math.round((100 * done) / total) : 0}%` }} />
                        </span>
                        <span className="up-n" dir="ltr">
                          {done}/{total}
                        </span>
                        <span className="sr-only">{lang === 'he' ? `${done} מתוך ${countNoun(total, 'צעדים', 'he')}` : `${done} of ${countNoun(total, 'steps', 'en')}`}</span>
                      </span>
                    );
                  })()}
                </span>
                {u.status === 'projected' ? (
                  <button className="btn small ghost test-out" onClick={() => onTestOut(u)}>
                    {tx.testOut}
                  </button>
                ) : um.total > 0 ? (
                  // SPEC-PATH-ROLE §8: the unit's mastery ring (a separate completion axis — it may be full); a seal once
                  // every step is at 5★ and the checkpoint passed (silver while a step needs a refresh).
                  <span className={`unit-ring ${um.sealed ? 'sealed' : wasSealed ? 'sealed faded' : ''}`} data-unit-sealed={um.sealed ? '1' : wasSealed ? 'faded' : undefined} role="img" aria-label={um.sealed ? tx.sealed : wasSealed ? tx.sealRefresh : fill(tx.sealedOf, { m: um.mastered, n: um.total })}>
                    <svg viewBox="0 0 36 36" width="36" height="36" aria-hidden="true">
                      <circle className="ur-bed" cx="18" cy="18" r="15" pathLength={100} />
                      <circle className="ur-fill" cx="18" cy="18" r="15" pathLength={100} strokeDasharray={`${Math.round((100 * um.mastered) / um.total)} 100`} transform="rotate(-90 18 18)" />
                      {(um.sealed || wasSealed) && <path d="M11 18.5l4.5 4.5 9.5-10" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />}
                    </svg>
                  </span>
                ) : null}
              </li>,
              ...unitSteps(u),
            ];
          })}
        </ol>
      </div>

      {closedMap && shownUnits.some((u) => u.steps.some((x) => closedOfStep(x))) && <ClosedLegend lang={lang === 'he' ? 'he' : 'en'} />}

      {ladder && foldFrom !== null && foldFrom <= lvTop && (
        <p className="lv-fold" data-level-fold={`${foldFrom}-${lvTop}`}>
          <Icon k="lock" /> <LevelText k="foldAbove" lang={lang} vars={{ a: foldFrom, b: lvTop }} />
        </p>
      )}

      {extras}

      {onLesson && <AllLessons lang={lang} naming={settings.naming} onLesson={onLesson} />}
      <p className="path-foot">
        <button className="btn ghost small" onClick={onPlacement}>
          {tx.findLevel}
        </button>
        <a className="btn ghost small" href="#/settings">
          {tx.myPath}
        </a>
      </p>

      {away !== 0 && view.current && (
        <button className={`back-to-step ${away < 0 ? 'up' : 'down'}`} style={{ ['--hue' as string]: DOMAIN_HUE[view.current.step.domain] }} onClick={() => curRef.current?.scrollIntoView({ block: 'center', behavior: reduced() ? ('instant' as ScrollBehavior) : 'smooth' })} aria-label={tx.backToStep}>
          {away < 0 ? '↑' : '↓'}
        </button>
      )}

      {sheet && (
        <MissingSheet
          x={view.units.concat(view.history).flatMap((u) => u.steps).find((y) => y.step.id === sheet.x.step.id) ?? sheet.x}
          unit={sheet.unit}
          ctx={mctx}
          lang={lang}
          title={stepTitle(sheet.x.step, settings, lang)}
          onClose={() => setSheet(null)}
          onFull={(() => {
            const f = onFullPractice?.(sheet.x);
            return f ? () => (setSheet(null), f()) : undefined;
          })()}
          onPractice={(x, keys) => {
            setSheet(null);
            if (x.step.kind === 'tech' && keys.length && onPracticeMissing) onPracticeMissing(x, sheet.unit, keys);
            else onStep(x, sheet.unit, 'practice');
          }}
        />
      )}    </main>
  );
}

/**
 * SPEC-PATH-ROLE §8: what an opened step is missing, in words — the stars, the keys at the target tempo (technique),
 * and one Practice button that starts exactly that. Fits a 320×720 phone (a bottom sheet, no sideways scroll).
 */
function MissingSheet({ x, unit, ctx, lang, title, onClose, onPractice, onFull }: { x: UnitStep; unit: PathUnit; ctx: MasteryCtx; lang: Lang; title: string; onClose: () => void; onPractice: (x: UnitStep, keys: number[]) => void; onFull?: () => void }) {
  const tx = TX[lang];
  const m = missingFor(x, ctx);
  const ms = x.mstars ?? 0;
  const levelKeys = [...(m.keysDone ?? []), ...(m.keys ?? [])];
  const checked = !!ctx.facts.keysChecked?.[x.step.id];
  const practiceKeys = m.kind === 'refresh' ? levelKeys : m.keys ?? [];
  void unit;
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet step-sheet missing-sheet" role="dialog" aria-modal="true" aria-labelledby="missing-title" data-missing-sheet={x.step.id} data-missing-kind={m.kind} onClick={(e) => e.stopPropagation()}>
        <div className="ms-head">
          <h2 id="missing-title" dir="auto">
            <Iso text={title} />
          </h2>
          <button className="icon-btn" onClick={onClose} aria-label={tx.close}>
            <Icon k="close" />
          </button>
        </div>
        <div className="ms-ladder" data-missing-ladder={x.ladder?.top ?? 'new'}>
          {x.ladder && <StatusLadder ladder={x.ladder} lang={lang} />}
          <small>{ms >= 5 && !x.fade ? (lang === 'he' ? 'נסגר' : 'Closed') : x.fade ? tx.refresh : tx.opened}</small>
        </div>
        <p className="ms-text" dir="auto" data-missing-text>
          <b>{m.text[lang]}</b>
        </p>
        {levelKeys.length > 1 && (
          <div className="ms-keys" dir="ltr" aria-label={fill(tx.keysAt, { b: m.bpm ?? '' })}>
            {levelKeys
              .slice()
              .sort((a, b) => a - b)
              .map((k) => (
                <span key={k} className={`ms-key ${(m.keysDone ?? []).includes(k) ? 'on' : ''}`} data-key={k} data-key-done={(m.keysDone ?? []).includes(k) ? '1' : '0'}>
                  {KEY_LABEL[k]}
                </span>
              ))}
          </div>
        )}
        {checked && <p className="ms-checked" dir="auto">{tx.checked}</p>}
        {onFull && (
          <p className="ms-open-note" dir="auto" data-step-open-note="1">
            {lang === 'he' ? 'הצעד פתוח. מכאן הוא נכנס לאימון היומי, דרך כל 12 הסולמות, עד שהוא סגור.' : 'The step is open. From here it goes into the daily workout, through all 12 keys up to closed.'}
          </p>
        )}
        {/* AUDIT-THEORY-HELP §5.2: the step's lesson, replayable at any time (never counted as practice). */}
        <StepLessonRow step={x.step} lang={lang} />
        <div className="sheet-actions">
          <button className="btn primary" data-missing-practice="1" onClick={() => onPractice(x, practiceKeys)}>
            {tx.practiceNow}
          </button>
          {onFull && (
            <button className="btn ghost" data-step-full="1" onClick={onFull}>
              {lang === 'he' ? 'להמשיך לתרגל עכשיו' : 'Keep practising now'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}