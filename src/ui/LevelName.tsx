// The level renderer (docs/SPEC-PROGRESS-MODEL.md §2.5): "First steps" / "Level n" inside `[data-level=n]`, the only
// element a numbered level word may sit in (G3). `placed` renders "Placed: Level n" (a hollow marker's words, never a
// level reached); `form` renders "Current form: Level n" (detail views only).

import { formLabel, levelLabel, placedByLabel, placedLabel, type Lang } from '../engine/levelLabel';

export function LevelName({ n, lang, kind = 'level', className }: { n: number; lang: Lang; kind?: 'level' | 'placed' | 'placed-by' | 'form'; className?: string }) {
  const text = kind === 'placed-by' ? placedByLabel(n, lang) : kind === 'placed' ? placedLabel(n, lang) : kind === 'form' ? formLabel(n, lang) : levelLabel(n, lang);
  return (
    <span className={`level-name ${n <= 0 ? 'first' : ''} ${className ?? ''}`.trim()} data-level={Math.max(0, n)} data-level-kind={kind === 'level' ? undefined : kind}>
      {text}
    </span>
  );
}

/** Owner 2026-12-22: an area's level as the level test placed it — the Path's hollow marker with "Level n, placed by the
 *  test"; its legend is LEVEL_WORDS.placedLegend (LevelBar BarLegend, the Path's section header). */
export function PlacedLevel({ n, lang }: { n: number; lang: Lang }) {
  return (
    <span className="lv-marker hollow lv-placed-by" data-placed-level={n}>
      <LevelName n={n} lang={lang} kind="placed-by" />
    </span>
  );
}
