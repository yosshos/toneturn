// SPEC-SESSION-FRAME (owner rule: Hebrew never reorders a tempo or a range): the rendered frame, ENTRY and EXIT, he + en.
// Every bar range ("20–21"), tempo ("♩85"), percentage and "+N" sits in an LTR isolate of its own (<bdi dir="ltr">, no
// wrap), and no isolate holds a list or punctuation between tokens ("20–21, ♩85" = two isolates, the comma outside both).
// Lines checked: the plan, the headline and the small line, the scope, the goals and their values, "Left", Next.
import { describe, expect, it } from 'vitest';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { Chunk, PlanState } from '../src/engine/piece/coach';
import type { Piece } from '../src/engine/piece/score';
import { pieceSummary, sessionStartOf, type SummaryTake } from '../src/engine/piece/summary';
import { pieceFrame } from '../src/engine/sessionFrame/piece';
import type { Frame } from '../src/engine/sessionFrame/model';
import { SessionFrame } from '../src/ui/session/SessionFrame';
import { readFileSync } from 'node:fs';

const ch = (id: string, from: number, to: number, best: number, o: Partial<Chunk> = {}): Chunk => ({ id, kind: 'chunk', from, to, tempo: best || 40, status: 'open', best, ...o });
const plan = (chunks: Chunk[], o: Partial<PlanState> = {}): PlanState => ({ target: 112, backward: false, chunks, order: chunks.map((c) => c.id), day: '2026-12-05', done: false, log: [], ...o });
const piece24 = { title: 'T', bars: Array.from({ length: 24 }, (_, i) => ({ number: String(i + 1), start: i * 3, beats: 3 })), notes: [] } as unknown as Piece;
const T0 = Date.parse('2026-12-05T10:00:00.000Z');
let n = 0;
const take = (o: Partial<SummaryTake>): SummaryTake => ({ at: new Date(T0 + ++n * 30_000).toISOString(), durMs: 20_000, src: 'midi', kind: 'rep', chunk: 'c0', from: 0, to: 3, tempo: 60, clean: false, acc: 0.9, ...o });

const TOKEN = /♩\d+|\d+[–-]\d+|[+−]?\d+%|\+\d+/g;
const ONE = /^(♩\d+|\d+[–-]\d+|[+−]?\d+%|\+\d+)$/;

/** The text outside every <bdi> and the contents of each <bdi dir="ltr">. */
function split(html: string): { outside: string; isolates: string[] } {
  const isolates: string[] = [];
  const outside = html.replace(/<bdi dir="ltr">([^<]*)<\/bdi>/g, (_, x: string) => (isolates.push(x), ' ')).replace(/<svg[\s\S]*?<\/svg>/g, ' ');
  return { outside: outside.replace(/<[^>]+>/g, ' '), isolates };
}

function frames(): Frame[] {
  const start = plan([ch('c0', 0, 3, 56), ch('c1', 4, 7, 0), ch('c2', 8, 11, 0)]);
  const end = plan([ch('c0', 0, 3, 66), ch('c1', 4, 7, 50), ch('c2', 8, 11, 0)], { log: [{ at: '2026-12-01T10:00:00.000Z', chunk: 'c0', tempo: 40, acc: 1, clean: true }] });
  const s0 = sessionStartOf(start, 24, [
    { from: 0, to: 3, bpm: 98 },
    { from: 4, to: 7, bpm: null },
  ]);
  const takes = [take({ acc: 0.82 }), take({ acc: 0.97, clean: true, tempo: 66 }), take({ chunk: 'c1', from: 4, to: 7, tempo: 50, acc: 0.96, clean: true })];
  const data = pieceSummary({ bars: 24, start: s0, end, takes, activeMs: 18 * 60_000 });
  const title = { en: 'Minuet in G', he: 'מינואט בסול מז׳ור' };
  const now = new Date(T0 + 3_600_000);
  const next = { stage: 'tempo', task: { chunk: 'c2', kind: 'chunk', from: 19, to: 20, tempo: 85 } } as never;
  const exit = pieceFrame({ mode: 'exit', plan: end, piece: piece24, title, now, session: { id: 's-1', startedAt: takes[0].at, activeMs: 18 * 60_000, start: s0, takes }, summary: data, next });
  const entry = pieceFrame({ mode: 'entry', plan: end, piece: piece24, title, now: new Date(T0 + 30 * 3_600_000), next });
  return [entry, exit];
}

describe('the frame isolates every range and tempo on its own (he + en)', () => {
  const fs = frames();
  it('the fixtures carry the lines under test (a range with a tempo in Next and in the goals)', () => {
    const exit = fs[1];
    expect(exit.next?.en).toBe('Next: bars 20–21, ♩85');
    expect(exit.next?.he).toBe('הבא: תיבות 20–21, ♩85');
    expect(exit.goals[0].text.he).toMatch(/1–4 ב־♩98/);
  });
  for (const f of fs)
    for (const lang of ['he', 'en'] as const)
      it(`${f.mode} · ${lang}`, () => {
        const html = renderToStaticMarkup(h(SessionFrame, { mode: f.mode, frame: f, lang, onBack: () => {}, onStart: () => {}, onDone: () => {}, practise: { label: { en: 'Practice bar 21', he: 'לתרגל את תיבה 21' }, go: () => {} } }));
        const { outside, isolates } = split(html);
        // nothing left bare: every token is inside an isolate (the chart's own SVG text is LTR already)
        expect(outside.match(TOKEN) ?? []).toEqual([]);
        // each isolate is exactly one token: no list, no comma, no second token
        for (const x of isolates) expect(x, `isolate "${x}"`).toMatch(ONE);
        // the Next line: the range and the tempo are two isolates, the comma between them outside both
        if (f.mode === 'exit') expect(html).toMatch(/<bdi dir="ltr">20–21<\/bdi>, \u2060?<bdi dir="ltr">♩85<\/bdi>/); // the word joiner (glueTempo) is invisible
      });
  it('an isolate never wraps (frame.css)', () => {
    const css = readFileSync('src/ui/session/frame.css', 'utf8');
    expect(css).toMatch(/\.sf bdi[^{]*\{[^}]*white-space: nowrap/);
  });
});
