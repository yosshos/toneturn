// L-024 follow-up (2026-12-09): "By key" waited 13 s for its index on a fast laptop and, with the CPU busy, never came
// (the build restarted from nothing every time the screen remounted). Now one shared job per settings key, outside the
// screen: started in idle time after the app starts (drillWarm.ts), read from the device's save when there is one
// (keyIndexCache.ts), otherwise built spec by spec between frames and then saved in idle time. A screen that needs it
// asks for it urgently: the same job goes on with bigger slices on a timer, and a watchdog starts its slices again when
// no step ran for WATCHDOG_MS. The rest is never built in one go (owner 2026-12-23: 20–27 s of a frozen page, 3 s into a
// by-key take on a cold device), and while a take is on nothing is built: the job waits for the screen after it.
// Progress is the share of specs folded, for the screen's bar.

import type { DrillSettings } from '../engine/drills/types';
import type { FamilyDef } from '../engine/drills/generate';
import { keyIndexBuild, type KeyIndex } from '../engine/drills/keyIndex';
import { FAMILY_FACETS } from '../engine/drills/keyFacet';
import { specWarmSteps } from '../engine/drills/plan';
import { keyIndexStamp, restoreKeyIndex, saveKeyIndexSteps, type SavedKeyIndex } from '../engine/drills/keyIndexCache';
import { indexedKV, memoryKV, type KV } from '../storage/kv';
import { APP_BUILT, APP_COMMIT, APP_VERSION } from '../version';
import { practiceBusy } from './activity';
import { reportBackgroundError, runSliced, type IdleJob } from './idleWork';
import { profileOf } from '../engine/registry/owner';

type Order = DrillSettings['keyOrder'];

/** The settings key of an index (null: drums have no key pages). Every drill setting, as the screen always keyed it. */
export const keyIndexKey = (ds: DrillSettings, bassTuning: string | undefined | null): string | null => (profileOf(ds.instrument).range === null ? null : `${JSON.stringify(ds)}|${bassTuning ?? ''}`);

/** No step for this long while a screen waits (the page visible, no take on): the slices start again. */
export const WATCHDOG_MS = 2500;
/** The device's save is read for at most this long before the build starts anyway. */
export const LOAD_WAIT_MS = 3000;
/**
 * An urgent slice (the screen waits on a progress bar; input and paint still get in between, every URGENT_GAP_MS). 16 ms
 * slices made the cold build slower than the old one (26 s → 34 s, measured 2026-12-09): a 40 ms slice keeps the bar
 * moving and spends ~90 % of the time on the build.
 */
const URGENT_SLICE_MS = 40;
/** The save's slices (idle time, after the index is shown): a few long ones rather than thousands of 8 ms ones. */
const SAVE_SLICE_MS = 24;

const SAVE_KEY = 'keyIndex';
let kv: KV | null = null;
const store = (): KV => (kv ??= typeof indexedDB !== 'undefined' ? indexedKV('toneturn-keyidx', 'kv') : memoryKV());
/** Tests: a store of their own. */
export const setKeyIndexKV = (k: KV | null) => void (kv = k);

export interface KeyIndexState {
  key: string;
  idx: KeyIndex | null;
  /** 0..100, never down. */
  pct: number;
  /** Where the index came from (measurement, tests). */
  from?: 'saved' | 'built';
}

interface Job extends KeyIndexState {
  urgent: boolean;
  steps: Iterator<() => void> | null;
  runner: IdleJob | null;
  lastStepAt: number;
  watchdog: ReturnType<typeof setInterval> | null;
  saver: IdleJob | null;
  build: ReturnType<typeof keyIndexBuild> | null;
  dead: boolean;
  /** The job's source: the families (read once), the key order, the save's stamp. */
  fams: () => FamilyDef[];
  order: Order;
  stamp: (f: FamilyDef[]) => string;
}

let job: Job | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((f) => f());

/** The index's state for a key (null when no job runs for it). */
export function keyIndexState(key: string | null): KeyIndexState | null {
  return key && job?.key === key ? { key: job.key, idx: job.idx, pct: job.pct, ...(job.from ? { from: job.from } : {}) } : null;
}

/** Called on every change of the job (progress, done). */
export function subscribeKeyIndex(f: () => void): () => void {
  listeners.add(f);
  return () => void listeners.delete(f);
}

function stop(j: Job) {
  j.dead = true;
  j.runner?.cancel();
  j.saver?.cancel();
  if (j.watchdog) clearInterval(j.watchdog);
}

function setPct(j: Job, pct: number) {
  if (pct > j.pct) {
    j.pct = pct;
    if (job === j) notify();
  }
}

function finish(j: Job, idx: KeyIndex, from: KeyIndexState['from']) {
  if (j.dead || j.idx) return;
  j.idx = idx;
  j.pct = 100;
  j.from = from;
  j.runner?.cancel();
  j.runner = null;
  if (j.watchdog) clearInterval(j.watchdog);
  j.watchdog = null;
  if (job === j) notify();
}

function startRunner(j: Job) {
  if (!j.steps || j.dead || j.idx) return;
  j.runner?.cancel();
  const steps = j.steps;
  const tracked: Iterable<() => void> = {
    [Symbol.iterator]: () => ({
      next: () => {
        const r = steps.next();
        return r.done ? r : { done: false, value: () => (r.value(), (j.lastStepAt = Date.now())) };
      },
    }),
  };
  j.runner = runSliced(tracked, () => j.build && finish(j, j.build.index, 'built'), j.urgent ? { urgent: true, sliceMs: URGENT_SLICE_MS } : {});
}

function startWatchdog(j: Job) {
  if (j.watchdog || j.idx || j.dead || typeof window === 'undefined') return;
  j.lastStepAt = Date.now();
  j.watchdog = setInterval(() => {
    if (j.idx || j.dead) return void (j.watchdog && clearInterval(j.watchdog));
    // a take on (or a hidden page): idleWork holds the slices on purpose, that is no stall
    if (practiceBusy() || (typeof document !== 'undefined' && document.hidden)) return void (j.lastStepAt = Date.now());
    // (still reading the save: LOAD_WAIT_MS starts the build) no step for too long: its slices start again
    if (j.steps && Date.now() - j.lastStepAt > WATCHDOG_MS) {
      j.lastStepAt = Date.now();
      startRunner(j);
    }
  }, 250);
}

/** The build's steps with each spec's drills generated one a step just before it is folded (a spec's 12 keys in one step
 *  held the page for 100–400 ms while the 12 keys were already on screen). The fold steps come in the families' order. */
function* warmed(steps: Iterator<() => void>, fams: FamilyDef[], order: Order): Generator<() => void> {
  const one = () => steps.next();
  const first = one();
  if (first.done) return;
  yield first.value;
  for (const f of fams)
    if (FAMILY_FACETS[f.id]?.scope !== 'neutral')
      for (const l of f.levels)
        for (let k = 0; k < l.specs.length; k++) {
          yield* specWarmSteps(l, k, order);
          const r = one();
          if (r.done) return;
          yield r.value;
        }
  for (let r = one(); !r.done; r = one()) yield r.value;
}

function beginBuild(j: Job, fams = j.fams(), order = j.order) {
  if (j.steps || j.idx || j.dead) return;
  const b = keyIndexBuild(fams, order, (pct) => setPct(j, pct));
  j.build = b;
  j.steps = warmed(b.steps, fams, order);
  j.lastStepAt = Date.now();
  // saved once built (idle time); a restored index is never saved again
  const onBuilt = () => {
    if (j.dead || !j.idx || j.from === 'saved') return;
    const out: { saved?: SavedKeyIndex } = {};
    j.saver = runSliced(
      saveKeyIndexSteps(j.idx, order, j.stamp(fams), out),
      () => {
        if (out.saved) void store().set(SAVE_KEY, out.saved).catch((e) => reportBackgroundError('keyIndexSave', e));
      },
      { sliceMs: SAVE_SLICE_MS },
    );
  };
  const unsub = subscribeKeyIndex(() => {
    if (j.idx || j.dead) {
      unsub();
      if (j.idx) onBuilt();
    }
  });
  startRunner(j);
}

interface JobSrc {
  fams: () => FamilyDef[];
  order: Order;
}

/**
 * Start (or join) the index for `key`; `urgent` when a screen waits on it. Never restarts a job that runs for the same
 * key: its progress is kept across screens and remounts.
 */
export function ensureKeyIndex(key: string, src: JobSrc, urgent = false): KeyIndexState {
  if (job?.key !== key) {
    if (job) stop(job);
    let famsMemo: FamilyDef[] | null = null;
    const j: Job = {
      key,
      idx: null,
      pct: 0,
      urgent,
      steps: null,
      runner: null,
      lastStepAt: Date.now(),
      watchdog: null,
      saver: null,
      build: null,
      dead: false,
      fams: () => (famsMemo ??= src.fams()),
      order: src.order,
      stamp: (f) => keyIndexStamp({ version: `${APP_VERSION}|${APP_COMMIT}|${APP_BUILT}`, key, fams: f }),
    };
    job = j;
    if (urgent) startWatchdog(j);
    // the device's save first (at most LOAD_WAIT_MS), else the build
    let settled = false;
    const toBuild = () => {
      if (settled) return;
      settled = true;
      beginBuild(j);
    };
    const wait = setTimeout(toBuild, LOAD_WAIT_MS);
    void store()
      .get<SavedKeyIndex>(SAVE_KEY)
      .then((saved) => {
        if (settled || j.dead) return;
        clearTimeout(wait);
        const fams = j.fams();
        const idx = saved ? restoreKeyIndex(saved, fams, j.order, j.stamp(fams)) : null;
        if (idx) {
          settled = true;
          finish(j, idx, 'saved');
        } else toBuild();
      })
      .catch(() => (clearTimeout(wait), toBuild()));
  } else if (urgent && !job.urgent && !job.idx) {
    job.urgent = true;
    startWatchdog(job);
    if (job.steps) startRunner(job);
  }
  return keyIndexState(key)!;
}

/** Tests: forget the job. */
export function resetKeyIndexJob() {
  if (job) stop(job);
  job = null;
}
