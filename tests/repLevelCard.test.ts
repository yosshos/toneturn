// Owner 2026-12-22, the Repertoire level card was unclear: "You are at Level N", each row's next level in counted words
// (from the one need engine), the pieces that already count named under the bar, the legend's "counts for Level M", the
// same on My pieces' rows and one line on Today.
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { LIBRARY, libraryPieceId } from '../src/content/classicalLibrary';
import { levelLabel } from '../src/engine/levelLabel';
import type { PlanState, RepLog } from '../src/engine/piece/coach';
import type { Piece } from '../src/engine/piece/score';
import type { PieceNeed, Shelf } from '../src/engine/repLadder';
import type { StoredPiece } from '../src/storage/pieceStore';
import { MyPiecesList, myPieceCards } from '../src/ui/Pieces';
import { needCountText, PieceCountLine } from '../src/ui/pieceNeed';
import { RepLevels } from '../src/ui/RepLevels';
import { countingPieces, repTabLevels, todayRepNeed, type RepSubRow } from '../src/ui/RepShelf';

const need = (o: Partial<PieceNeed>): PieceNeed => ({ target: 2, kind: 'exercise', parts: [], have: 1, need: 3, present: [], picks: [], ...o });
const text = (html: string) => html.replace(/<[^>]+>/g, '').replace(/‏/g, '');

describe('the next line, in counted words', () => {
  it('pieces: X of Y, N more to go; X = 0 names only Y (never "0 of")', () => {
    expect(needCountText(need({ have: 1 }), 'en', 'pieces')).toBe('1 of 3 pieces. 2 more to go');
    expect(needCountText(need({ have: 2 }), 'en', 'pieces')).toBe('2 of 3 pieces. 1 more to go');
    expect(needCountText(need({ have: 1 }), 'he', 'pieces')).toBe('1 מתוך 3 יצירות. חסרות עוד 2');
    expect(needCountText(need({ have: 2 }), 'he', 'pieces')).toBe('2 מתוך 3 יצירות. חסרה עוד אחת');
    expect(needCountText(need({ have: 0 }), 'en', 'pieces')).toBe('3 pieces');
    expect(needCountText(need({ have: 0 }), 'he', 'pieces')).toBe('3 יצירות');
    expect(needCountText(need({ have: 0, need: 1 }), 'en', 'pieces')).toBe('1 piece');
    expect(needCountText(need({ have: 0, need: 1 }), 'he', 'pieces')).toBe('יצירה אחת');
  });
  it('Today says the count only', () => {
    expect(needCountText(need({ have: 1 }), 'en', 'pieces', { short: true })).toBe('1 of 3 pieces');
    expect(needCountText(need({ have: 0 }), 'he', 'pieces', { short: true })).toBe('3 יצירות');
  });
  it('a named condition is never lost, and a met count never reads "0 more"', () => {
    expect(needCountText(need({ have: 3, kind: 'period' }), 'en', 'pieces')).toBe('a piece from another period');
    expect(needCountText(need({ have: 2, kind: 'period' }), 'en', 'pieces')).toBe('2 of 3 pieces. 1 more to go: a piece from another period');
    expect(needCountText(need({ have: 1, kind: 'key' }), 'he', 'pieces')).toBe('1 מתוך 3 יצירות. חסרות עוד 2, ביניהן יצירה בסולם אחר');
  });
  it('études: one in progress; two kinds', () => {
    const one = need({ have: 0, need: 1, kind: 'exercise' });
    expect(needCountText(one, 'en', 'etudes', { going: true })).toBe('one étude, in progress');
    expect(needCountText(one, 'he', 'etudes', { going: true })).toBe('אטיוד אחד, בתהליך');
    expect(needCountText(one, 'en', 'etudes')).toBe('1 étude');
    expect(needCountText(need({ have: 0, need: 2, kind: 'part', parts: ['fingers', 'figures'] }), 'en', 'etudes')).toBe('2 études of 2 kinds');
    expect(needCountText(need({ have: 1, need: 2, kind: 'part', parts: ['fingers'] }), 'he', 'etudes')).toBe('1 מתוך 2 אטיודים. חסר עוד אחד: עבודת אצבעות');
  });
  it('the level sits in its own isolate', () => {
    const html = renderToStaticMarkup(h(PieceCountLine, { need: need({}), lang: 'he', area: 'pieces' }));
    expect(html).toMatch(/<bdi[^>]*><span[^>]*data-level="2"[^>]*>רמה 2<\/span><\/bdi>/);
    expect(text(html)).toBe('לרמה 2: 1 מתוך 3 יצירות. חסרות עוד 2');
  });
});

const shelf = (o: Partial<Shelf>): Shelf => ({ target: 2, done: [], need: 3, have: 1, missing: ['exercise'], parts: [], present: [], picks: [], fills: new Map(), near: [], ...o });
const counted = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, title: { en: `Minuet ${i + 1}`, he: `מינואט ${i + 1}` } }));
const card = (lang: 'en' | 'he', subs: RepSubRow[], level: number | null = 1) => renderToStaticMarkup(h(RepLevels, { course: 'keys', lang, level, subs, track: 'classical', picks: () => null }));

describe('the card', () => {
  const subs: RepSubRow[] = [
    { sub: 'pieces', level: 1, shelf: shelf({}), slots: ['done', 'missing', 'missing'], counted: counted(1), holds: true },
    { sub: 'etudes', level: 1, shelf: shelf({ need: 1, have: 0 }), slots: ['progress'], counted: [], holds: true },
  ];
  it('header, caption, next lines, names and legend', () => {
    const en = text(card('en', subs));
    expect(en).toContain('You are at Level 1');
    expect(en).toContain('The lower of Pieces and Études');
    expect(en).toContain('For Level 2: 1 of 3 pieces. 2 more to go');
    expect(en).toContain('For Level 2: one étude, in progress');
    expect(en).toContain('Minuet 1');
    expect(en).toContain('counts for Level 2');
    expect(en).not.toContain('learned, counts');
    const he = text(card('he', subs));
    expect(he).toContain('אתה ברמה 1');
    expect(he).toContain('הנמוכה מבין יצירות ואטיודים');
    expect(he).toContain('נספרת לרמה 2');
  });
  it('more than two names fold as +N', () => {
    const html = card('en', [{ ...subs[0], counted: counted(3), slots: ['done', 'done', 'done'] }]);
    expect(text(html)).toContain('Minuet 2+1');
    expect(html).not.toContain('Minuet 3');
  });
  it('two rows working toward different levels: the legend names no number', () => {
    const t = text(card('en', [subs[0], { ...subs[1], shelf: shelf({ target: 3, need: 2 }), slots: ['done', 'missing'] }]));
    expect(t).toContain('counts for the next level');
  });
  it('one sub-area (Jazz): no "lower of" caption', () => {
    expect(text(card('en', [{ ...subs[0], sub: 'standards' }]))).not.toContain('The lower of');
  });
});

// a learner with one Clementi movement learned and another under way whose clean runs already count
const P = {
  title: 'T',
  tempo: 100,
  bars: Array.from({ length: 8 }, (_, i) => ({ number: String(i + 1), start: i * 4, beats: 4 })),
  notes: Array.from({ length: 32 }, (_, i) => ({ midi: 40 + i, start: i, dur: 1, hand: 'R', bar: Math.floor(i / 4) })),
} as unknown as Piece;
const run = (at: string, u: number): RepLog => ({ at, chunk: 'all', tempo: Math.round(120 * u), acc: 1, clean: true, from: 0, to: 7, u, cold: true });
const planOf = (log: RepLog[], done: boolean) =>
  ({ target: 120, chunks: [{ id: 'all', kind: 'chunk', from: 0, to: 7, tempo: 60, status: 'open', recent: [], fails: 0, downs: 0, best: 0 }], order: ['all'], cursor: 'all', upsInRow: 0, repsOnCursor: 0, totalUps: 0, loop: null, burst: null, warm: [], day: '2026-12-01', fullRuns: [], done, log }) as unknown as PlanState;
const lib = LIBRARY.find((x) => x.id === 'clementi-36-1-i')!;
const under: StoredPiece = { id: libraryPieceId(lib.id), libId: lib.id, instrument: 'piano', piece: P, plan: planOf([run('2026-12-10T10:00:00Z', 0.95), run('2026-12-12T10:00:00Z', 0.95)], false), addedAt: '2026-12-01T09:00:00.000Z', minutes: {} } as StoredPiece;
const NOW = Date.parse('2026-12-20T10:00:00Z');

describe('from the one engine', () => {
  it('the card names what counts, and the My pieces row and Today say the same level', () => {
    const lv = repTabLevels('keys', [under], 'classical', NOW)!;
    const pieces = lv.subs[0];
    expect(pieces.counted.map((c) => c.title.en)).toEqual(['Sonatina in C, 1st movement']);
    const m = countingPieces([under], NOW);
    expect(m.get(under.id)).toEqual({ target: pieces.shelf!.target, bpm: 120 });
    const t = todayRepNeed('keys', [under], NOW)!;
    expect([t.sub, t.need.target, t.need.have, t.need.need]).toEqual(['pieces', pieces.shelf!.target, 1, 3]);
    for (const lang of ['en', 'he'] as const) {
      const row = text(renderToStaticMarkup(h(MyPiecesList, { rows: myPieceCards([under], lang), lang, onOpen: () => {}, counting: m })));
      expect(row).toContain(lang === 'en' ? `Counts for ${levelLabel(pieces.shelf!.target, lang)} · target ♩120` : `נספרת ל${levelLabel(pieces.shelf!.target, lang)} · יעד ♩120`);
    }
  });
});
