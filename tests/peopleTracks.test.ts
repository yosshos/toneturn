import { describe, expect, it } from 'vitest';
import { payloadTrackView } from '../src/ui/peopleTracks';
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
});
