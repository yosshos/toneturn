// Owner 2026-12-06 (B major key session, piano with MIDI): (A) the thirds started at ♩48 quarters in the right hand and at
// ♩88 in the left with no visible logic; (B) the left hand played right but an octave high, and the tempo fell ♩88 → ♩72;
// (C) −16 clicks after one take is far too much. SPEC-CLIMB-SYNC §9. Each case is reproduced on the REAL ladder
// (keySessionLadder) and the REAL coach (coachStart / coachTake / coachAfter) and grader (analyzeTake), from the owner's
// items before the session: the scale fluent, the broken thirds' first stages passed in E major — the right hand at its
// slow first take (♩27 eighths), the left hand at ♩49.
import { beforeEach, describe, expect, it } from 'vitest';
import { writeFileSync } from 'fs';
import '../src/engine/topics';
import { families, itemTargetBpm } from '../src/engine/drills/plan';
import { coachAfter, coachStart, coachTake, type CoachState, type CoachTake } from '../src/engine/drills/coach';
import { applyTake, newItem } from '../src/engine/drills/ladder';
import { withStageTake } from '../src/engine/drills/rubato';
import { analyzeTake, bandOfBpm, expTimeMs, setGradeTier, thresholds } from '../src/engine/drills/analyze';
import { DEFAULT_DRILL_SETTINGS, type Drill, type ItemState, type PlayedNote, type TakeMetrics } from '../src/engine/drills/types';
import { keySessionLadder, MAELZEL, subDrill } from '../src/engine/drills/stages';
import type { StartWhy } from '../src/engine/tempo/firstTempo';
import { missDrop, startLine } from '../src/engine/drills/keyCoach';
import { afterMiss, missShare, MISS_MAX, noTempoPenalty } from '../src/engine/tempo/step';
import type { FamilyDef } from '../src/engine/drills/generate';

const fams = families('piano');
const B = 11;
const T0 = Date.parse('2026-12-06T08:00:00Z');
const at = '2026-12-05T19:30:00.000Z';
const st = (itemId: string, bpm: number, stages: string[], last = at): ItemState => ({ ...newItem({ itemId, spec: { family: itemId.split(':')[0], kind: itemId.split(':')[1], key: Number(itemId.split(':')[2]), hands: itemId.split(':')[3] } } as never), itemId, cleanBpm: bpm, goalBpm: bpm, takes: 3, last, history: bpm ? [{ at: last, bpm, cv: 0.05 }] : [], stages }) as unknown as ItemState;
const OWNER = (): Record<string, ItemState> =>
  Object.fromEntries(
    [
      st('scales:scale:4:RL:o2', 150, ['A-1', 'A-2', 'A-3', 'A-4', 'A-6']),
      st('k-sharm:hl-3b:4:R:o1:op0', 27, ['B-1'], '2026-12-05T19:32:00.000Z'),
      st('k-sharm:hl-3b:4:L:o1:op0', 49, ['B-2'], '2026-12-05T19:38:00.000Z'),
    ].map((x) => [x.itemId, x]),
  );

/** A clean take of the coach's fabricated kind (the sims' "tight" player). */
function cleanM(t: CoachTake): TakeMetrics {
  const th = thresholds(bandOfBpm(t.drill, t.bpm));
  return { verdict: 'clean', bpm: t.bpm, nps: t.nps ?? 0, accuracy: 1, wrong: 0, missing: 0, timingMean: 0, timingSD: t.stage === 'free' ? null : 0.7 * th.sd, cvR: null, cvL: null, handsMean: null, handsAbs: null, chordSpread: null, velSD: null, velMean: null, bandHit: null, slope: null, r2: null, accentGap: null, hesitations: 0 } as unknown as TakeMetrics;
}
/** A full miss (many wrong notes): the one tempo rule's drop. */
const missM = (t: CoachTake): TakeMetrics => ({ ...cleanM(t), verdict: 'not', accuracy: 0.6, wrong: 6 }) as TakeMetrics;

/** Every written note on time at the click ♩, its pitch moved by `shift(note)` (MIDI, latency off). */
function played(d: Drill, bpm: number, shift: (n: Drill['notes'][number], i: number) => number = () => 0): PlayedNote[] {
  return d.notes.map((n, i) => {
    const on = expTimeMs(d, n.beat, bpm);
    return { pitch: n.pitch + shift(n, i), on, off: on + (n.dur * 60000) / bpm - 20, vel: 72 };
  });
}
/** The drill the screen grades: the stage item at the take's note value (Drills.tsx takeDrill), at the click ♩. */
const graded = (t: CoachTake): { d: Drill; bpm: number } => ({ d: t.play ? subDrill(t.drill, t.play.per) : t.drill, bpm: t.play?.bpm ?? t.bpm });

type Row = { code: string; hands: string; item: string; bpm: number | null; per: number | null; nps: number; line: string; say: string[]; v: string; startWhy?: StartWhy | null };
/** The B major session take by take; `player(n, take)` returns the take's metrics (default: clean). */
function session(player: (n: number, t: CoachTake) => TakeMetrics = (_, t) => cleanM(t), max = 24, tier = 3) {
  const items = OWNER();
  const fam = keySessionLadder(fams, B, 'major', tier, items, { instrument: 'piano', now: T0 }) as FamilyDef;
  let now = T0;
  let c: CoachState = coachStart(fam, items, 'fifths-up', now, { noProbe: true });
  const rows: Row[] = [];
  for (let n = 0; n < max; n++) {
    const t = coachTake(fam, c, items, 'fifths-up', () => true);
    const m = t.stage === 'free' ? cleanM(t) : player(n, t);
    const d = t.drill;
    const s0 = items[d.itemId] ?? newItem(d);
    items[d.itemId] = t.stage === 'free' ? withStageTake(s0, 'free', m) : applyTake(s0, m, t.bpm, new Date(now).toISOString(), DEFAULT_DRILL_SETTINGS, { targetBpm: itemTargetBpm(d) }).state;
    now += 25_000;
    const nx = coachAfter(fam, c, t, m, items, 'fifths-up', now, () => true);
    for (const x of nx.items ?? []) items[x.itemId] = { ...(items[x.itemId] ?? x), stages: x.stages } as ItemState;
    rows.push({ code: t.stageInfo!.code, hands: d.spec.hands, item: d.itemId, bpm: t.stage === 'free' ? null : (t.play?.bpm ?? t.bpm), per: t.stage === 'free' ? null : (t.play?.per ?? null), nps: t.nps ?? 0, line: nx.line.en, say: nx.line.say ?? [], v: m.octave?.only ? 'octave' : m.slip ? 'slip' : m.verdict, startWhy: nx.state.ks?.startWhy });
    c = nx.state;
    if (nx.end) break;
  }
  return rows;
}
const firstOf = (rows: Row[], code: string) => rows.findIndex((r) => r.code === code);

beforeEach(() => setGradeTier(-1));

describe('A — the start of a new exercise and of each hand comes from the player\'s own data', () => {
  it('B major thirds, right hand (B-1): not ♩48 quarters — from the kind\'s evidence of BOTH hands, a notch under', () => {
    const rows = session();
    const i = firstOf(rows, 'B-1');
    expect(i).toBeGreaterThan(0);
    const rh = rows[i];
    expect(rh.hands).toBe('R');
    // before: ♩48 quarters (0.8 notes a second) from the right hand's slow first take in E (♩27 eighths × 0.9)
    expect(rh.bpm).not.toBe(48);
    // after: the left hand's ♩49 eighths (1.63 nps) on the same exercise, a notch under: ♩88 quarters
    expect(rh.per).toBe(1);
    expect(rh.bpm).toBe(88);
    // the reason, with the data, is on the new exercise's brief (L-127: the line after a take stays one short line,
    // ending on the tempo)
    const lead = rows[i - 1].line;
    expect(lead).toMatch(/♩88 quarters\.$/);
    expect(startLine(rows[i - 1].startWhy, 1)?.en).toBe("Your left hand's last clean on it: ♩96 quarters — a notch under.");
  });
  it('the left hand (B-2) starts within one step of the right hand, never 40 clicks apart', () => {
    const rows = session();
    const rh = rows[firstOf(rows, 'B-1')];
    const lh = rows[firstOf(rows, 'B-2')];
    expect(lh.hands).toBe('L');
    expect(lh.per).toBe(rh.per);
    // before: ♩48 → ♩88 (+40); after: one mark up after the right hand's clean take (the flow), ♩88 → ♩96
    expect(lh.bpm! - rh.bpm!).toBeLessThanOrEqual(8);
    expect(lh.nps).toBeLessThanOrEqual(rh.nps * 1.1 + 1e-9);
    expect(lh.nps).toBeGreaterThanOrEqual(rh.nps);
  });
  it('the right hand\'s next item (B-3, two octaves) is not held under the left hand\'s take just before (the 10 % rule reads both hands)', () => {
    const rows = session();
    const lh = rows[firstOf(rows, 'B-2')];
    const r3 = rows[firstOf(rows, 'B-3')];
    expect(r3.hands).toBe('R');
    // before: ♩56 quarters after the left hand's ♩88
    expect(r3.nps).toBeGreaterThanOrEqual(lh.nps);
  });
  it('tempo never resets on switching: a speed visit the spiral returns to re-enters at most one mark under where it left', () => {
    const rows = session(undefined, 60);
    const visits: Row[][] = [];
    for (const r of rows) {
      if (r.code !== 'B-6' || !r.bpm) continue;
      const last = visits[visits.length - 1];
      if (last && rows.indexOf(r) === rows.indexOf(last[last.length - 1]) + 1 && last[0].item === r.item) last.push(r);
      else visits.push([r]);
    }
    expect(visits.length).toBeGreaterThan(2);
    // (owner 2026-12-13: the stage plays the owed hand, so a return may be the other hand's item: each hand's own tempo is
    // where it comes back — compared with the last visit of the same item)
    for (let k = 1; k < visits.length; k++) {
      const prev = visits.slice(0, k).reverse().find((v) => v[0].item === visits[k][0].item);
      if (!prev) continue;
      const left = prev[prev.length - 1];
      const back = visits[k][0];
      const marks = MAELZEL.filter((m) => m < left.bpm! && m >= back.bpm!).length;
      expect(marks, `B-6 left at ♩${left.bpm}, back at ♩${back.bpm}`).toBeLessThanOrEqual(1);
    }
    // and over the session the speed stage climbs (before: ♩40 → ♩44 every round)
    // (each hand's item on its own: the item with the most visits)
    const byItem = [...new Set(visits.map((v) => v[0].item))].map((it) => visits.filter((v) => v[0].item === it)).sort((a, b) => b.length - a.length)[0];
    expect(byItem.length).toBeGreaterThan(1);
    expect(byItem[byItem.length - 1][0].bpm!).toBeGreaterThan(byItem[0][0].bpm! + 4);
  });
});

describe('B — right notes an octave off: one line, not clean, no tempo penalty', () => {
  it('the B-2 left hand played exactly an octave high is graded "right notes, one octave too high", never 34 missing', () => {
    let m: TakeMetrics | null = null;
    session((_n, t) => {
      if (t.stageInfo?.code !== 'B-2' || m) return cleanM(t);
      const g = graded(t);
      m = analyzeTake(g.d, g.bpm, played(g.d, g.bpm, () => 12));
      return m;
    });
    const mm = m as unknown as TakeMetrics;
    expect(mm.verdict).toBe('not');
    expect(mm.octave).toMatchObject({ shift: 12, only: true, hand: null, scope: 'all' });
    expect(mm.missing).toBe(0);
    expect(mm.wrong).toBe(0);
    expect(mm.why.en).toMatch(/^An octave too high: start on B\d$/);
    expect(mm.why.he).toMatch(/^אוקטבה גבוה מדי: להתחיל מ-B\d$/);
    expect(noTempoPenalty(mm)).toBe(true);
  });
  it('the coach holds ♩96 after it (before: ♩88 → ♩72) and says the one line, then "Again."', () => {
    let k = -1;
    const rows = session((n, t) => {
      if (t.stageInfo?.code !== 'B-2' || k >= 0) return cleanM(t);
      k = n;
      const g = graded(t);
      return analyzeTake(g.d, g.bpm, played(g.d, g.bpm, () => 12));
    });
    const take = rows[k];
    const next = rows[k + 1];
    expect(take.v).toBe('octave');
    expect(next.item).toBe(take.item);
    expect(next.bpm).toBe(take.bpm);
    expect(take.line).toMatch(/^An octave too high: start on B\d\. Again\.$/);
  });
  it('hands together: the left hand right but an octave high, the right hand right — the left hand is named, no penalty', () => {
    let m: TakeMetrics | null = null;
    session((_n, t) => {
      if (t.stageInfo?.code !== 'B-HT' || m) return cleanM(t);
      const g = graded(t);
      m = analyzeTake(g.d, g.bpm, played(g.d, g.bpm, (x) => (x.hand === 'L' ? 12 : 0)));
      return m;
    });
    const mm = m as unknown as TakeMetrics;
    expect(mm.octave).toMatchObject({ shift: 12, only: true, hand: 'L', scope: 'hand' });
    expect(mm.why.en).toMatch(/^Left hand an octave high: start on B\d$/);
    expect(mm.missing + mm.wrong).toBe(0);
  });
  it('an octave-off take that is ALSO wrong elsewhere is a real miss (the notes moved back still fail)', () => {
    let m: TakeMetrics | null = null;
    session((_n, t) => {
      if (t.stageInfo?.code !== 'B-2' || m) return cleanM(t);
      const g = graded(t);
      m = analyzeTake(g.d, g.bpm, played(g.d, g.bpm, (_, i) => 12 + (i % 3 === 1 ? 2 : 0)));
      return m;
    });
    const mm = m as unknown as TakeMetrics;
    expect(mm.octave?.only).toBeUndefined();
    expect(noTempoPenalty(mm)).toBe(false);
  });
});

describe('C — a drop is small, capped, and never for 1–2 wrong notes', () => {
  it('one expected step, at most 5 % (one mark), on the mark at or above: ♩88 → ♩84 (before: ♩72)', () => {
    expect(MISS_MAX).toBe(0.05);
    expect(missShare(1)).toBeCloseTo(0.05, 6);
    // the owner's case: ♩88 quarters of broken thirds (1.47 notes a second)
    expect(Math.round((missDrop(88 / 60, 1) * 60) / 1)).toBe(84);
    // every mark at every note value: below the take, exactly one mark down
    for (const per of [1, 2, 3, 4])
      for (let k = 1; k < MAELZEL.length; k++) {
        const bpm = MAELZEL[k];
        const to = (missDrop((bpm * per) / 60, per) * 60) / per;
        expect(to).toBeLessThan(bpm);
        expect(to, `♩${bpm}/${per}`).toBe(MAELZEL[k - 1]);
      }
    // the ♩ rule of the family coach and the ladder: never more than 5 %
    for (const bpm of [40, 60, 88, 132, 200]) for (const npb of [1, 2, 4]) expect(afterMiss(bpm, npb)).toBeGreaterThanOrEqual(Math.round(bpm * (1 - MISS_MAX)));
  });
  // SPEC-CLIMB-SYNC §9.2a: the size of the drop follows the size of the miss — ≥ 75 % right one mark, 50–75 % two
  for (const [label, acc, wrong, marks] of [['80 % right', 0.8, 4, 1], ['60 % right', 0.6, 6, 2]] as const)
    it(`the session: a miss at the left hand's ♩96 with ${label} drops ${marks} mark(s), not 16 clicks`, () => {
      let k = -1;
      const rows = session((n, t) => {
        if (t.stageInfo?.code !== 'B-2' || k >= 0) return cleanM(t);
        k = n;
        return { ...missM(t), accuracy: acc, wrong } as TakeMetrics;
      });
      const a = rows[k];
      const b = rows[k + 1];
      expect(b.item).toBe(a.item);
      expect(b.bpm).toBeLessThan(a.bpm!);
      expect(MAELZEL.filter((m) => m < a.bpm! && m >= b.bpm!).length).toBe(marks);
    });
  it('1–2 wrong notes: graded "slip", the tempo held (the same take again), "Not yet … Again."', () => {
    let k = -1;
    let m: TakeMetrics | null = null;
    const rows = session((n, t) => {
      if (t.stageInfo?.code !== 'B-2' || k >= 0) return cleanM(t);
      k = n;
      const g = graded(t);
      m = analyzeTake(g.d, g.bpm, played(g.d, g.bpm, (_, i) => (i === 3 || i === 9 ? 1 : 0)));
      return m;
    });
    const mm = m as unknown as TakeMetrics;
    // (a wrong key instead of a written note is one error, never two: SPEC-TAKE-VERDICT §1; two of them are "almost" or not by
    // the take's length, and either way the tempo holds)
    expect(mm.verdict).not.toBe('clean');
    expect(mm.errors!.n).toBe(2);
    if (mm.verdict === 'not') expect(mm.slip).toBe(true);
    expect(rows[k + 1].bpm).toBe(rows[k].bpm);
    // owner rule 2026-12-11: the measured diagnosis in place of the bare "Not yet."
    expect(rows[k].line).toMatch(/^(?!Not yet)\S.*\. Again\.$/);
  });
  it('three wrong notes are a miss (the drop)', () => {
    let m: TakeMetrics | null = null;
    session((_n, t) => {
      if (t.stageInfo?.code !== 'B-2' || m) return cleanM(t);
      const g = graded(t);
      m = analyzeTake(g.d, g.bpm, played(g.d, g.bpm, (_, i) => (i === 2 || i === 6 || i === 10 ? 1 : 0)));
      return m;
    });
    expect((m as unknown as TakeMetrics).slip).toBeUndefined();
  });
});

describe('trace (scratch, not committed): the owner\'s B major session after the fix', () => {
  it('writes the trace to the scratch folder when TRACE_OUT is set', () => {
    const out = process.env.TRACE_OUT;
    if (!out) return;
    // the left hand (B-2): first an octave high (right notes), then two wrong notes, then a full miss, then clean
    let lh = 0;
    const scen = (_n: number, t: CoachTake): TakeMetrics => {
      if (t.stageInfo?.code === 'B-2' && t.play) {
        const g = graded(t);
        lh++;
        if (lh === 1) return analyzeTake(g.d, g.bpm, played(g.d, g.bpm, () => 12));
        if (lh === 2) return analyzeTake(g.d, g.bpm, played(g.d, g.bpm, (_, i) => (i === 3 || i === 9 ? 1 : 0)));
        if (lh === 3) return missM(t);
      }
      return cleanM(t);
    };
    const rows = session(scen, 24);
    writeFileSync(out, rows.map((r, n) => `#${String(n).padStart(2)} ${r.code.padEnd(5)} ${r.hands.padEnd(2)} ${r.bpm === null ? 'free' : `♩${r.bpm}/${r.per}`.padEnd(8)} ${r.v.padEnd(6)} | ${r.line}`).join('\n') + '\n');
  });
});
