// The level card, opened from the level on Repertoire's strip (RepFrame.tsx; owner-approved mockup 2026-12-24): the
// learner's Repertoire level in the tab's track, then one row per sub-area (Classical: Pieces and Études; Jazz: Standards)
// with its level and a bar of slots, one per piece the next level takes. The rows ARE the progress screen's area rows
// (AreaProgress AreaRowView: ar-row, LevelName, the bar); the data is repLadder's shelf (RepShelf repTabLevels), never a
// level of its own. What fills which slot (the shelf's picks) opens under each row. The legend is the kit's.

import { LineIcon } from './LineIcon';
import type { ReactNode } from 'react';
import type { CourseId } from '../engine/courses';
import type { Shelf } from '../engine/repLadder';
import { AreaRowView, SlotBar } from './AreaProgress';
import { SubName } from './AxisName';
import { Card, Legend, Swatch } from './kit';
import { InlineLevel, PieceCountLine } from './pieceNeed';
import { pieceNeedOf } from '../engine/repLadder';
import { levelLabel } from '../engine/levelLabel';
import { PlacedLevel } from './LevelName';
import type { RepSlot, RepSubRow } from './RepShelf';
import '../progress-levels.css';

type Lang = 'en' | 'he';

/** `done` is followed by the level it counts for (owner 2026-12-22: "counts for Level 2"). */
const SLOT_WORD: Record<RepSlot, { en: string; he: string }> = {
  done: { en: 'counts for', he: 'נספרת ל' },
  progress: { en: 'in progress', he: 'בעבודה' },
  missing: { en: 'still missing', he: 'עוד חסרה' },
};
const SLOT_COLOUR: Record<RepSlot, `var(--${string})`> = { done: 'var(--ok)', progress: 'var(--c2-acc)', missing: 'var(--line-strong)' };

/** The bar's words for a screen reader: "2 counts for Level 2, 1 in progress, 1 still missing". */
const slotsLabel = (slots: readonly RepSlot[], lang: Lang, target: number): string =>
  (['done', 'progress', 'missing'] as const)
    .map((m) => [m, slots.filter((x) => x === m).length] as const)
    .filter(([, n]) => n > 0)
    .map(([m, n]) => `${n} ${SLOT_WORD[m][lang]}${m === 'done' ? `${lang === 'he' ? '' : ' '}${levelLabel(target, lang)}` : ''}`)
    .join(', ');

/** Names of counting pieces shown under a bar, one a line; the rest fold as "+N". */
const NAMES_MAX = 2;
function Counted({ counted, lang }: { counted: RepSubRow['counted']; lang: Lang }) {
  if (!counted.length) return null;
  const extra = counted.length - NAMES_MAX;
  return (
    <span className="rl-names" data-rep-counted={counted.length}>
      {counted.slice(0, NAMES_MAX).map((c, i) => (
        <span key={c.id} className="rl-name">
          <Swatch color={SLOT_COLOUR.done} />
          <bdi>{c.title[lang]}</bdi>
          {i === NAMES_MAX - 1 && extra > 0 && <bdi dir="ltr">+{extra}</bdi>}
        </span>
      ))}
    </span>
  );
}

export function RepLevels({ course, lang, level, placed, subs, picks, track }: { course: CourseId; lang: Lang; level: number | null; /** Repertoire's placed level (RepShelf repTabLevels), above `level`. */ placed?: number; subs: readonly RepSubRow[]; /** The rows under a sub-area's row: what fills which slot (its shelf's picks). */ picks: (sub: RepSubRow['sub'], shelf: Shelf) => ReactNode; track: string }) {
  const he = lang === 'he';
  if (!subs.length) return null;
  const used = new Set(subs.flatMap((s) => s.slots));
  // the legend names the level the green slots count for; two rows working toward different levels share no number
  const targets = [...new Set(subs.flatMap((s) => (s.shelf && s.slots.includes('done') ? [s.shelf.target] : [])))];
  const toward = Math.min(...subs.flatMap((s) => (s.shelf ? [s.shelf.target] : [])), 8);
  const tunes = subs.every((s) => s.sub === 'standards');
  const doneWords = () => (
    <span data-rep-legend-counts={targets.length === 1 ? targets[0] : ''}>
      {he ? (tunes ? 'נספר ל' : 'נספרת ל') : 'counts for '}
      {targets.length === 1 ? <InlineLevel n={targets[0]} lang={lang} /> : he ? 'רמה הבאה' : 'the next level'}
    </span>
  );
  return (
    <Card
      className="rl-card"
      data-rep-levels={track}
      title={
        placed !== undefined ? (
          <PlacedLevel n={placed} lang={lang} />
        ) : level !== null ? (
          <span data-rep-you={level}>
            {he ? 'אתה ב' : 'You are at '}
            <InlineLevel n={level} lang={lang} />
          </span>
        ) : (
          // (before any level: where the learner is heading, never what is missing)
          <span data-rep-toward={toward}>
            {he ? 'בדרך ל' : 'On the way to '}
            <InlineLevel n={toward} lang={lang} />
          </span>
        )
      }
      caption={subs.filter((s) => s.holds && s.sub !== 'standards').length > 1 ? (he ? 'הנמוכה מבין יצירות ואטיודים' : 'The lower of Pieces and Études') : undefined}
    >
      <ul className="ar-list">
        {subs.map((s) => {
          const more = s.shelf && s.shelf.picks.length ? picks(s.sub, s.shelf) : null;
          const need = pieceNeedOf(s.shelf);
          return (
            <AreaRowView
              key={s.sub}
              data-rep-sub={s.sub}
              data-rep-sub-level={s.level ?? ''}
              name={
                <span className="axis-name">
                  <SubName sub={s.sub} lang={lang} />
                </span>
              }
              level={s.placed !== undefined ? null : s.level}
              course={course}
              lang={lang}
              noLevel={s.placed !== undefined ? <PlacedLevel n={s.placed} lang={lang} /> : ''}
              bar={
                s.shelf && (
                  <>
                    <SlotBar slots={s.slots} label={slotsLabel(s.slots, lang, s.shelf.target)} />
                    <Counted counted={s.counted} lang={lang} />
                  </>
                )
              }
              next={
                s.shelf ? (
                  <>
                    {need && <PieceCountLine need={need} lang={lang} area={s.sub} going={s.slots.includes('progress')} />}
                    {/* the compact expander's cue: the pieces that fill the row open under it */}
                    {more && (
                      <span className="ar-cnt rl-which">
                        {he ? 'אילו יצירות' : 'Which pieces'}
                        <LineIcon k="down" size={14} />
                      </span>
                    )}
                  </>
                ) : null
              }
              more={more}
            />
          );
        })}
      </ul>
      {used.size > 0 && (
        <Legend
          lang={lang}
          data-rep-levels-legend="1"
          items={(['done', 'progress', 'missing'] as const).filter((m) => used.has(m)).map((m) => ({ id: m, mark: <Swatch color={SLOT_COLOUR[m]} />, label: m === 'done' ? doneWords() : SLOT_WORD[m][lang] }))}
        />
      )}
    </Card>
  );
}
