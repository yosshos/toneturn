// Plays pre-rendered narrator lines (0.66). The manifest loads once (small, runtime-cached by the service worker);
// each line's MP3 is fetched only when it's spoken or about to be (prefetch), never precached.

import { Cancelled } from '../../game/adapters';
import { lookup, voiceUrl, type VoiceManifest } from './manifest';
import { atSpeed, voiced } from './clip';
import { KOKORO_VOICE } from '../kokoro/decide';
import type { SpeechLang } from '../speakable';
import type { SpeechProgress } from '../speechProgress';

export interface FilesDeps {
  /** Fetch public/voice/en/manifest.json (null when missing / offline). */
  loadManifest: () => Promise<VoiceManifest | null>;
  /** Play these files one right after the other, at a speed (pitch kept); resolves when the last ends; rejects on failure. Abort stops them. */
  play: (urls: readonly string[], rate: number, signal: AbortSignal, progress?: SpeechProgress) => Promise<void>;
  /** Get a file ready to play at once at that speed. */
  warm: (url: string, rate: number) => void;
  /** Stop whatever is playing. */
  stop: () => void;
  base: string;
}

export class VoiceFiles {
  private manifest: VoiceManifest | null = null;
  private loading: Promise<VoiceManifest | null> | null = null;
  private listeners = new Set<() => void>();
  private lineListeners = new Set<(l: { text: string; ms: number }) => void>();
  /** English by default; a translated locale's recordings live in public/voice/<locale>/ in that locale's voice. */
  constructor(
    private deps: FilesDeps,
    private lang: SpeechLang = 'en',
    private voice = KOKORO_VOICE,
  ) {}
  private hit(raw: string) {
    return lookup(this.manifest, raw, this.voice, this.lang);
  }
  private url(id: string) {
    return voiceUrl(this.deps.base, id, this.lang);
  }

  /** Load the manifest (once); resolves with whether it's there. */
  load(): Promise<boolean> {
    this.loading ??= this.deps
      .loadManifest()
      .catch(() => null)
      .then((m) => {
        this.manifest = m;
        if (!m) this.loading = null; // try again later (offline now)
        this.listeners.forEach((l) => l());
        return m;
      });
    return this.loading.then((m) => !!m);
  }
  get loaded(): boolean {
    return !!this.manifest;
  }
  onChange(cb: () => void): () => void {
    this.listeners.add(cb);
    return () => void this.listeners.delete(cb);
  }
  onLine(cb: (l: { text: string; ms: number }) => void): () => void {
    this.lineListeners.add(cb);
    return () => void this.lineListeners.delete(cb);
  }

  /** Is there a recording of this line? (false until the manifest has loaded) */
  has(raw: string): boolean {
    return !!this.hit(raw);
  }

  prefetch(raws: readonly string[], rate = 1) {
    for (const r of raws) {
      const hit = this.hit(r);
      if (hit) this.deps.warm(this.url(hit.id), rate);
    }
  }

  stop() {
    this.deps.stop();
  }

  /** Play the recordings of a line, joined (one line, or the phrases it is made of). False when one is missing or none can
   *  play (the caller falls back); throws Cancelled on abort. */
  async speak(raws: string | readonly string[], rate: number, signal: AbortSignal, shownText?: string, progress?: SpeechProgress): Promise<boolean> {
    if (signal.aborted) throw new Cancelled();
    const xs = typeof raws === 'string' ? [raws] : raws;
    const hits = xs.map((x) => this.hit(x));
    if (!hits.length || !hits.every((h) => h !== null)) return false;
    this.lineListeners.forEach((l) => l({ text: shownText ?? xs.join(' '), ms: hits.reduce((n, h) => n + h!.ms, 0) / rate }));
    try {
      await this.deps.play(hits.map((h) => this.url(h!.id)), rate, signal, progress);
    } catch (e) {
      if (signal.aborted || e instanceof Cancelled) throw new Cancelled();
      return false;
    }
    if (signal.aborted) throw new Cancelled();
    return true;
  }
}

/** Which outputs to try for a recording, in order (pure; tested). The app's Web Audio context is the path the piano
 *  already sounds through, so once the sound was opened a line plays there first, at every speed (voice/clip.ts keeps the
 *  pitch), a context still waking up included (viaWebAudio gives it a moment). With no context at all, <audio>. */
export function playOrder(opened: boolean): ('webaudio' | 'element')[] {
  return opened ? ['webaudio', 'element'] : ['element'];
}

/** Give up on an <audio> element that neither starts nor fails within this long (then the next output is tried). */
export const ELEMENT_START_MS = 4000;

/** Owner-blocking bug 2026-12-17: nothing in a recording's path may wait for ever (a stalled audio output left Toni's line
 *  pending, and the next take never started). A file's fetch, its decode, and its end each have a deadline; past it the
 *  output counts as failed (fetch / decode: the next output, then the read pause) or as ended (the end: the line is done). */
export const FETCH_MS = 3000;
export const DECODE_MS = 3000;
/** A line that has not ended this long after its own length is over. */
export const END_GRACE_MS = 1500;
/** The manifest fetch (small): a request that hangs fails, so the next line asks again. */
export const MANIFEST_FETCH_MS = 5000;

/** `p`, or a rejection when it has not settled in `ms`. */
export function withDeadline<T>(p: Promise<T>, ms: number, what: string): Promise<T> {
  return new Promise<T>((res, rej) => {
    const t = setTimeout(() => rej(new Error(`${what} timed out`)), ms);
    p.then(
      (v) => (clearTimeout(t), res(v)),
      (e) => (clearTimeout(t), rej(e)),
    );
  });
}

/** An output that is still opening gets this long before a line is given to the next output. */
export const WAKE_MS = 600;
/** The breath between two phrases of one line (s). */
export const JOIN_S = 0.13;
/** Recordings kept decoded, ready to start in the same tick (seconds of voice in all; about 0.1 MB a second at the recordings'
 *  own rate). A session's phrases and the numbers its tempo passes through are about 100 s. */
export const READY_S = 240;
/** Recordings made ready at the same time. */
const READY_AT_ONCE = 4;
/** The recordings' own sample rate: decoded at it (the output resamples as it plays), half the memory of the output's. */
const CLIP_RATE = 24_000;

/** The last reason a recording could not play (Diagnostics). */
export let lastVoiceFailure: string | null = null;

/** The clip without the silence around it, at the chosen speed (mono: a voice). A decoder's result with no samples to read is used as it is. */
function trimmed(ctx: BaseAudioContext, b: AudioBuffer, rate: number): AudioBuffer {
  if (typeof b.getChannelData !== 'function' || typeof ctx.createBuffer !== 'function') return b;
  const x = b.getChannelData(0);
  const [from, to] = voiced(x, b.sampleRate);
  const y = atSpeed(x.subarray(from, to), b.sampleRate, rate);
  const out = ctx.createBuffer(1, Math.max(1, y.length), b.sampleRate);
  out.getChannelData(0).set(y);
  return out;
}

/**
 * Browser playback (0.69, owner: no narration at all on an Android phone, while the piano sounds): a line plays
 * through the app's Web Audio context (fetched, decoded, into the master — the same path as the piano, so if the
 * piano is heard the narrator is heard) or through one shared <audio> element (playbackRate with preservesPitch).
 * An output that fails — refused (autoplay / WebView gesture rules), never starts, a missing file — hands over to
 * the next; when both fail the caller reads the line. 0.66–0.68 played the <audio> element only (Web Audio only
 * after a NotAllowedError), and an element that some Android browsers left silent or stuck took the voice away.
 */
export function browserFilesDeps(base: string, webAudio: () => { ctx: AudioContext; out: AudioNode } | null, volume: () => number, folder = 'en'): FilesDeps {
  let el: HTMLAudioElement | null = null;
  const audio = () => {
    if (!el) {
      el = new Audio();
      el.preload = 'auto';
      (el as HTMLAudioElement & { preservesPitch?: boolean }).preservesPitch = true;
    }
    return el;
  };
  const getBytes = async (url: string): Promise<ArrayBuffer> => {
    const ac = new AbortController();
    const t = setTimeout(() => ac.abort(), FETCH_MS);
    try {
      const r = await fetch(url, { signal: ac.signal });
      if (!r.ok) throw new Error(`voice file ${r.status}`); // a manifest entry without a file (0.68): next output / read
      return await r.arrayBuffer();
    } finally {
      clearTimeout(t);
    }
  };
  // The next lines (prefetch) and the lines just played, decoded, without the silence around them: such a line starts in the
  // tick it is asked for, whatever the page does next. The least used leave first.
  type Ready = { buf: AudioBuffer | null; p: Promise<AudioBuffer> };
  const ready = new Map<string, Ready>();
  // (a decoder of its own: the lines of a session are made ready before its first tap opens the sound)
  let own: BaseAudioContext | null = null;
  const decoder = (): BaseAudioContext => (own ??= typeof OfflineAudioContext !== 'undefined' ? new OfflineAudioContext(1, 1, CLIP_RATE) : webAudio()!.ctx);
  const clipOf = (url: string, rate: number): Ready => {
    const key = `${rate}|${url}`;
    const have = ready.get(key);
    if (have) {
      ready.delete(key);
      ready.set(key, have);
      return have;
    }
    const r: Ready = {
      buf: null,
      p: getBytes(url)
        .then((b) => withDeadline(Promise.resolve(decoder().decodeAudioData(b)), DECODE_MS, 'decode'))
        .then((b) => (r.buf = trimmed(decoder(), b, rate))),
    };
    ready.set(key, r);
    r.p.then(
      () => {
        let s = 0;
        for (const x of ready.values()) s += x.buf?.duration || 0;
        for (const [k, x] of ready) {
          if (s <= READY_S || k === key) break;
          s -= x.buf?.duration || 0;
          ready.delete(k);
        }
      },
      () => ready.delete(key),
    );
    return r;
  };
  const queue = new Map<string, [string, number]>();
  let loading = 0;
  const next = () => {
    const first = queue.entries().next();
    if (first.done) return;
    const [key, [url, rate]] = first.value;
    queue.delete(key);
    loading++;
    void clipOf(url, rate)
      .p.catch(() => {})
      .then(() => {
        loading--;
        next();
      });
  };
  let playing: { stop(): void } | null = null;
  const viaWebAudio = async (urls: readonly string[], rate: number, signal: AbortSignal, progress?: SpeechProgress) => {
    const g = webAudio();
    if (!g) throw new Error('no audio context');
    const clips = urls.map((u) => clipOf(u, rate));
    if (g.ctx.state !== 'running') {
      clips.forEach((c) => c.p.catch(() => {}));
      await Promise.race([g.ctx.resume().catch(() => {}), new Promise((r) => setTimeout(r, WAKE_MS))]);
      if ((g.ctx.state as string) !== 'running') throw new Error('audio locked'); // never wait on a line that can't sound
    }
    if (!clips.every((c) => c.buf)) await Promise.all(clips.map((c) => c.p));
    if (signal.aborted) throw new Cancelled();
    playing?.stop(); // one voice: never two lines at once
    // every phrase is placed on the output's own clock now: a busy page can neither delay one nor open a hole between two
    const secs = (b: AudioBuffer) => (Number.isFinite(b.duration) && b.duration > 0 ? b.duration : 12);
    let t = (g.ctx.currentTime || 0) + 0.005;
    const t0 = t;
    const nodes = clips.map((c) => {
      const node = g.ctx.createBufferSource();
      node.buffer = c.buf!;
      node.connect(g.out);
      node.start(t);
      t += secs(c.buf!) + JOIN_S;
      return node;
    });
    const ms = 1000 * (t - JOIN_S - t0);
    progress?.length(ms); // the audio began; its own length
    await new Promise<void>((res) => {
      const stopAll = () =>
        nodes.forEach((n) => {
          try {
            n.stop();
          } catch {
            /* ended */
          }
        });
      const me = { stop: () => (stopAll(), end()) };
      const end = () => {
        clearTimeout(deadline);
        if (playing === me) playing = null;
        res();
      };
      // a context that stalls (a Bluetooth sink) never fires onended: the line is over by its own length + a grace
      const deadline = setTimeout(me.stop, ms + END_GRACE_MS);
      playing = me;
      nodes[nodes.length - 1].onended = end;
      signal.addEventListener('abort', me.stop, { once: true });
    });
  };
  const viaElement = async (url: string, rate: number, signal: AbortSignal, progress?: SpeechProgress) => {
    const a = audio();
    a.src = url;
    a.playbackRate = rate;
    a.volume = Math.max(0, Math.min(1, volume()));
    let timer = 0;
    try {
      await Promise.race([a.play(), new Promise((_, rej) => (timer = window.setTimeout(() => rej(new Error('audio never started')), ELEMENT_START_MS)))]);
    } catch (e) {
      a.pause();
      throw e;
    } finally {
      clearTimeout(timer);
    }
    progress?.length(Number.isFinite(a.duration) && a.duration > 0 ? (1000 * a.duration) / Math.max(0.1, rate) : 0); // the audio began
    progress?.start();
    await new Promise<void>((res, rej) => {
      // an element that never fires `ended` (a stalled sink): over by its own length + a grace
      const len = Number.isFinite(a.duration) && a.duration > 0 ? a.duration : 12;
      const deadline = setTimeout(() => {
        a.pause();
        done();
      }, (1000 * len) / Math.max(0.1, rate) + END_GRACE_MS);
      const done = () => {
        clearTimeout(deadline);
        a.removeEventListener('ended', done);
        a.removeEventListener('error', fail);
        res();
      };
      const fail = () => {
        clearTimeout(deadline);
        a.removeEventListener('ended', done);
        a.removeEventListener('error', fail);
        rej(new Error('audio error'));
      };
      a.addEventListener('ended', done);
      a.addEventListener('error', fail);
      signal.addEventListener(
        'abort',
        () => {
          a.pause();
          done();
        },
        { once: true },
      );
    });
  };
  return {
    base,
    loadManifest: async () => {
      const ac = new AbortController();
      const t = setTimeout(() => ac.abort(), MANIFEST_FETCH_MS);
      try {
        const r = await fetch(`${base}voice/${folder}/manifest.json`, { signal: ac.signal });
        return r.ok ? ((await r.json()) as VoiceManifest) : null;
      } finally {
        clearTimeout(t);
      }
    },
    stop: () => {
      el?.pause();
      playing?.stop();
    },
    // a few at a time, in the order asked: all at once, the last ones waited in the browser's queue past their fetch deadline and
    // were given up (measured 2026-12-23: a session's first lines late). A line that is due loads at once, past the queue.
    warm: (url, rate) => {
      if (ready.has(`${rate}|${url}`)) return void clipOf(url, rate);
      queue.set(`${rate}|${url}`, [url, rate]);
      while (loading < READY_AT_ONCE && queue.size) next();
    },
    play: async (urls, rate, signal, progress) => {
      let last: unknown = null;
      for (const way of playOrder(!!webAudio())) {
        if (signal.aborted) throw new Cancelled();
        try {
          if (way === 'webaudio') return await viaWebAudio(urls, rate, signal, progress);
          for (const u of urls) {
            if (signal.aborted) throw new Cancelled();
            await viaElement(u, rate, signal, progress);
          }
          return;
        } catch (e) {
          if (signal.aborted || e instanceof Cancelled) throw new Cancelled();
          last = e;
          lastVoiceFailure = `${way}: ${(e as Error)?.name ?? ''} ${(e as Error)?.message ?? String(e)}`.trim();
        }
      }
      throw last ?? new Error('no audio');
    },
  };
}
