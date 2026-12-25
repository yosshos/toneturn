// The level test's summary (docs/SPEC-LEVEL-TEST.md v2.12 §4.6; SPEC-PLACEMENT §9.1): one phone screen — the header,
// one line per tested area on the Level scale ("Placed: Level N", "· kept", "Not placed yet"), at most one confirm row
// (the area with the most lowered families; the rest behind "More (k)"), the family starts folded behind "Details" as
// "Stage n", and Done. Never a level reached: the shown level, rank and ✓ come only from practice.

import { countNoun } from '../engine/plural';
import { useState, type ReactNode } from 'react';
import type { CourseId } from '../engine/courses';
import { keptBeforeLabel, LEVEL_WORDS, placedLabel, stageLabel } from '../engine/levelLabel';
import type { AreaLine } from '../engine/testPlacement';
import { AxisName, SubName, subNameText } from './AxisName';
import { BidiText } from './BidiText';
import { STRINGS } from '../i18n/strings';
import { Button } from './kit';
import { testShortLine } from '../engine/levelTest/estimateText';
import { isTested, TEST_SITTING_MIN, testEstimate, testEstimateOfSec, TAKES_PER_UNIT, TAKE_SEC, type TestState as LtState } from '../engine/levelTest/run';
import type { TestUnit as LtUnit } from '../engine/levelTest/types';

type Lang = 'he' | 'en';
export const LT_SUMMARY_TX = {
  en: {
    head: 'Your starting levels are set',
    kept: 'kept',
    keptWhy: 'This test measured too little to change it.',
    notPlacedWhy: 'Opens when a test places you.',
    keep1: '{area}: keep your starting point? This test placed it lower.',
    keepK: '{area}: keep your starting points? This test placed {k} lower.',
    keep: 'Keep',
    useTest: "Use the test's",
    more: 'More ({k})',
    details: 'Details',
    inferred: 'inferred',
    none: 'Every area starts at its first level.',
    done: 'Done',
    close: 'Close',
  },
  he: {
    head: 'רמות ההתחלה שלכם נקבעו',
    kept: 'נשמר',
    keptWhy: 'המבחן מדד מעט מדי כדי לשנות.',
    notPlacedWhy: 'ייפתח כשמבחן ישבץ אתכם.',
    keep1: '{area}: להשאיר את נקודת ההתחלה? המבחן הזה שיבץ אותה נמוך יותר.',
    keepK: '{area}: להשאיר את נקודות ההתחלה? המבחן הזה שיבץ {k} נמוך יותר.',
    keep: 'להשאיר',
    useTest: 'לפי המבחן',
    more: 'עוד ({k})',
    details: 'פרטים',
    inferred: 'הוסק',
    none: 'כל תחום מתחיל בשלב הראשון.',
    done: 'סיום',
    close: 'סגירה',
  },
} as const;

export interface FamilyStartRow {
  id: string;
  title: string;
  stage: number;
  inferred?: boolean;
}

function ConfirmRow({ lang, course, row, lower, onLower }: { lang: Lang; course: CourseId; row: { area: string; families: string[] }; lower: boolean; onLower: (on: boolean) => void }) {
  const tx = LT_SUMMARY_TX[lang];
  const k = row.families.length;
  const text = (k === 1 ? tx.keep1 : tx.keepK).replace('{k}', String(k));
  const [pre, post] = text.split('{area}');
  return (
    <div className="lt-confirm" data-lt-confirm={row.area}>
      <p className="lt-confirm-q">
        {pre}
        <AxisName course={course} axis={row.area} />
        {post}
      </p>
      <div className="lt-confirm-btns" role="radiogroup">
        <button className={`btn small ${lower ? 'ghost' : 'primary'}`} role="radio" aria-checked={!lower} onClick={() => onLower(false)} data-lt-keep="1">
          {tx.keep}
        </button>
        <button className={`btn small ${lower ? 'primary' : 'ghost'}`} role="radio" aria-checked={lower} onClick={() => onLower(true)} data-lt-use-test="1">
          {tx.useTest}
        </button>
      </div>
    </div>
  );
}

export function LevelTestSummary({
  lang,
  course,
  lines,
  keep,
  confirm,
  families,
  lowerAreas,
  onLower,
  onDone,
  doneLabel,
}: {
  lang: Lang;
  course: CourseId;
  lines: AreaLine[];
  /** The areas Progress goes on showing higher than this test placed them, with that level (levelTestWrite.ts keptLevels). */
  keep?: Readonly<Record<string, number>>;
  confirm: { area: string; families: string[] }[];
  families: FamilyStartRow[];
  lowerAreas: ReadonlySet<string>;
  onLower: (area: string, on: boolean) => void;
  onDone: () => void;
  doneLabel?: string;
}) {
  const tx = LT_SUMMARY_TX[lang];
  const [sheet, setSheet] = useState<'more' | 'details' | null>(null);
  const kept = lines.filter((l) => l.kind === 'kept');
  const notPlaced = lines.filter((l) => l.kind === 'notPlaced');
  return (
    <div className="drill-opts card lt-done" data-level-test-done="1">
      <h2>{tx.head}</h2>
      {lines.length ? (
        <ul className="lt-summary lt-areas">
          {lines.map((l) => (
            <li key={l.area} data-lt-area={l.area} data-lt-line={l.kind}>
              <AxisName course={course} axis={l.area} /> ·{' '}
              {l.kind === 'notPlaced' || l.t === null ? LEVEL_WORDS.notPlaced[lang] : placedLabel(l.t, lang)}
              {l.kind === 'kept' && <span className="field-hint"> · {tx.kept}</span>}
              {(keep?.[l.area] ?? 0) > (l.t ?? 0) && <span className="field-hint" data-lt-kept={keep![l.area]}> · {keptBeforeLabel(keep![l.area], lang)}</span>}
            </li>
          ))}
        </ul>
      ) : (
        <p className="field-hint">{tx.none}</p>
      )}
      {confirm[0] && <ConfirmRow lang={lang} course={course} row={confirm[0]} lower={lowerAreas.has(confirm[0].area)} onLower={(on) => onLower(confirm[0].area, on)} />}
      <div className="lt-done-links">
        {confirm.length > 1 && (
          <button className="link" onClick={() => setSheet('more')} data-lt-more={confirm.length - 1}>
            {tx.more.replace('{k}', String(confirm.length - 1))}
          </button>
        )}
        {(families.length > 0 || kept.length > 0 || notPlaced.length > 0) && (
          <button className="link" onClick={() => setSheet('details')} data-lt-details="1">
            {tx.details}
          </button>
        )}
      </div>
      <button className="btn primary" onClick={onDone} data-test-finish="1">
        {doneLabel ?? tx.done}
      </button>
      {sheet && (
        <div className="sheet-backdrop" onClick={() => setSheet(null)}>
          <div className="sheet lt-sheet" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()} data-lt-sheet={sheet}>
            {sheet === 'more'
              ? confirm.slice(1).map((row) => <ConfirmRow key={row.area} lang={lang} course={course} row={row} lower={lowerAreas.has(row.area)} onLower={(on) => onLower(row.area, on)} />)
              : (
                <>
                  {kept.map((l) => (
                    <p key={`k-${l.area}`} className="field-hint">
                      <AxisName course={course} axis={l.area} /> · {tx.keptWhy}
                    </p>
                  ))}
                  {notPlaced.map((l) => (
                    <p key={`n-${l.area}`} className="field-hint">
                      <AxisName course={course} axis={l.area} /> · {tx.notPlacedWhy}
                    </p>
                  ))}
                  <ul className="lt-summary">
                    {families.map((f) => (
                      <li key={f.id} {...(f.inferred ? { 'data-inferred': '1' } : {})}>
                        {f.title} · {stageLabel(f.stage, lang)}
                        {f.inferred && <span className="field-hint"> · {tx.inferred}</span>}
                      </li>
                    ))}
                  </ul>
                </>
              )}
            <button className="btn ghost" onClick={() => setSheet(null)}>
              {tx.close}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/** SPEC-LEVEL-TEST §5.3 / SPEC-PLACEMENT §9.4: the re-test card's copy (the course's own verb). */
export const RETEST_TX = {
  en: {
    play: 'Your playing in {area} has moved past where the test placed you. A new test takes about 8 minutes.',
    sing: 'Your singing in {area} has moved past where the test placed you. A new test takes about 15 minutes.',
    answer: 'Your answers in {area} have moved past where the check placed you. A new check takes about 3 minutes.',
    down: '{area} seems harder than where the test placed you. A new test can place you better.',
    downEar: '{area} seems harder than where the check placed you. A new check can place you better.',
    more: ' And {k} more.',
    test: 'Test now',
    check: 'Check now',
    later: 'Not now',
  },
  he: {
    play: 'הנגינה שלכם ב־{area} התקדמה מעבר למקום שהמבחן שיבץ אתכם. מבחן חדש לוקח כ־8 דקות.',
    sing: 'השירה שלכם ב־{area} התקדמה מעבר למקום שהמבחן שיבץ אתכם. מבחן חדש לוקח כ־15 דקות.',
    answer: 'התשובות שלכם ב־{area} התקדמו מעבר למקום שהבדיקה שיבצה אתכם. בדיקה חדשה לוקחת כ־3 דקות.',
    down: '{area} נראה קשה יותר מהמקום שהמבחן שיבץ. מבחן חדש ישבץ אתכם טוב יותר.',
    downEar: '{area} נראה קשה יותר מהמקום שהבדיקה שיבצה. בדיקה חדשה תשבץ אתכם טוב יותר.',
    more: ' ועוד {k}.',
    test: 'לבחון עכשיו',
    check: 'לבדוק עכשיו',
    later: 'לא עכשיו',
  },
} as const;

/** The ear course's test is a "check" in the offer cards' words. */
const isEar = (course: CourseId): boolean => course === 'ear';
/** The re-test card: the area with the largest gap named, "and {k} more"; both buttons answer it (30 days). */
export function RetestCard({ lang, course, areas, down, onTest, onLater }: { lang: Lang; course: CourseId; areas: string[]; down: boolean; onTest: () => void; onLater: () => void }) {
  const tx = RETEST_TX[lang];
  if (!areas.length) return null;
  const ear = isEar(course);
  const text = down ? (ear ? tx.downEar : tx.down) : ear ? tx.answer : course === 'voice' ? tx.sing : tx.play;
  const [pre, post] = text.split('{area}');
  return (
    <div className="cs-card cs-offer" data-retest-offer={areas[0]}>
      <span>
        <small>
          {pre}
          <AxisName course={course} axis={areas[0]} />
          {post}
          {areas.length > 1 ? tx.more.replace('{k}', String(areas.length - 1)) : ''}
        </small>
      </span>
      <div className="row">
        <button className="btn primary small" onClick={onTest} data-retest-now="1">
          {ear ? tx.check : tx.test}
        </button>
        <button className="btn ghost small" onClick={onLater} data-retest-later="1">
          {tx.later}
        </button>
      </div>
    </div>
  );
}

/** Owner 2026-12-22: after a long break the level test is offered again (the re-test card's own look and buttons). */
export const RETURN_TX = {
  en: { text: 'After a break, a new level test shows where to pick up. It is up to you: everything you reached stays.', ear: 'After a break, a new check shows where to pick up. It is up to you: everything you reached stays.' },
  he: { text: 'אחרי הפסקה, מבחן רמה חדש מראה מאיפה להמשיך. זו בחירה שלכם: כל מה שהגעתם אליו נשמר.', ear: 'אחרי הפסקה, בדיקה חדשה מראה מאיפה להמשיך. זו בחירה שלכם: כל מה שהגעתם אליו נשמר.' },
} as const;
export function ReturnCard({ lang, course, onTest, onLater }: { lang: Lang; course: CourseId; onTest: () => void; onLater: () => void }) {
  const tx = RETEST_TX[lang];
  const ear = isEar(course);
  return (
    <div className="cs-card cs-offer" data-return-offer={course}>
      <span>
        <small>{ear ? RETURN_TX[lang].ear : RETURN_TX[lang].text}</small>
      </span>
      <div className="row">
        <button className="btn primary small" onClick={onTest} data-return-test="1">
          {ear ? tx.check : tx.test}
        </button>
        <button className="btn ghost small" onClick={onLater} data-return-later="1">
          {tx.later}
        </button>
      </div>
    </div>
  );
}

// SPEC-LEVEL-TEST-ADAPTIVE §5.4 (mockup lt-resume): the Today card that offers the rest of a saved level test: the part,
// "Continue the level test (about N min)", the next sub-area, what is placed and what is left; Later hides it for today.
const RESUME_TX = {
  en: {
    part: (n: number, of: number) => (of > n ? `Level test · part ${n} of ${of}` : `Level test · part ${n}`),
    go: (m: number) => `Continue the level test (about ${m} min)`,
    next: 'Next',
    left: (p: number, g: number) => `${p === 1 ? 'One sub-area' : countNoun(p, 'sub-areas', 'en')} placed · ${g} to go`,
    leftFirst: (g: number) => `${g === 1 ? 'One sub-area' : countNoun(g, 'sub-areas', 'en')} to go`,
    later: 'Later',
    cont: 'Continue',
  },
  he: {
    part: (n: number, of: number) => (of > n ? `מבחן רמה · חלק ${n} מתוך ${of}` : `מבחן רמה · חלק ${n}`),
    go: (m: number) => `להמשיך את מבחן הרמה (כ־${m} דק׳)`,
    next: 'הבא',
    left: (p: number, g: number) => `${p === 1 ? 'תת־תחום אחד שובץ' : `${p} תת־תחומים שובצו`} · עוד ${g}`,
    leftFirst: (g: number) => `עוד ${g === 1 ? 'תת־תחום אחד' : `${g} תת־תחומים`}`,
    later: 'אחר כך',
    cont: 'להמשיך',
  },
} as const;

/** The rest of a saved test, in numbers the card shows (pure; `units` from testUnits for the names and areas). */
export function resumeFacts(st: LtState, units: readonly LtUnit[]): { part: number; parts: number; minutes: number; placed: number; toGo: number; next: LtUnit | null } {
  const left = st.queue.filter((k) => !st.units[k]?.result);
  const placed = st.queue.filter((k) => st.units[k]?.result && st.units[k].result!.how !== 'notReached').length;
  // one estimate (run.ts testEstimate): ≈ 2.5 takes per unit at the runner's 45 s a take, a part at most TEST_SITTING_MIN
  const e = testEstimateOfSec(left.length * TAKES_PER_UNIT * TAKE_SEC);
  const part = st.sitting.ended ? st.sitting.n + 1 : st.sitting.n;
  const minutes = Math.min(TEST_SITTING_MIN, e.minutes); // the next part
  const parts = part - 1 + e.parts;
  return { part, parts, minutes, placed, toGo: left.length, next: units.find((u) => u.key === left[0]) ?? null };
}

export function TestResumeCard({ lang, course, st, units, onContinue, onLater }: { lang: Lang; course: CourseId; st: LtState; units: readonly LtUnit[]; onContinue: () => void; onLater: () => void }) {
  const tx = RESUME_TX[lang];
  const f = resumeFacts(st, units);
  if (!f.toGo) return null;
  return (
    <div className="cs-card lt-resume" data-lt-resume={course}>
      <span className="ltr-eye">{tx.part(f.part, f.parts)}</span>
      <b>{tx.go(f.minutes)}</b>
      {f.next && (
        <small>
          {tx.next}: <AxisName course={course} axis={f.next.area} />
          {f.next.sub !== f.next.area ? <> · <BidiText text={f.next.name[lang]} /></> : null}
        </small>
      )}
      <small>{f.placed ? tx.left(f.placed, f.toGo) : tx.leftFirst(f.toGo)}</small>
      <div className="row">
        <Button size="sm" variant="ghost" onClick={onLater} data-lt-resume-later="1">
          {tx.later}
        </Button>
        <Button size="sm" variant="primary" onClick={onContinue} data-lt-resume-go="1">
          {tx.cont}
        </Button>
      </div>
    </div>
  );
}

// SPEC-LEVEL-TEST-ADAPTIVE §2.3 (mockup lt-scope / lt-check): one sheet for the three scopes, the tapped one preselected,
// each with its time; only the whole course carries the test bonus; every take earns XP. From a level's check the lead
// line says the test places and the level itself opens by practice (owner decision 2026-12-18, 1).
const SHEET_TX = {
  en: {
    title: 'Find my level',
    lead: 'How much to test? You can stop after any sub-area.',
    leadCheck: (lv: number | null) => `A test of this area places its sub-areas; ${lv !== null ? `Level ${lv}` : 'the next level'} itself opens by practice.`,
    course: 'The whole course',
    area: 'This area',
    areaWhole: 'The whole area',
    sub: 'One sub-area',
    subs: (n: number) => (n === 1 ? 'one sub-area' : countNoun(n, 'sub-areas', 'en')),
    min: (m: number) => `about ${m} min`,
    parts: (m: number, p: number) => testShortLine('en', { minutes: m, parts: p }),
    bonus: 'test bonus',
    note: 'Every take earns XP, as in practice.',
    notNow: 'Not now',
    start: 'Start',
  },
  he: {
    title: 'מציאת הרמה שלי',
    lead: 'כמה לבדוק? אפשר לעצור אחרי כל תת־תחום.',
    leadCheck: (lv: number | null) => `מבחן של התחום הזה משבץ את תתי־התחומים שלו; פתיחת ${lv !== null ? `רמה ${lv}` : 'הרמה הבאה'} עצמה היא בתרגול.`,
    course: 'כל הקורס',
    area: 'התחום',
    areaWhole: 'התחום כולו',
    sub: 'תת־תחום',
    subs: (n: number) => (n === 1 ? 'תת־תחום אחד' : `${n} תת־תחומים`),
    min: (m: number) => `כ־${m} דק׳`,
    parts: (m: number, p: number) => testShortLine('he', { minutes: m, parts: p }),
    bonus: 'בונוס מבחן',
    note: 'כל ניסיון מזכה בנקודות XP, כמו בתרגול.',
    notNow: 'לא עכשיו',
    start: 'להתחיל',
  },
} as const;

const unitMin = (n: number): number => testEstimate(n).minutes;

export type SheetScope = { kind: 'course' } | { kind: 'area'; areas: readonly string[] } | { kind: 'units'; units: readonly string[] };

/** A sub-area's name in the sheet: an Ear skill (its steps are `ear:` ids) by its localized name; a name with a Hebrew form in Hebrew;
 *  any other (English) name in its own isolate. */
function SubTitle({ u, lang }: { u: LtUnit; lang: Lang }) {
  if (u.steps[0]?.id.startsWith('ear:')) return <>{STRINGS[lang].skillNames[u.key] ?? u.key}</>;
  // G6 (owner 2026-12-19): a sub-area's name is English in every language — the one source is AxisName's SubName
  if (subNameText(u.sub) !== u.sub) return <SubName sub={u.sub} lang={lang} />;
  return <bdi dir="ltr" lang="en" translate="no" className="notranslate">{u.name.en}</bdi>;
}

export function LevelTestScopeSheet({ lang, course, units, area, on: on0, check, onStart, onClose }: { lang: Lang; course: CourseId; units: readonly LtUnit[]; /** The option preselected (default: the tapped area). */ on?: 'course' | 'area'; /** The tapped area (preselected). */ area: string; /** Opened from a level's check: the level it leads to (the lead line), or null. */ check?: { level: number | null }; onStart: (scope: SheetScope) => void; onClose: () => void }) {
  const tx = SHEET_TX[lang];
  const tested = units.filter(isTested);
  const inArea = tested.filter((u) => u.area === area);
  const subs = inArea.filter((u) => u.sub !== u.area);
  const [on, setOn] = useState<string>(on0 ?? 'area');
  const { minutes: courseMin, parts } = testEstimate(tested.length);
  const opts: { id: string; title: ReactNode; sub: string; scope: SheetScope }[] = [
    ...(check ? [] : [{ id: 'course', title: <>{tx.course}</>, sub: `${tx.subs(tested.length)} · ${tx.parts(courseMin, parts)} · ${tx.bonus}`, scope: { kind: 'course' } as SheetScope }]),
    { id: 'area', title: <>{check ? tx.areaWhole : tx.area}: <AxisName course={course} axis={area} /></>, sub: `${tx.subs(inArea.length)} · ${tx.min(unitMin(inArea.length))}`, scope: { kind: 'area', areas: [area] } },
    ...subs.map((u) => ({ id: u.key, title: <>{tx.sub}: <SubTitle u={u} lang={lang} /></>, sub: tx.min(unitMin(1)), scope: { kind: 'units', units: [u.key] } as SheetScope })),
  ];
  const pick = opts.find((o) => o.id === on) ?? opts[0];
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet lt-sheet" role="dialog" aria-modal="true" aria-labelledby="lt-sheet-title" onClick={(e) => e.stopPropagation()} data-lt-sheet={check ? 'check' : 'scope'}>
        <h3 id="lt-sheet-title">{tx.title}</h3>
        <p className="lead">{check ? tx.leadCheck(check.level) : tx.lead}</p>
        <div className="lt-opts" role="radiogroup">
          {opts.map((o) => (
            <button key={o.id} type="button" role="radio" aria-checked={o.id === pick.id} className={`lt-opt${o.id === pick.id ? ' on' : ''}`} onClick={() => setOn(o.id)} data-lt-opt={o.id}>
              <span className="rd" />
              <span>
                <b>{o.title}</b>
                <small>{o.sub}</small>
              </span>
            </button>
          ))}
        </div>
        <p className="note">{tx.note}</p>
        <div className="row">
          <button className="btn ghost" onClick={onClose}>
            {tx.notNow}
          </button>
          <button className="btn primary" onClick={() => onStart(pick.scope)} data-lt-sheet-start="1">
            {tx.start}
          </button>
        </div>
      </div>
    </div>
  );
}
