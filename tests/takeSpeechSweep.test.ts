// Owner 2026-12-17: Toni's response to a take is ONE shared engine everywhere (speech/takeSpeech.ts: the feedback and the
// next instruction as one utterance, deduplicated). No module speaks after a take through tts directly: this sweep lists
// every direct speaker in src outside src/speech, and each one is either a non-take speaker (named here, with why) or goes
// through speakTake.
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const SRC = join(__dirname, '..', 'src');
const files = (d: string): string[] => readdirSync(d).flatMap((n) => (statSync(join(d, n)).isDirectory() ? files(join(d, n)) : /\.(ts|tsx)$/.test(n) ? [join(d, n)] : []));
const rel = (f: string) => relative(SRC, f).replace(/\\/g, '/');
const text = (f: string) => readFileSync(f, 'utf8');

/** Direct speakers that are NOT a take's feedback (and why). */
const NON_TAKE: Record<string, string> = {
  'ui/Opener.tsx': 'course / unit / day openers: scripted narration',
  'ui/Intake.tsx': 'the intake questions: scripted narration',
  'ui/MiniLesson.tsx': 'a mini lesson step: scripted teaching, no take',
  'ui/SettingsScreen.tsx': 'the voice preview',
  'ui/Diagnostics.tsx': 'the voice test line',
  'game/controller.ts': 'say(): the intro and the round prompt only (feedback goes through sayTake)',
  'game/memoryGame.ts': 'say(): the turn prompt, the key and the match end only (the verdict goes through sayTake)',
};
const DIRECT = /\b(?:tts|ad\.tts|this\.ad\.tts)\s*\.speak\(/;

describe('speech after a take has one owner', () => {
  const direct = files(SRC).filter((f) => !rel(f).startsWith('speech/') && DIRECT.test(text(f)));
  it('every direct tts speaker outside src/speech is a named non-take speaker', () => {
    const unknown = direct.map(rel).filter((r) => !(r in NON_TAKE));
    expect(unknown, `route these through speakTake or name them in NON_TAKE: ${unknown.join(', ')}`).toEqual([]);
  });
  it('the game controllers have exactly one direct call, in their scripted say()', () => {
    for (const f of ['game/controller.ts', 'game/memoryGame.ts']) {
      const s = text(join(SRC, f));
      expect(s.match(/this\.ad\.tts\.speak\(/g), f).toHaveLength(1);
      expect(s, f).toMatch(/speakTake\(this\.ad\.tts/);
    }
  });
  it('no take feedback is passed to the scripted say()', () => {
    const c = text(join(SRC, 'game/controller.ts'));
    expect(c).not.toMatch(/this\.say\([^;]*(correctText|retryText|revealText|singFeedbackText|silenceText|unclearText|ambiguousText|narration\.(?:skipped|complete))/);
    const m = text(join(SRC, 'game/memoryGame.ts'));
    expect(m).not.toMatch(/this\.say\([^;]*(\.pass\b|\.fail\b|\.unclear|\.remark)/);
  });
  it('the piece coach and the drills speak after a take through speakTake only', () => {
    for (const f of ['ui/Pieces.tsx', 'ui/Drills.tsx']) {
      const s = text(join(SRC, f));
      // (one capped call for every screen: ui/takeVoice.ts, which calls speakTake)
      expect(s, f).toMatch(/toniSays\(/);
      expect(s, f).not.toMatch(DIRECT);
    }
  });
  it('DrillTake never speaks (its brief is shown; the host says the one line)', () => {
    for (const f of ['ui/DrillTake.tsx', 'ui/ChartTake.tsx', 'ui/RubatoTake.tsx', 'ui/ExprTake.tsx', 'ui/TakeReview.tsx']) expect(text(join(SRC, f)), f).not.toMatch(DIRECT);
  });
  it('the piece coach says ONE line per transition: the between-takes call takes the composed line alone', () => {
    const s = text(join(SRC, 'ui/Pieces.tsx'));
    // (no brief / next appended beside the line: engine/piece/transition.ts decides what the one line holds)
    expect(s).toMatch(/between\.current\?\.after\(\[ln \?\? ''\]\.filter/);
    expect(s).not.toMatch(/between\.current\?\.after\(\[\.\.\.parts/);
    expect(s).toMatch(/takeTransition\(/);
  });
});
