// AUDIT-KEY-SESSION-FLOW #5 on the guitar (owner 2026-11-29): the plain ii–V–I comes before the shells, as on the piano
// (tests/keySessionFlow.test.ts #5) - g-cadlib 11 (root-position triads) → 12 (root-position 7th grips) → the shells
// (g-jazz-1, g-cadlib 1–3) → 13 (triads and drop 2 in inversions) → the drop 2 / drop 3 / rootless levels (g-cadlib 4–10):
// the standard jazz-guitar order, shells before the drop 2 inversions.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families, itemTargetBpm, specDrills } from '../src/engine/drills/plan';
import { generate, type FamilyDef, type LevelDef } from '../src/engine/drills/generate';
import { keySessionLadder } from '../src/engine/drills/stages';
import { cadPrereqMet, cadPrereqOf, keyLadderPicks, openKeyRungs } from '../src/engine/drills/keyIndex';
import { G_DROP2_INV_SETS, G_GRIP_SETS, G_TRIAD_SETS } from '../src/engine/drills/cadenceLibrary';
import { LEVEL_PLACEMENT } from '../src/engine/levelPlacement';
import { parseChart } from '../src/engine/charts';
import type { DrillSpec, ItemState } from '../src/engine/drills/types';

const FAMS = families('guitar');
const T0 = Date.parse('2026-11-29T10:00:00');
const OPTS = { instrument: 'guitar' as const, jazz: true, tracks: { tracks: ['jazz' as const], electives: [] } };
const ladder = (root: number, tier: number, group: 'major' | 'minor', items: Record<string, ItemState> = {}, now = T0) =>
  keySessionLadder(FAMS, root, group, tier, items, { ...OPTS, now }) as FamilyDef;
const isCad = (fam: string, id: string) => fam === 'g-cadlib' || id === 'g-jazz-1';
const lvlOf = (fam: string, id: string): LevelDef => FAMS.find((f) => f.id === fam)!.levels.find((l) => l.id === id)!;
const lvl = (id: string): LevelDef => lvlOf('g-cadlib', id);
/** Every item of a level (its specs matching `re`) closed in one key: 3 clean takes at target on 2 days, a later day. */
const closedIn = (l: LevelDef, root: number, re: RegExp = /./): Record<string, ItemState> => {
  const out: Record<string, ItemState> = {};
  l.specs.forEach((sp, k) => {
    if (!re.test(String(sp.kind))) return;
    for (const d of specDrills({ ...l, keys: [root] }, k, 'fifths-up')) {
      const bpm = Math.ceil(itemTargetBpm(d));
      out[d.itemId] = { itemId: d.itemId, family: d.spec.family, key: root, hands: d.spec.hands, cleanBpm: bpm, goalBpm: bpm, streak: 3, fails: 0, ewma: { cv: 0, sd: 0, vsd: 0, hands: 0, acc: 1 }, takes: 3, last: '2026-11-02T10:00:00Z', history: [], passLog: ['2026-11-01T10:00:00Z', '2026-11-01T11:00:00Z', '2026-11-02T10:00:00Z'].map((at) => ({ at, bpm })) } as unknown as ItemState;
    }
  });
  return out;
};

describe('the guitar key session’s first harmony is the plain ii–V–I', () => {
  it('fresh, any key, T2–T8, major and minor: the only cadence rung served is ii–V–I in root-position triads', () => {
    for (let tier = 2; tier <= 8; tier++)
      for (const root of [0, 4, 7, 10])
        for (const g of ['major', 'minor'] as const) {
          const cadOf = (items: Record<string, ItemState>) => keyLadderPicks(FAMS, root, g, tier, items, { ...OPTS, rungs: 99, now: T0 })!.chosenR.filter((x) => isCad(x.rung.fam, x.rung.id)).map((x) => x.rung.id);
          for (const id of cadOf({})) expect(id, `T${tier} ${g} root ${root}`).toBe('g-cadlib-11');
          // the harmony block's one slot opens on the jazz-blues comping (g-jblues 2–4, first in teaching order): with
          // those closed in this key the slot is the plain ii–V–I, never the shells or another voicing
          const blues = Object.assign({}, ...[2, 3, 4].map((n) => closedIn(lvlOf('g-jblues', `g-jblues-${n}`), root)));
          expect(cadOf(blues), `T${tier} ${g} root ${root}, the blues closed`).toEqual(['g-cadlib-11']);
          for (const d of [0, 1, 2]) {
            const ids = ladder(root, tier, g, {}, T0 + d * 86_400_000).levels.map((l) => l.stage?.rung ?? l.id).filter((id) => /g-cadlib-|g-jazz-1$/.test(id));
            for (const id of ids) expect(id, `ladder T${tier} ${g} root ${root}`).toMatch(/g-cadlib-11$/);
          }
        }
  }, 180_000);

  it('the flow: triads → 7th grips → shells → inversions → drop 2 / drop 3 / rootless, each waiting for the one before (this key, or two other keys)', () => {
    const r = (id: string) => openKeyRungs(FAMS, 4, 'major', 8, { jazz: true, instrument: 'guitar' }).built.find((b) => b.rung.id === id)!.rung;
    expect(cadPrereqOf('guitar', r('g-cadlib-11'), 'major')).toBeNull();
    expect(cadPrereqOf('guitar', r('g-cadlib-12'), 'major')![0].id).toBe('g-cadlib-11');
    // the shells wait for the grips
    for (const id of ['g-jazz-1', 'g-cadlib-1', 'g-cadlib-2', 'g-cadlib-3']) expect(cadPrereqOf('guitar', r(id), 'major')!.map((p) => p.id), id).toEqual(['g-cadlib-12']);
    // the inversions wait for the shells (g-jazz-1's, or the library's on this row's ii–V–I)
    expect(cadPrereqOf('guitar', r('g-cadlib-13'), 'major')!.map((p) => p.id)).toEqual(['g-jazz-1', 'g-cadlib-1']);
    // drop 2, drop 3 and rootless wait for the inversions
    for (const id of ['g-cadlib-4', 'g-cadlib-5', 'g-cadlib-6', 'g-cadlib-7', 'g-cadlib-8', 'g-cadlib-9', 'g-cadlib-10']) expect(cadPrereqOf('guitar', r(id), 'major')!.map((p) => p.id), id).toEqual(['g-cadlib-13']);
    // (each gated level is what its name says: 1–3 shells, 4–10 drop 2 / drop 3 / rootless)
    for (let n = 1; n <= 10; n++) expect(String(lvl(`g-cadlib-${n}`).specs[0].kind).split('~')[2], `g-cadlib-${n}`).toBe(n <= 3 ? 'shell' : n <= 6 ? 'drop2' : n <= 8 ? 'drop3' : 'rootless');
    // the minor row waits for the minor forms
    const m = cadPrereqOf('guitar', { fam: 'g-cadlib', id: 'g-cadlib-12' }, 'minor')![0];
    expect(lvl('g-cadlib-11').specs.filter(m.pick!).map((s) => s.kind)).toEqual(['cad~set:iivi-m-triads~triad']);
    // the piano's chain is untouched, the bass has none
    expect(cadPrereqOf('piano', { fam: 'k-cadlib', id: 'k-cadlib-1' }, 'major')![0].id).toBe('k-cadlib-29');
    expect(cadPrereqOf('piano', { fam: 'g-cadlib', id: 'g-cadlib-12' }, 'major')).toBeNull();
    expect(cadPrereqOf('bass', { fam: 'b-cadlib', id: 'b-cadlib-1' }, 'major')).toBeNull();

    const p12 = cadPrereqOf('guitar', { fam: 'g-cadlib', id: 'g-cadlib-12' }, 'major')!;
    const tri = (root: number) => closedIn(lvl('g-cadlib-11'), root, /set:iivi-triads~/);
    expect(cadPrereqMet(FAMS, 4, p12, {})).toBe(false);
    expect(cadPrereqMet(FAMS, 4, p12, tri(4))).toBe(true);
    // a real placement: measured clean at target in two other keys counts; one key, or the tier alone, does not
    expect(cadPrereqMet(FAMS, 4, p12, tri(0))).toBe(false);
    expect(cadPrereqMet(FAMS, 4, p12, { ...tri(0), ...tri(7) })).toBe(true);
    const picked = (items: Record<string, ItemState>) => keyLadderPicks(FAMS, 4, 'major', 6, items, { ...OPTS, rungs: 99, now: T0 })!.chosenR.map((x) => x.rung.id);
    expect(picked({})).not.toContain('g-cadlib-12');
    // the triads closed in E: the grips may come, the shells and the inversions still wait
    for (const id of picked(tri(4))) expect(['g-cadlib-13', 'g-cadlib-1', 'g-cadlib-4', 'g-jazz-1']).not.toContain(id);
    // the triads and the grips closed in E: the shells may come, the inversions still wait
    const both = { ...tri(4), ...closedIn(lvl('g-cadlib-12'), 4, /set:iivi-sevenths~/) };
    expect(cadPrereqMet(FAMS, 4, cadPrereqOf('guitar', { fam: 'g-jazz', id: 'g-jazz-1' }, 'major')!, both)).toBe(true);
    const p13 = cadPrereqOf('guitar', { fam: 'g-cadlib', id: 'g-cadlib-13' }, 'major')!;
    expect(cadPrereqMet(FAMS, 4, p13, both)).toBe(false);
    for (const id of picked(both)) expect(['g-cadlib-13', 'g-cadlib-4']).not.toContain(id);
    // the shells closed too (g-jazz-1's ii–V–I shells): the inversions may come, drop 2 / drop 3 / rootless still wait
    const shells = { ...both, ...closedIn(lvlOf('g-jazz', 'g-jazz-1'), 4, /^shells$/) };
    expect(cadPrereqMet(FAMS, 4, p13, shells)).toBe(true);
    // (the minor row: the library's minor shells count too)
    expect(cadPrereqMet(FAMS, 4, cadPrereqOf('guitar', { fam: 'g-cadlib', id: 'g-cadlib-13' }, 'minor')!, closedIn(lvl('g-cadlib-1'), 4, /^cad~m-ii-v-i~/))).toBe(true);
    for (const id of picked(shells)) expect(['g-cadlib-4', 'g-cadlib-7', 'g-cadlib-9']).not.toContain(id);
  });

  it('on the path the plain steps come before the shells', () => {
    const at = (id: string) => LEVEL_PLACEMENT[id];
    expect(at('g-cadlib-11')).toBeLessThan(at('g-cadlib-12'));
    expect(at('g-cadlib-12')).toBeLessThan(at('g-cadlib-13'));
    // g-jazz-1 (shells ii–V–I, grade 4) sits at G(4) + 8 · rank 4 = 1092: the grade 4 triads and grips come before it;
    // the grade 5 inversions open grade 5 (the path is grade-monotone), before g-cadlib-1 (grade 6, 1280)
    expect(at('g-cadlib-12')).toBeLessThan(1092);
    expect(at('g-cadlib-13')).toBeGreaterThanOrEqual(1150);
    expect(at('g-cadlib-13')).toBeLessThan(1280);
  });
});

describe('the plain voicings are standard and playable', () => {
  const sets = (xs: number[][]) => new Set(xs.map((x) => x.join('-')));
  const FORM: Record<string, { sets: Set<string>; rootLow: boolean; n: number; oneSet: boolean }> = {
    triad: { sets: sets(G_TRIAD_SETS), rootLow: true, n: 3, oneSet: false },
    grip: { sets: sets(G_GRIP_SETS), rootLow: true, n: 4, oneSet: false },
    'triad-inv': { sets: sets(G_TRIAD_SETS), rootLow: false, n: 3, oneSet: true },
    'drop2-inv': { sets: sets(G_DROP2_INV_SETS), rootLow: false, n: 4, oneSet: true },
  };
  it('g-cadlib 11–13, every form in all 12 keys: the chord’s tones, a 4-fret span, a standard string set, no open strings', () => {
    let n = 0;
    for (const id of ['g-cadlib-11', 'g-cadlib-12', 'g-cadlib-13']) {
      const l = lvl(id);
      expect(l.keys).toHaveLength(12);
      for (const sp of l.specs)
        for (const key of l.keys as number[]) {
          const v = String(sp.kind).split('~')[2];
          const f = FORM[v];
          expect(f, String(sp.kind)).toBeDefined();
          const d = generate({ ...(sp as DrillSpec), key });
          const chords = parseChart(d.chart!.join(' | ')).chords;
          const used = new Set<string>();
          for (const c of chords) {
            const ns = d.notes.filter((x) => Math.abs(x.beat - (c.bar * 4 + c.at)) < 1e-6).sort((a, b) => a.pitch - b.pitch);
            const tag = `${id} ${sp.kind} key ${key} ${c.sym}`;
            expect(ns.length, tag).toBe(f.n);
            const frets = ns.map((x) => x.fret!);
            expect(Math.min(...frets), tag).toBeGreaterThanOrEqual(1);
            expect(Math.max(...frets) - Math.min(...frets), tag).toBeLessThanOrEqual(4);
            const strs = ns.map((x) => x.string!).join('-');
            expect(f.sets.has(strs), `${tag}: strings ${strs}`).toBe(true);
            used.add(strs);
            // exactly the chord's tones (a triad stays a triad; a 7th chord has its four tones), each once
            const want = new Set(c.iv.filter((x) => x < 12).map((x) => (c.root + x) % 12));
            expect(new Set(ns.map((x) => x.pitch % 12)), tag).toEqual(want);
            expect(want.size, tag).toBe(f.n);
            if (f.rootLow) expect(ns[0].pitch % 12, tag).toBe(c.root % 12);
            // close triads (within an octave); the 7th grips / drop 2: the dropped voice under a close chord (a 10th at most)
            expect(ns.at(-1)!.pitch - ns[0].pitch, tag).toBeLessThanOrEqual(f.n === 3 ? 11 : 19);
            n++;
          }
          if (f.oneSet) expect(used.size, `${id} ${sp.kind} key ${key}: one string set`).toBe(1);
        }
    }
    expect(n).toBe(12 * (2 + 2 + 4) * 6);
  });

  it('the classic C-major forms: Dm7 x5756x · G7 3x343x · Cmaj7 x3545x; the triad inversions D-F-A · D-G-B · E-G-C on 3-2-1', () => {
    const grips = generate({ family: 'g-cadlib', kind: 'cad~set:iivi-sevenths~grip', key: 0, hands: 'R', instrument: 'guitar', tempo: 60 } as DrillSpec);
    const shape = (d: ReturnType<typeof generate>, beat: number) => d.notes.filter((x) => x.beat === beat).map((x) => `${x.string}:${x.fret}`).join(' ');
    expect(shape(grips, 0)).toBe('5:5 4:7 3:5 2:6');
    expect(shape(grips, 2)).toBe('6:3 4:3 3:4 2:3');
    expect(shape(grips, 4)).toBe('5:3 4:5 3:4 2:5');
    const inv = generate({ family: 'g-cadlib', kind: 'cad~set:iivi-triads~triad-inv', key: 0, hands: 'R', instrument: 'guitar', tempo: 60 } as DrillSpec);
    expect(shape(inv, 0)).toBe('3:7 2:6 1:5');
    expect(shape(inv, 2)).toBe('3:7 2:8 1:7');
    expect(shape(inv, 4)).toBe('3:9 2:8 1:8');
    // a repeated bar takes the same voicing (the chart doesn't climb the neck)
    expect(shape(inv, 8)).toBe(shape(inv, 0));
  });
});
