// SPEC-IMPROV-FOLD §9 tests 1, 5, 6 and the Q7 one-ladder check (owner 2026-12-20). The studio's check computation
// (ImprovCheck.start, deleted in the fold) is replayed here line by line as the reference: an engine take over the same
// chart, key and notes must give the identical improvLog entry, rating event, XP and mode × function stats.
import { isModalTask } from '../src/engine/verdict/keyTable';
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import '../src/engine/topics';
import { IMPROV_LEVELS, parseChart } from '../src/engine/charts';
import { addBlockRoundTake, BLOCK_TIER, blockEntry, blockRoundItems, blockTierOf, chartInKey, heldOutKeys, openBlockRound, practiceKey, type BlockTakeIn, type ImprovLogEntry } from '../src/engine/improvEvidence';
import { buildRotationSheet, gradeRotation, improvTake } from '../src/engine/rotationSheet';
import type { ModeStats } from '../src/engine/rotation';
import { chartTake, roundBpm } from '../src/engine/improv/blockAdapter';
import { chartBlockKey, chartRules, chartStage, chartTakeSpec, CHART_KIND } from '../src/engine/improv/stageGen';
import { capturedNotes } from '../src/engine/improv/stageMeasure';
import { generate } from '../src/engine/drills/generate';
import { roundPasses } from '../src/engine/promotion';
import { ladderSnapshot, type LadderSnapshot } from './helpers/improvLadderSim';
import { STAGES } from '../src/engine/improv/stageLadder';

const AT = '2026-12-20T10:00:00.000Z';
const NOW = Date.parse(AT);

/** A recorded take: chord tones on every beat (eighths), seeded, a little late and early as a player is. */
function recorded(n: number, key: number, choruses: number, seed: number): { beat: number; midi: number; dur: number }[] {
  const p = parseChart(chartInKey(n, key));
  const out: { beat: number; midi: number; dur: number }[] = [];
  let x = seed;
  const r = () => ((x = (x * 1103515245 + 12345) % 2147483648) / 2147483648);
  for (let b = 0; b < p.bars * 4 * choruses; b += 0.5) {
    const bar = Math.floor(b / 4) % p.bars;
    const ch = [...p.chords].reverse().find((c) => c.bar <= bar) ?? p.chords[0];
    const iv = ch.iv[Math.floor(r() * ch.iv.length)];
    if (r() < 0.12) continue;
    out.push({ beat: b + (r() - 0.5) * 0.08, midi: 60 + ((ch.root + iv) % 12) + (r() < 0.2 ? 1 : 0), dur: 0.4 });
  }
  return out;
}

/** The studio's check take, as ImprovCheck.start computed it (the reference the fold must reproduce). */
function studioCheck(n: number, key: number, notes: { beat: number; midi: number; dur: number }[], stats: ModeStats, tier: 1 | 2 | 3 | 4 | 5, rid?: string) {
  const L = IMPROV_LEVELS.find((l) => l.n === n)!;
  const text = chartInKey(n, key);
  const meter = L.style === 'waltz' ? 3 : 4;
  const bpm = Math.min(L.bpm, tier === 1 ? 92 : tier === 2 ? 104 : 116);
  const p = parseChart(text, meter);
  const sheet = buildRotationSheet(p, { tier, stats, meter, choruses: 1, modal: isModalTask(`c${n}`) });
  const total = p.bars * meter;
  const inTake = notes.filter((x) => x.beat >= -0.25 && x.beat <= total);
  const g = sheet ? gradeRotation(sheet, inTake, stats, AT) : null;
  const score = g?.score ?? 0;
  const block: BlockTakeIn = { mode: 'check', course: 'keys', level: n, key, notes: inTake.map((x) => ({ beat: x.beat, midi: x.midi, dur: x.dur })), bpm, bars: p.bars, score, midi: true, ...(rid ? { rid } : {}), ...(g ? { modes: g.key } : {}) };
  return { ...improvTake('rotation', { score, notes: inTake.length, tier: blockTierOf(n) ?? 1, bpm, stats: g?.stats, at: AT }), block };
}

describe('test 1: the take adapter reproduces the studio entry exactly', () => {
  const stats: ModeStats = {};
  it('every ladder chart, three keys, three seeds: the same block take, improvLog entry, rating event, XP and stats', () => {
    let n0 = 0;
    for (const L of IMPROV_LEVELS)
      for (const key of heldOutKeys(L.n))
        for (const seed of [1, 7, 42]) {
          const notes = recorded(L.n, key, 1, seed + L.n);
          const ref = studioCheck(L.n, key, notes, stats, 2, 'rid-1');
          const got = chartTake({ course: 'keys', n: L.n, key, notes, bpm: roundBpm(L.n, 2), choruses: 1, midi: true, tier: 2, stats, rid: 'rid-1', at: AT });
          expect(got.block).toEqual(ref.block);
          expect(got.event).toEqual(ref.event);
          expect(got.xp).toBe(ref.xp);
          expect(got.stats).toEqual(ref.stats);
          const log: ImprovLogEntry[] = [];
          expect(blockEntry(got.block, log, NOW)).toEqual(blockEntry(ref.block, log, NOW));
          n0++;
        }
    expect(n0).toBe(IMPROV_LEVELS.length * 9);
  });
  it('the engine capture gives the adapter the studio beats: a generated chart take, its played notes captured, the same entry', () => {
    for (const L of IMPROV_LEVELS) {
      const key = heldOutKeys(L.n)[0];
      const bpm = roundBpm(L.n, 2);
      const d = generate(chartTakeSpec(L.n, key, { tempo: bpm }));
      expect(d.spec.kind).toBe(CHART_KIND);
      const g = d.goal.stage!;
      expect(g.block).toEqual({ n: L.n, key, rules: chartRules(L.n), choruses: chartStage(L.n)!.choruses });
      const notes = recorded(L.n, key, 1, 3);
      const beatMs = 60000 / bpm;
      const played = notes.map((x) => ({ pitch: x.midi, on: x.beat * beatMs, off: (x.beat + x.dur) * beatMs, vel: 70 }));
      const cap = capturedNotes(g, bpm, played);
      const got = chartTake({ course: 'keys', n: L.n, key, notes: cap.map((c) => ({ beat: c.beat, midi: c.midi, dur: c.dur })), bpm, choruses: 1, midi: true, tier: 2, stats: {}, rid: 'r', at: AT });
      const ref = studioCheck(L.n, key, notes, {}, 2, 'r');
      const a = blockEntry(got.block, [], NOW)!;
      const b = blockEntry(ref.block, [], NOW)!;
      // the beats pass through ms and back (as the studio's clock did): every field equal, the score to float precision
      expect({ ...a, score: 0 }).toEqual({ ...b, score: 0 });
      expect(a.score).toBeCloseTo(b.score, 12);
      expect(a.lineKey).toBe(b.lineKey);
      expect(got.event.score ?? 0).toBeCloseTo(ref.event.score ?? 0, 9);
    }
  });
  it('a practice take is a rotation block take in a practice key (never a held-out key)', () => {
    for (const L of IMPROV_LEVELS)
      for (let k = 0; k < 12; k++) {
        const pk = practiceKey(L.n, k);
        expect(heldOutKeys(L.n)).not.toContain(pk);
        const t = chartTake({ course: 'keys', n: L.n, key: pk, notes: recorded(L.n, pk, 1, k), bpm: L.bpm, choruses: 1, midi: true, tier: 1, stats: {}, at: AT });
        expect(t.block.mode).toBe('rotation');
        expect(t.block.rid).toBeUndefined();
      }
  });
});

describe('the chart takes are the one engine: each chart in every key plays its own changes', () => {
  it('the stage form of a chart take is the chart in its key, at its ladder level, the band comping', () => {
    for (const L of IMPROV_LEVELS)
      for (let key = 0; key < 12; key++) {
        const d = generate(chartTakeSpec(L.n, key));
        const st = chartStage(L.n)!;
        expect(st.level).toBe(L.level);
        expect(d.goal.stage!.level).toBe(L.level);
        expect(chartBlockKey(L.n, d.spec.key)).toBe(key);
        const meter = L.style === 'waltz' ? 3 : 4;
        const want = parseChart(chartInKey(L.n, key), meter);
        const spans = d.goal.improv!.spans;
        const firstChorus = spans.filter((s) => s.at < want.bars * meter - 1e-6);
        expect(firstChorus.map((s) => [s.root, s.iv.join()])).toEqual(want.chords.map((c) => [c.root, c.iv.join()]));
        // no left-hand part: the band comps (as in the studio's check)
        expect(d.notes.length).toBe(0);
      }
  });
});

describe('test 5: the mode × function stats are fed by engine takes', () => {
  it('a chart take returns the stats the rotation picks from, updated by the take', () => {
    const t = chartTake({ course: 'keys', n: 4, key: 2, notes: recorded(4, 2, 2, 5), bpm: 116, choruses: 2, midi: true, tier: 3, stats: {}, at: AT });
    expect(t.stats).toBeDefined();
    expect(Object.keys(t.stats!).length).toBeGreaterThan(0);
  });
});

describe('test 6: the round runs as engine takes; its result equals the studio check on the same takes', () => {
  it('3 held-out items, each an engine take; roundPasses of the adapter entries = of the studio entries', () => {
    // the levels with a chart of their own (Levels 2 and 6 have none: their round is cold-takes, 2026-12-21)
    for (const t of [3, 4, 5, 7, 8]) {
      const items = blockRoundItems(t, [], [], NOW);
      expect(items).toHaveLength(3);
      for (const it0 of items) expect(heldOutKeys(it0.level)).toContain(it0.key);
      for (const seed of [1, 2, 3]) {
        let ra = openBlockRound('keys', t, items, 'dev', NOW);
        let rb = ra;
        items.forEach((x, i) => {
          const notes = recorded(x.level, x.key, 1, seed * 10 + i);
          const a = blockEntry(chartTake({ course: 'keys', n: x.level, key: x.key, notes, bpm: roundBpm(x.level, 2), choruses: 1, midi: true, tier: 2, stats: {}, rid: ra.id, at: AT }).block, [], NOW + i)!;
          const b = blockEntry(studioCheck(x.level, x.key, notes, {}, 2, ra.id).block, [], NOW + i)!;
          expect(a).toEqual(b);
          ra = addBlockRoundTake(ra, a);
          rb = addBlockRoundTake(rb, b);
        });
        expect(ra.status).toBe(rb.status);
        expect(roundPasses('unseen-blocks', ra.takes)).toBe(roundPasses('unseen-blocks', rb.takes));
      }
    }
  });
});

describe('Q7: one ladder; no learner\'s shown level drops (sim on the stored improvLog shapes)', () => {
  // baseline re-taken 2026-12-21 (owner: the stage is the source of truth): five charts moved to their stage twin's level,
  // so the block passes, tiers, rounds per tier and studio level follow it; the ranks of the 400 learners did not move
  const before = JSON.parse(readFileSync('tests/fixtures/improvLadderBaseline.json', 'utf8')) as LadderSnapshot;
  const after = ladderSnapshot();
  it('a chart stands at the Level of its stage twin (owner 2026-12-21: the stage is the source of truth)', () => {
    // chart id -> the stage of the same form; charts 2, 8, 10, 11 and 14 have no stage of their own form
    // and are not bound here
    const twin: Record<string, string> = { 'vamp-dorian': '1a', blues: '4a', 'two-five-one': '3d', 'minor-two-five': '5a', turnaround: '3b', 'tritone-subs': '8e', 'rhythm-changes': '5b', coltrane: '8f', 'altered-chain': '7u' };
    for (const [id, code] of Object.entries(twin)) {
      const L = IMPROV_LEVELS.find((x) => x.id === id)!;
      const st = STAGES.find((x) => x.code === code)!;
      expect(L.level, `${id} vs stage ${code}`).toBe(Math.min(8, st.level));
    }
  });
  it('the 14 charts sit on Level 0–8; the tier table is read from the ladder', () => {
    expect(after.tiers).toEqual(before.tiers);
    expect(BLOCK_TIER).toEqual(Object.fromEntries(IMPROV_LEVELS.map((l) => [l.n, l.level])));
    for (const l of IMPROV_LEVELS) expect(l.level).toBeGreaterThanOrEqual(0), expect(l.level).toBeLessThanOrEqual(8);
  });
  it('held-out keys, rounds per tier, the practice level and the improvisation exercise list are unchanged', () => {
    expect(after.heldOut).toEqual(before.heldOut);
    expect(after.rounds).toEqual(before.rounds);
    expect(after.studioLevel).toEqual(before.studioLevel);
    // 2026-12-23: Improvisation also reads the drill steps its sub-areas ask for (areaMap.ts stepArea); none may leave but comp and solo,
    // which the owner moved to Solo piano that day
    const gone = before.exercises.filter((x) => !after.exercises.includes(x));
    const added = after.exercises.filter((x) => !before.exercises.includes(x));
    expect(gone).toEqual(['k-solo-11@8', 'k-solo-12@8']);
    expect(added.filter((x) => !/^k-(keylick|tune)-/.test(x))).toEqual([]);
    expect(added).toHaveLength(25);
  });
  it('400 seeded learners and the one stored log: the same blk: passes and the same area rank, none lower', () => {
    expect(after.learners).toHaveLength(before.learners.length);
    let lower = 0;
    after.learners.forEach((l, i) => {
      const b = before.learners[i];
      expect(l.blk).toEqual(b.blk);
      if ((l.rank ?? -1) < (b.rank ?? -1)) lower++;
      expect(l.rank).toBe(b.rank);
    });
    expect(lower).toBe(0);
    expect(after.stored).toEqual(before.stored);
  });
});
