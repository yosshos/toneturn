import { describe, expect, it } from 'vitest';
import {
  addTakeScore, alignPcs, hearDrill, takePassed, changeChords, gradeChanges, gradeSequence, gradeWalk, isTakeSave, judgeVoicing, keepsRule, newTakeSave, newVoicingRun, playbackItem, rootsItem, slotOf, swungBeat, takeRunOver, takeRunResult,
  TAKES_PER_RUN, voicingAnswer, voicingExample, voicingItem, voicingResult, voicingSize, walkChart, walkTargets, type Played,
} from '../src/engine/instGames';
import { pcsAbove } from '../src/engine/chordPcs';
import { QUALITY_INTS } from '../src/engine/chordRecognize';
import { chordStack } from '../src/engine/voicing/build';
import { DYN_NAMES, GAME_TIERS, MEASURED_ONLY, clearsRun, gameXp, tierDef } from '../src/engine/gameTiers';
import { gameEvents } from '../src/engine/gameRating';
import { COURSE_GAMES } from '../src/ui/courseRows';
import { readFileSync } from 'node:fs';
import { GAME_STEP_GLYPH } from '../src/ui/stepGlyphs';
import { GLYPHS } from '../src/ui/Glyph';

const NEW = ['playback', 'voicingsprint', 'changerace', 'walkchanges', 'rootsear', 'harmonyhold', 'singinterval', 'kitread', 'namegroove'];
const pc = (n: number) => ((n % 12) + 12) % 12;

describe('0.76 games are wired like every game', () => {
  it('each has six tiers, a card, a glyph, a rating and a course', () => {
    for (const g of NEW) {
      const spec = GAME_TIERS[g];
      expect(spec, g).toBeTruthy();
      expect(spec.minTier).toBeUndefined();
      for (const t of DYN_NAMES) expect(spec.tiers[t].label.en.length).toBeGreaterThan(2);
      expect(readFileSync('src/ui/Arcade.tsx', 'utf8').includes(`{ id: '${g}',`), g).toBe(true);
      expect(GLYPHS[GAME_STEP_GLYPH[g]], g).toBeTruthy();
      expect(Object.values(COURSE_GAMES).some((l) => l.includes(g)), g).toBe(true);
      expect(gameEvents(g, 80, { accuracy: 80, tier: 'mf', rounds: 4 }, '2026-11-12', 's').length, g).toBeGreaterThan(0);
    }
    expect(COURSE_GAMES.keys).toEqual(expect.arrayContaining(['playback', 'voicingsprint']));
    expect(COURSE_GAMES.guitar).toContain('changerace');
    expect(COURSE_GAMES.bass).toEqual(expect.arrayContaining(['walkchanges', 'rootsear']));
    expect(COURSE_GAMES.voice).toEqual(expect.arrayContaining(['harmonyhold', 'singinterval']));
    expect(COURSE_GAMES.drums).toEqual(expect.arrayContaining(['kitread', 'namegroove']));
  });
  it('glyphs are new symbols, not reused ones', () => {
    const syms = NEW.map((g) => GAME_STEP_GLYPH[g]);
    expect(new Set(syms).size).toBe(syms.length);
    const others = Object.entries(GAME_STEP_GLYPH).filter(([k]) => !NEW.includes(k)).map(([, v]) => v);
    for (const s of syms) expect(others).not.toContain(s);
  });
  it('touch input never clears a measured game; measured runs clear; XP is capped', () => {
    for (const g of ['playback', 'walkchanges', 'rootsear', 'changerace', 'harmonyhold']) {
      expect(MEASURED_ONLY.has(g)).toBe(true);
      expect(clearsRun(g, 'mf', 400, { accuracy: 95, tier: 'mf', input: 'touch' })).toBe(false);
      expect(clearsRun(g, 'mf', 400, { accuracy: 95, tier: 'mf', input: 'mic' })).toBe(true);
      expect(clearsRun(g, 'mf', 400, { accuracy: 70, tier: 'mf', input: 'mic' })).toBe(false);
    }
    expect(clearsRun('voicingsprint', 'pp', 0, { right: 12, wrong: 1, input: 'midi' })).toBe(true);
    expect(clearsRun('voicingsprint', 'pp', 0, { right: 12, wrong: 1, input: 'touch' })).toBe(false);
    expect(gameXp('voicingsprint', 'ff', 0, { right: 40, wrong: 0 })).toBe(25);
  });
});

describe('Play It Back / Roots by Ear', () => {
  it('phrases grow with the level and are deterministic', () => {
    expect(playbackItem(5, 1).notes).toHaveLength(1);
    expect(playbackItem(5, 3).notes).toHaveLength(4);
    expect(playbackItem(5, 4).notes).toHaveLength(4);
    expect(playbackItem(5, 4).chords).toHaveLength(4);
    for (let s = 0; s < 40; s++) {
      const a = playbackItem(s, 6);
      expect(a).toEqual(playbackItem(s, 6));
      expect(a.rhythm && a.swing).toBe(true);
      expect(a.notes.length).toBeGreaterThanOrEqual(6);
      for (let k = 1; k < a.notes.length; k++) expect(a.notes[k].midi).not.toBe(a.notes[k - 1].midi);
      expect(playbackItem(s, 2).notes.length).toBeGreaterThanOrEqual(2);
    }
  });
  it('roots are the progression roots, in a bass register', () => {
    for (let lv = 1; lv <= 6; lv++)
      for (let s = 0; s < 20; s++) {
        const it = rootsItem(s * 7 + lv, lv);
        expect(it.chords!.length).toBe(it.notes.length);
        it.notes.forEach((n, i) => {
          expect(pc(n.midi)).toBe(pc(it.chords![i].root));
          expect(n.midi).toBeGreaterThanOrEqual(28);
          expect(n.midi).toBeLessThanOrEqual(39);
        });
      }
  });
  // owner 2026-12-18: the shared grader (drills/analyze.ts analyzeTake) grades the take and its clean verdict is the pass;
  // the game's any-octave rule stays (notes read in the target note's octave)
  it('grades with the shared grader: in order, any octave; rhythm counts on rhythm items; the pass is the clean verdict', () => {
    const it = playbackItem(11, 3);
    const exact: Played[] = it.notes.map((n, i) => ({ ms: i * 500, midi: n.midi + 12 }));
    const g0 = gradeSequence(it, exact, 90);
    expect(g0.score).toBe(100);
    expect(g0.clean).toBe(true);
    expect(g0.metrics.verdict).toBe('clean');
    expect(hearDrill(it, 90).spec.family).toBe('k-phrase');
    const swapped = [exact[1], exact[0], ...exact.slice(2)];
    expect(gradeSequence(it, swapped, 90).clean).toBe(false);
    const none = gradeSequence(it, [], 90);
    expect(none.score).toBe(0);
    expect(none.clean).toBe(false);
    const r = playbackItem(3, 5);
    expect(r.rhythm).toBe(true);
    const beat = 60000 / 100;
    const onTime: Played[] = r.notes.map((n) => ({ ms: n.at * beat, midi: n.midi }));
    const g = gradeSequence(r, onTime, 100);
    expect(g.clean).toBe(true);
    expect(g.score).toBe(100);
    const late = r.notes.map((n, i) => ({ ms: n.at * beat + (i % 2 ? 260 : -40), midi: n.midi }));
    expect(gradeSequence(r, late, 100).clean).toBe(false);
  });
  it('alignment counts extras', () => {
    expect(alignPcs([60, 62, 64], [60, 61, 62, 64]).extra).toBe(1);
    expect(swungBeat(1.5, true)).toBeCloseTo(1 + 2 / 3);
    expect(swungBeat(1.5, false)).toBe(1.5);
  });
});

describe('Walk the Changes', () => {
  it('charts per level: blues, ii–V–I, rhythm changes, Giant Steps', () => {
    expect(walkChart(1, 1).chords.every((c) => c.beats === 4)).toBe(true);
    expect(walkChart(1, 4).chords.every((c) => c.beats === 2)).toBe(true);
    expect(walkChart(1, 5).chords).toHaveLength(8);
    expect(walkChart(1, 6).chords.reduce((a, c) => a + c.beats, 0)).toBe(32);
  });
  it('rules: pp root on 1 and fifth on 3; mp approach on 4', () => {
    const c = walkChart(3, 1);
    const t = walkTargets(c);
    expect(t[0].rule).toBe('root');
    expect(t[2].rule).toBe('fifth');
    expect(t[1].rule).toBeNull();
    expect(keepsRule(t[0], c, 28 + pc(c.chords[0].root - 4))).toBe(true);
    expect(keepsRule(t[0], c, 28 + pc(c.chords[0].root - 4) + 1)).toBe(false);
    const m = walkChart(9, 3);
    const tm = walkTargets(m);
    expect(tm.some((x) => x.rule === 'approach')).toBe(true);
  });
  it('a line that keeps every rule in time is clean; a silent take, a late beat or a note that breaks a rule is not', () => {
    const c = walkChart(4, 2);
    const beat = 60000 / 90;
    const line: Played[] = walkTargets(c).map((t) => ({ ms: t.beat * beat + 10, midi: 36 + pcsAbove(c.chords[t.chord].root, QUALITY_INTS[c.chords[t.chord].quality])[t.rule === 'tone' ? 1 : 0] }));
    const ok = gradeWalk(c, line, 90);
    expect(ok.clean).toBe(true);
    expect(ok.score).toBe(100);
    expect(ok.marks.every((m) => m === 'hit')).toBe(true);
    const none = gradeWalk(c, [], 90);
    expect(none.clean).toBe(false);
    expect(none.score).toBe(0);
    const wrong = line.map((p) => ({ ...p, midi: p.midi + 1 }));
    const w = gradeWalk(c, wrong, 90);
    expect(w.clean).toBe(false);
    expect(w.score).toBeLessThan(100);
    expect(w.marks).toContain('wrong');
  });
});

describe('Chord Change Race', () => {
  it('chords per level, no repeat in a row', () => {
    for (let lv = 1; lv <= 6; lv++) {
      const cs = changeChords(lv * 13, lv, lv === 6 ? 2 : 4);
      expect(cs).toHaveLength(4);
      for (let i = 1; i < cs.length; i++) expect(cs[i].root === cs[i - 1].root && cs[i].quality === cs[i - 1].quality).toBe(false);
    }
  });
  it('strums on the beat and right are clean; late, another chord, unclear or missing are not', () => {
    const cs = changeChords(1, 1);
    const beat = 60000 / 70;
    expect(slotOf(cs, 10, 70)).toBe(0);
    expect(slotOf(cs, 4 * beat - 100, 70)).toBe(1);
    const on = cs.map((_, i) => ({ ms: i * 4 * beat + 20, verdict: 'right' as const, chord: i }));
    expect(gradeChanges(cs, on, 70).clean).toBe(true);
    expect(gradeChanges(cs, on, 70).score).toBe(100);
    // (a take that is late all through is a steady offset, absorbed by the shared grader: one chord late is the fault)
    const late = on.map((s, i) => (i === 2 ? { ...s, ms: s.ms + 250 } : s));
    expect(gradeChanges(cs, late, 70).clean).toBe(false);
    expect(gradeChanges(cs, [], 70).clean).toBe(false);
    expect(gradeChanges(cs, [], 70).score).toBe(0);
    const other = on.map((s, i) => (i === 1 ? { ...s, verdict: 'wrong' as const } : s));
    const o = gradeChanges(cs, other, 70);
    expect(o.clean).toBe(false);
    expect(o.marks[1]).toBe('wrong');
    const unclear = on.map((s, i) => (i === 2 ? { ...s, verdict: 'again' as const } : s));
    expect(gradeChanges(cs, unclear, 70).marks[2]).toBe('unclear');
  });
});

describe('Voicing Sprint', () => {
  it('the example spelling of every item passes its own judge', () => {
    for (let lv = 1; lv <= 6; lv++)
      for (let s = 0; s < 60; s++) {
        const it = voicingItem(s * 31 + lv, lv);
        const ex = voicingExample(it);
        expect(ex.length).toBe(voicingSize(it));
        expect(judgeVoicing(it, ex), `${lv} ${it.symbol} ${it.how.en} ${ex}`).toBe(true);
      }
  });
  it('wrong voicings fail', () => {
    const shell = voicingItem(4, 3);
    expect(judgeVoicing(shell, [60, 64, 67])).toBe(false);
    const tri = voicingItem(2, 1);
    const ex = voicingExample(tri);
    expect(judgeVoicing(tri, [ex[1], ex[2], ex[0] + 12])).toBe(false);
  });
  it('the run: wrong costs time, result carries right / wrong', () => {
    let r = newVoicingRun(9, 2, 'p');
    r = voicingAnswer(r, true);
    r = voicingAnswer(r, false);
    expect(r.right).toBe(1);
    expect(r.timeLeftMs).toBe(58_000);
    expect(voicingResult(r, 'midi').detail).toMatchObject({ right: 1, wrong: 1, tier: 'p' });
  });
});

describe('take runs', () => {
  it('every take game: no lives, the run is its takes, a take passes on its shared clean verdict; end, result', () => {
    for (const game of ['rootsear', 'playback', 'walkchanges', 'changerace', 'call5432', 'enclosure'] as const) {
      let s = newTakeSave(game, 5, 2, 85, 'p');
      expect(isTakeSave(s, game)).toBe(true);
      expect('lives' in s).toBe(false);
      // failed takes in a row (three lives used to end the run here): it goes on
      for (let i = 0; i < 2; i++) s = addTakeScore(s, 40, false);
      expect(takeRunOver(s)).toBe(false);
      expect(isTakeSave(s, game)).toBe(true);
      // a high score is not a pass without the clean verdict; a clean take passes whatever its score
      s = addTakeScore(s, 95, false);
      expect(takePassed(s, s.takes.length - 1)).toBe(false);
      while (!takeRunOver(s)) s = addTakeScore(s, 88, true);
      expect(s.takes.length).toBe(TAKES_PER_RUN[game]);
      expect(takePassed(s, s.takes.length - 1)).toBe(true);
      expect(takeRunResult(s, 'mic').detail).toMatchObject({ clean: TAKES_PER_RUN[game] - 3, tier: 'p', input: 'mic', level: 2 });
    }
  });
  it('a saved run of the old kind (lives, no verdicts) is not resumed', () => {
    expect(isTakeSave({ v: 1, game: 'walkchanges', seed: 1, level: 1, bpm: 80, takes: [50], lives: 2 }, 'walkchanges')).toBe(false);
  });
  it('the tiers and the comping voicing', () => {
    expect(chordStack(0, QUALITY_INTS.maj7)).toEqual([48, 52, 55, 59]);
    expect(tierDef('walkchanges', 'ff')?.levels).toEqual([6]);
  });
});
