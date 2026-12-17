// SPEC-STANDARDS-LIBRARY v1.8 §14.14 key freshness and §13.5 the Solo-improv take: S-R11, S-R12, R10, R12 (engine side),
// R13, the take store, and sim S7 (scripts/sim/standards-fresh.ts, real functions). The page side (R14, S-R14) is in
// tests/tunePage.test.ts.
import { describe, expect, it } from 'vitest';
import type { StandardEntry, StandardRecord } from '../src/content/standards/schema';
import { standardById } from '../src/engine/standardsLib';
import { targetTempo } from '../src/engine/standardsLib/targetTempo';
import { keyId, type KeyRef } from '../src/engine/practice/keySets';
import {
  addTake, countOf, emptyTuneStore, freshKeys, makeTake, mergeTuneStores, newCounts, openKeys, requiredRolesAt, roleCard, roleTakeCredit, suggestKey, tuneChip, tuneFreshKeys, tunesPasses, tuneStates, tuneStoreKey, tunesTracks, usedKeys, withSoloImprov,
  type RoleKeyTarget, type RoleTake, type TuneCount, type TunesTrack,
} from '../src/engine/tunes';
import { simFresh } from '../scripts/sim/standards-fresh';

const base = standardById('autumn') as StandardRecord;
const major = (id: string, over: Partial<StandardRecord> = {}): StandardRecord => ({ ...base, id, status: 'verified', home: { ...base.home, key: 0, minor: false }, tempo: { lo: 80, hi: 320, basis: 'test' }, bpm: 140, ...over });
const minor = (id: string): StandardRecord => major(id, { home: { ...base.home, key: 7, minor: true } });
const piano = (): TunesTrack => tunesTracks().find((t) => t.track === 'jazz' && t.roles.length === 3)!;
const tt = piano();
const [COMP, IMPROV, SOLO] = tt.roles.map((r) => r.id);
const K = (s: string) => s.split(' ').map((x) => keyId({ pc: { C: 0, Db: 1, D: 2, Eb: 3, E: 4, F: 5, Gb: 6, G: 7, Ab: 8, A: 9, Bb: 10, B: 11 }[x.replace('m', '')]!, minor: x.endsWith('m') }));
const ids = (ks: readonly KeyRef[]) => ks.map(keyId);
const U = (spec: Record<string, number>): Map<string, number> => new Map(Object.entries(spec).map(([k, n]) => [K(k)[0], n]));
const counts = (spec: Record<string, number>): TuneCount[] => Object.entries(spec).flatMap(([k, n]) => Array.from({ length: n }, (_, i) => ({ tuneId: `old-${k}-${i}`, level: 1, key: K(k)[0], at: i })));
const t4 = major('t4');
const byId = (id: string): StandardEntry | undefined => (id === 't4' ? t4 : id === 'mn' ? minor('mn') : id.startsWith('x') ? major(id) : undefined);
const take = (role: string, key: number, over: Partial<RoleTake> = {}): RoleTake => ({ tuneId: 't4', role, at: 1_000, bpm: 300, key, clean: true, level: 4, areaLevel: 8, ...over });

describe('S-R11 key freshness (fresh.ts, real functions)', () => {
  const open4 = openKeys(tt, t4, 4);
  it('O(T, L) is the intersection of the required Roles\' lists through tuneKeyTarget (K_I(4) here)', () => {
    expect(ids(open4)).toEqual(K('C G F D A'));
  });
  it('(a) unused first: U = {C, F, G} at L4 → {D, A}; every Role clean in G makes no count, in D it counts', () => {
    expect(ids(freshKeys(open4, U({ C: 1, F: 1, G: 1 })))).toEqual(K('D A'));
    const held = counts({ C: 1, F: 1, G: 1 });
    const fresh = tuneFreshKeys(tt, t4, 4, held);
    const inG = [COMP, IMPROV, SOLO].map((r) => take(r, 7));
    expect(countOf(tt, t4, 4, inG, fresh)).toBeNull();
    const inD = [COMP, IMPROV, SOLO].map((r) => take(r, 2));
    expect(countOf(tt, t4, 4, inD, fresh)).toBe(K('D')[0]);
  });
  it('(b) lowest tier: every open key once plus C → {G, F, D, A}', () => {
    expect(ids(freshKeys(open4, U({ C: 2, G: 1, F: 1, D: 1, A: 1 })))).toEqual(K('G F D A'));
  });
  it('(c) widen to >= 3: C1 G1 F2 D2 A3 → {C, G, F, D}; a 1- or 2-key set gives the whole set; the unused set is not widened (Q7)', () => {
    expect(ids(freshKeys(open4, U({ C: 1, G: 1, F: 2, D: 2, A: 3 })))).toEqual(K('C G F D'));
    expect(ids(freshKeys(K('C').map((k) => ({ pc: +k, minor: false })), U({ C: 5 })))).toEqual(K('C'));
    expect(ids(freshKeys(open4, U({ C: 1, G: 1, F: 1, A: 4 })))).toEqual(K('D'));
  });
  it('(d) never lose: a count made in D stays when D leaves freshKeys and U grows; an older count keeps its key in U', () => {
    let store = { takes: [] as ReturnType<typeof makeTake>[], counts: counts({ C: 1, F: 1, G: 1 }) };
    for (const r of [COMP, IMPROV, SOLO]) store = addTake(tt, store, makeTake(t4, { tuneId: 't4', role: r, interval: 2, variant: { id: 'v' }, level: 4, areaLevel: 8, bpm: 300, clean: true, at: 1_000 + store.takes.length }), byId);
    const mine = store.counts.find((c) => c.tuneId === 't4');
    expect(mine).toMatchObject({ level: 4, key: K('D')[0] });
    // later, D is used by many: the count stays, and recomputing adds nothing
    const more: TuneCount[] = [...store.counts, ...counts({ D: 4 })];
    expect(newCounts(tt, store.takes, more, byId)).toEqual([]);
    expect(more).toContainEqual(mine);
    expect(usedKeys(store.counts).get(K('C')[0])).toBe(1);
  });
  it('(e) practice keys don\'t count: clean takes in an open key outside freshKeys raise the cards and the chip, write no count and no rank pass', () => {
    // D is open at L4 and used; C, G, F, A are unused, so D does not count now (and D is not open below L4)
    const takes = [COMP, IMPROV, SOLO].map((r) => take(r, 2));
    const held = counts({ D: 1 });
    expect(ids(tuneFreshKeys(tt, t4, 4, held))).toEqual(K('C G F A'));
    expect(newCounts(tt, takes, held, byId)).toEqual([]);
    const st = tuneStates(tt, takes, { byId, level: 4, counts: held });
    expect(st[0].chip).toBe(4);
    expect(st[0].cards.every((c) => c.level === 4)).toBe(true);
    expect(tunesPasses(tt, st, byId)).toEqual([]);
  });
  it('(f) G and G minor are two keys; another TunesTrack keeps its own store', () => {
    expect(K('G')[0]).not.toBe(K('Gm')[0]);
    expect(usedKeys(counts({ G: 2 })).get(K('Gm')[0])).toBeUndefined();
    expect(tuneStoreKey(tt)).not.toBe(tuneStoreKey({ course: 'bass', track: 'jazz' }));
  });
  it('(g) a minor tune at L3 reads the Solo Role only (K_H); at L0 the open set is empty: no count', () => {
    const mn = minor('mn');
    expect(requiredRolesAt(tt, mn, 3)).toEqual([SOLO]);
    expect(ids(openKeys(tt, mn, 3))).toEqual(K('Dm Am Em Gm'));
    expect(openKeys(tt, mn, 0)).toEqual([]);
    expect(newCounts(tt, [take(SOLO, 7, { tuneId: 'mn', level: 0 })], [], byId)).toEqual([]);
  });
  it('(h) the counting key needs all open Roles clean in that one key: two in G, one in D: no count', () => {
    const takes = [take(COMP, 7), take(IMPROV, 7), take(SOLO, 2)];
    expect(newCounts(tt, takes, [], byId)).toEqual([]);
    expect(newCounts(tt, [...takes, take(SOLO, 7, { at: 2_000 })], [], byId)).toEqual([{ tuneId: 't4', level: 4, key: K('G')[0], at: 2_000 }]);
  });
  it('(i) a fake bass TunesTrack passes (a), (c), (h) (no piano name)', () => {
    const bass: TunesTrack = { course: 'bass', track: 'jazz', sub: 'standards', roles: [{ id: 'head', area: 'instrument', credit: 'area', keySub: 'h' }, { id: 'line', area: 'instrument', credit: 'area', keySub: 'l' }], directionRole: 'line', memoryFrom: 8, tunesPerLevel: 2, soloSubs: [] };
    const kt: RoleKeyTarget = () => K('C G F D A').map((k) => ({ pc: +k, minor: false }));
    expect(ids(openKeys(bass, t4, 4, requiredRolesAt(bass, t4, 4, kt), kt))).toEqual(K('C G F D A'));
    expect(ids(tuneFreshKeys(bass, t4, 4, counts({ C: 1, F: 1, G: 1 }), kt))).toEqual(K('D A'));
    expect(ids(tuneFreshKeys(bass, t4, 4, counts({ C: 1, G: 1, F: 2, D: 2, A: 3 }), kt))).toEqual(K('C G F D'));
    expect(newCounts(bass, [take('head', 7), take('line', 2)], [], byId, kt)).toEqual([]);
    expect(newCounts(bass, [take('head', 2), take('line', 2)], [], byId, kt)[0]?.key).toBe(K('D')[0]);
  });
  it('§14.15 the suggestion is a counting key: the weakest first, then where more Roles are already clean', () => {
    const fresh = K('Bb Eb').map((k) => ({ pc: +k, minor: false }));
    expect(keyId(suggestKey(fresh, (k) => (k.pc === 3 ? 2 : 0))!)).toBe(K('Eb')[0]);
    expect(suggestKey([], () => 0)).toBeNull();
    const lefts = [{ level: 5, subs: [{ sub: 'lines' as const, left: [{ pc: 10, minor: false }], fading: [] }], left: 1, fading: 0 }];
    expect(keyId(suggestKey(fresh, (k) => (k.pc === 3 ? 2 : 0), lefts)!)).toBe(K('Bb')[0]);
  });
});

describe('S-R12 one Solo-piano take with an improvised RH also fills Improvise (one take id)', () => {
  const solo = take(SOLO, 2, { id: 'tk1', level: 4, choruses: [{ kind: 'improv', clean: true }], content: { lh: 'voicings' }, improv: { level: 5, areaLevel: 3 } });
  it('fills the Improvise card in K at min(the rule\'s stage, Improv level) and the Solo card from the LH; re-reading adds nothing', () => {
    const all = withSoloImprov(tt, [solo]);
    expect(all).toHaveLength(2);
    expect(withSoloImprov(tt, all)).toHaveLength(2);
    const imp = all.find((t) => t.role === IMPROV)!;
    expect(imp).toMatchObject({ id: 'tk1', key: 2, fromRole: SOLO });
    expect(roleCard(IMPROV, all, t4).level).toBe(3);
    expect(roleCard(SOLO, all, t4).level).toBe(4);
    // the Improv area: exactly one take record with that id; the Solo records from the LH only
    const cImp = roleTakeCredit(tt, imp, t4, false);
    expect(cImp.areaItem?.area).toBe('improv');
    expect(cImp.solo).toEqual([]);
    const cSolo = roleTakeCredit(tt, solo, t4, false);
    expect(cSolo.areaItem).toBeNull();
    expect(cSolo.solo.map((x) => x.sub)).toEqual(['lhharmony']);
    expect(cSolo.dir).toBe('improv');
  });
  it('a head-only take and a take whose improvised chorus is not clean fill no Improvise', () => {
    expect(withSoloImprov(tt, [{ ...solo, choruses: [{ kind: 'head', clean: true }] }])).toHaveLength(1);
    expect(withSoloImprov(tt, [{ ...solo, choruses: [{ kind: 'improv', clean: false }] }])).toHaveLength(1);
  });
  it('with a clean Comp take in K the tune counts at L in K from 2 takes', () => {
    const s2 = { ...solo, improv: { level: 4, areaLevel: 8 } };
    expect(newCounts(tt, [s2, take(COMP, 2, { at: 3_000 })], [], byId)).toEqual([{ tuneId: 't4', level: 4, key: K('D')[0], at: 3_000 }]);
  });
});

describe('R10, R12, R13 (engine side)', () => {
  it('R10 a card level needs no key set: one clean take at L in any key sets the card; a take below target covers no key', () => {
    expect(roleCard(COMP, [take(COMP, 11)], t4).level).toBe(4);
    const slow = take(COMP, 2, { bpm: targetTempo(t4, 4) - 1 });
    expect(roleCard(COMP, [slow], t4).level).toBeNull();
    expect(newCounts(tt, [slow, take(IMPROV, 2), take(SOLO, 2)], [], byId)).toEqual([]);
  });
  it('R12 a clean take in an open key that does not count now raises the card (and the chip) but never makes a count', () => {
    const held = counts({ A: 2 });
    const takes = [COMP, IMPROV, SOLO].map((r) => take(r, 9));
    expect(newCounts(tt, takes, held, byId)).toEqual([]);
    expect(tuneStates(tt, takes, { byId, level: 4, counts: held })[0].chip).toBe(4);
  });
  it('R13 a minor tune: Comp and Improvise not required at L0-L3, required at L4; the chip does not drop', () => {
    const mn = minor('mn');
    for (const L of [0, 1, 2, 3]) expect(requiredRolesAt(tt, mn, L)).not.toContain(COMP);
    expect(requiredRolesAt(tt, mn, 4)).toEqual([COMP, IMPROV, SOLO]);
    const soloAt3 = [take(SOLO, 7, { tuneId: 'mn', level: 3 })];
    expect(tuneStates(tt, soloAt3, { byId, level: 3 })[0].chip).toBe(3);
    // at L4 Comp and Improvise join with no card: the chip holds where it was shown
    expect(tuneChip(tuneStates(tt, soloAt3, { byId, level: 4 })[0].cards, requiredRolesAt(tt, mn, 4), 3)).toBe(3);
  });
});

describe('the take store', () => {
  it('a take\'s key is home + interval (countedKey), never the first chord; one id saved once; two devices join', () => {
    const rec = major('x1', { home: { ...base.home, key: 5, minor: false } });
    const t = makeTake(rec, { tuneId: 'x1', role: COMP, interval: 5, variant: { id: 'rootless' }, level: 4, areaLevel: 4, bpm: 140, clean: true, at: 10 });
    expect(t.key).toBe(10);
    const s1 = addTake(tt, emptyTuneStore(), t, byId);
    expect(addTake(tt, s1, t, byId)).toBe(s1);
    const t2 = { ...t, id: 'other', at: 20 };
    const m = mergeTuneStores(s1, { takes: [t2], counts: [{ tuneId: 'x1', level: 3, key: '10', at: 5 }] });
    expect(m.takes.map((x) => x.id)).toEqual([t.id, 'other']);
    expect(mergeTuneStores(m, m)).toEqual(m);
  });
});

describe('sim S7 (scripts/sim/standards-fresh.ts): every take passes, n = 2 and 3, major and minor tunes', () => {
  for (const n of [2, 3]) {
    it(`n = ${n}: freshKeys is never empty for a tune with an open set; the counts spread over the keys`, () => {
      const r = simFresh(n);
      expect(r.emptyFresh).toBe(0);
      expect(r.counts).toBe(n * 9);
      // (a sim bound, not a spec rule: 13 of 24 at n = 3 since the three tunes of 2026-12-18 changed the canon order the sim walks)
      expect(r.keysUsed).toBeGreaterThanOrEqual(n === 2 ? 12 : 13);
    });
  }
});
