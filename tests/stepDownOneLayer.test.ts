// SPEC-VARIATION-STEPS S3 (no two layers, owner 2026-11-30): the step-down replaced the floor rescue, the key session's
// floor count and the local "clean in a row" counters. None of their names may come back, and the challenge and the
// step-down read the one PracticeRun in challenge.ts.
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const walk = (d: string): string[] => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : /\.(ts|tsx)$/.test(f) ? [join(d, f)] : []));
const files = walk('src').map((f) => ({ f: f.replace(/\\/g, '/'), s: readFileSync(f, 'utf8') }));

describe('the step-down is one layer', () => {
  it('the old floor rescue and floor counts are gone from the app', () => {
    for (const name of [/\bfloorRescue\b/, /FRUSTRATION\.floor\b/, /\bfloorMisses\b/, /\bFLOOR_MISSES\b/, /\bks\.floorHelp\b/, /\brescueFails\b/, /\bs\.rescued\b/, /\bks\.floor\b/, /\bfunction placement\(/]) {
      const hit = files.filter((x) => name.test(x.s)).map((x) => x.f);
      expect(hit, String(name)).toEqual([]);
    }
  });
  it('no local "clean in a row" counter outside challenge.ts (the challenge reads runClean)', () => {
    const hit = files.filter((x) => x.f !== 'src/engine/challenge.ts' && /\.tidy\b|tidy: (number|0|\{\})|tidy\[/.test(x.s)).map((x) => x.f);
    expect(hit).toEqual([]);
    const ch = readFileSync('src/engine/challenge.ts', 'utf8');
    expect(ch).toMatch(/export function runNext\(/);
    expect(ch).toMatch(/export function stepDue\(run: PracticeRun/);
  });
  it('every module that climbs a tempo writes the one run and asks the one stepDue or chalDue on it', () => {
    const src = (f: string) => readFileSync(f, 'utf8');
    for (const f of ['src/engine/drills/keyCoach.ts', 'src/engine/drills/coach.ts', 'src/engine/drills/exerciseGroup.ts', 'src/engine/piece/bps.ts']) expect(src(f), f).toMatch(/runNext\(/);
    for (const f of ['src/engine/drills/keyCoach.ts', 'src/engine/piece/bps.ts']) expect(src(f), f).toMatch(/stepDue\(/);
  });
});
