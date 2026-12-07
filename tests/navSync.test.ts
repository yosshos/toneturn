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
import { CHECK_LINKS, navRoute, navTree, practicePlaces, practiceTools, PROGRESS_LINKS, sectionOf, YOU_LINKS } from '../src/ui/navRegistry';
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
interface El { tag: string; attrs: Record<string, string>; children: El[]; parent: El | null; text: string }
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const unescape = (s: string) => s.replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
function parseDom(html: string): El {
  const root: El = { tag: '#root', attrs: {}, children: [], parent: null, text: '' };
  let cur = root;
  let at = 0;
  for (const m of html.matchAll(/<!--[\s\S]*?-->|<(\/?)([a-zA-Z][\w:-]*)((?:\s+[^\s=>/]+(?:=(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*(\/?)>/g)) {
    cur.text += unescape(html.slice(at, m.index));
    at = m.index + m[0].length;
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
    const el: El = { tag, attrs, children: [], parent: cur, text: '' };
    cur.children.push(el);
    if (!m[4] && !VOID.has(tag)) cur = el;
  }
  return root;
}
/** An element's text (its own text, then its children's). */
const textOf = (el: El): string => el.text + el.children.map(textOf).join('');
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

/** A component's own element tree, its host elements with their props (handlers included): the component is called
 *  inside a probe component during a server render, so its hooks run as usual. Review round 2: a card that opens the
 *  wrong screen renders exactly like the right one — fire its onClick and see what it opens. */
interface Host { cls: string[]; props: Record<string, unknown> }
function treeOf<P>(m: (typeof MODES)[number], C: (p: P) => ReactNode, props: P): { html: string; hosts: Host[] } {
  let tree: ReactNode = null;
  const Probe = () => (tree = C(props));
  const html = render(m, createElement(Probe));
  const out: Host[] = [];
  const walk = (n: ReactNode): void => {
    if (Array.isArray(n)) return n.forEach(walk);
    if (!isValidElement(n)) return;
    const pr = n.props as Record<string, unknown>;
    if (typeof n.type === 'string') out.push({ cls: String(pr.className ?? '').split(/\s+/), props: pr });
    walk(pr.children as ReactNode);
  };
  walk(tree);
  return { html, hosts: out };
}
/** Every rendered menu gets this recording opener; fire a host's onClick and see what it received. */
const CALLS: string[] = [];
const rec = (id: string) => void CALLS.push(id);
const opened = (h: Host) => {
  CALLS.length = 0;
  (h.props.onClick as () => void)();
  return [...CALLS];
};

/** The same screen in the same mode renders the same markup: render and parse it once per test file (the checks are
 *  many; the renders stay few). */
const cache = new Map<string, unknown>();
const once = <T,>(key: unknown[], f: () => T): T => {
  const k = JSON.stringify(key);
  if (!cache.has(k)) cache.set(k, f());
  return cache.get(k) as T;
};
const sideRender = (m: (typeof MODES)[number], route: string, lang: 'en' | 'he' = 'en') =>
  once(['side', m, route, lang], () => {
    const r = treeOf(m, Sidebar as (p: Parameters<typeof Sidebar>[0]) => ReactNode, { route, lang, onNav: rec, me: { name: 'A', streak: 0, onOpen: () => {} } });
    return { ...r, dom: parseDom(r.html) };
  });
const sidebar = (m: (typeof MODES)[number], route: string, lang: 'en' | 'he' = 'en') => sideRender(m, route, lang).dom;
/** The side menu's sub-items of the section a route opens (one section is open at a time): every button in the open
 *  sub-lists, keyed or not. */
const sideChildren = (m: (typeof MODES)[number], route: string, lang: 'en' | 'he' = 'en') =>
  find(sidebar(m, route, lang), (e) => hasClass(e, 'sn-sub'))
    .flatMap((sub) => find(sub, isButton))
    .map((e) => keyOf(e, 'data-nav'));
/** An action row (data-action: Report a problem) opens a sheet, not a screen: outside the registry, checked on its own below. */
const isAction = (e: { attrs: Record<string, string> }) => 'data-action' in e.attrs;
const sideHeads = (m: (typeof MODES)[number]) => find(sidebar(m, 'home'), (e) => isButton(e) && hasClass(e, 'sn-item') && !isAction(e)).map((e) => keyOf(e, 'data-nav'));
const sideHeadNames = (m: (typeof MODES)[number], lang: 'en' | 'he') => find(sidebar(m, 'home', lang), (e) => isButton(e) && hasClass(e, 'sn-item') && !isAction(e)).map((e) => [keyOf(e, 'data-nav'), textOf(e).trim()] as const);
const sideActions = (m: (typeof MODES)[number]) => find(sidebar(m, 'home'), isAction).map((e) => e.attrs['data-action']);
/** The Practice page's place cards and tools strip (data-hub keys; a place's key is its Practice row). */
const ROW_TO_ID: Record<string, string> = { lessons: 'learned', games: 'gamelist', licks: 'encore' };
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
const practice = (m: (typeof MODES)[number], lang: 'en' | 'he' = 'en', progress: Progress = emptyProgress()) => once(['play', m, lang, progress], () => {
  const { html, hosts } = treeOf(m, PlayScreen as (p: ReturnType<typeof playProps>) => ReactNode, playProps(lang, progress, rec));
  const dom = parseDom(html);
  one(dom, (e) => 'data-practice-hub' in e.attrs, 'the Practice hub');
  const grid = one(dom, (e) => hasClass(e, 'pt-places'), 'the places grid');
  const strip = one(dom, (e) => e.attrs['data-hub-group'] === 'tools', 'the tools strip');
  // every clickable thing and every tile in the card and tool areas, with or without data-hub
  const inGrid = find(grid, (e) => isButton(e) || hasClass(e, 'c2-place') || hasClass(e, 'c2-tool'));
  const inStrip = find(strip, (e) => isButton(e) || hasClass(e, 'c2-place') || hasClass(e, 'c2-tool'));
  // and nothing card-like anywhere else on the WHOLE page (title row included): outside the grid and the strip only the
  // games' kind chips, the continue button, the exam-prep switch and the recordings link (a Progress link, checked
  // in the first test) may be clickable
  const allowed = (e: El) => 'data-hub-cat' in e.attrs || 'data-continue-go' in e.attrs || 'data-exam-prep' in e.attrs || 'data-open-recordings' in e.attrs;
  const elsewhere = find(dom, (e) => (isButton(e) || hasClass(e, 'c2-place') || hasClass(e, 'c2-tool') || 'data-hub' in e.attrs) && !inGrid.includes(e) && !inStrip.includes(e) && !allowed(e));
  return {
    html,
    hosts,
    places: inGrid.map((e) => keyOf(e, 'data-hub')).map((k) => ROW_TO_ID[k] ?? k),
    tools: inStrip.map((e) => keyOf(e, 'data-hub')),
    /** each tool's name as the strip writes it */
    toolNames: Object.fromEntries(inStrip.map((e) => [keyOf(e, 'data-hub'), find(e, (x) => x.tag === 'small').map(textOf).join('')])),
    elsewhere: elsewhere.map((e) => `${e.tag}.${e.attrs.class ?? ''}[${e.attrs['data-hub'] ?? ''}]`),
  };
});
const sheetProps = (onNavigate: (id: string) => void, lang: 'en' | 'he' = 'en') => ({ t: STRINGS[lang], settings: { ...DEFAULT_SETTINGS, uiLang: lang }, user: null, onClose: () => {}, onNavigate, onSettings: () => {} });
/** The menu sheet's rows: every element anywhere in the sheet with a data-menu key or the menu-link class, and every
 *  button in a link list (review round 2: a row in another container counts too). */
const sheetRows = (m: (typeof MODES)[number], lang: 'en' | 'he' = 'en') => once(['sheet', m, lang], () => {
  const { html, hosts } = treeOf(m, MenuSheet as (p: ReturnType<typeof sheetProps>) => ReactNode, sheetProps(rec, lang));
  const dom = parseDom(html);
  const rows = new Set([...find(dom, (e) => 'data-menu' in e.attrs || hasClass(e, 'menu-link')), ...find(dom, (e) => hasClass(e, 'menu-links')).flatMap((nav) => find(nav, isButton))]);
  return { rows: descendants(dom).filter((e) => rows.has(e) && !isAction(e)), actions: find(dom, isAction).map((e) => e.attrs['data-action']), hosts };
});
const sheet = (m: (typeof MODES)[number], lang: 'en' | 'he' = 'en') => sheetRows(m, lang).rows.map((e) => keyOf(e, 'data-menu'));
/** Each menu-sheet row's name as the sheet writes it. */
const sheetNames = (m: (typeof MODES)[number], lang: 'en' | 'he') =>
  Object.fromEntries(sheetRows(m, lang).rows.map((e) => [keyOf(e, 'data-menu'), find(e, (x) => hasClass(x, 'ml-text')).map(textOf).join('')]));
/** Each side-menu sub-item's name as the side menu writes it (its badge, if any, is a child element). */
const sideNames = (m: (typeof MODES)[number], route: string, lang: 'en' | 'he') =>
  Object.fromEntries(find(sidebar(m, route, lang), (e) => hasClass(e, 'sn-sub')).flatMap((sub) => find(sub, isButton)).map((e) => [keyOf(e, 'data-nav'), e.text]));
const LANGS = ['en', 'he'] as const;
const name = (m: (typeof MODES)[number]) => `${m.course}${m.examPrep ? ' exam-prep' : ''} jazz:${m.jazz}`;

// Every course × mode × language × learner is rendered (about 30 ms a render): roomier than the 30 s default when the
// whole suite runs in parallel.
describe('side menu ⇄ in-screen menus (navRegistry.ts)', { timeout: 120_000 }, () => {
  it('Practice: the side menu lists exactly the cards the Practice page shows, in its order (fresh and practised)', () => {
    for (const m of MODES)
      for (const lang of LANGS)
        for (const [who, progress] of LEARNERS) {
          const p = practice(m, lang, progress());
          const at = `${name(m)} ${lang} ${who}`;
          expect(p.places.length, at).toBeGreaterThan(0);
          expect(sideChildren(m, 'arcade', lang), at).toEqual(p.places);
          expect(sideChildren(m, 'tuner', lang), at).toEqual(p.tools);
          expect(p.elsewhere, `${at}: a card outside the places grid and the tools strip`).toEqual([]);
        }
    expect(sideChildren(MODES[0], 'insights')).toContain('recordings'); // the title row's recordings link
  });
  it('every card, tool and menu row opens its own screen (a recording opener)', () => {
    for (const m of MODES) {
      for (const [who, progress] of LEARNERS) {
        const p = practice(m, 'en', progress());
        const tiles = p.hosts.filter((h) => h.cls.includes('c2-place') || h.cls.includes('c2-tool') || 'data-hub' in h.props);
        expect(tiles.length, `${name(m)} ${who}`).toBe(p.places.length + p.tools.length);
        for (const h of tiles) {
          const key = String(h.props['data-hub']);
          const id = h.cls.includes('c2-place') ? (ROW_TO_ID[key] ?? key) : key;
          // the games card opens the games list on the page itself
          expect(opened(h), `${name(m)} ${who}: the "${key}" card`).toEqual(id === 'gamelist' ? [] : [id]);
        }
      }
      const rows = sheetRows(m).hosts.filter((h) => ('data-menu' in h.props || h.cls.includes('menu-link')) && !('data-action' in h.props));
      expect(rows.map((h) => String(h.props['data-menu'])), name(m)).toEqual(sheet(m));
      for (const h of rows) expect(opened(h), `${name(m)}: menu row ${String(h.props['data-menu'])}`).toEqual([h.props['data-menu']]);
      for (const route of ['arcade', 'tuner', 'diagnostics', 'insights']) {
        const subs = sideRender(m, route).hosts.filter((h) => h.cls.includes('sn-subitem'));
        expect(subs.length, `${name(m)} ${route}`).toBe(sideChildren(m, route).length);
        for (const h of subs) expect(opened(h), `${name(m)}: side item ${String(h.props['data-nav'])}`).toEqual([h.props['data-nav']]);
      }
    }
  });
  it('Tools: the side menu, the Practice tools strip and the menu sheet list the same tools, in both languages', () => {
    for (const m of MODES)
      for (const lang of LANGS) {
        const p = practice(m, lang);
        const side = sideChildren(m, 'tuner', lang);
        expect(side, `${name(m)} ${lang}`).toEqual(p.tools);
        const sh = sheet(m, lang);
        expect(sh.filter((id) => side.includes(id)), `${name(m)} ${lang}`).toEqual(side);
        expect(side, `${name(m)} ${lang}`).toEqual(practiceTools({ course: m.course, examPrep: m.examPrep, jazz: m.jazz }).map((e) => e.id));
      }
  });
  it('a tool carries the same name on the side menu, the Practice strip and the menu sheet, in both languages', () => {
    for (const m of MODES)
      for (const lang of LANGS) {
        const side = sideNames(m, 'tuner', lang);
        const strip = practice(m, lang).toolNames;
        const sh = sheetNames(m, lang);
        for (const e of practiceTools({ course: m.course, examPrep: m.examPrep, jazz: m.jazz })) {
          const at = `${name(m)} ${lang} ${e.id}`;
          expect(side[e.id], at).toBe(e.label[lang]);
          expect(sh[e.id], at).toBe(e.label[lang]);
          expect(strip[e.id], at).toBe((e.short ?? e.label)[lang]);
        }
        // check yourself and you: the sheet and the side menu agree too
        const rest = { ...sideNames(m, 'diagnostics', lang), ...Object.fromEntries(sideHeadNames(m, lang)) };
        for (const e of [...CHECK_LINKS, ...YOU_LINKS]) if (e.id in rest) expect(sh[e.id], `${name(m)} ${lang} ${e.id}`).toBe(e.label[lang]);
      }
  });
  it('the menu sheet holds nothing the side menu lacks (tools, check yourself, you), in both languages', () => {
    for (const m of MODES)
      for (const lang of LANGS) {
        const reach = new Set([...sideHeads(m), ...sideChildren(m, 'tuner', lang), ...sideChildren(m, 'diagnostics', lang), ...sideChildren(m, 'insights', lang), ...sideChildren(m, 'arcade', lang)]);
        const sh = sheet(m, lang);
        for (const id of sh) expect(reach.has(id), `${name(m)} ${lang}: menu sheet "${id}" is not in the side menu`).toBe(true);
        expect(sh, `${name(m)} ${lang}`).toEqual(sheet(m, 'en'));
        expect(sideChildren(m, 'diagnostics', lang), name(m)).toEqual(CHECK_LINKS.map((e) => e.id));
        for (const e of YOU_LINKS) expect(reach.has(e.id), e.id).toBe(true);
        // action rows (Report a problem): the sheet and the side menu hold the same ones
        expect(sheetRows(m, lang).actions, `${name(m)} ${lang} actions`).toEqual(sideActions(m));
      }
  });
  it('Progress: the side menu lists the Progress page links, in their order; App renders them from the registry', () => {
    for (const m of MODES) expect(sideChildren(m, 'insights'), name(m)).toEqual(PROGRESS_LINKS.map((e) => e.id));
    const app = readFileSync(join(__dirname, '..', 'src', 'ui', 'App.tsx'), 'utf8');
    expect(app).toMatch(/links=\{[\s\S]{0,400}PROGRESS_LINKS\.map\(/);
    expect(app).toMatch(/const progressLink: Record<ProgressLinkId, ReactNode>/);
  });
  it('App hands every menu the one opener (review round 3: a menu given its own go() would open another screen)', () => {
    const app = readFileSync(join(__dirname, '..', 'src', 'ui', 'App.tsx'), 'utf8');
    const count = (re: RegExp) => [...app.matchAll(re)].length;
    // the opener itself ends by routing through the registry, for the course the menus were built from
    expect(app).toMatch(/const sideNav = \(id: NavId\) => \{[\s\S]{0,3000}?\n    go\(navRoute\(id, courseCtx\.active\) as Route\);\r?\n  \};/);
    // the side menu, the Practice cards and tools, the palette and the menu sheet, each exactly once
    expect(count(/<Sidebar\b/g), 'one Sidebar').toBe(1);
    expect(count(/\bonNav=\{/g), 'every onNav= prop').toBe(1);
    expect(count(/\bonNav=\{sideNav\}/g), 'Sidebar onNav={sideNav}').toBe(1);
    expect(count(/<PlayScreen\b/g), 'one PlayScreen').toBe(1);
    expect(count(/\bhub=\{/g), 'every hub= prop').toBe(1);
    expect(count(/\bhub=\{sideNav\}/g), 'PlayScreen hub={sideNav}').toBe(1);
    expect(count(/<MenuSheet\b/g), 'one MenuSheet').toBe(1);
    expect(app).toMatch(/<CommandPalette\b[^>]*?\bonPick=\{onPalette\}/);
    expect(app).toMatch(/const onPalette = \(h: PaletteHit\) => \{\r?\n    if \(h\.kind === 'nav'\) return sideNav\(h\.id\);/);
    expect(app).toMatch(/onNavigate=\{\(id\) => \{\r?\n\s*setMenuOpen\(false\);\r?\n\s*sideNav\(id\);\r?\n\s*\}\}/);
    expect(count(/\bonNavigate=\{/g), 'every onNavigate= prop').toBe(1);
    // the Progress links: diary, insights and the log by the opener; recordings is a link to the opener's route
    const links = app.slice(app.indexOf('const progressLink: Record<ProgressLinkId, ReactNode>'), app.indexOf('const sideNav = '));
    for (const e of PROGRESS_LINKS)
      if (e.id === 'recordings') expect(links).toMatch(/recordings: <RecordingsEntryCard /);
      else expect(links, e.id).toMatch(new RegExp(`${e.id}: [\\s\\S]*?sideNav\\('${e.id}'\\)`));
    expect(links).not.toMatch(/\bgo\(|setLogOpen\(/);
    const rec = readFileSync(join(__dirname, '..', 'src', 'ui', 'Recordings.tsx'), 'utf8');
    expect(rec).toContain(`href="#/${navRoute('recordings', COURSE_IDS[0])}" data-open-recordings="progress"`);
  });
  it('the owner\'s case: the classical library is on the side menu exactly where Practice shows it', () => {
    // IA 2026-12-07: the classical library is Repertoire's Classical tab (RepTabs.tsx), no longer a place of its own —
    // neither the page nor the side menu lists it, and the courses with the tab keep it in COURSE_NAV
    for (const m of MODES) {
      const onPage = practice(m).places.includes('classical');
      expect(sideChildren(m, 'arcade').includes('classical'), name(m)).toBe(onPage);
      expect(onPage, name(m)).toBe(COURSE_NAV[m.course].extras.includes('classical'));
      if (COURSE_NAV[m.course].classicalTab) expect(practice(m).places, name(m)).toContain('repertoire');
    }
    expect(COURSE_IDS.filter((c) => COURSE_NAV[c].classicalTab).length).toBeGreaterThan(0);
  });
  it('the kit hides the tuner and the drone everywhere it hides them on Practice', () => {
    for (const m of MODES) {
      const has = (id: string) => COURSE_NAV[m.course].tools.includes(id as never);
      expect(practice(m).tools.includes('tuner'), name(m)).toBe(has('tuner'));
      expect(sideChildren(m, 'tuner').includes('tuner'), name(m)).toBe(has('tuner'));
      for (const lang of LANGS) expect(sheet(m, lang).includes('drone'), `${name(m)} ${lang}`).toBe(has('drone'));
    }
  });
  it('a card and its menu item carry the same name, in both languages', () => {
    for (const m of MODES)
      for (const lang of ['en', 'he'] as const) {
        const html = sideRender(m, 'arcade', lang).html;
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
    expect(count(src('Arcade.tsx'), /\bc2-place\b(?!-)/g), 'c2-place in Arcade.tsx').toBe(1);
    expect(count(src('Arcade.tsx'), /\bc2-tool\b(?!-)/g), 'c2-tool in Arcade.tsx').toBe(1);
    expect(count(src('Menu.tsx'), /data-menu=/g), 'data-menu= in Menu.tsx').toBe(1);
    // plus one per action row (data-action: Report a problem), which opens a sheet and is checked against the side menu above
    expect(count(src('Menu.tsx'), /\bmenu-link\b(?!-)/g), 'menu-link in Menu.tsx').toBe(1 + count(src('Menu.tsx'), /data-action=/g));
    // the old literal lists (Sidebar TOOLS / PLACE_NAV, PlayScreen's tools array, the menu sheet's rows, the palette NAV)
    expect(src('Sidebar.tsx')).not.toMatch(/PLACE_NAV|TOOLS_GUITAR|TOOLS_KEYS|children: \[/);
    expect(src('Arcade.tsx')).not.toMatch(/\['tuner', 'chordfinder'/);
    expect(src('Menu.tsx')).not.toMatch(/\['tuner', 'tuner'/);
    expect(src('CommandPalette.tsx')).not.toMatch(/const NAV: /);
  });
});
