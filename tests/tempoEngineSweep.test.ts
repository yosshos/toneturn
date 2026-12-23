// ONE tempo engine (owner 2026-12-18): every module's first timed tempo and every tempo step come from src/engine/tempo/.
// 1. The sweep: no start or step tempo arithmetic (a tempo, ♩, nps or target times a share) anywhere else in src. The
//    allowlist below names every file that still multiplies a tempo by a constant and why it is not a start or a step;
//    a file may not gain a hit (ratchet) and a new file needs an entry.
// 2. The model: evidence beats the formula, the level formula reads the complexity score, the density frame clamps it.
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import '../src/engine/topics';
import { familyById, specDrills } from '../src/engine/drills/plan';
import { targetBpmOf } from '../src/engine/drills/targetTempo';
import { newItem } from '../src/engine/drills/ladder';
import { notesPerBeat } from '../src/engine/drills/analyze';
import { comfortFloorBpm, levelStartBpm, startBpm } from '../src/engine/tempo/firstTempo';
import { accidentalShare, complexityOf, crossingShare } from '../src/engine/tempo/complexity';
import { CARRY_KEYS, frame, pieceStartBpm, PIECE_START_SHARE, RETURN_SHARE, stretchTryBpm } from '../src/engine/tempo/start';
import { MIN_BPM, missShare } from '../src/engine/tempo/step';
import { PIECE_C_REF, PIECE_SHARE_BOUNDS, pieceDropBpm, pieceEntry, pieceRunUpLn, PIECE_RUN_STEP, unitEntryLn } from '../src/engine/tempo/pieceTempo';
import { parseMusicXml } from '../src/engine/piece/score';
import { pieceComplexity } from '../src/engine/piece/toDrill';
import { nextTask, planSeed, recordRep, startDay, type PlanState, type RepResult } from '../src/engine/piece/coach';
import { adoptBalanced } from '../src/engine/piece/balanced';
import { freeStartBpm } from '../src/engine/piece/stages';
import type { Drill } from '../src/engine/drills/types';

/** Files that still multiply a tempo by a constant, with their count and why it is not a start or a step tempo. */
const ALLOW: Record<string, { n: number; why: string }> = {
  // the pass side (frozen: "at the target" = 95 % of it, the measured-tempo rules)
  'src/engine/badgeEngine.ts': { n: 1, why: 'pass side: a badge counts a take at 95 % of the target' },
  'src/engine/plateau.ts': { n: 1, why: 'pass side: at-target measure' },
  'src/engine/practiceTime.ts': { n: 1, why: 'pass side: at-target measure' },
  'src/ui/App.tsx': { n: 1, why: 'pass side: at-target measure' },
  'src/ui/FreshRound.tsx': { n: 1, why: 'pass side: at-target measure' },
  'src/engine/encore/connect.ts': { n: 1, why: 'pass side: a lick review counts at 95 % of its goal' },
  'src/engine/mastery/rateEvents.ts': { n: 1, why: 'pass side: a rate event counts at 95 % of the tempo' },
  'src/engine/fingering/fingerLadder.ts': { n: 1, why: 'pass side: an attempt within 95 % of the target counts' },
  'src/engine/piece/pieceVariants.ts': { n: 1, why: 'offer gate: a slow variant is offered only under 90 % of the learned tempo' },
  'src/storage/drillMerge.ts': { n: 1, why: 'storage: two devices\' records compared within 2 %' },
  'src/engine/piece/balanced.ts': { n: 1, why: 'display: the switch line explains a run more than 10 % slower' },
  // tolerances: two tempi are "the same" within a few percent
  'src/engine/drills/ladder.ts': { n: 2, why: 'tolerance: a take counts at the goal within 4 %' },
  'src/engine/drills/measure.ts': { n: 1, why: 'tolerance: 2 % equality window (the measuring take)' },
  'src/engine/ruleCards.ts': { n: 1, why: 'tolerance: 4 % equality window' },
  // analysis and grading (the tempo is an input, not chosen)
  'src/engine/analysis/keyMastery.ts': { n: 1, why: 'analysis: share of the tempo played' },
  'src/engine/clicks.ts': { n: 1, why: 'grading: tap tempo within 75 %' },
  'src/engine/transcribe.ts': { n: 1, why: 'analysis: the transcription grid reads 80 % of the tempo' },
  'src/engine/rampLevel.ts': { n: 1, why: 'catalog check: a drum level starts within 10 % above the previous target' },
  // not tempo at all (the name matches: cents, list lengths)
  'src/engine/drills/guitarAnalyze.ts': { n: 2, why: 'not tempo: target cents' },
  'src/engine/vocalMore.ts': { n: 1, why: 'not tempo: number of targets' },
  'src/ui/Vocal.tsx': { n: 1, why: 'not tempo: number of targets' },
};

const ID = String.raw`[\w.?\[\]]*(?:bpm|Bpm|BPM|tempo|Tempo|nps|Nps|NPS|target|Target)[\w.?\]]*`;
const LIT = String.raw`(?:0?\.\d+|1\.\d+)`;
// a tempo, ♩, nps or target times a literal share; or anything times a named start share (…START…)
const PATS = [new RegExp(`${ID}\\s*\\*\\s*\\(?\\s*${LIT}(?![\\w.])`, 'g'), new RegExp(`(?<![\\w.])${LIT}\\s*\\*\\s*\\(?\\s*${ID}`, 'g'), /\b[A-Z][A-Z0-9_]*START[A-Z0-9_]*\b\s*\*|\*\s*\(?[^;]*?\b[A-Z][A-Z0-9_]*START[A-Z0-9_]*\b/g];
const root = path.join(__dirname, '..');
const walk = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));

describe('the sweep: no start or step tempo arithmetic outside src/engine/tempo/', () => {
  it('every hit is in the documented allowlist, no file gains one', () => {
    const hits: Record<string, number> = {};
    for (const f of walk(path.join(root, 'src'))) {
      const rel = path.relative(root, f).replace(/\\/g, '/');
      if (!/\.(ts|tsx)$/.test(rel) || rel.startsWith('src/engine/tempo/')) continue;
      for (const line of fs.readFileSync(f, 'utf8').split('\n')) {
        const t = line.trim();
        if (/^(\/\/|\*|\/\*)/.test(t)) continue;
        const code = t.replace(/\/\/.*$/, '');
        for (const p of PATS) for (const _ of code.matchAll(p)) hits[rel] = (hits[rel] ?? 0) + 1;
      }
    }
    const over = Object.entries(hits).filter(([f, n]) => n > (ALLOW[f]?.n ?? 0)).map(([f, n]) => `${f}: ${n} (allowed ${ALLOW[f]?.n ?? 0})`);
    expect(over).toEqual([]);
    // the allowlist only shrinks: an entry whose hits are gone is removed
    const stale = Object.keys(ALLOW).filter((f) => (hits[f] ?? 0) < ALLOW[f].n);
    expect(stale).toEqual([]);
  });

  it('the old start functions are gone from their old homes (no second layer)', () => {
    const src = (f: string) => fs.readFileSync(path.join(root, f), 'utf8');
    expect(src('src/engine/drills/achievement.ts')).not.toMatch(/export function startBpm|RETURN_SHARE = |CARRY_KEYS = /);
    expect(src('src/engine/drills/stages.ts')).not.toMatch(/export function comfortStart|export const COMFORT = |START_LEVEL_SHARE = /);
    expect(src('src/engine/tempo/arc.ts')).not.toMatch(/export function arcComfortStart/);
    expect(src('src/engine/piece/stages.ts')).not.toMatch(/FREE_START = |\* FREE_START/);
    expect(src('src/engine/stretch.ts')).not.toMatch(/1\.06/);
    expect(src('src/engine/runRung.ts')).not.toMatch(/RUNGS: readonly Rung\[\] = /);
    expect(fs.existsSync(path.join(root, 'src/engine/drills/tempoRule.ts'))).toBe(false);
    expect(fs.existsSync(path.join(root, 'src/engine/drills/tempoArc.ts'))).toBe(false);
  });

  it('SPEC-WARMUP W2: no warm-up arithmetic outside src/engine/tempo/ (WARM_ shares, warmUnder / warmBpm, a share times a warm tempo)', () => {
    // (the measurement side keeps WARM_EXCUSE_SHARE: ladder.ts passCold, frozen; WARM_MODULES / WARM_MS are not tempo)
    const keep = /\b(WARM_EXCUSE_SHARE|WARM_MODULES|WARM_MS)\b/;
    const hits: string[] = [];
    for (const f of walk(path.join(root, 'src'))) {
      const rel = path.relative(root, f).replace(/\\/g, '/');
      if (!/\.(ts|tsx)$/.test(rel) || rel.startsWith('src/engine/tempo/')) continue;
      fs.readFileSync(f, 'utf8').split(/\r?\n/).forEach((line, i) => {
        const code = line.trim().replace(/\/\/.*$/, '');
        if (!code || /^(\*|\/\*)/.test(code)) return;
        if (/(?:const|let|function)\s+(WARM_[A-Z_]+|warm\w*(?:Bpm|Under|Share))\b/.test(code) && !keep.test(code)) hits.push(`${rel}:${i + 1}`);
        if (/\bwarm\w*\s*\*\s*0?\.\d|0?\.\d+\s*\*\s*\w*warm/i.test(code)) hits.push(`${rel}:${i + 1}`);
      });
    }
    expect(hits).toEqual([]);
    expect(fs.existsSync(path.join(root, 'src/engine/drills/warmUp.ts'))).toBe(false);
  });
});

const drillOf = (fam: string, level: string, kind?: string): { d: Drill; tgt: number } => {
  const l = familyById(fam as never)!.levels.find((x) => x.id === level)!;
  const i = kind ? Math.max(0, l.specs.findIndex((s) => s.kind === kind)) : 0;
  const d = specDrills(l, i, 'fifths-up')[0];
  return { d, tgt: targetBpmOf(l, d) };
};

describe('the model (priority order)', () => {
  const { d, tgt } = drillOf('k-first', 'k-first-3', 'thumb-under');

  it('1. evidence first: the item\'s own tempo beats any level formula', () => {
    const items = { [d.itemId]: { ...newItem(d), takes: 6, cleanBpm: 92, goalBpm: 92, last: '2026-12-17T08:00:00Z', history: [{ at: '2026-12-17T08:00:00Z', bpm: 92, verdict: 'clean' as const }] } };
    const s0 = startBpm(items as never, d, tgt, Date.parse('2026-12-18T08:00:00Z'));
    for (const level of [0, 4, 8]) expect(startBpm(items as never, d, tgt, Date.parse('2026-12-18T08:00:00Z'), { level })).toBe(s0);
    expect(s0).toBeGreaterThan(0);
  });

  it('1. other-key evidence: carried at CARRY_KEYS whatever the level (a shown tempo is never pulled toward the formula)', () => {
    const other = { ...d, itemId: d.itemId.replace(':0:', ':7:'), spec: { ...d.spec, key: 7 } };
    const items = { [other.itemId]: { ...newItem(other as Drill), takes: 4, cleanBpm: 60, goalBpm: 60, last: '2026-12-17T08:00:00Z', history: [{ at: '2026-12-17T08:00:00Z', bpm: 60, verdict: 'clean' as const }] } };
    const s0 = startBpm(items as never, d, tgt, Date.parse('2026-12-18T08:00:00Z'));
    expect(s0).toBe(Math.round(Math.min(tgt, 60 * CARRY_KEYS)));
    for (const level of [0, 8]) expect(startBpm(items as never, d, tgt, Date.parse('2026-12-18T08:00:00Z'), { level })).toBe(s0);
    expect(CARRY_KEYS).toBeLessThan(RETURN_SHARE);
  });

  it('2. no evidence: the level formula rises with the level, falls with complexity', () => {
    const starts = [0, 2, 4, 6, 8].map((level) => startBpm({}, d, tgt, undefined, { level }));
    for (let i = 1; i < starts.length; i++) expect(starts[i]).toBeGreaterThanOrEqual(starts[i - 1]);
    const hard = complexityOf(d, { newFingering: true }).score;
    expect(hard).toBeGreaterThanOrEqual(complexityOf(d).score);
  });

  it('2. no level known: the catalogue start, floored by density (unchanged behaviour)', () => {
    expect(startBpm({}, d, tgt)).toBe(Math.max(Math.round(d.startBpm), comfortFloorBpm(d, tgt)));
  });

  it('3. the density frame: never under the comfortable floor, never over the target', () => {
    for (const level of [0, 3, 8]) {
      const b = levelStartBpm(d, level, tgt);
      expect(b).toBeGreaterThanOrEqual(Math.min(comfortFloorBpm(d, tgt), tgt) - 0.5);
      expect(b).toBeLessThanOrEqual(tgt);
    }
    expect(frame(10, 20, 30)).toBe(20);
    expect(frame(40, 20, 30)).toBe(30);
    expect(frame(10, 40, 30)).toBe(30);
  });

  it('complexity: thumb crossings read from the written fingering; accidentals from the key signature', () => {
    expect(crossingShare(d)).toBeGreaterThan(0);
    const plain = drillOf('scales', 'scales-1').d;
    expect(accidentalShare(plain)).toBe(0);
    expect(complexityOf(plain).score).toBe(1);
    expect(notesPerBeat(d)).toBeGreaterThan(0);
  });

  it('pieces: a share of the target, never under the floor; a clean free pass is evidence', () => {
    expect(pieceStartBpm(120, 50, null, false)).toBe(66);
    expect(pieceStartBpm(120, 80, null, false)).toBe(80);
    expect(pieceStartBpm(120, 50, 100, true)).toBe(87);
    expect(pieceStartBpm(120, 50, 130, true)).toBe(113);
    expect(pieceStartBpm(120, 50, 200, true)).toBe(120);
  });

  it('stretch: the comfort line\'s try tempo is the one step rule (bigger share when slow, smaller when fast)', () => {
    const slow = stretchTryBpm(60, 60) / 60;
    const fast = stretchTryBpm(180, 180) / 180;
    expect(slow).toBeGreaterThan(fast);
    expect(stretchTryBpm(80, 100)).toBe(100);
  });
});

// ───────────────────────────── the piece coach (owner priority 2026-12-18) ─────────────────────────────
// A piece's first tempo and every step between its takes come from src/engine/tempo/ (pieceTempo.ts): own evidence, then
// the sub-area level over the piece's complexity, in the density frame; steps by the one step rule (step.ts).

const PIECE_PATS = [
  ...PATS,
  // a piece's tempo-ish names (T = the target, best / reached / free / mu = evidence) times a literal share
  new RegExp(String.raw`(?:\bT\b|[\w.]*(?:best|Best|reached|free|Free|start|Start|share|Share))\s*\*\s*\(?\s*${LIT}(?![\w.])`, 'g'),
  new RegExp(String.raw`(?<![\w.])${LIT}\s*\*\s*\(?\s*(?:\bT\b|[\w.]*(?:best|Best|reached|free|Free|start|Start|share|Share))`, 'g'),
  // a target (or T) times a conditional share: `target * (spot ? 0.4 : start)`
  new RegExp(String.raw`(?:\bT\b|[\w.]*(?:target|Target))\s*\*\s*\([^)]*\?\s*${LIT}`, 'g'),
  // a flat drop or step in log units: Math.exp(-0.04), Math.exp(-Math.max(0.04, …)), … * 0.04
  new RegExp(String.raw`Math\.exp\(\s*-?\s*(?:Math\.max\(\s*)?${LIT}`, 'g'),
  // a share constant of a start, an entry or a step declared in piece/
  /\bconst\s+[A-Z][A-Z0-9_]*(?:START|ENTRY|STEP)[A-Z0-9_]*\s*(?::[^=]+)?=\s*(?:0?\.\d+|1\.\d+)/g,
  // a scheduler config key naming a share or a step (they are the engine's)
  /^\s*(?:entry|runStep)\s*:\s*(?:0?\.\d+|\d)/g,
];
/** What piece/ still multiplies a tempo by, and why none of it is a start or a step. */
const PIECE_ALLOW: Record<string, { n: number; why: string }> = {
  'src/engine/piece/balanced.ts': { n: 2, why: 'evidence filter (a take at 97 % of the target is a taste, never evidence); the take-follows gate (90 % of the ask)' },
  'src/engine/piece/pieceVariants.ts': { n: 1, why: 'offer gate: a slow variant is offered only under 90 % of the learned tempo' },
  'src/engine/piece/libraryTarget.ts': { n: 1, why: 'the piece\'s TARGET (not a start): derived from the level\'s note rate and its printed words' },
};

describe('the piece coach has no second tempo layer', () => {
  it('src/engine/piece/ has no start or step arithmetic outside the documented allowlist', () => {
    const hits: Record<string, number> = {};
    for (const f of walk(path.join(root, 'src/engine/piece'))) {
      const rel = path.relative(root, f).replace(/\\/g, '/');
      if (!/\.ts$/.test(rel)) continue;
      for (const line of fs.readFileSync(f, 'utf8').split('\n')) {
        const t = line.trim();
        if (/^(\/\/|\*|\/\*)/.test(t)) continue;
        const code = t.replace(/\/\/.*$/, '');
        const seen = new Set<string>();
        for (const p of PIECE_PATS) for (const m of code.matchAll(p)) seen.add(`${m.index}`);
        if (seen.size) hits[rel] = (hits[rel] ?? 0) + 1;
      }
    }
    const over = Object.entries(hits).filter(([f, n]) => n > (PIECE_ALLOW[f]?.n ?? 0)).map(([f, n]) => `${f}: ${n} (allowed ${PIECE_ALLOW[f]?.n ?? 0})`);
    expect(over).toEqual([]);
    const stale = Object.keys(PIECE_ALLOW).filter((f) => (hits[f] ?? 0) < PIECE_ALLOW[f].n);
    expect(stale).toEqual([]);
  });

  it('the scheduler reads the engine for its entry and its steps (no runStep / entry of its own)', () => {
    const bps = fs.readFileSync(path.join(root, 'src/engine/piece/bps.ts'), 'utf8');
    expect(bps).toMatch(/from '..\/tempo\/pieceTempo'/);
    expect(bps).not.toMatch(/cfg\.runStep|cfg\.entry\b|^\s*(?:runStep|entry):/m);
    expect(bps).toMatch(/pieceDropBpm|pieceRunUpLn|pieceStepLn|unitEntryLn/);
  });
});

describe('the model: a piece (priority order)', () => {
  const minuet = parseMusicXml(fs.readFileSync(path.join(root, 'src/content/library/minuet-g-anh114.musicxml'), 'utf8'));

  it('2. level over complexity: a plain or simpler piece keeps the share of its level; a harder one starts lower', () => {
    expect(pieceEntry({ target: 120, floor: 30, complexity: PIECE_C_REF }).share).toBe(PIECE_START_SHARE);
    expect(pieceEntry({ target: 120, floor: 30, level: 0.7, complexity: PIECE_C_REF })).toMatchObject({ share: 0.7, bpm: 84, src: 'level' });
    const hard = pieceEntry({ target: 120, floor: 30, complexity: 2 }).share;
    const easy = pieceEntry({ target: 120, floor: 30, complexity: 1.1 }).share;
    expect(hard).toBeLessThan(PIECE_START_SHARE);
    expect(easy).toBe(PIECE_START_SHARE);
    // a higher level starts higher on the same material
    expect(pieceEntry({ target: 120, floor: 30, level: 0.7, complexity: 1.8 }).share).toBeGreaterThan(pieceEntry({ target: 120, floor: 30, level: 0.5, complexity: 1.8 }).share);
  });

  it('3. the density frame: never under the floor, never over the top share of the target', () => {
    expect(pieceEntry({ target: 100, floor: 80, complexity: 3 }).bpm).toBe(80);
    expect(pieceEntry({ target: 100, floor: 30, level: 0.85, complexity: 0.5 }).share).toBe(PIECE_SHARE_BOUNDS.max);
    expect(pieceEntry({ target: 100, floor: 30, level: 0.95, complexity: 1 }).share).toBe(PIECE_SHARE_BOUNDS.max);
    expect(pieceEntry({ target: 100, floor: 30, complexity: 50 })).toMatchObject({ share: PIECE_SHARE_BOUNDS.min, bpm: 30 });
  });

  it('1. evidence first: a clean free pass beats the formula (whatever the level and complexity)', () => {
    const plan = planSeed(minuet, { target: 120 }, '2026-12-18');
    const at = { from: 0, to: 3 };
    const a = freeStartBpm(plan, at, 100, true);
    const b = freeStartBpm({ ...plan, entry: 0.3 }, at, 100, true);
    expect(a).toBe(b);
    expect(a).toBe(pieceStartBpm(120, Math.min(...plan.barFloor!), 100, true));
  });

  it('the minuet: its complexity is read from the score and its plan starts at the engine\'s entry', () => {
    const C = pieceComplexity(minuet);
    expect(C).toBeGreaterThan(1.2);
    expect(C).toBeLessThan(1.35);
    const plan = planSeed(minuet, { target: 120 }, '2026-12-18');
    const floor = Math.min(...plan.barFloor!);
    expect(plan.entry).toBe(pieceEntry({ target: 120, floor, complexity: C }).share);
    expect(plan.chunks[0].tempo).toBe(pieceStartBpm(120, Math.max(floor, plan.barFloor![0]), null, false, plan.entry!));
    // the scheduler's prior for every bar is the same entry
    const adopted = adoptBalanced(plan, minuet, 'piece:test');
    expect(adopted.bps!.entry ?? PIECE_START_SHARE).toBe(plan.entry);
  });

  it('a new unit opens at the entry, never over the learned part, never far under it (the piece\'s own evidence)', () => {
    expect(unitEntryLn(0.55, Math.log(0.8), 0.1)).toBeCloseTo(Math.log(0.8) - 0.1, 9);
    expect(unitEntryLn(0.55, Math.log(0.5), 0.1)).toBeCloseTo(Math.log(0.5), 9);
    expect(unitEntryLn(0.55, Math.log(0.58), 0.1)).toBeCloseTo(Math.log(0.55), 9);
  });
});

describe('the steps of a piece (the one step rule)', () => {
  it('a clean run in a row steps the ladder\'s frozen step, doubling for each further clean run, twice at most', () => {
    const one = pieceRunUpLn(0, 2, 2);
    expect(one).toBeCloseTo(PIECE_RUN_STEP, 9);
    expect(pieceRunUpLn(0, 3, 2)).toBeCloseTo(2 * one, 9);
    expect(pieceRunUpLn(0, 4, 2)).toBeCloseTo(4 * one, 9);
    expect(pieceRunUpLn(0, 9, 2)).toBeCloseTo(4 * one, 9);
  });

  it('a miss drops by the one step rule\'s share at that speed and density (smaller when fast), at most the ladder step; steps in a row compound; never under the floor', () => {
    const share = (bpm: number, npb: number) => 1 - pieceDropBpm(bpm, npb) / bpm;
    expect(share(100, 2)).toBeCloseTo(0.04, 1);
    expect(share(100, 2)).toBeLessThanOrEqual(1 - Math.exp(-PIECE_RUN_STEP) + 0.01);
    expect(share(200, 6)).toBeLessThan(share(100, 2));
    expect(share(200, 6)).toBeCloseTo(missShare((200 * 6) / 60), 1);
    expect(pieceDropBpm(100, 2, 2)).toBe(pieceDropBpm(pieceDropBpm(100, 2), 2));
    expect(pieceDropBpm(100, 2, 0)).toBe(100);
    expect(pieceDropBpm(31, 2, 5)).toBeGreaterThanOrEqual(MIN_BPM);
    expect(pieceDropBpm(100, 2, 1, 99)).toBe(99);
  });

  it('the scheduler\'s run ladder asks the engine\'s step: two clean whole runs, the next one step up', () => {
    const minuet = parseMusicXml(fs.readFileSync(path.join(root, 'src/content/library/minuet-g-anh114.musicxml'), 'utf8'));
    const notesOf = (b: number) => minuet.notes.filter((n) => n.bar === b).length;
    const clean = (from: number, to: number): RepResult => {
      const barNotes: Record<number, number> = {};
      for (let b = from; b <= to; b++) barNotes[b] = notesOf(b);
      return { acc: 1, timingOk: true, barNotes, barErrors: {}, errorBar: null };
    };
    let plan: PlanState = startDay(adoptBalanced(planSeed(minuet, { target: 120 }, '2026-12-18'), minuet, 'piece:test'), '2026-12-18', { now: new Date('2026-12-18T08:00:00Z') });
    const asks: number[] = [];
    for (let i = 0; i < 4; i++) {
      const t = nextTask(plan)!;
      asks.push(t.tempo);
      plan = recordRep(plan, t, clean(t.from, t.to), new Date(Date.parse('2026-12-18T08:00:00Z') + i * 40_000)).state;
    }
    // three takes on the same bars, each asked one climb step over the last (the visit's own climb, never a flat share)
    expect(asks[1]).toBeGreaterThan(asks[0]);
    expect(asks[2]).toBeGreaterThan(asks[1]);
  });
});
