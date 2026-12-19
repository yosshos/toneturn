// SPEC-SING-YOUR-LINE screens (mockup docs/mock-sing-your-line.html): the MIDI gate (O5), the entry chips, the copy
// rules (רמה, no Latin list in one isolate, no discouraging zero), and that the route never moves the Path.
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { SingLine, SLLevelsSheet } from '../src/ui/SingLine';
import { SingLineChip, startLevel } from '../src/ui/SingLineTile';
import { SL_TX, slRetryLine, slVerdictText } from '../src/ui/singLineText';
import { midiKeyboardOn } from '../src/engine/midiKeyboard';
import type { RetryCause } from '../src/engine/singLine';
import type { Settings } from '../src/storage/progress';
import type { TierInfo } from '../src/engine/gameTiers';

const settings = { version: 2, uiLang: 'en', inputLang: 'en', outputLang: 'en', mode: 'buttons' } as unknown as Settings;
const noop = () => {};
const render = (lang: 'he' | 'en') => renderToStaticMarkup(createElement(SingLine, { lang, settings: { ...settings, uiLang: lang }, saved: null, onSave: noop, onExit: noop, onResult: noop }));

describe('the MIDI gate (O5): no keyboard, no game', () => {
  it('the keyboard rule: a connected, touched input that is not a kit', () => {
    expect(midiKeyboardOn({ devices: [], touched: true })).toBe(false);
    expect(midiKeyboardOn({ devices: ['ES920'], touched: false })).toBe(false);
    expect(midiKeyboardOn({ devices: ['TD-17'], touched: true, kit: true })).toBe(false);
    expect(midiKeyboardOn({ devices: ['ES920'], touched: true })).toBe(true);
  });
  for (const lang of ['en', 'he'] as const)
    it(`without MIDI the screen is the closed brief only: the why line, the MIDI check, Connect and Back; no Start, no mic offer (${lang})`, () => {
      const html = render(lang);
      expect(html).toContain('data-sl-gate="midi"');
      expect(html).toContain('data-sl-connect');
      expect(html).toContain('data-sl-back');
      expect(html).not.toContain('data-sl-start');
      expect(html).toContain('data-input-check="midi"');
      expect(html).not.toMatch(/switch to the microphone|עברו למיקרופון/);
    });
  it('the card and the tile say "Needs a MIDI keyboard" in place of the level, never a zero', () => {
    for (const lang of ['en', 'he'] as const) {
      const html = renderToStaticMarkup(createElement(SingLineChip, { lang, midiOn: false }));
      expect(html).toContain('data-sl-chip="needs-midi"');
      expect(html).toMatch(lang === 'en' ? /Needs a MIDI keyboard/ : /צריך מקלדת/);
      expect(html.replace(/<[^>]*>/g, ' ')).not.toMatch(/(^|[^0-9])0([^0-9]|$)/);
    }
  });
  it('with a keyboard: day 1 reads "Start: 3 notes"; a player with clears reads the open level and stage', () => {
    expect(renderToStaticMarkup(createElement(SingLineChip, { lang: 'en', midiOn: true }))).toContain('Start: 3 notes');
    const ladder = { cleared: ['0a', '0b', '0c', '1a', '1b', '1c', '2a', '2b', '2c', '3a'], recent: {}, best: { '2c': 8 } };
    const html = renderToStaticMarkup(createElement(SingLineChip, { lang: 'en', midiOn: true, ladder }));
    expect(html).toContain('Level 3 · In time');
    expect(renderToStaticMarkup(createElement(SingLineChip, { lang: 'he', midiOn: true, ladder }))).toContain('רמה 3 · בזמן');
  });
  it('the opening level follows the open tier (pp = 0 … ff = 8)', () => {
    expect(startLevel(undefined)).toBe(0);
    expect(startLevel({ open: 'pp' } as TierInfo)).toBe(0);
    expect(startLevel({ open: 'mp' } as TierInfo)).toBe(3);
    expect(startLevel({ open: 'ff' } as TierInfo)).toBe(8);
  });
});

describe('the levels sheet: four marks a level, each with its legend; Together never gates the next level', () => {
  const ladder = { cleared: ['0a', '0b', '0c', '1a', '1b', '1c', '2a', '2b', '2c', '3a'], recent: {}, best: { '2c': 8, '3a': 9 } };
  const html = renderToStaticMarkup(createElement(SLLevelsSheet, { lang: 'en', ladder, start: 0, level: 3, stage: 'b', onPick: noop, onClose: noop }));
  it('nine levels × four stages, a legend for cleared / now / open / not yet', () => {
    expect(html.match(/data-sl-level="/g)?.length).toBe(9);
    expect(html.match(/data-sl-rung="/g)?.length).toBe(36);
    for (const w of ['cleared', 'now', 'open', 'not yet']) expect(html).toContain(`</span>${w}</span>`);
  });
  it('level 2 is cleared with its Together open; level 4 Free play is open (one above); level 5 is not yet', () => {
    expect(html).toMatch(/data-sl-rung="2d"[^>]*><i class="o"/);
    expect(html).toMatch(/data-sl-rung="3b"[^>]*><i class="n"/);
    expect(html).toMatch(/data-sl-rung="4a"[^>]*><i class="o"/);
    expect(html).toMatch(/disabled=""[^>]*data-sl-rung="5a"|data-sl-rung="5a"[^>]*><i class="x"/);
  });
});

describe('copy (SPEC §12): every retry and verdict line in both languages', () => {
  const causes: RetryCause[] = ['voice', 'keys', 'held', 'unclear', 'd1.short', 'd1.long', 'd2', 'd3', 'd4.up', 'd4.down', 'd4.more', 'd5', 'd6.third', 'd6.fourth', 'd6.approach', 'd6.enclosure', 'd7', 'd8', 'd9'];
  it('one line per cause, short, Hebrew says רמה and never דרגה, no discouraging zero', () => {
    for (const lang of ['en', 'he'] as const)
      for (const cause of causes) {
        const l = slRetryLine({ cause, n: 2, m: 4, k: 3, chord: { root: 7, q: '7', beats: 4 } }, lang, settings, 0);
        expect(l.length, `${cause} ${lang}`).toBeGreaterThan(8);
        expect(l.length, `${cause} ${lang}`).toBeLessThanOrEqual(80);
        expect(/דרגה/.test(l)).toBe(false);
        expect(/(^|\s)0 /.test(l)).toBe(false);
      }
    expect(slRetryLine({ cause: 'd9', n: 12 }, 'he', settings, 0)).toContain('הזאת');
    expect(slRetryLine({ cause: 'd7', chord: { root: 7, q: '7', beats: 4 } }, 'en', settings, 0)).toContain('G7');
  });
  it('the verdict names what differed (note k, sung a, played b)', () => {
    expect(slVerdictText({ key: 'note', k: 4, a: 60, b: 61 }, 'en', settings, 0)).toMatch(/^Note 4: you sang (C|Do), played (D♭|C♯|Re♭|Do♯)\.$/);
    expect(slVerdictText({ key: 'clean' }, 'he', settings, 0)).toContain('ניגנתם את הקו שלכם');
  });
  it('Hebrew level and stage words: רמה, the four stage names', () => {
    expect(SL_TX.level.he).toBe('רמה');
    expect([SL_TX.stage.a.he, SL_TX.stage.b.he, SL_TX.stage.c.he, SL_TX.stage.d.he]).toEqual(['נגינה חופשית', 'בזמן', 'בטמפו', 'ביחד']);
    const all = JSON.stringify(SL_TX);
    expect(/דרגה/.test(all)).toBe(false);
  });
});

describe('the route never moves the Path, a level or a rating (§7)', () => {
  const app = readFileSync('src/ui/App.tsx', 'utf8').replace(/\r\n/g, '\n');
  const block = app.slice(app.indexOf("{route === 'singline' &&"), app.indexOf("{route === 'gameboard' &&"));
  it('the singline route records the game (XP, board, ladder) and never notes a path step', () => {
    expect(block).toContain("store.recordGame2(g,");
    expect(block.replace(/\/\/[^\n]*/g, '')).not.toContain('noteGameStep');
    expect(block).not.toMatch(/recordStep|pathFacts|recordCompletion/);
  });
  it('the Improvise tile opens the same route, keys course only (from the course games registry)', () => {
    expect(app).toMatch(/gameTile=\{COURSE_GAMES\[wCourse\]\.includes\('singline'\) \? <SingLineTile[^\n]*go\('singline'\)/);
  });
});

describe('musical time runs left to right in both languages (the staff, the trace, the strip, the beats)', () => {
  const src = readFileSync('src/ui/SingLine.tsx', 'utf8').replace(/\r\n/g, '\n');
  it('every time-axis element is an LTR box: chord strip, beat row, Why? rows, bleed-test notes', () => {
    expect(src).toMatch(/className="syln-chords" dir="ltr"/);
    expect(src).toMatch(/<span className="row" dir="ltr"/);
    expect(src.match(/className="syln-mrow" dir="ltr"/g)?.length).toBe(3);
    expect(src).toMatch(/className="syln-tri" dir="ltr"/);
    expect(src).not.toMatch(/className="syln-mrow"(?! dir="ltr")/);
  });
  it('the live run puts the bar now and the beat now on one window clock (the strip lights the bar under the trace)', () => {
    expect(src).toMatch(/now: ph === 'turn' \? Math\.floor\(b - turnAt\) : ph === 'count' \|\| ph === 'verdict' \? -1 : Math\.floor\(b - winStart\)/);
    expect(src).toMatch(/bar: ph === 'sing' \|\| ph === 'play' \|\| ph === 'together' \? Math\.floor\(\(\(b - winStart\) % N\) \/ 4\) : -1/);
  });
  it('the beat row is plain marks with its legend (no bar glyph), and the active pill paints its symbol for the purple surface', () => {
    expect(src).toContain('{T.beatNow[lang]}');
    expect(SL_TX.beatNow.he).toBe('הפעמה עכשיו');
    expect(src.match(/pp-on-purple/g)?.length).toBeGreaterThanOrEqual(3);
  });
});
