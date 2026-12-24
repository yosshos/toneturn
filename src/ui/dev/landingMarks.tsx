// MOCKUP, dev only (#/dev/rings, ui/dev/RingsGallery.tsx; owner 2026-12-24): the notes to land on, marked on the lead sheet
// at their beat before they are played. Which places are marked (`landings`) and how they are drawn (`landingLayer`), over the
// one shared staff (ScoreView's overlay). Nothing here is wired into the product, and nothing here grades.
import type { ReactNode } from 'react';
import { cursorPos, type ScoreOverlayCtx } from '../ScoreView';
import { noteName } from '../../engine/improv/transcript';

/** The three looks the owner compares: a ring, a borderless patch in the "now" yellow, a borderless patch in the app's violet. */
export type LandLook = 'ring' | 'yellow' | 'violet';
export type LandState = 'open' | 'next' | 'hit' | 'missed';
export interface Landing {
  beat: number;
  /** The accepted notes, one place each on the staff (another octave is right too). */
  midis: number[];
  state?: LandState;
  /** The note that was landed with: its place is marked instead of the asked ones when it lies in another octave. */
  played?: number;
}

const LETTERS = 'CDEFGAB';
const TOP = 5 * 7 + 3; // F5, the treble staff's top line
/** The diatonic place of a note as the key writes it (C♭5 is written on the C line, not on B's). */
export function stepOf(midi: number, fifths: number): number {
  const n = noteName(midi, fifths);
  const acc = n.includes('♯') ? 1 : n.includes('♭') ? -1 : 0;
  return (Math.floor((midi - acc) / 12) - 1) * 7 + LETTERS.indexOf(n[0]);
}

/**
 * One group per landing: every accepted note exactly once, in the staff's own octave (D4–G5, one ledger line at most for a
 * four-note chord), a third or more apart, and as near as possible to the group before it: the eye sees the
 * smallest move from chord to chord, and the group never grows into a ladder of octaves.
 */
export function landings(targets: readonly { at: number; pcs: readonly number[] }[], fifths: number): Landing[] {
  let prev: number[] | null = null;
  return targets.map((t) => {
    const places = t.pcs.map((pc) => Array.from({ length: 22 }, (_, i) => 60 + i).filter((m) => m % 12 === ((pc % 12) + 12) % 12));
    const all = places.reduce<number[][]>((acc, ms) => acc.flatMap((a) => ms.map((m) => [...a, m])), [[]]);
    const cost = (ms: number[]) => {
      const st = ms.map((m) => stepOf(m, fifths)).sort((a, b) => a - b);
      const near = st.reduce((c, s, i) => c + (i && s - st[i - 1] < 2 ? 40 : 0), 0);
      const out = st.reduce((c, s) => c + (s < 29 || s > 39 ? 12 : 0), 0);
      const mid = Math.abs(st.reduce((a, b) => a + b, 0) / st.length - 34);
      const move = prev ? st.reduce((c, s) => c + Math.min(...prev!.map((p) => Math.abs(p - s))), 0) : 0;
      return near + out + (st[st.length - 1] - st[0]) * 0.6 + mid * 0.5 + move * 0.8;
    };
    const best = all.reduce((a, b) => (cost(b) < cost(a) ? b : a));
    prev = best.map((m) => stepOf(m, fifths));
    return { beat: t.at, midis: [...best].sort((a, b) => a - b) };
  });
}

/** How far a landing may be from its beat and still count (stageMeasure: a quarter of a beat each way): the patch's width. */
const WINDOW = 0.25;

/** A beat's x on the drawn staff: the note written there; in a bar with nothing on it, the place the note will take. */
export function beatX(c: ScoreOverlayCtx, meter: number, notes: readonly { bar: number; at: number }[], beat: number): { x: number; perBeat: number; top: number } | null {
  const { geo, bars, from } = c;
  const bar = Math.floor(beat / meter + 1e-6);
  const g = geo.bars[bar - from];
  if (!g) return null;
  const x0 = g.x0 * geo.width;
  const w = (g.x1 - g.x0) * geo.width;
  // (measured on the drawn staff: a narrow bar's first note stands further in)
  const [first, all] = w < 150 ? [0.21, 0.82] : [0.1, 0.96];
  const perBeat = (w * all) / meter;
  const top = g.y0 + (geo.topLine ?? 40);
  if (!notes.some((n) => n.bar === bar)) return { x: x0 + w * first + (beat - bar * meter) * perBeat, perBeat, top };
  const p = cursorPos(geo, bars, beat - from * meter);
  return p ? { x: (p.left / 100) * geo.width, perBeat, top } : null;
}

export const Tick = ({ x, y }: { x: number; y: number }) => (
  <g data-land-mark="hit">
    <circle cx={x} cy={y} r={7.5} fill="var(--fb-right)" />
    <path d={`M${x - 3.6} ${y + 0.2} l2.6 2.7 l4.8 -5.4`} fill="none" stroke="#fff" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
  </g>
);
export const Cross = ({ x, y }: { x: number; y: number }) => (
  <g data-land-mark="missed">
    <circle cx={x} cy={y} r={6.8} fill="var(--score-paper)" stroke="var(--fb-wrong)" strokeWidth={1.7} />
    <path d={`M${x - 2.7} ${y - 2.7} l5.4 5.4 M${x + 2.7} ${y - 2.7} l-5.4 5.4`} stroke="var(--fb-wrong)" strokeWidth={1.9} strokeLinecap="round" />
  </g>
);

/** The fill of a patch: deep enough without an edge, light enough for the staff lines and the heads on it. */
const FILL: Record<'yellow' | 'violet', Record<'open' | 'next', string>> = {
  yellow: { open: 'color-mix(in srgb, var(--lemon) 78%, #fff)', next: 'var(--lemon)' },
  violet: { open: 'color-mix(in srgb, var(--lilac) 88%, #fff)', next: 'color-mix(in srgb, var(--kd-violet) 24%, var(--lilac))' },
};
const HIT = 'color-mix(in srgb, var(--fb-right) 34%, #fff)';
const MISS = 'color-mix(in srgb, var(--fb-wrong) 34%, #fff)';

/** One place marked: a ring, or a borderless patch as wide as the landing may be in time and one staff space high. */
export function LandShape({ look, state, x, y, w, sp, single }: { look: LandLook; state: LandState; x: number; y: number; w: number; sp: number; single?: boolean }) {
  if (look === 'ring') {
    const col = state === 'hit' ? 'var(--fb-right)' : state === 'missed' ? 'var(--fb-wrong)' : 'var(--kd-violet)';
    return <circle cx={x} cy={y} r={sp * (single || state === 'hit' ? 0.85 : 0.62)} fill="none" stroke={col} strokeWidth={state === 'next' ? 2.6 : 2} strokeDasharray={state === 'hit' ? undefined : '3 2'} />;
  }
  const fill = state === 'hit' ? HIT : state === 'missed' ? MISS : FILL[look][state];
  return <rect x={x - w / 2} y={y - sp * 0.43} width={w} height={sp * 0.86} rx={sp * 0.22} fill={fill} />;
}

/** The marks over the staff. `answers`: colours and tick / cross (after the take, or with "Colours while playing" on). */
export function landingLayer(c: ScoreOverlayCtx, o: { marks: readonly Landing[]; look: LandLook; fifths: number; meter: number; notes: readonly { bar: number; at: number }[]; answers: boolean; symbols?: readonly { beat: number; sym: string }[]; symY?: number }): ReactNode[] {
  const out: ReactNode[] = [];
  for (const m of o.marks) {
    const p = beatX(c, o.meter, o.notes, m.beat);
    if (!p) continue;
    const st = m.state ?? 'open';
    const shown = st === 'hit' && m.played !== undefined ? [m.played] : m.midis;
    const w = Math.max(17, p.perBeat * WINDOW * 2);
    const y = (midi: number) => p.top + (TOP - stepOf(midi, o.fifths)) * 5;
    const drawn: LandState = o.answers || st === 'open' || st === 'next' ? st : 'open';
    out.push(
      // (multiply: the patch lies behind the lines and the notes, whatever is drawn first)
      <g key={`l${m.beat}`} style={{ mixBlendMode: 'multiply' }} data-land={m.beat} data-land-state={st}>
        {shown.map((midi) => (
          <LandShape key={midi} look={o.look} state={drawn} x={p.x} y={y(midi)} w={w} sp={10} single={m.midis.length === 1} />
        ))}
      </g>,
    );
    if (o.answers && (st === 'hit' || st === 'missed')) {
      const box = c.geo.chords?.find((k) => Math.abs(k.q0 - m.beat) < 0.01);
      const sym = o.symbols?.find((x) => Math.abs(x.beat - m.beat) < 0.01)?.sym ?? '';
      const bx = box ? box.x + box.w + 13 : p.x - 9 + [...sym].reduce((w0, ch) => w0 + (ch === 'm' ? 14 : 9.8), 0) + 11;
      const by = box ? box.y + box.h / 2 : p.top - (o.symY ?? 29);
      out.push(st === 'hit' ? <Tick key={`t${m.beat}`} x={bx} y={by} /> : <Cross key={`x${m.beat}`} x={bx} y={by} />);
    }
  }
  return out;
}
