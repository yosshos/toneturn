// Owner 2026-12-05 (the piece coach, the Minuet on MIDI): Toni spoke after some takes and not others, and a key had to
// be pressed to start the next take. Now: after every take ONE short line, said exactly once, before the next count-in,
// which starts by itself; Pause stops that in every phase; the rest question holds it; Resume starts the take again.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { BetweenTakes, LINE_BREATH_MS, type BetweenPhase } from '../src/engine/piece/between';
import { takeFeedback, takeFeedbackParts } from '../src/engine/piece/feedback';

/** A fake clock and a speech that finishes when told to (or at once). */
function rig(o: { manual?: boolean } = {}) {
  const log: string[] = [];
  let now = 0;
  const timers: { at: number; fn: () => void; id: number }[] = [];
  let nextId = 1;
  const pendingSpeech: { done: () => void; signal: AbortSignal }[] = [];
  const phases: BetweenPhase[] = [];
  const b = new BetweenTakes({
    speak: (lines, signal) =>
      new Promise<void>((res) => {
        log.push(`say:${lines.join(' | ')}`);
        const done = () => res();
        signal.addEventListener('abort', () => (log.push('say:aborted'), res()), { once: true });
        if (o.manual) pendingSpeech.push({ done, signal });
        else res();
      }),
    go: () => log.push('go'),
    gapMs: 900,
    now: () => now,
    setTimer: (fn, ms) => {
      const id = nextId++;
      timers.push({ at: now + ms, fn, id });
      return id;
    },
    clearTimer: (id) => {
      const i = timers.findIndex((t) => t.id === id);
      if (i >= 0) timers.splice(i, 1);
    },
    onPhase: (p) => phases.push(p),
  });
  const flush = () => new Promise<void>((r) => setTimeout(r, 0));
  const advance = async (ms: number) => {
    now += ms;
    await flush();
    for (const t of timers.filter((x) => x.at <= now)) {
      timers.splice(timers.indexOf(t), 1);
      t.fn();
    }
    await flush();
  };
  const finishSpeech = async () => {
    pendingSpeech.shift()?.done();
    await flush();
  };
  return { b, log, advance, flush, finishSpeech, phases, timers };
}

describe('between takes: one line, said once, then the next take by itself', () => {
  it('the line is spoken exactly once, and the next take starts only after it (and the gap)', async () => {
    const r = rig({ manual: true });
    r.b.after(['2 wrong notes — again.']);
    await r.flush();
    expect(r.log).toEqual(['say:2 wrong notes — again.']);
    await r.advance(5000);
    expect(r.log).not.toContain('go'); // never under Toni's voice
    await r.finishSpeech();
    await r.advance(LINE_BREATH_MS - 100);
    expect(r.log).not.toContain('go'); // a breath after the line first (owner 2026-12-18)
    await r.advance(100);
    expect(r.log).toEqual(['say:2 wrong notes — again.', 'go']);
    await r.advance(5000);
    expect(r.log.filter((x) => x === 'go')).toHaveLength(1);
    expect(r.log.filter((x) => x.startsWith('say:2'))).toHaveLength(1);
  });
  it('a long line: the count-in follows it after a breath, never at once (owner 2026-12-18; the gap alone counted from the take’s end)', async () => {
    const r = rig({ manual: true });
    r.b.after(['Passed.']);
    await r.advance(2000);
    await r.finishSpeech();
    await r.advance(LINE_BREATH_MS - 1);
    expect(r.log).toEqual(['say:Passed.']);
    await r.advance(1);
    expect(r.log).toEqual(['say:Passed.', 'go']);
  });
  it('every take gets a line: a clean take with no coach event says "Passed.", never nothing', () => {
    expect(takeFeedback({ wrong: 0, clean: true, issue: null, result: null, same: true }, 'en')).toBe('Passed.');
    expect(takeFeedback({ wrong: 0, clean: false, issue: null, result: null, same: true }, 'en')).toBe('Not clean yet — again.');
    expect(takeFeedback({ wrong: 0, clean: true, issue: null, result: null, same: true }, 'he')).toBe('עבר.');
    // the count is its own utterance (a recorded file), the coach's step another
    expect(takeFeedbackParts({ wrong: 2, clean: false, issue: null, result: 'A little slower, ♩ = 58.', same: true }, 'en')).toEqual(['2 wrong notes.', 'A little slower, ♩ = 58.']);
    for (const wrong of [0, 1, 3])
      for (const clean of [true, false])
        for (const issue of [null, 'Bar 2 rushed.'])
          for (const result of [null, 'Up to ♩ = 66.'])
            for (const same of [true, false])
              for (const lang of ['en', 'he'] as const) expect(takeFeedback({ wrong, clean, issue, result, same }, lang).trim().length).toBeGreaterThan(0);
  });
  it('a take ending while the last line still plays: the old line stops, the new one is said once, one start', async () => {
    const r = rig({ manual: true });
    r.b.after(['first']);
    r.b.after(['second']);
    await r.flush();
    await r.finishSpeech();
    await r.finishSpeech();
    await r.advance(LINE_BREATH_MS);
    expect(r.log.filter((x) => x === 'go')).toHaveLength(1);
    expect(r.log.filter((x) => x === 'say:second')).toHaveLength(1);
  });
  it('Next skips the line and the gap: one start, and the timer never starts a second', async () => {
    const r = rig({ manual: true });
    r.b.after(['3 wrong notes — again.']);
    r.b.skip();
    await r.finishSpeech();
    await r.advance(5000);
    expect(r.log.filter((x) => x === 'go')).toHaveLength(1);
  });
});

describe('Pause stops the auto-start in every phase', () => {
  it('while Toni speaks', async () => {
    const r = rig({ manual: true });
    r.b.after(['Passed.']);
    await r.flush();
    r.b.pause();
    await r.finishSpeech();
    await r.advance(10_000);
    expect(r.log).not.toContain('go');
    expect(r.log).toContain('say:aborted');
    r.b.resume();
    expect(r.log.filter((x) => x === 'go')).toHaveLength(1);
  });
  it('in the gap before the count-in', async () => {
    const r = rig();
    r.b.after(['Passed.']);
    await r.flush();
    expect(r.b.phase).toBe('gap');
    r.b.pause();
    await r.advance(10_000);
    expect(r.log).not.toContain('go');
    expect(r.timers).toHaveLength(0);
    r.b.resume();
    await r.advance(10_000);
    expect(r.log.filter((x) => x === 'go')).toHaveLength(1);
  });
  it('during the count-in or a take (idle here: the host drops the take); Resume starts it again once', async () => {
    const r = rig();
    r.b.after(['Passed.']);
    await r.flush();
    await r.advance(LINE_BREATH_MS);
    expect(r.log.filter((x) => x === 'go')).toHaveLength(1);
    r.b.pause();
    expect(r.b.phase).toBe('paused');
    await r.advance(10_000);
    expect(r.log.filter((x) => x === 'go')).toHaveLength(1);
    r.b.resume();
    r.b.resume();
    expect(r.log.filter((x) => x === 'go')).toHaveLength(2);
  });
  it('a take that ends while paused cannot start anything; Next does nothing while paused', async () => {
    const r = rig();
    r.b.pause();
    r.b.skip();
    await r.advance(10_000);
    expect(r.log).not.toContain('go');
  });
  it('the rest question holds everything until Continue (with the next brief first)', async () => {
    const r = rig({ manual: true });
    r.b.after(['2 wrong notes.', 'Take a break?'], { rest: true });
    await r.finishSpeech();
    await r.advance(60_000);
    expect(r.log).not.toContain('go');
    r.b.skip(); // Next is hidden while the question is open; even so it never starts the take
    expect(r.log).not.toContain('go');
    r.b.continueRest(['Next: bars 5–8, tempo 60.']);
    await r.flush();
    await r.finishSpeech();
    await r.advance(LINE_BREATH_MS);
    expect(r.log).toEqual(['say:2 wrong notes. | Take a break?', 'say:Next: bars 5–8, tempo 60.', 'go']);
  });
  it('End session: nothing pending fires', async () => {
    const r = rig({ manual: true });
    r.b.after(['Passed.']);
    r.b.stop();
    await r.finishSpeech();
    await r.advance(10_000);
    expect(r.log).not.toContain('go');
  });
});

describe('wiring (Pieces.tsx)', () => {
  const p = readFileSync('src/ui/Pieces.tsx', 'utf8');
  it('the take line goes through BetweenTakes, the take holds while paused and is not mounted', () => {
    // (2026-12-17: the one composed line, engine/piece/transition.ts — takeSpeechSweep.test.ts)
    expect(p).toMatch(/between\.current\?\.after\(\[ln \?\? ''\]/);
    expect(p).toMatch(/hold=\{waiting \|\| talking \|\| paused \|\| listening \|\| restHolds\(rest\)\}/); // (2026-12-13: and while Listen plays)
    expect(p).toMatch(/\{paused \? \(/);
    expect(p).toMatch(/data-piece-pause/);
    expect(p).toMatch(/data-piece-resume/);
    expect(p).toMatch(/data-piece-end/);
    // every next take starts by itself (a new kind too): apply(..., true)
    expect(p).toMatch(/if \(pc\) return apply\(pc\.pl, pc\.fl, true\)/);
    // End session and Back go to the summary through one boundary
    expect(p).toMatch(/const sum = summarise\(cur\.pl, cur\.fl, s\);/);
    expect(p).toMatch(/const back = \(\) => \(dropFrame\(\), takeHeld\(\), summary \|\| !hasTakes\(\) \? leave\(\) : endSession\(\)\)/); // Back also drops the held take frame (Pause keeps it, 12-18)
  });
  it('owner 2026-12-21: Pause and Resume are ONE kit button in one place; Pause drops the marks this screen holds', () => {
    // one toggle (the same element in the tree for both states), never a Pause up top and a second Resume button elsewhere
    expect(p).toMatch(/const toggleBtn = paused \? \(/);
    expect(p.match(/data-piece-toggle=/g)).toHaveLength(2);
    expect(p.match(/&& pauseBar\}/g)).toHaveLength(1); // the bar is placed once: not again in the paused slot
    expect(p).not.toMatch(/<button className="btn (primary )?pc-(pause|resume)"/);
    expect(p).toMatch(/\{paused && !pausedFrame && endBtn\}/);
    // Pause clears what the screen HOLDS (the staff's "cleared" view forgets on the restart's focusKey, so Resume brought them back)
    const pauseFn = p.slice(p.indexOf('const pause = () => {'), p.indexOf('const resume = () => {'));
    for (const s of ['clearMarksNow()', 'setMarks(undefined)', 'setPlayed(undefined)', 'setLive(undefined)', 'setPlayedLive(undefined)']) expect(pauseFn).toContain(s);
  });
  it('review r1: Space / Esc pause the wait pass too; nothing non-take shows under the Paused screen', () => {
    expect(p).toMatch(/const busy = running \|\| waiting \|\| talking \|\| \(untimed && wait\);/);
    expect(p).toMatch(/\{paused \? null : ft\.memory \? \(/);
  });
  it('DrillTake still auto-starts at most once per mount and never under a hold', () => {
    const d = readFileSync('src/ui/DrillTake.tsx', 'utf8');
    // review r1: a take unmounted during the audio unlock never runs (no onDone)
    expect(d).toMatch(/await piano\.unlock\(\);\s*if \(!mounted\.current\) return;/);
    expect(d).toMatch(/if \(!autoGo \|\| hold \|\| autoFired\.current\) return;/);
    expect(d).toMatch(/autoFired\.current = true;\s*if \(autoTimer/);
  });
});
