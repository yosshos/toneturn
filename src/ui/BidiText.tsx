// A content string whose Latin runs are wrapped in Unicode isolates (FSI … PDI, generate.ts isoLatin) rendered with
// each isolated run as a <bdi dir="ltr"> element: the same isolation, and the screens' "no Latin outside <bdi>" check
// can see it.
import { glueTempo, isoKeyNames, isoTitle } from '../engine/drills/isoLatin';

const RUN = /⁨([^⁩]*)⁩/g;

export function BidiText({ text: raw }: { text: string }) {
  // a key name with its sign ("G♭") in a Hebrew text is one LTR run wherever it comes from (isoKeyNames)
  const text = isoKeyNames(raw);
  // a tempo ("♩92") keeps with the word before it: never alone on a line of its own (glueTempo)
  if (!text.includes('⁨')) return <>{glueTempo(text)}</>;
  const out: React.ReactNode[] = [];
  let at = 0;
  for (const m of text.matchAll(RUN)) {
    if (m.index! > at) out.push(glueTempo(text.slice(at, m.index)));
    out.push(
      <bdi key={m.index} dir="ltr">
        {m[1]}
      </bdi>,
    );
    at = m.index! + m[0].length;
  }
  if (at < text.length) out.push(glueTempo(text.slice(at)));
  return <>{out}</>;
}

/** A piece / library title (every card, row and header that names a piece): a Hebrew title's Latin runs, quotes
 *  included, as LTR isolates (isoTitle); any other title as it is. */
export function TitleText({ text }: { text: string }) {
  return <BidiText text={isoTitle(text)} />;
}

/** The text without the isolate marks (a tooltip, an aria-label). */
export const plainText = (text: string): string => text.replace(/[⁠⁦-⁩]/g, '');
