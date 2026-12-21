// SPEC-SKILLS-FIX §3 (stage 3): improvisation evidence from the studio and the improvisation round. The block writer
// (every studio mode), line novelty, held-out keys, the fresh `blk:` passes in the one rank function, and the round that
// counts only when the app announced it (owner Q2). Pass rules are the frozen ones; nothing here tunes them.
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import '../src/engine/topics';
import { CHART_TIERS, IMPROV_LEVELS } from '../src/engine/charts';
import {
  addBlockRoundTake,
  BLOCK_TIER,
  blockEntry,
  blockPasses,
  blockRoundItems,
  blockSessions,
  chartHead,
  chartInKey,
  counted,
  HARRIS_BLOCK_LEVEL,
  heldOutKeys,
  levelKeyOfText,
  lineKeyOf,
  lineSimilarity,
  mergeImprovLog,
  openBlockRound,
  practiceKey,
  improvSplit,
  studioLevelOf,
  studioSessionsOf,
  type BlockTakeIn,
  type ImprovLogEntry,
} from '../src/engine/improvEvidence';
import { closedRecords, mergeRoundRecords, promote, recordTries, roundKindOf, roundPending, roundStatus, type RoundRecord } from '../src/engine/promotion';
import { courseAreas } from '../src/engine/progressView';
import { axisRankStageA, type AxisExercise, type AxisPass } from '../src/engine/axisRank';
import { sessionsOf } from '../src/engine/measure/sessionsAdapter';
import { cleanAxisRow, improvLogRow, roundRecordRow, mergeAxisRow, axisReaders, improvLogRowId, roundRecordRowId } from '../src/storage/axisRows';
import { parseChart } from '../src/engine/charts';
import { chordScales } from '../src/engine/voicing';
import { MODE_STEPS } from '../src/engine/modes';

const H = 3600_000;
const T0 = Date.UTC(2026, 11, 1, 9);

/** A line that keeps every level's cards: chord tones of the chord on each beat, eighth notes (two per beat, the second
 *  the next chord tone up), each tone a scale note (chord tones are scale notes). `seed` changes the order of tones, so
 *  two seeds are two different lines. */
function goodLine(n: number, key: number, bars: number, seed = 0): { beat: number; midi: number; dur: number }[] {
  const L = IMPROV_LEVELS.find((x) => x.n === n)!;
  const p = parseChart(chartInKey(n, key));
  const out: { beat: number; midi: number; dur: number }[] = [];
  for (let b = 0; b < bars * 4; b++) {
    const bar = Math.floor(b / 4) % p.bars;
    const ch = [...p.chords].reverse().find((c) => c.bar <= bar) ?? p.chords[0];
    const tones = ch.iv.filter((x) => [0, 3, 4, 7, 10, 11].includes(x % 12));
    const third = tones.find((x) => x % 12 === 3 || x % 12 === 4) ?? tones[0];
    // the rules that land on a tone (target-3, guide-beats) want the 3rd or 7th on the beat
    const on = L.rules.note === 'target-3' || L.rules.note === 'guide-beats' ? third : tones[(b + seed) % tones.length];
    const scale = MODE_STEPS[chordScales(ch.iv)[0]];
    const up = scale.find((x) => x % 12 > on % 12) ?? scale[0] + 12;
    out.push({ beat: b, midi: 60 + ch.root + (on % 12), dur: 0.45 });
    if (L.rules.rhythm !== 'quarters') out.push({ beat: b + 0.5, midi: 60 + ch.root + (((seed + b) % 2 ? up : on) % 12), dur: 0.45 });
  }
  return out;
}
const take = (o: Partial<BlockTakeIn> & Pick<BlockTakeIn, 'level'>): BlockTakeIn => {
  const L = IMPROV_LEVELS.find((x) => x.n === o.level);
  const bars = L ? parseChart(L.text).bars : 4;
  return { mode: 'rotation', course: 'keys', key: 0, notes: L ? goodLine(L.n, o.key ?? 0, bars) : [], bpm: 100, bars, score: 0.8, midi: true, ...o };
};

describe('im-block-writer: a studio take over a level chart writes improvLog, from every studio mode', () => {
  it('rotation, Harris way, phrasing, trade, rules and check takes each give an entry', () => {
    const lv = 4;
    const bars = parseChart(IMPROV_LEVELS.find((x) => x.n === lv)!.text).bars;
    for (const mode of ['rotation', 'harris', 'phrasing', 'rules', 'check'] as const) {
      const e = blockEntry(take({ mode, level: lv }), [], T0);
      expect(e, mode).not.toBeNull();
      expect(e!.src).toBe(mode);
      expect(e!.tier).toBe(BLOCK_TIER[lv]);
      expect(e!.fresh && e!.novel).toBe(true);
    }
    // the trade: all 3 rounds over the level's first four bars
    const L3 = IMPROV_LEVELS.find((x) => x.n === 3)!;
    const tr = blockEntry({ ...take({ mode: 'trade', level: 3 }), notes: goodLine(3, 0, 12), bars: 12, rounds: 3, chart: chartHead(L3.text, 4) }, [], T0);
    expect(tr).not.toBeNull();
    expect(blockEntry({ ...take({ mode: 'trade', level: 3 }), rounds: 2 }, [], T0)).toBeNull();
    expect(bars).toBeGreaterThan(0);
  });
  it('a clean take keeps the level cards and reaches the tier bar; a broken card is a "not"', () => {
    const e = blockEntry(take({ level: 4 }), [], T0)!;
    expect(e.cardsPass).toBe(true);
    expect(e.clean).toBe(true);
    // every note a semitone off the chord: the guide-tone card breaks
    const bad = blockEntry({ ...take({ level: 4 }), notes: goodLine(4, 0, 4).map((n) => ({ ...n, midi: n.midi + 1 })) }, [], T0)!;
    expect(bad.cardsPass).toBe(false);
    expect(bad.clean).toBe(false);
    // the score under the bar: cards kept, not clean (an "almost")
    const low = blockEntry({ ...take({ level: 4 }), score: 0.5 }, [], T0)!;
    expect(low.cardsPass && !low.clean).toBe(true);
  });
  it('im-route: no MIDI, guitar, a standard, too few notes: XP and rating only (no entry)', () => {
    expect(blockEntry(take({ level: 4, midi: false }), [], T0)).toBeNull();
    expect(blockEntry(take({ level: 4, course: 'guitar' }), [], T0)).toBeNull();
    expect(blockEntry(take({ level: null }), [], T0)).toBeNull();
    expect(blockEntry({ ...take({ level: 4 }), notes: goodLine(4, 0, 4).slice(0, 7) }, [], T0)).toBeNull();
    // half a chorus of a long chart is not a block take
    expect(blockEntry({ ...take({ level: 3 }), bars: 4 }, [], T0)).toBeNull();
  });
  it('the Harris way writes only for the tiers whose chart is a level chart (H-2 = ii–V–I, H-4 = minor ii–V–i)', () => {
    expect(HARRIS_BLOCK_LEVEL).toEqual({ 1: null, 2: 4, 3: null, 4: 5, 5: null });
    for (const [h, n] of Object.entries(HARRIS_BLOCK_LEVEL)) if (n !== null) expect(IMPROV_LEVELS.find((x) => x.n === n)!.text.replace(/alt/g, ''), `H-${h}`).toBe(h === '2' ? 'Dm7 | G7 | Cmaj7 | Cmaj7' : 'Dm7b5 | G7 | Cm6 | Cm6');
  });
  it('the rules mode reads the chart player text: the level chart as written or transposed is a block, an edited one is not', () => {
    expect(levelKeyOfText(4, IMPROV_LEVELS.find((x) => x.n === 4)!.text)).toBe(0);
    expect(levelKeyOfText(4, chartInKey(4, 5))).toBe(5);
    expect(levelKeyOfText(4, 'Dm7 | G7 | Cmaj7 | A7')).toBeNull();
  });
});

describe('im-novelty: a repeated line counts once', () => {
  it('the same line twice: the second is not counted; shifted by one beat it is still the same line', () => {
    const a = blockEntry(take({ level: 4, key: 0 }), [], T0)!;
    const b = blockEntry(take({ level: 4, key: 0 }), [a], T0 + 3 * H)!;
    expect(counted(a)).toBe(true);
    expect(b.fresh).toBe(false);
    expect(counted(b)).toBe(false);
    const k = lineKeyOf(goodLine(4, 0, 4), 0);
    const shifted = lineKeyOf(goodLine(4, 0, 4).map((n) => ({ ...n, beat: n.beat + 1 })), 0);
    expect(lineSimilarity(k, shifted)).toBeGreaterThanOrEqual(0.8);
  });
  it('the same line transposed to a new key is fresh but not new: practice, never counted', () => {
    const a = blockEntry(take({ level: 4, key: 0 }), [], T0)!;
    const b = blockEntry(take({ level: 4, key: 2 }), [a], T0 + 3 * H)!;
    expect(b.fresh).toBe(true);
    expect(b.novel).toBe(false);
    expect(counted(b)).toBe(false);
  });
  it('a different line in a new key counts', () => {
    const a = blockEntry(take({ level: 4, key: 0 }), [], T0)!;
    const b = blockEntry({ ...take({ level: 4, key: 2 }), notes: goodLine(4, 2, 4, 1).map((n, i) => ({ ...n, beat: n.beat + (i % 3) * 0.25 })) }, [a], T0 + 3 * H)!;
    expect(counted(b)).toBe(true);
  });
});

describe('im-heldout: 3 keys per level are never practised; rounds use only them', () => {
  it('held-out keys: 3, spread a major third apart, never the home key; practice never lands on one', () => {
    for (const L of IMPROV_LEVELS) {
      const h = heldOutKeys(L.n);
      expect(h.length).toBe(3);
      expect(h).not.toContain(0);
      expect(new Set(h.map((k) => k % 4)).size).toBe(1);
      for (let k = 0; k < 12; k++) expect(h, `${L.id} ${k}`).not.toContain(practiceKey(L.n, k));
    }
  });
  it('a round uses only held-out keys and only the level\'s own charts, never one above or below (owner 2026-12-21), per level 0–8', () => {
    for (let t = 0; t <= 8; t++) {
      const items = blockRoundItems(t, [], [], T0);
      if (!CHART_TIERS.has(t)) {
        // Levels 0, 2 and 6 have no chart of their own: no block round, and the round kind is cold-takes (no stall)
        expect(items, `T${t}`).toEqual([]);
        if (t >= 2) expect(roundKindOf('keys', 'improv', { t, blockRoute: true }), `kind T${t}`).toBe('cold-takes');
        continue;
      }
      expect(items.length, `T${t}`).toBe(3);
      for (const it of items) {
        expect(heldOutKeys(it.level)).toContain(it.key);
        expect(it.tier, `T${t} chart ${it.level}`).toBe(t);
        expect(BLOCK_TIER[it.level]).toBe(t);
      }
      if (t >= 2) expect(roundKindOf('keys', 'improv', { t, blockRoute: true }), `kind T${t}`).toBe('unseen-blocks');
    }
    expect([...CHART_TIERS].sort()).toEqual([1, 3, 4, 5, 7, 8]);
    // three rounds spend T8's held-out keys (charts 7, 13, 14: 9 keys, one per chart each round); the fourth falls back to keys not played lately
    let rounds = [] as ReturnType<typeof openBlockRound>[];
    for (let i = 0; i < 3; i++) {
      const items = blockRoundItems(8, [], rounds, T0);
      let r = openBlockRound('keys', 8, items, 'dev', T0 + i * 48 * H);
      for (const it of items) r = { ...r, takes: [...r.takes, { exerciseId: `lv:${it.level}`, key: it.key, verdict: 'clean', tier: it.tier, at: T0 + i * 48 * H }] };
      rounds = [...rounds, r];
    }
    const next = blockRoundItems(8, [], rounds, T0);
    expect(next.length).toBe(3);
    expect(next.some((x) => !heldOutKeys(x.level).includes(x.key))).toBe(true);
  });
});

/** A different line each seed that keeps level 4's cards (guide tones on the beat, eighth notes in the scale). */
function freshLine(key: number, seed: number): { beat: number; midi: number; dur: number }[] {
  const p = parseChart(chartInKey(4, key));
  let x = seed * 7919 + 13;
  const rnd = () => ((x = (x * 1103515245 + 12345) % 2147483648) / 2147483648);
  const out: { beat: number; midi: number; dur: number }[] = [];
  for (let b = 0; b < p.bars * 4; b++) {
    const bar = Math.floor(b / 4);
    const ch = [...p.chords].reverse().find((c) => c.bar <= bar) ?? p.chords[0];
    const guide = ch.iv.filter((v) => [3, 4, 10, 11].includes(v % 12));
    const scale = MODE_STEPS[chordScales(ch.iv)[0]];
    out.push({ beat: b, midi: 60 + ch.root + (guide[Math.floor(rnd() * guide.length)] % 12), dur: 0.45 });
    out.push({ beat: b + 0.5, midi: 60 + ch.root + (scale[Math.floor(rnd() * scale.length)] % 12), dur: 0.45 });
  }
  return out;
}
/** n clean counted takes of level 4, each a new line in a new practice key, one session each `gapH` hours apart. */
function cleanLog(_lv: number, n: number, gapH = 3): ImprovLogEntry[] {
  const keys = Array.from({ length: 12 }, (_, k) => k).filter((k) => !heldOutKeys(4).includes(k));
  const log: ImprovLogEntry[] = [];
  for (let i = 0; i < n; i++) {
    const key = keys[i % keys.length];
    const e = blockEntry({ ...take({ level: 4, key }), notes: freshLine(key, i + 1) }, log, T0 + i * gapH * H);
    if (e) log.push(e);
  }
  return log;
}

describe('the fresh pass: counted takes of a block tier write the sticky blk: record', () => {
  it('8 clean first contacts over 3+ sessions pass the tier (a transfer record); 3 do not', () => {
    const log = cleanLog(4, 9);
    expect(log.filter(counted).length).toBe(9);
    expect(log.every((e) => e.clean)).toBe(true);
    const ps = blockPasses('keys', log);
    expect(ps).toEqual([expect.objectContaining({ exerciseId: `blk:keys:${BLOCK_TIER[4]}`, tier: BLOCK_TIER[4], key: null, fresh: true, transfer: true })]);
    expect(blockPasses('keys', log.slice(0, 3))).toEqual([]);
  });
  it('im-no-double: the studio writes only blk: records (never an improvisation exercise pass)', () => {
    for (const p of blockPasses('keys', cleanLog(4, 9))) expect(p.exerciseId.startsWith('blk:')).toBe(true);
  });
});

describe('area readiness moves from studio practice (blk: records in the one rank function)', () => {
  // three improvisation exercises at tier 2 (the stage steps), two passed in two keys: one short of the breadth rule
  const ex: AxisExercise[] = [1, 2, 3].map((i) => ({ id: `istage-${i}`, tier: 2, keys: 12, available: true }) as AxisExercise);
  const stage: AxisPass[] = [
    { exerciseId: 'istage-1', tier: 2, key: 0, at: T0 },
    { exerciseId: 'istage-2', tier: 2, key: 5, at: T0 },
  ];
  const rank = (passes: AxisPass[]) => axisRankStageA({ exercises: ex, passes, rankHW: null, placedTier: null, courseTop: 8, started: true }).rank;
  it('two stage passes: not Level 2; with two studio tiers passed (2 × XFER_WEIGHT) the breadth is met', () => {
    expect(rank(stage) ?? -1).toBeLessThan(2);
    const blk = [...blockPasses('keys', cleanLog(4, 9)), { exerciseId: `blk:keys:${BLOCK_TIER[4] + 1}`, tier: BLOCK_TIER[4] + 1, key: null, at: T0, fresh: true as const, transfer: true as const }];
    expect(rank([...stage, ...blk])).toBe(2);
  });
  it('studio records alone never rank (no stage pass, no level)', () => {
    const blk: AxisPass[] = [2, 3, 4, 5].map((t) => ({ exerciseId: `blk:keys:${t}`, tier: t, key: null, at: T0, fresh: true, transfer: true }));
    expect(rank(blk) ?? -1).toBeLessThan(2);
  });
});

describe('im-round: the improvisation round counts only when the app announced it (owner Q2)', () => {
  const items = blockRoundItems(3, [], [], T0);
  const entry = (i: number, clean: boolean, cardsPass = true): ImprovLogEntry => ({ takeId: `x${i}`, at: T0 + 25 * H + i * 60_000, level: items[i].level, key: items[i].key, tier: items[i].tier, score: clean ? 0.8 : 0.5, cardsPass, clean, fresh: true, novel: true, src: 'check', lineKey: '' });
  const play = (vs: [boolean, boolean?][]) => vs.reduce((r, [c, cp], i) => addBlockRoundTake(r, entry(i, c, cp ?? true)), openBlockRound('keys', 3, items, 'dev', T0 + 25 * H));
  const sessions = sessionsOf([{ at: T0 }, { at: T0 + 25 * H }]);
  // SKILLS-FIX §1.6: the improvisation round is a round record like every other kind (promotion.ts reads them all)
  const blockRoundTries = (recs: readonly RoundRecord[], t: number, after: number, now: number, ses: typeof sessions) => recordTries(closedRecords(recs, ses, now), t, after);
  const blockRoundStatus = (r: RoundRecord, now: number) => roundStatus(r, [], now);
  it('2 of 3 clean passes; a failed card fails it', () => {
    expect(play([[true], [true], [false]]).status).toBe('passed');
    expect(play([[true], [true], [false, false]]).status).toBe('failed');
    expect(play([[true], [false], [false]]).status).toBe('failed');
  });
  it('practice block takes in the same keys make no try; the same takes in an announced record make one', () => {
    expect(blockRoundTries([], 3, T0, T0 + 30 * H, sessions)).toEqual([]);
    const tries = blockRoundTries([play([[true], [true], [true]])], 3, T0, T0 + 30 * H, sessions);
    expect(tries).toEqual([{ at: T0 + 25 * H + 2 * 60_000, pass: true, t: 3 }]);
  });
  it('quitting: an open record of an ended session is failed with a non-clean take, else abandoned (no try)', () => {
    const late = T0 + 40 * H;
    expect(blockRoundStatus(play([[false]]), late)).toBe('failed');
    expect(blockRoundStatus(play([[true]]), late)).toBe('abandoned');
    expect(blockRoundStatus(play([[true]]), T0 + 25 * H + 5 * 60_000)).toBe('open');
    expect(blockRoundTries([play([[true]])], 3, T0, late, sessions)).toEqual([]);
    expect(blockRoundTries([play([[false]])], 3, T0, late, sessions)).toEqual([expect.objectContaining({ pass: false })]);
  });
  it('promote(): a passed record promotes Level 3; without one the tier waits (a cold-takes round does not count on a block route)', () => {
    const ses = sessionsOf([{ at: T0 }, { at: T0 + 60_000 }, { at: T0 + 25 * H }]);
    const base = { ready: 3, hw: 0, readyAt: () => T0, sessions: ses };
    expect(promote({ ...base, tries: (t, after) => blockRoundTries([], t, after, T0 + 30 * H, ses) })).toMatchObject({ level: 0, waiting: 3 });
    const rec = play([[true], [true], [false]]);
    expect(promote({ ...base, tries: (t, after) => blockRoundTries([rec], t, after, T0 + 30 * H, ses) })).toMatchObject({ level: 3, waiting: null });
  });
  it('rf-kind-route: L1 cold-takes; L2 with a block route unseen-blocks; no MIDI, guitar, bass: cold-takes; improv is live', () => {
    expect(roundKindOf('keys', 'improv', { t: 1, blockRoute: true })).toBe('cold-takes');
    expect(roundKindOf('keys', 'improv', { t: 3, blockRoute: true })).toBe('unseen-blocks');
    expect(roundKindOf('keys', 'improv', { t: 2, blockRoute: true })).toBe('cold-takes'); // no chart at Level 2 (2026-12-21)
    expect(roundKindOf('keys', 'improv', { t: 3, blockRoute: false })).toBe('cold-takes');
    expect(roundKindOf('guitar', 'improv', { t: 3 })).toBe('cold-takes');
    expect(roundPending('keys', 'improv')).toBeNull();
    expect(roundPending('guitar', 'improv')).toBeNull();
  });
});

describe('the rows: improvLog and the round records merge as unions and survive a pull', () => {
  it('improvLog: union by takeId, newest 200; round records: union by id, the furthest status', () => {
    const log = cleanLog(4, 5);
    expect(mergeImprovLog(log.slice(0, 3), log.slice(2))).toEqual(log);
    const many = Array.from({ length: 250 }, (_, i) => ({ ...log[0], takeId: `t${i}`, at: T0 + i }));
    expect(mergeImprovLog(many, []).length).toBe(200);
    const r = openBlockRound('keys', 3, blockRoundItems(3, [], [], T0), 'dev', T0);
    const done = { ...r, status: 'passed' as const };
    expect(mergeRoundRecords([r], [done])[0].status).toBe('passed');
    expect(mergeRoundRecords([done], [r])[0].status).toBe('passed');
  });
  it('rows clean and merge by kind; the readers read them', () => {
    const log = cleanLog(4, 3);
    const lr = improvLogRow('keys', log)[improvLogRowId('keys')];
    expect(cleanAxisRow(JSON.parse(JSON.stringify(lr)))).toEqual(lr);
    const rec = openBlockRound('keys', 2, blockRoundItems(2, [], [], T0), 'dev', T0);
    const rr = roundRecordRow('keys', 'improv', [rec])[roundRecordRowId('keys', 'improv')];
    expect(cleanAxisRow(JSON.parse(JSON.stringify(rr)))).toEqual(rr);
    // the row as first stored (kind `irounds`) reads as the one record row
    expect(cleanAxisRow({ kind: 'irounds', rounds: [rec] })).toEqual(rr);
    expect(mergeAxisRow(lr, improvLogRow('keys', cleanLog(4, 4))[improvLogRowId('keys')])).toMatchObject({ kind: 'ilog' });
    const rd = axisReaders({ ...improvLogRow('keys', log), ...roundRecordRow('keys', 'improv', [rec]) });
    expect(rd.improvLog('keys').length).toBe(log.length);
    expect(rd.roundRecords('keys', 'improv').map((x) => x.id)).toEqual([rec.id]);
    expect(blockSessions(log).length).toBe(log.length);
  });
});

describe('im-replay: existing users never drop (old improvBest records, the pending-round high-water)', () => {
  const axisStub = (hw: number | null) =>
    ({ passes: () => [], rankHW: () => hw, shownHW: () => hw, barHW: () => null, placedTier: () => null, courseHW: () => null }) as never;
  it('a stored improvisation level (written while the round was pending) stays with or without a block route and with no studio log', () => {
    for (const hw of [1, 2, 3, 4, 6])
      for (const blockRoute of [true, false]) {
        const row = courseAreas('keys', { items: {}, axis: axisStub(hw), blockRoute, improv: { improvLog: () => [] } }).find((a) => a.area === 'improv')!;
        expect(row.level, `hw ${hw} route ${blockRoute}`).toBe(hw);
      }
  });
  it('old best scores are not an area source: no engine module reads improvBest (badges keep it as data)', () => {
    const files = (dir: string): string[] => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? files(join(dir, f)) : /\.tsx?$/.test(f) ? [join(dir, f)] : []));
    const readers = files(join(__dirname, '..', 'src')).filter((f) => !/badgeCtx\.ts$|progress\.ts$|improvEvidence\.ts$/.test(f) && /improvBest\?*\.\[|improvBest\b(?!:)/.test(readFileSync(f, 'utf8').replace(/\/\/.*|\/\*[\s\S]*?\*\//g, '')));
    // App.tsx still WRITES the best (the badge facts read it); no other read is left
    expect(readers.map((f) => f.replace(/\\/g, '/').replace(/.*\/src\//, ''))).toEqual(['ui/App.tsx']);
    const app = readFileSync(join(__dirname, '..', 'src', 'ui', 'App.tsx'), 'utf8');
    expect(app.match(/improvBest/g)!.length).toBeLessThanOrEqual(4);
  });
  it('the studio level follows the area level; a level shown from old best scores is not re-read', () => {
    expect(studioLevelOf(null)).toBe(1);
    expect(studioLevelOf(0)).toBe(1);
    // never a chart above the learner's next level (2026-12-21); where that level has no chart, the nearest one below
    expect(BLOCK_TIER[studioLevelOf(1)]).toBe(1); // next = 2: no chart, so Level 1
    expect(BLOCK_TIER[studioLevelOf(2)]).toBe(3);
    expect(BLOCK_TIER[studioLevelOf(5)]).toBe(5); // next = 6: no chart, so Level 5
    expect(BLOCK_TIER[studioLevelOf(6)]).toBe(7);
    for (let lv = 0; lv <= 7; lv++) expect(BLOCK_TIER[studioLevelOf(lv)], `area level ${lv}`).toBeLessThanOrEqual(lv + 1);
    expect(studioLevelOf(8)).toBe(IMPROV_LEVELS[IMPROV_LEVELS.length - 1].n);
  });
});

describe('im-split: the improvisation segment of the daily plan (SPEC-SKILLS-FIX §3.2, by sessions)', () => {
  it('a 10-minute segment has ≥ 4 minutes of cells, then the studio; under 6 minutes the studio every 3rd session', () => {
    expect(improvSplit(10, 0)).toEqual({ cells: 4, studio: 6 });
    expect(improvSplit(6, 5)).toEqual({ cells: 2, studio: 4 });
    expect(improvSplit(5, 0)).toEqual({ cells: 5, studio: 0 });
    expect(improvSplit(5, 1)).toEqual({ cells: 5, studio: 0 });
    expect(improvSplit(5, 2)).toEqual({ cells: 0, studio: 5 });
    expect(improvSplit(3, 2)).toEqual({ cells: 3, studio: 0 });
  });
  it('sessions since the last studio part are sessions (≥ 2 h apart), never days', () => {
    const log = [{ ...cleanLog(4, 1)[0], at: T0 }];
    expect(studioSessionsOf(log, [T0 - H, T0 + H, T0 + 1.5 * H])).toBe(1);
    expect(studioSessionsOf(log, [T0 + H, T0 + 4 * H, T0 + 8 * H])).toBe(3);
    expect(studioSessionsOf([], [T0, T0 + 3 * H])).toBe(2);
  });
});
