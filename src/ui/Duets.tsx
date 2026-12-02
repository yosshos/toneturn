// Duet streaks (SPEC-SOCIAL v2 §3.6, C6): a day counts when both partners' own streaks are alive on it — a rest day,
// a freeze, a repair or a fermata keeps the duet; it breaks only on a day one partner's own streak broke. Label
// "{n} days kept together", hidden at 0. Shown at the top of Community → Friends: up to five duets with today's status
// for both, invites to accept, a nudge ("Our duet is waiting") when the partner has not practised yet.

import { Icon } from './icons';
import { useCallback, useEffect, useState } from 'react';
import { duetAction, listDuets, nudge, type DuetRow, type FriendRow } from '../cloud/social';

const TX = {
  en: { title: 'Duet streaks', hint: 'A day counts when both your streaks are alive, rest days included.', start: 'Start a duet', pick: 'Choose a friend', invite: 'Invite', accept: 'Accept', waiting: 'Invited, waiting', nudge: 'Our duet is waiting', nudged: 'Reminder sent', end: 'End duet', endQ: 'End the duet with', both: 'Both practised today', you: 'You practised, waiting for them', them: 'They practised, your turn', none: 'Nobody yet today', kept: 'Kept today', days: '{n} days kept together', day1: '1 day kept together', best: 'best {n}', max: 'Up to 5 duets', invitedYou: 'invited you', error: 'Could not do that right now.' },
  he: { title: 'רצף בזוגות', hint: 'יום נספר כששני הרצפים שלכם חיים, כולל ימי מנוחה.', start: 'להתחיל רצף זוגי', pick: 'בחירת חבר', invite: 'להזמין', accept: 'לאשר', waiting: 'נשלחה הזמנה, ממתינים', nudge: 'הרצף הזוגי שלנו מחכה', nudged: 'התזכורת נשלחה', end: 'לסיים', endQ: 'לסיים את הרצף עם', both: 'שניכם התאמנתם היום', you: 'התאמנתם, מחכים לשותפים', them: 'השותפים התאמנו, תורכם', none: 'עוד אף אחד היום', kept: 'נשמר היום', days: '{n} ימים שמרתם יחד', day1: 'יום אחד שמרתם יחד', best: 'שיא {n}', max: 'עד 5 רצפים', invitedYou: 'הזמינו אתכם', error: 'לא ניתן כרגע.' },
};
/** "{n} days kept together" (n ≥ 2), the singular at 1, '' at 0 (hidden). */
export const keptLabel = (n: number, lang: 'en' | 'he') => (n <= 0 ? '' : n === 1 ? TX[lang].day1 : TX[lang].days.replace('{n}', String(n)));

export function DuetsStrip({ lang, friends }: { lang: 'en' | 'he'; friends: FriendRow[] }) {
  const tx = TX[lang];
  const [duets, setDuets] = useState<DuetRow[] | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [pick, setPick] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [nudged, setNudged] = useState<Record<string, boolean>>({});
  const load = useCallback(async () => {
    try {
      setDuets(await listDuets());
    } catch {
      setDuets([]);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);
  const act = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setMsg(null);
    try {
      await fn();
      await load();
    } catch {
      setMsg(tx.error);
    } finally {
      setBusy(false);
    }
  };
  if (!duets) return null;
  const live = duets.filter((d) => !d.expired);
  const inDuet = new Set(live.map((d) => d.friend));
  const free = friends.filter((f) => f.relation === 'friend' && !inDuet.has(f.user_id));
  if (!live.length && !free.length) return null;
  const state = (d: DuetRow) => (d.kept_today ? 'kept' : d.me_today && d.them_today ? 'both' : d.me_today ? 'you' : d.them_today ? 'them' : 'none');
  const cur = live.find((d) => d.friend === open) ?? null;
  return (
    <section className="set-card duets" data-duets="1">
      <div className="duets-head">
        <h2>{tx.title}</h2>
        <small className="field-hint">{tx.hint}</small>
      </div>
      {live.length > 0 && (
        <ul className="duet-row">
          {live.map((d) => {
            const st = state(d);
            return (
              <li key={d.friend}>
                <button className={`duet ${d.status} st-${st} ${open === d.friend ? 'on' : ''}`} onClick={() => setOpen(open === d.friend ? null : d.friend)} data-duet={d.status} aria-label={`${d.name}: ${d.status === 'active' ? [keptLabel(d.streak, lang), tx[st]].filter(Boolean).join(', ') : d.invited_by_me ? tx.waiting : tx.invitedYou}`}>
                  <span className="duet-marks" aria-hidden="true">
                    <i className={d.me_today ? 'lit' : ''} />
                    <i className={d.them_today ? 'lit' : ''} />
                  </span>
                  <b dir="ltr">{d.status === 'active' ? (d.streak > 0 ? d.streak : '') : '…'}</b>
                  <small dir="auto">{d.name}</small>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {cur && (
        <div className="duet-card" data-duet-card={cur.friend}>
          {cur.status === 'pending' ? (
            cur.invited_by_me ? (
              <p className="field-hint">{tx.waiting}</p>
            ) : (
              <button className="btn" disabled={busy} onClick={() => void act(() => duetAction(cur.friend, 'accept'))} data-duet-accept="1">
                {tx.accept}
              </button>
            )
          ) : (
            <>
              <p>
                {[tx[state(cur)], keptLabel(cur.streak, lang)].filter(Boolean).join(' · ')}
                {cur.best > cur.streak ? <small> ({tx.best.replace('{n}', String(cur.best))})</small> : null}
              </p>
              {!cur.them_today && (
                <button
                  className="btn ghost small"
                  disabled={busy || nudged[cur.friend]}
                  onClick={() =>
                    void (async () => {
                      const r = await nudge(cur.friend, 'duet');
                      setNudged({ ...nudged, [cur.friend]: r === 'ok' || r === 'done' });
                      if (r === 'error' || r === 'off') setMsg(tx.error);
                    })()
                  }
                  data-duet-nudge="1"
                >
                  <Icon k="bell" size={14} /> {nudged[cur.friend] ? tx.nudged : tx.nudge}
                </button>
              )}
            </>
          )}
          <button className="btn ghost small" disabled={busy} onClick={() => confirm(`${tx.endQ} ${cur.name}?`) && void act(() => duetAction(cur.friend, 'end').then(() => setOpen(null)))}>
            {tx.end}
          </button>
        </div>
      )}
      {free.length > 0 && live.length < 5 && (
        <div className="duet-start">
          <select value={pick} onChange={(e) => setPick(e.target.value)} aria-label={tx.pick} data-duet-pick="1">
            <option value="">{tx.start}…</option>
            {free.map((f) => (
              <option key={f.user_id} value={f.user_id}>
                {f.name}
              </option>
            ))}
          </select>
          <button className="btn small" disabled={!pick || busy} onClick={() => void act(() => duetAction(pick, 'invite').then(() => setPick('')))} data-duet-invite="1">
            {tx.invite}
          </button>
        </div>
      )}
      {live.length >= 5 && <small className="field-hint">{tx.max}</small>}
      {msg && <small className="field-hint ch-err">{msg}</small>}
    </section>
  );
}
