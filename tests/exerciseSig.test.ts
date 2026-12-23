// SPEC-EXERCISE-GLYPHS (owner-approved 2026-12-22): the one glyph library and the signature of every drill.
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { catalog, generate, itemIdOf, type FamilyDef, type LevelDef } from '../src/engine/drills/generate';
import { families, levelSig, specDrills } from '../src/engine/drills/plan';
import { EXERCISE_GLYPHS } from '../src/engine/registry/exerciseGlyphs.gen';
import { hasTypeRow, sharedSig, sigGlyphs, takeSig, VAR_ORDER, type ExerciseSig, type GlyphId } from '../src/engine/drills/exerciseSig';
import type { Drill } from '../src/engine/drills/types';
import { sigSays } from '../src/engine/drills/briefMeaning';
import { lickDrill, LICKS } from '../src/engine/licks';
import { axisDrill } from '../src/engine/drills/variationAxes';
import { VOICING_ROUTES } from '../src/engine/drills/voicingRoutes';
import { withExpr } from '../src/engine/drills/expr';
import { rowTexts } from '../src/ui/rowText';
import { glyphModule } from '../scripts/exercise-glyphs.mjs';

const lf = (s: string) => s.replace(/\r\n/g, '\n');
const DIR = 'design/exercise-glyphs';

describe('one registry, generated from design/exercise-glyphs', () => {
  const reg = JSON.parse(readFileSync(`${DIR}/registry.json`, 'utf8')) as { glyphs: { id: string; slot: string; en: string; he: string; courses: string | string[] }[] };
  it('the generated file is what the script writes today', () => {
    expect(lf(readFileSync('src/engine/registry/exerciseGlyphs.gen.ts', 'utf8'))).toBe(glyphModule());
  });
  it('44 glyphs, each drawing byte for byte its file (line ends aside), the names and the slot its row', () => {
    expect(Object.keys(EXERCISE_GLYPHS)).toHaveLength(44);
    expect(Object.keys(EXERCISE_GLYPHS)).toEqual(reg.glyphs.map((g) => g.id));
    for (const g of reg.glyphs) {
      const row = EXERCISE_GLYPHS[g.id as GlyphId];
      expect(row.svg, g.id).toBe(lf(readFileSync(`${DIR}/svg/${g.id}.svg`, 'utf8')).trimEnd());
      expect({ slot: row.slot, en: row.name.en, he: row.name.he, courses: row.courses }, g.id).toEqual({ slot: g.slot, en: g.en, he: g.he, courses: g.courses });
      // one ink: nothing but currentColor, never a mirror
      expect(row.svg, g.id).not.toMatch(/(?:fill|stroke)="(?!none|currentColor)[^"]*"/);
    }
  });
  it('one component draws them: no other file reads the drawings', () => {
    const hits: string[] = [];
    const walk = (d: string): void => {
      for (const e of readdirSync(d, { withFileTypes: true })) {
        const p = `${d}/${e.name}`;
        if (e.isDirectory()) walk(p);
        else if (/\.tsx?$/.test(e.name) && /EXERCISE_GLYPHS/.test(readFileSync(p, 'utf8'))) hits.push(p);
      }
    };
    walk('src');
    expect(hits.sort()).toEqual(['src/engine/drills/exerciseSig.ts', 'src/engine/registry/exerciseGlyphs.gen.ts', 'src/ui/kit/signature.tsx']);
  });
  it('the signature is never read from a title', () => {
    const src = readFileSync('src/engine/drills/exerciseSig.ts', 'utf8');
    expect(src).not.toMatch(/\.title\b/);
  });
});

// ───────── the whole piano catalogue ─────────
type Row = { fam: FamilyDef; level: LevelDef; i: number; d: Drill };
const PIANO: Row[] = [];
for (const fam of catalog()) for (const level of fam.levels) level.specs.forEach((_, i) => { const d = specDrills(level, i, 'fifths-up')[0]; if (d && (d.spec.instrument ?? 'piano') === 'piano') PIANO.push({ fam, level, i, d }); });
const what = (r: Row) => `${r.level.id} #${r.i} ${r.d.itemId} "${r.d.title.en}"`;
const slotOf = (g: GlyphId) => EXERCISE_GLYPHS[g].slot;

describe('every piano drill has its signature', () => {
  it('a type and a hands glyph, 2–4 glyphs, each once, in the slot order', () => {
    expect(PIANO.length).toBeGreaterThan(4000);
    const bad: string[] = [];
    const order = ['type', 'hands', 'variation', 'range'];
    for (const r of PIANO) {
      const g = r.d.sig ? sigGlyphs(r.d.sig) : [];
      const at = g.map((x) => order.indexOf(slotOf(x)));
      if (g.length < 2 || g.length > 4 || new Set(g).size !== g.length || at[0] !== 0 || at[1] !== 1) bad.push(what(r));
      // (a second variation may stand in the free range's place: the slots never step back)
      else if (at.some((x, i) => i > 0 && x < at[i - 1])) bad.push(what(r));
    }
    expect(bad).toEqual([]);
  });
  it('its type comes from a row of the registry, never from the fallback (a new kind is classified on purpose)', () => {
    expect([...new Set(PIANO.filter((r) => !hasTypeRow(r.d.spec)).map((r) => `${r.d.spec.family}:${r.d.spec.kind}`))]).toEqual([]);
  });
  it('no two glyphs contradict each other or the notes', () => {
    const bad: string[] = [];
    for (const r of PIANO) {
      const { d } = r;
      const g = sigGlyphs(d.sig!);
      const hands = g.filter((x) => slotOf(x) === 'hands');
      // two hands glyphs: only the formula pattern (parallel, then contrary, in one take)
      if (hands.length > 1 && !(d.spec.motion === 'formula' && hands.join() === 'motion-parallel,motion-contrary')) bad.push(`two hands glyphs: ${what(r)}`);
      const plays = new Set(d.notes.map((n) => n.hand));
      // (an improvised line with nothing under it: the right hand plays, no note of it is written)
      if (!plays.size && (d.freeAbove === 0 || d.goal.free)) plays.add('R');
      const one = hands[0] === 'hand-r' ? 'R' : hands[0] === 'hand-l' ? 'L' : null;
      if (one && (plays.has(one === 'R' ? 'L' : 'R') || !plays.has(one))) bad.push(`one hand against the notes: ${what(r)}`);
      if (!one && plays.size === 1 && d.freeAbove === undefined && !/^(so-what|rb-|im-)/.test(d.spec.kind)) bad.push(`both hands, one plays: ${what(r)}`);
      const m = d.spec.motion;
      if (m === 'contrary' && plays.size > 1 && hands[0] !== 'motion-contrary') bad.push(`motion: ${what(r)}`);
      if (d.sig!.range && d.sig!.range !== `range-${d.spec.octaves}`) bad.push(`range: ${what(r)}`);
      for (const [a, b] of [['var-staccato', 'var-legato'], ['var-drop2', 'var-drop3'], ['var-rootless', 'var-shells']] as const) if (d.sig!.vars?.includes(a) && d.sig!.vars.includes(b)) bad.push(`${a} with ${b}: ${what(r)}`);
    }
    expect(bad).toEqual([]);
  });
  it('two exercises of one step never look the same: their glyphs or their text line differ (both languages)', () => {
    const bad: string[] = [];
    const levels = new Map<LevelDef, Row[]>();
    for (const r of PIANO) levels.set(r.level, [...(levels.get(r.level) ?? []), r]);
    for (const lang of ['en', 'he'] as const)
      for (const rs of levels.values()) {
        const text = rowTexts(rs.map((r) => r.d), lang);
        const seen = new Map<string, Row>();
        rs.forEach((r, i) => {
          const k = `${sigGlyphs(r.d.sig!).join()}|${text[i]}`;
          const was = seen.get(k);
          if (was && was.d.itemId !== r.d.itemId) bad.push(`${lang} ${what(was)} = ${what(r)}`);
          seen.set(k, r);
        });
      }
    expect(bad).toEqual([]);
  });
  it('the same item in another key has the same signature', () => {
    const bad: string[] = [];
    for (const r of PIANO.filter((_, i) => i % 4 === 0)) {
      const other = specDrills(r.level, r.i, 'fifths-up').at(-1)!;
      if (JSON.stringify(other.sig) !== JSON.stringify(r.d.sig)) bad.push(`${what(r)} ${JSON.stringify(r.d.sig)} / ${JSON.stringify(other.sig)}`);
    }
    expect(bad).toEqual([]);
  });
  it('the coverage per glyph (a new family without a row, or a glyph no drill uses any more, shows here)', () => {
    const n: Record<string, number> = {};
    for (const r of PIANO) for (const g of sigGlyphs(r.d.sig!)) n[g] = (n[g] ?? 0) + 1;
    console.log(`GLYPHS|${JSON.stringify(n)}`);
    // take-level only: a route, another register
    const takeOnly = ['var-route', 'range-reg-down', 'range-reg-up'];
    expect(Object.keys(EXERCISE_GLYPHS).filter((g) => !n[g]).sort()).toEqual(takeOnly.sort());
  });
});

describe('the rules of the signature', () => {
  const gen = (s: Parameters<typeof generate>[0]) => generate(s);
  it('named exercises say what they are', () => {
    const g = (s: Parameters<typeof generate>[0]) => sigGlyphs(gen(s).sig!);
    expect(g({ family: 'scales', kind: 'scale', key: 1, hands: 'RL', octaves: 2 })).toEqual(['type-scale', 'motion-parallel', 'range-2']);
    expect(g({ family: 'scales', kind: 'scale', key: 5, minor: true, scale: 'harmonic', hands: 'RL', motion: 'contrary', octaves: 2 })).toEqual(['type-scale', 'motion-contrary', 'range-2']);
    expect(g({ family: 'control', kind: 'scale', key: 0, hands: 'R', octaves: 2, articulation: 'staccato' })).toEqual(['type-scale', 'hand-r', 'var-staccato', 'range-2']);
    expect(g({ family: 'voicings', kind: 'rootless', key: 0, hands: 'L' })).toEqual(['type-chord', 'hand-l', 'var-rootless']);
    expect(g({ family: 'k-first', kind: 'kf-tog', key: 0, hands: 'RL', option: 1 })[1]).toBe('motion-contrary');
  });
  it('a take adds its own: free time leads the variations, a register takes the range', () => {
    const s: ExerciseSig = { type: 'type-scale', hands: 'hand-r', vars: ['var-staccato'], range: 'range-2' };
    expect(sigGlyphs(takeSig(s, { untimed: true }))).toEqual(['type-scale', 'hand-r', 'var-untimed', 'range-2']);
    expect(sigGlyphs(takeSig(s, { register: 'up' }))).toEqual(['type-scale', 'hand-r', 'var-staccato', 'range-reg-up']);
    expect(takeSig(s, {})).toEqual(s);
  });
  it('a variation take shows its axis: register, route, touch, feel (variationAxes.ts, expr.ts)', () => {
    const scale = gen({ family: 'scales', kind: 'scale', key: 0, hands: 'R', octaves: 1 });
    const reg = (['up', 'down'] as const).map((dir) => axisDrill(scale, { kind: 'reg', dir })).find((x) => !!x)!;
    expect(sigGlyphs(reg.sig!).at(-1)).toMatch(/^range-reg-/);
    const cad = PIANO.find((r) => r.d.spec.kind.startsWith('chart~cad:ii-v-i~rootless'))!.d;
    const route = VOICING_ROUTES.map((r) => axisDrill(cad, { kind: 'rte', route: r.id, ...(r.form === 'alt' ? { start: 'A' as const } : {}) })).find((x) => !!x)!;
    expect(sigGlyphs(route.sig!)[2]).toBe('var-route');
    const stac = withExpr(scale, [{ axis: 'artic', value: 'staccato' }]);
    expect(sigGlyphs(stac!.sig!)[2]).toBe('var-staccato');
  });
  it('a step that mixes forms shows only what is true for all of it; each hand alone shows both hands', () => {
    const r: ExerciseSig = { type: 'type-scale', hands: 'hand-r', range: 'range-1' };
    const l: ExerciseSig = { type: 'type-scale', hands: 'hand-l', range: 'range-1' };
    const both: ExerciseSig = { type: 'type-scale', hands: 'motion-parallel', range: 'range-2', vars: ['var-legato'] };
    expect(sigGlyphs(sharedSig([r, l])!)).toEqual(['type-scale', 'hand-l', 'hand-r', 'range-1']);
    expect(sigGlyphs(sharedSig([r, l, both])!)).toEqual(['type-scale']);
    expect(sharedSig([])).toBeNull();
    for (const f of families('piano')) for (const lv of f.levels) {
      const sig = levelSig(lv, 'fifths-up');
      expect(sig, lv.id).not.toBeNull();
      expect(sigGlyphs(sig!).length, lv.id).toBeLessThanOrEqual(4);
    }
  });
  it('the header drops only what a glyph beside it says', () => {
    const s: ExerciseSig = { type: 'type-scale', hands: 'motion-parallel', range: 'range-1' };
    expect(['parallel', '1 oct', 'HT', 'legato', 'swing'].filter((p) => !sigSays(s, p))).toEqual(['legato', 'swing']);
    expect(['תנועה מקבילה', '⁨1⁩ אוק׳', 'ידיים יחד'].filter((p) => !sigSays(s, p))).toEqual([]);
    expect(sigSays({ type: 'type-chord', hands: 'hand-roles' }, 'contrary motion')).toBe(false);
  });
  it('the shown order holds every variation glyph once', () => {
    expect([...VAR_ORDER].sort()).toEqual(Object.keys(EXERCISE_GLYPHS).filter((g) => g.startsWith('var-')).sort());
  });
  it('the item ids do not know the signature', () => {
    const d = gen({ family: 'scales', kind: 'scale', key: 0, hands: 'R', octaves: 1 });
    expect(d.itemId).toBe(itemIdOf(d.spec));
  });
});

describe('the other instruments (smoke): the shared glyphs only', () => {
  it('guitar, bass and drums: a type of the shared set where the family says it, never a piano glyph or a hand', () => {
    for (const inst of ['guitar', 'bass', 'drums'] as const) {
      let some = 0;
      for (const f of families(inst)) {
        const lv = f.levels[0];
        const d = lv && specDrills(lv, 0, 'fifths-up')[0];
        if (!d?.sig) continue;
        some++;
        expect(d.sig.hands, f.id).toBeUndefined();
        for (const g of sigGlyphs(d.sig)) expect(EXERCISE_GLYPHS[g].courses, `${f.id} ${g}`).toBe('all');
      }
      expect(some, inst).toBeGreaterThan(2);
    }
  });
  it('a lick has its signature too', () => {
    expect(sigGlyphs(lickDrill(LICKS[0], 0, 'piano').sig!).slice(0, 2)).toEqual(['type-line', 'hand-r']);
  });
});
