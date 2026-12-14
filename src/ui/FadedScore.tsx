// Presentation by mastery on the take screen (docs/SPEC-EAR-AND-READING.md §2.3, §8a; BUILD-PLAN-2026-11 phase 6): the
// notation an item shows — full, rhythm only, its name only, or nothing (from memory) — and "by ear" (the item is played,
// the notation stays hidden until a clean take). A "Show notes" button is always there while anything is hidden; a press
// is never penalised, it only records the take as "page, known". The bars and the now-cue stay on screen in every mode
// (timing cue always), so one phone screen holds the card, the bars and the take controls.

import { Fragment, useEffect, useRef, useState } from 'react';
import type { Drill } from '../engine/drills/types';
import type { Fade } from '../engine/presentation';
import { MEMORY_PLAY, MEMORY_SHOWN, type MemoryFade } from '../engine/drills/taskBrief';
import { hearable, playDrill } from './HearDrill';
import { piano } from './services';
import { Icon } from './icons';

type Lang = 'he' | 'en';

/**
 * Owner 2026-12-14: every faded view says the task in one line — "Play from memory: C major scale · rhythm shown" (the
 * same words as the take's brief, taskBrief memoryWhat). Hebrew: the item's name isolated, one isolate per part.
 */
export function FadeInstr({ fade, title, lang }: { fade: MemoryFade; title: { en: string; he: string }; lang: Lang }) {
  return (
    <span className="fs-instr" data-fade-instr={fade}>
      {/* (Hebrew: each part of the name in its own isolate — a name like "דו מז׳ור · אוקטבה 1 · יד ימין" is a list) */}
      <b>{MEMORY_PLAY[lang]}</b> {lang === 'he' ? title.he.split(' · ').map((x, i) => <Fragment key={i}>{i ? ' · ' : ''}<bdi>{x}</bdi></Fragment>) : title.en} · {MEMORY_SHOWN[fade][lang]}
    </span>
  );
}

/**
 * L-086 (owner x3, 2026-12-03/06/09): the passage heard without notation, drawn as its real length. One strip of the
 * real bars (widths by their beats, the last bar as long as it really is), and inside them one block per onset as long
 * as its written value (rhythm only, never pitch: by ear stays by ear). A playhead moves with the sound heard (Listen)
 * and with the take's beat; blocks behind it fill. Time always runs left to right (dir ltr, in Hebrew too).
 */
export function PhraseStrip({ drill, beat }: { drill: Drill; beat: number }) {
  const meter = drill.meter || 4;
  const total = Math.max(drill.beats, ...drill.notes.map((n) => n.beat + n.dur), 1e-6);
  const nBars = Math.max(1, Math.ceil(total / meter - 1e-6));
  // one row up to 8 bars, else two balanced rows (never a third: one phone screen)
  const perRow = nBars <= 8 ? nBars : Math.ceil(nBars / 2);
  const onsets = new Map<number, number>();
  for (const n of drill.notes) {
    const k = Math.round(n.beat * 1000) / 1000;
    onsets.set(k, Math.max(onsets.get(k) ?? 0, n.dur));
  }
  const blocks = [...onsets.entries()].sort((a, b) => a[0] - b[0]).map(([b, d], i, arr) => {
    const next = i + 1 < arr.length ? arr[i + 1][0] : total;
    return { b, d: Math.max(0.12, Math.min(d, next - b)) };
  });
  const rows: { from: number; to: number }[] = [];
  for (let r = 0; r * perRow < nBars; r++) rows.push({ from: r * perRow * meter, to: Math.min(total, (r + 1) * perRow * meter) });
  const at = beat >= 0 ? Math.min(total, beat) : -1;
  return (
    <div className="phrase-strip" dir="ltr" data-faded-bars={nBars} data-phrase-strip="1" aria-hidden="true">
      {rows.map((row, ri) => {
        const len = Math.max(1e-6, row.to - row.from);
        const barsHere: number[] = [];
        for (let b = row.from; b < row.to - 1e-6; b += meter) barsHere.push(b);
        const head = at >= row.from && at <= row.to + 1e-6 && at >= 0 ? (at - row.from) / len : null;
        return (
          <div className="phs-row" key={ri} style={{ width: `${(len / (perRow * meter)) * 100}%` }}>
            {barsHere.map((b) => (
              <span key={b} className="phs-bar" style={{ left: `${((b - row.from) / len) * 100}%`, width: `${(Math.min(meter, row.to - b) / len) * 100}%` }} />
            ))}
            {blocks
              .filter((x) => x.b >= row.from - 1e-6 && x.b < row.to - 1e-6)
              .map((x) => (
                <span key={x.b} className={`phs-note${at >= 0 && x.b <= at + 1e-6 ? ' on' : ''}`} style={{ left: `calc(${((x.b - row.from) / len) * 100}% + 1px)`, width: `calc(${(Math.min(x.d, row.to - x.b) / len) * 100}% - 2px)` }} />
              ))}
            {head !== null && <span className="phs-head" style={{ left: `${head * 100}%` }} />}
          </div>
        );
      })}
    </div>
  );
}

/** The bars of an item with the now-cue (the same strip as by ear). */
function Bars({ drill, beat }: { drill: Drill; beat: number; lang: Lang }) {
  return <PhraseStrip drill={drill} beat={beat} />;
}

export function ShowNotesButton({ lang, onShow }: { lang: Lang; onShow: () => void }) {
  return (
    <button type="button" className="btn small ghost fs-show" onClick={onShow} data-show-notes="1">
      <Icon k="eye" size={16} /> {lang === 'he' ? 'להציג תווים' : 'Show notes'}
    </button>
  );
}

/**
 * The score as the item's presentation allows. `full` = the normal score (what DrillScore draws now); `rhythm` = the
 * same with the rhythm-only drill. In the review (`result`), the notation opens — except a by-ear item missed: it stays
 * hidden until a clean take (or "Show notes").
 */
export function FadedScore({ drill, fade, byEar, shown, onShow, beat, lang, bpm, full, rhythm, result, clean, counting, autoListen = true }: { drill: Drill; fade: Fade; byEar: boolean; shown: boolean; onShow: () => void; beat: number; lang: Lang; bpm: number; full: React.ReactNode; rhythm?: React.ReactNode; result?: boolean; clean?: boolean; /** The count-in is running: a listening playback stops. */ counting?: boolean; /** By ear: play the item once when the card opens. */ autoListen?: boolean }) {
  const he = lang === 'he';
  const [playing, setPlaying] = useState(false);
  // the beat heard while Listen plays (playDrill's onBeat: the audio heard, one frame ahead)
  const [heardBeat, setHeardBeat] = useState(-1);
  const ac = useRef<AbortController | null>(null);
  const listen = async () => {
    ac.current?.abort();
    if (playing) return setPlaying(false);
    const a = new AbortController();
    ac.current = a;
    setPlaying(true);
    try {
      await piano.unlock();
      await playDrill(drill, bpm, a.signal, (b) => setHeardBeat(b));
    } catch {
      /* stopped */
    }
    if (ac.current === a) {
      setPlaying(false);
      setHeardBeat(-1);
    }
  };
  const hiddenEar = byEar && !shown && !(result && clean);
  useEffect(() => {
    if (hiddenEar && !result && autoListen && hearable(drill)) void listen();
    return () => ac.current?.abort();
  }, [drill.itemId]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (counting) ac.current?.abort();
  }, [counting]);
  if (shown || (!hiddenEar && (fade === 'full' || result))) return <>{full}</>;
  if (hiddenEar)
    return (
      <div className="ear-card fs-card" data-fade={fade} data-by-ear="1">
        <p className="fs-mode">
          <b>{he ? 'משמיעה' : 'By ear'}</b>
          <span>{result ? (he ? 'התווים ייפתחו אחרי נגינה נקייה' : 'The notation opens after a clean take') : he ? 'מקשיבים, ואז מנגנים — בלי תווים' : 'Listen, then play it — no notation'}</span>
        </p>
        <div className="fs-actions">
          {hearable(drill) && !result && (
            <button type="button" className={`btn small ${playing ? 'primary' : 'ghost'}`} onClick={() => void listen()} data-fs-listen="1" aria-pressed={playing}>
              <Icon k={playing ? 'stop' : 'play'} size={16} /> {he ? 'להקשיב' : 'Listen'}
            </button>
          )}
          <ShowNotesButton lang={lang} onShow={onShow} />
        </div>
        {!result && <Bars drill={drill} beat={playing && heardBeat >= 0 ? heardBeat : beat} lang={lang} />}
      </div>
    );
  if (fade === 'rhythm' && rhythm)
    return (
      <div className="fs-rhythm" data-fade="rhythm">
        <p className="fs-mode">
          <FadeInstr fade="rhythm" title={drill.title} lang={lang} />
          <ShowNotesButton lang={lang} onShow={onShow} />
        </p>
        {rhythm}
      </div>
    );
  return (
    <div className="ear-card fs-card" data-fade={fade}>
      <p className="fs-mode">
        <FadeInstr fade={fade === 'full' ? 'none' : fade} title={drill.title} lang={lang} />
      </p>
      <div className="fs-actions">
        <ShowNotesButton lang={lang} onShow={onShow} />
      </div>
      <Bars drill={drill} beat={beat} lang={lang} />
    </div>
  );
}
