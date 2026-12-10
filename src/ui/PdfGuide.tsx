// SPEC-MYSONG-IMPORT P6 (§3.3, owner answer 3): a PDF or a photo is not read in the app (no in-app OMR). This short page
// says how to turn it into MusicXML with a tool the learner chooses, then add that file here. Opened when a PDF or
// photo is picked in My song, and from "PDF or photo? How" under the add button.
//
// Facts checked 2026-12-10 on the tools' own pages (names are examples, not endorsements; no links):
//   Audiveris — open source (AGPL-3.0), Windows / Linux / macOS; reads PDF and images, exports MusicXML (.mxl)
//     [github.com/Audiveris/audiveris; audiveris.github.io/audiveris … reference/updates: PDF loaded with PDFBox (5.4)]
//   PlayScore 2 — iOS, Android, Windows; camera, images and PDFs; MusicXML export needs the Professional subscription
//     [playscore.co; playscore.co/faq: "Without a Professional subscription MusicXML export is not available."]
//   Soundslice — scanner in the browser, PDF and photos, exports MusicXML; full scans on the paid Plus plan (Free: 2
//     one-page trial scans a month) [soundslice.com/sheet-music-scanner]
//   MuseScore Studio — free and open source (GPL-3.0) [github.com/musescore/MuseScore]; opens MusicXML; File › Export ›
//     MusicXML [handbook.musescore.org file-management/opening-and-saving-scores, file-export]. Its PDF import could
//     not be checked on an official page, so the page names MuseScore only to check, fix and export.

import type { ReactNode } from 'react';
import { Icon } from './icons';
import { DEVICE_ACCEPT } from './ownPieces';

type Lang = 'en' | 'he';
const B = ({ children }: { children: ReactNode }) => <bdi>{children}</bdi>;

const TX = {
  en: { title: 'PDF or photo', back: 'Back', add: 'Add the file', note: 'Examples, not endorsements.' },
  he: { title: 'PDF או צילום', back: 'חזרה', add: 'להוסיף את הקובץ', note: 'דוגמאות בלבד, לא המלצה.' },
};

/** The page's body: one line, three steps, the scanner examples. Pure markup. */
function Steps({ lang }: { lang: Lang }) {
  if (lang === 'he')
    return (
      <>
        <p className="pg-lead">
          האפליקציה קוראת <B>MusicXML</B>, לא סריקות.
        </p>
        <ol className="pg-steps">
          <li>
            סורקים בתוכנה לסריקת תווים:
            <ul className="pg-tools">
              <li>
                <b>
                  <B>Audiveris</B>
                </b>{' '}
                · חינם, במחשב
              </li>
              <li>
                <b>
                  <B>PlayScore 2</B>
                </b>{' '}
                · בטלפון או <span className="pg-nw">ב־<B>Windows</B></span>
                <small>
                  ייצוא <B>MusicXML</B> במסלול <B>Professional</B>
                </small>
              </li>
              <li>
                <b>
                  <B>Soundslice</B>
                </b>{' '}
                · בדפדפן
                <small>סריקה מלאה במסלול בתשלום</small>
              </li>
            </ul>
          </li>
          <li>
            בודקים את התיבות הראשונות ומתקנים טעויות, שם או ב־<B>MuseScore Studio</B> (חינם).
          </li>
          <li>
            מייצאים <B>MusicXML</B> ומוסיפים כאן.
          </li>
        </ol>
      </>
    );
  return (
    <>
      <p className="pg-lead">The app reads MusicXML, not scans.</p>
      <ol className="pg-steps">
        <li>
          Scan it in a music scanner:
          <ul className="pg-tools">
            <li>
              <b>Audiveris</b> · free, on a computer
            </li>
            <li>
              <b>PlayScore 2</b> · phone or Windows
              <small>MusicXML export on the Professional plan</small>
            </li>
            <li>
              <b>Soundslice</b> · in the browser
              <small>Full scans on a paid plan</small>
            </li>
          </ul>
        </li>
        <li>Check the first bars and fix mistakes, there or in MuseScore Studio (free).</li>
        <li>Export MusicXML and add it here.</li>
      </ol>
    </>
  );
}

/** The guide page inside My song: Back returns to the list; "Add the file" is the same one import button. */
export function PdfGuide({ lang, onBack, onFile }: { lang: Lang; onBack: () => void; onFile: (f: File | undefined) => void }) {
  const tx = TX[lang];
  return (
    <section className="pg" data-ms-pdf-guide="1" aria-labelledby="pg-title">
      <div className="pg-head">
        <button type="button" className="icon-btn" onClick={onBack} aria-label={tx.back} title={tx.back} data-ms-guide-back="1">
          <Icon k="back" size={18} />
        </button>
        <h2 id="pg-title">{tx.title}</h2>
      </div>
      <Steps lang={lang} />
      <label className="btn ms-add" data-ms-add="guide">
        {tx.add}
        <input type="file" accept={DEVICE_ACCEPT} className="sr-only" onChange={(e) => (onFile(e.target.files?.[0]), (e.target.value = ''))} data-ms-file="1" />
      </label>
      <small className="field-hint">{tx.note}</small>
    </section>
  );
}

/** The link under the add button that opens the page. */
export function PdfGuideLink({ lang, onOpen }: { lang: Lang; onOpen: () => void }) {
  return (
    <button type="button" className="pg-link" onClick={onOpen} data-ms-guide-open="1">
      {lang === 'he' ? (
        <>
          <B>PDF</B> או צילום? איך מוסיפים
        </>
      ) : (
        'PDF or photo? How to add it'
      )}
    </button>
  );
}
