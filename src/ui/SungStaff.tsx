// SPEC-SUNG-TIME §4.6: a timed sung line on the piece coach's score view — the gliding cursor, the window bars, the
// sung pitch line (engine/sungLine.ts), the marks after the take, and one small in-tune line under it. Ear and memory
// items show an empty staff while singing; the notes and marks come after the take.

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import type { NoteMark } from '../engine/noteMarks';
import type { SungFrame } from '../engine/sing';
import { BLIND_REF, diatonicPos, lineTier, lowVoice, sungLinePoints, sungPiece, timeToQ } from '../engine/sungLine';
import { layoutPiece, type LayoutBar } from '../engine/piece/layout';
import { ScoreView, type SungOverlay } from './ScoreView';
import { sungStaffView, type StaffShow, type StaffVf } from './sungStaffView';
import { vexflowReady } from './vexflowLoad';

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
  /**
   * SPEC-EAR-SUNG-CHORD §3.2.3: a take is running (the host's own phases). A VexFlow drawing that lands while it is
   * true does not replace the stand-in until it is false again (between takes).
   */
  live?: boolean;
  /** §3.2.4: once a mount, when the VexFlow drawing is on screen or has failed (never for the stand-in). */
  onReady?: () => void;
}

/** Target size of a staff space (px): a phone, a wider screen. */
const SPACE_PX = (w: number) => (w < 500 ? 13 : 15);

export function SungStaff({ targets, pulse, run, frames, zero, clockZero, pass, marks, hideNotes, range, meter, lang, onNote, selected, playTime, live = false, onReady }: SungStaffProps) {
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
  // SPEC-EAR-SUNG-CHORD §3.2.3: the stand-in until VexFlow draws (or when it cannot), never swapped mid-take
  const [vf, setVf] = useState<StaffVf>('loading');
  const prevShow = useRef<StaffShow | null>(null);
  const { show, emitReady } = sungStaffView(prevShow.current, { vf, live, vexflowReady: vexflowReady() });
  useLayoutEffect(() => {
    prevShow.current = show;
  });
  const readySent = useRef(false);
  useEffect(() => {
    if (emitReady && !readySent.current) {
      readySent.current = true;
      onReady?.();
    }
  }, [emitReady, onReady]);
  const layout = useMemo(() => layoutPiece(sp.piece), [sp.piece]);
  const lines = Math.ceil(layout.length / perLine);
  // the drawing's own box (ScoreView.drawScore: one staff, 130 a system + 20): kept before anything is drawn
  const boxW = perLine * units;
  const boxH = lines * 130 + 20;
  const overlay: SungOverlay = useMemo(
    () => ({ frames, zero, targets, onsets: pulse.onsets, starts: sp.starts, end, shift, pass, onNote, selected, blind: !!hideNotes }),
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
    <div className="sung-staff" ref={box} data-sung-staff="1" data-low-voice={low ? '1' : undefined} data-vf={vf} data-staff-view={show}>
      <div className="sung-stage" style={{ aspectRatio: `${boxW} / ${boxH}` }}>
        {/* under the stand-in the score is drawn but hidden, so its geometry is ready the moment it shows */}
        <div className="sung-score" style={show === 'score' ? undefined : { visibility: 'hidden' }}>
          <ScoreView piece={sp.piece} cursorBeat={null} cursorSource={cursorSource} marks={marks} octaveClef={low} barsPerLine={perLine} units={units} sung={overlay} hideNotes={!!hideNotes} focusKey={clockZero ?? 0} onStatus={setVf} />
        </div>
        {show === 'standin' && <StandinStaff bars={layout} perLine={perLine} units={units} hideNotes={!!hideNotes} />}
      </div>
      {meter && !hideNotes && <SungMeter frames={frames} zero={zero} targets={targets} onsets={pulse.onsets} pass={pass} lang={lang} />}
    </div>
  );
}

/**
 * SPEC-EAR-SUNG-CHORD §3.2.3: the stand-in staff, in the drawing's own box (ScoreView.drawScore's systems, bar widths
 * and staff lines): 5 lines, the bar lines, and where each note goes. Ear items (hidden notes) get no note head at all,
 * only an empty place mark at a fixed height (b/4, like BLIND_REF): a head at its real height would give the answer.
 * No live line and no cursor here (they need VexFlow's geometry); capture and grading do not depend on it.
 */
export function StandinStaff({ bars, perLine, units, hideNotes }: { bars: readonly LayoutBar[]; perLine: number; units: number; hideNotes: boolean }) {
  const W = Math.max(1, perLine) * units;
  const lines = Math.ceil(bars.length / perLine);
  const H = lines * 130 + 20;
  const firstExtra = 70;
  const out: ReactElement[] = [];
  for (let li = 0; li < lines; li++) {
    const row = bars.slice(li * perLine, li * perLine + perLine);
    const top = 10 + li * 130 + 40; // VexFlow: the top line 4 spaces under the stave's y
    const mid = top + 20;
    const avail = W - 20 - firstExtra;
    const totalBeats = row.reduce((a, b) => a + b.beats, 0) || 1;
    let x = 10;
    const x0 = x;
    row.forEach((b, k) => {
      const w = (avail * b.beats) / totalBeats + (k === 0 ? firstExtra : 0);
      const from = x + (k === 0 ? firstExtra : 0) + 12;
      const to = x + w - 12;
      for (const e of b.hands.R) {
        if (!e.midis.length || e.cont) continue;
        const cx = from + ((to - from) * e.at) / Math.max(b.beats, 1e-9) + 6;
        if (hideNotes) {
          out.push(<line key={`s${li}-${k}-${e.at}`} className="standin-slot" x1={cx - 6} x2={cx + 6} y1={mid} y2={mid} />);
          continue;
        }
        for (const m of e.midis) {
          const cy = mid - (diatonicPos(m) - diatonicPos(BLIND_REF)) * 5;
          for (let ly = top - 10; ly >= cy - 0.1; ly -= 10) out.push(<line key={`l${li}-${k}-${e.at}-${m}-${ly}`} className="standin-ledger" x1={cx - 10} x2={cx + 10} y1={ly} y2={ly} />);
          for (let ly = top + 50; ly <= cy + 0.1; ly += 10) out.push(<line key={`l${li}-${k}-${e.at}-${m}-${ly}`} className="standin-ledger" x1={cx - 10} x2={cx + 10} y1={ly} y2={ly} />);
          out.push(<ellipse key={`h${li}-${k}-${e.at}-${m}`} className="standin-head" cx={cx} cy={cy} rx={6} ry={4.5} />);
        }
      }
      x += w;
      out.push(<line key={`b${li}-${k}`} className="standin-bar" x1={x} x2={x} y1={top} y2={top + 40} />);
    });
    out.push(<line key={`b${li}-start`} className="standin-bar" x1={x0} x2={x0} y1={top} y2={top + 40} />);
    for (let s = 0; s < 5; s++) out.push(<line key={`st${li}-${s}`} className="standin-line" x1={x0} x2={x} y1={top + s * 10} y2={top + s * 10} />);
  }
  return (
    <div className="sung-standin" data-staff-standin="1" aria-hidden="true">
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" preserveAspectRatio="xMinYMin meet">
        {out}
      </svg>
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
