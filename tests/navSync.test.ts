// The side menu stays in sync with the menus inside each screen (owner 2026-12-04: on a wide screen the side menu missed
// the classical library, check yourself, and showed tools the Practice page hides). Every menu renders from the one
// navigation registry (src/ui/navRegistry.ts); this test RENDERS the real components — the side menu, the Practice page
// (places and tools strip), the phone menu sheet — for every course and mode, and fails on any entry one shows and the
// other does not.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createElement, isValidElement, type ReactElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { COURSE_IDS, type CourseId } from '../src/engine/courses';
import { CourseContext, type CourseCtx } from '../src/ui/courseContext';
import { Sidebar } from '../src/ui/Sidebar';
import { PlayScreen } from '../src/ui/Arcade';
import { MenuSheet } from '../src/ui/Menu';
import { STRINGS } from '../src/i18n/strings';
import { DEFAULT_SETTINGS, emptyProgress, type Progress } from '../src/storage/progress';
import { CHECK_LINKS, navRoute, navTree, practicePlaces, PROGRESS_LINKS, sectionOf, YOU_LINKS } from '../src/ui/navRegistry';
import { COURSE_NAV, courseRows } from '../src/ui/courseRows';
import { buildIndex } from '../src/ui/CommandPalette';

type Jazz = 'off' | 'on' | 'focus';
const MODES: { course: CourseId; examPrep: boolean; jazz: Jazz }[] = COURSE_IDS.flatMap((course) =>
  (course === COURSE_IDS[0] ? [false, true] : [false]).flatMap((examPrep) => (['off', 'on', 'focus'] as Jazz[]).map((jazz) => ({ course, examPrep, jazz }))),
);
const ctxOf = (m: (typeof MODES)[number]): CourseCtx => ({ active: m.course, mine: [m.course], open: () => {}, examPrep: m.examPrep, setExamPrep: () => {}, jazzOn: m.jazz !== 'off', jazzFocus: m.jazz === 'focus', setJazzFocus: () => {} });
const render = (m: (typeof MODES)[number], el: ReactElement) => renderToStaticMarkup(createElement(CourseContext.Provider, { value: ctxOf(m) }, el));
/** The rendered markup as a small element tree (React's server output is well formed), queried by attribute and class
 *  token — never by the order or exact spelling of attributes (review round 1: `pt-tile pt-new`, or data-hub written
 *  before the class, slipped past a string match). */
interface El { tag: string; attrs: Record<string, string>; children: El[]; parent: El | null }
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const unescape = (s: string) => s.replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
function parseDom(html: string): El {
  const root: El = { tag: '#root', attrs: {}, children: [], parent: null };
  let cur = root;
  for (const m of html.matchAll(/<!--[\s\S]*?-->|<(\/?)([a-zA-Z][\w:-]*)((?:\s+[^\s=>/]+(?:=(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*(\/?)>/g)) {
    if (!m[2]) continue;
    const tag = m[2].toLowerCase();
    if (m[1]) {
      let n: El | null = cur;
      while (n && n.tag !== tag) n = n.parent;
      if (n?.parent) cur = n.parent;
      continue;
    }
    const attrs: Record<string, string> = {};
    for (const a of m[3].matchAll(/([^\s=>/]+)(?:=(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) attrs[a[1].toLowerCase()] = unescape(a[2] ?? a[3] ?? a[4] ?? '');
    const el: El = { tag, attrs, children: [], parent: cur };
    cur.children.push(el);
    if (!m[4] && !VOID.has(tag)) cur = el;
  }
  return root;
}
const descendants = (el: El): El[] => el.children.flatMap((c) => [c, ...descendants(c)]);
const find = (el: El, pred: (e: El) => boolean): El[] => descendants(el).filter(pred);
const hasClass = (e: El, c: string) => (e.attrs.class ?? '').split(/\s+/).includes(c);
const one = (el: El, pred: (e: El) => boolean, what: string): El => {
  const xs = find(el, pred);
  if (xs.length !== 1) throw new Error(`${what}: ${xs.length} found`);
  return xs[0];
};
/** An element's key in the given attribute, or a marker that fails every comparison (a tile without a key counts). */
const keyOf = (e: El, attr: string) => e.attrs[attr] ?? `<${e.tag}.${e.attrs.class ?? ''} without ${attr}>`;
const isButton = (e: El) => e.tag === 'button' || e.tag === 'a' || e.attrs.role === 'button';

const sidebar = (m: (typeof MODES)[number], route: string, lang: 'en' | 'he' = 'en') => parseDom(render(m, createElement(Sidebar, { route, lang, onNav: () => {}, me: { name: 'A', streak: 0, onOpen: () => {} } })));
/** The side menu's sub-items of the section a route opens (one section is open at a time): every button in the open
 *  sub-lists, keyed or not. */
const sideChildren = (m: (typeof MODES)[number], route: string, lang: 'en' | 'he' = 'en') =>
  find(sidebar(m, route, lang), (e) => hasClass(e, 'sn-sub'))
    .flatMap((sub) => find(sub, isButton))
    .map((e) => keyOf(e, 'data-nav'));
const sideHeads = (m: (typeof MODES)[number]) => find(sidebar(m, 'home'), (e) => isButton(e) && hasClass(e, 'sn-item')).map((e) => keyOf(e, 'data-nav'));
/** A component's own element tree, its host elements with their props (handlers included): the component is called
 *  inside a probe component during a server render, so its hooks run as usual. Review round 2: a card that opens the
 *  wrong screen renders exactly like the right one — fire its onClick and see what it opens. */
interface Host { cls: string[]; props: Record<string, unknown> }
function treeOf<P>(m: (typeof MODES)[number], C: (p: P) => ReactNode, props: P): Host[] {
  let tree: ReactNode = null;
  const Probe = () => (tree = C(props));
  render(m, createElement(Probe));
  const out: Host[] = [];
  const walk = (n: ReactNode): void => {
    if (Array.isArray(n)) return n.forEach(walk);
    if (!isValidElement(n)) return;
    const pr = n.props as Record<string, unknown>;
    if (typeof n.type === 'string') out.push({ cls: String(pr.className ?? '').split(/\s+/), props: pr });
    walk(pr.children as ReactNode);
  };
  walk(tree);
  return out;
}
/** Fire a host's onClick; what the opener received. */
const opened = (h: Host, calls: string[]) => {
  calls.length = 0;
  (h.props.onClick as () => void)();
  return [...calls];
};

/** The Practice page's place cards and tools strip (data-hub keys; a place's key is its Practice row). */
const ROW_TO_ID: Record<string, string> = { lessons: 'learned', games: 'gamelist' };
/** Two learners: a fresh one, and one who has practised (a card shown only after practice must be in the side menu too). */
const practised = (): Progress => {
  const p = emptyProgress();
  const day = new Date().toISOString();
  return {
    ...p,
    xp: 2400,
    streak: { count: 5, lastDay: day.slice(0, 10) },
    lessons: { 'l-1': { best: 1, completions: 3, lastAt: day } },
    history: [{ lessonId: 'l-1', lessonVersion: 1, sessionId: 's-1', completedAt: day, firstTry: 8, total: 10, xp: 40, missed: [] }],
    games: { melody: 7, rhythm: 5 },
    bests: { intervals: 12 },
    tfBest: { all: 9 },
  } as Progress;
};
const LEARNERS: [string, () => Progress][] = [['fresh', emptyProgress], ['practised', practised]];
const playProps = (lang: 'en' | 'he', progress: Progress, hub: (id: string) => void) => ({ t: STRINGS[lang], progress, onGame: () => {}, onTrueFalse: () => {}, onDuel: () => {}, onOnline: () => {}, onGhost: () => {}, onDaily: () => {}, onPuzzle: () => {}, lang, hub });
const practice = (m: (typeof MODES)[number], lang: 'en' | 'he' = 'en', progress: Progress = emptyProgress()) => {
  const html = render(m, createElement(PlayScreen, playProps(lang, progress, () => {})));
  const dom = parseDom(html);
  one(dom, (e) => 'data-practice-hub' in e.attrs, 'the Practice hub');
  const grid = one(dom, (e) => hasClass(e, 'pt-places'), 'the places grid');
  const strip = one(dom, (e) => e.attrs['data-hub-group'] === 'tools', 'the tools strip');
  // every clickable thing and every tile in the card and tool areas, with or without data-hub
  const inGrid = find(grid, (e) => isButton(e) || hasClass(e, 'pt-tile') || hasClass(e, 'pt-tool'));
  const inStrip = find(strip, (e) => isButton(e) || hasClass(e, 'pt-tile') || hasClass(e, 'pt-tool'));
  // and nothing card-like anywhere else on the WHOLE page (title row included): outside the grid and the strip only the
  // games' kind chips, the continue button, the exam-prep switch and the recordings link (a Progress link, checked
  // in the first test) may be clickable
  const allowed = (e: El) => 'data-hub-cat' in e.attrs || 'data-continue-go' in e.attrs || 'data-exam-prep' in e.attrs || 'data-open-recordings' in e.attrs;
  const elsewhere = find(dom, (e) => (isButton(e) || hasClass(e, 'pt-tile') || hasClass(e, 'pt-tool') || 'data-hub' in e.attrs) && !inGrid.includes(e) && !inStrip.includes(e) && !allowed(e));
  return {
    html,
    places: inGrid.map((e) => keyOf(e, 'data-hub')).map((k) => ROW_TO_ID[k] ?? k),
    tools: inStrip.map((e) => keyOf(e, 'data-hub')),
    elsewhere: elsewhere.map((e) => `${e.tag}.${e.attrs.class ?? ''}[${e.attrs['data-hub'] ?? ''}]`),
  };
};
const sheetProps = (onNavigate: (id: string) => void) => ({ t: STRINGS.en, settings: { ...DEFAULT_SETTINGS, uiLang: 'en' as const }, user: null, onClose: () => {}, onNavigate, onSettings: () => {} });
/** The menu sheet's rows: every element anywhere in the sheet with a data-menu key or the menu-link class, and every
 *  button in a link list (review round 2: a row in another container counts too). */
const sheet = (m: (typeof MODES)[number]) => {
  const dom = parseDom(render(m, createElement(MenuSheet, sheetProps(() => {}))));
  const rows = new Set([...find(dom, (e) => 'data-menu' in e.attrs || hasClass(e, 'menu-link')), ...find(dom, (e) => hasClass(e, 'menu-links')).flatMap((nav) => find(nav, isButton))]);
  return descendants(dom).filter((e) => rows.has(e)).map((e) => keyOf(e, 'data-menu'));
};
const name = (m: (typeof MODES)[number]) => `${m.course}${m.examPrep ? ' exam-prep' : ''} jazz:${m.jazz}`;

describe('side menu ⇄ in-screen menus (navRegistry.ts)', () => {
  it('Practice: the side menu lists exactly the cards the Practice page shows, in its order (fresh and practised)', () => {
    for (const m of MODES)
      for (const [who, progress] of LEARNERS) {
        const p = practice(m, 'en', progress());
        expect(p.places.length, name(m)).toBeGreaterThan(0);
        expect(sideChildren(m, 'arcade'), `${name(m)} ${who}`).toEqual(p.places);
        expect(sideChildren(m, 'tuner'), `${name(m)} ${who}`).toEqual(p.tools);
        expect(p.elsewhere, `${name(m)} ${who}: a card outside the places grid and the tools strip`).toEqual([]);
      }
    expect(sideChildren(MODES[0], 'insights')).toContain('recordings'); // the title row's recordings link
  });
  it('every card, tool and menu row opens its own screen (a recording opener)', () => {
    const calls: string[] = [];
    const rec = (id: string) => void calls.push(id);
    for (const m of MODES) {
      for (const [who, progress] of LEARNERS) {
        const hosts = treeOf(m, PlayScreen as (p: ReturnType<typeof playProps>) => ReactNode, playProps('en', progress(), rec));
        const tiles = hosts.filter((h) => h.cls.includes('pt-tile') || h.cls.includes('pt-tool') || 'data-hub' in h.props);
        const p = practice(m, 'en', progress());
        expect(tiles.length, `${name(m)} ${who}`).toBe(p.places.length + p.tools.length);
        for (const h of tiles) {
          const key = String(h.props['data-hub']);
          const id = h.cls.includes('pt-tile') ? (ROW_TO_ID[key] ?? key) : key;
          // the games card opens the games list on the page itself
          expect(opened(h, calls), `${name(m)} ${who}: the "${key}" card`).toEqual(id === 'gamelist' ? [] : [id]);
        }
      }
      const rows = treeOf(m, MenuSheet as (p: ReturnType<typeof sheetProps>) => ReactNode, sheetProps(rec)).filter((h) => 'data-menu' in h.props || h.cls.includes('menu-link'));
      expect(rows.map((h) => String(h.props['data-menu'])), name(m)).toEqual(sheet(m));
      for (const h of rows) expect(opened(h, calls), `${name(m)}: menu row ${String(h.props['data-menu'])}`).toEqual([h.props['data-menu']]);
      for (const route of ['arcade', 'tuner', 'diagnostics', 'insights']) {
        const subs = treeOf(m, Sidebar as (p: Parameters<typeof Sidebar>[0]) => ReactNode, { route, lang: 'en', onNav: rec, me: { name: 'A', streak: 0, onOpen: () => {} } }).filter((h) => h.cls.includes('sn-subitem'));
        expect(subs.length, `${name(m)} ${route}`).toBe(sideChildren(m, route).length);
        for (const h of subs) expect(opened(h, calls), `${name(m)}: side item ${String(h.props['data-nav'])}`).toEqual([h.props['data-nav']]);
      }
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
    // one card, one tool and one menu row in the source, each drawn from the registry (review round 2: a second,
    // hard-coded one shown only in some state would slip past the rendered checks)
    const count = (text: string, re: RegExp) => [...text.matchAll(re)].length;
    expect(count(src('Arcade.tsx'), /\bpt-tile\b(?!-)/g), 'pt-tile in Arcade.tsx').toBe(1);
    expect(count(src('Arcade.tsx'), /\bpt-tool\b(?!-)/g), 'pt-tool in Arcade.tsx').toBe(1);
    expect(count(src('Menu.tsx'), /data-menu=/g), 'data-menu= in Menu.tsx').toBe(1);
    expect(count(src('Menu.tsx'), /\bmenu-link\b(?!-)/g), 'menu-link in Menu.tsx').toBe(1);
    // the old literal lists (Sidebar TOOLS / PLACE_NAV, PlayScreen's tools array, the menu sheet's rows, the palette NAV)
    expect(src('Sidebar.tsx')).not.toMatch(/PLACE_NAV|TOOLS_GUITAR|TOOLS_KEYS|children: \[/);
    expect(src('Arcade.tsx')).not.toMatch(/\['tuner', 'chordfinder'/);
    expect(src('Menu.tsx')).not.toMatch(/\['tuner', 'tuner'/);
    expect(src('CommandPalette.tsx')).not.toMatch(/const NAV: /);
  });
});
