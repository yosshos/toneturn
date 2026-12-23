// The strip's countdown (owner 2026-12-23): how long until the next take really starts by itself. It decides nothing: the waiting is
// the engines' own (piece/between.ts: the line, its reading time, the gap); this only reads the same rules ahead of time. While Toni
// still speaks the end of the line is an estimate, so the number shown never goes up and never reaches 0 before the take begins. Pure.

import { afterLineGapMs, LINE_BREATH_MS, readLeftMs, type LineOnScreen } from './piece/between';

export class StartClock {
  /** When the line was over (said, read or cut), and when the take was set to start then. */
  private due: number | null = null;
  private least = Infinity;
  private most = 0;
  constructor(private readonly o: { takeEndedAt: number; gapMs: number; read?: LineOnScreen | null; /** The line's own length (0: nothing is said). */ lineMs: number; hadLine?: boolean; /** The screen turns to the next take a breath before its count-in. */ turn?: boolean; /** The gap begins once the line was read (the drill coach), not with its reading time (piece/between.ts). */ chained?: boolean }) {}
  private from(at: number): number {
    const o = this.o;
    if (o.chained) {
      const read = at + readLeftMs(o.read, at);
      return read + afterLineGapMs({ gapMs: o.gapMs, takeEndedAt: o.takeEndedAt, now: read, hadLine: o.hadLine ?? true });
    }
    return at + Math.max(readLeftMs(o.read, at), afterLineGapMs({ gapMs: o.gapMs, takeEndedAt: o.takeEndedAt, now: at, hadLine: o.hadLine ?? true })) + (o.turn ? LINE_BREATH_MS : 0);
  }
  /** The line is over now: from here the time is exact. */
  lineOver(now: number): void {
    this.due ??= this.from(now);
  }
  /** What is left and of how much (ms), for the ring and its number. */
  left(now: number): { left: number; total: number } {
    const due = Math.max(this.due ?? this.from(Math.max(now, this.o.takeEndedAt + this.o.lineMs)), this.o.read && this.o.read.shownAt !== null ? this.o.read.shownAt + this.o.read.ms : 0);
    this.least = Math.max(0, Math.min(this.least, due - now));
    this.most = Math.max(this.most, this.least);
    return { left: this.least, total: Math.max(1, this.most) };
  }
}
