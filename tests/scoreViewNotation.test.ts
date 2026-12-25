import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { familyById } from '../src/engine/drills/plan';
import { generate } from '../src/engine/drills/generate';
import { drillPiece } from '../src/engine/notation/drillPiece';
import { layoutPiece } from '../src/engine/piece/layout';
import { parseMusicXml, type Piece } from '../src/engine/piece/score';
import { itemPerf, perfSpans } from '../src/engine/perfMarks';
import { hairEdges, notePerfOf, onsetKey, phoneSystem, PHONE_GRAND_MAX, PHONE_HEADER, PHONE_ONE_BAR_MAX, phoneBarUnits, scoreDynamics, systemsFor } from '../src/ui/ScoreView';
import { takeMarks } from '../src/ui/TakeStaff';
import type { Drill, DrillSpec, NoteResult } from '../src/engine/drills/types';

// Staff part 3, round 2 (coordinator review of sight-reading on ScoreView): the shared staff's phone systems, the
// dynamics and hairpins it writes, the marks under a label or a second voice, one way to write chord symbols, the review's
// pager and its timing marks. ScoreView is the one renderer: pieces, reading, the transcript all draw through it.

const step = (kind: string, key: number): Drill => {
  const spec = (familyById('k-read')?.levels ?? []).flatMap((l) => l.specs as DrillSpec[]).find((s) => s.kind === kind)!;
  return generate({ ...spec, key } as DrillSpec);
};
const sv = () => readFileSync('src/ui/ScoreView.tsx', 'utf8');
const rs = () => readFileSync('src/ui/TakeStaff.tsx', 'utf8');

describe('the phone systems (reading ahead is the skill)', () => {
  it('one staff: two bars a system on a phone, light bars as wide as one wide bar drew them, busy bars wider', () => {
    const light = phoneSystem(layoutPiece(drillPiece(step('kr-five', 2)).piece));
    expect(light.perLine).toBe(2);
    expect(light.units).toBeGreaterThanOrEqual(175);
    const busy = phoneSystem([{ index: 0, number: '1', beats: 4, sig: [4, 4], hands: { R: Array.from({ length: 16 }, (_, i) => ({ at: i / 4, midis: [60] })), L: [] } }] as never);
    expect(busy.perLine).toBe(2);
    expect(busy.units).toBe(300);
  });
  it('a grand staff: two bars when its busiest bar keeps the heads at 9 px or more, else one bar (a busy piece as before)', () => {
    expect(phoneBarUnits(5)).toBeLessThanOrEqual(PHONE_GRAND_MAX);
    expect(phoneBarUnits(6)).toBeGreaterThan(PHONE_GRAND_MAX);
    const minuet = parseMusicXml(readFileSync('src/content/library/minuet-g-anh114.musicxml', 'utf8'));
    const one = phoneSystem(layoutPiece(minuet), true);
    expect(one.perLine).toBe(1);
    // staff part 4: a one-bar system keeps its music's room after the clef, key and time signature (a scale of eighths in
    // G♭ hands together had ~150 units left for its eight heads and their marks)
    expect(one.units).toBeGreaterThanOrEqual(300);
    expect(one.units).toBeLessThanOrEqual(PHONE_ONE_BAR_MAX);
    expect(PHONE_HEADER).toBeGreaterThan(0);
    const four = phoneSystem(layoutPiece(drillPiece(step('kr-four', 0)).piece), true);
    expect(four.perLine).toBe(2);
    expect(four.units).toBeLessThanOrEqual(PHONE_GRAND_MAX);
    // a 390 px phone's score box (≈ 346 px): the staff's line gap (10 units) drawn at 9 px or more
    expect((346 / (four.units! * 2)) * 10).toBeGreaterThanOrEqual(9);
  });
  it('a system\'s first bar keeps room for its key signature (three flats: the notes never run past the bar line)', () => {
    expect(sv()).toMatch(/\(perc \? 0 : keyW\(keySpecOf\(dispKeys\[at\] \?\? piece\.fifths\)\)\)/);
  });
  it('a caller that sets its systems keeps them; with no screen the score draws four bars a system', () => {
    expect(systemsFor([])).toEqual({ perLine: 4 });
    expect(sv()).toMatch(/const perLine = plan\?\.k \?\? barsPerLine \?\? auto\?\.perLine \?\? 4;/);
    expect(sv()).toMatch(/: \(unitsProp \?\? auto\?\.units\);/);
  });
});

describe('dynamics and hairpins survive on the shared staff (notation fidelity)', () => {
  it('a written level on voice 2\'s head is still written (the four-voice item\'s "ff")', () => {
    const d = step('kr-four', 0);
    const { piece } = drillPiece(d);
    const ffAt = piece.notes.find((n) => n.dyn === 'ff')!;
    const { byNote, atOnset } = scoreDynamics(piece);
    expect([...byNote.values()]).toContain('ff');
    expect(atOnset.get(onsetKey(ffAt.hand === 'L' ? 'L' : 'R', ffAt.start))).toBe('ff');
    // voice 1's item at that onset (the one that writes the marks) finds it by onset
    const v1 = piece.notes.findIndex((n) => n.hand === ffAt.hand && Math.abs(n.start - ffAt.start) < 1e-6 && n.voice !== 2);
    expect(v1).toBeGreaterThanOrEqual(0);
    expect(atOnset.get(onsetKey(piece.notes[v1].hand === 'L' ? 'L' : 'R', piece.notes[v1].start))).toBe('ff');
  });
  it('a change written in words ("dim. - - -") stays words, a plain hairpin stays a hairpin, both on one staff', () => {
    const d = step('kr-minor', 0);
    const hs = d.notes.filter((n) => n.hair);
    expect(hs.length).toBeGreaterThan(0);
    const seg0 = hs[0].hairSeg ?? 0;
    // the drill's first change written as words, the rest as hairpins (as expr.ts writes a long change)
    const words: Drill = { ...d, notes: d.notes.map((n) => (n.hair && (n.hairSeg ?? 0) === seg0 && n.hair === hs[0].hair ? { ...n, hairText: 'words' as const } : n)) };
    const { piece } = drillPiece(words);
    expect(piece.notes.some((n) => n.hairText === 'words')).toBe(true);
    const { byNote } = scoreDynamics(piece);
    const rh = piece.notes.map((n, i) => [n, i] as const).filter(([n]) => n.hand === 'R').sort(([a], [b]) => a.start - b.start);
    const spans = perfSpans(rh.map(([n, i]) => itemPerf(notePerfOf(n), { dyn: byNote.get(i) })));
    expect(spans.hair.some((h) => h.text === 'words')).toBe(true);
    const plain = perfSpans(drillPiece(d).piece.notes.filter((n) => n.hand === 'R').sort((a, b) => a.start - b.start).map((n) => itemPerf(notePerfOf(n), {})));
    expect(plain.hair.length).toBeGreaterThan(0);
    expect(plain.hair.every((h) => !h.text)).toBe(true);
    // the levels written with them are still there
    expect(spans.dyn.length).toBeGreaterThan(0);
  });
  it('a hairpin that runs over a system\'s edge is written in words on both systems (perfMarks hairNotation)', () => {
    const n = (start: number, hair?: 'cresc' | 'dim') => ({ midi: 60, start, dur: 1, bar: Math.floor(start / 4), hand: 'R' as const, ...(hair ? { hair } : {}) });
    const notes: Piece['notes'] = [n(0), n(2, 'cresc'), n(3, 'cresc'), n(4, 'cresc'), n(5, 'cresc'), n(6)];
    const end1 = hairEdges(notes, 'R', 0, 4, itemPerf(notePerfOf(notes[0]), {}), itemPerf(notePerfOf(notes[2]), {}));
    expect(end1.hair).toBe(true);
    expect(perfSpans(notes.slice(0, 3).map((x) => itemPerf(notePerfOf(x), {})), { openEnd: end1 }).hair[0].text).toBe('words');
    const sys2 = hairEdges(notes, 'R', 4, 8, itemPerf(notePerfOf(notes[3]), {}), itemPerf(notePerfOf(notes[5]), {}));
    expect(sys2.hairIn).toBe(true);
    expect(perfSpans(notes.slice(3).map((x) => itemPerf(notePerfOf(x), {})), { openEnd: sys2 }).hair[0]).toMatchObject({ text: 'words', cont: true });
    // one inside a system stays a hairpin
    const inside = hairEdges(notes, 'R', 0, 8, itemPerf(notePerfOf(notes[0]), {}), itemPerf(notePerfOf(notes[5]), {}));
    expect(inside).toEqual({ hair: false, hairIn: false });
    expect(perfSpans(notes.map((x) => itemPerf(notePerfOf(x), {})), { openEnd: inside }).hair[0].text).toBeUndefined();
  });
  it('drawScore writes them through these rules: by onset, the hairpin\'s words and its edges', () => {
    const s = sv();
    expect(s).toMatch(/scoreDynamics\(piece, bars\[0\]\?\.index \?\? 0\)/);
    expect(s).toMatch(/dynAtOnset\.get\(onsetKey\(hand, abs\)\)/);
    // (of all the onset's notes: a sign on another note than the first was never drawn, 2026-12-24)
    expect(s).toMatch(/const asExp = n0 \? onsetPerfOf\(e\.refs\.map\(\(r\) => pn\[r\]\)\) : null;/);
    expect(s).toMatch(/perfSpans\(its\.map\(\(x\) => x\.perf\), \{ openEnd \}\)/);
    expect(s).toMatch(/hairSeg: prev\.hairSeg, hairText: prev\.hairText/);
  });
});

describe('the marks under the staff never sit on a label or a second voice', () => {
  it('an item with a label (the fingering) puts the dynamics and hairpins below it; voice 2\'s notes under voice 1 too', () => {
    const s = sv();
    expect(s).toMatch(/vfItemGeo\(x\.sn, \{ rest: x\.rest, labelled: x\.labelled, staff: staffG \}\)/);
    expect(s).toMatch(/labelled: !!labelId, \.\.\.\(labelId \? \{ label: labelId \} : \{\}\), at: barStart \+ e\.at/);
    expect(s).toMatch(/g\.below = Math\.max\(g\.below \?\? -Infinity, bb\.y \+ bb\.height\)/);
    expect(s).toMatch(/v2At\.set\(onsetKey\(hand, barStart \+ e\.at\), sn\)/);
    expect(s).toMatch(/g\.bottom = Math\.max\(g\.bottom \?\? -Infinity, low\)/);
  });
});

describe('one way to write chord symbols on a staff', () => {
  it('ScoreView\'s chord row; the transcript passes it and draws no chord text of its own', () => {
    const tx = readFileSync('src/ui/ImprovTranscript.tsx', 'utf8');
    expect(tx).toMatch(/chordRow=\{chords\}/);
    expect(tx).not.toMatch(/className="tx-chord"|data-tx-chord/);
    expect(readFileSync('src/feedback.css', 'utf8')).not.toMatch(/\.tx-chord \{/);
    expect(sv().match(/new VF\.Annotation\(sym\)/g)?.length).toBe(1);
  });
});

describe('the review: every bar reachable, timing on the notes', () => {
  it('TakeStaff pages the review with the kit pager over the shared systems', () => {
    const s = rs();
    expect(s).toMatch(/systemsFor\(layout, twoStaves(, compact)?\)/);
    expect(s).toMatch(/useLineWindow\(nSys, -1, 1, focusSys, size/);
    expect(s).toMatch(/from=\{from\}\s+to=\{to\}\s+barsPerLine=\{sys\.perLine\}\s+units=\{narrow\.units\}/);
    expect(s).toMatch(/\{paged \? win\.pager : null\}/);
  });
  it('a note played early or late is coloured so (the marks legend names both); the head colours are the legend\'s tokens', () => {
    const d = step('kr-five', 2);
    const dp = drillPiece(d);
    const { noteOf } = dp;
    const res = d.notes.slice(0, 3).map((n, i) => ({ exp: n, ok: true, played: { pitch: n.pitch, t: 0, vel: 80 }, dev: [0, 180, -180][i] })) as unknown as NoteResult[];
    const { marks } = takeMarks(d, dp, res, 60);
    expect([marks.get(noteOf[0]), marks.get(noteOf[1]), marks.get(noteOf[2])]).toEqual(['ok', 'late', 'early']);
    expect(rs()).toMatch(/const KINDS = \['ok', 'early', 'late', 'wrong', 'missed'\] as const;/);
    expect(rs()).toMatch(/<AlongLegend other=\{along\} lang=\{lang\} graded=\{!!alongGraded\} marks=\{kinds\} touch=\{touch \? \[\.\.\.new Set\(touch\.values\(\)\)\] : undefined\} land=/);
    const css = readFileSync('src/path.css', 'utf8');
    for (const k of ['early', 'late'])
      for (const a of ['data-mark', 'data-live']) expect(css).toContain(`.vf-notehead[${a}='${k}'] > path:first-of-type { fill: var(--fb-${k}); stroke: var(--fb-${k}); }`);
  });
});
