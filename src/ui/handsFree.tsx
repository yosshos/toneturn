// Hands-free between takes (owner 2026-11-21, made app-wide 2026-11-25: "practice IS continuous"): after a take one short
// line (spoken / shown), then the next take follows by itself — again, slower, faster, or the next item — with no button.
// A small Pause holds it; any other button of the review (Again, Slower, Loop, Share …) takes over. A new kind of task
// still opens with its brief (taskBrief.ts: the count-in waits for Ready). ONE loop for Drills, Licks and Encore (ONE-ENGINE
// item 2, owner 2026-12-18): the line is said by the one take speaker and capped (between.ts), never waited on for ever.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { BetweenTakes, speechCeilingMs, speechWithCap, untilAbort, type BetweenPhase, type LineOnScreen } from '../engine/piece/between';
import { SpeechProgress } from '../speech/speechProgress';
import { speakTake } from '../speech/takeSpeech';
import type { TakeMetrics } from '../engine/drills/types';
import { missLine } from '../engine/drills/coach';
import { nextTail, RUN_LINES } from '../engine/drills/coachPhrases';
import { missGrade, nextMissRun, retryStep, type MissRun, type RetryRun } from '../engine/tempo/step';
import { tts } from './services';
import { Icon } from './icons';
import { Button, TakeLine, TakeToggle, Toast } from './kit';
import { glueTempo } from '../engine/drills/isoLatin';
import { clearMarksNow } from './MarksClear';
import { lineOnScreen, usePainted } from './painted';
import { blockOver, expireBlock, pauseActivity, resumeActivity } from './activity';

type Lang = 'he' | 'en';
type T2 = { en: string; he: string };

/** How long the line stays on the result (at least), before the next take counts in. */
export const HF_REVIEW_MS = 1800;
/** Automated runs (e2e) look at the review at length: hands-free there only with ?handsfree in the address. */
export const HF_OFF = typeof navigator !== 'undefined' && navigator.webdriver && !new URLSearchParams(typeof location !== 'undefined' ? location.search : '').has('handsfree');

export type HfStep = 'raise' | 'next' | 'again' | 'slower';

/** The hands-free memory per item: the retry rule's run (tempoRule retryStep) and the miss run (missGrade's repeat). */
/**
 * What a hands-free list run says it goes on to after a take, and whether it does. At the end of the list a FRESH item (a
 * passage drawn anew for every take: sight reading, by ear, reharm — storage/freshCall.ts) is not finished: the list is one
 * item, its next take is another passage, so the run continues by itself with "Another passage" until the block's time ends
 * (owner 2026-12-20: every passage needed a Play click, and the line said "that is the list"). Pure.
 */
export function listTail(next: T2 | null | undefined, fresh: boolean): { tail: T2; passage: boolean } {
  const passage = !next && fresh;
  return { tail: nextTail(next, true, passage), passage };
}

export interface HfMemory {
  retry: RetryRun | null;
  miss: MissRun | null;
}
export const hfFresh = (): HfMemory => ({ retry: null, miss: null });

/**
 * What follows a take in a list run: clean → faster when the ladder climbs, else the next item; not clean → the one retry
 * rule (tempoRule retryStep, the same in Drills, Licks and Encore): a counted miss goes slower by its grade (§9.2a), a hold
 * ("almost", slips within the free ones, the right notes in the wrong octave) plays again at the same tempo and the third
 * hold at one tempo steps back one mark; the third not-clean take in a row (holds included) moves on ("we'll come back to
 * it") unless `stay`. Every drop floors at the item's start tempo `start`. `mem` is the caller's ref; `bpm` the take's
 * tempo; `itemId` the item.
 */
export function hfStep(m: TakeMetrics, o: { raise: number | null; mem: { current: HfMemory }; itemId: string; next?: T2 | null; stay?: boolean; bpm?: number; start?: number }): { line: T2; clean: boolean; step: HfStep; bpm?: number } {
  const nextTx = nextTail(o.next);
  const bpm0 = o.bpm ?? m.bpm;
  const npb = m.nps > 0 && m.bpm > 0 ? (m.nps * 60) / m.bpm : 2;
  const nps = (bpm0 * npb) / 60;
  const mem = o.mem.current;
  const g = m.verdict === 'clean' || m.verdict === 'almost' ? null : missGrade(m, { nps, run: mem.miss?.id === o.itemId ? mem.miss : null, ...(o.start ? { start: (o.start * npb) / 60 } : {}) });
  const r = retryStep(mem.retry, o.itemId, bpm0, m.verdict, g, { npb, start: o.start, stay: o.stay });
  o.mem.current = { retry: r.run, miss: r.step === 'next' ? null : nextMissRun(mem.miss, o.itemId, m.verdict, g, null, nps) };
  if (r.step === 'clean') {
    if (o.raise !== null) return { line: RUN_LINES.faster(o.raise), clean: true, step: 'raise' };
    if (o.stay) return { line: RUN_LINES.onceMore(), clean: true, step: 'again' };
    return { line: RUN_LINES.clean(nextTx), clean: true, step: 'next' };
  }
  const ml = missLine(m);
  if (r.step === 'next') return { line: RUN_LINES.comeBack(nextTx), clean: false, step: 'next' };
  if (r.step === 'again') return { line: RUN_LINES.again(ml), clean: false, step: 'again' };
  if (r.step === 'back') return { line: RUN_LINES.littleSlower(ml), clean: false, step: 'slower', bpm: r.bpm };
  return { line: RUN_LINES.slower(ml), clean: false, step: 'slower', bpm: r.bpm };
}

/**
 * The item a hands-free list run (licks, Encore's 12 keys) shows between takes (owner 2026-12-10, "brief before task": the
 * screen matches the words) — the ONE next-item preview of every list run, the list-run twin of the coach's
 * shownCoachTake (../engine/drills/coach.ts). Once the line has announced the next item (`ahead`: hfStep's 'next', the
 * line "Next: …"), the staff, the header and the tempo show THAT item, without the marks of the take just played. The
 * item just played stays while the run is paused (`hold`: Again / Slower act on it), when there is no next item, or when
 * the next one is the same item (its marks are then on the very staff to be played). `same` compares two items (default
 * identity). Pure.
 */
export function hfShown<T>(cur: T, next: T | null | undefined, o: { ahead: boolean; hold?: boolean; same?: (a: T, b: T) => boolean }): { item: T; ahead: boolean } {
  if (next === null || next === undefined || !o.ahead || o.hold || (o.same ? o.same(cur, next) : cur === next)) return { item: cur, ahead: false };
  return { item: next, ahead: true };
}

/** What the hands-free bar shows: the line, and its colour (ok / miss / void — a void or diagnosis line has no verdict). */
export interface HfShow {
  line: T2;
  clean: boolean | null;
  ahead?: boolean;
  /** The line's reading time, from its painting (owner 2026-12-23): the next take never starts before it. */
  read?: LineOnScreen;
}

export interface HfLoopDeps {
  /** Say the line (one utterance). Resolves when done or aborted; may never settle (the cap then cuts it off). */
  speak(line: string, signal: AbortSignal): Promise<void>;
  /** The line / pause state changed (the host re-renders). */
  onChange(): void;
  /** A host holds the next take for a moment (an open report window): given the take's start, true = the host will start it. */
  defer?: (go: () => void) => boolean;
  /**
   * The workout's block time is up (activity.ts blockOver): the next take belongs to the next block, so none starts and
   * `onTimeUp` hands over (walk 2026-12-20: a fresh reading item drew another passage for ~3 min after its block's time).
   */
  timeUp?: () => boolean;
  onTimeUp?: () => void;
  gapMs?: number;
  /** The backstop cap of this class when `speak` already runs under speechWithCap (the hook below): the ceiling. */
  capMs?: (lines: string[]) => number;
  setTimer?: (fn: () => void, ms: number) => unknown;
  clearTimer?: (id: unknown) => void;
  now?: () => number;
  onCut?: () => void;
}

/**
 * THE hands-free loop (ONE-ENGINE item 2, owner 2026-12-18): one line after a take, said once and capped, a short review gap,
 * then the next take by itself; Pause holds it, a rest suggestion holds it until Resume, any note / button takes over. A plain
 * class over BetweenTakes (the piece coach's machine: the speech cap, the skip, pause and rest), so Drills, Licks and Encore —
 * and the piece coach — wait on speech the same way. The hook below only mirrors its state into React.
 */
export class HandsFreeLoop {
  show: HfShow | null = null;
  /** The line that was showing when its take started (the take frame's toast keeps it over the next count-in). */
  last: T2 | null = null;
  private act: (() => void) | null = null;
  private readonly between: BetweenTakes;
  constructor(private readonly d: HfLoopDeps) {
    this.between = new BetweenTakes({
      speak: (lines, signal) => untilAbort(d.speak(lines.join(' '), signal), signal),
      go: () => this.fired(),
      ...(d.capMs ? { capMs: d.capMs } : {}),
      gapMs: d.gapMs ?? HF_REVIEW_MS + 300,
      ...(d.setTimer ? { setTimer: d.setTimer } : {}),
      ...(d.clearTimer ? { clearTimer: d.clearTimer } : {}),
      ...(d.now ? { now: d.now } : {}),
      ...(d.onCut ? { onCut: d.onCut } : {}),
      onPhase: () => d.onChange(),
    });
  }
  get phase(): BetweenPhase {
    return this.between.phase;
  }
  /** Paused by the player, or holding for a rest: nothing starts until Resume. */
  get paused(): boolean {
    return this.between.phase === 'paused' || this.between.phase === 'rest';
  }
  private fired() {
    const a = this.act;
    this.act = null;
    this.last = this.show?.line ?? null;
    this.show = null;
    this.d.onChange();
    if (!a) return;
    if (this.d.timeUp?.()) return this.d.onTimeUp?.();
    if (!this.d.defer?.(a)) a();
  }
  /** After a take: show and say `line`, then run `act` (the next take). `rest`: a break is suggested — held until Resume. */
  schedule(line: T2, clean: boolean | null, act: () => void, o: { ahead?: boolean; rest?: boolean; read?: LineOnScreen } = {}) {
    this.act = act;
    this.show = { line, clean, ...(o.ahead ? { ahead: true } : {}), ...(o.read ? { read: o.read } : {}) };
    this.between.after([line.en], { rest: !!o.rest, ...(o.read ? { read: o.read } : {}) });
    this.d.onChange();
  }
  /** The Pause / Resume button. */
  toggle() {
    if (this.between.phase === 'paused') this.between.resume();
    else if (this.between.phase === 'rest') this.between.continueRest();
    else {
      this.between.pause();
      // owner 2026-12-18: Pause shows the clean score (the shared marks surfaces clear)
      clearMarksNow();
    }
  }
  /** Skip the rest of the line and the gap (a note played, "Next"). */
  skip() {
    this.between.skip();
  }
  /** The player takes over (another button), or the screen closes: nothing pending fires. */
  stop() {
    this.between.stop();
    this.act = null;
    this.show = null;
    this.last = null;
    this.d.onChange();
  }
}

/** The hands-free bar and its timer: schedule a line and what follows it; Pause holds it; any other review button takes over.
 *  `ahead` (hfShown): the scheduled line announces the next item — the run shows it at once, until Pause.
 *  `defer`: a host that holds the next count-in (Drills: an open fingering report window) is handed the take to start. */
export function useHandsFree(lang: Lang, o: { defer?: (go: () => void) => boolean } = {}) {
  const [, setRev] = useState(0);
  const opts = useRef(o);
  opts.current = o;
  const ref = useRef<HandsFreeLoop | null>(null);
  if (!ref.current)
    ref.current = new HandsFreeLoop({
      // Q47 (owner 2026-12-06): one spoken line, in English whatever the screen's language (the one take speaker)
      // the same cap as the piece coach (between.ts speechWithCap): a voice that is making its clip is waited for, one that never starts is cut
      speak: (line, signal) => {
        const ac = new AbortController();
        if (signal.aborted) ac.abort();
        else signal.addEventListener('abort', () => ac.abort(), { once: true });
        const progress = new SpeechProgress();
        return speechWithCap(speakTake(tts, 'en', ac.signal, { feedback: [line] }, { progress }).done.catch(() => {}), ac, [line], undefined, progress);
      },
      capMs: speechCeilingMs, // `speak` above runs under speechWithCap; the loop's own cap is only the ceiling behind it
      onChange: () => setRev((n) => n + 1),
      defer: (go) => opts.current.defer?.(go) ?? false,
      timeUp: blockOver,
      onTimeUp: expireBlock,
    });
  const loop = ref.current;
  useEffect(() => () => loop.stop(), [loop]);
  const miss = useRef<HfMemory>(hfFresh());
  const he = lang === 'he';
  const hf = loop.show;
  const paused = loop.paused;
  usePainted(hf?.read ?? null);
  // a pause (or a suggested rest) is no active time: the block's clock stops with it, the 15 s input grace included
  useEffect(() => {
    if (!paused) return;
    pauseActivity();
    return () => resumeActivity();
  }, [paused]);
  /** The bar over a review; `lineAttrs` rides on its line (Drills: the diagnosis line marker). */
  const barWith = (lineAttrs?: Record<string, string>) =>
    hf ? (
      <div className={`coach-bar ${hf.clean ? 'ok' : hf.clean === null ? 'void' : 'miss'}`} data-hf-bar="1">
        <p className="coach-line" aria-live="polite" {...lineAttrs}>
          {glueTempo(hf.line[lang])}
        </p>
        <span className="coach-btns">
          <button type="button" className="icon-btn" onClick={() => loop.toggle()} aria-label={paused ? (he ? 'להמשיך' : 'Resume') : he ? 'השהיה' : 'Pause'} data-hf-pause={paused ? 'paused' : 'running'}>
            <Icon k={paused ? 'play' : 'pause'} size={18} />
          </button>
        </span>
      </div>
    ) : null;
  /** The take frame between takes (design harvest item 5, mockup frame 7): the take's line with Pause, and the result as a
   *  toast over the staff with Next — instead of the bar over a review card. Null when paused (the host shows its review). */
  const frameWith = (l: { /** The take's own signature: the line keeps its height, so the staff under it keeps its place. */ sig?: ReactNode; what: ReactNode; bpm: number; target?: number | null; unit?: string }) =>
    hf && !paused ? (
      <>
        <TakeLine sig={l.sig} what={l.what} bpm={l.bpm} target={l.target} unit={l.unit} toggle={<TakeToggle paused={false} lang={lang} onToggle={() => loop.toggle()} data-hf-pause="running" />} data-take-line="hf" />
        <Toast
          data-hf-bar="1"
          data-hf-toast-line="1"
          action={
            <Button size="sm" variant="ghost" onClick={() => loop.skip()} data-hf-next="1">
              {he ? 'הלאה' : 'Next'}
            </Button>
          }
        >
          {glueTempo(hf.line[lang])}
        </Toast>
      </>
    ) : null;
  /** The same line kept over the next take's count-in and start, until it fades (kit Toast). */
  const after = !hf && loop.last ? (
    <Toast key={loop.last.en} data-hf-toast-line="after">
      {glueTempo(loop.last[lang])}
    </Toast>
  ) : null;
  /** A button of the review pressed (not the bar's, not a calibration label's): the player takes over, the timer stops. */
  const takeOver = (e: React.MouseEvent) => {
    const b = (e.target as HTMLElement).closest('button');
    if (hf && b && !b.closest('[data-hf-bar], [data-take-line="hf"]') && !b.closest('[data-diag-ask]')) loop.stop();
  };
  /** The line announced the next item and the run is not paused: show it (hfShown). */
  const ahead = !!hf?.ahead && !paused;
  return {
    hf,
    paused,
    bar: barWith(),
    barWith,
    frameWith,
    after,
    schedule: (line: T2, clean: boolean | null, act: () => void, so: { ahead?: boolean; rest?: boolean } = {}) => loop.schedule(line, clean, act, { ...so, read: lineOnScreen(line[lang]) }),
    stop: () => loop.stop(),
    skip: () => loop.skip(),
    /** Pause / Resume (the take frame's one toggle, design harvest 2026-12-21; the bar's own button does the same). */
    toggle: () => loop.toggle(),
    takeOver,
    miss,
    ahead,
  };
}
