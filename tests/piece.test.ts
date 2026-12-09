import { describe, expect, it } from 'vitest';
import { parseMidi, parseMusicXml, performanceOrder, notesIn, type Piece } from '../src/engine/piece/score';
import { checkPiece } from '../src/engine/library/validate';
import { chunkDrill } from '../src/engine/piece/toDrill';
import { barMastery, floorOf, FOCUS_TAKES, initPlan, nextTask, partsOf, planProgress, recordRep, segment, startDay, type PlanState, type RepResult, type Task } from '../src/engine/piece/coach';
import { readFileSync } from 'node:fs';
import { missBpm } from '../src/engine/drills/tempoRule';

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

  it('starts slow, rises on every clean take, holds after "almost" (the one verdict), loops the error bar after a miss', () => {
    let s = initPlan(demoPiece(), { target: 100 }, '2026-11-08');
    let t = nextTask(s)!;
    // the start share (55 %) under the 8th line's musical floor (2 notes a second = ♩60)
    expect([t.from, t.to, t.tempo]).toEqual([0, 3, 60]);
    // SPEC-CLIMB-SYNC §9.2b (2026-12-06): the climb is tempoStep's (stepCap × the margin's quality), the drops the one
    // rule's (one / two of tempoRule's drops, whole ♩, at least 1 ♩) — no fixed 5 / 3 / 7 / 10 % of the piece's own
    const down = (x: number, g: 'one' | 'two') => Math.max(floorOf(s, { from: 0, to: 3 }), Math.min(x - 1, missBpm(x, s.npb ?? 2, { grade: g })));
    s = recordRep(s, t, { acc: 1, timingOk: true }, new Date()).state;
    t = nextTask(s)!;
    expect(t.tempo).toBeGreaterThanOrEqual(63); // one clean take is enough to rise (FIXES 2026-12-02 item 1); a perfect one at least the old step
    const up = t.tempo;
    // AUDIT-UNIFY §2 (2026-12-07): 90 % right is "almost" — the one tempo rule holds it (was a one-mark ease)
    const near = recordRep(s, t, { acc: 0.9, timingOk: true, errorBar: 2 }, new Date());
    expect(near.events).toContainEqual({ k: 'hold', chunk: 'c0', tempo: up });
    s = near.state;
    t = nextTask(s)!;
    expect(t.tempo).toBe(up);
    const eased = up;
    const r = recordRep(s, t, { acc: 0.8, timingOk: true, errorBar: 2 }, new Date());
    expect(r.events).toContainEqual({ k: 'stepBack', chunk: 'c0', bar: 2, tempo: down(eased, 'two') });
    const loop = nextTask(r.state)!;
    expect([loop.kind, loop.from, loop.to, loop.tempo]).toEqual(['loop', 1, 2, down(eased, 'two')]);
    const done = recordRep(r.state, loop, { acc: 1, timingOk: true }, new Date());
    expect(done.events).toContainEqual({ k: 'loopDone', chunk: 'c0' }); // one clean take of the bar is enough
    expect(nextTask(done.state)!.kind).toBe('chunk');
    expect(nextTask(done.state)!.tempo).toBe(down(eased, 'one'));
  });

  it('a simulated player who improves with practice learns the whole piece, and the plan joins chunks on the way', () => {
    const p = demoPiece();
    let s: PlanState = initPlan(p, { target: 100 }, 'd0');
    // Skill per bar: the tempo the player can play cleanly; it grows with each rep on that bar.
    const skill: number[] = p.bars.map((_, i) => (i === 8 || i === 9 ? 35 : 60));
    const seen = new Set<string>();
    let day = 0;
    let reps = 0;
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    while (!s.done && reps < 6000) {
      if (reps % 120 === 119) s = startDay(s, `d${++day}`);
      const t = nextTask(s)!;
      let worst = t.from;
      let ok = true;
      for (let b = t.from; b <= t.to; b++) {
        if (skill[b] < t.tempo * (0.97 + 0.06 * rnd())) {
          ok = false;
          worst = b;
        }
        skill[b] = Math.min(130, skill[b] + 0.35);
      }
      const r = recordRep(s, t, { acc: ok ? 1 : 0.88, timingOk: ok, errorBar: worst }, new Date());
      for (const e of r.events) seen.add(e.k);
      s = r.state;
      reps++;
    }
    expect(s.done).toBe(true);
    expect(planProgress(s, p.bars.length)).toBe(1);
    for (const k of ['stepUp', 'stepBack', 'newChunk', 'seam', 'join', 'rotate', 'fullRun', 'pieceDone']) expect(seen.has(k), k).toBe(true);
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

import { troubleBars } from '../src/engine/piece/coach';
describe('trouble bars (0.49)', () => {
  it('a bar that fails on two days opens the next day as a drill, and retires after two clean takes', () => {
    const p = demoPiece();
    let s = initPlan(p, { target: 100 }, 'd1');
    const t = nextTask(s)!;
    s = recordRep(s, t, { acc: 0.9, timingOk: true, errorBar: 2 }, new Date()).state;
    s = startDay(s, 'd2');
    s = recordRep(s, nextTask(s)!, { acc: 0.85, timingOk: true, errorBar: 2 }, new Date()).state;
    expect(troubleBars(s)).toEqual([2]);
    s = startDay(s, 'd3');
    // warm-ups first, then the trouble bar
    while (s.warm.length) s = recordRep(s, nextTask(s)!, { acc: 1, timingOk: true }, new Date()).state;
    const tt = nextTask(s)!;
    expect([tt.kind, tt.to]).toEqual(['trouble', 2]);
    s = recordRep(s, tt, { acc: 1, timingOk: true }, new Date()).state;
    s = recordRep(s, nextTask(s)!, { acc: 1, timingOk: true }, new Date()).state;
    expect(nextTask(s)!.kind).not.toBe('trouble');
  });
});

// 2026-12-07 (the Minuet in G over MIDI: mistakes piled in bars 23–24, and twice the coach sent him back to the whole
// joined block a mark slower). One rule for every multi-chunk task: where the errors sat decides the work.
describe('the concentration rule: a multi-chunk take works the chunk the errors sat in', () => {
  const minuet = parseMusicXml(readFileSync('src/content/library/minuet-g-anh114.musicxml', 'utf8'));
  const day = new Date('2026-12-07T07:00:00Z');
  /** Chunks c0–c5 (bars 1–24 by index 0–23) learned, their seams passed, the joined block 0–23 open at ♩ 80. */
  const blockPlan = (): PlanState => {
    const s = initPlan(minuet, { target: 112 }, 'd1');
    for (const c of s.chunks) if (c.to <= 23) Object.assign(c, { status: 'open', tempo: 80, best: 80, cleans: 3 });
    for (let k = 1; k <= 5; k++) s.chunks.push({ id: `sc${k - 1}-c${k}`, kind: 'seam', from: 4 * k - 1, to: 4 * k, tempo: 80, status: 'done', recent: [], fails: 0, downs: 0, best: 80 });
    s.chunks.push({ id: 'j0-23', kind: 'join', from: 0, to: 23, tempo: 80, status: 'open', recent: [], fails: 0, downs: 0, best: 76 });
    s.cursor = 'j0-23';
    return s;
  };
  const notesIn = (from: number, to: number) => {
    const n: Record<number, number> = {};
    for (let b = from; b <= to; b++) n[b] = minuet.notes.filter((x) => x.bar === b).length;
    return n;
  };
  /** A take of bars from…to with these errors per bar (accuracy from them). */
  const take = (from: number, to: number, errs: Record<number, number>, o: Partial<RepResult> = {}): RepResult => {
    const barNotes = notesIn(from, to);
    const total = Object.values(barNotes).reduce((a, b) => a + b, 0);
    const bad = Object.values(errs).reduce((a, b) => a + b, 0);
    const worst = Object.entries(errs).sort((a, b) => b[1] - a[1])[0];
    return { acc: (total - bad) / total, timingOk: true, barNotes, barErrors: errs, errorBar: worst ? Number(worst[0]) : null, ...o };
  };

  it('a 93 % take of bars 1–24 with the errors in bars 23–24 → bar 23 alone or bars 21–24, never an ease of the block', () => {
    const s = blockPlan();
    const t = nextTask(s)!;
    expect(t).toMatchObject({ chunk: 'j0-23', kind: 'join', from: 0, to: 23 });
    // printed bars 23–24 = indexes 22–23
    const r = recordRep(s, t, take(0, 23, { 22: 6, 23: 4 }), day);
    expect(r.state.log.at(-1)!.acc).toBeCloseTo(0.933, 2);
    expect(r.events.some((e) => e.k === 'ease' && e.chunk === 'j0-23')).toBe(false);
    expect(r.events).toContainEqual(expect.objectContaining({ k: 'focus', chunk: 'c5', block: 'j0-23', from: 20, to: 23 }));
    const n = nextTask(r.state)!;
    const loopOrFocus = (n.kind === 'loop' && n.to === 22) || (n.chunk === 'c5' && n.from === 20 && n.to === 23);
    expect(loopOrFocus, JSON.stringify(n)).toBe(true);
    // SPEC-CLIMB-SYNC §9: the block itself never more than one mark slower
    expect(r.state.chunks.find((c) => c.id === 'j0-23')!.tempo).toBe(Math.max(30, Math.min(79, missBpm(80, r.state.npb ?? 2, { grade: 'one' }))));
  });

  it('the same accuracy spread over the block is "almost": the tempo holds (the one verdict)', () => {
    const s = blockPlan();
    const r = recordRep(s, nextTask(s)!, take(0, 23, { 1: 1, 3: 1, 5: 1, 7: 1, 9: 1, 11: 1, 13: 1, 15: 1, 17: 1, 19: 1 }), day);
    expect(r.state.log.at(-1)!.acc).toBeCloseTo(0.933, 2);
    expect(r.events[0]).toMatchObject({ k: 'hold', chunk: 'j0-23' });
    expect(r.state.focus ?? null).toBeNull();
    expect(nextTask(r.state)!.chunk).toBe('j0-23');
  });

  it('"nearly" is the worst chunk’s accuracy: a 93 % block with one chunk at 70 % is no near miss', () => {
    const s = blockPlan();
    // spread so that no one bar / pair holds 60 %, but chunk c5 does
    const r = recordRep(s, nextTask(s)!, take(0, 23, { 20: 3, 21: 2, 22: 2, 23: 1, 2: 1, 9: 1 }), day);
    expect(r.events.some((e) => e.k === 'ease')).toBe(false);
    expect(r.events).toContainEqual(expect.objectContaining({ k: 'focus', chunk: 'c5' }));
  });

  it('a clean 96 % block with every error in bar 23: the bar is trouble and its focus is queued (not only a step up)', () => {
    const s = blockPlan();
    const r = recordRep(s, nextTask(s)!, take(0, 23, { 22: 6 }), day);
    expect(r.state.log.at(-1)!.clean).toBe(true);
    expect(r.events.some((e) => e.k === 'stepUp')).toBe(true);
    expect(r.state.trouble?.[22]?.fails).toBe(1);
    expect(r.state.trouble?.[22]?.days).toEqual(['d1']);
    expect(r.events).toContainEqual(expect.objectContaining({ k: 'focus', chunk: 'c5', clean: true }));
    expect(nextTask(r.state)!).toMatchObject({ kind: 'loop', to: 22 });
  });

  it('a failed warm-up of the block with the errors in one chunk queues that chunk’s focus', () => {
    const s = { ...blockPlan(), warm: ['j0-23', 'c0'] };
    const w = nextTask(s)!;
    expect(w).toMatchObject({ kind: 'warm', chunk: 'j0-23' });
    const r = recordRep(s, w, take(0, 23, { 21: 4, 22: 4, 23: 2 }), day);
    expect(r.state.focus).toMatchObject({ block: 'j0-23', chunk: 'c5', stage: 'chunk' });
    // the other warm-up first, then the focus
    expect(nextTask(r.state)!).toMatchObject({ kind: 'warm', chunk: 'c0' });
    const r2 = recordRep(r.state, nextTask(r.state)!, { acc: 1, timingOk: true }, day);
    expect(nextTask(r2.state)!).toMatchObject({ chunk: 'c5', from: 20, to: 23 });
  });

  it('after the focus is clean: its seam, then the block again at the lower tempo (work the section, then reconnect)', () => {
    let s = blockPlan();
    // bars 22–23 (index 21–22) hold the errors: a pair, not one bar
    let r = recordRep(s, nextTask(s)!, take(0, 23, { 21: 4, 22: 4, 23: 2 }), day);
    s = r.state;
    const f = nextTask(s)!;
    expect(f).toMatchObject({ chunk: 'c5', kind: 'chunk', from: 20, to: 23 });
    expect(f.tempo).toBeLessThan(80);
    r = recordRep(s, f, { acc: 1, timingOk: true }, day);
    expect(r.events).toContainEqual({ k: 'seam', chunk: 'sc4-c5' });
    s = r.state;
    const seam = nextTask(s)!;
    expect(seam).toMatchObject({ chunk: 'sc4-c5', kind: 'seam', from: 19, to: 20 });
    r = recordRep(s, seam, { acc: 1, timingOk: true }, day);
    expect(r.events).toContainEqual(expect.objectContaining({ k: 'reconnect', chunk: 'j0-23' }));
    const back = nextTask(r.state)!;
    expect(back).toMatchObject({ chunk: 'j0-23', kind: 'join', from: 0, to: 23 });
    expect(back.tempo).toBeLessThan(80);
    expect(r.state.focus).toBeNull();
  });

  it('a focus never grinds: FOCUS_TAKES misses on a stage move on, each a mark slower', () => {
    let s = blockPlan();
    s = recordRep(s, nextTask(s)!, take(0, 23, { 21: 4, 22: 4, 23: 2 }), day).state;
    let prev = Infinity;
    for (let i = 0; i < FOCUS_TAKES; i++) {
      const t = nextTask(s)!;
      if (t.kind === 'loop') {
        s = recordRep(s, t, { acc: 1, timingOk: true }, day).state;
        continue;
      }
      expect(t.chunk).toBe('c5');
      expect(t.tempo).toBeLessThan(prev);
      prev = t.tempo;
      // (a miss: under the piece's "almost"; an "almost" holds the focus tempo, tested below)
      s = recordRep(s, t, { acc: 0.85, timingOk: true, errorBar: null }, day).state;
    }
    expect(s.focus?.stage).toBe('seam');
  });

  it('sweep: every multi-chunk task kind (join, whole run, warm-up of a block) uses the rule; one-chunk drills never do', () => {
    const s = blockPlan();
    const conc = take(0, 23, { 22: 6, 23: 4 });
    const multi: Task[] = [
      { chunk: 'j0-23', kind: 'join', from: 0, to: 23, tempo: 80 },
      { chunk: 'j0-23', kind: 'warm', from: 0, to: 23, tempo: 76 },
    ];
    for (const t of multi) {
      expect(partsOf(s, t, conc), t.kind).not.toBeNull();
      const r = recordRep(t.kind === 'warm' ? { ...s, warm: ['j0-23'] } : s, t, conc, day);
      expect(r.events.some((e) => e.k === 'focus'), t.kind).toBe(true);
      expect(r.events.some((e) => e.k === 'ease'), t.kind).toBe(false);
    }
    // the whole piece run (a join over every bar) too
    const whole = blockPlan();
    for (const c of whole.chunks) if (c.kind === 'chunk') Object.assign(c, { status: 'open', tempo: 80, best: 80 });
    whole.chunks.push({ id: 'j0-63', kind: 'join', from: 0, to: 63, tempo: 80, status: 'open', recent: [], fails: 0, downs: 0, best: 76 });
    whole.cursor = 'j0-63';
    const wt = nextTask(whole)!;
    const wr = recordRep(whole, wt, take(0, 63, { 38: 5, 39: 3 }), day);
    expect(wr.events).toContainEqual(expect.objectContaining({ k: 'focus', chunk: 'c9', block: 'j0-63' }));
    // one-chunk tasks: a chunk, a spot, a seam, a loop, a trouble bar, a burst — the rule does not apply
    for (const kind of ['chunk', 'spot', 'seam', 'loop', 'trouble', 'burst', 'review'] as const) {
      const t: Task = { chunk: 'c5', kind, from: kind === 'seam' ? 19 : 20, to: kind === 'seam' ? 20 : 23, tempo: 80 };
      expect(partsOf(s, t, take(t.from, t.to, { 22: 3 })), kind).toBeNull();
    }
  });

  it('warm-ups: a joined block already done drops out of the list', () => {
    const s = blockPlan();
    s.chunks.push({ id: 'j0-11', kind: 'join', from: 0, to: 11, tempo: 80, status: 'done', recent: [], fails: 0, downs: 0, best: 80 });
    const d2 = startDay(s, 'd2');
    expect(d2.warm).not.toContain('j0-11');
    expect(d2.warm).toContain('j0-23');
  });
});
