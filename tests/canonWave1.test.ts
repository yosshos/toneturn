// The piano canon, wave 1 (.claude/docs-src/canon-gap.md, owner-approved plan 2026-12-07): existing levels wired into the
// key session — the classical cadences, the minor voicing rows, the walking LH / drop 2 / drop 3 on the ii–V family,
// quartal up the dorian, the diatonic cycle, the key change through the diminished (block K), the Harris 3rds and triads
// (owner's definition 2026-12-07), chromatic / formula / pentatonic / blues scales, the dedicated turnaround rungs. Each
// rung at its tier on its rows, in all 12 keys; the edges; the session stays the same size.

import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families, itemTargetBpm, specDrills } from '../src/engine/drills/plan';
import { newItem } from '../src/engine/drills/ladder';
import { keyMatrix } from '../src/engine/drills/keyMatrix';
import type { ItemState } from '../src/engine/drills/types';
import { H_SCALES, ladderEvents } from '../src/engine/drills/harmLadder';
import { keyLadderPicks, openKeyRungs, rungIdOf } from '../src/engine/drills/keyIndex';
import { topRungs, openUntil } from '../src/engine/drills/topLadder';
import { edgesInto, pickMatches } from '../src/engine/offer/graph';
import { contentTier } from '../src/engine/contentTier';
import { HARMONY_ORDER_TIER } from '../src/engine/harmonyOrder';
import type { LevelDef } from '../src/engine/drills/generate';
import { expectGateFloor } from './helpers/subGateFloor';

const fams = families('piano');
type Row = 'major' | 'minor';
/** [rung id in the row (tag:id), rows, home tier, open until (undefined = for good)] */
const WIRED: [string, Row[], number, number | undefined][] = [
  ['cadences-1', ['major'], 0, 3],
  // CALIBRATION-PIANO-GRADES §5.2 (2026-12-12): cadences-2 / -6 / -7 at Level 4 (ABRSM G4), cadences-3 at Level 2
  ['cadences-2', ['major'], 4, 4],
  ['cadences-6', ['major'], 4, 4],
  ['cadences-3', ['minor'], 2, 4],
  ['cadences-7', ['minor'], 4, 4],
  ['cadences-4', ['major'], 4, undefined],
  ['cadences-5', ['minor'], 6, undefined],
  ['aug6:cadences-5', ['minor'], 7, undefined],
  ['k-cadlib-1', ['major', 'minor'], 3, undefined],
  ['k-cadlib-2', ['major', 'minor'], 3, undefined],
  ['k-cadlib-17', ['major', 'minor'], 7, undefined],
  ['k-cadlib-20', ['major', 'minor'], 7, undefined],
  ['k-cadlib-7', ['major', 'minor'], 5, undefined],
  ['k-cadlib-10', ['major', 'minor'], 5, undefined],
  ['k-cadlib-14', ['major', 'minor'], 6, undefined],
  ['voicings-8', ['major'], 6, undefined],
  ['k-vl-5', ['major'], 4, undefined],
  ['k-keys-7', ['major'], 6, undefined],
  ['k-keys-8', ['major'], 7, undefined],
  ['harris:k-sharm-4', ['major', 'minor'], 6, undefined],
  ['harris:k-sharm-6', ['major', 'minor'], 6, undefined],
  ['harris:k-sharm-8', ['major', 'minor'], 6, undefined],
  ['harris:k-sharm-10', ['major', 'minor'], 6, undefined],
  ['scales-7', ['major'], 2, undefined],
  ['scales-28', ['major'], 2, undefined],
  ['scales-29', ['major'], 3, undefined],
  ['scales-9', ['major'], 5, undefined],
  ['turn:k-cadlib-6', ['major', 'minor'], 4, undefined],
  ['turn-iii:k-cadlib-6', ['major'], 4, undefined],
];
const at = (root: number, g: Row, t: number, rid: string) => openKeyRungs(fams, root, g, t).built.filter((b) => rungIdOf(b.rung) === rid);
const kinds = (l: LevelDef) => l.specs.map((s) => String((s as { kind: string }).kind));

describe('Harris 3rds and triads (owner 2026-12-07): skip one step of the 8-note scale; play-skip-play-skip-play', () => {
  const C6 = H_SCALES[9];
  const name = (p: number) => ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'][((p % 12) + 12) % 12];
  it('C6dim is C D E F G G♯ A B', () => {
    expect(C6.ints.map((i) => name(i))).toEqual(['C', 'D', 'E', 'F', 'G', 'G♯', 'A', 'B']);
  });
  it('the 3rds (together and broken): C–E, D–F, E–G, F–G♯, G–A, G♯–B, A–C', () => {
    const up = ladderEvents(0, C6, '3t', 60, 1).slice(0, 8).map((e) => e.ps.map(name).join('–'));
    expect(up.slice(0, 7)).toEqual(['C–E', 'D–F', 'E–G', 'F–G♯', 'G–A', 'G♯–B', 'A–C']);
    const broken = ladderEvents(0, C6, '3b', 60, 1).slice(0, 14).map((e) => name(e.ps[0]));
    expect(broken).toEqual(['C', 'E', 'D', 'F', 'E', 'G', 'F', 'G♯', 'G', 'A', 'G♯', 'B', 'A', 'C']);
  });
  it('every 3rd is two scale steps apart (one step skipped), whatever the interval', () => {
    const evs = ladderEvents(0, C6, '3t', 60, 2);
    const idx = (p: number) => Math.floor((p - 60) / 12) * 8 + C6.ints.indexOf(((p - 60) % 12 + 12) % 12);
    for (const e of evs) expect(idx(e.ps[1]) - idx(e.ps[0])).toBe(2);
  });
  it('the triads (arpeggiated and block) are play-skip-play-skip-play: G–A–C among them', () => {
    const arp = ladderEvents(0, C6, 'ta', 60, 1).map((e) => name(e.ps[0]));
    const triads = Array.from({ length: arp.length / 3 }, (_, i) => arp.slice(3 * i, 3 * i + 3).join('–'));
    expect(triads.slice(0, 8)).toEqual(['C–E–G', 'D–F–G♯', 'E–G–A', 'F–G♯–B', 'G–A–C', 'G♯–B–D', 'A–C–E', 'B–D–F']);
    const block = ladderEvents(0, C6, 'tb', 48, 2).map((e) => e.ps.map(name).join('–'));
    expect(block).toContain('G–A–C');
  });
});

describe('every wired rung: at its tier, on its rows, closed where it ends', () => {
  it('present from its home tier (and the gate stretch below it), absent below that, gone past its end', () => {
    for (const [rid, rows, min, until] of WIRED)
      for (const g of rows) {
        // B3 (SPEC-PRACTICE-BY-SUBAREA §3.3): present from the sub-area gate's reach (home − 1, the stretch), absent below
        expectGateFloor(at, g, min, rid);
        if (until !== undefined && until < 8) expect(at(0, g, until + 1, rid).length, `${rid} ${g} past T${until}`).toBe(0);
        else expect(at(0, g, 8, rid).length, `${rid} ${g} T8`).toBe(1);
      }
  });
  it('the rows a rung is not on never carry it', () => {
    for (const [rid, rows] of WIRED) for (const g of (['major', 'minor'] as Row[]).filter((x) => !rows.includes(x))) expect(at(0, g, 8, rid).length, `${rid} ${g}`).toBe(0);
  });
  it('the minor rows carry only minor charts; the major rows only major ones', () => {
    for (const id of ['k-cadlib-1', 'k-cadlib-2', 'k-cadlib-17', 'k-cadlib-20', 'k-cadlib-7', 'k-cadlib-10', 'k-cadlib-14']) {
      const mi = at(0, 'minor', 8, id)[0].lvl;
      expect(kinds(mi).every((k) => /cad:m-/.test(k)), id).toBe(true);
      expect(kinds(mi).some((k) => /cad:m-ii-v-i~/.test(k)), id).toBe(true);
      const ma = at(0, 'major', 8, id)[0].lvl;
      expect(kinds(ma).some((k) => /cad:m-/.test(k)), id).toBe(false);
    }
  });
  it('each turnaround rung holds its one chart; the cadence picks are the right ones', () => {
    expect(kinds(at(0, 'major', 4, 'turn:k-cadlib-6')[0].lvl)).toEqual([expect.stringMatching(/^chart~cad:turnaround~rootless~/)]);
    expect(kinds(at(0, 'major', 4, 'turn-iii:k-cadlib-6')[0].lvl)).toEqual([expect.stringMatching(/^chart~cad:long-turnaround~rootless~/)]);
    expect(kinds(at(0, 'minor', 4, 'turn:k-cadlib-6')[0].lvl)).toEqual([expect.stringMatching(/^chart~cad:m-turnaround~rootless~/)]);
    expect(kinds(at(0, 'minor', 6, 'cadences-5')[0].lvl)).toEqual(['cadence-n6']);
    expect(kinds(at(0, 'minor', 7, 'aug6:cadences-5')[0].lvl)).toEqual(['cadence-aug6']);
    expect(at(0, 'major', 4, 'k-vl-5')[0].lvl.specs.map((s) => (s as { option?: number }).option)).toEqual([0, 1]);
  });
  it('the Harris 3rds / triads rungs pick only the Harris options (9–12)', () => {
    for (const n of [4, 6, 8, 10])
      for (const g of ['major', 'minor'] as Row[]) {
        const l = at(0, g, 6, `harris:k-sharm-${n}`)[0].lvl;
        expect(l.specs.every((s) => [9, 10, 11, 12].includes((s as { option?: number }).option ?? 0)), `${n} ${g}`).toBe(true);
      }
  });
  it('quartal voicings run up the key’s own dorian (from its 2nd degree)', () => {
    for (let r = 0; r < 12; r++) expect(at(r, 'major', 6, 'voicings-8')[0].lvl.keys).toEqual([(r + 2) % 12]);
  });
  it('the key change through the diminished sits in the harmony block (E), reaches the key matrix, and names no Harris', () => {
    const cells = keyMatrix(fams, 8, {}, { jazz: true, day: '2026-12-07' });
    for (const id of ['k-keys-7', 'k-keys-8']) {
      const b = at(0, 'major', 8, id)[0];
      expect(b.rung.block).toBe('E');
      expect(`${b.lvl.title.en} ${b.lvl.title.he}`).not.toMatch(/Harris|האריס/);
      expect(cells.some((c) => c.rung === id && c.group === 'major'), id).toBe(true);
    }
  });
  it('every content tier agrees with the rung (contentTier: the rung home tier or a justified override)', () => {
    for (const [rid, , min] of WIRED) {
      const id = rid.replace(/^[^:]+:/, '');
      if (rid.includes(':')) continue; // tagged rungs of a level placed lower
      // SPEC-HARMONY-ORDER §3 (owner 2026-12-18): the Harmony order sets the level of the steps it moves (k-cadlib-17 L7 → L4); the rung home
      // stays where the key ladder opens it, and never before the step's own level
      const ordered = HARMONY_ORDER_TIER.find(([x]) => x === id)?.[1];
      expect(contentTier(id), id).toBe(ordered ?? min);
      if (ordered !== undefined) expect(min, id).toBeGreaterThanOrEqual(ordered);
    }
  });
  it('every topLadder rung with an end tier ends at or after its home tier', () => {
    for (const r of topRungs('piano')) {
      const u = openUntil(r);
      if (u !== undefined) expect(u, r.id).toBeGreaterThanOrEqual(r.min);
    }
  });
});

describe('all 12 keys generate valid content', () => {
  it('every wired rung, every row, every key: notes in range, titles in both languages', () => {
    for (const [rid, rows, min] of WIRED)
      for (const g of rows)
        for (let root = 0; root < 12; root++) {
          const t = Math.min(8, Math.max(min, 0));
          const b = at(root, g, t, rid)[0];
          expect(b, `${rid} ${g} ${root}`).toBeTruthy();
          for (let k = 0; k < b.lvl.specs.length; k++)
            for (const d of specDrills(b.lvl, k, 'fifths-up')) {
              expect(d.notes.length, `${rid} ${g} ${root} ${d.itemId}`).toBeGreaterThan(0);
              for (const n of d.notes) expect(Number.isFinite(n.pitch) && n.pitch >= 21 && n.pitch <= 108, `${d.itemId} ${n.pitch}`).toBe(true);
              expect(d.title.en.length > 0 && d.title.he.length > 0).toBe(true);
            }
          expect(b.lvl.title.en.length > 0 && b.lvl.title.he.length > 0).toBe(true);
        }
  });
});

describe('the edges (canonEdges.ts) and the option pick', () => {
  it('a pick `^<kind>#o<option>$` names one option', () => {
    const l15 = fams.find((f) => f.id === 'k-sharm')!.levels.find((l) => l.id === 'k-sharm-15')!;
    expect(l15.specs.filter((s) => pickMatches('^hl-d2#o0$', s as never)).map((s) => (s as { option?: number }).option)).toEqual([0]);
    // a kind-only pick still matches by kind
    expect(pickMatches('set:iivi-triads~', { kind: 'chart~set:iivi-triads~root~whole~comp' })).toBe(true);
  });
  it('each wired rung that the audit gives a prerequisite has it, per row', () => {
    const src = (n: string, g?: Row) => edgesInto(`tech:${n}`, g ? { group: g } : {}).filter((e) => e.source === 'canon').flatMap((e) => e.from.map((f) => `${f.node.replace('tech:', '')}${f.pick ? `~${f.pick}` : ''}`));
    expect(src('cadences-4')).toEqual(['cadences-2', 'k-cadlib-29~set:iivi-(triads|sevenths)~']);
    expect(src('cadences-6')).toEqual(['cadences-1', 'k-cadlib-27~set:iivi-triads~']);
    expect(src('cadences-5')).toEqual(['cadences-7', 'k-cadlib-29~set:iivi-m-']);
    expect(src('k-cadlib-7', 'major')).toEqual(['k-cadlib-6~cad:ii-v-i~']);
    expect(src('k-cadlib-7', 'minor')).toEqual(['k-cadlib-6~cad:m-ii-v-i~']);
    expect(src('k-cadlib-10', 'major')).toEqual(['k-sharm-15~^hl-d2#o0$']);
    expect(src('k-cadlib-10', 'minor')).toEqual(['k-sharm-16~^hl-d2#o7$']);
    expect(src('k-cadlib-14', 'major')).toEqual(['k-sharm-17~^hl-d3#o0$']);
    expect(src('k-cadlib-14', 'minor')).toEqual(['k-sharm-18~^hl-d3#o7$']);
    expect(src('k-vl-5')).toEqual(['k-sharm-13~^hl-7b#o0$']);
    // the Harris 3rds / triads wait for their scale, as the 4-note forms do
    for (const n of [4, 6, 8, 10]) expect(edgesInto(`tech:k-sharm-${n}`, { option: 9, tag: 'harris' }).map((e) => e.from[0].node)).toEqual(['tech:harris-1']);
    // every k-cadlib rung still waits for the ii–V–I in inversions
    for (const n of [7, 10, 14]) expect(edgesInto(`tech:k-cadlib-${n}`, { group: 'major' }).some((e) => e.source === 'cad')).toBe(true);
  });
  it('a new learner is offered none of the gated rungs; the session still builds', () => {
    const p = keyLadderPicks(fams, 0, 'major', 8, {}, { now: '2026-12-07T10:00:00Z' })!;
    const ids = p.all.map((x) => rungIdOf(x.rung));
    for (const id of ['k-cadlib-7', 'k-cadlib-10', 'k-cadlib-14', 'k-vl-5', 'cadences-4']) expect(ids, id).not.toContain(id);
    expect(p.chosenR.length).toBeGreaterThan(3);
  });
});

describe('code review 2026-12-07', () => {
  const lvl = (fam: string, id: string) => fams.find((f) => f.id === fam)!.levels.find((l) => l.id === id)!;
  const close = (l: LevelDef, items: Record<string, ItemState>, pick: (sp: LevelDef['specs'][number]) => boolean) =>
    l.specs.forEach((sp, k) => {
      if (!pick(sp)) return;
      for (const d of specDrills(l, k, 'fifths-up')) items[d.itemId] = { ...newItem(d), takes: 6, cleanBpm: itemTargetBpm(d), last: '2026-11-20', passLog: ['2026-11-19', '2026-11-20', '2026-11-20'].map((at) => ({ at, bpm: itemTargetBpm(d) })) };
    });
  const offered = (g: Row, t: number, items: Record<string, ItemState>) => keyLadderPicks(fams, 0, g, t, items, { now: '2026-12-07T10:00:00Z' })!.all.map((x) => rungIdOf(x.rung));
  it('every canon source is open at least as long as its target (or the edge has a source that is)', () => {
    const rungs = topRungs('piano');
    const openAt = (id: string, t: number) => rungs.some((r) => r.id === id && r.min <= t && (openUntil(r) ?? 99) >= t);
    for (const t of [4, 5, 6, 7, 8])
      for (const r of rungs.filter((x) => x.min <= t && (openUntil(x) ?? 99) >= t))
        for (const g of ['major', 'minor'] as Row[])
          for (const e of edgesInto(`tech:${r.id}`, { group: g }).filter((x) => x.source === 'canon'))
            expect(e.from.some((f) => openAt(f.node.replace('tech:', ''), t)), `T${t} ${g} ${r.id}`).toBe(true);
  });
  it('a learner placed at T6 / T7 with nothing closed gets cadences-4 / -5 once the ii–V–I in inversions is closed', () => {
    for (const t of [6, 7]) {
      expect(offered('major', t, {})).not.toContain('cadences-4');
      expect(offered('minor', t, {})).not.toContain('cadences-5');
      const items: Record<string, ItemState> = {};
      close(lvl('k-cadlib', 'k-cadlib-29'), items, (sp) => /set:iivi-/.test(String((sp as { kind?: string }).kind)));
      expect(offered('major', t, items), `T${t}`).toContain('cadences-4');
      expect(offered('minor', t, items), `T${t}`).toContain('cadences-5');
    }
  });
  it('the k-vl-5 edge holds options 0–1 only (option 2, the ii–V chain, stays in Drills)', () => {
    const c = (o: number) => edgesInto('tech:k-vl-5', { option: o }).filter((e) => e.source === 'canon').length;
    expect([c(0), c(1), c(2)]).toEqual([1, 1, 0]);
  });
  it('a whole-level item (no row) takes the major or the minor prerequisite of k-cadlib-7 / -10 / -14, not both', () => {
    for (const n of [7, 10, 14]) {
      const es = edgesInto(`tech:k-cadlib-${n}`, {}).filter((e) => e.source === 'canon');
      expect(es.length, `k-cadlib-${n}`).toBe(1);
      expect(es[0].from.length).toBe(2);
      for (const g of ['major', 'minor'] as Row[]) expect(edgesInto(`tech:k-cadlib-${n}`, { group: g }).filter((e) => e.source === 'canon').map((e) => e.from.length)).toEqual([1]);
    }
  });
  it('cadences-7 waits for the minor cadential 6/4 of cadences-3 only (pick `^cadence-64#m$`)', () => {
    const l3 = lvl('cadences', 'cadences-3');
    const e = edgesInto('tech:cadences-7', { group: 'minor' }).find((x) => x.source === 'cad')!;
    const pick = e.from.find((f) => f.node === 'tech:cadences-3')!.pick!;
    expect(l3.specs.filter((s) => pickMatches(pick, s as never)).map((s) => !!(s as { minor?: boolean }).minor)).toEqual([true]);
    // closing only the minor 6/4 opens cadences-7 on the minor row
    const items: Record<string, ItemState> = {};
    close(l3, items, (sp) => !!(sp as { minor?: boolean }).minor);
    expect(offered('minor', 4, items)).toContain('cadences-7');
  });
});

describe('the session does not bloat', () => {
  // B3 (SPEC-PRACTICE-BY-SUBAREA §3.3): no block quotas any more — one candidate per sub-area (the spine aside), so the
  // new rungs never add picks: at most one per sub-area, and the session's candidates stay bounded by the sub-areas
  it('per sub-area the picks stay within one candidate (the spine aside) at T4 and T8, major and minor', () => {
    for (const g of ['major', 'minor'] as Row[])
      for (const t of [4, 8]) {
        const p = keyLadderPicks(fams, 2, g, t, {}, { now: '2026-12-07T10:00:00Z' })!;
        const by: Record<string, number> = {};
        for (const x of p.chosenR) if (!(x.rung.block === 'S' && !x.rung.mode)) by[x.sub] = (by[x.sub] ?? 0) + 1;
        for (const [sub, n] of Object.entries(by)) expect(n, `${g} T${t} ${sub}`).toBe(1);
        expect(p.chosenR.length, `${g} T${t}`).toBeLessThanOrEqual(25);
      }
  });
});
