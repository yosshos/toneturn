// Wait mode (0.49): no tempo — the cursor waits on each chord / note until the player has pressed all of it (MIDI),
// then moves on. Wrong notes are counted and coloured; for beginners and for learning a new passage by heart.

import { errorShare } from '../engine/verdict/count';
import { useEffect, useMemo, useRef, useState } from 'react';
import { notesIn, type Piece } from '../engine/piece/score';
import type { NoteMark } from '../engine/noteMarks';
import { midi } from '../speech/midi';
import { useHasMidi } from './useHasMidi';
import { piano } from './services';
import { armOutput } from '../audio/takeStart';
import { armCapture, beginCaptureTake, type CaptureHandle } from '../speech/practiceCapture';
import { Icon } from './icons';
import { freeTempo, stopAllowedMs, WAIT_STOP_MS, type WaitMiss } from '../engine/piece/waitTake';
import type { WaitLog } from '../engine/takeDetail';
import { ORN_STEP } from '../engine/piece/accept';
import { holdPlayed, holdTaking } from './takeFrame';
import { bothFrom, OPP, type BothHandsResult } from '../engine/drills/bothHandsCore';
import { repClean } from '../engine/piece/coach';

export { WAIT_STOP_MS };

export interface WaitGroup {
  /** Beat from the start of the range. */
  at: number;
  midis: number[];
  /** Piece.notes indexes. */
  refs: number[];
  /** Grace notes before this onset (0.99): pressed before the chord, they are neither wrong nor needed. */
  graces?: number[];
  /** Notes here under an ornament sign alone (owner 2026-12-13): the ornament played around them is never wrong. */
  orns?: number[];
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
    if ((p.ornaments ?? []).some((o) => o.only && o.hand === n.hand && o.pitch === n.midi && Math.abs(o.beat - (n.start + t0)) < 1e-6)) g.orns = [...(g.orns ?? []), n.midi];
    map.set(key, g);
  });
  return [...map.values()].sort((a, b) => a.at - b.at);
}

/**
 * Owner 2026-12-03 (Minuet in G, "Right hand alone, no tempo", both hands played): every left-hand key was taken for a
 * wrong key, drawn in red beside the nearest right-hand note on the treble staff, and that right-hand note left hollow.
 * With one hand practised the other hand is not judged at all. A key outside the current group belongs to the other
 * hand when
 *  · it is a pitch the other hand writes within a bar of this group (or holds across it), or
 *  · it lies nearer the other hand's notes there than the practised hand's (a wrong left-hand key too).
 * Where the other hand rests for that bar, its notes across the whole passage stand in. A tie stays the practised
 * hand's (a wrong key).
 */
export function otherHandSide(p: Piece, from: number, to: number, hand: 'R' | 'L' | undefined, groups: readonly WaitGroup[]): ((m: number) => boolean)[] {
  if (!hand) return groups.map(() => () => false);
  const all = notesIn(p, from, to);
  const other = all.filter((n) => n.hand !== hand);
  const mine = all.filter((n) => n.hand === hand);
  if (!other.length) return groups.map(() => () => false);
  const barLen = p.bars[from]?.beats ?? 4;
  const near = (ns: typeof all, at: number) => ns.filter((n) => (n.start >= at - barLen - 1e-6 && n.start <= at + barLen + 1e-6) || (n.start <= at + 1e-6 && n.start + n.dur > at + 1e-6));
  const dist = (m: number, xs: readonly number[]) => xs.reduce((d, x) => Math.min(d, Math.abs(x - m)), Infinity);
  return groups.map((g) => {
    const o = near(other, g.at);
    const oth = (o.length ? o : other).map((n) => n.midi);
    const own = [...g.midis, ...near(mine, g.at).map((n) => n.midi)];
    const exact = new Set(o.map((n) => n.midi));
    return (m: number) => !g.midis.includes(m) && (exact.has(m) || dist(m, oth) < dist(m, own));
  });
}

/** One key as the judge saw it (a pass's keys are replayed per hand: `waitBoth`). */
export interface WaitKey {
  m: number;
  on: boolean;
  now: number;
}
/** A hand-separate pass played with both hands (owner 2026-12-18): the shared result (drills/bothHandsCore.ts) and the hands-together pass's own tempo. */
export interface WaitBoth extends BothHandsResult {
  togetherBpm: number | null;
}
const replay = (piece: Piece, from: number, to: number, hand: 'R' | 'L' | undefined, bpm: number, keys: readonly WaitKey[]): WaitJudge => {
  const j = new WaitJudge(piece, from, to, hand, bpm);
  for (const k of keys) j.note(k.m, k.on, k.now);
  return j;
};
const finished = (j: WaitJudge): boolean => j.i >= j.groups.length;
const passClean = (j: WaitJudge): boolean => finished(j) && repClean({ acc: j.acc, timingOk: true, stopped: j.stops > 0 });
const passMisses = (j: WaitJudge): number => j.wrongs + Math.max(0, j.groups.length - j.i);
/**
 * Owner 2026-12-18: a one-hand wait pass whose keyboard also heard the other hand is graded on both — the same judge
 * replayed on the pass's keys for the other hand and for both hands together (never a second scorer): null when the other
 * hand was not played (fewer than half of its groups, and two) or the step is not a hand-separate pass. `asked` is the
 * pass's own judge (it just finished).
 */
export function waitBoth(piece: Piece, from: number, to: number, hand: 'R' | 'L' | undefined, bpm: number, keys: readonly WaitKey[], asked: WaitJudge): WaitBoth | null {
  if (!hand) return null;
  const opp = OPP[hand];
  const oppGroups = waitGroups(piece, from, to, opp).length;
  if (!oppGroups || asked.others < Math.max(2, Math.ceil(oppGroups / 2))) return null;
  const other = replay(piece, from, to, opp, bpm, keys);
  const together = replay(piece, from, to, undefined, bpm, keys);
  const r = bothFrom({ asked: hand, askedClean: passClean(asked), askedMisses: passMisses(asked), otherClean: passClean(other), otherMisses: passMisses(other), togetherClean: passClean(together) });
  return { ...r, togetherBpm: passClean(together) ? freeTempo(together.onsets) : null };
}

export type WaitEvent = 'none' | 'grace' | 'other' | 'wrong' | 'held' | 'next' | 'done';

/** The wait pass's judge, pure (the time comes in): one key at a time → what it was, and the marks so far. */
export class WaitJudge {
  readonly groups: WaitGroup[];
  private readonly side: ((m: number) => boolean)[];
  i = 0;
  wrongs = 0;
  /** Keys of the other hand (a hand-separate pass): not judged here — `waitBoth` grades them when enough were played. */
  others = 0;
  stops = 0;
  readonly marks = new Map<number, NoteMark>();
  readonly playedAt = new Map<number, number[]>();
  readonly miss: WaitMiss = { wrongs: 0 };
  readonly log: Pick<WaitLog, 'wrongs' | 'waits' | 'stopBars'> = { wrongs: [], waits: [], stopBars: [] };
  t0: number | null = null;
  /** Each group's written beat and when it was played (ms): the pass's own tempo (freeTempo). */
  readonly onsets: { at: number; ms: number }[] = [];
  private lastAt: number | null = null;
  private down = new Set<number>();
  constructor(
    private readonly piece: Piece,
    private readonly from: number,
    to: number,
    hand: 'R' | 'L' | undefined,
    private readonly bpm = 50,
  ) {
    this.groups = waitGroups(piece, from, to, hand);
    this.side = otherHandSide(piece, from, to, hand, this.groups);
  }
  /** The piece index of the bar at a passage beat. */
  private barIdx(at: number): number {
    const p = this.piece;
    const t = (p.bars[this.from]?.start ?? 0) + at;
    const i = p.bars.findIndex((x) => t >= x.start - 1e-6 && t < x.start + x.beats - 1e-6);
    return i >= 0 ? i : this.from;
  }
  private barOf(at: number): string {
    const p = this.piece;
    const t = (p.bars[this.from]?.start ?? 0) + at;
    const b = p.bars.find((x) => t >= x.start - 1e-6 && t < x.start + x.beats - 1e-6) ?? p.bars[this.from];
    return String(b?.number ?? this.from + 1);
  }
  /** The written notes of the first `n` groups (all of them by default). */
  written(n = this.groups.length): number {
    return this.groups.slice(0, n).reduce((a, g) => a + g.midis.length, 0);
  }
  /** docs/SPEC-TAKE-VERDICT.md §1: the pass waits for every note, so its errors are the wrong keys, each put right (1 each). */
  get acc(): number {
    return errorShare(this.wrongs, this.written());
  }
  note(m: number, on: boolean, now: number): WaitEvent {
    const g = this.groups[this.i];
    if (!g) return 'none';
    if (!on) {
      this.down.delete(m);
      return 'none';
    }
    // a grace note before the onset: accepted, never wrong (and not needed)
    if (!g.midis.includes(m) && g.graces?.includes(m) && !g.midis.some((x) => this.down.has(x))) return 'grace';
    // an ornament sign alone: its notes played around the main note (a step away, or the main note again), at the
    // main note or before the next onset, are neither wrong nor needed
    const before = this.groups[this.i - 1];
    const ornNear = (o?: number[]) => (o ?? []).some((x) => x === m || ORN_STEP.includes(Math.abs(m - x)));
    if (!g.midis.includes(m) && (ornNear(g.orns) || (ornNear(before?.orns) && !g.midis.some((x) => this.down.has(x))))) return 'grace';
    // hands separate: the other hand is not judged — its keys are neither wrong nor drawn
    if (this.side[this.i]?.(m)) {
      this.others++;
      return 'other';
    }
    this.t0 ??= now;
    if (!g.midis.includes(m)) {
      const want = g.midis.reduce((a, b) => (Math.abs(b - m) < Math.abs(a - m) ? b : a));
      this.wrongs++;
      this.log.wrongs.push({ bar: this.barOf(g.at), played: m, want, ms: now - this.t0 });
      this.miss.wrongs++;
      if (!this.miss.wrong) this.miss.wrong = { bar: this.barOf(g.at), played: m, want };
      // owner 2026-12-03 (as in Piano Marvel): the key pressed is drawn beside the nearest written note; the written
      // note is empty (not played) — or red too when it is held down with the wrong key (both played together)
      const at = g.refs.find((r) => this.piece.notes[r]?.midi === want) ?? g.refs[0];
      if (at !== undefined) {
        this.playedAt.set(at, [...(this.playedAt.get(at) ?? []).filter((x) => x !== m), m]);
        this.marks.set(at, this.down.has(want) ? 'wrong' : 'missed');
      }
      return 'wrong';
    }
    this.down.add(m);
    if (!g.midis.every((x) => this.down.has(x))) return 'held';
    const prev = this.groups[this.i - 1];
    const allowed = prev ? stopAllowedMs(g.at - prev.at, this.bpm) : 0;
    if (this.lastAt !== null && prev && now - this.lastAt > WAIT_STOP_MS) this.log.waits.push({ bar: this.barOf(prev.at), ms: now - this.lastAt, allowed, stop: now - this.lastAt > allowed, bi: this.barIdx(prev.at) });
    if (this.lastAt !== null && prev && now - this.lastAt > allowed) {
      this.stops++;
      this.log.stopBars!.push(this.barIdx(prev.at));
      if (!this.miss.stop) this.miss.stop = { bar: this.barOf(prev.at), ms: now - this.lastAt };
    }
    this.lastAt = now;
    this.onsets.push({ at: g.at, ms: now });
    g.refs.forEach((r) => !this.marks.has(r) && this.marks.set(r, 'ok'));
    this.down = new Set();
    this.i++;
    return this.i >= this.groups.length ? 'done' : 'next';
  }
}

/**
 * A pass left before its end (coordinator 2026-12-13: the owner's Applicatio passes, graded on screen with wrong notes
 * marked, were never recorded — a wait pass reported only when it reached its last note). Once a key was played the
 * pass is a take: its accuracy over the whole passage (the groups not reached count as not played) and its log; null
 * when nothing was played (a pass that never began is no take). Pure.
 */
export function waitPartial(j: WaitJudge, now: number): { acc: number; stops: number; miss: WaitMiss; log: WaitLog } | null {
  if (j.t0 === null || j.i >= j.groups.length) return null;
  const total = j.written();
  // (the notes not reached were left out)
  const acc = total ? errorShare(j.wrongs + total - j.written(j.i), total) : 0;
  return { acc, stops: j.stops, miss: j.miss, log: { acc, notes: total, durMs: Math.max(0, now - j.t0), ...j.log, left: j.i } };
}

export function WaitMode({ piece, from, to, hand, lang, bpm = 50, quiet = false, onCursor, onMarks, onDone, onLeft }: { piece: Piece; from: number; to: number; /** The stage's slow tempo: a stop is measured against the written gap at it. */ bpm?: number; /** One hand only (hands separate). */ hand?: 'R' | 'L'; /** No last result is on screen waiting to be read: the take frame shrinks the chrome now, not at the pass's first key (takeFrame.ts). */ quiet?: boolean; lang: 'en' | 'he'; onCursor: (beat: number | null) => void; /** The marks; `played` = the key pressed where a written note was wrong (Piece.notes index → MIDI). */ onMarks: (m: Map<number, NoteMark>, played?: Map<number, number[]>) => void; /** The passage played: accuracy, and the stops (a wait longer than WAIT_STOP_MS). */ onDone: (acc: number, stops: number, miss: WaitMiss, log: WaitLog, both?: WaitBoth) => void; /** A pass begun and left before its end (unmounted: pause, a new task, leaving): still a take. */ onLeft?: (acc: number, stops: number, miss: WaitMiss, log: WaitLog) => void }) {
  const judge = useMemo(() => new WaitJudge(piece, from, to, hand, bpm), [piece, from, to, hand, bpm]);
  // owner 2026-12-19 (every one-hand step shows its other hand greyed): the same judge for the other hand, fed the same keys —
  // when the keyboard heard that hand too (waitBoth's own threshold), its notes carry the same ok / miss marks as the asked hand's
  const otherJudge = useMemo(() => (hand ? new WaitJudge(piece, from, to, OPP[hand], bpm) : null), [piece, from, to, hand, bpm]);
  const groups = judge.groups;
  const [i, setI] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [ended, setEnded] = useState(false);
  const hasMidi = useHasMidi();
  // the sound opens when the wait stage mounts (a resumed piece never had a tap): Toni, the keys' echo and the next count-in
  useEffect(() => void armOutput(piano), []);
  const leftRef = useRef(onLeft);
  leftRef.current = onLeft;
  useEffect(() => {
    // owner 2026-12-04: the next pass follows at once, so the last pass's marks stay on the staff until its first key
    onCursor(groups[0]?.at ?? null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [judge]);
  // SPEC-PRACTICE-CAPTURE §1: the data capture's stream opens ahead (only with its switch on); a pass is one take, from
  // its first key (judge.t0; the ring holds the second before) to 'done'
  useEffect(() => (hasMidi ? armCapture() : undefined), [hasMidi]);
  // the one take frame (takeFrame.ts): a wait pass is a take — the chrome above the staff steps aside from the pass's first
  // key (or at once, `quiet`: no result line is on screen waiting to be read) until the pass is done or left
  const [begun, setBegun] = useState(false);
  useEffect(() => (hasMidi && !ended && (begun || quiet) ? holdTaking() : undefined), [hasMidi, begun, quiet, ended]);
  useEffect(() => (hasMidi && !ended && begun ? holdPlayed() : undefined), [hasMidi, begun, ended]);
  useEffect(() => {
    let cap: CaptureHandle | null = null;
    let gone = false;
    const keys: WaitKey[] = [];
    const off = midi.onNote((m, on) => {
      const now = performance.now();
      keys.push({ m, on, now });
      const fresh = judge.t0 === null;
      const e = judge.note(m, on, now);
      const oe = otherJudge ? otherJudge.note(m, on, now) : 'none';
      const heardOther = !!otherJudge && otherJudge.groups.length > 0 && judge.others >= Math.max(2, Math.ceil(otherJudge.groups.length / 2));
      const emit = () => onMarks(new Map([...judge.marks, ...(heardOther ? otherJudge!.marks : [])]), new Map([...judge.playedAt, ...(heardOther ? otherJudge!.playedAt : [])]));
      if (judge.t0 !== null) setBegun(true);
      // off the MIDI path: the take is set up after this key's listeners (its own event comes from the capture's ring)
      if (fresh && judge.t0 !== null && !cap) {
        const t0 = judge.t0;
        queueMicrotask(() => {
          if (!cap && !gone) cap = beginCaptureTake({ screen: 'wait', kind: 'piece', zeroPerf: t0, latencyMs: 0 });
        });
      }
      // the pass's first key: the last pass's marks go
      if (fresh && judge.t0 !== null && e !== 'wrong') emit();
      if (e === 'wrong') {
        setWrong(judge.wrongs);
        emit();
      } else if (e === 'next' || e === 'done') {
        emit();
        setI(judge.i);
        if (e === 'done') {
          setEnded(true);
          cap?.outcome({ acc: judge.acc, stops: judge.stops });
          cap?.end('done');
          cap = null;
          onCursor(null);
          onDone(judge.acc, judge.stops, judge.miss, { acc: judge.acc, notes: judge.written(), durMs: now - (judge.t0 ?? now), ...judge.log, ...(freeTempo(judge.onsets) ? { bpm: freeTempo(judge.onsets)! } : {}) }, waitBoth(piece, from, to, hand, bpm, keys, judge) ?? undefined);
        } else onCursor(groups[judge.i].at);
      } else if (heardOther && (oe === 'wrong' || oe === 'next' || oe === 'done')) emit();
    }, { tag: 'wait' });
    return () => {
      gone = true;
      off();
      cap?.end('aborted');
      const left = waitPartial(judge, performance.now());
      if (left) leftRef.current?.(left.acc, left.stops, left.miss, left.log);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [judge, otherJudge]);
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
