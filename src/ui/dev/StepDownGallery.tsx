// Dev-only (#/dev/stepdown?lang=he|en): SPEC-VARIATION-STEPS §6 for screenshots — one step-down moment (the coach's one
// line, the round's chips with the rule taken off struck through and its legend) and one improvisation axis take (the
// round's new rules and their results after the trial legend), on the real components and styles.
import { RULE_CARDS } from '../../engine/ruleCards';
import { constraintName, type ConstraintResult, type StageGoal, type StageMeasure } from '../../engine/improv/stageMeasure';
import { stageConstraint } from '../../engine/drills/variationAxes';
import { stepLine } from '../../engine/stepLine';
import { glueTempo } from '../../engine/drills/isoLatin';
import { StageConstraintChips, StageConstraintEntry } from '../StageConstraintChips';
import { ExprLabel } from '../ExprTake';
import { axisOffLine } from '../../engine/drills/coach';
import { exprName, type ExprValue } from '../../engine/drills/expr';

const goalOf = (ids: Parameters<typeof stageConstraint>[0][], off: Parameters<typeof stageConstraint>[0][] = []): StageGoal =>
  ({ code: '4b', level: 6, checks: [], feel: 'swing', minPerBar: 2, windows: [[0, 32]], scales: [], chorusBeats: 32, choruses: 1, constraints: ids.map((i) => stageConstraint(i, 6)), ...(off.length ? { stepOff: off.map((i) => stageConstraint(i, 6)) } : {}) }) as StageGoal;

export function StepDownGallery() {
  const lang = (new URLSearchParams(location.hash.split('?')[1] ?? '').get('lang') as 'he' | 'en') ?? 'en';
  // 1. the step-down moment: "Skip down, step up" (the longest rule name) measured lowest, taken off for now
  const offC = stageConstraint('skip-step-rev', 6);
  const n = 8;
  const aim = Math.ceil((RULE_CARDS[offC.card]?.pass ?? 0.8) * n);
  const line = stepLine({ k: 'axis', axis: constraintName(offC), ok: 3, n, aim, need: 2 });
  const g1 = goalOf(['reg-top', 'dyn-p'], ['skip-step-rev']);
  // 2. an improvisation axis take: register, 3rds and 7ths, behind the beat — measured after the trial legend
  const g2 = goalOf(['reg-top', 'pool-37', 'tf-behind']);
  const res: ConstraintResult[] = [
    { id: 'reg-top', card: 'reg-top', ok: 14, total: 15, kept: true },
    { id: 'pool-37', card: 'pool-37', ok: 9, total: 16, kept: false },
    { id: 'tf-behind', card: 'behind', ok: 1, total: 1, kept: true, tf: { delta: 34, sd: 18, n: 14 } },
  ];
  const m2 = { constraints: res } as unknown as StageMeasure;
  // 3. a variation take's step-down (owner 2026-12-14, build item 3): staccato met, the crescendo missed three times — the
  // crescendo comes off; the line is the engine's (axisOffLine) over the real verdict wording of gradeShape
  const stac: ExprValue = { axis: 'artic', value: 'staccato' };
  const cresc: ExprValue = { axis: 'loud-shape', value: 'cresc', from: 'p' };
  const off = exprName(cresc);
  const cap = (x: string) => x[0].toUpperCase() + x.slice(1);
  const vd = { axis: cresc.axis, value: cresc.value, from: cresc.from, ok: false, n: 1 as const, m: 3, sev: 0.8, line: { en: `${cap(off.en)}: rose by 3, aim 12 or more.`, he: `${off.he}: עלה ב־3, היעד 12 לפחות.` } };
  const line3 = axisOffLine(off, vd, 2, { a: 92, m: 3 });
  return (
    <div dir={lang === 'he' ? 'rtl' : 'ltr'} lang={lang} className="drills" style={{ padding: 12, display: 'grid', gap: 18, maxWidth: 760, margin: '0 auto' }}>
      <section data-shot="step-down" style={{ display: 'grid', gap: 8 }}>
        <div className="coach-bar miss" data-hf-bar="1">
          <p className="coach-line" aria-live="polite">
            {glueTempo(line[lang])}
          </p>
        </div>
        <StageConstraintEntry g={g1} lang={lang} />
      </section>
      <section data-shot="expr-step-down" style={{ display: 'grid', gap: 8 }}>
        <div className="dt-head">
          <ExprLabel c={[stac]} off={[cresc]} lang={lang} className="dt-combo" />
        </div>
        <div className="coach-bar miss" data-hf-bar="1">
          <p className="coach-line" aria-live="polite">
            {glueTempo(line3[lang])}
          </p>
        </div>
      </section>
      <section data-shot="improv-axis" style={{ display: 'grid', gap: 8 }}>
        <StageConstraintEntry g={g2} lang={lang} />
        <StageConstraintChips m={m2} g={g2} bpm={120} lang={lang} />
      </section>
    </div>
  );
}
