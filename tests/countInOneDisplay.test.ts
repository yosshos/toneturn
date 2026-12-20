// Owner 2026-12-20 (ear exercises in the daily workout): the count-in looked and sounded different from everywhere else (its
// own big number, its own click list). ONE engine and ONE display: the clicks are timeline.ts countInClicks / beatClicks /
// clickRun (length = countInBeats), the display is CountInTag + the pulse's beat circle (PulseNotes.tsx: PulseNotes and
// CountInBeat). Guard: no module renders its own count-in number or builds its own count-in click list.
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const walk = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const SRC = walk('src').filter((f) => /\.(tsx?|css)$/.test(f));
const read = (f: string) => fs.readFileSync(f, 'utf8');

describe('count-in: one display, one engine', () => {
  it('no stylesheet or component keeps its own big count-in number (tap-countdown / lane-countdown)', () => {
    const bad = SRC.filter((f) => /tap-countdown|lane-countdown/.test(read(f)));
    expect(bad).toEqual([]);
  });
  it('the take screens count in with CountInBeat / PulseNotes (the shared tag + beat circle)', () => {
    for (const f of ['src/ui/Lesson.tsx', 'src/ui/GrooveTrainer.tsx']) expect(read(f), f).toMatch(/CountInBeat/);
    expect(read('src/ui/PulseNotes.tsx')).toMatch(/export function CountInBeat/);
    expect(read('src/ui/PulseNotes.tsx')).toMatch(/<CountInTag/);
  });
  it('no module builds a count-in click list by hand: Array.from(...count: true) lives only in timeline.ts countInClicks', () => {
    const bad = SRC.filter((f) => /\.tsx?$/.test(f) && !f.endsWith('drills\\timeline.ts') && !f.endsWith('drills/timeline.ts'))
      .filter((f) => /Array\.from\(\{ length: [^}]*\}[^)]*\(_, k\)[^)]*\bcount: true/.test(read(f)))
      .map((f) => f.replace(/\\/g, '/'));
    // the known producers of a click list from their own grids (rhythm lap / riff echo) are listed in tests/takeClockOne.test.ts
    expect(bad.filter((f) => f === 'src/game/controller.ts' || f.startsWith('src/ui/'))).toEqual([]);
  });
  it('the lesson controller\'s sung take uses countInClicks / beatClicks', () => {
    const s = read('src/game/controller.ts');
    expect(s).toMatch(/countInClicks\(pulse\.countIn/);
    expect(s).toMatch(/beatClicks\(beats, pulse\.countIn/);
  });
  it('the sung count-in is the engine\'s length (countInBeats), the same at every tempo', async () => {
    const { sungCountIn } = await import('../src/engine/singPulse');
    const { countInBeats } = await import('../src/engine/drills/timeline');
    expect(sungCountIn()).toBe(countInBeats(4));
  });
  it('CountInBeat says the count-in in words and shows the beat number', async () => {
    const { renderToStaticMarkup } = await import('react-dom/server');
    const React = await import('react');
    const { CountInBeat } = await import('../src/ui/PulseNotes');
    const en = renderToStaticMarkup(React.createElement(CountInBeat, { left: 3, total: 4, lang: 'en' }));
    expect(en).toMatch(/Count-in 1 bar/);
    expect(en).toMatch(/>3</);
    const he = renderToStaticMarkup(React.createElement(CountInBeat, { left: 2, total: 8, lang: 'he' }));
    expect(he).toMatch(/ספירה/);
    expect(renderToStaticMarkup(React.createElement(CountInBeat, { left: 0, total: 4, lang: 'en' }))).toBe('');
  });
});
