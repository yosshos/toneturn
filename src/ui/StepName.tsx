// "Step 4" / "Unit 3 · step 4" (a numbered step of a path unit, D1; he צעד) inside `[data-step=n]` (G3).
import { stepLabel, unitStepLabel, type Lang } from '../engine/levelLabel';

export function StepName({ n, unit, lang }: { n: number; unit?: number; lang: Lang }) {
  return <span data-step={n}>{unit === undefined ? stepLabel(n, lang) : unitStepLabel(unit, n, lang)}</span>;
}
