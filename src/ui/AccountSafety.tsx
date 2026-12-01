// Settings → Account: "Download my data" (this device AND the server), "Contact support" (SPEC-SOCIAL §2.6, no email
// shown or sent), the legal pages, and "Delete account" with a typed confirmation (closed-beta safety floor, owner
// 2026-12-01). Signed out, the last card becomes "Erase this device".
import { useEffect, useState } from 'react';
import { applySupportYear, closeSupport, deleteAccountEverywhere, exportServerData, openSupport, sendSupport, type SupportKind, type SupportRow } from '../cloud/account';
import { cloudConfigured, currentUser, onAuthChange } from '../cloud/cloud';
import { isCapped } from '../engine/privacy';
import { birthYears, DELETE_WORD, deleteConfirmed } from '../engine/safety';
import { loadTraces } from '../storage/takeTraces';
import type { Settings } from '../storage/progress';
import { Icon } from './icons';
import { LegalLinks } from './Legal';
import { store } from './services';
import '../safety.css';

type Lang = 'en' | 'he';

export const ACCOUNT_TEXT = {
  en: {
    download: 'Download my data (JSON)',
    downloadHint: 'One file with what this device keeps and, when signed in, what the server keeps about you.',
    downloading: 'Preparing…',
    serverMissing: 'The server part is not available yet. The file holds this device’s data.',
    support: 'Contact support',
    supportHint: 'Send a short request to the app’s operator. No email address is shown or sent.',
    kinds: { 'birth-year': 'My birth year is wrong', account: 'Account', other: 'Other' } as Record<SupportKind, string>,
    year: 'The correct year',
    note: 'Note (optional, up to 500 characters)',
    noNote: 'Young players and players without a birth year send the reason only.',
    send: 'Send',
    sent: 'Sent. The operator reviews requests in the app.',
    tooMany: 'Three requests a day at most. Try again tomorrow.',
    supportOff: 'Support requests are not available on the server yet.',
    failed: 'Could not send. Try again later.',
    legal: 'Privacy, terms and children',
    deleteTitle: 'Delete account',
    deleteHint: 'Deletes your account and everything the server keeps about you: progress, results, friends, classes, shared licks and their recordings, your profile and photo. Then this device is erased. This cannot be undone.',
    eraseTitle: 'Erase this device',
    eraseHint: 'Erases everything this app keeps on this device: settings, progress, recordings and takes. This cannot be undone.',
    typeToConfirm: `Type ${DELETE_WORD} to confirm`,
    deleteGo: 'Delete my account',
    eraseGo: 'Erase this device',
    working: 'Deleting…',
    cancel: 'Cancel',
    deleteUnavailable: 'Account deletion is not available on the server yet. Nothing was deleted.',
    deleteSignin: 'Sign in again, then try once more. Nothing was deleted.',
    deleteFailed: 'The server could not delete the account. Nothing on this device was erased. Try again later.',
  },
  he: {
    download: 'להוריד את הנתונים שלי (JSON)',
    downloadHint: 'קובץ אחד עם מה שהמכשיר שומר, וכשאתם מחוברים, גם מה שהשרת שומר עליכם.',
    downloading: 'מכין…',
    serverMissing: 'החלק מהשרת עוד לא זמין. הקובץ כולל את הנתונים מהמכשיר.',
    support: 'פנייה לתמיכה',
    supportHint: 'שליחת בקשה קצרה למפעיל האפליקציה. שום כתובת אימייל לא מוצגת ולא נשלחת.',
    kinds: { 'birth-year': 'שנת הלידה שלי שגויה', account: 'חשבון', other: 'אחר' } as Record<SupportKind, string>,
    year: 'השנה הנכונה',
    note: 'הערה (לא חובה, עד 500 תווים)',
    noNote: 'שחקנים צעירים ושחקנים בלי שנת לידה שולחים רק את הסיבה.',
    send: 'לשלוח',
    sent: 'נשלח. המפעיל בודק את הפניות באפליקציה.',
    tooMany: 'עד שלוש פניות ביום. נסו שוב מחר.',
    supportOff: 'פניות לתמיכה עוד לא זמינות בשרת.',
    failed: 'השליחה לא הצליחה. נסו שוב מאוחר יותר.',
    legal: 'פרטיות, תנאים וילדים',
    deleteTitle: 'מחיקת החשבון',
    deleteHint: 'מוחקת את החשבון וכל מה שהשרת שומר עליכם: התקדמות, תוצאות, חברים, כיתות, ליקים ששיתפתם וההקלטות שלהם, הפרופיל והתמונה. אחר כך הנתונים במכשיר נמחקים. אי אפשר לבטל.',
    eraseTitle: 'מחיקת הנתונים במכשיר',
    eraseHint: 'מוחקת את כל מה שהאפליקציה שומרת במכשיר הזה: הגדרות, התקדמות, הקלטות וביצועים. אי אפשר לבטל.',
    typeToConfirm: `הקלידו ${DELETE_WORD} לאישור`,
    deleteGo: 'למחוק את החשבון שלי',
    eraseGo: 'למחוק את הנתונים במכשיר',
    working: 'מוחק…',
    cancel: 'ביטול',
    deleteUnavailable: 'מחיקת חשבון עוד לא זמינה בשרת. שום דבר לא נמחק.',
    deleteSignin: 'התחברו שוב ונסו שוב. שום דבר לא נמחק.',
    deleteFailed: 'השרת לא הצליח למחוק את החשבון. שום דבר במכשיר לא נמחק. נסו שוב מאוחר יותר.',
  },
} as const;

function useSignedIn(): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!cloudConfigured) return;
    let live = true;
    void currentUser().then((u) => live && setOn(!!u));
    const off = onAuthChange((u) => setOn(!!u));
    return () => {
      live = false;
      off();
    };
  }, []);
  return on;
}

/** The whole download: this device's settings, progress and take traces, plus the server's copy when signed in. */
export async function downloadMyData(signedIn: boolean, lang: Lang): Promise<string | null> {
  const [progress, settings, traces] = await Promise.all([store.loadProgress(), store.loadSettings(), loadTraces().catch(() => [])]);
  let server: unknown = null;
  let note: string | null = null;
  if (signedIn) {
    const r = await exportServerData();
    if ('data' in r) server = r.data;
    else note = ACCOUNT_TEXT[lang].serverMissing;
  }
  const blob = new Blob([JSON.stringify({ app: 'The 7th Sense', exportedAt: new Date().toISOString(), device: { settings, progress, traces }, server, ...(note ? { note } : {}) }, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `the-7th-sense-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  return note;
}

export function AccountSafety({ lang, s }: { lang: Lang; s: Settings }) {
  const signedIn = useSignedIn();
  const T = ACCOUNT_TEXT[lang];
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  return (
    <>
      <section className="set-card" data-account-data="1">
        <button
          className="btn small"
          disabled={busy}
          onClick={() => {
            setBusy(true);
            setNote(null);
            void downloadMyData(signedIn, lang)
              .then(setNote)
              .finally(() => setBusy(false));
          }}
          data-export="1"
        >
          <Icon k="download" /> {busy ? T.downloading : T.download}
        </button>
        <p className="field-hint">{T.downloadHint}</p>
        {note && <p className="field-hint">{note}</p>}
      </section>
      {signedIn && <ContactSupport lang={lang} s={s} />}
      <section className="set-card" data-legal-card="1">
        <h2>{T.legal}</h2>
        <LegalLinks lang={lang} />
      </section>
      <DeleteAccountCard lang={lang} signedIn={signedIn} />
    </>
  );
}

export function ContactSupport({ lang, s }: { lang: Lang; s: Settings }) {
  const T = ACCOUNT_TEXT[lang];
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<SupportKind>('account');
  const [year, setYear] = useState('');
  const [text, setText] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const capped = isCapped(s.birthYear);
  if (!open)
    return (
      <section className="set-card" data-support="1">
        <button className="btn ghost small" onClick={() => setOpen(true)} data-support-open="1">
          {T.support}
        </button>
      </section>
    );
  return (
    <section className="set-card support-form" data-support="1">
      <h2>{T.support}</h2>
      <p className="field-hint">{T.supportHint}</p>
      <label className="af-row">
        <select value={kind} onChange={(e) => setKind(e.target.value as SupportKind)} aria-label={T.support} data-support-kind="1">
          {(['account', 'birth-year', 'other'] as SupportKind[]).map((k) => (
            <option key={k} value={k}>
              {T.kinds[k]}
            </option>
          ))}
        </select>
      </label>
      {kind === 'birth-year' && (
        <label className="af-row">
          <span>{T.year}</span>
          <select value={year} onChange={(e) => setYear(e.target.value)} data-support-year="1">
            <option value="">—</option>
            {birthYears().map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </label>
      )}
      {capped ? (
        <small className="field-hint">{T.noNote}</small>
      ) : (
        <label className="af-row">
          <span>{T.note}</span>
          <textarea value={text} maxLength={500} onChange={(e) => setText(e.target.value)} data-support-note="1" />
        </label>
      )}
      <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
        <button
          className="btn primary small"
          disabled={busy || (kind === 'birth-year' && !year)}
          onClick={() => {
            setBusy(true);
            void sendSupport(kind, capped ? null : text.trim() || null, kind === 'birth-year' ? Number(year) : null)
              .then((r) => {
                setMsg(r === 'ok' ? T.sent : r === 'too-many' ? T.tooMany : r === 'unavailable' ? T.supportOff : T.failed);
                if (r === 'ok') setText('');
              })
              .finally(() => setBusy(false));
          }}
          data-support-send="1"
        >
          {T.send}
        </button>
        <button className="btn ghost small" onClick={() => setOpen(false)}>
          {T.cancel}
        </button>
      </div>
      {msg && <p className="field-hint">{msg}</p>}
    </section>
  );
}

export function DeleteAccountCard({ lang, signedIn }: { lang: Lang; signedIn: boolean }) {
  const T = ACCOUNT_TEXT[lang];
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const title = signedIn ? T.deleteTitle : T.eraseTitle;
  return (
    <section className="set-card danger-card" data-delete-account="1">
      <h2>{title}</h2>
      <p className="field-hint">{signedIn ? T.deleteHint : T.eraseHint}</p>
      {!open ? (
        <button className="btn ghost small" onClick={() => setOpen(true)} data-delete-open="1">
          {title}
        </button>
      ) : (
        <>
          <label className="af-row">
            <span>{T.typeToConfirm}</span>
            <input className="confirm-word" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" autoCapitalize="characters" spellCheck={false} dir="ltr" data-delete-word="1" />
          </label>
          <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
            <button
              className="btn danger small"
              disabled={busy || !deleteConfirmed(typed)}
              onClick={() => {
                setBusy(true);
                setErr(null);
                void deleteAccountEverywhere(signedIn).then((r) => {
                  if ('ok' in r) {
                    location.replace(location.pathname);
                    return;
                  }
                  setBusy(false);
                  setErr(r.error === 'unavailable' ? T.deleteUnavailable : r.error === 'signin' ? T.deleteSignin : T.deleteFailed);
                });
              }}
              data-delete-go="1"
            >
              {busy ? T.working : signedIn ? T.deleteGo : T.eraseGo}
            </button>
            <button className="btn ghost small" disabled={busy} onClick={() => (setOpen(false), setTyped(''))}>
              {T.cancel}
            </button>
          </div>
        </>
      )}
      {err && <p className="field-hint warn">{err}</p>}
    </section>
  );
}

// ---------------------------------------------------------------- the owner's support queue (admins)

export function SupportAdmin({ lang }: { lang: Lang }) {
  const he = lang === 'he';
  const [rows, setRows] = useState<SupportRow[] | null | 'loading'>('loading');
  const [years, setYears] = useState<Record<number, string>>({});
  const load = () => void openSupport().then(setRows);
  useEffect(load, []);
  return (
    <section className="set-card" data-admin-support="1">
      <h2>
        {he ? 'פניות לתמיכה' : 'Support requests'} {Array.isArray(rows) && rows.length > 0 && <span className="admin-count">({rows.length})</span>}
      </h2>
      {rows === 'loading' ? (
        <p className="field-hint">{he ? 'טוען…' : 'Loading…'}</p>
      ) : rows === null ? (
        <p className="field-hint">{he ? 'הפניות דורשות את עדכון השרת S0 (20270101000000).' : 'Requests need the S0 server update (20270101000000).'}</p>
      ) : rows.length === 0 ? (
        <p className="field-hint">{he ? 'אין פניות פתוחות.' : 'No open requests.'}</p>
      ) : (
        <ul className="support-list">
          {rows.map((r) => (
            <li key={r.id} data-support-row={r.id}>
              <span>
                <b>
                  <bdi>{r.name}</bdi>
                </b>{' '}
                · {ACCOUNT_TEXT[lang].kinds[r.kind] ?? r.kind}
                {r.year ? <span dir="ltr"> · {r.year}</span> : null}
                <small> · {new Date(r.created_at).toLocaleDateString(he ? 'he-IL' : 'en-GB')}</small>
              </span>
              {r.note && <small>{r.note}</small>}
              <span className="support-actions">
                {r.kind === 'birth-year' && (
                  <>
                    <input type="number" min={1900} max={new Date().getFullYear()} value={years[r.id] ?? String(r.year ?? '')} onChange={(e) => setYears({ ...years, [r.id]: e.target.value })} aria-label={he ? 'שנה' : 'Year'} dir="ltr" />
                    <button className="btn small primary" onClick={() => void applySupportYear(r, Number(years[r.id] ?? r.year)).then(load)} data-support-apply={r.id}>
                      {he ? 'להחיל' : 'Apply'}
                    </button>
                  </>
                )}
                <button className="btn small ghost" onClick={() => void closeSupport(r.id).then(load)} data-support-close={r.id}>
                  {he ? 'לסגור' : 'Close'}
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
