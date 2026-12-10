// SPEC-DIAGNOSTIC-FEEDBACK Phase 1b display (§6.1, §7.3, §9, §10): diag-show-channel, diag-reopen, axis-diff (the glyph's
// changed axes), brief-fit (the glyph's size), diag-lines (the spoken parts), and the Line-stage gating of the matcher path.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { generate } from '../src/engine/drills/generate';
import type { DrillSpec, ItemState } from '../src/engine/drills/types';
import { defaultChannel } from '../src/engine/drills/channel';
import { takeChannel } from '../src/engine/channelPlan';
import { glyphOf, taskBriefOf } from '../src/engine/drills/taskBrief';
import { coachPhraseList } from '../src/engine/drills/coachPhrases';
import { diagSayList, lineFor, CATALOGUE } from '../src/engine/diagnose/lines';
import { LINE_LIVE, lineShown } from '../src/engine/diagnose/cases';
import { diagnose } from '../src/engine/diagnose';
import { gateProp, gateReopen, gateSeen, gateStart, VariantGlyph } from '../src/ui/TaskBrief';
import { diagHead, fastPolicy, heSays, markShown, shownLine } from '../src/ui/diagFast';
import { gateClear } from '../src/ui/TaskBrief';
import { precise, verdictOf } from './diagGen';

const S = (o: Partial<DrillSpec>): DrillSpec => ({ family: 'scales', kind: 'scale', key: 9, hands: 'RL', ...o }) as DrillSpec;
const st = (o: Partial<ItemState> = {}): ItemState => ({ itemId: 'x', family: 'k-read', key: 0, hands: 'R', cleanBpm: 0, goalBpm: 60, streak: 0, fails: 0, ewma: { cv: 0, sd: 0, vsd: 0, hands: 0, acc: 1 }, takes: 0, last: '', history: [], ...o });

describe('diag-show-channel', () => {
  const read = { spec: { family: 'k-read' } } as never;
  const ear = { spec: { family: 'k-ear' } } as never;
  it('a first take is fresh; the looked mark (per run / fgDay / persisted lookedAt) makes it -known', () => {
    expect(defaultChannel(read, undefined)).toBe('page-sight');
    expect(defaultChannel(read, undefined, true)).toBe('page-known');
    expect(defaultChannel(read, st({ lookedAt: '2026-11-29T00:00:00Z' }))).toBe('page-known');
    expect(defaultChannel(ear, undefined)).toBe('ear-fresh');
    expect(defaultChannel(ear, undefined, true)).toBe('ear-known');
  });
  it('takeChannel passes `looked` through (shown and full / rhythm fades)', () => {
    expect(takeChannel({ drill: read, st: undefined, fade: 'full', byEar: false, shown: false })).toBe('page-sight');
    expect(takeChannel({ drill: read, st: undefined, fade: 'full', byEar: false, shown: false, looked: true })).toBe('page-known');
    expect(takeChannel({ drill: read, st: undefined, fade: 'full', byEar: false, shown: true, looked: true })).toBe('page-known');
  });
  it('channelOf folds a zero-take lookedAt into `looked` on both branches; Show me is not offered under noHear', () => {
    const src = readFileSync('src/ui/Drills.tsx', 'utf8');
    expect(src).toContain('const lookedOf = (d: Drill, st0: ItemState) => lookedIds.current.has(d.itemId) || lookedToday(d.itemId) || !!st0.lookedAt;');
    expect(src).toMatch(/takeChannel\(\{ drill: d, st: st0\.takes \? st0 : undefined, [^}]*looked: lookedOf\(d, st0\) \}\) : defaultChannel\(d, st0, lookedOf\(d, st0\)\)/);
    // SPEC-CLIMB-SYNC §9.2a: a reset also offers Show me (showOffer) — still never under noHear; every Show me is onShow
    expect(src).toMatch(/const onShow = res && \(resLine \|\| showOffer\) && !noHear && hearable\(takeDrill\)/);
    expect((src.match(/onShow=\{onShow\}/g) ?? []).length).toBeGreaterThanOrEqual(2);
    expect(src).not.toMatch(/<DiagLine[^>]*onShow=\{(?!onShow\})/);
    // the level test's strand shows the line only (no Show me, no looked mark)
    const lf = src.slice(src.indexOf('const levelFast = '), src.indexOf('const rung = strand'));
    expect(lf).not.toMatch(/markLooked|lookNow|lookedIds/);
  });
});

describe('diag-reopen', () => {
  const b = taskBriefOf(generate(S({ octaves: 2 })), {});
  it('reopen(kind) opens a repeated kind (none) and a seen kind (compact), with noAuto; Ready clears both', () => {
    let g = gateSeen(gateStart(null), b.kind);
    expect(gateProp(g, b, () => {}).open).toBe(false);
    g = gateReopen(g, b.kind);
    const p = gateProp(g, b, () => {});
    expect(p.open).toBe(true);
    expect(p.noAuto).toBe(true);
    g = gateSeen(g, b.kind);
    const q = gateProp(g, b, () => {});
    expect(q.open).toBe(false);
    expect(q.noAuto).toBeUndefined();
    // a return that changes the motion opens (owner 2026-12-06); Q41: it counts in by itself (no noAuto); a reopen keeps it open
    const other = taskBriefOf(generate(S({ octaves: 2, motion: 'contrary' })), {});
    let h = gateSeen(gateSeen(gateStart(null), b.kind), other.kind);
    expect(gateProp(h, b, () => {}).open).toBe(true);
    expect(gateProp(h, b, () => {}).noAuto).toBeUndefined();
    h = gateReopen(h, b.kind);
    expect(gateProp(h, b, () => {}).open).toBe(true);
  });
  it('DrillTake\'s briefAuto honours noAuto; the next brief of the kind auto-starts as today', () => {
    const src = readFileSync('src/ui/DrillTake.tsx', 'utf8');
    expect(src).toContain('const briefAuto = briefAutoArmed({ autoMs: briefAutoMs, flowing: autoStart, open: briefOpen, noAuto: brief?.noAuto');
  });
});

describe('axis-diff (the glyph and the how line)', () => {
  it('the changed axes against the previous item: motion, hands, octaves, note value, swing', () => {
    expect(glyphOf(S({ octaves: 2 }), { hands: 'RL', motion: 'contrary', octaves: 2 })!.changed).toEqual(['motion']);
    expect(glyphOf(S({ octaves: 2 }), { hands: 'R', octaves: 2 })!.changed).toEqual(['hands']);
    expect(glyphOf(S({ octaves: 2 }), { hands: 'RL', octaves: 1 })!.changed).toEqual(['octaves']);
    expect(glyphOf(S({ octaves: 2, swing: true }), { hands: 'RL', octaves: 2 })!.changed).toEqual(['swing']);
    expect(glyphOf(S({ octaves: 2 }), null)!.changed).toEqual([]);
    // the owner's case A-5 → A-6: "parallel" named on the how line, the motion strips in the accent
    const brief = taskBriefOf(generate(S({ octaves: 2 })), { prev: { hands: 'RL', motion: 'contrary', octaves: 2 } });
    expect(brief.how.en).toContain('parallel');
    expect(brief.glyph?.changed).toEqual(['motion']);
    // no glyph off the piano
    expect(glyphOf({ ...S({}), instrument: 'guitar' } as DrillSpec, null)).toBeUndefined();
  });
});

describe('brief-fit (the variant glyph)', () => {
  it('24 px on the card and 16 px on the line; never wider than 72 px; the changed axis in the accent class', () => {
    const g = glyphOf(S({ octaves: 2, perBeat: 3 }), { hands: 'RL', motion: 'contrary', octaves: 2 })!;
    const card = renderToStaticMarkup(createElement(VariantGlyph, { g, size: 24 }));
    const line = renderToStaticMarkup(createElement(VariantGlyph, { g, size: 16 }));
    const dim = (h: string) => ({ w: Number(/width="([\d.]+)"/.exec(h)![1]), h: Number(/height="([\d.]+)"/.exec(h)![1]) });
    expect(dim(card).h).toBe(24);
    expect(dim(card).h).toBeLessThanOrEqual(28);
    expect(dim(card).w).toBeLessThanOrEqual(72);
    expect(dim(line).h).toBe(16);
    expect(card).toContain('vg-on');
    expect(card).not.toMatch(/stroke="#|fill="#/);
  });
});

describe('diag-lines (spoken parts)', () => {
  const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
  it('every spoken part is a fixed English phrase in coachPhraseList, ≤ 12 words, no emoji', () => {
    const inv = new Set(coachPhraseList());
    for (const x of diagSayList()) {
      expect(inv.has(x)).toBe(true);
      expect(words(x)).toBeLessThanOrEqual(12);
      expect(/\p{Extended_Pictographic}/u.test(x)).toBe(false);
    }
    expect(lineFor({ case: 'motion', played: 'contrary' }).say).toEqual(['You played contrary motion.', 'This one is parallel.']);
    // a value that is not recorded (a key) is shown only, with a generic spoken part
    expect(lineFor({ case: 'key', played: { name: 'G', minor: false }, intended: { name: 'A', minor: false } }).say).toEqual(['That was another key.']);
    expect(CATALOGUE.length).toBeGreaterThan(40);
  });
  it('the coach line: the diagnosis replaces "Not yet." and its spoken head; Hebrew is not spoken', () => {
    const d = lineFor({ case: 'motion', played: 'contrary' });
    const l = diagHead({ en: 'Not yet. Again.', he: 'עוד לא. שוב.', say: ['Not yet.', 'Again.'], sayHe: ['עוד לא.', 'שוב.'] }, d);
    expect(l.en).toBe(`${d.en} Again.`);
    expect(l.he).toBe(`${d.he} שוב.`);
    expect(l.say).toEqual([...d.say!, 'Again.']);
    // the Hebrew drops only the diagnosis part: the rest of the coach's line is still spoken
    expect(heSays(l)).toEqual(['שוב.']);
    // a line without sayHe: its own Hebrew sentences after the diagnosis
    const g = diagHead({ en: 'Not yet. Now: A major.', he: 'עוד לא. עכשיו: לה מז׳ור.' }, d);
    expect(heSays(g)).toEqual(['עכשיו: לה מז׳ור.']);
    // an ordinary line speaks as before
    expect(heSays({ en: 'Clean.', he: 'נקי. מהר יותר.' })).toEqual(['נקי.', 'מהר יותר.']);
    expect(heSays({ en: 'x', he: 'y', sayHe: ['z'] })).toEqual(['z']);
    // the void line: quiet in Hebrew
    expect(heSays({ ...d, quietHe: true })).toEqual([]);
  });
});

describe('Line-stage gating (§9)', () => {
  it('no matcher-path case has passed the Line-stage entry yet: a gate pass is shadow (graded, no line)', () => {
    expect(LINE_LIVE.size).toBe(0);
    const I = generate(S({ octaves: 2 }));
    const C = generate(S({ octaves: 2, motion: 'contrary' }));
    // a near-precise contrary take with jitter: a matcher-path fire, not exact
    const p = precise(C, 80, { jitter: 25, seed: 3 });
    const r = diagnose({ capMs: Infinity, site: 'drill', drill: I, played: p, verdict: verdictOf(I, 80, p).verdict, src: 'midi', clickBpm: 80, timed: true });
    expect(r.diag?.case).toBe('motion');
    expect(lineShown(r.diag)).toBe(false);
    expect(shownLine(r)).toBeNull();
    expect(markShown(r)?.wv?.shown).toBe(false);
  });
  it('a case at the Line stage shows its line; a mic shadow-only case never does; a fast-path line always', () => {
    const live = new Set(['motion'] as const);
    expect(lineShown({ case: 'motion' }, live)).toBe(true);
    expect(lineShown({ case: 'motion', micShadow: true }, live)).toBe(false);
    expect(lineShown({ case: 'key' }, live)).toBe(false);
    expect(lineShown({ case: 'key', fast: true })).toBe(true);
  });
});

describe('Drills.tsx fast-path inputs (fastPolicy)', () => {
  it('slower against the intended goal; credit blocked in checkpoints, probes, challenges, the closing; R7 from the day count', () => {
    const base = { bpm: 60, goalBpm: 60, voidsLeft: true };
    expect(fastPolicy(base)).toEqual({ slower: false, creditBlocked: false, voidsSpent: false });
    expect(fastPolicy({ ...base, bpm: 54 }).slower).toBe(true);
    expect(fastPolicy({ ...base, bpm: 59.5 }).slower).toBe(false);
    for (const k of ['atTarget', 'probe', 'challenge', 'closing'] as const) expect(fastPolicy({ ...base, [k]: true }).creditBlocked).toBe(true);
    expect(fastPolicy({ ...base, voidsLeft: false }).voidsSpent).toBe(true);
    // no H2 step 1: no pending due checks are passed
    expect(fastPolicy(base).pendingDue).toBeUndefined();
    const pd = () => true;
    expect(fastPolicy({ ...base, pendingDue: pd }).pendingDue).toBe(pd);
    const src = readFileSync('src/ui/Drills.tsx', 'utf8');
    expect(src).toContain('const pol = fastPolicy({ atTarget, probe: cTake?.probe, challenge: cTake?.challenge || cTake?.own?.kind === \'fast\', closing: cs?.ks?.closing, bpm, goalBpm: st0.goalBpm, voidsLeft: voidsLeft(d.itemId) });');
  });
  it('another item clears a pending reopen (its noAuto)', () => {
    const b = taskBriefOf(generate(S({ octaves: 2 })), {});
    const g = gateClear(gateReopen(gateSeen(gateStart(null), b.kind), b.kind));
    expect(gateProp(g, b, () => {}).open).toBe(false);
    expect(gateProp(g, b, () => {}).noAuto).toBeUndefined();
  });
});
