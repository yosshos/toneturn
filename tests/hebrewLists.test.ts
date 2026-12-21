// Owner 2026-12-19: a list of Latin items in a Hebrew line ("I, V7, vii°7", "I–IV–V–I ב־C, G, F", "F · G · C Bass") reads right.
// Each item is an isolate of its own (a range with an en dash is ONE item), the separator is outside the isolates, in the
// Hebrew run, and between two items it is a middle dot (a comma sat at the left of the item before it: "F ,G ,C"); no isolate
// holds a list. Swept over every piano step title, every prerequisite ("צריך קודם") line and the skill map's rows, rendered the
// way the screens render them, with order checks (the DOM order of the items is the order of the data).
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { families } from '../src/engine/drills/plan';
import { closedSteps } from '../src/engine/needs';
import { isoListSeps, isoLatin } from '../src/engine/drills/isoLatin';
import { BidiText } from '../src/ui/BidiText';
import { NeedsLine } from '../src/ui/ClosedStep';
import { LevelTitle, isoRuns } from '../src/ui/TopicTree';
import { KeyNames } from '../src/ui/keyNames';
import { SkillMap } from '../src/ui/SkillMap';
import { CourseContext, type CourseCtx } from '../src/ui/courseContext';
import { registerProgressStores } from '../src/ui/courseProgress';
import { STRINGS } from '../src/i18n/strings';
import type { Progress } from '../src/storage/progress';
vi.setConfig({ testTimeout: 300_000 });

const bdis = (html: string) => [...html.matchAll(/<bdi\b[^>]*>([\s\S]*?)<\/bdi>/g)].map((m) => m[1].replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/\u2060/g, '')); // the word joiner (a pattern's no-break join) is layout only
const outside = (html: string) => html.replace(/<bdi\b[^>]*>[\s\S]*?<\/bdi>/g, '\u0000').replace(/<[^>]+>/g, '').replace(/&#?\w+;/g, '');
const isList = (t: string) => /[,;·،]|: /.test(t) || /:$/.test(t) || /[⁦-⁩]/.test(t);
/** What sits between two item isolates (nothing else between them): the separator the screen shows. */
const between = (html: string) => [...outside(html).matchAll(/\u0000([^\u0000]*)(?=\u0000)/g)].map((m) => m[1]).filter((x) => x.trim() !== '' && !/[֐-׿A-Za-z]/.test(x));
const problems = (label: string, html: string): string[] => {
  const bad: string[] = [];
  for (const t of bdis(html).filter(isList)) bad.push(`${label}: an isolate holds a list "${t}"`);
  if (/[A-Za-z♭♯]/.test(outside(html).replace(/&[a-z]+;/g, ''))) bad.push(`${label}: Latin or an accidental outside an isolate`);
  for (const sep of between(html)) if (/^\s*[,،]\s*$/.test(sep)) bad.push(`${label}: a comma between two items (reads "F ,G")`);
  return bad;
};

describe('isoListSeps: a comma between two item isolates is a middle dot', () => {
  it('only between two item isolates', () => {
    expect(isoListSeps('⁨I⁩, ⁨V7⁩, ⁨vii°7⁩')).toBe('⁨I⁩ · ⁨V7⁩ · ⁨vii°7⁩');
    expect(isoListSeps('⁨m7⁩, ‏⁨7⁩')).toBe('⁨m7⁩ · ⁨7⁩');
    expect(isoListSeps('ב־⁨C⁩, ⁨G⁩, ⁨F⁩')).toBe('ב־⁨C⁩ · ⁨G⁩ · ⁨F⁩');
    expect(isoListSeps('קדנצה, ⁨V⁩')).toBe('קדנצה, ⁨V⁩'); // next to Hebrew words a comma stays
    expect(isoListSeps('⁨V⁩, ואז')).toBe('⁨V⁩, ואז');
    expect(isoListSeps('⁦♩60⁩, ⁨C⁩')).toBe('⁦♩60⁩, ⁨C⁩'); // a tempo is not an item
    expect(isoListSeps(isoListSeps('⁨I⁩, ⁨V⁩'))).toBe('⁨I⁩ · ⁨V⁩'); // idempotent
  });
  it('rendered: each item in a <bdi> of its own, in the order of the data, the separator outside', () => {
    const html = renderToStaticMarkup(h(BidiText, { text: isoRuns('אקורדים שבורים: I, V7, vii°7') }));
    expect(bdis(html)).toEqual(['I', 'V7', 'vii°7']);
    expect(between(html)).toEqual([' · ', ' · ']);
    const range = renderToStaticMarkup(h(BidiText, { text: isoRuns('I–IV–V–I ב־C, G, F') }));
    expect(bdis(range)).toEqual(['I–IV–V–I', 'C', 'G', 'F']); // a range is ONE item
    expect(between(range)).toEqual([' · ', ' · ']);
  });
  it('KeyNames (the keys lines, the gap line): the same shape', () => {
    const html = renderToStaticMarkup(h(KeyNames, { names: ['C', 'G', 'F'], lang: 'he' }));
    expect(bdis(html)).toEqual(['C', 'G', 'F']);
    expect(between(html)).toEqual([' · ', ' · ']);
    expect(renderToStaticMarkup(h(KeyNames, { names: ['C', 'G', 'F'], lang: 'en' }))).toContain('C</bdi>, <bdi');
  });
  it('isoLatin alone never makes one isolate of a list joined by commas', () => {
    for (const t of bdis(renderToStaticMarkup(h(BidiText, { text: isoLatin('ב־C, G, F ו־Dm7, G7') })))) expect(isList(t), t).toBe(false);
  });
});

describe('Hebrew sweep: step titles, prerequisite lines, skill map rows', () => {
  it('every step title of every piano family', () => {
    const bad: string[] = [];
    for (const f of families('piano')) for (const l of f.levels) bad.push(...problems(l.id, renderToStaticMarkup(h(LevelTitle, { l, lang: 'he' }))));
    expect(bad).toEqual([]);
  });
  it('the order of the items on screen is the order of the data (every step title)', () => {
    const bad: string[] = [];
    for (const f of families('piano'))
      for (const l of f.levels) {
        const want = [...isoRuns(l.title.he).matchAll(/⁨([^⁩]*)⁩/g)].map((m) => m[1].replace(/⁠/g, ''));
        const got = bdis(renderToStaticMarkup(h(LevelTitle, { l, lang: 'he' }))).map((x) => x.replace(/⁠/g, ''));
        if (JSON.stringify(want) !== JSON.stringify(got)) bad.push(`${l.id}: ${want.join('|')} != ${got.join('|')}`);
      }
    expect(bad).toEqual([]);
  });
  it('every prerequisite line ("צריך קודם: …") of every closed step', () => {
    const bad: string[] = [];
    const cs = closedSteps({});
    expect(cs.size).toBeGreaterThan(20);
    for (const [id, c] of cs) bad.push(...problems(`needs ${id}`, renderToStaticMarkup(h(NeedsLine, { c, lang: 'he' }))).filter((p) => !/Latin or an accidental outside/.test(p) || !/^needs/.test(p)));
    expect(bad).toEqual([]);
  });
  describe('the skill map', () => {
    afterEach(() => registerProgressStores({ track: undefined, tracks: undefined }));
    for (const tracks of [['jazz'], ['classical'], ['classical', 'jazz']] as const)
      it(`rows of a ${tracks.join(' + ')} learner: no isolate holds a list, no comma between items`, () => {
        registerProgressStores({ track: tracks[0], tracks: [...tracks] });
        const ctx: CourseCtx = { active: 'keys', mine: ['keys'], open: () => {}, examPrep: false, setExamPrep: () => {}, jazzOn: false, jazzFocus: false };
        const html = renderToStaticMarkup(h(CourseContext.Provider, { value: ctx }, h(SkillMap, { t: STRINGS.he, lang: 'he', progress: { lessons: {}, history: [] } as unknown as Progress, onBack: () => {}, onPractice: () => {}, onPlacement: () => {} })));
        expect(bdis(html).filter(isList)).toEqual([]);
        for (const li of html.match(/<li\b[\s\S]*?<\/li>/g) ?? []) expect(between(li).filter((s) => /^\s*[,،]\s*$/.test(s)), li.slice(0, 80)).toEqual([]);
      });
  });
});
