// Rhythm & meter on the keys: the `k-rhythm` family (docs/AUDIT-CONTENT-THEORY.md §ז.2 R-1, R-2, R-5; §ד.3 — the keys
// path had only 3:2 and 4:3, inside the classical "advanced" family). One continuous ladder from subdivision to
// cross-rhythm, for either track:
//
//   1 hands in time: 8ths, triplets, 16ths over the beat        5 displacement: the figure moved by an 8th / a quarter
//   2 3:2 and 4:3 between the hands (per beat)                  6 5:4, 5:3 and 7:4 between the hands (over the bar)
//   3 hemiola: the waltz bass with the right hand in twos;      7 metric modulation: the pivot value becomes the new
//     3+3+2 over 4/4                                              beat (the tempo map; the click follows)
//   4 odd meters: 5/4 (3+2), 7/8 (2+2+3, 3+2+2)
//
// Our own exercises, seeded per key and option; every take is measured (MIDI / mic) like every piano drill. Rhythm
// drills keep the click: the ladder starts slow. Pure and deterministic.

import type { Drill, DrillGoal, DrillSpec, ExpNote, FamilyId } from './types';
import type { FamilyDef, LevelDef, SpecTemplate } from './generate';
import { itemIdOf } from './generate';
import { MODULATIONS, withBarPlan } from './timeline';
import { MAJOR_KEY_NAMES } from '../keyNames';
import { withClick, type ThinClick } from './expr';
import { POP_PROGS, voiceTriads } from './keysPop';
import { pdNotes, pdPiece } from '../../content/classicalPD';

type T2 = { en: string; he: string };
const t = (en: string, he: string): T2 => ({ en, he });
const mod = (n: number, m: number): number => ((n % m) + m) % m;
const r6 = (x: number): number => Math.round(x * 1e6) / 1e6;
const NAMES = MAJOR_KEY_NAMES;
const SIG = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const MAJ = [0, 2, 4, 5, 7, 9, 11];

/** RH tonic between G3 and F♯4; LH an octave and a half lower. */
const rh = (key: number): number => (mod(key, 12) <= 6 ? 60 + mod(key, 12) : 48 + mod(key, 12));
const deg = (tonic: number, k: number): number => tonic + 12 * Math.floor(k / 7) + MAJ[mod(k, 7)];

class Notes {
  list: ExpNote[] = [];
  private cid = 0;
  add(beat: number, dur: number, hand: 'R' | 'L', pitches: number[], accent = false): void {
    const id = pitches.length > 1 ? ++this.cid : undefined;
    for (const p of pitches) this.list.push({ pitch: p, beat: r6(beat), dur: r6(dur), hand, ...(id !== undefined ? { chordId: id } : {}), ...(accent ? { accent: true } : {}) });
  }
}

function done(s: DrillSpec, n: Notes, title: T2, startBpm: number, goal: Partial<DrillGoal> = {}, meter = 4): Drill {
  const notes = n.list.slice().sort((a, b) => a.beat - b.beat || a.pitch - b.pitch);
  return {
    spec: { ...s },
    itemId: itemIdOf(s),
    title,
    notes,
    beats: r6(Math.max(...notes.map((x) => x.beat + x.dur))),
    meter,
    keySig: SIG[mod(s.key, 12)],
    goal: { evenness: true, hands: true, ...goal },
    startBpm: s.tempo ?? startBpm,
  };
}
const tk = (en: string, he: string, key: number): T2 => t(`${en} · ${NAMES[mod(key, 12)]}`, `${he} · ${NAMES[mod(key, 12)]}`);

/** The tonic triad broken upward in the RH (1 3 5 8 3 5 …). */
const triadTone = (tonic: number, i: number): number => deg(tonic, [0, 2, 4, 7, 2, 4][i % 6]);

/** One 4/4 bar of a three-value cell repeated on each beat. */
const cellBar = (cell: number[]): number[] => Array.from({ length: 4 }, () => cell).flat();
/**
 * SPEC-TIME-DEPTH §3.4 (the closed cell list: every cell is a board requirement, [V] there) as flat note-length lists, one
 * per `kr-cells` option, each 16 beats. A note that crosses a bar line is tied. 0: dotted crotchet + quaver, and a tie
 * across the bar line (Level 2); 1: the 16th cells, mixed by bar (Level 3); 2: 8th-quarter-8th and a note tied across
 * the beat (Level 5); 3: dotted 8th + 16th (Level 5).
 */
const CELLS: readonly (readonly number[])[] = [
  [1.5, 0.5, 1.5, 0.5, 1.5, 0.5, 1.5, 0.5, 1, 1, 3, 1, 1, 1],
  [...cellBar([0.5, 0.25, 0.25]), ...cellBar([0.25, 0.25, 0.5]), ...cellBar([0.25, 0.25, 0.5]), ...cellBar([0.5, 0.25, 0.25])],
  [0.5, 1, 0.5, 0.5, 1, 0.5, 0.5, 1, 0.5, 0.5, 1, 0.5, 0.5, 1.5, 1, 1, 1, 0.5, 1.5, 1],
  [...Array.from({ length: 8 }, () => [0.75, 0.25]).flat(), 0.75, 0.25, 1, 0.75, 0.25, 1, 0.75, 0.25, 1, 0.75, 0.25, 1],
];

/**
 * SPEC-TIME-DEPTH §3.3 P0.1 / P1.1 (owner Q2, 2026-12-14): the tap-along pieces — public-domain pieces of the classical
 * tier (classicalPD.ts: both hands checked note for note against a public-domain print, none an arrangement), played by
 * the app while the learner taps the beat on one key. `bars`: how much of the piece (4, then 8).
 */
export const TAP_PIECES: readonly { id: string; bars: number }[] = [
  { id: 'minuet-g', bars: 4 },
  { id: 'minuet-g', bars: 8 },
  { id: 'invention-8', bars: 8 },
  { id: 'la-candeur', bars: 8 },
  { id: 'clementi-36-1', bars: 8 },
];
/** The sparse-click steps P5.1, P6.1, P7.1, P8.1 (SPEC-TIME-DEPTH §3.3): their click (the axis table's value) and bars. */
const SPARSE: readonly { click: ThinClick; bars: number }[] = [
  { click: 'one', bars: 8 },
  { click: 'gap', bars: 16 },
  { click: 'bar2', bars: 16 },
  { click: 'bar4', bars: 16 },
  // AUDIT-PIANO-READY S4, Pulse L4 (P4.1, the fermata, still waits for its split): the same scale in 8ths with the click on
  // 1 and 3, then on 2 and 4 (Trinity G4 scales from ♩60 in 8ths, SPEC-TIME-DEPTH §3.3): the step between the half-note
  // chords with that click (L3) and the click on 1 only (L5)
  { click: '13', bars: 8 },
  { click: '24', bars: 8 },
];
/** Written tempo changes as per-bar step ratios (the `TempoChange` the click follows; §5.3): 0 a rit. over the last 2 of 8
 *  bars (P5.2); 1 rit. (bars 3–4), a tempo (bar 5), accel. (bars 7–8) (P7.2). [I] ratios. */
const TEMPO_PLANS: readonly { bar: number; ratio: number }[][] = [
  [
    { bar: 6, ratio: 0.9 },
    { bar: 7, ratio: 0.9 },
  ],
  [
    { bar: 2, ratio: 0.9 },
    { bar: 3, ratio: 0.9 },
    { bar: 4, ratio: 1 / 0.81 },
    { bar: 6, ratio: 1.08 },
    { bar: 7, ratio: 1.08 },
  ],
];

export function genKeysRhythm(s: DrillSpec): Drill {
  const key = mod(s.key, 12);
  const op = s.option ?? 0;
  const T = rh(key);
  const B = T - 12;
  const n = new Notes();
  switch (s.kind) {
    case 'kr-sub': {
      // LH quarters (root, 5th), RH the triad broken in 2 / 3 / 4 notes a beat; four bars and the closing chord.
      const per = [2, 3, 4][op % 3];
      for (let b = 0; b < 16; b++) {
        n.add(b, 1, 'L', [b % 2 ? B + 7 : B], b % 4 === 0);
        // AUDIT-KEY-SESSION-FLOW #4: the figure fits the subdivision - the 3-note cycle (1 3 5 8 3 5) in triplets, a
        // 4-note one (1 3 5 8) in 8ths and 16ths; the 3-note cycle in 8ths / 16ths crossed the beat (a hemiola)
        for (let i = 0; i < per; i++) n.add(b + i / per, 1 / per, 'R', [per === 3 ? triadTone(T, b * per + i) : deg(T, [0, 2, 4, 7][(b * per + i) % 4])], i === 0 && b % 4 === 0);
      }
      n.add(16, 2, 'L', [B]);
      n.add(16, 2, 'R', [T, deg(T, 2), deg(T, 4)]);
      const nm = [t('8ths', 'שמיניות'), t('triplets', 'טריולות'), t('16ths', 'שש-עשריות')][op % 3];
      return done(s, n, tk(`Hands in time: LH beats, RH ${nm.en}`, `ידיים בזמן: שמאל על הפעמה, ימין ${nm.he}`, key), [72, 60, 52][op % 3]);
    }
    case 'kr-poly': {
      // Per beat: 3:2 (RH triplets over LH 8ths) or 4:3 (RH 16ths over LH triplets).
      const [r, l] = op % 2 ? [4, 3] : [3, 2];
      for (let b = 0; b < 8; b++) {
        for (let i = 0; i < r; i++) n.add(b + i / r, 1 / r, 'R', [triadTone(T, b * r + i)], i === 0);
        for (let i = 0; i < l; i++) n.add(b + i / l, 1 / l, 'L', [i % 2 ? B + 7 : B], i === 0);
      }
      n.add(8, 2, 'R', [T]);
      n.add(8, 2, 'L', [B]);
      return done(s, n, tk(`${r} against ${l} between the hands`, `${r} נגד ${l} בין הידיים`, key), 48);
    }
    case 'kr-hemi': {
      if (op % 2 === 0) {
        // 3/4: LH waltz (bass, chord, chord); RH half-note chords across two bars — 1, 3, 2 (the hemiola), 8 bars.
        const I = [T, deg(T, 2), deg(T, 4)];
        const V = [deg(T, -1), deg(T, 1), deg(T, 4)];
        for (let bar = 0; bar < 8; bar++) {
          const b0 = bar * 3;
          const dom = bar % 4 >= 2;
          // Bass, then the chord above it — under the RH's register (the hands never share a key).
          n.add(b0, 1, 'L', [dom ? B - 5 : B], true);
          n.add(b0 + 1, 1, 'L', dom ? [B - 1, B + 2] : [B + 4, B + 7]);
          n.add(b0 + 2, 1, 'L', dom ? [B - 1, B + 2] : [B + 4, B + 7]);
        }
        for (let pair = 0; pair < 4; pair++) for (let k = 0; k < 3; k++) n.add(pair * 6 + k * 2, 2, 'R', pair % 2 ? V : I, k === 0);
        n.add(24, 3, 'L', [B]);
        n.add(24, 3, 'R', I);
        return withBarPlan(done(s, n, tk('Hemiola: waltz bass, the right hand in twos', 'המיולה: בס ואלס, יד ימין בשתיים', key), 88, {}, 3), [['3/4', 9]]);
      }
      // 3+3+2 over 4/4: LH quarters, RH chord stabs on 1, the "and" of 2, 4 | the "and" of 1, 3, 4.
      const I = [T, deg(T, 2), deg(T, 4)];
      const IV = [deg(T, 0), deg(T, 3), deg(T, 5)];
      const HITS = [0, 1.5, 3, 4.5, 6, 7];
      for (let rep = 0; rep < 2; rep++) {
        const c = rep ? IV : I;
        for (let b = 0; b < 8; b++) n.add(rep * 8 + b, 1, 'L', [rep ? B + 5 : B], b % 4 === 0);
        HITS.forEach((h, k) => n.add(rep * 8 + h, k === 5 ? 1 : k === 2 ? 1.5 : HITS[k + 1] - h, 'R', c, true));
      }
      n.add(16, 2, 'L', [B]);
      n.add(16, 2, 'R', I);
      return done(s, n, tk('3+3+2 over 4/4: the right hand across the bar line', '3+3+2 מעל 4/4: יד ימין מעבר לקו התיבה', key), 80);
    }
    case 'kr-odd': {
      if (op % 3 === 0) {
        // 5/4 as 3+2: the LH on the group starts (1 and 4), RH chord stabs on 2, 3 and 5 (a vamp in the Take Five shape).
        const i7 = [deg(T, 2), deg(T, 4), deg(T, 6)];
        for (let bar = 0; bar < 4; bar++) {
          const b0 = bar * 5;
          n.add(b0, 1, 'L', [B], true);
          n.add(b0 + 3, 1, 'L', [B + 7], true);
          for (const x of [1, 2, 4]) n.add(b0 + x, x === 2 ? 1 : 0.5, 'R', i7);
        }
        n.add(20, 2, 'L', [B]);
        n.add(20, 2, 'R', i7);
        return withBarPlan(done(s, n, tk('5/4 as 3+2: bass on the groups, chords between', '5/4 כ-3+2: בס על הקבוצות, אקורדים ביניהן', key), 100, {}, 5), [['5/4 3+2', 5]]);
      }
      // 7/8 (pulse 8, one drill beat = an eighth): the LH on each group start, RH chords on the other eighths.
      const groups = op % 3 === 1 ? [2, 2, 3] : [3, 2, 2];
      const starts = groups.map((_, i) => groups.slice(0, i).reduce((x, y) => x + y, 0));
      const tri = [T, deg(T, 2), deg(T, 4)];
      for (let bar = 0; bar < 4; bar++) {
        const b0 = bar * 7;
        for (let e = 0; e < 7; e++) {
          if (starts.includes(e)) n.add(b0 + e, 1, 'L', [e === 0 ? B : B + 7], true);
          else n.add(b0 + e, 1, 'R', tri);
        }
      }
      n.add(28, 2, 'L', [B]);
      n.add(28, 2, 'R', tri);
      const g = groups.join('+');
      const d = done(s, n, tk(`7/8 as ${g}: bass on the groups, chords between`, `7/8 כ-${g}: בס על הקבוצות, אקורדים ביניהן`, key), 160, {}, 7);
      return withBarPlan({ ...d, pulse: 8 as const }, [[`7/8 ${g}`, 5]]);
    }
    // SPEC-TIME-DEPTH §3.3 (owner 2026-12-14): the Subdivision steps of Levels 2–8. Patterns on a scale figure and the tonic
    // triad over a left-hand pulse, never a tune; every cell sits at or below its step's level (§3.4).
    case 'kr-cells': {
      const lens = CELLS[Math.min(CELLS.length - 1, op)];
      for (let b = 0; b < 16; b++) n.add(b, 1, 'L', [b % 2 ? B + 7 : B], b % 4 === 0);
      let at = 0;
      lens.forEach((len, i) => {
        n.add(at, len, 'R', [deg(T, [0, 1, 2, 3, 4, 3, 2, 1][i % 8])], Math.abs(at % 4) < 1e-9);
        at += len;
      });
      n.add(16, 2, 'L', [B]);
      n.add(16, 2, 'R', [T, deg(T, 2), deg(T, 4)]);
      const nm = [t('dotted crotchet + quaver, a tie over the bar line', 'רבע מנוקד + שמינית, קשת מעל קו התיבה'), t('16th cells: 8th + two 16ths, two 16ths + 8th', 'תבניות שש-עשריות: שמינית + שתי שש-עשריות ולהפך'), t('syncopation: 8th, quarter, 8th; a note tied across the beat', 'סינקופה: שמינית, רבע, שמינית; צליל קשור מעל הפעמה'), t('dotted 8th + 16th', 'שמינית מנוקדת + שש-עשרית')][Math.min(3, op)];
      return done(s, n, tk(`Rhythm cells: ${nm.en}`, `תבניות קצב: ${nm.he}`, key), 60, { evenness: false });
    }
    case 'kr-triswitch': {
      // One hand, triplets and 8ths in turn: switch every bar (0) or every beat (1); the left hand keeps the quarters.
      let i = 0;
      for (let b = 0; b < 16; b++) n.add(b, 1, 'L', [b % 2 ? B + 7 : B], b % 4 === 0);
      for (let b = 0; b < 16; b++) {
        const trip = op % 2 === 0 ? Math.floor(b / 4) % 2 === 1 : b % 2 === 1;
        const per = trip ? 3 : 2;
        for (let k = 0; k < per; k++) n.add(b + k / per, 1 / per, 'R', [deg(T, [0, 1, 2, 3, 4, 3, 2, 1][i++ % 8])], k === 0 && b % 4 === 0);
      }
      n.add(16, 2, 'L', [B]);
      n.add(16, 2, 'R', [T, deg(T, 2), deg(T, 4)]);
      const nm = op % 2 === 0 ? t('switch every bar', 'מחליפים בכל תיבה') : t('switch every beat', 'מחליפים בכל פעמה');
      return done(s, n, tk(`Triplets and 8ths in turn: ${nm.en}`, `טריולות ושמיניות לסירוגין: ${nm.he}`, key), 52, { evenness: false });
    }
    case 'kr-rit': {
      // 16ths kept even through a written rit. (bars 3–4) and the a tempo (bar 5): the tempo map follows the music.
      const lens = 4;
      for (let b = 0; b < 32; b++) n.add(b, 1, 'L', [b % 2 ? B + 7 : B], b % 4 === 0);
      for (let i = 0; i < 32 * lens; i++) n.add(i / lens, 1 / lens, 'R', [deg(T, [0, 1, 2, 3, 4, 3, 2, 1][i % 8])], i % 16 === 0);
      n.add(32, 2, 'L', [B]);
      n.add(32, 2, 'R', [T, deg(T, 2), deg(T, 4)]);
      const d = done(s, n, tk('16ths even through the rit. and the a tempo', 'שש-עשריות אחידות דרך הריט. וה-א טמפו', key), 50, { evenness: true, hands: false });
      return withBarPlan(d, [['4/4', 9]], [{ bar: 3, ratio: 0.9 }, { bar: 4, ratio: 0.9 }, { bar: 5, ratio: 1 / 0.81 }]);
    }
    case 'kr-meter': {
      // Odd, compound and cut-time bars over a left hand on the group starts; one drill beat is an eighth (pulse 8) except
      // for 2/2 and 2/4. 0: 3/8; 1: 6/8 with an anacrusis; 2: 9/8; 3: 12/8; 4: 2/2; 5: duplets in 6/8; 6: triplets in 2/4.
      const tri = [T, deg(T, 2), deg(T, 4)];
      const fig = (i: number) => triadTone(T, i);
      const close = (at: number, len: number) => {
        n.add(at, len, 'L', [B]);
        n.add(at, len, 'R', tri);
      };
      const compound = (bars: number, groupLen: number, per: number, label: string, plan: string, pickup: boolean) => {
        const off = pickup ? 1 : 0;
        if (pickup) n.add(0, 1, 'R', [deg(T, 4)]);
        let i = 0;
        for (let bar = 0; bar < bars; bar++) {
          const b0 = off + bar * per;
          for (let g = 0; g < per / groupLen; g++) n.add(b0 + g * groupLen, groupLen, 'L', [g % 2 ? B + 7 : B], g === 0);
          for (let e = 0; e < per; e++) n.add(b0 + e, 1, 'R', [fig(i++)], e === 0);
        }
        close(off + bars * per, per);
        const d = withBarPlan({ ...done(s, n, tk(label, '', key), 120, { evenness: true, hands: false }, per), pulse: 8 as const }, pickup ? [[{ num: 1, den: 8, pickup: true }, 1], [plan, bars + 1]] : [[plan, bars + 1]]);
        return d;
      };
      if (op === 0) {
        // 3/8, one beat a bar: 8ths, then 16ths
        for (let bar = 0; bar < 4; bar++) {
          n.add(bar * 3, 3, 'L', [bar % 2 ? B + 7 : B], true);
          const per = bar < 2 ? 1 : 0.5;
          for (let e = 0; e < 3 / per; e++) n.add(bar * 3 + e * per, per, 'R', [fig(bar * 6 + e)], e === 0);
        }
        close(12, 3);
        return withBarPlan({ ...done(s, n, tk('3/8: one beat a bar, 8ths then 16ths', '3/8: פעמה אחת בתיבה, שמיניות ואז שש-עשריות', key), 100, { evenness: false, hands: false }, 3), pulse: 8 as const }, [['3/8 3', 5]]);
      }
      if (op === 1) return compound(4, 3, 6, '6/8 with an anacrusis: left-hand dotted crotchets, right-hand 8ths', '6/8', true);
      if (op === 2) return compound(4, 3, 9, '9/8 as 3+3+3: left-hand dotted crotchets, right-hand broken chords', '9/8 3+3+3', false);
      if (op === 3) return compound(3, 3, 12, '12/8: four dotted crotchets a bar', '12/8 3+3+3+3', false);
      if (op === 4) {
        // 2/2 (alla breve): two beats a bar, each a half note; 8ths in the right hand
        for (let bar = 0; bar < 4; bar++) {
          for (let h = 0; h < 2; h++) n.add(bar * 4 + h * 2, 2, 'L', [h ? B + 7 : B], h === 0);
          for (let e = 0; e < 8; e++) n.add(bar * 4 + e / 2, 0.5, 'R', [fig(bar * 8 + e)], e === 0);
        }
        close(16, 4);
        return withBarPlan(done(s, n, tk('2/2 (alla breve): two beats a bar', '2/2 (אלה ברבה): שתי פעמות בתיבה', key), 90, { evenness: true, hands: false }, 4), [['2/2', 5]]);
      }
      if (op === 5) {
        // duplets in 6/8: two even notes in the time of three 8ths, mixed with straight 8ths
        const bars: number[][] = [[1, 1, 1, 1.5, 1.5], [1.5, 1.5, 1.5, 1.5], [1, 1, 1, 1, 1, 1], [1.5, 1.5, 1, 1, 1]];
        let i = 0;
        bars.forEach((lens, bar) => {
          const b0 = bar * 6;
          n.add(b0, 3, 'L', [B], true);
          n.add(b0 + 3, 3, 'L', [B + 7]);
          let at = b0;
          for (const len of lens) {
            n.add(at, len, 'R', [fig(i++)], at === b0);
            at += len;
          }
        });
        close(24, 6);
        return withBarPlan({ ...done(s, n, tk('Duplets in 6/8, mixed with straight 8ths', 'דופלות ב-6/8, בשילוב שמיניות רגילות', key), 120, { evenness: false, hands: false }, 6), pulse: 8 as const }, [['6/8', 5]]);
      }
      // 6: triplets in 2/4 (quarter pulse): a beat of triplets, a beat of 8ths, in turn
      let i = 0;
      for (let bar = 0; bar < 4; bar++) {
        n.add(bar * 2, 2, 'L', [bar % 2 ? B + 7 : B], true);
        for (let beat = 0; beat < 2; beat++) {
          const trip = (bar + beat) % 2 === 0;
          const per = trip ? 3 : 2;
          for (let k = 0; k < per; k++) n.add(bar * 2 + beat + k / per, 1 / per, 'R', [fig(i++)], k === 0 && beat === 0);
        }
      }
      close(8, 2);
      return withBarPlan(done(s, n, tk('Triplets in 2/4: a beat of triplets, a beat of 8ths', 'טריולות ב-2/4: פעמה של טריולות, פעמה של שמיניות', key), 66, { evenness: false, hands: false }, 2), [['2/4', 5]]);
    }
    case 'kr-displace': {
      // A one-bar RH figure (stabs on 1, the "and" of 2, 4), twice in place, then moved later by an 8th (op 0) or a
      // quarter (op 1); the LH keeps the quarters, so the shift is heard against the beat.
      const shift = op % 2 ? 1 : 0.5;
      const FIG = [0, 1.5, 3];
      const c = [deg(T, 2), deg(T, 4), deg(T, 7)];
      for (let b = 0; b < 16; b++) n.add(b, 1, 'L', [b % 2 ? B + 7 : B], b % 4 === 0);
      // (a stab moved onto the final chord's downbeat — beat 4 moved by a quarter — joins that chord: written apart it doubled
      // the chord's E and G at one time, two heads in one column and keys that can't be played twice at once)
      let onEnd = false;
      for (let bar = 0; bar < 4; bar++)
        for (const f of FIG) {
          const at = bar * 4 + f + (bar >= 2 ? shift : 0);
          if (at >= 16 - 1e-6) onEnd = true;
          else n.add(at, 0.5, 'R', c, true);
        }
      n.add(16, 2, 'L', [B]);
      n.add(16, 2, 'R', onEnd ? [...new Set([T, deg(T, 2), deg(T, 4), ...c])].sort((x, y) => x - y) : [T, deg(T, 2), deg(T, 4)]);
      const nm = op % 2 ? t('a quarter', 'ברבע') : t('an 8th', 'בשמינית');
      return done(s, n, tk(`Displacement: the figure moved by ${nm.en}`, `הזזה: הדמות זזה ${nm.he}`, key), 76);
    }
    case 'kr-cross': {
      // Over the whole bar: the LH on the beat, the RH n even notes per bar (5:4, 5:3 in 3/4, 7:4); 3 bars + the chord.
      const C = [
        { r: 5, over: 4 },
        { r: 5, over: 3 },
        { r: 7, over: 4 },
      ][op % 3];
      for (let bar = 0; bar < 3; bar++) {
        const b0 = bar * C.over;
        for (let k = 0; k < C.over; k++) n.add(b0 + k, 1, 'L', [k % 2 ? B + 7 : B], k === 0);
        for (let i = 0; i < C.r; i++) n.add(b0 + (i * C.over) / C.r, C.over / C.r, 'R', [triadTone(T, bar * C.r + i)], i === 0);
      }
      n.add(3 * C.over, 2, 'L', [B]);
      n.add(3 * C.over, 2, 'R', [T]);
      const d = done(s, n, tk(`${C.r} against ${C.over} over the bar`, `${C.r} נגד ${C.over} על פני התיבה`, key), 44, {}, C.over);
      return C.over === 3 ? withBarPlan(d, [['3/4', 4]]) : d;
    }
    // SPEC-TIME-DEPTH §3.3 Pulse (owner 2026-12-14): a steady beat on technical material (five-finger figures, scales,
    // the pop progressions), with the level's click from the axis table (expr.ts withClick); the tap-along steps play a
    // public-domain piece. Nothing composed. No accent marks: accents are not an axis of Pulse items (§4.3), and the
    // tap's stronger beat 1 is asked, never measured.
    case 'kr-tap': {
      const tp = TAP_PIECES[Math.min(TAP_PIECES.length - 1, op)];
      const p = pdPiece(tp.id)!;
      const m = p.meter;
      const end = tp.bars * m;
      // the tonic inside the treble staff (E4 to D♯5): one key, no ledger lines
      const tap = 64 + mod(p.tonic - 64, 12);
      for (let b = 0; b < end; b++) n.add(b, 1, 'R', [tap]);
      const listen = pdNotes(p)
        .filter((x) => x.start < end - 1e-9)
        .map((x) => ({ beat: r6(x.start), dur: r6(Math.min(x.dur, end - x.start)), midi: [x.midi], inst: 'piano' as const }));
      // (the bar count is one unit: a no-break space keeps "(8 bars)" on one line in both languages)
      const title = t(`Tap the beat: ${p.title.en} (${tp.bars}\u00a0bars)`, `הקישו על הפעמה: ${p.title.he} (${tp.bars}\u00a0תיבות)`);
      const d0 = done({ ...s, hands: 'R' }, n, title, 80, { evenness: true, hands: false }, m);
      const d = { ...d0, keySig: SIG[mod(p.tonic, 12)], listen: { notes: listen, windows: [], ask: t('The app plays the piece; you tap the beat on one key.', 'האפליקציה מנגנת את היצירה; אתם מקישים את הפעמה בקליד אחד.') } };
      return m === 4 ? d : withBarPlan(d, [[`${m}/4`, tp.bars]]);
    }
    case 'kr-beat': {
      if (op < 4) {
        // P0.2: quarters on a five-finger figure, one hand (4 bars, then 8), a whole note to end
        const h = op % 2 ? 'L' : 'R';
        const base = h === 'R' ? T : B;
        const bars = op < 2 ? 4 : 8;
        const FIG = [
          [0, 1, 2, 3],
          [4, 3, 2, 1],
        ];
        for (let bar = 0; bar < bars - 1; bar++) FIG[bar % 2].forEach((k, i) => n.add(bar * 4 + i, 1, h, [deg(base, k)]));
        n.add((bars - 1) * 4, 4, h, [base]);
        const hn = h === 'R' ? t('right hand', 'יד ימין') : t('left hand', 'יד שמאל');
        return done({ ...s, hands: h }, n, tk(`Five-finger quarters, ${hn.en}, ${bars}\u00a0bars`, `רבעים על חמש אצבעות, ${hn.he}, ${bars}\u00a0תיבות`, key), 60, { evenness: true, hands: false });
      }
      // P1.2: quarters, then halves, on a one-octave scale, hands together (8 bars and the closing note)
      let at = 0;
      const both = (len: number, k: number) => {
        n.add(at, len, 'R', [deg(T, k)]);
        n.add(at, len, 'L', [deg(B, k)]);
        at += len;
      };
      for (const k of [0, 1, 2, 3, 4, 5, 6, 7, 7, 6, 5, 4, 3, 2, 1, 0]) both(1, k);
      for (const k of [0, 1, 2, 3, 4, 5, 6, 7]) both(2, k);
      both(4, 7);
      return done(s, n, tk('Quarters, then halves, hands together', 'רבעים ואז חצאים, בשתי ידיים', key), 60, { evenness: true, hands: true });
    }
    case 'kr-rests': {
      // P2.1: a scale line in quarters with rests of 1–2 beats; each entry after a rest falls on the beat
      const h = op % 2 ? 'L' : 'R';
      const base = h === 'R' ? T : B;
      const BARS = [
        [1, 1, 1, 1],
        [1, 1, 1, 0],
        [1, 1, 1, 1],
        [1, 1, 0, 0],
        [1, 1, 1, 1],
        [1, 0, 1, 1],
        [1, 1, 1, 0],
      ];
      const LINE = [0, 1, 2, 3, 4, 5, 6, 7, 6, 5, 4, 3, 2, 1];
      let i = 0;
      BARS.forEach((bar, bi) => bar.forEach((on, b) => on && n.add(bi * 4 + b, 1, h, [deg(base, LINE[i++ % LINE.length])])));
      n.add(BARS.length * 4, 4, h, [base]);
      const hn = h === 'R' ? t('right hand', 'יד ימין') : t('left hand', 'יד שמאל');
      return done({ ...s, hands: h }, n, tk(`Rests counted: scale line, ${hn.en}`, `סופרים שתיקות: קו סולם, ${hn.he}`, key), 60, { evenness: false, hands: false });
    }
    case 'kr-prog':
    case 'kr-tempo': {
      // P3.2 / P5.2 / P7.2: a pop progression in half-note chords, the root in the left hand, one chord a bar, twice
      const prog = POP_PROGS[s.kind === 'kr-prog' ? (op % 2 ? 2 : 0) : op % 2 ? 3 : 1];
      const degs = [...prog.degs, ...prog.degs];
      const rhs = voiceTriads(key, [...degs, 0]);
      const root = (d: number) => 40 + mod(key + MAJ[mod(d, 7)] - 40, 12);
      // op 2 / 3 of kr-prog (Pulse L4, AUDIT-PIANO-READY S4): the chords in quarters, the root in half notes under them
      const quarters = s.kind === 'kr-prog' && op >= 2;
      degs.forEach((d, bar) => {
        for (const h of [0, 2]) n.add(bar * 4 + h, 2, 'L', [root(d)]);
        for (const h of quarters ? [0, 1, 2, 3] : [0, 2]) n.add(bar * 4 + h, quarters ? 1 : 2, 'R', rhs[bar]);
      });
      n.add(degs.length * 4, 4, 'L', [root(0)]);
      n.add(degs.length * 4, 4, 'R', rhs[degs.length]);
      if (s.kind === 'kr-prog') {
        const k: ThinClick = op % 2 ? '24' : '13';
        const nm = k === '24' ? t('click on 2 and 4', 'קליק על 2 ו־4') : t('click on 1 and 3', 'קליק על 1 ו־3');
        // (the progression never breaks at its dashes: word joiners keep "I–vi–IV–V" on one line)
        const pn = prog.name.replace(/–/g, '\u2060–\u2060');
        const kd = quarters ? t('Quarter-note chords', 'אקורדים ברבעים') : t('Half-note chords', 'אקורדים בחצאים');
        const d = done(s, n, tk(`${kd.en}, ${nm.en}: ${pn}`, `${kd.he}, ${nm.he}: ${pn}`, key), 60, { evenness: true, hands: true });
        return withClick(d, k);
      }
      const nm = op % 2 ? t('rit., a tempo, accel.', 'האטה, חזרה לטמפו, האצה') : t('a rit. at the end', 'האטה בסוף');
      const d = done(s, n, tk(`Chords, ${nm.en}`, `אקורדים, ${nm.he}`, key), 60, { evenness: true, hands: true });
      return withBarPlan(d, [['4/4', degs.length + 1]], TEMPO_PLANS[op % 2]);
    }
    case 'kr-sparse': {
      // P5.1 / P6.1 / P7.1 / P8.1: a one-octave scale in 8ths, hands together, with the level's sparse click
      const sp = SPARSE[Math.min(SPARSE.length - 1, op)];
      const UPDOWN = [0, 1, 2, 3, 4, 5, 6, 7, 7, 6, 5, 4, 3, 2, 1, 0];
      for (let i = 0; i < sp.bars * 8; i++) {
        const k = UPDOWN[i % 16];
        n.add(i / 2, 0.5, 'R', [deg(T, k)]);
        n.add(i / 2, 0.5, 'L', [deg(B, k)]);
      }
      n.add(sp.bars * 4, 4, 'R', [T]);
      n.add(sp.bars * 4, 4, 'L', [B]);
      const say = { '13': t('click on 1 and 3', 'קליק על 1 ו־3'), '24': t('click on 2 and 4', 'קליק על 2 ו־4'), one: t('click on 1 only', 'קליק רק על 1'), gap: t('click every other bar', 'קליק בתיבה כן, בתיבה לא'), bar2: t('click on 1 every 2\u00a0bars', 'קליק על 1 כל 2\u00a0תיבות'), bar4: t('click on 1 every 4\u00a0bars', 'קליק על 1 כל 4\u00a0תיבות') }[sp.click as '13' | '24' | 'one' | 'gap' | 'bar2' | 'bar4'];
      const d = done(s, n, tk(`Scale in 8ths, ${say.en}`, `סולם בשמיניות, ${say.he}`, key), 60, { evenness: true, hands: true });
      return withClick(d.beats > 32 ? { ...d, paged: true } : d, sp.click);
    }
    case 'kr-mod': {
      // Metric modulation: two bars, then the pivot value becomes the new quarter (the tempo map; the click follows).
      // 0 triplet quarter → quarter (× 3/2), 1 dotted 8th → quarter (× 4/3), 2 quarter → triplet quarter (× 2/3).
      const [a, b, ratio] = op % 3 === 1 ? [0.75, 1, MODULATIONS.dottedEighthToQuarter] : op % 3 === 2 ? [1, 2 / 3, MODULATIONS.quarterToTripletQuarter] : [2 / 3, 1, MODULATIONS.tripletQuarterToQuarter];
      let i = 0;
      for (let x = 0; x < 8 - 1e-9; x += a) n.add(x, a, 'R', [deg(T, [0, 1, 2, 3, 4, 3, 2, 1][i++ % 8])], Math.abs(x) < 1e-9);
      for (let x = 8; x < 16 - 1e-9; x += b) n.add(x, b, 'R', [deg(T, [4, 5, 4, 3, 2, 3, 2, 1][i++ % 8])], Math.abs(x - 8) < 1e-9);
      for (const bar of [0, 1, 2, 3]) n.add(bar * 4, 4, 'L', [bar % 2 ? B + 7 : B]);
      n.add(16, 2, 'R', [T]);
      n.add(16, 2, 'L', [B]);
      const nm = op % 3 === 1 ? t('the dotted 8th becomes the new beat', 'השמינית המנוקדת הופכת לפעמה החדשה') : op % 3 === 2 ? t('the beat becomes the new triplet quarter', 'הפעמה הופכת לרבע הטריולה החדש') : t('the triplet quarter becomes the new beat', 'רבע הטריולה הופך לפעמה החדשה');
      const d = done(s, n, tk(`Metric modulation: ${nm.en}`, `מודולציה מטרית: ${nm.he}`, key), 72, { prog: { tempoRatio: { tol: 0.03, landMs: 40 } } });
      return withBarPlan(d, [['4/4', 5]], [{ bar: 2, ratio }]);
    }
  }
  throw new Error(`Unknown k-rhythm kind ${s.kind}`);
}

/** The k-rhythm family (both emphases): 7 levels, start → target tempo (♩; 7/8 counts eighths) per item. */
export function keysRhythmFamily(): FamilyDef {
  const fam: FamilyId = 'k-rhythm';
  const K = (kind: string, option: number, tempo: number): SpecTemplate => ({ family: fam, kind, hands: 'RL', option, tempo });
  const L = (level: number, en: string, he: string, specs: SpecTemplate[], keys: number[], tempo: [number, number]): LevelDef => ({ id: `k-rhythm-${level}`, level, title: t(en, he), specs, keys, tempo });
  return {
    id: fam,
    title: t('Rhythm & meter', 'קצב ומשקל'),
    levels: [
      L(1, 'Hands in time: 8ths, triplets, 16ths over the beat', 'ידיים בזמן: שמיניות, טריולות ושש-עשריות מעל הפעמה', [K('kr-sub', 0, 66), K('kr-sub', 1, 56), K('kr-sub', 2, 50)], [0, 7, 5], [50, 90]),
      L(2, '3 against 2 and 4 against 3', '3 נגד 2 ו-4 נגד 3', [K('kr-poly', 0, 44), K('kr-poly', 1, 40)], [0, 7, 5], [40, 72]),
      L(3, 'Hemiola: the waltz in twos, 3+3+2 over 4/4', 'המיולה: ואלס בשתיים, 3+3+2 מעל 4/4', [K('kr-hemi', 0, 80), K('kr-hemi', 1, 66)], [0, 7, 5, 2], [66, 120]),
      L(4, 'Odd meters: 5/4 (3+2) and 7/8', 'משקלים אי-זוגיים: 5/4 (3+2) ו-7/8', [K('kr-odd', 0, 90), K('kr-odd', 1, 150), K('kr-odd', 2, 150)], [2, 7, 0, 9], [90, 160]),
      L(5, 'Displacement: the figure moves by an 8th, by a quarter', 'הזזה: הדמות זזה בשמינית, ברבע', [K('kr-displace', 0, 70), K('kr-displace', 1, 70)], [0, 5, 7, 10], [70, 116]),
      L(6, '5:4, 5:3 and 7:4 between the hands', '5:4, 5:3 ו-7:4 בין הידיים', [K('kr-cross', 0, 40), K('kr-cross', 1, 44), K('kr-cross', 2, 40)], [0, 7, 5], [40, 72]),
      L(7, 'Metric modulation', 'מודולציה מטרית', [K('kr-mod', 0, 66), K('kr-mod', 1, 66), K('kr-mod', 2, 80)], [0, 5, 7, 2], [66, 100]),
      // SPEC-TIME-DEPTH §3.3 (owner 2026-12-14): the Subdivision steps (ids are the spec's proposals, renumbered to follow
      // the existing seven); the content tiers are overrides (contentTier.ts).
      L(8, 'Rhythm cells: dotted crotchet + quaver, a tie over the bar line', 'תבניות קצב: רבע מנוקד + שמינית, קשת מעל קו התיבה', [K('kr-cells', 0, 60)], [0, 7, 5], [50, 90]),
      L(9, 'Rhythm cells: 16th cells, and 3/8', 'תבניות קצב: שש-עשריות ו-3/8', [K('kr-cells', 1, 52), K('kr-meter', 0, 100)], [0, 7, 5], [50, 90]),
      L(10, '6/8 with an anacrusis', '6/8 עם פתיחה באנקרוזה', [K('kr-meter', 1, 120)], [0, 7, 5], [100, 176]),
      L(11, 'Syncopation, and the dotted 8th with a 16th', 'סינקופה, ושמינית מנוקדת עם שש-עשרית', [K('kr-cells', 2, 60), K('kr-cells', 3, 56)], [0, 7, 5], [50, 90]),
      L(12, 'Triplets and 8ths in turn, one hand', 'טריולות ושמיניות לסירוגין ביד אחת', [K('kr-triswitch', 0, 52), K('kr-triswitch', 1, 50)], [0, 7, 5], [50, 90]),
      L(13, '9/8 as 3+3+3', '9/8 כ-3+3+3', [K('kr-meter', 2, 120)], [0, 7, 5], [100, 190]),
      L(14, '16ths kept even through the rit. and the a tempo', 'שש-עשריות אחידות דרך הריט. וה-א טמפו', [K('kr-rit', 0, 50)], [0, 7, 5], [50, 80]),
      L(15, 'Duplets, triplets in 2/4, 12/8 and 2/2', 'דופלות, טריולות ב-2/4, 12/8 ו-2/2', [K('kr-meter', 5, 120), K('kr-meter', 6, 66), K('kr-meter', 3, 120), K('kr-meter', 4, 90)], [0, 7, 5], [60, 120]),
      // SPEC-TIME-DEPTH §3.3 (owner 2026-12-14): the Pulse steps, one level per step (the content tiers are overrides,
      // contentTier.ts). P4.1 (the pause, then a tempo) waits for the fermata split (§5.3).
      L(16, 'Tap the beat along a piece in 3/4', 'הקשה על הפעמה לצד יצירה ב-3/4', [K('kr-tap', 0, 80), K('kr-tap', 1, 80), K('kr-tap', 2, 80)], [0], [80, 112]),
      L(17, 'The beat: quarters on five fingers, each hand', 'הפעמה: רבעים על חמש אצבעות, כל יד', [K('kr-beat', 0, 60), K('kr-beat', 1, 60), K('kr-beat', 2, 60), K('kr-beat', 3, 60)], [0, 7, 5], [60, 108]),
      L(18, 'Tap the beat along a piece in 3/4 or 4/4', 'הקשה על הפעמה לצד יצירה ב-3/4 או ב-4/4', [K('kr-tap', 1, 80), K('kr-tap', 3, 80), K('kr-tap', 4, 80)], [0], [80, 112]),
      L(19, 'The beat: quarters and halves, one octave hands together', 'הפעמה: רבעים וחצאים, אוקטבה בשתי ידיים', [K('kr-beat', 4, 60)], [0, 7, 5, 2], [60, 120]),
      L(20, 'Rests counted: back in on the beat', 'סופרים שתיקות: חוזרים על הפעמה', [K('kr-rests', 0, 60), K('kr-rests', 1, 60)], [0, 7, 5, 2], [60, 132]),
      L(21, 'Half-note chords with the click on 1 and 3, or 2 and 4', 'אקורדים בחצאים עם קליק על 1 ו-3, או על 2 ו-4', [K('kr-prog', 0, 60), K('kr-prog', 1, 60)], [0, 7, 5, 2], [60, 96]),
      L(22, 'The click on 1 only; a rit. at the end', 'קליק רק על 1; האטה בסוף', [K('kr-sparse', 0, 60), K('kr-tempo', 0, 60)], [0, 7, 5, 2], [60, 110]),
      L(23, 'A bar with the click, a bar without', 'תיבה עם קליק ותיבה בלי', [K('kr-sparse', 1, 72)], [0, 7, 5, 2], [72, 120]),
      L(24, 'The click every 2 bars; rit., a tempo, accel.', 'קליק כל 2 תיבות; האטה, חזרה לטמפו, האצה', [K('kr-sparse', 2, 72), K('kr-tempo', 1, 60)], [0, 7, 5, 2], [72, 130]),
      L(25, 'The click every 4 bars', 'קליק כל 4 תיבות', [K('kr-sparse', 3, 72)], [0, 7, 5, 2], [72, 140]),
      // AUDIT-PIANO-READY S4, Pulse L4: a scale in 8ths and the pop chords in quarters, the click on 1 and 3 or on 2 and 4
      L(26, 'Steady 8ths with the click on 1 and 3, or on 2 and 4', 'שמיניות יציבות עם קליק על 1 ו־3, או על 2 ו־4', [K('kr-sparse', 4, 60), K('kr-sparse', 5, 60)], [0, 7, 5, 2], [60, 100]),
      L(27, 'Pop changes on every beat, the click on 1 and 3, or on 2 and 4', 'מהלך פופ על כל פעמה, קליק על 1 ו־3, או על 2 ו־4', [K('kr-prog', 2, 60), K('kr-prog', 3, 60)], [0, 7, 5, 2], [60, 100]),
    ],
  };
}
