import { describe, expect, it } from 'vitest';
import { LIBRARY } from '../src/content/classicalLibrary';
import { charClassOf } from '../src/engine/piece/repState';
import { catalogueText, clsName } from '../src/ui/RepShelf';

// Owner 2026-12-09, the library cards (every card reads its labels through these two functions):
//  - a rag said "Other style": class C names the record's own period ("Jazz roots") when it has one;
//  - in English the catalogue repeated the title ("Wall Street Rag · Wall Street Rag (1909)"): then only the year; in
//    Hebrew the original title stays (the card's title is the translation).

describe('card style label', () => {
  it('a rag reads its period, never "Other style"', () => {
    const rag = LIBRARY.find((x) => x.id === 'joplin-wall-street');
    expect(rag).toBeTruthy();
    expect(clsName(charClassOf(rag!), 'en', rag!.period)).toBe('Jazz roots');
    expect(clsName(charClassOf(rag!), 'he', rag!.period)).toBe('שורשי הג׳אז');
  });
  it('sweep: no library card reads "Other style" when its record has a period', () => {
    const bad = LIBRARY.filter((it) => it.period && charClassOf(it) === 'C').filter((it) => /Other style/.test(clsName(charClassOf(it), 'en', it.period)));
    expect(bad.map((x) => x.id)).toEqual([]);
  });
  it('agile and lyrical keep their names; the bare class (filters, tag picker) keeps "Other style"', () => {
    expect(clsName('A', 'en', 'jazz-roots')).toBe('Agile');
    expect(clsName('C', 'en')).toBe('Other style');
  });
});

describe('catalogue line', () => {
  const norm = (x: string) => x.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
  it('English: a catalogue that repeats the title shows only the year', () => {
    expect(catalogueText({ catalogue: 'Wall Street Rag (1909)', title: { en: 'Wall Street Rag', he: 'רגטיים וול סטריט' } }, 'en')).toBe('1909');
    expect(catalogueText({ catalogue: 'Wall Street Rag (1909)', title: { en: 'Wall Street Rag', he: 'רגטיים וול סטריט' } }, 'he')).toBe('Wall Street Rag (1909)');
    expect(catalogueText({ catalogue: 'BWV 773', title: { en: 'Invention No. 2', he: 'x' } }, 'en')).toBe('BWV 773');
    expect(catalogueText({ catalogue: 'In May (Im Mai)', title: { en: 'In May', he: 'במאי' } }, 'en')).toBe('In May (Im Mai)');
  });
  it('sweep: no English card repeats its title in the catalogue', () => {
    const bad = LIBRARY.filter((it) => {
      const c = catalogueText(it, 'en');
      return norm(c.replace(/\(\d{4}\)\s*$/, '')) !== '' && norm(c.replace(/\(\d{4}\)\s*$/, '')) === norm(it.title.en);
    });
    expect(bad.map((x) => x.id)).toEqual([]);
  });
});
