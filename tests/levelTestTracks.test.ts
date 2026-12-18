// The piano level test follows the learner's chosen tracks (tracksOf), and files the comp steps by the one step table
// (STEP_SUB). Owner definitions 2026-12-15: Comping is two hands and jazz only; every left-hand pattern is Solo piano
// (SPEC-SOLO-PIANO 1.1 / 1.3; SPEC-LEVEL-TEST section 8). Since SPEC-LEVEL-TEST-ADAPTIVE v0.4 the test is the registry's
// tested units (testUnits with the learner's tracks), not hand-written sections.
import { describe, expect, it } from 'vitest';
import { SUB_AREA, subOf } from '../src/engine/subAreas';
import { tracksOf } from '../src/engine/trackRecord';
import { levelTestUnits } from './levelTest/reach';

type Tracks = readonly ('classical' | 'jazz')[];
const units = (tracks: Tracks) => levelTestUnits('piano', { tracks });
const areas = (tracks: Tracks) => new Set(units(tracks).map((u) => u.area));
const area = (level: string) => SUB_AREA[subOf(level)!].area;
const stepsIn = (tracks: Tracks, a: string) => units(tracks).filter((u) => u.area === a).flatMap((u) => u.steps.map((s) => s.id));

describe('level test: units follow the chosen tracks', () => {
  it('a classical-only learner never meets a jazz unit, and has no Comping unit at all', () => {
    const a = areas(['classical']);
    expect(a.has('comping')).toBe(false);
    expect(a.has('improv')).toBe(false);
    for (const u of units(['classical'])) expect(u.track === null || u.track === 'classical', u.key).toBe(true);
    // SPEC-HARMONIZE v0.3: harmonize has a shared base and a classical ladder, so a classical-only learner meets it (jazz-only
    // rules stay out, below); SOLO v0.6 §10.6 item 8: Harmonize is a Solo sub-area
    expect(a.has('solo')).toBe(true);
    expect(units(['classical']).some((u) => u.area === 'solo' && u.steps.some((s) => subOf(s.id) === 'reharm'))).toBe(true);
    for (const u of units(['classical'])) for (const s of u.steps) expect(area(s.id), s.id).not.toBe('comping');
  });
  it('a jazz-only learner gets Comping, Solo piano, the jazz lines and Harmony; none of the classical-only chord steps', () => {
    const a = areas(['jazz']);
    for (const x of ['comping', 'solo', 'improv', 'harmony']) expect(a.has(x), x).toBe(true);
    expect(units(['jazz']).some((u) => u.sub === 'lines')).toBe(true);
    const chords = stepsIn(['jazz'], 'harmony');
    for (const c of ['cadences-2', 'cadences-4', 'cadences-5']) expect(chords).not.toContain(c);
  });
  it('both tracks: the shared units once, the chosen tracks merged without a repeated unit or step', () => {
    const all = units(['classical', 'jazz']);
    expect(new Set(all.map((u) => u.key)).size).toBe(all.length);
    for (const u of all) expect(new Set(u.steps.map((s) => s.id)).size, u.key).toBe(u.steps.length);
    for (const u of all.filter((x) => x.track === null)) expect(all.filter((x) => x.sub === u.sub).length, u.sub).toBe(1);
    expect(stepsIn(['classical', 'jazz'], 'harmony')).toEqual(expect.arrayContaining(['cadences-2', 'voicings-4']));
  });
  it('the tracks come from the one record (tracksOf): a classical main style gives the classical test', () => {
    const tracks = tracksOf({ styleFocus: { keys: { main: 'classical', also: [] } } } as never, 'keys').tracks;
    expect(tracks).toEqual(['classical']);
    expect(areas(tracks as Tracks).has('comping')).toBe(false);
  });
});

describe('level test: comp steps are filed by STEP_SUB', () => {
  it('the Comping units hold no Solo sub-area step; the Solo units hold the left-hand steps and only Solo steps', () => {
    for (const tracks of [['jazz'], ['classical', 'jazz']] as const) {
      for (const id of stepsIn(tracks, 'comping')) expect(area(id), id).not.toBe('solo');
      const solo = stepsIn(tracks, 'solo');
      for (const lh of ['voicings-11', 'voicings-14', 'accomp-3']) expect(solo, lh).toContain(lh);
      for (const id of solo) expect(area(id), id).toBe('solo');
    }
  });
  it('the Solo units of a classical-only learner hold the left-hand pattern (Alberti) and no Comping-area step', () => {
    const solo = stepsIn(['classical'], 'solo');
    // accomp-3 (stride) is a jazz-tagged step: the classical track has the Alberti step and (SOLO v0.6 §10.6 item 8)
    // the harmonize rule its learner meets
    expect(solo).toEqual(expect.arrayContaining(['accomp-1', 'k-rbr-3']));
    expect(solo).not.toContain('accomp-3');
    for (const id of solo) expect(area(id), id).not.toBe('comping');
  });
  it('the SPEC-SOLO-PIANO 1.3 moves, re-filed by v0.6 §10.3, are in the step table (ids unchanged)', () => {
    for (const id of ['voicings-11', 'voicings-14', 'k-ctx-3', 'voicings-17', 'accomp-16']) expect(subOf(id), id).toBe('lhharmony');
    for (const id of ['k-souljazz-3', 'k-brazil-10', 'k-montuno-19']) expect(subOf(id), id).toBe('bass');
    for (const id of ['accomp-6', 'k-reharm-7']) expect(subOf(id), id).toBe('comping');
    expect(subOf('jazz-8')).toBe('chordmelody');
  });
});

describe('SPEC-MULTI-TRACK §3.3: a track added later has its own units', () => {
  it("each track has units of its own (V and O), and a classical track has no Comping unit", () => {
    for (const t of ['jazz', 'classical'] as const) expect(units([t]).filter((u) => u.track === t).length, t).toBeGreaterThan(0);
    expect(units(['classical']).filter((u) => u.track === 'classical').some((u) => u.area === 'comping')).toBe(false);
  });
});
