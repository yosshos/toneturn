// SPEC-MULTI-TRACK v0.4 MT2, MT3, MT5, MT6 (docs/mock-multi-track.html): the shared track parts read one TrackLevelsView —
// the table (S merged, an area outside a track an empty cell, the legend), the held line, the radars per track, the
// "What's next" card per track (majority rule + S cap: only the areas that reach the next level), the picker's lines,
// and the course-record migration. One track draws nothing new.
import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { CourseTrackChip, HeldLine, TrackNextCards, TrackRadars, TrackTable, TrackWeek, trackPairsText } from '../src/ui/TrackParts';
import { trackNextOf } from '../src/engine/nextStep';
import { MAIN_TRACK_LINE, TrackPicker, trackChangeLine } from '../src/ui/TrackPicker';
import { courseTrackIds, TRACK_COURSES } from '../src/engine/styles';
import { migrateCourseTracks, normTracks } from '../src/engine/trackRecord';
import { sharedAreas, type TrackLevel, type TrackLevelsView } from '../src/engine/trackLevels';
import type { AreaRow } from '../src/engine/progressView';

const C = TRACK_COURSES[0];
const [A, B] = courseTrackIds(C);
const S = sharedAreas();

/** An area row stub: level, counted, optional keys left in one sub-area. */
const row = (area: string, level: number | null, o: { out?: boolean; keys?: [string, number] } = {}): AreaRow =>
  ({
    area,
    course: C,
    level,
    top: 8,
    status: level === null ? 'started' : 'measured',
    counted: !o.out,
    ...(o.out ? { outOfTrack: true } : {}),
    def: { id: area },
    ...(o.keys ? { keys: { left: { level: (level ?? -1) + 1, subs: [{ sub: o.keys[0], left: Array.from({ length: o.keys[1] }, (_, i) => ({ pc: i, minor: false })), fading: [] }], left: o.keys[1], fading: 0 }, done: [] } } : {}),
  }) as unknown as AreaRow;

// the mockup's learner: S = 5 (Technique 5, Touch 6); A's own areas at 6 (uncapped 6, held at 5 by scales); B at 3
const areasA = [row(S[0], 5, { keys: ['scales', 3] }), row(S[1] ?? 'touch', 6), row('time', 6), row('harmony', 6), row('comping', null, { out: true }), row('solo', 6), row('improv', null, { out: true }), row('byear', 5), row('reading', 6), row('repertoire', 6)];
const areasB = [row(S[0], 5, { keys: ['scales', 3] }), row(S[1] ?? 'touch', 6), row('time', 4), row('harmony', 3, { keys: ['connect', 2] }), row('comping', 3, { keys: ['comping', 3] }), row('solo', 3), row('improv', 2), row('byear', 3), row('reading', 3), row('repertoire', 3)];
const tA: TrackLevel = { track: A, level: 5, uncapped: 6, heldBy: 'scales', areas: areasA };
const tB: TrackLevel = { track: B, level: 3, uncapped: 3, heldBy: null, areas: areasB };
const two: TrackLevelsView = { course: C, shared: { level: 5, area: S[0], heldBy: 'scales' }, tracks: [tA, tB] };
const one: TrackLevelsView = { course: C, shared: { level: 5, area: S[0], heldBy: null }, tracks: [{ ...tA, uncapped: 5, heldBy: null }] };
const html = (el: Parameters<typeof renderToStaticMarkup>[0]) => renderToStaticMarkup(el);

describe('the track table (§2.1 option A)', () => {
  it('a shared area is one merged cell; an area outside a track is an empty cell with no legend item; legend for every mark', () => {
    const h = html(createElement(TrackTable, { view: two, lang: 'en' }));
    expect(h).toContain(`data-tt-cell="${S[0]}:shared"`);
    expect(h).not.toContain(`data-tt-cell="${S[0]}:${A}"`);
    // Comping is not part of A: an empty cell (no number, no mark)
    expect(h).toMatch(new RegExp(`data-tt-cell="comping:${A}"></div>`));
    expect(h).toContain(`data-tt-cell="comping:${B}"><span class="trk-nc" data-level="3">3</span>`);
    expect(h).toContain('Counts in every track');
    expect(h).toContain('Held by the shared core');
    expect(h).not.toMatch(/only in|empty/i);
    // the held line (owner 2026-12-16 example form)
    expect(h).toMatch(/is ready for Level 6, held at 5 by <bdi[^>]*>Technique<\/bdi> · scales<\/b> \(shared\): 3 keys left\./);
  });
  it('Hebrew: רמה, area names in their own isolates, no list inside one isolate', () => {
    const h = html(createElement(TrackTable, { view: two, lang: 'he', onChange: () => undefined }));
    expect(h).toContain('רמה 5');
    expect(h).not.toContain('דרגה');
    expect(h).toContain('שינוי');
    for (const m of h.matchAll(/<bdi[^>]*>([^<]*)<\/bdi>/g)) expect(m[1]).not.toContain(' · ');
    expect(h).not.toMatch(/\p{Extended_Pictographic}/u);
  });
});

describe('the course chip, pairs and radars', () => {
  it('pairs in track order with the separator outside each pair; nothing with one track', () => {
    expect(trackPairsText(two, 'en')).toMatch(/^\S+ 5 · \S+ 3$/);
    expect(html(createElement(CourseTrackChip, { view: one, lang: 'en' }))).toBe('');
    expect(html(createElement(CourseTrackChip, { view: two, lang: 'he' }))).toContain('</span> · <span');
    expect(html(createElement(HeldLine, { view: one, lang: 'en' }))).toBe('');
  });
  it('one radar per track, each with only its own areas as axes (no zero spike)', () => {
    const h = html(createElement(TrackRadars, { view: two, lang: 'en' }));
    expect(h.match(/data-track-radar=/g)?.length).toBe(2);
    const axes = [...h.matchAll(/data-radar-axes="(\d+)"/g)].map((m) => Number(m[1]));
    expect(axes).toEqual([areasA.filter((a) => a.counted).length, areasB.length]);
    expect(h).toContain('are shared: the same in each radar.');
  });
});

describe("What's next (§2.3 v0.4)", () => {
  it('a held track: next = its uncapped level; Do next = the holding shared area; the checklist is left out', () => {
    const n = trackNextOf(two, tA)!;
    expect(n.to).toBe(6);
    expect(n.doNext?.area).toBe(S[0]);
    expect(n.need.map((r) => r.area)).toEqual([S[0]]);
    expect(n.have).toContain('repertoire');
    const h = html(createElement(TrackNextCards, { view: two, lang: 'en', onArea: () => undefined }));
    expect(h).toContain(`data-next-held="scales"`);
    // the Do next row names the holding sub-skill (mock: "Technique · scales")
    expect(h).toMatch(/data-next-do="[^"]+"[\s\S]*?<b>[\s\S]*? · scales<\/b>/);
    expect(h).not.toMatch(new RegExp(`data-next-card="${A}"[\\s\\S]*?For Level 6[\\s\\S]*?data-next-card="${B}"`));
  });
  it('the majority rule: only the areas that reach the next level, closest first; "or" names the others one step away', () => {
    const n = trackNextOf(two, tB)!;
    expect(n.to).toBe(4);
    // 10 counted areas → 6 at Level 4; S areas and Time are there (3) → 3 more
    expect(n.have.length).toBe(3);
    expect(n.need.length).toBe(3);
    expect(n.need.every((r) => r.level === 3)).toBe(true);
    expect(n.need.some((r) => r.area === 'improv')).toBe(false);
    expect(n.also.length).toBeGreaterThan(0);
    const h = html(createElement(TrackNextCards, { view: two, lang: 'en', onArea: () => undefined }));
    expect(h).toContain('For Level 4: 3 more areas at 4');
    expect(h).toContain('Or, in place of one of them: ');
    expect(h).toContain('Already at Level 4: ');
    expect(h).toContain('Shared · counts for both');
    expect(h).toContain('one area for every track: one practice counts in each');
    const he = html(createElement(TrackNextCards, { view: two, lang: 'he', onArea: () => undefined }));
    expect(he).toContain('לרמה 4: עוד 3 תחומים ברמה 4');
    expect(he).toContain('משותף · נספר בשניהם');
    expect(he).toContain('להתחיל');
  });
  it('the week per track: no zero line; a track with no minutes gets only its next goal', () => {
    const h = html(createElement(TrackWeek, { view: two, lang: 'en', minutes: [{ track: A, minutes: 46 }, { track: B, minutes: 0 }] }));
    expect(h).not.toMatch(/\b0 min/);
    expect(h).toContain(`data-week-next="${B}"`);
    expect(h).toContain('Next in ');
  });
});

describe('the picker (§2.9)', () => {
  it('toggles, the main track with its helper line, the add / remove lines; one track shows no main choice', () => {
    const h2 = html(createElement(TrackPicker, { course: C, lang: 'en', value: normTracks({ tracks: [B, A] }), onChange: () => undefined }));
    expect(h2).toContain(`data-main-track="${B}"`);
    expect(h2).toContain(MAIN_TRACK_LINE.en.replace("'", '&#x27;'));
    const h1 = html(createElement(TrackPicker, { course: C, lang: 'he', value: normTracks({ tracks: [A] }), onChange: () => undefined }));
    expect(h1).not.toContain('data-main-track');
    expect(h1).toMatch(/aria-pressed="true" disabled=""/);
    expect(trackChangeLine('add', B, 'en', 4)).toContain('starts from your shared core (Level 4)');
    expect(trackChangeLine('remove', A, 'he', null)).toContain('כל מה שהרווחתם נשמר');
  });
  it('the migration writes Settings.courseTracks once from the focus, never Settings.track', () => {
    const s = { styleFocus: { [C]: { main: A, also: [B] } } } as Parameters<typeof migrateCourseTracks>[0];
    const m = migrateCourseTracks(s, [C]);
    expect(m?.[C]?.tracks).toEqual([A, B]);
    expect(migrateCourseTracks({ ...s, courseTracks: m! }, [C])).toBeNull();
    expect('track' in (m as object)).toBe(false);
  });
});
