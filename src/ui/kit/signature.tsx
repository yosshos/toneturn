// The exercise signature on screen (docs/SPEC-EXERCISE-GLYPHS.md, owner-approved 2026-12-22): the drill's 2–4 glyphs in the
// one order (type · hands + motion · variation · range), drawn from the one registry (engine/registry/exerciseGlyphs.gen.ts,
// generated from design/exercise-glyphs). The ONLY component that draws an exercise glyph. One ink (currentColor: the
// theme's accent), the drawings never mirrored; in Hebrew the order follows the reading direction. A tap opens the legend
// (each glyph with its name); inside a row that is itself a button the glyphs are a picture with the same name.
import { useState } from 'react';
import { EXERCISE_GLYPHS } from '../../engine/registry/exerciseGlyphs.gen';
import { sigGlyphs, type ExerciseSig, type GlyphId } from '../../engine/registry/exerciseSig';
import { Sheet } from './index';

type Lang = 'he' | 'en';

const TX = { en: { legend: 'What the marks mean', open: 'What the marks mean' }, he: { legend: 'מה אומרים הסימנים', open: 'מה אומרים הסימנים' } };

/** One drawing, as the registry holds it. */
function Drawing({ id }: { id: GlyphId }) {
  return <span className="k-sig-i" aria-hidden="true" data-glyph={id} dangerouslySetInnerHTML={{ __html: EXERCISE_GLYPHS[id].svg }} />;
}

/** What the whole signature says, once ("Scale, Parallel motion, 2 octaves"): the accessible name. */
export const sigText = (sig: ExerciseSig, lang: Lang): string => sigGlyphs(sig).map((g) => EXERCISE_GLYPHS[g].name[lang]).join(', ');

export function ExerciseSignature({ sig, lang, size = 'row', plain = false, className }: {
  sig: ExerciseSig | null | undefined;
  lang: Lang;
  /** `take`: the take screen (56 px in tiles of 72 on a wide screen, 40 px on a phone); `row`: a list row (28 px, no tiles). */
  size?: 'take' | 'row';
  /** Inside a button (a list row that opens the exercise): a picture, not a button of its own. */
  plain?: boolean;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  if (!sig) return null;
  const ids = sigGlyphs(sig);
  const name = sigText(sig, lang);
  const cls = `k-sig k-sig-${size}${className ? ` ${className}` : ''}`;
  // (each hand alone: the left hand stands on the left in Hebrew too, as at the keyboard)
  const l = ids.indexOf('hand-l');
  const shown = lang === 'he' && l >= 0 && ids[l + 1] === 'hand-r' ? [...ids.slice(0, l), 'hand-r' as const, 'hand-l' as const, ...ids.slice(l + 2)] : ids;
  const glyphs = shown.map((g) => <Drawing key={g} id={g} />);
  if (plain)
    return (
      <span className={cls} role="img" aria-label={name} data-sig={ids.join(' ')}>
        {glyphs}
      </span>
    );
  return (
    <>
      <button type="button" className={cls} onClick={() => setOpen(true)} aria-label={name} title={TX[lang].open} aria-haspopup="dialog" data-sig={ids.join(' ')}>
        {glyphs}
      </button>
      {open && (
        <Sheet title={TX[lang].legend} lang={lang} onClose={() => setOpen(false)} data-sig-legend="1">
          <ul className="k-sig-legend">
            {ids.map((g) => (
              <li key={g}>
                <span className="k-sig k-sig-take">
                  <Drawing id={g} />
                </span>
                {EXERCISE_GLYPHS[g].name[lang]}
              </li>
            ))}
          </ul>
        </Sheet>
      )}
    </>
  );
}
