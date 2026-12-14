// B2 / B3 / B6 (docs/REVIEW-IMPROV-LADDER-2026-12-13.md): the debrief lines of an improvisation stage's SHADOW measures (density,
// eighths, gap, bars, swing, colour coverage). A short paragraph: the legend (trial, not graded), then each of the two worst misses on its own
// line (measured, then target; the first with its fix), or "all met". A miss is a neutral trial mark, never a result; shown
// until the 2027-01-08 review.
import { SHADOW_LEGEND, SHADOW_MET, shadowShown, type StageGoal, type StageMeasure } from '../engine/improv/stageMeasure';

export function StageShadowChips({ m, g, bpm, lang }: { m: StageMeasure; g: StageGoal; bpm: number; lang: 'en' | 'he' }) {
  const shown = shadowShown(m, bpm);
  if (!shown) return null;
  return (
    <p className="drill-rh stage-chips stage-shadow" data-stage-shadow={g.code}>
      <small className="stage-shadow-legend">{SHADOW_LEGEND[lang]} </small>
      {shown.met && (
        <span className="ok" data-shadow-met>
          {SHADOW_MET[lang]}
        </span>
      )}
      {shown.lines.map((c) => (
        <span key={c.id} className="trial sh-line" data-shadow-chip={c.id}>
          {c[lang]}
        </span>
      ))}
    </p>
  );
}
