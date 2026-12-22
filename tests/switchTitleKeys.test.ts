// Owner bug 2026-12-21: drill k-switch-2 was titled "C and G major" but its take played F major (B♭) in bars 3–4.
// Cause: a switch item draws its line at the take's start (SPEC-SCALE-SWITCHING §4.2: partner side, start degree, direction),
// and the generator names the keys of the line it drew — but a plain run's header took the title of the queue's BASE drill
// (no draw: the default, the 5th above), so a fresh item whose first draw was the 5th below said "C and G" over "C and F".
// Fix in the shared path: one `withVary` builds the drill a take plays, and the take's staff, the header and the coach's
// lead all read that drill's title. Here: (1) every k-switch step's title names exactly the keys its notes play, for every
// key and every draw; (2) the drawn drill's title (not the base's) is what the run's header is given.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { drawVary, generate, withVary } from '../src/engine/drills/generate';
import { keysSwitchFamily } from '../src/engine/drills/switchFamily';
import { drawTable, majorPcs, parseName } from '../src/engine/drills/switchLines';
import type { Drill, DrillSpec } from '../src/engine/drills/types';

const mod12 = (n: number) => ((n % 12) + 12) % 12;

/** The key each segment of a take is titled with, from the title's own words (null: the kind names no key per segment). */
function titled(d: Drill, kind: string): string[] | null {
  const t = d.title.en;
  const n = (d.switches?.length ?? 0) + 1;
  const alt = (a: string, b: string) => Array.from({ length: n }, (_, i) => (i % 2 ? b : a));
  let m: RegExpMatchArray | null;
  if (kind === 'sw-degree') return (m = t.match(/^(\S+) major from/)) ? [m[1]] : [];
  if (kind === 'sw-pair') return (m = t.match(/^(\S+) and (\S+) major, switching/)) ? alt(m[1], m[2]) : [];
  if (kind === 'sw-updown') return (m = t.match(/^(?:Up|Down) in (\S+) major, (?:down|up) in (\S+) major/)) ? alt(m[1], m[2]) : [];
  return null;
}

/** The pitch classes played in each segment (the notes between one switch's bar note and the next). */
function played(d: Drill): Set<number>[] {
  const cuts = [0, ...(d.switches ?? []).map((s) => s.beat), Infinity];
  const segs = cuts.slice(0, -1).map(() => new Set<number>());
  for (const nt of d.notes) {
    let k = 0;
    while (k + 1 < cuts.length - 1 && nt.beat >= cuts[k + 1] - 1e-9) k++;
    segs[k].add(mod12(nt.pitch));
  }
  return segs;
}

describe('every k-switch step titles the keys its take plays', () => {
  let checked = 0;
  for (const level of keysSwitchFamily().levels)
    for (const sp of level.specs)
      it(`${level.id} ${sp.kind}${sp.option !== undefined ? ` op ${sp.option}` : ''} (${sp.hands}): every key, every draw`, () => {
        for (let key = 0; key < 12; key++) {
          const base = { ...sp, key } as unknown as DrillSpec;
          const table = drawTable(base);
          expect(table, `${level.id} has a draw table`).not.toBeNull();
          for (let v = 0; v < table!.length; v++) {
            const d = generate(v ? { ...base, vary: v } : base);
            const names = titled(d, sp.kind);
            if (names === null) {
              // a cycle / a changing scale type: the title names the start (its first segment's tonic)
              if (sp.kind === 'sw-cycle') expect(parseName(d.title.en.match(/from (\S+),/)![1]).pc, `${level.id} key ${key}: the cycle starts on its own key`).toBe(key);
              if (sp.kind === 'sw-par') expect(parseName(d.title.en.match(/: (\S+) /)![1]).pc, `${level.id} key ${key}: one root`).toBe(key);
              checked++;
              continue;
            }
            const segs = played(d);
            expect(names.length, `${level.id} key ${key} draw ${v}: a named key per segment`).toBe(segs.length);
            names.forEach((nm, i) => {
              const own = new Set(majorPcs(parseName(nm).pc));
              const out = [...segs[i]].filter((p) => !own.has(p));
              expect(out, `${level.id} key ${key} draw ${v} (${table![v].side ?? '-'}): segment ${i + 1} is titled "${nm} major" "${d.title.en}" but plays pitch classes outside it`).toEqual([]);
            });
            // the first key named is the item's own key
            expect(parseName(names[0]).pc, `${level.id} key ${key} draw ${v}: the title starts on the item's key`).toBe(key);
            // a pair names the partner it switches to (the switch's own `to`)
            if (d.switches?.length) expect(d.switches[0].to.name.en, `${level.id} key ${key} draw ${v}`).toBe(`${names[1]} major`);
            checked++;
          }
        }
      });
  it('checked thousands of titled takes (not an empty loop)', () => {
    expect(keysSwitchFamily().levels.length).toBe(7);
    expect(checked).toBeGreaterThan(3000);
  });
});

describe('the title a plain run shows is the drawn take\'s, not the base drill\'s', () => {
  // C, a 5th-pair item of k-switch-2: its first draw (vyN 0) is the 5th BELOW (F), the default entry the 5th above (G)
  const base = generate({ family: 'k-switch', kind: 'sw-pair', key: 0, option: 0, hands: 'R' } as unknown as DrillSpec);
  const v = drawVary(base.spec, 0)!;
  const drawn = withVary(base, v);
  it('the base drill (no draw) names the 5th above; the first draw is the 5th below and its drill names F', () => {
    expect(drawTable(base.spec)![v].side).toBe('down');
    expect(base.title.en).toMatch(/^C and G major/);
    expect(drawn.title.en).toMatch(/^C and F major/);
    expect(drawn.switches![0].to.name.en).toBe('F major');
    // bars 3–4 are in F major: the B♭ is there
    expect(played(drawn)[1].has(10)).toBe(true);
    expect(played(drawn)[1].has(11)).toBe(false);
  });
  it('withVary keeps the base when there is no draw, and a spec that already carries one', () => {
    expect(withVary(base, undefined)).toBe(base);
    expect(withVary(base, 0)).toBe(base);
    expect(withVary(drawn, v).title.en).toBe(drawn.title.en);
  });
  it('the run header and the coach lead read the drawn drill (source guard on the one path)', () => {
    const src = readFileSync('src/ui/Drills.tsx', 'utf8');
    // a plain run reports its drawn drill's title to the header, which uses it for that item only
    expect(src).toMatch(/const runDrawn = !coach && queue\[i\] \? withDraw\(queue\[i\]\) : null;/);
    expect(src).toMatch(/onTitle\?\.\(runDrawn\.title\[lang\], runDrawn\.itemId, takeSigOf\(runDrawn\)\)/);
    expect(src).toMatch(/coachTitle\.id === \(runQueue\[runIdx \?\? view\.i\] \?\? view\.queue\[view\.i\]\)\?\.itemId/);
    // the key session's lead names the drawn take, never cTake.drill's base title
    expect(src).not.toMatch(/keyPlanLead\(ksPlan\(coach, cs, all\), cTake\.drill\.title\)/);
    expect(src).not.toMatch(/head\(cTake\.drill\.title\.(en|he)\)/);
    // one function builds a drawn drill (no second copy of the try { generate({ ...spec, vary }) } block)
    expect(src).not.toMatch(/generate\(\{ \.\.\.base\.spec, vary/);
  });
});
