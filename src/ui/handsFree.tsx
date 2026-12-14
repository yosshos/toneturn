// Hands-free between takes (owner 2026-11-21, made app-wide 2026-11-25: "practice IS continuous"): after a take one short
// line (spoken / shown), then the next take follows by itself — again, slower, faster, or the next item — with no button.
// A small Pause holds it; any other button of the review (Again, Slower, Loop, Share …) takes over. A new kind of task
// still opens with its brief (taskBrief.ts: the count-in waits for Ready). Used by the Licks tile and Encore; the
// technique screen has its own copy inside its run (Drills.tsx).
import { useEffect, useRef, useState } from 'react';
import type { TakeMetrics } from '../engine/drills/types';
import { missLine } from '../engine/drills/coach';
import { nextTail, RUN_LINES } from '../engine/drills/coachPhrases';
import { missGrade, nextMissRun, retryStep, type MissRun, type RetryRun } from '../engine/drills/tempoRule';
import { tts } from './services';
import { Icon } from './icons';
import { glueTempo } from '../engine/drills/isoLatin';

type Lang = 'he' | 'en';
type T2 = { en: string; he: string };

/** How long the line stays on the result (at least), before the next take counts in. */
export const HF_REVIEW_MS = 1800;
/** Automated runs (e2e) look at the review at length: hands-free there only with ?handsfree in the address. */
export const HF_OFF = typeof navigator !== 'undefined' && navigator.webdriver && !new URLSearchParams(typeof location !== 'undefined' ? location.search : '').has('handsfree');

export type HfStep = 'raise' | 'next' | 'again' | 'slower';

/** The hands-free memory per item: the retry rule's run (tempoRule retryStep) and the miss run (missGrade's repeat). */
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

/** The hands-free bar and its timer: schedule a line and what follows it; Pause holds it; any other review button takes over.
 *  `ahead` (hfShown): the scheduled line announces the next item — the run shows it at once, until Pause. */
export function useHandsFree(lang: Lang) {
  const [hf, setHf] = useState<{ line: T2; clean: boolean; ahead?: boolean } | null>(null);
  const [paused, setPaused] = useState(false);
  const timer = useRef<number | null>(null);
  const speech = useRef<AbortController | null>(null);
  const action = useRef<(() => void) | null>(null);
  const miss = useRef<HfMemory>(hfFresh());
  const stop = () => {
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = null;
    speech.current?.abort();
    action.current = null;
    setHf(null);
    setPaused(false);
  };
  useEffect(() => () => (timer.current && window.clearTimeout(timer.current), speech.current?.abort()), []);
  const schedule = (line: T2, clean: boolean, act: () => void, o: { ahead?: boolean } = {}) => {
    action.current = act;
    setHf({ line, clean, ...(o.ahead ? { ahead: true } : {}) });
    setPaused(false);
    speech.current?.abort();
    const sp = new AbortController();
    speech.current = sp;
    const t0 = performance.now();
    void tts
      // Q47 (owner 2026-12-06): one spoken line, in English whatever the screen's language
      .speakOne([line.en], sp.signal)
      .catch(() => {})
      .then(() => {
        if (sp.signal.aborted) return;
        timer.current = window.setTimeout(() => {
          timer.current = null;
          const a = action.current;
          action.current = null;
          setHf(null);
          a?.();
        }, Math.max(0, HF_REVIEW_MS - (performance.now() - t0)) + 300);
      });
  };
  const he = lang === 'he';
  const bar = hf ? (
    <div className={`coach-bar ${hf.clean ? 'ok' : 'miss'}`} data-hf-bar="1">
      <p className="coach-line" aria-live="polite">
        {glueTempo(hf.line[lang])}
      </p>
      <span className="coach-btns">
        <button
          type="button"
          className="icon-btn"
          onClick={() => {
            if (paused) {
              setPaused(false);
              const a = action.current;
              action.current = null;
              setHf(null);
              a?.();
            } else {
              setPaused(true);
              if (timer.current) window.clearTimeout(timer.current);
              timer.current = null;
              speech.current?.abort();
            }
          }}
          aria-label={paused ? (he ? 'להמשיך' : 'Resume') : he ? 'השהיה' : 'Pause'}
          data-hf-pause={paused ? 'paused' : 'running'}
        >
          <Icon k={paused ? 'play' : 'pause'} size={18} />
        </button>
      </span>
    </div>
  ) : null;
  /** A button of the review pressed (not the bar's): the player takes over, the timer stops. */
  const takeOver = (e: React.MouseEvent) => {
    const b = (e.target as HTMLElement).closest('button');
    if (hf && b && !b.closest('[data-hf-bar]')) stop();
  };
  /** The line announced the next item and the run is not paused: show it (hfShown). */
  const ahead = !!hf?.ahead && !paused;
  return { hf, paused, bar, schedule, stop, takeOver, miss, ahead };
}
