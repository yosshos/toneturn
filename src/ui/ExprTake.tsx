// SPEC-VARIATIONS v2 §5 (mockup docs/mock-variation-axes.html): a combination take's one-line label (the header
// subtitle, accent colour, each Latin term in its own <bdi>, never a list in one isolate) and its feedback — one line per
// missed axis, worst first (at most 2), measured vs target, then one green line for the met axes. One component for every
// module that shows a variation take (DrillTake, TakeResult).
import { Fragment } from 'react';
import { exprLabelParts, type ExprCombo } from '../engine/drills/expr';
import { axisFeedback, type AxisVerdict } from '../engine/drills/axisGrade';

type Lang = 'he' | 'en';

/** "Staccato · crescendo from p": the parts joined by a middle dot; a Latin dynamic / term in its own isolate. */
export function ExprLabel({ c, lang, className = '' }: { c: ExprCombo; lang: Lang; className?: string }) {
  const parts = exprLabelParts(c, lang);
  return (
    <span className={`expr-combo ${className}`.trim()} data-expr-combo={c.length}>
      {parts.map((p, k) => (
        <Fragment key={k}>
          {k > 0 ? ' · ' : ''}
          {p.text.slice(0, p.text.length - (p.latin?.length ?? 0))}
          {p.latin ? <bdi>{p.latin}</bdi> : null}
        </Fragment>
      ))}
    </span>
  );
}

/** The take's axis lines: each missed axis (worst first, 2 shown), then the met ones in one green line. */
export function AxisLines({ axes, lang }: { axes: readonly AxisVerdict[]; lang: Lang }) {
  const fb = axisFeedback([...axes]);
  if (!fb.lines.length && !fb.met.length) return null;
  const metLine = fb.allMet ?? (fb.met.length ? { en: fb.met.map((v) => v.line.en).join(' '), he: fb.met.map((v) => v.line.he).join(' ') } : null);
  return (
    <div className="axis-lines" data-axis-lines={fb.lines.length}>
      {fb.lines.map((v) => (
        <p key={`${v.axis}:${v.value}`} className="axis-miss" dir="auto" data-axis={v.axis}>
          {v.line[lang]}
        </p>
      ))}
      {fb.more.length ? <p className="axis-more">{lang === 'he' ? `ועוד ${fb.more.length}` : `and ${fb.more.length} more`}</p> : null}
      {metLine ? (
        <p className="axis-met" dir="auto">
          {metLine[lang]}
        </p>
      ) : null}
      {fb.notMeasured.length ? <p className="axis-nm">{fb.notMeasured[0].line[lang]}</p> : null}
    </div>
  );
}
