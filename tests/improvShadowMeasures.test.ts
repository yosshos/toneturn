// B2 / B3 (docs/REVIEW-IMPROV-LADDER-2026-12-13.md §3.1, §3.2, §6): the shadow measures on takes built beat by beat.
// SHADOW (owner: until the 2027-01-08 review): shown in the debrief and logged, never a factor, never a pass rule.
import { describe, expect, it, beforeEach } from 'vitest';
import { STAGE_LIMITS, levelRow, npbTarget, measureStage, stageFactors, shadowShown, stageShadowRecord, SHADOW_LEGEND, type StageGoal } from '../src/engine/improv/stageMeasure';
import { loadStageShadow, logStageShadow } from '../src/storage/stageShadow';
import type { PlayedNote } from '../src/engine/drills/types';

const C = { at: 0, beats: 16, root: 0, pcs: [0, 2, 4, 5, 7, 9, 11], cts: [0, 4, 7, 11], sym: 'Cmaj7', mode: 'ionian' };
const goal = (o: Partial<StageGoal> = {}): StageGoal => ({ code: 't', level: 3, checks: [], feel: 'straight', minPerBar: 2, windows: [[0, 16]], scales: [C], chorusBeats: 16, choruses: 1, ...o });
/** Notes at the given beats (a note a beat long unless told), on the click at `bpm`. */
const take = (beats: number[], bpm = 100, len = 0.3): PlayedNote[] => beats.map((b, i) => ({ pitch: 72 + (i % 3), on: (b * 60000) / bpm, off: ((b + len) * 60000) / bpm, vel: 70 }));
const range = (a: number, z: number, step = 1) => Array.from({ length: Math.ceil((z - a) / step - 1e-9) }, (_, i) => a + i * step);
const item = (m: ReturnType<typeof measureStage>, id: string) => m.shadow.find((s) => s.id === id);

describe('the table of §3.2', () => {
  it('has the nine rows of the review, npb never falling and the bar floor never falling', () => {
    expect(STAGE_LIMITS.byLevel.map((r) => [r.npb, r.eighth, r.gap, r.minPerBar])).toEqual([
      [0.25, null, 8, 1], [0.5, null, 4, 2], [0.75, null, 3, 3], [1.0, null, 2, 4], [1.25, 0.25, 2, 4], [1.5, 0.35, 2, 5], [1.5, 0.45, 1.5, 6], [1.6, 0.5, 1.5, 6], [1.75, 0.55, 1.5, 7],
    ]);
    for (let L = 1; L <= 8; L++) {
      expect(levelRow(L).npb).toBeGreaterThanOrEqual(levelRow(L - 1).npb);
      expect(levelRow(L).minPerBar).toBeGreaterThanOrEqual(levelRow(L - 1).minPerBar);
      expect(levelRow(L).gap).toBeLessThanOrEqual(levelRow(L - 1).gap);
    }
  });
  it('the tempo relief: above ♩180 the npb target is scaled by 180/♩, never under 1.25, never raised', () => {
    expect(npbTarget(8, 120)).toEqual({ target: 1.75, eased: false });
    expect(npbTarget(8, 180)).toEqual({ target: 1.75, eased: false });
    expect(npbTarget(8, 200)).toEqual({ target: 1.58, eased: true });
    expect(npbTarget(8, 240).target).toBe(1.31);
    expect(npbTarget(8, 400)).toEqual({ target: 1.25, eased: true });
    // a row already at or under the floor is not raised by the relief
    expect(npbTarget(3, 300).target).toBe(1);
    expect(npbTarget(3, 300).eased).toBe(false);
    expect(npbTarget(0, 300).target).toBe(0.25);
  });
});

describe('notes a beat (npb)', () => {
  it('counts onsets of the line over the beats of the windows', () => {
    const m = measureStage(goal(), 100, take(range(0, 16)));
    expect(m.npb).toBe(1);
    expect(item(m, 'npb')).toMatchObject({ value: 1, target: 1, ok: true });
    expect(measureStage(goal(), 100, take(range(0, 16, 0.5))).npb).toBe(2);
  });
  it('a level 8 stage asks 1.75: quarters fall short, eighths meet it, and above ♩180 the target eases', () => {
    const g = goal({ level: 8 });
    expect(item(measureStage(g, 100, take(range(0, 16))), 'npb')).toMatchObject({ value: 1, target: 1.75, ok: false });
    expect(item(measureStage(g, 100, take(range(0, 16, 0.5))), 'npb')?.ok).toBe(true);
    // 1.6 a beat: short at ♩100, met at ♩200 (target 1.58, eased)
    const dense = [...range(0, 16), ...range(0, 16).filter((b) => b % 3 !== 0).map((b) => b + 0.5)];
    const at100 = item(measureStage(g, 100, take(dense, 100)), 'npb')!;
    const at200 = item(measureStage(g, 200, take(dense, 200)), 'npb')!;
    expect(at100.ok).toBe(dense.length / 16 >= 1.75);
    expect(dense.length / 16).toBeGreaterThanOrEqual(1.58);
    expect(at200).toMatchObject({ target: 1.58, ok: true, eased: true });
    expect(at100.eased).toBeUndefined();
  });
  it('an allowed rest bar (rest-bar card) is not counted in the beats', () => {
    // bar 2 silent after a phrase: 12 beats of 16 count
    const beats = [...range(0, 4), ...range(8, 16)];
    const withRest = measureStage(goal({ restBars: true, level: 2 }), 100, take(beats));
    const without = measureStage(goal({ level: 2 }), 100, take(beats));
    expect(withRest.npb).toBe(1);
    expect(without.npb).toBe(0.75);
  });
  it('the play / rest stage (0a) has its own pattern: no density measure', () => {
    const m = measureStage(goal({ level: 0, checks: ['playRest'] }), 100, take(range(0, 8)));
    expect(m.shadow).toEqual([]);
  });
  it('an empty take measures nothing (the real factor already says so)', () => {
    const m = measureStage(goal(), 100, []);
    expect(m.shadow).toEqual([]);
    expect(m.npb).toBeNull();
  });
});

describe('eighth share', () => {
  it('quarters have none, a line of eighths is half, straight onsets within 0.35–0.65 count', () => {
    expect(measureStage(goal({ level: 4 }), 100, take(range(0, 16))).eighthShare).toBe(0);
    expect(measureStage(goal({ level: 4 }), 100, take(range(0, 16, 0.5))).eighthShare).toBe(0.5);
    expect(measureStage(goal({ level: 4 }), 100, take(range(0, 16).map((b) => b + 0.4))).eighthShare).toBe(1);
    expect(measureStage(goal({ level: 4 }), 100, take(range(0, 16).map((b) => b + 0.3))).eighthShare).toBe(0);
    expect(measureStage(goal({ level: 4 }), 100, take(range(0, 16).map((b) => b + 0.7))).eighthShare).toBe(0);
  });
  it('swung eighths are straightened first (2:1 off-beats count)', () => {
    const swung = range(0, 16).flatMap((b) => [b, b + 2 / 3]);
    expect(measureStage(goal({ level: 4, feel: 'swing' }), 100, take(swung)).eighthShare).toBe(0.5);
  });
  it('is asked from L4 (25 %) and rises: L5 35 %, L6 45 %, L7 50 %, L8 55 %; not at L0–L3', () => {
    const sparse = take(range(0, 16));
    for (const L of [0, 1, 2, 3]) expect(item(measureStage(goal({ level: L }), 100, sparse), 'eighth')).toBeUndefined();
    for (const [L, need] of [[4, 0.25], [5, 0.35], [6, 0.45], [7, 0.5], [8, 0.55]] as const) expect(item(measureStage(goal({ level: L }), 100, sparse), 'eighth')).toMatchObject({ value: 0, target: need, ok: false });
    // a run with a third of its onsets off the beat meets L4 (25 %) but not L5 (35 %)
    const quarter = range(0, 16).flatMap((b, i) => (i % 2 === 0 ? [b, b + 0.5] : [b]));
    expect(item(measureStage(goal({ level: 4 }), 100, take(quarter)), 'eighth')?.ok).toBe(true);
    expect(item(measureStage(goal({ level: 5 }), 100, take(quarter)), 'eighth')?.ok).toBe(false);
  });
  it('needs 4 notes to say anything', () => {
    expect(measureStage(goal({ level: 5 }), 100, take([0, 1, 2])).eighthShare).toBeNull();
  });
});

describe('the longest gap', () => {
  it('is the longest silence against the level (L3: 2 beats), measured note end to next onset', () => {
    const beats = [...range(0, 4), 7.5, ...range(8, 16)];
    const m = measureStage(goal({ level: 3 }), 100, take(beats));
    expect(m.gapShadow).toBe(4.2);
    expect(item(m, 'gap')).toMatchObject({ value: 4.2, target: 2, ok: false });
    expect(item(measureStage(goal({ level: 0 }), 100, take(beats)), 'gap')?.ok).toBe(true);
  });
  it('an allowed rest bar is not a gap; two in a row are', () => {
    const phrase = [...range(0, 4), ...range(8, 16)];
    const m = measureStage(goal({ level: 2, restBars: true }), 100, take(phrase));
    expect(m.longestGap).toBeGreaterThan(4);
    expect(m.gapShadow).toBeLessThan(1);
    expect(item(m, 'gap')?.ok).toBe(true);
    const two = measureStage(goal({ level: 2, restBars: true }), 100, take([...range(0, 4), ...range(12, 16)]));
    expect(two.gapShadow).toBeGreaterThan(3);
  });
  it('the silence after the last note counts to the end of the window', () => {
    expect(measureStage(goal({ level: 3 }), 100, take(range(0, 8))).gapShadow).toBe(8.7);
  });
});

describe('bars under the level floor', () => {
  it('the raised minPerBar is shadow only: the stage keeps its own floor for the pass', () => {
    // 3 notes a bar: the stage floor (2) is met, the level 5 row (5) is not
    const beats = range(0, 16).filter((b) => b % 4 < 3);
    const g = goal({ level: 5, minPerBar: 2 });
    const m = measureStage(g, 100, take(beats));
    expect(m.thinBars).toBe(0);
    expect(m.thinShadow).toBe(4);
    expect(item(m, 'bars')).toMatchObject({ value: 4, target: 5, ok: false });
    expect(stageFactors(m, g, 100).filter((f) => /Gaps/.test(f.en))).toEqual([]);
    expect(stageFactors(m, g, 100).filter((f) => f.sev >= 1)).toEqual([]);
  });
  it('a stage floor above the table is kept (the shadow never asks for less than the pass)', () => {
    const m = measureStage(goal({ level: 1, minPerBar: 3 }), 100, take(range(0, 16).filter((b) => b % 4 < 2)));
    expect(item(m, 'bars')?.target).toBe(3);
  });
  it('rest bars are not thin bars', () => {
    const m = measureStage(goal({ level: 2, restBars: true, minPerBar: 2 }), 100, take([...range(0, 4), ...range(8, 16)]));
    expect(m.thinShadow).toBe(0);
  });
});

describe('B3: the swing ratio, lower bound 1.3, swing stages from L3', () => {
  const swung = (ratio: number) => range(0, 16).flatMap((b) => [b, b + ratio / (ratio + 1)]);
  it('a swing stage at L3+ without its own feel check asks 1.3 : 1 or more', () => {
    const g = goal({ level: 3, feel: 'swing' });
    expect(item(measureStage(g, 100, take(swung(2))), 'swing')).toMatchObject({ value: 2, target: 1.3, ok: true });
    expect(item(measureStage(g, 100, take(swung(1))), 'swing')).toMatchObject({ value: 1, target: 1.3, ok: false });
    expect(item(measureStage(g, 100, take(swung(1.3))), 'swing')?.ok).toBe(true);
  });
  it('no upper bound: very long-short eighths still pass', () => {
    expect(item(measureStage(goal({ level: 5, feel: 'swing' }), 100, take(swung(3.5))), 'swing')?.ok).toBe(true);
  });
  it('not before L3, not on a straight feel, and not where the stage already checks the feel (its own pass rule stays)', () => {
    expect(item(measureStage(goal({ level: 2, feel: 'swing' }), 100, take(swung(1))), 'swing')).toBeUndefined();
    expect(item(measureStage(goal({ level: 4, feel: 'straight' }), 100, take(swung(1))), 'swing')).toBeUndefined();
    expect(item(measureStage(goal({ level: 4, feel: 'swing', checks: ['feel'] }), 100, take(swung(1))), 'swing')).toBeUndefined();
  });
  it('needs 3 eighth pairs; a line of quarters says nothing', () => {
    expect(item(measureStage(goal({ level: 4, feel: 'swing' }), 100, take(range(0, 16))), 'swing')).toBeUndefined();
  });
  it('never a factor: straight eighths on a swing stage at L5 stay clean of the swing', () => {
    const g = goal({ level: 5, feel: 'swing' });
    const m = measureStage(g, 100, take(swung(1)));
    expect(m.swing).toBeLessThan(1.3);
    expect(stageFactors(m, g, 100).filter((f) => /eighths/i.test(f.en))).toEqual([]);
  });
});

describe('what the debrief says: measured, then target; one miss a line; never a zero', () => {
  const FSI = '⁨', PDI = '⁩', LRI = '⁦';
  const bdi = (x: string) => `${FSI}${x}${PDI}`;
  // Percents and "N+" carry no strong direction: they sit in LTR isolates so Hebrew reads 55% and 5+.
  const ltr = (x: string) => `${LRI}${x}${PDI}`;
  /** Eighths on every third beat (27 % of the onsets) at L8 (target 55 %), straight: a miss with a value. */
  const third = take(range(0, 16).flatMap((b, i) => (i % 3 === 0 ? [b, b + 0.5] : [b])));
  it('a miss reads measured then target, each figure in its own isolate in Hebrew', () => {
    const m = measureStage(goal({ level: 8 }), 100, third);
    const eighth = shadowShown(m, 100)!.lines.find((l) => l.id === 'eighth')!;
    // (the first line carries the fix; the eighth line may be second)
    const all = shadowShown({ ...m, shadow: m.shadow.filter((s) => s.id === 'eighth') }, 100)!.lines[0];
    expect(all.en).toBe('Eighths 27% · target 55% — Add eighth runs between beats');
    expect(all.he).toBe(`שמיניות: ${ltr('27%')}, יעד ${ltr('55%')} — הוסיפו ריצות שמיניות בין הפעמות`);
    expect(eighth.en).toMatch(/target 55%/);
    expect(all.he).not.toMatch(/מתוך/);
  });
  it('a measured zero says only the target and the fix: no "0%" in either language', () => {
    const m = measureStage(goal({ level: 8 }), 100, take(range(0, 16)));
    expect(item(m, 'eighth')?.value).toBe(0);
    const one = shadowShown({ ...m, shadow: m.shadow.filter((s) => s.id === 'eighth') }, 100)!.lines[0];
    expect(one.en).toBe('Target 55% eighths: add eighth runs between beats');
    expect(one.he).toBe(`יעד: ${ltr('55%')} שמיניות. הוסיפו ריצות שמיניות בין הפעמות`);
    for (const l of shadowShown(m, 100)!.lines) expect(l.en + l.he).not.toMatch(/(^|[^\d.])0%/);
  });
  it('a count of bars is a share of the bars played, never more than them', () => {
    // 3 notes a bar at L5 (target 5 a bar): every one of the 4 bars is thin: "4 of 4"
    const m = measureStage(goal({ level: 5, minPerBar: 2 }), 100, take(range(0, 16).filter((b) => b % 4 < 3)));
    const bars = item(m, 'bars')!;
    expect(bars).toMatchObject({ value: 4, of: 4, ok: false });
    // a rest bar the stage allows is not a bar played
    const rest = measureStage(goal({ level: 2, restBars: true }), 100, take([...range(0, 4), ...range(8, 16)]));
    expect(item(rest, 'bars')?.of).toBe(3);
    for (const st of [m, rest]) expect(item(st, 'bars')!.value).toBeLessThanOrEqual(item(st, 'bars')!.of!);
    const line = shadowShown({ ...m, shadow: m.shadow.filter((s) => s.id === 'bars') }, 100)!.lines[0];
    expect(line.en).toBe('Thin bars 4 of 4 · target 5+ notes a bar — Put more notes in every bar');
    expect(line.he).toBe(`תיבות דלילות: ${bdi('4')} מתוך ${bdi('4')}, יעד ${ltr('5+')} צלילים בתיבה — הכניסו יותר צלילים בכל תיבה`);
  });
  it('npb, gap and swing read measured then target; the eased tempo sits in an isolate', () => {
    const only = (m: ReturnType<typeof measureStage>, id: string, bpm = 100) => shadowShown({ ...m, shadow: m.shadow.filter((s) => s.id === id) }, bpm)!.lines[0];
    const npb = only(measureStage(goal({ level: 3 }), 100, take(range(0, 16, 2))), 'npb');
    expect(npb.en).toBe('Notes a beat 0.5 · target 1 — Fill more beats with eighths');
    expect(npb.he).toBe(`צלילים בפעמה: ${bdi('0.5')}, יעד ${bdi('1')} — מלאו יותר פעמות בשמיניות`);
    const eased = only(measureStage(goal({ level: 8 }), 200, take(range(0, 16), 200)), 'npb', 200);
    expect(eased.en).toBe('Notes a beat 1 · target 1.58 at ♩200 — Fill more beats with eighths');
    expect(eased.he).toContain(`${LRI}♩200${PDI}`);
    const gap = only(measureStage(goal({ level: 3 }), 100, take([...range(0, 4), 7.5, ...range(8, 16)])), 'gap');
    expect(gap.en).toBe('Longest gap 4.2 beats · target up to 2 — Keep the line going');
    expect(gap.he).toBe(`הפסקה ארוכה: ${bdi('4.2')} פעמות, יעד עד ${bdi('2')} — המשיכו את הקו`);
    const sw = only(measureStage(goal({ level: 4, feel: 'swing' }), 100, take(range(0, 16).flatMap((b) => [b, b + 0.5]))), 'swing');
    expect(sw.en).toBe('Swing 1 : 1 · target 1.3 : 1 or more — Play the eighths long–short');
    expect(sw.he).toContain(`${LRI}1 : 1${PDI}`);
    expect(sw.he).toContain(`${LRI}1.3 : 1${PDI}`);
  });
  it('each of the two worst misses has its own line, the first with the fix; none joined with a bullet; "all met" when none missed', () => {
    const m = measureStage(goal({ level: 8 }), 100, take(range(0, 16)));
    const shown = shadowShown(m, 100)!;
    expect(shown.met).toBe(false);
    expect(shown.lines).toHaveLength(2);
    expect(shown.lines[0].id).toBe('eighth');
    expect(shown.lines[0].en).toMatch(/add eighth runs/);
    expect(shown.lines[1].en).not.toMatch(/ — /);
    for (const l of shown.lines) expect(l.en + l.he).not.toMatch(/•|not yet|עדיין לא/);
    const ok = measureStage(goal({ level: 3 }), 100, take(range(0, 16, 0.5)));
    expect(shadowShown(ok, 100)).toEqual({ lines: [], met: true });
    expect(shadowShown(measureStage(goal(), 100, []), 100)).toBeNull();
    expect(SHADOW_LEGEND.en).toMatch(/not graded/);
    expect(SHADOW_LEGEND.he).toMatch(/לא משפיעה/);
  });
});

describe('the shadow log', () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    (globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) };
  });
  it('a record keeps the code, the tempo, the real verdict and each item against its target', () => {
    const g = goal({ level: 8, code: '8a' });
    const m = measureStage(g, 100, take(range(0, 16)));
    const r = stageShadowRecord(m, g, 100.4, 'clean', '2026-12-13T10:00:00Z')!;
    expect(r).toMatchObject({ code: '8a', level: 8, bpm: 100, verdict: 'clean', feel: 'straight' });
    expect(r.items.find((i) => i.id === 'npb')).toEqual({ id: 'npb', v: 1, t: 1.75, ok: false });
    expect(stageShadowRecord(measureStage(g, 100, []), g, 100, 'not', 'x')).toBeNull();
  });
  it('keeps the newest 300 on the device', () => {
    const g = goal({ level: 3 });
    const m = measureStage(g, 100, take(range(0, 16)));
    for (let i = 0; i < 305; i++) logStageShadow(stageShadowRecord(m, g, 100, 'clean', String(i)));
    const all = loadStageShadow();
    expect(all).toHaveLength(300);
    expect(all[299].at).toBe('304');
    logStageShadow(null);
    expect(loadStageShadow()).toHaveLength(300);
  });
});

describe('the server row: the shadow items travel in the stage take\'s detail (toneturn_take_details, `d.ss`), no migration', () => {
  it('a stage take carries ss with each item and its target; a take of another drill does not; the row stays within the size cap', async () => {
    const { STAGES } = await import('../src/engine/improv/stageLadder');
    const { genImprovStage } = await import('../src/engine/improv/stageGen');
    const { analyzeTake } = await import('../src/engine/drills/analyze');
    const { drillDetailOf, DETAIL_MAX_CHARS } = await import('../src/engine/takeDetail');
    await import('../src/engine/topics');
    const i = STAGES.findIndex((s) => s.code === '5a');
    const d = genImprovStage({ family: 'k-istage', kind: 'is-stage', key: 0, hands: 'RL', option: i, swing: true });
    const bpm = d.startBpm;
    const g = d.goal.stage!;
    const line: PlayedNote[] = [];
    for (let b = 0; b < d.beats; b++) line.push({ pitch: 72, on: (b * 60000) / bpm, off: ((b + 0.4) * 60000) / bpm, vel: 70 });
    const m = analyzeTake(d, bpm, line);
    const row = drillDetailOf(d, m, line, { bpm, at: '2026-12-13T10:00:00Z' })!;
    const ss = row.d.ss as { code: string; level: number; feel: string; items: { id: string; v: number; t: number; ok: boolean; of?: number }[] };
    expect(ss.code).toBe('5a');
    expect(ss.level).toBe(g.level);
    expect(ss.items.map((x) => x.id)).toEqual(expect.arrayContaining(['npb', 'eighth', 'gap', 'bars']));
    expect(ss.items.find((x) => x.id === 'bars')!.of).toBeGreaterThan(0);
    expect(JSON.stringify(row.d).length).toBeLessThan(DETAIL_MAX_CHARS);
    // the row's own verdict is the real one (the shadow never moves it)
    expect(row.verdict).toBe(m.verdict);
    // a drill that is not a stage take: no ss
    const plain = { ...d, goal: { ...d.goal, stage: undefined } };
    expect(drillDetailOf(plain, { ...m, stage: undefined }, line, { bpm })!.d.ss).toBeUndefined();
  });
});
