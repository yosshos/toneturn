// Owner 2026-12-20 (sight-reading block): a fresh item (a passage drawn anew for every take) runs as a one-item queue, and
// after a clean take the line said "Clean. That is the list." and the run ended: every passage needed a Play click. At the
// end of its list a fresh item goes on by itself with "Another passage" (handsFree.tsx listTail, read by the Drills run),
// for reading, by ear and reharm alike — the block's own time ends it.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { STAGES } from '../src/engine/improv/stageLadder';
import { catalog, generate } from '../src/engine/drills/generate';
import { RUN_LINES } from '../src/engine/drills/coachPhrases';
import { drawsAnew, isFreshCall, newSalt, withFreshCall } from '../src/storage/freshCall';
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
  // Played run 2026-12-23: an improvisation over one chart said "Clean. Another passage." and the same chart came again
  it('the same music again: once more, never "another passage"; the run still goes on', () => {
    const { tail, passage, same } = listTail(undefined, true, false);
    expect([passage, same]).toEqual([true, true]);
    expect(RUN_LINES.clean(tail)).toEqual(RUN_LINES.onceMore());
    expect(listTail(T('Triads', 'משולשים'), true, false)).toMatchObject({ passage: false, same: false });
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

describe('does the next take show other music (drawsAnew)?', () => {
  const stage = (i: number) => generate({ family: 'k-istage', kind: 'is-stage', hands: 'R', option: i, key: 0, tempo: STAGES[i].tempo[0] } as never);
  it('reading, by ear and reharm items: yes; a plain drill: never fresh', () => {
    for (const fam of ['k-read', 'k-ear', 'k-rbr']) {
      const spec = catalog().flatMap((f) => f.levels.flatMap((l) => l.specs)).find((s) => String(s.family) === fam && !(s as { ear?: unknown }).ear);
      expect(drawsAnew(generate({ ...spec!, key: 0 } as never), generate), fam).toBe(true);
    }
    const plain = catalog().find((f) => f.id === 'scales')!.levels[0].specs[0];
    expect(drawsAnew(generate({ ...plain, key: 0 } as never), generate)).toBe(false);
  });
  it('an improvisation stage: only when its chart, call or feel really changes from take to take', () => {
    let same = 0;
    let ms = 0;
    for (let i = 0; i < STAGES.length; i++) {
      const d = stage(i);
      const t0 = performance.now();
      const said = drawsAnew(d, generate);
      ms = Math.max(ms, performance.now() - t0);
      const seen = new Set(Array.from({ length: 24 }, (_, k) => JSON.stringify({ ...withFreshCall(d, newSalt('run', k), generate), spec: null })));
      if (!said) same++;
      // said "another" only where takes differ; said "once more" where they are one and the same
      if (seen.size === 1) expect(said, STAGES[i].code).toBe(false);
      if (seen.size > 1) expect(said, STAGES[i].code).toBe(true);
    }
    console.log(`drawsAnew: ${same} of ${STAGES.length} stages stay on one chart, at most ${Math.round(ms)} ms`);
    expect(same).toBeGreaterThan(0);
    expect(same).toBeLessThan(STAGES.length);
  });
});

describe('the strip names the tempo of the take that comes', () => {
  it('every hands-free line of a repeat carries its tempo, and the strip\'s Next reads it', () => {
    expect(readFileSync('src/ui/Drills.tsx', 'utf8')).toMatch(/nextAsk\(cur, listAsk\(drill, hf!\.bpm \?\? bpm\)/);
    const drills = readFileSync('src/ui/Drills.tsx', 'utf8');
    // (a line whose next take sets another tempo hands it over)
    for (const l of drills.split('\n').filter((x) => /hfSchedule\(/.test(x) && /setBpm\(/.test(x))) expect(l, l.trim().slice(0, 80)).toMatch(/\bbpm:/);
  });
});

describe('the Drills run reads it', () => {
  const src = readFileSync('src/ui/Drills.tsx', 'utf8');
  it('both hands-free exits of a list (clean, and the move-on) go through the one goNext, never straight to go(i + 1)', () => {
    expect(src).toMatch(/listTail\(nextD\?\.title, isFreshCall\(drill\.spec\), !!nextD \|\| \(!earOver && drawsAnew\(drill, generate\)\)\)/);
    expect(src).toMatch(/hfSchedule\(RUN_LINES\.clean\(nextTx\), true, goNext, \{ \.\.\.\(passage \? \{ bpm \} : \{\}\), \.\.\.saidGoOn\(nextD, passage, same\) \}\)/);
    expect(src).toMatch(/hfSchedule\(same \? retryLine\(ml, \{ from: bpm, to: bpm, grade: rg\?\.grade, almost, gl \}\) : RUN_LINES\.comeBack\(nextTx\), false, goNext, \{ almost, \.\.\.\(passage \? \{ bpm \} : \{\}\), \.\.\.saidGoOn\(nextD, passage, same\) \}\)/);
    expect(src).not.toMatch(/RUN_LINES\.clean\(nextTx\), true, \(\) => go\(i \+ 1, true\)/);
  });
});
