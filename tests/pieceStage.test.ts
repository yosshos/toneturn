// Owner 2026-12-12: the piece session exit shows "whole piece ♩99 → ♩122 / ♩140" in place of "playable 100% · same";
// the numbers come through ui/pieceStage.ts (the piece coach's pieceStageSummary, a stub hook until it is merged).
import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { PieceSummary } from '../src/ui/PieceSummary';
import { pieceStageOf, setPieceStageSummary } from '../src/ui/pieceStage';
import type { PieceSummaryData } from '../src/engine/piece/summary';

const data = { done: false, takes: 6, clean: 3, minutes: 12, closest: null, tempo: null, newBars: [], playable: { before: 1, after: 1, minTempo: 99 }, accuracy: null, cleanPre: [], did: { probe: false, from: 0, to: 7, passages: 1 }, pace: null, weak: [], spark: null, mastery: { before: [], after: [] }, allMic: false } as PieceSummaryData;
const render = (lang: 'en' | 'he', whole?: { from: number | null; to: number; target: number } | null) =>
  renderToStaticMarkup(createElement(PieceSummary, { lang, data, words: { title: 'T', lines: [], small: '', streak: null, weak: [] }, barLabels: [], bars: (a: number, b: number) => `${a}–${b}`, onDone: () => {}, whole }));

describe('the whole-piece tile', () => {
  it('replaces the playable share: start → now, of the target', () => {
    const en = render('en', { from: 99, to: 122, target: 140 });
    expect(en).toContain('data-sum-tile="whole"');
    expect(en).not.toContain('data-sum-tile="playable"');
    expect(en).toContain('♩99 → ♩122');
    expect(en).toMatch(/whole piece, of <bdi dir="ltr">♩140<\/bdi>/);
    expect(render('he', { from: 99, to: 122, target: 140 })).toContain('כל היצירה, מתוך');
  });
  it('without it the playable tile stays', () => {
    expect(render('en')).toContain('data-sum-tile="playable"');
  });
  it('a broken plan gives no line; the hook can be swapped', () => {
    const sp = { piece: {} as never, plan: {} as never };
    expect(pieceStageOf(sp)).toBeNull();
    setPieceStageSummary(() => ({ stage: 'perform', final: true, tempo: 122, target: 140, remaining: null }));
    expect(pieceStageOf(sp)?.tempo).toBe(122);
    setPieceStageSummary(null);
  });
});
