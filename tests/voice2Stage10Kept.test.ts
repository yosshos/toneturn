// Review round 2 of SPEC-VOICE-2 stages 6/10a/10d ([[never-lose-progress]]): stage 10 put 2423/2424 between 202 and 203,
// 2425 between 204 and 1701, and 2411–2416 / 2421–2422 before 1101 / 201. A learner who passed or sang there before the
// release keeps those levels open; one who starts after the release follows the new order.
import { describe, expect, it } from 'vitest';
import { familyOfRef, ORDER_BEFORE_STAGE10, STAGE10_RELEASE_AT, VOICE2_BUILT_SINCE, VOICE_FAMILIES, voiceLevelUnlocked } from '../src/engine/voiceFamilies';
import { voiceDone, voiceKeptOpen, voicePlaced } from '../src/storage/drillStarts';
import { at36, daysRows, startsRows } from '../src/storage/testRows';
import { instOfFamily, levelTestRows } from '../src/ui/levelTestWrite';
import { mergeAxisRows } from '../src/storage/axisRows';
import { emptyProgress } from '../src/storage/progress';
import type { Progress } from '../src/storage/progress';

// relative to the one release constant (it is set to the deploy time at merge)
const BEFORE = new Date(Date.parse(STAGE10_RELEASE_AT) - 86400e3).toISOString();
const AFTER = new Date(Date.parse(STAGE10_RELEASE_AT) + 86400e3).toISOString();
type P = Pick<Progress, 'axisRows' | 'vocal'>;
const take = (level: number, at: string) => ({ level, at, itemId: `x${level}`, score: 0.9 });
const learner = (passed: number[], takes: { level: number; at: string }[], axisRows: P['axisRows'] = {}): P => ({ axisRows, vocal: { best: {}, passed, takes: takes.map((t) => take(t.level, t.at)) } as unknown as P['vocal'] });
const open = (p: P, ref: number) => {
  const f = familyOfRef(ref)!;
  return voiceLevelUnlocked(f, ref, voiceDone(f.id, p, undefined), voiceKeptOpen(p));
};

describe('stage 10 keeps what was open before its release', () => {
  it('the release time is the one the new levels are placed from', () => {
    for (const ref of [2411, 2412, 2413, 2414, 2415, 2416, 2421, 2422, 2423, 2424, 2425]) expect(parseInt(VOICE2_BUILT_SINCE[ref], 36) * 1000).toBe(Date.parse(STAGE10_RELEASE_AT));
    // the frozen orders are the shown orders without the stage 10 levels
    for (const [id, o] of Object.entries(ORDER_BEFORE_STAGE10)) {
      expect(familyOfRef(o[0])!.id).toBe(id);
      expect(familyOfRef(o[0])!.refs.filter((r) => r < 2400 || r > 2499)).toEqual(o);
    }
  });

  it('203 stays open for a learner who passed 201 and 202 before the release (2423 and 2424 not done)', () => {
    const p = learner([201, 202], [
      { level: 201, at: BEFORE },
      { level: 202, at: BEFORE },
    ]);
    expect(open(p, 203)).toBe(true);
    expect(open(p, 2423)).toBe(true); // the next new level, by 202 done
    expect(open(p, 204)).toBe(false); // 203 not passed yet
  });

  it('the same passes after the release follow the new order: 203 waits for 2424', () => {
    const p = learner([201, 202], [
      { level: 201, at: AFTER },
      { level: 202, at: AFTER },
    ]);
    expect(open(p, 203)).toBe(false);
  });

  it('a sticky pass record dated before the release counts (another device), one after it does not', () => {
    const rows = (at: number) => ({ 'ax:voice:store': { kind: 'store', passes: { harmony: [{ exerciseId: 'vocal:204', tier: 3, key: null, at }] } } }) as unknown as P['axisRows'];
    expect(open(learner([], [], rows(Date.parse(BEFORE))), 1701)).toBe(true);
    expect(open(learner([], [], rows(Date.parse(AFTER))), 1701)).toBe(false);
  });

  it('203 practised (a take of it) stays open, before or after the release', () => {
    expect(open(learner([], [{ level: 203, at: AFTER }]), 203)).toBe(true);
  });

  it('v-time: 1101 stays open once anything at or after it was sung or passed before the release; a new learner follows the planned order', () => {
    expect(open(learner([], [{ level: 1103, at: BEFORE }]), 1101)).toBe(true);
    expect(open(learner([1104], [{ level: 1104, at: BEFORE }]), 1101)).toBe(true);
    expect(open(learner([1101], [{ level: 1101, at: BEFORE }]), 1102)).toBe(true);
    expect(open(learner([], []), 1101)).toBe(false);
    expect(open(learner([], [{ level: 1103, at: AFTER }]), 1101)).toBe(false);
    // and 201 likewise
    expect(open(learner([], [{ level: 202, at: BEFORE }]), 201)).toBe(true);
    expect(open(learner([], []), 201)).toBe(false);
  });
});

// Review round 3 (B1): a level placed before the release counts as passed before it (placed opens the next level).
const placedOpen = (p: P, ref: number, legacy?: Record<string, number>) => {
  const f = familyOfRef(ref)!;
  return voiceLevelUnlocked(f, ref, voiceDone(f.id, p, legacy as never), voiceKeptOpen(p, legacy as never));
};
const v2Op = (family: string, next: number, at: string) => ({ 'ax:voice2:starts:4:2': { kind: 'starts', fams: { [family]: { ops: [[next, 0, at36(at)]] } } } }) as unknown as P['axisRows'];

describe('stage 10 keeps what placement opened before its release (B1)', () => {
  it('a v1 start (settings.drillStart) of 3 keeps 203 open; of 5 keeps 1701 open', () => {
    const none = learner([], []);
    expect(placedOpen(none, 203, { 'v-harmony': 3 })).toBe(true);
    expect(placedOpen(none, 204, { 'v-harmony': 3 })).toBe(false);
    expect(placedOpen(none, 1701, { 'v-harmony': 5 })).toBe(true);
    expect(placedOpen(none, 205, { 'v-harmony': 5 })).toBe(false);
    // without the v1 start nothing is kept
    expect(placedOpen(none, 203)).toBe(false);
  });

  it('a v2 op at shown 3 written before the release keeps 203 open; the same op after it follows the new order', () => {
    // shown 3 in the order before stage 10 = 201, 202 placed = v2 place 5 (2421, 2422, 201, 202 before it)
    expect(placedOpen(learner([], [], v2Op('v-harmony', 5, BEFORE)), 203)).toBe(true);
    const after = learner([], [], v2Op('v-harmony', 5, AFTER));
    expect(placedOpen(after, 203)).toBe(false); // waits for 2423, 2424
    expect(placedOpen(after, 2423)).toBe(true);
    // a test after the release past 2424 places 2423 and 2424, and 203 opens by the new order
    const past = learner([], [], v2Op('v-harmony', 7, AFTER));
    expect([...voicePlaced('v-harmony', past.axisRows, undefined)].sort((a, b) => a - b)).toEqual([201, 202, 2421, 2422, 2423, 2424]);
    expect(placedOpen(past, 203)).toBe(true);
    expect(placedOpen(past, 204)).toBe(false);
  });

  it('a placedlv record on or before the release day keeps the next level open; one after it does not', () => {
    const day = (iso: string) => Number(iso.slice(0, 10).replace(/-/g, ''));
    const lv = (d: number) => learner([], [], daysRows('placedlv', ['vocal:204'], d) as unknown as P['axisRows']);
    expect(placedOpen(lv(day(BEFORE)), 1701)).toBe(true);
    expect(placedOpen(lv(day(STAGE10_RELEASE_AT)), 1701)).toBe(true);
    expect(placedOpen(lv(day(AFTER)), 1701)).toBe(false);
  });
});

// Review round 3 (S3): `vocal.takes` keeps the last 400, so a pass from before the release can lose its takes; the synced
// sticky pass record (ax:voice:store, written with its time) still dates it.
describe('a pre-release pass whose takes rolled out of the buffer (S3)', () => {
  it('the sticky pass record dated before the release keeps 203 open', () => {
    const store = { 'ax:voice:store': { kind: 'store', passes: { harmony: [{ exerciseId: 'vocal:202', tier: 3, key: null, at: Date.parse(BEFORE) }] } } } as unknown as P['axisRows'];
    // only takes after the release are left: vocal.passed alone no longer dates 202 before it
    const rolled = (rows: P['axisRows']) => learner([201, 202], [{ level: 202, at: AFTER }], rows);
    expect(open(rolled({}), 203)).toBe(false);
    expect(open(rolled(store), 203)).toBe(true);
  });
});

// Review round 4 (B1', S8), through the real level-test write.
describe('a level test after the release never closes what was open before it (B1\', S8)', () => {
  const R = Date.parse(STAGE10_RELEASE_AT);
  const at = (days: number) => new Date(R + days * 86400e3);
  const day = (d: Date) => d.toISOString().slice(0, 10);
  const openAll = (p: P, legacy: Record<string, number> | undefined, fam: string) => {
    const f = VOICE_FAMILIES.find((x) => x.id === fam)!;
    const done = voiceDone(fam, p, legacy as never);
    const kept = voiceKeptOpen(p, legacy as never);
    return f.refs.filter((r) => voiceLevelUnlocked(f, r, done, kept));
  };
  const test = (p: P, fam: string, shown: number, legacy: Record<string, number> | undefined, when: Date) =>
    levelTestRows({ ...emptyProgress(), ...p } as never, { course: 'voice', starts: { [fam]: shown }, runs: [], setup: { byMic: true }, lowerAreas: [], takes: 1, clean: 1 } as never, legacy as never, when, day(when)).axisRows as P['axisRows'];

  it('a v1 learner (v-harmony 3 or 5) tested after the release keeps 203 / 1701 open', () => {
    for (const [v1, shown, ref] of [[3, 5, 203], [3, 3, 203], [5, 7, 1701], [5, 9, 1701]] as const) {
      const legacy = { 'v-harmony': v1 };
      const v1Rows = startsRows({ 'v-harmony': { next: v1, mode: 'max', at: at36(at(-3).toISOString()) } } as never, instOfFamily, legacy as never) as unknown as P['axisRows'];
      const p0 = learner([], [], v1Rows);
      const before = openAll(p0, legacy, 'v-harmony');
      expect(before, `${v1}`).toContain(ref);
      const p1 = learner([], [], test(p0, 'v-harmony', shown, legacy, at(1)));
      const after = openAll(p1, legacy, 'v-harmony');
      expect(before.filter((r) => !after.includes(r)), `v1 ${v1} test ${shown}`).toEqual([]);
    }
  });

  it('a post-release test freezes the pre-release opens, so a later lowering set (compacting the old ops) closes none of them, 201 included', () => {
    const v2 = (ops: [number, 0 | 1, string][]) => ({ 'ax:voice2:starts:4:2': { kind: 'starts', fams: { 'v-harmony': { ops } } } }) as unknown as P['axisRows'];
    const pre = learner([], [], v2([[5, 0, at36(at(-2).toISOString())]]));
    const before = openAll(pre, undefined, 'v-harmony');
    expect(before).toEqual(expect.arrayContaining([201, 202, 203]));
    // the test after the release (it writes the freeze), then a lowering `set 1` after it
    const tested = test(pre, 'v-harmony', 5, undefined, at(1));
    const lowered = learner([], [], mergeAxisRows(tested as never, v2([[1, 1, at36(at(2).toISOString())]]) as never) as P['axisRows']);
    const after = openAll(lowered, undefined, 'v-harmony');
    expect(before.filter((r) => !after.includes(r))).toEqual([]);
    // without the freeze the same lowering closes them (why it is written)
    const bare = learner([], [], mergeAxisRows(pre as never, v2([[1, 1, at36(at(2).toISOString())]]) as never) as P['axisRows']);
    expect(openAll(bare, undefined, 'v-harmony')).not.toContain(201);
  });

  it('a learner with nothing before the release gets no freeze (the new order holds)', () => {
    const rows = test(learner([], []), 'v-harmony', 3, undefined, at(1));
    expect(Object.keys(rows ?? {}).some((k) => k.startsWith('ax:all:voiceopen'))).toBe(false);
  });
});

// Review round 5 (N7): a level placed before the release stays open itself, even where no freeze was written.
describe('a pre-release placed level stays open when a stale device writes a v2 op (N7)', () => {
  it('v1 v-time 5, then another device (without the v1 rows) writes max 1 after the release: nothing closes, 1104 included', () => {
    const R = Date.parse(STAGE10_RELEASE_AT);
    const legacy = { 'v-time': 5 };
    const v1Rows = startsRows({ 'v-time': { next: 5, mode: 'max', at: at36(new Date(R - 3 * 86400e3).toISOString()) } } as never, instOfFamily, legacy as never) as unknown as P['axisRows'];
    const stale = { 'ax:voice2:starts:4:1': { kind: 'starts', fams: { 'v-time': { ops: [[1, 0, at36(new Date(R + 86400e3).toISOString())]] } } } } as unknown as P['axisRows'];
    const f = VOICE_FAMILIES.find((x) => x.id === 'v-time')!;
    const openAll = (p: P) => f.refs.filter((r) => voiceLevelUnlocked(f, r, voiceDone('v-time', p, legacy as never), voiceKeptOpen(p, legacy as never)));
    const before = openAll(learner([], [], v1Rows));
    expect(before).toContain(1104);
    const after = openAll(learner([], [], mergeAxisRows(v1Rows as never, stale as never) as P['axisRows']));
    expect(before.filter((r) => !after.includes(r))).toEqual([]);
  });
});
