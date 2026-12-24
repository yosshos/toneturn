// The landing marks on the shared staff (owner 2026-12-24, mockup approved the same day; data and results: engine/landing.ts): a
// violet patch without a frame at each accepted note, at its beat, as wide as the grader's own landing window. While the take runs the
// patches stay violet, the coming one darker: no green, no red. When it ends a hit leaves only the patch landed on, green, with a tick
// by the chord's name; a miss leaves the group red with a cross. Drawn by ScoreView (`land`) for every exercise that gives marks;
// the legend's marks are here too, so they are the drawing's own.
import type { ReactNode } from 'react';
import { cursorPos, type ScoreGeometry } from '../engine/piece/scoreCursor';
import { TOP_LINE, type LandMark, type LandResult } from '../engine/landing';
import { staffStep } from '../engine/improv/spelling';
import type { LegendItem } from './kit';

type Lang = 'en' | 'he';
export interface LandLayer {
  marks: readonly LandMark[];
  /** The take's results: the patches are coloured. Absent: before and during the take. */
  results?: readonly LandResult[] | null;
  /** The take's beat while it runs (the coming patch is darker); absent: not running. */
  now?: number | null;
  /** Quarter beats in one of the marks' beats (an eighth-note meter: ½). */
  q?: number;
}
type LandState = 'open' | 'next' | 'hit' | 'missed';

/** Deep enough to stand without an edge, light enough for the staff's lines and the heads on it (tokens only). */
const FILL: Record<LandState, string> = {
  open: 'color-mix(in srgb, var(--lilac) 88%, var(--score-paper))',
  next: 'color-mix(in srgb, var(--kd-violet) 24%, var(--lilac))',
  hit: 'color-mix(in srgb, var(--fb-right) 34%, var(--score-paper))',
  missed: 'color-mix(in srgb, var(--fb-wrong) 34%, var(--score-paper))',
};
/** The narrowest patch: a head and a half (a phone's narrow bars). */
const MIN_W = 17;
/** A patch on a written note: its head with a little air, and its accidental when one is written. */
const HEAD_W = { left: 11, right: 11, acc: 20 };

const Patch = ({ state, x, y, w, sp }: { state: LandState; x: number; y: number; w: number; sp: number }) => <rect x={x - w / 2} y={y - sp * 0.43} width={w} height={sp * 0.86} rx={sp * 0.22} fill={FILL[state]} />;
const Tick = ({ x, y }: { x: number; y: number }) => (
  <g data-land-mark="hit">
    <circle cx={x} cy={y} r={7.5} fill="var(--fb-right)" />
    <path d={`M${x - 3.6} ${y + 0.2} l2.6 2.7 l4.8 -5.4`} fill="none" stroke="var(--fb-right-on)" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
  </g>
);
const Cross = ({ x, y }: { x: number; y: number }) => (
  <g data-land-mark="missed">
    <circle cx={x} cy={y} r={6.8} fill="var(--score-paper)" stroke="var(--fb-wrong)" strokeWidth={1.7} />
    <path d={`M${x - 2.7} ${y - 2.7} l5.4 5.4 M${x + 2.7} ${y - 2.7} l-5.4 5.4`} stroke="var(--fb-wrong)" strokeWidth={1.9} strokeLinecap="round" />
  </g>
);

/** What each mark shows now. */
export function landStates(l: LandLayer): { m: LandMark; state: LandState; played?: number; name?: string }[] {
  const running = !l.results && l.now !== null && l.now !== undefined && l.now >= 0;
  const next = running ? l.marks.find((m) => m.beat > l.now! + 0.05) : undefined;
  return l.marks.map((m) => {
    const r = l.results?.find((x) => Math.abs(x.beat - m.beat) < 1e-6);
    if (r?.state === 'hit' || r?.state === 'missed') return { m, state: r.state, ...(r.played !== undefined ? { played: r.played, name: r.name } : {}) };
    return { m, state: m === next ? 'next' : 'open' };
  });
}

/** The layer over the drawing (SVG in its own units). `start`: the quarter beat of the first bar drawn; `head`: a written note's
 *  centre by its pitch and quarter beat. */
export function LandingPatches({ land, geo, bars, start, head }: { land: LandLayer; geo: ScoreGeometry; bars: readonly { beats: number }[]; start: number; head: (midi: number, q: number) => { x: number; y: number; sp: number; top: number; bass?: boolean; acc?: boolean } | null }) {
  const q = land.q ?? 1;
  const total = bars.reduce((a, b) => a + b.beats, 0);
  const patches: ReactNode[] = [];
  const marks: ReactNode[] = [];
  for (const { m, state, played, name } of landStates(land)) {
    const at = m.beat * q - start;
    if (at < -1e-6 || at >= total - 1e-6) continue;
    const key = `${m.beat}:${m.midis[0]}`;
    if (m.head) {
      const h = head(m.midis[0], m.beat * q);
      if (!h) continue;
      const left = h.acc ? HEAD_W.acc : HEAD_W.left;
      patches.push(
        <g key={key} data-land={m.beat} data-land-state={state}>
          <Patch state={state} x={h.x + (HEAD_W.right - left) / 2} y={h.y} w={left + HEAD_W.right} sp={h.sp} />
        </g>,
      );
      // (under its staff; between two staves nearer to it, clear of the lower one's high notes)
      const y = Math.max(h.top + (geo.staffGap !== undefined && !h.bass ? 5.8 : 6.6) * h.sp, h.y + 2.4 * h.sp);
      if (state === 'hit') marks.push(<Tick key={key} x={h.x} y={y} />);
      else if (state === 'missed') marks.push(<Cross key={key} x={h.x} y={y} />);
      continue;
    }
    const bar = cursorPos(geo, bars, at);
    const side = cursorPos(geo, bars, Math.min(total - 1e-6, at + m.win * q));
    const g = bar && geo.bars.find((b) => b.sys === bar.sys);
    if (!bar || !g) continue;
    const x = (bar.left / 100) * geo.width;
    const half = side && side.sys === bar.sys ? Math.abs((side.left / 100) * geo.width - x) : 0;
    const w = Math.max(MIN_W, half * 2);
    const top = g.y0 + (geo.topLine ?? 40);
    const places: [number, string][] = state === 'hit' && played !== undefined && name ? [[played, name]] : m.midis.map((p, i) => [p, m.names[i]]);
    patches.push(
      <g key={key} data-land={m.beat} data-land-state={state} data-land-notes={places.map(([, n]) => n).join(' ')}>
        {places.map(([p, n]) => (
          <Patch key={p} state={state} x={x} y={top + (TOP_LINE - staffStep(p, n)) * 5} w={w} sp={10} />
        ))}
      </g>,
    );
    if (state !== 'hit' && state !== 'missed') continue;
    const c = geo.chords?.find((k) => Math.abs(k.q0 - m.beat * q) < 0.01);
    const bx = c ? c.x + c.w + 11 : x;
    const by = c ? c.y + c.h / 2 : top - 20;
    marks.push(state === 'hit' ? <Tick key={key} x={bx} y={by} /> : <Cross key={key} x={bx} y={by} />);
  }
  const box = { viewBox: `0 0 ${geo.width} ${geo.height}`, preserveAspectRatio: 'none', 'aria-hidden': true as const };
  return (
    <>
      {/* (multiply: the patch lies behind the lines and the notes, whatever is drawn first) */}
      <svg className="score-over" style={{ mixBlendMode: 'multiply' }} {...box} data-score-land="1">
        {patches}
      </svg>
      {marks.length ? (
        <svg className="score-over" {...box} data-score-land-marks="1">
          {marks}
        </svg>
      ) : null}
    </>
  );
}

// ───────────────────────────── the legend ─────────────────────────────

const LegendPatch = () => (
  <svg width="40" height="20" viewBox="0 0 34 17" className="tx-mk" aria-hidden="true">
    <Patch state="open" x={17} y={8.5} w={32} sp={16} />
  </svg>
);
const LegendMark = ({ ok }: { ok: boolean }) => (
  <svg width="20" height="20" viewBox="0 0 20 20" className="tx-mk" aria-hidden="true">
    {ok ? <Tick x={10} y={10} /> : <Cross x={10} y={10} />}
  </svg>
);
const TX = {
  many: { en: 'Land here, any octave', he: 'נחתו כאן על אחד מאלה, בכל אוקטבה' },
  one: { en: 'Land here, any octave', he: 'נחתו כאן על הצליל הזה, בכל אוקטבה' },
  head: { en: 'The first note that changes in the new scale', he: 'הצליל הראשון שמשתנה בסולם החדש' },
  hit: { en: 'Landed', he: 'נחתתם' },
  missed: { en: 'Not landed', he: 'לא נחתתם' },
  hitHead: { en: 'Played right', he: 'נוגן נכון' },
  missedHead: { en: 'Missed', he: 'הוחמץ' },
};
/** The legend of what the layer shows now: the patch while one is open, the tick and the cross once the take is coloured. */
export function landLegend(l: LandLayer, lang: Lang): LegendItem[] {
  if (!l.marks.length) return [];
  const head = !!l.marks[0].head;
  const st = landStates(l).map((x) => x.state);
  const has = (...s: LandState[]) => st.some((x) => s.includes(x));
  return [
    ...(has('open', 'next') ? [{ id: 'land', mark: <LegendPatch />, label: TX[head ? 'head' : l.marks.every((m) => m.midis.length === 1) ? 'one' : 'many'][lang] }] : []),
    ...(has('hit') ? [{ id: 'land-hit', mark: <LegendMark ok />, label: TX[head ? 'hitHead' : 'hit'][lang] }] : []),
    ...(has('missed') ? [{ id: 'land-missed', mark: <LegendMark ok={false} />, label: TX[head ? 'missedHead' : 'missed'][lang] }] : []),
  ];
}
