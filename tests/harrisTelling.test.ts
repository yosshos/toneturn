// Owner 2026-12-23 and 12-24: who plays the major scale in an exercise on C 6th-diminished and forgets the A♭ did not play the exercise. Every
// generated drill that names one of the four Harris scales marks the notes that make it that scale, in every key and both hands; a half
// step that only leads into a note is never marked as one.
import { describe, expect, it } from 'vitest';
import { catalog, generate } from '../src/engine/drills/generate';
import { guitarCatalog } from '../src/engine/drills/guitar';
import { analyzeTake } from '../src/engine/drills/analyze';
import { keyFault, modeHeard, scaleNamed, tellingInts, type AskedScale } from '../src/engine/verdict/keyNotes';
import { errorsAllowed } from '../src/engine/verdict/bar';
import { HARRIS_SCALES } from '../src/engine/harrisEngine';
import type { Drill, DrillSpec, PlayedNote } from '../src/engine/drills/types';

const mod12 = (n: number) => ((n % 12) + 12) % 12;
/** What tells each scale, over its root: C 6th-diminished its A♭; the minor both its sixths (melodic minor has no A♭, harmonic minor no
 *  A); the dominant 7th its A♭ and B; the 7♭5 F, G♭, A♭ and B (Lydian dominant has the G♭ and no F). */
const TELLS: Record<string, number[]> = { 'sixth-dim': [8], 'minor-sixth-dim': [8, 9], 'dom-dim': [8, 11], 'dom5-dim': [5, 6, 8, 11] };
const INTS: Record<string, readonly number[]> = { 'sixth-dim': HARRIS_SCALES['six-dim'].ints, 'minor-sixth-dim': HARRIS_SCALES['six-dim-m'].ints, 'dom-dim': HARRIS_SCALES['dom-dim'].ints, 'dom5-dim': HARRIS_SCALES['dom5-dim'].ints };
/** A title that names one of the four: by its name, as "C6 / diminished", as its scale of chords (C6 and B°7), its elevator, or as "the Dm6 scale". */
const NAMED = /(?:6th|7th|7♭5)-diminished|[A-G][♭♯]?m?6 \/ diminished|[A-G][♭♯]?m?6 \/ [A-G][♭♯]?°7: |6-dim line|scale of chords|elevator|every chord as its 6th chord and diminished|the [A-G][♭♯]?(?:m6|7) scale — |the 6th chord's tones on the beats, its diminished between|the important minor over the whole ii–V|mixing per bar: four expressions|lines through the m6 and diminished scales|sixth on the fifth|borrowing inside/i;
const names = (d: Drill): boolean => NAMED.test(d.title.en) || /^(six-dim|six-dim-m|dom-dim|dom5-dim)$/.test(String(d.spec.scale ?? ''));
// (No exempt list: every one that names a scale plays its telling notes. Not named, and so without one: the pivots, also harris-20's on C6
// and on C°7, whose four notes hold no A♭; the brothers' and the minor 6ths' chords; the lines by the half-step rules.)

const LEVELS = [...catalog(), ...guitarCatalog()].flatMap((f) => f.levels.flatMap((l) => l.specs.map((x) => ({ id: l.id, x, keys: l.keys }))));
const at = (s: (typeof LEVELS)[number], key: number): Drill => generate({ ...s.x, key } as DrillSpec);
const asked = (d: Drill): AskedScale[] => {
  const one = d.asks?.length ? null : scaleNamed(d.title.en, d.spec.key);
  return (d.asks ?? (one ? [{ ...one, from: -1, to: 1e9 }] : [])).filter((a) => a.mode in TELLS);
};
const ITEMS = LEVELS.filter((s) => names(at(s, Array.isArray(s.keys) ? (s.keys[0] as number) : 0)));

describe('the telling notes of the four Harris scales', () => {
  it('what tells each of them', () => {
    for (const [m, want] of Object.entries(TELLS)) expect([m, tellingInts(m as Parameters<typeof tellingInts>[0])]).toEqual([m, want]);
  });
  it('every drill that names one marks them, at their pitches and nowhere else, in every key and both hands', () => {
    const none = new Set<string>();
    const wrong = new Set<string>();
    let drills = 0;
    for (const s of ITEMS)
      for (const key of Array.isArray(s.keys) && s.keys.length < 12 ? (s.keys as number[]) : Array.from({ length: 12 }, (_, k) => k)) {
        const d = at(s, key);
        drills++;
        const asks = asked(d);
        let told = 0;
        for (const n of d.notes) {
          const a = asks.find((x) => n.beat >= x.from - 1e-6 && n.beat < x.to - 1e-6);
          const x = a ? mod12(n.pitch - a.root) : -1;
          const tells = !!a && TELLS[a.mode].includes(x) && (!a.beats || Number.isInteger(n.beat));
          // the scale is the right one: its stretch holds no other note (a voice borrowed from outside, and what only leads on, apart)
          if (a && !INTS[a.mode].includes(x) && !a.beats && !/^bw-out/.test(d.spec.kind)) wrong.add(`${d.title.en}: ${n.pitch} at ${n.beat} is not on the scale asked`);
          if (tells && n.keyNote) told++;
          if (tells && ![n.keyNote, ...(n.keyNote?.also ?? [])].some((t) => t?.k === 'scale')) wrong.add(`${d.title.en}: ${n.pitch} at ${n.beat} (${n.hand}) is not marked`);
          if (!tells && n.keyNote?.k === 'scale') wrong.add(`${d.title.en}: ${n.pitch} at ${n.beat} is marked`);
        }
        if (!told) none.add(`${s.id} ${d.spec.family}:${d.spec.kind} ${d.title.en}`);
      }
    expect(drills).toBeGreaterThan(1000);
    expect([...none]).toEqual([]);
    expect([...wrong].slice(0, 20)).toEqual([]);
  }, 240000);
  /** The model take, with some of its notes left out or changed. */
  const play = (d: Drill, bpm: number, edit: (n: Drill['notes'][number]) => number | null): PlayedNote[] => {
    const ms = 60000 / bpm;
    return d.notes.flatMap((n) => {
      const p = edit(n);
      const f = n.beat - Math.floor(n.beat);
      const on = (d.spec.swing && Math.abs(f - 0.5) < 1e-6 ? Math.floor(n.beat) + 2 / 3 : n.beat) * ms;
      return p === null ? [] : [{ pitch: p, on, off: on + n.dur * ms * 0.95, vel: 78 }];
    });
  };
  it('who plays the plain scale is not clean: the A♭ left out, harmonic minor for the minor (its A), Lydian dominant for the 7♭5 (its F)', () => {
    const cases: [DrillSpec, number, number | null][] = [
      [{ family: 'harris', kind: 'h1-linear', key: 0, hands: 'R' } as DrillSpec, 8, null],
      [{ family: 'harris', kind: 'h1-linear', key: 0, hands: 'R', option: 1 } as DrillSpec, 9, null],
      [{ family: 'harris', kind: 'h1-linear', key: 0, hands: 'R', option: 3 } as DrillSpec, 5, null],
      [{ family: 'k-sharm', kind: 'sf-line', key: 0, hands: 'R', option: 0 } as DrillSpec, 3, 1], // G7's scale: D for its E♭
      [{ family: 'k-sixdim', kind: 'sd-inversions', key: 0, hands: 'R', option: 0 } as DrillSpec, 8, -1], // G for A♭ in B°7
    ];
    for (const [spec, pc, by] of cases) {
      const d = generate(spec);
      expect(analyzeTake(d, 70, play(d, 70, (n) => n.pitch)).verdict, d.title.en).toBe('clean');
      const m = analyzeTake(d, 70, play(d, 70, (n) => (mod12(n.pitch) !== pc ? n.pitch : by === null ? null : n.pitch - Math.sign(by) * Math.abs(by))));
      expect([d.title.en, m.key?.faults, m.verdict === 'clean']).toEqual([d.title.en, 1, false]);
    }
  });
  // Owner 2026-12-24: each kind of key note is judged by itself, with the same 95 %
  it('a missed borrowed voice never uses the allowance of the scale\'s own notes: each kind has its own count, and the line names it', () => {
    const d = generate({ family: 'k-sharm', kind: 'bw-walk', key: 0, hands: 'R', option: 0 } as DrillSpec);
    const of = (k: string) => d.notes.flatMap((n, i) => ([n.keyNote, ...(n.keyNote?.also ?? [])].some((t) => t?.k === k) ? [i] : []));
    const [voice, scale] = [of('borrowed'), of('scale')];
    expect([voice.length > 0, scale.length > 0]).toEqual([true, true]);
    const say = { name: (p: number) => String(p), where: () => ({ en: 'bar 1', he: 'תיבה 1' }) };
    const lose = (ix: number[]) => keyFault(d.notes.map((n, i) => ({ exp: n, ok: !ix.includes(i), played: ix.includes(i) ? null : { pitch: n.pitch, on: 0, off: 1, vel: 70 } })), say);
    const only = (xs: number[], ys: number[]) => xs.filter((i) => !ys.includes(i));
    // one more than its own kind allows: a fault, whatever the other kind holds; as many as it allows: none
    for (const [k, mine, rest, words] of [['borrowed', voice, scale, /borrowed note|return/], ['scale', scale, voice, /6th-diminished missed/]] as const) {
      const n = errorsAllowed(mine.length);
      const own = only(mine, rest);
      expect([k, lose(own.slice(0, n)).faults, lose(own.slice(0, n + 1)).faults]).toEqual([k, 0, 1]);
      expect(lose(own.slice(0, n + 1)).line!.en).toMatch(words);
      expect(n + 1 > 1 ? lose(own.slice(0, n + 1)).line!.en : `(${1} of ${mine.length})`).toContain(`of ${mine.length})`);
    }
  });
  it('a note of two kinds counts in both', () => {
    const note = (pitch: number, k: 'scale' | 'borrowed', also?: 'borrowed') => ({ exp: { pitch, beat: 0, dur: 1, hand: 'R', keyNote: { k, of: { en: k, he: k }, ...(also ? { also: [{ k: also, of: { en: also, he: also } }] } : {}) } }, ok: false, played: null }) as unknown as Parameters<typeof keyFault>[0][number];
    const good = (k: 'scale' | 'borrowed') => { const n = note(60, k); return { ...n, ok: true, played: { pitch: 60, on: 0, off: 1, vel: 70 } }; };
    const say = { name: (p: number) => String(p), where: () => ({ en: 'bar 1', he: 'תיבה 1' }) };
    // twenty of the scale allow one; the same note is one of three borrowed ones, which allow none
    const f = keyFault([note(68, 'scale', 'borrowed'), ...Array.from({ length: 19 }, () => good('scale')), good('borrowed'), good('borrowed')], say);
    expect([f.of, f.missed, f.faults]).toEqual([22, 1, 1]);
    expect(f.line!.en).toMatch(/^Borrowed/);
  });
  it('improvising on C minor 6th-diminished: the A is Cm6’s own note and does not tell the scale, the A♭ does (as before both sixths were marked)', () => {
    const span = { at: 0, beats: 4, root: 0, mode: 'minor-sixth-dim', cts: [0, 3, 7, 9], modal: true } as unknown as Parameters<typeof modeHeard>[1];
    const line = (...ps: number[]) => ps.map((midi, i) => ({ midi, beat: i, dur: 1 })) as unknown as Parameters<typeof modeHeard>[0];
    expect(modeHeard(line(60, 63, 67, 69), span)?.ok).toBe(false);
    expect(modeHeard(line(60, 63, 67, 68), span)?.ok).toBe(true);
  });
  it('Barry’s chromatic scale: the A♭ that leads into A is not a telling note, the one on the beat is', () => {
    const d = generate({ family: 'k-harrisline', kind: 'hl-chrom', key: 0, hands: 'R', option: 2 } as DrillSpec);
    const sixths = d.notes.filter((n) => [8, 9].includes(mod12(n.pitch)));
    expect(sixths.some((n) => !Number.isInteger(n.beat))).toBe(true);
    for (const n of sixths) expect([n.beat, !!n.keyNote]).toEqual([n.beat, Number.isInteger(n.beat)]);
  });
});
