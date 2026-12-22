// REVIEW-IMPROV-LADDER B8 (AUDIT-IMPROV-FINAL items 1, 3, 4; SPEC-RBI-ROTATION §2): the tier 4–5 substitutions, the
// density cap (no 1-bar spacing at T4+), subs in the solo choruses of standards from Level 5 (never on a head), each
// sub spelled from the chord it leads to, and the guide tones moving by step into what follows.
import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { pcsOfChord } from '../src/engine/chordPcs';
import { soundingOf, harmonyOf, menuFor, qualityOf, subCap, subFits, subRootName, type HarmonySpan } from '../src/engine/rotation';
import { applyVariant, tierDevices, type VariantDensity } from '../src/engine/harmony/variant';
/** The tier subs through the one wrap (SPEC-CHART-PLAYER §2.2): applyVariant with the tier's device set. */
const insertSubs = (h: HarmonySpan[], t: number, tonic: number, meter = 4) => applyVariant(h, tierDevices(t), `T${t}` as VariantDensity, tonic, meter);

import { parseChart, CHART_TEMPLATES, IMPROV_LEVELS } from '../src/engine/charts';
import { STAGES } from '../src/engine/improv/stageLadder';
import { genImprovStage, rotTierOf, stageForm, stageHarmony, subsAllowed } from '../src/engine/improv/stageGen';
import { spansOfChart } from '../src/engine/ruleCards';
import { STANDARDS, standardById, chartText } from '../src/engine/standardsLib';

const mod = (n: number) => ((n % 12) + 12) % 12;
const FLAT = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
const SHARP = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const subs = (text: string, tier: number, tonic = 0, meter = 4) => {
  const p = parseChart(text, meter);
  return insertSubs(harmonyOf(spansOfChart(p, meter, p.bars), tonic, meter), tier, tonic, meter);
};
const charts = (): { id: string; text: string; meter: number }[] => [
  ...STANDARDS.map((s) => ({ id: s.id, text: chartText(s), meter: s.style === 'waltz' ? 3 : 4 })),
  ...CHART_TEMPLATES.map((s) => ({ id: `tpl:${s.id}`, text: s.text, meter: s.style === 'waltz' ? 3 : 4 })),
  ...IMPROV_LEVELS.map((s) => ({ id: `lvl:${s.id}`, text: s.text, meter: 4 })),
  ...STAGES.flatMap((st) => {
    const f = st.form as { text?: string; minorText?: string };
    return [f.text, f.minorText].filter((t): t is string => !!t).map((t, k) => ({ id: `st:${st.code}:${k}`, text: t, meter: st.meter ?? 4 }));
  }),
];
/** The insertions of a chorus: runs of neighbouring sub chords with one label (a backdoor or a Coltrane cycle is one). */
function runs(h: HarmonySpan[]): HarmonySpan[][] {
  const out: HarmonySpan[][] = [];
  h.forEach((x, i) => {
    if (!x.sub) return;
    const p = h[i - 1];
    if (p?.sub && p.sub.label.en === x.sub.label.en) out[out.length - 1].push(x);
    else out.push([x]);
  });
  return out;
}
const guide = (c: { root: number; iv: number[] }) => {
  const q = qualityOf(c.iv);
  const third = q === 'sus' ? 5 : q === 'maj' || q === 'dom' ? 4 : 3;
  const sev = c.iv.some((x) => mod(x) === 10) ? 10 : c.iv.some((x) => mod(x) === 11) ? 11 : c.iv.some((x) => mod(x) === 9) ? 9 : null;
  return [third, ...(sev === null ? [] : [sev])].map((x) => mod(c.root + x));
};
const sounding = (x: HarmonySpan) => x.sub ?? { root: x.root, iv: x.iv };

/** Stage takes with the sub chords of their solo choruses (stageHarmony, the same harmony genImprovStage plays). */
function stageTakes(codes: string[], keys: number[], salts: string[]) {
  const out: { code: string; d: ReturnType<typeof genImprovStage>; subs: HarmonySpan[]; subAt: Set<number>; home: number }[] = [];
  for (const code of codes)
    for (const key of keys)
      for (const salt of salts) {
        const i = STAGES.findIndex((s) => s.code === code);
        const st = STAGES[i];
        const minor = st.mode === 'minor';
        // (the comping hand on shells, the rung of a learner at these stages' level: SPEC-LH-COMP-AXIS lhComp)
        const d = genImprovStage({ family: 'k-istage', kind: 'is-stage', key, hands: 'RL', option: i, salt, ...(minor ? { minor: true } : {}), lhComp: { v: 'V3', r: 'R3', lv: 7 } });
        const form = stageForm(st, key, minor, salt);
        const { h } = stageHarmony(st, form, key, false);
        const cb = form.bars * form.meter;
        const subs: HarmonySpan[] = [];
        for (let c = 0; c < st.choruses; c++) for (const x of h) if (x.sub) subs.push({ ...x, at: x.at + c * cb });
        out.push({ code, d, subs, subAt: new Set(subs.map((x) => x.at)), home: minor ? mod(key + 3) : key });
      }
  return out;
}


describe('T4 and T5 subs in their spec forms (research §2.2–§2.3)', () => {
  const sub = (h: HarmonySpan[], label: string) => h.filter((x) => x.sub?.label.en === label);
  it('T4 related ii of the tritone sub: | Dm7 G7 | C → | A♭m7 D♭7 | C, and in minor | Dø G7 | Cm → | A♭m7 D♭7 |', () => {
    for (const text of ['Cmaj7 | Dm7 G7 | Cmaj7 | Cmaj7', 'Cm6 | Dm7b5 G7 | Cm6 | Cm6']) {
      const r = sub(subs(text, 4), 'Related ii of the tritone sub');
      expect(r.map((x) => [x.sub!.root, x.sub!.iv.join(), x.fn])).toEqual([[8, '0,3,7,10', 'ii'], [1, '0,4,7,10', 'V-sub']]);
      expect(r[0].at).toBe(4);
    }
  });
  it('T4 ♭VI7 before V in minor: | G7 | Cm → | A♭7 G7 | Cm', () => {
    const h = subs('Dm7b5 | G7 | Cm6 | Cm6', 4);
    const b = sub(h, '♭VI7 before V');
    expect(b.map((x) => [x.at, x.beats, x.sub!.root])).toEqual([[4, 2, 8]]);
    expect(h.find((x) => x.at === 6)!.root).toBe(7);
  });
  it('T4 tritone subs in the turnaround (S8: E♭7 for A7) and of V/V (S9: A♭7 for D7 = ♭VI7)', () => {
    expect(sub(subs('Cmaj7 A7 | Dm7 G7 | Cmaj7 | Cmaj7', 4), 'Tritone sub').map((x) => x.sub!.root)).toEqual([3]);
    const s9 = sub(subs('Cmaj7 | D7 | G7 | Cmaj7', 4), 'Tritone sub');
    expect(s9.map((x) => [x.at, x.sub!.root])).toEqual([[6, 8]]);
  });
  it('the T3 subs stay as they were below T4 (none of the T4 subs below their tier)', () => {
    for (const t of [1, 2, 3]) for (const c of charts()) expect(subs(c.text, t, 0, c.meter).some((x) => ['Related ii of the tritone sub', '♭VI7 before V', 'Coltrane cycle'].includes(x.sub?.label.en ?? ''))).toBe(false);
  });
  it('T5 the Coltrane cycle on | ii | V | I I | (Countdown over Tune Up), and only from T5', () => {
    const h = subs('Dm7 | G7 | Cmaj7 | Cmaj7', 5);
    expect(h.map((x) => [x.at, x.beats, sounding(x).root, x.fn])).toEqual([
      [0, 2, 2, 'ii'],
      [2, 2, 3, 'V-maj'],
      [4, 2, 8, 'I'],
      [6, 2, 11, 'V-maj'],
      [8, 2, 4, 'I'],
      [10, 2, 7, 'V-maj'],
      [12, 4, 0, 'I'],
    ]);
    expect(subs('Dm7 | G7 | Cmaj7 | Cmaj7', 4).some((x) => x.sub?.label.en === 'Coltrane cycle')).toBe(false);
    // the I must last two bars: | ii | V | I | ii | … has no room for it
    expect(subs('Dm7 | G7 | Cmaj7 | Am7', 5).some((x) => x.sub?.label.en === 'Coltrane cycle')).toBe(false);
  });
  it('every sub brings its scale: the tritone subs and ♭VI7 Lydian dominant first (= the original V altered)', () => {
    for (const c of charts())
      for (const x of subs(c.text, 5, 0, c.meter)) if (x.sub && x.fn === 'V-sub') expect(menuFor(x, 4)).toContain('lydian-dominant');
  });
});

describe('the density cap (REVIEW §4): bars/4 at T1–3, bars/3 at T4, bars/2 at T5, halved on two chords a bar', () => {
  it('subCap per tier and harmonic rhythm', () => {
    const one = (text: string) => harmonyOf(spansOfChart(parseChart(text), 4, parseChart(text).bars), 0);
    const slow = one(Array(12).fill('Cmaj7').join(' | '));
    expect([1, 2, 3, 4, 5].map((t) => subCap(slow, t))).toEqual([3, 3, 3, 4, 6]);
    const busy = one(Array(12).fill('Cmaj7 Dm7').join(' | '));
    expect([1, 3, 4, 5].map((t) => subCap(busy, t))).toEqual([1, 1, 2, 3]);
  });
  it('no chart in the app takes more subs a chorus than the cap, at any tier; from T4 no two subs in neighbouring bars', () => {
    let seen = 0;
    for (const c of charts())
      for (const t of [1, 2, 3, 4, 5]) {
        const p = parseChart(c.text, c.meter);
        const h0 = harmonyOf(spansOfChart(p, c.meter, p.bars), 0, c.meter);
        const h = insertSubs(h0, t, 0, c.meter);
        const rs = runs(h);
        seen += rs.length;
        expect(rs.length, `${c.id} T${t}`).toBeLessThanOrEqual(subCap(h0, t, c.meter));
        if (t >= 4) {
          const bars = rs.map((r) => r.map((x) => Math.floor(x.at / c.meter + 1e-6)));
          for (let a = 0; a < bars.length; a++) for (let b = a + 1; b < bars.length; b++) for (const x of bars[a]) for (const y of bars[b]) expect(Math.abs(x - y), `${c.id} T${t}`).toBeGreaterThanOrEqual(2);
        }
      }
    expect(seen).toBeGreaterThan(100);
  });
  it('the 1-bar spacing is gone: the ii–V–I stages (7e, 7f) at T4 keep their subs at least 2 bars apart', () => {
    const h = subs('Dm7 | G7 | Cmaj7 | Cmaj7 | Dm7 | G7 | Cmaj7 | Cmaj7', 4);
    const bars = h.filter((x) => x.sub).map((x) => Math.floor(x.at / 4));
    for (let k = 1; k < bars.length; k++) expect(bars[k] - bars[k - 1] === 0 || bars[k] - bars[k - 1] >= 2).toBe(true);
    expect(runs(h).length).toBeLessThanOrEqual(2);
  });
});

describe('voice leading (memory voice-leading-default): every sub leads by step into the next chord', () => {
  it('each sub chord’s guide tones move by at most a whole step into a tone of the chord that follows (a Coltrane maj7 is an arrival)', () => {
    let n = 0;
    for (const c of charts())
      for (const t of [1, 2, 3, 4, 5])
        for (const key of [0, 5]) {
          const p = parseChart(c.text, c.meter);
          const h = insertSubs(harmonyOf(spansOfChart(p, c.meter, p.bars).map((s) => ({ ...s, root: mod(s.root + key) })), key, c.meter), t, key, c.meter);
          h.forEach((x, i) => {
            if (!x.sub || x.q === 'maj') return;
            const nx = h[i + 1] ?? h[0];
            const to = pcsOfChord(soundingOf(nx));
            for (const g of guide(x.sub)) expect(Math.min(...to.map((y) => Math.min(mod(y - g), mod(g - y)))), `${c.id} T${t} ${x.sub.label.en}`).toBeLessThanOrEqual(2);
            expect(subFits(x, nx)).toBe(true);
            n++;
          });
        }
    expect(n).toBeGreaterThan(200);
  });
  it('the left hand under a sub in a stage moves by step: the shell’s guide tone into and out of every sub chord', () => {
    let n = 0;
    for (const { code, d, subAt } of stageTakes(['7b', '7c', '7e', 'v7', '8c', '8e'], [0, 2, 3, 7, 10], ['a', 'b'])) {
      const lh = d.notes.filter((x) => x.hand === 'L');
      const tops = [...new Set(lh.map((x) => x.beat))].sort((a, b) => a - b).map((b) => ({ b, top: Math.max(...lh.filter((x) => x.beat === b).map((x) => x.pitch)) }));
      for (let k = 1; k < tops.length; k++) {
        if (!subAt.has(tops[k].b) && !subAt.has(tops[k - 1].b)) continue;
        // a step, or more only when the shell register (root E1–E♭3, the guide tone within the octave over it and under middle C; a 3rd
        // over B♭1 or higher) has no guide tone of the new chord within a whole step (voice-leading-default)
        const sc = d.goal.stage!.scales.find((y) => tops[k].b >= y.at - 1e-6 && tops[k].b < y.at + y.beats - 1e-6)!;
        const gs = guide({ root: sc.root, iv: sc.cts.map((x) => mod(x - sc.root)) });
        const low = 36 + sc.root < 40 ? 48 + sc.root : 36 + sc.root;
        const places = [low, low - 12].filter((r) => r >= 28).flatMap((r) => gs.flatMap((g) => [0, 1, 2, 3].map((o) => r - mod(r) + g + 12 * o).filter((p) => p > r && p < r + 12 && p < 60 && (r >= 34 || p - r >= 9))));
        const near = Math.min(...places.map((p) => Math.abs(p - tops[k - 1].top)));
        expect(Math.abs(tops[k].top - tops[k - 1].top), `${code} at ${tops[k].b} ${d.spec.key} ${d.spec.salt} ${tops[k - 1].top}->${tops[k].top} ${sc.sym}`).toBeLessThanOrEqual(Math.max(2, near));
        n++;
      }
    }
    expect(n).toBeGreaterThan(50);
  });
});

describe('spelling (memory enharmonic-same-note): a sub is named from the chord it leads to', () => {
  it('the tritone sub of V in all 12 keys: ♭II of the tonic, never a raised I, never C♭ / F♭ / a double flat', () => {
    const want = ['D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B', 'C'];
    for (let k = 0; k < 12; k++) {
      const names = [7, 2, 9, 4, 11, 6].includes(k) ? SHARP : FLAT;
      const h = subs('Dm7 | G7 | Cmaj7 | Cmaj7', 3, 0);
      const tt = h.find((x) => x.sub?.label.en === 'Tritone sub')!;
      const shifted = { ...tt.sub!, root: mod(tt.sub!.root + k), spell: { ...tt.sub!.spell!, ref: mod(tt.sub!.spell!.ref + k) } };
      expect(subRootName(shifted, (pc) => names[pc]), `key ${names[k]}`).toBe(want[k]);
    }
  });
  it('stage charts spell every sub from its target: E♭7 (not D♯7) into D, the passing C♯°7 (not D♭°7) into Dm', () => {
    let n = 0;
    for (const { code, d, subs: ss, home } of stageTakes(['5b', '6b', '7b', '7c', '7e', 'v7', '8c', '8e'], [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], ['a', 'b'])) {
      const names = [7, 2, 9, 4, 11, 6].includes(home) ? SHARP : FLAT;
      for (const x of ss) {
        const sym = d.goal.stage!.scales.find((y) => Math.abs(y.at - x.at) < 1e-6)!.sym;
        const root = sym.match(/^[A-G][♭♯]?/)![0];
        expect(root, `${code} ${sym}`).not.toMatch(/^(C♭|F♭|E♯|B♯)$/);
        expect(mod(FLAT.indexOf(root.replace('♯', '')) + (root.endsWith('♯') ? 1 : 0)), sym).toBe(x.sub!.root);
        // the letter: the reference's letter plus the sub's steps, unless that needs a rare or double accidental
        const ref = names[x.sub!.spell!.ref];
        const want = 'CDEFGAB'[('CDEFGAB'.indexOf(ref[0]) + ((x.sub!.spell!.steps % 7) + 7)) % 7];
        if (root[0] !== want) expect(root, `${code} ${sym}`).toBe(names[x.sub!.root]);
        n++;
      }
    }
    expect(n).toBeGreaterThan(100);
    const h = subs('Cmaj7 | Dm7 | G7 | Cmaj7', 2);
    const dim = h.find((x) => x.sub?.label.en === 'Passing diminished');
    if (dim) expect(subRootName(dim.sub!, (pc) => FLAT[pc])).toBe('C♯');
    expect(subRootName({ root: 3, spell: { ref: 2, steps: 1 } }, (pc) => SHARP[pc])).toBe('E♭');
  });
});

describe('subs in the solo choruses of standards from Level 5, never on a head (owner 2026-12-13)', () => {
  it('subsAllowed: never a head, never a Harris stage, never below Level 5, never an unseen form', () => {
    for (const st of STAGES) {
      expect(subsAllowed({ level: st.level, given: st.given, harris: false, part: 'head' })).toBe(false);
      expect(subsAllowed({ level: st.level, given: st.given, harris: true, part: 'solo' })).toBe(false);
      expect(subsAllowed({ level: st.level, given: st.given, harris: false, part: 'solo' })).toBe(st.given && st.level >= 5);
    }
  });
  it('a stage writes no head: a standard’s stage has no right-hand notes written, so every chorus is a solo chorus', () => {
    for (const st of STAGES.filter((s) => s.form.kind === 'std')) {
      const i = STAGES.indexOf(st);
      const d = genImprovStage({ family: 'k-istage', kind: 'is-stage', key: 0, hands: 'RL', option: i, ...(st.mode === 'minor' ? { minor: true } : {}) });
      expect(d.notes.filter((n) => n.hand === 'R'), st.code).toEqual([]);
    }
  });
  it('the head and melody engines never insert subs (only the stage generator, the studio sheet and the ladder call applyVariant)', () => {
    const callers: string[] = [];
    const walk = (dir: string) => {
      for (const e of readdirSync(dir, { withFileTypes: true })) {
        const f = `${dir}/${e.name}`;
        if (e.isDirectory()) walk(f);
        else if (/\.(ts|tsx)$/.test(e.name) && /applyVariant\(|subsWith\(/.test(readFileSync(f, 'utf8'))) callers.push(f);
      }
    };
    walk('src');
    expect(callers.sort()).toEqual(['src/engine/harmony/variant.ts', 'src/engine/improv/stageGen.ts', 'src/engine/rotation.ts', 'src/engine/rotationSheet.ts']);
  });
  it('standards’ stages from Level 5 (not Harris) take subs; Harris standards and lower levels take none', () => {
    // through the harmony itself: the standard's changes at the stage's tier gain subs in the solo choruses
    for (const code of ['5b', '5c', '6b', '7b', '7c', 'v7', '8c', '8e']) {
      const st = STAGES.find((s) => s.code === code)!;
      const ids = (st.form as { ids: string[] }).ids;
      const got = ids.some((id) => {
        const s = standardById(id)!;
        const m = s.style === 'waltz' ? 3 : 4;
        return subs(chartText(s), rotTierOf(st.level), 0, m).some((x) => x.sub);
      });
      expect(got, code).toBe(true);
    }
    for (const code of ['6a', '7a', '7d', '8a', 'v8']) expect(STAGES.find((s) => s.code === code)!.cards.includes('harris')).toBe(true);
  });
  it('a standard’s stage take shows the subs on its chart (7b at T4)', () => {
    const i = STAGES.findIndex((s) => s.code === '7b');
    let found = false;
    for (let key = 0; key < 12 && !found; key++)
      for (const salt of ['a', 'b', 'c', 'd']) {
        const d = genImprovStage({ family: 'k-istage', kind: 'is-stage', key, hands: 'RL', option: i, salt });
        const plainBars = d.chart!.length;
        const chords = d.goal.improv!.spans.length;
        // a sub adds or changes a chord: more sounding chords than the bars of a one-chord-a-bar standard
        if (chords > plainBars) found = true;
      }
    expect(found).toBe(true);
  });
});
