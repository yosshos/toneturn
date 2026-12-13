// SPEC-SESSION-FRAME §3 (chunk 1): the module-neutral model — readiness (§2.1), the four unit states (§4.1), the clean
// fill height, the session ticks (§4.3), the headline's order and fallbacks (§6, never a zero: A4), the effort line, the
// footer and D1's new-session rule (sessions, not days: A9).
import { describe, expect, it } from 'vitest';
import { deltaOf, effortLine, fillShare, footLine, frameHeadline, isNewSession, readiness, sessionTicks, unitState, type FrameToday, type FrameUnit } from '../src/engine/sessionFrame/model';

const u = (best: number, target = 100, state: FrameUnit['state'] = 'clean'): FrameUnit => ({ id: String(Math.random()), best, target, state });
const today = (o: Partial<FrameToday> = {}): FrameToday => ({ newUnits: 0, tempo: null, reached: 0, chal: null, effort: { minutes: 12, takes: 9, clean: 4, closest: null }, fallback: null, slower: null, ...o });
const ZERO = /(^|[^\d.])0 ?%|\+0\b|\b0 clean|\b0 min|\b0 נקיים|\b0 דק/;

describe('readiness (§2.1)', () => {
  it('is the mean share of each unit toward its own target, capped at 99 % until done', () => {
    expect(readiness([u(50), u(100), u(0, 100, 'none'), u(200)], false)).toBeCloseTo((0.5 + 1 + 0 + 1) / 4, 6);
    expect(readiness([u(100), u(100)], false)).toBe(0.99);
    expect(readiness([u(100), u(100)], true)).toBe(1);
    expect(readiness([], false)).toBe(0);
  });
  it('mixed targets (drills: each item its own level target)', () => {
    expect(readiness([u(46, 92), u(80, 80)], false)).toBeCloseTo(0.75, 6);
  });
});

describe('unit states (§4.1)', () => {
  it('target through the one record model (reachedAt), clean, learning when opened, else not yet', () => {
    expect(unitState(112, 112, true)).toBe('target');
    expect(unitState(107, 112, true)).toBe('target'); // ≥ 95 %: reachedAt
    expect(unitState(60, 112, true)).toBe('clean');
    expect(unitState(0, 112, true)).toBe('learning');
    expect(unitState(0, 112, false)).toBe('none');
  });
  it('a clean cell is 15 % + 70 % × share high: never full below the target', () => {
    expect(fillShare(0)).toBe(15);
    expect(fillShare(1)).toBe(85);
    expect(fillShare(0.5)).toBe(50);
  });
});

describe('session ticks (§4.3)', () => {
  it('every number up to 8, then every ⌈n/6⌉-th and the last; dates under the first and the last only', () => {
    expect(sessionTicks(5).map((t) => t.i)).toEqual([0, 1, 2, 3, 4]);
    expect(sessionTicks(5).filter((t) => t.date).map((t) => t.i)).toEqual([0, 4]);
    expect(sessionTicks(8)).toHaveLength(8);
    expect(sessionTicks(20).map((t) => t.i)).toEqual([0, 4, 8, 12, 16, 19]);
    expect(sessionTicks(1)).toEqual([{ i: 0, date: true }]);
  });
});

describe('the headline (§6)', () => {
  it('new units, the tempo, then the challenge — at most three, in this order', () => {
    const t = today({ newUnits: 4, tempo: { label: null, from: 72, to: 88 }, chal: { bpm: 88 }, reached: 2 });
    expect(frameHeadline(t, 'en')).toEqual(['+4 bars', '♩72 → ♩88', 'challenge passed']);
    expect(frameHeadline(t, 'he')).toEqual(['+4 תיבות', '♩72 ← ♩88', 'האתגר עבר']);
  });
  it('units at target take the third slot when no challenge passed; drills say items', () => {
    const t = today({ tempo: { label: { en: 'Arpeggio', he: 'ארפג׳יו' }, from: 84, to: 92 }, reached: 3 });
    expect(frameHeadline(t, 'en', { noun: 'items' })).toEqual(['Arpeggio ♩84 → ♩92', '+3 at target']);
    expect(frameHeadline(t, 'he', { noun: 'items' })).toEqual(['ארפג׳יו ♩84 ← ♩92', '+3 תרגילים ביעד']);
  });
  it('a stall says what the session did change, then "slower today" — never +0', () => {
    const t = today({ fallback: { en: 'Bars 21–24 clean, untimed · bar 14: 1 wrong note (was 5)', he: 'תיבות 21–24 נקיות, בלי טמפו · תיבה 14: צליל שגוי אחד (היו 5)' }, slower: { label: { en: 'bars 9–12', he: 'תיבות 9–12' }, bpm: 64, best: 80 } });
    expect(frameHeadline(t, 'en')).toEqual(['Bars 21–24 clean, untimed', 'bar 14: 1 wrong note (was 5)', 'bars 9–12 slower today']);
    // slower is never named beside a gain
    expect(frameHeadline({ ...t, newUnits: 2 }, 'en')).toEqual(['+2 bars']);
  });
  it('A4: no zero and never empty, whatever moved', () => {
    const cases: FrameToday[] = [today(), today({ effort: { minutes: 0, takes: 1, clean: 0, closest: 0.93 } }), today({ newUnits: 1 }), today({ reached: 1 }), today({ done: true })];
    for (const c of cases)
      for (const lang of ['en', 'he'] as const) {
        const h = frameHeadline(c, lang, { target: 112 });
        expect(h.length).toBeGreaterThan(0);
        expect(h.join(' · ')).not.toMatch(ZERO);
        expect(effortLine(c, lang)).not.toMatch(ZERO);
      }
  });
  it('the first session and the learned piece', () => {
    expect(frameHeadline(today({ newUnits: 4, first: { bpm: 52 } }), 'en')).toEqual(['First 4 bars clean', 'at ♩52']);
    expect(frameHeadline(today({ newUnits: 4, first: { bpm: 52 } }), 'he')).toEqual(['4 תיבות ראשונות נקיות', 'ב־♩52']);
    expect(frameHeadline(today({ done: true }), 'en', { target: 112 })).toEqual(['Piece learned', 'all of it clean at ♩112']);
  });
});

describe('small lines', () => {
  it('effort: minutes · takes · clean, the closest take instead of 0 clean, a streak replaces the clean count', () => {
    expect(effortLine(today({ effort: { minutes: 26, takes: 19, clean: 12, closest: null } }), 'en')).toBe('26 min · 19 takes · 12 clean');
    expect(effortLine(today({ effort: { minutes: 26, takes: 19, clean: 12, closest: null } }), 'he')).toBe('26 דק׳ · 19 טייקים · 12 נקיים');
    expect(effortLine(today({ effort: { minutes: 3, takes: 4, clean: 0, closest: 0.93 } }), 'en')).toBe('3 min · 4 takes · closest 93%');
    expect(effortLine(today({ effort: { minutes: 3, takes: 4, clean: 0, closest: null } }), 'en')).toBe('3 min · 4 takes');
    expect(effortLine(today(), 'en', 'Day 5 in a row on Minuet in G')).toBe('12 min · 9 takes · Day 5 in a row on Minuet in G');
  });
  it('footer: one session in words, minutes only when known', () => {
    expect(footLine(1, 18, 'en')).toBe('1 session · 18 min');
    expect(footLine(1, 18, 'he')).toBe('סשן אחד · 18 דק׳');
    expect(footLine(5, 106, 'he')).toBe('5 סשנים · 106 דק׳');
    expect(footLine(3, 0, 'en')).toBe('3 sessions');
  });
  it('the delta shows a rise only (held otherwise)', () => {
    const s = (r: number[]) => r.map((ready, i) => ({ i: i + 1, at: '', ready, minutes: 1 }));
    expect(deltaOf({ mode: 'exit', sessions: s([0.31, 0.43]) })).toBe(12);
    expect(deltaOf({ mode: 'exit', sessions: s([0.43, 0.43]) })).toBeNull();
    expect(deltaOf({ mode: 'entry', sessions: s([0.31, 0.43]) })).toBeNull();
  });
});

describe('D1 / A9: sessions, not days', () => {
  it('a new session after ≥ 2 h without a take; none yet is new', () => {
    const t = Date.parse('2026-12-11T20:00:00Z');
    expect(isNewSession(null, t)).toBe(true);
    expect(isNewSession('2026-12-11T18:00:00Z', t)).toBe(true);
    expect(isNewSession('2026-12-11T18:30:00Z', t)).toBe(false);
    // past midnight, 40 minutes later: the same session
    expect(isNewSession('2026-12-11T23:40:00Z', Date.parse('2026-12-12T00:20:00Z'))).toBe(false);
  });
});
