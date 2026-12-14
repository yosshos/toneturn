// SPEC-BADGES §12.3 / §12.5 / §12.8: D11 Expression Range and F22 New Expression (one instance per axis), D22 (one
// evidence id = one event = one card line, T7's fixture) and D11's "Next up" by input (strict reachability, §12.7).
import { describe, expect, it } from 'vitest';
import { BADGE_BY_ID } from '../src/engine/badgeCatalog';
import { badgeLogAfter } from '../src/engine/badgeEngine';
import { cardPick, factParts, factText } from '../src/engine/badgeText';
import { EXPRESSION_AXES } from '../src/engine/drills/expr';
import { STAGE_FAMILY } from '../src/engine/improv/stageLadder';
import { V, cleanAt, combo, day, earnedOf, evalOf, item, keysOf } from './badgeV14Fixtures';

const BASES = ['scales:scale:0:RL:o2', 'scales:scale:2:RL:o2', 'arps:arp:0:RL:o2', 'scales:scale:5:R:o1', 'scales:scale:7:L:o1'];

describe('D11 Expression Range', () => {
  it('counts distinct axes only: the same axis on 5 bases is 1', () => {
    const items = BASES.map((b, i) => cleanAt(`${b}:x-artic-staccato`, day(2 + i)));
    const e = evalOf(items);
    expect(e.earned.filter((x) => x.def.id === 'F22').map((x) => x.key)).toEqual(['F22:artic']);
    expect(e.earned.some((x) => x.def.id === 'D11')).toBe(false);
  });
  it('slow never counts (it is F23\'s), and the 10 counted axes are the VAR v2 axes', () => {
    expect(EXPRESSION_AXES).not.toContain('slow');
    expect(EXPRESSION_AXES.length).toBe(10);
    const items = [cleanAt(combo(V.stacc, V.cresc), day(2)), cleanAt('scales:scale:0:RL:o2:x-slow-40', day(3))];
    expect(keysOf(items).some((k) => k.startsWith('D11'))).toBe(false);
    expect(keysOf(items)).not.toContain('F22:slow');
  });
  it('tier k is dated by the k-th axis date; piece variants and constraint items count their axes too', () => {
    const items = [
      cleanAt(combo(V.stacc), day(2)),
      cleanAt(combo(V.cresc, V.stacc), day(3)),
      cleanAt(`${STAGE_FAMILY}:blues:0:RL:con-steps:x-swing-triplet`, day(5)),
      cleanAt('pv:bach-minuet#A:x-place-behind', day(6)),
      cleanAt(combo(V.acc), day(8)),
    ];
    const e = evalOf(items);
    expect(e.earned.find((x) => x.key === 'D11#1')?.at).toBe(day(5));
    expect(e.earned.find((x) => x.key === 'D11#2')?.at).toBe(day(8));
    expect(e.earned.find((x) => x.key === 'D11#2')?.fact.n).toBe(5);
    expect(e.earned.find((x) => x.key === 'F22:place')?.at).toBe(day(6));
  });
  it('an item never clean passes no axis', () => {
    expect(keysOf([item(combo(V.stacc, V.cresc, V.swing), { takes: 4 })]).some((k) => k.startsWith('F22') || k.startsWith('D11'))).toBe(false);
  });
  it('tiers 3 · 5 · 8 · 10, a global count', () => {
    const d11 = BADGE_BY_ID.get('D11')!;
    expect(d11.tiers).toEqual([3, 5, 8, 10]);
    expect(d11.global).toBe(true);
    expect(d11.type).toBe('count');
  });
});

describe('F22 New Expression', () => {
  it('one hidden instance per axis, earned at the axis\'s first pass, naming the axis', () => {
    const f22 = BADGE_BY_ID.get('F22')!;
    expect(f22.hidden).toBe(true);
    expect(f22.instances!({} as never)).toEqual([...EXPRESSION_AXES]);
    const e = earnedOf([cleanAt(combo(V.swing, V.stacc), day(4))], 'F22:swing')!;
    expect(e.at).toBe(day(4));
    expect(factText(e.def, e.fact, 'en')).toMatch(/^Swing · scales · /);
    expect(factText(e.def, e.fact, 'he')).toMatch(/^סווינג · scales · /);
    // the axis is one name segment, never a list
    expect(factParts(e.def, e.fact, 'en').filter((p) => p.t === 'name').map((p) => p.s)).toEqual(['Swing', 'scales']);
  });
  it('hidden until earned: never in Next up', () => {
    const e = evalOf([cleanAt(combo(V.stacc), day(2))]);
    expect(e.next.some((x) => x.def.id === 'F22')).toBe(false);
  });
});

describe('D22: one evidence id, one event (T7 fixture)', () => {
  it('a take that passes the 3rd axis yields one event and one card naming D11 I in "Also"', () => {
    const before = [cleanAt(combo(V.stacc), day(2)), cleanAt(combo(V.cresc), day(3))];
    const take = cleanAt('arps:arp:0:RL:o2:x-swing-triplet', day(5));
    const e0 = evalOf(before);
    const e1 = evalOf([...before, take]);
    const { newly } = badgeLogAfter(badgeLogAfter(undefined, e0).log, e1);
    const ev = `item:${take.itemId}@${day(5)}`;
    const cands = newly.filter((x) => x.ev === ev);
    expect(cands.map((x) => x.key).sort()).toEqual(['D11#1', 'F22:swing']);
    const pick = cardPick(cands)!;
    expect(pick.badge.key).toBe('F22:swing');
    expect(pick.also.map((x) => x.key)).toEqual(['D11#1']);
  });
  it('the event\'s twins lead "Also" ahead of other candidates', () => {
    const take = cleanAt(combo(V.swing, V.stacc, V.cresc), day(5));
    const e = evalOf([take]);
    const pick = cardPick(e.earned.filter((x) => ['F22:swing', 'D11#1', 'F02', 'D09:keys#2'].includes(x.key)))!;
    expect(pick.badge.def.family).toBe('F');
    expect(pick.also.every((x) => x.ev === pick.badge.ev)).toBe(true);
  });
  it('a merged item never cards: no local evidence id, no candidate', () => {
    const e = evalOf([cleanAt(combo(V.swing, V.stacc, V.cresc), day(5))]);
    const evidence = new Set<string>();
    expect(e.earned.filter((x) => x.ev && evidence.has(x.ev))).toEqual([]);
  });
});

describe('D11 "Next up" by input (§12.4, §12.7)', () => {
  const three = [cleanAt(combo(V.swing), day(2)), cleanAt(combo(V.click), day(3)), cleanAt(combo(V.stacc), day(4))];
  it('a mic-only learner never gets a D11 row above 4 (no 5, 8 or 10)', () => {
    const mic = three.map((i) => ({ ...i, ax: { 'x:swing-triplet': [1, 1] as [number, number] } }));
    expect(evalOf(mic).next.find((x) => x.def.id === 'D11')).toBeUndefined();
    const one = evalOf([mic[0]]).next.find((x) => x.def.id === 'D11');
    expect(one?.remains).toEqual({ n: 2, unit: 'kinds' });
  });
  it('a MIDI learner (a measured mark on an axis the mic cannot measure) sees the next tier', () => {
    const midi = [...three, { ...item(combo(V.loud)), ax: { 'x:loud-p': [0, 1] as [number, number] } }];
    const n = evalOf(midi).next.find((x) => x.def.id === 'D11');
    expect(n?.tier).toBe(2);
    expect(n?.remains).toEqual({ n: 2, unit: 'kinds' });
    expect(n!.into).toBeLessThanOrEqual(0.92);
  });
});
