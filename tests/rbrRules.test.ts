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
const up = (x: RbCtx, k: number): RbCtx => ({
  ...x,
  key: (x.key + k) % 12,
  slots: x.slots.map((s) => ({
    ...s,
    m: s.m + k,
    ...(s.orig ? { orig: { ...s.orig, root: (s.orig.root + k) % 12 } } : {}),
    ...(s.weak ? { weak: s.weak.map((w) => ({ m: w.m + k, prev: w.prev === null ? null : w.prev + k, next: w.next === null ? null : w.next + k })) } : {}),
  })),
});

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
  // SPEC-HARMONIZE v0.3 §3.5 / §4.5: the 9 new rules
  'rb-inv6': ctx(C, PHRASE, { top: true }),
  'rb-cad64': ctx(C, [Cn, F, E, D, Cn], { top: true }),
  'rb-predom': ctx(C, [E, D, Cn, F, E, D, D, Cn], { top: true, ends: [3, 7] }),
  // weak notes: F passes E–G, B leaps in (so it must be in the chord), D passes E–C
  'rb-nct': {
    ...ctx(C, [E, G, E, Cn], { top: true }),
    slots: [
      { m: E, bar: 0, weak: [{ m: F, prev: E, next: G }] },
      { m: G, bar: 1, weak: [{ m: B, prev: G, next: E }] },
      { m: E, bar: 2, weak: [{ m: D, prev: E, next: Cn }] },
      { m: Cn, bar: 3, end: true },
    ],
  },
  'rb-dim7': ctx(9, [A + 12, B + 12, Cn + 12, B + 12, A + 12], { minor: true, top: true }),
  'rb-neap': ctx(9, [Cn + 12, D + 12, B + 12, A + 12], { minor: true, top: true }),
  'rb-aug6': ctx(C, [E, Cn + 12, B, Cn + 12], { top: true, param: 'it' }),
  'rb-satb': ctx(C, [E, D, Cn, F, E, D, D, Cn], { top: true }),
  'rb-func-sub': ctx(C, [E, F, D, E], { top: true, orig: [[0, 'M'], [5, 'M'], [7, '7'], [0, 'M']] }),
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
        if (!r.waits && r.id !== 'rb-cliche' && r.id !== 'rb-satb' && r.Q) {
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
    expect(byL(9).map((r) => r.id).sort()).toEqual(['rb-chorale', 'rb-coltrane', 'rb-constant', 'rb-cycle-tune', 'rb-negative', 'rb-plane', 'rb-quartal', 'rb-sight']);
  });
  it('SPEC-HARMONIZE §7: the levels of record (moved rules and the 9 new ones)', () => {
    const want: Record<string, number> = {
      'rb-I-V': 2, 'rb-I-IV-V': 3, 'rb-iiV': 5, 'rb-pdim': 5, 'rb-rotate': 5, 'rb-backcycle': 6, 'rb-chrom-iiV': 6, 'rb-dimsub': 6, 'rb-free-mod': 7,
      'rb-constant': 9, 'rb-plane': 9, 'rb-quartal': 9,
      'rb-inv6': 4, 'rb-cad64': 5, 'rb-predom': 6, 'rb-nct': 5, 'rb-dim7': 7, 'rb-neap': 7, 'rb-aug6': 8, 'rb-satb': 8, 'rb-func-sub': 4,
    };
    for (const [id, L] of Object.entries(want)) expect(RBR_BY_ID.get(id)?.level, id).toBe(L);
    expect(RBR_RULES.length).toBe(52);
    expect(RBR_RULES.slice(43).map((r) => r.id)).toEqual(['rb-inv6', 'rb-cad64', 'rb-predom', 'rb-nct', 'rb-dim7', 'rb-neap', 'rb-aug6', 'rb-satb', 'rb-func-sub']);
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
    const { RB_ALL, rbCarries } = await import('../src/engine/reharm');
    let n = 0;
    for (let held = 60; held < 72; held++)
      for (const [iv, q] of [...LADDER.triads, ...LADDER.sevenths]) {
        const root = held - iv;
        const tones = CT_Q[q].ints.map((x) => root + x).map((p) => held - 1 - ((((held - 1 - p) % 12) + 12) % 12)).filter((p) => p !== held);
        const v = [...new Set([...tones, held])].sort((a, b) => a - b);
        const old = gradeHeldChoices([v], held)[0].kind === 'ok';
        const c = readRuleChord(v, RB_ALL);
        expect(c !== null && rbCarries(c.root, c.q, held), `held ${held} ${q}`).toBe(old);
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

describe('SPEC-HARMONIZE v0.3: the new rules name what a wrong take did', () => {
  const R = (id: string) => RBR_BY_ID.get(id)!;
  it('rb-satb: parallel 5ths between the bass and the tenor', () => {
    const x = ctx(C, [72, 71, 72], { top: true });
    const g = gradeRule(R('rb-satb'), x, [[48, 55, 64, 72], [43, 50, 62, 71], [48, 55, 64, 72]]);
    expect(g.clean).toBe(false);
    expect(g.line.en).toBe('Bar 2: parallel 5ths between the bass and the tenor; rule: no parallel 5ths or 8ves.');
    expect(g.line.he).toContain('קווינטות מקבילות בין הבס לטנור');
  });
  it('rb-satb: three notes are not four voices', () => {
    const x = ctx(C, [72, 71, 72], { top: true });
    const g = gradeRule(R('rb-satb'), x, [[55, 64, 72], [50, 55, 71], [55, 64, 72]]);
    expect(g.line.en).toMatch(/^Bar 1: 3 notes; rule: four voices\./);
  });
  it('rb-cad64: I in root position where the 6/4 belongs names the slash chord to try', () => {
    const x = CTX['rb-cad64'];
    const vs = [[48, 52, 55, 60], [53, 57, 60, 65], [48, 55, 60, 64], [43, 59, 62], [48, 52, 55, 60]];
    const g = gradeRule(R('rb-cad64'), x, vs);
    expect(g.clean).toBe(false);
    expect(g.line.en).toBe('Bar 3: C; rule: I over its 5th (I6/4) here. Try C/G.');
  });
  it('rb-predom: V after I at the half cadence names IV and ii6', () => {
    const x = ctx(C, [E, D, Cn, D], { top: true, ends: [3] });
    const g = gradeRule(R('rb-predom'), x, [[48, 55, 64], [43, 55, 59, 62], [48, 52, 55, 60], [43, 59, 62]]);
    expect(g.clean).toBe(false);
    expect(g.line.en).toMatch(/^Bar 3: C before V; rule: IV, ii6 or ii6\/5\. Try F or Dm\/F\.$/);
  });
  it('rb-nct: a weak note that leaps must be in the chord', () => {
    const x = CTX['rb-nct'];
    const g = gradeRule(R('rb-nct'), x, x.slots.map((s) => voiceChord({ root: 0, q: 'M', bass: 0 }, s.m, true)));
    expect(g.line.en).toMatch(/^Bar 2: B is outside C and leaps; rule: a note outside the chord moves by step in and out\./);
  });
  it('rb-aug6: the Italian and French sixths read from ♭6 and are named by their own symbol', () => {
    expect(readRuleChord([44, 48, 54], R('rb-aug6').Q!)).toMatchObject({ root: 8, q: 'it6', bass: 8 });
    expect(readRuleChord([44, 48, 50, 54], R('rb-aug6').Q!)).toMatchObject({ root: 8, q: 'fr6', bass: 8 });
    expect(readRuleChord([44, 48, 51, 54], R('rb-aug6').Q!)).toMatchObject({ root: 8, q: '7', bass: 8 });
    const g = gradeRule(R('rb-aug6'), { ...CTX['rb-aug6'], param: 'fr' }, solveRule(R('rb-aug6'), CTX['rb-aug6'])!);
    expect(g.clean).toBe(false); // the Italian answer does not keep the French rule
    expect(g.line.en).toMatch(/French sixth/);
  });
  it('rb-func-sub: a chord of another function names both functions', () => {
    const x = CTX['rb-func-sub'];
    // bar 3: Dm7 (subdominant) for the given G7 (dominant)
    const g = gradeRule(R('rb-func-sub'), x, [[52, 55, 59, 62, 64], [50, 53, 57, 60, 65], [50, 53, 57, 60, 62], [48, 52, 55, 64]]);
    expect(g.clean).toBe(false);
    expect(g.line.en).toContain('Bar 3: Dm7 is a subdominant chord; the given G7 is a dominant chord; rule: the same function.');
  });
  it('rb-sight serves only rules of L6–L8 (rb-constant moved to 8+); its option ids keep their index', async () => {
    const { rbrFamily } = await import('../src/engine/drills/rbrDrills');
    const lv = rbrFamily().levels.find((l) => l.id === 'k-rbr-42')!;
    const sight = RBR_BY_ID.get('rb-sight')!;
    const served = lv.specs.map((s) => sight.params![s.option!]);
    expect(served).not.toContain('rb-constant');
    expect(lv.specs.map((s) => s.option)).toEqual([0, 1, 2, 4, 5, 6]);
    for (const p of served) expect(RBR_BY_ID.get(String(p))!.level, String(p)).toBeLessThanOrEqual(8);
  });
});

describe('SPEC-HARMONIZE §5.3: RBR_ORDER, the teaching order inside a level', () => {
  it('names only real rules and Reharm steps; every served rule of a track is listed for it; levels never fall along a list', async () => {
    const { RBR_ORDER, rbrTeachingOrder } = await import('../src/engine/reharmRules');
    const { TRACK_OF_LEVEL } = await import('../src/engine/styles');
    const { contentTier } = await import('../src/engine/contentTier');
    const { STEP_SUB } = await import('../src/engine/subAreas');
    const stepOf = (k: string) => (RBR_BY_ID.get(k) ? rbrStepId(RBR_BY_ID.get(k)!) : k);
    for (const t of ['classical', 'jazz'] as const) {
      const list = RBR_ORDER[t];
      expect(new Set(list).size, t).toBe(list.length);
      for (const k of list) expect(RBR_BY_ID.has(k) || STEP_SUB[k] === 'reharm', k).toBe(true);
      const lv = list.filter((k) => k !== 'rb-chorale').map((k) => contentTier(stepOf(k)) ?? 99);
      lv.forEach((L, i) => expect(L, `${t} ${list[i]}`).toBeGreaterThanOrEqual(i ? lv[i - 1] : 0));
      for (const r of RBR_RULES.filter((r) => !r.waits)) {
        const tag = TRACK_OF_LEVEL[rbrStepId(r)] ?? 'jazz';
        if (tag === 'shared' || tag === t) expect(list, `${t} lists ${r.id}`).toContain(r.id);
      }
      // the sorter: level first, then the list
      const ids = list.filter((k) => k !== 'rb-chorale').map(stepOf).reverse();
      expect(rbrTeachingOrder(ids, [t], (id) => contentTier(id) ?? 99)).toEqual([...ids].reverse());
    }
  });
  it('a two-track learner gets both lists, a shared rule once', async () => {
    const { rbrTeachingOrder } = await import('../src/engine/reharmRules');
    const { contentTier } = await import('../src/engine/contentTier');
    // L5: the jazz roles first, then secdom and iiV, then v7-inv (S), cad64 and nct (classical) by their classical rank
    const ids = ['k-rbr-14', 'k-rbr-45', 'k-rbr-47', 'k-rbr-12', 'k-rbr-11', 'k-rbr-25', 'k-rbr-13', 'k-rbr-16', 'k-rbr-21'];
    const got = rbrTeachingOrder(ids, ['classical', 'jazz'], (id) => contentTier(id) ?? 99);
    expect(got[0]).toBe('k-rbr-14'); // rank 0 in the classical list beats rank 5 in jazz
    expect(new Set(got).size).toBe(ids.length);
  });
});
