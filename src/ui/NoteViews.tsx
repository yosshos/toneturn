// Note views (spec addendum M): keyboard, staff notation and guitar tab showing the same notes.
// During a question they show only an aid (key map / target / lookup) when one is on; after the answer
// they show what sounded. Rhythm exercises do not use these views.

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { NoteView } from '../engine/aids';
import { aidFor, contentNotes, guitarPosition, guitarPositions } from '../engine/aids';
import type { Question } from '../engine/lesson';
import type { PitchClass } from '../engine/pitch';
import { ChordBox, KeysPad, Neck } from './Instrument';
import { TUNINGS } from '../engine/fretboard';
import { TAB_RHYTHM_MAX_COLS, tabRhythm, type TabRhythm } from '../engine/tabRhythm';
import { LineScore } from './ScoreView';

/** Strings for a chord, one note per string (clashes move to the next lower string). */
function chordPositions(notes: number[]): { str: number; fret: number }[] {
  const opens = [64, 59, 55, 50, 45, 40];
  const pos = notes.map((m) => guitarPosition(m));
  const used = new Set<number>();
  return pos.map((p, i) => {
    let s = p.str;
    while (used.has(s) && s < 6) s++;
    used.add(s);
    let m = notes[i];
    while (m < opens[s - 1]) m += 12;
    return { str: s, fret: Math.max(0, m - opens[s - 1]) };
  });
}

/** The guitar view picks the right picture (spec AE §3.1): chord box, neck for one or two notes, tab for a line. */
export function GuitarView({ notes, chord, leftHanded }: { notes: number[]; chord: boolean; leftHanded?: boolean }) {
  const tuning = TUNINGS[0];
  if (chord && notes.length >= 3) {
    const pos = chordPositions(notes);
    const fretted = pos.filter((p) => p.fret > 0).map((p) => p.fret);
    const base = fretted.length && Math.max(...fretted) > 4 ? Math.min(...fretted) : 1;
    const strs = pos.map((p) => p.str);
    return (
      <div className="guitar-box">
        <ChordBox
          tuning={tuning}
          leftHanded={leftHanded}
          d={{ kind: 'box', dots: pos.filter((p) => p.fret > 0), open: pos.filter((p) => p.fret === 0).map((p) => p.str), muted: [1, 2, 3, 4, 5, 6].filter((s) => !strs.includes(s)), baseFret: base, frets: Math.max(4, (fretted.length ? Math.max(...fretted) : 0) - base + 1) }}
        />
      </div>
    );
  }
  if (notes.length <= 2) {
    const pos = chord ? chordPositions(notes) : guitarPositions(notes);
    const hi = Math.max(5, ...pos.map((p) => p.fret + 1));
    const lo = Math.max(0, Math.min(...pos.map((p) => p.fret)) - (hi > 12 ? 2 : 99));
    return <Neck tuning={tuning} lo={Math.min(lo, hi - 5)} hi={Math.min(hi, 15)} dots={pos.map((p) => ({ ...p, tone: 'given' as const }))} leftHanded={leftHanded} />;
  }
  return <GuitarTab notes={notes} chord={chord} />;
}

// SPEC-EAR-SUNG-CHORD §3.2.1: the shared load (a failed load is retried by the next staff)
import { loadVF, type VF } from './vexflowLoad';
import { measureLabelGlyphs, type VfTextFormatterApi } from './vfTextMetrics';

/** A text label under / over a head: its characters measured as drawn first (vfTextMetrics: VexFlow measures a Hebrew
 *  letter as its widest Latin glyph, so a Hebrew label widened the line and shrank the staff — owner 2026-12-09). */
const vfAnnotation = (VF: VF, text: string) => {
  measureLabelGlyphs(VF.TextFormatter as unknown as VfTextFormatterApi, text);
  return new VF.Annotation(text);
};

type Box = { x: number; y: number; width: number; height: number };
/** A box (SVG units) sticks out of the visible box (the viewBox) — it would be drawn cut. */
export const outsideBox = (b: Box, v: Box, tol = 0.5): boolean => b.width > 0 && b.height > 0 && (b.y < v.y - tol || b.y + b.height > v.y + v.height + tol || b.x < v.x - tol || b.x + b.width > v.x + v.width + tol);
/** A font size attribute in px ('10pt', '12px', '12'); null when unknown. */
export const fontPx = (s: string | null | undefined): number | null => {
  const m = /^\s*([\d.]+)\s*(pt|px)?\s*$/.exec(s ?? '');
  return m ? Number(m[1]) * (m[2] === 'pt' ? 4 / 3 : 1) : null;
};
/**
 * A label's inked box: across, the text's own box; up and down, from its baseline (`y`) to the digits' cap height — not
 * the font box, whose empty descent band would hide a finger number that is fully readable.
 */
export const labelInk = (bb: Box, baseline: number, px: number | null): Box => (px ? { x: bb.x, y: baseline - 0.75 * px, width: bb.width, height: 0.8 * px } : bb);
/**
 * Owner 2026-11-28: a label under a note (a finger number: help only, never graded) that would be cut by the staff's
 * box — the lowest ledger-line notes of a dense hands-together staff, cropped to fit one phone screen — is hidden
 * instead. Runs after the box is final, so the box keeps its height; `visibility` keeps every other element in place.
 */
function hideClippedLabels(svg: SVGSVGElement): void {
  const v = svg.viewBox?.baseVal;
  if (!v || !(v.width > 0 && v.height > 0)) return;
  svg.querySelectorAll<SVGGraphicsElement>('g.vf-annotation').forEach((g) => {
    try {
      const t = g.querySelector('text');
      if (!t || typeof t.getBBox !== 'function') return;
      if (outsideBox(labelInk(t.getBBox(), Number(t.getAttribute('y')), fontPx(t.getAttribute('font-size'))), v)) {
        g.setAttribute('visibility', 'hidden');
        g.setAttribute('data-clipped', '1');
      }
    } catch {
      /* not laid out: leave it */
    }
  });
}

function useSvg(draw: (VF: VF, el: HTMLDivElement) => void | number[], deps: unknown[], fit = false, staffBoxed = false) {
  const ref = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  /** Each drawn note's centre as a share of the width (for the now-cue overlay; no redraw while it moves). */
  const [xs, setXs] = useState<number[]>([]);
  useEffect(() => {
    let cancelled = false;
    void loadVF()
      .then((VF) => {
        const el = ref.current;
        if (cancelled || !el) return;
        el.innerHTML = '';
        const got = draw(VF, el);
        setXs(got ?? []);
        const svg = el.querySelector('svg');
        if (svg) {
          const w = svg.getAttribute('width');
          const h = svg.getAttribute('height');
          svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
          svg.setAttribute('width', '100%');
          svg.removeAttribute('height');
          // VexFlow's resize() also writes an inline pixel size (style="width: 750px; height: 120px"): it beat the
          // 100 % width, so a long staff overflowed its card and showed as an empty box (COURSE-FEEDBACK-UI S4).
          svg.style.removeProperty('width');
          svg.style.removeProperty('height');
          svg.setAttribute('aria-hidden', 'true');
          // `fit` (hands together on a phone): the box is cropped to the drawn music, top and bottom, so the empty band
          // kept for ledger lines doesn't shrink the heads when the staff is scaled to the screen's height.
          // Owner 2026-12-01: either way the box grows to hold everything drawn — a low right-hand note (ledger lines,
          // a stem down) or a high left-hand one used to be cut at the box's edge and looked hidden behind the other
          // staff; now the box takes it in and the next staff of the system starts below it (staffBox).
          if (staffBoxed && typeof svg.getBBox === 'function') {
            try {
              const bb = svg.getBBox();
              const b = staffBox(bb.height > 0 ? { y: bb.y, height: bb.height } : null, fit);
              svg.setAttribute('viewBox', `0 ${b.y} ${w} ${b.height}`);
              svg.setAttribute('data-box', `${b.y} ${b.height}`);
            } catch {
              /* not laid out (hidden): keep the full box */
            }
          }
          hideClippedLabels(svg);
        }
      })
      .catch(() => setFailed(true));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return { ref, failed, xs };
}

export { glidePos, nowX };
function NowColumn({ xs, now }: { xs: number[]; now?: number }) {
  const x = now === undefined ? null : nowX(xs, now);
  return x === null ? null : <Playhead x={x} />;
}
/**
 * Place an overlay (the playhead, the tab's now band) at a share `x` of the drawn staff: through the SVG's own matrix
 * (shareToPx), so it sits on the drawn heads even when a CSS height cap letterboxes the music inside the SVG's box
 * (owner 2026-11-28). Not against the wrapper either: the staff is often narrower than its row (owner 2026-11-13).
 */
function placeOnSvg(el: HTMLElement, x: number, within?: HTMLElement | null): void {
  // (a chord row: its own box spans the wrapper from its left edge, so the wrapper is measured)
  const wrap = within ?? el.parentElement;
  const svg = wrap?.querySelector('svg');
  if (!wrap || !svg) return;
  const a = wrap.getBoundingClientRect();
  const b = svg.getBoundingClientRect();
  if (!(a.width > 0 && b.width > 0)) return;
  const m = typeof svg.getScreenCTM === 'function' ? svg.getScreenCTM() : null;
  const v = svg.viewBox?.baseVal;
  if (m && v && v.width > 0) el.style.left = `${shareToPx(x, { vb: v, ctm: m }, a.left)}px`;
  else el.style.left = `${b.left - a.left + x * b.width}px`;
}
/** The playhead at a share `x` of the drawn staff (placed on the drawn music: placeOnSvg). */
export function Playhead({ x }: { x: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    if (ref.current) placeOnSvg(ref.current, x);
  });
  return <span ref={ref} className="staff-now" style={{ left: `${x * 100}%` }} aria-hidden="true" />;
}
/** GUITAR-AUDIT T3: a light band behind the tab column that is due (placed against the SVG's box, like the playhead). */
function TabNow({ xs, now }: { xs: number[]; now?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const k = now === undefined || !(now >= 0) || xs.length < 2 ? -1 : Math.min(Math.floor(now + 1e-6), xs.length - 2);
  const x = k >= 0 ? xs[k] : null;
  useLayoutEffect(() => {
    if (ref.current && x !== null) placeOnSvg(ref.current, x);
  });
  return x === null ? null : <span ref={ref} className="tab-col-now" style={{ left: `${x * 100}%` }} aria-hidden="true" />;
}
/** A drawn item's notehead centre (rests and tab numbers: the middle of the glyph). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const headX = (x: any): number => {
  // Drawn already: the head's own glyph box in the SVG (2026-11-22: VexFlow's head bounds put the playhead ~6 px right
  // of a half note's head after an accidental — the cursor looked as if it ran past the last note).
  try {
    // (the head's group holds its accidental and its dots too: the head itself is the first thing drawn in it — a landing patch and
    // its tick stood half a head to the left of every sharp or flat, 2026-12-24)
    const all = x.noteHeads?.[0]?.getSVGElement?.() as SVGGraphicsElement | undefined;
    const g = (all?.querySelector?.('path') as SVGGraphicsElement | null | undefined) ?? all;
    const b = g && typeof g.getBBox === 'function' ? g.getBBox() : null;
    if (b && b.width > 0) return b.x + b.width / 2;
  } catch {
    /* not in the document */
  }
  try {
    if (typeof x.getNoteHeadBeginX === 'function' && typeof x.getNoteHeadEndX === 'function') return (x.getNoteHeadBeginX() + x.getNoteHeadEndX()) / 2;
  } catch {
    /* not formatted */
  }
  return x.getAbsoluteX() + (typeof x.getWidth === 'function' ? x.getWidth() / 2 : 6);
};

/** Per-note result colours on the staff (after an answer / a take). */
import { marksPerHead, type HeadResult, type NoteMark } from '../engine/noteMarks';
import { glidePos, nowX, shareToPx } from '../engine/playhead';
import { staffBox } from '../engine/staffLayout';
export type { NoteMark };
import { drawCue, drawExtras, drawLit, drawMarks, type MarkSpot } from './markLayer';
/** Marks while a take runs (slice 5): one per drawn item (undefined = not settled yet), with the offset for the tick. */
/** A chord head's result (the tab's `heads`): its mark, the note played in its place (a ghost head) and its offset. */
export type HeadMark = HeadResult;
export interface LiveMarks {
  marks: NoteMark[];
  devs: (number | null)[];
  /** A chord's marks per head (lowest first), as the review's `heads`: each head settles and is marked on its own. */
  heads?: (HeadMark[] | undefined)[];
}
/** A drawn head (or tab digit): its centre and half-width in the SVG's units. */
type MarkGeo = { x: number; y: number; hw: number; text?: string };
/** Draw the live marks over the engraved music (their own layer), again after every redraw of the music. */
function useLiveLayer(ref: React.RefObject<HTMLDivElement | null>, geo: React.RefObject<MarkGeo[][]>, live: LiveMarks | undefined, win: number, xs: number[], kind: 'staff' | 'tab', layer: 'mk-live' | 'mk-prior' = 'mk-live') {
  const key = live ? live.marks.map((m, i) => `${m ?? ''}${Math.round(live.devs[i] ?? 0)}${(live.heads?.[i] ?? []).map((h) => h.mark ?? '').join('+')}`).join(',') : '';
  useEffect(() => {
    const svg = ref.current?.querySelector('svg') ?? null;
    if (!svg) return;
    const spots: MarkSpot[] = [];
    live?.marks.forEach((mk, i) => {
      const gs = geo.current?.[i] ?? [];
      // every head of a chord (owner 2026-12-13: the upper note of each third stayed plain black after the take)
      const per = marksPerHead(gs.length, { mark: mk, dev: live.devs[i] ?? null }, live.heads?.[i]);
      gs.forEach((g, k) => {
        const h = per[k];
        if (h?.mark) spots.push({ mark: h.mark, x: g.x, y: g.y, hw: g.hw, dev: h.dev, win, ...(g.text !== undefined ? { text: g.text } : {}) });
      });
    });
    drawMarks(svg, spots, kind, layer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, xs, win]);
}
/** SPEC-PLAYBACK-VISUAL §2.2: the items sounding in a preview (per item: its hand, 'one', or undefined), again after every redraw. */
export type LitItems = ('R' | 'L' | 'one' | undefined)[];
function useLitLayer(ref: React.RefObject<HTMLDivElement | null>, geo: React.RefObject<MarkGeo[][]>, lit: LitItems | undefined, xs: number[], kind: 'staff' | 'tab') {
  const key = (lit ?? []).map((h) => h ?? '').join(',');
  useEffect(() => {
    const svg = ref.current?.querySelector('svg') ?? null;
    if (!svg) return;
    const spots: { x: number; y: number; hw: number; text?: string; hand?: 'R' | 'L' }[] = [];
    lit?.forEach((h, i) => {
      if (!h) return;
      for (const g of geo.current?.[i] ?? []) spots.push({ ...g, ...(h === 'one' ? {} : { hand: h }) });
    });
    drawLit(svg, spots, kind);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, xs]);
}
/** The count-in cue on one item (its first head / digit), again after every redraw of the music. */
function useCueLayer(ref: React.RefObject<HTMLDivElement | null>, geo: React.RefObject<MarkGeo[][]>, cue: number | undefined, xs: number[], kind: 'staff' | 'tab') {
  useEffect(() => {
    const svg = ref.current?.querySelector('svg') ?? null;
    if (!svg) return;
    const g = cue !== undefined && cue >= 0 ? geo.current?.[cue]?.[0] : undefined;
    drawCue(svg, g ?? null, kind);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cue, xs]);
}
/** Extras (played notes not in the score): a small ✕ at y (SVG units) over each fractional item index, again after every redraw. */
function useExtraLayer(ref: React.RefObject<HTMLDivElement | null>, extras: number[] | undefined, xs: number[], y: number) {
  const key = (extras ?? []).map((f) => f.toFixed(2)).join(',');
  useEffect(() => {
    const svg = ref.current?.querySelector('svg') ?? null;
    if (!svg) return;
    const w = svg.viewBox?.baseVal?.width || 0;
    const at = (f: number) => {
      const k = Math.max(0, Math.min(xs.length - 1, Math.floor(f)));
      const t = f - k;
      const a = xs[k] ?? 0;
      // the next position that starts later (items starting together share an x)
      let m = k + 1;
      while (m < xs.length - 1 && Math.abs((xs[m] ?? a) - a) < 1e-4) m++;
      const b = xs[m] ?? a;
      return (a + (b - a) * t) * w;
    };
    drawExtras(svg, xs.length && w ? (extras ?? []).map(at) : [], y);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, xs]);
}
/** One line of tablature with given string/fret positions (drills): chords stack, a mark above (h p / b ~ PM X …), result colours. */
export function TabLine({ lit, cols, marks, strings = 6, bars, at, now, win = 40, spacing = 40, ahead = false, live, cue, prior, extras, bottomLabel, rhythm }: { /** SPEC-PLAYBACK-VISUAL: the columns sounding in a preview (one tone). */ lit?: LitItems; /** GUITAR-AUDIT T2: each column's start and length (quarter notes from the line's start) — stems and beams under the tab; `group` = the beaming unit (1, or 1.5 in 6/8). */ rhythm?: { at: number[]; dur: number[]; group?: number }; /** GUITAR-AUDIT T1: the row under the tab is labelled once (e.g. "finger" / "אצבע"); its digits never sit on a string line. */ bottomLabel?: string; /** Played notes not in the tab: fractional column indices — a small ✕ above the top string. */ extras?: number[]; /** Slice 5: marks while the take runs, per column (an overlay). */ live?: LiveMarks; /** The count-in: this column's digit pulses once. */ cue?: number; /** The last take's ticks, faded (per column). */ prior?: LiveMarks; /** px per column before scaling. */ spacing?: number; /** Look-ahead: a line not being played, drawn faded. */ ahead?: boolean; /** The timing window (ms) the ticks are measured against. */ win?: number; /** The due column (−1 none): a now-cue column behind it. */ now?: number; cols: { pos: { str: number; fret: number | 'x' }[]; dur: number; top?: string; bottom?: string; /** ms off the click (− early, + late). */ dev?: number | null; /** Bass: the kick lands on this column. */ kick?: boolean }[]; marks?: NoteMark[]; strings?: number; /** Mixed meters: the line's bars (quarter notes) — a bar line at each bar's end, its time signature written where it changes. */ bars?: { len: number; sig?: string }[]; /** With `bars`: each column's start in quarter notes from the line's start. */ at?: number[] }) {
  const geo = useRef<MarkGeo[][]>([]);
  const { ref, failed, xs } = useSvg(
    (VF, el) => {
      const width = Math.max(220, 60 + cols.length * spacing);
      const renderer = new VF.Renderer(el, VF.Renderer.Backends.SVG);
      // T2: rhythm under the tab, unless the line is too dense for it (a phone line of many 16ths) or carries kick bars.
      const rh = rhythm && rhythm.at.length === cols.length && cols.length <= TAB_RHYTHM_MAX_COLS && !cols.some((c) => c.kick) ? tabRhythm(rhythm.at, rhythm.dur, rhythm.group ?? 1) : null;
      const hasRow = cols.some((c) => c.bottom);
      // the finger row moves under the stems; a triplet's "3" needs a little more room
      const extraH = (rh && hasRow ? 16 : 0) + (rh?.triplets.length ? 8 : 0);
      // COURSE-FEEDBACK-UI §4.3: less empty band above the strings (two lines of room for technique marks).
      renderer.resize(width, (strings === 4 ? 96 : 122) + extraH);
      const ctx = renderer.getContext();
      const stave = new VF.TabStave(4, 0, width - 8, { num_lines: strings, space_above_staff_ln: 2 });
      stave.addTabGlyph();
      stave.setContext(ctx).draw();
      // Mixed meters: which bar each column starts, so a bar line goes before the first column of every later bar and
      // the new signature rides on that column (above the technique mark).
      const ends = bars && at ? bars.map((_, k) => bars.slice(0, k + 1).reduce((a, b) => a + b.len, 0)) : null;
      const barOf = (i: number) => (ends && at ? Math.max(0, ends.findIndex((e) => at[i] < e - 1e-6)) : 0);
      const tn = cols.map((c, i) => {
        const b = c.dur;
        const n = new VF.TabNote({ positions: c.pos, duration: b >= 4 ? 'w' : b >= 2 ? 'h' : b >= 1 ? 'q' : b >= 0.5 ? '8' : '16' });
        const firstOfBar = !!ends && (i === 0 || barOf(i) !== barOf(i - 1));
        const sig = firstOfBar ? bars![barOf(i)]?.sig : undefined;
        if (sig || c.top) n.addModifier(vfAnnotation(VF, [sig, c.top].filter(Boolean).join(' ')).setVerticalJustification(VF.Annotation.VerticalJustify.TOP), 0);
        return n;
      });
      const voice = new VF.Voice({ num_beats: Math.max(1, Math.ceil(cols.reduce((a, c) => a + c.dur, 0))), beat_value: 4 }).setMode(VF.Voice.Mode.SOFT);
      if (ends) {
        const ticks: InstanceType<typeof VF.TabNote | typeof VF.BarNote>[] = [];
        tn.forEach((n, i) => {
          if (i > 0 && barOf(i) !== barOf(i - 1)) ticks.push(new VF.BarNote());
          ticks.push(n);
        });
        voice.addTickables(ticks);
      } else voice.addTickables(tn);
      new VF.Formatter().joinVoices([voice]).format([voice], width - 60);
      voice.draw(ctx, stave);
      // GUITAR-AUDIT T1: fingers / strokes in their own row below the stave — small, purple, labelled once at its start —
      // never on a string line, where a beginner reads them as frets.
      const svgF = el.querySelector('svg');
      if (svgF && rh) drawTabRhythm(svgF, rh, tn.map(headX), stave.getYForLine(strings - 1) + 7);
      if (svgF && cols.some((c) => c.bottom)) {
        // a 4-string tab's TAB glyph (and the kick bars) reach below its last line: the row sits under them (and under the stems)
        const yb = stave.getYForLine(strings - 1) + (strings === 4 ? 27 : 17) + (rh ? 16 : 0);
        const add = (x: number, txt: string, cls: string, anchor = 'middle') => {
          const t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
          t.setAttribute('x', String(x));
          t.setAttribute('y', String(yb));
          t.setAttribute('class', cls);
          t.setAttribute('text-anchor', anchor);
          t.textContent = txt;
          svgF.appendChild(t);
          return t;
        };
        if (bottomLabel) {
          const lab = add(strings === 4 ? 30 : 6, bottomLabel, 'tab-row-label', 'start');
          // a dense line puts its first digit close to the start: the label moves left, then squeezes, never onto the
          // digit (a bass line of eight 8ths read "fin1ger"; level test T8 shot)
          const i0 = cols.findIndex((c) => c.bottom);
          try {
            const len = lab.getComputedTextLength();
            const room = (i0 >= 0 ? headX(tn[i0]) : Infinity) - 7;
            if (len > 0 && Number(lab.getAttribute('x')) + len > room) {
              const x = Math.max(2, room - len);
              lab.setAttribute('x', String(x));
              if (x + len > room) {
                if (room - x >= 14) {
                  lab.setAttribute('textLength', String(room - x));
                  lab.setAttribute('lengthAdjust', 'spacingAndGlyphs');
                } else lab.remove();
              }
            }
          } catch {
            /* not laid out: keep it where it is */
          }
        }
        tn.forEach((x, i) => cols[i].bottom && add(headX(x), cols[i].bottom!, 'tab-row-digit'));
      }
      // Bass "lock with the kick": a short ink bar under each column the kick lands on.
      const svgK = el.querySelector('svg');
      if (svgK && cols.some((c) => c.kick)) {
        const yb = stave.getYForLine(strings - 1) + 14;
        tn.forEach((x, i) => {
          if (!cols[i].kick) return;
          const r = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
          const cx = headX(x);
          r.setAttribute('x', String(cx - 6));
          r.setAttribute('y', String(yb));
          r.setAttribute('width', '12');
          r.setAttribute('height', '4');
          r.setAttribute('rx', '1.5');
          r.setAttribute('class', 'tab-kick');
          svgK.appendChild(r);
        });
      }
      geo.current = tn.map((x, i) =>
        cols[i].pos.map((p) => {
          const text = String(p.fret === 'x' ? 'X' : p.fret);
          return { x: headX(x), y: stave.getYForLine(p.str - 1), hw: 3.4 * text.length + 3, text };
        }),
      );
      // COURSE-FEEDBACK-UI §4.1: each marked digit on a chip (teal right, pink wrong, dashed missed) + the timing tick.
      if (marks?.some(Boolean)) {
        const spots: MarkSpot[] = [];
        tn.forEach((x, i) => {
          const mk = marks[i];
          if (!mk) return;
          const cx = headX(x);
          for (const p of cols[i].pos) {
            const text = String(p.fret === 'x' ? 'X' : p.fret);
            spots.push({ mark: mk, x: cx, y: stave.getYForLine(p.str - 1), hw: 3.4 * text.length + 3, dev: cols[i].dev ?? null, win, text });
          }
        });
        drawMarks(el.querySelector('svg'), spots, 'tab');
      }
      return [...tn.map((x) => headX(x) / width), stave.getNoteEndX() / width];
    },
    [JSON.stringify(cols), (marks ?? []).join(','), win, spacing, strings, JSON.stringify(bars ?? null), (at ?? []).join(','), bottomLabel ?? '', JSON.stringify(rhythm ?? null)],
  );
  useLiveLayer(ref, geo, live, win, xs, 'tab');
  useLiveLayer(ref, geo, prior, win, xs, 'tab', 'mk-prior');
  useCueLayer(ref, geo, cue, xs, 'tab');
  useLitLayer(ref, geo, lit, xs, 'tab');
  useExtraLayer(ref, extras, xs, 12);
  return (
    <div className={`guitar-tab ${ahead ? 'ahead' : ''}`} dir="ltr" data-rhythm={rhythm ? (rhythm.at.length <= TAB_RHYTHM_MAX_COLS && !cols.some((c) => c.kick) ? 'stems' : 'dense') : undefined} data-kicks={cols.filter((c) => c.kick).length || undefined} role="img" aria-label={cols.map((c, i) => c.pos.map((p) => `${p.str}/${p.fret}`).join('+') + (marks?.[i] ? ` ${marks[i]}` : '')).join(' ')}>
      <div className="svg-wrap">
        {/* T3: the cue sits BEHIND the digits — a soft band on the column that is due, the thin glide line under it */}
        <TabNow xs={xs} now={now} />
        <NowColumn xs={xs} now={now} />
        <div ref={ref} />
      </div>
      {failed && <p className="staff-fallback">TAB</p>}
    </div>
  );
}

/**
 * T2: the rhythm under a tab line — stems from just below the lowest string (`y0`), beams at their foot, a flag on a lone
 * 8th / 16th, a dot beside a dotted value, "3" under a triplet group. Small and ink-grey, so the digits stay the focus.
 */
function drawTabRhythm(svg: SVGSVGElement, r: TabRhythm, xs: number[], y0: number) {
  const NS = 'http://www.w3.org/2000/svg';
  const g = document.createElementNS(NS, 'g');
  g.setAttribute('class', 'tab-rhythm');
  const L = 14;
  const foot = y0 + L;
  const el = (tag: string, a: Record<string, string | number>) => {
    const e = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(a)) e.setAttribute(k, String(v));
    g.appendChild(e);
    return e;
  };
  const beamed = new Set<number>();
  for (const b of r.beams) if (b.level === 1) for (let i = b.from; i <= b.to; i++) beamed.add(i);
  r.marks.forEach((m, i) => {
    const x = xs[i];
    if (m.kind === 0) return;
    // a half note: a short stem (the lower half), the classic tab-rhythm sign
    el('line', { x1: x, x2: x, y1: m.kind === 1 ? y0 + L / 2 : y0, y2: foot, class: 'tab-stem' });
    if (m.dotted) el('circle', { cx: x + 3.6, cy: foot - 2.5, r: 1.3, class: 'tab-dot' });
    if (m.kind >= 3 && !beamed.has(i)) {
      // a lone 8th / 16th: a flag (two for a 16th)
      for (let f = 0; f < m.kind - 2; f++) el('path', { d: `M${x} ${foot - f * 4} q 4.5 -2.5 5.5 -7`, class: 'tab-flag' });
    }
  });
  for (const b of r.beams) {
    const y = b.level === 1 ? foot - 2.4 : foot - 6.4;
    if (b.from === b.to) {
      // a 16th beside 8ths: a short stub toward its neighbour
      const x = xs[b.from];
      const dir = b.from > 0 && beamed.has(b.from - 1) ? -1 : 1;
      el('rect', { x: dir > 0 ? x : x - 6, y, width: 6, height: 2.4, class: 'tab-beam' });
    } else el('rect', { x: xs[b.from], y, width: xs[b.to] - xs[b.from], height: 2.4, class: 'tab-beam' });
  }
  for (const [a, b] of r.triplets) {
    const t = el('text', { x: (xs[a] + xs[b]) / 2, y: foot + 9, class: 'tab-trip', 'text-anchor': 'middle' });
    t.textContent = '3';
  }
  svg.appendChild(g);
}

export function GuitarTab({ notes, chord }: { notes: number[]; chord: boolean }) {
  const { ref, failed } = useSvg(
    (VF, el) => {
      const n = chord ? 1 : notes.length;
      const width = Math.max(220, 70 + n * 44);
      const renderer = new VF.Renderer(el, VF.Renderer.Backends.SVG);
      renderer.resize(width, 130);
      const ctx = renderer.getContext();
      const stave = new VF.TabStave(4, 0, width - 8);
      stave.addTabGlyph();
      stave.setContext(ctx).draw();
      const pos = chord ? notes.map((m) => guitarPosition(m)) : guitarPositions(notes);
      // A chord needs one note per string: move clashes to the next lower string.
      if (chord) {
        const used = new Set<number>();
        const opens = [64, 59, 55, 50, 45, 40];
        pos.forEach((p, i) => {
          let s = p.str;
          while (used.has(s) && s < 6) s++;
          used.add(s);
          pos[i] = { str: s, fret: Math.max(0, notes[i] - opens[s - 1]) };
        });
      }
      const tn = chord ? [new VF.TabNote({ positions: pos, duration: 'w' })] : pos.map((p) => new VF.TabNote({ positions: [p], duration: 'q' }));
      const voice = new VF.Voice({ num_beats: chord ? 4 : notes.length, beat_value: 4 }).setMode(VF.Voice.Mode.SOFT);
      voice.addTickables(tn);
      new VF.Formatter().joinVoices([voice]).format([voice], width - 70);
      voice.draw(ctx, stave);
    },
    [notes.join(','), chord],
  );
  return (
    <div className="guitar-tab" role="img" aria-label={notes.map((m) => { const p = guitarPosition(m); return `${p.str}/${p.fret}`; }).join(' ')}>
      <div ref={ref} />
      {failed && <p className="staff-fallback">TAB</p>}
    </div>
  );
}

/**
 * The views under a question. `keysLive` = the sounding notes may light the keyboard (answered, or the
 * sound is only context). Staff and tab show the aid while answering, the content afterwards.
 */
/** Note-by-note marks for a sequence answer (degrees / names): which notes of the melody were right. */
export function seqMarks(q: Question, answer: unknown): NoteMark[] | undefined {
  if ((q.kind !== 'degree-seq' && q.kind !== 'name-seq') || answer === undefined || answer === null) return undefined;
  const sep = q.kind === 'degree-seq' ? '-' : '.';
  const want = String(q.answer).split(sep);
  const got = String(answer).split(sep);
  return want.map((w, i) => (got[i] === undefined || got[i] === '' ? 'missed' : got[i] === w ? 'ok' : 'wrong'));
}

export function NoteViews({ q, views, answered, keysLive, leftHanded, marks }: { q: Question; views: NoteView[]; answered: boolean; keysLive: boolean; leftHanded?: boolean; marks?: NoteMark[] }) {
  const aid = q.aid ? aidFor(q) : null;
  const content = answered ? contentNotes(q) : null;
  const shown = content ?? (aid ? { notes: aid.notes, chord: false } : null);
  const key = 'key' in q ? (q.key as PitchClass) : null;
  const labels = !content && aid?.kind === 'lookup' ? aid.labels : undefined;
  return (
    <div className="note-views">
      {views.includes('keyboard') && (
        <KeysPad
          look="strip"
          lo={48}
          hi={76}
          live={keysLive}
          mark={keysLive && q.kind === 'degree' && q.direction !== 'name→degree' ? q.targetMidi : undefined}
          aid={!answered && aid ? { notes: aid.notes, labels: aid.labels, tonic: aid.kind !== 'target' ? aid.notes[0] : undefined } : undefined}
        />
      )}
      {shown && views.includes('staff') && <LineScore line={{ notes: shown.notes, chord: shown.chord, keyPc: key }} labels={shown.chord ? undefined : labels} marks={content && !shown.chord && marks?.length === shown.notes.length ? marks : undefined} />}
      {shown && views.includes('tab') && <GuitarView notes={shown.notes} chord={shown.chord} leftHanded={leftHanded} />}
    </div>
  );
}
