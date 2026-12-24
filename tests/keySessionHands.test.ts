// Owner session 2026-12-13 (G♭ key session: "the left hand was neglected" — right hand 6 takes alone, left hand 2, the
// rest together; the B-6 speed stage "two octaves, each hand" climbed the right hand all session and never reached the
// left). The REAL ladder and coach, simulated take by take over a key round (several sessions in one key, as
// keySession2.sim.test.ts): wherever a level has separate right- and left-hand items, the left hand gets at least as
// many measuring takes as the right, and a hand-split speed stage alternates the hands.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families, itemTargetBpm } from '../src/engine/drills/plan';
import { coachAfter, coachStart, coachTake, type CoachState, type CoachTake } from '../src/engine/drills/coach';
import { applyTake, newItem } from '../src/engine/drills/ladder';
import { hasRubato, withStageTake } from '../src/engine/drills/rubato';
import { bandOfBpm, thresholds } from '../src/engine/drills/analyze';
import { withCeiling } from '../src/engine/drills/itemStatus';
import { DEFAULT_DRILL_SETTINGS, type ItemState, type TakeMetrics } from '../src/engine/drills/types';
import { keySessionLadder, subDrill } from '../src/engine/drills/stages';
import { handSplitSpeed } from '../src/engine/drills/keyCoach';
import type { ThinClick } from '../src/engine/drills/coach';
import type { FamilyDef } from '../src/engine/drills/generate';
import { courseView } from '../src/engine/progressView';
import { keyHandsLeft, keyMissingHand, keyNeedsHands, keysLeft } from '../src/engine/practice/keyState';
import { gapsText, keyGaps } from '../src/engine/practice/keyGaps';
import { areaBar } from '../src/engine/practice/levelBar';
import { handCovers, passHands, stepOfExercise } from '../src/engine/practice/passHand';
import { stepInfo } from '../src/engine/practice/keyState';
import { ROUND_MAX_SESSIONS } from '../src/engine/practice/keyRound';

const fams = families('piano');
/** `family:kind` of a row's ckey (`family:kind:hands`). */
const kindOf = (ckey: string): string => ckey.split(':').slice(0, 2).join(':');
const T0 = Date.parse('2026-12-13T07:30:00Z');
type Grade = 'perfect' | 'tight' | 'loose' | 'almost' | 'miss';
type Player = (t: CoachTake) => Grade;

function metrics(t: CoachTake, g: Grade): TakeMetrics {
  const th = thresholds(bandOfBpm(t.drill, t.bpm));
  const sd = g === 'perfect' ? 0.3 * th.sd : g === 'tight' ? 0.7 * th.sd : g === 'loose' ? 0.95 * th.sd : 1.4 * th.sd;
  const verdict = g === 'almost' ? 'almost' : g === 'miss' ? 'not' : 'clean';
  return { verdict, bpm: t.bpm, nps: t.nps ?? 0, accuracy: verdict === 'clean' ? 1 : 0.85, wrong: verdict === 'clean' ? 0 : 2, missing: 0, timingMean: 0, timingSD: t.stage === 'free' ? null : sd, cvR: null, cvL: null, handsMean: null, handsAbs: null, chordSpread: null, velSD: null, velMean: null, bandHit: null, slope: null, r2: null, accentGap: null, hesitations: 0 } as unknown as TakeMetrics;
}

interface Row {
  n: number;
  warm: boolean;
  min: number;
  /** What the take itself filled (minutes). */
  took: number;
  visit: number;
  rung: string;
  code: string;
  kind: string;
  hands: string;
  oct: string;
  motion: string;
  per: number | null;
  bpm: number | null;
  nps: number;
  grade: Grade;
  said: string;
  line: string;
  probe: boolean;
  closing: boolean;
  /** The exercise kind and hands (the 10 % rule compares takes of the same one, U6). */
  ckey: string;
  chal: boolean;
  item: string;
  sayHe: string;
  /** The click of the take (owner 2026-11-29: it thins at the target). */
  click: ThinClick;
  /** A stretch-climb take (owner 2026-12-09: past the goal; the thinned click then runs back at the goal tempo). */
  stretch: boolean;
  /** The drill has a free-time form at all (rubato.ts hasRubato). */
  rub: boolean;
}

function run(opts: { tier: number; player: Player; minutes?: number; items?: Record<string, ItemState>; maxTakes?: number; now?: number; root?: number; skilled?: boolean }) {
  const items: Record<string, ItemState> = { ...(opts.items ?? {}) };
  const now0 = opts.now ?? T0;
  const fam = keySessionLadder(fams, opts.root ?? 0, 'major', opts.tier, items, { instrument: 'piano', now: now0 }) as FamilyDef;
  let now = now0;
  // (skilled: a self-report by default — the timed check of §4.2 needs evidence since 2026-12-08, L-156; skilled: false is
  // the learner with none)
  let c: CoachState = coachStart(fam, items, 'fifths-up', now, { noProbe: true, skilled: opts.skilled ?? true, ...(opts.minutes ? { minutes: opts.minutes } : {}) });
  const rows: Row[] = [];
  let ended = false;
  for (let n = 1; n <= (opts.maxTakes ?? 400); n++) {
    const t = coachTake(fam, c, items, 'fifths-up', () => true);
    const s = t.stageInfo!;
    const probe = !!c.ks?.probe;
    const g = opts.player(t);
    const m = metrics(t, g);
    const d = t.drill;
    const st0 = items[d.itemId] ?? newItem(d);
    if (t.stage === 'free') items[d.itemId] = withStageTake(st0, 'free', m);
    else items[d.itemId] = applyTake(st0, m, t.bpm, new Date(now).toISOString(), DEFAULT_DRILL_SETTINGS, { targetBpm: itemTargetBpm(d) }).state;
    const played = t.play ? subDrill(d, t.play.per) : d;
    const secs = t.stage === 'free' ? played.beats * 1.1 + 6 : ((played.beats + 4) * 60) / (t.play?.bpm ?? t.bpm) + 6;
    now += secs * 1000;
    const nx = coachAfter(fam, c, t, m, items, 'fifths-up', now, () => true);
    for (const x of nx.items ?? []) {
      const { ceil: _c, ...cur } = items[x.itemId] ?? x;
      items[x.itemId] = { ...cur, stages: x.stages, ...(x.ceil ? { ceil: x.ceil } : {}) } as ItemState;
    }
    if (nx.ceiling && items[nx.ceiling.itemId]) items[nx.ceiling.itemId] = withCeiling(items[nx.ceiling.itemId], nx.ceiling.bpm, '2026-11-25');
    const sp = d.spec as { hands: string; octaves?: number; motion?: string };
    // the straight ladder only: a variation take (variation.ts: a dynamics lens, an approach lick) is on its own item and
    // never part of the climb these invariants read (tests/variationSweep.test.ts checks it)
    if (!t.variation) rows.push({ n, min: (now - now0) / 60000, took: secs / 60, visit: s.visit, rung: s.rung, code: s.code, kind: s.kind, hands: sp.hands, oct: String(sp.octaves ?? (d.spec.family === 'k-sharm' ? 2 : '-')), motion: sp.motion ?? 'parallel', per: t.stage === 'free' ? null : (t.play?.per ?? null), bpm: t.stage === 'free' ? null : (t.play?.bpm ?? t.bpm), nps: t.stage === 'free' ? 0 : (t.nps ?? 0), grade: g, said: (nx.line.say ?? []).join(' '), line: nx.line.en, probe, closing: !!s.closing, ckey: `${d.spec.family}:${d.spec.kind}:${d.spec.hands}`, chal: !!t.challenge, item: d.itemId, sayHe: (nx.line.sayHe ?? []).join(' '), click: t.thin ?? 'all', stretch: !!t.stretch, warm: !!t.warm, rub: hasRubato(d) });
    c = nx.state;
    if (nx.end) {
      ended = true;
      break;
    }
  }
  return { rows, items, fam, ended, c };
}


/** A key round: `sessions` sessions in G♭ a day apart, the items carried over. */
function round(tier: number, sessions: number, player: Player, minutes = 30) {
  let items: Record<string, ItemState> = {};
  const all: Row[] = [];
  // the rungs whose levels have separate right- and left-hand items (the harmonised rungs, licks; never a right-hand-only
  // reading / by-ear item: no left-hand item to owe there)
  const both = new Set<string>();
  for (let k = 0; k < sessions; k++) {
    const r = run({ tier, player, minutes, items, now: T0 + k * 86_400_000, root: 6 });
    items = r.items;
    all.push(...r.rows);
    const hs = new Map<string, Set<string>>();
    for (const l of r.fam.levels) if (l.stage) for (const sp of l.specs as { hands?: string }[]) (hs.get(l.stage.rung) ?? hs.set(l.stage.rung, new Set()).get(l.stage.rung)!).add(String(sp.hands));
    for (const [rung, h] of hs) if (h.has('R') && h.has('L')) both.add(rung);
  }
  return all.filter((r) => both.has(r.rung));
}
// (a warm-up take is not a measuring take: SPEC-WARMUP, each item's first take in a new session warms it up)
// (owner 2026-12-24: practice TIME, never a count of takes: three slow takes and twelve fast ones are not the same work)
const measured = (rows: Row[], h: 'R' | 'L') => rows.filter((r) => r.hands === h && r.per !== null && !r.probe && !r.warm).reduce((a, r) => a + r.took, 0);
/** The longest take of these rounds (minutes, count-in and result included): the balance is kept in whole takes. */
const ONE_TAKE = 1;

describe('the left hand is owed and served (owner 2026-12-13)', () => {
  for (const tier of [1, 2, 3, 4, 5])
    it(`Level ${tier}: over a key round the left hand gets at least as much practice time as the right`, () => {
      const rows = round(tier, 3, () => 'tight');
      const R = measured(rows, 'R');
      const L = measured(rows, 'L');
      expect(R + L, 'separate-hand time in the round').toBeGreaterThan(0);
      expect(L, `L ${L} vs R ${R} min`).toBeGreaterThanOrEqual(R - Math.max(ONE_TAKE, 0.1 * R)); // (one hand's turn at the end of a session, over three of them)
    });

  it('a hand-split speed stage serves both hands in one session', () => {
    for (const tier of [1, 3, 5]) {
      const rows = round(tier, 1, () => 'tight');
      const b6 = rows.filter((r) => r.code === 'B-6' && r.per !== null);
      expect(b6.length, `Level ${tier}`).toBeGreaterThan(1);
      // both hands within the one session (before: the right hand's climb filled every visit)
      expect(new Set(b6.map((r) => r.hands))).toEqual(new Set(['L', 'R']));
    }
  });

  it('handSplitSpeed: B-6 (each hand) yes; A-6 (together) and coordination stages no', () => {
    const fam = keySessionLadder(fams, 6, 'major', 3, {}, { instrument: 'piano', now: T0 }) as FamilyDef;
    const b6 = fam.levels.filter((l) => l.stage?.code === 'B-6');
    expect(b6.length).toBeGreaterThan(0);
    for (const l of b6) expect(handSplitSpeed(l)).toBe(true);
    for (const l of fam.levels.filter((x) => x.stage && ['A-6', 'B-1', 'B-2', 'B-5'].includes(x.stage.code))) expect(handSplitSpeed(l)).toBe(false);
  });
});

// ------------------------------------------------------------------------------------------------ the whole chain
// Coordinator 2026-12-13: per-hand tracking end to end — (1) each take records its hand, (2) readiness needs both hands
// where the level asks each hand, (3) keyGaps names the missing hand, (4) the round serves it, (5) the coach line names
// the hand, (6) the level bar's cell carries the one hand left. A simulated key round in C (the real ladder, coach,
// applyTake, courseView), Levels 1–3.
describe('per-hand chain, end to end: a simulated key round in C', () => {
  for (const tier of [1, 2, 3])
    it(`Level ${tier}: the round's records carry hands; a key that asks each hand is ready only with the left hand covered`, () => {
      let items: Record<string, ItemState> = {};
      const rows: Row[] = [];
      // (a key round of up to ROUND_MAX_SESSIONS sessions: the key session picks its sub-areas by unit need, SPEC-WORKOUT-SUBAREA
      // §4.10, so each session serves fewer of them and a round's records reach every owed one a little later than the four
      // sessions of the old rotation; the round's own bound, keyRound.ts, is the horizon)
      // (2026-12-23: the sessions go on until a key that asks each hand holds both, four rounds at the most
      // (three until 2026-12-24: with the time shared out between the hands a session gets round more exercises, so each comes back later). The horizon was one
      // round, two at Level 2, and each new exercise of the key — the improvisation stages, the approach licks — moved the
      // second hand's pass past it, while the left hand is served as often as the right all along: the test above)
      const C = { pc: 0, minor: false };
      const major = (p: { exerciseId: string }) => stepInfo(stepOfExercise(p.exerciseId))?.forms.includes('major') === true;
      const passesNow = () => courseView('keys', { items }).areas.flatMap((a) => a.persist?.passes ?? []);
      const bothHeld = () => {
        const ps = passesNow();
        return (['scales', 'arpeggios', 'fingers'] as const).some((sub) => [1, 2, 3].some((L) => keyNeedsHands(sub, C, L).length > 0 && (['R', 'L'] as const).every((h) => ps.some((p) => p.key === 0 && major(p) && p.tier >= L && stepInfo(stepOfExercise(p.exerciseId))?.sub === sub && passHands(p).hands.some((x) => handCovers(x, h))))));
      };
      let sessions = 0;
      while (sessions < ROUND_MAX_SESSIONS || (!bothHeld() && sessions < 4 * ROUND_MAX_SESSIONS)) {
        const r = run({ tier, player: () => 'tight', minutes: 30, items, now: T0 + sessions * 86_400_000, root: 0 });
        items = r.items;
        rows.push(...r.rows);
        sessions++;
      }
      // (1) every played item knows its hand, and the stored records are tagged
      for (const st of Object.values(items)) expect(['R', 'L', 'RL'], st.itemId).toContain(st.hands);
      const view = courseView('keys', { items });
      const passes = view.areas.flatMap((a) => a.persist?.passes ?? []);
      expect(passes.length).toBeGreaterThan(0);
      // (a combination's cell record has no key and no hand: it never covers a key)
      for (const p of passes.filter((x) => x.key !== null)) expect(passHands(p).via, p.exerciseId).toBe('record');
      // (4) the round served the left hand: separate left-hand takes, and records covering the left hand in C
      expect(rows.filter((r) => r.hands === 'L' && r.per !== null).length).toBeGreaterThan(0);
      const now = T0 + 60 * 86_400_000;
      // the key-based sub-areas whose level content asks each hand in C, at the levels the records reach
      let checked = 0;
      for (const sub of ['scales', 'arpeggios', 'fingers'] as const)
        for (const L of [1, 2, 3]) {
          if (!keyNeedsHands(sub, C, L).length) continue;
          const own = passes.filter((p) => p.key === 0 && major(p) && (stepInfo(stepOfExercise(p.exerciseId))?.sub === sub) && p.tier >= L);
          if (!own.some((p) => passHands(p).hands.some((h) => handCovers(h, 'R'))) || !own.some((p) => passHands(p).hands.some((h) => handCovers(h, 'L')))) continue;
          checked++;
          // (2) with the round's records the key is covered for both hands
          expect(keyHandsLeft(sub, C, L, passes), `${sub} L${L}`).toEqual([]);
          // the same round with the left hand never played (its left-hand-alone records gone, the hands-together ones the
          // right hand's alone): not ready…
          const noLeft = passes.filter((p) => !(own.includes(p) && p.hand === 'L')).map((p) => (own.includes(p) && p.hand === 'RL' ? { ...p, hand: 'R' as const } : p));
          expect(keyMissingHand(sub, C, L, noLeft), `${sub} L${L}`).toBe('L');
          // (3) …the gap names the left hand…
          const area = 'technique';
          const left = keysLeft(area, L, { passes: noLeft, now });
          const gaps = keyGaps([{ area, keys: { left } }]).filter((g) => g.sub === sub && g.keys.some((k) => k.pc === 0 && !k.minor));
          expect(gaps.map((g) => g.hand), `${sub} L${L}`).toContain('L');
          expect(gapsText(gaps, 'en')).toMatch(/Left-hand/);
          expect(gaps.find((g) => g.hand === 'L')!.target).toMatchObject({ key: 0, hand: 'L' });
          // (6) …and the level bar's C cell is left with the one hand named
          const bar = areaBar({ area, level: L - 1, next: L, learner: { passes: noLeft, now } });
          const cell = bar.segs.find((x) => x.id === sub)?.cells.find((x) => x.id === '0');
          expect(cell, `${sub} L${L}`).toMatchObject({ mark: 'left', hand: 'L' });
        }
      expect(checked, `a sub-area asking each hand in C was reached (${sessions} sessions)`).toBeGreaterThan(0);
      // (5) the coach line names the hand when a hand-split stage switches to (or starts on) the left hand
      for (let i = 1; i < rows.length; i++) {
        const [a, b] = [rows[i - 1], rows[i]];
        // (a session that opens on it has no line before it: SPEC-WARMUP Q6, no fixed scale opener)
        if (b.kind === 'speed' && b.code === 'B-6' && b.hands === 'L' && a.item !== b.item && b.n > 1) expect(a.line, `#${a.n} → #${b.n}`).toMatch(/Left hand/);
      }
    }, 120_000);
});

// ------------------------------------------------------------------------------------------- a hand's first meeting
// Owner 2026-12-21 ("Held notes: hold 1 and 3, fingers 2-4-5 move", C, left hand: opened timed at the right hand's tempo with
// no free take). Rubato then tempo (owner 2026-12-08): a one-hand item of a rotating run stage whose hand has never been played clean on its rung
// (the same hand, or both together) is met untimed once - a free take - and only then at a pulse; the other hand's clean
// take, in any key, is no evidence for it. Over simulated key rounds with the REAL ladder and coach.
describe('a hand never played clean on its rung meets it in free time first (owner 2026-12-21)', () => {
  for (const [tier, root] of [[1, 0], [3, 0], [2, 6]] as const)
    it(`Level ${tier}, root ${root}: the first take of a one-hand item is free, the next one timed`, () => {
      let items: Record<string, ItemState> = {};
      const seen: Row[] = [];
      let free = 0;
      let freeThenTimed = 0;
      for (let k = 0; k < 4; k++) {
        const r = run({ tier, player: () => 'tight', minutes: 30, items, now: T0 + k * 86_400_000, root });
        const known = new Set(Object.keys(items));
        items = r.items;
        const metThisRound = new Set<string>();
        r.rows.forEach((row, i) => {
          const first = !known.has(row.item) && !metThisRound.has(row.item);
          metThisRound.add(row.item);
          if (!first || row.probe || row.warm || row.closing || !row.rub || row.code !== 'run' || (row.hands !== 'R' && row.hands !== 'L')) return;
          // the rung's clean timed takes by this hand (or both together) before this one, over every earlier session and take
          const prior = [...seen, ...r.rows.slice(0, i)].some((x) => (x.rung === row.rung || kindOf(x.ckey) === kindOf(row.ckey)) && x.per !== null && (x.grade === 'perfect' || x.grade === 'tight') && (x.hands === row.hands || x.hands === 'RL'));
          if (prior) return;
          // (a rung's very first meeting - nothing clean on it by anyone - is the old rule, free or probed; checked below too)
          expect(row.per, `#${row.n} ${row.ckey} ${row.code}: first take of a hand never played clean on the rung is untimed`).toBeNull();
          free++;
          const nx = r.rows.slice(i + 1).find((x) => x.item === row.item);
          if (nx) {
            expect(nx.per, `#${nx.n} ${nx.ckey}: the take after the free one is timed`).not.toBeNull();
            expect(nx.bpm ?? 0, `#${nx.n}`).toBeGreaterThan(0);
            freeThenTimed++;
          }
        });
        seen.push(...r.rows);
      }
      expect(free, 'a first-meeting hand was met in the round').toBeGreaterThan(0);
      expect(freeThenTimed, 'and its timed take followed').toBeGreaterThan(0);
    }, 180_000);
});
