// B4 (docs/REVIEW-IMPROV-LADDER-2026-12-13.md §3.3) and SPEC-LH-COMP-AXIS v0.2 (owner 2026-12-21): the left hand of the
// improvisation stages. The comping hand is the learner's own rung (lhRung.ts), so a stage holds no voicing or rhythm of
// its own (only `none`, `bassline`, `quartal`: §3.2); the rhythms are app choices [A/I]; the voicing order (3-note
// shells, then rootless A / B) is Levine's [V-repo].
//   - the rungs rise (the rung-monotone check replaces the old per-stage role rank); the rhythm row by level is the old one;
//   - the rhythms on a chart (lhHits, the shared hit planner) and on every generated stage, played on the rung's rhythm;
//   - the bass line (4q, 5q): roots on 1, a 5th or an approach note on 3, never one root a bar;
//   - rootless A / B (V4): A and B alternate on 4th motion, voice-led (owner 2026-12-07, voice-leading-default);
//   - the preview plays the rhythms where the grader expects them (swung offbeats on a swing stage);
//   - Q20 (owner 2026-12-14), the ballad exception: at most the ballad's long notes, keyed by the standard's group.
import { describe, expect, it } from 'vitest';
import { STAGES, LH_RHYTHM_BY_GROUP, STAGE_BEYOND_L8, stagePlayLevel, stageRunsIn, type ImprovStage } from '../src/engine/improv/stageLadder';
import { genImprovStage, lhHits, lhPatternOf, LH_POOL, stageForm, stageLhPlan } from '../src/engine/improv/stageGen';
import { PIANO_LH, RHYTHM_PATTERN, type LhComp, type LhPattern } from '../src/engine/improv/lhRung';
import { COMP_HITS } from '../src/engine/drills/chartDrills';
import { expTimeMs, analyzeTake } from '../src/engine/drills/analyze';
import { demoTimeline } from '../src/engine/demoTimeline';
import type { Drill, DrillSpec } from '../src/engine/drills/types';
import '../src/engine/topics';
import { standardById } from '../src/engine/standardsLib';

const mod = (n: number) => ((n % 12) + 12) % 12;
const idx = (code: string) => STAGES.findIndex((s) => s.code === code);
/** The rung a learner at the stage's own level would play (the old per-stage roles: root, root and 5th, root and 7th,
 *  shells from L3, rootless on 7f and 8d), on the stage level's rhythm row. */
const levelV = (st: ImprovStage): string => (st.code === '7f' || st.code === '8d' ? 'V4' : ['V0', 'V1', 'V2'][stagePlayLevel(st)] ?? 'V3');
const compOf = (st: ImprovStage, v = levelV(st)): LhComp => ({ v, r: PIANO_LH.rhythms[stagePlayLevel(st)], lv: stagePlayLevel(st), by: { sub: 'lhharmony', level: stagePlayLevel(st) } });
const spec = (i: number, key: number, minor: boolean, salt?: string): DrillSpec => ({ family: 'k-istage', kind: 'is-stage', key, hands: 'RL', option: i, ...(minor ? { minor: true } : {}), ...(STAGES[i].feel === 'swing' ? { swing: true } : {}), ...(salt ? { salt } : {}), lhComp: compOf(STAGES[i]) });
const gen = (code: string, key = 0, minor?: boolean, salt?: string) => {
  const st = STAGES[idx(code)];
  return genImprovStage(spec(idx(code), key, minor ?? st.mode === 'minor', salt));
};
/** The take's hit pattern (the rung's rhythm, a ballad at most its row: stageLhPlan). */
const patternOf = (st: ImprovStage, std?: string): LhPattern => stageLhPlan(st, compOf(st), { std })!.pattern;
/** The LH's onsets (one per hit) with their notes. */
function hitsOf(d: Drill): { beat: number; dur: number; ps: number[] }[] {
  const L = d.notes.filter((n) => n.hand === 'L');
  return [...new Set(L.map((n) => n.beat))].sort((a, b) => a - b).map((beat) => ({ beat, dur: L.find((n) => n.beat === beat)!.dur, ps: L.filter((n) => n.beat === beat).map((n) => n.pitch).sort((a, b) => a - b) }));
}
/** The chord sounding at a beat (the lead sheet's scales: root and chord tones). */
const chordAt = (d: Drill, b: number) => d.goal.stage!.scales.find((s) => b >= s.at - 1e-6 && b < s.at + s.beats - 1e-6)!;
const chordStarts = (d: Drill) => d.goal.stage!.scales.map((s) => s.at);
const sameChord = (a: { root: number; cts: number[] }, b: { root: number; cts: number[] }) => a.root === b.root && a.cts.join() === b.cts.join();
const hasLh = (st: ImprovStage) => st.lh !== 'none';
/** The chord a hit voices: an offbeat half a beat before a new chord anticipates it (the generator always pushes there). */
const voicedAt = (d: Drill, b: number) => {
  const nx = chordAt(d, b + 0.5);
  return Math.abs((b % 1) - 0.5) < 1e-6 && nx && !sameChord(chordAt(d, b), nx) ? nx : chordAt(d, b);
};

describe('the ladder: the rungs rise, the stages hold no voicing of their own', () => {
  it('the rhythm row by level: one hit a chord L0–2, half notes L3–4, Charleston L5, Charleston + anticipation L6–7, pool L8', () => {
    expect(PIANO_LH.rhythms.map((r) => RHYTHM_PATTERN[r])).toEqual(['whole', 'whole', 'whole', 'half', 'half', 'charleston', 'charleston-push', 'charleston-push', 'pool']);
    // a Beyond-L8 stage (6c) plays as L8: its Q1 stand-in level is 8
    expect(STAGES.filter((s) => s.level === STAGE_BEYOND_L8).map((s) => [s.code, stagePlayLevel(s)])).toEqual([['6c', 8]]);
  });
  it('rung-monotone: the voicing rungs never drop back (each rung’s level at least the one below’s)', () => {
    const lv = PIANO_LH.rungs.map((r) => r.level);
    for (let k = 1; k < lv.length; k++) expect(lv[k], PIANO_LH.rungs[k].id).toBeGreaterThanOrEqual(lv[k - 1]);
    expect(PIANO_LH.rungs.map((r) => r.id)).toEqual(['V0', 'V1', 'V2', 'V3', 'V4', 'V5', 'W1', 'W2', 'M']);
  });
  it('only the form fixes a stage’s LH (§3.2): none (1b, 2q, 3q), the written bass line (4q, 5q), quartal (8b); no stage is named by it', () => {
    expect(STAGES.filter((s) => s.lh !== undefined).map((s) => `${s.code}:${s.lh}`)).toEqual(['1b:none', '2q:none', '3q:none', '4q:bassline', '5q:bassline', '8b:quartal']);
    expect(STAGES[idx('7f')].name).toEqual({ en: 'Major ii–V–I: pivots and approaches', he: 'ii–V–I במז׳ור: פיבוטים וגישות' });
  });
});

describe('lhHits: the rhythms on a chart', () => {
  // four bars of 4/4: C | C | Dm7 G7 | C (a repeated chord, a two-chord bar, a change at the bar line)
  const C = { root: 0, iv: [0, 4, 7, 11] };
  const spans = [
    { at: 0, beats: 4, ...C },
    { at: 4, beats: 4, ...C },
    { at: 8, beats: 2, root: 2, iv: [0, 3, 7, 10] },
    { at: 10, beats: 2, root: 7, iv: [0, 4, 7, 10] },
    { at: 12, beats: 4, ...C },
  ];
  const at = (r: LhPattern, chorus = 16, turn = 0) => lhHits({ pattern: r }, spans, 4, chorus, turn).map((h) => [h.at, h.k, h.push ? 'push' : '']);
  it('whole: one hit a chord, at its start', () => {
    expect(at('whole')).toEqual([[0, 0, ''], [4, 1, ''], [8, 2, ''], [10, 3, ''], [12, 4, '']]);
  });
  it('half notes on 1 and 3 (a chord on beat 3 takes its own half)', () => {
    expect(at('half')).toEqual([[0, 0, ''], [2, 0, ''], [4, 1, ''], [6, 1, ''], [8, 2, ''], [10, 3, ''], [12, 4, ''], [14, 4, '']]);
    // 3/4: one hit a bar
    expect(lhHits({ pattern: 'half' }, [{ at: 0, beats: 6, ...C }], 3, 6, 0).map((h) => h.at)).toEqual([0, 3]);
  });
  it('Charleston: 1 and the “and” of 2; the “and” of 2 anticipates a chord on beat 3', () => {
    expect(at('charleston')).toEqual([[0, 0, ''], [1.5, 0, ''], [4, 1, ''], [5.5, 1, ''], [8, 2, ''], [9.5, 3, 'push'], [12, 4, ''], [13.5, 4, '']]);
  });
  it('Charleston + anticipation: the “and” of 4 voices the next bar’s NEW chord, its downbeat tied; no push into the same chord', () => {
    // bar 1 → 2 is the same chord: no push, the downbeat struck; bar 3 → 4 (G7 → C) pushes at 11.5, beat 12 is tied
    expect(at('charleston-push')).toEqual([[0, 0, ''], [1.5, 0, ''], [4, 1, ''], [5.5, 1, ''], [7.5, 2, 'push'], [9.5, 3, 'push'], [11.5, 4, 'push'], [13.5, 4, '']]);
    const hs = lhHits({ pattern: 'charleston-push' }, spans, 4, 16, 0);
    // an anticipation is held over the bar line (a beat and a half), a comping hit a beat
    expect(hs.filter((h) => h.push).every((h) => h.beats === 1.5)).toBe(true);
    expect(hs.filter((h) => !h.push).every((h) => h.beats === 1)).toBe(true);
  });
  it('pool (L8): the shared comping patterns, a different one every chorus', () => {
    expect([...LH_POOL].every((p) => p in COMP_HITS)).toBe(true);
    for (let turn = 0; turn < 8; turn++)
      for (let c = 0; c < 3; c++) expect(lhPatternOf('pool', c + 1, turn), `turn ${turn} chorus ${c}`).not.toBe(lhPatternOf('pool', c, turn));
    // two 2-bar choruses of C: chorus 1 Charleston (0, 1.5), chorus 2 Garland (the “and” of 2 and of 4)
    const two = lhHits({ pattern: 'pool' }, [{ at: 0, beats: 4, ...C }, { at: 4, beats: 4, ...C }, { at: 8, beats: 4, ...C }, { at: 12, beats: 4, ...C }], 4, 8, 0).map((h) => h.at);
    expect(two).toEqual([0, 1.5, 4, 5.5, 9.5, 11.5, 13.5, 15.5]);
  });
});

describe('the generated stages play their rhythm (all 12 keys, both modes)', () => {
  const pos = (b: number, meter: number) => Math.round((b % meter) * 1000) / 1000;
  it('L0–2 whole notes, L3–4 half notes on 1 and 3, L5 Charleston, L6–7 Charleston + anticipation: onsets only where the rhythm puts them', () => {
    let n = 0;
    STAGES.forEach((i0, i) => {
      if (!hasLh(i0) || i0.lh === 'bassline') return;
      for (const minor of [false, true]) {
        if (!stageRunsIn(i0, minor)) continue;
        for (const key of [0, 3, 7, 10]) {
          // the take's rhythm: the rung's, or at most the ballad exception's long notes (Q20)
          const st = { ...i0, pattern: patternOf(i0, stageForm(i0, key, minor, 'lh').std) };
          if (st.pattern === 'pool') continue;
          const d = genImprovStage(spec(i, key, minor, 'lh'));
          const meter = d.meter || 4;
          const starts = new Set(chordStarts(d).map((x) => Math.round(x * 1000) / 1000));
          const allowed: Record<string, number[]> = { whole: [], half: meter === 4 ? [0, 2] : meter === 5 ? [0, 3] : [0], charleston: [0, 1.5], 'charleston-push': [0, 1.5, meter - 0.5] };
          for (const h of hitsOf(d)) {
            const onChord = starts.has(Math.round(h.beat * 1000) / 1000);
            const ok = st.pattern === 'whole' ? onChord || pos(h.beat, meter) === 0 : allowed[st.pattern].includes(pos(h.beat, meter)) || onChord;
            expect(ok, `${st.code}${minor ? 'm' : ''} key ${key} hit at ${h.beat}`).toBe(true);
            n++;
          }
          // the anticipation stages: every pushed "and" of 4 voices the next bar's chord, and that chord's downbeat is silent
          if (st.pattern === 'charleston-push')
            for (const h of hitsOf(d).filter((x) => pos(x.beat, meter) === meter - 0.5)) {
              const next = chordAt(d, h.beat + 0.5);
              expect(sameChord(next, chordAt(d, h.beat)), `${st.code} ${key} push at ${h.beat} brings a new chord`).toBe(false);
              // (a rootless voicing adds the 9th and the 13th / 5th: its 3rd and 7th are the next chord's)
              const guide = next.cts.filter((x) => [3, 4, 10, 11].includes(mod(x - next.root)));
              expect(levelV(i0) === 'V4' ? guide.every((g) => h.ps.some((p) => mod(p) === g)) : h.ps.every((p) => next.cts.includes(mod(p))), `${st.code} ${key} push at ${h.beat} voices the next chord`).toBe(true);
              expect(hitsOf(d).some((x) => Math.abs(x.beat - (h.beat + 0.5)) < 1e-6), `${st.code} ${key} downbeat after the push is tied`).toBe(false);
            }
          // half notes from L3: never just one hit a bar of 4
          if (st.pattern === 'half' && meter === 4) expect(hitsOf(d).length, st.code).toBeGreaterThanOrEqual(2 * (d.beats / 4));
        }
      }
    });
    expect(n).toBeGreaterThan(3000);
  });
  it('L8 pool: within a chorus one pattern, the next chorus another (8a, 8b: three choruses)', () => {
    for (const code of ['8a', '8b', '8e']) {
      const d = gen(code, 5, false, 'pool');
      const meter = d.meter || 4;
      const chorus = d.goal.stage!.chorusBeats;
      const sets = Array.from({ length: d.goal.stage!.choruses }, (_, c) => new Set(hitsOf(d).filter((h) => h.beat >= c * chorus && h.beat < (c + 1) * chorus).map((h) => pos(h.beat, meter))));
      for (let c = 1; c < sets.length; c++) expect([...sets[c]].sort().join(), `${code} chorus ${c + 1}`).not.toBe([...sets[c - 1]].sort().join());
    }
  });
  it('the preview plays the LH where the grader expects it: a swung stage’s Charleston and anticipations land swung', () => {
    for (const code of ['5a', '6a', '6e', '7f', '8a']) {
      const d = gen(code, 2);
      const bpm = d.startBpm;
      const tl = demoTimeline(d, bpm);
      const L = d.notes.filter((n) => n.hand === 'L');
      const demoL = tl.notes.filter((n) => n.hand === 'L');
      expect(demoL.length, code).toBe(L.length);
      L.forEach((n, k) => expect(demoL[k].start, `${code} ${n.beat}`).toBeCloseTo(expTimeMs(d, n.beat, bpm) / 1000, 6));
      // a swing stage: the "and" of 2 sounds two thirds into beat 2
      const and2 = demoL.find((n) => Math.abs((n.beat % 4) - 1.5) < 1e-6);
      expect(and2, code).toBeDefined();
      expect(and2!.start).toBeCloseTo(((Math.floor(and2!.beat) + 2 / 3) * 60) / bpm, 6);
    }
  });
  it('the LH check still works: the written LH played as written is a clean LH part; leaving it out is a part not clean (Q2: never the RH verdict)', () => {
    for (const code of ['3d', '5b', '6e', '7f', '8d', '4q']) {
      const d = gen(code, 9);
      const bpm = d.startBpm;
      const written = d.notes.map((n) => ({ pitch: n.pitch, on: expTimeMs(d, n.beat, bpm), off: expTimeMs(d, n.beat, bpm) + (n.dur * 0.9 * 60000) / bpm, vel: 60 }));
      const m = analyzeTake(d, bpm, written);
      expect(m.missing, code).toBe(0);
      expect(m.wrong, code).toBe(0);
      expect(Object.values(m.parts ?? {}).every(Boolean), code).toBe(true);
      expect(m.perNote!.filter((r) => r.exp.hand === 'L').every((r) => r.ok), code).toBe(true);
      const none = analyzeTake(d, bpm, written.filter((_, k) => d.notes[k].hand !== 'L'));
      // the LH's own notes are all missed (its part fails) but the verdict's counts hold the RH only (SPEC-LH-COMP-AXIS §4)
      expect(none.perNote!.filter((r) => r.exp.hand === 'L').every((r) => !r.ok), code).toBe(true);
      expect(Object.values(none.parts ?? {}).some((v) => v === false), code).toBe(true);
      expect(none.missing, code).toBe(0);
    }
  });
});

describe('Q20: the ballad exception to the LH rhythm (owner 2026-12-14), keyed by the standards group', () => {
  const isBallad = (id: string) => standardById(id)?.group === 'ballad';
  it('the exception is data: only the group `ballad` has its own row, one hit a chord up to L6 and half notes from L7', () => {
    expect(Object.keys(LH_RHYTHM_BY_GROUP)).toEqual(['ballad']);
    expect(LH_RHYTHM_BY_GROUP.ballad).toEqual(['R0', 'R0', 'R0', 'R0', 'R0', 'R0', 'R0', 'R1', 'R1']);
  });
  it('it follows the chart, not the stage id: a ballad over 6a plays long notes, a swing tune over 6f the rung’s Charleston', () => {
    const at = (code: string) => STAGES[idx(code)];
    expect(patternOf(at('6f'), 'misty')).toBe('whole');
    expect(patternOf(at('6f'), 'valentine')).toBe('whole');
    expect(patternOf(at('8c'), 'ballad-backcycle')).toBe('half');
    expect(patternOf(at('6a'), 'misty')).toBe('whole');
    expect(patternOf(at('6f'), 'tune-up')).toBe('charleston-push');
    expect(patternOf(at('6a'), 'tune-up')).toBe('charleston-push');
    expect(patternOf(at('6a'))).toBe('charleston-push');
    // the bass line keeps its two-feel half notes over any chart
    expect(patternOf(at('4q'), 'misty')).toBe('half');
    // "at most" the row: a learner on one hit a chord stays there over a ballad at L8
    expect(stageLhPlan(at('8c'), { v: 'V3', r: 'R0', lv: 1 }, { std: 'misty' })!.pattern).toBe('whole');
  });
  it('the ballad stages today are 6f and 8c', () => {
    const ballads = STAGES.filter((s) => s.form.kind === 'std' && s.form.ids.some(isBallad));
    expect(ballads.map((s) => s.code)).toEqual(['8c', '6f']);
  });
  it('6f in every key and mode: whole notes, one hit a chord at its start, nothing on an offbeat; 8c: half notes on 1 and 3', () => {
    for (const minor of [false, true])
      for (let key = 0; key < 12; key++) {
        const d = gen('6f', key, minor, `bal${key}`);
        const starts = new Set(chordStarts(d).map((x) => Math.round(x * 1000) / 1000));
        const hs = hitsOf(d);
        expect(hs.length, `6f key ${key}`).toBeGreaterThan(0);
        for (const h of hs) {
          expect(starts.has(Math.round(h.beat * 1000) / 1000), `6f ${key} hit at ${h.beat} on a chord start`).toBe(true);
          expect(h.beat % 1, `6f ${key} no offbeat`).toBe(0);
          // held to the next chord: a whole bar on a one-chord bar, two beats in a two-chord bar (a substitution's beat: one)
          const c = chordAt(d, h.beat);
          expect(h.dur, `6f ${key} long at ${h.beat}`).toBeCloseTo(Math.min(8, c.beats), 6);
        }
        expect(hs.length, '6f one hit a chord').toBe(d.goal.stage!.scales.length);
      }
    for (let key = 0; key < 12; key++) {
      const d = gen('8c', key, false, `bal${key}`);
      for (const h of hitsOf(d)) {
        expect([0, 2], `8c ${key} hit at ${h.beat}`).toContain(h.beat % 4);
        expect(h.dur).toBeLessThanOrEqual(2);
      }
    }
  });
});

describe('the bass line (4q, 5q): roots on 1, a 5th or an approach note on 3', () => {
  it('two notes a bar in every key and mode; the root on 1; on 3 the 5th, or a half step from the next bar’s new root', () => {
    let approach = 0;
    let fifth = 0;
    for (const code of ['4q', '5q'])
      for (const minor of [false, true])
        for (let key = 0; key < 12; key++) {
          const d = gen(code, key, minor, `b${key}`);
          const hs = hitsOf(d);
          expect(hs.length, `${code} ${key}`).toBe(2 * (d.beats / 4));
          hs.forEach((h, k) => {
            expect(h.ps.length).toBe(1);
            expect(h.dur).toBe(2);
            const c = chordAt(d, h.beat);
            const p = h.ps[0];
            if (h.beat % 4 === 0) expect(mod(p), `${code} ${key} root at ${h.beat}`).toBe(mod(c.root));
            else {
              expect(h.beat % 4).toBe(2);
              const nx = hs[k + 1] ? chordAt(d, hs[k + 1].beat) : undefined;
              if (nx && mod(nx.root) !== mod(c.root)) {
                expect(Math.abs(hs[k + 1].ps[0] - p), `${code} ${key} approach at ${h.beat}`).toBe(1);
                approach++;
              } else {
                expect(mod(p - c.root), `${code} ${key} 5th at ${h.beat}`).toBe(7);
                fifth++;
              }
            }
            expect(p).toBeLessThan(60);
          });
        }
    expect(approach).toBeGreaterThan(50);
    expect(fifth).toBeGreaterThan(10);
  });
  it('C major, 4q (C | F | G | C): C E | F F♯ | G B | C G, the approach in the key first (E to F, B to C), the 5th before the same chord', () => {
    const N = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
    const d = gen('4q', 0, false);
    expect(hitsOf(d).slice(0, 8).map((h) => N[mod(h.ps[0])]).join(' ')).toBe('C E F F# G B C G');
  });
});

describe('rootless A / B (V4, served on 7f and 8d here): alternating on 4th motion, voice-led (owner 2026-12-07)', () => {
  /** A (3-5-7-9) has the 3rd at the bottom, B (7-9-3-5) the 7th. */
  const formOf = (ps: number[], c: { root: number; cts: number[] }) => {
    const iv = mod(ps[0] - c.root);
    return iv === 3 || iv === 4 ? 'A' : iv === 10 || iv === 11 || iv === 9 ? 'B' : '?';
  };
  it('every chord: four notes, 3rd and 7th held, no root; the forms alternate where the root moves by a 4th; each voice moves at most a whole step', () => {
    let n = 0;
    for (const code of ['7f', '8d'])
      for (const minor of [false, true]) {
        const st = STAGES[idx(code)];
        if (!stageRunsIn(st, minor)) continue;
        for (let key = 0; key < 12; key++) {
          const d = gen(code, key, minor);
          const split = d.goal.stage!.split!;
          expect(split, `${code} ${key}`).toBeLessThanOrEqual(68);
          expect(d.freeAbove).toBe(split);
          // one voicing per chord (the hits of a chord repeat it)
          const per: { c: ReturnType<typeof chordAt>; ps: number[] }[] = [];
          for (const h of hitsOf(d)) {
            const c = voicedAt(d, h.beat);
            expect(h.ps.length, `${code} ${key} at ${h.beat}`).toBe(4);
            expect(Math.max(...h.ps)).toBeLessThan(split);
            const pcs = h.ps.map(mod);
            expect(pcs.includes(mod(c.root)), `${code} ${key} at ${h.beat}: rootless`).toBe(false);
            const third = c.cts.find((x) => [3, 4].includes(mod(x - c.root)));
            const sev = c.cts.find((x) => [10, 11].includes(mod(x - c.root)));
            if (third !== undefined) expect(pcs.includes(third), `${code} ${key} 3rd`).toBe(true);
            if (sev !== undefined) expect(pcs.includes(sev), `${code} ${key} 7th`).toBe(true);
            const last = per[per.length - 1];
            if (!last || !sameChord(last.c, c) || last.ps.join() !== h.ps.join()) per.push({ c, ps: h.ps });
          }
          for (let k = 1; k < per.length; k++) {
            const [a, b] = [per[k - 1], per[k]];
            if ([5, 7].includes(mod(b.c.root - a.c.root))) {
              expect(formOf(b.ps, b.c), `${code}${minor ? 'm' : ''} key ${key} #${k}`).not.toBe(formOf(a.ps, a.c));
              n++;
            }
            const moves = b.ps.map((p, v) => Math.abs(p - a.ps[v]));
            expect(Math.max(...moves), `${code}${minor ? 'm' : ''} key ${key} #${k} ${a.ps}->${b.ps}`).toBeLessThanOrEqual(2);
          }
        }
      }
    expect(n).toBeGreaterThan(100);
  });
  it('C major, 7f: Dm7 B (C E F A), G7 A (B E F A), Cmaj7 B (B D E G): the textbook ii–V–I', () => {
    const d = gen('7f', 0);
    const N = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
    const first = [0, 4, 8].map((b) => hitsOf(d).find((h) => Math.abs(h.beat - b) <= 0.5 + 1e-6 && (h.beat === b || h.beat === b - 0.5))!.ps.map((p) => N[mod(p)]).join(' '));
    expect(first).toEqual(['C E F A', 'B E F A', 'B D E G']);
  });
});
