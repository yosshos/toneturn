// SPEC-LEVELS-BY-COMBINATION §6.4–§6.6 (M15) on the screen: the offer is one line with its tempo in an LTR isolate and
// the credited sub-areas each in their own isolate (never a list in one); the Variants row has a legend for every mark it
// shows (filled, ring and each glyph); no emoji; the learned page never shows the offer for an instrument without variants.
import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { libraryFor, loadLibraryPiece } from '../src/content/classicalLibrary';
import { GUITAR, PIANO } from '../src/engine/piece/instrument';
import { pieceVariantOffer, playedVariants, pvId, type VariantLearner, type VariantPiece } from '../src/engine/piece/pieceVariants';
import type { ItemState } from '../src/engine/drills/types';
import { LearnedLine, VariantHistory, VariantOfferCard } from '../src/ui/PieceVariants';

const ID = 'minuet-g-anh114';
const EMOJI = /\p{Extended_Pictographic}/u;
const learner: VariantLearner = { W: { subdivision: 1, articulation: 6, dynamics: 4, balance: 2, pulse: 2 }, items: {}, mic: false, midi: true, now: Date.parse('2026-12-15T10:00:00Z') };
const rec = (id: string, o: Partial<ItemState>): ItemState => ({ itemId: id, family: 'pv', key: 0, hands: 'RL', cleanBpm: 0, goalBpm: 0, streak: 0, fails: 0, ewma: { cv: 0, sd: 0, vsd: 0, hands: 0, acc: 0 }, takes: 1, last: '2026-12-14T10:00:00Z', history: [], passLog: [], ...o }) as ItemState;

async function minuet(): Promise<VariantPiece> {
  const item = libraryFor('piano').find((x) => x.id === ID)!;
  const p = await loadLibraryPiece(item);
  return { key: ID, piece: p, style: item.style, timing: item.timing, technique: item.technique, learned: true, target: 112, learnedBpm: 112 };
}

describe('piece variants on the screen (M15)', () => {
  it('the offer: one line, the tempo isolated, each credited sub-area its own isolate, Play / Another / Not now', async () => {
    const offers = pieceVariantOffer(await minuet(), learner);
    expect(offers.length).toBeGreaterThan(1);
    for (const lang of ['en', 'he'] as const) {
      const html = renderToStaticMarkup(createElement(VariantOfferCard, { offers, pieceKey: ID, lang, onPlay: () => {} }));
      expect(html).toContain('<bdi dir="ltr">♩66</bdi>');
      expect(html).toContain('<bdi>Time</bdi> · <bdi>Subdivision</bdi>');
      // left-to-right marks around the pair: a Hebrew line shows "Time · Subdivision", not the two names swapped
      expect(html).toContain('\u200E<bdi>Time</bdi> · <bdi>Subdivision</bdi>\u200E');
      expect(html).not.toMatch(/<bdi[^>]*>[^<]*(,|·)[^<]*<\/bdi>/);
      expect(html).toContain(lang === 'he' ? 'נגנו' : 'Play');
      expect(html).toContain(lang === 'he' ? 'אחרת' : 'Another');
      expect(html).toContain(lang === 'he' ? 'לא עכשיו' : 'Not now');
      expect(html).toContain(lang === 'he' ? 'היצירה נשארת נלמדת.' : 'The piece stays learned.');
      expect(html).not.toMatch(EMOJI);
      expect(html.match(/class="pv-offer-txt"/g)).toHaveLength(1);
    }
  });

  it('every tempo of the page (the learned line, the offer) is one LTR isolate that starts with the note: it shows "♩112", never "112♩"', async () => {
    const offers = pieceVariantOffer(await minuet(), learner);
    for (const lang of ['en', 'he'] as const) {
      const html =
        renderToStaticMarkup(createElement(LearnedLine, { tempo: 112, at: '2026-12-12T10:00:00Z', lang })) +
        renderToStaticMarkup(createElement(VariantOfferCard, { offers, pieceKey: ID, lang, onPlay: () => {} }));
      const tempos = [...html.matchAll(/<bdi[^>]*>([^<]*♩[^<]*)<\/bdi>/g)];
      expect(tempos.length, lang).toBe(2);
      for (const m of tempos) {
        expect(m[0], lang).toMatch(/^<bdi dir="ltr">♩\d+<\/bdi>$/);
        expect(m[1]).toMatch(/^♩\d+$/);
      }
      // no tempo outside an isolate: every ♩ in the markup sits inside one of them
      expect(html.replace(/<bdi dir="ltr">♩\d+<\/bdi>/g, '')).not.toContain('♩');
    }
  });

  it('the Variants row: one mark per variant, filled when mastered, and a legend line for every mark shown', () => {
    const STAC = pvId(ID, 0, 7, [{ axis: 'artic', value: 'staccato' }]);
    const CRESC = pvId(ID, 0, 7, [{ axis: 'loud-shape', value: 'cresc', from: 'p' }]);
    const items = {
      [STAC]: rec(STAC, { cleanBpm: 112, history: [{ at: '2026-12-12T10:00:00Z', bpm: 110, cv: 0 }, { at: '2026-12-13T10:00:00Z', bpm: 112, cv: 0 }] as never }),
      [CRESC]: rec(CRESC, { cleanBpm: 70, history: [{ at: '2026-12-14T10:00:00Z', bpm: 70, cv: 0 }] as never }),
    };
    const played = playedVariants(items, ID, 112);
    for (const lang of ['en', 'he'] as const) {
      const html = renderToStaticMarkup(createElement(VariantHistory, { played, lang }));
      expect(html.match(/data-pv-mark="/g)).toHaveLength(2);
      expect(html).toContain('data-pv-mark="full"');
      expect(html).toContain('data-pv-mark="ring"');
      expect(html).toContain(lang === 'he' ? 'מלא: ' : 'Filled: ');
      expect(html).toContain(lang === 'he' ? 'טבעת: ' : 'Ring: ');
      expect(html).toContain(lang === 'he' ? 'נקודה: סטקטו' : 'Dot: staccato');
      expect(html).toContain(lang === 'he' ? 'מזלג: קרשנדו' : 'Hairpin: crescendo');
      expect(html).not.toMatch(EMOJI);
    }
    expect(renderToStaticMarkup(createElement(VariantHistory, { played: [], lang: 'en' }))).toBe('');
  });

  it('only an instrument with variants offers them (the registry, not a course check)', () => {
    expect(PIANO.variants).toBe(true);
    expect(GUITAR.variants).toBe(false);
  });
});
