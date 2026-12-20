// Ledger audit 2026-12-19: ONE renderer for direction isolates in a screen's text: ui/BidiText.tsx (BidiText / HeText /
// TitleText). The copies that sat beside it (Iso x2, Bidi x3, Bdi, LatinBdi) are deleted; their callers use HeText with the
// page's language. IsoMix (ui/Iso.tsx, the games' mixed-text segments) is the one other renderer and is listed here so it
// cannot grow a sibling.
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { HeText } from '../src/ui/BidiText';
import { Lead } from '../src/ui/session/Lead';

const walk = (dir: URL, out: { path: string; text: string }[] = []): { path: string; text: string }[] => {
  for (const f of readdirSync(dir, { withFileTypes: true })) {
    const u = new URL(f.name + (f.isDirectory() ? '/' : ''), dir);
    if (f.isDirectory()) walk(u, out);
    else if (/\.tsx?$/.test(f.name)) out.push({ path: u.pathname.replace(/^.*\/src\//, ''), text: readFileSync(u, 'utf8') });
  }
  return out;
};

describe('one isolate renderer', () => {
  it('no screen defines its own Iso / Bidi / Bdi / LatinBdi / BidiText', () => {
    const defs = walk(new URL('../src/', import.meta.url))
      .filter((f) => /\b(function|const) (Iso|Bidi|Bdi|LatinBdi|BidiText|IsoText)\b/.test(f.text))
      .map((f) => f.path);
    expect(defs).toEqual(['ui/BidiText.tsx']);
  });
  it('the isolate-by-hand component families are exactly BidiText and the games\' IsoMix', () => {
    const fam = walk(new URL('../src/ui/', import.meta.url))
      .filter((f) => /\b(function|const) (?=[A-Z])\w*(Iso|Bidi)\w*\s*[=(]/.test(f.text) && /<bdi\b/.test(f.text))
      .map((f) => f.path);
    expect(fam.sort()).toEqual(['ui/BidiText.tsx', 'ui/Iso.tsx']);
  });
  it('HeText isolates tempos, ranges, signed amounts, percentages and Latin runs in Hebrew; English stays plain', () => {
    const he = (t: string) => renderToStaticMarkup(h(HeText, { text: t, lang: 'he' }));
    expect(he('הוסיפו +3 ביום')).toBe('הוסיפו <bdi dir="ltr">+3</bdi> ביום');
    expect(he('הגעתם ל־50% מהיעד')).toBe('הגעתם ל־<bdi dir="ltr">50%</bdi> מהיעד');
    expect(he('30s ו־3–6')).toBe('<bdi dir="ltr">30s</bdi> ו־<bdi dir="ltr">3–6</bdi>');
    expect(he('שגרת Hanon 2')).toBe('שגרת <bdi dir="ltr">Hanon 2</bdi>');
    expect(renderToStaticMarkup(h(HeText, { text: 'add +3 · 50% · Hanon', lang: 'en' }))).toBe('add +3 · 50% · Hanon');
  });
  it('the session lead takes its language and isolates through HeText', () => {
    const html = renderToStaticMarkup(h(Lead, { lang: 'he', kicker: 'להיום', segs: ['+3 דקות', 'Hanon 2'] }));
    expect(html).toContain('<bdi dir="ltr">+3</bdi>');
    expect(html).toContain('<bdi dir="ltr">Hanon 2</bdi>');
  });
});
