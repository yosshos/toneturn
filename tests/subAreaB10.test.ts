// SPEC-PRACTICE-BY-SUBAREA v2 §10 B10 (content for the empty sub-area × level cells) and B3a (key-session rungs for the
// sub-areas the session could not build). B10: each filled cell's new steps generate sorted, in-range notes in all 12
// keys, sit in the cell they fill, and the known-empty list shrinks by exactly the filled cells. B3a: Solo piano ·
// melody with chords and left hand have a key-session rung at every level they have content; the native Touch / Time
// steps are rungs that group as one candidate a session.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families, shownFamilies } from '../src/engine/drills/plan';
import { generate } from '../src/engine/drills/generate';
import type { DrillSpec } from '../src/engine/drills/types';
import { contentTier } from '../src/engine/contentTier';
import { openKeyRungs, keyLadderPicks } from '../src/engine/drills/keyIndex';
import { rungSubOf, rungLevelOf, TIME_GROUP, TOUCH_GROUP, type SubGates } from '../src/engine/practice/subGate';
import { STEP_SUB, SUB_AREA, SUB_AREAS, type PianoSubId } from '../src/engine/subAreas';
import { KNOWN_EMPTY, stepsOfSub } from '../src/engine/subAreaLevels';
import { PIANO_SUB_RUNGS } from '../src/engine/drills/subRungs';
import { TRANSPOSE_ROWS, TRANSPOSE_STEPS } from '../src/engine/drills/generate';
import { keySet } from '../src/engine/practice/keySets';

const P = families('piano');
const level = (id: string) => P.flatMap((f) => f.levels).find((l) => l.id === id)!;

/** The cells B10 filled → the new steps that fill them (the source of each is in contentTier.ts and the spec §10). */
const FILLED: Record<string, string[]> = {
  'arpeggios@1': ['arpeggios-22'],
  'arpeggios@2': ['arpeggios-23'],
  'articulation@0': ['control-17'],
  'articulation@4': ['control-18'],
  'articulation@7': ['advanced-12'],
  'articulation@8': ['advanced-13'],
  'dynamics@0': ['control-19'],
  'dynamics@1': ['control-20'],
  'dynamics@7': ['control-21'],
  // the transposition ladder (AUDIT-BY-EAR §4.4; coordinator 2026-12-12 after B3b)
  'transpose@1': ['k-ear-17'],
  'transpose@2': ['k-ear-18'],
  'transpose@3': ['k-ear-19'],
  'transpose@5': ['k-ear-20'],
  'transpose@6': ['k-ear-21'],
  'transpose@7': ['k-ear-22'],
  'transpose@8': ['k-ear-23'],
};
/** KNOWN_EMPTY before B10 (0.203.0): 46 cells (45 content gaps + memory@8, a run mode by design). */
const EMPTY_BEFORE = 46;
/** Cells SPEC-PIANO-DEPTH (owner 2026-12-14) filled after B10: tests/pianoDepthCells.test.ts pins their steps. */
// (+ owner 2026-12-22, Touch above Level 4: balance@5–8, dynamics@8)
const LATER_FILLED = ['balance@5', 'balance@6', 'balance@7', 'balance@8', 'dynamics@8', 'hands@1', 'connect@1', 'balance@1', 'balance@2', 'pedal@5', 'pedal@6', 'subdivision@3', 'subdivision@5', 'subdivision@7', 'subdivision@8', 'pulse@0', 'pulse@1', 'pulse@3', 'pulse@5', 'pulse@6', 'pulse@7',
  // AUDIT-PIANO-READY S4 (2026-12-19): the gating cells a tester at Levels 1-4 meets first (articulation@1 is not here: B10 never listed it; the re-tier emptied it and S4 refilled it)
  'articulation@2', 'articulation@3', 'melodic@3', 'harmonic@3', 'harmonic@4', 'pulse@4'];
/** Cells emptied later by an approved decision: the standards cells below (SPEC-LEVELS-BY-COMBINATION R2's articulation@1 is refilled by S4). */
// + the standards sub-area's cells (SPEC-STANDARDS-LIBRARY §14.2: tunes, no drill steps by design)
// (SOLO v0.6 §10.5 V4 emptied Bass L7; the classical left hand's accomp-28 fills it again, 2026-12-18)
const LATER_EMPTIED = [...Array.from({ length: 9 }, (_, l) => `standards@${l}`)];
const ALL12 = Array.from({ length: 12 }, (_, k) => k);

describe('B10: the filled cells', () => {
  for (const [cell, ids] of Object.entries(FILLED))
    it(`${cell}: ${ids.join(', ')} — in the cell, every spec in all 12 keys: sorted, in range, fingered sanely`, () => {
      const [sub, lv] = cell.split('@');
      for (const id of ids) {
        expect(STEP_SUB[id], id).toBe(sub);
        expect(contentTier(id), id).toBe(Number(lv));
        expect(stepsOfSub(sub as PianoSubId, Number(lv))).toContain(id);
        const l = level(id);
        expect(l.keys === 'major' || l.keys === 'minor' || (Array.isArray(l.keys) && new Set(l.keys).size === 12), `${id}: all 12 keys`).toBe(true);
        for (const sp of l.specs)
          for (const key of ALL12) {
            const d = generate({ ...sp, key } as DrillSpec);
            const tag = `${id} ${sp.kind} key ${key}`;
            expect(d.notes.length, tag).toBeGreaterThan(1);
            for (let i = 1; i < d.notes.length; i++) expect(d.notes[i].beat, tag).toBeGreaterThanOrEqual(d.notes[i - 1].beat);
            const wide = (d.spec.octaves ?? 0) >= 3;
            for (const n of d.notes) {
              expect(n.pitch, tag).toBeGreaterThanOrEqual(wide ? 21 : 28);
              expect(n.pitch, tag).toBeLessThanOrEqual(wide ? 104 : 100);
              expect(n.dur, tag).toBeGreaterThan(0);
              if (n.finger !== undefined) expect([1, 2, 3, 4, 5]).toContain(n.finger);
            }
            // the touch goal the step names is the drill's goal
            if (sp.articulation) expect(d.goal.articulation, tag).toBe(sp.articulation);
            if (sp.dynamics) expect(d.goal.dynamics, tag).toBe(sp.dynamics);
          }
      }
    });

  it('the known-empty list drops by exactly the filled cells, and none of them is still listed', () => {
    expect(Object.keys(KNOWN_EMPTY)).toHaveLength(EMPTY_BEFORE - Object.keys(FILLED).length - LATER_FILLED.length + LATER_EMPTIED.length);
    for (const cell of LATER_FILLED) expect(KNOWN_EMPTY[cell], cell).toBeUndefined();
    for (const cell of Object.keys(FILLED)) expect(KNOWN_EMPTY[cell], cell).toBeUndefined();
  });
});

describe('B10: the transposition steps (AUDIT-BY-EAR §4.4)', () => {
  it("each level L has one step; its call has the row's note count (≤ n), the answer is the call moved to the item's key", () => {
    for (let L = 1; L <= 8; L++) {
      const id = TRANSPOSE_STEPS[L - 1];
      expect(contentTier(id), id).toBe(L);
      expect(STEP_SUB[id]).toBe('transpose');
      if (L === 4) continue; // k-ear-8, its own kind
      for (const minor of [false, true])
        for (const key of ALL12) {
          const d = generate({ family: 'k-ear', kind: 'transpose-k', key, hands: 'R', option: L, ...(minor ? { minor: true } : {}) } as DrillSpec);
          // (a rhythm row takes the first n onsets of a fixed rhythm; the shortest rhythm has 7)
          expect(d.notes.length, `${id} ${key}`).toBeLessThanOrEqual(TRANSPOSE_ROWS[L - 1].n);
          expect(d.notes.length, `${id} ${key}`).toBeGreaterThanOrEqual(Math.min(TRANSPOSE_ROWS[L - 1].n, 7));
          // By topic, no source named: in K_T(L) the source is another key of the set, same mode
          const set = keySet('transpose', L, minor ? 'minor' : 'major');
          if (set.includes(key) && set.length > 1) {
            const calls = d.listen!.notes.filter((n) => n.beat >= 4 && n.beat < 4 + (TRANSPOSE_ROWS[L - 1].rhythm ? 8 : TRANSPOSE_ROWS[L - 1].n + 1));
            const shift = (((d.notes[0].pitch - calls[0].midi[0]) % 12) + 12) % 12;
            const src = (((key - shift) % 12) + 12) % 12;
            expect(set, `${id} key ${key}${minor ? 'm' : ''}: source ${src}`).toContain(src);
            expect(src).not.toBe(key);
          }
        }
    }
  });
  // (the fresh slot's L1 take → k-ear-17: tests/keySessionFresh.test.ts)
});

describe('STEP_SUB after B10', () => {
  it('every shown piano step maps to exactly one sub-area (and every mapped step exists)', () => {
    const shown = shownFamilies({ instrument: 'piano' }).flatMap((f) => f.levels.map((l) => l.id));
    expect(new Set(shown).size).toBe(shown.length);
    for (const id of shown) expect(SUB_AREA[STEP_SUB[id]], id).toBeDefined();
    const all = new Set(P.flatMap((f) => f.levels.map((l) => l.id)));
    for (const id of Object.keys(STEP_SUB)) expect(all.has(id), id).toBe(true);
    // one sub-area each: the steps of the sub-areas partition the mapped steps
    const per = SUB_AREAS.flatMap((s) => stepsOfSub(s.id));
    expect(per.length).toBe(Object.keys(STEP_SUB).length);
    expect(new Set(per).size).toBe(per.length);
  });
});

describe('B3a: key-session rungs for the sub-areas the session could not build', () => {
  const gatesAll = (g: number): SubGates => Object.fromEntries(SUB_AREAS.map((s) => [s.id, g])) as SubGates;
  /** The rung levels a sub-area (or group) has in the key session, over both rows and every gate 0–8. */
  const levelsOf = (root: number) => {
    const by: Record<string, Set<number>> = {};
    for (const g of ['major', 'minor'] as const)
      for (let t = 0; t <= 8; t++)
        for (const b of openKeyRungs(P, root, g, t, { instrument: 'piano', gates: gatesAll(t) }).built) (by[rungSubOf(b.rung)] ??= new Set()).add(rungLevelOf(b.rung));
    return by;
  };
  it('SOLO v0.6: Bass L0–L8 but its known-empty L7 (L1 filled by the generated k-lh-19), LH harmony L1–L8, Chord melody L5–L8 in every key; Touch and Time as two groups, Touch from L0', () => {
    for (const root of ALL12) {
      const by = levelsOf(root);
      expect([...(by.bass ?? [])].sort(), `bass, key ${root}`).toEqual([0, 1, 2, 3, 4, 5, 6, 8]);
      expect([...(by.lhharmony ?? [])].sort(), `lhharmony, key ${root}`).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
      expect([...(by.chordmelody ?? [])].sort(), `chordmelody, key ${root}`).toEqual([5, 6, 7, 8]);
      expect(by[TOUCH_GROUP]?.has(0), `touch at L0, key ${root}`).toBe(true);
      // (Time's native steps start at L2: k-rhythm-1 — a content fact, not a gate)
      expect(Math.min(...(by[TIME_GROUP] ?? [99])), `time's first rung, key ${root}`).toBe(2);
      for (const s of SUB_AREAS) if (s.keyKind === 'free') expect(by[s.id], `${s.id} never its own group`).toBeUndefined();
    }
  }, 120000);
  it('every B3a rung names a 12-key level at its content tier, in the sub-area it is meant for', () => {
    for (const [id, block] of PIANO_SUB_RUNGS) {
      const l = level(id);
      expect(l, id).toBeDefined();
      expect(contentTier(id), id).not.toBeNull();
      expect(l.keys === 'major' || l.keys === 'minor' || (Array.isArray(l.keys) && new Set(l.keys).size === 12), id).toBe(true);
      const sub = STEP_SUB[id];
      expect(block === 'D' ? SUB_AREA[sub].keyKind === 'free' : block === 'B' ? sub === 'arpeggios' : SUB_AREA[sub].area === 'solo', `${id} (${sub})`).toBe(true);
    }
  });
  it('a session takes at most one Touch candidate and one Time candidate (BYKEY-AUDIT G2: two groups of their own)', () => {
    for (const t of [0, 2, 4, 7])
      for (const g of ['major', 'minor'] as const) {
        const p = keyLadderPicks(P, 0, g, t, {}, { instrument: 'piano', gates: gatesAll(t), now: Date.parse('2026-12-01T09:00:00') })!;
        for (const grp of [TOUCH_GROUP, TIME_GROUP]) {
          expect(p.chosenR.filter((x) => x.sub === grp).length, `T${t} ${g} ${grp}`).toBeLessThanOrEqual(1);
          // (Time's rhythm steps run in major rows from L2: the minor row has none yet)
          if (grp === TOUCH_GROUP || (t >= 2 && g === 'major')) expect(p.chosenR.some((x) => x.sub === grp), `T${t} ${g}: one ${grp} candidate`).toBe(true);
        }
      }
  });
});
