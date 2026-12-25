// The improvisation line written out (owner 2026-12-20/21, approved mockup docs/mockups/improv-transcript.html): the lead
// sheet of an improvisation take — the take's chords over the staff, the played line written on it live (ink) and coloured
// when the take ends (two colours: by this take's rules / not, each with its shape, and a legend) — with its bar map,
// the page turned sideways (the take fits one screen), "Why?" lines for the red notes, Listen back (the notes as
// recorded with the band, the playing bar lit on the sheet and the map), and Select bars → Send to Encore.
//
// The staff is the ONE shared renderer (ScoreView): this file only builds the piece (engine/improv/transcript.ts) and
// draws the transcript's own marks over it through ScoreView's overlay (chord symbols, rings, approach arcs, a voicing's
// tick or ringed cross, the selection). Kit controls only; tokens only; music runs left to right in both languages.

import { VERDICT_PROFILES } from '../engine/verdict/bar';
import { useEffect, useMemo, useRef, useState, type MutableRefObject, type ReactNode } from 'react';
import { ScoreView, cursorPos, type ScoreOverlayCtx } from './ScoreView';
import { landLegend, type LandLayer } from './LandingPatches';
import { noteOver, takeKeyOf, type TakeKey } from '../engine/improv/spelling';
import { landMarks, type LandMark, type LandResult } from '../engine/landing';
import { LAND_WINDOW } from '../engine/ruleCards';
import { useWide as useFills } from './pageRoom';
import { TAKE_FLOOR_GAP, type LookPlan } from './lookLayout';
import { Button, Legend, Segmented, Sheet, Tap, Toggle, type LegendItem } from './kit';
import { Icon } from './icons';
import { LineIcon } from './LineIcon';
import type { NoteMark } from '../engine/noteMarks';
import { ROLE_WORD, type BarRole } from '../engine/improv/stageTask';
import type { Drill } from '../engine/drills/types';
import { classifyNotes, restMarked, type CapturedNote, type StageGoal } from '../engine/improv/stageMeasure';
import {
  scaleLabel,
  transcriptOf,
  selectionBeats,
  type Transcript,
  type TranscriptMode,
  type WhyLine,
} from '../engine/improv/transcript';
import { piano } from './services';
import { LH_ACCOMP, type LhAccomp } from '../engine/improv/lhAccomp';
import { lhStepName, PIANO_LH } from '../engine/improv/lhRung';
import type { LhResultCredit, LhTakeResult } from '../engine/alsoEvidence';
import { backingEvents } from './DrillTake';
import type { NoteEvent } from '../engine/lesson';
import { encoreSend, withKeys, type EncoreSrc } from '../engine/improv/sendToEncore';
import { putMemoryTake } from '../engine/encore/takeSource';
import type { Lick, LickBook } from '../engine/licks';
import { encoreHashFor } from './encoreBridge';

type Lang = 'en' | 'he';

// ───────────────────────────── layout ─────────────────────────────

/** Bars a page and a line: a phone two bars a line (two lines; one line of a grand staff), a desk four a line (the whole
 *  16-bar form on the review page). While playing (coordinator 2026-12-22: an exercise fits one screen) the live sheet
 *  is two lines on a phone and, on a short desk screen (under 940 px high), one line of four. */
function useWide(): boolean {
  const q = '(min-width: 900px)';
  const [w, setW] = useState(() => typeof matchMedia !== 'undefined' && matchMedia(q).matches);
  useEffect(() => {
    if (typeof matchMedia === 'undefined') return;
    const m = matchMedia(q);
    const on = () => setW(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return w;
}
export const pageShape = (wide: boolean, grand: boolean, live: boolean, short = false): { per: number; line: number } =>
  wide ? { per: live ? (short ? 4 : 8) : 16, line: 4 } : { per: grand ? 2 : 4, line: 2 };
/** The first bar (0-based) of the live page while `bar` (from 1) is played: the page moves on by half of itself — a line — so the line being
 *  played is on top and the next chord is always there, at the page's last bar too; it stays where the rest of the form is in view. */
export const livePage = (bar: number, bars: number, per: number): number => {
  const step = Math.max(1, per / 2);
  const last = Math.max(0, Math.ceil((bars - per) / step) * step);
  return Math.min(last, Math.floor((bar - 1) / step) * step);
};
/** A desk screen too short for two live lines with the take's controls (the live sheet's own sizing). */
function useShort(): boolean {
  const q = '(max-height: 939px)';
  const [w, setW] = useState(() => typeof matchMedia !== 'undefined' && matchMedia(q).matches);
  useEffect(() => {
    if (typeof matchMedia === 'undefined') return;
    const m = matchMedia(q);
    const on = () => setW(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return w;
}

const bd = (s: ReactNode) => <bdi dir="ltr">{s}</bdi>;
const range = (a: number, b: number) => (a === b ? `${a}` : `${a}–${b}`);

// ───────────────────────────── the lead sheet ─────────────────────────────

/** The take with its missed landings shown: the note heard there is red too, though the scale has it (display only: nothing is graded
 *  or counted from it). */
function withMisses(t: Transcript, land: LandLayer | null | undefined): Transcript {
  const bad = (land?.results ?? []).filter((r) => r.state === 'missed');
  if (!bad.length) return t;
  return { ...t, colour: t.colour.map((c, i) => (c === 'in' && bad.some((r) => r.played === t.piece.notes[i].midi && Math.abs(t.piece.notes[i].start - r.beat) <= LAND_WINDOW + 1e-6) ? 'out' : c)) };
}
/** The marks the shared staff paints: 'in' as its right mark, 'out' as its wrong mark (+ the ring here); 'ink' none. */
function marksOf(t: Transcript): Map<number, NoteMark> {
  const m = new Map<number, NoteMark>();
  t.colour.forEach((c, i) => c !== 'ink' && m.set(i, c === 'in' ? 'ok' : 'wrong'));
  return m;
}

/** A head as drawn in the legend (the staff's own shape), with the ring of a red note. */
export function TxHead({ c }: { c: 'in' | 'out' | 'ink' }) {
  return (
    <svg width="20" height="16" viewBox="0 0 20 16" className="tx-mk" aria-hidden="true">
      <ellipse
        cx="10"
        cy="8"
        rx="4.6"
        ry="3.4"
        transform="rotate(-20 10 8)"
        fill={c === 'in' ? 'var(--fb-right)' : c === 'out' ? 'var(--fb-wrong)' : 'var(--ink)'}
      />
      {c === 'out' && <circle cx="10" cy="8" r="7" fill="none" stroke="var(--fb-wrong)" strokeWidth="1.6" />}
    </svg>
  );
}
export function TxApproach() {
  return (
    <svg width="30" height="16" viewBox="0 0 30 16" className="tx-mk" aria-hidden="true">
      <ellipse cx="6" cy="10" rx="4.4" ry="3.2" transform="rotate(-20 6 10)" fill="var(--fb-right)" />
      <path d="M8 5 Q 15 0 23 5" fill="none" stroke="var(--fb-right)" strokeWidth="1.4" />
      <ellipse cx="25" cy="11" rx="4.4" ry="3.2" transform="rotate(-20 25 11)" fill="var(--fb-right)" />
    </svg>
  );
}
export function TxFit({ ok }: { ok: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" className="tx-mk" aria-hidden="true">
      {ok ? (
        <>
          <circle cx="9" cy="9" r="8" fill="var(--fb-right-soft)" />
          <path d="M5 9 l3 3 l5.5 -6" stroke="var(--fb-right)" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </>
      ) : (
        <>
          <circle cx="9" cy="9" r="7.5" fill="var(--card)" stroke="var(--fb-wrong)" strokeWidth="1.6" />
          <path d="M5.8 5.8 l6.4 6.4 M12.2 5.8 l-6.4 6.4" stroke="var(--fb-wrong)" strokeWidth="2" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

/** The transcript's own marks over the shared staff (SVG in the drawing's units). */
function overlayOf(
  t: Transcript,
  o: {
    sel: [number, number] | null;
    now: number | null;
    cursor?: number | null;
    lang: Lang;
    /** The take's bars by what they are (stageTask barRoles): tinted and named; improvised bars with no note yet get slashes. */
    roles?: readonly BarRole[];
    /** A phone's drawing is small: the bars' words larger in it. */
    big?: boolean;
    /** The sheet fills a wide screen (read at the instrument): the bars' words larger. */
    stand?: boolean;
    /** The bars a take's line is about (stageSay): outlined on the result. */
    say?: readonly number[];
    /** The beats a landing patch stands on: no slash there. */
    landed?: ReadonlySet<number>;
  },
) {
  return (c: ScoreOverlayCtx) => {
    const { geo, bars, from } = c;
    const out: ReactNode[] = [];
    const sysTop = (bi: number) => geo.bars[bi - from]?.y0;
    if (o.roles) {
      const played = new Set(t.piece.notes.map((n) => n.bar));
      geo.bars.forEach((g, k) => {
        const bi = k + from;
        const role = o.roles![bi];
        if (!role || !g) return;
        const x0 = g.x0 * geo.width;
        const x1 = g.x1 * geo.width;
        const staff = g.y0 + (geo.topLine ?? 40);
        const first = k === 0 || o.roles![bi - 1] !== role || geo.bars[k - 1]?.sys !== g.sys;
        out.push(
          <g key={`role${bi}`} className={`tx-role ${role}`} data-tx-role={role} data-tx-role-bar={bi + 1}>
            <rect x={x0 + 1} y={g.y0 - 1} width={Math.max(0, x1 - x0 - 3)} height={staff - g.y0 + 48} rx={6} />
            {/* (clear of the bar number before it, one digit or two) */}
            {first && (
              <text x={x0 + 7 + 6 * (String(bi + 1).length - 1)} y={g.y0 + (o.stand ? 15 : 9)} fontSize={o.stand ? 16 : o.big ? 12 : 10}>
                {ROLE_WORD[role][o.lang]}
              </text>
            )}
            {role === 'improvise' &&
              !played.has(bi) &&
              Array.from({ length: Math.round(t.meter) }, (_, q) => {
                // (at its beat's own place, where a note will stand: ScoreView beatGrid)
                const p = o.landed?.has(bi * t.meter + q) ? null : cursorPos(geo, bars, k * t.meter + q);
                if (!p) return null;
                const x = (p.left / 100) * geo.width;
                return <path key={q} className="tx-slash" d={`M${x - 7} ${staff + 29}l10 -18h4l-10 18z`} data-tx-slash={q + 1} />;
              })}
          </g>,
        );
      });
    }
    for (const b of o.say ?? []) {
      const g = geo.bars[b - 1 - from];
      if (g) out.push(<rect key={`say${b}`} className="tx-say" x={g.x0 * geo.width + 1} y={g.y0 - 1} width={(g.x1 - g.x0) * geo.width - 3} height={(geo.topLine ?? 40) + 48} rx={6} data-tx-say={b} />);
    }
    // the playing bar (lemon, the one "now" colour) and the selection, under everything
    if (o.now !== null) {
      const g = geo.bars[o.now - 1 - from];
      if (g)
        out.push(
          <rect
            key="now"
            className="tx-now"
            x={g.x0 * geo.width - 6}
            y={g.y0 + 4}
            width={(g.x1 - g.x0) * geo.width + 6}
            height={g.y1 - g.y0 + 6}
            rx={8}
            data-tx-now={o.now}
          />,
        );
    }
    // the take's now: a lemon line at the beat being played (during the take)
    if (o.cursor !== null && o.cursor !== undefined) {
      const within = o.cursor - from * t.meter;
      const p = within >= 0 ? cursorPos(geo, bars, within) : null;
      const g = geo.bars[Math.floor(within / t.meter)];
      if (p && g)
        out.push(
          <line
            key="cur"
            className="tx-cur"
            x1={(p.left / 100) * geo.width}
            x2={(p.left / 100) * geo.width}
            y1={g.y0 + (geo.topLine ?? 40) - 8}
            y2={g.y0 + (geo.topLine ?? 40) + 48}
            data-tx-cursor={o.cursor}
          />,
        );
    }
    if (o.sel) {
      const [a, b] = [Math.min(...o.sel) - 1, Math.max(...o.sel) - 1];
      const shown = geo.bars.map((g, k) => ({ g, bi: k + from })).filter((x) => x.bi >= a && x.bi <= b);
      const bySys = new Map<number, typeof shown>();
      for (const x of shown) bySys.set(x.g.sys, [...(bySys.get(x.g.sys) ?? []), x]);
      for (const [sys, xs] of bySys) {
        const x0 = xs[0].g.x0 * geo.width - 6;
        const x1 = xs[xs.length - 1].g.x1 * geo.width;
        const y0 = xs[0].g.y0 + 4;
        const y1 = xs[0].g.y1 + 8;
        out.push(<rect key={`sel${sys}`} className="tx-sel" x={x0} y={y0} width={x1 - x0} height={y1 - y0} rx={4} />);
        if (xs[0].bi === a)
          out.push(
            <g key={`ha${sys}`} className="tx-handle">
              <line x1={x0} x2={x0} y1={y0} y2={y1} />
              <circle cx={x0} cy={(y0 + y1) / 2} r={9} />
            </g>,
          );
        if (xs[xs.length - 1].bi === b)
          out.push(
            <g key={`hb${sys}`} className="tx-handle">
              <line x1={x1} x2={x1} y1={y0} y2={y1} />
              <circle cx={x1} cy={(y0 + y1) / 2} r={9} />
            </g>,
          );
      }
    }
    // bar numbers over the top line (VexFlow's staff: its top line 40 units under the system's top); the chord symbols are
    // the staff's own chord row (ScoreView chordRow)
    for (let k = 0; k < bars.length; k++) {
      const bi = from + k;
      const y = sysTop(bi);
      const g = geo.bars[k];
      if (y === undefined || !g) continue;
      out.push(
        <text key={`n${bi}`} className="tx-barno" fontSize={10} x={g.x0 * geo.width - 4} y={y + 8}>
          {bi + 1}
        </text>,
      );
    }
    // the feel marks (owner 2026-12-21): where a stable phrase changes between swing and straight eighths, a word over the
    // staff at its first note
    for (const f of t.feel) {
      const within = f.beat - from * t.meter;
      const g = geo.bars[Math.floor(within / t.meter + 1e-6)];
      const p = within >= 0 && g ? cursorPos(geo, bars, within) : null;
      if (!p || !g) continue;
      out.push(
        <text key={`f${f.beat}`} className="tx-feel" fontSize={11} x={(p.left / 100) * geo.width + 4} y={g.y0 + 8} data-tx-feel={f.feel}>
          {TX[f.feel === 'swing' ? 'feelSwing' : 'feelStraight'][o.lang]}
        </text>,
      );
    }
    // rings on the red heads, arcs from a resolved approach to its target
    t.colour.forEach((col, i) => {
      if (col !== 'out') return;
      const h = c.head(i);
      if (h) out.push(<circle key={`r${i}`} className="tx-ring" cx={h.x} cy={h.y} r={h.sp * 0.95} data-tx-ring={i} />);
    });
    for (const [a, b] of t.arcs) {
      const h1 = c.head(a);
      const h2 = c.head(b);
      if (!h1 || !h2 || Math.abs(h1.top - h2.top) > 1) continue;
      const y = Math.min(h1.y, h2.y) - h1.sp * 1.1;
      out.push(
        <path
          key={`a${a}`}
          className="tx-arc"
          d={`M${h1.x + h1.sp * 0.4} ${y + h1.sp * 0.3} Q ${(h1.x + h2.x) / 2} ${y - h1.sp * 1.2} ${h2.x - h1.sp * 0.3} ${y + h1.sp * 0.3}`}
        />,
      );
    }
    // a voicing's verdict under the bass staff
    for (const v of t.voicings) {
      const h = c.head(v.notes[0]);
      const y = sysTop(v.bar - 1);
      if (!h || y === undefined) continue;
      const cy = y + 214;
      out.push(
        v.fits ? (
          <g key={`v${v.notes[0]}`} data-tx-fit="1">
            <circle cx={h.x} cy={cy} r={8} className="tx-fit-ok" />
            <path d={`M${h.x - 4} ${cy} l3 3 l5.5 -6`} className="tx-fit-tick" />
          </g>
        ) : (
          <g key={`v${v.notes[0]}`} data-tx-fit="0">
            <circle cx={h.x} cy={cy} r={8} className="tx-fit-no" />
            <path d={`M${h.x - 3.2} ${cy - 3.2} l6.4 6.4 M${h.x + 3.2} ${cy - 3.2} l-6.4 6.4`} className="tx-fit-x" />
          </g>
        ),
      );
    }
    return out;
  };
}

/** The lead sheet: one page of the take's bars on the shared staff, with the transcript's marks. */
export function LeadSheet({
  t,
  from,
  count,
  line,
  lang,
  sel = null,
  now = null,
  cursor = null,
  onBar,
  chords = true,
  fill = false,
  bass,
  roles,
  say,
  land,
  running,
  onPlan,
}: {
  /** ScoreView's own: a take on a page with no take frame, and the systems a wide screen draws. */ running?: boolean;
  onPlan?: (p: LookPlan | null) => void;
  /** The notes to land on, and what became of them (engine/landing.ts). */ land?: LandLayer | null;
  t: Transcript;
  /** A bass staff all along, or none (LiveLeadSheet): a staff that came with the first low note set the whole sheet again. */
  bass?: boolean;
  from: number;
  count: number;
  line: number;
  lang: Lang;
  sel?: [number, number] | null;
  now?: number | null;
  /** The sheet on screen while it is played: on a wide screen as large as its room. */ fill?: boolean;
  /** The take's beat (during the take): a line at it. */ cursor?: number | null;
  onBar?: (bar: number) => void;
  chords?: boolean;
  /** What each bar of the take is (stageTask barRoles). */
  roles?: readonly BarRole[];
  /** The bars the take's line is about (stageSay). */
  say?: readonly number[];
}) {
  const noRest = useMemo(() => {
    if (!roles) return undefined;
    const played = new Set(t.piece.notes.map((n) => n.bar));
    return new Set(roles.flatMap((r, b) => (r === 'improvise' && !played.has(b) ? [b] : [])));
  }, [roles, t]);
  const shown = useMemo(() => withMisses(t, land), [t, land]);
  const marks = useMemo(() => marksOf(shown), [shown]);
  const landed = useMemo(() => new Set(land?.marks.map((m) => m.beat)), [land]);
  const to = Math.min(t.bars - 1, from + count - 1);
  const grand = bass ?? t.piece.notes.some((n) => n.hand === 'L');
  const piece = useMemo(() => (bass === false && t.piece.notes.some((n) => n.hand === 'L') ? { ...t.piece, notes: t.piece.notes.map((n) => ({ ...n, hand: 'R' as const })) } : t.piece), [t, bass]);
  return (
    <div className={`tx-sheet${grand ? ' grand' : ''}`} data-tx-sheet={`${from + 1}-${to + 1}`} data-tx-notes={t.piece.notes.length}>
      <ScoreView
        piece={piece}
        grand={grand}
        from={from}
        to={to}
        barsPerLine={line}
        units={line >= 4 ? 220 : 240}
        lang={lang}
        marks={marks}
        onBar={onBar ? (b) => onBar(b + 1) : undefined}
        timeSig={from === 0}
        chordRow={chords}
        overlay={overlayOf(shown, { sel, now, cursor, lang, roles, say, landed, big: line < 4, stand: fill })}
        land={land}
        beatGrid
        noRest={noRest}
        {...(fill ? { fitNext: 'whole' as const, writing: true, running, onPlan } : {})}
      />
    </div>
  );
}

/** The map of every bar: the page on screen outlined, a red ring where a note broke the rules, a diamond where a voicing
 *  didn't fit, the selection filled, the playing bar lemon. A tap turns the page (or picks a bar while selecting). */
export function BarMap({
  t,
  vis,
  sel,
  now,
  lang,
  onBar,
  onDrag,
  mode,
  say,
}: {
  t: Transcript;
  vis: [number, number];
  sel: [number, number] | null;
  now: number | null;
  lang: Lang;
  onBar: (bar: number) => void;
  onDrag?: (bar: number) => void;
  mode: TranscriptMode;
  /** The bars the take's line names. */
  say?: readonly number[];
}) {
  const drag = useRef(false);
  const cellAt = (x: number, y: number): number | null => {
    const el = document.elementFromPoint(x, y)?.closest('[data-tx-bar]');
    return el ? Number(el.getAttribute('data-tx-bar')) : null;
  };
  return (
    <div
      className="tx-map"
      dir="ltr"
      role="group"
      aria-label={lang === 'he' ? 'מפת התיבות' : 'Bar map'}
      onPointerMove={(e) => {
        if (!drag.current || !onDrag) return;
        const b = cellAt(e.clientX, e.clientY);
        if (b) onDrag(b);
      }}
      onPointerUp={() => (drag.current = false)}
      onPointerLeave={() => (drag.current = false)}
    >
      {Array.from({ length: t.bars }, (_, k) => k + 1).map((b) => {
        const inSel = !!sel && b >= Math.min(...sel) && b <= Math.max(...sel);
        const v = b >= vis[0] && b <= vis[1];
        return (
          <Tap
            key={b}
            className={`tx-cell${inSel ? ' sel' : v ? ' vis' : ''}${now === b ? ' now' : ''}`}
            onClick={() => onBar(b)}
            onPointerDown={() => (drag.current = !!onDrag && inSel)}
            aria-label={lang === 'he' ? `תיבה ${b}` : `Bar ${b}`}
            aria-pressed={inSel || undefined}
            data-tx-bar={b}
          >
            {b}
            {say?.includes(b) && <i className="tx-w" aria-hidden="true" data-tx-say-cell={b} />}
            {mode === 'graded' && t.outBars.includes(b) && <i className="tx-o" aria-hidden="true" />}
            {mode === 'graded' && t.lhBadBars.includes(b) && <i className="tx-d" aria-hidden="true" />}
          </Tap>
        );
      })}
    </div>
  );
}

const TX = {
  yourLine: { en: 'Your line', he: 'הליין שלכם' },
  sheet: { en: 'Lead sheet', he: 'ליד שיט' },
  written: {
    en: 'your line is written as you play',
    he: 'הליין נכתב תוך כדי נגינה',
  },
  swing: { en: 'swing, written straight', he: 'סווינג, כתוב ישר' },
  feelSwing: { en: 'swing', he: 'סווינג' },
  feelStraight: { en: 'straight 8ths', he: 'שמיניות ישרות' },
  swipe: { en: 'Swipe for more bars', he: 'החליקו לעוד תיבות' },
  tapSel: { en: 'Tap a bar to select', he: 'הקשה על תיבה לבחירה' },
  turns: { en: 'Turns the page by itself.', he: 'הדף מתחלף לבד.' },
  colours: { en: 'Colors while playing', he: 'צבעים בזמן נגינה' },
  in: { en: 'By the rules', he: 'לפי הכללים' },
  ctIn: { en: 'Chord tone: by the rules', he: 'צליל אקורד: לפי הכללים' },
  appr: {
    en: 'Approach, resolved (allowed here)',
    he: 'צליל גישה שנפתר (מותר כאן)',
  },
  out: { en: 'Not by the rules', he: 'לא לפי הכללים' },
  ct: { en: 'Chord tone', he: 'צליל אקורד' },
  other: { en: 'Other note', he: 'צליל אחר' },
  rh: { en: 'Right hand', he: 'יד ימין' },
  lhT: { en: 'Left hand', he: 'יד שמאל' },
  fits: { en: 'Voicing fits', he: 'הווייסינג מתאים' },
  noFit: { en: 'Doesn’t fit (note ringed)', he: 'לא מתאים (הצליל מוקף)' },
  mapOut: { en: 'a note not by the rules', he: 'צליל לא לפי הכללים' },
  compOut: { en: 'Your left hand’s chords are not part of the line. They count in Solo piano.', he: 'האקורדים ביד שמאל אינם חלק מהקו. הם נספרים ב־\u2066Solo piano\u2069.' },
  mapSay: { en: 'a bar to fix', he: 'תיבה לתיקון' },
  mapLh: { en: 'a voicing that doesn’t fit', he: 'ווייסינג לא מתאים' },
  onScreen: { en: 'bars shown above', he: 'התיבות שמוצגות למעלה' },
  rhLine: { en: 'Right hand: the line', he: 'יד ימין: הליין' },
  lhVoicings: { en: 'Left hand: voicings', he: 'יד שמאל: ווייסינגים' },
  lhLine: { en: 'Left hand: the bass line', he: 'יד שמאל: קו הבס' },
  // SPEC-LH-COMP-AXIS B4: the take header's and the result's left hand
  mapT: { en: 'Bar map', he: 'מפת תיבות' },
  lhIn: { en: 'Left hand counted', he: 'יד שמאל נספרה' },
  lhNot: { en: 'Left hand not counted', he: 'יד שמאל לא נספרה' },
  lhMic: { en: 'Left hand: not measured', he: 'יד שמאל: לא נמדדה' },
  open: {
    en: 'Open play, no rules: does not count toward your level. Practice time counts.',
    he: 'נגינה פתוחה, בלי כללים: לא נספר לרמה. זמן התרגול נספר.',
  },
  select: { en: 'Select bars', he: 'לבחור תיבות' },
  listen: { en: 'Listen back', he: 'האזנה חוזרת' },
  cancel: { en: 'Cancel', he: 'ביטול' },
  dragH: { en: 'Drag the handles to change', he: 'גררו את הידיות כדי לשנות' },
  send: { en: 'Send to Encore', he: 'לשלוח להדרן' },
  why: { en: 'Why?', he: 'למה?' },
  withBand: { en: 'With the band', he: 'עם הלהקה' },
  lineOnly: { en: 'My line only', he: 'רק הליין שלי' },
  loopSel: { en: 'Loop the selection', he: 'לולאה על הבחירה' },
  followHint: {
    en: 'The yellow bar follows the music; tap any bar to jump there.',
    he: 'התיבה הצהובה עוקבת אחרי המוזיקה; הקשה על תיבה קופצת אליה.',
  },
  play: { en: 'Play', he: 'לנגן' },
  pause: { en: 'Pause', he: 'השהיה' },
  saved: { en: 'Saved to Encore', he: 'נשמר בהדרן' },
  savedSub: {
    en: 'Your own phrase, ready to practice',
    he: 'פראזה משלכם, מוכנה לתרגול',
  },
  name: { en: 'Name', he: 'שם' },
  barsK: { en: 'Bars', he: 'תיבות' },
  savedK: { en: 'Saved', he: 'נשמר' },
  keys12: { en: 'Practice it in all 12 keys', he: 'לתרגל בכל 12 הסולמות' },
  keys12h: { en: 'Encore’s usual plan', he: 'התוכנית הרגילה של הדרן' },
  fix: { en: 'Fix notes', he: 'לתקן צלילים' },
  now: { en: 'Practice now', he: 'לתרגל עכשיו' },
  backTake: { en: 'Back to the take', he: 'חזרה לטייק' },
  myLine: { en: 'My line', he: 'הליין שלי' },
} as const;
const tx = (k: keyof typeof TX, lang: Lang) => TX[k][lang];

/** §14.4: why the free left hand did not count as accompaniment — the measure under its aim, measured and target (never a
 *  bare "not yet", never a zero: with nothing kept the aim alone). `every`: walking in 4, graded on every beat. */
function AccWhy({ a, lang, every }: { a: LhAccomp; lang: Lang; every?: boolean }) {
  const he = lang === 'he';
  const pct = (x: number) => bd(`${Math.round(x * 100)}%`);
  const got = (x: { ok: number; of: number }) => (x.ok > 0 ? <>{bd(x.ok)} {he ? 'מתוך' : 'of'} {bd(x.of)}, </> : null);
  const line = a.kind === 'line';
  const beats = he ? (every ? <>בכל פעמה</> : <>בפעמות {bd(1)} ו־{bd(3)}</>) : every ? <>every beat</> : <>beats 1 and 3</>;
  if (a.worst === 'time')
    return he ? <>{bd(`${a.timeMs} ms`)} מהפעמה בממוצע, היעד עד {bd(`${LH_ACCOMP.timeMs} ms`)}.</> : <>{bd(`${a.timeMs} ms`)} off the beat on average, aim {bd(`${LH_ACCOMP.timeMs} ms`)} or less.</>;
  if (a.worst === 'cover')
    return line
      ? he ? <>קו הבס מנגן {beats}: {got(a.cover)}היעד {pct(LH_ACCOMP.cover)}.</> : <>the bass line plays {beats}: {got(a.cover)}aim {pct(LH_ACCOMP.cover)}.</>
      : he ? <>כל אקורד מקבל ווייסינג: {got(a.cover)}היעד {pct(LH_ACCOMP.cover)}.</> : <>every chord gets a voicing: {got(a.cover)}aim {pct(LH_ACCOMP.cover)}.</>;
  return line
    ? he ? <>צליל אקורד או צליל גישה {beats}: {got(a.fit)}היעד {pct(LH_ACCOMP.fit)}.</> : <>a chord tone or an approach on {beats}: {got(a.fit)}aim {pct(LH_ACCOMP.fit)}.</>
    : he ? <>כל ווייסינג מתאים לאקורד (בסולם, עם הטרצה או הספטימה): {got(a.fit)}היעד {pct(LH_ACCOMP.fit)}.</> : <>each voicing fits its chord (in the scale, with its 3rd or 7th): {got(a.fit)}aim {pct(LH_ACCOMP.fit)}.</>;
}

/** SPEC-LH-COMP-AXIS B4: the result's one left-hand row — counted with the sessions so far (a mark per session), or not
 *  counted and what was asked. */
function CreditRow({ c, lang, every }: { c: LhResultCredit; lang: Lang; every?: boolean }) {
  const he = lang === 'he';
  const not = tx('lhNot', lang);
  return (
    <p className={`tx-note tx-credit${c.state === 'counted' || c.state === 'fit' ? ' tx-credit-1' : ''}`} data-lh-credit={c.state === 'acc' ? `acc-${c.acc.worst ?? 'none'}` : c.state}>
      <span>
        {c.state === 'counted' ? (
          tx('lhIn', lang)
        ) : c.state === 'mic' ? (
          tx('lhMic', lang)
        ) : (
          <>
            {not}:{' '}
            {c.state === 'fit' ? (
              he ? <>צריך {bd(`${Math.round(VERDICT_PROFILES.take.clean * 100)}%`)} מהצלילים</> : <>{bd(`${Math.round(VERDICT_PROFILES.take.clean * 100)}%`)} of its notes must fit</>
            ) : c.state === 'asked' ? (
              <>
                {he ? 'צריך לנגן ' : 'play '}
                <bdi>{lhStepName(c.step, PIANO_LH)[lang]}</bdi>
              </>
            ) : c.state === 'tempo' ? (
              he ? <>נספרת מ־{bd(`♩ = ${c.bpm}`)}</> : <>counts from {bd(`♩ = ${c.bpm}`)}</>
            ) : (
              <AccWhy a={c.acc} lang={lang} every={every} />
            )}
          </>
        )}
      </span>
      {c.state === 'counted' && (
        <span className="tx-sess">
          <span className="tx-seg" aria-hidden="true">
            {Array.from({ length: c.of }, (_, i) => (
              <i key={i} className={i < c.sessions ? 'on' : ''} />
            ))}
          </span>
          <span>
            {bd(c.sessions)} {he ? 'מתוך' : 'of'} {bd(c.of)} {he ? 'אימונים' : 'sessions'}
          </span>
        </span>
      )}
    </p>
  );
}

/** The legend of the colours on screen (every set of marks has one). `inline` (the phone): the kit's one-line legend,
 *  both hands' marks in one row group (a head and a voicing box need no hand title), so the result fits one screen. */
export function TxLegend({ t, mode, lang, inline, more = [], before = [], only }: { /** Only these marks (by id); absent: all. */ only?: ReadonlySet<string>; /** Marks that come first in the line (the landing patches). */ before?: LegendItem[]; t: Transcript; mode: TranscriptMode; lang: Lang; inline?: boolean; /** The bar map's marks (the phone: one legend under the map). */ more?: LegendItem[] }) {
  if (mode === 'open')
    return (
      <Legend
        lang={lang}
        inline={inline}
        items={[
          { mark: <TxHead c="in" />, label: tx('ct', lang), id: 'ct' },
          { mark: <TxHead c="ink" />, label: tx('other', lang), id: 'ink' },
          ...more,
        ]}
        data-tx-legend="open"
      />
    );
  const strict = t.pool !== 'scale';
  const rh = [
    {
      mark: <TxHead c="in" />,
      label: strict ? tx('ctIn', lang) : tx('in', lang),
      id: 'in',
    },
    ...(!strict ? [{ mark: <TxApproach />, label: tx('appr', lang), id: 'appr' }] : []),
    {
      mark: <TxHead c="out" />,
      label: tx('out', lang),
      id: 'out',
    },
  ];
  const lh = [
    { mark: <TxFit ok />, label: tx('fits', lang), id: 'fit' },
    { mark: <TxFit ok={false} />, label: tx('noFit', lang), id: 'nofit' },
  ];
  // one legend (the phone): the map's ring and diamond say what the staff's red head and unfit voicing say, so each
  // stands beside its twin under one label
  const twin: Record<string, string> = { out: 'map-out', nofit: 'map-lh' };
  // the short marks first and the approach (the longest words) last, so the rows pack
  const joined = (items: LegendItem[]): LegendItem[] => [
    ...items
      .filter((it) => it.id !== 'appr')
      .map((it) => {
        const m = more.find((x) => x.id === twin[it.id ?? '']);
        return m ? { ...it, mark: <span className="tx-twin">{it.mark}{m.mark}</span> } : it;
      }),
    ...more.filter((x) => !Object.values(twin).includes(x.id ?? '')),
    ...items.filter((it) => it.id === 'appr'),
  ];
  const voiced = t.lh === 'voicings' && t.voicings.length > 0;
  if (inline) return <Legend lang={lang} items={[...before, ...joined((voiced ? [...rh, ...lh] : rh).filter((x) => !only || only.has(x.id)))]} inline data-tx-legend={voiced ? 'both' : 'rh'} />;
  // the desk (SPEC-LH-COMP-AXIS B4 mockup): one card — the right hand, the left hand, the bar map, each with its title
  return (
    <>
      <Legend lang={lang} title={voiced ? tx('rh', lang) : undefined} items={[...before, ...rh]} data-tx-legend="rh" />
      {voiced && <Legend lang={lang} title={tx('lhT', lang)} items={lh} data-tx-legend="lh" />}
      {more.length > 0 && <Legend lang={lang} title={tx('mapT', lang)} items={more} data-tx-legend="map" />}
    </>
  );
}

/** The counts under the sheet: by the rules / approaches / not (graded), chord tones / other (open). A count of 0 gets no
 * tile (owner rule: no zero tiles); the tiles left share the row. */
export function TxCounts({ t, mode, lang }: { t: Transcript; mode: TranscriptMode; lang: Lang }) {
  const c = t.counts;
  const he = lang === 'he';
  const rows: [string, ReactNode, number, string][] =
    mode === 'open'
      ? [
          ['ct', <TxHead c="in" />, c.in, he ? 'צלילי אקורד' : 'chord tones'],
          ['ink', <TxHead c="ink" />, c.ink, he ? 'צלילים אחרים' : 'other notes'],
        ]
      : [
          ['in', <TxHead c="in" />, c.in, t.pool !== 'scale' ? (he ? 'צלילי אקורד' : 'chord tones') : he ? 'לפי הכללים' : 'by the rules'],
          ['appr', <TxApproach />, c.appr, he ? 'גישה' : 'approach'],
          ['out', <TxHead c="out" />, c.out, he ? 'לא לפי הכללים' : 'not by the rules'],
        ];
  const shown = rows.filter(([, , n]) => n > 0);
  if (!shown.length) return null;
  return (
    <div className="tx-counts">
      {shown.map(([k, mk, n, label]) => (
        <div className="tx-n" key={k} data-tx-count={k}>
          <b>
            {mk}
            {bd(n)}
          </b>
          <small>{label}</small>
        </div>
      ))}
    </div>
  );
}

/** One "Why?" line of a red note: the bar, the note and chord, what the rules wanted; fine jazz in general behind "Why?". */
export function whyText(w: WhyLine, lang: Lang): { line: ReactNode; why?: ReactNode } {
  const he = lang === 'he';
  const n = bd(w.names.note);
  const ch = bd(w.sym);
  const bar = he ? <>תיבה {bd(w.bar)}: </> : <>Bar {bd(w.bar)}: </>;
  let line: ReactNode;
  if (w.want.kind === 'rest')
    line = he ? <>{bar}תיבת מנוחה, בלי צלילים.</> : <>{bar}a rest bar, no notes.</>;
  else if (w.want.kind === 'ct')
    line = he ? (
      <>
        {bar}
        {n} על {ch} הוא לא צליל אקורד.
      </>
    ) : (
      <>
        {bar}
        {n} over {ch} is not a chord tone.
      </>
    );
  else if (w.want.kind === '37')
    line = he ? (
      <>
        {bar}
        {n} על {ch} הוא לא טרצה או ספטימה.
      </>
    ) : (
      <>
        {bar}
        {n} over {ch} is not a 3rd or a 7th.
      </>
    );
  else if (w.want.kind === 'has')
    line = he ? (
      <>
        {bar}
        {n} על {ch}; באקורד יש {bd(w.names.want ?? '')}.
      </>
    ) : (
      <>
        {bar}
        {n} over {ch}; the chord has {bd(w.names.want ?? '')}.
      </>
    );
  else {
    const sc = scaleLabel(w.want.mode, w.names.root, lang);
    const near = bd(w.names.want ?? '');
    line = sc ? (
      he ? (
        <>
          {bar}
          {n} על {ch}, מחוץ לסולם. הסולם כאן {bd(sc)}, עם {near}.
        </>
      ) : (
        <>
          {bar}
          {n} over {ch}, outside the scale. The scale here is {bd(sc)} ({near}).
        </>
      )
    ) : he ? (
      <>
        {bar}
        {n} על {ch}, מחוץ לסולם.
      </>
    ) : (
      <>
        {bar}
        {n} over {ch}, outside the scale.
      </>
    );
  }
  // one short line per note (the rule is named in the line); "Why?" holds only what jazz in general would say
  const e = w.elsewhere;
  const why = !e || (w.want.kind !== 'ct' && w.want.kind !== '37') ? undefined : e.kind === 'approach' ? (
      he ? (
        <>בג׳אז באופן כללי: צליל גישה טוב ל־{bd(w.names.to ?? '')}.</>
      ) : (
        <>In jazz in general: a good approach to {bd(w.names.to ?? '')}.</>
      )
    ) : he ? (
      <>בג׳אז באופן כללי: צליל של הסולם.</>
    ) : (
      <>In jazz in general: a note of the scale.</>
    );
  return { line, why };
}
function WhyRow({ w, lang }: { w: WhyLine; lang: Lang }) {
  const [open, setOpen] = useState(false);
  const { line, why } = whyText(w, lang);
  return (
    <div className="tx-why" data-tx-why={w.bar}>
      {w.hand === 'L' && w.want.kind === 'has' ? <TxFit ok={false} /> : <TxHead c="out" />}
      <span>
        {line}
        {why && (
          <>
            {' '}
            <Tap className="tx-whyx" onClick={() => setOpen((x) => !x)} aria-expanded={open} data-why="1">
              {tx('why', lang)}
            </Tap>
            {open && <small>{why}</small>}
          </>
        )}
      </span>
    </div>
  );
}

// ───────────────────────────── listen back ─────────────────────────────

type PlayMode = 'band' | 'line' | 'loop';
/** What a transcript is drawn over: the take's form (its chords and, for a graded take, its rules), the meter, the key
 *  signature, and the band for Listen back (`band(beatS, b0)`: the band's events with beat `b0` at 0.06 s). */
export interface TxSource {
  g: StageGoal;
  meter: number;
  /** The take's key, for its names (engine/improv/spelling.ts). */
  key: TakeKey;
  band: (beatS: number, b0: number) => NoteEvent[];
  /** The notes the take writes out (Drill.notes): played as written, by the rules. */
  written?: Drill['notes'];
  /** The notes the take asks to land on (engine/landing.ts). */
  land?: readonly LandMark[];
  /** The take's own bars of rest are in its goal (stageMeasure.ts restMarked): a note there is against the rules, in the take as after it. Said even
   *  when there is none (Play-along): left out, a sheet painted those notes green. */
  drill: Pick<Drill, 'goal' | 'meter' | 'beats'> | undefined;
}
/** The take's notes as its rules read them. */
const classed = (src: Pick<TxSource, 'g' | 'drill'>, ns: Parameters<typeof classifyNotes>[1], written?: Parameters<typeof classifyNotes>[2]): CapturedNote[] => {
  const xs = classifyNotes({ ...src.g, feel: 'straight' }, ns, written);
  return src.drill ? restMarked(src.drill, xs) : xs;
};
/** A note heard while the take runs. */
export interface HeardNote {
  beat: number;
  midi: number;
  dur?: number;
}
/** A Drills / Repertoire improvisation take's source: its stage goal, its key, its own band. */
export const txSourceOf = (d: Drill): TxSource => ({ g: d.goal.stage!, drill: d, written: d.notes, land: landMarks(d), meter: d.meter || 4, key: takeKeyOf(d), band: (beatS, b0) => backingEvents(d, beatS, true, (b) => (b - b0) * beatS) });
/** The take played back: the notes as recorded (MIDI on the app's piano) and, by choice, the band — the playing bar reported. */
function usePlayback(src: TxSource, notes: readonly CapturedNote[], bpm: number, meter: number) {
  const [on, setOn] = useState(false);
  const [bar, setBar] = useState<number | null>(null);
  const ctl = useRef<AbortController | null>(null);
  const raf = useRef(0);
  useEffect(() => () => (ctl.current?.abort(), cancelAnimationFrame(raf.current)), []);
  const stop = () => {
    ctl.current?.abort();
    cancelAnimationFrame(raf.current);
    setOn(false);
  };
  const play = async (mode: PlayMode, from: number, to: number, total: number) => {
    stop();
    const c = new AbortController();
    ctl.current = c;
    const beatS = 60 / Math.max(1, bpm);
    const b0 = (from - 1) * meter;
    const b1 = to * meter;
    const ev: NoteEvent[] = [];
    if (mode !== 'line')
      for (const e of src.band(beatS, b0)) if (e.start >= 0 && e.start < (b1 - b0) * beatS + 0.06) ev.push(e);
    for (const n of notes)
      if (n.beat >= b0 - 0.12 && n.beat < b1 - 0.12)
        ev.push({
          midi: n.midi,
          start: 0.06 + Math.max(0, n.beat - b0) * beatS,
          duration: Math.max(0.08, n.dur * beatS),
          velocity: Math.max(0.25, Math.min(1, (n.vel ?? 80) / 127)),
        });
    setOn(true);
    let t0: number | null = null;
    const tick = () => {
      raf.current = requestAnimationFrame(tick);
      if (t0 === null) return;
      const beat = b0 + (performance.now() - t0) / 1000 / beatS;
      setBar(Math.min(total, Math.max(1, Math.floor(beat / meter) + 1)));
    };
    raf.current = requestAnimationFrame(tick);
    try {
      await piano.unlock();
      await piano.play(ev, (b1 - b0) * beatS + 0.3, c.signal, (heard) => (t0 = heard + 60));
    } catch {
      /* stopped */
    }
    if (ctl.current === c) {
      cancelAnimationFrame(raf.current);
      if (mode === 'loop' && !c.signal.aborted) return void play(mode, from, to, total);
      setOn(false);
    }
  };
  return { on, bar, play, stop };
}

// ───────────────────────────── the result card ─────────────────────────────

export interface TranscriptActions {
  /** Interaction with the transcript (the coach run pauses its flow). */
  onTouch?: () => void;
  /** Send the selected bars to Encore; returns what was saved (the confirmation sheet). */
  onSend?: (sel: [number, number], notes: readonly CapturedNote[], bpm: number) => SentPhrase | null;
}
export interface SentPhrase {
  id: string;
  chords: string[];
  key: number;
  keepsOut: { bar: number; midi: number }[];
  twoHands: boolean;
  onKeys: (all: boolean) => void;
  onFix: () => void;
  onNow: () => void;
}

/** The learner's own phrases (Encore's My phrases in the lick book): save one, or take it back (Fix notes). The ref goes
 *  first, so a keys switch right after a save builds on it. */
export interface PhraseBook {
  save: (l: Lick) => void;
  drop: (id: string) => void;
}
export function usePhraseBook(book: LickBook | undefined, onSettings: (p: { lickBook: LickBook }) => void, shared?: MutableRefObject<LickBook | undefined>): PhraseBook {
  const own = useRef<LickBook | undefined>(book);
  const cur = shared ?? own;
  useEffect(() => {
    if (!shared) own.current = book;
  }, [book, shared]);
  return {
    save: (l) => {
      const b = cur.current ?? {};
      cur.current = { ...b, own: [...(b.own ?? []).filter((x) => x.id !== l.id), l] };
      onSettings({ lickBook: cur.current });
    },
    drop: (id) => {
      const b = cur.current ?? {};
      cur.current = { ...b, own: (b.own ?? []).filter((x) => x.id !== id) };
      onSettings({ lickBook: cur.current });
    },
  };
}
/**
 * Select bars → Send to Encore, one path for every take (Drills, Repertoire, Play-along): the take is stored as an Encore
 * take and the selected bars saved as the learner's own phrase (Encore's own draft); Fix notes hands it to Encore's note
 * fixing, Practise now opens its run.
 */
export const encoreSender =
  (src: EncoreSrc, phrases: PhraseBook): NonNullable<TranscriptActions['onSend']> =>
  (sel, notes, tbpm) => {
    const pre = encoreSend(src, notes, tbpm, sel, 'mem:pending');
    if (!pre) return null;
    const takeId = putMemoryTake(pre.take);
    const e = encoreSend(src, notes, tbpm, sel, takeId);
    if (!e) return null;
    const home = src.key;
    phrases.save(e.lick);
    return {
      id: e.lick.id,
      chords: e.chords,
      key: home,
      keepsOut: e.keepsOut,
      twoHands: e.twoHands,
      onKeys: (all) => phrases.save(withKeys(e.lick, all, home)),
      onFix: () => (phrases.drop(e.lick.id), (location.hash = encoreHashFor(takeId, e.span))),
      onNow: () => (location.hash = `#/encore/run/${e.lick.id}~${home}`),
    };
  };

/**
 * The take's line written out after the take: the lead sheet (a page at a time, turned sideways or from the bar map), the
 * map, the legend, the counts and the red notes' "Why?" lines; Select bars → Send to Encore; Listen back. `mode`
 * 'graded' (a Drills or Repertoire take: its rules' two colours) or 'open' (Play-along: chord tones green, the rest ink).
 */
export function TakeTranscript({
  src,
  notes,
  bpm,
  lang,
  mode = 'graded',
  actions = {},
  start,
  lh: lhRes = null,
  say,
  compOut = false,
  landed,
}: {
  /** What became of the take's landings (landing.ts landResults). */ landed?: readonly LandResult[] | null;
  src: TxSource;
  notes: readonly CapturedNote[];
  bpm: number;
  lang: Lang;
  mode?: 'graded' | 'open';
  actions?: TranscriptActions;
  /** Dev gallery: open on Listen back, or on a selection (and its confirmation). */ start?: { listenAt: number } | { sel: [number, number]; saved?: boolean };
  /** SPEC-LH-COMP-AXIS B4: what the take's left hand counted for (lhTakeResult of the take). */
  lh?: LhTakeResult | null;
  /** The bars the take's line names (TakeMetrics.say): outlined on the sheet and marked on the bar map. */
  say?: readonly number[];
  /** The learner comped under the line (TakeMetrics.compOut): one neutral message, nothing marked. */
  compOut?: boolean;
}) {
  const { g, meter, key } = src;
  const t = useMemo(() => transcriptOf(g, notes, { meter, key, mode, bpm, comp: compOut }), [g, notes, meter, key, mode, bpm, compOut]);
  const land = useMemo<LandLayer | null>(() => (src.land?.length && landed ? { marks: src.land, results: landed } : null), [src.land, landed]);
  const wide = useWide();
  const grand = t.lh !== 'none';
  const shape = pageShape(wide, grand, false);
  const firstRed = Math.min(say?.[0] ?? t.bars, t.outBars[0] ?? t.bars, t.lhBadBars[0] ?? t.bars, t.bars) - 1;
  const startSel = start && 'sel' in start ? start.sel : null;
  const demoNow = start && 'listenAt' in start ? start.listenAt : null;
  const [page, setPage] = useState(() => Math.floor((startSel ? startSel[0] - 1 : demoNow ? demoNow - 1 : firstRed) / shape.per) * shape.per);
  const [sel, setSel] = useState<[number, number] | null>(startSel);
  const [selecting, setSelecting] = useState(!!startSel);
  const [listen, setListen] = useState(!!demoNow);
  const [pmode, setPmode] = useState<PlayMode>('band');
  const [sent, setSent] = useState<SentPhrase | null>(() =>
    startSel && start && 'saved' in start && start.saved ? (actions.onSend?.(startSel, notes, bpm) ?? null) : null,
  );
  const [all12, setAll12] = useState(true);
  const pb = usePlayback(src, notes, bpm, meter);
  const he = lang === 'he';
  const per = shape.per;
  const pageOf = (bar: number) => Math.floor((bar - 1) / per) * per;
  useEffect(() => {
    if (pb.on && pb.bar !== null && pageOf(pb.bar) !== page) setPage(pageOf(pb.bar));
  }, [pb.bar]); // eslint-disable-line react-hooks/exhaustive-deps
  const vis: [number, number] = [page + 1, Math.min(t.bars, page + per)];
  const allShown = per >= t.bars;
  const nowBar = pb.bar ?? demoNow ?? vis[0];
  const chorusOf = (b: number) => Math.min(g.choruses, Math.floor(((b - 1) * meter) / Math.max(1, g.chorusBeats)) + 1);
  const touch = () => actions.onTouch?.();
  const turn = (d: number) => setPage((p) => Math.max(0, Math.min(Math.floor((t.bars - 1) / per) * per, p + d * per)));
  const sx = useRef<number | null>(null);
  const tapBar = (b: number) => {
    touch();
    if (selecting) {
      setSel((s) => (!s ? [b, b] : s[0] === s[1] && s[0] !== b ? [Math.min(s[0], b), Math.max(s[0], b)] : [b, b]));
      return;
    }
    if (listen && pb.on) return void pb.play(pmode, b, pmode === 'loop' && sel ? Math.max(...sel) : t.bars, t.bars);
    setPage(pageOf(b));
  };
  const dragTo = (b: number) =>
    setSel((s) => (!s ? [b, b] : Math.abs(b - s[0]) <= Math.abs(b - s[1]) ? [Math.min(b, s[1]), Math.max(b, s[1])] : [Math.min(s[0], b), Math.max(s[0], b)]));
  const why = t.why.filter((w) => w.bar >= vis[0] && w.bar <= vis[1]).slice(0, 2);
  const pct = t.counts.notes ? Math.round((t.counts.in / t.counts.notes) * 100) : 0;
  const fit = t.voicings.filter((v) => v.fits).length;
  const lhWhy = t.lh === 'voicings' ? t.why.filter((w) => w.hand === 'L') : [];
  // the left hand's heading: the comping step the take asked for (the mic never measures it), else what was played; its
  // count: a written step's chords as the take judged them, else the transcript's own voicings
  const served = g.lh && !g.lh.mic ? g.lh : null;
  const lhFit = lhRes?.fit ?? (t.lh === 'voicings' ? { ok: fit, of: t.voicings.length } : null);
  // the bar map's marks: under the map on the desk; on the phone they join the one-line legend (one screen, no scroll)
  const mapMarks: LegendItem[] = [
    ...(mode === 'graded' && t.outBars.length > 0 ? [{ mark: <i className="tx-o" />, label: tx('mapOut', lang), id: 'map-out' }] : []),
    ...(mode === 'graded' && t.lhBadBars.length > 0 ? [{ mark: <i className="tx-d" />, label: tx('mapLh', lang), id: 'map-lh' }] : []),
    {
      mark: (
        <i className="tx-v">
          <i />
        </i>
      ),
      label: tx('onScreen', lang),
      id: 'map-vis',
    },
    { mark: <Icon k="swap" size={14} />, label: tx('swipe', lang), id: 'map-swipe' },
  ];
  const keptName = (k: { bar: number; midi: number }) => t.piece.notes.find((n) => n.bar + 1 === k.bar && n.midi === k.midi)?.spell ?? noteOver(k.midi, null, key);
  const landMarksWords = land ? landLegend(land, lang) : [];
  const sheet = (
    <div
      className="tx-swipe"
      onPointerDown={(e) => (sx.current = e.clientX)}
      onPointerUp={(e) => {
        if (sx.current !== null && Math.abs(e.clientX - sx.current) > 48) turn(e.clientX < sx.current ? 1 : -1);
        sx.current = null;
      }}
    >
      <LeadSheet t={t} from={page} count={per} line={shape.line} lang={lang} sel={sel} now={listen ? (pb.on ? pb.bar : demoNow) : null} onBar={tapBar} say={say} land={land} />
    </div>
  );
  return (
    <div className="tx-wrap" data-tx-mode={mode} data-tx-bars={t.bars} data-tx-lh={t.lh}>
      <section className="tx-card k-card" data-tx-card="1">
        <h4 className="tx-h">
          <span>{tx('yourLine', lang)}</span>
          <small>
            {he ? 'תיבות' : 'bars'} {bd(range(vis[0], vis[1]))}
            {t.swing ? ` · ${tx('swing', lang)}` : ''}
          </small>
        </h4>
        {grand && (
          <div className="tx-hand" data-tx-hand="R">
            <span>{tx('rhLine', lang)}</span>
            {/* (bars to fix: the notes' own share would read as "all is well") */}
            {mode === 'graded' && !say?.length && <span>{he ? <>{bd(`${pct}%`)} לפי הכללים</> : <>{bd(`${pct}%`)} in the rules</>}</span>}
          </div>
        )}
        {sheet}
        {say?.length ? <Legend inline lang={lang} items={[{ mark: <i className="tx-w" />, label: tx('mapSay', lang), id: 'say' }]} data-tx-say-legend="1" /> : null}
        {compOut && (
          <p className="tx-small" data-tx-comp-out="1">
            {tx('compOut', lang)}
          </p>
        )}
        {grand && !compOut && (
          <div className="tx-hand tx-hand-l" data-tx-hand="L">
            <span>
              {served ? (
                <>
                  {tx('lhT', lang)}:{' '}
                  <bdi className="tx-step">{lhStepName(served.v, PIANO_LH)[lang]}</bdi>
                </>
              ) : t.lh === 'voicings' ? (
                tx('lhVoicings', lang)
              ) : (
                tx('lhLine', lang)
              )}
            </span>
            {mode === 'graded' && lhFit && (
              <span>
                {he ? (
                  <>
                    {bd(lhFit.ok)} מתוך {bd(lhFit.of)} מתאימים
                  </>
                ) : (
                  <>
                    {bd(lhFit.ok)} of {bd(lhFit.of)} fit
                  </>
                )}
              </span>
            )}
          </div>
        )}
        {!allShown && (
          <>
            {/* the phone: the swipe hint joins the map's legend and "Select bars" below is the one way to select (one
                screen, no scroll); the desk keeps the hint row */}
            {wide && (
              <div className="tx-hint">
                <span>
                  <Icon k="swap" size={14} />
                  {tx('swipe', lang)}
                </span>
                {!listen && !selecting && actions.onSend && (
                  <Tap className="tx-sel-go" onClick={() => (touch(), setSelecting(true))} data-tx-select="1">
                    {tx('tapSel', lang)}
                  </Tap>
                )}
              </div>
            )}
            <BarMap
              t={t}
              vis={vis}
              sel={sel}
              now={listen ? (pb.on ? pb.bar : demoNow) : null}
              lang={lang}
              onBar={tapBar}
              onDrag={selecting ? dragTo : undefined}
              mode={mode}
              say={say}
            />
          </>
        )}
        {allShown && !listen && !selecting && actions.onSend && (
          <div className="tx-hint">
            <span />
            <Tap className="tx-sel-go" onClick={() => (touch(), setSelecting(true))} data-tx-select="1">
              {tx('tapSel', lang)}
            </Tap>
          </div>
        )}
        {!wide && <TxLegend t={t} mode={mode} lang={lang} inline more={allShown ? [] : mapMarks} before={landMarksWords} />}
      </section>
      {mode === 'open' && (
        <p className="tx-note tx-open-note" data-tx-open-note="1">
          <Icon k="tip" size={16} />
          {tx('open', lang)}
        </p>
      )}
      {listen && (
        <section className="tx-card k-card tx-trans" data-tx-listen={pb.on ? 'on' : 'off'}>
          <div className="tx-trow">
            <Button
              variant="primary"
              size="sm"
              icon={<Icon k={pb.on ? 'pause' : 'play'} size={16} />}
              aria-label={pb.on ? tx('pause', lang) : tx('play', lang)}
              onClick={() =>
                pb.on
                  ? pb.stop()
                  : void pb.play(pmode, pmode === 'loop' && sel ? Math.min(...sel) : vis[0], pmode === 'loop' && sel ? Math.max(...sel) : t.bars, t.bars)
              }
              data-tx-play="1"
            />
            <span className="tx-tpos">
              <b>
                {he ? (
                  <>
                    תיבה {bd(nowBar)} מתוך {bd(t.bars)}
                  </>
                ) : (
                  <>
                    Bar {bd(nowBar)} of {bd(t.bars)}
                  </>
                )}
              </b>
              <small>
                {he ? (
                  <>
                    סבב {bd(chorusOf(nowBar))} מתוך {bd(g.choruses)}
                  </>
                ) : (
                  <>
                    Chorus {bd(chorusOf(nowBar))} of {bd(g.choruses)}
                  </>
                )}{' '}
                · {pmode === 'line' ? (he ? 'רק הליין שלכם' : 'your line only') : he ? 'הטייק שלכם עם הלהקה' : 'your take with the band'}
              </small>
            </span>
            <span className="tx-tempo">{bd(`♩ ${Math.round(bpm)}`)}</span>
          </div>
          <div className="tx-pbar" aria-hidden="true">
            <i
              style={{
                width: `${Math.round(((nowBar - 1) / Math.max(1, t.bars)) * 100)}%`,
              }}
            />
          </div>
          <Segmented<PlayMode>
            size="sm"
            value={pmode}
            onChange={(v) => (setPmode(v), pb.on && pb.stop())}
            label={tx('listen', lang)}
            options={[
              { id: 'band', label: tx('withBand', lang) },
              { id: 'line', label: tx('lineOnly', lang) },
              { id: 'loop', label: tx('loopSel', lang), disabled: !sel },
            ]}
            data-tx-pmode={pmode}
          />
          <p className="tx-small">{tx('followHint', lang)}</p>
        </section>
      )}
      {!listen && mode === 'open' && <TxCounts t={t} mode={mode} lang={lang} />}
      {!listen && mode === 'graded' && (!grand || wide) && <TxCounts t={t} mode={mode} lang={lang} />}
      {!listen &&
        !selecting &&
        mode === 'graded' &&
        (t.lh === 'voicings' ? lhWhy.slice(0, 2) : why).slice(0, wide ? 2 : 1).map((w) => <WhyRow key={`${w.bar}:${w.ni}`} w={w} lang={lang} />)}
      {!listen && !selecting && mode === 'graded' && lhRes?.credit && <CreditRow c={lhRes.credit} lang={lang} every={g.lhFree === 'line4'} />}
      {wide && (
        <section className="tx-card k-card" data-tx-legend-card="1">
          <TxLegend t={t} mode={mode} lang={lang} more={allShown ? [] : mapMarks.filter((m) => m.id !== 'map-swipe')} before={landMarksWords} />
        </section>
      )}
      {selecting ? (
        <>
          <div className="tx-selbar" data-tx-selbar={sel ? `${sel[0]}-${sel[1]}` : ''}>
            <span>
              <b>{sel ? he ? <>נבחרו תיבות {bd(range(sel[0], sel[1]))}</> : <>Bars {bd(range(sel[0], sel[1]))} selected</> : tx('tapSel', lang)}</b>
              <small>{tx('dragH', lang)}</small>
            </span>
            <Button variant="ghost" size="sm" onClick={() => (setSelecting(false), setSel(null))} data-tx-cancel="1">
              {tx('cancel', lang)}
            </Button>
          </div>
          <Button
            variant="primary"
            block
            icon={<LineIcon k="encore" size={18} />}
            disabled={!sel}
            onClick={() => sel && setSent(actions.onSend?.(sel, notes, bpm) ?? null)}
            data-tx-send="1"
          >
            {tx('send', lang)}
          </Button>
        </>
      ) : (
        <div className="tx-acts">
          {actions.onSend && (
            <Button size="md" onClick={() => (touch(), setSelecting(true), setListen(false), pb.stop())} data-tx-select-btn="1">
              {tx('select', lang)}
            </Button>
          )}
          <Button
            size="md"
            icon={<Icon k={listen ? 'close' : 'play'} size={16} />}
            onClick={() => (touch(), listen ? (pb.stop(), setListen(false)) : setListen(true))}
            data-tx-listen-btn="1"
          >
            {listen ? (he ? 'סגירה' : 'Close') : tx('listen', lang)}
          </Button>
        </div>
      )}
      {sent && sel && (
        <Sheet
          lang={lang}
          title={tx('saved', lang)}
          onClose={() => (setSent(null), setSelecting(false), setSel(null))}
          data-tx-saved={sent.id}
          actions={
            <>
              <Button onClick={sent.onFix} data-tx-fix="1">
                {tx('fix', lang)}
              </Button>
              <Button variant="primary" icon={<Icon k="play" size={16} />} onClick={sent.onNow} data-tx-now="1">
                {tx('now', lang)}
              </Button>
            </>
          }
        >
          <p className="tx-small">{tx('savedSub', lang)}</p>
          <LeadSheet
            t={{
              ...t,
              colour: t.colour.map((c, i) => (t.piece.notes[i].hand === 'R' ? c : 'ink')),
              voicings: [],
            }}
            from={Math.min(...sel) - 1}
            count={Math.min(2, Math.abs(sel[1] - sel[0]) + 1)}
            line={2}
            lang={lang}
          />
          <dl className="tx-kv">
            <dt>{tx('name', lang)}</dt>
            <dd>
              {tx('myLine', lang)} ·{' '}
              {sent.chords.map((c, k) => (
                <span key={k}>
                  {k > 0 ? ' ' : ''}
                  {bd(c)}
                </span>
              ))}
            </dd>
            <dt>{tx('barsK', lang)}</dt>
            <dd>
              {he ? <>{bd(range(Math.min(...sel), Math.max(...sel)))} מהטייק</> : <>{range(Math.min(...sel), Math.max(...sel))} of the take</>} ·{' '}
              {bd(`♩ ${Math.round(bpm)}`)}
            </dd>
            <dt>{tx('savedK', lang)}</dt>
            <dd>
              {he ? 'כפי שניגנתם' : 'as played'}
              {sent.twoHands ? (he ? ', עם הווייסינגים של יד שמאל' : ', with the left-hand voicings') : ''}
              {sent.keepsOut[0] ? (
                he ? (
                  <>
                    ; ה־{bd(keptName(sent.keepsOut[0]))} בתיבה {bd(sent.keepsOut[0].bar)} נשאר
                  </>
                ) : (
                  <>
                    ; the {bd(keptName(sent.keepsOut[0]))} in bar {sent.keepsOut[0].bar} is kept
                  </>
                )
              ) : (
                ''
              )}
            </dd>
          </dl>
          <Toggle checked={all12} onChange={(v) => (setAll12(v), sent.onKeys(v))} label={tx('keys12', lang)} hint={tx('keys12h', lang)} data-tx-keys="1" />
          <Tap className="tx-back" onClick={() => (setSent(null), setSelecting(false), setSel(null))} data-tx-back="1">
            {tx('backTake', lang)}
          </Tap>
        </Sheet>
      )}
    </div>
  );
}

// ───────────────────────────── during the take ─────────────────────────────

/** The live sheet's notes: the given ones (a call, a motif, a written passage: the app's own, never against the rules) and the heard ones. */
export function liveNotes(src: Pick<TxSource, 'g' | 'meter' | 'written' | 'drill'>, given: readonly { beat: number; dur: number; midi: number }[], heard: readonly HeardNote[], roles?: readonly BarRole[], left: readonly { beat: number; dur: number; midi: number }[] = []): CapturedNote[] {
  const giv = (b: number) => roles?.[Math.floor((b + 0.05) / src.meter)] === 'written';
  // (a left hand written out stands on the sheet once: played as written it is not drawn over itself)
  const asWritten = (n: HeardNote) => left.some((x) => x.midi === n.midi && Math.abs(x.beat - n.beat) < 0.5);
  return classed(src, [
    ...given.map((n) => ({ ...n, hand: 'R' as const })),
    ...left.map((n) => ({ ...n, hand: 'L' as const })),
    // (a given bar shows its written notes, not a second copy of them as played)
    ...heard.filter((n) => !giv(n.beat) && !asWritten(n)).map((n) => ({ beat: n.beat, dur: n.dur ?? 0.5, midi: n.midi })),
  ], [...(src.written ?? []), ...given.map((n) => ({ beat: n.beat, pitch: n.midi }))]);
}

/**
 * During the take (frame "live"): the lead sheet is the screen — the line written on it in ink as it is played, the page
 * turning by itself, a small "Colours while playing" switch (off by default). The sheet carries the chords: no strip under it
 * (coordinator 2026-12-22, one screen).
 * `heard`: the notes heard so far (beats on the form, swing already straightened); `beat`: the take's beat (−1 idle).
 */
export function LiveLeadSheet({
  src,
  open = false,
  bpm,
  heard,
  beat,
  lang,
  colours,
  onColours,
  roles,
  given,
  left,
  bass,
  held = false,
  landed,
}: {
  /** What became of the notes to land on: the take is over, or "Colours while playing" is on. Absent: every patch stays violet. */
  landed?: readonly LandResult[] | null;
  /** The take is over and the next one comes by itself: the same page with what was played, no "now". */
  held?: boolean;
  /** The take's form (a stage drill's txSourceOf, or Play-along's open goal over its chart). */
  src: TxSource;
  /** Play-along (no rules): the colours switch shows chord tones green and the rest ink, never red. */
  open?: boolean;
  bpm?: number;
  heard: readonly HeardNote[] | null;
  beat: number;
  lang: Lang;
  colours: boolean;
  onColours: (on: boolean) => void;
  /** A stage's take (ui/ImproTake.tsx): what each bar is, and the notes of the bars that are given. */
  roles?: readonly BarRole[];
  given?: readonly { beat: number; dur: number; midi: number }[];
  /** The left hand's notes where the take writes them out (stageTask.ts givenLeft). */
  left?: readonly { beat: number; dur: number; midi: number }[];
  /** The take has a left-hand part: a bass staff from its first beat, or none to its end (absent, and on a
   *  phone, which has no room for a second staff before it is played: as the notes come). */
  bass?: boolean;
}) {
  const { g, meter, key, written, drill } = src;
  const notes = useMemo(() => liveNotes({ g, meter, written, drill }, given ?? [], heard ?? [], roles, left), [g, heard, given, left, roles, meter, written, drill]);
  const t = useMemo(
    () =>
      transcriptOf({ ...g, feel: 'straight' }, notes, {
        meter,
        key,
        mode: open && colours ? 'open' : 'live',
        live: true,
        colours,
        ...(bpm ? { bpm } : {}),
      }),
    [g, notes, meter, key, colours, open, bpm],
  );
  const land = useMemo<LandLayer | null>(() => (src.land?.length ? { marks: src.land, results: landed ?? null, now: beat >= 0 ? beat : null } : null), [src.land, landed, beat]);
  const wide = useWide();
  // (a screen the sheet fills, ScoreView fitNext 'whole': two lines at the size their room gives, the next one always in view)
  const fills = useFills();
  const short = useShort() && !fills;
  const shape = pageShape(wide, false, true, short);
  // (eight bars whose staves would be too small to read in the room there is, or whose lines a page crowded with the rules hides: four, for
  // as long as the window stays as it is — the page before the take is the take's page)
  const win = typeof innerWidth === 'number' ? `${innerWidth}x${innerHeight}` : '';
  const [small, setSmall] = useState<string | null>(null);
  const per = small === win && fills ? Math.min(4, shape.per) : shape.per;
  // (between two takes: the page of the first note against the rules, else the page the take ended on)
  const bad = held ? withMisses(t, land).colour.indexOf('out') : -1;
  const lastBar = Math.max(1, ...t.piece.notes.map((n) => n.bar + 1));
  const bar = beat >= 0 ? Math.min(t.bars, Math.floor(beat / meter) + 1) : !held ? 1 : bad >= 0 ? t.piece.notes[bad].bar + 1 : Math.min(t.bars, lastBar);
  const from = livePage(bar, t.bars, per);
  return (
    <div className="tx-live" data-tx-live={bar}>
      <section className="tx-card k-card">
        {/* (a stage's take has its own heading: the task, and the hands' jobs by the keyboard) */}
        {!roles && (
          <h4 className="tx-h">
            <span>{tx('sheet', lang)}</span>
            <small>{tx('written', lang)}</small>
          </h4>
        )}
        <LeadSheet t={t} from={from} count={per} line={shape.line} lang={lang} cursor={beat >= 0 ? beat : null} fill={fills} running={open} onPlan={(p) => void (p && (p.paged || p.scale * 10 < TAKE_FLOOR_GAP) && p.lines > 1 && setSmall(win))} roles={roles} bass={fills ? bass : undefined} land={land} />
        {/* (a stage's take keeps the switch by its "To pass") */}
        {!roles && (
          <div className="tx-hint">
            <span>{tx('turns', lang)}</span>
            <Toggle checked={colours} onChange={onColours} label={tx('colours', lang)} data-tx-colours={colours ? 'on' : 'off'} />
          </div>
        )}
      </section>
    </div>
  );
}

/** One line of words for every mark on the live sheet: the landing patches, and the notes' two colours once they are coloured. */
export function LiveLegend({ src, heard, landed, colours, lang }: { src: TxSource; heard: readonly HeardNote[] | null; landed?: readonly LandResult[] | null; colours: boolean; lang: Lang }) {
  // (only the marks that are there: a take without a red note does not explain one)
  const shown = useMemo(() => {
    if (!colours) return undefined;
    const ns = classed(src, (heard ?? []).map((n) => ({ beat: n.beat, dur: n.dur ?? 0.5, midi: n.midi })), src.written);
    const missed = landed?.some((x) => x.state === 'missed');
    return new Set([...(ns.some((n) => n.rule === 'in') ? ['in'] : []), ...(missed || ns.some((n) => n.rule === 'out') ? ['out'] : []), ...(ns.some((n) => n.appr) ? ['appr'] : []), 'fit', 'nofit']);
  }, [src, heard, landed, colours]);
  const t = useMemo(() => transcriptOf(src.g, [], { meter: src.meter, key: src.key, mode: 'live' }), [src]);
  const items = src.land?.length ? landLegend({ marks: src.land, results: landed ?? null }, lang) : [];
  if (colours) return <TxLegend t={t} mode="live" lang={lang} inline before={items} only={shown} />;
  return items.length ? <Legend inline lang={lang} items={items} data-tx-legend="land" /> : null;
}

export { selectionBeats };
