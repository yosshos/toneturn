// Email sign-in next to Google (platform floor, 2026-12-01): folded behind one small link; type the email, get a
// sign-in email, then either open its link or type its code here (6 to 10 digits: the project's OTP length; an
// installed app needs the code, because the link opens in the browser). Supabase auth sends the email (src/cloud/cloud.ts sendEmailSignIn / verifyEmailCode).
import { useState } from 'react';
import { emailLooksValid, sendEmailSignIn, verifyEmailCode } from '../cloud/cloud';

export function EmailSignIn({ he }: { he: boolean }) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const fail = (e: unknown) => {
    const m = String((e as Error)?.message ?? e);
    setErr(/rate|seconds/i.test(m) ? (he ? 'נשלחו יותר מדי מיילים. נסו שוב בעוד דקה.' : 'Too many emails. Try again in a minute.') : /expired|invalid/i.test(m) ? (he ? 'הקוד שגוי או שפג תוקפו.' : 'That code is wrong or has expired.') : m);
    setBusy(false);
  };
  if (!open)
    return (
      <button className="btn small ghost" onClick={() => setOpen(true)} data-email-open="1">
        {he ? 'או כניסה עם אימייל' : 'Or sign in with email'}
      </button>
    );
  return (
    <form
      className="email-signin"
      data-email-signin="1"
      style={{ display: 'grid', gap: 8, flexBasis: '100%' }}
      onSubmit={(e) => {
        e.preventDefault();
        if (busy) return;
        setErr(null);
        setBusy(true);
        if (!sent) {
          void sendEmailSignIn(email).then(() => (setSent(true), setBusy(false)), fail);
        } else {
          // success: the auth listener in App picks up the new session
          void verifyEmailCode(email, code).then(() => setBusy(false), fail);
        }
      }}
    >
      <input type="email" inputMode="email" autoComplete="email" dir="ltr" required value={email} disabled={sent} placeholder={he ? 'האימייל שלכם' : 'Your email'} aria-label={he ? 'אימייל' : 'Email'} onChange={(e) => setEmail(e.target.value)} />
      {sent && (
        <>
          <small className="field-hint">{he ? 'שלחנו מייל כניסה. פתחו את הקישור שבו, או הקלידו כאן את הקוד.' : 'We sent a sign-in email. Open its link, or type its code here.'}</small>
          <input inputMode="numeric" autoComplete="one-time-code" dir="ltr" value={code} placeholder={he ? 'הקוד מהמייל' : 'Code from the email'} aria-label={he ? 'קוד' : 'Code'} maxLength={10} onChange={(e) => setCode(e.target.value)} />
        </>
      )}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button className="btn small primary" type="submit" disabled={busy || !emailLooksValid(email) || (sent && code.replace(/\s+/g, '').length < 6)} data-email-submit="1">
          {sent ? (he ? 'כניסה' : 'Sign in') : he ? 'לשלוח מייל כניסה' : 'Send sign-in email'}
        </button>
        {sent && (
          <button className="btn small ghost" type="button" disabled={busy} onClick={() => (setSent(false), setCode(''), setErr(null))}>
            {he ? 'אימייל אחר' : 'Different email'}
          </button>
        )}
      </div>
      {err && <p className="field-hint warn">{err}</p>}
    </form>
  );
}
