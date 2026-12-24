// Walk 2026-12-20, findings 2 and 4. The workout runner owns the block's time:
//  2. a hands-free list run (a fresh reading item draws another passage after every take) must not start a take once its
//     block's time is up — the next take belongs to the next block — and the run hands over at once;
//  4. Pause is no active time: the block's `used` does not grow during a pause (the 15 s input grace included), and the
//     coach's own clock does not count it.
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { InputLog, activeSpan } from '../src/engine/activeTime';
import { creditLive, fillBlock, liveLeftMs, startRun, type Block } from '../src/engine/workout2';
import { HandsFreeLoop } from '../src/ui/handsFree';
import { shiftedBy, sessionStartOf, type CoachState } from '../src/engine/drills/coach';

const blocks = (): Block[] => [
  { id: 'da-reading', target: { kind: 'family', family: 'k-read', sight: true, axis: 'reading' }, minutes: 3 },
  { id: 'da-harmony', target: { kind: 'rung', rung: 'cadences-1', group: 'major', axis: 'harmony', cells: [] }, minutes: 3 },
];

describe('finding 2: a block whose time is up starts no further take', () => {
  it('liveLeftMs: the run\'s number less the active time not booked yet; 0 = the next take is the next block\'s', () => {
    const r = startRun('2026-12-20', blocks());
    expect(liveLeftMs(r, 0, 0, 0)).toBe(180_000);
    expect(liveLeftMs(r, 0, 100_000, 40_000)).toBe(120_000);
    expect(liveLeftMs(r, 0, 180_000, 0)).toBeLessThanOrEqual(0);
    // booked by the live clock: used 180 s, nothing uncredited
    const booked = creditLive(r, 'da-reading', 180_000, 0).run;
    expect(liveLeftMs(booked, 0, 180_000, 180_000)).toBe(0);
  });

  it('fillBlock: a block whose last take ended a moment before its time is full and hands over; with more left nothing is booked', () => {
    const near = creditLive(startRun('2026-12-20', blocks()), 'da-reading', 177_000, 0).run;
    const full = fillBlock(near, 'da-reading', 5000);
    expect([full.used['da-reading'], full.at, full.between]).toEqual([180_000, 1, 'da-reading']);
    const far = creditLive(startRun('2026-12-20', blocks()), 'da-reading', 170_000, 0).run;
    expect(fillBlock(far, 'da-reading', 5000)).toBe(far);
    expect(fillBlock(near, 'none', 5000)).toBe(near);
  });

  const rig = (timeUp: () => boolean) => {
    const log: string[] = [];
    let timers: { id: number; at: number; fn: () => void }[] = [];
    let now = 0;
    let id = 0;
    const loop = new HandsFreeLoop({
      speak: async () => {},
      onChange: () => {},
      timeUp,
      onTimeUp: () => log.push('handover'),
      now: () => now,
      setTimer: (fn, ms) => {
        const t = { id: ++id, at: now + ms, fn };
        timers.push(t);
        return t.id;
      },
      clearTimer: (x) => void (timers = timers.filter((t) => t.id !== x)),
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
  };
  it('the shared hands-free loop: time left, the next take starts; 0 ms left, it never does and the run hands over', async () => {
    let left = 5000;
    const { loop, log, advance } = rig(() => left <= 0);
    loop.schedule({ en: 'Clean. Another passage.', he: 'נקי. קטע נוסף.' }, true, () => log.push('take'));
    await advance(5000);
    expect(log).toEqual(['take']);
    left = 0;
    loop.schedule({ en: 'Clean. Another passage.', he: 'נקי. קטע נוסף.' }, true, () => log.push('take'));
    await advance(5000);
    expect(log).toEqual(['take', 'handover']);
  });
  it('played run 2026-12-23: the last take of a block is said as it went, then the hand-over; a line that would end past the time is the last one too', async () => {
    const said: unknown[] = [];
    const log: string[] = [];
    const within: (number | undefined)[] = [];
    let last = false;
    const timers: (() => void)[] = [];
    const loop = new HandsFreeLoop({
      speak: async (_l, _s, v) => void said.push(v),
      onChange: () => {},
      timeUp: (w) => (within.push(w), last && w !== undefined), // up by the end of the line, not yet now
      onTimeUp: () => log.push('handover'),
      setTimer: (fn) => timers.push(fn),
      clearTimer: () => {},
    });
    const flush = async () => {
      for (let i = 0; i < 12; i++) await Promise.resolve();
      timers.splice(0).slice(-1).forEach((f) => f());
    };
    loop.schedule({ en: 'Clean. Faster: ♩69.', he: '' }, true, () => log.push('take'), { bpm: 69, next: { again: true, bpm: 69 } });
    expect(loop.show?.last).toBeUndefined();
    await flush();
    last = true;
    loop.schedule({ en: 'Clean. Faster: ♩74.', he: '' }, true, () => log.push('take'), { bpm: 74, next: { again: true, bpm: 74 } });
    expect(loop.show).toMatchObject({ last: true, clean: true });
    expect(loop.show?.bpm).toBeUndefined();
    await flush();
    expect(log).toEqual(['take', 'handover']);
    expect(said).toEqual([{ clean: true, next: { again: true, bpm: 69 } }, { clean: true, last: true }]);
    expect(within).toContain(5000);
  });
  it('guard: every screen that starts takes by itself (each `new BetweenTakes`) asks the block clock before the next one', () => {
    // played run 2026-12-23: the piece coach never asked, and went on 4 to 8 minutes past its Repertoire block
    expect(readFileSync('src/ui/Pieces.tsx', 'utf8')).toMatch(/go: \(\) => \(lastOfBlock\.current \|\| blockOver\(\) \? expireBlock\(\) : goRef\.current\(\)\)/);
    const hosts = readdirSync('src/ui', { recursive: true, encoding: 'utf8' }).filter((f) => /\.tsx?$/.test(f) && readFileSync(`src/ui/${f}`, 'utf8').includes('new BetweenTakes('));
    expect(hosts.sort()).toEqual(['Pieces.tsx', 'handsFree.tsx']);
    for (const f of hosts) expect(readFileSync(`src/ui/${f}`, 'utf8'), f).toMatch(/blockOver/);
  });
  it('wired: the hook asks the workout clock, App registers it and hands over with the run screen', () => {
    const hf = readFileSync('src/ui/handsFree.tsx', 'utf8');
    expect(hf).toMatch(/timeUp: blockOver,\s+onTimeUp: expireBlock/);
    const app = readFileSync('src/ui/App.tsx', 'utf8');
    expect(app).toMatch(/setBlockClock\(\{ over: \(within\) => blockClockRef\.current\.over\(within\)/);
    expect(app).toMatch(/const blockClockExpire = \(\) => \{\s+flushLive\(\);[\s\S]{0,700}?\s+handOverLive\(\);/);
  });
});

describe('finding 4: Pause stops the block\'s active time and the coach clock', () => {
  it('activeSpan: a 20 s pause adds nothing, the grace included; before and after it counts', () => {
    // plays from 0, taps Pause at 10 s, taps Resume at 30 s, plays on to 40 s
    const inputs = [2000, 6000, 10_000, 30_000, 34_000, 38_000];
    const plain = activeSpan(inputs, 0, 40_000);
    const paused = activeSpan(inputs, 0, 40_000, 15_000, [[10_000, 30_000]]);
    expect(plain).toBe(35_000); // the 20 s gap between the Pause tap and the Resume tap counts its 15 s grace
    expect(paused).toBe(20_000);
    expect(activeSpan(inputs, 0, 30_000, 15_000, [[10_000, 30_000]])).toBe(10_000);
  });
  it('the block\'s `used` does not grow during a 20 s pause (InputLog + creditLive, as App books it)', () => {
    const t0 = 1_000_000;
    const log = new InputLog();
    for (let k = 0; k <= 10; k++) log.note(t0 + k * 1000); // playing for 10 s
    let run = startRun('2026-12-20', blocks());
    let credited = 0;
    const book = (now: number) => {
      const c = creditLive(run, 'da-reading', log.activeSince(t0, now), credited);
      run = c.run;
      credited = c.credited;
    };
    log.note(t0 + 10_500); // the Pause tap
    log.pause(t0 + 10_500);
    book(t0 + 10_600);
    const usedAtPause = run.used['da-reading'] ?? 0;
    for (let s = 11; s <= 31; s += 5) book(t0 + s * 1000 + 500); // 20 s of pause, the live clock ticking every 5 s
    expect(run.used['da-reading']).toBe(usedAtPause);
    log.note(t0 + 31_000); // Resume
    log.resume(t0 + 31_000);
    log.note(t0 + 33_000);
    book(t0 + 34_000);
    expect(run.used['da-reading']! - usedAtPause).toBeLessThanOrEqual(3500);
    expect(run.used['da-reading']! - usedAtPause).toBeGreaterThan(0);
  });
  it('without the pause the same 20 s booked up to the 15 s grace (the bug)', () => {
    const t0 = 1_000_000;
    const log = new InputLog();
    for (let k = 0; k <= 10; k++) log.note(t0 + k * 1000);
    log.note(t0 + 10_500);
    expect(log.activeSince(t0, t0 + 31_000) - log.activeSince(t0, t0 + 10_600)).toBeGreaterThan(10_000);
  });
  it('the coach clock: shiftedBy moves the session on by the pause, the real start stays', () => {
    const c = { startedAt: 1_000_000, seed: 1_000_000, minutes: 5 } as unknown as CoachState;
    const s = shiftedBy(c, 20_000);
    expect(s.startedAt).toBe(1_020_000);
    expect(sessionStartOf(s)).toBe(1_000_000);
    // 5 min session: at wall 1_300_000 + 20 s pause the time is not up yet
    expect(1_310_000 - s.startedAt >= 5 * 60_000).toBe(false);
    expect(1_310_000 - c.startedAt >= 5 * 60_000).toBe(true);
    expect(shiftedBy(s, 0)).toBe(s);
  });
  it('wired: the hands-free hook, the coach pause and the piece pause all stop the activity clock', () => {
    expect(readFileSync('src/ui/handsFree.tsx', 'utf8')).toMatch(/pauseActivity\(\);\s+return \(\) => resumeActivity\(\)/);
    expect(readFileSync('src/ui/Pieces.tsx', 'utf8')).toMatch(/pauseActivity\(\);\s+return \(\) => resumeActivity\(\)/);
    const d = readFileSync('src/ui/Drills.tsx', 'utf8');
    expect(d).toMatch(/pauseActivity\(t0\)/);
    expect(d).toMatch(/shiftedBy\(coachRef\.current, Date\.now\(\) - t0\)/);
    expect(d).toMatch(/<CoachClock paused=\{cPaused\}/);
  });
});
