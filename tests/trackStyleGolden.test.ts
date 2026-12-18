// SPEC-TRACKS (owner 2026-12-15): this golden pins the two style readers for owner-like learners: every step's style
// (styleOfLevel, all four catalogues) and, per learner, styleWeight and pathStyleRank of every style on the piano (a
// step's weight / path rank is its style's). T1 recorded it on 3321a7197 (60/30/10, proving T1 changed nothing); T3
// regenerated it once, deliberately, for the owner-approved track split (§3: each chosen track an equal share, electives
// up to 20 % of the jazz content, a track or elective not chosen 0, pop at the largest track share; path rank 0 for a
// chosen track's content, 2 for a chosen elective, −1 for no weight).
// Regenerate only on an owner-approved change of weights, never to make a change pass:
//   TRACK_GOLDEN_WRITE=1 npx vitest run tests/trackStyleGolden.test.ts
import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import '../src/engine/topics';
import { catalog } from '../src/engine/drills/generate';
import { guitarCatalog } from '../src/engine/drills/guitar';
import { STYLE_IDS, styleOfLevel, type StyleId } from '../src/engine/styles';
import { focusOf, type FocusSettings } from '../src/engine/styleFocus';
import { pathStyleRank, styleWeight } from '../src/engine/trackRecord';
import type { CourseId } from '../src/engine/courses';

const FILE = new URL('./fixtures/trackStyleGolden.json', import.meta.url);
const DAY = '2026-12-15';

/** Owner-like learners: the default (jazz), the owner's shape (jazz + classical + Brazilian, a style tasted and liked,
 *  one turned down), classical only, two equal picks, and a Latin main style. */
const LEARNERS: Record<string, FocusSettings> = {
  default: {},
  owner: {
    styleFocus: { keys: { main: 'jazz', also: ['classical', 'brazil'] } },
    styleTaste: { since: '2026-11-22', by: { soul: { tasted: '2026-12-01', answer: 'later' }, pop: { tasted: '2026-12-02', answer: 'never', declinedUntil: '2027-06-01' } } },
  },
  classical: { styleFocus: { keys: { main: 'classical', also: [] } } },
  'jazz+classical': { styleFocus: { keys: { main: 'jazz', also: ['classical'] } } },
  'classical+jazz': { styleFocus: { keys: { main: 'classical', also: ['jazz'] } } },
  brazil: { styleFocus: { keys: { main: 'brazil', also: ['afrocuban'] } } },
};
const COURSE: CourseId = 'keys';

function snapshot() {
  const steps: Record<string, string> = {};
  for (const f of catalog()) for (const l of f.levels) steps[l.id] = styleOfLevel(l, f) ?? '-';
  for (const f of guitarCatalog()) for (const l of f.levels) steps[l.id] = styleOfLevel(l, f) ?? '-';
  const learners: Record<string, Record<string, [number, number]>> = {};
  for (const [name, s] of Object.entries(LEARNERS)) {
    const f = focusOf(s, COURSE);
    const row: Record<string, [number, number]> = {};
    for (const st of [null, ...STYLE_IDS] as (StyleId | null)[]) row[st ?? '-'] = [Math.round(styleWeight(s, COURSE, st, DAY) * 1e9) / 1e9, pathStyleRank(f, st, COURSE)];
    learners[name] = row;
  }
  return { steps, learners };
}

describe('SPEC-TRACKS: style readers pinned (T1 unchanged, T3 the track split)', () => {
  const now = snapshot();
  if (process.env.TRACK_GOLDEN_WRITE) writeFileSync(FILE, JSON.stringify(now, null, 1) + '\n');
  const gold = existsSync(FILE) ? (JSON.parse(readFileSync(FILE, 'utf8')) as ReturnType<typeof snapshot>) : null;

  it('the golden exists', () => expect(gold).not.toBeNull());
  it('every step keeps its style (styleOfLevel), and no step came or went', () => expect(now.steps).toEqual(gold!.steps));
  it('styleWeight and pathStyleRank of every style are unchanged for every owner-like learner', () => expect(now.learners).toEqual(gold!.learners));
  it('so every piano step keeps its weight and its path rank', () => {
    for (const [name] of Object.entries(LEARNERS))
      for (const f of catalog())
        for (const l of f.levels) {
          const st = gold!.steps[l.id];
          expect(gold!.learners[name][st], `${name} ${l.id}`).toEqual(now.learners[name][styleOfLevel(l, f) ?? '-']);
        }
  });
});
