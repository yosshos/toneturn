// SPEC-REPERTOIRE-READING P4 principle sweep — over EVERY figure kind and EVERY library piece, not one example:
//   • each figure kind credits its own family on its own axis, lightly: transfer cells alone never make a rank;
//   • each figure kind links to a real drill level of that same family (the reverse link);
//   • every library piece's links are valid (a real level, a key 0–11, bars inside the piece);
//   • one path: only engine/library/transfer.ts mints transfer ids, and only repertoireArea.transferPasses feeds them
//     to the rank (every take kind — a full run, a section, a spot-fix run — enters through the piece log there).
//   TZ=UTC npx vitest run tests/p4Sweep.test.ts
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { FIGURE_TAGS, type Figure } from '../src/engine/piece/passageFigures';
import { drillReach, FIGURE_DRILL, FIGURE_LINE, figureLine, GUITAR_LINE, lineFirst, pieceDrillLinks, type DrillReach, type PieceLink } from '../src/engine/piece/drillLink';
import { contentTier } from '../src/engine/contentTier';
import { LIBRARY_META } from '../src/content/classicalLibrary';
import { figuresOfLibrary } from '../src/engine/library/techSpans';
import { passageTransfers, xferFamily } from '../src/engine/library/transfer';
import { axisRankStageA, type AxisExercise, type AxisPass } from '../src/engine/axisRank';
import { axisOfFamily } from '../src/engine/axes';
import { techLevel } from '../src/engine/ladderFacts';
import { familyOfLevel } from '../src/engine/techniqueAreas';
import { TAG_FAMILY } from '../src/engine/library/schema';
import { TECH_SPANS } from '../src/content/library/techSpans';
import { decodeRows, figureOfRow } from '../src/engine/library/techSpans';
import { PIECE_FACTS } from '../src/content/library/pieceFacts';

const fig = (tag: (typeof FIGURE_TAGS)[number], key: number): Figure => ({ from: 0, to: 3, hand: 'R', tag, family: TAG_FAMILY[tag]!, nps: 4, key, minor: false, tier: 3, conf: 1 });

describe('every figure kind', () => {
  it.each(FIGURE_TAGS)('%s: credits its own family on a keys axis, never a rank by itself', (tag) => {
    const passes: AxisPass[] = [];
    for (let k = 0; k < 12; k++) passes.push(...passageTransfers([fig(tag, k)], [{ at: `2026-12-0${(k % 9) + 1}T10:00:00Z`, from: 0, to: 7, u: 1, clean: true }]));
    expect(passes.length, tag).toBeGreaterThan(0);
    for (const p of passes) {
      expect(p.transfer).toBe(true);
      expect(xferFamily(p.exerciseId)).toBe(TAG_FAMILY[tag]);
    }
    expect(axisOfFamily('keys', TAG_FAMILY[tag]!), tag).toBeTruthy();
    const ex: AxisExercise[] = [1, 2, 3, 4].map((i) => ({ id: `d-${i}`, tier: 1, available: true, keys: 12 }));
    const tiers = new Set(passes.map((p) => p.tier));
    for (const t of tiers) {
      const r = axisRankStageA({ exercises: ex.map((e) => ({ ...e, tier: t })), passes, rankHW: null, placedTier: null, courseTop: 8, started: true });
      expect(r.rank, `${tag} tier ${t}`).toBeNull();
    }
  });
  it.each(FIGURE_TAGS)('%s: links to a real drill level of its own family, a stage of its own line', (tag) => {
    const [l] = pieceDrillLinks({ done: false, trouble: {} } as never, [fig(tag, 2)]);
    expect(techLevel(l.levelId)).toBeTruthy();
    expect(familyOfLevel(l.levelId)).toBe(TAG_FAMILY[tag]);
    expect(FIGURE_LINE[tag].major).toContain(l.levelId);
    expect(FIGURE_DRILL[tag]).toBe(FIGURE_LINE[tag].major[0]);
  });
  it.each(FIGURE_TAGS)('%s: every line stage is a real level of the figure’s own family (major and minor, piano and guitar)', (tag) => {
    for (const line of [FIGURE_LINE[tag], GUITAR_LINE[tag]]) {
      for (const id of [...(line?.major ?? []), ...(line?.minor ?? [])]) {
        expect(techLevel(id), `${tag} ${id}`).toBeTruthy();
        expect(contentTier(id), `${tag} ${id}`).not.toBeNull();
        if (line === FIGURE_LINE[tag]) expect(familyOfLevel(id), `${tag} ${id}`).toBe(TAG_FAMILY[tag]);
      }
    }
  });
  it.each(FIGURE_TAGS)('%s: at every tier 0–8 and mode the stage is the closest at or below the tier (none that low: the lowest)', (tag) => {
    for (const minor of [false, true])
      for (let t = 0; t <= 8; t++) {
        const [l] = pieceDrillLinks({ done: false, trouble: {} } as never, [{ ...fig(tag, 4), minor, tier: t }]);
        expectClosest(l, 'piano');
      }
  });
});

/** The link's stage is the closest of its line at or below the passage's tier (none that low: the line's lowest). */
function expectClosest(l: PieceLink, inst: 'piano' | 'guitar', what = ''): void {
  const line = figureLine(l.tag, inst, l.minor, l.tier, l.key);
  const st = line.find((s) => s.id === l.levelId);
  expect(st, `${what} ${l.tag} T${l.tier} → ${l.levelId} not in its line`).toBeTruthy();
  const below = line.filter((s) => s.tier <= l.tier);
  if (below.length) {
    expect(st!.tier, `${what} ${l.tag} T${l.tier} → ${l.levelId} above the passage`).toBeLessThanOrEqual(l.tier);
    expect(Math.max(...below.map((s) => s.tier)), `${what} ${l.tag} T${l.tier} → ${l.levelId} not the closest`).toBe(st!.tier);
  } else expect(st!.tier, `${what} ${l.tag} T${l.tier} → ${l.levelId} not the lowest`).toBe(Math.min(...line.map((s) => s.tier)));
  expect(l.stages[0], what).toBe(l.levelId);
}

describe('every library piece', () => {
  it('its links are valid: a real level, a key 0–11, bars inside the piece', () => {
    let n = 0;
    for (const [id, enc] of Object.entries(TECH_SPANS)) {
      const bars = PIECE_FACTS[id]?.b;
      const figs = decodeRows(enc).map((r) => figureOfRow(r, 'piano')).filter((f): f is Figure => !!f);
      for (const l of pieceDrillLinks({ done: false, trouble: {} } as never, figs)) {
        n++;
        expect(techLevel(l.levelId), `${id} ${l.levelId}`).toBeTruthy();
        expect(l.key >= 0 && l.key < 12, id).toBe(true);
        expect(l.from <= l.to, id).toBe(true);
        if (bars) expect(l.to < bars, `${id} ${l.to}/${bars}`).toBe(true);
      }
    }
    expect(n).toBeGreaterThan(1000);
  });
  // every library item as the piece page reads it (figuresOfLibrary: the checked spans over the detector's)
  const libraryFigs = (inst: 'piano' | 'guitar') =>
    LIBRARY_META.filter((m) => TECH_SPANS[m.id] && (m.instrument === 'guitar') === (inst === 'guitar')).map((m) => [m.id, figuresOfLibrary(m)] as const);
  it('every link opens the closest stage of its line at or below the passage’s tier, in its mode and key', () => {
    let n = 0;
    for (const inst of ['piano', 'guitar'] as const)
      for (const [id, figs] of libraryFigs(inst))
        for (const l of pieceDrillLinks({ done: false, trouble: {} } as never, figs, { instrument: inst })) {
          n++;
          expectClosest(l, inst, id);
          const lv = techLevel(l.levelId)!;
          if (Array.isArray(lv.keys)) expect(lv.keys.map((k) => ((k % 12) + 12) % 12), `${id} ${l.levelId} key ${l.key}`).toContain(l.key);
        }
    expect(n).toBeGreaterThan(1000);
  });
  it('never past the learner’s gate: the stage is reached (the hub’s level of the family, the offer gate), else the family’s current stage', () => {
    const learners: [string, Partial<Record<string, number>>][] = [
      ['fresh', {}],
      ['mid', { scales: 8, arpeggios: 3, accomp: 1, fingers: 4, advanced: 1, 'k-indep': 2, control: 1, 'g-scales': 4, 'g-arps': 2 }],
      ['far', { scales: 40, arpeggios: 21, accomp: 18, fingers: 18, advanced: 11, 'k-indep': 13, control: 16, 'g-scales': 21, 'g-arps': 7 }],
    ];
    let down = 0;
    for (const [who, starts] of learners)
      for (const inst of ['piano', 'guitar'] as const) {
        const reach = drillReach({}, 'fifths-up', starts);
        for (const [id, figs] of libraryFigs(inst).slice(0, 60))
          for (const l of pieceDrillLinks({ done: false, trouble: {} } as never, figs, { instrument: inst, reach })) {
            const free = pieceDrillLinks({ done: false, trouble: {} } as never, [figs.find((f) => f.from === l.from && f.tag === l.tag && f.key === l.key)!], { instrument: inst })[0];
            const first = lineFirst(figureLine(l.tag, inst, l.minor, l.tier, l.key))!;
            const ok = reach.reached(l.levelId, l.key) || (l.levelId === first.id && reach.offered(first.id, l.key)) || l.levelId === reach.current(l.family);
            expect(ok, `${who} ${id} ${l.tag} T${l.tier} → ${l.levelId}`).toBe(true);
            const at = l.stages.indexOf(l.levelId);
            if (at >= 0 && reach.reached(l.levelId, l.key)) {
              // a reached stage of the line: the closest reached one at or below the passage's stage
              for (const s of l.stages.slice(0, at)) expect(reach.reached(s, l.key), `${who} ${id} ${s} skipped`).toBe(false);
            } else {
              // no stage of the line reached: the figure's own first stage when the gate offers it (the label and the drill
              // match), only else the family's current stage
              expect(l.levelId, `${who} ${id} ${l.tag}`).toBe(reach.offered(first.id, l.key) ? first.id : reach.current(l.family));
              for (const s of l.stages) expect(reach.reached(s, l.key), `${who} ${id} ${s} reached but not opened`).toBe(false);
            }
            if (l.levelId !== free.levelId) down++;
          }
      }
    // the gate really holds some back (a fresh learner is far below Level 7 passages)
    expect(down).toBeGreaterThan(0);
  });
  it('a fresh learner: every link opens a stage of its own figure (a Leaps link never opens octave scales), the gate allowing', () => {
    const reach = drillReach({}, 'fifths-up', {});
    let n = 0;
    for (const inst of ['piano', 'guitar'] as const)
      for (const [id, figs] of libraryFigs(inst))
        for (const l of pieceDrillLinks({ done: false, trouble: {} } as never, figs, { instrument: inst, reach })) {
          const line = figureLine(l.tag, inst, l.minor, l.tier, l.key);
          if (line.some((s) => s.id === l.levelId)) {
            n++;
            expect(reach.reached(l.levelId, l.key) || reach.offered(l.levelId, l.key) || l.levelId === reach.current(l.family), `${id} ${l.tag} → ${l.levelId} past the gate`).toBe(true);
          } else {
            // off the figure only when the gate holds the figure's first stage back: then the family's current stage
            expect(reach.offered(lineFirst(line)!.id, l.key), `${id} ${l.tag} → ${l.levelId}`).toBe(false);
            expect(l.levelId, id).toBe(reach.current(l.family));
          }
        }
    expect(n).toBeGreaterThan(1000);
    // K. 545 i: its leaps open the leaps stage, not Scales in octaves
    const k545 = libraryFigs('piano').find(([id]) => id === 'mozart-545-i')![1];
    for (const l of pieceDrillLinks({ done: false, trouble: {} } as never, k545, { reach }).filter((x) => x.tag === 'leaps')) expect(FIGURE_LINE.leaps.major).toContain(l.levelId);
  });
  it('a learner who has reached every stage opens the passage’s own stage; one the gate offers nothing, the family’s current stage', () => {
    const all: DrillReach = { reached: () => true, offered: () => true, current: () => 'x' };
    const none: DrillReach = { reached: () => false, offered: () => false, current: (f) => `${f}-cur` };
    for (const inst of ['piano', 'guitar'] as const)
      for (const [id, figs] of libraryFigs(inst)) {
        const free = pieceDrillLinks({ done: false, trouble: {} } as never, figs, { instrument: inst });
        expect(pieceDrillLinks({ done: false, trouble: {} } as never, figs, { instrument: inst, reach: all }).map((l) => l.levelId), id).toEqual(free.map((l) => l.levelId));
        for (const l of pieceDrillLinks({ done: false, trouble: {} } as never, figs, { instrument: inst, reach: none })) expect(l.levelId, id).toBe(`${l.family}-cur`);
      }
  });
});

describe('one path into the rank', () => {
  const files = (d: string): string[] => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? files(join(d, f)) : /\.tsx?$/.test(f) ? [join(d, f)] : []));
  const src = files('src').map((f) => [f.replace(/\\/g, '/'), readFileSync(f, 'utf8')] as const);
  it('only engine/library/transfer.ts mints transfer ids', () => {
    const minters = src.filter(([, s]) => /`xfer:\$\{|'xfer:'\s*\+|\$\{XFER_PREFIX\}|\bxferId\(/.test(s.replace(/\/\/.*$/gm, ''))).map(([f]) => f);
    expect(minters).toEqual(['src/engine/library/transfer.ts']);
  });
  it('only repertoireArea.transferPasses calls passageTransfers', () => {
    const callers = src.filter(([f, s]) => f !== 'src/engine/library/transfer.ts' && /\bpassageTransfers\(/.test(s)).map(([f]) => f);
    expect(callers).toEqual(['src/engine/repertoireArea.ts']);
  });
});
