// Wait mode (0.49): no tempo — the cursor waits on each chord / note until the player has pressed all of it (MIDI),
// then moves on. Wrong notes are counted and coloured; for beginners and for learning a new passage by heart.

import { useEffect, useMemo, useRef, useState } from 'react';
import { notesIn, type Piece } from '../engine/piece/score';
import type { NoteMark } from '../engine/noteMarks';
import { midi } from '../speech/midi';
import { Icon } from './icons';
import { stopAllowedMs, WAIT_STOP_MS, type WaitMiss } from '../engine/piece/waitTake';
import type { WaitLog } from '../engine/takeDetail';

export { WAIT_STOP_MS };

export interface WaitGroup {
  /** Beat from the start of the range. */
  at: number;
  midis: number[];
  /** Piece.notes indexes. */
  refs: number[];
  /** Grace notes before this onset (0.99): pressed before the chord, they are neither wrong nor needed. */
  graces?: number[];
}

/** Onset groups of a bar range (both hands together; a chord = notes starting together). */
export function waitGroups(p: Piece, from: number, to: number, hand?: 'R' | 'L'): WaitGroup[] {
  const t0 = p.bars[from]?.start ?? 0;
  // one hand only (hands separate): the other hand's notes are neither needed nor wrong
  const rel = notesIn(p, from, to).filter((n) => !hand || n.hand === hand);
  const abs = p.notes.map((n, i) => ({ n, i })).filter(({ n }) => n.bar >= from && n.bar <= to && (!hand || n.hand === hand));
  const map = new Map<number, WaitGroup>();
  rel.forEach((n, k) => {
    const key = Math.round(n.start * 48);
    const g = map.get(key) ?? { at: n.start, midis: [], refs: [] };
    g.midis.push(n.midi);
    g.refs.push(abs[k].i);
    if (n.graces?.length) g.graces = [...(g.graces ?? []), ...n.graces.map((x) => x.pitch)];
    map.set(key, g);
  });
  void t0;
  return [...map.values()].sort((a, b) => a.at - b.at);
}

/**
 * Owner 2026-12-03 (Minuet, right hand alone, both hands played): one hand practised, the other hand's written notes
 * played along are right, not wrong keys. For each group: the other hand's pitches sounding around it — starting
 * between the previous group and the next one, or held across this one.
 */
export function otherHandKeys(p: Piece, from: number, to: number, hand: 'R' | 'L' | undefined, groups: readonly WaitGroup[]): Set<number>[] {
  if (!hand) return groups.map(() => new Set());
  const other = notesIn(p, from, to).filter((n) => n.hand !== hand);
  return groups.map((g, k) => {
    const lo = groups[k - 1]?.at ?? -Infinity;
    const hi = groups[k + 1]?.at ?? Infinity;
    const out = new Set<number>();
    for (const n of other) if ((n.start >= lo - 1e-6 && n.start <= hi + 1e-6) || (n.start <= g.at + 1e-6 && n.start + n.dur > g.at + 1e-6)) out.add(n.midi);
    return out;
  });
}


export function WaitMode({ piece, from, to, hand, lang, bpm = 50, onCursor, onMarks, onDone }: { piece: Piece; from: number; to: number; /** The stage's slow tempo: a stop is measured against the written gap at it. */ bpm?: number; /** One hand only (hands separate). */ hand?: 'R' | 'L'; lang: 'en' | 'he'; onCursor: (beat: number | null) => void; /** The marks; `played` = the key pressed where a written note was wrong (Piece.notes index → MIDI). */ onMarks: (m: Map<number, NoteMark>, played?: Map<number, number[]>) => void; /** The passage played: accuracy, and the stops (a wait longer than WAIT_STOP_MS). */ onDone: (acc: number, stops: number, miss: WaitMiss, log: WaitLog) => void }) {
  const groups = useMemo(() => waitGroups(piece, from, to, hand), [piece, from, to, hand]);
  const otherOk = useMemo(() => otherHandKeys(piece, from, to, hand, groups), [piece, from, to, hand, groups]);
  const lastAt = useRef<number | null>(null);
  const stops = useRef(0);
  const [i, setI] = useState(0);
  const [wrong, setWrong] = useState(0);
  const iRef = useRef(0);
  const down = useRef(new Set<number>());
  const marks = useRef(new Map<number, NoteMark>());
  const misses = useRef(0);
  const miss = useRef<WaitMiss>({ wrongs: 0 });
  const playedAt = useRef(new Map<number, number[]>());
  /** The pass's log for the server (owner 2026-12-03: these passes sent nothing, so a failed pass could not be explained). */
  const t0 = useRef<number | null>(null);
  const log = useRef<Pick<WaitLog, 'wrongs' | 'waits'>>({ wrongs: [], waits: [] });
  const barOf = (at: number) => {
    const t = (piece.bars[from]?.start ?? 0) + at;
    const b = piece.bars.find((x) => t >= x.start - 1e-6 && t < x.start + x.beats - 1e-6) ?? piece.bars[from];
    return String(b?.number ?? from + 1);
  };
  const hasMidi = midi.devices.length > 0;
  useEffect(() => {
    // a new pass starts clean: the last pass's marks go
    playedAt.current = new Map();
    onMarks(new Map(), new Map());
    onCursor(groups[0]?.at ?? null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [groups]);
  useEffect(() => {
    const off = midi.onNote((m, on) => {
      const g = groups[iRef.current];
      if (!g) return;
      if (!on) {
        down.current.delete(m);
        return;
      }
      // a grace note before the onset: accepted, never wrong (and not needed)
      if (!g.midis.includes(m) && g.graces?.includes(m) && !g.midis.some((x) => down.current.has(x))) return;
      // hands separate: the other hand playing its own written notes along is right, never a wrong key
      if (!g.midis.includes(m) && otherOk[iRef.current]?.has(m)) return;
      t0.current ??= performance.now();
      if (!g.midis.includes(m)) {
        misses.current++;
        log.current.wrongs.push({ bar: barOf(g.at), played: m, want: g.midis.reduce((a, b) => (Math.abs(b - m) < Math.abs(a - m) ? b : a)), ms: performance.now() - t0.current });
        miss.current.wrongs++;
        if (!miss.current.wrong) miss.current.wrong = { bar: barOf(g.at), played: m, want: g.midis.reduce((a, b) => (Math.abs(b - m) < Math.abs(a - m) ? b : a)) };
        setWrong((w) => w + 1);
        // owner 2026-12-03 (as in Piano Marvel): the key pressed is drawn beside the nearest written note; the written
        // note is empty (not played) — or red too when it is held down with the wrong key (both played together)
        const want = g.midis.reduce((a, b) => (Math.abs(b - m) < Math.abs(a - m) ? b : a));
        const at = g.refs.find((r) => piece.notes[r]?.midi === want) ?? g.refs[0];
        if (at !== undefined) {
          playedAt.current.set(at, [...(playedAt.current.get(at) ?? []).filter((x) => x !== m), m]);
          marks.current.set(at, down.current.has(want) ? 'wrong' : 'missed');
        }
        onMarks(new Map(marks.current), new Map(playedAt.current));
        return;
      }
      down.current.add(m);
      if (g.midis.every((x) => down.current.has(x))) {
        const now = performance.now();
        const prev = groups[iRef.current - 1];
        const allowed = prev ? stopAllowedMs(g.at - prev.at, bpm) : 0;
        if (lastAt.current !== null && prev && now - lastAt.current > WAIT_STOP_MS) log.current.waits.push({ bar: barOf(prev.at), ms: now - lastAt.current, allowed, stop: now - lastAt.current > allowed });
        if (lastAt.current !== null && prev && now - lastAt.current > allowed) {
          stops.current++;
          if (!miss.current.stop) miss.current.stop = { bar: barOf(prev.at), ms: now - lastAt.current };
        }
        lastAt.current = now;
        g.refs.forEach((r) => !marks.current.has(r) && marks.current.set(r, 'ok'));
        onMarks(new Map(marks.current), new Map(playedAt.current));
        down.current = new Set();
        const n = iRef.current + 1;
        iRef.current = n;
        setI(n);
        if (n >= groups.length) {
          onCursor(null);
          const total = groups.length;
          const acc = Math.max(0, (total - Math.min(total, misses.current)) / total);
          onDone(acc, stops.current, miss.current, { acc, notes: total, durMs: performance.now() - (t0.current ?? performance.now()), ...log.current });
        } else onCursor(groups[n].at);
      }
    });
    return off;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [groups]);
  const he = lang === 'he';
  return (
    <div className="wait-mode" data-wait-mode="1">
      {!hasMidi ? (
        <p className="field-hint">{he ? 'מצב המתנה עובד עם מקלדת MIDI. חברו מקלדת (הגדרות ← MIDI).' : 'Wait mode works with a MIDI keyboard. Connect one (Settings → MIDI).'}</p>
      ) : (
        <p className="pc-coach" aria-live="polite">
          {i < groups.length ? (he ? `נגנו את מה שמסומן — ${i + 1} מתוך ${groups.length}` : `Play what is marked — ${i + 1} of ${groups.length}`) : he ? 'סיימתם את הקטע.' : 'Passage done.'}
          {wrong > 0 && <small dir="ltr"> · <Icon k="close" size={11} /> {wrong}</small>}
        </p>
      )}
    </div>
  );
}
