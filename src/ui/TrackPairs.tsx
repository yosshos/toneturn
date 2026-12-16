// SPEC-MULTI-TRACK §2.0 rules 2, 3, 5: the short form of a course's tracks ("Classical 5 · Jazz 3"): each "track + level"
// pair its own unit, the separator outside it; a track with no level yet is never "0" or a dash. A light module: app
// chrome (the top bar's course chip) reads it without the progress screens.
import { Fragment } from 'react';
import type { TrackLevelsView } from '../engine/trackLevels';
import type { Lang } from '../engine/levelLabel';
import { trackName } from './trackName';

const SEP = ' · ';

/** More than one track: the screens draw the per-track parts; one track looks exactly as before (§2.0 rule 2). */
export const isMulti = (v: TrackLevelsView | null | undefined): v is TrackLevelsView => !!v && v.tracks.length > 1;

/** §2.0 rule 5: a track with no level yet is never "0" or a dash. */
export const startingWord = (lang: Lang) => (lang === 'he' ? 'בהתחלה' : 'starting');

/** "Classical 5 · Jazz 3": each "track + level" pair its own unit; the separator outside it. */
export function TrackPairs({ view, lang }: { view: TrackLevelsView; lang: Lang }) {
  return (
    <>
      {view.tracks.map((t, i) => (
        <Fragment key={t.track}>
          {i > 0 && SEP}
          <span className="trk-pair" data-track-pair={t.track} data-level={t.level ?? ''}>
            {trackName(t.track, lang)} {t.level ?? startingWord(lang)}
          </span>
        </Fragment>
      ))}
    </>
  );
}
/** The same pairs as plain text (aria labels, tests). */
export const trackPairsText = (view: TrackLevelsView, lang: Lang): string => view.tracks.map((t) => `${trackName(t.track, lang)} ${t.level ?? startingWord(lang)}`).join(SEP);

