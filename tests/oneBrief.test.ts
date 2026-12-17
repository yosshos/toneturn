// ONE-ENGINE-AUDIT item 4 (owner rule: every exercise opens with a short brief page): ONE brief mechanism. TaskBrief
// (src/ui/TaskBrief.tsx + src/engine/drills/taskBrief.ts) is the only brief; the session frame's entry has no gate of its
// own (it arms a MIDI Start with TaskBrief's BRIEF_ARM_MS through the shared useAnyNote); every game's setup page shows the
// game's TaskBrief (what it is, how it is graded, the legend of its marks) through the one cover (GameCover CoverHero), so a
// game cannot start without one. This is a sweep: a new game screen that draws its own cover, or a new gate component,
// fails here.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { createElement, createRef } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { EXTRA_WHAT, GAME_BRIEF_IDS, gameBriefOf } from '../src/engine/gameBrief';
import { GAMES2 } from '../src/ui/Arcade';
import { CoverHero } from '../src/ui/GameCover';
import { BriefCard } from '../src/ui/TaskBrief';
import { TAKES_PER_RUN } from '../src/engine/instGames';
import { DRUM_GAME_ROUNDS } from '../src/engine/drumGames';
import { B_LAPS, B_LIVES } from '../src/engine/beginnerRun';
import { HOLD_LIVES } from '../src/engine/holdNote';
import { WP_LIVES } from '../src/engine/whichPair';
import { MIRROR_LIVES } from '../src/engine/mirrorGame';
import { JUMP_LIVES } from '../src/engine/thirdJump';
import { RC_LIVES } from '../src/engine/runCatcher';
import { RIFF_LIVES } from '../src/engine/riffEcho';
import { START_LIVES as FLIGHT_LIVES } from '../src/engine/flight';
import { START_LIVES as REHARM_LIVES } from '../src/engine/reharmSpot';
import { START_LIVES as RUSH_LIVES, ROUNDS as RUSH_ROUNDS } from '../src/engine/rush';
import { ROUNDS as TUNE_ROUNDS } from '../src/engine/nameTune';
import { ROUNDS as TUNEUP_ROUNDS } from '../src/engine/tuneUp';
import { PEAK_ROUNDS } from '../src/engine/peakHunter';
import { GROOVE_ROUNDS } from '../src/engine/nameGroove';

const src = (f: string) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
const files = (dir: string): string[] => readdirSync(dir).flatMap((n) => (statSync(join(dir, n)).isDirectory() ? files(join(dir, n)) : /\.tsx?$/.test(n) ? [join(dir, n).replace(/\\/g, '/')] : []));
const EMOJI = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B50}\u{2705}\u{274C}]/u;

const GAME_IDS = [...GAMES2.map((g) => g.id).filter((id) => id !== 'drills'), ...Object.keys(EXTRA_WHAT)];
const whatOf = (id: string) => {
  const g = GAMES2.find((x) => x.id === id);
  return g ? { en: g.en[1], he: g.he[1] } : EXTRA_WHAT[id];
};

describe('every game has a brief (the cover mounts it)', () => {
  it('each game id (GAMES2 but the Drills tile, plus the extra covers) has a TaskBrief in both languages', () => {
    for (const id of GAME_IDS) {
      const b = gameBriefOf(id, whatOf(id));
      expect(b, id).not.toBeNull();
      expect(b!.kind).toBe(`game:${id}`);
      for (const lang of ['en', 'he'] as const) {
        expect(b!.what[lang].length, `${id} what ${lang}`).toBeGreaterThan(8);
        expect(b!.how[lang].length, `${id} how ${lang}`).toBeGreaterThan(8);
      }
    }
    // no brief for an id that is not a game
    expect(GAME_BRIEF_IDS.filter((id) => !GAME_IDS.includes(id))).toEqual([]);
  });

  it('short, no emoji, no discouraging zero; a Hebrew line says רמה for level and never דרגה', () => {
    for (const id of GAME_IDS) {
      const b = gameBriefOf(id, whatOf(id))!;
      for (const lang of ['en', 'he'] as const) {
        const lines = [b.what[lang], b.how[lang], b.legend?.[lang] ?? ''];
        for (const l of lines) {
          expect(EMOJI.test(l), `${id} ${lang}: ${l}`).toBe(false);
          expect(/(^|[\s(])0 (right|clean|correct)/i.test(l), `${id} zero`).toBe(false);
        }
        expect(b.how[lang].length, `${id} how ${lang} fits a brief line`).toBeLessThanOrEqual(112);
        expect(b.legend?.[lang].length ?? 0, `${id} legend ${lang}`).toBeLessThanOrEqual(100);
      }
      expect(/דרגה/.test(b.how.he + b.what.he + (b.legend?.he ?? '')), `${id} he level word`).toBe(false);
      // the grading and legend lines the brief adds are plain Hebrew (the goal line's names go through BidiText)
      expect(/[A-Za-z]/.test(b.how.he + (b.legend?.he ?? '')), `${id} he has Latin letters in how / legend`).toBe(false);
    }
  });

  it('the numbers in a brief are the engine constants, never copies', () => {
    const lives3 = [HOLD_LIVES, WP_LIVES, MIRROR_LIVES, JUMP_LIVES, RC_LIVES, RIFF_LIVES, FLIGHT_LIVES, REHARM_LIVES, RUSH_LIVES, B_LIVES];
    expect(lives3.every((n) => n === 3)).toBe(true);
    const text = (id: string) => gameBriefOf(id, whatOf(id))!.how.en;
    for (const id of ['holdnote', 'whichpair', 'mirror', 'thirdjump', 'runcatcher', 'flight', 'reharm', 'rush-voicing', 'elevator', 'whichbrother', 'bordercontrol']) expect(text(id), id).toMatch(/^Three lives/);
    expect(text('riffecho')).toMatch(/three lives/);
    // a game whose goal line already says its count does not say it twice: the count is on one of the two lines
    const said = (id: string) => `${gameBriefOf(id, whatOf(id))!.what.en} ${text(id)}`;
    expect(said('rush-progression')).toMatch(/Three lives/);
    expect(said('rush-standard')).toMatch(new RegExp(`${RUSH_ROUNDS} rounds`));
    expect(said('namegroove')).toMatch(new RegExp(`${GROOVE_ROUNDS} rounds`));
    expect(text('nametune')).toMatch(new RegExp(`^${TUNE_ROUNDS} rounds`));
    expect(text('tuneup')).toMatch(new RegExp(`^${TUNEUP_ROUNDS} rounds`));
    expect(text('peakhunter')).toMatch(new RegExp(`^${PEAK_ROUNDS} rounds`));
    for (const id of ['land', 'groove-echo', 'odd-echo', 'time-lock', 'ghost-control', 'rudiment-rush']) expect(text(id), id).toMatch(new RegExp(`^${DRUM_GAME_ROUNDS} rounds`));
    for (const id of ['staffrunner', 'rootcatch', 'strumchange', 'rebound', 'singback']) expect(text(id), id).toMatch(new RegExp(`^${B_LAPS} laps, ${B_LIVES} lives`));
    for (const [id, n] of Object.entries(TAKES_PER_RUN)) expect(text(id), id).toMatch(new RegExp(`^${n} `));
  });

  it('the take games on the shared take path and the board with marks carry the legend of their marks', () => {
    for (const id of Object.keys(TAKES_PER_RUN)) expect(gameBriefOf(id, whatOf(id))!.legend, id).toBeDefined();
    expect(gameBriefOf('highway', whatOf('highway'))!.legend).toBeDefined();
  });
});

describe('the cover mounts the one TaskBrief on every game setup page', () => {
  const html = (id: string, lang: 'en' | 'he') => {
    const g = GAMES2.find((x) => x.id === id);
    const title = g ? g.en[0] : id;
    return renderToStaticMarkup(createElement(CoverHero, { title, game: id, pinned: id, lang, frameRef: createRef<HTMLElement>() }));
  };
  it('renders a task-brief card with the goal line and the grading line, in both languages, with no "starts on Ready" line', () => {
    for (const id of GAME_IDS) {
      for (const lang of ['en', 'he'] as const) {
        const h = html(id, lang);
        expect(h, `${id} ${lang}`).toContain('data-task-brief');
        expect(h, `${id} ${lang}`).toContain('tb-what');
        expect(h, `${id} ${lang}`).toContain('tb-how');
        expect(h, `${id} ${lang} bare`).not.toContain('tb-when');
      }
    }
  });
  it('a legend line shows where the brief has one', () => {
    expect(html('walkchanges', 'en')).toContain('data-tb-legend');
    expect(html('rush-chord', 'en')).not.toContain('data-tb-legend');
  });
  it('the card used by drills, rubato and the drum games is the same BriefCard (a bare one differs only in its last line)', () => {
    const b = gameBriefOf('rush-chord', whatOf('rush-chord'))!;
    const full = renderToStaticMarkup(createElement(BriefCard, { brief: b, lang: 'en' }));
    const bare = renderToStaticMarkup(createElement(BriefCard, { brief: b, lang: 'en', bare: true }));
    expect(full).toContain('tb-when');
    expect(bare).not.toContain('tb-when');
    expect(full.replace(/<p class="tb-when">[\s\S]*?<\/p>/, '')).toBe(bare);
  });
});

describe('sweep: one brief, one gate', () => {
  const ui = files('src/ui');
  /** The games mounted from App (the arrays of game ids mapped to `<Game key={g} ...>`). */
  const mounted = [...src('src/ui/App.tsx').matchAll(/<([A-Z]\w+) key=\{g\}/g)].map((m) => m[1]);
  const lazy = src('src/ui/lazyScreens.ts');
  /** The file of a screen: its own export, or (a lazy screen) the module its loader imports. */
  const fileOf = (name: string) => {
    const own = ui.find((f) => f !== 'src/ui/lazyScreens.ts' && new RegExp(`export (function|const) ${name}\\b`).test(src(f)));
    if (own) return own;
    const loader = lazy.match(new RegExp(`export const ${name} = lazyNamed\\((\\w+),`))?.[1];
    const mod = loader && lazy.match(new RegExp(`const ${loader} = \\(\\) => import\\('\\./(\\w+)'\\)`))?.[1];
    return mod ? `src/ui/${mod}.tsx` : undefined;
  };
  const SHELLS = /\b(TakeShell|BeginnerShell|CaseShell)\b/;

  it('every game screen mounted by the router draws the shared cover (G2Head) or a shell that does', () => {
    expect(mounted.length).toBeGreaterThan(38);
    const bad: string[] = [];
    for (const name of new Set(mounted)) {
      const f = fileOf(name);
      if (!f) {
        bad.push(`${name}: no file`);
        continue;
      }
      const s = src(f);
      if (!/\bG2Head\b/.test(s) && !SHELLS.test(s)) bad.push(`${name} (${f})`);
    }
    expect(bad).toEqual([]);
    for (const shell of ['TakeShell', 'BeginnerShell', 'CaseShell']) expect(src(`src/ui/${shell}.tsx`), shell).toMatch(/<G2Head\b/);
  });

  it('G2Head mounts CoverHero, and CoverHero mounts the game brief through the one BriefCard', () => {
    expect(src('src/ui/Flight.tsx')).toMatch(/<CoverHero\b/);
    const cover = src('src/ui/GameCover.tsx');
    expect(cover).toMatch(/gameBriefOf\(/);
    expect(cover).toMatch(/<BriefCard\b/);
    // the old one-line goal and the second goal table are gone
    expect(cover).not.toMatch(/GAMES_TX\.goal/);
    expect(src('src/i18n/gamesText.ts')).not.toMatch(/\bgoal:/);
  });

  it('Rush names its game id for the cover (its own title table differs from GAMES2: Interval Rush / Sprint, Hebrew key-signature name)', () => {
    const rush = src('src/ui/Rush.tsx');
    expect((rush.match(/<G2Head\b[^>]*game=\{`rush-\$\{mode\}`\}/g) ?? []).length).toBe((rush.match(/<G2Head\b/g) ?? []).length);
  });

  it('no game screen draws its own cover: the cover and its goal line live in GameCover only', () => {
    const own = ui.filter((f) => f !== 'src/ui/GameCover.tsx' && /className="[^"]*\bgs-(cover|title|hero)\b/.test(src(f)));
    expect(own).toEqual([]);
  });

  it('the session frame has no gate of its own: no ENTRY_NOTE_MS, no direct MIDI listener, the shared arm delay', () => {
    const frame = src('src/ui/session/SessionFrame.tsx');
    expect(frame).not.toMatch(/ENTRY_NOTE_MS/);
    expect(frame).not.toMatch(/midi\.onNote|speech\/midi/);
    expect(frame).toMatch(/useAnyNote\([^;]*BRIEF_ARM_MS/);
    expect(files('src').filter((f) => /ENTRY_NOTE_MS/.test(src(f)))).toEqual([]);
  });

  it('BRIEF_ARM_MS is defined once (TaskBrief.tsx); no other arm delay of 2500 ms for a note start', () => {
    const defs = files('src').filter((f) => /export const BRIEF_ARM_MS\b/.test(src(f)));
    expect(defs).toEqual(['src/ui/TaskBrief.tsx']);
    const rival = ui.filter((f) => f !== 'src/ui/TaskBrief.tsx' && /useAnyNote\([^;]*\b2500\b/.test(src(f)));
    expect(rival).toEqual([]);
  });

  it('no other brief component: the brief card and line are defined in TaskBrief.tsx only', () => {
    const defs = ui.filter((f) => /export (function|const) (BriefCard|BriefLine|TaskBriefCard|BriefGate|GameBrief|ExerciseBrief|GatePage)\b/.test(src(f)));
    expect(defs).toEqual(['src/ui/TaskBrief.tsx']);
    // the round's brief is the TaskBrief round variant (same classes, same arm delay), not a second mechanism
    const round = src('src/ui/RoundBrief.tsx');
    expect(round).toMatch(/BRIEF_ARM_MS/);
    expect(round).toMatch(/className="task-brief round-brief"/);
  });
});
