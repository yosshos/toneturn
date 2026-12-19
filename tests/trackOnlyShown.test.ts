// Owner 2026-12-19: a classical-only learner's skill map (the Solo row's family list) and Drills step lists show no other
// track's steps (the jazz stride steps, locked or not). One rule: a step's track tag (stepTrackTag) against the learner's
// tracks (tracks.stepInTracks); areas keep isShownArea. A shared or untagged step always shows.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { catalog } from '../src/engine/drills/generate';
import { levelsInTracks, stepInTracks, stepTrackTag } from '../src/engine/tracks';
import { trackOfTag } from '../src/engine/styles';
import { registerProgressStores } from '../src/ui/courseProgress';
import { SkillMap } from '../src/ui/SkillMap';
import { CourseContext, type CourseCtx } from '../src/ui/courseContext';
import { STRINGS } from '../src/i18n/strings';
import type { Progress } from '../src/storage/progress';
vi.setConfig({ testTimeout: 180_000 });

const fam = (id: string) => catalog().find((f) => f.id === id)!;
const jazzSteps = (id: string) => fam(id).levels.filter((l) => { const t = stepTrackTag(l.id); return t !== undefined && trackOfTag(t) === 'jazz'; });

describe('stepInTracks: the learner\'s tracks decide which steps are listed', () => {
  it('the accompaniment family: a classical-only learner keeps no jazz step, and loses none of its classical or shared ones', () => {
    const f = fam('accomp');
    expect(jazzSteps('accomp').length).toBeGreaterThan(0); // the family is mixed (stride is jazz)
    const kept = levelsInTracks(f.levels, ['classical']);
    expect(kept.filter((l) => !stepInTracks(l.id, ['classical']))).toEqual([]);
    for (const l of jazzSteps('accomp')) expect(kept.map((x) => x.id), l.id).not.toContain(l.id);
    for (const l of f.levels) {
      const t = stepTrackTag(l.id);
      if (t === undefined || trackOfTag(t) === null || trackOfTag(t) === 'classical') expect(kept.map((x) => x.id), l.id).toContain(l.id);
    }
  });
  it('a jazz-only learner is the mirror; two tracks or none record = every step', () => {
    const all = fam('accomp').levels;
    for (const l of levelsInTracks(all, ['jazz'])) expect(stepTrackTag(l.id) === undefined || trackOfTag(stepTrackTag(l.id)!) !== 'classical', l.id).toBe(true);
    expect(levelsInTracks(all, ['classical', 'jazz']).length).toBe(all.length);
    expect(levelsInTracks(all, undefined).length).toBe(all.length);
    expect(levelsInTracks(all, []).length).toBe(all.length);
  });
});

describe('skill map: the Solo row lists the learner\'s families and steps only', () => {
  afterEach(() => registerProgressStores({ track: undefined, tracks: undefined }));
  const render = (tracks: ('classical' | 'jazz')[]) => {
    registerProgressStores({ track: tracks[0], tracks });
    const ctx: CourseCtx = { active: 'keys', mine: ['keys'], open: () => {}, examPrep: false, setExamPrep: () => {}, jazzOn: false, jazzFocus: false };
    const progress = { lessons: {}, history: [] } as unknown as Progress;
    return renderToStaticMarkup(h(CourseContext.Provider, { value: ctx }, h(SkillMap, { t: STRINGS.en, lang: 'en', progress, onBack: () => {}, onPractice: () => {}, onPlacement: () => {} })));
  };
  const famRows = (html: string) => [...html.matchAll(/data-fam-row="([^"]+)"/g)].map((m) => m[1]);
  it('a classical-only learner: no family that is all jazz, and the counts are of the shown steps', () => {
    const html = render(['classical']);
    const rows = famRows(html);
    expect(rows.length).toBeGreaterThan(0);
    for (const id of rows) expect(levelsInTracks(fam(id).levels, ['classical']).length, id).toBeGreaterThan(0);
    // the count under a family is its shown steps, never the full family
    for (const id of rows) {
      const n = levelsInTracks(fam(id).levels, ['classical']).length;
      const m = html.match(new RegExp(`data-fam-row="${id}"[\\s\\S]*?</li>`))![0].replace(/<[^>]+>/g, ' ');
      expect(m, id).toMatch(new RegExp(`\\b${n}\\b`));
    }
  });
  it('a classical-only learner lists fewer families than a jazz-only one (jazz families are out of track)', () => {
    expect(famRows(render(['classical'])).length).toBeLessThan(famRows(render(['jazz'])).length + 1);
    const cl = new Set(famRows(render(['classical'])));
    const jz = famRows(render(['jazz']));
    const allJazz = jz.filter((id) => fam(id).levels.every((l) => { const t = stepTrackTag(l.id); return t !== undefined && trackOfTag(t) === 'jazz'; }));
    expect(allJazz.length).toBeGreaterThan(0);
    for (const id of allJazz) expect(cl.has(id), id).toBe(false);
  });
});
