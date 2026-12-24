// Played review 2026-12-24: every chord of a chord drill flags its top note, so a take was "Accents 0 louder; aim 15 louder or more" while the
// staff asked for no accent. The flag says that voice leads: the staff writes its direction, the words name it. And the owner the same
// evening: at Levels 0-3, and anywhere in the level test, it is said and costs nothing, unless it is the exercise's own aim.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { catalog, generate } from '../src/engine/drills/generate';
import { guitarCatalog } from '../src/engine/drills/guitar';
import { analyzeTake, expTimeMs, setGradeTier } from '../src/engine/drills/analyze';
import { leadMarks, topDirection } from '../src/engine/drills/leadMarks';
import { gradedLevelOf } from '../src/engine/drills/takeMode';
import { missWhy } from '../src/engine/diagnose/missWhy';
import { takeWords } from '../src/engine/resultWords';
import { drillPiece } from '../src/engine/notation/drillPiece';
import { TOP_ADVICE, topLeads, topVoiceIsAdvice } from '../src/engine/verdict/topVoice';
import { onsetPerfOf } from '../src/ui/ScoreView';
import type { Drill, DrillSpec, PlayedNote } from '../src/engine/drills/types';

const RANK = { not: 0, almost: 1, clean: 2 } as const;
const D = (kind: string, family = 'voicings'): Drill => generate({ family, kind, key: 0, hands: 'RL' } as unknown as DrillSpec);
const play = (d: Drill, bpm: number, vel: (n: Drill['notes'][number], i: number) => number, late: (i: number) => number = () => 0): PlayedNote[] =>
  d.notes.map((n, i) => ({ pitch: n.pitch, on: expTimeMs(d, n.beat, bpm) + late(i), off: expTimeMs(d, n.beat, bpm) + late(i) + (n.dur * 54000) / bpm, vel: vel(n, i) }));
const flat = () => 70;
const ALL = catalog().flatMap((f) => f.levels.flatMap((l) => l.specs.slice(0, 2).flatMap((x) => {
  try {
    const d = generate({ ...x, key: Array.isArray(l.keys) ? l.keys[0] : 0 } as DrillSpec);
    return d.notes.some((n) => n.accent) && !d.untimed && !d.goal.improv && !d.goal.stage && !d.listen ? [{ d, level: gradedLevelOf(d) }] : [];
  } catch {
    return [];
  }
})));
const KEYS = ALL.filter((x) => !/^[gbd]-/.test(String(x.d.spec.family)));

describe('what the flag on every chord\'s top note says', () => {
  const d = D('chart~lv:two-five-one~rootless-a~whole~comp');
  it('it leads: the staff has its direction and no accent sign, and the words name the top voice', () => {
    expect([d.notes.some((n) => n.accent), topLeads(d)]).toEqual([true, true]);
    expect(drillPiece(d).piece.notes.some((n) => n.accent)).toBe(false);
    expect(topDirection(d)?.en).toBe('Bring out the top voice');
    const m = analyzeTake(d, 72, play(d, 72, flat));
    expect(missWhy(m).en).toMatch(/^Top voice as loud as the rest \(velocity 70\); aim 15 louder/);
    expect(missWhy(analyzeTake(d, 72, play(d, 72, (n) => (n.accent ? 64 : 70)))).en).toMatch(/^Top voice 6 softer than the rest; aim 15 louder/);
    expect(missWhy(m).he).toMatch(/^הקול העליון/);
    // (its amount is what it was: 14 are not enough, 16 are)
    const lead = (by: number) => analyzeTake(d, 72, play(d, 72, (n) => (n.accent ? 70 + by : 70))).verdict;
    expect([lead(14) === 'clean', lead(16)]).toEqual([false, 'clean']);
  });
  it('the flagged note is the highest one, in an open voicing too', () => {
    for (const { d: x } of KEYS.filter((k) => String(k.d.spec.kind).startsWith('chart~'))) {
      const by = new Map<string, Drill['notes']>();
      for (const n of x.notes) by.set(`${n.beat}|${n.chordId ?? n.pitch}|${n.hand}`, [...(by.get(`${n.beat}|${n.chordId ?? n.pitch}|${n.hand}`) ?? []), n]);
      for (const g of by.values()) if (g.some((n) => n.accent)) expect(g.find((n) => n.accent)!.pitch, x.title.en).toBe(Math.max(...g.map((n) => n.pitch)));
    }
  });
  it('no line of a take on such a drill speaks of accents, whatever is played', () => {
    const said = new Set<string>();
    for (const { d: x } of KEYS.filter((k) => topLeads(k.d)))
      for (const vel of [flat, (n: { accent?: boolean }) => (n.accent ? 60 : 90), (_: { accent?: boolean }, i: number) => 50 + ((i * 29) % 50)]) {
        const m = analyzeTake(x, 72, play(x, 72, vel));
        for (const t of JSON.stringify(m).match(/"[^"]*(?:Accents|הטעמות)[^"]*"/g) ?? []) said.add(`${x.spec.kind}: ${t}`);
      }
    expect([...said]).toEqual([]);
  }, 150_000);
  it('accents stay accents: a pattern on some notes, a rhythm, a drum; a voicing goal says so itself', () => {
    for (const f of ['k-rhythm', 'k-brazil', 'k-montuno', 'd-funk', 'd-diddles', 'b-slap', 'g-riff']) for (const { d: x } of ALL.filter((k) => k.d.spec.family === f)) expect([x.title.en, topLeads(x), leadMarks(x)]).toEqual([x.title.en, false, null]);
    for (const { d: x } of KEYS.filter((k) => k.d.goal.dynamics === 'voicing')) expect(topLeads(x)).toBe(false);
  });
  it('every generator that flags the top of a chord, piano and guitar: the direction is on the page, no demand is silent', () => {
    const silent: string[] = [];
    const fams = new Set<string>();
    for (const f of [...catalog(), ...guitarCatalog()])
      for (const l of f.levels)
        for (const x of l.specs) {
          let d: Drill;
          try {
            d = generate({ ...x, key: Array.isArray(l.keys) ? l.keys[0] : 0 } as DrillSpec);
          } catch {
            continue;
          }
          if (String(f.id).startsWith('d-')) continue;
          const by = new Map<string, boolean[]>();
          for (const n of d.notes) by.set(`${n.hand}${n.beat}`, [...(by.get(`${n.hand}${n.beat}`) ?? []), !!n.accent]);
          if (![...by.values()].some((g) => g.includes(true) && g.includes(false))) continue;
          fams.add(f.id);
          if (!topDirection(d)) silent.push(`${d.itemId}`);
        }
    expect(silent).toEqual([]);
    for (const f of ['k-dimcol', 'k-cadlib', 'voicings', 'k-harm', 'g-cmel']) expect(fams.has(f), f).toBe(true);
  }, 120_000);
  it('a sign on any note of a chord is the chord\'s: the staff no longer reads the first note alone', () => {
    const n = (midi: number, more: object = {}) => ({ midi, start: 4, dur: 1, bar: 1, hand: 'R', ...more }) as never;
    expect(onsetPerfOf([n(60), n(64), n(67, { accent: true, slur: 3 })])).toMatchObject({ accent: true, slur: 3 });
    expect(onsetPerfOf([n(60), n(64)]).accent).toBeUndefined();
    // (an ornament's written-out notes come later: none of theirs)
    expect(onsetPerfOf([n(60), { ...(n(62, { accent: true }) as object), start: 4.25 } as never]).accent).toBeUndefined();
  });
});

describe('Levels 0-3 and the level test: said, never counted', () => {
  it('a flat but right take is clean there, with the advice under it; from Level 4 in practice it is what it was', () => {
    const d = D('chart~lv:two-five-one~rootless-a~whole~comp');
    const p = play(d, 72, flat);
    for (const o of [{ level: 0 }, { level: 3 }, { level: 7, test: true }, { level: null, test: true }]) {
      const m = analyzeTake(d, 72, p, undefined, o);
      expect([JSON.stringify(o), m.verdict, takeWords(m).count]).toEqual([JSON.stringify(o), 'clean', TOP_ADVICE]);
      expect(TOP_ADVICE.en).toMatch(/top voice/);
    }
    expect(analyzeTake(d, 72, play(d, 72, (n) => (n.accent ? 95 : 70)), undefined, { level: 2 }).advice).toBeUndefined();
    // (a microphone does not hear which note of a chord is louder: nothing is said of it)
    expect(analyzeTake(d, 72, p, undefined, { level: 1, mic: true }).advice).toBeUndefined();
    for (const level of [4, 7, null]) expect(analyzeTake(d, 72, p, undefined, { level })).toEqual(analyzeTake(d, 72, p));
  });
  it('the sweep: no take is judged worse, at any level, in practice or in the test; only the drills with a leading voice change', () => {
    setGradeTier(-1);
    const bad: string[] = [];
    let better = 0;
    for (const { d, level } of KEYS.filter((_, i) => i % 3 === 0))
      for (const [name, vel, late] of [['flat', flat, () => 0], ['top a little', (n: { accent?: boolean }) => (n.accent ? 77 : 70), () => 0], ['flat and loose', flat, (i: number) => ((i * 37) % 60) - 30]] as const) {
        const p = play(d, 72, vel, late);
        const was = analyzeTake(d, 72, p);
        for (const o of [{ level }, { level, test: true }]) {
          const now = analyzeTake(d, 72, p, undefined, o);
          if (RANK[now.verdict] < RANK[was.verdict]) bad.push(`${d.itemId} ${name} ${JSON.stringify(o)}: ${was.verdict} -> ${now.verdict}`);
          if (RANK[now.verdict] > RANK[was.verdict]) better++;
          // (above Level 3 nothing but the leading voice, in the test, can have moved)
          if (now.verdict !== was.verdict && (level === null || level > 3) && !(o as { test?: boolean }).test) bad.push(`${d.itemId} ${name}: moved in practice at level ${level}`);
          if (now.verdict !== was.verdict && (level ?? 9) > 3 && !topLeads(d)) bad.push(`${d.itemId} ${name}: moved without a leading voice`);
        }
      }
    expect(bad).toEqual([]);
    expect(better).toBeGreaterThan(50);
  }, 150_000);
  it('an exercise whose aim is the voicing or the touch is as it was, in the test too; so is a variation that asks for it', () => {
    const own = KEYS.filter((k) => k.d.goal.dynamics === 'voicing');
    expect(own.length).toBeGreaterThan(5);
    for (const { d } of own) {
      const p = play(d, 72, flat);
      expect(analyzeTake(d, 72, p, undefined, { test: true }), d.title.en).toEqual(analyzeTake(d, 72, p));
    }
    const d = D('chart~lv:two-five-one~rootless-a~whole~comp');
    expect(topVoiceIsAdvice(d, { level: 1 })).toBe(true);
    expect(topVoiceIsAdvice({ ...d, goal: { ...d.goal, expr: [{ axis: 'balance', value: 'top' }] } }, { level: 1, test: true })).toBe(false);
  }, 60_000);
});
