// Key index speed (2026-12-19): the by-key index generates every drill of every level in every key (the piano's 37 000,
// 150-190 s cold in the test run). The generators it spends its time in (the reharm-by-rule search, the voice-leading plan,
// the chart parser, the guitar placements) were made faster WITHOUT changing a single output. This pins that: per family of
// each instrument, one digest over every drill of every sixth level (ids, order, the whole drill as JSON) and the first and
// middle key of each spec of the other levels, taken from the code BEFORE the change (tests/fixtures/
// keyIndexGolden.json). A generator change that moves any note, title or id fails here; an intended one regenerates the file
// (KI_GOLDEN_UPDATE=1 npx vitest run tests/keyIndexGolden.test.ts), the diff of which is the review.
// Re-recorded 2026-12-23, `k-istage` alone: no left hand in an improvisation stage take (owner 2026-12-22) — its notes, title and
// signature are the right hand's; the ids and every other family's digest are unchanged.
// Re-recorded 2026-12-23 (SPEC-FOCUS-NOTES), four families: the moving voice of a borrowed note named (k-sixdim, g-harm, g-harris), the
// one-minute changes named in their own key (voicings). No note moved.
// Re-recorded 2026-12-24, `k-switch` alone: the grey staff carries the asked staff's spelling (one spelling on both staves). Compared
// drill by drill with 0.264 (348 drills): only that and the key-note marks were added.
// Re-recorded 2026-12-24, `k-istage` alone: a chord of the key takes the scale of its degree (tests/keyScales.test.ts). Compared drill by
// drill (972): 325 changed, in the scale lists alone (stage scales, modes and colours, the free bars' scale); no note, id, title or tempo.
// And again the same day: natural minor over the tonic minor chord at Levels 0-3 (0a 0b 1b 1c 2c 2q 3q in minor): 84 drills, scale lists alone.
// And the notes of a motif or a call the app gave, listed beside the scale (`given`, tests/givenMaterial.test.ts): 14 drills of 0b 1c 2c 6d,
// that list and the same notes in 6d's mode spans alone.
// And the written names of the quick studies' notes (2q 3q 4q 5q: G♯ in A minor, tests/improvSpelling.test.ts): with `spell` taken off the
// notes the digest is the one pinned before; 43 notes of 18 of the 352 drills got a name, nothing else moved.
// And G♯ minor's raised 7th over its own tonic (F𝄪, as over V7; it fell back to G): the names of 5 notes in two quick studies.
// Re-recorded 2026-12-24, `voicings`, `g-jazz` and `b-std` alone: the tune is called "So What" (it was "So What / Impressions"). Compared drill
// by drill with 0.267.0 (all 1,740 drills of the three): 36 changed, 12 in each, in that name inside the English and Hebrew titles alone; no
// note, id, key, signature or tempo.
// The same day, `voicings` alone: the top voice's flag of the open voicings is on the top note. The voice-leading pass moved the notes and
// left it on a middle one. Of 21,271 drills 6 changed (two kinds, three keys each), in `accent` alone.
//
// Re-recorded 2026-12-25, `scales`, `fingers` and `control` (piano): a chromatic scale's own tonic is named as the scale is (B♭ chromatic
// starts on B♭, not A♯). Proved by switching that one line off: every digest is then the one pinned before.
// Re-recorded 2026-12-24, the families with minor keys on every instrument (tests/minorNames.test.ts): the raised 6th and 7th are written
// raised (G♯ in A minor on guitar and bass, B♯ in C♯ minor), and the diminished chord on that note is named with it (F♯°7 under G). With
// `spell`, `sharps` and `title` taken off, every family's digest is the one pinned before.
// Re-recorded 2026-12-25, 122 families (piano 48, guitar 31, bass 43; with the raised notes of minor keys of 2026-12-24), for three changes of the night, compared drill by drill over all 96,598
// drills in every key: (1) the chords of a chart and the notes under them by the key's and the root's letters (tests/chartNames.test.ts):
// names, titles and nothing else (whole tunes too, taken again the same night: names in 872 more drills; the secondary dominants of the cadences and Harris's colours, 554); (2) k-ctone's last chord (tests/chordFits.test.ts), 12 drills; (3) ♭9 and ♭13 on a dominant on its way
// to a minor chord (tests/altTensions.test.ts), other notes in 192 drills of voicings-13 and -17 and k-cadlib-6, -9, -20 and -22, and the
// other versions of a tension listed beside the chord (`or`) in the comping drills with plain dominants.
// Re-recorded 2026-12-25 (the four faults of the shared improvisation engine, tests/improvEngineFaults.test.ts), `k-istage` alone (piano): an improvisation
// stage's goal carries the take's tonic (`goal.stage.tonic`, for the novelty check) and, from Level 1 where the line has no rule of its own, `line: 'steps'`. Compared
// drill by drill with 0.268 (all 972 drills of the stages, 12 keys, both modes): with those two fields taken off the digest is the one pinned before.
// Re-recorded 2026-12-25 again, six families: g-ctone (the common-tone phrase sounds its chords, tests/chordFits.test.ts); k-dimcol,
// k-istage, k-gospel, k-odd and b-soul (a bar's chords written with their lengths, "C / B♭/D C/E", tests/chordSpots.test.ts). In all
// 96,598 drills no other chart, and no note outside g-ctone-5, moved.
//
// The second half checks the small replaced pieces against the straightforward versions they replaced (kept here as the
// oracle, not in src): pcOptimum's numeric memo key, the guitar placement and drop-2 searches with early pruning.
import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import '../src/engine/topics';
import { cachedDrill, levelKeys, shownFamilies, specDrills } from '../src/engine/drills/plan';
import { DEFAULT_DRILL_SETTINGS, type DrillSettings } from '../src/engine/drills/types';
import { pcOptimum } from '../src/engine/drills/voicePlan';
import { placements } from '../src/engine/drills/cadenceLibrary';
import { drop2Voicings } from '../src/engine/drills/guitar';
import { noteAt, tuningById, type Tuning } from '../src/engine/fretboard';
import { parseChord } from '../src/engine/charts';

const FILE = new URL('./fixtures/keyIndexGolden.json', import.meta.url);
const INSTRUMENTS = ['piano', 'guitar', 'bass'] as const;
type Golden = Record<string, Record<string, string>>;

/** A drill as JSON without its key-note marks (SPEC-FOCUS-NOTES): what is written and named, which is what this pins. */
const MARKS = new Set(['keyNote', 'asks', 'keyPath']);
const written = (d: unknown): string => JSON.stringify(d, (k, v) => (MARKS.has(k) || (k === 'modes' && Array.isArray(v) && typeof v[0] === 'object') ? undefined : v));
/**
 * One digest per family: every sixth level whole (all its drills, in all its keys: ids, order, the drill as JSON), the other
 * levels by the first and the middle key of each spec.
 */
function digests(inst: (typeof INSTRUMENTS)[number]): Record<string, string> {
  const out: Record<string, string> = {};
  const fams = shownFamilies({ ...DEFAULT_DRILL_SETTINGS, instrument: inst } as DrillSettings);
  for (const f of fams) {
    const h = createHash('sha1');
    f.levels.forEach((l, li) => {
      if (li % 6 === 0) {
        for (let k = 0; k < l.specs.length; k++) {
          const ds = specDrills(l, k, 'fifths-up');
          h.update(`${l.id}|${k}|${ds.length}|${ds.map((d) => d.itemId).join(',')}\n`);
          for (const d of ds) h.update(written(d));
        }
        return;
      }
      const keys = levelKeys(l, 'fifths-up');
      for (const s of l.specs) {
        const { stdKey, ...sp } = s as typeof s & { stdKey?: number };
        for (const key of [keys[0], keys[Math.floor(keys.length / 2)]]) {
          if (key === undefined) continue;
          h.update(written(cachedDrill({ ...sp, key: stdKey === undefined ? key : mod(key - stdKey, 12) })));
        }
      }
    });
    out[f.id] = `${f.levels.length}:${h.digest('hex').slice(0, 16)}`;
  }
  return out;
}

describe('key index outputs are unchanged by the speed-up', () => {
  const update = !!process.env.KI_GOLDEN_UPDATE;
  const golden: Golden = !update && existsSync(FILE) ? (JSON.parse(readFileSync(FILE, 'utf8')) as Golden) : {};
  for (const inst of INSTRUMENTS)
    it(`${inst}: every family's ids, order and sampled drills match the pinned digests`, () => {
      const got = digests(inst);
      if (update) {
        const all: Golden = existsSync(FILE) ? (JSON.parse(readFileSync(FILE, 'utf8')) as Golden) : {};
        all[inst] = got;
        writeFileSync(FILE, JSON.stringify(all, null, 1) + '\n');
        return;
      }
      const want = golden[inst];
      expect(want, `no pinned digests for ${inst}`).toBeTruthy();
      expect(Object.keys(got)).toEqual(Object.keys(want));
      const moved = Object.keys(want).filter((f) => got[f] !== want[f]);
      expect(moved, `families whose generated drills changed: ${moved.join(', ')}`).toEqual([]);
    }, 300000);
});

// ───────────────────────── the replaced pieces against what they replaced ─────────────────────────
const mod = (n: number, m: number) => ((n % m) + m) % m;

/** pcOptimum as it was: the memo key a string of both pitch-class lists. */
function pcOptimumRef(a: number[], b: number[]): number {
  const m = (n: number) => ((n % 12) + 12) % 12;
  const cd = (x: number, y: number) => Math.min(m(x - y), m(y - x));
  const perms = (xs: number[]): number[][] => (xs.length <= 1 ? [xs] : xs.flatMap((x, i) => perms([...xs.slice(0, i), ...xs.slice(i + 1)]).map((q) => [x, ...q])));
  let best = 99;
  if (a.length <= 6) for (const q of perms(b)) best = Math.min(best, Math.max(...a.map((x, i) => cd(x, q[i]))));
  else best = 0;
  return best;
}

describe('pcOptimum keeps its answers (numeric memo key)', () => {
  it('equals the plain computation on random voicings, repeated, of any size', () => {
    let seed = 12345;
    const r = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
    const voicing = (n: number) => Array.from({ length: n }, () => Math.floor(r() * 80) - 10);
    for (let t = 0; t < 400; t++) {
      const a = voicing(1 + Math.floor(r() * 7));
      const b = voicing(1 + Math.floor(r() * 6));
      const want = pcOptimumRef(a, b);
      // asked twice: the second answer comes from the memo
      expect(Object.is(pcOptimum(a, b), want), `${a} -> ${b}`).toBe(true);
      expect(Object.is(pcOptimum(a, b), want)).toBe(true);
    }
  });
  it('tells two lists apart whose digits would run together', () => {
    // (a target with fewer voices than the source reads as NaN, as it always did)
    expect(Object.is(pcOptimum([0, 1], [2]), pcOptimumRef([0, 1], [2]))).toBe(true);
    const x = pcOptimum([0, 1], [11, 5]);
    const y = pcOptimum([0], [1, 11, 5]);
    expect(Object.is(x, pcOptimumRef([0, 1], [11, 5]))).toBe(true);
    expect(Object.is(y, pcOptimumRef([0], [1, 11, 5]))).toBe(true);
  });
});

/** The guitar placement search as it was: every combination of frets, checked at the end. */
function placementsRef(tu: Tuning, pcs: number[], sets: number[][], shape: (ms: number[]) => boolean) {
  const want = new Set(pcs.map((p) => mod(p, 12)));
  const out: { s: number; f: number }[][] = [];
  for (const strings of sets) {
    const per = strings.map((s) => {
      const fs: number[] = [];
      for (let f = 1; f <= 14; f++) if (want.has(mod(noteAt(tu, s, f), 12))) fs.push(f);
      return fs;
    });
    const rec = (i: number, acc: { s: number; f: number }[]) => {
      if (i === strings.length) {
        const ms = acc.map((p) => noteAt(tu, p.s, p.f));
        if (!ms.every((m, k) => k === 0 || m > ms[k - 1])) return;
        if (new Set(ms.map((m) => mod(m, 12))).size !== want.size) return;
        const fr = acc.map((p) => p.f);
        if (Math.max(...fr) - Math.min(...fr) > 4 || !shape(ms)) return;
        out.push(acc.slice());
        return;
      }
      for (const f of per[i]) rec(i + 1, [...acc, { s: strings[i], f }]);
    };
    rec(0, []);
  }
  return out;
}
function drop2Ref(tu: Tuning, pcs: number[], strings: number[], hi = 15) {
  const want = pcs.map((p) => mod(p, 12));
  const per = strings.map((s) => {
    const fs: number[] = [];
    for (let f = 0; f <= hi; f++) if (want.includes(mod(noteAt(tu, s, f), 12))) fs.push(f);
    return fs;
  });
  const out: { s: number; f: number }[][] = [];
  const rec = (i: number, acc: { s: number; f: number }[]) => {
    if (i === strings.length) {
      const ms = acc.map((p) => noteAt(tu, p.s, p.f));
      if (!ms.every((m, k) => k === 0 || m > ms[k - 1])) return;
      if (new Set(ms.map((m) => mod(m, 12))).size !== 4) return;
      const fr = acc.map((p) => p.f);
      if (Math.max(...fr) - Math.min(...fr) > 4) return;
      if (!(ms[0] + 12 > ms[2] && ms[0] + 12 < ms[3] && ms[3] - ms[1] < 12)) return;
      out.push(acc.slice());
      return;
    }
    for (const f of per[i]) rec(i + 1, [...acc, { s: strings[i], f }]);
  };
  rec(0, []);
  return out.sort((a, b) => Math.min(...a.map((p) => p.f)) - Math.min(...b.map((p) => p.f)));
}

describe('guitar voicing searches keep their results (early pruning)', () => {
  const tu = tuningById('standard');
  const triadSets = [[4, 3, 2], [3, 2, 1]];
  const gripSets = [[6, 4, 3, 2], [5, 4, 3, 2]];
  it('placements: the same placements in the same order, for every root and chord shape', () => {
    const shapes: number[][] = [[0, 4, 7], [0, 3, 7], [0, 3, 6], [0, 4, 7, 11], [0, 3, 7, 10], [0, 4, 7, 10], [0, 3, 6, 10], [0, 4, 7, 9]];
    for (let root = 0; root < 12; root++)
      for (const iv of shapes) {
        const pcs = iv.map((x) => root + x);
        const sets = iv.length === 3 ? triadSets : gripSets;
        const close = (ms: number[]) => ms[ms.length - 1] - ms[0] < 12;
        for (const shape of [close, () => true]) {
          const got = placements(tu, pcs, sets, shape);
          const want = placementsRef(tu, pcs, sets, shape);
          expect(JSON.stringify(got), `root ${root} ${iv}`).toBe(JSON.stringify(want));
        }
      }
  });
  it('drop2Voicings: the same voicings in the same order', () => {
    for (let root = 0; root < 12; root++)
      for (const iv of [[0, 4, 7, 11], [0, 3, 7, 10], [0, 4, 7, 10], [0, 3, 6, 10], [0, 4, 7, 9]])
        for (const strings of [[4, 3, 2, 1], [5, 4, 3, 2], [6, 5, 4, 3]]) {
          const pcs = iv.map((x) => root + x);
          expect(JSON.stringify(drop2Voicings(tu, pcs, strings)), `root ${root} ${iv} ${strings}`).toBe(JSON.stringify(drop2Ref(tu, pcs, strings)));
        }
  });
});

describe('parseChord hands out a fresh object each time', () => {
  it('the same chord twice is equal and a change to one never reaches the next', () => {
    const a = parseChord('Cmaj7/E')!;
    const b = parseChord('Cmaj7/E')!;
    expect(a).toEqual(b);
    expect(a).not.toBe(b);
    a.root = 7;
    a.bass = 7;
    expect(parseChord('Cmaj7/E')).toEqual({ root: 0, iv: [0, 4, 7, 11], bass: 4 });
    expect(parseChord('H7')).toBeNull();
    expect(parseChord('H7')).toBeNull();
  });
});
