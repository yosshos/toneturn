// Review 2026-12-10: a Hebrew library title with a German name in quotes (כוראל „Aus meines Herzens Grunde”) rendered
// with the quotes on the wrong ends. Every piece title goes through ONE rule (isoTitle / <TitleText>): its Latin run,
// quotes included, is a left-to-right isolate. Swept over the whole library and over the screens that name a piece.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { LIBRARY } from '../src/content/classicalLibrary';
import { FSI, isoTitle, PDI } from '../src/engine/drills/isoLatin';
import { plainText, TitleText } from '../src/ui/BidiText';

const outside = (s: string) => s.replace(new RegExp(`${FSI}[^${PDI}]*${PDI}`, 'g'), '');

describe('library titles: Latin runs isolated with their quotes', () => {
  it('every Hebrew title: no Latin letter outside an isolate, no quote mark hugging one from outside; the text unchanged', () => {
    const bad: string[] = [];
    for (const it of LIBRARY) {
      const t = isoTitle(it.title.he);
      if (plainText(t) !== it.title.he) bad.push(`${it.id}: text changed`);
      if (/[A-Za-zÀ-ɏ]/.test(outside(t)) || new RegExp(`[„“”"«»]${FSI}|${PDI}[„“”"«»]`).test(t)) bad.push(`${it.id}: ${t}`);
    }
    expect(bad).toEqual([]);
  });
  it('the chorale card: the whole „…” is one LTR <bdi>, Hebrew outside it', () => {
    const he = LIBRARY.find((x) => x.id === 'bach-chorale-001')!.title.he;
    const html = renderToStaticMarkup(createElement(TitleText, { text: he }));
    expect(html).toBe('כוראל <bdi dir="ltr">„Aus meines Herzens Grunde”</bdi>');
  });
  it('a bracket the Hebrew opened closes in the Hebrew; a Latin one stays whole (seen on the Jazz tab, 2026-12-24)', () => {
    expect(isoTitle('Song for My Father (חלק A)')).toBe(`${FSI}Song for My Father${PDI} (חלק ${FSI}A${PDI})`);
    expect(isoTitle('מנגינה Melody (Allegro)')).toBe(`מנגינה ${FSI}Melody (Allegro)${PDI}`);
  });
  it('English and pure-Hebrew titles pass through untouched', () => {
    expect(isoTitle('Chorale "Aus meines Herzens Grunde"')).toBe('Chorale "Aus meines Herzens Grunde"');
    expect(isoTitle('מינואט בסול מז׳ור')).toBe('מינואט בסול מז׳ור');
  });
  it('the screens that name a piece render its title through <TitleText>, never raw', () => {
    expect(readFileSync('src/ui/Repertoire.tsx', 'utf8')).toContain('<TitleText text={entry.title[lang]} />');
    // the library, its shelf and the piece screens: no piece title rendered raw (UI labels, tx.*, are not titles)
    for (const f of ['src/ui/ClassicalLibrary.tsx', 'src/ui/RepShelf.tsx', 'src/ui/Pieces.tsx']) {
      const s = readFileSync(f, 'utf8');
      expect(s, f).toContain('<TitleText');
      expect((s.match(/<(b|span|h1)\b[^>]*>\{[^{}]*\btitle\b[^{}]*\}<\//g) ?? []).filter((m) => !/\{tx\./.test(m)), f).toEqual([]);
    }
  });
});
