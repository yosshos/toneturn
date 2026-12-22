// SPEC-PRACTICE-LOOP P7 (§5.4): identical material shares one tempo memory in every module. The comfort record of a drill
// kind (stages.comfortKey: family, kind, hands, 16ths, option) is the drills' tempo memory (startBpm, reached, the climb
// cap, the challenge ceiling); a kind whose every item is, note for note (practice/material.ts matKey, absolute pitch, on
// the same instrument), an item of another kind reads and writes that kind's record. The table is generated from every
// drill of every family (≈ 49 k drills, about a minute), so the app never builds it at run time: this test regenerates it
// and fails when practice/materialAlias.ts is stale (GEN_MAT_ALIAS=1 writes it). Also I13 across modules: one estimate
// per material — the aliased kinds' comfort keys and item ids map to one record, and the challenge gap is per material.
import { describe, expect, it } from 'vitest';
import { readFileSync, writeFileSync } from 'node:fs';
import '../src/engine/topics';
import { families, specDrills } from '../src/engine/drills/plan';
import { comfortKey, comfortOfId, rawComfortKey } from '../src/engine/drills/stages';
import { drillInst } from '../src/engine/drills/tierBounds';
import { matKey } from '../src/engine/practice/material';
import { COMFORT_ALIAS, matItemId, rawComfortOfId } from '../src/engine/practice/materialAlias';
import { PASS_TWINS } from '../src/engine/practice/passUnion';
import { chalCountStart, chalDue, chalEnd, chalWhyNot } from '../src/engine/challenge';
import type { Drill, DrillSettings } from '../src/engine/drills/types';

const INSTS = ['piano', 'organ', 'guitar', 'bass', 'upright', 'drums', 'voice'] as unknown as NonNullable<DrillSettings['instrument']>[];
/** How a note is played, as identity reads it (§5.1 'the hand, or string set'): the hand, the string, the technique (legato
 *  and picking are different playing), a held note, a grace or a double stroke, the drum voice and limb. Dynamics and
 *  ghosting stay out (the music layer's key), so does written fingering and the pick direction (help only). */
const playedBy = (x: Drill['notes'][number]) => [x.hand, x.string ?? '', x.technique ?? '', x.hold ? 'h' : '', x.grace ?? '', x.dbl ?? '', x.voice ?? '', x.limb ?? ''].join('/');
// (what is played and under which time support: the instrument, the notes, the click and its gaps, sung or free time)
const drillMat = (d: Drill) => `${drillInst(d)}|${d.click ?? 'all'}|${d.gap?.join('/') ?? ''}|${d.sung ? 's' : ''}${d.rubatoOnly ? 'r' : ''}|${matKey(d.notes.map((x) => ({ midi: x.pitch, start: x.beat, dur: x.dur, hand: playedBy(x) })), 0, [d.beats])}`;

/** Every comfort kind's materials, in curriculum order (the first kind met is the record identical kinds share). */
function census() {
  const kinds = new Map<string, { mats: Set<string>; ids: string[] }>();
  // Q12 (pass union): items by material plus their music-layer marks (§5.4), with their own comfort kind, curriculum order
  const marks = new Map<string, { id: string; raw: string }[]>();
  const seen = new Set<string>();
  for (const inst of INSTS)
    for (const f of families(inst))
      for (const l of f.levels)
        for (let i = 0; i < l.specs.length; i++)
          for (const d of specDrills(l, i, 'fifths-up')) {
            if (!d.notes?.length || seen.has(d.itemId)) continue;
            seen.add(d.itemId);
            const k = rawComfortKey(d);
            if (!kinds.has(k)) kinds.set(k, { mats: new Set(), ids: [] });
            const e = kinds.get(k)!;
            const m = drillMat(d);
            e.mats.add(m);
            if (e.ids.length < 3) e.ids.push(d.itemId);
            const pm = `${m}|${passMarks(d)}`;
            (marks.get(pm) ?? marks.set(pm, []).get(pm)!).push({ id: d.itemId, raw: k });
          }
  return Object.assign(kinds, { marks });
}

/** The music-layer marks a pass is read under (§5.4: a copy with other marks keeps its own pass): the spec's and the goal's
 *  articulation and dynamics, a hand's own touch, graded written marks, and the dynamics written on the notes (a hairpin, a level:
 *  one hand louder, Level 3, is no pass of one hand growing over the other held at p, Level 8). Advice-only goal fields (bass slap advice …) stay out. */
const passMarks = (d: Drill): string => JSON.stringify([d.spec.articulation ?? null, d.spec.dynamics ?? null, d.goal?.articulation ?? null, d.goal?.dynamics ?? null, d.goal?.handArt ?? null, d.goal?.marks ?? null, d.notes.some((n) => n.hair || n.dynMark) ? d.notes.map((n) => `${n.dynMark ?? ''}${n.hair ?? ''}`).join() : null]);

/**
 * Q12: the pass twin groups — items of one material with one set of marks whose kinds share one comfort record (`alias`)
 * and are not all one kind, as passUnion.ts PASS_TWINS entries: id templates (`{n}`: the key, n above the first id's key)
 * and the keys held (hex digits; absent = all 12).
 */
function passTwinsOf(marks: Map<string, { id: string; raw: string }[]>, alias: Record<string, string>): [string[], string?][] {
  const groups: string[][] = [];
  for (const g of marks.values()) {
    if (g.length < 2) continue;
    const byRec = new Map<string, { id: string; raw: string }[]>();
    for (const x of g) {
      const r = alias[x.raw] ?? x.raw;
      (byRec.get(r) ?? byRec.set(r, []).get(r)!).push(x);
    }
    for (const xs of byRec.values()) if (new Set(xs.map((x) => x.raw)).size > 1) groups.push(xs.map((x) => x.id));
  }
  const tpl = new Map<string, number[]>();
  for (const ids of groups) {
    const k0 = Number(ids[0].split(':')[2]);
    const t = ids.map((id) => id.split(':').map((p, i) => (i === 2 ? `{${(((Number(p) - k0) % 12) + 12) % 12}}` : p)).join(':')).join(' ');
    (tpl.get(t) ?? tpl.set(t, []).get(t)!).push(k0);
  }
  return [...tpl.entries()]
    .map(([t, ks]): [string[], string?] => {
      const keys = [...new Set(ks)].sort((a, b) => a - b);
      return keys.length === 12 ? [t.split(' ')] : [t.split(' '), keys.map((k) => k.toString(16)).join('')];
    })
    .sort((a, b) => a[0].join(' ').localeCompare(b[0].join(' ')));
}

/** K2 → K1 when every material of K2 is one of K1's (K1 the first such kind in curriculum order); chains resolved. */
function aliasesOf(kinds: Map<string, { mats: Set<string> }>): Record<string, string> {
  const order = [...kinds.keys()];
  const byMat = new Map<string, string[]>();
  for (const k of order) for (const m of kinds.get(k)!.mats) (byMat.get(m) ?? byMat.set(m, []).get(m)!).push(k);
  const out: Record<string, string> = {};
  for (const k2 of order) {
    const mats = [...kinds.get(k2)!.mats];
    // candidates: kinds holding the first material, earlier in curriculum order, holding every material of k2
    // (and the same hands and note grid: the record stores speeds read through the kind's hands and its 16ths flag)
    const tail = (k: string) => k.split(':').slice(2).filter((x) => !/^op\d+$/.test(x)).join(':');
    const cands = (byMat.get(mats[0]) ?? []).filter((k1) => k1 !== k2 && tail(k1) === tail(k2) && order.indexOf(k1) < order.indexOf(k2) && mats.every((m) => kinds.get(k1)!.mats.has(m)));
    if (cands.length) out[k2] = cands[0];
  }
  for (const k of Object.keys(out)) {
    let r = out[k];
    while (out[r]) r = out[r];
    out[k] = r;
  }
  return Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b)));
}

describe('P7: identical material shares one comfort record across families and modules', () => {
  it('the alias table is the census of every drill (regenerate with GEN_MAT_ALIAS=1)', { timeout: 600_000 }, () => {
    const c = census();
    const want = aliasesOf(c);
    const twins = passTwinsOf(c.marks, want);
    if (process.env.GEN_MAT_ALIAS) {
      const gen = (f: string, body: string) => {
        const src = readFileSync(f, 'utf8');
        writeFileSync(f, src.replace(/(\/\/ <generated>)[\s\S]*?(\r?\n\s*\/\/ <\/generated>)/, `$1\n${body}$2`));
      };
      gen('src/engine/practice/materialAlias.ts', Object.entries(want).map(([a, b]) => `  ${JSON.stringify(a)}: ${JSON.stringify(b)},`).join('\n'));
      // Q12: the pass twins (passUnion.ts)
      gen('src/engine/practice/passUnion.ts', twins.map((x) => `  ${JSON.stringify(x)},`).join('\n'));
      return;
    }
    expect(COMFORT_ALIAS).toEqual(want);
    // Q12: the pass twins are the census too (one material, one set of marks, one comfort record)
    expect(PASS_TWINS.map((x) => [...x[0], x[1] ?? ''])).toEqual(twins.map((x) => [...x[0], x[1] ?? '']));
  });

  it('an aliased kind reads and writes its original’s record (comfortKey and comfortOfId agree); other kinds unchanged', () => {
    const entries = Object.entries(COMFORT_ALIAS);
    expect(entries.length).toBeGreaterThan(0);
    for (const [a, b] of entries) {
      expect(COMFORT_ALIAS[b]).toBeUndefined();
      // (the same instrument only: a guitar kind never shares a piano kind's record)
      expect(a.startsWith('g-') === b.startsWith('g-') || !/^(g|k)-/.test(a) || !/^(g|k)-/.test(b)).toBe(true);
    }
    let checked = 0;
    for (const inst of INSTS)
      for (const f of families(inst))
        for (const l of f.levels)
          for (let i = 0; i < l.specs.length && checked < 4000; i++)
            for (const d of specDrills(l, i, 'fifths-up').slice(0, 2)) {
              const raw = rawComfortKey(d);
              expect(comfortKey(d)).toBe(COMFORT_ALIAS[raw] ?? raw);
              // (where the id reads back to the kind's own key, it reads back to the same record)
              if (rawComfortOfId(d.itemId) === raw) expect(comfortOfId(d.itemId)).toBe(comfortKey(d));
              checked++;
            }
    expect(checked).toBeGreaterThan(500);
  });

  it('I13 across modules: one challenge gap per material (an episode on one kind holds the gap on its identical twin)', () => {
    const [a, b] = Object.entries(COMFORT_ALIAS).find(([x, y]) => x.split(':').length === 3 && y.split(':').length === 3)!;
    const idOf = (k: string) => `${k.split(':')[0]}:${k.split(':')[1]}:0:${k.split(':')[2]}`;
    expect(matItemId(idOf(a))).toBe(matItemId(idOf(b)));
    expect(matItemId('scales:major:0:RL')).toBe('scales:major:0:RL');
    // an episode on the original's item ends (keySession); the twin's take in By topic is inside the across-module gap
    chalEnd(chalCountStart(), 0, 1_000_000, idOf(b), 'keySession', 1_000_000);
    const due = (mat: string) => chalDue(chalCountStart(), { module: 'topic', tidy: 5, takes: 20, fails: 0, seed: 1, startedAt: 1_000_000, now: 1_030_000, minutes: 30, mat, wall: 1_030_000 });
    expect(due(idOf(a))).toBe(false);
    expect(chalWhyNot).toBe('gapX');
    due('scales:major:0:RL');
    expect(chalWhyNot).not.toBe('gapX');
  });
});
