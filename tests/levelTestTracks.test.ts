// The piano level test follows the learner's chosen tracks (tracksOf), and files the comp steps by the one step table
// (STEP_SUB). Owner definitions 2026-12-15: Comping is two hands and jazz only; every left-hand pattern is Solo piano
// (SPEC-SOLO-PIANO 1.1 / 1.3; SPEC-LEVEL-TEST section 8).
import { describe, expect, it } from 'vitest';
import { strandsFor } from '../src/engine/drills/levelTest';
import { SUB_AREA, subOf } from '../src/engine/subAreas';
import { tracksOf } from '../src/engine/styleFocus';

const ids = (tracks: readonly ('classical' | 'jazz')[]) => strandsFor('piano', tracks).map((s) => s.id);
const area = (level: string) => SUB_AREA[subOf(level)!].area;
const strand = (tracks: readonly ('classical' | 'jazz')[], id: string) => strandsFor('piano', tracks).find((s) => s.id === id);

describe('level test: sections follow the chosen tracks', () => {
  it('a classical-only learner never meets a jazz section, and has no Comping section at all', () => {
    const s = ids(['classical']);
    expect(s).not.toContain('comp');
    expect(s).not.toContain('lines');
    // SPEC-HARMONIZE v0.3: harmonize has a shared base and a classical ladder, so a classical-only learner meets it (jazz-only
    // rules stay out, below); SOLO v0.6 §10.6 item 8: inside the Solo piano section (Harmonize is a Solo sub-area)
    expect(s).not.toContain('reharm');
    expect(s).toContain('solo');
    expect(strandsFor('piano', ['classical']).find((x) => x.id === 'solo')!.rungs.some((r) => subOf(r.level) === 'reharm')).toBe(true);
    for (const x of strandsFor('piano', ['classical'])) for (const r of x.rungs) expect(area(r.level), r.level).not.toBe('comping');
  });
  it('a jazz-only learner gets Comping, Solo piano and the jazz lines; none of the classical-only chord steps', () => {
    const s = ids(['jazz']);
    expect(s).toEqual(expect.arrayContaining(['comp', 'solo', 'lines', 'chords']));
    const chords = strand(['jazz'], 'chords')!.rungs.map((r) => r.level);
    for (const c of ['cadences-2', 'cadences-4', 'cadences-5']) expect(chords).not.toContain(c);
  });
  it('both tracks: the shared sections once, the chosen tracks lists merged without a repeated step', () => {
    const all = strandsFor('piano', ['classical', 'jazz']);
    expect(new Set(all.map((x) => x.id)).size).toBe(all.length);
    const chords = strand(['classical', 'jazz'], 'chords')!.rungs.map((r) => r.level);
    expect(new Set(chords).size).toBe(chords.length);
    expect(chords).toEqual(expect.arrayContaining(['cadences-2', 'voicings-4']));
  });
  it('the tracks come from the one record (tracksOf): a classical main style gives the classical test', () => {
    const tracks = tracksOf({ styleFocus: { keys: { main: 'classical', also: [] } } } as never, 'keys').tracks;
    expect(tracks).toEqual(['classical']);
    expect(ids(tracks)).not.toContain('comp');
  });
});

describe('level test: comp steps are filed by STEP_SUB', () => {
  it('the Comping section holds only Comping-area steps or other areas, never a Solo sub-area step; Solo holds the left-hand steps', () => {
    for (const tracks of [['jazz'], ['classical', 'jazz']] as const) {
      for (const r of strand(tracks, 'comp')!.rungs) expect(area(r.level), r.level).not.toBe('solo');
      const solo = strand(tracks, 'solo')!.rungs.map((r) => r.level);
      for (const lh of ['voicings-11', 'voicings-14', 'accomp-3']) expect(solo, lh).toContain(lh);
      for (const r of strand(tracks, 'solo')!.rungs) expect(area(r.level), r.level).toBe('solo');
    }
  });
  it('the Solo section of a classical-only learner holds the left-hand pattern (Alberti) and no Comping-area step', () => {
    const solo = strand(['classical'], 'solo')!.rungs.map((r) => r.level);
    // accomp-3 (stride) is a jazz-tagged step: the classical track has the Alberti step and the touch step, and (SOLO v0.6
    // §10.6 item 8) the harmonize rule its learner meets, inside the section
    expect(solo).toEqual(['accomp-1', 'k-rbr-3', 'control-7']);
  });
  it('the SPEC-SOLO-PIANO 1.3 moves, re-filed by v0.6 §10.3, are in the step table (ids unchanged)', () => {
    for (const id of ['voicings-11', 'voicings-14', 'k-ctx-3', 'voicings-17', 'accomp-16']) expect(subOf(id), id).toBe('lhharmony');
    for (const id of ['k-souljazz-3', 'k-brazil-10', 'k-montuno-19']) expect(subOf(id), id).toBe('bass');
    for (const id of ['accomp-6', 'k-reharm-7']) expect(subOf(id), id).toBe('comping');
    expect(subOf('jazz-8')).toBe('chordmelody');
  });
});

describe('SPEC-MULTI-TRACK §3.3: the track-only check when a track is added', () => {
  it("asks only the new track's own V and O steps, never the shared core again", async () => {
    const { trackOnlyStrands } = await import('../src/engine/drills/levelTest');
    const { itemTrack } = await import('../src/engine/tracks');
    for (const t of ['jazz', 'classical'] as const) {
      const ss = trackOnlyStrands(t);
      expect(ss.length, t).toBeGreaterThan(0);
      for (const s of ss) for (const g of s.rungs) expect(itemTrack(g.level), `${t} ${s.id} ${g.level}`).toBe(t);
    }
    expect(trackOnlyStrands('classical').map((s) => s.id)).not.toContain('comp');
  });
});
