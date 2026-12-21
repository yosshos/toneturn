// Owner rule "one shared engine per concern" (CLAUDE.md; memories unified-engines, one-source-derived): ONE chord
// pitch-class reader (src/engine/chordPcs.ts). Each engine's own `chordPcs`-style copy (nine of them) is gone.
//   1. Parity: the old copies are kept here verbatim as the oracle and run against the canonical reader over every
//      chord symbol the app generates (the chart templates, the improv levels, the standards, the song book, the
//      stages' forms, the chord-label parser's whole quality table, in all 12 roots) and over every quality table.
//   2. Static sweep: a grep over src/ keeps the copies from coming back — no local `chordPcs` / `pcsOf` / `pcsOfInts`
//      / `pcs6` / `pcsAbove` definition outside chordPcs.ts; the inline `X.map((i) => mod12(root + i))` formula only shrinks.
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { pcsAbove, pcsOfChord, pcsOfPitches } from '../src/engine/chordPcs';
import { CHART_TEMPLATES, IMPROV_LEVELS, parseChart, parseChord } from '../src/engine/charts';
import { STANDARDS, chartText } from '../src/engine/standardsLib';
import { STAGES } from '../src/engine/improv/stageLadder';
import { SONGBOOK, SONG_QUAL_IV, songChordParts, songChords } from '../src/content/songbook';
import { chordLabel } from '../src/engine/drills/chartCells';
import { KQ_INTS } from '../src/engine/keyMoves';
import { QUALITY_INTS } from '../src/engine/chordRecognize';
import { QUALITY } from '../src/engine/perform';
import { SIX_DIM, SIX_TONES } from '../src/engine/bhInTime';
import { GQ_IV, GX_IV, gridIntervals, type GChord } from '../src/engine/progGrid';
import { chordOf, mirrorPcs, spPc, type MQ } from '../src/engine/mirrorGame';
import { harmonyOf, soundingOf } from '../src/engine/rotation';
import { spansOfChart } from '../src/engine/ruleCards';

const mod12 = (n: number) => ((n % 12) + 12) % 12;
const ROOTS = [...Array(12).keys()];

// ---- the old copies, verbatim (the oracle) ----
const OLD = {
  instGames: (root: number, q: keyof typeof QUALITY_INTS) => QUALITY_INTS[q].map((i) => mod12(Math.round(root + i))),
  keyMoves: (root: number, q: keyof typeof KQ_INTS) => KQ_INTS[q].map((i) => mod12(root + i)),
  perform: (key: number, deg: number, q: keyof typeof QUALITY) => QUALITY[q].map((x) => (key + deg + x) % 12),
  bhInTime: (root: number, kind: 'maj6' | 'm6') => SIX_TONES[kind].map((x) => mod12(root + x)),
  bhScale: (root: number, kind: 'maj6' | 'm6') => SIX_DIM[kind].map((x) => mod12(root + x)),
  progGrid: (c: Pick<GChord, 'root' | 'q' | 'x'>) => {
    const ivs = [...GQ_IV[c.q], ...(GX_IV[c.x] ?? [])];
    const out = (c.x === 'alt' ? ivs.filter((i) => i !== 7) : ivs).map((i) => mod12(c.root + i));
    return [...new Set(out)];
  },
  rotation: (root: number, iv: number[]) => [...new Set(iv.map((x) => mod12(root + x)))],
  voicing: (root: number, ints: number[], written: number[]) => [...ints, ...written].map((x) => mod12(root + x)),
  barry: (kind: 'dom7' | 'm6' | 'maj6', root: number) => (kind === 'dom7' ? [0, 4, 7, 10] : kind === 'm6' ? [0, 3, 7, 9] : [0, 4, 7, 9]).map((x) => mod12(root + x)).sort((a, b) => a - b),
  barryPcsOf: (midis: number[]) => [...new Set(midis.map((m) => ((m % 12) + 12) % 12))].sort((a, b) => a - b),
  generate: (ints: number[], root: number) => [...new Set(ints.map((x) => mod12(x + root)))],
  chartDrills: (c: { root: number; iv: number[] }) => c.iv.map((x) => mod12(c.root + x)),
  mirror: (c: { tones: { l: number; a: number }[] }) => c.tones.map(spPc),
};

/** Every chord symbol the app generates, as written. */
function appSymbols(): string[] {
  const out = new Set<string>();
  const addChart = (text: string, meter = 4) => {
    for (const c of parseChart(text, meter).chords) out.add(c.sym);
  };
  for (const t of CHART_TEMPLATES) addChart(t.text, t.style === 'waltz' ? 3 : 4);
  for (const l of IMPROV_LEVELS) addChart(l.text);
  for (const s of STANDARDS) addChart(chartText(s), s.style === 'waltz' ? 3 : 4);
  for (const st of STAGES) {
    const f = st.form as { text?: string; minorText?: string };
    if (f.text) addChart(f.text);
    if (f.minorText) addChart(f.minorText);
  }
  for (const song of SONGBOOK)
    for (const key of ROOTS)
      for (const flats of [true, false]) for (const c of songChords(song)) out.add(chordLabel(songChordParts(c, key, flats)));
  // the chord-label parser's whole quality table, on every root (the suffixes the app writes)
  for (const suffix of ['', 'm', 'maj7', 'm7', '7', 'm7b5', 'dim7', 'm6', '6', '9', '13', '7b9', '7#9', '7alt', '7sus4', 'sus4', 'sus2', 'aug', 'm9', 'm11', 'mMaj7', '5', 'add9', '6/9', '11', '7#11'])
    for (const r of ROOTS) out.add(chordLabel({ root: r, suffix }));
  return [...out];
}

describe('one chord-pitch reader: parity with the old copies', () => {
  it('every chord symbol the app generates reads the same pitch classes (old inline formula vs the one reader)', () => {
    const syms = appSymbols();
    expect(syms.length).toBeGreaterThan(300);
    let parsed = 0;
    for (const sym of syms) {
      const c = parseChord(sym);
      if (!c) continue;
      parsed++;
      const old = c.iv.map((x) => mod12(c.root + x));
      expect(pcsOfChord(c), sym).toEqual(old);
      expect(pcsAbove(c.root, c.iv), sym).toEqual(old);
      expect(OLD.chartDrills(c), sym).toEqual(pcsOfChord(c));
      expect(OLD.generate(c.iv, c.root), sym).toEqual(pcsOfChord(c));
      // a chord has each tone once: no interval of a symbol repeats a pitch class
      expect(new Set(old).size, sym).toBe(old.length);
    }
    expect(parsed).toBeGreaterThan(syms.length * 0.9);
  });

  it('a harmony span reads the same, with and without a substitution (rotation: the sounding chord)', () => {
    for (const t of CHART_TEMPLATES) {
      const p = parseChart(t.text, 4);
      for (const key of [0, 5, 7])
        for (const s of harmonyOf(spansOfChart(p, 4, p.bars).map((x) => ({ ...x, root: mod12(x.root + key) })), key, 4)) {
          const sounding = soundingOf(s);
          expect(pcsOfChord(sounding), t.id).toEqual(OLD.rotation(s.sub ? s.sub.root : s.root, s.sub ? s.sub.iv : s.iv));
        }
    }
  });

  it('every quality table of every engine, on every root', () => {
    for (const r of ROOTS) {
      for (const q of Object.keys(QUALITY_INTS) as (keyof typeof QUALITY_INTS)[]) expect(pcsAbove(r, QUALITY_INTS[q]), `inst ${q}`).toEqual(OLD.instGames(r, q));
      for (const q of Object.keys(KQ_INTS) as (keyof typeof KQ_INTS)[]) expect(pcsAbove(r, KQ_INTS[q]), `key ${q}`).toEqual(OLD.keyMoves(r, q));
      for (const q of Object.keys(QUALITY) as (keyof typeof QUALITY)[]) for (const deg of ROOTS) expect(pcsAbove(r + deg, QUALITY[q]), `perform ${q}`).toEqual(OLD.perform(r, deg, q));
      for (const k of ['maj6', 'm6'] as const) {
        expect(pcsAbove(r, SIX_TONES[k])).toEqual(OLD.bhInTime(r, k));
        expect(pcsAbove(r, SIX_DIM[k])).toEqual(OLD.bhScale(r, k));
      }
      for (const q of Object.keys(GQ_IV) as GChord['q'][])
        for (const x of ['none', '/3', '/5', '/7', '9', '11', '13', 'b9', '#9', '#11', 'b13', 'alt'] as GChord['x'][]) {
          const c = { root: r, q, x };
          expect(pcsAbove(c.root, gridIntervals(c)), `${q} ${x}`).toEqual(OLD.progGrid(c));
        }
      for (const q of Object.keys(SONG_QUAL_IV) as (keyof typeof SONG_QUAL_IV)[]) expect(pcsAbove(r, SONG_QUAL_IV[q])).toEqual(SONG_QUAL_IV[q].map((x) => mod12(r + x)));
      for (const kind of ['dom7', 'm6', 'maj6'] as const) {
        const iv = kind === 'dom7' ? [0, 4, 7, 10] : kind === 'm6' ? [0, 3, 7, 9] : [0, 4, 7, 9];
        expect(pcsAbove(r, iv).sort((a, b) => a - b), kind).toEqual(OLD.barry(kind, r));
      }
    }
  });

  it('the mirror game chords (spelled tones) read the same pitch classes', () => {
    const qs: MQ[] = ['maj', 'm', 'dim', 'maj7', 'm7', '7', 'm7b5', 'm6'];
    for (const l of [0, 1, 2, 3, 4, 5, 6])
      for (const a of [-1, 0, 1])
        for (const q of qs) {
          const c = chordOf({ l, a }, q);
          expect(mirrorPcs(c), `${l}${a}${q}`).toEqual(OLD.mirror(c));
        }
  });

  it('a set of sounded pitches reads ascending and unique (the old pcsOf of Barry and the harmony ladder)', () => {
    for (const midis of [[60, 64, 67, 72], [59, 62, 65, 68, 71], [48, 48, 60, 36], [-1, 11, 23]]) expect(pcsOfPitches(midis)).toEqual(OLD.barryPcsOf(midis));
  });
});

// ---- the static sweep ----
function files(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : /\.(ts|tsx)$/.test(f) ? [p] : [];
  });
}
const ROOT = join(__dirname, '..');
const SRC = files(join(ROOT, 'src'));
const LEAF = join('src', 'engine', 'chordPcs.ts');
const rel = (f: string) => f.slice(ROOT.length + 1);

describe('one chord-pitch reader: the copies cannot come back', () => {
  const DEFS = /\b(?:function|const|let)\s+(chordPcs|pcsOf|pcsOfInts|pcs6|pcsAbove|chordPcsOf|chordTones)\b\s*(?:=|\(|:)/;
  it('no local chordPcs / pcsOf / pcsOfInts / pcs6 / pcsAbove / chordPcsOf definition outside chordPcs.ts', () => {
    const hits = SRC.filter((f) => rel(f) !== LEAF)
      .flatMap((f) => readFileSync(f, 'utf8').split('\n').map((l, i) => [f, i + 1, l] as const))
      // (songbook's `chordTones` returns absolute pitches from a tonic — midi, not pitch classes — and stays)
      .filter(([f, , l]) => DEFS.test(l) && !(rel(f).endsWith('songbook.ts') && /chordTones/.test(l)) && !/pcsOf: number\[\]\[\]/.test(l) && !/const pcsOf = \(g: \{ i: number \}\)/.test(l))
      .map(([f, i, l]) => `${rel(f)}:${i}: ${l.trim().slice(0, 120)}`);
    expect(hits).toEqual([]);
  });
  it('the old per-engine chordPcs exports are gone', () => {
    const hits = SRC.flatMap((f) => readFileSync(f, 'utf8').split('\n').map((l, i) => [f, i + 1, l] as const)).filter(([, , l]) => /export (?:const|function) chordPcs\b/.test(l)).map(([f, i]) => `${rel(f)}:${i}`);
    expect(hits).toEqual([]);
  });
  it('the inline "interval map over a root" formula only shrinks (the ratchet: route a site through pcsAbove, then lower the count)', () => {
    const inline = /\.map\(\((\w+)\) => \(?(?:mod12|mod|pc|pc12|pcOf)\(\(?[A-Za-z_.!]+ \+ \1\)?(?:, ?12)?\)\)/g;
    const total = SRC.filter((f) => rel(f) !== LEAF).reduce((n, f) => n + (readFileSync(f, 'utf8').match(inline) ?? []).length, 0);
    // the count after the nine chordPcs copies and the named helpers were routed; it only goes down
    expect(total).toBeLessThanOrEqual(INLINE_MAX);
  });
});
const INLINE_MAX = 152; // 158 on 2026-12-21 (ruleExample, transcript, build.ts had added inline copies since 153); six routed through pcsAbove
