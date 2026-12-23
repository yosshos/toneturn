// The review after a take (COURSE-FEEDBACK-UI §4.1, slice 2) — replaces TakeResult. One screen at 320×720: one verdict
// line, three chips (Notes, Time, Even), Again / Loop / Next. The charts, the legend and the detail lines sit behind
// "Why?" in a sheet. A weak take shows only the total and one suggestion. No jargon (no "CV", no "vel SD").

import { lineOnly } from '../engine/drills/handsServed';
import { Fragment, useState, type ReactNode } from 'react';
import type { Drill, DrillCalibration, TakeMetrics, WhyLine } from '../engine/drills/types';
import { MT } from '../i18n/measureText';
import { limbChips, reviewOf, type Review } from '../engine/drills/review';
import { easierOffer } from '../engine/tempo/step';
import type { DrumVoice } from '../engine/drills/types';

/** Short drum names for the per-drum chips (slice 6). */
const DRUM_SHORT: Partial<Record<DrumVoice, { en: string; he: string }>> = {
  kick: { en: 'Kick', he: 'קיק' },
  snare: { en: 'Snare', he: 'סנר' },
  hihat: { en: 'Hat', he: 'היי־האט' },
  hhPedal: { en: 'Hat foot', he: 'פדל' },
  ride: { en: 'Ride', he: 'רייד' },
  crash: { en: 'Crash', he: 'קראש' },
  tom1: { en: 'Tom', he: 'טום' },
  tom2: { en: 'Tom 2', he: 'טום 2' },
  tom3: { en: 'Floor', he: 'טום רצפה' },
};
import { drumLimbLine } from '../engine/drills/drumAnalyze';
import { EvennessStrip, MarkLegend, VelocityCurve } from './DrillTake';
import { isFromSymbols } from '../engine/drills/symbolsView';
import { KeepButton } from './encore/bits';
import { Button, Chip, Sheet } from './kit';
import { RecLink } from './Recordings'; // My recordings: every take is kept (SPEC-PHRASE-STUDIO §6.3)
import { TouchLines } from './TouchLines';
import { honestLines, UNCAL_LINE } from '../engine/drills/notMeasured';
import { OutputLagLine } from './OutputLagLine';
import { missWhy } from '../engine/diagnose/missWhy';
import { inputSource } from '../speech/inputSource';

type Lang = 'he' | 'en';

const TX = {
  en: { clean: 'Clean', almost: 'Almost', not: 'Not yet', notes: 'Notes', time: 'Time', even: 'Even', early: 'a bit early', late: 'a bit late', ontime: 'on time', again: 'Again', next: 'Next', why: 'Why?', close: 'Close', wait: 'Same tempo — wait for the click', free: 'Once in free time', loop: 'Loop', hands: 'Hands together', pedal: 'Pedal', chords: 'Full chords', ms: 'ms', of: 'of' },
  he: { clean: 'נקי', almost: 'כמעט', not: 'עוד לא', notes: 'תווים', time: 'זמן', even: 'אחידות', early: 'קצת מוקדם', late: 'קצת מאוחר', ontime: 'בזמן', again: 'שוב', next: 'הבא', why: 'למה?', close: 'סגירה', wait: 'אותו טמפו — לחכות לקליק', free: 'פעם אחת בלי קצב', loop: 'לולאה', hands: 'שתי הידיים יחד', pedal: 'פדל', chords: 'אקורדים מלאים', ms: 'מ״ש', of: 'מתוך' },
};

/** Text with "♩ 66" / "♪ 120" kept whole and left-to-right inside a Hebrew line (the tempo jumped to the line start). */
export function isoTempo(text: string): ReactNode {
  const parts = text.split(/([♩♪]\s?\d+(?:\s?[→–-]\s?[♩♪]?\s?\d+)?)/);
  return parts.map((p, i) =>
    i % 2 ? (
      <bdi key={i} dir="ltr" className="tempo-iso">
        {p}
      </bdi>
    ) : (
      p
    ),
  );
}

/**
 * The Why? sheet's header: the verdict word for a clean or void take; otherwise the take's one diagnosis line (missWhy:
 * measured against its target, "Bar 1: G♭ instead of G"), short — the reason after " — " is in the lines below. Owner
 * rule 2026-12-11: never a bare "Not yet".
 */
export function sheetTitle(m: TakeMetrics, word: string, voided: boolean, lang: 'en' | 'he'): string {
  if (voided || m.verdict === 'clean') return word;
  return missWhy(m)[lang].split(' — ')[0];
}

/** The take's verdict word (the one table: this review, and the take games on the shared take path). */
export const verdictWord = (v: TakeMetrics['verdict'], lang: Lang): string => (v === 'clean' ? TX[lang].clean : v === 'almost' ? TX[lang].almost : TX[lang].not);

/** The not-right notes, counted: none right says what is left to fix, never "0 of n" (no discouraging zero). */
export function notesSummary(ok: number, total: number, lang: 'en' | 'he'): string {
  if (ok > 0) return lang === 'he' ? `${ok} מתוך ${total} תווים נכונים.` : `${ok} of ${total} notes right.`;
  return lang === 'he' ? `${total} תווים לתיקון.` : `${total} notes to fix.`;
}

/**
 * The first voicing fault's Why? lines (SPEC-VOICING-ENGINE §8.2). The voicing line is its name in one isolate, then the
 * degrees low to high as separate tokens joined by ", " outside any isolate (no isolate holds a list): Hebrew reads
 * "G: 1, 11, 5". A degree with a sign ("♭9") is its own left-to-right isolate.
 */
export function VxWhyList({ lines, lang }: { lines: readonly WhyLine[]; lang: 'en' | 'he' }) {
  return (
    <ul className="tr-detail" data-vx-why={lines.length}>
      {lines.map((l) => (
        <li key={l.en} dir={lang === 'he' ? 'rtl' : 'ltr'}>
          {l.name && l.degs ? (
            <>
              <bdi data-vx-name="1">{l.name[lang]}</bdi>:{' '}
              {l.degs.map((d, i) => (
                <Fragment key={d}>
                  {i > 0 && ', '}
                  {/^\d+$/.test(d) ? d : <bdi dir="ltr">{d}</bdi>}
                </Fragment>
              ))}
            </>
          ) : (
            l[lang]
          )}
        </li>
      ))}
    </ul>
  );
}

/** The mini timing meter: the window box, the mean as a head (◂ early … late ▸), LTR always. */
function TimeMeter({ r }: { r: NonNullable<Review['time']> }) {
  const W = 64;
  const clamp = Math.max(-60, Math.min(60, r.mean));
  const x = W / 2 + (clamp / 60) * (W / 2 - 6);
  return (
    <svg className="tr-meter" viewBox={`0 0 ${W} 14`} aria-hidden="true" style={{ direction: 'ltr' }}>
      <line x1={2} x2={W - 2} y1={7} y2={7} className="tr-axis" />
      <rect x={W / 2 - 9} y={2} width={18} height={10} rx={3} className="tr-win" />
      <ellipse cx={x} cy={7} rx={4.6} ry={3.4} transform={`rotate(-20 ${x} 7)`} className={`tr-needle ${r.tendency}`} />
    </svg>
  );
}

/** Five waveform bars (the v2 progress motif): the evenness grade. */
function EvenBars({ grade }: { grade: number }) {
  const hs = [5, 9, 12, 9, 6];
  return (
    <svg className="tr-even" viewBox="0 0 34 14" aria-hidden="true">
      {hs.map((h, i) => (
        <rect key={i} x={i * 7 + 1} y={14 - h} width={5} height={h} rx={1.5} className={i < grade ? 'on' : ''} />
      ))}
    </svg>
  );
}

export function TakeReview({
  m,
  lang,
  onAgain,
  onSlower,
  onNext,
  onFree,
  onLoop,
  loopLabel,
  free = false,
  next,
  nextLabel,
  lastTake,
  children,
  foldMore = false,
  onKeep,
  share,
  fingering,
  drill,
  cal,
  diagLine,
  voided = false,
  cause,
}: {
  /** SPEC-PRESENTATION-MODES §4.1: the cause line of a miss (another mode of the item was clean in the window). */
  cause?: ReactNode;
  /** SPEC-DIAGNOSTIC-FEEDBACK §6.1: the diagnosis line (with Show me) in place of the verdict word "Not yet". */
  diagLine?: ReactNode;
  /** §5.5: a void — neither a pass nor a failure (the review is neutral). */
  voided?: boolean;
  /** B14: the drill and calibration, so the "Why?" sheet's velocity row matches the live bars. */
  drill?: Drill;
  cal?: DrillCalibration;
  /** "Other fingering?" (OwnFingeringLink): a small text action beside "Why?" — the row it shares adds no height. */
  fingering?: ReactNode;
  /** Encore (SPEC-PHRASE-STUDIO §4.1): "Keep this phrase" — a small icon button beside Again / Loop / Next. */
  onKeep?: () => void;
  /** A clean take at a tempo (owner 2026-11-22): the small share action, in the actions row (adds no height). */
  share?: ReactNode;
  /** A previous take of the same item exists: the "Last take" toggle (its ticks faded under this take's). */
  lastTake?: { on: boolean; onToggle: () => void };
  /** The Next button's word ("Whole item" after a loop). */
  nextLabel?: string;
  m: TakeMetrics;
  lang: Lang;
  onAgain: () => void;
  onSlower?: () => void;
  onNext?: () => void;
  /** A badly missed timed take: one take in free time (rubato.ts). */
  onFree?: () => void;
  /** Loop the selected / worst bars (slice 3). */
  onLoop?: () => void;
  /** "3–4": the bars the Loop button plays. */
  loopLabel?: string;
  /** A free-time take: notes only, no timing numbers. */
  free?: boolean;
  /** The ladder's line (tempo step), shown under the verdict. */
  next?: string;
  /** Extra one-line results (rule cards, phrasing): shown compactly under the chips. */
  children?: ReactNode;
  /** Fold the children behind one "Details" line (the shared fold of a long debrief; a stage take uses it). */
  foldMore?: boolean;
}) {
  const tx = TX[lang];
  const r = reviewOf(m, { free, canFree: !!onFree });
  const [why, setWhy] = useState(false);
  const word = verdictWord(r.verdict, lang);
  // an improvisation judges the line, not written notes: no note count anywhere, and what decided the take is its headline
  const lineTake = !!drill && lineOnly(drill);
  const said = lineTake && !voided && m.verdict !== 'clean';
  const tend = r.time ? (r.time.tendency === 'early' ? tx.early : r.time.tendency === 'late' ? tx.late : tx.ontime) : null;
  // §9.2b: the one rule's "Slower" (tempoRule slowerBpm), at the take's own notes per beat; S-100: at the item's start
  // tempo (nothing slower) one take in free time instead
  const easier = easierOffer(m.bpm, m.nps > 0 && m.bpm > 0 ? (m.nps * 60) / m.bpm : 2, drill?.startBpm, !!onFree);
  const slowerBpm = easier && 'slower' in easier ? easier.slower : null;
  const ring = (m as TakeMetrics & { guitar?: { ring: { chords: number; full: number } | null } }).guitar?.ring ?? null;
  // §5.5: a void is no attempt at this item — no tempo advice
  const suggestion = voided
    ? null
    : r.suggestion === 'wait' ? (
      <span className="tr-tip" data-rushing="1">
        {tx.wait}
      </span>
    ) : r.suggestion === 'slower' && onSlower && slowerBpm !== null ? (
      <Button size="sm" variant="ghost" className="tr-tip-btn" onClick={onSlower} data-slower="1">
        {lang === 'he' ? 'לנסות ב־' : 'Try at '}
        <bdi dir="ltr">♩ {slowerBpm}</bdi>
        {lang === 'he' ? '' : '?'}
      </Button>
    ) : (r.suggestion === 'free' || (r.suggestion === 'slower' && easier && 'free' in easier)) && onFree ? (
      <Button size="sm" variant="ghost" className="tr-tip-btn" onClick={onFree} data-to-rubato="1">
        {tx.free}
      </Button>
    ) : null;
  return (
    <section className={`drill-result take-review v-${voided ? 'void' : m.verdict} ${r.soft ? 'soft' : ''}`} data-review={voided ? 'void' : m.verdict} data-soft={r.soft ? '1' : '0'}>
      {diagLine}
      <p className="tr-verdict" aria-live="polite" {...(diagLine ? { style: { display: 'none' } } : {})}>
        <span className={`tr-medal v-${m.verdict}`} aria-hidden="true" />
        <b>{said ? isoTempo(missWhy(m)[lang]) : word}</b>
        {/* the count lives in the Notes chip below; repeated here it wrapped the verdict to a second line (a phone's
            review is one screen: the hands-together pieces had no row to spare). A soft review has no chips: keep it. */}
        {/* (an improvisation's written notes are the comping hand's alone: "0/12 notes" said nothing of the line) */}
        {r.soft && !lineTake && (
          <>
            <span className="tr-sep" aria-hidden="true">
              ·
            </span>
            <span data-notes={`${r.notes.ok}/${r.notes.total}`}>
              <bdi dir="ltr">
                {r.notes.ok}/{r.notes.total}
              </bdi>{' '}
              {tx.notes}
            </span>
          </>
        )}
        {!r.soft && tend && (
          <>
            <span className="tr-sep" aria-hidden="true">
              ·
            </span>
            <span>{tend}</span>
          </>
        )}
      </p>
      {/* Owner 2026-12-05: the first fault named, where and what (takeSpots; the staff marks it) */}
      {/* Owner rule 2026-12-11: a take that did not pass says what was measured and what it should have been, in one
          line (engine/diagnose/missWhy.ts — the staff's first fault comes first there) */}
      {said ? null : !voided && m.verdict !== 'clean' ? (
        <p className="tr-why-line drill-why" dir={lang === 'he' ? 'rtl' : 'ltr'} data-miss-why="1" data-mistake-line={m.mistake ? '1' : undefined}>
          <bdi>{isoTempo(missWhy(m)[lang])}</bdi>
        </p>
      ) : (
        m.why[lang] &&
        !voided && (
          <p className="tr-why-line drill-why" dir={lang === 'he' ? 'rtl' : 'ltr'}>
            {isoTempo(m.why[lang])}
          </p>
        )
      )}
      {!voided && m.verdict !== 'clean' && cause}
      {!r.soft && !voided && (
        <ul className="tr-chips" aria-label={lang === 'he' ? 'תוצאות' : 'results'}>
          {!lineTake && <li data-chip="notes">
            <small>{tx.notes}</small>
            <b>
              <bdi dir="ltr">
                {r.notes.ok}/{r.notes.total}
              </bdi>
            </b>
          </li>}
          {r.time && (
            <li data-chip="time">
              <small>{tx.time}</small>
              <TimeMeter r={r.time} />
              <b>
                <bdi dir="ltr">±{Math.round(r.time.sd ?? Math.abs(r.time.mean))}</bdi> <span className="tr-unit">{tx.ms}</span>
              </b>
            </li>
          )}
          {r.even !== null && (
            <li data-chip="even">
              <small>{tx.even}</small>
              <EvenBars grade={r.even} />
              <b>
                <bdi dir="ltr">{r.even}/5</bdi>
              </b>
            </li>
          )}
        </ul>
      )}
      {!r.soft && m.drum && !free && (
        // Slice 6: the per-drum split — which limb rushed or dragged (◂ early / late ▸), a check when on time.
        <ul className="limb-chips" data-limb-chips={limbChips(m.drum, m.latUncal).map((c) => `${c.voice}:${c.state}`).join(' ')} aria-label={lang === 'he' ? 'לפי תוף' : 'per drum'}>
          {limbChips(m.drum, m.latUncal).map((c) => (
            <li key={c.voice} className={c.state}>
              <i aria-hidden="true" />
              {DRUM_SHORT[c.voice]?.[lang] ?? c.voice}
              <b>
                <bdi dir="ltr">{c.state === 'ok' ? '✓' : c.state === 'miss' ? '—' : c.state === 'early' ? `◂ ${Math.abs(c.mean!)}` : `${Math.abs(c.mean!)} ▸`}</bdi>
              </b>
            </li>
          ))}
        </ul>
      )}
      {/* `foldMore` (an improvisation stage's debrief): the secondary lines (rules kept, the stage's measures, the trial
          measures, phrasing) sit behind one "Details" fold, so the review fits one phone screen; the verdict, the reason and
          the actions stay in view. */}
      {!r.soft && (foldMore && children ? <details className="tr-more" data-tr-more="1"><summary>{lang === 'he' ? 'פרטים' : 'Details'}</summary>{children}</details> : children)}
      {m.latUncal && !voided && (
        // ZOOMOUT-B: the route's timing calibration was skipped — said on the review, where the time chip would mislead
        <p className="field-hint tr-uncal" data-lat-uncal="1">
          {UNCAL_LINE[lang]}
        </p>
      )}
      {/* owner 2026-12-09: every note far behind the heard click — a sound delay: named once, calibration offered */}
      {!voided && <OutputLagLine m={m} device={inputSource(drill).device} lang={lang} />}
      {suggestion && <p className="tr-suggest">{suggestion}</p>}
      <div className="tr-actions">
        <Button size="md" variant="tonal" onClick={onAgain} data-again="1">
          {tx.again}
        </Button>
        {onLoop && (
          <Button size="md" variant="ghost" onClick={onLoop} data-loop-start="1">
            {tx.loop} <bdi dir="ltr">{loopLabel}</bdi>
          </Button>
        )}
        {onNext && (
          <Button size="md" variant="primary" onClick={onNext} data-next="1">
            {nextLabel ?? tx.next}
          </Button>
        )}
        {onKeep && <KeepButton lang={lang} onKeep={onKeep} />}
        {share}
      </div>
      {voided ? null : lastTake || fingering ? (
        // The take overlay (§4.1): the previous take's ticks, faded, under this one's — on the same notes.
        <div className="tr-why-row">
          <Button size="sm" variant="ghost" className="tr-why" onClick={() => setWhy(true)} aria-haspopup="dialog" data-why="1">
            {tx.why}
          </Button>
          {fingering}
          {lastTake && (
            <Chip on={lastTake.on} onClick={lastTake.onToggle} data-last-take={lastTake.on ? 'on' : 'off'}>
              {lang === 'he' ? 'הנגינה הקודמת' : 'Last take'}
            </Chip>
          )}
        </div>
      ) : (
        <Button size="sm" variant="ghost" className="tr-why" onClick={() => setWhy(true)} aria-haspopup="dialog" data-why="1">
          {tx.why}
        </Button>
      )}
      {why && (
        <Sheet title={<bdi data-sheet-title="1">{isoTempo(sheetTitle(m, word, voided, lang))}</bdi>} onClose={() => setWhy(false)} lang={lang} data-why-sheet="1">
          <div className="tr-why-body">
            {next && (
              <p className="tr-next drill-ladder" dir={lang === 'he' ? 'rtl' : 'ltr'}>
                {isoTempo(next)}
              </p>
            )}
            {!lineTake && (
              <p className="sr-summary">
                {notesSummary(r.notes.ok, r.notes.total, lang)}
              </p>
            )}
            {/* SPEC-VOICING-ENGINE §8.2: the first voicing fault's Why? — the voicing by type and degree, the rule, the fix */}
            {!voided && m.verdict !== 'clean' && m.mistakeWhy?.length ? (
              <VxWhyList lines={m.mistakeWhy} lang={lang} />
            ) : null}
            {m.drum && (
              <p className="drum-limbs" dir="auto" data-drum-limbs="1">
                {drumLimbLine(m.drum, m.wrong, lang)}
              </p>
            )}
            <ul className="tr-detail">
              {m.handsAbs !== null && (
                <li>
                  {MT.handsSpread(m.handsAbs)[lang]}
                </li>
              )}
              {m.pedal && (
                <li>
                  {tx.pedal}: <bdi dir="ltr">{m.pedal.ok}/{m.pedal.total}</bdi>
                </li>
              )}
              {ring && (
                <li data-ring="1">
                  {tx.chords}: <bdi dir="ltr">{ring.full}/{ring.chords}</bdi>
                </li>
              )}
            </ul>
            {/* MEASUREMENT-AUDIT: one line per touch point, a "Why?" on the misses */}
            <TouchLines t={m.touch} lang={lang} />
            {/* a step from chord symbols draws its one legend under its chart and staff (mock-voicing-marks choice 9) */}
            {!(drill && isFromSymbols(drill)) && <MarkLegend lang={lang} />}
            {!free && <EvennessStrip m={m} lang={lang} />}
            <VelocityCurve m={m} lang={lang} drill={drill} cal={cal} />
            {/* ZOOMOUT-B: what this take is not measured on (and a skipped timing calibration), one line each */}
            {honestLines(drill, { src: m.src }).map((l) => (
              <p key={l.en} className="field-hint tr-honest" data-not-measured={l === UNCAL_LINE ? 'timing' : '1'}>
                {l[lang]}
              </p>
            ))}
            <RecLink lang={lang} />
          </div>
        </Sheet>
      )}
    </section>
  );
}
