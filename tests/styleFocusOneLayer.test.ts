// Owner rule "one shared engine per concern / no two layers" (CLAUDE.md; memories unified-engines, no-two-layers).
// styleFocus.ts held two things: the style focus (its model, the migration from the old settings, the taster's exposure
// service) and, beside it, the course's TRACK RECORD and THE weight of a style. The track record and the weights now live
// in trackRecord.ts (the tracks registry's reader); styleFocus.ts is the focus alone, read by the taster, the migration
// chain and the tier draws of a course without tracks.
//   1. Parity: the old `styleWeight` / `offeredWeights` / `weightedFocus` (kept here verbatim) against the one tier
//      formula, over every course, focus and taste.
//   2. Static sweep: styleFocus.ts exports no track-record name; nothing imports a track-record name from it; the files
//      that import styleFocus at all are the frozen list below (it only shrinks).
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { focusOf, normFocus, restFactor, styleTier, tierShares, type FocusSettings } from '../src/engine/styleFocus';
import { offeredWeights, styleWeight, tracksOf, trackStyleWeight, weightedFocus, recordStyles } from '../src/engine/trackRecord';
import { hasTracks, stylesFor, STYLE_IDS, type StyleId } from '../src/engine/styles';
import { COURSE_IDS, type CourseId } from '../src/engine/registry';

// ---- the old functions, verbatim (the oracle) ----
const oldStyleWeight = (s: FocusSettings, course: CourseId, style: StyleId | null, today?: string): number => {
  if (!style) return 1;
  if (hasTracks(course)) return trackStyleWeight(tracksOf(s, course), style);
  const f = focusOf(s, course);
  const all = stylesFor(course);
  const sh = tierShares(f, all);
  const tier = styleTier(f, style);
  if (tier === 'main') return sh.main;
  if (tier === 'also') return sh.also / Math.max(1, f.also.length);
  const rest = all.filter((x) => styleTier(f, x) === 'rest');
  const tot = rest.reduce((n, x) => n + restFactor(s.styleTaste, x, today), 0) || 1;
  return (sh.rest * restFactor(s.styleTaste, style, today)) / tot;
};
const oldOffered = (s: FocusSettings, course: CourseId, offered: StyleId[], today?: string): Partial<Record<StyleId, number>> => {
  if (hasTracks(course)) {
    const r = tracksOf(s, course);
    return Object.fromEntries(offered.map((x) => [x, trackStyleWeight(r, x)]));
  }
  const f = focusOf(s, course);
  const sh = tierShares(f, offered);
  const out: Partial<Record<StyleId, number>> = {};
  const also = offered.filter((x) => styleTier(f, x) === 'also');
  const rest = offered.filter((x) => styleTier(f, x) === 'rest');
  const restTot = rest.reduce((n, x) => n + restFactor(s.styleTaste, x, today), 0) || 1;
  for (const x of offered) {
    const t = styleTier(f, x);
    out[x] = t === 'main' ? sh.main : t === 'also' ? sh.also / Math.max(1, also.length) : (sh.rest * restFactor(s.styleTaste, x, today)) / restTot;
  }
  return out;
};

const near = (a: number, b: number) => Math.abs(a - b) < 1e-12;

describe('one weight of a style: parity with the old styleWeight / offeredWeights / weightedFocus', () => {
  const day = '2026-12-18';
  const settingsFor = (course: CourseId, main: StyleId, also: StyleId[], all: StyleId[]): FocusSettings => ({
    styleFocus: { [course]: normFocus(course, { main, also }) },
    styleTaste: { since: '2026-01-01', by: { [all[all.length - 1]]: { tasted: '2026-12-01', answer: 'add' }, [all[0]]: { answer: 'never', declinedUntil: '2027-06-01' } } },
  });
  it('every course, every focus, every style (offered by the course or not), with and without a taste', () => {
    let n = 0;
    for (const course of COURSE_IDS as readonly CourseId[]) {
      const all = stylesFor(course);
      if (!all.length) continue;
      for (const main of stylesFor(course, { main: true }))
        for (const also of [[], all.filter((x) => x !== main).slice(0, 2), all.filter((x) => x !== main).slice(1, 2)])
          for (const s of [settingsFor(course, main, also, all), { styleFocus: settingsFor(course, main, also, all).styleFocus }] as FocusSettings[]) {
            const subset = all.filter((_, i) => i % 2 === 0);
            const wOld = oldOffered(s, course, all, day), wNew = offeredWeights(s, course, all, day);
            const sOld = oldOffered(s, course, subset, day), sNew = offeredWeights(s, course, subset, day);
            for (const st of all) {
              expect(near(wNew[st] ?? 0, wOld[st] ?? 0), `${course} ${st} offered`).toBe(true);
              expect(near(styleWeight(s, course, st, day), oldStyleWeight(s, course, st, day)), `${course} ${st} weight`).toBe(true);
              n++;
            }
            for (const st of subset) expect(near(sNew[st] ?? 0, sOld[st] ?? 0), `${course} ${st} subset`).toBe(true);
            // a style the course does not offer weighs as it did (an exposure style)
            for (const st of STYLE_IDS.filter((x) => !all.includes(x))) expect(near(styleWeight(s, course, st, day), oldStyleWeight(s, course, st, day)), `${course} ${st} outside`).toBe(true);
            expect(styleWeight(s, course, null, day)).toBe(1);
            // weightedFocus carries those weights (and, on a course without tracks, the focus itself)
            const wf = weightedFocus(s, course, day);
            for (const st of all) expect(near(wf.w?.[st] ?? -1, oldStyleWeight(s, course, st, day)), `${course} ${st} wf`).toBe(true);
            expect(!!wf.byWeight).toBe(hasTracks(course));
            if (!hasTracks(course)) expect({ main: wf.main, also: wf.also }).toEqual(focusOf(s, course));
            else expect(wf.main).toBe(recordStyles(s, course)[0] ?? 'jazz');
          }
    }
    expect(n).toBeGreaterThan(500);
  });
});

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : /\.(ts|tsx)$/.test(f) ? [p] : [];
  });
}
const ROOT = join(__dirname, '..');
const SRC = files(join(ROOT, 'src'));
const rel = (f: string) => f.slice(ROOT.length + 1).replace(/\\/g, '/');
const TRACK_NAMES = ['CourseTracks', 'CourseTracksMap', 'TrackSettings', 'normTracks', 'tracksOf', 'tracksFromFocus', 'trackShares', 'tagWeight', 'trackStyleWeight', 'trackRank', 'TrackRank', 'planRecordOf', 'recordStyles', 'improvModeOf', 'inJazz', 'improvStyleOf', 'styleWeight', 'offeredWeights', 'weightedFocus', 'WeightedFocus', 'heaviestStyle', 'pathStyleRank', 'migrateCourseTracks', 'firstTrack', 'mainTrack', 'withMainTrack', 'toggleTrack', 'toggleExtra', 'rowOfStyle', 'TRACK_IDS', 'ELECTIVE_SHARE'];

describe('one layer: the style focus is not the track record', () => {
  it('styleFocus.ts exports no track-record or weight name (they live in trackRecord.ts)', () => {
    const src = readFileSync(join(ROOT, 'src/engine/styleFocus.ts'), 'utf8');
    const hits = TRACK_NAMES.filter((n) => new RegExp(`^export (?:async )?(?:function|const|let|interface|type) ${n}\\b|^export \\{[^}]*\\b${n}\\b`, 'm').test(src));
    expect(hits).toEqual([]);
  });
  it('nothing imports a track-record name from styleFocus', () => {
    const hits = SRC.flatMap((f) => {
      const t = readFileSync(f, 'utf8');
      return [...t.matchAll(/import (?:type )?\{([^}]*)\} from '[./]+(?:engine\/)?styleFocus'|import\('[./]+(?:engine\/)?styleFocus'\)\.(\w+)/g)].flatMap((m) =>
        (m[1] ? m[1].split(',').map((x) => x.replace('type ', '').trim()) : [m[2]]).filter((n) => TRACK_NAMES.includes(n)).map((n) => `${rel(f)}: ${n}`));
    });
    expect(hits).toEqual([]);
  });
  it('the files that read the style focus are the frozen list (the taster, the migration chain, the tier draws of a course without tracks); it only shrinks', () => {
    const allowed = new Set([
      'src/cloud/teacher.ts', 'src/engine/aiTilt.ts', 'src/engine/assignCourse.ts', 'src/engine/drills/drumStyleBlock.ts', 'src/engine/drills/todayPlan.ts',
      'src/engine/jazzFold.ts', 'src/engine/ladderFacts.ts', 'src/engine/path.ts', 'src/engine/repStyleGoal.ts', 'src/engine/trackRecord.ts', 'src/storage/progress.ts',
      'src/ui/App.tsx', 'src/ui/CoachTilt.tsx', 'src/ui/StyleChips.tsx', 'src/ui/StyleTaster.tsx', 'src/ui/TeacherLoop.tsx',
    ]);
    const importers = SRC.filter((f) => /from '[./]+(?:engine\/)?styleFocus'|import\('[./]+(?:engine\/)?styleFocus'\)/.test(readFileSync(f, 'utf8'))).map(rel).filter((f) => f !== 'src/engine/styleFocus.ts');
    expect(importers.filter((f) => !allowed.has(f))).toEqual([]);
  });
});
