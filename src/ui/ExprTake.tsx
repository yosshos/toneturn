// SPEC-VARIATIONS v2 §5 (mockup docs/mock-variation-axes.html): a combination take's one-line label (the header
// subtitle, accent colour, each Latin term in its own <bdi>, never a list in one isolate) and its feedback — one line per
// missed axis, worst first (at most 2), measured vs target, then one green line for the met axes. One component for every
// module that shows a variation take (DrillTake, TakeResult).
import { Fragment, useState } from 'react';
import { exprLabelParts, type ExprCombo } from '../engine/drills/expr';
import { axisFeedback, type AxisVerdict } from '../engine/drills/axisGrade';
import { STEP_OFF_LEGEND } from '../engine/stepLine';
import { Tap } from './kit';

type Lang = 'he' | 'en';

/** "Staccato · crescendo from p": the parts joined by a middle dot; a Latin dynamic / term in its own isolate. */
export function ExprLabel({ c, lang, className = '', off = [] }: { c: ExprCombo; lang: Lang; className?: string; off?: ExprCombo }) {
  const parts = exprLabelParts(c, lang);
  const offParts = off.length ? exprLabelParts(off, lang) : [];
  const part = (p: (typeof parts)[number]) => (
    <>
      {p.text.slice(0, p.text.length - (p.latin?.length ?? 0))}
      {p.latin ? <bdi>{p.latin}</bdi> : null}
    </>
  );
  return (
    <span className={`expr-combo ${className}`.trim()} data-expr-combo={c.length}>
      {parts.map((p, k) => (
        <Fragment key={k}>
          {k > 0 ? ' · ' : ''}
          {part(p)}
        </Fragment>
      ))}
      {/* SPEC-VARIATION-STEPS §6: the axis a step-down took off for now, struck through, with its legend */}
      {offParts.map((p, k) => (
        <Fragment key={`off-${k}`}>
          {parts.length || k > 0 ? ' · ' : ''}
          <s className="expr-off" data-expr-off="1">
            {part(p)}
          </s>
        </Fragment>
      ))}
      {offParts.length ? (
        <small className="expr-off-legend" data-expr-off-legend="1">
          <s aria-hidden="true">{lang === 'he' ? 'אבג' : 'abc'}</s> {STEP_OFF_LEGEND[lang]}
        </small>
      ) : null}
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
        <MissLine key={`${v.axis}:${v.value}`} v={v} lang={lang} />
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

/** The "Why?" behind a missed axis: what the axis asks of the hands, in one line (owner: compact feedback, a Why? expander). */
const WHY: Record<AxisVerdict['axis'], { en: string; he: string }> = {
  loud: { en: 'One level all the way: every note in the same band, the accents aside.', he: 'עוצמה אחת לאורך כל הדרך: כל צליל באותו טווח, מלבד ההטעמות.' },
  'loud-shape': { en: 'Each note a little louder (or softer) than the one before, from the start level to the peak.', he: 'כל צליל קצת חזק (או חלש) יותר מהקודם, מעוצמת ההתחלה עד השיא.' },
  accent: { en: 'The accented notes stand out over their neighbours; the rest stay level.', he: 'הצלילים המוטעמים בולטים מעל שכניהם; השאר נשארים שווים.' },
  balance: { en: 'One hand sings over the other in every bar.', he: 'יד אחת שרה מעל השנייה בכל תיבה.' },
  artic: { en: 'Short notes leave a gap before the next one; joined notes leave none.', he: 'צלילים קצרים משאירים רווח לפני הבא; צלילים מחוברים לא משאירים.' },
  'artic-shape': { en: 'The note lengths change gradually along the line.', he: 'אורכי הצלילים משתנים בהדרגה לאורך הקו.' },
  pedal: { en: 'The pedal changes with each harmony, never blurring two.', he: 'הפדל מתחלף עם כל הרמוניה, ולא מערבב שתיים.' },
  swing: { en: 'The long-short 8ths at the asked ratio, every beat.', he: 'שמיניות ארוכה־קצרה ביחס שהתבקש, בכל פעמה.' },
  click: { en: 'The beat keeps its place where the click is silent.', he: 'הפעמה נשארת במקומה גם כשהקליק שותק.' },
  place: { en: 'Every beat note sits the same small step off your own beat, the click steady.', he: 'כל צליל על הפעמה יושב באותו הפרש קטן מהפעמה שלכם, והקליק יציב.' },
  slow: { en: 'At a slow tempo, each note still lands on its beat.', he: 'גם בטמפו איטי, כל צליל נוחת על הפעמה שלו.' },
};
function MissLine({ v, lang }: { v: AxisVerdict; lang: Lang }) {
  const [open, setOpen] = useState(false);
  return (
    <p className="axis-miss" dir="auto" data-axis={v.axis}>
      <span>{v.line[lang]}</span>
      <Tap className="axis-why-btn" aria-expanded={open} onClick={() => setOpen((x) => !x)}>
        {lang === 'he' ? 'למה?' : 'Why?'}
      </Tap>
      {open ? <span className="axis-why">{WHY[v.axis][lang]}</span> : null}
    </p>
  );
}
