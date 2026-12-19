import { readdirSync, readFileSync } from 'fs';
import { describe, expect, it } from 'vitest';
import { LIBRARY, libraryItem, loadLibraryPiece } from '../src/content/classicalLibrary';
import { MUTOPIA_META } from '../src/content/library/mutopia';
import { IMSLP_OMR_META } from '../src/content/library/imslpOmr';
import { CHORALE_META } from '../src/content/library/chorales';
import { PDMX_META } from '../src/content/library/pdmx';
import { SCAN_META as SCAN_META_BASE } from '../src/content/library/scanChecked';
import { SCAN_CLASSICAL_META } from '../src/content/library/scanClassical';
import { SCAN_JAZZROOTS_META } from '../src/content/library/scanJazzRoots';
// the scan-checked pieces: the first set, the classical shelf (2026-12-09) and the jazz roots manual scans (2026-12-10),
// each in its own file for clean merges
const SCAN_META = [...SCAN_META_BASE, ...SCAN_CLASSICAL_META, ...SCAN_JAZZROOTS_META];
import { importLibraryScore } from '../src/engine/library/importScore';
import { licenceOf, rightsCheck } from '../src/engine/library/schema';
import { VERIFIED_LABELS } from '../src/content/library/pieceLabels';
import { errorsOf } from '../src/engine/library/validate';

// The Mutopia pieces (docs/CLASSICAL-CATALOGUE-2026-12-01.md §6, owner OK 2026-12-01): converted from LilyPond + MIDI
// by scripts/mutopia/ and cross-checked note by note against Mutopia's MIDI before they were written here.
const DIR = 'src/content/library';
const xmlOf = (file: string) => readFileSync(`${DIR}/${file}`, 'utf8');
const scoreFile = (m: (typeof MUTOPIA_META)[number]) => (m.notes.kind === 'score' ? m.notes.file : '');

describe('GUARD: every Mutopia piece has a full rights record', () => {
  it('Public Domain or CC BY 3.0 (with its credit line), a Mutopia source URL, not yet checked against a scan', () => {
    expect(MUTOPIA_META.length).toBeGreaterThan(0);
    for (const m of MUTOPIA_META) {
      expect(rightsCheck(m, 2026).errors, m.id).toEqual([]);
      expect(m.sourceUrl, m.id).toMatch(/^https:\/\/www\.mutopiaproject\.org\/ftp\/.+\.(ly|zip)$/);
      expect(['PD', 'CC-BY']).toContain(licenceOf(m.licence));
      if (licenceOf(m.licence) === 'CC-BY') expect(m.attribution, m.id).toMatch(/Mutopia Project.*Creative Commons Attribution 3\.0/);
      expect(m.qa, m.id).toBe('unchecked');
      expect(m.notes.kind).toBe('score');
      // every record made it into the library (none dropped by admit())
      expect(libraryItem(m.id), m.id).toBeTruthy();
    }
    expect(new Set(MUTOPIA_META.map((m) => m.id)).size).toBe(MUTOPIA_META.length);
  });
  it('the score files and the records match one to one', () => {
    const files = readdirSync(DIR).filter((f) => f.endsWith('.musicxml')).sort();
    // the IMSLP OMR etudes and the chorales share the folder; they have their own guards (classicalLibrary)
    expect([...MUTOPIA_META, ...IMSLP_OMR_META, ...PDMX_META, ...CHORALE_META, ...SCAN_META].map((m) => (m.notes.kind === 'score' ? m.notes.file : '')).sort()).toEqual(files);
  });
});

describe('every admitted piece loads and passes the import checks', () => {
  it.each(MUTOPIA_META.map((m) => [m.id, m] as const))('%s', async (_id, m) => {
    const xml = xmlOf(scoreFile(m));
    const r = importLibraryScore({ xml }, m, 2026);
    expect(r.error).toBeUndefined();
    expect(errorsOf(r.issues).map((i) => `${i.code} bar ${i.bar}: ${i.detail}`)).toEqual([]);
    expect(r.ok).toBe(true);
    const p = r.piece!;
    expect(p.notes.length).toBeGreaterThan(0);
    expect(p.bars.length).toBeGreaterThan(0);
    // both hands play, no note without length, every note inside its bar list and on the piano
    expect(p.notes.some((n) => n.hand === 'R') && p.notes.some((n) => n.hand === 'L')).toBe(true);
    for (const n of p.notes) {
      expect(n.dur).toBeGreaterThan(0);
      expect(n.bar).toBeGreaterThanOrEqual(0);
      expect(n.bar).toBeLessThan(p.bars.length);
      expect(n.midi).toBeGreaterThanOrEqual(21);
      expect(n.midi).toBeLessThanOrEqual(108);
    }
    // no key struck again in one hand + voice before it is released
    const byKey = new Map<string, typeof p.notes>();
    for (const n of p.notes) byKey.set(`${n.hand}:${n.voice ?? 1}:${n.midi}`, [...(byKey.get(`${n.hand}:${n.voice ?? 1}:${n.midi}`) ?? []), n]);
    for (const ns of byKey.values()) {
      const s = [...ns].sort((a, b) => a.start - b.start);
      for (let i = 1; i < s.length; i++) expect(s[i - 1].start + s[i - 1].dur).toBeLessThanOrEqual(s[i].start + 1e-6);
    }
    // the library loader gives the same notes
    const loaded = await loadLibraryPiece(libraryItem(m.id)!);
    expect(loaded.notes.length).toBe(p.notes.length);
  });
});

describe('the library grew by levels', () => {
  it('Mutopia pieces sit at levels 1–8 and the études are linked to a technique family', () => {
    const levels = new Set(MUTOPIA_META.map((m) => m.level));
    for (let l = 1; l <= 8; l++) expect(levels.has(l), `level ${l}`).toBe(true);
    for (const e of LIBRARY.filter((x) => x.type === 'etude' && x.instrument === 'piano')) expect(e.etudeFamily, e.id).toBeTruthy();
  });
});

describe('GUARD: the chorale starter set (fallback route, scripts/omr/chorale_build.py)', () => {
  it('CC0 DCML notes, unchecked, each one in the library; unverified-edition unless checked bar by bar against a scan', () => {
    expect(CHORALE_META.length).toBeGreaterThan(0);
    for (const m of CHORALE_META) {
      expect(rightsCheck(m, 2026).errors, m.id).toEqual([]);
      expect(licenceOf(m.licence), m.id).toBe('CC0');
      if (m.editionCheck === 'unverified-edition') expect(m.sourceEdition, m.id).toMatch(/UNVERIFIED EDITION/);
      else {
        expect(m.editionCheck, m.id).toBeUndefined();
        expect(m.sourceEdition, m.id).toMatch(/checked bar by bar against the Bach-Gesellschaft/);
        expect(m.sourceEdition, m.id).toMatch(new RegExp(`scripts/omr/edition-checks/${m.id}\\.json`));
      }
      expect(m.qa, m.id).toBe('unchecked');
      expect(libraryItem(m.id), m.id).toBeTruthy();
    }
  });
  it.each(CHORALE_META.map((m) => [m.id, m] as const))('%s loads and passes the import checks', (_id, m) => {
    const r = importLibraryScore({ xml: xmlOf(scoreFile(m)) }, m, 2026);
    expect(r.error).toBeUndefined();
    expect(errorsOf(r.issues).map((i) => `${i.code} bar ${i.bar}: ${i.detail}`)).toEqual([]);
    expect(r.ok).toBe(true);
  });
});

describe('GUARD: pieces transcribed from a scan and checked bar by bar against it (scripts/omr/scan_build.py)', () => {
  it('public domain, a dated pre-1930 edition, the transcription file named, how many editions were compared', () => {
    expect(SCAN_META.length).toBeGreaterThan(0);
    for (const m of SCAN_META) {
      expect(rightsCheck(m, 2026).errors, m.id).toEqual([]);
      expect(licenceOf(m.licence), m.id).toBe('PD');
      expect(m.published, m.id).toBeLessThanOrEqual(1930);
      // an IMSLP scan, or a scan on archive.org (the Bach-Gesellschaft volumes, Public Domain Mark; or a pre-1930 print
      // whose date the record states — the guard above holds it to 1930)
      expect(m.sourceUrl, m.id).toMatch(/^(https:\/\/imslp\.org\/wiki\/Special:ImagefromIndex\/\d+|https:\/\/archive\.org\/details\/[A-Za-z0-9._-]+)$/);
      expect(m.sourceEdition, m.id).toContain(`scripts/omr/scan-checks/${m.id}.txt`);
      // two editions compared: both named
      if (m.editionCheck === undefined) expect(m.sourceEdition, m.id).toMatch(/TWO EDITIONS COMPARED/);
      expect(readFileSync(`scripts/omr/scan-checks/${m.id}.txt`, 'utf8').length, m.id).toBeGreaterThan(0);
      if (m.editionCheck === 'single-source-hand-checked') expect(m.sourceEdition, m.id).toMatch(/SINGLE-SOURCE, HAND-CHECKED/);
      else expect(m.editionCheck, m.id).toBeUndefined();
      expect(m.qa, m.id).toBe('unchecked');
      expect(libraryItem(m.id), m.id).toBeTruthy();
    }
  });
  it.each(SCAN_META.map((m) => [m.id, m] as const))('%s loads and passes the import checks', async (_id, m) => {
    const r = importLibraryScore({ xml: xmlOf(scoreFile(m)) }, m, 2026);
    expect(r.error).toBeUndefined();
    expect(errorsOf(r.issues).map((i) => `${i.code} bar ${i.bar}: ${i.detail}`)).toEqual([]);
    expect(r.ok).toBe(true);
    expect(r.piece!.notes.some((n) => n.hand === 'R') && r.piece!.notes.some((n) => n.hand === 'L')).toBe(true);
    const loaded = await loadLibraryPiece(libraryItem(m.id)!);
    expect(loaded.notes.length).toBe(r.piece!.notes.length);
  });
});

describe('GUARD: the PDMX pieces (MuseScore.com CC0 scores, fallback route, scripts/pdmx/)', () => {
  it.each(PDMX_META.map((m) => [m.id, m] as const))('%s: CC0 stated per file, unverified edition, checked board label, imports', (_id, m) => {
    expect(rightsCheck(m, 2026).errors, m.id).toEqual([]);
    expect(licenceOf(m.licence), m.id).toBe('CC0');
    expect(m.editionCheck, m.id).toBe('unverified-edition');
    expect(m.sourceEdition, m.id).toMatch(/UNVERIFIED EDITION/);
    expect(m.sourceUrl, m.id).toMatch(/^https:\/\/musescore\.com\/(user\/\d+\/scores|score)\/\d+$/); // 2026-12-19: rows added from the dataset's score id carry the canonical /score/<id> link (the uploader id is in the metadata archive, not fetched)
    expect(m.sourceEdition, m.id).toMatch(/zenodo\.org\/records\/15571083/);
    expect(m.qa, m.id).toBe('unchecked');
    expect(['abrsm', 'trinity', 'rcm'], m.id).toContain(VERIFIED_LABELS[m.id]?.kind); // a board's own list, ABRSM first, then Trinity, then RCM (pieceLabels.ts)
    expect(libraryItem(m.id)?.level, m.id).toBe(VERIFIED_LABELS[m.id].level);
    const r = importLibraryScore({ xml: xmlOf(scoreFile(m)) }, m, 2026);
    expect(r.error).toBeUndefined();
    expect(errorsOf(r.issues).map((i) => `${i.code} bar ${i.bar}: ${i.detail}`)).toEqual([]);
    expect(r.ok).toBe(true);
  });
});
