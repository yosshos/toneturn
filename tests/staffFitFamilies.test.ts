import { describe, expect, it } from 'vitest';
import { catalog } from '../src/engine/drills/generate';
import { specDrills } from '../src/engine/drills/plan';
import { hasTimeline } from '../src/engine/drills/timeline';
import { barColumns, evenBars, fitBars } from '../src/engine/staffLayout';
import { drawnBarColumns, inferVoices, lineItems } from '../src/engine/staffItems';
import { heldVoices } from '../src/engine/drills/indepDrills';
import type { Drill, ExpNote } from '../src/engine/drills/types';

// FIXES-FROM-PRACTICE 12 (owner 2026-12-02): the held-notes drill ("hold 1 and 3, fingers 2-4-5 move") ran off the screen
// with a sideways scroll that never followed the playhead. Two causes: the held notes were written as one voice with the
// moving line (each held head took a column of its own beside a moving head at the same time: a bar drew ~10 columns
// where the fit counted 8), and a fitted line's card was sized from the note count, not from the fit — wider than the
// room. Over EVERY drill family (each level's items, first key), as DrillTake draws them (inferVoices): no voice draws two
// heads side by side at one time, and the fit counts at least the columns each bar draws (drawnBarColumns), so a fitted
// line is never wider than the room at phone and desktop widths.

const firstOfChord = (ns: ExpNote[]) => ns.filter((n, i) => n.chordId === undefined || ns.findIndex((m) => m.chordId === n.chordId) === i);
const qOf = (d: Drill) => (d.pulse === 8 ? 0.5 : 1);

/** One staff's bars as DrillTake fits and draws them. */
function staffOf(d: Drill, hand: 'R' | 'L') {
  const qk = qOf(d);
  const meter = (d.meter || 4) * qk;
  const ns = inferVoices(d.notes).filter((n) => n.hand === hand);
  const all = firstOfChord(ns);
  const nBars = Math.ceil(Math.max(0, ...d.notes.map((n) => (n.beat + n.dur) * qk)) / meter - 1e-6);
  const bounds = evenBars(meter, nBars);
  const counted = barColumns(all, bounds, qk);
  const drawn = drawnBarColumns(ns, bounds, qk);
  /** Heads of one voice side by side at one time (a column too many), per bar. */
  const dup = bounds.map(([a, z]) => {
    const xs = all.filter((n) => n.beat * qk >= a - 1e-6 && n.beat * qk < z - 1e-6);
    const r = lineItems({ xs, all, ns, lineStart: a, lineEnd: z, barEnd: () => z, qk, shift: 0 });
    const seen = new Set<string>();
    let k = 0;
    for (const x of r.items) {
      const key = `${x.v ?? 1}:${Math.round(x.at * 1e4)}`;
      if (seen.has(key)) k++;
      seen.add(key);
    }
    return k;
  });
  return { counted, drawn, dup, fit: counted.map((c, i) => Math.max(c, drawn[i])) };
}

describe('every drill family: one head column per voice and time; the fit counts what is drawn', () => {
  const bad: string[] = [];
  const wide: string[] = [];
  let n = 0;
  for (const fam of catalog()) {
    for (const level of fam.levels) {
      for (let k = 0; k < level.specs.length; k++) {
        let d: Drill | undefined;
        try {
          d = specDrills(level, k, 'fifths-up')[0];
        } catch {
          continue;
        }
        if (!d || !d.notes.length || hasTimeline(d) || d.chart) continue;
        n++;
        for (const h of ['R', 'L'] as const) {
          if (!d.notes.some((x) => x.hand === h)) continue;
          const st = staffOf(d, h);
          const b = st.dup.findIndex((x) => x > 0);
          if (b >= 0) bad.push(`${d.itemId} ${h} bar ${b + 1}: ${st.dup[b]} heads beside another of their voice`);
          for (const w of [356, 926, 1086]) {
            const f = fitBars({ width: w, barCols: st.fit, spacing: 40 });
            if ((f.units * f.ss) / 10 > w + 1e-6) wide.push(`${d.itemId} ${h} @${w}`);
          }
        }
      }
    }
  }
  it(`checked the families' items (${n})`, () => expect(n).toBeGreaterThan(500));
  it('no voice draws two heads side by side at one time', () => {
    if (bad.length) console.log(`BAD ${bad.length} | ${bad.join(' | ')}`);
    expect(bad.slice(0, 20)).toEqual([]);
  });
  it('a fitted line is never wider than the room (phone 390, desktop 1280 / 1440 rooms)', () => expect(wide.slice(0, 20)).toEqual([]));
});

describe('the held-notes drill fits the screen', () => {
  const fam = catalog().find((f) => f.id === 'k-indep')!;
  const held = fam.levels.flatMap((l) => l.specs.map((_, k) => specDrills(l, k, 'fifths-up')[0])).filter((d) => d.notes.some((n) => n.hold));
  it('every held-note item is written in two voices (held notes one voice, the moving line the other)', () => {
    expect(held.length).toBeGreaterThan(8);
    for (const d of held) {
      for (const h of ['R', 'L'] as const) {
        const hs = d.notes.filter((n) => n.hand === h);
        if (!hs.some((n) => n.hold) || hs.every((n) => n.hold)) continue;
        const v = new Set(hs.filter((n) => n.hold).map((n) => n.staffVoice));
        const m = new Set(hs.filter((n) => !n.hold).map((n) => n.staffVoice));
        expect(v.size, d.itemId).toBe(1);
        expect(m.size, d.itemId).toBe(1);
        expect([...v][0], d.itemId).not.toBe([...m][0]);
      }
    }
  });
  it('the higher group stems up (voice 1)', () => {
    const notes: ExpNote[] = [
      { pitch: 60, beat: 0, dur: 4, hand: 'R', hold: true },
      { pitch: 64, beat: 0, dur: 4, hand: 'R', hold: true },
      { pitch: 62, beat: 0, dur: 0.5, hand: 'R' },
      { pitch: 67, beat: 0.5, dur: 0.5, hand: 'R' },
    ];
    const v = heldVoices(notes);
    expect(v.filter((n) => n.hold).every((n) => n.staffVoice === 2)).toBe(true);
    expect(v.filter((n) => !n.hold).every((n) => n.staffVoice === 1)).toBe(true);
  });
  it('a fitted line of "hold 1 and 3, fingers 2-4-5 move" is drawn inside the room at phone and desktop widths', () => {
    const d = held.find((x) => x.spec.kind === 'ind-hold')!;
    const { counted, drawn } = staffOf(d, d.spec.hands === 'L' ? 'L' : 'R');
    // eight eighths a bar, the held pair one head group: 8 columns, as the fit counts
    expect(drawn.slice(0, 4)).toEqual(counted.slice(0, 4));
    expect(counted.slice(0, 4)).toEqual([8, 8, 8, 8]);
    for (const w of [356, 926, 1086]) {
      const f = fitBars({ width: w, barCols: counted, spacing: 40 });
      // DrillTake: every line is drawn `units` wide at `ss` (the card never wider than the room)
      expect((f.units * f.ss) / 10).toBeLessThanOrEqual(w + 1e-6);
    }
  });
});
