// Owner 2026-12-18 (EAR-UNIFY-AUDIT item 5): Play It Back and Roots by Ear on the shared take path. The shared drill grader
// (analyzeTake) grades the take and its clean verdict is the pass (no lives, no 70 % line); the one line is the shared
// one (missWhy, TakeReview's verdict word and notes count); key cells take that pass (no GAME_KEY_CLEAN copy).
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import * as gameKeys from '../../src/engine/gameKeys';
import { addGameKeyTakes, keyTakesOf, noteGameKeyTake } from '../../src/engine/gameKeys';
import { gradeSequence, rootsItem, type Played } from '../../src/engine/instGames';
import { missWhy } from '../../src/engine/diagnose/missWhy';

const AT = '2026-12-17T08:00:00Z';

describe('the shared take path for Play It Back and Roots by Ear', () => {
  it('Roots by Ear on the bass: roots in any octave pass on the shared verdict; a wrong root says what missed against its aim', () => {
    const it0 = rootsItem(7, 2);
    const low: Played[] = it0.notes.map((n, i) => ({ ms: i * 600, midi: n.midi - 12 }));
    const g = gradeSequence(it0, low, 90, { mic: true });
    expect(g.clean).toBe(true);
    const wrong = low.map((p, i) => (i === 1 ? { ...p, midi: p.midi + 1 } : p));
    const w = gradeSequence(it0, wrong, 90, { mic: true });
    expect(w.clean).toBe(false);
    const line = missWhy(w.metrics);
    expect(line.en.length).toBeGreaterThan(0);
    expect(line.aim).not.toBeNull();
  });
  it('key cells take the shared pass when the game gives it; a game without one keeps the game-round pass line on the accuracy', () => {
    expect('GAME_KEY_CLEAN' in gameKeys).toBe(false);
    expect(noteGameKeyTake(undefined, 'playback', 'piano', { key: 2, acc: 95, clean: false }, AT).streak).toBe(0);
    expect(noteGameKeyTake(undefined, 'playback', 'piano', { key: 2, acc: 60, clean: true }, AT).streak).toBe(1);
    // a game that gives no verdict of its own (a choice game's key round) keeps the game round's pass line
    expect(noteGameKeyTake(undefined, 'whichpair', 'piano', { key: 2, acc: 70 }, AT).streak).toBe(1);
    expect(noteGameKeyTake(undefined, 'whichpair', 'piano', { key: 2, acc: 69 }, AT).streak).toBe(0);
    const read = keyTakesOf({ keyInst: 'bass', keyTakes: [{ key: 4, acc: 80, bpm: 90, clean: false }] })!;
    expect(read.takes).toEqual([{ key: 4, acc: 80, bpm: 90, clean: false }]);
    const cells = addGameKeyTakes(undefined, 'rootsear', 'bass', read.takes, AT);
    expect(Object.values(cells)[0].cleanBpm).toBe(0);
  });
  it('one layer: no take game carries a lives counter, the 70 rule or its own verdict line; each reads the shared verdict and missWhy', () => {
    const ui = ['HearPlay', 'WalkChanges', 'ChangeRace', 'Call5432', 'EnclosureTarget', 'TakeShell'].map((f) => [f, readFileSync(`src/ui/${f}.tsx`, 'utf8')] as const);
    const eng = ['instGames', 'call5432', 'enclosure', 'takeSlots'].map((f) => [f, readFileSync(`src/engine/${f}.ts`, 'utf8')] as const);
    for (const [f, src] of [...ui, ...eng]) {
      expect(src, f).not.toMatch(/three lives|שלושה חיים|TAKE_LIVES|TAKE_PASS|\.lives\b|\blives:/);
      expect(src, f).not.toMatch(/(?:<|>=)\s*70\b/);
      expect(src, f).not.toContain('sharedTake');
    }
    for (const f of ['HearPlay', 'WalkChanges', 'ChangeRace', 'Call5432', 'EnclosureTarget']) {
      const src = ui.find(([n]) => n === f)![1];
      expect(src, f).toContain('missWhy(');
      expect(src, f).toContain('verdictWord(');
      expect(src, f).not.toMatch(/'wrong note'|'missed'|'in time'|'rules kept'/);
    }
  });
});
