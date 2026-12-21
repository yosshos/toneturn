// Owner 2026-12-21: the take that credits a piece says so at once (what it counts at and why), and, below the piece's own level,
// what would earn the full level. One reason text (creditCard.ts reasonSegs), shared with the level-up line and the page line.
import { describe, expect, it, beforeEach } from 'vitest';
import { createElement, Fragment } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { creditCardOf, fullLevelOptions, nextSegs, reasonSegs, segsText } from '../src/engine/piece/creditCard';
import { clearCreditTold, markCreditTold } from '../src/engine/piece/creditSeen';
import { CREDIT_FULL, creditShare, creditedTier, repStateOf } from '../src/engine/piece/repState';
import { repCtxOf } from '../src/engine/repertoireArea';
import { CLEAN_ACC } from '../src/engine/piece/coach';
import type { PlanState, RepLog } from '../src/engine/piece/coach';
import { PieceCredit } from '../src/ui/PieceCredit';
import { registerProgressStores } from '../src/ui/courseProgress';
import { riseWhyLine } from '../src/ui/LevelUp';

const TARGET = 120;
const END = 75;
const run = (tempo: number, acc: number, at = '2026-12-21T16:02:35Z', o: Partial<RepLog> = {}): RepLog => ({ at, chunk: 'w', tempo, acc, clean: acc >= 0.95, from: 0, to: END, u: tempo / TARGET, ...o }) as RepLog;
const plan = (log: RepLog[]): PlanState =>
  ({ target: TARGET, chunks: [{ id: 'w', kind: 'chunk', from: 0, to: END, tempo: TARGET, status: 'open', recent: [], fails: 0, downs: 0, best: 0 }], order: ['w'], cursor: 'w', upsInRow: 0, repsOnCursor: 0, totalUps: 0, loop: null, burst: null, warm: [], day: '2026-12-21', fullRuns: [], done: false, log }) as unknown as PlanState;
const sp = { id: 'lib:clementi-36-1-i', libId: 'clementi-36-1-i', instrument: 'piano' as const };
const NOW = '2026-12-21T17:00:00Z';
const take = (before: RepLog[], t: RepLog) => {
  const pb = plan(before);
  const pa = plan([...before, t]);
  const ctx = repCtxOf({ ...sp, plan: pa }, NOW);
  return { card: creditCardOf(repStateOf(pb, ctx), repStateOf(pa, ctx), ctx, TARGET), ctx };
};

describe('the card appears on the crediting take only', () => {
  it('the first clean run that scores: a card; the same run again: none; a non-clean take: none', () => {
    const first = take([], run(101, 0.97));
    expect(first.card).not.toBeNull();
    expect(first.card!.ev).toMatchObject({ tempo: 101, target: TARGET, acc: 97, slower: true });
    // a second take that changes nothing (same credit)
    expect(take([run(101, 0.97)], run(101, 0.97, '2026-12-21T16:10:00Z')).card).toBeNull();
    // a take below the gate or the score
    expect(take([], run(101, 0.9, undefined, { clean: false })).card).toBeNull();
    expect(take([], run(Math.round(0.6 * TARGET), 1)).card).toBeNull();
    // a take of a chunk (not the whole piece) never credits
    expect(take([], run(120, 1, undefined, { from: 0, to: 10 })).card).toBeNull();
  });
  it('a take that raises the credited level shows the card again', () => {
    const { card } = take([run(101, 0.97)], run(120, 1, '2026-12-21T16:20:00Z'));
    expect(card).not.toBeNull();
    expect(card!.ev.slower).toBe(false);
  });
});

describe('the next-target line only when the credited level is below the piece\'s own', () => {
  it('credited below the piece: the options are computed from the rule-B constants', () => {
    const { card, ctx } = take([], run(101, 0.97));
    expect(card!.ev.level).toBeLessThan(card!.own);
    expect(card!.next.length).toBeGreaterThan(0);
    for (const o of card!.next) {
      // every option really earns the full level, and one ♩ less does not
      expect(creditedTier(o.bpm / TARGET, ctx, o.acc / 100)!.tier).toBeGreaterThanOrEqual(card!.own);
      expect(creditedTier((o.bpm - 1) / TARGET, ctx, o.acc / 100)?.tier ?? -1).toBeLessThan(card!.own);
    }
    expect(card!.next[0]).toEqual({ bpm: Math.ceil(CREDIT_FULL * TARGET - 1e-9), acc: 100 });
    expect(creditShare(card!.next[0].bpm / TARGET, 1)).toBeGreaterThanOrEqual(CREDIT_FULL);
    expect(card!.next[1].acc).toBe(Math.round(CLEAN_ACC * 100));
    expect(card!.next[1].bpm).toBeGreaterThan(card!.next[0].bpm);
  });
  it('credited at the piece\'s own level: no next line', () => {
    const { card } = take([], run(TARGET, 1));
    expect(card!.ev.level).toBe(card!.own);
    expect(card!.next).toEqual([]);
    const h = renderToStaticMarkup(createElement(PieceCredit, { card: card!, lang: 'en' }));
    expect(h).not.toContain('data-piece-credit-next');
    const below = renderToStaticMarkup(createElement(PieceCredit, { card: take([], run(101, 0.97)).card!, lang: 'en' }));
    expect(below).toContain('data-piece-credit-next');
  });
  it('options are empty when nothing below the target earns it', () => {
    expect(fullLevelOptions({ level: 3, verified: true }, TARGET, 5)).toEqual([]);
  });
});

describe('the words: one reason, numbers in their own isolates, רמה never דרגה', () => {
  const ev = { tempo: 101, target: 120, acc: 97, level: 1, slower: true };
  it('en: "♩101 of 120 (84%), 97% notes"', () => {
    expect(segsText(reasonSegs(ev, 'en'), 'en')).toBe('♩101 of 120 (84%), 97% notes');
  });
  it('he: each number is an isolate; the next line says רמה', () => {
    const t = segsText(reasonSegs(ev, 'he'), 'he');
    expect(t).toContain('מתוך');
    expect(t).toMatch(/⁦♩101⁩/);
    const n = segsText(nextSegs([{ bpm: 103, acc: 100 }, { bpm: 108, acc: 95 }], 'רמה 2', 'he'), 'he');
    expect(n).toContain('רמה 2');
    expect(n).not.toContain('דרגה');
  });
  it('the card and the page line share the reason; the card in Hebrew has no דרגה', () => {
    const { card } = take([], run(101, 0.97));
    const he = renderToStaticMarkup(createElement(PieceCredit, { card: card!, lang: 'he' }));
    expect(he).toContain('<bdi');
    expect(he).toContain('רמה');
    expect(he).not.toContain('דרגה');
  });
});

describe('the level-up does not repeat the reason a card already gave (level-up second, card first)', () => {
  const rec = { id: 'keys:classical:repertoire:1', course: 'keys', area: 'repertoire', from: 0, to: 1, at: '2026-12-21T16:20:10.157Z', day: '2026-12-21', track: 'classical' } as never;
  const pieces = [{ id: 'lib:clementi-36-1-i', libId: 'clementi-36-1-i', plan: { target: 120, rep: { learned: { u: 101 / 120, acc: 0.97, tier: 1, runs: [], at: '2026-12-21T16:02:35Z' } } } }];
  beforeEach(() => clearCreditTold());
  it('no card yet: the level-up carries the reason; after the card: the piece and the level only', () => {
    registerProgressStores({ pieces: pieces as never });
    const html = (l: 'en' | 'he') => renderToStaticMarkup(createElement(Fragment, null, riseWhyLine(rec, l)));
    expect(html('en')).toContain('97%');
    expect(html('en')).toMatch(/101/);
    markCreditTold('lib:clementi-36-1-i', '2026-12-21T16:02:35Z');
    expect(html('en')).not.toContain('97%');
    expect(html('en')).toMatch(/counts at level 1/);
    expect(html('he')).not.toContain('97%');
    expect(html('he')).toContain('נספרת');
  });
});

describe('reason above the target (owner 2026-12-21: tempo above the target never makes up for wrong notes)', () => {
  it('says above the target and keeps the accuracy', async () => {
    const { reasonSegs, segsText } = await import('../src/engine/piece/creditCard');
    const en = segsText(reasonSegs({ tempo: 126, target: 120, acc: 98, slower: false }, 'en'), 'en');
    expect(en).toBe('♩126, above the target ♩120, 98% notes');
    const at = segsText(reasonSegs({ tempo: 120, target: 120, acc: 98, slower: false }, 'en'), 'en');
    expect(at).toBe('♩120, the target tempo, 98% notes');
  });
});
