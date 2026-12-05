// Zoom-out D #5 (2026-12-01): the comeback — back after a gap, one short, easy block, never the full-length plan — and
// the weekly card that never headlines a drop or "0 minutes" (memory rule: no discouraging zeros after real practice).
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { COMEBACK_GAP_DAYS, COMEBACK_LINE, COMEBACK_MINUTES, comebackBlocks, comebackOf, lastPracticeBefore } from '../src/engine/comeback';
import { weeklySummary } from '../src/engine/progressSeries';
import type { Block } from '../src/engine/workout2';
import type { Snapshot } from '../src/engine/snapshot';

describe('the comeback plan', () => {
  it('the last practice day before today; none for a new player', () => {
    expect(lastPracticeBefore(['2026-11-20', '2026-11-25', '2026-12-01'], '2026-12-01')).toBe('2026-11-25');
    expect(lastPracticeBefore([], '2026-12-01')).toBeNull();
  });
  it(`a gap of ${COMEBACK_GAP_DAYS}+ days makes a comeback at ${COMEBACK_MINUTES} minutes; a shorter gap or a new player does not`, () => {
    expect(COMEBACK_GAP_DAYS).toBe(7); // DA §10 lapsed row: ≥ 7 days
    expect(comebackOf('2026-11-24', '2026-12-01', 30)).toEqual({ away: 7, minutes: COMEBACK_MINUTES });
    expect(comebackOf('2026-11-28', '2026-12-01', 30)).toBeNull();
    // an ordinary 4- to 6-day gap (a 1x / 3x weekly pace) keeps the full plan
    expect(comebackOf('2026-11-27', '2026-12-01', 30)).toBeNull();
    expect(comebackOf('2026-11-25', '2026-12-01', 30)).toBeNull();
    expect(comebackOf(null, '2026-12-01', 30)).toBeNull();
    // never longer than the player's own length
    expect(comebackOf('2026-11-01', '2026-12-01', 5)?.minutes).toBe(5);
  });
  it('one block, the easiest there is (a review / warm-up first), the teacher block stays, never the full plan', () => {
    const full: Block[] = [
      { id: 'teacher', target: { kind: 'teacher' }, minutes: 6 },
      { id: 'da-keys', target: { kind: 'rung', rung: 'scales', group: 'major' }, minutes: 12 },
      { id: 'da-improv', target: { kind: 'improv' }, minutes: 8 },
      { id: 'da-review', target: { kind: 'warmup' }, minutes: 4 },
    ];
    const cb = comebackBlocks(full, 10);
    expect(cb.map((b) => b.id)).toEqual(['teacher', 'da-review']);
    expect(cb[1].minutes).toBe(10);
    expect(comebackBlocks([full[2], full[1]], 10)[0].id).toBe('da-keys');
  });
  it('the reason line welcomes back without counting days (en + he)', () => {
    for (const s of [COMEBACK_LINE.en, COMEBACK_LINE.he]) expect(s).not.toMatch(/\d/);
    // Today wires it: the suggestion becomes the comeback block, its reason line the welcome
    const app = readFileSync('src/ui/App.tsx', 'utf8');
    expect(app).toContain('comebackBlocks(suggestion.blocks, comeback.minutes)');
    expect(app).toContain('COMEBACK_LINE');
  });
});

describe('the weekly card: a gain or a plain fact, never a drop or a zero headline', () => {
  const snap = (day: string, minutes: Record<string, number>): Snapshot => ({ day, status: {}, tempo: {}, minutes, channels: { ear: null, reading: null }, keys: {}, vocab: { played: 0, closed: 0 }, practised: Object.values(minutes).some((m) => m > 0) }) as unknown as Snapshot;
  const today = '2026-12-01';
  const days = (from: number, to: number, m: Record<string, number>) => Object.fromEntries(Array.from({ length: to - from + 1 }, (_, i) => { const d = new Date(Date.UTC(2026, 10, 17 + from + i)).toISOString().slice(0, 10); return [d, snap(d, m)]; }));
  const name = (a: string) => a;
  it('a quieter week is not the headline', () => {
    const all = { ...days(0, 6, { technique: 20 }), ...days(8, 14, { technique: 5 }) };
    const w = weeklySummary(all, today, name, 'en');
    expect(w.change).toBeNull();
    expect(w.sentence).not.toMatch(/down|fewer|less/i);
  });
  it('a week without practice reads as a fresh start, not "0 minutes on 0 practice days"', () => {
    const all = days(0, 6, { technique: 20 });
    for (const lang of ['en', 'he'] as const) {
      const w = weeklySummary(all, today, name, lang);
      expect(w.sentence).not.toMatch(/\b0\b/);
    }
  });
  it('a gain is still the headline', () => {
    const all = { ...days(0, 6, { technique: 5 }), ...days(8, 14, { technique: 20 }) };
    const w = weeklySummary(all, today, name, 'en');
    expect(w.change?.kind).toBe('minutes');
    expect(w.sentence).toContain('up from');
  });
});
