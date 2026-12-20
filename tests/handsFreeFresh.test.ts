// Owner 2026-12-20 (sight-reading block): a fresh item (a passage drawn anew for every take) runs as a one-item queue, and
// after a clean take the line said "Clean. That is the list." and the run ended: every passage needed a Play click. At the
// end of its list a fresh item goes on by itself with "Another passage" (handsFree.tsx listTail, read by the Drills run),
// for reading, by ear and reharm alike — the block's own time ends it.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { catalog, generate } from '../src/engine/drills/generate';
import { RUN_LINES } from '../src/engine/drills/coachPhrases';
import { isFreshCall, newSalt, withFreshCall } from '../src/storage/freshCall';
import { listTail } from '../src/ui/handsFree';

const T = (en: string, he: string) => ({ en, he });

describe('listTail: what a list run goes on to', () => {
  it('a fresh item with no next item: another passage, and no "that is the list"', () => {
    const { tail, passage } = listTail(undefined, true);
    expect(passage).toBe(true);
    const line = RUN_LINES.clean(tail);
    expect(line.en).toBe('Clean. Another passage.');
    expect(line.he).toBe('נקי. קטע נוסף.');
    expect(line.en).not.toMatch(/the list/);
    expect(line.he).not.toMatch(/לרשימה/);
    expect(RUN_LINES.comeBack(tail).en).toMatch(/Another passage/);
  });
  it('a plain one-item list still ends: that is the list', () => {
    const { tail, passage } = listTail(undefined, false);
    expect(passage).toBe(false);
    expect(RUN_LINES.clean(tail).en).toBe('Clean. That is the list.');
  });
  it('a next item wins, fresh or not', () => {
    for (const fresh of [true, false]) {
      const { tail, passage } = listTail(T('Triads', 'משולשים'), fresh);
      expect(passage).toBe(false);
      expect(RUN_LINES.clean(tail).en).toBe('Clean. Now: Triads.');
    }
  });
});

describe('the run: a fresh one-item queue draws a new passage for the next take', () => {
  const FAMS = ['k-read', 'k-ear', 'k-rbr'];
  for (const fam of FAMS) {
    it(`${fam}: fresh by the run's own test, and the next take's salt gives another passage`, () => {
      const spec = catalog().flatMap((f) => f.levels.flatMap((l) => l.specs)).find((s) => String(s.family) === fam && !(s as { ear?: unknown }).ear);
      expect(spec, fam).toBeTruthy();
      const base = generate({ ...spec!, key: 0 } as never);
      expect(isFreshCall(base.spec)).toBe(true);
      const a = withFreshCall(base, newSalt('run', 1), generate);
      const b = withFreshCall(base, newSalt('run', 2), generate);
      expect(a.spec.salt).not.toBe(b.spec.salt);
      expect(a.itemId).toBe(b.itemId);
    });
  }
});

describe('the Drills run reads it', () => {
  const src = readFileSync('src/ui/Drills.tsx', 'utf8');
  it('both hands-free exits of a list (clean, and the move-on) go through the one goNext, never straight to go(i + 1)', () => {
    expect(src).toMatch(/listTail\(nextD\?\.title, isFreshCall\(drill\.spec\)\)/);
    expect(src).toMatch(/hfSchedule\(RUN_LINES\.clean\(nextTx\), true, goNext\)/);
    expect(src).toMatch(/hfSchedule\(RUN_LINES\.comeBack\(nextTx\), false, goNext\)/);
    expect(src).not.toMatch(/RUN_LINES\.clean\(nextTx\), true, \(\) => go\(i \+ 1, true\)/);
  });
});
