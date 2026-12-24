// Dev-only MOCKUP (docs/SPEC-PIECE-PAUSE.md, owner 2026-12-24; nothing wired): the pause, the take in his own time and the results, on one
// strip. #/dev/pausemock?s=<state>&lang=he|en&m=drill (a drill: pause, after) &keys=0 (no piano on MIDI: no key marks) &theme=dark
//   pause (a break in the middle) · top (a break near the top) · free (his own time, running) · freebad, freeclean, freetwice (its results)
//   after (a finished take, the next one starts by itself) · wait (the same with the automatic start off) · result (a whole run, not clean)
//   range (a keyboard whose end keys are not known yet: asked once) · block (paused in a workout, the block's time is up)
//   detour, back (the coach's bars, and the way back) · stage 2: hand, toend, hear, tiny, mic
// The two buttons keep their places in both languages, as the keyboard does: the coach's offer at the left (the lowest key), the player's own
// way at the right (the highest key). The frame is the take's own (html[data-taking], .pc-practice.pc-fit, TakeLine, TakeToggle, ScoreView).
import { useEffect, useMemo, useState } from 'react';
import { libraryFor, loadLibraryPiece } from '../../content/classicalLibrary';
import { generate } from '../../engine/drills/generate';
import { families } from '../../engine/drills/plan';
import type { DrillSpec } from '../../engine/drills/types';
import type { LiveTake } from '../../engine/drills/liveGrade';
import type { NoteMark } from '../../engine/noteMarks';
import type { Piece } from '../../engine/piece/score';
import { barLine, errorsLine, ON_WITH_WORKOUT } from '../../engine/resultWords';
import { errorsAllowed } from '../../engine/verdict/bar';
import { BidiText } from '../BidiText';
import { Icon } from '../icons';
import { Button, IconButton, Tap } from '../kit';
import { ResultStrip } from '../kit/result';
import { TakeButton, TakeLine, TakeToggle, TF, TF_KEEP } from '../kit/exercise';
import { ScoreView } from '../ScoreView';
import { TakeStaff } from '../TakeStaff';
import '../../classical.css';

type S = 'pause' | 'top' | 'free' | 'freebad' | 'freeclean' | 'freetwice' | 'after' | 'wait' | 'result' | 'detour' | 'back' | 'hand' | 'toend' | 'hear' | 'tiny' | 'mic' | 'range' | 'block';
const FREE = ['free', 'freebad', 'freeclean', 'freetwice'];
const PAUSED = ['pause', 'top', 'hand', 'range', 'block'];
/** The take is of the coach's two bars. */
const SMALLS = [...FREE, 'after', 'wait', 'detour', 'back', 'tiny', 'mic'];
const q = new URLSearchParams(location.hash.split('?')[1] ?? '');
const he = q.get('lang') === 'he';
const lang = he ? 'he' : 'en';
const drillMode = q.get('m') === 'drill';
const s = (q.get('s') ?? 'pause') as S;
const SMALL = SMALLS.includes(s);
const KEYS = q.get('keys') !== '0' && s !== 'range';
const tx = (en: string, h: string) => (he ? h : en);

const CSS = `
.pm .pm-play { display: grid; place-items: center; height: 100%; }
.pm > .take-staff { flex: 1 1 0; min-height: 0; }
.pm .pm-strip .k-res-in { padding-block: var(--space-4); padding-inline: var(--space-9) var(--space-4); }
.pm-strip .k-res-m > p { display: flex; flex-wrap: wrap; align-items: baseline; gap: var(--space-1) var(--space-8); }
.pm-quiet { display: inline-flex; gap: var(--space-8); }
:root:root :is(.pm-quiet, .pm-hear) .k-btn { min-height: 0; height: auto; padding: 0; font-size: var(--fs-base); }
:root:root .pm-strip .k-res-acts { flex: none; flex-flow: row nowrap; align-items: stretch; gap: var(--space-5); max-width: none; height: 100%; direction: ltr; }
:root:root .pm-b { display: flex; flex-direction: column; justify-content: center; gap: var(--space-1); box-sizing: border-box; min-width: 0; margin: 0; padding: var(--space-2) var(--space-8); border: 0; border-radius: var(--radius-2xl); font: 600 var(--fs-xl)/var(--lh-tight) var(--font, inherit); text-align: center; text-wrap: balance; cursor: pointer; }
:root:root .pm-b > small { display: inline-flex; align-items: center; justify-content: center; gap: var(--space-3); font-size: var(--fs-base); font-weight: var(--fw-regular); }
.pm-b > small svg { flex: none; }
:root:root .pm-top { align-self: center; min-height: 0; height: auto; padding: var(--space-3); font-size: var(--fs-base); }
:root:root .pm-main { background: var(--accent); color: var(--accent-ink); }
:root:root .pm-strip .k-res-acts .pm-b { inline-size: 13rem; }
:root:root .pm-strip .k-res-acts .pm-b.pm-main { inline-size: 18rem; }
:root:root .pm-b:not(.pm-main) { background: transparent; color: var(--ink-soft); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ink) 32%, transparent); }
/* (nothing to clear in the middle of a take) */
.pm[data-pause-mock='free'] .ml-clear { display: none; }
.pm-free { display: flex; align-items: center; justify-content: space-between; gap: var(--space-8); height: 100%; box-sizing: border-box; padding-inline: var(--space-9) var(--space-4); border-radius: var(--radius-3xl); background: var(--card-2); }
.pm-free > p { margin: 0; display: grid; gap: var(--space-1); }
.pm-free b { font-size: var(--fs-result); font-weight: var(--fw-semibold); line-height: var(--lh-tight); }
.pm-free small { font-size: var(--fs-base); color: var(--ink-soft); }
:root:root .pm-strip.pm-next .k-res-acts .k-res-next { margin: 0; inline-size: 21rem; }
:root:root .pm-strip.pm-next .k-res-acts .pm-b { inline-size: 11rem; }
.pm-gap { inline-size: 13rem; }
.pm-then { color: var(--ink-soft); font-size: var(--fs-sm); white-space: nowrap; }
@media (max-width: 1023px) {
  /* a phone: the strip comes over the score's foot, the score itself keeps its size and place */
  html[data-taking] .pc-practice.pc-fit.pm > .pc-take { display: grid; height: 3.5rem; }
  html[data-taking] .pc-practice.pc-fit.pm > .pc-res { position: absolute; inset-inline: 0; inset-block-end: 0; z-index: 5; margin: 0; }
  .pm .pm-strip .k-res-in { gap: var(--space-5); padding: var(--space-5); box-shadow: var(--shadow-pop); }
  :root:root .pm-strip .k-res-say { flex: 1 1 100%; }
  :root:root .pm-strip .k-res-acts { flex: 0 0 100%; flex-flow: row wrap; height: auto; gap: var(--space-3) var(--space-4); }
  :root:root .pm-strip .k-res-acts .pm-b, :root:root .pm-strip .k-res-acts .pm-b.pm-main { flex: 1 1 0; inline-size: auto; min-height: 3.6rem; padding: var(--space-3); font-size: var(--fs-lg); }
  :root:root .pm-strip.pm-next .k-res-acts .k-res-next { flex: 1.15 1 0; inline-size: auto; min-width: 0; min-height: 0; padding: var(--space-3) var(--space-4); gap: var(--space-3); }
  :root:root .pm-strip.pm-next .k-res-acts .pm-b { flex: 1 1 0; inline-size: auto; min-width: 0; }
  :root:root .pm-strip.pm-next .k-res-acts .pm-b > small { gap: var(--space-2); font-size: var(--fs-sm); white-space: nowrap; }
  .pm-strip.pm-next .pm-b > small svg { inline-size: 30px; }
  .pm-next .k-res-nt > b > * { display: block; }
  .pm-next .k-res-ring { zoom: 0.68; }
  .pm-next :is(.pm-sep, .pm-now) { display: none !important; }
  :root:root .pm-top { flex: 0 0 100%; text-align: end; justify-content: flex-end; padding: 0 var(--space-3); }
  .pm-gap { display: none; }
  .pm-then { white-space: normal; }
  .pm-free { padding-block: var(--space-2); }
  .pm-free b { font-size: var(--fs-lg); }
  .pm-free small { display: none; }
}
`;

/** The place in the piece as played (its repeats written out) of a printed bar. */
const idx = (p: Piece | null, bar: number) => Math.max(0, p?.bars.findIndex((b) => b.number === String(bar)) ?? 0);
/** Where the pause stopped, in printed bars. */
const STOP = s === 'top' ? 3 : 17;

function useMinuet(): Piece | null {
  const [p, setP] = useState<Piece | null>(null);
  useEffect(() => {
    if (drillMode) return;
    void loadLibraryPiece(libraryFor('piano').find((x) => x.id === 'minuet-g-anh114')!, lang).then(setP);
  }, []);
  return p;
}

const OWN = tx('In my own time', 'בזמן שלי');
const quiet = (word: string, icon?: boolean) => (
  <Button size="sm" variant="ghost" icon={icon ? <Icon k="speaker" size={14} /> : undefined}>
    {word}
  </Button>
);
/** The key that presses the button: a small keyboard with its end key filled, and its name (so it needs no legend). */
function KeyMark({ end }: { end: 'low' | 'high' }) {
  const x = end === 'low' ? 1 : 25;
  return (
    <>
      <svg width="40" height="17.5" viewBox="0 0 32 14" aria-hidden="true">
        <rect x={x} y="1" width="6" height="12" fill="currentColor" />
        <path d="M1 1h30v12H1zM7 1v12M13 1v12M19 1v12M25 1v12" fill="none" stroke="currentColor" strokeWidth="1.2" />
      </svg>
      {end === 'low' ? tx('Lowest key', 'הקליד הנמוך') : tx('Highest key', 'הקליד הגבוה')}
    </>
  );
}
/** One of the two: `low` the coach's offer (left), `high` the player's own way (right); `main`: the filled one. */
const Big = ({ end, word, main, keys = true }: { end: 'low' | 'high'; word: string; main?: boolean; keys?: boolean }) => (
  <Tap className={`pm-b${main ? ' pm-main' : ''}`} data-pm={end} dir={he ? 'rtl' : 'ltr'}>
    <span>
      <BidiText text={word} />
    </span>
    {KEYS && keys && (
      <small>
        <KeyMark end={end} />
      </small>
    )}
  </Tap>
);
const PLACE = drillMode ? { en: 'bar 3', he: 'תיבה 3' } : { en: 'bar 17', he: 'תיבה 17' };
const WAY_IN = tx('Bar 17 and the way into it', 'תיבה 17 והמעבר אליה');
/** The countdown's ring as the kit draws it, standing still. */
const Ring = () => (
  <span className="k-res-ring" style={{ ['--k-left' as string]: 0.6 }} aria-hidden="true">
    <b>3</b>
  </span>
);
const BARS = { en: 'Bars 16–17', he: 'תיבות ⁨16–17⁩' };
const CLICK = tx('With the click, ♩61', 'עם הקליק, ♩61');
const AGAIN = tx('Again, in my own time', 'שוב, בזמן שלי');

/** The strip of each state. */
function Strip({ total }: { total: number }) {
  const cls = `pm-strip ${TF_KEEP}`;
  const two = errorsLine({ wrong: 2, total }, 0)?.[lang];
  if (PAUSED.includes(s)) {
    const words = (
      <>
        <span>{tx('Paused', 'בהשהיה')}</span>
        <span className="pm-quiet">
          {quiet(tx('Listen', 'להקשיב'), true)}
          {quiet(OWN)}
          {s === 'block' ? null : quiet(tx('End session', 'לסיים את התרגול'))}
        </span>
      </>
    );
    const offer = s === 'block' ? ON_WITH_WORKOUT.what[lang] : s === 'hand' ? tx('Left hand alone, bars 16–17', 'יד שמאל לבד, תיבות ⁨16–17⁩') : drillMode ? tx('A little slower, ♩72', 'קצת יותר לאט, ♩72') : s === 'top' ? tx('Bar 3 and the way into it', 'תיבה 3 והמעבר אליה') : WAY_IN;
    const fact = s === 'block' ? tx('This part’s time is up. Your run can still finish.', 'הזמן של החלק הזה נגמר. אפשר עוד לסיים את הריצה.') : s === 'range' ? tx('To use the piano here, press your highest key, then your lowest', 'כדי לבחור מהפסנתר: לחצו על הקליד הכי גבוה, ואז על הכי נמוך') : s === 'hand' ? tx('The slips are in the left hand', 'הטעויות ביד שמאל') : s === 'top' || drillMode ? null : tx('Furthest: bar 21', 'הכי רחוק: תיבה 21');
    const mid = s !== 'top' && !drillMode;
    return (
      <ResultStrip className={cls} lang={lang} verdict="void" line={words} count={fact}>
        <Big end="low" main word={offer} />
        <Big end="high" word={mid ? tx('Again from bar 13', 'שוב מתיבה 13') : drillMode ? tx('Again', 'שוב') : tx('Again from the top', 'שוב מההתחלה')} />
        {mid && (
          <Button size="sm" variant="ghost" className="pm-top">
            {tx('From the top', 'מההתחלה')}
          </Button>
        )}
      </ResultStrip>
    );
  }
  if (s === 'after' || s === 'mic') {
    // the countdown: the coach's take starts by itself; the highest key is his own way here too, any other key starts it now
    const mic = s === 'mic';
    return (
      <ResultStrip
        className={`${cls} pm-next`}
        lang={lang}
        verdict={mic ? 'clean' : 'almost'}
        line={mic ? tx('The tempo goes up', 'הטמפו עולה') : barLine(PLACE, 2)[lang]}
        count={mic ? tx('2 notes were not heard clearly: left black, not counted', '2 צלילים לא נשמעו ברור: נשארו שחורים ולא נספרו') : errorsLine({ wrong: 2, total })?.[lang]}
      >
        <Tap className="k-res-next k-res-auto" data-pm="low" dir={he ? 'rtl' : 'ltr'}>
          <span className="k-res-nt">
            <small>{tx('Next', 'הבא')}</small>
            <b>
              <span style={{ whiteSpace: 'nowrap' }}>
                <BidiText text={drillMode ? tx('Again', 'שוב') : BARS[lang]} />
              </span>
              <span className="pm-sep"> · </span>
              <bdi dir="ltr" style={{ whiteSpace: 'nowrap' }}>{`♩ ${mic ? 64 : 61}`}</bdi>
            </b>
            <span>
              {tx('Starts by itself.', 'מתחיל לבד.')}
              <span className="pm-now"> {mic || !KEYS ? tx('Tap: now', 'הקשה כאן: עכשיו') : tx('Other keys: now', 'שאר הקלידים: עכשיו')}</span>
            </span>
          </span>
          <Ring />
        </Tap>
        <Big end="high" word={OWN} keys={!mic} />
      </ResultStrip>
    );
  }
  if (s === 'wait')
    return (
      <ResultStrip className={cls} lang={lang} verdict="almost" line={barLine(PLACE, 2)[lang]} count={two} note={<span className="pm-hear">{quiet(tx('Automatic start: off', 'התחלה אוטומטית: כבויה'))}</span>}>
        <Big end="low" main word={`${BARS[lang]}, ♩61`} />
        <Big end="high" word={OWN} />
      </ResultStrip>
    );
  if (s === 'result')
    return (
      <ResultStrip className={cls} lang={lang} verdict="not" line={barLine(PLACE, 2)[lang]} count={errorsLine({ wrong: errorsAllowed(total) + 2, total }, 0)?.[lang]} note={<span className="pm-hear">{quiet(OWN)}</span>}>
        <Big end="low" main word={WAY_IN} />
        <Big end="high" word={tx('The whole piece again', 'שוב כל היצירה')} />
      </ResultStrip>
    );
  if (s === 'back')
    return (
      <ResultStrip className={cls} lang={lang} verdict="clean" line={WAY_IN}>
        {/* (alone, the button keeps its side: the offer's place stays empty) */}
        {he && <i className="pm-gap" />}
        <Big end="high" main word={tx('My run, from bar 13', 'הריצה שלי, מתיבה 13')} />
      </ResultStrip>
    );
  if (s === 'toend')
    return (
      <ResultStrip className={cls} lang={lang} verdict="void" line={tx('You played to the end', 'ניגנתם עד הסוף')} count={tx('To look at: bars 15, 17 and 19', 'לחזור אל: תיבות 15, 17, 19')} note={<span className="pm-hear">{quiet(tx('Hear my run', 'לשמוע את הריצה שלי'), true)}</span>}>
        <Big end="low" main word={WAY_IN} />
        <Big end="high" word={tx('To the end again', 'שוב עד הסוף')} />
      </ResultStrip>
    );
  // a take in his own time: what was right, his own pace, where he stopped. His own time again is the filled one, always; the click is offered.
  const bad = s === 'freebad';
  const pace = tx('about ♩70', 'בערך ♩70');
  return (
    <ResultStrip
      className={cls}
      lang={lang}
      verdict={bad ? 'almost' : 'clean'}
      line={bad ? barLine(PLACE, 2)[lang] : tx('All the notes, in your own time', 'כל הצלילים, בזמן שלכם')}
      count={bad ? [two, pace, tx('a stop before bar 17', 'עצירה לפני תיבה 17')].join(' · ') : s === 'freetwice' ? tx('Clean twice, at about ♩70', 'נקי פעמיים, בערך ב־♩70') : [pace, tx('no stops', 'בלי עצירות')].join(' · ')}
    >
      <Big end="low" word={CLICK} />
      <Big end="high" main word={AGAIN} />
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
  const live = ['detour', 'free', 'hear', 'tiny'].includes(s);
  const free = FREE.includes(s);
  const marks = useMemo<Map<number, NoteMark> | undefined>(() => {
    if (!p || s === 'detour' || s === 'hear' || s === 'tiny') return undefined;
    const BAD = idx(p, 17);
    // (a take of the passage: its own two bars carry the marks, the clean detour's too)
    const small = SMALL;
    const whole = s === 'result' || s === 'toend';
    const upto = whole ? p.bars.length : small ? (s === 'free' ? BAD - 1 : BAD) : idx(p, STOP);
    const at = whole || ['after', 'wait', 'freebad'].includes(s) ? BAD : small ? -1 : upto;
    const m = new Map<number, NoteMark>();
    let left = 2;
    p.notes.forEach((n, i) => {
      if (n.bar > upto || (small && n.bar < BAD - 1)) return;
      // (the microphone was not sure of two notes: no mark, no error)
      if (s === 'mic' && n.bar === BAD && i % 3 === 1) return;
      // (one hand: its last note before the bar line and its first after it)
      const wrong = s === 'hand' ? n.hand === 'L' && (n.bar === BAD || (n.bar === BAD - 1 && p.notes[i + 1]?.bar !== n.bar && !p.notes.some((x, k) => k > i && x.bar === n.bar && x.hand === 'L'))) : n.bar === at && left > 0 && (n.hand === 'L' || left === 1);
      if (wrong) left--;
      m.set(i, wrong ? 'wrong' : 'ok');
    });
    // (the other slips of the finished run: the first right-hand note of some bars)
    if (s === 'toend') for (const b of [BAD - 2, BAD + 2]) m.set(p.notes.findIndex((n) => n.bar === b && n.hand === 'R'), 'wrong');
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
    if (!drill || live) return null;
    const bpb = drill.meter || 4;
    const done = !paused;
    const until = done ? Infinity : bpb * 1.5;
    const bad = done ? 2 : 0;
    let left = done ? 2 : 1;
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
  const near = SMALL || s === 'result' || s === 'toend' || s === 'pause' || s === 'hand' || s === 'range' || s === 'block';
  // (a passage opens on its first bar, the way in, so the whole of it stands in view from the count-in on)
  const cur = s === 'detour' ? BAD - 1 : s === 'hear' ? BAD + 1 : s === 'tiny' ? BAD : null;
  const at = cur === null ? null : (p?.bars[cur]?.start ?? 0) + (s === 'detour' ? 0 : s === 'tiny' ? 1 : 2);
  // (the coach's bars are tinted: what the offer is stands on the score)
  const from = s === 'tiny' ? BAD : near ? BAD - 1 : s === 'top' ? 1 : 0;
  const to = near ? BAD : s === 'top' ? 2 : (p?.bars.length ?? 1) - 1;
  const small = SMALL;
  const range = s === 'tiny' ? tx('Bar 17', 'תיבה 17') : small ? BARS[lang] : tx('Whole piece', 'כל היצירה');
  const toggle = <TakeToggle paused={false} lang={lang} onToggle={() => {}} className="pc-toggle" />;
  // (while the strip waits there is nothing running to pause, and "Again" is said in one place only: on the strip)
  const head = (live && s !== 'hear') || s === 'after' || s === 'mic' ? toggle : null;
  /** The written notes of what is played (a passage: its two bars). */
  const part = drill ? drill.notes.length : (p?.notes.filter((n) => s === 'result' || (n.bar >= from && n.bar <= to)).length ?? 1);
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
            {free || s === 'hear' ? (
              <div className="pm-free" style={{ width: '100%' }}>
                <p>
                  <b>{s === 'hear' ? tx('Your run, as you played it', 'הריצה שלכם, כמו שניגנתם') : tx('Take your time', 'קחו את הזמן')}</b>
                  <small>{s === 'hear' ? tx('Just listen. No marks.', 'רק להקשיב. בלי סימונים.') : tx('No click. The score waits for you.', 'בלי קליק. התווים מחכים לכם.')}</small>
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
          <Strip total={part} />
        </div>
      )}
    </>
  );
  return (
    <>
      <style>{CSS}</style>
      <div className="app with-side">
        {s === 'block' && (
          <div className="wm" data-pm="wm">
            <div className="wm-bar k-tap">
              <span className="wm-mini" aria-hidden="true" style={{ gridTemplateColumns: 'none' }}>
                {[1, 1, 0, 0].map((d, i) => (
                  <i key={i} className={d ? 'done' : i === 2 ? 'cur' : ''} style={{ flex: 1, ['--used' as string]: '100%' }} />
                ))}
              </span>
              <span className="wm-now">
                <b>{tx('Repertoire', 'רפרטואר')}</b> <span>{tx('3 of 4', '3 מתוך 4')}</span>
              </span>
              <span className="wm-time" dir="ltr">
                0:00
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
              <TakeStaff drill={drill} lang={lang} fingering live={heard} beat={paused ? (drill.meter || 4) * 1.5 : -1} />
            </>
          ) : (
            p && (
              <>
                <div className={`pc-pausebar ${TF_KEEP}`}>{head}</div>
                <TakeLine className={`pc-task ${TF_KEEP}`} what={s === 'tiny' ? tx('One bar at the target', 'תיבה אחת בטמפו היעד') : s === 'hear' ? tx('Your run', 'הריצה שלכם') : s === 'toend' ? tx('To the end', 'עד הסוף') : small ? tx('Where it broke', 'איפה שזה נשבר') : tx('Full run', 'ריצה מלאה')}>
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
                        {`♩ = ${s === 'tiny' ? 112 : ['after', 'wait', 'mic'].includes(s) ? 61 : 84}`} <small>/ 112</small>
                      </bdi>
                    )}
                  </span>
                  {s === 'detour' && <span className="pm-then">
                      <BidiText text={tx('then your run again, from bar 13, ♩84', 'אחר כך שוב הריצה שלכם, מתיבה 13, ♩84')} />
                    </span>}
                </TakeLine>
                <ScoreView piece={p} lang={lang} part={{ from, to }} rangeFrom={from} rangeTo={to} marks={marks} cursorBeat={at} activeBar={paused ? idx(p, STOP) : s === 'free' ? BAD : at === null ? null : p.bars.findIndex((b) => b.start + b.beats > at)} focusKey={1} />
              </>
            )
          )}
          {slot}
        </main>
      </div>
    </>
  );
}
