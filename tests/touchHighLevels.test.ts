// Touch above Level 4 (owner 2026-12-22; SPEC-LEVELS-BY-COMBINATION §4.1 dynamics L8, §4.3 balance L5–L8): the five cells that
// were KNOWN_EMPTY hold a classical and a jazz form in every key, on the one voicing goal and the one terraced goal; who does
// what the page asks passes, who plays both hands (or a whole chord) equally loud does not; and a strong player's Touch now
// reads above Level 4 in either track.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families, familyById, itemTargetBpm, levelDrills } from '../src/engine/drills/plan';
import { generate } from '../src/engine/drills/generate';
import { analyzeTake, expTimeMs } from '../src/engine/drills/analyze';
import { newItem } from '../src/engine/drills/ladder';
import { DEFAULT_DRILL_SETTINGS, type Drill, type DrillSpec, type ExpNote, type FamilyId, type ItemState, type PlayedNote } from '../src/engine/drills/types';
import { contentTier } from '../src/engine/contentTier';
import { KNOWN_EMPTY, stepsOfSub } from '../src/engine/subAreaLevels';
import { STEP_SUB, type PianoSubId } from '../src/engine/subAreas';
import { stepInTracks } from '../src/engine/tracks';
import { axesOf } from '../src/engine/axes';
import { courseAreas, instrumentExercises, subLevel } from '../src/engine/progressView';
import { demoVelocity } from '../src/engine/demoTimeline';
import { testEdges, testUnits } from '../src/engine/testUnits';
import { areaOutcomes } from '../src/engine/levelTest/result';
import { resultsOf } from '../src/engine/levelTest/run';
import { ctxOf, rng, simulate } from './levelTest/simHarness';
import { askedVel } from './askedVel';

const CELLS: Record<string, { classical: string[]; jazz: string[] }> = {
  'balance@5': { classical: ['control-35'], jazz: ['control-36'] },
  'balance@6': { classical: ['control-37'], jazz: ['control-38'] },
  'balance@7': { classical: ['control-39'], jazz: ['control-40'] },
  'balance@8': { classical: ['control-25'], jazz: ['control-25', 'control-41'] },
  'dynamics@8': { classical: ['control-24'], jazz: ['control-24', 'control-42'] },
};
const IDS = [...new Set(Object.values(CELLS).flatMap((c) => [...c.classical, ...c.jazz]))];
const BALANCE = IDS.filter((id) => STEP_SUB[id] === 'balance');
const ALL12 = Array.from({ length: 12 }, (_, k) => k);
const levelOf = (id: string) => families('piano').flatMap((f) => f.levels).find((l) => l.id === id)!;
const drillsOf = (id: string, keys: number[]): Drill[] => levelOf(id).specs.flatMap((sp) => keys.map((key) => generate({ ...sp, key } as DrillSpec)));

/** Every note on time and held, at the velocity the player chooses. */
function play(d: Drill, vel: (n: ExpNote) => number): PlayedNote[] {
  const beat = 60000 / d.startBpm;
  return d.notes.map((n) => {
    const on = expTimeMs(d, n.beat, d.startBpm);
    return { pitch: n.pitch, vel: Math.round(Math.max(1, Math.min(127, vel(n)))), on, off: on + n.dur * beat };
  });
}
const take = (d: Drill, vel: (n: ExpNote) => number, mic = false) => analyzeTake(d, d.startBpm, play(d, vel), undefined, mic ? { mic: true } : {});
const asked = (d: Drill) => askedVel(d) ?? ((n: ExpNote) => (n.accent ? 92 : 62));

describe('the five cells', () => {
  it('are off KNOWN_EMPTY, each with its classical and its jazz form at the level', () => {
    for (const [cell, byTrack] of Object.entries(CELLS)) {
      const [sub, lv] = cell.split('@');
      expect(KNOWN_EMPTY[cell], cell).toBeUndefined();
      const ids = stepsOfSub(sub as PianoSubId, Number(lv));
      for (const track of ['classical', 'jazz'] as const) {
        expect(ids.filter((id) => stepInTracks(id, [track])).sort(), `${cell} ${track}`).toEqual([...byTrack[track]].sort());
        for (const id of byTrack[track]) expect(contentTier(id), id).toBe(Number(lv));
      }
    }
  });
  it('every item generates in all 12 keys: notes on the piano, in order, no key struck twice at once, one title each', () => {
    for (const id of IDS) {
      const lv = levelOf(id);
      expect([...(lv.keys as number[])].sort((a, b) => a - b), id).toEqual(ALL12);
      const seen = new Set<string>();
      for (const d of drillsOf(id, ALL12)) {
        const tag = `${id} ${d.itemId}`;
        expect(seen.has(d.itemId), tag).toBe(false);
        seen.add(d.itemId);
        for (let i = 1; i < d.notes.length; i++) expect(d.notes[i].beat, tag).toBeGreaterThanOrEqual(d.notes[i - 1].beat);
        for (const n of d.notes) {
          expect(n.pitch, tag).toBeGreaterThanOrEqual(21);
          expect(n.pitch, tag).toBeLessThanOrEqual(104); // the four-octave scales, as control-21
        }
        const at = new Set<string>();
        for (const n of d.notes) {
          const k = `${n.beat}:${n.pitch}`;
          expect(at.has(k), `${tag} ${k}`).toBe(false);
          at.add(k);
        }
        // the hands never cross on one beat
        for (const b of new Set(d.notes.map((n) => n.beat))) {
          const now = d.notes.filter((n) => n.beat === b);
          const L = now.filter((n) => n.hand === 'L').map((n) => n.pitch);
          const R = now.filter((n) => n.hand === 'R').map((n) => n.pitch);
          if (L.length && R.length) expect(Math.max(...L), `${tag} beat ${b}`).toBeLessThan(Math.min(...R));
        }
        expect(d.title.en, tag).toMatch(/[A-Z]/);
        expect(d.title.he, tag).toMatch(/[֐-׿]/);
      }
    }
  });
  it('balance: the voicing goal, and the louder notes are one hand or the top of each chord', () => {
    for (const id of BALANCE)
      for (const d of drillsOf(id, [0, 6])) {
        expect(d.goal.dynamics, d.itemId).toBe('voicing');
        const lead = d.notes.filter((n) => n.accent);
        expect(lead.length, d.itemId).toBeGreaterThanOrEqual(7);
        for (const n of lead) expect(d.notes.some((o) => o.hand === n.hand && Math.abs(o.beat - n.beat) < 1e-6 && o.pitch > n.pitch), `${d.itemId} ${n.beat}`).toBe(false);
      }
  });
  it('L5 flows faster than the melody; L7 and L8 write the hairpin on the leading line; L8 writes p on the other hand', () => {
    for (const d of drillsOf('control-35', [0])) {
      const on = (h: 'R' | 'L') => new Set(d.notes.filter((n) => n.hand === h).map((n) => n.beat)).size;
      expect(on('L'), d.itemId).toBeGreaterThan(1.5 * on('R'));
    }
    for (const id of ['control-39', 'control-40', 'control-25', 'control-41']) for (const d of drillsOf(id, [0])) expect(d.notes.filter((n) => n.accent && n.hair).length, d.itemId).toBeGreaterThanOrEqual(6);
    for (const id of ['control-25', 'control-41'])
      for (const d of drillsOf(id, [0])) {
        const soft = d.notes.filter((n) => !n.accent);
        expect(new Set(soft.map((n) => n.hand)).size, d.itemId).toBe(1);
        expect(soft.every((n) => n.dynMark === 'p' && !n.hair), d.itemId).toBe(true);
      }
    for (const id of ['control-24', 'control-42']) for (const d of drillsOf(id, [0])) expect([...new Set(d.notes.map((n) => n.dynMark))], d.itemId).toEqual(['ff', 'pp']);
  });
});

describe('the measures (the existing balance and dynamics measures; their limits unchanged)', () => {
  it('a player who does what the page asks is clean on every item', () => {
    for (const id of IDS)
      for (const d of drillsOf(id, [0, 5, 6, 9])) {
        const m = take(d, asked(d));
        expect({ id: d.itemId, v: m.verdict, why: m.verdict === 'clean' ? '' : m.why.en }).toEqual({ id: d.itemId, v: 'clean', why: '' });
      }
  });
  it('a player who plays everything equally loud passes no balance item, and no ff / pp item', () => {
    for (const id of IDS) for (const d of drillsOf(id, [0, 6])) for (const v of [50, 80, 110]) {
      const m = take(d, () => v);
      expect(m.accuracy, d.itemId).toBe(1); // the notes are right: only the loudness misses
      expect(m.verdict, `${d.itemId} at ${v}`).not.toBe('clean');
    }
  });
  it('L7: a voiced top line that never grows, and a growing chord with no top note, both miss, each on its own line', () => {
    for (const id of ['control-39', 'control-40'])
      for (const d of drillsOf(id, [0])) {
        const flat = take(d, (n) => (n.accent ? 92 : 62));
        expect(flat.verdict, d.itemId).not.toBe('clean');
        expect(flat.touch!.lines.find((l) => l.id === 'voicing')?.ok, d.itemId).toBe(true);
        expect(flat.touch!.lines.some((l) => l.id === 'cresc' && !l.ok), d.itemId).toBe(true);
        const want = askedVel(d)!;
        const lead = (n: ExpNote) => d.notes.filter((o) => o.accent && o.beat <= n.beat + 1e-6 && (o.hand === n.hand || id === 'control-40')).sort((a, b) => b.beat - a.beat)[0] ?? n;
        const block = take(d, (n) => want(lead(n)));
        expect(block.verdict, d.itemId).not.toBe('clean');
        expect(block.touch!.lines.find((l) => l.id === 'voicing')?.ok, d.itemId).toBe(false);
        expect(block.touch!.lines.some((l) => l.id === 'cresc' && l.ok), d.itemId).toBe(true);
      }
  });
  it('L8: the accompanying hand that grows with the other one misses, though the leading hand stays louder; the line names the hand', () => {
    for (const id of ['control-25', 'control-41'])
      for (const d of drillsOf(id, [0])) {
        const want = askedVel(d)!;
        const lead = (n: ExpNote) => d.notes.filter((o) => o.accent && o.beat <= n.beat + 1e-6).sort((a, b) => b.beat - a.beat)[0];
        const m = take(d, (n) => (n.accent ? want(n) : want(lead(n)) - 12));
        expect(m.verdict, d.itemId).not.toBe('clean');
        const l = m.touch!.lines.find((x) => x.id === 'level')!;
        expect(l.ok, d.itemId).toBe(false);
        expect(l.text.en, d.itemId).toMatch(/^(LH|RH|Left hand|Right hand): Too loud for p: velocity \d+/);
        expect(l.aim, d.itemId).toBeTruthy();
      }
  });
  it('dynamics L8: a loud scale with no pp, and a soft one with no ff, miss; the written levels are named', () => {
    for (const id of ['control-24', 'control-42'])
      for (const d of drillsOf(id, [0])) {
        const loud = take(d, (n) => (n.dynMark === 'ff' ? 118 : 90));
        const soft = take(d, (n) => (n.dynMark === 'pp' ? 25 : 60));
        for (const m of [loud, soft]) {
          expect(m.verdict, d.itemId).not.toBe('clean');
          expect(m.touch!.lines.find((l) => l.id === 'zones')?.ok, d.itemId).toBe(false);
        }
      }
  });
  it('the microphone: loudness is not measured, never a miss of it', () => {
    for (const id of BALANCE) for (const d of drillsOf(id, [0])) expect(take(d, () => 64, true).unmeasured, d.itemId).toContain('dynamics');
  });
  it('the demo plays what is asked: the leading line above the rest, growing to the turn, the held hand level', () => {
    for (const id of ['control-39', 'control-40', 'control-25', 'control-41'])
      for (const d of drillsOf(id, [0])) {
        const v = demoVelocity(d);
        const lead = d.notes.filter((n) => n.accent && n.hair === 'cresc' && n.hand === (d.notes.find((x) => x.accent)!.hand));
        expect(v(lead[lead.length - 1]) - v(lead[0]), d.itemId).toBeGreaterThan(0.3);
        const soft = d.notes.filter((n) => !n.accent);
        if (id === 'control-25' || id === 'control-41') expect(new Set(soft.map(v)).size, d.itemId).toBe(1);
      }
  });
});

describe('sim: a strong player in Touch', () => {
  // The level test places an area at its weakest sub-area (levelTest/result.ts): Balance had content to Level 4 only, so every
  // strong run was placed at Touch 4 (docs/audit-piano/advanced-he.md #5). Pedal's content ends at Level 7, so Touch reads 7.
  const placeTouch = (track: 'classical' | 'jazz', theta: number, seed: number, withNew: boolean): number | null => {
    const units = testUnits('keys', { tracks: [track] })
      .map((u) => (withNew ? u : { ...u, steps: u.steps.filter((s) => !IDS.includes(s.id)) }))
      .map((u) => ({ ...u, levels: u.levels.filter((l) => u.steps.some((s) => s.level === l)) }));
    const ctx = ctxOf(units, testEdges(units));
    const run = simulate(ctx, { theta: Object.fromEntries(units.map((u) => [u.key, theta])) }, { kind: 'area', areas: ['touch'] }, rng(seed));
    return areaOutcomes(units, resultsOf(run.st), [track]).find((x) => x.area === 'touch')?.level[track] ?? null;
  };
  it.each(['classical', 'jazz'] as const)('%s: the level test places a strong player above Touch 4 (7 at the median); without the new steps never above 4; a Level 3 player is still placed at 3 or below 5', (track) => {
    const seeds = Array.from({ length: 40 }, (_, i) => i + 1);
    const mid = (xs: (number | null)[]) => xs.map((x) => x ?? -1).sort((a, b) => a - b)[Math.floor(xs.length / 2)];
    const strong = seeds.map((s) => placeTouch(track, 9.5, s, true));
    const before = seeds.map((s) => placeTouch(track, 9.5, s, false));
    expect(mid(strong)).toBe(7);
    expect(strong.filter((x) => (x ?? 0) > 4).length / strong.length).toBeGreaterThanOrEqual(0.9);
    expect(Math.max(...before.map((x) => x ?? 0))).toBeLessThanOrEqual(4);
    expect(mid(seeds.map((s) => placeTouch(track, 3, s, true)))).toBeLessThanOrEqual(3);
  }, 300_000);

  const passed = (items: Record<string, ItemState>, id: string) => {
    const lv = familyById(id.replace(/-\d+$/, '') as FamilyId)?.levels.find((l) => l.id === id);
    if (!lv) return;
    for (const d of levelDrills({ ...lv, keys: Array.isArray(lv.keys) ? lv.keys.slice(0, 4) : lv.keys }, DEFAULT_DRILL_SETTINGS.keyOrder)) {
      const t = itemTargetBpm(d);
      items[d.itemId] = { ...newItem(d), takes: 6, cleanBpm: t, targetBpm: t, last: '2026-12-20T18:00:00Z', passLog: ['2026-12-18T18:00:00Z', '2026-12-19T18:00:00Z', '2026-12-20T18:00:00Z'].map((at) => ({ at, bpm: t })) };
    }
  };
  // (the step passes alone: the R3 combination condition of SPEC-LEVELS-BY-COMBINATION §3 is a condition of its own on top)
  it.each(['classical', 'jazz'] as const)('%s: the passes of every Touch step carry Balance and Dynamics to 8; without the new steps Balance ends at 4', (track) => {
    const axis = axesOf('keys').find((a) => a.id === 'touch')!;
    const exs = instrumentExercises('keys', axis);
    const run = (skip: (id: string) => boolean) => {
      const items: Record<string, ItemState> = {};
      for (const e of exs) if (stepInTracks(e.id, [track]) && !skip(e.id)) passed(items, e.id);
      const row = courseAreas('keys', { items, track }).find((r) => r.area === 'touch')!;
      const d = { exercises: exs.filter((e) => stepInTracks(e.id, [track])), passes: row.persist?.passes ?? [] };
      return { balance: subLevel(d, 'balance'), dynamics: subLevel(d, 'dynamics') };
    };
    const now = run(() => false);
    const before = run((id) => IDS.includes(id));
    expect(now).toEqual({ balance: 8, dynamics: 8 });
    expect(before.balance ?? 0, 'balance without the new steps').toBeLessThanOrEqual(4);
  }, 300_000);
});
