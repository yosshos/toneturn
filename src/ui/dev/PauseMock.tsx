// Dev-only MOCKUP (owner 2026-12-24, "the player owns the run"; nothing wired): the paused take and the finished run that was not clean,
// on one strip with the same two places. #/dev/pausemock?m=piece|drill&s=playing|early|eighth|better|result|detour|back&lang=he|en
// &wk=1 (inside a workout: the block's time stays) &hints=1 (the keys' words on the pause too).
// The frame is the take's own (html[data-taking], .pc-practice.pc-fit, TakeLine, TakeToggle, ScoreView, TakeStaff); the strip is the kit's
// ResultStrip, its two actions in the place of the "next" card.
import { useEffect, useMemo, useState } from 'react';
import { libraryFor, loadLibraryPiece } from '../../content/classicalLibrary';
import { generate } from '../../engine/drills/generate';
import { families } from '../../engine/drills/plan';
import type { DrillSpec } from '../../engine/drills/types';
import type { NoteMark } from '../../engine/noteMarks';
import type { Piece } from '../../engine/piece/score';
import { Icon } from '../icons';
import { ResultStrip } from '../kit/result';
import { TakeButton, TakeLine, TakeToggle, TF, TF_KEEP } from '../kit/exercise';
import { ScoreView } from '../ScoreView';
import { TakeStaff } from '../TakeStaff';
import '../../classical.css';

type S = 'playing' | 'early' | 'eighth' | 'better' | 'result' | 'detour' | 'back';
const q = new URLSearchParams(location.hash.split('?')[1] ?? '');
const he = q.get('lang') === 'he';
const lang = he ? 'he' : 'en';
const drillMode = q.get('m') === 'drill';
const s = (q.get('s') ?? 'early') as S;
const wk = q.get('wk') === '1';
const tx = (en: string, h: string) => (he ? h : en);

const CSS = `
.pm { --pm-slot: 6.5rem; }
.pm .pm-slot { flex: none; box-sizing: border-box; height: var(--pm-slot); display: grid; align-items: stretch; }
.pm .pm-slot > .pm-play { display: grid; place-items: center; }
.pm .drill-staff, .pm .take-staff { flex: 1 1 0; min-height: 0; }
.pm-strip .k-res-in { height: 100%; }
.pm-strip .k-res-m > p { display: flex; flex-wrap: wrap; align-items: baseline; gap: var(--space-1) var(--space-7); }
:root:root .pm-end { border: 0; background: none; padding: 0; color: var(--ink-soft); font: 400 var(--fs-base)/var(--lh-tight) var(--font, inherit); text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }
:root:root .pm-strip .k-res-acts { flex: none; flex-flow: row nowrap; align-items: stretch; gap: var(--space-5); max-width: none; height: 100%; }
:root:root .pm-b { display: flex; flex-direction: column; justify-content: center; gap: var(--space-1); box-sizing: border-box; min-width: 0; margin: 0; padding: var(--space-3) var(--space-9); border: 0; border-radius: var(--radius-2xl); font: 600 var(--fs-xl)/var(--lh-tight) var(--font, inherit); text-align: center; text-wrap: balance; cursor: pointer; }
:root:root .pm-b > small { font-size: var(--fs-sm); font-weight: var(--fw-regular); }
:root:root .pm-main { background: var(--accent); color: var(--accent-ink); }
:root:root .pm-rec { inline-size: 23rem; }
:root:root .pm-run { inline-size: 14rem; }
:root:root .pm-run:not(.pm-main) { background: var(--card-2); color: var(--ink-soft); box-shadow: inset 0 0 0 1px var(--line-strong); }
.pm-then { color: var(--ink-soft); font-size: var(--fs-sm); white-space: nowrap; }
@media (max-width: 699px) {
  .pm { --pm-slot: 13.5rem; }
  .pm.pm-drill { --pm-slot: 13.5rem; }
  .pm-strip .k-res-in { align-content: space-between; }
  :root:root .pm-strip .k-res-say { flex: 1 1 100%; }
  :root:root .pm-strip .k-res-acts { flex: 0 0 100%; flex-direction: column; justify-content: flex-end; height: auto; gap: var(--space-3); }
  :root:root .pm-b { inline-size: 100%; min-height: 3rem; padding-block: var(--space-3); font-size: var(--fs-lg); }
}
`;

/** Bar 17 of the Minuet (0-based 16) and where the run stopped. */
const BAD = 16;
const STOP = 13;

function useMinuet(): Piece | null {
  const [p, setP] = useState<Piece | null>(null);
  useEffect(() => {
    if (drillMode) return;
    void loadLibraryPiece(libraryFor('piano').find((x) => x.id === 'minuet-g-anh114')!, lang).then(setP);
  }, []);
  return p;
}

/** The strip: pause and result are one thing, and its two buttons never change place. No recommendation: the run's own place takes the fill. */
function Strip() {
  const paused = s === 'early' || s === 'eighth' || s === 'better';
  const counter = s === 'eighth' ? (drillMode ? tx('Pause 8 · furthest: bar 3', 'השהיה 8 · הכי רחוק: תיבה 3') : tx('Pause 8 · furthest: bar 14', 'השהיה 8 · הכי רחוק: תיבה 14')) : null;
  const rec =
    s === 'better' || s === 'back'
      ? null
      : s === 'eighth'
        ? tx('Play to the end, through the mistake', 'לנגן עד הסוף, דרך הטעות')
        : drillMode
          ? tx('A little slower, ♩72', 'קצת יותר לאט, ♩72')
          : tx('Bar 17 and the way into it', 'תיבה 17 והמעבר אליה');
  const hints = !paused || q.get('hints') === '1';
  return (
    <ResultStrip
      className={`pm-strip ${TF_KEEP}`}
      lang={lang}
      verdict={paused ? 'void' : s === 'back' ? 'clean' : 'not'}
      line={
        paused ? (
          <>
            <span>{tx('Paused', 'בהשהיה')}</span>
            <button type="button" className="pm-end">
              {wk ? tx('Stop here', 'לעצור כאן') : tx('End session', 'לסיים את התרגול')}
            </button>
          </>
        ) : s === 'back' ? (
          tx('Bar 17 and the way into it', 'תיבה 17 והמעבר אליה')
        ) : drillMode ? (
          tx('Bar 3, right hand: two wrong notes', 'תיבה 3, יד ימין: שני צלילים לא נכונים')
        ) : (
          tx('Bar 17, left hand: two wrong notes', 'תיבה 17, יד שמאל: שני צלילים לא נכונים')
        )
      }
      count={paused ? counter : s === 'back' ? null : drillMode ? tx('2 of 32 notes wrong. One is allowed', '2 מתוך 32 צלילים לא נכונים. מותר אחד') : tx('7 of 212 notes wrong. Five are allowed', '7 מתוך 212 צלילים לא נכונים. מותר עד 5')}
    >
      {rec && (
        <button type="button" className="pm-b pm-main pm-rec" data-pm="rec">
          <span>{rec}</span>
          {hints && <small>{tx('The lowest key', 'הקליד הנמוך ביותר')}</small>}
        </button>
      )}
      <button type="button" className={`pm-b pm-run${rec ? '' : ' pm-main'}`} data-pm="run">
        <span>{s === 'back' ? tx('My run again', 'חזרה לריצה שלי') : tx('Again, my run', 'שוב, הריצה שלי')}</span>
        {s === 'back' ? <small>{tx('Bars 1–32, ♩84', 'תיבות 1–32, ♩84')}</small> : hints && <small>{rec ? tx('Any other key', 'כל קליד אחר') : tx('Any key', 'כל קליד')}</small>}
      </button>
    </ResultStrip>
  );
}

export function PauseMock() {
  const p = useMinuet();
  useEffect(() => {
    const r = document.documentElement;
    r.dir = he ? 'rtl' : 'ltr';
    r.lang = lang;
    r.dataset.theme = q.get('theme') === 'dark' ? 'dark' : 'light';
    r.dataset.taking = '1';
    r.dataset.menuAway = '1';
  }, []);
  const drill = useMemo(() => {
    if (!drillMode) return null;
    const l = families('piano')
      .flatMap((f) => f.levels)
      .find((v) => v.id === 'scales-2')!;
    return generate({ ...l.specs[0], key: 0 } as DrillSpec);
  }, []);
  const paused = s === 'early' || s === 'eighth' || s === 'better';
  const live = s === 'playing' || s === 'detour';
  const marks = useMemo<Map<number, NoteMark> | undefined>(() => {
    if (!p || s === 'playing' || s === 'detour' || s === 'back') return undefined;
    const upto = s === 'result' ? 31 : s === 'better' ? 20 : STOP;
    const at = s === 'result' ? BAD : 11;
    const m = new Map<number, NoteMark>();
    let bad = 0;
    p.notes.forEach((n, i) => {
      if (n.bar <= upto) m.set(i, n.bar === at && n.hand === 'L' && bad++ < 2 ? 'wrong' : 'ok');
    });
    return m;
  }, [p]);
  const at = s === 'result' ? null : (p?.bars[s === 'better' ? 20 : s === 'detour' ? BAD : STOP]?.start ?? 0) + 1;
  const from = s === 'detour' || s === 'back' ? BAD - 1 : 0;
  const to = s === 'detour' || s === 'back' ? BAD : 31;
  const range = s === 'detour' || s === 'back' ? tx('Bars 16–17', 'תיבות 16–17') : tx('Whole piece', 'כל היצירה');
  const toggle = <TakeToggle paused={false} lang={lang} onToggle={() => {}} className="pc-toggle" />;
  // paused, the one toggle stays where it is and says the strip's word: the same action, quiet (the filled button is the coach's)
  const again = (
    <button type="button" className="k-btn k-sm k-tonal k-tl-toggle">
      <Icon k="play" size={16} />
      <span className="k-btn-l">{tx('Again', 'שוב')}</span>
    </button>
  );
  const slot = (
    <div className={`pm-slot ${TF_KEEP}`} data-pm="slot">
      {live ? (
        <div className="pm-play">
          <TakeButton state={{ k: 'stop' }} lang={lang} />
        </div>
      ) : (
        <Strip />
      )}
    </div>
  );
  return (
    <>
      <style>{CSS}</style>
      <div className="app">
        {wk && (
          <div className="wm" data-pm="wm">
            <div className="wm-bar k-tap">
              <span className="wm-mini" aria-hidden="true" style={{ gridTemplateColumns: 'none' }}>
                {[1, 1, 0, 0].map((d, i) => (
                  <i key={i} className={d ? 'done' : i === 2 ? 'cur' : ''} style={{ flex: 1, ['--used' as string]: '55%' }} />
                ))}
              </span>
              <span className="wm-now">
                <b>{drillMode ? tx('Technique', 'טכניקה') : tx('Repertoire', 'רפרטואר')}</b> <span>{tx('3 of 4', '3 מתוך 4')}</span>
              </span>
              <span className="wm-time" dir="ltr">
                4:35
              </span>
            </div>
          </div>
        )}
        <main className={`panel-screen pieces pc-practice pc-fit pm ${drillMode ? 'pm-drill' : ''} ${TF}`} data-pause-mock={s} data-pm-ready={drillMode || p ? 1 : 0}>
          {drill ? (
            <>
              <TakeLine className={TF_KEEP} what={drill.title[lang]} bpm={76} target={96} toggle={paused ? again : toggle} />
              <TakeStaff drill={drill} lang={lang} fingering />
            </>
          ) : (
            p && (
              <>
                <TakeLine className={TF_KEEP} what={tx('Minuet in G', 'מינואט בסול מז׳ור')} toggle={paused ? again : toggle}>
                  <span dir={he ? 'rtl' : 'ltr'}>
                    {range} · <bdi dir="ltr">♩ = 84</bdi>
                    <small>
                      {' '}
                      <bdi dir="ltr">/ 112</bdi>
                    </small>
                  </span>
                  {s === 'detour' && <span className="pm-then">{tx('then your run again, bars 1–32, ♩84', 'אחר כך שוב הריצה שלך, תיבות 1–32, ♩84')}</span>}
                </TakeLine>
                <ScoreView piece={p} lang={lang} part={{ from, to }} rangeFrom={from} rangeTo={to} marks={marks} cursorBeat={at} activeBar={at === null ? null : p.bars.findIndex((b) => b.start + b.beats > at)} focusKey={1} />
              </>
            )
          )}
          {slot}
        </main>
      </div>
    </>
  );
}
