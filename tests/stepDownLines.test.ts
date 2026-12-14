// SPEC-VARIATION-STEPS S10 (§6): every step-down line exists in en and he, never shows a bare zero or "not yet", names
// measured vs target and the way back, puts tempos and Latin names in their own isolates in Hebrew, no emoji, one line.
import { describe, expect, it } from 'vitest';
import { stepLine, STEP_OFF_LEGEND, type StepLineIn } from '../src/engine/stepLine';

const ISO = /[\u2066\u2067\u2068]/;
const cases: StepLineIn[] = [
  { k: 'axis', axis: { en: 'skip down, step up', he: 'קפיצה למטה, צעד למעלה' }, ok: 3, n: 8, aim: 6, need: 1 },
  { k: 'axis', axis: { en: 'p (soft)', he: 'p (חלש)' }, ok: 0, n: 8, aim: 6, need: 2 },
  { k: 'off', axis: { en: 'register', he: 'אוקטבה' }, lead: { en: '31 of 50 notes right; aim all 50', he: '31 מתוך 50 צלילים נכונים; יעד: כל ה־50' }, need: 1 },
  { k: 'off', axis: { en: 'register', he: 'אוקטבה' }, lead: { en: '12 notes to fix', he: '12 צלילים לתיקון' }, need: 2 },
  { k: 'untimed', bpm: 208, a: 55, goal: 90, need: 2 },
  { k: 'hands', bpm: 40, a: 70, goal: 90, need: 1 },
  { k: 'lh', factor: { en: 'chord tones on strong beats', he: 'צלילי אקורד בפעמות חזקות' }, measured: { en: '48%', he: '48%' }, target: { en: '70%', he: '70%' }, need: 1 },
  { k: 'back', ease: 'axis', axis: { en: 'swing', he: 'סווינג' } },
  { k: 'back', ease: 'untimed', bpm: 208 },
  { k: 'back', ease: 'hands' },
  { k: 'back', ease: 'lh' },
  { k: 'owed', axis: { en: 'swing', he: 'סווינג' } },
];

describe('the step-down line (§6)', () => {
  it('both languages, one line, no emoji, no bare zero, no "not yet"', () => {
    for (const c of cases) {
      const l = stepLine(c);
      for (const s of [l.en, l.he]) {
        expect(s.length).toBeGreaterThan(5);
        expect(s).not.toMatch(/\n/);
        expect(s).not.toMatch(/\p{Extended_Pictographic}/u);
        expect(s).not.toMatch(/(^|[^\d.])0(%| of| מתוך)/);
        expect(s).not.toMatch(/not yet|עוד לא/i);
      }
      expect(l.he).toMatch(/[\u0590-\u05FF]/);
    }
  });
  it('measured vs target and the way back are named; tempos and Latin names are isolated in Hebrew; no list inside an isolate', () => {
    const ax = stepLine(cases[0]);
    expect(ax.en).toMatch(/3 of 8; aim 6/);
    expect(ax.en).toMatch(/back after 1 clean take/);
    const un = stepLine(cases[4]);
    expect(un.he).toMatch(/\u2066♩208\u2069/);
    expect(stepLine(cases[1]).he).toMatch(ISO);
    // a Hebrew list (comma-joined names) never sits inside one isolate
    for (const c of cases) for (const m of stepLine(c).he.matchAll(/[\u2066\u2067\u2068]([^\u2069]*)\u2069/g)) expect(m[1]).not.toMatch(/,/);
    expect(STEP_OFF_LEGEND.he).toBeTruthy();
  });
});
