// Acceptance run 2026-12-07 (tempo.spec / feedback.spec), replayed on the REAL ladder (keySessionLadder), the REAL coach
// (coachStart / coachTake / coachAfter) and the REAL grader (analyzeTake) — played notes, not fabricated metrics:
// - L-150: sixteen clean takes in a key session must climb: every clean take on the speed stage rises at least one
//   metronome mark (sized by its quality) unless a declared hold applies (the target reached: the click thins; the top mark).
// - L-134: one hand played cleanly where both were asked is another exercise, not a miss: the tempo never drops.
import { beforeEach, describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families, itemTargetBpm } from '../src/engine/drills/plan';
import { isExprId } from '../src/engine/drills/expr';
import { coachAfter, coachStart, coachTake, type CoachState, type CoachTake } from '../src/engine/drills/coach';
import { applyTake, newItem } from '../src/engine/drills/ladder';
import { withStageTake } from '../src/engine/drills/rubato';
import { analyzeTake, expTimeMs, setGradeTier } from '../src/engine/drills/analyze';
import { DEFAULT_DRILL_SETTINGS, type Drill, type ItemState, type PlayedNote, type TakeMetrics } from '../src/engine/drills/types';
import { keySessionLadder, MAELZEL, subDrill } from '../src/engine/drills/stages';
import { missGrade, noTempoPenalty, tempoStep } from '../src/engine/drills/tempoRule';
import type { FamilyDef } from '../src/engine/drills/generate';

const fams = families('piano');
// one instant in every time zone (08:00 in Israel, where the acceptance run was replayed): a local-time parse gave
// another session path under TZ=UTC (a 4-octave ♩92 take where the looser player's 5.4 % RH unevenness is "almost")
const T0 = Date.parse('2026-12-07T06:00:00Z');

/** Every written note at the click ♩ plus `off(beat index)` ms — both hands together at a beat (MIDI). `hands` keeps only those. */
function played(d: Drill, bpm: number, off: (k: number) => number = () => 0, hands?: string[]): PlayedNote[] {
  const beats = [...new Set(d.notes.map((n) => Math.round(n.beat * 1e4)))].sort((a, b) => a - b);
  return d.notes
    .filter((n) => !hands || hands.includes(n.hand ?? 'R'))
    .map((n) => {
      const on = expTimeMs(d, n.beat, bpm) + off(beats.indexOf(Math.round(n.beat * 1e4)));
      return { pitch: n.pitch, on, off: on + (n.dur * 60000) / bpm - 20, vel: 72 };
    });
}
const graded = (t: CoachTake): { d: Drill; bpm: number } => ({ d: t.play ? subDrill(t.drill, t.play.per) : t.drill, bpm: t.play?.bpm ?? t.bpm });
const cleanFree = (t: CoachTake): TakeMetrics => ({ verdict: 'clean', bpm: t.bpm, nps: t.nps ?? 0, accuracy: 1, wrong: 0, missing: 0, timingMean: 0, timingSD: null, hesitations: 0, why: { en: '', he: '' } }) as unknown as TakeMetrics;

const precise = (k: number) => [2, -1, 3, -2, 1, -3, 2, 0][k % 8];
/** Below this speed the looser player's fixed scatter is still under the grader's 5 % unevenness line. */
const LOOSER_OK_NPS = 2.8;
const looser = (k: number) => [9, -7, 11, -10, 6, -9, 10, -8][k % 8];

type Row = { n: number; code: string; kind: string; item: string; bpm: number; nps: number; v: string; q: number; line: string; thin: string; oneHand: boolean };
export function replaySession(player: (n: number, t: CoachTake) => PlayedNote[] | null, max = 16, items0: Record<string, ItemState> = {}): Row[] {
  setGradeTier(-1);
  const items: Record<string, ItemState> = { ...items0 };
  const fam = keySessionLadder(fams, 0, 'major', 1, items, { instrument: 'piano', now: T0 }) as FamilyDef;
  let now = T0;
  let c: CoachState = coachStart(fam, items, 'fifths-up', now, { noProbe: true, minutes: 30 });
  const rows: Row[] = [];
  for (let n = 0; n < max; n++) {
    const t = coachTake(fam, c, items, 'fifths-up', () => true);
    const { d: gd, bpm } = graded(t);
    const p = t.stage === 'free' ? null : player(n, t);
    const m = p ? { ...analyzeTake(gd, bpm, p), nps: t.nps ?? 0 } : cleanFree(t);
    const d = t.drill;
    const s0 = items[d.itemId] ?? newItem(d);
    items[d.itemId] = t.stage === 'free' ? withStageTake(s0, 'free', m) : applyTake(s0, m, t.bpm, new Date(now).toISOString(), DEFAULT_DRILL_SETTINGS, { targetBpm: itemTargetBpm(d) }).state;
    now += 25_000;
    const nx = coachAfter(fam, c, t, m, items, 'fifths-up', now, () => true);
    for (const x of nx.items ?? []) items[x.itemId] = { ...(items[x.itemId] ?? x), stages: x.stages } as ItemState;
    rows.push({ n, code: t.stageInfo?.code ?? '', kind: t.stageInfo?.kind ?? '', item: d.itemId, bpm: t.stage === 'free' ? 0 : bpm, nps: t.nps ?? 0, v: m.verdict, q: m.verdict === 'clean' ? tempoStep(m, { drill: gd }).q : 0, line: nx.line.en, thin: t.thin ?? 'all', oneHand: !!m.oneHand });
    c = nx.state;
    if (nx.end) break;
  }
  return rows;
}
const traceOf = (rows: Row[]) => rows.map((r) => `#${r.n} ${r.code}/${r.kind} ${r.item.replace('scales:scale:0:', '')}@${r.bpm} nps=${r.nps.toFixed(2)} ${r.v} q=${r.q} thin=${r.thin} oneHand=${r.oneHand} "${r.line}"`).join('\n');
const player = (n: number, t: CoachTake) => played(graded(t).d, graded(t).bpm, n % 2 ? looser : precise);

beforeEach(() => setGradeTier(-1));

describe('L-150: sixteen clean takes in a key session climb', () => {
  it('both players are clean on the real grader (hands together, a looser and a tight scatter)', () => {
    // 24 takes: the expression takes (not judged here) and the fast looser takes take up part of the run, so more takes keep >8 judged
    const rows = replaySession(player, 24);
    // (an expression combination (`:x-` id, which replaced the old dynamics lens `:lens-`) asks for another touch: this player
    //  keeps one velocity, so such a take is not its business here)
    // (since owner Q12 a precise take rounds up to the next mark, so 16 takes reach 3+ notes a second, where the looser
    //  player's fixed millisecond scatter is honestly not clean any more: judge the grader below that speed)
    // (the looser player's RH unevenness grows with speed, 5.2 % at 2.93 notes a second and 5.4 % at 3.07 (aim under 5 %), so
    //  its scatter alone crosses the line at about 2.84: the cut is 2.8, not 3. The grader's 5 % line is unchanged.)
    const timed = rows.filter((r) => r.bpm > 0 && !isExprId(r.item) && r.nps < LOOSER_OK_NPS);
    expect(timed.length).toBeGreaterThan(8);
    expect(timed.filter((r) => r.v !== 'clean').map((r) => `#${r.n} ${r.item}@${r.bpm} ${r.v}`), traceOf(rows)).toEqual([]);
  });
  it('every clean take on the speed stage is followed by a faster take of the same item, unless a declared hold applies', () => {
    const rows = replaySession(player, 16);
    const trace = traceOf(rows);
    const bad: string[] = [];
    let rises = 0;
    for (let i = 1; i < rows.length; i++) {
      const a = rows[i - 1];
      const b = rows[i];
      if (a.v === 'clean' && b.nps > a.nps + 1e-6) rises++; // a clean take is followed by a faster one (the session rotates items, so not only the same item)
      if (a.v !== 'clean' || a.kind !== 'speed' || b.item !== a.item || b.code !== a.code) continue;
      // declared holds: the target reached (the click thins, "Same tempo"), the metronome's top mark
      const declared = /Same tempo|Target reached|click/i.test(a.line) || a.bpm >= MAELZEL[MAELZEL.length - 1];
      if (b.nps <= a.nps + 1e-6 && !declared) bad.push(`#${a.n} ${a.item}@${a.bpm} → @${b.bpm}: "${a.line}"`);
    }
    expect(bad, trace).toEqual([]);
    expect(rises, trace).toBeGreaterThan(0);
    // and over the run the speed rises (the acceptance's L-002 / L-152)
    const timed = rows.filter((r) => r.nps > 0);
    expect(Math.max(...timed.map((r) => r.nps)), trace).toBeGreaterThan(timed[0].nps * 1.2);
  });
  it('a tight take earns a larger step than a looser clean one (quality-scaled), and both rise', () => {
    const at = 2; // notes a second
    const m = (sd: number) => ({ verdict: 'clean' as const, accuracy: 1, wrong: 0, missing: 0, nps: at, timingSD: sd, hesitations: 0 });
    const tight = tempoStep(m(4), { nps: at });
    const loose = tempoStep(m(24), { nps: at });
    expect(tight.nps).toBeGreaterThan(loose.nps);
    expect(loose.nps).toBeGreaterThan(at);
  });
});

describe('L-134: one hand played cleanly where both were asked never lowers the tempo', () => {
  it('the grader names it (oneHand), and the key session holds the tempo and the stage', () => {
    const rows = replaySession((n, t) => {
      const { d, bpm } = graded(t);
      return played(d, bpm, precise, d.spec.hands === 'RL' && n === 2 ? ['R'] : undefined);
    }, 6);
    const i = rows.findIndex((r) => r.oneHand);
    const trace = traceOf(rows);
    expect(i, trace).toBeGreaterThanOrEqual(0);
    expect(rows[i + 1].item, trace).toBe(rows[i].item);
    expect(rows[i + 1].bpm, trace).toBe(rows[i].bpm);
    expect(rows[i].line, trace).not.toMatch(/slower/i);
  });
  it('pure: oneHand is no tempo penalty and grades hold', () => {
    const m = { verdict: 'not' as const, accuracy: 0.5, wrong: 0, missing: 16, nps: 2, oneHand: { hand: 'L' as const, played: 'clean' as const } };
    expect(noTempoPenalty(m)).toBe(true);
    expect(missGrade(m).grade).toBe('hold');
    expect(tempoStep(m).nps).toBe(2);
  });
});
