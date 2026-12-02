// A game tier shown as its Stage (docs/SPEC-PROGRESS-MODEL.md §6.17, §8.9, A-BADGES: Stage = tier index + 1, pp =
// Stage 1). The stored tier keys stay pp … ff (saves, boards, seeds); no screen shows them (G4). `word`: "Stage 3" /
// "שלב 3"; otherwise the bare numeral beside a "Stage" label. Always inside `[data-stage]` (G3).
import { TIERS } from '../engine/gameTiers';
import { stageLabel, type Lang } from '../engine/levelLabel';

/** The Stage number of a tier key (1–6), or null for an unknown key. */
export const stageOfTier = (tier: string | null | undefined): number | null => {
  const i = tier ? (TIERS as readonly string[]).indexOf(tier) : -1;
  return i < 0 ? null : i + 1;
};
/** "Stage 3" / "שלב 3" as plain text (an aria-label, a share line); the key itself when it is not a tier. */
export const tierStageText = (tier: string | null | undefined, lang: Lang): string => {
  const n = stageOfTier(tier);
  return n === null ? (tier ?? '') : stageLabel(n, lang);
};

export function TierStage({ tier, lang, word = false }: { tier: string | null | undefined; lang: Lang; word?: boolean }) {
  const n = stageOfTier(tier);
  if (n === null) return <span className="stage">{tier ?? ''}</span>;
  return (
    <span className="stage" data-stage={n} title={stageLabel(n, lang)}>
      {word ? stageLabel(n, lang) : <bdi dir="ltr">{n}</bdi>}
    </span>
  );
}
