// SPEC-EAR-SUNG-CHORD §3.2.4 (S6 of round 13): the staff latch shared by the lesson controller and Vocal.
import { describe, expect, it } from 'vitest';
import { abortableSleep, createStaffLatch } from '../src/game/staffLatch';
import { Cancelled } from '../src/game/adapters';

/** A sleep that resolves only on advance(); records each ms; rejects at once on abort. */
function manualSleep() {
  const sleeps: number[] = [];
  const pending = new Set<{ ms: number; resolve: () => void }>();
  const sleep = (ms: number, signal: AbortSignal) => {
    sleeps.push(ms);
    if (signal.aborted) return Promise.reject(new Cancelled());
    return new Promise<void>((resolve, reject) => {
      const e = {
        ms,
        resolve: () => {
          signal.removeEventListener('abort', onAbort);
          pending.delete(e);
          resolve();
        },
      };
      const onAbort = () => {
        pending.delete(e);
        reject(new Cancelled());
      };
      signal.addEventListener('abort', onAbort, { once: true });
      pending.add(e);
    });
  };
  const advance = (ms: number) => [...pending].filter((e) => e.ms <= ms).forEach((e) => e.resolve());
  return { sleep, sleeps, advance, pending };
}
const flush = () => new Promise((r) => setTimeout(r, 0));

describe('staffLatch', () => {
  it("signal before wait: 'latched' and no sleep", async () => {
    const l = createStaffLatch();
    const m = manualSleep();
    l.signal('q1');
    await expect(l.wait('q1', new AbortController().signal, m.sleep)).resolves.toBe('latched');
    expect(m.sleeps).toEqual([]);
  });

  it("wait then signal: 'signal' before the sleep ends, and the sleep is stopped", async () => {
    const l = createStaffLatch();
    const m = manualSleep();
    const p = l.wait('q1', new AbortController().signal, m.sleep);
    expect(m.sleeps).toEqual([1500]);
    l.signal('q1');
    await expect(p).resolves.toBe('signal');
    expect(m.pending.size).toBe(0);
  });

  it("another id does not resolve it; advance(1500) gives 'timeout'", async () => {
    const l = createStaffLatch();
    const m = manualSleep();
    let got: string | null = null;
    const p = l.wait('q2', new AbortController().signal, m.sleep).then((x) => (got = x));
    l.signal('q1');
    await flush();
    expect(got).toBeNull();
    m.advance(1500);
    await p;
    expect(got).toBe('timeout');
    // the latch holds the last id only: q1 now, so q2 waits again next time
    const m2 = manualSleep();
    void l.wait('q2', new AbortController().signal, m2.sleep);
    expect(m2.sleeps).toEqual([1500]);
  });

  it('abort: the wait rejects and its registration is gone (a later signal resolves nothing)', async () => {
    const l = createStaffLatch();
    const m = manualSleep();
    const ac = new AbortController();
    const p = l.wait('q1', ac.signal, m.sleep);
    ac.abort();
    await expect(p).rejects.toBeInstanceOf(Cancelled);
    expect(m.pending.size).toBe(0);
    l.signal('q1'); // no throw, nothing pending
    await expect(l.wait('q1', new AbortController().signal, m.sleep)).resolves.toBe('latched');
    // an already aborted signal rejects at once
    const dead = new AbortController();
    dead.abort();
    await expect(l.wait('q9', dead.signal, m.sleep)).rejects.toBeInstanceOf(Cancelled);
  });

  it("a new question's wait clears a stale id: the old question's id no longer latches", async () => {
    const l = createStaffLatch();
    const m = manualSleep();
    l.signal('q1');
    const p = l.wait('q2', new AbortController().signal, m.sleep);
    m.advance(1500);
    await expect(p).resolves.toBe('timeout');
    const m2 = manualSleep();
    void l.wait('q1', new AbortController().signal, m2.sleep);
    expect(m2.sleeps).toEqual([1500]);
  });

  it('two waits on one id both resolve on its signal', async () => {
    const l = createStaffLatch();
    const m = manualSleep();
    const a = l.wait('q1', new AbortController().signal, m.sleep);
    const b = l.wait('q1', new AbortController().signal, m.sleep);
    l.signal('q1');
    await expect(Promise.all([a, b])).resolves.toEqual(['signal', 'signal']);
  });

  it('abortableSleep resolves after its time and rejects (Cancelled) on abort', async () => {
    await expect(abortableSleep(1, new AbortController().signal)).resolves.toBeUndefined();
    const ac = new AbortController();
    const p = abortableSleep(10_000, ac.signal);
    ac.abort();
    await expect(p).rejects.toBeInstanceOf(Cancelled);
    const dead = new AbortController();
    dead.abort();
    await expect(abortableSleep(1, dead.signal)).rejects.toBeInstanceOf(Cancelled);
  });

  it("with abortableSleep a missing signal times out ('timeout') on real time", async () => {
    const l = createStaffLatch();
    await expect(l.wait('q1', new AbortController().signal, abortableSleep, 5)).resolves.toBe('timeout');
  });
});
