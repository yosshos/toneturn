// Icon audit 2026-12-09 (owner: Improvise and Styles shared one icon on the Practice page): on one screen no two tiles
// or rows share an icon, and no two icon names draw alike. Built on the registries every screen reads its icons from;
// e2e/iconUnique.spec.ts checks the rendered screens too.
import { describe, expect, it } from 'vitest';
import { COURSE_IDS } from '../src/engine/courses';
import { ladderFamiliesFor } from '../src/engine/ladderFacts';
import { DEFAULT_DRILL_SETTINGS } from '../src/engine/drills/types';
import { VOICE_FAMILIES } from '../src/engine/voiceFamilies';
import { GAME_GLYPH, PLACE_LINE, STYLES_LINE, TAB_LINE } from '../src/ui/Arcade';
import { courseGames } from '../src/ui/courseRows';
import { LINE_ICON_SVG } from '../src/ui/LineIcon';
import { MENU_ICON } from '../src/ui/Menu';
import { CHECK_LINKS, navCtxOf, practicePlaces, practiceTools, TOOL_GROUPS } from '../src/ui/navRegistry';
import { CHROME } from '../src/ui/paper/art-chrome';
import { PAPER } from '../src/ui/paper';
import { SET_ICON } from '../src/ui/SettingsScreen';
import { FAMILY_GLYPH, GAME_STEP_GLYPH } from '../src/ui/stepGlyphs';

/** The first pair of entries that share an icon, as a readable line (null: every icon its own). */
function shared(screen: string, rows: [string, string][]): string[] {
  const by = new Map<string, string>();
  const out: string[] = [];
  for (const [row, icon] of rows) {
    const had = by.get(icon);
    if (had && had !== row) out.push(`${screen}: '${had}' and '${row}' share the icon '${icon}'`);
    else by.set(icon, row);
  }
  return out;
}
const CTXS = COURSE_IDS.flatMap((c) => [false, true].flatMap((examPrep) => [false, true].map((jazz) => navCtxOf({ active: c, examPrep, jazzOn: jazz, jazzFocus: false }))));

describe('one screen, one icon per tile or row', () => {
  it('the bottom nav', () => {
    expect(shared('tab bar', Object.entries(TAB_LINE))).toEqual([]);
  });

  it('the Practice page: every place, the Styles row and the Continue tile; the tools strip', () => {
    const bad: string[] = [];
    for (const ctx of CTXS) {
      const places = practicePlaces(ctx).map((p): [string, string] => [p.hub!, PLACE_LINE[p.hub!] ?? 'practice']);
      bad.push(...shared(`Practice (${ctx.course}${ctx.examPrep ? ', exam prep' : ''}, jazz ${ctx.jazz})`, [...places, ['styles', STYLES_LINE], ['continue', 'next']]));
      for (const p of places) expect(LINE_ICON_SVG[p[1]], `${ctx.course}: ${p[0]} → ${p[1]}`).toBeDefined();
      const tools = practiceTools(ctx).map((t): [string, string] => [t.id, t.id]);
      for (const t of tools) expect(LINE_ICON_SVG[t[1]], `tool ${t[0]}`).toBeDefined();
      bad.push(...shared(`Practice tools (${ctx.course})`, tools));
    }
    for (const g of TOOL_GROUPS) for (const t of g.tools) expect(LINE_ICON_SVG[t.id], `All tools: ${t.id}`).toBeDefined();
    expect(bad).toEqual([]);
  });

  it('the menu sheet: its tools and check-yourself rows', () => {
    const bad: string[] = [];
    for (const ctx of CTXS) {
      const rows = [...practiceTools(ctx), ...CHECK_LINKS].map((e): [string, string] => [e.id, MENU_ICON[e.id] ?? 'quaver']);
      for (const [, k] of rows) expect(CHROME[k as keyof typeof CHROME], k).toBeDefined();
      bad.push(...shared(`menu sheet (${ctx.course})`, rows));
    }
    expect(bad).toEqual([]);
  });

  it('Settings: every group its own icon', () => {
    expect(shared('Settings groups', Object.entries(SET_ICON))).toEqual([]);
    for (const k of Object.values(SET_ICON)) expect(LINE_ICON_SVG[k], k).toBeDefined();
  });

  it('the games list: no two games of a course share a symbol, and a game keeps its symbol on the path', () => {
    const bad: string[] = [];
    for (const c of COURSE_IDS) bad.push(...shared(`games (${c})`, courseGames(c, true).map((g): [string, string] => [g, GAME_GLYPH[g] ?? `missing:${g}`])));
    expect(bad).toEqual([]);
    for (const [g, k] of Object.entries(GAME_GLYPH)) {
      expect(PAPER[k], `${g} → ${k}`).toBeDefined();
      if (GAME_STEP_GLYPH[g]) expect(GAME_STEP_GLYPH[g], `${g}: games list vs path`).toBe(k);
    }
  });

  it("a course's drill families (and the voice's programs) each have their own symbol", () => {
    const bad: string[] = [];
    for (const c of COURSE_IDS) {
      if (c === 'ear' || c === 'voice') continue;
      const fams = ladderFamiliesFor(c, DEFAULT_DRILL_SETTINGS, c === 'bass' ? 'upright' : undefined);
      bad.push(...shared(`families (${c})`, fams.map((f): [string, string] => [f, FAMILY_GLYPH[f] ?? `missing:${f}`])));
    }
    bad.push(...shared('voice programs', VOICE_FAMILIES.map((f): [string, string] => [f.id, FAMILY_GLYPH[f.id] ?? 'sing'])));
    expect(bad).toEqual([]);
  });
});

describe('no two icon names draw alike', () => {
  it('the line set', () => {
    const by = new Map<string, string>();
    for (const [k, svg] of Object.entries(LINE_ICON_SVG)) {
      expect(by.get(svg), `'${k}' draws like '${by.get(svg)}'`).toBeUndefined();
      by.set(svg, k);
    }
  });
  it('the Paper chrome set', () => {
    const by = new Map<string, string>();
    for (const [k, a] of Object.entries(CHROME)) {
      const sig = JSON.stringify(a.parts);
      expect(by.get(sig), `'${k}' draws like '${by.get(sig)}'`).toBeUndefined();
      by.set(sig, k);
    }
  });
});
