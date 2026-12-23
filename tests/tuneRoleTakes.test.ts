// SPEC-STANDARDS-LIBRARY v1.8 §13.1, §13.2 item 1, §13.5, §14.4, §14.12: a jazz tune's Role takes on the piano, built
// from the shared engines (src/engine/tuneRoleTakes.ts) and graded by components from the one measurement of the shared
// grader (src/engine/tunes/components.ts). Real generators, real analyzeTake, real take store.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import type { StandardEntry, StandardRecord } from '../src/content/standards/schema';
import { STANDARD_RECORDS, standardById } from '../src/engine/standardsLib';
import { contentTier } from '../src/engine/contentTier';
import { generate } from '../src/engine/drills/generate';
import { analyzeTake, expTimeMs } from '../src/engine/drills/analyze';
import { chartDrillData, headOfRef } from '../src/engine/drills/chartDrills';
import { headIn } from '../src/engine/heads';
import type { Drill, PlayedNote } from '../src/engine/drills/types';
import { STAGES } from '../src/engine/improv/stageLadder';
import { stageSpecOf } from '../src/engine/improv/stageGen';
import { COMP_WAYS, compWayAt, improvStageAt, planRoleTake, playableRoles, roleToStart, SOLO_WAYS, soloSubsFor, wayLevel } from '../src/engine/tuneRoleTakes';
import { addTake, emptyTuneStore, makeTake, realisationResult, roleCard, takeComponents, tunesTracks, withSoloImprov } from '../src/engine/tunes';

const rec = (id: string) => standardById(id) as StandardRecord;
const WITTCL = rec('what-is-this-thing-called-love'); // PD melody, swing, major
const SO_WHAT = rec('so-what'); // chords only, modal, minor
const STARDUST = rec('star-dust'); // ballad
const chordsOnly = (): StandardRecord => {
  const r = (STANDARD_SWING.find((x) => !('melody' in x && x.melody)) ?? WITTCL) as StandardRecord;
  return r;
};
const STANDARD_SWING: StandardEntry[] = ['avalon', 'blue-skies', 'dinah', 'rose-room', 'after-youve-gone', 'lover-come-back-to-me', 'i-got-rhythm-1930'].map((id) => standardById(id)!).filter(Boolean);
const tt = tunesTracks().find((t) => t.track === 'jazz' && t.roles.length === 3)!;
const [COMP, IMPROV, SOLO] = tt.roles.map((r) => r.id);
const formBars = (r: StandardEntry) => chartDrillData(`chart~std:${r.id}~shell~whole~comp~form`, 0)!.text.split('|').length;
const beatsOf = (d: Drill) => Math.max(...d.notes.map((n) => n.beat + n.dur));
const perfect = (d: Drill, bpm: number, hand?: 'L' | 'R'): PlayedNote[] =>
  d.notes.filter((n) => !hand || n.hand === hand).map((n) => ({ pitch: n.pitch, on: expTimeMs(d, n.beat, bpm), off: expTimeMs(d, n.beat + n.dur, bpm) - 20, vel: 80 }));

describe('Comp: the Comping ladder at the level (§13.2 item 1, PD-D §D1.3)', () => {
  it('each row is an existing step; its level is the step content tier, never a copied number', () => {
    for (const w of COMP_WAYS) expect(contentTier(w.step), w.step).toBe(wayLevel(w));
    expect(COMP_WAYS.map(wayLevel)).toEqual([...COMP_WAYS.map(wayLevel)].sort((a, b) => a - b));
  });
  it('picks the highest row at or below the level, so a swing tune is not always shells in Charleston', () => {
    const at = (W: number) => compWayAt(WITTCL, W)!;
    expect(at(2).step).toBe('k-first-11');
    expect(at(3)).toMatchObject({ voicing: 'shell', rhythm: 'charleston' });
    expect(at(4)).toMatchObject({ voicing: 'rootless', rhythm: 'charleston' });
    expect(at(5)).toMatchObject({ voicing: 'rootless', rhythm: 'garland' });
    expect(at(6)).toMatchObject({ voicing: 'guide' });
    expect(at(7)).toMatchObject({ voicing: 'rootless', rhythm: 'anticip' });
    expect(new Set([2, 3, 4, 5, 6, 7].map((W) => at(W).step)).size).toBe(6);
    expect(compWayAt(WITTCL, 1)).toBeNull();
  });
  it('modal comping only on a modal tune, two-hand ballad comping only on a ballad; equals rotate by the take count', () => {
    expect([0, 1].map((t) => compWayAt(SO_WHAT, 6, t)!.step).sort()).toEqual(['k-reharm-5', 'k-tune-2']);
    expect([0, 1, 2].every((t) => compWayAt(WITTCL, 6, t)!.step === 'k-tune-2')).toBe(true);
    expect([0, 1].map((t) => compWayAt(STARDUST, 7, t)!.step).sort()).toEqual(['k-gig-8', 'k-tune-4']);
    expect(compWayAt(WITTCL, 8)!.step).toBe('k-tune-4');
    expect(compWayAt(STARDUST, 8)!.step).toBe('k-ctx-13');
  });
  it("the tune's own comp way wins when it is a row at or below the level", () => {
    expect(compWayAt(WITTCL, 6, 0, { voicing: 'rootless', rhythm: 'charleston' })!.step).toBe('voicings-14');
    expect(compWayAt(WITTCL, 3, 0, { voicing: 'rootless', rhythm: 'charleston' })!.step).toBe('k-comp-1');
    expect(compWayAt(WITTCL, 6, 0, { voicing: 'drop2', rhythm: 'whole' })!.step).toBe('k-tune-2');
  });
  it('the take plays the whole form (not the first section) in the key; its level = the row level', () => {
    const p = planRoleTake({ rec: WITTCL, role: 'comp', keyPc: 2, W: 4, improvLevel: 4 })!;
    expect(p).toMatchObject({ level: 4, step: 'voicings-14', variant: { id: 'rootless~charleston' } });
    expect(p.drill.spec.kind).toBe(`chart~std:${WITTCL.id}~rootless~charleston~comp~form`);
    expect(formBars(WITTCL)).toBeGreaterThan(16);
    expect(beatsOf(p.drill)).toBeGreaterThan((formBars(WITTCL) - 1) * 4);
    expect(beatsOf(p.drill)).toBeLessThanOrEqual(formBars(WITTCL) * 4 + 1e-6);
    expect(p.drill.spec.key).toBe((2 - WITTCL.home.key + 12) % 12);
  });
});

describe('Improvise: the improvisation rule over LH roots (§13.1, §13.5)', () => {
  it('a lines stage at or below the level and the Improv level, over a written form, in the tune mode', () => {
    for (const W of [0, 2, 4, 6, 8]) {
      const si = improvStageAt(WITTCL, W, W)!;
      expect(STAGES[si].sub).toBe('lines');
      expect(STAGES[si].level).toBeLessThanOrEqual(W);
      expect(['chart', 'std']).toContain(STAGES[si].form.kind);
    }
    expect(STAGES[improvStageAt(WITTCL, 6, 3)!].level).toBe(3);
    const m = improvStageAt(SO_WHAT, 5, 5)!;
    expect(STAGES[m].mode === 'minor' || STAGES[m].mode === 'either').toBe(true);
  });
  it('the take: the stage rule over the whole form of the tune, one chorus, LH roots only, the stage item in its key', () => {
    const p = planRoleTake({ rec: WITTCL, role: 'improvise', keyPc: 2, W: 4, improvLevel: 4 })!;
    const si = improvStageAt(WITTCL, 4, 4)!;
    expect(p.drill.spec.family).toBe('k-istage');
    expect(p.drill.spec.tune).toEqual({ std: WITTCL.id });
    expect(p.drill.goal.stage).toBeTruthy();
    expect(p.drill.notes.every((n) => n.hand === 'L')).toBe(true);
    // the item id is the stage's own item in this key: the take credits the Improv item through the shared item path
    expect(p.drill.itemId).toBe(generate({ ...stageSpecOf(si, false), key: 2 }).itemId);
    expect(p.level).toBe(STAGES[si].level);
    expect(p.stageLevel).toBe(STAGES[si].level);
    expect(p.variant.id).toBe(`rule:${STAGES[si].code}`);
    // the LH roots follow the tune's chords: one chorus of the tune's whole form
    const bars = formBars(WITTCL);
    const end = beatsOf(p.drill);
    expect(end).toBeLessThanOrEqual(bars * 4 + 1e-6);
    expect(end).toBeGreaterThan((bars - 2) * 4);
  });
  it('a fresh take (the Drills frame regenerates a k-istage drill with a new salt) keeps the tune', () => {
    const p = planRoleTake({ rec: WITTCL, role: 'improvise', keyPc: 2, W: 4, improvLevel: 4 })!;
    const again = generate({ ...p.drill.spec, salt: 'take-2' });
    expect(again.spec.tune).toEqual({ std: WITTCL.id });
    expect(again.itemId).toBe(p.drill.itemId);
    expect(again.title.en.startsWith(WITTCL.title.en)).toBe(true);
  });
});

describe('Solo piano: an LH pattern per Solo sub-area + the RH by rights (§13.1, §14.12)', () => {
  it('the sub-areas this tune can be played in; Chord melody and Harmonize need the PD head', () => {
    expect(soloSubsFor(WITTCL, 6)).toEqual(['bass', 'lhharmony', 'chordmelody']);
    expect(soloSubsFor(WITTCL, 8)).toContain('reharm');
    expect(soloSubsFor(SO_WHAT, 6)).toEqual(['bass', 'lhharmony']);
    for (const ws of Object.values(SOLO_WAYS)) for (const w of ws) expect(contentTier(w.step), w.step).toBe(wayLevel(w));
  });
  it('not always stride: the pattern follows the sub-area and the level', () => {
    const lh = (sub: 'bass' | 'lhharmony', W: number) => planRoleTake({ rec: SO_WHAT, role: 'solo', keyPc: SO_WHAT.home.key, W, improvLevel: W, sub })!.variant.id;
    expect(lh('bass', 2)).toBe('walk-lh~four');
    expect(lh('bass', 6)).toBe('stride-walk~stride');
    expect(lh('lhharmony', 2)).toBe('shell~whole');
    expect(lh('lhharmony', 5)).toBe('rootless~reverse');
    expect(lh('lhharmony', 6)).toBe('stride-tenth~stride');
    expect(lh('lhharmony', 8)).toBe('stride-broken~stride');
  });
  it('a PD-melody tune: the LH pattern + the head melody in the RH, over the whole form, graded as notes', () => {
    const p = planRoleTake({ rec: WITTCL, role: 'solo', keyPc: 2, W: 3, improvLevel: 3, sub: 'lhharmony', turn: 0 })!;
    expect(p.variant).toEqual({ id: 'stride-single~stride', sub: 'lhharmony', rh: 'melody' });
    expect(p.level).toBe(contentTier('k-lh-8'));
    expect(p.ask).toEqual({ content: { lh: 'mixed' } });
    const head = headIn(headOfRef(`std:${WITTCL.id}`)!, 2, 'piano').notes;
    const R = p.drill.notes.filter((n) => n.hand === 'R');
    expect(R.map((n) => n.pitch)).toEqual(head.map((n) => n.pitch));
    // the LH stays under the melody
    for (const r of R) for (const l of p.drill.notes.filter((n) => n.hand === 'L' && n.beat < r.beat + r.dur && n.beat + n.dur > r.beat)) expect(l.pitch, `beat ${r.beat}`).toBeLessThan(r.pitch);
  });
  it('a chords-only tune: the LH pattern written + an improvised RH by the level rule (one take, the stage goal)', () => {
    // two Level 4 LH harmony patterns rotate take by take (stride in octaves, rootless in Charleston)
    expect(planRoleTake({ rec: SO_WHAT, role: 'solo', keyPc: SO_WHAT.home.key, W: 4, improvLevel: 4, sub: 'lhharmony', turn: 0 })!.variant.id).toBe('stride-octave~stride');
    expect(planRoleTake({ rec: SO_WHAT, role: 'solo', keyPc: SO_WHAT.home.key, W: 3, improvLevel: 3, sub: 'lhharmony', turn: 1 })!.variant.id).toBe('shell~charleston');
    const p = planRoleTake({ rec: SO_WHAT, role: 'solo', keyPc: SO_WHAT.home.key, W: 4, improvLevel: 4, sub: 'lhharmony', turn: 1 })!;
    expect(p.variant).toEqual({ id: 'rootless~charleston', sub: 'lhharmony', rh: 'improv' });
    expect(p.drill.spec.family).toBe('k-istage');
    expect(p.drill.spec.tune).toEqual({ std: SO_WHAT.id, lh: 'rootless~charleston' });
    expect(p.drill.goal.stage).toBeTruthy();
    expect(p.stageLevel).toBeLessThanOrEqual(4);
    expect(p.ask?.stageLevel).toBe(p.stageLevel);
    // the LH is the chart pattern (rootless voicings: several notes a hit), not the stage's roots
    const lh = chartDrillData(`chart~std:${SO_WHAT.id}~rootless~charleston~improv~form`, 0)!;
    expect(p.drill.notes.filter((n) => n.hand === 'L')).toHaveLength(lh.evs.reduce((a, e) => a + e.notes.length, 0));
  });
  it('Chord melody uses its own engine (k-harm triads under the head)', () => {
    const p = planRoleTake({ rec: WITTCL, role: 'solo', keyPc: WITTCL.home.key, W: 5, improvLevel: 5, sub: 'chordmelody' })!;
    expect(p.drill.spec.family).toBe('k-harm');
    expect(p.variant).toMatchObject({ id: 'hm-triad', sub: 'chordmelody', rh: 'melody' });
    expect(p.ask).toMatchObject({ whole: true, content: { voicedMelody: true } });
  });
});

describe('components of one take (§13.5, §14.4): each from the one measurement', () => {
  const p = planRoleTake({ rec: WITTCL, role: 'solo', keyPc: 2, W: 3, improvLevel: 3, sub: 'lhharmony', turn: 0 })!;
  const bpm = 100;
  it('all written notes played: LH and RH melody clean; the take clean with a head chorus and both stride parts', () => {
    const m = analyzeTake(p.drill, bpm, perfect(p.drill, bpm));
    const c = takeComponents(p.drill, m);
    expect(c).toMatchObject({ lh: true, rh: true, rhKind: 'melody' });
    const r = realisationResult(p.ask!, c, m.verdict === 'clean', 4);
    expect(r).toMatchObject({ clean: true, choruses: [{ kind: 'head', clean: true }], content: { lh: 'mixed', parts: { bass: true, chord: true } } });
    expect(r.improv).toBeUndefined();
  });
  it('the melody missed (LH only): the LH clean, the RH not; the take is not clean', () => {
    const m = analyzeTake(p.drill, bpm, perfect(p.drill, bpm, 'L'));
    const c = takeComponents(p.drill, m);
    expect(c).toMatchObject({ lh: true, rh: false, rhKind: 'melody' });
    expect(realisationResult(p.ask!, c, false, 4).clean).toBe(false);
  });
  it('an improvised RH with no notes fails its rule; the written LH still reads clean', () => {
    const q = planRoleTake({ rec: SO_WHAT, role: 'solo', keyPc: SO_WHAT.home.key, W: 4, improvLevel: 4, sub: 'lhharmony', turn: 1 })!;
    const m = analyzeTake(q.drill, 120, perfect(q.drill, 120, 'L'));
    const c = takeComponents(q.drill, m);
    expect(c).toMatchObject({ lh: true, rh: false, rhKind: 'improv' });
    const r = realisationResult(q.ask!, c, false, 4);
    expect(r).toMatchObject({ clean: false, choruses: [{ kind: 'improv', clean: false }], improv: { level: q.stageLevel, areaLevel: 4 } });
  });
});

describe('a real Solo take with an improvised RH fills Improvise in its key, once (§13.5 v1.8, S-R12)', () => {
  const q = planRoleTake({ rec: SO_WHAT, role: 'solo', keyPc: SO_WHAT.home.key, W: 4, improvLevel: 4, sub: 'lhharmony' })!;
  const r = realisationResult(q.ask!, { lh: true, rh: true, rhKind: 'improv' }, true, 4);
  const take = makeTake(SO_WHAT, { tuneId: SO_WHAT.id, role: SOLO, interval: 0, variant: q.variant, level: q.level, areaLevel: 4, bpm: 400, clean: r.clean, at: 5_000, choruses: r.choruses, content: r.content, ...(r.improv ? { improv: r.improv } : {}) });
  const byId = (id: string) => standardById(id);
  it('the take record: clean, a solo chorus, the stage level and the Improv area level', () => {
    expect(take).toMatchObject({ clean: true, choruses: [{ kind: 'improv', clean: true }], improv: { level: q.stageLevel, areaLevel: 4 } });
  });
  it('the Improvise card reads it in its key (in Solo piano), the same take id; Comp gets nothing', () => {
    const all = withSoloImprov(tt, [take]);
    expect(all).toHaveLength(2);
    expect(all[1]).toMatchObject({ role: IMPROV, id: take.id, fromRole: SOLO, key: take.key, level: q.stageLevel });
    expect(roleCard(IMPROV, all, SO_WHAT).key).toBe(take.key);
    expect(all.some((t) => t.role === COMP)).toBe(false);
  });
  it('stored twice (a reload, a sync merge): one take, the derived Improvise take once', () => {
    const s1 = addTake(tt, emptyTuneStore(), take, byId);
    const s2 = addTake(tt, s1, take, byId);
    expect(s2.takes).toHaveLength(1);
    expect(withSoloImprov(tt, withSoloImprov(tt, s2.takes)).filter((t) => t.role === IMPROV)).toHaveLength(1);
  });
  it('a melody Solo take fills nothing in Improvise', () => {
    const p = planRoleTake({ rec: WITTCL, role: 'solo', keyPc: 2, W: 3, improvLevel: 3, sub: 'lhharmony' })!;
    const rr = realisationResult(p.ask!, { lh: true, rh: true, rhKind: 'melody' }, true, 4);
    const t = makeTake(WITTCL, { tuneId: WITTCL.id, role: SOLO, interval: 2, variant: p.variant, level: p.level, areaLevel: 4, bpm: 400, clean: rr.clean, at: 6_000, choruses: rr.choruses, content: rr.content });
    expect(withSoloImprov(tt, [t])).toHaveLength(1);
  });
});

describe('every verified tune: each Role builds at every level it opens, or says it cannot', () => {
  it('no throw; a built take covers the whole form', () => {
    for (const id of ['what-is-this-thing-called-love', 'so-what', 'star-dust', chordsOnly().id]) {
      const r = rec(id);
      for (const W of [2, 4, 6, 8])
        for (const role of ['comp', 'improvise', 'solo'] as const) {
          const p = planRoleTake({ rec: r, role, keyPc: (r.home.key + 5) % 12, W, improvLevel: W, turn: 1 });
          if (!p) continue;
          expect(p.level, `${id} ${role} ${W}`).toBeLessThanOrEqual(W);
          expect(p.drill.notes.length).toBeGreaterThan(0);
        }
    }
  });
});

// Played run 2026-12-23: the daily workout's Repertoire block offered Comp at Levels 0-1, where no comping take can be planned
// (COMP_WAYS starts at Level 2): "Choose and start" came back to the same page while the block's clock ran.
describe('the roles a picker offers and starts (playableRoles, roleToStart)', () => {
  const ROLES = ['comp', 'improvise', 'solo'];
  it('every tune, every level, every key: a role offered is a role planned; none is offered at Level 0 that cannot be', () => {
    for (const rec of STANDARD_RECORDS)
      for (let W = 0; W <= 8; W++)
        for (const improvLevel of [null, 0, W]) {
          const on = playableRoles(ROLES, { rec, W, improvLevel });
          const tag = `${rec.id} W${W} improvisation ${improvLevel}`;
          expect(on.length, tag).toBeGreaterThan(0);
          if (W < 2) expect(on, tag).not.toContain('comp');
          else expect(on, tag).toContain('comp');
          for (const r of on) expect(planRoleTake({ rec, role: r as never, keyPc: (rec.home.key + (W % 12)) % 12, W, improvLevel }), `${tag} ${r}`).not.toBeNull();
          // the first role of the track asked for (the picker's default) always starts something
          expect(on, tag).toContain(roleToStart(on, 'comp'));
        }
  }, 120_000);
  it('the role asked for when it can be played, else the first that can, else none', () => {
    expect(roleToStart(['improvise', 'solo'], 'solo')).toBe('solo');
    expect(roleToStart(['improvise', 'solo'], 'comp')).toBe('improvise');
    expect(roleToStart([], 'comp')).toBeNull();
  });
  it('the app starts the block clock only with a planned take, and never leaves the start without a screen', () => {
    const app = readFileSync('src/ui/App.tsx', 'utf8').replace(/\r\n/g, '\n');
    const start = app.slice(app.indexOf('const startRepTune ='), app.indexOf('const chooseRep ='));
    expect(start).toContain('tuneStart({ ...tc, rec: standardById(tuneId), improvLevel: tuneImprovLevel(tc.tt), asked, byId: standardById })');
    expect(start).not.toMatch(/return;/);
    expect(start).toMatch(/if \(block\) startLive\(block\);\n    \};\n    if \(!openTuneRole\([^\n]*, planned\)\) pieceInstead\(\);/);
    const open = app.slice(app.indexOf('const openTuneRole ='), app.indexOf('const tuneTrackNow ='));
    expect(open).toMatch(/if \(!plan\) return false;\n    onPlanned\?\.\(\);/);
    expect(app).toMatch(/roles=\{\(repTunesTrack[^\n]*repRolesOf\(p\.ref\.tuneId\)\.includes\(r\)/);
  });
});
