// "Round 2" / "Round 2 of 5" (inside one game run, D1; he סיבוב) inside `[data-round=n]` (G3).
import { roundLabel, type Lang } from '../engine/levelLabel';

export function RoundName({ n, of, lang }: { n: number; of?: number; lang: Lang }) {
  return <span data-round={n}>{roundLabel(n, lang, of)}</span>;
}
