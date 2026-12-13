// SPEC-SESSION-FRAME §4.4 item 2: the lead — the same slot and the same three-line type in both modes (kicker, main line,
// small line), so EXIT visibly answers ENTRY. Segments joined by " · " each stay whole on a line; tempos, ranges, "+N" and
// percentages are LTR isolates (<bdi dir="ltr">) so a Hebrew line never reorders them. Props only.
import type { ReactNode } from 'react';

const ISO = /(♩\d+|\d+[–-]\d+|[+−]?\d+%|\+\d+)/;
/** In a Hebrew line, an English name or key ("A", "D♭", "ii–V–I", "Scales") is its own isolate too: words joined by
 *  spaces or dashes, never a comma (no isolate holds a list). */
const ISO_HE = /(♩\d+|\d+[–-]\d+|[+−]?\d+%|\+\d+|[A-Za-z][A-Za-z0-9♭♯'’/]*(?:[ –-][A-Za-z0-9♭♯][A-Za-z0-9♭♯'’/]*)*)/;
const HEB = /[\u0590-\u05ff]/;
/** A line with every tempo, range, percentage and "+N" as an LTR isolate (Hebrew: every Latin run as well). */
export function Iso({ text, latin }: { text: string; /** A Hebrew page's English-only text (a row name): isolate it too. */ latin?: boolean }) {
  const parts = text.split(latin || HEB.test(text) ? ISO_HE : ISO);
  return (
    <>
      {parts.map((x, i) =>
        i % 2 ? (
          <bdi key={i} dir="ltr">
            {x}
          </bdi>
        ) : (
          x
        ),
      )}
    </>
  );
}

export function Lead({ kicker, segs, small }: { kicker: string; segs: readonly string[]; small?: ReactNode }) {
  return (
    <div className="sf-lead" data-sf-lead="1">
      <span className="sf-k">{kicker}</span>
      <p data-sf-headline="1">
        {segs.map((s, i) => (
          <span key={i}>
            {i > 0 && ' · '}
            <span className={`sf-seg${s.length > 30 ? ' wrap' : ''}`}>
              <Iso text={s} />
            </span>
          </span>
        ))}
      </p>
      {small && <small data-sf-small="1">{small}</small>}
    </div>
  );
}
