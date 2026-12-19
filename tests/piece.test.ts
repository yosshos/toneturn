import { describe, expect, it } from 'vitest';
import { parseMidi, parseMusicXml, performanceOrder, notesIn, type Piece } from '../src/engine/piece/score';
import { checkPiece } from '../src/engine/library/validate';
import { chunkDrill } from '../src/engine/piece/toDrill';
import { barMastery, floorOf, fullRunsOf, initPlan, nextTask, planProgress, planSeed, recordRep, recordSpotFree, segment, startDay, type PlanState, type RepResult, type Task } from '../src/engine/piece/coach';
import { adoptBalanced } from '../src/engine/piece/balanced';
import { readFileSync } from 'node:fs';

const note = (step: string, oct: number, dur: number, extra = '') => `<note><pitch><step>${step}</step><octave>${oct}</octave></pitch><duration>${dur}</duration>${extra}</note>`;
const XML = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 4.0 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd">
<score-partwise version="4.0">
  <work><work-title>Little &amp; Test</work-title></work>
  <identification><creator type="composer">Anon</creator></identification>
  <part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list>
  <part id="P1">
    <measure number="1">
      <attributes><divisions>2</divisions><key><fifths>1</fifths></key><time><beats>4</beats><beat-type>4</beat-type></time><staves>2</staves></attributes>
      <direction><sound tempo="96"/></direction>
      <barline location="left"><repeat direction="forward"/></barline>
      ${note('G', 4, 2, '<staff>1</staff>')}${note('A', 4, 2, '<staff>1</staff>')}${note('B', 4, 4, '<tie type="start"/><staff>1</staff>')}
      <backup><duration>8</duration></backup>
      ${note('G', 2, 8, '<staff>2</staff>')}
    </measure>
    <measure number="2">
      ${note('B', 4, 2, '<tie type="stop"/><staff>1</staff>')}${note('C', 5, 2, '<staff>1</staff><notations><articulations><staccato/></articulations></notations>')}<note><rest/><duration>4</duration><staff>1</staff></note>
      <barline location="right"><ending number="1" type="stop"/><repeat direction="backward"/></barline>
      <barline location="left"><ending number="1" type="start"/></barline>
    </measure>
    <measure number="3">
      <barline location="left"><ending number="2" type="start"/></barline>
      ${note('D', 5, 8, '<staff>1</staff>')}
    </measure>
    <measure number="4">
      ${note('G', 4, 8, '<staff>1</staff>')}
    </measure>
  </part>
</score-partwise>`;

describe('piece import (SPEC-PIECE §3)', () => {
  it('reads MusicXML: title, tempo, key, hands, ties, articulation, repeats and endings', () => {
    const p = parseMusicXml(XML);
    expect(p.title).toBe('Little & Test');
    expect(p.composer).toBe('Anon');
    expect(p.tempo).toBe(96);
    expect(p.fifths).toBe(1);
    // bars 1, 2 (1st ending), 1, 3 (2nd ending), 4
    expect(p.bars.map((b) => b.number)).toEqual(['1', '2', '1', '3', '4']);
    const first = p.notes.filter((n) => n.bar === 0);
    expect(first.map((n) => [n.midi, n.hand])).toEqual([[43, 'L'], [67, 'R'], [69, 'R'], [71, 'R']]);
    // the tied B lasts 2 + 1 beats
    expect(first.find((n) => n.midi === 71)!.dur).toBe(3);
    expect(p.notes.find((n) => n.midi === 72)!.staccato).toBe(true);
    expect(p.bars[3].boundary).toBe(true);
  });
  it('performance order: plain repeat, voltas, no forward repeat', () => {
    const B = (o: Partial<{ repeatStart: boolean; repeatEnd: boolean; ending: number[] | null }> = {}) => ({ repeatStart: false, repeatEnd: false, ending: null, ...o });
    expect(performanceOrder([B(), B({ repeatEnd: true }), B()])).toEqual([0, 1, 0, 1, 2]);
    expect(performanceOrder([B(), B({ repeatStart: true }), B({ repeatEnd: true }), B()])).toEqual([0, 1, 2, 1, 2, 3]);
    expect(performanceOrder([B({ repeatStart: true }), B(), B({ ending: [1], repeatEnd: true }), B({ ending: [2] }), B()])).toEqual([0, 1, 2, 0, 1, 3, 4]);
  });
  it('reads endings that span several bars (start … stop / discontinue) as one bracket', () => {
    const bar = (n: number, left = '', right = '') =>
      `<measure number="${n}">${n === 1 ? '<attributes><divisions>1</divisions><time><beats>4</beats><beat-type>4</beat-type></time><staves>2</staves></attributes>' : ''}${left ? `<barline location="left">${left}</barline>` : ''}${note('C', 4 + (n % 2), 4, '<staff>1</staff>')}${right ? `<barline location="right">${right}</barline>` : ''}</measure>`;
    const xml = `<?xml version="1.0"?><score-partwise version="3.1"><part-list><score-part id="P1"><part-name>P</part-name></score-part></part-list><part id="P1">${[
      bar(1, '<repeat direction="forward"/>'),
      bar(2, '<ending number="1" type="start"/>'),
      bar(3, '', '<ending number="1" type="stop"/><repeat direction="backward"/>'),
      bar(4, '<ending number="2" type="start"/>'),
      bar(5, '', '<ending number="2" type="discontinue"/>'),
      bar(6, '<repeat direction="forward"/>'),
      bar(7, '', '<repeat direction="backward"/>'),
    ].join('')}</part></score-partwise>`;
    expect(parseMusicXml(xml).bars.map((b) => b.number)).toEqual(['1', '2', '3', '1', '4', '5', '6', '7', '6', '7']);
  });
  it('a chord under an arpeggio sign is rolled: read as such, a wide one is a warning, not judged as struck together', () => {
    const arp = '<notations><arpeggiate/></notations>';
    const chord = (a: string) =>
      `<?xml version="1.0"?><score-partwise version="3.1"><part-list><score-part id="P1"><part-name>P</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>1</divisions><time><beats>4</beats><beat-type>4</beat-type></time><staves>2</staves></attributes>${note('C', 3, 4, `<staff>2</staff>${a}`)}<note><chord/><pitch><step>G</step><octave>4</octave></pitch><duration>4</duration><staff>2</staff>${a}</note></measure></part></score-partwise>`;
    const rolled = parseMusicXml(chord(arp));
    expect(rolled.notes.every((n) => n.arpeggiate)).toBe(true);
    // C3–G4 (19 semitones) in one hand: rolled → a warning for the checker; struck → an error
    expect(checkPiece(rolled).filter((i) => i.code === 'span').map((i) => i.severity)).toEqual(['warn']);
    expect(checkPiece(parseMusicXml(chord(''))).filter((i) => i.code === 'span').map((i) => i.severity)).toEqual(['error']);
    expect(chunkDrill(rolled, 't', 0, 0, 60).notes.every((n) => n.chordId === undefined)).toBe(true);
    expect(chunkDrill(parseMusicXml(chord('')), 't', 0, 0, 60).notes.every((n) => n.chordId !== undefined)).toBe(true);
  });
  it('performance order: a repeat right after a 2nd ending starts there, not at the earlier repeat', () => {
    const B = (o: Partial<{ repeatStart: boolean; repeatEnd: boolean; ending: number[] | null }> = {}) => ({ repeatStart: false, repeatEnd: false, ending: null, ...o });
    // |: 0 1 |1. 2 :|2. 3 |: 4 5 :| 6
    const withSign = [B({ repeatStart: true }), B(), B({ ending: [1], repeatEnd: true }), B({ ending: [2] }), B({ repeatStart: true }), B({ repeatEnd: true }), B()];
    expect(performanceOrder(withSign)).toEqual([0, 1, 2, 0, 1, 3, 4, 5, 4, 5, 6]);
    // the same with no forward sign after the 2nd ending: the repeat goes back to the bar after the ending
    const noSign = withSign.map((b, i) => (i === 4 ? B() : b));
    expect(performanceOrder(noSign)).toEqual([0, 1, 2, 0, 1, 3, 4, 5, 4, 5, 6]);
    // two volta sections in a row (AABB form with 1st / 2nd endings in both halves)
    const twoVoltas = [B(), B({ ending: [1], repeatEnd: true }), B({ ending: [2] }), B({ repeatStart: true }), B({ ending: [1], repeatEnd: true }), B({ ending: [2] })];
    expect(performanceOrder(twoVoltas)).toEqual([0, 1, 0, 2, 3, 4, 3, 5]);
    // a two-bar 2nd ending followed by a repeat
    const longSecond = [B(), B({ ending: [1], repeatEnd: true }), B({ ending: [2] }), B({ ending: [2] }), B({ repeatStart: true }), B({ repeatEnd: true })];
    expect(performanceOrder(longSecond)).toEqual([0, 1, 0, 2, 3, 4, 5, 4, 5]);
  });
  it('reads a Standard MIDI File (two tracks → hands)', () => {
    const vlq = (n: number) => (n < 128 ? [n] : [0x80 | (n >> 7), n & 0x7f]);
    const track = (evs: number[]) => [0x4d, 0x54, 0x72, 0x6b, 0, 0, 0, evs.length, ...evs];
    const t0 = [0, 0xff, 0x51, 3, 0x09, 0x27, 0xc0, 0, 0xff, 0x58, 4, 3, 2, 24, 8, ...[0, 0x90, 60, 80], ...vlq(480), 0x80, 60, 0, ...[0, 0x90, 64, 80], ...vlq(480), 0x80, 64, 0, ...[0, 0xff, 0x2f, 0]];
    const t1 = [0, 0x91, 48, 70, ...vlq(1440), 0x81, 48, 0, 0, 0xff, 0x2f, 0];
    const bytes = new Uint8Array([0x4d, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 1, 0, 2, 0x01, 0xe0, ...track(t0), ...track(t1)]);
    const p = parseMidi(bytes, 'Mini');
    expect(p.tempo).toBe(100);
    expect(p.bars[0].sig).toEqual([3, 4]);
    expect(p.notes.map((n) => [n.midi, n.start, n.dur, n.hand])).toEqual([[48, 0, 3, 'L'], [60, 0, 1, 'R'], [64, 1, 1, 'R']]);
  });
});

/** A 16-bar piece: steady 8ths, bars 9–10 dense 32nds (a hard spot). (Was quarters and 16ths: since 2026-12-09 a quarter
 *  line never goes under 2 notes a second, ♩120 — at a ♩100 target it would start at the target.) */
function demoPiece(): Piece {
  const bars = Array.from({ length: 16 }, (_, i) => ({ number: String(i + 1), start: i * 4, beats: 4, sig: [4, 4] as [number, number], ...(i === 0 || i === 8 ? { boundary: true } : {}) }));
  const notes = bars.flatMap((b, i) => {
    const per = i === 8 || i === 9 ? 32 : 8;
    return Array.from({ length: per }, (_, k) => ({ midi: 60 + ((k * 2) % 12), start: b.start + (k * 4) / per, dur: 4 / per, bar: i, hand: 'R' as const }));
  });
  return { title: 'Demo', bars, notes, fifths: 0, source: 'musicxml' };
}

describe('piece coach (SPEC-PIECE §2)', () => {
  it('segments at boundaries and makes the dense bars a spot chunk', () => {
    const segs = segment(demoPiece(), 100);
    expect(segs.find((s) => s.spot)).toEqual({ from: 8, to: 9, spot: true });
    expect(segs.every((s) => s.to - s.from < 4)).toBe(true);
    expect(segs[0]).toEqual({ from: 0, to: 3, spot: false });
    // every bar is covered exactly once
    const covered = segs.flatMap((s) => Array.from({ length: s.to - s.from + 1 }, (_, k) => s.from + k));
    expect(covered).toEqual(Array.from({ length: 16 }, (_, k) => k));
  });

  // (the ladder's "loop the error bar" is the loop's narrowing: SPEC-PRACTICE-LOOP §1.2, 2 misses → the failing bar + its entry)
  it('starts slow, rises on a clean take, holds after "almost" (the one verdict), narrows to the error bar after a second miss', () => {
    let s = initPlan(demoPiece(), { target: 100 }, '2026-11-08');
    let t = nextTask(s)!;
    // the start share (55 %) under the 8th line's musical floor (2 notes a second = ♩60)
    expect([t.from, t.to, t.tempo]).toEqual([0, 3, 60]);
    expect(t.tempo).toBe(floorOf(s, { from: 0, to: 3 }));
    let r = recordRep(s, t, { acc: 1, timingOk: true }, new Date(at()));
    expect(r.events).toContainEqual(expect.objectContaining({ k: 'stepUp', chunk: 'c0' }));
    s = r.state;
    t = nextTask(s)!;
    expect(t.tempo).toBeGreaterThanOrEqual(63); // one clean take is enough to rise (FIXES 2026-12-02 item 1)
    s = recordRep(s, t, { acc: 1, timingOk: true }, new Date(at())).state;
    t = nextTask(s)!;
    const up = t.tempo;
    // AUDIT-UNIFY §2: 90 % right is "almost" — the one tempo rule holds it
    r = recordRep(s, t, { acc: 0.9, timingOk: true, errorBar: 2 }, new Date(at()));
    expect(r.events).toContainEqual({ k: 'hold', chunk: 'c0', tempo: up });
    s = r.state;
    t = nextTask(s)!;
    expect([t.from, t.to, t.tempo]).toEqual([0, 3, up]);
    // the second miss in a row: the visit narrows to bar 2 and its entry bar (here untimed first: far under "almost")
    r = recordRep(s, t, { acc: 0.8, timingOk: true, errorBar: 2 }, new Date(at()));
    const n = nextTask(r.state)!;
    expect([n.from, n.to]).toEqual([1, 2]);
    // a miss never raises the ask: through the untimed passes, the timed take is at most the missed tempo
    let x = r.state;
    while (nextTask(x)!.spot === 'free') x = recordSpotFree(x, { acc: 1 }).state;
    expect(nextTask(x)).toMatchObject({ from: 1, to: 2 });
    expect(nextTask(x)!.tempo).toBeLessThanOrEqual(up);
  });

  // (the classic plan's seam / join / burst events are retired: the loop learns a piece by visits, new units and zoom-out
  //  runs — SPEC-PRACTICE-LOOP §1.2)
  it('a simulated player who improves with practice learns the whole piece, and the loop runs the bars together on the way', () => {
    const p = demoPiece();
    let s: PlanState = initPlan(p, { target: 100 }, '2026-11-08');
    // Skill per bar: the tempo the player can play cleanly; it grows with each rep on that bar.
    const skill: number[] = p.bars.map((_, i) => (i === 8 || i === 9 ? 35 : 60));
    const seen = new Set<string>();
    let day = 0;
    let reps = 0;
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    let now = Date.UTC(2026, 10, 8, 8);
    while (!s.done && reps < 6000) {
      if (reps % 120 === 119) {
        now = Date.UTC(2026, 10, 9 + day++, 8);
        s = startDay(s, new Date(now).toISOString().slice(0, 10), { now: new Date(now) });
      }
      const t = nextTask(s)!;
      if (t.spot === 'free') {
        s = recordSpotFree(s, { acc: 1 }).state;
        for (let b = t.from; b <= t.to; b++) skill[b] = Math.min(130, skill[b] + 0.35);
        reps++;
        continue;
      }
      let worst = t.from;
      let ok = true;
      for (let b = t.from; b <= t.to; b++) {
        if (skill[b] < t.tempo * (0.97 + 0.06 * rnd())) {
          ok = false;
          worst = b;
        }
        skill[b] = Math.min(130, skill[b] + 0.35);
      }
      const r = recordRep(s, t, { acc: ok ? 1 : 0.88, timingOk: ok, errorBar: worst }, new Date((now += 30_000)));
      for (const e of r.events) seen.add(e.k);
      s = r.state;
      reps++;
    }
    expect(s.done).toBe(true);
    expect(planProgress(s, p.bars.length)).toBe(1);
    for (const k of ['stepUp', 'newChunk', 'rotate', 'zoomOut', 'fullRun', 'pieceDone']) expect(seen.has(k), k).toBe(true);
    // owner 2026-12-13, the one-performance rule: one clean whole run at the target learns it
    expect(fullRunsOf(s).length).toBe(1);
    expect(barMastery(s, p.bars.length).every((x) => x === 1)).toBe(true);
  });

  it('backward chaining starts with the last chunk', () => {
    const s = initPlan(demoPiece(), { target: 100, backward: true }, 'd0');
    expect(nextTask(s)!.to).toBe(15);
  });

  it('notes of a range are relative to its first bar', () => {
    const p = demoPiece();
    expect(notesIn(p, 2, 2)[0].start).toBe(0);
  });
});

let clock = Date.UTC(2026, 10, 8, 8);
const at = () => (clock += 30_000);

import { troubleBars, troubleOf } from '../src/engine/piece/coach';
describe('trouble bars (0.49)', () => {
  // (the trouble memory is derived from the log, SPEC-PRACTICE-LOOP P5; it retires after 3 clean takes over the bar since)
  it('a bar that fails on two days opens the next day’s work, and retires after three clean takes over it', () => {
    // (every bar its own notes: the demo's identical bars are one written bar to the loop)
    const d = demoPiece();
    const p: Piece = { ...d, notes: d.notes.map((n) => ({ ...n, midi: n.midi + n.bar })) };
    let s = initPlan(p, { target: 100 }, '2026-11-08');
    clock = Date.UTC(2026, 10, 8, 8);
    expect(covers(nextTask(s)!, 2)).toBe(true);
    s = recordRep(s, nextTask(s)!, { acc: 0.85, timingOk: true, errorBar: 2 }, new Date(at())).state;
    expect(troubleBars(s)).toEqual([]); // one day is not yet the memory
    clock = Date.UTC(2026, 10, 9, 8);
    s = startDay(s, '2026-11-09', { now: new Date(clock) });
    // day 2: the loop's takes, clean until one covers bar 2 — missed there again
    for (let i = 0; i < 40; i++) {
      const t = nextTask(s)!;
      if (t.spot === 'free') {
        s = recordSpotFree(s, { acc: 1 }).state;
        continue;
      }
      const hit = covers(t, 2);
      s = recordRep(s, t, hit ? { acc: 0.85, timingOk: true, errorBar: 2 } : { acc: 1, timingOk: true }, new Date(at())).state;
      if (hit) break;
    }
    expect(troubleBars(s)).toEqual([2]);
    clock = Date.UTC(2026, 10, 10, 8);
    s = startDay(s, '2026-11-10', { now: new Date(clock) });
    // the day's first visit holds bar 2 (the weakest passage, no fixed warm-up before it)
    expect(covers(nextTask(s)!, 2)).toBe(true);
    let cleanOver = 0;
    for (let i = 0; i < 40 && cleanOver < 3; i++) {
      const t = nextTask(s)!;
      if (t.spot === 'free') {
        s = recordSpotFree(s, { acc: 1 }).state;
        continue;
      }
      s = recordRep(s, t, { acc: 1, timingOk: true }, new Date(at())).state;
      if (covers(t, 2)) cleanOver++;
      if (cleanOver < 3) expect(troubleBars(s)).toEqual([2]);
    }
    expect(troubleOf(s)[2].clean).toBe(3);
    expect(troubleBars(s)).toEqual([]);
  });
});
const covers = (t: { from: number; to: number }, b: number) => t.from <= b && t.to >= b;

// 2026-12-07 (the Minuet in G over MIDI: mistakes piled in bars 23–24, and twice the coach sent him back to the whole
// joined block a mark slower). One rule for every take: where the errors sat decides the work. On the loop the evidence
// is per bar (SPEC-PRACTICE-LOOP §1.2): a take lowers the bars its errors sat in and credits the rest, and the weakest
// passage is the next visit. (Retired with the classic coach: the block's focus / seam / reconnect stages, FOCUS_TAKES,
// partsOf and the fixed warm-up list — each test below names the loop's rule that replaced it.)
describe('the concentration rule: a take works the bars the errors sat in', () => {
  const minuet = parseMusicXml(readFileSync('src/content/library/minuet-g-anh114.musicxml', 'utf8'));
  /** Chunks c0–c5 (bars 1–24 by index 0–23) learned to ♩80 of ♩112, on the loop. */
  const blockPlan = (): PlanState => {
    const s = planSeed(minuet, { target: 112 }, '2026-12-07');
    for (const c of s.chunks) if (c.to <= 23) Object.assign(c, { status: 'open', tempo: 80, best: 80 });
    clock = Date.UTC(2026, 11, 7, 7);
    return adoptBalanced(s, minuet, 'piece:t');
  };
  const notesInBars = (from: number, to: number) => {
    const n: Record<number, number> = {};
    for (let b = from; b <= to; b++) n[b] = minuet.notes.filter((x) => x.bar === b).length;
    return n;
  };
  /** A take of bars from…to with these errors per bar (accuracy from them). */
  const take = (from: number, to: number, errs: Record<number, number>, o: Partial<RepResult> = {}): RepResult => {
    const barNotes = notesInBars(from, to);
    const total = Object.values(barNotes).reduce((a, b) => a + b, 0);
    const errIn = Object.fromEntries(Object.entries(errs).filter(([b]) => +b >= from && +b <= to));
    const bad = Object.values(errIn).reduce((a, b) => a + b, 0);
    const worst = Object.entries(errIn).sort((a, b) => b[1] - a[1])[0];
    return { acc: (total - bad) / total, timingOk: true, barNotes, barErrors: errIn, errorBar: worst ? Number(worst[0]) : null, ...o };
  };
  /** A bar's estimate (log share of the target; a later pass of a written bar shares its original's). */
  const mu = (s: PlanState, b: number) => s.bps!.est[s.bps!.canon?.[b] ?? b].mu;
  /** A run of bars 0–23 as the loop asks it (a zoom-out). */
  const run = (tempo = 80): Task => ({ chunk: 'j0-23', kind: 'join', from: 0, to: 23, tempo, bps: { seg: 'U0', why: 'zoom', zoom: true, ctx: true } });
  /** Printed bars 23–24 (indexes 22–23) are the second pass of bars 7–8 (indexes 6–7): one written passage, practised at
   *  its first pass (the loop's written bars) — its wrong notes wherever a take covers either pass. */
  const E23 = { 6: 3, 7: 2, 22: 3, 23: 2 };
  const isE23 = (s: PlanState, b: number) => [6, 7, 22, 23].some((x) => (s.bps!.canon?.[x] ?? x) === (s.bps!.canon?.[b] ?? b));
  /** The loop, take by take, with these wrong notes wherever a take covers them; untimed passes clean. */
  const drive = (s: PlanState, errs: Record<number, number>, n: number) => {
    const steps: { t: Task; clean: boolean }[] = [];
    for (let i = 0; i < n; i++) {
      const t = nextTask(s)!;
      if (t.spot === 'free') {
        s = recordSpotFree(s, { acc: 1 }).state;
        steps.push({ t, clean: true });
        continue;
      }
      const r = recordRep(s, t, take(t.from, t.to, errs), new Date(at()));
      steps.push({ t, clean: r.state.log.at(-1)!.clean });
      s = r.state;
    }
    return { s, steps };
  };

  it('a 93 % take of bars 1–24 with the errors in bars 23–24 lowers those bars only, never an ease of the whole run', () => {
    const s = blockPlan();
    // printed bars 23–24 = indexes 22–23
    const r = recordRep(s, run(), take(0, 23, { 22: 6, 23: 4 }), new Date(at()));
    expect(r.state.log.at(-1)!.acc).toBeCloseTo(0.933, 2);
    expect(r.state.log.at(-1)!.clean).toBe(false);
    expect(r.events.some((e) => e.k === 'slower')).toBe(false);
    expect(mu(r.state, 22)).toBeLessThan(mu(s, 22));
    expect(mu(r.state, 23)).toBeLessThan(mu(s, 23));
    for (const b of [0, 5, 10, 15, 20]) expect(mu(r.state, b), `bar ${b}`).toBeGreaterThanOrEqual(mu(s, b));
    // the bars that broke are now the weakest: the trouble memory has them (the log), no other bar
    expect(Object.keys(troubleOf(r.state)).map(Number).every((b) => b === 22 || b === 23 || s.bps!.canon?.[22] === b || s.bps!.canon?.[23] === b)).toBe(true);
  });

  // (c) the one verdict's "hold the block" is retired for runs: the evidence is per bar — a spread miss marks each bar that
  // had a wrong note, a concentrated one only its own bars
  it('the same accuracy spread over the run marks bars where its wrong notes were, a concentrated miss only its two', () => {
    const s = blockPlan();
    const conc = recordRep(s, run(), take(0, 23, { 22: 6, 23: 4 }), new Date(at())).state;
    const spreadErr: Record<number, number> = { 1: 1, 3: 1, 5: 1, 9: 1, 11: 1, 13: 1, 15: 1 };
    const spread = recordRep(s, run(), take(0, 23, { ...spreadErr, 17: 1, 19: 1, 21: 1 }), new Date(at())).state;
    expect(spread.log.at(-1)!.acc).toBeCloseTo(0.933, 2);
    const fell = (x: PlanState) => Array.from({ length: 16 }, (_, b) => b).filter((b) => mu(x, b) < mu(s, b));
    expect(fell(conc)).toEqual([6, 7]); // the written bars of printed 23–24
    // (only bars that had a wrong note fall, and more of them than the concentrated miss's two)
    expect(fell(spread).length).toBeGreaterThan(2);
    expect(fell(spread).every((b) => b in spreadErr)).toBe(true);
  });

  // (c) "nearly is the worst chunk's accuracy" → the loop's spot accuracy is its worst two neighbouring bars
  // (tests/pieceSpot.test.ts rule 2 drives it): a visit at 80 % overall with its worst pair under 70 % goes untimed
  it('"nearly" is the worst part’s accuracy: a visit whose worst two bars are under 70 % goes untimed, whatever its total', () => {
    const { s } = drive(blockPlan(), {}, 1);
    const t = nextTask(s)!;
    expect(t.to - t.from).toBeLessThan(4);
    const r = recordRep(s, t, take(t.from, t.to, { [t.from + 1]: 3, [t.from + 2]: 2 }), new Date(at()));
    expect(r.events).toContainEqual(expect.objectContaining({ k: 'spotFree' }));
  });

  it('a clean 96 % run with every error in bar 23: no fail in the trouble memory, but the bar stays the weakest', () => {
    const s = blockPlan();
    const r = recordRep(s, run(), take(0, 23, { 22: 6 }), new Date(at()));
    expect(r.state.log.at(-1)!.clean).toBe(true);
    // a clean take fails no bar (troubleOf: only a missed take's worst bar and its 2+-error bars)
    expect(troubleOf(r.state)[s.bps!.canon?.[22] ?? 22]).toBeUndefined();
    // the bars with no error are credited, bar 23 (index 22) is not
    expect(mu(r.state, 22)).toBeLessThan(mu(r.state, 21));
    expect(mu(r.state, 22)).toBeLessThan(mu(r.state, 0));
  });

  // (c) the fixed warm-up list is retired: the day's first visit is a cold take, then a short safe run around it
  it('the day opens with a visit, then a safe run around it (no whole-block warm-up)', () => {
    const s = startDay(blockPlan(), '2026-12-08', { now: new Date('2026-12-08T07:00:00Z') });
    clock = Date.UTC(2026, 11, 8, 7);
    const first = nextTask(s)!;
    expect(first.bps?.zoom).toBe(false);
    expect(first.to - first.from).toBeLessThan(8);
    const { steps } = drive(s, {}, 8);
    const z = steps.findIndex((x) => x.t.bps?.zoom);
    expect(z).toBeGreaterThan(0);
    expect(steps[z].t.bps?.why).toBe('safeRun');
  });

  // (c) the focus's seam and reconnect are retired: the zoom-out runs (after every 2nd short visit, a stall, or zEvery
  // takes without one) put the worked bars back in context
  it('work the section, then reconnect: a run comes back at least every 8 takes', () => {
    const { steps } = drive(blockPlan(), E23, 40);
    let since = 0;
    for (const x of steps) {
      if (x.t.bps?.zoom) since = 0;
      else if (x.t.spot !== 'free') expect(++since, JSON.stringify(steps.map((y) => [y.t.from, y.t.to, y.t.bps?.why]))).toBeLessThanOrEqual(8);
    }
    expect(steps.some((x) => x.t.bps?.zoom && x.t.from <= 6 && x.t.to >= 7)).toBe(true);
  });

  // (c) FOCUS_TAKES is retired: a visit's frustration ladder — 3 misses in a row end it with a run (a stall)
  it('a visit never grinds: at most 3 timed misses in a row on one visit, each no faster, then a run', () => {
    const { steps } = drive(blockPlan(), { 6: 3, 7: 3, 22: 3, 23: 3 }, 40);
    let streak = 0;
    let prev = Infinity;
    for (const x of steps) {
      if (x.t.bps?.zoom || x.clean) {
        streak = 0;
        prev = Infinity;
        continue;
      }
      if (x.t.spot === 'free') continue;
      streak++;
      expect(streak).toBeLessThanOrEqual(3);
      expect(x.t.tempo).toBeLessThanOrEqual(prev);
      prev = x.t.tempo;
    }
    expect(steps.some((x) => x.t.bps?.why === 'stall')).toBe(true);
  });

  // (c) partsOf is retired: every take is per-bar evidence, whatever its kind
  it('sweep: every kind of take — a run, a visit, a narrowed spot — lowers only the bars its errors sat in', () => {
    const { steps, s: end } = drive(blockPlan(), E23, 30);
    expect(new Set(steps.map((x) => (x.t.bps?.zoom ? 'run' : x.t.to - x.t.from >= 3 ? 'visit' : 'short'))).size).toBe(3);
    // replay with a check on each take
    let s = blockPlan();
    for (const x of steps) {
      const t = nextTask(s)!;
      if (t.spot === 'free') {
        s = recordSpotFree(s, { acc: 1 }).state;
        continue;
      }
      const errs = take(t.from, t.to, E23);
      const r = recordRep(s, t, errs, new Date(at()));
      for (let b = t.from; b <= t.to; b++) {
        if (isE23(s, b)) continue;
        expect(mu(r.state, b), `${t.bps?.why} ${t.from}-${t.to} bar ${b}`).toBeGreaterThanOrEqual(mu(s, b) - 1e-9);
      }
      s = r.state;
      void x;
    }
    void end;
  });
});

// CI 0.228 (uploadGroundTruth, Czerny Op. 849 No. 20): a bar of 18 sixteenth triplets (duration 8 of 48 divisions) then a
// <backup> to its start summed to 2.999999999999999, so the left hand's first chord started at -8.9e-16 and the upload's
// `start >= 0` check dropped it. Positions are now exact multiples of 1/divisions: the bar's second voice starts at 0.
describe('MusicXML positions stay exact (no float drift across a bar of triplets and a backup)', () => {
  const tri = (step: string, oct: number) => `<note><pitch><step>${step}</step><octave>${oct}</octave></pitch><duration>8</duration><voice>1</voice><type>16th</type><time-modification><actual-notes>3</actual-notes><normal-notes>2</normal-notes></time-modification><staff>1</staff></note>`;
  const xml = `<?xml version="1.0"?><score-partwise version="3.1"><part-list><score-part id="P1"><part-name>P</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>48</divisions><key><fifths>0</fifths></key><time><beats>6</beats><beat-type>8</beat-type></time><staves>2</staves></attributes>${Array.from({ length: 18 }, () => tri('C', 6)).join('')}<backup><duration>144</duration></backup><note><pitch><step>F</step><octave>4</octave></pitch><duration>24</duration><voice>2</voice><staff>2</staff></note><note><chord/><pitch><step>A</step><octave>4</octave></pitch><duration>24</duration><voice>2</voice><staff>2</staff></note></measure></part></score-partwise>`;
  it('the second voice after a backup starts at exactly 0, and no note starts before 0', () => {
    const p = parseMusicXml(xml);
    expect(p.notes.filter((n) => n.start < 0)).toEqual([]);
    expect(p.notes.filter((n) => n.midi === 65 || n.midi === 69).map((n) => n.start)).toEqual([0, 0]);
    expect(p.notes).toHaveLength(20);
  });
});
