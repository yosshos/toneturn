// Owner 2026-12-22: in Hebrew every tempo ("♩120") is its own left-to-right isolate: a bare "♩N" in a right-to-left line shows
// "N♩". The credit card (PieceCredit: the take card and the learned screen print the one component) and the learned screen's own
// lines are checked on the markup: strip every <bdi dir="ltr"> run and no "♩<digit>" may be left.
import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { nextSegs, reasonSegs, segsText, type CreditCard } from '../src/engine/piece/creditCard';
import { PieceCredit, segsNode } from '../src/ui/PieceCredit';
import { PieceDone } from '../src/ui/PieceDone';

const bare = (html: string) => html.replace(/<bdi dir="ltr"[^>]*>.*?<\/bdi>/g, '').replace(/<[^>]+>/g, '');
const card = (o: Partial<CreditCard['ev']> = {}, next: CreditCard['next'] = [], own = 2): CreditCard => ({ ev: { tempo: 120, target: 120, acc: 97, level: 2, slower: false, ...o }, at: null, own, next });
const CARDS = [
  card(),
  card({ tempo: 126 }),
  card({ tempo: 101, level: 1, slower: true }, [{ bpm: 103, acc: 100 }, { bpm: 108, acc: 95 }]),
  card({ acc: null }),
];

describe('Hebrew: every tempo is its own isolate', () => {
  it('the credit card: no bare ♩N outside a <bdi dir="ltr"> (take card and learned screen share the component)', () => {
    for (const c of CARDS) {
      for (const lang of ['he', 'en'] as const) {
        const h = renderToStaticMarkup(createElement(PieceCredit, { card: c, lang }));
        expect(bare(h), lang).not.toMatch(/♩\s*\d/);
        expect(h).toMatch(/<bdi dir="ltr"[^>]*>♩\d+<\/bdi>/);
      }
    }
  });
  it('the learned screen: the played line and the credit card, every tempo in a <bdi>', () => {
    for (const [tempo, c] of [[120, card()], [126, card({ tempo: 126 })], [120, null]] as const) {
      const h = renderToStaticMarkup(createElement(PieceDone, { lang: 'he', title: 'Sonatina', tempo, target: 120, credit: c, next: [], kept: false, onOpen() {}, onKeep() {}, onContinue() {} }));
      expect(bare(h)).not.toMatch(/♩\s*\d/);
    }
  });
  it('the segments are the one path: a number segment is a bdi in segsNode and an LRI run in segsText', () => {
    const c = CARDS[2];
    const segs = [...reasonSegs(c.ev, 'he'), ...nextSegs(c.next, 'רמה 2', 'he')];
    expect(bare(renderToStaticMarkup(createElement('p', null, segsNode(segs))))).not.toMatch(/♩\s*\d|\d+%/);
    const txt = segsText(segs, 'he');
    for (const m of txt.matchAll(/♩\d+/g)) expect(txt[m.index! - 1]).toBe(String.fromCharCode(0x2066));
  });
});
