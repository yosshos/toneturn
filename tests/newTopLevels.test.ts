// RESEARCH-TOP-TIERS v13 §4: the new rule-generated levels (k-hlfast, b-hlfast, N3, N15, polyrhythm with figures, the RH
// line over a walking bass, comping while soloing, the bass duo lines, the guitar sequence levels) and their wiring.
import { describe, expect, it } from 'vitest';
import { catalog, generate } from '../src/engine/drills/generate';
import { guitarCatalog } from '../src/engine/drills/guitar';
import { DUO_FORMS, duoGuides } from '../src/engine/drills/bass';
import { itemVerified } from '../src/engine/verifiedContent';
import { FAMILY_GLYPH } from '../src/ui/stepGlyphs';
import { FAMILY_NAME, familyLevelCount } from '../src/engine/badges';
import { ladderStepById } from '../src/engine/path';
import { JAZZ_FAMILIES } from '../src/engine/courses';
import { UNIT_LESSON } from '../src/content/units';

const mod = (n: number, m: number) => ((n % m) + m) % m;
const all = () => [...catalog(), ...guitarCatalog()];
const level = (id: string) => all().flatMap((f) => f.levels).find((l) => l.id === id);
const NEW = ['k-hlfast-1', 'k-hlfast-2', 'k-hlfast-3', 'k-hlfast-4', 'b-hlfast-1', 'b-hlfast-2', 'b-hlfast-3', 'arpeggios-17', 'advanced-10', 'advanced-11', 'k-indep-13', 'k-bebop-11', 'b-walk-22', 'b-walk-23', 'g-picking-11', 'g-picking-12', 'g-picking-13', 'g-legato-9', 'g-legato-10'];

describe('the new top-tier levels', () => {
  it('exist, generate in all 12 keys with distinct item ids, and start in the key asked', () => {
    for (const id of NEW) {
      const l = level(id);
      expect(l, id).toBeDefined();
      const ids = new Set<string>();
      for (const sp of l!.specs)
        for (let k = 0; k < 12; k++) {
          const d = generate({ ...sp, key: k } as Parameters<typeof generate>[0]);
          expect(d.notes.length, `${id} ${sp.kind} ${k}`).toBeGreaterThan(4);
          ids.add(d.itemId);
        }
      expect(ids.size, id).toBe(l!.specs.length * 12);
    }
  });

  it('k-hlfast / b-hlfast: the §1.5 row-5 kinds only, shown items only, their own family and item ids', () => {
    const ok = ['hl-3b9', 'hl-chrom', 'hl-outline', 'hl-rules', 'hl-sevendown', 'hl-triplet'];
    for (const [fam, src] of [['k-hlfast', 'k-harrisline'], ['b-hlfast', 'b-harrisline']] as const) {
      const f = all().find((x) => x.id === fam)!;
      expect(f.levels.length).toBe(fam === 'k-hlfast' ? 4 : 3);
      for (const l of f.levels)
        for (const sp of l.specs) {
          const [s, k] = sp.kind.split('>');
          expect(s).toBe(src);
          expect(ok).toContain(k);
          expect(itemVerified(sp.kind, sp.option)).toBe(true);
          const d = generate({ ...sp, key: 5 } as Parameters<typeof generate>[0]);
          expect(d.spec.family).toBe(fam);
          expect(d.itemId.startsWith(`${fam}:`)).toBe(true);
        }
    }
    // the blues outline stays hidden (verifiedContent), so it is never an item of these levels
    expect(level('k-hlfast-1')!.specs.some((s) => s.kind.endsWith('hl-outline') && s.option === 0)).toBe(false);
  });

  it('the duo line: every chord sounds its quality notes (a bar: root, 3rd, 7th; two beats: root + a guide, the other guide next time)', () => {
    for (const op of [0, 1, 2, 3, 4, 5]) {
      const f = DUO_FORMS[op];
      for (let key = 0; key < 12; key++) {
        const d = generate({ family: 'b-walk', kind: 'duo', hands: 'R', instrument: 'bass', option: op, perBeat: 1, key, ...(f.minor ? { minor: true } : {}) } as Parameters<typeof generate>[0]);
        const notes = d.notes.map((n) => ({ beat: n.beat, pc: mod(n.pitch, 12) }));
        const seen = new Map<string, Set<number>>();
        f.bars.forEach((bar, bi) =>
          bar.forEach(([deg, q], ci) => {
            const beats = 4 / bar.length;
            const b0 = bi * 4 + ci * beats;
            const pcs = new Set(notes.filter((n) => n.beat >= b0 - 1e-6 && n.beat < b0 + beats - 1e-6).map((n) => n.pc));
            const root = mod(key + deg, 12);
            const [g3, g7] = duoGuides(q).map((x) => mod(root + x, 12));
            expect(pcs.has(root), `op ${op} key ${key} bar ${bi} root`).toBe(true);
            if (beats >= 4) {
              expect(pcs.has(g3) && pcs.has(g7), `op ${op} key ${key} bar ${bi} 3rd + 7th`).toBe(true);
            } else {
              expect(pcs.has(g3) || pcs.has(g7), `op ${op} key ${key} bar ${bi} a guide tone`).toBe(true);
              const id = `${deg}${q}`;
              const s = seen.get(id) ?? new Set<number>();
              for (const p of [g3, g7]) if (pcs.has(p)) s.add(p);
              seen.set(id, s);
            }
          }),
        );
        // a two-beat chord that comes back has sounded both guide tones across its appearances
        for (const [id, s] of seen) {
          const times = f.bars.filter((b) => b.length === 2).flat().filter(([d, q]) => `${d}${q}` === id).length;
          if (times >= 2) expect(s.size, `op ${op} key ${key} ${id}`).toBe(2);
        }
        // no comping: one note at a time
        expect(new Set(d.notes.map((n) => n.beat)).size).toBe(d.notes.length);
      }
    }
  });

  it('are wired: glyphs, badges, jazz list, lessons, path ratings at their plan tier', () => {
    for (const f of ['k-hlfast', 'b-hlfast']) expect(FAMILY_GLYPH[f], f).toBeDefined();
    expect(FAMILY_GLYPH['k-hlfast']).not.toBe(FAMILY_GLYPH['g-hlfast']);
    expect(FAMILY_NAME['k-hlfast'].he).toMatch(/[֐-׿]/);
    expect(familyLevelCount('k-hlfast')).toBe(4);
    for (const f of ['k-hlfast', 'b-hlfast']) expect(JAZZ_FAMILIES).toContain(f);
    expect(UNIT_LESSON['tech:k-hlfast']).toBeDefined();
    expect(UNIT_LESSON['tech:b-hlfast']).toBeDefined();
    const diff = (id: string) => ladderStepById(`tech:${id}`)?.difficulty ?? -1;
    // rating grade ⌊(r − 700) / 90⌋: 7 → T6, 8 → T7, ≥ 9 → T8
    const tierOf = (r: number) => Math.min(8, Math.max(0, Math.floor((r - 700) / 90) - 1));
    for (const id of ['k-hlfast-1', 'k-hlfast-4', 'advanced-11', 'k-indep-13', 'k-bebop-11']) expect(tierOf(diff(id)), id).toBe(8);
    expect(tierOf(diff('advanced-10'))).toBe(7);
    expect(tierOf(diff('arpeggios-17'))).toBe(6);
    for (const [id, g] of [['g-picking-11', 4], ['g-legato-9', 6], ['g-picking-12', 7], ['g-legato-10', 8], ['g-picking-13', 8]] as const) expect((level(id) as { grade?: number }).grade, id).toBe(g);
  });
});
