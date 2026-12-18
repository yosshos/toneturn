// SPEC-MULTI-TRACK §2.0 rule 3: a track's name in the UI language (the style name: Classical / קלאסי, Jazz / ג׳אז).
// Its own light module, so app chrome (the workout card, the picker) reads it without the progress screens.
import { STYLE_TEXT, type StyleId, type TrackId } from '../engine/styles';
import { TRACK_DEFS, type TrackDef } from '../engine/registry';
import type { Lang } from '../engine/levelLabel';

/** SPEC-COURSE-ENTRY §3.1: a style row's name from STYLE_TEXT, any other row's own `name` (stored once). */
export const trackName = (t: TrackId, lang: Lang): string => (TRACK_DEFS[t] as TrackDef | undefined)?.name?.[lang] ?? STYLE_TEXT[t as StyleId]?.[lang] ?? t;
