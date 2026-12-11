// "Report a problem" sheet (closed beta, 2026-12-05). Opens over any screen without leaving it: from the menu and from
// a small flag button on the exercise screens. One text box, an optional "what were you doing" chip, and "include
// technical details" (on by default) with the exact payload one tap away. The report waits offline and is sent when
// the device is online and signed in (src/cloud/bugReport.ts). After sending: one line, no celebration.

import '../report.css';
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { BUG_AREAS, BUG_LIMITS, buildPayload, bugQueue, collectDetails, reportContext, submitBugReport, textOk, type BugArea } from '../cloud/bugReport';
import { lastInputAt, takeBusy } from './activity';
import { piano } from './services';
import { Icon } from './icons';
import { isTypingTarget } from './typingTarget';

type Lang = 'en' | 'he';

export const REPORT_TX = {
  en: {
    title: 'Report a problem',
    placeholder: 'What went wrong?',
    min: 'At least 5 characters',
    doing: 'What were you doing?',
    areas: { exercise: 'Exercise', today: 'Today', path: 'Path', sound: 'Sound', midi: 'MIDI', other: 'Other' } as Record<BugArea, string>,
    include: 'Include technical details',
    show: 'What will be sent',
    onlyText: 'Only your text and the app version.',
    never: 'Never sent: audio, keystrokes, passwords, emails.',
    send: 'Send',
    sending: 'Sending…',
    sent: 'Thanks — sent',
    queuedOffline: 'Saved — it will be sent when you are online',
    queuedSignIn: 'Saved — it will be sent after you sign in',
    limit: '10 reports today — please try again tomorrow',
    full: 'Too many reports are waiting to be sent',
    close: 'Close',
    open: 'Report a problem',
  },
  he: {
    title: 'דיווח על בעיה',
    placeholder: 'מה השתבש?',
    min: 'לפחות 5 תווים',
    doing: 'מה עשית?',
    areas: { exercise: 'תרגיל', today: 'היום', path: 'מסלול', sound: 'צליל', midi: 'MIDI', other: 'אחר' } as Record<BugArea, string>,
    include: 'לצרף פרטים טכניים',
    show: 'מה יישלח',
    onlyText: 'רק הטקסט שלך וגרסת האפליקציה.',
    never: 'אף פעם לא נשלח: הקלטות, הקשות, סיסמאות, מיילים.',
    send: 'שליחה',
    sending: 'שולח…',
    sent: 'תודה — נשלח',
    queuedOffline: 'נשמר — יישלח כשיהיה חיבור',
    queuedSignIn: 'נשמר — יישלח אחרי התחברות',
    limit: '10 דיווחים היום — אפשר לנסות שוב מחר',
    full: 'יותר מדי דיווחים ממתינים לשליחה',
    close: 'סגירה',
    open: 'דיווח על בעיה',
  },
};

// ---------------------------------------------------------------- open / close from anywhere

type From = 'menu' | 'exercise';
let state: { open: boolean; from: From } = { open: false, from: 'menu' };
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
export function openReportSheet(from: From = 'menu') {
  state = { open: true, from };
  emit();
}
export function closeReportSheet() {
  state = { ...state, open: false };
  emit();
}
const subscribe = (f: () => void) => {
  subs.add(f);
  return () => void subs.delete(f);
};
const get = () => state;

/** Mounted once by App: draws the sheet when something opened it. */
export function ReportHost({ lang }: { lang: Lang }) {
  const s = useSyncExternalStore(subscribe, get, get);
  return s.open ? <ReportSheet lang={lang} from={s.from} onClose={closeReportSheet} /> : null;
}

const ctxLang = (): Lang => (reportContext().lang === 'he' ? 'he' : 'en');
const openFrom = (e: React.MouseEvent<HTMLButtonElement>) => {
  e.currentTarget.blur(); // Space / Enter afterwards must not press it again
  openReportSheet('exercise');
};

/** The small flag button an exercise screen puts in its top bar (screen-head, lesson top bar). */
export function ReportButton({ lang, className }: { lang?: Lang; className?: string }) {
  const l = lang ?? ctxLang();
  return (
    <button type="button" className={`icon-btn report-btn${className ? ` ${className}` : ''}`} onClick={openFrom} aria-label={REPORT_TX[l].open} title={REPORT_TX[l].open} data-report-open="exercise">
      <Icon k="flag" />
    </button>
  );
}

/** Idle: no take running, nothing sounding, no input for 4 s. */
export function reportIdle(now = Date.now()): boolean {
  const last = lastInputAt();
  return !takeBusy() && !piano.sounding && (last === null || now - last >= 4000);
}

const rectsMeet = (a: DOMRect, b: DOMRect) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
const PLAY_AREA = 'button, a[href], input, select, textarea, [role="button"], [role="slider"], .keyboard, .piano, .kb, svg[data-keyboard], canvas';

/** 2026-12-11 (Hebrew: the tab sat over the header's top-left corner): besides controls, the tab never covers a header's
  *  content: any text, picture or icon under it. Sampled on a 3 × 3 grid of the tab's box (`elementsFromPoint`), a hit
  *  is a visual element or an element whose OWN text lines meet the box (a wide empty row under it is not a hit). */
function coversContent(el: HTMLElement, r: DOMRect): boolean {
  const seen = new Set<Element>();
  for (const fx of [0.1, 0.5, 0.9])
    for (const fy of [0.1, 0.5, 0.9])
      for (const x of document.elementsFromPoint(r.left + r.width * fx, r.top + r.height * fy)) {
        if (x === el || el.contains(x) || seen.has(x) || x === document.body || x === document.documentElement) continue;
        seen.add(x);
        if (x.matches('img, svg, canvas, video, picture, input, select, textarea')) return true;
        for (const n of x.childNodes) {
          if (n.nodeType !== Node.TEXT_NODE || !n.textContent?.trim()) continue;
          const range = document.createRange();
          range.selectNodeContents(n);
          if ([...range.getClientRects()].some((q) => rectsMeet(r, q))) return true;
        }
      }
  return false;
}

/**
 * Screens without a top bar of their own get a small tab in the top inline-end corner, shown only while idle, only
 * when the screen has no flag already, and never over a control or the keyboard (checked against the live layout).
 */
export function ReportTab({ lang }: { lang: Lang }) {
  const [show, setShow] = useState(false);
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    // 2026-12-10 (the stray second flag on My pieces / Add a piece): the tab showed on the first check, before the
    // screen had drawn its own flag, and stayed beside it until the next 1 s poll. It now shows only after two clean
    // checks in a row (the screen has settled), and hides at once when a screen's own flag appears (observed).
    let clean = 0;
    const own = () => !!document.querySelector('[data-report-open="exercise"]');
    const check = () => {
      if (state.open || !reportIdle() || own()) {
        clean = 0;
        return setShow(false);
      }
      const el = ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const hit = [...document.querySelectorAll(PLAY_AREA)].some((x) => x !== el && !el.contains(x) && !x.closest('.report-tab') && x.getClientRects().length > 0 && rectsMeet(r, x.getBoundingClientRect())) || coversContent(el, r);
      clean = hit ? 0 : clean + 1;
      setShow(clean >= 2);
    };
    check();
    const id = window.setInterval(check, 1000);
    let queued = false;
    const mo = new MutationObserver(() => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        if (own()) {
          clean = 0;
          setShow(false);
        }
      });
    });
    mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      window.clearInterval(id);
      mo.disconnect();
    };
  }, []);
  return (
    <button
      ref={ref}
      type="button"
      className={`report-tab${show ? ' on' : ''}`}
      aria-hidden={!show}
      tabIndex={show ? 0 : -1}
      onClick={(e) => {
        e.currentTarget.blur();
        openReportSheet('exercise');
      }}
      aria-label={REPORT_TX[lang].open}
      data-report-open="tab"
    >
      <Icon k="flag" size={14} />
    </button>
  );
}

// ---------------------------------------------------------------- the sheet

type Status = null | 'sending' | 'sent' | 'queued' | 'limit' | 'full';

export function ReportSheet({ lang, from, onClose }: { lang: Lang; from: From; onClose: () => void }) {
  const tx = REPORT_TX[lang];
  const [text, setText] = useState('');
  const [area, setArea] = useState<BugArea | null>(from === 'exercise' ? 'exercise' : null);
  const [include, setInclude] = useState(true);
  const [showPayload, setShowPayload] = useState(false);
  const [status, setStatus] = useState<Status>(() => (bugQueue.canSubmit() ? null : 'limit'));
  const box = useRef<HTMLTextAreaElement>(null);
  // the details are read once, when the sheet opens (what was on screen then), so the preview is what is sent
  const details = useMemo(() => collectDetails(), []);
  const preview = buildPayload({ text: text.trim().length >= BUG_LIMITS.minText ? text : '.....', area, includeDetails: include }, details);

  useEffect(() => {
    // focus outside the box (nothing typed): Escape still closes
    const k = (e: KeyboardEvent) => !isTypingTarget(e) && e.key === 'Escape' && onClose();
    addEventListener('keydown', k);
    box.current?.focus({ preventScroll: true });
    return () => removeEventListener('keydown', k);
  }, [onClose]);

  const send = async () => {
    const p = buildPayload({ text, area, includeDetails: include }, details);
    if (!p) return;
    setStatus('sending');
    const r = await submitBugReport(p);
    setStatus(r === 'short' ? null : r);
  };

  const done = status === 'sent' || status === 'queued' || status === 'limit' || status === 'full';
  const doneLine =
    status === 'sent' ? tx.sent : status === 'queued' ? (typeof navigator !== 'undefined' && navigator.onLine === false ? tx.queuedOffline : tx.queuedSignIn) : status === 'limit' ? tx.limit : status === 'full' ? tx.full : '';

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div
        className="sheet report-sheet"
        role="dialog"
        aria-modal="true"
        aria-label={tx.title}
        onClick={(e) => e.stopPropagation()}
        // keys typed here never reach the screen's shortcuts (Space starts the click, F/J tap…)
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === 'Escape') onClose();
        }}
        onKeyUp={(e) => e.stopPropagation()}
        data-report-sheet={from}
      >
        <div className="menu-head report-head">
          <h2>{tx.title}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={tx.close}>
            <Icon k="close" />
          </button>
        </div>

        {done ? (
          <>
            <p className="report-done" role="status" data-report-status={status}>
              {doneLine}
            </p>
            <button type="button" className="btn report-close" onClick={onClose}>
              {tx.close}
            </button>
          </>
        ) : (
          <>
            <textarea
              ref={box}
              className="report-text"
              rows={4}
              maxLength={BUG_LIMITS.maxText}
              placeholder={tx.placeholder}
              aria-label={tx.placeholder}
              value={text}
              onChange={(e) => setText(e.target.value)}
              data-report-text
            />
            {text.length > 0 && !textOk(text) && <p className="report-hint">{tx.min}</p>}

            <div className="report-areas" role="group" aria-label={tx.doing}>
              <span className="report-label">{tx.doing}</span>
              {BUG_AREAS.map((a) => (
                <button key={a} type="button" className={`report-chip${area === a ? ' on' : ''}`} aria-pressed={area === a} onClick={() => setArea(area === a ? null : a)} data-report-area={a}>
                  {tx.areas[a]}
                </button>
              ))}
            </div>

            <label className="report-include">
              <input type="checkbox" checked={include} onChange={(e) => setInclude(e.target.checked)} data-report-include />
              <span>{tx.include}</span>
            </label>

            <button type="button" className="report-show" aria-expanded={showPayload} onClick={() => setShowPayload((x) => !x)} data-report-show>
              <Icon k={showPayload ? 'up' : 'down'} size={14} />
              <span>{tx.show}</span>
            </button>
            {showPayload && (
              <div className="report-payload">
                {!include && <p className="report-hint">{tx.onlyText}</p>}
                <pre dir="ltr" data-report-payload>
                  {JSON.stringify(preview ? { area: preview.area, app_version: preview.app_version, details: preview.details } : {}, null, 1)}
                </pre>
                <p className="report-hint">{tx.never}</p>
              </div>
            )}

            <div className="report-foot">
              <button type="button" className="btn primary report-send" disabled={!textOk(text) || status === 'sending'} onClick={() => void send()} data-report-send>
                {status === 'sending' ? tx.sending : tx.send}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
