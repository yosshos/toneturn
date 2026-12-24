// Owner report 2026-12-22 (stage 0a, live): only the left hand played was "Rule broken: Inside the changes (0/1)", a line
// through the rests "Play / rest pattern kept in 4 of 8 bars". A take that did not pass says what happened and what to do,
// with the bars; the verdicts are the grader's as they were (tests/improvShadowSweep.test.ts holds them).
import { liveNotes, txSourceOf } from '../src/ui/ImprovTranscript';
import { missGrade, noTempoPenalty } from '../src/engine/tempo/step';
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { generate } from '../src/engine/drills/generate';
import { analyzeTake, expTimeMs } from '../src/engine/drills/analyze';
import { missWhy } from '../src/engine/diagnose/missWhy';
import { stageRunsIn, STAGES } from '../src/engine/improv/stageLadder';
import { stageSpecOf } from '../src/engine/improv/stageGen';
import { withTodayLick } from '../src/engine/improv/todayLick';
import type { Drill, PlayedNote } from '../src/engine/drills/types';
import { chordToneLine, played, soloSpec, type LineNote } from './helpers/stagePerfect';

type Home = 'improvisation' | 'solo piano';
/** The stage in Improvisation (the right hand alone), or on Solo piano's row (over a comping hand). */
const stage = (i: number, minor: boolean, key = 0, home: Home = 'solo piano'): Drill => {
  const s = { ...stageSpecOf(i, minor), key };
  return withTodayLick(generate(home === 'improvisation' ? s : soloSpec(s)));
};
const code = (c: string) => STAGES.findIndex((s) => s.code === c);
const written = (d: Drill): PlayedNote[] => d.notes.map((n) => ({ pitch: n.pitch, on: expTimeMs(d, n.beat, d.startBpm), off: expTimeMs(d, n.beat + n.dur * 0.9, d.startBpm), vel: 60 }));
const take = (d: Drill, line: LineNote[]) => analyzeTake(d, d.startBpm, [...written(d), ...played(d, line)].sort((a, b) => a.on - b.on));
const inBars = (d: Drill, line: LineNote[], bars: number[]) => line.filter((n) => bars.includes(Math.floor(n.beat / (d.meter || 4)) + 1));
const plain = (s: string) => s.replace(/[⁦-⁩]/g, '');

describe("the owner's takes of stage 0a", () => {
  const d = stage(code('0a'), false);
  const line = chordToneLine(d);
  it('the right hand in bars 1–2 and 5–6 only: clean', () => expect(take(d, inBars(d, line, [1, 2, 5, 6])).verdict).toBe('clean'));
  it('only the left hand: no right-hand notes, and no rule card is broken by an empty line', () => {
    const m = take(d, []);
    expect(m.verdict).toBe('not');
    expect(missWhy(m).en).toBe('No right-hand notes. Improvise in bars 1–2 and 5–6');
    expect(plain(missWhy(m).he)).toBe('לא נשמעו צלילים ביד ימין. אלתרו בתיבות 1–2 ו־5–6');
    expect(m.improv).toEqual([]);
  });
  it('a line through all 8 bars: the rest bars by number', () => {
    const m = take(d, line);
    expect(m.verdict).toBe('not');
    expect(missWhy(m).en).toBe('You also played in the rest bars: 3–4, 7–8. Improvise only in bars 1–2 and 5–6');
    expect(plain(missWhy(m).he)).toBe('ניגנתם גם בתיבות המנוחה: 3–4, 7–8. אלתרו רק בתיבות 1–2 ו־5–6');
    expect(m.say!.bars).toEqual([3, 4, 7, 8]);
  });
  // Coordinator 2026-12-24: the tempo fell after a line that only filled its rests, and nothing on the staff showed where
  it('the notes in the rest bars are marked, the others not; the tempo holds; the aim is one short line', () => {
    const m = take(d, line);
    const marked = m.captured!.filter((n) => n.rest);
    expect([...new Set(marked.map((n) => Math.floor(n.beat / 4) + 1))]).toEqual([3, 4, 7, 8]);
    expect(marked.every((n) => n.rule === 'out')).toBe(true);
    expect(m.captured!.filter((n) => [1, 2, 5, 6].includes(Math.floor(n.beat / 4) + 1)).some((n) => n.rest)).toBe(false);
    expect([noTempoPenalty(m), missGrade(m).grade]).toEqual([true, 'hold']);
    // the staff the player sees is drawn from the notes heard, during the take and after it: the same marks there (picture 2026-12-24: they
    // were green, "by the rules")
    const heard = m.captured!.map((n) => ({ beat: n.beat, dur: n.dur, midi: n.midi }));
    expect(liveNotes(txSourceOf(d), [], heard).filter((n) => n.rule === 'out').map((n) => Math.floor(n.beat / 4) + 1)).toEqual(marked.map((n) => Math.floor(n.beat / 4) + 1));
    const w = missWhy(m);
    expect(w.aim).toEqual({ en: 'silence in the rest bars', he: 'שקט בתיבות המנוחה' });
    expect(take(d, inBars(d, line, [1, 2, 5, 6])).playRestMiss).toBeUndefined();
  });
  it('empty play bars are named', () => {
    const m = take(d, inBars(d, line, [1, 6]));
    expect(missWhy(m).en).toBe('Bars 2 and 5 were empty. Improvise in bars 1–2 and 5–6');
    expect(m.say!.bars).toEqual([2, 5]);
  });
  it('the line under middle C counts as the left hand: said so', () => {
    const m = take(d, inBars(d, line, [1, 2, 5, 6]).map((n) => ({ ...n, pitch: n.pitch - 12 })));
    expect(missWhy(m).en).toBe('Notes below middle C count as the left hand. Improvise with the right hand from middle C up, in bars 1–2 and 5–6');
    expect(plain(missWhy(m).he)).toBe('צלילים מתחת לדו האמצעי נחשבים ליד שמאל. אלתרו ביד ימין מהדו האמצעי ומעלה, בתיבות 1–2 ו־5–6');
  });
});

describe('stage 0a in Improvisation: the right hand alone', () => {
  const d = stage(code('0a'), false, 0, 'improvisation');
  const line = chordToneLine(d);
  it('the same line, the same verdict; a silent take asks for notes, never for a hand', () => {
    expect(take(d, inBars(d, line, [1, 2, 5, 6])).verdict).toBe('clean');
    expect(missWhy(take(d, [])).en).toBe('No notes of your own. Improvise in bars 1–2 and 5–6');
    expect(missWhy(take(d, line)).en).toBe('You also played in the rest bars: 3–4, 7–8. Improvise only in bars 1–2 and 5–6');
  });
  it('under middle C is the line too', () => expect(take(d, inBars(d, line, [1, 2, 5, 6]).map((n) => ({ ...n, pitch: n.pitch - 12 }))).verdict).toBe('clean'));
});

describe.each<Home>(['solo piano', 'improvisation'])('every stage in %s: a take that did not pass says what to do', (home) => {
  /** What to do: an instruction, in both languages. */
  const DO_EN = /\b(Improvise|Play|play|Stay|Land|Keep|Lock|Feel|Swing|Develop|Go on|Answer|Bring|End|Put|put|Start|Rest|rest|begins?|sounds|comes|ends|On beat 1|Chord tones on|Over each chord|Every (note|move)|Once every|In every|One of your|At least|goes somewhere|only)\b/;
  const BARE = /Rule broken|pattern kept in|No improvised notes|^Not yet|^Almost/;
  const HE_LEFT = /[A-Za-z]{4,}/; // an English sentence left in the Hebrew line
  const VARIANTS: Record<string, (d: Drill) => LineNote[]> = {
    silent: () => [],
    everyBar: (d) => chordToneLine(d),
    under: (d) => chordToneLine(d).map((n) => ({ ...n, pitch: n.pitch - 12 })),
  };
  for (const [name, mk] of Object.entries(VARIANTS))
    it(name, () => {
      let n = 0;
      STAGES.forEach((st, i) => {
        for (const minor of [false, true]) {
          if (!stageRunsIn(st, minor)) continue;
          const d = stage(i, minor, 0, home);
          const m = take(d, mk(d));
          if (name === 'silent') expect(m.verdict, `${st.code} silent`).not.toBe('clean');
          if (m.verdict === 'clean') continue;
          n++;
          const w = missWhy(m);
          expect(m.say, `${st.code} ${name}: ${m.why.en}`).toBeDefined();
          expect(w.en, `${st.code} ${name}`).toMatch(DO_EN);
          expect(w.en, `${st.code} ${name}`).not.toMatch(BARE);
          expect(w.he, `${st.code} ${name}`).toMatch(/[א-ת]/);
          expect(plain(w.he), `${st.code} ${name}`).not.toMatch(HE_LEFT);
          if (name === 'silent') expect(w.en, st.code).toMatch(/^No (right-hand notes|notes of your own)\. Improvise in /);
          if (name === 'under' && d.goal.stage!.split !== undefined && m.stage!.notes === 0 && !d.goal.stage!.lhFree) expect(w.en, st.code).toMatch(/^Notes below .* count as the left hand/);
        }
      });
      // (in Improvisation a line under middle C is the line: some of them pass)
      expect(n).toBeGreaterThan(name === 'everyBar' ? 10 : home === 'improvisation' && name === 'under' ? 40 : 60);
    });
});
