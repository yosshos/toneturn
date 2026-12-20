// "Then vs. now" for vocal takes. (Spec S's old daily planner card left with engine/workout.ts: Today's one planner is
// the daily plan, src/ui/dailyPlan.ts.)

import { useEffect, useState } from 'react';
import { STRINGS, type Strings } from '../i18n/strings';
import { getTakeAudio, listTakes, thenAndNowOf, type RecTake } from '../storage/recordings';
import { localDayOf } from '../engine/localDay';

/** Vocal technique: the first and latest kept take of each exercise, side by side (from My recordings since 0.99). */
export function ThenAndNow({ t, refresh }: { t: Strings; refresh: number }) {
  const [rows, setRows] = useState<{ item: string; then: RecTake; now: RecTake }[]>([]);
  const [urls, setUrls] = useState<{ then: string; now: string }[]>([]);
  useEffect(() => {
    let live = true;
    const made: string[] = [];
    void listTakes({ kind: 'vocal' }).then(async (all) => {
      const pairs = thenAndNowOf(all);
      const us = await Promise.all(
        pairs.map(async (p) => {
          const [a, b] = await Promise.all([getTakeAudio(p.then.id), getTakeAudio(p.now.id)]);
          const u = { then: a ? URL.createObjectURL(a) : '', now: b ? URL.createObjectURL(b) : '' };
          made.push(u.then, u.now);
          return u;
        }),
      );
      if (!live) return;
      setRows(pairs);
      setUrls(us);
    });
    return () => {
      live = false;
      made.filter(Boolean).forEach((u) => URL.revokeObjectURL(u));
    };
  }, [refresh]);
  const day = (iso: string) => localDayOf(iso);
  if (!rows.length) return <p className="field-hint">{t.thenNowEmpty}</p>;
  return (
    <ul className="then-now">
      {rows.map((r, i) => (
        <li key={r.item}>
          <b>{typeof r.now.title === 'string' ? r.now.title : r.now.title[t === STRINGS.en ? 'en' : 'he']}</b>
          <div>
            <small>
              <bdi dir="ltr">{day(r.then.at)}</bdi> · <bdi dir="ltr">{Math.round((r.then.result?.score ?? 0) * 100)}%</bdi>
            </small>
            <audio controls src={urls[i]?.then} />
          </div>
          <div>
            <small>
              <bdi dir="ltr">{day(r.now.at)}</bdi> · <bdi dir="ltr">{Math.round((r.now.result?.score ?? 0) * 100)}%</bdi>
            </small>
            <audio controls src={urls[i]?.now} />
          </div>
        </li>
      ))}
    </ul>
  );
}
