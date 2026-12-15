// Owner 2026-12-15 (screenshot review, Hebrew 390 px): a tempo in a Hebrew line is ONE left-to-right isolate that starts with
// the note ("♩112"): a bare "♩112" in an RTL line puts the neutral note on the Hebrew side and shows "112♩". tempoMark is the
// formatter, isoTempos the catch-all behind <BidiText> for a tempo that came without its isolate, and the click-drift lines
// of the shared grader use the formatter at the source.
import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { LRI, PDI, isoTempos, tempoMark } from '../src/engine/drills/isoLatin';
import { BidiText } from '../src/ui/BidiText';
import { gradeAxes } from '../src/engine/drills/axisGrade';
import type { Drill } from '../src/engine/drills/types';

describe('Hebrew tempos', () => {
  it('tempoMark: Hebrew is one LTR isolate that starts with the note; English is plain', () => {
    expect(tempoMark(112, 'he')).toBe(`${LRI}♩112${PDI}`);
    expect(tempoMark(112, 'he', ' = ')).toBe(`${LRI}♩ = 112${PDI}`);
    expect(tempoMark(112, 'en')).toBe('♩112');
  });

  it('isoTempos isolates a bare tempo, leaves isolated ones and non-Hebrew text alone, and is idempotent', () => {
    expect(isoTempos('מתחילים ב־♩66.')).toBe(`מתחילים ב־${LRI}♩66${PDI}.`);
    expect(isoTempos('נלמדה · ♩ = 112 · 12 בדצמבר')).toBe(`נלמדה · ${LRI}♩ = 112${PDI} · 12 בדצמבר`);
    expect(isoTempos('מ־♩92 ל־♩96')).toBe(`מ־${LRI}♩92${PDI} ל־${LRI}♩96${PDI}`);
    const done = `ב־${LRI}♩66${PDI}`;
    expect(isoTempos(done)).toBe(done);
    expect(isoTempos(isoTempos('ב־♩66'))).toBe(done);
    expect(isoTempos('Play it at ♩66')).toBe('Play it at ♩66');
    expect(isoTempos('1 ♩ 2 ♩ וכן הלאה')).toBe('1 ♩ 2 ♩ וכן הלאה'); // a note symbol without a number is a symbol, not a tempo
  });

  it('<BidiText> renders a bare tempo in a Hebrew line as a note-first LTR run', () => {
    const html = renderToStaticMarkup(createElement(BidiText, { text: 'מתחילים ב־♩66' }));
    expect(html).toMatch(new RegExp(`${LRI}♩66${PDI}`));
  });

  it('the shared click grader (axisGrade) writes its Hebrew tempos as isolates at the source', () => {
    const drill = { goal: { expr: [{ axis: 'click', value: '24' }] } } as unknown as Drill;
    for (const drift of [{ from: 92, to: 100 }, { from: 92, to: 84 }, { from: 92, to: 92 }]) {
      const [v] = gradeAxes(drill, [], undefined, { drift });
      const he = v.line.he;
      expect(he, JSON.stringify(drift)).toContain(`${LRI}♩92${PDI}`);
      expect(he.replace(/\u2066[^\u2069]*\u2069/g, ''), JSON.stringify(drift)).not.toContain('♩');
    }
  });
});
