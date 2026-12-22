// Brief 2026-12-22: the first daily workout at the piano opened with the "Voice answers" consent, and answering it asked
// again. At an instrument the default answer is the instrument (or buttons); the voice is chosen in Settings only.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { answerMode, asksVoice, showsModeSwitch } from '../src/engine/answerMode';
import { DEFAULT_SETTINGS } from '../src/storage/progress';

const s = (activeCourse: string, x: object = {}) => ({ ...DEFAULT_SETTINGS, activeCourse, ...x }) as typeof DEFAULT_SETTINGS;

describe('the voice at an instrument', () => {
  for (const c of ['keys', 'guitar', 'bass', 'drums'])
    it(`${c}: a new learner answers with the instrument or buttons, never asked for the voice`, () => {
      expect(answerMode(s(c))).toBe('buttons');
      expect(asksVoice(s(c))).toBe(false);
      expect(showsModeSwitch(s(c))).toBe(false);
    });
  it('chosen in Settings (agreed to), the voice is used there', () => {
    const v = s('keys', { mode: 'voice', voiceConsent: true });
    expect(answerMode(v)).toBe('voice');
    expect(asksVoice(v)).toBe(false);
    expect(showsModeSwitch(v)).toBe(true);
  });
  it('the ear and voice courses keep the voice default and ask once', () => {
    for (const c of ['ear', 'voice']) {
      expect(answerMode(s(c))).toBe('voice');
      expect(asksVoice(s(c))).toBe(true);
      expect(asksVoice(s(c, { voiceConsent: true }))).toBe(false);
    }
  });
  it('one rule: no screen decides on the stored mode and consent by itself', () => {
    for (const f of ['App', 'Home', 'Lesson', 'SettingsScreen']) expect(readFileSync(`src/ui/${f}.tsx`, 'utf8'), f).not.toMatch(/mode === 'voice' && !\w+\.voiceConsent/);
  });
});
