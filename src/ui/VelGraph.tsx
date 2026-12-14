// Owner rule 2026-12-11 (a "soft and even" scale said "not yet" and showed nothing): a loudness take's verdict is shown on
// the notes too. Under the staff, one thin bar per played note in playing order (one row per hand), as tall as it was
// struck (MIDI velocity 0–127); the band the goal asks for is a shaded strip with its numbers; a note outside the band is
// hatched and carries ▲ (too loud) or ▼ (too soft); a note the diagnosis names (a bump every time, a bump after a
// crossing, a jump in a shape) is ringed. Never colour alone: hatching, glyphs and rings carry the meaning in both themes.
// LTR like the music. Pure view of TakeMetrics.vel (engine/drills/touch.ts velDiagOf).

import type { VelDiag } from '../engine/drills/types';

const W = 300;
const ROW = 40;
const TOP = 7;

export function VelGraph({ vel, lang }: { vel: VelDiag; lang: 'he' | 'en' }) {
  const he = lang === 'he';
  const hands = (['R', 'L'] as const).filter((h) => vel.notes.some((n) => n.hand === h));
  const two = hands.length === 2;
  const H = hands.length * (ROW + TOP) + 2;
  const LAB = two ? 16 : 0;
  const y = (v: number, r: number) => r * (ROW + TOP) + TOP + ROW - (Math.max(0, Math.min(127, v)) / 127) * ROW;
  const over = vel.notes.filter((n) => n.off > 0).length;
  const under = vel.notes.filter((n) => n.off < 0).length;
  const named = vel.notes.filter((n) => n.flag).length;
  const med = (() => {
    const xs = vel.notes.map((n) => n.vel).sort((a, b) => a - b);
    return xs.length ? Math.round(xs[Math.floor(xs.length / 2)]) : 0;
  })();
  const level = vel.goal.startsWith('even-') ? vel.goal.slice(5) : vel.goal;
  const summary = he
    ? `עוצמה לכל צליל: חציון ${med}${vel.band ? `, טווח ${level} ${vel.band[0]}–${vel.band[1]}` : ''}${over ? `, ${over} חזקים מדי` : ''}${under ? `, ${under} חלשים מדי` : ''}${named ? `, ${named} מסומנים` : ''}`
    : `Velocity per note: median ${med}${vel.band ? `, ${level} band ${vel.band[0]}–${vel.band[1]}` : ''}${over ? `, ${over} too loud` : ''}${under ? `, ${under} too soft` : ''}${named ? `, ${named} named` : ''}`;
  return (
    <figure className="vel-graph" data-vel-graph={vel.notes.length} data-vel-over={over} data-vel-under={under} data-vel-named={named}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={summary} style={{ direction: 'ltr' }}>
        <defs>
          <pattern id="vg-hatch" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="3" height="3" className="vg-hatch-bg" />
            <line x1="0" y1="0" x2="0" y2="3" className="vg-hatch-ln" />
          </pattern>
        </defs>
        {hands.map((h, r) => {
          const xs = vel.notes.filter((n) => n.hand === h);
          const slot = (W - LAB) / Math.max(1, xs.length);
          const bw = Math.max(1.4, Math.min(6, slot * 0.55));
          const base = r * (ROW + TOP) + TOP + ROW;
          return (
            <g key={h} data-vel-hand={h}>
              {two && (
                <text x={0} y={base - ROW / 2 + 3} className="vg-lab">
                  {h === 'R' ? (he ? 'ימ׳' : 'RH') : he ? 'שמ׳' : 'LH'}
                </text>
              )}
              <line x1={LAB} x2={W} y1={base + 0.5} y2={base + 0.5} className="vg-base" />
              {xs.map((n, k) => {
                const x = LAB + k * slot + (slot - bw) / 2;
                const top = y(n.vel, r);
                return (
                  <g key={n.i} data-vel-note={n.i} data-vel-off={n.off || undefined} data-vel-flag={n.flag ? 1 : undefined}>
                    <rect x={x} y={top} width={bw} height={Math.max(1, base - top)} className={`vg-bar${n.off ? ' out' : ''}`} style={n.off ? { fill: 'url(#vg-hatch)' } : undefined} />
                    {n.off > 0 && (
                      <text x={x + bw / 2} y={top - 1.2} className="vg-mk" textAnchor="middle">
                        ▲
                      </text>
                    )}
                    {n.off < 0 && (
                      <text x={x + bw / 2} y={top - 1.2} className="vg-mk under" textAnchor="middle">
                        ▼
                      </text>
                    )}
                    {n.flag && <circle cx={x + bw / 2} cy={top - (n.off > 0 ? 6.5 : 2.6)} r={2.3} className="vg-ring" />}
                  </g>
                );
              })}
              {vel.band && <rect x={LAB} width={W - LAB} y={y(vel.band[1], r)} height={Math.max(1, y(vel.band[0], r) - y(vel.band[1], r))} className="vg-band" />}
              {vel.band && <line x1={LAB} x2={W} y1={y(vel.band[1], r)} y2={y(vel.band[1], r)} className="vg-edge" />}
              {vel.band && <line x1={LAB} x2={W} y1={y(vel.band[0], r)} y2={y(vel.band[0], r)} className="vg-edge" />}
            </g>
          );
        })}
      </svg>
      <figcaption className="vg-cap" dir="auto">
        {vel.band ? (
          <span>
            <span className="vg-key band" aria-hidden="true" /> {he ? `טווח ${level}: ${vel.band[0]}–${vel.band[1]}` : `${level} band: ${vel.band[0]}–${vel.band[1]}`}
          </span>
        ) : (
          // a shaped goal (the mockup's legend): the title, then what a bar is
          <>
            <span className="vg-title">{he ? 'עוצמה לכל צליל' : 'Loudness per note'}</span>
            <span>
              <span className="vg-key bar" aria-hidden="true" /> {he ? 'עמודה: כמה חזק ניגנתם' : 'Bar: how loud you played'}
            </span>
          </>
        )}
        {(over > 0 || under > 0) && <span>{he ? '▲ חזק מדי ▼ חלש מדי' : '▲ too loud ▼ too soft'}</span>}
        {named > 0 && (
          <span>
            <span className="vg-key ring" aria-hidden="true" /> {he ? 'הצליל שבשורה' : 'the note in the line'}
          </span>
        )}
      </figcaption>
    </figure>
  );
}
