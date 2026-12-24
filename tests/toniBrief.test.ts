// Fix list 2026-12-02 item 9 (owner: Toni is inconsistent, mostly at session start — an exercise often starts with no
// speech). Two causes: the coach's Start press spoke nothing (the intro's line counted as the first take's brief, but
// only on screen), and a line asked while the on-device voice was still loading was read silently (tts.speak returned
// readPause unless `force`), so a session's first lines had no voice and the later ones did.
import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { BrowserPromptPlayer, type Recordings } from '../src/speech/tts';
import { setTalk } from '../src/speech/talk';

/** A list of recordings that takes a while to load. */
function slowList(ms: number, lines: string[]): Recordings & { spoken: string[] } {
  let loaded = false;
  let p: Promise<boolean> | null = null;
  const r = {
    spoken: [] as string[],
    get loaded() {
      return loaded;
    },
    load: () => (p ??= new Promise<boolean>((res) => setTimeout(() => ((loaded = true), res(true)), ms))),
    has: (x: string) => loaded && lines.includes(x),
    prefetch() {},
    async speak(xs: string | readonly string[], _r: number, _s: AbortSignal, _t?: string, pr?: { length(ms: number): void }) {
      pr?.length(500);
      r.spoken.push(...(typeof xs === 'string' ? [xs] : xs));
      return true;
    },
    stop() {},
  };
  return r;
}

describe('the voice is ready for a session’s first line (item 9)', () => {
  it('warm() loads the list of recordings before any line, and never the on-device model (practice lines need none)', async () => {
    setTalk(true);
    const t = new BrowserPromptPlayer();
    const rec = slowList(20, ['Right hand.']);
    t.recordings = rec;
    const n = { isReady: false, state: { state: 'off' as const }, speed: 1, ensure: vi.fn(async () => true), speak: vi.fn(async () => {}), prefetch() {}, stop() {}, worthLoading: vi.fn(async () => true) };
    t.narrator = n;
    t.warm('en');
    await new Promise((r) => setTimeout(r, 40));
    expect(rec.loaded).toBe(true);
    expect(n.ensure).not.toHaveBeenCalled();
  });
  it('a line asked while the list still loads waits for it a moment and is spoken, not read', async () => {
    setTalk(true);
    const t = new BrowserPromptPlayer();
    const rec = slowList(80, ['Right hand.', 'In free time.']);
    t.recordings = rec;
    t.warm('en');
    await t.speak('Now: C major, right hand, in free time.', 'en', new AbortController().signal, undefined, undefined, { take: {} });
    expect(rec.spoken).toEqual(['Right hand.', 'In free time.']);
  });
});

describe('the coach speaks the session’s brief on Start (source guard, item 9)', () => {
  const src = readFileSync('src/ui/Drills.tsx', 'utf8');
  it('Start speaks the first take’s announce line before the first take; the intro warms the voice', () => {
    // SPEC-SESSION-FRAME chunk 3: the session's ENTRY is the one frame for By key and By topic; its Start runs the one
    // start handler (startSession), so the guard reads that handler and checks the frame's Start is wired to it
    const start = src.slice(src.indexOf('const startSession = () => lessonGate1(cTake.drill, startNow,'), src.indexOf("startData={{ 'data-coach-start': '1' }}"));
    expect(start).toContain('onStart={startSession}');
    // SPEC-LESSONS-PASS R1: the level's new lesson goes in front first (the one gate), then the start handler (startNow)
    expect(start).toContain('const startNow = () => {');
    // Q47 (owner 2026-12-06): one English utterance (takeVoice.ts), then the first take
    expect(start).toMatch(/toniSays\('en', \{ next: startBrief\(announce\(cTake, 'en'\)\) \}, sp\.signal\)[\s\S]*go1\(\)/);
    expect(src).toMatch(/useToniReady\('en', bpm, true, nextInBpm\)/);
  });
});
