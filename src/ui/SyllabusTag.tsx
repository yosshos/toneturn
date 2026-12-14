// "In syllabus" (owner 2026-12-14; engine/library/syllabus.ts): a small quiet tag on a library piece an exam board lists
// (ABRSM, Trinity, RCM), its legend line, and on the piece's own page the tag that opens to the source exactly as given
// ("ABRSM Grade 3 A14"), an LTR isolate inside Hebrew. Henle rows and hints get no tag. No emoji.

import { useState } from 'react';
import { syllabusOf } from '../engine/library/syllabus';
import type { LevelSource } from '../engine/library/schema';

type Lang = 'en' | 'he';

export const SYLLABUS_WORD: Record<Lang, string> = { en: 'In syllabus', he: 'בסילבוס' };

/** The tag inside a library row (the row itself opens the piece, so the tag is a mark, not a control; its source is in
 *  the tooltip and the screen-reader name, and the piece's page opens it). */
export function SyllabusTag({ id, own, lang }: { id: string; own?: LevelSource; lang: Lang }) {
  const s = syllabusOf(id, own);
  if (!s) return null;
  return (
    <span className="syl-tag" role="img" aria-label={`${SYLLABUS_WORD[lang]}: ${s.text}`} title={s.text} data-syllabus={s.board}>
      {SYLLABUS_WORD[lang]}
    </span>
  );
}

/** The legend line under a list that shows the tag (symbol-legend rule). Each board is its own isolate (no list in one). */
export function SyllabusLegend({ lang }: { lang: Lang }) {
  const he = lang === 'he';
  return (
    <p className="k-note lb-legend syl-legend" data-syllabus-legend="1">
      <span className="syl-tag" aria-hidden="true">
        {SYLLABUS_WORD[lang]}
      </span>
      <span>
        {he ? 'ברשימת היצירות לבחינה של ' : 'Listed for an exam by '}
        <bdi dir="ltr">ABRSM</bdi>
        {', '}
        <bdi dir="ltr">Trinity</bdi>
        {he ? ' או ' : ' or '}
        <bdi dir="ltr">RCM</bdi>
        {he ? '. המקור בדף היצירה.' : '. The source is on the piece page.'}
      </span>
    </p>
  );
}

/** The piece's own page: the tag as a button; a tap shows the source as given. */
export function SyllabusSource({ id, own, lang, initialOpen = false }: { id: string; own?: LevelSource; lang: Lang; /** Opened from the start (tests, a deep link). */ initialOpen?: boolean }) {
  const [open, setOpen] = useState(initialOpen);
  const s = syllabusOf(id, own);
  if (!s) return null;
  return (
    <p className="pc-syl" data-piece-syllabus={s.board}>
      <button type="button" className="syl-tag syl-btn" aria-expanded={open} onClick={() => setOpen((x) => !x)} data-piece-syllabus-open="1">
        {SYLLABUS_WORD[lang]}
      </button>
      {open && (
        <span className="syl-src" data-piece-syllabus-src="1">
          <bdi dir="ltr">{s.text}</bdi>
        </span>
      )}
    </p>
  );
}
