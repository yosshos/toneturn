// Owner 2026-12-21 (level test, k-ear-3 "Intervals up · A♭"): the header said A♭ major but no key was played and the two
// notes were random and chromatic, so half of them were outside the key. The rule, over every by-ear call of the pianist's
// ear: the key is played first (its cadence, or a progression that opens on the tonic), the header's key is true of every
// note, and the first interval level is diatonic, inside the tonic octave, from the first pool. Owner 2026-12-22: the key is
// the lead-in before every excerpt (keyLeadIn: ii–V–I, or the tonic chord from Level 7; tests/earLeadIn.test.ts).
import { describe, expect, it } from 'vitest';
import { catalog, generate, SCALE_INTERVALS } from '../src/engine/drills/generate';
import { INTERVALS_FIRST_POOL } from '../src/engine/intervalPool';

const mod = (n: number, m: number) => ((n % m) + m) % m;
const kEar = catalog().find((f) => f.id === 'k-ear')!;
const ALL = Array.from({ length: 12 }, (_, i) => i);
const MAJ = SCALE_INTERVALS.major;

describe('k-ear: the key comes first', () => {
  it('every call of every level, in every key, opens on its key: the ii–V–I lead-in, or the tonic chord (a lead-in from Level 7, or a progression on I)', () => {
    const bad: string[] = [];
    let n = 0;
    for (const lv of kEar.levels)
      for (const sp of lv.specs)
        for (const key of ALL) {
          const d = generate({ ...sp, key });
          const first = d.listen!.notes.filter((x) => x.beat === 0).flatMap((x) => x.midi);
          const pcs = new Set(first.map((p) => mod(p, 12)));
          // a transposition's call opens in its SOURCE key (its own lead-in names both keys in the title): the chord is a
          // tonic triad of some key; everywhere else it is the item's key. A tonic chord: the tonic lowest, and its third or fifth
          // above it (a shell voicing has the third and the seventh, no fifth).
          const at2 = d.listen!.notes.filter((x) => x.beat === 2).flatMap((x) => x.midi);
          const cadence = at2.length > 2 && d.listen!.notes.some((x) => x.beat === 1);
          const tonic = sp.kind === 'transpose-k' ? mod(Math.min(...(cadence ? at2 : first)), 12) : key;
          n++;
          const tonicChord = mod(Math.min(...first), 12) === tonic && [3, 4, 7].some((i) => pcs.has(mod(tonic + i, 12)));
          const iiVI = cadence && mod(Math.min(...first), 12) === mod(tonic + 2, 12) && mod(Math.min(...at2), 12) === tonic;
          if (!tonicChord && !iiVI) bad.push(`${lv.id} ${sp.kind}/${sp.option ?? 0} in ${key}`);
        }
    expect(n).toBeGreaterThan(300);
    expect(bad).toEqual([]);
  });

  it('bass-line and chords: the ii–V–I lead-in before the progression, whatever chord it opens on', () => {
    for (const [kind, op] of [['bass-line', 0], ['chords', 0], ['bass-line', 3], ['chords', 3]] as const)
      for (let i = 0; i < 40; i++) {
        const d = generate({ family: 'k-ear', kind, option: op, hands: 'R', key: 0, salt: `s${i}`, tempo: 72 });
        const bass = (b: number) => mod(Math.min(...d.listen!.notes.filter((x) => x.beat === b).flatMap((x) => x.midi)), 12);
        expect([bass(0), bass(1), bass(2)]).toEqual([2, 7, 0]);
      }
  });
});

describe('k-ear-3: intervals in the key', () => {
  const lv = kEar.levels.find((l) => l.id === 'k-ear-3')!;
  it('every note, of every op and key and fresh call, is a degree of the key, in its tonic octave, with a size from the first pool', () => {
    let notes = 0;
    for (const sp of lv.specs)
      for (const key of ALL)
        for (let i = 0; i < 12; i++) {
          const d = generate({ ...sp, key, salt: `lt${i}` });
          const heard = d.listen!.notes.filter((x) => x.midi.length <= 2); // the calls (the lead-in chords are four notes)
          const inKey = new Set(MAJ.map((x) => mod(key + x, 12)));
          for (const c of heard)
            for (const p of c.midi) {
              notes++;
              expect(inKey.has(mod(p, 12))).toBe(true);
            }
          // every round is two sounded notes within an octave, of a pool size
          const rounds = [0, 1, 2, 3].map((r) => heard.filter((x) => x.beat >= 4 + r * 12 && x.beat < 4 + r * 12 + 4).flatMap((x) => x.midi));
          for (const r of rounds) {
            expect(r.length).toBe(2);
            expect(INTERVALS_FIRST_POOL).toContain(Math.abs(r[0] - r[1]));
          }
          // near the tonic: all four rounds sit inside one octave of each other (the tonic's octave and its octave note)
          const all = rounds.flat();
          expect(Math.max(...all) - Math.min(...all)).toBeLessThanOrEqual(12);
          // the header names the key: its signature and chip are true
          expect(d.title.en.endsWith(' · ' + ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'][key])).toBe(true);
        }
    expect(notes).toBeGreaterThan(1000);
  });
  it('the answer is the two notes that were played, in order, and the lower of the two on a down take comes second', () => {
    const sp = lv.specs.find((x) => x.option === 1)!;
    let down = 0;
    for (let i = 0; i < 20; i++) {
      const d = generate({ ...sp, key: 8, salt: `d${i}` });
      const call = d.listen!.notes.filter((x) => x.midi.length === 1).map((x) => x.midi[0]);
      const ans = d.notes.map((x) => x.pitch);
      expect(ans).toEqual(call);
      if (call[0] > call[1]) down++;
    }
    expect(down).toBeGreaterThan(0);
  });
});
