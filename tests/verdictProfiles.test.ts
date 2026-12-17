// ONE-ENGINE item 1 (owner 2026-12-18): every score-to-verdict cut-off lives in the one VERDICT_PROFILES module
// (engine/drills/analyze.ts). Pass rules are frozen: this file pins today's numbers; the one change is My song's "almost"
// (0.60 -> 0.70, like everything else).
import { describe, expect, it } from 'vitest';
import fs from 'fs';
import path from 'path';
import { PASS_ALMOST_MARGIN, passesScore, verdictAgainstPass, verdictOf, verdictOfScore, VERDICT_PROFILES } from '../src/engine/drills/analyze';
import { verdictOf as voiceVerdict } from '../src/engine/voiceTestSteps';
import { gradeTempo } from '../src/engine/clicks';
import { phraseStars } from '../src/engine/transcribe';
import type { PhraseResult } from '../src/engine/transcribe';

describe('the profile numbers (pinned: frozen pass rules)', () => {
  it('every named profile keeps the cut-offs its module had', () => {
    const pins = {
      timed: [1, 0.95],
      untimed: [0.95, 0.8],
      harris: [0.9, 0.85],
      piece: [0.95, 0.9],
      sight: [0.85, 0.7],
      song: [0.85, 0.7],
      phrase: [1, 0.7],
      rhythm: [0.7, 0.7],
      gameRound: [0.7, 0.7],
      sungPhrase: [0.7, 0.7],
      looseNotes: [1, 0.75],
      voiceLead: [1, 0.85],
      run: [0.85, 0.85],
      sungTake: [0.6, 0.6],
      rulesKept: [0.85, 0.6],
    } as const;
    for (const [name, [clean, almost]] of Object.entries(pins)) {
      const p = VERDICT_PROFILES[name as keyof typeof VERDICT_PROFILES];
      expect([name, p.clean, p.almost]).toEqual([name, clean, almost]);
    }
    expect(Object.keys(VERDICT_PROFILES).sort()).toEqual(Object.keys(pins).sort());
    expect(PASS_ALMOST_MARGIN).toBe(0.15);
  });
});

describe('My song: ONE "almost" (0.70) in play and in Progress', () => {
  it('a 0.62 take is "not" everywhere (it was "almost" while playing, "not" in Progress)', () => {
    expect(verdictOfScore(0.62, 'song')).toBe('not');
    expect(verdictOfScore(0.7, 'song')).toBe('almost');
    expect(verdictOfScore(0.85, 'song')).toBe('clean');
    expect(verdictOfScore(0.849, 'song')).toBe('almost');
  });
});

describe('the other score callers read the same profiles', () => {
  it('voice level test: clean at the level mark, almost within 15 points under it', () => {
    for (const [s, pass] of [[0.8, 0.8], [0.65, 0.8], [0.64, 0.8], [0.5, 0.65]] as const) expect(voiceVerdict(s, pass)).toBe(verdictAgainstPass(s, pass));
    expect(voiceVerdict(0.8, 0.8)).toBe('clean');
    expect(voiceVerdict(0.65, 0.8)).toBe('almost');
    expect(voiceVerdict(0.64, 0.8)).toBe('not');
  });
  it('transcribe: almost from 0.70 and clean only by the caller (faults); the stars use the same 0.70', () => {
    expect(verdictOf({ right: 0.7, faults: 1, profile: 'phrase' })).toBe('almost');
    expect(verdictOf({ right: 0.69, faults: 1, profile: 'phrase' })).toBe('not');
    expect(verdictOf({ right: 0.99, faults: 1, profile: 'phrase' })).toBe('almost');
    expect(phraseStars({ verdict: 'almost', score: 0.7 } as PhraseResult, null)).toBe(1);
    expect(phraseStars({ verdict: 'almost', score: 0.69 } as PhraseResult, null)).toBe(0);
  });
  it('tempo tap and games: the 0.70 pass line', () => {
    expect(passesScore(0.7, 'rhythm')).toBe(true);
    expect(passesScore(0.699, 'rhythm')).toBe(false);
    expect(passesScore(0.7, 'gameRound')).toBe(true);
    expect(gradeTempo([0, 500, 1000, 1500, 2000, 2500], { bpm: 120, beats: 6 }).pass).toBe(true);
  });
  it('the sparse-profile drills keep their "almost" shares', () => {
    expect(VERDICT_PROFILES.looseNotes.almost).toBe(0.75);
    expect(VERDICT_PROFILES.voiceLead.almost).toBe(0.85);
  });
});

// ---------------------------------------------------------------------------------------------------------------
// Sweep: no verdict cut-off literal outside the profile module (analyze.ts). A three-way verdict by hand, a pass line on a
// score by hand, or a number beside "almost" is a copy of the one verdict.
const SRC = path.resolve(__dirname, '../src');
const OUT_OF_SCOPE = new Set([
  'engine/drills/analyze.ts', // the profile module itself
  'engine/drills/guitarAnalyze.ts', // 'almost' on a note-share factor (a factor severity, not a score cut-off)
  'engine/statusLadder.ts', // an item's status ladder (learning / almost / closed), not a take's verdict
]);
function filesOf(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? filesOf(path.join(dir, e.name)) : /\.(ts|tsx)$/.test(e.name) ? [path.join(dir, e.name)] : []));
}
describe('sweep: no verdict cut-off literal outside the profile module', () => {
  it('no number beside clean / almost, no score pass line by hand', () => {
    const banned: [RegExp, string][] = [
      [/\b(?:acc|accuracy|score|share|right)\s*[<>]=?\s*\d*\.\d+[^;]*'almost'|'almost'[^;]*\b(?:acc|accuracy|score|share|right)\s*[<>]=?\s*\d*\.\d+/, 'a score cut-off beside "almost"'],
      [/\b(?:acc|accuracy|score)\s*[<>]=?\s*\d*\.\d+\s*\?\s*'clean'/, 'a three-way verdict by hand'],
      [/\b(?:acc|accuracy|score)\s*>=\s*0?\.(?:7|75|85|95)\b/, 'a score pass line by hand'],
      [/pass\s*-\s*0?\.15\b/, 'the voice test almost margin by hand'],
    ];
    const bad: string[] = [];
    for (const f of filesOf(SRC)) {
      const rel = path.relative(SRC, f).replace(/\\/g, '/');
      if (OUT_OF_SCOPE.has(rel)) continue;
      fs.readFileSync(f, 'utf8').split(/\r?\n/).forEach((l, i) => {
        if (/^\s*(\/\/|\*|\/\*)/.test(l)) return;
        for (const [re, why] of banned) if (re.test(l)) bad.push(`${rel}:${i + 1} (${why}): ${l.trim().slice(0, 120)}`);
      });
    }
    expect(bad, bad.join('\n')).toEqual([]);
  });
});
