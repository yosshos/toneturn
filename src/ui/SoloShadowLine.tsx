// SPEC-SOLO-PIANO §5.5 (owner Q6: SHADOW until the 2027-01-08 review): the debrief's one line of the two-role independence
// check — the first measure that missed, with what was measured, the aim and what to do, or the clean line — under the
// trial legend (measured and shown, never changes the result). The stage shadow's paragraph style (StageShadowChips).
import { SHADOW_LEGEND } from '../engine/improv/stageMeasure';
import { soloLine } from '../engine/drills/independence';
import type { SoloReading } from '../engine/soloEvidence';

export function SoloShadowLine({ r, lang }: { r: SoloReading; lang: 'en' | 'he' }) {
  const line = soloLine(r.ind, r.sh);
  if (!line) return null;
  return (
    <p className="drill-rh stage-chips stage-shadow" data-solo-shadow={line.id}>
      <small className="stage-shadow-legend">{SHADOW_LEGEND[lang]} </small>
      <span className={line.id === 'clean' ? 'ok' : 'trial sh-line'}>{line[lang]}</span>
    </p>
  );
}
