// B11 (docs/REVIEW-IMPROV-LADDER-2026-12-13.md §5.3, owner 2026-12-13): an improvisation round's constraints.
// The entry names them under the stage's own rules ("This round:" and a chip each); the debrief names each with its
// result after the legend (trial, not graded): kept with its count, or what was measured and the target, never a zero.
// Shown until the 2027-01-08 review; they never change the take's result.
import { CONSTRAINT_ENTRY, CONSTRAINT_LEGEND, constraintName, constraintShown, type StageGoal, type StageMeasure } from '../engine/improv/stageMeasure';

export function StageConstraintEntry({ g, lang }: { g: StageGoal; lang: 'en' | 'he' }) {
  if (!g.constraints?.length) return null;
  return (
    <div className="round-rules" data-round-rules={g.constraints.length}>
      <small className="round-rules-label">{CONSTRAINT_ENTRY[lang]}</small>
      <ul className="rule-chips round" aria-label={CONSTRAINT_ENTRY[lang]}>
        {g.constraints.map((c) => (
          <li key={c.id} data-round-rule={c.id}>
            {constraintName(c)[lang]}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function StageConstraintChips({ m, g, lang }: { m: StageMeasure; g: StageGoal; lang: 'en' | 'he' }) {
  const lines = constraintShown(m, g);
  if (!lines.length) return null;
  return (
    <p className="drill-rh stage-chips stage-shadow stage-cons" data-stage-cons={lines.filter((l) => l.kept).length}>
      <small className="stage-shadow-legend">{CONSTRAINT_LEGEND[lang]} </small>
      {lines.map((l) => (
        <span key={l.id} className={`sh-line ${l.kept ? 'ok' : 'trial'}`} data-con={l.id} data-con-kept={l.kept ? '1' : '0'}>
          {l[lang]}
        </span>
      ))}
    </p>
  );
}
