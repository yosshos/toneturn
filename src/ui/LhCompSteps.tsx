// SPEC-LH-COMP-AXIS B4 (approved mockup 2026-12-22): the comping hand's own ladder where the learner reads it, under Solo
// piano in Drills — one row like its neighbours (the current step's level, its sessions, a bar) and its steps sheet (the
// step before, now and after; all of them folded; the marks' legend; Practice: the improvised line over this hand, a run of Solo piano). The standing is the
// engine's (alsoEvidence lhStanding: the rung a take would serve now, each rung's sessions); nothing is stored.
import { useState } from 'react';
import { lhStanding } from '../engine/alsoEvidence';
import { LH_COMP_TITLE } from '../engine/improv/stageGen';
import { lhStepName, PIANO_LH, type LhLearner } from '../engine/improv/lhRung';
import { levelLabel } from '../engine/levelLabel';
import type { ItemState } from '../engine/drills/types';
import { Button, Legend, Row, Rows, Sheet, Tap } from './kit';
import { LineIcon } from './LineIcon';
import { levelRange, NowTag } from './TopicTree';
import './crossCredit.css';

type Lang = 'en' | 'he';

const TX = {
  title: LH_COMP_TITLE,
  steps: { en: 'Steps', he: 'השלבים' },
  starts: { en: 'Starts practice', he: 'מתחיל תרגול' },
  practise: { en: 'Practice', he: 'לתרגל' },
  done: { en: 'counted', he: 'נספר' },
  part: { en: 'under way', he: 'בדרך' },
  todo: { en: 'ahead', he: 'בהמשך' },
} as const;

const bd = (n: number) => <bdi dir="ltr">{n}</bdi>;
const sessionsText = (n: number, of: number, lang: Lang) =>
  lang === 'he' ? (
    <>
      {bd(n)} מתוך {bd(of)} אימונים
    </>
  ) : (
    <>
      {bd(n)} of {bd(of)} sessions
    </>
  );
/** A rung's level line (levelLabel's words; Level 0 is "First steps"): the comping area's own level plain, another
 *  sub-area's named ("Bass level 6"). */
function rungLevel(level: number, sub: string, lang: Lang) {
  const words = levelLabel(level, lang);
  const own = level <= 0 || sub === PIANO_LH.rhythmSub ? null : PIANO_LH.subName[sub];
  if (!own) return words;
  return lang === 'he' ? (
    `${words} ב${own.he}`
  ) : (
    <>
      <bdi className="axis-name" translate="no">
        {own.en}
      </bdi>{' '}
      {words.toLowerCase()}
    </>
  );
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const Mk = ({ m }: { m: 'done' | 'part' | 'todo' }) => <i className={`xc-mk ${m}`} aria-hidden="true" />;

export function LhCompSteps({
  items,
  learner,
  stageLevel,
  lang,
  onPractise,
  start,
}: {
  items: Record<string, ItemState>;
  learner: LhLearner;
  /** The level that stands in with no Solo piano level yet (Q1). */
  stageLevel: number;
  lang: Lang;
  onPractise: () => void;
  /** Dev gallery: open on the sheet. */
  start?: { sheet?: boolean; all?: boolean };
}) {
  const [open, setOpen] = useState(!!start?.sheet);
  const [all, setAll] = useState(!!start?.all);
  const s = lhStanding(
    Object.values(items).flatMap((st) => (st?.partLog?.length ? [st.partLog] : [])),
    learner,
    stageLevel,
  );
  const cur = s.rungs[s.now];
  const title = TX.title[lang];
  const mark = (n: number) => (n >= s.of ? 'done' : n > 0 ? 'part' : 'todo');
  const shown = all ? s.rungs : s.rungs.slice(Math.max(0, s.now - 1), s.now + 2);
  return (
    <>
      <div className="drill-family-wrap c2-fam-wrap" data-lh-comp-row={cur.id}>
        <Tap className="drill-family c2-fam tt-row" onClick={onPractise}>
          <span className="c2-txt">
            <b dir="auto">{title}</b>
            <small>
              <span className="lvl">{levelRange(cur.level, cur.level, lang)}</span>
              {cur.sessions > 0 && (
                <>
                  {' · '}
                  {sessionsText(cur.sessions, s.of, lang)}
                </>
              )}
            </small>
            <span className="c2-bar c2-fam-bar" aria-hidden="true">
              <i style={{ width: `${(100 * cur.sessions) / s.of}%` }} />
            </span>
          </span>
          <span className="sr-only">{TX.starts[lang]}</span>
        </Tap>
        <Tap className="drill-family-levels c2-fam-levels" onClick={() => setOpen(true)} aria-label={`${TX.steps[lang]}: ${title}`} title={TX.steps[lang]} data-lh-comp-steps="1">
          <LineIcon k="level" size={18} />
        </Tap>
      </div>
      {open && (
        <Sheet
          title={title}
          lang={lang}
          onClose={() => setOpen(false)}
          actions={
            <Button variant="primary" block onClick={() => (setOpen(false), onPractise())} data-lh-comp-practise="1">
              {TX.practise[lang]}
            </Button>
          }
          data-lh-comp-sheet="1"
        >
          <Rows>
            {shown.map((r) => (
              <Row
                key={r.id}
                icon={<Mk m={mark(r.sessions)} />}
                name={cap(lhStepName(r.id, PIANO_LH)[lang])}
                hint={
                  <>
                    {rungLevel(r.level, r.sub, lang)}
                    {mark(r.sessions) === 'part' && (
                      <>
                        {' · '}
                        {sessionsText(r.sessions, s.of, lang)}
                      </>
                    )}
                  </>
                }
                end={r.id === cur.id ? <NowTag lang={lang} /> : undefined}
                data-rung={r.id}
                data-mark={mark(r.sessions)}
              />
            ))}
            <Tap className="k-row lhc-all" onClick={() => setAll((x) => !x)} aria-expanded={all} data-lh-comp-all="1">
              <span className="k-row-tx">
                <b>{lang === 'he' ? <>כל {bd(s.rungs.length)} השלבים</> : <>All {bd(s.rungs.length)} steps</>}</b>
              </span>
              <LineIcon k="down" size={16} className={all ? 'k-flip' : undefined} />
            </Tap>
          </Rows>
          <Legend lang={lang} inline className="lhc-legend" items={(['done', 'part', 'todo'] as const).map((m) => ({ id: m, mark: <Mk m={m} />, label: TX[m][lang] }))} />
        </Sheet>
      )}
    </>
  );
}
