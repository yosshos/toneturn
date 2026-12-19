import { describe, expect, it } from 'vitest';
import { LIBRARY, LIBRARY_ALL, LIBRARY_META, SEEDED, libraryFor, loadLibraryPiece } from '../src/content/classicalLibrary';
import { etudePartOf, pianoEtudes } from '../src/engine/etudes';
import { ETUDE_FAMILIES, TAG_FAMILY, admit, etudeFamilyOf, licenceOf, metaErrors, rightsCheck, type LibraryMeta } from '../src/engine/library/schema';
import { importLibraryScore } from '../src/engine/library/importScore';
import { checkPiece, checkVoiceFill, errorsOf } from '../src/engine/library/validate';
import { areaDef } from '../src/engine/areaMap';
import { MAIN_STYLES, STYLE_COURSES } from '../src/engine/styles';
import { focusFromPicks, togglePick } from '../src/engine/styleFocus';
import { browseLibrary, nearestLevel } from '../src/engine/library/browse';
import { posInLevel } from '../src/engine/library/levelStep';
import { libraryTarget, markTarget } from '../src/engine/piece/libraryTarget';

const base = (): LibraryMeta => ({ ...LIBRARY_META[0], id: 'test-piece' });

describe('GUARD: every library item has a valid rights record', () => {
  it('each record passes the rights rule and the schema', () => {
    for (const m of LIBRARY_META) {
      const r = rightsCheck(m, 2026);
      expect(r.errors, m.id).toEqual([]);
      expect(metaErrors(m), m.id).toEqual([]);
      expect(['PD', 'CC0', 'CC-BY']).toContain(r.licence);
    }
    expect(LIBRARY_ALL.length).toBe(LIBRARY_META.length);
  });
  it('the jazz roots shelf (owner 2026-12-09): US public domain by first publication, PD edition, sourced year, printed tempo words', async () => {
    const shelf = LIBRARY_META.filter((m) => m.period === 'jazz-roots');
    expect(shelf.length).toBeGreaterThanOrEqual(16);
    for (const m of shelf) {
      // first published 1930 or earlier (95 years: PD in the US from 1 Jan 2026), never a year inferred from the composer
      expect(m.published, m.id).toBeLessThanOrEqual(1930);
      expect(rightsCheck(m, 2026).errors, m.id).toEqual([]);
      // the edition itself is public domain (no CC BY-SA engraving, no post-1930 arrangement)
      expect(licenceOf(m.licence), m.id).toBe('PD');
      // a Mutopia PD file, or (scripts/omr, 2026-12-10) a first-edition IMSLP scan read and checked bar by bar by hand
      if (m.editionCheck === 'single-source-hand-checked') expect(m.sourceUrl, m.id).toMatch(/^https:\/\/imslp\.org\/wiki\//);
      else expect(m.sourceUrl, m.id).toMatch(/^https:\/\/www\.mutopiaproject\.org\/ftp\//);
      // the year rests on a named source; the level is a stated estimate until a listing is verified
      expect(m.publishedBasis, m.id).toMatch(/IMSLP https:\/\/imslp\.org\/wiki\/|first publication|Reproduction of original edition/);
      expect(m.levelBasis ?? m.levelSource, m.id).toBeTruthy();
      expect(m.style, m.id).toBe('jazz');
      expect(m.qa, m.id).toBe('unchecked');
      // the target comes from the edition's printed words, never from the typesetter's MIDI tempo
      expect(m.tempo, m.id).toBeUndefined();
      const p = await loadLibraryPiece(m);
      expect(markTarget(m.tempoMark, p), `${m.id}: "${m.tempoMark}"`).not.toBeNull();
      expect(libraryTarget(m, p), m.id).toBe(markTarget(m.tempoMark, p));
      expect(libraryTarget(m, p), m.id).toBeGreaterThanOrEqual(40);
      expect(libraryTarget(m, p), m.id).toBeLessThanOrEqual(200);
    }
  }, 60_000);
  it('ids are unique and the nine engraved excerpts are all seeded', () => {
    expect(new Set(LIBRARY_META.map((m) => m.id)).size).toBe(LIBRARY_META.length);
    for (const id of SEEDED) expect(LIBRARY_META.some((m) => m.notes.kind === 'pd' && m.notes.id === id), id).toBe(true);
  });
  it('every item is classical (the jazz roots shelf: jazz), piano or guitar, and its notes load', async () => {
    for (const m of LIBRARY_ALL) {
      // the jazz roots shelf (owner 2026-12-09) is the one period whose style is jazz; every other item is classical
      expect(m.style, m.id).toBe(m.period === 'jazz-roots' ? 'jazz' : 'classical');
      expect(['piano', 'guitar']).toContain(m.instrument);
      const p = await loadLibraryPiece(m);
      expect(p.notes.length, m.id).toBeGreaterThan(0);
      expect(errorsOf(checkPiece(p, m.level, m.instrument)), m.id).toEqual([]);
    }
    // ~17–21 s alone for the whole library; a loaded machine running several files at once went past 30 s
  }, 90_000);
});

describe('the rights rule', () => {
  it('allows only Public Domain, CC0 and CC BY', () => {
    expect(licenceOf('Public Domain')).toBe('PD');
    expect(licenceOf('CC0 1.0 Universal')).toBe('CC0');
    expect(licenceOf('CC BY 4.0')).toBe('CC-BY');
    expect(licenceOf('Creative Commons Attribution 3.0')).toBe('CC-BY');
    for (const bad of ['CC BY-SA 4.0', 'Creative Commons Attribution-ShareAlike 3.0', 'CC BY-NC 4.0', 'CC BY-ND', 'All rights reserved', '', 'unknown', 'MuseData'])
      expect(licenceOf(bad), bad).toBeNull();
  });
  it('rejects BY-SA, unknown licences, CC BY without attribution or late publication (US law; a late death year is fine)', () => {
    expect(rightsCheck({ ...base(), licence: 'CC BY-SA 4.0' }, 2026).ok).toBe(false);
    expect(rightsCheck({ ...base(), licence: 'whatever' }, 2026).ok).toBe(false);
    expect(rightsCheck({ ...base(), licence: 'CC BY 4.0' }, 2026).ok).toBe(false);
    expect(rightsCheck({ ...base(), licence: 'CC BY 4.0', attribution: 'Typeset by X, CC BY 4.0' }, 2026).ok).toBe(true);
    // Mikrokosmos: published 1940 — not public domain in the US
    expect(rightsCheck({ ...base(), published: 1940, composerDied: 1945 }, 2026).errors.join()).toMatch(/published 1940/);
    // US law (owner 2026-12-09): a pre-1930 US publication is free even when the composer died later (Philipp, d. 1958, Schirmer 1898)
    expect(rightsCheck({ ...base(), published: 1898, composerDied: 1958 }, 2026).ok).toBe(true);
    // the edge of the rule in 2026: published 1930
    expect(rightsCheck({ ...base(), published: 1930, composerDied: 1955 }, 2026).ok).toBe(true);
    expect(rightsCheck({ ...base(), published: 1931, composerDied: 1900 }, 2026).ok).toBe(false);
    expect(rightsCheck({ ...base(), sourceUrl: '' }, 2026).ok).toBe(false);
    expect(rightsCheck({ ...base(), publishedBasis: '' }, 2026).ok).toBe(false);
  });
  it('an item without a valid rights record never reaches the library', () => {
    const bad = { ...base(), id: 'bad', licence: 'CC BY-SA 3.0' };
    expect(admit([base(), bad], 2026).map((x) => x.id)).toEqual(['test-piece']);
  });
});

describe('études: linked to a technique family in the Technique area', () => {
  const techFams = areaDef('keys', 'technique')!.families;
  it('every étude family is a keys Technique family', () => {
    // SPEC-ETUDES §2.2: control (voicing) and accomp (Alberti) are étude families with their own homes, not Technique families
    for (const f of ETUDE_FAMILIES.filter((x) => x !== 'control' && x !== 'accomp')) expect(techFams, f).toContain(f);
    // SPEC-REPERTOIRE-READING §2.9 (b): Alberti feeds Solo piano (accomp) and voicing Touch (control), by the drills' own
    // homes; every other tag a Technique family
    const home: Record<string, string> = { alberti: 'accomp', voicing: 'control' };
    for (const [t, f] of Object.entries(TAG_FAMILY)) {
      if (home[t]) expect(f).toBe(home[t]);
      else expect(techFams, f).toContain(f!);
    }
  });
  it('seeded études have a family and a kind, and are listed in the Études area (SPEC-ETUDES v0.4: one list)', () => {
    // the piano's études (a guitar étude has no keys technique family yet: schema.ts)
    const et = LIBRARY.filter((x) => x.type === 'etude' && x.instrument === 'piano');
    expect(et.length).toBeGreaterThan(0);
    for (const e of et) {
      expect(e.etudeFamily).toBeTruthy();
      expect(etudePartOf(e)).not.toBeNull();
      expect(pianoEtudes().map((x) => x.id)).toContain(e.id);
    }
  });
  it('the family comes from the first technique tag when none is given', () => {
    expect(etudeFamilyOf({ type: 'etude', technique: ['legato', 'scales'] })).toBe('scales');
    expect(etudeFamilyOf({ type: 'etude', technique: ['legato', 'pedal'] })).toBeUndefined();
    expect(metaErrors({ ...base(), type: 'etude', technique: ['legato'], family: undefined })).toContain('an étude needs a technique family');
  });
});

describe('classical in the style focus (no locks)', () => {
  it('classical is a main style the keys course offers, and can be picked with up to two more', () => {
    expect(MAIN_STYLES).toContain('classical');
    expect(STYLE_COURSES.classical).toContain('keys');
    const f = focusFromPicks('keys', ['classical']);
    expect(f.main).toBe('classical');
    const g = togglePick('keys', togglePick('keys', f, 'jazz'), 'brazil');
    expect(g).toEqual({ main: 'classical', also: ['jazz', 'brazil'] });
  });
});

describe('the library browser (pure)', () => {
  it('filters by level, composer, type and technique, searches, and orders each level easiest first', () => {
    const all = browseLibrary(LIBRARY, {}, 'en');
    expect(all.length).toBe(LIBRARY.length);
    expect(browseLibrary(LIBRARY, { level: 1 }, 'en').every((x) => x.level === 1)).toBe(true);
    expect(browseLibrary(LIBRARY, { composer: 'Bach' }, 'en').every((x) => x.composerKey === 'Bach')).toBe(true);
    expect(browseLibrary(LIBRARY, { type: 'etude' }, 'en').every((x) => x.type === 'etude')).toBe(true);
    expect(browseLibrary(LIBRARY, { technique: 'counterpoint' }, 'en').every((x) => x.technique.includes('counterpoint'))).toBe(true);
    // the eleven complete Mutopia inventions (1, 6, 9, 12 are CC BY-SA there) and the ones transcribed from the
    // Bach-Gesellschaft scan (scan_build.py), each work once (the engraved excerpts of 8 and 13 are listed as the full pieces)
    const inventions = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15].map((n) => `bach-invention-${String(n).padStart(2, '0')}`);
    expect(browseLibrary(LIBRARY, { q: 'invention' }, 'en').map((x) => x.id).sort()).toEqual(inventions);
    expect(browseLibrary(LIBRARY, { q: 'BWV 846' }, 'en').map((x) => x.id)).toEqual(['wtc1-prelude-c']);
    expect(browseLibrary(LIBRARY, { q: 'אינוונציה' }, 'he').length).toBe(inventions.length);
    // owner 2026-12-13: within a level, easiest first (the step never falls along the list)
    for (let lv = 0; lv <= 8; lv++) {
      const steps = browseLibrary(LIBRARY, { level: lv }, 'en').map((x) => posInLevel(x));
      expect(steps).toEqual([...steps].sort((a, b) => a - b));
    }
  });
  it('the essential filter and every level filter work on the full set; an empty level falls back to the nearest', () => {
    const ess = browseLibrary(LIBRARY, { essential: true }, 'en');
    expect(ess.length).toBeGreaterThan(10);
    expect(ess.every((x) => x.essential)).toBe(true);
    for (let lv = 0; lv <= 8; lv++) {
      const xs = browseLibrary(LIBRARY, { level: lv }, 'en');
      expect(xs.every((x) => x.level === lv)).toBe(true);
      // a level with pieces never falls back; one without (level 0 today) shows the nearest level that has some
      if (xs.length) expect(nearestLevel(LIBRARY, { level: lv }, 'en')).toBeNull();
      else expect(browseLibrary(LIBRARY, { level: nearestLevel(LIBRARY, { level: lv }, 'en')! }, 'en').length).toBeGreaterThan(0);
    }
    // the piano library has level 0 since the Czerny Op. 599 OMR études: its level-0 filter needs no fallback
    expect(nearestLevel(libraryFor('piano'), { level: 0 }, 'en')).toBeNull();
    expect(nearestLevel(LIBRARY, {}, 'en')).toBeNull();
    // nothing anywhere with these filters: no fallback level
    expect(nearestLevel(LIBRARY, { level: 3, q: 'zzzz-no-such-piece' }, 'en')).toBeNull();
  });
  it('search stays fast on the full set (100+ items, every keystroke)', () => {
    expect(LIBRARY.length).toBeGreaterThan(100);
    const t0 = performance.now();
    for (let i = 0; i < 200; i++) for (const q of ['b', 'ba', 'bach', 'bach inv', 'שופן', 'op 28']) browseLibrary(LIBRARY, { q }, i % 2 ? 'he' : 'en');
    // 1,200 searches: well under a frame each
    expect((performance.now() - t0) / 1200).toBeLessThan(5);
  });
});

// ------------------------------------------------------------------ the import pipeline

const xml = (measures: string, extra = '') => `<?xml version="1.0"?><score-partwise><work><work-title>T</work-title></work><part-list><score-part id="P1"/></part-list><part id="P1">${measures}</part>${extra}</score-partwise>`;
const note = (step: string, oct: number, dur: number, o: { staff?: number; voice?: number; chord?: boolean; finger?: number; rest?: boolean } = {}) =>
  `<note>${o.chord ? '<chord/>' : ''}${o.rest ? '<rest/>' : `<pitch><step>${step}</step><octave>${oct}</octave></pitch>`}<duration>${dur}</duration><voice>${o.voice ?? 1}</voice><staff>${o.staff ?? 1}</staff>${o.finger ? `<notations><technical><fingering>${o.finger}</fingering></technical></notations>` : ''}</note>`;
const attrs = '<attributes><divisions>1</divisions><key><fifths>0</fifths></key><time><beats>4</beats><beat-type>4</beat-type></time><staves>2</staves></attributes>';

describe('MusicXML import: both hands, marks, pedal, fingering slots', () => {
  const src = xml(
    `<measure number="1">${attrs}<direction><direction-type><dynamics><p/></dynamics></direction-type><staff>1</staff></direction><direction><direction-type><pedal type="start"/></direction-type><staff>2</staff></direction>${note('C', 5, 1, { finger: 1 })}${note('D', 5, 1, { finger: 2 })}${note('E', 5, 2, { finger: 3 })}<backup><duration>4</duration></backup>${note('C', 3, 4, { staff: 2, voice: 2 })}</measure>` +
      `<measure number="2"><direction><direction-type><pedal type="change"/></direction-type><staff>2</staff></direction>${note('G', 4, 4)}<backup><duration>4</duration></backup>${note('G', 2, 2, { staff: 2, voice: 2 })}<direction><direction-type><pedal type="stop"/></direction-type><staff>2</staff></direction>${note('G', 2, 2, { staff: 2, voice: 2, rest: true })}</measure>`,
  );
  it('reads hands, dynamics, fingering and pedal spans', () => {
    const r = importLibraryScore({ xml: src }, base(), 2026);
    expect(r.error).toBeUndefined();
    const p = r.piece!;
    expect(p.notes.filter((n) => n.hand === 'R').length).toBe(4);
    expect(p.notes.filter((n) => n.hand === 'L').length).toBe(2);
    expect(p.notes.find((n) => n.midi === 72)!.finger).toBe(1);
    expect(p.notes.find((n) => n.midi === 76)!.finger).toBe(3);
    expect(p.notes.find((n) => n.midi === 72)!.dyn).toBe('p');
    expect(p.pedal).toEqual([{ start: 0, end: 4 }, { start: 4, end: 6 }]);
    expect(r.ok).toBe(true);
    expect(p.title).toBe(base().title.en);
  });
  it('a rights problem keeps an otherwise clean score out', () => {
    expect(importLibraryScore({ xml: src }, { ...base(), licence: 'CC BY-SA 4.0' }, 2026).ok).toBe(false);
  });
});

describe('transcription checks', () => {
  it('flags a short voice, an over-full bar, an impossible span, a doubled note and out-of-range notes', () => {
    const src = xml(
      `<measure number="1">${attrs}${note('C', 4, 4)}<backup><duration>4</duration></backup>${note('C', 3, 2, { staff: 2 })}</measure>` +
        `<measure number="2">${note('C', 4, 4)}${note('D', 4, 1)}<backup><duration>5</duration></backup>${note('C', 3, 4, { staff: 2 })}</measure>` +
        `<measure number="3">${note('C', 4, 4)}${note('G', 5, 4, { chord: true })}${note('C', 4, 4, { chord: true })}<backup><duration>4</duration></backup>${note('C', 0, 4, { staff: 2 })}</measure>` +
        `<measure number="4">${note('C', 4, 4)}<backup><duration>4</duration></backup>${note('C', 3, 4, { staff: 2 })}</measure>`,
    );
    const r = importLibraryScore({ xml: src }, base(), 2026);
    const codes = (c: string) => r.issues.filter((i) => i.code === c);
    expect(codes('bar-length').some((i) => i.bar === '2' && i.severity === 'error')).toBe(true);
    expect(codes('span').some((i) => i.bar === '3' && i.severity === 'error')).toBe(true);
    expect(codes('unison').some((i) => i.bar === '3' && i.severity === 'error')).toBe(true);
    expect(codes('range').some((i) => i.bar === '3')).toBe(true);
    expect(r.ok).toBe(false);
    // the first bar's short left hand (an upbeat bar is checked against its own longest voice)
    expect(checkVoiceFill(src).some((i) => i.bar === '1')).toBe(true);
  });
  it('a clean two-voice bar passes', () => {
    const src = xml(`<measure number="1">${attrs}${note('E', 5, 2, { voice: 1 })}${note('D', 5, 2, { voice: 1 })}<backup><duration>4</duration></backup>${note('C', 5, 4, { voice: 2 })}<backup><duration>4</duration></backup>${note('C', 3, 4, { staff: 2, voice: 3 })}</measure><measure number="2">${note('C', 5, 4)}<backup><duration>4</duration></backup>${note('C', 3, 4, { staff: 2 })}</measure>`);
    const r = importLibraryScore({ xml: src }, base(), 2026);
    expect(errorsOf(r.issues)).toEqual([]);
    expect(r.ok).toBe(true);
  });
});
