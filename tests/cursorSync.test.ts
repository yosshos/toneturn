import { describe, expect, it } from 'vitest';
import { catalog, generate } from '../src/engine/drills/generate';
import { expTimeMs } from '../src/engine/drills/analyze';
import { clickPlan } from '../src/engine/drills/timeline';
import { subDrill } from '../src/engine/drills/stages';
import { cursorBeatAt, nowX, shareToPx } from '../src/engine/playhead';
import { drillPiece } from '../src/engine/notation/drillPiece';
import { layoutPiece } from '../src/engine/piece/layout';
import { cursorPos, type ScoreGeometry } from '../src/engine/piece/scoreCursor';
import type { Drill } from '../src/engine/drills/types';

// Owner 2026-11-28 (D major, 2 octaves, hands together, key session): "the cursor moved faster than the notes … it must
// ALWAYS be on the note that should be playing now." The cursor is a chain — the audio clock → the written beat
// (cursorBeatAt, the grader's expTimeMs) → the drawn bar and its heads (staff part 4: the shared staff — drillPiece, the
// piece layout, ScoreView's anchors and cursorPos) → the head's x on screen (shareToPx). Each link is checked here over a matrix of drills, tempos, feels, meters and click modes; the
// screen link (letterboxed SVG) is also checked in a real browser (e2e/playheadHeads.spec.ts).

const qOf = (d: Drill) => (d.pulse === 8 ? 0.5 : 1);
type Case = { label: string; d: Drill; bpm: number };

/** The shared staff's geometry for a drill (as ScoreView records it: each bar's heads by onset, `anchors`), the heads at
 *  any monotone x — what is checked is that the cursor reaches each head when its note is due and glides straight between. */
function staffOf(d: Drill) {
  const { piece } = drillPiece(d);
  const lay = layoutPiece(piece);
  const nb = piece.bars.length;
  const geo: ScoreGeometry = {
    height: 100,
    heads: new Map(),
    bars: lay.map((b, i) => {
      const ats = [...new Set([...b.hands.R, ...b.hands.L, ...(b.hands2?.R ?? []), ...(b.hands2?.L ?? [])].filter((e) => e.midis.length && !e.cont).map((e) => Math.round(e.at * 1e6) / 1e6))].sort((x, y) => x - y);
      return { x0: i / nb, x1: (i + 1) / nb, y0: 0, y1: 100, sys: i, anchors: ats.map((at) => ({ at, x: (i + 0.08 + 0.84 * Math.sqrt((at + 0.05) / (b.beats + 0.05))) / nb })) };
    }),
  } as unknown as ScoreGeometry;
  return { piece, lay, geo };
}

/** Assert the chain for one drill at one tempo; returns the worst miss (share of the width, ms) for the report. */
function check(c: Case): { items: number; ms: number } {
  const { d, bpm } = c;
  const qk = qOf(d);
  const { piece, geo } = staffOf(d);
  const fail = (what: string) => {
    throw new Error(`${c.label} @♩${bpm}: ${what}`);
  };
  // the click grid and the take's zero are on the same time map as the cursor (whatever clicks are silent)
  const plan = clickPlan(d, bpm);
  for (let b = 0; b < Math.ceil(d.beats); b++) {
    const t = plan.clicks[plan.countIn + b]?.t;
    if (t === undefined) fail(`no click for beat ${b}`);
    const dev = (t! - plan.responseAt) * 1000 - expTimeMs(d, b, bpm);
    if (Math.abs(dev) > 0.01) fail(`click ${b} is ${dev.toFixed(2)} ms off the beat the cursor and the grader use`);
  }
  let worst = { items: 0, ms: 0 };
  /** The cursor at `ms` after beat 0, as ScoreView places it (the take's beat in quarter beats → cursorPos). */
  // (to 5 places: the generator writes beats to 6, so a bar's last third ends at 3.999999 — a millionth of a beat, one frame)
  const at = (ms: number) => cursorPos(geo, piece.bars, Math.round(cursorBeatAt(d, bpm, ms) * qk * 1e5) / 1e5)?.left ?? -1;
  /** The head x of the onset `q` (quarter beats from the start), or null when no head starts there. */
  const headX = (q: number) => {
    const bi = piece.bars.findIndex((b, k) => k === piece.bars.length - 1 || q < b.start + b.beats - 1e-6);
    const a = geo.bars[bi]?.anchors?.find((x) => Math.abs(piece.bars[bi].start + x.at - q) < 1e-5);
    return a ? { bi, x: a.x * 100 } : null;
  };
  const onsets = [...new Set(d.notes.map((n) => Math.round(n.beat * 1e6) / 1e6))].sort((a, b) => a - b);
  onsets.forEach((w, oi) => {
    const h = headX(w * qk);
    if (!h) fail(`the onset at beat ${w} has no drawn head`);
    // at the moment the note sounds, the cursor stands on its head
    const due = expTimeMs(d, w, bpm);
    const miss = Math.abs(at(due) - h!.x) / 100;
    worst = { items: Math.max(worst.items, miss), ms: worst.ms };
    if (miss > 1e-5) fail(`at beat ${w} the cursor is at ${at(due).toFixed(3)}%, the head at ${h!.x.toFixed(3)}%`);
    // half-way to the next onset in the same bar: a straight glide between the two heads, in the notes' own time
    const w2 = onsets[oi + 1];
    if (w2 === undefined) return;
    const h2 = headX(w2 * qk);
    if (!h2 || h2.bi !== h!.bi) return;
    const t2 = expTimeMs(d, w2, bpm);
    for (const u of [0.25, 0.5, 0.75]) {
      const x = at(due + u * (t2 - due));
      if (!(x >= h!.x - 1e-9 && x <= h2.x + 1e-9)) fail(`between beats ${w} and ${w2} the cursor left the two heads`);
      const off = Math.abs((x - h!.x) / (h2.x - h!.x) - u) * (t2 - due);
      worst = { items: worst.items, ms: Math.max(worst.ms, off) };
      if (off > 1) fail(`between beats ${w} and ${w2} the cursor is ${off.toFixed(1)} ms off a straight glide`);
    }
  });
  return worst;
}

// ── the matrix ──────────────────────────────────────────────────────────────────────────────────────────────────────

const fams = catalog().filter((f) => f.id === 'scales' || f.id === 'arpeggios');
const TEMPOS = [40, 58, 83, 96, 118, 134, 160, 200];
const PERS = [1, 2, 3, 4];
type Feel = 'straight' | 'swing' | 'shuffle' | 'odd5' | 'odd7' | 'pulse8' | 'meters' | 'tempoMap';
const FEELS: Feel[] = ['straight', 'swing', 'shuffle', 'odd5', 'odd7', 'pulse8', 'meters', 'tempoMap'];
const CLICKS: Drill['click'][] = [undefined, '13', '24', 'one', 'and', 'fade', 'gap'];

function withFeel(d: Drill, f: Feel): Drill {
  // swing is a feel of 8ths: on a triplet grid a swung "and" (2/3) would land on the triplet's own note
  if ((f === 'swing' || f === 'shuffle') && d.notes.some((n) => Math.abs(n.beat * 2 - Math.round(n.beat * 2)) > 1e-6 && Math.abs(n.beat * 4 - Math.round(n.beat * 4)) > 1e-6)) return d;
  switch (f) {
    case 'straight':
      return d;
    case 'swing':
      return { ...d, spec: { ...d.spec, swing: true } };
    // a shuffle: swung 8ths over a triplet grid's long-short (the swung off-beat at 2/3) with the click on 2 and 4
    case 'shuffle':
      return { ...d, spec: { ...d.spec, swing: true }, click: '24' };
    case 'odd5':
      return { ...d, meter: 5 };
    case 'odd7':
      return { ...d, meter: 7 };
    // an eighth-note meter (7/8): the beat is the eighth, drawn at half a quarter
    // (lines of 16ths stay in quarter beats: at the eighth's pulse they would be 32nds, which the shared staff's layout
    // still writes on the 16th grid — staff part 4 report)
    case 'pulse8':
      if (d.notes.some((n) => Math.abs(n.beat * 2 - Math.round(n.beat * 2)) > 1e-3)) return d;
      return { ...d, meter: 7, pulse: 8 };
    // mixed meters (the prog timeline): 4/4, then 7/8 from bar 2, 3/4 from bar 4
    // (a triplet line keeps its own meter: a 7/8 bar would cut its triplet beats in two, which no item does — the
    // catalogue sweep in tripletNotation checks every real item is drawn whole)
    case 'meters':
      if (d.notes.some((n) => Math.abs(n.beat * 4 - Math.round(n.beat * 4)) > 1e-3)) return d;
      return { ...d, meters: [{ bar: 1, meter: { num: 7, den: 8 } }, { bar: 3, meter: { num: 3, den: 4 } }] };
    // a tempo map: half as fast again from bar 2 (metric modulation)
    case 'tempoMap':
      return { ...d, tempoMap: [{ bar: 1, ratio: 1.5 }] };
  }
}

/** Deterministic sampling over the matrix: every family level × spec, keys spread over all 12, every hand / octave / note value / feel / tempo / click mode reached. */
function cases(): Case[] {
  const out: Case[] = [];
  let s = 0;
  for (const f of fams)
    for (const l of f.levels)
      for (const tpl of l.specs)
        for (const hands of ['R', 'L', 'RL'] as const)
          for (const octaves of [1, 2] as const) {
            s++;
            const key = (s * 5) % 12;
            let d0: Drill;
            try {
              d0 = generate({ ...tpl, key, hands: tpl.hands === 'RL' || tpl.motion ? tpl.hands : hands, octaves: tpl.octaves && tpl.octaves > 2 ? tpl.octaves : octaves, tempo: 80 });
            } catch {
              continue;
            }
            if (!d0.notes.length) continue;
            // (a dotted figure keeps its own value or slower: never triplets — canTrip, tripletNotation.test — and never
            // 16ths, whose dotted pairs are 32nds the shared staff's layout still writes on the 16th grid: part 4 report)
            const per = PERS[s % PERS.length] > 2 && /dotted/.test(d0.itemId) ? 2 : PERS[s % PERS.length];
            const feel = FEELS[(s * 3) % FEELS.length];
            const d = { ...withFeel(subDrill(d0, per), feel), click: CLICKS[s % CLICKS.length] ?? withFeel(d0, feel).click };
            // three tempos a drill, spread over ♩40–200
            for (const j of [0, 3, 5]) out.push({ label: `${l.id} ${d0.itemId} ×${per}/beat ${feel} click:${d.click ?? 'all'}`, d, bpm: TEMPOS[(s * 7 + j) % TEMPOS.length] });
          }
  return out;
}

describe('the cursor is on the note due now (owner 2026-11-28)', () => {
  it('the owner case: D major, 2 octaves, hands together, every note value of the key session, ♩40–200', () => {
    const d0 = generate({ family: 'scales', kind: 'scale', key: 2, hands: 'RL', octaves: 2, tempo: 80 });
    expect(d0.notes.some((n) => n.hand === 'L') && d0.notes.some((n) => n.hand === 'R')).toBe(true);
    for (const per of PERS)
      for (const bpm of [40, 60, 83, 96, 104, 112, 118, 126, 134, 160, 200])
        for (const feel of ['straight', 'swing'] as const) {
          const w = check({ label: `D major HT 2 oct ×${per}/beat ${feel}`, d: withFeel(subDrill(d0, per), feel), bpm });
          expect(w.items).toBeLessThan(1e-4);
          expect(w.ms).toBeLessThan(1);
        }
  });

  it('a key-session note value change keeps every onset on the beat grid (triplets → quarters: beat 28, not 28.0028)', () => {
    const l = fams.find((f) => f.id === 'scales')!.levels.flatMap((x) => x.specs).find((s) => s.perBeat === 3)!;
    const d = generate({ ...l, key: 8, hands: 'RL', octaves: 2, tempo: 60 });
    for (const per of [1, 2, 4]) {
      const k = 3 / per;
      const sd = subDrill(d, per);
      sd.notes.forEach((n, i) => expect(n.beat).toBeCloseTo(d.notes[i].beat * k, 9));
    }
    // (the generator writes beats to 6 places: 0.333333)
    expect(Math.max(...subDrill(d, 1).notes.map((n) => Math.abs(n.beat - Math.round(n.beat))))).toBeLessThan(1e-5);
  });

  it('every scale / arpeggio family sample: keys, hands, octaves, note values, feels, meters, tempo maps, click modes', () => {
    const cs = cases();
    expect(cs.length).toBeGreaterThan(3000);
    const seen = { feels: new Set<string>(), pers: new Set<number>(), keys: new Set<number>(), hands: new Set<string>() };
    for (const c of cs) {
      check(c);
      seen.keys.add(c.d.spec.key);
      seen.hands.add(c.d.spec.hands ?? 'R');
      seen.pers.add(c.d.spec.perBeat ?? 2);
      seen.feels.add(c.label.split(' ')[3]);
    }
    expect(seen.keys.size).toBe(12);
    expect([...seen.hands].sort()).toEqual(['L', 'R', 'RL']);
    expect(seen.feels.size).toBe(FEELS.length);
    expect(seen.pers.size).toBeGreaterThanOrEqual(4);
  });
});

describe('the cursor on screen sits on the drawn head, whatever the CSS does to the SVG', () => {
  // the staff of the owner's case on a wide screen: drawn 818 × 120, shown 1000 px wide but capped at 104 px high
  // (`max-height`): the browser keeps the aspect and centres the music (preserveAspectRatio meet)
  const W = 818;
  const H = 120;
  const box = { left: 200, width: 1000, height: 104 };
  const k = Math.min(box.width / W, box.height / H);
  const frame = { vb: { x: 0, y: 0, width: W, height: H }, ctm: { a: k, b: 0, c: 0, d: k, e: box.left + (box.width - W * k) / 2, f: 0 } };
  const heads = [120, 200, 280, 360, 440, 520, 600, 680].map((x) => x / W);
  it('maps a head share to the head drawn on screen (the letterbox counted)', () => {
    for (const h of heads) expect(shareToPx(h, frame, box.left)).toBeCloseTo(frame.ctm.e - box.left + h * W * k, 6);
  });
  it('the old share-of-the-box placement was off by tens of px at the ends (the reported drift)', () => {
    const oldPx = (x: number) => x * box.width;
    expect(Math.abs(oldPx(heads[0]) - shareToPx(heads[0], frame, box.left))).toBeGreaterThan(40);
    expect(Math.abs(oldPx(heads[7]) - shareToPx(heads[7], frame, box.left))).toBeGreaterThan(40);
  });
  it('the cursor between two heads is between them on screen, in proportion', () => {
    const xs = [...heads, 0.95];
    for (let i = 0; i < heads.length - 1; i++)
      for (const f of [0, 0.3, 0.5, 1]) {
        const px = shareToPx(nowX(xs, i + f)!, frame, box.left);
        const a = shareToPx(xs[i], frame, box.left);
        const b = shareToPx(xs[i + 1], frame, box.left);
        expect(px).toBeCloseTo(a + f * (b - a), 6);
      }
  });
  it('an unscaled SVG (no letterbox) is the plain share of its width', () => {
    const f1 = { vb: { x: 0, y: 0, width: 500, height: 120 }, ctm: { a: 1, b: 0, c: 0, d: 1, e: 30, f: 0 } };
    expect(shareToPx(0.5, f1, 10)).toBeCloseTo(270, 6);
  });
});
