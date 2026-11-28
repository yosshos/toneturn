// SPEC-FINGERING F8: the copy (G14), the chip and the report line, and the Settings → Learning card (the parts of G19
// that F8 builds: the switch, the device voice switch, the empty list, the list's rows, "Offer again" visibility, sync
// classes of the settings).
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ALL_FIXED, attemptsLine, blockEnd, CHIP, classRow, endClause, holdLine, itemLine, keyLabel, LINE, offerLine, planWrong, promptPlace, retiredLine, rhythmMiss, SETTINGS, settingsRow, silentQuestion, slipNoted, spotCheck } from '../src/engine/fingering/copy';
import { speakable } from '../src/speech/speakable';
import { DEFAULT_SETTINGS, DEVICE_SETTINGS, withoutDeviceSettings } from '../src/storage/progress';
import { FingerCoachCard, offerAgainShown, retrainingList } from '../src/ui/FingerCoachCard';
import { FingerChip } from '../src/ui/FingerReport';
import type { FingerCell } from '../src/engine/fingering/types';

const D = keyLabel(2);
const valued = [promptPlace('F♯', true), spotCheck('F♯', true), slipNoted('L', D), slipNoted(null, D), silentQuestion(D), offerLine(100, 'L', D, true), holdLine(116), attemptsLine(120), blockEnd('L', 116, 3), endClause('L', 'F♯', true, 3), planWrong(['E', 'B'], ['F♯', 'C♯']), rhythmMiss('E', 'F♯'), retiredLine(D), itemLine(116, true), itemLine(116, false), classRow(116), settingsRow({ key: D, hands: ['L'], bpm: 116, fromReport: true, hold: true }), settingsRow({ key: D, hands: ['L'], hold: false }), settingsRow({ key: D, hands: ['R', 'L'], bpm: 116, hold: true, recheck: true })];

describe('G14: the copy', () => {
  it('every line exists in he and en, whole, with no emoji', () => {
    for (const l of [...ALL_FIXED, ...valued]) {
      expect(l.en.trim().length).toBeGreaterThan(0);
      expect(l.he.trim().length).toBeGreaterThan(0);
      expect(/[\u{1F300}-\u{1FAFF}\u{1F600}-\u{1F64F}\u{2B50}\u{2705}]/u.test(l.en + l.he)).toBe(false);
    }
  });
  it('the spec\'s wordings', () => {
    expect(offerLine(100, 'L', D, true)).toEqual({ en: "Above ♩100, your left hand's way down in D major changes. A fingering block next time?", he: "הירידה של יד שמאל ברה מז׳ור משתנה מעל ♩100. תרגול אצבוע מרוכז בפעם הבאה?" });
    expect(slipNoted('L', D)).toEqual({ en: 'Noted: left hand slipped in D major.', he: "נרשם: האצבוע ביד שמאל ברה מז׳ור לא יצא נכון." });
    expect(holdLine(116).en).toBe('Held at ♩116 while the fingering settles.');
    expect(settingsRow({ key: D, hands: ['L'], bpm: 116, fromReport: true, hold: true })).toEqual({ en: 'D major scale · left hand · ♩116 · your report', he: "סולם רה מז׳ור · יד שמאל · ♩116 · לפי הדיווח שלך" });
    expect(CHIP).toEqual({ en: 'Positions', he: 'מנחי יד' });
  });
  it('speakable reads "♩116" and "F♯"', () => {
    expect(speakable(holdLine(116).en, 'en')).toContain('116 beats a minute');
    expect(speakable(promptPlace('F♯', true).en, 'en')).toContain('F sharp');
    expect(speakable(holdLine(116).he, 'he')).toContain('116 לדקה');
    expect(speakable(promptPlace('F♯', true).he, 'he')).toContain('F דיאז');
  });
  it('no bare "מנח" / "מנחים" (only "מנח (ה)יד" / "מנחי (ה)יד"); the pause is "השהיה" and the hold "עצירת טמפו", never swapped', () => {
    for (const l of [...ALL_FIXED, ...valued]) {
      const he = l.he.replace(/מנחי ה?יד|מנח ה?יד/g, '');
      expect(/מנח/.test(he)).toBe(false);
    }
    expect(SETTINGS.noHold.he).toContain('עצירת טמפו');
    expect(endClause('L', 'F♯', true, 3).he).toContain('השהיה');
    expect(LINE.silentEnded.he).toContain('עצירת הטמפו');
  });
});

describe('the chip and the Settings card (§14.5, §14.6; G19)', () => {
  it('the chip says "Positions" / "מנחי יד"', () => {
    expect(renderToStaticMarkup(h(FingerChip, { lang: 'he' }))).toContain('מנחי יד');
    expect(renderToStaticMarkup(h(FingerChip, { lang: 'en' }))).toContain('Positions');
  });
  it('renders the switch (on by default), the device voice switch and the empty list in he and en', () => {
    for (const lang of ['he', 'en'] as const) {
      const html = renderToStaticMarkup(h(FingerCoachCard, { lang, s: DEFAULT_SETTINGS, onChange: () => {} }));
      expect(html).toContain('data-fingering-settings="1"');
      expect(html).toContain(SETTINGS.title[lang]);
      expect(html).toContain(SETTINGS.offer[lang].replace(/"/g, '&quot;'));
      expect(html).toContain(SETTINGS.voice[lang]);
      expect(html).toContain(SETTINGS.empty[lang]);
      expect(html).toMatch(/data-fingering-offer="1"[^>]*checked|checked[^>]*data-fingering-offer="1"/);
      // nothing stopped or snoozed: no "Offer again"
      expect(html).not.toContain('data-fingering-offer-again');
    }
  });
  it('the list shows exactly the retraining cells plus pending rechecks; a cell without a hold shows "no hold"', () => {
    const base = (k: string, state: FingerCell['state'], o: Partial<FingerCell> = {}): FingerCell => ({ v: 3, cellKey: `scales:scale:${k}:o2`, mainItem: `scales:scale:${k}:RL:o2`, fsOwn: '', fsSug: 'x', state, stateUpd: '', hands: { L: { upd: '', declines: 0, confirms: [], edge: 116 / 30, edgeSrc: 'report', flag: { src: 'T3', group: 'Lud', sitePc: 6, at: '' } } }, failedRechecks: 0, asked: { day: '' }, ...o });
    const cells = [base('2', 'retraining', { hold: true }), base('3', 'retraining'), base('4', 'retired', { recheckDue: '2026-12-01' }), base('5', 'retired'), base('7', 'flagged'), base('9', 'done', { stoppedAt: new Date().toISOString() })];
    expect(retrainingList(cells).map((c) => c.cellKey)).toEqual(['scales:scale:2:o2', 'scales:scale:3:o2', 'scales:scale:4:o2']);
    const html = renderToStaticMarkup(h(FingerCoachCard, { lang: 'en', s: DEFAULT_SETTINGS, onChange: () => {}, cells, onEnd: () => {} }));
    expect(html).toContain('D major scale · left hand · ♩116 · your report');
    expect(html).toContain('no hold');
    expect(html).toContain('recheck');
    expect(html).toContain('data-fingering-end');
    expect(offerAgainShown(cells, Date.now())).toBe(true);
    expect(html).toContain('data-fingering-offer-again');
  });
  it('sync classes: the offer and orchestration consent go to the cloud; the voice switch stays on the device', () => {
    expect(DEVICE_SETTINGS).toContain('fingeringVoice');
    const out = withoutDeviceSettings({ ...DEFAULT_SETTINGS, fingeringOffer: false, fingeringOrch: true, fingeringVoice: true });
    expect(out.fingeringOffer).toBe(false);
    expect(out.fingeringOrch).toBe(true);
    expect('fingeringVoice' in out).toBe(false);
  });
});
