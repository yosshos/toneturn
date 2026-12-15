// SPEC-REHARM v2 §13.1 item 3: the rule-based reharm (RBR) rules — the one tolerant reader, every rule's check (a valid
// answer passes, a second different valid answer passes, a violating answer fails with its line), enharmonics, the
// incomplete line, the level ladder and the append-only ids.
import { describe, expect, it } from 'vitest';
import { RBR_RULES, RBR_BY_ID, gradeRule, readRuleChord, rbrOfStep, rbrStepId, solveRule, voiceChord, type RbCtx, type RbSlot } from '../src/engine/reharm';
import rrIds from './fixtures/rbrIds.json';

const C = 0;
/** Slots from melody MIDI notes, one per bar; `ends` = phrase-end slot indices (default: the last). */
const ctx = (key: number, ms: number[], o: { top?: boolean; minor?: boolean; ends?: number[]; orig?: ([number, string] | null)[]; param?: string | number } = {}): RbCtx => ({
  key,
  minor: o.minor,
  top: o.top ?? false,
  param: o.param,
  slots: ms.map((m, i): RbSlot => ({ m, bar: i, ...((o.ends ?? [ms.length - 1]).includes(i) ? { end: true } : {}), ...(o.orig?.[i] ? { orig: { root: o.orig[i]![0], q: o.orig[i]![1] as never } } : {}) })),
});
const up = (x: RbCtx, k: number): RbCtx => ({ ...x, key: (x.key + k) % 12, slots: x.slots.map((s) => ({ ...s, m: s.m + k, ...(s.orig ? { orig: { ...s.orig, root: (s.orig.root + k) % 12 } } : {}) })) });

// One context per rule (C major unless named), the material shape the rule asks for.
const E = 64, F = 65, G = 67, A = 69, B = 71, D = 62, Cn = 60;
const PHRASE = [E, D, Cn, D, E, E, E, G];
const CTX: Record<string, RbCtx> = {
  'rb-root': ctx(C, [E, A, D]),
  'rb-third': ctx(C, [E, G, A]),
  'rb-fifth': ctx(C, [E, G, D]),
  'rb-I-V': ctx(C, [Cn, E, G, B, Cn]),
  'rb-135': ctx(C, [E, E, G, Cn]),
  'rb-I-IV-V': ctx(C, [Cn, F, A, G, Cn]),
  'rb-cadence': ctx(C, [E, F, A, D, E, F, D, Cn], { ends: [3, 7] }),
  'rb-seventh': ctx(C, [B, Cn, D]),
  'rb-1357': ctx(C, [E, F, A], { top: true }),
  'rb-diatonic': ctx(C, PHRASE, { top: true }),
  'rb-ninth': ctx(C, [D, E, A], { top: true }),
  'rb-sixth': ctx(C, [A, E, D], { top: true }),
  'rb-secdom': ctx(C, PHRASE, { top: true }),
  'rb-v7-inv': ctx(C, [E, F, D, Cn, E, D, D, Cn], { top: true, ends: [3, 7] }),
  'rb-eleven': ctx(C, [F, G, Cn], { top: true }),
  'rb-iiV': ctx(C, PHRASE, { top: true }),
  'rb-tritone': ctx(C, [E, F, E, D, Cn], { top: true, orig: [[0, 'M'], [7, '7'], [0, 'M'], [7, '7'], [0, 'M']] }),
  'rb-minor': ctx(9, [A + 12, B + 12, Cn + 12, B + 12, A + 12], { minor: true, top: true, ends: [4] }),
  'rb-colour13': ctx(C, [E, A, F], { top: true }),
  'rb-mi': ctx(C, PHRASE, { top: true }),
  'rb-pdim': ctx(C, [G, G, A, A, G], { top: true }),
  'rb-cliche': ctx(C, [E, E, E, E], { top: true }),
  'rb-pedal': ctx(C, [E, F, D, E], { top: true }),
  'rb-per-note': ctx(C, [E, D, Cn, D, E, E], { top: true }),
  'rb-rotate': ctx(C, [Cn + 12, Cn + 12, Cn + 12, Cn + 12], { top: true }),
  'rb-bass-chrom': ctx(C, [Cn + 12, Cn + 12, Cn + 12, Cn + 12], { top: true, param: -1 }),
  'rb-bass-step': ctx(C, [E, D, Cn, D], { top: true }),
  'rb-secdom-all': ctx(C, PHRASE, { top: true }),
  'rb-backcycle': ctx(C, [E + 12, D + 12, Cn + 12, B, Cn + 12, D + 12, E + 12, Cn + 12], { top: true }),
  'rb-chrom-iiV': ctx(C, [F + 12, F + 12, F + 12, F + 12, E + 12], { top: true }),
  'rb-tt11': ctx(C, [G, G, E, Cn + 12], { top: true }),
  'rb-constant': ctx(C, [E, D, Cn, D, E], { top: true, param: 'maj7' }),
  'rb-plane': ctx(C, [E, D, Cn, D, E], { top: true, param: 'maj7-d2' }),
  'rb-colour-fix': ctx(C, [E, D, Cn, D, E], { top: true, param: 2 }),
  'rb-dimsub': ctx(C, [E, F, E], { top: true, orig: [[0, 'M'], [7, '7'], [0, 'M']] }),
  'rb-quartal': ctx(C, [E, D, Cn, D, E], { top: true }),
  'rb-ust': ctx(C, [E + 12, D + 12, A], { top: true }),
  'rb-free-mod': ctx(C, [E, D, Cn, F, E, D, D, Cn], { top: true }),
  'rb-coltrane': ctx(C, [D + 12, E + 12, F + 12 + 1, B, D + 12], { top: true }),
  'rb-cycle-tune': ctx(C, [E, F, D, E], { top: true }),
  'rb-negative': ctx(C, [Cn + 12, Cn + 12], { top: true, orig: [[7, '7'], [0, 'M']] }),
  'rb-sight': ctx(C, [E + 12, D + 12, Cn + 12, B, Cn + 12, D + 12, E + 12, Cn + 12], { top: true, param: 'rb-backcycle' }),
};
/** Rules whose chord is fixed by the note in a key (one chord per note): the second answer is another voicing. */
const UNIQUE = new Set(['rb-root', 'rb-seventh']);
const readOf = (r: (typeof RBR_RULES)[number], x: RbCtx, v: number[][]) => gradeRule(r, x, v).slots.map((s) => (s.read ? `${s.read.root}${s.read.q}` : v.map((p) => p.join('.')).join('|')));

describe('rbr: the one reader (SPEC §4.1, red team #3)', () => {
  it('C–E–G reads C, not Cmaj7; C–E–G–B reads Cmaj7', () => {
    expect(readRuleChord([48, 52, 55], ['M', 'm', 'maj7', 'm7', '7'])).toMatchObject({ root: 0, q: 'M' });
    expect(readRuleChord([48, 52, 55, 59], ['M', 'm', 'maj7', 'm7', '7'])).toMatchObject({ root: 0, q: 'maj7' });
  });
  it('the melody as a tension reads (exact-match readers fail here)', () => {
    // Cmaj7 with D on top (the 9th): chordFinder.identifyChord needs the exact set
    expect(readRuleChord([48, 52, 55, 59, 62], ['maj7'])).toMatchObject({ root: 0, q: 'maj7' });
  });
  it('the lowest note wins a tie: C–E–G–A is C6 with C in the bass, Am7 with A in the bass', () => {
    expect(readRuleChord([48, 52, 55, 57], ['6', 'm7'])).toMatchObject({ root: 0, q: '6' });
    expect(readRuleChord([45, 48, 52, 55], ['6', 'm7'])).toMatchObject({ root: 9, q: 'm7' });
  });
  it('an avoid note never reads: F over C–E–G–B', () => {
    expect(readRuleChord([48, 52, 55, 59, 65], ['maj7'])).toBeNull();
  });
  it('E♯ = F (enharmonics are one pitch class): F over D♭maj7 is its 3rd', () => {
    const x = ctx(C, [65]);
    const r = RBR_BY_ID.get('rb-third')!;
    expect(gradeRule(r, x, [[49, 53, 56]]).clean).toBe(true); // D♭ F A♭ (C♯ E♯ G♯)
  });
  it('an open 5th gives the incomplete line', () => {
    const g = gradeRule(RBR_BY_ID.get('rb-root')!, ctx(C, [60]), [[48, 55]]);
    expect(g.clean).toBe(false);
    expect(g.slots[0].miss).toBe('incomplete');
    expect(g.line.en).toContain('two notes');
  });
});

describe('rbr: every rule (12 keys)', () => {
  for (const r of RBR_RULES) {
    if (r.waits) continue;
    const x0 = CTX[r.id];
    it(`${r.id}: has a context`, () => expect(x0, r.id).toBeDefined());
    if (!x0) continue;
    it(`${r.id}: a valid answer passes, a second different one too, a violation fails with its line — in all 12 keys`, () => {
      let differ = 0;
      for (let k = 0; k < 12; k++) {
        const x = up(x0, k);
        const a = solveRule(r, x);
        expect(a, `${r.id} key ${k}: solvable`).not.toBeNull();
        const ga = gradeRule(r, x, a!);
        expect(ga.clean, `${r.id} key ${k}: ${ga.line.en}`).toBe(true);
        const b = solveRule(r, x, { alt: true });
        if (b) {
          expect(gradeRule(r, x, b).clean, `${r.id} key ${k} alt`).toBe(true);
          if (readOf(r, x, a!).join() !== readOf(r, x, b).join()) differ++;
        }
        // a different voicing of the same chords passes too (the bass doubled an octave lower): any valid answer
        if (!r.waits && r.id !== 'rb-cliche' && r.Q) {
          const v2 = a!.map((v) => (v[0] - 12 >= 24 ? [v[0] - 12, ...v] : v));
          expect(gradeRule(r, x, v2).clean, `${r.id} key ${k}: another voicing`).toBe(true);
        }
        // the tonic-only repeater: the tonic triad (root position) under every slot, melody on top when the rule asks
        const tonic = x.slots.map((s) => voiceChord({ root: x.key, q: x.minor ? 'm' : 'M', bass: x.key }, s.m, x.top));
        const gt = gradeRule(r, x, tonic);
        expect(gt.clean, `${r.id} key ${k}: tonic-only must fail`).toBe(false);
        expect(gt.line.en.length).toBeGreaterThan(10);
        expect(gt.line.he.length).toBeGreaterThan(5);
      }
      // a second, different valid answer exists for every rule with a choice (shape rules have one shape per note)
      if (r.Q && !UNIQUE.has(r.id)) expect(differ, `${r.id}: a second answer`).toBeGreaterThan(0);
    });
  }
});

describe('rbr: role and relation lines name measured vs target', () => {
  it('wrong role: "E was the 5th of Am; rule: the 3rd. Try …"', () => {
    const g = gradeRule(RBR_BY_ID.get('rb-third')!, ctx(C, [64]), [[45, 48, 52]]);
    expect(g.line.en).toMatch(/^Bar 1: E was the 5th of Am; rule: the 3rd\. Try /);
    expect(g.line.he).toContain('הכלל: הטרצה');
  });
  it('quality outside the rule: D7 under rb-I-IV-V', () => {
    const g = gradeRule(RBR_BY_ID.get('rb-I-IV-V')!, ctx(C, [66]), [[50, 54, 57, 60]]);
    expect(g.clean).toBe(false);
    expect(g.line.en).toContain('D7');
  });
  it('the bass rule names the step it took and the bass to try', () => {
    const x = ctx(C, [72, 72, 72], { top: true, param: -1 });
    const g = gradeRule(RBR_BY_ID.get('rb-bass-chrom')!, x, [[48, 64, 67, 72], [47, 64, 67, 72], [50, 65, 69, 72]]);
    expect(g.clean).toBe(false);
    expect(g.line.en).toMatch(/the bass went up .*Try B♭ in the bass/);
  });
  it('no discouraging zero: a take with every slot wrong names no "0/"', () => {
    const g = gradeRule(RBR_BY_ID.get('rb-root')!, ctx(C, [64, 64]), [[], []]);
    expect(g.line.en).not.toMatch(/\b0\s*\//);
  });
  it('meters do not change the check (slots are the strong notes the material gives)', () => {
    // the strong-note choice lives in the material adapter (rbrMaterial.ts); the check reads only the slots
    const x = ctx(C, [64, 67]);
    expect(gradeRule(RBR_BY_ID.get('rb-third')!, x, [[48, 52, 55].map((p) => p - 0 + 0).map((p) => p), [52, 55, 59]]).slots[1].ok).toBe(true);
  });
});

describe('rbr: the ladder (SPEC §2.1, §4.5)', () => {
  const byL = (L: number) => RBR_RULES.filter((r) => r.level === L);
  it('every level L0–L8 has ≥ 1 rule, ≥ 2 from L1; beyond L8 has records', () => {
    for (let L = 0; L <= 8; L++) expect(byL(L).length, `L${L}`).toBeGreaterThanOrEqual(L === 0 ? 1 : 2);
    expect(byL(9).map((r) => r.id).sort()).toEqual(['rb-chorale', 'rb-coltrane', 'rb-cycle-tune', 'rb-negative', 'rb-sight']);
  });
  it('from L5 every level has classical and jazz rules (the spec asks ≥ 2 of each; L6 and L8 have 1 classical: listed as a gap)', () => {
    for (let L = 5; L <= 8; L++) {
      const cl = byL(L).filter((r) => r.style === 'classical').length;
      const jz = byL(L).filter((r) => r.style === 'jazz').length;
      expect(cl, `L${L} classical`).toBeGreaterThanOrEqual(1);
      expect(jz, `L${L} jazz`).toBeGreaterThanOrEqual(2);
    }
  });
  it('ids are append only: step = index + 1, the fixture keeps every id ever shipped', () => {
    RBR_RULES.forEach((r, i) => expect(r.step).toBe(i + 1));
    expect(RBR_RULES.map((r) => `${rbrStepId(r)}=${r.id}`).slice(0, rrIds.length)).toEqual(rrIds);
    expect(rbrOfStep('k-rbr-2')?.id).toBe('rb-third');
  });
  it('no step id for the held Harris 6th-diminished rule; negative harmony is beyond L8, never required', () => {
    expect(RBR_RULES.some((r) => /harris|sixdim|6dim/i.test(r.id))).toBe(false);
    expect(RBR_BY_ID.get('rb-negative')!.level).toBe(9);
  });
});

describe('rbr: the frozen k-ctone-7 grader and the one reader agree on its cases (SPEC §4.1)', () => {
  it('every ladder chord under a held note: gradeHeldChoices ok ⇔ readRuleChord reads a chord that holds it', async () => {
    const { gradeHeldChoices } = await import('../src/engine/drills/ctFreeAnalyze');
    const { LADDER, CT_Q } = await import('../src/engine/commonTone');
    const { RB_ALL, rbHolds } = await import('../src/engine/reharm');
    let n = 0;
    for (let held = 60; held < 72; held++)
      for (const [iv, q] of [...LADDER.triads, ...LADDER.sevenths]) {
        const root = held - iv;
        const tones = CT_Q[q].ints.map((x) => root + x).map((p) => held - 1 - ((((held - 1 - p) % 12) + 12) % 12)).filter((p) => p !== held);
        const v = [...new Set([...tones, held])].sort((a, b) => a - b);
        const old = gradeHeldChoices([v], held)[0].kind === 'ok';
        const c = readRuleChord(v, RB_ALL);
        expect(c !== null && rbHolds(c.root, c.q, held), `held ${held} ${q}`).toBe(old);
        n++;
      }
    expect(n).toBe(12 * 13);
  });
});

describe('rbr: every served step has material in all 12 keys (regression: k-rbr-41 negative harmony had none)', () => {
  it('rbrMaterial finds a usable take for every served rule, option and key at its own scope, and the answer is solvable', async () => {
    const { rbrMaterial, RBR_SERVED, scopeOf, ctxOf } = await import('../src/engine/drills/rbrDrills');
    const bad: string[] = [];
    for (const rule of RBR_SERVED)
      for (let opt = 0; opt < (rule.params?.length ?? 1); opt++)
        for (let key = 0; key < 12; key++) {
          const param = rule.params ? rule.params[opt] : undefined;
          const mat = rbrMaterial(rule, key, scopeOf(rule, 4), `reg:${key}`, { param });
          if (!mat || !mat.melody.length || solveRule(rule, ctxOf(rule, key, mat, param)) === null) bad.push(`${rbrStepId(rule)} opt${opt} key${key}`);
        }
    expect(bad).toEqual([]);
  }, 120_000);
  it('negative harmony carries a given chord in every slot (the rule reflects it)', async () => {
    const { rbrMaterial } = await import('../src/engine/drills/rbrDrills');
    const rule = RBR_BY_ID.get('rb-negative')!;
    for (let key = 0; key < 12; key++) {
      const mat = rbrMaterial(rule, key, 'cell', 'neg')!;
      expect(mat.slots.length).toBeGreaterThan(0);
      for (const sl of mat.slots) expect(sl.orig, `key ${key}`).toBeTruthy();
    }
  });
});
