// Owner report 2026-12-22: "Today's lick on the blues" (stage v2) was judged "Rule broken: Today's lick (0/1)" twice; no lick
// was ever named, on screen or to the grader, so no take could pass. The drill names the lick, the brief draws it, the
// grader reads the same field: practice and the level test through one function.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { generate } from '../src/engine/drills/generate';
import { analyzeTake, improvChecks } from '../src/engine/drills/analyze';
import { lhCompTake, stageSpecOf, withLickPool } from '../src/engine/improv/stageGen';
import { STAGES } from '../src/engine/improv/stageLadder';
import { lickPlaces, todayLickView, TODAY_CARD } from '../src/engine/improv/namedLick';
import { TODAY_HOLD_MS, withTodayLick, type TodayHold } from '../src/engine/improv/todayLick';
import { probeLickIds, stageProbeDrill } from '../src/engine/improv/testProbe';
import { NO_LH_LEARNER } from '../src/engine/improv/lhRung';
import { lickBeats, lickById, LICKS } from '../src/engine/licks';
import { lickTierOf } from '../src/engine/known';
import type { Drill, PlayedNote } from '../src/engine/drills/types';
import { perfectLine, played } from './helpers/stagePerfect';

const TODAY = STAGES.map((s, i) => ({ s, i })).filter(({ s }) => s.cards.includes(TODAY_CARD));
const stage = (i: number, key: number) => generate({ ...stageSpecOf(i, false), key });
/** The two ways a take of a stage is made: practice (DrillRun withPool) and the level test (stageProbeDrill). */
const practice = (i: number, key: number) => withTodayLick(withLickPool(stage(i, key), []));
const probe = (i: number, key: number, up = false) => stageProbeDrill(stage(i, key), { rule: up ? null : 'target-3', first: false, up, licks: probeLickIds(STAGES[i].level) });
const card = (d: Drill, line: ReturnType<typeof perfectLine>) => improvChecks(d, d.startBpm, played(d, line)).find((c) => c.card === TODAY_CARD);

describe("Today's lick names one lick, and a take with it passes", () => {
  it('two stages carry the card: v2 (level 2) and v3 (level 3)', () => expect(TODAY.map((x) => x.s.code)).toEqual(['v2', 'v3']));
  for (const { s, i } of TODAY)
    for (const [name, make] of [['practice', practice], ['the level test', probe], ['its confirmation', (a: number, b: number) => probe(a, b, true)]] as const)
      it(`${s.code}, ${name}: in all 12 keys the take is clean with the lick and names the lick without it`, () => {
        for (let key = 0; key < 12; key++) {
          const d = make(i, key);
          const v = todayLickView(d)!;
          expect(v, `${s.code}@${key}`).not.toBeNull();
          expect(v.lick.id).toBe(d.goal.improv!.today);
          expect(v.bars.length).toBeGreaterThan(0);
          // drawn where the take listens: above the comping hand
          expect(Math.min(...v.drill.notes.map((n) => n.pitch))).toBeGreaterThanOrEqual(d.freeAbove ?? 0);
          expect(lickTierOf(v.lick.id) ?? v.lick.level).toBeLessThanOrEqual(s.level);
          const m = analyzeTake(d, d.startBpm, played(d, perfectLine(d)));
          expect(`${m.verdict}: ${m.why.en}`, `${s.code}@${key} ${v.lick.id}`).toMatch(/^clean/);
          const without = analyzeTake(d, d.startBpm, played(d, perfectLine(d, { lick: false })));
          expect(without.verdict).toBe('not');
          expect(without.why.en).toBe("Rule broken: Today's lick (0/1)");
        }
      });
  it('every lick a stage may name can be met on it, wherever the brief says it fits', () => {
    for (const { s, i } of TODAY) {
      const d0 = stage(i, 5);
      const fits = LICKS.filter((l) => !l.cell && (lickTierOf(l.id) ?? l.level) <= s.level && lickPlaces(l, d0).length);
      expect(fits.length, s.code).toBeGreaterThan(3);
      for (const l of fits) {
        const d = { ...d0, goal: { ...d0.goal, improv: { ...d0.goal.improv!, today: l.id } } };
        expect(card(d, perfectLine(d)), `${s.code} ${l.id}`).toMatchObject({ ok: 1, total: 1, pass: true });
        const m = analyzeTake(d, d.startBpm, played(d, perfectLine(d)));
        expect(`${m.verdict}: ${m.why.en}`, `${s.code} ${l.id}`).toMatch(/^clean/);
      }
    }
  });
});

describe('the named lick played as it is written (played run, 2026-12-23)', () => {
  /** The lick alone in its own bars, exactly as drawn, its long notes held; an ordinary line of chord tones in the other bars. */
  const asWritten = (d: Drill, bar: number, feel: 'even' | 'swung'): PlayedNote[] => {
    const v = todayLickView(d)!;
    const meter = d.meter || 4;
    const at = (bar - 1) * meter;
    const line = [
      ...perfectLine(d, { lick: false }).filter((n) => n.beat < at - 1e-6 || n.beat >= at + lickBeats(v.lick) - 1e-6),
      ...v.drill.notes.map((n) => ({ beat: at + n.beat, dur: n.dur * 0.95, pitch: n.pitch })),
    ].sort((a, b) => a.beat - b.beat);
    return played({ ...d, spec: { ...d.spec, swing: feel === 'swung' } }, line);
  };
  for (const { s, i } of TODAY)
    it(`${s.code}: every lick the stage can name, from every bar the brief names, even and swung, passes the take`, () => {
      const bad: string[] = [];
      let n = 0;
      for (let key = 0; key < 12; key++) {
        const d0 = stage(i, key);
        for (const l of LICKS.filter((x) => !x.cell && (lickTierOf(x.id) ?? x.level) <= s.level && lickPlaces(x, d0).length)) {
          const d = { ...d0, goal: { ...d0.goal, improv: { ...d0.goal.improv!, today: l.id } } };
          for (const bar of todayLickView(d)!.bars)
            for (const feel of ['even', 'swung'] as const) {
              n++;
              const m = analyzeTake(d, d.startBpm, asWritten(d, bar, feel));
              if (m.verdict !== 'clean') bad.push(`${s.code} key ${key} ${l.id} bar ${bar} ${feel}: ${m.verdict}, ${m.why.en}`);
            }
        }
      }
      if (process.env.LICK_PRINT) console.log(`${s.code}: ${n} takes, ${bad.length} not clean\n${bad.slice(0, 25).join('\n')}`);
      expect(n).toBeGreaterThan(100);
      expect(bad).toEqual([]);
    });
  it('the rule holds everywhere else: a bar outside the lick with one note, or the lick stopped before its last bar', () => {
    const { i } = TODAY[0];
    const d = withTodayLick(stage(i, 0));
    const v = todayLickView(d)!;
    const at = (v.bars[0] - 1) * 4;
    const notes = asWritten(d, v.bars[0], 'even');
    const ms = 60000 / d.startBpm;
    const outside = at >= 4 ? at - 4 : at + lickBeats(v.lick);
    const thin = notes.filter((n) => !(n.on > outside * ms + 1 && n.on < (outside + 4) * ms - 1));
    expect(analyzeTake(d, d.startBpm, thin).stage!.thinAt).toEqual([outside / 4 + 1]);
    // the lick without its last bar: that bar is empty, and the rule says so
    const last = at + (Math.ceil(lickBeats(v.lick) / 4) - 1) * 4;
    const cut = notes.filter((n) => !(n.on > last * ms - 60 && n.on < (last + 4) * ms - 60));
    expect(analyzeTake(d, d.startBpm, cut).stage!.thinAt).toContain(last / 4 + 1);
  });
});

describe('which lick', () => {
  const i = TODAY[0].i;
  it('a lick due for review leads; the next takes of the session keep it; after a break the need order picks again', () => {
    const hold: TodayHold = new Map();
    const d = stage(i, 0);
    const pool = LICKS.filter((l) => !l.cell && l.level <= 2 && lickPlaces(l, d).length);
    const due = pool[pool.length - 1];
    const t0 = Date.parse('2026-12-22T20:00:00Z');
    const book = { review: { [due.id]: { due: '2026-12-20', box: 0 } } } as never;
    const first = withTodayLick(d, { own: [due.id], book, hold, now: t0 }).goal.improv!.today;
    // the book moved on (the review was done), the item keeps its lick
    const again = withTodayLick(d, { own: [], hold, now: t0 + 60_000 }).goal.improv!.today;
    expect(again).toBe(first);
    expect(withTodayLick(d, { own: [], hold: new Map(), now: t0 }).goal.improv!.today).toBe(withTodayLick(d, { own: [], hold, now: t0 + 60_000 + TODAY_HOLD_MS }).goal.improv!.today);
  });
  it('with no lick that fits, the card is not asked at all', () => {
    const d = stage(i, 0);
    const bare = { ...d, goal: { ...d.goal, stage: { ...d.goal.stage!, level: 0 } } };
    const t = withTodayLick(bare);
    expect(t.goal.improv!.cards).toEqual(d.goal.improv!.cards.filter((c) => c !== TODAY_CARD));
    expect(t.goal.improv!.today).toBeUndefined();
    expect(todayLickView(t)).toBeNull();
  });
  it('the comping hand of the take (lhCompTake) keeps the lick; other stages are left as they are', () => {
    const d = practice(i, 3);
    expect(lhCompTake(d, NO_LH_LEARNER, { kind: 'test', mic: true }).goal.improv!.today).toBe(d.goal.improv!.today);
    const plain = stage(0, 0);
    expect(withTodayLick(plain)).toBe(plain);
    expect(lickById(d.goal.improv!.today!)).toBeDefined();
  });
});
