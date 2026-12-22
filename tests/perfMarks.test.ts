// Owner 2026-12-12 (unified engines): performance marks live in the ONE shared staff renderer (perfMarks.ts layout,
// vfMarks.tsx drawing, used by ScoreView). Pins: no mark overlaps a note head, clef change and 8va shift
// the drawn pitch, every mark survives a MusicXML round trip, and the legend lists exactly the marks drawn.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { drillPerfKinds, headBox, itemPerf, layoutPerf, overlaps, perfBoxes, perfKinds, perfSpans, shownDynamics, type ItemGeo, type ItemPerf, type StaffGeo } from '../src/engine/perfMarks';
import { parseMusicXml, type Piece } from '../src/engine/piece/score';
import { pieceToMusicXml } from '../src/engine/piece/xmlWrite';
import { perfOf } from '../src/engine/piece/toDrill';
import type { ExpNote } from '../src/engine/drills/types';

const root = (f: string) => readFileSync(join(__dirname, '..', f), 'utf8');
const SP = 10;
const staff: StaffGeo = { top: 50, bottom: 90, sp: SP, x0: 40, x1: 640 };
/** A head's y for a diatonic step from the bottom line (E4 in treble = 0). */
const yOf = (step: number) => staff.bottom - (step * SP) / 2;

/** A line of items: each a head (or chord) at `steps`, stems by the middle line, 50 px apart. */
function line(steps: (number[] | null)[]): ItemGeo[] {
  return steps.map((s, i) => {
    const x = 70 + i * 50;
    if (!s) return { x, hw: 6, heads: [], stem: 0 };
    const heads = s.map(yOf);
    const mid = heads.reduce((a, b) => a + b, 0) / heads.length;
    const up = mid >= 70;
    return { x, hw: 6, heads, stem: up ? 1 : -1, tip: up ? Math.min(...heads) - 35 : Math.max(...heads) + 35 };
  });
}

function noHeadOverlap(items: ItemGeo[], perf: (ItemPerf | undefined)[]) {
  const L = layoutPerf(items, staff, perfSpans(perf));
  const heads = items.flatMap((it) => it.heads.map((y) => headBox(it.x, y, it.hw, SP)));
  const boxes = perfBoxes(L);
  expect(boxes.length).toBeGreaterThan(0);
  for (const b of boxes) for (const h of heads) expect(overlaps(b.box, h), `${b.kind} over a head at ${h.x},${h.y}`).toBe(false);
  // a slur's curve (sampled) never crosses a head either
  for (const s of L.slur) for (const [x, y] of s.pts) for (const h of heads) expect(x > h.x && x < h.x + h.w && y > h.y && y < h.y + h.h).toBe(false);
  return L;
}

describe('no mark overlaps a note head (bounding boxes)', () => {
  it('a long slur runs flat over its notes, whatever stands next to its low first note (it held the staves of a piece apart)', () => {
    for (const bars of [1, 2, 4, 8]) {
      // (a chord, a low note, a chord …: the left hand of Czerny op. 599 no. 89, the slur from the low note on)
      const steps = Array.from({ length: bars * 4 + 1 }, (_, i) => (i % 2 ? [1] : [4, 6, 8]));
      const items = line(steps);
      const wide = { ...staff, x1: 200 + items.length * 50 };
      const L = layoutPerf(items, wide, perfSpans(items.map((_, i) => itemPerf({ pitch: 60, beat: i, dur: 1, ...(i ? { slur: 1 } : {}) } as ExpNote, {}))));
      expect(L.slur).toHaveLength(1);
      expect(yOf(8) - L.slur[0].box.y, `${bars} bars: its height over the highest note`).toBeLessThan(3.5 * SP);
      const heads = items.flatMap((it) => it.heads.map((y) => headBox(it.x, y, it.hw, SP)));
      for (const [x, y] of L.slur[0].pts) for (const h of heads) expect(x > h.x && x < h.x + h.w && y > h.y && y < h.y + h.h).toBe(false);
    }
  });
  it('articulations, dynamics, hairpins, slur and pedal on a rising and falling line', () => {
    const steps = [[-2], [0], [2], [4], [6], [8], [10], [8], [6], [4], [2], null];
    const perf: (ItemPerf | undefined)[] = steps.map((s, i) =>
      itemPerf(s ? ({ pitch: 60, beat: i, dur: 1, stac: i % 3 === 0, accent: i % 4 === 1, ten: i === 5, ferm: i === 10, hair: i < 6 ? 'cresc' : i < 11 ? 'dim' : undefined, slur: i >= 1 && i <= 4 ? 1 : i >= 6 && i <= 9 ? 2 : undefined } as ExpNote) : null, { dyn: i === 0 ? 'p' : i === 6 ? 'f' : undefined, ped: i < 6 ? 0 : 1 }),
    );
    const L = noHeadOverlap(line(steps), perf);
    expect(L.dyn.map((d) => d.text)).toEqual(['p', 'f']);
    expect(L.hair.map((h) => h.kind)).toEqual(['cresc', 'dim']);
    expect(L.slur).toHaveLength(2);
    expect(L.ferm).toHaveLength(1);
  });
  it('chords with ledger lines high and low, 8va line and clef change', () => {
    const steps = [[12, 14, 16], [14, 16, 18], [-6, -4, -2], [-4, -2, 0], [3, 5, 7]];
    const perf = steps.map((_s, i) => itemPerf({ pitch: 60, beat: i, dur: 1, stac: true, ott: i < 2 ? 12 : undefined } as ExpNote, { dyn: i === 2 ? 'mf' : undefined, clef: i === 4 ? 'bass' : 'treble' }));
    const L = noHeadOverlap(line(steps), perf);
    expect(L.ott).toHaveLength(1);
    expect(L.ott[0].text).toBe('8va');
    expect(L.clef).toEqual([{ i: 4, clef: 'bass' }]);
  });
  it('marks never collide with each other (the lanes stack)', () => {
    const steps = [[0], [1], [2], [3], [4], [5]];
    const perf = steps.map((_, i) => itemPerf({ pitch: 60, beat: i, dur: 1, accent: true, hair: 'cresc', slur: 1 } as ExpNote, { dyn: i === 0 ? 'pp' : undefined, ped: 0 }));
    const L = layoutPerf(line(steps), staff, perfSpans(perf));
    const lanes = [...L.dyn.map((d) => d.box), ...L.hair.map((h) => h.box), ...L.ped.map((p) => p.box)];
    for (let a = 0; a < lanes.length; a++) for (let b = a + 1; b < lanes.length; b++) expect(overlaps(lanes[a], lanes[b])).toBe(false);
  });
});

describe('clef change and 8va shift the pitch display', () => {
  const sv = readFileSync(join(__dirname, '..', 'src/ui/ScoreView.tsx'), 'utf8');
  it('the shared staff draws heads at the written pitch (sounding − ott) in the item clef', () => {
    expect(sv).toMatch(/vfKey\(m - \(e\.ott \?\? 0\)/);
    expect(sv).toMatch(/new VF\.ClefNote\(/);
  });
  it('the reader keeps sounding pitch + ott, and the clef only where it is not the hand default', () => {
    const p = parseMusicXml(pieceToMusicXml(synthetic()));
    const hi = p.notes.filter((n) => n.ott === 12);
    expect(hi.length).toBe(2);
    expect(hi.every((n) => n.midi >= 84)).toBe(true);
    expect(p.notes.filter((n) => n.clef === 'bass' && n.hand === 'R').length).toBe(2);
    // a drill note drawn from it carries the same values (the shared staff draws midi − ott)
    expect(perfOf(hi[0])).toMatchObject({ ott: 12 });
  });
});

/** A small two-hand piece with every mark (built from real values, not composed music: a C-major scale). */
function synthetic(): Piece {
  const base = parseMusicXml(root('src/content/library/burgmuller-100-02.musicxml'));
  const bars = base.bars.slice(0, 4);
  const R = [60, 62, 64, 65, 67, 69, 71, 72, 84, 86, 55, 53, 64, 62, 60, 59].map((midi, i) => ({
    midi, start: i, dur: 1, bar: Math.floor(i / bars[0].beats), hand: 'R' as const,
    ...(i === 0 ? { dyn: 'p' } : i === 8 ? { dyn: 'f' } : {}),
    ...(i < 4 ? { hair: 'cresc' as const } : i >= 12 ? { hair: 'dim' as const } : {}),
    ...(i % 4 === 1 ? { staccato: true } : {}), ...(i === 2 ? { accent: true } : {}), ...(i === 3 ? { tenuto: true } : {}), ...(i === 15 ? { fermata: true } : {}),
    ...(i >= 4 && i <= 7 ? { slur: 1 } : {}), ...(i === 8 || i === 9 ? { ott: 12 } : {}), ...(i === 10 || i === 11 ? { clef: 'bass' as const } : {}),
  }));
  const L = [48, 43, 48, 43].map((midi, i) => ({ midi, start: i * 4, dur: 4, bar: Math.floor((i * 4) / bars[0].beats), hand: 'L' as const }));
  const beats = bars[0].beats;
  const nb = Math.ceil(16 / beats);
  return { ...base, title: 'marks', bars: Array.from({ length: nb }, (_, i) => ({ ...bars[0], index: i, start: i * beats })), notes: [...R, ...L].sort((a, b) => a.start - b.start), pedal: [{ start: 0, end: 4 }, { start: 4, end: 8 }], ornaments: undefined } as Piece;
}

const MARKS = (p: Piece) => p.notes.map((n) => [n.hand, n.start, n.midi, n.dyn ?? '', n.hair ?? '', !!n.staccato, !!n.accent, !!n.tenuto, !!n.fermata, n.slur !== undefined, n.ott ?? 0, n.clef ?? ''].join('|'));
const slurGroups = (p: Piece) => [...new Set(p.notes.filter((n) => n.slur !== undefined).map((n) => n.slur))].map((id) => p.notes.filter((n) => n.slur === id).map((n) => n.start));

describe('imported marks survive a MusicXML round trip', () => {
  it('a piece with every mark: write → read keeps them all', () => {
    const a = parseMusicXml(pieceToMusicXml(synthetic()));
    const b = parseMusicXml(pieceToMusicXml(a));
    expect(MARKS(b)).toEqual(MARKS(a));
    expect(slurGroups(b)).toEqual(slurGroups(a));
    expect(b.pedal).toEqual(a.pedal);
    expect(a.pedal?.length).toBe(2);
    expect(a.notes.some((n) => n.tenuto) && a.notes.some((n) => n.fermata) && a.notes.some((n) => n.hair === 'dim')).toBe(true);
  });
  for (const id of ['burgmuller-100-15', 'chopin-28-07', 'schubert-d780-3']) {
    it(`library ${id}: dynamics, hairpins, articulations and pedal kept`, () => {
      const a = parseMusicXml(root(`src/content/library/${id}.musicxml`));
      const b = parseMusicXml(pieceToMusicXml(a));
      const ma = MARKS(a), mb = MARKS(b);
      const diff = ma.map((x, i) => (x === mb[i] ? '' : `${x} -> ${mb[i]}`)).filter(Boolean);
      expect(diff.slice(0, 5)).toEqual([]);
      expect(b.pedal ?? []).toEqual(a.pedal ?? []);
    });
  }
});

describe('the legend lists exactly the marks shown', () => {
  it('drillPerfKinds equals the kinds of the spans drawn', () => {
    const notes: ExpNote[] = Array.from({ length: 8 }, (_, i) => ({ pitch: 60 + i, beat: i, dur: 1, ...(i === 0 ? { dynMark: 'mp' } : i === 4 ? { dynMark: 'f' } : {}), ...(i < 4 ? { hair: 'cresc' } : {}), ...(i >= 5 ? { slur: 3 } : {}), ...(i === 2 ? { stac: true } : {}) }) as ExpNote);
    const pedal = [{ start: 0, end: 4 }];
    const dm = shownDynamics(notes);
    const perf = notes.map((n) => itemPerf(n, { dyn: dm.get(n), ped: n.beat < 4 ? 0 : undefined }));
    expect(perfKinds([perfSpans(perf)])).toEqual(drillPerfKinds(notes, pedal));
    expect(drillPerfKinds(notes, pedal)).toEqual(['mp', 'f', 'cresc', 'stac', 'slur', 'ped']);
  });
  it('the legend shows only the drawn kinds (data-perf-kind from the kinds prop)', () => {
    const vf = readFileSync(join(__dirname, '..', 'src/ui/vfMarks.tsx'), 'utf8');
    expect(vf).toMatch(/data-perf-kind/);
    expect(vf).toMatch(/kinds\.map/);
  });
});

describe('a loudness change across a line break (hairNotation: words on both lines)', () => {
  const cr = (n: number, seg = 0): ItemPerf[] => Array.from({ length: n }, () => ({ hair: 'cresc' as const, hairSeg: seg }));
  it('the line it starts on writes "cresc." and runs to the end; the next line carries its dashes only', () => {
    const a = perfSpans(cr(4), { openEnd: { hair: true } }).hair;
    expect(a).toEqual([{ a: 0, b: 3, kind: 'cresc', open: true, text: 'words' }]);
    const b = perfSpans(cr(4), { openEnd: { hairIn: true } }).hair;
    expect(b).toEqual([{ a: 0, b: 3, kind: 'cresc', text: 'words', cont: true }]);
  });
  it('a hairpin of its own on the next line (another segment) stays a hairpin', () => {
    const b = perfSpans([...cr(2, 1)], {}).hair;
    expect(b[0].text).toBeUndefined();
  });
});
