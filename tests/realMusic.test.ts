// Real music (content/realMusic.ts, officialRecordings.ts, engine/realTunes.ts, drills/realChartDrills.ts): the rights
// guard (every item is a US-PD composition with its year or a chords-only chart; no lyrics, no hosted audio, no
// non-official media), the charts parse, the served melodies are the checked ones, and the engines build drills.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PD_TUNES, POP_STARTER, REAL_TUNES, realTuneText, rightsTier, usPdCutoff, isUsPd } from '../src/content/realMusic';
import { embedUrl, OFFICIAL_RECORDINGS, isVideoId, officialRecording } from '../src/content/officialRecordings';
import { parseChart } from '../src/engine/charts';
import { HEADS } from '../src/content/heads';
import { guitarStrummable, offerableTunes, tuneBassSpec, tuneChart, tuneDrumText, tuneGuitarSpec, tuneMelody } from '../src/engine/realTunes';
import { generate } from '../src/engine/drills/generate';
import { parseTypedSong } from '../src/engine/drills/drumSong';
import { chartOfPiece, libraryFor, parsePieceKey, pieceActions, entryStyle } from '../src/engine/repLibrary';

const YEAR = 2026;

describe('real music: the rights guard', () => {
  it('the US cutoff in 2026 is 1930 (published ≥ 95 years ago, PD from the next 1 January)', () => {
    expect(usPdCutoff(2026)).toBe(1930);
    expect(usPdCutoff(2027)).toBe(1931);
  });
  it('every item has a rights record: a PD composition with its year (≤ cutoff) and authors, or a chords-only chart', () => {
    for (const t of REAL_TUNES) {
      if (t.group === 'pd') {
        expect(t.rights.kind, t.id).toBe('pd-composition');
        if (t.rights.kind !== 'pd-composition') continue;
        expect(t.rights.published, t.id).toBeLessThanOrEqual(usPdCutoff(YEAR));
        expect(isUsPd(t.rights, YEAR), t.id).toBe(true);
        expect(t.rights.basis.length, t.id).toBeGreaterThan(5);
        expect(t.rights.authors.length > 0 || t.rights.traditional === true, t.id).toBe(true);
        for (const a of t.rights.authors) expect(a.died === null || a.died < YEAR, `${t.id} ${a.name}`).toBe(true);
      } else {
        expect(t.rights.kind, t.id).toBe('chords-only');
        expect(t.melody, `${t.id}: a pop chart never has a melody`).toBeUndefined();
        expect(t.artist, t.id).toBeTruthy();
      }
    }
  });
  it('the region tier follows the latest credited author (life + 70); traditional tunes are 1A', () => {
    expect(rightsTier({ kind: 'pd-composition', published: 1929, authors: [{ name: 'a', died: 1943 }, { name: 'b', died: 1973 }], basis: 'x' }, YEAR)).toBe('1B');
    expect(rightsTier({ kind: 'pd-composition', published: 1929, authors: [{ name: 'a', died: 1955 }], basis: 'x' }, YEAR)).toBe('1A');
    expect(rightsTier({ kind: 'pd-composition', published: 1872, authors: [], traditional: true, basis: 'x' }, YEAR)).toBe('1A');
    expect(rightsTier({ kind: 'chords-only', note: 'x' }, YEAR)).toBeNull();
    const t = (id: string) => REAL_TUNES.find((x) => x.id === id)!;
    expect(rightsTier(t('i-got-rhythm').rights, YEAR)).toBe('1B');
    expect(rightsTier(t('indiana').rights, YEAR)).toBe('1A');
  });
  it('no lyrics, no audio, no media field on any item (only the listed fields)', () => {
    const allowed = new Set(['id', 'group', 'title', 'artist', 'home', 'bpm', 'style', 'form', 'sections', 'rights', 'melody', 'tab', 'chartChecked']);
    for (const t of REAL_TUNES) for (const k of Object.keys(t)) expect(allowed.has(k), `${t.id}.${k}`).toBe(true);
    const src = readFileSync('src/content/realMusic.ts', 'utf8');
    expect(src).not.toMatch(/\blyrics?\s*:/i);
    expect(src).not.toMatch(/\.(mp3|ogg|wav|m4a|flac|aac)\b/i);
    expect(src).not.toMatch(/https?:\/\/(www\.)?(youtube|youtu\.be|spotify)/i);
  });
  it('a melody is served only from a head checked note for note or a songbook tune; never on a chords-only item', () => {
    for (const t of REAL_TUNES) {
      const m = tuneMelody(t);
      if (!t.melody) {
        expect(m, t.id).toBeNull();
        continue;
      }
      expect(t.rights.kind, t.id).toBe('pd-composition');
      if (t.melody.from === 'head') {
        const h = HEADS.find((x) => x.id === t.melody!.id)!;
        expect(h.verify, t.id).toBeFalsy();
        expect(h.licence.kind === 'pd-worldwide' && h.licence.source.includes('Public Domain'), t.id).toBe(true);
      }
      expect(m!.length, t.id).toBeGreaterThan(8);
    }
    // the heads waiting for the owner's check stay chords only
    for (const id of ['indiana', 'love-me-or-leave-me', 'mean-to-me', 'my-blue-heaven']) expect(REAL_TUNES.find((x) => x.id === id)!.melody).toBeUndefined();
  });
  it('official recordings: one registry entry per item, only official well-formed videos, privacy-enhanced embed', () => {
    expect(Object.keys(OFFICIAL_RECORDINGS).sort()).toEqual(REAL_TUNES.map((t) => t.id).sort());
    for (const [id, recs] of Object.entries(OFFICIAL_RECORDINGS))
      for (const r of recs) {
        expect(r.official, id).toBe(true);
        expect(isVideoId(r.videoId), id).toBe(true);
        expect(r.channel.trim().length, id).toBeGreaterThan(0);
      }
    expect(embedUrl('abcdefghijk')).toBe('https://www.youtube-nocookie.com/embed/abcdefghijk?rel=0');
    expect(() => embedUrl('https://evil')).toThrow();
    expect(officialRecording('let-it-be')).toBeNull();
    const ui = readFileSync('src/ui/OfficialEmbed.tsx', 'utf8');
    expect(ui).toContain('embedUrl(');
    expect(ui).not.toMatch(/youtube\.com\/embed/);
  });
});

describe('real music: content', () => {
  it('about 15 PD tunes and a 20-chart pop starter, unique ids', () => {
    expect(PD_TUNES.length).toBeGreaterThanOrEqual(11);
    expect(POP_STARTER.length).toBe(20);
    expect(new Set(REAL_TUNES.map((t) => t.id)).size).toBe(REAL_TUNES.length);
  });
  it('every chart parses; sections are whole bars; tempo and key are sane', () => {
    for (const t of REAL_TUNES) {
      const p = parseChart(realTuneText(t));
      expect(p.errors, t.id).toEqual([]);
      expect(p.bars, t.id).toBeGreaterThanOrEqual(4);
      expect(t.bpm, t.id).toBeGreaterThanOrEqual(50);
      expect(t.bpm, t.id).toBeLessThanOrEqual(240);
      expect(t.home.key, t.id).toBeGreaterThanOrEqual(0);
      expect(t.home.key, t.id).toBeLessThan(12);
      expect(t.chartChecked, `${t.id}: a chart counts as checked only after the owner's check`).toBe(false);
    }
  });
  it('the PD heads keep their charts (the realMusic sections are the head chorus)', () => {
    for (const t of PD_TUNES.filter((x) => HEADS.some((h) => h.id === x.id))) {
      const h = HEADS.find((x) => x.id === t.id)!;
      expect(realTuneText(t).replace(/\s+/g, ' '), t.id).toBe(h.chords.replace(/\s+/g, ' '));
    }
  });
});

describe('real music: the engines', () => {
  it('library: every course lists the tunes; a tune opens as a chart with its melody when it has one', () => {
    for (const c of ['ear', 'voice', 'keys', 'guitar', 'bass', 'drums'] as const) {
      const keys = libraryFor(c).map((e) => e.key);
      for (const t of REAL_TUNES) expect(keys, `${c} ${t.id}`).toContain(`tune:${t.id}`);
    }
    expect(parsePieceKey('tune:let-it-be')).toEqual({ kind: 'tune', id: 'let-it-be' });
    const lib = libraryFor('keys');
    const pop = lib.find((e) => e.key === 'tune:let-it-be')!;
    expect(entryStyle(pop)).toBe('pop');
    const c = chartOfPiece(pop.ref, 'en', [])!;
    expect(c.text).toContain('Am F');
    expect(c.melody).toBeUndefined();
    const hard = chartOfPiece({ kind: 'tune', id: 'hard-times' }, 'en', [])!;
    expect(hard.melody!.length).toBeGreaterThan(20);
    expect(tuneChart('sb-swing-low', 'en')!.melody!.length).toBeGreaterThan(20);
  });
  it('the piece page: melody (when served), band, comp and improvise; drums get the song form', () => {
    const pop = libraryFor('keys').find((e) => e.key === 'tune:let-it-be')!;
    expect(pieceActions(pop, 'keys', true).map((a) => a.k)).toEqual(['band', 'comp', 'improvise', 'technique']);
    expect(pieceActions(pop, 'guitar', true).map((a) => a.k)).toContain('comp');
    expect(pieceActions(pop, 'bass', true).map((a) => a.k)).toContain('comp');
    expect(pieceActions(pop, 'drums', true).map((a) => a.k)).toEqual(['band', 'comp']);
    const pd = libraryFor('keys').find((e) => e.key === 'tune:hard-times')!;
    expect(pieceActions(pd, 'keys', true, { melody: true }).map((a) => a.k).slice(0, 3)).toEqual(['band', 'melody', 'melody']);
    // a chart with 6th chords has no strummed shapes: no guitar comp
    const ind = libraryFor('guitar').find((e) => e.key === 'tune:indiana')!;
    expect(pieceActions(ind, 'guitar', true).map((a) => a.k)).not.toContain('comp');
  });
  it('guitar strums and bass lines build for every tune they serve, in the chart key and moved', () => {
    for (const t of REAL_TUNES) {
      if (guitarStrummable(t)) {
        const d = generate(tuneGuitarSpec(t));
        expect(d.notes.length, t.id).toBeGreaterThan(8);
        expect(d.chart?.length, t.id).toBe(parseChart(realTuneText(t)).bars);
        const up = generate({ ...tuneGuitarSpec(t), key: (t.home.key + 5) % 12 });
        expect(up.itemId).not.toBe(d.itemId);
      }
      const b = generate(tuneBassSpec(t));
      expect(b.notes.length, t.id).toBeGreaterThan(8);
      expect(b.chart?.length, t.id).toBe(parseChart(realTuneText(t)).bars);
      expect(generate({ ...tuneBassSpec(t), key: 3 }).itemId, t.id).not.toBe(b.itemId);
    }
    expect(POP_STARTER.every(guitarStrummable)).toBe(true);
  });
  it('drums: every tune is a typed song form (≤ 48 bars) the drum song drill plays', () => {
    for (const t of REAL_TUNES) {
      const s = parseTypedSong(tuneDrumText(t));
      expect(s, t.id).not.toBeNull();
      expect(s!.sections.reduce((a, x) => a + x.bars, 0), t.id).toBeLessThanOrEqual(48);
    }
  });
  it('a "today / next" tune pick goes through the offer gate (browse waives it, plan respects availability)', () => {
    const learner = { course: 'keys', areas: {}, items: {}, ticked: new Set<string>(), available: (n: string) => n !== 'rep:tune:creep', memo: new Map(), tierOf: () => 0, areaOf: () => 'harmony' } as never;
    const plan = offerableTunes(learner, { selector: 'rep.tune', mode: 'plan', course: 'keys', day: '2026-12-01' });
    expect(plan).not.toContain('creep');
    expect(plan).toContain('let-it-be');
    expect(offerableTunes(learner, { selector: 'rep.tune', mode: 'browse', course: 'keys', day: '2026-12-01' })).toContain('creep');
  });
});
