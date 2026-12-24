// docs/SPEC-FOCUS-NOTES.md (owner 2026-12-23): a take is clean only when the notes the exercise exists for are clean too, at
// the same 95 %. The table is whole, the detectors find the notes in every key, a missed key note alone is "almost" and
// never "not", and there is one mechanism.
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { catalog, generate } from '../src/engine/drills/generate';
import { guitarCatalog } from '../src/engine/drills/guitar';
import { analyzeTake, pairVoicingMisses } from '../src/engine/drills/analyze';
import { analyzeFree } from '../src/engine/drills/rubato';
import type { Drill, DrillSpec, PlayedNote } from '../src/engine/drills/types';
import { asksOf, KEY_MODULES, KEY_TABLE, MODAL_TASKS, namesMode } from '../src/engine/verdict/keyTable';
import { colourFault, coloursOfSym, keyFault, modeFault, modeHeard, modeSpans, scaleNamed, sungKeyFault, tellingInts, tellingPcs, type ModeSpan } from '../src/engine/verdict/keyNotes';
import { takeWords } from '../src/engine/resultWords';
import { errorsAllowed, verdictAgainstPass, verdictOf } from '../src/engine/verdict/bar';
import { MODE_STEPS } from '../src/engine/modes';
import { MODE_LEVELS, sungScales, underPass } from '../src/engine/vocal';
import { genImprovStage } from '../src/engine/improv/stageGen';
import { STAGES } from '../src/engine/improv/stageLadder';
import { STANDARDS } from '../src/engine/standardsLib';
import { IMPROV_LEVELS } from '../src/engine/charts';
import { gradeChartComp, chartCompHits } from '../src/engine/piece/chartTake';
import { pieceFromChart } from '../src/engine/piece/fromChart';

const mod12 = (n: number) => ((n % 12) + 12) % 12;
const FSI = '⁨', PDI = '⁩';
const all = () => [...catalog(), ...guitarCatalog()];
const levelKey = (keys: unknown): number => (Array.isArray(keys) ? (keys[0] as number) : 0);
/** The first item of every (family, kind) whose drill has key notes, and every drill once. */
const ITEMS = (() => {
  const seen = new Map<string, { spec: DrillSpec; keys: readonly number[] }>();
  const stray: string[] = [];
  for (const f of all())
    for (const l of f.levels)
      for (const x of l.specs) {
        const spec = { ...x, key: (x as { key?: number }).key ?? levelKey(l.keys) } as DrillSpec;
        const d = generate(spec);
        if (!d.notes.some((n) => n.keyNote)) continue;
        if (KEY_TABLE[d.spec.family]?.cls !== 'a') stray.push(d.itemId);
        const id = `${d.spec.family}:${d.spec.kind}`;
        // (a level of a few keys only: open strings that ring in E, A, D)
        if (!seen.has(id)) seen.set(id, { spec, keys: Array.isArray(l.keys) && l.keys.length < 12 ? (l.keys as number[]) : Array.from({ length: 12 }, (_, k) => k) });
      }
  return { seen, stray };
})();

/** The model take: every written note on time (`edit` changes a note's key; null leaves it out). */
function play(d: Drill, bpm: number, edit: (i: number, p: number) => number | null = (_, p) => p): PlayedNote[] {
  const ms = 60000 / bpm;
  const swing = !!d.spec.swing;
  return d.notes.flatMap((n, i) => {
    const p = edit(i, n.pitch);
    if (p === null) return [];
    const f = n.beat - Math.floor(n.beat);
    const on = (swing && Math.abs(f - 0.5) < 1e-6 ? Math.floor(n.beat) + 2 / 3 : n.beat) * ms;
    return [{ pitch: p, on, off: on + n.dur * ms * 0.95, vel: 78 }];
  });
}
const keyIdx = (d: Drill): number[] => d.notes.flatMap((n, i) => (n.keyNote ? [i] : []));
const strip = (d: Drill): Drill => ({ ...d, notes: d.notes.map(({ keyNote: _k, ...n }) => n) });
const spec = (family: string, kind: string, o: Partial<DrillSpec> = {}): DrillSpec => ({ family, kind, key: 0, hands: 'R', ...o }) as DrillSpec;

describe('the table: every exercise type says what it is about', () => {
  it('every family of every course has a row with a reason; no row without a family; (a) says what it asks, (b) and (c) ask nothing', () => {
    const fams = new Set(all().map((f) => f.id as string));
    expect([...fams].filter((f) => !KEY_TABLE[f]), 'a new family needs its row in verdict/keyTable.ts').toEqual([]);
    expect(Object.keys(KEY_TABLE).filter((f) => !fams.has(f))).toEqual([]);
    for (const [id, r] of [...Object.entries(KEY_TABLE), ...Object.entries(KEY_MODULES)]) {
      expect(r.why.length, id).toBeGreaterThan(10);
      if (r.cls === 'a') expect(!!r.asks?.length || !!r.kinds?.some((k) => k.asks.length), id).toBe(true);
      else expect([r.asks, r.kinds], id).toEqual([undefined, undefined]);
    }
  });
  it('a family that is not (a) has no key notes; an (a) family has them', () => {
    expect(ITEMS.stray).toEqual([]);
    const have = new Set([...ITEMS.seen.keys()].map((k) => k.split(':')[0]));
    // (improvisation has no written notes: its modes are read over the spans, below)
    const none = Object.entries(KEY_TABLE).filter(([f, r]) => r.cls === 'a' && !have.has(f) && !r.asks?.includes('improv')).map(([f]) => f);
    expect(none).toEqual([]);
  });
  it('every kind with key notes has them in all 12 keys', () => {
    const bad: string[] = [];
    for (const [id, x] of ITEMS.seen)
      for (const key of x.keys) {
        const d = generate({ ...x.spec, key });
        if (!d.notes.some((n) => n.keyNote)) bad.push(`${id} in ${key}`);
      }
    // (guitar chord grips that leave the colour out in one key: the open strings ring other chords in G, the one-hand grip has no room for the ♯11 in B♭)
    expect(bad.filter((x) => !/^(g-color:gop-(ring|high) in 7|g-(cmel:cm|cmarr:ar)-\w+ in 10)$/.test(x))).toEqual([]);
  });
});

describe('the detectors', () => {
  const pcs = (d: Drill): number[] => [...new Set(keyIdx(d).map((i) => mod12(d.notes[i].pitch - d.spec.key)))].sort((a, b) => a - b);
  it('a mode against its plain scale: the parallel major or natural minor, a dominant mode against Mixolydian', () => {
    const T: [Parameters<typeof tellingInts>[0], number[]][] = [
      ['lydian', [6]], ['dorian', [9]], ['phrygian', [1]], ['mixolydian', [10]], ['locrian', [1, 6]], ['harmonic-minor', [11]], ['melodic-minor', [9, 11]],
      ['lydian-dominant', [6]], ['altered', [1, 3, 6, 8]], ['phrygian-dominant', [1, 8]], ['mixolydian-b6', [8]], ['bebop-dominant', [11]], ['whole-tone', [6, 8]],
      ['sixth-dim', [8]], ['minor-sixth-dim', [8, 9]] /* owner 2026-12-24: both its sixths */, ['dom5-dim', [5, 6, 8, 11]], ['blues', [6]], ['locrian-sharp2', [2]],
      ['ionian', []], ['aeolian', []], ['chromatic', []], ['major-pentatonic', []], ['minor-pentatonic', []],
    ];
    for (const [m, want] of T) expect([m, tellingInts(m)]).toEqual([m, want]);
  });
  it('the notes of the exercise, the same ones in every key; a plain scale has none', () => {
    for (const [o, want] of [[{ scale: 'lydian' }, [6]], [{ scale: 'dorian' }, [9]], [{ scale: 'harmonic', minor: true }, [11]], [{ scale: 'bebop-dom' }, [11]], [{ scale: 'six-dim' }, [8]], [{ scale: 'major' }, []], [{ scale: 'natural', minor: true }, []], [{ scale: 'pentatonic' }, []]] as [Partial<DrillSpec>, number[]][])
      for (let key = 0; key < 12; key++) expect([o.scale, key, pcs(generate(spec('scales', 'scale', { ...o, key, octaves: 2 })))]).toEqual([o.scale, key, want]);
  });
  it('all the modes on one root: each against its own plain scale', () => {
    const d = generate(spec('k-modes', 'mode-par', { option: 0 }));
    const bars = keyIdx(d).map((i) => [Math.floor(d.notes[i].beat / (d.beats / 7)), mod12(d.notes[i].pitch)]);
    expect([...new Set(bars.map((x) => x.join(':')))].sort()).toEqual(['1:9', '2:1', '3:6', '4:10', '6:1', '6:6']);
  });
  it('a scale switch: exactly its tells', () => {
    const d = generate(spec('k-switch', 'sw-pair', { option: 1 }));
    expect(keyIdx(d)).toEqual(d.notes.flatMap((n, i) => (n.sw?.role === 'tell' ? [i] : [])));
    expect(keyIdx(d).length).toBeGreaterThan(5);
  });
  it('a chord symbol: the colours it writes and no others; a plain one asks for none', () => {
    const C: [string, number[]][] = [['G7', []], ['Cmaj7', []], ['C6', []], ['G7sus4', []], ['Bm7b5', []], ['G7♯9', [3]], ['G7b9', [1]], ['G13', [9]], ['D♭9', [2]], ['C#m9', [2]], ['Cmaj7♯11', [6]], ['G7alt', [1, 3, 6, 8]], ['Dm11', [5]], ['C6/9', [2]], ['G9/B', [2]], ['G7♯9♭13', [3, 8]]];
    for (const [s, want] of C) expect([s, coloursOfSym(s)?.ints]).toEqual([s, want]);
  });
  it('a key change: the new key’s notes from the change on, on all three instruments', () => {
    for (const f of ['k-keys', 'g-keys', 'b-keys']) {
      const d = generate(spec(f, 'km-iiv', { option: 1, key: 0 }));
      const mine = keyIdx(d);
      expect(mine.length, f).toBeGreaterThan(0);
      for (const i of mine) expect([f, [3, 8, 10].includes(mod12(d.notes[i].pitch)), d.notes[i].beat >= 4]).toEqual([f, true, true]);
    }
  });
  it('a title names one scale on its own root, else on the exercise’s key', () => {
    expect(scaleNamed('Side-slip in D dorian: the So What voicing', 0)).toEqual({ root: 2, mode: 'dorian' });
    expect(scaleNamed('E♭ + F over Cm7 (dorian)', 5)).toEqual({ root: 0, mode: 'dorian' });
    expect(scaleNamed('Harmonic minor · C', 7)).toEqual({ root: 7, mode: 'harmonic-minor' });
    expect(scaleNamed('Triad pairs with colors (altered V, lydian I)', 0)?.mode).not.toBe('altered');
    expect(scaleNamed('Comping with an altered dominant', 0)).toBeNull();
    expect(scaleNamed('C major · 2 oct', 0)).toBeNull();
  });
});

describe('the one reader: the same 95 %, "almost" at the most', () => {
  const per = (n: number, lost: number) => Array.from({ length: n }, (_, i) => ({ exp: { pitch: 66, beat: i, dur: 1, hand: 'R' as const, keyNote: { k: 'scale' as const, of: { en: 'C Lydian', he: 'x' } } }, played: i < lost ? null : { pitch: 66, on: 0, off: 1, vel: 70 }, ok: i >= lost }));
  const say = { name: () => 'F♯', where: (b: number) => ({ en: `bar ${b + 1}`, he: `תיבה ${b + 1}` }) };
  it('up to 19 key notes all right; one may be missed from 20, two from 40', () => {
    for (const n of [1, 7, 19, 20, 39, 40]) {
      const k = errorsAllowed(n);
      expect([n, keyFault(per(n, k), say).faults, keyFault(per(n, k + 1), say).faults]).toEqual([n, 0, 1]);
    }
    expect(keyFault(per(7, 2), say).line!.en).toBe('F♯ of C Lydian missed, bar 1 (2 of 7)');
    expect(keyFault([], say)).toEqual({ of: 0, missed: 0, faults: 0 });
  });
  const cases: [string, DrillSpec][] = [
    ['a scale switch', spec('k-switch', 'sw-pair', { option: 1 })],
    ['a mode', spec('scales', 'scale', { scale: 'lydian', octaves: 2 })],
    ['a 6th-diminished scale', spec('scales', 'scale', { scale: 'six-dim', octaves: 2 })],
    ['a mode in chords', spec('k-sharm', 'hl-tb', { option: 1 })],
    ['a borrowed voice', spec('k-sharm', 'bw-one', { option: 0 })],
    ['a mode on the guitar', spec('g-harm', 'hl-line', { option: 3, instrument: 'guitar' })],
  ];
  it.each(cases)('%s: the key notes missed and all the rest right is "almost", in time and in free time, and the line names it', (_, s) => {
    const d = generate(s);
    const bpm = 80;
    const K = keyIdx(d);
    // (one more than the same 95 % of the key notes allows: one, under 20 of them)
    const lost = new Set(K.slice(0, errorsAllowed(K.length) + 1));
    const miss = play(d, bpm, (i, p) => (lost.has(i) ? null : p));
    expect(analyzeTake(d, bpm, play(d, bpm)).verdict).toBe('clean');
    // (the notes alone still pass: what kept it from clean is the key note)
    expect(analyzeTake(strip(d), bpm, miss).verdict).toBe('clean');
    const m = analyzeTake(d, bpm, miss);
    expect([m.verdict, m.key?.faults]).toEqual(['almost', 1]);
    expect(analyzeFree(d, play(d, bpm)).verdict).toBe('clean');
    expect(analyzeFree(d, miss).verdict).toBe('almost');
    // another note missed instead: clean, as before
    const other = d.notes.findIndex((n, i) => !n.keyNote && !n.sw && n.chordId === undefined && i > 3);
    if (other > 0) expect(analyzeTake(d, bpm, play(d, bpm, (i, p) => (i === other ? null : p))).verdict).toBe('clean');
  });
  it('the ♯9 a symbol names: the natural 9 in its place is a missed key note; the voicing is free in octave and inversion', () => {
    const d = generate(spec('k-reharm', 'rh-altered', { option: 0, hands: 'RL' }));
    const nine = keyIdx(d).filter((i) => d.notes[i].keyNote!.deg === '♯9');
    expect(nine.length).toBeGreaterThan(0);
    const m = analyzeTake(d, 60, play(d, 60, (i, p) => (i === nine[0] ? p - 1 : p)));
    expect(m.verdict).toBe('almost');
    expect(m.why.en).toMatch(/^♯9 of G7♯9♭13 missing, bar \d+$/);
    expect(m.why.he).toContain(`${FSI}♯9${PDI} של ${FSI}G7♯9♭13${PDI} חסר`);
    expect(analyzeTake(d, 60, play(d, 60, (i, p) => (i === nine[0] ? p + 12 : p))).key?.missed).toBe(0);
  });
  it('a triad pair with the wrong triad on top and every note there is "almost", never "not"', () => {
    const d = generate(spec('k-tpair', 'tpk-spread', { option: 0, hands: 'RL' }));
    const one = d.goal.pairVoicing![0];
    const id = one.chordId;
    // the other triad two octaves up: the same notes, the wrong triad on top
    const heard = (i: number) => d.notes[i].pitch + (d.notes[i].chordId === id && !one.top.includes(mod12(d.notes[i].pitch)) ? 24 : 0);
    const pairs = pairVoicingMisses(d.notes, d.goal.pairVoicing!, heard);
    expect(pairs).toEqual([id]);
    const per = d.notes.map((exp, i) => ({ exp, ok: true, played: { pitch: heard(i), on: 0, off: null, vel: 70 } }));
    const f = keyFault(per, { ...say, pairs });
    expect([f.missed, f.faults, f.line!.en]).toEqual([1, 1, 'The wrong triad on top, bar 1']);
    expect(verdictOf({ right: 1, faults: f.faults })).toBe('almost');
  });
  it('it is the result strip’s one line, in both languages', () => {
    const d = generate(spec('scales', 'scale', { scale: 'lydian', octaves: 2 }));
    const K = keyIdx(d).slice(0, 2);
    const m = analyzeTake(d, 80, play(d, 80, (i, p) => (i === K[0] ? null : p)));
    const w = takeWords(m);
    expect([w.verdict, w.line!.en, w.line!.he]).toEqual(['almost', 'F♯ of C Lydian missed, bar 1', `${FSI}F♯${PDI} של ${FSI}C${PDI} ${FSI}לידי${PDI} חסר, תיבה 1`]);
    // a switch keeps its fuller line, which says how it was missed
    const sw = generate(spec('k-switch', 'sw-pair', { option: 1 }));
    const k = keyIdx(sw)[0];
    const t = analyzeTake(sw, 60, play(sw, 60, (i, p) => (i === k ? p - 1 : p)));
    expect(t.verdict).toBe('almost');
    expect(takeWords(t).line!.en).toMatch(/^Bar \d+: you (stayed|switched)/);
  });
  it('the right note at the wrong moment is an error of the take, not a missed key note; a wrong key put right at once is one', () => {
    const d = generate(spec('scales', 'scale', { scale: 'lydian', octaves: 2 }));
    const k = keyIdx(d)[0];
    const late = play(d, 80).map((p, i) => (i === k ? { ...p, on: p.on + 110 } : p));
    expect(analyzeTake(d, 80, late).key?.missed).toBe(0);
    const p0 = play(d, 80);
    const fixed = [...p0.slice(0, k), { ...p0[k], pitch: p0[k].pitch - 1, on: p0[k].on - 40, off: p0[k].on + 40 }, { ...p0[k], on: p0[k].on + 110 }, ...p0.slice(k + 1)];
    const m = analyzeTake(d, 80, fixed);
    expect(m.perNote[k].err).toBe('corrected');
    expect([m.key?.missed, m.key?.line?.en]).toEqual([1, 'F♯ of C Lydian only after a wrong key, bar 1']);
  });
  it('key notes never raise a verdict and alone never give "not" (200 random takes)', () => {
    let s = 7;
    const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
    const rank = { clean: 2, almost: 1, not: 0 } as const;
    const ds = cases.map(([, x]) => generate(x));
    for (let t = 0; t < 200; t++) {
      const d = ds[t % ds.length];
      const share = rnd() * 0.14;
      const at = new Set(d.notes.flatMap((_, i) => (rnd() < share ? [i] : [])));
      const how = rnd();
      const take = play(d, 80, (i, p) => (!at.has(i) ? p : how < 0.5 ? null : p + 1));
      const a = analyzeTake(strip(d), 80, take).verdict;
      const b = analyzeTake(d, 80, take).verdict;
      expect(rank[b]).toBeLessThanOrEqual(rank[a]);
      if (a !== 'not') expect(b).not.toBe('not');
    }
  });
});

describe('improvisation: the mode asked or shown over a span', () => {
  const CM = [0, 4, 7, 11];
  const DM = [2, 5, 9, 0];
  const lyd = (at: number, beats = 4): ModeSpan => ({ at, beats, root: 0, mode: 'lydian', cts: CM, modal: true });
  const line = (xs: [number, number][]) => xs.map(([beat, midi]) => ({ beat, dur: 1, midi }));
  const grade = (xs: [number, number][], spans = [lyd(0), lyd(4), lyd(8), lyd(12)]) => modeFault(line(xs), spans, 4);
  it('modal: the telling note in 75 % of the spans; the line names the mode, the note and the bars', () => {
    expect(grade([[0, 66], [4, 66], [8, 66], [12, 67]]).faults).toBe(0);
    const f = grade([[0, 66], [4, 66], [8, 67], [12, 67]]);
    expect([f.faults, f.missed, f.of, f.at]).toEqual([1, 2, 4, [3, 4]]);
    expect(f.line!.en).toBe('Lydian asked: ♯4 (F♯) not heard in bars 3–4');
    expect(f.line!.he).toBe(`מודוס ${FSI}לידי${PDI}: ${FSI}♯4${PDI} (${FSI}F♯${PDI}) לא נשמע בתיבות ${FSI}3–4${PDI}`);
    expect(f.todo!.en).toBe('Play it at least once over each of these chords');
  });
  it('one long chord: once in every 8 bars; 4 bars and more left over are asked for on their own, fewer join the 8 before', () => {
    const cut = (bars: number, meter = 4) => modeSpans(Array.from({ length: bars }, (_, k) => lyd(k * meter, meter)), { meter, modal: true }).map((s) => [s.at / meter, s.beats / meter]);
    expect(cut(1)).toEqual([[0, 1]]);
    expect(cut(8)).toEqual([[0, 8]]);
    expect(cut(11)).toEqual([[0, 11]]);
    expect(cut(12)).toEqual([[0, 8], [8, 4]]);
    expect(cut(16)).toEqual([[0, 8], [8, 8]]);
    expect(cut(19)).toEqual([[0, 8], [8, 11]]);
    expect(cut(16, 3)).toEqual([[0, 8], [8, 8]]);
    // 16 bars with the ♯4 in the first 8 only: one of two stretches, and the line names the other one
    const two = modeSpans([lyd(0, 64)], { meter: 4, modal: true });
    const f = grade([[0, 66], [8, 67], [40, 67]], two);
    expect([f.faults, f.line!.en, f.todo!.en]).toEqual([1, 'Lydian asked: ♯4 (F♯) not heard in bars 9–16', 'Play it at least once in every 8 bars']);
    expect(grade([[0, 66], [40, 66]], two).faults).toBe(0);
  });
  it('a two-chord vamp of one scale is one stretch in a modal task (Dm7 G7: D Dorian), and separate chords in a progression', () => {
    const v = [0, 1, 2, 3].map((k): ModeSpan => (k % 2 ? { at: k * 4, beats: 4, root: 7, mode: 'mixolydian', cts: [7, 11, 2, 5], sym: 'G7' } : { at: k * 4, beats: 4, root: 2, mode: 'dorian', cts: DM, sym: 'Dm7' }));
    expect(modeSpans(v, { meter: 4, modal: true }).map((s) => [s.mode, s.beats])).toEqual([['dorian', 16]]);
    expect(modeSpans(v, { meter: 4, modal: false })).toHaveLength(4);
  });
  const dor: ModeSpan = { at: 0, beats: 4, root: 2, mode: 'dorian', cts: DM, sym: 'Dm7' };
  const dorOf = (xs: [number, number][], s = dor) => modeFault(line(xs), [s], 4);
  it('a mode inside a progression: its telling note may stay out, the note that contradicts it may not', () => {
    expect(dorOf([[0, 62], [1, 65], [2, 69], [3, 72]]).faults).toBe(0);
    expect(dorOf([[0, 62], [1, 71], [2, 69]]).faults).toBe(0);
    const f = dorOf([[0, 62], [1, 70], [2, 74], [3, 69]]);
    expect([f.faults, f.at]).toEqual([1, [1]]);
    expect(f.line).toEqual({ en: 'D Dorian: ♭6 (B♭) instead of 6 (B) in bar 1', he: `${FSI}D${PDI} ${FSI}דורי${PDI}: ${FSI}♭6${PDI} (${FSI}B♭${PDI}) במקום ${FSI}6${PDI} (${FSI}B${PDI}) בתיבה ${FSI}1${PDI}` });
    expect(f.todo).toEqual({ en: 'Play B there, or lead B♭ by a half step into a note of the chord', he: `נגנו שם ${FSI}B${PDI}, או הובילו את ${FSI}B♭${PDI} בחצי טון לצליל של האקורד` });
    // the same line in a modal task needs the B
    expect(dorOf([[0, 62], [1, 65], [2, 69], [3, 72]], { ...dor, modal: true }).faults).toBe(1);
  });
  it('what does not contradict: a half step within a beat into a note of the chord or the telling note, an enclosure of one, the next chord’s note an eighth early', () => {
    const ok = (xs: [number, number][], more: ModeSpan[] = []) => modeFault(line(xs), [dor, ...more], 4).missed;
    expect(ok([[0, 70], [0.5, 69]])).toBe(0); // B♭ A
    expect(ok([[0, 70], [0.5, 71]])).toBe(0); // B♭ B
    expect(ok([[0, 70], [0.5, 68], [1, 69]])).toBe(0); // B♭ G♯ A
    expect(ok([[0, 70], [2, 69]])).toBe(1); // held for two beats first
    expect(ok([[0, 70], [0.5, 67], [1, 65]])).toBe(1); // B♭ G F: a line in D minor
    expect(ok([[0, 70], [0.5, 68], [1, 67]])).toBe(1); // around G♯, no note of the chord between them
    expect(ok([[0, 70]])).toBe(1); // the last note of the line
    const gm: ModeSpan = { at: 4, beats: 4, root: 7, mode: 'dorian', cts: [7, 10, 2, 5], sym: 'Gm7' };
    expect(ok([[0, 62], [3.5, 70], [4.5, 74]], [gm])).toBe(0);
    expect(ok([[0, 62], [3, 70], [4.5, 74]], [gm])).toBe(1);
  });
  it('75 % of the chords of a progression keep their mode', () => {
    const four = [0, 4, 8, 12].map((at): ModeSpan => ({ ...dor, at }));
    const bad = (n: number) => modeFault(line(four.flatMap((s, k): [number, number][] => [[s.at, k < n ? 70 : 69], [s.at + 2, 62]])), four, 4);
    expect([bad(1).faults, bad(2).faults, bad(2).at]).toEqual([0, 1, [1, 2]]);
  });
  it('one of several telling notes is enough (altered); a silent span and a plain mode are not counted; an added-note scale contradicts nothing in a progression', () => {
    const alt: ModeSpan = { at: 0, beats: 4, root: 7, mode: 'altered', cts: [7, 11, 2, 5], modal: true };
    expect(grade([[0, 68], [1, 71]], [alt]).faults).toBe(0);
    expect(grade([[0, 67], [1, 71]], [alt]).faults).toBe(1);
    expect(grade([[0, 60]], [{ ...lyd(0), mode: 'ionian' }]).of).toBe(0);
    expect(grade([[8, 66]], [lyd(0), lyd(8)]).of).toBe(1);
    expect(modeHeard(line([[0, 67]]), { at: 0, beats: 4, root: 7, mode: 'bebop-dominant', cts: [7, 11, 2, 5] })?.ok ?? null).toBeNull();
  });
  it('a mode that is its chord’s usual one has its telling note too (Dorian on ii, Lydian on IV); a Mixolydian over its dominant names no colour', () => {
    expect(tellingPcs('dorian', 2)).toEqual([11]);
    expect(tellingPcs('lydian', 5)).toEqual([11]);
    expect(modeHeard(line([[0, 67]]), { at: 0, beats: 4, root: 7, mode: 'mixolydian', cts: [7, 11, 2, 5], modal: true })).toBeNull();
  });
  const stage = (code: string, o: Partial<DrillSpec> = {}) => genImprovStage(spec('k-istage', 'is-stage', { hands: 'RL', option: STAGES.findIndex((s) => s.code === code), salt: 'c1', ...o }));
  it('modal or functional is data of the key table: every id is real, every modal tune of the library is there', () => {
    const real = new Set<string>([...STAGES.map((s) => s.code), ...IMPROV_LEVELS.map((l) => `c${l.n}`), ...STANDARDS.map((s) => s.id), 'im-drone-dor']);
    expect(Object.keys(MODAL_TASKS).filter((id) => !real.has(id))).toEqual([]);
    for (const [id, r] of Object.entries(MODAL_TASKS)) expect(r.why.length, id).toBeGreaterThan(8);
    expect(STANDARDS.filter((s) => s.group === 'modal' && !MODAL_TASKS[s.id]).map((s) => s.id)).toEqual([]);
  });
  it('a stage asks for modes where its task names them or its sheet shows them (Level 5 up), never on a Harris stage; the telling note only in the modal ones', () => {
    for (const st of STAGES) {
      const g = stage(st.code, st.mode === 'minor' ? { minor: true } : {}).goal.stage!;
      const named = !st.cards.includes('harris') && (namesMode(st.code) || st.level >= 5);
      expect([st.code, !!g.modes?.length]).toEqual([st.code, named && g.scales.some((s) => s.mode)]);
      expect([st.code, new Set(g.modes?.map((m) => !!m.modal))]).toEqual([st.code, new Set(g.modes?.length ? [['1a', '3c', '4e', '8b'].includes(st.code)] : [])]);
    }
    // the vamp "Dorian or Lydian", 16 bars on one chord: asked twice
    const v = stage('3c').goal.stage!.modes!;
    expect(v.map((m) => [m.at, m.beats, tellingPcs(m.mode, m.root).length > 0])).toEqual([[0, 32, true], [32, 32, true]]);
  });
  it('a take of a vamp: right in everything and without the mode’s note is not clean, with the bars marked and what to do; with it, no fault', () => {
    const d = stage('3c');
    const m = d.goal.stage!.modes![0];
    const ms = 60000 / d.startBpm;
    const sc = d.goal.stage!.scales[0];
    const lh = d.notes.filter((n) => n.hand === 'L').map((n) => ({ pitch: n.pitch, on: n.beat * ms, off: (n.beat + n.dur * 0.95) * ms, vel: 60 }));
    const [a, b, c] = [0, 1, 2].map((k) => 72 + mod12(sc.cts[k] - 72));
    const tell = 72 + mod12(tellingPcs(m.mode, m.root)[0] - 72);
    const mk = (withTell: boolean) => [...lh, ...Array.from({ length: d.beats / 4 }, (_, bar) => (bar % 2 === 0 ? [a, b, c, b, withTell ? tell : a, c] : [c, b, a, c, b]).map((pitch, k) => ({ pitch, on: (bar * 4 + k * 0.5) * ms, off: (bar * 4 + k * 0.5 + 0.45) * ms, vel: 70 }))).flat()].sort((x, y) => x.on - y.on);
    const plain = analyzeTake(d, d.startBpm, mk(false));
    const told = analyzeTake(d, d.startBpm, mk(true));
    expect([plain.key?.faults, plain.key?.at?.length, told.key?.faults]).toEqual([1, 16, 0]);
    expect(plain.verdict).not.toBe('clean');
    if (told.verdict === 'clean') {
      expect(plain.verdict).toBe('almost');
      expect(plain.say!.line.en).toMatch(/not heard in bars 1–16\. Play it at least once in every 8 bars$/);
    }
  });
});

describe('free comping: a written extension that never sounds is a missed key note', () => {
  it('colourFault: the first one named, with its bar; a plain symbol asks for none', () => {
    const F = colourFault([{ sym: 'Dm7', bar: 1, pcs: new Set([5, 0]) }, { sym: 'G7b9', bar: 2, pcs: new Set([11, 5]) }]);
    expect([F.faults, F.of, F.line!.en]).toEqual([1, 1, '♭9 of G7♭9 missing, bar 2']);
    expect(colourFault([{ sym: 'G7', bar: 1, pcs: new Set([11, 5]) }])).toEqual({ of: 0, missed: 0, faults: 0 });
  });
  it('a chart take whose 3rds and 7ths are all there and whose ♭9 never sounds is "almost", with the ♭9 clean', () => {
    const p = pieceFromChart({ kind: 'text', src: 'txt:t', title: 't', text: 'Dm7b5 | G7b9 | Cm6 | Cm6', orig: { key: 0, minor: true } }, { key: { key: 0, minor: true }, variant: { kind: 'ladder', step: 'V0' }, part: 'comp', bpm: 100 });
    const hits = chartCompHits(p, 0, 3, 'charleston');
    const o = { win: 0.35, bpm: 100, key: { key: 0, minor: true } };
    const bare = gradeChartComp(p, 0, 3, 'charleston', hits.map((h) => ({ beat: h.beat, pcs: h.guide })), o);
    expect([bare.verdict, bare.clean, bare.acc]).toEqual(['almost', false, 1]);
    const full = gradeChartComp(p, 0, 3, 'charleston', hits.map((h) => ({ beat: h.beat, pcs: [...h.guide, ...(h.sym.startsWith('G7') ? [8] : [])] })), o);
    expect([full.verdict, full.clean]).toEqual(['clean', true]);
  });
});

describe('the voice: a sung scale names its mode', () => {
  const lyd = MODE_LEVELS.flatMap((l) => l.items).find((x) => x.scale?.up === 'lydian' && x.scale.down === 'lydian')!;
  const targets = [...MODE_STEPS.lydian, ...MODE_STEPS.lydian.slice(0, -1).reverse()].map((x) => 65 + x);
  it('the ♯4 missed on the way up and down keeps the take under its level’s pass; every note right leaves the score alone', () => {
    const missed = targets.map((t) => (t - 65) % 12 !== 6);
    const f = sungKeyFault(sungScales(lyd, targets), targets, missed);
    expect([f.of, f.missed, f.faults, f.line!.en]).toEqual([2, 2, 1, 'B of F Lydian missed, note 4 (2 of 2)']);
    expect(sungKeyFault(sungScales(lyd, targets), targets, targets.map(() => true)).faults).toBe(0);
    const g = { unclear: false, score: 0.86, metrics: [], weakest: null };
    expect(underPass({ ...g, key: f }, 0.6).score).toBe(0.59);
    expect(underPass(g, 0.6).score).toBe(0.86);
    expect(verdictAgainstPass(0.59, 0.6)).toBe('almost');
  });
  it('up in one mode and down in another: each half by its own; a major scale has none', () => {
    const up = [...MODE_STEPS.mixolydian, ...MODE_STEPS.altered.slice(0, -1).reverse()].map((x) => 55 + x);
    const s = sungScales({ scale: { tonic: 'G', up: 'mixolydian', down: 'altered', hear: 'tonic' } }, up);
    expect(s.map((x) => [x.from, x.to, x.mode])).toEqual([[0, 8, 'mixolydian'], [8, 15, 'altered']]);
    expect(sungKeyFault(s, up, up.map(() => true)).of).toBe(1 + 4);
    expect(sungKeyFault(sungScales({ scale: { tonic: 'C', up: 'ionian', hear: 'figure' } }, MODE_STEPS.ionian), MODE_STEPS.ionian, MODE_STEPS.ionian.map(() => false)).of).toBe(0);
  });
});

describe('one mechanism', () => {
  const SRC = path.resolve(__dirname, '../src');
  const files = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(path.join(d, e.name)) : /\.tsx?$/.test(e.name) ? [path.join(d, e.name)] : []));
  const lines = files(SRC).flatMap((f) => fs.readFileSync(f, 'utf8').split(/\r?\n/).map((l, i) => ({ f: path.relative(SRC, f).replace(/\\/g, '/'), i: i + 1, l }))).filter((x) => !/^\s*(\/\/|\*|\/\*)/.test(x.l));
  const hits = (re: RegExp, not: string[] = []) => lines.filter((x) => re.test(x.l) && !not.includes(x.f)).map((x) => `${x.f}:${x.i}: ${x.l.trim().slice(0, 120)}`);
  it('the key notes are found, read and named in verdict/keyNotes.ts only', () => {
    expect(hits(/keyNote\b/, ['engine/verdict/keyNotes.ts', 'engine/drills/types.ts'])).toEqual([]);
    expect(hits(/errorsAllowed\([^)]*key|keyBar\(/, ['engine/verdict/keyNotes.ts'])).toEqual([]);
  });
  it('the old special cases are gone: a line that locks, a strict grace that rewrites a verdict, a voicing factor of its own', () => {
    expect(hits(/noteLines/)).toEqual([]);
    expect(hits(/graces === 'strict'/, ['engine/verdict/keyNotes.ts'])).toEqual([]);
    expect(hits(/switch-miss|change-miss/)).toEqual([]);
    expect(hits(/verdict = 'almost'.*(?:grace|key|colour)|(?:grace|key|colour).*verdict = 'almost'/i)).toEqual([]);
  });
  it('what a grader hands verdictOf as a fault is a stop, a slow find, a rule of a row, or the key notes', () => {
    const bad = lines.filter((x) => /verdictOf\(\{[^)]*faults:/.test(x.l) && !/faults: (?:[^,}]*\bkey\.faults|slow\b|gr\.seq|hesitations\b)/.test(x.l)).map((x) => `${x.f}:${x.i}`);
    expect(bad).toEqual([]);
  });
  it('a modal task is told from a functional one in the key table only', () => {
    expect(hits(/MODAL_TASKS\b/, ['engine/verdict/keyTable.ts', 'engine/verdict/keyNotes.ts'])).toEqual([]);
    expect(hits(/\bmodal: (?:true|false)\b/, ['engine/verdict/keyNotes.ts', 'engine/rotationSheet.ts'])).toEqual([]);
  });
  it('asksOf reads the table (a fast form asks what its source asks)', () => {
    expect(asksOf('k-switch', 'sw-pair')).toEqual(['switch']);
    expect(asksOf('harris', 'h23-pivotencl')).toEqual([]);
    expect(asksOf('g-speed', 'g-picking>tremolo')).toEqual(['scale']);
    expect(asksOf('nope', 'x')).toEqual([]);
  });
});
