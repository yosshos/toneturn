// Owner 2026-12-13 (the one-performance rule): the moment a piece is learned — one clean run of the whole piece at or
// above its target — and what comes next. One screen: the celebration (the games' and lesson recap's barline + Toni,
// no emoji, no confetti) naming the piece, the tempo played and the target; then "What next": 2–3 library pieces at the
// learner's level or one step up, each with why it fits (engine/piece/whatNext.ts over the Repertoire ladder's shelf);
// a quiet "Keep it in my repertoire" (a light review now and then, never a gate); and "Continue practice". Design kit.

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { TitleText } from './BidiText';
import { ComposerPortrait } from './ComposerPortrait';
import { Button, NextCard } from './kit';
import { levelWord } from './RepShelf';
import { TECHNIQUE_NAME, type Bi } from '../engine/library/schema';
import type { NextWhy } from '../engine/piece/whatNext';
import { MarksLegend, MarksStatus, type PieceMarkKind, type StatusSeg } from './PieceMarks';
import type { Layer } from '../engine/piece/coach';
import type { CreditCard } from '../engine/piece/creditCard';
import { PieceCredit } from './PieceCredit';

type Lang = 'en' | 'he';

export interface PieceDoneNext {
  id: string;
  title: Bi;
  composer: Bi;
  composerKey: string;
  level: number;
  why: NextWhy;
}

/** A Latin name in a Hebrew line: an isolated LTR run (the piece's title and composer may be Latin in either language). */
const latin = (s: string) => /^[^֐-׿]*$/.test(s);
const Name = ({ text }: { text: string }) => (latin(text) ? <bdi dir="ltr">{text}</bdi> : <bdi>{text}</bdi>);
const surname = (c: string) => c.replace(/\s*\(.*\)\s*$/, '');

/** Why a pick fits, in a few words: the main thing the learned piece trained that it builds on. The step is named only when it is not
 *  the same level (the caption says "your level or a step up" and each row names its level): one short line at 320 px. */
export function nextWhyText(w: NextWhy, lang: Lang): string {
  const he = lang === 'he';
  const step = w.step >= 1 ? (he ? ' · צעד למעלה' : ' · a step up') : w.step < 0 ? (he ? ' · קלה יותר' : ' · easier') : '';
  if (w.shared.length) {
    const t = TECHNIQUE_NAME[w.shared[0]][lang]; // the main one: two names made the reason three lines at 320 px
    return (he ? `ממשיכה את ${t}` : `Builds on ${t.toLowerCase()}`) + step;
  }
  if (w.fills.length) return (he ? 'משלימה את הרמה הבאה' : 'Fills your next level') + step;
  return (he ? 'מוסיפה צבע חדש' : 'Something new') + step;
}

/** The most picks the learned screen shows at once: the rest wait behind "More picks". Owner 2026-12-22: the screen is one
 *  screen at 320 x 640 and 390 x 844 — two picks; on a short screen (under 700 px high) one. */
export const NEXT_SHOWN = 2;
export const NEXT_SHOWN_SHORT = 1;
export const SHORT_SCREEN = '(max-height: 700px)';
/** Owner 2026-12-22: on a short screen the variant offer is the coach's next step and keeps its place: with it showing, no pick
 *  is listed at once (only "More picks"). */
export const nextShown = (all: boolean, short: boolean, offer = false): number => (all ? Infinity : short ? (offer ? 0 : NEXT_SHOWN_SHORT) : NEXT_SHOWN);
/** Whether `selector` is in the element now (the variant offer card hides itself on "Not now", so the DOM is the truth). */
function usePresent(ref: { current: HTMLElement | null }, selector: string): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const f = () => setOn(!!el.querySelector(selector));
    f();
    if (typeof MutationObserver === 'undefined') return;
    const mo = new MutationObserver(f);
    mo.observe(el, { childList: true, subtree: true });
    return () => mo.disconnect();
  }, [ref, selector]);
  return on;
}
function useShortScreen(): boolean {
  const mq = () => (typeof matchMedia === 'function' ? matchMedia(SHORT_SCREEN) : null);
  const [short, setShort] = useState(() => !!mq()?.matches);
  useEffect(() => {
    const m = mq();
    if (!m) return;
    const f = () => setShort(m.matches);
    f();
    m.addEventListener('change', f);
    return () => m.removeEventListener('change', f);
  }, []);
  return short;
}
/** A composer by surname alone (the last word): the row's meta line stays one line at 320 px. */
const lastWord = (c: string) => {
  const w = surname(c).trim().split(/\s+/);
  return w[w.length - 1] || c;
};

/** "What next": 2–3 library picks at the learner's level or one step up, each with why it fits (the celebration and the
 *  learned page share it). */
export function PieceNextCard({ next, lang, onOpen, limit = Infinity }: { next: PieceDoneNext[]; lang: Lang; onOpen: (libId: string) => void; limit?: number }) {
  const he = lang === 'he';
  const shown = next.slice(0, limit);
  // the kit's NextCard (design harvest A9, 2026-12-21): the same "what next, and why it fits" every debrief shows
  return (
    <NextCard
      lang={lang}
      caption={he ? 'ברמה שלכם או צעד מעל' : 'Your level or a step up'}
      className="pd-next"
      data-piece-next={shown.length}
      items={shown.map((n) => ({
        id: n.id,
        icon: <ComposerPortrait k={n.composerKey} size={40} />,
        name: (
          <span dir="auto">
            <TitleText text={n.title[lang]} />
          </span>
        ),
        meta: (
          <>
            <Name text={lastWord(n.composer[lang])} /> · {levelWord(n.level, lang)}
          </>
        ),
        why: nextWhyText(n.why, lang),
        onClick: () => onOpen(n.id),
      }))}
    />
  );
}

/** SPEC-PIECE-TOUCH §5: the add-a-layer button's words, by the layers the piece has (one step serves them all). */
export function layerGo(layers: readonly Layer[], lang: Lang): string {
  const he = lang === 'he';
  if (layers.includes('orn') && layers.includes('touch')) return he ? 'להוסיף קישוטים ומגע' : 'Add the ornaments and touch';
  if (layers.includes('touch')) return he ? 'להוסיף את המגע' : 'Add the touch';
  return he ? 'להוסיף את הקישוטים' : 'Add the ornaments';
}
/** §5 the celebration's line for a fully learned run: the layers that were in it. */
function fullWords(layers: readonly Layer[], both: boolean, he: boolean): string {
  const orn = layers.includes('orn');
  const touch = layers.includes('touch');
  const what = orn && touch ? (he ? 'עם כל הקישוטים והמגע הכתוב' : 'with every ornament and the written touch') : touch ? (he ? 'עם המגע הכתוב' : 'with the written touch') : he ? 'עם כל הקישוטים' : 'with every ornament';
  return both ? (he ? `ריצה נקייה אחת, ${what}: שני הסימונים.` : `One clean run ${what}: both marks.`) : he ? `ריצה נקייה ${what}.` : `A clean run ${what}.`;
}

export function PieceDone({ lang, title, composer, tempo, target, mark = 'learned', both = false, credit = null, marks = null, layers = ['orn'], open = null, onLayer, next, variants, kept, onOpen, onKeep, onContinue, onSummary }: {
  lang: Lang;
  title: string;
  composer?: string;
  /** The tempo the run played, and the piece's target (♩). */
  tempo: number;
  target: number;
  /** Owner 2026-12-13 (ornaments: two marks): which mark this run earned — learned, or fully learned (every ornament
   *  clean); `both`: the one run earned both. */
  mark?: PieceMarkKind;
  both?: boolean;
  /** Owner 2026-12-22: the credit card of the run that learned the piece (creditCardOf): the level it counts at and why, the
   *  take card's own lines (PieceCredit, reasonSegs: one source). Null: a piece learned on opening, no run to name. */
  credit?: CreditCard | null;
  /** The plan of a piece with a second-mark layer (ornaments, touch): both marks shown with their legend (null: none). */
  marks?: { done: boolean; full?: unknown } | null;
  /** SPEC-PIECE-TOUCH §5: the piece's layers (ornaments, touch) and what the second mark still needs (the status line). */
  layers?: readonly Layer[];
  open?: readonly StatusSeg[] | null;
  /** Learned but not fully: "Add the ornaments" / "Add the touch" (the one add-a-layer step, then the whole run). */
  onLayer?: () => void;
  next: PieceDoneNext[];
  /** SPEC-LEVELS-BY-COMBINATION §6.4: the variant offer line (and the Variants row), under the learned line, above What next. */
  variants?: ReactNode;
  /** The piece is in the repertoire's maintenance list (kept). */
  kept: boolean;
  onOpen: (libId: string) => void;
  onKeep: () => void;
  onContinue: () => void;
  /** The session's summary (minutes, XP), when the session played anything. */
  onSummary?: () => void;
}) {
  const he = lang === 'he';
  const [allNext, setAllNext] = useState(false);
  const short = useShortScreen();
  const root = useRef<HTMLElement | null>(null);
  const offer = usePresent(root, '.pv-offer');
  const limit = nextShown(allNext, short, offer);
  const moreNext = Math.max(0, next.length - limit);
  const full = mark === 'full';
  const played = tempo > target ? (he ? <>נוגנה ב־<bdi dir="ltr">♩{tempo}</bdi>, מעל היעד <bdi dir="ltr">♩{target}</bdi></> : <>Played at ♩{tempo}, above the ♩{target} target</>) : he ? <>נוגנה ביעד, <bdi dir="ltr">♩{target}</bdi></> : <>Played at the ♩{target} target</>;
  return (
    <section className="pd-done" ref={root} data-piece-done="1" dir={he ? 'rtl' : 'ltr'}>
      <div className="pd-cele" role="status" data-piece-cele={full ? 'full' : 'learned'} data-piece-cele-both={both ? '1' : undefined}>
        <h2 className="pd-cele-title">{full ? (he ? 'היצירה נלמדה במלואה' : 'Fully learned') : he ? 'היצירה נלמדה' : 'Piece learned'}</h2>
        <p className="pd-cele-piece" dir="auto">
          <Name text={title} />
          {composer && (
            <>
              {' · '}
              <Name text={surname(composer)} />
            </>
          )}
        </p>
        <p className="pd-cele-line field-hint" data-piece-done-tempo={tempo}>
          {credit && tempo <= target ? null : <>{played}. </>}{full ? fullWords(layers, both, he) : he ? 'ריצה נקייה אחת של כל היצירה.' : 'One clean run of the whole piece.'}
        </p>
        {credit && <PieceCredit card={credit} lang={lang} />}
        {marks && (
          <div className="pd-marks">
            <MarksStatus plan={marks} lang={lang} open={open} />
            <MarksLegend lang={lang} />
          </div>
        )}
      </div>
      {variants}
      <PieceNextCard next={next} lang={lang} onOpen={onOpen} limit={limit} />
      <div className="pd-more">
        {onLayer && (
          <Button size="sm" variant="ghost" onClick={onLayer} data-piece-add-orn="1" data-piece-add-layer={layers.join(' ')}>
            {layerGo(layers, lang)}
          </Button>
        )}
        {/* More picks and Keep share one row: the screen stays one screen at 320 px */}
        <div className="pd-more-row">
          {moreNext > 0 && (
            <Button size="sm" variant="ghost" onClick={() => setAllNext(true)} data-piece-next-more={moreNext}>
              {he ? 'עוד הצעות' : 'More picks'}
            </Button>
          )}
          {kept ? (
            <p className="field-hint pd-kept" data-piece-kept="1">
              {he ? 'ברפרטואר שלכם · ריצת חזרה קלה מדי פעם' : 'In your repertoire · a light review run now and then'}
            </p>
          ) : (
            <Button size="sm" variant="ghost" onClick={onKeep} data-piece-keep="1">
              {he ? 'לשמור ברפרטואר שלי' : 'Keep it in my repertoire'}
            </Button>
          )}
        </div>
        <Button size="md" variant="tonal" block onClick={onContinue} data-piece-continue="1">
          {he ? 'להמשיך באימון' : 'Continue practice'}
        </Button>
        {onSummary && (
          <button type="button" className="link pd-summary" onClick={onSummary} data-piece-done-summary="1">
            {he ? 'סיכום האימון' : 'Session summary'}
          </button>
        )}
      </div>
    </section>
  );
}
