// Sing Your Line (docs/SPEC-SING-YOUR-LINE.md; screens from docs/mock-sing-your-line.html, owner-approved 2026-12-18).
// Hear a line inside, sing it, then play it on a MIDI keyboard. One click (Start), then hands-free laps on the click:
// [count-in or verdict bar] [sing N bars] [turn bar] [play the same N bars]. The mic hears the voice only; the keys
// come in by MIDI (O5): without a MIDI keyboard the game is closed at every stage. Together (stage d) sings and plays
// at once, after a bleed self-test at the start of every run.
//
// Shared engines only: the run frame (beginnerRun: laps, lives, tempo boost, save / resume), the click (timeline.ts
// countInClicks / beatClicks via lapClicks), the band (bandComping / walkingBass over a parsed chart), one mic capture
// per run (BrowserPitchCapture) through the bleed gate, the segmenter and the Ear sung rule (engine/singLine.ts →
// memory / sungRule / sungWindows), the matchers (matchLap / comparePhrase), the game cover (G2Head), the input
// check, the debrief (GameDebrief) and the ladder record (gameTiers). No Path, no level.

import '../singline.css';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { afterLap, bCountIn, B_LAPS, B_LIVES, B_LAP_PASS, isBSave, lapClicks, lapKey, newBSave, runOver, type BSave } from '../engine/beginnerRun';
import { afterRetry, BLEED_NOTES, bleedVerdict, checkLine, gradeTogether, lapChart, levelKeys, lineFromFrames, lineHash, referenceLine, singPhaseVoid, SL_CHORD_IV, SL_LEVELS, SL_STAGES, slLevel, slResult, stageBpm, verdictLine, verdictOf, windowFramesOf, type BleedNote, type PlayedNote, type SingPhaseEvent, type SLChord, type SLNote, type SLRetry, type SLStage, type SLVerdict } from '../engine/singLine';
import { ladderOpen, ladderTier, rungId, rungOpen, type LadderState } from '../engine/gameTiers';
import { BleedGate } from '../engine/bleed';
import { singTonic } from '../engine/singBack';
import { DEFAULT_RANGE } from '../engine/vocal';
import { bandComping, walkingBass } from '../engine/band';
import { parseChart } from '../engine/charts';
import type { NoteEvent } from '../engine/lesson';
import type { SungFrame } from '../engine/sing';
import { BrowserPitchCapture } from '../speech/pitchCapture';
import { midi } from '../speech/midi';
import type { Settings } from '../storage/progress';
import type { GameScreenProps } from './gameProps';
import { piano } from './services';
import { G2Head, prefersCalm } from './Flight';
import { InputCheck } from './InputCheck';
import { GameDebrief } from './session/GameDebrief';
import { IsoMix } from './Iso';
import { Icon } from './icons';
import { noteNameIn } from './BeginnerShell';
import { designReview, useMidiKeyboard } from './midiKeyboard';
import { useStudioFrame } from './GameCover';
import { isTypingTarget } from './typingTarget';
import { startLevel } from './SingLineTile';
import { slChordLabel, SL_TX, slRetryLine, slVerdictText, type Lang } from './singLineText';

const T = SL_TX;
const pc = (n: number) => ((Math.round(n) % 12) + 12) % 12;
const hzToMidi = (hz: number) => 69 + 12 * Math.log2(hz / 440);

/** The run's own extra state, saved with the shared run (never-lose-progress). */
export interface SLSave extends BSave {
  sl: { recent: string[]; cleanLines: number[]; retries: number };
}
export const newSLSave = (level: number, stage: SLStage, seed: number): SLSave => ({ ...newBSave('singline', seed, level, 'midi', undefined, stage), sl: { recent: [], cleanLines: [], retries: 0 } });
const isSLSave = (x: unknown): x is SLSave => isBSave(x, 'singline') && !!(x as SLSave).sl;

type Ph = 'count' | 'sing' | 'turn' | 'play' | 'verdict' | 'pause' | 'midilost' | 'bleedcheck' | 'bleeds' | 'together' | 'stopped';
interface Feedback {
  kind: 'ok' | 'bad' | 'rule';
  line: string;
  sub?: string;
  why?: { line: SLNote[]; v: SLVerdict | null; keyPc: number };
}
interface Bleed {
  played: boolean[];
  heard: (boolean | null)[];
  now: number;
}
interface View {
  ph: Ph;
  /** Beats of the window now, and the beat now in it (−1 none); count: the beat now in bar 0 (−1 none). */
  beats: number;
  now: number;
  count: number;
  key: number;
  chart: SLChord[];
  /** The bar now in the chord strip (−1 none). */
  bar: number;
  trace: { t: number; m: number }[];
  lit: number[];
  nowKey: number | null;
  fb: Feedback | null;
  bleed?: Bleed;
  ring: number;
  bpm: number;
}

// ------------------------------------------------------------------------------------------------ the backdrop

/** The lap chart as chart text ("Dm7 G7 | Cmaj7"), for the shared band. */
function chartText(key: number, chart: SLChord[]): string {
  const bars: string[][] = [];
  let b = 0;
  for (const c of chart) {
    const bar = Math.floor(b / 4);
    (bars[bar] ??= []).push(slChordLabel(key, c).replace('♭', 'b').replace('°7', 'dim7'));
    for (let k = 4; k < c.beats; k += 4) bars[bar + k / 4] = ['%'];
    b += c.beats;
  }
  return bars.map((x) => x.join(' ')).join(' | ');
}
/** Voice a backdrop note an octave or more below the singer's low note (§5.1), never below C2. */
const below = (m: number, low: number) => {
  let x = m;
  while (x >= low - 2 && x - 12 >= 36) x -= 12;
  return x;
};
/**
 * One lap's sound: the click (timeline.ts via lapClicks; a sung take's pitchless tick, the count-in's woodblock) and
 * the backdrop — L0 the tonic and 5th held, L1+ the shared band's comping (and the walking bass from L3) — for the sing
 * window and again, the same bars, for the play window. Bar 0 holds the first chord, the turn bar the last.
 */
function lapEvents(o: { level: number; chart: SLChord[]; key: number; tonic: number; low: number; bpm: number; first: boolean; singAt: number; playAt: number; endAt: number; free: boolean; seed: number }): { events: NoteEvent[]; sounding: number[] } {
  const beat = 60 / o.bpm;
  const N = o.chart.reduce((s, c) => s + c.beats, 0);
  const ev: NoteEvent[] = [];
  const sounding = new Set<number>();
  const note = (m: number, b: number, len: number, vel: number) => {
    const x = below(m, o.low);
    sounding.add(x);
    ev.push({ midi: x, start: b * beat, duration: len * beat, velocity: vel });
  };
  const { clicks } = lapClicks(o.bpm, o.endAt - o.singAt);
  for (const c of clicks) {
    if (c.silent) continue;
    if (o.free && c.t >= o.playAt * beat - 1e-6) continue; // free play: the played half has no click
    ev.push({ midi: 0, start: c.t, duration: 0.05, velocity: c.accent ? 1 : 0.8, perc: c.count && o.first ? 'wood' : 'tick' });
  }
  if (o.level === 0) {
    for (let b = 0; b < o.endAt; b += 4) {
      note(o.tonic, b, 4, 0.32);
      note(o.tonic + 7, b, 4, 0.26);
    }
    return { events: ev, sounding: [...sounding] };
  }
  const p = parseChart(chartText(o.key, o.chart));
  const comp = bandComping(p, 4, N, o.level >= 5 ? 'swing' : 'ballad', o.seed);
  const bass = o.level >= 3 ? walkingBass(p, 4, N, o.seed) : [];
  const hold = (c: SLChord, at: number) => SL_CHORD_IV[c.q].forEach((x) => note(o.key + 48 + c.root + x, at, 4, 0.28));
  for (let b = 0; b < o.singAt; b += 4) hold(o.chart[0], b);
  for (const at of [o.singAt, ...(o.playAt !== o.singAt ? [o.playAt] : []), ...(o.free ? [o.playAt + N] : [])]) {
    for (const h of comp) for (const m of h.notes) note(m, at + h.beat, h.len, h.vel * 0.5);
    for (const b of bass) note(b.midi, at + b.beat, 1, b.ghost ? 0.2 : 0.4);
  }
  if (o.playAt > o.singAt) hold(o.chart[o.chart.length - 1], o.singAt + N);
  return { events: ev, sounding: [...sounding] };
}

// ------------------------------------------------------------------------------------------------ small pieces

function Inputs({ lang }: { lang: Lang }) {
  return (
    <div className="syln-inputs">
      <span className="syln-ichip">
        <Icon k="mic" size={16} />
        {T.micChip[lang]} <b>{T.micVoice[lang]}</b>
      </span>
      <span className="syln-ichip">
        <Icon k="pianokeys" size={16} />
        {T.keysChip[lang]}{' '}
        <b>
          <bdi>MIDI</bdi>
        </b>
      </span>
    </div>
  );
}

function Phases({ ph, lang, together, again }: { ph: Ph; lang: Lang; together: boolean; again: boolean }) {
  if (together)
    return (
      <div className="syln-phases one" data-sl-phases="together">
        <span className="now pp-on-purple">
          <Icon k="mic" size={20} />
          {T.phaseTogether[lang]}
        </span>
      </div>
    );
  const sing = ph === 'sing' ? 'now' : again ? 'cue' : ph === 'turn' || ph === 'play' ? 'done' : ph === 'count' || ph === 'verdict' ? 'cue' : '';
  const play = ph === 'play' ? 'now' : ph === 'turn' && !again ? 'cue' : '';
  return (
    <div className="syln-phases" data-sl-phases={ph}>
      <span className={`${sing}${sing === 'now' ? ' pp-on-purple' : ''}`}>
        <Icon k={sing === 'done' ? 'check' : 'mic'} size={20} />
        {again ? T.singAgain[lang] : T.phaseSing[lang]}
      </span>
      <span className={`${play}${play === 'now' ? ' pp-on-purple' : ''}`}>
        <Icon k="pianokeys" size={20} />
        {T.phasePlay[lang]}
      </span>
    </div>
  );
}

/** The backdrop's chord strip: one cell a bar (each chord symbol its own isolate); the bar now in yellow. */
function Chords({ chart, keyPc, bar }: { chart: SLChord[]; keyPc: number; bar: number }) {
  const cells: SLChord[][] = [];
  let b = 0;
  for (const c of chart) {
    const first = Math.floor(b / 4);
    const last = Math.floor((b + c.beats - 1) / 4);
    for (let i = first; i <= last; i++) if (!(cells[i] ??= []).includes(c)) cells[i].push(c);
    b += c.beats;
  }
  return (
    <div className="syln-chords" dir="ltr" style={{ gridTemplateColumns: `repeat(${cells.length}, 1fr)` }}>
      {cells.map((cs, i) => (
        <div key={i} className={i === bar ? 'now' : ''}>
          {cs.map((c, j) => (
            <bdi key={j}>{slChordLabel(keyPc, c)}</bdi>
          ))}
        </div>
      ))}
    </div>
  );
}

function Legend({ items }: { items: { sw: 'line' | 'lit' | 'now' | 'strip' | 'dot'; text: string }[] }) {
  return (
    <div className="syln-legend">
      {items.map((x, i) => (
        <span key={i}>
          <i className={`syln-sw ${x.sw}`} aria-hidden="true" />
          {x.text}
        </span>
      ))}
    </div>
  );
}

function Ring({ v }: { v: number }) {
  const r = 15;
  const c = 2 * Math.PI * r;
  return (
    <svg className="syln-ringsvg" width="40" height="40" viewBox="0 0 40 40" aria-hidden="true">
      <circle cx="20" cy="20" r={r} className="bg" />
      <circle cx="20" cy="20" r={r} className="fg" strokeDasharray={`${c * Math.max(0, Math.min(1, v))} ${c}`} transform="rotate(-90 20 20)" />
      <g transform="translate(12 11) scale(.68)">
        <rect x="9" y="3" width="6" height="11" rx="3" className="mic" />
        <path d="M5.5 10.5c0 4 3 6 6.5 6s6.5-2 6.5-6M12 16.5V20" className="micl" />
      </g>
    </svg>
  );
}

/** The live trace of the learner's own pitch: no target lanes (there is no target); faint beat lines, bar lines. */
function Trace({ pts, beats, beatSec }: { pts: { t: number; m: number }[]; beats: number; beatSec: number }) {
  const W = 330;
  const H = 130;
  const ms = pts.map((p) => p.m);
  const lo = ms.length ? Math.min(...ms) - 3 : 55;
  const hi = ms.length ? Math.max(...ms) + 3 : 72;
  const span = Math.max(10, hi - lo);
  const x = (t: number) => 10 + (t / Math.max(beatSec, beats * beatSec)) * (W - 20);
  const y = (m: number) => H - 10 - ((m - lo) / span) * (H - 20);
  let d = '';
  pts.forEach((p, i) => {
    const gap = i === 0 || p.t - pts[i - 1].t > 0.12;
    d += `${gap ? 'M' : 'L'}${x(p.t).toFixed(1)} ${y(p.m).toFixed(1)} `;
  });
  const last = pts[pts.length - 1];
  return (
    <svg className="syln-trace" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
      {Array.from({ length: beats + 1 }, (_, i) => (
        <line key={i} x1={x(i * beatSec)} x2={x(i * beatSec)} y1={i % 4 === 0 ? 6 : 14} y2={i % 4 === 0 ? H - 6 : H - 14} className={i % 4 === 0 ? 'bar' : 'beat'} />
      ))}
      <path d={d} className="voice" />
      {last && <circle cx={x(last.t)} cy={y(last.m)} r={6} className="now" />}
    </svg>
  );
}

/** Two octaves from C3 (or the octave of the lowest key played): the keys played light up; the sung line is never shown. */
function Keys({ lit, now }: { lit: number[]; now: number | null }) {
  const W = 330;
  const H = 96;
  const base = lit.length ? Math.max(24, Math.min(84, 12 * Math.floor(Math.min(...lit) / 12))) : 48;
  const wk = W / 14;
  const whites = [0, 2, 4, 5, 7, 9, 11];
  const blacks: [number, number][] = [
    [1, 1],
    [3, 2],
    [6, 4],
    [8, 5],
    [10, 6],
  ];
  const cls = (m: number) => (lit.includes(m) ? (m === now ? 'now' : 'lit') : '');
  return (
    <svg className="syln-kb" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
      {[0, 1].flatMap((o) => whites.map((s, i) => <rect key={`w${o}${s}`} x={(o * 7 + i) * wk + 0.5} y={0.5} width={wk - 1} height={H - 1} rx={3} className={`w ${cls(base + 12 * o + s)}`} />))}
      {[0, 1].flatMap((o) => blacks.map(([s, after]) => <rect key={`b${o}${s}`} x={(o * 7 + after) * wk - wk * 0.3} y={0} width={wk * 0.6} height={H * 0.6} rx={2.5} className={`b ${cls(base + 12 * o + s)}`} />))}
    </svg>
  );
}

/** The beat row (time runs left to right in both languages): the count-in's dots (the engine's length), or the window's beats as plain
 *  boxes grouped by bar with a gap; the beat now in yellow, named by its legend. */
function Beats({ count, beats, now, lang }: { count: number | null; beats: number; now: number; lang: Lang }) {
  const marks =
    count !== null
      ? Array.from({ length: bCountIn(4) }, (_, i) => <i key={i} className={`dot ${i === count ? 'now' : i < count ? 'past' : ''}`} />)
      : Array.from({ length: beats }, (_, i) => <i key={i} className={`box ${i > 0 && i % 4 === 0 ? 'bar' : ''} ${i === now ? 'now' : i < now ? 'past' : ''}`} />);
  return (
    <div className="syln-beats" data-sl-beats={count !== null ? 'count' : 'window'}>
      <span className="row" dir="ltr" aria-hidden="true">
        {count !== null && <span className="tag">{T.countTag[lang]}</span>}
        {marks}
      </span>
      <span className="lg">
        <i className="syln-sw now" aria-hidden="true" />
        {T.beatNow[lang]}
      </span>
    </div>
  );
}

/** The Why? row's marks, drawn (a text glyph is not a control symbol): hit = filled dot, missed = ring, wrong or extra = cross. */
function SLMark({ k }: { k: 'hit' | 'miss' | 'wrong' }) {
  return (
    <svg className={`syln-mark ${k}`} viewBox="0 0 12 12" width="11" height="11" aria-hidden="true">
      {k === 'hit' && <circle cx="6" cy="6" r="4.2" />}
      {k === 'miss' && <circle cx="6" cy="6" r="3.8" />}
      {k === 'wrong' && <path d="M2.6 2.6 9.4 9.4 M9.4 2.6 2.6 9.4" />}
    </svg>
  );
}

/** Why?: the sung line on one staff (names under it) and the played line under it, with the marks and their legend. */
function WhyBlock({ fb, lang, settings }: { fb: NonNullable<Feedback['why']>; lang: Lang; settings: Settings }) {
  const { line, v, keyPc } = fb;
  const name = (m: number) => noteNameIn(m, keyPc, settings, lang);
  const W = 330;
  const top = 14;
  const gap = 8;
  const dx = W / Math.max(1, line.length);
  // treble staff; a staff step = half a gap; 0 = E4 (the bottom line)
  const LET = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6];
  const step = (m: number) => LET[pc(m)] + 7 * (Math.floor(m / 12) - 1) - (2 + 7 * 4);
  return (
    <div className="syln-card syln-why" data-sl-why="1">
      <div className="syln-mrow" dir="ltr">
        <span className="rl">{T.sung[lang]}</span>
        <svg className="syln-staff" viewBox={`0 0 ${W} 72`} aria-hidden="true">
          {[0, 1, 2, 3, 4].map((i) => (
            <line key={i} x1={4} x2={W - 4} y1={top + i * gap} y2={top + i * gap} className="st" />
          ))}
          {line.map((n, i) => {
            const s = Math.max(-6, Math.min(13, step(n.midi)));
            const cy = top + 4 * gap - (s * gap) / 2;
            const cx = i * dx + dx / 2;
            return (
              <g key={i}>
                {s <= -2 && <line x1={cx - 9} x2={cx + 9} y1={top + 5 * gap} y2={top + 5 * gap} className="st" />}
                {s >= 10 && <line x1={cx - 9} x2={cx + 9} y1={top - gap} y2={top - gap} className="st" />}
                <ellipse cx={cx} cy={cy} rx={5.6} ry={4.2} transform={`rotate(-20 ${cx} ${cy})`} className="hd" />
                <line x1={cx + 5.2} x2={cx + 5.2} y1={cy - 1} y2={cy - 22} className="stem" />
              </g>
            );
          })}
        </svg>
      </div>
      <div className="syln-mrow" dir="ltr">
        <span className="rl" />
        {line.map((n, i) => (
          <span key={i} className="n plain">
            <bdi>{name(n.midi)}</bdi>
          </span>
        ))}
      </div>
      {v && (
        <div className="syln-mrow" dir="ltr">
          <span className="rl">{T.played[lang]}</span>
          {line.map((_, i) => (
            <span key={i} className={`n ${v.marks[i] !== 'hit' ? 'diff' : ''}`}>
              {v.got[i] !== null ? <bdi>{name(v.got[i]!)}</bdi> : '–'}
              <i>
                <SLMark k={v.marks[i]} />
              </i>
            </span>
          ))}
        </div>
      )}
      {v && (
        <p className="syln-legend">
          {(['hit', 'miss', 'wrong'] as const).map((k) => (
            <span key={k}>
              <SLMark k={k} />
              {T.markWord[k][lang]}
            </span>
          ))}
        </p>
      )}
    </div>
  );
}

// ------------------------------------------------------------------------------------------------ the levels sheet

export function SLLevelsSheet({ lang, ladder, start, level, stage, onPick, onClose }: { lang: Lang; ladder: LadderState | undefined; start: number; level: number; stage: SLStage; onPick: (l: number, s: SLStage) => void; onClose: () => void }) {
  const open = ladderOpen(ladder, start);
  const mark = (l: number, s: SLStage) => (ladder?.cleared.includes(rungId(l, s)) ? 'c' : l === level && s === stage ? 'n' : rungOpen(ladder, start, l, s) ? 'o' : 'x');
  const badges = [
    { got: !!ladder?.cleared.includes('2c'), name: T.badge1[lang], how: T.badge1How[lang], gotHow: T.badge1Got[lang] },
    { got: !!ladder?.cleared.includes('5c'), name: T.badge2[lang], how: T.badge2How[lang], gotHow: T.badge2Got[lang] },
    { got: [3, 4, 5, 6, 7, 8].some((l) => ladder?.cleared.includes(rungId(l, 'd'))), name: T.badge3[lang], how: T.badge3How[lang], gotHow: T.badge3Got[lang] },
  ];
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (isTypingTarget(e)) return;
      if (e.key === 'Escape') onClose();
    };
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet syln-sheet" role="dialog" aria-modal="true" aria-label={T.levels[lang]} onClick={(e) => e.stopPropagation()} data-sl-levels="1">
        <div className="menu-head">
          <h2>{T.levels[lang]}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={T.close[lang]}>
            <Icon k="close" />
          </button>
        </div>
        <div className="syln-lgd">
          {(['c', 'n', 'o', 'x'] as const).map((m) => (
            <span key={m}>
              <span className="syln-mk">
                <i className={m} />
              </span>
              {T.mark[m][lang]}
            </span>
          ))}
        </div>
        <div className="syln-lv hd">
          <span />
          {SL_STAGES.map((s) => (
            <span key={s}>{T.stageShort[s][lang]}</span>
          ))}
          <span>{T.bestNotes[lang]}</span>
        </div>
        <div className="syln-lv-list">
          {Array.from({ length: SL_LEVELS }, (_, l) => {
            const best = Math.max(0, ...SL_STAGES.map((s) => ladder?.best[rungId(l, s)] ?? 0));
            return (
              <div key={l} className={`syln-lv row ${l === level ? 'now' : ''} ${l > open.max ? 'closedrow' : ''}`} data-sl-level={l}>
                <span className="nm">
                  <b>
                    {T.level[lang]} {l}
                  </b>
                  <small>
                    <IsoMix text={T.levelLine[l][lang]} />
                  </small>
                </span>
                {SL_STAGES.map((s) => {
                  const m = mark(l, s);
                  const can = rungOpen(ladder, start, l, s);
                  return (
                    <button key={s} type="button" className="syln-mk" disabled={!can} aria-label={`${T.level[lang]} ${l} · ${T.stage[s][lang]} · ${T.mark[m][lang]}`} onClick={() => can && onPick(l, s)} data-sl-rung={rungId(l, s)}>
                      <i className={m} />
                    </button>
                  );
                })}
                <span className="bst">{best > 0 ? best : ''}</span>
              </div>
            );
          })}
        </div>
        <div className="syln-badges">
          {badges.map((b, i) => (
            <div key={i} className={`syln-bdg ${b.got ? 'got' : ''}`}>
              <span className="medal" aria-hidden="true">
                <Icon k="medal" size={16} />
              </span>
              <b>{b.name}</b>
              <small>{b.got ? b.gotHow : b.how}</small>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------------------------------------ demo states

/** The labelled simulator's take states (?sim=1&sldemo=…; automated runs too), for the design-review screenshots only. */
const demoOf = (): string | null => (designReview() && typeof location !== 'undefined' ? new URLSearchParams(location.search).get('sldemo') : null);
const DEMO_CHART: SLChord[] = [
  { root: 2, q: 'm7', beats: 2 },
  { root: 7, q: '7', beats: 2 },
  { root: 0, q: 'maj7', beats: 4 },
];
const DEMO_LINE: SLNote[] = [67, 70, 68, 72, 70, 67, 65, 63].map((m, i) => ({ midi: m, pcs: [pc(m)], ambiguous: false, t: i * 0.36, end: i * 0.36 + 0.3 }));
function demoTrace(upto: number): { t: number; m: number }[] {
  const out: { t: number; m: number }[] = [];
  DEMO_LINE.forEach((n, i) => {
    for (let t = n.t; t < n.end; t += 0.03) if (t <= upto) out.push({ t, m: n.midi + (t - n.t < 0.06 ? -0.6 : 0.05 * Math.sin(i + t * 20)) });
  });
  return out;
}
function demoState(d: string, settings: Settings, lang: Lang): { view: View; stage: SLStage; lap: number; cleanNow: number; why?: boolean } | null {
  const key = 3; // E♭
  const base: View = { ph: 'count', beats: 8, now: -1, count: 2, key, chart: DEMO_CHART, bar: -1, trace: [], lit: [], nowKey: null, fb: null, ring: 0, bpm: 84 };
  const v = (x: Partial<View>, stage: SLStage = 'b', lap = 1, cleanNow = 8) => ({ view: { ...base, ...x }, stage, lap, cleanNow });
  const diff: SLVerdict = { marks: ['hit', 'hit', 'hit', 'wrong', 'hit', 'hit', 'hit', 'hit'], got: [67, 70, 68, 73, 70, 67, 65, 63], extra: [], why: [null, null, null, 'name', null, null, null, null], outcome: { hits: 7, total: 8, pass: true, clean: false, firstMiss: 3 } as SLVerdict['outcome'] };
  switch (d) {
    case 'count':
      return v({}, 'b', 0, 0);
    case 'sing':
      return v({ ph: 'sing', now: 2, count: -1, bar: 0, trace: demoTrace(1.9), ring: 0.62 });
    case 'turn':
      return v({ ph: 'turn', beats: 4, now: 3, count: -1 });
    case 'play':
      return v({ ph: 'play', now: 4, count: -1, bar: 1, lit: [55, 56, 58, 60], nowKey: 58 });
    case 'clean':
      return v({ ph: 'verdict', count: 1, bpm: 88, fb: { kind: 'ok', line: slVerdictText({ key: 'clean' }, lang, settings, key), sub: T.cleanSub[lang] } }, 'c', 2);
    case 'diff':
    case 'why':
      return { ...v({ ph: 'verdict', count: 0, fb: { kind: 'bad', line: slVerdictText({ key: 'note', k: 4, a: 72, b: 73 }, lang, settings, key), sub: T.passed[lang](7, 8), why: { line: DEMO_LINE, v: diff, keyPc: key } } }, 'b', 2, 7), why: d === 'why' };
    case 'rule':
      return v({ ph: 'turn', beats: 4, now: 2, count: -1, fb: { kind: 'rule', line: slRetryLine({ cause: 'd2', n: 2, m: 4 }, lang, settings, key) } });
    case 'pause':
      return v({ ph: 'pause', count: -1 });
    case 'bleedcheck':
      return v({ ph: 'bleedcheck', count: -1, bleed: { played: [true, false, false], heard: [false, null, null], now: 1 } }, 'd', 0);
    case 'bleeds':
      return v({ ph: 'bleeds', count: -1, bleed: { played: [true, true, true], heard: [false, true, true], now: -1 } }, 'd', 0);
    case 'together':
      return v({ ph: 'together', now: 2, count: -1, bar: 0, trace: demoTrace(1.6), lit: [55, 58, 56, 60], nowKey: 60, ring: 0.5, fb: { kind: 'ok', line: T.vTogether[lang](7, 9) } }, 'd', 2);
    case 'midilost':
      return v({ ph: 'midilost', count: -1 });
  }
  return null;
}

// ------------------------------------------------------------------------------------------------ the game

export function SingLine({ lang, settings, saved, onSave, onExit, onResult, best, tier, ladder }: GameScreenProps & { ladder?: LadderState }) {
  const calm = prefersCalm(settings);
  const kb = useMidiKeyboard();
  // the take keeps its own header: the shared studio game frame (data-gframe) still styles it
  const headRef = useRef<HTMLElement>(null);
  useStudioFrame(headRef);
  const resumable = isSLSave(saved) ? saved : null;
  const start = useMemo(() => startLevel(tier), [tier]);
  const open0 = ladderOpen(ladder, start);
  const [level, setLevel] = useState(resumable?.level ?? open0.level);
  const [stage, setStage] = useState<SLStage>((resumable?.stage as SLStage | undefined) ?? open0.stage);
  const [sheet, setSheet] = useState(false);
  const [phase, setPhase] = useState<'setup' | 'run' | 'over'>('setup');
  const [view, setView] = useState<View | null>(null);
  const [run, setRun] = useState<SLSave | null>(null);
  const [final, setFinal] = useState<ReturnType<typeof slResult> | null>(null);
  const [cleanNow, setCleanNow] = useState(0);
  const [whyOpen, setWhyOpen] = useState(false);
  const ac = useRef<AbortController | null>(null);
  const resumeRef = useRef<(() => void) | null>(null);
  const pauseRef = useRef<((choice: 'shorter' | 'on') => void) | null>(null);
  const demo = demoOf();
  const stop = () => {
    ac.current?.abort();
    ac.current = null;
  };
  useEffect(() => stop, []);
  const range = settings.voiceRange ?? DEFAULT_RANGE;
  const bestLine = Math.max(0, ...Object.values(ladder?.best ?? {}));

  // the simulator's demo states: the take screens without a real run (design review)
  useEffect(() => {
    if (!demo) return;
    if (demo === 'levels') {
      setLevel(3);
      setStage('b');
      setSheet(true);
      return;
    }
    if (demo === 'over') {
      setFinal(slResult({ level: 3, stage: 'b', hits: 46, total: 51, laps: 6, passed: 5, bpm: 96, line: 9, retries: 2, stopped: false }));
      setPhase('over');
      return;
    }
    const d = demoState(demo, settings, lang);
    if (!d) return;
    setLevel(3);
    setStage(d.stage);
    setRun({ ...newSLSave(3, d.stage, 7), lap: d.lap });
    setCleanNow(d.cleanNow);
    setWhyOpen(!!d.why);
    setView(d.view);
    setPhase('run');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demo]);

  const finish = (r: SLSave, bpm: number, stopped: boolean) => {
    stop();
    const res = slResult({ level: r.level, stage: (r.stage ?? 'a') as SLStage, hits: r.hits, total: r.total, laps: r.lap, passed: r.passed, bpm, line: Math.max(0, ...r.sl.cleanLines), retries: r.sl.retries, stopped });
    setFinal(res);
    onSave(null);
    // the XP factor of the level rides on `tier` (L × 5 / 8); the ladder moves by level + stage (gameTiers ladder)
    onResult({ game: res.game, score: res.score, detail: { ...res.detail, tier: ladderTier(r.level) } });
    setPhase('over');
  };

  const begin = (resume: boolean, lv = level, st = stage) => {
    stop();
    const r: SLSave = resume && resumable ? resumable : newSLSave(lv, st, (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0);
    setRun(r);
    setFinal(null);
    setCleanNow(0);
    setWhyOpen(false);
    onSave(r);
    setPhase('run');
    setView(null);
    void runLoop(r);
  };

  /** The run: one mic capture, MIDI listeners, then laps until the run is over (hands-free). */
  const runLoop = async (r0: SLSave): Promise<void> => {
    const a = new AbortController();
    ac.current = a;
    let r = r0;
    const lv = r.level;
    const st = (r.stage ?? 'a') as SLStage;
    const L = slLevel(lv);
    try {
      await piano.unlock();
    } catch {
      /* the run still listens */
    }
    // one capture for the whole run, sliced by timestamps (§3.2, R9); never its own silence timer
    const frames: { perf: number; f: SungFrame }[] = [];
    let capStart = 0;
    const micLat = settings.micLatencyMs ?? 70;
    void new BrowserPitchCapture()
      .sing({ signal: a.signal, maxMs: 40 * 60_000, silenceMs: 40 * 60_000, endSilenceMs: 1e9, hopMs: 20, onCapturing: () => (capStart = performance.now()), onFrame: (f) => frames.push({ perf: capStart + f.t * 1000 - micLat, f }) })
      .catch(() => {});
    // MIDI: note-ons and the pedal, and the keys held now
    const notes: { perf: number; midi: number }[] = [];
    const phaseEv: { perf: number; e: SingPhaseEvent }[] = [];
    const held = new Set<number>();
    let pedal = false;
    const midiLat = settings.midiLatencyMs ?? 0;
    let lost = false;
    const offNote = midi.onNote((n, on, at) => {
      const perf = (at || performance.now()) - midiLat;
      if (on) {
        held.add(n);
        notes.push({ perf, midi: n });
        phaseEv.push({ perf, e: { kind: 'on' } });
      } else held.delete(n);
    });
    const offCc = midi.onCC((cc, v, at) => {
      if (cc !== 64) return;
      pedal = v >= 64;
      phaseEv.push({ perf: (at || performance.now()) - midiLat, e: { kind: 'cc64', value: v } });
    });
    const offState = midi.onState(() => {
      if (!midi.devices.length) lost = true;
    });
    a.signal.addEventListener('abort', () => (offNote(), offCc(), offState()), { once: true });
    const wait = (ms: number) => new Promise<void>((res) => window.setTimeout(res, ms));
    const keyOf = (lap: number) => lapKey(r.seed, lap, levelKeys(lv));
    const asFrames = () => frames.map((x) => ({ ...x.f, t: x.perf / 1000 }));

    // Together: the bleed self-test at the start of every run (§5.2 step 1)
    if (st === 'd') {
      const k0 = keyOf(r.lap);
      const b: Bleed = { played: [false, false, false], heard: [null, null, null], now: 0 };
      setView({ ph: 'bleedcheck', beats: 0, now: -1, count: -1, key: k0, chart: lapChart(lv, r.lap, r.seed).chart, bar: -1, trace: [], lit: [], nowKey: null, fb: null, ring: 0, bpm: stageBpm(lv, 'b'), bleed: { ...b } });
      const t0 = performance.now();
      const ons: BleedNote[] = [];
      while (b.now < 3 && !a.signal.aborted && performance.now() - t0 < 30_000) {
        const want = BLEED_NOTES[b.now];
        const hit = notes.find((x) => x.perf > t0 && pc(x.midi) === pc(want) && !ons.some((o) => Math.abs(o.on * 1000 - x.perf) < 1));
        if (!hit) {
          await wait(40);
          continue;
        }
        await wait(900);
        const n: BleedNote = { midi: hit.midi, on: hit.perf / 1000, off: hit.perf / 1000 + 0.9 };
        ons.push(n);
        b.played[b.now] = true;
        b.heard[b.now] = bleedVerdict(asFrames(), [n]).heard[0];
        b.now++;
        setView((v) => (v ? { ...v, bleed: { played: [...b.played], heard: [...b.heard], now: b.now } } : v));
      }
      if (a.signal.aborted) return;
      const verdict = bleedVerdict(asFrames(), ons);
      if (verdict.bleeds || ons.length < 3) {
        setView((v) => (v ? { ...v, ph: 'bleeds', bleed: { played: [0, 1, 2].map((i) => i < ons.length), heard: [0, 1, 2].map((i) => verdict.heard[i] ?? null), now: -1 } } : v));
        stop();
        return;
      }
    }

    let retry = { inLap: 0, inRun: r.sl.retries };
    let fb: Feedback | null = st === 'd' ? { kind: 'ok', line: T.bleedOk[lang] } : null;
    let first = true;
    while (!runOver(r) && !a.signal.aborted) {
      const key = keyOf(r.lap);
      const { chart, minor } = lapChart(lv, r.lap, r.seed);
      const bpm = st === 'c' ? stageBpm(lv, 'c', r.boost) : stageBpm(lv, 'b');
      const beat = 60 / bpm;
      const N = 4 * L.bars;
      const together = st === 'd';
      const free = st === 'a';
      const tonic = singTonic(key, range.low, range.high, 7);
      // the lap in beats: [bar 0][sing N (Together: sing + play N)][turn 4][play N, or 2N in free play]
      const singAt = bCountIn(4); // the one time engine's count-in (whole bars, at least 4 beats)
      const turnAt = singAt + N;
      const playAt = together ? singAt : turnAt + 4;
      const playBeats = free ? 2 * N : N;
      const endAt = together ? singAt + N : playAt + playBeats;
      const { events, sounding } = lapEvents({ level: lv, chart, key, tonic, low: range.low, bpm, first, singAt, playAt, endAt, free, seed: r.seed + r.lap });
      const lapAc = new AbortController();
      const onAbort = () => lapAc.abort();
      a.signal.addEventListener('abort', onAbort, { once: true });
      let origin = 0;
      const playing = piano.play(events, endAt * beat + 0.4, lapAc.signal, (heardPerf) => (origin = heardPerf)).catch(() => {});
      const gate = new BleedGate(sounding);
      let decided: SLRetry | null = null;
      const fbNow = fb;
      const tick = window.setInterval(() => {
        if (!origin) return;
        const b = (performance.now() - origin) / 1000 / beat;
        const inWin = (x: number, w: number) => b >= x && b < x + w;
        const ph: Ph = b < singAt ? (fbNow ? 'verdict' : 'count') : together ? 'together' : inWin(singAt, N) ? 'sing' : inWin(turnAt, 4) ? 'turn' : 'play';
        const winStart = ph === 'play' ? playAt : singAt;
        const trace = ph === 'sing' || ph === 'together' ? frames.filter((x) => x.f.hz && x.f.confidence >= 0.8 && x.perf >= origin + singAt * beat * 1000).map((x) => ({ t: (x.perf - origin) / 1000 - singAt * beat, m: hzToMidi(x.f.hz!) })) : [];
        const playedNow = ph === 'play' || ph === 'together' ? notes.filter((x) => x.perf >= origin + (playAt - 0.5) * beat * 1000).map((x) => x.midi) : [];
        setView({
          ph,
          beats: ph === 'turn' ? 4 : ph === 'play' ? Math.min(playBeats, 16) : N,
          now: ph === 'turn' ? Math.floor(b - turnAt) : ph === 'count' || ph === 'verdict' ? -1 : Math.floor(b - winStart),
          count: b < singAt ? Math.floor(Math.max(0, b)) : -1,
          key,
          chart,
          bar: ph === 'sing' || ph === 'play' || ph === 'together' ? Math.floor(((b - winStart) % N) / 4) : -1,
          trace: trace.slice(-500),
          lit: [...new Set(playedNow)],
          nowKey: playedNow.length ? playedNow[playedNow.length - 1] : null,
          fb: b < singAt ? fbNow : ph === 'turn' && decided ? { kind: 'rule', line: slRetryLine(decided, lang, settings, key) } : null,
          ring: Math.min(1, (frames[frames.length - 1]?.f.rms ?? 0) * 14),
          bpm,
        });
        if (lost) lapAc.abort();
      }, 40);
      const until = async (beats: number) => {
        while (!lapAc.signal.aborted && (!origin || performance.now() < origin + beats * beat * 1000)) await wait(25);
      };
      const cleanup = () => {
        window.clearInterval(tick);
        lapAc.abort();
        a.signal.removeEventListener('abort', onAbort);
      };
      const lapFrames = (fromBeat: number, toBeat: number, gated: boolean) =>
        windowFramesOf(
          frames.filter((x) => x.perf >= origin + fromBeat * beat * 1000 - 60).map((x) => ({ ...x.f, t: (x.perf - origin) / 1000 })),
          fromBeat * beat,
          toBeat * beat,
          0,
        ).map((f) => (gated ? gate.pass(f) : f));
      // bar 0: keys or the pedal held at its start void the round; the backdrop's leak is learned while the learner is silent
      await until(0.02);
      const heldAtStart = { keys: held.size, pedal };
      await until(singAt);
      if (lapAc.signal.aborted) {
        cleanup();
        break;
      }
      for (const f of lapFrames(0, singAt, false)) if (f.t < singAt * beat) gate.calibrate(f);
      gate.finishCalibration();
      let lapFb: Feedback | null = null;
      if (together) {
        await until(endAt + 0.3);
        cleanup();
        if (lost) break;
        const played: PlayedNote[] = notes.filter((x) => x.perf >= origin + (singAt - 0.25) * beat * 1000 && x.perf < origin + endAt * beat * 1000).map((x) => ({ midi: x.midi, ms: x.perf - origin - singAt * beat * 1000 }));
        const g = gradeTogether(lapFrames(singAt, endAt, false), played, singAt * beat, bpm);
        const refLine: SLNote[] = referenceLine(played).map((p) => ({ midi: p.midi, pcs: [pc(p.midi)], ambiguous: false, t: p.ms / 1000, end: p.ms / 1000 + beat / 2 }));
        const rule: SLRetry | null = g.void ? { cause: 'voice' } : checkLine(refLine, { level: lv, key, minor, chart, beat, recent: r.sl.recent });
        if (rule) {
          const nx = afterRetry(retry);
          retry = nx.state;
          r = { ...r, sl: { ...r.sl, retries: retry.inRun } };
          fb = { kind: 'rule', line: slRetryLine(rule, lang, settings, key) };
          onSave(r);
          if (nx.next === 'stop') return finish(r, bpm, true);
          first = false;
          continue;
        }
        const o = { hits: g.sung, total: g.of, pass: g.pass, clean: g.sung === g.of, firstMiss: -1 } as Parameters<typeof afterLap>[2];
        r = { ...afterLap(r, { key, bpm }, o), sl: { ...r.sl, recent: [...r.sl.recent, lineHash(refLine, key, beat, L.grid)].slice(-5), cleanLines: o.clean ? [...r.sl.cleanLines, refLine.length] : r.sl.cleanLines } };
        lapFb = { kind: g.pass ? 'ok' : 'bad', line: T.vTogether[lang](g.sung, g.of), ...(g.pass ? {} : { sub: T.notYet[lang](g.sung, g.of, Math.ceil(B_LAP_PASS * g.of)) }) };
        if (o.clean) setCleanNow((x) => Math.max(x, refLine.length));
      } else {
        // the sing window; then the turn bar: the line and its rules
        await until(turnAt);
        if (lapAc.signal.aborted) {
          cleanup();
          break;
        }
        await wait(160);
        const voidKeys = singPhaseVoid(heldAtStart, phaseEv.filter((x) => x.perf >= origin && x.perf < origin + turnAt * beat * 1000).map((x) => x.e));
        const line = lineFromFrames(lapFrames(singAt, turnAt, true), singAt * beat);
        const rule = voidKeys ?? checkLine(line, { level: lv, key, minor, chart, beat, recent: r.sl.recent });
        decided = rule;
        if (rule) {
          // a retry: the play window does not open; the next bar is a new sing window (no count-in, no tap)
          await until(turnAt + 4);
          cleanup();
          const nx = afterRetry(retry);
          retry = nx.state;
          r = { ...r, sl: { ...r.sl, retries: retry.inRun } };
          onSave(r);
          fb = { kind: 'rule', line: slRetryLine(rule, lang, settings, key), ...(line.length ? { why: { line, v: null, keyPc: key } } : {}) };
          if (nx.next === 'stop') {
            setView((v) => (v ? { ...v, ph: 'stopped', fb: { kind: 'rule', line: T.stopHere[lang] } } : v));
            await wait(2500);
            return finish(r, bpm, true);
          }
          if (nx.next === 'pause') {
            setView((v) => (v ? { ...v, ph: 'pause', fb: null } : v));
            const choice = await new Promise<'shorter' | 'on'>((res) => (pauseRef.current = res));
            pauseRef.current = null;
            if (a.signal.aborted) return;
            if (choice === 'shorter' && lv > 0) {
              // one level down for this run, no record change
              r = { ...r, level: lv - 1 };
              setLevel(lv - 1);
              setRun(r);
              onSave(r);
              a.abort();
              return runLoop(r);
            }
          }
          first = false;
          continue;
        }
        // the play window: the same bars again
        await until(endAt + 0.3);
        cleanup();
        if (lost) break;
        const played: PlayedNote[] = notes.filter((x) => x.perf >= origin + (playAt - 0.4) * beat * 1000 && x.perf < origin + (endAt + 0.3) * beat * 1000).map((x) => ({ midi: x.midi, ms: x.perf - origin - playAt * beat * 1000 }));
        const v = verdictOf(lv, st, line, played, bpm);
        r = { ...afterLap(r, { key, bpm }, v.outcome), sl: { ...r.sl, recent: [...r.sl.recent, lineHash(line, key, beat, L.grid)].slice(-5), cleanLines: v.outcome.clean ? [...r.sl.cleanLines, line.length] : r.sl.cleanLines } };
        lapFb = {
          kind: v.outcome.clean ? 'ok' : 'bad',
          line: slVerdictText(verdictLine(line, v), lang, settings, key),
          sub: v.outcome.clean ? (st === 'c' ? T.cleanSub[lang] : T.cleanSubFree[lang]) : v.outcome.pass ? T.passed[lang](v.outcome.hits, v.outcome.total) : T.notYet[lang](v.outcome.hits, v.outcome.total, Math.ceil(B_LAP_PASS * v.outcome.total)),
          ...(v.outcome.clean ? {} : { why: { line, v, keyPc: key } }),
        };
        if (v.outcome.clean) setCleanNow((x) => Math.max(x, line.length));
      }
      await playing;
      fb = lapFb;
      setWhyOpen(false);
      retry = { inLap: 0, inRun: retry.inRun };
      setRun(r);
      if (runOver(r)) {
        setView((x) => (x ? { ...x, ph: 'verdict', count: -1, fb } : x));
        await wait(1800);
        return finish(r, bpm, false);
      }
      onSave(r);
      first = false;
    }
    if (lost && !a.signal.aborted) {
      // MIDI lost mid-run: the lap is discarded (not a miss), the run is saved, one tap resumes from the next lap
      onSave(r);
      setView((v) => (v ? { ...v, ph: 'midilost', fb: null } : v));
      stop();
      resumeRef.current = () => {
        resumeRef.current = null;
        void runLoop(r);
      };
    }
  };

  const back = () => {
    stop();
    onExit();
  };
  const cls = `panel-screen g2 syln ${calm ? 'g2-calm' : ''}`;
  const title = T.title[lang];
  const stageWord = (s: SLStage) => T.stage[s][lang];

  // ---------------------------------------------------------------- closed: no MIDI keyboard (O5)
  if (!kb.on && phase === 'setup')
    return (
      <main className={cls} data-game="singline" data-phase="setup" data-sl-gate="midi">
        <G2Head title={title} backLabel={T.back[lang]} onBack={back} game="singline" what={T.needsMidi} />
        <section className="g2-card syln-setup">
          <InputCheck mode="midi" lang={lang} midiOnly />
          <div className="syln-bottom">
            <button type="button" className="k-take k-take-lg k-take-go" onClick={() => void midi.enable().catch(() => (location.hash = '#/settings/midi'))} data-sl-connect>
              <Icon k="pianokeys" /> {T.connect[lang]}
            </button>
            <button type="button" className="btn ghost" onClick={back} data-sl-back>
              {T.back[lang]}
            </button>
          </div>
        </section>
      </main>
    );

  // ---------------------------------------------------------------- the brief page
  if (phase === 'setup')
    return (
      <main className={cls} data-game="singline" data-phase="setup">
        <G2Head title={title} backLabel={T.back[lang]} onBack={back} game="singline" what={level === 0 ? T.brief0 : stage === 'd' ? T.briefTogether : { en: T.brief.en(slLevel(level).bars), he: T.brief.he(slLevel(level).bars) }} />
        <section className="g2-card syln-setup">
          <InputCheck mode="midi" lang={lang} midiOnly />
          <button type="button" className="gs-row syln-level-row" onClick={() => setSheet(true)} aria-haspopup="dialog" data-sl-level-row={rungId(level, stage)}>
            <span className="gs-row-k">{T.level[lang]}</span>
            <span className="gs-row-v">
              <b>{level}</b>
              <small>
                <IsoMix text={`${stageWord(stage)} · ${T.levelLine[level][lang].replace(/^[^·]*· /, '')}`} />
              </small>
            </span>
            <span className="gs-chev" aria-hidden="true">
              <Icon k="fwd" />
            </span>
          </button>
          {bestLine > 0 && (
            <div className="gs-row syln-best-row">
              <span className="gs-row-k">{T.bestLine[lang]}</span>
              <span className="gs-row-v">
                <small>{T.notes[lang](bestLine)}</small>
              </span>
            </div>
          )}
          <div className="syln-bottom">
            {resumable ? (
              <>
                <button className="k-take k-take-lg k-take-go" onClick={() => begin(true)} data-sl-resume-run>
                  {T.cont[lang](resumable.lap + 1)}
                </button>
                <button className="btn ghost" onClick={() => begin(false)}>
                  {T.newRun[lang]}
                </button>
              </>
            ) : (
              <button className="k-take k-take-lg k-take-go" onClick={() => begin(false)} data-sl-start>
                {T.start[lang]}
              </button>
            )}
          </div>
        </section>
        {sheet && (
          <SLLevelsSheet
            lang={lang}
            ladder={ladder}
            start={start}
            level={level}
            stage={stage}
            onPick={(l, s) => {
              setLevel(l);
              setStage(s);
              setSheet(false);
            }}
            onClose={() => setSheet(false)}
          />
        )}
      </main>
    );

  // ---------------------------------------------------------------- the session summary (the shared game debrief)
  if (phase === 'over' && final) {
    const d = final.detail;
    return (
      <GameDebrief
        title={title}
        data={{ 'data-game': 'singline', 'data-phase': 'over' }}
        lang={lang}
        heading={`${T.over[lang]} · ${T.level[lang]} ${d.level} · ${stageWord(d.stage as SLStage)}`}
        score={final.score}
        best={best}
        newBest={final.score > (best ?? 0) && final.score > 0}
        right={d.right}
        wrong={d.wrong}
        stats={[
          { label: T.lapsPassed[lang], value: `${d.passed}/${d.laps}` },
          { label: T.match[lang], value: `${d.accuracy}%` },
          // the shared debrief sets values left to right, so the unit goes in the label
          ...(d.line > 0 ? [{ label: T.longestNotes[lang], value: String(d.line) }] : []),
          { label: T.tempo[lang], value: `♩ ${d.bpm}` },
          ...(d.retries > 0 ? [{ label: T.retries[lang], value: String(d.retries) }] : []),
        ]}
        note={T.clearLine[lang](stageWord(d.stage as SLStage), d.accuracy)}
        onAgain={() => begin(false)}
        onBack={back}
      />
    );
  }

  // ---------------------------------------------------------------- the take screen
  if (!run || !view) return null;
  const together = stage === 'd';
  const beatSec = 60 / view.bpm;
  const ph = view.ph;
  const bars = slLevel(run.level).bars;
  const cueSub = run.level <= 1 ? T.notesThenPlay[lang](slLevel(run.level).minNotes) : T.barsThenPlay[lang](bars);
  const again = view.fb?.kind === 'rule';
  const testing = ph === 'bleedcheck' || ph === 'bleeds';
  let board: ReactNode;
  let line: ReactNode = null;
  if (testing) {
    const b = view.bleed ?? { played: [false, false, false], heard: [null, null, null], now: 0 };
    const names = [T.lowC[lang], T.midE[lang], T.highG[lang]];
    const boxes = (
      <div className="syln-tri" dir="ltr">
        {names.map((n, i) => (
          <div key={i} className={b.now === i ? 'now' : ''} data-sl-bleed={i} dir={lang === 'he' ? 'rtl' : 'ltr'}>
            <b>{n}</b>
            {b.played[i] ? (
              <span className="st ok">
                <Icon k="check" size={15} />
                {T.playedWord[lang]}
              </span>
            ) : (
              <span className="st wait">{b.now === i ? T.nowWord[lang] : T.nextWord[lang]}</span>
            )}
            <small className={b.heard[i] ? 'bad' : ''}>{b.heard[i] === null ? ' ' : b.heard[i] ? T.micHeard[lang] : T.micNothing[lang]}</small>
          </div>
        ))}
      </div>
    );
    board =
      ph === 'bleedcheck' ? (
        <div className="syln-card">
          <p className="syln-cue sm">{T.bleedTest[lang]}</p>
          {boxes}
          <p className="syln-note">
            <IsoMix text={T.bleedLegend[lang]} />
          </p>
        </div>
      ) : (
        <div className="syln-card syln-closed" data-sl-bleeds="1">
          <p className="big">{T.bleedClosed[lang]}</p>
          {boxes}
          <p className="syln-fact">{T.micHeardN[lang](b.heard.filter(Boolean).length)}</p>
          <div className="syln-hp">
            <Icon k="phones" size={22} />
            <span>{T.hpHow[lang]}</span>
          </div>
        </div>
      );
    if (ph === 'bleedcheck') line = <p className="syln-line">{T.checkingMic[lang]}</p>;
  } else if (ph === 'pause') {
    board = (
      <div className="syln-card syln-pause">
        <p className="syln-cue">{T.pause[lang]}</p>
        <div className="syln-btnrow">
          <button type="button" className="syln-k" onClick={() => pauseRef.current?.('shorter')} data-sl-shorter>
            {T.shorter[lang]}
          </button>
          <button type="button" className="syln-k ghost" onClick={() => pauseRef.current?.('on')} data-sl-goon>
            {T.goOn[lang]}
          </button>
        </div>
      </div>
    );
  } else if (ph === 'midilost') {
    board = (
      <div className="syln-card syln-pause">
        <p className="syln-cue">{T.midiLost[lang]}</p>
        <InputCheck mode="midi" lang={lang} midiOnly />
        <button type="button" className="syln-k" onClick={() => resumeRef.current?.()} disabled={!kb.on} data-sl-resume>
          {T.resume[lang]}
        </button>
      </div>
    );
  } else if (ph === 'sing' || ph === 'together') {
    board = (
      <div className="syln-card">
        <div className="syln-ring">
          <Ring v={view.ring} />
          <span>{together ? T.voiceAndKeys[lang] : T.listening[lang]}</span>
        </div>
        {together && <Keys lit={view.lit} now={view.nowKey} />}
        <Trace pts={view.trace} beats={view.beats} beatSec={beatSec} />
        <Legend items={together ? [{ sw: 'lit', text: T.keysPlayed[lang] }, { sw: 'now', text: T.keyNow[lang] }, { sw: 'line', text: T.voiceLive[lang] }, { sw: 'dot', text: T.nowDot[lang] }] : [{ sw: 'line', text: T.voiceLive[lang] }, { sw: 'dot', text: T.nowDot[lang] }]} />
        {run.level > 0 && <Chords chart={view.chart} keyPc={view.key} bar={view.bar} />}
        {run.level > 0 && <Legend items={[{ sw: 'strip', text: T.stripNow[lang] }]} />}
      </div>
    );
    if (!view.fb) line = <p className="syln-line">{together ? T.phaseTogether[lang] : T.phaseSing[lang]}</p>;
  } else if (ph === 'play') {
    board = (
      <div className="syln-card">
        <Keys lit={view.lit} now={view.nowKey} />
        <Legend items={[{ sw: 'lit', text: T.keysPlayed[lang] }, { sw: 'now', text: T.keyNow[lang] }]} />
        {run.level > 0 && <Chords chart={view.chart} keyPc={view.key} bar={view.bar} />}
        {run.level > 0 && <Legend items={[{ sw: 'strip', text: T.stripNow[lang] }]} />}
      </div>
    );
    line = <p className="syln-line">{T.phasePlay[lang]}</p>;
  } else if (ph === 'turn' && !again) {
    board = (
      <div className="syln-card">
        <p className="syln-cue">{T.nowPlay[lang]}</p>
        <p className="syln-cue-sub">{stage === 'a' ? T.sameFree[lang] : T.sameBars[lang](bars)}</p>
        {run.level > 0 && <Chords chart={view.chart} keyPc={view.key} bar={-1} />}
      </div>
    );
    line = <p className="syln-line">{T.playNextBar[lang]}</p>;
  } else if (whyOpen && view.fb?.why) {
    board = <WhyBlock fb={view.fb.why} lang={lang} settings={settings} />;
  } else {
    const firstLap = run.lap === 0 && !view.fb;
    board = (
      <div className="syln-card">
        <p className="syln-cue">{firstLap ? T.getReady[lang] : again ? T.newLine[lang] : T.nextLine[lang]}</p>
        <p className="syln-cue-sub">{firstLap || again ? cueSub : T.nextKey[lang]}</p>
        {run.level > 0 && <Chords chart={view.chart} keyPc={view.key} bar={-1} />}
      </div>
    );
    if (!view.fb) line = <p className="syln-line">{T.countIn[lang]}</p>;
  }
  if (view.fb && !testing && ph !== 'pause' && ph !== 'midilost' && ph !== 'play') {
    line = (
      <div className={`syln-fb ${view.fb.kind}`} data-sl-fb={view.fb.kind} aria-live="polite">
        <p className="ln">
          <IsoMix text={view.fb.line} />
          {view.fb.why && view.fb.kind !== 'ok' && (
            <button type="button" className="ng-why" aria-expanded={whyOpen} onClick={() => setWhyOpen((x) => !x)} data-why="1">
              {T.why[lang]}
            </button>
          )}
        </p>
        {view.fb.sub && <p className="sm">{view.fb.sub}</p>}
      </div>
    );
  }
  const counting = ph === 'count' || ph === 'verdict';
  const showBeats = !testing && ph !== 'pause' && ph !== 'midilost' && ph !== 'stopped';
  const bestShown = Math.max(bestLine, cleanNow);
  return (
    <main className={cls} data-game="singline" data-phase={ph} data-sl-stage={stage}>
      <header className="screen-head g2-head syln-head" ref={headRef}>
        <button className="icon-btn" onClick={back} aria-label={T.stop[lang]} title={T.stop[lang]} data-sl-stop>
          <Icon k="stop" />
        </button>
        <h1>{title}</h1>
        {together && !testing && (
          <button type="button" className="icon-btn sq" onClick={() => begin(false, run.level, 'd')} aria-label={T.bleedAgain[lang]} title={T.bleedAgain[lang]} data-sl-bleed-again>
            <Icon k="phones" />
          </button>
        )}
        {!testing && (
          <span className="syln-tempo" dir="ltr">
            ♩ {view.bpm}
          </span>
        )}
      </header>
      <div className="syln-hud">
        <span>
          <small>{T.level[lang]}</small>
          <b>
            {run.level} · {stageWord(stage)}
          </b>
        </span>
        <span>
          <small>{T.key[lang]}</small>
          <b>
            <bdi>{noteNameIn(60 + view.key, view.key, settings, lang)}</bdi>
          </b>
        </span>
        <span>
          <small>{T.lap[lang]}</small>
          <b dir="ltr">
            {Math.min(B_LAPS, run.lap + 1)}/{B_LAPS}
          </b>
        </span>
        <span>
          <small>{T.lives[lang]}</small>
          <span className="syln-lives" aria-label={`${run.lives}/${B_LIVES}`}>
            {Array.from({ length: B_LIVES }, (_, i) => (
              <i key={i} className={i < run.lives ? 'on' : ''} />
            ))}
          </span>
        </span>
      </div>
      <div className="syln-top">
        <Inputs lang={lang} />
        {!testing && ph !== 'midilost' && <Phases ph={ph} lang={lang} together={together} again={again && (counting || ph === 'turn')} />}
      </div>
      <div className="syln-board">{board}</div>
      {showBeats && <Beats count={counting ? Math.max(0, view.count) : null} beats={view.beats} now={view.now} lang={lang} />}
      {line}
      {ph === 'bleeds' ? (
        <div className="syln-bottom">
          <button type="button" className="k-take k-take-lg k-take-go" onClick={() => begin(false, run.level, 'd')} data-sl-bleed-retest>
            <Icon k="again" /> {T.bleedAgain[lang]}
          </button>
          <button type="button" className="btn ghost" onClick={() => (stop(), setStage('c'), setPhase('setup'))} data-sl-back-c>
            {T.backToC[lang]}
          </button>
        </div>
      ) : !testing && ph !== 'pause' && ph !== 'midilost' ? (
        <span className="syln-span" data-sl-span={cleanNow}>
          {cleanNow > 0 ? (
            <>
              {T.spanLead[lang]} <b>{T.notes[lang](cleanNow)}</b> ({T.spanBest[lang]} {bestShown})
            </>
          ) : (
            T.spanFirst[lang]
          )}
        </span>
      ) : null}
    </main>
  );
}
