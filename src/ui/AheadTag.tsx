// "from Level 6" / "מרמה 6" (owner 2026-12-14): the one mark every list of sub-areas puts on a sub-area the learner's next
// level does not need yet (engine/subAreas.ts aheadOf). The number sits in its own <bdi>, the words in the level renderer
// (guard G3). Its legend entry: AheadLegend (the skill map's BarLegend, the By topic tree's TreeLegend).

import { LEVEL_WORDS, type Lang } from '../engine/levelLabel';
import '../level-bar.css';

export function AheadTag({ first, lang }: { first: number; lang: Lang }) {
  const [pre, post] = LEVEL_WORDS.fromLevel[lang].split('{n}');
  return (
    <span className="ahead-tag" data-level-word="fromLevel" data-ahead-first={first}>
      {pre}
      <bdi dir="ltr">{first}</bdi>
      {post}
    </span>
  );
}

/** The legend entry: the tag on a sample level and what it means. */
export function AheadLegend({ lang }: { lang: Lang }) {
  return (
    <span className="ahead-legend" data-ahead-legend="1">
      <AheadTag first={6} lang={lang} />
      <span data-level-word="aheadLegend">{LEVEL_WORDS.aheadLegend[lang]}</span>
    </span>
  );
}
