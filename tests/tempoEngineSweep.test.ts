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
import { comfortFloorBpm, levelStartBpm, startBpm } from '../src/engine/tempo/drillStart';
import { accidentalShare, complexityOf, crossingShare } from '../src/engine/tempo/complexity';
import { CARRY_KEYS, frame, pieceStartBpm, RETURN_SHARE, stretchTryBpm } from '../src/engine/tempo/start';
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
  'src/engine/drills/warmUp.ts': { n: 1, why: 'tolerance: 2 % equality window' },
  'src/engine/ruleCards.ts': { n: 1, why: 'tolerance: 4 % equality window' },
  // analysis and grading (the tempo is an input, not chosen)
  'src/engine/analysis/keyMastery.ts': { n: 1, why: 'analysis: share of the tempo played' },
  'src/engine/clicks.ts': { n: 1, why: 'grading: tap tempo within 75 %' },
  'src/engine/transcribe.ts': { n: 1, why: 'analysis: the transcription grid reads 80 % of the tempo' },
  'src/engine/rampLevel.ts': { n: 1, why: 'catalogue check: a drum level starts within 10 % above the previous target' },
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
    const s0 = startBpm(items as never, d, tgt);
    for (const level of [0, 4, 8]) expect(startBpm(items as never, d, tgt, undefined, { level })).toBe(s0);
    expect(s0).toBeGreaterThan(0);
  });

  it('1. other-key evidence: carried at CARRY_KEYS whatever the level (a shown tempo is never pulled toward the formula)', () => {
    const other = { ...d, itemId: d.itemId.replace(':0:', ':7:'), spec: { ...d.spec, key: 7 } };
    const items = { [other.itemId]: { ...newItem(other as Drill), takes: 4, cleanBpm: 60, goalBpm: 60, last: '2026-12-17T08:00:00Z', history: [{ at: '2026-12-17T08:00:00Z', bpm: 60, verdict: 'clean' as const }] } };
    const s0 = startBpm(items as never, d, tgt);
    expect(s0).toBe(Math.round(Math.min(tgt, 60 * CARRY_KEYS)));
    for (const level of [0, 8]) expect(startBpm(items as never, d, tgt, undefined, { level })).toBe(s0);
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
