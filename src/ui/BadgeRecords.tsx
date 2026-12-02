// SPEC-BADGES §4: the records strip, the only personal-records surface (owner P3). Synced data only; a row shows only
// when its value exists and is ≥ 1; with no rows there is no strip. Records are not badges: no card, no pip, no feed.

import type { ReactNode } from 'react';
import type { BadgeRecords as Records, Lang } from '../engine/badgeTypes';
import { stageLabel } from '../engine/levelLabel';
import { dateText } from '../engine/badgeText';

const T = {
  title: { en: 'Records', he: 'שיאים' },
  streak: { en: 'Longest streak', he: 'הרצף הארוך ביותר' },
  days: { en: '{n} days', he: '{n} ימים' },
  week: { en: 'Best week', he: 'השבוע הטוב ביותר' },
  hm: { en: '{h} h {m} min', he: '{h} ש׳ {m} דק׳' },
  fastest: { en: 'Fastest clean', he: 'הנקי המהיר ביותר' },
  kit: { en: 'Kit records', he: 'שיאים במערכת' },
  rush: { en: 'Rudiment Rush', he: 'מרוץ רודימנטים' },
  game: { en: 'Furthest game stage', he: 'השלב הרחוק במשחק' },
};
const N = ({ children }: { children: ReactNode }) => <bdi dir="ltr">{children}</bdi>;

export interface RecordRow {
  id: string;
  label: string;
  value: ReactNode;
}

export function recordRows(r: Records | undefined, lang: Lang, gameName: (g: string) => string = (g) => g): RecordRow[] {
  if (!r) return [];
  const rows: RecordRow[] = [];
  if (r.longestStreak && r.longestStreak.n >= 1)
    rows.push({ id: 'streak', label: T.streak[lang], value: <>{T.days[lang].split('{n}')[0]}<N>{r.longestStreak.n}</N>{T.days[lang].split('{n}')[1]} <small className="bdg-rec-date">{dateText(r.longestStreak.at, lang)}</small></> });
  if (r.bestWeek && r.bestWeek.ms >= 60000) {
    const min = Math.round(r.bestWeek.ms / 60000);
    const h = Math.floor(min / 60);
    const m = min % 60;
    const txt = T.hm[lang].replace('{h}', String(h)).replace('{m}', String(m));
    rows.push({ id: 'week', label: T.week[lang], value: <N>{txt}</N> });
  }
  const fast = r.fastest.filter((x) => x.bpm >= 1).slice(0, 3);
  if (fast.length)
    rows.push({
      id: 'fastest',
      label: T.fastest[lang],
      value: (
        <>
          {fast.map((x, i) => (
            <span key={x.item} className="bdg-rec-item">
              {i > 0 && ' · '}
              <span data-name="">{x.item}</span>: <N>{`♩${x.bpm}`}</N>
            </span>
          ))}
        </>
      ),
    });
  const kit = r.kit.filter((x) => x.bpm >= 1).slice(0, 2);
  if (kit.length || (r.rush ?? 0) >= 1)
    rows.push({
      id: 'kit',
      label: T.kit[lang],
      value: (
        <>
          {kit.map((x, i) => (
            <span key={x.label} className="bdg-rec-item">
              {i > 0 && ' · '}
              <span data-name="">{x.label}</span>: <N>{`♩${x.bpm}`}</N>
            </span>
          ))}
          {(r.rush ?? 0) >= 1 && (
            <span className="bdg-rec-item">
              {kit.length > 0 && ' · '}
              {T.rush[lang]}: <N>{`♩${r.rush}`}</N>
            </span>
          )}
        </>
      ),
    });
  if (r.game && r.game.stage >= 1)
    rows.push({ id: 'game', label: T.game[lang], value: <><span data-name="">{gameName(r.game.game)}</span>: {stageLabel(r.game.stage, lang)}</> });
  return rows;
}

/** The strip; `limit` = Profile's two-row line. */
export function RecordsStrip({ records, lang, limit, gameName }: { records: Records | undefined; lang: Lang; limit?: number; gameName?: (g: string) => string }) {
  const rows = recordRows(records, lang, gameName).slice(0, limit ?? 99);
  if (!rows.length) return null;
  return (
    <section className="set-card bdg-records" aria-label={T.title[lang]} data-records-strip>
      <h2 className="bdg-h">{T.title[lang]}</h2>
      <dl className="bdg-rec-list">
        {rows.map((r) => (
          <div key={r.id} className="bdg-rec" data-record={r.id}>
            <dt>{r.label}</dt>
            <dd>{r.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
