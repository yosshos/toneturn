// "Stage 3" / "Stage 3 of 12" (a position in material, D1) inside `[data-stage=n]` (G3).
import { stageLabel, type Lang } from '../engine/levelLabel';

export function StageName({ n, of, lang }: { n: number; of?: number; lang: Lang }) {
  return <span data-stage={n}>{stageLabel(n, lang, of)}</span>;
}
