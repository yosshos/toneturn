// Two Hebrew lines that came out of order (owner 2026-12-20):
//  - a piece title with its catalogue number, "מינואט בסול מז׳ור, BWV Anh. 114", read "114 .BWV Anh" in the debrief header;
//  - the lesson debrief's pace line, "2.5s", read "5s.2".
// Cause: the shared isolate rule (isoLatin) took "." as a separator, so "BWV Anh" and "114" (and "2" and "5s") became
// separate isolates. One rule now: a decimal point between digits and an abbreviation's period before a number are inside
// the run, so the catalogue part and the number with its unit are each one <bdi dir="ltr">.
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LIBRARY } from '../src/content/classicalLibrary';
import { isoLatin, isoRuns } from '../src/engine/drills/isoLatin';
import { lessonFrame, paceGoalLine, summaryFrame } from '../src/engine/sessionFrame/summary';
import { HeText, plainText, TitleText } from '../src/ui/BidiText';
import { SessionFrame } from '../src/ui/session/SessionFrame';
import { LatinRuns } from '../src/ui/Stats';

const TITLES = ['מינואט בסול מז׳ור, BWV Anh. 114', 'סונטה, Op. 10 No. 2', 'סונטינה, K. 331', 'פוגה, Hob. XVI:50', 'אטיוד, Op. 740 No. 12'];
const bdis = (html: string) => [...html.matchAll(/<bdi dir="ltr">([^<]*)<\/bdi>/g)].map((m) => m[1].replace(/⁠/g, ''));
const CAT = (t: string) => t.slice(t.indexOf(', ') + 2);
const bi = (en: string, he: string) => ({ en, he });
const render = (f: ReturnType<typeof summaryFrame>, lang: 'he' | 'en') => renderToStaticMarkup(h(SessionFrame, { mode: f.mode, frame: f, lang, onBack: () => {}, onStart: () => {}, onDone: () => {} } as never));

describe('a catalogue number is one isolate, in every title renderer', () => {
  for (const t of TITLES) {
    it(`${t}: HeText, TitleText, LatinRuns and isoRuns/isoLatin keep it whole`, () => {
      for (const html of [renderToStaticMarkup(h(HeText, { text: t, lang: 'he', values: true })), renderToStaticMarkup(h(TitleText, { text: t })), renderToStaticMarkup(h(LatinRuns, { text: t }))]) {
        expect(bdis(html), html).toEqual([CAT(t)]);
        expect(plainText(html.replace(/<[^>]+>/g, '')).replace(/⁠/g, '')).toBe(t);
      }
      for (const iso of t.includes(':') ? [isoRuns] : [isoRuns, isoLatin]) expect(iso(t).replace(/⁠/g, '')).toBe(`${t.slice(0, t.indexOf(', ') + 2)}⁨${CAT(t)}⁩`);
    });
  }
  it('the session debrief header (SessionFrame) shows the title with its catalogue whole, he and en', () => {
    const f = summaryFrame({ module: 'lesson', title: bi('Minuet in G, BWV Anh. 114', 'מינואט בסול מז׳ור, BWV Anh. 114'), head: [bi('Practice done', 'האימון הושלם')] });
    const he = render(f, 'he');
    const h2 = he.match(/<h2[^>]*>([\s\S]*?)<\/h2>/)![1];
    expect(bdis(h2)).toEqual(['BWV Anh. 114']);
    expect(h2).not.toMatch(/Anh<\/bdi>\./);
    expect(render(f, 'en').match(/<h2[^>]*>([\s\S]*?)<\/h2>/)![1].replace(/<[^>]+>/g, '')).toBe('Minuet in G, BWV Anh. 114');
  });
  it('every library catalogue after a Hebrew name is one isolate (the whole library)', () => {
    const bad: string[] = [];
    for (const it of LIBRARY) {
      // a catalogue with its own list or a parenthesis is prose, not a designation
      // (a catalogue with an accented letter is shown in its own <bdi dir="ltr"> by the screens, never inside a title)
      if (/[(),]/.test(it.catalogue) || !/[A-Za-z]/.test(it.catalogue) || /[^\x00-\x7F]/.test(it.catalogue)) continue;
      const html = renderToStaticMarkup(h(HeText, { text: `${it.title.he}, ${it.catalogue}`, lang: 'he', values: true }));
      const tail = bdis(html).at(-1);
      if (tail !== it.catalogue) bad.push(`${it.id}: ${it.catalogue} -> ${tail}`);
    }
    expect(bad).toEqual([]);
  });
  it('the screens that name a piece send its title through TitleText: the picker, My pieces, the history rows', () => {
    expect(readFileSync('src/ui/RepPicker.tsx', 'utf8')).toContain('<TitleText text={title} />');
    expect(readFileSync('src/ui/Pieces.tsx', 'utf8')).toContain('<TitleText text={r.title} />');
    expect(readFileSync('src/ui/Stats.tsx', 'utf8')).toContain('<TitleText text={text} />');
  });
});

describe('the lesson debrief pace line: the number with its unit is one isolate', () => {
  const small = (he: boolean) => (he ? paceGoalLine('יעד המהירות שלך', 2500, 3, 5, true) : paceGoalLine('Your speed goal', 2500, 3, 5, false));
  const f = () =>
    lessonFrame({
      title: bi('High and low', 'גבוה ונמוך'),
      done: bi('Lesson complete', 'השיעור הושלם'),
      score: 87,
      stars: 2,
      firstTry: 4,
      total: 5,
      xp: 12,
      medianMs: 2100,
      labels: { score: bi('Score', 'ניקוד'), stars: bi('Stars', 'כוכבים'), accuracy: bi('Accuracy', 'דיוק'), xp: bi('XP', 'XP'), time: bi('Time', 'זמן') },
      small: bi(small(false), small(true)),
    });
  it('the line is the engine one', () => {
    expect(small(true)).toBe('יעד המהירות שלך 2.5s · 3/5 בקצב');
    expect(small(false)).toBe('Your speed goal 2.5s · 3/5 on pace');
  });
  it('Hebrew: "2.5s" is one isolate; nothing of the number is left outside', () => {
    const html = render(f(), 'he');
    expect(html).toContain('<bdi dir="ltr">2.5s</bdi>');
    expect(html).not.toMatch(/<bdi dir="ltr">\d<\/bdi>\./);
    expect(html).not.toMatch(/2\.(<bdi|⁨)/);
  });
  it('English reads as written', () => {
    expect(render(f(), 'en').replace(/<[^>]+>/g, '')).toContain('Your speed goal 2.5s · 3/5 on pace');
  });
  it('isoRuns keeps a decimal number with its unit whole; plain decimals stay plain', () => {
    expect(isoRuns('יעד 2.5s בקצב')).toBe('יעד ⁨2.5s⁩ בקצב');
    expect(isoRuns('יעד 0.5s ו־12.25ms')).toBe('יעד ⁨0.5s⁩ ו־⁨12.25ms⁩');
    expect(isoRuns('גרסה 1.5 של השיעור')).toBe('גרסה 1.5 של השיעור');
  });
});
