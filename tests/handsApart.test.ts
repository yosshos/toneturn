import { describe, expect, it } from 'vitest';
import { CLEAN_BACK, HANDS_NONE, handsNote, handsOffer, handsOfferBars, handsPick, type HandsState, type PartTake } from '../src/engine/piece/handsApart';
import { PIANO } from '../src/engine/piece/instrument';
import { readFileSync } from 'node:fs';

const take = (o: Partial<PartTake> = {}): PartTake => ({ part: '4-7', clean: false, hand: null, errs: { R: 0, L: 2 }, ...o });
const feed = (s: HandsState, ...ts: PartTake[]) => ts.reduce((a, t) => handsNote(a, t).state, s);
const on = { hands: true, both: true };

describe('hands apart: the offer', () => {
  it('one failed take offers nothing', () => {
    expect(handsOffer(feed(HANDS_NONE, take()), on)).toBeNull();
  });
  it('two failed takes of the same part offer, naming the one hand that has the wrong notes', () => {
    expect(handsOffer(feed(HANDS_NONE, take(), take()), on)).toEqual({ hand: 'L', onlyOne: true });
    expect(handsOffer(feed(HANDS_NONE, take({ errs: { R: 3, L: 0 } }), take({ errs: { R: 1, L: 0 } })), on)).toEqual({ hand: 'R', onlyOne: true });
  });
  it('wrong notes in both hands: the hand with more of them first, not "only"', () => {
    expect(handsOffer(feed(HANDS_NONE, take({ errs: { R: 1, L: 3 } }), take({ errs: { R: 1, L: 2 } })), on)).toEqual({ hand: 'L', onlyOne: false });
    expect(handsOffer(feed(HANDS_NONE, take({ errs: { R: 2, L: 1 } }), take({ errs: { R: 2, L: 1 } })), on)).toEqual({ hand: 'R', onlyOne: false });
  });
  it('a clean take between, or another part, starts the count again', () => {
    expect(handsOffer(feed(HANDS_NONE, take(), take({ clean: true, errs: { R: 0, L: 0 } }), take()), on)).toBeNull();
    expect(handsOffer(feed(HANDS_NONE, take(), take({ part: '8-11' })), on)).toBeNull();
  });
  it('no offer without wrong notes to blame (a stop, a slip of time)', () => {
    expect(handsOffer(feed(HANDS_NONE, take({ errs: { R: 0, L: 0 } }), take({ errs: { R: 0, L: 0 } })), on)).toBeNull();
  });
  it('no offer for an instrument with one part, a passage written for one hand, or while a hand is already picked', () => {
    const s = feed(HANDS_NONE, take(), take());
    expect(handsOffer(s, { hands: false, both: true })).toBeNull();
    expect(handsOffer(s, { hands: true, both: false })).toBeNull();
    expect(handsOffer(handsPick(s, 'L', true), on)).toBeNull();
  });
  it('the instrument profile says it: the piano has hands, the guitar parts are no hands', () => {
    expect(PIANO.hands).toBe(true);
    const src = readFileSync('src/engine/piece/handsApart.ts', 'utf-8');
    expect(src).not.toMatch(/'piano'|'guitar'|\.id\s*===/);
  });
});

describe('hands apart: the way back', () => {
  const offered = () => handsPick(feed(HANDS_NONE, take(), take()), 'L', true);
  it('two clean one-hand takes of an offered hand go back to both hands', () => {
    let s = offered();
    let r = handsNote(s, take({ hand: 'L', clean: true }));
    expect(r.back).toBe(false);
    expect(r.state.pick).toBe('L');
    r = handsNote(r.state, take({ hand: 'L', clean: true }));
    expect(r.back).toBe(true);
    expect(r.state).toEqual(HANDS_NONE);
    expect(CLEAN_BACK).toBe(2);
    s = r.state;
    expect(handsOffer(s, on)).toBeNull();
  });
  it('a take that is not clean starts the two again', () => {
    let r = handsNote(offered(), take({ hand: 'L', clean: true }));
    r = handsNote(r.state, take({ hand: 'L', clean: false }));
    r = handsNote(r.state, take({ hand: 'L', clean: true }));
    expect(r.back).toBe(false);
    expect(r.state.pick).toBe('L');
  });
  it('a hand the player chose stays until he changes it', () => {
    let s = handsPick(HANDS_NONE, 'R', false);
    for (let i = 0; i < 4; i++) s = handsNote(s, take({ hand: 'R', clean: true })).state;
    expect(s.pick).toBe('R');
    expect(handsPick(s, null, false).pick).toBeNull();
  });
});

describe('hands apart: the screen keeps the plan out of a one-hand take', () => {
  const src = readFileSync('src/ui/Pieces.tsx', 'utf-8');
  it('a take of a chosen hand goes on with the plan and flow it had (never out.plan / out.flow)', () => {
    const at = src.indexOf('if (chosenHand) {');
    expect(at).toBeGreaterThan(0);
    const block = src.slice(at, src.indexOf("if (out.kind === 'pre')", at));
    expect(block).toMatch(/return after\(plan, flow, /);
    expect(block).not.toMatch(/out\.plan|out\.flow/);
  });
  it('the offer is a button of the result strip, and the choice is there on the take screen', () => {
    expect(src).toMatch(/data-piece-hands-offer/);
    expect(src).toMatch(/data-piece-hands-pick/);
    expect(src).toMatch(/\{handsBtn\}/);
  });
});

describe('hands apart: the offer names the bars the hand will play', () => {
  // (played run 2026-12-25, Invention No. 1: the strip said "Left hand alone, bars 1–4" and, in the same box, "Next: Bars 3–4": the
  // coach narrows the failed part to the bar that broke, and the hand is played on those bars)
  it("the next take's bars, when the coach has narrowed them; else the failed take's", () => {
    expect(handsOfferBars({ from: 0, to: 3 }, { from: 2, to: 3 })).toEqual({ from: 2, to: 3 });
    expect(handsOfferBars({ from: 0, to: 3 }, null)).toEqual({ from: 0, to: 3 });
  });
  it('the offer button is named by them (Pieces.tsx)', () => {
    const src = readFileSync('src/ui/Pieces.tsx', 'utf-8');
    expect(src).toMatch(/const offerBars = task \? handsOfferBars\(task, result\?\.next \?\? null\)/);
    const at = src.indexOf('const handsBtn');
    expect(at).toBeGreaterThan(0);
    expect(src.slice(at, at + 700)).toMatch(/barLabel\(p, offerBars\.from, offerBars\.to/);
    expect(src.slice(at, at + 700)).not.toMatch(/barLabel\(p, task\.from, task\.to/);
  });
});
