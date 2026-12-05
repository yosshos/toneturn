// SPEC-PRACTICE-CAPTURE §4 / §5: Settings → Privacy → the practice capture card (under My recordings): the switch (off
// by default, this device only), the usage line, delete all (confirmed), the zip export (a download — never a share
// sheet, which could upload it), the space-pause line. And the small "Recording data" pill App shows while the stream
// is open (a hollow dot between takes). No network here.

import { useEffect, useState } from 'react';
import type { Settings } from '../storage/progress';
import { captureStore, captureState, capturePaused, clearSpacePause, deleteAllCapture, onCaptureState, requestCapturePermission, type CaptureState } from '../speech/practiceCapture';
import { buildExport, captureUsage, type CaptureSession, type CaptureUsage } from '../storage/capture';
import { CAPTURE_CAP } from '../speech/practiceCaptureMath';
import { APP_VERSION } from '../version';

type Lang = 'he' | 'en';

export const CX = {
  title: { en: 'Data recordings', he: 'הקלטות נתונים' },
  toggle: { en: 'Record the microphone while I play MIDI', he: 'הקלטת מיקרופון בזמן נגינה ב־MIDI' },
  hint: { en: 'To improve microphone listening. Only during a keyboard take; kept on this device only, never sent anywhere.', he: 'לשיפור ההאזנה במיקרופון. רק בזמן טייק עם מקלדת, נשמר רק במכשיר הזה, לא נשלח לשום מקום.' },
  usage: { en: '{h} h · {mb} MB · {n} takes (up to {cap} GB, oldest removed first)', he: '{h} שעות · {mb} MB · {n} טייקים (עד {cap} GB, הישן נמחק ראשון)' },
  del: { en: 'Delete all data recordings', he: 'למחוק את כל הקלטות הנתונים' },
  confirm: { en: "Delete {n} takes ({mb} MB)? This can't be undone.", he: 'למחוק {n} טייקים ({mb} MB)? אי אפשר לבטל.' },
  yes: { en: 'Delete', he: 'למחוק' },
  cancel: { en: 'Cancel', he: 'ביטול' },
  exp: { en: 'Export as a zip file', he: 'לייצא לקובץ zip' },
  some: { en: 'Only some sessions', he: 'רק חלק מהסשנים' },
  expSome: { en: 'Export the chosen sessions', he: 'לייצא את הסשנים שנבחרו' },
  sessionRow: { en: '{date} · {n} takes', he: '{date} · {n} טייקים' },
  working: { en: 'Preparing the file…', he: 'מכין את הקובץ…' },
  noSpace: { en: 'Capture paused: not enough space on this device.', he: 'הלכידה נעצרה: אין מספיק מקום במכשיר.' },
  pill: { en: 'Recording data', he: 'מקליט לנתונים' },
};

const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (m, k) => (k in v ? String(v[k]) : m));
const mbOf = (b: number) => Math.round(b / 1e6);
/** Above this, the export offers a choice of sessions. */
const BIG_EXPORT = 1e9;

/** Download a blob (an <a download>; never the share sheet). */
function download(blob: Blob, name: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
}

function useCaptureState(): CaptureState {
  const [st, setSt] = useState<CaptureState>(captureState);
  useEffect(() => onCaptureState(() => setSt(captureState())), []);
  return st;
}

export function PracticeCaptureSettings({ lang, s, onChange }: { lang: Lang; s: Settings; onChange: (p: Partial<Settings>) => void }) {
  const [use, setUse] = useState<CaptureUsage | null>(null);
  const [sessions, setSessions] = useState<CaptureSession[]>([]);
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [pick, setPick] = useState<Set<string> | null>(null);
  const [paused, setPaused] = useState(capturePaused);
  const st = useCaptureState();
  const refresh = () => {
    void captureUsage(captureStore()).then(setUse);
    void captureStore()
      .sessions()
      .then((ss) => setSessions(ss.sort((a, b) => b.startedAt.localeCompare(a.startedAt))));
    setPaused(capturePaused());
  };
  // the usage on open and after each take (the state changes when a take is saved)
  useEffect(() => {
    if (!s.practiceCapture && !use) {
      // switched off and never used on this device: no database is opened just to show zeros
      void (indexedDB as IDBFactory & { databases?: () => Promise<{ name?: string }[]> }).databases?.().then((ds) => ds.some((d) => d.name === 'toneturn-capture') && refresh(), () => {});
      return;
    }
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.practiceCapture, st]);
  const exportNow = async (only?: string[]) => {
    setBusy(true);
    try {
      const { name, blob } = await buildExport(captureStore(), { app: APP_VERSION, ...(only ? { only } : {}) });
      download(blob, name);
    } finally {
      setBusy(false);
    }
  };
  const has = !!use && use.takes > 0;
  return (
    <section className="set-card capture-settings" data-capture-settings="1">
      <h2>{CX.title[lang]}</h2>
      <label className="toggle-row">
        <input type="checkbox" checked={!!s.practiceCapture} onChange={(e) => {
            onChange({ practiceCapture: e.target.checked || undefined });
            // ask for the microphone now (a tap), never in the middle of a take
            if (e.target.checked) void requestCapturePermission();
          }} data-capture-toggle="1" />
        <span>
          {CX.toggle[lang]}
          <small className="field-hint">{CX.hint[lang]}</small>
        </span>
      </label>
      {paused === 'space' && (
        <p className="field-hint capture-warn" role="status" data-capture-paused="space">
          {CX.noSpace[lang]}
        </p>
      )}
      {use && (has || s.practiceCapture) && (
        <p className="field-hint" data-capture-usage={use.takes} dir="auto">
          <bdi>{fill(CX.usage[lang], { h: use.hours.toFixed(1), mb: mbOf(use.bytes), n: use.takes, cap: Math.round(CAPTURE_CAP / 1e9) })}</bdi>
        </p>
      )}
      {has && !asking && (
        <div className="row capture-actions">
          <button className="btn small" disabled={busy} onClick={() => void exportNow()} data-capture-export="1">
            {busy ? CX.working[lang] : CX.exp[lang]}
          </button>
          {use!.bytes > BIG_EXPORT && !pick && (
            <button className="btn small ghost" onClick={() => setPick(new Set())} data-capture-some="1">
              {CX.some[lang]}
            </button>
          )}
          <button className="btn small ghost danger" onClick={() => setAsking(true)} data-capture-delete="1">
            {CX.del[lang]}
          </button>
        </div>
      )}
      {pick && has && (
        <div className="capture-pick" data-capture-pick="1">
          {sessions.map((x) => (
            <label key={x.id} className="toggle-row">
              <input
                type="checkbox"
                checked={pick.has(x.id)}
                onChange={(e) => {
                  const n = new Set(pick);
                  if (e.target.checked) n.add(x.id);
                  else n.delete(x.id);
                  setPick(n);
                }}
              />
              <span>
                <bdi>{fill(CX.sessionRow[lang], { date: new Date(x.startedAt).toLocaleString(lang === 'he' ? 'he-IL' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' }), n: x.takes.length })}</bdi>
              </span>
            </label>
          ))}
          <div className="row">
            <button className="btn small" disabled={busy || !pick.size} onClick={() => void exportNow([...pick])}>
              {busy ? CX.working[lang] : CX.expSome[lang]}
            </button>
            <button className="btn small ghost" onClick={() => setPick(null)}>
              {CX.cancel[lang]}
            </button>
          </div>
        </div>
      )}
      {asking && use && (
        <div className="capture-confirm" role="alertdialog" data-capture-confirm="1">
          <p>
            <bdi>{fill(CX.confirm[lang], { n: use.takes, mb: mbOf(use.bytes) })}</bdi>
          </p>
          <div className="row">
            <button
              className="btn small danger"
              onClick={async () => {
                setAsking(false);
                setBusy(true);
                await deleteAllCapture();
                clearSpacePause();
                setBusy(false);
                setPick(null);
                setUse({ bytes: 0, hours: 0, sessions: 0, takes: 0 });
                setSessions([]);
              }}
              data-capture-delete-yes="1"
            >
              {CX.yes[lang]}
            </button>
            <button className="btn small ghost" onClick={() => setAsking(false)}>
              {CX.cancel[lang]}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

/** The pill while the capture's stream is open: a red dot while a take records, hollow between takes. */
export function CaptureIndicator({ lang }: { lang: Lang }) {
  const st = useCaptureState();
  if (st === 'off') return null;
  return (
    <div className={`capture-pill ${st}`} role="status" aria-live="polite" data-capture-pill={st}>
      <span className="capture-dot" aria-hidden="true" />
      {CX.pill[lang]}
    </div>
  );
}
