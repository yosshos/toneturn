// SPEC-REPERTOIRE-READING §7.2 (P8): does the Repertoire and Sight-reading measure track true skill? Synthetic learners
// (measure/sim/repReadSim.ts) practise the piano library and the daily sight dose for 16 weeks through the real engine
// (repertoireArea, readingArea, the shelf, the rounds, the session-end store). The engine invariants are hard tests; the
// §7.2 table's targets are measured and printed, and a target that fails is `it.fails` with the measured number in its
// comment — the rule is never tuned to make it pass (owner: the pass rule is frozen; a finding goes to the report).
//
//   TZ=UTC npx vitest run tests/repReadSim.test.ts --silent=false        (prints the report; a quarter scale, ≈ 35 s)
//   RR_SCALE=1 …  the full 440 learners (≈ 4.5 min on one worker): the numbers in the comments below
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { makeLearners, simulateRR, uploadCandidates, type ProfileName, type RRResult } from '../src/engine/measure/sim/repReadSim';
import { loadLibraryPiece } from '../src/content/classicalLibrary';
import { libraryTarget } from '../src/engine/piece/libraryTarget';
import { CREDIT_LESS } from '../src/engine/piece/repState';
import { spearman } from '../src/engine/encore/calibration';
import type { Piece } from '../src/engine/piece/score';
import { startedWords, toLevelHint } from '../src/ui/SkillMap';
import type { AreaRow } from '../src/engine/progressView';

// the suite runs a quarter of the learners (≈ 35 s); RR_SCALE=1 is the full §7.2 run (440 learners, ≈ 4.5 min)
const SCALE = Number(process.env.RR_SCALE ?? 0.25);
const N = (n: number) => Math.max(2, Math.round(n * SCALE));
const COUNTS: Record<ProfileName, number> = {
  typical: N(200),
  'dose-only': N(30),
  'slow-careful': N(30),
  'fast-sloppy': N(30),
  'easy-agile': N(30),
  memoriser: N(30),
  reader: N(20),
  returner: N(30),
  'upload-gamer': N(20),
  teacher: N(20),
};
const WEEKS = 16;

const R: Record<string, RRResult[]> = {};
let crashes: string[] = [];
/** rr-no-zero: every Repertoire / Sight-reading line a learner saw that shows a zero count after real practice. */
const zeros: string[] = [];
let linesSeen = 0;
const ZERO = /(^|[^\d.])0([^\d.]|$)/;
function sweepRow(row: AreaRow) {
  for (const lang of ['en', 'he'] as const) {
    const ws = [row.level === null ? startedWords(row, lang) : '', toLevelHint(row, lang)].map((w) => w.replace(/Level 0|רמה 0/g, 'Level'));
    linesSeen++;
    for (const w of ws) if (w && ZERO.test(w) && zeros.length < 20) zeros.push(`${row.area} ${lang}: ${w}`);
  }
}
const of = (p: ProfileName) => R[p] ?? [];
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN);
const f2 = (x: number | null | undefined) => (x === null || x === undefined || Number.isNaN(x) ? '—' : x.toFixed(2));
const lv = (x: number | null) => x ?? -1;

beforeAll(async () => {
  const uploads: { piece: Piece; target: number }[] = [];
  for (const it of uploadCandidates(4)) {
    const p = await loadLibraryPiece(it, 'en');
    uploads.push({ piece: p, target: libraryTarget(it, p) });
  }
  const learners = makeLearners(COUNTS, 20261210);
  for (const l of learners) {
    try {
      (R[l.profile] ??= []).push(simulateRR(l, { weeks: WEEKS, uploads, onRow: sweepRow }));
    } catch (e) {
      crashes.push(`${l.profile}#${l.id}: ${(e as Error).stack?.split('\n').slice(0, 3).join(' | ')}`);
    }
  }
  report();
}, 900_000);

/** Truth vs measure: Spearman, bias (measured − floor(true)), share null, per profile. */
function track(xs: RRResult[], which: 'rep' | 'read') {
  const tr = xs.map((r) => (which === 'rep' ? r.repTrue : r.readTrue));
  const ms = xs.map((r) => (which === 'rep' ? r.rep : r.read));
  const ok = xs.map((_, i) => i).filter((i) => ms[i] !== null);
  const rho = ok.length > 3 ? spearman(ok.map((i) => tr[i]), ok.map((i) => ms[i]!)) : null;
  const rhoAll = spearman(tr, ms.map(lv));
  const bias = mean(ok.map((i) => ms[i]! - Math.floor(tr[i])));
  return { n: xs.length, nullShare: 1 - ok.length / Math.max(1, xs.length), rho, rhoAll, bias, meanTrue: mean(tr), meanMeasured: mean(ok.map((i) => ms[i]!)) };
}

function report() {
  const lines: string[] = ['', '=== SPEC-REPERTOIRE-READING §7.2 simulation (P8) ===', `learners ${Object.values(R).flat().length}, ${WEEKS} weeks, crashes ${crashes.length}`];
  lines.push('profile        | n   | rep ρ(non-null) | rep ρ(null=-1) | rep bias | rep null | read ρ | read ρ(null=-1) | read bias | read null | learned/learner | ms/learner');
  for (const p of Object.keys(R) as ProfileName[]) {
    const xs = of(p);
    const a = track(xs, 'rep');
    const b = track(xs, 'read');
    lines.push(`${p.padEnd(14)} | ${String(xs.length).padEnd(3)} | ${f2(a.rho).padEnd(15)} | ${f2(a.rhoAll).padEnd(14)} | ${f2(a.bias).padEnd(8)} | ${(a.nullShare * 100).toFixed(0).padEnd(7)}% | ${f2(b.rho).padEnd(6)} | ${f2(b.rhoAll).padEnd(15)} | ${f2(b.bias).padEnd(9)} | ${(b.nullShare * 100).toFixed(0).padEnd(8)}% | ${f2(mean(xs.map((r) => r.learned))).padEnd(15)} | ${mean(xs.map((r) => r.ms)).toFixed(0)}`);
  }
  // slow-careful vs fast-sloppy (pairs of equal true skill)
  const sc = of('slow-careful');
  const fs = of('fast-sloppy');
  const pairs = sc.map((a, i) => [a, fs[i]] as const).filter(([, b]) => b);
  lines.push(`slow-careful vs fast-sloppy pairs: ${pairs.length}; careful > sloppy ${pairs.filter(([a, b]) => lv(a.rep) > lv(b.rep)).length}, equal ${pairs.filter(([a, b]) => lv(a.rep) === lv(b.rep)).length}, below ${pairs.filter(([a, b]) => lv(a.rep) < lv(b.rep)).length}; careful null ${sc.filter((r) => r.rep === null).length}; careful learned-with-no-credit pieces ${sc.reduce((s, r) => s + r.nullAfterLearn, 0)}`);
  const ea = of('easy-agile');
  lines.push(`easy-agile: rep levels ${JSON.stringify(count(ea.map((r) => r.rep)))}; bar missing 'character' ${ea.filter((r) => r.missing?.includes('character')).length}/${ea.length}; transfer cells mean ${f2(mean(ea.map((r) => r.xferCells ?? 0)))}; other areas ranked ${ea.filter((r) => Object.values(r.otherAreas ?? {}).some((x) => x !== null)).length}/${ea.length} ${JSON.stringify(ea[0]?.otherAreas ?? {})}`);
  const mem = of('memoriser');
  lines.push(`memorizer: reading levels ${JSON.stringify(count(mem.map((r) => r.read)))} (reads/learner ${f2(mean(mem.map((r) => r.reads)))})`);
  const rd = of('reader');
  lines.push(`reader: reading levels ${JSON.stringify(count(rd.map((r) => r.read)))}, repertoire levels ${JSON.stringify(count(rd.map((r) => r.rep)))}`);
  const dz = of('dose-only');
  lines.push(`dose-only (no k-read drills): reading levels ${JSON.stringify(count(dz.map((r) => r.read)))}`);
  const ty = of('typical');
  lines.push(`typical: reading levels ${JSON.stringify(count(ty.map((r) => r.read)))}, repertoire levels ${JSON.stringify(count(ty.map((r) => r.rep)))}`);
  const rt = of('returner');
  lines.push(`returner: rep unchanged ${rt.filter((r) => r.ret && r.ret.repBack === r.ret.repBefore).length}/${rt.length}, read unchanged ${rt.filter((r) => r.ret && r.ret.readBack === r.ret.readBefore).length}/${rt.length}, all learned in refresh ${rt.filter((r) => r.ret && r.ret.refreshAtBack === r.ret.learnedAtBack).length}/${rt.length}, all kept after one cold run ${rt.filter((r) => r.ret && r.ret.keptAfter === r.ret.learnedAtBack).length}/${rt.length}`);
  const ug = of('upload-gamer');
  lines.push(`upload-gamer: upload tier − floor(true): ${JSON.stringify(count(ug.map((r) => (r.uploadTier === null || r.uploadTier === undefined ? null : r.uploadTier - Math.floor(r.repTrue)))))}; rep − floor(true): ${JSON.stringify(count(ug.map((r) => (r.rep === null ? null : r.rep - Math.floor(r.repTrue)))))}`);
  const te = of('teacher').filter((r) => r.teach && r.teach.nMarked > 0);
  lines.push(`teacher (marks on ${te.length}/${of('teacher').length}): rank followed the marks ${te.filter((r) => lv(r.teach!.marked) > lv(r.teach!.before)).length}; undo restored the level ${te.filter((r) => r.teach!.undone === r.teach!.before).length}, the stored rank high-water ${te.filter((r) => r.teach!.hwAfterUndo === r.teach!.hwBefore).length}`);
  // challenge rises without rank (typical): the label of pieces started in weeks 13–16 vs weeks 1–4, and the rank's rise
  const rise = ty.map((r) => {
    const a = r.starts.filter((s) => s.day < 28).map((s) => s.level);
    const b = r.starts.filter((s) => s.day >= 84).map((s) => s.level);
    return { d: mean(b) - mean(a), rank: lv(r.weekly[r.weekly.length - 1] ?? null) - lv(r.weekly[3] ?? null) };
  }).filter((x) => !Number.isNaN(x.d));
  lines.push(`typical challenge: piece label weeks 13–16 minus weeks 1–4 = ${f2(mean(rise.map((x) => x.d)))} (rank rise ${f2(mean(rise.map((x) => x.rank)))}); learners whose pieces rose while the rank did not: ${rise.filter((x) => x.d > 0 && x.rank <= 0).length}/${rise.length}`);
  // the lag: weeks a ready Repertoire tier waited for its round is not observable here; the weekly level curve instead
  const wk = (w: number) => mean(ty.map((r) => lv(r.weekly[w] ?? null)));
  lines.push(`typical rep level by week (null=-1): ${[1, 3, 5, 7, 9, 11, 13, 15].map((w) => `w${w + 1} ${f2(wk(w))}`).join(', ')}`);
  lines.push(`invariants: rank above evidence ${sum((r) => r.noEvidenceRise)}, bar > 92 % ${sum((r) => r.fullBar)}, learned-with-no-credit pieces ${sum((r) => r.nullAfterLearn)}`);
  lines.push(`rr-no-zero: ${linesSeen} row lines swept, ${zeros.length} with a zero${zeros.length ? ': ' + zeros.slice(0, 3).join(' | ') : ''}`);
  if (crashes.length) lines.push('crashes:', ...crashes.slice(0, 5));
  console.log(lines.join('\n'));
}
const all = () => Object.values(R).flat();
const sum = (f: (r: RRResult) => number) => all().reduce((s, r) => s + f(r), 0);
function count(xs: (number | null)[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const x of xs) out[String(x)] = (out[String(x)] ?? 0) + 1;
  return out;
}

describe('§7.2 engine invariants (hard: a failure here is a bug, fixed at its root)', () => {
  it('no learner crashes the engine', () => {
    expect(crashes).toEqual([]);
  });
  it('a rank never stands above the evidence (no level higher than the best pass record)', () => {
    expect(sum((r) => r.noEvidenceRise)).toBe(0);
  });
  it('rr-no-full-bar: no bar drawn past 92 % below the top, on both areas, on every session of every learner', () => {
    expect(sum((r) => r.fullBar)).toBe(0);
  });
  it('rr-no-zero: no Repertoire or Sight-reading line shows a zero count after real practice (every session, en + he)', () => {
    expect(linesSeen).toBeGreaterThan(0);
    expect(zeros).toEqual([]);
  });
  it('the memoriser (the same k-read items over and over) gets no Reading level (W1 regression)', () => {
    expect(of('memoriser').every((r) => r.read === null)).toBe(true);
  });
  it('the returner: levels unchanged after 6 months away, every learned piece in refresh, kept after one clean cold run', () => {
    const rt = of('returner').filter((r) => r.ret);
    expect(rt.length).toBe(of('returner').length);
    for (const r of rt) {
      expect(r.ret!.repBack).toBe(r.ret!.repBefore);
      expect(r.ret!.readBack).toBe(r.ret!.readBefore);
      expect(r.ret!.refreshAtBack).toBe(r.ret!.learnedAtBack);
      expect(r.ret!.keptAfter).toBe(r.ret!.learnedAtBack);
    }
  });
  it('fast easy pieces only: Technique and the other areas get no level from transfer alone (transfer cap)', () => {
    for (const r of of('easy-agile')) expect(Object.values(r.otherAreas ?? {}).every((x) => x === null)).toBe(true);
  });
  // SPEC-ETUDES §4.2 (owner 2026-12-18): Études is a piece-fed area beside Repertoire. A learned étude counts in it at once
  // (it is the learner's own played music, not a transfer record: progressView.etudesRow reads no transfer), so the cap above
  // holds for it as for every drill area, and its level exists only where an étude was learned.
  it('fast easy pieces only: the Études level comes from a learned étude, never from transfer alone', () => {
    for (const r of of('easy-agile')) if (r.etudes && r.etudes.level !== null) expect(r.etudes.learned).toBeGreaterThan(0);
  });
  // SPEC-ETUDES §14: the Repertoire level is the lower of Pieces and Études once the catalogue holds every level. These learners
  // play pieces only, so the harness measures Repertoire › Pieces (`rep`) and the Repertoire level itself (`repAll`) is held by
  // the rule at no level while no étude is learned; it is never above the Pieces line.
  it('Repertoire is the lower of Pieces and Études: never above Pieces, none while no étude is learned', () => {
    for (const p of Object.keys(COUNTS) as ProfileName[]) for (const r of of(p)) {
      expect(lv(r.repAll)).toBeLessThanOrEqual(lv(r.rep));
      expect(r.repAll).toBeNull();
    }
  });
  it('teacher override (§2.10, §7.2): the rank follows the marks; undo restores the level and the stored high-water', () => {
    const te = of('teacher').filter((r) => r.teach && r.teach.nMarked > 0);
    expect(te.length).toBeGreaterThan(0);
    expect(te.some((r) => lv(r.teach!.marked) > lv(r.teach!.before))).toBe(true);
    for (const r of te) {
      expect(r.teach!.undone).toBe(r.teach!.before);
      expect(r.teach!.hwAfterUndo).toBe(r.teach!.hwBefore);
    }
  });
  it('a reader who plays few pieces: Repertoire does not rise (separation)', () => {
    for (const r of of('reader')) expect(lv(r.rep)).toBeLessThanOrEqual(1);
  });
});

// The sim is a pure function of its learner: no wall clock, no process state, no run order (12-14: a lone run and the CI suite
// agreed to the digit; the apparent run-order dependence was the syllabus-first merge between the two measurements).
describe('determinism', () => {
  it('the same learner gives the same result under another system clock and in another order', () => {
    const ls = makeLearners({ ...COUNTS, typical: 3 }, 20261210).filter((l) => l.profile === 'typical');
    const run = (xs = ls) => xs.map((l) => JSON.stringify({ ...simulateRR(l, { weeks: 8 }), ms: 0 }));
    const a = run();
    vi.useFakeTimers({ now: new Date('2031-03-01T03:00:00Z'), toFake: ['Date'] });
    try {
      expect(run()).toEqual(a);
    } finally {
      vi.useRealTimers();
    }
    expect(run([...ls].reverse()).reverse()).toEqual(a);
  });
});

// §7.2 targets: the table's "must show" rows. A row the engine misses today is `it.fails` with the measured numbers
// (full scale, RR_SCALE=1, 440 learners, 16 weeks, 2026-12-10); the finding and its proposal are in the P8 report. The
// pass rule is frozen (owner 2026-12-09): no constant is tuned here to turn a row green.
describe('§7.2 targets (measured)', () => {
  // 2026-12-14: rho 0.93, bias -0.50 after the one 95 % learned rule (8988a2d71, 369d4ec78). "In syllabus" first dropped it to
  // rho 0.71, bias -0.74 (2f4c9e874): the tie was only the level and the key, so a longer syllabus piece beat a shorter one of
  // another fill and strong learners started fewer pieces. The tie is now strict (library/syllabus.ts: the same level, key and
  // set of fills, a similar length) and the target holds again; tests/syllabusNeutral.test.ts pins that the rule changes nothing
  // measurable. Labels and the pass rule are untouched.
  // 2026-12-19 (owner decision: a learned étude counts only in Études, never also in Repertoire): the Repertoire pool loses the
  // études, 30 of 39 library pieces at L1 and 25 of 37 at L2 (L0 15/31, L3 17/36), so low levels have 9 and 12 pieces left and
  // fill slower; quarter scale now ρ 0.83 (was 0.93). A content thin-out at L1-L2, not a constant: the target stays, the row is
  // `it.fails` with the measured number until the Repertoire shelf at L1-L2 is filled (non-étude pieces) or the owner decides.
  it.fails('typical: Spearman(true, measured Repertoire) ≥ 0.85, |bias| ≤ 0.5 level, never null (quarter scale: ρ 0.83 after the étude split, was 0.93)', () => {
    const a = track(of('typical'), 'rep');
    expect(a.rho!).toBeGreaterThanOrEqual(0.85);
    expect(Math.abs(a.bias)).toBeLessThanOrEqual(0.5);
    expect(a.nullShare).toBe(0);
  });
  // full scale: 40 % of typical learners have no Reading level after 16 weeks (79/200; 98 % before §4.3's dose was built,
  // 2026-12-10); ρ(non-null) 0.85, ρ(null=−1) 0.79, bias −2.84. The dose now reads at the current tier and one above, 2:1
  // (channelPlan `tieredSight`); one read a day over 4–6 days a week still leaves many learners short of READING_PASS
  // (≥ 8 fresh attempts per level, on ≥ 3 sessions, clean well above 0.6) at ≥ 3 levels in 16 weeks.
  it.fails('typical: Reading tracks too, Spearman ≥ 0.85 with at most 10 % null (full scale: 40 % null)', () => {
    const b = track(of('typical'), 'read');
    expect(b.nullShare).toBeLessThanOrEqual(0.1);
    expect(b.rho!).toBeGreaterThanOrEqual(0.85);
  });
  // rule B (owner 2026-12-21; SPEC-REPERTOIRE-READING §7.2 amendment): "never null once a clean run reaches the credit floor
  // (acc × u ≥ CREDIT_LESS)". The slow-careful learner plays at u ≤ 0.6, under the 0.70 floor, so it earns no credit and
  // shows no level (full scale: 30/30 null, learned 0). A learner whose best run clears the floor is credited: pieceCreditRuleB.test.ts.
  it('slow-careful (u ≤ 0.6, under the credit floor): no credit by rule B, null (full scale: 30/30 null)', () => {
    expect(0.6).toBeLessThan(CREDIT_LESS);
    for (const r of of('slow-careful')) expect(r.rep).toBeNull();
  });
  // full scale: careful above sloppy in 2 of 30 pairs, equal 6, below 22. The run rule takes the best 2 clean runs, so a
  // 30 %-clean player is credited at full tempo; the careful player's u ≈ 0.6 sits below most floors (finding B).
  it.fails('slow-careful ranks above a fast-sloppy learner of equal true skill in most pairs (full scale: 2/30 above)', () => {
    const sc = of('slow-careful');
    const fs = of('fast-sloppy');
    const pairs = sc.map((a, i) => [a, fs[i]] as const).filter(([, b]) => b);
    expect(pairs.filter(([a, b]) => lv(a.rep) > lv(b.rep)).length).toBeGreaterThan(pairs.length / 2);
  });
  it('fast easy pieces only: Repertoire held back by the character condition (full scale: level ≤ 2, character missing 30/30)', () => {
    for (const r of of('easy-agile')) {
      expect(lv(r.rep)).toBeLessThanOrEqual(2);
      expect(r.missing ?? []).toContain('character');
    }
  });
  // full scale: 15/20 readers (8 fresh reads a day) had a Reading level under READING_PASS (0/20 before §4.3's dose,
  // 2026-12-10). Since the R2 rank switch (SPEC-SIGHT-READING-LADDER, reading measured like scales, 2026-12-13): 0/5 at
  // the quarter scale. The sim's reads are the daily sight dose (channelPlan: a new option, so a new item, every day, one
  // take each) plus the round; the rank now reads stage-c items per key over several measuring takes, and the dose's
  // rebuild as "one take of the current stage-c item in the stalest required key" (spec §8 Workout) is not built yet, so
  // no dose read reaches an item pass. Re-pin when the dose is rebuilt (the pass rule is frozen; nothing tuned).
  it.fails('reads a lot, plays few pieces: Reading rises (full scale: 15/20 with a level under READING_PASS; 0 since R2)', () => {
    expect(of('reader').filter((r) => r.read !== null).length).toBeGreaterThan(of('reader').length / 2);
  });
  it('upload gamer: Repertoire never above true skill + 1 (full scale: rep − floor(true) in [−4, 0])', () => {
    for (const r of of('upload-gamer')) if (r.rep !== null) expect(r.rep - Math.floor(r.repTrue)).toBeLessThanOrEqual(1);
  });
});
