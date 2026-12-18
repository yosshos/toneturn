// The piano technique gaps found by the acceptance run (2026-12-07): the triad arpeggios hands together in the
// inversions (arpeggios-18 / -19), hand-over-hand (arpeggios-20), the skip arpeggio 1-5-3-8 on the triad (arpeggios-21),
// the one-hand inversions wired as rungs (arpeggios-2 / -9), and the minor 6 from the 5th of the V (k-sharm-28 option 4)
// on its own rung. Fingering (the standard books' rules), all 12 keys on both rows, a perfect take clean, rubato first,
// the wiring (rows, tiers, nps rungs, edges).

import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families, specDrills } from '../src/engine/drills/plan';
import { generate, triadArpFinger } from '../src/engine/drills/generate';
import { analyzeTake, expTimeMs } from '../src/engine/drills/analyze';
import { openKeyRungs, keyLadderPicks, rungIdOf } from '../src/engine/drills/keyIndex';
import { topRungs, openUntil, rungTiers } from '../src/engine/drills/topLadder';
import { edgesInto } from '../src/engine/offer/graph';
import { contentTier } from '../src/engine/contentTier';
import { rubatoStage } from '../src/engine/drills/rubato';
import type { Drill, DrillSpec, PlayedNote } from '../src/engine/drills/types';
import { expectGateFloor } from './helpers/subGateFloor';

const fams = families('piano');
const arps = fams.find((f) => f.id === 'arpeggios')!;
const lvl = (id: string) => arps.levels.find((l) => l.id === id)!;
type Row = 'major' | 'minor';
const mod = (n: number) => ((n % 12) + 12) % 12;
const BLACK = [1, 3, 6, 8, 10];
const NEW = ['arpeggios-18', 'arpeggios-19', 'arpeggios-20', 'arpeggios-21'];
/** [rung id, rows, home tier, open until (undefined = for good)] */
const WIRED: [string, Row[], number, number | undefined][] = [
  ['arpeggios-2', ['major'], 4, 8],
  ['arpeggios-9', ['minor'], 4, 8],
  ['arpeggios-18', ['major', 'minor'], 6, 8],
  ['arpeggios-19', ['major', 'minor'], 7, 8],
  ['arpeggios-20', ['major', 'minor'], 4, 6],
  ['arpeggios-21', ['major', 'minor'], 4, 6],
];
const at = (root: number, g: Row, t: number, rid: string) => openKeyRungs(fams, root, g, t).built.filter((b) => rungIdOf(b.rung) === rid);
const arp = (key: number, o: Partial<DrillSpec> = {}): Drill => generate({ family: 'arpeggios', kind: 'arp-triad', hands: 'RL', key, octaves: 2, ...o } as DrillSpec);
const line = (d: Drill, h: 'R' | 'L') => d.notes.filter((n) => n.hand === h).sort((a, b) => a.beat - b.beat);
/** The fingers of one hand going up (the first half of the path, top included). */
const upFingers = (d: Drill, h: 'R' | 'L') => {
  const l = line(d, h);
  return l.slice(0, Math.ceil(l.length / 2)).map((n) => n.finger);
};
function perfectTake(d: Drill, bpm = d.startBpm): PlayedNote[] {
  return d.notes.map((n) => ({ pitch: n.pitch, on: expTimeMs(d, n.beat, bpm), off: expTimeMs(d, n.beat + n.dur, bpm) - 20, vel: 80 }));
}

describe('triad arpeggio fingering (the standard books’ rules)', () => {
  it('C major: root position RH 1-2-3 … 5, LH 5-4-2-1; 1st inversion RH 1-2-4 … 5, LH 5-4-2-1; 2nd inversion RH 1-2-4, LH 5-3-2-1', () => {
    expect(upFingers(arp(0), 'R')).toEqual([1, 2, 3, 1, 2, 3, 5]);
    expect(upFingers(arp(0), 'L')).toEqual([5, 4, 2, 1, 4, 2, 1]);
    expect(upFingers(arp(0, { option: 1 }), 'R')).toEqual([1, 2, 4, 1, 2, 4, 5]);
    expect(upFingers(arp(0, { option: 1 }), 'L')).toEqual([5, 4, 2, 1, 4, 2, 1]);
    expect(upFingers(arp(0, { option: 2 }), 'R')).toEqual([1, 2, 4, 1, 2, 4, 5]);
    expect(upFingers(arp(0, { option: 2 }), 'L')).toEqual([5, 3, 2, 1, 3, 2, 1]);
  });
  it('the black-key majors: D♭, E♭, A♭ RH 2-1-2-4, LH 2-1-4-2; A minor RH 1-2-3, LH 5-4-2-1', () => {
    for (const k of [1, 3, 8]) {
      expect(upFingers(arp(k), 'R').slice(0, 4), `key ${k}`).toEqual([2, 1, 2, 4]);
      expect(upFingers(arp(k), 'L').slice(0, 4), `key ${k}`).toEqual([2, 1, 4, 2]);
    }
    expect(upFingers(arp(9, { minor: true }), 'R').slice(0, 4)).toEqual([1, 2, 3, 1]);
    expect(upFingers(arp(9, { minor: true }), 'L').slice(0, 4)).toEqual([5, 4, 2, 1]);
  });
  it('the old white-key root-position fingering is unchanged (one hand and hands together)', () => {
    for (const k of [0, 5, 7]) for (const hands of ['R', 'L', 'RL'] as const) {
      const d = arp(k, { hands });
      for (const n of d.notes) expect(n.finger, `${k} ${hands}`).toBeDefined();
    }
  });
  it('every triad arpeggio of the new and wired levels, all 12 keys: the thumb never on a black key (but the all-black root positions), the same finger up and down; the all-black inversions stay unfingered', () => {
    for (const id of ['arpeggios-2', 'arpeggios-9', 'arpeggios-18', 'arpeggios-19'])
      for (const sp of lvl(id).specs)
        for (let k = 0; k < 12; k++) {
          const d = generate({ ...sp, key: k } as DrillSpec);
          const allBlack = (sp as { minor?: boolean }).minor ? k === 3 : k === 6;
          const inv = ((sp as { option?: number }).option ?? 0) > 0 && !/broken|alt|skip/.test(String(sp.kind));
          for (const n of d.notes) {
            if (allBlack && inv) {
              expect(n.finger, `${id} ${k}`).toBeUndefined();
              continue;
            }
            if (allBlack && n.finger === undefined) continue;
            expect(n.finger, `${d.itemId} ${n.pitch}`).toBeGreaterThanOrEqual(1);
            expect(n.finger!, `${d.itemId}`).toBeLessThanOrEqual(5);
            if (n.finger === 1 && !allBlack) expect(BLACK.includes(mod(n.pitch)), `${d.itemId} thumb on ${n.pitch}`).toBe(false);
          }
          for (const h of ['R', 'L'] as const) {
            const by = new Map<number, Set<number | undefined>>();
            for (const n of line(d, h)) (by.get(n.pitch) ?? by.set(n.pitch, new Set()).get(n.pitch)!).add(n.finger);
            for (const [p, fs] of by) expect(fs.size, `${d.itemId} ${h} ${p}`).toBe(1);
          }
        }
  });
  it('the helper: the all-black triads in root position (owner 2026-12-08, ABRSM-style default; Kelley chart): thumbs on the root', () => {
    const fs = (root: number, tones: number[], h: 'R' | 'L') => [0, 1, 2, 3, 4, 5, 6].map((k) => triadArpFinger(root, tones, h, k, 0, 6));
    // F♯ major, two octaves up: RH 1 2 3 1 2 3 5, LH 5 3 2 1 3 2 1
    expect(fs(6, [0, 4, 7], 'R')).toEqual([1, 2, 3, 1, 2, 3, 5]);
    expect(fs(6, [0, 4, 7], 'L')).toEqual([5, 3, 2, 1, 3, 2, 1]);
    // E♭ minor: RH 1 2 3 1 2 3 5, LH 5 4 2 1 4 2 1
    expect(fs(3, [0, 3, 7], 'R')).toEqual([1, 2, 3, 1, 2, 3, 5]);
    expect(fs(3, [0, 3, 7], 'L')).toEqual([5, 4, 2, 1, 4, 2, 1]);
    // their inversions: no verified source, no finger
    expect(triadArpFinger(6, [0, 4, 7], 'R', 1, 1, 7)).toBeUndefined();
    expect(triadArpFinger(0, [0, 4, 7], 'R', 6, 0, 6)).toBe(5);
  });
  it('the generated F♯ major and E♭ minor arpeggios carry those fingers in both hands', () => {
    for (const [key, minor, lh] of [[6, false, 3], [3, true, 4]] as const) {
      const d = arp(key, minor ? { minor } : {});
      for (const n of d.notes) expect(n.finger, `${key} ${n.hand} ${n.pitch}`).toBeDefined();
      const L = line(d, 'L').map((n) => n.finger);
      const R = line(d, 'R').map((n) => n.finger);
      expect(R.slice(0, 7)).toEqual([1, 2, 3, 1, 2, 3, 5]);
      expect(L.slice(0, 7)).toEqual([5, lh, 2, 1, lh, 2, 1]);
    }
  });
});

describe('the skip arpeggio 1-5-3-8 (arpeggios-21)', () => {
  it('C major and C minor: C G E C, E C G E, G E C G …; each position fingered as its blocked chord', () => {
    const d = generate({ ...lvl('arpeggios-21').specs[0], key: 0 } as DrillSpec);
    expect(d.notes.slice(0, 8).map((n) => n.pitch)).toEqual([60, 67, 64, 72, 64, 72, 67, 76]);
    expect(d.notes.slice(0, 8).map((n) => n.finger)).toEqual([1, 3, 2, 5, 1, 4, 2, 5]);
    expect(d.title.en).toMatch(/skip arpeggio 1-5-3-8/);
    const m = generate({ family: 'arpeggios', kind: 'broken-alt', option: 0, hands: 'L', perBeat: 2, minor: true, key: 0 } as DrillSpec);
    expect(m.notes.slice(0, 4).map((n) => n.pitch)).toEqual([48, 55, 51, 60]);
    expect(m.notes.slice(0, 4).map((n) => n.finger)).toEqual([5, 2, 3, 1]);
    expect(m.title.en).toMatch(/C minor/);
  });
  it('the four-note forms of arpeggios-17 keep their notes and no written fingering', () => {
    const d = generate({ family: 'arpeggios', kind: 'broken-alt', option: 1, hands: 'RL', perBeat: 4, key: 0 } as DrillSpec);
    expect(d.notes.every((n) => n.finger === undefined)).toBe(true);
    expect(line(d, 'R').slice(0, 4).map((n) => n.pitch)).toEqual([55, 62, 59, 65]);
  });
});

describe('hand-over-hand (arpeggios-20)', () => {
  it('C major, 3 octaves: LH C E G, RH C E G an octave up, the LH crossing over for the next octave, the RH on the top C, then back', () => {
    const d = generate({ ...lvl('arpeggios-20').specs[0], key: 0 } as DrillSpec);
    const seq = d.notes.slice().sort((a, b) => a.beat - b.beat);
    expect(seq.slice(0, 10).map((n) => `${n.hand}${n.pitch}`).join(' ')).toBe('L48 L52 L55 R60 R64 R67 L72 L76 L79 R84');
    expect(seq.slice(0, 10).map((n) => n.finger)).toEqual([5, 3, 1, 1, 3, 5, 5, 3, 1, 1]);
    expect(seq.slice(10).map((n) => n.pitch)).toEqual(seq.slice(0, 9).map((n) => n.pitch).reverse());
    // never two notes at once; not a hands-together goal
    expect(new Set(seq.map((n) => n.beat)).size).toBe(seq.length);
    expect(d.goal.hands).toBe(false);
    expect(d.title.en).toMatch(/hand-over-hand/);
  });
  it('all 12 keys, 3 and 4 octaves, major and minor: in range, the crossing group above the other hand', () => {
    for (const sp of lvl('arpeggios-20').specs)
      for (let k = 0; k < 12; k++) {
        const d = generate({ ...sp, key: k } as DrillSpec);
        for (const n of d.notes) expect(n.pitch >= 33 && n.pitch <= 96, `${d.itemId} ${n.pitch}`).toBe(true);
        const s = d.notes.slice().sort((a, b) => a.beat - b.beat);
        expect(s[6].hand).toBe('L');
        expect(s[6].pitch).toBeGreaterThan(s[5].pitch);
        expect(mod(s[1].pitch - s[0].pitch)).toBe((sp as { minor?: boolean }).minor ? 3 : 4);
      }
  });
});

describe('the minor 6 from the 5th of the V (k-sharm-28 option 4)', () => {
  const sharm = fams.find((f) => f.id === 'k-sharm')!;
  it('in C: over G7 the Dm6 minor 6th-diminished scale (D E F G A B♭ B C♯), then C6', () => {
    const l = sharm.levels.find((x) => x.id === 'k-sharm-28')!;
    const sp = l.specs.find((s) => (s as { option?: number }).option === 4)!;
    const d = generate({ ...sp, key: 0 } as DrillSpec);
    const firstBars = d.notes.filter((n) => n.beat < 8).map((n) => mod(n.pitch));
    for (const p of firstBars) expect([2, 4, 5, 7, 9, 10, 11, 1]).toContain(p);
    expect(d.title.en).toMatch(/Dm6/);
  });
  it('a key-session rung on the major rows from T6 (all 12 keys), titled "from the 5th"; the T8 cell keeps the other three minor 6ths', () => {
    for (let root = 0; root < 12; root++) {
      const b = at(root, 'major', 6, 'm6on5:k-sharm-28');
      expect(b.length, `${root}`).toBe(1);
      expect(b[0].lvl.specs.map((s) => (s as { option?: number }).option)).toEqual([4]);
      expect(b[0].lvl.title.en).toMatch(/from the 5th/);
    }
    expect(at(0, 'major', 5, 'm6on5:k-sharm-28').length).toBe(0);
    expect(at(0, 'minor', 6, 'm6on5:k-sharm-28').length).toBe(0);
    const t8 = at(0, 'major', 8, 'k-sharm-28');
    expect(t8[0].lvl.specs.map((s) => (s as { option?: number }).option)).toEqual([5, 6, 7]);
  });
});

describe('every new item: 12 keys, a perfect take clean, rubato first, a timed item with the usual click', () => {
  const all = (): { id: string; d: Drill }[] => {
    const out: { id: string; d: Drill }[] = [];
    for (const id of NEW) lvl(id).specs.forEach((sp) => {
      for (let k = 0; k < 12; k++) out.push({ id, d: generate({ ...sp, key: k } as DrillSpec) });
    });
    const s28 = fams.find((f) => f.id === 'k-sharm')!.levels.find((x) => x.id === 'k-sharm-28')!.specs.find((s) => (s as { option?: number }).option === 4)!;
    for (let k = 0; k < 12; k++) out.push({ id: 'k-sharm-28', d: generate({ ...s28, key: k } as DrillSpec) });
    return out;
  };
  it('a clean take of the written notes is clean', () => {
    for (const { id, d } of all()) {
      const m = analyzeTake(d, d.startBpm, perfectTake(d));
      expect(m.verdict, `${id} ${d.itemId}: ${m.why.en}`).toBe('clean');
    }
  });
  it('a new item starts untimed (free time), then its tempo; the click is the default one (count-in, click, now-cue as for other timed items)', () => {
    for (const { d } of all()) {
      expect(rubatoStage(undefined, d), d.itemId).toBe('free');
      expect(d.click === undefined || d.click === 'all', d.itemId).toBe(true);
      expect(d.untimed, d.itemId).toBeFalsy();
      expect(d.startBpm).toBeGreaterThanOrEqual(40);
    }
  });
  it('bilingual titles; new ids continue the numbering; the existing levels keep their ids and specs', () => {
    // (arpeggios-22 / -23: SPEC-PRACTICE-BY-SUBAREA §10 B10, the arpeggio cells L1–L2; -24…-31: AUDIT-TECH-CANON §6, the
    // V7 / vii°7 chords and arpeggios through the inversions)
    expect(arps.levels.map((l) => l.id)).toEqual(Array.from({ length: 31 }, (_, i) => `arpeggios-${i + 1}`));
    for (const id of NEW) {
      expect(/[֐-׿]/.test(lvl(id).title.he), id).toBe(true);
      for (const d of specDrills(lvl(id), 0, 'fifths-up')) expect(/[֐-׿]/.test(d.title.he), d.itemId).toBe(true);
    }
    expect(lvl('arpeggios-17').specs.length).toBe(3);
    expect(lvl('arpeggios-3').specs.length).toBe(2);
  });
});

describe('the wiring: rows, tiers, nps rungs, edges', () => {
  it('each rung at its home tier on its rows, absent below, open as declared; each row its own spec, all 12 keys', () => {
    for (const [rid, rows, min, until] of WIRED)
      for (const g of rows) {
        // B3 (SPEC-PRACTICE-BY-SUBAREA §3.3): present from the sub-area gate's reach (home − 1, the stretch), absent below
        expectGateFloor(at, g, min, rid);
        expect(at(0, g, 8, rid).length, `${rid} ${g} T8`).toBe(until === 8 ? 1 : 0);
        for (let root = 0; root < 12; root++) {
          const b = at(root, g, min, rid)[0];
          expect(b, `${rid} ${g} ${root}`).toBeTruthy();
          expect(b.lvl.specs.every((s) => !!(s as { minor?: boolean }).minor === (g === 'minor')), `${rid} ${g}`).toBe(true);
        }
      }
  });
  it('the arpeggio rows carry nps rungs; the content tier is the home tier', () => {
    const rungs = topRungs('piano');
    for (const [rid, , min] of WIRED) {
      const r = rungs.find((x) => x.id === rid)!;
      expect(rungTiers(r).length, rid).toBeGreaterThan(1);
      expect(contentTier(rid), rid).toBe(min);
    }
  });
  it('the edges: two hands after one hand, 4 octaves after 2, hand-over-hand after hands together, skip after broken chords, the minor 6 after the 6th-dim scale', () => {
    const src = (id: string, g?: Row, option?: number) => edgesInto(`tech:${id}`, { ...(g ? { group: g } : {}), ...(option !== undefined ? { option } : {}) }).filter((e) => e.source === 'canon').map((e) => e.from.map((f) => `${f.node.replace('tech:', '')}${f.pick ? '~' + f.pick : ''}`).join(' | '));
    expect(src('arpeggios-18', 'major')).toEqual(['arpeggios-2']);
    expect(src('arpeggios-18', 'minor')).toEqual(['arpeggios-9']);
    expect(src('arpeggios-19', 'minor')).toEqual(['arpeggios-18~^arp-triad#m$']);
    expect(src('arpeggios-20', 'major')).toEqual(['arpeggios-3~^arp-triad#M$ | arpeggios-12~^arp-triad#M$']);
    expect(src('arpeggios-21', 'minor')).toEqual(['arpeggios-8 | arpeggios-12~^arp-triad#m$']);
    expect(src('k-sharm-28', 'major', 4)).toEqual(['harris-1']);
    expect(src('k-sharm-28', 'major', 5)).toEqual([]);
  });
  it('every edge has a source open on the target’s row at every tier the target is open', () => {
    const rungs = topRungs('piano');
    for (const [rid, rows, min, until] of [...WIRED.filter(([r]) => NEW.includes(r)), ['k-sharm-28', ['major'], 6, undefined] as [string, Row[], number, number | undefined]])
      for (const g of rows)
        for (const e of edgesInto(`tech:${rid}`, { group: g, ...(rid === 'k-sharm-28' ? { option: 4 } : {}) }).filter((x) => x.source === 'canon'))
          for (let t = min; t <= (until ?? 8); t++) {
            const ok = e.from.some((f) => {
              const sid = f.node.replace('tech:', '');
              return rungs.some((r) => r.id === sid && r.min <= t && (openUntil(r) ?? 99) >= t && (r.rows === 'b' || r.rows === (g === 'major' ? 'M' : 'm')));
            });
            expect(ok, `${rid} ${g} T${t}`).toBe(true);
          }
  });
  it('a new learner is offered none of the gated rungs; the session still builds', () => {
    for (const g of ['major', 'minor'] as Row[]) {
      const p = keyLadderPicks(fams, 0, g, 8, {}, { now: '2026-12-07T10:00:00Z' })!;
      const ids = p.all.map((x) => rungIdOf(x.rung));
      for (const rid of [...NEW, 'm6on5:k-sharm-28']) expect(ids, `${g} ${rid}`).not.toContain(rid);
      expect(p.chosenR.length).toBeGreaterThan(3);
    }
  });
});
