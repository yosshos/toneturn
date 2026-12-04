// The side menu stays in sync with the menus inside each screen (owner 2026-12-04: on a wide screen the side menu missed
// the classical library, check yourself, and showed tools the Practice page hides). Every menu renders from the one
// navigation registry (src/ui/navRegistry.ts); this test RENDERS the real components — the side menu, the Practice page
// (places and tools strip), the phone menu sheet — for every course and mode, and fails on any entry one shows and the
// other does not.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { COURSE_IDS, type CourseId } from '../src/engine/courses';
import { CourseContext, type CourseCtx } from '../src/ui/courseContext';
import { Sidebar } from '../src/ui/Sidebar';
import { PlayScreen } from '../src/ui/Arcade';
import { MenuSheet } from '../src/ui/Menu';
import { STRINGS } from '../src/i18n/strings';
import { DEFAULT_SETTINGS, emptyProgress } from '../src/storage/progress';
import { CHECK_LINKS, navRoute, navTree, practicePlaces, PROGRESS_LINKS, sectionOf, YOU_LINKS } from '../src/ui/navRegistry';
import { COURSE_NAV, courseRows } from '../src/ui/courseRows';
import { buildIndex } from '../src/ui/CommandPalette';

type Jazz = 'off' | 'on' | 'focus';
const MODES: { course: CourseId; examPrep: boolean; jazz: Jazz }[] = COURSE_IDS.flatMap((course) =>
  (course === COURSE_IDS[0] ? [false, true] : [false]).flatMap((examPrep) => (['off', 'on', 'focus'] as Jazz[]).map((jazz) => ({ course, examPrep, jazz }))),
);
const ctxOf = (m: (typeof MODES)[number]): CourseCtx => ({ active: m.course, mine: [m.course], open: () => {}, examPrep: m.examPrep, setExamPrep: () => {}, jazzOn: m.jazz !== 'off', jazzFocus: m.jazz === 'focus', setJazzFocus: () => {} });
const render = (m: (typeof MODES)[number], el: ReactElement) => renderToStaticMarkup(createElement(CourseContext.Provider, { value: ctxOf(m) }, el));
const all = (html: string, re: RegExp) => [...html.matchAll(re)].map((x) => x[1]);

/** The side menu's sub-items of the section a route opens (one section is open at a time). */
const sideChildren = (m: (typeof MODES)[number], route: string, lang: 'en' | 'he' = 'en') =>
  all(render(m, createElement(Sidebar, { route, lang, onNav: () => {}, me: { name: 'A', streak: 0, onOpen: () => {} } })), /class="sn-subitem[^"]*"[^>]*data-nav="([^"]+)"/g);
const sideHeads = (m: (typeof MODES)[number]) => all(render(m, createElement(Sidebar, { route: 'home', lang: 'en', onNav: () => {}, me: { name: 'A', streak: 0, onOpen: () => {} } })), /class="sn-item[^"]*"[^>]*data-nav="([^"]+)"/g);
/** The Practice page's place cards and tools strip (data-hub keys; a place's key is its Practice row). */
const ROW_TO_ID: Record<string, string> = { lessons: 'learned', games: 'gamelist' };
const practice = (m: (typeof MODES)[number], lang: 'en' | 'he' = 'en') => {
  const t = STRINGS[lang];
  const html = render(m, createElement(PlayScreen, { t, progress: emptyProgress(), onGame: () => {}, onTrueFalse: () => {}, onDuel: () => {}, onOnline: () => {}, onGhost: () => {}, onDaily: () => {}, onPuzzle: () => {}, lang, hub: () => {} }));
  return {
    html,
    places: all(html, /class="pt-tile"[^>]*data-hub="([^"]+)"/g).map((k) => ROW_TO_ID[k] ?? k),
    tools: all(html, /class="pt-tool"[^>]*data-hub="([^"]+)"/g),
  };
};
const sheet = (m: (typeof MODES)[number]) =>
  all(render(m, createElement(MenuSheet, { t: STRINGS.en, settings: { ...DEFAULT_SETTINGS, uiLang: 'en' }, user: null, onClose: () => {}, onNavigate: () => {}, onSettings: () => {} })), /data-menu="([^"]+)"/g);
const name = (m: (typeof MODES)[number]) => `${m.course}${m.examPrep ? ' exam-prep' : ''} jazz:${m.jazz}`;

describe('side menu ⇄ in-screen menus (navRegistry.ts)', () => {
  it('Practice: the side menu lists exactly the cards the Practice page shows, in its order', () => {
    for (const m of MODES) {
      const p = practice(m);
      expect(p.places.length, name(m)).toBeGreaterThan(0);
      expect(sideChildren(m, 'arcade'), name(m)).toEqual(p.places);
    }
  });
  it('Tools: the side menu, the Practice tools strip and the menu sheet list the same tools', () => {
    for (const m of MODES) {
      const p = practice(m);
      const side = sideChildren(m, 'tuner');
      expect(side, name(m)).toEqual(p.tools);
      const sh = sheet(m);
      expect(sh.filter((id) => side.includes(id)), name(m)).toEqual(side);
    }
  });
  it('the menu sheet holds nothing the side menu lacks (tools, check yourself, you)', () => {
    for (const m of MODES) {
      const reach = new Set([...sideHeads(m), ...sideChildren(m, 'tuner'), ...sideChildren(m, 'diagnostics'), ...sideChildren(m, 'insights'), ...sideChildren(m, 'arcade')]);
      for (const id of sheet(m)) expect(reach.has(id), `${name(m)}: menu sheet "${id}" is not in the side menu`).toBe(true);
      expect(sideChildren(m, 'diagnostics'), name(m)).toEqual(CHECK_LINKS.map((e) => e.id));
      for (const e of YOU_LINKS) expect(reach.has(e.id), e.id).toBe(true);
    }
  });
  it('Progress: the side menu lists the Progress page links, in their order; App renders them from the registry', () => {
    for (const m of MODES) expect(sideChildren(m, 'insights'), name(m)).toEqual(PROGRESS_LINKS.map((e) => e.id));
    const app = readFileSync(join(__dirname, '..', 'src', 'ui', 'App.tsx'), 'utf8');
    expect(app).toMatch(/links=\{[\s\S]{0,400}PROGRESS_LINKS\.map\(/);
    expect(app).toMatch(/const progressLink: Record<ProgressLinkId, ReactNode>/);
  });
  it('the owner\'s case: the classical library is on the side menu exactly where Practice shows it', () => {
    for (const m of MODES) {
      const onPage = practice(m).places.includes('classical');
      expect(sideChildren(m, 'arcade').includes('classical'), name(m)).toBe(onPage);
      expect(onPage, name(m)).toBe(COURSE_NAV[m.course].extras.includes('classical'));
    }
    expect(COURSE_IDS.filter((c) => COURSE_NAV[c].extras.includes('classical')).length).toBeGreaterThan(0);
  });
  it('the kit hides the tuner and the drone everywhere it hides them on Practice', () => {
    for (const m of MODES) {
      const has = (id: string) => COURSE_NAV[m.course].tools.includes(id as never);
      expect(practice(m).tools.includes('tuner'), name(m)).toBe(has('tuner'));
      expect(sideChildren(m, 'tuner').includes('tuner'), name(m)).toBe(has('tuner'));
      expect(sheet(m).includes('drone'), name(m)).toBe(has('drone'));
    }
  });
  it('a card and its menu item carry the same name, in both languages', () => {
    for (const m of MODES)
      for (const lang of ['en', 'he'] as const) {
        const html = render(m, createElement(Sidebar, { route: 'arcade', lang, onNav: () => {}, me: { name: 'A', streak: 0, onOpen: () => {} } }));
        const p = practice(m, lang);
        for (const e of practicePlaces({ course: m.course, examPrep: m.examPrep, jazz: m.jazz })) {
          expect(html, `${name(m)} ${lang} ${e.id}`).toContain(`data-nav="${e.id}">${e.label[lang].replace(/&/g, '&amp;')}`);
          expect(p.html, `${name(m)} ${lang} ${e.id}`).toContain(`<b>${e.label[lang].replace(/&/g, '&amp;')}</b>`);
        }
      }
  });
  it('the Practice rows all have a place (no row silently dropped from both menus)', () => {
    for (const m of MODES) {
      const rows = courseRows(m.course, m.examPrep, m.jazz).map((r) => ROW_TO_ID[r] ?? r);
      expect(practice(m).places.filter((id) => rows.includes(id)).sort(), name(m)).toEqual([...rows].sort());
    }
  });
  it('every side-menu item lights its section, and its route lights it too (the voice\'s drills open the vocal programs)', () => {
    for (const m of MODES)
      for (const s of navTree({ course: m.course, examPrep: m.examPrep, jazz: m.jazz }))
        for (const c of s.children ?? []) {
          const route = navRoute(c.id, m.course);
          if (c.id === 'gamelist' || c.id === 'log') continue; // a view of Practice / a sheet over the screen
          expect(sectionOf(route), `${name(m)} ${c.id} → ${route}`).toBe(s.key);
        }
    expect(navRoute('drills', 'voice')).toBe('vocal');
  });
  it('the search palette finds every side-menu entry of the course', () => {
    for (const m of MODES) {
      const ids = new Set(buildIndex('en', { course: m.course, examPrep: m.examPrep, jazz: m.jazz }).filter((h) => h.kind === 'nav').map((h) => h.id));
      for (const s of navTree({ course: m.course, examPrep: m.examPrep, jazz: m.jazz })) {
        if (!s.group) expect(ids.has(s.head.id), `${name(m)} ${s.head.id}`).toBe(true);
        for (const c of s.children ?? []) expect(ids.has(c.id), `${name(m)} ${c.id}`).toBe(true);
      }
    }
  });
  it('no screen keeps its own hard-coded menu list', () => {
    const src = (f: string) => readFileSync(join(__dirname, '..', 'src', 'ui', f), 'utf8');
    // the old literal lists (Sidebar TOOLS / PLACE_NAV, PlayScreen's tools array, the menu sheet's rows, the palette NAV)
    expect(src('Sidebar.tsx')).not.toMatch(/PLACE_NAV|TOOLS_GUITAR|TOOLS_KEYS|children: \[/);
    expect(src('Arcade.tsx')).not.toMatch(/\['tuner', 'chordfinder'/);
    expect(src('Menu.tsx')).not.toMatch(/\['tuner', 'tuner'/);
    expect(src('CommandPalette.tsx')).not.toMatch(/const NAV: /);
  });
});
