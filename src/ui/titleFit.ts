// A screen header's title size step, shared by every header whose title may be long (the piece coach's header, the drill
// run's header): kit.css .fit-title sets the steps — 's' the header's own size, 'm' a step smaller under 360 px, 'l' a
// step smaller on every phone — with a balanced wrap, so the title takes two lines at most and is never clamped.
// Each header names its own box through its thresholds (characters); the sizes are its CSS variables (--fit-s, --fit-l).

export type TitleLen = 's' | 'm' | 'l';
export type TitleSteps = { /** Over this many characters: the small size under 360 px. */ m: number; /** Over this many: small on every phone. */ l: number };

/** The piece header (20 px title beside the portrait): a 15–24 character Hebrew title wrapped at 20 px on a 320 px phone
 *  (review 2026-12-10). */
export const PIECE_TITLE_STEPS: TitleSteps = { m: 14, l: 24 };
/** The drill run's header (2026-12-11 screenshot review: "קדנצה D מז׳ור" took two lines and its details two more at
 *  320 px): its title shares the row with Back and three or four icons — about 100 px at 320 px, 160 px at 390 px. */
export const RUN_TITLE_STEPS: TitleSteps = { m: 12, l: 30 };

/** Bidi isolates, marks and joiners are not characters on screen. */
const INVISIBLE = /[‎‏⁠⁦-⁩]/g;

/** The size step of a title (its visible characters against the header's thresholds). Pure. */
export const titleLen = (t: string, steps: TitleSteps = PIECE_TITLE_STEPS): TitleLen => {
  const n = t.replace(INVISIBLE, '').length;
  return n > steps.l ? 'l' : n > steps.m ? 'm' : 's';
};
