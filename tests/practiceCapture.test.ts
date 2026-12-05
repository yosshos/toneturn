// SPEC-PRACTICE-CAPTURE §7: the practice capture's unit tests — the clock fit, the onset alignment, sessions, the cap,
// the WAV header, the export zip, delete all, the quota store, "off means off", MIDI dispatch unchanged by the tap,
// and the privacy guard (no network in the capture's modules).
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { alignLag, capPlan, CAPTURE_SESSION_GAP_MS, FluxEnvelope, fluxReader, mapFrames, sessionAlign, sessionOf, toInt16, wavHeader, type Anchor } from '../src/speech/practiceCaptureMath';
import { buildExport, captureUsage, makeRoom, memoryCaptureStore, takeJson, type CaptureSession, type CaptureStore, type CaptureTake } from '../src/storage/capture';
import { MidiInput } from '../src/speech/midi';

// ── a tiny zip reader (central directory; stored entries, data descriptors) ──
function unzip(b: Uint8Array): Map<string, Uint8Array> {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  let e = b.length - 22;
  while (v.getUint32(e, true) !== 0x06054b50) e--;
  const n = v.getUint16(e + 10, true);
  let o = v.getUint32(e + 16, true);
  const out = new Map<string, Uint8Array>();
  const dec = new TextDecoder();
  for (let i = 0; i < n; i++) {
    expect(v.getUint32(o, true)).toBe(0x02014b50);
    const size = v.getUint32(o + 20, true);
    const nl = v.getUint16(o + 28, true);
    const at = v.getUint32(o + 42, true);
    const name = dec.decode(b.subarray(o + 46, o + 46 + nl));
    const lnl = v.getUint16(at + 26, true);
    const lx = v.getUint16(at + 28, true);
    out.set(name, b.subarray(at + 30 + lnl + lx, at + 30 + lnl + lx + size));
    o += 46 + nl;
  }
  return out;
}

describe('mapFrames: the audio clock fitted to the page clock', () => {
  it('a linear fit over the anchors, 50 ppm drift included', () => {
    const sr = 48000;
    const anchors: Anchor[] = [];
    for (let k = 0; k < 200; k++) {
      const frame = k * 4096 * 20;
      const ctxT = frame / sr;
      // the page clock runs 50 ppm ahead of the audio clock, ±0.3 ms timestamp jitter
      anchors.push([frame, ctxT, 5000 + ctxT * 1000 * (1 + 50e-6) + Math.sin(k * 1.7) * 0.3]);
    }
    const m = mapFrames(anchors, sr);
    expect(m.ppm).toBeGreaterThan(40);
    expect(m.ppm).toBeLessThan(60);
    const frame = 600 * sr; // 10 minutes in
    expect(Math.abs(m.perfOf(frame) - (5000 + 600_000 * (1 + 50e-6)))).toBeLessThan(0.2);
  });
  it('one anchor: an offset only; none: zero', () => {
    expect(mapFrames([[0, 1, 2000]], 48000).perfOf(48000)).toBeCloseTo(2000, 5);
    expect(mapFrames([], 48000).ppm).toBe(0);
  });
});

/** Synthetic piano-like onsets: decaying tones at known times, plus noise. */
function synth(sr: number, secs: number, onsSec: number[], seed = 1): Float32Array {
  const x = new Float32Array(Math.round(sr * secs));
  let r = seed;
  const rnd = () => ((r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff) * 2 - 1;
  for (let i = 0; i < x.length; i++) x[i] = rnd() * 0.004;
  onsSec.forEach((t, k) => {
    const f = 220 * 2 ** ((k * 5) % 24 / 12);
    const s0 = Math.round(t * sr);
    for (let i = 0; i < sr * 0.5 && s0 + i < x.length; i++) x[s0 + i] += 0.3 * Math.exp(-i / (sr * 0.12)) * Math.sin((2 * Math.PI * f * i) / sr);
  });
  return x;
}

describe('alignLag: the take\'s audio against its MIDI', () => {
  const sr = 16000;
  it('at 48 kHz too', () => {
    const ons = Array.from({ length: 10 }, (_, i) => 300 + i * 270);
    const x = synth(48000, 3.4, ons.map((t) => (t + 61) / 1000), 5);
    const env = new FluxEnvelope();
    env.push(x);
    const a = alignLag(fluxReader(env.values, (i) => (i / 48000) * 1000), ons.map((t) => ({ perf: t, vel: 70 })), 30);
    expect(Math.abs(a.lagMs - 61)).toBeLessThanOrEqual(2);
  });
  const onsMs = Array.from({ length: 16 }, (_, i) => 400 + i * 230 + ((i * 37) % 60));
  for (const lag of [17, 43, 88]) {
    it(`finds a ${lag} ms lag within ±2 ms`, () => {
      const x = synth(sr, 5, onsMs.map((t) => (t + lag) / 1000), lag);
      const env = new FluxEnvelope();
      env.push(x);
      const perf0 = 10_000; // performance time of sample 0
      const read = fluxReader(env.values, (i) => perf0 + (i / sr) * 1000);
      const a = alignLag(read, onsMs.map((t) => ({ perf: perf0 + t, vel: 80 })), 30);
      expect(Math.abs(a.lagMs - lag)).toBeLessThanOrEqual(2);
      expect(a.aligned).toBe(true);
      expect(a.peakRatio).toBeGreaterThanOrEqual(1.5);
    });
  }
  it('a lag past the window (Bluetooth) is not aligned at the edge; the prior plus output latency finds it', () => {
    const lag = 230;
    const x = synth(sr, 5, onsMs.map((t) => (t + lag) / 1000), 7);
    const env = new FluxEnvelope();
    env.push(x);
    const perf0 = 10_000;
    const read = fluxReader(env.values, (i) => perf0 + (i / sr) * 1000);
    const ons = onsMs.map((t) => ({ perf: perf0 + t, vel: 80 }));
    // the best score on the window's last step is not a peak: never aligned, however strong
    const ramp = alignLag((p) => Math.exp((p - perf0) / 20), ons, 0, -40, 60);
    expect(ramp.lagMs).toBe(60);
    expect(ramp.peakRatio).toBeGreaterThanOrEqual(1.5);
    expect(ramp.aligned).toBe(false);
    const wide = alignLag(read, ons, 30 + 200);
    expect(Math.abs(wide.lagMs - lag)).toBeLessThanOrEqual(2);
    expect(wide.aligned).toBe(true);
  });
  it('fewer than 8 note-ons: never aligned', () => {
    const few = onsMs.slice(0, 6);
    const x = synth(sr, 3, few.map((t) => (t + 40) / 1000));
    const env = new FluxEnvelope();
    env.push(x);
    const a = alignLag(fluxReader(env.values, (i) => (i / sr) * 1000), few.map((t) => ({ perf: t, vel: 90 })), 30);
    expect(a.nOn).toBe(6);
    expect(a.aligned).toBe(false);
  });
  it('the session: median and MAD; aligned with 3 takes within ±5 ms', () => {
    expect(sessionAlign([40, 42, 44, 90]).aligned).toBe(true);
    expect(sessionAlign([40, 42, 44, 90]).lagMs).toBe(43);
    expect(sessionAlign([10, 40, 90]).aligned).toBe(false);
    expect(sessionAlign([]).lagMs).toBeNull();
  });
});

describe('sessionOf and capPlan', () => {
  const dev = { micId: 'm1', midiDevice: 'Keys', sampleRate: 48000 };
  it('a 20-minute gap, another microphone or sample rate opens a new session', () => {
    const prev = { ...dev, lastAt: 1_000_000 };
    expect(sessionOf(null, 0, dev)).toBe('new');
    expect(sessionOf(prev, 1_000_000 + CAPTURE_SESSION_GAP_MS - 1, dev)).toBe('same');
    expect(sessionOf(prev, 1_000_000 + CAPTURE_SESSION_GAP_MS + 1, dev)).toBe('new');
    expect(sessionOf(prev, 1_000_100, { ...dev, micId: 'm2' })).toBe('new');
    expect(sessionOf(prev, 1_000_100, { ...dev, sampleRate: 44100 })).toBe('new');
    expect(sessionOf(prev, 1_000_100, { ...dev, midiDevice: 'Other' })).toBe('new');
  });
  it('deletes whole sessions, oldest first, never the open one', () => {
    const ss = [
      { id: 'c', startedAt: '2026-12-03', bytes: 400 },
      { id: 'a', startedAt: '2026-12-01', bytes: 400 },
      { id: 'b', startedAt: '2026-12-02', bytes: 400 },
    ];
    expect(capPlan(ss, null, 1000, 100)).toEqual(['a']);
    expect(capPlan(ss, 'a', 1000, 100)).toEqual(['b']);
    expect(capPlan(ss, null, 1000, 700)).toEqual(['a', 'b', 'c']);
    expect(capPlan(ss, 'c', 1000, 700)).toEqual(['a', 'b']);
    expect(capPlan(ss, null, 2000, 100)).toEqual([]);
    // the open session alone over the cap: nothing else to delete, it stays
    expect(capPlan([{ id: 'x', startedAt: '1', bytes: 5000 }], 'x', 1000, 100)).toEqual([]);
  });
});

describe('wavHeader and toInt16', () => {
  it('RIFF / WAVE, PCM mono 16-bit, the sizes', () => {
    const h = wavHeader(48000, 1000);
    const v = new DataView(h.buffer);
    expect(new TextDecoder().decode(h.subarray(0, 4))).toBe('RIFF');
    expect(new TextDecoder().decode(h.subarray(8, 16))).toBe('WAVEfmt ');
    expect(v.getUint32(4, true)).toBe(36 + 2000);
    expect(v.getUint16(20, true)).toBe(1);
    expect(v.getUint16(22, true)).toBe(1);
    expect(v.getUint32(24, true)).toBe(48000);
    expect(v.getUint32(28, true)).toBe(96000);
    expect(v.getUint16(34, true)).toBe(16);
    expect(v.getUint32(40, true)).toBe(2000);
  });
  it('clips', () => {
    expect([...toInt16(new Float32Array([0, 1.5, -2, 0.5]))]).toEqual([0, 32767, -32768, 16383]);
  });
});

function takeOf(id: string, sessionId: string, frames: number, chunks: number, at = '2026-12-05T10:00:00.000Z'): CaptureTake {
  return {
    id,
    sessionId,
    startedAt: at,
    durationMs: 1000,
    audio: { sr: 1000, frames, chunks, frame0: 0, frame0Perf: 5000, anchors: [[0, 0, 5000]], baseLatency: 0.01, outputLatency: 0.02, gaps: [] },
    midi: { device: 'Keys', octave: 0, pedalInvert: false, events: [{ perf: 5250, raw: [0x90, 60, 80], note: 60 }, { perf: 5500, raw: [0x80, 60, 0], note: 60 }] },
    score: { screen: 'drill', kind: 'drill', itemId: 'scales-1', bpm: 80, latencyMs: 3 },
    device: { micId: 'm', micLabel: 'Mic', sampleRate: 1000, headphones: false, audioOutput: null, midiSound: true, ua: 'test' },
    blanks: [{ kind: 'click', from: 5100, to: 5250 }],
    ended: 'done',
  };
}
async function seed(st: CaptureStore, sid: string, startedAt: string, takeIds: string[]) {
  const s: CaptureSession = { id: sid, startedAt, lastAt: Date.parse(startedAt), device: { micId: 'm', micLabel: 'Mic', midiDevice: 'Keys', sampleRate: 1000 }, takes: takeIds, bytes: takeIds.length * 3000 };
  await st.putSession(s);
  for (const t of takeIds) {
    await st.putTake(takeOf(t, sid, 1500, 2, startedAt));
    await st.putPcm(t, 0, new Int16Array(1000).fill(7).buffer);
    await st.putPcm(t, 1, new Int16Array(500).fill(9).buffer);
  }
}

describe('the store: usage, export, delete all, the quota', () => {
  it('usage from frames × 2, no blob scan', async () => {
    const st = memoryCaptureStore();
    await seed(st, 's1', '2026-12-01T10:00:00.000Z', ['t1', 't2']);
    const u = await captureUsage(st);
    expect(u).toEqual({ bytes: 6000, hours: 3 / 3600, sessions: 1, takes: 2 });
  });
  it('the export zip: manifest.json, two sessions, WAV + JSON per take, MIDI in seconds from sample 0', async () => {
    const st = memoryCaptureStore();
    await seed(st, 's1', '2026-12-01T10:00:00.000Z', ['t1']);
    await seed(st, 's2', '2026-12-02T10:00:00.000Z', ['t2', 't3']);
    const { name, blob, takes } = await buildExport(st, { app: '0.165.0', now: new Date(2026, 11, 5, 9, 7) });
    expect(name).toBe('practice-capture-20261205-0907.zip');
    expect(takes).toBe(3);
    const files = unzip(new Uint8Array(await blob.arrayBuffer()));
    const man = JSON.parse(new TextDecoder().decode(files.get('manifest.json')!));
    expect(man.format).toBe('toneturn-practice-capture');
    expect(man.version).toBe(1);
    expect(man.sessions.map((s: { id: string }) => s.id)).toEqual(['s1', 's2']);
    expect(man.sessions[1].takes).toBe(2);
    const ses = JSON.parse(new TextDecoder().decode(files.get('sessions/s2/session.json')!));
    expect(ses.takes).toEqual(['t2', 't3']);
    const wav = files.get('sessions/s2/t3.wav')!;
    expect(wav.length).toBe(44 + 3000);
    const pcm = new Int16Array(wav.slice(44).buffer);
    expect(pcm[0]).toBe(7);
    expect(pcm[1499]).toBe(9);
    const tj = JSON.parse(new TextDecoder().decode(files.get('sessions/s1/t1.json')!));
    expect(tj.midi.events[0].t).toBeCloseTo(0.25, 6);
    expect(tj.blanks[0].from).toBeCloseTo(0.1, 6);
    expect(tj.score.itemId).toBe('scales-1');
    // only some sessions
    const part = await buildExport(st, { app: 'x', only: ['s1'] });
    expect(part.takes).toBe(1);
  });
  it('takeJson keeps the raw perf next to t', () => {
    const j = takeJson(takeOf('t', 's', 10, 1)) as { midi: { events: { perf: number; t: number }[] } };
    expect(j.midi.events[1]).toMatchObject({ perf: 5500, t: 0.5 });
  });
  it('makeRoom deletes the oldest sessions for half an hour of room; delete all empties the store', async () => {
    const st = memoryCaptureStore();
    await seed(st, 'old', '2026-11-01T10:00:00.000Z', ['a']);
    await seed(st, 'mid', '2026-11-15T10:00:00.000Z', ['b']);
    await seed(st, 'open', '2026-12-05T10:00:00.000Z', ['c']);
    // sr 1000: half an hour = 3.6 MB; each take is 3000 bytes — a cap just over that forces two deletions
    const gone = await makeRoom(st, 'open', 1000, 3_600_000 + 3500);
    expect(gone).toEqual(['old', 'mid']);
    expect((await st.sessions()).map((s) => s.id)).toEqual(['open']);
    expect(await st.pcm('a', 0)).toBeNull();
    await st.deleteAll();
    expect(await captureUsage(st)).toEqual({ bytes: 0, hours: 0, sessions: 0, takes: 0 });
  });
  it('the memory store refuses PCM past its quota', async () => {
    const st = memoryCaptureStore(3000);
    expect(await st.putPcm('t', 0, new ArrayBuffer(2000))).toEqual({ ok: true });
    expect(await st.putPcm('t', 1, new ArrayBuffer(2000))).toEqual({ ok: false, reason: 'quota' });
    // replacing a chunk counts only the difference
    expect(await st.putPcm('t', 0, new ArrayBuffer(2500))).toEqual({ ok: true });
  });
});

describe('off means off', () => {
  afterEach(() => vi.unstubAllGlobals());
  it('with the switch off nothing opens the microphone or starts a take', async () => {
    const gum = vi.fn(async () => {
      throw new Error('no');
    });
    vi.stubGlobal('navigator', { mediaDevices: { getUserMedia: gum }, userAgent: 'test', permissions: undefined });
    vi.stubGlobal('AudioWorkletNode', class {});
    vi.stubGlobal('document', { addEventListener() {}, removeEventListener() {} });
    vi.stubGlobal('window', { isSecureContext: true, addEventListener() {}, removeEventListener() {} });
    const pc = await import('../src/speech/practiceCapture');
    pc.setPracticeCaptureOn(false);
    expect(pc.canCapture()).toBe(false);
    const release = pc.armCapture();
    expect(pc.beginCaptureTake({ screen: 'drill', kind: 'drill', itemId: 'scales-1' })).toBeNull();
    release();
    await new Promise((r) => setTimeout(r, 20));
    expect(gum).not.toHaveBeenCalled();
    expect(pc.captureState()).toBe('off');
    // switched on: arming asks for the microphone (here it fails, which leaves the capture closed)
    pc.setPracticeCaptureOn(true);
    const rel2 = pc.armCapture();
    await vi.waitFor(() => expect(gum).toHaveBeenCalledTimes(1), { timeout: 5000 });
    await new Promise((r) => setTimeout(r, 50));
    expect(pc.captureState()).toBe('off');
    // a failed open is not retried on every take for this page load
    const rel3 = pc.armCapture();
    expect(pc.canCapture()).toBe(false);
    expect(pc.beginCaptureTake({ screen: 'drill', kind: 'drill', itemId: 'scales-1' })).toBeNull();
    await new Promise((r) => setTimeout(r, 20));
    expect(gum).toHaveBeenCalledTimes(1);
    rel3();
    rel2();
    pc.setPracticeCaptureOn(false);
    // a screen armed while the switch was off is reached when the switch goes on (the permission tap clears the block)
    const stop = vi.fn();
    gum.mockImplementation(async () => ({ getTracks: () => [{ stop }] }) as unknown as never);
    const rel4 = pc.armCapture();
    pc.setPracticeCaptureOn(true);
    expect(await pc.requestCapturePermission()).toBe(true);
    expect(stop).toHaveBeenCalled();
    // the permission probe, then the armed screen's own open
    await vi.waitFor(() => expect(gum).toHaveBeenCalledTimes(3), { timeout: 5000 });
    rel4();
    pc.setPracticeCaptureOn(false);
  });
});

describe('MIDI timing does not change', () => {
  it('a raw tap runs after every listener and the listeners see the same notes, in the same order', () => {
    const run = (tap: boolean) => {
      const m = new MidiInput();
      const seen: string[] = [];
      m.onNote((n, on, at, vel) => seen.push(`L ${n} ${on} ${at} ${vel}`));
      m.onCC((cc, v, at) => seen.push(`C ${cc} ${v} ${at}`));
      if (tap) m.onRaw((d, at) => seen.push(`R ${d[0]} ${at}`));
      for (let i = 0; i < 200; i++) {
        m.message([0x90, 40 + (i % 40), 60 + (i % 50)], i * 10);
        if (i % 7 === 0) m.message([0xb0, 64, i % 2 ? 127 : 0], i * 10 + 1);
        m.message([0x80, 40 + (i % 40), 0], i * 10 + 5);
      }
      return seen;
    };
    const plain = run(false);
    const tapped = run(true);
    expect(tapped.filter((s) => !s.startsWith('R'))).toEqual(plain);
    // each raw entry right after its message's listeners
    expect(tapped[0].startsWith('L')).toBe(true);
    expect(tapped[1].startsWith('R')).toBe(true);
  });
  it('a throwing tap never breaks the input', () => {
    const m = new MidiInput();
    const got: number[] = [];
    m.onRaw(() => {
      throw new Error('x');
    });
    m.onNote((n) => got.push(n));
    m.message([0x90, 60, 90], 1);
    m.message([0x90, 62, 90], 2);
    expect(got).toEqual([60, 62]);
  });
});

describe('privacy: the capture never touches the network', () => {
  const files = ['src/speech/practiceCapture.ts', 'src/speech/practiceCaptureMath.ts', 'src/speech/pcmTap.worklet.js', 'src/storage/capture.ts', 'src/ui/PracticeCaptureSettings.tsx'];
  for (const f of files)
    it(f, () => {
      const src = readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
      for (const bad of ['fetch(', 'XMLHttpRequest', 'sendBeacon', 'WebSocket', 'EventSource', 'navigator.share', 'emitDetail', 'supabase']) expect(src.includes(bad), `${f} uses ${bad}`).toBe(false);
      expect(/from\s+['"][^'"]*cloud\//.test(src), `${f} imports from cloud/`).toBe(false);
    });
});
