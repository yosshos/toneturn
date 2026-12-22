// SPEC-CONTENT-PREREQ v0.4 §B (owner 2026-12-21; mockup docs/mockups/content-prereq-phone.html frames 7 and 8): the screens
// of the improvisation level test that are its own — the offer at the top of Drills › Improvisation (frame 7) and the probe
// card (frame 8: the unit, the stage, its level, tempo and choruses, the one rule of this check, the one-take note). The test
// itself is the one level test (Drills SectionLevelTest on levelTest/run.ts); nothing here grades or decides.

import { useState, type ReactNode } from 'react';
import { Button } from './kit';
import { countNoun } from '../engine/plural';
import { CONSTRAINTS } from '../engine/drills/variationAxes';
import { testEstimate } from '../engine/levelTest/run';
import { IMPROV_TEST } from '../engine/known';
import type { Scope } from '../engine/levelTest/types';

type Lang = 'en' | 'he';

type T2 = { en: string; he: string };
const T = <X,>(en: X, he: X): { en: X; he: X } => ({ en, he });

/** The copy (mockup T tables, frames 7–8; [spec] keys from SPEC-CONTENT-PREREQ §A.4). */
export const IMPROV_TEST_TX = {
  title: T('Improvisation level test', 'מבחן רמה באלתור'),
  offerH: T('Already improvising at a higher level?', 'כבר מאלתרים ברמה גבוהה יותר?'),
  offerTx: T('Some rules and licks open only above your level. The test finds your level and opens everything up to it.', 'חלק מהכללים והליקים נפתחים רק ברמות שמעל הרמה שלכם. המבחן מוצא את הרמה שלכם ופותח את כל מה שעד אליה.'),
  takes: T((a: number, b: number) => `${a}–${b} takes`, (a: number, b: number) => `${a}–${b} טייקים`),
  minutes: T((m: number) => `about ${countNoun(m, 'min', 'en')}`, (m: number) => countNoun(m, 'דקות', 'he', 'כ')),
  noClock: T('no clock', 'בלי שעון'),
  start: T('Start the test', 'להתחיל את המבחן'),
  notNow: T('Not now', 'לא עכשיו'),
  check: T((a: number, b: number) => `Check ${a} of about ${b}`, (a: number, b: number) => `בדיקה ${a} מתוך כ־${b}`),
  level: T((n: number) => `Level ${n}`, (n: number) => `רמה ${n}`),
  choruses: T((n: number) => (n === 1 ? '1 chorus' : `${n} choruses`), (n: number) => (n === 1 ? 'סבב אחד' : `${n} סבבים`)),
  /** Frame 8's "The rule in this check", shortened to sit on the rule's own line (one screen). */
  ruleNow: T('Rule:', 'הכלל:'),
  more: T('More', 'עוד'),
  less: T('Less', 'פחות'),
  note: T('One take per check. What does not go, you move on from. The test has no clock.', 'טייק אחד לכל בדיקה. מה שלא הולך, ממשיכים הלאה. אין שעון למבחן.'),
  pause: T('Stop and continue later', 'לעצור ולהמשיך אחר כך'),
  /** §B.2 the result's line (scored rules only; omitted with none met: no zero). */
  rulesMet: T((a: number, b: number) => `Rules met: ${a} of ${b}`, (a: number, b: number) => `כללים שהתקיימו: ${a} מתוך ${b}`),
};

/** Is this the improvisation level test's scope (area improv only)? */
export const isImprovScope = (s: Scope | null | undefined): boolean => s?.kind === 'area' && s.areas.length === 1 && s.areas[0] === (IMPROV_TEST as { areas: readonly string[] }).areas[0];

/** A.4 / frame 7: the offer shows only where something is closed by level — a rule above the known Lines level. */
export const improvSomethingClosed = (knownLines: number | null): boolean => CONSTRAINTS.some((c) => c.from > (knownLines ?? -1));

/** Frame 7: the offer card at the top of Drills › Improvisation (the jazz track only; the caller decides that). `units`: the
 *  test's improvisation units (the one estimate: testEstimate; takes 2–3 a unit). */
export function ImprovTestOffer({ lang, units, onStart, onNotNow }: { lang: Lang; units: number; onStart: () => void; onNotNow: () => void }) {
  const t = IMPROV_TEST_TX;
  const m = testEstimate(Math.max(1, units)).minutes;
  const meta = [t.takes[lang](2 * units, 3 * units), t.minutes[lang](m), t.noClock[lang]];
  return (
    <section className="k-card lt2-offer" data-lt-improv-offer="1">
      <span className="lt2-lbl">{t.title[lang]}</span>
      <h3>{t.offerH[lang]}</h3>
      <p className="lt2-offer-tx">{t.offerTx[lang]}</p>
      <div className="lt2-pills">
        {meta.map((x) => (
          <span key={x} className="k-pill lt2-pn">
            {x}
          </span>
        ))}
      </div>
      <div className="lt2-offer-row">
        <Button size="md" variant="primary" onClick={onStart} data-lt-improv-start="1">
          {t.start[lang]}
        </Button>
        <Button size="md" variant="ghost" onClick={onNotNow} data-lt-improv-later="1">
          {t.notNow[lang]}
        </Button>
      </div>
    </section>
  );
}

/** Frame 8, compacted for one screen (coordinator 2026-12-22): one line for the unit, the stage, its level, tempo (free: no
 *  tempo pill) and choruses; the one rule of this check by name, its how line behind More. */
export function ImprovProbeCard({ lang, unit, stage, level, bpm, choruses, rule }: { lang: Lang; unit: T2; stage: T2; level: number; bpm: number | null; choruses: number; rule: { name: T2; how?: T2 } | null }) {
  const t = IMPROV_TEST_TX;
  const [how, setHow] = useState(false);
  return (
    <section className="k-card lt2-iprobe" data-lt-improv-probe="1">
      <div className="lt2-iline">
        <span className="lt2-lbl">{unit[lang]}</span>
        <b className="lt2-stage">{stage[lang]}</b>
        <span className="k-pill">{t.level[lang](level)}</span>
        {bpm !== null && (
          <span className="k-pill lt2-pn">
            <bdi dir="ltr">♩ {bpm}</bdi>
          </span>
        )}
        <span className="k-pill lt2-pn">{t.choruses[lang](choruses)}</span>
      </div>
      {rule && (
        <div className="lt2-rule" data-lt-improv-rule="1">
          <div className="lt2-rline">
            <span>
              <span className="lt2-lbl">{t.ruleNow[lang]}</span> <b>{rule.name[lang]}</b>
            </span>
            {rule.how && (
              <Button size="sm" variant="ghost" onClick={() => setHow((x) => !x)} aria-expanded={how} data-lt-rule-how={how ? 'open' : 'closed'}>
                {how ? t.less[lang] : t.more[lang]}
              </Button>
            )}
          </div>
          {how && rule.how && <div className="lt2-dim">{rule.how[lang]}</div>}
        </div>
      )}
    </section>
  );
}

/** Frame 8's note under the take. */
export const ImprovProbeNote = ({ lang }: { lang: Lang }): ReactNode => (
  <p className="lt2-dim lt2-inote" data-lt-improv-note="1">
    {IMPROV_TEST_TX.note[lang]}
  </p>
);
