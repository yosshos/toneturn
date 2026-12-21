// Owner 2026-12-21: the level-up card's why line, as the card builds it (riseWhyLine reads the registered progress stores).
import { describe, expect, it } from 'vitest';
import { createElement, Fragment } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { registerProgressStores } from '../src/ui/courseProgress';
import { riseWhyLine } from '../src/ui/LevelUp';

const sp = (libId: string, u: number, at: string, tier: number, target: number) => ({ id: `lib:${libId}`, libId, plan: { target, rep: { learned: { u, tier, runs: [], at } } } });
const rec = { id: 'keys:classical:repertoire:1', course: 'keys', area: 'repertoire', from: 0, to: 1, at: '2026-12-21T16:20:10.157Z', day: '2026-12-21', track: 'classical' } as never;

describe('riseWhyLine', () => {
  registerProgressStores({ pieces: [sp('kohler-190-27', 1, '2026-12-13T16:24:36Z', 1, 120), sp('clementi-36-1-i', 0.647, '2026-12-21T16:02:35Z', 2, 156)] as never });
  it('en: names the piece, its tempo of the target and the level it counts at', () => {
    const h = renderToStaticMarkup(createElement(Fragment, null, riseWhyLine(rec, 'en')));
    expect(h).toContain('Sonatina');
    expect(h).toMatch(/101/);
    expect(h).toMatch(/156/);
    expect(h).toMatch(/counts at level 2/);
  });
  it('he: the same in Hebrew, names in isolates', () => {
    const h = renderToStaticMarkup(createElement(Fragment, null, riseWhyLine(rec, 'he')));
    expect(h).toContain('<bdi>');
    expect(h).toMatch(/101/);
    expect(h).toContain('נספרת');
  });
});
