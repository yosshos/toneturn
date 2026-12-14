// SPEC-SCALE-SWITCHING §3.6, §4 (P0): genSwitch SW0–SW4 — ranges and hands, each segment in its scale, the switch
// counts, the spelling (one letter per degree; the partner by letter with the m3 / tritone exceptions; ≤ 7 accidentals,
// no double accidental; no seam in a pair; one seam per cycle start, probe sw2/seam.mjs), `vary` outside the item id,
// the draw-table sizes N of §4.2, the defaults, the draw, the siblings.
import { describe, expect, it } from 'vitest';
import { drawVary, genSwitch, hasDrawTable, itemIdOf, keyName, rhBase } from '../src/engine/drills/generate';
import { accidentalsOf, drawTable, legalMajor, parseName, partnerOf, permuteDraws, rootStartVary, type PartnerKind } from '../src/engine/drills/switchLines';
import { hasRubato } from '../src/engine/drills/rubato';
import type { Drill, DrillSpec, FamilyId } from '../src/engine/drills/types';
import { MAJOR_KEY_NAMES } from '../src/engine/keyNames';

const FAM = 'k-switch' as FamilyId;
const sp = (kind: string, key: number, option?: number, vary?: number, hands: DrillSpec['hands'] = 'R', more: Partial<DrillSpec> = {}): DrillSpec => ({ family: FAM, kind, key, option, hands, vary, ...more });
const ITEMS: { kind: string; option?: number; n: number }[] = [
  { kind: 'sw-degree', n: 14 },
  { kind: 'sw-pair', option: 0, n: 28 },
  { kind: 'sw-pair', option: 1, n: 14 },
  { kind: 'sw-pair', option: 2, n: 14 },
  { kind: 'sw-pair', option: 3, n: 14 },
  { kind: 'sw-updown', option: 0, n: 16 },
  { kind: 'sw-cycle', option: 0, n: 14 },
  { kind: 'sw-cycle', option: 1, n: 14 },
  { kind: 'sw-cycle', option: 2, n: 14 },
  { kind: 'sw-cycle', option: 3, n: 14 },
];
const label = (i: (typeof ITEMS)[number]) => `${i.kind} op ${i.option ?? '-'}`;
const each = (f: (d: Drill, it: (typeof ITEMS)[number], v: number, key: number) => void, hands: DrillSpec['hands'] = 'R') => {
  for (const it of ITEMS) for (let key = 0; key < 12; key++) for (let v = 0; v < it.n; v++) f(genSwitch(sp(it.kind, key, it.option, v, hands)), it, v, key);
};
/** The pitch-class set and spelling a note's segment is played in: the first segment's `from`, then each switch's `to`. */
const segOf = (d: Drill, beat: number) => {
  const sws = d.switches ?? [];
  let k = -1;
  for (let j = 0; j < sws.length; j++) if (beat >= sws[j].beat) k = j;
  return k < 0 ? (sws[0]?.from ?? null) : sws[k].to;
};

describe('§4.2 draw tables', () => {
  it('the table sizes N (§4.2): SW0 14, SW1 28, SW4 pairs 14, SW2 16, cycles 14, sw-par 14, ch-river / ch-arps 8, ch-vamp op 0 14', () => {
    for (const it of ITEMS) expect(drawTable(sp(it.kind, 0, it.option))!.length, label(it)).toBe(it.n);
    expect(drawTable(sp('sw-par', 0, 0))!.length).toBe(14);
    expect(drawTable(sp('ch-river', 0, 0))!.length).toBe(8);
    expect(drawTable(sp('ch-arps', 0))!.length).toBe(8);
    expect(drawTable(sp('ch-vamp', 0, 0))!.length).toBe(14);
    for (const o of [1, 2]) expect(drawTable(sp('ch-vamp', 0, o))).toBeNull();
    for (const k of ['ch-tones', 'ch-outline', 'ch-shapes', 'ch-penta', 'h16-chains', 'h24-m6chain', 'pos-cue', 'scale']) {
      expect(hasDrawTable(sp(k, 0)), k).toBe(false);
      expect(drawTable(sp(k, 0))).toBeNull();
    }
    expect(hasDrawTable(sp('ch-vamp', 0, 0))).toBe(true);
    for (const o of [0, 1, 2, 3]) expect(hasDrawTable(sp('sw-pair', 0, o))).toBe(true);
  });

  it('entries are ordered by degree, then direction (up first), then side (5th up first); the defaults are the first entries', () => {
    expect(drawTable(sp('sw-pair', 0, 0))!.slice(0, 5)).toEqual([
      { deg: 1, dir: 1, side: 'up' },
      { deg: 1, dir: 1, side: 'down' },
      { deg: 1, dir: -1, side: 'up' },
      { deg: 1, dir: -1, side: 'down' },
      { deg: 2, dir: 1, side: 'up' },
    ]);
    expect(drawTable(sp('sw-degree', 0))!.slice(0, 3)).toEqual([{ deg: 1, dir: 1 }, { deg: 1, dir: -1 }, { deg: 2, dir: 1 }]);
    // SW2: degree 3, up, 5th up is its first legal start
    expect(drawTable(sp('sw-updown', 0, 0))![0]).toEqual({ deg: 3, dir: 1, side: 'up' });
    expect(drawTable(sp('sw-updown', 0, 0))!.map((e) => e.deg)).toEqual([3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 6, 6, 6, 6]);
    expect(drawTable(sp('ch-river', 0))![0]).toEqual({ tone: 0, dir: 1 });
  });

  it('every entry is a distinct line: N distinct note sequences per item, in every key', () => {
    for (const it of ITEMS)
      for (let key = 0; key < 12; key++) {
        const seen = new Set<string>();
        for (let v = 0; v < it.n; v++) seen.add(genSwitch(sp(it.kind, key, it.option, v)).notes.map((n) => n.pitch).join(','));
        expect(seen.size, `${label(it)} key ${key}`).toBe(it.n);
      }
  });

  it('the default vary (absent) is entry 0 and deterministic; vary stays out of the item id, and in the drill spec', () => {
    for (const it of ITEMS)
      for (let key = 0; key < 12; key++) {
        const a = genSwitch(sp(it.kind, key, it.option));
        const b = genSwitch(sp(it.kind, key, it.option, 0));
        expect(a.notes).toEqual(b.notes);
        expect(genSwitch(sp(it.kind, key, it.option)).notes).toEqual(a.notes);
        const ids = new Set(Array.from({ length: it.n }, (_, v) => genSwitch(sp(it.kind, key, it.option, v)).itemId));
        expect(ids.size).toBe(1);
        expect([...ids][0]).toBe(itemIdOf(sp(it.kind, key, it.option)));
        expect(genSwitch(sp(it.kind, key, it.option, 3)).spec.vary).toBe(3);
      }
    // SW0's default: the root, up; SW2's: degree 3 (E in C), up, in C and G
    expect(genSwitch(sp('sw-degree', 0)).notes[0].pitch).toBe(60);
    const sw2 = genSwitch(sp('sw-updown', 0, 0));
    expect(sw2.notes[0].pitch).toBe(64);
    expect(sw2.title.en).toMatch(/^Up in C major, down in G major/);
  });

  it('drawVary: a per-item permutation — N takes in a row visit every line once, no two consecutive takes repeat', () => {
    for (const it of ITEMS)
      for (const key of [0, 6, 11]) {
        const s = sp(it.kind, key, it.option);
        const draws = Array.from({ length: 2 * it.n }, (_, i) => drawVary(s, i)!);
        expect(new Set(draws.slice(0, it.n)).size).toBe(it.n);
        expect(draws.slice(it.n)).toEqual(draws.slice(0, it.n));
        for (let i = 1; i < draws.length; i++) expect(draws[i]).not.toBe(draws[i - 1]);
        // the same on every device: seeded by the item id
        expect(draws).toEqual(Array.from({ length: 2 * it.n }, (_, i) => drawVary({ ...s }, i)));
        expect(permuteDraws(itemIdOf(s), it.n).sort((a, b) => a - b)).toEqual(Array.from({ length: it.n }, (_, i) => i));
      }
    expect(drawVary(sp('scale', 0), 3)).toBeUndefined();
  });

  it('drawVary with `open`: closed partner sides are dropped; with no side open, both count as open', () => {
    const s = sp('sw-pair', 0, 0);
    const T = drawTable(s)!;
    const up = Array.from({ length: 14 }, (_, i) => drawVary(s, i, ['up'])!);
    expect(new Set(up).size).toBe(14);
    expect(up.every((v) => T[v].side === 'up')).toBe(true);
    const down = Array.from({ length: 14 }, (_, i) => drawVary(s, i, ['down'])!);
    expect(down.every((v) => T[v].side === 'down')).toBe(true);
    expect(Array.from({ length: 28 }, (_, i) => drawVary(s, i, []))).toEqual(Array.from({ length: 28 }, (_, i) => drawVary(s, i)));
    // tables without sides ignore `open`
    const c = sp('sw-cycle', 0, 0);
    expect(drawVary(c, 5, ['up'])).toBe(drawVary(c, 5));
  });
});

describe('§3.1 ranges and hands', () => {
  it('RH inside 2 octaves from rhBase(anchor); LH alone the same line 2 octaves lower; HT parallel, LH an octave below', () => {
    for (const it of ITEMS)
      for (let key = 0; key < 12; key++)
        for (const v of [0, 1, it.n - 1]) {
          const r = genSwitch(sp(it.kind, key, it.option, v, 'R'));
          const lo = rhBase(key);
          for (const n of r.notes) {
            expect(n.pitch).toBeGreaterThanOrEqual(lo);
            expect(n.pitch).toBeLessThanOrEqual(lo + 24);
            expect(n.hand).toBe('R');
          }
          const l = genSwitch(sp(it.kind, key, it.option, v, 'L'));
          expect(l.notes.map((n) => n.pitch)).toEqual(r.notes.map((n) => n.pitch - 24));
          expect(l.notes.every((n) => n.hand === 'L')).toBe(true);
          const ht = genSwitch(sp(it.kind, key, it.option, v, 'RL'));
          expect(ht.notes.filter((n) => n.hand === 'R').map((n) => n.pitch)).toEqual(r.notes.map((n) => n.pitch));
          expect(ht.notes.filter((n) => n.hand === 'L').map((n) => n.pitch)).toEqual(r.notes.map((n) => n.pitch - 12));
          expect(ht.goal.hands).toBe(true);
          expect(ht.title.en).toMatch(/HT/);
        }
  });

  it('lengths and switch counts (§4.3): SW0 2 bars, no switches; pairs 16 bars, 7; SW2 8 bars, 7; cycles 24 / 12 bars, 11', () => {
    const want: Record<string, [number, number]> = { 'sw-degree:-': [8, 0], 'sw-pair:0': [64, 7], 'sw-pair:1': [64, 7], 'sw-pair:2': [64, 7], 'sw-pair:3': [64, 7], 'sw-updown:0': [32, 7], 'sw-cycle:0': [96, 11], 'sw-cycle:1': [96, 11], 'sw-cycle:2': [48, 11], 'sw-cycle:3': [48, 11] };
    for (const it of ITEMS) {
      const d = genSwitch(sp(it.kind, 2, it.option, 1));
      const [beats, sw] = want[`${it.kind}:${it.option ?? '-'}`];
      expect(d.beats, label(it)).toBe(beats);
      expect(d.switches!.length).toBe(sw);
      expect(d.notes.length).toBe(it.kind === 'sw-degree' ? 15 : beats * 2);
      expect(d.meter).toBe(4);
      expect(!!d.paged).toBe(beats > 32);
      if (sw) expect(sw).toBeGreaterThanOrEqual(5);
      for (const s of d.switches!) expect(s.bar).toBe(Math.floor(s.beat / 4));
    }
  });

  it('SW0: degree n an octave up (or down) and back, in the key', () => {
    for (let key = 0; key < 12; key++)
      for (let v = 0; v < 14; v++) {
        const d = genSwitch(sp('sw-degree', key, undefined, v));
        const e = drawTable(d.spec)![v];
        const ps = d.notes.map((n) => n.pitch);
        expect(ps[7] - ps[0]).toBe(12 * e.dir);
        expect(ps[14]).toBe(ps[0]);
        expect((ps[0] - key - [0, 2, 4, 5, 7, 9, 11][e.deg! - 1] + 120) % 12).toBe(0);
        expect(d.switches).toEqual([]);
      }
  });
});

describe('§4 each segment in its scale; never a form or a thinned click; rubato applies', () => {
  it('every note lies in its segment scale; switch kinds are real switches; marks sit on the bar, tell and tell2 notes', () => {
    each((d, it, _v, key) => {
      for (const n of d.notes) {
        const g = segOf(d, n.beat);
        expect(g ? g.pcs : [0, 2, 4, 5, 7, 9, 11].map((x) => (x + key) % 12)).toContain(n.pitch % 12);
      }
      if (it.kind === 'sw-degree') return;
      for (const s of d.switches!) {
        expect(s.kind).toBe('switch');
        expect(s.rule).toBe('next');
        expect(s.from.pcs).not.toEqual(s.to.pcs);
        const at = d.notes.filter((n) => n.sw?.j === s.j);
        const bar = at.find((n) => n.beat === s.beat)!;
        expect(bar.sw!.role).toBe(s.tellBeat === s.beat ? 'tell' : 'bar');
        const t2 = at.find((n) => n.sw!.role === 'tell2');
        if (t2) expect(t2.beat).toBe(s.tellBeat! + 0.5);
      }
    });
  });

  it('no form, no click; hasRubato is true', () => {
    each((d) => {
      expect(d.form).toBeUndefined();
      expect(d.click).toBeUndefined();
      expect(hasRubato(d)).toBe(true);
    });
  });
});

// ───── spelling (§3.6) ─────

const LETTERS = 'CDEFGAB';
describe('§3.6 spelling', () => {
  it('the partner is spelled by letter: G♭ → C♭ (5th down), B → F♯ (5th up); m3 D♭ → E, G♭ → A; tritone D → A♭, E → B♭, A → E♭, B → F', () => {
    const nm = (a: string, k: PartnerKind) => partnerOf(MAJOR_KEY_NAMES.indexOf(a), k).name;
    expect(nm('G♭', 'fifth-down')).toBe('C♭');
    expect(nm('B', 'fifth-up')).toBe('F♯');
    expect(nm('D♭', 'm3')).toBe('E');
    expect(nm('G♭', 'm3')).toBe('A');
    expect(nm('D', 'tritone')).toBe('A♭');
    expect(nm('E', 'tritone')).toBe('B♭');
    expect(nm('A', 'tritone')).toBe('E♭');
    expect(nm('B', 'tritone')).toBe('F');
    // the full tables: the letter offsets, the exceptions (aug 2nd, dim 5th) exactly where the plain letter needs a double
    const letters: Record<PartnerKind, number> = { 'fifth-up': 4, 'fifth-down': 3, step: 1, m3: 2, tritone: 3 };
    const exc: Record<PartnerKind, string[]> = { 'fifth-up': [], 'fifth-down': [], step: [], m3: ['D♭', 'G♭'], tritone: ['D', 'E', 'A', 'B'] };
    for (const k of Object.keys(letters) as PartnerKind[])
      for (const a of MAJOR_KEY_NAMES) {
        const p = nm(a, k);
        const off = (parseName(p).letter - parseName(a).letter + 7) % 7;
        expect(off, `${k} from ${a}`).toBe(exc[k].includes(a) ? (k === 'm3' ? 1 : 4) : letters[k]);
        expect(legalMajor(p)).toBe(true);
        expect(accidentalsOf(p)).toBeLessThanOrEqual(7);
      }
    expect(MAJOR_KEY_NAMES.map((a) => nm(a, 'step'))).toEqual(['D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B', 'C', 'C♯']);
  });

  it('one letter per degree in every segment, ≤ 7 accidentals, no double accidental, in every key and vary', () => {
    each((d, _it, _v, anchor) => {
      const bySeg = new Map<string, Map<number, string>>();
      for (const n of d.notes) {
        expect(n.spell, `${d.itemId} ${n.pitch}`).toBeDefined();
        const name = n.spell!;
        expect(name).not.toMatch(/𝄫|𝄪/);
        expect(name.length).toBeLessThanOrEqual(2);
        expect(parseName(name).pc).toBe(n.pitch % 12);
        const key = segOf(d, n.beat)?.name.en ?? `${keyName(anchor)} major`;
        const m = bySeg.get(key) ?? new Map<number, string>();
        m.set(n.pitch % 12, name);
        bySeg.set(key, m);
      }
      for (const [k, m] of bySeg) {
        const ls = [...m.values()].map((x) => x[0]);
        expect(new Set(ls).size, k).toBe(ls.length);
        const tonic = k.split(' ')[0];
        expect(legalMajor(tonic)).toBe(true);
        expect(accidentalsOf(tonic)).toBeLessThanOrEqual(7);
        expect([...m.values()].every((x) => LETTERS.includes(x[0]))).toBe(true);
      }
    });
    // examples: G♭ with its 5th-down partner writes C♭ and F♭; B with its 5th-up partner writes E♯
    const gb = genSwitch(sp('sw-pair', 6, 0, 1));
    expect(gb.title.en).toMatch(/^G♭ and C♭ major/);
    expect(new Set(gb.notes.map((n) => n.spell))).toContain('C♭');
    expect(new Set(gb.notes.map((n) => n.spell))).toContain('F♭');
    const b = genSwitch(sp('sw-pair', 11, 0, 0));
    expect(b.title.en).toMatch(/^B and F♯ major/);
    expect(new Set(b.notes.map((n) => n.spell))).toContain('E♯');
  });

  it('no pair take has a seam; key signatures: SW0–SW2 the anchor\'s, the SW4 pairs and the cycles none', () => {
    each((d, it, _v, key) => {
      if (it.kind !== 'sw-cycle') expect(d.switches!.some((s) => s.seam)).toBe(false);
      const sig = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'][key];
      const anchorSig = it.kind === 'sw-degree' || it.kind === 'sw-updown' || (it.kind === 'sw-pair' && it.option === 0);
      expect(d.keySig).toBe(anchorSig ? sig : 'C');
    });
  });

  it('cycles: 1 seam per start (G♭ → B by 4ths, B → G♭ by 5ths), except B by 4ths and G♭ by 5ths (0)', () => {
    for (const op of [0, 1, 2, 3])
      for (let key = 0; key < 12; key++) {
        const d = genSwitch(sp('sw-cycle', key, op, 0));
        const seams = d.switches!.filter((s) => s.seam);
        const by4 = op % 2 === 0;
        const none = by4 ? key === 11 : key === 6;
        expect(seams.length, `op ${op} from ${keyName(key)}`).toBe(none ? 0 : 1);
        for (const s of seams) expect(`${s.from.name.en} → ${s.to.name.en}`).toBe(by4 ? 'G♭ major → B major' : 'B major → G♭ major');
        // 12 keys, 11 switches, never back to the start
        const names = [d.switches![0].from.name.en, ...d.switches!.map((s) => s.to.name.en)];
        expect(new Set(names).size).toBe(12);
        expect(names[0]).toBe(`${keyName(key)} major`);
      }
  });
});

describe('§4.4 siblings (sib) and the root-start vary', () => {
  it('stayA, stayB, restart and the root start differ from each other and from the intended line; same item id', () => {
    for (const it of ITEMS.filter((x) => x.kind !== 'sw-degree'))
      for (let key = 0; key < 12; key++)
        for (const v of [2, 5, it.n - 1]) {
          const s = sp(it.kind, key, it.option, v);
          const lines: Record<string, string> = { intended: genSwitch(s).notes.map((n) => n.pitch).join(',') };
          for (const sib of ['stayA', 'stayB', 'restart'] as const) {
            const d = genSwitch({ ...s, sib });
            expect(d.itemId).toBe(itemIdOf(s));
            lines[sib] = d.notes.map((n) => n.pitch).join(',');
          }
          const e = drawTable(s)![v];
          const rs = rootStartVary(s);
          // SW2 starts on degrees 3–6 only: it has no root-start entry
          if (it.kind === 'sw-updown') expect(rs).toBeUndefined();
          else {
            expect(drawTable(s)![rs!]).toEqual({ ...e, deg: 1 });
            if (e.deg !== 1) lines.root = genSwitch({ ...s, vary: rs }).notes.map((n) => n.pitch).join(',');
          }
          const vals = Object.values(lines);
          expect(new Set(vals).size, `${label(it)} key ${key} vary ${v}`).toBe(vals.length);
        }
  });

  it('SW0: the root-start entry has degree 1 and the direction of the take; it differs from the line when the degree is not 1', () => {
    for (let key = 0; key < 12; key++)
      for (let v = 0; v < 14; v++) {
        const s = sp('sw-degree', key, undefined, v);
        const e = drawTable(s)![v];
        const rs = rootStartVary(s)!;
        expect(drawTable(s)![rs]).toEqual({ deg: 1, dir: e.dir });
        const same = genSwitch({ ...s, vary: rs }).notes.map((n) => n.pitch).join(',') === genSwitch(s).notes.map((n) => n.pitch).join(',');
        expect(same).toBe(e.deg === 1);
      }
  });

  it('stayA keeps the anchor scale throughout; stayB the partner\'s scale throughout', () => {
    const a = genSwitch({ ...sp('sw-pair', 0, 0, 0), sib: 'stayA' });
    expect(a.notes.every((n) => [0, 2, 4, 5, 7, 9, 11].includes(n.pitch % 12))).toBe(true);
    const b = genSwitch({ ...sp('sw-pair', 0, 0, 0), sib: 'stayB' });
    expect(b.notes.every((n) => [0, 2, 4, 6, 7, 9, 11].includes(n.pitch % 12))).toBe(true);
    const r = genSwitch({ ...sp('sw-cycle', 0, 0, 4), sib: 'restart' });
    for (const s of genSwitch(sp('sw-cycle', 0, 0, 4)).switches!) expect(r.notes.find((n) => n.beat === s.beat)!.pitch % 12).toBe(s.to.tonic);
  });
});
