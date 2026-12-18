// Owner 2026-12-17: Toni's line is cut when its speech NEVER STARTS (about 3 s after the request), not when it starts late or runs
// long. Once started, the cap counts from the start (max(8 s, 2 x the estimate)); an engine that reports its clip's length or that
// it is still talking extends it. A speaker that reports nothing is judged from the request (the old behaviour).
import { afterEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { BetweenTakes, LINE_BREATH_MS, SPEECH_CAP_MIN_MS, SPEECH_NEVER_STARTED_MS, SPEECH_WORKING_GRACE_MS, afterLineGapMs, estimateSpeechMs, speechCeilingMs, speechDeadline, speechWithCap } from '../src/engine/piece/between';
import { CLIP_GENERATION_MAX_MS, SpeechProgress } from '../src/speech/speechProgress';
import { speakTake } from '../src/speech/takeSpeech';

afterEach(() => vi.useRealTimers());

/** Run one line under the cap: returns when it was released (ms after the request) or null, plus the controller. */
function run(lines: string[], setup: (p: SpeechProgress, done: () => void) => void) {
  vi.useFakeTimers();
  const progress = new SpeechProgress();
  const ac = new AbortController();
  let release: () => void = () => {};
  const done = new Promise<void>((r) => (release = r));
  const t0 = Date.now();
  let releasedAt: number | null = null;
  void speechWithCap(done, ac, lines, undefined, progress).then(() => (releasedAt = Date.now() - t0));
  setup(progress, release);
  return { ac, releasedAt: () => releasedAt, at: (ms: number) => vi.advanceTimersByTimeAsync(ms) };
}

describe('speechWithCap with the engine reporting progress', () => {
  it('a line whose speech never starts is released at about 3 s (not 8 s)', async () => {
    const r = run(['Bars 13 to 16.'], () => {});
    await r.at(SPEECH_NEVER_STARTED_MS - 10);
    expect(r.releasedAt()).toBeNull();
    await r.at(20);
    expect(r.releasedAt()).toBe(SPEECH_NEVER_STARTED_MS);
    await r.at(5);
    expect(r.ac.signal.aborted).toBe(true); // cancelled, the take goes on
  });

  it('started late: counts from the start, so the line is still going at 8 s from the request and ends when it ends', async () => {
    vi.useFakeTimers();
    const progress = new SpeechProgress();
    const ac = new AbortController();
    let release: () => void = () => {};
    const done = new Promise<void>((r) => (release = r));
    const t0 = Date.now();
    let releasedAt: number | null = null;
    const cut = vi.fn();
    void speechWithCap(done, ac, ['Right hand alone, bars 21 to 24.'], cut, progress).then(() => (releasedAt = Date.now() - t0));
    await vi.advanceTimersByTimeAsync(2500);
    progress.start(); // the voice began at 2.5 s (Bluetooth / a recording loading)
    await vi.advanceTimersByTimeAsync(3000); // 5.5 s from the request: past the never-started mark
    expect(releasedAt).toBeNull();
    await vi.advanceTimersByTimeAsync(4000); // 9.5 s from the request, 7 s of speech: still not at the cap
    expect(releasedAt).toBeNull();
    release();
    await vi.advanceTimersByTimeAsync(1);
    expect(releasedAt).not.toBeNull();
    expect(cut).not.toHaveBeenCalled();
    expect(ac.signal.aborted).toBe(false);
  });

  it('a long Hebrew line (longer than its estimate) is not cut while the engine says its clip is that long', async () => {
    vi.useFakeTimers();
    const lines = ['כל הכבוד. עכשיו ידיים נפרדות, תיבות עשרים ואחת עד עשרים וארבע, בקצב איטי, ואחר כך ביחד.'];
    const est = estimateSpeechMs(lines);
    const progress = new SpeechProgress();
    const ac = new AbortController();
    let release: () => void = () => {};
    const done = new Promise<void>((r) => (release = r));
    let released = false;
    const cut = vi.fn();
    void speechWithCap(done, ac, lines, cut, progress).then(() => (released = true));
    progress.length(est * 3.5 + 1000); // the recording is 3.5 x the estimate (a slow Hebrew voice)
    await vi.advanceTimersByTimeAsync(est * 3.5 + 900);
    expect(released).toBe(false);
    expect(cut).not.toHaveBeenCalled();
    release();
    await vi.advanceTimersByTimeAsync(1);
    expect(released).toBe(true);
    expect(ac.signal.aborted).toBe(false);
  });

  it('a line that started and then went silent is released at the cap, counted from its start', async () => {
    vi.useFakeTimers();
    const progress = new SpeechProgress();
    const ac = new AbortController();
    let releasedAt: number | null = null;
    const t0 = Date.now();
    const cut = vi.fn();
    void speechWithCap(new Promise<void>(() => {}), ac, ['Clean.'], cut, progress).then(() => (releasedAt = Date.now() - t0));
    await vi.advanceTimersByTimeAsync(1000);
    progress.start(); // started at 1 s, then nothing (a sink that stalled)
    await vi.advanceTimersByTimeAsync(SPEECH_CAP_MIN_MS - 100);
    expect(releasedAt).toBeNull(); // 8.9 s from the request, 7.9 s of speech
    await vi.advanceTimersByTimeAsync(200);
    expect(releasedAt).toBe(1000 + SPEECH_CAP_MIN_MS);
    expect(cut).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(5);
    expect(ac.signal.aborted).toBe(true);
  });

  it('progress ticks extend the cut (still talking), within the ceiling', async () => {
    vi.useFakeTimers();
    const progress = new SpeechProgress();
    const ac = new AbortController();
    let released = false;
    void speechWithCap(new Promise<void>(() => {}), ac, ['Clean.'], undefined, progress).then(() => (released = true));
    progress.start();
    for (let i = 0; i < 12; i++) {
      await vi.advanceTimersByTimeAsync(2000);
      progress.tick();
    }
    expect(released).toBe(false); // 24 s of speech, ticking
    await vi.advanceTimersByTimeAsync(20_000); // the ceiling (30 s from the start) is a hard stop
    expect(released).toBe(true);
  });

  it('with no progress object the cap counts from the request (a speaker that reports nothing)', async () => {
    vi.useFakeTimers();
    const ac = new AbortController();
    let released = false;
    void speechWithCap(new Promise<void>(() => {}), ac, ['Clean.']).then(() => (released = true));
    await vi.advanceTimersByTimeAsync(SPEECH_CAP_MIN_MS - 1);
    expect(released).toBe(false);
    await vi.advanceTimersByTimeAsync(2);
    expect(released).toBe(true);
  });
});

// Owner 2026-12-18 (Czerny op.599 no.21, live 0.223): Toni silent after a take and the next take started at once. The on-device
// voice only reports its clip after it has MADE the whole clip (a freshly composed line has no recording), so a line was cut at
// the 3 s never-started mark while the voice was still working; the gap counts from the take's end, so the count-in began at once.
describe('a voice that is making its clip is working, not stuck (owner 2026-12-18)', () => {
  it('speechDeadline: working and not yet started waits for the clip bound + a grace, not 3 s', () => {
    const p = new SpeechProgress(() => 500);
    const base = { requestedAt: 0, estimateMs: 2000 };
    expect(speechDeadline({ ...base, progress: p })).toBe(SPEECH_NEVER_STARTED_MS);
    p.working();
    expect(speechDeadline({ ...base, progress: p })).toBe(500 + CLIP_GENERATION_MAX_MS + SPEECH_WORKING_GRACE_MS);
  });
  it('a line whose clip takes 5 s to make is not cut at 3 s and is spoken', async () => {
    vi.useFakeTimers();
    const progress = new SpeechProgress();
    const ac = new AbortController();
    let released = false;
    const cut = vi.fn();
    let release: () => void = () => {};
    const done = new Promise<void>((r) => (release = r));
    void speechWithCap(done, ac, ['Right hand alone, bars 25 to 28.'], cut, progress).then(() => (released = true));
    progress.working(); // the engine began making the clip at once
    await vi.advanceTimersByTimeAsync(5000); // past the never-started mark
    expect(released).toBe(false);
    expect(cut).not.toHaveBeenCalled();
    progress.length(2500); // the clip is made; it plays
    await vi.advanceTimersByTimeAsync(2500);
    release();
    await vi.advanceTimersByTimeAsync(1);
    expect(released).toBe(true);
    expect(cut).not.toHaveBeenCalled();
    expect(ac.signal.aborted).toBe(false);
  });
  it('a clip that never comes (the engine hung) is still cut: at the clip bound + grace', async () => {
    vi.useFakeTimers();
    const progress = new SpeechProgress();
    const ac = new AbortController();
    let releasedAt: number | null = null;
    const t0 = Date.now();
    void speechWithCap(new Promise<void>(() => {}), ac, ['Passed.'], undefined, progress).then(() => (releasedAt = Date.now() - t0));
    progress.working();
    await vi.advanceTimersByTimeAsync(CLIP_GENERATION_MAX_MS + SPEECH_WORKING_GRACE_MS - 10);
    expect(releasedAt).toBeNull();
    await vi.advanceTimersByTimeAsync(20);
    expect(releasedAt).toBe(CLIP_GENERATION_MAX_MS + SPEECH_WORKING_GRACE_MS);
  });
});

describe('a breath after the line, a cut line included (owner 2026-12-18)', () => {
  it('afterLineGapMs: the gap counts from the take’s end but never ends less than LINE_BREATH_MS after the line did; no line, no breath', () => {
    expect(afterLineGapMs({ gapMs: 900, takeEndedAt: 0, now: 100, hadLine: true })).toBe(LINE_BREATH_MS);
    expect(afterLineGapMs({ gapMs: 2100, takeEndedAt: 0, now: 100, hadLine: true })).toBe(2000);
    expect(afterLineGapMs({ gapMs: 900, takeEndedAt: 0, now: 5000, hadLine: true })).toBe(LINE_BREATH_MS);
    expect(afterLineGapMs({ gapMs: 900, takeEndedAt: 0, now: 5000, hadLine: false })).toBe(0);
  });
  it('real flow: a line cut at the never-started mark -> the count-in starts LINE_BREATH_MS later, not at once', async () => {
    vi.useFakeTimers();
    const log: { what: string; at: number }[] = [];
    const t0 = Date.now();
    const b = new BetweenTakes({
      speak: (lines, signal) => {
        const progress = new SpeechProgress();
        const ac = new AbortController();
        signal.addEventListener('abort', () => ac.abort(), { once: true });
        return speechWithCap(new Promise<void>(() => {}), ac, lines, undefined, progress); // an engine that reports nothing
      },
      capMs: speechCeilingMs,
      go: () => log.push({ what: 'go', at: Date.now() - t0 }),
      gapMs: 900,
    });
    b.after(['Right hand alone, bars 25 to 28.']);
    await vi.advanceTimersByTimeAsync(SPEECH_NEVER_STARTED_MS + 5000 + LINE_BREATH_MS + 50);
    expect(log).toHaveLength(1);
    // never started: cut at 3 s; the next take no earlier than a breath after
    expect(log[0].at).toBeGreaterThanOrEqual(SPEECH_NEVER_STARTED_MS + LINE_BREATH_MS);
  });
});

describe('every caller of the between-takes wait shares the cap and the breath', () => {
  const read = (p: string) => readFileSync(p, 'utf8');
  it('the hands-free loop (Drills, Licks, Encore) speaks under speechWithCap with a progress object', () => {
    const h = read('src/ui/handsFree.tsx');
    expect(h).toMatch(/new SpeechProgress\(\)/);
    expect(h).toMatch(/speechWithCap\(/);
    expect(h).toMatch(/capMs: speechCeilingMs/);
  });
  it('the drills key-session coach counts its gap through afterLineGapMs (a cut line gets its breath)', () => {
    const d = read('src/ui/Drills.tsx');
    expect(d.match(/afterLineGapMs\(/g)?.length).toBe(2);
    expect(d).not.toMatch(/Math\.max\(0, HF_REVIEW_MS - \(performance\.now\(\) - t0\)\)/);
  });
});

describe('speechDeadline (pure)', () => {
  it('never started: request + 3 s; started: the longest of cap, own length + grace, last sign + grace; never past the ceiling', () => {
    const base = { requestedAt: 1000, estimateMs: 2000 };
    expect(speechDeadline(base)).toBe(1000 + SPEECH_CAP_MIN_MS);
    const p = new SpeechProgress(() => 4000);
    expect(speechDeadline({ ...base, progress: p })).toBe(1000 + SPEECH_NEVER_STARTED_MS);
    p.start();
    expect(speechDeadline({ ...base, progress: p })).toBe(4000 + SPEECH_CAP_MIN_MS);
    p.length(20_000);
    expect(speechDeadline({ ...base, progress: p })).toBe(4000 + 20_000 + 3000);
    p.length(500_000);
    expect(speechDeadline({ ...base, progress: p })).toBe(4000 + 30_000); // the ceiling
  });
});

describe('the engine reports to the progress object it is given', () => {
  it('speakTake hands `progress` to the speaker (the engine starts it, reports the length)', async () => {
    const progress = new SpeechProgress();
    const seen: unknown[] = [];
    const speaker = {
      speak: async (_t: string, _l: 'en', _s: AbortSignal, _v?: string, _p?: readonly string[], o?: { quick?: boolean; progress?: SpeechProgress }) => {
        seen.push(o?.progress);
        o?.progress?.length(1200);
      },
    };
    await speakTake(speaker, 'en', new AbortController().signal, { feedback: ['Clean.'] }, { progress }).done;
    expect(seen[0]).toBe(progress);
    expect(progress.startedAt).not.toBeNull();
    expect(progress.knownMs).toBe(1200);
  });
});

describe('the voice engines report to the progress object (so a cap can tell never-started from late)', () => {
  it('a recording: VoiceFiles.speak hands `progress` to the player, which reports the clip as it starts', async () => {
    const { VoiceFiles } = await import('../src/speech/voice/files');
    const { voiceKey } = await import('../src/speech/voice/manifest');
    const progress = new SpeechProgress();
    const vf = new VoiceFiles({
      base: '/',
      loadManifest: async () => ({ v: 1, voice: 'af_heart', model: (await import('../src/speech/voice/manifest')).VOICE_MODEL, files: { [voiceKey('Listen.')]: 2000 } }),
      play: async (_u, _r, _s, p) => p?.length(2000),
      warm: () => {},
      stop: () => {},
    });
    await vf.load();
    expect(await vf.speak('Listen.', 1, new AbortController().signal, 'Listen.', progress)).toBe(true);
    expect(progress.startedAt).not.toBeNull();
    expect(progress.knownMs).toBe(2000);
  });
  it('reading mode (no voice wanted): the line "starts" at once', async () => {
    const { BrowserPromptPlayer } = await import('../src/speech/tts');
    const { setTalk } = await import('../src/speech/talk');
    setTalk(false);
    const progress = new SpeechProgress();
    await new BrowserPromptPlayer().speak('Bars 13 to 16.', 'en', new AbortController().signal, undefined, undefined, { progress });
    expect(progress.startedAt).not.toBeNull();
  });
});
