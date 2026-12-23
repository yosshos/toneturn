// Owner 2026-12-23: a line starts at once or it is only shown — by one rule, whatever is slow. A slow engine, a wireless output
// that wakes up, a busy file, a take that starts under a line, pause and resume, the voice off; and the record each line leaves.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BrowserPromptPlayer, type Narrator } from '../src/speech/tts';
import { setTalk } from '../src/speech/talk';
import { browserFilesDeps, JOIN_S, VoiceFiles, type FilesDeps } from '../src/speech/voice/files';
import { atSpeed, voiced } from '../src/speech/voice/clip';
import { voiceKey, VOICE_MODEL } from '../src/speech/voice/manifest';
import { clearVoiceLog, isFault, onVoiceFault, START_WITHIN_MS, voiceLog, voiceSummary } from '../src/speech/voiceLog';
import { BetweenTakes, LINE_BREATH_MS, speechWithCap, speechCeilingMs } from '../src/engine/piece/between';
import { speakTake } from '../src/speech/takeSpeech';
import { SpeechProgress } from '../src/speech/speechProgress';

const LINES = ['Clean.', 'Passed.', 'Faster.', 'Sixty.', 'Not yet.', 'Again.', '3 wrong notes, again.'];
const manifest = () => ({ v: 1 as const, voice: 'af_heart', model: VOICE_MODEL, files: Object.fromEntries(LINES.map((l) => [voiceKey(l), 1400])) });

/** An output with its own clock: `wakeMs` is how long it takes to open; buffers have 0.3 s of silence before 0.5 s of voice and 0.6 s after. */
function output(o: { wakeMs?: number; fetchMs?: number; decodeMs?: number } = {}) {
  const sr = 1000;
  let state = o.wakeMs ? 'suspended' : 'running';
  const t0 = performance.now();
  const starts: { at: number; dur: number }[] = [];
  const buffer = (n: number, rate: number) => {
    const x = new Float32Array(n);
    return { length: n, sampleRate: rate, duration: n / rate, getChannelData: () => x };
  };
  const ctx = {
    get state() {
      return state;
    },
    get currentTime() {
      return (performance.now() - t0) / 1000;
    },
    resume: () => new Promise<void>((r) => setTimeout(() => ((state = 'running'), r()), o.wakeMs ?? 0)),
    createBuffer: (_c: number, n: number, rate: number) => buffer(n, rate),
    decodeAudioData: async () => {
      if (o.decodeMs) await new Promise((r) => setTimeout(r, o.decodeMs));
      const b = buffer(1400, sr);
      b.getChannelData().fill(0.3, 300, 800);
      return b;
    },
    createBufferSource: () => {
      const node = {
        buffer: null as { duration: number } | null,
        onended: null as (() => void) | null,
        t: undefined as ReturnType<typeof setTimeout> | undefined,
        connect: () => {},
        start(at: number) {
          starts.push({ at: t0 + at * 1000, dur: node.buffer!.duration * 1000 });
          node.t = setTimeout(() => node.onended?.(), t0 + at * 1000 - performance.now() + node.buffer!.duration * 1000);
        },
        stop() {
          clearTimeout(node.t);
        },
      };
      return node;
    },
  };
  vi.stubGlobal('fetch', async () => {
    if (o.fetchMs) await new Promise((r) => setTimeout(r, o.fetchMs));
    return { ok: true, arrayBuffer: async () => new ArrayBuffer(8) };
  });
  vi.stubGlobal('Audio', class {
    play = () => new Promise(() => {});
    pause = () => {};
  });
  vi.stubGlobal('window', globalThis);
  const deps: FilesDeps = { ...browserFilesDeps('/', () => ({ ctx: ctx as unknown as AudioContext, out: {} as AudioNode }), () => 1), loadManifest: async () => manifest() };
  return { deps, starts };
}
async function player(deps: FilesDeps, narrator: Narrator | null = null) {
  const p = new BrowserPromptPlayer();
  p.recordings = new VoiceFiles(deps);
  p.narrator = narrator;
  await p.recordings.load();
  return p;
}
const go = (ms: number) => vi.advanceTimersByTimeAsync(ms);
const sig = () => new AbortController().signal;

beforeEach(() => {
  vi.useFakeTimers();
  setTalk(true);
  clearVoiceLog();
});
afterEach(() => {
  onVoiceFault(null);
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('a take line starts at once', () => {
  it('ready phrases start in the tick they are asked for, joined with no hole: the silence of the files is cut', async () => {
    const o = output({ fetchMs: 200, decodeMs: 50 });
    const p = await player(o.deps);
    void p.readyTake(['Clean.', 'Faster.', 'Sixty.'], 'en');
    await go(300);
    const at = performance.now();
    const done = speakTake(p, 'en', sig(), { feedback: ['Clean — up to ♩ = 60.'] }, { clean: true }).done;
    // no timer has run: all three are already placed on the output's clock
    expect(o.starts).toHaveLength(3);
    expect(o.starts[0].at - at).toBeLessThan(20);
    const voice = o.starts[0].dur;
    expect(voice).toBeLessThan(620); // 500 ms of voice and a little air, not the 1400 ms of the file
    for (const i of [1, 2]) expect(o.starts[i].at - o.starts[i - 1].at - voice).toBeCloseTo(JOIN_S * 1000, 0);
    await go(4000);
    await done;
    expect(voiceLog().at(-1)).toMatchObject({ source: 'recorded', said: 'Clean. Faster. Sixty.' });
    expect(voiceLog().at(-1)!.start!).toBeLessThan(20);
    expect(isFault(voiceLog().at(-1)!)).toBe(false);
  });
  it('a file that comes too late is not said over what follows: the line is read, and the record says why', async () => {
    const o = output({ fetchMs: START_WITHIN_MS + 200 });
    const p = await player(o.deps);
    let over = false;
    const done = speakTake(p, 'en', sig(), { feedback: ['Clean.'] }, { clean: true }).done.then(() => (over = true));
    await go(START_WITHIN_MS + 50);
    expect(over).toBe(false); // being read
    await go(3000);
    await done;
    expect(o.starts).toHaveLength(0);
    expect(voiceLog().at(-1)).toMatchObject({ source: 'read', why: 'late' });
    // the file is here now: the next one is said
    void speakTake(p, 'en', sig(), { feedback: ['Clean.'] }, { clean: true }).done;
    expect(o.starts).toHaveLength(1);
  });
});

describe('getting the phrases ready', () => {
  it('a few at a time, so none waits past its deadline; a line that is due does not wait for the queue', async () => {
    const o = output({ fetchMs: 1000 });
    let open = 0;
    let most = 0;
    const slowNet = globalThis.fetch;
    vi.stubGlobal('fetch', async (...a: Parameters<typeof fetch>) => {
      most = Math.max(most, ++open);
      return slowNet(...a).finally(() => open--);
    });
    const p = await player(o.deps);
    void p.readyTake(LINES, 'en');
    await go(10);
    expect(most).toBe(4);
    await go(2100); // seven files, four at a time, a second each: all here
    for (const l of LINES) {
      const n = o.starts.length;
      const ac = new AbortController();
      void speakTake(p, 'en', ac.signal, { feedback: [l] }).done.catch(() => {});
      expect(o.starts.length, l).toBe(n + 1);
      ac.abort();
    }
  });
});

describe('a slow engine (the on-device voice)', () => {
  const slow = (ms: number): Narrator => ({
    isReady: true,
    state: { state: 'ready' },
    speed: 1,
    ensure: async () => true,
    worthLoading: async () => true,
    prefetch: () => {},
    stop: () => {},
    speak: vi.fn(
      (_t: string, signal: AbortSignal, _s?: string, pr?: SpeechProgress) =>
        new Promise<void>((res, rej) => {
          signal.addEventListener('abort', () => rej(new Error('stopped')), { once: true });
          setTimeout(() => {
            if (signal.aborted) return;
            pr?.length(1000);
            setTimeout(res, 1000);
          }, ms);
        }),
    ),
  });
  it('a line after a take never goes to it, recorded or not', async () => {
    const n = slow(5000);
    const p = await player(output().deps, n);
    void speakTake(p, 'en', sig(), { feedback: ['The tempo drifted in bar 3.'] }, { clean: false, again: true }).done;
    void speakTake(p, 'en', sig(), { next: ['Something with no words of its own'] }).done;
    await go(4000);
    expect(n.speak).not.toHaveBeenCalled();
    expect(voiceLog().map((l) => [l.source, l.said ?? l.why])).toEqual([['recorded', 'Not yet. Again.'], ['read', 'no-recording']]);
  });
  it('scripted narration it makes in time is heard; one it does not is read, never said late', async () => {
    const quick = await player(output().deps, slow(300));
    void quick.speak('A line made for this player.', 'en', sig());
    await go(2000);
    expect(voiceLog().at(-1)).toMatchObject({ source: 'made', start: 300 });
    const n = slow(5000);
    const late = await player(output().deps, n);
    void late.speak('A line made for this player.', 'en', sig());
    await go(6000);
    expect(voiceLog().at(-1)).toMatchObject({ source: 'read', why: 'late' });
  });
});

describe('a wireless output that wakes up', () => {
  it('an output that opens in 200 ms: the line is said when it is open; one that takes 2 s: the line is read', async () => {
    const a = output({ wakeMs: 200 });
    const p = await player(a.deps);
    void p.readyTake(['Passed.'], 'en');
    await go(50);
    void speakTake(p, 'en', sig(), { feedback: ['Passed.'] }, { clean: true }).done;
    await go(3000);
    expect(voiceLog().at(-1)).toMatchObject({ source: 'recorded', start: 200 });
    const b = output({ wakeMs: 2000 });
    const q = await player(b.deps);
    void speakTake(q, 'en', sig(), { feedback: ['Passed.'] }, { clean: true }).done;
    await go(5000);
    expect(b.starts).toHaveLength(0);
    expect(voiceLog().at(-1)).toMatchObject({ source: 'read', why: 'late' });
  });
});

describe('the line and the take', () => {
  /** The between-takes machine over the real speaker, as the piece coach and the hands-free loop run it (ui/takeVoice.ts). */
  function rig(p: BrowserPromptPlayer) {
    const log: { what: string; at: number }[] = [];
    const b = new BetweenTakes({
      speak: (lines, signal) => {
        const ac = new AbortController();
        signal.addEventListener('abort', () => ac.abort(), { once: true });
        const progress = new SpeechProgress();
        return speechWithCap(speakTake(p, 'en', ac.signal, { feedback: lines }, { clean: true, progress }).done.catch(() => {}), ac, lines, undefined, progress);
      },
      capMs: speechCeilingMs,
      gapMs: 900,
      go: () => log.push({ what: 'go', at: performance.now() }),
    });
    return { b, log };
  }
  it('the count-in comes a breath after the line ended, and never under it', async () => {
    const o = output();
    const p = await player(o.deps);
    await p.readyTake(['Clean.', 'Faster.', 'Sixty.'], 'en');
    await go(10);
    const { b, log } = rig(p);
    b.after(['Clean — up to ♩ = 60.']);
    await go(8000);
    const last = o.starts.at(-1)!;
    expect(log).toHaveLength(1);
    expect(log[0].at).toBeGreaterThanOrEqual(last.at + last.dur + LINE_BREATH_MS - 1);
    expect(log[0].at).toBeLessThan(last.at + last.dur + LINE_BREATH_MS + 200);
  });
  it('a take started under the line (a key): the voice stops at once, the record says it was cut, and it is no fault', async () => {
    const o = output();
    const p = await player(o.deps);
    await p.readyTake(['Clean.', 'Faster.', 'Sixty.'], 'en');
    await go(10);
    const { b, log } = rig(p);
    b.after(['Clean — up to ♩ = 60.']);
    await go(400);
    b.skip();
    await go(1);
    expect(log).toHaveLength(1);
    expect(voiceLog().at(-1)).toMatchObject({ source: 'recorded', said: 'Clean. Faster. Sixty.', cut: true });
    expect(isFault(voiceLog().at(-1)!)).toBe(false);
  });
  it('pause stops the line, resume starts the take, and the next line is heard as usual', async () => {
    const o = output();
    const p = await player(o.deps);
    await p.readyTake(LINES, 'en');
    await go(10);
    const { b, log } = rig(p);
    b.after(['Clean — up to ♩ = 60.']);
    await go(300);
    b.pause();
    await go(20_000);
    expect(log).toHaveLength(0);
    b.resume();
    expect(log).toHaveLength(1);
    const n = o.starts.length;
    b.after(['3 of 13 notes wrong, 76% right — under the 95% bar, again.']);
    expect(o.starts.length).toBe(n + 1);
    await go(5000);
    expect(voiceLog().at(-1)).toMatchObject({ source: 'recorded', said: '3 wrong notes, again.' });
  });
});

describe('the record', () => {
  it('voice off and Hebrew are the learner’s own setting: read, never a fault', async () => {
    const p = await player(output().deps);
    setTalk(false);
    void speakTake(p, 'en', sig(), { feedback: ['Clean.'] }).done;
    await go(3000);
    setTalk(true);
    void speakTake(p, 'he', sig(), { feedback: ['נקי.'] }).done;
    await go(3000);
    expect(voiceLog().map((l) => l.why)).toEqual(['voice-off', 'language']);
    expect(voiceLog().some(isFault)).toBe(false);
    expect(voiceSummary()).toMatchObject({ wanted: 0, heard: 0, faults: 0 });
  });
  it('a silent line is reported once a session, with its reason and never its words', async () => {
    const seen: string[] = [];
    onVoiceFault((m) => seen.push(m));
    const p = await player(output({ fetchMs: 5000 }).deps);
    for (let i = 0; i < 3; i++) {
      void speakTake(p, 'en', sig(), { feedback: ['Clean.'], next: ['Dana’s own song, bars 1–4'] }, { clean: true }).done;
      await go(9000);
    }
    expect(voiceLog()).toHaveLength(3);
    expect(seen).toHaveLength(1);
    expect(seen[0]).toMatch(/not heard: (late|failed)/);
    expect(seen[0]).not.toMatch(/Dana|Clean/);
  });
});

describe('a recording made ready (voice/clip.ts)', () => {
  it('the silence around the voice is cut, a little air stays', () => {
    const x = new Float32Array(24_000);
    x.fill(0.2, 7000, 12_000);
    const [a, b] = voiced(x, 24_000);
    expect(7000 - a).toBe(360);
    expect(b - 12_000).toBe(1680);
    expect(voiced(new Float32Array(100), 24_000)).toEqual([0, 100]);
  });
  it('another speed keeps the pitch: as long as asked, the same number of cycles a second', () => {
    const sr = 24_000;
    const x = Float32Array.from({ length: sr }, (_, i) => 0.5 * Math.sin((2 * Math.PI * 200 * i) / sr));
    const cycles = (y: Float32Array) => y.reduce((n, v, i) => n + (i && y[i - 1] < 0 && v >= 0 ? 1 : 0), 0);
    for (const rate of [0.85, 1.15]) {
      const y = atSpeed(x, sr, rate);
      expect(y.length / sr).toBeGreaterThan(0.93 / rate);
      expect(y.length / sr).toBeLessThan(1.03 / rate);
      expect(cycles(y) / (y.length / sr)).toBeGreaterThan(194);
      expect(cycles(y) / (y.length / sr)).toBeLessThan(206);
    }
    expect(atSpeed(x, sr, 1)).toBe(x);
  });
});
