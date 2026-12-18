// Owner-blocking bug 2026-12-17 (live 0.217.0): after Toni announced the next bars, the piece coach sometimes ignored all
// MIDI (no count-in, no click, nothing on the staff) until the learner left and came back. Cause: the hands-free hop waited
// on Toni's speech with no limit, and speech can hang (a stalled Web Audio context on a Bluetooth sink never fires
// `onended`; a fetch / decode / Kokoro clip with no deadline). Every wait in that path now has a deadline.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { BetweenTakes, LINE_BREATH_MS, SPEECH_CAP_MIN_MS, estimateSpeechMs, untilAbort, type BetweenPhase } from '../src/engine/piece/between';
import { browserFilesDeps, DECODE_MS, END_GRACE_MS, FETCH_MS, VoiceFiles, withDeadline, type FilesDeps } from '../src/speech/voice/files';
import { voiceKey, VOICE_MODEL, type VoiceManifest } from '../src/speech/voice/manifest';
import { BrowserPromptPlayer, MANIFEST_WAIT_MS, clearSpeechTrace, speechTrace, traceSpeech, type Narrator, type Recordings } from '../src/speech/tts';
import { setTalk } from '../src/speech/talk';
import { takeFeedbackParts } from '../src/engine/piece/feedback';

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('BetweenTakes: speech that never settles does not hold the next take', () => {
  function rig(estimateMs?: (l: string[]) => number) {
    const log: string[] = [];
    const phases: BetweenPhase[] = [];
    let signal: AbortSignal | null = null;
    const b = new BetweenTakes({
      speak: (_l, s) => {
        signal = s;
        return new Promise<void>(() => {}); // never settles, even on abort (a stalled output)
      },
      go: () => log.push('go'),
      onCut: () => log.push('cut'),
      gapMs: 900,
      ...(estimateMs ? { estimateMs } : {}),
      onPhase: (p) => phases.push(p),
    });
    return { b, log, phases, aborted: () => signal?.aborted ?? false };
  }
  it('go() fires after the cap (8 s at the least) plus the gap; the line is aborted', async () => {
    const r = rig();
    r.b.after(['Next: bars 5 to 8.']);
    await vi.advanceTimersByTimeAsync(SPEECH_CAP_MIN_MS - 100);
    expect(r.log).toEqual([]);
    expect(r.b.phase).toBe('speaking');
    await vi.advanceTimersByTimeAsync(200);
    expect(r.aborted()).toBe(true);
    // the gap counts from the take's end and is long over, but a cut line still gets its breath before the count-in (owner 2026-12-18)
    await vi.advanceTimersByTimeAsync(LINE_BREATH_MS - 100 - 1); // (the clock is 100 ms past the cut)
    expect(r.log).toEqual(['cut']);
    await vi.advanceTimersByTimeAsync(1);
    expect(r.log).toEqual(['cut', 'go']);
    expect(r.b.phase).toBe('idle');
  });
  it('a long line gets 1.5 x its estimated length', async () => {
    const r = rig((l) => estimateSpeechMs(l));
    const long = 'x'.repeat(300); // 21 s estimated -> 31.5 s cap
    r.b.after([long]);
    await vi.advanceTimersByTimeAsync(31_000);
    expect(r.log).toEqual([]);
    await vi.advanceTimersByTimeAsync(1000 + 1000 + LINE_BREATH_MS);
    expect(r.log).toEqual(['cut', 'go']);
  });
  it('a line that ends in time is never cut, and goes once', async () => {
    const log: string[] = [];
    const b = new BetweenTakes({ speak: async () => {}, go: () => log.push('go'), onCut: () => log.push('cut'), gapMs: 500 });
    b.after(['Passed.']);
    await vi.advanceTimersByTimeAsync(20_000);
    expect(log).toEqual(['go']);
  });
  it('Next / Pause / stop clear the cap: nothing fires after them', async () => {
    const r = rig();
    r.b.after(['a']);
    await vi.advanceTimersByTimeAsync(2000);
    r.b.pause();
    await vi.advanceTimersByTimeAsync(30_000);
    expect(r.log).toEqual([]);
    const r2 = rig();
    r2.b.after(['a']);
    r2.b.stop();
    await vi.advanceTimersByTimeAsync(30_000);
    expect(r2.log).toEqual([]);
  });
  it('the note-on safety net: skip() during a stuck line starts the take at once', async () => {
    const r = rig();
    r.b.after(['Next: bars 5 to 8.']);
    await vi.advanceTimersByTimeAsync(1500); // held in "speaking" for 1 s or more
    r.b.skip();
    expect(r.log).toEqual(['go']);
    await vi.advanceTimersByTimeAsync(30_000);
    expect(r.log).toEqual(['go']); // and the cap does not fire a second go
  });
  it('the rest question is not cut by the cap: it waits for the answer', async () => {
    const r = rig();
    r.b.after(['Take a break?'], { rest: true });
    await vi.advanceTimersByTimeAsync(60_000);
    expect(r.b.phase).toBe('rest');
    expect(r.log).not.toContain('go');
  });
  it('the line is handed to the speech in the same tick as the take end (nothing awaited before it)', () => {
    const said: string[] = [];
    const b = new BetweenTakes({ speak: (l) => (said.push(l.join(' ')), new Promise<void>(() => {})), go: () => {}, gapMs: 900 });
    b.after(['2 wrong notes.', 'Next: bars 5 to 8.']);
    expect(said).toEqual(['2 wrong notes. Next: bars 5 to 8.']);
    expect(b.phase).toBe('speaking');
  });
  it('untilAbort: an abort releases what waits on a speech that never settles (Toni "talking" ends)', async () => {
    const ac = new AbortController();
    let talking = true;
    const p = untilAbort(new Promise<void>(() => {}), ac.signal).finally(() => (talking = false));
    await vi.advanceTimersByTimeAsync(10_000);
    expect(talking).toBe(true);
    ac.abort();
    await vi.advanceTimersByTimeAsync(0);
    expect(talking).toBe(false);
    await p;
    const done = new AbortController();
    done.abort();
    await untilAbort(new Promise<void>(() => {}), done.signal); // already aborted: at once
  });
  it('the text of the feedback is known the moment the take ends (pure, no speech involved)', () => {
    expect(takeFeedbackParts({ wrong: 2, clean: false, issue: null, result: null, same: true }, 'en')).toEqual(['2 wrong notes — again.']);
  });
});

describe('recordings: no wait in the path is unbounded', () => {
  function stubCtx(o: { decode?: 'hang' | 'ok'; ended?: boolean; duration?: number }) {
    const stops: number[] = [];
    const node = {
      buffer: null as unknown,
      playbackRate: { value: 1 },
      onended: null as (() => void) | null,
      connect: vi.fn(),
      start: vi.fn(() => {
        if (o.ended) setTimeout(() => node.onended?.(), 500);
      }),
      stop: vi.fn(() => void stops.push(1)),
    };
    const ctx = {
      state: 'running',
      resume: async () => {},
      decodeAudioData: () => (o.decode === 'hang' ? new Promise(() => {}) : Promise.resolve({ duration: o.duration ?? 2 })),
      createBufferSource: () => node,
    };
    return { ctx, node, stops };
  }
  const mk = (ctx: unknown) => browserFilesDeps('/', () => ({ ctx: ctx as AudioContext, out: {} as AudioNode }), () => 1);

  it('viaWebAudio: onended never fires (a stalled sink) -> the line resolves within its length + the grace', async () => {
    vi.stubGlobal('fetch', async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) }));
    const { ctx, stops } = stubCtx({ duration: 2 });
    let done = false;
    const p = mk(ctx).play('/voice/en/a.mp3', 1, new AbortController().signal).then(() => (done = true));
    await vi.advanceTimersByTimeAsync(2000 + END_GRACE_MS - 100);
    expect(done).toBe(false);
    await vi.advanceTimersByTimeAsync(200);
    await p;
    expect(done).toBe(true);
    expect(stops.length).toBe(1); // the stuck source is stopped
  });
  it('viaWebAudio: a line that ends normally resolves at its end, not at the deadline', async () => {
    vi.stubGlobal('fetch', async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) }));
    const { ctx } = stubCtx({ ended: true, duration: 2 });
    let done = false;
    const p = mk(ctx).play('/voice/en/b.mp3', 1, new AbortController().signal).then(() => (done = true));
    await vi.advanceTimersByTimeAsync(600);
    await p;
    expect(done).toBe(true);
  });
  it('a decode that never returns fails the output within DECODE_MS (the caller then reads the line)', async () => {
    vi.stubGlobal('fetch', async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) }));
    const { ctx } = stubCtx({ decode: 'hang' });
    const out = mk(ctx).play('/voice/en/c.mp3', 1, new AbortController().signal).then(() => 'played', (e: Error) => e.message);
    await vi.advanceTimersByTimeAsync(DECODE_MS + 100);
    expect(await out).toBeTruthy();
    expect(await out).not.toBe('played');
  });
  it('a fetch that never answers is aborted at FETCH_MS', async () => {
    let aborted = false;
    vi.stubGlobal('fetch', (_u: string, init?: { signal?: AbortSignal }) => new Promise((_res, rej) => init?.signal?.addEventListener('abort', () => ((aborted = true), rej(new Error('aborted'))))));
    const { ctx } = stubCtx({});
    const out = mk(ctx).play('/voice/en/d.mp3', 1, new AbortController().signal).then(() => 'played', (e: Error) => e.message);
    await vi.advanceTimersByTimeAsync(FETCH_MS + 100);
    expect(aborted).toBe(true);
    expect(await out).not.toBe('played');
  });
  it('withDeadline rejects a promise that does not settle, passes one that does', async () => {
    const hung = withDeadline(new Promise<number>(() => {}), 1000, 'x').then(() => 'ok', (e: Error) => e.message);
    await vi.advanceTimersByTimeAsync(1100);
    expect(await hung).toBe('x timed out');
    await expect(withDeadline(Promise.resolve(3), 1000, 'x')).resolves.toBe(3);
  });
});

describe('tts: the voice never keeps a take waiting', () => {
  const manifest = (lines: string[]): VoiceManifest => ({ v: 1, voice: 'af_heart', model: VOICE_MODEL, files: Object.fromEntries(lines.map((l) => [voiceKey(l), 1000])) });
  const narrator = (ready: boolean): Narrator & { speak: ReturnType<typeof vi.fn>; ensure: ReturnType<typeof vi.fn> } =>
    ({
      isReady: ready,
      state: { state: ready ? 'ready' : 'off' },
      speed: 1,
      ensure: vi.fn(() => new Promise<boolean>(() => {})), // loading, never done
      speak: vi.fn(async () => {}),
      prefetch: vi.fn(),
      stop: vi.fn(),
      worthLoading: vi.fn(async () => true),
    }) as never;

  it('after one manifest wait ran out, later lines do not wait for it again', async () => {
    setTalk(true);
    let loads = 0;
    const rec: Recordings = { loaded: false, load: () => (loads++, new Promise<boolean>(() => {})), has: () => false, prefetch: () => {}, speak: async () => false, stop: () => {} };
    const p = new BrowserPromptPlayer();
    p.recordings = rec;
    p.narrator = null;
    const first = p.speak('Line one.', 'en', new AbortController().signal);
    await vi.advanceTimersByTimeAsync(MANIFEST_WAIT_MS + 50);
    await vi.advanceTimersByTimeAsync(5000); // its reading pause
    await first;
    // the second line: no 4 s manifest wait — only its own reading pause (500 + 32 x length, 3.2 s at the most)
    let done = false;
    const second = p.speak('Line two.', 'en', new AbortController().signal).then(() => (done = true));
    await vi.advanceTimersByTimeAsync(1200);
    expect(done).toBe(true);
    await second;
    expect(loads).toBeGreaterThan(1); // still loading in the background
  });
  it('quick (the line after a take): an unrecorded line with the voice not ready is read at once, not after VOICE_WAIT_MS', async () => {
    setTalk(true);
    const rec = new VoiceFiles({ base: '/', loadManifest: async () => manifest(['Passed.']), play: async () => {}, warm: () => {}, stop: () => {} } as FilesDeps);
    await rec.load();
    const n = narrator(false);
    const p = new BrowserPromptPlayer();
    p.recordings = rec;
    p.narrator = n;
    let done = false;
    const line = p.speak('Next: bars 5 to 8.', 'en', new AbortController().signal, undefined, undefined, { quick: true }).then(() => (done = true));
    await vi.advanceTimersByTimeAsync(1500); // < VOICE_WAIT_MS 2.5 s + the reading pause
    expect(n.ensure).toHaveBeenCalled(); // loading goes on for the next line
    expect(n.speak).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(3300);
    await line;
    expect(done).toBe(true);
    // not quick: it waits for the loading voice (the old, unchanged behaviour for briefs)
    const n2 = narrator(false);
    const p2 = new BrowserPromptPlayer();
    p2.recordings = rec;
    p2.narrator = n2;
    let waited = false;
    void p2.speak('Next: bars 5 to 8.', 'en', new AbortController().signal).then(() => (waited = true));
    await vi.advanceTimersByTimeAsync(1500);
    expect(waited).toBe(false);
  });
  it('speech start and end are logged with the take end', async () => {
    setTalk(true);
    clearSpeechTrace();
    const p = new BrowserPromptPlayer();
    p.narrator = null;
    p.recordings = null;
    traceSpeech('take-end');
    const s = p.speak('Passed.', 'en', new AbortController().signal);
    await vi.advanceTimersByTimeAsync(4000);
    await s;
    expect(speechTrace().map((e) => e.kind)).toEqual(['take-end', 'speech-start', 'speech-end']);
  });
});

describe('the piece coach screen is wired to all of it', () => {
  const src = readFileSync('src/ui/Pieces.tsx', 'utf8');
  it('the line after a take is spoken quick, an abort releases it, a note skips a stuck line, the voice is warmed', () => {
    expect(src).toMatch(/sayRef\.current\(lines, signal, \{ quick: true \}\)/);
    // the abort release (untilAbort) now lives inside the capped helper every line goes through (speechWithCap)
    expect(src).toMatch(/speechWithCap\(said, ac, /);
    expect(src).toMatch(/useAnyNote\(talking && [^;]*\(\) => \(next\(\), setGoNote[^;]*, 1000/);
    expect(src).toMatch(/tts\.warm\(lang\)/);
    expect(src).toMatch(/traceSpeech\('take-end'\)/);
  });
});
