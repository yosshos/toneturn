// Every set of marks has a legend (owner rule): the Touch block's filled dot / ring say what they mean, in both languages,
// and only for the marks on screen. The dot is its own class (.tch-mark), never the tune ladder's 24 px `.tl-mark`.
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { TouchLines } from '../src/ui/TouchLines';
import type { TouchReport } from '../src/engine/drills/types';

const line = (id: string, ok: boolean) => ({ id, ok, text: { en: `${id} line`, he: `שורת ${id}` }, ...(ok ? {} : { why: { en: 'why', he: 'למה' } }) });
const t = (...ls: ReturnType<typeof line>[]) => ({ lines: ls, marks: [] }) as unknown as TouchReport;

describe('the Touch block legend', () => {
  it('a lone miss still gets a legend naming the ring', () => {
    const en = renderToStaticMarkup(<TouchLines t={t(line('stac', false))} lang="en" />);
    expect(en).toContain('data-touch-legend="miss"');
    expect(en).toContain('Off target');
    expect(en).not.toContain('On target');
    const he = renderToStaticMarkup(<TouchLines t={t(line('stac', false))} lang="he" />);
    expect(he).toContain('מחוץ ליעד');
  });
  it('both marks on screen: both in the legend', () => {
    const en = renderToStaticMarkup(<TouchLines t={t(line('dyn', true), line('stac', false))} lang="en" />);
    expect(en).toContain('data-touch-legend="both"');
    expect(en).toContain('On target');
    expect(en).toContain('Off target');
  });
  it('each line reads in the UI language (a line starting with a Latin name still aligns right in Hebrew); mark, text, Why? in order', () => {
    const he = renderToStaticMarkup(<TouchLines t={t(line('voicing', false))} lang="he" />);
    expect(he).toMatch(/<li class="tl-line miss" dir="rtl"[^>]*><i class="tch-mark"[^>]*><\/i><span class="tl-text">[^<]*<\/span><button class="link tl-why"/);
    expect(renderToStaticMarkup(<TouchLines t={t(line('voicing', false))} lang="en" />)).toContain('class="tl-line miss" dir="ltr"');
  });
  it('the mark keeps its own column: a long text wraps beside it, the Why? stays at the far end of the first line', () => {
    const css = require('node:fs').readFileSync('src/measure.css', 'utf8') as string;
    expect(css).toMatch(/\.tl-line \{ display: grid; grid-template-columns: auto minmax\(0, 1fr\) auto;/);
    expect(css).toMatch(/\.tl-why \{ grid-column: 3;/);
  });
  it('the dot does not use the tune ladder class', () => {
    expect(renderToStaticMarkup(<TouchLines t={t(line('dyn', true))} lang="en" />)).not.toContain('tl-mark');
  });
});
