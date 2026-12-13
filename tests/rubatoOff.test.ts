import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { rubatoOffFor } from '../src/ui/rubatoOff';

// The e2e switch for rubato first is ONE switch (src/ui/rubatoOff.ts): a driven browser skips the free-time stage unless
// the address has `?rubato`. Licks opened a new lick in free time under a driven browser while Drills did not (Drills had a
// private copy), so no fake take could play it: practiceFlow "licks: the next take follows by itself" never got a take.
describe('rubato first under a driven browser', () => {
  it('a driven browser skips it unless the address asks for it', () => {
    expect(rubatoOffFor(true, '')).toBe(true);
    expect(rubatoOffFor(true, '?sim=1&unlock=all')).toBe(true);
    expect(rubatoOffFor(true, '?rubato=1')).toBe(false);
    expect(rubatoOffFor(true, '?unlock=all&rubato')).toBe(false);
  });
  it('a real learner (not driven) always gets it', () => {
    expect(rubatoOffFor(false, '')).toBe(false);
    expect(rubatoOffFor(undefined, '?sim=1')).toBe(false);
  });
  it('every module that opens a new item in free time reads that one switch, none holds a copy', () => {
    for (const f of ['src/ui/Drills.tsx', 'src/ui/LickTrainer.tsx']) {
      const src = readFileSync(f, 'utf8');
      expect(src, f).toContain("from './rubatoOff'");
      expect(src, f).not.toMatch(/const RUBATO_OFF\b/);
    }
    expect(readFileSync('src/ui/LickTrainer.tsx', 'utf8')).toMatch(/meet: !drill\.sung && !RUBATO_OFF/);
  });
});
