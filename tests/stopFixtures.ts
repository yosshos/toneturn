// A line of even eighths, played as written or with faults, for the stopped-take tests (docs/SPEC-STOPPED-TAKES.md).
import type { Drill, ExpNote, PlayedNote } from '../src/engine/drills/types';

export const STOP_BPM = 80;
const SCALE = [48, 50, 52, 53, 55, 57, 59, 60, 62, 64, 65, 67, 69, 71, 72];
export const lineNotes = (n: number): ExpNote[] => Array.from({ length: n }, (_, i) => {
  const span = 2 * (SCALE.length - 1);
  const k = i % span;
  return { beat: i * 0.5, dur: 0.5, pitch: SCALE[k < SCALE.length ? k : span - k], hand: 'R' as const };
});
export const drillOf = (notes: ExpNote[], over: Partial<Drill> = {}): Drill => ({
  itemId: 'k-scale-1', title: { en: 't', he: 't' }, tip: { en: '', he: '' }, startBpm: STOP_BPM, targetBpm: STOP_BPM, bpm: STOP_BPM, keySig: 'C',
  spec: { itemId: 'k-scale-1', family: 'k-scale', key: 0, hands: 'R' }, notes, beats: Math.ceil(Math.max(...notes.map((n) => n.beat + n.dur))), meter: 4, goal: { hands: false, evenness: true }, ...over,
} as unknown as Drill);
export const perfect = (ns: readonly ExpNote[], bpm = STOP_BPM): PlayedNote[] => ns.map((n) => ({ pitch: n.pitch, on: (n.beat * 60000) / bpm, off: ((n.beat + n.dur * 0.95) * 60000) / bpm, vel: 70 }));
export const wrongAt = (ps: readonly PlayedNote[], ...is: number[]): PlayedNote[] => ps.map((p, i) => (is.includes(i) ? { ...p, pitch: p.pitch + 1 } : p));
