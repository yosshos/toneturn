// Dev-only MOCKUP (owner 2026-12-24, "the player owns the run"; nothing wired): the paused take and the finished run that was not clean,
// on one strip with the same two places. #/dev/pausemock?m=piece|drill&s=playing|early|eighth|better|result|detour|back&lang=he|en
// Owner 2026-12-24, "in my own time" (drawn only): s=after (a finished take of a passage, the third choice), pauseown and pauselit (the
// same on a pause; lit once he plays), free (the take itself), freebad, freeclean, freetwice (its results); &quiet=B: the variant.
// &wk=1 (inside a workout: the block's time stays) &hints=1 (the keys' words on the pause too).
// The frame is the take's own (html[data-taking], .pc-practice.pc-fit, TakeLine, TakeToggle, ScoreView, TakeStaff); the strip is the kit's
// ResultStrip, its two actions in the place of the "next" card.
import { useEffect, useMemo, useState } from 'react';
import { libraryFor, loadLibraryPiece } from '../../content/classicalLibrary';
import { generate } from '../../engine/drills/generate';
import { families } from '../../engine/drills/plan';
import type { DrillSpec } from '../../engine/drills/types';
import type { LiveTake } from '../../engine/drills/liveGrade';
import type { NoteMark } from '../../engine/noteMarks';
import type { Piece } from '../../engine/piece/score';
import { barLine, errorsLine } from '../../engine/resultWords';
import { errorsAllowed } from '../../engine/verdict/bar';
import { BidiText } from '../BidiText';
import { Icon } from '../icons';
import { Button, IconButton, Tap } from '../kit';
import { ResultStrip } from '../kit/result';
import { TakeButton, TakeLine, TakeToggle, TF, TF_KEEP } from '../kit/exercise';
import { ScoreView } from '../ScoreView';
import { TakeStaff } from '../TakeStaff';
import '../../classical.css';

type S = 'playing' | 'early' | 'eighth' | 'better' | 'result' | 'detour' | 'back' | 'after' | 'pauseown' | 'pauselit' | 'free' | 'freebad' | 'freeclean' | 'freetwice';
const FREE = ['free', 'freebad', 'freeclean', 'freetwice'];
const PAUSED = ['early', 'eighth', 'better', 'pauseown', 'pauselit'];
const q = new URLSearchParams(location.hash.split('?')[1] ?? '');
const he = q.get('lang') === 'he';
const lang = he ? 'he' : 'en';
const drillMode = q.get('m') === 'drill';
const s = (q.get('s') ?? 'early') as S;
const wk = q.get('wk') === '1';
/** The variant: the third choice is the only quiet word, at the strip's own end. */
const VB = q.get('quiet') === 'B';
const tx = (en: string, h: string) => (he ? h : en);

const CSS = `
.pm .pm-play { display: grid; place-items: center; height: 100%; }
.pm > .take-staff { flex: 1 1 0; min-height: 0; }
.pm .pm-strip .k-res-in { padding-block: var(--space-4); padding-inline: var(--space-9) var(--space-4); }
.pm-strip .k-res-m > p { display: flex; flex-wrap: wrap; align-items: baseline; gap: var(--space-1) var(--space-8); }
.pm-quiet { display: inline-flex; gap: var(--space-8); }
:root:root :is(.pm-quiet .k-btn, .pm-hear.k-btn) { min-height: 0; height: auto; padding: 0; font-size: var(--fs-base); }
:root:root .pm-strip .k-res-acts { flex: none; flex-flow: row nowrap; align-items: stretch; gap: var(--space-5); max-width: none; height: 100%; }
:root:root .pm-b { display: flex; flex-direction: column; justify-content: center; gap: var(--space-1); box-sizing: border-box; min-width: 0; margin: 0; padding: var(--space-2) var(--space-8); border: 0; border-radius: var(--radius-2xl); font: 600 var(--fs-xl)/var(--lh-tight) var(--font, inherit); text-align: center; text-wrap: balance; cursor: pointer; }
:root:root .pm-b > small { font-size: var(--fs-sm); font-weight: var(--fw-regular); }
:root:root .pm-main { background: var(--accent); color: var(--accent-ink); }
:root:root .pm-rec { inline-size: 20rem; }
:root:root .pm-run { inline-size: 12rem; }
:root:root .pm-run:not(.pm-main) { background: transparent; color: var(--ink-soft); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ink) 32%, transparent); }
/* lit: he has begun to play in the pause (its place and size stay: nothing beside it moves) */
:root:root .pm-quiet .k-btn.pm-lit { border-radius: var(--radius-pill); background: var(--c2-soft); color: var(--c2-acc); box-shadow: 0 0 0 var(--space-3) var(--c2-soft); }
/* (nothing to clear in the middle of a take) */
.pm[data-pause-mock='free'] .ml-clear { display: none; }
.pm-free { display: flex; align-items: center; justify-content: space-between; gap: var(--space-8); height: 100%; box-sizing: border-box; padding-inline: var(--space-9) var(--space-4); border-radius: var(--radius-3xl); background: var(--card-2); }
.pm-free > p { margin: 0; display: grid; gap: var(--space-1); }
.pm-free b { font-size: var(--fs-result); font-weight: var(--fw-semibold); line-height: var(--lh-tight); }
.pm-free small { font-size: var(--fs-base); color: var(--ink-soft); }
:root:root .pm-strip.pm-next .k-res-acts { flex-flow: column nowrap; justify-content: center; gap: var(--space-4); height: auto; }
:root:root .pm-strip.pm-next .k-res-acts .k-btn { min-height: 0; height: auto; padding: 0; font-size: var(--fs-base); }
.pm-then { color: var(--ink-soft); font-size: var(--fs-sm); white-space: nowrap; }
.pm-map { display: grid; grid-auto-flow: column; grid-auto-columns: 1fr; }
@media (max-width: 1023px) {
  /* a phone: the strip comes over the score's foot, the score itself keeps its size and place */
  html[data-taking] .pc-practice.pc-fit.pm > .pc-take { display: grid; height: 3.5rem; }
  html[data-taking] .pc-practice.pc-fit.pm > .pc-res { position: absolute; inset-inline: 0; inset-block-end: 0; z-index: 5; margin: 0; }
  .pm .pm-strip .k-res-in { gap: var(--space-5); padding: var(--space-5); box-shadow: var(--shadow-pop); }
  :root:root .pm-strip .k-res-say { flex: 1 1 100%; }
  :root:root .pm-strip .k-res-acts { flex: 0 0 100%; flex-direction: column; height: auto; gap: var(--space-3); }
  :root:root .pm-b { inline-size: 100%; min-height: 2.9rem; padding-block: var(--space-3); font-size: var(--fs-lg); }
  .pm-then { white-space: normal; }
  .pm-free { padding-block: var(--space-2); }
  .pm-free b { font-size: var(--fs-lg); }
  .pm-free small { display: none; }
  :root:root .pm-strip.pm-next .k-res-acts { flex-flow: row wrap; justify-content: flex-start; gap: var(--space-3) var(--space-8); }
}
`;

/** The place in the piece as played (its repeats written out) of a printed bar. */
const idx = (p: Piece | null, bar: number) => Math.max(0, p?.bars.findIndex((b) => b.number === String(bar)) ?? 0);
/** Where each pause stopped, in printed bars: the first one in the bar that broke, the eighth never past bar 14, the good one later on. */
const STOP = s === 'eighth' ? 14 : s === 'better' ? 21 : 17;

function useMinuet(): Piece | null {
  const [p, setP] = useState<Piece | null>(null);
  useEffect(() => {
    if (drillMode) return;
    void loadLibraryPiece(libraryFor('piano').find((x) => x.id === 'minuet-g-anh114')!, lang).then(setP);
  }, []);
  return p;
}

const OWN = tx('In my own time', 'בזמן שלי');
const ownWord = (cls?: string) => (
  <Button size="sm" variant="ghost" className={cls} data-pm="own">
    {OWN}
  </Button>
);
const PLACE = drillMode ? { en: 'bar 3', he: 'תיבה 3' } : { en: 'bar 17', he: 'תיבה 17' };
/** The result of a take on the tempo ladder: the approved strip as it is (the next take starts by itself), and the third choice, a word. */
function AfterStrip({ total }: { total: number }) {
  return (
    <ResultStrip
      className={`pm-strip pm-next ${TF_KEEP}`}
      lang={lang}
      verdict="almost"
      line={barLine(PLACE, 2)[lang]}
      count={errorsLine({ wrong: 2, total })?.[lang]}
      next={{ ask: { what: drillMode ? { en: 'Again', he: 'שוב' } : { en: 'Bars 16–17', he: 'תיבות ⁨16–17⁩' }, bpm: 61, unit: '♩', noClick: false }, how: 'auto', input: 'keys', onGo: () => {}, clock: () => ({ left: 3000, total: 5000 }) }}
    >
      {!VB && (
        <Button size="sm" variant="ghost" icon={<Icon k="speaker" size={14} />}>
          {drillMode ? tx('Show me', 'להראות לי') : tx('Bar 17', 'תיבה 17')}
        </Button>
      )}
      {ownWord()}
    </ResultStrip>
  );
}
/** The result of a take in his own time: what was right, his own pace, where he stopped. The main button by the state. */
function FreeStrip({ total }: { total: number }) {
  const bad = s === 'freebad';
  const twice = s === 'freetwice';
  const pace = tx('about ♩70', 'בערך ♩70');
  const click = twice ? tx('With the click now, ♩61', 'עכשיו עם הקליק, ♩61') : tx('With the click, ♩61', 'עם הקליק, ♩61');
  const again = tx('Again, in my own time', 'שוב, בזמן שלי');
  const stop = drillMode ? tx('a stop before bar 3', 'עצירה לפני תיבה 3') : tx('a stop before bar 17', 'עצירה לפני תיבה 17');
  const main = bad ? (drillMode ? tx('Bar 3 again, in my own time', 'שוב תיבה 3, בזמן שלי') : tx('Bar 17 again, in my own time', 'שוב תיבה 17, בזמן שלי')) : click;
  return (
    <ResultStrip
      className={`pm-strip ${TF_KEEP}`}
      lang={lang}
      verdict={bad ? 'almost' : 'clean'}
      line={twice ? tx('You already play it at about ♩70', 'אתם כבר מנגנים את זה בערך ב־♩70') : bad ? barLine(PLACE, 2)[lang] : tx('All the notes, in your own time', 'כל הצלילים, בזמן שלכם')}
      count={bad ? [errorsLine({ wrong: 2, total }, 0)?.[lang], pace, stop].join(' · ') : twice ? tx('Clean twice in your own time', 'נקי פעמיים בזמן שלכם') : [pace, tx('no stops', 'בלי עצירות')].join(' · ')}
      note={twice ? <Button size="sm" variant="ghost" className="pm-hear">{again}</Button> : null}
    >
      <Tap className="pm-b pm-main pm-rec" data-pm="rec">
        <span>
          <BidiText text={main} />
        </span>
        <small>{tx('The lowest key', 'הקליד הנמוך ביותר')}</small>
      </Tap>
      {!twice && (
        <Tap className="pm-b pm-run" data-pm="run">
          <span>
            <BidiText text={bad ? click : again} />
          </span>
          <small>{tx('Any other key', 'כל קליד אחר')}</small>
        </Tap>
      )}
    </ResultStrip>
  );
}

/** The strip: pause and result are one thing, and its two buttons never change place. No recommendation: the run's own place takes the fill. */
function Strip({ total }: { total: number }) {
  const paused = PAUSED.includes(s);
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
            <span className="pm-quiet">
              <Button size="sm" variant="ghost" icon={<Icon k="speaker" size={14} />}>
                {tx('Listen', 'להקשיב')}
              </Button>
              {(s === 'pauseown' || s === 'pauselit') && ownWord(s === 'pauselit' ? 'pm-lit' : undefined)}
              <Button size="sm" variant="ghost">
                {wk ? tx('Stop here', 'לעצור כאן') : tx('End session', 'לסיים את התרגול')}
              </Button>
            </span>
          </>
        ) : s === 'back' ? (
          tx('Bar 17 and the way into it', 'תיבה 17 והמעבר אליה')
        ) : (
          barLine(drillMode ? { en: 'bar 3', he: 'תיבה 3' } : { en: 'bar 17', he: 'תיבה 17' }, 2)[lang]
        )
      }
      count={paused ? counter : s === 'back' ? null : errorsLine({ wrong: errorsAllowed(total) + (drillMode ? 1 : 2), total })?.[lang]}
      note={
        s !== 'result' ? null : drillMode ? (
          <span className="pm-quiet pm-hear">
            <Button size="sm" variant="ghost">
              {tx('Show me', 'להראות לי')}
            </Button>
            <Button size="sm" variant="ghost">
              {tx('Why?', 'למה?')}
            </Button>
          </span>
        ) : (
          <Button size="sm" variant="ghost" className="pm-hear">
            {tx('Listen to bar 17', 'להקשיב לתיבה 17')}
          </Button>
        )
      }
    >
      {rec && (
        <Tap className="pm-b pm-main pm-rec" data-pm="rec">
          <span>
            <BidiText text={rec} />
          </span>
          {hints && <small>{tx('The lowest key', 'הקליד הנמוך ביותר')}</small>}
        </Tap>
      )}
      <Tap className={`pm-b pm-run${rec ? '' : ' pm-main'}`} data-pm="run">
        <span>{s === 'back' ? tx('Back to my run', 'חזרה לריצה שלי') : tx('Again, my run', 'שוב, הריצה שלי')}</span>
        {s === 'back' ? <small><BidiText text={tx('Bars 1–32, ♩84', 'תיבות ⁨1–32⁩, ♩84')} /></small> : hints && <small>{rec ? tx('Any other key', 'כל קליד אחר') : tx('Any key', 'כל קליד')}</small>}
      </Tap>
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
  const paused = PAUSED.includes(s);
  const live = s === 'playing' || s === 'detour' || s === 'free';
  const free = FREE.includes(s);
  const marks = useMemo<Map<number, NoteMark> | undefined>(() => {
    if (!p || s === 'playing' || s === 'detour') return undefined;
    const BAD = idx(p, 17);
    // (a take of the passage: its own two bars carry the marks, the clean detour's too)
    const small = s === 'back' || s === 'after' || free;
    const upto = s === 'result' ? p.bars.length : small ? (s === 'free' ? BAD - 1 : BAD) : idx(p, STOP);
    const at = s === 'result' || s === 'after' || s === 'freebad' ? BAD : s === 'better' || small ? -1 : upto;
    const m = new Map<number, NoteMark>();
    let left = 2;
    p.notes.forEach((n, i) => {
      if (n.bar > upto || (small && n.bar < BAD - 1)) return;
      const wrong = n.bar === at && left > 0 && (n.hand === 'L' || left === 1);
      if (wrong) left--;
      m.set(i, wrong ? 'wrong' : 'ok');
    });
    // (the other slips of the finished run: the first right-hand note of some bars)
    if (s === 'result') {
      let more = errorsAllowed(p.notes.length);
      for (let b = 2; b < p.bars.length && more > 0; b += 2) {
        const i = b === BAD ? -1 : p.notes.findIndex((n) => n.bar === b && n.hand === 'R');
        if (i >= 0) m.set(i, 'wrong'), more--;
      }
    }
    return m;
  }, [p]);
  // the drill's own marks: two wrong notes in bar 3 (a pause: in bar 1, the hand stopped in bar 2)
  const heard = useMemo<LiveTake | null>(() => {
    if (!drill || (live && s !== 'free')) return null;
    const bpb = drill.meter || 4;
    const done = s === 'result' || s === 'after' || (free && s !== 'free');
    const until = done ? Infinity : bpb * (s === 'eighth' ? 2.75 : 1.5);
    const bad = done ? 2 : 0;
    let left = s === 'freeclean' || s === 'freetwice' || s === 'free' ? 0 : done ? 2 : 1;
    const perNote = drill.notes
      .filter((n) => n.beat < until)
      .map((n) => {
        const wrong = Math.floor(n.beat / bpb) === bad && n.beat % bpb >= 1 && left > 0;
        if (wrong) left--;
        return { exp: n, played: { pitch: n.pitch + (wrong ? 1 : 0) }, dev: 0, ok: !wrong };
      });
    return { perNote, win: 100, mean: null, rows: [], streak: 0 } as unknown as LiveTake;
  }, [drill, live]);
  const BAD = idx(p, 17);
  const near = s === 'detour' || s === 'back' || s === 'result' || s === 'after' || free;
  // (a passage opens on its first bar, the way in, so the whole of it stands in view from the count-in on)
  const at = near && s !== 'detour' ? null : (p?.bars[s === 'detour' ? BAD - 1 : idx(p, s === 'playing' ? 14 : STOP)]?.start ?? 0) + (s === 'detour' ? 0 : 2);
  // (after a run: the score opens on the bars the coach offers, tinted as the next take's bars are)
  const from = near ? BAD - 1 : 0;
  const to = near ? BAD : (p?.bars.length ?? 1) - 1;
  const small = s === 'detour' || s === 'back' || s === 'after' || free;
  const range = small ? tx('Bars 16–17', 'תיבות ⁨16–17⁩') : tx('Whole piece', 'כל היצירה');
  const toggle = <TakeToggle paused={false} lang={lang} onToggle={() => {}} className="pc-toggle" />;
  // paused, the one toggle stays where it is and says the strip's word: the same action, quiet (the filled button is the coach's)
  const again = (
    <Button size="sm" variant="tonal" className="k-tl-toggle" icon={<Icon k="play" size={16} />}>
      {tx('Again', 'שוב')}
    </Button>
  );
  // (the result of a take in his own time waits for him: there is nothing running to pause)
  const head = paused ? again : free && s !== 'free' ? null : toggle;
  /** The written notes of what is played (a passage: its two bars). */
  const part = drill ? drill.notes.length : (p?.notes.filter((n) => n.bar >= from && n.bar <= to).length ?? 1);
  // the take's own block keeps its place under the strip (path.css .pc-take / .pc-res): the score has one height in every state
  // (paused: the learner's own tempo stands on this line, as today; the drawing only)
  const stepper = (
    <bdi dir="ltr" className="pc-top-tempo">
      <span className="own-tempo pc-own-top">
        <span className="own-row">
          <span className="own-step" dir="ltr">
            <IconButton className="own-btn" icon={<Icon k="minus" size={14} />} label={tx('Slower', 'לאט יותר')} />
            <Tap className="own-bpm own-bpm-tap">♩84</Tap>
            <IconButton className="own-btn" icon={<Icon k="plus" size={14} />} label={tx('Faster', 'מהר יותר')} />
          </span>
        </span>
      </span>
    </bdi>
  );
  const slot = (
    <>
      <div className={`pc-take ${TF_KEEP}`} data-pm="slot">
        {live && (
          <div className="pm-play">
            {free ? (
              <div className="pm-free" style={{ width: '100%' }}>
                <p>
                  <b>{tx('Take your time', 'קחו את הזמן')}</b>
                  <small>{tx('No click. The score waits for you.', 'בלי קליק. התווים מחכים לכם.')}</small>
                </p>
                <TakeButton state={{ k: 'stop' }} lang={lang} size="sm" />
              </div>
            ) : (
              <TakeButton state={{ k: 'stop' }} lang={lang} />
            )}
          </div>
        )}
      </div>
      {!live && (
        <div className={`pc-res ${TF_KEEP}`} data-pm="strip">
          {s === 'after' ? <AfterStrip total={part} /> : free ? <FreeStrip total={part} /> : <Strip total={drill ? drill.notes.length : (p?.notes.length ?? 1)} />}
        </div>
      )}
    </>
  );
  return (
    <>
      <style>{CSS}</style>
      <div className="app with-side">
        {wk && (
          <div className="wm" data-pm="wm">
            <div className="wm-bar k-tap">
              <span className="wm-mini" aria-hidden="true" style={{ gridTemplateColumns: 'none' }}>
                {[1, 1, 0, 0].map((d, i) => (
                  <i key={i} className={d ? 'done' : i === 2 ? 'cur' : ''} style={{ flex: 1, ['--used' as string]: '55%' }} />
                ))}
              </span>
              <span className="wm-now">
                <b>{drillMode ? tx('Scales', 'סולמות') : tx('Repertoire', 'רפרטואר')}</b> <span>{tx('3 of 4', '3 מתוך 4')}</span>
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
              <TakeLine className={TF_KEEP} what={drill.title[lang]} {...(free ? {} : { bpm: s === 'after' ? 61 : 76, target: 96 })} toggle={head}>
                {free && <span className="pm-then">{tx('no tempo', 'בלי טמפו')}</span>}
              </TakeLine>
              <TakeStaff drill={drill} lang={lang} fingering live={heard} beat={paused ? (drill.meter || 4) * (s === 'eighth' ? 2.75 : 1.5) : -1} />
            </>
          ) : (
            p && (
              <>
                <div className={`pc-pausebar ${TF_KEEP}`}>{head}</div>
                <TakeLine className={`pc-task ${TF_KEEP}`} what={small ? tx('Where it broke', 'איפה שזה נשבר') : tx('Full run', 'ריצה מלאה')}>
                  <span dir={he ? 'rtl' : 'ltr'}>
                    {range} ·{' '}
                    {free ? (
                      tx('no tempo', 'בלי טמפו')
                    ) : paused ? (
                      <>
                        {stepper} <small dir="ltr">/ 112</small>
                      </>
                    ) : (
                      <bdi dir="ltr">
                        {`♩ = ${s === 'after' ? 61 : 84}`} <small>/ 112</small>
                      </bdi>
                    )}
                  </span>
                  {s === 'detour' && <span className="pm-then">
                      <BidiText text={tx('then your run again, bars 1–32, ♩84', 'אחר כך שוב הריצה שלכם, תיבות ⁨1–32⁩, ♩84')} />
                    </span>}
                </TakeLine>
                <ScoreView piece={p} lang={lang} part={{ from, to }} rangeFrom={from} rangeTo={to} marks={marks} cursorBeat={at} activeBar={s === 'free' ? BAD : at === null ? null : p.bars.findIndex((b) => b.start + b.beats > at)} focusKey={1} />
              </>
            )
          )}
          {slot}
        </main>
      </div>
    </>
  );
}
