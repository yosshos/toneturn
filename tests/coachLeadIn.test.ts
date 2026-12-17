// Owner 2026-12-05 (Drills → By topic → Arpeggios played the A♭ scale RH/LH, then C major, and never an arpeggio): an
// owner-named edge into another family (Q-OG-3, the scale before its arpeggio) keeps the run in the chosen family. In a
// key where the edge is not met, that key's scale is a short announced lead-in (2 clean takes, the hands the level
// needs), then the arpeggio in the same key; this session's lead-in and the key session's scale work count as evidence;
// a run saved on the scale goes back once a key is clean; the tempo never rises after a miss.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { coachable, coachAfter, coachStart, coachTake, LEAD_CLEAN, type CoachState, type CoachTake } from '../src/engine/drills/coach';
import { families, itemTargetBpm, specDrills } from '../src/engine/drills/plan';
import { newItem } from '../src/engine/drills/ladder';
import { needsOf } from '../src/engine/needs';
import { PHRASES, coachPhraseList } from '../src/engine/drills/coachPhrases';
import type { FamilyDef, LevelDef } from '../src/engine/drills/generate';
import type { ItemState, TakeMetrics } from '../src/engine/drills/types';

const order = 'fifths-up' as const;
const P = families('piano');
const fam = (id: string): FamilyDef => P.find((f) => f.id === id)!;
const lvl = (id: string) => fam(id.replace(/-\d+$/, '')).levels.find((l) => l.id === id)!;
const AB = 8;
const take = (verdict: 'clean' | 'miss', bpm: number): TakeMetrics => ({ verdict, bpm, timingSD: 0.01, wrong: verdict === 'miss' ? 3 : 0, missing: 0, hesitations: 0, handsAbs: null }) as unknown as TakeMetrics;

/** The owner's items: scales-1 (and the 2-octave scale) in A♭ near the target on an earlier day, never closed. */
function partialAb(): Record<string, ItemState> {
  const items: Record<string, ItemState> = {};
  for (const id of ['scales-1', 'scales-2'])
    lvl(id).specs.forEach((_, k) => {
      for (const d of specDrills(lvl(id), k, order))
        if (d.spec.key === AB) items[d.itemId] = { ...newItem(d), takes: 9, cleanBpm: Math.round(itemTargetBpm(d) * 0.96), last: '2026-12-03', passLog: [{ at: '2026-12-03', bpm: Math.round(itemTargetBpm(d) * 0.96) }] };
    });
  return items;
}

/** Every item of a level clean at its target on an earlier day (the level is closed). */
const closeLevel = (l: LevelDef, items: Record<string, ItemState>) => {
  l.specs.forEach((_, k) => {
    for (const d of specDrills(l, k, order)) items[d.itemId] = { ...newItem(d), takes: 6, cleanBpm: itemTargetBpm(d), last: '2026-11-20', passLog: ['2026-11-19', '2026-11-20', '2026-11-20'].map((at) => ({ at, bpm: itemTargetBpm(d) })) };
  });
};

const inFam = (f: FamilyDef, t: CoachTake) => f.levels.some((l) => l.id === t.level.id);

/** Play `n` takes (clean at the target unless `miss` says otherwise), saving each into the items. */
function play(f: FamilyDef, c0: CoachState, items0: Record<string, ItemState>, n: number, miss: (i: number, t: CoachTake) => boolean = () => false) {
  let c = c0;
  let items = { ...items0 };
  const takes: CoachTake[] = [];
  const lines: string[] = [];
  for (let i = 0; i < n; i++) {
    const t = coachTake(f, c, items, order);
    takes.push(t);
    const bad = miss(i, t);
    const bpm = t.kind === 'lead' ? t.bpm : Math.max(t.bpm, itemTargetBpm(t.drill));
    const s = items[t.drill.itemId] ?? newItem(t.drill);
    if (!bad) items = { ...items, [t.drill.itemId]: { ...s, takes: s.takes + 1, cleanBpm: Math.max(s.cleanBpm, bpm), last: '2026-12-05' } };
    const nx = coachAfter(f, c, { ...t, bpm }, take(bad ? 'miss' : 'clean', bpm), items, order, c.startedAt + i * 1000);
    lines.push(nx.line.en);
    c = nx.state;
    if (nx.end) break;
  }
  return { c, items, takes, lines };
}

describe('coach lead-in: the owner case (Arpeggios from the hub with partial A♭ scale work)', () => {
  it('the run stays in arpeggios; any scale take is an announced lead-in in the same key as the arpeggio after it', () => {
    const f = fam('arpeggios');
    for (const bg of [{ noProbe: true }, { noProbe: true, skilled: true }, {}]) {
      const items = partialAb();
      const c0 = coachStart(f, items, order, Date.now(), { gate: 'piano', ...bg });
      expect(c0.family).toBe('arpeggios');
      expect(c0.origin).toBeUndefined();
      const { takes } = play(f, c0, items, 12);
      const firstArp = takes.findIndex((t) => t.drill.spec.family === 'arpeggios');
      expect(firstArp, 'an arpeggio within the first few takes').toBeGreaterThanOrEqual(0);
      expect(firstArp).toBeLessThanOrEqual(LEAD_CLEAN + 1);
      takes.forEach((t, i) => {
        if (inFam(f, t)) return;
        expect(t.kind, `take ${i} (${t.drill.itemId}) outside arpeggios is a lead-in`).toBe('lead');
        const next = takes.slice(i + 1).find((x) => x.kind !== 'lead');
        if (next) expect(next.drill.spec.key, 'the lead-in is in the arpeggio key').toBe(t.drill.spec.key);
      });
      // the lead-in is announced on its first take
      const lead = takes.find((t) => t.kind === 'lead');
      if (lead) {
        expect(lead.leadLine?.en).toContain(PHRASES.leadArp.en);
        expect(lead.leadLine?.he).toContain(PHRASES.leadArp.he);
        expect(lead.drill.spec.family).toBe('scales');
        // the hands the arpeggio level needs (arpeggios-1, each hand: RH then LH; arpeggios-3 for a skilled player: HT ×2)
        const arp = takes.find((t) => t.kind !== 'lead')!;
        const hands = arp.level.specs.map((sp) => (sp as { hands?: string }).hands);
        const want = arp.level.id === 'arpeggios-1' ? ['R', 'L'] : arp.level.id === 'arpeggios-3' ? ['RL', 'RL'] : null;
        const got = takes.filter((t) => t.kind === 'lead').slice(0, 2).map((t) => t.drill.spec.hands);
        if (want) expect(got).toEqual(want);
        got.forEach((h) => expect(hands).toContain(h));
      }
    }
  });
  it('the A♭ scale played clean in this session counts: no second lead-in in A♭; the next key gets its own', () => {
    const f = fam('arpeggios');
    const items = partialAb();
    const c0 = coachStart(f, items, order, Date.now(), { gate: 'piano', noProbe: true });
    expect(c0.lead?.key, 'the lead-in is in the key the run starts in').toBe(c0.keys[0]);
    // the run in A♭ first (its lead-in moved with it)
    const armed: CoachState = { ...c0, keys: [AB, ...c0.keys.filter((k) => k !== AB)], keyIdx: 0, lead: { ...c0.lead!, key: AB } };
    const { takes, c } = play(f, armed, items, 8);
    expect(takes.slice(0, 2).every((t) => t.kind === 'lead' && t.drill.spec.key === AB)).toBe(true);
    expect(takes[2].drill.spec.family).toBe('arpeggios');
    expect(takes[2].drill.spec.key).toBe(AB);
    expect(c.leadOk).toContain(`scales-1:${AB}`);
    expect(takes.slice(2).filter((t) => t.kind === 'lead' && t.drill.spec.key === AB)).toHaveLength(0);
  });
  it("the key session's scale stages on the same items count as evidence: no lead-in in that key", () => {
    const f = fam('arpeggios');
    const items: Record<string, ItemState> = {};
    lvl('scales-1').specs.forEach((_, k) => {
      for (const d of specDrills(lvl('scales-1'), k, order)) if (d.spec.key === 0) items[d.itemId] = { ...newItem(d), takes: 2, cleanBpm: d.startBpm, last: '2026-12-04', stages: [k === 0 ? 'A-1' : 'A-2'] };
    });
    const c = coachStart(f, items, order, Date.now(), { gate: 'piano', noProbe: true });
    expect(c.keys[0]).toBe(0);
    expect(c.lead).toBeUndefined();
    expect(coachTake(f, c, items, order).drill.spec.family).toBe('arpeggios');
  });
  it('the tempo never rises after a lead-in miss; 3 misses give way to the arpeggio', () => {
    const f = fam('arpeggios');
    const items = partialAb();
    const c0 = coachStart(f, items, order, Date.now(), { gate: 'piano', noProbe: true });
    expect(c0.lead).toBeDefined();
    const { takes, lines } = play(f, c0, items, 5, (i) => i < 3);
    expect(takes[1].bpm).toBeLessThanOrEqual(takes[0].bpm);
    expect(takes[2].bpm).toBeLessThanOrEqual(takes[1].bpm);
    expect(takes.slice(0, 3).every((t) => t.kind === 'lead')).toBe(true);
    expect(takes[3].drill.spec.family).toBe('arpeggios');
    expect(lines[2]).toMatch(/Now its arpeggio/);
  });
  it('a run saved on the scale (before the fix) goes back to the arpeggios once a key of the scale is clean', () => {
    const fa = fam('arpeggios');
    const fs = fam('scales');
    const items: Record<string, ItemState> = {};
    const s0 = coachStart(fs, items, order, Date.now(), { gate: 'piano', noProbe: true, skilled: true });
    const step = fs.levels.findIndex((l) => l.id === 'scales-1');
    const legacy: CoachState = { ...s0, family: 'scales', steps: fs.levels.map((l) => l.id), step, keys: [AB, 0, 7], keyIdx: 0, spec: 0, passed: [], side: null, probe: null, via: fs, origin: { family: 'arpeggios' }, src: true };
    const { takes, c } = play(fa, legacy, items, 30);
    expect(c.family).toBe('arpeggios');
    expect(c.origin).toBeUndefined();
    const back = takes.findIndex((t) => t.drill.spec.family === 'arpeggios');
    expect(back).toBeGreaterThan(0);
    expect(takes[back].drill.spec.key, 'back in the key just played').toBe(AB);
    expect(takes.slice(0, back).every((t) => t.drill.spec.key === AB), 'not on to C major first').toBe(true);
  });
  it('review S1: the LH lead-in starts from its own tempo, not the RH one', () => {
    const f = fam('arpeggios');
    const items: Record<string, ItemState> = {};
    const [r] = specDrills(lvl('scales-1'), 0, order).filter((d) => d.spec.key === 0);
    items[r.itemId] = { ...newItem(r), takes: 5, cleanBpm: 100, last: '2026-12-03' };
    const c0 = coachStart(f, items, order, Date.now(), { gate: 'piano', noProbe: true });
    expect(c0.keys[0]).toBe(0);
    const { takes } = play(f, c0, items, 2);
    expect(takes.map((t) => t.drill.spec.hands)).toEqual(['R', 'L']);
    expect(takes[0].bpm).toBe(Math.min(85, itemTargetBpm(takes[0].drill)));
    expect(takes[1].bpm, 'never clean: its own start tempo').toBe(takes[1].drill.startBpm);
  });
  it('review N1: a two-row level (arpeggios-3) gives its minor specs a minor-scale lead-in', () => {
    const f = fam('arpeggios');
    const c0 = coachStart(f, {}, order, Date.now(), { gate: 'piano', noProbe: true, skilled: true });
    expect(c0.steps[c0.step]).toBe('arpeggios-3');
    const { takes } = play(f, c0, {}, 14);
    const leads = takes.filter((t) => t.kind === 'lead');
    expect(leads.some((t) => !t.drill.spec.minor), 'a major-scale lead-in').toBe(true);
    const mi = takes.findIndex((t) => t.kind === 'lead' && !!t.drill.spec.minor);
    expect(mi, 'a minor-scale lead-in').toBeGreaterThan(0);
    const next = takes.slice(mi + 1).find((t) => t.kind !== 'lead')!;
    expect(next.drill.spec.minor, 'before the minor arpeggio').toBeTruthy();
    expect(next.drill.spec.key).toBe(takes[mi].drill.spec.key);
  });
  it('the lead-in phrase is in the voice inventory', () => {
    expect(coachPhraseList()).toContain(PHRASES.leadArp.en);
    expect(coachPhraseList()).toContain(PHRASES.leadOn.en);
  });
});

describe('coach lead-in: a closed Comping step (SPEC-LH-FOUNDATIONS §7) serves its Harmony step as an announced lead-in', () => {
  it('k-comp from fresh: ONE Harmony lead-in (the lowest unmet, in teaching order), then the Comping step itself in the same run', () => {
    const f = fam('k-comp');
    const c0 = coachStart(f, {}, order, Date.now(), { gate: 'piano', noProbe: true });
    expect(c0.family, 'the run never leaves the family').toBe('k-comp');
    expect(c0.lead, 'a lead-in is armed').toBeDefined();
    // Decided 2026-12-17: k-comp-1 names four Harmony steps, but a session serves at most ONE needs lead-in (the lowest unmet by
    // ascending level, then path rating = needsOf); the rest come on later sessions, so a run reaches its own step quickly.
    const { takes, lines } = play(f, c0, {}, 8);
    expect(takes[0].kind).toBe('lead');
    expect(takes[0].leadLine?.en).toMatch(/^This needs a Harmony step first\. First .+, then the exercise\.$/);
    expect(takes[0].leadLine?.he).toContain('צריך קודם שלב בהרמוניה');
    const main = takes.findIndex((t) => t.kind !== 'lead');
    expect(main, 'then the family step').toBeGreaterThan(0);
    expect(inFam(f, takes[main])).toBe(true);
    expect(takes.slice(main).every((t) => t.kind !== 'lead'), 'no second Harmony lead-in this session').toBe(true);
    // the one lead-in is the first Harmony step in teaching order, not the first row of the NEEDS table (k-sharm-74)
    const first = needsOf('k-comp-1')[0];
    expect(takes[0].level.id).toBe(first);
    expect(first).not.toBe('k-sharm-74');
    expect(lines.some((l) => /That step is clean\. Now the exercise\./.test(l))).toBe(true);
  });
  it('the lead-in step is the lowest unmet one: with it clean, the next session leads in with the next', () => {
    const f = fam('k-comp');
    const order1 = needsOf('k-comp-1');
    const items: Record<string, ItemState> = {};
    for (const id of order1.slice(0, 2)) closeLevel(lvl(id), items);
    const c0 = coachStart(f, items, order, Date.now(), { gate: 'piano', noProbe: true });
    const t0 = coachTake(f, c0, items, order);
    expect(t0.kind).toBe('lead');
    expect(t0.level.id).toBe(order1[2]);
  });
});

describe('coach lead-in: every topic card of the piano hub stays in its family', () => {
  const fixtures: [string, Record<string, ItemState>][] = [
    ['fresh', {}],
    ['partial A♭ scales', partialAb()],
  ];
  const fams = P.filter((f) => coachable(f, order));
  it(`${fams.length} families × ${fixtures.length} learners: items in the family or announced lead-ins`, () => {
    const bad: string[] = [];
    for (const f of fams)
      for (const [name, items] of fixtures) {
        const c0 = coachStart(f, { ...items }, order, Date.now(), { gate: 'piano', noProbe: true });
        let c = c0;
        let announced = false;
        for (let i = 0; i < 6; i++) {
          const t = coachTake(f, c, items, order);
          if (t.kind === 'lead') {
            if (t.leadLine && t.leadLine.en.startsWith(PHRASES.leadNeeds.en)) {
              // a Harmony prerequisite of a closed Comping / Solo step (SPEC-LH-FOUNDATIONS §7): announced, names why and the step
              announced = true;
              if (!/^This needs a Harmony step first\. First .+, then the exercise\.$/.test(t.leadLine.en)) bad.push(`${f.id} (${name}): "${t.leadLine.en}"`);
              if (!t.leadLine.he.startsWith(PHRASES.leadNeeds.he)) bad.push(`${f.id} (${name}): "${t.leadLine.he}"`);
            } else if (t.leadLine) {
              announced = true;
              // review N2: the scale named once ("First the C blues scale, …", never "… scale scale")
              const then = t.leadLine.en.split('. ').slice(1).join('. ');
              if ((then.match(/\bscale\b/g) ?? []).length !== 1) bad.push(`${f.id} (${name}): "${t.leadLine.en}"`);
              if ((t.leadLine.he.match(/סולם/g) ?? []).length !== 2) bad.push(`${f.id} (${name}): "${t.leadLine.he}"`);
            }
            if (!announced) bad.push(`${f.id} (${name}) take ${i}: a lead-in never announced`);
          } else {
            announced = false;
            if (!inFam(f, t)) bad.push(`${f.id} (${name}) take ${i}: ${t.level.id} (${t.kind}) outside the family`);
          }
          const nx = coachAfter(f, c, t, take('clean', t.bpm), items, order, c.startedAt + i * 1000);
          c = nx.state;
          if (nx.end) break;
        }
      }
    expect(bad).toEqual([]);
  });
});
