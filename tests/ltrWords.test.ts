import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// Coordinator 2026-12-24: Today's Repertoire row read "דק׳ 6" for "6 דק׳". Its box was forced left to right (in the CSS), and a Hebrew word
// in such a box stands on the wrong side of its number. Only the number, the tempo or the range is isolated; the words stay in the line's
// own direction. Every screen, and the style sheets.

const walk = (d: string): string[] => readdirSync(d).flatMap((f) => {
  const p = join(d, f);
  return statSync(p).isDirectory() ? (f === 'dev' ? [] : walk(p)) : p.endsWith('.tsx') ? [p] : [];
});
/** A word of the page's language: a Hebrew letter, a "he ? … : …", or a text table's entry. */
const WORD = /[\u0590-\u05FF]|\bhe \?|=== 'he' \?|\[lang\]|\b(?:tx|sx|t|TX)\.(?!id\b|now\b|prev\b)[a-z]\w*(?![\w(.])|\btx\(|\btvText\(|\bL\(/;
/** Boxes that are left to right by nature though a word stands in them, each with its reason. */
const KEPT: [file: string, text: string][] = [
  ['BhInTime.tsx', 'tx.early'], // "12 ms early": the unit is Latin
  ['DrillTake.tsx', "tx.bpm} = {bpm"], // "BPM = 80" in both languages
  ['DrillCreator.tsx', 'tx.typeHint'], // the typing syntax itself
  ['ChordFinder.tsx', "tx('or')"], // "C7 or Cm7": chord symbols on both sides of it
  // a value, or the words that stand in its place when there is none: never both
  ['Drills.tsx', 'TRAIN.free[lang]'],
  ['GrooveOff.tsx', 'tx(TX.wait)'],
  ['LatencyCalibrate.tsx', 'tx.notSet'],
  ['Online.tsx', 't.timeUp'],
  ['MySong.tsx', 'L(MS.bpm)'], // "78 BPM · 3/4" in both languages
  ['TrackParts.tsx', 'c.to'], // no word: an arrow that turns with the language
];
const leaves = (s: string): { text: string; at: number }[] =>
  [...s.matchAll(/<(\w+)\b[^<>]*\bdir="ltr"[^<>]*(?<!\/)>((?:(?!<\/?[A-Za-z]).)*?)<\/\1>/gs)].map((m) => ({ text: m[2].replace(/\s+/g, ' ').trim(), at: s.slice(0, m.index).split('\n').length }));

describe('a word is never boxed left to right with its number', () => {
  it('no screen writes a number and a translated word in one left-to-right box', () => {
    const bad: string[] = [];
    let read = 0;
    for (const f of walk('src/ui')) {
      for (const { text, at } of leaves(readFileSync(f, 'utf8'))) {
        read++;
        // (the word alone is fine: it has nothing to stand on the wrong side of)
        const parts = (text.match(/\{(?:[^{}]|\{[^{}]*\})*\}/g) ?? []).length;
        const mixed = parts > 1 || /\$\{/.test(text) || (parts === 1 && /[0-9%:]/.test(text.replace(/\{(?:[^{}]|\{[^{}]*\})*\}/g, '')));
        if (mixed && WORD.test(text) && !KEPT.some(([k, x]) => f.endsWith(k) && text.includes(x))) bad.push(`${f}:${at} ${text.slice(0, 120)}`);
      }
    }
    expect(read).toBeGreaterThan(150);
    expect(bad).toEqual([]);
  });
  it('a line whose only words stand in <bdi> does not take its direction from them: dir="auto" passes over a <bdi>, and the line read left to right', () => {
    const bad: string[] = [];
    for (const f of walk('src/ui')) {
      const s = readFileSync(f, 'utf8');
      for (const m of s.matchAll(/<(\w+)\b[^<>]*\bdir="auto"[^<>]*(?<!\/)>((?:(?!<\/\1>).){0,900}?)<\/\1>/gs)) {
        if (!m[2].includes('<bdi')) continue;
        const rest = m[2].replace(/<bdi[^>]*>.*?<\/bdi>/gs, '').replace(/\{i > 0 && ' · '\}/g, '').replace(/\.map\(\([^)]*\) => \(/g, '').replace(/<[^>]*>/g, '');
        // (words of its own beside them: a Hebrew letter, or a value that is one)
        if (!/[\u0590-\u05FF]|\{[^}]*\b(?:tx|sx|lang|he|name|title|text|label|before|t)\b/.test(rest)) bad.push(`${f}:${s.slice(0, m.index).split('\n').length} ${m[2].replace(/\s+/g, ' ').trim().slice(0, 90)}`);
      }
    }
    expect(bad).toEqual([]);
  });
  it('the style sheets force a direction on drawings and strips only, never on a line of words', () => {
    const forced = readdirSync('src').filter((f) => f.endsWith('.css')).flatMap((f) => [...readFileSync(join('src', f), 'utf8').matchAll(/([^{}]+)\{[^{}]*direction:\s*ltr[^{}]*\}/g)].map((m) => m[1].replace(/\/\*.*?\*\//gs, '').trim().split('\n').pop()!.trim()));
    expect(forced.length).toBeGreaterThan(10);
    expect(forced.sort()).toEqual([
      '.chord-pair', '.enc-map', '.enc-strip', '.guitar-tab', '.ib-auto .ib-strip', '.km12', '.o-dots', '.rbr-row', '.score-view svg', '.sing-lane', '.tune-page .lg .lg-tp', '.tv-strip', '.vt-strip', '.zone-meter',
      ':root:root:root .tx-feel', ':root:root:root .tx-sheet', ':root[data-theme] .lvl-stars', ":root[data-theme][dir='rtl'] .listen-strip",
    ]);
  });
});
