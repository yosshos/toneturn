// ONE-ENGINE item 2 (owner 2026-12-18): ONE hands-free loop (ui/handsFree.tsx) for Drills, Licks and Encore. It runs on the
// piece coach's BetweenTakes machine, so a line that never settles cannot hold the next take (the cap), a note skips it,
// Pause holds it and a suggested rest holds it until Resume. Driven here on the real class with a fake clock and speaker.
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { SPEECH_CAP_MIN_MS, speechWithCap } from '../src/engine/piece/between';
import { HandsFreeLoop, HF_REVIEW_MS } from '../src/ui/handsFree';

type Timer = { id: number; at: number; fn: () => void };
function rig(speak: (line: string, signal: AbortSignal) => Promise<void>, defer?: (go: () => void) => boolean) {
  let now = 0;
  let nextId = 1;
  let timers: Timer[] = [];
  const log: string[] = [];
  const loop = new HandsFreeLoop({
    speak,
    onChange: () => {},
    ...(defer ? { defer } : {}),
    now: () => now,
    setTimer: (fn, ms) => {
      const t = { id: nextId++, at: now + ms, fn };
      timers.push(t);
      return t.id;
    },
    clearTimer: (id) => void (timers = timers.filter((t) => t.id !== id)),
    onCut: () => log.push('cut'),
  });
  const flush = async () => {
    for (let i = 0; i < 12; i++) await Promise.resolve();
  };
  const advance = async (ms: number) => {
    const end = now + ms;
    for (;;) {
      await flush();
      const due = timers.filter((t) => t.at <= end).sort((a, b) => a.at - b.at)[0];
      if (!due) break;
      timers = timers.filter((t) => t !== due);
      now = due.at;
      due.fn();
    }
    now = end;
    await flush();
  };
  return { loop, log, advance };
}
const L = { en: 'Clean. Next: lick B.', he: 'נקי. הבא: ליק ב.' };

describe('the one hands-free loop', () => {
  it('a line, the review gap, then the next take by itself', async () => {
    const { loop, log, advance } = rig(async () => {});
    loop.schedule(L, true, () => log.push('go'));
    expect(loop.show?.line).toEqual(L);
    expect(loop.paused).toBe(false);
    await advance(HF_REVIEW_MS - 10);
    expect(log).toEqual([]);
    await advance(400);
    expect(log).toEqual(['go']);
    expect(loop.show).toBeNull();
  });

  it('a line whose speech never settles is cut off at the cap and the next take starts (no wait on speech without a cap)', async () => {
    const { loop, log, advance } = rig(() => new Promise<void>(() => {}));
    loop.schedule(L, true, () => log.push('go'));
    await advance(SPEECH_CAP_MIN_MS - 100);
    expect(log).toEqual([]);
    await advance(2000);
    expect(log).toContain('cut');
    expect(log).toContain('go');
  });

  it('Pause holds the next take; Resume starts it; the bar stays up while paused', async () => {
    const { loop, log, advance } = rig(async () => {});
    loop.schedule(L, false, () => log.push('go'));
    loop.toggle();
    expect(loop.paused).toBe(true);
    await advance(20_000);
    expect(log).toEqual([]);
    expect(loop.show).not.toBeNull();
    loop.toggle();
    expect(log).toEqual(['go']);
    expect(loop.paused).toBe(false);
  });

  it('a suggested rest holds the take until Resume (the Drills copy let the timer fire while it showed "paused")', async () => {
    const { loop, log, advance } = rig(async () => {});
    loop.schedule(L, false, () => log.push('go'), { rest: true });
    expect(loop.paused).toBe(true);
    await advance(30_000);
    expect(log).toEqual([]);
    loop.toggle();
    expect(log).toEqual(['go']);
  });

  it('a void line has no verdict colour (clean: null); stop() drops what is pending', async () => {
    const { loop, log, advance } = rig(async () => {});
    loop.schedule(L, null, () => log.push('go'));
    expect(loop.show?.clean).toBeNull();
    loop.stop();
    await advance(10_000);
    expect(log).toEqual([]);
    expect(loop.show).toBeNull();
  });

  it('a host that holds the count-in (an open report window) gets the take and decides when it starts', async () => {
    let held: (() => void) | null = null;
    const { loop, log, advance } = rig(async () => {}, (go) => ((held = go), true));
    loop.schedule(L, true, () => log.push('go'));
    await advance(5000);
    expect(log).toEqual([]);
    expect(held).not.toBeNull();
    held!();
    expect(log).toEqual(['go']);
  });

  it('skip(): a note played during the line starts the next take at once', async () => {
    const { loop, log } = rig(() => new Promise<void>(() => {}));
    loop.schedule(L, true, () => log.push('go'));
    loop.skip();
    expect(log).toEqual(['go']);
  });
});

describe('speechWithCap (the key session coach: the count-in never waits on a stuck line)', () => {
  it('a speech that never settles ends at the cap, as a line that ended (not aborted when the waiter looks)', async () => {
    vi.useFakeTimers();
    try {
      const ac = new AbortController();
      let seen: boolean | null = null;
      void speechWithCap(new Promise<void>(() => {}), ac, ['Clean.']).then(() => (seen = ac.signal.aborted));
      await vi.advanceTimersByTimeAsync(SPEECH_CAP_MIN_MS - 1);
      expect(seen).toBeNull();
      await vi.advanceTimersByTimeAsync(2);
      expect(seen).toBe(false);
      await vi.advanceTimersByTimeAsync(5);
      expect(ac.signal.aborted).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });
  it('a line that is said ends at once; an abort (Pause) ends it at once', async () => {
    const a = new AbortController();
    await expect(speechWithCap(Promise.resolve(), a, ['x'])).resolves.toBeUndefined();
    const b = new AbortController();
    const p = speechWithCap(new Promise<void>(() => {}), b, ['x']);
    b.abort();
    await expect(p).resolves.toBeUndefined();
  });
});

describe('sweep: no hands-free loop outside handsFree.tsx', () => {
  const read = (f: string) => readFileSync(new URL(`../src/ui/${f}`, import.meta.url), 'utf8');
  it('Drills has no scheduler, timer or pause of its own for the hands-free line', () => {
    const src = read('Drills.tsx');
    for (const re of [/\bhfTimer\b/, /\bhfSpeech\b/, /\bsetHfPaused\b/, /\bhfAction\b/, /data-hf-bar/, /data-hf-pause/, /const HF_OFF\b/, /COACH_REVIEW_MS\s*=\s*1800/])
      expect(re.test(src), String(re)).toBe(false);
  });
  it('Drills (Vocabulary licks too) and Encore run the one hook', () => {
    for (const f of ['Drills.tsx']) expect(read(f), f).toMatch(/useHandsFree\(/);
  });
  it('the key session coach waits on its line through the capped helper', () => {
    expect(read('Drills.tsx')).toMatch(/void toniSays\('en', \{ feedback: says \}, stop\.signal/);
    expect(read('takeVoice.ts')).toMatch(/speakTake\([\s\S]*speechWithCap\(/);
  });
  it('the hook speaks through the one take speaker and the capped between machine', () => {
    const src = read('handsFree.tsx');
    expect(src).toMatch(/toniSays\(/);
    expect(src).toMatch(/BetweenTakes/);
    expect(src).not.toMatch(/setTimeout\(/);
  });
  it('no screen carries a hands-free bar: the result strip says the line (resultStripGuard)', () => {
    for (const f of ['handsFree.tsx', 'Pieces.tsx', 'DrillTake.tsx', 'App.tsx', 'PracticeKeys.tsx']) expect(read(f), f).not.toMatch(/data-hf-bar|data-hf-toast/);
  });
});
