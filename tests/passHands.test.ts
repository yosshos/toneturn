// Per-hand pass tracking (owner 2026-12-12, REQUIRED): a pass is credited to the hand that played it; hands-together
// items credit 'RL'; old records with no hand read by the item, the step's declared hands, the instruction, else
// together (practice/passHand.ts). A key-based sub-area whose level content asks each hand on its own names the missing
// hand in the gap line and in the level bar's cells.
import { levelLabel } from '../src/engine/levelLabel';
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families, familyById, levelDrills } from '../src/engine/drills/plan';
import { newItem } from '../src/engine/drills/ladder';
import { DEFAULT_DRILL_SETTINGS, type DrillSettings, type FamilyId } from '../src/engine/drills/types';
type Instrument = NonNullable<DrillSettings['instrument']>;
import { declaredHands, handOfText, itemHandOf, passHands, tagPassHands, type PassHand } from '../src/engine/practice/passHand';
import { contentAt, keyCoverage, keyHandsLeft, keyMissingHand, keyNeedsHands, keysLeft, requiredKeys, stepInfo, type PassLike } from '../src/engine/practice/keyState';
import { gapsText, gapWords, keyGaps } from '../src/engine/practice/keyGaps';
import { areaBar, barGaps } from '../src/engine/practice/levelBar';
import { keyId, keyLabel, type KeyRef } from '../src/engine/practice/keySets';
import { mergePassRecords, type AxisPass } from '../src/engine/axisRank';
import { stageAPasses } from '../src/engine/progressSources';
import { courseView } from '../src/engine/progressView';
import { passageTransfers } from '../src/engine/library/transfer';
import { repPassOf } from '../src/engine/piece/repState';
import { piecePartsHand } from '../src/engine/repertoireArea';
import { axisReaders, cleanAxisRow } from '../src/storage/axisRows';
import { voiceLegacyPasses } from '../src/engine/voicePasses';
import type { CourseId } from '../src/engine/courses';
import type { PianoSubId } from '../src/engine/subAreas';
import { passItems } from './pmFixtures';

const T0 = Date.UTC(2026, 10, 1, 9);
const H = 3_600_000;
const HANDS: readonly PassHand[] = ['R', 'L', 'RL'];
const valid = (p: { exerciseId: string; hand?: PassHand }) => {
  const r = passHands(p);
  return r.hands.length > 0 && r.hands.every((h) => HANDS.includes(h));
};

// ------------------------------------------------------------------------------------------------ the sweep

const INSTRUMENTS: { inst: Instrument; course: CourseId }[] = [
  { inst: 'piano', course: 'keys' },
  { inst: 'guitar', course: 'guitar' },
  { inst: 'bass', course: 'bass' },
  { inst: 'drums', course: 'drums' },
];

describe('principle sweep: every recorded pass has a resolvable hand', () => {
  it('every drill step of every instrument declares its hands (an old record of any step resolves by metadata)', () => {
    const bad: string[] = [];
    let n = 0;
    for (const { inst } of INSTRUMENTS)
      for (const f of families(inst))
        for (const lv of f.levels) {
          n++;
          const d = declaredHands(lv.id);
          if (!d || !d.hands.length) bad.push(lv.id);
          // a rung and the fresh-area prefixes read the same step
          else for (const id of [`${lv.id}#r3`, `ear:${lv.id}`, `read:${lv.id}`]) if (!valid({ exerciseId: id })) bad.push(id);
        }
    expect(n).toBeGreaterThan(500);
    expect(bad).toEqual([]);
  }, 60_000);

  it('every drill item knows the hand that plays it; stageAPasses credits the record to it', () => {
    for (const { inst } of INSTRUMENTS)
      for (const f of families(inst)) {
        const lv = f.levels[0];
        for (const d of levelDrills(lv, DEFAULT_DRILL_SETTINGS.keyOrder).slice(0, 2)) {
          // the item state's hands are the generated drill's (what is played); the id's hand segment is the fallback
          expect(HANDS, d.itemId).toContain(newItem(d).hands);
          // (drum item ids carry no hand segment: the state's hands stand)
          if (inst !== 'drums') expect(HANDS, d.itemId).toContain(itemHandOf(d.itemId));
        }
      }
    const items = passItems('scales', 0, 999);
    const recs = stageAPasses(items, (st) => ({ exerciseId: 'scales-1', tier: 1, key: st.key, startBpm: 60, targetBpm: (st as { targetBpm: number }).targetBpm }));
    expect(recs.length).toBeGreaterThan(0);
    expect(new Set(recs.map((r) => r.hand))).toEqual(new Set(Object.values(items).map((s) => s.hands)));
    // a right-hand and a left-hand pass of one step in one key are two records
    const c = recs.filter((r) => r.key === 0);
    expect(c.map((r) => r.hand).sort()).toEqual(['L', 'R']);
  }, 60_000);

  it('every course write (drills, rungs, transfer) stores tagged records only', () => {
    for (const { inst, course } of INSTRUMENTS) {
      const items = Object.assign({}, ...families(inst).map((f) => passItems(f.id, 0, 2)));
      const view = courseView(course, { items });
      const stored = view.areas.flatMap((a) => a.persist?.passes ?? []);
      for (const p of stored) {
        expect(p.hand, `${course} ${p.exerciseId}`).toBeDefined();
        expect(passHands(p).via).toBe('record');
      }
    }
  }, 120_000);

  it('the piece coach: a passage credits its figure hand, a piece its written parts', () => {
    const fig = { from: 0, to: 3, tag: 'alberti' as const, family: 'accomp' as FamilyId, nps: 3.33, key: 0, minor: false, tier: 3, conf: 1 };
    const take = { at: '2026-12-01T10:00:00Z', from: 0, to: 7, u: 1, clean: true };
    for (const hand of HANDS) {
      const [r] = passageTransfers([{ ...fig, hand }], [take]);
      expect(r.hand).toBe(hand);
    }
    // the same passage in each hand is one record per hand
    expect(passageTransfers([{ ...fig, hand: 'L' }, { ...fig, hand: 'R' }], [take]).map((r) => r.hand).sort()).toEqual(['L', 'R']);
    expect(piecePartsHand([{ hand: 'R' }, { hand: 'L' }])).toBe('RL');
    expect(piecePartsHand([{ hand: 'L' }])).toBe('L');
    expect(piecePartsHand([{}])).toBe('R');
    expect(piecePartsHand(undefined)).toBe('RL');
    expect(repPassOf({ pieceKey: 'lib:x', tierHW: 2, tonic: 0, at: '2026-12-01T10:00:00Z' })!.hand).toBe('RL');
    expect(repPassOf({ pieceKey: 'lib:x', tierHW: 2, tonic: 0, at: '2026-12-01T10:00:00Z', hand: 'L' })!.hand).toBe('L');
  });

  it('records of the other activity kinds (sight-reading, by ear, voice, pieces, unknown) resolve', () => {
    const voice = Object.values(voiceLegacyPasses({ passed: [1, 2, 3], takes: [] } as never, T0)).flat();
    const recs: { exerciseId: string; hand?: PassHand }[] = [...voice, { exerciseId: 'read:pool-2' }, { exerciseId: 'ear:k-trans-1' }, { exerciseId: 'rep:lib:minuet' }, { exerciseId: 'xfer:accomp:3' }, { exerciseId: 'nothing-known' }];
    for (const r of recs) expect(valid(r), r.exerciseId).toBe(true);
    expect(passHands({ exerciseId: 'nothing-known' })).toEqual({ hands: ['RL'], via: 'together' });
  });

  it('the instruction and the clef name a hand', () => {
    expect(handOfText('Bebop scales: left hand')).toBe('L');
    expect(handOfText('Bass clef reading')).toBe('L');
    expect(handOfText('Right hand melody')).toBe('R');
    expect(handOfText('Hands together, 2 octaves')).toBe('RL');
    expect(handOfText('יד שמאל: בס מהלך')).toBe('L');
    expect(handOfText('Chord symbols')).toBeNull();
  });
});

// ------------------------------------------------------------------------------------------------ coverage and naming

/** A level L where a scales step asks each hand on its own and offers C major. */
const L = stepInfo('scales-1')!.tier;
const C: KeyRef = { pc: 0, minor: false };
/** The step of scales' level-L content with items for each hand that offers the key. */
const eachStep = (k: KeyRef, lv = L) => {
  const s = contentAt('scales', lv).find((x) => x.eachHand && x.forms.includes(k.minor ? 'minor' : 'major') && x.keys.includes(k.pc))!;
  return s.ex ?? s.id;
};
/** Every required scales key at L in both hands, except `skip` (key id → the hands to leave out). */
function scalesPasses(skip: Record<string, PassHand[]> = {}, untagged = false, lv = L): AxisPass[] {
  const out: AxisPass[] = [];
  requiredKeys('scales', lv).forEach((k, i) => {
    const offers = contentAt('scales', lv).filter((x) => x.forms.includes(k.minor ? 'minor' : 'major') && x.keys.includes(k.pc));
    const ex = keyNeedsHands('scales', k, lv).length ? eachStep(k, lv) : (offers[0].ex ?? offers[0].id);
    for (const hand of ['R', 'L'] as const) {
      if (skip[keyId(k)]?.includes(hand)) continue;
      out.push({ exerciseId: ex, tier: lv, key: k.pc, at: T0 + i * H + (hand === 'L' ? 1 : 0), ...(untagged ? {} : { hand }) });
    }
  });
  return untagged ? mergePassRecords(out, []) : out;
}
const learner = (passes: readonly PassLike[]) => ({ passes, now: T0 + 30 * 24 * H });

describe('a key that asks each hand needs both', () => {
  it('scales at its first level asks each hand in C', () => {
    expect(keyNeedsHands('scales', C, L)).toEqual(['L', 'R']);
  });

  it('a right-hand pass alone leaves the key open, naming the left hand', () => {
    const passes = scalesPasses({ '0': ['L'] });
    const cov = keyCoverage('technique', L, passes);
    const sc = cov.subs.find((s) => s.sub === 'scales')!;
    expect(sc.missing).toEqual([C]);
    expect(sc.hand).toEqual({ '0': 'L' });
    expect(cov.ok).toBe(false);
    expect(keyMissingHand('scales', C, L, passes)).toBe('L');
    expect(keyHandsLeft('scales', C, L, scalesPasses({ '0': ['L', 'R'] }))).toEqual(['L', 'R']);
  });

  it('a hands-together pass covers each hand', () => {
    const passes: AxisPass[] = [...scalesPasses({ '0': ['L', 'R'] }), { exerciseId: eachStep(C), tier: L, key: 0, at: T0, hand: 'RL' }];
    expect(keyCoverage('technique', L, passes).subs.find((s) => s.sub === 'scales')!.missing).toEqual([]);
  });

  it('the gap line names the hand ("Left-hand scales in C" / "Scales ביד שמאל ב־C": the name English in every language, G6)', () => {
    const passes = scalesPasses({ '0': ['L'] });
    const left = keysLeft('technique', L, learner(passes));
    expect(left.subs.find((s) => s.sub === 'scales')!.hand).toEqual({ '0': 'L' });
    // (owner 2026-12-15: Technique's other sub-areas are required too, so they name their own gaps; this test reads scales)
    const gaps = keyGaps([{ area: 'technique', keys: { left } }]).filter((g) => g.sub === 'scales');
    expect(gaps).toHaveLength(1);
    expect(gaps[0]).toMatchObject({ sub: 'scales', hand: 'L', keys: [C] });
    expect(gaps[0].target).toMatchObject({ key: 0, minor: false, hand: 'L', exerciseId: eachStep(C) });
    expect(gapWords(gaps[0], 'en').sub).toBe('Left-hand scales');
    expect(gapsText(gaps, 'en')).toBe(`${levelLabel(L, 'en')}: Left-hand scales in C`);
    expect(gapsText(gaps, 'he')).toBe(`${levelLabel(L, 'he')}: Scales ביד שמאל ב־C`);
    // a whole key and a one-hand key are two items, the whole one unnamed
    // (at the first level with two keys that ask each hand)
    const L2 = [0, 1, 2, 3, 4, 5].find((lv) => requiredKeys('scales', lv).filter((k) => keyNeedsHands('scales', k, lv).length).length >= 2)!;
    const [k1, k2] = requiredKeys('scales', L2).filter((k) => keyNeedsHands('scales', k, L2).length);
    const two = keyGaps([{ area: 'technique', keys: { left: keysLeft('technique', L2, learner(scalesPasses({ [keyId(k1)]: ['R'], [keyId(k2)]: ['L', 'R'] }, false, L2))) } }]).filter((g) => g.sub === 'scales');
    expect(two.map((g) => [g.hand ?? null, g.keys.map(keyId)])).toEqual([[null, [keyId(k2)]], ['R', [keyId(k1)]]]);
    expect(gapsText(two, 'en')).toBe(`Level ${L2}: Scales in ${keyLabel(k2)} · Right-hand scales in ${keyLabel(k1)}`);
    expect(gapsText(two, 'he')).toBe(`רמה ${L2}: Scales ב־${keyLabel(k2)} · Scales ביד ימין ב־${keyLabel(k1)}`);
  });

  it('the level bar: the cell is left and carries the missing hand; its gap item names it', () => {
    const b = areaBar({ area: 'technique', level: L - 1, next: L, learner: learner(scalesPasses({ '0': ['L'] })) });
    const sc = b.segs.find((s) => s.id === 'scales')!;
    const cell = sc.cells.find((c) => c.id === '0')!;
    expect(cell).toMatchObject({ mark: 'left', hand: 'L', at: null });
    expect(sc.cells.filter((c) => c.hand)).toHaveLength(1);
    const g = barGaps(b).find((x) => x.seg.id === 'scales')!;
    expect(g.hand).toBe('L');
    expect(g.left.map((c) => c.id)).toEqual(['0']);
    // both hands passed → ready, no hand named
    const ok = areaBar({ area: 'technique', level: L - 1, next: L, learner: learner(scalesPasses()) });
    expect(ok.segs.find((s) => s.id === 'scales')!.cells.every((c) => c.mark !== 'left' && !c.hand)).toBe(true);
  });

  it('a key whose content asks no hand on its own reads any hand, as before', () => {
    const sub: PianoSubId = 'scales';
    // a hands-together-only step at its level: no hand requirement for its keys there (if the level has no each-hand step)
    for (const lv of [3, 4, 5, 6]) {
      const k = requiredKeys(sub, lv).find((x) => !keyNeedsHands(sub, x, lv).length);
      if (!k) continue;
      const s = contentAt(sub, lv).find((x) => x.forms.includes(k.minor ? 'minor' : 'major') && x.keys.includes(k.pc))!;
      expect(keyHandsLeft(sub, k, lv, [{ exerciseId: s.ex ?? s.id, tier: lv, key: k.pc, at: T0, hand: 'R' }])).toEqual([]);
    }
  });
});

// ------------------------------------------------------------------------------------------------ old records

describe('old records (no hand field) load and count', () => {
  it('an untagged record counts for every hand its step declares: nothing an old learner passed is lost', () => {
    const old = scalesPasses({}, true);
    expect(old.every((p) => p.hand === undefined)).toBe(true);
    // one untagged record per (exercise, key) — as the store kept them — still covers both hands
    expect(keyCoverage('technique', L, old).subs.find((s) => s.sub === 'scales')!.missing).toEqual([]);
    expect(passHands({ exerciseId: 'scales-1' })).toEqual({ hands: ['R', 'L'], via: 'exercise' });
    expect(passHands({ exerciseId: 'scales-3' }).hands).toEqual(['RL']);
  });

  it('a stored store row of the old shape loads through the axis readers', () => {
    const old = scalesPasses({}, true);
    const row = cleanAxisRow({ kind: 'store', passes: { technique: old }, rankHW: { technique: L - 1 } })!;
    const r = axisReaders({ 'ax:keys:store': row });
    const back = r.passes('keys', 'technique');
    expect(back).toHaveLength(old.length);
    expect(keyCoverage('technique', L, back).subs.find((s) => s.sub === 'scales')!.missing).toEqual([]);
  });

  it('migration: an untagged record takes the hand of the item that passed it, and the store keeps the tagged one', () => {
    const at = T0 + 5 * H;
    const ex = eachStep(C);
    const old: AxisPass = { exerciseId: ex, tier: L, key: 0, at };
    const derived: AxisPass = { exerciseId: ex, tier: L, key: 0, at, hand: 'R' };
    const [tagged] = tagPassHands([old], [derived]);
    expect(tagged.hand).toBe('R');
    // no derived pass: the one hand the played items of that (exercise, key) were in
    expect(tagPassHands([old], [], new Map([[`${ex}|0`, new Set<PassHand>(['L'])]]))[0].hand).toBe('L');
    // two hands played, none passed now: stays untagged (read by the step's declared hands)
    expect(tagPassHands([old], [], new Map([[`${ex}|0`, new Set<PassHand>(['L', 'R'])]]))[0].hand).toBeUndefined();
    // the store: the untagged record and its tagged twin are one pass (the tagged one stays)
    expect(mergePassRecords([old], [derived])).toEqual([derived]);
    // an untagged record older than every tagged one of its cell stays (it is an earlier pass)
    expect(mergePassRecords([{ ...old, at: at - H }], [derived])).toHaveLength(2);
    // with the old record tagged R, C misses the left hand again
    const rest = scalesPasses({ '0': ['L', 'R'] });
    expect(keyMissingHand('scales', C, L, [...rest, tagged])).toBe('L');
    expect(keyMissingHand('scales', C, L, [...rest, old])).toBeNull();
  });

  it('merge stays idempotent and order-free with hands', () => {
    const a = scalesPasses({ '0': ['L'] });
    const b = [...scalesPasses({}, true).slice(0, 3), { exerciseId: eachStep(C), tier: L, key: 0, at: T0 - H, hand: 'L' as const }];
    const ab = mergePassRecords(a, b);
    expect(mergePassRecords(b, a)).toEqual(ab);
    expect(mergePassRecords(ab, ab)).toEqual(ab);
  });

  it('familyById is the one level lookup (sanity: scales-1 has items for each hand)', () => {
    const lv = familyById('scales' as FamilyId)!.levels.find((x) => x.id === 'scales-1')!;
    expect(new Set(lv.specs.map((s) => s.hands))).toEqual(new Set(['R', 'L']));
  });
});
