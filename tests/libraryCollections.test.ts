// The classical library browsed by composer (library-ui spec 2026-12-08): collections / works, the composer index, and
// the search that matches catalogue numbers written any way, accents and the Hebrew geresh.
import { describe, expect, it } from 'vitest';
import { libraryFor } from '../src/content/classicalLibrary';
import { browseLibrary } from '../src/engine/library/browse';
import { collectionOf, composerIndex, groupByCollection, initialsOf, stemOf } from '../src/engine/library/collections';

const PIANO = libraryFor('piano');
const GUITAR = libraryFor('guitar');
const ids = (q: string, lib = PIANO) => browseLibrary(lib, { q }, 'en').map((x) => x.id);

describe('library collections', () => {
  it('stems a numbered set and keeps a plain catalogue', () => {
    expect(stemOf('Op. 100 No. 2')).toBe('Op. 100');
    expect(stemOf('BWV 846')).toBe('BWV 846');
    expect(stemOf('371 Chorales No. 1 (BWV 269)')).toBe('371 Chorales');
  });

  it('groups every composer into named collections, works and the single pieces last', () => {
    for (const lib of [PIANO, GUITAR])
      for (const c of composerIndex(lib)) {
        const xs = lib.filter((x) => x.composerKey === c.key);
        const gs = groupByCollection(xs, 'en');
        expect(gs.flatMap((g) => g.items).length, c.key).toBe(xs.length);
        // "Other pieces" (null) only last, and every real group has two or more pieces
        gs.forEach((g, i) => (g.collection ? expect(g.items.length).toBeGreaterThan(1) : expect(i).toBe(gs.length - 1)));
        for (const g of gs) if (g.collection) expect(g.collection.name.he.trim(), g.collection.key).not.toBe('');
      }
    const burg = groupByCollection(PIANO.filter((x) => x.composerKey === 'Burgmüller'), 'en');
    expect(burg[0].collection?.name.en).toBe('25 Easy and Progressive Studies');
    expect(burg[0].collection?.stem).toBe('Op. 100');
    const bach = groupByCollection(PIANO.filter((x) => x.composerKey === 'Bach'), 'he').map((g) => g.collection?.name.he);
    expect(bach).toContain('אינוונציות');
    expect(bach).toContain('הפסנתר המושווה I');
    // Chopin's two sets of études stay apart, each with its opus
    const chopin = groupByCollection(PIANO.filter((x) => x.composerKey === 'Chopin'), 'en').map((g) => `${g.collection?.name.en}|${g.collection?.stem ?? ''}`);
    expect(chopin).toEqual(expect.arrayContaining(['Études|Op. 10', 'Études|Op. 25']));
  });

  it("a work's parts read short inside their group", () => {
    const b = PIANO.find((x) => x.title.en === 'English Suite No. 1 in A: Bourrée I');
    if (!b) return;
    const c = collectionOf(b);
    expect(c.name.en).toBe('English Suite No. 1 in A');
    expect(c.short).toEqual({ en: 'Bourrée I', he: 'בורה I' });
    const mv = PIANO.find((x) => x.title.en.startsWith('Sonatina in C, 1st movement') && x.composerKey === 'Clementi')!;
    expect(collectionOf(mv).name.en).toBe('Sonatina in C');
    expect(collectionOf(mv).short?.en).toMatch(/^1st movement/);
  });

  it('indexes composers by period, then birth, with years, counts, level range and initials', () => {
    const cs = composerIndex(PIANO);
    expect(new Set(cs.map((c) => c.key)).size).toBe(cs.length);
    expect(cs.reduce((n, c) => n + c.count, 0)).toBe(PIANO.length);
    const bach = cs.find((c) => c.key === 'Bach')!;
    expect(bach).toMatchObject({ born: 1685, died: 1750, period: 'baroque', initials: 'JB' });
    expect(cs.findIndex((c) => c.key === 'Bach')).toBeLessThan(cs.findIndex((c) => c.key === 'Chopin'));
    expect(initialsOf('Anonymous (Notebook for Anna Magdalena Bach)', 'Anonymous')).toBe('A');
    expect(initialsOf('Ludwig van Beethoven', 'Beethoven')).toBe('LB');
  });
});

describe('library search', () => {
  it('matches catalogue numbers written any way', () => {
    const wtc = PIANO.find((x) => x.catalogue === 'BWV 846')!;
    for (const q of ['BWV 846', 'bwv846', 'bwv 846']) expect(ids(q), q).toContain(wtc.id);
    const k331 = PIANO.filter((x) => x.catalogue === 'K. 331').map((x) => x.id);
    expect(ids('K331')).toEqual(expect.arrayContaining(k331));
    expect(ids('op100').length).toBeGreaterThanOrEqual(18);
  });

  it('ignores accents, matches Hebrew and English, the geresh as a typed apostrophe, and collection names', () => {
    expect(ids('burgmuller').length).toBe(ids('Burgmüller').length);
    expect(ids('באך').length).toBeGreaterThan(50);
    expect(ids("צ'רני").length).toBe(ids('Czerny').length);
    expect(ids('Kinderszenen').length).toBe(PIANO.filter((x) => x.composerKey === 'Schumann' && x.catalogue.startsWith('Op. 15')).length);
    expect(ids('סצנות מן הילדות').length).toBe(ids('Kinderszenen').length);
    expect(ids('zzzq')).toEqual([]);
  });
});
