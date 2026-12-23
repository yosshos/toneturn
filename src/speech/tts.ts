// The narrator behind the PromptPlayer interface.
// English is spoken in one voice, Kokoro af_heart; Hebrew is never spoken — its text types itself out.
//
// One rule for every module (owner 2026-12-23: "he starts with a big delay, and he does not always speak"):
//   - a line after a take (speakTake: the piece coach, the drills, the key session, the games) is said from recordings only,
//     in short fixed words and the tempo (spokenTake.ts), so it starts at once on every device;
//   - scripted narration plays its recording; a line that has none is made on the device where that is fast (WebGPU);
//   - whatever the source, the sound starts within START_WITHIN_MS of the line, or the line is shown and not said;
//   - every line leaves a record: heard, or why not (voiceLog.ts, shown in Diagnostics).

import { Cancelled, type PromptPlayer } from '../game/adapters';
import { shown, speakable } from './speakable';
import { automated, readingMs, talkOn } from './talk';
import { saidWhole, spokenTake, type TakeVerdict } from './spokenTake';
import { logVoice, START_WITHIN_MS, type Unheard, type VoiceSource } from './voiceLog';
import { wantsKokoro } from './kokoro/decide';
import { activeLocale, translate } from '../i18n/translate';
import { lastVoiceFailure } from './voice/files';
import { SpeechProgress } from './speechProgress';

/** How long prepare() waits for the list of recordings before a screen shows its first line (a phone on a slow network). A
 *  line already on the screen never waits this long (START_WITHIN_MS). */
export const MANIFEST_WAIT_MS = 4000;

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
  prefetch(raws: readonly string[], rate?: number): void;
  speak(raws: string | readonly string[], rate: number, signal: AbortSignal, shownText?: string, progress?: SpeechProgress): Promise<boolean>;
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
  /** After one manifest wait ran out (a slow or offline network), the rest of the session never waits for it again: the
   *  list keeps loading in the background (owner-blocking bug 2026-12-17). */
  private manifestGaveUp = false;
  private async waitList(rec: Recordings, ms = MANIFEST_WAIT_MS): Promise<void> {
    if (rec.loaded) return;
    if (this.manifestGaveUp) return void rec.load().catch(() => false);
    const ok = await Promise.race([rec.load().catch(() => false), new Promise<boolean>((r) => setTimeout(() => r(false), ms))]);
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

  /** Is there a recording that says exactly this (a translated locale: of its translation)? */
  private recorded = (raw: string): boolean => {
    const lr = this.localeRec();
    if (lr === undefined) return !!this.recordings?.has(raw);
    const t = lr && this.localeLine(raw);
    return !!lr && t !== null && lr.has(t);
  };

  /** Will a line after a take be said (its fixed words, from recordings)? */
  speaksTake(pieces: readonly string[], lang: 'he' | 'en', o: TakeVerdict = {}): boolean {
    return this.wanted(lang) && spokenTake(pieces, this.recorded, o).length > 0;
  }
  /** What the voice will really say of a take's line (its short form), empty when the line is only read. */
  saidOfTake(pieces: readonly string[], lang: 'he' | 'en', o: TakeVerdict = {}): string[] {
    return this.wanted(lang) ? spokenTake(pieces, this.recorded, o) : [];
  }
  /** Does the voice say everything this piece of a take line tells, so the screen need not carry it too? */
  saysWhole(piece: string): boolean {
    return saidWhole(piece, this.recorded);
  }

  /** Wait (briefly, once) for the list of recordings so the first line can be judged spoken or read. */
  async prepare(lang: 'he' | 'en'): Promise<void> {
    const rec = this.localeRec() ?? this.recordings;
    if (!rec || rec.loaded || !this.wanted(lang)) return;
    await this.waitList(rec);
  }

  /**
   * Fix list 2026-12-02 item 9: get the recordings ready before the first line is needed (the app opening, a practice run's
   * intro, a workout block). The on-device voice is not loaded for practice: its lines come from recordings, and the model
   * took the graphics processor from the score. Nothing in reading mode.
   */
  warm(lang: 'he' | 'en'): void {
    if (!this.wanted(lang)) return;
    const rec = this.localeRec() ?? this.recordings;
    if (rec && !rec.loaded) void rec.load();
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

  /** Get the phrases of the lines after a take ready to start at once (spokenTake.ts takeVocabulary): recordings only. */
  async readyTake(phrases: readonly string[], lang: 'he' | 'en'): Promise<void> {
    await this.prepare(lang);
    if (!this.wanted(lang)) return;
    this.prefetch(phrases.filter(this.recorded), lang);
  }

  /** Get the next lines ready while this one plays (mini-lesson steps, the lesson intro). */
  prefetch(raws: string[], lang: 'he' | 'en') {
    if (!this.wanted(lang)) return;
    const lr = this.localeRec();
    if (lr) {
      lr.prefetch(raws.map((r) => this.localeLine(r)).filter((x): x is string => x !== null), this.rate);
      return;
    }
    this.recordings?.prefetch(raws, this.rate);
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
   * Say a line. `take`: the line after a take — `parts` are its pieces — said from recordings in its fixed words; without
   * it the line is scripted narration (`variant`: the line as recorded when the shown text is personalised). The sound
   * starts within START_WITHIN_MS or the line is only shown, for its reading pause.
   */
  async speak(raw: string, lang: 'he' | 'en', signal: AbortSignal, variant?: string, parts?: readonly string[], o: { take?: TakeVerdict; progress?: SpeechProgress } = {}): Promise<void> {
    // SPEC-PRACTICE-CAPTURE §3: Toni's line as a blanking window (start and end, performance.now() ms)
    const log = speechLog;
    const pr = o.progress ?? new SpeechProgress();
    traceSpeech('speech-start', raw);
    const at = Date.now();
    const from = performance.now();
    const rec: Line = { source: 'read' };
    const force = this.force;
    try {
      if (signal.aborted) throw new Cancelled();
      if (!raw.trim()) return pr.start();
      if (!this.wanted(lang)) {
        rec.why = lang === 'he' ? 'language' : this.localeRec() === null ? 'no-locale-voice' : 'voice-off';
        return await readPause(raw, signal, pr);
      }
      const said = await this.sound(raw, lang, signal, pr, from, rec, { variant, parts, take: o.take, force });
      if (!said) await readPause(raw, signal, pr);
    } catch (e) {
      if (e instanceof Cancelled || signal.aborted) rec.cut = true;
      throw e;
    } finally {
      const end = performance.now();
      traceSpeech('speech-end', raw);
      if (raw.trim())
        logVoice({
          at,
          line: shown(raw).slice(0, 120),
          ...(rec.said && rec.said !== raw ? { said: rec.said } : {}),
          source: rec.source,
          ...(rec.start !== undefined ? { start: Math.round(rec.start - from) } : {}),
          end: Math.round(end - from),
          ...(rec.why ? { why: rec.why } : {}),
          ...(rec.cut ? { cut: true } : {}),
        });
      if (log && this.wanted(lang)) log(from, end);
    }
  }

  /** The sound of a line, from the first source that has it; false: nothing was heard (`rec.why`), the line is read. */
  private async sound(raw: string, lang: 'he' | 'en', signal: AbortSignal, pr: SpeechProgress, from: number, rec: Line, o: { variant?: string; parts?: readonly string[]; take?: TakeVerdict; force: boolean }): Promise<boolean> {
    const left = () => (o.force ? 60_000 : START_WITHIN_MS - (performance.now() - from));
    const lr = this.localeRec();
    const list = lr ?? this.recordings;
    if (list && !list.loaded) await this.waitList(list, Math.max(0, left()));
    if (signal.aborted) throw new Cancelled();
    const whole = [raw, o.variant].find((v): v is string => !!v && this.recorded(v));
    const clips = o.take ? spokenTake(o.parts?.length ? o.parts : [raw], this.recorded, o.take) : whole !== undefined ? [whole] : [];
    if (list?.loaded !== false) this.decide(shown(raw), clips.length > 0 || (!o.take && this.speaksLine(raw, lang, o.variant)));
    if (clips.length && list) {
      const files = lr ? clips.map((c) => this.localeLine(c)!) : clips;
      rec.said = clips.join(' ');
      if (await this.start((s) => list.speak(files, this.rate, s, shown(raw), pr), signal, pr, left(), rec, 'recorded')) return true;
      delete rec.said;
    } else rec.why = list && !list.loaded ? 'list-not-loaded' : 'no-recording';
    // the on-device voice: scripted English narration with no recording, only where it is fast
    const n = this.narrator;
    const text = speakable(raw, lang);
    if (o.take || lr !== undefined || !n || !text.trim()) return false;
    n.speed = this.rate;
    if (!n.isReady) {
      if (n.state.state === 'unavailable' || (n.state.state === 'off' && !(await n.worthLoading()))) return false;
      const loading = n.ensure().catch(() => false);
      const ok = await Promise.race([loading, new Promise<boolean>((r) => setTimeout(() => r(false), Math.max(0, left())))]);
      if (signal.aborted) throw new Cancelled();
      if (!ok) return false;
    }
    return this.start((s) => n.speak(text, s, shown(raw), pr).then(() => true), signal, pr, left(), rec, 'made');
  }

  /** Run one source; when its sound has not begun in `ms` it is given up (it can never start late over what follows). */
  private async start(play: (signal: AbortSignal) => Promise<boolean>, signal: AbortSignal, pr: SpeechProgress, ms: number, rec: Line, source: VoiceSource): Promise<boolean> {
    const ac = new AbortController();
    const stop = () => ac.abort();
    signal.addEventListener('abort', stop, { once: true });
    const off = pr.onStart(() => {
      rec.start = performance.now();
      rec.source = source;
      delete rec.why;
    });
    let timer: ReturnType<typeof setTimeout> | undefined;
    const late = new Promise<'late'>((r) => (timer = setTimeout(() => pr.startedAt === null && r('late'), Math.max(0, ms))));
    try {
      const r = await Promise.race([play(ac.signal).catch((e) => (signal.aborted || (e instanceof Cancelled && !ac.signal.aborted) ? Promise.reject(new Cancelled()) : false)), late]);
      if (signal.aborted) throw new Cancelled();
      if (r === 'late') {
        ac.abort();
        rec.why = 'late';
        return false;
      }
      if (!r) rec.why = lastVoiceFailure?.includes('audio locked') ? 'audio-closed' : 'failed';
      return r;
    } finally {
      clearTimeout(timer);
      signal.removeEventListener('abort', stop);
      off();
    }
  }

  private decide(line: string, said: boolean) {
    this.decisions.set(line, said);
    if (this.decisions.size > 30) this.decisions.delete(this.decisions.keys().next().value!);
  }
}

/** What became of a line while it is being said (voiceLog.ts keeps it). */
interface Line {
  source: VoiceSource;
  said?: string;
  start?: number;
  why?: Unheard;
  cut?: boolean;
}
