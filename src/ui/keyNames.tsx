// Latin names (keys) in a line of either language: the ONE renderer of a key list (owner 2026-12-16, Progress > Skills,
// Hebrew "F ,G ,C Bass"). Every key is its own left-to-right isolate and the separator sits OUTSIDE the isolates, in the
// line's own language: English "C, G, F"; Hebrew "C · G · F" (a comma between two Latin isolates in a right-to-left line
// lands on the wrong side of its key and the whole list reads backwards; a middle dot is the same on either side). No
// isolate ever holds a list or a separator.
import { Fragment } from 'react';

/** What joins two Latin names in a line of this language. */
export const latinSep = (lang: string): string => (lang === 'he' ? ' · ' : ', ');

/** Latin names, each in an isolate of its own, joined outside the isolates; at most `max`, the rest as "+n" / "ועוד n". */
export function KeyNames({ names, lang = 'en', max = names.length, className }: { names: readonly string[]; lang?: string; max?: number; className?: string }) {
  const more = names.length - max;
  return (
    <span className={className}>
      {names.slice(0, max).map((n, i) => (
        <Fragment key={`${n}${i}`}>
          {i > 0 && latinSep(lang)}
          <bdi dir="ltr">{n}</bdi>
        </Fragment>
      ))}
      {more > 0 && (lang === 'he' ? <> ועוד <bdi>{more}</bdi></> : ` +${more}`)}
    </span>
  );
}
