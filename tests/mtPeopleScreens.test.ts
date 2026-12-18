// SPEC-MULTI-TRACK §2.6, §2.7: the level-up moment names a track's rise, a shared rise "counts in every track", and a
// course chip with two or more tracks shows each track's level; one track exactly as before.
import { afterEach, describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { LevelUpLines, LevelUpMoment, riseTrackOf } from '../src/ui/LevelUp';
import { CourseLevelChip } from '../src/ui/CourseLevels';
import { registerProgressStores } from '../src/ui/courseProgress';
import { payloadTrackView } from '../src/engine/peopleTracks';
import { courseTrackIds, styleName, TRACK_COURSES, type StyleId } from '../src/engine/styles';
import { courseOf } from '../src/engine/courses';
import type { LevelUp } from '../src/engine/progressModel';

const C = TRACK_COURSES[0];
const [A, B] = courseTrackIds(C);
const noop = () => undefined;
const up = (area: string, from: number, to: number, track?: string): LevelUp => ({ id: `${C}:${track ?? ''}:${area}:${to}`, course: C, area, from, to, at: '2026-12-01T10:00:00Z', day: '2026-12-01', ...(track ? { track } : {}) });

afterEach(() => registerProgressStores({ tracks: undefined, track: undefined }));

describe('level-up naming by track (§2.6)', () => {
  it('two tracks: a track rise names its track; a shared rise counts in every track; course rises per track', () => {
    registerProgressStores({ tracks: [A, B], track: A });
    expect(riseTrackOf(up('harmony', 2, 3, B))).toEqual({ track: B });
    expect(riseTrackOf(up('technique', 2, 3))).toEqual({ shared: true });
    const recs = [up('harmony', 2, 3, B), up('technique', 1, 2), up('*', 3, 4, B), up('*', 4, 5, A)];
    const html = renderToStaticMarkup(createElement(LevelUpMoment, { records: recs, lang: 'en', onContinue: noop }));
    expect(html).toContain(`data-rise-track="${B}">${styleName(B as StyleId, 'en')} · </span><bdi`);
    expect(html).toMatch(/Also: <bdi[^>]*>Technique<\/bdi> · <span data-level-word="level">Level 2<\/span><span data-rise-shared="1"> · counts in every track<\/span>/);
    // the course rises in the learner's track order, each "Piano: Jazz · Level 4"
    const a = html.indexOf(`${courseOf(C).short.en}: ${styleName(A as StyleId, 'en')} · Level 5`);
    const b = html.indexOf(`${courseOf(C).short.en}: ${styleName(B as StyleId, 'en')} · Level 4`);
    expect(a).toBeGreaterThan(-1);
    expect(b).toBeGreaterThan(a);
    const he = renderToStaticMarkup(createElement(LevelUpMoment, { records: [up('technique', 1, 2)], lang: 'he', onContinue: noop }));
    expect(he).toContain('נספר בכל המסלולים.');
    expect(he).not.toMatch(/\p{Extended_Pictographic}/u);
  });
  it('one track: named exactly as before', () => {
    registerProgressStores({ tracks: [A], track: A });
    expect(riseTrackOf(up('harmony', 2, 3, A))).toBeNull();
    const html = renderToStaticMarkup(createElement(LevelUpMoment, { records: [up('harmony', 2, 3, A), up('*', 2, 3, A)], lang: 'en', onContinue: noop }));
    expect(html).not.toMatch(/data-rise-/);
    expect(html).toContain(`${courseOf(C).short.en} course level is now Level 3`);
  });
  it('Level 0 lines name the track too', () => {
    registerProgressStores({ tracks: [A, B], track: A });
    const lines = renderToStaticMarkup(createElement(LevelUpLines, { records: [up('harmony', -1, 0, B), up('*', -1, 0, B)], lang: 'en' }));
    expect(lines).toContain(`${courseOf(C).short.en}: ${styleName(B as StyleId, 'en')} · First steps`);
  });
});

describe('course chip with tracks (§2.7)', () => {
  it('two lines, the pairs in the person’s order; never a 0 or a dash for a track with no level', () => {
    const v = payloadTrackView({ [C]: { a: {}, t: { [A]: { l: 5, a: {} }, [B]: { a: {} } }, o: [A, B] } }, C)!;
    const html = renderToStaticMarkup(createElement(CourseLevelChip, { course: C, level: 5, lang: 'en', view: v }));
    expect(html).toContain('cl-trk-pairs');
    expect(html).toContain(`${styleName(A as StyleId, 'en')} 5</span> · <span`);
    expect(html).toContain(`${styleName(B as StyleId, 'en')} starting`);
    expect(html).not.toMatch(/>–<|> 0</);
    const one = renderToStaticMarkup(createElement(CourseLevelChip, { course: C, level: 5, lang: 'en', view: { ...v, tracks: v.tracks.slice(0, 1) } }));
    expect(one).not.toContain('cl-trk');
  });
});
