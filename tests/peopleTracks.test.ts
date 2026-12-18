import type { StyleId } from '../src/engine/styles';
import { describe, expect, it } from 'vitest';
import { payloadTrackAreas, payloadTrackView } from '../src/engine/peopleTracks';
import { trackPairsText } from '../src/ui/TrackParts';
import { courseLevelsPayload } from '../src/engine/progressModel';
import { courseTrackIds, TRACK_COURSES } from '../src/engine/styles';
import { COURSE_IDS } from '../src/engine/courses';
import { hasTracks } from '../src/engine/tracks';

const C = TRACK_COURSES[0];
const [A, B] = courseTrackIds(C);
const plain = COURSE_IDS.find((c) => !hasTracks(c))!;

describe('payloadTrackView (SPEC-MULTI-TRACK §2.7 a friend’s tracks)', () => {
  it('reads each track in the person’s own order (o), whatever the key order', () => {
    const v = payloadTrackView({ [C]: { l: 5, a: {}, s: 4, t: { [A]: { l: 5, a: {} }, [B]: { l: 3, a: {} } }, o: [B, A] } }, C)!;
    expect(v.tracks.map((t) => [t.track, t.level])).toEqual([[B, 3], [A, 5]]);
    expect(v.shared.level).toBe(4);
  });
  it('without o: the registry order', () => {
    const v = payloadTrackView({ [C]: { a: {}, t: { [B]: { a: {} }, [A]: { l: 2, a: {} } } } }, C)!;
    expect(v.tracks.map((t) => t.track)).toEqual([A, B]);
    expect(v.tracks[1].level).toBeNull();
  });
  it('a track with no level never reads 0', () => {
    const v = payloadTrackView({ [C]: { a: {}, t: { [A]: { l: 2, a: {} }, [B]: { a: {} } }, o: [A, B] } }, C)!;
    expect(trackPairsText(v, 'en')).not.toMatch(/\b0\b|—|-/);
    expect(trackPairsText(v, 'en')).toMatch(/starting/);
  });
  it('a v2 record, junk, unknown tracks and a course without tracks give null', () => {
    expect(payloadTrackView({ [C]: { l: 5, a: {} } }, C)).toBeNull();
    expect(payloadTrackView({ [C]: 'pp' }, C)).toBeNull();
    expect(payloadTrackView({ [C]: { a: {}, t: { nope: { l: 1 } } } }, C)).toBeNull();
    expect(payloadTrackView(null, C)).toBeNull();
    expect(payloadTrackView({ [plain]: { l: 2, a: {}, t: { [A]: { l: 2, a: {} } } } }, plain)).toBeNull();
  });
  it('the writer sends the order with the tracks, and a reader gets them back', () => {
    const out = courseLevelsPayload([{ course: C, level: 5, areas: [], shared: 4, tracks: [{ track: B, level: 3, areas: [] }, { track: A, level: 5, areas: [] }] }]);
    expect(out[C].o).toEqual([B, A]);
    const back = payloadTrackView(JSON.parse(JSON.stringify(out)), C)!;
    expect(back.tracks.map((t) => [t.track, t.level])).toEqual([[B, 3], [A, 5]]);
  });
  it('Compare: one column per track, the areas in the given order, an area with no level in any track left out', () => {
    const cl = { [C]: { a: {}, t: { [A]: { l: 5, a: { x: { l: 5 }, y: { l: 4 } } }, [B]: { l: 3, a: { x: { l: 3 }, z: { l: 2 } } } }, o: [A, B] } };
    const r = payloadTrackAreas(cl, C, ['z', 'y', 'x', 'w'])!;
    expect(r.view.tracks.map((t) => t.track)).toEqual([A, B]);
    expect(r.rows).toEqual([
      { id: 'z', cells: [null, 2] },
      { id: 'y', cells: [4, null] },
      { id: 'x', cells: [5, 3] },
    ]);
    expect(payloadTrackAreas({ [C]: { l: 2, a: {} } }, C, ['x'])).toBeNull();
  });
});

describe('teacher course chips with tracks (SPEC-MULTI-TRACK §2.8)', () => {
  it('"Piano: Classical 5 · Jazz 3" in the student’s order; a v2 record as before', async () => {
    const { courseChips } = await import('../src/engine/teacherView');
    const { courseOf } = await import('../src/engine/courses');
    const { styleName } = await import('../src/engine/styles');
    const chips = courseChips({ [C]: { l: 5, a: {}, t: { [A]: { l: 5, a: {} }, [B]: { a: {} } }, o: [B, A] } }, 'en');
    expect(chips[0].text).toBe(`${courseOf(C).short.en}: ${styleName(B as StyleId, 'en')} starting · ${styleName(A as StyleId, 'en')} 5`);
    expect(chips[0].tracks).toEqual([B, A]);
    const he = courseChips({ [C]: { l: 5, a: {}, t: { [A]: { l: 5, a: {} }, [B]: { l: 3, a: {} } }, o: [A, B] } }, 'he');
    expect(he[0].text).toBe(`${courseOf(C).short.he}: ${styleName(A as StyleId, 'he')} 5 · ${styleName(B as StyleId, 'he')} 3`);
    const v2 = courseChips({ [C]: { l: 4, a: {} } }, 'en');
    expect(v2[0].tracks).toBeUndefined();
  });
});
