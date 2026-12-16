// SPEC-STANDARDS-LIBRARY v1.6 §13.7 (R1-R9) and §14.11 (S-R1-S-R7): the Roles of a tune, the Role card, the tune chip, the
// target tempo and the tunes Repertoire rank, on the one engine (src/engine/tunes/). T5' stays in standardsLibrary.test.ts.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import type { StandardEntry, StandardRecord } from '../src/content/standards/schema';
import { standardById, STANDARD_RECORDS } from '../src/engine/standardsLib';
import { feelClassOf, targetTempo } from '../src/engine/standardsLib/targetTempo';
import { targetBpm } from '../src/engine/standardsLib/difficulty';
import { AVG_FLOOR, AVG_MEAN, itemScore } from '../src/engine/passByAverage';
import { firstLevelOf, gatingSubs, subInTrack, SUB_AREA } from '../src/engine/subAreas';
import { dirsOk, type AxisExercise, type AxisPass } from '../src/engine/axisRank';
import { tunesRank } from '../src/engine/progressView';
import {
  hasPdMelody, homeSoloSub, newCounts, openRoles, roleCard, roleOpensAt, roleTakeCredit, takeDir, tuneChip, tuneItemScore, tunePassId, tunesExercises, tunesPasses, tuneStates, tunesTierChecks, tunesTrackOf, tunesTracks, tuneTagsOf,
  type RoleTake, type TunesTrack,
} from '../src/engine/tunes';

const base = standardById('autumn') as StandardRecord;
/** A test record on Autumn Leaves' changes (functional, not modal) with a wide tempo range. */
const rec = (id: string, over: Partial<StandardRecord> = {}): StandardRecord => ({ ...base, id, status: 'verified', home: { ...base.home, key: 0, minor: false }, tempo: { lo: 100, hi: 320, basis: 'test' }, bpm: 140, ...over });
const PD = { headId: 'x', verification: { firstPublished: 1929, notice: 'none', periodSheet: 'https://example.org', leadSheetAgrees: 'all bars', sources: ['freedjazz.org'], checked: '2026-12-16' } };

const piano = (): TunesTrack => {
  const tt = tunesTracks().find((t) => t.track === 'jazz' && t.roles.length === 3);
  if (!tt) throw new Error('no piano tunes track');
  return tt;
};
const [COMP, IMPROV, SOLO] = piano().roles.map((r) => r.id);

const take = (over: Partial<RoleTake>): RoleTake => ({ tuneId: 't', role: COMP, at: 1_000, bpm: 200, key: 0, clean: true, level: 3, areaLevel: 8, ...over });
const AT = Date.parse('2026-12-16T10:00:00Z');

describe('the TunesTrack config (registry)', () => {
  it('the piano jazz tunes track: three Roles, the direction Role is a realisation Role, memory from Level 8', () => {
    const tt = piano();
    expect(tt.sub).toBe('standards');
    expect(tt.roles.find((r) => r.id === tt.directionRole)?.credit).toBe('realisation');
    expect(tt.memoryFrom).toBe(8);
    expect(tunesTrackOf(tt.course, 'jazz')).toEqual(tt);
    expect(tunesTrackOf(tt.course, 'classical')).toBeNull();
    // Comp opens with Comping (L2), Improvise and Solo at L0
    expect(roleOpensAt(tt, tt.roles[0])).toBe(2);
    expect(openRoles(tt, 1)).toEqual([IMPROV, SOLO]);
    expect(openRoles(tt, 2)).toEqual([COMP, IMPROV, SOLO]);
  });
});

describe('Role takes and what they credit (R1-R4)', () => {
  const tt = piano();
  const r = rec('t');
  it('R1 a Comp take writes a Comping item and the Comp card, never a solo: record', () => {
    const c = roleTakeCredit(tt, take({ role: COMP, level: 3 }), r, false);
    expect(c.areaItem).toEqual({ area: 'comping', level: 3 });
    expect(c.card.level).toBe(3);
    expect(c.solo).toEqual([]);
    expect(c.dir).toBeNull();
  });
  it('R2 a Solo take with an LH voicing pattern writes solo: records and vocabulary credit, never the Comping level', () => {
    const c = roleTakeCredit(tt, take({ role: SOLO, level: 4, at: AT, content: { lh: 'voicings' } }), r, false);
    expect(c.areaItem).toBeNull();
    expect(c.solo).toEqual([{ sub: 'lhharmony', record: 'solo:lhharmony:t:4' }]);
    expect(c.vocabulary).toBe(true);
    expect(c.time).toBe(false);
    expect(c.shadow).toBe(true);
    // a comp-rhythm LH is the same home; chord melody and harmonize are added by RH content
    const c2 = roleTakeCredit(tt, take({ role: SOLO, level: 5, content: { lh: 'comprhythm', voicedMelody: true, reharm: true } }), r, true);
    expect(c2.solo.map((x) => x.sub)).toEqual(['lhharmony', 'chordmelody', 'reharm']);
    // not clean: no record, no vocabulary
    expect(roleTakeCredit(tt, take({ role: SOLO, clean: false, content: { lh: 'voicings' } }), r, false).solo).toEqual([]);
  });
  it('R3 a Solo take with an LH bass line writes Solo (Bass) + Time; a mixed pattern credits by component', () => {
    const c = roleTakeCredit(tt, take({ role: SOLO, level: 4, content: { lh: 'bassline' } }), r, false);
    expect(c.solo.map((x) => x.sub)).toEqual(['bass']);
    expect(c.time).toBe(true);
    expect(c.vocabulary).toBe(false);
    const stride = roleTakeCredit(tt, take({ role: SOLO, level: 6, content: { lh: 'mixed', parts: { bass: true, chord: true } } }), r, false);
    expect(stride.solo.map((x) => x.record)).toEqual(['solo:lhharmony:t:6', 'solo:bass:t:6']);
    const badBass = roleTakeCredit(tt, take({ role: SOLO, level: 6, content: { lh: 'mixed', parts: { bass: false, chord: true } } }), r, false);
    expect(badBass.solo.map((x) => x.sub)).toEqual(['lhharmony']);
    expect(badBass.time).toBe(false);
  });
  it('R4 an Improvise take writes an Improv item only, and never sets a direction', () => {
    const c = roleTakeCredit(tt, take({ role: IMPROV, level: 2, choruses: [{ kind: 'improv', clean: true }] }), r, true);
    expect(c.areaItem).toEqual({ area: 'improv', level: 2 });
    expect(c.solo).toEqual([]);
    expect(c.dir).toBeNull();
    expect(c.vocabulary || c.time).toBe(false);
  });
});

describe('the Role card, the target tempo and the chip (R5-R9)', () => {
  const r = rec('t');
  it('R5 a clean take below the level target raises the top clean tempo, not the card level', () => {
    const target = targetTempo(r, 4);
    const slow = roleCard(COMP, [take({ level: 4, bpm: target - 10 })], r);
    expect(slow).toMatchObject({ level: null, topBpm: target - 10 });
    const both = roleCard(COMP, [take({ level: 4, bpm: target - 10 }), take({ level: 3, bpm: targetTempo(r, 3), at: 2_000 })], r);
    expect(both.level).toBe(3);
    expect(both.topBpm).toBe(target - 10);
    expect(roleCard(COMP, [take({ level: 4, bpm: target })], r).level).toBe(4);
    // a take not clean counts for neither
    expect(roleCard(COMP, [take({ level: 4, bpm: 300, clean: false })], r)).toMatchObject({ level: null, topBpm: null });
  });
  it('R6 chip = the lowest card among the open Roles; a Role not yet open is not required; the chip never drops when a Role opens', () => {
    const tt = piano();
    const cards = [roleCard(COMP, [], r), roleCard(IMPROV, [take({ role: IMPROV, level: 2, bpm: 300 })], r), roleCard(SOLO, [take({ role: SOLO, level: 4, bpm: 300 })], r)];
    // Level 1: Comp is not open, so the chip is the lower of Improvise and Solo
    expect(tuneChip(cards, openRoles(tt, 1))).toBe(2);
    // Level 2: Comp opens with no card: the chip holds where it was shown, and nothing is shown missing below it
    expect(tuneChip(cards, openRoles(tt, 2), 2)).toBe(2);
    expect(tuneChip(cards, openRoles(tt, 2))).toBeNull();
    // Comp reaches a lower level than the chip shown: the chip never drops
    const withComp = [roleCard(COMP, [take({ level: 1, bpm: 300 })], r), ...cards.slice(1)];
    expect(tuneChip(withComp, openRoles(tt, 2), 2)).toBe(2);
    // once every open Role is above, the chip rises with the lowest
    const up = [roleCard(COMP, [take({ level: 5, bpm: 300 })], r), roleCard(IMPROV, [take({ role: IMPROV, level: 3, bpm: 300 })], r), cards[2]];
    expect(tuneChip(up, openRoles(tt, 5), 2)).toBe(3);
  });
  it('R7 a ballad target is the same at every level (its own tempo); other feels climb and stay inside the range', () => {
    const ballad = rec('b', { feel: 'ballad', style: 'ballad', bpm: 60, tempo: { lo: 50, hi: 70, basis: 'test' } });
    expect(feelClassOf(ballad)).toBe('ballad');
    expect(new Set([0, 1, 2, 3, 4, 5, 6, 7, 8].map((l) => targetTempo(ballad, l)))).toEqual(new Set([60]));
    const med = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((l) => targetTempo(r, l));
    for (let i = 1; i < med.length - 1; i++) expect(med[i]).toBeGreaterThanOrEqual(med[i - 1]);
    expect(med[8]).toBe(100); // L8 = the record's tempo.lo
    expect(Math.max(...med)).toBeLessThanOrEqual(r.tempo.hi);
    // the one ladder: the difficulty order's target is this one at the tune's own level
    for (const e of STANDARD_RECORDS) expect(targetBpm(e)).toBe(targetTempo(e, e.level));
  });
  it('13.4.2 the per-tune override replaces the ladder at the levels it names; every override names a basis and stays inside the range at L8', () => {
    const g = rec('g', { targetTempo: { byLevel: { 2: 90, 8: 280 }, basis: 'test' } });
    expect(targetTempo(g, 2)).toBe(90);
    expect(targetTempo(g, 3)).toBe(targetTempo(rec('g'), 3));
    expect(targetTempo(g, 8)).toBe(280);
    expect(targetTempo(rec('h', { targetTempo: { byLevel: { 4: 999 }, basis: 'test' } }), 4)).toBe(320);
    for (const e of STANDARD_RECORDS) {
      if (!e.targetTempo) continue;
      expect(e.targetTempo.basis.trim(), e.id).not.toBe('');
      const at8 = targetTempo(e, 8);
      expect(at8 >= e.tempo.lo && at8 <= e.tempo.hi, e.id).toBe(true);
    }
  });
  it('R8 a Role card never shows a level above the learner area level when the take was played; it rises only from a new take', () => {
    const c = roleCard(SOLO, [take({ role: SOLO, level: 6, areaLevel: 3, bpm: 300 })], r);
    expect(c.level).toBe(3);
    // no area level yet: no level on the card (the tempo still counts)
    expect(roleCard(SOLO, [take({ role: SOLO, level: 0, areaLevel: null, bpm: 300 })], r)).toMatchObject({ level: null, topBpm: 300 });
    // the area level rising later does not lift the card: the take carries its own cap
    expect(roleCard(SOLO, [take({ role: SOLO, level: 6, areaLevel: 3, bpm: 300 })], r).level).toBe(3);
  });
  it('R9 a protected melody is never served in the Solo Role: head choruses on a non-PD tune fill no melody slot; the RH improvises', () => {
    const prot = rec('p', { year: 1945 });
    expect(hasPdMelody(prot)).toBe(false);
    expect(hasPdMelody(rec('pd', { melody: PD }), new Date('2026-12-16'))).toBe(true);
    expect(takeDir({ choruses: [{ kind: 'head', clean: true }] }, false)).toBeNull();
    expect(takeDir({ choruses: [{ kind: 'head', clean: true }, { kind: 'improv', clean: true }] }, false)).toBe('improv');
    expect(takeDir({ choruses: [{ kind: 'head', clean: true }, { kind: 'improv', clean: true }, { kind: 'head', clean: true }] }, true)).toBe('both');
    // a solo chorus not clean with clean heads: melody; a head not clean with a clean solo: nothing (never the reverse)
    expect(takeDir({ choruses: [{ kind: 'head', clean: true }, { kind: 'improv', clean: false }] }, true)).toBe('melody');
    expect(takeDir({ choruses: [{ kind: 'head', clean: false }, { kind: 'improv', clean: true }] }, true)).toBeNull();
  });
});

// ---------------------------------------------------------------- the rank (S-R1 - S-R7, at n = tunesPerLevel, v1.8)

const ex = (id: string, tier: number, cls: 'A' | 'B' | 'C', period: string, melody = false): AxisExercise => ({ id, tier, available: true, keys: 0, cls, period, ...(melody ? { melody: true } : {}) });
const SUBS = ['bass', 'lhharmony', 'reharm', 'bass', 'lhharmony', 'reharm'];
let nth = 0;
/** A counted tune's pass (v1.8: the count's level); each pass files its Solo take under the next home Solo sub-area. */
const pass = (id: string, tier: number, key: number, cls: 'A' | 'B' | 'C', period: string, dirs?: AxisPass['dirs'], memoryAt?: number): AxisPass => ({ exerciseId: id, tier, key, at: 1, cls, period, src: 'std', solos: { [SUBS[nth++ % SUBS.length]]: tier }, ...(dirs ? { dirs } : {}), ...(memoryAt !== undefined ? { memoryAt } : {}) });
/** Six available tunes at `tier`: three classes and three feel families, the first one with a PD melody (unless `noMelody`). */
const pool = (tier: number, noMelody = false): AxisExercise[] => [
  ex('a', tier, 'B', 'swing', !noMelody), ex('b', tier, 'A', 'swing'), ex('c', tier, 'C', 'latin'), ex('d', tier, 'B', 'swing'), ex('e', tier, 'A', 'swing'), ex('f', tier, 'C', 'ballad'),
];
/** A class A tune counted at L2 (the tunes that made the level below, for the class span from L3). */
const prevA = (): AxisPass => pass('b', 2, 5, 'A', 'swing');
const M = (l: number) => ({ melody: l });
const I = (l: number) => ({ improv: l });
const B = (l: number) => ({ melody: l, improv: l });
const rankOf = (tt: TunesTrack, exercises: AxisExercise[], passes: AxisPass[]) => tunesRank(tt, { exercises, passes, rankHW: null, placedTier: null, courseTop: 8 });

/** S-R7 a fake TunesTrack on another instrument (bass, Roles head / solo; the direction Role 'solo-line'), n = 2. */
const fakeBass: TunesTrack = { course: 'bass', track: 'jazz', sub: 'standards', roles: [{ id: 'head', area: 'instrument', credit: 'area', keySub: 'head' }, { id: 'solo-line', area: 'instrument', credit: 'area', keySub: 'line' }], directionRole: 'solo-line', memoryFrom: 8, tunesPerLevel: 2, soloSubs: [] };

for (const [name, tt] of [['piano', piano()], ['a fake bass TunesTrack (S-R7)', fakeBass]] as const) {
  describe(`the tunes rank on ${name}`, () => {
    it('S-R1 / S-R13 level L counts n = tunesPerLevel distinct tunes counted at >= L; fewer fail', () => {
      expect(tt.tunesPerLevel).toBe(2);
      // (the class A tune counted at L2 keeps the 2-level class span, S-R13)
      const ps = [pass('a', 3, 0, 'B', 'swing', M(3)), pass('c', 5, 5, 'C', 'latin', I(5)), prevA()];
      expect(rankOf(tt, pool(3), ps).rank).toBe(3);
      expect(rankOf(tt, pool(3), [ps[0], prevA()]).rank).toBeNull();
      // a count below the level does not count there
      expect(rankOf(tt, pool(3), [ps[0], pass('c', 2, 7, 'C', 'latin', I(2)), prevA()]).rank).toBeNull();
    });
    it('S-R2 both directions in the direction Role: one tune per slot', () => {
      const cases: [AxisPass['dirs'][], boolean][] = [
        [[M(3), M(3)], false], // two melody-only
        [[I(3), I(3)], false], // two improv-only
        [[B(3), M(3)], true], // head-solo-head + melody
        [[B(3), B(3)], true],
        [[M(3), undefined], false], // melody, no improv
        [[B(3), undefined], false], // one tune fills one slot only
        [[M(3), I(3)], true],
      ];
      for (const [dirs, ok] of cases) {
        const ps = [pass('a', 3, 0, 'B', 'swing', dirs[0]), pass('c', 3, 7, 'C', 'latin', dirs[1]), prevA()];
        expect(rankOf(tt, pool(3), ps).rank === 3, JSON.stringify(dirs)).toBe(ok);
      }
      // the bar names the missing slot
      const r = rankOf(tt, pool(3), [pass('a', 3, 0, 'B', 'swing', M(3)), pass('c', 3, 7, 'C', 'latin', M(3)), prevA()]);
      expect(r.bar?.missing).toContain('improv');
      // a slot filled only at a lower level does not count at a higher one
      expect(dirsOk([{ id: 'a', dirs: M(2) }, { id: 'b', dirs: I(3) }], 3, { melody: true, improv: true })).toBe(false);
    });
    it('S-R3 the melody slot is waived, and shown as waived, where no available tune has a PD melody', () => {
      const ps = [pass('a', 3, 0, 'B', 'swing', I(3)), pass('c', 3, 7, 'C', 'latin', I(3)), prevA()];
      expect(rankOf(tt, pool(3, true), ps).rank).toBe(3);
      expect(rankOf(tt, pool(3), ps).rank).toBeNull();
      const bar = rankOf(tt, pool(3, true), ps.slice(0, 1)).bar;
      expect(bar?.waived).toEqual(['melody']);
      expect(bar?.missing).not.toContain('melody');
    });
    it('S-R4 / S-R13 variety: from L2 one class fails where two are available; from L4 one feel family fails likewise', () => {
      const one = (t: number) => [pass('a', t, 0, 'B', 'swing', M(t)), pass('d', t, 5, 'B', 'swing', I(t))];
      expect(rankOf(tt, pool(2), one(2)).rank).toBeNull();
      expect(rankOf(tt, pool(2), one(2)).bar?.missing).toContain('character');
      // two classes, one feel family (and a class C tune counted at L - 1 for the span): passes at L3, fails at L4
      const fam = (t: number) => [pass('a', t, 0, 'B', 'swing', M(t)), pass('b', t, 5, 'A', 'swing', I(t)), pass('c', t - 1, 7, 'C', 'swing')];
      expect(rankOf(tt, pool(3), fam(3)).rank).toBe(3);
      expect(rankOf(tt, pool(4), fam(4)).rank).toBeNull();
      expect(rankOf(tt, pool(4), fam(4)).bar?.missing).toContain('period');
      // waived where the available tunes cannot meet it
      const flat = [ex('a', 4, 'B', 'swing', true), ex('d', 4, 'B', 'swing'), ex('d2', 4, 'B', 'swing')];
      expect(rankOf(tt, flat, [pass('a', 4, 0, 'B', 'swing', M(4)), pass('d', 4, 5, 'B', 'swing', I(4))]).rank).toBe(4);
    });
    it('S-R13 over 2 consecutive levels all 3 classes (from L3): {A, B} after {A, B} fails, after {B, C} passes; waived where the records cannot cover a class', () => {
      const l3 = [pass('a', 3, 0, 'B', 'swing', M(3)), pass('b', 3, 5, 'A', 'latin', I(3))];
      const r = rankOf(tt, pool(3), l3);
      expect(r.rank).toBeNull();
      expect(r.bar?.missing).toContain('span');
      expect(rankOf(tt, pool(3), [...l3, pass('c', 2, 7, 'C', 'latin', I(2))]).rank).toBe(3);
      // no class C record available at L2-L3: waived
      const noC = pool(3).filter((e) => e.cls !== 'C');
      expect(rankOf(tt, noC, l3).rank).toBe(3);
    });
    it('S-R6 Level 8 needs one counted tune with a from-memory take', () => {
      const ps = [pass('a', 8, 0, 'B', 'swing', M(8)), pass('c', 8, 7, 'C', 'latin', I(8)), pass('b', 7, 5, 'A', 'swing')];
      const r = rankOf(tt, pool(8), ps);
      expect(r.rank).toBeNull();
      expect(r.bar?.missing).toContain('memory');
      expect(rankOf(tt, pool(8), [{ ...ps[0], memoryAt: 8 }, ...ps.slice(1)]).rank).toBe(8);
    });
    it('S-R8 at least ceil(n/2) of the n tunes at their own level >= L; a simpler tune counted at L may be the other one', () => {
      const exs = [ex('a', 3, 'B', 'swing', true), ex('own', 3, 'C', 'latin'), ex('low1', 1, 'A', 'swing'), ex('low2', 1, 'C', 'latin')];
      const lows = [pass('low1', 3, 0, 'A', 'swing', M(3)), pass('low2', 3, 5, 'C', 'latin', I(3)), pass('x', 2, 7, 'B', 'swing')];
      const r = rankOf(tt, exs, lows);
      expect(r.rank).not.toBe(3);
      // the simpler tune fills the melody slot beside one tune at its own level
      expect(rankOf(tt, exs, [pass('low1', 3, 0, 'A', 'swing', M(3)), pass('own', 3, 5, 'C', 'latin', I(3)), pass('x', 2, 7, 'B', 'swing')]).rank).toBe(3);
    });
  });
}

describe('S-R9 / S-R13 Solo sub-areas across a level\'s tunes (piano)', () => {
  const tt = piano();
  const p = (id: string, cls: 'A' | 'B' | 'C', per: string, dirs: AxisPass['dirs'], solos: Record<string, number>): AxisPass => ({ exerciseId: id, tier: 3, key: 0, at: 1, cls, period: per, src: 'std', dirs, solos });
  const extra = { exerciseId: 'b', tier: 2, key: 5, at: 1, cls: 'A' as const, period: 'swing', src: 'std' as const };
  it('two tunes whose Solo takes home in one sub-area fail where >= 2 are open; two sub-areas pass; waived at L0', () => {
    const same = [p('a', 'B', 'swing', M(3), { lhharmony: 3 }), p('c', 'C', 'latin', I(3), { lhharmony: 3 }), extra];
    expect(rankOf(tt, pool(3), same).rank).toBeNull();
    expect(rankOf(tt, pool(3), same).bar?.missing).toContain('solo-sub');
    expect(rankOf(tt, pool(3), [p('a', 'B', 'swing', M(3), { lhharmony: 3 }), p('c', 'C', 'latin', I(3), { bass: 3 }), extra]).rank).toBe(3);
    // one tune's two home sub-areas never make the pair alone (one sub-area per tune)
    expect(rankOf(tt, pool(3), [p('a', 'B', 'swing', M(3), { lhharmony: 3, bass: 3 }), p('c', 'C', 'latin', I(3), { lhharmony: 3 }), extra]).rank).toBe(3);
    expect(rankOf(tt, pool(3), [p('a', 'B', 'swing', M(3), { lhharmony: 3 }), p('c', 'C', 'latin', I(3), {}), extra]).rank).toBeNull();
    // L0: only Bass is open: waived
    const l0 = [p('a', 'B', 'swing', M(0), { bass: 0 }), p('c', 'C', 'latin', I(0), { bass: 0 })].map((x) => ({ ...x, tier: 0 }));
    expect(rankOf(tt, pool(0), l0).rank).toBe(0);
  });
  it('a stride take\'s Bass also-record does not make a second sub-area (its home is LH harmony)', () => {
    expect(homeSoloSub({ lh: 'mixed', parts: { bass: true, chord: true } })).toBe('lhharmony');
    expect(homeSoloSub({ lh: 'tenths' })).toBe('bass');
    expect(homeSoloSub({ lh: 'voicings', reharm: true })).toBe('reharm');
  });
  it('S-R13 the classical pieces keep 3; no literal 2 or 3 in the tunes rank code (n from the config)', () => {
    const code = readFileSync('src/engine/tunes/rank.ts', 'utf8').replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
    expect(code).not.toMatch(/\b[23]\b/);
    expect(tunesTierChecks(tt).need).toBe(2);
    const cls = readFileSync('src/engine/progressView.ts', 'utf8');
    expect(cls).toMatch(/conditions: \['character'\], creditDown: true/);
  });
});

describe('the tunes rank from Role takes', () => {
  const tt = piano();
  const recs = new Map<string, StandardEntry>([
    ['pd1', rec('pd1', { melody: PD, level: 3 })],
    ['blues', rec('blues', { level: 3, form: { name: 'blues', bars: 12, blues: 'jazz' } })],
    ['bossa', rec('bossa', { level: 3, feel: 'bossa', style: 'bossa' })],
    ['view', rec('view', { level: 3, viewOf: 'pd1' })],
  ]);
  const byId = (id: string) => recs.get(id);
  const now = new Date('2026-12-16');
  const exercises = tunesExercises(tt, [...recs.values()] as StandardRecord[], now);
  const roles = (tuneId: string, key: number, solo: Partial<RoleTake>): RoleTake[] => [
    take({ tuneId, key, role: COMP, level: 3, bpm: 300 }),
    take({ tuneId, key, role: IMPROV, level: 3, bpm: 300, choruses: [{ kind: 'improv', clean: true }] }),
    take({ tuneId, key, role: SOLO, level: 3, bpm: 300, ...solo }),
  ];
  const headOnly = { choruses: [{ kind: 'head' as const, clean: true }], content: { lh: 'voicings' as const } };
  const soloOnly = { choruses: [{ kind: 'improv' as const, clean: true }], content: { lh: 'bassline' as const } };
  const statesOf = (takes: RoleTake[]) => tuneStates(tt, takes, { byId, level: 3, now, counts: newCounts(tt, takes, [], byId) });
  it('S-R1 a view record counts as its parent; the exercises skip views; tags from the record', () => {
    expect(exercises.map((e) => e.id).sort()).toEqual(['blues', 'bossa', 'pd1'].map((id) => tunePassId(tt, id)).sort());
    expect(tuneTagsOf(recs.get('blues') as StandardRecord).cls).toBe('A');
    expect(tuneTagsOf(recs.get('bossa') as StandardRecord)).toEqual({ cls: 'C', period: 'latin' });
    expect(tuneTagsOf(recs.get('pd1') as StandardRecord)).toEqual({ cls: 'B', period: 'swing' });
    expect(exercises.find((e) => e.id === tunePassId(tt, 'pd1'))?.melody).toBe(true);
    const st = statesOf([...roles('view', 0, headOnly), ...roles('pd1', 5, headOnly)]);
    expect(st.map((s) => s.tuneId)).toEqual(['pd1']);
    expect(st[0].chip).toBe(3);
  });
  it('S-R2 an Improvise-Role take never sets the direction: Improvise cards + melody-only Solo takes fail', () => {
    const takes = [...roles('pd1', 0, headOnly), ...roles('blues', 5, headOnly), ...roles('bossa', 7, headOnly)];
    const passes = tunesPasses(tt, statesOf(takes), byId);
    expect(passes.map((p) => p.tier)).toEqual([3, 3, 3]);
    expect(passes.filter((p) => p.dirs?.improv !== undefined)).toEqual([]);
    const r = tunesRank(tt, { exercises, passes, rankHW: null, placedTier: null, courseTop: 8 });
    expect(r.rank).toBeNull();
    expect(r.bar?.missing).toContain('improv');
    // one tune soloed in the Solo Role: the level stands
    const takes2 = [...roles('pd1', 0, headOnly), ...roles('blues', 5, soloOnly), ...roles('bossa', 7, headOnly)];
    const passes2 = tunesPasses(tt, statesOf(takes2), byId);
    expect(tunesRank(tt, { exercises, passes: passes2, rankHW: null, placedTier: null, courseTop: 8 }).rank).toBe(3);
  });
  it('S-R5 a classical-only learner never reads standards', () => {
    expect(SUB_AREA.standards.area).toBe('repertoire');
    expect(subInTrack('standards', 'classical')).toBe(false);
    expect(firstLevelOf('standards', 'classical')).toBeNull();
    expect(gatingSubs(8, 'classical')).not.toContain('standards');
    expect(gatingSubs(0, 'jazz')).toContain('standards');
    expect(tunesTrackOf(tt.course, 'classical')).toBeNull();
  });
  it('S-R6 the pass rule is the frozen one, imported, not copied', () => {
    expect([AVG_MEAN, AVG_FLOOR]).toEqual([90, 80]);
    const r = recs.get('pd1')!;
    expect(tuneItemScore(r, 4, 120)).toBe(itemScore(120, targetTempo(r, 4)));
    const src = readFileSync('src/engine/tunes/rank.ts', 'utf8');
    expect(src).toMatch(/from '\.\.\/passByAverage'/);
    expect(src).not.toMatch(/\b(90|80|0\.9|0\.8)\b/);
  });
  it('S-R7 the rank, Role, freshness, store and config code names no instrument, course or Role', () => {
    for (const f of ['src/engine/tunes/rank.ts', 'src/engine/tunes/roles.ts', 'src/engine/tunes/tunesTrack.ts', 'src/engine/tunes/fresh.ts', 'src/engine/tunes/takeStore.ts']) {
      const code = readFileSync(f, 'utf8').replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
      expect(code, f).not.toMatch(/'(comp|improvise|solo|piano|keys|guitar|bass|voice|jazz|classical|standards|lhharmony|reharm|chordmelody)'/);
    }
  });
});
