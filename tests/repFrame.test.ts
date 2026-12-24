// Repertoire's one frame (owner-approved mockup 2026-12-24, layout A), both tabs: the list opens at the level worked TOWARD; what the
// learner chose stands until they rise; the strip says what is left in one line; the exercises too short to count are folded, not
// gone; a tune's facts come from its record, and what has no level is never given one.
import { readFileSync } from 'node:fs';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { libraryFor as classicalFor } from '../src/content/classicalLibrary';
import { etudeLongEnough, pianoEtudes } from '../src/engine/etudes';
import { chosenAt, nearestLevel, openLevel } from '../src/engine/library/openLevel';
import type { Shelf } from '../src/engine/repLadder';
import { libraryFor } from '../src/engine/repLibrary';
import { STANDARDS } from '../src/engine/standardsLib';
import { FORMS, formOf, formWords, homeKeyOf, isFormTune, levelOfTune, styleOf } from '../src/engine/tuneFacts';
import { COURSE_IDS } from '../src/engine/courses';
import { COURSE_NAV } from '../src/ui/courseRows';
import { RepertoireScreen } from '../src/ui/Repertoire';
import { leftWords, levelShown, RepCols, RepFrame, shortTitle, towardLevel, type RepFrameProps } from '../src/ui/RepFrame';
import type { RepSubRow } from '../src/ui/RepShelf';

vi.stubGlobal('location', { hash: '#/repertoire' });
const text = (html: string) => html.replace(/<[^>]+>/g, '').replace(/[‎‏⁠⁦-⁩]/g, '');
const shelf = (o: Partial<Shelf>): Shelf => ({ target: 2, done: [], need: 3, have: 1, missing: ['exercise'], parts: [], present: [], picks: [], fills: new Map(), near: [], ...o });
const sub = (o: Partial<RepSubRow>): RepSubRow => ({ sub: 'pieces', level: 1, shelf: shelf({}), slots: ['done', 'missing', 'missing'], counted: [], holds: true, ...o });
const LEVELS = [0, 1, 2, 3, 4, 5, 6, 7, 8];

describe('the level the list opens at (owner 2026-12-24: the one worked toward)', () => {
  it('Pieces at 1 toward 2, Études at 1 toward 2: Level 2; the lower of two targets; a sub-area that does not hold the level is not asked', () => {
    const lv = (subs: RepSubRow[], level: number | null = 1) => ({ level, subs });
    expect(towardLevel(lv([sub({}), sub({ sub: 'etudes' })]))).toBe(2);
    expect(towardLevel(lv([sub({ shelf: shelf({ target: 4 }) }), sub({ sub: 'etudes', shelf: shelf({ target: 2 }) })]))).toBe(2);
    expect(towardLevel(lv([sub({ shelf: shelf({ target: 4 }) }), sub({ sub: 'etudes', shelf: shelf({ target: 2 }), holds: false })]))).toBe(4);
    expect(towardLevel(lv([sub({ shelf: null })], 8))).toBeNull();
    expect(towardLevel(undefined)).toBeNull();
  });
  it('at the top its own level; before any level the piece under way, else the first; always a level that has pieces', () => {
    expect(openLevel({ levels: LEVELS, toward: 2, level: 1 })).toBe(2);
    expect(openLevel({ levels: LEVELS, toward: null, level: 8 })).toBe(8);
    expect(openLevel({ levels: LEVELS, toward: null, underWay: 3 })).toBe(3);
    expect(openLevel({ levels: LEVELS, toward: null })).toBe(0);
    expect(openLevel({ levels: [1, 3], toward: 2 })).toBe(1);
    expect(openLevel({ levels: [], toward: 2 })).toBe(0);
    expect(nearestLevel([], 2)).toBeUndefined();
  });
  it('a level chosen by hand stands until the learner rises; My pieces and a filter over every level always stand', () => {
    expect(chosenAt({ at: '4', base: 2 }, 2)).toBe('4');
    expect(chosenAt({ at: '4', base: 2 }, 3)).toBeNull();
    expect(chosenAt({ at: 'mine', base: 2 }, 3)).toBe('mine');
    expect(chosenAt({ at: 'all', base: 2 }, 3)).toBe('all');
    expect(chosenAt(null, 2)).toBeNull();
  });
});

describe('what is left, in one line', () => {
  it('counted; a named condition only when it is all that is left; never a zero', () => {
    expect(leftWords(sub({}), 'en')).toBe('2 more pieces');
    expect(leftWords(sub({}), 'he')).toBe('עוד 2 יצירות');
    expect(leftWords(sub({ sub: 'etudes', shelf: shelf({ need: 1, have: 0 }) }), 'en')).toBe('1 étude');
    expect(leftWords(sub({ sub: 'etudes', shelf: shelf({ need: 1, have: 0 }) }), 'he')).toBe('אטיוד אחד');
    expect(leftWords(sub({ shelf: shelf({ have: 3, missing: ['period'] }) }), 'en')).toBe('a piece from another period');
    expect(leftWords(sub({ shelf: null }), 'en')).toBe('');
  });
});

const frame = (o: Partial<RepFrameProps>, lang: 'en' | 'he' = 'en') =>
  renderToStaticMarkup(
    h(RepFrame, { lang, narrow: false, title: 'Repertoire', onBack: () => {}, search: { value: '', onChange: () => {}, hint: 'Search a piece' }, onAdd: () => {}, lv: null, onLevel: () => {}, cards: [], going: 0, mine: 0, groups: [], at: null, onAt: () => {}, filters: [], children: h('i', { id: 'body' }), ...o } as RepFrameProps),
  );

describe('the frame', () => {
  for (const lang of ['en', 'he'] as const)
    it(`${lang}: before any level it says where the learner is heading, never "No level yet"`, () => {
      const t = text(frame({ lv: { level: null, subs: [sub({ sub: 'standards', level: null, shelf: shelf({ target: 1, need: 2, have: 1 }) })] } }, lang));
      expect(t).toContain(lang === 'en' ? 'On the way to Level 1' : 'בדרך לרמה 1');
      expect(t).toContain(lang === 'en' ? '1 more tune' : 'עוד שיר אחד');
      expect(t).not.toMatch(/No level|עוד אין רמה|(^|\D)0 (of|מתוך)/);
    });
  it('the level is one button with what is left; two targets get a line each', () => {
    const html = frame({ lv: { level: 1, subs: [sub({}), sub({ sub: 'etudes', shelf: shelf({ target: 3, need: 2, have: 0 }) })] } });
    expect(html).toContain('data-rep-level-open="1"');
    expect(html).toContain('data-rep-left="2 3"');
    expect(text(html)).toContain('For Level 2: 2 more pieces');
    expect(text(html)).toContain('For Level 3: 2 études');
  });
  it('no level and none to work toward (a course whose tunes have no rank yet): the goal stands there, never an empty level', () => {
    expect(levelShown({ level: null, subs: [sub({ sub: 'standards', level: null, shelf: null })] })).toBeNull();
    expect(levelShown({ level: 2, subs: [] })).not.toBeNull();
    expect(levelShown(undefined)).toBeUndefined();
  });
  it('a new learner: "First steps", not "On the way to First steps"; on a phone with nothing in progress My pieces stays in the row', () => {
    expect(text(frame({ lv: { level: null, subs: [sub({ level: null, shelf: shelf({ target: 0, need: 1, have: 0 }) })] } }))).toMatch(/First steps.*1 piece/);
    expect(text(frame({ lv: { level: null, subs: [sub({ level: null, shelf: shelf({ target: 0, need: 1, have: 0 }) })] } }))).not.toContain('On the way');
    const phone = frame({ narrow: true, cards: [] });
    expect(phone).not.toContain('rf-cont');
    expect((phone.match(/data-rep-tier="mine"/g) ?? []).length).toBe(1);
  });
  it('while the level is read the strip keeps its place; a course without levels shows its goal there', () => {
    expect(frame({ lv: undefined })).toMatch(/rf-lv" aria-hidden="true"/);
    expect(frame({ lv: null, goal: { title: 'Your first tune', line: 'Next goal', share: 0, data: { 'data-rep-goal': 'x' } } })).toContain('data-rep-goal="x"');
  });
  it('the same boxes in both tabs: strip, chips and list come in one order whatever they hold', () => {
    const one = frame({ lv: { level: 1, subs: [sub({})] }, cards: [{ id: 'a', icon: null, title: 'A', line: 'x', label: 'A', onOpen: () => {} }], going: 1, mine: 3, groups: [{ id: '1', name: 'Level 1', short: '1' }], at: '1' });
    const i = ['rf-head', 'rf-top', 'rf-lv', 'rf-cont', 'rf-chips', 'id="body"'].map((x) => one.indexOf(x));
    expect(i.every((x) => x > 0)).toBe(true);
    expect([...i].sort((a, b) => a - b)).toEqual(i);
  });
  it('a card names the piece shortly', () => {
    expect(shortTitle('Melody (Album for the Young, No. 1)')).toBe('Melody');
    expect(shortTitle('(vamp)')).toBe('(vamp)');
  });
});

describe('the two hosts', () => {
  for (const course of COURSE_IDS)
    for (const lang of ['en', 'he'] as const)
      it(`${course} (${lang}): the screen stands in the frame; levels in a course with a Classical tab, else its four tiers`, () => {
        const tabs = COURSE_NAV[course].classicalTab ? h('i') : undefined;
        const html = renderToStaticMarkup(h(RepertoireScreen, { lang, course, jazz: 'on', lessons: {}, history: [], tabs, onBack: () => {}, ...(tabs ? { onShelfPiece: () => {} } : {}) } as never));
        expect(html).toContain(`data-repertoire="${course}"`);
        expect(html).toContain('data-rep-goal=');
        expect((html.match(/data-library-level="/g) ?? []).length).toBe(tabs ? 9 : 0);
        expect((html.match(/data-rep-tier="[1-4]"/g) ?? []).length).toBe(tabs ? 1 : 4);
        expect(html).toContain('data-rep-tier="mine"');
        if (!tabs) expect((html.match(/data-rep-item=/g) ?? []).length).toBeGreaterThan(0);
        expect(text(html)).not.toMatch(/No level|עוד אין רמה|(^|\D)0\/\d/);
      });

  it('a piece stands beside the list only once one is opened; before that the list takes the width (owner 2026-12-19)', () => {
    const rep = readFileSync('src/ui/Repertoire.tsx', 'utf8');
    expect(rep).toMatch(/if \(!wide \|\| !piecePage\) return list;/);
    expect(rep).not.toContain('rep-pane-empty');
  });
  it('a level chosen with a filter on still names the filter (never a hidden one), and holds only what fits; nothing there says so', () => {
    const at = (pick: unknown) => {
      vi.stubGlobal('sessionStorage', { getItem: (k: string) => (k === 'toneturn.repertoire.view.keys' ? JSON.stringify(pick) : null), setItem: () => {} });
      const html = renderToStaticMarkup(h(RepertoireScreen, { lang: 'en', course: 'keys', jazz: 'on', lessons: {}, history: [], tabs: h('i'), onBack: () => {}, onShelfPiece: () => {} } as never));
      vi.stubGlobal('sessionStorage', undefined);
      return html;
    };
    const blues = at({ at: { at: '2', base: 0 }, form: 'blues' });
    expect(blues).toContain('data-library-active-chip="form"');
    expect(blues).toContain('Jazz blues in F');
    expect(blues).not.toContain('Maiden Voyage');
    const none = at({ at: { at: '1', base: 0 }, form: 'blues' });
    expect(none).toContain('data-library-active-chip="form"');
    expect(none).toContain('No piece found');
  });
  it('a tune opened from a level: the address names no tier, so closing it finds that level; only the tune page stands alone', () => {
    const rep = readFileSync('src/ui/Repertoire.tsx', 'utf8');
    expect(rep).toMatch(/const place = byLevel \? view\.tab : tab;/);
    expect(rep).not.toMatch(/setView\(\{ tab, /);
    expect(rep).toMatch(/const tuneRec = rec\?\.kind === 'tune' && rec\.status === 'verified' \? rec : undefined;/);
  });
  it('Back finds the same list: both keep their choice for the browser session', () => {
    for (const f of ['src/ui/Repertoire.tsx', 'src/ui/ClassicalLibrary.tsx']) expect(readFileSync(f, 'utf8'), f).toMatch(/sessionStorage\.setItem\(/);
  });
});

describe('the list', () => {
  const li = (k: string, n: number) => Array.from({ length: n }, (_, i) => h('li', { key: `${k}${i}`, 'data-r': `${k}${i}` }));
  const cols = (o: object) => renderToStaticMarkup(h(RepCols, { lang: 'en', narrow: false, halves: [], ...o } as never));
  it('two halves side by side; eight rows, then Show all N; an empty half is not drawn', () => {
    const html = cols({ halves: [{ key: 'p', name: 'Pieces', rows: li('p', 14) }, { key: 'e', name: 'Études', rows: li('e', 3) }, { key: 'z', name: 'Nothing', rows: [] }] });
    expect(html.match(/data-rep-col=/g)?.length).toBe(2);
    expect(html.match(/data-r="p/g)?.length).toBe(8);
    expect(html).toContain('Show all 14');
    expect(html).not.toContain('Nothing');
  });
  it('one list runs over both columns, read across', () => {
    const html = cols({ halves: [{ key: 'p', name: 'Pieces', rows: li('p', 4) }] });
    expect([...html.matchAll(/data-r="(p\d)"/g)].map((m) => m[1])).toEqual(['p0', 'p2', 'p1', 'p3']);
  });
  it('the folded rows are counted, named by one row, and not drawn until it opens', () => {
    const html = cols({ halves: [{ key: 'e', name: 'Études', rows: li('e', 3), fold: { label: '10 short exercises', rows: li('s', 10) } }, { key: 'p', name: 'P', rows: li('p', 1) }] });
    expect(html).toContain('data-rep-fold="10"');
    expect(text(html)).toContain('Études 13');
    expect(html).not.toContain('data-r="s0"');
  });
});

describe('the exercises too short to count (owner 2026-12-24: folded, not deleted)', () => {
  it('every one is still in the library, under its own id', () => {
    const short = pianoEtudes().filter((x) => !etudeLongEnough(x.id));
    expect(short.length).toBe(22);
    const ids = new Set(classicalFor('piano').map((x) => x.id));
    expect(short.every((x) => ids.has(x.id))).toBe(true);
    expect(short.filter((x) => x.id.startsWith('czerny-821-')).length).toBe(18);
  });
});

describe("a tune's facts (the Jazz tab)", () => {
  const lib = libraryFor('keys', 'on');
  const of = (id: string) => lib.find((e) => e.std === id)!;
  it('level, form, style and key are the record’s own', () => {
    expect(levelOfTune(of('autumn'))).toBe(3);
    expect(formWords(of('so-what'), 'en')).toEqual(['32-bar AABA', 'swing']);
    expect(formWords(of('so-what'), 'he')).toEqual(['32 תיבות, AABA', 'סווינג']);
    expect(formOf(of('so-what'))).toBe('modal');
    expect(formWords(of('blues-f'), 'en')[0]).toBe('12-bar blues');
    expect(homeKeyOf(of('blues-f'))).toBe(5);
    expect(styleOf(of('blue-bossa'))).toBe('bossa');
    expect(isFormTune(of('blues-f'))).toBe(true);
    expect(isFormTune(of('autumn'))).toBe(false);
  });
  it('a chart that holds one part of its form says so', () => {
    expect(formWords(of('misty'), 'en')[0]).toBe('8 bars of the AABA');
  });
  it('nothing without a record is given a level; every record has a form the filter offers', () => {
    for (const e of lib) if (!e.std) expect(levelOfTune(e), e.key).toBeNull();
    const ids = new Set(FORMS.map((f) => f.id));
    for (const r of STANDARDS) expect(ids.has(formOf({ std: r.id })!), r.id).toBe(true);
  });
  it('no tune is listed twice, and no title says its part twice', () => {
    const titles = lib.filter((e) => e.std).map((e) => e.title.en);
    expect(titles.filter((t) => /So What/.test(t))).toEqual(['So What']);
    expect(titles.filter((t) => /^Impressions/.test(t))).toEqual(['Impressions']);
    for (const t of titles) expect(t).not.toMatch(/\((\w+)\) \(\1\)/i);
    expect(titles).toContain('Two-chord dorian vamp');
    expect(titles).toContain('Chameleon (vamp)');
  });
});
