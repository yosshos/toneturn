// SPEC-MULTI-TRACK §2.0 rule 3: a track's name in the UI language (the style name: Classical / קלאסי, Jazz / ג׳אז).
// Its own light module, so app chrome (the workout card, the picker) reads it without the progress screens.
import { STYLE_TEXT, type StyleId, type TrackId } from '../engine/styles';
import type { Lang } from '../engine/levelLabel';

export const trackName = (t: TrackId, lang: Lang): string => STYLE_TEXT[t as StyleId]?.[lang] ?? t;
