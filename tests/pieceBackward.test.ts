// SPEC-PRACTICE-LOOP P5 (§7): backward chaining runs on the balanced scheduler — one engine, the piece mirrored
// (BpsState.rev): its opening order runs from the last unit and every run of the open part ends on the last bar.
//   - a new backward plan is adopted (no classic coach) and its first take is the last part;
//   - a stored classic backward plan (cursor, step counters, warm-up, trouble, the per-chunk fields) migrates once: units
//     open from the end as the classic coach had them, the stored takes land on their own bars, classic fields dropped;
//   - the sweep: simulated learners (clean, mostly, ceiling, expert) on library pieces through the app's entry points —
//     the open part is always a suffix of the piece, no stall (I2), misses never raise the ask (I4), the condition line is
//     the engine's (I5), "Practise these bars" is the next take (I15), the clean player and the expert reach the target.
import { describe, expect, it } from 'vitest';
import { libraryFor, loadLibraryPiece } from '../src/content/classicalLibrary';
import { libraryTarget } from '../src/engine/piece/libraryTarget';
import type { Piece } from '../src/engine/piece/score';
import { initPlan, nextTask, recordRep, recordSpotFree, repClean, startDay, troubleBars, type PlanState, type RepResult } from '../src/engine/piece/coach';
import { adoptBalanced, balancedFirst, balancedGate, balancedView, isBalanced } from '../src/engine/piece/balanced';
import { BPS_TUNED, writtenBar } from '../src/engine/piece/bps';
import { gateLine } from '../src/ui/Pieces';
import { mulberry32 } from '../src/engine/measure/sim/prng';
import { chalMemSet } from '../src/engine/challenge';
import { canonOf } from '../src/engine/practice/material';

const K = BPS_TUNED.spotExit + 1 + BPS_TUNED.runStreak;
const SAME_MAX = BPS_TUNED.spotExit + 1;
const dayStr = (d: number) => new Date(Date.UTC(2026, 11, 10 + d)).toISOString().slice(0, 10);
type Profile = 'clean' | 'mostly' | 'ceiling' | 'expert';

/** The open bars of a backward plan as the screens see them (the chunks' status): a suffix of the piece. */
function openBars(plan: PlanState): number[] {
  const out: number[] = [];
  for (const c of plan.chunks) if (c.kind !== 'join' && c.kind !== 'seam' && c.status !== 'locked') for (let b = c.from; b <= c.to; b++) out.push(b);
  return [...new Set(out)].sort((a, b) => a - b);
}

function run(id: string, p: Piece, target: number, profile: Profile, seed: number, sessions: number) {
  chalMemSet(null);
  const rng = mulberry32(seed);
  const n = p.bars.length;
  const notes = Array.from({ length: n }, (_, b) => p.notes.filter((x) => x.bar === b).length);
  const beats = p.bars.map((b) => b.beats);
  const hard = [...notes.keys()].sort((a, b) => notes[b] - notes[a] || a - b);
  const ceiling = Math.round(0.85 * target);
  let plan = adoptBalanced(initPlan(p, { target, backward: true }, dayStr(0)), p, `piece:${id}`);
  const bad: string[] = [];
  const err = (m: string) => {
    if (bad.length < 6) bad.push(`${id} ${profile}: ${m}`);
  };
  let topRun = 0;
  let reachedAt: number | null = null;
  let clock = Date.UTC(2026, 11, 10, 8);
  for (let si = 0; si < sessions; si++) {
    clock = Math.max(clock + 3 * 3600_000, Date.UTC(2026, 11, 10 + si, 8));
    plan = startDay(plan, dayStr(si), { now: new Date(clock) });
    if (!isBalanced(plan)) break;
    // I15: the learner's own choice on every other session (a weak open bar with its entry bar)
    if (si % 2 === 1) {
      const open = openBars(plan);
      const b = hard.find((x) => x > 0 && open.includes(x) && open.includes(x - 1));
      if (b !== undefined) {
        plan = balancedFirst(plan, [b]);
        const t = nextTask(plan)!;
        if (t.from !== b - 1 || t.to !== b) err(`"Practise these bars" ${b}: the next take is bars ${t.from + 1}–${t.to + 1} (${t.bps?.why})`);
      }
    }
    let secs = 0;
    const budget = 20 * 60;
    let sinceMove = 0;
    let same = { key: '', n: 0 };
    const lastAsk = new Map<string, number>();
    const missAt = new Map<string, { tempo: number; bars: number[] }>();
    while (secs < budget && isBalanced(plan)) {
      const open0 = openBars(plan);
      const g0 = balancedGate(plan);
      if (g0 && !gateLine(g0, p, 'en')) err(`no condition line for ${g0.k}`);
      if (g0 && 'bar' in g0 && g0.bar !== null && !open0.includes(g0.bar)) err(`the line names bar ${g0.bar + 1}, not open (${open0[0] + 1}–${n})`);
      const t = nextTask(plan)!;
      const key = `${t.from}-${t.to}`;
      // the open part is a suffix (ends on the last bar), and every take is inside it
      if (open0[open0.length - 1] !== n - 1 || open0.some((b, i) => i > 0 && b !== open0[i - 1] + 1)) err(`the open bars are not a suffix: ${open0[0] + 1}…${open0[open0.length - 1] + 1}`);
      if (t.from < 0 || t.to >= n || t.from > t.to) err(`a take over bars ${t.from + 1}–${t.to + 1}`);
      // (the take that opens the next part — 'new' — is the part right before the open bars: the order runs from the end)
      else if (t.bps?.why === 'new' && !open0.includes(t.to)) {
        if (t.to !== open0[0] - 1) err(`the next part opened is bars ${t.from + 1}–${t.to + 1}, the open part starts at ${open0[0] + 1}`);
      } else if (!open0.includes(t.from) || !open0.includes(t.to)) err(`a take over bars ${t.from + 1}–${t.to + 1} outside the open part ${open0[0] + 1}–${n} (${t.kind} ${t.bps?.why} ${t.bps?.seg}${t.bps?.zoom ? ' run' : ''})`);
      const untimed = t.spot === 'free';
      const chal = !!t.bps?.chal;
      // the take
      const barNotes: Record<number, number> = {};
      const barErrors: Record<number, number> = {};
      let nn = 0;
      for (let b = t.from; b <= t.to; b++) {
        barNotes[b] = notes[b];
        nn += notes[b];
      }
      const miss = (bs: number[]) => {
        for (const b of bs) if (b >= t.from && b <= t.to && notes[b] > 0) barErrors[b] = Math.max(2, Math.ceil(notes[b] * 0.6));
      };
      if (!untimed) {
        if (profile === 'mostly' && t.from <= hard[0] && hard[0] <= t.to && rng() < 0.3) miss([hard[0]]);
        else if (profile === 'ceiling' && t.tempo > ceiling) miss(hard.slice(0, 2));
        else if (profile === 'expert' && t.tempo > 1.05 * target) miss(hard.slice(0, 2));
      }
      let e = 0;
      for (const k of Object.keys(barErrors)) e += barErrors[+k];
      const res: RepResult = { acc: nn ? 1 - e / nn : 1, timingOk: true, barErrors, barNotes, errorBar: Object.keys(barErrors).map(Number)[0] ?? null };
      const clean = repClean(res);
      let bt = 0;
      for (let b = t.from; b <= t.to; b++) bt += beats[b];
      const dur = (bt * 60) / (untimed ? 45 : t.tempo) + 8;
      const now = new Date(clock);
      clock += dur * 1000;
      secs += dur;
      const opened0 = open0.length;
      plan = untimed ? recordSpotFree(plan, { acc: res.acc }).state : recordRep(plan, t, res, now).state;
      if (!isBalanced(plan)) break;
      const opened1 = openBars(plan).length;
      if (t.bps?.zoom && t.from === 0 && t.to === n - 1 && clean && !untimed) topRun = Math.max(topRun, t.tempo);
      // I4: a missed passage is never asked faster before a clean take of it
      if (!untimed && !chal) {
        // (as the forward sweep's I4: a clean take over the bars a passage broke on — a copy of them too — lets it rise)
        const m = missAt.get(key);
        if (m !== undefined && t.tempo > m.tempo) err(`bars ${key} missed at ♩${m.tempo}, asked again at ♩${t.tempo}`);
        if (clean) {
          const w = new Set<number>();
          for (let b = t.from; b <= t.to; b++) w.add(writtenBar(plan.bps, b));
          for (const [k, x] of [...missAt]) if (x.bars.every((b) => w.has(writtenBar(plan.bps, b)))) missAt.delete(k);
        } else missAt.set(key, { tempo: Math.min(m?.tempo ?? Infinity, t.tempo), bars: [...new Set([...(m?.bars ?? []), ...Object.keys(barErrors).map(Number)])] });
      }
      // I2: something moves within K clean takes; never the same take more than SAME_MAX times in a row
      if (chal) {
        sinceMove = 0;
        same = { key: '', n: 0 };
      } else if (!untimed) {
        if (clean) {
          const prev = lastAsk.get(key);
          const moved = (prev !== undefined && t.tempo > prev) || t.tempo >= target || opened1 > opened0;
          sinceMove = moved ? 0 : sinceMove + 1;
          if (sinceMove >= K + 2) err(`${sinceMove} clean takes in a row and nothing moved (bars ${key} at ♩${t.tempo})`);
          same = same.key === `${key}@${t.tempo}` ? { key: same.key, n: same.n + 1 } : { key: `${key}@${t.tempo}`, n: 1 };
          if (same.n > SAME_MAX) err(`bars ${key} at ♩${t.tempo} ${same.n} times in a row, all clean`);
        } else {
          sinceMove = 0;
          same = { key: '', n: 0 };
        }
        lastAsk.set(key, t.tempo);
      }
    }
    if (reachedAt === null && (plan.done || (openBars(plan).length === n && topRun >= target))) reachedAt = si + 1;
    if (reachedAt !== null && (profile === 'clean' || profile === 'expert')) break;
  }
  return { bad, reachedAt, topRun, opened: openBars(plan).length, n };
}

const LIB = libraryFor('piano');

describe('backward chaining on the balanced scheduler (SPEC-PRACTICE-LOOP P5)', async () => {
  const may = LIB.find((x) => x.id === 'behr-in-may')!;
  const pMay = await loadLibraryPiece(may);
  const tMay = libraryTarget(may, pMay);

  it('a new backward plan is on the scheduler, mirrored, and starts on the last part', () => {
    const plan = adoptBalanced(initPlan(pMay, { target: tMay, backward: true }, '2026-12-10'), pMay, 'piece:lib:behr-in-may');
    expect(isBalanced(plan)).toBe(true);
    expect(plan.bps!.rev).toBe(true);
    const n = pMay.bars.length;
    const t = nextTask(plan)!;
    expect(t.to).toBe(n - 1);
    expect(t.from).toBeGreaterThan(0);
    // the screens: the last chunk is open, the first locked
    const base = plan.chunks.filter((c) => c.kind === 'chunk').sort((a, b) => a.from - b.from);
    expect(base[base.length - 1].status).not.toBe('locked');
    expect(base[0].status).toBe('locked');
    // the map: open bars at the end
    const v = balancedView(plan)!;
    expect(v.heat[n - 1].open).toBe(true);
    expect(v.heat[0].open).toBe(false);
    // one material, one estimate, read back in the piece's bars: a bar and its copy share it
    const c = canonOf(pMay);
    for (let b = 0; b < n; b++) if (c[b] !== b) expect(writtenBar(plan.bps, b)).toBe(writtenBar(plan.bps, c[b]));
  });

  it('a forward plan is unchanged (no mirror)', () => {
    const plan = adoptBalanced(initPlan(pMay, { target: tMay }, '2026-12-10'), pMay, 'piece:lib:behr-in-may');
    expect(plan.bps!.rev).toBeUndefined();
    expect(nextTask(plan)!.from).toBe(0);
  });

  it('a stored classic backward plan migrates once: open units from the end, its takes on their own bars, the classic fields dropped', () => {
    const n = pMay.bars.length;
    // the shape the classic coach stored (before P5): order from the end, a cursor, the step counters, a warm-up, the trouble
    // memory, and the per-chunk recent / fails / downs; the last two units open, the last one with clean takes at ♩70
    const stored = initPlan(pMay, { target: tMay, backward: true }, '2026-12-08') as PlanState & Record<string, unknown>;
    expect(stored.bps).toBeUndefined();
    const base = stored.chunks.filter((c) => c.kind === 'chunk').sort((a, b) => a.from - b.from);
    const last = base[base.length - 1];
    const prev = base[base.length - 2];
    last.status = 'open';
    prev.status = 'open';
    last.best = 70;
    last.recent = [true, true, false];
    last.fails = 1;
    last.downs = 1;
    stored.cursor = prev.id;
    stored.upsInRow = 2;
    stored.repsOnCursor = 3;
    stored.totalUps = 5;
    stored.warm = [last.id];
    stored.trouble = { [last.from]: { fails: 3, clean: 0, days: ['2026-12-07', '2026-12-08'] } };
    stored.log = [
      { chunk: last.id, tempo: 66, acc: 1, clean: true, at: '2026-12-07T09:00:00.000Z' },
      { chunk: last.id, tempo: 70, acc: 1, clean: true, at: '2026-12-08T09:00:00.000Z' },
      { chunk: prev.id, tempo: 50, acc: 0.8, clean: false, bar: prev.from, at: '2026-12-08T09:05:00.000Z' },
    ] as PlanState['log'];
    // through JSON, as the device stores it
    const plan = adoptBalanced(JSON.parse(JSON.stringify(stored)) as PlanState, pMay, 'piece:lib:behr-in-may');
    expect(isBalanced(plan)).toBe(true);
    expect(plan.bps!.rev).toBe(true);
    // the two units the classic coach had open are the scheduler's first two (copies of them open with them)
    expect(plan.bps!.opened).toBeGreaterThanOrEqual(2);
    expect(openBars(plan)).toContain(prev.from);
    expect(openBars(plan)[openBars(plan).length - 1]).toBe(n - 1);
    // the classic session fields are gone
    expect(plan.warm).toEqual([]);
    expect(plan.upsInRow).toBe(0);
    expect(plan.repsOnCursor).toBe(0);
    expect(plan.trouble).toBeUndefined();
    // the takes landed on their own bars: the last unit's bars sit near ♩70, the first unit's bars have no evidence
    const est = (b: number) => plan.bps!.est[plan.bps!.canon?.[n - 1 - b] ?? n - 1 - b];
    const mu70 = Math.log(70 / tMay);
    for (let b = last.from; b <= last.to; b++) if (writtenBar(plan.bps, b) === b || writtenBar(plan.bps, b) >= last.from) expect(Math.abs(est(b).mu - mu70)).toBeLessThan(0.25);
    // (a bar whose material is played only before the open units: no evidence)
    const fresh = [...Array(n).keys()].filter((b) => [...Array(n).keys()].every((x) => writtenBar(plan.bps, x) !== writtenBar(plan.bps, b) || x < prev.from));
    expect(fresh.length).toBeGreaterThan(0);
    for (const b of fresh) expect(est(b).t).toBeLessThan(0);
    // the first take is in the open part
    const t = nextTask(plan)!;
    expect(t.from).toBeGreaterThanOrEqual(prev.from);
    // migrated once: adopting it again changes nothing
    expect(adoptBalanced(plan, pMay, 'piece:lib:behr-in-may')).toBe(plan);
    // the trouble memory is derived from the log in the piece's bars
    expect(troubleBars(plan).every((b) => b >= 0 && b < n)).toBe(true);
  });

  const ids = ['behr-in-may', 'minuet-g-anh114'];
  for (const lv of [0, 2, 4, 6]) {
    const x = LIB.filter((i) => i.level === lv && !ids.includes(i.id) && i.type !== 'etude').sort((a, b) => a.id.localeCompare(b.id))[0];
    if (x) ids.push(x.id);
  }
  const profiles: Profile[] = ['clean', 'mostly', 'ceiling', 'expert'];
  it('the sweep: the open part is a suffix, no stall, misses never raise the ask, the line is the engine’s, the clean player and the expert reach the target', async () => {
    const bad: string[] = [];
    const rows: string[] = [];
    for (const id of ids) {
      const item = LIB.find((x) => x.id === id)!;
      const p = await loadLibraryPiece(item);
      const target = libraryTarget(item, p);
      for (const pr of profiles) {
        const r = run(id, p, target, pr, 20261211 + id.length * 31 + profiles.indexOf(pr), pr === 'clean' || pr === 'expert' ? 14 : 6);
        bad.push(...r.bad);
        rows.push(`${id} ${pr}: opened ${r.opened}/${r.n} reached ${r.reachedAt} top ♩${r.topRun}/${target}`);
        if (pr === 'clean' || pr === 'expert') {
          if (r.reachedAt === null) bad.push(`${id} ${pr}: never reached the target (${rows[rows.length - 1]})`);
        }
      }
    }
    if (process.env.NOSTALL_PRINT) console.log(rows.join('\n'));
    expect(bad).toEqual([]);
  }, 600_000);
});
