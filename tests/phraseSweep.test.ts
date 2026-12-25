// AUDIT-UNIFY step 4 (owner 2026-12-06): ONE phrase source for the line after a take in a list run, the drill coach, the
// untimed stages, the tempo ladder and the piece coach — coachPhrases.ts (RUN_LINES, LADDER_LINES, countLine) beside
// takeSpots (the named fault). A principle sweep: none of these lines is typed out anywhere else in scope. The lines are
// the canonical ones, word for word (the screens and the recorded voice lines did not change).
import { describe, expect, it } from 'vitest';
import fs from 'fs';
import path from 'path';
import { countLine, LADDER_LINES, nextTail, RUN_LINES } from '../src/engine/drills/coachPhrases';
import { hfFresh, hfStep } from '../src/ui/handsFree';
import type { TakeMetrics } from '../src/engine/drills/types';

const SRC = path.resolve(__dirname, '../src');
const SCOPE = [
  'engine/drills/keyCoach.ts',
  'engine/drills/coach.ts',
  'engine/drills/ladder.ts',
  'engine/drills/stages.ts',
  'engine/drills/rubato.ts',
  'engine/tempo/step.ts',
  'engine/piece',
  'engine/encore',
  'engine/workout2.ts',
  'engine/dailyAllocation.ts',
  'ui/Drills.tsx',
  'ui/DrillTake.tsx',
  'ui/handsFree.tsx',
  'ui/VocabLicks.tsx',
  'ui/encore',
  'ui/Pieces.tsx',
  'ui/PracticeKeys.tsx',
];
function filesOf(rel: string): string[] {
  const p = path.join(SRC, rel);
  if (!fs.existsSync(p)) return [];
  if (fs.statSync(p).isFile()) return [p];
  return fs.readdirSync(p).flatMap((f) => filesOf(path.join(rel, f))).filter((f) => /\.(ts|tsx)$/.test(f));
}

describe('the one phrase source (coachPhrases RUN_LINES / LADDER_LINES)', () => {
  it('the canonical lines, word for word', () => {
    const ml = { en: '2 notes missed', he: 'פספסת 2 תווים' };
    expect(RUN_LINES.faster(96)).toEqual({ en: 'Clean. Faster: ♩96.', he: 'נקי. מהר יותר: ⁦♩96⁩.' });
    expect(RUN_LINES.clean(nextTail({ en: 'G major', he: 'סול מז׳ור' }))).toEqual({ en: 'Clean. Now: G major.', he: 'נקי. עכשיו: סול מז׳ור.' });
    expect(RUN_LINES.clean(nextTail(null, true)).en).toBe('Clean. That is the list.');
    expect(RUN_LINES.comeBack()).toEqual({ en: "We'll come back to this.", he: 'נחזור לזה אחר כך.' });
    expect(RUN_LINES.again(ml)).toEqual({ en: '2 notes missed — again.', he: 'פספסת 2 תווים — שוב.' });
    expect(RUN_LINES.almostAgain(ml).en).toBe('Almost. 2 notes missed — again.');
    expect(RUN_LINES.littleSlower(ml).en).toBe('2 notes missed. A little slower.');
    expect(RUN_LINES.slower({ en: 'Not in the fingers yet.', he: 'עוד לא בידיים.' })).toEqual({ en: 'Not in the fingers yet. Slower.', he: 'עוד לא בידיים. לאט יותר.' });
    expect(LADDER_LINES.raised(80, 84).en).toBe('3 clean at ♩ 80 → ♩ 84');
    expect(LADDER_LINES.notYet(80).he).toBe('עוד לא — שוב ב-⁦♩ 80⁩');
    const rh = { en: 'Right hand alone', he: 'יד ימין לבד' };
    expect(RUN_LINES.handAloneMore(rh)).toEqual({ en: 'Right hand alone: clean. One more, then both hands.', he: 'יד ימין לבד: נקי. עוד פעם אחת, ואז שתי הידיים.' });
    expect(RUN_LINES.handAloneTwice(rh)).toEqual({ en: 'Right hand alone: clean twice. Both hands again.', he: 'יד ימין לבד: נקי פעמיים. חוזרים לשתי הידיים.' });
    expect(countLine(1, 'en')).toBe('1 wrong note — again.');
    expect(countLine(3, 'he', false)).toBe('3 צלילים שגויים.');
  });
  it('hands-free builds its line from the source', () => {
    const mem = { current: hfFresh() };
    const clean = { verdict: 'clean', bpm: 80, nps: 80 / 30, accuracy: 1, wrong: 0, missing: 0 } as unknown as TakeMetrics;
    expect(hfStep(clean, { raise: 84, mem, itemId: 'x' }).line).toEqual(RUN_LINES.faster(84));
    expect(hfStep(clean, { raise: null, mem, itemId: 'x', next: { en: 'D major', he: 'רה מז׳ור' } }).line).toEqual(RUN_LINES.clean(nextTail({ en: 'D major', he: 'רה מז׳ור' })));
  });
});

describe('sweep: the run / ladder / piece lines are typed only in coachPhrases.ts', () => {
  it('no copy of them in the modules in scope', () => {
    const banned: [RegExp, string][] = [
      [/נחזור לזה אחר כך|come back to this\.['"`]/, 'comeBack'],
      [/מהר יותר: ♩|Clean\. Faster/, 'faster'],
      [/Clean\. Once more|נקי\. עוד פעם/, 'onceMore / onceMoreFree'],
      [/\. A little slower\.['"`]|\. קצת לאט יותר\.['"`]/, 'littleSlower / almostSlower'],
      [/Again, no rush|No rush — again|בלי למהר — שוב|שוב, בלי למהר/, 'noRush'],
      [/\$\{\w+\.(?:en|he)\} — (?:again|שוב)\./, 'again'],
      [/Almost\. \$\{|כמעט\. \$\{/, 'almostAgain'],
      [/— again at ♩|— שוב ב-♩|then climb again|ומטפסים שוב/, 'LADDER_LINES'],
      [/Now in time: quarters at ♩60|Ready for tempo: ♩|in free time\.['"`]/, 'the untimed stage lines'],
      [/'1 wrong note'|צליל שגוי אחד' :|\$\{\w+\} wrong notes`/, 'countLine'],
      [/Not clean yet — again\.['"`]/, 'NOT_CLEAN'],
    ];
    // other lines that share a word with these and are not copies (the piece summary's weak-spot list, the wait mode's
    // count, the free stage's own analyser message): AUDIT-UNIFY §4 "analyzer messages" and the piece summary remain
    const ALLOWED: [RegExp, RegExp][] = [
      [/piece[\\/]summary\.ts$/, /צליל שגוי אחד/],
      [/piece[\\/]waitTake\.ts$/, /wrong notes in all/],
      // the limit line names the best and moves to the next exercise (its own line, not the move-on)
      [/drills[\\/]coach\.ts$/, /On to the next exercise; we'll come back to this/],
    ];
    const bad: string[] = [];
    for (const f of SCOPE.flatMap(filesOf)) {
      fs.readFileSync(f, 'utf8').split(/\r?\n/).forEach((l, i) => {
        if (/^\s*(\/\/|\*)/.test(l)) return;
        if (ALLOWED.some(([fr, lr]) => fr.test(f) && lr.test(l))) return;
        for (const [re, why] of banned) if (re.test(l)) bad.push(`${path.relative(SRC, f)}:${i + 1} (${why}): ${l.trim().slice(0, 110)}`);
      });
    }
    expect(bad, bad.join('\n')).toEqual([]);
  });
});
