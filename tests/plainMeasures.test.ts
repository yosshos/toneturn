// Played review 2026-12-24: "No crescendo: change 4; aim change 50+", "steadiness 0.22; aim 0.60", "R² 0.41". What was measured is said in
// a player's words, with its number and its aim, in English and Hebrew. (The spread, once "SD", is in tests/resultWords.test.ts.)
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import '../src/engine/topics';
import { generate } from '../src/engine/drills/generate';
import { analyzeTake, expTimeMs } from '../src/engine/drills/analyze';
import { missWhy } from '../src/engine/diagnose/missWhy';
import { changeAim, changedBy, steadyShare } from '../src/i18n/measureText';
import type { DrillSpec, TakeMetrics } from '../src/engine/drills/types';

const LAB = /R²|\bSD\b|steadiness|יציבות \d|\bchange \d|שינוי \d+\+|(?<![\d.])0\.\d\d\b/;
const cresc = generate({ family: 'control', kind: 'scale', key: 0, scale: 'major', hands: 'R', octaves: 2, dynamics: 'cresc' } as unknown as DrillSpec);
const play = (vel: (share: number, i: number) => number): TakeMetrics => {
  const top = Math.max(...cresc.notes.map((n) => n.pitch));
  const low = Math.min(...cresc.notes.map((n) => n.pitch));
  return analyzeTake(cresc, 80, cresc.notes.map((n, i) => ({ pitch: n.pitch, on: expTimeMs(cresc, n.beat, 80), off: expTimeMs(cresc, n.beat, 80) + 300, vel: Math.round(vel((n.pitch - low) / (top - low), i)) })));
};

describe('measured, in plain words', () => {
  it('a crescendo: how much louder it got and how much it should', () => {
    expect(cresc.goal.dynamics).toBe('cresc');
    expect(missWhy(play((x, i) => 70 + 4 * x + (i % 2))).en).toMatch(/^(No crescendo|Crescendo too small): \d+ louder; aim \d+ louder or more/);
    expect(missWhy(play((x, i) => 90 - 12 * x + (i % 3) * 6)).en).toMatch(/softer|louder/);
    const he = missWhy(play((x) => 60 + 25 * x)).he;
    expect(he).toMatch(/חזק יותר ב־/);
  });
  it('whatever is played, no line of the take has a statistic in it', () => {
    for (const vel of [(x: number, i: number) => 40 + 60 * x + ((i * 17) % 23), (x: number) => 40 + 70 * x, (_: number, i: number) => 50 + ((i * 31) % 40), (x: number) => 90 - 40 * x]) {
      const m = play(vel);
      for (const t of [missWhy(m).en, missWhy(m).he, ...(m.touch?.lines ?? []).flatMap((l) => [l.text.en, l.text.he, l.aim?.en ?? '', l.aim?.he ?? ''])]) expect(t).not.toMatch(LAB);
    }
  });
  it('the words: never a bare zero, a wrong direction named', () => {
    expect([changedBy(3.4, 1).en, changedBy(-6, 1).en, changedBy(0, 1).en, changedBy(9, -1).en, changedBy(0.2, -1).en]).toEqual(['3 louder', '6 softer', 'it did not get louder', '9 softer', 'it did not get softer']);
    expect([changeAim(50, 1).en, changeAim(50, -1).he, steadyShare(0.22), steadyShare(0), steadyShare(0.6)]).toEqual(['50 louder or more', 'חלש יותר ב־50 ומעלה', '22%', '1%', '60%']);
  });
  it('no string of the app says R², a steadiness of 0.22 or "its prerequisite is at Level"', () => {
    const src = (function walk(dir: string): string[] { return readdirSync(dir, { withFileTypes: true }).flatMap((x) => (x.isDirectory() ? walk(`${dir}/${x.name}`) : /\.tsx?$/.test(x.name) && x.name !== 'version.ts' ? [`${dir}/${x.name}`] : [])); })('src');
    const bad = src.flatMap((f) => readFileSync(f, 'utf8').split('\n').flatMap((l, i) => (/\b(?:en|he): [`'"][^`'"]*(?:R²|steadiness \$|יציבות \$|change \$\{)/.test(l) || /its prerequisite is at Level/.test(l) ? [`${f}:${i + 1}`] : [])));
    expect(bad).toEqual([]);
  });
});
