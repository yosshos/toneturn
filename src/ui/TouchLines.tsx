// MEASUREMENT-AUDIT: the touch lines of a take (touch.ts) — one short line per point, a filled dot or a ring, and a "Why?" expander
// on the misses only. Shown in the review's "Why?" sheet (the card itself keeps the one worst line) and under a piece.
import { useState } from 'react';
import type { TouchLine, TouchReport } from '../engine/drills/types';
import { MT } from '../i18n/measureText';
import { isoTempo } from './TakeReview';
import '../measure.css';

type Lang = 'he' | 'en';

function Line({ l, lang }: { l: TouchLine; lang: Lang }) {
  const [open, setOpen] = useState(false);
  return (
    <li className={`tl-line ${l.ok ? 'ok' : 'miss'}`} dir={lang === 'he' ? 'rtl' : 'ltr'} data-touch={l.id} data-touch-ok={l.ok ? '1' : '0'}>
      <i className="tch-mark" aria-hidden="true" />
      <span className="tl-text">
        {isoTempo(l.text[lang])}
      </span>
      {!l.ok && l.why && (
        <button className="link tl-why" onClick={() => setOpen((x) => !x)} aria-expanded={open} data-touch-why={l.id}>
          {MT.why[lang]}
        </button>
      )}
      {open && l.why && (
        <small className="tl-why-text">
          {l.why[lang]}
        </small>
      )}
    </li>
  );
}

/** The touch lines, misses first; `max` keeps it short (one screen). */
export function TouchLines({ t, lang, max = 6, missesOnly = false }: { t: TouchReport | undefined; lang: Lang; max?: number; missesOnly?: boolean }) {
  if (!t?.lines.length) return null;
  const seen = new Set<string>();
  const ls = [...t.lines]
    .sort((a, b) => Number(a.ok) - Number(b.ok))
    .filter((l) => (missesOnly ? !l.ok : true))
    .filter((l) => !seen.has(l.text.en) && !!seen.add(l.text.en))
    .slice(0, max);
  if (!ls.length) return null;
  return (
    <section className="touch-lines" data-touch-lines={ls.length}>
      <h3>{MT.touchHead[lang]}</h3>
      <ul>
        {ls.map((l) => (
          <Line key={`${l.id}:${l.text.en}`} l={l} lang={lang} />
        ))}
      </ul>
      {/* every set of marks has a legend: the filled dot and the ring, in the take view's legend pattern (shape + ink word) */}
      <p className="mark-legend tch-legend" data-touch-legend={ls.some((l) => l.ok) && ls.some((l) => !l.ok) ? 'both' : ls.some((l) => !l.ok) ? 'miss' : 'ok'}>
        {ls.some((l) => l.ok) && (
          <span className="ml-item">
            <i className="tch-mark tch-ok" aria-hidden="true" />
            {MT.touchOk[lang]}
          </span>
        )}
        {ls.some((l) => !l.ok) && (
          <span className="ml-item">
            <i className="tch-mark tch-miss" aria-hidden="true" />
            {MT.touchMiss[lang]}
          </span>
        )}
      </p>
    </section>
  );
}
