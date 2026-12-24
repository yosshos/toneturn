import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { generate } from '../src/engine/drills/generate';
import { families } from '../src/engine/drills/plan';
import { keysRhythmFamily } from '../src/engine/drills/keysRhythm';
import { alongOf, oneHandOf } from '../src/engine/drills/otherHand';
import { drillPiece, drillQ } from '../src/engine/notation/drillPiece';
import { layoutPiece } from '../src/engine/piece/layout';
import { softTick, tickLen } from '../src/engine/noteMarks';
import { playedShift, phoneSystem, spellAs } from '../src/ui/ScoreView';
import { takeMarks } from '../src/ui/TakeStaff';
import type { Drill, DrillSpec, NoteResult } from '../src/engine/drills/types';

// One staff renderer, part 2: the parity gate for moving the drill take's staff (DrillStaff → NoteStaff, src/ui/DrillTake.tsx)
// to ScoreView. Two halves:
//  1. content parity, computed on real catalogue items: what DrillStaff writes (its notes, their onsets per hand, the
//     other hand grey, triplets) is what ScoreView gets through engine/notation/drillPiece + the shared layout;
//  2. the take features, one by one, all on ScoreView now (staff part 4: TakeStaff draws every keyboard take).

const r6 = (x: number) => Math.round(x * 1e6) / 1e6;
const SCALE = { family: 'scales', kind: 'scale', hands: 'R', key: 0, scale: 'major', octaves: 1, tempo: 60 } as unknown as DrillSpec;
const oneHand = generate(SCALE);
const together = generate({ ...oneHand.spec, hands: 'RL' } as DrillSpec);
const allSpecs = (fs: { levels: { specs: readonly unknown[] }[] }[]): DrillSpec[] => fs.flatMap((f) => f.levels.flatMap((l) => l.specs as DrillSpec[]));
const find = (specs: DrillSpec[], ok: (d: Drill) => boolean): Drill => {
  for (const s of specs) {
    try {
      const d = generate({ ...s, key: 0 } as DrillSpec);
      if (ok(d)) return d;
    } catch {
      /* a spec that needs more context: skip */
    }
  }
  throw new Error('no catalog item fits');
};
const offGrid = (x: number) => Math.abs(x * 4 - Math.round(x * 4)) > 1e-3;
const triplets = find(allSpecs([keysRhythmFamily()]), (d) => d.notes.some((n) => offGrid(n.beat * drillQ(d))) && !d.ornaments?.length);
const voicing = find(allSpecs(families('piano')), (d) => d.spec.kind === 'voicing' && d.notes.some((n) => n.chordId !== undefined) && !d.ornaments?.length);

/** The onsets (quarter beats) a hand's heads are drawn at — per DrillStaff: one item per onset of the hand. */
const drillOnsets = (d: Drill, hand: string, withAlong = false) => {
  const q = drillQ(d);
  const xs = d.notes.filter((n) => n.hand === hand).map((n) => r6(n.beat * q));
  const asked = oneHandOf(d);
  if (withAlong && asked && asked !== hand) xs.push(...alongOf(d).map((a) => r6(a.beat * q)));
  return [...new Set(xs)].sort((a, b) => a - b);
};
/** The onsets ScoreView draws a hand's new heads at (the shared layout: events with notes, not tied continuations). */
const scoreOnsets = (d: Drill, hand: 'R' | 'L') => {
  const { piece } = drillPiece(d);
  const out = new Set<number>();
  layoutPiece(piece).forEach((b, i) => {
    for (const evs of [b.hands[hand], b.hands2?.[hand] ?? []]) for (const e of evs) if (e.midis.length && !e.cont) out.add(r6(piece.bars[i].start + e.at));
  });
  return [...out].sort((a, b) => a - b);
};

describe('drill staff parity: content (DrillStaff today vs the ScoreView path)', () => {
  it('the catalogue items the parity runs on exist (one hand, hands together, triplets, a voicing)', () => {
    expect(oneHandOf(oneHand)).toBe('R');
    expect(together.notes.some((n) => n.hand === 'L')).toBe(true);
    expect(triplets.notes.length).toBeGreaterThan(0);
    expect(voicing.notes.length).toBeGreaterThan(0);
  });

  for (const [name, d] of [['one hand', oneHand], ['hands together', together], ['triplets', triplets], ['voicing', voicing]] as const) {
    it(`${name}: each graded note is one piece note (marks and live marks by index carry over), same pitch, onset, length, hand`, () => {
      const { piece, noteOf } = drillPiece(d);
      const q = drillQ(d);
      expect(noteOf).toHaveLength(d.notes.length);
      d.notes.forEach((n, i) => {
        const p = piece.notes[noteOf[i]];
        expect([p.midi, p.start, p.dur, p.hand]).toEqual([n.pitch, r6(n.beat * q), r6(n.dur * q), n.hand]);
      });
      expect(new Set(noteOf).size).toBe(noteOf.length);
    });

    it(`${name}: every hand's heads are drawn at the onsets DrillStaff draws them (the other hand included)`, () => {
      for (const h of ['R', 'L'] as const) expect(scoreOnsets(d, h), h).toEqual(drillOnsets(d, h, true));
    });
  }

  it('the other hand of a one-hand step: in the piece as the grey hand, never a graded note', () => {
    const { piece, noteOf, greyHand } = drillPiece(oneHand);
    expect(greyHand).toBe('L');
    const along = alongOf(oneHand);
    expect(along.length).toBeGreaterThan(0);
    const grey = piece.notes.map((n, i) => [n, i] as const).filter(([n]) => n.hand === 'L');
    expect(grey).toHaveLength(along.length);
    expect(grey.every(([, i]) => !noteOf.includes(i))).toBe(true);
    // hands together: no grey hand
    expect(drillPiece(together).greyHand).toBeNull();
  });

  it('triplets are written as tuplets (3:2), never rounded to the 16th grid', () => {
    const { piece } = drillPiece(triplets);
    const lay = layoutPiece(piece);
    const q = drillQ(triplets);
    for (const n of triplets.notes.filter((x) => offGrid(x.beat * q))) {
      const at = r6(n.beat * q);
      const bi = lay.findIndex((_, i) => at >= piece.bars[i].start - 1e-6 && at < piece.bars[i].start + piece.bars[i].beats - 1e-6);
      const evs = [...lay[bi].hands.R, ...lay[bi].hands.L, ...(lay[bi].hands2?.R ?? []), ...(lay[bi].hands2?.L ?? [])];
      const e = evs.find((x) => Math.abs(piece.bars[bi].start + x.at - at) < 1e-4 && x.midis.includes(n.pitch));
      expect(e, `note at ${at}`).toBeDefined();
      expect(e!.tup?.n, `note at ${at}`).toBeGreaterThan(2);
    }
  });

  it('a voicing: the chord notes of one onset are one drawn chord (one event, all its heads)', () => {
    const { piece } = drillPiece(voicing);
    const lay = layoutPiece(piece);
    const q = drillQ(voicing);
    const byOnset = new Map<string, number[]>();
    for (const n of voicing.notes) {
      const k = `${n.hand}${r6(n.beat * q)}`;
      byOnset.set(k, [...(byOnset.get(k) ?? []), n.pitch]);
    }
    for (const [k, ps] of byOnset) {
      if (ps.length < 2) continue;
      const hand = k[0] as 'R' | 'L';
      const at = Number(k.slice(1));
      const bi = piece.bars.findIndex((b) => at >= b.start - 1e-6 && at < b.start + b.beats - 1e-6);
      const evs = [...lay[bi].hands[hand], ...(lay[bi].hands2?.[hand] ?? [])].filter((e) => Math.abs(piece.bars[bi].start + e.at - at) < 1e-4 && !e.cont);
      const heads = new Set(evs.flatMap((e) => e.midis));
      for (const p of ps) expect(heads.has(p), `${k} ${p}`).toBe(true);
    }
  });
});

describe('drill staff parity: the take features (what ScoreView has, what the move still needs)', () => {
  const sv = readFileSync('src/ui/ScoreView.tsx', 'utf8');
  const has: [string, RegExp][] = [
    ['live ok / early / late / wrong marks painted on the drawn notes (no redraw)', /paint\(n, 'data-live', live\)/],
    ['the take\'s result marks, per head of a chord', /data-hi/],
    ['not played: the hollow dashed head', /data-missed-head/],
    ['the key played instead, beside the written note (ghosts)', /data-played-head/],
    ['the other hand of a one-hand step, gray', /greyHand/],
    ['two voices on a staff', /markVoice2/],
    ['grace notes', /graceGroup/],
    ['ornament signs, placed clear', /placeSigns/],
    ['the arpeggio sign', /ARPEGGIO_DIRECTIONLESS/],
    ['performance marks and their legend', /PerfLegend/],
    ['real tuplets (3:2, 5:4, 5:3, 7:4)', /new VF\.Tuplet\(/],
    ['the percussion line of a rhythm-only view', /addClef\('percussion'\)/],
    ['labels under the heads (fingering, the note played)', /opts\.labels\?\.get/],
    ['the playhead by the real onsets against the drawn box', /cursorPos\(geo, bars, b\)/],
    ['hands together: both hands in one system, bar lines aligned by construction (the width sync)', /StaveConnector\.type\.SINGLE_RIGHT/],
    ['the count-in cue: the first heads pulse (cue; staff part 3, sight-reading)', /setAttribute\('data-cue', '1'\)/],
    ['a lead sheet\'s chord symbols over the top staff, each over its onset (chordRow; staff part 3)', /opts\.chordRow && hand === 'R'/],
    ['mixed meters: the timeline\'s bars and signatures (drillPiece via staffLines; staff part 3)', /addTimeSignature/],
  ];
  for (const [what, re] of has) it(`ScoreView has: ${what}`, () => expect(sv).toMatch(re));

  // Staff part 4: the drill take is on ScoreView (TakeStaff); each feature NoteStaff drew is a passing check here.
  const ts = readFileSync('src/ui/TakeStaff.tsx', 'utf8');
  const ml = readFileSync('src/ui/markLayer.ts', 'utf8');
  const dt = readFileSync('src/ui/DrillTake.tsx', 'utf8');
  const css = readFileSync('src/feedback.css', 'utf8');

  it('timing ticks: early / late ticks off the click (their length by dev and the window), a soft tick inside the window, the last take faded under them', () => {
    // the take gives each note its dev (ms off the click), by piece note
    const d = oneHand;
    const dp = drillPiece(d);
    const rs = d.notes.slice(0, 4).map((n, i) => ({ exp: n, ok: true, played: { pitch: n.pitch, t: 0, vel: 80 }, dev: [0, 30, -90, 120][i] })) as unknown as NoteResult[];
    const { marks, devs } = takeMarks(d, dp, rs, 40);
    expect([0, 1, 2, 3].map((i) => marks.get(dp.noteOf[i]))).toEqual(['ok', 'ok', 'early', 'late']);
    expect([0, 1, 2, 3].map((i) => devs.get(dp.noteOf[i]))).toEqual([0, 30, -90, 120]);
    // a right note 30 ms late in a 40 ms window: the faint soft tick; 10 ms: none; the tick grows from the window's edge
    expect(softTick(30, 40)).toBe('late');
    expect(softTick(-25, 40)).toBe('early');
    expect(softTick(10, 40)).toBeNull();
    expect(tickLen(120, 40)).toBeGreaterThan(tickLen(50, 40));
    // ScoreView draws them in their own layers (the result, the live take, the last take faded first, under the rest)
    expect(sv).toMatch(/drawTicks\(svg, spots\(marks, devs, win\), 'mk-ticks'\)/);
    expect(sv).toMatch(/drawTicks\(svg, spots\(live, liveDevs, win\), 'mk-live-ticks'\)/);
    expect(sv).toMatch(/drawTicks\(svg, prior && !live\?\.size \? spots\(new Map\(prior\.marks\), prior\.devs, prior\.win\) : \[\], 'mk-prior'\)/);
    expect(ml).toMatch(/const st = layer !== 'mk-prior' && s\.mark === 'ok' \? softTick\(s\.dev, s\.win\) : null;/);
    expect(ml).toMatch(/if \(layer === 'mk-prior'\) svg\.insertBefore\(g, svg\.firstChild\);/);
    expect(ts).toMatch(/prior=\{pr \?\? undefined\}|prior=\{pr\}/);
  });

  it('the preview lights the sounding heads in their hand\'s tone (lit), the same tones as the tab\'s preview', () => {
    expect(sv).toMatch(/const on = lit \? own\.find\(\(i\) => lit\.has\(i\)\) : undefined;/);
    expect(ts).toMatch(/lit=\{lit\}/);
    expect(css).toMatch(/\[data-lit='R'\][^{]*\{ fill: var\(--pv-r\); stroke: var\(--pv-r\); \}/);
    expect(css).toMatch(/\[data-lit='L'\][^{]*\{ fill: var\(--pv-l\); stroke: var\(--pv-l\); \}/);
    expect(readFileSync('src/studio-rest.css', 'utf8')).toMatch(/\.pv-lit\.pv-r \{\s+fill: var\(--pv-r\);/);
  });

  it('extras: a small ✕ above the staff where a note not in the score was played, and its legend entry', () => {
    expect(sv).toMatch(/drawExtras\(svg, pts\.map\(\(p\) => p\.x\), pts\.map\(\(p\) => p\.y\)\)/);
    expect(ts).toMatch(/\.\.\.\(extras\.length \? \(\['extra'\] as const\) : \[\]\)/);
    expect(dt).toMatch(/extra: \{ en: 'Extra note', he: 'צליל נוסף' \}|'Extra note'/);
    expect(dt).toMatch(/'צליל נוסף'/);
    expect(css).toMatch(/\.mk-icon\.mk\.extra \.mk-x \{/);
  });

  it('the chord row: the chord sounding now underlined, the role dots beside its bar\'s symbol', () => {
    // the symbols are recorded with their span, so the cursor's beat finds the one sounding
    expect(sv).toMatch(/chordAnns\.push\(\{ id: ann\.getAttribute\('id'\) as string, sym, bar: b\.index, q0, q1, sys: li \}\)/);
    expect(sv).toMatch(/rect\[data-now-chord\]/);
    expect(sv).toMatch(/className=\{`cc-dot-svg \$\{d\}`\}/);
    expect(ts).toMatch(/chordDots=\{dots\}/);
    expect(css).toMatch(/\.score-view \.score-now-chord \{ fill: var\(--now\); \}/);
    // the chord row rides on the piece for a lead sheet and for a switch drill's scale lane
    const lead = find(allSpecs(families('piano')), (x) => !!x.chart?.length && x.notes.length > 0);
    expect(drillPiece(lead).piece.chords?.length).toBeGreaterThan(0);
    const laned = { ...oneHand, lane: ['C', 'G'] } as unknown as Drill;
    expect(drillPiece(laned).piece.chords?.map((c) => c.sym)).toEqual(['C', 'G']);
  });

  it('touch marks under the heads after a take (MEASUREMENT-AUDIT), by piece note', () => {
    expect(sv).toMatch(/drawTouch\(/);
    expect(ts).toMatch(/new Map<number, TouchMark>\(ms\.flatMap\(\(x\) => \(dp\.noteOf\[x\.i\] !== undefined/);
  });

  it('faded look-ahead: while a take runs the systems not being played are faded; the review pages its systems', () => {
    expect(sv).toMatch(/className="score-ahead" data-fade-sys=\{s\}/);
    expect(sv).toMatch(/r\.setAttribute\('display', s >= 0 && Number\(r\.dataset\.fadeSys\) < s \? 'inline' : 'none'\)/);
    expect(ts).toMatch(/fadeAhead=\{playing\}/);
    expect(ts).toMatch(/useLineWindow\(nSys, -1, 1, focusSys, size/);
  });

  it('the fit: two bars a phone system (one when the bars are busy, then with room after its signatures), the shared systems on a wide screen', () => {
    expect(ts).toMatch(/systemsFor\(layout, twoStaves(, compact)?\)/);
    // a scale of eighths on the grand staff (the asked hand and the grey one): one bar a system, with room after its signatures
    // (the light case, two bars a system, is checked in scoreViewNotation.test.ts)
    for (const d of [oneHand, together]) {
      const sys = phoneSystem(layoutPiece(drillPiece(d).piece), true);
      expect(sys.perLine, d.itemId).toBe(1);
      expect(sys.units ?? 0, d.itemId).toBeGreaterThanOrEqual(300);
    }
  });

  it('a drill\'s own spelling per note (ExpNote.spell) and the bass written an octave up (bass / tenor / treble clef)', () => {
    // the written name rides on the piece note; ScoreView draws that name when it is the same key
    const d = { ...oneHand, notes: oneHand.notes.map((n, i) => (i === 3 ? { ...n, spell: 'E♯' } : n)) } as Drill;
    expect(drillPiece(d).piece.notes[3].spell).toBe('E♯');
    expect(spellAs(65, 'E♯')).toEqual({ letter: 'E', acc: 1, octave: 4 });
    expect(spellAs(60, 'B♯')).toEqual({ letter: 'B', acc: 1, octave: 3 });
    expect(spellAs(64, 'F♭')).toEqual({ letter: 'F', acc: -1, octave: 4 });
    expect(spellAs(65, 'F♭')).toBeNull(); // a name that is not this pitch is never used
    expect(sv).toMatch(/spellNote\(m, name, key/);
    // the bass: written 12 up, in its clef
    const dp = drillPiece(oneHand, 12);
    expect(dp.noteOf.map((i) => dp.piece.notes[i].midi)).toEqual(oneHand.notes.map((n) => n.pitch + 12));
    expect(ts).toMatch(/const written = bass \? 12 : 0;/);
    expect(ts).toMatch(/drill\.spec\.kind === 'tenor' \? 'tenor' : drill\.spec\.kind === 'treble' \? 'treble' : 'bass'/);
  });

  it('the grey other hand\'s legend under the take', () => {
    expect(ts).toMatch(/<AlongLegend other=\{along\} lang=\{lang\} graded=\{!!alongGraded\} marks=\{kinds\} touch=\{touch \? \[\.\.\.new Set\(touch\.values\(\)\)\] : undefined\} land=/);
  });

  it('the legend\'s early / late heads are the staff\'s colours (--fb-early / --fb-late), one colour per mark', () => {
    expect(css).toMatch(/:root:root:root \.mk-icon\.mk\.early \.mk-head \{ fill: var\(--fb-early\); \}/);
    expect(css).toMatch(/:root:root:root \.mk-icon\.mk\.late \.mk-head \{ fill: var\(--fb-late\); \}/);
    const path = readFileSync('src/path.css', 'utf8');
    for (const k of ['early', 'late']) expect(path).toContain(`.vf-notehead[data-mark='${k}'] > path:first-of-type { fill: var(--fb-${k}); stroke: var(--fb-${k}); }`);
  });

  it('chord symbols in the app font at 15 px (never VexFlow\'s Arial 13)', () => {
    expect(sv).toMatch(/new VF\.Annotation\(sym\)\.setFont\(CHORD_FONT, 15, 'bold'\)/);
    expect(sv).toMatch(/const CHORD_FONT = 'Rubik';/);
    expect(css).toMatch(/\.score-view \.vf-annotation\[data-chord\] text \{ font-family: var\(--font\);/);
    // one chord row a system: every symbol on the highest one's line (never one per chord's height, never on the staff)
    expect(sv).toMatch(/for \(const \{ c, bb \} of drawn\) rowY\.set\(c\.sys, Math\.min\(rowY\.get\(c\.sys\) \?\? Infinity, bb\.y\)\);/);
    expect(sv).toMatch(/g\.setAttribute\('transform', `translate\(0 \$\{dy\.toFixed\(2\)\}\)`\)/);
  });

  it('the old drill staff is gone: no NoteStaff, DrillStaff, ReadingStaff or their CSS', () => {
    expect(readFileSync('src/ui/NoteViews.tsx', 'utf8')).not.toMatch(/function NoteStaff\b/);
    expect(dt).not.toMatch(/function DrillStaff\b|useStaffRoom|usePhoneFit|marksFitPx/);
    for (const f of ['src/feedback.css', 'src/path.css', 'src/drills.css', 'src/desktop.css', 'src/studio-screens.css']) expect(readFileSync(f, 'utf8'), f).not.toMatch(/\.note-staff\b|\.staff-chord\b|\.ht-system\b|data-fit-tight/);
  });
});

describe('held notes: a second voice, as the old drill staff drew them (coordinator 2026-12-21)', () => {
  it('fingers-3 "held": the held note sounds whole in its own voice under the moving line, never re-struck or tied at each onset', () => {
    for (const hands of ['R', 'L'] as const) {
      const d = generate({ family: 'fingers', kind: 'held', hands, key: 0, tempo: 80 } as DrillSpec);
      const { piece } = drillPiece(d);
      const bar = layoutPiece(piece)[0];
      const v1 = bar.hands[hands];
      const v2 = bar.hands2?.[hands] ?? [];
      // the held C: two halves in voice 2 (stems down), one head each, no ties; the line of 8ths in voice 1
      expect(v2.map((e) => [e.at, e.dur, e.midis.length, e.tie]), hands).toEqual([[0, 2, 1, false], [2, 2, 1, false]]);
      expect(v1.every((e) => e.dur === 0.5 && e.midis.length === 1 && !e.heldIn && !e.tie), hands).toBe(true);
      // every graded note still has its own head (the marks)
      expect(new Set([...v1, ...v2].flatMap((e) => e.refs)).size).toBe(d.notes.filter((n) => n.hand === hands && n.beat < 4).length);
    }
  });
  it('a melody over its held chord (k-tune tn-melcomp): the chord below in voice 2, the melody in voice 1', () => {
    const d = generate({ family: 'k-tune', kind: 'tn-melcomp', hands: 'RL', option: 560, key: 0, tempo: 80 } as DrillSpec);
    const { piece } = drillPiece(d);
    const held = piece.notes.filter((n) => n.hand === 'R' && n.dur >= 4);
    expect(held.length).toBeGreaterThan(0);
    for (const n of held) {
      const over = piece.notes.filter((m) => m.hand === 'R' && m !== n && m.start > n.start && m.start < n.start + n.dur);
      if (!over.length) continue;
      expect(n.voice === 2 || over.every((m) => m.voice === 2)).toBe(true);
    }
  });
  it('a brief overlap (a trill note, a cross-rhythm) stays one voice; a drill that writes its voices keeps them', () => {
    for (const d of [generate({ family: 'fingers', kind: 'trill', hands: 'R', option: 1, perBeat: 6, key: 0, tempo: 80 } as DrillSpec)]) expect(drillPiece(d).piece.notes.some((n) => n.voice), d.itemId).toBe(false);
  });
});

describe('touch marks have a legend (coordinator 2026-12-21: every set of marks has a legend)', () => {
  it('each touch mark the staff draws has a word (he, en) and the same shape in the legend', () => {
    const dt = readFileSync('src/ui/DrillTake.tsx', 'utf8');
    const kinds = ['short', 'long', 'roll', 'flat', 'voiced', 'soft', 'thumb', 'blur', 'jump', 'peak', 'extra', 'gap', 'land'];
    const words = dt.slice(dt.indexOf('const TOUCH_WORDS'), dt.indexOf('function TouchIcon'));
    for (const k of kinds) expect(words.match(new RegExp(`\\b${k}: '`, 'g'))?.length, k).toBe(2);
    expect(dt).toMatch(/const sh = touchShape\(k, 15, 13, 5\);/);
    expect(readFileSync('src/ui/markLayer.ts', 'utf8')).toMatch(/const sh = touchShape\(s\.mark, s\.x, s\.y, s\.hw\);/);
    expect(dt).toMatch(/for \(const k of touch\) items\.push\(\{ id: `t-\$\{k\}`, mark: <TouchIcon k=\{k\} \/>/);
  });
  it('a played head is a layer over the fixed drawing: what was played never moves a written note (coordinator 2026-12-23)', () => {
    const sv = readFileSync('src/ui/ScoreView.tsx', 'utf8');
    expect(sv).not.toMatch(/roomKey|roomFor|holdRoom|opts\.room\b/);
    // the drawing's own effect depends on nothing that was played
    const deps = sv.match(/\}, \[piece, from, last, perLine, [^\]]*\]\);/)![0];
    expect(deps).not.toMatch(/played|marks|live|room/);
    // in the written head's column where it is clear (a third and more away), beside it where it is a step away
    expect(playedShift([{ dx: 0, dy: 1.5 }])).toBe(0);
    expect(Math.abs(playedShift([{ dx: 0, dy: 0.5 }]))).toBeCloseTo(1.3);
    expect(Math.abs(playedShift([{ dx: 0, dy: 0 }]))).toBeCloseTo(1.3);
    // on no written head: sixteenths three spaces apart, the next one on the played pitch
    for (const gap of [2.6, 3, 4])
      for (const next of [0, 0.5, 1]) {
        const near = [{ dx: 0, dy: 0.5 }, { dx: gap, dy: next }, { dx: -gap, dy: -next }];
        const x = playedShift(near);
        for (const o of near) expect(Math.abs(o.dy) >= 0.9 || Math.abs(o.dx - x) >= 1, `${gap} ${next}: ${x}`).toBe(true);
      }
  });
});

describe('the take staff draws once per drill (coordinator 2026-12-21: the key session rebuilt its drill each render)', () => {
  it('a drill object built anew with the same content keeps the drawing (no redraw loop)', () => {
    const ts = readFileSync('src/ui/TakeStaff.tsx', 'utf8');
    expect(ts).toMatch(/const sig = JSON\.stringify\(drill0\);/);
    expect(ts).toMatch(/const drillSame = useMemo\(\(\) => drill0, \[sig\]\);/);
    expect(ts).toMatch(/const dp = useMemo\(\(\) => drillPiece\(drill, written\), \[drill, written\]\);/);
  });
});

describe('a staff that marks no take keeps one SVG (the rhythm and reading staves; e2e reads `.rhythm-staff svg`)', () => {
  it('the ticks layer is drawn only for a take (devs, live devs, the last take, touch marks or extra notes)', () => {
    const sv = readFileSync('src/ui/ScoreView.tsx', 'utf8');
    expect(sv).toMatch(/const tickLayer = !!\(devs \|\| liveDevs \|\| prior \|\| touch \|\| extras\);/);
    expect(sv).toMatch(/\{geo && tickLayer && <svg ref=\{tickSvg\} className="score-marks"/);
  });
});

describe('a tie over a system break is drawn as two halves (coordinator 2026-12-21: a long diagonal from bar 4 to bar 5)', () => {
  it('the tie keeps the system of its first note; across a break: one half to the system end, one from the next start', () => {
    const sv = readFileSync('src/ui/ScoreView.tsx', 'utf8');
    expect(sv).toMatch(/pendingTie\[tk\] = e\.tie \? \{ sn, midis: e\.midis, li \}/);
    expect(sv).toMatch(/const cross = pt\.li !== li;/);
    expect(sv).toMatch(/\{ first_note: tie\.a, last_note: null, /);
    expect(sv).toMatch(/\{ first_note: null, last_note: tie\.b, /);
    // never one StaveTie between two notes of two systems
    expect(sv).toMatch(/const parts = tie\.cross\n?\s*\?/);
  });
});
