// The result strip (owner-approved 2026-12-23, docs/mockups/result-strip-2026-12-23, variant A): the ONE place that says how a take
// went and what comes next, in every module. It stands at the bottom, in the place of the take's Play / Stop block, so the music does
// not move when it comes or goes. The verdict in one word (icon and colour with it), one line, how many notes went wrong; beside it
// what is asked next, and how it starts. Styles: src/kit.css `k-res*`. The words come from engine/resultWords.ts.

import { useEffect, useRef, type ReactNode } from 'react';
import { askText, NO_CLICK, VERDICT_WORDS, type NextAsk, type ResultVerdict } from '../../engine/resultWords';
import { useGoOn } from '../anyNote';
import { BidiText } from '../BidiText';

type Lang = 'he' | 'en';
type Data = Record<`data-${string}`, string | number | undefined>;

/** What the learner plays on: which press means "now". 'mic': heard by the microphone (a played note never counts). */
export type ResultInput = 'keys' | 'strings' | 'drums' | 'mic';

export interface ResultNext {
  /** What is asked next; null: only how to go on. */
  ask: NextAsk | null;
  /** 'auto': the next take starts by itself; 'wait': it waits for the learner; 'paused': held by Pause. */
  how: 'auto' | 'wait' | 'paused';
  input: ResultInput;
  /** Go on now (a key, the pedal, a tap on the card). */
  onGo: () => void;
  /** 'auto': the time left until the start, and of how much (ms; engine/startClock.ts). */
  clock?: (now: number) => { left: number; total: number } | null;
  /** 'wait': the button's word where it is not "Next" ("Whole item"). */
  label?: string;
}

/** Longer than this, the words take a smaller size: two lines then stand inside the strip's height. */
const LONG_ASK = 24;
const LONG_LINE = 56;
/** A small line this long takes two rows: the line over it steps down earlier, so both stay inside the strip (played run 2026-12-24). */
const LONG_COUNT = 44;

const TX = {
  next: { en: 'Next', he: 'הבא' },
  auto: { en: 'Starts by itself.', he: 'מתחיל לבד.' },
  now: {
    keys: { en: 'Any key: now', he: 'כל קליד: עכשיו' },
    strings: { en: 'Any note: now', he: 'כל צליל: עכשיו' },
    drums: { en: 'Any pad: now', he: 'כל פד: עכשיו' },
    mic: { en: 'Tap: now', he: 'הקשה כאן: עכשיו' },
  },
  /** (then the button's own word: "Any key, the pedal or Next") */
  wait: {
    keys: { en: 'Any key, the pedal or', he: 'כל קליד, הדוושה או' },
    strings: { en: 'Any note or', he: 'כל צליל או' },
    drums: { en: 'Any pad or', he: 'כל פד או' },
    mic: null,
  },
  time: { en: 'Take your time', he: 'קחו את הזמן' },
  paused: { en: 'Paused', he: 'בהשהיה' },
} as const;

/** The verdict's mark: a check, a dash, a turn back — its shape says it without its colour. */
function VerdictMark({ v }: { v: Exclude<ResultVerdict, 'void'> }) {
  return (
    <svg className="k-res-i" viewBox="0 0 38 38" aria-hidden="true">
      <circle cx="19" cy="19" r="18" />
      <path d={v === 'clean' ? 'M11 20l5.5 5.5L27.5 14' : v === 'almost' ? 'M11.5 19h15' : 'M12 24a8.5 8.5 0 1 0 1-10M12 9v6h6'} />
    </svg>
  );
}

/** The ring that empties and its number: the real time left. */
function Countdown({ clock }: { clock: NonNullable<ResultNext['clock']> }) {
  const ref = useRef<HTMLSpanElement>(null);
  const read = useRef(clock);
  read.current = clock;
  useEffect(() => {
    const show = () => {
      const c = read.current(performance.now());
      const el = ref.current;
      if (!el || !c) return;
      el.style.setProperty('--k-left', String(Math.min(1, c.left / c.total)));
      // (never 0 on screen: the take that begins takes the strip away)
      const n = String(Math.max(1, Math.ceil(c.left / 1000)));
      if (el.firstElementChild && el.firstElementChild.textContent !== n) el.firstElementChild.textContent = n;
    };
    show();
    const id = window.setInterval(show, 100);
    return () => window.clearInterval(id);
  }, []);
  return (
    <span className="k-res-ring" ref={ref} aria-hidden="true" data-result-count="1">
      <b />
    </span>
  );
}

function NextCard({ next, lang }: { next: ResultNext; lang: Lang }) {
  const { ask, how, input } = next;
  // the one listener of a result: a key or the pedal counts after 1.2 s of quiet, never the tail of the take (ui/anyNote.tsx)
  useGoOn(how !== 'paused', next.onGo, input !== 'mic');
  const hint = how === 'paused' ? TX.paused[lang] : how === 'wait' ? (TX.wait[input] ? `${TX.wait[input][lang]} ${next.label ?? TX.next[lang]}` : TX.time[lang]) : `${TX.auto[lang]} ${TX.now[input][lang]}`;
  return (
    <button type="button" className={`k-res-next k-res-${how}`} onClick={next.onGo} aria-label={[TX.next[lang], ask ? askText(ask, lang) : '', hint].filter(Boolean).join('. ')} data-result-next={how} data-result-input={input}>
      <span className="k-res-nt">
        <small>{TX.next[lang]}</small>
        {ask && (
          <b data-result-ask="1" className={ask.what[lang].length > LONG_ASK ? 'k-res-long' : undefined}>
            <BidiText text={ask.what[lang]} />
            {(ask.noClick || ask.bpm) && ' · '}
            {ask.noClick ? NO_CLICK[lang] : ask.bpm ? <bdi dir="ltr" style={{ whiteSpace: 'nowrap' }}>{`${ask.unit} ${ask.bpm}`}</bdi> : null}
          </b>
        )}
        <span>{hint}</span>
      </span>
      {how === 'auto' && next.clock && <Countdown clock={next.clock} />}
      {how === 'wait' && <span className="k-res-go">{next.label ?? TX.next[lang]}</span>}
    </button>
  );
}

/** The strip. `verdict` 'void': no word (a take that does not count, a brief before the first take). `children`: the small
 *  secondary actions (Again, Why?, Listen to bar 3). */
export function ResultStrip({ lang, verdict, line, count, note, next, children, className, ...data }: { lang: Lang; verdict: ResultVerdict; /** The one line: the first thing to fix, or what was good. */ line?: ReactNode; /** How many notes went wrong. */ count?: string | null; /** One more fact beside the count: why it is slower, what the take earned. */ note?: ReactNode; next?: ResultNext | null; children?: ReactNode; className?: string } & Data) {
  return (
    <section className={`k-res k-res-${verdict}${className ? ` ${className}` : ''}`} data-result={verdict} {...data}>
      <div className="k-res-in">
        <div className="k-res-say" role="status" aria-live="polite">
          {verdict !== 'void' && (
            <strong className="k-res-v">
              <VerdictMark v={verdict} />
              {VERDICT_WORDS[verdict][lang]}
            </strong>
          )}
          <div className="k-res-m">
            {line && <p data-result-line="1" className={typeof line === 'string' && line.length > (typeof count === 'string' && count.length > LONG_COUNT ? LONG_ASK : LONG_LINE) ? 'k-res-long' : undefined}>{typeof line === 'string' ? <BidiText text={line} /> : line}</p>}
            {(count || note) && (
              <small data-result-count-line={count ? '1' : undefined}>
                {count && <BidiText text={count} />}
                {count && note ? '. ' : null}
                {typeof note === 'string' ? <BidiText text={note} /> : note}
              </small>
            )}
          </div>
        </div>
        {children && <div className="k-res-acts">{children}</div>}
        {next && <NextCard next={next} lang={lang} />}
      </div>
    </section>
  );
}
