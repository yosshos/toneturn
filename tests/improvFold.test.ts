// SPEC-IMPROV-FOLD §9 (owner 2026-12-20): the piano's improvisation folded into Drills › Improvisation — the rule picker,
// the places and doors, Play-along ungraded, the other courses' studio kept. The adapter's exactness (§9.1, §9.5, §9.6)
// and the one-ladder snapshot are in improvFoldAdapter.test.ts.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { generate } from '../src/engine/drills/generate';
import { STAGES } from '../src/engine/improv/stageLadder';
import { CONSTRAINTS, axesFor, axisDrill, conById, conFits, pickableRules, pickedRulesDrill, plainStageDrill, type ConId } from '../src/engine/drills/variationAxes';
import { CONSTRAINT_LEGEND } from '../src/engine/improv/stageMeasure';
import { chartRules, chartTakeSpec } from '../src/engine/improv/stageGen';
import { IMPROV_LEVELS } from '../src/engine/charts';
import { COURSE_NAV, courseRows, improvInDrills } from '../src/ui/courseRows';
import { STUDIO_FOLDED } from '../src/ui/dailyPlan';
import { TOOL_GROUPS } from '../src/ui/navRegistry';
import { tuneRoleName } from '../src/ui/tuneRoleName';
import { countingRules } from '../src/ui/StageRules';
import type { Drill, DrillSpec } from '../src/engine/drills/types';
import { exampleKey, exampleable, ruleExample } from '../src/engine/improv/ruleExample';
import { cardKept, checkCard } from '../src/engine/ruleCards';
import type { CourseId } from '../src/engine/courses';

const SRC = join(__dirname, '..', 'src');
const read = (f: string) => readFileSync(join(SRC, f), 'utf8');
const stageDrill = (i: number, key = 0): Drill => {
  const st = STAGES[i];
  return generate({ family: 'k-istage', kind: 'is-stage', hands: st.lh === 'none' ? 'R' : 'RL', option: i, key, tempo: st.tempo[0], ...(st.mode === 'minor' ? { minor: true } : {}) } as DrillSpec);
};
const OPTS = { licks: true, acquired: true };
const ids = (d: Drill) => (d.goal.stage?.constraints ?? []).map((c) => c.id);

describe('the rule picker (owner 2026-12-20: only rules open at the level; the rule that counts is the stage’s)', () => {
  const sample = STAGES.map((_, i) => i).filter((i) => i % 3 === 0);
  it('the picker lists exactly the engine’s own open rules for the plain stage', () => {
    for (const i of sample) {
      const d = stageDrill(i);
      const open = axesFor(d, undefined, { acquired: true }).map((v) => (v.kind === 'con' ? v.id : null));
      // (the lick duty is listed in the picker even before a pool: it shows off with its reason)
      expect(pickableRules(d, OPTS).filter((x) => x !== 'duty-lick'), STAGES[i].code).toEqual(open.filter((x): x is ConId => !!x && x !== 'duty-lick'));
      for (const id of pickableRules(d, OPTS)) expect(STAGES[i].level, `${STAGES[i].code} ${id}`).toBeGreaterThanOrEqual(conById(id).from);
    }
  });
  it('a pick gives the plain stage under exactly the picked rules (closed or clashing ones dropped); the rule that counts is untouched', () => {
    let tried = 0;
    for (const i of sample) {
      const d = stageDrill(i);
      const open = pickableRules(d, OPTS);
      if (open.length < 2) continue;
      tried++;
      const closed = CONSTRAINTS.find((c) => !open.includes(c.id))?.id;
      const pick = [open[0], open[1], ...(closed ? [closed] : [])];
      const x = pickedRulesDrill(d, pick, OPTS);
      const want = conFits(conById(open[0]), conById(open[1])) ? [open[0], open[1]] : [open[0]];
      expect(ids(x), STAGES[i].code).toEqual(want);
      expect(x.goal.improv?.cards).toEqual(d.goal.improv?.cards);
      expect(countingRules(x)).toEqual(countingRules(d));
      expect(x.itemId).toBe(`${d.itemId}${want.map((w) => `:con-${w}`).join('')}`);
      // re-picking from a take the engine already varied starts from the plain stage (never stacks)
      const v = axisDrill(d, { kind: 'con', id: open[open.length - 1] }) ?? d;
      expect(ids(pickedRulesDrill(v, [open[0]], OPTS))).toEqual([open[0]]);
      expect(plainStageDrill(v).itemId).toBe(d.itemId);
      // an empty pick: no extra rules at all
      expect(ids(pickedRulesDrill(v, [], OPTS))).toEqual([]);
    }
    expect(tried).toBeGreaterThan(5);
  });
  it('a ladder chart take: the rule that counts is the chart’s own rules', () => {
    for (const L of IMPROV_LEVELS) {
      const d = generate(chartTakeSpec(L.n, 0));
      expect(d.goal.stage?.block?.rules, L.id).toEqual(chartRules(L.n));
      expect(countingRules(d).length, L.id).toBe(chartRules(L.n).length);
    }
  });
  it('one heading for the extra rules on the brief and the result', () => {
    expect(CONSTRAINT_LEGEND.en).toBe('This take’s extra rules (trial, not graded)');
    expect(CONSTRAINT_LEGEND.he).toContain('לא משפיע');
    expect(read('ui/StageConstraintChips.tsx')).not.toMatch(/CONSTRAINT_ENTRY/);
    expect(read('engine/improv/stageMeasure.ts')).not.toMatch(/CONSTRAINT_ENTRY/);
  });
});

describe('places and doors (§8): the piano has no Improvise place; the other courses keep the studio (§9.11)', () => {
  it('only the piano folds: its rows lose Improvise, the daily plan drops its studio part', () => {
    const all = Object.keys(COURSE_NAV) as CourseId[];
    expect(all.filter(improvInDrills)).toEqual(['keys']);
    expect([...STUDIO_FOLDED]).toEqual(['keys']);
    for (const jazz of ['on', 'off'] as const) expect(courseRows('keys', false, jazz)).not.toContain('improv');
    for (const c of ['guitar', 'bass', 'drums'] as const) expect(courseRows(c), c).toContain('improv');
    expect(courseRows('voice', false, 'on')).toContain('improv');
  });
  it('every piano studio door goes to the one take (no bare go(\'improv\') left for the piano)', () => {
    const app = read('ui/App.tsx');
    // the route guard: a stored or linked #/improv on the piano lands on Drills › Improvisation
    expect(app).toMatch(/route === 'improv' && improvInDrills\(settings\?\.activeCourse\)\) openImprovDrills\(\)/);
    // the guarded doors: assignment, style band, the off-plan line, a workout block, a piece's Improvise, the round
    expect((app.match(/improvInDrills\(/g) ?? []).length).toBeGreaterThanOrEqual(7);
    // the Drills tree has no Over-a-band studio row
    expect(read('engine/practice/subTree.ts')).not.toMatch(/'studio'/);
    expect(read('ui/Drills.tsx')).not.toMatch(/k === 'studio'/);
  });
  it('the tune role reads אלתור in Hebrew, Improvise in English', () => {
    expect(tuneRoleName('improvise', 'he')).toBe('אלתור');
    expect(tuneRoleName('improvise', 'en')).toBe('Improvise');
    expect(tuneRoleName('comp', 'he')).toBe('Comp');
  });
});

describe('Play-along (§4, §9.9): free play with the band, in Tools, ungraded', () => {
  it('is a tool in Time, after the metronome and grooves, never on a course strip', () => {
    const time = TOOL_GROUPS.find((g) => g.id === 'time')!;
    expect(time.tools.map((t) => t.id)).toEqual(['metronome', 'groove', 'charts']);
    for (const c of Object.keys(COURSE_NAV) as CourseId[]) expect(COURSE_NAV[c].tools, c).not.toContain('charts');
  });
  it('its screen lists no graded level and says nothing is graded', () => {
    const charts = read('ui/Charts.tsx');
    expect(charts).not.toMatch(/IMPROV_LEVELS/);
    expect(charts).not.toMatch(/data-improv-level/);
    expect(charts).toMatch(/data-playalong-note/);
  });
  it('a take there writes no rating event, XP, block take, best or chorus — only a teacher’s rules hand-in', () => {
    const app = read('ui/App.tsx');
    const at = app.indexOf('onImprov={(score, bpm) => {');
    expect(at).toBeGreaterThan(0);
    const body = app.slice(at, app.indexOf('}}', at));
    expect(body).toMatch(/submitAssign\(score, \{ bpm, rules: true \}\)/);
    for (const w of ['recordRatingEvents', 'writeBlockTake', 'recordChorus', 'improvBest', 'recordCompletion', 'challengeBest']) expect(body, w).not.toContain(w);
  });
});

describe('rule examples (owner 2026-12-20): two bars from the app\'s generator, kept only when the rule\'s own checker passes', () => {
  const cards = [...new Set([...CONSTRAINTS.map((c) => c.card), ...STAGES.flatMap((s) => s.cards.flatMap((c) => c.split('|')))])];
  it('every example keeps its rule, over two bars in another key than the take', () => {
    let n = 0;
    for (const card of cards)
      for (const key of [0, 5, 10]) {
        const ex = ruleExample(card, key, { every: 4 });
        if (!ex) continue;
        n++;
        expect(ex.key, card).not.toBe(key);
        expect(ex.key).toBe(exampleKey(key));
        expect(Math.max(...ex.notes.map((x) => x.beat + x.dur))).toBeLessThanOrEqual(8 + 1e-9);
        expect(cardKept(card, checkCard(card, { notes: ex.notes, spans: ex.spans, meter: 4, bpm: ex.bpm, opt: { every: 2 } })), card).toBe(true);
      }
    expect(n).toBeGreaterThan(80);
  });
  it('the core line rules all have one; a rule needing more than one line has none', () => {
    for (const c of ['steps', 'thirds', 'fourths', 'skip-step', 'skip-step-rev', 'arpeggio', 'pool-ct', 'pool-37', 'inside', 'target-ct', 'guide-target', 'block-triads', 'dyad-3rds', 'call-response', 'reg-top']) expect(ruleExample(c, 0), c).not.toBeNull();
    for (const c of ['lick-every-4', 'use-lick', 'dyn-p', 'behind']) {
      expect(exampleable(c), c).toBe(false);
      expect(ruleExample(c, 0), c).toBeNull();
    }
  });
});
