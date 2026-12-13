// B2 / B3 (docs/REVIEW-IMPROV-LADDER-2026-12-13.md): the debrief line of an improvisation stage's SHADOW measures (density,
// eighths, gap, bars, swing). One short paragraph: the legend first (trial, not graded), the two worst misses as chips (value
// against the level's target), then the fix for the worst; "all met" when none missed. A miss is a neutral trial mark,
// never a result; shown until the 2027-01-08 review.
import { SHADOW_LEGEND, SHADOW_MET, shadowShown, type StageGoal, type StageMeasure } from '../engine/improv/stageMeasure';

export function StageShadowChips({ m, g, bpm, lang }: { m: StageMeasure; g: StageGoal; bpm: number; lang: 'en' | 'he' }) {
  const shown = shadowShown(m, bpm);
  if (!shown) return null;
  return (
    <p className="drill-rh stage-chips stage-shadow" data-stage-shadow={g.code}>
      <small className="stage-shadow-legend">{SHADOW_LEGEND[lang]} </small>
      {shown.met && <span className="ok" data-shadow-met>{SHADOW_MET[lang]}</span>}
      {shown.chips.map((c, k) => (
        <span key={c.id} className={c.ok ? 'ok' : 'trial'} data-shadow-chip={c.id} data-chip-ok={c.ok ? '1' : '0'}>
          {k > 0 ? ' · ' : ''}
          {c[lang]}
        </span>
      ))}
      {shown.fix && <small className="stage-shadow-why" data-shadow-why> — {shown.fix[lang]}</small>}
    </p>
  );
}
