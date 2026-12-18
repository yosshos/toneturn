// Input latency calibration (owner, 2026-11-07): play along with 16 clicks on the input you use — tap the screen,
// press a MIDI key, or clap / pluck into the microphone. The median offset after 4 warm-up clicks is saved for that
// input and removed from every timing judgement (rhythm, Highway, drills). An unsteady take is not saved.

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { HABIT_MS, latencyFrom, splitLatency, type LatencyResult, type LatencySource } from '../engine/latency';
import { MT } from '../i18n/measureText';
import { piano, tts } from './services';
import { speakTake } from '../speech/takeSpeech';
import { SpeechProgress } from '../speech/speechProgress';
import { speechWithCap } from '../engine/piece/between';
import { recordHold } from '../speech/evidenceRing';
import { midi } from '../speech/midi';
import { BrowserPitchCapture } from '../speech/pitchCapture';
import { listenLoop } from './listenLoop';
import { Icon } from './icons';
import { LONG_DELAY_MS, plausibleLatency, type LatencyRoutes } from '../engine/latencyRoute';
import { recordSettingsCalibration } from './latencyGate';
import { inputSource } from '../speech/inputSource';

type Lang = 'he' | 'en';
const T = {
  en: {
    title: 'Timing calibration',
    intro: 'Every device adds a small delay between what you play and when the app hears it. Play along with the clicks on the input you use, and the app removes that delay — so you are never marked late when you were on time.',
    src: { tap: 'Screen tap', midi: 'MIDI keyboard', mic: 'Microphone' } as Record<LatencySource, string>,
    how: { tap: 'Tap the pad on every click.', midi: 'Press any key on every click.', mic: 'Clap, or pluck one note, on every click.' } as Record<LatencySource, string>,
    start: 'Start (16 clicks)',
    listening: 'Play along… the first 4 clicks are a warm-up',
    saved: 'Saved',
    unsteady: 'Not steady enough to trust — try again, right on the click.',
    none: 'Not enough hits were heard — try again.',
    noMidi: 'No MIDI keyboard connected.',
    current: 'Current delay',
    reset: 'Reset',
    spread: 'spread',
    notSet: 'not calibrated',
    implausible: 'That delay is not possible on a real device. Check that the app hears this input, then try again.',
    long: 'A long delay: wireless headphones or speakers add one. Wired audio gives steadier timing.',
  },
  he: {
    title: 'כיול תזמון',
    intro: 'כל מכשיר מוסיף השהיה קטנה בין מה שמנגנים לרגע שהאפליקציה שומעת. נגנו יחד עם הקליקים בקלט שבו אתם משתמשים, והאפליקציה תנכה את ההשהיה — כך לא תסומנו כמאחרים כשהייתם בזמן.',
    src: { tap: 'הקשה על המסך', midi: 'מקלדת MIDI', mic: 'מיקרופון' } as Record<LatencySource, string>,
    how: { tap: 'הקישו על המשטח בכל קליק.', midi: 'לחצו על קליד כלשהו בכל קליק.', mic: 'מחאו כף, או פרטו צליל אחד, בכל קליק.' } as Record<LatencySource, string>,
    start: 'להתחיל (16 קליקים)',
    listening: 'נגנו יחד… 4 הקליקים הראשונים הם חימום',
    saved: 'נשמר',
    unsteady: 'לא יציב מספיק כדי לסמוך עליו — נסו שוב, בדיוק על הקליק.',
    none: 'לא נשמעו מספיק הקשות — נסו שוב.',
    noMidi: 'אין מקלדת MIDI מחוברת.',
    current: 'ההשהיה הנוכחית',
    reset: 'איפוס',
    spread: 'פיזור',
    notSet: 'לא כויל',
    implausible: 'השהיה כזאת לא אפשרית במכשיר אמיתי. בדקו שהאפליקציה שומעת את הקלט הזה, ונסו שוב.',
    long: 'השהיה ארוכה: אוזניות או רמקול אלחוטיים מוסיפים אותה. חיבור חוטי נותן תזמון יציב יותר.',
  },
};

const BPM = 90;
const N = 16;

export interface LatencyValues {
  tapLatencyMs?: number;
  midiLatencyMs?: number;
  micLatencyMs?: number;
  /** MEASUREMENT-AUDIT B6: the player's habit on MIDI (reported, not removed). */
  midiBiasMs?: number;
  /** ZOOMOUT-B: the route records (engine/latencyRoute.ts), written with a calibration. */
  latencyRoutes?: LatencyRoutes;
}
const KEY: Record<LatencySource, keyof LatencyValues> = { tap: 'tapLatencyMs', midi: 'midiLatencyMs', mic: 'micLatencyMs' };

/** One play-along run on an input (shared by the Settings card and the take's gate): the state, the beat, the result. */
export function useLatencyRun(src: LatencySource, onOk: (deviceMs: number, biasMs: number | null, r: LatencyResult) => void) {
  const [state, setState] = useState<'idle' | 'run' | 'done' | 'unsteady' | 'none' | 'implausible'>('idle');
  const [beat, setBeat] = useState(-1);
  const [res, setRes] = useState<LatencyResult | null>(null);
  const [bias, setBias] = useState<number | null>(null);
  const onsets = useRef<number[]>([]);
  const ac = useRef<AbortController | null>(null);
  useEffect(() => () => ac.current?.abort(), []);

  const run = async () => {
    await piano.unlock();
    onsets.current = [];
    setRes(null);
    setState('run');
    const abort = new AbortController();
    ac.current = abort;
    const b = 60 / BPM;
    const tl = { clicks: Array.from({ length: N }, (_, i) => ({ t: i * b, accent: i % 4 === 0 })), wood: [], responseAt: 0, responseEnd: (N + 0.5) * b };
    let off: (() => void) | null = null;
    const mic = new AbortController();
    if (src === 'midi') off = midi.onNote((_m, on, at) => on && onsets.current.push(at));
    if (src === 'mic') {
      let floor = 1;
      let last = -1e9;
      let prev = 0;
      void listenLoop(new BrowserPitchCapture(), mic.signal, (f) => {
        const now = performance.now();
        floor = Math.min(floor * 1.02 + 0.0005, Math.max(0.002, f.rms));
        if (f.rms > Math.max(0.02, floor * 3) && f.rms > prev * 1.5 && now - last > 200) {
          onsets.current.push(now);
          last = now;
        }
        prev = f.rms;
      });
    }
    try {
      const first = await piano.playTimeline(tl, abort.signal, (i) => setBeat(i));
      const r = latencyFrom(first, onsets.current, BPM, 4);
      if (!r) setState('none');
      else {
        setRes(r);
        if (r.ok) {
          // B6: on MIDI with a reported output time, the device part and the player's habit are told apart.
          const sp = splitLatency(r.ms, src, (piano.latencyInfo().outputMs ?? 0) > 0);
          // ZOOMOUT-B: a delay no real device has (a missed click, the wrong input) is never saved.
          if (!plausibleLatency(sp.deviceMs, src)) setState('implausible');
          else {
            setBias(sp.biasMs);
            onOk(sp.deviceMs, sp.biasMs, r);
            setState('done');
          }
        } else setState('unsteady');
      }
    } catch {
      setState('idle');
    } finally {
      off?.();
      mic.abort();
      setBeat(-1);
    }
  };
  const tap = (e: React.PointerEvent) => {
    e.preventDefault();
    if (src === 'tap') onsets.current.push(e.timeStamp);
  };
  const reset = () => (setState('idle'), setRes(null));
  return { state, beat, res, bias, run, tap, reset };
}

export function LatencyCalibrate({ lang, values, onSave, sources = ['tap', 'midi', 'mic'], initial }: { lang: Lang; values: LatencyValues; onSave: (p: LatencyValues) => void; sources?: LatencySource[]; initial?: LatencySource }) {
  const tx = T[lang];
  const [src, setSrc] = useState<LatencySource>(initial ?? (midi.devices.length && sources.includes('midi') ? 'midi' : sources[0]));
  const { state, beat, res, bias, run, tap, reset } = useLatencyRun(src, (deviceMs, biasMs) => {
    // ZOOMOUT-B: the calibration counts for the route in use (input x output), so a take does not ask again.
    const routes = recordSettingsCalibration(src, src === 'midi' ? inputSource('keys').device : null, deviceMs);
    onSave({ [KEY[src]]: deviceMs, ...(src === 'midi' ? { midiBiasMs: biasMs ?? undefined } : {}), ...(routes ? { latencyRoutes: routes } : {}) });
  });
  const cur = values[KEY[src]];
  return (
    <section className="latency-cal card set-card" data-latency={src}>
      <h2>{tx.title}</h2>
      <p className="field-hint">{tx.intro}</p>
      <div className="chips" role="radiogroup">
        {sources.map((x) => (
          <button key={x} role="radio" aria-checked={src === x} className={`chip ${src === x ? 'on' : ''}`} disabled={state === 'run'} onClick={() => (setSrc(x), reset())} data-lat-src={x}>
            {tx.src[x]}
          </button>
        ))}
      </div>
      <p className="lat-current">
        {tx.current}: <b dir="ltr">{cur === undefined ? tx.notSet : `${cur} ms`}</b>
        {cur !== undefined && (
          <button className="link" onClick={() => onSave({ [KEY[src]]: undefined })}>
            {tx.reset}
          </button>
        )}
      </p>
      {src === 'midi' && !midi.devices.length && <p className="field-hint warn">{tx.noMidi}</p>}
      <p>{tx.how[src]}</p>
      {state === 'run' ? (
        <>
          <p className="field-hint" aria-live="polite">
            {tx.listening}
          </p>
          <button
            className={`tap-pad lat-pad ${beat >= 0 && beat < 4 ? 'warm' : ''} ${beat % 2 ? 'odd' : ''}`}
            onPointerDown={tap}
            data-lat-pad="1"
          >
            {beat >= 0 ? beat + 1 : '·'}
          </button>
        </>
      ) : (
        <button className="btn primary" onClick={() => void run()} disabled={src === 'midi' && !midi.devices.length} data-lat-start="1">
          <Icon k="play" /> {tx.start}
        </button>
      )}
      {res && (
        <p className={`lat-result ${state}`} aria-live="polite">
          {state === 'done' ? `✓ ${tx.saved}: ` : ''}
          <b dir="ltr">{state === 'done' && bias !== null ? `${res.ms - bias} ms` : `${res.ms} ms`}</b> · {tx.spread} <span dir="ltr">±{res.sd} ms</span>
          {state === 'unsteady' && <span className="field-hint warn"> — {tx.unsteady}</span>}
        </p>
      )}
      {state === 'done' && bias !== null && (
        <p className="lat-habit" data-lat-habit={bias}>
          {(Math.abs(bias) < HABIT_MS ? MT.habitNone : bias < 0 ? MT.habitEarly(-bias) : MT.habitLate(bias))[lang]}
          {Math.abs(bias) >= HABIT_MS && <small className="field-hint"> {MT.habitKept[lang]}</small>}
        </p>
      )}
      {state === 'none' && <p className="field-hint warn">{tx.none}</p>}
      {state === 'implausible' && <p className="field-hint warn" data-lat-implausible="1">{tx.implausible}</p>}
      {state === 'done' && res && res.ms > LONG_DELAY_MS && <p className="field-hint" data-lat-long="1">{tx.long}</p>}
    </section>
  );
}

/** The Settings card's title ("Timing calibration"): the last crumb of the again-later line names it. */
export const calibrationTitle = (lang: Lang): string => T[lang].title;

const G = {
  en: {
    title: (src: LatencySource) => (src === 'midi' ? 'One-time timing check for this keyboard' : 'One-time timing check for this microphone'),
    why: 'Every device delays the sound a little. 16 clicks, about 12 seconds, so your timing is judged fairly.',
    skip: 'Skip: timing may be off',
    again: 'Try again',
    go: { midi: 'Press any key to start the clicks, then a key on every click.', mic: 'Tap Start, then clap or pluck on every click.' } as Record<'midi' | 'mic', string>,
    say: { midi: 'One-time timing check. Press any key to start.', mic: 'One-time timing check. Tap Start.' } as Record<'midi' | 'mic', string>,
    waiting: 'Still waiting for the timing check: press any key or Start, or skip it.',
    waitSay: 'The timing check is waiting. Press any key, or skip it.',
    done: (src: LatencySource) => (src === 'midi' ? 'Timing set for this keyboard.' : 'Timing set for this microphone.'),
    doneHint: 'The app removes this delay from every timed take.',
    already: (src: LatencySource) => (src === 'midi' ? 'Timing is already set for this keyboard.' : 'Timing is already set for this microphone.'),
  },
  he: {
    title: (src: LatencySource) => (src === 'midi' ? 'בדיקת תזמון חד־פעמית למקלדת הזאת' : 'בדיקת תזמון חד־פעמית למיקרופון הזה'),
    why: 'כל מכשיר משהה את הצליל מעט. 16 קליקים, כ־12 שניות, כדי שהתזמון שלכם יישפט בהגינות.',
    skip: 'לדלג: התזמון עלול להיות לא מדויק',
    again: 'לנסות שוב',
    go: { midi: 'לחצו על קליד כלשהו כדי להתחיל את הקליקים, ואז קליד על כל קליק.', mic: 'לחצו על ״להתחיל״, ואז מחיאה או פריטה על כל קליק.' } as Record<'midi' | 'mic', string>,
    say: { midi: 'בדיקת תזמון חד־פעמית. לחצו על קליד כלשהו כדי להתחיל.', mic: 'בדיקת תזמון חד־פעמית. לחצו על להתחיל.' } as Record<'midi' | 'mic', string>,
    waiting: 'עדיין מחכים לבדיקת התזמון: לחצו על קליד או על ״להתחיל״, או דלגו.',
    waitSay: 'בדיקת התזמון מחכה. לחצו על קליד, או דלגו.',
    done: (src: LatencySource) => (src === 'midi' ? 'התזמון של המקלדת הזאת נקבע.' : 'התזמון של המיקרופון הזה נקבע.'),
    doneHint: 'האפליקציה מנכה את ההשהיה הזאת מכל נגינה מתוזמנת.',
    already: (src: LatencySource) => (src === 'midi' ? 'התזמון של המקלדת הזאת כבר נקבע.' : 'התזמון של המיקרופון הזה כבר נקבע.'),
  },
};
/** The gate card's lines (the instrument check's "already set" line reads them too). */
export const gateLines = (lang: Lang) => G[lang];
export type GateRunState = ReturnType<typeof useLatencyRun>['state'];

/** A gate that waits this long with nothing happening shows itself again with a line (and the evidence ring records it). */
export const GATE_IDLE_MS = 20_000;
/** After a failed run, a key press starts the next one only after this long (the last notes of the run are not a start). */
const RETRY_GUARD_MS = 1500;

/**
 * ZOOMOUT-B: the take's gate before the first timed take on a device route — the same play-along as Settings, compact
 * (one screen). Saving never starts the take: the brief's Ready still does (owner rule: the count-in waits for Ready).
 * "Skip" is always there and leads to a stated "timing may be off" state.
 *
 * Owner 2026-12-18 (the piece coach stalled on it, live 0.218): it sits on the FIRST screen, never below the score (the host's
 * `host` element at the top of the exercise, else in place, scrolled into view); Toni says one short line about it; on a MIDI route
 * the first key press starts the 16 clicks (hands-free); and a gate nobody touches for 20 s shows itself again with a line, never
 * silently holding the loop. `hold`: the host's own speech is on (Toni's brief) — the gate's line waits for it.
 */
/**
 * The gate card's inside, by state (SPEC-COURSE-ENTRY mockup group 4): ready (title, why, how, Start, Skip), the run (how,
 * the warm-up line, the pad and "n / 16"), a failure (the reason, how, Try again, Skip), done (one line and what it does;
 * a long delay adds the wireless line). A pure view: the card's run drives it, and a test renders each state.
 */
export function GateBody({ lang, src, state, beat, res, late, how, onRun, onTap, onSkip }: {
  lang: Lang;
  src: 'midi' | 'mic';
  state: GateRunState;
  beat: number;
  res: LatencyResult | null;
  late: boolean;
  how?: { go: string; how: string };
  onRun: () => void;
  onTap: (e: React.PointerEvent) => void;
  onSkip: () => void;
}) {
  const tx = T[lang];
  const g = G[lang];
  if (state === 'done')
    return (
      <>
        <p className="lg-done" data-lat-done="1">
          {g.done(src)}
        </p>
        <p className="field-hint">{g.doneHint}</p>
        {res && res.ms > LONG_DELAY_MS && (
          <p className="field-hint" data-lat-long="1">
            {tx.long}
          </p>
        )}
      </>
    );
  const go = how?.go ?? g.go[src];
  return (
    <>
      <p className="lg-title">
        <b>{g.title(src)}</b>
      </p>
      {state === 'idle' && <p className="field-hint">{g.why}</p>}
      {state === 'unsteady' && res && <p className="field-hint warn" data-lat-fail="unsteady">{tx.unsteady}</p>}
      {state === 'none' && <p className="field-hint warn" data-lat-fail="none">{tx.none}</p>}
      {state === 'implausible' && (
        <p className="field-hint warn" data-lat-implausible="1" data-lat-fail="implausible">
          {tx.implausible}
        </p>
      )}
      <p className="lg-how">{state === 'run' ? (how?.how ?? tx.how[src]) : go}</p>
      {late && (
        <p className="field-hint warn lat-wait" data-lat-waiting="1" aria-live="polite">
          {g.waiting}
        </p>
      )}
      {state === 'run' ? (
        <>
          <p className="field-hint" aria-live="polite">
            {tx.listening}
          </p>
          <button className={`tap-pad lat-pad ${beat >= 0 && beat < 4 ? 'warm' : ''} ${beat % 2 ? 'odd' : ''}`} onPointerDown={onTap} data-lat-pad="1">
            <bdi dir="ltr">{beat >= 0 ? beat + 1 : '·'}</bdi>
          </button>
          <p className="field-hint lg-count" data-lat-count="1">
            <bdi dir="ltr">
              {Math.max(0, beat + 1)} / {N}
            </bdi>
          </p>
        </>
      ) : (
        <div className="drill-actions">
          <button className="btn primary" onClick={onRun} data-lat-start="1">
            <Icon k="play" /> {state === 'idle' ? tx.start : g.again}
          </button>
          <button className="link" onClick={onSkip} data-lat-skip="1">
            {g.skip}
          </button>
        </div>
      )}
    </>
  );
}

export function LatencyGateCard({ lang, src, onSaved, onSkip, hold = false, host, how, onState }: {
  lang: Lang;
  src: 'midi' | 'mic';
  onSaved: (deviceMs: number) => void;
  onSkip: () => void;
  hold?: boolean;
  /** The host's slot at the top of the exercise (undefined: in place; null: the slot is not mounted yet). */
  host?: HTMLElement | null;
  /** SPEC-COURSE-ENTRY §5: the instrument's own action on the microphone (the registry row's `setup.cal`), else the generic line. */
  how?: { go: string; how: string };
  /** The run's state, for a host that shows lines around the card (the instrument check's again-later line). */
  onState?: (s: GateRunState) => void;
}) {
  const { state, beat, res, run, tap } = useLatencyRun(src, (ms) => onSaved(ms));
  const stateCb = useRef(onState);
  stateCb.current = onState;
  useEffect(() => stateCb.current?.(state), [state]);
  const g = G[lang];
  const root = useRef<HTMLElement | null>(null);
  // waiting for a start: not while the clicks run, and not once done (a host that keeps the card shows Done; a key press then starts nothing)
  const idle = state !== 'run' && state !== 'done';
  // the first key press starts the clicks (a MIDI route); after a failed run only once the run's own last notes are over
  const runRef = useRef(run);
  runRef.current = run;
  const starting = useRef(false);
  const stateAt = useRef(0);
  useEffect(() => {
    stateAt.current = performance.now();
  }, [state]);
  useEffect(() => {
    if (src !== 'midi' || !idle) return;
    return midi.onNote((_m, on) => {
      if (!on || starting.current) return;
      if (state !== 'idle' && performance.now() - stateAt.current < RETRY_GUARD_MS) return;
      starting.current = true;
      void runRef.current().finally(() => (starting.current = false));
    });
  }, [src, idle, state]);
  // nothing happens for 20 s: the card shows itself again, with a line
  const [late, setLate] = useState(0);
  useEffect(() => {
    if (!idle) return;
    const t = window.setTimeout(() => setLate((n) => n + 1), GATE_IDLE_MS);
    return () => window.clearTimeout(t);
  }, [idle, late]);
  useEffect(() => {
    recordHold('gate', { src, state, late, hold });
  }, [src, state, late, hold]);
  // on the first screen: in place it is scrolled into view when it appears and again each time it re-shows
  useEffect(() => {
    if (host === undefined) root.current?.scrollIntoView?.({ block: 'nearest' });
  }, [late, host]);
  // Toni: one short line when the gate appears (after the host's own line), one when it is still waiting; never over the clicks
  const ac = useRef<AbortController | null>(null);
  const said = useRef(0);
  const say = (text: string) => {
    ac.current?.abort();
    const a = new AbortController();
    ac.current = a;
    const progress = new SpeechProgress();
    void speechWithCap(speakTake(tts, lang, a.signal, { feedback: [text] }, { quick: true, progress }).done.catch(() => {}), a, [text], undefined, progress);
  };
  useEffect(() => {
    if (hold || !idle || said.current >= 1) return;
    said.current = 1;
    say(g.say[src]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hold, idle]);
  useEffect(() => {
    if (late >= 1 && late <= 2 && idle && !hold) say(g.waitSay);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [late]);
  useEffect(() => {
    if (!idle) ac.current?.abort();
  }, [idle]);
  useEffect(() => () => ac.current?.abort(), []);

  const card = (
    <section ref={root} className={`latency-gate card${late ? ' late' : ''}`} data-latency-gate={src} data-gate-late={late || undefined} data-lat-state={state} role="group" aria-label={g.title(src)}>
      <GateBody lang={lang} src={src} state={state} beat={beat} res={res} late={idle && late > 0} how={how} onRun={() => void run()} onTap={tap} onSkip={onSkip} />
    </section>
  );
  return host === undefined ? card : host ? createPortal(card, host) : null;
}
