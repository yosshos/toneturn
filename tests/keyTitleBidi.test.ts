// By key: a key's name is ONE pattern everywhere — the Latin key in its own <bdi dir="ltr"> isolate, the mode word outside
// it. The key page's title was plain text ("C מז׳ור") while the round's title and lines isolated the key, so the two read
// in different orders as soon as the box around the title was not right-to-left. keyTitleIso is the one source.
import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { keyTitle, keyTitleIso } from '../src/engine/sessionFrame/drills';
import { BidiText } from '../src/ui/BidiText';
import { KeyRoundBlock } from '../src/ui/ByKey';

const title = (root: number, minor: boolean, lang: 'he' | 'en') => renderToStaticMarkup(createElement(BidiText, { text: keyTitleIso(root, minor, lang) }));
const roundTitle = (root: number, minor: boolean) => {
  const chips = { chips: [{ sub: 'scales', state: 'waiting' as const }], total: 1, done: 0, today: 1, session: 1 };
  const h = renderToStaticMarkup(createElement(KeyRoundBlock, { chips: chips as never, keyRef: { pc: root, minor } as never, lang: 'he', minutes: 30 }));
  return h.match(/<h3>(.*?)<\/h3>/)![1];
};

describe('the key title: the same isolate pattern as the lines', () => {
  it('Hebrew: every key, major and minor, is "<bdi dir=ltr>KEY</bdi> mode" — the mode word outside the isolate', () => {
    for (let root = 0; root < 12; root++)
      for (const minor of [false, true]) {
        const mode = minor ? 'מינור' : 'מז׳ור';
        const h = title(root, minor, 'he');
        expect(h, `${root} ${minor}`).toMatch(new RegExp(`^<bdi dir="ltr">[A-G][♭♯]?</bdi> ${mode}$`));
        // the key's own name is the whole isolate: nothing else inside it
        expect(h.match(/<bdi dir="ltr">([^<]*)<\/bdi>/)![1]).toBe(keyTitle(root, minor).he.split(' ')[0]);
      }
  });
  it("the round's title uses the same markup: the key in an isolate, the mode word outside it", () => {
    // (the pattern, not the letters: keySets spells the black keys with sharps, the drills' keyName with flats)
    for (let root = 0; root < 12; root++) {
      expect(roundTitle(root, false), `${root}`).toMatch(/ב־<bdi dir="ltr">[A-G][♭♯]?<\/bdi> מז׳ור$/);
      expect(title(root, false, 'he'), `${root}`).toMatch(/^<bdi dir="ltr">[A-G][♭♯]?<\/bdi> מז׳ור$/);
    }
  });
  it('English stays plain ("C major")', () => {
    expect(keyTitleIso(0, false, 'en')).toBe('C major');
    expect(title(3, true, 'en')).toBe(keyTitle(3, true).en);
  });
});
