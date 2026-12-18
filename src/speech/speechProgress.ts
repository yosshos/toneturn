// What a speech engine reports about one spoken line, so a cap can tell "never started" from "still talking" (owner
// 2026-12-17: a fixed cap counted from the request cut Toni mid-sentence when the voice started late - Bluetooth, a recording
// or the voice loading - or a Hebrew line ran longer than its estimate). Pure: the engine calls start / length / tick; the
// capped helper (engine/piece/between.ts speechWithCap) reads the state. A speaker that reports nothing is judged from the request.

/** The longest an on-device voice may take to make one clip (the engine abandons it then and the line is read instead). */
export const CLIP_GENERATION_MAX_MS = 8000;

export class SpeechProgress {
  /** When the first audio began (ms, `now()`), null = not yet. */
  startedAt: number | null = null;
  /** The last sign of life (a start, a boundary, the clip's own length reported). */
  lastAt = 0;
  /** The playing clip's own length in ms (a recording's, the made voice's), 0 = not reported. */
  knownMs = 0;
  /** When the engine began MAKING the line's audio (an on-device voice generates a whole clip before it can play any of it), null = not making. */
  workingSince: number | null = null;
  constructor(private readonly now: () => number = () => Date.now()) {}
  /** The line's audio began (reading mode: the reading pause began). */
  start(): void {
    const n = this.now();
    if (this.startedAt === null) this.startedAt = n;
    this.lastAt = n;
  }
  /** The engine began making this line's audio: no sound yet, but not stuck either — the cap waits for the clip's own bound
   *  (CLIP_GENERATION_MAX_MS) instead of calling it "never started" after 3 s (owner 2026-12-18: Toni silent after a take). */
  working(): void {
    const n = this.now();
    if (this.workingSince === null) this.workingSince = n;
    this.lastAt = n;
  }
  /** The engine knows how long what it plays is: the cap waits for that much speech. */
  length(ms: number): void {
    if (Number.isFinite(ms) && ms > 0) this.knownMs = Math.max(this.knownMs, ms);
    this.start();
  }
  /** Still talking (a word boundary, a part that ended and the next began). */
  tick(): void {
    this.lastAt = this.now();
  }
}
