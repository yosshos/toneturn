// An un-numbered (or composite) LEVEL_WORDS phrase — "Piano · course level", "Does not change your level", "Find my
// level", "To Level 3: 3 of the 5 areas needed are there" — inside `<span data-level-word="<key>">` (§2.5, G3: the
// guard accepts a text node equal to the rendered value of that key).

import { lw, type Lang, type LevelWordKey } from '../engine/levelLabel';

export function LevelText({ k, lang, vars, className }: { k: LevelWordKey; lang: Lang; vars?: Record<string, string | number>; className?: string }) {
  return (
    <span className={className} data-level-word={k}>
      {lw(k, lang, vars)}
    </span>
  );
}
