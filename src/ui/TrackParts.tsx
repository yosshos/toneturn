// SPEC-MULTI-TRACK v0.4 MT3 (docs/mock-multi-track.html, owner 2026-12-16): the shared screen parts of a course with 1, 2
// or 3 tracks. Every part reads one `TrackLevelsView` (engine/trackLevels.ts `trackLevels`, the one engine call) and
// draws a list of 1, 2 or 3 tracks the same way; the main track comes first (the learner's order). No course literal:
// the tracks are the learner's record, their names the style names (styles.ts STYLE_TEXT).
//
//   • `trackName`, `TrackPairs` ("Classical 5 · Jazz 3": each pair its own unit, the separator outside every isolate),
//     `CourseTrackChip` (the two-line course chip in a course header; nothing with one track).
//   • `HeldLine` (§2.0 rule 4): "Classical is ready for Level 6, held at 5 by Technique · scales (shared): 3 keys left."
//   • `TrackTable` (§2.1 option A): an area per row, a track per column; an S area one merged cell; an area outside a
//     track an empty cell in the normal style (not a mark: no legend item); the legend for every mark shown.
//   • `TrackRadars` (§2.1): one radar per track, only its own areas as axes; side by side (wide) or stacked; no switch.
//   • `TrackHero` (§2.1 hero): one block per track with its own exam hint, then the held line.
//   • `NextStepName`: the one next step (engine/nextStep.ts) in one line, the same words on every screen that names it.
//   • `TrackNextCards` (§2.3 v0.4): "What's next", one card per track (one track: its one card) — one Do next row with Start, what the next level
//     needs (now → needed, what is left), "Already at Level N", the shared tag and its legend, the held sentence.

import { Fragment, type ReactNode } from 'react';
import { isShownArea } from '../engine/progressModel';
import type { CourseId } from '../engine/courses';
import { courseOf } from '../engine/courses';
import type { TrackId } from '../engine/styles';
import { sharedAreas, type TrackLevelsView } from '../engine/trackLevels';
import { heldOf, leftOf, nextStepId, nextSteps, type TrackNext } from '../engine/nextStep';
import { BidiText } from './BidiText';
import type { AreaRow, CourseViewModel } from '../engine/progressView';
import { levelHint, lw, type Lang } from '../engine/levelLabel';
import { countNoun } from '../engine/plural';
import type { GapTarget } from '../engine/practice/keyGaps';
import { isPlacedLevel } from '../engine/workingLevel';
import { LevelRadar } from './SkillMap';
import { PlacedLevel } from './LevelName';
import '../track-parts.css';

const SEP = ' · ';

import { trackName } from './trackName';
import { Area, leftText, NextStepName, subWord } from './NextStepName';
import { isMulti, startingWord, TrackPairs, trackPairsText } from './TrackPairs';
export { trackName, isMulti, TrackPairs, trackPairsText };


/** A list of English area names: each name its own isolate, the separator outside every isolate. */
function AreaList({ course, areas }: { course: CourseId; areas: readonly string[] }) {
  return (
    <>
      {areas.map((a, i) => (
        <Fragment key={a}>
          {i > 0 && SEP}
          <span className="trk-nw">
            <Area course={course} area={a} />
          </span>
        </Fragment>
      ))}
    </>
  );
}


/** §2.7 the course chip in a course header: the course, then its tracks in short form, two lines. Nothing with one track
 *  (one track looks exactly as before). */
export function CourseTrackChip({ view, lang }: { view: TrackLevelsView; lang: Lang }) {
  if (!isMulti(view)) return null;
  return (
    <span className="trk-chip" data-course-track-chip={view.course} aria-label={`${courseOf(view.course).short[lang]}: ${trackPairsText(view, lang)}`}>
      <b>{courseOf(view.course).short[lang]}</b>
      <small>
        <TrackPairs view={view} lang={lang} />
      </small>
    </span>
  );
}

/** The cap mark (held by the shared core). */
export function CapIcon({ size = 13 }: { size?: number }) {
  return (
    <svg className="trk-cap" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 4h14" />
      <path d="M12 21V9" />
      <path d="M7.5 13.5 12 9l4.5 4.5" />
    </svg>
  );
}

const keysLeftWords = (n: number, lang: Lang) => (lang === 'he' ? `${n === 1 ? 'נשאר' : 'נשארו'} ${countNoun(n, 'סולמות', 'he')}` : `${countNoun(n, 'keys', 'en')} left`);

/** §2.0 rule 4 (owner 2026-12-16): "Classical is ready for Level 6, held at 5 by Technique · scales (shared): 3 keys left." */
export function HeldLine({ view, lang }: { view: TrackLevelsView; lang: Lang }) {
  const out = view.tracks.map((t) => ({ t, h: heldOf(t) })).filter((x) => x.h);
  if (!out.length || !isMulti(view)) return null;
  const he = lang === 'he';
  return (
    <>
      {out.map(({ t, h }) => (
        <p className="trk-held" key={t.track} data-held-track={t.track} data-held-by={h!.sub}>
          <CapIcon size={14} />
          <span>
            <b>
              {he ? `${trackName(t.track, lang)} מוכן לרמה ${t.uncapped}, ומוחזק ב־${t.level} על ידי ` : `${trackName(t.track, lang)} is ready for Level ${t.uncapped}, held at ${t.level} by `}
              <Area course={view.course} area={h!.area} />
              {SEP}
              <BidiText text={subWord(h!.sub, lang)} />
            </b>{' '}
            {he ? '(משותף)' : '(shared)'}
            {h!.left > 0 ? `: ${keysLeftWords(h!.left, lang)}.` : '.'}
          </span>
        </p>
      ))}
    </>
  );
}

/** The table's areas: every area shown in any track (not "not measured"), in the area map's order. */
function tableRows(view: TrackLevelsView): { area: string; shared: boolean; cells: { track: TrackId; row: AreaRow | null }[] }[] {
  const S = new Set(sharedAreas());
  const order = view.tracks[0]?.areas.map((a) => a.area) ?? [];
  return order
    .map((area) => ({
      area,
      shared: S.has(area),
      cells: view.tracks.map((t) => {
        const r = t.areas.find((x) => x.area === area);
        return { track: t.track, row: r && isShownArea(r) ? r : null };
      }),
    }))
    .filter((r) => r.cells.some((c) => c.row));
}

function Cell({ row }: { row: AreaRow }) {
  // owner 2026-12-22: the level the test placed the area at, hollow (the table's legend names it)
  if (isPlacedLevel(row.level, row.placed)) return <span className="trk-nc placed" data-placed-level={row.placed as number}>{row.placed}</span>;
  return row.level === null ? <span className="trk-nc off" data-level="" /> : <span className="trk-nc" data-level={row.level}>{row.level}</span>;
}

/** §2.1 option A: an area per row, a track per column. `compact`: the Progress overview's short rows. `onArea`: a tap on
 *  a row opens that area. `onChange`: the "Change" link on the track header (course settings, Tracks row). */
export function TrackTable({ view, lang, compact = false, held = true, legend = true, onArea, onChange }: { view: TrackLevelsView; lang: Lang; compact?: boolean; held?: boolean; legend?: boolean; onArea?: (area: string) => void; onChange?: () => void }) {
  const he = lang === 'he';
  const rows = tableRows(view);
  const n = view.tracks.length;
  const anyHeld = view.tracks.some((t) => heldOf(t));
  const anyPlaced = rows.some((r) => r.cells.some((c) => c.row && isPlacedLevel(c.row.level, c.row.placed)));
  const anyOff = rows.some((r) => r.cells.some((c) => c.row && c.row.level === null && !isPlacedLevel(c.row.level, c.row.placed)));
  const anyShared = rows.some((r) => r.shared);
  return (
    <div className="trk-table-wrap" data-track-table={view.course} data-tracks={view.tracks.map((t) => t.track).join(',')}>
      <div className={`trk-table${compact ? ' cmp' : ''}`} role="table" aria-label={he ? 'רמה בכל תחום לפי מסלול' : 'Level in each area by track'} style={{ gridTemplateColumns: `var(--trk-aw) repeat(${n}, minmax(0, 1fr))` }}>
        <div className="h0" role="columnheader">
          <span>{he ? 'תחום' : 'Area'}</span>
          {onChange && (
            <button type="button" className="trk-change" onClick={onChange} data-track-change="1">
              {he ? 'שינוי' : 'Change'}
            </button>
          )}
        </div>
        {view.tracks.map((t) => (
          <div className="h" role="columnheader" key={t.track} data-tt-track={t.track}>
            <b>{trackName(t.track, lang)}</b>
            <small>
              {t.level === null ? startingWord(lang) : lw('level', lang, { n: t.level })}
              {heldOf(t) && <CapIcon size={12} />}
            </small>
          </div>
        ))}
        {rows.map((r, i) => {
          const last = i === rows.length - 1 ? ' last' : '';
          const tap = onArea ? () => onArea(r.area) : undefined;
          const first = r.cells.find((c) => c.row)?.row;
          return (
            <Fragment key={r.area}>
              <div className={`an${last}${tap ? ' tap' : ''}`} role="rowheader" onClick={tap} data-tt-area={r.area}>
                <Area course={view.course} area={r.area} />
              </div>
              {r.shared && first ? (
                <div className={`span${last}${tap ? ' tap' : ''}`} role="cell" style={{ gridColumn: `span ${n}` }} onClick={tap} data-tt-cell={`${r.area}:shared`}>
                  <Cell row={first} />
                </div>
              ) : (
                r.cells.map((c) => (
                  <div className={`c${last}${tap ? ' tap' : ''}`} role="cell" key={c.track} onClick={tap} data-tt-cell={`${r.area}:${c.track}`}>
                    {c.row && <Cell row={c.row} />}
                  </div>
                ))
              )}
            </Fragment>
          );
        })}
      </div>
      {held && <HeldLine view={view} lang={lang} />}
      {legend && (anyShared || anyHeld || anyOff || anyPlaced) && (
        <div className="trk-lg" data-track-legend="1">
          <span className="t">{he ? 'סימנים' : 'Marks'}</span>
          {anyShared && (
            <span>
              <i className="sw-band" />
              {he ? 'נספר בכל המסלולים' : 'Counts in every track'}
            </span>
          )}
          {anyHeld && (
            <span>
              <CapIcon size={12} />
              {he ? 'מוחזק על ידי הליבה המשותפת' : 'Held by the shared core'}
            </span>
          )}
          {anyPlaced && (
            <span data-track-legend-placed="1">
              <i className="lv-marker hollow lb-lg-placed" aria-hidden="true" />
              {lw('placedLegend', lang)}
            </span>
          )}
          {anyOff && (
            <span>
              <i className="sw-off" />
              {he ? 'הרמה הראשונה בדרך' : 'First level in progress'}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

/** §2.1 one radar per track (owner 2026-12-16): only the track's own areas as axes; titled with the track and its level;
 *  `row`: side by side (1280), else stacked (390). One line names the shared areas. */
export function TrackRadars({ view, lang, row = false }: { view: TrackLevelsView; lang: Lang; row?: boolean }) {
  const he = lang === 'he';
  const S = sharedAreas();
  const shared = (view.tracks[0]?.areas ?? []).filter((a) => S.includes(a.area) && a.status !== 'not-measured').map((a) => a.area);
  return (
    <div className="trk-radars-wrap" data-track-radars={view.tracks.length}>
      <div className={`trk-radars${row ? ' row' : ''}`}>
        {view.tracks.map((t) => {
          const areas = t.areas.filter((a) => isShownArea(a));
          const fake = { interim: false, level: { level: t.level } } as unknown as CourseViewModel;
          return (
            <div key={t.track} data-track-radar={t.track}>
              <p className="trk-rt">
                <bdi>{trackName(t.track, lang)}</bdi> <small>{t.level === null ? startingWord(lang) : lw('level', lang, { n: t.level })}</small>
              </p>
              <LevelRadar view={fake} areas={areas} lang={lang} labels />
            </div>
          );
        })}
      </div>
      {shared.length > 0 && (
        <p className="trk-note">
          {he ? (
            <>
              <AreaList course={view.course} areas={shared} />
              {shared.length === 1 ? ' משותף: אותו דבר בכל רדאר.' : ' משותפים: אותו דבר בכל רדאר.'}
            </>
          ) : (
            <>
              {shared.map((a, i) => (
                <Fragment key={a}>
                  {i > 0 && (i === shared.length - 1 ? ' and ' : ', ')}
                  <Area course={view.course} area={a} />
                </Fragment>
              ))}
              {shared.length === 1 ? ' is shared: the same in each radar.' : ' are shared: the same in each radar.'}
            </>
          )}
        </p>
      )}
    </div>
  );
}

/** A track's exam hint (§2.1 hero): the course's grades for a classical-style track; ABRSM Jazz piano grades only up to
 *  Grade 5 (above it the hint is left out, never invented). */
function trackHint(course: CourseId, track: TrackId, level: number | null, lang: Lang): string | null {
  if (level === null || level < 1) return null;
  if (track === 'jazz') return level <= 5 ? `≈ ABRSM Jazz ${level}` : null;
  return levelHint(course, level, lang);
}

/** §2.1 the hero with tracks: one block per track (its level, its own exam hint), then the held line. */
export function TrackHero({ view, lang, after }: { view: TrackLevelsView; lang: Lang; after?: ReactNode }) {
  const he = lang === 'he';
  return (
    <section className="k-card pv-hero trk-hero" data-track-hero={view.course} data-course-level={view.tracks.map((t) => t.level ?? '').join(',')}>
      <p className="trk-hero-k">
        <b>{courseOf(view.course).short[lang]}</b>
      </p>
      <div className="trk-blocks">
        {view.tracks.map((t) => {
          const h = trackHint(view.course, t.track, t.level, lang);
          return (
            <div className="trk-block" key={t.track} data-hero-track={t.track} data-level={t.level ?? ''}>
              <small>
                {trackName(t.track, lang)}
                {SEP}
                {he ? 'רמה' : 'Level'}
              </small>
              {t.level === null ? <span className="trk-start">{he ? 'הרמה הראשונה בדרך' : 'First level in progress'}</span> : (
                <span className="trk-big">
                  {t.level}
                  {heldOf(t) && <CapIcon size={18} />}
                </span>
              )}
              <span className="trk-hint">{h ? <bdi dir="ltr">{h}</bdi> : ' '}</span>
            </div>
          );
        })}
      </div>
      <HeldLine view={view} lang={lang} />
      {view.tracks.some((t) => heldOf(t)) && (
        <div className="trk-lg">
          <span className="t">{he ? 'סימנים' : 'Marks'}</span>
          <span>
            <CapIcon size={12} />
            {he ? 'מוחזק על ידי הליבה המשותפת' : 'Held by the shared core'}
          </span>
        </div>
      )}
      {after}
    </section>
  );
}

// ------------------------------------------------------------------------------------------------ What's next (§2.3)

/** §2.3 v0.4: "What's next", one card per track (main first): stacked at 390, side by side when wide. */
export function TrackNextCards({ view, lang, onOpenGap, onArea }: { view: TrackLevelsView; lang: Lang; onOpenGap?: (t: GapTarget) => void; onArea?: (area: string) => void }) {
  const he = lang === 'he';
  const cards = nextSteps(view);
  if (!cards.length) return null;
  const n = view.tracks.length;
  // one track: every practice counts in it, so "shared" says nothing
  const S = new Set(n > 1 ? sharedAreas() : []);
  const tag = (
    <span className="trk-tag" data-shared-tag="1">
      {n === 2 ? (he ? 'משותף · נספר בשניהם' : 'Shared · counts for both') : he ? 'משותף · נספר בכולם' : 'Shared · counts for all'}
    </span>
  );
  const usesTag = cards.some((c) => (c.doNext && S.has(c.doNext.area)) || c.need.some((r) => S.has(r.area)));
  const start = (c: TrackNext) => {
    const g = c.step?.target;
    if (g && onOpenGap) return () => onOpenGap(g);
    return onArea && c.doNext ? () => onArea(c.doNext!.area) : undefined;
  };
  return (
    <div className="trk-next" data-track-next={n}>
      <div className="trk-next-cards" style={{ ['--trk-n' as string]: String(cards.length) }}>
        {cards.map((c) => {
          const tn = trackName(c.track, lang);
          const d = c.doNext;
          // (a held track's Do next names the holding sub-skill and its keys left: "Technique · scales", "3 keys left")
          const dl = d ? leftText(c.step, d, lang) : null;
          const onlyDo = !!c.held && c.need.length === 1 && c.need[0] === d;
          const go = d ? start(c) : undefined;
          const lvTo = lw('level', lang, { n: c.to });
          const na = c.need.length;
          // (Level 0 is "First steps", never a zero)
          const enAt = c.to > 0 ? String(c.to) : lvTo;
          const head = na === 1 ? (he ? `ל${lvTo}: עוד ${countNoun(1, 'תחומים', 'he')} ב${lvTo}` : `For ${lvTo}: 1 more area at ${enAt}`) : c.all ? (he ? `ל${lvTo}: ${na} התחומים האלה ב${lvTo}` : `For ${lvTo}: these ${countNoun(na, 'areas', 'en')} at ${enAt}`) : he ? `ל${lvTo}: עוד ${countNoun(na, 'תחומים', 'he')} ב${lvTo}` : `For ${lvTo}: ${na} more areas at ${enAt}`;
          return (
            <section className="k-card trk-nx" key={c.track} data-next-card={c.track} data-next-to={c.to}>
              <div className="trk-nx-h">
                <b>
                  {tn}
                  {SEP}
                  {he ? 'הבא: ' : 'next: '}
                  {lvTo}
                </b>
                {c.placed !== undefined ? <PlacedLevel n={c.placed} lang={lang} /> : c.now !== null && <small>{he ? `עכשיו ${lw('level', lang, { n: c.now })}` : `now Level ${c.now}`}</small>}
              </div>
              {c.held && (
                <p className="trk-nx-held" data-next-held={c.held.sub}>
                  {he ? <BidiText text={`${tn} מוכן ל${lvTo} כש־${subWord(c.held.sub, lang)} יגיע ל־${c.to}`} /> : `${tn} is ready for Level ${c.to} once ${subWord(c.held.sub, lang)} reach ${c.to}`}
                  {c.held.left > 0 ? `: ${keysLeftWords(c.held.left, lang)}.` : '.'}
                </p>
              )}
              {d && (
                <div className="trk-nx-do" data-next-do={d.area} data-next-step-of={nextStepId(c)}>
                  <span className="t">
                    <small>{he ? 'הצעד הבא' : 'Do next'}</small>
                    <b>
                      <Area course={view.course} area={d.area} />
                      {dl?.what && (
                        <>
                          {SEP}
                          {dl.what}
                        </>
                      )}
                    </b>
                    {dl?.line && <span data-next-left="1">{dl.line}</span>}
                    {S.has(d.area) && <span className="tg">{tag}</span>}
                  </span>
                  {go && (
                    <button type="button" className="trk-go" onClick={go} data-next-start={d.area}>
                      {he ? 'להתחיל' : 'Start'}
                    </button>
                  )}
                </div>
              )}
              {!onlyDo && c.need.length > 0 && (
                <div className="trk-nx-need">
                  <div className="nh">{head}</div>
                  {c.need.map((r) => {
                    const l = leftText(leftOf(r, c.to), r, lang);
                    return (
                      <div className="nr" key={r.area} data-next-need={r.area}>
                        <span className="t">
                          <b>
                            <Area course={view.course} area={r.area} />
                          </b>
                          {(l.line || S.has(r.area)) && (
                            <small>
                              {l.line && (l.what ? `${l.what}: ${l.line}` : l.line)}
                              {S.has(r.area) && <> {tag}</>}
                            </small>
                          )}
                        </span>
                        {/* the first level is "first steps", never the number 0 (the head says it) */}
                        <bdi dir="ltr" className="lv">
                          {c.to === 0 ? null : r.level === null ? (he ? `${c.to} ←` : `→ ${c.to}`) : he ? `${c.to} ← ${r.level}` : `${r.level} → ${c.to}`}
                        </bdi>
                      </div>
                    );
                  })}
                  {c.also.length > 0 && (
                    <p className="trk-nx-also">
                      {he ? 'או, במקום אחד מהם: ' : 'Or, in place of one of them: '}
                      <AreaList course={view.course} areas={c.also} />
                    </p>
                  )}
                </div>
              )}
              {c.have.length > 0 && (
                <p className="trk-nx-have" data-next-have={c.have.length}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M5 12.5l4.5 4.5L19 7.5" />
                  </svg>
                  <span>
                    {he ? `כבר ב${lvTo}: ` : `Already at Level ${c.to}: `}
                    <AreaList course={view.course} areas={c.have} />
                  </span>
                </p>
              )}
            </section>
          );
        })}
      </div>
      {usesTag && (
        <div className="trk-lg" data-next-legend="1">
          <span className="t">{he ? 'סימנים' : 'Marks'}</span>
          <span>
            {tag}
            {he ? 'תחום אחד לכל המסלולים: תרגול אחד נספר בכל אחד' : 'one area for every track: one practice counts in each'}
          </span>
        </div>
      )}
    </div>
  );
}

// ------------------------------------------------------------------------------------------------ the week per track (§3.6)

const TRACK_SWATCH = ['var(--teal, #7fd8c4)', 'var(--lilac, #a7a4ea)', 'var(--pink, #f6a6c1)'];

/** §3.6 (owner Q8): the week's minutes per track, information only — a split bar of the tracks practised, its legend,
 *  then one positive line per track with its next goal. A track with no minutes this week gets only its next goal:
 *  never a zero, a "0 min" or a guilt line. */
export function TrackWeek({ view, lang, minutes }: { view: TrackLevelsView; lang: Lang; minutes: readonly { track: TrackId; minutes: number }[] }) {
  if (!isMulti(view)) return null;
  const he = lang === 'he';
  const color = (t: TrackId) => TRACK_SWATCH[view.tracks.findIndex((x) => x.track === t) % TRACK_SWATCH.length];
  const played = minutes.filter((m) => Math.round(m.minutes) >= 1);
  const tot = played.reduce((a, m) => a + m.minutes, 0);
  const nexts = nextSteps(view).filter((x) => !!x.doNext);
  if (!played.length && !nexts.length) return null;
  return (
    <section className="k-card trk-week" data-track-week={played.map((m) => `${m.track}:${Math.round(m.minutes)}`).join(',')}>
      <div className="c2-gt" style={{ margin: '0 0 4px' }}>
        {he ? 'דקות המסלולים השבוע' : 'Track minutes this week'}
      </div>
      {played.length > 0 && (
        <>
          <div className="trk-split" aria-hidden="true">
            {played.map((m) => (
              <i key={m.track} style={{ width: `${(m.minutes / tot) * 100}%`, background: color(m.track) }} />
            ))}
          </div>
          <div className="trk-lg" style={{ marginTop: 6 }}>
            {played.map((m) => (
              <span key={m.track}>
                <i className="sw-c" style={{ background: color(m.track) }} />
                {trackName(m.track, lang)} <bdi dir="ltr">{Math.round(m.minutes)}</bdi> {he ? 'דק׳' : 'min'}
              </span>
            ))}
          </div>
        </>
      )}
      {nexts.map((x) => {
        return (
          <p className="trk-week-next" key={x.track} data-week-next={x.track}>
            {he ? `הבא ב${trackName(x.track, lang)}: ` : `Next in ${trackName(x.track, lang)}: `}
            <NextStepName next={x} lang={lang} />
            {` (${lw('level', lang, { n: x.to })})`}
          </p>
        );
      })}
    </section>
  );
}
