// Owner 2026-12-18 (Czerny op.599 no.21, live 0.223): four things at the end of a take.
//   2. the score scrolls to the next passage while Toni speaks (not at the count-in);
//   3. the stage line follows the live task ("Last stage: the whole piece" stood over a take of bars 25-28);
//   4. a whole run played WITHOUT the repeats got no feedback (graded against the 64 played-out bars: "not played").
// (1, Toni's silent line, is in speechCapProgress.test.ts / kokoro.test.ts.)
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { analyzeTake, expTimeMs } from '../src/engine/drills/analyze';
import type { Drill, PlayedNote } from '../src/engine/drills/types';
import { initPlan } from '../src/engine/piece/coach';
import { PIANO } from '../src/engine/piece/instrument';
import { withoutRepeats } from '../src/engine/piece/repeats';
import type { Piece, PieceBar, PieceNote } from '../src/engine/piece/score';
import { flowTask, initFlow, meet } from '../src/engine/piece/stages';
import { POOR_RUN_ACC, notPlayed, pieceTake, preferNoRepeats } from '../src/engine/piece/take';
import { chunkDrill } from '../src/engine/piece/toDrill';
import { stageLineOf, type PieceStageSummary } from '../src/ui/pieceStage';

const BPM = 60;
const CAL = { latencyMs: 0, velMin: 20, velMax: 110 };

/** Bars in playing order: [printed number, written index, notes, signs]. */
function played(bars: [string, number, [number, number, number][], PieceBar['rep']?][]): Piece {
  const notes: PieceNote[] = bars.flatMap(([, , ns], b) => ns.map(([midi, s, dur]) => ({ midi, start: b * 4 + s, dur, bar: b, hand: 'R' as const })));
  return { title: 'R', bars: bars.map(([number, w, , rep], b) => ({ number, w, start: b * 4, beats: 4, sig: [4, 4] as [number, number], ...(rep ? { rep } : {}) })), notes, fifths: 0, source: 'musicxml' };
}
const q = (m: number): [number, number, number][] => [[m, 0, 1], [m + 2, 1, 1], [m + 4, 2, 1], [m + 5, 3, 1]];
/** Four sections of four distinct bars, each |: :| (so played out 32 bars; without the repeats 16, the learner's run). */
function sectioned(): Piece {
  const rows: [string, number, [number, number, number][], PieceBar['rep']?][] = [];
  for (let s = 0; s < 4; s++) {
    for (let pass = 0; pass < 2; pass++)
      for (let k = 0; k < 4; k++) {
        const num = String(s * 4 + k + 1);
        rows.push([num, s * 4 + k, q(48 + s * 5 + k * 2), k === 0 ? { start: true } : k === 3 ? { end: true } : undefined]);
      }
  }
  return played(rows);
}
const exact = (d: Drill): PlayedNote[] => {
  const seen = new Set<string>();
  const out: PlayedNote[] = [];
  for (const n of d.notes) {
    const k = `${n.pitch}@${n.beat}`;
    if (seen.has(k)) continue;
    seen.add(k);
    const on = expTimeMs(d, n.beat, BPM);
    out.push({ pitch: n.pitch, on, off: on + n.dur * (60000 / BPM) * 0.9, vel: 70 });
  }
  return out;
};

describe('item 4: a whole run without the repeats is read against the version without them', () => {
  const full = sectioned();
  const nr = withoutRepeats(full)!;
  const plan = initPlan(full, { target: BPM }, '2026-12-18');
  const flow = meet(initFlow(full, plan, 'strict'));
  const ft0 = flowTask(plan, flow, full);
  const lastFull = full.bars.length - 1;
  const lastNr = nr.piece.bars.length - 1;
  const ftOf = (to: number) => ({ ...ft0, task: { ...ft0.task!, from: 0, to, tempo: BPM, kind: 'review' as const }, pre: undefined, memory: undefined });
  const takeOf = (p: Piece, to: number, pl: PlayedNote[], noRep: boolean) => {
    const d = chunkDrill(p, 'x', 0, to, BPM);
    const m = { ...analyzeTake(d, BPM, pl, CAL), src: 'midi' as const };
    return { d, m, out: pieceTake({ p, plan, flow, ft: ftOf(to), drill: d, m, played: pl, cal: CAL, inst: PIANO, src: 'midi', bpm: BPM, flexible: false, lang: 'en', now: new Date('2026-12-18T10:00:00Z'), day: '2026-12-18', ...(noRep ? { noRep: { map: nr.map, to: lastFull } } : {}) }) };
  };
  // the learner plays the piece without its repeats
  const nrDrill = chunkDrill(nr.piece, 'x', 0, lastNr, BPM);
  const played16 = exact(nrDrill);

  it('the premise: graded against the played-out bars the run is void (the owner’s "Not played", no feedback)', () => {
    const first = takeOf(full, lastFull, played16, false);
    expect(first.out.kind, `accuracy ${first.m.accuracy.toFixed(2)}`).toBe('void');
    expect(notPlayed(first.m)).toBe(true);
  });
  it('...read against the version without the repeats it is a clean full run: preferNoRepeats picks it, and it is recorded as the whole piece', () => {
    const first = takeOf(full, lastFull, played16, false);
    const alt = takeOf(nr.piece, lastNr, played16, true);
    expect(preferNoRepeats(first.out, alt.m)).toBe(true);
    expect(alt.out.kind).toBe('rep');
    expect(alt.out.clean).toBe(true);
    const e = alt.out.plan.log[alt.out.plan.log.length - 1];
    expect([e.from, e.to]).toEqual([0, lastFull]);
  });
  it('a run that is poor against BOTH versions is not rescued (pass rules unchanged): wrong notes stay not clean', () => {
    const wrong = played16.map((n, i) => (i % 2 ? { ...n, pitch: n.pitch + 1 } : n)); // every second note wrong
    const first = takeOf(full, lastFull, wrong, false);
    const alt = takeOf(nr.piece, lastNr, wrong, true);
    expect(first.out.clean).toBe(false);
    expect(alt.out.clean).toBe(false);
    // whichever is picked, no clean run is made out of it
    const pick = preferNoRepeats(first.out, alt.m) ? alt.out : first.out;
    expect(pick.clean).toBe(false);
  });
  it('a run that is fine against the repeats version stays as it is', () => {
    const pl = exact(chunkDrill(full, 'x', 0, lastFull, BPM));
    const first = takeOf(full, lastFull, pl, false);
    expect(first.out.clean).toBe(true);
    const alt = takeOf(nr.piece, lastNr, pl, true);
    expect(preferNoRepeats(first.out, alt.m)).toBe(false);
  });
  it('preferNoRepeats, the rule: void or under POOR_RUN_ACC and the alternative better and really played', () => {
    const m = (accuracy: number, missing = 0, n = 20) => ({ accuracy, missing, perNote: Array.from({ length: n }, () => ({}) as never) });
    expect(preferNoRepeats({ kind: 'void', m: m(0.2) }, m(0.9))).toBe(true);
    expect(preferNoRepeats({ kind: 'rep', m: m(POOR_RUN_ACC - 0.05) }, m(0.9))).toBe(true);
    expect(preferNoRepeats({ kind: 'rep', m: m(POOR_RUN_ACC) }, m(0.99))).toBe(false); // not poor
    expect(preferNoRepeats({ kind: 'rep', m: m(0.3) }, m(0.2))).toBe(false); // the alternative is worse
    expect(preferNoRepeats({ kind: 'void', m: m(0.1) }, m(0.1, 18))).toBe(false); // the alternative is not played either
  });
  it('wiring: Pieces reads the run against the no-repeats version through the same path as the chip, and a void take is spoken', () => {
    const p = readFileSync('src/ui/Pieces.tsx', 'utf8');
    expect(p).toMatch(/preferNoRepeats\(out, altM\)/);
    expect(p).toMatch(/redoNr\.current = \{ m: altM/);
    expect(p).toMatch(/void say\(\[voidLn\], undefined, \{ quick: true, read: onScreen \}\)/);
  });
});

describe('item 3: the stage line follows the live task', () => {
  const piece = played(Array.from({ length: 32 }, (_, b) => [String(b + 1), b, q(60)] as [string, number, [number, number, number][]]));
  const s: PieceStageSummary = { stage: 'tempo', final: true, tempo: 101, target: 120, remaining: { en: 'one clean run at ♩120', he: 'ריצה נקייה אחת ב־♩120' } };
  it('a take of bars 25-28: "Whole piece ♩101 of ♩120 · now bars 25–28", never "Last stage"', () => {
    const l = stageLineOf(s, { from: 24, to: 27 }, piece, 'en', false)!;
    expect(l.kind).toBe('live');
    expect(l).toMatchObject({ tempo: 101, target: 120, remaining: null, bars: { word: 'bars', range: '25–28' } });
    const he = stageLineOf(s, { from: 24, to: 27 }, piece, 'he', false)!;
    expect(he.bars).toEqual({ word: 'תיבות', range: '25–28' });
  });
  it('a single bar; a real whole-piece run at the final stage keeps "Last stage" with what is left', () => {
    expect(stageLineOf(s, { from: 4, to: 4 }, piece, 'en', false)!.bars).toEqual({ word: 'bar', range: '5' });
    const whole = stageLineOf(s, { from: 0, to: 31 }, piece, 'en', true)!;
    expect(whole).toMatchObject({ kind: 'last', remaining: 'one clean run at ♩120', bars: null });
  });
  it('a whole-piece run before the final stage is not "Last stage"; no clean whole run yet: no line', () => {
    expect(stageLineOf({ ...s, stage: 'parts', final: false }, { from: 0, to: 31 }, piece, 'en', true)!.kind).toBe('live');
    expect(stageLineOf({ ...s, tempo: null }, { from: 0, to: 3 }, piece, 'en', false)).toBeNull();
  });
  it('a passage across a repeat stays plain text (no list inside an isolate)', () => {
    const rep = played([['1', 0, q(60), { start: true }], ['2', 1, q(62), { end: true }], ['1', 0, q(60), { start: true }], ['2', 1, q(62), { end: true }], ['3', 2, q(64)]]);
    const l = stageLineOf(s, { from: 1, to: 2 }, rep, 'en', false)!;
    if (l.bars && 'text' in l.bars) expect(l.bars.text.length).toBeGreaterThan(0);
    else expect(l.bars).toMatchObject({ word: expect.any(String), range: expect.stringMatching(/^[^\s,]+$/) });
  });
  it('wiring: the line renders the live kind, the bars range in its own isolate, the word outside', () => {
    const p = readFileSync('src/ui/Pieces.tsx', 'utf8');
    expect(p).toMatch(/data-stage-line=\{stageLine\.kind\}/);
    expect(p).toMatch(/<bdi dir="ltr">\{stageLine\.bars\.range\}<\/bdi>/);
    expect(p).toMatch(/const stageLine = stageLineOf\(stageNow, liveBars,/);
    expect(p).not.toMatch(/Last stage: the whole piece to tempo, '\}\s*\n\s*<bdi dir="ltr">\{`♩\$\{stageNow/);
  });
});

describe('item 2: the score scrolls to the next passage at the take’s end', () => {
  const p = readFileSync('src/ui/Pieces.tsx', 'utf8');
  const sv = readFileSync('src/ui/ScoreView.tsx', 'utf8');
  it('ScoreView scrolls on its own scrollKey (the marks stay: focusKey, which clears them, is not touched)', () => {
    expect(sv).toMatch(/scrollKey\?: string \| number/);
    expect(sv).toMatch(/\[focusKey, scrollKey, rangeFrom, geo, fitW\]/);
    expect(sv).toMatch(/useEffect\(\(\) => setCleared\(null\), \[focusKey\]\)/);
  });
  it('after a take: the next task’s range is previewed whatever the brief, and the key moves, before the line is said or a rest asked', () => {
    const i = p.indexOf('if (nft.task) setPreview({ from: nft.task.from, to: nft.task.to });');
    expect(i).toBeGreaterThan(0);
    expect(p.indexOf('setPeek((n) => n + 1);')).toBeGreaterThan(i);
    expect(p.indexOf('if (o.rest) {', i)).toBeGreaterThan(p.indexOf('setPeek((n) => n + 1);'));
    expect(p).toMatch(/scrollKey=\{peek\}/);
  });
});

// Addendum 2026-12-18 (Hanon No. 6, live 0.223): the approved Listen and Clear-marks buttons were "missing". The cause: the take
// frame (html[data-taking], owner 2026-12-18 "the score takes the screen") hid the whole listen row and the tools row under the
// score for a timed take, and the Clear button existed only while marks were on the staff; hands-free practice spends nearly all
// its time in that frame. Now the tools row is always part of the piece screen and stays in the take frame.
describe('Listen and Clear are reachable in the take frame', () => {
  const p = readFileSync('src/ui/Pieces.tsx', 'utf8');
  const sv = readFileSync('src/ui/ScoreView.tsx', 'utf8');
  const path = readFileSync('src/path.css', 'utf8');
  const fb = readFileSync('src/feedback.css', 'utf8');
  it('the piece coach asks for the always-there tools row, with a Listen in it', () => {
    expect(p).toMatch(/toolsAlways\s/);
    expect(p).toMatch(/data-piece-listen-take="1"/);
    expect(p).toMatch(/onClick=\{\(\) => \(pause\(\), setListenGo\(\(n\) => n \+ 1\)\)\}/);
  });
  it('ScoreView renders the row (Clear dimmed while nothing is marked) when asked, and other screens keep marks-only', () => {
    expect(sv).toMatch(/\(marksShown \|\| toolsAlways\) && !hideNotes && !sung/);
    expect(sv).toMatch(/<ClearMarksButton lang=\{lang\} onClick=\{clearHere\} idle=\{!marksShown\} \/>/);
  });
  it('the take frame no longer hides the tools row (only the marks legend of a timed take)', () => {
    expect(path).toMatch(/html\[data-taking\] \.pc-practice\.pc-fit:not\(:has\(> \.wait-mode\)\) > \.k-legend-1 \{ display: none; \}/);
    expect(path).not.toMatch(/:is\(\.mark-legend, \.score-clear-row\)/);
    // allow-listed in the frame, shown there even when idle; hidden outside it while idle (the ready screen keeps its height)
    expect(readFileSync('src/kit.css', 'utf8')).toMatch(/:not\(\.score-clear-row\)/);
    expect(fb).toMatch(/html\[data-taking\] \.score-clear-row\.is-idle \{ display: flex; \}/);
    expect(fb).toMatch(/\.score-clear-row\.is-idle \{ display: none; \}/);
  });
  it('inside the frame the row floats over the score’s bottom edge: no height taken (the score keeps its 85 %)', () => {
    expect(path).toMatch(/html\[data-taking\] \.pc-practice\.pc-fit > \.score-clear-row \{[^}]*margin-block-start: -26px;[^}]*pointer-events: none/);
    expect(fb).toMatch(/\.ml-clear\.idle \{ color:/); // dimmed by colour (a floating pill stays opaque over the staff)
  });
  it('the paused screen keeps Listen (the take frame’s Listen pauses, then plays there)', () => {
    expect(p).toMatch(/\{!ft\.memory && \(\s*<PieceListen\s+startKey=\{listenGo\}/);
    expect(readFileSync('src/ui/PieceListen.tsx', 'utf8')).toMatch(/startKey\?: number/);
  });
});
