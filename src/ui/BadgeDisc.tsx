// SPEC-BADGES §5.7: the badge disc. Three stacked tonal Paper sheets (paper/kit.ts tones, no outlines), one glyph per
// family and a corner course tab; the tier is shown as pips under the disc, never by colour alone. Lemon, teal and sky
// sheets carry ink glyphs (contrast picks ink or white per hue); the outline state (Next up) uses --line-strong sheets
// and an --ink-dim glyph. No metals, no emoji.

import type { BadgeFamily } from '../engine/badgeTypes';
import { courseOf } from '../engine/courses';
import { contrast, INK, mix, WHITE } from './paper/kit';

/** §5.7 sheet hues. */
export const FAMILY_HUE: Record<BadgeFamily, string> = {
  F: '#ffd43b', // lemon
  L: '#6d28d9', // purple
  P: '#12c9b4', // teal
  T: '#ff8a3d', // tangerine
  D: '#a78bfa', // lilac
  C: '#3ab8ff', // sky
  R: '#ff5fa2', // pink
  E: '#3ab8ff', // sky
  B: '#12c9b4', // teal
  V: '#12c9b4', // teal
  G: '#a78bfa', // lilac
  S: '#ff5fa2', // pink
  K: '#a78bfa', // lilac (shown under D)
};

/** The glyph ink on a sheet: ink unless white reads better (lemon, teal and sky always take ink). */
export const glyphInk = (hue: string): string => (contrast(INK, hue) >= contrast(WHITE, hue) ? INK : WHITE);

/** One glyph per family, on a 48 grid, filled shapes only. */
const GLYPH: Record<BadgeFamily, string> = {
  F: 'M24 11 L27.6 19.6 L36.8 20.3 L29.8 26.3 L32 35.3 L24 30.4 L16 35.3 L18.2 26.3 L11.2 20.3 L20.4 19.6 Z',
  L: 'M12 36 V30 H19 V24 H26 V18 H33 V12 H37 V36 Z',
  P: 'M13 16 H35 A2 2 0 0 1 37 18 V35 A2 2 0 0 1 35 37 H13 A2 2 0 0 1 11 35 V18 A2 2 0 0 1 13 16 Z M17 12 H20 V19 H17 Z M28 12 H31 V19 H28 Z M15 24 V33 H33 V24 Z',
  T: 'M18 37 L22 11 H26 L30 37 Z M23.2 31 L31.5 16 L33.2 17 L25 32 Z',
  D: 'M24 10 L37 17 L24 24 L11 17 Z M11 23 L24 30 L37 23 L37 26 L24 33 L11 26 Z M11 31 L24 38 L37 31 L37 34 L24 41 L11 34 Z',
  C: 'M13 35 C 13 25, 35 30, 35 20 C 35 15, 29 13, 25 15 L 26 18 C 29 16.5, 32 17.5, 32 20 C 32 27, 10 22, 10 35 Z M33 33 A3 3 0 1 1 33 39 A3 3 0 1 1 33 33 Z M15 10 A3 3 0 1 1 15 16 A3 3 0 1 1 15 10 Z',
  B: 'M12 12 H22 V22 H12 Z M26 12 H36 V22 H26 Z M12 26 H22 V36 H12 Z M26 26 H36 V36 H26 Z',
  R: 'M14 10 H30 L36 16 V38 H14 Z M27 18 V29.5 A3.6 3 -20 1 1 24.6 27 V18 Z',
  E: 'M25 10 C 32 10, 36 15, 36 21 C 36 27, 31 28, 30 33 C 29 37, 26 39, 23 38 C 20 37, 19 34, 21 33 C 23 32, 24 30, 25 28 C 27 25, 30 24, 30 20 C 30 17, 28 15, 25 15 C 21 15, 19 18, 19 21 L 14 21 C 14 15, 19 10, 25 10 Z',
  V: 'M24 9 A6 6 0 0 1 30 15 V24 A6 6 0 0 1 18 24 V15 A6 6 0 0 1 24 9 Z M14 22 H17 A7 7 0 0 0 31 22 H34 A10 10 0 0 1 25.5 32 V36 H30 V39 H18 V36 H22.5 V32 A10 10 0 0 1 14 22 Z',
  G: 'M14 11 H34 A3 3 0 0 1 37 14 V34 A3 3 0 0 1 34 37 H14 A3 3 0 0 1 11 34 V14 A3 3 0 0 1 14 11 Z M18 15 A3 3 0 1 0 18 21 A3 3 0 1 0 18 15 Z M30 27 A3 3 0 1 0 30 33 A3 3 0 1 0 30 27 Z M24 21 A3 3 0 1 0 24 27 A3 3 0 1 0 24 21 Z',
  S: 'M17 12 A5 5 0 1 1 17 22 A5 5 0 1 1 17 12 Z M31 12 A5 5 0 1 1 31 22 A5 5 0 1 1 31 12 Z M8 37 C 8 29, 12 25, 17 25 C 22 25, 26 29, 26 37 Z M22 37 C 23 30, 26 25, 31 25 C 36 25, 40 29, 40 37 Z',
  K: 'M24 9 L37 14 V23 C 37 31, 31 36, 24 39 C 17 36, 11 31, 11 23 V14 Z M24 15 L26 21 H32 L27 24.5 L29 30.5 L24 27 L19 30.5 L21 24.5 L16 21 H22 Z',
};

/** SPEC-BADGES v14: the badges whose family glyph would repeat a sibling's get their own glyph, same grid and style —
 *  Combinations (three notes held together), Rule Plus (the rule and a plus), Expression Range (a hairpin), New
 *  Expression (a fermata). Any other badge shows its family's glyph. */
const BADGE_GLYPH: Record<string, string> = {
  D09: 'M24 9.5 A6.5 6.5 0 1 1 24 22.5 A6.5 6.5 0 1 1 24 9.5 Z M16.5 24 A6.5 6.5 0 1 1 16.5 37 A6.5 6.5 0 1 1 16.5 24 Z M31.5 24 A6.5 6.5 0 1 1 31.5 37 A6.5 6.5 0 1 1 31.5 24 Z',
  D10: 'M10 12 H38 V17.5 H10 Z M21.25 22 H26.75 V27.25 H32 V32.75 H26.75 V38 H21.25 V32.75 H16 V27.25 H21.25 Z',
  D11: 'M10 22.5 L38 12 V15.6 L17 24 L38 32.4 V36 L10 25.5 Z',
  F22: 'M8 31 A16 16 0 0 1 40 31 H35.5 A11.5 11.5 0 0 0 12.5 31 Z M24 24 A3.5 3.5 0 1 1 24 31 A3.5 3.5 0 1 1 24 24 Z',
};

export interface BadgeDiscProps {
  family: BadgeFamily;
  /** The badge's id: a badge with its own glyph (BADGE_GLYPH) shows it instead of the family's. */
  badge?: string;
  size?: number;
  /** Tiers earned (0 for none). */
  tier?: number;
  /** Tiers the def has (1 = single: no pips). */
  of?: number;
  course?: string | null;
  /** Next up rows: the outline state. */
  outline?: boolean;
  /** Accessible name; absent = decorative. */
  label?: string;
  className?: string;
  /** Hide the pips (the caller renders them). */
  noPips?: boolean;
}

/** The pips: filled = earned, one outline = the next tier when it exists. */
export function TierPips({ tier = 0, of = 1, size = 8 }: { tier?: number; of?: number; size?: number }) {
  if (of <= 1) return null;
  const shown = Math.min(of, tier + 1);
  return (
    <span className="bdg-pips" aria-hidden="true">
      {Array.from({ length: shown }, (_, i) => (
        <span key={i} className={i < tier ? 'bdg-pip on' : 'bdg-pip'} style={{ width: size, height: size }} />
      ))}
    </span>
  );
}

export function BadgeDisc({ family, badge, size = 64, tier = 1, of = 1, course, outline = false, label, className, noPips }: BadgeDiscProps) {
  const hue = FAMILY_HUE[family];
  const back = outline ? 'var(--line-strong)' : mix(hue, INK, 0.35);
  const mid = outline ? 'var(--line-strong)' : mix(hue, INK, 0.15);
  const front = outline ? 'var(--card)' : hue;
  const ink = outline ? 'var(--ink-dim)' : glyphInk(hue);
  const tab = course ? courseOf(course).color : null;
  return (
    <span className={`bdg-disc${outline ? ' outline' : ''} ${className ?? ''}`.trim()} style={{ width: size }} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <svg className="badge-art" viewBox="0 0 48 48" width={size} height={size} focusable="false">
        <g className="bdg-sheet s3">
          <rect x="7" y="8" width="34" height="34" rx="11" fill={back} transform="rotate(-9 24 25)" />
        </g>
        <g className="bdg-sheet s2">
          <rect x="7" y="6.5" width="34" height="34" rx="11" fill={mid} transform="rotate(6 24 23.5)" />
        </g>
        <g className="bdg-sheet s1">
          <rect x="7" y="7" width="34" height="34" rx="11" fill={front} stroke={outline ? 'var(--line-strong)' : 'none'} strokeWidth={outline ? 1.4 : 0} />
          <g transform="translate(24 24) scale(0.62) translate(-24 -24)">
            <path d={(badge && BADGE_GLYPH[badge]) || GLYPH[family]} fill={ink} fillRule="evenodd" />
          </g>
          {tab && !outline && <rect x="33" y="5" width="9" height="6" rx="2.4" fill={tab} />}
        </g>
      </svg>
      {!noPips && <TierPips tier={outline ? Math.max(0, tier - 1) : tier} of={of} size={Math.max(5, Math.round(size / 9))} />}
    </span>
  );
}
