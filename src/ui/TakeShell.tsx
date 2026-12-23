// The screen of the take-based instrument games (0.76: Play It Back, Roots by Ear, Walk the Changes, Chord Change
// Race, 5-4-3-2 Call, Enclosure Target): setup (input, tier, start / continue), then per take Listen (where the game has
// one) and Play, a count-in and the measured take, a one-line verdict, and the results. Every take is graded by the
// shared drill grader (owner 2026-12-18): a take passes on its clean verdict and its one line is the shared one (missWhy);
// no lives, no score line (ONE-ENGINE item 3). The game supplies its item, its sound, its measured take and its board
// (src/engine/instGames.ts has the pure parts).

import { Button, Segmented, TakeButton } from './kit';
import { IsoMix } from './Iso';
import type { KeyInstrument } from '../engine/analysis/keyMastery';
import '../advgames.css';
import '../instgames.css';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { addTakeScore, isTakeSave, newTakeSave, takePassed, takeRunOver, takeRunResult, TAKES_PER_RUN, type TakeGame, type TakeSave } from '../engine/instGames';
import { startTier, tierAllowed, tierDef, type DynName } from '../engine/gameTiers';
import type { Settings } from '../storage/progress';
import type { GameScreenProps } from './gameProps';
import type { MeasuredInput } from './instCapture';
import { G2Head, prefersCalm } from './Flight';
import { TierChips } from './TierChips';
import { InputCheck, InputWatchdog } from './InputCheck';
import { GameDebrief } from './session/GameDebrief';
import { activityInnerClock, clickNotice, type ActivityClick } from '../engine/drills/timeline';
import { gameTierBpm } from '../engine/tempo/start';
import type { PlayedNote } from '../engine/drills/types';
import { partOfOther } from '../engine/takes/stopped';
import { midi } from '../speech/midi';
import { keepStop } from './recKeep';

type Lang = 'he' | 'en';
type Bi = { en: string; he: string };
export type TakePhase = 'setup' | 'ready' | 'hear' | 'open' | 'play' | 'review' | 'over' | 'mic-error';
export interface TakeOutcome {
  /** 0-100, the share of notes right (the run's average). */
  score: number;
  /** The shared verdict was clean (the pass). */
  clean: boolean;
  /** The verdict word (TakeReview verdictWord), shown as the take's headline. */
  head: string;
  /** One line under the verdict (what was right / missed). */
  line: string;
  /** Per-cell marks for the board. */
  marks?: string[];
}
export interface TakeCtx<I> {
  item: I;
  save: TakeSave;
  input: MeasuredInput;
  signal: AbortSignal;
  settings: Settings;
  lang: Lang;
  setPhase: (p: TakePhase) => void;
  /** The board's live cursor (a cell index, −1 = none). */
  setCell: (i: number) => void;
  /** The instrument the take is played on (the game's keyOf), for the shared grader's by-ear family. */
  inst?: KeyInstrument;
}
/** The key to a board's marks (every set of marks has a legend): the swatch wears the board's own mark class, so it is the colour
 *  on the board. `box` is a class the board's mark rule needs on an ancestor (the dots). */
export interface TakeLegend {
  cls: string;
  box?: string;
  items: { k: string; en: string; he: string }[];
}
export interface TakeGameCfg<I> {
  /** The legend of the board's marks, shown after a take. */
  legend: TakeLegend;
  game: TakeGame;
  className: string;
  tx: { title: Bi; blurb: Bi; unit: Bi; play: Bi; playing: Bi };
  inputs: MeasuredInput[];
  defaultInput: (course: string | undefined) => MeasuredInput;
  /** The item of take i. */
  item: (s: TakeSave, i: number) => I;
  hear?: (c: Omit<TakeCtx<I>, 'input'>) => Promise<void>;
  take: (c: TakeCtx<I>) => Promise<TakeOutcome | 'mic-error' | null>;
  board: (p: { item: I; save: TakeSave; phase: TakePhase; outcome: TakeOutcome | null; cell: number; lang: Lang }) => ReactNode;
  /** AUDIT-GAMES §1: the take's key (tonic pitch class) and instrument, for key mastery; null = no key (open chords). */
  keyOf?: (item: I, settings: Settings, save: TakeSave, i: number) => { key: number; inst: KeyInstrument } | null;
  /** End on the shared Rush result card (score, takes passed / missed, accuracy) instead of the plain results. */
  card?: boolean;
  /** One time engine: the take's click in drill terms (null / absent = full or no click). A click that isn't full shows the
   *  engine's notice before the take, and clean takes through it credit the inner clock (detail.innerClock). */
  click?: (item: I) => ActivityClick | null;
}

const TX = {
  back: { en: 'Back', he: 'חזרה' },
  input: { en: 'Play into', he: 'לנגן דרך' },
  mic: { en: 'Microphone', he: 'מיקרופון' },
  midiIn: { en: 'MIDI', he: 'MIDI' },
  start: { en: 'Start', he: 'להתחיל' },
  cont: { en: 'Continue', he: 'להמשיך' },
  newRun: { en: 'New run', he: 'ריצה חדשה' },
  avg: { en: 'Average', he: 'ממוצע' },
  listen: { en: 'Listen', he: 'להקשיב' },
  hearing: { en: 'Listening…', he: 'מקשיבים…' },
  opening: { en: 'Opening the microphone…', he: 'פותחים את המיקרופון…' },
  micErr: { en: 'The microphone did not open. Try MIDI, or allow the microphone.', he: 'המיקרופון לא נפתח. נסו MIDI, או אשרו גישה למיקרופון.' },
  next: { en: 'Next', he: 'הבא' },
  finish: { en: 'See results', he: 'לתוצאות' },
  over: { en: 'Results', he: 'תוצאות' },
  accuracy: { en: 'Accuracy', he: 'דיוק' },
  playAgain: { en: 'Play again', he: 'לשחק שוב' },
  best: { en: 'Best', he: 'שיא' },
  cleanTakes: { en: 'Clean takes', he: 'טייקים נקיים' },
};
const tx = (b: Bi, l: Lang) => b[l];

export function TakeShell<I>({ cfg, lang, settings, saved, onSave, onExit, onResult, best, tier: tierInfo }: GameScreenProps & { cfg: TakeGameCfg<I> }) {
  const calm = prefersCalm(settings);
  const resumable = isTakeSave(saved, cfg.game) ? saved : null;
  const [tier, setTier] = useState<DynName>(() => (resumable?.tier && tierInfo && tierAllowed(tierInfo, resumable.tier) ? resumable.tier : tierInfo ? startTier(tierInfo) : 'pp'));
  const [input, setInput] = useState<MeasuredInput>(() => cfg.defaultInput(settings.activeCourse));
  const [phase, setPhase] = useState<TakePhase>('setup');
  const [run, setRun] = useState<TakeSave | null>(null);
  const [outcome, setOutcome] = useState<TakeOutcome | null>(null);
  const [cell, setCell] = useState(-1);
  const [final, setFinal] = useState<ReturnType<typeof takeRunResult> | null>(null);
  const acRef = useRef<AbortController | null>(null);
  // clean takes of this run through a click that isn't full (one time engine: the inner clock)
  const innerClock = useRef(0);
  const total = TAKES_PER_RUN[cfg.game];
  // Input check: the watchdog is armed when the take's play phase begins (its first note is due right after the count-in).
  const [armAt, setArmAt] = useState(0);
  useEffect(() => setArmAt(phase === 'play' ? performance.now() : 0), [phase]);

  const stop = () => {
    acRef.current?.abort();
    acRef.current = null;
  };
  useEffect(() => stop, []);

  const idx = run ? (phase === 'review' || phase === 'over' ? run.takes.length - 1 : run.takes.length) : 0;
  const item: I | null = run ? cfg.item(run, Math.max(0, idx)) : null;

  // Owner 2026-11-13: "Play again" starts the first round at once (no second Start press).
  const autoFirst = useRef(false);
  useEffect(() => {
    if (!autoFirst.current || phase !== 'ready') return;
    autoFirst.current = false;
    const id = window.setTimeout(() => cfg.hear ? void hear() : void take(), 60);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, run]);
  const begin = (resume: boolean) => {
    stop();
    const d = tierDef(cfg.game, tier);
    const r = resume && resumable ? resumable : newTakeSave(cfg.game, (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0, Number(d?.levels?.[0] ?? 1), gameTierBpm(d?.params?.bpm, 90), tierInfo ? tier : undefined);
    setRun(r);
    if (!resume) innerClock.current = 0;
    setOutcome(null);
    setFinal(null);
    onSave(r);
    setPhase('ready');
  };

  const hear = async () => {
    if (!run || !item || !cfg.hear) return;
    stop();
    const ac = new AbortController();
    acRef.current = ac;
    setPhase('hear');
    try {
      await cfg.hear({ item, save: run, signal: ac.signal, settings, lang, setPhase, setCell });
    } catch {
      /* stopped */
    }
    setCell(-1);
    if (acRef.current === ac) setPhase('ready');
  };

  const take = async () => {
    if (!run || !item) return;
    stop();
    const ac = new AbortController();
    acRef.current = ac;
    setOutcome(null);
    let res: TakeOutcome | 'mic-error' | null = null;
    // SPEC-STOPPED-TAKES rule 1: a take left before its end keeps what was played (MIDI: the games' microphone keeps no notes)
    const t0 = performance.now();
    const heard: PlayedNote[] = [];
    const offHeard = input === 'midi' ? midi.onNote((m, on, at, vel) => void (on && heard.push({ pitch: m, on: at - t0, off: null, vel })), { tag: 'game-stop' }) : null;
    try {
      const inst = cfg.keyOf?.(item, settings, run, run.takes.length)?.inst;
      res = await cfg.take({ item, save: run, input, signal: ac.signal, settings, lang, setPhase, setCell, ...(inst ? { inst } : {}) });
    } catch {
      res = null;
    }
    setCell(-1);
    offHeard?.();
    if (ac.signal.aborted && !res && heard.length) {
      const p = partOfOther({ id: `game:${cfg.game}`, fam: 'games', played: heard });
      keepStop(p, { drill: p.drill, why: 'leave', kind: 'free', effect: 'none', bpm: run.bpm ?? 0, src: 'midi' });
    }
    if (acRef.current !== ac) return;
    stop();
    if (res === 'mic-error') {
      setPhase('mic-error');
      return;
    }
    if (!res) {
      setPhase('ready');
      return;
    }
    setOutcome(res);
    if (activityInnerClock(cfg.click?.(item), res.clean)) innerClock.current++;
    const next = addTakeScore(run, res.score, res.clean);
    setRun(next);
    if (takeRunOver(next)) {
      onSave(null);
      const r0 = takeRunResult(next, input);
      const r = innerClock.current ? { ...r0, detail: { ...r0.detail, innerClock: innerClock.current } } : r0;
      innerClock.current = 0;
      setFinal(r);
      // Key mastery (AUDIT-GAMES §1): each take's key and accuracy (the items are seeded, so resumed runs keep them).
      const keyed = cfg.keyOf ? next.takes.map((acc, i) => ({ k: cfg.keyOf!(cfg.item(next, i), settings, next, i), acc })).filter((x) => x.k) : [];
      onResult(keyed.length ? { ...r, detail: { ...r.detail, keyInst: keyed[0].k!.inst, keyTakes: keyed.map((x, i) => ({ key: x.k!.key, acc: x.acc, bpm: next.bpm, clean: next.clean[i] })) } } : r);
    } else onSave(next);
    setPhase('review');
  };

  const back = () => {
    stop();
    onExit();
  };
  const passed = !!outcome?.clean;
  const avg = run && run.takes.length ? Math.round(run.takes.reduce((a, b) => a + b, 0) / run.takes.length) : null;
  const shown = run ? Math.min(total, run.takes.length + (phase === 'review' ? 0 : 1)) : 0;
  const takeClick = item ? (cfg.click?.(item) ?? null) : null;
  const notice = takeClick ? clickNotice(takeClick) : null;

  // a take game without a score card: its accuracy and the takes, on the same frame
  if (phase === 'over' && final && !cfg.card)
    return (
      <GameDebrief
        title={tx(cfg.tx.title, lang)}
        data={{ 'data-game': cfg.game, 'data-phase': 'over' }}
        lang={lang}
        heading={tx(TX.over, lang)}
        score={0}
        stats={[...(run && run.clean.some(Boolean) ? [{ label: tx(TX.cleanTakes, lang), value: `${run.clean.filter(Boolean).length}/${run.takes.length}` }] : []), { label: tx(TX.accuracy, lang), value: `${final.detail.accuracy}%` }]}
        note={run?.takes.length ? run.takes.map((x) => `${x}%`).join(' · ') : null}
        againLabel={tx(TX.playAgain, lang)}
        onAgain={() => ((autoFirst.current = true), begin(false))}
        onBack={back}
      />
    );
  if (phase === 'over' && final && cfg.card && run)
    return (
      <GameDebrief
        title={tx(cfg.tx.title, lang)}
        data={{ 'data-game': cfg.game, 'data-phase': 'over' }}
        lang={lang}
        heading={tx(TX.over, lang)}
        score={final.score}
        best={best}
        newBest={final.score > 0 && final.score > (best ?? 0)}
        right={run.takes.filter((_x, i) => takePassed(run, i)).length}
        wrong={run.takes.filter((_x, i) => !takePassed(run, i)).length}
        stats={[{ label: tx(TX.accuracy, lang), value: `${final.detail.accuracy}%` }]}
        onAgain={() => ((autoFirst.current = true), begin(false))}
        onBack={back}
      />
    );

  return (
    <main className={`panel-screen g2 inst-game ${cfg.className} ${calm ? 'g2-calm' : ''}`} data-game={cfg.game} data-phase={phase}>
      <G2Head title={tx(cfg.tx.title, lang)} backLabel={tx(TX.back, lang)} onBack={back}>
        {run && phase !== 'setup' && (
          <span className="g2-hud-mini" dir="ltr">
            {shown}/{total}
          </span>
        )}
      </G2Head>

      {phase === 'setup' && (
        <section className="g2-card">
          <p>{tx(cfg.tx.blurb, lang)}</p>
          {cfg.inputs.length > 1 && (
            <fieldset className="seg-field">
              <legend>{tx(TX.input, lang)}</legend>
              <Segmented value={input} label={tx(TX.input, lang)} options={cfg.inputs.map((k) => ({ id: k, label: <IsoMix text={tx(k === 'mic' ? TX.mic : TX.midiIn, lang)} /> }))} onChange={setInput} />
            </fieldset>
          )}
          <InputCheck key={input} mode={input} lang={lang} />
          {tierInfo && <TierChips lang={lang} info={tierInfo} value={tier} onChange={setTier} game={cfg.game} />}
          {!!best && (
            <p className="g2-best">
              {tx(TX.best, lang)}: <b dir="ltr">{best}</b>
            </p>
          )}
          {resumable ? (
            <div className="g2-col">
              <TakeButton block state={{ k: 'play' }} lang={lang} icon={null} label={`${tx(TX.cont, lang)} · ${tx(cfg.tx.unit, lang)} ${resumable.takes.length + 1}`} onClick={() => begin(true)} />
              <Button size="md" variant="ghost" onClick={() => begin(false)}>
                {tx(TX.newRun, lang)}
              </Button>
            </div>
          ) : (
            <TakeButton block state={{ k: 'play' }} lang={lang} icon={null} label={tx(TX.start, lang)} onClick={() => begin(false)} data-take-start />
          )}
        </section>
      )}

      {phase === 'mic-error' && (
        <section className="g2-card">
          <p>{tx(TX.micErr, lang)}</p>
          <Button size="md" variant="primary" onClick={() => setPhase('ready')}>
            {tx(TX.back, lang)}
          </Button>
        </section>
      )}

      {run && item && phase !== 'setup' && phase !== 'over' && phase !== 'mic-error' && (
        <>
          <div className="adv-hud">
            <span>
              <small>{tx(cfg.tx.unit, lang)}</small>
              <b dir="ltr">
                {shown}/{total}
              </b>
            </span>
            <span>
              <small>{tx(TX.avg, lang)}</small>
              <b dir="ltr">{avg === null ? '–' : `${avg}%`}</b>
            </span>
          </div>
          {cfg.board({ item, save: run, phase, outcome, cell, lang })}
          {/* One time engine (owner 2026-12-09): a click that isn't full says so in one line before the take and through the count-in. */}
          {notice && (phase === 'ready' || phase === 'open' || phase === 'play') && (
            <p className="click-notice" data-click-notice="take" dir="auto">
              {notice[lang]}
            </p>
          )}
          <p className={`adv-line ${phase === 'review' && outcome ? (passed ? 'ok' : 'bad') : ''}`} aria-live="polite">
            {phase === 'hear' ? tx(TX.hearing, lang) : phase === 'open' ? tx(TX.opening, lang) : phase === 'play' ? tx(cfg.tx.playing, lang) : phase === 'review' && outcome ? outcome.head : ''}
          </p>
          {phase === 'review' && outcome && (
            <p className="g2-dim inst-detail">{outcome.line}</p>
          )}
          {/* every set of marks has a legend: the board's cells after a take */}
          {phase === 'review' && outcome?.marks?.length ? (
            <p className={`take-legend ${cfg.legend.box ?? ''}`} data-take-legend="1">
              {cfg.legend.items.map((x) => (
                <span key={x.k} className="tl-item">
                  <i className={`tl-sw ${cfg.legend.cls} ${x.k}`} aria-hidden="true" />
                  {x[lang]}
                </span>
              ))}
            </p>
          ) : null}
          {phase === 'play' && armAt > 0 && <InputWatchdog lang={lang} mode={input} arm={{ start: armAt, due: armAt }} />}
          <div className="g2-col inst-actions">
            {phase === 'ready' && (
              <>
                <InputCheck key={input} mode={input} lang={lang} />
                {cfg.hear && (
                  <Button size="md" variant="tonal" onClick={() => void hear()} data-take-hear>
                    {tx(TX.listen, lang)}
                  </Button>
                )}
                <TakeButton block state={{ k: 'play' }} lang={lang} label={tx(cfg.tx.play, lang)} onClick={() => void take()} data-take-play />
              </>
            )}
            {phase === 'review' && (
              <TakeButton block state={{ k: 'play' }} lang={lang} icon={null} label={final ? tx(TX.finish, lang) : tx(TX.next, lang)} onClick={() => (final ? setPhase('over') : (setOutcome(null), setPhase('ready')))} />
            )}
          </div>
        </>
      )}

    </main>
  );
}
