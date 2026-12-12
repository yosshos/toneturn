// The piano canon, wave 3 (classical vocabulary in the key session; .claude/docs-src/canon-approval.he.html wave 3, the
// verified sources .claude/docs-src/pedagogy/canon-waves-3-4-sources.md §3): the half cadence, the Phrygian half cadence
// (verified parts only), the inverted V7 to the tonic, the minor perfect cadence, the Neapolitan and the German 6th on
// the major rows (♯2 spelling), the RCM progressions as printed, the rule of the octave (Fenaroli, major). Pitches in C
// and other keys, the doubling rules, all 12 keys, a perfect take clean, the wiring (rows, tiers, edges).

import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families, specDrills } from '../src/engine/drills/plan';
import { generate, type LevelDef } from '../src/engine/drills/generate';
import { analyzeTake, expTimeMs } from '../src/engine/drills/analyze';
import { openKeyRungs, keyLadderPicks, rungIdOf } from '../src/engine/drills/keyIndex';
import { topRungs, openUntil } from '../src/engine/drills/topLadder';
import { edgesInto } from '../src/engine/offer/graph';
import { contentTier } from '../src/engine/contentTier';
import { areaOf } from '../src/engine/drills/ladderAreas';
import type { Drill, DrillSpec, PlayedNote } from '../src/engine/drills/types';
import { expectGateFloor } from './helpers/subGateFloor';

const fams = families('piano');
const cad = fams.find((f) => f.id === 'cadences')!;
const lvl = (id: string) => cad.levels.find((l) => l.id === id)!;
type Row = 'major' | 'minor';
const mod = (n: number) => ((n % 12) + 12) % 12;
const NAME = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
const nm = (p: number) => NAME[mod(p)];
/** [rung id, rows, home tier, open until (undefined = for good)] */
const WIRED: [string, Row[], number, number | undefined][] = [
  ['cadences-11', ['minor'], 0, 3],
  ['cadences-8', ['major', 'minor'], 2, undefined],
  ['cadences-14', ['major', 'minor'], 4, undefined],
  ['cadences-10', ['major', 'minor'], 5, undefined],
  ['cadences-9', ['minor'], 5, undefined],
  ['cadences-15', ['major', 'minor'], 5, undefined],
  ['cadences-12', ['major'], 6, undefined],
  ['cadences-16', ['major'], 6, undefined],
  ['cadences-13', ['major'], 7, undefined],
];
const NEW = Array.from({ length: 9 }, (_, i) => `cadences-${8 + i}`);
const at = (root: number, g: Row, t: number, rid: string) => openKeyRungs(fams, root, g, t).built.filter((b) => rungIdOf(b.rung) === rid);
const gen = (kind: string, key: number, minor = false, option = 0): Drill => generate({ family: 'cadences', kind, hands: 'RL', key, minor, option } as DrillSpec);
/** Per chord (onset): the bass and the right hand, low → high. */
const chords = (d: Drill) => {
  const by = new Map<number, { L: number[]; R: number[] }>();
  for (const n of d.notes) {
    const e = by.get(n.beat) ?? { L: [], R: [] };
    (n.hand === 'L' ? e.L : e.R).push(n.pitch);
    by.set(n.beat, e);
  }
  return [...by.entries()].sort((a, b) => a[0] - b[0]).map(([beat, e]) => ({ beat, bass: e.L[0], rh: e.R.sort((a, b) => a - b) }));
};
const pcs = (ps: number[]) => [...new Set(ps.map(mod))].sort((a, b) => a - b);
export function perfectTake(d: Drill, bpm = d.startBpm): PlayedNote[] {
  return d.notes.map((n) => ({ pitch: n.pitch, on: expTimeMs(d, n.beat, bpm), off: expTimeMs(d, n.beat + n.dur, bpm) - 20, vel: 80 }));
}

describe('the half cadence (§3.1): I–V, I–IV–V, I–ii6–V, the V a root-position triad', () => {
  it('C major: the bass 1-5 | 1-4-5 | 1-4-5, each phrase ends on G–B–D over G (no F), the V doubles its bass', () => {
    const c = chords(gen('cadence-half', 0));
    expect(c.map((x) => nm(x.bass)).join(' ')).toBe('C G C F G C F G');
    for (const i of [1, 4, 7]) {
      expect(pcs([c[i].bass, ...c[i].rh]), `${i}`).toEqual([2, 7, 11]);
      expect(c[i].rh.filter((p) => mod(p) === 7).length, `${i} doubles G`).toBe(1);
    }
    // ii6: D F A over F
    expect(pcs([c[6].bass, ...c[6].rh])).toEqual([2, 5, 9]);
    // the last V is held (phrase end)
    const d = gen('cadence-half', 0);
    expect(Math.max(...d.notes.map((n) => n.beat + n.dur)) - c[7].beat).toBe(4);
  });
  it('C minor: i–V, i–iv–V, i–ii°6–V with the raised 7th', () => {
    const c = chords(gen('cadence-half', 0, true));
    expect(pcs([c[1].bass, ...c[1].rh])).toEqual([2, 7, 11]);
    expect(pcs([c[6].bass, ...c[6].rh])).toEqual([2, 5, 8]);
    expect(nm(c[6].bass)).toBe('F');
  });
});

describe('the Phrygian half cadence (§3.2, verified parts only)', () => {
  it('minor: iv6–V, the bass ♭6 → 5 by a half step; iv6 doubles its root or its 3rd only; V a triad; the phrase stops on V', () => {
    for (let k = 0; k < 12; k++) {
      const c = chords(generate({ ...lvl('cadences-9').specs[0], key: k } as DrillSpec));
      expect(c.length).toBe(3);
      expect(mod(c[1].bass - k)).toBe(8);
      expect(c[1].bass - c[2].bass).toBe(1);
      const iv6 = [c[1].bass, ...c[1].rh].map((p) => mod(p - k));
      const dbl = iv6.filter((p, i) => iv6.indexOf(p) !== i);
      expect(dbl.every((p) => p === 5 || p === 8), `key ${k} doubles ${dbl}`).toBe(true);
      expect(pcs([c[2].bass, ...c[2].rh].map((p) => p - k))).toEqual([2, 7, 11]);
    }
    expect(lvl('cadences-9').specs.every((s) => (s as { minor?: boolean }).minor)).toBe(true);
  });
});

describe('the inverted V7 to the tonic (§3.3–3.4): V4/3–I6, V4/2–I6, V6/5–I', () => {
  it('C major: the bass C D E F E B C, each V7 inversion with all four tones, the 7th (F) resolving down where the bass does not take it', () => {
    const c = chords(gen('cadence-inv', 0));
    expect(c.map((x) => nm(x.bass)).join(' ')).toBe('C D E F E B C');
    for (const i of [1, 3, 5]) expect(pcs([c[i].bass, ...c[i].rh]), `${i}`).toEqual([2, 5, 7, 11]);
    // V6/5 → I: the leading tone in the bass rises, the RH F falls to E
    expect(c[5].rh.some((p) => mod(p) === 5) && c[6].rh.some((p) => mod(p) === 4)).toBe(true);
  });
  it('named after the chords, not "evaded" / "IAC" (disputed terms)', () => {
    for (const minor of [false, true]) {
      const t = gen('cadence-inv', 0, minor).title.en;
      expect(t).toMatch(/V4\/3/);
      expect(t).not.toMatch(/evaded|IAC|imperfect/i);
    }
  });
});

describe('the RCM progressions as printed (§3.6) and the minor perfect cadence', () => {
  it('Level 8: I–IV–V6/4–5/3–I — the 6/4 is C–E–G over G, then G–B–D over G', () => {
    const c = chords(gen('cadence-rcm8', 0));
    expect(c.map((x) => nm(x.bass)).join(' ')).toBe('C F G G C');
    expect(pcs(c[2].rh)).toEqual([0, 4, 7]);
    expect(pcs([c[3].bass, ...c[3].rh])).toEqual([2, 7, 11]);
  });
  it('Levels 9–10: I–vi–IV–V6/4–V7–I — the octave above the bass falls to the 7th (8–7)', () => {
    for (const minor of [false, true]) {
      const c = chords(gen('cadence-rcm9', 0, minor));
      expect(c.map((x) => nm(x.bass)).join(' ')).toBe(minor ? 'C A♭ F G G C' : 'C A F G G C');
      const g = c[3].rh.findIndex((p) => mod(p) === 7);
      expect(g, `${minor}`).toBeGreaterThanOrEqual(0);
      expect(c[3].rh[g] - c[4].rh[g]).toBe(2);
      expect(mod(c[4].rh[g])).toBe(5);
    }
  });
  it('the minor perfect cadence i–iv–V–i in three top positions', () => {
    const l = lvl('cadences-11');
    expect(l.specs.map((s) => (s as { option?: number }).option)).toEqual([0, 1, 2]);
    const c = chords(generate({ ...l.specs[0], key: 0 } as DrillSpec));
    expect(c.map((x) => pcs([x.bass, ...x.rh]))).toEqual([[0, 3, 7], [0, 5, 8], [2, 7, 11], [0, 3, 7]]);
  });
});

describe('the Neapolitan and the German 6th on the major rows', () => {
  it('I–N6–V7–I in C: D♭ F A♭ over F', () => {
    const c = chords(generate({ ...lvl('cadences-12').specs[0], key: 0 } as DrillSpec));
    expect(pcs([c[1].bass, ...c[1].rh])).toEqual([1, 5, 8]);
    expect(nm(c[1].bass)).toBe('F');
  });
  it('the German 6th in major spells its ♭3 as ♯2 (D♯ in C, F♯ in E♭) and resolves up to the 3rd of I6/4; minor keeps E♭', () => {
    for (const [k, sharp2] of [[0, 'D♯'], [3, 'F♯'], [7, 'A♯'], [5, 'G♯']] as const) {
      const d = generate({ ...lvl('cadences-13').specs[0], key: k } as DrillSpec);
      const ger = d.notes.filter((n) => n.beat === 2);
      const n = ger.find((x) => mod(x.pitch - k) === 3)!;
      expect(n.spell, `key ${k}`).toBe(sharp2);
      // the D♯ rises a half step to E
      expect(d.notes.some((x) => x.beat === 4 && x.pitch === n.pitch + 1)).toBe(true);
    }
    const m = generate({ family: 'cadences', kind: 'cadence-aug6', hands: 'RL', key: 0, minor: true } as DrillSpec);
    expect(m.notes.some((x) => x.spell)).toBe(false);
  });
});

describe('the rule of the octave (§3.7, Fenaroli 1775, major)', () => {
  it('a chord on each bass degree, up and down: I V4/3 I6 ii6/5 V IV6 V6/5 I | V6 V4/3/V V V4/2 I6 V4/3 I', () => {
    const c = chords(gen('cadence-octave', 0, false, 2));
    expect(c.map((x) => nm(x.bass)).join(' ')).toBe('C D E F G A B C B A G F E D C');
    const want = [[0, 4, 7], [2, 5, 7, 11], [0, 4, 7], [0, 2, 5, 9], [2, 7, 11], [0, 5, 9], [2, 5, 7, 11], [0, 4, 7], [2, 7, 11], [0, 2, 6, 9], [2, 7, 11], [2, 5, 7, 11], [0, 4, 7], [2, 5, 7, 11], [0, 4, 7]];
    expect(c.map((x) => pcs([x.bass, ...x.rh]))).toEqual(want);
  });
  it('the 5th on top (the root / 3rd-on-top starts are left out: no leap-free strict four-voice path)', () => {
    expect(lvl('cadences-16').specs.map((s) => (s as { option?: number }).option)).toEqual([2]);
    expect(mod(chords(gen('cadence-octave', 0, false, 2))[0].rh[2])).toBe(7);
  });
});

describe('every new level: 12 keys, playable, voice-led, the leading tone never doubled, a perfect take clean', () => {
  it('notes in range, one hand within an octave, chord sets graded, bilingual titles', () => {
    for (const id of NEW) {
      const l = lvl(id);
      expect(/[֐-׿]/.test(l.title.he) && l.title.en.length > 0, id).toBe(true);
      l.specs.forEach((sp, k) => {
        for (const d of specDrills(l, k, 'fifths-up')) {
          const tonic = d.tonic?.key ?? d.spec.key;
          for (const n of d.notes) expect(n.pitch >= 28 && n.pitch <= 90, `${d.itemId} ${n.pitch}`).toBe(true);
          for (const x of chords(d)) {
            expect(x.rh[x.rh.length - 1] - x.rh[0], `${d.itemId}`).toBeLessThanOrEqual(12);
            expect([x.bass, ...x.rh].filter((p) => mod(p - d.spec.key) === 11).length, `${d.itemId} LT`).toBeLessThanOrEqual(1);
            expect(x.rh[0], `${d.itemId} RH above the bass`).toBeGreaterThan(x.bass);
          }
          expect(d.goal.chordSets!.length).toBeGreaterThan(2);
          expect(tonic).toBeDefined();
          expect(/[֐-׿]/.test(d.title.he), d.itemId).toBe(true);
          void sp;
        }
      });
    }
  });
  it('in all 12 keys, a clean take of the written notes is clean', () => {
    for (const id of NEW)
      for (const sp of lvl(id).specs)
        for (let k = 0; k < 12; k++) {
          const d = generate({ ...sp, key: k } as DrillSpec);
          const m = analyzeTake(d, d.startBpm, perfectTake(d));
          expect(m.verdict, `${id} ${(sp as { kind: string }).kind} key ${k}: ${m.why.en}`).toBe('clean');
        }
  });
  it('every voice moves by step or a 3rd between chords, all 12 keys (the rule of the octave: at most an inner 4th at the top, V6–V4/3 of V)', () => {
    for (const id of NEW)
      for (const sp of lvl(id).specs) {
        const kind = (sp as { kind: string }).kind;
        if (kind === 'cadence-n6' || kind === 'cadence-aug6' || kind === 'cadence-1') continue; // the wave-1 generators
        for (let k = 0; k < 12; k++) {
          const c = chords(generate({ ...sp, key: k } as DrillSpec));
          for (let i = 1; i < c.length; i++) for (let v = 0; v < 3; v++) expect(Math.abs(c[i].rh[v] - c[i - 1].rh[v]), `${id} key ${k} #${i}`).toBeLessThanOrEqual(kind === 'cadence-octave' && v < 2 ? 5 : 4);
        }
      }
  });
  it('the existing ids are unchanged: cadences-1 … 7 keep their specs; the new kinds are harmony', () => {
    expect(cad.levels.slice(0, 7).map((l) => l.id)).toEqual(Array.from({ length: 7 }, (_, i) => `cadences-${i + 1}`));
    expect(lvl('cadences-5').specs.map((s) => (s as { kind: string }).kind)).toEqual(['cadence-n6', 'cadence-aug6']);
    for (const k of ['cadence-half', 'cadence-phc', 'cadence-inv', 'cadence-rcm8', 'cadence-rcm9', 'cadence-octave']) expect(areaOf('cadences', k), k).toBe('harmony');
  });
});

describe('the wiring: rows, tiers, edges', () => {
  it('each rung at its home tier on its rows, absent below, open as declared', () => {
    for (const [rid, rows, min, until] of WIRED)
      for (const g of rows) {
        // B3 (SPEC-PRACTICE-BY-SUBAREA §3.3): present from the sub-area gate's reach (home − 1, the stretch), absent below
        expectGateFloor(at, g, min, rid);
        expect(at(0, g, 8, rid).length, `${rid} ${g} T8`).toBe(until === undefined ? 1 : 0);
      }
    for (const [rid, rows, min] of WIRED) for (const g of (['major', 'minor'] as Row[]).filter((x) => !rows.includes(x))) expect(at(0, g, min, rid).length, `${rid} ${g}`).toBe(0);
  });
  it('each row keeps its own spec (major rows the major form, minor rows the minor form), in all 12 keys', () => {
    for (const [rid, rows, min] of WIRED)
      for (const g of rows)
        for (let root = 0; root < 12; root++) {
          const b = at(root, g, min, rid)[0];
          expect(b, `${rid} ${g} ${root}`).toBeTruthy();
          expect(b.lvl.specs.every((s) => !!(s as { minor?: boolean }).minor === (g === 'minor')), `${rid} ${g}`).toBe(true);
        }
  });
  it('the content tier is the rung home tier', () => {
    for (const [rid, , min] of WIRED) expect(contentTier(rid), rid).toBe(min);
  });
  it('the edges: each step after the one the audit names, on its row', () => {
    const src = (id: string, g?: Row) => edgesInto(`tech:${id}`, g ? { group: g } : {}).filter((e) => e.source === 'canon').map((e) => e.from.map((f) => `${f.node.replace('tech:', '')}${f.pick ? '~' + f.pick : ''}`).join(' | '));
    expect(src('cadences-8', 'major')).toEqual(['cadences-1 | k-cadlib-27~set:iivi-triads~']);
    expect(src('cadences-8', 'minor')).toEqual(['cadences-3~^cadence-64#m$ | k-cadlib-27~set:iivi-m-triads~']);
    expect(src('cadences-9', 'minor')).toEqual(['cadences-8~^cadence-half#m$']);
    expect(src('cadences-10', 'major')).toEqual(['k-sharm-49~^hl-7i#o0$']);
    expect(src('cadences-10', 'minor')).toEqual(['k-sharm-50~^hl-7i#o7$']);
    expect(src('cadences-15', 'minor')).toEqual(['cadences-14~^cadence-rcm8#m$']);
    expect(src('cadences-13')).toEqual(['cadences-12']);
    expect(src('cadences-16')).toEqual(['cadences-10~^cadence-inv#M$', 'cadences-14~^cadence-rcm8#M$']);
  });
  it('every edge has a source open on the target’s row at every tier the target is open (no wait on a closed rung)', () => {
    const rungs = topRungs('piano');
    for (const [rid, rows, min, until] of WIRED)
      for (const g of rows)
        for (const e of edgesInto(`tech:${rid}`, { group: g }).filter((x) => x.source === 'canon'))
          for (let t = min; t <= (until ?? 8); t++) {
            const ok = e.from.some((f) => {
              const sid = f.node.replace('tech:', '');
              return rungs.some((r) => r.id === sid && r.min <= t && (openUntil(r) ?? 99) >= t && (r.rows === 'b' || r.rows === (g === 'major' ? 'M' : 'm')));
            });
            expect(ok, `${rid} ${g} T${t}`).toBe(true);
          }
  });
  it('a new learner is offered none of the gated wave-3 rungs; the session still builds', () => {
    for (const g of ['major', 'minor'] as Row[]) {
      const p = keyLadderPicks(fams, 0, g, 8, {}, { now: '2026-12-07T10:00:00Z' })!;
      const ids = p.all.map((x) => rungIdOf(x.rung));
      for (const [rid] of WIRED.filter(([r]) => r !== 'cadences-11')) expect(ids, `${g} ${rid}`).not.toContain(rid);
      expect(p.chosenR.length).toBeGreaterThan(3);
    }
  });
});

void ({} as LevelDef);
