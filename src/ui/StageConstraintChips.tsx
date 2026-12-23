// B11 (docs/REVIEW-IMPROV-LADDER-2026-12-13.md §5.3, owner 2026-12-13): an improvisation round's constraints.
// The entry names them under the stage's own rules ("This round:" and a chip each); the debrief names each with its
// result after the legend (trial, not graded): kept with its count, or what was measured and the target, never a zero.
// Shown until the 2027-01-08 review; they never change the take's result.
import { CONSTRAINT_LEGEND, constraintName, constraintShown, type StageGoal, type StageMeasure } from '../engine/improv/stageMeasure';
import { STEP_OFF_LEGEND } from '../engine/stepLine';
import { RULE_CARDS } from '../engine/ruleCards';
import { Row, Rows } from './kit';

/** A rule's one-line how; a duty's says its own N (the lick card's text is written for 4 bars). */
const howOf = (c: { card: string; every?: number | 'chord' }, lang: 'en' | 'he'): string | undefined => {
  const h = RULE_CARDS[c.card]?.how[lang];
  return h && c.card === 'lick-every-4' && typeof c.every === 'number' ? h.replace(/\b4\b/, String(c.every)) : h;
};
/** The extra rules (a trial, never graded) as the take screen's rules sheet lists them, each with its one-line how. */
export function StageConstraintEntry({ g, lang, end }: { g: StageGoal; lang: 'en' | 'he'; /** A row's end slot by its card (its Example button). */ end?: (card: string) => import('react').ReactNode }) {
  const off = g.stepOff ?? [];
  if (!g.constraints?.length && !off.length) return null;
  return (
    <div className="round-rules" data-round-rules={g.constraints?.length ?? 0}>
      <small className="round-rules-label">{CONSTRAINT_LEGEND[lang]}</small>
      <Rows label={CONSTRAINT_LEGEND[lang]}>
        {(g.constraints ?? []).map((c) => (
          <Row
            key={c.id}
            data-round-rule={c.id}
            name={constraintName(c)[lang]}
            hint={howOf(c, lang)}
            end={end?.(c.card)}
          />
        ))}
        {/* SPEC-VARIATION-STEPS §6: a rule the step-down took off for now, struck through, with its legend */}
        {off.map((c) => (
          <Row key={`off-${c.id}`} data-round-off={c.id} name={<s>{constraintName(c)[lang]}</s>} />
        ))}
      </Rows>
      {off.length ? (
        <small className="round-rules-legend" data-round-off-legend="1">
          <s aria-hidden="true">{lang === 'he' ? 'אבג' : 'abc'}</s> {STEP_OFF_LEGEND[lang]}
        </small>
      ) : null}
    </div>
  );
}

export function StageConstraintChips({ m, g, bpm, lang }: { m: StageMeasure; g: StageGoal; bpm?: number; lang: 'en' | 'he' }) {
  const lines = constraintShown(m, g, bpm);
  if (!lines.length) return null;
  return (
    <p className="drill-rh stage-chips stage-shadow stage-cons" data-stage-cons={lines.filter((l) => l.kept).length}>
      <small className="stage-shadow-legend">{CONSTRAINT_LEGEND[lang]}: </small>
      {lines.map((l) => (
        <span key={l.id} className={`sh-line ${l.kept ? 'ok' : 'trial'}`} data-con={l.id} data-con-kept={l.kept ? '1' : '0'}>
          {l[lang]}
        </span>
      ))}
    </p>
  );
}
