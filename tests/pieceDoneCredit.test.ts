// Owner 2026-12-22: the learned screen ("Piece learned") shows the SAME reason line as the credit card — the level the piece counts
// at and why (tempo, note accuracy), and the next-target line below the piece's own level — from the one source, creditCard.ts
// `reasonSegs` / `nextSegs`. No second copy of the reason words.
import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { nextSegs, reasonSegs, segsText, type CreditCard } from '../src/engine/piece/creditCard';
import { PieceDone } from '../src/ui/PieceDone';
import { PieceCredit, levelInline } from '../src/ui/PieceCredit';

const text = (html: string) => html.replace(/<[^>]+>/g, '').replace(/&#x27;|&#39;/g, "'");
const card = (o: Partial<CreditCard['ev']> = {}, next: CreditCard['next'] = [], own = 2): CreditCard => ({ ev: { tempo: 120, target: 120, acc: 98, level: 2, slower: false, ...o }, at: null, own, next });
const done = (c: CreditCard | null, lang: 'he' | 'en', tempo = 120) =>
  renderToStaticMarkup(createElement(PieceDone, { lang, title: 'Sonatina', tempo, target: 120, credit: c, next: [], kept: false, onOpen() {}, onKeep() {}, onContinue() {} }));

describe('the learned screen carries the credit card', () => {
  for (const lang of ['en', 'he'] as const)
    it(`${lang}: the reason line is reasonSegs, the level is named, one screen element`, () => {
      const c = card();
      const h = done(c, lang);
      expect(h).toContain('data-piece-credit="2"');
      // the very markup of the take card's reason line (PieceCredit) is inside the learned screen
      const why = renderToStaticMarkup(createElement(PieceCredit, { card: c, lang }));
      expect(h).toContain(why);
      expect(text(h)).toContain(segsText(reasonSegs(c.ev, lang), 'en'));
      expect(text(h)).toContain(lang === 'he' ? 'רמה 2' : 'Level 2');
    });

  it('below the piece level: the next-target line is there, from nextSegs', () => {
    const c = card({ tempo: 101, acc: 97, level: 1, slower: true }, [{ bpm: 103, acc: 100 }, { bpm: 108, acc: 95 }]);
    for (const lang of ['en', 'he'] as const) {
      const h = text(done(c, lang, 101));
      expect(h).toContain(segsText(nextSegs(c.next, levelInline(c.own, lang), lang), 'en'));
      expect(h).toContain(segsText(reasonSegs(c.ev, lang), 'en'));
    }
  });

  it('at the piece level: no next line; no card (learned on opening): no credit block, the played line stays', () => {
    expect(done(card(), 'en')).not.toContain('data-piece-credit-next');
    const bare = done(null, 'en');
    expect(bare).not.toContain('data-piece-credit');
    expect(text(bare)).toContain('Played at the ♩120 target');
  });

  it('no second reason builder: the reason words live in creditCard.ts only; the learned view imports the one component', () => {
    const files: string[] = [];
    const walk = (d: string) => {
      for (const e of readdirSync(d, { withFileTypes: true })) {
        const p = join(d, e.name);
        if (e.isDirectory()) walk(p);
        else if (/\.tsx?$/.test(e.name)) files.push(p);
      }
    };
    walk('src');
    const own = join('src', 'engine', 'piece', 'creditCard.ts');
    const copies = files.filter((f) => f !== own && /, the target tempo|, טמפו היעד|' תווים נכונים'|' notes'\]/.test(readFileSync(f, 'utf8')));
    expect(copies).toEqual([]);
    const done = readFileSync(join('src', 'ui', 'PieceDone.tsx'), 'utf8');
    expect(done).toContain("import { PieceCredit } from './PieceCredit'");
    expect(readFileSync(join('src', 'ui', 'PieceCredit.tsx'), 'utf8')).toContain('reasonSegs(card.ev, lang)');
    expect(readFileSync(join('src', 'ui', 'Pieces.tsx'), 'utf8')).toContain('credit={doneCredit}');
  });
});
