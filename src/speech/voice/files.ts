// Plays pre-rendered narrator lines (0.66). The manifest loads once (small, runtime-cached by the service worker);
// each line's MP3 is fetched only when it's spoken or about to be (prefetch), never precached.

import { Cancelled } from '../../game/adapters';
import { lookup, voiceUrl, type VoiceManifest } from './manifest';
import { KOKORO_VOICE } from '../kokoro/decide';
import type { SpeechLang } from '../speakable';
import type { SpeechProgress } from '../speechProgress';

export interface FilesDeps {
  /** Fetch public/voice/en/manifest.json (null when missing / offline). */
  loadManifest: () => Promise<VoiceManifest | null>;
  /** Play a file at a speed (pitch kept); resolves when it ends; rejects on failure. Abort stops it. */
  play: (url: string, rate: number, signal: AbortSignal, progress?: SpeechProgress) => Promise<void>;
  /** Warm the cache for a file. */
  warm: (url: string) => void;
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

  prefetch(raws: string[]) {
    for (const r of raws) {
      const hit = this.hit(r);
      if (hit) this.deps.warm(this.url(hit.id));
    }
  }

  stop() {
    this.deps.stop();
  }

  /** Play the recording of a line. False when there is none (the caller falls back); throws Cancelled on abort. */
  async speak(raw: string, rate: number, signal: AbortSignal, shownText = raw, progress?: SpeechProgress): Promise<boolean> {
    if (signal.aborted) throw new Cancelled();
    const hit = this.hit(raw);
    if (!hit) return false;
    this.lineListeners.forEach((l) => l({ text: shownText, ms: hit.ms / rate }));
    try {
      await this.deps.play(this.url(hit.id), rate, signal, progress);
    } catch (e) {
      if (signal.aborted || e instanceof Cancelled) throw new Cancelled();
      return false;
    }
    if (signal.aborted) throw new Cancelled();
    return true;
  }
}

/** Which outputs to try for a recording, in order (pure; tested). The app's Web Audio context is the path the piano
 *  already sounds through, so where it runs a Normal-speed line plays there first; Slow / Fast prefer the <audio>
 *  element (it keeps the voice's pitch) and fall back to Web Audio. Without a running context <audio> goes first. */
export function playOrder(rate: number, ctxRunning: boolean): ('webaudio' | 'element')[] {
  if (!ctxRunning) return ['element', 'webaudio'];
  return Math.abs(rate - 1) < 0.01 ? ['webaudio', 'element'] : ['element', 'webaudio'];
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

/** The last reason a recording could not play (Diagnostics). */
export let lastVoiceFailure: string | null = null;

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
  // The bytes of the next lines (prefetch) and of lines just played, so a line starts at once (a few, ~30 KB each).
  const bytes = new Map<string, Promise<ArrayBuffer>>();
  const getBytes = (url: string): Promise<ArrayBuffer> => {
    let p = bytes.get(url);
    if (!p) {
      const ac = new AbortController();
      const t = setTimeout(() => ac.abort(), FETCH_MS);
      p = fetch(url, { signal: ac.signal })
        .then((r) => {
          if (!r.ok) throw new Error(`voice file ${r.status}`); // a manifest entry without a file (0.68): next output / read
          return r.arrayBuffer();
        })
        .finally(() => clearTimeout(t));
      p.catch(() => bytes.delete(url));
      bytes.set(url, p);
      while (bytes.size > 8) bytes.delete(bytes.keys().next().value!);
    }
    return p;
  };
  let src: AudioBufferSourceNode | null = null;
  const viaWebAudio = async (url: string, rate: number, signal: AbortSignal, progress?: SpeechProgress) => {
    const g = webAudio();
    if (!g) throw new Error('no audio context');
    if (g.ctx.state !== 'running') {
      await Promise.race([g.ctx.resume().catch(() => {}), new Promise((r) => setTimeout(r, 300))]);
      if ((g.ctx.state as string) !== 'running') throw new Error('audio locked'); // never wait on a line that can't sound
    }
    const buf = await withDeadline(g.ctx.decodeAudioData((await getBytes(url)).slice(0)), DECODE_MS, 'decode');
    if (signal.aborted) throw new Cancelled();
    const node = g.ctx.createBufferSource();
    node.buffer = buf;
    node.playbackRate.value = rate; // (pitch moves a little at Slow / Fast on this path only)
    node.connect(g.out);
    src = node;
    await new Promise<void>((res) => {
      // a context that stalls (a Bluetooth sink) never fires onended: the line is over by its own length + a grace
      const deadline = setTimeout(() => {
        try {
          node.stop();
        } catch {
          /* ended */
        }
        end();
      }, (1000 * (Number.isFinite(buf.duration) && buf.duration > 0 ? buf.duration : 12)) / Math.max(0.1, rate) + END_GRACE_MS);
      const end = () => {
        clearTimeout(deadline);
        if (src === node) src = null;
        res();
      };
      node.onended = end;
      signal.addEventListener(
        'abort',
        () => {
          try {
            node.stop();
          } catch {
            /* ended */
          }
          end();
        },
        { once: true },
      );
      node.start();
      progress?.length((1000 * buf.duration) / Math.max(0.1, rate)); // the audio began; its own length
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
      try {
        src?.stop();
      } catch {
        /* ended */
      }
      src = null;
    },
    warm: (url) => void getBytes(url).catch(() => {}),
    play: async (url, rate, signal, progress) => {
      let last: unknown = null;
      for (const way of playOrder(rate, webAudio()?.ctx.state === 'running')) {
        if (signal.aborted) throw new Cancelled();
        try {
          return await (way === 'webaudio' ? viaWebAudio(url, rate, signal, progress) : viaElement(url, rate, signal, progress));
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
