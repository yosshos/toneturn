// Owner 2026-12-18: the chord chart's Extensions and Show notes switches are remembered on this device (never synced),
// and every set of per-chord marks on a chart has its legend.
import { describe, expect, it } from 'vitest';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { DEVICE_SETTINGS, withoutDeviceSettings, type Settings } from '../src/storage/progress';
import { ChartPrefsProvider, ExtSwitch, NotesSwitch } from '../src/ui/ChartPrefs';
import { ChartLegend, ChordChart } from '../src/ui/ChordChart';
import type { ChartCell } from '../src/engine/drills/chartCells';

describe('switch persistence', () => {
  it('both switches are device settings: kept on the device, never pushed to the cloud', () => {
    expect(DEVICE_SETTINGS).toContain('chartExtensions');
    expect(DEVICE_SETTINGS).toContain('showNotesBy');
    const s = withoutDeviceSettings({ chartExtensions: true, showNotesBy: { 'k-comp-7': false }, uiLang: 'en' } as Partial<Settings>);
    expect(s).not.toHaveProperty('chartExtensions');
    expect(s).not.toHaveProperty('showNotesBy');
  });
  it('the provider reads the stored state into the switches', () => {
    const on = renderToStaticMarkup(h(ChartPrefsProvider, { settings: { chartExtensions: true } as Settings, children: h(ExtSwitch, { lang: 'en' }) }));
    expect(on).toContain('data-chart-ext="on"');
    expect(on).toContain('aria-checked="true"');
    const off = renderToStaticMarkup(h(ChartPrefsProvider, { settings: {} as Settings, children: h(ExtSwitch, { lang: 'he' }) }));
    expect(off).toContain('data-chart-ext="off"');
    expect(off).toContain('הרחבות');
    const notes = renderToStaticMarkup(h(NotesSwitch, { on: false, onChange: () => {}, lang: 'en' }));
    expect(notes).toContain('Notes hidden: play from the chords');
  });
});

describe('per-chord marks and their legend', () => {
  const cells: ChartCell[] = [
    { chord: 'Dm9', marks: ['ok'] },
    { chord: 'G13', marks: ['col'] },
    { chord: 'Cmaj9 A7', marks: ['avoid', 'clash'] },
  ];
  it('one tab per chord, above its own chord (inside the chord, before its name)', () => {
    const html = renderToStaticMarkup(h(ChordChart, { cells, meter: 4, lang: 'en' }));
    expect(html.match(/class="cc-mk /g)?.length).toBe(4);
    expect(html).toMatch(/<span class="cc-one"><span class="cc-mk t-avoid"[^>]*>!<\/span>C/);
  });
  it('the legend names exactly the marks on screen, in both languages', () => {
    const en = renderToStaticMarkup(h(ChartLegend, { cells, lang: 'en', noNow: true }));
    for (const m of ['ok', 'col', 'avoid', 'clash']) expect(en).toContain(`data-legend-mark="${m}"`);
    for (const m of ['out', 'miss', 'no']) expect(en).not.toContain(`data-legend-mark="${m}"`);
    expect(en).toContain('Marks per chord');
    const he = renderToStaticMarkup(h(ChartLegend, { cells: [{ chord: 'G7', marks: ['ok'] }, { chord: 'C', marks: ['no'] }], lang: 'he', exact: true }));
    expect(he).toContain('אקורד מדויק');
    expect(he).toContain('אקורד לא כמו שכתוב');
  });
  it('the tensions in the legend: each its own LTR isolate, joined by ", " outside them, in he and en', () => {
    for (const lang of ['he', 'en'] as const) {
      const html = renderToStaticMarkup(h(ChartLegend, { cells, lang, noNow: true }));
      const col = html.slice(html.indexOf('data-legend-mark="col"'));
      expect(col).toContain('(<bdi dir="ltr">♭9</bdi>, <bdi dir="ltr">♯9</bdi>, <bdi dir="ltr">♯11</bdi>, <bdi dir="ltr">♭13</bdi>)');
      // no isolate holds a list
      for (const b of col.match(/<bdi[^>]*>[^<]*<\/bdi>/g) ?? []) expect(b).not.toContain(',');
    }
  });
});
