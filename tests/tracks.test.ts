// SPEC-TRACKS v0.2 T2 + T3 (owner 2026-12-15): the S/V/O table as data, a level per track over one shared core, the S
// cap with "held by", the course record's migration from the style focus, and the one weighting system.
import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import '../src/engine/topics';
import { SUB_AREA, SUB_AREAS, SUB_SCOPE, firstLevelOf, gatingSubs, scopeOf, sharedSubs, subInTrack, areaInTrack } from '../src/engine/subAreas';
import { ELECTIVE_SHARE, itemInTrack, itemTrack, tagWeight, trackShares, tracksFromFocus, tracksOf } from '../src/engine/tracks';
import { styleWeight, offeredWeights, pathStyleRank } from '../src/engine/trackRecord';
import { axesOf } from '../src/engine/dailyAllocation';
import { courseView } from '../src/engine/progressView';
import { capByShared, sharedLevel, trackLevels } from '../src/engine/trackLevels';
import type { AreaRow } from '../src/engine/progressView';
import { PIANO_AXIS, PIANO_ITEMS, levelIdx, passItems } from './pmFixtures';

const now = Date.UTC(2026, 11, 15, 12);

/** A learner with functional cadences (Harmony · connecting, classical) and nothing jazz in Harmony. */
const CADENCE_ITEMS = { ...passItems('cadences', 0, 999), ...passItems('cadences', 1, 999), ...passItems('cadences', 2, 999), ...passItems('k-sharm', levelIdx('k-sharm', 'k-sharm-7'), 999) };

describe('T2: the §2 scope table is data', () => {
  it('one row per sub-area; the O rows are Comping, Improvisation and Repertoire · standards (jazz) Chord melody (owner 2026-12-19) and Repertoire · Études (classical, owner 2026-12-19); Reharm is V (v0.3)', () => {
    expect(Object.keys(SUB_SCOPE).sort()).toEqual(SUB_AREAS.map((s) => s.id).sort());
    expect(SUB_AREAS.filter((s) => SUB_SCOPE[s.id].kind === 'O').map((s) => [s.id, SUB_SCOPE[s.id].track])).toEqual([['comping', 'jazz'], ['chordmelody', 'jazz'], ['vocabulary', 'jazz'], ['lines', 'jazz'], ['etudes', 'classical'], ['standards', 'jazz']]);
    expect(SUB_SCOPE.reharm.kind).toBe('V');
    // owner 2026-12-19: Chord melody is jazz-only; a classical learner never needs it (no first level) and never lists it
    expect(firstLevelOf('chordmelody', 'classical')).toBeNull();
    expect(firstLevelOf('chordmelody', 'jazz')).toBe(5);
    expect(subInTrack('chordmelody', 'classical')).toBe(false);
    // Melody by ear is V since the walk fix (2026-12-19): its call-and-response phrases (k-phrase) are jazz lines, the melodies (k-ear) are both tracks'
    expect(SUB_SCOPE.melodic.kind).toBe('V');
    expect(sharedSubs()).toEqual(['scales', 'arpeggios', 'fingers', 'hands', 'dynamics', 'balance', 'articulation', 'pedal', 'pulse', 'oddmeter', 'transpose', 'sing', 'memory']);
  });
  it('Building is S to L2 and V from L3; Sight-reading S to L3 and V from L4', () => {
    expect([scopeOf('build', 2), scopeOf('build', 3)]).toEqual(['S', 'V']);
    expect([scopeOf('reading', 3), scopeOf('reading', 4)]).toEqual(['S', 'V']);
  });
  it('a row is a one-line change: the table alone drives the gates (Reharm O ⇄ V)', () => {
    const keep = { ...SUB_SCOPE.reharm };
    expect(firstLevelOf('reharm', 'classical')).toBe(1);
    expect(gatingSubs(1, 'classical')).toContain('reharm');
    try {
      (SUB_SCOPE as Record<string, unknown>).reharm = { kind: 'O', track: 'jazz' };
      expect(firstLevelOf('reharm', 'classical')).toBeNull();
      expect(gatingSubs(1, 'classical')).not.toContain('reharm');
    } finally {
      (SUB_SCOPE as Record<string, unknown>).reharm = keep;
    }
  });
  it('SPEC-HARMONIZE §7: Reharm has the shared base and a classical ladder, so it holds a classical learner like a jazz one', () => {
    // the shared base counts in both tracks; a classical rule in Classical only; a jazz rule in Jazz only
    expect([itemInTrack('k-rbr-3', 'classical'), itemInTrack('k-rbr-3', 'jazz')]).toEqual([true, true]);
    expect([itemInTrack('k-rbr-45', 'classical'), itemInTrack('k-rbr-45', 'jazz')]).toEqual([true, false]);
    expect([itemInTrack('k-rbr-8', 'classical'), itemInTrack('k-rbr-8', 'jazz')]).toEqual([false, true]);
    const v = courseView('keys', { items: CADENCE_ITEMS, now, track: 'classical' }).areas.find((a) => a.area === 'harmony')!;
    expect(v).toBeDefined();
  });
});

describe('T2: firstClassical is gone', () => {
  it('no sub-area carries a classical first level; Comping gates from L2 in Jazz and never in Classical', () => {
    for (const s of SUB_AREAS) expect('firstClassical' in s, s.id).toBe(false);
    expect(firstLevelOf('comping', 'jazz')).toBe(2);
    expect(firstLevelOf('comping', 'classical')).toBeNull();
  });
  it('no source file names it', () => {
    const walk = (d: string): string[] => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : /\.tsx?$/.test(f) ? [join(d, f)] : []));
    const hits = walk(join(__dirname, '../src')).filter((f) => readFileSync(f, 'utf8').includes('firstClassical'));
    expect(hits).toEqual([]);
  });
  it('gating per track: S + the track V + the track O', () => {
    const j = gatingSubs(8, 'jazz');
    const c = gatingSubs(8, 'classical');
    expect(j.filter((s) => !c.includes(s)).sort()).toEqual(['chordmelody', 'comping', 'lines', 'standards', 'vocabulary']);
    // SPEC-ETUDES v0.4: Études (one row) is O-classical, the mirror of the jazz-only rows
    expect(c.filter((s) => !j.includes(s)).sort()).toEqual(['etudes']);
    expect([areaInTrack('comping', 'classical'), areaInTrack('improv', 'classical'), areaInTrack('solo', 'classical'), areaInTrack('comping', 'jazz')]).toEqual([false, false, true, true]);
    expect(subInTrack('lines', 'classical')).toBe(false);
  });
});

describe('T2: which item counts in which track', () => {
  it('S items count in both; V items by their tag (shared in both); O items in their track only', () => {
    expect([itemInTrack('scales-1', 'jazz'), itemInTrack('scales-1', 'classical')]).toEqual([true, true]);
    expect([itemInTrack('cadences-2', 'jazz'), itemInTrack('cadences-2', 'classical')]).toEqual([false, true]); // (cadences-1 is shared since 2026-12-23)
    expect([itemInTrack('k-sharm-9', 'jazz'), itemInTrack('k-sharm-9', 'classical')]).toEqual([true, true]);
    expect([itemInTrack('harris-2', 'jazz'), itemInTrack('harris-2', 'classical')]).toEqual([true, false]);
    expect([itemInTrack('accomp-1', 'classical'), itemInTrack('accomp-2', 'classical')]).toEqual([true, false]);
    // a fresh-area record and a rung read their step; a Touch / Time cell is a shared measure
    expect([itemInTrack('ear:k-ear-5', 'jazz'), itemInTrack('ear:k-ear-10', 'classical'), itemInTrack('cell:artic:staccato:scales', 'classical')]).toEqual([false, false, true]);
    expect([itemTrack('cadences-2'), itemTrack('scales-1'), itemTrack('k-comp-1'), itemTrack('k-sharm-9')]).toEqual(['classical', null, 'jazz', null]);
  });
});

describe('T2: two tracks give two levels', () => {
  it('cadence passes count in Classical Harmony and not in Jazz Harmony', () => {
    const harm = (track: 'jazz' | 'classical') => courseView('keys', { items: CADENCE_ITEMS, now, track }).areas.find((a) => a.area === 'harmony')!;
    const c = harm('classical');
    const j = harm('jazz');
    expect(c.passed).toBeGreaterThan(j.passed);
    expect(c.level ?? -1).toBeGreaterThanOrEqual(j.level ?? -1);
  });
  it('Comping and Improvisation never count toward a Classical level', () => {
    const v = courseView('keys', { items: PIANO_ITEMS, axis: PIANO_AXIS, now, track: 'classical' });
    for (const a of ['comping', 'improv']) {
      const row = v.areas.find((x) => x.area === a)!;
      expect(row.outOfTrack, a).toBe(true);
      expect(row.counted, a).toBe(false);
    }
    expect(v.areas.find((x) => x.area === 'technique')!.outOfTrack).toBeUndefined();
  });
  it('trackLevels returns one entry per track, in the learner order', () => {
    const t = trackLevels('keys', { items: CADENCE_ITEMS, now }, ['classical', 'jazz']);
    expect(t.tracks.map((x) => x.track)).toEqual(['classical', 'jazz']);
    expect(t.tracks.every((x) => x.areas.length > 0)).toBe(true);
  });
  it('the S areas rank the same in both tracks', () => {
    const a = courseView('keys', { items: PIANO_ITEMS, axis: PIANO_AXIS, now, track: 'jazz' }).areas;
    const b = courseView('keys', { items: PIANO_ITEMS, axis: PIANO_AXIS, now, track: 'classical' }).areas;
    for (const id of ['technique', 'touch']) expect(b.find((x) => x.area === id)!.level, id).toBe(a.find((x) => x.area === id)!.level);
  });
});

describe('T2: adding a track never lowers a level', () => {
  for (const [name, items] of [['owner-like fixture', PIANO_ITEMS], ['cadences', CADENCE_ITEMS]] as const) {
    it(name, () => {
      const src = { items, now, ...(items === PIANO_ITEMS ? { axis: PIANO_AXIS } : {}) };
      const one = trackLevels('keys', src, ['jazz']).tracks[0];
      const two = trackLevels('keys', src, ['jazz', 'classical']).tracks;
      expect(two[0].level).toBe(one.level);
      expect(two[0].areas.map((a) => a.level)).toEqual(one.areas.map((a) => a.level));
      // and the other order: Classical first keeps Jazz's own rows
      const rev = trackLevels('keys', src, ['classical', 'jazz']).tracks;
      expect(rev[1].areas.filter((a) => a.area !== 'repertoire').map((a) => a.passed)).toEqual(one.areas.filter((a) => a.area !== 'repertoire').map((a) => a.passed));
    });
  }
});

describe('T2: the S cap and held by', () => {
  const row = (area: string, level: number | null, subs: Record<string, number | null> = {}): AreaRow => ({ area, level, counted: true, status: 'ranked', subs } as unknown as AreaRow);
  it('the S level is the lowest S area (Technique, Touch); held by its lowest gating sub-area', () => {
    const s = sharedLevel([row('technique', 3, { scales: 3, arpeggios: 5, fingers: 4, hands: 6 }), row('touch', 5), row('harmony', 6), row('comping', 6)]);
    expect(s).toEqual({ level: 3, area: 'technique', heldBy: 'scales' });
  });
  it('a rise above the S level is held there; a level already shown never drops', () => {
    expect(capByShared(6, 3)).toBe(3);
    expect(capByShared(6, 3, 5)).toBe(5);
    expect(capByShared(2, 3)).toBe(2);
    expect(capByShared(4, null, null)).toBeNull();
  });
});

describe('T2: the course record from the style focus (§6 migration)', () => {
  it('classical main → Classical; jazz or Latin main → Jazz; classical in also adds it; electives kept', () => {
    expect(tracksFromFocus({ main: 'classical', also: [] })).toEqual({ tracks: ['classical'], electives: [] });
    expect(tracksFromFocus({ main: 'brazil', also: [] })).toEqual({ tracks: ['jazz'], electives: [] });
    expect(tracksFromFocus({ main: 'jazz', also: ['classical', 'soul'] })).toEqual({ tracks: ['jazz', 'classical'], electives: ['soul'] });
    expect(tracksFromFocus({ main: 'classical', also: ['jazz'] })).toEqual({ tracks: ['classical', 'jazz'], electives: [] });
    expect(tracksFromFocus({ main: 'pop', also: [] })).toEqual({ tracks: ['jazz'], electives: [] });
  });
  it("the owner's three accounts map to Jazz + Classical (jazz first)", () => {
    expect(tracksOf({ styleFocus: { keys: { main: 'jazz', also: ['classical', 'afrocuban'] } } }, 'keys')).toEqual({ tracks: ['jazz', 'classical'], electives: [] });
    expect(tracksOf({ styleFocus: { keys: { main: 'jazz', also: ['classical', 'brazil'] } } }, 'keys')).toEqual({ tracks: ['jazz', 'classical'], electives: [] });
    expect(tracksOf({ styleFocus: { guitar: { main: 'classical', also: ['pop', 'jazz'] } }, drills: { emphasis: 'both' } }, 'keys')).toEqual({ tracks: ['jazz', 'classical'], electives: [] });
  });
  it('a stored record wins over the focus', () => {
    expect(tracksOf({ styleFocus: { keys: { main: 'jazz', also: [] } }, courseTracks: { keys: { tracks: ['classical'], electives: [] } } } as never, 'keys').tracks).toEqual(['classical']);
  });
});

describe('T3: one weighting system', () => {
  it('track shares: one track all, two tracks half each, electives ≤ 20 % of the jazz content', () => {
    expect(trackShares({ tracks: ['jazz'], electives: [] })).toEqual({ shares: { jazz: 1 }, electives: {} });
    expect(trackShares({ tracks: ['jazz', 'classical'], electives: [] })).toEqual({ shares: { jazz: 0.5, classical: 0.5 }, electives: {} });
    const e = trackShares({ tracks: ['jazz', 'classical'], electives: ['soul', 'nola'] });
    expect(e.shares.classical).toBe(0.5);
    expect(e.shares.jazz).toBeCloseTo(0.4);
    expect((e.electives.soul ?? 0) + (e.electives.nola ?? 0)).toBeCloseTo(0.5 * ELECTIVE_SHARE);
    expect(trackShares({ tracks: ['classical'], electives: ['soul'] })).toEqual({ shares: { classical: 1 }, electives: {} });
    expect(tagWeight({ tracks: ['jazz'], electives: [] }, 'shared')).toBe(1);
    expect(tagWeight({ tracks: ['jazz'], electives: [] }, 'jazz:latin')).toBe(1);
  });
  it('styleWeight reads the track split on the piano (no 60/30/10)', () => {
    const s = { styleFocus: { keys: { main: 'jazz' as const, also: ['classical' as const] } } };
    expect(styleWeight(s, 'keys', 'jazz')).toBe(0.5);
    expect(styleWeight(s, 'keys', 'classical')).toBe(0.5);
    expect(styleWeight(s, 'keys', 'brazil')).toBe(0.5);
    expect(styleWeight(s, 'keys', 'soul')).toBe(0);
    expect(styleWeight(s, 'keys', null)).toBe(1);
    // v0.3: no pop elective — pop is low-level material in both tracks, weighed as shared content
    expect(styleWeight(s, 'keys', 'pop')).toBe(0.5);
    expect(styleWeight({ styleFocus: { keys: { main: 'classical' as const, also: [] } } }, 'keys', 'pop')).toBe(1);
    expect(offeredWeights(s, 'keys', ['jazz', 'classical'])).toEqual({ jazz: 0.5, classical: 0.5 });
  });
  it('DA area shares: the mean of the tracks columns (S shared, V and O half each)', () => {
    const one = Object.fromEntries(axesOf('keys', ['jazz']).map((a) => [a.id, a.share]));
    const cl = Object.fromEntries(axesOf('keys', ['classical']).map((a) => [a.id, a.share]));
    const two = Object.fromEntries(axesOf('keys', ['jazz', 'classical']).map((a) => [a.id, a.share]));
    const rev = Object.fromEntries(axesOf('keys', ['classical', 'jazz']).map((a) => [a.id, a.share]));
    expect(two).toEqual(rev);
    for (const id of Object.keys(two)) expect(two[id], id).toBeCloseTo(((one[id] ?? 0) + (cl[id] ?? 0)) / 2);
    // SPEC-WORKOUT-SUBAREA §2.1 / S9: Comping is an O sub-area (Jazz only) — the classical column holds none (was 2)
    expect(cl.comping ?? 0).toBe(0);
    expect(two.comping).toBeCloseTo(6); // owner 2026-12-20: jazz Repertoire 15 rebalanced the jazz column
    expect(two.improv).toBeCloseTo(8.5);
    // SPEC-ETUDES §2.4 + owner 2026-12-19: classical Repertoire 25 → 18, plus the former Études 10 (Études is Repertoire's
    // sub-area): classical 28, jazz 0, no Études share
    expect(two.repertoire).toBeCloseTo(21.5); // mean of classical 28 and jazz 15 (owner 2026-12-20)
    expect(two.etudes).toBeUndefined();
    expect(one.etudes ?? 0).toBe(0);
    // no pop track on the piano (v0.3): a pop main is the default track, a pop "also" adds none (as tracksFromFocus)
    expect(axesOf('keys', ['pop'])).toEqual(axesOf('keys', ['jazz']));
    expect(axesOf('keys', ['classical', 'pop'])).toEqual(axesOf('keys', ['classical']));
  });
  it('path rank: a chosen track is core; a chosen elective in style units; an unchosen side is not pushed', () => {
    const f = { main: 'jazz' as const, also: ['classical' as const, 'soul' as const] };
    expect([pathStyleRank(f, null, 'keys'), pathStyleRank(f, 'classical', 'keys'), pathStyleRank(f, 'brazil', 'keys'), pathStyleRank(f, 'soul', 'keys'), pathStyleRank(f, 'neworleans', 'keys')]).toEqual([0, 0, 0, 2, -1]);
    expect(pathStyleRank({ main: 'classical', also: [] }, 'jazz', 'keys')).toBe(-1);
  });
});

describe('T2: SUB_AREA shape', () => {
  it('first levels unchanged (Building chords from Level 1 since 2026-12-23: its Level 0 steps are Technique)', () => {
    expect(SUB_AREAS.map((s) => [s.id, SUB_AREA[s.id].first])).toMatchSnapshot();
  });
});
