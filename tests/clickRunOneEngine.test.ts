// Owner 2026-12-18 (count-in merged: SPEC-TIME-DEPTH §3.1a): a counted beat slower than SUBDIVIDE_BEAT_S (♩ under 60) also
// sounds its half-beat, and the count-in is whole bars of the meter. clickPlan does it for the drills; every other producer
// of count-in / take clicks (ear lessons, SingAlong, the improvisation studio, the kit reading, form.ts, the pulse notes,
// the voice time items and songs) builds them with the same engine: timeline.ts clickRun. Here: the helper's rules, each
// producer at a slow and a normal tempo, the inner-clock exemption, and a source guard that no local click builder is left.
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import { clickRun, countInBeats, countInEvents, SUBDIVIDE_BEAT_S, takeClickEvents } from '../src/engine/drills/timeline';
import { timeClicks, timeCountIn } from '../src/engine/voiceGrade';
import { NEW_LEVELS } from '../src/engine/voiceFamilies';
import { LADDER, DEFAULT_RANGE } from '../src/engine/vocal';
import { VOICE_SONGS } from '../src/content/voiceSongs';
import { songBacking, songPlan } from '../src/engine/voiceSongs';
import { pulseClicks } from '../src/ui/PulseNotes';
import { itemSound, kitItem } from '../src/engine/kitRead';
import { rhythmFromKey, rhythmSound } from '../src/engine/rhythm';
import { snareBar } from '../src/engine/topicsDrumValues';
import { arrange, ch } from '../src/engine/form';
import type { NoteEvent } from '../src/engine/lesson';

const subs = (ev: readonly NoteEvent[]) => ev.filter((e) => e.perc === 'sub');
const SLOW = 50; // ♩ 50: a 1.2 s beat
const FAST = 90;
/** Every sub click sits halfway between two counted clicks of the same run. */
const halfway = (ev: readonly NoteEvent[], beat: number) => subs(ev).every((s) => Math.abs((s.start / beat) % 1 - 0.5) < 1e-6 || Math.abs((s.start / beat) % 1 - 0.5) > 1 - 1e-6);

describe('clickRun: the one click engine outside the drill model', () => {
  it('a beat slower than SUBDIVIDE_BEAT_S sounds its half-beat in the count-in (the downbeat too) and between the take clicks (not after the last)', () => {
    expect(SUBDIVIDE_BEAT_S).toBe(1);
    const ev = clickRun({ beat: 1.2, perBar: 4, countIn: 4, through: 3 });
    expect(ev.filter((e) => e.perc === 'accent' || e.perc === 'click')).toHaveLength(7);
    expect(subs(ev).map((e) => Math.round((e.start / 1.2) * 2) / 2)).toEqual([0.5, 1.5, 2.5, 3.5, 4.5, 5.5]);
    expect(clickRun({ beat: 1, perBar: 4, countIn: 4, through: 3 }).some((e) => e.perc === 'sub')).toBe(false);
  });
  it('the exemption: an item whose purpose is the inner clock keeps its click (subdivide: false)', () => {
    expect(subs(clickRun({ beat: 1.5, perBar: 4, countIn: 4, subdivide: false }))).toEqual([]);
  });
  it('the bar\'s first beat of every bar is the accent; a gap stays silent; the mic-open voice is a pitchless tick', () => {
    const ev = clickRun({ beat: 0.5, perBar: 3, countIn: 6, through: 4, gap: (i) => i === 2, voice: 'tick', midi: 0 });
    expect(ev.filter((e) => e.start < 3 - 1e-9).map((e) => e.perc)).toEqual(Array(6).fill('tick'));
    expect(ev.filter((e) => e.start >= 3 - 1e-9)).toHaveLength(3);
    expect(ev.every((e) => e.perc === 'tick')).toBe(true);
    // a slow beat's half-beat is the soft 'sub', also under an open mic (the capture blanks it like every click)
    expect(subs(clickRun({ beat: 1.2, perBar: 4, countIn: 4, voice: 'tick', midi: 0 }))).toHaveLength(4);
  });
  it('x/8 groups: one click per group start, a compound group splits in thirds', () => {
    // 3 + 2 + 2 eighths at ♩ 40 (an eighth = 0.75 s): the groups last 2.25, 1.5, 1.5 s
    const ev = clickRun({ beat: 0.75, perBar: 3, groups: [3, 2, 2], countIn: 3 });
    expect(ev.filter((e) => e.perc !== 'sub').map((e) => e.start)).toEqual([0, 2.25, 3.75]);
    expect(subs(ev).map((e) => Math.round(e.start * 100) / 100)).toEqual([0.75, 1.5, 3, 4.5]);
  });
  it('countInEvents and takeClickEvents are this engine (same events as before the merge)', () => {
    expect(countInEvents(4, 0.5)).toEqual(clickRun({ beat: 0.5, perBar: 4, countIn: 4, midi: [96, 91] }));
    const t = takeClickEvents(4, 3, 1.5, 4);
    expect(t.filter((e) => e.perc !== 'sub').map((e) => e.start)).toEqual([6, 7.5, 9]);
    expect(subs(t)).toHaveLength(2);
  });
});

describe('every producer: slow beats subdivide, the count-in is the meter rule, at ♩ 50 and ♩ 90', () => {
  it('voice time items: a full click subdivides; a sparse or silent click (the inner clock) does not', () => {
    const items = [...LADDER, ...NEW_LEVELS].flatMap((lv) => lv.items).filter((it) => it.kind === 'time' && it.time);
    const full = items.find((it) => !it.time!.silent && !it.time!.clickOn && it.time!.meter === 4)!;
    const sparse = items.find((it) => it.time!.silent || it.time!.clickOn);
    expect(full).toBeTruthy();
    expect(sparse).toBeTruthy();
    for (const st of [true, false]) {
      const slow = timeClicks({ ...full, time: { ...full.time!, bpm: SLOW } }, st);
      const fast = timeClicks({ ...full, time: { ...full.time!, bpm: FAST } }, st);
      const beat = 60 / SLOW;
      const main = slow.filter((e) => e.perc !== 'sub');
      expect(main.filter((e) => e.start < timeCountIn({ ...full.time!, bpm: SLOW }) * beat - 1e-6)).toHaveLength(timeCountIn(full.time!));
      expect(slow.length).toBeGreaterThan(main.length); // the half-beats are there
      expect(fast.length).toBe(timeClicks(full, st).length);
      expect(fast.every((e) => Math.abs((e.start / (60 / FAST)) % 1) < 1e-6 || Math.abs((e.start / (60 / FAST)) % 1) > 1 - 1e-6)).toBe(true);
    }
    const sp = timeClicks({ ...sparse!, time: { ...sparse!.time!, bpm: SLOW } }, true);
    const beat = 60 / SLOW;
    expect(sp.every((e) => Math.abs((e.start / beat) % 1) < 1e-6 || Math.abs((e.start / beat) % 1) > 1 - 1e-6)).toBe(true);
  });
  it('voice songs, unaccompanied: the count-in sounds its half-beats at ♩ 50 and not at ♩ 90', () => {
    const s = VOICE_SONGS[0];
    const slow = songBacking(songPlan(s, DEFAULT_RANGE, SLOW), { band: false });
    const fast = songBacking(songPlan(s, DEFAULT_RANGE, FAST), { band: false });
    expect(subs(slow.events).length).toBeGreaterThan(0);
    expect(halfway(slow.events, 60 / SLOW)).toBe(true);
    expect(subs(fast.events)).toEqual([]);
  });
  it('the pulse notes (PulseNotes), plain and sung', () => {
    for (const sung of [false, true]) {
      const slow = pulseClicks({ beat: 60 / SLOW, onsets: [0], countIn: countInBeats(4), length: 4 * (60 / SLOW) }, true, 4, sung);
      const fast = pulseClicks({ beat: 60 / FAST, onsets: [0], countIn: countInBeats(4), length: 4 * (60 / FAST) }, true, 4, sung);
      const n = (ev: readonly NoteEvent[], beat: number) => ev.filter((e) => Math.abs((e.start / beat) % 1) > 1e-6 && Math.abs((e.start / beat) % 1) < 1 - 1e-6).length;
      expect(n(slow.events, 60 / SLOW)).toBeGreaterThan(0);
      expect(n(fast.events, 60 / FAST)).toBe(0);
    }
  });
  it('the kit reading (4/4 and an x/8 bar) counts in whole bars and sounds slow beats\' half-beats', () => {
    for (let seed = 1; seed < 40; seed++) {
      const it = kitItem(seed, 0, 1);
      const snd = (bpm: number) => itemSound({ ...it, bpm });
      const slow = snd(SLOW);
      const fast = snd(FAST);
      expect(subs(slow.events).length).toBeGreaterThan(0);
      expect(subs(fast.events)).toEqual([]);
      const b = it.options[it.answer];
      const per = b.den === 8 ? b.groups.length : 4;
      const clicks = slow.events.filter((e) => e.perc === 'accent' || e.perc === 'click');
      expect(clicks).toHaveLength(countInBeats(per));
      expect(slow.startAt).toBeCloseTo((countInBeats(per) / per) * (b.steps / b.sub) * (60 / SLOW), 6);
    }
  });
  it('the ear lessons: rhythmSound and the drum values\' snare bar', () => {
    const r = rhythmFromKey('q.q.q.q');
    expect(subs(rhythmSound(r, SLOW).events).length).toBeGreaterThan(0);
    expect(subs(rhythmSound(r, FAST).events)).toEqual([]);
    const cell = ['q', 'q', 'q', 'q'] as never;
    const slow = snareBar(cell, SLOW);
    const fast = snareBar(cell, FAST);
    expect(slow.kind === 'events' && subs(slow.events).length).toBeGreaterThan(0);
    expect(fast.kind === 'events' && subs(fast.events)).toEqual([]);
  });
  it('form.ts: the count-in of an arrangement is the engine\'s, with half-beats when slow', () => {
    const sec = [{ bars: [[ch(0)], [ch(5)]], energy: 2 as const }];
    const slow = arrange(sec, { tonic: 60, bpm: SLOW, groove: 'rock', countIn: true });
    const fast = arrange(sec, { tonic: 60, bpm: FAST, groove: 'rock', countIn: true });
    expect(subs(slow.events).length).toBeGreaterThan(0);
    expect(subs(fast.events)).toEqual([]);
    expect(slow.sectionStarts[0]).toBeCloseTo(countInBeats(4) * (60 / SLOW), 6);
  });
});

describe('one click engine: no local count-in or take click builder is left in the producers', () => {
  const FILES = [
    'src/engine/voiceGrade.ts', 'src/engine/voiceSongs.ts', 'src/ui/PulseNotes.tsx', 'src/engine/kitRead.ts', 'src/engine/form.ts',
    'src/ui/SingAlong.tsx', 'src/ui/ImprovStudio.tsx', 'src/ui/EarVocab.tsx', 'src/engine/rhythm.ts', 'src/engine/topicsDrumValues.ts',
    'src/content/mini/drumsCore.ts', 'src/content/mini/voice.ts', 'src/engine/transcribeRace.ts', 'src/ui/Workout.tsx',
  ];
  // a click event written by hand: a perc chosen by a ternary on the beat index ('accent' | 'click' | 'tick' | 'wood' on a beat)
  const HAND = /perc:\s*\(?[^,}]*\?\s*\(?\s*'(accent|click|tick)'|perc:\s*sung\s*\?|perc:\s*i\s*\?\s*\(?'click'/;
  it('none of these files builds a click event by hand: each calls clickRun / countInEvents / takeClickEvents', () => {
    const bad: string[] = [];
    for (const f of FILES) {
      const s = fs.readFileSync(f, 'utf8');
      s.split('\n').forEach((line, i) => {
        if (HAND.test(line)) bad.push(`${f}:${i + 1}: ${line.trim().slice(0, 120)}`);
      });
      if (!/clickRun\(|countInEvents\(|takeClickEvents\(/.test(s)) bad.push(`${f}: does not use the click engine`);
    }
    expect(bad).toEqual([]);
  });
  it('the run screen\'s metronome and the transcribe race\'s count-in are clickRun events, never a click written by hand or a timer per click', () => {
    for (const f of ['src/engine/transcribeRace.ts', 'src/ui/Workout.tsx']) {
      const s = fs.readFileSync(f, 'utf8');
      expect(s, f).not.toMatch(/perc:\s*'(click|accent)'/);
    }
    expect(fs.readFileSync('src/ui/Workout.tsx', 'utf8')).not.toMatch(/setInterval\([^)]*piano\.play|piano\.play\([^)]*perc/);
  });
});
