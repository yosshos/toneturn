// SPEC-IMPROV-FOLD Appendix A.2 (leftovers, owner-approved 2026-12-22): every improvisation challenge valid on the piano is
// served by the ONE stage take (its rules as the stage's own cards or constraint rows), enters at its level, gates on
// learned through known.ts (a parent scale counts), never blocks an advanced player; the studio's rule layer is gone.
import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { CHALLENGES } from '../src/engine/improv/challenges';
import { PIANO_INVALID, challengeLevel, challengeOn, challengeStageTake, pianoValid, ruleScale } from '../src/engine/improv/challengeTake';
import { CONSTRAINTS, constraintsFor } from '../src/engine/drills/variationAxes';
import { IMPROV_LEVELS } from '../src/engine/charts';
import { RULE_CARDS } from '../src/engine/ruleCards';
import { known, knownLearner } from '../src/engine/known';
import type { ItemState } from '../src/engine/drills/types';

const full = { acquired: () => true, inputs: { midi: true, velCal: true, tf: 'ok' as const, tfHad: true } };
/** Where a challenge is served: the first ladder chart, else blues in F or Autumn Leaves (a minor tune). */
function servedAt(id: string, o: Parameters<typeof challengeOn>[3] = full): string | null {
  const ch = CHALLENGES.find((c) => c.id === id)!;
  for (const L of IMPROV_LEVELS) if (challengeOn(ch, 'lv', String(L.n), o)) return `lv:${L.n}`;
  for (const s of ['blues-f', 'autumn']) if (challengeOn(ch, 'std', s, o)) return `std:${s}`;
  return null;
}
const rulesOf = (d: NonNullable<ReturnType<typeof challengeStageTake>>) => new Set([...(d.goal.improv?.cards ?? []), ...(d.goal.stage?.constraints ?? []).map((c) => c.card)]);

describe('every challenge valid on the piano is served by the stage take', () => {
  it('95 of 99 are served; the 4 the piano cannot grade are listed with a reason', () => {
    const invalid = CHALLENGES.filter((c) => !pianoValid(c)).map((c) => c.id);
    expect(invalid).toEqual(['bass-roots-solo', 'one-string-solo', 'octave-line', 'double-stop-line']);
    for (const r of Object.keys(PIANO_INVALID)) expect(PIANO_INVALID[r].en.length && PIANO_INVALID[r].he.length, r).toBeTruthy();
    const notServed = CHALLENGES.filter((c) => pianoValid(c) && !servedAt(c.id)).map((c) => c.id);
    expect(notServed).toEqual([]);
  });
  it('the served take carries every rule of the challenge (own card or constraint)', () => {
    for (const id of ['bebop-test', 'arpeggio-architect', 'enclose-ba', 'clave-ponche', 'three-note-bebop']) {
      const at = servedAt(id)!;
      const [src, x] = at.split(':') as ['lv' | 'std', string];
      const d = challengeStageTake(`rules:${id}@${src}:${x}`, full)!;
      const ch = CHALLENGES.find((c) => c.id === id)!;
      for (const r of ch.rules) expect(rulesOf(d).has(r), `${id} ${r}`).toBe(true);
    }
  });
  it('every challenge rule is a rule card; every studio-only rule is a challenge row (never drawn by the rotation)', () => {
    for (const c of CHALLENGES) for (const r of c.rules) expect(RULE_CARDS[r], `${c.id} ${r}`).toBeTruthy();
    const rows = CONSTRAINTS.filter((c) => c.challenge);
    expect(rows.length).toBeGreaterThan(60);
    for (let L = 0; L <= 8; L++) {
      const open = constraintsFor({ level: L, colour: [{}] }, { harris: false, licks: true, acquired: true, midi: true, velCal: true, tf: 'ok', tfHad: true });
      expect(open.some((c) => c.challenge), `L${L}`).toBe(false);
    }
  });
});

describe('a challenge enters at its level, gates on learned, never blocks an advanced player', () => {
  it('its level is at least its own and every rule row’s', () => {
    for (const c of CHALLENGES) {
      expect(challengeLevel(c)).toBeGreaterThanOrEqual(c.level);
      for (const r of c.rules) expect(challengeLevel(c)).toBeGreaterThanOrEqual(CONSTRAINTS.find((x) => x.card === r)?.from ?? 0);
    }
  });
  it('a level-5 challenge is not served on a Level 1 chart, unless the learner’s known lines level reaches it', () => {
    const ch = CHALLENGES.find((c) => c.id === 'bebop-test')!;
    expect(challengeLevel(ch)).toBe(5);
    expect(challengeOn(ch, 'lv', '1', full)).toBeNull();
    const adv = knownLearner({}, { placed: { lines: 8, scales: 8 }, practice: {} });
    const d = challengeOn(ch, 'lv', '1', { ...full, learner: adv });
    expect(d).not.toBeNull();
    for (const r of ch.rules) expect(rulesOf(d!).has(r), r).toBe(true);
  });
  it('a rule that needs a scale waits for it; a parent scale counts (the altered scale by its melodic minor)', () => {
    const ch = CHALLENGES.find((c) => c.id === 'altered-colours')!;
    const none = knownLearner({}, { placed: { lines: 8 }, practice: {} });
    expect(challengeOn(ch, 'lv', '5', { ...full, learner: none })).toBeNull();
    const s = ruleScale('mm-alt', 0, true)!;
    expect(s).toEqual({ root: 7, minor: true, mode: 'altered' });
    // the altered scale on G is a mode of A♭ melodic minor: an acquired A♭ minor scale item opens it
    const items = { 'scales:x:8:0:m': { itemId: 'scales:x:8:0:m', family: 'scales', key: 8, acq: 1 } as unknown as ItemState };
    const l = knownLearner(items, { placed: { lines: 8 }, practice: {} });
    expect(known({ kind: 'scale', root: 7, minor: true, mode: 'altered' }, l).known).toBe(true);
    expect(challengeOn(ch, 'lv', '5', { ...full, learner: l })).not.toBeNull();
  });
});

describe('the studio rule layer is gone (grep proof)', () => {
  it('no improvRules.ts, no import of it, no RULE_NAME / ruleCheck / familyOf of the studio', () => {
    expect(existsSync('src/engine/improvRules.ts')).toBe(false);
    const files: string[] = [];
    const walk = (d: string) => {
      for (const f of readdirSync(d)) {
        const p = join(d, f);
        if (statSync(p).isDirectory()) walk(p);
        else if (/\.tsx?$/.test(f)) files.push(p);
      }
    };
    walk('src');
    for (const f of files) {
      const t = readFileSync(f, 'utf8');
      expect(/improvRules['"]/.test(t), f).toBe(false);
      expect(/\bRULE_NAME\b|\bOLD_RULE_NAME\b|\bisCardRule\b|\bchallengeOf\b/.test(t), f).toBe(false);
    }
  });
});
