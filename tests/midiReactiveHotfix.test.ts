// Owner-blocking bug 2026-12-17 (live 0.218): in the piece coach the bars lit but Toni was silent, there was no count-in
// click and no MIDI indicator, and the learner's playing was never registered (Drills worked on the same machine; a restart
// did not help: the app resumes straight into the piece). Causes, all in the shared path:
//   1. `hasMidi = midi.devices.length > 0` read once at render: a screen that mounts before MIDI access is granted again
//      never saw the keyboard (src 'mic', no wait pass) — now one reactive definition (ui/useHasMidi.ts);
//   2. Toni's brief / first line was capped only between takes: a never-settling speech held the take (`talking`) for ever;
//   3. the note that ended a stuck speech was spent on the speech, not on the take waiting for notes;
//   4. the wait stage never unlocked / woke the audio.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { MidiInput } from '../src/speech/midi';
import { startComputerKeys } from '../src/speech/computerKeys';
import { SPEECH_CAP_MIN_MS, speechWithCap } from '../src/engine/piece/between';
import { START_ASK_MS, armOutput, startAskDue } from '../src/audio/takeStart';
import { hasMidiNow, subscribeMidiState } from '../src/ui/useHasMidi';
import { midi } from '../src/speech/midi';

const src = (f: string) => readFileSync(new URL(`../src/ui/${f}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

type Msg = (e: { data: number[]; timeStamp: number }) => void;
/** A browser whose MIDI access arrives late: one keyboard, plugged in when `enable()` resolves. */
function fakeBrowser() {
  let onmidimessage: Msg | null = null;
  const input = { name: 'Fake keys', set onmidimessage(f: Msg | null) { onmidimessage = f; }, get onmidimessage() { return onmidimessage; } };
  const access = { inputs: new Map([['a', input]]), onstatechange: null as (() => void) | null };
  vi.stubGlobal('navigator', { requestMIDIAccess: async () => access });
  return { play: (n: number) => onmidimessage?.({ data: [0x90, n, 90], timeStamp: 5 }) };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('the screen mounted before MIDI exists follows the keyboard that arrives later', () => {
  it('the state subscription fires when the device appears, and a note listener attached BEFORE it hears the first note', async () => {
    const kb = fakeBrowser();
    const m = new MidiInput();
    expect(m.devices).toEqual([]);
    const heard: number[] = [];
    m.onNote((n, on) => on && heard.push(n)); // the wait stage's listener, attached at mount: no device yet
    let changes = 0;
    m.onState(() => changes++);
    await m.enable(); // a later grant (enableMidiIfGranted)
    expect(changes).toBeGreaterThan(0);
    expect(m.devices).toEqual(['Fake keys']);
    kb.play(62);
    expect(heard).toEqual([62]);
  });
  it('hasMidiNow reads the one shared device list; the shared subscription is the same state feed', async () => {
    fakeBrowser();
    expect(hasMidiNow()).toBe(false);
    let n = 0;
    const off = subscribeMidiState(() => n++);
    await midi.enable();
    expect(n).toBeGreaterThan(0);
    expect(hasMidiNow()).toBe(true);
    off();
  });
  it('the computer keyboard as a piano announces itself and its removal', () => {
    vi.stubGlobal('addEventListener', () => {});
    vi.stubGlobal('removeEventListener', () => {});
    const m = new MidiInput();
    let n = 0;
    m.onState(() => n++);
    const off = startComputerKeys(m);
    expect(n).toBe(1);
    off();
    expect(n).toBe(2);
  });
  it('no screen reads midi.devices once at render: the shared hook everywhere a screen gates on a keyboard', () => {
    for (const f of ['Pieces.tsx', 'WaitMode.tsx', 'ChordBuilder.tsx', 'ImprovCheck.tsx', 'DrumGame.tsx', 'GrooveOff.tsx', 'DrillCreator.tsx']) {
      expect(src(f).match(/midi\.devices\.length/g)?.length ?? 0, f).toBe(0);
      expect(src(f), f).toContain('useHasMidi');
    }
    // ImprovStudio keeps event-time reads (a take's save); its render-time warning is the hook
    expect(src('ImprovStudio.tsx')).not.toMatch(/midi\.devices\.length === 0/);
    expect(src('ImprovStudio.tsx')).toContain('useHasMidi');
    // DrillTake / RubatoTake already follow the keyboard (useInputDecision subscribes to midi.onState)
    expect(src('DrillTake.tsx')).toContain('useInputDecision');
  });
});

describe('speech that never settles frees Toni, and a note is still registered', () => {
  beforeEach(() => vi.useFakeTimers());
  it('a never-settling line (a brief) resolves within 8 s and aborts; a MIDI note at 3 s is registered meanwhile', async () => {
    const m = new MidiInput();
    const heard: number[] = [];
    m.onNote((n, on) => on && heard.push(n));
    const ac = new AbortController();
    let talking = true;
    const said = new Promise<void>(() => {}); // tts.speak on a stalled output
    const done = speechWithCap(said, ac, ['Bars 1 to 4.']).then(() => (talking = false));
    await vi.advanceTimersByTimeAsync(3000);
    m.message([0x90, 64, 80], 3000);
    expect(heard).toEqual([64]);
    expect(talking).toBe(true);
    await vi.advanceTimersByTimeAsync(SPEECH_CAP_MIN_MS);
    await done;
    expect(talking).toBe(false);
    await vi.advanceTimersByTimeAsync(0);
    expect(ac.signal.aborted).toBe(true);
  });
  it('the piece coach says every line through the capped helper (never a bare untilAbort)', () => {
    const t = src('Pieces.tsx');
    // (2026-12-23: one way to say a line in every module, ui/takeVoice.ts toniSays; the cap is there and nowhere else)
    expect(src('takeVoice.ts')).toMatch(/return speechWithCap\(done, ac,/);
    expect(t).toContain('toniSays(');
    for (const f of ['Pieces.tsx', 'handsFree.tsx']) expect(src(f), f).not.toMatch(/speakTake\(|untilAbort\((said|done)/);
    expect(t).not.toContain('speechWithCap(');
  });
});

describe('the note that ends a stuck speech starts the take waiting for a note', () => {
  it('the ask lives while the hold lifts, starts once, and expires', () => {
    const a = { n: 0, at: 0 };
    expect(startAskDue(a, 0, true, 1000)).toBe(false); // no ask
    expect(startAskDue(a, 1, false, 2000)).toBe(false); // asked, still held
    expect(startAskDue(a, 1, true, 2300)).toBe(true); // hold lifted: start on that note
    expect(startAskDue(a, 1, true, 2400)).toBe(false); // once
    expect(startAskDue(a, 2, false, 5000)).toBe(false);
    expect(startAskDue(a, 2, true, 5000 + START_ASK_MS + 1)).toBe(false); // too late: another moment
  });
  it('the host bumps it from the same note that ends the line; DrillTake takes it', () => {
    expect(src('Pieces.tsx')).toMatch(/useAnyNote\(talking[^\n]*\(next\(\), setGoNote/);
    expect(src('Pieces.tsx')).toContain('startOn={goNote}');
    expect(src('DrillTake.tsx')).toContain('startAskDue(');
  });
});

describe('the audio opens when a wait or take stage mounts', () => {
  it('armOutput unlocks then wakes the output, and never throws', async () => {
    const calls: string[] = [];
    await armOutput({ unlock: async () => void calls.push('unlock'), wakeOutput: async () => void calls.push('wake') });
    expect(calls).toEqual(['unlock', 'wake']);
    await expect(armOutput({ unlock: () => Promise.reject(new Error('blocked')), wakeOutput: async () => void calls.push('never') })).resolves.toBeUndefined();
    expect(calls).toEqual(['unlock', 'wake']);
  });
  it('the wait stage calls it on mount', () => {
    expect(src('WaitMode.tsx')).toMatch(/useEffect\(\(\) => void armOutput\(piano\), \[\]\)/);
  });
});
