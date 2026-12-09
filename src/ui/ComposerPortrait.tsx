// A composer's portrait (docs/SPEC-DESIGN-PASS.md §8.4): a public-domain artwork from Wikimedia Commons, bundled as
// WebP (public/composers, built by scripts/portraits/build.py). Decorative (alt=""; the name sits beside it), lazy,
// round with a 1 px line ring, never tinted in dark mode. A composer with no portrait, or an image that fails to load,
// gets the Paper glyph instead: a tilted notehead with a quill, in the accent on the soft fill, the same size (not
// initials: a uniform glyph reads as "no portrait", not as a broken image).

import { useState } from 'react';
import { COMPOSER_PORTRAITS } from '../content/composerPortraits';

const base = (import.meta.env?.BASE_URL as string | undefined) ?? '/';

/** The Paper "composer" glyph: a quill sheet behind a tilted notehead with its stem (layered tones, no outlines). */
export function ComposerGlyph({ size }: { size: number }) {
  const g = Math.round(size * 0.56);
  return (
    <svg width={g} height={g} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {/* the quill: a feather sheet in a lighter tone of the accent, behind */}
      <path d="M21.5 2.5c-5.2.6-9 3.6-10.6 8.6l-.9 3 2.7-1.6c4.6-2.2 7.6-5.6 8.8-10Z" fill="currentColor" opacity="0.38" />
      <path d="M20.6 3.4 11.2 13" stroke="currentColor" strokeWidth="1" strokeLinecap="round" opacity="0.55" />
      {/* the note: stem and a tilted head, full accent, in front */}
      <path d="M11.4 17.2V7.2" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
      <ellipse cx="7.9" cy="17.6" rx="3.9" ry="2.85" transform="rotate(-20 7.9 17.6)" fill="currentColor" />
    </svg>
  );
}

/** `k` is the library's composerKey. `size` in CSS px (40 rows, 52 strip, 32 coach title). */
export function ComposerPortrait({ k, size = 40, className }: { k: string; size?: number; className?: string }) {
  const p = COMPOSER_PORTRAITS[k];
  const [broken, setBroken] = useState(false);
  const style = { width: size, height: size };
  if (!p || broken)
    return (
      <span className={`cpt cpt-glyph${className ? ` ${className}` : ''}`} style={style} aria-hidden="true" data-portrait="glyph">
        <ComposerGlyph size={size} />
      </span>
    );
  // the 96 px file covers rows up to 48 px at 2×; larger sizes take the 192 px file
  const one = size > 48 ? p.src2x : p.src;
  return (
    <span className={`cpt${className ? ` ${className}` : ''}`} style={style} aria-hidden="true" data-portrait={k}>
      <img src={`${base}${one}`} srcSet={size > 48 ? undefined : `${base}${p.src} 1x, ${base}${p.src2x} 2x`} alt="" loading="lazy" decoding="async" width={size} height={size} onError={() => setBroken(true)} />
    </span>
  );
}
