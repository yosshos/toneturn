// A content string whose Latin runs are wrapped in Unicode isolates (FSI … PDI, generate.ts isoLatin) rendered with
// each isolated run as a <bdi dir="ltr"> element: the same isolation, and the screens' "no Latin outside <bdi>" check
// can see it.
import { glueTempo, isoDashRanges, isoKeyNames, isoListSeps, isoPatterns, keepPatterns, isoRuns, isoTempos, isoTitle, isoValues, rtlPage } from '../engine/drills/isoLatin';

const RUN = /⁨([^⁩]*)⁩/g;
// with `bdiTempos` an LRI run (a tempo) is a <bdi dir="ltr"> too (the session frame's pinned markup); otherwise it stays the raw run
const RUN_TEMPO = /[⁦⁨]([^⁩]*)⁩/g;

export function BidiText({ text: raw0, rtl, bdiTempos }: { text: string; bdiTempos?: boolean; /** The text sits in a right-to-left line even with no Hebrew letter of its own (a bare "♩92"): default, the page's direction. */ rtl?: boolean }) {
  // a number range with an en dash in a Hebrew text is one isolate wherever the text comes from (isoDashRanges)
  const hebrew = (rtl ?? rtlPage()) || /[֐-׿]/.test(raw0);
  const raw = hebrew ? isoDashRanges(isoPatterns(raw0, rtl ?? rtlPage())) : keepPatterns(raw0);
  // a key name with its sign ("G♭") in a Hebrew text is one LTR run wherever it comes from (isoKeyNames)
  const text = isoListSeps(isoKeyNames(raw, rtl ?? rtlPage()));
  // a tempo that came without its isolate ("♩92" bare in a Hebrew line showed "92♩") gets it here (isoTempos); then a tempo
  // keeps with the word before it: never alone on a line of its own (glueTempo)
  const isolated = isoTempos(text, rtl ?? rtlPage());
  const shown = bdiTempos ? glueTempo(isolated) : isolated;
  if (!(bdiTempos ? /[⁦⁨]/ : /⁨/).test(shown)) return <>{glueTempo(shown)}</>;
  const out: React.ReactNode[] = [];
  let at = 0;
  for (const m of shown.matchAll(bdiTempos ? RUN_TEMPO : RUN)) {
    if (m.index! > at) out.push(bdiTempos ? shown.slice(at, m.index) : glueTempo(shown.slice(at, m.index)));
    out.push(
      <bdi key={m.index} dir="ltr">
        {m[1]}
      </bdi>,
    );
    at = m.index! + m[0].length;
  }
  if (at < shown.length) out.push(bdiTempos ? shown.slice(at) : glueTempo(shown.slice(at)));
  return <>{out}</>;
}

/** A piece / library title (every card, row and header that names a piece): a Hebrew title's Latin runs, quotes
 *  included, as LTR isolates (isoTitle); any other title as it is. */
export function TitleText({ text }: { text: string }) {
  return <BidiText text={isoTitle(text)} />;
}

/** The text without the isolate marks (a tooltip, an aria-label). */
export const plainText = (text: string): string => text.replace(/[⁠⁦-⁩]/g, '');

/** A plain Hebrew text with Latin words in it ("חברו מקלדת MIDI ...", "אקורדי סאס ו־maj7♯5"): every Latin run and number range an
 *  isolate (isoRuns), shown through BidiText; English text as it is. The one way a screen shows a raw content string. */
export function HeText({ text, lang, values }: { text: string; lang: 'en' | 'he'; /** English too: tempos, ranges, shares and signed amounts stay whole (the session frame). */ values?: boolean }) {
  if (lang === 'he') return <BidiText text={isoRuns(text)} rtl bdiTempos={values} />;
  return values ? <BidiText text={isoValues(text)} rtl={false} bdiTempos /> : <>{text}</>;
}
