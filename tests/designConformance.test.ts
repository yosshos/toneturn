// The design ratchet (owner 2026-12-20: the whole app speaks one design language from one source; a token change reaches
// every screen, games included). docs/AUDIT-DESIGN-CONFORMANCE-2026-12-20.md §4 and Stage 0.
//
// Per file under src/, outside the token source (src/tokens.css), it counts what keeps a screen off the system:
//   colour        hex / rgb() / hsl() literals: CSS lines that are not token definitions (`--x: …`), string literals in TS
//                 (art and brand files excepted, ART below)
//   radiusPx      border-radius px literals (CSS) and numeric borderRadius (inline styles)
//   fontPx        font-size / font shorthand px literals (CSS) and numeric fontSize
//   spacePx       margin / padding / gap px literals (CSS) and numeric margin / padding / gap
//   legacyClass   the legacy control classes inside className (btn, take-btn, icon-btn, ctl-btn, pill, answer, chip,
//                 sheet-backdrop) plus the retired card classes anywhere in a screen's code (folded in from the old
//                 tests/retiredClasses.test.ts)
//   rawControl    raw <button> / <input> / <select> in .tsx outside src/ui/kit (the kit owns them)
//   inlineColour  style={{ … }} objects that set a colour property
//   cssFile       every stylesheet (1 each): a new .css file fails (ceiling 0); a deleted one lowers its ceiling
//   ownRenderer   own staff / keyboard / neck drawing outside the shared renderers (SHARED_RENDERERS): an <svg> named
//                 clef / staff / stave / fret / neck / keys / keyboard / piano, a box named …neck / fretboard / keyboard /
//                 keys / key-row, a black-key pitch-class set, a VexFlow construction
// Every count must EQUAL its file's ceiling in tests/fixtures/designCeilings.json (a file not listed: 0, so a new file
// starts at zero). Above = fail. Below = a stale ceiling: fail off CI (lower it: DESIGN_CEILINGS_WRITE=1, which only
// lowers), a warning in CI. One-way against main: no ceiling may rise above the copy origin/main has (in CI: main before
// the push, else HEAD~1) unless RAISES lists it with a reason; a ratchet main lacks needs NEW_RATCHETS. Until main has
// the fixture at all, the check is equality only (a warning says so).
// MIGRATED files hold zero in every ratchet; the migration stages append to it.

import { execSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = join(__dirname, '..');
const SRC = join(ROOT, 'src');
const FIXTURE_REL = 'tests/fixtures/designCeilings.json';
const FIXTURE = join(ROOT, FIXTURE_REL);
const CI = !!process.env.CI;

/** The one token source: exempt from every count. */
const TOKEN_SOURCES = new Set(['src/tokens.css']);
/** The kit: where raw controls belong (exempt from rawControl only; its colour and px are counted like any file). */
const KIT = /^src\/ui\/kit\//;
/** Art and brand drawings whose colours are the art itself (colour in TS only; their CSS is counted). */
const ART = /^src\/ui\/(brand|paper|studio|dev)\/|^src\/ui\/(themes\.ts|kit\/charts\/palette\.ts|Glyph\.tsx|Toni[A-Za-z]*\.tsx|TrioArt\.tsx|BadgeDisc\.tsx|LevelMark\.tsx|ShareCards\.tsx)$/;
/** The shared renderers (one per concern): the staff (ScoreView; NoteViews keeps the guitar tab, the not-yet-moved
 *  exception tests/oneStaffRenderer.test.ts allows), the keyboard and neck (Instrument: Piano, KeysPad, Neck), the keys diagram
 *  (KeysDiagram), the sung line (SungStaff) and the VexFlow loader. */
export const SHARED_RENDERERS = ['src/ui/ScoreView.tsx', 'src/ui/NoteViews.tsx', 'src/ui/Instrument.tsx', 'src/ui/KeysDiagram.tsx', 'src/ui/SungStaff.tsx', 'src/ui/vexflowLoad.ts'];
/** Files on the system: zero in every ratchet (the kit's Stage 0 pieces and their gallery first). */
export const MIGRATED = ['src/ui/kit/exercise.tsx', 'src/ui/dev/KitGallery.tsx', 'src/ui/Workout.tsx', 'src/ui/handoff.tsx', 'src/ui/RepPicker.tsx', 'src/ui/TodayExtras.tsx', 'src/ui/session/WorkoutDebrief.tsx', 'src/ui/RubatoTake.tsx', 'src/ui/ExprTake.tsx', 'src/ui/LatencyCalibrate.tsx', 'src/ui/Drills.tsx', 'src/ui/DrillTake.tsx', 'src/ui/TakeReview.tsx', 'src/ui/ChartTake.tsx', 'src/ui/TakeShell.tsx', 'src/ui/OwnFingering.tsx', 'src/ui/OwnTempo.tsx', 'src/ui/Lesson.tsx', 'src/ui/MiniLesson.tsx', 'src/ui/HearDrill.tsx', 'src/ui/HearPlay.tsx', 'src/ui/EarVocab.tsx', 'src/ui/LessonGate.tsx', 'src/ui/Learned.tsx'];
/** The design pass's screens (the old retiredClasses MIGRATED list): no retired card class, ever. */
const NO_RETIRED = ['src/ui/kit/index.tsx', 'src/ui/CoachTilt.tsx', 'src/ui/kit/charts/Columns.tsx', 'src/ui/kit/charts/Line.tsx', 'src/ui/ProgressOverview.tsx', 'src/ui/ProgressTime.tsx', 'src/ui/SkillMap.tsx', 'src/ui/MeScreen.tsx', 'src/ui/SettingsScreen.tsx', 'src/ui/Diagnostics.tsx', 'src/ui/DeviceCard.tsx', 'src/ui/SoundQuality.tsx'];

/** Reviewed raises above main's ceilings (empty: none). */
const RAISES: { ratchet: string; file: string; to: number; why: string }[] = [];
/** Reviewed new ratchets main does not have yet (stale once main has them). */
const NEW_RATCHETS: { ratchet: string; why: string }[] = [];
/** Reviewed changes of a ratchet's counting rule (its id) against main (stale once main has the new id). */
const PATTERN_CHANGES: { ratchet: string; why: string }[] = [];

export const RETIRED = ['set-card', 'pt-card', 'tc-card', 'ov-card', 'ps-tile', 'pgt-tile', 'diag-card', 'ss-ic'] as const;
export const LEGACY = ['btn', 'take-btn', 'icon-btn', 'ctl-btn', 'pill', 'answer', 'chip', 'sheet-backdrop'] as const;
const MEGA = /\bbtn\b[^"'`\n]*\bmega\b|\bmega\b[^"'`\n]*\bbtn\b/g;

// ───────── source text ─────────

const walk = (dir: string): string[] => readdirSync(dir).flatMap((n) => {
  const p = join(dir, n);
  return statSync(p).isDirectory() ? walk(p) : /\.(css|tsx?)$/.test(n) && !/\.d\.ts$/.test(n) ? [p] : [];
});
const relOf = (p: string) => relative(ROOT, p).replace(/\\/g, '/');
/** Code only: comments may name a class or a colour (a screen's history). */
const stripCss = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '');
const stripTs = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');
const count = (s: string, re: RegExp) => (s.match(re) ?? []).length;

/** The text after `at` up to its balanced closing brace (at = index of the opening '{'). */
const balanced = (s: string, at: number): string => {
  let d = 0;
  for (let i = at; i < s.length; i++) {
    if (s[i] === '{') d++;
    else if (s[i] === '}' && --d === 0) return s.slice(at + 1, i);
  }
  return s.slice(at + 1);
};
/** Every className value: the "…" literal, or the string literals inside the {…} expression. */
const classStrings = (s: string): string[] => {
  const out: string[] = [];
  for (const m of s.matchAll(/className=(["{])/g)) {
    const at = m.index! + m[0].length - 1;
    if (m[1] === '"') out.push(s.slice(at + 1, s.indexOf('"', at + 1)));
    else {
      // a template's static parts, then every quoted literal (also those inside its ${…})
      const expr = balanced(s, at);
      for (const t of expr.matchAll(/`([^`]*)`/g)) out.push(t[1].replace(/\$\{[^}]*\}/g, ' '));
      const inner = expr.replace(/`[^`]*`/g, (t) => [...t.matchAll(/\$\{([^}]*)\}/g)].map((m) => m[1]).join(' '));
      for (const lit of inner.matchAll(/'([^'\n]*)'|"([^"\n]*)"/g)) out.push(lit[1] ?? lit[2] ?? '');
    }
  }
  return out;
};
const word = (w: string) => new RegExp(`(?<![\\w-])${w}(?![\\w-])`, 'g');

// ───────── the ratchets ─────────

type Kind = 'css' | 'ts';
interface Ratchet { id: string; count: (code: string, kind: Kind, rel: string) => number }
// (an IMSLP edition number, `IMSLP #856415` or `edition #856415` in the library's source credits, is not a colour)
const HEX = /(?<!(?:IMSLP|edition) )#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})(?![\w-])/g;
const FN = /\b(?:rgba?|hsla?)\(/g;
const PX = '(?<![\\w.-])(?:[1-9]\\d*(?:\\.\\d+)?|0?\\.\\d*[1-9]\\d*)px';
const RENDER_SVG = /<svg\b(?:[^>]|=>)*?\b(?:className|id)=\{?["'`][^"'`]*\b(?:clef|staff|stave|fret|fretboard|neck|keys|keyboard|piano)\b/g;
const RENDER_BOX = /<(?:div|span|ol|ul)\b(?:[^>]|=>)*?\bclassName=\{?["'`][^"'`]*?(?<![\w-])(?:[a-z0-9]+-)*(?:neck|fretboard|keyboard|keys|key-row)(?![\w-])/g;
const BLACK_SET = /[[(]\s*1,\s*3,\s*6,\s*8,\s*10\s*[\])]/g;
const VF_NEW = /new\s+VF\.(?:Renderer|Stave|TabStave)\s*\(/g;
const COLOUR_PROPS = /\b(?:color|background|backgroundColor|borderColor|borderTopColor|borderBottomColor|outlineColor|fill|stroke|accentColor|caretColor)\s*:/;

export const RATCHETS: Record<string, Ratchet> = {
  colour: {
    id: 'v1: css non-token lines hex|rgb(|hsl(; ts string hex|rgb(|hsl( outside ART',
    count: (c, k, rel) => {
      if (k === 'css') return c.split(/\r?\n/).filter((l) => !/^\s*--[\w-]+\s*:/.test(l)).reduce((n, l) => n + count(l, HEX) + count(l, FN), 0);
      if (ART.test(rel)) return 0;
      let n = 0;
      for (const lit of c.matchAll(/'([^'\n]*)'|"([^"\n]*)"|`([^`]*)`/g)) { const t = lit[1] ?? lit[2] ?? lit[3] ?? ''; n += count(t, HEX) + count(t, FN); }
      return n;
    },
  },
  radiusPx: {
    id: 'v1: border-*radius px | borderRadius: number',
    count: (c, k) => (k === 'css' ? count(c, new RegExp(`border(?:-[a-z]+)*-radius\\s*:[^;}]*?${PX}`, 'g')) : count(c, /\bborderRadius\s*:\s*['"`]?\d/g)),
  },
  fontPx: {
    id: 'v1: font-size|font px | fontSize: number',
    count: (c, k) => (k === 'css' ? count(c, new RegExp(`(?<![\\w-])font(?:-size)?\\s*:[^;}]*?${PX}`, 'g')) : count(c, /\bfontSize\s*:\s*['"`]?\d/g)),
  },
  spacePx: {
    id: 'v1: margin|padding|gap(-*) px | margin|padding|gap*: non-zero number',
    count: (c, k) => (k === 'css' ? count(c, new RegExp(`(?<![\\w-])(?:margin|padding|gap|row-gap|column-gap)(?:-[a-z]+)*\\s*:[^;}]*?${PX}`, 'g')) : count(c, /\b(?:margin|padding|gap|rowGap|columnGap)(?:Top|Bottom|Left|Right|Inline|Block|InlineStart|InlineEnd|BlockStart|BlockEnd)?\s*:\s*['"`]?-?(?:[1-9]|0\.\d)/g)),
  },
  legacyClass: {
    id: `v1: className ${LEGACY.join('|')}; anywhere in src/ui tsx: ${RETIRED.join('|')}`,
    count: (c, k, rel) => {
      if (k !== 'ts') return 0;
      const cls = classStrings(c).join(' ');
      let n = LEGACY.reduce((a, w) => a + count(cls, word(w)), 0);
      if (rel.startsWith('src/ui/') && rel.endsWith('.tsx')) n += RETIRED.reduce((a, w) => a + count(c, word(w)), 0);
      return n;
    },
  },
  rawControl: {
    id: 'v1: <button|<input|<select in tsx outside src/ui/kit',
    count: (c, k, rel) => (k === 'ts' && rel.endsWith('.tsx') && !KIT.test(rel) ? count(c, /<(?:button|input|select)\b/g) : 0),
  },
  inlineColour: {
    id: 'v1: style={{…}} with a colour property',
    count: (c, k) => (k === 'ts' ? [...c.matchAll(/style=\{\{/g)].filter((m) => COLOUR_PROPS.test(balanced(c, m.index! + 6))).length : 0),
  },
  cssFile: {
    id: 'v1: one per stylesheet',
    count: (_c, k) => (k === 'css' ? 1 : 0),
  },
  ownRenderer: {
    id: 'v1: src/ui outside SHARED_RENDERERS: named svg | neck/fretboard/keyboard/keys box | black-key set | new VF.*',
    count: (c, k, rel) => (k === 'ts' && rel.startsWith('src/ui/') && !SHARED_RENDERERS.includes(rel) ? count(c, RENDER_SVG) + count(c, RENDER_BOX) + count(c, BLACK_SET) + count(c, VF_NEW) : 0),
  },
};

type Counts = Record<string, Record<string, number>>;
const sortObj = <T,>(o: Record<string, T>): Record<string, T> => Object.fromEntries(Object.entries(o).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));

function crawl(): { counts: Counts; files: Map<string, string> } {
  const counts: Counts = Object.fromEntries(Object.keys(RATCHETS).map((r) => [r, {}]));
  const files = new Map<string, string>();
  for (const p of walk(SRC)) {
    const rel = relOf(p);
    if (TOKEN_SOURCES.has(rel)) continue;
    const raw = readFileSync(p, 'utf8');
    const kind: Kind = rel.endsWith('.css') ? 'css' : 'ts';
    const code = kind === 'css' ? stripCss(raw) : stripTs(raw);
    files.set(rel, code);
    for (const [name, r] of Object.entries(RATCHETS)) {
      const n = r.count(code, kind, rel);
      if (n) counts[name][rel] = n;
    }
  }
  for (const k of Object.keys(counts)) counts[k] = sortObj(counts[k]);
  return { counts, files };
}

interface CeilingsFile { patterns: Record<string, string>; ceilings: Counts }
const read = (): CeilingsFile | null => (existsSync(FIXTURE) ? (JSON.parse(readFileSync(FIXTURE, 'utf8')) as CeilingsFile) : null);
const git = (args: string) => execSync(`git ${args}`, { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] }).toString();

/** main's ceilings: in CI the copy before the push (RATCHET_BASE), else the first parent; off CI origin/main. */
function baseCeilings(): { file: CeilingsFile | null; from: string } | { error: string } {
  const show = (ref: string): CeilingsFile | null => {
    try {
      return JSON.parse(git(`show ${ref}:${FIXTURE_REL}`)) as CeilingsFile;
    } catch {
      return null;
    }
  };
  if (CI) {
    const b = process.env.RATCHET_BASE;
    const ref = b && /^[0-9a-f]{7,40}$/i.test(b) && !/^0+$/.test(b) ? b : 'HEAD~1';
    return { file: show(ref), from: ref };
  }
  try {
    git('rev-parse --verify origin/main');
  } catch {
    return { error: 'no git or no origin/main: the one-way check cannot run (fails closed outside CI)' };
  }
  return { file: show('origin/main'), from: 'origin/main' };
}

describe('design conformance (one design language from one source)', () => {
  const { counts: now, files } = crawl();
  const ids = Object.fromEntries(Object.entries(RATCHETS).map(([k, r]) => [k, r.id]));

  it('reports what is left (per ratchet, the heaviest files)', () => {
    for (const [name, by] of Object.entries(now)) {
      const tot = Object.values(by).reduce((a, b) => a + b, 0);
      const heavy = Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([f, n]) => `${f.replace(/^src\//, '')} ${n}`).join(', ');
      console.log(`[design] ${name}: ${tot} in ${Object.keys(by).length} files${heavy ? ` (heaviest: ${heavy})` : ''}`);
    }
    expect(Object.keys(now)).toEqual(Object.keys(RATCHETS));
  });

  it('every count equals its ceiling (a new file starts at zero; the ceilings only fall)', () => {
    const prev = read();
    if (process.env.DESIGN_CEILINGS_WRITE === '1' || !prev) {
      // the write only lowers: a file above its old ceiling keeps the old one (and fails below); a file the old fixture
      // did not list stays at zero (and fails below) — only the very first write seeds today's counts
      const next: Counts = {};
      for (const [name, by] of Object.entries(now)) {
        next[name] = {};
        for (const [f, n] of Object.entries(by)) {
          const old = prev?.ceilings[name]?.[f];
          const c = !prev || !prev.ceilings[name] ? n : old === undefined ? 0 : Math.min(old, n);
          if (c) next[name][f] = c;
        }
      }
      writeFileSync(FIXTURE, JSON.stringify({ patterns: ids, ceilings: next }, null, 2) + '\n');
    }
    const ceil = read()!;
    const over: string[] = [];
    const stale: string[] = [];
    for (const name of Object.keys(RATCHETS)) {
      const c = ceil.ceilings[name] ?? {};
      for (const f of new Set([...Object.keys(now[name]), ...Object.keys(c)])) {
        const n = now[name][f] ?? 0;
        const max = c[f] ?? 0;
        if (n > max) over.push(`${name} ${f}: ${n} > ${max}${max === 0 ? ' (a new file or a migrated one starts at zero: use the kit and the tokens)' : ''}`);
        else if (n < max) stale.push(`${name} ${f}: ${n} < ${max} (lower it: DESIGN_CEILINGS_WRITE=1)`);
      }
    }
    if (stale.length && CI) console.warn(`[design] stale ceilings (lower them in the next change):\n  ${stale.join('\n  ')}`);
    expect(over).toEqual([]);
    if (!CI) expect(stale).toEqual([]);
    expect(ceil.patterns).toEqual(ids);
  });

  it('one-way against main: no ceiling rises without a reviewed RAISES entry', () => {
    const base = baseCeilings();
    if ('error' in base) throw new Error(base.error);
    if (!base.file) {
      console.warn(`[design] ${base.from} has no ${FIXTURE_REL} yet: equality only until it lands`);
      return;
    }
    const b = base.file;
    const ceil = read()!;
    const errors: string[] = [];
    const staleEntries: string[] = [];
    for (const name of Object.keys(RATCHETS)) {
      if (!b.patterns[name]) {
        if (!NEW_RATCHETS.some((r) => r.ratchet === name)) errors.push(`${name}: a new ratchet (not on main): list it in NEW_RATCHETS`);
        continue;
      }
      if (b.patterns[name] !== ids[name] && !PATTERN_CHANGES.some((r) => r.ratchet === name)) errors.push(`${name}: its counting rule differs from main's: list it in PATTERN_CHANGES`);
      for (const [f, n] of Object.entries(ceil.ceilings[name] ?? {})) {
        const was = b.ceilings[name]?.[f] ?? 0;
        if (n > was && !RAISES.some((r) => r.ratchet === name && r.file === f && r.to >= n)) errors.push(`${name} ${f}: ${was} → ${n} (needs a RAISES entry)`);
      }
    }
    for (const r of RAISES) if (r.to <= (b.ceilings[r.ratchet]?.[r.file] ?? 0)) staleEntries.push(`RAISES ${r.ratchet} ${r.file}: stale (main already allows ${r.to})`);
    for (const r of NEW_RATCHETS) if (b.patterns[r.ratchet]) staleEntries.push(`NEW_RATCHETS ${r.ratchet}: stale (main has it)`);
    for (const r of PATTERN_CHANGES) if (b.patterns[r.ratchet] === ids[r.ratchet]) staleEntries.push(`PATTERN_CHANGES ${r.ratchet}: stale (main has this rule)`);
    expect(errors).toEqual([]);
    if (CI) {
      if (staleEntries.length) console.warn(`[design] ${staleEntries.join('; ')}`);
    } else expect(staleEntries).toEqual([]);
  });

  it('a MIGRATED file holds zero in every ratchet', () => {
    const left: string[] = [];
    for (const f of MIGRATED) {
      expect(files.has(f), `${f} is listed in MIGRATED but does not exist`).toBe(true);
      for (const name of Object.keys(RATCHETS)) if (now[name][f]) left.push(`${f}: ${name} ${now[name][f]}`);
    }
    expect(left).toEqual([]);
  });

  it("the kit's Stage 0 rules in kit.css use tokens only (no colour, radius, type or spacing literal)", () => {
    const css = stripCss(readFileSync(join(SRC, 'kit.css'), 'utf8'));
    const at = css.indexOf('.k-toggle');
    expect(at).toBeGreaterThan(0);
    const part = css.slice(css.lastIndexOf('\n', at));
    const lits = Object.fromEntries(['colour', 'radiusPx', 'fontPx', 'spacePx'].map((r) => [r, RATCHETS[r].count(part, 'css', 'src/kit.css')]));
    expect(lits).toEqual({ colour: 0, radiusPx: 0, fontPx: 0, spacePx: 0 });
  });

  it('the design pass screens hold no retired card class', () => {
    const left = NO_RETIRED.filter((f) => RETIRED.some((w) => count(files.get(f) ?? '', word(w))));
    expect(left).toEqual([]);
  });

  it('the token source is imported once, at the app root, right before studio.css', () => {
    const main = readFileSync(join(SRC, 'main.tsx'), 'utf8');
    expect(count(main, /import '\.\/tokens\.css';/g)).toBe(1);
    expect(main.indexOf("import './tokens.css'")).toBeLessThan(main.indexOf("import './studio.css'"));
    const elsewhere = [...files.entries()].filter(([f, c]) => f !== 'src/main.tsx' && /tokens\.css['"]/.test(c)).map(([f]) => f);
    expect(elsewhere).toEqual([]);
  });

  it('the --fs-* comments in tokens.css are the rendered px (rem x the html font-size), so a label cannot drift from the screen', () => {
    const base = readFileSync(join(SRC, 'styles.css'), 'utf8');
    const root = Number(/html,\s*body\s*\{[^}]*?font-size:\s*(\d+(?:\.\d+)?)px/.exec(base)?.[1]);
    expect(root).toBe(18);
    const tok = readFileSync(join(SRC, 'tokens.css'), 'utf8');
    const rows = [...tok.matchAll(/--fs-([\w]+):\s*([\d.]+)rem;\s*\/\*\s*([\d.]+)/g)];
    expect(rows.length).toBe(12);
    for (const [, name, rem, label] of rows) expect(Math.abs(Number(rem) * root - Number(label)), `--fs-${name}: ${rem}rem x ${root} = ${Number(rem) * root}, labelled ${label}`).toBeLessThanOrEqual(0.05 + 1e-9);
  });
  it('--radius and the --st-* names are aliases of the new tokens, defined only in tokens.css', () => {
    const tok = readFileSync(join(SRC, 'tokens.css'), 'utf8');
    for (const [k, v] of [['--radius', 'var(--radius-3xl)'], ['--st-title', 'var(--fs-title)'], ['--st-card-title', 'var(--fs-xl)'], ['--st-body', 'var(--fs-base)'], ['--st-caption', 'var(--fs-caption)']]) expect(tok, k).toContain(`${k}: ${v};`);
    const defs = [...files.entries()].filter(([f, c]) => f.endsWith('.css') && /(?:^|[\s;{])--(?:radius|st-[\w-]+)\s*:/m.test(c)).map(([f]) => f);
    expect(defs).toEqual([]);
  });
});

// 2026-12-11 (owner: the yellow button is "ugly and unrelated to the app's look"): the old `btn mega` is retired on every
// screen, exercises and games included, and no stylesheet styles it any more (from the old tests/retiredClasses.test.ts).
describe('the yellow mega button is retired everywhere', () => {
  const all = walk(SRC).map((p) => ({ rel: relOf(p), text: readFileSync(p, 'utf8') }));
  it('no screen uses it', () => {
    expect(all.filter((f) => f.rel.endsWith('.tsx') && count(stripTs(f.text), MEGA)).map((f) => f.rel)).toEqual([]);
  });
  it('no stylesheet styles it', () => {
    expect(all.filter((f) => f.rel.endsWith('.css') && /\.mega\b/.test(stripCss(f.text))).map((f) => f.rel)).toEqual([]);
  });
});

// The counters see what they claim (and skip what they must): a guard that counts nothing passes everything.
describe('the ratchet counters', () => {
  const css = (r: string, s: string) => RATCHETS[r].count(stripCss(s), 'css', 'src/x.css');
  const tsx = (r: string, s: string, rel = 'src/ui/X.tsx') => RATCHETS[r].count(stripTs(s), 'ts', rel);
  it('count literals in CSS, not token definitions, var() names or comments', () => {
    expect(css('colour', '.a { color: #fff; background: rgba(0, 0, 0, 0.1); }\n  --x: #123456;\n/* #abcdef */')).toBe(2);
    expect(css('radiusPx', '.a { border-radius: 12px; } .b { border-top-left-radius: 4px 6px; } .c { border-radius: var(--radius-lg); }')).toBe(2);
    expect(css('fontPx', '.a { font-size: 13px; font: 500 14px/1.2 var(--font); } .b { font-size: var(--fs-sm); }')).toBe(2);
    expect(css('spacePx', '.a { padding: 0 12px; margin-inline: 0; gap: 6px 14px; } .b { padding: var(--space-4); }')).toBe(2);
  });
  it('count controls, classes, inline colours and renderers in TSX', () => {
    expect(tsx('rawControl', 'const a = <button className="x" />; const b = <input />; const c = <select />;')).toBe(3);
    expect(tsx('rawControl', 'const a = <button />;', 'src/ui/kit/exercise.tsx')).toBe(0);
    expect(tsx('legacyClass', 'const a = <i className="btn primary take-btn" />; const b = <i className={`answer ${on ? \'pill\' : \'\'}`} />; const answer = 1; const c = <i className="set-card" />;')).toBe(5);
    expect(tsx('inlineColour', 'const a = <i style={{ color: "red" }} />; const b = <i style={{ width: 4, left: x }} />;')).toBe(1);
    expect(tsx('colour', "const a = '#6d28d9'; const b = 'rgb(1, 2, 3)'; const c = '#/drills';")).toBe(2);
    expect(tsx('colour', "const a = '#6d28d9';", 'src/ui/brand/Logo.tsx')).toBe(0);
    expect(tsx('ownRenderer', 'const isBlack = (m) => [1, 3, 6, 8, 10].includes(m); const n = <div className="dc-neck" />; const s = <svg className="my-staff" />;')).toBe(3);
    expect(tsx('ownRenderer', 'const isBlack = (m) => [1, 3, 6, 8, 10].includes(m);', 'src/ui/Instrument.tsx')).toBe(0);
  });
});
