// On-demand listening in the piece coach (owner 2026-12-13): a small Listen on the take screen — the bars of the
// task as written, or any bar range / the whole piece from the bar picker — at the task's tempo or slower, one hand or
// both, once or looped, the playhead gliding on the staff (playDrill's audio-clock beats). The score's notes only, on
// the app's piano and preview scheduler. What a listen does to reading credit is the host's (engine/piece/listen.ts).
import { useEffect, useRef, useState } from 'react';
import type { Piece } from '../engine/piece/score';
import { barLabel } from '../engine/piece/toDrill';
import { passOf } from '../engine/piece/repeats';
import { ltrRuns } from '../engine/drills/isoLatin';
import { LISTEN_DEFAULT, LISTEN_SLOW, listenBpm, listenDrill, twoHands, type ListenHand, type ListenOpts } from '../engine/piece/listen';
import { playDrill } from './HearDrill';
import { Icon } from './icons';
import { Button, Segmented, Sheet } from './kit';

const KEY = 'tt.pieceListen.v1';
function loadOpts(): ListenOpts {
  try {
    const o = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<ListenOpts> | null;
    return { ...LISTEN_DEFAULT, ...(o && typeof o === 'object' ? { hand: o.hand === 'R' || o.hand === 'L' ? o.hand : 'both', slow: !!o.slow, loop: !!o.loop } : {}) };
  } catch {
    return LISTEN_DEFAULT;
  }
}

export interface PieceListenProps {
  piece: Piece;
  pieceId: string;
  /** The task's bars (the default range). */
  from: number;
  to: number;
  /** The task's tempo. */
  bpm: number;
  lang: 'he' | 'en';
  /** Bars heard before (the picker's mark). */
  heard: (bar: number) => boolean;
  /** A take is running: nothing plays (and a listen that runs stops). */
  busy?: boolean;
  /** A listen started: these bars. */
  onListen: (from: number, to: number) => void;
  /** The playhead: the piece's absolute beat (null at the end). */
  onBeat: (beat: number | null) => void;
  /** The bars on the staff while a listen of another range plays (null: back to the task). */
  onRange: (r: { from: number; to: number } | null) => void;
  /** Playing or not (the host holds the take's count-in while it plays). */
  onPlaying?: (on: boolean) => void;
  /** A new non-zero value starts a listen of the task's bars (the take frame's own Listen button: it pauses the take, then this plays). */
  startKey?: number;
}

export function PieceListen({ piece: p, pieceId, from, to, bpm, lang, heard, busy, onListen, onBeat, onRange, onPlaying, startKey }: PieceListenProps) {
  const he = lang === 'he';
  const [opts, setOpts] = useState<ListenOpts>(loadOpts);
  const [range, setRange] = useState<{ from: number; to: number } | null>(null);
  const [pick, setPick] = useState<{ from: number; to: number } | null>(null);
  const [open, setOpen] = useState(false);
  const [on, setOn] = useState(false);
  const ac = useRef<AbortController | null>(null);
  const cb = useRef({ onBeat, onRange, onPlaying });
  cb.current = { onBeat, onRange, onPlaying };
  useEffect(() => () => ac.current?.abort(), []);
  // a new task: the picked range goes back to the task's bars
  useEffect(() => {
    ac.current?.abort();
    setRange(null);
  }, [from, to]);
  useEffect(() => {
    if (busy) ac.current?.abort();
  }, [busy]);
  const seenStart = useRef(0);
  useEffect(() => {
    if (!startKey || startKey === seenStart.current || busy) return;
    seenStart.current = startKey;
    play();
  }); // eslint-disable-line react-hooks/exhaustive-deps
  const set = (o: Partial<ListenOpts>) =>
    setOpts((x) => {
      const n = { ...x, ...o };
      try {
        localStorage.setItem(KEY, JSON.stringify(n));
      } catch {
        /* private mode */
      }
      return n;
    });
  const r = range ?? { from, to };
  const both = twoHands(p, r.from, r.to);
  const hand: ListenHand = both ? opts.hand : 'both';
  const play = (rr = r, o = opts) => {
    if (ac.current) return ac.current.abort();
    if (busy) return;
    const a = new AbortController();
    ac.current = a;
    const h: ListenHand = twoHands(p, rr.from, rr.to) ? o.hand : 'both';
    const tempo = listenBpm(bpm, o.slow);
    const d = listenDrill(p, pieceId, rr.from, rr.to, tempo, h);
    const t0 = p.bars[rr.from]?.start ?? 0;
    setOn(true);
    cb.current.onPlaying?.(true);
    if (rr.from !== from || rr.to !== to) cb.current.onRange(rr);
    onListen(rr.from, rr.to);
    void (async () => {
      try {
        do await playDrill(d, tempo, a.signal, (b) => cb.current.onBeat(b < 0 ? null : b + t0));
        while (o.loop && !a.signal.aborted);
      } catch {
        /* stopped */
      } finally {
        if (ac.current === a) ac.current = null;
        setOn(false);
        cb.current.onBeat(null);
        cb.current.onRange(null);
        cb.current.onPlaying?.(false);
      }
    })();
  };
  // Hebrew: each bar range an isolated left-to-right run ("תיבות 1–4" never reads 4–1)
  const label = (a: number, b: number) => (a === 0 && b >= p.bars.length - 1 ? (he ? 'כל היצירה' : 'Whole piece') : he ? ltrRuns(barLabel(p, a, b, lang)) : barLabel(p, a, b, lang));
  const reps = p.bars.some((_, i) => passOf(p, i) > 1);
  const handWord = (x: ListenHand) => (x === 'R' ? (he ? 'יד ימין' : 'Right hand') : x === 'L' ? (he ? 'יד שמאל' : 'Left hand') : he ? 'שתי הידיים' : 'Both hands');
  const summary = [label(r.from, r.to), opts.slow ? `${Math.round(LISTEN_SLOW * 100)}%` : null, both && hand !== 'both' ? (hand === 'R' ? (he ? 'ימין' : 'RH') : he ? 'שמאל' : 'LH') : null, opts.loop ? (he ? 'בלולאה' : 'loop') : null].filter(Boolean).join(' · ');
  // the picker: tap a bar to start a range, a second bar to end it (the same bar twice = one bar)
  const tapBar = (i: number) =>
    setPick((x) => (!x || x.from !== x.to || i === x.from ? { from: i, to: i } : { from: Math.min(x.from, i), to: Math.max(x.from, i) }));
  const sel = pick ?? r;
  return (
    <div className="pl-row" data-piece-listen={on ? 'on' : 'off'}>
      <Button size="sm" variant="ghost" className="pl-go" onClick={() => play()} disabled={busy && !on} aria-pressed={on} data-piece-listen-go="1" icon={<Icon k={on ? 'stop' : 'speaker'} size={16} />}>
        {on ? (he ? 'לעצור' : 'Stop') : he ? 'להקשיב' : 'Listen'}
      </Button>
      <button type="button" className="pl-opts" onClick={() => (setPick(range), setOpen(true))} disabled={busy} data-piece-listen-opts="1" title={summary}>
        <span className="pl-sum" dir="auto">
          {summary}
        </span>
        <Icon k="down" size={12} />
      </button>
      {open && (
        <Sheet
          title={he ? 'להקשיב' : 'Listen'}
          lang={lang}
          onClose={() => setOpen(false)}
          data-piece-listen-sheet="1"
          actions={
            <Button
              size="md"
              variant="primary"
              block
              onClick={() => {
                const rr = pick ?? { from, to };
                setRange(rr.from === from && rr.to === to ? null : rr);
                setOpen(false);
                ac.current?.abort();
                ac.current = null;
                play(rr);
              }}
              data-piece-listen-play="1"
            >
              {he ? `להקשיב: ${label(sel.from, sel.to)}` : `Listen: ${label(sel.from, sel.to)}`}
            </Button>
          }
        >
          <p className="pl-h">{he ? 'תיבות' : 'Bars'}</p>
          <div className="pl-bars" dir="ltr" role="group" aria-label={he ? 'בחירת תיבות' : 'Choose bars'}>
            {p.bars.map((b, i) => {
              const inSel = i >= sel.from && i <= sel.to;
              return (
                <button key={i} type="button" className={`pl-bar${inSel ? ' on' : ''}${i >= from && i <= to ? ' task' : ''}${passOf(p, i) > 1 ? ' rep' : ''}`} aria-pressed={inSel} onClick={() => tapBar(i)} title={barLabel(p, i, i, lang)} data-pl-bar={i} data-pl-heard={heard(i) ? '1' : undefined}>
                  {b.number ?? i + 1}
                  {heard(i) && <i className="pl-heard" aria-label={he ? 'הושמעה' : 'heard'} />}
                </button>
              );
            })}
          </div>
          <div className="pl-quick">
            <Button size="sm" variant="ghost" onClick={() => setPick({ from, to })} data-pl-task="1">
              {he ? 'הקטע הנוכחי' : 'This passage'}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setPick({ from: 0, to: p.bars.length - 1 })} data-pl-whole="1">
              {he ? 'כל היצירה' : 'Whole piece'}
            </Button>
          </div>
          {/* the legend (memory symbol-legend): the marks in the picker */}
          <p className="pl-legend field-hint" data-pl-legend="1">
            {/* each key with its words kept together (a wrapped line never parts a mark from its meaning) */}
            <span className="pl-leg">
              <span className="pl-key task" aria-hidden="true" /> {he ? 'הקטע הנוכחי' : 'this passage'}
            </span>
            <span className="pl-leg">
              <span className="pl-key heard" aria-hidden="true" /> {he ? 'הושמעה: נספרת כתרגול, לא כקריאה' : 'heard: counts as practice, not reading'}
            </span>
            {reps && (
              <span className="pl-leg">
                <span className="pl-key rep" aria-hidden="true" /> {he ? 'בחזרה' : 'repeat'}
              </span>
            )}
          </p>
          <p className="pl-h">{he ? 'טמפו' : 'Tempo'}</p>
          <Segmented size="sm" label={he ? 'טמפו' : 'Tempo'} value={opts.slow ? 'slow' : 'task'} onChange={(v) => set({ slow: v === 'slow' })} options={[{ id: 'task', label: <bdi dir="ltr">♩{listenBpm(bpm, false)}</bdi> }, { id: 'slow', label: <bdi dir="ltr">{`${Math.round(LISTEN_SLOW * 100)}% · ♩${listenBpm(bpm, true)}`}</bdi> }]} data-pl-tempo="1" />
          {twoHands(p, sel.from, sel.to) && (
            <>
              <p className="pl-h">{he ? 'ידיים' : 'Hands'}</p>
              <Segmented size="sm" label={he ? 'ידיים' : 'Hands'} value={opts.hand} onChange={(v) => set({ hand: v })} options={(['both', 'R', 'L'] as ListenHand[]).map((x) => ({ id: x, label: handWord(x) }))} data-pl-hand="1" />
            </>
          )}
          <p className="pl-h">{he ? 'חזרה' : 'Repeat'}</p>
          <Segmented size="sm" label={he ? 'חזרה' : 'Repeat'} value={opts.loop ? 'loop' : 'once'} onChange={(v) => set({ loop: v === 'loop' })} options={[{ id: 'once', label: he ? 'פעם אחת' : 'Once' }, { id: 'loop', label: he ? 'בלולאה' : 'Loop' }]} data-pl-loop="1" />
        </Sheet>
      )}
    </div>
  );
}
