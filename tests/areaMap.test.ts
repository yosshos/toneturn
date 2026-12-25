// docs/SPEC-SKILLS-FIX.md §2 (chunk K1): the one family→area map (src/engine/areaMap.ts). Its generated blocks — the 3rds
// LEVEL_HOME rows (rule 7, m18) and the identical-material level sets (rule 10) — are the census of the catalogue and fail
// here when stale (GEN_AREA_MAP=1 rewrites them). Acceptance: am2-every-family, -same-union, -rank-plan-agree (stored
// records included, M8), -thirds-mixed, -alias-once, -no-fall; K2: am2-one-map, -legacy-ids.
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { families, familyById, levelDrills, levelKeys } from '../src/engine/drills/plan';
import { DEFAULT_DRILL_SETTINGS, type FamilyId } from '../src/engine/drills/types';
import type { LevelDef } from '../src/engine/drills/generate';
import { passTwins } from '../src/engine/practice/passUnion';
import { COURSE_CONTENT } from '../src/engine/courseContent';
import { AREA_MAP, LEVEL_HOME, familyDesc, LEVEL_TWINS, areaOf, courseFamilies, keepStoredPass, legacyAreaId, primaryArea, rankAreaOf, storedPassArea, thirdsHome } from '../src/engine/areaMap';
import { AXES, axisOfFamily } from '../src/engine/axes';
import { COURSE_FAMILIES_K1 } from './fixtures/courseFamiliesK1';
import { cellAxis, loadCover, saveCover } from '../src/ui/dailyPlan';
import type { MatrixCell } from '../src/engine/drills/keyMatrix';
import { coverInAreaIds, sessionCover } from '../src/engine/dailyAllocation';
import { pickRun } from '../src/engine/practiceSession';
import type { WorkoutRun } from '../src/engine/workout2';
import { snapshotInAreaIds, type Snapshot } from '../src/engine/snapshot';
import { VOICE_FAMILIES } from '../src/engine/voiceFamilies';
import { courseAreas, instrumentExercises } from '../src/engine/progressView';
import { sourcesFromRows } from '../src/engine/axisWrite';
import type { AxisRow } from '../src/storage/axisRows';
import type { AxisPass } from '../src/engine/axisRank';
import type { CourseId } from '../src/engine/courses';
import { noFallLevels } from './fixtures/areaMapNoFall';

const ORDER = DEFAULT_DRILL_SETTINGS.keyOrder;
const INST: Partial<Record<CourseId, string>> = { keys: 'piano', guitar: 'guitar', bass: 'bass', drums: 'drums' };
const INSTRUMENT_COURSES = Object.keys(INST) as CourseId[];
const catalogue = (course: CourseId) => families(INST[course] as never);
const mod = (k: number) => ((k % 12) + 12) % 12;

// ----------------------------------------------------------------------------------------------------------- census
const ITEMS = new Map<string, Set<string>>();
function itemsIn(lv: LevelDef, key: number): Set<string> {
  const tag = `${lv.id}|${key}`;
  let s = ITEMS.get(tag);
  if (!s) {
    const one = levelKeys(lv, ORDER).map(mod).includes(key) ? [key] : [];
    s = new Set(one.length ? levelDrills({ ...lv, keys: one }, ORDER).map((d) => d.itemId) : []);
    ITEMS.set(tag, s);
  }
  return s;
}
/** Rule 10: level sets of identical material — L joins M when every item of L (in its first key) is a pass twin of an
 *  item of M; sets are the connected groups, members in catalogue order (family order, then level order). */
function levelTwinCensus(): string[][] {
  const order = new Map<string, number>();
  const parent = new Map<string, string>();
  const find = (x: string): string => {
    while (parent.get(x) !== x) x = parent.get(x)!;
    return x;
  };
  const union = (a: string, b: string) => {
    for (const x of [a, b]) if (!parent.has(x)) parent.set(x, x);
    parent.set(find(a), find(b));
  };
  for (const course of INSTRUMENT_COURSES)
    for (const f of catalogue(course))
      for (const lv of f.levels) {
        if (!order.has(lv.id)) order.set(lv.id, order.size);
        const keys = levelKeys(lv, ORDER).map(mod);
        if (!keys.length) continue;
        const own = itemsIn(lv, keys[0]);
        if (!own.size) continue;
        const cands = new Map<string, LevelDef>();
        for (const id of own) for (const t of passTwins(id)) for (const m of familyById(t.split(':')[0] as FamilyId)?.levels ?? []) if (m.id !== lv.id) cands.set(m.id, m);
        for (const m of cands.values()) if ([...own].every((id) => passTwins(id).some((t) => itemsIn(m, Number(t.split(':')[2])).has(t)))) union(lv.id, m.id);
      }
  const groups = new Map<string, string[]>();
  for (const id of parent.keys()) groups.set(find(id), [...(groups.get(find(id)) ?? []), id]);
  const ord = (id: string) => order.get(id) ?? Number.MAX_SAFE_INTEGER;
  return [...groups.values()].map((g) => g.sort((a, b) => ord(a) - ord(b))).sort((a, b) => ord(a[0]) - ord(b[0]));
}
/** Rule 7: every k-sharm / g-harm level whose every spec is a 3rds kind, in catalogue order. */
function thirdsCensus(): [string, string][] {
  const out: [string, string][] = [];
  for (const fam of ['k-sharm', 'g-harm']) for (const lv of familyById(fam as FamilyId)?.levels ?? []) {
    const home = thirdsHome(lv);
    if (home) out.push([lv.id, home]);
  }
  return out;
}

describe('areaMap: generated blocks (regenerate with GEN_AREA_MAP=1)', () => {
  it('the 3rds rows and the identical-material level sets are the census of the catalogue', { timeout: 600_000 }, () => {
    const thirds = thirdsCensus();
    const twins = levelTwinCensus();
    if (process.env.GEN_AREA_MAP) {
      const f = 'src/engine/areaMap.ts';
      let src = readFileSync(f, 'utf8');
      const gen = (tag: string, body: string) => (src = src.replace(new RegExp(`(// <generated ${tag}>)[\\s\\S]*?(\\r?\\n\\s*// </generated ${tag}>)`), `$1\n${body}$2`));
      gen('thirds', thirds.map(([a, b]) => `  ${JSON.stringify(a)}: ${JSON.stringify(b)},`).join('\n'));
      gen('twins', twins.map((g) => `  ${JSON.stringify(g)},`).join('\n'));
      writeFileSync(f, src);
      return;
    }
    expect(thirds.length).toBeGreaterThan(0);
    for (const [id, home] of thirds) expect(LEVEL_HOME[id], id).toBe(home);
    // no stale 3rds row: every generated row's level is still all-3rds
    // (owner 2026-12-23: k-sharm-7 and -8, the arpeggiated triads, are authored rows, not generated ones)
    const rows = Object.entries(LEVEL_HOME).filter(([id]) => /^(k-sharm|g-harm)-\d+$/.test(id) && !ARP_TRIADS.has(id));
    expect(rows).toEqual(thirds);
    expect(LEVEL_TWINS.map((g) => [...g])).toEqual(twins);
  });
});

// ----------------------------------------------------------------------------------------------------------- tests
/** Owner 2026-12-23: arpeggiated triads on every degree are Technique, arpeggios. */
const ARP_TRIADS = new Set(['k-sharm-7', 'k-sharm-8']);
describe('am2-every-family', () => {
  it('every family of every catalogue has exactly one area or is coverage', () => {
    for (const course of INSTRUMENT_COURSES) {
      for (const f of catalogue(course)) {
        const primary = AREA_MAP[course].filter((a) => a.families.includes(f.id)).map((a) => a.id);
        const cover = AREA_MAP[course].filter((a) => a.coverage?.includes(f.id)).map((a) => a.id);
        expect(primary.length + cover.length, `${course} ${f.id}: ${[...primary, ...cover].join(',')}`).toBe(1);
        expect(areaOf(course, f.id)).toBe([...primary, ...cover][0]);
      }
    }
    for (const f of VOICE_FAMILIES) {
      const n = AREA_MAP.voice.filter((a) => a.families.includes(f.id) || a.coverage?.includes(f.id)).length;
      expect(n, `voice ${f.id}`).toBe(1);
    }
  });
  it('no family is primary in two areas of one course; coverage never ranks', () => {
    for (const [course, list] of Object.entries(AREA_MAP) as [CourseId, (typeof AREA_MAP)['keys']][]) {
      const all = list.flatMap((a) => [...a.families, ...(a.coverage ?? [])]);
      expect(new Set(all).size, course).toBe(all.length);
      for (const a of list) for (const f of a.coverage ?? []) {
        expect(rankAreaOf(course, f)).toBeUndefined();
        expect(areaOf(course, f)).toBe(a.id);
      }
    }
    // rule 2: the families each old map missed
    expect(rankAreaOf('keys', 'k-switch')).toBe('technique');
    expect(rankAreaOf('drums', 'd-trade')).toBe('form');
    expect(rankAreaOf('keys', 'k-classic')).toBe('repertoire');
    // 2026-12-23: the approach licks are Improvisation (Vocabulary asks for them; Repertoire reads learned pieces only)
    expect(rankAreaOf('keys', 'k-keylick')).toBe('improv');
    expect(rankAreaOf('keys', 'k-gig', 'k-gig-4')).toBe('comping');
    expect(rankAreaOf('keys', 'k-tune', 'k-tune-11')).toBe('improv');
    expect(rankAreaOf('keys', 'k-classic', 'k-classic-1')).toBe('repertoire');
    for (const c of ['keys', 'guitar', 'bass'] as CourseId[]) expect([rankAreaOf(c, 'licks'), areaOf(c, 'licks')]).toEqual([undefined, 'improv']);
  });
  it('axes.ts is a thin re-export of the one table (m17: no second level table)', () => {
    expect(AXES).toBe(AREA_MAP);
    expect(axisOfFamily('keys', 'k-sharm', 'k-sharm-3')).toBe(rankAreaOf('keys', 'k-sharm', 'k-sharm-3'));
  });
});

describe('family-registry-complete (owner 2026-12-11: a new family is a one-place change)', () => {
  it('every family the generators emit (every instrument catalogue, every level spec, the voice families) has a registry row', () => {
    const COURSE_OF: Record<string, CourseId> = { piano: 'keys', organ: 'keys', guitar: 'guitar', bass: 'bass', upright: 'bass', drums: 'drums' };
    const missing = new Set<string>();
    for (const [inst, course] of Object.entries(COURSE_OF))
      for (const f of families(inst as never)) {
        if (!familyDesc(course, f.id)) missing.add(`${course} ${f.id}`);
        for (const lv of f.levels) for (const sp of lv.specs) {
          const fam = String((sp as { family?: string }).family ?? '');
          if (fam && !familyDesc(course, fam)) missing.add(`${course} ${fam} (spec of ${lv.id})`);
        }
      }
    for (const f of VOICE_FAMILIES) if (!familyDesc('voice', f.id)) missing.add(`voice ${f.id}`);
    expect([...missing]).toEqual([]);
  });
  it('the area family lists are derived from the registry (one source); every row names a real area', () => {
    for (const [course, rows] of (Object.keys(COURSE_CONTENT) as CourseId[]).map((c) => [c, COURSE_CONTENT[c].families] as const))
      for (const [f, d] of Object.entries(rows)) {
        const a = AREA_MAP[course].find((x) => x.id === d.area);
        expect(a, `${course} ${f} → ${d.area}`).toBeDefined();
        expect((d.coverage ? a!.coverage : a!.families) ?? []).toContain(f);
      }
  });
});

describe('am2-same-union', () => {
  it('courseFamilies after = before (courseSections.ts at K1, frozen) for every course', () => {
    for (const course of INSTRUMENT_COURSES) expect([...courseFamilies(course)!].sort(), course).toEqual([...COURSE_FAMILIES_K1[course as keyof typeof COURSE_FAMILIES_K1]].sort());
    expect(courseFamilies('ear')).toBeUndefined();
    expect(courseFamilies('voice')).toBeUndefined();
  });
});

describe('am2-thirds-mixed (rule 7, m18)', () => {
  it('a level is technique only when EVERY spec is a 3rds kind; a mixed level stays Harmony', () => {
    expect(thirdsHome({ id: 'k-sharm-90', specs: [{ kind: 'hl-3t' }, { kind: 'hl-3b' }] })).toBe('scales');
    expect(thirdsHome({ id: 'k-sharm-90', specs: [{ kind: 'hl-3t' }, { kind: 'hl-ta' }] })).toBeNull();
    expect(thirdsHome({ id: 'g-harm-90', specs: [{ kind: 'hl-line' }, { kind: 'hl-7a' }] })).toBeNull();
    expect(thirdsHome({ id: 'g-harm-90', specs: [{ kind: 'hl-line' }] })).toBe('g-scales');
    expect(thirdsHome({ id: 'voicings-3', specs: [{ kind: 'hl-3t' }] })).toBeNull();
    // the catalogue: the generated rows move to technique, every other k-sharm / g-harm level stays Harmony
    for (const fam of ['k-sharm', 'g-harm']) {
      const course: CourseId = fam === 'k-sharm' ? 'keys' : 'guitar';
      for (const lv of familyById(fam as FamilyId)?.levels ?? []) expect(rankAreaOf(course, fam, lv.id), lv.id).toBe(thirdsHome(lv) || ARP_TRIADS.has(lv.id) ? 'technique' : 'harmony');
    }
  });
});

const cellOf = (lv: LevelDef, block = 'A') => ({ block, rung: lv.id, level: lv, root: 0, group: 'major' }) as unknown as MatrixCell;

describe('am2-rank-plan-agree', () => {
  it('for every level id: the rank area = the plan cell area (3rds rows included)', () => {
    const bad: string[] = [];
    let n = 0;
    for (const course of ['keys', 'guitar', 'bass'] as CourseId[])
      for (const f of catalogue(course))
        for (const lv of f.levels) {
          const sp = lv.specs[0] as { ear?: string } | undefined;
          if (sp?.ear && !/-(ear|phrase)$/.test(f.id)) continue; // rule 8: a hear-and-continue cell is not planned
          const rank = rankAreaOf(course, f.id, lv.id);
          const plan = cellAxis(course, cellOf(lv));
          const want = rank === undefined || AREA_MAP[course].find((a) => a.id === rank)?.repertoire ? null : rank;
          n++;
          if (plan !== want) bad.push(`${course} ${lv.id}: rank ${rank} plan ${plan}`);
        }
    expect(n).toBeGreaterThan(500);
    expect(bad).toEqual([]);
  });
  it('rule 8: a hear-and-continue cell of a family that is not by-ear work is not planned; a by-ear family is', () => {
    const lv = catalogue('keys').find((f) => f.id === 'scales')!.levels[0];
    expect(cellAxis('keys', cellOf(lv, 'R'))).toBeNull();
    const ear = catalogue('keys').find((f) => f.id === 'k-ear')!.levels[0];
    expect(cellAxis('keys', cellOf(ear, 'R'))).toBe('byear');
  });

  it('stored records (M8): every moved level counts in exactly its current primary area', () => {
    const moved: [CourseId, string][] = [];
    for (const [lv] of Object.entries(LEVEL_HOME)) if (!lv.startsWith('vocal:')) moved.push([INSTRUMENT_COURSES.find((c) => catalogue(c).some((f) => f.levels.some((l) => l.id === lv)))!, lv]);
    for (const fam of ['k-switch', 'k-classic']) for (const l of familyById(fam as FamilyId)?.levels ?? []) moved.push(['keys', l.id]);
    for (const l of familyById('d-trade' as FamilyId)?.levels ?? []) moved.push(['drums', l.id]);
    for (const g of LEVEL_TWINS) for (const id of g) moved.push([INSTRUMENT_COURSES.find((c) => catalogue(c).some((f) => f.levels.some((l) => l.id === id)))!, id]);
    expect(moved.length).toBeGreaterThan(40);
    for (const [course, id] of moved) {
      expect(course, id).toBeDefined();
      const want = primaryArea(course, id);
      expect(want, id).not.toBeNull();
      const keptIn = AREA_MAP[course].filter((a) => keepStoredPass(course, a.id, id)).map((a) => a.id);
      expect(keptIn, id).toEqual([want]);
      // a rung of the level maps through its level
      expect(storedPassArea(course, `${id}#r5`)).toBe(want);
    }
    // ids no catalogue knows, and non-level records, are kept everywhere (today's behaviour)
    for (const id of ['blk:keys:2', 'read:k-read-3', 'rep:x', 'nolevel-1']) expect(AREA_MAP.keys.every((a) => keepStoredPass('keys', a.id, id)), id).toBe(true);
    expect(storedPassArea('keys', 'xfer:scales:3')).toBe('technique');
  });

  it('wired: a stored 3rds pass under its old area (Harmony) no longer counts there; under Technique it does', () => {
    const now = new Date('2026-12-11T12:00:00Z');
    const recs: AxisPass[] = (familyById('k-sharm' as FamilyId)?.levels ?? [])
      .filter((l) => thirdsHome(l))
      .flatMap((l, i) => [0, 2, 4, 5, 7].map((key) => ({ exerciseId: l.id, tier: 1, key, at: now.getTime() - (i + 1) * 86_400_000 })));
    const row = (area: string) => {
      const rows: Record<string, AxisRow> = { 'ax:keys:store': { kind: 'store', passes: { [area]: recs } } };
      return courseAreas('keys', sourcesFromRows({ rows, items: {}, deviceId: 'test', now })).find((a) => a.area === area)!;
    };
    const tech = row('technique');
    const harm = row('harmony');
    // the records are rank-capable on Technique (they are its exercises now) and invisible on Harmony
    expect(instrumentExercises('keys', AREA_MAP.keys.find((a) => a.id === 'technique')!).some((e) => e.id === 'k-sharm-3')).toBe(true);
    expect(instrumentExercises('keys', AREA_MAP.keys.find((a) => a.id === 'harmony')!).some((e) => e.id === 'k-sharm-3')).toBe(false);
    expect(harm.level).toBeNull();
    expect(JSON.stringify(harm)).not.toContain('k-sharm-3');
    expect(tech.status).not.toBe('not-started');
  });
});

describe('am2-alias-once (rule 10, H12)', () => {
  it('k-tex-14 / k-harm-8 count once in rank (the alias set\'s first member\'s area), minutes in both', () => {
    const set = LEVEL_TWINS.find((g) => g.includes('k-tex-14'));
    expect(set).toBeDefined();
    expect(set).toContain('k-harm-8');
    expect(set![0]).toBe('k-harm-8'); // k-harm comes before k-tex in the piano catalogue
    // SOLO v0.6 §10.6 item 7: k-harm moved to Solo piano, so both members rank there
    expect(primaryArea('keys', 'k-tex-14')).toBe('solo');
    expect(primaryArea('keys', 'k-harm-8')).toBe('solo');
    // rank: both in Solo piano now, as the accomp-5 / k-nola set (twins inside one area are listed as before)
    const ex = (area: string) => instrumentExercises('keys', AREA_MAP.keys.find((a) => a.id === area)!).map((e) => e.id);
    expect(ex('solo')).toContain('k-harm-8');
    expect(ex('harmony')).not.toContain('k-harm-8');
    expect(AREA_MAP.keys.filter((a) => keepStoredPass('keys', a.id, 'k-tex-14')).map((a) => a.id)).toEqual(['solo']);
    // minutes: each level keeps its own area
    expect(areaOf('keys', 'k-tex', 'k-tex-14')).toBe('solo');
    expect(areaOf('keys', 'k-harm', 'k-harm-8')).toBe('solo');
  });
  it('every alias set: one primary area for all its members', () => {
    for (const g of LEVEL_TWINS) {
      const course = INSTRUMENT_COURSES.find((c) => catalogue(c).some((f) => f.levels.some((l) => l.id === g[0])))!;
      expect(new Set(g.map((id) => primaryArea(course, id))).size, g.join(',')).toBe(1);
    }
  });
});

describe('am2-one-map', () => {
  const files = (dir: string): string[] => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? files(join(dir, f)) : /\.tsx?$/.test(f) ? [join(dir, f)] : []));
  const SRC = files('src');
  it('no src/ import of courseSections or daHome (both deleted in K2); no reader of the retired section table', () => {
    const bad = SRC.filter((f) => /from '[^']*\/(courseSections|daHome)'|COURSE_SECTIONS|homeAxisOf|sectionOfFamily/.test(readFileSync(f, 'utf8')));
    expect(bad).toEqual([]);
  });
  it('am2-no-old-maps: no src/ import of axes.ts (its re-exports are for older tests, one release)', () => {
    expect(SRC.filter((f) => /from '[^']*\/axes'/.test(readFileSync(f, 'utf8')))).toEqual([]);
  });
  it('no second table of old area ids (labels and readers use legacyAreaId)', () => {
    const bad = SRC.filter((f) => !f.endsWith('areaMap.ts') && /'keys:tone'|SECTION_AXIS|DA_AREAS\b|DA_SECTION/.test(readFileSync(f, 'utf8')));
    expect(bad).toEqual([]);
  });
  // Ratchet (§2.5 "no family literal list outside areaMap.ts"): the remaining literal lists of >= 5 family ids are other
  // per-family facets (channels, tonality, tiers, badges, tops) that join FamilyDesc in later chunks; none may be added.
  it('family literal lists outside areaMap.ts: no new one (ratchet)', () => {
    const fams = new Set(Object.values(COURSE_CONTENT).flatMap((r) => Object.keys(r.families)));
    const hits: string[] = [];
    for (const f of SRC) {
      if (f.endsWith('areaMap.ts')) continue;
      const t = readFileSync(f, 'utf8');
      for (const m of t.matchAll(/\[((?:\s*'[a-z][a-z0-9-]*'\s*,){4,}\s*'[a-z][a-z0-9-]*'\s*,?\s*)\]/g)) {
        const ids = [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]);
        if (ids.every((i) => fams.has(i))) hits.push(f.replace(/\\/g, '/'));
      }
    }
    // 17 since the 2026-12-14 re-apply: drills/gradeSpeeds.ts SPEED_CAP_FAMILIES (the grade speed caps, a facet, not an area)
    expect(hits.length, hits.join('\n')).toBeLessThanOrEqual(17);
  });
});

describe('am2-legacy-ids (§2.4)', () => {
  it('an old cover log reads back in area ids (guitar rhythm -> both; marks pass through) and is written back once', () => {
    const old = { keys: { '2026-12-08': ['dose-touch', 'tone', 'harmony'] }, guitar: { '2026-12-08': ['rhythm', 'warm'] }, bass: { '2026-12-09': ['groove'] } };
    const log = coverInAreaIds(old);
    expect(log.keys!['2026-12-08']).toEqual(['dose-touch', 'harmony', 'touch']);
    expect(log.guitar!['2026-12-08']).toEqual(['comping', 'time', 'warm']);
    expect(log.bass!['2026-12-09']).toEqual(['time']);
    // one legacy day counts once in each of the two areas (at most one extra count)
    const wk = sessionCover(log, 'guitar', '2026-12-10', 7);
    expect(wk.done.time).toBe(1);
    expect(wk.done.comping).toBe(1);
    // the stored log: read once, written back in area ids, never split again (drums' current `reading`)
    const store = new Map<string, string>();
    const ls = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) };
    const g = globalThis as { localStorage?: unknown };
    const prev = g.localStorage;
    g.localStorage = ls;
    try {
      store.set('toneturn.daCover', JSON.stringify(old));
      expect(loadCover().guitar!['2026-12-08']).toEqual(['comping', 'time', 'warm']);
      expect(JSON.parse(store.get('toneturn.daCover')!).keys['2026-12-08']).toEqual(['dose-touch', 'harmony', 'touch']);
      saveCover({ drums: { '2026-12-10': ['reading'] } });
      expect(loadCover().drums!['2026-12-10']).toEqual(['reading']);
    } finally {
      g.localStorage = prev;
    }
  });
  it('a saved WorkoutRun reads back in area ids (focus and target.axis)', () => {
    const run = {
      day: '2026-12-10', at: 0, used: {}, steps: [], items: {}, course: 'keys', focus: 'tone',
      blocks: [
        { id: 'da-touch', minutes: 3, target: { kind: 'family', family: 'control', levels: [], axis: 'tone' } },
        { id: 'da-harmony', minutes: 5, target: { kind: 'rung', rung: 'voicings-2', group: 'major', axis: 'harmony', cells: [] } },
      ],
    } as unknown as WorkoutRun;
    const r = pickRun(run, null, 'keys')!;
    expect(r.focus).toBe('touch');
    expect((r.blocks[0].target as { axis?: string }).axis).toBe('touch');
    expect((r.blocks[1].target as { axis?: string }).axis).toBe('harmony');
    const gr = pickRun({ ...run, course: 'guitar', focus: 'key:0:major', blocks: [{ id: 'da-rhythm', minutes: 5, target: { kind: 'rung', rung: 'g-rhythm-2', group: 'major', axis: 'rhythm', cells: [] } }] } as unknown as WorkoutRun, null, 'guitar')!;
    expect(gr.focus).toBe('key:0:major');
    expect((gr.blocks[0].target as { axis?: string }).axis).toBe('time');
    // a run in area ids passes unchanged (the same object)
    expect(pickRun(r, null, 'keys')).toBe(r);
  });
  it('an old snapshot reads in area ids; guitar rhythm is copied to time and comping, marked legacy (m23)', () => {
    const old = { day: '2026-12-01', status: { 'keys:tone': { learning: 2 }, 'guitar:rhythm': { closed: 3, learning: 1 }, 'bass:groove': { almost: 1 }, 'drums:groove': { closed: 1 }, 'drums:styles': { closed: 2 }, 'ear:pitch': { closed: 1 }, lick: { learning: 1 } }, tempo: { 'guitar:rhythm': 0.8, 'drums:groove': 0.5, 'drums:styles': 0.7 }, minutes: {}, channels: { ear: null, reading: null }, keys: {}, vocab: { played: 0, closed: 0 }, practised: true } as Snapshot;
    const s = snapshotInAreaIds(old);
    expect(s.status['keys:touch']).toEqual({ learning: 2 });
    expect(s.status['guitar:time']).toEqual({ closed: 3, learning: 1 });
    expect(s.status['guitar:comping']).toEqual({ closed: 3, learning: 1 });
    expect(s.status['bass:time']).toEqual({ almost: 1 });
    expect(s.status['drums:grooves']).toEqual({ closed: 3 });
    expect(s.status['ear:pitch']).toEqual({ closed: 1 }); // the Ear course's own keys (labels map them)
    expect(s.status.lick).toEqual({ learning: 1 });
    expect(Object.keys(s.status)).not.toContain('guitar:rhythm');
    expect(s.tempo['guitar:comping']).toBe(0.8);
    expect(s.tempo['drums:grooves']).toBe(0.6);
    expect(s.legacy).toEqual(['guitar:comping', 'guitar:time']);
    // a snapshot written after K2 passes unchanged (drums' current `reading` is not split)
    const now = { ...old, status: { 'drums:reading': { closed: 1 } }, tempo: {}, areas: 2 } as Snapshot;
    expect(snapshotInAreaIds(now)).toBe(now);
  });
});

describe('legacyAreaId (§2.4)', () => {
  it('maps the retired DA section ids; area ids pass through', () => {
    expect(legacyAreaId('keys', 'tone')).toEqual(['touch']);
    expect(legacyAreaId('guitar', 'rhythm')).toEqual(['time', 'comping']);
    expect(legacyAreaId('bass', 'groove')).toEqual(['time']);
    expect(legacyAreaId('drums', 'groove')).toEqual(['grooves']);
    expect(legacyAreaId('drums', 'styles')).toEqual(['grooves']);
    expect(legacyAreaId('drums', 'reading')).toEqual(['reading', 'byear']);
    expect(legacyAreaId('keys', 'harmony')).toEqual(['harmony']);
    for (const [course, list] of Object.entries(AREA_MAP) as [CourseId, (typeof AREA_MAP)['keys']][])
      for (const a of list) for (const id of legacyAreaId(course, a.id)) expect(list.some((x) => x.id === id), `${course} ${a.id}`).toBe(true);
  });
});

// am2-no-fall: a broad stored-only learner (tests/fixtures/areaMapNoFall.ts: a pass record for every tiered level up to T4,
// filed under its pre-K1 area). NO_FALL_FLOOR = the levels the engine showed for it at c175fc58b (redesign-v2 before the
// K1 re-apply of 2026-12-14; improvisation now promotes through its round too, so it is 0 there, not the 4 of f8b1855d5),
// measured once with the same builder. No area may fall below it; with a shownHW snapshot no shown level falls under the
// snapshot. The two calibration-account dumps run through tests/areaMeasureDryRun.test.ts (AM_DRYRUN; private data,
// outside the repo).
const NO_FALL_FLOOR: Record<string, Record<string, number | null>> = {
  keys: { technique: 0, touch: 0, time: 0, harmony: 0, comping: 0, solo: 0, improv: 0, byear: null, reading: null, repertoire: null },
  guitar: { technique: 0, time: 0, harmony: 0, comping: 0, chordmelody: null, improv: 0, byear: null, reading: null, repertoire: null },
  bass: { technique: 0, time: 0, lines: 0, improv: 0, byear: null, reading: null, repertoire: null },
  drums: { technique: 0, coord: 0, grooves: 0, form: 0, byear: null, reading: null },
};
describe('am2-no-fall', () => {
  it('every area level after >= before; with a snapshot, never under it', { timeout: 300_000 }, () => {
    for (const [course, floor] of Object.entries(NO_FALL_FLOOR) as [CourseId, Record<string, number | null>][]) {
      const got = noFallLevels(course);
      for (const [area, lv] of Object.entries(floor)) if (lv !== null) expect(got[area] ?? -1, `${course} ${area}`).toBeGreaterThanOrEqual(lv);
      const snap = Object.fromEntries(Object.keys(floor).map((a) => [a, 3]));
      const shown = noFallLevels(course, snap);
      for (const a of AREA_MAP[course]) if (!a.repertoire && shown[a.id] !== undefined && shown[a.id] !== null) expect(shown[a.id]!, `${course} ${a.id} snapshot`).toBeGreaterThanOrEqual(3);
    }
  });
});
