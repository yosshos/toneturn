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
  it('the dot does not use the tune ladder class', () => {
    expect(renderToStaticMarkup(<TouchLines t={t(line('dyn', true))} lang="en" />)).not.toContain('tl-mark');
  });
});
