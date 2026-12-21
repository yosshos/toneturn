// The narrator behind the PromptPlayer interface.
// English is spoken in one voice, Kokoro af_heart; Hebrew is never spoken — its text types itself out.
// 0.66 (owner: no narration on an Android phone): each English line plays, in this order,
//   1. its pre-recorded file (rendered offline, public/voice/en) — every phone just plays a file;
//   2. on-device Kokoro, only where it's fast (WebGPU) — lines built per question;
//   3. reading: the text stays on screen for a reading pause (with the pop per word).

import { Cancelled, type PromptPlayer } from '../game/adapters';
import { shown, speakable } from './speakable';
import { automated, readingMs, talkOn } from './talk';
import { wantsKokoro } from './kokoro/decide';
import { activeLocale, translate } from '../i18n/translate';
import type { SpeechProgress } from './speechProgress';

/** How long the first English line waits for the list of recordings (a phone on a slow network; 0.66–0.68: 1.5 s,
 *  after which the line was read instead of played). */
export const MANIFEST_WAIT_MS = 4000;
/** Fix list 2026-12-02 item 9: a line asked while the on-device voice is loading waits this long for it (it used to be
 *  read silently: the first lines of a session — its brief — had no voice, the later ones did). */
export const VOICE_WAIT_MS = 2500;

/** What the player needs from the narrator engine (KokoroNarrator; a fake in tests). */
export interface Narrator {
  readonly isReady: boolean;
  readonly state: { state: 'off' | 'downloading' | 'ready' | 'unavailable' };
  speed: number;
  ensure(): Promise<boolean>;
  speak(text: string, signal: AbortSignal, shownText?: string, progress?: SpeechProgress): Promise<void>;
  prefetch(texts: string[]): void;
  stop(): void;
  /** Worth loading on this device (WebGPU): elsewhere it's too slow, and pre-recorded lines cover the lessons. */
  worthLoading(): Promise<boolean>;
  /** SPEC-KEY-SESSION-2 §6: recent lines generated too slowly — a line not made yet is read (the voice stays on). */
  readonly slow?: boolean;
}

/** Pre-recorded lines (VoiceFiles; a fake in tests). */
export interface Recordings {
  readonly loaded: boolean;
  load(): Promise<boolean>;
  has(raw: string): boolean;
  prefetch(raws: string[]): void;
  speak(raw: string, rate: number, signal: AbortSignal, shownText?: string, progress?: SpeechProgress): Promise<boolean>;
  stop(): void;
}

/** Reading mode: no voice, just a pause long enough to read the line (abortable). */
function readPause(text: string, signal: AbortSignal, progress?: SpeechProgress): Promise<void> {
  progress?.start(); // reading mode "speaks" at once: the line's text is on screen for its reading pause
  const ms = readingMs(shown(text));
  if (!ms) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(t);
      reject(new Cancelled());
    };
    signal.addEventListener('abort', onAbort, { once: true });
  });
}

/** SPEC-PRACTICE-CAPTURE §3: a listener told when a spoken line starts and ends (null = off, the default). */
let speechLog: ((from: number, to: number) => void) | null = null;
export function setSpeechLog(fn: ((from: number, to: number) => void) | null) {
  speechLog = fn;
}

/**
 * Owner-blocking bug 2026-12-17 (diagnostics): when each take ended and when Toni's line started and ended, in
 * performance.now() ms — "take-end" (the host marks it), "speech-start", "speech-end" (said, read or cut off), "speech-cut"
 * (the host cut a line that never ended). The last 60 entries.
 */
export interface SpeechTraceEntry {
  kind: 'take-end' | 'speech-start' | 'speech-end' | 'speech-cut' | 'go-held';
  at: number;
  /** The line (first 40 characters), for the speech entries. */
  text?: string;
}
const trace: SpeechTraceEntry[] = [];
export function traceSpeech(kind: SpeechTraceEntry['kind'], text?: string): void {
  trace.push({ kind, at: typeof performance !== 'undefined' ? performance.now() : Date.now(), ...(text ? { text: text.slice(0, 40) } : {}) });
  if (trace.length > 60) trace.shift();
}
export const speechTrace = (): readonly SpeechTraceEntry[] => trace.slice();
export const clearSpeechTrace = () => void (trace.length = 0);

export class BrowserPromptPlayer implements PromptPlayer {
  /** After one manifest wait ran out (a slow or offline network), the rest of the session never waits for it again: a
   *  line is read at once, and the list keeps loading in the background (owner-blocking bug 2026-12-17). */
  private manifestGaveUp = false;
  private async waitList(rec: Recordings): Promise<void> {
    if (rec.loaded) return;
    if (this.manifestGaveUp) return void rec.load().catch(() => false);
    const ok = await Promise.race([rec.load().catch(() => false), new Promise<boolean>((r) => setTimeout(() => r(false), MANIFEST_WAIT_MS))]);
    if (!ok && !rec.loaded) this.manifestGaveUp = true;
  }

  /** Narration speed (Settings: slow / normal / fast). */
  rate = 1.0;
  /** On-device Kokoro; set by the app (services.ts). */
  narrator: Narrator | null = null;
  /** Pre-recorded lines; set by the app (services.ts). */
  recordings: Recordings | null = null;
  /** Speak even in reading mode, waiting for the voice to load (the preview in Settings). */
  force = false;
  /** A translated locale's own recordings (public/voice/<locale>/), null when the locale has no voice; set by the app. */
  localeRecordings: ((locale: string) => Recordings | null) | null = null;

  /** A translated locale (docs/SPEC-I18N.md) runs on English underneath: its lines play from its own recordings of the
   *  translated text, never in English; with no voice for the locale they are read. */
  private localeRec(): Recordings | null | undefined {
    const loc = activeLocale();
    return loc ? (this.localeRecordings?.(loc) ?? null) : undefined;
  }
  /** The line as the locale's recordings know it: its translation (null when the catalog has none, or when part of it
   *  is shown but never spoken: the translation can't keep those marks). */
  private localeLine(raw: string): string | null {
    if (/[⟦⟧]/.test(raw)) return null;
    const t = translate(raw);
    return t !== raw ? t : null;
  }

  private wanted(lang: 'he' | 'en'): boolean {
    return this.localeRec() !== null && wantsKokoro(lang, talkOn() || this.force, automated());
  }

  /**
   * Is a voice wanted for this language (talking mode, a language with a voice), loaded yet or not? `speak` waits a
   * moment for a voice still loading and reads the line when none comes — so a brief that must be heard before a
   * count-in asks this, not `speaking` (which is false until the voice's list has loaded: the brief was skipped).
   */
  wantsVoice(lang: 'he' | 'en'): boolean {
    return this.wanted(lang);
  }

  /** Would English lines be spoken now (some voice is available)? */
  speaking(lang: 'he' | 'en'): boolean {
    const lr = this.localeRec();
    if (lr) return this.wanted(lang) && lr.loaded;
    return this.wanted(lang) && (!!this.recordings?.loaded || !!this.narrator?.isReady);
  }

  /**
   * Will this line be spoken (true) or read (false)? `variant` is the line as recorded when the shown text is
   * personalised (recordings leave the player's name out).
   */
  speaksLine(raw: string, lang: 'he' | 'en', variant?: string): boolean {
    if (!this.wanted(lang)) return false;
    const lr = this.localeRec();
    if (lr) return [raw, variant].some((v) => v && this.localeLine(v) !== null && lr.has(this.localeLine(v)!));
    return !!this.recordings?.has(raw) || (!!variant && !!this.recordings?.has(variant)) || (!!this.narrator?.isReady && !this.narrator.slow);
  }

  /** Wait (briefly, once) for the list of recordings so the first line can be judged spoken or read. */
  async prepare(lang: 'he' | 'en'): Promise<void> {
    const rec = this.localeRec() ?? this.recordings;
    if (!rec || rec.loaded || !this.wanted(lang)) return;
    await this.waitList(rec);
  }

  /**
   * Fix list 2026-12-02 item 9: get the voice ready before the first line is needed (a practice run's intro, a workout
   * block opening): the recordings' list, and the on-device voice where it is worth loading. Nothing in reading mode.
   */
  warm(lang: 'he' | 'en'): void {
    if (!this.wanted(lang)) return;
    const rec = this.localeRec() ?? this.recordings;
    if (rec && !rec.loaded) void rec.load();
    if (this.localeRec() !== undefined) return;
    const n = this.narrator;
    if (!n || n.isReady || n.state.state === 'unavailable') return;
    if (n.state.state === 'downloading') return void n.ensure();
    void n.worthLoading().then((ok) => (ok ? n.ensure() : false)).catch(() => false);
  }

  unlock() {
    // The recordings' manifest is small: fetch it as soon as English narration may be wanted.
    const rec = this.localeRec() ?? this.recordings;
    if (rec && this.wanted('en') && !rec.loaded) void rec.load();
  }

  resolvedLang(lang: 'he' | 'en'): 'he' | 'en' | null {
    return lang;
  }

  cancel() {
    this.recordings?.stop();
    this.narrator?.stop();
  }

  /** Get the next lines ready while this one plays (mini-lesson steps, the lesson intro). */
  prefetch(raws: string[], lang: 'he' | 'en') {
    if (!this.wanted(lang)) return;
    const lr = this.localeRec();
    if (lr) {
      lr.prefetch(raws.map((r) => this.localeLine(r)).filter((x): x is string => x !== null));
      return;
    }
    this.recordings?.prefetch(raws);
    const missing = raws.filter((r) => !this.recordings?.has(r));
    if (!missing.length || !this.narrator?.isReady) return;
    this.narrator.speed = this.rate;
    this.narrator.prefetch(missing.map((r) => speakable(r, lang)));
  }

  private decisions = new Map<string, boolean>();
  /** Was this shown line (as on screen) last sent to a voice (true) or read (false)? Captions pop only when read. */
  decided(shownText: string): boolean | undefined {
    return this.decisions.get(shownText);
  }

  /**
   * Owner 2026-12-06 (Q47): after a take, and in a brief, Toni says ONE line — in English, never silent — not "feedback,
   * pause, more feedback, pause, instructions". `parts` (the line's fixed phrases, each with its own recording) are played
   * back to back inside this one utterance, the next one fetched while the one before plays; the line as a whole is the
   * one entry the speech log sees. Without parts the line is spoken whole.
   */
  speakOne(parts: readonly string[], signal: AbortSignal): Promise<void> {
    const xs = parts.map((x) => x.trim()).filter(Boolean);
    if (!xs.length) return Promise.resolve();
    return this.speak(xs.join(' '), 'en', signal, undefined, xs.length > 1 ? xs : undefined);
  }

  /** `quick` (the line after a take): a line that is not recorded is read at once when the voice is not ready — it never
   *  waits for the voice to load (the voice loads in the background for the next one). */
  async speak(raw: string, lang: 'he' | 'en', signal: AbortSignal, variant?: string, parts?: readonly string[], o: { quick?: boolean; progress?: SpeechProgress } = {}): Promise<void> {
    // SPEC-PRACTICE-CAPTURE §3: Toni's line as a blanking window (start and end, performance.now() ms)
    const log = speechLog;
    const quick = !!o.quick;
    const pr = o.progress;
    const run = () => (parts?.length ? this.speakParts(raw, parts, lang, signal, quick, pr) : this.speakLine(raw, lang, signal, variant, quick, pr));
    traceSpeech('speech-start', raw);
    const from = performance.now();
    try {
      return await run();
    } finally {
      traceSpeech('speech-end', raw);
      if (log && this.wanted(lang)) log(from, performance.now());
    }
  }

  /** One line made of parts: a voice that can say the whole line (on-device) says it whole; else each part in turn, from
   *  its recording (prefetched), with no reading pause in between; reading mode reads the whole line once. */
  private async speakParts(raw: string, parts: readonly string[], lang: 'he' | 'en', signal: AbortSignal, quick = false, progress?: SpeechProgress): Promise<void> {
    if (signal.aborted) throw new Cancelled();
    if (!this.wanted(lang)) return readPause(raw, signal, progress);
    const rec = this.recordings;
    if (rec && !rec.loaded) await this.waitList(rec);
    const allRec = !this.localeRec() && !!rec && parts.every((p) => rec.has(p));
    if (!allRec && this.narrator?.isReady && !this.narrator.slow) return this.speakLine(raw, lang, signal, undefined, quick, progress);
    this.prefetch([...parts], lang);
    for (const p of parts) {
      if (signal.aborted) throw new Cancelled();
      await this.speakLine(p, lang, signal, undefined, quick, progress);
      progress?.tick(); // a part ended and the next begins: still talking
    }
  }

  private async speakLine(raw: string, lang: 'he' | 'en', signal: AbortSignal, variant?: string, quick = false, progress?: SpeechProgress): Promise<void> {
    if (signal.aborted) throw new Cancelled();
    if (!raw.trim()) return progress?.start();
    if (this.recordings?.loaded !== false) this.decisions.set(shown(raw), this.speaksLine(raw, lang, variant));
    if (this.decisions.size > 30) this.decisions.delete(this.decisions.keys().next().value!);
    if (!this.wanted(lang)) return readPause(raw, signal, progress);
    // a translated locale: its own recording of the translated line, or reading (never the English voices)
    const lr = this.localeRec();
    if (lr) {
      if (!lr.loaded) await this.waitList(lr);
      for (const v of variant && variant !== raw ? [raw, variant] : [raw]) {
        const line = this.localeLine(v);
        if (line && lr.has(line) && (await lr.speak(line, this.rate, signal, shown(raw), progress))) return;
      }
      return readPause(raw, signal, progress);
    }
    // 1. a recording (the manifest is tiny; on the very first line wait for it briefly)
    const rec = this.recordings;
    if (rec) {
      if (!rec.loaded) await this.waitList(rec);
      for (const v of variant && variant !== raw ? [raw, variant] : [raw]) if (rec.has(v) && (await rec.speak(v, this.rate, signal, shown(raw), progress))) return;
    }
    // 2. on-device Kokoro, only where it's fast
    const n = this.narrator;
    const text = speakable(raw, lang);
    if (!n || !text.trim()) return readPause(raw, signal, progress);
    n.speed = this.rate;
    if (!n.isReady) {
      if (n.state.state === 'unavailable' || (n.state.state === 'off' && !(await n.worthLoading()))) return readPause(raw, signal, progress);
      const loading = n.ensure();
      // after a take: the voice is not ready, so this line is read now (it keeps loading for the next one)
      if (quick && !this.force) {
        void loading.catch(() => false);
        return readPause(raw, signal, progress);
      }
      // item 9: a voice already loading (warm) is waited for a moment, so a session's first lines are spoken too
      const ok = this.force ? await loading : await Promise.race([loading, new Promise<boolean>((r) => setTimeout(() => r(false), VOICE_WAIT_MS))]);
      if (signal.aborted) throw new Cancelled();
      if (!ok) return readPause(raw, signal, progress);
    }
    try {
      await n.speak(text, signal, shown(raw), progress);
    } catch (e) {
      if (e instanceof Cancelled || signal.aborted) throw new Cancelled();
      return readPause(raw, signal, progress); // the voice gave up (too slow / failed): read this line
    }
  }
}

