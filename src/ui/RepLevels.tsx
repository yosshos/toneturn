// A Repertoire tab's level header and sub-area rows (owner 2026-12-20; they replace the long "Toward Level N" lines): the
// learner's Repertoire level in the tab's track, then one row per sub-area (Classical: Pieces and Études; Jazz: Standards)
// with its level and a bar of slots, one per piece the next level takes. The rows ARE the progress screen's area rows
// (AreaProgress AreaRowView: ar-row, LevelName, the bar); the data is repLadder's shelf (RepShelf repTabLevels), never a
// level of its own. What fills which slot (the shelf's picks) opens under each row. The legend is the kit's.

import { LineIcon } from './LineIcon';
import type { ReactNode } from 'react';
import type { CourseId } from '../engine/courses';
import type { Shelf } from '../engine/repLadder';
import { AreaRowView, SlotBar } from './AreaProgress';
import { AxisName, SubName } from './AxisName';
import { Card, Legend, Swatch } from './kit';
import { LevelName } from './LevelName';
import { LevelText } from './LevelText';
import type { RepSlot, RepSubRow } from './RepShelf';
import '../progress-levels.css';

type Lang = 'en' | 'he';

const SLOT_WORD: Record<RepSlot, { en: string; he: string }> = {
  done: { en: 'learned, counts', he: 'נלמדה ונספרת' },
  progress: { en: 'in progress', he: 'בעבודה' },
  missing: { en: 'still missing', he: 'עוד חסרה' },
};
const SLOT_COLOUR: Record<RepSlot, `var(--${string})`> = { done: 'var(--ok)', progress: 'var(--c2-acc)', missing: 'var(--line-strong)' };

/** The bar's words for a screen reader: "2 learned, 1 in progress, 1 missing". */
const slotsLabel = (slots: readonly RepSlot[], lang: Lang): string =>
  (['done', 'progress', 'missing'] as const)
    .map((m) => [m, slots.filter((x) => x === m).length] as const)
    .filter(([, n]) => n > 0)
    .map(([m, n]) => `${n} ${SLOT_WORD[m][lang]}`)
    .join(', ');

export function RepLevels({ course, lang, level, subs, picks, track }: { course: CourseId; lang: Lang; level: number | null; subs: readonly RepSubRow[]; /** The rows under a sub-area's row: what fills which slot (its shelf's picks). */ picks: (sub: RepSubRow['sub'], shelf: Shelf) => ReactNode; track: string }) {
  const he = lang === 'he';
  if (!subs.length) return null;
  const used = new Set(subs.flatMap((s) => s.slots));
  return (
    <Card
      className="rl-card"
      data-rep-levels={track}
      title={
        <span className="ar-head">
          <AxisName course={course} axis="repertoire" />
          {level !== null ? <LevelName n={level} lang={lang} /> : <span className="ar-state">{he ? 'עוד אין רמה' : 'No level yet'}</span>}
        </span>
      }
    >
      <ul className="ar-list">
        {subs.map((s) => {
          const more = s.shelf && s.shelf.picks.length ? picks(s.sub, s.shelf) : null;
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
              level={s.level}
              course={course}
              lang={lang}
              noLevel={he ? 'עוד אין רמה' : 'No level yet'}
              bar={<SlotBar slots={s.slots} label={slotsLabel(s.slots, lang)} />}
              next={
                s.shelf ? (
                  <>
                    <LevelText k="nextLevel" lang={lang} vars={{ n: s.shelf.target }} />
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
          items={(['done', 'progress', 'missing'] as const).filter((m) => used.has(m)).map((m) => ({ id: m, mark: <Swatch color={SLOT_COLOUR[m]} />, label: SLOT_WORD[m][lang] }))}
        />
      )}
    </Card>
  );
}
