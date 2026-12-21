// 2026-12-21: in Hebrew a drill title with a chord progression ("ii–V–I") or a number pattern ("1-2-3-5") read "I–V–ii" and broke
// after "1-2-" on a 390 px phone: the parts were isolated one by one (or not at all) and nothing kept them on one line.
// One rule for every Hebrew text the screens show through the shared renderer (BidiText): a pattern of parts joined by
// dashes is ONE isolate (never "</bdi>–<bdi", never bare) and never breaks in the middle (a word joiner after each dash).
// This sweeps every title, subtitle and brief of the piano catalogue (catalog()) and the other instruments' family and step titles.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { catalog, generate } from '../src/engine/drills/generate';
import { guitarCatalog } from '../src/engine/drills/guitar';
import { levelKeys } from '../src/engine/drills/plan';
import { taskBriefOf } from '../src/engine/drills/taskBrief';
import { isoLatin, isoPatterns, keepPatterns } from '../src/engine/drills/isoLatin';
import { BidiText } from '../src/ui/BidiText';
vi.setConfig({ testTimeout: 300_000 });

const WJ = '⁠';
// a Hebrew screen: the page reads right to left, even a title with no Hebrew letter of its own
const render = (he: string) => renderToStaticMarkup(h(BidiText, { text: he, rtl: true }));
const bdiBodies = (html: string) => [...html.matchAll(/<bdi\b[^>]*>([\s\S]*?)<\/bdi>/g)].map((m) => m[1]);
const outside = (html: string) => html.replace(/<bdi\b[^>]*>[\s\S]*?<\/bdi>/g, '\u0000');
const PART = '[A-Za-z0-9♭♯#°ø+/]';
const DASHED = new RegExp(`${PART}[–-]${PART}`);
const TWO_NUMBERS = /^\d+(?:\.\d+)?[–-]\d+(?:\.\d+)?$/;
const isTempo = (b: string) => b.includes('♩');

/** What is wrong with a Hebrew text as rendered: a dash pattern outside an isolate, split over two, or breakable inside one. */
export function patternProblems(label: string, html: string): string[] {
  const bad: string[] = [];
  const out = outside(html);
  const bare = out.match(new RegExp(`.{0,10}${DASHED.source}.{0,8}`));
  if (bare) bad.push(`${label}: a pattern outside an isolate "${bare[0]}"`);
  if (/<\/bdi>[–-]⁠?<bdi/.test(html)) bad.push(`${label}: a pattern split over two isolates "${html.match(/.{0,20}<\/bdi>[–-]⁠?<bdi.{0,20}/)![0]}"`);
  for (const b of bdiBodies(html)) {
    if (isTempo(b) || TWO_NUMBERS.test(b)) continue;
    if (new RegExp(`${PART}[–-](?!${WJ})${PART}`).test(b)) bad.push(`${label}: an isolate that can break in the middle "${b}"`);
  }
  return bad;
}

const renderEn = (en: string) => renderToStaticMarkup(h(BidiText, { text: en, rtl: false }));
/** English: a progression or digit pattern (three parts, or a Roman numeral in it) that can still break after a dash. */
const englishProblems = (label: string, en: string): string[] => {
  const html = renderEn(en);
  const m = html.match(/(?<![A-Za-z0-9♭♯°ø/.])(?:[♭♯]?[ivxIVX]+[°ø]?\d*(?:sus)?(?:\/\d)*|\d+(?:\/\d+)?)(?:[–-](?!\u2060)(?:[♭♯]?[ivxIVX]+[°ø]?\d*(?:sus)?(?:\/\d)*|\d+(?:\/\d+)?))+(?![A-Za-z0-9.])/);
  return m && !/^\d+[–-]\d+$/.test(m[0]) ? [`${label}: a pattern that can break in the middle "${m[0]}"`] : [];
};

describe('the renderer keeps a dash pattern in one isolate that never breaks', () => {
  it('English: the same pattern never breaks in the middle ("Digital pattern 1-2-" / "3-5" at 390 px)', () => {
    expect(renderEn('Digital pattern 1-2-3-5 over ii–V–I in C')).toBe(`Digital pattern 1-${WJ}2-${WJ}3-${WJ}5 over ii–${WJ}V–${WJ}I in C`);
    expect(renderEn('bars 3–6 and step-by-step')).toBe('bars 3–6 and step-by-step');
    expect(keepPatterns(keepPatterns('I–IV–V6/4–5/3–I'))).toBe(`I–${WJ}IV–${WJ}V6/4–${WJ}5/3–${WJ}I`);
  });
  it('the reported drill: ii–V–I and 1-2-3-5 each in one isolate, each part joined by a word joiner', () => {
    const he = isoLatin('תבנית דיגיטלית 1-2-3-5 על ii–V–I ב־C · יד ימין · סווינג');
    const html = render(he);
    expect(html).toContain(`<bdi dir="ltr">ii–${WJ}V–${WJ}I</bdi>`);
    expect(html).toContain(`<bdi dir="ltr">1-${WJ}2-${WJ}3-${WJ}5</bdi>`);
    expect(html).toContain('<bdi dir="ltr">C</bdi>');
    expect(patternProblems('title', html)).toEqual([]);
  });
  it('isolates a stored string split over several isolates, and a bare digit pattern, wherever the text comes from', () => {
    expect(patternProblems('split', render('מהלך ⁨I⁩–⁨vi⁩–⁨ii⁩–⁨V⁩ ו־⁨C⁩'))).toEqual([]);
    expect(patternProblems('bare', render('שירו 5-3-2-1 למטה'))).toEqual([]);
    expect(render('שירו 5-3-2-1 למטה')).toContain(`<bdi dir="ltr">5-${WJ}3-${WJ}2-${WJ}1</bdi>`);
  });
  it('leaves a tempo, a plain range, English and a date-less sentence alone; is idempotent', () => {
    expect(render('בטמפו ⁦♩ = 60⁩ ו־3–6 דקות')).toContain('<bdi dir="ltr">3–6</bdi>');
    expect(isoPatterns('plain 1-2-3-5 in English')).toBe('plain 1-2-3-5 in English');
    const once = isoPatterns(isoLatin('על ii–V–I ו־1-2-3-5'));
    expect(isoPatterns(once)).toBe(once);
  });
  it('the brief card shows every line through the renderer (no raw how / why / plays / legend)', () => {
    const src = readFileSync(join(__dirname, '../src/ui/TaskBrief.tsx'), 'utf-8');
    expect(src).not.toMatch(/(?<!text=)\{brief\.(how|why|plays|legend|needs|what)\[lang\]\}/);
  });
});

describe('the catalogue in Hebrew: every pattern in its own isolate', () => {
  it('every piano family and step title, and the other instruments\' (catalog(), guitarCatalog())', () => {
    const bad: string[] = [];
    for (const f of [...catalog(), ...guitarCatalog()]) {
      bad.push(...patternProblems(`family ${f.id}`, render(f.title.he)), ...englishProblems(`family ${f.id}`, f.title.en));
      for (const l of f.levels) bad.push(...patternProblems(`step ${l.id}`, render(l.title.he)), ...englishProblems(`step ${l.id}`, l.title.en));
    }
    expect(bad).toEqual([]);
  });
  it('every drill title and subtitle (each item of every step, in its first key) and its task brief lines', () => {
    const bad: string[] = [];
    let n = 0;
    let withPattern = 0;
    for (const f of catalog())
      for (const l of f.levels)
        for (const s of l.specs) {
          const key = levelKeys(l, 'fifths-up')[0] ?? 0;
          const d = generate({ ...s, key });
          n++;
          const tag = `${l.id} ${d.itemId}`;
          if (/\d[-–]\d|[A-Za-z][-–][A-Za-z0-9]/.test(d.title.he)) withPattern++;
          bad.push(...patternProblems(`${tag} title`, render(d.title.he)));
          bad.push(...englishProblems(`${tag} title.en`, d.title.en));
          const b = taskBriefOf(d);
          for (const k of ['what', 'how', 'why', 'plays', 'needs', 'legend'] as const) if (b[k]) bad.push(...patternProblems(`${tag} brief.${k}`, render(b[k]!.he)), ...englishProblems(`${tag} brief.${k}`, b[k]!.en));
        }
    expect(n).toBeGreaterThan(500);
    expect(withPattern).toBeGreaterThan(20);
    expect(bad).toEqual([]);
  });
});
