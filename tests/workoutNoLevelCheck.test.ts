// Walk 2026-12-20, finding 7: a daily-workout drill intro offered "A short level check first (about 4 takes)". The workout
// picks the level itself, so a block's coach run (and today's plan run) never probes and never offers the check. The same
// holds for a key ladder and a level-tested start (their level is decided too).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { catalog } from '../src/engine/drills/generate';
import { coachStart } from '../src/engine/drills/coach';
import { coachable } from '../src/engine/drills/coach';

describe('the placement probe (the short level check)', () => {
  const fam = catalog().find((f) => coachable(f, 'fifths-up'))!;
  it('a fresh family on a free run probes; with noProbe (a workout block) it does not', () => {
    expect(coachStart(fam, {}, 'fifths-up', Date.now(), {}).probe).not.toBeNull();
    expect(coachStart(fam, {}, 'fifths-up', Date.now(), { noProbe: true }).probe).toBeNull();
    expect(coachStart(fam, {}, 'fifths-up', Date.now(), { noProbe: true, walk: true, minutes: 5 }).probe).toBeNull();
  });
  const src = readFileSync('src/ui/Drills.tsx', 'utf8');
  it('the workout block and today\'s plan run start with noProbe', () => {
    expect(src).toMatch(/\.\.\.\(view\.today \? \{ noProbe: true, walk: true/);
    expect(src).toMatch(/\.\.\.\(view\.block \? \{ noProbe: true, block: true, minutes: view\.block\.minutes/);
  });
  it('a run whose level is decided is never re-armed by the intro state, and its intro shows no check row', () => {
    expect(src).toMatch(/const probeFixed = !!coachBg\?\.noProbe;\s+const \[noProbe, setNoProbe\] = useState\(\(\) => !!coachBg\?\.fromZero \|\| probeFixed\)/);
    expect(src).toMatch(/!saved0 && !probeFixed && \(coachRef\.current\?\.probe \|\| noProbe\)/);
  });
});
