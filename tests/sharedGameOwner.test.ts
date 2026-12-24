// Whose instrument a shared game counts for (W6 faults, 2026-12-24). A take of a play-back or line game writes key cells of the
// player's own keyboard, guitar or bass; a drummer, a singer or an Ear learner who plays none of them has none, and the piano's stay
// untouched. The fretboard sprint reads (and seeds) the guitar's technique only for a guitar learner.
import { describe, expect, it } from 'vitest';
import { keyCellsOf, keyInstOf } from '../src/engine/newGamesKit';
import { tierSpec } from '../src/engine/gameTiers';
import { COURSE_IDS, type CourseId } from '../src/engine/courses';

const cellsAfter = async (s: Record<string, unknown>, inst = 'piano'): Promise<string[]> => {
  const { ProgressStore } = await import('../src/storage/progress');
  const { memoryKV } = await import('../src/storage/kv');
  const store = new ProgressStore(memoryKV());
  await store.saveSettings({ ...(await store.loadSettings()), ...s } as never);
  const p = await store.recordGame2('playback', 300, undefined, { keyInst: inst, keyTakes: [{ key: 0, acc: 1, bpm: 80, clean: true }] });
  return Object.keys(p.gameKeys ?? {});
};

describe('a shared game writes the key cells of an instrument the player has', () => {
  it('a drummer, a singer, an Ear learner without a keyboard or a neck: none', async () => {
    for (const activeCourse of ['drums', 'voice', 'ear'] as CourseId[]) {
      expect(await cellsAfter({ activeCourse, courses: [activeCourse] }), activeCourse).toEqual([]);
      expect(keyCellsOf(activeCourse, []), activeCourse).toBeNull();
    }
  });
  it('a player of one of them: as before, in any course', async () => {
    expect((await cellsAfter({ activeCourse: 'keys' })).length).toBe(1);
    expect((await cellsAfter({ activeCourse: 'guitar' }, 'guitar'))[0]).toMatch(/^g-game-playback/);
    expect((await cellsAfter({ activeCourse: 'ear', courses: ['ear', 'keys'] })).length).toBe(1);
    expect((await cellsAfter({ activeCourse: 'ear', intake: { plays: ['guitar'] } }, 'guitar')).length).toBe(1);
  });
  it('the line still has a register and a sound for everyone', () => {
    for (const c of COURSE_IDS) expect(['piano', 'guitar', 'bass']).toContain(keyInstOf(c, []));
  });
});

describe('the fretboard sprint', () => {
  it('stands on the guitar technique for a guitar learner, the bass technique for a bass learner, and on neither for anyone else', () => {
    const src = (c: CourseId) => tierSpec('rush-fretboard')!.source(c);
    expect(Object.fromEntries(COURSE_IDS.map((c) => [c, src(c)]))).toEqual({ ear: 'instrument', voice: 'instrument', keys: 'instrument', guitar: 'instrument/guitar-tech', bass: 'instrument/bass-tech', drums: 'instrument' });
  });
});
