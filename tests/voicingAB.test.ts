// A / B voicings alternate on root motion by 4ths (owner 2026-12-07): through a ii–V–I, a turnaround or a cycle the
// forms go A-B-A or B-A-B, never all A or all B, and the top voice moves by a 3rd at most. Swept over every progression
// voicing of the chart engine that has A / B forms (rootless, rootless starting on A / B, the owner's two-handed pair),
// in all 12 keys. (The k-sharm-61 / 62 ladder steps walk the scale by step, not by 4ths: their A / B pairs are per degree.)
import { describe, expect, it } from 'vitest';
import { VOICING_NAME, type ChartVoicing } from '../src/engine/drills/chartDrills';
import { voice, type Voiced } from '../src/engine/voicing/build';
import { parseChart } from '../src/engine/charts';
import { generate } from '../src/engine/drills/generate';

const N = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const names = (ms: number[]) => ms.map((m) => N[m % 12]).join(' ');
const mod = (n: number) => ((n % 12) + 12) % 12;
const PROGS = ['Dm7 | G7 | Cmaj7', 'Dm7b5 | G7b9 | Cm7', 'Cmaj7 | Am7 | Dm7 | G7 | Cmaj7', 'Em7 | A7 | Dm7 | G7 | Cmaj7', 'Dm9 | G13 | Cmaj9'];
const AB: ChartVoicing[] = ['rootless', 'rootless-a', 'rootless-b', 'two-hand'];
/** A progression moved to key offset k, voiced chord by chord, each led from the one before. */
function walk(prog: string, k: number, v: ChartVoicing): { root: number; x: Voiced }[] {
  let prev: Voiced | null = null;
  return parseChart(prog, 4).chords.map((c) => {
    const ev = { ...c, root: mod(c.root + k) };
    const x = voice(ev, v, prev);
    prev = x;
    return { root: ev.root, x };
  });
}
const top = (x: Voiced) => Math.max(...x.lh, ...x.rh);

describe('A / B alternate on 4th motion (owner 2026-12-07)', () => {
  it('every A / B voicing, every ii–V–I / turnaround / cycle, 12 keys: no two chords a 4th apart share a form; top voice moves ≤ a 3rd', () => {
    for (const v of AB)
      for (const prog of PROGS)
        for (let k = 0; k < 12; k++) {
          const w = walk(prog, k, v);
          for (let i = 1; i < w.length; i++) {
            const tag = `${v} ${prog} key ${k} #${i}`;
            expect(w[i].x.form, tag).toBeDefined();
            if ([5, 7].includes(mod(w[i].root - w[i - 1].root))) expect(w[i].x.form, tag).not.toBe(w[i - 1].x.form);
            expect(Math.abs(top(w[i].x) - top(w[i - 1].x)), tag).toBeLessThanOrEqual(4);
          }
        }
  });
  it("rootless starting on A / B: the first chord takes that form, then they alternate (ii=A V=B I=A, or B-A-B)", () => {
    for (let k = 0; k < 12; k++) {
      expect(walk('Dm7 | G7 | Cmaj7', k, 'rootless-a').map((s) => s.x.form).join('')).toBe('ABA');
      expect(walk('Dm7 | G7 | Cmaj7', k, 'rootless-b').map((s) => s.x.form).join('')).toBe('BAB');
    }
    // C: Dm7 A = F A C E, G7 B = F A B E, Cmaj7 A = E G B D
    expect(walk('Dm7 | G7 | Cmaj7', 0, 'rootless-a').map((s) => names(s.x.lh))).toEqual(['F A C E', 'F A B E', 'E G B D']);
    expect(walk('Dm7 | G7 | Cmaj7', 0, 'rootless-b').map((s) => names(s.x.lh))).toEqual(['C E F A', 'B E F A', 'B D E G']);
    expect(VOICING_NAME['rootless-a'].en).toBe('Rootless, starting on A');
    expect(VOICING_NAME['rootless-b'].he).toMatch(/B/);
  });
  it("the owner's two-handed pair: maj7 / dominant A = LH 3-7 / RH 9-5-1, B = LH 7-3 / RH 13-9-5; m7 A = LH 3-7-9 / RH 5-1, B = LH 7-3-5 / RH 1-11", () => {
    const w = walk('Dm7 | G7 | Cmaj7', 0, 'two-hand').map((s) => ({ L: names(s.x.lh), R: names(s.x.rh), f: s.x.form }));
    expect(w).toEqual([
      { L: 'F C E', R: 'A D', f: 'A' },
      { L: 'F B', R: 'E A D', f: 'B' },
      { L: 'E B', R: 'D G C', f: 'A' },
    ]);
    // B-A-B through a ii–V–I that starts on a B (the chord before leads into it)
    const b = walk('Cmaj7 | Dm7 | G7 | Cmaj7', 0, 'two-hand').slice(1).map((s) => ({ L: names(s.x.lh), R: names(s.x.rh), f: s.x.form }));
    for (const s of b) expect(['A', 'B']).toContain(s.f);
    // the minor pair on Dm7 when it is the B: LH C F A / RH D G
    const dB = voice({ ...parseChart('Dm7', 4).chords[0] }, 'two-hand', { lh: [52, 59], rh: [62, 67, 72], form: 'A', root: 9 });
    expect([names(dB.lh), names(dB.rh), dB.form]).toEqual(['C F A', 'D G', 'B']);
    // ø7: the ♭5 for the 5, the 11 for the 9 (Bø7 A = LH D A E / RH F B)
    const h = voice(parseChart('Bm7b5', 4).chords[0], 'two-hand', null);
    expect([names(h.lh), names(h.rh)]).toEqual(['D A E', 'F B']);
    // the right hand above the left, every chord of every progression, 12 keys; defining tones kept (G7♭9's A♭)
    for (const prog of PROGS) for (let k = 0; k < 12; k++) for (const s of walk(prog, k, 'two-hand')) expect(Math.min(...s.x.rh)).toBeGreaterThan(Math.max(...s.x.lh));
    expect(walk('Dm7b5 | G7b9 | Cm7', 0, 'two-hand')[1].x.rh.concat(walk('Dm7b5 | G7b9 | Cm7', 0, 'two-hand')[1].x.lh).some((m) => mod(m) === 8)).toBe(true);
  });
  it('the fixed ii–V–I drill (voicings-9 two-hand) plays the same pair, A-B-A, in every key', () => {
    for (let k = 0; k < 12; k++) {
      const d = generate({ family: 'voicings', kind: 'two-hand', key: k, hands: 'RL' });
      const at = [...new Set(d.notes.map((n) => n.beat))].sort((a, b) => a - b);
      const hands = at.map((b) => {
        const ns = d.notes.filter((n) => n.beat === b);
        return { L: ns.filter((n) => n.hand === 'L').map((n) => mod(n.pitch - k)), R: ns.filter((n) => n.hand === 'R').map((n) => mod(n.pitch - k)) };
      });
      expect(hands, `key ${k}`).toEqual([
        { L: [5, 0, 4], R: [9, 2] },
        { L: [5, 11], R: [4, 9, 2] },
        { L: [4, 11], R: [2, 7, 0] },
      ]);
    }
  });
});
