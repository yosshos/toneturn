// SPEC-XP §11 guard: src/engine/xp.ts is the ONE XP source. No new XP calculator may appear anywhere else.
//
// ROLLOUT (owner Q6): until the switch Monday the OLD calculators still book the old XP (the new XP runs in shadow beside
// them), so they cannot be deleted yet. They are frozen here, file by file: none may spread to a new file or grow, and
// the moment the switch is set (xp.ts XP_V2_FROM) this guard demands the list be empty — the delete list goes in the
// switch release. Already deleted in the shadow build (Q5): the Momentum +10 % boost and the games 100-a-day cap.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { XP_V2_FROM } from '../src/engine/xp';

const SRC = join(__dirname, '..', 'src');
function files(dir: string): string[] {
  const out: string[] = [];
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) out.push(...files(p));
    else if (/\.(ts|tsx)$/.test(f)) out.push(p);
  }
  return out;
}
const rel = (p: string) => relative(SRC, p).replace(/\\/g, '/');
const SOURCES = files(SRC).map((p) => ({ file: rel(p), text: readFileSync(p, 'utf8') }));

/** The spec's grep (§11 "Grep proof"). */
const SPEC_GREP = /drillXp|lickXp|byEarXp|stretchXp|answerXp|answerFactor|channelXp|MEMORY_XP|gameXp|GAME_XP|phraseXp|usesXp|VARIETY_XP|xpFor\(|BONUS_XP|boostFor|UNIT_MASTERY_XP|LEVEL_UP_XP|PUZZLE_XP|TEST_XP|AID_XP_FACTOR|BINGO_XP|completionBonus|dailyCap\(|capXp\(|xpPerCorrect: [1-9]|xpGoalOfMinutes|xpOfChannel/g;

/** Deleted in this build: must never come back. */
const GONE = /\bboostFor\b|\bBOOST_AT\b|\bGAME_XP_DAY\b|\bgameXpLeft\b|\bgameXpDays\b/;

/** The old calculators still booking the old XP until the switch, frozen per file (name → hits). */
const LEGACY: Record<string, Record<string, number>> = {
  'engine/adaptive.ts': { 'xpPerCorrect: 5': 1 },
  'engine/aids.ts': { AID_XP_FACTOR: 1 },
  'engine/areaStretch.ts': { answerFactor: 3 },
  'engine/axisWrite.ts': { LEVEL_UP_XP: 2 },
  'engine/basics.ts': { 'xpPerCorrect: 1': 1 },
  'engine/bingo.ts': { BINGO_XP: 2 },
  'engine/channelPlan.ts': { MEMORY_XP: 3, channelXp: 1 },
  'engine/drills/events.ts': { drillXp: 1 },
  'engine/earLevelTest.ts': { 'xpPerCorrect: 5': 1 },
  'engine/earWriters.ts': { 'xpPerCorrect: 1': 1 },
  'engine/encore/connect.ts': { 'capXp(': 1, completionBonus: 2, 'dailyCap(': 1, phraseXp: 4 },
  'engine/encore/difficulty.ts': { 'capXp(': 1, completionBonus: 2, 'dailyCap(': 1 },
  'engine/encore/sharerBonus.ts': { BONUS_XP: 4 },
  'engine/gameTiers.ts': { GAME_XP: 2, gameXp: 1 },
  'engine/lesson.ts': { 'xpPerCorrect: 1': 22 },
  'engine/levelTest/run.ts': { drillXp: 3 },
  'engine/licks.ts': { byEarXp: 1, lickXp: 2, phraseXp: 1 },
  'engine/momentum.ts': { BONUS_XP: 2 },
  'engine/path.ts': { 'xpPerCorrect: 1': 1, 'xpPerCorrect: 5': 1 },
  'engine/pathMastery.ts': { UNIT_MASTERY_XP: 1 },
  'engine/progressModel.ts': { LEVEL_UP_XP: 2 },
  'engine/scoring.ts': { 'xpFor(': 1 },
  'engine/session.ts': { 'xpFor(': 2 },
  'engine/stretch.ts': { answerFactor: 3, answerXp: 1, stretchXp: 1 },
  'engine/tasteLessons.ts': { 'xpPerCorrect: 1': 1 },
  'engine/theoryLessons.ts': { 'xpPerCorrect: 1': 1 },
  'engine/topicKit.ts': { 'xpPerCorrect: 1': 1 },
  'engine/transcribe.ts': { phraseXp: 1 },
  'engine/vocab.ts': { VARIETY_XP: 2, usesXp: 2 },
  'storage/progress.ts': { PUZZLE_XP: 2, TEST_XP: 4, gameXp: 2 },
  'ui/App.tsx': { MEMORY_XP: 2, UNIT_MASTERY_XP: 4, channelXp: 2, drillXp: 2, stretchXp: 2, xpGoalOfMinutes: 2, xpOfChannel: 5 },
  'ui/CourseStart.tsx': { xpGoalOfMinutes: 1 },
  'ui/Drills.tsx': { TEST_XP: 2, drillXp: 7 },
  'ui/Exams.tsx': { 'xpPerCorrect: 1': 1 },
  'ui/LickTrainer.tsx': { byEarXp: 3, lickXp: 5 },
  'ui/TranscribeCoach.tsx': { phraseXp: 2 },
};

/** Exported XP calculators and constants outside xp.ts (frozen: a new one fails). Readers and row bounds are listed
 *  apart: they sum or bound XP, they compute none. */
const EXPORT_RE = /export (?:const|function|let) ([A-Za-z_]*(?:Xp|_XP(?:_[A-Z]+)?))\b/g;
const LEGACY_EXPORTS = new Set([
  'engine/aids.ts AID_XP_FACTOR',
  'engine/channelPlan.ts MEMORY_XP',
  'engine/channelPlan.ts channelXp',
  'engine/drills/events.ts drillXp',
  'engine/encore/difficulty.ts baseXp',
  'engine/encore/difficulty.ts capXp',
  'engine/encore/difficulty.ts takeXp',
  'engine/encore/gifts.ts DEDICATION_XP',
  'engine/encore/sharerBonus.ts SHARER_BONUS_XP',
  'engine/gameTiers.ts GAME_XP_MAX',
  'engine/gameTiers.ts gameXp',
  'engine/levelTest/run.ts takeXp',
  'engine/licks.ts byEarXp',
  'engine/licks.ts lickXp',
  'engine/momentum.ts BONUS_XP',
  'engine/mySong.ts takeXp',
  'engine/pathMastery.ts UNIT_MASTERY_XP',
  'engine/practiceLog.ts logXp',
  'engine/progressModel.ts LEVEL_UP_XP',
  'engine/stretch.ts answerXp',
  'engine/stretch.ts stretchXp',
  'engine/transcribe.ts phraseXp',
  'engine/vocab.ts VARIETY_XP',
  'engine/vocab.ts usesXp',
  'storage/progress.ts PUZZLE_XP',
  'storage/progress.ts TEST_XP',
]);
const READERS = new Set(['engine/courseSocial.ts weeklyCourseXp', 'engine/xpCarry.ts REP_ROW_XP_CAP']);

function specHits(): Record<string, Record<string, number>> {
  const out: Record<string, Record<string, number>> = {};
  for (const { file, text } of SOURCES) {
    if (file === 'engine/xp.ts') continue;
    for (const m of text.matchAll(SPEC_GREP)) {
      (out[file] ??= {})[m[0]] = (out[file][m[0]] ?? 0) + 1;
    }
  }
  return out;
}

describe('oneXpSource: xp.ts is the one XP source', () => {
  it('the deleted layers never come back (Momentum boost, games daily cap)', () => {
    const back = SOURCES.filter((s) => GONE.test(s.text)).map((s) => s.file);
    expect(back).toEqual([]);
  });
  it('the old calculators do not spread or grow while the shadow runs', () => {
    const hits = specHits();
    const grown: string[] = [];
    for (const [file, names] of Object.entries(hits)) {
      for (const [name, n] of Object.entries(names)) {
        const allowed = LEGACY[file]?.[name] ?? 0;
        if (n > allowed) grown.push(`${file}: ${name} ×${n} (frozen at ${allowed})`);
      }
    }
    expect(grown).toEqual([]);
  });
  it('no new exported XP calculator outside xp.ts', () => {
    const extra: string[] = [];
    for (const { file, text } of SOURCES) {
      if (file === 'engine/xp.ts') continue;
      for (const m of text.matchAll(EXPORT_RE)) {
        const id = `${file} ${m[1]}`;
        if (!LEGACY_EXPORTS.has(id) && !READERS.has(id)) extra.push(id);
      }
    }
    expect(extra).toEqual([]);
  });
  it('the switch demands the delete list be gone (SPEC-XP §11 grep proof empty)', () => {
    if (XP_V2_FROM === null) {
      // shadow: the frozen list stands (and only shrinks — a stale entry is fine, a new one fails above)
      expect(Object.keys(LEGACY).length).toBeGreaterThan(0);
      return;
    }
    expect(specHits()).toEqual({});
    expect(LEGACY).toEqual({});
  });
  it('the take writers book through xp.ts (bookTake) in every wired module', () => {
    const wired = ['ui/App.tsx', 'ui/Pieces.tsx'];
    for (const f of wired) expect(SOURCES.find((s) => s.file === f)?.text, f).toMatch(/bookXpTake\(/);
  });
});
