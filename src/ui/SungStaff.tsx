// SPEC-SUNG-TIME §4.6: a timed sung line on the piece coach's score view — the gliding cursor, the window bars, the
// sung pitch line (engine/sungLine.ts), the marks after the take, and one small in-tune line under it. Ear and memory
// items show an empty staff while singing; the notes and marks come after the take.

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { NoteMark } from '../engine/noteMarks';
import type { SungFrame } from '../engine/sing';
import { lineTier, lowVoice, sungLinePoints, sungPiece, timeToQ } from '../engine/sungLine';
import { ScoreView, type SungOverlay } from './ScoreView';

export interface SungStaffProps {
  /** Sounding pitches. */
  targets: readonly number[];
  /** The line's grid: s from beat 1. */
  pulse: { beat: number; onsets: readonly number[]; length: number };
  /** A fast run: written evenly (sixteenths / eighths). */
  run?: boolean;
  /** The take's frames and beat 1 on their clock (s; null = not known yet). */
  frames: () => readonly SungFrame[];
  zero: () => number | null;
  /** performance.now() of beat 1 while the take runs (the cursor); null = no cursor. */
  clockZero: number | null;
  /** The course's pass band (cents). */
  pass: number;
  marks?: Map<number, NoteMark>;
  hideNotes?: boolean;
  /** The saved voice range: a low voice gets the treble clef with an 8 below. */
  range?: { low: number; high: number } | null;
  /** The small in-tune line (while singing). */
  meter?: boolean;
  lang: 'he' | 'en';
  /** The review: tap a note for its detail. */
  onNote?: (i: number) => void;
  selected?: number | null;
  /** The take played back: s from beat 1 (the cursor follows it); null = not playing. */
  playTime?: (() => number | null) | null;
}

/** Target size of a staff space (px): a phone, a wider screen. */
const SPACE_PX = (w: number) => (w < 500 ? 13 : 15);

export function SungStaff({ targets, pulse, run, frames, zero, clockZero, pass, marks, hideNotes, range, meter, lang, onNote, selected, playTime }: SungStaffProps) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(() => (typeof window === 'undefined' ? 360 : Math.min(window.innerWidth, 720) - 32));
  useLayoutEffect(() => {
    const w = box.current?.offsetWidth;
    if (w && Math.abs(w - width) > 8) setWidth(w);
  }); // eslint-disable-line react-hooks/exhaustive-deps
  // with the notes hidden the clef must not come from them (a low line would show as the 8vb clef)
  const low = lowVoice(range, hideNotes ? [] : targets);
  const shift = low ? 12 : 0;
  const onsetsKey = pulse.onsets.join(',');
  const sp = useMemo(() => sungPiece(targets, pulse.onsets, pulse.length, pulse.beat, { run, shift }), [targets.join(','), onsetsKey, pulse.length, pulse.beat, run, shift]); // eslint-disable-line react-hooks/exhaustive-deps
  const end = useMemo(() => ({ s: pulse.length, q: sp.endQ }), [pulse.length, sp.endQ]);
  // the drawing's width a bar: a staff space of ~13 px on a phone, never too tight for the notes of a bar
  const bars = sp.piece.bars.length;
  const perBar = (b: number) => sp.piece.notes.filter((n) => n.bar === b).length;
  const dense = Math.max(...sp.piece.bars.map((_, b) => perBar(b)));
  const need = (k: number) => 90 + k * 15;
  const total = (width * 10) / SPACE_PX(width);
  const perLine = bars >= 2 && total / 2 >= need(dense) ? 2 : 1;
  const units = Math.round(Math.max(total / perLine, need(dense)));
  const overlay: SungOverlay = useMemo(
    () => ({ frames, zero, targets, onsets: pulse.onsets, starts: sp.starts, end, shift, pass, onNote, selected, blind: !!hideNotes && !marks }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [frames, zero, sp, end, shift, pass, onNote, selected, hideNotes, marks],
  );
  const clockRef = useRef(clockZero);
  clockRef.current = clockZero;
  const playRef = useRef(playTime);
  playRef.current = playTime;
  const cursorSource = useMemo(
    () => () => {
      const z = clockRef.current;
      const pt = playRef.current?.() ?? null;
      if (z === null && pt === null) return null;
      const t = pt ?? (performance.now() - z!) / 1000;
      if (t > pulse.length + pulse.beat) return null;
      return Math.max(0, timeToQ(t, pulse.onsets, sp.starts, end));
    },
    [pulse, sp, end],
  );
  return (
    <div className="sung-staff" ref={box} data-sung-staff="1" data-low-voice={low ? '1' : undefined}>
      <ScoreView piece={sp.piece} cursorBeat={null} cursorSource={cursorSource} marks={marks} octaveClef={low} barsPerLine={perLine} units={units} sung={overlay} hideNotes={!!hideNotes} focusKey={clockZero ?? 0} />
      {meter && !hideNotes && <SungMeter frames={frames} zero={zero} targets={targets} onsets={pulse.onsets} pass={pass} lang={lang} />}
    </div>
  );
}

/** Where the meter's marker sits (0–100 %) for a centre in cents: the teal band = the pass band, amber to a semitone. */
export function meterPos(cents: number, pass: number): number {
  const a = Math.abs(cents);
  const u = a <= pass ? (18 * a) / pass : a <= 100 ? 18 + (17 * (a - pass)) / Math.max(1, 100 - pass) : 35 + 15 * Math.min(1, (a - 100) / 100);
  return 50 + Math.sign(cents) * u;
}

/** One small line: how in tune the voice is right now (the centre of the last ~200 ms). Draws straight onto the DOM. */
function SungMeter({ frames, zero, targets, onsets, pass, lang }: { frames: () => readonly SungFrame[]; zero: () => number | null; targets: readonly number[]; onsets: readonly number[]; pass: number; lang: 'he' | 'en' }) {
  const mark = useRef<HTMLElement>(null);
  useEffect(() => {
    let raf = 0;
    let last = -1;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      const fs = frames();
      const z = zero();
      const el = mark.current;
      if (!el || fs.length === last) return;
      last = fs.length;
      const tail = fs.slice(-14);
      const pts = z === null ? [] : sungLinePoints(tail, targets, onsets, z);
      const p = pts[pts.length - 1];
      const fresh = p && fs[fs.length - 1] && !(fs[fs.length - 1].hz === null && !fs[fs.length - 1].blanked);
      if (!p || !fresh) {
        el.classList.add('idle');
        return;
      }
      el.classList.remove('idle');
      el.style.left = `${meterPos(p.centre, pass)}%`;
      el.dataset.tier = lineTier(p.centre, pass);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [frames, zero, targets, onsets, pass]);
  return (
    <div className="sung-row" dir="ltr">
      <span className="sung-meter" data-sung-meter="1">
        <small>{lang === 'en' ? 'In tune' : 'בטון'}</small>
        <span className="sm-track">
          <b ref={mark} className="idle" style={{ left: '50%' }} />
        </span>
      </span>
    </div>
  );
}
