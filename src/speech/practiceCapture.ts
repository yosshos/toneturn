// SPEC-PRACTICE-CAPTURE: while the player practises with MIDI, the laptop microphone is recorded beside the raw MIDI
// (the answer key), for the future microphone score follower's thresholds. Behind Settings → Privacy → "Record the
// microphone while I play MIDI", OFF by default.
//
//  · Off means off: with the switch off nothing here opens the microphone (no getUserMedia), adds a listener or
//    touches a database — every entry point checks the switch first.
//  · On this device only: PCM chunks into IndexedDB 'toneturn-capture' (storage/capture.ts). No network of any kind
//    (no fetch / XHR / beacon / socket, nothing from src/cloud) — tests/practiceCapture.test.ts reads this file.
//  · Never in the way of the take: the stream opens when a capable screen mounts (armCapture), its own AudioContext
//    (not the piano's), an AudioWorklet tap (pcmTap.worklet.js) posting 4096 frames at a time; the MIDI tap runs after
//    every listener (midi.onRaw) and only pushes into an array; IDB writes once per 5 s chunk; the alignment runs in
//    idle time after the take.
//  · Writes only inside a take, with a second before (a 2 s ring) and a second after.

import tapUrl from './pcmTap.worklet.js?url&no-inline';
import { midi } from './midi';
import { openCapture, stopStream } from './mic';
import { alignLag, ALIGN_PRIOR_MS, CAPTURE_CAP, CAPTURE_MIN_FREE, FluxEnvelope, fluxReader, mapFrames, sessionOf, toInt16, type Anchor } from './practiceCaptureMath';
import { indexedCaptureStore, makeRoom, sessionAlignOf, type BlankKind, type CaptureEnded, type CaptureMidiEvent, type CaptureScore, type CaptureSession, type CaptureStore, type CaptureTake } from '../storage/capture';

export const PRE_MS = 1000;
export const POST_MS = 1000;
const RING_MS = 2000;
const CHUNK_SEC = 5;
/** The stream closes after this long without a take (the screen still open). */
export const IDLE_CLOSE_MS = 60_000;
/** A screen leaving: the stream waits this long for the next one (the piece coach remounts its take per task). */
const UNMOUNT_GRACE_MS = 3000;
/** The longest gap filled with silence (so sample index = context frame − frame 0); longer ends the take. */
const MAX_GAP_FILL_S = 10;
/** Alignment reads at most this much audio from the take's start. */
const ALIGN_MAX_S = 120;
/** Main-thread time per audio block (moving average) above which the capture stops for this page load. */
const BUDGET_BLOCK_MS = 2;
/** A take with no MIDI for this long ends (wait mode / free time have no end of their own). */
export const NO_MIDI_END_MS = 45_000;
/** The longest take. */
export const MAX_TAKE_MS = 30 * 60_000;
/** The cap is checked again every this many chunks (5 min at 5 s a chunk). */
const CAP_CHECK_CHUNKS = 60;

// ───────────────────────────── the app around it (set by App) ─────────────────────────────

export interface CaptureEnv {
  /** piano.setOutputLog: the app's clicks, band and live keys as heard. */
  outputLog?: (fn: ((kind: 'click' | 'band' | 'live', from: number, to: number) => void) | null) => void;
  /** tts setSpeechLog: Toni's lines. */
  speechLog?: (fn: ((from: number, to: number) => void) | null) => void;
  /** An analyser on the app's master output. */
  outAnalyser?: () => AnalyserNode | null;
  /** Settings at take time. */
  device?: () => { headphones: boolean; audioOutput: string | null; midiSound: boolean };
  /** The alignment's prior: mic route − MIDI route (ms), null = uncalibrated. */
  priorMs?: () => number | null;
}
let env: CaptureEnv = {};
export function setCaptureEnv(e: CaptureEnv) {
  env = e;
}

let store: CaptureStore | null = null;
export const captureStore = (): CaptureStore => (store ??= indexedCaptureStore());
/** Tests: an in-memory store. */
export function setCaptureStore(s: CaptureStore | null) {
  store = s;
}

// ───────────────────────────── state ─────────────────────────────

type Paused = null | 'space' | 'budget';
let on = false;
let paused: Paused = null;
let lastError: string | null = null;
/** Screens that may take a MIDI take now (armed whether the switch is on or not, so switching on reaches them). */
const armed = new Set<symbol>();
/** The microphone failed to open: no retry on every take for this page load (cleared by requestCapturePermission). */
let openBlocked = false;
/** Bumped by delete all: a save, chunk or alignment from before it never writes into the new, empty database. */
let dataGen = 0;
let closeTimer: ReturnType<typeof setTimeout> | null = null;

interface RingBlock {
  frame: number;
  pcm: Int16Array;
  at: number;
}
interface Live {
  stream: MediaStream;
  track: MediaStreamTrack | undefined;
  ctx: AudioContext;
  node: AudioWorkletNode;
  sr: number;
  anchors: Anchor[];
  ring: RingBlock[];
  midiRing: CaptureMidiEvent[];
  offRaw: () => void;
  offPage: () => void;
}
let live: Live | null = null;
let opening: Promise<void> | null = null;
/** Bumped on every close: an open that finishes after a close lets its stream go. */
let gen = 0;

/** The page's context for the next takes (the piece coach: piece, stage, hand…), merged into each take's score. */
let context: Partial<CaptureScore> = {};
export function setCaptureContext(c: Partial<CaptureScore> | null) {
  context = c ?? {};
}

const stateL = new Set<() => void>();
export type CaptureState = 'off' | 'open' | 'recording';
export function captureState(): CaptureState {
  if (!live) return 'off';
  return runs.size ? 'recording' : 'open';
}
export function onCaptureState(cb: () => void) {
  stateL.add(cb);
  return () => void stateL.delete(cb);
}
const notify = () => stateL.forEach((l) => l());

// ── budget / diagnostics ──
const midiDelays: number[] = [];
let blockCost = 0;
let blockN = 0;
export interface LastTakeInfo {
  id: string;
  frames: number;
  gaps: number;
  durationMs: number;
  ended: CaptureEnded;
  lagMs?: number;
  aligned?: boolean;
}
let lastTakeInfo: LastTakeInfo | null = null;
export interface CaptureStats {
  on: boolean;
  state: CaptureState;
  paused: Paused;
  error: string | null;
  sr: number | null;
  /** p95 of performance.now() − event timestamp at the MIDI tap (the last listener), ms; null before 20 notes. */
  midiP95: number | null;
  /** Main-thread ms per audio block (moving average). */
  blockMs: number;
  last: LastTakeInfo | null;
}
export function captureStats(): CaptureStats {
  const d = [...midiDelays].sort((a, b) => a - b);
  return { on, state: captureState(), paused, error: lastError, sr: live?.sr ?? null, midiP95: d.length >= 20 ? Math.round(d[Math.floor(d.length * 0.95)] * 100) / 100 : null, blockMs: Math.round(blockCost * 1000) / 1000, last: lastTakeInfo };
}
export const capturePaused = () => paused;

// ───────────────────────────── the switch ─────────────────────────────

/** Settings → practiceCapture. Off: any open take is deleted and the stream closes at once. */
export function setPracticeCaptureOn(v: boolean) {
  if (on === v) return;
  on = v;
  if (!v) {
    for (const r of [...runs]) r.discard();
    close();
  } else if (armed.size && canCapture()) void ensureOpen();
  notify();
}

/**
 * The switch was just turned on by the player (a tap): ask for the microphone now, so the permission prompt never
 * lands in the middle of a take; a success clears an earlier failed open.
 */
export async function requestCapturePermission(): Promise<boolean> {
  const r = await openCapture({ echoCancellation: false, noiseSuppression: false, autoGainControl: false }, { side: true }).catch(() => null);
  if (!r || !r.ok) {
    openBlocked = true;
    lastError = r && !r.ok ? r.error.code : 'open failed';
    notify();
    return false;
  }
  stopStream(r.stream);
  openBlocked = false;
  lastError = null;
  if (on && armed.size) void ensureOpen();
  notify();
  return true;
}
export const practiceCaptureOn = () => on;

/** Whether this device can capture (the switch on, not paused, an AudioWorklet and getUserMedia). */
export function canCapture(): boolean {
  return on && paused === null && !openBlocked && typeof AudioWorkletNode !== 'undefined' && typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;
}

// ───────────────────────────── the stream ─────────────────────────────

/** A capable screen mounted (a MIDI take may come): open the stream ahead of the take. Returns the release. */
export function armCapture(): () => void {
  const token = Symbol('arm');
  armed.add(token);
  if (on) {
    if (closeTimer) clearTimeout(closeTimer);
    closeTimer = null;
    if (canCapture()) void ensureOpen();
  }
  return () => {
    if (!armed.delete(token)) return;
    if (!armed.size && live) scheduleClose(UNMOUNT_GRACE_MS);
  };
}

function scheduleClose(ms: number) {
  if (closeTimer) clearTimeout(closeTimer);
  closeTimer = setTimeout(() => {
    closeTimer = null;
    if (!runs.size) close();
    else scheduleClose(ms);
  }, ms);
}

function ensureOpen(): Promise<void> {
  if (live) return Promise.resolve();
  if (opening) return opening;
  const g = gen;
  opening = (async () => {
    const r = await openCapture({ echoCancellation: false, noiseSuppression: false, autoGainControl: false }, { side: true }).catch((e: unknown) => ({ ok: false as const, error: { code: e instanceof Error ? e.message : 'open failed' } }));
    if (!r.ok) {
      lastError = r.error.code;
      if (on && g === gen) openBlocked = true;
      notify();
      return;
    }
    if (!on || g !== gen) return stopStream(r.stream);
    let ctx: AudioContext | null = null;
    try {
      ctx = new AudioContext();
      await ctx.audioWorklet.addModule(tapUrl);
      if (!on || g !== gen) throw new Error('closed');
      const src = ctx.createMediaStreamSource(r.stream);
      const node = new AudioWorkletNode(ctx, 'pcm-tap', { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [1] });
      // pulled through a silent gain so the graph renders; nothing is heard
      const sink = ctx.createGain();
      sink.gain.value = 0;
      src.connect(node).connect(sink).connect(ctx.destination);
      if (ctx.state !== 'running') void ctx.resume().catch(() => {});
      const track = r.stream.getAudioTracks()[0];
      const l: Live = { stream: r.stream, track, ctx, node, sr: ctx.sampleRate, anchors: [], ring: [], midiRing: [], offRaw: () => {}, offPage: () => {} };
      node.port.onmessage = (e) => onBlock(l, e.data as { frame?: number; pcm?: Float32Array; gap?: [number, number] });
      l.offRaw = midi.onRaw((data, at) => onMidi(l, data, at));
      const onHide = () => {
        if (document.visibilityState === 'hidden') pageHidden();
      };
      document.addEventListener('visibilitychange', onHide);
      window.addEventListener('pagehide', pageHidden);
      track?.addEventListener('ended', () => {
        if (live === l) close('aborted');
      });
      l.offPage = () => {
        document.removeEventListener('visibilitychange', onHide);
        window.removeEventListener('pagehide', pageHidden);
      };
      live = l;
      lastError = null;
      void loadLastSession();
      if (!armed.size && !runs.size) scheduleClose(UNMOUNT_GRACE_MS);
      else if (!runs.size) scheduleClose(IDLE_CLOSE_MS);
      notify();
    } catch (e) {
      if (on && g === gen) {
        lastError = lastError ?? (e instanceof Error ? e.message : 'open failed');
        openBlocked = true;
      }
      stopStream(r.stream);
      void ctx?.close().catch(() => {});
    }
  })().finally(() => {
    opening = null;
  });
  return opening;
}

/** Close the stream; running takes end now (`ended`), the takes in their last second are saved as they are. */
function close(ended: CaptureEnded = 'aborted') {
  gen++;
  const l = live;
  live = null;
  for (const r of [...runs]) r.finish(ended);
  if (closeTimer) clearTimeout(closeTimer);
  closeTimer = null;
  if (l) {
    l.offRaw();
    l.offPage();
    try {
      l.node.port.postMessage('stop');
      l.node.disconnect();
    } catch {
      /* closed already */
    }
    stopStream(l.stream);
    void l.ctx.close().catch(() => {});
  }
  setLogs(false);
  notify();
}

/** The page went to the background: stop, save what was written ('hidden'); nothing reopens until the next take. */
function pageHidden() {
  close('hidden');
}

function onMidi(l: Live, data: Uint8Array | number[], at: number) {
  const now = performance.now();
  const st = data[0] ?? 0;
  // system real-time (clock, active sensing…) is not a key: kept out of the delay measure and the record
  if (st >= 0xf8) return;
  if (midiDelays.length >= 200) midiDelays.shift();
  midiDelays.push(now - at);
  const cmd = st & 0xf0;
  // note on / off, CC 64 / 66 / 67 / 4, pitch bend
  if (!(cmd === 0x90 || cmd === 0x80 || cmd === 0xe0 || (cmd === 0xb0 && (data[1] === 64 || data[1] === 66 || data[1] === 67 || data[1] === 4)))) return;
  const ev: CaptureMidiEvent = { perf: at, raw: [st, data[1] ?? 0, data[2] ?? 0] };
  if ((cmd === 0x90 || cmd === 0x80) && !midi.opts.drums) ev.note = Math.max(0, Math.min(127, (data[1] ?? 0) + 12 * midi.opts.octave));
  if (runs.size) for (const r of runs) r.midi(ev);
  const ring = l.midiRing;
  ring.push(ev);
  while (ring.length && ring[0].perf < now - RING_MS) ring.shift();
  if (ring.length > 512) ring.shift();
}

function onBlock(l: Live, m: { frame?: number; pcm?: Float32Array; gap?: [number, number] }) {
  if (live !== l) return;
  if (m.gap) {
    for (const r of runs) r.gap(m.gap[0], m.gap[1]);
    return;
  }
  if (m.frame === undefined || !m.pcm) return;
  const t0 = performance.now();
  const ts = l.ctx.getOutputTimestamp?.();
  if (ts && ts.contextTime !== undefined && ts.performanceTime !== undefined && ts.performanceTime > 0) {
    l.anchors.push([m.frame, ts.contextTime, ts.performanceTime]);
    if (l.anchors.length > 32) l.anchors.shift();
  }
  const pcm = toInt16(m.pcm);
  l.ring.push({ frame: m.frame, pcm, at: t0 });
  while (l.ring.length && l.ring[0].at < t0 - RING_MS) l.ring.shift();
  for (const r of [...runs]) r.block(m.frame, pcm, t0, l.anchors[l.anchors.length - 1]);
  const cost = performance.now() - t0;
  blockCost = blockN++ ? blockCost * 0.95 + cost * 0.05 : cost;
  // measured over a while (the first blocks pay for the JIT); acted on between takes, never cutting one
  if (blockN > 50 && blockCost > BUDGET_BLOCK_MS && runs.size === 0) {
    paused = 'budget';
    lastError = `budget: ${blockCost.toFixed(2)} ms a block`;
    close();
  }
}

// ───────────────────────────── takes ─────────────────────────────

const runs = new Set<Run>();
let lastSession: CaptureSession | null = null;
let lastLoaded = false;
async function loadLastSession() {
  if (lastLoaded) return;
  lastLoaded = true;
  try {
    const ss = await captureStore().sessions();
    const latest = ss.sort((a, b) => b.lastAt - a.lastAt)[0];
    if (latest && (!lastSession || latest.lastAt > lastSession.lastAt)) lastSession = latest;
  } catch {
    /* none */
  }
}
const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

let rmsTimer: ReturnType<typeof setInterval> | null = null;
function setLogs(want: boolean) {
  if (want && !rmsTimer) {
    env.outputLog?.((kind, from, to) => runs.forEach((r) => r.blank(kind, from, to)));
    env.speechLog?.((from, to) => runs.forEach((r) => r.blank('toni', from, to)));
    const buf = new Float32Array(1024);
    rmsTimer = setInterval(() => {
      const an = env.outAnalyser?.();
      let v = 0;
      if (an) {
        an.getFloatTimeDomainData(buf);
        let s = 0;
        for (let i = 0; i < buf.length; i++) s += buf[i] * buf[i];
        v = Math.round(255 * Math.min(1, Math.sqrt(Math.sqrt(s / buf.length))));
      }
      runs.forEach((r) => r.rms(v));
    }, 50);
  } else if (!want && rmsTimer) {
    clearInterval(rmsTimer);
    rmsTimer = null;
    env.outputLog?.(null);
    env.speechLog?.(null);
  }
}

export interface CaptureHandle {
  /** Beat 0 of the take (performance.now() ms). */
  zero(perf: number): void;
  /** The take's result, when there is one. */
  outcome(o: CaptureScore['outcome']): void;
  /** The take ended: recording goes on for POST_MS ('done'), else stops now. */
  end(ended: CaptureEnded): void;
}

/**
 * A MIDI take starts. Null (and nothing at all happens) when the switch is off, the device cannot capture, or the
 * stream is not open / opening. The second before it comes from the ring.
 */
export function beginCaptureTake(score: Omit<CaptureScore, 'latencyMs'> & { latencyMs?: number }): CaptureHandle | null {
  if (!canCapture()) return null;
  if (!live && !opening) void ensureOpen();
  if (closeTimer) clearTimeout(closeTimer);
  closeTimer = null;
  void live?.ctx.resume().catch(() => {});
  const r = new Run({ ...context, ...score, latencyMs: score.latencyMs ?? 0 });
  runs.add(r);
  setLogs(true);
  notify();
  return { zero: (p) => r.zero(p), outcome: (o) => r.outcome(o), end: (e) => r.end(e) };
}

class Run {
  id = uid();
  startedPerf = performance.now();
  startedAt = new Date().toISOString();
  session: CaptureSession | null = null;
  private sr = 0;
  private frame0: number | null = null;
  private next = 0;
  private buf: Int16Array | null = null;
  private fill = 0;
  private seq = 0;
  private frames = 0;
  private gaps: [number, number][] = [];
  private anchors: Anchor[] = [];
  private events: CaptureMidiEvent[] = [];
  private blanks: CaptureTake['blanks'] = [];
  private rmsV: number[] = [];
  private rmsStart = performance.now();
  private endPerf: number | null = null;
  private endCalled = false;
  private ended: CaptureEnded = 'done';
  private writes: Promise<unknown> = Promise.resolve();
  private failed = false;
  private discarded = false;
  private closed = false;
  private ready: Promise<void>;
  private gen = dataGen;
  private lastMidi = performance.now();
  /** The stream's facts, read when the take meets its stream (a close later must not lose them). */
  private dev: { micId: string; micLabel: string; baseLatency: number; outputLatency: number; trackLatency?: number } | null = null;
  constructor(public score: CaptureScore) {
    const l = live;
    if (l) this.attach(l);
    this.ready = this.prepare();
  }
  private meet(l: Live) {
    if (this.dev) return;
    let trackLatency: number | undefined;
    try {
      const lat = (l.track?.getSettings?.() as { latency?: number } | undefined)?.latency;
      if (typeof lat === 'number') trackLatency = lat;
    } catch {
      /* not reported */
    }
    this.dev = {
      micId: l.track?.getSettings?.().deviceId || 'default',
      micLabel: l.track?.label ?? '',
      baseLatency: l.ctx.baseLatency ?? 0,
      outputLatency: (l.ctx as AudioContext & { outputLatency?: number }).outputLatency ?? 0,
      ...(trackLatency !== undefined ? { trackLatency } : {}),
    };
  }
  /** Writes belong to the database they started in (delete all bumps the generation). */
  private get stale() {
    return this.gen !== dataGen;
  }
  /** The ring's last second and MIDI. */
  private attach(l: Live) {
    this.meet(l);
    const since = this.startedPerf - PRE_MS;
    for (const e of l.midiRing) if (e.perf >= since) this.events.push(e);
    const blockMs = (4096 / l.sr) * 1000;
    for (const b of l.ring) if (b.at >= since + blockMs * 0.5) this.block(b.frame, b.pcm, b.at, undefined);
    this.anchors.push(...l.anchors.slice(-4));
  }
  /** Session and room: decided now, the cap and the free space checked off the take's path. */
  private async prepare() {
    try {
      await loadLastSession();
      const l = live ?? (await opening?.then(() => live)) ?? null;
      if (!l || this.closed) return;
      const dev = { micId: l.track?.getSettings?.().deviceId || 'default', micLabel: l.track?.label ?? '', midiDevice: midi.opts.only ?? midi.devices[0] ?? '', sampleRate: l.sr };
      const prev = lastSession ? { ...lastSession.device, lastAt: lastSession.lastAt } : null;
      if (lastSession && sessionOf(prev, Date.now(), dev) === 'same') this.session = lastSession;
      else {
        this.session = { id: `s${uid()}`, startedAt: this.startedAt, lastAt: Date.now(), device: dev, takes: [], bytes: 0 };
        lastSession = this.session;
        await captureStore().putSession(this.session);
      }
      await makeRoom(captureStore(), this.session.id, l.sr);
      const est = await navigator.storage?.estimate?.().catch(() => null);
      if (est && typeof est.quota === 'number' && typeof est.usage === 'number' && est.quota - est.usage < CAPTURE_MIN_FREE) {
        paused = 'space';
        this.discard();
        close();
      }
    } catch {
      /* the take still records; its session is made at the end */
    }
  }
  zero(p: number) {
    this.score.zeroPerf = p;
  }
  outcome(o: CaptureScore['outcome']) {
    this.score.outcome = o;
  }
  midi(e: CaptureMidiEvent) {
    this.lastMidi = performance.now();
    if (this.events.length < 200_000) this.events.push(e);
  }
  blank(kind: BlankKind, from: number, to: number) {
    if (this.blanks.length < 50_000) this.blanks.push({ kind, from, to });
  }
  rms(v: number) {
    if (this.rmsV.length < 20 * 3600) this.rmsV.push(v);
  }
  gap(from: number, lost: number) {
    if (this.frame0 !== null) this.gaps.push([from - this.frame0, lost]);
  }
  block(frame: number, pcm: Int16Array, at: number, anchor: Anchor | undefined) {
    if (this.closed) return;
    if (live) this.meet(live);
    if (!this.sr) this.sr = live?.sr ?? 48000;
    // wait mode and free time have no end of their own: a long silence on the keys, or the longest take, ends it
    if (!this.endCalled && (at - this.lastMidi > NO_MIDI_END_MS || at - this.startedPerf > MAX_TAKE_MS)) return this.finish('aborted');
    if (anchor && this.anchors[this.anchors.length - 1] !== anchor) this.anchors.push(anchor);
    if (this.frame0 === null) {
      this.frame0 = frame;
      this.next = frame;
    }
    let data = pcm;
    if (frame > this.next) {
      // the render thread skipped: silence keeps sample index = frame − frame 0 (the gap itself is reported apart)
      const lost = frame - this.next;
      if (lost > MAX_GAP_FILL_S * this.sr) return this.finish('aborted');
      if (!this.gaps.some((g) => g[0] === this.next - this.frame0!)) this.gaps.push([this.next - this.frame0, lost]);
      this.append(new Int16Array(lost));
    } else if (frame < this.next) {
      const skip = this.next - frame;
      if (skip >= pcm.length) return;
      data = pcm.subarray(skip);
    }
    this.append(data);
    if (this.endPerf !== null && at >= this.endPerf + POST_MS) this.finish(this.ended);
  }
  private append(d: Int16Array) {
    const size = Math.round(CHUNK_SEC * this.sr);
    let o = 0;
    while (o < d.length) {
      this.buf ??= new Int16Array(size);
      const n = Math.min(size - this.fill, d.length - o);
      this.buf.set(d.subarray(o, o + n), this.fill);
      this.fill += n;
      o += n;
      this.next += n;
      this.frames += n;
      if (this.fill === size) this.flush();
    }
  }
  private flush() {
    if (!this.buf || !this.fill) return;
    const data = this.fill === this.buf.length ? this.buf.buffer : this.buf.slice(0, this.fill).buffer;
    const seq = this.seq++;
    this.buf = null;
    this.fill = 0;
    const id = this.id;
    this.writes = this.writes.then(async () => {
      if (this.failed || this.discarded || this.stale) return;
      const r = await captureStore().putPcm(id, seq, data as ArrayBuffer);
      if (!r.ok) {
        this.failed = true;
        if (r.reason === 'quota') paused = 'space';
        this.finish('aborted');
        return;
      }
      // a long take: the cap again, from the sessions' byte counts (old sessions go; the open one alone over it ends)
      if (seq % CAP_CHECK_CHUNKS === CAP_CHECK_CHUNKS - 1 && !this.closed && !this.stale) {
        const sid = this.session?.id ?? null;
        await makeRoom(captureStore(), sid, this.sr, CAPTURE_CAP - this.frames * 2).catch(() => []);
        const ss = await captureStore().sessions().catch(() => [] as CaptureSession[]);
        const used = ss.reduce((a, x) => a + (x.bytes || 0), 0) + this.frames * 2;
        if (used > CAPTURE_CAP && !this.closed) this.finish('aborted');
      }
    });
  }
  end(ended: CaptureEnded) {
    if (this.endCalled || this.closed) return;
    this.endCalled = true;
    this.endPerf = performance.now();
    this.ended = ended;
    if (ended !== 'done') this.finish(ended);
    // no audio arriving (a stream that never opened): do not wait for blocks
    else
      setTimeout(() => {
        if (!this.closed) this.finish(this.ended);
      }, POST_MS + 600);
  }
  /** Switched off mid-take: the take and what it wrote are deleted. */
  discard() {
    this.discarded = true;
    this.finish('aborted');
  }
  finish(ended: CaptureEnded) {
    if (this.closed) return;
    this.closed = true;
    this.endPerf ??= performance.now();
    // the screen's own end (a take that finished, cut short in its last second, is still 'done'); a failed write wins
    if (!this.endCalled) this.ended = ended;
    if (this.failed || this.discarded) this.ended = 'aborted';
    this.flush();
    runs.delete(this);
    if (!runs.size) {
      setLogs(false);
      if (live) scheduleClose(armed.size ? IDLE_CLOSE_MS : UNMOUNT_GRACE_MS);
    }
    notify();
    void this.save();
  }
  private async save() {
    await this.ready.catch(() => {});
    await this.writes.catch(() => {});
    const st = captureStore();
    if (this.stale) return;
    if (this.discarded || !this.frames || this.frame0 === null) {
      await st.deleteTake(this.id).catch(() => {});
      return;
    }
    const sr = this.sr;
    const map = mapFrames(this.anchors, sr);
    const sd = this.dev ?? { micId: 'default', micLabel: '', baseLatency: 0, outputLatency: 0 };
    // the session was decided at the start; if that never finished (the stream opened late), one is made now
    let session = this.session ?? lastSession;
    if (!session) {
      session = { id: `s${uid()}`, startedAt: this.startedAt, lastAt: Date.now(), device: { micId: sd.micId, micLabel: sd.micLabel, midiDevice: midi.opts.only ?? midi.devices[0] ?? '', sampleRate: sr }, takes: [], bytes: 0 };
      lastSession = session;
    }
    const dev = env.device?.() ?? { headphones: false, audioOutput: null, midiSound: true };
    const take: CaptureTake = {
      id: this.id,
      sessionId: session.id,
      startedAt: this.startedAt,
      durationMs: Math.round((this.endPerf ?? performance.now()) - this.startedPerf),
      audio: {
        sr,
        frames: this.frames,
        chunks: this.seq,
        frame0: this.frame0,
        frame0Perf: Math.round(map.perfOf(this.frame0) * 1000) / 1000,
        anchors: this.anchors,
        baseLatency: sd.baseLatency,
        outputLatency: sd.outputLatency,
        ...(sd.trackLatency !== undefined ? { trackLatency: sd.trackLatency } : {}),
        gaps: this.gaps,
      },
      midi: { device: session.device.midiDevice, octave: midi.opts.octave, pedalInvert: midi.opts.pedalInvert, events: this.events },
      score: this.score,
      device: { micId: sd.micId, micLabel: sd.micLabel, sampleRate: sr, headphones: dev.headphones, audioOutput: dev.audioOutput, midiSound: dev.midiSound, ua: typeof navigator !== 'undefined' ? navigator.userAgent : '' },
      blanks: this.blanks,
      ...(this.rmsV.length ? { appOutRms: Uint8Array.from(this.rmsV), appOutRmsStart: this.rmsStart } : {}),
      ended: this.ended,
    };
    if (this.stale) return;
    const r = await st.putTake(take);
    if (!r.ok) {
      if (r.reason === 'quota') paused = 'space';
      return;
    }
    if (this.stale) return;
    session.takes = [...session.takes.filter((t) => t !== take.id), take.id];
    session.bytes += take.audio.frames * 2;
    session.lastAt = Date.now();
    await st.putSession(session);
    lastTakeInfo = { id: take.id, frames: take.audio.frames, gaps: take.audio.gaps.length, durationMs: take.durationMs, ended: take.ended };
    notify();
    whenIdle(() => void alignTake(take.id));
  }
}

// ───────────────────────────── alignment (idle) ─────────────────────────────

const idle = () =>
  new Promise<number>((res) => {
    const ric = (globalThis as { requestIdleCallback?: (cb: (d: { timeRemaining(): number }) => void, o?: { timeout: number }) => number }).requestIdleCallback;
    if (ric) ric((d) => res(d.timeRemaining()), { timeout: 5000 });
    else setTimeout(() => res(8), 30);
  });
function whenIdle(fn: () => void) {
  void idle().then(fn);
}

/** The take's lag (audio − MIDI), worked through in idle slices; then the session's. Exposed for tests. */
export async function alignTake(id: string, st: CaptureStore = captureStore()): Promise<CaptureTake['align'] | null> {
  const g = dataGen;
  const t = await st.take(id);
  if (!t) return null;
  const sr = t.audio.sr;
  const env0 = new FluxEnvelope();
  let left = Math.min(t.audio.frames, ALIGN_MAX_S * sr);
  for (let seq = 0; seq < t.audio.chunks && left > 0; seq++) {
    const b = await st.pcm(id, seq);
    if (!b) break;
    const all = new Int16Array(b, 0, Math.min(b.byteLength >> 1, left));
    left -= all.length;
    for (let o = 0; o < all.length; o += 32768) {
      await idle();
      env0.push(all.subarray(o, Math.min(all.length, o + 32768)), 1 / 32768);
    }
  }
  const map = mapFrames(t.audio.anchors, sr);
  const read = fluxReader(env0.values, (i) => map.perfOf(t.audio.frame0 + i));
  const ons = t.midi.events.filter((e) => (e.raw[0] & 0xf0) === 0x90 && e.raw[2] > 0).map((e) => ({ perf: e.perf, vel: e.raw[2] }));
  // the anchors come from the OUTPUT timestamp, so the input reads late by the capture context's output latency (and
  // the input's own): the search window is centred on the prior plus that (a Bluetooth output is 150–250 ms)
  const prior = (env.priorMs?.() ?? ALIGN_PRIOR_MS) + (t.audio.outputLatency || 0) * 1000;
  const a = alignLag(read, ons, prior);
  const align = { lagMs: a.lagMs, peakRatio: a.peakRatio, nOn: a.nOn, aligned: a.aligned };
  if (g !== dataGen) return null;
  await st.putTake({ ...t, align });
  const ss = await st.sessions();
  const s = ss.find((x) => x.id === t.sessionId);
  if (s && g === dataGen) {
    // only this session's takes (never the whole store)
    const takes: CaptureTake[] = [];
    for (const tid of s.takes) {
      const x = tid === id ? { ...t, align } : await st.take(tid);
      if (x) takes.push(x);
    }
    if (g !== dataGen) return null;
    await st.putSession({ ...s, align: sessionAlignOf(takes) });
    if (lastSession?.id === s.id) lastSession.align = sessionAlignOf(takes);
  }
  if (lastTakeInfo?.id === id) lastTakeInfo = { ...lastTakeInfo, lagMs: a.lagMs, aligned: a.aligned };
  notify();
  return align;
}

/** Delete everything (Settings): a running capture stops first, then the database goes. */
export async function deleteAllCapture(): Promise<void> {
  dataGen++;
  for (const r of [...runs]) r.discard();
  close();
  lastSession = null;
  lastLoaded = false;
  paused = paused === 'space' ? null : paused;
  await captureStore().deleteAll();
  notify();
}

/** Free space came back (after delete / export): the space pause lifts. */
export function clearSpacePause() {
  if (paused === 'space') paused = null;
  notify();
}
