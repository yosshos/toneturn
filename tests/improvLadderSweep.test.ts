// B13 (docs/REVIEW-IMPROV-LADDER-2026-12-13.md §6): principle sweeps over ALL stages in stageLadder.ts.
//   1. no rule card demands what a stage measure faults (the I1 class: rest-bar against thin bars; a card asking for notes
//      the scale shown over the chord does not hold);
//   2. every level has a density row (minPerBar) and a left-hand row (lh) that the generator really writes;
//   3. no stage's tempo target sits below the previous level's start tempo.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { STAGES, ladderOf, cardsFor, stageRunsIn } from '../src/engine/improv/stageLadder';
import { genImprovStage } from '../src/engine/improv/stageGen';
import { soloSpec } from './helpers/stagePerfect';
import { RULE_CARDS } from '../src/engine/ruleCards';
import { measureStage, STAGE_LIMITS } from '../src/engine/improv/stageMeasure';
import type { DrillSpec, PlayedNote } from '../src/engine/drills/types';
import '../src/engine/topics';
import { standardById } from '../src/engine/standardsLib';

const mod12 = (n: number) => ((n % 12) + 12) % 12;
const spec = (i: number, key: number, minor: boolean, salt: string): DrillSpec => ({ family: 'k-istage', kind: 'is-stage', key, hands: 'RL', option: i, ...(minor ? { minor: true } : {}), ...(STAGES[i].feel === 'swing' ? { swing: true } : {}), salt });
/** Every alternative of every card of a stage ("a|b" = two cards). */
const cardIds = (i: number): string[] => STAGES[i].cards.flatMap((c) => c.split('|'));

describe('B13.1: no card demands what a stage measure faults', () => {
  /** Cards whose job is silence: the thin-bar floor must let them through (B1). Any other card whose text asks for a rest must be added here, with its exemption. */
  const SILENCE_CARDS = ['rest-bar'];
  it('a card that asks for rest is listed (so a new one cannot slip in beside the thin-bar check)', () => {
    const used = new Set(STAGES.flatMap((_, i) => cardIds(i)));
    for (const c of used) if (/\brest\b|\bsilen/i.test(RULE_CARDS[c].how.en)) expect(SILENCE_CARDS, c).toContain(c);
  });
  it('every take of a stage with a silence card carries the exemption flag (or is the play / rest stage)', () => {
    let seen = 0;
    STAGES.forEach((st, i) => {
      if (!cardIds(i).some((c) => SILENCE_CARDS.includes(c))) return;
      seen++;
      for (const salt of ['a', 'b', 'c', 'd']) {
        const g = genImprovStage(spec(i, 0, st.mode === 'minor', salt)).goal.stage!;
        const turnCards = cardsFor(st, 0);
        expect(g.restBars === true || g.checks.includes('playRest') || !turnCards.some((c) => SILENCE_CARDS.includes(c)), `${st.code}`).toBe(true);
      }
    });
    expect(seen).toBeGreaterThanOrEqual(3);
    // the three stages the review names, and the play / rest stage
    for (const code of ['1a', '2b', '3a']) expect(genImprovStage(spec(STAGES.findIndex((s) => s.code === code), 0, false, 'x')).goal.stage!.restBars, code).toBe(true);
    expect(STAGES.find((s) => s.code === '0a')!.checks).toContain('playRest');
  });
  it('a card that asks for a note is playable inside the measures: flat9 (7c) and the tritone-sub colours (8e), played as approach notes, pass the in-scale measure', () => {
    // the demanded note on the beat, a half step into a scale tone after it (the measure lets that half step in)
    const need: Record<string, (root: number) => number[]> = { flat9: (r) => [mod12(r + 1)], 'tritone-sub': (r) => [mod12(r + 1), mod12(r + 6)] };
    const bpm = 100;
    for (const [c, f] of Object.entries(need)) {
      let checked = 0;
      STAGES.forEach((st, i) => {
        if (!cardIds(i).includes(c)) return;
        for (const key of [0, 5, 9])
          for (const salt of ['a', 'b']) {
            const d = genImprovStage(spec(i, key, st.mode === 'minor', salt));
            const g = d.goal.stage!;
            const played: PlayedNote[] = [];
            const at = (beat: number, pitch: number, len = 0.4) => played.push({ pitch, on: (beat * 60000) / bpm, off: ((beat + len) * 60000) / bpm, vel: 70 });
            const near = (pc: number, to: number) => { let p = 60 + mod12(pc); if (p - to > 6) p -= 12; return p; };
            for (const [a, z] of g.windows)
              for (let b = a; b < z - 1e-6; b += 1) {
                const sc = g.scales.find((x) => b >= x.at - 1e-6 && b < x.at + x.beats - 1e-6)!;
                const dom = /^[A-G][♭♯#b]?7/.test(sc.sym) && !/maj7|m7|dim|ø/.test(sc.sym);
                const want = dom ? f(sc.root) : [];
                const k = Math.round(b - sc.at);
                if (dom && k < want.length) {
                  // the demanded colour on beat k of the chord, then the scale tone a half step from it
                  const p = near(want[k], 72);
                  at(b, p);
                  const nb = [p - 1, p + 1].find((x) => sc.pcs.includes(mod12(x))) ?? p;
                  at(b + 0.5, nb, 0.3);
                  checked++;
                } else {
                  const p = near(sc.cts[Math.round(b) % sc.cts.length], 72);
                  at(b, p);
                  at(b + 0.5, near(sc.pcs[(Math.round(b) + 1) % sc.pcs.length], p), 0.3);
                }
              }
            const m = measureStage(g, bpm, played, d.meter || 4);
            expect(m.inScale, `${st.code} ${c} in key ${key}`).toBeGreaterThanOrEqual(STAGE_LIMITS.inScale);
          }
      });
      expect(checked, c).toBeGreaterThan(0);
    }
  });
});

describe('B13.2: every level has a density row and an LH row', () => {
  it('each level 0–8 has lines stages, every one with a whole minPerBar of at least 1 and a left-hand part the generator writes', () => {
    for (let L = 0; L <= 8; L++) {
      const xs = ladderOf(L, 'lines');
      expect(xs.length, `L${L}`).toBeGreaterThan(0);
      for (const { stage: st } of xs) {
        expect(Number.isInteger(st.minPerBar) && st.minPerBar >= 1, `${st.code} minPerBar`).toBe(true);
        // (SPEC-LH-COMP-AXIS §3.2: absent = the learner's comping rung; a spec without one writes the first rung)
        if (st.lh === 'none' || st.lh === 'bassline') continue;
        const i = STAGES.indexOf(st);
        const d = genImprovStage(soloSpec(spec(i, 0, st.mode === 'minor', 'lh')));
        expect(d.notes.some((n) => n.hand === 'L'), `${st.code} writes an LH (${st.lh ?? 'rung'})`).toBe(true);
      }
    }
  });
  it('the review tables name every level: §3.2 density rows L0–L8 and §3.3 LH rows covering L0–L8', () => {
    const doc = readFileSync('docs/REVIEW-IMPROV-LADDER-2026-12-13.md', 'utf8');
    const sec = (from: string, to: string) => doc.slice(doc.indexOf(from), doc.indexOf(to));
    const dens = sec('### 3.2', '### 3.3');
    for (let L = 0; L <= 8; L++) expect(new RegExp(`^\\| ${L} \\|`, 'm').test(dens), `§3.2 row L${L}`).toBe(true);
    const lh = sec('### 3.3', '\n## 4');
    const covered = new Set<number>();
    for (const m of lh.matchAll(/^\| (\d)(?:–(\d))? \|/gm)) for (let L = +m[1]; L <= +(m[2] ?? m[1]); L++) covered.add(L);
    for (let L = 0; L <= 8; L++) expect(covered.has(L), `§3.3 row L${L}`).toBe(true);
  });
});

describe('B13.3: tempo bands rise with the level', () => {
  // a ballad (a stage whose standards are all ballads: 8c double time, 6f in tempo, B10) has its own band
  const ballad = (s: (typeof STAGES)[number]) => s.form.kind === 'std' && s.form.ids.every((id) => standardById(id)?.group === 'ballad');
  it('no stage target sits below the previous level\'s highest start tempo (the ballads 8c and 6f have their own band)', () => {
    expect(STAGES.filter(ballad).map((s) => s.code)).toEqual(['8c', '6f']);
    const start = (L: number) => Math.max(...ladderOf(L).map((x) => x.stage.tempo[0]));
    for (const s of STAGES) {
      if (s.level === 0 || ballad(s)) continue;
      expect(s.tempo[1], `${s.code} target ${s.tempo[1]} vs L${s.level - 1} start ${start(s.level - 1)}`).toBeGreaterThanOrEqual(start(s.level - 1));
    }
  });
  it('a stage starts below its target, and every stage that runs is playable (the sweep sees them all)', () => {
    for (const s of STAGES) expect(s.tempo[0], s.code).toBeLessThan(s.tempo[1]);
    expect(STAGES.filter((s) => stageRunsIn(s, false) || stageRunsIn(s, true)).length).toBe(STAGES.length);
  });
});
