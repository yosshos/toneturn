// One note-name renderer (voice level test, owner 2026-12-18): a Hebrew note name ("סי3") is drawn name, accidental, octave
// in that order, the octave in its own isolate. Without it the bidi algorithm puts the digit first ("3סי") even inside dir="ltr".
import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fillNotes, ltrLabel, NoteName } from '../src/ui/SingLane';

describe('NoteName', () => {
  it('a Hebrew name keeps its octave in its own element, after the name', () => {
    const html = renderToStaticMarkup(createElement(NoteName, { label: 'סי3' }));
    expect(html).toBe('<bdi dir="ltr"><bdi>סי</bdi><sub>3</sub></bdi>');
    const flat = renderToStaticMarkup(createElement(NoteName, { label: 'סי♭4' }));
    expect(flat).toBe('<bdi dir="ltr"><bdi>סי</bdi><span class="acc">♭</span><sub>4</sub></bdi>');
  });
  it('a sentence with names draws each through it; plain text gets left-to-right marks', () => {
    const html = renderToStaticMarkup(createElement('p', null, fillNotes('נשמר: {low} – {high}', { low: 'סי3', high: 'מי5' })));
    expect(html).toContain('<bdi dir="ltr"><bdi>סי</bdi><sub>3</sub></bdi>');
    expect(html).toContain('<bdi dir="ltr"><bdi>מי</bdi><sub>5</sub></bdi>');
    expect(ltrLabel('סי3')).toBe('\u200eסי\u200e3');
  });
  it('no screen puts a Vocal note label into the page as bare text', () => {
    const dir = join(__dirname, '..', 'src', 'ui');
    const bare: string[] = [];
    for (const f of readdirSync(dir).filter((n) => n.endsWith('.tsx') && n !== 'Vocal.tsx')) {
      const src = readFileSync(join(dir, f), 'utf8');
      // a JSX expression {noteLabel(…, settings…)} that is not inside NoteName / ltrLabel / a template / a prop
      src.split(/\r?\n/).forEach((line, i) => {
        if (/(?<!\$)\{noteLabel\([^)]*settings[^)]*\)\}/.test(line) && !/NoteName|ltrLabel/.test(line)) bare.push(`${f}:${i + 1}`);
      });
    }
    expect(bare).toEqual([]);
  });
});
