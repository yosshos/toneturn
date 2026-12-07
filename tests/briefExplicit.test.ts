// SPEC-DIAGNOSTIC-FEEDBACK Phase 0 (§1, §8 rule B1): the owner played contrary motion where the task was parallel. The
// A-6 speed stage after A-5 contrary now says "parallel" in its brief, its title and its spoken line; the task kind
// changes on every variant axis; hands-together scales and arpeggios always name their motion; a return to a variant
// briefed earlier is marked (compact line + the coach's phrase, no brief page).
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families, itemTargetBpm } from '../src/engine/drills/plan';
import { coachAfter, coachStart, coachTake, type CoachState, type CoachTake } from '../src/engine/drills/coach';
import { applyTake, newItem } from '../src/engine/drills/ladder';
import { withStageTake } from '../src/engine/drills/rubato';
import { bandOfBpm, thresholds } from '../src/engine/drills/analyze';
import { DEFAULT_DRILL_SETTINGS, type Drill, type DrillSpec, type ItemState, type TakeMetrics } from '../src/engine/drills/types';
import { keySessionLadder } from '../src/engine/drills/stages';
import { generate, type FamilyDef } from '../src/engine/drills/generate';
import { briefStateOf, needsBrief, taskBriefOf, taskKindOf, variantParts } from '../src/engine/drills/taskBrief';
import { specSwitch } from '../src/engine/drills/keyCoach';
import { PHRASES, coachPhraseList } from '../src/engine/drills/coachPhrases';

const T0 = Date.parse('2026-11-29T10:00:00');

function clean(t: CoachTake): TakeMetrics {
  const th = thresholds(bandOfBpm(t.drill, t.bpm));
  return { verdict: 'clean', bpm: t.bpm, nps: t.nps ?? 0, accuracy: 1, wrong: 0, missing: 0, timingMean: 0, timingSD: t.stage === 'free' ? null : 0.3 * th.sd, cvR: null, cvL: null, handsMean: null, handsAbs: null, chordSpread: null, velSD: null, velMean: null, bandHit: null, slope: null, r2: null, accentGap: null, hesitations: 0 } as unknown as TakeMetrics;
}

/** A fresh A-major key session, every take clean: each take with the line said after it. */
function session(root = 9) {
  const items: Record<string, ItemState> = {};
  const fam = keySessionLadder(families('piano'), root, 'major', 3, items, { instrument: 'piano', now: T0 }) as FamilyDef;
  let now = T0;
  let c: CoachState = coachStart(fam, items, 'fifths-up', now, { noProbe: true });
  const out: { t: CoachTake; say: string[]; sayHe: string[] }[] = [];
  for (let n = 0; n < 300; n++) {
    const t = coachTake(fam, c, items, 'fifths-up', () => true);
    const m = clean(t);
    const d = t.drill;
    const st0 = items[d.itemId] ?? newItem(d);
    items[d.itemId] = t.stage === 'free' ? withStageTake(st0, 'free', m) : applyTake(st0, m, t.bpm, new Date(now).toISOString(), DEFAULT_DRILL_SETTINGS, { targetBpm: itemTargetBpm(d) }).state;
    now += 40_000;
    const nx = coachAfter(fam, c, t, m, items, 'fifths-up', now, () => true);
    for (const x of nx.items ?? []) items[x.itemId] = { ...(items[x.itemId] ?? x), stages: x.stages } as ItemState;
    out.push({ t, say: nx.line.say ?? [], sayHe: nx.line.sayHe ?? [] });
    c = nx.state;
    if (nx.end) break;
  }
  return out;
}

const briefOf = (t: CoachTake) => taskBriefOf(t.drill, { level: t.level.id, ...(t.stageInfo ? { stage: { code: t.stageInfo.code, what: t.stageInfo.brief } } : {}) });

describe("the owner's case: A-5 contrary, then A-6", () => {
  const takes = session();
  const i = takes.findIndex((x, k) => k > 0 && x.t.stageInfo?.code === 'A-6' && takes[k - 1].t.stageInfo?.code === 'A-5');

  it('A-6 follows A-5 in the session', () => {
    expect(i).toBeGreaterThan(0);
    expect(takes[i - 1].t.drill.spec.motion).toBe('contrary');
  });
  it('the spoken line into A-6 says "parallel" (en recorded phrase, he text)', () => {
    expect(takes[i - 1].say).toContain(PHRASES.parallel.en);
    expect(takes[i - 1].sayHe).toContain(PHRASES.parallel.he);
  });
  it('the A-6 brief and title say "parallel", in both languages', () => {
    const b = briefOf(takes[i].t);
    expect(b.what.en).toMatch(/parallel/);
    expect(b.what.he).toMatch(/מקבילה/);
    expect(b.how.en).toMatch(/parallel/);
    expect(takes[i].t.drill.title.en).toMatch(/parallel/);
    expect(takes[i].t.drill.title.he).toMatch(/תנועה מקבילה/);
  });
  it('the A-6 brief opens: its kind differs from A-5 (stage and motion)', () => {
    const a5 = briefOf(takes[i - 1].t).kind;
    const a6 = briefOf(takes[i].t).kind;
    expect(needsBrief(a5, a6, new Set([a5]))).toBe(true);
  });
  it('the closing visit back to the scale names "parallel" too', () => {
    const cl = takes.filter((x) => x.t.stageInfo?.closing && x.t.drill.spec.hands === 'RL' && (x.t.drill.spec.motion ?? 'parallel') === 'parallel');
    expect(cl.length).toBeGreaterThan(0);
    for (const x of cl) {
      expect(briefOf(x.t).what.en).toMatch(/parallel/);
      expect(x.t.drill.title.en).toMatch(/parallel/);
    }
    // the line that enters the closing visit says it
    const k = takes.findIndex((x) => x.t.stageInfo?.closing);
    expect(takes[k - 1].say).toContain(PHRASES.parallel.en);
  });
  it('the A-3 wording is no longer "one octave apart"', () => {
    const a3 = takes.find((x) => x.t.stageInfo?.code === 'A-3');
    if (a3) {
      expect(a3.t.stageInfo!.brief.en).not.toMatch(/one octave apart/);
      expect(a3.t.stageInfo!.brief.en).toMatch(/an octave apart/);
    }
  });
});

describe('taskKindOf: every variant axis is part of the task kind', () => {
  const base: DrillSpec = { family: 'scales', kind: 'scale', key: 0, hands: 'RL', octaves: 2 };
  const kind = (o: Partial<DrillSpec>) => taskKindOf({ spec: { ...base, ...o } } as Drill, { level: 'L', stage: { code: 'X', what: { en: '', he: '' } } });
  const axes: [string, Partial<DrillSpec>][] = [
    ['motion', { motion: 'contrary' }],
    ['octaves', { octaves: 1 }],
    ['scale type', { scale: 'melodic' }],
    ['minor', { minor: true }],
    ['note value', { perBeat: 4 }],
    ['swing', { swing: true }],
    ['rhythm variant', { variant: 'dotted' }],
  ];
  for (const [name, o] of axes) it(`${name} changes the kind`, () => expect(kind(o)).not.toBe(kind({})));
  it('the key and the tempo do not', () => {
    expect(kind({ key: 7 })).toBe(kind({}));
    expect(kind({ tempo: 90 })).toBe(kind({}));
  });
  it('explicit parallel = the default motion; one hand has no motion', () => {
    expect(kind({ motion: 'parallel' })).toBe(kind({}));
    expect(kind({ hands: 'R', motion: 'contrary' })).toBe(kind({ hands: 'R' }));
  });
});

describe('titles: hands-together scales and arpeggios always name their motion', () => {
  const specs = families('piano').flatMap((f) => f.levels.flatMap((l) => l.specs)) as DrillSpec[];
  // (hand-over-hand, arp-hoh: the hands take turns, never together — no motion to name)
  const ht = specs.filter((s) => s.hands === 'RL' && /^(scale|arpeggio|arp-|mode$)/.test(s.kind) && s.kind !== 'arp-hoh' && (s.motion ?? 'parallel') === 'parallel');
  it('there are such items', () => expect(ht.length).toBeGreaterThan(10));
  it('every one says "parallel" (en) and "תנועה מקבילה" (he)', () => {
    for (const s of ht) {
      const d = generate({ ...s, key: 9 });
      expect(d.title.en, d.itemId).toMatch(/parallel/);
      expect(d.title.he, d.itemId).toMatch(/תנועה מקבילה/);
    }
  });
  it('one hand alone does not', () => {
    expect(generate({ family: 'scales', kind: 'scale', key: 9, hands: 'R', octaves: 2 }).title.en).not.toMatch(/parallel/);
    expect(generate({ family: 'arpeggios', kind: 'arpeggio', key: 9, hands: 'L', octaves: 2 }).title.en).not.toMatch(/parallel/);
  });
  it('an arpeggio hands together says it', () => {
    expect(generate({ family: 'arpeggios', kind: 'arpeggio', key: 9, hands: 'RL', octaves: 2 }).title.en).toMatch(/parallel/);
  });
});

describe('rule B1 at run time: the default is named against the item played before', () => {
  const sc: DrillSpec = { family: 'scales', kind: 'scale', key: 9, hands: 'RL', octaves: 2 };
  it('the spoken switch names every changed axis, the default too', () => {
    expect(specSwitch({ ...sc, motion: 'contrary' }, sc)).toContain('parallel');
    expect(specSwitch(sc, { ...sc, motion: 'contrary' })).toContain('contrary');
    expect(specSwitch({ ...sc, motion: 'third' }, sc)).toContain('parallel');
    expect(specSwitch({ ...sc, swing: true }, sc)).toContain('straight');
    expect(specSwitch({ ...sc, variant: 'dotted' }, sc)).toContain('even');
    expect(specSwitch({ ...sc, scale: 'melodic' }, sc)).toContain('major');
    expect(specSwitch(sc, { ...sc, perBeat: 4 })).toContain('sixteenths');
  });
  it('a sequence: the how line names straight / even only after an item that differed', () => {
    const seq: DrillSpec[] = [{ ...sc, kind: 'x', swing: true }, { ...sc, kind: 'x' }, { ...sc, kind: 'x' }, { ...sc, kind: 'x', variant: 'dotted' }, { ...sc, kind: 'x' }];
    const lines = seq.map((s, k) => variantParts(s, k ? [seq[k - 1]] : []).map((p) => p.en));
    expect(lines[1]).toContain('straight');
    expect(lines[2]).not.toContain('straight');
    expect(lines[4]).toContain('even notes');
    expect(lines[0]).not.toContain('swing');
  });
  it('every new phrase is in the voice inventory', () => {
    const inv = new Set(coachPhraseList());
    for (const id of ['parallel', 'apart3', 'apart6', 'apart10', 'formula', 'straight', 'swing', 'even', 'rhythm', 'major', 'harmonic', 'melodic', 'natural', 'otherScale'] as const) expect(inv.has(PHRASES[id].en)).toBe(true);
  });
});

describe('a return to a variant briefed earlier', () => {
  it('first appearance opens the brief; a return is compact; a repeat is silent', () => {
    const seen = new Set<string>();
    const seq = ['par', 'con', 'par', 'par'];
    let last: string | null = null;
    const got: string[] = [];
    for (const k of seq) {
      got.push(briefStateOf(last, k, seen));
      seen.add(k);
      last = k;
    }
    expect(got).toEqual(['open', 'open', 'compact', 'none']);
  });
  it('the owner rule stays: a return never reopens the brief page (needsBrief false)', () => {
    expect(needsBrief('con', 'par', new Set(['par', 'con']))).toBe(false);
  });
});
