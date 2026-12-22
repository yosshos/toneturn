// Owner 2026-12-20, the Repertoire screen (docs/mock-repertoire-etudes.html frame `mine`):
//   1. My pieces: In progress first, then Learned, each by last practised (the one status order inside each group); a × takes
//      a piece off In progress, its progress kept, and it is back once practised again. 3 rows each, then "Show all N".
//   2. Per tab: the one track rule of a piece (tracks.ts pieceInTrack) — a learned classical piece is never on the Jazz tab.
//   3. Classical opens first for anyone with the classical track.
//   4. The level header and sub-area rows (RepLevels): the progress screen's area rows, a bar of slots read from the shelf
//      (green = learned and counted, accent = in progress, grey = missing) with the kit's legend; no "Toward Level N" line. The card's words (owner 2026-12-22):
//      repLevelCard.test.ts.
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LIBRARY, libraryPieceId } from '../src/content/classicalLibrary';
import { hiddenNow, myPieces } from '../src/engine/piece/continue';
import { pieceInTrack } from '../src/engine/tracks';
import type { PlanState, RepLog } from '../src/engine/piece/coach';
import type { Piece } from '../src/engine/piece/score';
import type { Shelf } from '../src/engine/repLadder';
import { MyPiecesList, myPieceCards, piecesInTrack } from '../src/ui/Pieces';
import { repTabLevels, slotsOf } from '../src/ui/RepShelf';
import { progressStores } from '../src/ui/courseProgress';
import { repertoireArea } from '../src/engine/progressView';
import { myStandards } from '../src/engine/piece/continue';
import { RepLevels } from '../src/ui/RepLevels';
import { mergeStoredPiece } from '../src/engine/piece/pieceMerge';
import type { StoredPiece } from '../src/storage/pieceStore';

const P = {
  title: 'T',
  tempo: 100,
  bars: Array.from({ length: 8 }, (_, i) => ({ number: String(i + 1), start: i * 4, beats: 4 })),
  notes: Array.from({ length: 32 }, (_, i) => ({ midi: 40 + i, start: i, dur: 1, hand: 'R', bar: Math.floor(i / 4) })),
} as unknown as Piece;
const run = (at: string, u: number, o: Partial<RepLog> = {}): RepLog => ({ at, chunk: 'all', tempo: Math.round(100 * u), acc: 1, clean: true, from: 0, to: 7, u, cold: true, ...o });
const planOf = (log: RepLog[], done: boolean) =>
  ({ target: 100, chunks: [{ id: 'all', kind: 'chunk', from: 0, to: 7, tempo: 60, status: 'open', recent: [], fails: 0, downs: 0, best: 0 }], order: ['all'], cursor: 'all', upsInRow: 0, repsOnCursor: 0, totalUps: 0, loop: null, burst: null, warm: [], day: '2026-12-01', fullRuns: [], done, log }) as unknown as PlanState;
const stored = (lib: string, plan: PlanState, o: Partial<StoredPiece> = {}): StoredPiece => ({ id: libraryPieceId(lib), libId: lib, instrument: 'piano', piece: P, plan, addedAt: '2026-12-01T09:00:00.000Z', minutes: {}, ...o }) as StoredPiece;
const learned = (lib: string, at: string) => stored(lib, planOf([run(at, 1)], true));
const going = (lib: string, at: string, o: Partial<StoredPiece> = {}) => stored(lib, planOf([run(at, 0.5, { to: 3, chunk: 'c0' })], false), o);
const own = (id: string, at: string): StoredPiece => ({ id, piece: P, plan: planOf([run(at, 0.5, { to: 3, chunk: 'c0' })], false), addedAt: '2026-12-01T09:00:00.000Z', minutes: {} }) as StoredPiece;

const piano = LIBRARY.filter((x) => x.instrument === 'piano');
const classical = piano.filter((x) => x.period && x.period !== 'jazz-roots').map((x) => x.id);
const rag = piano.find((x) => x.period === 'jazz-roots')!.id;

describe('1. My pieces: In progress first, then Learned, each by last practised', () => {
  const ps = [learned(classical[0], '2026-12-15T10:00:00Z'), going(classical[1], '2026-12-17T10:00:00Z'), learned(classical[2], '2026-12-18T10:00:00Z'), going(classical[3], '2026-12-19T10:00:00Z')];
  it('the newest practice first inside each list; every piece under way before every learned one', () => {
    expect(myPieces(ps).map((r) => [r.id, r.learned])).toEqual([
      [libraryPieceId(classical[3]), false],
      [libraryPieceId(classical[1]), false],
      [libraryPieceId(classical[2]), true],
      [libraryPieceId(classical[0]), true],
    ]);
  });
  it('the × takes a piece off In progress; its progress is kept; it is back once practised after it', () => {
    const hidden = going(classical[1], '2026-12-17T10:00:00Z', { hiddenAt: '2026-12-18T08:00:00Z' });
    expect(hiddenNow(hidden)).toBe(true);
    expect(myPieces([hidden]).length).toBe(0);
    // the plan is untouched: practising it again (a take after the ×) brings it back with the same share
    const back = { ...hidden, plan: { ...hidden.plan, log: [...hidden.plan.log, run('2026-12-19T09:00:00Z', 0.6, { to: 3, chunk: 'c0' })] } } as StoredPiece;
    expect(hiddenNow(back)).toBe(false);
    expect(myPieces([back]).map((r) => r.id)).toEqual([libraryPieceId(classical[1])]);
  });
  it('a learned piece is never hidden (the × is on In progress only)', () => {
    const l = { ...learned(classical[0], '2026-12-15T10:00:00Z'), hiddenAt: '2026-12-19T00:00:00Z' };
    expect(myPieces([l]).length).toBe(1);
  });
  it('the × survives the sync join: the later time of the two copies holds', () => {
    const a = going(classical[1], '2026-12-17T10:00:00Z', { hiddenAt: '2026-12-18T08:00:00Z' });
    const b = going(classical[1], '2026-12-17T10:00:00Z');
    expect(mergeStoredPiece(a, b).hiddenAt).toBe('2026-12-18T08:00:00Z');
    expect(mergeStoredPiece(b, a).hiddenAt).toBe('2026-12-18T08:00:00Z');
  });
  for (const lang of ['en', 'he'] as const)
    it(`${lang}: the long case (5 in progress, 14 learned): 3 rows each, "Show all 5" and "Show all 14", a × per row in progress`, () => {
      const day = (d: number) => `2026-12-${String(d).padStart(2, '0')}T10:00:00Z`;
      const many = [...classical.slice(0, 5).map((id, i) => going(id, day(14 + i))), ...classical.slice(5, 19).map((id, i) => learned(id, day(1 + i)))];
      const html = renderToStaticMarkup(h(MyPiecesList, { rows: myPieceCards(many, lang), lang, onOpen: () => {} }));
      expect(html.indexOf('data-piece-mine-list="progress"')).toBeLessThan(html.indexOf('data-piece-mine-list="learned"'));
      expect(html.match(/data-piece-mine-row=/g)?.length).toBe(6);
      expect(html.match(/data-piece-mine-hide=/g)?.length).toBe(3);
      expect(html).toContain('data-piece-mine-all="progress:5"');
      expect(html).toContain('data-piece-mine-all="learned:14"');
      expect(html).toContain(lang === 'en' ? 'Show all 14' : 'הצגת כל ה־14');
      expect(html).toContain(lang === 'en' ? 'In progress' : 'בעבודה');
      // the × has its words under the list; no discouraging zero
      expect(html).toContain(lang === 'en' ? 'its progress is kept' : 'ההתקדמות נשמרת');
      expect(html).not.toMatch(/(^|[^\d])0%/);
    });
});

describe('2. per tab: one track rule for every piece', () => {
  it('the rule (owner 2026-12-20, Jazz Repertoire = standards only): a standard is Jazz; every notated piece is Classical — the library, the jazz-roots rags, an own piece; no track: all', () => {
    expect(pieceInTrack({ src: 'std' }, 'jazz')).toBe(true);
    expect(pieceInTrack({ src: 'std' }, 'classical')).toBe(false);
    expect(pieceInTrack({ period: 'jazz-roots' }, 'classical')).toBe(true);
    expect(pieceInTrack({ period: 'jazz-roots' }, 'jazz')).toBe(false);
    expect(pieceInTrack({ period: 'baroque' }, 'jazz')).toBe(false);
    expect(pieceInTrack({ period: 'baroque' }, 'classical')).toBe(true);
    expect(pieceInTrack({}, 'jazz')).toBe(false);
    expect(pieceInTrack({}, 'classical')).toBe(true);
    expect(pieceInTrack({ period: 'baroque' }, null)).toBe(true);
  });
  it('the bug: a learned classical piece is not on the Jazz tab; no stored piece is (rags and own pieces are Classical)', () => {
    const ps = [learned(classical[0], '2026-12-15T10:00:00Z'), going(rag, '2026-12-16T10:00:00Z'), own('mine-1', '2026-12-17T10:00:00Z')];
    expect(piecesInTrack(ps, 'jazz')).toEqual([]);
    expect(piecesInTrack(ps, 'classical').map((x) => x.id)).toEqual([libraryPieceId(classical[0]), libraryPieceId(rag), 'mine-1']);
    expect(piecesInTrack(ps, null).length).toBe(3);
  });
  it('a jazz-roots piece never credits the jazz track: the Repertoire records of the Jazz track hold no rag; Classical holds it', () => {
    const src = (track: 'jazz' | 'classical') => ({ ...progressStores(), pieces: [learned(rag, '2026-12-15T10:00:00Z')], now: Date.parse('2026-12-20T10:00:00Z'), track });
    // the row's `passed`: the records the track's level reads (the stored records stay whole)
    const has = (track: 'jazz' | 'classical') => (repertoireArea('keys', src(track))?.row.passed ?? 0) > 0;
    expect(has('jazz')).toBe(false);
    expect(has('classical')).toBe(true);
  });
  it('the Repertoire level rows and both tabs use it (no second copy of the rule)', () => {
    const pv = readFileSync('src/engine/progressView.ts', 'utf8');
    expect(pv).not.toMatch(/x\.period === 'jazz-roots'/);
    expect(pv.match(/pieceInTrack\(x, track\)/g)?.length).toBe(2);
    expect(readFileSync('src/ui/Repertoire.tsx', 'utf8')).toMatch(/piecesInTrack\(/);
    expect(readFileSync('src/ui/ClassicalLibrary.tsx', 'utf8')).toMatch(/piecesInTrack\(/);
  });
});

describe('1b. the Jazz tab\'s My pieces: the standards (the tunes store), no share, no x', () => {
  const states = [{ tuneId: 'a', counts: [] }, { tuneId: 'b', counts: [{}] }, { tuneId: 'c', counts: [] }, { tuneId: 'gone', counts: [] }];
  const takes = [{ tuneId: 'a', at: Date.parse('2026-12-10T10:00:00Z') }, { tuneId: 'b', at: Date.parse('2026-12-19T10:00:00Z') }, { tuneId: 'c', at: Date.parse('2026-12-18T10:00:00Z') }, { tuneId: 'a', at: Date.parse('2026-12-12T10:00:00Z') }];
  const rows = myStandards(states, takes, (id) => id, (id) => (id === 'gone' ? undefined : `Tune ${id}`));
  it('under way first (newest take first), then learned; a standard with no record is left out', () => {
    expect(rows.map((r) => [r.id, r.learned])).toEqual([['std:c', false], ['std:a', false], ['std:b', true]]);
    expect(rows[1].at).toBe('2026-12-12T10:00:00.000Z');
  });
  for (const lang of ['en', 'he'] as const)
    it(`${lang}: the rows show the day only, never a percentage or "Started", and carry no x`, () => {
      const html = renderToStaticMarkup(h(MyPiecesList, { rows, lang, onOpen: () => {} }));
      expect(html.match(/data-piece-mine-row=/g)?.length).toBe(3);
      expect(html).not.toMatch(/%|Started|התחלתם|data-piece-mine-hide/);
      expect(html).not.toContain(lang === 'en' ? 'its progress is kept' : 'ההתקדמות נשמרת');
    });
});

describe('3. Classical opens first for anyone with the classical track', () => {
  it('App: the tab order and the entry read "has the classical track", not "classical is the main track"', () => {
    const s = readFileSync('src/ui/App.tsx', 'utf8');
    expect(s).toMatch(/const repClassicalFirst = \(\) => [^\n]*tracks\.includes\('classical'\)/);
    expect(s).not.toMatch(/tracksOf\(s, s\.activeCourse\)\.tracks\[0\] === 'classical'/);
  });
});

const shelf = (o: Partial<Shelf>): Shelf => ({ target: 3, done: [], need: 3, have: 0, missing: ['exercise'], parts: [], present: [], picks: [], fills: new Map(), near: [], ...o });
const pick = (exId: string) => ({ exId, tier: 3, key: 0, fills: ['level' as const] });

describe('4. the sub-area slots come from the shelf (no level logic of their own)', () => {
  it('green = have, accent = picks already being learned, grey = the rest', () => {
    expect(slotsOf(shelf({ have: 1, picks: [pick('rep:lib:a'), pick('rep:lib:b')] }), new Set(['rep:lib:a']))).toEqual(['done', 'progress', 'missing']);
    expect(slotsOf(shelf({ have: 0 }), new Set())).toEqual(['missing', 'missing', 'missing']);
  });
  it('never more accent than the open slots; nothing at the top (no shelf)', () => {
    expect(slotsOf(shelf({ have: 2, picks: [pick('a'), pick('b')] }), new Set(['a', 'b']))).toEqual(['done', 'done', 'progress']);
    expect(slotsOf(null, new Set())).toEqual([]);
  });
  it('a count met but a condition still missing (a period): one more grey slot, the piece that fills it', () => {
    expect(slotsOf(shelf({ have: 3, missing: ['period'] }), new Set())).toEqual(['done', 'done', 'done', 'missing']);
  });
  it('the rows of each tab: Classical = Pieces (+ Études); Jazz = Standards only, its level the standards\' (none without takes)', () => {
    const cl = repTabLevels('keys', [learned(classical[0], '2026-12-15T10:00:00Z')], 'classical');
    expect(cl?.subs[0].sub).toBe('pieces');
    expect(cl?.subs.some((x) => x.sub === 'standards')).toBe(false);
    const none = repTabLevels('keys', [learned(classical[0], '2026-12-15T10:00:00Z')], 'jazz');
    expect(none?.subs.map((x) => x.sub)).toEqual(['standards']);
    const jz = repTabLevels('keys', [learned(rag, '2026-12-15T10:00:00Z')], 'jazz');
    expect(jz?.subs.map((x) => x.sub)).toEqual(['standards']);
    expect(jz?.level).toBeNull();
  });
  for (const lang of ['en', 'he'] as const)
    it(`${lang}: the card is the area rows (ar-row, LevelName, a bar of slots) with the kit legend; no "Toward Level" line`, () => {
      const subs = [
        { sub: 'pieces' as const, level: 2, shelf: shelf({ have: 1, picks: [pick('rep:lib:x')] }), slots: ['done', 'progress', 'missing'] as const, counted: [], holds: true },
        { sub: 'etudes' as const, level: 1, shelf: shelf({ target: 2, need: 1 }), slots: ['missing'] as const, counted: [], holds: true },
      ];
      const html = renderToStaticMarkup(h(RepLevels, { course: 'keys', lang, level: 1, subs: subs.map((x) => ({ ...x, slots: [...x.slots] })), track: 'classical', picks: () => h('p', { 'data-pick-row': 1 }, 'pick') }));
      expect(html.match(/class="ar-row"/g)?.length).toBe(2);
      expect(html).toContain('data-ar-slots="done progress missing"');
      expect(html).toContain('data-rep-sub="etudes"');
      expect(html).toContain('k-legend');
      expect(html).toContain(lang === 'en' ? 'counts for ' : 'נספרת ל');
      expect(html).toContain(lang === 'en' ? 'Level 2' : 'רמה 2');
      // the picks open under the row (the shelf with picks only)
      expect(html.match(/data-pick-row/g)?.length).toBe(1);
      expect(html).not.toMatch(/Toward|לקראת/);
      // English sub-area names in their own isolate (Hebrew rule)
      expect(html).toMatch(/<bdi[^>]*data-axis="sub:pieces"[^>]*>Pieces<\/bdi>/);
    });
});
