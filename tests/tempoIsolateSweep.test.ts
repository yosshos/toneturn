// Principle sweep (owner 2026-12-15: "92♩" in a Hebrew line): on a right-to-left screen EVERY ♩ tempo sits in a left-to-right
// isolate of its own that starts with the note, never bare, never two tempos (or a tempo and a word) in one isolate.
//  - every Hebrew string or template in src/ that carries "♩" and a number (a tempo, "♩ = 92", "♩ 92"), found by reading the
//    source, rendered as the screens render it (the app's JSX runtime, the page set to dir="rtl");
//  - every badge fact template with a tempo, through factParts + FactLine (the note and its number were two elements);
//  - the live engine lines: the coach phrases, the session-frame headline, the click-drift grader, the own-tempo cap line.
// The shared path is src/engine/drills/isoLatin.ts (tempoMark at the source, isoTempos behind the JSX runtime and BidiText).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { jsx } from '../src/i18n/jsx/jsx-runtime';
import { BidiText } from '../src/ui/BidiText';
import { FactLine } from '../src/ui/BadgeShelfBits';
import { BADGE_DEFS } from '../src/engine/badgeCatalog';
import { factParts } from '../src/engine/badgeText';
import { isoTempos } from '../src/engine/drills/isoLatin';
import { frameHeadline, type FrameToday } from '../src/engine/sessionFrame/model';
import { ownTopLine } from '../src/engine/challenge';
import * as coachPhrases from '../src/engine/drills/coachPhrases';

const LRI = '⁦';
const PDI = '⁩';
const TEMPO = /(?<!\d )♩(?: ?= ?| )?\d+(?:\.\d+)?/g;

const g = globalThis as { document?: unknown };
const before = g.document;
beforeAll(() => {
  g.document = { documentElement: { dir: 'rtl', lang: 'he' } };
});
afterAll(() => {
  if (before === undefined) delete g.document;
  else g.document = before;
});

/** The shown text of rendered markup: an element with dir="ltr" is one isolate, other tags drop away. */
function shown(html: string): string {
  let s = html;
  for (let i = 0; i < 4; i++) s = s.replace(/<(bdi|span|b|small|strong|i|em)\b[^>]*\bdir="ltr"[^>]*>([^<]*)<\/\1>/g, (_m, _t, c: string) => `${LRI}${c}${PDI}`);
  return s.replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/&amp;/g, '&');
}

/** Faults of one shown line: a tempo outside an isolate that is exactly that tempo, or an isolate holding more than one tempo. */
function faults(s: string): string[] {
  const out: string[] = [];
  for (const m of s.matchAll(TEMPO)) {
    const i = m.index!;
    if (s[i - 1] !== LRI || s[i + m[0].length] !== PDI) out.push(`bare "${m[0]}"`);
  }
  for (const m of s.matchAll(/⁦([^⁩]*)⁩/g)) {
    const found = m[1].match(TEMPO) ?? [];
    if (found.length && (found.length > 1 || found[0] !== m[1])) out.push(`isolate "${m[1]}" holds more than one tempo or other text`);
  }
  return out;
}

const render = (line: string): string => shown(renderToStaticMarkup(jsx('p', { children: line }) as never));

// ---- the source scan: every Hebrew line that can put a tempo on screen
function walk(dir: string, out: string[] = []): string[] {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) {
      if (p.replace(/\\/g, '/').endsWith('src/content/library')) continue;
      walk(p, out);
    } else if (/\.(ts|tsx)$/.test(f)) out.push(p);
  }
  return out;
}
const STR = /(['"`])((?:\\.|(?!\1)[^\\\n])*?)\1/g;
function sourceLines(): { file: string; text: string }[] {
  const found: { file: string; text: string }[] = [];
  for (const file of walk('src')) {
    if (file.replace(/\\/g, '/').endsWith('engine/drills/isoLatin.ts')) continue;
    const lines = readFileSync(file, 'utf8').split(/\r?\n/);
    for (const line of lines) {
      if (!line.includes('♩') || /^\s*(\/\/|\*|\/\*)/.test(line)) continue;
      const hebrewLine = /[֐-׿]/.test(line) || /\bhe\b/.test(line);
      if (!hebrewLine) continue;
      for (const m of line.matchAll(STR)) {
        const raw = m[2];
        if (!/♩ ?(?:= ?)?(?:\d|\$\{|\{\w+\})/.test(raw)) continue;
        if (!/[֐-׿]/.test(raw) && !/\bhe\b/.test(line)) continue;
        const text = raw
          .replace(/\\u([0-9a-fA-F]{4})/g, (_x, c: string) => String.fromCharCode(parseInt(c, 16)))
          .replace(/\$\{[^}]*\}/g, '92')
          .replace(/\{\w+\}/g, '92');
        found.push({ file, text });
      }
    }
  }
  return found;
}

describe('every ♩ tempo in a Hebrew line sits in its own left-to-right isolate that starts with the note', () => {
  const lines = sourceLines();

  it('the scan is not vacuous', () => {
    expect(lines.length).toBeGreaterThan(80);
  });

  it('every tempo-bearing Hebrew string of src/, rendered as the screens render it', () => {
    const bad: string[] = [];
    for (const l of lines) {
      const f = faults(render(l.text));
      if (f.length) bad.push(`${l.file}: ${l.text.slice(0, 70)} → ${f.join('; ')}`);
    }
    expect(bad).toEqual([]);
  });

  it('the same lines through <BidiText> (the coach bars, the diagnosis lines)', () => {
    const bad: string[] = [];
    for (const l of lines) {
      const f = faults(shown(renderToStaticMarkup(h('p', null, h(BidiText, { text: l.text })))));
      if (f.length) bad.push(`${l.file}: ${l.text.slice(0, 70)} → ${f.join('; ')}`);
    }
    expect(bad).toEqual([]);
  });

  it('a tempo split over pieces ("♩", the number) and a bare value alone are isolated as well', () => {
    expect(faults(shown(renderToStaticMarkup(jsx('span', { children: ['♩', 92] }) as never)))).toEqual([]);
    expect(faults(shown(renderToStaticMarkup(jsx('span', { children: ['קצב ', '♩', 92, ' ובדיקה'] }) as never)))).toEqual([]);
    expect(faults(render('♩52'))).toEqual([]);
    expect(faults(render('♩ 52'))).toEqual([]);
    expect(faults(render('92 ← ♩ = 100'))).toEqual([]);
    expect(render('1 ♩ 2 ♩ 3')).toBe('1 ♩ 2 ♩ 3'); // a symbol and a count: not a tempo
    expect(isoTempos('Play at ♩66')).toBe('Play at ♩66'); // English text is left alone
  });

  it('an English page is not touched', () => {
    const doc = g.document;
    g.document = { documentElement: { dir: 'ltr', lang: 'en' } };
    try {
      expect(renderToStaticMarkup(jsx('p', { children: 'Clean at ♩92' }) as never)).toBe('<p>Clean at ♩92</p>');
    } finally {
      g.document = doc;
    }
  });
});

describe('the badge facts and the live engine lines', () => {
  const ARGS = { item: 'סולם', key: 'C', bpm: 92, from: 80, n: 5, date: '2026-12-01' } as never;

  it('every badge fact with a tempo: the note and its number are one isolate (one per tempo)', () => {
    const withTempo = BADGE_DEFS.filter((d) => d.fact.he.includes('♩'));
    expect(withTempo.length).toBeGreaterThan(8);
    const bad: string[] = [];
    for (const d of withTempo) {
      const html = renderToStaticMarkup(h('p', null, h(FactLine, { parts: factParts(d, ARGS, 'he') })));
      const f = faults(shown(html));
      if (f.length) bad.push(`${d.id}: ${f.join('; ')}`);
      expect(shown(html), d.id).toMatch(/♩\d/);
    }
    expect(bad).toEqual([]);
  });

  it('the coach phrases (every phrase that takes a tempo)', () => {
    const bad: string[] = [];
    let n = 0;
    for (const [name, f] of [...Object.entries(coachPhrases.RUN_LINES), ...Object.entries(coachPhrases.LADDER_LINES), ...Object.entries(coachPhrases.SPOT_LINES)]) {
      if (typeof f !== 'function') continue;
      let r: unknown;
      try {
        r = (f as (...a: number[]) => unknown)(92, 100, 3);
      } catch {
        continue;
      }
      const he = r && typeof r === 'object' && 'he' in r ? String((r as { he: unknown }).he) : '';
      if (!he.includes('♩')) continue;
      n++;
      const fl = faults(render(he));
      if (fl.length) bad.push(`${name}: ${fl.join('; ')}`);
    }
    expect(n).toBeGreaterThan(8);
    expect(bad).toEqual([]);
  });

  it('the session-frame headline and the own-tempo cap line', () => {
    const today = { done: false, newUnits: 0, reached: 0, tempo: { from: 72, to: 84 }, chal: false, effort: { takes: 3 } } as unknown as FrameToday;
    const first = { done: false, first: { bpm: 52 }, newUnits: 4, reached: 0, effort: { takes: 3 } } as unknown as FrameToday;
    const lines = [...frameHeadline(today, 'he'), ...frameHeadline(first, 'he'), ...frameHeadline({ ...today, done: true } as FrameToday, 'he', { target: 112 }), ownTopLine(120, 'he')];
    expect(lines.filter((l) => l.includes('♩')).length).toBeGreaterThanOrEqual(4);
    for (const l of lines) expect(faults(render(l)), l).toEqual([]);
  });
});
