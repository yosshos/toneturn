// Ten crafted improvisation takes (owner 2026-12-21, SPEC-IMPROV-FOLD §15.2–15.3): each a timing or articulation case the
// transcript must write plainly. Mechanical exercise patterns (eighths over a range, a run up, a triplet), never composed
// music. Shared by the unit tests (tests/improvQuantise.test.ts) and the dev gallery (#/dev/improvtx?v=takes).

export const TX_BPM = 132;
const MS = 60000 / TX_BPM;
/** ms → beats at ♩132. */
export const msB = (x: number) => x / MS;
/** A small fixed jitter (ms), never random: the same take every run. */
export const jit = (k: number, amp = 10) => msB(((k * 37) % 21) - 10) * (amp / 10);

export interface TxNote {
  beat: number;
  dur: number;
  midi: number;
  hand: 'R';
}
export const R = (beat: number, midi = 64, dur = 0.42): TxNote => ({ beat, dur, midi, hand: 'R' });
/** An eighth line over `beats` beats from `from`: off-beats at `ratio`, everything `late` ms late, a fixed jitter. */
export function eighths(from: number, beats: number, o: { ratio?: number | ((k: number) => number); late?: number; dur?: number; midi0?: number } = {}): TxNote[] {
  const out: TxNote[] = [];
  for (let b = 0; b < beats; b++)
    for (const h of [0, 1]) {
      const k = out.length;
      const r = typeof o.ratio === 'function' ? o.ratio(k) : (o.ratio ?? 0.5);
      out.push(R(from + b + (h ? r : 0) + msB(o.late ?? 0) + jit(k), (o.midi0 ?? 62) + ((k * 3) % 9), o.dur ?? 0.42));
    }
  return out;
}

export interface TxTake {
  id: string;
  name: { en: string; he: string };
  notes: TxNote[];
  /** The band's feel. */
  swing: boolean;
  /** Graded under chord tones only (the grace that is outside the rules), else open play. */
  strict?: true;
}
export const TX_TAKES: TxTake[] = [
  { id: 'layback', name: { en: '1. Laid back 70 ms, swung', he: '1. מאחורי הפעמה ב־70 מ״ש, בסווינג' }, notes: eighths(0, 8, { ratio: 0.64, late: 70 }), swing: true },
  { id: 'rush', name: { en: '2. Rushing 50 ms, straight, from beat 2', he: '2. ממהרים ב־50 מ״ש, ישר, מפעמה 2' }, notes: eighths(1, 8, { late: -50 }), swing: false },
  { id: 'feels', name: { en: '3. Swing, straight, swing', he: '3. סווינג, ישר, סווינג' }, notes: [...eighths(0, 8, { ratio: 0.66 }), ...eighths(10, 8, { ratio: 0.5 }), ...eighths(20, 8, { ratio: 0.66 })], swing: true },
  { id: 'loose', name: { en: '4. Loose swing (0.56–0.64)', he: '4. סווינג רופף (⁨0.56–0.64⁩)' }, notes: eighths(0, 8, { ratio: (k) => [0.56, 0.64, 0.6, 0.58, 0.62][k % 5] }), swing: true },
  { id: 'legato', name: { en: '5. Legato, then staccato', he: '5. לגאטו, ואז סטקטו' }, notes: [...eighths(0, 4, { dur: 0.46 }), ...eighths(4, 4, { dur: 0.2 })], swing: false },
  { id: 'grace', name: { en: '6. A grace a half step below', he: '6. צליל קישוט חצי טון מתחת' }, notes: [R(0, 62), R(0.5, 65), R(1 - msB(45), 68, msB(35)), R(1, 69), R(1.5, 72), R(2, 74, 1.4)], swing: true },
  { id: 'double', name: { en: '7. A double grace', he: '7. קישוט כפול' }, notes: [R(0, 60), R(1 - msB(90), 62, msB(35)), R(1 - msB(45), 63, msB(35)), R(1, 64, 0.9), R(2, 67)], swing: true },
  { id: 'strong', name: { en: '8. A grace on beat 3, outside the rules', he: '8. קישוט בפעמה 3, מחוץ לכללים' }, notes: [R(0, 65), R(1, 69), R(2 - msB(40), 61, msB(30)), R(2, 62, 0.9), R(3, 65)], swing: true, strict: true },
  { id: 'run', name: { en: '9. A 16th run', he: '9. ריצה בשש־עשריות' }, notes: Array.from({ length: 8 }, (_, k) => R(k / 4 + jit(k, 5), 60 + k, 0.22)), swing: false },
  { id: 'triplet', name: { en: '10. A triplet among swung eighths', he: '10. טריולה בין שמיניות בסווינג' }, notes: [...eighths(0, 2, { ratio: 0.64 }), R(2 + jit(1), 60), R(2 + 1 / 3 + jit(2), 62), R(2 + 2 / 3 + jit(3), 64), ...eighths(3, 2, { ratio: 0.64 })], swing: true },
];
export const txTake = (id: string): TxTake => TX_TAKES.find((t) => t.id === id)!;
