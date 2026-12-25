import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MAX_STRETCH, nearestNote, planBows, stringRate, stringSetId, stringStem, type StringArt, type StringInst, type StringSetInfo } from '../src/audio/strings';

const dir = join(__dirname, '..', 'public', 'samples');
const manifest = JSON.parse(readFileSync(join(dir, 'manifest.json'), 'utf8')) as { credits: Record<string, string>; sets: Record<string, unknown> };
const INSTS: StringInst[] = ['vln', 'vla', 'vc', 'cb'];
const ARTS: StringArt[] = ['sus', 'spic', 'pizz'];
const set = (i: StringInst, a: StringArt) => manifest.sets[stringSetId(i, a)] as StringSetInfo;
const midiOf = (hz: number) => 69 + 12 * Math.log2(hz / 440);
const bytesOf = (id: string) => (manifest.sets[id] as StringSetInfo).notes.reduce((n, stem) => n + statSync(join(dir, id, `${stem}.mp3`)).size, 0);

describe('recorded strings: the registered samples', () => {
  it('all twelve sets (four strings, three articulations) are registered with two dynamics', () => {
    for (const i of INSTS)
      for (const a of ARTS) {
        const s = set(i, a);
        expect(s, `${i}-${a}`).toBeDefined();
        expect(s.ext).toBe('mp3');
        expect(s.layers.map((l) => l.dyn)).toEqual(['p', 'f']);
        expect(s.art).toBe(a);
        expect(s.inst).toBe(i);
      }
  });

  it("every registered note's measured pitch is its manifest note (within 35 cents), and its cents say how far", () => {
    for (const i of INSTS)
      for (const a of ARTS)
        for (const L of set(i, a).layers) {
          expect(L.hz.length).toBe(L.notes.length);
          expect(L.cents.length).toBe(L.notes.length);
          expect(L.attack.length).toBe(L.notes.length);
          L.notes.forEach((n, k) => {
            const m = midiOf(L.hz[k]);
            expect(Math.round(m), `${i}-${a} ${L.dyn} ${n}`).toBe(n);
            expect(Math.abs(m - n) * 100, `${i}-${a} ${L.dyn} ${n}`).toBeLessThanOrEqual(35);
            expect(Math.abs(L.cents[k] - Math.round((m - n) * 100)), `${i}-${a} ${L.dyn} ${n} cents`).toBeLessThanOrEqual(1);
          });
        }
  });

  it("the files' own names were an octave low: no note sits below the instrument's real range", () => {
    // lowest real notes: violin G3 = 55, viola C3 = 48, cello C2 = 36, double bass E1 = 28
    const low = { vln: 55, vla: 48, vc: 36, cb: 28 };
    for (const i of INSTS) for (const a of ARTS) for (const L of set(i, a).layers) expect(Math.min(...L.notes), `${i}-${a}`).toBeGreaterThanOrEqual(low[i]);
  });

  it('every stem listed exists, and the manifest lists exactly the stems the layers describe', () => {
    for (const i of INSTS)
      for (const a of ARTS) {
        const s = set(i, a);
        const id = stringSetId(i, a);
        for (const stem of s.notes) {
          const f = join(dir, id, `${stem}.mp3`);
          expect(existsSync(f), f).toBe(true);
          expect(statSync(f).size, f).toBeGreaterThan(1000);
        }
        for (const L of s.layers) {
          expect(s.notes).toContain(stringStem(L.dyn, L.notes[0], 1));
          for (const n of L.notes) expect(s.notes.some((x) => x.startsWith(`${L.dyn}-${n}-`)), `${id} ${L.dyn} ${n}`).toBe(true);
        }
        expect(s.notes.length).toBe(new Set(s.notes).size);
      }
  });

  it('a sustained note starts slowly: its measured attack is longer than a plucked note', () => {
    const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
    for (const i of INSTS) {
      const sus = set(i, 'sus').layers.flatMap((l) => l.attack);
      const pizz = set(i, 'pizz').layers.flatMap((l) => l.attack);
      expect(mean(sus), i).toBeGreaterThan(mean(pizz));
      for (const x of [...sus, ...pizz]) expect(x).toBeLessThan(2.5);
    }
    // the soft violins swell for a second or more; the loud layer is quicker
    const vln = set('vln', 'sus').layers;
    expect(Math.max(...vln[0].attack)).toBeGreaterThan(0.5);
    expect(Math.max(...vln[0].attack)).toBeGreaterThan(Math.max(...vln[1].attack));
  });

  it('the notes are near enough: no gap in a layer is wider than the player will stretch', () => {
    for (const i of INSTS)
      for (const a of ARTS)
        for (const L of set(i, a).layers) {
          for (let k = 1; k < L.notes.length; k++) expect(L.notes[k] - L.notes[k - 1], `${i}-${a} ${L.dyn} ${L.notes[k]}`).toBeLessThanOrEqual(2 * MAX_STRETCH[a] + 2);
        }
  });

  it('short notes have a second recording to alternate with', () => {
    for (const i of INSTS) for (const a of ['spic', 'pizz'] as const) for (const L of set(i, a).layers) expect(L.rr, `${i}-${a} ${L.dyn}`).toBe(2);
  });

  it('sizes stay under budget: all strings 13-17 MB, the first texture (sustained violins, violas, cellos) about 7 MB', () => {
    let all = 0;
    for (const i of INSTS) for (const a of ARTS) all += bytesOf(stringSetId(i, a));
    expect(all).toBeGreaterThan(13e6);
    expect(all).toBeLessThan(17e6);
    const first = (['vln', 'vla', 'vc'] as const).reduce((n, i) => n + bytesOf(stringSetId(i, 'sus')), 0);
    expect(first).toBeGreaterThan(6e6);
    expect(first).toBeLessThan(8e6);
    for (const i of INSTS) for (const a of ARTS) expect(bytesOf(stringSetId(i, a)), `${i}-${a}`).toBeLessThan(3.2e6);
  });

  it('has the CC0 credit', () => {
    expect(manifest.credits.strings).toMatch(/VSCO 2 Community Edition/);
    expect(manifest.credits.strings).toMatch(/CC0/);
    expect(manifest.credits.strings).toMatch(/Versilian/);
  });
});

describe('recorded strings: picking and re-tuning', () => {
  it('the nearest recorded note, and the rate that retunes it by its measured offset', () => {
    const L = set('vc', 'sus').layers[1];
    const n = nearestNote(L, L.notes[3] + 1);
    expect(L.notes[n.i]).toBe(L.notes[3]);
    expect(n.dist).toBe(1);
    expect(stringRate(60, 60, 0)).toBeCloseTo(1, 12);
    expect(stringRate(62, 60, 0)).toBeCloseTo(Math.pow(2, 2 / 12), 12);
    // a recording 20 cents sharp is slowed by 20 cents to sound on its note
    expect(stringRate(60, 60, 20)).toBeCloseTo(Math.pow(2, -0.2 / 12), 12);
  });
});

describe('recorded strings: bowing a held note', () => {
  it('starts early by the attack, so the loudness lands on the beat, and needs no new bow inside one recording', () => {
    const b = planBows(3, { length: 8, attack: 0.6, rebow: 4 });
    expect(b).toEqual([{ at: -0.6, offset: 0, fadeIn: 0 }]);
  });
  it('re-bows at least once a bar: a note of two bars gets a second bow at the bar line, past its attack, cross-faded', () => {
    const b = planBows(8, { length: 8, attack: 0.5, rebow: 4, xfade: 0.12 });
    expect(b.length).toBe(2);
    expect(b[1].at).toBeCloseTo(4 - 0.06, 6);
    expect(b[1].offset).toBe(0.5);
    expect(b[1].fadeIn).toBe(0.12);
  });
  it('re-bows before a recording runs out, even when the bar is longer than it', () => {
    const b = planBows(20, { length: 6, attack: 1, rebow: 16 });
    expect(b.length).toBeGreaterThanOrEqual(5);
    for (let k = 1; k < b.length; k++) expect(b[k].at - (k === 1 ? 0 : b[k - 1].at)).toBeLessThanOrEqual(6 - 1);
    // every bow, with its fades, stays inside the recording
    for (let k = 1; k < b.length; k++) {
      const span = (k + 1 < b.length ? b[k + 1].at : 20) - b[k].at + 0.12;
      expect(b[k].offset + span).toBeLessThanOrEqual(6);
    }
  });
  it('a note shorter than the recording gets one bow even without a bar given', () => {
    expect(planBows(2, { length: 8, attack: 0.1 }).length).toBe(1);
  });
});
