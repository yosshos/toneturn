// The level test's summary (docs/SPEC-LEVEL-TEST.md v2.12 §4.6; SPEC-PLACEMENT §9.1): one phone screen — the header,
// one line per tested area on the Level scale ("Placed: Level N", "· kept", "Not placed yet"), at most one confirm row
// (the area with the most lowered families; the rest behind "More (k)"), the family starts folded behind "Details" as
// "Stage n", and Done. Never a level reached: the shown level, rank and ✓ come only from practice.

import { useState } from 'react';
import type { CourseId } from '../engine/courses';
import { LEVEL_WORDS, placedLabel, stageLabel } from '../engine/levelLabel';
import type { AreaLine } from '../engine/testPlacement';
import { AxisName } from './AxisName';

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

/** The re-test card: the area with the largest gap named, "and {k} more"; both buttons answer it (30 days). */
export function RetestCard({ lang, course, areas, down, onTest, onLater }: { lang: Lang; course: CourseId; areas: string[]; down: boolean; onTest: () => void; onLater: () => void }) {
  const tx = RETEST_TX[lang];
  if (!areas.length) return null;
  const ear = course === 'ear';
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
