// The live timing meter, "pocket" (COURSE-FEEDBACK-UI §4.1, slice 5), redrawn 2026-12-06 in the Paper language
// (SPEC-PLAYBACK-VISUAL §6; the owner read the old ink-outlined strip — ◂ ▭ ▸ and four empty boxes — as a placeholder):
// - the beat: one tonal sheet a beat of the bar, the beat now filled deep violet; during the count-in the sheets fill one
//   by one and the number counts down beside them — readable at a glance;
// - the pocket, only while playing: one soft sheet a hand (or limb), the window a deeper band in its middle, the running
//   mean of the last notes a filled dot (teal inside, tangerine early, violet late), "early" / "late" quiet at the ends;
//   no outlines, no arrows. Before the take the strip is the beat sheets and the tempo.
// LTR like the music, aria-hidden (the count-in is spoken once).

import type { ReactNode } from 'react';
import { HANDS_CHIP_MS, type LiveTake, type PocketRow } from '../engine/drills/liveGrade';
import { CountInTag, countInBarAt } from './CountInTag';

type Lang = 'he' | 'en';
const ROW_LABEL: Record<Lang, Record<PocketRow['key'], string>> = {
  en: { R: 'R', L: 'L', RH: 'R', LH: 'L', RF: 'K', LF: 'H' },
  he: { R: 'י', L: 'ש', RH: 'י', LH: 'ש', RF: 'ק', LF: 'ה' },
};

const side = (mean: number, win: number): 'ok' | 'early' | 'late' => (Math.abs(mean) <= win ? 'ok' : mean < 0 ? 'early' : 'late');

/**
 * The count-in at click `i` (−1 = not counting): the cells lit in its bar and the number shown (beats left in that bar,
 * ending on 1). Full bars first; a count-in that is not whole bars (before a pickup) ends with the short bar.
 */
export function countInCell(i: number, meter: number, countIn: number): { counted: number; left: number } {
  if (i < 0) return { counted: 0, left: 1 };
  const m = Math.max(1, meter);
  const full = Math.floor(countIn / m) * m;
  if (i < full || full === countIn) {
    const k = i % m;
    return { counted: k + 1, left: Math.max(1, m - k) };
  }
  const j = i - full;
  return { counted: j + 1, left: Math.max(1, countIn - full - j) };
}

export function PocketMeter({ live, phase, beat, meter, countIn, lang, idle, rows: rowKeys = [], ciBars = 0, ciCtl }: { /** Owner 2026-12-14: the count-in's whole bars (clickPlan `bars`), said before the take and while it runs (CountInTag); 0 = none. */ ciBars?: number; /** The quick toggle beside the tag before the take (CountInToggle). */ ciCtl?: ReactNode; /** Count-in clicks: the click plan's (drills/timeline clickPlan — one bar, two when slow). */ countIn: number; live: LiveTake | null; phase: 'ready' | 'count' | 'play'; /** Click index of the take (count-in first; −1 idle). */ beat: number; meter: number; lang: Lang; /** Shown before the take (the tempo). */ idle: React.ReactNode; /** The rows the take will have (drawn empty before the first notes). */ rows?: PocketRow['key'][] }) {
  const win = live?.win ?? 40;
  const range = Math.max(60, win * 2.2);
  const rows: PocketRow[] = live?.rows.length ? live.rows : rowKeys.map((key) => ({ key, mean: null }));
  const lines = rows.length ? rows : [{ key: 'R' as const, mean: live?.mean ?? null }];
  /** A share (0–1) of the track for an offset in ms. */
  const at = (d: number) => 0.5 + Math.max(-1, Math.min(1, d / range)) / 2;
  const cells = Math.max(1, Math.min(7, meter));
  const inPlay = phase === 'play' ? (((beat - meter * Math.ceil(countIn / meter)) % meter) + meter) % meter : -1;
  // a count-in of several bars counts each bar down on its own (3 2 1, 3 2 1); before a pickup the short last bar
  // counts down to 1 too (3/4 with a one-beat pickup: 3 2 1 2 1 — the pickup is the bar's last beat)
  const { counted, left } = countInCell(phase === 'count' ? Math.max(0, beat) : -1, meter, countIn);
  const he = lang === 'he';
  const hands = phase === 'play' && rows.some((r) => r.key === 'L') && live?.hands && live.hands.abs > HANDS_CHIP_MS ? live.hands : null;
  // nothing to show before the take (the host shows the tempo itself): no empty row
  if (phase === 'ready' && idle === null && !ciBars) return null;
  return (
    <div className={`drill-beat pocket ${phase} k-tf-keep`} dir="ltr" data-pocket={phase} data-pocket-rows={rows.length || undefined} data-pocket-mean={live?.mean === null || live?.mean === undefined ? undefined : Math.round(live.mean)} data-streak={live?.streak ?? undefined}>
      {/* The count-in, spoken once a beat (the strip itself is hidden from screen readers). */}
      <span className="sr-summary" aria-live="polite">
        {phase === 'count' ? (he ? `ספירה ${left}` : `Count-in ${left}`) : ''}
      </span>
      {/* Keyed by the click: a new child each beat (the e2e kit tests listen for it). */}
      {/* 2026-12-09 (owner review): before the take the empty beat sheets read as stray squares; they appear with the count-in */}
      {phase !== 'ready' && <span className="pm-beats" key={beat} aria-hidden="true" data-beat-now={phase === 'play' ? inPlay + 1 : phase === 'count' ? counted : undefined}>
        {Array.from({ length: cells }, (_, k) => (
          <i key={k} className={k < counted ? 'on' : k === inPlay ? 'on now' : ''} />
        ))}
      </span>}
      {phase === 'play' ? (
        <span className="pm-track" aria-hidden="true">
          {lines.map((r) => (
            <span key={r.key} className="pm-row" data-row={rows.length ? r.key : undefined}>
              {rows.length > 1 && <b className="pm-lab">{ROW_LABEL[lang][r.key]}</b>}
              <span className="pm-sheet">
                <span className="pm-win" style={{ left: `${(at(-win) * 100).toFixed(1)}%`, width: `${((at(win) - at(-win)) * 100).toFixed(1)}%` }} />
                {r.mean !== null && <i className={`pm-needle ${side(r.mean, win)}`} style={{ left: `${(at(r.mean) * 100).toFixed(1)}%` }} />}
              </span>
            </span>
          ))}
          <span className="pm-ends">
            <small>{he ? 'מוקדם' : 'early'}</small>
            <small>{he ? 'מאוחר' : 'late'}</small>
          </span>
        </span>
      ) : (
        <span className="pm-track pm-rest" aria-hidden="true" />
      )}
      {/* Hands together (§4.1): the RH − LH gap as a small ⇆ chip, only outside 30 ms; the leading hand's letter beside it. */}
      {hands && (
        <span className="pm-hands" data-hands={Math.round(hands.abs)} data-hands-lead={hands.mean > 0 ? 'L' : 'R'}>
          <span aria-hidden="true">⇆</span>
          <b>{Math.round(hands.abs)}</b>
          <small>{ROW_LABEL[lang][hands.mean > 0 ? 'L' : 'R']}</small>
        </span>
      )}
      <span className="pm-lead" dir="auto">
        {/* 2026-12-11 screenshot review: a bare "3" beside four squares read as a score — the count-in says it is one */}
        {phase === 'count' ? (
          <span className="pm-count-wrap" data-pm-count={left}>
            {ciBars ? <small className="pm-count-lab"><CountInTag bars={ciBars} lang={lang} at={countInBarAt(beat, meter, ciBars)} /></small> : <small className="pm-count-lab">{he ? 'ספירה' : 'Count-in'}</small>}
            <b className="pm-count">{left}</b>
          </span>
        ) :phase === 'play' ? (live && live.streak >= 2 ? <span className="pm-streak"><bdi dir="ltr">{live.streak}</bdi> {he ? 'ברצף' : 'in a row'}</span> : null) : ciBars ? (
          <span className="pm-idle" data-pm-idle="1">
            <CountInTag bars={ciBars} lang={lang} />
            {ciCtl}
            {idle !== null && idle !== undefined ? <span className="pm-idle-tempo">{idle}</span> : null}
          </span>
        ) : idle}
      </span>
    </div>
  );
}
