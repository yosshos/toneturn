// Owner 2026-12-09: the timing lines after the noteheads came and went from take to take. 8a7c301de had drawn each note
// against the take's own steady offset (steadyOffset / steadyResults / steadied, display only), so a take sitting ~150 ms
// behind the click — an output delay the route's calibration did not cover — showed no lag, and one a little uneven
// flickered. The root fix is the route (a new output device asks for calibration: audio/outputDevice.ts); the marks show
// every note's true offset, as the grade reads it, on every take. Swept over tempo bands, verdicts, lengths, staff / tab
// and the review / live layers.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { markOf, markWin, softTick } from '../src/engine/noteMarks';
import { thresholds, tempoBand } from '../src/engine/drills/analyze';
import { drawMarks, type MarkSpot } from '../src/ui/markLayer';
import { DEVICE_ONLY_ABOVE, outputLagMs } from '../src/engine/latency';
import type { NoteResult } from '../src/engine/drills/types';

// ── a minimal SVG DOM: what drawMarks touches ──
type Node = { tag: string; attrs: Record<string, string>; kids: Node[]; textContent: string; parent: Node | null };
const mk = (tag: string): Node => ({ tag, attrs: {}, kids: [], textContent: '', parent: null });
const api = (n: Node): unknown => ({
  setAttribute: (k: string, v: string) => void (n.attrs[k] = String(v)),
  getAttribute: (k: string) => n.attrs[k] ?? null,
  appendChild: (c: { __n: Node }) => (c.__n.parent = n, n.kids.push(c.__n), c),
  insertBefore: (c: { __n: Node }) => (c.__n.parent = n, n.kids.push(c.__n), c),
  get childNodes() {
    return n.kids;
  },
  set textContent(v: string) {
    n.textContent = v;
  },
  querySelector: (sel: string) => {
    const cls = sel.split(',').map((s) => s.trim().replace(/^g\./, ''));
    const hit = n.kids.find((k) => k.tag === 'g' && cls.some((c) => (k.attrs.class ?? '').split(' ').includes(c)));
    return hit ? { remove: () => void n.kids.splice(n.kids.indexOf(hit), 1) } : null;
  },
  __n: n,
});
(globalThis as unknown as { document: unknown }).document = { createElementNS: (_ns: string, tag: string) => api(mk(tag)), documentElement: { dataset: {} } };
const all = (n: Node): Node[] => [n, ...n.kids.flatMap(all)];
const ticks = (svg: Node) => all(svg).filter((x) => (x.attrs.class ?? '').split(' ').includes('mk-tick'));

/** A take of `n` right notes, every one `lag` ms off the click (± a few ms of human scatter when `jitter`). */
function take(n: number, lag: number, jitter: number): NoteResult[] {
  return Array.from({ length: n }, (_, i) => {
    const dev = lag + (jitter ? ((i * 7) % (2 * jitter + 1)) - jitter : 0);
    return { exp: { pitch: 60 + (i % 12), beat: i / 2, dur: 0.5, hand: 'R' as const }, played: { pitch: 60 + (i % 12), on: i * 250 + dev, off: null, vel: 70 }, dev, ok: true };
  });
}
const spotsOf = (per: NoteResult[], win: number): MarkSpot[] => per.map((r, i) => ({ mark: markOf(r, win)!, x: 20 + i * 18, y: 40, hw: 5, dev: r.dev, win, text: '3' }));

describe('every note is marked against the click as heard, consistently on every take', () => {
  for (const nps of [2, 4, 7])
    for (const verdict of ['clean', 'not'] as const)
      for (const n of [6, 15, 29])
        for (const kind of ['staff', 'tab'] as const)
          for (const layer of ['mk-layer', 'mk-live'] as const)
            it(`nps ${nps}, ${verdict}, ${n} notes, ${kind} ${layer}`, () => {
              const sdLim = thresholds(tempoBand(nps)).sd;
              const win = markWin({ nps, sdLim, verdict, ...(verdict !== 'clean' ? { timingFail: true as const } : {}) });
              // played exactly on the heard click: no tick anywhere
              const svg0 = api(mk('svg')) as { __n: Node };
              drawMarks(svg0 as unknown as SVGSVGElement, spotsOf(take(n, 0, 0), win), kind, layer);
              expect(ticks(svg0.__n)).toHaveLength(0);
              // 60 ms late all through: a tick on every note, take after take (no averaging, no flicker)
              for (const jitter of [0, 4, 9]) {
                const svg = api(mk('svg')) as { __n: Node };
                const per = take(n, 60, jitter);
                drawMarks(svg as unknown as SVGSVGElement, spotsOf(per, win), kind, layer);
                const notes = all(svg.__n).filter((x) => x.attrs['data-mark']);
                expect(notes).toHaveLength(n);
                for (const g of notes) expect(ticks(g).length, `jitter ${jitter}`).toBeGreaterThanOrEqual(1);
                // each tick is late, and a strong one exactly when the grade's window is passed
                for (const r of per) expect(markOf(r, win) === 'late' || softTick(r.dev, win) === 'late').toBe(true);
              }
            });

  it('nothing in the display layer averages a take\'s offset away (sources)', () => {
    const nm = readFileSync('src/engine/noteMarks.ts', 'utf8');
    expect(nm).not.toMatch(/steadyOffset|steadyResults/);
    const ml = readFileSync('src/ui/markLayer.ts', 'utf8');
    expect(ml).not.toMatch(/steadied|steadyOffset/);
    const dt = readFileSync('src/ui/DrillTake.tsx', 'utf8');
    expect(dt).not.toMatch(/steadyResults/);
    // the tab reads the take's own per-note results; the shared staff (TakeStaff, staff part 4: the old DrillStaff's copy
    // is gone) reads them too — raw, never steadied
    expect(dt.match(/const perNote = result \? result\.perNote : \[\];/g)?.length).toBe(1);
    const ts = readFileSync('src/ui/TakeStaff.tsx', 'utf8');
    expect(ts).not.toMatch(/steady/);
    expect(ts).toMatch(/const rs = alongGraded \? \[\.\.\.result\.perNote, \.\.\.alongGraded\.m\.perNote\] : result\.perNote;/);
  });
});

describe('outputLagMs: a steady lag past a human habit offers calibration (it never changes a mark)', () => {
  it('names the take\'s median offset, rounded to 10 ms, when three in four notes are that late', () => {
    expect(outputLagMs(take(12, 155, 9).map((r) => r.dev))).toBe(160);
    expect(outputLagMs([130, 140, 150, 160, 170, -5])).toBe(150);
  });
  it('a habit (within DEVICE_ONLY_ABOVE), an uneven take or too few notes: no offer', () => {
    expect(outputLagMs(take(12, DEVICE_ONLY_ABOVE, 0).map((r) => r.dev))).toBeNull();
    expect(outputLagMs(take(12, -30, 9).map((r) => r.dev))).toBeNull();
    expect(outputLagMs([200, -150, 210, -160, 220, 190, -170, 205])).toBeNull();
    expect(outputLagMs([150, 160, 170])).toBeNull();
    expect(outputLagMs([null, undefined, 150, 160, 170])).toBeNull();
  });
});
