// SPEC-PRACTICE-BY-SUBAREA v2 chunk B0 (PIANO-SUBAREAS §6): the piano sub-area ids, STEP_SUB over every shown step, the
// helpers, and the no-two-layers pin against the live area map (axes.ts) until the promotion chunk switches to it. The
// gating-cell guard (SPEC Q15) is in tests/calibCells.test.ts.
import { describe, expect, it } from 'vitest';
import { shownFamilies } from '../src/engine/drills/plan';
import { AXES, axisOfFamily } from '../src/engine/axes';
import { techSubOf } from '../src/engine/techniqueAreas';
import { axisRankStageA, type AxisExercise, type AxisPass } from '../src/engine/axisRank';
import { familySubs, firstLevelOf, gatingSubs, isPianoSub, STEP_SUB, SUB_AREA, SUB_AREAS, subOf, subsOfArea, type PianoSubId } from '../src/engine/subAreas';
import { stepsOfSub } from '../src/engine/subAreaLevels';
import { subCore, subLevel } from '../src/engine/progressView';
import { STAGES } from '../src/engine/improv/stageLadder';

const shown = shownFamilies({ instrument: 'piano' }).flatMap((f) => f.levels.map((l) => ({ id: l.id, fam: f.id })));
const fam = (ns: Record<string, number[]>): string[] => Object.entries(ns).flatMap(([f, xs]) => xs.map((n) => `${f}-${n}`));

describe('sub-area ids', () => {
  it('29 sub-areas in the ten piano areas, ids unique, names en + he (SPEC-REHARM v2: reharm; STANDARDS §14.2: standards; SOLO v0.6: four Solo rows; owner 2026-12-19: Études is a sub-area of Repertoire)', () => {
    expect(SUB_AREAS).toHaveLength(29);
    expect(new Set(SUB_AREAS.map((s) => s.id)).size).toBe(29);
    expect(subsOfArea('repertoire')).toEqual(['pieces', 'etudes', 'standards', 'memory']);
    expect(subsOfArea('solo')).toEqual(['bass', 'lhharmony', 'reharm', 'chordmelody']);
    expect(subsOfArea('harmony')).toEqual(['build', 'connect']);
    const areas = AXES.keys.map((a) => a.id);
    for (const s of SUB_AREAS) {
      expect(areas, s.id).toContain(s.area);
      expect(s.name.en.trim(), s.id).not.toBe('');
      expect(s.name.he.trim(), s.id).not.toBe('');
      // one name, English in every UI language, in its own isolate in a Hebrew line (owner 2026-12-17, 12-22)
      expect(s.name.he, s.id).toBe(`\u2068${s.name.en}\u2069`);
    }
    for (const a of areas) expect(subsOfArea(a as never).length, a).toBeGreaterThan(0);
    expect(subsOfArea('byear')).toEqual(['melodic', 'harmonic', 'transpose', 'sing']);
  });
  it('key kinds follow SPEC §3.1 (transpose key-based, AUDIT-BY-EAR §4.9)', () => {
    const kind = (k: string) => SUB_AREAS.filter((s) => s.keyKind === k).map((s) => s.id);
    // B3b (owner 2026-12-12): Sight-reading and melody / harmony by ear are key-based with fresh content (`fresh`)
    expect(kind('key')).toEqual(['scales', 'arpeggios', 'fingers', 'hands', 'build', 'connect', 'comping', 'bass', 'lhharmony', 'reharm', 'chordmelody', 'vocabulary', 'lines', 'melodic', 'harmonic', 'transpose', 'reading']);
    expect(SUB_AREAS.filter((s) => s.fresh).map((s) => s.id)).toEqual(['melodic', 'harmonic', 'reading']);
    expect(kind('free')).toEqual(['dynamics', 'balance', 'articulation', 'pedal', 'pulse', 'subdivision', 'oddmeter']);
    expect(kind('fresh')).toEqual(['sing']);
    expect(kind('outside')).toEqual(['pieces', 'etudes', 'standards', 'memory']);
  });
});

describe('STEP_SUB', () => {
  it('every shown piano step has exactly one sub-area, and every row is a shown step', () => {
    // 839 drill steps (807 + B10's 16 + SPEC-PIANO-DEPTH's new steps: k-indep-14, control-28…30, k-pedal-4…7, k-rhythm-8…15) + the improvisation stages (B5: SPEC §5.2, stages come on top of §6.2's drill steps)
    // + SPEC-REHARM v2: 42 k-rbr rule steps (k-rbr-43, the chorale, waits for G-R8) + SPEC-HARMONIZE's 9 (k-rbr-44…52)
    // + SPEC-LH-FOUNDATIONS §4's 23 (H1–H7, S1–S12, C1; H8 not built)
    // + v0.2's 30 (k-sharm-71, k-comp-17/18, the RH rungs k-tex-28…46, k-comp-11/12, accomp-19/20; Q2: k-tex-26/27/55/56)
    // + SPEC-HARMONY-ORDER v0.2 §3.1's 6 stage steps (k-sharm-72…77)
    // + AUDIT-TECH-CANON §6's 12 (arpeggios-24…31, scales-41/42, fingers-19/20) and the classical left hand's 17 (accomp-21…37)
    // + AUDIT-PIANO-READY S4's 14 (control-22, -23, -31…34; k-ear-24…29; k-rhythm-26, -27)
    // + the classical harmony gaps' 12 (cadences-17…28: Building chords L6–8, Connecting chords L8)
    // + the classical melody-by-ear rows' 4 (k-ear-30…33: By ear · melodic L4, L5, L7, L8)
    // + Touch above Level 4's 10 (owner 2026-12-22: control-24, -25, -35…42; balance L5–8, dynamics L8)
    expect(shown).toHaveLength(850 + 42 + 9 + 23 + 30 + 6 + 12 + 17 + 14 + 12 + 4 + 10 + STAGES.length);
    const ids = shown.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(Object.keys(STEP_SUB).sort()).toEqual([...ids].sort());
  });
  it('no unknown ids; no drill step in sing or memory (credit-only / run mode)', () => {
    for (const [id, sub] of Object.entries(STEP_SUB)) expect(isPianoSub(sub), id).toBe(true);
    expect(stepsOfSub('sing')).toEqual([]);
    expect(stepsOfSub('memory')).toEqual([]);
  });
  it('By ear splits by content (AUDIT-BY-EAR §5)', () => {
    expect(stepsOfSub('transpose')).toEqual(['k-ear-17', 'k-ear-18', 'k-ear-19', 'k-ear-8', 'k-ear-20', 'k-ear-21', 'k-ear-22', 'k-ear-23']);
    expect(fam({ 'k-ear': [5, 6, 7, 10, 11, 12, 13, 14, 15, 16] }).every((id) => STEP_SUB[id] === 'harmonic')).toBe(true);
    expect(fam({ 'k-ear': [1, 2, 3, 4, 9], 'k-phrase': [1, 2, 3, 4, 5, 6, 7, 8] }).every((id) => STEP_SUB[id] === 'melodic')).toBe(true);
  });
  it('subOf reads levels, rungs and single-sub-area transfer records; never guesses', () => {
    expect(subOf('scales-3')).toBe('scales');
    expect(subOf('scales-3#r5')).toBe('scales');
    expect(subOf('xfer:scales:4')).toBe('scales');
    expect(familySubs('k-sharm').length).toBeGreaterThan(1);
    expect(subOf('xfer:k-sharm:4')).toBeUndefined();
    expect(subOf('g-scales-1')).toBeUndefined();
    expect(subOf('nope')).toBeUndefined();
  });
});

describe('no two layers: STEP_SUB against the live area map', () => {
  // The PIANO-SUBAREAS moves that the live area rank (axes.ts axisOfFamily) does not make yet: the promotion chunk switches
  // the rank to SUB_AREA[STEP_SUB[id]].area and deletes this list. SKILLS-FIX K1 made `k-switch` and the all-3rds
  // k-sharm levels (1–6) Technique, as STEP_SUB has them, so they left the list.
  const PENDING = fam({
    // (k-first-10, block chords, ranks in Harmony since 2026-12-25: areaMap LEVEL_HOME)
    'k-first': [7, 8, 9, 11],
    harris: [1, 25, 26],
    // SPEC-REHARM v2 §2: k-reharm-18 moved to Reharm (Harmony), where axisOfFamily has it
    // SPEC-SOLO-PIANO 1.3 (the step table moves; the live rank follows in the promotion chunk): accomp-6 and k-reharm-7 to Comping, the LH-alone comp steps
    // (voicings, k-ctx-3, k-souljazz, k-brazil, k-montuno-19) to Solo lefthand, voicings-17 to Solo melodychords, jazz-8 to Improv lines
    accomp: [6],
    'k-reharm': [7, 21],
    // SOLO v0.6 §10.3 (the v0.5 moves landed with it): k-bebop-7/11, k-solo-11/12 and k-comp-1/2/6/7/8 to Solo · LH harmony;
    // §10.6 item 7 moved k-harm, the Harmonize steps and jazz-8 in the live map too, so they left this list (k-harm-1, the
    // melody alone, is Repertoire in both: LEVEL_HOME, SKILL-MAP v7.2)
    'k-bebop': [7, 11],
    // (owner 2026-12-23: k-solo-11/12 are Solo piano in both, LEVEL_HOME)
    // (+ SPEC-LH-FOUNDATIONS §4, Q1: an LH-alone step lives in the sub-area of the step it prepares: k-comp-9, k-brazil-15,
    // k-montuno-30…34, k-harrisline-37, k-pop-7)
    // (+ v0.2 §12.5: the RH rungs over the comp rhythms live with their R4 steps in LH harmony: k-comp-11, 12)
    'k-comp': [1, 2, 6, 7, 8, 9, 11, 12],
    'k-brazil': [1, 10, 15],
    'k-montuno': [19, 30, 31, 32, 33, 34],
    'k-souljazz': [1, 2, 3, 4, 5, 6, 7],
    voicings: [11, 14, 17],
    'k-theory': [1, 4, 6, 7, 8, 9, 10],
    jazz: [3, 4, 5],
    'k-vocab': [1, 10],
    'k-indep': [7, 12],
    'k-sharm': [27, 28, 29, 30, 45, 46],
    'k-ctx': [3, 7, 11, 12, 13],
    'k-harrisline': [8, 9, 37],
    'k-tpair': [10, 12, 17, 18],
    // (2026-12-23: a piece area never holds a drill step's rank, so k-tune, k-gig, k-keylick and k-pop 1–5 left this list)
    'k-pop': [6, 7],
    'k-gospel': [12],
    'k-cadlib': [7, 11, 13, 19],
  });
  it('the area of every other step equals axisOfFamily', () => {
    const differ = shown.filter((s) => SUB_AREA[STEP_SUB[s.id]].area !== axisOfFamily('keys', s.fam, s.id)).map((s) => s.id);
    expect(differ.sort()).toEqual([...PENDING].sort());
  });
  it("Technique: fingers and hands are today's independence (techSubOf), except the listed moves", () => {
    const LEGACY: Record<PianoSubId, string> = { scales: 'scales', arpeggios: 'arpeggios', fingers: 'independence', hands: 'independence' } as Record<PianoSubId, string>;
    const differ = shown.filter((s) => SUB_AREA[STEP_SUB[s.id]].area === 'technique' && axisOfFamily('keys', s.fam, s.id) === 'technique' && techSubOf('keys', s.id) !== LEGACY[STEP_SUB[s.id]]).map((s) => s.id);
    // k-first five-finger steps (FAM_SUB k-first = scales) and the thumb-passing fingers-7 / -8 (scales)
    expect(differ.sort()).toEqual(['fingers-7', 'fingers-8', 'k-first-1', 'k-first-2', 'k-first-5', 'k-first-6'].sort());
  });
});

describe('gates', () => {
  it('first levels and tracks (SPEC Q5, CALIBRATION §8.5, AUDIT-BY-EAR §6.1, SPEC-TRACKS §2: Comping is O-jazz)', () => {
    expect(firstLevelOf('comping', 'jazz')).toBe(2);
    expect(firstLevelOf('comping')).toBe(2);
    expect(firstLevelOf('comping', 'classical')).toBeNull();
    expect(firstLevelOf('oddmeter')).toBe(6);
    expect(firstLevelOf('transpose')).toBe(1);
    expect(firstLevelOf('harmonic')).toBe(3);
    expect(firstLevelOf('memory')).toBe(8);
    expect(firstLevelOf('sing')).toBeNull();
    expect(SUB_AREA.sing.gates).toBe(false);
  });
  it('gatingSubs grows by level and track; sing never gates', () => {
    expect(gatingSubs(0, 'jazz')).toEqual(['scales', 'arpeggios', 'fingers', 'dynamics', 'articulation', 'pulse', 'connect', 'bass', 'lines', 'melodic', 'reading', 'pieces', 'standards']);
    expect(gatingSubs(1, 'jazz')).toEqual(expect.arrayContaining(['hands', 'balance', 'transpose', 'build'])); // build: from L1 (owner 2026-12-23)
    expect(gatingSubs(2, 'jazz')).toContain('comping');
    for (let L = 0; L <= 8; L++) for (const o of ['comping', 'lines', 'vocabulary'] as const) expect(gatingSubs(L, 'classical')).not.toContain(o);
    expect(gatingSubs(5, 'jazz')).not.toContain('oddmeter');
    expect(gatingSubs(6, 'jazz')).toContain('oddmeter');
    expect(gatingSubs(7, 'jazz')).not.toContain('memory');
    const all = gatingSubs(8, 'jazz');
    expect(all).toHaveLength(27);
    expect(all).not.toContain('sing');
  });
});

describe('subLevel: the one rank engine on the sub-area', () => {
  const ex = (id: string, tier: number): AxisExercise => ({ id, tier, keys: 12, available: true }) as AxisExercise;
  const pass = (exerciseId: string, tier: number, key: number): AxisPass => ({ exerciseId, tier, key, at: 1 });
  // Technique exercises across two sub-areas; passes only on scales
  const exercises = [ex('scales-1', 0), ex('scales-2', 0), ex('k-first-3', 0), ex('fingers-1', 0), ex('fingers-2', 0), ex('k-first-5', 0)];
  const passes = [pass('scales-1', 0, 0), pass('scales-1', 0, 7), pass('scales-2', 0, 0), pass('k-first-3', 0, 0)];
  it('equals axisRankStageA on the filtered exercises and passes', () => {
    const own = axisRankStageA({ exercises: exercises.filter((e) => STEP_SUB[e.id] === 'scales'), passes, rankHW: null, placedTier: null, courseTop: 8, started: true, barHW: null });
    expect(subCore({ exercises, passes }, 'scales')).toEqual(own);
    expect(subLevel({ exercises, passes }, 'scales')).toBe(own.rank);
  });
  it("another sub-area's passes never count", () => {
    expect(subLevel({ exercises, passes }, 'fingers')).toBeNull();
    expect(subCore({ exercises, passes }, 'fingers').status).toBe('not-started');
  });
});
