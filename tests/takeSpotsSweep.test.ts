// Owner 2026-12-05 (raised several times; ii–V–I with triads in A♭): "it kept saying I was wrong, but the staff never
// showed WHERE and the line never said WHAT". Sweep over every piano drill kind: a take with one wrong note, one missing
// note and one late chord is marked at those spots on the staff (the result view's per-note marks) and the line names
// the first fault concretely (a bar / chord and a note name, or missing / late). A generic "N notes missed — again"
// with no mark fails. The grade itself is never changed by the read.
import { errorsAllowed } from '../src/engine/verdict/bar';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { catalog, generate } from '../src/engine/drills/generate';
import { analyzeTake, expTimeMs, tempoBand, thresholds } from '../src/engine/drills/analyze';
import { missLine } from '../src/engine/drills/coach';
import { markOf } from '../src/engine/noteMarks';
import { RAW_TOKEN } from '../src/engine/drills/coachPhrases';
import { chordAt, shownResult, spotLine, spotsApply, takeSpots } from '../src/engine/drills/takeSpots';
import { drillPiece } from '../src/engine/notation/drillPiece';
import { layoutPiece } from '../src/engine/piece/layout';
import type { Drill, PlayedNote } from '../src/engine/drills/types';

const fams = catalog();
const specOf = (pred: (kind: string) => boolean) => {
  for (const f of fams) for (const l of f.levels) for (const s of l.specs) if (pred(String(s.kind))) return s;
  throw new Error('no spec');
};
const KINDS: [string, (k: string) => boolean][] = [
  ['scales', (k) => k === 'scale'],
  ['arpeggios', (k) => k === 'arp-triad'],
  ['broken thirds', (k) => k === 'hl-3b'],
  ['double thirds', (k) => k === 'hl-3t'],
  ['block chords', (k) => k === 'kp-block'],
  ['triad voicings', (k) => k === 'v-triads'],
  ['seventh voicings', (k) => k === 'v-sevenths'],
  ['ii–V–I triads', (k) => k === 'chart~set:iivi-triads~root~whole~comp'],
  ['ii–V–I shells', (k) => k === 'chart~cad:ii-v-i~shell~whole~comp'],
  ['cadences', (k) => k === 'cadence-1'],
];

const SPECIFIC_WHERE = /(Bar \d+|Chord \d+|Left hand|Right hand)/;
const SPECIFIC_WHAT = /([A-G][♭♯]?\b|[A-G][♭♯]|missing|late|early|extra)/;
const GENERIC = /^(\d+ notes missed|One note missed|Not in the fingers yet|The time wavered)/;
const pcOf = (m: number) => ((m % 12) + 12) % 12;

interface Plan {
  wrong: number; // note index
  missing: number; // note index
  late: number; // column beat
}
/** The onset columns (beats), in order. */
const columns = (d: Drill) => [...new Set(d.notes.map((n) => n.beat))].sort((a, b) => a - b);
/** Three different columns for the three faults (spread over the item). */
function plan(d: Drill): Plan {
  const cols = columns(d);
  const pick = (f: number) => cols[Math.min(cols.length - 1, Math.max(0, Math.floor(cols.length * f)))];
  const cw = pick(0.25);
  const cm = pick(0.5) === cw ? cols[Math.min(cols.length - 1, cols.indexOf(cw) + 1)] : pick(0.5);
  let cl = pick(0.75);
  if (cl === cw || cl === cm) cl = cols.find((c) => c !== cw && c !== cm)!;
  const at = (beat: number) => d.notes.findIndex((n) => n.beat === beat);
  // the column's top note (a chord's 3rd / 5th, a line's note)
  const top = (beat: number) => d.notes.reduce((b, n, i) => (n.beat === beat && n.pitch > d.notes[b].pitch ? i : b), at(beat));
  return { wrong: top(cw), missing: top(cm), late: cl };
}
/** A semitone off that is neither written in the column nor allowed by its voicing goal. */
function wrongPitch(d: Drill, i: number): number {
  const n = d.notes[i];
  const col = d.notes.filter((x) => x.beat === n.beat).map((x) => x.pitch);
  const set = d.goal.chordSets?.find((s) => s.chordId === n.chordId);
  for (const k of [-1, 1, -2, 2]) {
    const p = n.pitch + k;
    if (col.includes(p)) continue;
    if (set && (set.allowed.includes(pcOf(p)) || set.required.includes(pcOf(p)))) continue;
    return p;
  }
  return n.pitch + 1;
}

function takeOf(d: Drill, bpm: number, faults: Partial<Plan>): PlayedNote[] {
  const cols = columns(d);
  const out: PlayedNote[] = [];
  d.notes.forEach((n, i) => {
    if (i === faults.missing) return;
    let on = expTimeMs(d, n.beat, bpm);
    if (faults.late !== undefined && n.beat === faults.late) {
      const k = cols.indexOf(n.beat);
      const gap = k + 1 < cols.length ? expTimeMs(d, cols[k + 1], bpm) - on : 60000 / bpm;
      on += gap * 0.42;
    }
    out.push({ pitch: i === faults.wrong ? wrongPitch(d, i) : n.pitch, on, off: on + 200, vel: 70 });
  });
  return out.sort((a, b) => a.on - b.on);
}

describe('a missed take says where and what, in every piano drill kind', () => {
  for (const [name, pred] of KINDS) {
    for (const key of [8, 0]) {
      it(`${name} in ${key === 8 ? 'A♭' : 'C'}`, () => {
        const d = generate({ ...specOf(pred), key } as never);
        const bpm = 60;
        const p = plan(d);
        const win = (m: { nps: number }) => Math.max(40, thresholds(tempoBand(m.nps || 1)).sd * 2);
        // one fault at a time: the line names it (where + what), never a bare count
        for (const f of ['wrong', 'missing', 'late'] as const) {
          const played = takeOf(d, bpm, { [f]: p[f] });
          const m = analyzeTake(d, bpm, played);
          const before = JSON.stringify(m);
          const ts = takeSpots(d, m, played, bpm);
          expect(JSON.stringify(m), 'the grade is never changed').toBe(before);
          const line = spotLine(d, ts.spots, bpm);
          expect(line, `${name} ${f}: a line`).not.toBeNull();
          expect(line!.en, `${name} ${f}`).toMatch(SPECIFIC_WHERE);
          expect(line!.en, `${name} ${f}`).toMatch(SPECIFIC_WHAT);
          expect(line!.he, `${name} ${f} (he)`).toMatch(/(תיבה \d+|אקורד \d+|יד )/);
          expect(line!.en).not.toMatch(GENERIC);
          // the coach's miss line names the same fault (never the count alone): the errors by kind and place, with how many are
          // allowed (docs/SPEC-TAKE-VERDICT.md §2), when the notes are what kept the take from clean
          expect(m.errors!.n, `${name} ${f}`).toBe(f === 'late' ? m.errors!.list.filter((e) => e.kind === 'time').length : 1);
          if (m.verdict !== 'clean' && m.errors!.n > errorsAllowed(d.notes.length)) expect(missLine({ ...m, mistake: line! }).en).toBe(m.octave || m.oneHand ? missLine({ ...m, mistake: line! }).en : `${m.errors!.say!.line.en}; aim ${m.errors!.say!.aim.en}`);
          if (f === 'wrong') expect(line!.en).toMatch(/instead of|octave/);
          if (f === 'missing') expect(line!.en).toMatch(/missing/);
          if (f === 'late') expect(line!.en).toMatch(/late/);
        }
        // all three in one take: each marked at its own spot on the staff
        const played = takeOf(d, bpm, p);
        const m = analyzeTake(d, bpm, played);
        const ts = takeSpots(d, m, played, bpm);
        const shown = shownResult(m, ts);
        const mk = (i: number) => markOf(shown.perNote.find((r) => r.exp === d.notes[i]), win(m));
        expect(mk(p.wrong), `${name}: the wrong note is marked wrong`).toBe('wrong');
        expect(mk(p.missing), `${name}: the missing note is hollow`).toBe('missed');
        const lateIdx = d.notes.map((n, i) => (n.beat === p.late ? i : -1)).filter((i) => i >= 0);
        for (const i of lateIdx) expect(mk(i), `${name}: the late chord's notes carry the late tick`).toBe('late');
        // and nothing else is marked as a fault
        const faulty = d.notes.map((_, i) => i).filter((i) => mk(i) !== 'ok');
        expect(faulty.sort((a, b) => a - b)).toEqual([p.wrong, p.missing, ...lateIdx].sort((a, b) => a - b));
        // the first fault in time is the one named
        const first = ts.spots[0];
        expect(first.beat).toBe(Math.min(d.notes[p.wrong].beat, d.notes[p.missing].beat, p.late));
        // L-128: one fault named in plain words, never a raw "(+7 more)" (the rest is on the staff)
        expect(spotLine(d, ts.spots, bpm)!.en).not.toMatch(RAW_TOKEN);
      });
    }
  }

  it('the owner\'s case: ii–V–I triads in A♭, G♭ for G in the E♭ chord', () => {
    const d = generate({ ...specOf((k) => k === 'chart~set:iivi-triads~root~whole~comp'), key: 8 } as never);
    const i = d.notes.findIndex((n) => n.beat === 2 && n.pitch === 67);
    const played = d.notes.map((n, k) => ({ pitch: k === i ? 66 : n.pitch, on: expTimeMs(d, n.beat, 80), off: null, vel: 70 }));
    const m = analyzeTake(d, 80, played);
    expect(m.verdict).not.toBe('clean');
    const ts = takeSpots(d, m, played, 80);
    // the voicing engine names what G♭ is there (SPEC-VOICING-ENGINE: takeSpots reads the engine's classes)
    expect(spotLine(d, ts.spots, 80)!.en).toBe('Bar 1, E♭: G♭ instead of G — G♭ is not in E♭');
    expect(spotLine(d, ts.spots, 80)!.he).toMatch(/^תיבה 1, E♭: G♭ במקום G — .*G♭.*לא שייך ל־.*E♭/);
    // the grade said "4 missing" for the whole chord; the staff now marks only the G (the other three are right)
    const shown = shownResult(m, ts);
    expect(shown.perNote.filter((r) => !r.ok).map((r) => r.exp.pitch)).toEqual([67]);
  });

  it('a hand left out is named as such', () => {
    const d = generate({ ...specOf((k) => k === 'chart~set:iivi-triads~root~whole~comp'), key: 8 } as never);
    const played = d.notes.filter((n) => n.hand === 'R').map((n) => ({ pitch: n.pitch, on: expTimeMs(d, n.beat, 80), off: null, vel: 70 }));
    const m = analyzeTake(d, 80, played);
    const l = spotLine(d, takeSpots(d, m, played, 80).spots, 80)!;
    expect(l.en).toBe('Left hand missing');
    expect(l.he).toBe('יד שמאל חסרה');
  });
});

// Owner 2026-12-06 (B major contrary motion, MIDI): "Bar 1: B is missing (+34 more)" — one slip read as dozens. The take
// is aligned to the score in order (alignCols): a missed first note, a take a little behind the click all through, one
// that drags, rushes or starts a beat late keeps every other note where it belongs. Sweep: every piano drill kind.
describe('one miss stays one miss: the read follows the take, in every piano drill kind', () => {
  const pitchFaults = (ts: ReturnType<typeof takeSpots>) => ts.spots.filter((x) => x.kind === 'wrong' || x.kind === 'missing' || x.kind === 'extra');
  const shift = (p: PlayedNote[], f: (on: number) => number) => p.map((x) => ({ ...x, on: f(x.on), off: f(x.on) + 150 }));
  for (const [name, pred] of KINDS) {
    it(name, () => {
      for (const hands of [undefined, 'RL']) {
        const spec = specOf(pred) as Record<string, unknown>;
        const d = generate({ ...spec, key: 11, ...(hands && spec.hands === 'R' ? { hands } : {}) } as never);
        const bpm = 72;
        const clean = takeOf(d, bpm, {});
        const first = d.notes.reduce((b, n, i) => (n.beat < d.notes[b].beat || (n.beat === d.notes[b].beat && n.pitch > d.notes[b].pitch) ? i : b), 0);
        const beatMs = 60000 / bpm;
        const cases: [string, PlayedNote[], number][] = [
          ['the first note missed', takeOf(d, bpm, { missing: first }), 1],
          ['a third of a beat behind all through', shift(clean, (on) => on + beatMs * 0.33), 0],
          ['dragging (10 % slow)', shift(clean, (on) => on / 0.9), 0],
          ['rushing (10 % fast)', shift(clean, (on) => on / 1.1), 0],
          ['a beat late', shift(clean, (on) => on + beatMs), 0],
          ['the first note missed and dragging', shift(takeOf(d, bpm, { missing: first }), (on) => on / 0.9), 1],
        ];
        for (const [what, played, n] of cases) {
          const m = analyzeTake(d, bpm, played);
          const ts = takeSpots(d, m, played, bpm);
          expect(pitchFaults(ts).length, `${name} ${hands ?? ''} ${what}: ${JSON.stringify(pitchFaults(ts).slice(0, 4))}`).toBe(n);
          const line = spotLine(d, ts.spots, bpm);
          if (line) expect(line.en, `${name} ${what}`).not.toMatch(/\+\d|\d+ more|\d{2,} (wrong|missing|extra)/);
        }
      }
    });
  }
  it('the line says what the take did: behind, dragging, a beat late, the note missed', () => {
    const d = generate({ ...specOf((k) => k === 'scale'), key: 11, hands: 'RL', motion: 'contrary', octaves: 1 } as never);
    const bpm = 72;
    const clean = takeOf(d, bpm, {});
    const say = (p: PlayedNote[]) => spotLine(d, takeSpots(d, analyzeTake(d, bpm, p), p, bpm).spots, bpm)!.en;
    // owner 2026-12-13: a steady offset all through is a sound delay, not a fault — judged with it removed (steadyOffset)
    const late = analyzeTake(d, bpm, shift(clean, (on) => on + 250));
    expect(late.steadyOffset?.ms).toBe(250);
    expect(late.verdict).toBe('clean');
    expect(say(shift(clean, (on) => on / 0.85))).toMatch(/^You fell behind the click by bar \d$/);
    expect(say(shift(clean, (on) => on / 1.15))).toMatch(/^You ran ahead of the click/);
    expect(say(shift(clean, (on) => on + 60000 / bpm))).toBe('You started a beat late, then kept the tempo');
    // the first key (both thumbs share it) left out: that one note, the rest where it belongs
    expect(say(clean.filter((x) => x.on > 1))).toBe('Bar 1: B is missing');
    expect(say(shift(clean.filter((x) => x.on > 1), (on) => on / 0.9))).toMatch(/^You fell behind the click by bar \d$/);
  });
});

describe('wiring: the result view and the coach line read the spots', () => {
  const src = (f: string) => readFileSync(join(__dirname, '..', f), 'utf8');
  it('Drills reads the take again, marks the staff with it, names the fault in every miss line', () => {
    const s = src('src/ui/Drills.tsx');
    expect(s).toMatch(/const spots = readSpots\(m, diagPlayed \?\? _played, clickBpm\)/);
    expect(s).toMatch(/shown: shownResult\(withDiag\(mLine, dg\), spots\)/);
    expect(s).toMatch(/coachNext\(mLine, drillXp\(m\)/);
    expect(s).toMatch(/missLine\(mLine\)/);
    // 2026-12-09 (S-110, Show me, owner 2026-12-08): while "Show me" plays the passage with the cursor the marks step aside
    // (a clean staff under the demo); once it returns to the take the staff is marked again — still never on a voided take
    expect(s).toMatch(/result=\{res\?\.voided \|\| showing \? null : markRes\}/);
    expect(s).toMatch(/result=\{res\?\.voided \? null : \(res\?\.shown \?\? res\?\.m\)\}/);
    // the key session names it in place of the verdict (keyCoach verdictLine, one short line: L-127)
    expect(s).toMatch(/ks && dl\?\.gradedLine && !dl\.voidLine \? \{ \.\.\.m, mistake: /);
  });
  it('a chord is marked per head (the wrong note itself, not the chord\'s lowest head)', () => {
    // staff part 4: each written note is a piece note of its own (TakeStaff.takeMarks marks it by its own result) and
    // ScoreView paints each head by the notes it stands for (headRefs); tests/chordHeadMarks.test.ts runs it
    expect(src('src/ui/TakeStaff.tsx')).toMatch(/const mk = markOf\(r, win\);/);
    expect(src('src/ui/ScoreView.tsx')).toMatch(/const per = headRefs\(ev\.midis, refs, piece\.notes/);
  });
});

describe('review fixes: only what the grade reads is marked', () => {
  const src = (f: string) => readFileSync(join(__dirname, '..', f), 'utf8');
  const triads = () => generate({ ...specOf((k) => k === 'chart~set:iivi-triads~root~whole~comp'), key: 8 } as never);
  const clean = (d: Drill, bpm: number): PlayedNote[] => d.notes.map((n) => ({ pitch: n.pitch, on: expTimeMs(d, n.beat, bpm), off: null, vel: 70 }));
  it('a free right hand (freeAbove) is never marked: an improvised item is not read for marks', () => {
    const d = triads();
    const bpm = 80;
    // a melody improvised above the split, between the chords
    const free = [84, 86, 87, 89].map((pitch, k) => ({ pitch, on: expTimeMs(d, k + 0.5, bpm), off: null, vel: 70 }));
    const played = [...clean(d, bpm), ...free].sort((a, b) => a.on - b.on);
    const dFree = { ...d, freeAbove: 80 } as Drill;
    const m = analyzeTake(dFree, bpm, played);
    const ts = takeSpots(dFree, m, played, bpm);
    expect(ts.spots).toEqual([]);
    expect(shownResult(m, ts)).toBe(m);
  });
  it('the read drops exactly the notes the grade drops (gradedInput: free hand, other hand, graces)', () => {
    expect(src('src/engine/drills/takeSpots.ts')).toMatch(/const played = gradedInput\(drill, bpm, played0\)\.played\.slice\(\)\.sort\(/);
    expect(src('src/engine/drills/analyze.ts')).toMatch(/const ga = gradedInput\(drill, bpm, played0\);/);
  });
  it('items with their own grader, or improvised, are never read (spotsApply), and Drills asks first', () => {
    const d = triads();
    expect(spotsApply(d)).toBe(true);
    for (const g of [{ vl: true }, { ct: true }, { freeComp: true }, { improv: true }, { free: true }, { playRest: true }])
      expect(spotsApply({ ...d, goal: { ...d.goal, ...g } } as unknown as Drill), JSON.stringify(g)).toBe(false);
    expect(spotsApply({ ...d, phrase: {} } as unknown as Drill)).toBe(false);
    expect(src('src/ui/Drills.tsx')).toMatch(/!spotsApply\(takeDrill\) \? null : takeSpots\(/);
  });
  it('a slash or a lone % names the chord before it', () => {
    const d = { meter: 4, chart: ['Bbm7 / Eb7 /', '%', 'Abmaj7 -'] };
    expect(chordAt(d, 0)).toBe('B♭m7');
    expect(chordAt(d, 1)).toBe('B♭m7');
    expect(chordAt(d, 3)).toBe('E♭7');
    expect(chordAt(d, 4)).toBe('E♭7');
    expect(chordAt(d, 8)).toBe('A♭maj7');
    expect(chordAt(d, 10)).toBe(null);
  });
  it('unison heads each take their own written note', () => {
    // two written notes on one pitch at one time: two piece notes, both refs of the one drawn head (each graded, each marked)
    const d = { itemId: 'u', notes: [{ pitch: 60, beat: 0, dur: 4, hand: 'R' }, { pitch: 60, beat: 0, dur: 4, hand: 'R' }], meter: 4, pulse: 4, keySig: 'C', spec: { family: 'scales', kind: 'scale' } } as unknown as Drill;
    const { piece, noteOf } = drillPiece(d);
    expect(new Set(noteOf).size).toBe(2);
    expect([...layoutPiece(piece)[0].hands.R[0].refs].sort()).toEqual([...noteOf].sort());
  });
});
