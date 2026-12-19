// SPEC-SING-YOUR-LINE (owner-approved 2026-12-18): the rules of Sing Your Line — the level table, the anti-degenerate
// rules on the sung line (D1–D9), the voice-to-line step, the played line graded against the SUNG line (names, then
// contour, rhythm and register by level), the MIDI gate (O5), the Together gate (bleed self-test + runtime void), the
// retries, the ladder record, and that the game never moves the Path or a level.
import { describe, expect, it } from 'vitest';
import {
  afterRetry,
  bleedVerdict,
  BLEED_NOTES,
  checkLine,
  gradeTogether,
  lapChart,
  levelKeys,
  lineFromFrames,
  lineHash,
  midiKeyboardOn,
  referenceLine,
  runClears,
  singlineGate,
  singPhaseVoid,
  SL_TABLE,
  slResult,
  stageBpm,
  togetherOpen,
  verdictLine,
  verdictOf,
  type LineCtx,
  type PlayedNote,
  type SLNote,
} from '../src/engine/singLine';
import { clampLevel, newBSave, isBGame, B_GAMES } from '../src/engine/beginnerRun';
import { clearsRun, gameXp, ladderAfterRun, ladderOpen, ladderTier, rungOpen, tierFactor, tierSpec } from '../src/engine/gameTiers';
import { gameEvents } from '../src/engine/gameRating';
import { GAME_STEPS } from '../src/engine/path';
import { WORKOUT_GAMES } from '../src/engine/workout2';
import { BONUS_GAMES } from '../src/engine/pathBonus';
import { COURSE_GAMES } from '../src/ui/courseRows';
import { applyGameRun, emptyProgress } from '../src/storage/progress';
import { segmentNotes } from '../src/engine/memory';
import { midiToHz } from '../src/engine/pitch';
import type { SungFrame } from '../src/engine/sing';
import type { CourseId } from '../src/engine/courses';

const BEAT = 1; // 60 bpm: one beat a second keeps onsets readable
const note = (midi: number, beat: number, amb?: number): SLNote => ({ midi, pcs: amb === undefined ? [midi % 12] : [midi % 12, amb % 12], ambiguous: amb !== undefined, t: beat * BEAT, end: beat * BEAT + 0.5 });
const line = (...ms: number[]): SLNote[] => ms.map((m, i) => note(m, i));
const ctx = (level: number, o: Partial<LineCtx> = {}): LineCtx => ({ level, key: 0, minor: false, chart: lapChart(level, 0, 0).chart, beat: BEAT, recent: [], ...o });
const C4 = 60;

describe('the level table (§4.1)', () => {
  it('nine levels: the line grows (3 notes → 2 bars → 4 bars) and the tempo rises', () => {
    expect(SL_TABLE.map((l) => l.level)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    expect(SL_TABLE[0].minNotes).toBe(3);
    expect(SL_TABLE[0].maxNotes).toBe(3);
    expect(SL_TABLE.map((l) => l.bars)).toEqual([1, 1, 2, 2, 2, 2, 4, 4, 4]);
    for (let i = 1; i < 9; i++) {
      expect(SL_TABLE[i].bpm[0]).toBeGreaterThan(SL_TABLE[i - 1].bpm[0]);
      expect(SL_TABLE[i].maxNotes).toBeGreaterThanOrEqual(SL_TABLE[i - 1].maxNotes);
    }
    expect(SL_TABLE.map((l) => l.match)).toEqual(['names', 'names', 'names', 'contour', 'loose', 'tight', 'tight', 'register', 'register']);
  });
  it('the backdrop is a rule (drone, one chord, ii–V–I, blues), never a melody; the key set is K_I of the level', () => {
    expect(lapChart(0, 0, 1).backdrop).toBe('drone');
    expect(lapChart(3, 0, 1).chart.map((c) => c.q)).toEqual(['m7', '7', 'maj7']);
    expect(lapChart(6, 0, 1).backdrop).toBe('blues');
    for (let l = 0; l < 9; l++) expect(lapChart(l, 2, 5).chart.reduce((a, c) => a + c.beats, 0)).toBe(4 * SL_TABLE[l].bars);
    expect(levelKeys(0)).toEqual([0]);
    expect(levelKeys(8).length).toBe(12);
  });
  it('stage c climbs from the start tempo to the target; b stays at the start', () => {
    expect(stageBpm(3, 'b', 5)).toBe(72);
    expect(stageBpm(3, 'c', 2)).toBe(80);
    expect(stageBpm(3, 'c', 99)).toBe(92);
  });
  it('the run frame takes levels 0–8 for the ladder game, 1–6 for the beginner games (byte for byte)', () => {
    expect(clampLevel(0, 'singline')).toBe(0);
    expect(clampLevel(9, 'singline')).toBe(8);
    expect(clampLevel(0)).toBe(1);
    expect(clampLevel(7, 'staffrunner')).toBe(6);
    expect(newBSave('singline', 1, 0, 'midi', undefined, 'b')).toMatchObject({ level: 0, stage: 'b' });
    expect(isBGame('singline')).toBe(true);
    expect(B_GAMES).not.toContain('singline');
  });
});

describe('the anti-degenerate rules on the sung line (§4.2)', () => {
  it('a good line passes at L0 (3 notes, degrees 1–5, one turn)', () => {
    expect(checkLine(line(C4, 64, 62), ctx(0))).toBeNull();
  });
  it('no voice heard, too many unclear notes', () => {
    expect(checkLine([], ctx(0))?.cause).toBe('voice');
    expect(checkLine([note(60, 0, 61), note(64, 1, 65), note(62, 2)], ctx(0))?.cause).toBe('unclear');
  });
  it('D1: too short / too long', () => {
    expect(checkLine(line(60, 64), ctx(0))).toMatchObject({ cause: 'd1.short', n: 2, m: 3 });
    expect(checkLine(line(60, 64, 62, 60), ctx(0))).toMatchObject({ cause: 'd1.long', n: 1 });
  });
  it('D2: distinct notes', () => {
    expect(checkLine(line(60, 60, 60), ctx(0))?.cause).toBe('d2');
    expect(checkLine(line(60, 64, 60, 64), ctx(1))).toMatchObject({ cause: 'd2', n: 2, m: 3 });
  });
  it('D3: one note 4 times in a row', () => {
    expect(checkLine(line(60, 64, 64, 64, 64, 62, 67), ctx(2))).toMatchObject({ cause: 'd3', n: 4 });
  });
  it('D4: the line only goes up / down; more turns from L3', () => {
    expect(checkLine(line(60, 62, 64), ctx(0))?.cause).toBe('d4.up');
    expect(checkLine(line(64, 62, 60), ctx(0))?.cause).toBe('d4.down');
    expect(checkLine(line(60, 62, 64, 67, 69, 67, 65), ctx(3))).toMatchObject({ cause: 'd4.more', n: 2 });
  });
  it('D5: a note outside the set (degree 6 at L0; a chromatic note at L1)', () => {
    expect(checkLine(line(60, 69, 64), ctx(0))).toMatchObject({ cause: 'd5', k: 2 });
    expect(checkLine(line(60, 64, 63, 62, 65), ctx(1))).toMatchObject({ cause: 'd5', k: 3 });
    // an ambiguous note counts when either neighbour is in the set
    expect(checkLine([note(60, 0), note(64, 1), note(66, 2, 65), note(62, 3), note(67, 4)], ctx(1))).toBeNull();
  });
  it('D6: the required interval or device of the level', () => {
    expect(checkLine(line(60, 62, 64, 62, 60), ctx(1))?.cause).toBe('d6.third');
    expect(checkLine(line(60, 62, 64, 65, 64, 62, 60), ctx(2))?.cause).toBe('d6.fourth');
    expect(checkLine(line(60, 62, 64, 62, 60, 67, 64), ctx(2))).toBeNull();
  });
  it('D6 at L4: one chromatic approach note into a chord tone', () => {
    // ii–V | I in C: Dm7 (beats 0–1), G7 (2–3), Cmaj7 (4–7)
    const chart = [{ root: 2, q: 'm7' as const, beats: 2 }, { root: 7, q: '7' as const, beats: 2 }, { root: 0, q: 'maj7' as const, beats: 4 }];
    const plain = line(62, 65, 67, 65, 71, 72, 67, 64);
    expect(checkLine(plain, ctx(4, { chart }))?.cause).toBe('d6.approach');
    const withApproach = line(62, 65, 67, 65, 71, 72, 63, 64);
    expect(checkLine(withApproach, ctx(4, { chart }))).toBeNull();
  });
  it('D7 (L5+): the line ends on a chord tone of the last chord', () => {
    const chart = [{ root: 2, q: 'm7' as const, beats: 2 }, { root: 7, q: '7' as const, beats: 2 }, { root: 0, q: 'maj7' as const, beats: 4 }];
    const ends62 = [...line(62, 65, 67, 65, 71, 72, 63, 64), note(62, 8)];
    expect(checkLine(ends62.slice(0, 8), ctx(5, { chart }))).toBeNull();
    expect(checkLine(ends62, ctx(5, { chart }))).toMatchObject({ cause: 'd7' });
  });
  it('D8: the same line as one of the last 5 (transposition-invariant: degrees + rhythm)', () => {
    const a = line(60, 64, 62);
    const hC = lineHash(a, 0, BEAT, 1);
    expect(checkLine(a, ctx(0, { recent: [hC] }))?.cause).toBe('d8');
    // the same shape in G is the same hash
    expect(lineHash(line(67, 71, 69), 7, BEAT, 1)).toBe(hC);
    expect(checkLine(a, ctx(0, { recent: [hC, 'x', 'y', 'z', 'w', 'v'] }))).toBeNull();
  });
  it('D9 (L0–L3): span cap; from L4 the voice range', () => {
    expect(checkLine(line(60, 64, 55), ctx(0, { recent: [] }))?.cause).not.toBe(null);
    expect(checkLine(line(55, 67, 64, 62, 60, 62), ctx(2))).toBeNull();
    expect(checkLine(line(55, 69, 67, 64, 62, 60), ctx(2))).toMatchObject({ cause: 'd9', n: 12 });
  });
});

/** Frames for a sung line: plateaus of `sec` s per note (with a short gap), `cents` off, an optional drift. */
function frames(midis: number[], o: { cents?: number; drift?: number; sec?: number; gap?: number; fps?: number } = {}): SungFrame[] {
  const out: SungFrame[] = [];
  const fps = o.fps ?? 50;
  const sec = o.sec ?? 0.5;
  const gap = o.gap ?? 0.08;
  let t = 0;
  midis.forEach((m, i) => {
    const c = (o.cents ?? 0) + ((o.drift ?? 0) * i) / Math.max(1, midis.length - 1);
    for (let k = 0; k < sec * fps; k++) {
      out.push({ t, hz: midiToHz(m + c / 100), confidence: 0.95, rms: 0.05 });
      t += 1 / fps;
    }
    for (let k = 0; k < gap * fps; k++) {
      out.push({ t, hz: null, confidence: 0, rms: 0.001 });
      t += 1 / fps;
    }
  });
  return out;
}

describe('voice to line (§6.2)', () => {
  it('names by the nearest semitone after the take\'s own tuning; onsets as sung', () => {
    const l = lineFromFrames(frames([60, 64, 62], { cents: 35 }), 0);
    expect(l.map((x) => x.midi)).toEqual([60, 64, 62]);
    expect(l[0].t).toBeCloseTo(0, 1);
  });
  it('a line drifting flat by 80 ¢ keeps its names (sliding median)', () => {
    const l = lineFromFrames(frames([60, 62, 64, 65, 67, 65], { drift: -80 }), 0);
    expect(l.map((x) => x.midi)).toEqual([60, 62, 64, 65, 67, 65]);
  });
  it('a note sung half-way between two keeps both names (ambiguous)', () => {
    const fr = frames([60, 64, 62]);
    // the middle note 50 ¢ sharp while the others are in tune
    const mid = fr.map((f) => (f.hz && f.t > 0.55 && f.t < 1.1 ? { ...f, hz: midiToHz(64.5) } : f));
    const l = lineFromFrames(mid, 0);
    expect(l[1].ambiguous).toBe(true);
    expect(l[1].pcs.sort()).toEqual([4, 5]);
  });
  it('"da-da-da" on one pitch is three notes with the re-attack split (and one without it)', () => {
    const fr: SungFrame[] = [];
    let t = 0;
    for (let n = 0; n < 3; n++)
      for (let k = 0; k < 25; k++) {
        fr.push({ t, hz: midiToHz(62), confidence: 0.95, rms: k < 3 ? 0.005 : 0.06 });
        t += 0.02;
      }
    expect(segmentNotes(fr).length).toBe(1);
    expect(segmentNotes(fr, { splitOnAttack: true }).length).toBe(3);
  });
});

const play = (...xs: [number, number][]): PlayedNote[] => xs.map(([midi, beat]) => ({ midi, ms: beat * 1000 }));

describe('the played line graded against the sung line (§6.3)', () => {
  it('L0–L2: note names in order, any octave; a wrong name is wrong; ≥ 75 % passes', () => {
    const sung = line(60, 64, 62, 65);
    const v = verdictOf(1, 'b', sung, play([48, 0], [52, 1], [50, 2], [53, 3]), 60);
    expect(v.marks).toEqual(['hit', 'hit', 'hit', 'hit']);
    expect(v.outcome.clean).toBe(true);
    const w = verdictOf(1, 'b', sung, play([60, 0], [64, 1], [61, 2], [65, 3]), 60);
    expect(w.marks).toEqual(['hit', 'hit', 'wrong', 'hit']);
    expect(w.outcome.pass).toBe(true);
    expect(verdictLine(sung, w)).toMatchObject({ key: 'note', k: 3, a: 62, b: 61 });
  });
  it('the reference is what was SUNG, never a fixed answer: a "wrong" sung note is still the target', () => {
    // the learner sang F♯ in C: playing F♯ is right
    const sung = line(60, 66, 64);
    expect(verdictOf(0, 'b', sung, play([60, 0], [66, 1], [64, 2]), 60).outcome.clean).toBe(true);
    expect(verdictOf(0, 'b', sung, play([60, 0], [65, 1], [64, 2]), 60).marks[1]).toBe('wrong');
  });
  it('an ambiguous sung note accepts either neighbour', () => {
    const sung = [note(60, 0), note(64, 1, 65), note(62, 2)];
    expect(verdictOf(0, 'b', sung, play([60, 0], [65, 1], [62, 2]), 60).outcome.clean).toBe(true);
    expect(verdictOf(0, 'b', sung, play([60, 0], [64, 1], [62, 2]), 60).outcome.clean).toBe(true);
  });
  it('an extra played note is wrong and breaks a clean lap', () => {
    const sung = line(60, 64, 62);
    const v = verdictOf(0, 'b', sung, play([60, 0], [64, 1], [67, 1.5], [62, 2]), 60);
    expect(v.marks).toEqual(['hit', 'hit', 'hit']);
    expect(v.extra.length).toBe(1);
    expect(v.outcome.clean).toBe(false);
  });
  it('stage a ignores rhythm at every level (free time)', () => {
    const sung = line(62, 65, 67, 71, 72, 67, 63, 64);
    const slow = sung.map((n, i) => [n.midi, i * 2.7] as [number, number]);
    expect(verdictOf(5, 'a', sung, play(...slow), 60).outcome.pass).toBe(true);
  });
  it('from L3: the contour — every move in the sung direction (an octave jump the other way is wrong)', () => {
    const sung = line(60, 64, 67, 65, 62, 64);
    const ok = verdictOf(3, 'b', sung, play([60, 0], [64, 1], [67, 2], [65, 3], [62, 4], [64, 5]), 60);
    expect(ok.outcome.clean).toBe(true);
    const bad = verdictOf(3, 'b', sung, play([60, 0], [64, 1], [55, 2], [65, 3], [62, 4], [64, 5]), 60);
    expect(bad.why[2]).toBe('contour');
    expect(verdictLine(sung, bad)).toMatchObject({ key: 'contour', k: 3 });
  });
  it('from L4: the rhythm against the click (loose ⅓ beat at L4); a late note is missed', () => {
    const sung = line(62, 65, 67, 71, 72, 67, 63, 64);
    const onTime = sung.map((n, i) => [n.midi, i + 0.05] as [number, number]);
    expect(verdictOf(4, 'b', sung, play(...onTime), 60).outcome.clean).toBe(true);
    const late = onTime.map(([m, b], i) => [m, i === 3 ? b + 0.6 : b] as [number, number]);
    const v = verdictOf(4, 'b', sung, play(...late), 60);
    expect(v.marks[3]).not.toBe('hit');
  });
  it('L7–L8: one octave shift for the whole line, then exact pitches (Q7: a lone octave flip is register-free)', () => {
    const sung = line(60, 64, 67, 71, 69, 65, 62, 64, 60, 62, 64, 67);
    const down = sung.map((n, i) => [n.midi - 12, i] as [number, number]);
    expect(verdictOf(7, 'b', sung, play(...down), 60).outcome.clean).toBe(true);
    const oneOff = down.map(([m, b], i) => [i === 3 ? m + 12 : m, b] as [number, number]);
    expect(verdictOf(7, 'b', sung, play(...oneOff), 60).why[3]).toBe('register');
    // the tracker put sung note 3 an octave up (a jump of ≥ 10 there and back): either octave counts
    const flip = sung.map((n, i) => (i === 4 ? { ...n, midi: n.midi + 12 } : n));
    const fv = verdictOf(7, 'b', flip, play(...sung.map((n, i) => [n.midi, i] as [number, number])), 60);
    expect(fv.marks[4]).toBe('hit');
    expect(fv.outcome.clean).toBe(true);
  });
});

describe('the MIDI gate (O5) and the sing phase', () => {
  it('the whole game opens only with a MIDI keyboard that sent a note; never a drum kit; then the mic', () => {
    expect(midiKeyboardOn({ devices: [], touched: false })).toBe(false);
    expect(midiKeyboardOn({ devices: ['ES920'], touched: false })).toBe(false);
    expect(midiKeyboardOn({ devices: ['ES920'], touched: true })).toBe(true);
    expect(midiKeyboardOn({ devices: ['TD-17'], touched: true, kit: true })).toBe(false);
    expect(singlineGate({ midi: false, mic: 'ok' })).toBe('needs-midi');
    expect(singlineGate({ midi: false, mic: 'denied' })).toBe('needs-midi');
    expect(singlineGate({ midi: true, mic: 'denied' })).toBe('needs-mic');
    expect(singlineGate({ midi: true, mic: 'unknown' })).toBe('open');
  });
  it('a key or the pedal in the sing phase voids the round; held at the start too', () => {
    expect(singPhaseVoid({ keys: 0, pedal: false }, [])).toBeNull();
    expect(singPhaseVoid({ keys: 0, pedal: false }, [{ kind: 'on' }])?.cause).toBe('keys');
    expect(singPhaseVoid({ keys: 0, pedal: false }, [{ kind: 'cc64', value: 30 }])).toBeNull();
    expect(singPhaseVoid({ keys: 0, pedal: false }, [{ kind: 'cc64', value: 100 }])?.cause).toBe('keys');
    expect(singPhaseVoid({ keys: 1, pedal: false }, [])?.cause).toBe('held');
    expect(singPhaseVoid({ keys: 0, pedal: true }, [])?.cause).toBe('held');
  });
  it('retries: 3 in a row in a lap pause once; 6 in a run end it, uncounted, never a fail', () => {
    let s = { inLap: 0, inRun: 0 };
    const seq: string[] = [];
    for (let i = 0; i < 6; i++) {
      const r = afterRetry(s);
      seq.push(r.next);
      s = r.state;
    }
    expect(seq).toEqual(['retry', 'retry', 'pause', 'retry', 'retry', 'stop']);
    const r = slResult({ level: 2, stage: 'b', hits: 20, total: 20, laps: 3, passed: 3, bpm: 66, line: 8, retries: 6, stopped: true });
    expect(runClears(r)).toBe(false);
    expect(clearsRun('singline', ladderTier(2), r.score, r.detail)).toBe(false);
  });
});

describe('Together: the bleed self-test and the voice against the hands (§5.2)', () => {
  const bleedNotes = BLEED_NOTES.map((midi, i) => ({ midi, on: i, off: i + 0.8 }));
  it('the route bleeds when the mic reads back any 1 of the 3 loud notes', () => {
    const quiet: SungFrame[] = [];
    for (let t = 0; t < 3; t += 0.02) quiet.push({ t, hz: null, confidence: 0, rms: 0.001 });
    expect(bleedVerdict(quiet, bleedNotes).bleeds).toBe(false);
    const leak = quiet.map((f) => (f.t > 1.1 && f.t < 1.6 ? { ...f, hz: midiToHz(64), confidence: 0.9, rms: 0.02 } : f));
    const v = bleedVerdict(leak, bleedNotes);
    expect(v.heard).toEqual([false, true, false]);
    expect(v.bleeds).toBe(true);
  });
  it('Together opens only after stage c and a clean bleed test this run', () => {
    expect(togetherOpen(false, { bleeds: false })).toBe(false);
    expect(togetherOpen(true, null)).toBe(false);
    expect(togetherOpen(true, { bleeds: true })).toBe(false);
    expect(togetherOpen(true, { bleeds: false })).toBe(true);
  });
  it('the reference line is the highest note of each onset (a left hand below is not sung)', () => {
    expect(referenceLine([{ midi: 48, ms: 0 }, { midi: 64, ms: 20 }, { midi: 67, ms: 500 }]).map((p) => p.midi)).toEqual([64, 67]);
  });
  it('no voice at all is void ("No voice heard"), never a pass; a voice that follows the hands passes at 75 %', () => {
    const played = play([60, 0], [64, 1], [62, 2], [65, 3]);
    const silent: SungFrame[] = [];
    for (let t = 0; t < 4; t += 0.02) silent.push({ t, hz: null, confidence: 0, rms: 0.001 });
    const g0 = gradeTogether(silent, played, 0, 60);
    expect(g0.void).toBe(true);
    expect(g0.pass).toBe(false);
    const voice: SungFrame[] = [];
    for (let t = 0; t < 4; t += 0.02) {
      const i = Math.floor(t);
      // a hum an octave below, steady (no decay)
      voice.push({ t, hz: midiToHz(played[i].midi - 12), confidence: 0.95, rms: 0.05 });
    }
    const g = gradeTogether(voice, played, 0, 60);
    expect(g.void).toBe(false);
    expect(g.sung).toBe(4);
    expect(g.pass).toBe(true);
  });
  it('frames that only decay from each note-on (the piano, not a voice) make the lap void', () => {
    const played = play([60, 0], [64, 1], [62, 2], [65, 3]);
    const piano: SungFrame[] = [];
    for (let t = 0; t < 4; t += 0.02) {
      const i = Math.floor(t);
      piano.push({ t, hz: midiToHz(played[i].midi), confidence: 0.95, rms: 0.08 * Math.exp(-(t - i) * 4) });
    }
    expect(gradeTogether(piano, played, 0, 60).void).toBe(true);
  });
});

describe('the ladder record, XP, and no Path or level move (§7.1)', () => {
  it('a rung clears with 2 of its last 3 runs; c opens the next level at a; one level above may be picked', () => {
    let st = ladderAfterRun(undefined, 0, 'a', true, 3).state;
    expect(st.cleared).toEqual([]);
    st = ladderAfterRun(st, 0, 'a', true, 3).state;
    expect(st.cleared).toEqual(['0a']);
    expect(ladderOpen(st, 0)).toMatchObject({ level: 0, stage: 'b', max: 1 });
    expect(rungOpen(st, 0, 0, 'b')).toBe(true);
    expect(rungOpen(st, 0, 0, 'c')).toBe(false);
    for (const s of ['b', 'c'] as const) for (let i = 0; i < 2; i++) st = ladderAfterRun(st, 0, s, true, 3).state;
    expect(ladderOpen(st, 0)).toMatchObject({ level: 1, stage: 'a', max: 2 });
    // Together never gates the next level
    expect(st.cleared).not.toContain('0d');
    expect(rungOpen(st, 0, 0, 'd')).toBe(true);
  });
  it('the XP factor of a level spans pp–ff (L0 1.0 … L8 1.5); XP is capped per game', () => {
    expect(tierFactor(ladderTier(0))).toBe(1);
    expect(tierFactor(ladderTier(8))).toBe(1.5);
    expect(gameXp('singline', ladderTier(8), 999, { right: 40, wrong: 0 })).toBe(25);
  });
  it('a run moves the game\'s own ladder only: no pp–ff tier clear, no rating event, no Path step', () => {
    let p = emptyProgress();
    const now = new Date('2026-12-19T10:00:00Z');
    for (let i = 0; i < 3; i++) {
      const r = slResult({ level: 0, stage: 'a', hits: 18, total: 18, laps: 6, passed: 6, bpm: 60, line: 3, retries: 0, stopped: false });
      p = applyGameRun(p, { game: 'singline', tier: ladderTier(0), score: r.score, detail: r.detail, runId: `s${i}`, course: 'keys' }, now).progress;
    }
    const st = p.gameTiers?.singline;
    expect(st?.cleared).toBeNull();
    expect(st?.ladder?.cleared).toEqual(['0a']);
    expect(st?.ladder?.best['0a']).toBe(3);
    expect(gameEvents('singline', 100, { right: 18, wrong: 0, level: 3, stage: 'b' }, now.toISOString(), 's')).toEqual([]);
    expect(GAME_STEPS.singline).toBeUndefined();
    expect(BONUS_GAMES.some((g) => g.game === 'singline')).toBe(false);
    for (const c of Object.keys(WORKOUT_GAMES) as CourseId[]) expect(WORKOUT_GAMES[c]).not.toContain('singline');
    expect(tierSpec('singline')?.ladder?.levels).toBe(9);
  });
  it('listed in the keys games only (guitar, bass, voice, ear and drums never)', () => {
    expect(COURSE_GAMES.keys).toContain('singline');
    for (const c of ['ear', 'voice', 'guitar', 'bass', 'drums'] as CourseId[]) expect(COURSE_GAMES[c]).not.toContain('singline');
  });
});

describe('lap simulator (§11 calibration): weak hands rarely clear, strong hands nearly always', () => {
  // a tiny deterministic RNG
  const rng = (seed: number) => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
  const clearRate = (p: number, drift: number) => {
    let clears = 0;
    const N = 200;
    for (let s = 0; s < N; s++) {
      const r = rng(s + 1);
      let passes = 0;
      for (let run = 0; run < 3; run++) {
        let hits = 0;
        let total = 0;
        for (let lap = 0; lap < 6; lap++) {
          const sungMidis = [60, 64, 62, 65, 67, 64].slice(0, 5);
          const fr = frames(sungMidis, { drift, sec: 0.45 });
          const sung = lineFromFrames(fr, 0);
          const pl = sung.map((n, i): [number, number] => [r() < p ? n.midi : n.midi + (r() < 0.5 ? 1 : -1), i]);
          const v = verdictOf(1, 'a', sung, play(...pl), 60);
          hits += v.outcome.hits;
          total += v.outcome.total;
        }
        if ((100 * hits) / total >= 80) passes++;
      }
      if (passes >= 2) clears++;
    }
    return clears / N;
  };
  it('p = 0.3 clears in ≤ 0.1 of the sims; p = 0.9 in ≥ 0.9 (drift 0 and 30 ¢); ≥ 0.75 at 80 ¢', () => {
    expect(clearRate(0.3, 0)).toBeLessThanOrEqual(0.1);
    expect(clearRate(0.9, 0)).toBeGreaterThanOrEqual(0.9);
    expect(clearRate(0.9, 30)).toBeGreaterThanOrEqual(0.9);
    expect(clearRate(1, 80)).toBeGreaterThanOrEqual(0.75);
  });
});
