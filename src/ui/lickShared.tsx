// Shared lick helpers (owner 2026-12-19): licks are Improvisation › Vocabulary content, so the old lick screen is gone;
// what other screens reused from it lives here — the drill calibration of a take (calOf), the stars, the course's lick
// instrument and "Use it" (improvise over the band, the detector finds the lick). Drills › Improvisation › Vocabulary
// (VocabLicks.tsx), the improv studio, Encore, My song and the ear steps read them.

import { useEffect, useMemo, useRef, useState } from 'react';
import '../licks.css';
import type { Settings } from '../storage/progress';
import type { ItemState } from '../engine/drills/types';
import type { RatingEvent } from '../engine/rating';
import { keyName } from '../engine/drills/generate';
import { inputLatency } from '../engine/latency';
import { midi } from '../speech/midi';
import { useHasMidi } from './useHasMidi';
import { piano } from './services';
import { BrowserPitchCapture } from '../speech/pitchCapture';
import { listenLoop } from './listenLoop';
import { calOf } from './drillSettings';
import { chartBacking, parseChart } from '../engine/charts';
import { LICK_KEYS, LICK_Q, lickBand, type Lick, type LickInstrument } from '../engine/licks';
import { findLick, useItChart, useItPassed, type ImpNote } from '../engine/lickDetect';
import { bookTake } from '../engine/vocab';
import type { VocabCtx } from './Charts';
import { useClockBeat, useTakeClock } from './useTakeClock';
import { LatencyGateCard } from './LatencyCalibrate';
import { liveRouteMs, reopenRouteCalibration, saveRouteCalibration, skipRouteCalibration, useRouteStatus } from './latencyGate';
import { inputSource } from '../speech/inputSource';
import { UNCAL_PLAY_LINE } from '../engine/drills/notMeasured';
import { lickInstrumentOf } from './lickInstrument';
import { twoHandsOn } from '../engine/registry';
import { lowPitchOpts } from '../engine/yin';
import { profileOf } from '../engine/registry/owner';

type Lang = 'he' | 'en';
/** A drill take reported up (the item's new state, its rated events, XP and the take's facts). */
export type TakeFn = (state: ItemState, evs: RatingEvent[], xp: number, m?: { verdict: string; hands: string; cv: number | null }) => void;

export { lickInstrumentOf, calOf };

const TX = {
  en: {
    start: 'Start', stop: 'Stop', keysOnScreen: 'No MIDI keyboard: play here',
    useHow: (n: string) => `Improvise over the band. Use "${n}" at least twice — in any key the band is in, over the right chords.`,
    found: 'Found', exact: 'the lick', shape: 'its shape', wrongChord: 'over another chord', passed: 'Used it — it is yours.', notYet: 'Not twice over the right chords yet.',
  },
  he: {
    start: 'להתחיל', stop: 'עצירה', keysOnScreen: 'אין מקלדת MIDI: נגנו כאן',
    useHow: (n: string) => `אלתרו מעל הלהקה. השתמשו ב"${n}" לפחות פעמיים — בסולם שבו הלהקה נמצאת, מעל האקורדים הנכונים.`,
    found: 'נמצא', exact: 'הליק', shape: 'הצורה שלו', wrongChord: 'מעל אקורד אחר', passed: 'השתמשתם בו — הוא שלכם.', notYet: 'עוד לא פעמיים מעל האקורדים הנכונים.',
  },
};

export function Stars({ n, of = 5 }: { n: number; of?: number }) {
  return (
    <span className="lk-stars" aria-label={`${n}/${of}`} data-stars={n}>
      {Array.from({ length: of }, (_, i) => (
        <i key={i} className={i < n ? 'on' : ''} />
      ))}
    </span>
  );
}

/** Two octaves of keys for the "Use it" challenge without a MIDI keyboard. */
function KeyStrip({ onKey }: { onKey: (m: number) => void }) {
  const keys = Array.from({ length: 25 }, (_, i) => 60 + i);
  const black = (m: number) => [1, 3, 6, 8, 10].includes(m % 12);
  return (
    <div className="is-keys" dir="ltr">
      {keys.map((m) => (
        <button key={m} className={`is-key ${black(m) ? 'b' : 'w'}`} onPointerDown={() => onKey(m)} aria-label={String(m)} />
      ))}
    </div>
  );
}

/**
 * Use it: the band plays the lick's changes through four keys; the player improvises and the detector looks for the
 * lick (or its rhythm and contour) over the right chords. MIDI or the on-screen keys on piano; the microphone on the
 * other instruments and the voice.
 */
export function UseIt({ lang, settings, lick, inst, onResult, vocab }: { lang: Lang; settings: Settings; lick: Lick; inst: LickInstrument; onResult: (ok: boolean, good: number) => void; /** SPEC-LICKS-IN-IMPROV §3: every lick of mine in the take is booked (the log, the review, XP). */ vocab?: VocabCtx }) {
  const tx = TX[lang];
  const key = useMemo(() => LICK_KEYS[Math.floor(Math.random() * 4)], []);
  const chart = useMemo(() => useItChart(lick, key), [lick, key]);
  const bpm = Math.max(72, Math.min(132, lickBand(lick)));
  const [running, setRunning] = useState(false);
  // the one take clock (useTakeClock): beat 0 is when the band's downbeat is HEARD, the bar cue reads the same clock
  const clock = useTakeClock();
  const beatNow = useClockBeat(running ? clock.cursorSource : null, 1) ?? -1;
  const [res, setRes] = useState<ReturnType<typeof findLick> | null>(null);
  const ctl = useRef<AbortController | null>(null);
  const t0 = useRef(0);
  const notes = useRef<ImpNote[]>([]);
  const beatS = 60 / bpm;
  // ZOOMOUT-B (measurement trust), as DrillTake: the take over the band is timed, so its route (input x output) is
  // calibrated once before the first one; the on-screen keys (piano without MIDI) have no route to calibrate.
  const midiOn = useHasMidi();
  const gateSrc: 'midi' | 'mic' | null = midiOn ? 'midi' : !twoHandsOn(inst) ? 'mic' : null;
  const gateDev = gateSrc === 'midi' ? inputSource('keys').device : null;
  const routeSt = useRouteStatus(gateSrc ?? 'mic', gateDev);
  const calNeeded = gateSrc !== null && routeSt === 'needed';
  const uncal = gateSrc !== null && routeSt === 'skipped';
  const routeLat = gateSrc ? liveRouteMs(gateSrc, gateDev) : null;
  const latency = (routeLat ?? inputLatency(settings, midiOn ? 'midi' : 'mic')) / 1000;
  const onNote = (m: number, at = performance.now()) => {
    if (!t0.current) return;
    notes.current.push({ midi: m, beat: ((at - t0.current) / 1000 - latency) / beatS });
  };
  useEffect(() => midi.onNote((m, on, at) => on && onNote(m, at)));
  useEffect(() => () => ctl.current?.abort(), []);
  const start = async () => {
    ctl.current?.abort();
    const c = new AbortController();
    ctl.current = c;
    setRes(null);
    setRunning(true);
    c.signal.addEventListener('abort', clock.stop, { once: true });
    await piano.unlock();
    const b = chartBacking(parseChart(chart.text), 'swing', bpm, 1);
    notes.current = [];
    t0.current = 0;
    // The microphone for the instruments without MIDI: a stable new pitch is a new note.
    if (!midiOn && !twoHandsOn(inst)) {
      let cand: number | null = null;
      let since = 0;
      let last: number | null = null;
      void listenLoop(new BrowserPitchCapture(), c.signal, (f) => {
        const now = performance.now();
        if (!f.hz || f.confidence < 0.85) {
          cand = null;
          last = null;
          return;
        }
        const m = Math.round(69 + 12 * Math.log2(f.hz / 440));
        if (m !== cand) {
          cand = m;
          since = now;
          return;
        }
        if (now - since > 60 && m !== last) {
          last = m;
          onNote(m, since);
        }
      }, undefined, lowPitchOpts(profileOf(inst).mic) ?? {});
    }
    await clock.play({ bpm, events: b.events, length: b.length, zeroBeat: b.startBeat, beats: chart.beats, onZero: (perf) => (t0.current = perf) });
    const aborted = c.signal.aborted;
    c.abort();
    setRunning(false);
    if (aborted) return;
    const played = notes.current.filter((n) => n.beat > -0.5 && n.beat < chart.beats + 1);
    const hits = findLick(lick, played, chart.spans);
    setRes(hits);
    // the take is an improvisation over the band: every lick of mine in it is booked (not only the one asked for)
    bookTake(vocab, { notes: played, spans: chart.spans.map((x) => ({ root: x.root, iv: LICK_Q[x.q]?.ct ?? [0, 4, 7, 11], at: x.at, beats: x.beats })), meter: 4 }, `useit-${Date.now().toString(36)}`);
    const u = useItPassed(hits);
    onResult(u.ok, u.good);
  };
  const bars = chart.text.split('|').map((x) => x.trim());
  const barNow = beatNow >= 0 ? Math.floor(beatNow / 4) : -1;
  const u = res ? useItPassed(res) : null;
  return (
    <section className="lk-useit" data-useit={u ? (u.ok ? 'pass' : 'fail') : 'ready'}>
      <p className="field-hint">{tx.useHow(lick.name[lang])}</p>
      <ol className="lk-chart" dir="ltr">
        {bars.map((b, i) => (
          <li key={i} className={i === barNow ? 'now' : ''}>
            {b}
          </li>
        ))}
      </ol>
      {uncal && !running && (
        <p className="field-hint lat-uncal" data-lat-uncal="1">
          {UNCAL_PLAY_LINE[lang === 'he' ? 'he' : 'en']}{' '}
          <button type="button" className="link" onClick={() => gateSrc && reopenRouteCalibration(gateSrc, gateDev)} data-lat-recal="1">
            {lang === 'he' ? 'לכייל' : 'Calibrate'}
          </button>
        </p>
      )}
      {running ? (
        <button className="btn primary" onClick={() => ctl.current?.abort()}>
          {tx.stop}
        </button>
      ) : calNeeded && gateSrc ? (
        // once per device route, before the first timed take; saving never starts the take (Start does)
        <LatencyGateCard lang={lang === 'he' ? 'he' : 'en'} src={gateSrc} onSaved={(ms) => saveRouteCalibration(gateSrc, gateDev, ms)} onSkip={() => skipRouteCalibration(gateSrc, gateDev)} />
      ) : (
        <button className="btn primary" onClick={() => void start()} data-useit-start="1">
          {tx.start} · <span dir="ltr">♩ {bpm}</span>
        </button>
      )}
      {twoHandsOn(inst) && !midiOn && (
        <>
          <small className="field-hint">{tx.keysOnScreen}</small>
          <KeyStrip
            onKey={(m) => {
              onNote(m);
              void piano.play([{ midi: m, start: 0, duration: 0.3, velocity: 0.7 }], 0.35, new AbortController().signal).catch(() => {});
            }}
          />
        </>
      )}
      {res && u && (
        <div className={`lk-useit-res ${u.ok ? 'ok' : 'no'}`} data-useit-found={u.good}>
          <p>
            <b>{u.ok ? tx.passed : tx.notYet}</b>
          </p>
          <ul>
            {res.slice(0, 4).map((h, i) => (
              <li key={i} dir="auto">
                {tx.found}: {h.kind === 'exact' ? tx.exact : tx.shape} · {keyName(h.transpose)} · {lang === 'he' ? 'תיבה' : 'bar'} {Math.floor(h.beat / 4) + 1}
                {!h.overChord && <small> · {tx.wrongChord}</small>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
